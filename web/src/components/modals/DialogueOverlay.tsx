import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Coins,
  Compass,
  Crown,
  Droplets,
  FastForward,
  Lightbulb,
  Play,
  ScrollText,
  Sparkles,
  Store,
  Swords,
  Volume2,
} from 'lucide-react';
import { audioEngine } from '../../systems/audio';
import { useGameStore } from '../../store/useGameStore';
import {
  FALLBACK_DIALOGUE_LINE,
  NPC_ISLAND_LORE_LINES,
  NPC_MATH_TIPS_LINES,
  pickRandomLine,
} from '../../data/npcDialogues';
import type { DialogueLine, NpcId } from '../../types/game';

function SpeakerPortrait({ speaker }: { speaker: string }) {
  const s = speaker.toLowerCase();
  if (s.includes('si 0')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center shrink-0">
        <div className="w-7 h-8 rounded-full border-[5px] border-amber-500 bg-amber-50" />
      </div>
    );
  }
  if (s.includes('si 1')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-emerald-100 border-2 border-emerald-400 flex items-center justify-center shrink-0 font-display text-2xl font-bold text-emerald-700">
        1
      </div>
    );
  }
  if (s.includes('si 9')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-sky-100 border-2 border-sky-400 flex items-center justify-center shrink-0">
        <Crown className="w-6 h-6 text-sky-700" />
      </div>
    );
  }
  if (s.includes('penjaga')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-violet-100 border-2 border-violet-400 flex items-center justify-center shrink-0">
        <ScrollText className="w-6 h-6 text-violet-700" />
      </div>
    );
  }
  if (s.includes('pedagang')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-orange-100 border-2 border-orange-400 flex items-center justify-center shrink-0">
        <Store className="w-6 h-6 text-orange-700" />
      </div>
    );
  }
  if (s.includes('absolute null')) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-slate-800 border-2 border-violet-400 flex items-center justify-center shrink-0">
        <Sparkles className="w-6 h-6 text-violet-300" />
      </div>
    );
  }
  return (
    <div className="w-12 h-12 rounded-2xl bg-indigo-100 border-2 border-indigo-400 flex items-center justify-center shrink-0">
      <BookOpen className="w-6 h-6 text-indigo-700" />
    </div>
  );
}

