import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { audioEngine } from '../../systems/audio';

interface BlockSpec {
  char: string;
  alt: string;
  bg: string;
  border: string;
  text: string;
  tilt: number;
  freq: number;
}

const BLOCKS: BlockSpec[] = [
  { char: 'M', alt: '1', bg: '#FBBF24', border: '#B45309', text: '#451A03', tilt: -4, freq: 523.25 },
  { char: 'a', alt: '+', bg: '#FB7185', border: '#BE123C', text: '#FFF1F2', tilt: 3, freq: 587.33 },
  { char: 't', alt: '2', bg: '#38BDF8', border: '#0369A1', text: '#082F49', tilt: -2, freq: 659.25 },
  { char: 'h', alt: '=', bg: '#34D399', border: '#047857', text: '#022C22', tilt: 4, freq: 783.99 },
  { char: 'L', alt: '3', bg: '#FB923C', border: '#C2410C', text: '#431407', tilt: -3, freq: 880.0 },
  { char: 'a', alt: '×', bg: '#FFFBEB', border: '#D97706', text: '#78350F', tilt: 2, freq: 1046.5 },
  { char: 'n', alt: '4', bg: '#4ADE80', border: '#15803D', text: '#052E16', tilt: -3, freq: 1174.66 },
  { char: 'd', alt: '0', bg: '#60A5FA', border: '#1D4ED8', text: '#EFF6FF', tilt: 3, freq: 1318.51 },
  { char: '3', alt: '5', bg: '#FDE047', border: '#A16207', text: '#422006', tilt: -4, freq: 1567.98 },
  { char: 'D', alt: '★', bg: '#F472B6', border: '#BE185D', text: '#FFF1F2', tilt: 4, freq: 1760.0 },
];

const SPARK_COLORS = ['#FBBF24', '#38BDF8', '#4ADE80', '#FB7185', '#FDE047'];

export function PlayableTitle() {
  const [lit, setLit] = useState<boolean[]>(() => BLOCKS.map(() => false));
  const [bouncing, setBouncing] = useState<number | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [popText, setPopText] = useState<{ id: number; idx: number; label: string } | null>(null);
  const timerRef = useRef<number | null>(null);
  const popIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerBlock = (idx: number) => {
    audioEngine.unlock();
    const spec = BLOCKS[idx];
    audioEngine.playTone(spec.freq);
    setBouncing(idx);
    popIdRef.current += 1;
    setPopText({ id: popIdRef.current, idx, label: spec.alt });

    setLit((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      if (next.every(Boolean)) {
        audioEngine.playSfx('fanfare');
        setCelebrating(true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setCelebrating(false);
          setLit(BLOCKS.map(() => false));
        }, 1600);
      }
      return next;
    });

    window.setTimeout(() => {
      setBouncing((cur) => (cur === idx ? null : cur));
    }, 260);
  };

  return (
    <div className="pointer-events-auto relative flex flex-col items-center select-none">
      {/* Confetti sparks when all blocks are lit */}
      <AnimatePresence>
        {celebrating && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
            {Array.from({ length: 14 }).map((_, i) => {
              const angle = (i / 14) * Math.PI * 2;
              const dist = 64 + (i % 3) * 26;
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }}
                  animate={{
                    opacity: 0,
                    x: Math.cos(angle) * dist * 2.1,
                    y: Math.sin(angle) * dist * 0.9 - 18,
                    scale: 1.25,
                    rotate: i * 45,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                  className="absolute h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: SPARK_COLORS[i % SPARK_COLORS.length] }}
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      <h1 aria-label="MathLand 3D" className="m-0 flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        {BLOCKS.map((b, idx) => {
          const isLit = lit[idx];
          const isBounce = bouncing === idx;
          const isSpaceBefore3D = idx === 8;

          return (
            <motion.button
              key={idx}
              type="button"
              onClick={() => triggerBlock(idx)}
              whileHover={{ y: -6, scale: 1.1, rotate: 0 }}
              whileTap={{ y: 3, scale: 0.94 }}
              animate={
                celebrating
                  ? {
                      y: [0, -16, 0],
                      rotate: [b.tilt, -b.tilt * 2, b.tilt],
                      scale: [1, 1.14, 1],
                    }
                  : isBounce
                  ? { y: -12, scale: 1.15, rotate: -b.tilt }
                  : { y: 0, scale: 1, rotate: b.tilt }
              }
              transition={
                celebrating
                  ? { duration: 0.55, delay: idx * 0.045, repeat: 1 }
                  : { type: 'spring', stiffness: 460, damping: 18 }
              }
              aria-label={`Huruf ${b.char}, ketuk untuk bunyi`}
              className={`relative flex items-center justify-center rounded-xl sm:rounded-2xl font-display font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isSpaceBefore3D ? 'ml-1.5 sm:ml-3' : ''
              } w-8 h-9 text-xl sm:w-11 sm:h-12 sm:text-3xl md:w-13 md:h-14 md:text-4xl`}
              style={{
                backgroundColor: isLit ? '#FFFDF5' : b.bg,
                color: isLit ? '#B45309' : b.text,
                border: `2px solid ${b.border}`,
                boxShadow: isLit
                  ? `0 5px 0 ${b.border}, 0 0 0 3px rgba(254, 240, 138, 0.75)`
                  : `0 5px 0 ${b.border}, 0 10px 18px rgba(15, 23, 42, 0.25)`,
              }}
            >
              <span>{isLit ? b.alt : b.char}</span>

              <AnimatePresence>
                {popText && popText.idx === idx && (
                  <motion.span
                    key={popText.id}
                    initial={{ opacity: 1, y: -4, scale: 0.8 }}
                    animate={{ opacity: 0, y: -32, scale: 1.25 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="pointer-events-none absolute -top-3 font-display text-sm sm:text-base font-bold text-amber-200 drop-shadow-[0_2px_4px_rgba(15,23,42,0.75)]"
                  >
                    {popText.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </h1>
    </div>
  );
}
