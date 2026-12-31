//! Dual-Currency Token Economy, MathMart Shop (18 items), Daily Missions (10 templates -> 3/day),
//! Achievement Badges (10 badges), Parent/Teacher Voucher Codes, and JSON Save/Load state.
//!
//! Powered directly by `crate::schema` JSON catalogs (`mathmart_catalog.json` &
//! `missions_and_badges.json`) as the single source of truth.

use crate::schema::{
    load_mathmart_catalog, load_missions_and_badges_catalog, BadgeCategory, BadgeUnlockCondition,
    DistrictId, MathMartCategory, MathMartItemSpec, MissionTrigger,
};
use crate::story::StoryState;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

pub const SAVE_SCHEMA_VERSION: u32 = 3;
pub const COINS_PER_CORRECT_ANSWER: u32 = 10;
pub const STREAK_BONUS_3: u32 = 5;
pub const STREAK_BONUS_5: u32 = 15;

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

/// Active daily mission instance (3 active slots rotated per calendar day).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DailyMission {
    pub id: String,
    pub title: String,
    pub description: String,
    pub trigger: MissionTrigger,
    pub target: u32,
    pub progress: u32,
    pub reward_coins: u32,
    pub district_filter: Option<DistrictId>,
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

/// Achievement badge view returned to Godot UI.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BadgeInfo {
    pub id: String,
    pub title: String,
    pub description: String,
    pub category: BadgeCategory,
    pub psychology_pillar: String,
    pub bonus_coins: u32,
    pub unlocked: bool,
}

/// Human-readable Parent/Teacher real-world voucher issued at MathMart.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VoucherRecord {
    pub item_id: String,
    pub item_name: String,
    pub code: String,
    pub issued_date: String,
}

/// Equipped cosmetics for Si 0, floating companion, and active district decorations.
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
    pub generated_voucher_code: Option<String>,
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
    pub answer_coins_earned: u32,
    pub streak_bonus_coins: u32,
    pub bonus_coins_awarded: u32,
    pub total_session_coins: u32,
    pub total_coins: u32,
    pub best_streak: u32,
    pub newly_unlocked_badges: Vec<String>,
}

/// Complete serializable player save state (stored in `user://save.json` / IndexedDB).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PlayerEconomyState {
    pub schema_version: u32,
    pub selected_grade: u8,
    /// Progress currency: NEVER deducted.
    pub total_stars: u32,
    /// Spendable MathMart currency: strictly guarded by checked subtraction.
    pub coins: u32,
    #[serde(default)]
    pub peak_coins_saved: u32,
    /// Best star score (0..=3) achieved per mini-game ID.
    pub best_stars_by_game: BTreeMap<String, u8>,
    /// Lifetime counters for badges & Educational Psychology telemetry.
    pub total_sessions_completed: u32,
    #[serde(default)]
    pub sessions_completed_with_retry: u32,
    #[serde(default)]
    pub night_sessions_completed: u32,
    pub total_correct_answers: u32,
    pub total_wrong_answers: u32,
    pub highest_streak: u32,
    #[serde(default)]
    pub unique_districts_played: BTreeSet<String>,
    #[serde(default)]
    pub total_shop_purchases: u32,
    #[serde(default)]
    pub vouchers_purchased: u32,
    /// Owned one-time items (accessories, decorations, companions).
    pub owned_items: BTreeSet<String>,
    /// Owned consumable real-world parent/teacher reward vouchers (item_id -> quantity).
    pub voucher_inventory: BTreeMap<String, u32>,
    /// Generated parent/teacher voucher redemption codes.
    #[serde(default)]
    pub voucher_codes: Vec<VoucherRecord>,
    /// Currently equipped cosmetics & placed district decorations.
    pub loadout: EquippedLoadout,
    /// ISO date string (`YYYY-MM-DD`) of the active daily missions.
    pub daily_date: String,
    /// Always 3 active daily missions rotated from the 10 schema templates.
    pub daily_missions: Vec<DailyMission>,
    /// Unlocked achievement badge IDs.
    pub unlocked_badges: BTreeSet<String>,
    /// Saved audio & TTS toggles.
    pub preferences: PlayerPreferences,
    /// Phase 4 Campaign Story, 4 Harmony Crystals, 12 Lore Logs, and Main/Side Quests.
    #[serde(default)]
    pub story: StoryState,
}

