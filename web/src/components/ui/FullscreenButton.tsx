import { Maximize2, Minimize2 } from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen';

interface FullscreenButtonProps {
  variant?: 'pill' | 'minigame' | 'duel' | 'card';
  compact?: boolean;
}

export function FullscreenButton({ variant = 'pill', compact = false }: FullscreenButtonProps) {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const Icon = isFullscreen ? Minimize2 : Maximize2;
  const label = isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh';

  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        className="w-full min-h-[52px] flex items-center justify-between rounded-2xl bg-white hover:bg-slate-50 border-2 border-sky-200 px-4 py-2.5 text-left transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <Icon className="w-5 h-5 text-sky-600 shrink-0" />
          <div>
            <div className="text-xs font-bold text-slate-500">Tampilan Layar</div>
            <div className="font-display text-base font-bold text-slate-900">
              {isFullscreen ? 'Layar Penuh Aktif' : 'Layar Normal'}
            </div>
          </div>
        </div>
        <span className="rounded-full bg-sky-600 text-white px-3 py-1 text-xs font-extrabold">
          {isFullscreen ? 'Keluar' : 'Layar Penuh'}
        </span>
      </button>
    );
  }

  if (variant === 'minigame') {
    return (
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        aria-label={label}
        title={label}
        className="mg-fs"
      >
        <Icon size={20} />
      </button>
    );
  }

  if (variant === 'duel') {
    return (
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        aria-label={label}
        title={label}
        className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 text-xs sm:text-sm font-bold cursor-pointer shrink-0"
      >
        <Icon className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void toggleFullscreen()}
      aria-label={label}
      title={label}
      className={`clay-pill min-h-[48px] flex items-center justify-center gap-1.5 rounded-full py-2 text-xs sm:text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer ${
        compact ? 'min-w-[48px] px-3' : 'px-3.5 sm:px-4'
      }`}
    >
      <Icon className="w-4 h-4 text-sky-300 shrink-0" />
      {!compact && <span className="hidden sm:inline whitespace-nowrap">{label}</span>}
    </button>
  );
}
