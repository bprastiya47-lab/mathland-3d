import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { audioEngine } from '../../systems/audio';
import { useGameStore } from '../../store/useGameStore';

interface Props {
  variant?: 'settings' | 'pill';
  className?: string;
}

const HOLD_DURATION_MS = 3000;

export function HoldParentButton({ variant = 'settings', className = '' }: Props) {
  const openModal = useGameStore((s) => s.openModal);
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const stopHold = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
    triggeredRef.current = false;
    setHolding(false);
    setProgress(0);
  }, []);

  const tick = useCallback(
    (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(ratio);

      if (ratio >= 1 && !triggeredRef.current) {
        triggeredRef.current = true;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        startTimeRef.current = null;
        setHolding(false);
        setProgress(0);
        audioEngine.unlock();
        audioEngine.playSfx('chime');
        openModal('parent');
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [openModal]
  );

  const startHold = useCallback(() => {
    if (startTimeRef.current !== null) return;
    audioEngine.unlock();
    triggeredRef.current = false;
    startTimeRef.current = performance.now();
    setHolding(true);
    setProgress(0);
    rafRef.current = window.requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const remainingSec = Math.max(1, Math.ceil((HOLD_DURATION_MS * (1 - progress)) / 1000));
  const isPill = variant === 'pill';

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onBlur={stopHold}
      onKeyDown={(e) => {
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          stopHold();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Layar Orang Tua, tekan dan tahan selama 3 detik untuk membuka"
      className={`relative overflow-hidden select-none touch-none cursor-pointer transition ${
        isPill
          ? 'clay-pill min-h-[48px] flex items-center gap-2 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:scale-[1.02]'
          : 'w-full min-h-[56px] flex items-center justify-between rounded-2xl bg-slate-100 hover:bg-slate-200/80 border-2 border-slate-300 px-4 py-3 text-left text-slate-900'
      } ${className}`}
    >
      {/* Hold fill bar */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 transition-none pointer-events-none ${
          isPill ? 'bg-sky-500/45' : 'bg-sky-300/60'
        }`}
        style={{ width: `${Math.round(progress * 100)}%` }}
      />

      {isPill ? (
        <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
          <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
          <span>{holding ? `Tahan ${remainingSec} dtk...` : 'Orang Tua (Tahan 3 dtk)'}</span>
        </span>
      ) : (
        <>
          <div className="relative z-10 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0" />
            <div>
              <div className="font-display text-base font-bold text-slate-900">
                {holding ? `Terus tahan (${remainingSec} detik)...` : 'Layar Orang Tua'}
              </div>
              <div className="text-xs font-semibold text-slate-600">
                Tekan dan tahan 3 detik untuk melihat ringkasan belajar anak
              </div>
            </div>
          </div>
          <span className="relative z-10 rounded-full bg-slate-800 text-white px-3 py-1 text-xs font-extrabold whitespace-nowrap shrink-0">
            {holding ? `${Math.round(progress * 100)}%` : 'Tahan 3 dtk'}
          </span>
        </>
      )}
    </button>
  );
}