impl Default for PlayerEconomyState {
    fn default() -> Self {
        Self {
            schema_version: SAVE_SCHEMA_VERSION,
            selected_grade: 1,
            total_stars: 0,
            coins: 0,
            peak_coins_saved: 0,
            best_stars_by_game: BTreeMap::new(),
            total_sessions_completed: 0,
            sessions_completed_with_retry: 0,
            night_sessions_completed: 0,
            total_correct_answers: 0,
            total_wrong_answers: 0,
            highest_streak: 0,
            unique_districts_played: BTreeSet::new(),
            total_shop_purchases: 0,
            vouchers_purchased: 0,
            owned_items: BTreeSet::new(),
            voucher_inventory: BTreeMap::new(),
            voucher_codes: Vec::new(),
            loadout: EquippedLoadout::default(),
            daily_date: "1970-01-01".to_string(),
            daily_missions: build_daily_missions_for_date("1970-01-01"),
            unlocked_badges: BTreeSet::new(),
            preferences: PlayerPreferences::default(),
            story: StoryState::default(),
        }
    }
}

/// Loads all 18 MathMart items directly from `godot_project/data/mathmart_catalog.json`.
pub fn mathmart_catalog() -> Vec<MathMartItemSpec> {
    load_mathmart_catalog()
        .map(|c| c.items)
        .unwrap_or_default()
}

/// Deterministically selects 3 balanced daily missions from the 10 templates for `date_iso`.
pub fn build_daily_missions_for_date(date_iso: &str) -> Vec<DailyMission> {
    let Ok(catalog) = load_missions_and_badges_catalog() else {
        return Vec::new();
    };
    let templates = catalog.daily_mission_templates;
    if templates.is_empty() {
        return Vec::new();
    }

    // Simple deterministic date hash so all 3 slots stay consistent on the same day
    // and rotate cleanly the next calendar day.
    let mut hash: usize = 0;
    for b in date_iso.bytes() {
        hash = hash.wrapping_mul(31).wrapping_add(usize::from(b));
    }

    // Always include 1 general play/accuracy mission, 1 district visit, and 1 streak/mindset mission
    let n = templates.len();
    let idx0 = hash % 3; // 0..=2 (play_1, play_2, correct_10)
    let idx1 = 4 + (hash % 4); // 4..=7 (one of the 4 districts)
    let idx2_pool = [3usize, 8usize, 9usize]; // streak_3, try_again_hero, interact_si0
    let idx2 = idx2_pool[(hash / 3) % idx2_pool.len()];

    [idx0, idx1, idx2]
        .into_iter()
        .filter(|&i| i < n)
        .map(|i| {
            let t = &templates[i];
            DailyMission {
                id: t.id.clone(),
                title: t.title.clone(),
                description: t.description.clone(),
                trigger: t.trigger,
                target: t.target,
                progress: 0,
                reward_coins: t.reward_coins,
                district_filter: t.district_filter,
                claimed: false,
            }
        })
        .collect()
}

/// Computes stars earned for a 5-question session:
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

fn district_slug_to_id(slug: &str) -> Option<DistrictId> {
    match slug {
        "desa_angka" => Some(DistrictId::DesaAngka),
        "menara_logika" => Some(DistrictId::MenaraLogika),
        "teluk_geometri" => Some(DistrictId::TelukGeometri),
        "pasar_dunia_nyata" => Some(DistrictId::PasarDuniaNyata),
        _ => None,
    }
}

impl PlayerEconomyState {
    pub fn new() -> Self {
        Self::default()
    }

    fn add_coins(&mut self, amount: u32) {
        self.coins = self.coins.saturating_add(amount);
        if self.coins > self.peak_coins_saved {
            self.peak_coins_saved = self.coins;
        }
    }

    /// Resets daily missions if the calendar date (`YYYY-MM-DD`) has changed.
    pub fn sync_daily_date(&mut self, date_iso: &str) -> bool {
        if date_iso.is_empty() || self.daily_date == date_iso {
            return false;
        }
        self.daily_date = date_iso.to_string();
        self.daily_missions = build_daily_missions_for_date(date_iso);
        true
    }

    /// Awards coins for a single correct answer + streak bonus.
    /// Returns `(base_coins, streak_bonus_coins)`.
    pub fn record_correct_answer_detailed(&mut self, current_streak: u32) -> (u32, u32) {
        self.total_correct_answers = self.total_correct_answers.saturating_add(1);
        if current_streak > self.highest_streak {
            self.highest_streak = current_streak;
        }

        let base = COINS_PER_CORRECT_ANSWER;
        let streak_bonus = if current_streak == 3 {
            STREAK_BONUS_3
        } else if current_streak >= 5 && current_streak % 5 == 0 {
            STREAK_BONUS_5
        } else {
            0
        };

        self.add_coins(base + streak_bonus);

        for mission in &mut self.daily_missions {
            match mission.trigger {
                MissionTrigger::CorrectAnswers => mission.record_progress(1),
                MissionTrigger::ReachStreak if current_streak >= mission.target => {
                    mission.progress = mission.target;
                }
                _ => {}
            }
        }

        self.evaluate_badges();
        (base, streak_bonus)
    }

