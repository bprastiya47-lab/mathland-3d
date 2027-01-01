import { PET_GROWTH_STAGES, STICKER_CATALOG, type PetGrowthStage } from '../data/extrasCatalog';

export const EXTRAS_STORAGE_KEY = 'mathland_extras_v1';

export interface TopicPracticeStats {
  sessions: number;
  bestStars: number;
  correctAnswers: number;
  totalAttempts: number;
  lastPlayedAt: string | null;
}

export interface MathLandExtrasState {
  version: 1;
  completedSessions: number;
  unlockedStickerIds: string[];
  roomPlacedItemIds: string[];
  petNickname: string;
  petPatCount: number;
  topicStats: Record<string, TopicPracticeStats>;
}

export function createDefaultExtrasState(): MathLandExtrasState {
  return {
    version: 1,
    completedSessions: 0,
    unlockedStickerIds: [],
    roomPlacedItemIds: [],
    petNickname: 'Tuki',
    petPatCount: 0,
    topicStats: {},
  };
}

export function loadExtrasState(): MathLandExtrasState {
  const fallback = createDefaultExtrasState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(EXTRAS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MathLandExtrasState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const validStickerSet = new Set(STICKER_CATALOG.map((s) => s.id));
    const unlockedStickerIds = Array.isArray(parsed.unlockedStickerIds)
      ? parsed.unlockedStickerIds.filter((id): id is string => typeof id === 'string' && validStickerSet.has(id))
      : [];

    const roomPlacedItemIds = Array.isArray(parsed.roomPlacedItemIds)
      ? parsed.roomPlacedItemIds.filter((id): id is string => typeof id === 'string')
      : [];

    const rawStats = parsed.topicStats && typeof parsed.topicStats === 'object' ? parsed.topicStats : {};
    const topicStats: Record<string, TopicPracticeStats> = {};
    for (const [k, v] of Object.entries(rawStats)) {
      if (v && typeof v === 'object') {
        const entry = v as Partial<TopicPracticeStats>;
        topicStats[k] = {
          sessions: Math.max(0, Number(entry.sessions ?? 0)),
          bestStars: Math.max(0, Math.min(3, Number(entry.bestStars ?? 0))),
          correctAnswers: Math.max(0, Number(entry.correctAnswers ?? 0)),
          totalAttempts: Math.max(0, Number(entry.totalAttempts ?? 0)),
          lastPlayedAt: typeof entry.lastPlayedAt === 'string' ? entry.lastPlayedAt : null,
        };
      }
    }

    return {
      version: 1,
      completedSessions: Math.max(0, Number(parsed.completedSessions ?? unlockedStickerIds.length)),
      unlockedStickerIds,
      roomPlacedItemIds,
      petNickname: typeof parsed.petNickname === 'string' && parsed.petNickname.trim() ? parsed.petNickname : 'Tuki',
      petPatCount: Math.max(0, Number(parsed.petPatCount ?? 0)),
      topicStats,
    };
  } catch {
    return fallback;
  }
}

export function saveExtrasState(state: MathLandExtrasState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXTRAS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan error kuota penyimpanan browser
  }
}

export function getPetStage(completedSessions: number): {
  current: PetGrowthStage;
  next: PetGrowthStage | null;
  progressPercent: number;
  sessionsRemaining: number;
} {
  let current = PET_GROWTH_STAGES[0];
  let next: PetGrowthStage | null = null;

  for (let i = 0; i < PET_GROWTH_STAGES.length; i++) {
    if (completedSessions >= PET_GROWTH_STAGES[i].minSessions) {
      current = PET_GROWTH_STAGES[i];
      next = PET_GROWTH_STAGES[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      sessionsRemaining: 0,
    };
  }

  const span = Math.max(1, next.minSessions - current.minSessions);
  const doneInTier = Math.max(0, completedSessions - current.minSessions);
  return {
    current,
    next,
    progressPercent: Math.min(100, Math.round((doneInTier / span) * 100)),
    sessionsRemaining: Math.max(0, next.minSessions - completedSessions),
  };
}

export function recordTopicAttempt(
  state: MathLandExtrasState,
  minigameId: string | null | undefined,
  isCorrect: boolean
): MathLandExtrasState {
  if (!minigameId) return state;
  const prev = state.topicStats[minigameId] ?? {
    sessions: 0,
    bestStars: 0,
    correctAnswers: 0,
    totalAttempts: 0,
    lastPlayedAt: null,
  };
  return {
    ...state,
    topicStats: {
      ...state.topicStats,
      [minigameId]: {
        ...prev,
        correctAnswers: prev.correctAnswers + (isCorrect ? 1 : 0),
        totalAttempts: prev.totalAttempts + 1,
        lastPlayedAt: new Date().toISOString(),
      },
    },
  };
}

export function recordCompletedSession(
  state: MathLandExtrasState,
  minigameId: string,
  starsEarned: number
): {
  nextState: MathLandExtrasState;
  newlyUnlockedStickerId: string | null;
  grewPetStage: boolean;
} {
  const prevStage = getPetStage(state.completedSessions).current.stage;
  const nextCompletedSessions = state.completedSessions + 1;
  const nextStage = getPetStage(nextCompletedSessions).current.stage;

  // Buka tepat 1 stiker per sesi selesai secara berurutan (tanpa acak)
  const unlockedSet = new Set(state.unlockedStickerIds);
  const nextSticker = STICKER_CATALOG.find((s) => !unlockedSet.has(s.id)) ?? null;
  const nextUnlockedIds = nextSticker
    ? [...state.unlockedStickerIds, nextSticker.id]
    : state.unlockedStickerIds;

  const prevTopic = state.topicStats[minigameId] ?? {
    sessions: 0,
    bestStars: 0,
    correctAnswers: 0,
    totalAttempts: 0,
    lastPlayedAt: null,
  };

  const nextState: MathLandExtrasState = {
    ...state,
    completedSessions: nextCompletedSessions,
    unlockedStickerIds: nextUnlockedIds,
    topicStats: {
      ...state.topicStats,
      [minigameId]: {
        ...prevTopic,
        sessions: prevTopic.sessions + 1,
        bestStars: Math.max(prevTopic.bestStars, Math.max(0, Math.min(3, starsEarned))),
        lastPlayedAt: new Date().toISOString(),
      },
    },
  };

  return {
    nextState,
    newlyUnlockedStickerId: nextSticker?.id ?? null,
    grewPetStage: nextStage > prevStage,
  };
}

export function togglePlacedRoomItem(
  state: MathLandExtrasState,
  itemId: string,
  ownedItems: string[]
): MathLandExtrasState {
  if (!ownedItems.includes(itemId)) return state;
  const exists = state.roomPlacedItemIds.includes(itemId);
  const nextPlaced = exists
    ? state.roomPlacedItemIds.filter((id) => id !== itemId)
    : [...state.roomPlacedItemIds, itemId];
  return {
    ...state,
    roomPlacedItemIds: nextPlaced,
  };
}
