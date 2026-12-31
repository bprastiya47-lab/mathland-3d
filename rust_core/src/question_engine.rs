//! Adaptive Question Generator, Grade 1–3 Scaffolding Rules, Dynamic Difficulty,
//! and Complete 17-Mini-Game Engine for **MathLand 3D**.
//!
//! All 17 mini-games across all 4 Districts are fully implemented with grade-scaled
//! ranges (Grades 1–3), dynamic difficulty (auto-drops after 2 consecutive wrongs),
//! Paivio Dual-Coding 3D visual payloads, and Indonesian growth-mindset feedback.

use serde::{Deserialize, Serialize};

pub const QUESTIONS_PER_SESSION: usize = 5;

/// Lightweight deterministic PRNG (SplitMix64) with zero OS/WASM-bindgen dependencies.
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

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DifficultyTier {
    Gentle = 0,
    Standard = 1,
    Challenge = 2,
}

/// Automatically lowers difficulty by one tier after **2 consecutive wrong answers**.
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

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DistrictId {
    DesaAngka,
    MenaraLogika,
    TelukGeometri,
    PasarDuniaNyata,
}

impl DistrictId {
    pub fn as_slug(self) -> &'static str {
        match self {
            Self::DesaAngka => "desa_angka",
            Self::MenaraLogika => "menara_logika",
            Self::TelukGeometri => "teluk_geometri",
            Self::PasarDuniaNyata => "pasar_dunia_nyata",
        }
    }
}

/// Complete registry of all 17 mini-games across the 4 districts.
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

pub const ALL_MINIGAMES: [MiniGameId; 17] = [
    MiniGameId::MathBuilder,
    MiniGameId::BridgeCrossing,
    MiniGameId::NumberLineFrog,
    MiniGameId::NumberParking,
    MiniGameId::FairSharePenguins,
    MiniGameId::BalanceScale,
    MiniGameId::PlaceValueElevator,
    MiniGameId::PatternTrain,
    MiniGameId::VaultDecoder,
    MiniGameId::ShapeSubmarine,
    MiniGameId::MathLaunch,
    MiniGameId::ClockTower,
    MiniGameId::MeasurementGarden,
    MiniGameId::IceCreamShop,
    MiniGameId::FractionPizzeria,
    MiniGameId::MiniGraphZoo,
    MiniGameId::JumpPadMath,
];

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
}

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
                MiniGameMetadata { id: "number_line_frog", title: "Number Line Frog", implemented: true },
                MiniGameMetadata { id: "number_parking", title: "Number Parking", implemented: true },
                MiniGameMetadata { id: "fair_share_penguins", title: "Fair Share Penguins", implemented: true },
            ],
        },
        DistrictMetadata {
            id: DistrictId::MenaraLogika,
            slug: "menara_logika",
            name: "Menara Logika & Pola",
            primary_color_hex: "#A78BFA",
            secondary_color_hex: "#FEF3C7",
            minigames: vec![
                MiniGameMetadata { id: "balance_scale", title: "Balance Scale", implemented: true },
                MiniGameMetadata { id: "place_value_elevator", title: "Place Value Elevator", implemented: true },
                MiniGameMetadata { id: "pattern_train", title: "Pattern Train", implemented: true },
                MiniGameMetadata { id: "vault_decoder", title: "Vault Decoder", implemented: true },
            ],
        },
        DistrictMetadata {
            id: DistrictId::TelukGeometri,
            slug: "teluk_geometri",
            name: "Teluk Geometri & Ukuran",
            primary_color_hex: "#38BDF8",
            secondary_color_hex: "#FDE68A",
            minigames: vec![
                MiniGameMetadata { id: "shape_submarine", title: "Shape Submarine", implemented: true },
                MiniGameMetadata { id: "math_launch", title: "Math Launch", implemented: true },
                MiniGameMetadata { id: "clock_tower", title: "Clock Tower", implemented: true },
                MiniGameMetadata { id: "measurement_garden", title: "Measurement Garden", implemented: true },
            ],
        },
        DistrictMetadata {
            id: DistrictId::PasarDuniaNyata,
            slug: "pasar_dunia_nyata",
            name: "Pasar Dunia Nyata",
            primary_color_hex: "#FB923C",
            secondary_color_hex: "#F472B6",
            minigames: vec![
                MiniGameMetadata { id: "ice_cream_shop", title: "Ice Cream Shop", implemented: true },
                MiniGameMetadata { id: "fraction_pizzeria", title: "Fraction Pizzeria", implemented: true },
                MiniGameMetadata { id: "mini_graph_zoo", title: "Mini Graph Zoo", implemented: true },
                MiniGameMetadata { id: "jump_pad_math", title: "Jump Pad Math", implemented: true },
            ],
        },
    ]
}

/// Uniform labeled option used by visual mini-games (Clock, Fractions, Patterns, Shapes).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChoiceLabelOption {
    pub answer_id: i32,
    pub label: String,
    pub color_hex: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ShapeGateOption {
    pub answer_id: i32,
    pub shape_slug: String,
    pub label: String,
    pub is_3d: bool,
    pub sides_or_faces: i32,
    pub color_hex: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct IceCreamOrderItem {
    pub flavor: String,
    pub color_hex: String,
    pub price: i32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ZooBarEntry {
    pub animal: String,
    pub color_hex: String,
    pub count: i32,
}

/// Visual/gameplay payload tailored to each of the 17 mini-games' 3D scenes in Godot.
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
    NumberLineFrog {
        start_pos: i32,
        delta: i32,
        target_pos: i32,
        line_min: i32,
        line_max: i32,
        step_tick: i32,
    },
    NumberParking {
        car_label: String,
        prompt_mode: String,
        slot_numbers: Vec<i32>,
        target_slot: i32,
    },
    FairSharePenguins {
        total_fish: i32,
        penguin_count: i32,
        fish_per_penguin: i32,
    },
    BalanceScale {
        left_weights: Vec<i32>,
        right_known_weights: Vec<i32>,
        left_total: i32,
        right_known_total: i32,
        missing_weight: i32,
        equation_display: String,
    },
    PlaceValueElevator {
        target_floor: i32,
        hundreds: i32,
        tens: i32,
        ones: i32,
        allow_hundreds: bool,
    },
    PatternTrain {
        is_color_pattern: bool,
        sequence_labels: Vec<String>,
        sequence_colors: Vec<String>,
        missing_index: usize,
        options: Vec<ChoiceLabelOption>,
    },
    VaultDecoder {
        clues: Vec<String>,
        secret_code: i32,
        digits_count: usize,
    },
    ShapeSubmarine {
        target_shape_slug: String,
        target_label: String,
        clue_text: String,
        options: Vec<ShapeGateOption>,
    },
    MathLaunch {
        expression: String,
        fort_color_hex: String,
        target_numbers: Vec<i32>,
    },
    ClockTower {
        target_hour: i32,
        target_minute: i32,
        formatted_time: String,
        options: Vec<ChoiceLabelOption>,
    },
    MeasurementGarden {
        plant_name: String,
        primary_height: i32,
        secondary_height: Option<i32>,
        unit_label: String,
        mode: String,
    },
    IceCreamShop {
        order_mode: String,
        items: Vec<IceCreamOrderItem>,
        total_cost: i32,
        customer_paid: i32,
        customer_greeting: String,
    },
    FractionPizzeria {
        numerator: i32,
        denominator: i32,
        fraction_label: String,
        options: Vec<ChoiceLabelOption>,
    },
    MiniGraphZoo {
        scale: i32,
        bars: Vec<ZooBarEntry>,
        highlight_animal: String,
        question_kind: String,
    },
    JumpPadMath {
        expression: String,
        step_index: usize,
        pad_colors: Vec<String>,
    },
}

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
    pub answer_coins_earned: u32,
    pub streak_bonus_coins: u32,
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
            answer_coins_earned: 0,
            streak_bonus_coins: 0,
            finished: false,
            current_question: first_q,
        }
    }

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
                format!(
                    "Wah, {} benar berturut-turut! Keren banget!",
                    self.current_streak
                )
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

