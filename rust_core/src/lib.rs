//! GDExtension entry point and Godot 4 bridge for **MathLand 3D**.
//!
//! Exposes `MathLandCore` (inheriting `RefCounted`) to GDScript so `GameManager.gd`
//! can drive all 17 mini-games, adaptive difficulty, dual currency, MathMart shop
//! validation, daily missions, badges, and JSON save/load cleanly on both Desktop
//! and HTML5/WebAssembly.

pub mod economy;
pub mod question_engine;
pub mod schema;

use godot::prelude::*;
use serde::Serialize;

use crate::economy::{
    mathmart_catalog, BadgeInfo, DailyMission, EconomyError, EquippedLoadout, PlayerEconomyState,
    PlayerPreferences, SessionRewardReport,
};
use crate::question_engine::{
    all_districts_metadata, AnswerEvaluation, DeterministicRng, DifficultyTier, Grade,
    MathQuestion, MiniGameId, MiniGameSession, QUESTIONS_PER_SESSION,
};

struct MathLandExtension;

#[gdextension]
unsafe impl ExtensionLibrary for MathLandExtension {}

#[derive(Serialize)]
struct EconomySnapshot<'a> {
    selected_grade: u8,
    total_stars: u32,
    coins: u32,
    best_stars_by_game: &'a std::collections::BTreeMap<String, u8>,
    owned_items: &'a std::collections::BTreeSet<String>,
    voucher_inventory: &'a std::collections::BTreeMap<String, u32>,
    loadout: &'a EquippedLoadout,
    daily_date: &'a str,
    daily_missions: &'a [DailyMission],
    badges: Vec<BadgeInfo>,
    preferences: &'a PlayerPreferences,
}

#[derive(Serialize)]
struct StartSessionResponse {
    ok: bool,
    error: Option<String>,
    minigame_id: String,
    grade: u8,
    total_questions: usize,
    question: Option<MathQuestion>,
}

#[derive(Serialize)]
struct SubmitAnswerResponse {
    ok: bool,
    error: Option<String>,
    evaluation: Option<AnswerEvaluation>,
    coins_earned_this_answer: u32,
    next_question: Option<MathQuestion>,
    session_reward: Option<SessionRewardReport>,
    total_stars: u32,
    total_coins: u32,
}

#[derive(Serialize)]
struct ShopActionResponse<T: Serialize> {
    ok: bool,
    data: Option<T>,
    error: Option<EconomyError>,
}

/// Primary GDExtension facade instantiated once by `GameManager.gd`.
#[derive(GodotClass)]
#[class(base=RefCounted)]
pub struct MathLandCore {
    base: Base<RefCounted>,
    rng: DeterministicRng,
    economy: PlayerEconomyState,
    active_session: Option<MiniGameSession>,
    last_difficulty: DifficultyTier,
}

#[godot_api]
impl IRefCounted for MathLandCore {
    fn init(base: Base<RefCounted>) -> Self {
        Self {
            base,
            rng: DeterministicRng::new(0x51A0_2026_0001),
            economy: PlayerEconomyState::new(),
            active_session: None,
            last_difficulty: DifficultyTier::Standard,
        }
    }
}

#[godot_api]
impl MathLandCore {
    /// Seeds the deterministic RNG (call from GDScript with `Time.get_unix_time_from_system()`).
    #[func]
    pub fn init_seed(&mut self, seed: i64) {
        self.rng = DeterministicRng::new(seed as u64);
    }

    /// Sets the active elementary grade (`1`, `2`, or `3`).
    #[func]
    pub fn set_grade(&mut self, grade: i32) -> bool {
        if let Some(valid) = Grade::from_u8(grade as u8) {
            self.economy.selected_grade = valid.as_u8();
            // Reset adaptive tier to Standard when switching grades
            self.last_difficulty = DifficultyTier::Standard;
            true
        } else {
            false
        }
    }

    #[func]
    pub fn get_grade(&self) -> i32 {
        i32::from(self.economy.selected_grade)
    }

    /// Returns metadata for all 4 Districts and all 17 Mini-Games as JSON.
    #[func]
    pub fn get_districts_json(&self) -> GString {
        let json = serde_json::to_string(&all_districts_metadata()).unwrap_or_else(|_| "[]".into());
        GString::from(json.as_str())
    }

