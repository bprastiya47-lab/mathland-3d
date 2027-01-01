import { useGameStore } from '../../store/useGameStore';

/** [nama kemampuan, cara melatih di rumah] */
const TOPICS: Record<string, [string, string]> = {
  math_builder: ['Melengkapi bilangan', 'Susun 10 sendok, sembunyikan beberapa, lalu tanya berapa yang hilang.'],
  bridge_crossing: ['Tambah dan kurang', 'Minta anak menghitung sisa buah setelah beberapa dimakan.'],
  number_line_frog: ['Garis bilangan', 'Tulis angka di lantai dengan kapur, lalu melompat maju dan mundur.'],
  number_parking: ['Hasil hitungan', 'Sebutkan soal pendek saat di jalan, anak mencari nomor rumah yang cocok.'],
  fair_share_penguins: ['Pembagian sama rata', 'Bagikan biskuit ke anggota keluarga satu per satu sampai habis.'],
  balance_scale: ['Arti tanda sama dengan', 'Buat dua tumpukan koin yang jumlahnya sama dengan cara berbeda.'],
  place_value_elevator: ['Nilai tempat', 'Ikat 10 sedotan menjadi satu puluhan, lalu susun bilangan.'],
  pattern_train: ['Pola', 'Buat deret sendok dan garpu berulang, anak melanjutkannya.'],
  vault_decoder: ['Teka-teki bilangan', 'Pikirkan satu angka, beri dua petunjuk, lalu gantian.'],
  shape_submarine: ['Mengenal bentuk', 'Cari benda berbentuk lingkaran, segitiga, dan kotak di rumah.'],
  math_launch: ['Hitung cepat', 'Lempar dua dadu dan jumlahkan bersama.'],
  clock_tower: ['Membaca jam', 'Tanyakan jam berapa sebelum makan dan sebelum tidur, pakai jam berjarum.'],
  measurement_garden: ['Mengukur panjang', 'Ukur meja atau buku dengan klip kertas, lalu bandingkan.'],
  ice_cream_shop: ['Menghitung uang', 'Main jual beli dengan uang receh sungguhan.'],
  fraction_pizzeria: ['Pecahan', 'Potong roti menjadi bagian sama besar dan sebutkan pecahannya.'],
  mini_graph_zoo: ['Membaca diagram', 'Hitung warna kendaraan yang lewat dan gambar batangnya.'],
  jump_pad_math: ['Mencari angka hilang', 'Tanya: 4 ditambah berapa supaya jadi 10?'],
};

export function ParentDashboardModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);
  const snapshot = useGameStore((s) => s.snapshot);
  const stats = useGameStore((s) => s.extras.topicStats);
  if (activeModal !== 'parent' || !snapshot) return null;

  const rows = Object.entries(TOPICS).map(([id, [name, tip]]) => {
    const total = stats[id]?.totalAttempts ?? 0;
    const right = stats[id]?.correctAnswers ?? 0;
    const stars = Math.max(snapshot.best_stars_by_game[id] ?? 0, stats[id]?.bestStars ?? 0);
    const tried = total > 0 || stars > 0;
    const good = tried && stars >= 3 && (total === 0 || right / total >= 0.7);
    return { id, name, tip, total, right, tried, good, score: total ? right / total : 1 };
  });
  const practice = rows.filter((r) => r.tried && !r.good).sort((a, b) => a.score - b.score);
  const good = rows.filter((r) => r.good);
  const untried = rows.filter((r) => !r.tried);
  const focus = practice[0];

  return (
    <div className="pr-back" onClick={() => openModal(null)}>
      <style>{CSS}</style>
      <article className="pr" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => openModal(null)}>Tutup</button>
        <h2>Catatan belajar, Kelas {snapshot.selected_grade}</h2>
        <p className="pr-lead">
          {focus ? <>Coba latih <b>{focus.name.toLowerCase()}</b> bersama. {focus.tip}</>
            : good.length ? 'Semua yang sudah dicoba berjalan lancar. Ajak anak mencoba permainan baru.'
            : 'Belum ada permainan yang dimainkan. Catatan akan terisi setelah anak bermain.'}
        </p>
        {practice.length > 0 && <>
          <h3>Masih berlatih</h3>
          {practice.map((r, i) => (
            <section key={r.id}>
              <b>{r.name}</b>
              <span>{r.total ? `benar ${r.right} dari ${r.total} jawaban` : 'baru dicoba'}</span>
              {i > 0 && <p>{r.tip}</p>}
            </section>
          ))}
        </>}
        {good.length > 0 && <><h3>Sudah lancar</h3><p>{good.map((r) => r.name).join(', ')}.</p></>}
        {untried.length > 0 && <><h3>Belum dicoba</h3><p>{untried.map((r) => r.name).join(', ')}.</p></>}
        <small>Catatan ini hanya disimpan di perangkat ini.</small>
      </article>
    </div>
  );
}

const CSS = `
.pr-back{position:fixed;inset:0;z-index:50;background:#0b1c2ecc;display:flex;justify-content:center;align-items:center;padding:12px}
.pr{width:100%;max-width:600px;max-height:100%;overflow:auto;background:#fff;color:#1f2933;border-radius:10px;padding:28px clamp(18px,5vw,44px);font-family:Georgia,serif;line-height:1.6}
.pr>button{float:right;min-height:44px;background:none;border:1px solid #9aa5b1;border-radius:8px;padding:0 16px;cursor:pointer}
.pr h2{font-size:24px;margin:0 0 16px;line-height:1.3}.pr h3{font-size:17px;margin:26px 0 6px;border-bottom:1px solid #d9dee3}
.pr-lead{font-size:18px;clear:both}.pr p{margin:4px 0}
.pr section{padding:6px 0}.pr section span{margin-left:10px;color:#616e7c;font-size:14px}
.pr small{display:block;margin-top:28px;color:#616e7c}
`;
