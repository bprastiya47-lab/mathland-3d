//! Dual-Currency Token Economy, MathMart Shop, Daily Missions, Achievement Badges,
//! and JSON Save/Load state for MathLand 3D.
//!
//! Educational Psychology Design Notes:
//! - **Stars (⭐)** represent mastery & effort (never spent, never lost) to reinforce
//!   competence and intrinsic progress tracking.
//! - **Coins (🪙)** act as an extrinsic spendable token economy at MathMart (Kios Si 0)
//!   with strict anti-minus validation so children can practice budgeting safely.
//! - **Growth Mindset Badges** celebrate persistence and trying again after mistakes.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

pub const SAVE_SCHEMA_VERSION: u32 = 1;
pub const COINS_PER_CORRECT_ANSWER: u32 = 10;
pub const STREAK_BONUS_3: u32 = 5;
pub const STREAK_BONUS_5: u32 = 15;

/// Categories sold at the physical 3D MathMart / Kios Si 0 building.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ShopCategory {
    Si0Accessory,
    DistrictDecoration,
    FloatingCompanion,
    ParentTeacherVoucher,
}

/// Static catalog entry for an item available in MathMart.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ShopItem {
    pub id: String,
    pub name: String,
    pub description: String,
    pub category: ShopCategory,
    pub price_coins: u32,
    /// Vouchers can be purchased multiple times; cosmetics/decorations are one-time unlocks.
    pub is_consumable: bool,
    /// Optional district id (`desa_angka`, `menara_logika`, `teluk_geometri`, `pasar_dunia_nyata`).
    pub target_district: Option<String>,
}

/// Typed validation errors for economy & shop transactions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum EconomyError {
    ItemNotFound { item_id: String },
    AlreadyOwned { item_id: String },
    InsufficientCoins { required: u32, available: u32 },
    ItemNotOwned { item_id: String },
    ItemNotEquippable { item_id: String },
    MissionNotFound { mission_id: String },
    MissionIncomplete { mission_id: String, current: u32, target: u32 },
    MissionAlreadyClaimed { mission_id: String },
    InvalidSaveData { reason: String },
}

/// What kind of player action increments a daily mission.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MissionKind {
    CompleteSessions,
    CorrectAnswers,
    ReachStreak3,
}

/// One of the 3 rotating daily missions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DailyMission {
    pub id: String,
    pub title: String,
    pub kind: MissionKind,
    pub target: u32,
    pub progress: u32,
    pub reward_coins: u32,
    pub claimed: bool,
}

impl DailyMission {
    pub fn is_completed(&self) -> bool {
        self.progress >= self.target
    }

    pub fn record_progress(&mut self, amount: u32) {
        self.progress = self.progress.saturating_add(amount).min(self.target);
    }
}

/// Achievement badge definition + unlock state.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BadgeInfo {
    pub id: String,
    pub title: String,
    pub description: String,
    pub unlocked: bool,
}

/// Equipped cosmetics for Si 0 and active floating companion.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct EquippedLoadout {
    pub si0_accessory: Option<String>,
    pub floating_companion: Option<String>,
    pub placed_decorations: BTreeSet<String>,
}

/// User audio & accessibility preferences stored alongside save data.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PlayerPreferences {
    pub bgm_enabled: bool,
    pub sfx_enabled: bool,
    pub bgm_volume: f32,
    pub sfx_volume: f32,
    pub auto_tts_enabled: bool,
}

impl Default for PlayerPreferences {
    fn default() -> Self {
        Self {
            bgm_enabled: true,
            sfx_enabled: true,
            bgm_volume: 0.75,
            sfx_volume: 0.90,
            auto_tts_enabled: true,
        }
    }
}

/// Outcome returned when purchasing a MathMart item.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PurchaseReceipt {
    pub item_id: String,
    pub item_name: String,
    pub spent_coins: u32,
    pub remaining_coins: u32,
    pub voucher_count: Option<u32>,
    pub newly_unlocked_badges: Vec<String>,
}

/// Outcome returned when claiming a completed daily mission.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MissionClaimReceipt {
    pub mission_id: String,
    pub reward_coins: u32,
    pub total_coins: u32,
}