    /// Convenience helper returning total coins earned for this answer.
    pub fn record_correct_answer(&mut self, current_streak: u32) -> u32 {
        let (base, bonus) = self.record_correct_answer_detailed(current_streak);
        base + bonus
    }

    /// Tracks a wrong attempt (never deducts coins or stars).
    pub fn record_wrong_answer(&mut self) {
        self.total_wrong_answers = self.total_wrong_answers.saturating_add(1);
    }

    /// Tracks playful clicks on Si 0 (for `dm_interact_si0` daily mission).
    pub fn record_si0_click(&mut self) {
        for mission in &mut self.daily_missions {
            if mission.trigger == MissionTrigger::InteractSi0Clicks {
                mission.record_progress(1);
            }
        }
    }

    /// Finalizes a 5-question mini-game session with full district/time context.
    #[allow(clippy::too_many_arguments)]
    pub fn record_session_complete_with_context(
        &mut self,
        minigame_id: &str,
        district_slug: &str,
        correct_answers: u8,
        total_questions: u8,
        had_mistakes_during_session: bool,
        is_night: bool,
        answer_coins_earned: u32,
        streak_bonus_coins: u32,
        best_streak: u32,
    ) -> SessionRewardReport {
        self.total_sessions_completed = self.total_sessions_completed.saturating_add(1);
        if had_mistakes_during_session {
            self.sessions_completed_with_retry =
                self.sessions_completed_with_retry.saturating_add(1);
        }
        if is_night {
            self.night_sessions_completed = self.night_sessions_completed.saturating_add(1);
        }
        if !district_slug.is_empty() {
            self.unique_districts_played
                .insert(district_slug.to_string());
        }

        let stars_earned = calculate_session_stars(correct_answers, total_questions);
        let prev_best = *self.best_stars_by_game.get(minigame_id).unwrap_or(&0);
        let new_star_delta = stars_earned.saturating_sub(prev_best);
        if stars_earned > prev_best {
            self.best_stars_by_game
                .insert(minigame_id.to_string(), stars_earned);
        }

        // Stars never decrease
        self.total_stars = self.total_stars.saturating_add(u32::from(stars_earned));

        // Completion bonus (growth mindset: finishing all 5 questions always feels rewarding)
        let bonus_coins_awarded = if stars_earned == 3 { 15 } else { 5 };
        self.add_coins(bonus_coins_awarded);

        let district_id = district_slug_to_id(district_slug);
        for mission in &mut self.daily_missions {
            match mission.trigger {
                MissionTrigger::CompleteSessions => mission.record_progress(1),
                MissionTrigger::CompleteDistrictSession
                    if mission.district_filter.is_some()
                        && mission.district_filter == district_id =>
                {
                    mission.record_progress(1);
                }
                MissionTrigger::CompleteSessionAfterRetry if had_mistakes_during_session => {
                    mission.record_progress(1);
                }
                _ => {}
            }
        }

        let newly_unlocked_badges = self.evaluate_badges();
        self.story.on_minigame_completed(district_slug);
        self.story.evaluate_alternate_ending(&self.best_stars_by_game);
        let total_session_coins = answer_coins_earned + streak_bonus_coins + bonus_coins_awarded;

        SessionRewardReport {
            stars_earned,
            new_star_delta,
            total_stars: self.total_stars,
            answer_coins_earned,
            streak_bonus_coins,
            bonus_coins_awarded,
            total_session_coins,
            total_coins: self.coins,
            best_streak,
            newly_unlocked_badges,
        }
    }

    /// Backwards-compatible wrapper for unit tests.
    pub fn record_session_complete(
        &mut self,
        minigame_id: &str,
        correct_answers: u8,
        total_questions: u8,
        had_mistakes_during_session: bool,
    ) -> SessionRewardReport {
        self.record_session_complete_with_context(
            minigame_id,
            "desa_angka",
            correct_answers,
            total_questions,
            had_mistakes_during_session,
            false,
            u32::from(correct_answers) * COINS_PER_CORRECT_ANSWER,
            0,
            u32::from(correct_answers),
        )
    }

    /// Strict anti-minus MathMart purchase validation backed by `mathmart_catalog.json`.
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

