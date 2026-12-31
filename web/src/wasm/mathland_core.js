/* @ts-self-types="./mathland_core.d.ts" */

/**
 * Primary WebAssembly facade instantiated once by the web frontend store.
 */
export class MathLandCore {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        MathLandCoreFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_mathlandcore_free(ptr, 0);
    }
    /**
     * Claims a completed daily mission's coin reward.
     * @param {string} mission_id
     * @returns {string}
     */
    claim_daily_mission(mission_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(mission_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_claim_daily_mission(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Claims a completed Main or Side Quest reward (coins + optional Lore Log).
     * @param {string} quest_id
     * @returns {string}
     */
    claim_quest_reward(quest_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(quest_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_claim_quest_reward(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Marks the Prologue complete and unlocks Act I.
     */
    complete_prologue() {
        wasm.mathlandcore_complete_prologue(this.__wbg_ptr);
    }
    /**
     * Equips/toggles an owned Si 0 accessory, floating companion, or district decoration.
     * @param {string} item_id
     * @returns {string}
     */
    equip_shop_item(item_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(item_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_equip_shop_item(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Exports the full save state as JSON string.
     * @returns {string}
     */
    export_save_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_export_save_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get_coins() {
        const ret = wasm.mathlandcore_get_coins(this.__wbg_ptr);
        return ret;
    }
    /**
     * Returns the active question JSON, or `{}` if no session is running.
     * @returns {string}
     */
    get_current_question_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_current_question_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns metadata for all 4 Districts and all 17 Mini-Games as JSON.
     * @returns {string}
     */
    get_districts_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_districts_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns a full snapshot of currency, loadout, voucher codes, daily missions, badges, and preferences.
     * @returns {string}
     */
    get_economy_snapshot_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_economy_snapshot_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get_grade() {
        const ret = wasm.mathlandcore_get_grade(this.__wbg_ptr);
        return ret;
    }
    /**
     * Returns the full 18-item MathMart shop catalog JSON with savings tiers.
     * @returns {string}
     */
    get_mathmart_schema_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_mathmart_schema_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns the full 4-District / 17-Mini-Game JSON specification.
     * @returns {string}
     */
    get_minigames_schema_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_minigames_schema_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns the 10 Daily Mission templates & 10 Achievement Badges JSON.
     * @returns {string}
     */
    get_missions_badges_schema_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_missions_badges_schema_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns the MathMart (Kios Si 0) 18-item catalog as JSON.
     * @returns {string}
     */
    get_shop_catalog_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_shop_catalog_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get_stars() {
        const ret = wasm.mathlandcore_get_stars(this.__wbg_ptr);
        return ret;
    }
    /**
     * Returns the dual-layer story script & 12 Lore Logs JSON (`story_script.json`).
     * @returns {string}
     */
    get_story_script_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_story_script_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Returns current StoryState (Act, 4 Crystals, 12 Lore Logs, Quests, Mode Arsiparis).
     * @returns {string}
     */
    get_story_state_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_get_story_state_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Imports and validates a JSON save string. Returns `true` on success.
     * @param {string} json_str
     * @returns {boolean}
     */
    import_save_json(json_str) {
        const ptr0 = passStringToWasm0(json_str, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.mathlandcore_import_save_json(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * Seeds the deterministic RNG (pass `Date.now()` from JS).
     * @param {number} seed
     */
    init_seed(seed) {
        wasm.mathlandcore_init_seed(this.__wbg_ptr, seed);
    }
    /**
     * Executes the Act IV moral choice (`"repair_fountain"` costs 20 coins with anti-minus check;
     * `"save_for_goal"` preserves coins). Returns JSON `{ ok, dialogue_key, coins }`.
     * @param {string} choice_slug
     * @returns {string}
     */
    make_act4_moral_choice(choice_slug) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(choice_slug, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_make_act4_moral_choice(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    constructor() {
        const ret = wasm.mathlandcore_new();
        this.__wbg_ptr = ret;
        MathLandCoreFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Validates and executes a MathMart purchase (strict anti-minus).
     * @param {string} item_id
     * @returns {string}
     */
    purchase_shop_item(item_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(item_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_purchase_shop_item(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Records talking to a Hub NPC (`arsiparis`, `si1`, `penjaga_menara`, `si9`, `pedagang_pasar`).
     * @param {string} npc_id
     * @returns {string}
     */
    record_npc_talk(npc_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(npc_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_record_npc_talk(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Records a playful click on Si 0 (progresses `dm_interact_si0` daily mission).
     */
    record_si0_interaction() {
        wasm.mathlandcore_record_si0_interaction(this.__wbg_ptr);
    }
    /**
     * Requests the Si 0 scaffolding hint for the active Duel turn.
     * @returns {string}
     */
    request_duel_hint() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_request_duel_hint(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * On-demand hint for Grade 3 (or anytime the player taps the Si 0 hint button).
     * @returns {string}
     */
    request_hint() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_request_hint(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Toggles post-game Mode Arsiparis (harder pacing in duels).
     * @param {boolean} enabled
     * @returns {boolean}
     */
    set_archivist_mode(enabled) {
        const ret = wasm.mathlandcore_set_archivist_mode(this.__wbg_ptr, enabled);
        return ret !== 0;
    }
    /**
     * Updates saved audio/TTS preferences.
     * @param {boolean} bgm_enabled
     * @param {boolean} sfx_enabled
     * @param {number} bgm_volume
     * @param {number} sfx_volume
     * @param {boolean} auto_tts_enabled
     */
    set_audio_preferences(bgm_enabled, sfx_enabled, bgm_volume, sfx_volume, auto_tts_enabled) {
        wasm.mathlandcore_set_audio_preferences(this.__wbg_ptr, bgm_enabled, sfx_enabled, bgm_volume, sfx_volume, auto_tts_enabled);
    }
    /**
     * Switches dialogue mode between `"short"` (Grades 1–3) and `"full"` (philosophical).
     * @param {string} mode_slug
     */
    set_dialogue_mode(mode_slug) {
        const ptr0 = passStringToWasm0(mode_slug, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.mathlandcore_set_dialogue_mode(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Sets the active elementary grade (`1`, `2`, or `3`).
     * @param {number} grade
     * @returns {boolean}
     */
    set_grade(grade) {
        const ret = wasm.mathlandcore_set_grade(this.__wbg_ptr, grade);
        return ret !== 0;
    }
    /**
     * Updates whether the island is currently in Night phase (used for Night Owl badge).
     * @param {boolean} is_night
     */
    set_night_context(is_night) {
        wasm.mathlandcore_set_night_context(this.__wbg_ptr, is_night);
    }
    /**
     * Starts one of the 5 Turn-Based Math Duels (`si1_rival`, `shadow_scale`, `si9_council`,
     * `market_mirror`, `absolute_null`).
     * @param {string} duel_id
     * @returns {string}
     */
    start_duel(duel_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(duel_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_start_duel(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Starts a new 5-question session for the given mini-game ID (e.g. `"bridge_crossing"`).
     * @param {string} minigame_id
     * @returns {string}
     */
    start_session(minigame_id) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(minigame_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.mathlandcore_start_session(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Submits an answer for the current question, updating adaptive difficulty,
     * coins, stars, daily missions, and badges.
     * @param {number} answer
     * @returns {string}
     */
    submit_answer(answer) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_submit_answer(this.__wbg_ptr, answer);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Submits an answer in the active Turn-Based Math Duel.
     * @param {number} answer
     * @returns {string}
     */
    submit_duel_answer(answer) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_submit_duel_answer(this.__wbg_ptr, answer);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Synchronizes daily missions to the current local calendar date (`YYYY-MM-DD`).
     * @param {string} date_iso
     * @returns {boolean}
     */
    sync_daily_date(date_iso) {
        const ptr0 = passStringToWasm0(date_iso, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.mathlandcore_sync_daily_date(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * Triggers the 3-streak `Ledakan Kristal` special move in the active Duel.
     * @returns {string}
     */
    trigger_duel_crystal_burst() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.mathlandcore_trigger_duel_crystal_burst(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Collects a glowing Lore Log shard (`lore_01`..`lore_12`). Returns `true` if newly unlocked.
     * @param {string} lore_id
     * @returns {boolean}
     */
    unlock_lore_log(lore_id) {
        const ptr0 = passStringToWasm0(lore_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.mathlandcore_unlock_lore_log(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
}
if (Symbol.dispose) MathLandCore.prototype[Symbol.dispose] = MathLandCore.prototype.free;
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_5fdf39e2e70b75b3: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./mathland_core_bg.js": import0,
    };
}

const MathLandCoreFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_mathlandcore_free(ptr, 1));

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    if (len <= 12) {
        const mem = getUint8ArrayMemory0();
        const end = ptr + len;
        let str = '';
        let i = ptr;
        for (; i + 4 <= end; i += 4) {
            const a = mem[i], b = mem[i + 1], c = mem[i + 2], d = mem[i + 3];
            if ((a | b | c | d) > 0x7F) break;
            str += String.fromCharCode(a, b, c, d);
        }
        for (; i < end; i++) {
            if (mem[i] > 0x7F) break;
            str += String.fromCharCode(mem[i]);
        }
        if (i === end) return str;
    }
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('mathland_core_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
