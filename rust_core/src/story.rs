//! Narrative Campaign State Machine ("THE ZERO PARADOX: Kronik Pulau MathLand"),
//! 12 Collectible Lore Logs, Dual-Layer Dialogue Modes, Act IV Moral Choice,
//! and Main/Side Quest Engine for MathLand 3D.

use crate::question_engine::ALL_MINIGAMES;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

pub const STORY_SCRIPT_JSON: &str =
    include_str!("../../godot_project/data/story_script.json");

pub const TOTAL_LORE_LOGS: usize = 12;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StoryAct {
    Prologue,
    Act1,
    Act2,
    Act3,
    Act4,
    Epilogue,
    PostGame,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DialogueMode {
    /// Default for Grades 1–3: concise 1–2 sentence bubbles with TTS.
    Short,
    /// Toggleable for older players: richer philosophy, monologues & full Chronicle Logs.
    Full,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MoralChoice {
    Undecided,
    /// Spent 20 coins to repair the Pasar Dunia Nyata public fountain.
    RepairFountain,
    /// Saved coins for personal MathMart goal while helping via math intelligence.
    SaveForGoal,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum QuestType {
    Main,
    Side,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum QuestStatus {
    Locked,
    Active,
    Completed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Quest {
    pub id: String,
    pub title: String,
    pub description: String,
    pub quest_type: QuestType,
    pub status: QuestStatus,
    pub progress: u32,
    pub target: u32,
    pub reward_coins: u32,
    pub reward_lore_log_id: Option<String>,
    pub reward_claimed: bool,
}

impl Quest {
    pub fn is_ready_to_claim(&self) -> bool {
        self.status == QuestStatus::Completed && !self.reward_claimed
    }

    pub fn advance(&mut self, amount: u32) {
        if self.status != QuestStatus::Active {
            return;
        }
        self.progress = self.progress.saturating_add(amount).min(self.target);
        if self.progress >= self.target {
            self.status = QuestStatus::Completed;
        }
    }

    pub fn set_progress(&mut self, val: u32) {
        if self.status != QuestStatus::Active {
            return;
        }
        self.progress = val.min(self.target);
        if self.progress >= self.target {
            self.status = QuestStatus::Completed;
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuestClaimResult {
    pub quest_id: String,
    pub reward_coins: u32,
    pub unlocked_lore_log_id: Option<String>,
}

/// Complete serializable Story & Quest state persisted inside `user://save.json`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct StoryState {
    pub current_act: StoryAct,
    pub prologue_seen: bool,
    /// `[Desa Angka (Green), Menara Logika (Purple), Teluk Geometri (Blue), Pasar (Coral)]`
    pub crystals_unlocked: [bool; 4],
    pub lore_logs_unlocked: BTreeSet<String>,
    pub dialogue_mode: DialogueMode,
    pub act4_moral_choice: MoralChoice,
    pub defeated_duels: BTreeSet<String>,
    pub talked_npcs: BTreeSet<String>,
    pub archivist_mode_unlocked: bool,
    pub archivist_mode_enabled: bool,
    pub alternate_ending_unlocked: bool,
    pub quests: Vec<Quest>,
}

impl Default for StoryState {
    fn default() -> Self {
        Self {
            current_act: StoryAct::Prologue,
            prologue_seen: false,
            crystals_unlocked: [false, false, false, false],
            lore_logs_unlocked: BTreeSet::new(),
            dialogue_mode: DialogueMode::Short,
            act4_moral_choice: MoralChoice::Undecided,
            defeated_duels: BTreeSet::new(),
            talked_npcs: BTreeSet::new(),
            archivist_mode_unlocked: false,
            archivist_mode_enabled: false,
            alternate_ending_unlocked: false,
            quests: default_quests(),
        }
    }
}

/// Preloads all 6 Main Quests (Prolog -> Acts I-IV -> Epilog) and 8 Side Quests.
pub fn default_quests() -> Vec<Quest> {
    vec![
        // --- 6 MAIN QUESTS ---
        Quest {
            id: "mq_prologue".to_string(),
            title: "Prolog: Hari Ketika Nol Dihapus".to_string(),
            description: "Bicara dengan Arsiparis di Pusat Pulau untuk mendengar sinyal Jam Raksasa.".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Active,
            progress: 0,
            target: 1,
            reward_coins: 20,
            reward_lore_log_id: Some("lore_01".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "mq_act1_si1".to_string(),
            title: "Act I: Harga dari Sebuah Nilai".to_string(),
            description: "Temui Si 1 di Desa Angka & menangkan Duel Harmoni untuk Kristal Hijau.".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Locked,
            progress: 0,
            target: 1,
            reward_coins: 50,
            reward_lore_log_id: Some("lore_03".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "mq_act2_scale".to_string(),
            title: "Act II: Timbangan yang Palsu".to_string(),
            description: "Hadapi Timbangan Bayangan di Menara Logika untuk menyalakan Kristal Ungu.".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Locked,
            progress: 0,
            target: 1,
            reward_coins: 60,
            reward_lore_log_id: Some("lore_06".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "mq_act3_si9".to_string(),
            title: "Act III: Waktu yang Berhenti di 00:00".to_string(),
            description: "Pulihkan Jam Raksasa & menangkan Duel Harmoni melawan Si 9 di Teluk Geometri.".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Locked,
            progress: 0,
            target: 1,
            reward_coins: 70,
            reward_lore_log_id: Some("lore_09".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "mq_act4_market".to_string(),
            title: "Act IV: Ekonomi yang Retak".to_string(),
            description: "Bantu Pasar Dunia Nyata & menangkan Duel Harmoni melawan Cermin Pasar.".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Locked,
            progress: 0,
            target: 1,
            reward_coins: 80,
            reward_lore_log_id: Some("lore_11".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "mq_epilogue_null".to_string(),
            title: "Act V: Titik Pusat (Absolute Null)".to_string(),
            description: "Satukan 4 Kristal Harmoni & kalahkan Absolute Null dalam Duel 3 Fase!".to_string(),
            quest_type: QuestType::Main,
            status: QuestStatus::Locked,
            progress: 0,
            target: 1,
            reward_coins: 120,
            reward_lore_log_id: Some("lore_12".to_string()),
            reward_claimed: false,
        },
        // --- 8 SIDE QUESTS ---
        Quest {
            id: "sq_chat_npcs".to_string(),
            title: "Sapa Warga MathLand".to_string(),
            description: "Berbicara dengan 3 karakter berbeda di sekitar Pulau MathLand.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 3,
            reward_coins: 25,
            reward_lore_log_id: Some("lore_08".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "sq_desa_games".to_string(),
            title: "Pelindung Desa Angka".to_string(),
            description: "Selesaikan 2 sesi mini-game di Desa Angka & Operasi.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 2,
            reward_coins: 30,
            reward_lore_log_id: Some("lore_02".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "sq_menara_games".to_string(),
            title: "Ahli Pola Menara".to_string(),
            description: "Selesaikan 2 sesi mini-game di Menara Logika & Pola.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 2,
            reward_coins: 30,
            reward_lore_log_id: Some("lore_05".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "sq_teluk_games".to_string(),
            title: "Penjelajah Teluk Geometri".to_string(),
            description: "Selesaikan 2 sesi mini-game di Teluk Geometri & Ukuran.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 2,
            reward_coins: 30,
            reward_lore_log_id: Some("lore_07".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "sq_pasar_games".to_string(),
            title: "Sahabat Pasar Ceria".to_string(),
            description: "Selesaikan 2 sesi mini-game di Pasar Dunia Nyata.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 2,
            reward_coins: 30,
            reward_lore_log_id: Some("lore_10".to_string()),
            reward_claimed: false,
        },
        Quest {
            id: "sq_mathmart_buy".to_string(),
            title: "Belanja Pertama di Kios Si 0".to_string(),
            description: "Tukarkan koin untuk membeli 1 item apa saja di MathMart.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 1,
            reward_coins: 25,
            reward_lore_log_id: None,
            reward_claimed: false,
        },
        Quest {
            id: "sq_lore_hunter".to_string(),
            title: "Pemburu Serpihan Kronik".to_string(),
            description: "Kumpulkan 6 Catatan Kronik (Lore Logs) di Buku Kronik.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 6,
            reward_coins: 45,
            reward_lore_log_id: None,
            reward_claimed: false,
        },
        Quest {
            id: "sq_lore_master".to_string(),
            title: "Arsiparis Sejati (12/12 Kronik)".to_string(),
            description: "Lengkapi seluruh 12 Catatan Kronik Pulau MathLand.".to_string(),
            quest_type: QuestType::Side,
            status: QuestStatus::Active,
            progress: 0,
            target: 12,
            reward_coins: 100,
            reward_lore_log_id: None,
            reward_claimed: false,
        },
    ]
}

impl StoryState {
    pub fn set_dialogue_mode(&mut self, mode: DialogueMode) {
        self.dialogue_mode = mode;
    }

    pub fn set_archivist_mode_enabled(&mut self, enabled: bool) -> bool {
        if !self.archivist_mode_unlocked && enabled {
            return false;
        }
        self.archivist_mode_enabled = enabled;
        true
    }

    /// Deduplicated unlock for one of the 12 Lore Logs (`lore_01`..`lore_12`).
    /// Returns `true` if newly unlocked.
    pub fn unlock_lore_log(&mut self, lore_id: &str) -> bool {
        if !lore_id.starts_with("lore_") {
            return false;
        }
        let inserted = self.lore_logs_unlocked.insert(lore_id.to_string());
        let count = self.lore_logs_unlocked.len() as u32;
        self.update_quest_progress("sq_lore_hunter", count);
        self.update_quest_progress("sq_lore_master", count);
        inserted
    }

    /// Completes the Prologue after speaking with Arsiparis and activates Act I.
    pub fn complete_prologue(&mut self) {
        if self.prologue_seen {
            return;
        }
        self.prologue_seen = true;
        self.unlock_lore_log("lore_01");
        self.complete_quest_by_id("mq_prologue");
        if self.current_act == StoryAct::Prologue {
            self.current_act = StoryAct::Act1;
            self.activate_quest_by_id("mq_act1_si1");
        }
    }

    /// Records talking to one of the 5 Hub NPCs (`arsiparis`, `si1`, `penjaga_menara`, `si9`, `pedagang_pasar`).
    pub fn record_npc_talk(&mut self, npc_id: &str) {
        self.talked_npcs.insert(npc_id.to_string());
        if npc_id == "arsiparis" {
            self.complete_prologue();
        }
        if npc_id == "si9" {
            self.unlock_lore_log("lore_08");
        }
        let talked_count = self.talked_npcs.len() as u32;
        self.update_quest_progress("sq_chat_npcs", talked_count);
    }

    /// Records Act IV Moral Choice (`repair_fountain` vs `save_for_goal`).
    pub fn record_act4_moral_choice(&mut self, choice: MoralChoice) {
        self.act4_moral_choice = choice;
        self.unlock_lore_log("lore_11");
    }

    /// Handles victory in any of the 5 Turn-Based Math Duels, unlocking Harmony Crystals,
    /// Lore Logs, Main Quests, and Post-Game Mode Arsiparis!
    pub fn record_duel_victory(&mut self, duel_id: &str) -> Option<usize> {
        self.defeated_duels.insert(duel_id.to_string());
        match duel_id {
            "si1_rival" => {
                self.crystals_unlocked[0] = true;
                self.unlock_lore_log("lore_03");
                self.complete_quest_by_id("mq_act1_si1");
                if self.current_act < StoryAct::Act2 {
                    self.current_act = StoryAct::Act2;
                }
                self.activate_quest_by_id("mq_act2_scale");
                Some(0)
            }
            "shadow_scale" => {
                self.crystals_unlocked[1] = true;
                self.unlock_lore_log("lore_06");
                self.complete_quest_by_id("mq_act2_scale");
                if self.current_act < StoryAct::Act3 {
                    self.current_act = StoryAct::Act3;
                }
                self.activate_quest_by_id("mq_act3_si9");
                Some(1)
            }
            "si9_council" => {
                self.crystals_unlocked[2] = true;
                self.unlock_lore_log("lore_09");
                self.complete_quest_by_id("mq_act3_si9");
                if self.current_act < StoryAct::Act4 {
                    self.current_act = StoryAct::Act4;
                }
                self.activate_quest_by_id("mq_act4_market");
                Some(2)
            }
            "market_mirror" => {
                self.crystals_unlocked[3] = true;
                self.unlock_lore_log("lore_11");
                self.complete_quest_by_id("mq_act4_market");
                if self.current_act < StoryAct::Epilogue {
                    self.current_act = StoryAct::Epilogue;
                }
                self.activate_quest_by_id("mq_epilogue_null");
                Some(3)
            }
            "absolute_null" => {
                self.crystals_unlocked = [true, true, true, true];
                self.unlock_lore_log("lore_12");
                self.complete_quest_by_id("mq_epilogue_null");
                self.current_act = StoryAct::PostGame;
                self.archivist_mode_unlocked = true;
                None
            }
            _ => None,
        }
    }

    pub fn all_four_crystals_unlocked(&self) -> bool {
        self.crystals_unlocked.iter().all(|&c| c)
    }

    /// Updates side quests tied to completing mini-games in specific districts.
    pub fn on_minigame_completed(&mut self, district_slug: &str) {
        let q_id = match district_slug {
            "desa_angka" => "sq_desa_games",
            "menara_logika" => "sq_menara_games",
            "teluk_geometri" => "sq_teluk_games",
            "pasar_dunia_nyata" => "sq_pasar_games",
            _ => return,
        };
        if let Some(q) = self.quests.iter_mut().find(|q| q.id == q_id) {
            q.advance(1);
        }
    }

    pub fn on_shop_purchase(&mut self) {
        if let Some(q) = self.quests.iter_mut().find(|q| q.id == "sq_mathmart_buy") {
            q.advance(1);
        }
    }

    /// Checks whether ALL 17 mini-games have achieved 3⭐ to flag the Secret Alternate Ending!
    pub fn evaluate_alternate_ending(&mut self, best_stars_by_game: &BTreeMap<String, u8>) -> bool {
        if self.alternate_ending_unlocked {
            return true;
        }
        let all_three_stars = ALL_MINIGAMES
            .iter()
            .all(|g| best_stars_by_game.get(g.as_str_id()).copied().unwrap_or(0) >= 3);
        if all_three_stars {
            self.alternate_ending_unlocked = true;
        }
        self.alternate_ending_unlocked
    }

    /// Claims a completed quest's reward coins and optional bonus Lore Log.
    pub fn claim_quest_reward(&mut self, quest_id: &str) -> Result<QuestClaimResult, String> {
        let Some(q) = self.quests.iter_mut().find(|q| q.id == quest_id) else {
            return Err(format!("Quest not found: {quest_id}"));
        };
        if q.status != QuestStatus::Completed {
            return Err(format!("Quest {quest_id} is not completed yet"));
        }
        if q.reward_claimed {
            return Err(format!("Quest {quest_id} reward already claimed"));
        }

        q.reward_claimed = true;
        let reward_coins = q.reward_coins;
        let lore_opt = q.reward_lore_log_id.clone();

        if let Some(ref lore_id) = lore_opt {
            self.unlock_lore_log(lore_id);
        }

        Ok(QuestClaimResult {
            quest_id: quest_id.to_string(),
            reward_coins,
            unlocked_lore_log_id: lore_opt,
        })
    }

    fn activate_quest_by_id(&mut self, quest_id: &str) {
        if let Some(q) = self.quests.iter_mut().find(|q| q.id == quest_id) {
            if q.status == QuestStatus::Locked {
                q.status = QuestStatus::Active;
            }
        }
    }

    fn complete_quest_by_id(&mut self, quest_id: &str) {
        if let Some(q) = self.quests.iter_mut().find(|q| q.id == quest_id) {
            q.progress = q.target;
            q.status = QuestStatus::Completed;
        }
    }

    fn update_quest_progress(&mut self, quest_id: &str, value: u32) {
        if let Some(q) = self.quests.iter_mut().find(|q| q.id == quest_id) {
            q.set_progress(value);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn story_script_json_is_valid_and_has_12_lore_logs() {
        let v: serde_json::Value =
            serde_json::from_str(STORY_SCRIPT_JSON).expect("story_script.json must parse");
        let logs = v["lore_logs"].as_array().expect("lore_logs array");
        assert_eq!(logs.len(), TOTAL_LORE_LOGS);
    }

    #[test]
    fn act_progression_crystals_and_postgame_archivist_unlock() {
        let mut st = StoryState::default();
        assert_eq!(st.current_act, StoryAct::Prologue);
        assert_eq!(st.quests.iter().filter(|q| q.quest_type == QuestType::Side).count(), 8);

        st.record_npc_talk("arsiparis");
        assert_eq!(st.current_act, StoryAct::Act1);
        assert!(st.lore_logs_unlocked.contains("lore_01"));

        st.record_duel_victory("si1_rival");
        assert!(st.crystals_unlocked[0]);
        assert_eq!(st.current_act, StoryAct::Act2);

        st.record_duel_victory("shadow_scale");
        st.record_duel_victory("si9_council");
        st.record_duel_victory("market_mirror");
        assert!(st.all_four_crystals_unlocked());
        assert_eq!(st.current_act, StoryAct::Epilogue);

        st.record_duel_victory("absolute_null");
        assert_eq!(st.current_act, StoryAct::PostGame);
        assert!(st.archivist_mode_unlocked);
        assert!(st.set_archivist_mode_enabled(true));
    }

    #[test]
    fn lore_log_deduplication_and_quest_rewards() {
        let mut st = StoryState::default();
        assert!(st.unlock_lore_log("lore_02"));
        assert!(!st.unlock_lore_log("lore_02")); // duplicate ignored
        assert_eq!(st.lore_logs_unlocked.len(), 1);

        st.record_npc_talk("arsiparis");
        let claim = st.claim_quest_reward("mq_prologue").unwrap();
        assert_eq!(claim.reward_coins, 20);
        // Double claim fails
        assert!(st.claim_quest_reward("mq_prologue").is_err());
    }

    #[test]
    fn alternate_ending_requires_3_stars_on_all_17_minigames() {
        let mut st = StoryState::default();
        let mut stars = BTreeMap::new();
        for g in &ALL_MINIGAMES[..16] {
            stars.insert(g.as_str_id().to_string(), 3);
        }
        assert!(!st.evaluate_alternate_ending(&stars));

        stars.insert(ALL_MINIGAMES[16].as_str_id().to_string(), 3);
        assert!(st.evaluate_alternate_ending(&stars));
        assert!(st.alternate_ending_unlocked);
    }
}
