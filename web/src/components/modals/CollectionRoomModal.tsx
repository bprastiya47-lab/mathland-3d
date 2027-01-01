import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookImage, Check, Heart, Home, Lock, ShoppingBag, Sparkles, X } from 'lucide-react';
import { ROOM_ITEM_VISUALS, STICKER_CATALOG, type StickerDef } from '../../data/extrasCatalog';
import { getPetStage } from '../../systems/extrasStorage';
import { useGameStore } from '../../store/useGameStore';
import { RoomDiorama } from '../ui/RoomDiorama';
import { StickerIllustration } from '../ui/StickerIllustration';

type CollectionTab = 'room' | 'album';

export function CollectionRoomModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const shopCatalog = useGameStore((s) => s.shopCatalog);
  const timePhase = useGameStore((s) => s.timePhase);
  const extras = useGameStore((s) => s.extras);
  const toggleRoomPlacement = useGameStore((s) => s.toggleRoomPlacement);
  const equipShopItem = useGameStore((s) => s.equipShopItem);
  const patRoomPet = useGameStore((s) => s.patRoomPet);

  const [tab, setTab] = useState<CollectionTab>('room');
  const [selectedSticker, setSelectedSticker] = useState<StickerDef | null>(STICKER_CATALOG[0]);
  const [petPulse, setPetPulse] = useState(false);
  const [roomNote, setRoomNote] = useState(
    'Pilih barang yang sudah kamu beli di MathMart untuk menghias Kamar Si 0.'
  );

  useEffect(() => {
    if (activeModal === 'album') setTab('album');
    else if (activeModal === 'room') setTab('room');
  }, [activeModal]);

  const isOpen = (activeModal === 'room' || activeModal === 'album') && snapshot !== null;
  if (!isOpen || !snapshot) return null;

  const ownedSet = new Set(snapshot.owned_items);
  const placedSet = new Set(extras.roomPlacedItemIds);
  const unlockedStickerSet = new Set(extras.unlockedStickerIds);
  const petInfo = getPetStage(extras.completedSessions);

  // Barang MathMart yang cocok dipajang atau dipakai di Kamar Si 0 (non-voucher)
  const roomEligibleItems = shopCatalog.filter(
    (item) => item.category !== 'parent_teacher_voucher' && ROOM_ITEM_VISUALS[item.id]
  );

  const handlePatPet = () => {
    patRoomPet();
    setPetPulse(true);
    setRoomNote(`${extras.petNickname} senang sekali disapa! Ia selalu sehat dan terus tumbuh saat kamu menyelesaikan sesi belajar.`);
    window.setTimeout(() => setPetPulse(false), 380);
  };

  const handleToggleItem = (itemId: string, category: string) => {
    const res = toggleRoomPlacement(itemId);
    if (res.ok && res.placed && category === 'si0_accessory') {
      equipShopItem(itemId);
    }
    setRoomNote(res.message);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => openModal(null)}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="clay-card !border-amber-400 w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl p-4 sm:p-6 text-slate-900"
        >
          {/* Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-amber-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center">
                {tab === 'room' ? (
                  <Home className="w-5 h-5 text-amber-700" />
                ) : (
                  <BookImage className="w-5 h-5 text-amber-700" />
                )}
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-950">
                  {tab === 'room' ? 'Kamar Si 0 & Sahabat Peliharaan' : 'Album Stiker Hewan & Bentuk'}
                </h2>
                <p className="text-xs font-bold text-slate-600">
                  {tab === 'room'
                    ? `${extras.roomPlacedItemIds.length} hiasan terpasang · ${extras.completedSessions} sesi selesai`
                    : `${extras.unlockedStickerIds.length} / ${STICKER_CATALOG.length} stiker terbuka berurutan`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-amber-100 rounded-xl border border-amber-300">
                <button
                  type="button"
                  onClick={() => setTab('room')}
                  className={`min-h-[40px] flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap ${
                    tab === 'room'
                      ? 'bg-amber-500 text-amber-950 shadow-sm'
                      : 'text-amber-900 hover:bg-amber-200/60'
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>Kamar Si 0</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('album')}
                  className={`min-h-[40px] flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap ${
                    tab === 'album'
                      ? 'bg-amber-500 text-amber-950 shadow-sm'
                      : 'text-amber-900 hover:bg-amber-200/60'
                  }`}
                >
                  <BookImage className="w-4 h-4 shrink-0" />
                  <span>Album Stiker</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => openModal(null)}
                className="min-h-[44px] flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2 text-sm font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Tutup</span>
              </button>
            </div>
          </div>

          {tab === 'room' ? (
            <div className="cozy-scroll mt-4 flex-1 overflow-y-auto pr-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: Interactive Room & Pet Growth */}
              <div className="lg:col-span-7 space-y-3">
                <RoomDiorama
                  timePhase={timePhase}
                  equippedAccessoryId={snapshot.loadout.si0_accessory}
                  placedItemIds={extras.roomPlacedItemIds}
                  petStage={petInfo.current.stage}
                  petName={extras.petNickname}
                  happyPulse={petPulse}
                  onPatPet={handlePatPet}
                />

                {/* Pet Growth Card */}
                <div className="rounded-2xl bg-white border-2 border-emerald-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-emerald-700">
                        {petInfo.current.subtitle}
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        {petInfo.current.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handlePatPet}
                      className="min-h-[44px] flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-emerald-950 px-4 py-2 text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-emerald-950/20" />
                      <span>Sapa {extras.petNickname}</span>
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1.5">
                    {petInfo.current.description}
                  </p>

                  {/* Growth bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                      <span>Pertumbuhan dari sesi selesai: {extras.completedSessions} sesi</span>
                      <span>
                        {petInfo.next
                          ? `${petInfo.sessionsRemaining} sesi lagi ke ${petInfo.next.title}`
                          : 'Tahap tertinggi tercapai'}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-emerald-100 overflow-hidden border border-emerald-200">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${petInfo.progressPercent}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-bold text-emerald-800/80 mt-1.5">
                      Sahabat peliharaan tidak pernah sakit, mati, atau mengecil meskipun kamu beristirahat.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Owned MathMart Room Items */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="rounded-2xl bg-amber-100/90 border border-amber-300 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                  {roomNote}
                </div>

                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-amber-950">
                    Barang MathMart untuk Kamar
                  </h3>
                  <button
                    type="button"
                    onClick={() => openModal('mathmart')}
                    className="flex items-center gap-1 rounded-full bg-orange-500 hover:bg-orange-400 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer transition"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Buka MathMart</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {roomEligibleItems.map((item) => {
                    const owned = ownedSet.has(item.id);
                    const placed = placedSet.has(item.id);
                    const meta = ROOM_ITEM_VISUALS[item.id];
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 p-3 transition ${
                          owned ? 'bg-white border-amber-200' : 'bg-slate-100/90 border-slate-200 opacity-85'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-slate-900 truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] font-bold text-slate-500 truncate">
                            {meta.shortLabel}
                            {!owned ? ` · ${item.price_coins} Koin di MathMart` : ''}
                          </div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => handleToggleItem(item.id, item.category)}
                            className={`min-h-[40px] shrink-0 flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold cursor-pointer transition ${
                              placed
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-amber-400 hover:bg-amber-300 text-amber-950'
                            }`}
                          >
                            {placed ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{placed ? 'Terpasang' : 'Pasang'}</span>
                          </button>
                        ) : (
                          <span className="shrink-0 flex items-center gap-1 text-[11px] font-bold text-slate-500">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Belum dibeli</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Tab 2: Album Stiker Hewan & Bentuk */
            <div className="cozy-scroll mt-4 flex-1 overflow-y-auto pr-1 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border-2 border-amber-200 p-3.5">
                <div className="text-xs sm:text-sm font-bold text-slate-700">
                  Selesaikan 1 sesi mini-game mana saja untuk membuka 1 stiker baru secara berurutan.
                </div>
                <div className="text-sm font-extrabold text-amber-900 tabular-nums">
                  {extras.unlockedStickerIds.length} / {STICKER_CATALOG.length} Stiker
                </div>
              </div>

              {/* Detail Preview Banner for Selected Sticker */}
              {selectedSticker && (
                <div
                  className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border-2 border-amber-300 p-4"
                  style={{
                    backgroundColor: unlockedStickerSet.has(selectedSticker.id)
                      ? selectedSticker.bgTint
                      : '#F1F5F9',
                  }}
                >
                  <div className="w-20 h-20 rounded-2xl bg-white/90 border border-amber-200 flex items-center justify-center shrink-0">
                    <StickerIllustration
                      stickerId={selectedSticker.id}
                      locked={!unlockedStickerSet.has(selectedSticker.id)}
                      className="w-16 h-16"
                    />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="text-xs font-bold text-slate-600">
                      Stiker #{String(selectedSticker.order).padStart(2, '0')} ·{' '}
                      {selectedSticker.category === 'hewan' ? 'Hewan Pulau' : 'Bentuk Geometri'}
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {unlockedStickerSet.has(selectedSticker.id)
                        ? selectedSticker.name
                        : `Terkunci (Sesi ke-${selectedSticker.order})`}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
                      {unlockedStickerSet.has(selectedSticker.id)
                        ? selectedSticker.fact
                        : `Selesaikan ${Math.max(
                            1,
                            selectedSticker.order - extras.completedSessions
                          )} sesi lagi untuk membuka stiker ini.`}
                    </p>
                  </div>
                </div>
              )}

              {/* Fixed-Order Sticker Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {STICKER_CATALOG.map((stk) => {
                  const unlocked = unlockedStickerSet.has(stk.id);
                  const selected = selectedSticker?.id === stk.id;
                  return (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() => setSelectedSticker(stk)}
                      className={`flex flex-col items-center rounded-2xl border-2 p-3 text-center transition cursor-pointer ${
                        selected ? 'ring-2 ring-amber-500' : ''
                      } ${
                        unlocked
                          ? 'bg-white border-amber-200 hover:border-amber-400'
                          : 'bg-slate-100 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 tabular-nums mb-1">
                        <span>#{String(stk.order).padStart(2, '0')}</span>
                        <span>{stk.category === 'hewan' ? 'Hewan' : 'Bentuk'}</span>
                      </div>
                      <div
                        className="w-16 h-16 rounded-xl flex items-center justify-center mb-1.5"
                        style={{ backgroundColor: unlocked ? stk.bgTint : '#E2E8F0' }}
                      >
                        <StickerIllustration stickerId={stk.id} locked={!unlocked} className="w-14 h-14" />
                      </div>
                      <div className="font-display text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                        {unlocked ? stk.name : 'Belum Terbuka'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
