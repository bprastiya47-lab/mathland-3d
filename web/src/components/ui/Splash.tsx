import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

/** Wajah Si 0 (angka nol) */
export function ZeroFace({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 120" width={size * 0.84} height={size} aria-hidden style={{ flexShrink: 0 }}>
      <ellipse cx="50" cy="60" rx="34" ry="46" fill="none" stroke="#c7d2fe" strokeWidth="26" />
      <ellipse cx="50" cy="57" rx="34" ry="45" fill="none" stroke="#fff" strokeWidth="21" />
      <circle cx="38" cy="19" r="6" fill="#16213e" /><circle cx="62" cy="19" r="6" fill="#16213e" />
      <circle cx="40" cy="17" r="2" fill="#fff" /><circle cx="64" cy="17" r="2" fill="#fff" />
      <path d="M43 30q7 6 14 0" fill="none" stroke="#16213e" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const CSS = `
.sp{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(circle at 50% 40%,#7dd3fc,#1e3a8a);font-family:var(--font-display);font-weight:700;color:#fff}
.sp-roll{animation:sp-roll 1.1s cubic-bezier(.5,0,.5,1) infinite}
@keyframes sp-roll{0%{transform:translateY(0) rotate(0) scale(1.08,.92)}50%{transform:translateY(-46px) rotate(180deg) scale(.95,1.05)}100%{transform:translateY(0) rotate(360deg) scale(1.08,.92)}}
.sp-shadow{width:80px;height:14px;border-radius:50%;background:#0005;animation:sp-sh 1.1s ease-in-out infinite}
@keyframes sp-sh{50%{transform:scale(.55);opacity:.5}}
.sp p{margin:0;font-size:22px}
.sp-dots i{font-style:normal;animation:sp-dot 1.1s infinite}.sp-dots i:nth-child(2){animation-delay:.15s}.sp-dots i:nth-child(3){animation-delay:.3s}
@keyframes sp-dot{40%{opacity:.15}}
.sp-intro{background:radial-gradient(circle at 50% 45%,#fff7e6,#ffd58a);cursor:pointer}
.sp-intro svg{width:min(94vw,640px);height:auto;overflow:visible}
.sp-word{animation:sp-word 2.4s cubic-bezier(.3,.7,.3,1) forwards}
@keyframes sp-word{from{transform:translateX(-520px)}to{transform:translateX(0)}}
.sp-push{animation:sp-cat 2.4s cubic-bezier(.3,.7,.3,1) forwards,sp-gone .01s 2.5s forwards}
@keyframes sp-cat{from{transform:translateX(-520px)}to{transform:translateX(0)}}
.sp-step{animation:sp-step .3s ease-in-out 8 alternate;transform-box:fill-box;transform-origin:center}
@keyframes sp-step{to{transform:translateY(-6px) rotate(-3deg)}}
.sp-gone{animation:sp-gone .01s 2.5s forwards}@keyframes sp-gone{to{opacity:0}}
.sp-hug{opacity:0;transform-box:fill-box;transform-origin:50% 100%;animation:sp-hug .7s 2.5s cubic-bezier(.3,1.7,.5,1) forwards}
@keyframes sp-hug{from{opacity:0;transform:translateY(40px) scale(.7)}to{opacity:1;transform:none}}
.sp-squish{transform-box:fill-box;transform-origin:center;animation:sp-squish .8s 3s ease-in-out 2}
@keyframes sp-squish{50%{transform:scale(.95,1.08)}}
.sp-heart{opacity:0;animation:sp-heart 1.4s ease-out forwards}
@keyframes sp-heart{20%{opacity:1}100%{opacity:0;transform:translateY(-55px)}}
@media (prefers-reduced-motion:reduce){.sp-roll,.sp-shadow{animation-duration:3s}}
`;

export function ZeroLoader({ label = 'Memuat' }: { label?: string }) {
  return (
    <div className="sp" role="status">
      <style>{CSS}</style>
      <div className="sp-roll"><ZeroFace size={112} /></div>
      <div className="sp-shadow" />
      <p>{label}<span className="sp-dots"><i>.</i><i>.</i><i>.</i></span></p>
    </div>
  );
}

const LABEL: Record<string, string> = { hub: 'Berlayar ke pulau', minigame: 'Menyiapkan permainan', duel: 'Memanggil lawan duel', title: 'Pulang ke dermaga' };

/** Muncul setiap kali pindah layar (tombol mulai, masuk game, duel) */
export function ScreenTransition() {
  const screen = useGameStore((s) => s.screen);
  const prev = useRef(screen);
  const [show, setShow] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (prev.current === screen) return;
    prev.current = screen;
    setShow(screen);
    const t = window.setTimeout(() => setShow(null), 1300);
    return () => window.clearTimeout(t);
  }, [screen]);
  return show ? <ZeroLoader label={LABEL[show]} /> : null;
}

