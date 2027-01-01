import type { DialogueLine, NpcId, StoryState } from '../types/game';
import { NPC_HOME_POSITIONS } from '../world/islandNav';

export interface NpcProfile {
  id: NpcId;
  displayName: string;
  role: string;
  homePos: [number, number, number];
  bodyColor: string;
  hatColor: string;
  accentColor: string;
}

export const NPC_PROFILES: Record<NpcId, NpcProfile> = {
  arsiparis: {
    id: 'arsiparis',
    displayName: 'Arsiparis',
    role: 'Penjaga Kronik Pusat',
    homePos: NPC_HOME_POSITIONS.arsiparis,
    bodyColor: '#6366F1',
    hatColor: '#FACC15',
    accentColor: '#C4B5FD',
  },
  si1: {
    id: 'si1',
    displayName: 'Si 1',
    role: 'Pionir Desa Angka',
    homePos: NPC_HOME_POSITIONS.si1,
    bodyColor: '#22C55E',
    hatColor: '#B45309',
    accentColor: '#86EFAC',
  },
  penjaga_menara: {
    id: 'penjaga_menara',
    displayName: 'Penjaga Menara',
    role: 'Ahli Pola & Timbangan',
    homePos: NPC_HOME_POSITIONS.penjaga_menara,
    bodyColor: '#8B5CF6',
    hatColor: '#FEF3C7',
    accentColor: '#DDD6FE',
  },
  si9: {
    id: 'si9',
    displayName: 'Si 9',
    role: 'Pemimpin Dewan Pilar',
    homePos: NPC_HOME_POSITIONS.si9,
    bodyColor: '#0EA5E9',
    hatColor: '#FDE68A',
    accentColor: '#7DD3FC',
  },
  pedagang_pasar: {
    id: 'pedagang_pasar',
    displayName: 'Pedagang Pasar',
    role: 'Sahabat Pasar Dunia Nyata',
    homePos: NPC_HOME_POSITIONS.pedagang_pasar,
    bodyColor: '#F97316',
    hatColor: '#F472B6',
    accentColor: '#FED7AA',
  },
};

export interface NpcDialogueResolution {
  key: string;
  label: string;
  offerDuelId?: string;
  offerAct4Moral?: boolean;
  marker: 'none' | 'new' | 'progress';
}

/**
 * Resolves exact dialogue key, actions, and quest marker for each NPC
 * based on snapshot.story.defeated_duels and act4_moral_choice.
 */
export function resolveNpcDialogue(npcId: NpcId, story?: StoryState): NpcDialogueResolution {
  const crystals = story?.crystals_unlocked ?? [false, false, false, false];
  const all4Crystals = crystals.slice(0, 4).every(Boolean);
  const defeated = story?.defeated_duels ?? [];
  const moral = story?.act4_moral_choice ?? 'undecided';

  switch (npcId) {
    case 'arsiparis':
      if (all4Crystals && !defeated.includes('absolute_null')) {
        return {
          key: 'epilogue_pre_duel',
          label: 'Bicara dengan Arsiparis (Final Duel!)',
          offerDuelId: 'absolute_null',
          marker: 'new',
        };
      }
      return {
        key: 'npc_arsiparis',
        label: 'Bicara dengan Arsiparis',
        marker: all4Crystals ? 'none' : 'progress',
      };

    case 'si1':
      if (!defeated.includes('si1_rival')) {
        return {
          key: 'act1_intro',
          label: 'Bicara dengan Si 1 (Desa Angka)',
          offerDuelId: 'si1_rival',
          marker: 'new',
        };
      }
      return {
        key: 'npc_si1',
        label: 'Bicara dengan Si 1',
        marker: 'none',
      };

    case 'penjaga_menara':
      if (!defeated.includes('shadow_scale')) {
        return {
          key: 'act2_intro',
          label: 'Bicara dengan Penjaga Menara',
          offerDuelId: 'shadow_scale',
          marker: 'new',
        };
      }
      return {
        key: 'npc_penjaga_menara',
        label: 'Bicara dengan Penjaga Menara',
        marker: 'none',
      };

    case 'si9':
      if (!defeated.includes('si9_council')) {
        return {
          key: 'act3_intro',
          label: 'Bicara dengan Si 9 (Dewan Pilar)',
          offerDuelId: 'si9_council',
          marker: 'new',
        };
      }
      return {
        key: 'npc_si9',
        label: 'Bicara dengan Si 9',
        marker: 'none',
      };

    case 'pedagang_pasar':
      if (moral === 'undecided') {
        return {
          key: 'act4_intro',
          label: 'Bicara dengan Pedagang Pasar',
          offerAct4Moral: true,
          marker: 'new',
        };
      }
      if (!defeated.includes('market_mirror')) {
        return {
          key: 'act4_intro',
          label: 'Bicara dengan Pedagang Pasar',
          offerDuelId: 'market_mirror',
          marker: 'progress',
        };
      }
      return {
        key: 'npc_pedagang_pasar',
        label: 'Bicara dengan Pedagang Pasar',
        marker: 'none',
      };
  }
}

