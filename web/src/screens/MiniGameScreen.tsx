import { useEffect, useState } from 'react';
import { Lightbulb, Map } from 'lucide-react';
import { ZeroFace } from '../components/ui/Splash';
import { FullscreenButton } from '../components/ui/FullscreenButton';
import { MiniGameArena } from '../components/minigames/MiniGameArena';
import { RewardModal } from '../components/modals/RewardModal';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

const MAX_HEARTS = 3;

export function MiniGameScreen() {
  const activeMiniGameId = useGameStore((s) => s.activeMiniGameId);
  const activeDistrictSlug = useGameStore((s) => s.activeDistrictSlug);
  const question = useGameStore((s) => s.currentQuestion);
  const solvedCount = useGameStore((s) => s.solvedCount);
  const si0Message = useGameStore((s) => s.si0Message);
  const isTransitioning = useGameStore((s) => s.isTransitioningAnswer);
  const sessionReward = useGameStore((s) => s.sessionReward);
  const setScreen = useGameStore((s) => s.setScreen);
  const submit = useGameStore((s) => s.submitMiniGameAnswer);
  const hint = useGameStore((s) => s.requestMiniGameHint);
  const start = useGameStore((s) => s.startMiniGame);
  const cancel = useGameStore((s) => s.cancelMiniGameTransition);

  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [run, setRun] = useState(0);

  useEffect(() => setHearts(MAX_HEARTS), [activeMiniGameId, sessionReward]);
  useEffect(() => () => cancel(), [cancel]);

  if (!activeMiniGameId || !question) return null;
  const over = hearts <= 0;

  const answer = (value: number) => {
    const ok = Boolean(submit(value)?.evaluation?.is_correct);
    if (!ok) setHearts((h) => h - 1);
    return ok;
  };
  const leave = () => { cancel(); audioEngine.playSfx('pop'); setScreen('hub'); };
  const retry = () => {
    if (!activeDistrictSlug) return leave();
    setHearts(MAX_HEARTS);
    setRun((r) => r + 1);
    start(activeMiniGameId, activeDistrictSlug);
  };

  return (
    <div className="mg-screen">
      <style>{CSS}</style>
      <header>
        <button type="button" className="mg-back" onClick={leave} aria-label="Kembali ke peta"><Map size={20} /> Peta</button>
        <div className="mg-status">
          <div aria-label={`Nyawa ${Math.max(0, hearts)} dari ${MAX_HEARTS}`}>
            {Array.from({ length: MAX_HEARTS }).map((_, i) => (
              <svg key={i} viewBox="0 0 24 22" width="22" height="20"><path d="M12 21C-6 10 3-5 12 4c9-9 18 6 0 17Z" fill={i < hearts ? '#fb7185' : '#cbd5e1'} stroke="#9f1239" strokeWidth="1.5" /></svg>
            ))}
          </div>
          <div className="mg-progress" aria-label={`Soal ${Math.min(solvedCount + 1, question.total_questions)} dari ${question.total_questions}`}>
            {Array.from({ length: question.total_questions }, (_, i) => <i key={i} className={i < solvedCount ? 'done' : i === solvedCount ? 'now' : ''} />)}
          </div>
        </div>
        <div className="mg-actions">
          <button type="button" className="mg-hint" onClick={() => hint()} disabled={isTransitioning || over}><Lightbulb size={20} /> Petunjuk</button>
          <FullscreenButton variant="minigame" />
        </div>
      </header>
      <MiniGameArena key={run} question={question} locked={over || isTransitioning || Boolean(sessionReward)} onAnswer={answer} />
      {si0Message && <div className="mg-si0" key={si0Message}><ZeroFace size={40} /><p>{si0Message}</p></div>}
      {over && (
        <div className="mg-over" role="dialog" aria-modal="true">
          <div>
            <h2>Yah, nyawanya habis</h2>
            <p>Kamu sudah menjawab {solvedCount} soal dengan benar. Coba sekali lagi, yuk!</p>
            <button type="button" onClick={retry}>Main lagi</button>
            <button type="button" onClick={leave}>Kembali ke peta</button>
          </div>
        </div>
      )}
      <RewardModal />
    </div>
  );
}

const CSS = `
.mg-screen{position:relative;width:100%;height:100%;overflow:hidden;font-weight:800}
.mg-screen header{position:absolute;inset:10px 10px auto;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:8px}
.mg-screen header button,.mg-over button{display:inline-flex;align-items:center;gap:6px;min-height:48px;border:0;border-radius:24px;padding:0 18px;font-family:var(--font-display);font-size:16px;font-weight:700;background:#fde68a;color:#451a03;box-shadow:0 5px 0 #b45309;cursor:pointer}
.mg-actions{display:flex;align-items:center;gap:6px}
.mg-screen header button.mg-fs{padding:0 12px;min-width:48px;justify-content:center}
@media (max-width:440px){.mg-screen header{gap:4px}.mg-screen header button{padding:0 11px;font-size:14px}.mg-status{padding:5px 10px}}
.mg-screen header button:active{transform:translateY(4px);box-shadow:0 1px 0 #b45309}
.mg-status{display:flex;flex-direction:column;align-items:center;gap:4px;background:#fffdf5;border-radius:18px;padding:6px 14px;box-shadow:0 5px 0 #0002}
.mg-status>div{display:flex;gap:5px}.mg-progress i{width:14px;height:8px;border-radius:9px;background:#e2e8f0}
.mg-progress i.done{background:#22c55e}.mg-progress i.now{background:#f59e0b;width:26px}
.mg-si0{position:absolute;left:10px;right:10px;bottom:10px;z-index:4;display:flex;align-items:center;gap:8px;justify-content:center;pointer-events:none;animation:mg-pop .35s ease-out}
.mg-si0 p{margin:0;max-width:520px;font-size:13px;line-height:1.35;background:#fffdf5;color:#451a03;border:3px solid #fbbf24;border-radius:18px;padding:7px 14px}
@keyframes mg-pop{from{transform:translateY(20px);opacity:0}}
.mg-over{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#0b1c2ecc;padding:16px}
.mg-over>div{background:#fffdf5;color:#16324f;border-radius:24px;padding:24px;text-align:center;max-width:360px}
.mg-over button{margin:6px}
`;