    /// Synchronizes daily missions to the current local calendar date (`YYYY-MM-DD`).
    #[func]
    pub fn sync_daily_date(&mut self, date_iso: GString) -> bool {
        self.economy.sync_daily_date(&date_iso.to_string())
    }

    /// Starts a new 5-question session for the given mini-game ID (e.g. `"bridge_crossing"`).
    #[func]
    pub fn start_session(&mut self, minigame_id: GString) -> GString {
        let raw_id = minigame_id.to_string();
        let grade = Grade::from_u8(self.economy.selected_grade).unwrap_or(Grade::Grade1);

        let resp = match MiniGameId::from_str_id(&raw_id) {
            Some(game_id) => {
                let session =
                    MiniGameSession::start(game_id, grade, self.last_difficulty, &mut self.rng);
                let first_question = session.current_question.clone();
                self.active_session = Some(session);

                StartSessionResponse {
                    ok: true,
                    error: None,
                    minigame_id: raw_id,
                    grade: grade.as_u8(),
                    total_questions: QUESTIONS_PER_SESSION,
                    question: Some(first_question),
                }
            }
            None => StartSessionResponse {
                ok: false,
                error: Some(format!("Unknown minigame_id: {raw_id}")),
                minigame_id: raw_id,
                grade: grade.as_u8(),
                total_questions: QUESTIONS_PER_SESSION,
                question: None,
            },
        };

        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Returns the active question JSON, or `{}` if no session is running.
    #[func]
    pub fn get_current_question_json(&self) -> GString {
        match &self.active_session {
            Some(session) => {
                let json = serde_json::to_string(&session.current_question)
                    .unwrap_or_else(|_| "{}".into());
                GString::from(json.as_str())
            }
            None => GString::from("{}"),
        }
    }

    /// On-demand hint for Grade 3 (or anytime the player taps the Si 0 hint button).
    #[func]
    pub fn request_hint(&self) -> GString {
        match &self.active_session {
            Some(session) => GString::from(session.current_question.hint_text.as_str()),
            None => GString::from(""),
        }
    }

    /// Submits an answer for the current question, updating adaptive difficulty,
    /// coins, stars, daily missions, and badges.
    #[func]
    pub fn submit_answer(&mut self, answer: i32) -> GString {
        let Some(session) = self.active_session.as_mut() else {
            let err = SubmitAnswerResponse {
                ok: false,
                error: Some("No active mini-game session".to_string()),
                evaluation: None,
                coins_earned_this_answer: 0,
                next_question: None,
                session_reward: None,
                total_stars: self.economy.total_stars,
                total_coins: self.economy.coins,
            };
            let json = serde_json::to_string(&err).unwrap_or_else(|_| "{}".into());
            return GString::from(json.as_str());
        };

        let eval = session.submit_answer(answer, &mut self.rng);
        self.last_difficulty = session.difficulty.tier;

        let coins_earned = if eval.is_correct {
            self.economy.record_correct_answer(eval.current_streak)
        } else {
            self.economy.record_wrong_answer();
            0
        };

        let mut session_reward = None;
        let next_question = if eval.session_finished {
            let report = self.economy.record_session_complete(
                session.minigame_id.as_str_id(),
                session.correct_on_first_try,
                QUESTIONS_PER_SESSION as u8,
                session.had_any_wrong,
            );
            session_reward = Some(report);
            None
        } else if eval.is_correct {
            Some(session.current_question.clone())
        } else {
            None
        };

        let resp = SubmitAnswerResponse {
            ok: true,
            error: None,
            evaluation: Some(eval),
            coins_earned_this_answer: coins_earned,
            next_question,
            session_reward,
            total_stars: self.economy.total_stars,
            total_coins: self.economy.coins,
        };

        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Returns a full snapshot of currency, loadout, daily missions, badges, and preferences.
    #[func]
    pub fn get_economy_snapshot_json(&self) -> GString {
        let snapshot = EconomySnapshot {
            selected_grade: self.economy.selected_grade,
            total_stars: self.economy.total_stars,
            coins: self.economy.coins,
            best_stars_by_game: &self.economy.best_stars_by_game,
            owned_items: &self.economy.owned_items,
            voucher_inventory: &self.economy.voucher_inventory,
            loadout: &self.economy.loadout,
            daily_date: &self.economy.daily_date,
            daily_missions: &self.economy.daily_missions,
            badges: self.economy.badge_list(),
            preferences: &self.economy.preferences,
        };
        let json = serde_json::to_string(&snapshot).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Returns the MathMart (Kios Si 0) catalog as JSON.
    #[func]
    pub fn get_shop_catalog_json(&self) -> GString {
        let json = serde_json::to_string(&mathmart_catalog()).unwrap_or_else(|_| "[]".into());
        GString::from(json.as_str())
    }

    /// Validates and executes a MathMart purchase (strict anti-minus).
    #[func]
    pub fn purchase_shop_item(&mut self, item_id: GString) -> GString {
        let resp = match self.economy.purchase_item(&item_id.to_string()) {
            Ok(receipt) => ShopActionResponse {
                ok: true,
                data: Some(receipt),
                error: None,
            },
            Err(err) => ShopActionResponse {
                ok: false,
                data: None,
                error: Some(err),
            },
        };
        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Equips an owned Si 0 accessory, floating companion, or places a district decoration.
    #[func]
    pub fn equip_shop_item(&mut self, item_id: GString) -> GString {
        let resp = match self.economy.equip_item(&item_id.to_string()) {
            Ok(()) => ShopActionResponse {
                ok: true,
                data: Some(self.economy.loadout.clone()),
                error: None,
            },
            Err(err) => ShopActionResponse {
                ok: false,
                data: None,
                error: Some(err),
            },
        };
        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Claims a completed daily mission's coin reward.
    #[func]
    pub fn claim_daily_mission(&mut self, mission_id: GString) -> GString {
        let resp = match self.economy.claim_daily_mission(&mission_id.to_string()) {
            Ok(receipt) => ShopActionResponse {
                ok: true,
                data: Some(receipt),
                error: None,
            },
            Err(err) => ShopActionResponse {
                ok: false,
                data: None,
                error: Some(err),
            },
        };
        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Updates saved audio/TTS preferences.
    #[func]
    pub fn set_audio_preferences(
        &mut self,
        bgm_enabled: bool,
        sfx_enabled: bool,
        bgm_volume: f32,
        sfx_volume: f32,
        auto_tts_enabled: bool,
    ) {
        self.economy.preferences.bgm_enabled = bgm_enabled;
        self.economy.preferences.sfx_enabled = sfx_enabled;
        self.economy.preferences.bgm_volume = bgm_volume.clamp(0.0, 1.0);
        self.economy.preferences.sfx_volume = sfx_volume.clamp(0.0, 1.0);
        self.economy.preferences.auto_tts_enabled = auto_tts_enabled;
    }

    /// Exports the full save state as JSON string.
    #[func]
    pub fn export_save_json(&self) -> GString {
        match self.economy.to_json() {
            Ok(json) => GString::from(json.as_str()),
            Err(_) => GString::from("{}"),
        }
    }

    /// Imports and validates a JSON save string. Returns `true` on success.
    #[func]
    pub fn import_save_json(&mut self, json_str: GString) -> bool {
        match PlayerEconomyState::from_json(&json_str.to_string()) {
            Ok(restored) => {
                self.economy = restored;
                true
            }
            Err(_) => false,
        }
    }

    #[func]
    pub fn get_stars(&self) -> i32 {
        self.economy.total_stars as i32
    }

    #[func]
    pub fn get_coins(&self) -> i32 {
        self.economy.coins as i32
    }

    /// Returns the full 4-District / 17-Mini-Game JSON specification.
    #[func]
    pub fn get_minigames_schema_json(&self) -> GString {
        GString::from(schema::MINIGAMES_CATALOG_JSON)
    }

    /// Returns the full 18-item MathMart shop catalog JSON with savings tiers.
    #[func]
    pub fn get_mathmart_schema_json(&self) -> GString {
        GString::from(schema::MATHMART_CATALOG_JSON)
    }

    /// Returns the 10 Daily Mission templates & 10 Achievement Badges JSON.
    #[func]
    pub fn get_missions_badges_schema_json(&self) -> GString {
        GString::from(schema::MISSIONS_AND_BADGES_JSON)
    }
}
