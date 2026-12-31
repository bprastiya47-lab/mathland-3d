import { create } from 'zustand';
import initWasm, { MathLandCore } from '../wasm/mathland_core';
import { audioEngine } from '../systems/audio';
import { detectRealTimePhase, PHASE_ORDER } from '../systems/dayNight';
import type {
  ActiveDialogueRequest,
  ActiveModal,
  ActiveScreen,
  DistrictMeta,
  DistrictSlug,
  DuelOutcome,
  DuelState,
  EconomySnapshot,
  MathQuestion,
  SessionRewardReport,
  ShopItem,
  StoryScript,
  SubmitAnswerResponse,
  TimePhase,
} from '../types/game';

const SAVE_STORAGE_KEY = 'mathland_3d_save_v1';

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
  icon: 'coin' | 'crystal' | 'star';
}

interface GameStore {
  ready: boolean;
  core: MathLandCore | null;
  screen: ActiveScreen;
  activeModal: ActiveModal;
  activeDialogue: ActiveDialogueRequest | null;
  toast: string | null;
  popups: FloatingPopup[];

  // Atmosphere & Audio
  timePhase: TimePhase;
  demoTimeMode: boolean;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  hubCameraMode: 'follow' | 'overview';

  // Core data from Rust WASM
  snapshot: EconomySnapshot | null;
  shopCatalog: ShopItem[];
  districts: DistrictMeta[];
  storyScript: StoryScript | null;

  // Mini-game session state
  activeMiniGameId: string | null;
  activeDistrictSlug: DistrictSlug;
  currentQuestion: MathQuestion | null;
  solvedCount: number;
  si0Message: string;
  lastAnswerStatus: 'idle' | 'correct' | 'wrong';
  sessionReward: SessionRewardReport | null;

  // Duel state
  activeDuel: DuelState | null;
  duelFeedback: string;
  duelVictory: boolean;
  duelAltEndingReady: boolean;

  // Actions
  boot: () => Promise<void>;
  saveToStorage: () => void;
  refreshSnapshot: () => void;
  setScreen: (screen: ActiveScreen) => void;
  openModal: (modal: ActiveModal) => void;
  showToast: (msg: string) => void;
  pushPopup: (text: string, color: string, icon?: 'coin' | 'crystal' | 'star') => void;

  // Settings & Atmosphere
  cycleTimePhase: () => void;
  toggleBgm: () => void;
  toggleSfx: () => void;
  toggleHubCamera: () => void;
  selectGrade: (grade: 1 | 2 | 3) => void;
  recordSi0Click: () => void;

  // Mini-games
  startMiniGame: (minigameId: string, districtSlug: DistrictSlug) => void;
  submitMiniGameAnswer: (answer: number) => SubmitAnswerResponse | null;
  requestMiniGameHint: () => string;
  clearSessionReward: () => void;

  // Shop & Daily Missions
  purchaseShopItem: (itemId: string) => { ok: boolean; message: string };
  equipShopItem: (itemId: string) => { ok: boolean; message: string };
  claimDailyMission: (missionId: string) => { ok: boolean; message: string };

  // Story, Quests, Lore Logs & Duels
  playDialogue: (req: ActiveDialogueRequest) => void;
  closeDialogue: () => void;
  setDialogueMode: (mode: 'short' | 'full') => void;
  setArchivistMode: (enabled: boolean) => void;
  completePrologue: () => void;
  recordNpcTalk: (npcId: string) => void;
  unlockLoreLog: (loreId: string) => boolean;
  makeAct4MoralChoice: (choice: 'repair_fountain' | 'save_for_goal') => {
    ok: boolean;
    dialogueKey?: string;
    message?: string;
  };
  claimQuestReward: (questId: string) => { ok: boolean; coins?: number };
  launchDuel: (duelId: string) => void;
  submitDuelAnswer: (answer: number) => DuelOutcome | null;
  triggerDuelBurst: () => DuelOutcome | null;
  requestDuelHint: () => string;
}

