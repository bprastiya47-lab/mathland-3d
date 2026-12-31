//! GDExtension entry point and Godot 4 bridge for **MathLand 3D**.
//!
//! Exposes `MathLandCore` (inheriting `RefCounted`) to GDScript so `GameManager.gd`
//! can drive all mini-games, adaptive difficulty, dual currency, MathMart shop
//! validation, voucher codes, daily missions, badges, and JSON save/load cleanly
//! on both Desktop and HTML5/WebAssembly.

pub mod duel;
pub mod economy;
pub mod question_engine;
pub mod schema;
pub mod story;

use godot::prelude::*;
use serde::Serialize;

use crate::duel::{DuelId, DuelState};
use crate::economy::{
    mathmart_catalog, BadgeInfo, DailyMission, EconomyError, EquippedLoadout, PlayerEconomyState,
    PlayerPreferences, SessionRewardReport, VoucherRecord,
};
use crate::question_engine::{
    all_districts_metadata, AnswerEvaluation, DeterministicRng, DifficultyTier, Grade,
    MathQuestion, MiniGameId, MiniGameSession, QUESTIONS_PER_SESSION,
};
use crate::story::{DialogueMode, MoralChoice, StoryState};

struct MathLandExtension;

#[gdextension]
unsafe impl ExtensionLibrary for MathLandExtension {}

#[derive(Serialize)]
struct EconomySnapshot<'a> {
    selected_grade: u8,
    total_stars: u32,
    coins: u32,
    peak_coins_saved: u32,
    best_stars_by_game: &'a std::collections::BTreeMap<String, u8>,
    owned_items: &'a std::collections::BTreeSet<String>,
    voucher_inventory: &'a std::collections::BTreeMap<String, u32>,
    voucher_codes: &'a [VoucherRecord],
    loadout: &'a EquippedLoadout,
    daily_date: &'a str,
    daily_missions: &'a [DailyMission],
    badges: Vec<BadgeInfo>,
    preferences: &'a PlayerPreferences,
    story: &'a StoryState,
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
    streak_bonus_this_answer: u32,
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
    active_duel: Option<DuelState>,
    last_difficulty: DifficultyTier,
    is_night_context: bool,
}

