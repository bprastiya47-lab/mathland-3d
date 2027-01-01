import { useEffect, useState } from 'react';
import { Maximize2, RotateCw } from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen';

function shouldRequireRotate(): boolean {
  if (typeof window === 'undefined') return false;
  const isPortrait = window.innerHeight > window.innerWidth;
  if (!isPortrait) return false;
  const isTouchPhone =
    window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth < 768;
  const isNarrowPhone = window.innerWidth < 600;
  return isTouchPhone || isNarrowPhone;
}

export function LandscapeGuard() {
  const { enterLandscapeFullscreen } = useFullscreen();
  const [blocked, setBlocked] = useState<boolean>(() => shouldRequireRotate());
  const [manualHint, setManualHint] = useState(false);

  useEffect(() => {
    const update = () => {
      const need = shouldRequireRotate();
      setBlocked(need);
      if (!need) setManualHint(false);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq = window.matchMedia?.('(orientation: portrait)');
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  if (!blocked) return null;

  const handleAutoRotate = async () => {
    const rotated = await enterLandscapeFullscreen();
    window.setTimeout(() => {
      if (!rotated && shouldRequireRotate()) {
        setManualHint(true);
      }
    }, 260);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="landscape-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#12263f] p-5 text-slate-900"
    >
      <style>{`
        @keyframes phone-tilt {
          0%, 20% { transform: rotate(0deg); }
          55%, 85% { transform: rotate(-90deg); }
          100% { transform: rotate(0deg); }
        }
        .lg-tilt {
          transform-box: fill-box;
          transform-origin: center;
          animation: phone-tilt 2.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lg-tilt { animation: none; transform: rotate(-90deg); }
        }
      `}</style>

      <div className="w-full max-w-sm rounded-3xl bg-[#fffdf5] border-4 border-amber-400 p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-28 w-28 items-center justify-center">
          <svg viewBox="0 0 120 120" className="h-28 w-28" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="#fef3c7" />
            <g className="lg-tilt">
              <rect x="40" y="24" width="40" height="72" rx="8" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
              <rect x="44" y="32" width="32" height="54" rx="4" fill="#38bdf8" />
              <ellipse cx="60" cy="59" rx="9" ry="12" fill="none" stroke="#fffbeb" strokeWidth="5.5" />
              <circle cx="57" cy="51" r="1.6" fill="#1e293b" />
              <circle cx="63" cy="51" r="1.6" fill="#1e293b" />
              <rect x="55" y="89" width="10" height="3" rx="1.5" fill="#94a3b8" />
            </g>
            <path
              d="M25 46 A38 38 0 0 1 46 24"
              fill="none"
              stroke="#d97706"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <polygon points="21,42 29,48 22,52" fill="#d97706" />
          </svg>
        </div>

        <h2 id="landscape-title" className="font-display text-2xl font-bold text-amber-950">
          Putar HP ke posisi miring
        </h2>
        <p className="mt-2 text-sm font-bold leading-relaxed text-slate-700">
          MathLand 3D dimainkan dengan layar mendatar supaya pulau dan semua tombolnya muat lega.
        </p>

        <button
          type="button"
          onClick={() => void handleAutoRotate()}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-amber-400 px-5 py-3 font-display text-base font-bold text-amber-950 transition hover:bg-amber-300 active:translate-y-0.5 cursor-pointer"
        >
          <Maximize2 className="h-4 w-4 shrink-0" />
          <span>Layar Penuh & Miring</span>
        </button>

        {manualHint && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800">
            <RotateCw className="h-3.5 w-3.5 shrink-0" />
            <span>Putar HP kamu secara manual dan matikan kunci rotasi.</span>
          </p>
        )}
      </div>
    </div>
  );
}
