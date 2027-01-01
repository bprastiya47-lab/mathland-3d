export type StickerCategory = 'hewan' | 'bentuk';

export interface StickerDef {
  id: string;
  order: number;
  name: string;
  category: StickerCategory;
  accentColor: string;
  bgTint: string;
  fact: string;
}

export interface PetGrowthStage {
  stage: number;
  minSessions: number;
  title: string;
  subtitle: string;
  description: string;
}

export interface RoomItemVisualMeta {
  itemId: string;
  slot: 'ceiling' | 'wall' | 'window' | 'shelf' | 'pedestal' | 'air' | 'si0';
  shortLabel: string;
}

export const STICKER_CATALOG: StickerDef[] = [
  {
    id: 'stk_kucing_pulau',
    order: 1,
    name: 'Kucing Pulau',
    category: 'hewan',
    accentColor: '#F59E0B',
    bgTint: '#FEF3C7',
    fact: 'Kucing punya 2 kumis simetris di kiri dan kanan wajahnya.',
  },
  {
    id: 'stk_lingkaran_surya',
    order: 2,
    name: 'Lingkaran Surya',
    category: 'bentuk',
    accentColor: '#EA580C',
    bgTint: '#FFEDD5',
    fact: 'Lingkaran tidak memiliki sudut tajam dan jarak tepinya selalu sama dari pusat.',
  },
  {
    id: 'stk_penguin_adil',
    order: 3,
    name: 'Penguin Adil',
    category: 'hewan',
    accentColor: '#0284C7',
    bgTint: '#E0F2FE',
    fact: 'Penguin di Desa Angka suka membagi ikan sama rata kepada setiap temannya.',
  },
  {
    id: 'stk_segitiga_layar',
    order: 4,
    name: 'Segitiga Layar',
    category: 'bentuk',
    accentColor: '#16A34A',
    bgTint: '#DCFCE7',
    fact: 'Segitiga memiliki tepat 3 sisi dan 3 titik sudut.',
  },
  {
    id: 'stk_katak_lompat',
    order: 5,
    name: 'Katak Garis Bilangan',
    category: 'hewan',
    accentColor: '#15803D',
    bgTint: '#DCFCE7',
    fact: 'Katak melompat maju untuk penjumlahan dan mundur untuk pengurangan.',
  },
  {
    id: 'stk_persegi_kayu',
    order: 6,
    name: 'Persegi Kayu',
    category: 'bentuk',
    accentColor: '#D97706',
    bgTint: '#FEF3C7',
    fact: 'Persegi memiliki 4 sisi yang sama panjang dan 4 sudut siku-siku.',
  },
  {
    id: 'stk_kupu_pastel',
    order: 7,
    name: 'Kupu-Kupu Pastel',
    category: 'hewan',
    accentColor: '#EC4899',
    bgTint: '#FCE7F3',
    fact: 'Sayap kiri dan sayap kanan kupu-kupu memiliki pola simetri yang serasi.',
  },
  {
    id: 'stk_kubus_angka',
    order: 8,
    name: 'Kubus Angka',
    category: 'bentuk',
    accentColor: '#2563EB',
    bgTint: '#DBEAFE',
    fact: 'Kubus adalah bangun ruang dengan 6 sisi persegi yang semuanya sama besar.',
  },
  {
    id: 'stk_burung_biru',
    order: 9,
    name: 'Burung Biru Ceria',
    category: 'hewan',
    accentColor: '#0EA5E9',
    bgTint: '#E0F2FE',
    fact: 'Burung biru berkicau mengikuti pola nada A-B-A-B di Menara Logika.',
  },
  {
    id: 'stk_tabung_mercusuar',
    order: 10,
    name: 'Tabung Mercusuar',
    category: 'bentuk',
    accentColor: '#DC2626',
    bgTint: '#FEE2E2',
    fact: 'Tabung mempunyai alas dan tutup berbentuk lingkaran yang sejajar.',
  },
  {
    id: 'stk_kurakura_teluk',
    order: 11,
    name: 'Kura-Kura Teluk',
    category: 'hewan',
    accentColor: '#0D9488',
    bgTint: '#CCFBF1',
    fact: 'Tempurung kura-kura tersusun dari kepingan segi enam yang rapi.',
  },
  {
    id: 'stk_kerucut_pesta',
    order: 12,
    name: 'Kerucut Pesta',
    category: 'bentuk',
    accentColor: '#9333EA',
    bgTint: '#F3E8FF',
    fact: 'Kerucut memiliki 1 alas berbentuk lingkaran dan 1 titik puncak di atas.',
  },
  {
    id: 'stk_kunang_emas',
    order: 13,
    name: 'Kunang-Kunang Emas',
    category: 'hewan',
    accentColor: '#CA8A04',
    bgTint: '#FEF9C3',
    fact: 'Kunang-kunang menerangi jalur jembatan pulau saat malam hari tiba.',
  },
  {
    id: 'stk_bola_harmoni',
    order: 14,
    name: 'Bola Harmoni',
    category: 'bentuk',
    accentColor: '#E11D48',
    bgTint: '#FFE4E6',
    fact: 'Bola adalah bangun ruang melengkung sempurna tanpa sudut tajam.',
  },
  {
    id: 'stk_rubah_menara',
    order: 15,
    name: 'Rubah Menara',
    category: 'hewan',
    accentColor: '#EA580C',
    bgTint: '#FFEDD5',
    fact: 'Rubah menara pandai menimbang beban kiri dan kanan agar sama berat.',
  },
  {
    id: 'stk_prisma_kristal',
    order: 16,
    name: 'Prisma Kristal',
    category: 'bentuk',
    accentColor: '#7C3AED',
    bgTint: '#EDE9FE',
    fact: 'Prisma segitiga memiliki alas dan atap segitiga yang kongruen.',
  },
  {
    id: 'stk_lumba_teluk',
    order: 17,
    name: 'Lumba-Lumba Teluk',
    category: 'hewan',
    accentColor: '#0284C7',
    bgTint: '#E0F2FE',
    fact: 'Lumba-lumba berenang menemani Kapal Selam Bentuk di Teluk Geometri.',
  },
  {
    id: 'stk_segilima_emas',
    order: 18,
    name: 'Segilima Emas',
    category: 'bentuk',
    accentColor: '#D97706',
    bgTint: '#FEF3C7',
    fact: 'Segilima atau pentagon memiliki 5 sisi lurus dan 5 titik sudut.',
  },
  {
    id: 'stk_naga_origami',
    order: 19,
    name: 'Naga Kertas Origami',
    category: 'hewan',
    accentColor: '#059669',
    bgTint: '#D1FAE5',
    fact: 'Origami terbentuk dari lipatan geometri simetris yang presisi.',
  },
  {
    id: 'stk_bintang_mathland',
    order: 20,
    name: 'Bintang Harmoni',
    category: 'bentuk',
    accentColor: '#EAB308',
    bgTint: '#FEF9C3',
    fact: 'Bintang Harmoni adalah simbol ketekunan belajar anak di Pulau MathLand.',
  },
];

