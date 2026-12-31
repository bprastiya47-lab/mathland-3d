//! Adaptive Question Generator, Grade 1–3 Scaffolding Rules, Dynamic Difficulty,
//! and 17-Mini-Game Registry for MathLand 3D.
//!
//! Phase 1 implements full procedural generators & validators for District 1's:
//! - **Bridge Crossing** (`bridge_crossing`)
//! - **Math Builder** (`math_builder`)
//! while exposing the typed registry for all 4 Districts and all 17 Mini-Games.

use serde::{Deserialize, Serialize};

pub const QUESTIONS_PER_SESSION: usize = 5;

/// Lightweight deterministic PRNG (SplitMix64) with zero OS/WASM-bindgen dependencies.
/// Guarantees reproducible unit tests and clean `wasm32-unknown-emscripten` compilation.
#[derive(Debug, Clone)]
pub struct DeterministicRng {
    state: u64,
}

impl DeterministicRng {
    pub fn new(seed: u64) -> Self {
        Self {
            state: if seed == 0 {
                0x9E37_79B9_7F4A_7C15
            } else {
                seed
            },
        }
    }

    pub fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Inclusive integer range `[min, max]`.
    pub fn range_i32(&mut self, min: i32, max: i32) -> i32 {
        if min >= max {
            return min;
        }
        let span = (i64::from(max) - i64::from(min) + 1) as u64;
        let offset = (self.next_u64() % span) as i64;
        (i64::from(min) + offset) as i32
    }

    pub fn next_bool(&mut self) -> bool {
        (self.next_u64() & 1) == 1
    }

    pub fn shuffle<T>(&mut self, slice: &mut [T]) {
        if slice.len() <= 1 {
            return;
        }
        for i in (1..slice.len()).rev() {
            let j = (self.next_u64() as usize) % (i + 1);
            slice.swap(i, j);
        }
    }
}

/// Elementary Grade Level (Grades 1–3, ages 6–9).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Grade {
    Grade1 = 1,
    Grade2 = 2,
    Grade3 = 3,
}

impl Grade {
    pub fn from_u8(v: u8) -> Option<Self> {
        match v {
            1 => Some(Grade::Grade1),
            2 => Some(Grade::Grade2),
            3 => Some(Grade::Grade3),
            _ => None,
        }
    }

    pub fn as_u8(self) -> u8 {
        self as u8
    }

    /// Grade-scaled scaffolding profile (Educational Psychology Vygotsky ZPD alignment).
    pub fn scaffolding(self) -> GradeScaffolding {
        match self {
            Grade::Grade1 => GradeScaffolding {
                max_number: 20,
                auto_tts: true,
                default_choice_count: 3,
                gentle_choice_count: 2,
                hint_after_wrongs: 1,
                allow_direct_input: false,
            },
            Grade::Grade2 => GradeScaffolding {
                max_number: 100,
                auto_tts: false,
                default_choice_count: 3,
                gentle_choice_count: 3,
                hint_after_wrongs: 1,
                allow_direct_input: false,
            },
            Grade::Grade3 => GradeScaffolding {
                max_number: 1000,
                auto_tts: false,
                default_choice_count: 4,
                gentle_choice_count: 3,
                hint_after_wrongs: 2,
                allow_direct_input: true,
            },
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct GradeScaffolding {
    pub max_number: i32,
    pub auto_tts: bool,
    pub default_choice_count: usize,
    pub gentle_choice_count: usize,
    pub hint_after_wrongs: u8,
    pub allow_direct_input: bool,
}

/// Dynamic difficulty tier adjusted automatically per player performance.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DifficultyTier {
    Gentle = 0,
    Standard = 1,
    Challenge = 2,
}

/// Tracks consecutive wrong/correct answers and automatically lowers difficulty
/// after **2 consecutive wrong answers** to prevent math anxiety and frustration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AdaptiveDifficulty {
    pub tier: DifficultyTier,
    pub consecutive_wrong: u8,
    pub consecutive_correct: u8,
}

impl Default for AdaptiveDifficulty {
    fn default() -> Self {
        Self {
            tier: DifficultyTier::Standard,
            consecutive_wrong: 0,
            consecutive_correct: 0,
        }
    }
}

impl AdaptiveDifficulty {
    pub fn record_correct(&mut self) -> bool {
        self.consecutive_wrong = 0;
        self.consecutive_correct = self.consecutive_correct.saturating_add(1);
        if self.consecutive_correct >= 3 {
            self.consecutive_correct = 0;
            let next = match self.tier {
                DifficultyTier::Gentle => DifficultyTier::Standard,
                DifficultyTier::Standard => DifficultyTier::Challenge,
                DifficultyTier::Challenge => DifficultyTier::Challenge,
            };
            let changed = next != self.tier;
            self.tier = next;
            return changed;
        }
        false
    }