export const FALLBACK_DIALOGUE_LINE: DialogueLine = {
  speaker: 'Si 0',
  short_text: 'Halo! Maaf, catatan percakapan ini sedang dirapikan oleh Arsiparis. Yuk coba lagi sebentar!',
  full_text:
    'Tampaknya lembaran dialog ini belum tersambung dengan benar di Buku Kronik. Tenang, kita tetap bisa melanjutkan petualangan di Pulau MathLand!',
};

/** Branch: "Tanya tentang pulau" (minimal 3 lines per NPC, progress-aware) */
export const NPC_ISLAND_LORE_LINES: Record<NpcId, { early: DialogueLine[]; late: DialogueLine[] }> = {
  arsiparis: {
    early: [
      {
        speaker: 'Arsiparis',
        short_text: 'Pulau MathLand terhubung oleh 4 jembatan kayu menuju 4 distrik unik!',
        full_text:
          'Setiap jembatan dari Pusat Pulau mengarah ke satu pilar ilmu: Desa Angka, Menara Logika, Teluk Geometri, dan Pasar Dunia Nyata.',
      },
      {
        speaker: 'Arsiparis',
        short_text: 'Coba cari serpihan kristal ungu kecil di pinggir pulau untuk menambah Buku Kronik.',
        full_text:
          'Kepingan bercahaya itu adalah potongan ingatan lama sebelum Protokol Eliminasi Nol. Kumpulkan semuanya untuk membuka cerita penuh!',
      },
      {
        speaker: 'Arsiparis',
        short_text: 'Jam Raksasa di belakangku selalu berdetak mengikuti waktu aslimu di dunia nyata.',
        full_text:
          'Lihat langit pulau ini: saat pagi, siang, sore, atau malam tiba, warna laut dan lentera ikut berubah seperti dunia nyata.',
      },
    ],
    late: [
      {
        speaker: 'Arsiparis',
        short_text: 'Empat Kristal Harmoni sudah bersinar terang! Pulau kita kembali penuh warna.',
        full_text:
          'Sejak keempat kristal kembali menyatu di Titik Pusat, burung-burung laut dan kunang-kunang malam kembali menari di atas pulau.',
      },
      {
        speaker: 'Arsiparis',
        short_text: 'Buku Kronikmu makin lengkap! Pernahkah kamu mencoba Mode Lengkap di dialog ini?',
        full_text:
          'Di Mode Lengkap, setiap penduduk MathLand menceritakan kisah filosofis di balik angka nol dan keberanian belajar dari kesalahan.',
      },
      {
        speaker: 'Arsiparis',
        short_text: 'Festival MathLand selalu terbuka untukmu, pahlawan kecil kami!',
        full_text:
          'Kapan pun kamu ingin berlatih atau menikmati pemandangan laut dari puncak Menara, Pulau MathLand akan selalu menunggumu.',
      },
    ],
  },
  si1: {
    early: [
      {
        speaker: 'Si 1',
        short_text: 'Desa Angka punya sawah hijau dan jembatan kayu yang sedang kami perbaiki.',
        full_text:
          'Dulu setiap petak sawah dihitung berurutan dari 1, 2, 3... sampai kami sadar butuh angka 0 di depan saat mengukur ulang!',
      },
      {
        speaker: 'Si 1',
        short_text: 'Coba main Jembatan Angka atau Katak Garis Bilangan di distrikku!',
        full_text:
          'Di Jembatan Angka, setiap jawaban benar memasang satu papan kayu baru agar Si 0 bisa menyeberang dengan aman.',
      },
      {
        speaker: 'Si 1',
        short_text: 'Kupu-kupu suka hinggap di bunga Desa Angka saat siang cerah.',
        full_text:
          'Alam di pulau ini ikut senang setiap kali anak-anak mencoba berhitung tanpa rasa takut!',
      },
    ],
    late: [
      {
        speaker: 'Si 1',
        short_text: 'Sekarang Desa Angka terasa jauh lebih ceria sejak 1 dan 0 berteman!',
        full_text:
          'Lihat saja: ketika kita berdiri berdampingan, 1 dan 0 langsung menjadi 10, sepuluh kali lebih kuat dari sendiri!',
      },
      {
        speaker: 'Si 1',
        short_text: 'Penduduk desa sering melihat ikan melompat di dekat jembatan timur.',
        full_text:
          'Cobalah berjalan santai ke tepi pantai dan lihat ke laut, banyak kejutan kecil yang hidup di sekitar pulau.',
      },
      {
        speaker: 'Si 1',
        short_text: 'Kalau sudah dapat banyak koin dari Desa Angka, mampirlah ke Kios MathMart!',
        full_text:
          'Menabung koin untuk dekorasi Lampion Hangat akan membuat Desa Angka makin indah saat malam tiba.',
      },
    ],
  },
  penjaga_menara: {
    early: [
      {
        speaker: 'Penjaga Menara',
        short_text: 'Kincir angin di Menara Logika berputar mengikuti pola hembusan angin laut.',
        full_text:
          'Menara ini dibangun untuk menjaga keseimbangan semua pola di pulau. Tanpa titik tengah 0, poros timbangan sering miring.',
      },
      {
        speaker: 'Penjaga Menara',
        short_text: 'Di sini ada Kereta Pola, Lift Nilai Tempat, dan Brankas Kode!',
        full_text:
          'Setiap permainan melatih matamu melihat urutan tersembunyi dan nilai ratusan, puluhan, serta satuan.',
      },
      {
        speaker: 'Penjaga Menara',
        short_text: 'Dari sudut timur pulau, kamu bisa melihat balon udara melayang di cakrawala.',
        full_text:
          'Pemandangan dari Menara Logika mengingatkan kita bahwa berpikir tenang membuat masalah besar terasa kecil.',
      },
    ],
    late: [
      {
        speaker: 'Penjaga Menara',
        short_text: 'Timbangan Bayangan kini tenang lurus. Rasanya damai sekali!',
        full_text:
          'Berkatmu, seluruh poros di Menara Logika kembali seimbang. Selisih kedua sisinya tepat nol.',
      },
      {
        speaker: 'Penjaga Menara',
        short_text: 'Bendera pola ungu berkibar lebih ceria sejak kristal kedua menyala.',
        full_text:
          'Coba lihat bendera dan menara pandang kami, semuanya dibuat dengan pola berulang yang serasi.',
      },
      {
        speaker: 'Penjaga Menara',
        short_text: 'Kamu selalu boleh menguji ketajaman logika di brankas kode kami.',
        full_text:
          'Bahkan setelah menang duel, tantangan Kelas 3 di Menara Logika siap mengasah pikiranmu.',
      },
    ],
  },
  si9: {
    early: [
      {
        speaker: 'Si 9',
        short_text: 'Teluk Geometri dikelilingi ombak biru jernih dan dermaga kayu tua.',
        full_text:
          'Di balik bukit jauh sana berdiri mercusuar yang menuntun perahu layar kembali ke pelabuhan Teluk.',
      },
      {
        speaker: 'Si 9',
        short_text: 'Coba bantu Kapal Selam Bentuk mengenal lingkaran, segitiga, dan tabung!',
        full_text:
          'Dunia ini sebenarnya tersusun dari bentuk geometri sederhana, atap rumah seperti limas dan awan seperti bola.',
      },
      {
        speaker: 'Si 9',
        short_text: 'Saat sore tiba, air teluk memantulkan cahaya keemasan yang sangat tenang.',
        full_text:
          'Dulu aku terlalu takut pada pukul 00:00, padahal setiap akhir hari selalu disusul pagi yang baru.',
      },
    ],
    late: [
      {
        speaker: 'Si 9',
        short_text: 'Terima kasih telah mengajarkanku arti tenang di tengah kesalahan.',
        full_text:
          'Kini aku duduk bermeditasi bukan karena takut gagal, melainkan untuk menikmati irama gelombang laut.',
      },
      {
        speaker: 'Si 9',
        short_text: 'Lihatlah ke kejauhan, mercusuar bersinar lebih terang untuk para pelaut!',
        full_text:
          'Dengan Kristal Biru kembali menyala, seluruh perahu layar dapat berlayar pulang dengan aman.',
      },
      {
        speaker: 'Si 9',
        short_text: 'Sudahkah kamu mencoba Kebun Pengukuran dan Menara Jam di distrik ini?',
        full_text:
          'Keduanya membantu kita memahami waktu, panjang, dan keseimbangan hidup sehari-hari.',
      },
    ],
  },
  pedagang_pasar: {
    early: [
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Pasar Dunia Nyata penuh warna! Ada Kedai Es Krim dan Pizzeria Pecahan.',
        full_text:
          'Di sini matematika dipakai setiap hari: menghitung harga es krim, membagi pizza adil, dan membaca diagram kebun binatang.',
      },
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Setiap koin hasil belajarmu bisa ditabung untuk barang spesial di MathMart!',
        full_text:
          'Ada pita, kacamata bintang, bahkan Voucher Stiker Nyata yang bisa ditunjukkan ke guru atau orang tua.',
      },
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Air mancur di dekat dermaga pasar menunggu untuk kembali mengalir.',
        full_text:
          'Baik berbagi koin hari ini maupun menabung dulu sama-sama melatih kebijaksanaan hati.',
      },
    ],
    late: [
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Pasar ramai lagi! Tawa anak-anak membuat pagi terasa hangat.',
        full_text:
          'Terima kasih telah memulihkan semangat berbagi dan menabung di Pasar Dunia Nyata!',
      },
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Kalau kincir warna pasar berputar kencang, itu tandanya angin sedang bersahabat.',
        full_text:
          'Coba lihat peti buah dan tenda warna-warni kami, semuanya disusun rapi agar mudah dihitung.',
      },
      {
        speaker: 'Pedagang Pasar',
        short_text: 'Jangan lupa cek Quest Harian untuk bonus koin tambahan!',
        full_text:
          'Berlatih sedikit setiap hari jauh lebih hebat daripada terburu-buru sekaligus.',
      },
    ],
  },
};

