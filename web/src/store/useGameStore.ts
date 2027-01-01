import { create } from 'zustand';
import initWasm, { MathLandCore } from '../wasm/mathland_core';
import { audioEngine } from '../systems/audio';
import { detectRealTimePhase, PHASE_ORDER } from '../systems/dayNight';
import {
  createDefaultExtrasState,
  loadExtrasState,
  recordCompletedSession,
  recordTopicAttempt,
  saveExtrasState,
  togglePlacedRoomItem,
  type MathLandExtrasState,
} from '../systems/extrasStorage';
import { getStickerById } from '../data/extrasCatalog';
import {
  cleanUiText,
  normalizeHintText,
  normalizeQuestion,
  sanitizeValueStrings,
} from '../utils/questionNormalize';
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
  NpcId,
  QualityMode,
  SessionRewardReport,
  ShopItem,
  StoryScript,
  SubmitAnswerResponse,
  TimePhase,
} from '../types/game';

const SAVE_STORAGE_KEY = 'mathland_3d_save_v1';
const QUALITY_STORAGE_KEY = 'mathland_3d_quality_v1';

function detectDefaultQuality(): QualityMode {
  if (typeof window === 'undefined') return 'high';
  try {
    const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === 'low' || saved === 'high') return saved;
  } catch {
    // ignore storage errors
  }
  const isMobile =
    window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
  return isMobile ? 'low' : 'high';
}

export interface FloatingPopup {
  id: number;
  text: string;
  color: string;
  icon: 'coin' | 'crystal' | 'star';
}

interface GameStore {
  ready: boolean;
  bootError: string | null;
  core: MathLandCore | null;
  screen: ActiveScreen;
  activeModal: ActiveModal;
  activeDialogue: ActiveDialogueRequest | null;
  toast: string | null;
  popups: FloatingPopup[];

  // Atmosphere, Performance & Audio
  timePhase: TimePhase;
  demoTimeMode: boolean;
  qualityMode: QualityMode;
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
  isTransitioningAnswer: boolean;
  sessionReward: SessionRewardReport | null;
  lastUnlockedStickerId: string | null;

  // Extras (saved separately under mathland_extras_v1)
  extras: MathLandExtrasState;

  // Duel state
  activeDuel: DuelState | null;
  duelFeedback: string;
  duelVictory: boolean;
  duelAltEndingReady: boolean;
  duelReaction: { kind: 'idle' | 'correct' | 'wrong'; seq: number };

  // Actions
  boot: () => Promise<void>;
  retryBoot: () => Promise<void>;
  saveToStorage: () => void;
  refreshSnapshot: () => void;
  setScreen: (screen: ActiveScreen) => void;
  openModal: (modal: ActiveModal) => void;
  showToast: (msg: string) => void;
  pushPopup: (text: string, color: string, icon?: 'coin' | 'crystal' | 'star') => void;

  // Settings & Atmosphere
  cycleTimePhase: () => void;
  syncRealTimePhase: () => void;
  toggleQualityMode: () => void;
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
  cancelMiniGameTransition: () => void;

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
  recordNpcTalk: (npcId: NpcId | string) => void;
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

  // Kamar Si 0, Pet & Sticker Album
  toggleRoomPlacement: (itemId: string) => { ok: boolean; placed: boolean; message: string };
  patRoomPet: () => void;
}

let popupSeq = 1;
let toastTimer: number | null = null;
let miniGameNextQuestionTimer: number | null = null;