    /// Lowers difficulty by one tier after **2 consecutive wrong answers**.
    /// Returns `true` if difficulty was lowered.
    pub fn record_wrong(&mut self) -> bool {
        self.consecutive_correct = 0;
        self.consecutive_wrong = self.consecutive_wrong.saturating_add(1);
        if self.consecutive_wrong >= 2 {
            self.consecutive_wrong = 0;
            let prev = match self.tier {
                DifficultyTier::Challenge => DifficultyTier::Standard,
                DifficultyTier::Standard => DifficultyTier::Gentle,
                DifficultyTier::Gentle => DifficultyTier::Gentle,
            };
            let changed = prev != self.tier;
            self.tier = prev;
            return changed;
        }
        false
    }
}

/// The 4 themed districts of MathLand 3D.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DistrictId {
    DesaAngka,
    MenaraLogika,
    TelukGeometri,
    PasarDuniaNyata,
}

/// Complete registry of all 17 mini-games across the 4 districts.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MiniGameId {
    // District 1: Desa Angka & Operasi (5 games)
    MathBuilder,
    BridgeCrossing,
    NumberLineFrog,
    NumberParking,
    FairSharePenguins,
    // District 2: Menara Logika & Pola (4 games)
    BalanceScale,
    PlaceValueElevator,
    PatternTrain,
    VaultDecoder,
    // District 3: Teluk Geometri & Ukuran (4 games)
    ShapeSubmarine,
    MathLaunch,
    ClockTower,
    MeasurementGarden,
    // District 4: Pasar Dunia Nyata (4 games)
    IceCreamShop,
    FractionPizzeria,
    MiniGraphZoo,
    JumpPadMath,
}

impl MiniGameId {
    pub fn from_str_id(id: &str) -> Option<Self> {
        match id {
            "math_builder" => Some(Self::MathBuilder),
            "bridge_crossing" => Some(Self::BridgeCrossing),
            "number_line_frog" => Some(Self::NumberLineFrog),
            "number_parking" => Some(Self::NumberParking),
            "fair_share_penguins" => Some(Self::FairSharePenguins),
            "balance_scale" => Some(Self::BalanceScale),
            "place_value_elevator" => Some(Self::PlaceValueElevator),
            "pattern_train" => Some(Self::PatternTrain),
            "vault_decoder" => Some(Self::VaultDecoder),
            "shape_submarine" => Some(Self::ShapeSubmarine),
            "math_launch" => Some(Self::MathLaunch),
            "clock_tower" => Some(Self::ClockTower),
            "measurement_garden" => Some(Self::MeasurementGarden),
            "ice_cream_shop" => Some(Self::IceCreamShop),
            "fraction_pizzeria" => Some(Self::FractionPizzeria),
            "mini_graph_zoo" => Some(Self::MiniGraphZoo),
            "jump_pad_math" => Some(Self::JumpPadMath),
            _ => None,
        }
    }

    pub fn as_str_id(self) -> &'static str {
        match self {
            Self::MathBuilder => "math_builder",
            Self::BridgeCrossing => "bridge_crossing",
            Self::NumberLineFrog => "number_line_frog",
            Self::NumberParking => "number_parking",
            Self::FairSharePenguins => "fair_share_penguins",
            Self::BalanceScale => "balance_scale",
            Self::PlaceValueElevator => "place_value_elevator",
            Self::PatternTrain => "pattern_train",
            Self::VaultDecoder => "vault_decoder",
            Self::ShapeSubmarine => "shape_submarine",
            Self::MathLaunch => "math_launch",
            Self::ClockTower => "clock_tower",
            Self::MeasurementGarden => "measurement_garden",
            Self::IceCreamShop => "ice_cream_shop",
            Self::FractionPizzeria => "fraction_pizzeria",
            Self::MiniGraphZoo => "mini_graph_zoo",
            Self::JumpPadMath => "jump_pad_math",
        }
    }

    pub fn district(self) -> DistrictId {
        match self {
            Self::MathBuilder
            | Self::BridgeCrossing
            | Self::NumberLineFrog
            | Self::NumberParking
            | Self::FairSharePenguins => DistrictId::DesaAngka,
            Self::BalanceScale
            | Self::PlaceValueElevator
            | Self::PatternTrain
            | Self::VaultDecoder => DistrictId::MenaraLogika,
            Self::ShapeSubmarine
            | Self::MathLaunch
            | Self::ClockTower
            | Self::MeasurementGarden => DistrictId::TelukGeometri,
            Self::IceCreamShop
            | Self::FractionPizzeria
            | Self::MiniGraphZoo
            | Self::JumpPadMath => DistrictId::PasarDuniaNyata,
        }
    }

    pub fn is_implemented_in_phase1(self) -> bool {
        matches!(self, Self::BridgeCrossing | Self::MathBuilder)
    }
}

