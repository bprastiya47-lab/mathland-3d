import { Anchor, BarChart3, Clock, Pizza, Ruler, Scale, TrainFront } from 'lucide-react';
import type { MathQuestion } from '../../types/game';

interface QuestionVisualProps {
  question: MathQuestion;
  compact?: boolean;
}

const COLOR_NAME_MAP: Record<string, string> = {
  '#EF4444': 'Merah',
  '#38BDF8': 'Biru',
  '#FACC15': 'Kuning',
  '#4ADE80': 'Hijau',
  '#FB923C': 'Oranye',
  '#A78BFA': 'Ungu',
  '#F472B6': 'Merah Muda',
  '#E2E8F0': 'Kosong',
};

function getColorName(hex: string | undefined, label: string): string {
  if (label === '?') return 'Kosong';
  const normalized = (hex ?? '').trim().toUpperCase();
  if (COLOR_NAME_MAP[normalized]) return COLOR_NAME_MAP[normalized];
  if (['Merah', 'Biru', 'Kuning', 'Hijau'].includes(label)) return label;
  return 'Warna';
}

function getContrastText(hex: string): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return '#0F172A';
  const r = Number.parseInt(c.slice(0, 2), 16);
  const g = Number.parseInt(c.slice(2, 4), 16);
  const b = Number.parseInt(c.slice(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 165 ? '#0F172A' : '#FFFBEB';
}

function ClockVisual({
  targetHour,
  targetMinute,
  compact,
}: {
  targetHour: number;
  targetMinute: number;
  compact?: boolean;
}) {
  const hourAngle = ((targetHour % 12) + targetMinute / 60) * 30;
  const minuteAngle = targetMinute * 6;
  const sizeClass = compact ? 'w-32 h-32' : 'w-40 h-40 sm:w-44 sm:h-44';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
        <Clock className="w-4 h-4 text-sky-600" />
        <span>Jam Analog</span>
      </div>
      <svg viewBox="0 0 200 200" className={sizeClass} aria-label="Jam Analog">
        <circle cx="100" cy="100" r="94" fill="#B45309" stroke="#78350F" strokeWidth="4" />
        <circle cx="100" cy="100" r="84" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="4" />

        {/* 60 minute ticks */}
        {Array.from({ length: 60 }).map((_, idx) => {
          const a = (idx * 6 - 90) * (Math.PI / 180);
          const isMajor = idx % 5 === 0;
          const r1 = isMajor ? 74 : 78;
          const r2 = 82;
          return (
            <line
              key={idx}
              x1={100 + Math.cos(a) * r1}
              y1={100 + Math.sin(a) * r1}
              x2={100 + Math.cos(a) * r2}
              y2={100 + Math.sin(a) * r2}
              stroke={isMajor ? '#0284C7' : '#CBD5E1'}
              strokeWidth={isMajor ? 2.5 : 1.2}
              strokeLinecap="round"
            />
          );
        })}

        {/* Numbers 1..12 */}
        {Array.from({ length: 12 }).map((_, i) => {
          const num = i + 1;
          const a = (num * 30 - 90) * (Math.PI / 180);
          const x = 100 + Math.cos(a) * 62;
          const y = 100 + Math.sin(a) * 62;
          return (
            <text
              key={num}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#0F172A"
              fontSize="14"
              fontWeight="800"
            >
              {num}
            </text>
          );
        })}

        {/* Hour hand (short, orange) */}
        <line
          x1="100"
          y1="100"
          x2={100 + Math.sin((hourAngle * Math.PI) / 180) * 40}
          y2={100 - Math.cos((hourAngle * Math.PI) / 180) * 40}
          stroke="#EA580C"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Minute hand (long, sky blue) */}
        <line
          x1="100"
          y1="100"
          x2={100 + Math.sin((minuteAngle * Math.PI) / 180) * 60}
          y2={100 - Math.cos((minuteAngle * Math.PI) / 180) * 60}
          stroke="#0284C7"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        <circle cx="100" cy="100" r="6" fill="#0F172A" />
        <circle cx="100" cy="100" r="2.5" fill="#FEF08A" />
      </svg>
      <div className="flex items-center gap-3 text-[11px] font-bold text-slate-700">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-1.5 rounded-full bg-orange-600" />
          Pendek = Jam
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-1.5 rounded-full bg-sky-600" />
          Panjang = Menit
        </span>
      </div>
    </div>
  );
}

