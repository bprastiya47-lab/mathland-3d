import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowLeft, Coins, GraduationCap, Lightbulb, Send, Star, Volume2 } from 'lucide-react';
import * as THREE from 'three';
import { MiniGameStage3D } from '../components/minigames/MiniGameStage3D';
import { RewardModal } from '../components/modals/RewardModal';
import { QuestionVisual } from '../components/ui/QuestionVisual';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

export function MiniGameScreen() {
  const activeMiniGameId = useGameStore((s) => s.activeMiniGameId);
  const activeDistrictSlug = useGameStore((s) => s.activeDistrictSlug);
  const currentQuestion = useGameStore((s) => s.currentQuestion);
  const solvedCount = useGameStore((s) => s.solvedCount);
  const si0Message = useGameStore((s) => s.si0Message);
  const lastAnswerStatus = useGameStore((s) => s.lastAnswerStatus);
  const isTransitioningAnswer = useGameStore((s) => s.isTransitioningAnswer);
  const snapshot = useGameStore((s) => s.snapshot);
  const sessionReward = useGameStore((s) => s.sessionReward);
  const qualityMode = useGameStore((s) => s.qualityMode);

  const setScreen = useGameStore((s) => s.setScreen);
  const submitMiniGameAnswer = useGameStore((s) => s.submitMiniGameAnswer);
  const requestMiniGameHint = useGameStore((s) => s.requestMiniGameHint);
  const cancelMiniGameTransition = useGameStore((s) => s.cancelMiniGameTransition);

  const [directInput, setDirectInput] = useState('');
  const [elevatorDial, setElevatorDial] = useState(0);

  // Cancel any pending next-question timer if leaving screen
  useEffect(() => {
    return () => {
      cancelMiniGameTransition();
    };
  }, [cancelMiniGameTransition]);

  if (!activeMiniGameId || !currentQuestion) return null;

  const isLocked = Boolean(sessionReward || isTransitioningAnswer);
  const totalQ = currentQuestion.total_questions || 5;
  const payloadOptions = Array.isArray(currentQuestion.payload?.options)
    ? (currentQuestion.payload.options as { label?: string; answer_id?: number }[])
    : null;
  const choiceButtons: { label: string; value: number }[] = payloadOptions
    ? payloadOptions.map((o, idx) => ({
        label: String(o.label ?? o.answer_id ?? idx),
        value: Number(o.answer_id ?? idx),
      }))
    : currentQuestion.choices.map((c) => ({ label: String(c), value: c }));

  const handleSelect = (val: number) => {
    if (isLocked) return;
    submitMiniGameAnswer(val);
    setElevatorDial(0);
  };

  const handleDirectSubmit = () => {
    if (isLocked) return;
    const parsed = Number.parseInt(directInput.trim(), 10);
    if (!Number.isNaN(parsed)) {
      handleSelect(parsed);
      setDirectInput('');
    }
  };

  const allowHundreds = Boolean(currentQuestion.payload?.allow_hundreds);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 4.4, 10.4], fov: 45, near: 0.1, far: 180 }}
        gl={{ antialias: qualityMode === 'high', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      >
        <MiniGameStage3D
          minigameId={activeMiniGameId}
          districtSlug={activeDistrictSlug}
          question={currentQuestion}
          solvedCount={solvedCount}
          status={lastAnswerStatus}
          elevatorDialValue={elevatorDial}
          locked={isLocked}
          onSelectAnswer={handleSelect}
        />
      </Canvas>

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5 gap-2">
        {/* Top Area: Top Bar + Question Visual */}
        <div className="flex flex-col items-center gap-2">
          <div className="pointer-events-auto w-full flex flex-wrap items-start justify-between gap-2 sm:gap-3">
            {/* Top-Left: Peta Button + 5-dot Progress */}
            <div className="flex items-center sm:flex-col sm:items-start gap-2">
              <button
                onClick={() => {
                  cancelMiniGameTransition();
                  audioEngine.playSfx('pop');
                  setScreen('hub');
                }}
                className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-white hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-sky-300" />
                <span>Peta</span>
              </button>

              <div className="clay-pill min-h-[40px] flex items-center gap-1.5 sm:gap-2 rounded-full px-3 py-1.5">
                {Array.from({ length: totalQ }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border-2 transition ${
                      i < solvedCount
                        ? 'bg-yellow-400 border-amber-50'
                        : 'bg-white/20 border-white/55'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Top-Center: Question Banner + TTS */}
            <div className="clay-card !border-sky-400 order-last sm:order-none w-full sm:w-auto sm:flex-1 sm:min-w-[260px] max-w-2xl rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
              <p className="flex-1 text-center font-display text-sm sm:text-lg font-bold text-slate-900 leading-snug">
                {currentQuestion.prompt_text}
              </p>
              <button
                onClick={() =>
                  audioEngine.speakText(
                    currentQuestion.tts_text || currentQuestion.prompt_text
                  )
                }
                title="Bacakan soal"
                className="w-12 h-12 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shadow cursor-pointer shrink-0"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {/* Top-Right: Currency + Hint */}
            <div className="flex flex-col items-end gap-1.5 ml-auto sm:ml-0">
              <div className="flex items-center gap-1.5">
                <div className="clay-pill hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-extrabold text-emerald-300">
                  <GraduationCap className="w-4 h-4" />
                  <span>Kelas {snapshot?.selected_grade ?? 1}</span>
                </div>
                <div className="clay-pill flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-extrabold text-yellow-300">
                  <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-400 text-yellow-400" />
                  <span>{snapshot?.total_stars ?? 0}</span>
                </div>
                <div className="clay-pill flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-extrabold text-amber-300">
                  <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
                  <span>{snapshot?.coins ?? 0}</span>
                </div>
              </div>

              <button
                disabled={isLocked}
                onClick={() => requestMiniGameHint()}
                className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-amber-100 hover:bg-amber-200 disabled:opacity-60 border-2 border-amber-400 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-950 shadow cursor-pointer transition"
              >
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Petunjuk Si 0</span>
              </button>
            </div>
          </div>

          {!sessionReward && (
            <div className="pointer-events-auto flex justify-center w-full">
              <QuestionVisual question={currentQuestion} compact />
            </div>
          )}
        </div>

        {/* Special Interactive Dial for Place Value Elevator */}
        {activeMiniGameId === 'place_value_elevator' && !sessionReward && (
          <div className="pointer-events-auto self-end clay-card !border-violet-400 rounded-3xl p-3.5 w-52 sm:w-56 text-slate-900 space-y-1.5">
            <div className="text-center font-display text-base font-bold text-violet-950">
              Panel Lift: {elevatorDial}
            </div>
            {allowHundreds && (
              <button
                disabled={isLocked}
                onClick={() => {
                  audioEngine.playSfx('pop');
                  setElevatorDial((v) => Math.min(999, v + 100));
                }}
                className="w-full min-h-[48px] rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-white py-2 text-xs font-extrabold cursor-pointer"
              >
                +100 (Ratusan)
              </button>
            )}
            <button
              disabled={isLocked}
              onClick={() => {
                audioEngine.playSfx('pop');
                setElevatorDial((v) => Math.min(999, v + 10));
              }}
              className="w-full min-h-[48px] rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-60 border border-amber-400 text-amber-950 py-2 text-xs font-extrabold cursor-pointer"
            >
              +10 (Puluhan)
            </button>
            <button
              disabled={isLocked}
              onClick={() => {
                audioEngine.playSfx('pop');
                setElevatorDial((v) => Math.min(999, v + 1));
              }}
              className="w-full min-h-[48px] rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-60 border border-amber-400 text-amber-950 py-2 text-xs font-extrabold cursor-pointer"
            >
              +1 (Satuan)
            </button>
            <div className="flex gap-1.5 pt-1">
              <button
                disabled={isLocked}
                onClick={() => setElevatorDial(0)}
                className="flex-1 min-h-[48px] rounded-xl bg-slate-800 disabled:opacity-60 text-white py-2 text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
              <button
                disabled={isLocked}
                onClick={() => handleSelect(elevatorDial)}
                className="flex-1 min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-white py-2 text-xs font-extrabold cursor-pointer"
              >
                Naik!
              </button>
            </div>
          </div>
        )}

        {/* Bottom Area: Si 0 Hint Bubble + Answer Choices */}
        <div className="flex flex-col items-start gap-2 w-full">
          {si0Message && (
            <div className="pointer-events-auto max-w-md clay-card rounded-2xl px-3.5 py-2 flex items-center gap-2 text-amber-950">
              <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
              <p className="text-xs sm:text-sm font-bold leading-snug">Si 0: {si0Message}</p>
            </div>
          )}

          <div className="pointer-events-auto w-full flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {choiceButtons.map((b) => (
                <button
                  key={b.value}
                  disabled={isLocked}
                  onClick={() => handleSelect(b.value)}
                  className="min-w-[98px] sm:min-w-[120px] min-h-[48px] rounded-2xl bg-amber-50 hover:bg-amber-100 disabled:opacity-60 disabled:pointer-events-none border-2 border-amber-400 px-4 sm:px-6 py-2.5 font-display text-base sm:text-xl font-bold text-amber-950 shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
                >
                  {b.label}
                </button>
              ))}
            </div>

            {currentQuestion.allow_direct_input && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  type="number"
                  disabled={isLocked}
                  value={directInput}
                  onChange={(e) => setDirectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleDirectSubmit();
                  }}
                  placeholder="Ketik jawaban (Kelas 3)..."
                  className="min-h-[48px] rounded-full bg-amber-50 disabled:opacity-60 border-2 border-sky-400 px-4 py-2 text-sm font-bold text-slate-900 focus:outline-none w-48 sm:w-52"
                />
                <button
                  disabled={isLocked}
                  onClick={handleDirectSubmit}
                  className="min-h-[48px] flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-white px-5 py-2 text-sm font-extrabold shadow cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <RewardModal />
    </div>
  );
}