/// District metadata (names, official palette hex codes, and mini-game IDs) for Godot Hub UI.
#[derive(Debug, Clone, Serialize)]
pub struct DistrictMetadata {
    pub id: DistrictId,
    pub slug: &'static str,
    pub name: &'static str,
    pub primary_color_hex: &'static str,
    pub secondary_color_hex: &'static str,
    pub minigames: Vec<MiniGameMetadata>,
}

#[derive(Debug, Clone, Serialize)]
pub struct MiniGameMetadata {
    pub id: &'static str,
    pub title: &'static str,
    pub implemented: bool,
}

pub fn all_districts_metadata() -> Vec<DistrictMetadata> {
    vec![
        DistrictMetadata {
            id: DistrictId::DesaAngka,
            slug: "desa_angka",
            name: "Desa Angka & Operasi",
            primary_color_hex: "#4ADE80",
            secondary_color_hex: "#B45309",
            minigames: vec![
                MiniGameMetadata { id: "math_builder", title: "Math Builder", implemented: true },
                MiniGameMetadata { id: "bridge_crossing", title: "Bridge Crossing", implemented: true },
                MiniGameMetadata { id: "number_line_frog", title: "Number Line Frog", implemented: false },
                MiniGameMetadata { id: "number_parking", title: "Number Parking", implemented: false },
                MiniGameMetadata { id: "fair_share_penguins", title: "Fair Share Penguins", implemented: false },
            ],
        },
        DistrictMetadata {
            id: DistrictId::MenaraLogika,
            slug: "menara_logika",
            name: "Menara Logika & Pola",
            primary_color_hex: "#A78BFA",
            secondary_color_hex: "#FEF3C7",
            minigames: vec![
                MiniGameMetadata { id: "balance_scale", title: "Balance Scale", implemented: false },
                MiniGameMetadata { id: "place_value_elevator", title: "Place Value Elevator", implemented: false },
                MiniGameMetadata { id: "pattern_train", title: "Pattern Train", implemented: false },
                MiniGameMetadata { id: "vault_decoder", title: "Vault Decoder", implemented: false },
            ],
        },
        DistrictMetadata {
            id: DistrictId::TelukGeometri,
            slug: "teluk_geometri",
            name: "Teluk Geometri & Ukuran",
            primary_color_hex: "#38BDF8",
            secondary_color_hex: "#FDE68A",
            minigames: vec![
                MiniGameMetadata { id: "shape_submarine", title: "Shape Submarine", implemented: false },
                MiniGameMetadata { id: "math_launch", title: "Math Launch", implemented: false },
                MiniGameMetadata { id: "clock_tower", title: "Clock Tower", implemented: false },
                MiniGameMetadata { id: "measurement_garden", title: "Measurement Garden", implemented: false },
            ],
        },
        DistrictMetadata {
            id: DistrictId::PasarDuniaNyata,
            slug: "pasar_dunia_nyata",
            name: "Pasar Dunia Nyata",
            primary_color_hex: "#FB923C",
            secondary_color_hex: "#F472B6",
            minigames: vec![
                MiniGameMetadata { id: "ice_cream_shop", title: "Ice Cream Shop", implemented: false },
                MiniGameMetadata { id: "fraction_pizzeria", title: "Fraction Pizzeria", implemented: false },
                MiniGameMetadata { id: "mini_graph_zoo", title: "Mini Graph Zoo", implemented: false },
                MiniGameMetadata { id: "jump_pad_math", title: "Jump Pad Math", implemented: false },
            ],
        },
    ]
}