        // Strict anti-minus checked subtraction
        let remaining_coins =
            self.coins
                .checked_sub(item.price_coins)
                .ok_or(EconomyError::InsufficientCoins {
                    required: item.price_coins,
                    available: self.coins,
                })?;

        self.coins = remaining_coins;
        self.total_shop_purchases = self.total_shop_purchases.saturating_add(1);

        let mut generated_voucher_code = None;
        let voucher_count = if item.is_consumable {
            self.vouchers_purchased = self.vouchers_purchased.saturating_add(1);
            let entry = self.voucher_inventory.entry(item.id.clone()).or_insert(0);
            *entry = entry.saturating_add(1);

            let prefix = item
                .voucher_code_prefix
                .as_deref()
                .unwrap_or("ML-VCHR");
            let serial = 1000
                + ((self.vouchers_purchased.wrapping_mul(7919)
                    + self.total_shop_purchases.wrapping_mul(313)
                    + self.total_stars.wrapping_mul(17))
                    % 9000);
            let code = format!("{prefix}-{serial:04}");
            self.voucher_codes.push(VoucherRecord {
                item_id: item.id.clone(),
                item_name: item.name.clone(),
                code: code.clone(),
                issued_date: self.daily_date.clone(),
            });
            generated_voucher_code = Some(code);
            Some(*entry)
        } else {
            self.owned_items.insert(item.id.clone());
            // Auto-equip / auto-place newly bought item for immediate delight!
            match item.category {
                MathMartCategory::Si0Accessory => {
                    self.loadout.si0_accessory = Some(item.id.clone());
                }
                MathMartCategory::FloatingCompanion => {
                    self.loadout.floating_companion = Some(item.id.clone());
                }
                MathMartCategory::DistrictDecoration => {
                    self.loadout.placed_decorations.insert(item.id.clone());
                }
                MathMartCategory::ParentTeacherVoucher => {}
            }
            None
        };

        let newly_unlocked_badges = self.evaluate_badges();
        self.story.on_shop_purchase();