/// Summary of coins/stars awarded after finishing a 5-question session.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SessionRewardReport {
    pub stars_earned: u8,
    pub new_star_delta: u8,
    pub total_stars: u32,
    pub bonus_coins_awarded: u32,
    pub total_coins: u32,
    pub newly_unlocked_badges: Vec<String>,
}

/// Complete serializable player save state (stored as JSON in Godot `user://` / IndexedDB).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PlayerEconomyState {
    pub schema_version: u32,
    pub selected_grade: u8,
    /// Progress currency: NEVER deducted.
    pub total_stars: u32,
    /// Spendable MathMart currency: guarded by anti-minus checked arithmetic.
    pub coins: u32,
    /// Best star score (0..=3) achieved per mini-game ID.
    pub best_stars_by_game: BTreeMap<String, u8>,
    /// Lifetime counters for badges & analytics.
    pub total_sessions_completed: u32,
    pub total_correct_answers: u32,
    pub total_wrong_answers: u32,
    pub highest_streak: u32,
    /// Owned one-time items (accessories, decorations, companions).
    pub owned_items: BTreeSet<String>,
    /// Owned consumable real-world parent/teacher reward vouchers (item_id -> quantity).
    pub voucher_inventory: BTreeMap<String, u32>,
    /// Currently equipped cosmetics & placed district decorations.
    pub loadout: EquippedLoadout,
    /// ISO date string (`YYYY-MM-DD`) of the active daily missions.
    pub daily_date: String,
    /// Always 3 daily missions.
    pub daily_missions: Vec<DailyMission>,
    /// Unlocked achievement badge IDs.
    pub unlocked_badges: BTreeSet<String>,
    /// Saved audio & TTS toggles.
    pub preferences: PlayerPreferences,
}

impl Default for PlayerEconomyState {
    fn default() -> Self {
        Self {
            schema_version: SAVE_SCHEMA_VERSION,
            selected_grade: 1,
            total_stars: 0,
            coins: 0,
            best_stars_by_game: BTreeMap::new(),
            total_sessions_completed: 0,
            total_correct_answers: 0,
            total_wrong_answers: 0,
            highest_streak: 0,
            owned_items: BTreeSet::new(),
            voucher_inventory: BTreeMap::new(),
            loadout: EquippedLoadout::default(),
            daily_date: "1970-01-01".to_string(),
            daily_missions: default_daily_missions(),
            unlocked_badges: BTreeSet::new(),
            preferences: PlayerPreferences::default(),
        }
    }
}

/// Returns the canonical 3 daily missions.
pub fn default_daily_missions() -> Vec<DailyMission> {
    vec![
        DailyMission {
            id: "daily_play_1_session".to_string(),
            title: "Selesaikan 1 permainan di pulau mana saja".to_string(),
            kind: MissionKind::CompleteSessions,
            target: 1,
            progress: 0,
            reward_coins: 25,
            claimed: false,
        },
        DailyMission {
            id: "daily_answer_10_correct".to_string(),
            title: "Jawab 10 soal dengan tepat".to_string(),
            kind: MissionKind::CorrectAnswers,
            target: 10,
            progress: 0,
            reward_coins: 30,
            claimed: false,
        },
        DailyMission {
            id: "daily_streak_3".to_string(),
            title: "Raih 3 jawaban benar berturut-turut".to_string(),
            kind: MissionKind::ReachStreak3,
            target: 1,
            progress: 0,
            reward_coins: 20,
            claimed: false,
        },
    ]
}