/// Visual/gameplay payload tailored to each mini-game's 3D scene in Godot.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum VisualPayload {
    BridgeCrossing {
        expression: String,
        left_operand: i32,
        operator: String,
        right_operand: i32,
        extra_operand: Option<i32>,
        plank_index: usize,
        total_planks: usize,
    },
    MathBuilder {
        target_value: i32,
        starting_blocks: i32,
        hundreds_in_answer: i32,
        tens_in_answer: i32,
        ones_in_answer: i32,
        block_denominations: Vec<i32>,
    },
}

/// A single generated question ready for Godot's uniform mini-game UI template.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MathQuestion {
    pub minigame_id: MiniGameId,
    pub grade: u8,
    pub difficulty: DifficultyTier,
    pub question_index: usize,
    pub total_questions: usize,
    pub prompt_text: String,
    pub tts_text: String,
    pub hint_text: String,
    pub correct_answer: i32,
    pub choices: Vec<i32>,
    pub allow_direct_input: bool,
    pub auto_tts: bool,
    pub payload: VisualPayload,
}

/// Result returned when the child submits an answer in Godot.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AnswerEvaluation {
    pub is_correct: bool,
    pub submitted_answer: i32,
    pub expected_answer: Option<i32>,
    pub should_show_hint: bool,
    pub hint_text: Option<String>,
    pub difficulty_lowered: bool,
    pub current_difficulty: DifficultyTier,
    pub current_streak: u32,
    pub mascot_mood: String,
    pub mascot_message: String,
    pub sfx_cue: String,
    pub session_finished: bool,
}

/// Active 5-question mini-game session state.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MiniGameSession {
    pub minigame_id: MiniGameId,
    pub grade: Grade,
    pub difficulty: AdaptiveDifficulty,
    pub current_index: usize,
    pub correct_on_first_try: u8,
    pub questions_solved: u8,
    pub current_streak: u32,
    pub best_streak: u32,
    pub wrong_attempts_on_current: u8,
    pub had_any_wrong: bool,
    pub finished: bool,
    pub current_question: MathQuestion,
}

impl MiniGameSession {
    pub fn start(
        minigame_id: MiniGameId,
        grade: Grade,
        initial_difficulty: DifficultyTier,
        rng: &mut DeterministicRng,
    ) -> Self {
        let difficulty = AdaptiveDifficulty {
            tier: initial_difficulty,
            consecutive_wrong: 0,
            consecutive_correct: 0,
        };
        let first_q = generate_question(minigame_id, grade, difficulty.tier, 0, rng);
        Self {
            minigame_id,
            grade,
            difficulty,
            current_index: 0,
            correct_on_first_try: 0,
            questions_solved: 0,
            current_streak: 0,
            best_streak: 0,
            wrong_attempts_on_current: 0,
            had_any_wrong: false,
            finished: false,
            current_question: first_q,
        }
    }