function MiniGraphZooVisual({
  scale,
  bars,
  compact,
}: {
  scale: number;
  bars: Array<{ animal?: string; color_hex?: string; count?: number }>;
  compact?: boolean;
}) {
  const safeScale = Math.max(1, scale);
  const blockCounts = bars.map((b) =>
    Math.max(1, Math.round(Number(b.count ?? safeScale) / safeScale))
  );
  const maxBlocks = Math.max(5, ...blockCounts);

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
          <BarChart3 className="w-4 h-4 text-orange-600" />
          <span>Diagram Batang Berskala</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-amber-950">
          <span className="inline-block w-2.5 h-2.5 rounded-xs bg-orange-500 border border-amber-900/40" />
          1 balok = {safeScale}
        </span>
      </div>

      <div
        className={`w-full rounded-2xl bg-amber-50/90 border-2 border-amber-200 px-3 pt-3 pb-2 ${
          compact ? 'max-w-xs' : 'max-w-md'
        }`}
      >
        <div className="flex items-end justify-around gap-2 border-b-2 border-amber-800/40 pb-1 min-h-[108px]">
          {bars.map((b, idx) => {
            const blocks = blockCounts[idx];
            const color = String(b.color_hex ?? '#FB923C');
            return (
              <div
                key={idx}
                className="flex flex-col items-center justify-end flex-1"
                style={{ height: `${Math.max(88, maxBlocks * 13)}px` }}
              >
                <div className="flex flex-col-reverse gap-0.5 w-8 sm:w-10">
                  {Array.from({ length: blocks }).map((_, bi) => (
                    <div
                      key={bi}
                      className="w-full h-2.5 sm:h-3 rounded-xs border border-slate-900/20 shadow-xs"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-around gap-2 pt-1.5">
          {bars.map((b, idx) => (
            <span
              key={idx}
              className="flex-1 text-center text-[11px] sm:text-xs font-extrabold text-slate-800 truncate"
            >
              {String(b.animal ?? '')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PatternTrainVisual({
  sequenceLabels,
  sequenceColors,
}: {
  sequenceLabels: string[];
  sequenceColors: string[];
}) {
  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-violet-950">
        <TrainFront className="w-4 h-4 text-violet-600" />
        <span>Susunan Gerbong Kereta</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {sequenceLabels.map((lbl, idx) => {
          const color = sequenceColors[idx] ?? '#E2E8F0';
          const colorName = getColorName(color, lbl);
          const isMissing = lbl === '?';
          return (
            <div key={idx} className="flex items-center gap-1">
              {idx > 0 && <div className="w-2 h-1 rounded-full bg-amber-800" />}
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`relative min-w-[46px] sm:min-w-[54px] h-10 sm:h-11 rounded-xl border-2 flex items-center justify-center px-2 font-display text-sm sm:text-base font-bold shadow-xs ${
                    isMissing
                      ? 'border-dashed border-violet-600'
                      : 'border-slate-800/25'
                  }`}
                  style={{
                    backgroundColor: color,
                    color: getContrastText(color),
                  }}
                >
                  <span>{lbl}</span>
                  <span className="absolute -bottom-1.5 left-2 w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-200" />
                  <span className="absolute -bottom-1.5 right-2 w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-200" />
                </div>
                <span className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-slate-700">
                  {colorName}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MeasurementGardenVisual({
  plantName,
  primaryHeight,
  secondaryHeight,
  unitLabel,
  mode,
}: {
  plantName: string;
  primaryHeight: number;
  secondaryHeight: number | null;
  unitLabel: string;
  mode: string;
}) {
  if (mode === 'count_blocks') {
    const blocks = Math.max(1, Math.min(12, primaryHeight));
    const blockH = 16;
    const potH = 18;
    const totalPlantH = blocks * blockH;
    const svgH = Math.max(120, totalPlantH + potH + 22);
    const baseLineY = svgH - 12;
    const potTopY = baseLineY - potH;
    const stemBottomY = potTopY;
    const stemTopY = baseLineY - totalPlantH;

    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
          <Ruler className="w-4 h-4 text-emerald-600" />
          <span>Penggaris Balok Satuan</span>
        </div>
        <svg viewBox={`0 0 180 ${svgH}`} className="w-44 max-h-40" aria-label="Tinggi tanaman dengan balok satuan">
          {/* Baseline */}
          <line x1="16" y1={baseLineY} x2="164" y2={baseLineY} stroke="#78350F" strokeWidth="3" strokeLinecap="round" />

          {/* Stacked unit blocks without numbers */}
          {Array.from({ length: blocks }).map((_, idx) => {
            const y = baseLineY - (idx + 1) * blockH;
            return (
              <rect
                key={idx}
                x="44"
                y={y + 1}
                width="26"
                height={blockH - 1.5}
                rx="3"
                fill={idx % 2 === 0 ? '#FBBF24' : '#F59E0B'}
                stroke="#92400E"
                strokeWidth="1.4"
              />
            );
          })}

          {/* Alignment dashed guide from plant top to top block */}
          <line
            x1="44"
            y1={stemTopY}
            x2="132"
            y2={stemTopY}
            stroke="#0284C7"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />

          {/* Potted plant aligned cleanly to totalPlantH */}
          <polygon
            points={`104,${potTopY} 136,${potTopY} 132,${baseLineY} 108,${baseLineY}`}
            fill="#B45309"
            stroke="#78350F"
            strokeWidth="1.5"
          />
          <line
            x1="120"
            y1={stemBottomY}
            x2="120"
            y2={Math.min(stemBottomY - 6, stemTopY + 10)}
            stroke="#15803D"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <ellipse cx="111" cy={Math.max(stemTopY + 14, (stemBottomY + stemTopY) * 0.55)} rx="8" ry="4" fill="#22C55E" />
          <ellipse cx="129" cy={Math.max(stemTopY + 18, (stemBottomY + stemTopY) * 0.62)} rx="8" ry="4" fill="#22C55E" />
          <circle cx="120" cy={stemTopY + 9} r="10" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
          <circle cx="120" cy={stemTopY + 9} r="4.5" fill="#92400E" />
        </svg>
        <p className="text-xs font-bold text-slate-700">
          {plantName} · Hitung tinggi dalam balok
        </p>
      </div>
    );
  }

  if (mode === 'compare_diff' && secondaryHeight !== null) {
    return (
      <div className="flex flex-col items-center gap-2 w-full">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
          <Ruler className="w-4 h-4 text-emerald-600" />
          <span>Data Tinggi Tanaman</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs">
          <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-3 py-2 text-center">
            <div className="text-[11px] font-bold text-emerald-800">{plantName} A</div>
            <div className="font-display text-lg font-bold text-emerald-950">
              {primaryHeight} {unitLabel}
            </div>
          </div>
          <div className="rounded-2xl bg-sky-50 border-2 border-sky-300 px-3 py-2 text-center">
            <div className="text-[11px] font-bold text-sky-800">{plantName} B</div>
            <div className="font-display text-lg font-bold text-sky-950">
              {secondaryHeight} {unitLabel}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'convert_m_to_cm') {
    const meters = Math.floor(primaryHeight / 100);
    const extraCm = primaryHeight % 100;
    const meterText = extraCm === 0 ? `${meters} m` : `${meters} m ${extraCm} cm`;
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
          <Ruler className="w-4 h-4 text-emerald-600" />
          <span>Catatan Ukuran Kebun</span>
        </div>
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-4 py-2 text-center">
          <div className="text-xs font-bold text-emerald-800">{plantName}</div>
          <div className="font-display text-xl font-bold text-emerald-950">{meterText}</div>
          <div className="text-[11px] font-bold text-slate-600">1 m = 100 cm</div>
        </div>
      </div>
    );
  }

  // Default / read_cm: calibrated cm ruler window without leaking exact answer number
  const winStart = Math.max(0, Math.floor((primaryHeight - 4) / 10) * 10);
  const winEnd = winStart + 20;
  const pxPerCm = 5.5;
  const baselineY = 128;
  const targetY = baselineY - (primaryHeight - winStart) * pxPerCm;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
        <Ruler className="w-4 h-4 text-emerald-600" />
        <span>Penggaris Sentimeter ({plantName})</span>
      </div>
      <svg viewBox="0 0 210 144" className="w-48 h-32" aria-label="Penggaris sentimeter">
        {/* Ruler body */}
        <rect x="28" y="10" width="44" height="122" rx="6" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
        {Array.from({ length: 21 }).map((_, cm) => {
          const val = winStart + cm;
          const y = baselineY - cm * pxPerCm;
          const isTen = val % 10 === 0;
          const isFive = val % 5 === 0;
          const tickLen = isTen ? 16 : isFive ? 11 : 6;
          return (
            <g key={val}>
              <line
                x1={72 - tickLen}
                y1={y}
                x2={72}
                y2={y}
                stroke="#78350F"
                strokeWidth={isTen ? 2 : 1.1}
              />
              {isFive && (
                <text
                  x={48}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#78350F"
                  fontSize={isTen ? '9.5' : '8'}
                  fontWeight="800"
                >
                  {val}
                </text>
              )}
            </g>
          );
        })}

        {/* Dashed alignment line at target cm */}
        <line
          x1="72"
          y1={targetY}
          x2="162"
          y2={targetY}
          stroke="#0284C7"
          strokeWidth="2"
          strokeDasharray="4 3"
        />

        {/* Plant silhouette aligned cleanly with targetY */}
        <line x1="120" y1="132" x2="176" y2="132" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        <line
          x1="148"
          y1="130"
          x2="148"
          y2={Math.min(120, targetY + 8)}
          stroke="#15803D"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="148" cy={targetY + 8} r="9" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
        <text x="148" y={winEnd > 0 ? 18 : 18} textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="800">
          cm
        </text>
      </svg>
    </div>
  );
}

function FractionPizzeriaVisual({
  numerator,
  denominator,
  compact,
}: {
  numerator: number;
  denominator: number;
  compact?: boolean;
}) {
  const den = Math.max(1, denominator);
  const num = Math.max(0, Math.min(den, numerator));
  const cx = 90;
  const cy = 90;
  const r = 68;
  const sizeClass = compact ? 'w-32 h-32' : 'w-36 h-36 sm:w-40 sm:h-40';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-950">
        <Pizza className="w-4 h-4 text-orange-600" />
        <span>Pizza Pecahan</span>
      </div>
      <svg viewBox="0 0 180 180" className={sizeClass} aria-label="Pizza pecahan">
        {/* Wooden tray */}
        <circle cx={cx} cy={cy} r="82" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        {/* Outer crust */}
        <circle cx={cx} cy={cy} r="75" fill="#F59E0B" stroke="#D97706" strokeWidth="2" />

        {den === 1 ? (
          <g>
            <circle cx={cx} cy={cy} r={r} fill={num >= 1 ? '#EF4444' : '#FEF3C7'} />
            {num >= 1 && (
              <>
                <circle cx={cx} cy={cy} r={r - 6} fill="#FACC15" opacity="0.55" />
                <circle cx="68" cy="70" r="7" fill="#DC2626" />
                <circle cx="112" cy="74" r="7" fill="#DC2626" />
                <circle cx="88" cy="112" r="7" fill="#DC2626" />
                <circle cx="108" cy="108" r="5" fill="#16A34A" />
              </>
            )}
          </g>
        ) : (
          Array.from({ length: den }).map((_, i) => {
            const startAng = -Math.PI / 2 + (i / den) * Math.PI * 2;
            const endAng = -Math.PI / 2 + ((i + 1) / den) * Math.PI * 2;
            const midAng = (startAng + endAng) * 0.5;
            const x1 = cx + Math.cos(startAng) * r;
            const y1 = cy + Math.sin(startAng) * r;
            const x2 = cx + Math.cos(endAng) * r;
            const y2 = cy + Math.sin(endAng) * r;
            const largeArc = endAng - startAng > Math.PI ? 1 : 0;
            const topped = i < num;
            const px = cx + Math.cos(midAng) * (r * 0.54);
            const py = cy + Math.sin(midAng) * (r * 0.54);
            const bx = cx + Math.cos(midAng + 0.14) * (r * 0.34);
            const by = cy + Math.sin(midAng + 0.14) * (r * 0.34);

            return (
              <g key={i}>
                <path
                  d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                  fill={topped ? '#EF4444' : '#FEF3C7'}
                  stroke="#92400E"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {topped && (
                  <>
                    <circle cx={px} cy={py} r={den >= 6 ? 5 : 7} fill="#FDE047" />
                    <circle cx={px} cy={py} r={den >= 6 ? 3.2 : 4.5} fill="#B91C1C" />
                    <circle cx={bx} cy={by} r={den >= 6 ? 2.6 : 3.5} fill="#16A34A" />
                  </>
                )}
              </g>
            );
          })
        )}
      </svg>
      <div className="flex items-center gap-3 text-[11px] font-bold text-slate-700">
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" />
          Bertoping
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-100 border border-amber-700" />
          Polos
        </span>
      </div>
    </div>
  );
}

function BalanceScaleVisual({
  leftWeights,
  rightKnownWeights,
  leftTotal,
  rightKnownTotal,
  equationDisplay,
}: {
  leftWeights: number[];
  rightKnownWeights: number[];
  leftTotal: number;
  rightKnownTotal: number;
  equationDisplay: string;
}) {
  const tiltDeg = Math.max(-10, Math.min(10, (rightKnownTotal - leftTotal) * 1.4));

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-violet-950">
        <Scale className="w-4 h-4 text-violet-600" />
        <span>Timbangan Seimbang</span>
      </div>

      <svg viewBox="0 0 260 112" className="w-60 sm:w-64 h-28" aria-label="Timbangan beban kiri dan kanan">
        {/* Base & center pillar */}
        <rect x="96" y="96" width="68" height="10" rx="4" fill="#92400E" />
        <rect x="124" y="34" width="12" height="64" rx="4" fill="#D97706" />

        {/* Tilting beam + pans */}
        <g transform={`rotate(${tiltDeg} 130 34)`}>
          <rect x="36" y="30" width="188" height="8" rx="4" fill="#7C3AED" />
          {/* Left pan */}
          <line x1="56" y1="38" x2="40" y2="66" stroke="#64748B" strokeWidth="2" />
          <line x1="56" y1="38" x2="72" y2="66" stroke="#64748B" strokeWidth="2" />
          <rect x="26" y="66" width="60" height="7" rx="3" fill="#F59E0B" />
          {/* Left weights */}
          <g>
            {leftWeights.slice(0, 4).map((w, i, arr) => {
              const bw = arr.length > 2 ? 16 : 22;
              const gap = 3;
              const startX = 56 - ((arr.length * bw + (arr.length - 1) * gap) * 0.5);
              const x = startX + i * (bw + gap);
              return (
                <g key={i}>
                  <rect x={x} y="46" width={bw} height="20" rx="4" fill="#10B981" stroke="#065F46" strokeWidth="1.2" />
                  <text x={x + bw / 2} y="57" textAnchor="middle" dominantBaseline="central" fill="#FFFBEB" fontSize="9.5" fontWeight="800">
                    {w}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Right pan */}
          <line x1="204" y1="38" x2="188" y2="66" stroke="#64748B" strokeWidth="2" />
          <line x1="204" y1="38" x2="220" y2="66" stroke="#64748B" strokeWidth="2" />
          <rect x="174" y="66" width="60" height="7" rx="3" fill="#F59E0B" />
          {/* Right known weights + ? */}
          {(() => {
            const items = [...rightKnownWeights.map(String), '?'];
            const bw = items.length > 2 ? 17 : 22;
            const gap = 4;
            const startX = 204 - ((items.length * bw + (items.length - 1) * gap) * 0.5);
            return items.map((lbl, i) => {
              const x = startX + i * (bw + gap);
              const isMystery = lbl === '?';
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y="46"
                    width={bw}
                    height="20"
                    rx="4"
                    fill={isMystery ? '#EDE9FE' : '#38BDF8'}
                    stroke={isMystery ? '#7C3AED' : '#0369A1'}
                    strokeWidth="1.4"
                    strokeDasharray={isMystery ? '3 2' : undefined}
                  />
                  <text
                    x={x + bw / 2}
                    y="57"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isMystery ? '#5B21B6' : '#0F172A'}
                    fontSize="10"
                    fontWeight="800"
                  >
                    {lbl}
                  </text>
                </g>
              );
            });
          })()}
        </g>

        <circle cx="130" cy="34" r="6" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
      </svg>

      {equationDisplay && (
        <div className="rounded-full bg-violet-100 border border-violet-300 px-3 py-0.5 font-display text-xs sm:text-sm font-bold text-violet-950">
          {equationDisplay}
        </div>
      )}
    </div>
  );
}

function ShapeOptionSvg({ slug, color }: { slug: string; color: string }) {
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-12 sm:h-12" aria-hidden="true">
      {slug === 'lingkaran' ? (
        <circle cx="32" cy="32" r="22" fill={color} stroke="#0F172A" strokeWidth="2.5" />
      ) : slug === 'segitiga' ? (
        <polygon points="32,10 54,52 10,52" fill={color} stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
      ) : slug === 'persegi' ? (
        <rect x="13" y="13" width="38" height="38" rx="3" fill={color} stroke="#0F172A" strokeWidth="2.5" />
      ) : slug === 'persegi_panjang' ? (
        <rect x="8" y="19" width="48" height="26" rx="3" fill={color} stroke="#0F172A" strokeWidth="2.5" />
      ) : slug === 'bola' ? (
        <g>
          <circle cx="32" cy="32" r="22" fill={color} stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="22" ry="8" fill="none" stroke="#FFFBEB" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="25" cy="24" r="5" fill="#FFFFFF" opacity="0.45" />
        </g>
      ) : slug === 'tabung' ? (
        <g>
          <path d="M16 18 V46 A16 7 0 0 0 48 46 V18 Z" fill={color} stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="32" cy="18" rx="16" ry="7" fill={color} stroke="#0F172A" strokeWidth="2.5" />
        </g>
      ) : slug === 'kerucut' ? (
        <g>
          <path d="M32 10 L50 48 A18 6 0 0 1 14 48 Z" fill={color} stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="48" rx="18" ry="6" fill={color} stroke="#0F172A" strokeWidth="2.2" opacity="0.9" />
        </g>
      ) : slug === 'limas' ? (
        <g>
          <polygon points="32,10 52,44 32,54 12,44" fill={color} stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="32" y1="10" x2="32" y2="54" stroke="#0F172A" strokeWidth="2" />
        </g>
      ) : slug === 'balok' ? (
        <g>
          <polygon points="10,24 38,24 38,48 10,48" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" />
          <polygon points="10,24 22,14 50,14 38,24" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" opacity="0.88" />
          <polygon points="38,24 50,14 50,38 38,48" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" opacity="0.78" />
        </g>
      ) : (
        <g>
          <polygon points="14,24 38,24 38,48 14,48" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" />
          <polygon points="14,24 24,14 48,14 38,24" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" opacity="0.88" />
          <polygon points="38,24 48,14 48,38 38,48" fill={color} stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" opacity="0.78" />
        </g>
      )}
    </svg>
  );
}

function ShapeSubmarineVisual({
  options,
}: {
  options: Array<{ answer_id?: number; shape_slug?: string; label?: string; color_hex?: string }>;
}) {
  if (options.length === 0) return null;
  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-950">
        <Anchor className="w-4 h-4 text-sky-600" />
        <span>Sonar Gerbang Kapal Selam</span>
      </div>
      <div className="grid grid-cols-3 gap-2 w-full">
        {options.map((opt, idx) => (
          <div
            key={opt.answer_id ?? idx}
            className="flex flex-col items-center justify-center rounded-2xl bg-sky-50 border-2 border-sky-200 px-2 py-1.5"
          >
            <ShapeOptionSvg
              slug={String(opt.shape_slug ?? 'kubus')}
              color={String(opt.color_hex ?? '#FB923C')}
            />
            <span className="mt-0.5 text-[11px] font-extrabold text-slate-800 text-center leading-tight">
              {String(opt.label ?? '')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const SUPPORTED_VISUAL_GAMES = new Set([
  'clock_tower',
  'mini_graph_zoo',
  'pattern_train',
  'measurement_garden',
  'fraction_pizzeria',
  'balance_scale',
  'shape_submarine',
]);

export function QuestionVisual({ question, compact = false }: QuestionVisualProps) {
  if (!SUPPORTED_VISUAL_GAMES.has(question.minigame_id)) return null;
  const p = question.payload ?? {};

  return (
    <div
      className={`clay-card !border-amber-300 rounded-2xl px-3.5 py-2.5 text-slate-900 shadow-lg ${
        compact ? 'max-w-sm w-full' : 'max-w-lg w-full'
      }`}
    >
      {question.minigame_id === 'clock_tower' && (
        <ClockVisual
          targetHour={Number(p.target_hour ?? 12)}
          targetMinute={Number(p.target_minute ?? 0)}
          compact={compact}
        />
      )}

      {question.minigame_id === 'mini_graph_zoo' && (
        <MiniGraphZooVisual
          scale={Number(p.scale ?? 1)}
          bars={(p.bars as Array<{ animal?: string; color_hex?: string; count?: number }>) ?? []}
          compact={compact}
        />
      )}

      {question.minigame_id === 'pattern_train' && (
        <PatternTrainVisual
          sequenceLabels={(p.sequence_labels as string[]) ?? []}
          sequenceColors={(p.sequence_colors as string[]) ?? []}
        />
      )}

      {question.minigame_id === 'measurement_garden' && (
        <MeasurementGardenVisual
          plantName={String(p.plant_name ?? 'Tanaman')}
          primaryHeight={Number(p.primary_height ?? 5)}
          secondaryHeight={p.secondary_height != null ? Number(p.secondary_height) : null}
          unitLabel={String(p.unit_label ?? 'cm')}
          mode={String(p.mode ?? 'count_blocks')}
        />
      )}

      {question.minigame_id === 'fraction_pizzeria' && (
        <FractionPizzeriaVisual
          numerator={Number(p.numerator ?? 1)}
          denominator={Number(p.denominator ?? 2)}
          compact={compact}
        />
      )}

      {question.minigame_id === 'balance_scale' && (
        <BalanceScaleVisual
          leftWeights={Array.isArray(p.left_weights) ? p.left_weights.map(Number) : []}
          rightKnownWeights={
            Array.isArray(p.right_known_weights) ? p.right_known_weights.map(Number) : []
          }
          leftTotal={Number(p.left_total ?? 0)}
          rightKnownTotal={Number(p.right_known_total ?? 0)}
          equationDisplay={String(p.equation_display ?? '')}
        />
      )}

      {question.minigame_id === 'shape_submarine' && (
        <ShapeSubmarineVisual
          options={
            Array.isArray(p.options)
              ? (p.options as Array<{ answer_id?: number; shape_slug?: string; label?: string; color_hex?: string }>)
              : []
          }
        />
      )}
    </div>
  );
}
