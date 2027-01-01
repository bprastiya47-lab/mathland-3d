import { useRef, useState } from 'react';
import { Hand } from 'lucide-react';

interface TouchControlsProps {
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  interactLabel?: string | null;
  onInteract?: () => void;
  disabled?: boolean;
}

/**
 * Virtual Joystick & Context Interact Button for mobile / touch screens.
 * Writes directly into joystickRef so movement never causes React re-renders.
 */
export function TouchControls({
  joystickRef,
  interactLabel,
  onInteract,
  disabled = false,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  if (disabled) return null;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const nx = dist > 2 ? Math.cos(ang) * (clamped / maxR) : 0;
    const ny = dist > 2 ? Math.sin(ang) * (clamped / maxR) : 0;
    joystickRef.current.x = nx;
    joystickRef.current.y = ny;
    setKnob({ x: nx * maxR, y: ny * maxR });
  };

  const reset = () => {
    activeIdRef.current = null;
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
    setKnob({ x: 0, y: 0 });
  };

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-24 z-20 flex items-end justify-between sm:hidden">
      {/* Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          activeIdRef.current = e.pointerId;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeIdRef.current === e.pointerId) {
            updateFromPointer(e.clientX, e.clientY);
          }
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className="pointer-events-auto relative w-24 h-24 rounded-full bg-slate-900/55 border-2 border-amber-200/50 backdrop-blur-md flex items-center justify-center touch-none shadow-lg"
      >
        <div
          className="w-10 h-10 rounded-full bg-amber-300/90 border-2 border-white shadow"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Interact Action Button */}
      {interactLabel && onInteract && (
        <button
          onClick={onInteract}
          className="pointer-events-auto min-h-[48px] flex items-center gap-1.5 rounded-full bg-amber-400 active:bg-amber-300 border-2 border-amber-100 px-5 py-2.5 text-amber-950 font-display text-sm font-bold shadow-lg"
        >
          <Hand className="w-4 h-4" />
          <span>Aksi</span>
        </button>
      )}
    </div>
  );
}