    /// Evaluates the player's answer and advances the session when correct.
    pub fn submit_answer(
        &mut self,
        answer: i32,
        rng: &mut DeterministicRng,
    ) -> AnswerEvaluation {
        if self.finished {
            return AnswerEvaluation {
                is_correct: false,
                submitted_answer: answer,
                expected_answer: Some(self.current_question.correct_answer),
                should_show_hint: false,
                hint_text: None,
                difficulty_lowered: false,
                current_difficulty: self.difficulty.tier,
                current_streak: self.current_streak,
                mascot_mood: "celebrate".to_string(),
                mascot_message: "Sesi ini sudah selesai! Hebat sekali!".to_string(),
                sfx_cue: "chime".to_string(),
                session_finished: true,
            };
        }

        let is_correct = answer == self.current_question.correct_answer;

        if is_correct {
            self.questions_solved = self.questions_solved.saturating_add(1);
            if self.wrong_attempts_on_current == 0 {
                self.correct_on_first_try = self.correct_on_first_try.saturating_add(1);
            }
            self.current_streak = self.current_streak.saturating_add(1);
            if self.current_streak > self.best_streak {
                self.best_streak = self.current_streak;
            }
            self.difficulty.record_correct();

            let solved_answer = self.current_question.correct_answer;
            let next_index = self.current_index + 1;
            if next_index >= QUESTIONS_PER_SESSION {
                self.finished = true;
            } else {
                self.current_index = next_index;
                self.wrong_attempts_on_current = 0;
                self.current_question = generate_question(
                    self.minigame_id,
                    self.grade,
                    self.difficulty.tier,
                    self.current_index,
                    rng,
                );
            }

            let message = if self.finished {
                "Hore! Semua 5 tantangan selesai! Si 0 bangga sekali padamu!".to_string()
            } else if self.current_streak >= 3 {
                format!("Wah, {} benar berturut-turut! Keren banget!", self.current_streak)
            } else {
                "Tepat sekali! Ayo lanjut ke langkah berikutnya!".to_string()
            };

            AnswerEvaluation {
                is_correct: true,
                submitted_answer: answer,
                expected_answer: Some(solved_answer),
                should_show_hint: false,
                hint_text: None,
                difficulty_lowered: false,
                current_difficulty: self.difficulty.tier,
                current_streak: self.current_streak,
                mascot_mood: if self.finished { "celebrate" } else { "happy" }.to_string(),
                mascot_message: message,
                sfx_cue: if self.finished { "fanfare" } else { "chime" }.to_string(),
                session_finished: self.finished,
            }
        } else {
            self.had_any_wrong = true;
            self.current_streak = 0;
            self.wrong_attempts_on_current = self.wrong_attempts_on_current.saturating_add(1);
            let lowered = self.difficulty.record_wrong();

            let scaffolding = self.grade.scaffolding();
            let should_show_hint = self.wrong_attempts_on_current >= scaffolding.hint_after_wrongs;

            // Growth-mindset gentle feedback (never harsh or punishing)
            let message = if lowered {
                "Tidak apa-apa! Belajar itu pelan-pelan. Yuk kita coba soal yang lebih ringan bersama Si 0!".to_string()
            } else if should_show_hint {
                "Hampir tepat! Yuk lihat petunjuk kecil dari Si 0, lalu coba lagi ya!".to_string()
            } else {
                "Hmm, coba kita hitung pelan-pelan sekali lagi ya! Kamu pasti bisa!".to_string()
            };

            AnswerEvaluation {
                is_correct: false,
                submitted_answer: answer,
                expected_answer: None,
                should_show_hint,
                hint_text: if should_show_hint {
                    Some(self.current_question.hint_text.clone())
                } else {
                    None
                },
                difficulty_lowered: lowered,
                current_difficulty: self.difficulty.tier,
                current_streak: 0,
                mascot_mood: "encouraging".to_string(),
                mascot_message: message,
                // Gentle child-friendly SFX (NO harsh buzzer!)
                sfx_cue: if self.wrong_attempts_on_current % 2 == 1 {
                    "plop"
                } else {
                    "hmm"
                }
                .to_string(),
                session_finished: false,
            }
        }
    }
}

/// Generates a grade-scaled, difficulty-aware question for the specified mini-game.
pub fn generate_question(
    minigame_id: MiniGameId,
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    match minigame_id {
        MiniGameId::BridgeCrossing => {
            generate_bridge_crossing(grade, difficulty, question_index, rng)
        }
        MiniGameId::MathBuilder => generate_math_builder(grade, difficulty, question_index, rng),
        // Phase 2+ mini-games default cleanly to BridgeCrossing-style arithmetic
        // tagged with their MiniGameId so prototyping never panics.
        other => {
            let mut q = generate_bridge_crossing(grade, difficulty, question_index, rng);
            q.minigame_id = other;
            q
        }
    }
}