/** Branch: "Minta tips matematika" (minimal 3 lines per NPC) */
export const NPC_MATH_TIPS_LINES: Record<NpcId, DialogueLine[]> = {
  arsiparis: [
    {
      speaker: 'Arsiparis',
      short_text: 'Tips: Salah menjawab bukan gagal! Baca petunjuk Si 0 pelan-pelan lalu coba lagi.',
      full_text:
        'Ketika kamu menjawab kurang tepat dua kali, tingkat soal otomatis melunak agar kamu bisa paham langkahnya tanpa stres.',
    },
    {
      speaker: 'Arsiparis',
      short_text: 'Tips: Pecah angka besar jadi puluhan dan satuan. Contoh: 14 = 10 + 4.',
      full_text:
        'Otak kita jauh lebih mudah menjumlah angka bulat seperti 10 dan 20. Gunakan angka nol sebagai teman terbaikmu!',
    },
    {
      speaker: 'Arsiparis',
      short_text: 'Tips: Klik tombol speaker "Baca" kalau soalnya terasa panjang.',
      full_text:
        'Mendengarkan soal sambil membayangkannya sebagai cerita membuat angka terasa hidup dan mudah dipecahkan.',
    },
  ],
  si1: [
    {
      speaker: 'Si 1',
      short_text: 'Tips Tambah: Mulai dari angka paling besar di kepala, lalu hitung maju dengan jari!',
      full_text:
        'Misalnya 3 + 9: mulai dari 9, lalu hitung maju 3 langkah: 10, 11, 12. Lebih cepat dan tidak gampang lupa!',
    },
    {
      speaker: 'Si 1',
      short_text: 'Tips Pasangan 10: Ingat teman 10 seperti 1+9, 2+8, 3+7, 4+6, 5+5.',
      full_text:
        'Begitu kamu hafal pasangan sepuluh, semua penjumlahan dan pengurangan akan terasa seperti sulap!',
    },
    {
      speaker: 'Si 1',
      short_text: 'Tips Nol: Angka berapa pun ditambah 0 atau dikurang 0 hasilnya tetap sama!',
      full_text:
        'Contoh: 7 + 0 = 7 dan 15 − 0 = 15. Nol menjaga nilai angka tetap aman.',
    },
  ],
  penjaga_menara: [
    {
      speaker: 'Penjaga Menara',
      short_text: 'Tips Pola: Cek selisih antara dua angka bersebelahan terlebih dahulu.',
      full_text:
        'Jika 2, 4, 6, 8... selisihnya selalu +2. Begitu aturan selisihnya ketemu, angka berikutnya langsung terlihat!',
    },
    {
      speaker: 'Penjaga Menara',
      short_text: 'Tips Timbangan: Sisi kiri dan kanan harus punya total yang sama persis.',
      full_text:
        'Bayangkan papan jungkat-jungkit: jika kiri 8 dan kanan baru 5, kamu tinggal mencari 8 − 5 = 3 agar datar!',
    },
    {
      speaker: 'Penjaga Menara',
      short_text: 'Tips Nilai Tempat: Angka 0 di tengah seperti 205 berarti nol puluhan!',
      full_text:
        'Tanpa si 0, 205 akan terlihat seperti 25. Itulah sebabnya angka nol adalah pahlawan penjaga tempat.',
    },
  ],
  si9: [
    {
      speaker: 'Si 9',
      short_text: 'Tips Jam: Jarum pendek menunjuk jam, jarum panjang menunjuk menit (×5 tiap angka).',
      full_text:
        'Angka 3 pada jarum panjang artinya 15 menit, angka 6 artinya 30 menit, dan angka 12 artinya tepat 00 menit!',
    },
    {
      speaker: 'Si 9',
      short_text: 'Tips Bentuk: Hitung sisi dan sudutnya untuk membedakan bangun datar.',
      full_text:
        'Segitiga punya 3 sisi, persegi punya 4 sisi sama panjang, dan lingkaran tidak punya sudut sama sekali.',
    },
    {
      speaker: 'Si 9',
      short_text: 'Tips Ukuran: Ingat 1 meter sama dengan 100 sentimeter!',
      full_text:
        'Selalu pastikan kedua benda memakai satuan yang sama (sama-sama cm atau sama-sama m) sebelum membandingkan.',
    },
  ],
  pedagang_pasar: [
    {
      speaker: 'Pedagang Pasar',
      short_text: 'Tips Pecahan: Angka bawah (penyebut) adalah jumlah potongan sama besar.',
      full_text:
        'Jika pizza dipotong 4 bagian sama besar dan kamu ambil 1, itu disebut 1/4 (seperempat).',
    },
    {
      speaker: 'Pedagang Pasar',
      short_text: 'Tips Kembalian: Uang bayar dikurangi harga barang = uang kembalian.',
      full_text:
        'Kalau punya 20 koin dan beli es krim 12 koin, hitung maju dari 12 ke 20: kurang 8 koin. Jadi kembalianmu 8 koin!',
    },
    {
      speaker: 'Pedagang Pasar',
      short_text: 'Tips Diagram: Baca tinggi batang dan selalu perhatikan skala satuannya!',
      full_text:
        'Kadang satu kotak diagram mewakili 1 hewan, kadang 2 hewan. Mengecek skala membuat jawabanmu selalu tepat.',
    },
  ],
};

export function pickRandomLine(lines: DialogueLine[]): DialogueLine {
  if (lines.length === 0) return FALLBACK_DIALOGUE_LINE;
  return lines[Math.floor(Math.random() * lines.length)];
}
