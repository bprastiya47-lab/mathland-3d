import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../../systems/audio';
import type { MathQuestion } from '../../types/game';
import { VISUAL_GAMES, Visual } from './Visuals';
import { HEROES, SHAPES, TARGETS, THEMES, createStage, project, type StageState, type V3 } from './Stage3D';

type Theme = 'sea' | 'sky' | 'meadow' | 'market' | 'cave';
type Hero = 'sub' | 'cannon' | 'frog' | 'car' | 'si0' | 'penguin';
type Target = 'gate' | 'balloon' | 'plank' | 'slot' | 'pad' | 'crate' | 'door' | 'wagon' | 'weight' | 'pot' | 'plate' | 'cone' | 'bucket';

const LOOK: Record<string, [Theme, Hero, Target]> = {
  shape_submarine: ['sea', 'sub', 'gate'],
  math_launch: ['sky', 'cannon', 'balloon'],
  clock_tower: ['sky', 'si0', 'door'],
  measurement_garden: ['meadow', 'si0', 'pot'],
  math_builder: ['meadow', 'si0', 'crate'],
  bridge_crossing: ['sea', 'si0', 'plank'],
  number_line_frog: ['meadow', 'frog', 'pad'],
  number_parking: ['market', 'car', 'slot'],
  fair_share_penguins: ['sea', 'penguin', 'bucket'],
  balance_scale: ['cave', 'si0', 'weight'],
  place_value_elevator: ['cave', 'si0', 'door'],
  pattern_train: ['meadow', 'si0', 'wagon'],
  vault_decoder: ['cave', 'si0', 'door'],
  ice_cream_shop: ['market', 'si0', 'cone'],
  fraction_pizzeria: ['market', 'si0', 'plate'],
  mini_graph_zoo: ['meadow', 'si0', 'crate'],
  jump_pad_math: ['sky', 'si0', 'pad'],
};

const count = (n: unknown) => Array.from({ length: Math.max(0, Math.min(150, Number(n) || 0)) });

/** Gambar soal: angka dan benda diambil langsung dari payload WASM */
function Clue({ q }: { q: MathQuestion }) {
  const p = q.payload as any;
  if (VISUAL_GAMES.includes(q.minigame_id)) return q.minigame_id === 'measurement_garden' && p.mode !== 'count_blocks' ? null : <div className="mg-card mg-wide"><Visual q={q} /></div>;
  switch (q.minigame_id) {
    case 'shape_submarine': return <div className="mg-card">{p.clue_text}</div>;
    case 'vault_decoder': return <div className="mg-card">{(p.clues ?? []).map((c: string) => <div key={c}>{c}</div>)}</div>;
    case 'math_builder': return (
      <div className="mg-card">
        <div className="mg-dots">{count(p.starting_blocks).map((_, i) => <i key={i} className="mg-block" />)}</div>
        Sudah {p.starting_blocks}, targetnya {p.target_value}
      </div>);
    case 'fair_share_penguins': return (
      <div className="mg-card">
        <div className="mg-dots">{count(p.total_fish).map((_, i) => <svg key={i} viewBox="0 0 30 18" width={Number(p.total_fish) > 40 ? 16 : 24}><path d="M2 9c6-11 16-9 20-2l7-6v16l-7-6c-4 7-14 9-20-2Z" fill="#38bdf8" /></svg>)}</div>
        {p.total_fish} ikan untuk {p.penguin_count} penguin
      </div>);
    case 'place_value_elevator': return (
      <div className="mg-card">
        <div className="mg-dots">{count(p.hundreds).map((_, i) => <i key={'h' + i} className="mg-hund" />)}{count(p.tens).map((_, i) => <i key={'t' + i} className="mg-ten" />)}{count(p.ones).map((_, i) => <i key={'o' + i} className="mg-block" />)}</div>
        {p.hundreds ? `${p.hundreds} ratusan, ` : ''}{p.tens} puluhan, {p.ones} satuan
      </div>);
    case 'ice_cream_shop': return (
      <div className="mg-card mg-row">{(p.items ?? []).map((it: any, i: number) => (
        <div key={i}><svg viewBox="0 0 40 60" width="38"><path d="M8 24 20 58 32 24Z" fill="#d97706" /><circle cx="20" cy="18" r="16" fill={it.color_hex} /></svg><div>{it.flavor}: {it.price} koin</div></div>
      ))}</div>);
    case 'number_line_frog': return <div className="mg-card">Mulai di {p.start_pos}, {p.delta < 0 ? 'mundur' : 'maju'} {Math.abs(p.delta)} langkah</div>;
    default: return p.expression || p.car_label ? <div className="mg-card mg-big">{p.expression ?? p.car_label}</div> : null;
  }
}

export interface ArenaProps {
  question: MathQuestion;
  locked: boolean;
  /** Mengirim jawaban, mengembalikan true jika benar */
  onAnswer: (value: number) => boolean;
}

const PALETTE: V3[] = [[0.93, 0.25, 0.47], [0.98, 0.66, 0.05], [0.1, 0.62, 0.92], [0.55, 0.32, 0.9]];
const rgb = (hex: string): V3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V3;