/// Returns the static MathMart (Kios Si 0) catalog across all 4 required categories.
pub fn mathmart_catalog() -> Vec<ShopItem> {
    vec![
        // 1. Si 0 Accessories
        ShopItem {
            id: "acc_star_glasses".to_string(),
            name: "Kacamata Bintang Si 0".to_string(),
            description: "Kacamata kayu berbentuk bintang yang keren untuk Si 0!".to_string(),
            category: ShopCategory::Si0Accessory,
            price_coins: 40,
            is_consumable: false,
            target_district: None,
        },
        ShopItem {
            id: "acc_chef_hat".to_string(),
            name: "Topi Koki Cilik".to_string(),
            description: "Topi putih empuk untuk Si 0 saat main di Pasar Dunia Nyata.".to_string(),
            category: ShopCategory::Si0Accessory,
            price_coins: 55,
            is_consumable: false,
            target_district: None,
        },
        ShopItem {
            id: "acc_explorer_cap".to_string(),
            name: "Topi Penjelajah Pulau".to_string(),
            description: "Topi petualang warna krem hangat untuk menjelajah 4 distrik.".to_string(),
            category: ShopCategory::Si0Accessory,
            price_coins: 65,
            is_consumable: false,
            target_district: None,
        },
        // 2. 4-District Decorations
        ShopItem {
            id: "dec_desa_lanterns".to_string(),
            name: "Lampion Hangat Desa Angka".to_string(),
            description: "Menambah lampion kayu menyala indah di Desa Angka saat malam.".to_string(),
            category: ShopCategory::DistrictDecoration,
            price_coins: 50,
            is_consumable: false,
            target_district: Some("desa_angka".to_string()),
        },
        ShopItem {
            id: "dec_menara_banners".to_string(),
            name: "Bendera Pola Menara Logika".to_string(),
            description: "Hiasan bendera warna lavender & krem di Menara Logika.".to_string(),
            category: ShopCategory::DistrictDecoration,
            price_coins: 50,
            is_consumable: false,
            target_district: Some("menara_logika".to_string()),
        },
        ShopItem {
            id: "dec_teluk_lighthouse".to_string(),
            name: "Mercusuar Mini Teluk".to_string(),
            description: "Mercusuar kayu mungil di tepi pantai Teluk Geometri.".to_string(),
            category: ShopCategory::DistrictDecoration,
            price_coins: 60,
            is_consumable: false,
            target_district: Some("teluk_geometri".to_string()),
        },
        ShopItem {
            id: "dec_pasar_pinwheels".to_string(),
            name: "Kincir Angin Warna Pasar".to_string(),
            description: "Kincir angin warna koral & merah muda yang berputar riang.".to_string(),
            category: ShopCategory::DistrictDecoration,
            price_coins: 60,
            is_consumable: false,
            target_district: Some("pasar_dunia_nyata".to_string()),
        },
        // 3. Floating Companions
        ShopItem {
            id: "comp_butterfly".to_string(),
            name: "Kupu-Kupu Kayu".to_string(),
            description: "Kupu-kupu warna pastel yang terbang menemani Si 0.".to_string(),
            category: ShopCategory::FloatingCompanion,
            price_coins: 75,
            is_consumable: false,
            target_district: None,
        },
        ShopItem {
            id: "comp_bluebird".to_string(),
            name: "Burung Kecil Ceria".to_string(),
            description: "Burung low-poly mungil yang berkicau lembut saat kamu menang.".to_string(),
            category: ShopCategory::FloatingCompanion,
            price_coins: 85,
            is_consumable: false,
            target_district: None,
        },
        ShopItem {
            id: "comp_firefly".to_string(),
            name: "Kunang-Kunang Sahabat".to_string(),
            description: "Cahaya emas kecil yang bersinar hangat terutama di malam hari.".to_string(),
            category: ShopCategory::FloatingCompanion,
            price_coins: 90,
            is_consumable: false,
            target_district: None,
        },
        // 4. Real-World Parent/Teacher Reward Vouchers (consumable/repeatable)
        ShopItem {
            id: "voucher_story_choice".to_string(),
            name: "Voucher Pilih Cerita".to_string(),
            description: "Tunjukkan ke Orang Tua/Guru untuk memilih buku cerita hari ini!".to_string(),
            category: ShopCategory::ParentTeacherVoucher,
            price_coins: 80,
            is_consumable: true,
            target_district: None,
        },
        ShopItem {
            id: "voucher_star_sticker".to_string(),
            name: "Voucher Stiker Bintang Nyata".to_string(),
            description: "Tukar dengan 1 stiker bintang sungguhan dari Guru atau Orang Tua.".to_string(),
            category: ShopCategory::ParentTeacherVoucher,
            price_coins: 100,
            is_consumable: true,
            target_district: None,
        },
    ]
}

