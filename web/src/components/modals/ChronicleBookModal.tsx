import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Gem, Lock, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

const ACT_LABELS: Record<string, string> = {
  prologue: 'Prolog — Hari Ketika Nol Dihapus',
  act1: 'Act I — Harga dari Sebuah Nilai (Desa Angka)',
  act2: 'Act II — Timbangan yang Palsu (Menara Logika)',
  act3: 'Act III — Waktu yang Berhenti di 00:00 (Teluk Geometri)',
  act4: 'Act IV — Ekonomi yang Retak (Pasar Dunia Nyata)',
  epilogue: 'Act V / Epilog — Titik Pusat (Absolute Null)',
  post_game: 'Festival MathLand — Mode Arsiparis Terbuka!',
};

const CRYSTALS = [
  { name: 'Kristal Hijau (Desa Angka)', color: 'border-emerald-400 bg-emerald-100 text-emerald-950' },
  { name: 'Kristal Ungu (Menara Logika)', color: 'border-violet-400 bg-violet-100 text-violet-950' },
  { name: 'Kristal Biru (Teluk Geometri)', color: 'border-sky-400 bg-sky-100 text-sky-950' },
  { name: 'Kristal Koral (Pasar)', color: 'border-orange-400 bg-orange-100 text-orange-950' },
];

export function ChronicleBookModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const storyScript = useGameStore((s) => s.storyScript);
  const setArchivistMode = useGameStore((s) => s.setArchivistMode);

  if (activeModal !== 'chronicle' || !snapshot || !storyScript) return null;
  const st = snapshot.story;
  const unlockedLogs = new Set(st.lore_logs_unlocked);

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
          className="clay-card !border-violet-400 w-full max-w-4xl max-h-[86vh] flex flex-col rounded-3xl p-5 sm:p-6 text-slate-900"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-violet-200">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-violet-100 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-violet-700" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-violet-950">
                  Buku Kronik & Arsip
                </h2>
                <p className="text-xs font-bold text-slate-600">
                  {ACT_LABELS[st.current_act] ?? st.current_act}
                </p>
              </div>
            </div>
            <button
              onClick={() => openModal(null)}
              className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 text-sm font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>

          {/* 4 Harmony Crystals Status */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            {CRYSTALS.map((c, idx) => {
              const on = Boolean(st.crystals_unlocked[idx]);
              return (
                <div
                  key={c.name}
                  className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-extrabold ${
                    on ? c.color : 'border-slate-200 bg-slate-100 text-slate-500'
                  }`}
                >
                  {on ? <Gem className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{c.name}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-800">
            <span>
              Ending Rahasia Kronik Emas (17/17 3 Bintang):{' '}
              {st.alternate_ending_unlocked ? 'TERBUKA!' : 'Terkunci'}
            </span>
            {st.archivist_mode_unlocked && (
              <button
                onClick={() => setArchivistMode(!st.archivist_mode_enabled)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                  st.archivist_mode_enabled
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-200 text-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Mode Arsiparis: {st.archivist_mode_enabled ? 'AKTIF' : 'NONAKTIF'}
                </span>
              </button>
            )}
          </div>

          {/* 12 Collectible Lore Logs */}
          <div className="cozy-scroll mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1">
            {storyScript.lore_logs.map((log) => {
              const open = unlockedLogs.has(log.id);
              return (
                <div
                  key={log.id}
                  className={`flex gap-3 rounded-2xl border-2 p-3.5 ${
                    open ? 'bg-white border-violet-200' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      open ? 'bg-violet-100 text-violet-700' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {open ? <BookOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {open
                        ? `${log.title} (${log.source})`
                        : `Catatan #${String(log.number).padStart(2, '0')} — Terkunci`}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-600 leading-relaxed">
                      {open ? log.archive_text : `Petunjuk: ${log.unlock_hint}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
