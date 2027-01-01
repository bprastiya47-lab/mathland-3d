import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BookImage,
  BookOpen,
  Clock,
  Gauge,
  GraduationCap,
  Home,
  Music,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ATMOSPHERE_PRESETS } from '../../systems/dayNight';
import { HoldParentButton } from '../ui/HoldParentButton';
import { FullscreenButton } from '../ui/FullscreenButton';
import { useGameStore } from '../../store/useGameStore';

export function SettingsModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const setScreen = useGameStore((s) => s.setScreen);
  const snapshot = useGameStore((s) => s.snapshot);
  const selectGrade = useGameStore((s) => s.selectGrade);
  const qualityMode = useGameStore((s) => s.qualityMode);
  const toggleQualityMode = useGameStore((s) => s.toggleQualityMode);
  const timePhase = useGameStore((s) => s.timePhase);
  const demoTimeMode = useGameStore((s) => s.demoTimeMode);
  const cycleTimePhase = useGameStore((s) => s.cycleTimePhase);
  const bgmEnabled = useGameStore((s) => s.bgmEnabled);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const toggleBgm = useGameStore((s) => s.toggleBgm);
  const toggleSfx = useGameStore((s) => s.toggleSfx);

  if (activeModal !== 'settings') return null;

  const grade = (snapshot?.selected_grade ?? 1) as 1 | 2 | 3;
  const preset = ATMOSPHERE_PRESETS[timePhase];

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
          className="clay-card !border-amber-400 w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl p-5 sm:p-6 text-slate-900"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-amber-200">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center">
                <Settings className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-amber-950">
                  Pengaturan Pulau
                </h2>
                <p className="text-xs font-bold text-slate-600">
                  Atur kelas belajar, arsip kronik, grafis, waktu, dan suara
                </p>
              </div>
            </div>
            <button
              onClick={() => openModal(null)}
              className="min-h-[48px] flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 text-sm font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>

          <div className="cozy-scroll mt-4 flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Grade Selection */}
            <div className="rounded-2xl bg-white border-2 border-emerald-200 p-3.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950 mb-2.5">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                <span>Pilih Kelas Belajar</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => selectGrade(g)}
                    className={`min-h-[48px] rounded-xl border-2 font-display text-base font-bold transition cursor-pointer ${
                      grade === g
                        ? 'bg-emerald-500 border-emerald-700 text-white shadow'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-950 hover:bg-emerald-100'
                    }`}
                  >
                    Kelas {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Kamar Si 0 & Album Stiker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => openModal('room')}
                className="min-h-[52px] flex items-center justify-between rounded-2xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 px-4 py-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Home className="w-5 h-5 text-amber-700 shrink-0" />
                  <div>
                    <div className="font-display text-base font-bold text-amber-950">Kamar Si 0</div>
                    <div className="text-xs font-semibold text-amber-800/80">Hiasan & peliharaan</div>
                  </div>
                </div>
                <span className="rounded-full bg-amber-500 text-amber-950 px-2.5 py-1 text-xs font-extrabold">
                  Buka
                </span>
              </button>

              <button
                onClick={() => openModal('album')}
                className="min-h-[52px] flex items-center justify-between rounded-2xl bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-300 px-4 py-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <BookImage className="w-5 h-5 text-emerald-700 shrink-0" />
                  <div>
                    <div className="font-display text-base font-bold text-emerald-950">Album Stiker</div>
                    <div className="text-xs font-semibold text-emerald-800/80">Koleksi hewan & bentuk</div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-600 text-white px-2.5 py-1 text-xs font-extrabold">
                  Buka
                </span>
              </button>
            </div>

            {/* Buku Kronik */}
            <button
              onClick={() => openModal('chronicle')}
              className="w-full min-h-[52px] flex items-center justify-between rounded-2xl bg-violet-50 hover:bg-violet-100 border-2 border-violet-300 px-4 py-3 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-violet-700 shrink-0" />
                <div>
                  <div className="font-display text-base font-bold text-violet-950">
                    Buka Buku Kronik & Arsip
                  </div>
                  <div className="text-xs font-semibold text-violet-800/80">
                    Lihat 4 Kristal Harmoni & catatan cerita pulau
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-violet-600 text-white px-3 py-1 text-xs font-extrabold">
                Buka
              </span>
            </button>

            {/* Kualitas Grafis & Suasana Waktu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={toggleQualityMode}
                className="min-h-[52px] flex items-center justify-between rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-200 px-4 py-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Gauge className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-500">Kualitas Grafis</div>
                    <div className="font-display text-base font-bold text-slate-900">
                      {qualityMode === 'high' ? 'Tinggi' : 'Rendah'}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-slate-800 text-white px-2.5 py-1 text-xs font-bold">
                  Ubah
                </span>
              </button>

              <button
                onClick={cycleTimePhase}
                className="min-h-[52px] flex items-center justify-between rounded-2xl bg-white hover:bg-slate-50 border-2 border-amber-200 px-4 py-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-500">Suasana Waktu</div>
                    <div className="font-display text-base font-bold text-slate-900">
                      {preset.label} ({demoTimeMode ? 'Demo' : 'Real'})
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-amber-500 text-amber-950 px-2.5 py-1 text-xs font-extrabold">
                  Ganti
                </span>
              </button>
            </div>

            {/* Layar Penuh */}
            <FullscreenButton variant="card" />

            {/* Audio BGM & SFX */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={toggleBgm}
                className={`min-h-[52px] flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-sm font-extrabold transition cursor-pointer ${
                  bgmEnabled
                    ? 'bg-sky-50 border-sky-400 text-sky-950'
                    : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                <Music className="w-4 h-4" />
                <span>Musik: {bgmEnabled ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={toggleSfx}
                className={`min-h-[52px] flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-sm font-extrabold transition cursor-pointer ${
                  sfxEnabled
                    ? 'bg-sky-50 border-sky-400 text-sky-950'
                    : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>Efek Suara: {sfxEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Layar Orang Tua (Tekan-tahan 3 detik) */}
            <HoldParentButton variant="settings" />

            {/* Return to Title */}
            <button
              onClick={() => setScreen('title')}
              className="w-full min-h-[52px] flex items-center justify-center gap-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white px-4 py-3 text-sm font-extrabold transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-sky-300" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