/// Computes stars earned for a 5-question session according to spec:
/// - 5/5 -> 3 stars
/// - 3..=4/5 -> 2 stars
/// - 1..=2/5 -> 1 star
/// - 0/5 -> 0 stars
pub fn calculate_session_stars(correct_answers: u8, total_questions: u8) -> u8 {
    if total_questions == 0 || correct_answers == 0 {
        return 0;
    }
    if correct_answers >= total_questions {
        3
    } else if correct_answers >= 3 {
        2
    } else {
        1
    }
}

impl PlayerEconomyState {
    pub fn new() -> Self {
        Self::default()
    }

    /// Resets daily missions if the calendar date (`YYYY-MM-DD`) has changed.
    /// Returns `true` if a daily reset occurred.
    pub fn sync_daily_date(&mut self, date_iso: &str) -> bool {
        if date_iso.is_empty() || self.daily_date == date_iso {
            return false;
        }
        self.daily_date = date_iso.to_string();
        self.daily_missions = default_daily_missions();
        true
    }

    /// Awards coins for a single correct answer + streak bonus.
    /// Returns the total coins earned for this answer.
    pub fn record_correct_answer(&mut self, current_streak: u32) -> u32 {
        self.total_correct_answers = self.total_correct_answers.saturating_add(1);
        if current_streak > self.highest_streak {
            self.highest_streak = current_streak;
        }

        let mut earned = COINS_PER_CORRECT_ANSWER;
        if current_streak == 3 {
            earned += STREAK_BONUS_3;
        } else if current_streak >= 5 && current_streak % 5 == 0 {
            earned += STREAK_BONUS_5;
        }

        self.coins = self.coins.saturating_add(earned);

        for mission in &mut self.daily_missions {
            match mission.kind {
                MissionKind::CorrectAnswers => mission.record_progress(1),
                MissionKind::ReachStreak3 if current_streak >= 3 => mission.record_progress(1),
                _ => {}
            }
        }

        self.evaluate_badges();
        earned
    }

    /// Tracks a wrong attempt (never deducts coins or stars).
    pub fn record_wrong_answer(&mut self) {
        self.total_wrong_answers = self.total_wrong_answers.saturating_add(1);
    }

    /// Finalizes a 5-question mini-game session, awards stars (never spent),
    /// updates daily missions, and unlocks any earned badges.
    pub fn record_session_complete(
        &mut self,
        minigame_id: &str,
        correct_answers: u8,
        total_questions: u8,
        had_mistakes_during_session: bool,
    ) -> SessionRewardReport {
        self.total_sessions_completed = self.total_sessions_completed.saturating_add(1);

        let stars_earned = calculate_session_stars(correct_answers, total_questions);
        let prev_best = *self.best_stars_by_game.get(minigame_id).unwrap_or(&0);
        let new_star_delta = stars_earned.saturating_sub(prev_best);

        if stars_earned > prev_best {
            self.best_stars_by_game
                .insert(minigame_id.to_string(), stars_earned);
        }
        // Stars accumulate monotonically (we add earned stars for progress, never subtracted).
        // Using `new_star_delta` for per-game mastery or `stars_earned`?
        // In elementary school gamification, awarding the session stars directly while also
        // tracking best stars per game keeps children motivated on replays!
        self.total_stars = self.total_stars.saturating_add(u32::from(stars_earned));

        // Gentle completion bonus so even a tough session feels rewarding (growth mindset).
        let bonus_coins_awarded = if stars_earned == 3 {
            15
        } else if stars_earned >= 1 {
            5
        } else {
            // Participation encouragement coin reward when trying all 5 questions!
            5
        };
        self.coins = self.coins.saturating_add(bonus_coins_awarded);

        for mission in &mut self.daily_missions {
            if mission.kind == MissionKind::CompleteSessions {
                mission.record_progress(1);
            }
        }

        let mut newly_unlocked = Vec::new();
        if had_mistakes_during_session
            && self.unlocked_badges.insert("zero_is_hero".to_string())
        {
            newly_unlocked.push("zero_is_hero".to_string());
        }
        newly_unlocked.extend(self.evaluate_badges());

        SessionRewardReport {
            stars_earned,
            new_star_delta,
            total_stars: self.total_stars,
            bonus_coins_awarded,
            total_coins: self.coins,
            newly_unlocked_badges: newly_unlocked,
        }
    }

