import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coins, Gem, Star } from 'lucide-react';
import { IntroSplash, ScreenTransition, ZeroLoader } from './components/ui/Splash';
import { LandscapeGuard } from './components/ui/LandscapeGuard';
import { useGameStore } from './store/useGameStore';
import { TitleScreen } from './screens/TitleScreen';
import { HubWorld } from './screens/HubWorld';
import { MiniGameScreen } from './screens/MiniGameScreen';
import { DuelArena } from './screens/DuelArena';
import { MathMartModal } from './components/modals/MathMartModal';
import { DialogueOverlay } from './components/modals/DialogueOverlay';
import { ChronicleBookModal } from './components/modals/ChronicleBookModal';
import { QuestLogModal } from './components/modals/QuestLogModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { CollectionRoomModal } from './components/modals/CollectionRoomModal';
import { ParentDashboardModal } from './components/modals/ParentDashboardModal';

export default function App() {
  const ready = useGameStore((s) => s.ready);
  const bootError = useGameStore((s) => s.bootError);
  const screen = useGameStore((s) => s.screen);
  const toast = useGameStore((s) => s.toast);
  const popups = useGameStore((s) => s.popups);
  const boot = useGameStore((s) => s.boot);
  const retryBoot = useGameStore((s) => s.retryBoot);
  const syncRealTimePhase = useGameStore((s) => s.syncRealTimePhase);

  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);

  useEffect(() => {
    void boot();
  }, [boot]);

  // Refresh Real-mode time phase every minute
  useEffect(() => {
    const id = window.setInterval(() => {
      syncRealTimePhase();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [syncRealTimePhase]);

  return (
    <>
      <LandscapeGuard />
      {bootError ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-sky-700 to-indigo-950 text-amber-50 gap-4 px-6 text-center">
          <p className="font-display text-2xl sm:text-3xl font-bold text-amber-300">
            Gagal Menyiapkan Pulau MathLand 3D
          </p>
          <p className="max-w-md text-sm sm:text-base font-semibold text-sky-100/90">
            {bootError}
          </p>
          <button
            onClick={() => void retryBoot()}
            className="rounded-full bg-amber-400 hover:bg-amber-300 text-amber-950 font-display text-lg font-bold px-7 py-2.5 shadow-lg cursor-pointer transition hover:scale-105 active:scale-95"
          >
            Coba lagi
          </button>
        </div>
      ) : intro ? (
        <IntroSplash onDone={endIntro} />
      ) : !ready ? (
        <ZeroLoader label="Menyiapkan Pulau MathLand" />
      ) : (
        <div className="relative w-full h-full overflow-hidden">
          {screen === 'title' && <TitleScreen />}
          {screen === 'hub' && <HubWorld />}
          {screen === 'minigame' && <MiniGameScreen />}
          {screen === 'duel' && <DuelArena />}

      <ScreenTransition />

      {/* Global Overlays & Modals */}
      <MathMartModal />
      <ChronicleBookModal />
      <QuestLogModal />
      <SettingsModal />
      <CollectionRoomModal />
      <ParentDashboardModal />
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
      )}
    </>
  );
}
