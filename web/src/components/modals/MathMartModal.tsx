import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  Check,
  Coins,
  Crown,
  Gift,
  Lock,
  ScrollText,
  Sparkles,
  Star,
  Store,
  Ticket,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

type TabKey =
  | 'si0_accessory'
  | 'district_decoration'
  | 'floating_companion'
  | 'parent_teacher_voucher'
  | 'missions'
  | 'badges';

const TABS: { key: TabKey; label: string; icon: typeof Store }[] = [
  { key: 'si0_accessory', label: 'Aksesori Si 0', icon: Crown },
  { key: 'district_decoration', label: 'Dekorasi', icon: Sparkles },
  { key: 'floating_companion', label: 'Pendamping', icon: Gift },
  { key: 'parent_teacher_voucher', label: 'Voucher', icon: Ticket },
  { key: 'missions', label: 'Misi Harian', icon: ScrollText },
  { key: 'badges', label: 'Lencana', icon: Award },
];

const TIER_LABELS: Record<string, string> = {
  quick_win: 'Cepat · 1 sesi',
  short_term_goal: 'Menabung · 2 sesi',
  medium_savings_goal: 'Target Sedang · 3 sesi',
  grand_milestone: 'Hadiah Besar · 5+ sesi',
};

export function MathMartModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const shopCatalog = useGameStore((s) => s.shopCatalog);
  const purchaseShopItem = useGameStore((s) => s.purchaseShopItem);
  const equipShopItem = useGameStore((s) => s.equipShopItem);
  const claimDailyMission = useGameStore((s) => s.claimDailyMission);

  const [tab, setTab] = useState<TabKey>('si0_accessory');
  const [feedback, setFeedback] = useState(
    'Bintang adalah tanda kemajuanmu dan tidak pernah berkurang. Gunakan Koin di MathMart!'
  );

  const isOpen = activeModal === 'mathmart' && snapshot !== null;
  if (!isOpen || !snapshot) return null;

  const owned = new Set(snapshot.owned_items);
  const loadout = snapshot.loadout;
  const placed = new Set(loadout.placed_decorations);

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
          className="clay-card w-full max-w-4xl max-h-[86vh] flex flex-col rounded-3xl p-5 sm:p-6 text-slate-900"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-amber-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-orange-100 flex items-center justify-center">
                <Store className="w-6 h-6 text-orange-600" />
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-950">
                MathMart — Kios Si 0
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-yellow-300">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span>{snapshot.total_stars}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-amber-300">
                <Coins className="w-4 h-4 text-amber-400" />
                <span>{snapshot.coins} Koin</span>
              </div>
              <button
                onClick={() => openModal(null)}
                className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 text-sm font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Tutup</span>
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-white shadow'
                      : 'bg-white border border-amber-200 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Gentle Feedback Strip */}
          <div className="mt-3 rounded-2xl bg-amber-100/90 border border-amber-300 px-4 py-2 text-xs sm:text-sm font-bold text-amber-950">
            {feedback}
          </div>

          {/* Scrollable List */}
          <div className="cozy-scroll mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1">
            {tab === 'missions' &&
              snapshot.daily_missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / Math.max(m.target, 1)) * 100));
                const ready = m.progress >= m.target && !m.claimed;
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border-2 border-amber-100 p-4 shadow-sm"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="font-display text-base font-bold text-slate-900">
                        {m.title} ({m.progress}/{m.target})
                      </div>
                      <p className="text-xs font-semibold text-slate-600">{m.description}</p>
                      <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      disabled={!ready}
                      onClick={() => {
                        const r = claimDailyMission(m.id);
                        setFeedback(r.message);
                      }}
                      className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold transition ${
                        m.claimed
                          ? 'bg-slate-200 text-slate-500 cursor-default'
                          : ready
                          ? 'bg-amber-500 hover:bg-amber-400 text-white shadow cursor-pointer'
                          : 'bg-slate-100 text-slate-500 cursor-default'
                      }`}
                    >
                      {m.claimed ? <Check className="w-4 h-4" /> : <Coins className="w-4 h-4" />}
                      <span>
                        {m.claimed ? 'Diklaim' : ready ? `Klaim +${m.reward_coins}` : `Hadiah ${m.reward_coins}`}
                      </span>
                    </button>
                  </div>
                );
              })}

            {tab === 'badges' &&
              snapshot.badges.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 ${
                    b.unlocked
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-slate-100 border-slate-200 opacity-80'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      b.unlocked ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-600'
                    }`}
                  >
                    {b.unlocked ? <Check className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-display text-base font-bold text-slate-900">
                      {b.title}{' '}
                      <span className="text-xs font-extrabold text-amber-700">
                        (+{b.bonus_coins} Koin)
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600">{b.description}</p>
                  </div>
                </div>
              ))}

            {tab !== 'missions' &&
              tab !== 'badges' &&
              shopCatalog
                .filter((item) => item.category === tab)
                .map((item) => {
                  const isOwned = owned.has(item.id);
                  const isEquipped =
                    loadout.si0_accessory === item.id ||
                    loadout.floating_companion === item.id ||
                    placed.has(item.id);
                  const count = snapshot.voucher_inventory[item.id] ?? 0;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border-2 border-amber-100 p-4 shadow-sm"
                    >
                      <div className="flex-1 min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-slate-900">
                            {item.name}
                          </span>
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                            {TIER_LABELS[item.savings_tier] ?? 'Koleksi'}
                          </span>
                          {item.is_consumable && count > 0 && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                              Dimiliki: {count}x
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-600">
                          {item.description}
                        </p>
                      </div>

                      {isOwned && !item.is_consumable ? (
                        <button
                          onClick={() => {
                            const r = equipShopItem(item.id);
                            setFeedback(r.message);
                          }}
                          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold cursor-pointer transition ${
                            isEquipped
                              ? 'bg-emerald-500 text-white shadow'
                              : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          <span>{isEquipped ? 'Terpasang' : 'Pasang di 3D'}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            const r = purchaseShopItem(item.id);
                            setFeedback(r.message);
                          }}
                          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold cursor-pointer transition ${
                            snapshot.coins >= item.price_coins
                              ? 'bg-amber-500 hover:bg-amber-400 text-white shadow'
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          }`}
                        >
                          <Coins className="w-4 h-4" />
                          <span>Beli · {item.price_coins}</span>
                        </button>
                      )}
                    </div>
                  );
                })}

            {tab === 'parent_teacher_voucher' && snapshot.voucher_codes.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
                  Kode Voucher Aktif (Tunjukkan ke Orang Tua / Guru):
                </div>
                {snapshot.voucher_codes.map((v, idx) => (
                  <div
                    key={`${v.code}-${idx}`}
                    className="rounded-xl bg-emerald-50 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-900"
                  >
                    {v.item_name} — Kode: <span className="font-mono font-extrabold">{v.code}</span>{' '}
                    ({v.issued_date})
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
