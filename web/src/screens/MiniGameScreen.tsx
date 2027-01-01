import { useEffect, useState } from 'react';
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
        <button type="button" onClick={leave}>Peta</button>
        <div aria-label={`Nyawa ${Math.max(0, hearts)} dari ${MAX_HEARTS}`}>
          {Array.from({ length: MAX_HEARTS }).map((_, i) => (
            <svg key={i} viewBox="0 0 24 22" width="28" height="26"><path d="M12 21C-6 10 3-5 12 4c9-9 18 6 0 17Z" fill={i < hearts ? '#fb7185' : '#475569'} stroke="#fff" strokeWidth="1.5" /></svg>
          ))}
        </div>
        <div className="mg-progress">Soal {Math.min(solvedCount + 1, question.total_questions)} dari {question.total_questions}</div>
        <button type="button" onClick={() => hint()} disabled={isTransitioning || over}>Petunjuk</button>
      </header>
      <div className="mg-prompt">
        <p>{question.prompt_text}</p>
        <button type="button" onClick={() => audioEngine.speakText(question.tts_text || question.prompt_text)}>Dengar</button>
      </div>
      <MiniGameArena key={run} question={question} locked={over || isTransitioning || Boolean(sessionReward)} onAnswer={answer} />
      {si0Message && <div className="mg-si0">Si 0: {si0Message}</div>}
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
.mg-screen{position:relative;width:100%;height:100%;display:flex;flex-direction:column;gap:8px;padding:10px;background:#12304d;font-weight:800;color:#fff;box-sizing:border-box}
.mg-screen header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.mg-screen header button,.mg-prompt button,.mg-over button{min-height:48px;border:0;border-radius:24px;padding:0 18px;font-weight:800;background:#fde68a;color:#451a03;cursor:pointer}
.mg-prompt{display:flex;align-items:center;gap:10px;background:#fffdf5;color:#16324f;border-radius:18px;padding:6px 10px 6px 18px}
.mg-prompt p{flex:1;margin:0;text-align:center;font-size:clamp(15px,3.4vw,21px)}
.mg-si0{font-size:13px;line-height:1.35;background:#fff7d6;color:#451a03;border-radius:14px;padding:8px 14px}
.mg-over{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#0b1c2ecc;padding:16px}
.mg-over>div{background:#fffdf5;color:#16324f;border-radius:24px;padding:24px;text-align:center;max-width:360px}
.mg-over button{margin:6px}
`;