let popupSeq = 1;
let toastTimer: number | null = null;

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ready: false,
  core: null,
  screen: 'title',
  activeModal: null,
  activeDialogue: null,
  toast: null,
  popups: [],

  timePhase: detectRealTimePhase(),
  demoTimeMode: false,
  bgmEnabled: true,
  sfxEnabled: true,
  hubCameraMode: 'follow',

  snapshot: null,
  shopCatalog: [],
  districts: [],
  storyScript: null,

  activeMiniGameId: null,
  activeDistrictSlug: 'desa_angka',
  currentQuestion: null,
  solvedCount: 0,
  si0Message: '',
  lastAnswerStatus: 'idle',
  sessionReward: null,

  activeDuel: null,
  duelFeedback: '',
  duelVictory: false,
  duelAltEndingReady: false,

  boot: async () => {
    if (get().ready) return;
    await initWasm();
    const core = new MathLandCore();
    core.init_seed(Date.now());

    // Restore persisted save from localStorage
    try {
      const saved = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (saved) {
        core.import_save_json(saved);
      }
    } catch {
      // Ignore private-browsing storage errors
    }

    const phase = detectRealTimePhase();
    core.set_night_context(phase === 'night');
    core.sync_daily_date(todayIso());

    const snapshot = JSON.parse(core.get_economy_snapshot_json()) as EconomySnapshot;
    const shopCatalog = JSON.parse(core.get_shop_catalog_json()) as ShopItem[];
    const districtsRaw = JSON.parse(core.get_minigames_schema_json()) as {
      districts?: DistrictMeta[];
    };
    const storyScript = JSON.parse(core.get_story_script_json()) as StoryScript;

    const bgmEnabled = snapshot.preferences?.bgm_enabled ?? true;
    const sfxEnabled = snapshot.preferences?.sfx_enabled ?? true;
    audioEngine.setBgmEnabled(bgmEnabled);
    audioEngine.setSfxEnabled(sfxEnabled);
    audioEngine.setTimePhase(phase);

    set({
      ready: true,
      core,
      timePhase: phase,
      bgmEnabled,
      sfxEnabled,
      snapshot,
      shopCatalog,
      districts: districtsRaw.districts ?? [],
      storyScript,
    });

    get().saveToStorage();
  },

  saveToStorage: () => {
    const core = get().core;
    if (!core) return;
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, core.export_save_json());
    } catch {
      // Ignore storage quota errors
    }
  },

  refreshSnapshot: () => {
    const core = get().core;
    if (!core) return;
    const snapshot = JSON.parse(core.get_economy_snapshot_json()) as EconomySnapshot;
    set({ snapshot });
  },

  setScreen: (screen) => {
    audioEngine.unlock();
    set({ screen, activeModal: null });
  },

  openModal: (modal) => {
    audioEngine.unlock();
    audioEngine.playSfx('pop');
    set({ activeModal: modal });
  },

  showToast: (msg) => {
    set({ toast: msg });
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 3400);
  },

  pushPopup: (text, color, icon = 'coin') => {
    const id = popupSeq++;
    set((s) => ({ popups: [...s.popups, { id, text, color, icon }] }));
    window.setTimeout(() => {
      set((s) => ({ popups: s.popups.filter((p) => p.id !== id) }));
    }, 1300);
  },

  cycleTimePhase: () => {
    audioEngine.unlock();
    audioEngine.playSfx('pop');
    const { timePhase, demoTimeMode, core } = get();
    const idx = PHASE_ORDER.indexOf(timePhase);
    let nextPhase: TimePhase;
    let nextDemo = true;
    if (!demoTimeMode) {
      nextPhase = PHASE_ORDER[(idx + 1) % PHASE_ORDER.length];
    } else if (idx === PHASE_ORDER.length - 1) {
      nextDemo = false;
      nextPhase = detectRealTimePhase();
    } else {
      nextPhase = PHASE_ORDER[idx + 1];
    }
    audioEngine.setTimePhase(nextPhase);
    core?.set_night_context(nextPhase === 'night');
    set({ timePhase: nextPhase, demoTimeMode: nextDemo });
  },

  toggleBgm: () => {
    audioEngine.unlock();
    const next = !get().bgmEnabled;
    audioEngine.setBgmEnabled(next);
    audioEngine.playSfx('pop');
    const { core, sfxEnabled } = get();
    core?.set_audio_preferences(next, sfxEnabled, 0.75, 0.9, true);
    get().saveToStorage();
    set({ bgmEnabled: next });
  },

  toggleSfx: () => {
    audioEngine.unlock();
    const next = !get().sfxEnabled;
    audioEngine.setSfxEnabled(next);
    if (next) audioEngine.playSfx('pop');
    const { core, bgmEnabled } = get();
    core?.set_audio_preferences(bgmEnabled, next, 0.75, 0.9, true);
    get().saveToStorage();
    set({ sfxEnabled: next });
  },

  toggleHubCamera: () => {
    audioEngine.playSfx('pop');
    set((s) => ({ hubCameraMode: s.hubCameraMode === 'follow' ? 'overview' : 'follow' }));
  },

  selectGrade: (grade) => {
    const core = get().core;
    if (!core) return;
    core.set_grade(grade);
    audioEngine.playSfx('chime');
    get().refreshSnapshot();
    get().saveToStorage();
  },

  recordSi0Click: () => {
    const core = get().core;
    audioEngine.unlock();
    audioEngine.playSfx('boing');
    if (!core) return;
    core.record_si0_interaction();
    get().refreshSnapshot();
    get().saveToStorage();
  },

  startMiniGame: (minigameId, districtSlug) => {
    const core = get().core;
    if (!core) return;
    audioEngine.unlock();
    audioEngine.playSfx('pop');
    core.set_night_context(get().timePhase === 'night');
    const resp = JSON.parse(core.start_session(minigameId)) as {
      ok: boolean;
      question: MathQuestion | null;
    };
    if (!resp.ok || !resp.question) return;
    set({
      screen: 'minigame',
      activeModal: null,
      activeMiniGameId: minigameId,
      activeDistrictSlug: districtSlug,
      currentQuestion: resp.question,
      solvedCount: 0,
      si0Message: 'Ayo kerjakan pelan-pelan bersama Si 0! Klik Petunjuk jika butuh bantuan.',
      lastAnswerStatus: 'idle',
      sessionReward: null,
    });
    if (resp.question.auto_tts) {
      audioEngine.speakText(resp.question.tts_text);
    }
  },

  submitMiniGameAnswer: (answer) => {
    const core = get().core;
    if (!core) return null;
    const resp = JSON.parse(core.submit_answer(answer)) as SubmitAnswerResponse;
    if (!resp.ok || !resp.evaluation) return resp;

    const ev = resp.evaluation;
    audioEngine.playSfx(ev.sfx_cue || (ev.is_correct ? 'chime' : 'plop'));
    if (resp.coins_earned_this_answer > 0) {
      audioEngine.playSfx('coin');
      get().pushPopup(`+${resp.coins_earned_this_answer} Koin!`, '#F59E0B', 'coin');
    }

    get().refreshSnapshot();
    get().saveToStorage();

    if (ev.is_correct) {
      const nextSolved = get().solvedCount + 1;
      set({
        solvedCount: nextSolved,
        lastAnswerStatus: 'correct',
        si0Message: ev.mascot_message || 'Hebat sekali!',
      });

      if (ev.session_finished && resp.session_reward) {
        audioEngine.playSfx('fanfare');
        set({ sessionReward: resp.session_reward });
      } else if (resp.next_question) {
        const nextQ = resp.next_question;
        window.setTimeout(() => {
          set({ currentQuestion: nextQ, lastAnswerStatus: 'idle' });
          if (nextQ.auto_tts) audioEngine.speakText(nextQ.tts_text);
        }, 620);
      }
    } else {
      const hintLine = ev.hint_text ? `${ev.mascot_message} Petunjuk: ${ev.hint_text}` : ev.mascot_message;
      set({
        lastAnswerStatus: 'wrong',
        si0Message: hintLine || 'Tidak apa-apa, ayo coba lagi pelan-pelan bersama Si 0!',
      });
    }
    return resp;
  },

  requestMiniGameHint: () => {
    const core = get().core;
    if (!core) return '';
    const hint = core.request_hint();
    audioEngine.playSfx('pop');
    if (hint) {
      set({ si0Message: `Petunjuk Si 0: ${hint}`, lastAnswerStatus: 'wrong' });
    }
    return hint;
  },

  clearSessionReward: () => set({ sessionReward: null }),

  purchaseShopItem: (itemId) => {
    const core = get().core;
    if (!core) return { ok: false, message: 'Core belum siap.' };
    const resp = JSON.parse(core.purchase_shop_item(itemId)) as {
      ok: boolean;
      data?: { item_name?: string; generated_voucher_code?: string | null };
      error?: { code?: string; required?: number; available?: number };
    };
    if (resp.ok) {
      audioEngine.playSfx('sparkle');
      get().refreshSnapshot();
      get().saveToStorage();
      const vCode = resp.data?.generated_voucher_code;
      return {
        ok: true,
        message: vCode
          ? `Hore! Voucher ditukar! Kode untuk Orang Tua/Guru: ${vCode}`
          : `Berhasil membeli ${resp.data?.item_name ?? 'item'}! Langsung terpasang di dunia 3D!`,
      };
    }
    audioEngine.playSfx('plop');
    if (resp.error?.code === 'insufficient_coins') {
      const need = (resp.error.required ?? 0) - (resp.error.available ?? 0);
      return {
        ok: false,
        message: `Koinmu kurang ${need} Koin lagi. Yuk main & menabung bersama Si 0!`,
      };
    }
    return { ok: false, message: 'Transaksi belum bisa dilakukan saat ini.' };
  },

  equipShopItem: (itemId) => {
    const core = get().core;
    if (!core) return { ok: false, message: 'Core belum siap.' };
    const resp = JSON.parse(core.equip_shop_item(itemId)) as { ok: boolean };
    if (resp.ok) {
      audioEngine.playSfx('pop');
      get().refreshSnapshot();
      get().saveToStorage();
      return { ok: true, message: 'Tampilan 3D Si 0 / Pulau berhasil diperbarui!' };
    }
    return { ok: false, message: 'Gagal memasang item.' };
  },

  claimDailyMission: (missionId) => {
    const core = get().core;
    if (!core) return { ok: false, message: 'Core belum siap.' };
    const resp = JSON.parse(core.claim_daily_mission(missionId)) as {
      ok: boolean;
      data?: { reward_coins?: number };
    };
    if (resp.ok) {
      const rw = resp.data?.reward_coins ?? 20;
      audioEngine.playSfx('coin');
      get().pushPopup(`+${rw} Koin!`, '#F59E0B', 'coin');
      get().refreshSnapshot();
      get().saveToStorage();
      return { ok: true, message: `Misi harian selesai! Kamu mendapat +${rw} Koin!` };
    }
    audioEngine.playSfx('plop');
    return { ok: false, message: 'Misi belum siap diklaim.' };
  },

  playDialogue: (req) => {
    audioEngine.playSfx('pop');
    set({ activeDialogue: req });
  },

  closeDialogue: () => {
    set({ activeDialogue: null });
  },

  setDialogueMode: (mode) => {
    const core = get().core;
    if (!core) return;
    core.set_dialogue_mode(mode);
    audioEngine.playSfx('pop');
    get().refreshSnapshot();
    get().saveToStorage();
  },

  setArchivistMode: (enabled) => {
    const core = get().core;
    if (!core) return;
    core.set_archivist_mode(enabled);
    audioEngine.playSfx('pop');
    get().refreshSnapshot();
    get().saveToStorage();
  },

  completePrologue: () => {
    const core = get().core;
    if (!core) return;
    core.complete_prologue();
    get().refreshSnapshot();
    get().saveToStorage();
  },

  recordNpcTalk: (npcId) => {
    const core = get().core;
    if (!core) return;
    core.record_npc_talk(npcId);
    get().refreshSnapshot();
    get().saveToStorage();
  },

  unlockLoreLog: (loreId) => {
    const core = get().core;
    if (!core) return false;
    const newly = core.unlock_lore_log(loreId);
    if (newly) {
      audioEngine.playSfx('sparkle');
      get().pushPopup('Catatan Kronik Baru!', '#A78BFA', 'crystal');
      get().refreshSnapshot();
      get().saveToStorage();
    }
    return newly;
  },

  makeAct4MoralChoice: (choice) => {
    const core = get().core;
    if (!core) return { ok: false };
    const resp = JSON.parse(core.make_act4_moral_choice(choice)) as {
      ok: boolean;
      dialogue_key?: string;
      error?: string;
    };
    if (resp.ok) {
      audioEngine.playSfx('chime');
      get().refreshSnapshot();
      get().saveToStorage();
      return { ok: true, dialogueKey: resp.dialogue_key };
    }
    audioEngine.playSfx('plop');
    return {
      ok: false,
      message: 'Koinmu belum cukup 20 Koin untuk memperbaiki air mancur. Kamu bisa pilih Simpan Koin Dulu!',
    };
  },

  claimQuestReward: (questId) => {
    const core = get().core;
    if (!core) return { ok: false };
    const resp = JSON.parse(core.claim_quest_reward(questId)) as {
      ok: boolean;
      data?: { reward_coins?: number };
    };
    if (resp.ok) {
      const rw = resp.data?.reward_coins ?? 20;
      audioEngine.playSfx('coin');
      get().pushPopup(`+${rw} Koin!`, '#22C55E', 'coin');
      get().refreshSnapshot();
      get().saveToStorage();
      return { ok: true, coins: rw };
    }
    audioEngine.playSfx('plop');
    return { ok: false };
  },

  launchDuel: (duelId) => {
    const core = get().core;
    if (!core) return;
    audioEngine.playSfx('chime');
    const resp = JSON.parse(core.start_duel(duelId)) as { ok: boolean; duel?: DuelState };
    if (!resp.ok || !resp.duel) return;
    set({
      screen: 'duel',
      activeModal: null,
      activeDialogue: null,
      activeDuel: resp.duel,
      duelFeedback: 'Si 0: Jawab soal dengan tenang untuk mengisi Harmoni 100%!',
      duelVictory: false,
      duelAltEndingReady: false,
    });
  },

  submitDuelAnswer: (answer) => {
    const core = get().core;
    const prevDuel = get().activeDuel;
    if (!core || !prevDuel) return null;
    const resp = JSON.parse(core.submit_duel_answer(answer)) as {
      ok: boolean;
      outcome?: DuelOutcome;
      alternate_ending_unlocked?: boolean;
    };
    if (!resp.ok || !resp.outcome) return null;
    const out = resp.outcome;
    audioEngine.playSfx(out.sfx_cue || (out.is_correct ? 'chime' : 'plop'));
    const delta = out.harmony_percent - prevDuel.harmony_percent;
    if (out.is_correct && delta > 0) {
      get().pushPopup(`+${delta}% Harmoni!`, '#22C55E', 'crystal');
    }

    get().refreshSnapshot();
    get().saveToStorage();

    set({
      activeDuel: {
        ...prevDuel,
        harmony_percent: out.harmony_percent,
        current_phase: out.current_phase,
        total_phases: out.total_phases,
        streak: out.streak,
        crystal_burst_ready: out.crystal_burst_ready,
        current_question: out.next_question ?? prevDuel.current_question,
      },
      duelFeedback: out.hint_text
        ? `${out.feedback_message} Petunjuk: ${out.hint_text}`
        : out.feedback_message,
      duelVictory: out.victory,
      duelAltEndingReady: Boolean(
        resp.alternate_ending_unlocked && prevDuel.duel_id === 'absolute_null'
      ),
    });

    if (out.victory && out.post_duel_dialogue_key) {
      audioEngine.playSfx('fanfare');
      get().playDialogue({ key: out.post_duel_dialogue_key });
    }
    return out;
  },

  triggerDuelBurst: () => {
    const core = get().core;
    const prevDuel = get().activeDuel;
    if (!core || !prevDuel) return null;
    const resp = JSON.parse(core.trigger_duel_crystal_burst()) as {
      ok: boolean;
      outcome?: DuelOutcome;
      alternate_ending_unlocked?: boolean;
    };
    if (!resp.ok || !resp.outcome) return null;
    const out = resp.outcome;
    audioEngine.playSfx('fanfare');
    get().pushPopup('LEDAKAN KRISTAL!', '#FACC15', 'crystal');
    get().refreshSnapshot();
    get().saveToStorage();

    set({
      activeDuel: {
        ...prevDuel,
        harmony_percent: out.harmony_percent,
        current_phase: out.current_phase,
        total_phases: out.total_phases,
        streak: out.streak,
        crystal_burst_ready: out.crystal_burst_ready,
        current_question: out.next_question ?? prevDuel.current_question,
      },
      duelFeedback: out.feedback_message,
      duelVictory: out.victory,
      duelAltEndingReady: Boolean(
        resp.alternate_ending_unlocked && prevDuel.duel_id === 'absolute_null'
      ),
    });
    if (out.victory && out.post_duel_dialogue_key) {
      get().playDialogue({ key: out.post_duel_dialogue_key });
    }
    return out;
  },

  requestDuelHint: () => {
    const core = get().core;
    if (!core) return '';
    const hint = core.request_duel_hint();
    audioEngine.playSfx('pop');
    if (hint) {
      set({ duelFeedback: `Petunjuk Si 0: ${hint}` });
    }
    return hint;
  },
}));