        Ok(PurchaseReceipt {
            item_id: item.id,
            item_name: item.name,
            spent_coins: item.price_coins,
            remaining_coins: self.coins,
            voucher_count,
            generated_voucher_code,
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
            MathMartCategory::Si0Accessory => {
                if self.loadout.si0_accessory.as_deref() == Some(item.id.as_str()) {
                    self.loadout.si0_accessory = None;
                } else {
                    self.loadout.si0_accessory = Some(item.id);
                }
                Ok(())
            }
            MathMartCategory::FloatingCompanion => {
                if self.loadout.floating_companion.as_deref() == Some(item.id.as_str()) {
                    self.loadout.floating_companion = None;
                } else {
                    self.loadout.floating_companion = Some(item.id);
                }
                Ok(())
            }
            MathMartCategory::DistrictDecoration => {
                if !self.loadout.placed_decorations.insert(item.id.clone()) {
                    self.loadout.placed_decorations.remove(&item.id);
                }
                Ok(())
            }
            MathMartCategory::ParentTeacherVoucher => Err(EconomyError::ItemNotEquippable {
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
        self.add_coins(reward);
        self.evaluate_badges();

        Ok(MissionClaimReceipt {
            mission_id: mission_id.to_string(),
            reward_coins: reward,
            total_coins: self.coins,
        })
    }

    /// Evaluates all 10 achievement badges from `missions_and_badges.json`.
    pub fn evaluate_badges(&mut self) -> Vec<String> {
        let Ok(catalog) = load_missions_and_badges_catalog() else {
            return Vec::new();
        };

        let mut unlocked_now = Vec::new();
        let mut bonus_to_add: u32 = 0;

        for badge in catalog.achievement_badges {
            if self.unlocked_badges.contains(&badge.id) {
                continue;
            }
            let met = match badge.condition {
                BadgeUnlockCondition::TotalSessionsCompleted { threshold } => {
                    self.total_sessions_completed >= threshold
                }
                BadgeUnlockCondition::SessionsCompletedWithRetry { threshold } => {
                    self.sessions_completed_with_retry >= threshold
                }
                BadgeUnlockCondition::HighestStreak { threshold } => {
                    self.highest_streak >= threshold
                }
                BadgeUnlockCondition::UniqueDistrictsPlayed { threshold } => {
                    self.unique_districts_played.len() as u32 >= threshold
                }
                BadgeUnlockCondition::TotalStars { threshold } => self.total_stars >= threshold,
                BadgeUnlockCondition::TotalShopPurchases { threshold } => {
                    self.total_shop_purchases >= threshold
                }
                BadgeUnlockCondition::PeakCoinsSaved { threshold } => {
                    self.peak_coins_saved >= threshold
                }
                BadgeUnlockCondition::VouchersPurchased { threshold } => {
                    self.vouchers_purchased >= threshold
                }
                BadgeUnlockCondition::NightSessionsCompleted { threshold } => {
                    self.night_sessions_completed >= threshold
                }
                BadgeUnlockCondition::TotalCorrectAnswers { threshold } => {
                    self.total_correct_answers >= threshold
                }
            };

            if met {
                self.unlocked_badges.insert(badge.id.clone());
                bonus_to_add = bonus_to_add.saturating_add(badge.bonus_coins);
                unlocked_now.push(badge.id);
            }
        }

        if bonus_to_add > 0 {
            self.add_coins(bonus_to_add);
        }
        unlocked_now
    }

    /// Returns all 10 achievement badges with their unlock status for MathMart UI.
    pub fn badge_list(&self) -> Vec<BadgeInfo> {
        let Ok(catalog) = load_missions_and_badges_catalog() else {
            return Vec::new();
        };
        catalog
            .achievement_badges
            .into_iter()
            .map(|b| BadgeInfo {
                unlocked: self.unlocked_badges.contains(&b.id),
                id: b.id,
                title: b.title,
                description: b.description,
                category: b.category,
                psychology_pillar: b.psychology_pillar,
                bonus_coins: b.bonus_coins,
            })
            .collect()
    }

    /// Serializes save state to pretty JSON for `user://save.json` / IndexedDB.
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
            parsed.daily_missions = build_daily_missions_for_date(&parsed.daily_date);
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
        // 15 completion bonus + 20 badge_first_step bonus = 35 coins
        assert_eq!(eco.coins, 35);

        // Attempting to buy a 60-coin item with 35 coins must fail and keep coins untouched.
        let err = eco.purchase_item("acc_star_glasses").unwrap_err();
        assert_eq!(
            err,
            EconomyError::InsufficientCoins {
                required: 60,
                available: 35
            }
        );
        assert_eq!(eco.coins, 35);
        assert_eq!(eco.total_stars, 3);

        // Earn 3 correct answers (+10 +10 +15 streak bonus = +35 -> total 70 coins)
        assert_eq!(eco.record_correct_answer(1), 10);
        assert_eq!(eco.record_correct_answer(2), 10);
        assert_eq!(eco.record_correct_answer(3), 15);
        assert_eq!(eco.coins, 70);

        // Purchase succeeds (60 coins spent, +20 first buy badge bonus -> 30 coins), stars untouched
        let receipt = eco.purchase_item("acc_star_glasses").unwrap();
        assert_eq!(receipt.spent_coins, 60);
        assert_eq!(eco.total_stars, 3);
        assert_eq!(
            eco.loadout.si0_accessory.as_deref(),
            Some("acc_star_glasses")
        );

        // Buying non-consumable twice fails
        let dup_err = eco.purchase_item("acc_star_glasses").unwrap_err();
        assert_eq!(
            dup_err,
            EconomyError::AlreadyOwned {
                item_id: "acc_star_glasses".to_string()
            }
        );
    }

    #[test]
    fn consumable_vouchers_generate_codes_and_stack() {
        let mut eco = PlayerEconomyState::new();
        eco.sync_daily_date("2026-05-01");
        eco.coins = 400;

        let r1 = eco.purchase_item("voucher_highfive_sticker").unwrap();
        assert_eq!(r1.voucher_count, Some(1));
        assert!(r1
            .generated_voucher_code
            .as_deref()
            .unwrap()
            .starts_with("ML-STKR-"));

        let r2 = eco.purchase_item("voucher_highfive_sticker").unwrap();
        assert_eq!(r2.voucher_count, Some(2));
        assert_eq!(eco.voucher_codes.len(), 2);
    }

    #[test]
    fn daily_missions_rotate_progress_claim_and_reset() {
        let mut eco = PlayerEconomyState::new();
        assert!(eco.sync_daily_date("2026-05-01"));
        assert!(!eco.sync_daily_date("2026-05-01"));
        assert_eq!(eco.daily_missions.len(), 3);

        // Complete a mission and verify claim
        let m0_id = eco.daily_missions[0].id.clone();
        eco.daily_missions[0].progress = eco.daily_missions[0].target;
        let claim = eco.claim_daily_mission(&m0_id).unwrap();
        assert!(claim.reward_coins >= 15);

        // Claiming twice fails
        assert!(matches!(
            eco.claim_daily_mission(&m0_id),
            Err(EconomyError::MissionAlreadyClaimed { .. })
        ));

        // Next day rotates and resets missions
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