/// District 1 Mini-Game: **Bridge Crossing**
/// Child selects the wooden plank with the right answer to complete the bridge across the river.
fn generate_bridge_crossing(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = if difficulty == DifficultyTier::Gentle {
        scaf.gentle_choice_count
    } else {
        scaf.default_choice_count
    };

    let (left, op, right, extra, answer, expression, hint) = match grade {
        Grade::Grade1 => {
            // 0..=20 basic addition & subtraction (always non-negative)
            let max_val = match difficulty {
                DifficultyTier::Gentle => 10,
                DifficultyTier::Standard => 15,
                DifficultyTier::Challenge => 20,
            };
            let is_add = rng.next_bool();
            if is_add {
                let a = rng.range_i32(1, (max_val - 1).max(2));
                let b = rng.range_i32(1, (max_val - a).max(1));
                let ans = a + b;
                let expr = format!("{a} + {b} = ?");
                let hint = format!("Mulai dari {a}, lalu hitung maju {b} langkah!");
                (a, "+", b, None, ans, expr, hint)
            } else {
                let a = rng.range_i32(3, max_val);
                let b = rng.range_i32(1, a);
                let ans = a - b;
                let expr = format!("{a} - {b} = ?");
                let hint = format!("Mulai dari {a}, lalu hitung mundur {b} langkah!");
                (a, "-", b, None, ans, expr, hint)
            }
        }
        Grade::Grade2 => {
            // 0..=100 two-digit +/- or intro multiplication (tables 2..=5)
            let mode = match difficulty {
                DifficultyTier::Gentle => rng.range_i32(0, 1), // +/- only
                _ => rng.range_i32(0, 2),                      // +, -, or intro ×
            };
            match mode {
                0 => {
                    let cap = if difficulty == DifficultyTier::Gentle { 50 } else { 99 };
                    let a = rng.range_i32(10, cap - 10);
                    let b = rng.range_i32(5, (cap - a).min(45));
                    let ans = a + b;
                    let expr = format!("{a} + {b} = ?");
                    let hint = format!(
                        "Tambahkan puluhannya dulu, lalu satuannya: {a} + {b}."
                    );
                    (a, "+", b, None, ans, expr, hint)
                }
                1 => {
                    let cap = if difficulty == DifficultyTier::Gentle { 50 } else { 99 };
                    let a = rng.range_i32(20, cap);
                    let b = rng.range_i32(5, a - 1);
                    let ans = a - b;
                    let expr = format!("{a} - {b} = ?");
                    let hint = format!(
                        "Kurangkan puluhannya dulu, lalu satuannya dari {a} - {b}."
                    );
                    (a, "-", b, None, ans, expr, hint)
                }
                _ => {
                    let a = rng.range_i32(2, 5);
                    let b = rng.range_i32(2, if difficulty == DifficultyTier::Challenge { 9 } else { 6 });
                    let ans = a * b;
                    let expr = format!("{a} × {b} = ?");
                    let hint = format!("{a} × {b} artinya menjumlahkan angka {b} sebanyak {a} kali!");
                    (a, "×", b, None, ans, expr, hint)
                }
            }
        }
        Grade::Grade3 => {
            // 0..=1000 multiplication, exact division, or light mixed ops
            let mode = match difficulty {
                DifficultyTier::Gentle => rng.range_i32(0, 1), // × or ÷
                _ => rng.range_i32(0, 2),                      // ×, ÷, or light mixed ops
            };
            match mode {
                0 => {
                    let a = rng.range_i32(3, if difficulty == DifficultyTier::Challenge { 12 } else { 9 });
                    let b = rng.range_i32(4, 12);
                    let ans = a * b;
                    let expr = format!("{a} × {b} = ?");
                    let hint = format!("Coba pecah perkalian: {a} kelompok berisi {b}.");
                    (a, "×", b, None, ans, expr, hint)
                }
                1 => {
                    let divisor = rng.range_i32(2, 9);
                    let quotient = rng.range_i32(3, if difficulty == DifficultyTier::Challenge { 15 } else { 10 });
                    let dividend = divisor * quotient;
                    let expr = format!("{dividend} ÷ {divisor} = ?");
                    let hint = format!("Angka berapa yang jika dikali {divisor} hasilnya {dividend}?");
                    (dividend, "÷", divisor, None, quotient, expr, hint)
                }
                _ => {
                    let a = rng.range_i32(2, 8);
                    let b = rng.range_i32(2, 8);
                    let c = rng.range_i32(5, 30);
                    let ans = (a * b) + c;
                    let expr = format!("({a} × {b}) + {c} = ?");
                    let hint = format!("Hitung dulu {a} × {b} = {}, lalu tambah {c}!", a * b);
                    (a, "×+", b, Some(c), ans, expr, hint)
                }
            }
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
    let prompt_text = format!("Pilih papan jembatan yang tepat: {expression}");
    let tts_text = format!(
        "Ayo bantu Si Nol menyeberangi jembatan! Berapakah hasil dari {}?",
        expression
            .replace('×', "dikali")
            .replace('÷', "dibagi")
            .replace('+', "ditambah")
            .replace('-', "dikurangi")
            .replace("= ?", "")
    );

    MathQuestion {
        minigame_id: MiniGameId::BridgeCrossing,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text,
        tts_text,
        hint_text: hint,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::BridgeCrossing {
            expression,
            left_operand: left,
            operator: op.to_string(),
            right_operand: right,
            extra_operand: extra,
            plank_index: question_index,
            total_planks: QUESTIONS_PER_SESSION,
        },
    }
}

/// District 1 Mini-Game: **Math Builder**
/// Child stacks wooden number blocks (1s, 10s, 100s) to build the target number
/// or find the missing block needed to reach the goal!
fn generate_math_builder(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = if difficulty == DifficultyTier::Gentle {
        scaf.gentle_choice_count
    } else {
        scaf.default_choice_count
    };

    let (target, starting, denominations) = match grade {
        Grade::Grade1 => {
            let max_target = match difficulty {
                DifficultyTier::Gentle => 10,
                DifficultyTier::Standard => 15,
                DifficultyTier::Challenge => 20,
            };
            let target = rng.range_i32(4, max_target);
            let starting = rng.range_i32(1, target - 1);
            (target, starting, vec![1, 2, 5])
        }
        Grade::Grade2 => {
            let max_target = match difficulty {
                DifficultyTier::Gentle => 50,
                DifficultyTier::Standard => 80,
                DifficultyTier::Challenge => 99,
            };
            let target = rng.range_i32(20, max_target);
            let starting = rng.range_i32(5, target - 5);
            (target, starting, vec![1, 5, 10])
        }
        Grade::Grade3 => {
            let max_target = match difficulty {
                DifficultyTier::Gentle => 300,
                DifficultyTier::Standard => 650,
                DifficultyTier::Challenge => 999,
            };
            let target = rng.range_i32(120, max_target);
            let starting = rng.range_i32(20, target - 25);
            (target, starting, vec![1, 10, 100])
        }
    };

    let answer = target - starting;
    let hundreds = answer / 100;
    let tens = (answer % 100) / 10;
    let ones = answer % 10;

    let choices = build_distinct_choices(answer, choice_count, 1, scaf.max_number, rng);
    let prompt_text = format!(
        "Bangun menara bernilai {target}! Sudah ada balok {starting}. Tambah berapa lagi?"
    );
    let tts_text = format!(
        "Kita ingin membangun menara bernilai {target}. Di bawah sudah ada balok {starting}. Berapa balok lagi yang harus ditambahkan?"
    );
    let hint_text = if grade == Grade::Grade1 {
        format!("Hitung maju dari {starting} sampai {target}!")
    } else if hundreds > 0 {
        format!(
            "Kamu bisa menyusunnya dengan {hundreds} balok ratusan, {tens} puluhan, dan {ones} satuan (selisih {target} - {starting})."
        )
    } else {
        format!(
            "Coba cari selisih {target} dikurangi {starting}: butuh {tens} puluhan dan {ones} satuan."
        )
    };

    MathQuestion {
        minigame_id: MiniGameId::MathBuilder,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text,
        tts_text,
        hint_text,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::MathBuilder {
            target_value: target,
            starting_blocks: starting,
            hundreds_in_answer: hundreds,
            tens_in_answer: tens,
            ones_in_answer: ones,
            block_denominations: denominations,
        },
    }
}

/// Generates `count` unique, plausible, non-negative choices containing `correct`.
fn build_distinct_choices(
    correct: i32,
    count: usize,
    min_val: i32,
    max_val: i32,
    rng: &mut DeterministicRng,
) -> Vec<i32> {
    let mut choices = Vec::with_capacity(count);
    choices.push(correct);

    // Offsets scaled by answer magnitude so distractors feel natural for elementary kids.
    let offsets: &[i32] = if correct <= 20 {
        &[-3, -2, -1, 1, 2, 3, 4]
    } else if correct <= 100 {
        &[-10, -5, -2, -1, 1, 2, 5, 10]
    } else {
        &[-100, -20, -10, -5, 5, 10, 20, 100]
    };

    let mut attempts = 0;
    while choices.len() < count && attempts < 64 {
        attempts += 1;
        let idx = (rng.next_u64() as usize) % offsets.len();
        let candidate = correct + offsets[idx];
        if candidate >= min_val && candidate <= max_val && !choices.contains(&candidate) {
            choices.push(candidate);
        }
    }

    // Deterministic fallback sweep if narrow range exhausted random offsets.
    let mut fallback = min_val;
    while choices.len() < count && fallback <= max_val {
        if !choices.contains(&fallback) {
            choices.push(fallback);
        }
        fallback += 1;
    }

    rng.shuffle(&mut choices);
    choices
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn adaptive_difficulty_lowers_after_two_consecutive_wrongs() {
        let mut diff = AdaptiveDifficulty::default();
        assert_eq!(diff.tier, DifficultyTier::Standard);

        // 1st wrong -> does NOT lower yet
        assert!(!diff.record_wrong());
        assert_eq!(diff.tier, DifficultyTier::Standard);

        // 2nd consecutive wrong -> automatically lowers to Gentle!
        assert!(diff.record_wrong());
        assert_eq!(diff.tier, DifficultyTier::Gentle);

        // 3 consecutive corrects -> recovers to Standard
        assert!(!diff.record_correct());
        assert!(!diff.record_correct());
        assert!(diff.record_correct());
        assert_eq!(diff.tier, DifficultyTier::Standard);
    }

    #[test]
    fn bridge_crossing_respects_grade_bounds_and_unique_choices() {
        let mut rng = DeterministicRng::new(42);
        for grade in [Grade::Grade1, Grade::Grade2, Grade::Grade3] {
            let max_allowed = grade.scaffolding().max_number;
            for tier in [
                DifficultyTier::Gentle,
                DifficultyTier::Standard,
                DifficultyTier::Challenge,
            ] {
                for i in 0..25 {
                    let q = generate_question(MiniGameId::BridgeCrossing, grade, tier, i % 5, &mut rng);
                    assert!(q.correct_answer >= 0);
                    assert!(
                        q.correct_answer <= max_allowed,
                        "Grade {:?} answer {} exceeded {}",
                        grade,
                        q.correct_answer,
                        max_allowed
                    );
                    assert!(q.choices.contains(&q.correct_answer));
                    let uniq: HashSet<i32> = q.choices.iter().copied().collect();
                    assert_eq!(uniq.len(), q.choices.len(), "Duplicate distractors found");
                }
            }
        }
    }

    #[test]
    fn math_builder_block_decomposition_is_exact() {
        let mut rng = DeterministicRng::new(1337);
        for grade in [Grade::Grade1, Grade::Grade2, Grade::Grade3] {
            for i in 0..20 {
                let q = generate_question(
                    MiniGameId::MathBuilder,
                    grade,
                    DifficultyTier::Standard,
                    i % 5,
                    &mut rng,
                );
                if let VisualPayload::MathBuilder {
                    target_value,
                    starting_blocks,
                    hundreds_in_answer,
                    tens_in_answer,
                    ones_in_answer,
                    ..
                } = q.payload
                {
                    assert_eq!(starting_blocks + q.correct_answer, target_value);
                    assert_eq!(
                        hundreds_in_answer * 100 + tens_in_answer * 10 + ones_in_answer,
                        q.correct_answer
                    );
                } else {
                    panic!("Expected MathBuilder payload");
                }
            }
        }
    }

    #[test]
    fn full_five_question_session_and_scaffolding_hint_flow() {
        let mut rng = DeterministicRng::new(2026);
        let mut session = MiniGameSession::start(
            MiniGameId::BridgeCrossing,
            Grade::Grade1,
            DifficultyTier::Standard,
            &mut rng,
        );

        // Wrong answer on Grade 1 triggers hint after 1 wrong and uses soft SFX
        let wrong_ans = session.current_question.correct_answer + 99;
        let eval1 = session.submit_answer(wrong_ans, &mut rng);
        assert!(!eval1.is_correct);
        assert!(eval1.should_show_hint);
        assert!(eval1.hint_text.is_some());
        assert_eq!(eval1.sfx_cue, "plop");
        assert!(!eval1.difficulty_lowered);

        // 2nd consecutive wrong lowers difficulty!
        let eval2 = session.submit_answer(wrong_ans, &mut rng);
        assert!(!eval2.is_correct);
        assert!(eval2.difficulty_lowered);
        assert_eq!(eval2.current_difficulty, DifficultyTier::Gentle);
        assert_eq!(eval2.sfx_cue, "hmm");

        // Now solve all 5 questions
        for step in 0..QUESTIONS_PER_SESSION {
            let right = session.current_question.correct_answer;
            let res = session.submit_answer(right, &mut rng);
            assert!(res.is_correct);
            if step == QUESTIONS_PER_SESSION - 1 {
                assert!(res.session_finished);
                assert_eq!(res.sfx_cue, "fanfare");
            } else {
                assert!(!res.session_finished);
            }
        }

        assert!(session.finished);
        assert_eq!(session.questions_solved, 5);
        assert_eq!(session.correct_on_first_try, 4);
    }

    #[test]
    fn registry_contains_all_4_districts_and_17_minigames() {
        let districts = all_districts_metadata();
        assert_eq!(districts.len(), 4);
        let total_games: usize = districts.iter().map(|d| d.minigames.len()).sum();
        assert_eq!(total_games, 17);
    }
}
