import { motion, AnimatePresence } from 'framer-motion';
import { Award, Coins, Map, RotateCcw, Star } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function RewardModal() {
  const report = useGameStore((s) => s.sessionReward);
  const activeMiniGameId = useGameStore((s) => s.activeMiniGameId);
  const activeDistrictSlug = useGameStore((s) => s.activeDistrictSlug);
  const startMiniGame = useGameStore((s) => s.startMiniGame);
  const clearSessionReward = useGameStore((s) => s.clearSessionReward);
  const setScreen = useGameStore((s) => s.setScreen);

  if (!report) return null;

  const stars = Math.max(0, Math.min(3, report.stars_earned));
  const headline =
    stars === 3
      ? 'Luar Biasa! 3 Bintang Sempurna!'
      : stars === 2
      ? 'Hebat Sekali! Kamu Semakin Jago!'
      : 'Keren! Kamu Pantang Menyerah Bersama Si 0!';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="clay-card !border-yellow-400 w-full max-w-lg rounded-3xl p-6 sm:p-7 text-center text-slate-900"
        >
          {/* Staggered Animated 3 Stars */}
          <div className="flex items-center justify-center gap-3 mb-4">
            {[0, 1, 2].map((i) => {
              const lit = i < stars;
              return (
                <motion.div
                  key={i}
                  initial={{ scale: 0.2, rotate: -25, opacity: 0 }}
                  animate={{ scale: lit ? 1.1 : 0.92, rotate: 0, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.14, type: 'spring', stiffness: 280 }}
                >
                  <Star
                    className={`w-14 h-14 ${
                      lit
                        ? 'fill-yellow-400 text-amber-600 drop-shadow-[0_4px_12px_rgba(250,204,21,0.65)]'
                        : 'text-slate-300'
                    }`}
                  />
                </motion.div>
              );
            })}
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-950">{headline}</h2>

          <div className="mt-4 rounded-2xl bg-amber-100 border-2 border-amber-300 p-4 space-y-1.5">
            <div className="flex items-center justify-center gap-2 font-display text-xl font-bold text-amber-900">
              <Coins className="w-6 h-6 text-amber-600" />
              <span>+{report.total_session_coins} Koin didapat!</span>
            </div>
            <p className="text-xs font-bold text-slate-700">
              Jawaban benar: +{report.answer_coins_earned} · Bonus streak: +{report.streak_bonus_coins} · Bonus selesai: +{report.bonus_coins_awarded}
            </p>
            <p className="text-sm font-extrabold text-emerald-800 pt-1">
              Total tabunganmu: {report.total_stars} Bintang · {report.total_coins} Koin
            </p>
          </div>

          {report.newly_unlocked_badges.length > 0 && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-300 px-3.5 py-2 text-xs font-extrabold text-emerald-800">
              <Award className="w-4 h-4 shrink-0" />
              <span>Lencana Baru: {report.newly_unlocked_badges.join(', ')}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                if (activeMiniGameId) startMiniGame(activeMiniGameId, activeDistrictSlug);
              }}
              className="flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 text-amber-950 px-6 py-3 font-display text-base font-bold shadow-lg cursor-pointer transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Main Lagi</span>
            </button>
            <button
              onClick={() => {
                clearSessionReward();
                setScreen('hub');
              }}
              className="flex items-center gap-2 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 font-display text-base font-bold shadow cursor-pointer transition"
            >
              <Map className="w-4 h-4" />
              <span>Kembali ke Peta</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