    /// Strict anti-minus MathMart purchase validation.
    pub fn purchase_item(&mut self, item_id: &str) -> Result<PurchaseReceipt, EconomyError> {
        let catalog = mathmart_catalog();
        let item = catalog
            .into_iter()
            .find(|i| i.id == item_id)
            .ok_or_else(|| EconomyError::ItemNotFound {
                item_id: item_id.to_string(),
            })?;

        if !item.is_consumable && self.owned_items.contains(&item.id) {
            return Err(EconomyError::AlreadyOwned { item_id: item.id });
        }

        // Anti-minus check using checked_sub
        let remaining_coins =
            self.coins
                .checked_sub(item.price_coins)
                .ok_or(EconomyError::InsufficientCoins {
                    required: item.price_coins,
                    available: self.coins,
                })?;

        self.coins = remaining_coins;

        let voucher_count = if item.is_consumable {
            let entry = self.voucher_inventory.entry(item.id.clone()).or_insert(0);
            *entry = entry.saturating_add(1);
            Some(*entry)
        } else {
            self.owned_items.insert(item.id.clone());
            // Auto-place district decorations upon purchase for instant visual joy
            if item.category == ShopCategory::DistrictDecoration {
                self.loadout.placed_decorations.insert(item.id.clone());
            }
            None
        };

        let newly_unlocked_badges = self.evaluate_badges();

        Ok(PurchaseReceipt {
            item_id: item.id,
            item_name: item.name,
            spent_coins: item.price_coins,
            remaining_coins: self.coins,
            voucher_count,
            newly_unlocked_badges,
        })
    }

    /// Equips an owned Si 0 accessory, floating companion, or toggles a district decoration.
    pub fn equip_item(&mut self, item_id: &str) -> Result<(), EconomyError> {
        let catalog = mathmart_catalog();
        let item = catalog
            .into_iter()
            .find(|i| i.id == item_id)
            .ok_or_else(|| EconomyError::ItemNotFound {
                item_id: item_id.to_string(),
            })?;

        if !self.owned_items.contains(item_id) {
            return Err(EconomyError::ItemNotOwned {
                item_id: item_id.to_string(),
            });
        }

        match item.category {
            ShopCategory::Si0Accessory => {
                self.loadout.si0_accessory = Some(item.id);
                Ok(())
            }
            ShopCategory::FloatingCompanion => {
                self.loadout.floating_companion = Some(item.id);
                Ok(())
            }
            ShopCategory::DistrictDecoration => {
                self.loadout.placed_decorations.insert(item.id);
                Ok(())
            }
            ShopCategory::ParentTeacherVoucher => Err(EconomyError::ItemNotEquippable {
                item_id: item.id,
            }),
        }
    }

    /// Claims the coin reward for a completed daily mission.
    pub fn claim_daily_mission(
        &mut self,
        mission_id: &str,
    ) -> Result<MissionClaimReceipt, EconomyError> {
        let mission = self
            .daily_missions
            .iter_mut()
            .find(|m| m.id == mission_id)
            .ok_or_else(|| EconomyError::MissionNotFound {
                mission_id: mission_id.to_string(),
            })?;

        if mission.claimed {
            return Err(EconomyError::MissionAlreadyClaimed {
                mission_id: mission.id.clone(),
            });
        }
        if !mission.is_completed() {
            return Err(EconomyError::MissionIncomplete {
                mission_id: mission.id.clone(),
                current: mission.progress,
                target: mission.target,
            });
        }

        mission.claimed = true;
        let reward = mission.reward_coins;
        self.coins = self.coins.saturating_add(reward);

        Ok(MissionClaimReceipt {
            mission_id: mission_id.to_string(),
            reward_coins: reward,
            total_coins: self.coins,
        })
    }