#[godot_api]
impl IRefCounted for MathLandCore {
    fn init(base: Base<RefCounted>) -> Self {
        Self {
            base,
            rng: DeterministicRng::new(0x51A0_2026_0001),
            economy: PlayerEconomyState::new(),
            active_session: None,
            active_duel: None,
            last_difficulty: DifficultyTier::Standard,
            is_night_context: false,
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

    /// Updates whether the island is currently in Night phase (used for Night Owl badge).
    #[func]
    pub fn set_night_context(&mut self, is_night: bool) {
        self.is_night_context = is_night;
    }

    /// Sets the active elementary grade (`1`, `2`, or `3`).
    #[func]
    pub fn set_grade(&mut self, grade: i32) -> bool {
        if let Some(valid) = Grade::from_u8(grade as u8) {
            self.economy.selected_grade = valid.as_u8();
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

    /// Records a playful click on Si 0 (progresses `dm_interact_si0` daily mission).
    #[func]
    pub fn record_si0_interaction(&mut self) {
        self.economy.record_si0_click();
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
                streak_bonus_this_answer: 0,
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

        let (base_coins, streak_bonus) = if eval.is_correct {
            let (b, s) = self.economy.record_correct_answer_detailed(eval.current_streak);
            session.answer_coins_earned = session.answer_coins_earned.saturating_add(b);
            session.streak_bonus_coins = session.streak_bonus_coins.saturating_add(s);
            (b, s)
        } else {
            self.economy.record_wrong_answer();
            (0, 0)
        };

        let mut session_reward = None;
        let next_question = if eval.session_finished {
            let report = self.economy.record_session_complete_with_context(
                session.minigame_id.as_str_id(),
                session.minigame_id.district().as_slug(),
                session.correct_on_first_try,
                QUESTIONS_PER_SESSION as u8,
                session.had_any_wrong,
                self.is_night_context,
                session.answer_coins_earned,
                session.streak_bonus_coins,
                session.best_streak,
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
            coins_earned_this_answer: base_coins + streak_bonus,
            streak_bonus_this_answer: streak_bonus,
            next_question,
            session_reward,
            total_stars: self.economy.total_stars,
            total_coins: self.economy.coins,
        };

        let json = serde_json::to_string(&resp).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Returns a full snapshot of currency, loadout, voucher codes, daily missions, badges, and preferences.
    #[func]
    pub fn get_economy_snapshot_json(&self) -> GString {
        let snapshot = EconomySnapshot {
            selected_grade: self.economy.selected_grade,
            total_stars: self.economy.total_stars,
            coins: self.economy.coins,
            peak_coins_saved: self.economy.peak_coins_saved,
            best_stars_by_game: &self.economy.best_stars_by_game,
            owned_items: &self.economy.owned_items,
            voucher_inventory: &self.economy.voucher_inventory,
            voucher_codes: &self.economy.voucher_codes,
            loadout: &self.economy.loadout,
            daily_date: &self.economy.daily_date,
            daily_missions: &self.economy.daily_missions,
            badges: self.economy.badge_list(),
            preferences: &self.economy.preferences,
            story: &self.economy.story,
        };
        let json = serde_json::to_string(&snapshot).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Returns the MathMart (Kios Si 0) 18-item catalog as JSON.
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

    /// Equips/toggles an owned Si 0 accessory, floating companion, or district decoration.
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

    // ========================================================================
    // PHASE 4: STORY, QUESTS, LORE LOGS & TURN-BASED MATH DUELS
    // ========================================================================

    /// Returns the dual-layer story script & 12 Lore Logs JSON (`story_script.json`).
    #[func]
    pub fn get_story_script_json(&self) -> GString {
        GString::from(story::STORY_SCRIPT_JSON)
    }

    /// Returns current StoryState (Act, 4 Crystals, 12 Lore Logs, Quests, Mode Arsiparis).
    #[func]
    pub fn get_story_state_json(&self) -> GString {
        let json = serde_json::to_string(&self.economy.story).unwrap_or_else(|_| "{}".into());
        GString::from(json.as_str())
    }

    /// Switches dialogue mode between `"short"` (Grades 1–3) and `"full"` (philosophical).
    #[func]
    pub fn set_dialogue_mode(&mut self, mode_slug: GString) {
        let mode = if mode_slug.to_string() == "full" {
            DialogueMode::Full
        } else {
            DialogueMode::Short
        };
        self.economy.story.set_dialogue_mode(mode);
    }

    /// Toggles post-game Mode Arsiparis (harder pacing in duels).
    #[func]
    pub fn set_archivist_mode(&mut self, enabled: bool) -> bool {
        self.economy.story.set_archivist_mode_enabled(enabled)
    }

    /// Marks the Prologue complete and unlocks Act I.
    #[func]
    pub fn complete_prologue(&mut self) {
        self.economy.story.complete_prologue();
    }

    /// Records talking to a Hub NPC (`arsiparis`, `si1`, `penjaga_menara`, `si9`, `pedagang_pasar`).
    #[func]
    pub fn record_npc_talk(&mut self, npc_id: GString) -> GString {
        self.economy.story.record_npc_talk(&npc_id.to_string());
        self.get_story_state_json()
    }

    /// Collects a glowing Lore Log shard (`lore_01`..`lore_12`). Returns `true` if newly unlocked.
    #[func]
    pub fn unlock_lore_log(&mut self, lore_id: GString) -> bool {
        self.economy.story.unlock_lore_log(&lore_id.to_string())
    }

    /// Executes the Act IV moral choice (`"repair_fountain"` costs 20 coins with anti-minus check;
    /// `"save_for_goal"` preserves coins). Returns JSON `{ ok, dialogue_key, coins }`.
    #[func]
    pub fn make_act4_moral_choice(&mut self, choice_slug: GString) -> GString {
        let slug = choice_slug.to_string();
        if slug == "repair_fountain" {
            if let Some(rem) = self.economy.coins.checked_sub(20) {
                self.economy.coins = rem;
                self.economy.story.record_act4_moral_choice(MoralChoice::RepairFountain);
                let out = serde_json::json!({
                    "ok": true,
                    "choice": "repair_fountain",
                    "dialogue_key": "act4_moral_repair",
                    "coins": self.economy.coins
                });
                return GString::from(out.to_string().as_str());
            } else {
                let out = serde_json::json!({
                    "ok": false,
                    "error": "insufficient_coins",
                    "required": 20,
                    "available": self.economy.coins
                });
                return GString::from(out.to_string().as_str());
            }
        }
        self.economy.story.record_act4_moral_choice(MoralChoice::SaveForGoal);
        let out = serde_json::json!({
            "ok": true,
            "choice": "save_for_goal",
            "dialogue_key": "act4_moral_save",
            "coins": self.economy.coins
        });
        GString::from(out.to_string().as_str())
    }

    /// Claims a completed Main or Side Quest reward (coins + optional Lore Log).
    #[func]
    pub fn claim_quest_reward(&mut self, quest_id: GString) -> GString {
        match self.economy.story.claim_quest_reward(&quest_id.to_string()) {
            Ok(res) => {
                self.economy.coins = self.economy.coins.saturating_add(res.reward_coins);
                if self.economy.coins > self.economy.peak_coins_saved {
                    self.economy.peak_coins_saved = self.economy.coins;
                }
                self.economy.evaluate_badges();
                let out = serde_json::json!({
                    "ok": true,
                    "data": res,
                    "total_coins": self.economy.coins
                });
                GString::from(out.to_string().as_str())
            }
            Err(err) => {
                let out = serde_json::json!({
                    "ok": false,
                    "error": err
                });
                GString::from(out.to_string().as_str())
            }
        }
    }

    /// Starts one of the 5 Turn-Based Math Duels (`si1_rival`, `shadow_scale`, `si9_council`,
    /// `market_mirror`, `absolute_null`).
    #[func]
    pub fn start_duel(&mut self, duel_id: GString) -> GString {
        let raw = duel_id.to_string();
        let Some(id) = DuelId::from_str_id(&raw) else {
            let err = serde_json::json!({ "ok": false, "error": format!("Unknown duel: {raw}") });
            return GString::from(err.to_string().as_str());
        };
        let grade = Grade::from_u8(self.economy.selected_grade).unwrap_or(Grade::Grade1);
        let state = DuelState::start(
            id,
            grade,
            self.economy.story.archivist_mode_enabled,
            &mut self.rng,
        );
        let out = serde_json::json!({ "ok": true, "duel": state });
        self.active_duel = Some(state);
        GString::from(out.to_string().as_str())
    }

    /// Submits an answer in the active Turn-Based Math Duel.
    #[func]
    pub fn submit_duel_answer(&mut self, answer: i32) -> GString {
        let Some(duel) = self.active_duel.as_mut() else {
            let err = serde_json::json!({ "ok": false, "error": "No active duel" });
            return GString::from(err.to_string().as_str());
        };
        let mut outcome = duel.submit_answer(answer, &mut self.rng);
        if outcome.is_correct {
            self.economy.record_correct_answer(outcome.streak);
        } else {
            self.economy.record_wrong_answer();
        }
        if outcome.victory {
            let duel_slug = duel.duel_id.as_str_id();
            outcome.unlocked_crystal_index = self.economy.story.record_duel_victory(duel_slug);
            self.economy.coins = self.economy.coins.saturating_add(outcome.victory_coins);
            if self.economy.coins > self.economy.peak_coins_saved {
                self.economy.peak_coins_saved = self.economy.coins;
            }
            self.economy.story.evaluate_alternate_ending(&self.economy.best_stars_by_game);
            self.economy.evaluate_badges();
        }
        let out = serde_json::json!({
            "ok": true,
            "outcome": outcome,
            "total_coins": self.economy.coins,
            "total_stars": self.economy.total_stars,
            "alternate_ending_unlocked": self.economy.story.alternate_ending_unlocked
        });
        GString::from(out.to_string().as_str())
    }

    /// Triggers the 3-streak `Ledakan Kristal` special move in the active Duel.
    #[func]
    pub fn trigger_duel_crystal_burst(&mut self) -> GString {
        let Some(duel) = self.active_duel.as_mut() else {
            let err = serde_json::json!({ "ok": false, "error": "No active duel" });
            return GString::from(err.to_string().as_str());
        };
        let mut outcome = duel.trigger_crystal_burst(&mut self.rng);
        if outcome.victory {
            let duel_slug = duel.duel_id.as_str_id();
            outcome.unlocked_crystal_index = self.economy.story.record_duel_victory(duel_slug);
            self.economy.coins = self.economy.coins.saturating_add(outcome.victory_coins);
            self.economy.story.evaluate_alternate_ending(&self.economy.best_stars_by_game);
            self.economy.evaluate_badges();
        }
        let out = serde_json::json!({
            "ok": true,
            "outcome": outcome,
            "total_coins": self.economy.coins,
            "total_stars": self.economy.total_stars,
            "alternate_ending_unlocked": self.economy.story.alternate_ending_unlocked
        });
        GString::from(out.to_string().as_str())
    }

    /// Requests the Si 0 scaffolding hint for the active Duel turn.
    #[func]
    pub fn request_duel_hint(&self) -> GString {
        match &self.active_duel {
            Some(d) => GString::from(d.current_question.hint_text.as_str()),
            None => GString::from(""),
        }
    }
}
