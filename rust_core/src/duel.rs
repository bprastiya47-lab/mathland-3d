//! Non-Violent Turn-Based Math Duel Engine for **THE ZERO PARADOX**.
//!
//! 5 Encounters:
//! - Act I:   `si1_rival`     — Si 1 (Sang Pionir Arogan)
//! - Act II:  `shadow_scale`  — Timbangan Bayangan
//! - Act III: `si9_council`   — Si 9 (Pemimpin Dewan Pilar)
//! - Act IV:  `market_mirror` — Cermin Pasar (Rival Koin)
//! - Act V:   `absolute_null` — Absolute Null (3-Phase Final Boss)
//!
//! Mechanics:
//! - Uses a non-violent **Harmony Bar (`0–100%`)** instead of lethal HP.
//! - Correct answers fill Harmony; reaching a **3-streak** unlocks **`Ledakan Kristal`**
//!   (`Crystal Burst`) for a dramatic +50% Harmony surge!
//! - Wrong answers NEVER inflict harsh damage—they trigger gentle `plop`/`hmm` SFX
//!   and a supportive **Si 0** scaffolding hint.

use crate::question_engine::{
    generate_question, DeterministicRng, DifficultyTier, Grade, MathQuestion, MiniGameId,
};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DuelId {
    Si1Rival,
    ShadowScale,
    Si9Council,
    MarketMirror,
    AbsoluteNull,
}

impl DuelId {
    pub fn from_str_id(id: &str) -> Option<Self> {
        match id {
            "si1_rival" => Some(Self::Si1Rival),
            "shadow_scale" => Some(Self::ShadowScale),
            "si9_council" => Some(Self::Si9Council),
            "market_mirror" => Some(Self::MarketMirror),
            "absolute_null" => Some(Self::AbsoluteNull),
            _ => None,
        }
    }