export const PET_GROWTH_STAGES: PetGrowthStage[] = [
  {
    stage: 1,
    minSessions: 0,
    title: 'Telur Kayu Hangat',
    subtitle: 'Tahap 1 dari 5',
    description: 'Tuki sedang beristirahat hangat di sarangnya. Selesaikan 2 sesi latihan untuk menetas.',
  },
  {
    stage: 2,
    minSessions: 2,
    title: 'Tuki si Tukik Kecil',
    subtitle: 'Tahap 2 dari 5',
    description: 'Tuki sudah menetas dengan tempurung kayu polos dan sangat senang melihatmu belajar.',
  },
  {
    stage: 3,
    minSessions: 5,
    title: 'Tuki si Kura-Kura Lincah',
    subtitle: 'Tahap 3 dari 5',
    description: 'Tuki memakai syal merah ceria dan tempurungnya mulai muncul motif segi enam.',
  },
  {
    stage: 4,
    minSessions: 9,
    title: 'Tuki si Penjaga Teluk',
    subtitle: 'Tahap 4 dari 5',
    description: 'Tuki tumbuh semakin kuat dengan lencana bintang dan cahaya ramah di tempurungnya.',
  },
  {
    stage: 5,
    minSessions: 15,
    title: 'Tuki si Wali Harmoni',
    subtitle: 'Tahap 5 dari 5',
    description: 'Tuki mencapai wujud paling megah sebagai sahabat belajar sejati di Kamar Si 0.',
  },
];

export const ROOM_ITEM_VISUALS: Record<string, RoomItemVisualMeta> = {
  acc_ribbon_bow: { itemId: 'acc_ribbon_bow', slot: 'si0', shortLabel: 'Pita Kepala Si 0' },
  acc_star_glasses: { itemId: 'acc_star_glasses', slot: 'si0', shortLabel: 'Kacamata Bintang Si 0' },
  acc_chef_hat: { itemId: 'acc_chef_hat', slot: 'si0', shortLabel: 'Topi Koki Si 0' },
  acc_explorer_hat: { itemId: 'acc_explorer_hat', slot: 'si0', shortLabel: 'Topi Penjelajah Si 0' },
  acc_golden_crown: { itemId: 'acc_golden_crown', slot: 'si0', shortLabel: 'Mahkota Emas Si 0' },
  dec_desa_lanterns: { itemId: 'dec_desa_lanterns', slot: 'ceiling', shortLabel: 'Lampion Gantung' },
  dec_menara_banners: { itemId: 'dec_menara_banners', slot: 'wall', shortLabel: 'Bendera Dinding' },
  dec_teluk_lighthouse: { itemId: 'dec_teluk_lighthouse', slot: 'shelf', shortLabel: 'Mercusuar Rak Kayu' },
  dec_pasar_pinwheels: { itemId: 'dec_pasar_pinwheels', slot: 'window', shortLabel: 'Kincir Ambang Jendela' },
  dec_island_fireworks_arch: { itemId: 'dec_island_fireworks_arch', slot: 'pedestal', shortLabel: 'Gapura Mini Meja' },
  comp_butterfly: { itemId: 'comp_butterfly', slot: 'air', shortLabel: 'Kupu-Kupu Kamar' },
  comp_bluebird: { itemId: 'comp_bluebird', slot: 'air', shortLabel: 'Burung Biru Kamar' },
  comp_firefly: { itemId: 'comp_firefly', slot: 'air', shortLabel: 'Kunang-Kunang Kamar' },
  comp_mini_paper_dragon: { itemId: 'comp_mini_paper_dragon', slot: 'air', shortLabel: 'Naga Kertas Kamar' },
};

export function getStickerById(id: string | null | undefined): StickerDef | null {
  if (!id) return null;
  return STICKER_CATALOG.find((s) => s.id === id) ?? null;
}