/// Dispatches question generation for ALL 17 mini-games.
pub fn generate_question(
    minigame_id: MiniGameId,
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    match minigame_id {
        // District 1
        MiniGameId::MathBuilder => generate_math_builder(grade, difficulty, question_index, rng),
        MiniGameId::BridgeCrossing => generate_bridge_crossing(grade, difficulty, question_index, rng),
        MiniGameId::NumberLineFrog => generate_number_line_frog(grade, difficulty, question_index, rng),
        MiniGameId::NumberParking => generate_number_parking(grade, difficulty, question_index, rng),
        MiniGameId::FairSharePenguins => generate_fair_share_penguins(grade, difficulty, question_index, rng),
        // District 2
        MiniGameId::BalanceScale => generate_balance_scale(grade, difficulty, question_index, rng),
        MiniGameId::PlaceValueElevator => generate_place_value_elevator(grade, difficulty, question_index, rng),
        MiniGameId::PatternTrain => generate_pattern_train(grade, difficulty, question_index, rng),
        MiniGameId::VaultDecoder => generate_vault_decoder(grade, difficulty, question_index, rng),
        // District 3
        MiniGameId::ShapeSubmarine => generate_shape_submarine(grade, difficulty, question_index, rng),
        MiniGameId::MathLaunch => generate_math_launch(grade, difficulty, question_index, rng),
        MiniGameId::ClockTower => generate_clock_tower(grade, difficulty, question_index, rng),
        MiniGameId::MeasurementGarden => generate_measurement_garden(grade, difficulty, question_index, rng),
        // District 4
        MiniGameId::IceCreamShop => generate_ice_cream_shop(grade, difficulty, question_index, rng),
        MiniGameId::FractionPizzeria => generate_fraction_pizzeria(grade, difficulty, question_index, rng),
        MiniGameId::MiniGraphZoo => generate_mini_graph_zoo(grade, difficulty, question_index, rng),
        MiniGameId::JumpPadMath => generate_jump_pad_math(grade, difficulty, question_index, rng),
    }
}

fn choice_count_for(grade: Grade, difficulty: DifficultyTier) -> usize {
    let scaf = grade.scaffolding();
    if difficulty == DifficultyTier::Gentle {
        scaf.gentle_choice_count
    } else {
        scaf.default_choice_count
    }
}

// ============================================================================
// DISTRICT 1: DESA ANGKA & OPERASI (5 MINI-GAMES)
// ============================================================================

