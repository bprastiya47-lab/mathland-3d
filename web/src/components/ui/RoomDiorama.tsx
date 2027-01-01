import { PetIllustration } from './PetIllustration';
import type { TimePhase } from '../../types/game';

interface Props {
  timePhase: TimePhase;
  equippedAccessoryId: string | null;
  placedItemIds: string[];
  petStage: number;
  petName: string;
  happyPulse: boolean;
  onPatPet: () => void;
}

const SKY_BY_PHASE: Record<TimePhase, { top: string; bottom: string; orb: string }> = {
  morning: { top: '#7DD3FC', bottom: '#FDE68A', orb: '#FBBF24' },
  day: { top: '#38BDF8', bottom: '#BAE6FD', orb: '#FACC15' },
  golden_hour: { top: '#FB7185', bottom: '#FDBA74', orb: '#F59E0B' },
  night: { top: '#1E1B4B', bottom: '#312E81', orb: '#FEF9C3' },
};

const ROOM_CSS = `
.rm-cloud{animation:rm-drift 9s ease-in-out infinite alternate}@keyframes rm-drift{to{transform:translateX(45px)}}
.rm-curtain{transform-box:fill-box;transform-origin:top;animation:rm-sway 4s ease-in-out infinite alternate}@keyframes rm-sway{to{transform:skewX(3deg)}}
.rm-pendulum{animation:rm-tick 1s ease-in-out infinite alternate}@keyframes rm-tick{from{transform:rotate(16deg)}to{transform:rotate(-16deg)}}
.rm-leaf{transform-box:fill-box;transform-origin:bottom;animation:rm-leaf 3s ease-in-out infinite alternate}@keyframes rm-leaf{to{transform:rotate(4deg)}}
.rm-glow{animation:rm-pulse 2.5s ease-in-out infinite alternate}@keyframes rm-pulse{from{opacity:.5}}
.rm-dust{animation:rm-float 6s ease-in-out infinite alternate;opacity:.7}@keyframes rm-float{to{transform:translate(12px,-34px);opacity:.1}}
.rm-breathe{transform-box:fill-box;transform-origin:bottom;animation:rm-breathe 2.4s ease-in-out infinite alternate}@keyframes rm-breathe{to{transform:scale(1.03,.96)}}
`;

