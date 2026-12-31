//! Complete Educational Psychology & Game Systems Data Schema for **MathLand 3D**.
//!
//! Single-source-of-truth Rust `struct` and `enum` definitions mapped directly to:
//! - `godot_project/data/minigames_catalog.json` (4 Districts, 17 Mini-Games, Grade 1–3 params & scaffolding)
//! - `godot_project/data/mathmart_catalog.json` (18 MathMart items across 4 categories & Mischel savings tiers)
//! - `godot_project/data/missions_and_badges.json` (10 Daily Mission templates & 10 Achievement Badges)

use serde::{Deserialize, Serialize};
use serde_json::Value;

pub const MINIGAMES_CATALOG_JSON: &str =
    include_str!("../../godot_project/data/minigames_catalog.json");
pub const MATHMART_CATALOG_JSON: &str =
    include_str!("../../godot_project/data/mathmart_catalog.json");
pub const MISSIONS_AND_BADGES_JSON: &str =
    include_str!("../../godot_project/data/missions_and_badges.json");

// ============================================================================
// 1. DISTRICTS & 17 MINI-GAMES SCHEMA (Piaget, Vygotsky ZPD, Paivio Dual Coding)
// ============================================================================

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DistrictId {
    DesaAngka,
    MenaraLogika,
    TelukGeometri,
    PasarDuniaNyata,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MiniGameId {
    // District 1: Desa Angka & Operasi (5)
    MathBuilder,
    BridgeCrossing,
    NumberLineFrog,
    NumberParking,
    FairSharePenguins,
    // District 2: Menara Logika & Pola (4)
    BalanceScale,
    PlaceValueElevator,
    PatternTrain,
    VaultDecoder,
    // District 3: Teluk Geometri & Ukuran (4)
    ShapeSubmarine,
    MathLaunch,
    ClockTower,
    MeasurementGarden,
    // District 4: Pasar Dunia Nyata (4)
    IceCreamShop,
    FractionPizzeria,
    MiniGraphZoo,
    JumpPadMath,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ColorPalette {
    pub primary_hex: String,
    pub secondary_hex: String,
    pub accent_hex: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DistrictSpec {
    pub id: DistrictId,
    pub name: String,
    pub theme_focus: String,
    pub palette: ColorPalette,
    pub audio_layer_slug: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum InputMode {
    MultipleChoice,
    MultipleChoiceOrDrag,
    #[serde(rename = "interactive_3d_target")]
    Interactive3dTarget,
    DirectOrChoice,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DynamicDifficultyConfig {
    pub auto_lower_after_consecutive_wrongs: u8,
    pub auto_raise_after_consecutive_corrects: u8,
    pub tiers: Vec<String>,
}

/// Vygotsky ZPD Scaffolding Rules scaled per elementary grade.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScaffoldingRule {
    pub auto_tts: bool,
    pub choice_count_standard: u8,
    pub choice_count_gentle: u8,
    pub hint_after_wrongs: u8,
    pub input_mode: InputMode,
    pub concrete_aid: String,
}

/// Grade-specific math & interaction parameters (Piaget Concrete Operational stage).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GradeDifficultyParams {
    pub number_min: i32,
    pub number_max: i32,
    pub operations: Vec<String>,
    /// Mini-game-specific parameters (e.g. `fractions`, `shapes`, `minute_increments`, `mul_tables`).
    pub special_params: Value,
    pub scaffolding: ScaffoldingRule,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GradeTierMatrix {
    pub grade_1: GradeDifficultyParams,
    pub grade_2: GradeDifficultyParams,
    pub grade_3: GradeDifficultyParams,
}

impl GradeTierMatrix {
    pub fn for_grade(&self, grade: u8) -> &GradeDifficultyParams {
        match grade {
            1 => &self.grade_1,
            2 => &self.grade_2,
            _ => &self.grade_3,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MiniGameSpec {
    pub id: MiniGameId,
    pub district_id: DistrictId,
    pub title: String,
    pub indonesian_subtitle: String,
    pub core_mechanic: String,
    /// Paivio Dual Coding: concrete 3D visual/auditory cue paired with symbolic math.
    pub dual_coding_cue: String,
    pub grades: GradeTierMatrix,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MiniGamesCatalog {
    pub schema_version: u32,
    pub session_length_questions: u8,
    pub dynamic_difficulty: DynamicDifficultyConfig,
    pub districts: Vec<DistrictSpec>,
    pub minigames: Vec<MiniGameSpec>,
}

// ============================================================================
// 2. MATHMART SHOP CATALOG SCHEMA (Skinner Token Economy + Mischel Delay of Gratification)
// ============================================================================

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MathMartCategory {
    Si0Accessory,
    DistrictDecoration,
    FloatingCompanion,
    ParentTeacherVoucher,
}

/// Savings tiers explicitly structured to nurture Walter Mischel's Delay of Gratification.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SavingsTier {
    /// ~1 session (40–60 coins): early immediate reinforcement.
    QuickWin,
    /// ~2 sessions (80–120 coins): first taste of saving across sessions.
    ShortTermGoal,
    /// ~3–4 sessions (140–210 coins): intentional multi-session saving.
    MediumSavingsGoal,
    /// ~5–7 sessions (240–350 coins): big Delay of Gratification milestone.
    GrandMilestone,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MathMartItemSpec {
    pub id: String,
    pub name: String,
    pub description: String,
    pub category: MathMartCategory,
    pub price_coins: u32,
    pub savings_tier: SavingsTier,
    pub estimated_sessions: u8,
    pub is_consumable: bool,
    pub target_district: Option<DistrictId>,
    /// Prefix used to generate human-readable parent/teacher redemption codes (e.g., `ML-STKR-4829`).
    pub voucher_code_prefix: Option<String>,
    pub attach_socket: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MathMartCatalogSchema {
    pub schema_version: u32,
    pub items: Vec<MathMartItemSpec>,
}

// ============================================================================
// 3. DAILY MISSIONS (10 TEMPLATES) & ACHIEVEMENT BADGES (10 BADGES)
// ============================================================================

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MissionTrigger {
    CompleteSessions,
    CorrectAnswers,
    ReachStreak,
    CompleteDistrictSession,
    CompleteSessionAfterRetry,
    InteractSi0Clicks,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DailyMissionTemplate {
    pub id: String,
    pub title: String,
    pub description: String,
    pub trigger: MissionTrigger,
    pub target: u32,
    pub reward_coins: u32,
    pub district_filter: Option<DistrictId>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BadgeCategory {
    GrowthMindset,
    Mastery,
    Exploration,
    DelayOfGratification,
    Consistency,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum BadgeUnlockCondition {
    TotalSessionsCompleted { threshold: u32 },
    SessionsCompletedWithRetry { threshold: u32 },
    HighestStreak { threshold: u32 },
    UniqueDistrictsPlayed { threshold: u32 },
    TotalStars { threshold: u32 },
    TotalShopPurchases { threshold: u32 },
    PeakCoinsSaved { threshold: u32 },
    VouchersPurchased { threshold: u32 },
    NightSessionsCompleted { threshold: u32 },
    TotalCorrectAnswers { threshold: u32 },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AchievementBadgeSpec {
    pub id: String,
    pub title: String,
    pub description: String,
    pub category: BadgeCategory,
    pub psychology_pillar: String,
    pub condition: BadgeUnlockCondition,
    pub bonus_coins: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MissionsAndBadgesCatalog {
    pub schema_version: u32,
    pub active_daily_mission_slots: u8,
    pub daily_mission_templates: Vec<DailyMissionTemplate>,
    pub achievement_badges: Vec<AchievementBadgeSpec>,
}

// ============================================================================
// LOADERS
// ============================================================================

pub fn load_minigames_catalog() -> Result<MiniGamesCatalog, serde_json::Error> {
    serde_json::from_str(MINIGAMES_CATALOG_JSON)
}

pub fn load_mathmart_catalog() -> Result<MathMartCatalogSchema, serde_json::Error> {
    serde_json::from_str(MATHMART_CATALOG_JSON)
}

pub fn load_missions_and_badges_catalog() -> Result<MissionsAndBadgesCatalog, serde_json::Error> {
    serde_json::from_str(MISSIONS_AND_BADGES_JSON)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::{HashMap, HashSet};

    #[test]
    fn minigames_catalog_has_4_districts_and_17_unique_games() {
        let catalog = load_minigames_catalog().expect("minigames_catalog.json must parse");
        assert_eq!(catalog.session_length_questions, 5);
        assert_eq!(catalog.dynamic_difficulty.auto_lower_after_consecutive_wrongs, 2);
        assert_eq!(catalog.districts.len(), 4);
        assert_eq!(catalog.minigames.len(), 17);

        let mut seen_games = HashSet::new();
        let mut counts_by_district: HashMap<DistrictId, usize> = HashMap::new();

        for g in &catalog.minigames {
            assert!(seen_games.insert(g.id), "Duplicate minigame {:?}", g.id);
            *counts_by_district.entry(g.district_id).or_insert(0) += 1;

            // Grade 1 always uses auto-TTS and hints after 1 wrong
            assert!(g.grades.grade_1.scaffolding.auto_tts);
            assert_eq!(g.grades.grade_1.scaffolding.hint_after_wrongs, 1);
            // Grade 1-3 number bounds must be valid
            assert!(g.grades.grade_1.number_min <= g.grades.grade_1.number_max);
            assert!(g.grades.grade_2.number_min <= g.grades.grade_2.number_max);
            assert!(g.grades.grade_3.number_min <= g.grades.grade_3.number_max);
        }

        assert_eq!(counts_by_district[&DistrictId::DesaAngka], 5);
        assert_eq!(counts_by_district[&DistrictId::MenaraLogika], 4);
        assert_eq!(counts_by_district[&DistrictId::TelukGeometri], 4);
        assert_eq!(counts_by_district[&DistrictId::PasarDuniaNyata], 4);
    }

    #[test]
    fn mathmart_catalog_has_at_least_16_balanced_items_across_all_4_categories() {
        let shop = load_mathmart_catalog().expect("mathmart_catalog.json must parse");
        assert!(shop.items.len() >= 16, "Expected >= 16 shop items");

        let mut ids = HashSet::new();
        let mut cat_counts: HashMap<MathMartCategory, usize> = HashMap::new();
        let mut tier_counts: HashMap<SavingsTier, usize> = HashMap::new();

        for item in &shop.items {
            assert!(ids.insert(&item.id), "Duplicate shop item id {}", item.id);
            assert!(item.price_coins >= 40, "Price too low for {}", item.id);
            *cat_counts.entry(item.category).or_insert(0) += 1;
            *tier_counts.entry(item.savings_tier).or_insert(0) += 1;

            if item.category == MathMartCategory::ParentTeacherVoucher {
                assert!(item.is_consumable);
                assert!(item.voucher_code_prefix.is_some());
            } else {
                assert!(!item.is_consumable);
            }
        }

        // All 4 categories represented with >= 4 items each
        assert!(cat_counts[&MathMartCategory::Si0Accessory] >= 4);
        assert!(cat_counts[&MathMartCategory::DistrictDecoration] >= 4);
        assert!(cat_counts[&MathMartCategory::FloatingCompanion] >= 4);
        assert!(cat_counts[&MathMartCategory::ParentTeacherVoucher] >= 4);

        // All 4 Mischel Delay-of-Gratification tiers represented
        assert!(tier_counts[&SavingsTier::QuickWin] >= 2);
        assert!(tier_counts[&SavingsTier::ShortTermGoal] >= 3);
        assert!(tier_counts[&SavingsTier::MediumSavingsGoal] >= 3);
        assert!(tier_counts[&SavingsTier::GrandMilestone] >= 3);
    }

    #[test]
    fn missions_and_badges_have_10_templates_and_10_badges() {
        let data = load_missions_and_badges_catalog()
            .expect("missions_and_badges.json must parse");
        assert_eq!(data.active_daily_mission_slots, 3);
        assert_eq!(data.daily_mission_templates.len(), 10);
        assert_eq!(data.achievement_badges.len(), 10);

        let mission_ids: HashSet<&str> = data
            .daily_mission_templates
            .iter()
            .map(|m| m.id.as_str())
            .collect();
        assert_eq!(mission_ids.len(), 10);

        let badge_ids: HashSet<&str> = data
            .achievement_badges
            .iter()
            .map(|b| b.id.as_str())
            .collect();
        assert_eq!(badge_ids.len(), 10);
        assert!(badge_ids.contains("badge_zero_is_hero"));
        assert!(badge_ids.contains("badge_patient_saver"));
    }
}