/** Kepala Uyab: kucing hitam, mata emas, kacamata bulat. happy = mata merem saat memeluk */
const UyabHead = ({ happy = false }: { happy?: boolean }) => (
  <g>
    <g fill="#1b1826" stroke="#8b87c4" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M-34-12-33-58-5-34Z" /><path d="M34-12 33-58 5-34Z" />
      <ellipse rx="41" ry="35" />
    </g>
    <path d="M-28-28-27-47-14-34ZM28-28 27-47 14-34Z" fill="#f472a0" />
    {happy ? (
      <path d="M-25 0q9-11 18 0M7 0q9-11 18 0" stroke="#facc15" strokeWidth="4" fill="none" strokeLinecap="round" />
    ) : (
      [-16, 16].map((x) => (
        <g key={x}><circle cx={x} cy="-3" r="11" fill="#facc15" /><circle cx={x + 2} cy="-2" r="5" fill="#16121f" /><circle cx={x - 2} cy="-7" r="3" fill="#fff" /></g>
      ))
    )}
    <g fill="none" stroke="#f3ead3" strokeWidth="2.8" strokeLinecap="round">
      <circle cx="-16" cy="-3" r="14" /><circle cx="16" cy="-3" r="14" /><path d="M-2-5h4M-30-5-40-8M30-5 40-8" />
    </g>
    <path d="M-4 13h8l-4 5Z" fill="#f0a6c8" />
    <path d="M0 18q-4 6-9 2M0 18q4 6 9 2" stroke="#f0a6c8" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M-30 12-56 8M-30 18-54 21M30 12 56 8M30 18 54 21" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
    {happy && [-29, 29].map((x) => <circle key={x} cx={x} cy="15" r="5" fill="#fb7185" opacity=".75" />)}
  </g>
);

/** Intro: Uyab mendorong tulisan OHTERNYATA lalu memeluknya. Ketuk untuk lewati. */
export function IntroSplash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 4800);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div className="sp sp-intro" onClick={onDone} role="button" aria-label="Lewati intro">
      <style>{CSS}</style>
      <svg viewBox="0 0 640 260">
        {/* kucing mendorong */}
        <g className="sp-push">
          <g transform="translate(70 170)">
            <g className="sp-step">
              <path d="M-50 20q-34-10-22-52" stroke="#1b1826" strokeWidth="12" fill="none" strokeLinecap="round" />
              <path d="M-44 44v16M-22 50v12M8 48v14" stroke="#1b1826" strokeWidth="10" strokeLinecap="round" />
              <ellipse cx="-14" cy="24" rx="46" ry="28" fill="#1b1826" stroke="#8b87c4" strokeWidth="2.5" />
              <path d="M-40 2Q-6 14 22 46Q0 54-20 51Q-22 26-40 2Z" fill="#f3ead3" stroke="#a3a06a" strokeWidth="2" />
              <g transform="translate(26 -14) rotate(10)"><UyabHead /></g>
              <path d="M22 30 62 12M14 40 62 36" stroke="#2c2840" strokeWidth="13" strokeLinecap="round" />
            </g>
          </g>
        </g>
        <g className="sp-word">
          <g className="sp-squish">
            <text x="352" y="196" textAnchor="middle" textLength="380" lengthAdjust="spacingAndGlyphs" fontSize="74" fontWeight="700" fontFamily="Fredoka, sans-serif" fill="#1e3a8a" stroke="#fff" strokeWidth="10" paintOrder="stroke">OHTERNYATA</text>
          </g>
        </g>
        {/* kucing memeluk */}
        <g className="sp-hug">
          <g transform="translate(352 104)"><UyabHead happy /></g>
          <path d="M325 128C220 120 138 122 136 166q0 40 36 40" stroke="#8b87c4" strokeWidth="24" fill="none" strokeLinecap="round" />
          <path d="M379 128c105-8 187-6 189 38q0 40-36 40" stroke="#8b87c4" strokeWidth="24" fill="none" strokeLinecap="round" />
          <path d="M325 128C220 120 138 122 136 166q0 40 36 40M379 128c105-8 187-6 189 38q0 40-36 40" stroke="#1b1826" strokeWidth="19" fill="none" strokeLinecap="round" />
        </g>
        {[[250, 90, 2.9], [452, 84, 3.15], [352, 50, 3.4]].map(([x, y, d]) => (
          <path key={d} className="sp-heart" style={{ animationDelay: `${d}s` }} d={`M${x} ${y}c-22-14-16-34 0-22 16-12 22 8 0 22Z`} fill="#f43f5e" />
        ))}
      </svg>
    </div>
  );
}
