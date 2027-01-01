import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookCheck,
  CheckCircle2,
  CircleDashed,
  Clock,
  ShieldCheck,
  Star,
  Target,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { DistrictSlug } from '../../types/game';

type DistrictFilter = 'all' | DistrictSlug;
type MasteryState = 'mastered' | 'practice' | 'unstarted';

interface TopicReportRow {
  id: string;
  title: string;
  subtitle: string;
  districtId: DistrictSlug;
  districtName: string;
  sessions: number;
  bestStars: number;
  accuracyPercent: number | null;
  mastery: MasteryState;
}

const DISTRICT_FILTERS: { id: DistrictFilter; label: string }[] = [
  { id: 'all', label: 'Semua Topik' },
  { id: 'desa_angka', label: 'Desa Angka' },
  { id: 'menara_logika', label: 'Menara Logika' },
  { id: 'teluk_geometri', label: 'Teluk Geometri' },
  { id: 'pasar_dunia_nyata', label: 'Pasar Dunia Nyata' },
];

export function ParentDashboardModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const districts = useGameStore((s) => s.districts);
  const extras = useGameStore((s) => s.extras);

  const [filter, setFilter] = useState<DistrictFilter>('all');

  const rows = useMemo<TopicReportRow[]>(() => {
    if (!snapshot) return [];
    const list: TopicReportRow[] = [];
    for (const d of districts) {
      const districtSlug = (d.slug ?? d.id) as DistrictSlug;
      for (const g of d.minigames) {
        const stat = extras.topicStats[g.id];
        const wasmStars = snapshot.best_stars_by_game[g.id] ?? 0;
        const bestStars = Math.max(wasmStars, stat?.bestStars ?? 0);
        const sessions = stat?.sessions ?? (bestStars > 0 ? 1 : 0);
        const attempts = stat?.totalAttempts ?? 0;
        const accuracyPercent =
          attempts > 0 ? Math.round(((stat?.correctAnswers ?? 0) / attempts) * 100) : null;

        let mastery: MasteryState = 'unstarted';
        if (sessions > 0 || bestStars > 0) {
          mastery = bestStars >= 3 ? 'mastered' : 'practice';
        }

        list.push({
          id: g.id,
          title: g.short_tagline || g.name,
          subtitle: g.name,
          districtId: districtSlug,
          districtName: d.name,
          sessions,
          bestStars,
          accuracyPercent,
          mastery,
        });
      }
    }
    return list;
  }, [districts, extras.topicStats, snapshot]);

  if (activeModal !== 'parent' || !snapshot) return null;

  const masteredTopics = rows.filter((r) => r.mastery === 'mastered');
  const practiceTopics = rows.filter((r) => r.mastery === 'practice');
  const visibleRows = filter === 'all' ? rows : rows.filter((r) => r.districtId === filter);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => openModal(null)}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-50 border border-slate-200 shadow-2xl p-5 sm:p-6 text-slate-900"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-sky-700" />
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  Layar Orang Tua: Perkembangan Belajar
                </h2>
                <p className="text-xs font-semibold text-slate-600">
                  Kelas aktif: Kelas {snapshot.selected_grade} · {rows.length} topik matematika
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openModal(null)}
              className="min-h-[44px] flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-bold cursor-pointer transition"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>

          <div className="cozy-scroll mt-4 flex-1 overflow-y-auto space-y-5 pr-1">
            {/* Local-Only Privacy Notice */}
            <div className="flex items-start gap-2.5 rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 text-xs sm:text-sm font-semibold text-sky-950">
              <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                Semua data perkembangan belajar hanya disimpan secara lokal di perangkat ini dan tidak dikirim ke server atau pihak mana pun.
              </span>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-slate-500">Total Sesi Selesai</div>
                <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {extras.completedSessions}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-slate-500">Total Bintang</div>
                <div className="font-display text-2xl font-bold text-amber-600 mt-1 tabular-nums">
                  {snapshot.total_stars}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-slate-500">Sudah Dikuasai</div>
                <div className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {masteredTopics.length} topik
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-slate-500">Perlu Latihan</div>
                <div className="font-display text-2xl font-bold text-orange-600 mt-1 tabular-nums">
                  {practiceTopics.length} topik
                </div>
              </div>
            </div>

            {/* Mastered vs Needs Practice Highlights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white border border-emerald-200 p-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Topik Sudah Dikuasai (3 Bintang)</span>
                </div>
                {masteredTopics.length > 0 ? (
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-2 leading-relaxed">
                    {masteredTopics.map((t) => t.title).join(', ')}.
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-2">
                    Belum ada topik dengan 3 bintang penuh. Ajak anak bermain santai untuk mengumpulkannya.
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-orange-200 p-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-orange-900">
                  <Target className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Topik Perlu Latihan Tambahan</span>
                </div>
                {practiceTopics.length > 0 ? (
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-2 leading-relaxed">
                    {practiceTopics.map((t) => `${t.title} (${t.bestStars} bintang)`).join(', ')}.
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-2">
                    Semua topik yang sudah dicoba telah meraih 3 bintang, atau anak belum mencoba topik baru.
                  </p>
                )}
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <BookCheck className="w-4 h-4 text-sky-700" />
                <span>Rincian Per Topik</span>
              </div>
              <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-xl">
                {DISTRICT_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                      filter === f.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Per-Topic Table */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600">
                      <th className="py-3 px-4 font-bold">Topik</th>
                      <th className="py-3 px-3 font-bold">Distrik</th>
                      <th className="py-3 px-3 font-bold text-right">Sesi</th>
                      <th className="py-3 px-3 font-bold">Bintang Terbaik</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{row.title}</div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            {row.subtitle}
                            {row.accuracyPercent !== null ? ` · Ketepatan ${row.accuracyPercent}%` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold text-slate-600">
                          {row.districtName}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-800 tabular-nums">
                          {row.sessions}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 tabular-nums">
                            <div className="flex items-center gap-0.5">
                              {[0, 1, 2].map((i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${
                                    i < row.bestStars
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-slate-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-bold text-slate-700">
                              {row.bestStars}/3
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {row.mastery === 'mastered' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>Sudah Dikuasai</span>
                            </span>
                          ) : row.mastery === 'practice' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700">
                              <Clock className="w-4 h-4 shrink-0" />
                              <span>Perlu Latihan</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                              <CircleDashed className="w-4 h-4 shrink-0" />
                              <span>Belum Dicoba</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
