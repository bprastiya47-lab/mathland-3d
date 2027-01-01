import type { MathQuestion } from '../../types/game';

/** Gambar soal mandiri (SVG dengan ukuran tetap). Tidak pernah menuliskan jawabannya. */
export const VISUAL_GAMES = ['clock_tower', 'measurement_garden', 'balance_scale', 'pattern_train', 'fraction_pizzeria', 'mini_graph_zoo'];

const INK = '#16324f';
const polar = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const Svg = ({ box, h, label, children }: { box: string; h: number; label: string; children: React.ReactNode }) => (
  <svg viewBox={box} role="img" aria-label={label} style={{ height: `min(${h}px, 22vh)`, maxWidth: '100%', display: 'block', margin: '0 auto' }}>{children}</svg>
);

export function Visual({ q }: { q: MathQuestion }) {
  const p = q.payload as any;
  if (q.minigame_id === 'clock_tower') {
    const hand = (deg: number, r: number, w: number, c: string) => { const [x, y] = polar(deg, r); return <line x2={x} y2={y} stroke={c} strokeWidth={w} strokeLinecap="round" />; };
    return (
      <Svg box="-62 -62 124 124" h={170} label="Jam analog">
        <circle r="59" fill="#fff" stroke="#b45309" strokeWidth="6" />
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = polar((i + 1) * 30, 45); return <text key={i} x={x} y={y + 4.5} textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>{i + 1}</text>; })}
        {hand((p.target_hour % 12) * 30 + p.target_minute * 0.5, 27, 6, INK)}
        {hand(p.target_minute * 6, 39, 3.5, '#dc2626')}
        <circle r="4" fill={INK} />
      </Svg>
    );
  }
  if (q.minigame_id === 'pattern_train') {
    const labels: string[] = p.sequence_labels;
    return (
      <Svg box={`0 0 ${labels.length * 66} 62`} h={80} label={`Kereta pola: ${labels.join(', ')}`}>
        {labels.map((l, i) => (
          <g key={i} transform={`translate(${i * 66} 0)`}>
            <rect x="4" y="6" width="56" height="36" rx="8" fill={l === '?' ? '#fff' : p.sequence_colors[i]} stroke={INK} strokeWidth="2.5" strokeDasharray={l === '?' ? '5 4' : undefined} />
            <text x="32" y="29" textAnchor="middle" fontSize={l.length > 4 ? 13 : 17} fontWeight="800" fill={INK}>{l}</text>
            <circle cx="18" cy="49" r="7" fill={INK} /><circle cx="46" cy="49" r="7" fill={INK} />
            <line x1="60" y1="36" x2="70" y2="36" stroke={INK} strokeWidth="3" />
          </g>
        ))}
      </Svg>
    );
  }
  if (q.minigame_id === 'fraction_pizzeria') {
    const d = p.denominator, n = p.numerator;
    return (
      <Svg box="-55 -55 110 110" h={150} label={`Pizza dibagi ${d}, ${n} bagian bertoping`}>
        {Array.from({ length: d }, (_, i) => {
          const a = polar((360 / d) * i, 50), b = polar((360 / d) * (i + 1), 50), mid = polar((360 / d) * (i + 0.5), d === 1 ? 0 : 30);
          return (
            <g key={i}>
              {d === 1 ? <circle r="50" fill="#fde68a" stroke="#b45309" strokeWidth="4" />
                : <path d={`M0 0L${a}A50 50 0 0 1 ${b}Z`} fill="#fde68a" stroke="#b45309" strokeWidth="3" />}
              {i < n && (d === 1 ? [[-20, -15], [18, -18], [0, 5], [-18, 22], [22, 18]] : [mid]).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={d > 6 ? 5 : 8} fill="#dc2626" />)}
            </g>
          );
        })}
      </Svg>
    );
  }
  if (q.minigame_id === 'mini_graph_zoo') {
    const bars: any[] = p.bars;
    const steps = Math.ceil(Math.max(...bars.map((b) => b.count)) / p.scale);
    const y = (v: number) => 110 - (v / (steps * p.scale)) * 100;
    return (
      <Svg box={`0 0 ${40 + bars.length * 62} 130`} h={170} label="Diagram batang">
        {Array.from({ length: steps + 1 }, (_, i) => (
          <g key={i}><line x1="28" x2={36 + bars.length * 62} y1={y(i * p.scale)} y2={y(i * p.scale)} stroke="#cbd5e1" />
            <text x="24" y={y(i * p.scale) + 3} textAnchor="end" fontSize="9" fill={INK}>{i * p.scale}</text></g>
        ))}
        {bars.map((b, i) => (
          <g key={b.animal}><rect x={42 + i * 62} y={y(b.count)} width="38" height={110 - y(b.count)} fill={b.color_hex} stroke={INK} strokeWidth="1.5" />
            <text x={61 + i * 62} y="124" textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>{b.animal}</text></g>
        ))}
      </Svg>
    );
  }
  if (q.minigame_id === 'balance_scale') {
    const row = (list: number[], x: number, mystery: boolean) => {
      const items = [...list.map(String), ...(mystery ? ['?'] : [])];
      return items.map((t, i) => {
        const cx = x + ((i % 4) - (Math.min(items.length, 4) - 1) / 2) * 30, cy = 55 - Math.floor(i / 4) * 27;
        return <g key={x + '-' + i}><rect x={cx - 13} y={cy - 12} width="26" height="24" rx="5" fill={t === '?' ? '#fff' : '#60a5fa'} stroke={INK} strokeWidth="2" /><text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>{t}</text></g>;
      });
    };
    return (
      <Svg box="0 0 300 120" h={140} label={p.equation_display}>
        <path d="M20 70H280" stroke="#b45309" strokeWidth="7" strokeLinecap="round" />
        <path d="M150 70 128 114H172Z" fill="#92400e" />
        {row(p.left_weights, 80, false)}{row(p.right_known_weights, 220, true)}
      </Svg>
    );
  }
  // measurement_garden: hanya mode hitung balok yang digambar; mode lain sudah lengkap di kalimat soal
  if (p.mode !== 'count_blocks') return null;
  const n = Math.min(20, p.primary_height), u = 120 / Math.max(n, 6);
  return (
    <Svg box="0 0 160 134" h={170} label="Tanaman di samping tumpukan balok">
      {Array.from({ length: n }, (_, i) => <rect key={i} x="34" y={128 - (i + 1) * u} width="26" height={u - 1} fill={i % 2 ? '#f59e0b' : '#fbbf24'} stroke="#92400e" />)}
      <path d={`M112 ${128 - n * u} L138 128 H86 Z`} fill="#16a34a" stroke="#14532d" strokeWidth="2" />
      <line x1="30" x2="140" y1={128 - n * u} y2={128 - n * u} stroke="#0284c7" strokeDasharray="5 4" />
      <line x1="20" x2="145" y1="128" y2="128" stroke={INK} strokeWidth="3" />
    </Svg>
  );
}
