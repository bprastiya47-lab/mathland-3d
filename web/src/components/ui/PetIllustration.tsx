interface Props {
  stage: number;
  happyPulse?: boolean;
  className?: string;
}

export function PetIllustration({ stage, happyPulse = false, className = 'w-28 h-28' }: Props) {
  return (
    <svg
      viewBox="0 0 140 120"
      className={`${className} transition-transform duration-300 ${happyPulse ? '-translate-y-2 scale-105' : ''}`}
      aria-hidden="true"
    >
      {/* Warm shadow */}
      <ellipse cx="70" cy="105" rx={stage === 1 ? 26 : 38} ry="8" fill="#0F172A" opacity="0.16" />

      {stage <= 1 && (
        <g>
          {/* Nest */}
          <ellipse cx="70" cy="96" rx="34" ry="11" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
          <ellipse cx="70" cy="92" rx="28" ry="8" fill="#FDE68A" />
          {/* Warm wooden egg */}
          <ellipse cx="70" cy="68" rx="21" ry="27" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" />
          <path d="M53 66 Q61 58 69 66 Q77 74 87 64" fill="none" stroke="#14B8A6" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="62" cy="54" r="3" fill="#F59E0B" />
          <circle cx="77" cy="78" r="3.5" fill="#F59E0B" />
        </g>
      )}

      {stage === 2 && (
        <g>
          {/* Small baby turtle */}
          <ellipse cx="52" cy="94" rx="8" ry="6" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.5" />
          <ellipse cx="82" cy="94" rx="8" ry="6" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.5" />
          <path d="M40 82 A28 24 0 0 1 94 82 Z" fill="#14B8A6" stroke="#115E59" strokeWidth="3" />
          <rect x="40" y="80" width="54" height="9" rx="4.5" fill="#FDE68A" stroke="#115E59" strokeWidth="2.5" />
          <circle cx="99" cy="72" r="12" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.8" />
          <circle cx="103" cy="69" r="2.6" fill="#0F172A" />
          <path d="M98 76 Q103 79 107 76" fill="none" stroke="#115E59" strokeWidth="2" strokeLinecap="round" />
          <path d="M67 58 Q63 48 56 50 Q62 57 67 58 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="1.8" />
        </g>
      )}

      {stage === 3 && (
        <g>
          {/* Young cheerful turtle with scarf & hex pattern */}
          <ellipse cx="47" cy="96" rx="9" ry="7" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.5" />
          <ellipse cx="85" cy="96" rx="9" ry="7" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.5" />
          <path d="M34 83 A34 30 0 0 1 100 83 Z" fill="#0D9488" stroke="#115E59" strokeWidth="3" />
          <polygon points="67,56 76,63 72,73 62,73 58,63" fill="#2DD4BF" stroke="#115E59" strokeWidth="2" />
          <rect x="34" y="80" width="66" height="10" rx="5" fill="#FDE68A" stroke="#115E59" strokeWidth="2.5" />
          <circle cx="106" cy="68" r="13.5" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.8" />
          {/* Red cozy bandana */}
          <path d="M92 75 Q102 82 112 75 L100 85 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" />
          <circle cx="110" cy="65" r="2.8" fill="#0F172A" />
          <circle cx="109" cy="64" r="0.9" fill="#FFFFFF" />
          <path d="M104 72 Q110 76 115 72" fill="none" stroke="#115E59" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {stage === 4 && (
        <g>
          {/* Guardian turtle with star crest & glowing shell */}
          <ellipse cx="44" cy="96" rx="10" ry="7.5" fill="#2DD4BF" stroke="#115E59" strokeWidth="2.5" />
          <ellipse cx="86" cy="96" rx="10" ry="7.5" fill="#2DD4BF" stroke="#115E59" strokeWidth="2.5" />
          <path d="M29 84 A39 34 0 0 1 105 84 Z" fill="#0F766E" stroke="#134E4A" strokeWidth="3.2" />
          <polygon points="67,54 78,63 74,76 60,76 56,63" fill="#14B8A6" stroke="#99F6E4" strokeWidth="2.2" />
          <polygon points="67,59 69,64 74,64 70,67 71,72 67,69 63,72 64,67 60,64 65,64" fill="#FACC15" />
          <rect x="29" y="81" width="76" height="10" rx="5" fill="#FDE047" stroke="#854D0E" strokeWidth="2.5" />
          <circle cx="110" cy="64" r="14.5" fill="#5EEAD4" stroke="#134E4A" strokeWidth="2.8" />
          <path d="M96 72 Q107 80 116 72 L103 84 Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.8" />
          <circle cx="114" cy="61" r="3" fill="#0F172A" />
          <circle cx="113" cy="60" r="1" fill="#FFFFFF" />
          <path d="M108 69 Q114 73 119 69" fill="none" stroke="#134E4A" strokeWidth="2.3" strokeLinecap="round" />
        </g>
      )}

      {stage >= 5 && (
        <g>
          {/* Grand Harmony Turtle */}
          <circle cx="67" cy="64" r="46" fill="#FACC15" opacity="0.16" />
          <ellipse cx="42" cy="97" rx="11" ry="8" fill="#2DD4BF" stroke="#115E59" strokeWidth="2.5" />
          <ellipse cx="88" cy="97" rx="11" ry="8" fill="#2DD4BF" stroke="#115E59" strokeWidth="2.5" />
          <path d="M25 84 A43 38 0 0 1 109 84 Z" fill="#0D9488" stroke="#115E59" strokeWidth="3.2" />
          <polygon points="67,50 80,60 75,76 59,76 54,60" fill="#34D399" stroke="#FDE047" strokeWidth="2.5" />
          <polygon points="67,56 70,62 76,62 71,66 73,72 67,68 61,72 63,66 58,62 64,62" fill="#FACC15" />
          <rect x="25" y="81" width="84" height="11" rx="5.5" fill="#FACC15" stroke="#92400E" strokeWidth="2.6" />
          {/* Crown flower */}
          <circle cx="112" cy="44" r="5" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          <circle cx="112" cy="62" r="15" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.8" />
          <path d="M97 70 Q108 79 118 70 L105 84 Z" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="1.8" />
          <circle cx="116" cy="59" r="3" fill="#0F172A" />
          <circle cx="115" cy="58" r="1" fill="#FFFFFF" />
          <path d="M110 67 Q116 71 121 67" fill="none" stroke="#115E59" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