export function MiniGameArena({ question, locked, onAnswer }: ArenaProps) {
  const [theme, hero, target] = LOOK[question.minigame_id] ?? ['sky', 'si0', 'crate'];
  const p = question.payload as any;
  const options: { label: string; value: number; shape?: string; color?: string }[] = Array.isArray(p?.options)
    ? p.options.map((o: any, i: number) => ({ label: String(o.label ?? o.answer_id ?? i), value: Number(o.answer_id ?? i), shape: o.shape_slug, color: o.color_hex }))
    : question.choices.map((c) => ({ label: String(c), value: c }));
  const n = options.length;
  // pahlawan berdiri di sela sasaran agar tidak menutupi apa pun
  const HOME: V3 = [n % 2 ? -1.25 : 0, 0.75, hero === 'cannon' ? 2.4 : 3.0];
  const posOf = (i: number): V3 => [(i - (n - 1) / 2) * 2.5, 1.25, 0];

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timers = useRef<number[]>([]);
  const anim = useRef<{ index: number; start: number; back: number }>({ index: -1, start: 0, back: 0 });
  const [pick, setPick] = useState<{ value: number; state: 'going' | 'right' | 'wrong' } | null>(null);
  const [size, setSize] = useState({ w: 800, h: 400 });
  const [typed, setTyped] = useState('');

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const reset = () => { setPick(null); anim.current = { index: -1, start: 0, back: 0 }; };
  useEffect(() => { clear(); reset(); setTyped(''); return clear; }, [question]);

  useEffect(() => {
    const el = stageRef.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  // state terbaru dibaca oleh loop gambar tanpa membuat ulang konteks WebGL
  const read = useRef<() => StageState>(null!);
  read.current = () => {
    const a = anim.current;
    const rest = hero === 'cannon' ? 0.45 : 0;
    let heroPos: V3 = HOME, ball: V3 | null = null, yaw = rest;
    if (a.index >= 0) {
      const now = performance.now();
      let k = Math.min(1, (now - a.start) / 700);
      if (a.back) k = Math.max(0, 1 - (now - a.back) / 500);
      const e = k * k * (3 - 2 * k);
      const t = posOf(a.index);
      const end: V3 = [t[0], t[1] - 0.55, 1.15];
      const hop = hero === 'car' || hero === 'sub' ? 0 : Math.sin(Math.PI * e) * 1.3;
      const aim = Math.atan2(t[0] - HOME[0], HOME[2]);
      yaw = hero === 'cannon' ? rest + (aim - rest) * Math.min(1, e * 4) : aim * Math.sin(Math.PI * e);
      if (hero === 'cannon') {
        if (k < 1 && !a.back) ball = [HOME[0] + (t[0] - HOME[0]) * e, 1.3 + (t[1] - 1.3) * e + Math.sin(Math.PI * e) * 0.7, 2.4 * (1 - e)];
      } else heroPos = [HOME[0] + (end[0] - HOME[0]) * e, HOME[1] + (end[1] - HOME[1]) * e + hop, HOME[2] + (end[2] - HOME[2]) * e];
    }
    return {
      theme: THEMES.indexOf(theme), hero: HEROES.indexOf(hero), target: TARGETS.indexOf(target), heroPos, ball, yaw,
      targets: options.map((o, i) => ({
        pos: posOf(i),
        state: pick?.value === o.value ? (pick.state === 'right' ? 1 : pick.state === 'wrong' ? 2 : 0) : 0,
        shape: o.shape ? SHAPES.indexOf(o.shape) : -1,
        color: o.shape && o.color ? rgb(o.color) : PALETTE[i % 4],
      })),
    };
  };
  useEffect(() => createStage(canvasRef.current!, () => read.current()) ?? undefined, []);

  const choose = (value: number, index: number) => {
    if (locked || pick) return;
    anim.current = { index, start: performance.now(), back: 0 };
    setPick({ value, state: 'going' });
    later(() => {
      const ok = onAnswer(value);
      setPick({ value, state: ok ? 'right' : 'wrong' });
      if (!ok) { later(() => { anim.current.back = performance.now(); }, 250); later(reset, 800); }
    }, 750);
  };

  return (
    <div className={`mg-arena mg-${theme}`}>
      <style>{CSS}</style>
      <div className="mg-sign">
        <div className="mg-ask">
          <p>{question.prompt_text}</p>
          <button type="button" aria-label="Dengarkan soal" onClick={() => audioEngine.speakText(question.tts_text || question.prompt_text)}>
            <Volume2 size={22} />
          </button>
        </div>
        <Clue q={question} />
      </div>
      <div className="mg-stage" ref={stageRef}>
        <canvas ref={canvasRef} aria-hidden />
        {options.map((o, i) => {
          const s = project(posOf(i), n, size.w, size.h);
          const w = Math.max(64, s.unit * 2.1), h = Math.max(64, s.unit * 2.2);
          return (
            <button key={o.value} type="button" disabled={locked || !!pick}
              className={`mg-t ${pick?.value === o.value ? 'is-' + pick.state : ''}`}
              style={{ left: s.x - w / 2, top: s.y - h / 2, width: w, height: h }}
              onClick={() => choose(o.value, i)}>
              <span>{o.label}</span>
            </button>
          );
        })}
        {pick?.state === 'right' && (() => {
          const s = project(posOf(options.findIndex((o) => o.value === pick.value)), n, size.w, size.h);
          return Array.from({ length: 36 }, (_, i) => (
            <i key={i} className="mg-confetti" style={{ left: s.x, top: s.y, background: ['#f43f5e', '#facc15', '#38bdf8', '#4ade80', '#a78bfa'][i % 5],
              ['--x' as string]: `${Math.cos(i * 2.4) * (40 + (i % 6) * 22)}px`, ['--y' as string]: `${Math.sin(i * 2.4) * (40 + (i % 5) * 24)}px` }} />
          ));
        })()}
      </div>
      {question.allow_direct_input && (
        <form className="mg-type" onSubmit={(e) => { e.preventDefault(); const v = parseInt(typed, 10); if (!locked && !pick && !Number.isNaN(v)) { onAnswer(v); setTyped(''); } }}>
          <input type="number" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Ketik jawaban" aria-label="Ketik jawaban" />
          <button disabled={locked}>Kirim</button>
        </form>
      )}
    </div>
  );
}

const CSS = `
.mg-arena{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:74px 0 64px;overflow:hidden auto;color:#16324f;font-weight:800;text-align:center}
.mg-sea{background:#37a9cf}.mg-sky,.mg-meadow,.mg-market{background:#a9d3fb}.mg-cave{background:#1c1440}
.mg-sign{flex-shrink:0;width:min(620px,calc(100% - 24px));box-sizing:border-box;background:#fff8e7;border:5px solid #c27a2c;border-radius:26px;box-shadow:inset 0 0 0 3px #f6d28b,0 8px 0 #8a4f17,0 16px 28px #0004;padding:10px 14px;z-index:2;animation:mg-drop .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes mg-drop{from{transform:translateY(-40px) scale(.9);opacity:0}}
.mg-ask{display:flex;align-items:center;gap:10px}
.mg-ask p{flex:1;margin:0;font-family:var(--font-display);font-size:clamp(17px,3.6vw,25px);line-height:1.25}
.mg-ask button{flex-shrink:0;width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;background:#38bdf8;color:#fff;box-shadow:0 4px 0 #0369a1;cursor:pointer}
.mg-card{flex-shrink:0;margin-top:8px;padding:8px 6px 2px;border-top:3px dashed #e8bd74}
.mg-big{font-family:var(--font-display);font-size:clamp(30px,7vw,50px)}
.mg-row{display:flex;justify-content:center;gap:28px}
.mg-dots{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:flex-end;max-width:320px;margin:0 auto 4px}
.mg-block,.mg-ten,.mg-hund{display:inline-block;width:16px;height:16px;border-radius:3px;background:#fb923c;border:2px solid #9a3412}
.mg-ten{height:64px;background:#a78bfa;border-color:#5b21b6}.mg-hund{width:64px;height:64px;background:#4ade80;border-color:#166534}
.mg-stage{position:relative;flex:1;align-self:stretch;min-height:250px;-webkit-mask-image:linear-gradient(transparent,#000 16%);mask-image:linear-gradient(transparent,#000 16%)}
.mg-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.mg-t{position:absolute;display:flex;align-items:flex-start;justify-content:center;padding:0;border:0;background:none;cursor:pointer;border-radius:18px;font-family:var(--font-display)}
.mg-t span{transform:translateY(-55%);min-width:46px;background:linear-gradient(#fff,#ffefc2);color:#5b2c06;border:3px solid #f59e0b;border-radius:999px;padding:4px 16px;font-weight:700;font-size:clamp(17px,4vw,30px);line-height:1.2;box-shadow:0 5px 0 #b45309,0 10px 16px #0004;transition:transform .15s}
.mg-t:hover:enabled span{transform:translateY(-68%) scale(1.08)}.mg-t:focus-visible{outline:4px solid #fff}
.mg-t.is-right span{background:#4ade80;border-color:#15803d;box-shadow:0 5px 0 #166534}
.mg-t.is-wrong span{background:#fecaca;border-color:#dc2626;box-shadow:0 5px 0 #991b1b}
.mg-type{display:flex;gap:8px;flex-shrink:0;z-index:2}.mg-type input{width:170px;min-height:48px;border-radius:24px;border:3px solid #0ea5e9;padding:0 16px;font-weight:800;background:#fff}
.mg-type button{min-height:48px;border-radius:24px;border:0;padding:0 22px;background:#16a34a;color:#fff;font-weight:800;box-shadow:0 4px 0 #166534;cursor:pointer}
.mg-confetti{position:absolute;width:9px;height:14px;pointer-events:none;animation:mg-boom .9s ease-out forwards}
@keyframes mg-boom{to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}
`;
