import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coins, Gem, Loader2, Star } from 'lucide-react';
import { useGameStore } from './store/useGameStore';
import { TitleScreen } from './screens/TitleScreen';
import { HubWorld } from './screens/HubWorld';
import { MiniGameScreen } from './screens/MiniGameScreen';
import { DuelArena } from './screens/DuelArena';
import { MathMartModal } from './components/modals/MathMartModal';
import { DialogueOverlay } from './components/modals/DialogueOverlay';
import { ChronicleBookModal } from './components/modals/ChronicleBookModal';
import { QuestLogModal } from './components/modals/QuestLogModal';

export default function App() {
  const ready = useGameStore((s) => s.ready);
  const screen = useGameStore((s) => s.screen);
  const toast = useGameStore((s) => s.toast);
  const popups = useGameStore((s) => s.popups);
  const boot = useGameStore((s) => s.boot);

  useEffect(() => {
    void boot();
  }, [boot]);

  if (!ready) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-sky-500 to-indigo-900 text-amber-50 gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-amber-300" />
        <p className="font-display text-2xl font-bold">Menyiapkan Pulau MathLand 3D...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {screen === 'title' && <TitleScreen />}
      {screen === 'hub' && <HubWorld />}
      {screen === 'minigame' && <MiniGameScreen />}
      {screen === 'duel' && <DuelArena />}

      {/* Global Overlays & Modals */}
      <MathMartModal />
      <ChronicleBookModal />
      <QuestLogModal />
      <DialogueOverlay />

      {/* Toast Notification Pill */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 inset-x-0 z-50 flex justify-center pointer-events-none px-4"
          >
            <div className="clay-pill rounded-full px-5 py-2 text-sm font-extrabold text-amber-100">
              {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Reward Popups (+Koin / +Harmoni) */}
      <div className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex flex-col items-center gap-2">
        <AnimatePresence>
          {popups.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, scale: 0.7, y: 12 }}
              animate={{ opacity: 1, scale: 1.06, y: -24 }}
              exit={{ opacity: 0, y: -56 }}
              transition={{ duration: 0.75 }}
              className="clay-pill flex items-center gap-2 rounded-full px-5 py-2 text-base font-display font-bold text-amber-50"
              style={{ borderColor: p.color }}
            >
              {p.icon === 'coin' ? (
                <Coins className="w-5 h-5 text-amber-400" />
              ) : p.icon === 'crystal' ? (
                <Gem className="w-5 h-5 text-emerald-400" />
              ) : (
                <Star className="w-5 h-5 text-yellow-400" />
              )}
              <span>{p.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
