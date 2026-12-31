/* tslint:disable */
/* eslint-disable */

/**
 * Primary WebAssembly facade instantiated once by the web frontend store.
 */
export class MathLandCore {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Claims a completed daily mission's coin reward.
     */
    claim_daily_mission(mission_id: string): string;
    /**
     * Claims a completed Main or Side Quest reward (coins + optional Lore Log).
     */
    claim_quest_reward(quest_id: string): string;
    /**
     * Marks the Prologue complete and unlocks Act I.
     */
    complete_prologue(): void;
    /**
     * Equips/toggles an owned Si 0 accessory, floating companion, or district decoration.
     */
    equip_shop_item(item_id: string): string;
    /**
     * Exports the full save state as JSON string.
     */
    export_save_json(): string;
    get_coins(): number;
    /**
     * Returns the active question JSON, or `{}` if no session is running.
     */
    get_current_question_json(): string;
    /**
     * Returns metadata for all 4 Districts and all 17 Mini-Games as JSON.
     */
    get_districts_json(): string;
    /**
     * Returns a full snapshot of currency, loadout, voucher codes, daily missions, badges, and preferences.
     */
    get_economy_snapshot_json(): string;
    get_grade(): number;
    /**
     * Returns the full 18-item MathMart shop catalog JSON with savings tiers.
     */
    get_mathmart_schema_json(): string;
    /**
     * Returns the full 4-District / 17-Mini-Game JSON specification.
     */
    get_minigames_schema_json(): string;
    /**
     * Returns the 10 Daily Mission templates & 10 Achievement Badges JSON.
     */
    get_missions_badges_schema_json(): string;
    /**
     * Returns the MathMart (Kios Si 0) 18-item catalog as JSON.
     */
    get_shop_catalog_json(): string;
    get_stars(): number;
    /**
     * Returns the dual-layer story script & 12 Lore Logs JSON (`story_script.json`).
     */
    get_story_script_json(): string;
    /**
     * Returns current StoryState (Act, 4 Crystals, 12 Lore Logs, Quests, Mode Arsiparis).
     */
    get_story_state_json(): string;
    /**
     * Imports and validates a JSON save string. Returns `true` on success.
     */
    import_save_json(json_str: string): boolean;
    /**
     * Seeds the deterministic RNG (pass `Date.now()` from JS).
     */
    init_seed(seed: number): void;
    /**
     * Executes the Act IV moral choice (`"repair_fountain"` costs 20 coins with anti-minus check;
     * `"save_for_goal"` preserves coins). Returns JSON `{ ok, dialogue_key, coins }`.
     */
    make_act4_moral_choice(choice_slug: string): string;
    constructor();
    /**
     * Validates and executes a MathMart purchase (strict anti-minus).
     */
    purchase_shop_item(item_id: string): string;
    /**
     * Records talking to a Hub NPC (`arsiparis`, `si1`, `penjaga_menara`, `si9`, `pedagang_pasar`).
     */
    record_npc_talk(npc_id: string): string;
    /**
     * Records a playful click on Si 0 (progresses `dm_interact_si0` daily mission).
     */
    record_si0_interaction(): void;
    /**
     * Requests the Si 0 scaffolding hint for the active Duel turn.
     */
    request_duel_hint(): string;
    /**
     * On-demand hint for Grade 3 (or anytime the player taps the Si 0 hint button).
     */
    request_hint(): string;
    /**
     * Toggles post-game Mode Arsiparis (harder pacing in duels).
     */
    set_archivist_mode(enabled: boolean): boolean;
    /**
     * Updates saved audio/TTS preferences.
     */
    set_audio_preferences(bgm_enabled: boolean, sfx_enabled: boolean, bgm_volume: number, sfx_volume: number, auto_tts_enabled: boolean): void;
    /**
     * Switches dialogue mode between `"short"` (Grades 1–3) and `"full"` (philosophical).
     */
    set_dialogue_mode(mode_slug: string): void;
    /**
     * Sets the active elementary grade (`1`, `2`, or `3`).
     */
    set_grade(grade: number): boolean;
    /**
     * Updates whether the island is currently in Night phase (used for Night Owl badge).
     */
    set_night_context(is_night: boolean): void;
    /**
     * Starts one of the 5 Turn-Based Math Duels (`si1_rival`, `shadow_scale`, `si9_council`,
     * `market_mirror`, `absolute_null`).
     */
    start_duel(duel_id: string): string;
    /**
     * Starts a new 5-question session for the given mini-game ID (e.g. `"bridge_crossing"`).
     */
    start_session(minigame_id: string): string;
    /**
     * Submits an answer for the current question, updating adaptive difficulty,
     * coins, stars, daily missions, and badges.
     */
    submit_answer(answer: number): string;
    /**
     * Submits an answer in the active Turn-Based Math Duel.
     */
    submit_duel_answer(answer: number): string;
    /**
     * Synchronizes daily missions to the current local calendar date (`YYYY-MM-DD`).
     */
    sync_daily_date(date_iso: string): boolean;
    /**
     * Triggers the 3-streak `Ledakan Kristal` special move in the active Duel.
     */
    trigger_duel_crystal_burst(): string;
    /**
     * Collects a glowing Lore Log shard (`lore_01`..`lore_12`). Returns `true` if newly unlocked.
     */
    unlock_lore_log(lore_id: string): boolean;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_mathlandcore_free: (a: number, b: number) => void;
    readonly mathlandcore_claim_daily_mission: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_claim_quest_reward: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_complete_prologue: (a: number) => void;
    readonly mathlandcore_equip_shop_item: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_export_save_json: (a: number) => [number, number];
    readonly mathlandcore_get_coins: (a: number) => number;
    readonly mathlandcore_get_current_question_json: (a: number) => [number, number];
    readonly mathlandcore_get_districts_json: (a: number) => [number, number];
    readonly mathlandcore_get_economy_snapshot_json: (a: number) => [number, number];
    readonly mathlandcore_get_grade: (a: number) => number;
    readonly mathlandcore_get_mathmart_schema_json: (a: number) => [number, number];
    readonly mathlandcore_get_minigames_schema_json: (a: number) => [number, number];
    readonly mathlandcore_get_missions_badges_schema_json: (a: number) => [number, number];
    readonly mathlandcore_get_shop_catalog_json: (a: number) => [number, number];
    readonly mathlandcore_get_stars: (a: number) => number;
    readonly mathlandcore_get_story_script_json: (a: number) => [number, number];
    readonly mathlandcore_get_story_state_json: (a: number) => [number, number];
    readonly mathlandcore_import_save_json: (a: number, b: number, c: number) => number;
    readonly mathlandcore_init_seed: (a: number, b: number) => void;
    readonly mathlandcore_make_act4_moral_choice: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_new: () => number;
    readonly mathlandcore_purchase_shop_item: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_record_npc_talk: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_record_si0_interaction: (a: number) => void;
    readonly mathlandcore_request_duel_hint: (a: number) => [number, number];
    readonly mathlandcore_request_hint: (a: number) => [number, number];
    readonly mathlandcore_set_archivist_mode: (a: number, b: number) => number;
    readonly mathlandcore_set_audio_preferences: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly mathlandcore_set_dialogue_mode: (a: number, b: number, c: number) => void;
    readonly mathlandcore_set_grade: (a: number, b: number) => number;
    readonly mathlandcore_set_night_context: (a: number, b: number) => void;
    readonly mathlandcore_start_duel: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_start_session: (a: number, b: number, c: number) => [number, number];
    readonly mathlandcore_submit_answer: (a: number, b: number) => [number, number];
    readonly mathlandcore_submit_duel_answer: (a: number, b: number) => [number, number];
    readonly mathlandcore_sync_daily_date: (a: number, b: number, c: number) => number;
    readonly mathlandcore_trigger_duel_crystal_burst: (a: number) => [number, number];
    readonly mathlandcore_unlock_lore_log: (a: number, b: number, c: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