    /// Checks and unlocks any newly earned achievement badges.
    pub fn evaluate_badges(&mut self) -> Vec<String> {
        let mut unlocked_now = Vec::new();
        let rules: [(&str, bool); 5] = [
            ("first_step", self.total_sessions_completed >= 1),
            ("streak_spark", self.highest_streak >= 3),
            ("star_collector_10", self.total_stars >= 10),
            (
                "shop_explorer",
                !self.owned_items.is_empty() || !self.voucher_inventory.is_empty(),
            ),
            ("math_friend_25", self.total_correct_answers >= 25),
        ];

        for (badge_id, condition) in rules {
            if condition && self.unlocked_badges.insert(badge_id.to_string()) {
                unlocked_now.push(badge_id.to_string());
            }
        }
        unlocked_now
    }

    /// Returns all achievement badges with their unlock status for UI display.
    pub fn badge_list(&self) -> Vec<BadgeInfo> {
        let defs = [
            (
                "first_step",
                "Langkah Pertama",
                "Menyelesaikan permainan pertamamu di MathLand 3D!",
            ),
            (
                "zero_is_hero",
                "Sahabat Si 0",
                "Tetap semangat menyelesaikan sesi walau sempat salah — salah itu bagian dari belajar!",
            ),
            (
                "streak_spark",
                "Bintang Beruntun",
                "Menjawab 3 soal benar berturut-turut.",
            ),
            (
                "star_collector_10",
                "Pengumpul Bintang",
                "Mengumpulkan 10 bintang kemajuan.",
            ),
            (
                "shop_explorer",
                "Pembeli Cerdas",
                "Menukar koin pertamamu di Kios MathMart Si 0.",
            ),
            (
                "math_friend_25",
                "Jagoan Berhitung",
                "Menjawab 25 soal matematika dengan tepat.",
            ),
        ];

        defs.into_iter()
            .map(|(id, title, desc)| BadgeInfo {
                id: id.to_string(),
                title: title.to_string(),
                description: desc.to_string(),
                unlocked: self.unlocked_badges.contains(id),
            })
            .collect()
    }

    /// Serializes save state to pretty JSON for `user://mathland_save.json` / IndexedDB.
    pub fn to_json(&self) -> Result<String, EconomyError> {
        serde_json::to_string_pretty(self).map_err(|e| EconomyError::InvalidSaveData {
            reason: e.to_string(),
        })
    }