fn generate_bridge_crossing(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (left, op, right, extra, answer, expression, hint) = match grade {
        Grade::Grade1 => {
            let max_val = match difficulty {
                DifficultyTier::Gentle => 10,
                DifficultyTier::Standard => 15,
                DifficultyTier::Challenge => 20,
            };
            if rng.next_bool() {
                let a = rng.range_i32(1, (max_val - 1).max(2));
                let b = rng.range_i32(1, (max_val - a).max(1));
                let ans = a + b;
                (a, "+", b, None, ans, format!("{a} + {b} = ?"), format!("Mulai dari {a}, lalu hitung maju {b} langkah!"))
            } else {
                let a = rng.range_i32(3, max_val);
                let b = rng.range_i32(1, a);
                let ans = a - b;
                (a, "-", b, None, ans, format!("{a} - {b} = ?"), format!("Mulai dari {a}, lalu hitung mundur {b} langkah!"))
            }
        }
        Grade::Grade2 => {
            let mode = if difficulty == DifficultyTier::Gentle { rng.range_i32(0, 1) } else { rng.range_i32(0, 2) };
            match mode {
                0 => {
                    let cap = if difficulty == DifficultyTier::Gentle { 50 } else { 99 };
                    let a = rng.range_i32(10, cap - 10);
                    let b = rng.range_i32(5, (cap - a).min(45));
                    (a, "+", b, None, a + b, format!("{a} + {b} = ?"), format!("Tambahkan puluhannya dulu, lalu satuannya: {a} + {b}."))
                }
                1 => {
                    let cap = if difficulty == DifficultyTier::Gentle { 50 } else { 99 };
                    let a = rng.range_i32(20, cap);
                    let b = rng.range_i32(5, a - 1);
                    (a, "-", b, None, a - b, format!("{a} - {b} = ?"), format!("Kurangkan puluhannya dulu, lalu satuannya dari {a} - {b}."))
                }
                _ => {
                    let a = rng.range_i32(2, 5);
                    let b = rng.range_i32(2, if difficulty == DifficultyTier::Challenge { 9 } else { 6 });
                    (a, "×", b, None, a * b, format!("{a} × {b} = ?"), format!("{a} × {b} artinya menjumlahkan {b} sebanyak {a} kali!"))
                }
            }
        }
        Grade::Grade3 => {
            let mode = if difficulty == DifficultyTier::Gentle { rng.range_i32(0, 1) } else { rng.range_i32(0, 2) };
            match mode {
                0 => {
                    let a = rng.range_i32(3, if difficulty == DifficultyTier::Challenge { 12 } else { 9 });
                    let b = rng.range_i32(4, 12);
                    (a, "×", b, None, a * b, format!("{a} × {b} = ?"), format!("Pecah perkalian: {a} kelompok berisi {b}."))
                }
                1 => {
                    let divisor = rng.range_i32(2, 9);
                    let quotient = rng.range_i32(3, if difficulty == DifficultyTier::Challenge { 15 } else { 10 });
                    let dividend = divisor * quotient;
                    (dividend, "÷", divisor, None, quotient, format!("{dividend} ÷ {divisor} = ?"), format!("Angka berapa dikali {divisor} hasilnya {dividend}?"))
                }
                _ => {
                    let a = rng.range_i32(2, 8);
                    let b = rng.range_i32(2, 8);
                    let c = rng.range_i32(5, 30);
                    (a, "×+", b, Some(c), (a * b) + c, format!("({a} × {b}) + {c} = ?"), format!("Hitung {a} × {b} = {}, lalu tambah {c}!", a * b))
                }
            }
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::BridgeCrossing,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Pilih papan jembatan yang tepat: {expression}"),
        tts_text: format!("Ayo bantu Si Nol menyeberangi jembatan! Berapakah hasil dari {}?", speak_expr(&expression)),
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

fn generate_math_builder(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (target, starting, denominations) = match grade {
        Grade::Grade1 => {
            let cap = match difficulty { DifficultyTier::Gentle => 10, DifficultyTier::Standard => 15, DifficultyTier::Challenge => 20 };
            let target = rng.range_i32(4, cap);
            let starting = rng.range_i32(1, target - 1);
            (target, starting, vec![1, 2, 5])
        }
        Grade::Grade2 => {
            let cap = match difficulty { DifficultyTier::Gentle => 50, DifficultyTier::Standard => 80, DifficultyTier::Challenge => 99 };
            let target = rng.range_i32(20, cap);
            let starting = rng.range_i32(5, target - 5);
            (target, starting, vec![1, 5, 10])
        }
        Grade::Grade3 => {
            let cap = match difficulty { DifficultyTier::Gentle => 300, DifficultyTier::Standard => 650, DifficultyTier::Challenge => 999 };
            let target = rng.range_i32(120, cap);
            let starting = rng.range_i32(20, target - 25);
            (target, starting, vec![1, 10, 100])
        }
    };

    let answer = target - starting;
    let hundreds = answer / 100;
    let tens = (answer % 100) / 10;
    let ones = answer % 10;
    let choices = build_distinct_choices(answer, choice_count, 1, scaf.max_number, rng);

    let hint_text = if grade == Grade::Grade1 {
        format!("Hitung maju dari {starting} sampai {target}!")
    } else if hundreds > 0 {
        format!("Susun {hundreds} balok ratusan, {tens} puluhan, dan {ones} satuan ({target} - {starting}).")
    } else {
        format!("Selisih {target} - {starting} adalah {tens} puluhan dan {ones} satuan.")
    };

    MathQuestion {
        minigame_id: MiniGameId::MathBuilder,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Pabrik Balok: Target {target}! Sudah ada balok {starting}. Tambah berapa lagi?"),
        tts_text: format!("Kita ingin menyusun balok hingga total {target}. Sudah ada {starting}. Berapa balok lagi yang perlu ditambah?"),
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

fn generate_number_line_frog(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (start_pos, delta, line_min, line_max, step_tick) = match grade {
        Grade::Grade1 => {
            let cap = if difficulty == DifficultyTier::Gentle { 12 } else { 20 };
            if rng.next_bool() {
                let s = rng.range_i32(1, cap - 5);
                let d = rng.range_i32(2, (cap - s).min(6));
                (s, d, 0, cap, 1)
            } else {
                let s = rng.range_i32(5, cap);
                let d = -rng.range_i32(2, s.min(6));
                (s, d, 0, cap, 1)
            }
        }
        Grade::Grade2 => {
            let steps = [5, 10];
            let tick = steps[(rng.next_u64() as usize) % steps.len()];
            let hops = rng.range_i32(2, if difficulty == DifficultyTier::Gentle { 4 } else { 6 });
            if rng.next_bool() {
                let s = rng.range_i32(1, 5) * tick;
                let d = hops * tick;
                let target = (s + d).min(100);
                (s, target - s, 0, 100, tick)
            } else {
                let s = rng.range_i32(5, 9) * tick;
                let d = -(hops * tick).min(s);
                (s, d, 0, 100, tick)
            }
        }
        Grade::Grade3 => {
            let ticks = [25, 50, 100];
            let tick = ticks[(rng.next_u64() as usize) % ticks.len()];
            let hops = rng.range_i32(2, 5);
            if rng.next_bool() {
                let s = rng.range_i32(1, 4) * tick;
                let d = (hops * tick).min(1000 - s);
                (s, d, 0, 1000, tick)
            } else {
                let s = rng.range_i32(5, 9) * tick;
                let d = -(hops * tick).min(s);
                (s, d, 0, 1000, tick)
            }
        }
    };

    let target_pos = start_pos + delta;
    let dir_word = if delta >= 0 { "maju" } else { "mundur" };
    let abs_delta = delta.abs();
    let choices = build_distinct_choices(target_pos, choice_count, line_min, line_max, rng);

    MathQuestion {
        minigame_id: MiniGameId::NumberLineFrog,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Katak di angka {start_pos}, lompat {dir_word} {abs_delta} langkah. Mendarat di mana?"),
        tts_text: format!("Katak berdiri di batu angka {start_pos}, lalu melompat {dir_word} {abs_delta} langkah. Di angka berapa katak mendarat?"),
        hint_text: if delta >= 0 {
            format!("Lompat maju artinya ditambah: {start_pos} + {abs_delta}!")
        } else {
            format!("Lompat mundur artinya dikurangi: {start_pos} - {abs_delta}!")
        },
        correct_answer: target_pos,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::NumberLineFrog {
            start_pos,
            delta,
            target_pos,
            line_min,
            line_max,
            step_tick,
        },
    }
}

fn generate_number_parking(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (car_label, mode, answer, prompt, hint) = match grade {
        Grade::Grade1 => {
            let cap = if difficulty == DifficultyTier::Gentle { 12 } else { 20 };
            let a = rng.range_i32(2, cap - 3);
            let b = rng.range_i32(1, cap - a);
            let ans = a + b;
            (format!("{a} + {b}"), "equation", ans, format!("Parkir mobil [{a} + {b}] ke slot bernomor tepat!"), format!("Hitung dulu {a} + {b}, lalu pilih nomor parkirnya!"))
        }
        Grade::Grade2 => {
            let cap = if difficulty == DifficultyTier::Gentle { 50 } else { 99 };
            if rng.next_bool() {
                let a = rng.range_i32(12, cap - 10);
                let b = rng.range_i32(8, (cap - a).min(35));
                let ans = a + b;
                (format!("{a} + {b}"), "equation", ans, format!("Parkir mobil [{a} + {b}] di slot yang sesuai!"), format!("Jumlahkan {a} + {b} untuk menemukan nomor parkir."))
            } else {
                let a = rng.range_i32(25, cap);
                let b = rng.range_i32(8, a - 5);
                let ans = a - b;
                (format!("{a} - {b}"), "equation", ans, format!("Parkir mobil [{a} - {b}] di slot yang sesuai!"), format!("Kurangkan {a} - {b} untuk menemukan nomor parkir."))
            }
        }
        Grade::Grade3 => {
            if rng.next_bool() {
                let raw = rng.range_i32(12, 98) * 10 + rng.range_i32(1, 9);
                let rounded = ((raw + 5) / 10) * 10;
                (format!("≈ {raw}"), "rounding", rounded, format!("Bulatkan nomor mobil {raw} ke puluhan terdekat!"), format!("Lihat angka satuannya ({}): jika ≥ 5 bulatkan ke atas, jika < 5 ke bawah!", raw % 10))
            } else {
                let a = rng.range_i32(4, 12);
                let b = rng.range_i32(3, 12);
                let ans = a * b;
                (format!("{a} × {b}"), "equation", ans, format!("Parkir mobil [{a} × {b}] ke slot nomor hasilnya!"), format!("Hitung perkalian {a} × {b}."))
            }
        }
    };

    let slots = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::NumberParking,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: prompt.clone(),
        tts_text: format!("Ayo parkirkan mobil mainan! {}", speak_expr(&prompt)),
        hint_text: hint,
        correct_answer: answer,
        choices: slots.clone(),
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::NumberParking {
            car_label,
            prompt_mode: mode.to_string(),
            slot_numbers: slots,
            target_slot: answer,
        },
    }
}

fn generate_fair_share_penguins(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (penguins, per_penguin) = match grade {
        Grade::Grade1 => {
            let p = if difficulty == DifficultyTier::Gentle { 2 } else { [2, 4][(rng.next_u64() as usize) % 2] };
            let each = rng.range_i32(2, (20 / p).min(6));
            (p, each)
        }
        Grade::Grade2 => {
            let pool = if difficulty == DifficultyTier::Gentle { &[2, 3, 4][..] } else { &[2, 3, 4, 5][..] };
            let p = pool[(rng.next_u64() as usize) % pool.len()];
            let each = rng.range_i32(2, 10);
            (p, each)
        }
        Grade::Grade3 => {
            let pool = if difficulty == DifficultyTier::Gentle { &[3, 4, 5, 6][..] } else { &[4, 6, 7, 8, 9][..] };
            let p = pool[(rng.next_u64() as usize) % pool.len()];
            let each = rng.range_i32(4, 15);
            (p, each)
        }
    };

    let total_fish = penguins * per_penguin;
    let choices = build_distinct_choices(per_penguin, choice_count, 1, scaf.max_number, rng);

    MathQuestion {
        minigame_id: MiniGameId::FairSharePenguins,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Bagi rata {total_fish} ikan untuk {penguins} penguin! Tiap penguin dapat berapa ikan?"),
        tts_text: format!("Ada {total_fish} ikan yang harus dibagi sama rata untuk {penguins} penguin. Berapa ikan yang didapat setiap penguin?"),
        hint_text: format!("Bayangkan membagikan 1 ikan ke tiap penguin berulang kali: {total_fish} ÷ {penguins} = ?"),
        correct_answer: per_penguin,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::FairSharePenguins {
            total_fish,
            penguin_count: penguins,
            fish_per_penguin: per_penguin,
        },
    }
}

// ============================================================================
// DISTRICT 2: MENARA LOGIKA & POLA (4 MINI-GAMES)
// ============================================================================

fn generate_balance_scale(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (left_weights, right_known_weights, missing_weight, eq_display, hint) = match grade {
        Grade::Grade1 => {
            let max_total = match difficulty { DifficultyTier::Gentle => 10, DifficultyTier::Standard => 15, DifficultyTier::Challenge => 20 };
            let total = rng.range_i32(4, max_total);
            let l1 = rng.range_i32(1, total - 1);
            let l2 = total - l1;
            let r1 = rng.range_i32(1, total - 1);
            let miss = total - r1;
            (vec![l1, l2], vec![r1], miss, format!("{l1} + {l2} = {r1} + ?"), format!("Piring kiri totalnya {total}. Piring kanan baru ada {r1}, kurang berapa supaya jadi {total}?"))
        }
        Grade::Grade2 => {
            let max_total = match difficulty { DifficultyTier::Gentle => 45, DifficultyTier::Standard => 75, DifficultyTier::Challenge => 99 };
            let total = rng.range_i32(18, max_total);
            let l1 = rng.range_i32(6, total - 6);
            let l2 = total - l1;
            let r1 = rng.range_i32(5, total - 5);
            let miss = total - r1;
            (vec![l1, l2], vec![r1], miss, format!("{l1} + {l2} = {r1} + ?"), format!("Jumlah beban kiri = {total}. Kurangkan {total} - {r1} supaya seimbang!"))
        }
        Grade::Grade3 => {
            let groups = rng.range_i32(2, if difficulty == DifficultyTier::Gentle { 4 } else { 6 });
            let unit = rng.range_i32(6, if difficulty == DifficultyTier::Challenge { 25 } else { 15 });
            let total = groups * unit;
            let r1 = rng.range_i32(5, total - 5);
            let miss = total - r1;
            (vec![unit; groups as usize], vec![r1], miss, format!("{groups} × {unit} = {r1} + ?"), format!("Piring kiri = {groups} × {unit} = {total}. Beban hilang = {total} - {r1}."))
        }
    };

    let left_total: i32 = left_weights.iter().sum();
    let right_known_total: i32 = right_known_weights.iter().sum();
    let choices = build_distinct_choices(missing_weight, choice_count, 1, scaf.max_number, rng);

    MathQuestion {
        minigame_id: MiniGameId::BalanceScale,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Seimbangkan Timbangan Ajaib! {eq_display}"),
        tts_text: format!("Ayo seimbangkan timbangan! Sisi kiri totalnya {left_total}, sisi kanan sudah ada {right_known_total}. Pilih beban yang tepat!"),
        hint_text: hint,
        correct_answer: missing_weight,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::BalanceScale {
            left_weights,
            right_known_weights,
            left_total,
            right_known_total,
            missing_weight,
            equation_display: eq_display,
        },
    }
}

fn generate_place_value_elevator(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (target_floor, allow_hundreds) = match grade {
        Grade::Grade1 => (rng.range_i32(10, 20), false),
        Grade::Grade2 => {
            let cap = if difficulty == DifficultyTier::Gentle { 59 } else { 99 };
            (rng.range_i32(12, cap), false)
        }
        Grade::Grade3 => {
            let cap = if difficulty == DifficultyTier::Gentle { 499 } else { 999 };
            (rng.range_i32(111, cap), true)
        }
    };

    let hundreds = target_floor / 100;
    let tens = (target_floor % 100) / 10;
    let ones = target_floor % 10;
    let choices = build_distinct_choices(target_floor, choice_count, 10, scaf.max_number, rng);

    let (prompt, hint) = if allow_hundreds {
        (
            format!("Bawa Lift ke lantai: {hundreds} Ratusan + {tens} Puluhan + {ones} Satuan!"),
            format!("{hundreds}00 + {tens}0 + {ones} = lantai berapa?"),
        )
    } else {
        (
            format!("Bawa Lift ke lantai: {tens} Puluhan + {ones} Satuan!"),
            format!("{tens} puluhan nilainya {}, lalu tambah {ones} satuan!", tens * 10),
        )
    };

    MathQuestion {
        minigame_id: MiniGameId::PlaceValueElevator,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: prompt.clone(),
        tts_text: prompt,
        hint_text: hint,
        correct_answer: target_floor,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::PlaceValueElevator {
            target_floor,
            hundreds,
            tens,
            ones,
            allow_hundreds,
        },
    }
}

const PATTERN_COLORS: &[(&str, &str)] = &[
    ("Merah", "#EF4444"),
    ("Biru", "#38BDF8"),
    ("Kuning", "#FACC15"),
    ("Hijau", "#4ADE80"),
];

fn generate_pattern_train(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    match grade {
        Grade::Grade1 => {
            // Color pattern A-B-A-B-? or A-A-B-A-A-?
            let mut idxs = [0usize, 1, 2, 3];
            rng.shuffle(&mut idxs);
            let a = idxs[0];
            let b = idxs[1];
            let is_aab = difficulty == DifficultyTier::Challenge && rng.next_bool();
            let seq_idx = if is_aab {
                vec![a, a, b, a, a, b]
            } else {
                vec![a, b, a, b, a, b]
            };
            let missing_index = 5;
            let answer_color_idx = seq_idx[missing_index];
            let answer_id = (answer_color_idx + 1) as i32;

            let mut sequence_labels = Vec::new();
            let mut sequence_colors = Vec::new();
            for (i, &c_idx) in seq_idx.iter().enumerate() {
                if i == missing_index {
                    sequence_labels.push("?".to_string());
                    sequence_colors.push("#E2E8F0".to_string());
                } else {
                    sequence_labels.push(PATTERN_COLORS[c_idx].0.to_string());
                    sequence_colors.push(PATTERN_COLORS[c_idx].1.to_string());
                }
            }

            let mut opt_indices = vec![answer_color_idx];
            for &c_idx in &idxs {
                if opt_indices.len() < choice_count && !opt_indices.contains(&c_idx) {
                    opt_indices.push(c_idx);
                }
            }
            rng.shuffle(&mut opt_indices);
            let options: Vec<ChoiceLabelOption> = opt_indices
                .iter()
                .map(|&c_idx| ChoiceLabelOption {
                    answer_id: (c_idx + 1) as i32,
                    label: PATTERN_COLORS[c_idx].0.to_string(),
                    color_hex: Some(PATTERN_COLORS[c_idx].1.to_string()),
                })
                .collect();
            let choices: Vec<i32> = options.iter().map(|o| o.answer_id).collect();
            let pattern_name = if is_aab { "A-A-B" } else { "A-B-A-B" };

            MathQuestion {
                minigame_id: MiniGameId::PatternTrain,
                grade: 1,
                difficulty,
                question_index,
                total_questions: QUESTIONS_PER_SESSION,
                prompt_text: "Lengkapi warna gerbong Kereta Pola berikutnya!".to_string(),
                tts_text: "Perhatikan urutan warna gerbong kereta. Warna apa yang seharusnya mengisi gerbong terakhir?".to_string(),
                hint_text: format!("Polanya berulang {pattern_name}: lihat warna setelah {}!", PATTERN_COLORS[seq_idx[4]].0),
                correct_answer: answer_id,
                choices,
                allow_direct_input: false,
                auto_tts: scaf.auto_tts,
                payload: VisualPayload::PatternTrain {
                    is_color_pattern: true,
                    sequence_labels,
                    sequence_colors,
                    missing_index,
                    options,
                },
            }
        }
        Grade::Grade2 | Grade::Grade3 => {
            let step = if grade == Grade::Grade2 {
                let pool = if difficulty == DifficultyTier::Gentle { &[2, 5, 10][..] } else { &[2, 3, 5, 10][..] };
                pool[(rng.next_u64() as usize) % pool.len()]
            } else {
                let pool = &[4, 6, 7, 8, 12, 25][..];
                pool[(rng.next_u64() as usize) % pool.len()]
            };
            let start = if grade == Grade::Grade2 { rng.range_i32(2, 25) } else { rng.range_i32(10, 120) };
            let missing_index = rng.range_i32(3, 4) as usize;
            let answer = start + (missing_index as i32) * step;

            let palette = ["#FB923C", "#A78BFA", "#38BDF8", "#4ADE80", "#F472B6"];
            let mut sequence_labels = Vec::new();
            let mut sequence_colors = Vec::new();
            for i in 0..5 {
                if i == missing_index {
                    sequence_labels.push("?".to_string());
                    sequence_colors.push("#E2E8F0".to_string());
                } else {
                    sequence_labels.push((start + (i as i32) * step).to_string());
                    sequence_colors.push(palette[i].to_string());
                }
            }

            let choices = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
            let options: Vec<ChoiceLabelOption> = choices
                .iter()
                .map(|&v| ChoiceLabelOption {
                    answer_id: v,
                    label: v.to_string(),
                    color_hex: Some("#A78BFA".to_string()),
                })
                .collect();

            MathQuestion {
                minigame_id: MiniGameId::PatternTrain,
                grade: grade.as_u8(),
                difficulty,
                question_index,
                total_questions: QUESTIONS_PER_SESSION,
                prompt_text: format!("Kereta Pola: Temukan angka yang hilang di gerbong!"),
                tts_text: "Ayo temukan angka yang hilang pada urutan gerbong kereta pola!".to_string(),
                hint_text: format!("Setiap gerbong selalu bertambah +{step} dari gerbong sebelumnya!"),
                correct_answer: answer,
                choices,
                allow_direct_input: scaf.allow_direct_input,
                auto_tts: scaf.auto_tts,
                payload: VisualPayload::PatternTrain {
                    is_color_pattern: false,
                    sequence_labels,
                    sequence_colors,
                    missing_index,
                    options,
                },
            }
        }
    }
}

fn generate_vault_decoder(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (secret, clues, hint) = match grade {
        Grade::Grade1 => {
            let cap = if difficulty == DifficultyTier::Gentle { 12 } else { 20 };
            let a = rng.range_i32(2, cap - 3);
            let b = rng.range_i32(1, cap - a);
            let s = a + b;
            let parity = if s % 2 == 0 { "genap" } else { "ganjil" };
            (
                s,
                vec![format!("Petunjuk 1: Aku adalah hasil dari {a} + {b}"), format!("Petunjuk 2: Aku bilangan {parity}")],
                format!("Hitung {a} + {b} untuk membuka Brankas Rahasia!"),
            )
        }
        Grade::Grade2 => {
            let tens = rng.range_i32(2, if difficulty == DifficultyTier::Gentle { 6 } else { 9 });
            let ones = rng.range_i32(1, 9);
            let s = tens * 10 + ones;
            (
                s,
                vec![
                    format!("Petunjuk 1: Angka puluhanku adalah {tens}"),
                    format!("Petunjuk 2: Angka satuanku adalah {ones}"),
                ],
                format!("Gabungkan {tens} puluhan ({}) dan {ones} satuan!", tens * 10),
            )
        }
        Grade::Grade3 => {
            let a = rng.range_i32(4, 11);
            let b = rng.range_i32(3, 9);
            let c = rng.range_i32(5, 25);
            let s = (a * b) + c;
            let parity = if s % 2 == 0 { "genap" } else { "ganjil" };
            (
                s,
                vec![
                    format!("Petunjuk 1: Kalikan {a} × {b}, lalu tambah {c}"),
                    format!("Petunjuk 2: Aku bilangan {parity} di antara {} dan {}", s - 5, s + 5),
                ],
                format!("Hitung {a} × {b} = {}, kemudian tambah {c}!", a * b),
            )
        }
    };

    let choices = build_distinct_choices(secret, choice_count, 1, scaf.max_number, rng);
    let digits_count = secret.to_string().len();

    MathQuestion {
        minigame_id: MiniGameId::VaultDecoder,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Buka Brankas Rahasia! {}", clues.join(" · ")),
        tts_text: format!("Pecahkan kode brankas! {}", clues.join(". ")),
        hint_text: hint,
        correct_answer: secret,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::VaultDecoder {
            clues,
            secret_code: secret,
            digits_count,
        },
    }
}

// ============================================================================
// DISTRICT 3: TELUK GEOMETRI & UKURAN (4 MINI-GAMES)
// ============================================================================

struct ShapeDef {
    id: i32,
    slug: &'static str,
    label: &'static str,
    is_3d: bool,
    sides_or_faces: i32,
    color_hex: &'static str,
    clue: &'static str,
}

const SHAPES_2D: &[ShapeDef] = &[
    ShapeDef { id: 1, slug: "lingkaran", label: "Lingkaran", is_3d: false, sides_or_faces: 0, color_hex: "#F472B6", clue: "Bentuk bulat mulus tanpa sudut, seperti donat Si 0!" },
    ShapeDef { id: 2, slug: "segitiga", label: "Segitiga", is_3d: false, sides_or_faces: 3, color_hex: "#FBBF24", clue: "Memiliki tepat 3 sisi lurus dan 3 sudut." },
    ShapeDef { id: 3, slug: "persegi", label: "Persegi", is_3d: false, sides_or_faces: 4, color_hex: "#4ADE80", clue: "Memiliki 4 sisi yang semua panjangnya sama!" },
    ShapeDef { id: 4, slug: "persegi_panjang", label: "Persegi Panjang", is_3d: false, sides_or_faces: 4, color_hex: "#38BDF8", clue: "Memiliki 4 sisi, dua panjang dan dua lebih pendek." },
];

const SHAPES_3D: &[ShapeDef] = &[
    ShapeDef { id: 5, slug: "kubus", label: "Kubus", is_3d: true, sides_or_faces: 6, color_hex: "#FB923C", clue: "Bangun ruang seperti dadu dengan 6 sisi persegi sama besar." },
    ShapeDef { id: 6, slug: "balok", label: "Balok", is_3d: true, sides_or_faces: 6, color_hex: "#A78BFA", clue: "Bangun ruang seperti kotak pensil dengan 6 sisi persegi panjang." },
    ShapeDef { id: 7, slug: "bola", label: "Bola", is_3d: true, sides_or_faces: 1, color_hex: "#38BDF8", clue: "Bangun ruang bulat penuh yang bisa menggelinding ke segala arah." },
    ShapeDef { id: 8, slug: "tabung", label: "Tabung", is_3d: true, sides_or_faces: 3, color_hex: "#4ADE80", clue: "Bangun ruang seperti kaleng dengan alas dan tutup lingkaran." },
    ShapeDef { id: 9, slug: "kerucut", label: "Kerucut", is_3d: true, sides_or_faces: 2, color_hex: "#F472B6", clue: "Bangun ruang seperti topi ulang tahun dengan 1 puncak lancip." },
    ShapeDef { id: 10, slug: "limas", label: "Limas Segiempat", is_3d: true, sides_or_faces: 5, color_hex: "#FDE047", clue: "Bangun ruang seperti piramida dengan alas segiempat (total 5 sisi)." },
];

fn generate_shape_submarine(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let mut pool: Vec<&ShapeDef> = match grade {
        Grade::Grade1 => SHAPES_2D.iter().collect(),
        Grade::Grade2 => {
            let mut p: Vec<&ShapeDef> = SHAPES_3D[..4].iter().collect();
            p.push(&SHAPES_2D[1]);
            p.push(&SHAPES_2D[2]);
            p
        }
        Grade::Grade3 => SHAPES_3D.iter().collect(),
    };

    rng.shuffle(&mut pool);
    let count = choice_count.min(pool.len());
    let selected = &pool[..count];
    let target = selected[(rng.next_u64() as usize) % selected.len()];

    let mut options: Vec<ShapeGateOption> = selected
        .iter()
        .map(|s| ShapeGateOption {
            answer_id: s.id,
            shape_slug: s.slug.to_string(),
            label: s.label.to_string(),
            is_3d: s.is_3d,
            sides_or_faces: s.sides_or_faces,
            color_hex: s.color_hex.to_string(),
        })
        .collect();
    rng.shuffle(&mut options);
    let choices: Vec<i32> = options.iter().map(|o| o.answer_id).collect();

    let (prompt_text, tts_text, hint_text) = match grade {
        Grade::Grade1 => (
            format!("Kemudikan kapal selam menuju gerbang {}!", target.label),
            format!("Ayo kemudikan kapal selam melewati gerbang berbentuk {}!", target.label),
            format!("Petunjuk Si 0: {}", target.clue),
        ),
        Grade::Grade2 => (
            format!("Temukan gerbang bangun {} di Akuarium Geometri!", target.label),
            format!("Pilih gerbang bangun {} untuk melanjutkan penyelaman!", target.label),
            format!("Ingat ciri {}: {}", target.label, target.clue),
        ),
        Grade::Grade3 => (
            format!("Bangun ruang manakah yang sesuai ciri ini? {}", target.clue),
            format!("Tebak bangun ruang dari ciri ini: {}", target.clue),
            format!("Perhatikan jumlah sisinya ({} sisi) — jawabannya {}!", target.sides_or_faces, target.label),
        ),
    };

    MathQuestion {
        minigame_id: MiniGameId::ShapeSubmarine,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text,
        tts_text,
        hint_text,
        correct_answer: target.id,
        choices,
        allow_direct_input: false,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::ShapeSubmarine {
            target_shape_slug: target.slug.to_string(),
            target_label: target.label.to_string(),
            clue_text: target.clue.to_string(),
            options,
        },
    }
}

fn generate_math_launch(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (expr, answer, hint) = match grade {
        Grade::Grade1 => {
            let cap = if difficulty == DifficultyTier::Gentle { 12 } else { 20 };
            let a = rng.range_i32(2, cap - 2);
            let b = rng.range_i32(1, cap - a);
            (format!("{a} + {b}"), a + b, format!("Arahkan meriam ke hasil {a} + {b}!"))
        }
        Grade::Grade2 => {
            if rng.next_bool() {
                let a = rng.range_i32(2, 5);
                let b = rng.range_i32(2, 8);
                (format!("{a} × {b}"), a * b, format!("Hitung {a} kelompok berisi {b}!"))
            } else {
                let a = rng.range_i32(25, 85);
                let b = rng.range_i32(5, 20);
                (format!("{a} - {b}"), a - b, format!("Kurangkan {a} - {b} lalu tembak targetnya!"))
            }
        }
        Grade::Grade3 => {
            if rng.next_bool() {
                // Perimeter of a wooden fort rectangle: 2 * (p + l)
                let p = rng.range_i32(5, 18);
                let l = rng.range_i32(3, 12);
                let perim = 2 * (p + l);
                (format!("Keliling {p} × {l}"), perim, format!("Keliling persegi panjang = 2 × ({p} + {l}) = 2 × {}!", p + l))
            } else {
                let a = rng.range_i32(6, 12);
                let b = rng.range_i32(4, 12);
                (format!("{a} × {b}"), a * b, format!("Tembak hasil perkalian {a} × {b}!"))
            }
        }
    };

    let targets = build_distinct_choices(answer, choice_count, 1, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::MathLaunch,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Meriam Konfeti! Tembak target jawaban untuk: {expr}"),
        tts_text: format!("Arahkan meriam konfeti ke target jawaban untuk {}!", speak_expr(&expr)),
        hint_text: hint,
        correct_answer: answer,
        choices: targets.clone(),
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::MathLaunch {
            expression: expr,
            fort_color_hex: "#38BDF8".to_string(),
            target_numbers: targets,
        },
    }
}

fn generate_clock_tower(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let hour = rng.range_i32(1, 12);
    let minute = match grade {
        Grade::Grade1 => 0,
        Grade::Grade2 => if rng.next_bool() { 30 } else { 0 },
        Grade::Grade3 => {
            let mins = if difficulty == DifficultyTier::Gentle {
                &[0, 15, 30, 45][..]
            } else {
                &[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][..]
            };
            mins[(rng.next_u64() as usize) % mins.len()]
        }
    };

    let answer_id = hour * 100 + minute;
    let formatted_time = format!("{hour:02}:{minute:02}");

    let mut candidate_ids = vec![answer_id];
    let mut guard = 0;
    while candidate_ids.len() < choice_count && guard < 40 {
        guard += 1;
        let dh = ((hour - 1 + rng.range_i32(0, 11)) % 12) + 1;
        let dm = match grade {
            Grade::Grade1 => 0,
            Grade::Grade2 => if rng.next_bool() { 30 } else { 0 },
            Grade::Grade3 => [0, 15, 30, 45, 10, 20, 40, 50][(rng.next_u64() as usize) % 8],
        };
        let cid = dh * 100 + dm;
        if !candidate_ids.contains(&cid) {
            candidate_ids.push(cid);
        }
    }
    rng.shuffle(&mut candidate_ids);

    let options: Vec<ChoiceLabelOption> = candidate_ids
        .iter()
        .map(|&cid| ChoiceLabelOption {
            answer_id: cid,
            label: format!("{:02}:{:02}", cid / 100, cid % 100),
            color_hex: Some("#FDE68A".to_string()),
        })
        .collect();

    let hint_text = if minute == 0 {
        format!("Jarum pendek menunjuk angka {hour} dan jarum panjang di angka 12 — pukul {hour:02}:00!")
    } else if minute == 30 {
        format!("Jarum panjang menunjuk angka 6 artinya lewat 30 menit dari pukul {hour}!")
    } else {
        format!("Tiap angka pada jam bernilai 5 menit: angka {} berarti {minute:02} menit!", (minute / 5).max(1))
    };

    MathQuestion {
        minigame_id: MiniGameId::ClockTower,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: "Taman Jam Raksasa: Pukul berapakah yang ditunjukkan jarum jam?".to_string(),
        tts_text: "Perhatikan jarum pendek dan jarum panjang pada Jam Raksasa! Pukul berapakah sekarang?".to_string(),
        hint_text,
        correct_answer: answer_id,
        choices: candidate_ids,
        allow_direct_input: false,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::ClockTower {
            target_hour: hour,
            target_minute: minute,
            formatted_time,
            options,
        },
    }
}

fn generate_measurement_garden(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let plants = ["Bunga Matahari", "Pohon Cemara Mini", "Kaktus Kayu", "Pohon Apel"];
    let plant_name = plants[(rng.next_u64() as usize) % plants.len()].to_string();

    let (primary_h, secondary_h, unit_label, mode, answer, prompt, hint) = match grade {
        Grade::Grade1 => {
            let h = rng.range_i32(2, if difficulty == DifficultyTier::Gentle { 7 } else { 10 });
            (
                h,
                None,
                "balok",
                "count_blocks",
                h,
                format!("Berapa tinggi {plant_name} di penggaris balok satuan?"),
                format!("Hitung jumlah balok penggaris dari bawah sampai pucuk {plant_name}!"),
            )
        }
        Grade::Grade2 => {
            let h1 = rng.range_i32(25, 85);
            if rng.next_bool() {
                let h2 = rng.range_i32(10, h1 - 5);
                let diff = h1 - h2;
                (
                    h1,
                    Some(h2),
                    "cm",
                    "compare_diff",
                    diff,
                    format!("{plant_name} A tingginya {h1} cm, sedangkan B tingginya {h2} cm. Berapa cm selisihnya?"),
                    format!("Kurangkan tinggi tanaman yang lebih tinggi dengan yang lebih pendek: {h1} - {h2}."),
                )
            } else {
                (
                    h1,
                    None,
                    "cm",
                    "read_cm",
                    h1,
                    format!("Berapa sentimeter (cm) tinggi {plant_name} pada penggaris?"),
                    format!("Lihat garis sejajar ujung {plant_name} pada penggaris ({h1} cm)!"),
                )
            }
        }
        Grade::Grade3 => {
            let meters = rng.range_i32(1, if difficulty == DifficultyTier::Gentle { 4 } else { 8 });
            let extra_cm = [0, 20, 25, 50, 75][(rng.next_u64() as usize) % 5];
            let total_cm = meters * 100 + extra_cm;
            let label = if extra_cm == 0 {
                format!("{meters} m")
            } else {
                format!("{meters} m {extra_cm} cm")
            };
            (
                total_cm,
                None,
                "cm",
                "convert_m_to_cm",
                total_cm,
                format!("Tinggi {plant_name} adalah {label}. Berapa tingginya dalam sentimeter (cm)?"),
                format!("Ingat: 1 m = 100 cm! Jadi {meters} m = {} cm, lalu tambah {extra_cm} cm.", meters * 100),
            )
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 1, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::MeasurementGarden,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: prompt.clone(),
        tts_text: prompt,
        hint_text: hint,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::MeasurementGarden {
            plant_name,
            primary_height: primary_h,
            secondary_height: secondary_h,
            unit_label: unit_label.to_string(),
            mode: mode.to_string(),
        },
    }
}

// ============================================================================
// DISTRICT 4: PASAR DUNIA NYATA (4 MINI-GAMES)
// ============================================================================

const FLAVORS: &[(&str, &str)] = &[
    ("Stroberi", "#F472B6"),
    ("Vanila", "#FEF3C7"),
    ("Cokelat", "#B45309"),
    ("Melon", "#4ADE80"),
    ("Bluberi", "#38BDF8"),
    ("Mangga", "#FB923C"),
];

fn generate_ice_cream_shop(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let mut flavor_indices: Vec<usize> = (0..FLAVORS.len()).collect();
    rng.shuffle(&mut flavor_indices);

    let (order_mode, items, total_cost, customer_paid, answer, prompt, tts, hint) = match grade {
        Grade::Grade1 => {
            let max_scoop = if difficulty == DifficultyTier::Gentle { 5 } else { 9 };
            let p1 = rng.range_i32(2, max_scoop);
            let p2 = rng.range_i32(1, (20 - p1).min(max_scoop));
            let total = p1 + p2;
            let (f1, c1) = FLAVORS[flavor_indices[0]];
            let (f2, c2) = FLAVORS[flavor_indices[1]];
            let items = vec![
                IceCreamOrderItem { flavor: f1.to_string(), color_hex: c1.to_string(), price: p1 },
                IceCreamOrderItem { flavor: f2.to_string(), color_hex: c2.to_string(), price: p2 },
            ];
            (
                "total_price",
                items,
                total,
                total,
                total,
                format!("Es krim {f1} ({p1} 🪙) + {f2} ({p2} 🪙) = berapa total koinnya?"),
                format!("Pelanggan memesan es krim {f1} {p1} koin dan {f2} {p2} koin. Berapa total harganya?"),
                format!("Jumlahkan harga kedua skop es krim: {p1} + {p2}!"),
            )
        }
        Grade::Grade2 => {
            let make_change = difficulty != DifficultyTier::Gentle && rng.next_bool();
            let p1 = rng.range_i32(10, 30);
            let p2 = rng.range_i32(5, 25);
            let total = p1 + p2;
            let (f1, c1) = FLAVORS[flavor_indices[0]];
            let (f2, c2) = FLAVORS[flavor_indices[1]];
            let items = vec![
                IceCreamOrderItem { flavor: f1.to_string(), color_hex: c1.to_string(), price: p1 },
                IceCreamOrderItem { flavor: f2.to_string(), color_hex: c2.to_string(), price: p2 },
            ];
            if make_change {
                let paid = if total < 50 { 50 } else { 100 };
                let change = paid - total;
                (
                    "make_change",
                    items,
                    total,
                    paid,
                    change,
                    format!("Total es krim {f1} ({p1}) + {f2} ({p2}) = {total} 🪙. Dibayar {paid} 🪙, berapa kembaliannya?"),
                    format!("Total pesanan {total} koin, dibayar {paid} koin. Berapa kembaliannya?"),
                    format!("Kurangkan uang bayar dengan total harga: {paid} - {total}."),
                )
            } else {
                (
                    "total_price",
                    items,
                    total,
                    total,
                    total,
                    format!("Hitung total es krim {f1} ({p1} 🪙) + {f2} ({p2} 🪙)!"),
                    format!("Hitung total harga es krim {f1} {p1} koin ditambah {f2} {p2} koin."),
                    format!("Tambahkan puluhannya dulu lalu satuannya: {p1} + {p2}."),
                )
            }
        }
        Grade::Grade3 => {
            let p1 = rng.range_i32(25, 95);
            let p2 = rng.range_i32(20, 85);
            let p3 = rng.range_i32(15, 60);
            let total = p1 + p2 + p3;
            let (f1, c1) = FLAVORS[flavor_indices[0]];
            let (f2, c2) = FLAVORS[flavor_indices[1]];
            let (f3, c3) = FLAVORS[flavor_indices[2]];
            let items = vec![
                IceCreamOrderItem { flavor: f1.to_string(), color_hex: c1.to_string(), price: p1 },
                IceCreamOrderItem { flavor: f2.to_string(), color_hex: c2.to_string(), price: p2 },
                IceCreamOrderItem { flavor: f3.to_string(), color_hex: c3.to_string(), price: p3 },
            ];
            let paid = if total <= 200 { 200 } else if total <= 300 { 300 } else { 500 };
            let change = paid - total;
            (
                "make_change",
                items,
                total,
                paid,
                change,
                format!("Pesanan 3 skop ({p1} + {p2} + {p3} = {total} 🪙). Pelanggan bayar {paid} 🪙. Berapa kembaliannya?"),
                format!("Total 3 skop es krim {total} koin, pelanggan membayar {paid} koin. Berapa kembaliannya?"),
                format!("Hitung {paid} dikurangi {total} secara bertahap!"),
            )
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::IceCreamShop,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: prompt,
        tts_text: tts,
        hint_text: hint,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::IceCreamShop {
            order_mode: order_mode.to_string(),
            items,
            total_cost,
            customer_paid,
            customer_greeting: "Halo! Aku pesan es krim spesial ini!".to_string(),
        },
    }
}

fn generate_fraction_pizzeria(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let pool: &[(i32, i32, &str)] = match grade {
        Grade::Grade1 => &[(1, 1, "1 Utuh"), (1, 2, "1/2 (Setengah)")],
        Grade::Grade2 => &[(1, 2, "1/2"), (1, 3, "1/3"), (1, 4, "1/4"), (2, 4, "2/4")],
        Grade::Grade3 => &[
            (1, 2, "1/2"),
            (1, 4, "1/4"),
            (3, 4, "3/4"),
            (2, 3, "2/3"),
            (3, 6, "3/6"),
            (5, 8, "5/8"),
        ],
    };

    let mut idxs: Vec<usize> = (0..pool.len()).collect();
    rng.shuffle(&mut idxs);
    let count = choice_count.min(idxs.len());
    let picked = &idxs[..count];
    let target_idx = picked[(rng.next_u64() as usize) % picked.len()];
    let (num, den, frac_lbl) = pool[target_idx];
    let answer_id = num * 10 + den;

    let mut options: Vec<ChoiceLabelOption> = picked
        .iter()
        .map(|&i| {
            let (n, d, l) = pool[i];
            ChoiceLabelOption {
                answer_id: n * 10 + d,
                label: l.to_string(),
                color_hex: Some("#FB923C".to_string()),
            }
        })
        .collect();
    rng.shuffle(&mut options);
    let choices: Vec<i32> = options.iter().map(|o| o.answer_id).collect();

    MathQuestion {
        minigame_id: MiniGameId::FractionPizzeria,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Pizzeria Pecahan: Ada {num} potong pizza bertoping dari total {den} potong sama besar. Pecahan berapa itu?"),
        tts_text: format!("Pizza dipotong menjadi {den} bagian sama besar, dan {num} bagian diberi toping. Pecahan berapakah itu?"),
        hint_text: format!("Angka di atas (pembilang) adalah {num} potong bertoping, angka di bawah (penyebut) adalah {den} total potongan!"),
        correct_answer: answer_id,
        choices,
        allow_direct_input: false,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::FractionPizzeria {
            numerator: num,
            denominator: den,
            fraction_label: frac_lbl.to_string(),
            options,
        },
    }
}

fn generate_mini_graph_zoo(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let scale = match grade {
        Grade::Grade1 => 1,
        Grade::Grade2 => 2,
        Grade::Grade3 => 5,
    };

    let animals = [
        ("Singa", "#FB923C"),
        ("Gajah", "#38BDF8"),
        ("Jerapah", "#FACC15"),
        ("Panda", "#4ADE80"),
    ];
    let bar_count = if grade == Grade::Grade1 { 3 } else { 4 };
    let mut bars = Vec::with_capacity(bar_count);
    for (name, hex) in &animals[..bar_count] {
        let blocks = rng.range_i32(2, if difficulty == DifficultyTier::Gentle { 5 } else { 8 });
        bars.push(ZooBarEntry {
            animal: (*name).to_string(),
            color_hex: (*hex).to_string(),
            count: blocks * scale,
        });
    }

    let (answer, highlight, q_kind, prompt, hint) = match grade {
        Grade::Grade1 => {
            let pick = (rng.next_u64() as usize) % bars.len();
            let b = &bars[pick];
            (
                b.count,
                b.animal.clone(),
                "read_single",
                format!("Diagram Kebun Binatang: Ada berapa ekor {} pada diagram batang?", b.animal),
                format!("Hitung jumlah balok warna di belakang kandang {}!", b.animal),
            )
        }
        Grade::Grade2 => {
            let a = &bars[0];
            let b = &bars[1];
            let sum = a.count + b.count;
            (
                sum,
                a.animal.clone(),
                "sum_two",
                format!("Berapa jumlah {} ({}) dan {} ({}) bersama-sama?", a.animal, a.count, b.animal, b.count),
                format!("Jumlahkan kedua batang diagram: {} + {}!", a.count, b.count),
            )
        }
        Grade::Grade3 => {
            let total: i32 = bars.iter().map(|b| b.count).sum();
            (
                total,
                "Semua".to_string(),
                "total_all",
                format!("1 balok = {scale} hewan. Berapa TOTAL seluruh hewan pada diagram Kebun Binatang?"),
                format!("Tambahkan keempat batang: {}!", bars.iter().map(|b| b.count.to_string()).collect::<Vec<_>>().join(" + ")),
            )
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 1, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::MiniGraphZoo,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: prompt.clone(),
        tts_text: prompt,
        hint_text: hint,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::MiniGraphZoo {
            scale,
            bars,
            highlight_animal: highlight,
            question_kind: q_kind.to_string(),
        },
    }
}

fn generate_jump_pad_math(
    grade: Grade,
    difficulty: DifficultyTier,
    question_index: usize,
    rng: &mut DeterministicRng,
) -> MathQuestion {
    let scaf = grade.scaffolding();
    let choice_count = choice_count_for(grade, difficulty);

    let (expr, answer, hint) = match grade {
        Grade::Grade1 => {
            if rng.next_bool() {
                // Make-10 friend pair
                let a = rng.range_i32(1, 9);
                (format!("{a} + ? = 10"), 10 - a, format!("Pasangan angka {a} supaya jadi 10 adalah berapa?"))
            } else {
                let a = rng.range_i32(3, 12);
                let b = rng.range_i32(2, 8);
                (format!("{a} + {b} = ?"), a + b, format!("Lompat ke angka hasil {a} + {b}!"))
            }
        }
        Grade::Grade2 => {
            if rng.next_bool() {
                let d = rng.range_i32(6, if difficulty == DifficultyTier::Gentle { 20 } else { 40 });
                (format!("{d} + {d} = ?"), d * 2, format!("Dobel dari {d} artinya {d} + {d}!"))
            } else {
                let a = rng.range_i32(2, 5);
                let b = rng.range_i32(3, 9);
                (format!("{a} × {b} = ?"), a * b, format!("Hitung cepat {a} × {b}!"))
            }
        }
        Grade::Grade3 => {
            if rng.next_bool() {
                let a = rng.range_i32(4, 12);
                let b = rng.range_i32(4, 12);
                (format!("{a} × {b} = ?"), a * b, format!("Ingat tabel perkalian {a} × {b}!"))
            } else {
                let d = rng.range_i32(3, 9);
                let q = rng.range_i32(4, 12);
                (format!("{} ÷ {d} = ?", d * q), q, format!("Angka berapa dikali {d} sama dengan {}?", d * q))
            }
        }
    };

    let choices = build_distinct_choices(answer, choice_count, 0, scaf.max_number, rng);
    MathQuestion {
        minigame_id: MiniGameId::JumpPadMath,
        grade: grade.as_u8(),
        difficulty,
        question_index,
        total_questions: QUESTIONS_PER_SESSION,
        prompt_text: format!("Lompat Cepat! Pilih pegas jawaban: {expr}"),
        tts_text: format!("Ayo lompat ke pegas jawaban yang benar untuk {}!", speak_expr(&expr)),
        hint_text: hint,
        correct_answer: answer,
        choices,
        allow_direct_input: scaf.allow_direct_input,
        auto_tts: scaf.auto_tts,
        payload: VisualPayload::JumpPadMath {
            expression: expr,
            step_index: question_index,
            pad_colors: vec![
                "#FB923C".to_string(),
                "#F472B6".to_string(),
                "#38BDF8".to_string(),
                "#4ADE80".to_string(),
            ],
        },
    }
}

fn speak_expr(expr: &str) -> String {
    expr.replace('×', "dikali")
        .replace('÷', "dibagi")
        .replace('+', "ditambah")
        .replace('-', "dikurangi")
        .replace("= ?", "")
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
        assert!(!diff.record_wrong());
        assert!(diff.record_wrong());
        assert_eq!(diff.tier, DifficultyTier::Gentle);

        assert!(!diff.record_correct());
        assert!(!diff.record_correct());
        assert!(diff.record_correct());
        assert_eq!(diff.tier, DifficultyTier::Standard);
    }

    #[test]
    fn all_17_minigames_generate_valid_grade_scaled_questions_and_unique_choices() {
        let mut rng = DeterministicRng::new(202607);
        for game in ALL_MINIGAMES {
            for grade in [Grade::Grade1, Grade::Grade2, Grade::Grade3] {
                for tier in [
                    DifficultyTier::Gentle,
                    DifficultyTier::Standard,
                    DifficultyTier::Challenge,
                ] {
                    for i in 0..5 {
                        let q = generate_question(game, grade, tier, i, &mut rng);
                        assert_eq!(q.minigame_id, game);
                        assert_eq!(q.grade, grade.as_u8());
                        assert!(!q.prompt_text.is_empty());
                        assert!(!q.hint_text.is_empty());
                        assert!(q.choices.contains(&q.correct_answer), "{:?} missing correct answer", game);
                        let uniq: HashSet<i32> = q.choices.iter().copied().collect();
                        assert_eq!(uniq.len(), q.choices.len(), "{:?} has duplicate choices", game);
                    }
                }
            }
        }
    }

    #[test]
    fn clock_tower_and_fraction_pizzeria_encode_valid_options() {
        let mut rng = DeterministicRng::new(99);
        for grade in [Grade::Grade1, Grade::Grade2, Grade::Grade3] {
            let clk = generate_question(MiniGameId::ClockTower, grade, DifficultyTier::Standard, 0, &mut rng);
            if let VisualPayload::ClockTower { target_hour, target_minute, options, .. } = clk.payload {
                assert!((1..=12).contains(&target_hour));
                if grade == Grade::Grade1 {
                    assert_eq!(target_minute, 0);
                }
                assert!(options.iter().any(|o| o.answer_id == clk.correct_answer));
            } else {
                panic!("Expected ClockTower payload");
            }

            let piz = generate_question(MiniGameId::FractionPizzeria, grade, DifficultyTier::Standard, 0, &mut rng);
            if let VisualPayload::FractionPizzeria { numerator, denominator, options, .. } = piz.payload {
                assert!(numerator >= 1 && numerator <= denominator);
                assert!(options.iter().any(|o| o.answer_id == piz.correct_answer));
            } else {
                panic!("Expected FractionPizzeria payload");
            }
        }
    }

    #[test]
    fn fair_share_and_balance_scale_math_invariants_hold() {
        let mut rng = DeterministicRng::new(77);
        for grade in [Grade::Grade1, Grade::Grade2, Grade::Grade3] {
            let peng = generate_question(MiniGameId::FairSharePenguins, grade, DifficultyTier::Standard, 0, &mut rng);
            if let VisualPayload::FairSharePenguins { total_fish, penguin_count, fish_per_penguin } = peng.payload {
                assert_eq!(penguin_count * fish_per_penguin, total_fish);
                assert_eq!(fish_per_penguin, peng.correct_answer);
            } else {
                panic!("Expected FairSharePenguins payload");
            }

            let bal = generate_question(MiniGameId::BalanceScale, grade, DifficultyTier::Standard, 0, &mut rng);
            if let VisualPayload::BalanceScale { left_total, right_known_total, missing_weight, .. } = bal.payload {
                assert_eq!(left_total, right_known_total + missing_weight);
            } else {
                panic!("Expected BalanceScale payload");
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

        let wrong_ans = session.current_question.correct_answer + 99;
        let eval1 = session.submit_answer(wrong_ans, &mut rng);
        assert!(!eval1.is_correct);
        assert!(eval1.should_show_hint);
        assert_eq!(eval1.sfx_cue, "plop");

        let eval2 = session.submit_answer(wrong_ans, &mut rng);
        assert!(!eval2.is_correct);
        assert!(eval2.difficulty_lowered);
        assert_eq!(eval2.current_difficulty, DifficultyTier::Gentle);

        for step in 0..QUESTIONS_PER_SESSION {
            let right = session.current_question.correct_answer;
            let res = session.submit_answer(right, &mut rng);
            assert!(res.is_correct);
            assert_eq!(res.session_finished, step == QUESTIONS_PER_SESSION - 1);
        }

        assert!(session.finished);
        assert_eq!(session.questions_solved, 5);
        assert_eq!(session.correct_on_first_try, 4);
    }

    #[test]
    fn registry_contains_all_4_districts_and_17_implemented_minigames() {
        let districts = all_districts_metadata();
        assert_eq!(districts.len(), 4);
        let total_games: usize = districts.iter().map(|d| d.minigames.len()).sum();
        assert_eq!(total_games, 17);
        assert!(districts.iter().all(|d| d.minigames.iter().all(|m| m.implemented)));
    }
}