function clearNextQuestionTimer(): void {
  if (miniGameNextQuestionTimer !== null) {
    window.clearTimeout(miniGameNextQuestionTimer);
    miniGameNextQuestionTimer = null;
  }
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ready: false,
  bootError: null,
  core: null,
  screen: 'title',
  activeModal: null,
  activeDialogue: null,
  toast: null,
  popups: [],

  timePhase: detectRealTimePhase(),
  demoTimeMode: false,
  qualityMode: detectDefaultQuality(),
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
  isTransitioningAnswer: false,
  sessionReward: null,
  lastUnlockedStickerId: null,
  extras: createDefaultExtrasState(),

  activeDuel: null,
  duelFeedback: '',
  duelVictory: false,
  duelAltEndingReady: false,
  duelReaction: { kind: 'idle', seq: 0 },

  boot: async () => {
    if (get().ready) return;
    set({ bootError: null });
    try {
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

      const snapshot = sanitizeValueStrings(
        JSON.parse(core.get_economy_snapshot_json()) as EconomySnapshot
      );
      const shopCatalog = sanitizeValueStrings(
        JSON.parse(core.get_shop_catalog_json()) as ShopItem[]
      );
      const districtsRaw = sanitizeValueStrings(
        JSON.parse(core.get_minigames_schema_json()) as {
          districts?: Array<Omit<DistrictMeta, 'minigames'>>;
          minigames?: Array<{
            id: string;
            district_id: DistrictSlug;
            title: string;
            indonesian_subtitle?: string;
            core_mechanic?: string;
          }>;
        }
      );
      const storyScript = sanitizeValueStrings(
        JSON.parse(core.get_story_script_json()) as StoryScript
      );

      const districts: DistrictMeta[] = (districtsRaw.districts ?? []).map((d) => ({
        ...d,
        primary_hex: d.primary_hex ?? d.palette?.primary_hex,
        secondary_hex: d.secondary_hex ?? d.palette?.secondary_hex,
        minigames: (districtsRaw.minigames ?? [])
          .filter((g) => g.district_id === d.id)
          .map((g) => ({
            ...g,
            name: g.title,
            short_tagline: g.indonesian_subtitle,
            description: g.core_mechanic,
            district_slug: g.district_id,
          })),
      }));

      const bgmEnabled = snapshot.preferences?.bgm_enabled ?? true;
      const sfxEnabled = snapshot.preferences?.sfx_enabled ?? true;
      audioEngine.setBgmEnabled(bgmEnabled);
      audioEngine.setSfxEnabled(sfxEnabled);
      audioEngine.setTimePhase(phase);

      const extras = loadExtrasState();

      set({
        ready: true,
        bootError: null,
        core,
        timePhase: phase,
        bgmEnabled,
        sfxEnabled,
        snapshot,
        shopCatalog,
        districts,
        storyScript,
        extras,
      });

      get().saveToStorage();
    } catch (err) {
      console.error('[MathLand 3D] Gagal memuat inti game:', err);
      set({
        ready: false,
        bootError:
          'File mesin permainan gagal dimuat. Periksa koneksi internetmu lalu klik "Coba lagi".',
      });
    }
  },

  retryBoot: async () => {
    set({ ready: false, bootError: null });
    await get().boot();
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
    const snapshot = sanitizeValueStrings(
      JSON.parse(core.get_economy_snapshot_json()) as EconomySnapshot
    );
    set({ snapshot });
  },

  setScreen: (screen) => {
    audioEngine.unlock();
    clearNextQuestionTimer();
    audioEngine.stopSpeech();
    set({
      screen,
      activeModal: null,
      activeDialogue: null,
      isTransitioningAnswer: false,
    });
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

  syncRealTimePhase: () => {
    if (get().demoTimeMode) return;
    const nextPhase = detectRealTimePhase();
    if (nextPhase !== get().timePhase) {
      audioEngine.setTimePhase(nextPhase);
      get().core?.set_night_context(nextPhase === 'night');
      set({ timePhase: nextPhase });
    }
  },

  toggleQualityMode: () => {
    audioEngine.playSfx('pop');
    const next: QualityMode = get().qualityMode === 'high' ? 'low' : 'high';
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    set({ qualityMode: next });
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
    clearNextQuestionTimer();
    audioEngine.unlock();
    audioEngine.playSfx('pop');
    core.set_night_context(get().timePhase === 'night');
    const resp = JSON.parse(core.start_session(minigameId)) as {
      ok: boolean;
      question: MathQuestion | null;
    };
    if (!resp.ok || !resp.question) return;
    const question = normalizeQuestion(resp.question);
    set({
      screen: 'minigame',
      activeModal: null,
      activeDialogue: null,
      activeMiniGameId: minigameId,
      activeDistrictSlug: districtSlug,
      currentQuestion: question,
      solvedCount: 0,
      si0Message: 'Ayo kerjakan pelan-pelan bersama Si 0! Klik Petunjuk jika butuh bantuan.',
      lastAnswerStatus: 'idle',
      isTransitioningAnswer: false,
      sessionReward: null,
      lastUnlockedStickerId: null,
    });
    if (question.auto_tts) {
      audioEngine.speakText(question.tts_text);
    }
  },

  submitMiniGameAnswer: (answer) => {
    const core = get().core;
    if (!core || get().isTransitioningAnswer || get().sessionReward) return null;
    const currentId = get().currentQuestion?.minigame_id ?? get().activeMiniGameId;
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

    // Catat percobaan topik ke mathland_extras_v1 (lokal perangkat)
    let nextExtras = recordTopicAttempt(get().extras, currentId, ev.is_correct);
    let newlyUnlockedStickerId: string | null = null;

    if (ev.is_correct) {
      const nextSolved = get().solvedCount + 1;
      set({
        solvedCount: nextSolved,
        lastAnswerStatus: 'correct',
        si0Message: cleanUiText(ev.mascot_message || 'Hebat sekali!'),
      });

      if (ev.session_finished && resp.session_reward) {
        clearNextQuestionTimer();
        audioEngine.playSfx('fanfare');
        const sessionOutcome = recordCompletedSession(
          nextExtras,
          resp.session_reward.minigame_id || currentId || 'math_builder',
          resp.session_reward.stars_earned
        );
        nextExtras = sessionOutcome.nextState;
        newlyUnlockedStickerId = sessionOutcome.newlyUnlockedStickerId;
        saveExtrasState(nextExtras);

        const stickerObj = getStickerById(newlyUnlockedStickerId);
        if (stickerObj) {
          get().pushPopup(`Stiker Baru: ${stickerObj.name}`, stickerObj.accentColor, 'star');
        }
        if (sessionOutcome.grewPetStage) {
          get().showToast('Tuki di Kamar Si 0 bertumbuh ke tahap baru!');
        }

        set({
          extras: nextExtras,
          sessionReward: sanitizeValueStrings(resp.session_reward),
          lastUnlockedStickerId: newlyUnlockedStickerId,
          isTransitioningAnswer: false,
        });
      } else if (resp.next_question) {
        saveExtrasState(nextExtras);
        const nextQ = normalizeQuestion(resp.next_question);
        set({ extras: nextExtras, isTransitioningAnswer: true });
        clearNextQuestionTimer();
        miniGameNextQuestionTimer = window.setTimeout(() => {
          miniGameNextQuestionTimer = null;
          set({
            currentQuestion: nextQ,
            lastAnswerStatus: 'idle',
            isTransitioningAnswer: false,
          });
          if (nextQ.auto_tts) audioEngine.speakText(nextQ.tts_text);
        }, 620);
      } else {
        saveExtrasState(nextExtras);
        set({ extras: nextExtras });
      }
    } else {
      saveExtrasState(nextExtras);
      const safeHint = ev.hint_text
        ? normalizeHintText(currentId, ev.hint_text)
        : null;
      const mascotMsg = cleanUiText(ev.mascot_message || '');
      const hintLine = safeHint
        ? `${mascotMsg} Petunjuk: ${safeHint}`
        : mascotMsg;
      set({
        extras: nextExtras,
        lastAnswerStatus: 'wrong',
        si0Message: hintLine || 'Tidak apa-apa, ayo coba lagi pelan-pelan bersama Si 0!',
      });
    }
    return resp;
  },

  requestMiniGameHint: () => {
    const core = get().core;
    if (!core || get().isTransitioningAnswer) return '';
    const rawHint = core.request_hint();
    const currentId = get().currentQuestion?.minigame_id ?? get().activeMiniGameId;
    const hint = rawHint ? normalizeHintText(currentId, rawHint) : '';
    audioEngine.playSfx('pop');
    if (hint) {
      set({ si0Message: `Petunjuk Si 0: ${hint}`, lastAnswerStatus: 'wrong' });
    }
    return hint;
  },

  clearSessionReward: () => set({ sessionReward: null, lastUnlockedStickerId: null }),

  cancelMiniGameTransition: () => {
    clearNextQuestionTimer();
    set({ isTransitioningAnswer: false });
  },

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
    audioEngine.stopSpeech();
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
    const currentChoice = get().snapshot?.story?.act4_moral_choice ?? 'undecided';
    if (currentChoice !== 'undecided') {
      return {
        ok: false,
        message: 'Pilihan moral Babak IV sudah ditentukan sebelumnya.',
      };
    }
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
      activeDuel: {
        ...resp.duel,
        current_question: normalizeQuestion(resp.duel.current_question),
      },
      duelFeedback: 'Si 0: Jawab soal dengan tenang untuk mengisi Harmoni 100%!',
      duelVictory: false,
      duelAltEndingReady: false,
      duelReaction: { kind: 'idle', seq: 0 },
    });
  },

  submitDuelAnswer: (answer) => {
    const core = get().core;
    const prevDuel = get().activeDuel;
    if (!core || !prevDuel) return null;
    const prevGameId = prevDuel.current_question?.minigame_id;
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

    const safeHint = out.hint_text
      ? normalizeHintText(prevGameId, out.hint_text)
      : null;

    set({
      activeDuel: {
        ...prevDuel,
        opponent_name: cleanUiText(prevDuel.opponent_name),
        opponent_title: cleanUiText(prevDuel.opponent_title),
        harmony_percent: out.harmony_percent,
        current_phase: out.current_phase,
        total_phases: out.total_phases,
        streak: out.streak,
        crystal_burst_ready: out.crystal_burst_ready,
        current_question: out.next_question
          ? normalizeQuestion(out.next_question)
          : prevDuel.current_question,
      },
      duelFeedback: safeHint
        ? `${cleanUiText(out.feedback_message)} Petunjuk: ${safeHint}`
        : cleanUiText(out.feedback_message),
      duelVictory: out.victory,
      duelAltEndingReady: Boolean(
        resp.alternate_ending_unlocked && prevDuel.duel_id === 'absolute_null'
      ),
      duelReaction: {
        kind: out.is_correct ? 'correct' : 'wrong',
        seq: get().duelReaction.seq + 1,
      },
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
        current_question: out.next_question
          ? normalizeQuestion(out.next_question)
          : prevDuel.current_question,
      },
      duelFeedback: cleanUiText(out.feedback_message),
      duelVictory: out.victory,
      duelAltEndingReady: Boolean(
        resp.alternate_ending_unlocked && prevDuel.duel_id === 'absolute_null'
      ),
      duelReaction: {
        kind: 'correct',
        seq: get().duelReaction.seq + 1,
      },
    });
    if (out.victory && out.post_duel_dialogue_key) {
      get().playDialogue({ key: out.post_duel_dialogue_key });
    }
    return out;
  },

  requestDuelHint: () => {
    const core = get().core;
    if (!core) return '';
    const rawHint = core.request_duel_hint();
    const currentId = get().activeDuel?.current_question?.minigame_id;
    const hint = rawHint ? normalizeHintText(currentId, rawHint) : '';
    audioEngine.playSfx('pop');
    if (hint) {
      set({ duelFeedback: `Petunjuk Si 0: ${hint}` });
    }
    return hint;
  },

  toggleRoomPlacement: (itemId) => {
    const owned = get().snapshot?.owned_items ?? [];
    if (!owned.includes(itemId)) {
      audioEngine.playSfx('plop');
      return { ok: false, placed: false, message: 'Beli barang ini di MathMart terlebih dahulu.' };
    }
    const nextExtras = togglePlacedRoomItem(get().extras, itemId, owned);
    saveExtrasState(nextExtras);
    const placed = nextExtras.roomPlacedItemIds.includes(itemId);
    audioEngine.playSfx(placed ? 'sparkle' : 'pop');
    set({ extras: nextExtras });
    return {
      ok: true,
      placed,
      message: placed ? 'Barang dipasang di Kamar Si 0.' : 'Barang disimpan kembali ke kotak.',
    };
  },

  patRoomPet: () => {
    audioEngine.unlock();
    audioEngine.playSfx('chime');
    const prev = get().extras;
    const nextExtras: MathLandExtrasState = {
      ...prev,
      petPatCount: prev.petPatCount + 1,
    };
    saveExtrasState(nextExtras);
    set({ extras: nextExtras });
  },
}));