export function RoomDiorama({
  timePhase,
  equippedAccessoryId,
  placedItemIds,
  petStage,
  petName,
  happyPulse,
  onPatPet,
}: Props) {
  const placed = new Set(placedItemIds);
  const sky = SKY_BY_PHASE[timePhase] ?? SKY_BY_PHASE.day;

  const showRibbon = equippedAccessoryId === 'acc_ribbon_bow' || placed.has('acc_ribbon_bow');
  const showGlasses = equippedAccessoryId === 'acc_star_glasses' || placed.has('acc_star_glasses');
  const showChefHat = equippedAccessoryId === 'acc_chef_hat' || placed.has('acc_chef_hat');
  const showExplorerHat = equippedAccessoryId === 'acc_explorer_hat' || placed.has('acc_explorer_hat');
  const showCrown = equippedAccessoryId === 'acc_golden_crown' || placed.has('acc_golden_crown');

  return (
    <div className="relative w-full aspect-[16/10] rounded-2xl border-2 border-amber-300 bg-amber-50 overflow-hidden shadow-inner select-none">
      {/* Room Wall & Wooden Floor SVG */}
      <svg viewBox="0 0 640 400" className="w-full h-full block" aria-label="Kamar Si 0">
        <style>{ROOM_CSS}</style>
        <defs>
          <pattern id="rm-wall" width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill="#FEF3C7" /><rect width="16" height="40" fill="#FDECC8" /><circle cx="28" cy="20" r="3" fill="#FBD38D" />
          </pattern>
          <radialGradient id="rm-glow"><stop offset="0" stopColor="#FEF08A" stopOpacity=".9" /><stop offset="1" stopColor="#FEF08A" stopOpacity="0" /></radialGradient>
          <linearGradient id="rm-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        {/* Wall */}
        <rect x="0" y="0" width="640" height="278" fill="url(#rm-wall)" />
        {/* Warm Wainscoting */}
        <rect x="0" y="218" width="640" height="60" fill="#FDE68A" />
        <line x1="0" y1="218" x2="640" y2="218" stroke="#D97706" strokeWidth="3" />

        {/* Wooden Floor */}
        <rect x="0" y="278" width="640" height="122" fill="#D97706" />
        <rect x="0" y="278" width="640" height="14" fill="#B45309" opacity="0.45" />
        {[308, 338, 368].map((y) => (
          <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#92400E" strokeWidth="2" opacity="0.4" />
        ))}

        {/* Garis papan lantai berperspektif */}
        {[-3, -2, -1, 0, 1, 2, 3].map((k) => <line key={k} x1={320 + k * 95} y1="278" x2={320 + k * 150} y2="400" stroke="#92400E" strokeWidth="2" opacity="0.35" />)}

        {/* Arched Window showing live island sky */}
        <g>
          <path d="M245 190 L245 96 A75 68 0 0 1 395 96 L395 190 Z" fill={sky.top} />
          <rect x="245" y="135" width="150" height="55" fill={sky.bottom} opacity="0.7" />
          <circle cx="352" cy="96" r="18" fill={sky.orb} />
          <path d="M245 190 L245 96 A75 68 0 0 1 395 96 L395 190 Z" fill="none" stroke="#92400E" strokeWidth="9" />
          <line x1="320" y1="29" x2="320" y2="190" stroke="#92400E" strokeWidth="5" />
          <line x1="245" y1="125" x2="395" y2="125" stroke="#92400E" strokeWidth="5" />
          {/* Sill */}
          <rect x="234" y="188" width="172" height="12" rx="5" fill="#B45309" />
        </g>

        {/* Awan bergerak, berkas cahaya, dan tirai */}
        <g className="rm-cloud" fill="#fff" opacity="0.85"><ellipse cx="285" cy="80" rx="20" ry="9" /><ellipse cx="300" cy="74" rx="13" ry="9" /></g>
        <path d="M250 198H390L470 330H170Z" fill="url(#rm-beam)" />
        {[[238, 1], [402, -1]].map(([x, d]) => (
          <g key={x} className="rm-curtain">
            <path d={`M${x} 40q${d * 34} 45 ${d * 8} 98q${d * -10} 30 ${d * 12} 62h${d * -34}z`} fill="#FB7185" stroke="#BE123C" strokeWidth="2.5" />
            <ellipse cx={x + d * 2} cy="138" rx="12" ry="5" fill="#FACC15" />
          </g>
        ))}
        <rect x="216" y="32" width="208" height="8" rx="4" fill="#92400E" />

        {/* Jam dinding berbandul */}
        <g transform="translate(214, 96)">
          <g className="rm-pendulum"><line y2="46" stroke="#92400E" strokeWidth="3" /><circle cy="48" r="7" fill="#FACC15" stroke="#B45309" strokeWidth="2" /></g>
          <circle r="19" fill="#fff" stroke="#B45309" strokeWidth="5" /><path d="M0-11V0L8 5" stroke="#16324f" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        {/* Papan hitung */}
        <g transform="translate(440, 100) rotate(3)">
          <rect width="104" height="66" rx="6" fill="#166534" stroke="#B45309" strokeWidth="6" />
          <text x="52" y="32" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">1 + 1 = 2</text>
          <text x="52" y="54" textAnchor="middle" fontSize="15" fill="#FDE047">★ ★ ★</text>
        </g>
        {/* Lampu berdiri */}
        <g transform="translate(604, 150)">
          <circle className="rm-glow" cy="8" r="62" fill="url(#rm-glow)" />
          <rect x="-3" y="20" width="6" height="150" fill="#78350F" /><ellipse cy="172" rx="22" ry="6" fill="#78350F" />
          <path d="M-22 22-12-10H12L22 22Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="3" />
        </g>
        {/* Tanaman pot */}
        <g transform="translate(44, 300)">
          <g className="rm-leaf" fill="#22C55E" stroke="#15803D" strokeWidth="2"><ellipse cx="-14" cy="-30" rx="11" ry="24" transform="rotate(-28 -14 -30)" /><ellipse cx="14" cy="-30" rx="11" ry="24" transform="rotate(28 14 -30)" /><ellipse cy="-42" rx="12" ry="28" /></g>
          <path d="M-22-8H22L15 30H-15Z" fill="#EA580C" stroke="#9A3412" strokeWidth="3" />
        </g>
        {/* Balok mainan */}
        {[[548, 332, '#38BDF8', '1'], [580, 332, '#F472B6', '2'], [564, 302, '#4ADE80', '3']].map(([x, y, c, n]) => (
          <g key={n}><rect x={x} y={y} width="30" height="30" rx="5" fill={String(c)} stroke="#0003" strokeWidth="3" /><text x={Number(x) + 15} y={Number(y) + 22} textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff">{n}</text></g>
        ))}
        {/* Debu cahaya */}
        {[[280, 210], [340, 250], [310, 180], [372, 225]].map(([x, y], i) => <circle key={i} className="rm-dust" style={{ animationDelay: `${i * -1.7}s` }} cx={x} cy={y} r="2.5" fill="#fff" />)}

        {/* Left Wooden Shelf */}
        <g>
          <rect x="44" y="168" width="136" height="12" rx="5" fill="#B45309" />
          <rect x="64" y="180" width="12" height="14" rx="2" fill="#92400E" />
          <rect x="148" y="180" width="12" height="14" rx="2" fill="#92400E" />
          {/* Default small wooden books */}
          <rect x="58" y="140" width="12" height="28" rx="2" fill="#38BDF8" />
          <rect x="72" y="145" width="11" height="23" rx="2" fill="#4ADE80" />
          <rect x="85" y="138" width="12" height="30" rx="2" fill="#FB923C" />
        </g>

        {/* Right Side Table / Pedestal */}
        <g>
          <rect x="476" y="242" width="112" height="12" rx="5" fill="#B45309" />
          <rect x="494" y="254" width="12" height="44" rx="3" fill="#92400E" />
          <rect x="558" y="254" width="12" height="44" rx="3" fill="#92400E" />
        </g>

        {/* Cozy Woven Round Rug */}
        <ellipse cx="320" cy="336" rx="188" ry="42" fill="#FEF9C3" stroke="#F59E0B" strokeWidth="5" />
        <ellipse cx="320" cy="336" rx="146" ry="30" fill="#FDE68A" />

        {/* Placed Item: dec_menara_banners (Lavender & cream pattern banners on wall) */}
        {placed.has('dec_menara_banners') && (
          <g>
            <path d="M40 42 Q125 68 210 42" fill="none" stroke="#7C3AED" strokeWidth="3" />
            <polygon points="62,47 78,76 92,53" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
            <polygon points="108,55 124,84 140,55" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
            <polygon points="156,53 172,80 186,47" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
            <path d="M430 42 Q515 68 600 42" fill="none" stroke="#7C3AED" strokeWidth="3" />
            <polygon points="452,47 468,76 482,53" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
            <polygon points="498,55 514,84 530,55" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
            <polygon points="546,53 562,80 576,47" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
          </g>
        )}

        {/* Placed Item: dec_desa_lanterns (Warm hanging wooden lanterns) */}
        {placed.has('dec_desa_lanterns') && (
          <g>
            <line x1="150" y1="0" x2="150" y2="34" stroke="#78350F" strokeWidth="3" />
            <ellipse cx="150" cy="52" rx="18" ry="20" fill="#FB923C" stroke="#9A3412" strokeWidth="2.5" />
            <ellipse cx="150" cy="52" rx="9" ry="12" fill="#FEF08A" />
            <line x1="490" y1="0" x2="490" y2="34" stroke="#78350F" strokeWidth="3" />
            <ellipse cx="490" cy="52" rx="18" ry="20" fill="#FB923C" stroke="#9A3412" strokeWidth="2.5" />
            <ellipse cx="490" cy="52" rx="9" ry="12" fill="#FEF08A" />
          </g>
        )}

        {/* Placed Item: dec_teluk_lighthouse (Mini lighthouse on left shelf) */}
        {placed.has('dec_teluk_lighthouse') && (
          <g>
            <polygon points="122,168 158,168 151,106 129,106" fill="#F8FAFC" stroke="#991B1B" strokeWidth="2.5" />
            <polygon points="126,136 154,136 152,122 128,122" fill="#EF4444" />
            <rect x="131" y="92" width="18" height="14" rx="2" fill="#FEF08A" stroke="#991B1B" strokeWidth="2" />
            <polygon points="126,92 154,92 140,78" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
          </g>
        )}

        {/* Placed Item: dec_pasar_pinwheels (Colorful pinwheel on windowsill) */}
        {placed.has('dec_pasar_pinwheels') && (
          <g>
            <rect x="266" y="148" width="4" height="40" fill="#78350F" />
            <circle cx="268" cy="146" r="14" fill="none" />
            <polygon points="268,146 254,134 268,128" fill="#FB7185" />
            <polygon points="268,146 280,132 286,146" fill="#FACC15" />
            <polygon points="268,146 282,158 268,164" fill="#38BDF8" />
            <polygon points="268,146 256,160 250,146" fill="#4ADE80" />
            <circle cx="268" cy="146" r="3.5" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.5" />
          </g>
        )}

        {/* Placed Item: dec_island_fireworks_arch (Mini Festival Arch on right table) */}
        {placed.has('dec_island_fireworks_arch') && (
          <g>
            <rect x="498" y="184" width="10" height="58" rx="3" fill="#EA580C" />
            <rect x="556" y="184" width="10" height="58" rx="3" fill="#EA580C" />
            <path d="M490 184 Q532 150 574 184" fill="none" stroke="#F59E0B" strokeWidth="10" strokeLinecap="round" />
            <circle cx="532" cy="160" r="6" fill="#FACC15" />
          </g>
        )}

        {/* Placed Companions in Air */}
        {placed.has('comp_butterfly') && (
          <g transform="translate(185, 88)">
            <ellipse cx="-8" cy="0" rx="10" ry="7" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
            <ellipse cx="8" cy="0" rx="10" ry="7" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
            <rect x="-2" y="-7" width="4" height="15" rx="2" fill="#334155" />
          </g>
        )}
        {placed.has('comp_bluebird') && (
          <g transform="translate(432, 96)">
            <ellipse cx="0" cy="0" rx="15" ry="11" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
            <polygon points="-14,-2 -22,2 -14,5" fill="#F59E0B" />
            <circle cx="-6" cy="-3" r="2" fill="#0F172A" />
          </g>
        )}
        {placed.has('comp_firefly') && (
          <g transform="translate(362, 152)">
            <circle cx="0" cy="0" r="14" fill="#FDE047" opacity="0.35" />
            <circle cx="0" cy="0" r="6" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
          </g>
        )}
        {placed.has('comp_mini_paper_dragon') && (
          <g transform="translate(438, 154)">
            <polygon points="-16,12 -4,-10 8,4 22,-14 18,12" fill="#10B981" stroke="#065F46" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="8" cy="-4" r="1.8" fill="#0F172A" />
          </g>
        )}

        {/* Si 0 Mascot standing happily in center of room */}
        <g transform="translate(245, 212)"><g className="rm-breathe">
          <ellipse cx="0" cy="116" rx="34" ry="8" fill="#0F172A" opacity="0.16" />
          {/* Badan angka nol, sama seperti Si 0 di game */}
          <ellipse cx="0" cy="64" rx="36" ry="48" fill="#FFFFFF" stroke="#A5B4FC" strokeWidth="4" />
          <ellipse cx="0" cy="88" rx="12" ry="16" fill="#FDE68A" stroke="#A5B4FC" strokeWidth="3" />
          {/* Face */}
          <circle cx="-13" cy="54" r="4.5" fill="#0F172A" />
          <circle cx="13" cy="54" r="4.5" fill="#0F172A" />
          <circle cx="-14" cy="52" r="1.5" fill="#FFFFFF" />
          <circle cx="12" cy="52" r="1.5" fill="#FFFFFF" />
          <circle cx="-21" cy="63" r="4" fill="#FB7185" opacity="0.5" />
          <circle cx="21" cy="63" r="4" fill="#FB7185" opacity="0.5" />
          <path d="M-8 66 Q0 74 8 66" fill="none" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />

          {/* Si 0 Accessories */}
          {showGlasses && (
            <g>
              <polygon points="-13,44 -9,50 -3,51 -8,55 -7,61 -13,58 -19,61 -18,55 -23,51 -17,50" fill="none" stroke="#0EA5E9" strokeWidth="2.5" />
              <polygon points="13,44 17,50 23,51 18,55 19,61 13,58 7,61 8,55 3,51 9,50" fill="none" stroke="#0EA5E9" strokeWidth="2.5" />
              <line x1="-4" y1="53" x2="4" y2="53" stroke="#0EA5E9" strokeWidth="2.5" />
            </g>
          )}
          {showRibbon && (
            <g transform="translate(0, 14)">
              <polygon points="0,0 -16,-9 -16,9" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <polygon points="0,0 16,-9 16,9" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <circle cx="0" cy="0" r="4.5" fill="#FCA5A5" stroke="#991B1B" strokeWidth="1.5" />
            </g>
          )}
          {showChefHat && (
            <g transform="translate(0, 12)">
              <rect x="-18" y="-8" width="36" height="12" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="-10" cy="-16" r="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="0" cy="-20" r="12" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="10" cy="-16" r="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            </g>
          )}
          {showExplorerHat && (
            <g transform="translate(0, 14)">
              <ellipse cx="0" cy="0" rx="28" ry="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
              <path d="M-16 0 L-12 -16 L12 -16 L16 0 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
            </g>
          )}
          {showCrown && (
            <g transform="translate(0, 14)">
              <polygon points="-18,0 -16,-18 -6,-8 0,-22 6,-8 16,-18 18,0" fill="#FACC15" stroke="#B45309" strokeWidth="2.2" strokeLinejoin="round" />
            </g>
          )}
        </g></g>
      </svg>

      {/* Interactive Tuki Pet positioned beside Si 0 on the cozy rug */}
      <button
        type="button"
        onClick={onPatPet}
        title={`Sapa ${petName}`}
        className="group absolute bottom-[10%] left-[52%] -translate-x-1/4 flex flex-col items-center cursor-pointer focus:outline-none"
      >
        <PetIllustration
          stage={petStage}
          happyPulse={happyPulse}
          className="w-24 h-20 sm:w-32 sm:h-28 drop-shadow-md group-hover:scale-105 transition-transform"
        />
        <span className="mt-0.5 rounded-full bg-amber-950/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-100">
          {petName}
        </span>
      </button>
    </div>
  );
}