export function DialogueOverlay() {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const storyScript = useGameStore((s) => s.storyScript);
  const snapshot = useGameStore((s) => s.snapshot);
  const closeDialogue = useGameStore((s) => s.closeDialogue);
  const setDialogueMode = useGameStore((s) => s.setDialogueMode);
  const completePrologue = useGameStore((s) => s.completePrologue);
  const makeAct4MoralChoice = useGameStore((s) => s.makeAct4MoralChoice);
  const playDialogue = useGameStore((s) => s.playDialogue);
  const launchDuel = useGameStore((s) => s.launchDuel);
  const duelAltEndingReady = useGameStore((s) => s.duelAltEndingReady);

  const [lineIdx, setLineIdx] = useState(0);
  const [warnMsg, setWarnMsg] = useState<string | null>(null);
  const [typedCount, setTypedCount] = useState(0);

  const lines = useMemo<DialogueLine[]>(() => {
    if (!activeDialogue) return [];
    if (activeDialogue.customLines && activeDialogue.customLines.length > 0) {
      return activeDialogue.customLines;
    }
    const found = storyScript?.dialogues?.[activeDialogue.key];
    if (found && found.length > 0) return found;
    console.warn(`[MathLand 3D] Key dialog tidak ditemukan: "${activeDialogue.key}"`);
    return [FALLBACK_DIALOGUE_LINE];
  }, [activeDialogue, storyScript]);

  const isFull = (snapshot?.story?.dialogue_mode ?? 'short') === 'full';
  const entry = lines[Math.min(lineIdx, Math.max(0, lines.length - 1))] ?? FALLBACK_DIALOGUE_LINE;
  const fullBodyText = warnMsg ?? (isFull ? entry.full_text : entry.short_text);
  const isLast = lineIdx >= lines.length - 1;
  const isTyping = typedCount < fullBodyText.length;

  useEffect(() => {
    setLineIdx(0);
    setWarnMsg(null);
    setTypedCount(0);
  }, [activeDialogue?.key, activeDialogue?.customLines]);

  useEffect(() => {
    setTypedCount(0);
  }, [fullBodyText]);

  // Smooth typewriter progression
  useEffect(() => {
    if (!activeDialogue) return;
    if (typedCount >= fullBodyText.length) return;
    const timer = window.setTimeout(() => {
      setTypedCount((c) => Math.min(fullBodyText.length, c + 2));
    }, 18);
    return () => window.clearTimeout(timer);
  }, [activeDialogue, typedCount, fullBodyText]);

  // Stop speech whenever overlay closes/unmounts
  useEffect(() => {
    if (!activeDialogue) {
      audioEngine.stopSpeech();
    }
    return () => {
      audioEngine.stopSpeech();
    };
  }, [activeDialogue]);

  const finishAndClose = () => {
    if (!activeDialogue) return;
    const key = activeDialogue.key;
    audioEngine.stopSpeech();
    if (key === 'prologue_intro') {
      completePrologue();
    }
    closeDialogue();
    if (key === 'epilogue_victory' && duelAltEndingReady) {
      playDialogue({ key: 'epilogue_alternate_ending' });
    }
  };

  const handleAdvance = () => {
    if (!activeDialogue) return;
    if (isTyping) {
      setTypedCount(fullBodyText.length);
      return;
    }
    audioEngine.playSfx('pop');
    if (isLast) finishAndClose();
    else setLineIdx((i) => i + 1);
  };

  // Keyboard controls: Space/Enter advance, Esc close
  useEffect(() => {
    if (!activeDialogue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        finishAndClose();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!activeDialogue) return null;

  const npcId: NpcId | undefined = activeDialogue.npcId;
  const crystals = snapshot?.story?.crystals_unlocked ?? [false, false, false, false];
  const progressLate = crystals.filter(Boolean).length >= 2;
  const showBranchButtons = Boolean(npcId && activeDialogue.showBranches && isLast && !activeDialogue.offerAct4Moral);

  const handleMoral = (choice: 'repair_fountain' | 'save_for_goal') => {
    const res = makeAct4MoralChoice(choice);
    if (!res.ok) {
      setWarnMsg(res.message ?? 'Koin belum cukup.');
      return;
    }
    setWarnMsg(null);
    playDialogue({
      key: res.dialogueKey ?? 'act4_moral_save',
      npcId: 'pedagang_pasar',
      offerDuelId: 'market_mirror',
      showBranches: true,
    });
  };

  const askIsland = () => {
    if (!npcId) return;
    const pool = NPC_ISLAND_LORE_LINES[npcId];
    const line = pickRandomLine(progressLate ? pool.late : pool.early);
    audioEngine.playSfx('pop');
    playDialogue({
      key: `${npcId}_branch_island`,
      npcId,
      customLines: [line],
      offerDuelId: activeDialogue.offerDuelId,
      showBranches: true,
    });
  };

  const askMathTip = () => {
    if (!npcId) return;
    const line = pickRandomLine(NPC_MATH_TIPS_LINES[npcId]);
    audioEngine.playSfx('pop');
    playDialogue({
      key: `${npcId}_branch_tip`,
      npcId,
      customLines: [line],
      offerDuelId: activeDialogue.offerDuelId,
      showBranches: true,
    });
  };

  const visibleText = fullBodyText.slice(0, typedCount);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 z-50 mx-auto max-w-4xl clay-card !border-violet-500 rounded-3xl p-3.5 sm:p-5 text-slate-900"
      >
        {/* Top Row: Portrait + Speaker + Mode Toggle + TTS + Skip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2.5">
            <SpeakerPortrait speaker={entry.speaker} />
            <div className="rounded-full bg-violet-100 border-2 border-violet-400 px-3.5 py-1 font-display text-base sm:text-lg font-bold text-violet-950">
              {entry.speaker}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setDialogueMode(isFull ? 'short' : 'full')}
              className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-violet-300" />
              <span>Mode: {isFull ? 'Lengkap' : 'Singkat'}</span>
            </button>
            <button
              onClick={() => audioEngine.speakText(fullBodyText)}
              className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-sky-500 hover:bg-sky-400 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Baca</span>
            </button>
            <button
              onClick={finishAndClose}
              className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800 px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Body Text (click to skip typewriter animation) */}
        <div
          onClick={() => {
            if (isTyping) setTypedCount(fullBodyText.length);
          }}
          className="min-h-[56px] text-sm sm:text-lg font-bold text-slate-800 leading-relaxed cursor-pointer select-none"
        >
          {visibleText}
          {isTyping && <span className="inline-block w-2 h-5 ml-0.5 align-middle bg-violet-500/70" />}
        </div>

        {/* Footer Actions + Branching Options */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {showBranchButtons && (
              <>
                <button
                  onClick={askIsland}
                  className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-emerald-100 hover:bg-emerald-200 border-2 border-emerald-400 text-emerald-950 px-3.5 py-2 text-xs sm:text-sm font-extrabold cursor-pointer transition"
                >
                  <Compass className="w-4 h-4 text-emerald-700" />
                  <span>Tanya tentang pulau</span>
                </button>
                <button
                  onClick={askMathTip}
                  className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-amber-950 px-3.5 py-2 text-xs sm:text-sm font-extrabold cursor-pointer transition"
                >
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  <span>Minta tips matematika</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
            {isLast && activeDialogue.offerAct4Moral ? (
              <>
                <button
                  onClick={() => handleMoral('repair_fountain')}
                  className="min-h-[48px] flex items-center gap-2 rounded-full bg-sky-500 hover:bg-sky-400 text-white px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold shadow cursor-pointer"
                >
                  <Droplets className="w-4 h-4" />
                  <span>Perbaiki Air Mancur (-20 Koin)</span>
                </button>
                <button
                  onClick={() => handleMoral('save_for_goal')}
                  className="min-h-[48px] flex items-center gap-2 rounded-full bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-amber-950 px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  <span>Simpan Koin Dulu</span>
                </button>
              </>
            ) : (
              <>
                {isLast && activeDialogue.offerDuelId && (
                  <button
                    onClick={() => {
                      const id = activeDialogue.offerDuelId!;
                      closeDialogue();
                      launchDuel(id);
                    }}
                    className="min-h-[48px] flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 text-amber-950 px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold shadow cursor-pointer"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Tantang duel</span>
                  </button>
                )}
                <button
                  onClick={handleAdvance}
                  className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 text-xs sm:text-sm font-extrabold shadow cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{isTyping ? 'Tampilkan' : isLast ? 'Selesai' : 'Lanjut'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
