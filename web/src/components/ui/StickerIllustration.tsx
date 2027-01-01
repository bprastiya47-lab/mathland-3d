interface Props {
  stickerId: string;
  locked?: boolean;
  className?: string;
}

export function StickerIllustration({ stickerId, locked = false, className = 'w-20 h-20' }: Props) {
  const opacity = locked ? 0.25 : 1;

  const renderShape = () => {
    switch (stickerId) {
      case 'stk_kucing_pulau':
        return (
          <g>
            <polygon points="24,36 30,16 44,28" fill="#F59E0B" />
            <polygon points="76,36 70,16 56,28" fill="#F59E0B" />
            <polygon points="27,33 31,21 40,29" fill="#FDE68A" />
            <polygon points="73,33 69,21 60,29" fill="#FDE68A" />
            <circle cx="50" cy="54" r="26" fill="#FBBF24" stroke="#B45309" strokeWidth="3" />
            <circle cx="40" cy="50" r="3.5" fill="#1E293B" />
            <circle cx="60" cy="50" r="3.5" fill="#1E293B" />
            <polygon points="50,55 46,60 54,60" fill="#EA580C" />
            <path d="M43 64 Q50 69 57 64" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="20" y1="53" x2="32" y2="55" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            <line x1="20" y1="59" x2="32" y2="59" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            <line x1="80" y1="53" x2="68" y2="55" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            <line x1="80" y1="59" x2="68" y2="59" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'stk_lingkaran_surya':
        return (
          <g>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="50"
                y1="14"
                x2="50"
                y2="22"
                stroke="#EA580C"
                strokeWidth="4"
                strokeLinecap="round"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            <circle cx="50" cy="50" r="24" fill="#FB923C" stroke="#9A3412" strokeWidth="3" />
            <circle cx="43" cy="46" r="2.8" fill="#1E293B" />
            <circle cx="57" cy="46" r="2.8" fill="#1E293B" />
            <path d="M43 56 Q50 62 57 56" fill="none" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'stk_penguin_adil':
        return (
          <g>
            <ellipse cx="50" cy="56" rx="24" ry="28" fill="#1E293B" />
            <ellipse cx="50" cy="60" rx="16" ry="20" fill="#F8FAFC" />
            <circle cx="42" cy="44" r="3" fill="#0F172A" />
            <circle cx="58" cy="44" r="3" fill="#0F172A" />
            <circle cx="42" cy="44" r="4.5" fill="#F8FAFC" />
            <circle cx="58" cy="44" r="4.5" fill="#F8FAFC" />
            <circle cx="42" cy="44" r="2.3" fill="#0F172A" />
            <circle cx="58" cy="44" r="2.3" fill="#0F172A" />
            <polygon points="44,50 56,50 50,57" fill="#F59E0B" />
            <ellipse cx="38" cy="83" rx="6" ry="3.5" fill="#F59E0B" />
            <ellipse cx="62" cy="83" rx="6" ry="3.5" fill="#F59E0B" />
          </g>
        );
      case 'stk_segitiga_layar':
        return (
          <g>
            <polygon points="50,18 82,76 18,76" fill="#4ADE80" stroke="#15803D" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="43" cy="54" r="2.6" fill="#14532D" />
            <circle cx="57" cy="54" r="2.6" fill="#14532D" />
            <path d="M44 63 Q50 68 56 63" fill="none" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'stk_katak_lompat':
        return (
          <g>
            <circle cx="35" cy="34" r="10" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
            <circle cx="65" cy="34" r="10" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
            <ellipse cx="50" cy="58" rx="26" ry="20" fill="#4ADE80" stroke="#15803D" strokeWidth="3" />
            <circle cx="35" cy="34" r="4" fill="#FFFFFF" />
            <circle cx="65" cy="34" r="4" fill="#FFFFFF" />
            <circle cx="35" cy="34" r="2" fill="#0F172A" />
            <circle cx="65" cy="34" r="2" fill="#0F172A" />
            <path d="M38 60 Q50 68 62 60" fill="none" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'stk_persegi_kayu':
        return (
          <g>
            <rect x="23" y="23" width="54" height="54" rx="8" fill="#FBBF24" stroke="#B45309" strokeWidth="3.5" />
            <rect x="30" y="30" width="40" height="40" rx="4" fill="none" stroke="#FEF3C7" strokeWidth="2" />
            <circle cx="42" cy="46" r="2.8" fill="#78350F" />
            <circle cx="58" cy="46" r="2.8" fill="#78350F" />
            <path d="M43 58 Q50 63 57 58" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'stk_kupu_pastel':
        return (
          <g>
            <ellipse cx="34" cy="42" rx="18" ry="14" fill="#F472B6" stroke="#9D174D" strokeWidth="2.5" />
            <ellipse cx="66" cy="42" rx="18" ry="14" fill="#F472B6" stroke="#9D174D" strokeWidth="2.5" />
            <ellipse cx="37" cy="64" rx="13" ry="11" fill="#FBCFE8" stroke="#9D174D" strokeWidth="2.5" />
            <ellipse cx="63" cy="64" rx="13" ry="11" fill="#FBCFE8" stroke="#9D174D" strokeWidth="2.5" />
            <rect x="46" y="30" width="8" height="40" rx="4" fill="#334155" />
            <path d="M47 30 Q41 20 35 22" fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M53 30 Q59 20 65 22" fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'stk_kubus_angka':
        return (
          <g>
            <polygon points="50,16 80,32 50,48 20,32" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="20,32 50,48 50,82 20,66" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="80,32 50,48 50,82 80,66" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2.8" strokeLinejoin="round" />
          </g>
        );
      case 'stk_burung_biru':
        return (
          <g>
            <ellipse cx="52" cy="54" rx="24" ry="20" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
            <ellipse cx="46" cy="56" rx="13" ry="11" fill="#BAE6FD" />
            <polygon points="28,50 18,54 28,59" fill="#F59E0B" />
            <circle cx="38" cy="48" r="3" fill="#0F172A" />
            <polygon points="62,48 80,38 72,56" fill="#0284C7" />
          </g>
        );
      case 'stk_tabung_mercusuar':
        return (
          <g>
            <rect x="30" y="28" width="40" height="46" fill="#F87171" stroke="#991B1B" strokeWidth="3" />
            <rect x="30" y="45" width="40" height="12" fill="#FEF2F2" />
            <ellipse cx="50" cy="28" rx="20" ry="7" fill="#FCA5A5" stroke="#991B1B" strokeWidth="3" />
            <ellipse cx="50" cy="74" rx="20" ry="7" fill="#EF4444" stroke="#991B1B" strokeWidth="3" />
          </g>
        );
      case 'stk_kurakura_teluk':
        return (
          <g>
            <path d="M22 60 A26 24 0 0 1 74 60 Z" fill="#14B8A6" stroke="#115E59" strokeWidth="3" />
            <circle cx="79" cy="52" r="9" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.5" />
            <circle cx="81" cy="50" r="2.2" fill="#0F172A" />
            <rect x="26" y="60" width="50" height="8" rx="4" fill="#FDE68A" stroke="#115E59" strokeWidth="2.5" />
            <ellipse cx="34" cy="72" rx="6" ry="5" fill="#5EEAD4" stroke="#115E59" strokeWidth="2" />
            <ellipse cx="64" cy="72" rx="6" ry="5" fill="#5EEAD4" stroke="#115E59" strokeWidth="2" />
          </g>
        );
      case 'stk_kerucut_pesta':
        return (
          <g>
            <polygon points="50,16 76,72 24,72" fill="#C084FC" stroke="#6B21A8" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="50" cy="72" rx="26" ry="8" fill="#A855F7" stroke="#6B21A8" strokeWidth="3" />
            <circle cx="50" cy="15" r="5" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
          </g>
        );
      case 'stk_kunang_emas':
        return (
          <g>
            <ellipse cx="34" cy="44" rx="14" ry="8" transform="rotate(-25 34 44)" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
            <ellipse cx="66" cy="44" rx="14" ry="8" transform="rotate(25 66 44)" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
            <ellipse cx="50" cy="58" rx="12" ry="18" fill="#FACC15" stroke="#854D0E" strokeWidth="2.5" />
            <circle cx="50" cy="36" r="10" fill="#334155" />
            <circle cx="46" cy="35" r="2" fill="#FFFFFF" />
            <circle cx="54" cy="35" r="2" fill="#FFFFFF" />
          </g>
        );
      case 'stk_bola_harmoni':
        return (
          <g>
            <circle cx="50" cy="50" r="28" fill="#FB7185" stroke="#9F1239" strokeWidth="3" />
            <path d="M22 50 Q50 38 78 50" fill="none" stroke="#FFE4E6" strokeWidth="2.5" />
            <path d="M24 58 Q50 68 76 58" fill="none" stroke="#FFE4E6" strokeWidth="2.5" />
            <circle cx="38" cy="36" r="5" fill="#FFE4E6" opacity="0.65" />
          </g>
        );
      case 'stk_rubah_menara':
        return (
          <g>
            <polygon points="22,20 40,36 24,48" fill="#EA580C" />
            <polygon points="78,20 60,36 76,48" fill="#EA580C" />
            <polygon points="50,78 22,44 78,44" fill="#FB923C" stroke="#9A3412" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="50,78 32,56 68,56" fill="#FFF7ED" />
            <circle cx="40" cy="48" r="2.8" fill="#1E293B" />
            <circle cx="60" cy="48" r="2.8" fill="#1E293B" />
            <circle cx="50" cy="74" r="4" fill="#1E293B" />
          </g>
        );
      case 'stk_prisma_kristal':
        return (
          <g>
            <polygon points="34,26 54,74 16,74" fill="#C4B5FD" stroke="#5B21B6" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="34,26 68,26 84,74 54,74" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="2.8" strokeLinejoin="round" />
          </g>
        );
      case 'stk_lumba_teluk':
        return (
          <g>
            <path d="M22 64 Q36 28 72 44 Q82 50 84 56 Q72 58 64 56 Q52 68 32 68 L20 76 L26 64 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="67" cy="48" r="2.5" fill="#0F172A" />
          </g>
        );
      case 'stk_segilima_emas':
        return (
          <g>
            <polygon points="50,18 80,40 68,76 32,76 20,40" fill="#FBBF24" stroke="#B45309" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="42" cy="49" r="2.8" fill="#78350F" />
            <circle cx="58" cy="49" r="2.8" fill="#78350F" />
            <path d="M43 60 Q50 65 57 60" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'stk_naga_origami':
        return (
          <g>
            <polygon points="18,68 42,36 58,54 82,30 74,68" fill="#10B981" stroke="#065F46" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="42,36 54,20 64,34 58,54" fill="#34D399" stroke="#065F46" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="56" cy="29" r="2.3" fill="#0F172A" />
          </g>
        );
      default:
        return (
          <g>
            <polygon
              points="50,14 60,36 84,39 66,55 71,79 50,67 29,79 34,55 16,39 40,36"
              fill="#FACC15"
              stroke="#B45309"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="43" cy="48" r="2.6" fill="#78350F" />
            <circle cx="57" cy="48" r="2.6" fill="#78350F" />
            <path d="M44 56 Q50 61 56 56" fill="none" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 100 100" className={className} style={{ opacity }} aria-hidden="true">
      {renderShape()}
    </svg>
  );
}
