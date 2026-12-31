import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Coins, Compass, Lock, Play, ScrollText, Star, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function QuestLogModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const claimQuestReward = useGameStore((s) => s.claimQuestReward);

  const [tab, setTab] = useState<'main' | 'side'>('main');
  const [feedback, setFeedback] = useState(
    'Selesaikan Quest untuk mendapat koin tambahan & Catatan Kronik!'
  );

  if (activeModal !== 'quests' || !snapshot) return null;
  const quests = snapshot.story.quests.filter((q) => q.quest_type === tab);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => openModal(null)}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="clay-card !border-emerald-400 w-full max-w-3xl max-h-[84vh] flex flex-col rounded-3xl p-5 sm:p-6 text-slate-900"
        >
          <div className="flex items-center justify-between pb-3 border-b-2 border-emerald-200">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <ScrollText className="w-6 h-6 text-emerald-700" />
              </div>
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Daftar Quest — Kronik Pulau MathLand
              </h2>
            </div>
            <button
              onClick={() => openModal(null)}
              className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 text-sm font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={() => setTab('main')}
              className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-extrabold cursor-pointer transition ${
                tab === 'main'
                  ? 'bg-emerald-500 text-white shadow'
                  : 'bg-white border border-emerald-200 text-slate-700'
              }`}
            >
              <Star className="w-4 h-4" />
              <span>Main Quest (Cerita Utama)</span>
            </button>
            <button
              onClick={() => setTab('side')}
              className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-extrabold cursor-pointer transition ${
                tab === 'side'
                  ? 'bg-sky-500 text-white shadow'
                  : 'bg-white border border-sky-200 text-slate-700'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Side Quest (8 Misi Sampingan)</span>
            </button>
          </div>

          <div className="mt-3 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-900">
            {feedback}
          </div>

          <div className="cozy-scroll mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1">
            {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / Math.max(q.target, 1)) * 100));
              const canClaim = q.status === 'completed' && !q.reward_claimed;
              return (
                <div
                  key={q.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
                    q.status === 'completed'
                      ? 'bg-white border-emerald-300'
                      : q.status === 'active'
                      ? 'bg-white border-sky-300'
                      : 'bg-slate-100 border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-[220px]">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        q.status === 'completed'
                          ? 'bg-emerald-500 text-white'
                          : q.status === 'active'
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-300 text-slate-600'
                      }`}
                    >
                      {q.status === 'completed' ? (
                        <Check className="w-4 h-4" />
                      ) : q.status === 'active' ? (
                        <Play className="w-4 h-4 fill-white" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="font-display text-base font-bold text-slate-900">
                        {q.title} ({q.progress}/{q.target})
                      </div>
                      <p className="text-xs font-semibold text-slate-600">{q.description}</p>
                      <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            q.status === 'completed' ? 'bg-emerald-500' : 'bg-sky-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!canClaim}
                    onClick={() => {
                      const res = claimQuestReward(q.id);
                      if (res.ok) {
                        setFeedback(`Hore! Hadiah Quest +${res.coins ?? q.reward_coins} Koin berhasil diklaim!`);
                      }
                    }}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold ${
                      q.reward_claimed
                        ? 'bg-slate-200 text-slate-500'
                        : canClaim
                        ? 'bg-amber-500 hover:bg-amber-400 text-white shadow cursor-pointer'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {q.reward_claimed ? <Check className="w-4 h-4" /> : <Coins className="w-4 h-4" />}
                    <span>
                      {q.reward_claimed
                        ? 'Diklaim'
                        : canClaim
                        ? `Klaim +${q.reward_coins}`
                        : q.status === 'locked'
                        ? 'Terkunci'
                        : `${q.reward_coins} Koin`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