    pub fn as_str_id(self) -> &'static str {
        match self {
            Self::Si1Rival => "si1_rival",
            Self::ShadowScale => "shadow_scale",
            Self::Si9Council => "si9_council",
            Self::MarketMirror => "market_mirror",
            Self::AbsoluteNull => "absolute_null",
        }
    }

    pub fn total_phases(self) -> u8 {
        match self {
            Self::AbsoluteNull => 3,
            _ => 1,
        }
    }

    pub fn opponent_name(self) -> &'static str {
        match self {
            Self::Si1Rival => "Si 1",
            Self::ShadowScale => "Timbangan Bayangan",
            Self::Si9Council => "Si 9",
            Self::MarketMirror => "Cermin Pasar",
            Self::AbsoluteNull => "Absolute Null",
        }
    }

    pub fn opponent_title(self) -> &'static str {
        match self {
            Self::Si1Rival => "Sang Pionir Arogan — Desa Angka",
            Self::ShadowScale => "Penjaga Kesetaraan — Menara Logika",
            Self::Si9Council => "Pemimpin Dewan Pilar — Teluk Geometri",
            Self::MarketMirror => "Rival Koin — Pasar Dunia Nyata",
            Self::AbsoluteNull => "Gema Ketakutan Akan Salah — Titik Pusat",
        }
    }

    pub fn accent_color_hex(self) -> &'static str {
        match self {
            Self::Si1Rival => "#4ADE80",
            Self::ShadowScale => "#A78BFA",
            Self::Si9Council => "#38BDF8",
            Self::MarketMirror => "#FB923C",
            Self::AbsoluteNull => "#FACC15",
        }
    }

    pub fn victory_coin_reward(self) -> u32 {
        match self {
            Self::Si1Rival => 50,
            Self::ShadowScale => 60,
            Self::Si9Council => 70,
            Self::MarketMirror => 80,
            Self::AbsoluteNull => 120,
        }
    }

    pub fn post_duel_dialogue_key(self) -> &'static str {
        match self {
            Self::Si1Rival => "act1_post_duel",
            Self::ShadowScale => "act2_post_duel",
            Self::Si9Council => "act3_post_duel",
            Self::MarketMirror => "act4_post_duel",
            Self::AbsoluteNull => "epilogue_victory",
        }
    }

    /// Selects the thematic mini-game generator pool for this duel & phase.
    pub fn pick_minigame(self, phase: u8, turn: usize) -> MiniGameId {
        match self {
            Self::Si1Rival => {
                let pool = [MiniGameId::BridgeCrossing, MiniGameId::MathBuilder];
                pool[turn % pool.len()]
            }
            Self::ShadowScale => {
                let pool = [MiniGameId::BalanceScale, MiniGameId::PatternTrain];
                pool[turn % pool.len()]
            }
            Self::Si9Council => {
                let pool = [
                    MiniGameId::ClockTower,
                    MiniGameId::ShapeSubmarine,
                    MiniGameId::MeasurementGarden,
                ];
                pool[turn % pool.len()]
            }
            Self::MarketMirror => {
                let pool = [
                    MiniGameId::FractionPizzeria,
                    MiniGameId::MiniGraphZoo,
                    MiniGameId::IceCreamShop,
                ];
                pool[turn % pool.len()]
            }
            Self::AbsoluteNull => match phase {
                1 => {
                    let pool = [MiniGameId::BridgeCrossing, MiniGameId::BalanceScale, MiniGameId::PatternTrain];
                    pool[turn % pool.len()]
                }
                2 => {
                    let pool = [MiniGameId::ClockTower, MiniGameId::ShapeSubmarine, MiniGameId::FractionPizzeria];
                    pool[turn % pool.len()]
                }
                _ => {
                    let pool = [MiniGameId::VaultDecoder, MiniGameId::IceCreamShop, MiniGameId::JumpPadMath];
                    pool[turn % pool.len()]
                }
            },
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DuelState {
    pub duel_id: DuelId,
    pub opponent_name: String,
    pub opponent_title: String,
    pub accent_color_hex: String,
    pub grade: Grade,
    pub archivist_mode: bool,
    pub current_phase: u8,
    pub total_phases: u8,
    /// Non-violent 0..=100 harmony bar for the current phase.
    pub harmony_percent: u8,
    pub streak: u32,
    pub crystal_burst_ready: bool,
    pub turn_index: usize,
    pub consecutive_wrong: u8,
    pub difficulty: DifficultyTier,
    pub victory: bool,
    pub current_question: MathQuestion,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DuelTurnOutcome {
    pub is_correct: bool,
    pub used_crystal_burst: bool,
    pub harmony_gained: u8,
    pub harmony_percent: u8,
    pub current_phase: u8,
    pub total_phases: u8,
    pub phase_advanced: bool,
    pub streak: u32,
    pub crystal_burst_ready: bool,
    pub victory: bool,
    pub sfx_cue: String,
    pub mascot_mood: String,
    pub feedback_message: String,
    pub hint_text: Option<String>,
    pub next_question: Option<MathQuestion>,
    pub victory_coins: u32,
    pub unlocked_crystal_index: Option<usize>,
    pub post_duel_dialogue_key: Option<String>,
}

impl DuelState {
    pub fn start(
        duel_id: DuelId,
        grade: Grade,
        archivist_mode: bool,
        rng: &mut DeterministicRng,
    ) -> Self {
        let difficulty = if archivist_mode {
            DifficultyTier::Challenge
        } else {
            DifficultyTier::Standard
        };
        let first_game = duel_id.pick_minigame(1, 0);
        let first_q = generate_question(first_game, grade, difficulty, 0, rng);

        Self {
            duel_id,
            opponent_name: duel_id.opponent_name().to_string(),
            opponent_title: duel_id.opponent_title().to_string(),
            accent_color_hex: duel_id.accent_color_hex().to_string(),
            grade,
            archivist_mode,
            current_phase: 1,
            total_phases: duel_id.total_phases(),
            harmony_percent: 0,
            streak: 0,
            crystal_burst_ready: false,
            turn_index: 0,
            consecutive_wrong: 0,
            difficulty,
            victory: false,
            current_question: first_q,
        }
    }

    pub fn submit_answer(&mut self, answer: i32, rng: &mut DeterministicRng) -> DuelTurnOutcome {
        if self.victory {
            return DuelTurnOutcome {
                is_correct: true,
                used_crystal_burst: false,
                harmony_gained: 0,
                harmony_percent: 100,
                current_phase: self.current_phase,
                total_phases: self.total_phases,
                phase_advanced: false,
                streak: self.streak,
                crystal_burst_ready: false,
                victory: true,
                sfx_cue: "chime".to_string(),
                mascot_mood: "celebrate".to_string(),
                feedback_message: "Harmoni sudah penuh!".to_string(),
                hint_text: None,
                next_question: None,
                victory_coins: 0,
                unlocked_crystal_index: None,
                post_duel_dialogue_key: Some(self.duel_id.post_duel_dialogue_key().to_string()),
            };
        }

        if answer == self.current_question.correct_answer {
            self.consecutive_wrong = 0;
            self.streak = self.streak.saturating_add(1);
            if self.streak >= 3 {
                self.crystal_burst_ready = true;
            }
            let gain: u8 = if self.archivist_mode { 25 } else { 34 };
            self.apply_harmony_gain(gain, false, rng)
        } else {
            // Non-violent, non-punitive feedback: zero lethal damage, drop difficulty after 2 wrongs!
            self.streak = 0;
            self.consecutive_wrong = self.consecutive_wrong.saturating_add(1);
            if self.consecutive_wrong >= 2 {
                self.consecutive_wrong = 0;
                self.difficulty = match self.difficulty {
                    DifficultyTier::Challenge => DifficultyTier::Standard,
                    DifficultyTier::Standard => DifficultyTier::Gentle,
                    DifficultyTier::Gentle => DifficultyTier::Gentle,
                };
            }

            DuelTurnOutcome {
                is_correct: false,
                used_crystal_burst: false,
                harmony_gained: 0,
                harmony_percent: self.harmony_percent,
                current_phase: self.current_phase,
                total_phases: self.total_phases,
                phase_advanced: false,
                streak: 0,
                crystal_burst_ready: self.crystal_burst_ready,
                victory: false,
                sfx_cue: if self.consecutive_wrong % 2 == 1 { "plop" } else { "hmm" }.to_string(),
                mascot_mood: "encouraging".to_string(),
                feedback_message: "Tenang! Harmoni tidak hilang—yuk baca petunjuk Si 0 lalu coba lagi!".to_string(),
                hint_text: Some(self.current_question.hint_text.clone()),
                next_question: None,
                victory_coins: 0,
                unlocked_crystal_index: None,
                post_duel_dialogue_key: None,
            }
        }
    }

    /// Unleashes `Ledakan Kristal` (available at 3-streak) for a +50% Harmony burst!
    pub fn trigger_crystal_burst(&mut self, rng: &mut DeterministicRng) -> DuelTurnOutcome {
        if !self.crystal_burst_ready || self.victory {
            return DuelTurnOutcome {
                is_correct: false,
                used_crystal_burst: false,
                harmony_gained: 0,
                harmony_percent: self.harmony_percent,
                current_phase: self.current_phase,
                total_phases: self.total_phases,
                phase_advanced: false,
                streak: self.streak,
                crystal_burst_ready: self.crystal_burst_ready,
                victory: self.victory,
                sfx_cue: "plop".to_string(),
                mascot_mood: "curious".to_string(),
                feedback_message: "Raih 3 jawaban benar berturut-turut untuk mengisi Ledakan Kristal!".to_string(),
                hint_text: None,
                next_question: None,
                victory_coins: 0,
                unlocked_crystal_index: None,
                post_duel_dialogue_key: None,
            };
        }

        self.crystal_burst_ready = false;
        self.streak = 0;
        self.apply_harmony_gain(50, true, rng)
    }

    fn apply_harmony_gain(
        &mut self,
        gain: u8,
        used_burst: bool,
        rng: &mut DeterministicRng,
    ) -> DuelTurnOutcome {
        self.harmony_percent = self.harmony_percent.saturating_add(gain).min(100);
        self.turn_index += 1;

        let mut phase_advanced = false;
        if self.harmony_percent >= 100 {
            if self.current_phase < self.total_phases {
                self.current_phase += 1;
                self.harmony_percent = 0;
                phase_advanced = true;
            } else {
                self.victory = true;
            }
        }

        let next_q = if self.victory {
            None
        } else {
            let game = self.duel_id.pick_minigame(self.current_phase, self.turn_index);
            let q = generate_question(game, self.grade, self.difficulty, self.turn_index % 5, rng);
            self.current_question = q.clone();
            Some(q)
        };

        let msg = if self.victory {
            format!("HORE! Harmoni 100%! {} kini tersenyum dan bergabung dengan Si 0!", self.opponent_name)
        } else if phase_advanced {
            format!("Fase {} selesai! Harmoni melonjak menuju Fase {}/{}!", self.current_phase - 1, self.current_phase, self.total_phases)
        } else if used_burst {
            "✨ LEDAKAN KRISTAL! Gelombang cahaya Harmoni +50% memenuhi arena!".to_string()
        } else if self.crystal_burst_ready {
            "Tepat! 3 berturut-turut — tombol ✨ Ledakan Kristal siap digunakan!".to_string()
        } else {
            format!("Tepat! Harmoni meningkat menjadi {}%!", self.harmony_percent)
        };

        DuelTurnOutcome {
            is_correct: true,
            used_crystal_burst: used_burst,
            harmony_gained: gain,
            harmony_percent: self.harmony_percent,
            current_phase: self.current_phase,
            total_phases: self.total_phases,
            phase_advanced,
            streak: self.streak,
            crystal_burst_ready: self.crystal_burst_ready,
            victory: self.victory,
            sfx_cue: if self.victory || used_burst { "fanfare" } else { "chime" }.to_string(),
            mascot_mood: if self.victory || used_burst { "celebrate" } else { "happy" }.to_string(),
            feedback_message: msg,
            hint_text: None,
            next_question: next_q,
            victory_coins: if self.victory { self.duel_id.victory_coin_reward() } else { 0 },
            unlocked_crystal_index: None,
            post_duel_dialogue_key: if self.victory {
                Some(self.duel_id.post_duel_dialogue_key().to_string())
            } else {
                None
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn act1_duel_fills_harmony_and_triggers_victory() {
        let mut rng = DeterministicRng::new(2026);
        let mut duel = DuelState::start(DuelId::Si1Rival, Grade::Grade1, false, &mut rng);
        assert_eq!(duel.total_phases, 1);
        assert_eq!(duel.harmony_percent, 0);

        // Wrong answer does NOT penalize harmony and returns gentle SFX + hint
        let wrong = duel.submit_answer(duel.current_question.correct_answer + 999, &mut rng);
        assert!(!wrong.is_correct);
        assert_eq!(wrong.harmony_percent, 0);
        assert_eq!(wrong.sfx_cue, "plop");
        assert!(wrong.hint_text.is_some());

        // 3 correct answers fill 34 * 3 = 100% -> victory!
        for step in 0..3 {
            let ans = duel.current_question.correct_answer;
            let res = duel.submit_answer(ans, &mut rng);
            assert!(res.is_correct);
            if step == 2 {
                assert!(res.victory);
                assert_eq!(res.victory_coins, 50);
            }
        }
    }

    #[test]
    fn absolute_null_has_3_phases_and_crystal_burst_at_3_streak() {
        let mut rng = DeterministicRng::new(4040);
        // Archivist mode (+25 per correct) lets us hit 3-streak (75%) then fire Crystal Burst (+50% -> 100% Phase 1!)
        let mut duel = DuelState::start(DuelId::AbsoluteNull, Grade::Grade3, true, &mut rng);
        assert_eq!(duel.total_phases, 3);

        for _ in 0..3 {
            let ans = duel.current_question.correct_answer;
            duel.submit_answer(ans, &mut rng);
        }
        assert!(duel.crystal_burst_ready);
        assert_eq!(duel.harmony_percent, 75);

        let burst = duel.trigger_crystal_burst(&mut rng);
        assert!(burst.used_crystal_burst);
        assert!(burst.phase_advanced);
        assert_eq!(duel.current_phase, 2);
        assert_eq!(duel.harmony_percent, 0);
    }
}
