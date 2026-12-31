import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Coins, Droplets, FastForward, Play, Swords, Volume2 } from 'lucide-react';
import { audioEngine } from '../../systems/audio';
import { useGameStore } from '../../store/useGameStore';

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

  useEffect(() => {
    setLineIdx(0);
    setWarnMsg(null);
  }, [activeDialogue?.key]);

  if (!activeDialogue || !storyScript) return null;
  const lines = storyScript.dialogues[activeDialogue.key] ?? [];
  if (lines.length === 0) return null;

  const isFull = (snapshot?.story?.dialogue_mode ?? 'short') === 'full';
  const entry = lines[Math.min(lineIdx, lines.length - 1)];
  const bodyText = warnMsg ?? (isFull ? entry.full_text : entry.short_text);
  const isLast = lineIdx >= lines.length - 1;

  const finishAndClose = () => {
    const key = activeDialogue.key;
    if (key === 'prologue_intro') {
      completePrologue();
    }
    closeDialogue();
    if (key === 'epilogue_victory' && duelAltEndingReady) {
      playDialogue({ key: 'epilogue_alternate_ending' });
    }
  };

  const handleMoral = (choice: 'repair_fountain' | 'save_for_goal') => {
    const res = makeAct4MoralChoice(choice);
    if (!res.ok) {
      setWarnMsg(res.message ?? 'Koin belum cukup.');
      return;
    }
    setWarnMsg(null);
    playDialogue({
      key: res.dialogueKey ?? 'act4_moral_save',
      offerDuelId: 'market_mirror',
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed bottom-5 inset-x-4 z-50 mx-auto max-w-4xl clay-card !border-violet-500 rounded-3xl p-5 text-slate-900"
      >
        {/* Top Row: Speaker + Mode Toggle + TTS + Skip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="rounded-full bg-violet-100 border-2 border-violet-400 px-4 py-1 font-display text-lg font-bold text-violet-950">
            {entry.speaker}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDialogueMode(isFull ? 'short' : 'full')}
              className="flex items-center gap-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-violet-300" />
              <span>Mode: {isFull ? 'Lengkap' : 'Singkat'}</span>
            </button>
            <button
              onClick={() => audioEngine.speakText(bodyText)}
              className="flex items-center gap-1.5 rounded-full bg-sky-500 hover:bg-sky-400 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Baca</span>
            </button>
            <button
              onClick={finishAndClose}
              className="flex items-center gap-1.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Lewati</span>
            </button>
          </div>
        </div>

        {/* Body Text */}
        <p className="min-h-[64px] text-base sm:text-lg font-bold text-slate-800 leading-relaxed">
          {bodyText}
        </p>

        {/* Footer Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          {isLast && activeDialogue.offerAct4Moral ? (
            <>
              <button
                onClick={() => handleMoral('repair_fountain')}
                className="flex items-center gap-2 rounded-full bg-sky-500 hover:bg-sky-400 text-white px-5 py-2.5 text-sm font-extrabold shadow cursor-pointer"
              >
                <Droplets className="w-4 h-4" />
                <span>Perbaiki Air Mancur (-20 Koin)</span>
              </button>
              <button
                onClick={() => handleMoral('save_for_goal')}
                className="flex items-center gap-2 rounded-full bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-amber-950 px-5 py-2.5 text-sm font-extrabold cursor-pointer"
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
                  className="flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 text-amber-950 px-5 py-2.5 text-sm font-extrabold shadow cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>Mulai Duel Harmoni!</span>
                </button>
              )}
              <button
                onClick={() => {
                  audioEngine.playSfx('pop');
                  if (isLast) finishAndClose();
                  else setLineIdx((i) => i + 1);
                }}
                className="flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-5 py-2.5 text-sm font-extrabold shadow cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
              </button>
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
