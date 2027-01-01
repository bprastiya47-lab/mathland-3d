export type TimePhase = 'morning' | 'day' | 'golden_hour' | 'night';

export type ActiveScreen = 'title' | 'hub' | 'minigame' | 'duel';

export type ActiveModal =
  | null
  | 'mathmart'
  | 'chronicle'
  | 'quests'
  | 'settings'
  | 'room'
  | 'album'
  | 'parent';

export type DistrictSlug =
  | 'desa_angka'
  | 'menara_logika'
  | 'teluk_geometri'
  | 'pasar_dunia_nyata';

export interface EquippedLoadout {
  si0_accessory: string | null;
  floating_companion: string | null;
  placed_decorations: string[];
}

export interface VoucherRecord {
  item_id: string;
  item_name: string;
  code: string;
  issued_date: string;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  reward_coins: number;
  claimed: boolean;
}

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  bonus_coins: number;
  unlocked: boolean;
}

export interface PlayerPreferences {
  bgm_enabled: boolean;
  sfx_enabled: boolean;
  bgm_volume: number;
  sfx_volume: number;
  auto_tts_enabled: boolean;
}

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  quest_type: 'main' | 'side';
  status: 'locked' | 'active' | 'completed';
  progress: number;
  target: number;
  reward_coins: number;
  reward_claimed: boolean;
  lore_log_id?: string | null;
}

export type QualityMode = 'high' | 'low';

export interface StoryState {
  current_act: string;
  prologue_seen: boolean;
  crystals_unlocked: boolean[];
  lore_logs_unlocked: string[];
  dialogue_mode: 'short' | 'full';
  act4_moral_choice: string;
  defeated_duels: string[];
  archivist_mode_unlocked: boolean;
  archivist_mode_enabled: boolean;
  alternate_ending_unlocked: boolean;
  quests: QuestItem[];
}

export interface EconomySnapshot {
  selected_grade: number;
  total_stars: number;
  coins: number;
  peak_coins_saved: number;
  best_stars_by_game: Record<string, number>;
  owned_items: string[];
  voucher_inventory: Record<string, number>;
  voucher_codes: VoucherRecord[];
  loadout: EquippedLoadout;
  daily_date: string;
  daily_missions: DailyMission[];
  badges: BadgeInfo[];
  preferences: PlayerPreferences;
  story: StoryState;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category:
    | 'si0_accessory'
    | 'district_decoration'
    | 'floating_companion'
    | 'parent_teacher_voucher';
  price_coins: number;
  savings_tier: string;
  is_consumable: boolean;
  district_slug?: string | null;
}

export interface MathQuestion {
  minigame_id: string;
  district_slug: DistrictSlug;
  grade: number;
  question_index: number;
  total_questions: number;
  prompt_text: string;
  tts_text: string;
  hint_text: string;
  auto_tts: boolean;
  allow_direct_input: boolean;
  choices: number[];
  correct_answer: number;
  payload: Record<string, unknown>;
}

export interface AnswerEvaluation {
  is_correct: boolean;
  attempts_on_question: number;
  current_streak: number;
  difficulty_lowered: boolean;
  should_show_hint: boolean;
  hint_text: string | null;
  mascot_message: string;
  sfx_cue: string;
  session_finished: boolean;
}

export interface SessionRewardReport {
  minigame_id: string;
  stars_earned: number;
  answer_coins_earned: number;
  streak_bonus_coins: number;
  bonus_coins_awarded: number;
  total_session_coins: number;
  total_stars: number;
  total_coins: number;
  newly_unlocked_badges: string[];
}

export interface SubmitAnswerResponse {
  ok: boolean;
  error: string | null;
  evaluation: AnswerEvaluation | null;
  coins_earned_this_answer: number;
  streak_bonus_this_answer: number;
  next_question: MathQuestion | null;
  session_reward: SessionRewardReport | null;
  total_stars: number;
  total_coins: number;
}

export interface DuelState {
  duel_id: string;
  opponent_name: string;
  opponent_title: string;
  accent_color_hex: string;
  harmony_percent: number;
  current_phase: number;
  total_phases: number;
  streak: number;
  crystal_burst_ready: boolean;
  current_question: MathQuestion;
}

export interface DuelOutcome {
  is_correct: boolean;
  harmony_percent: number;
  current_phase: number;
  total_phases: number;
  streak: number;
  crystal_burst_ready: boolean;
  feedback_message: string;
  hint_text: string | null;
  sfx_cue: string;
  victory: boolean;
  victory_coins: number;
  unlocked_crystal_index: number | null;
  post_duel_dialogue_key: string | null;
  next_question: MathQuestion | null;
}

export interface MiniGameMeta {
  id: string;
  name: string;
  short_tagline?: string;
  description?: string;
  district_slug?: DistrictSlug;
  district_id?: DistrictSlug;
  title?: string;
  indonesian_subtitle?: string;
  core_mechanic?: string;
}

export interface DistrictMeta {
  id: DistrictSlug;
  slug?: DistrictSlug;
  name: string;
  theme_focus?: string;
  primary_hex?: string;
  secondary_hex?: string;
  palette?: {
    primary_hex?: string;
    secondary_hex?: string;
    accent_hex?: string;
  };
  minigames: MiniGameMeta[];
}

export interface DialogueLine {
  speaker: string;
  short_text: string;
  full_text: string;
}

export interface LoreLogEntry {
  id: string;
  number: number;
  title: string;
  source: string;
  unlock_hint: string;
  archive_text: string;
}

export interface StoryScript {
  dialogues: Record<string, DialogueLine[]>;
  lore_logs: LoreLogEntry[];
}

export type NpcId = 'arsiparis' | 'si1' | 'penjaga_menara' | 'si9' | 'pedagang_pasar';

export interface ActiveDialogueRequest {
  key: string;
  npcId?: NpcId;
  offerDuelId?: string;
  offerAct4Moral?: boolean;
  customLines?: DialogueLine[];
  showBranches?: boolean;
}