    /// Deserializes and validates JSON save data.
    pub fn from_json(raw: &str) -> Result<Self, EconomyError> {
        let mut parsed: Self =
            serde_json::from_str(raw).map_err(|e| EconomyError::InvalidSaveData {
                reason: e.to_string(),
            })?;

        if !(1..=3).contains(&parsed.selected_grade) {
            return Err(EconomyError::InvalidSaveData {
                reason: format!("selected_grade {} out of range 1..=3", parsed.selected_grade),
            });
        }
        if parsed.daily_missions.len() != 3 {
            parsed.daily_missions = default_daily_missions();
        }
        parsed.preferences.bgm_volume = parsed.preferences.bgm_volume.clamp(0.0, 1.0);
        parsed.preferences.sfx_volume = parsed.preferences.sfx_volume.clamp(0.0, 1.0);
        Ok(parsed)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn session_star_thresholds_match_spec() {
        assert_eq!(calculate_session_stars(5, 5), 3);
        assert_eq!(calculate_session_stars(4, 5), 2);
        assert_eq!(calculate_session_stars(3, 5), 2);
        assert_eq!(calculate_session_stars(2, 5), 1);
        assert_eq!(calculate_session_stars(1, 5), 1);
        assert_eq!(calculate_session_stars(0, 5), 0);
    }

    #[test]
    fn dual_currency_anti_minus_and_stars_never_spent() {
        let mut eco = PlayerEconomyState::new();
        eco.record_session_complete("bridge_crossing", 5, 5, false);
        assert_eq!(eco.total_stars, 3);
        assert_eq!(eco.coins, 15);

        // Attempting to buy a 40-coin item with 15 coins must fail and keep coins untouched.
        let err = eco.purchase_item("acc_star_glasses").unwrap_err();
        assert_eq!(
            err,
            EconomyError::InsufficientCoins {
                required: 40,
                available: 15
            }
        );
        assert_eq!(eco.coins, 15);
        assert_eq!(eco.total_stars, 3);

        // Earn 3 correct answers (+10 +10 +15 streak bonus = +35 -> total 50 coins)
        assert_eq!(eco.record_correct_answer(1), 10);
        assert_eq!(eco.record_correct_answer(2), 10);
        assert_eq!(eco.record_correct_answer(3), 15);
        assert_eq!(eco.coins, 50);

        // Purchase succeeds, leaves 10 coins, stars remain untouched at 3
        let receipt = eco.purchase_item("acc_star_glasses").unwrap();
        assert_eq!(receipt.spent_coins, 40);
        assert_eq!(receipt.remaining_coins, 10);
        assert_eq!(eco.total_stars, 3);

        // Buying non-consumable twice fails
        let dup_err = eco.purchase_item("acc_star_glasses").unwrap_err();
        assert_eq!(
            dup_err,
            EconomyError::AlreadyOwned {
                item_id: "acc_star_glasses".to_string()
            }
        );

        // Equipping owned accessory works
        eco.equip_item("acc_star_glasses").unwrap();
        assert_eq!(
            eco.loadout.si0_accessory.as_deref(),
            Some("acc_star_glasses")
        );
    }

    #[test]
    fn consumable_vouchers_can_be_purchased_multiple_times() {
        let mut eco = PlayerEconomyState::new();
        eco.coins = 200;

        let r1 = eco.purchase_item("voucher_story_choice").unwrap();
        assert_eq!(r1.voucher_count, Some(1));
        assert_eq!(eco.coins, 120);

        let r2 = eco.purchase_item("voucher_story_choice").unwrap();
        assert_eq!(r2.voucher_count, Some(2));
        assert_eq!(eco.coins, 40);
    }

    #[test]
    fn daily_missions_progress_claim_and_date_reset() {
        let mut eco = PlayerEconomyState::new();
        assert!(eco.sync_daily_date("2026-05-01"));
        assert!(!eco.sync_daily_date("2026-05-01"));

        // Cannot claim before completion
        assert!(matches!(
            eco.claim_daily_mission("daily_play_1_session"),
            Err(EconomyError::MissionIncomplete { .. })
        ));

        // Finish a session -> completes daily_play_1_session
        eco.record_session_complete("math_builder", 4, 5, true);
        let claim = eco.claim_daily_mission("daily_play_1_session").unwrap();
        assert_eq!(claim.reward_coins, 25);
        assert!(eco.unlocked_badges.contains("zero_is_hero"));

        // Claiming twice fails
        assert!(matches!(
            eco.claim_daily_mission("daily_play_1_session"),
            Err(EconomyError::MissionAlreadyClaimed { .. })
        ));

        // Next day resets missions cleanly
        assert!(eco.sync_daily_date("2026-05-02"));
        assert!(!eco.daily_missions[0].claimed);
        assert_eq!(eco.daily_missions[0].progress, 0);
    }

    #[test]
    fn save_load_json_roundtrip_and_validation() {
        let mut eco = PlayerEconomyState::new();
        eco.selected_grade = 2;
        eco.coins = 120;
        eco.total_stars = 9;
        eco.purchase_item("dec_desa_lanterns").unwrap();

        let json = eco.to_json().unwrap();
        let restored = PlayerEconomyState::from_json(&json).unwrap();
        assert_eq!(eco, restored);
        assert!(restored
            .loadout
            .placed_decorations
            .contains("dec_desa_lanterns"));

        // Invalid grade rejected
        let bad_json = json.replace("\"selected_grade\": 2", "\"selected_grade\": 9");
        assert!(matches!(
            PlayerEconomyState::from_json(&bad_json),
            Err(EconomyError::InvalidSaveData { .. })
        ));
    }
}
