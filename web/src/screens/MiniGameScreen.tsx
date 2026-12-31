import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowLeft, Coins, GraduationCap, Lightbulb, Send, Star, Volume2 } from 'lucide-react';
import * as THREE from 'three';
import { MiniGameStage3D } from '../components/minigames/MiniGameStage3D';
import { RewardModal } from '../components/modals/RewardModal';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

export function MiniGameScreen() {
  const activeMiniGameId = useGameStore((s) => s.activeMiniGameId);
  const activeDistrictSlug = useGameStore((s) => s.activeDistrictSlug);
  const currentQuestion = useGameStore((s) => s.currentQuestion);
  const solvedCount = useGameStore((s) => s.solvedCount);
  const si0Message = useGameStore((s) => s.si0Message);
  const lastAnswerStatus = useGameStore((s) => s.lastAnswerStatus);
  const snapshot = useGameStore((s) => s.snapshot);
  const sessionReward = useGameStore((s) => s.sessionReward);

  const setScreen = useGameStore((s) => s.setScreen);
  const submitMiniGameAnswer = useGameStore((s) => s.submitMiniGameAnswer);
  const requestMiniGameHint = useGameStore((s) => s.requestMiniGameHint);

  const [directInput, setDirectInput] = useState('');
  const [elevatorDial, setElevatorDial] = useState(0);

  if (!activeMiniGameId || !currentQuestion) return null;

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
    if (sessionReward) return;
    submitMiniGameAnswer(val);
    setElevatorDial(0);
  };

  const handleDirectSubmit = () => {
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
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 4.2, 8.8], fov: 46, near: 0.1, far: 180 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.98 }}
      >
        <MiniGameStage3D
          minigameId={activeMiniGameId}
          districtSlug={activeDistrictSlug}
          question={currentQuestion}
          solvedCount={solvedCount}
          status={lastAnswerStatus}
          elevatorDialValue={elevatorDial}
          onSelectAnswer={handleSelect}
        />
      </Canvas>

      {/* Uniform Top Bar */}
      <div className="fixed top-3.5 inset-x-3.5 z-20 flex flex-wrap items-start justify-between gap-3">
        {/* Top-Left: Peta Button + 5-dot Progress */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => {
              audioEngine.playSfx('pop');
              setScreen('hub');
            }}
            className="clay-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-white hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-sky-300" />
            <span>Peta</span>
          </button>

          <div className="clay-pill flex items-center gap-2 rounded-full px-3.5 py-2">
            {Array.from({ length: totalQ }).map((_, i) => (
              <span
                key={i}
                className={`w-3.5 h-3.5 rounded-full border-2 transition ${
                  i < solvedCount
                    ? 'bg-yellow-400 border-amber-50'
                    : 'bg-white/20 border-white/55'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Top-Center: Question Banner + TTS */}
        <div className="clay-card !border-sky-400 flex-1 min-w-[260px] max-w-2xl rounded-2xl px-4 py-2.5 flex items-center gap-3">
          <p className="flex-1 text-center font-display text-base sm:text-xl font-bold text-slate-900">
            {currentQuestion.prompt_text}
          </p>
          <button
            onClick={() => audioEngine.speakText(currentQuestion.tts_text || currentQuestion.prompt_text)}
            title="Bacakan soal"
            className="w-11 h-11 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shadow cursor-pointer shrink-0"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        {/* Top-Right: Currency + Hint */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <div className="clay-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-extrabold text-emerald-300">
              <GraduationCap className="w-4 h-4" />
              <span>Kelas {snapshot?.selected_grade ?? 1}</span>
            </div>
            <div className="clay-pill flex items-center gap-1 rounded-full px-3 py-1.5 text-xs sm:text-sm font-extrabold text-yellow-300">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span>{snapshot?.total_stars ?? 0}</span>
            </div>
            <div className="clay-pill flex items-center gap-1 rounded-full px-3 py-1.5 text-xs sm:text-sm font-extrabold text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{snapshot?.coins ?? 0}</span>
            </div>
          </div>

          <button
            onClick={() => requestMiniGameHint()}
            className="flex items-center gap-1.5 rounded-full bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 px-4 py-1.5 text-xs sm:text-sm font-extrabold text-amber-950 shadow cursor-pointer transition"
          >
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span>Petunjuk Si 0</span>
          </button>
        </div>
      </div>

      {/* Special Interactive Dial for Place Value Elevator */}
      {activeMiniGameId === 'place_value_elevator' && !sessionReward && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-20 clay-card !border-violet-400 rounded-3xl p-4 w-56 text-slate-900 space-y-2">
          <div className="text-center font-display text-base font-bold text-violet-950">
            Panel Lift: {elevatorDial}
          </div>
          {allowHundreds && (
            <button
              onClick={() => {
                audioEngine.playSfx('pop');
                setElevatorDial((v) => Math.min(999, v + 100));
              }}
              className="w-full rounded-xl bg-violet-500 hover:bg-violet-400 text-white py-2 text-xs font-extrabold cursor-pointer"
            >
              +100 (Ratusan)
            </button>
          )}
          <button
            onClick={() => {
              audioEngine.playSfx('pop');
              setElevatorDial((v) => Math.min(999, v + 10));
            }}
            className="w-full rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 py-2 text-xs font-extrabold cursor-pointer"
          >
            +10 (Puluhan)
          </button>
          <button
            onClick={() => {
              audioEngine.playSfx('pop');
              setElevatorDial((v) => Math.min(999, v + 1));
            }}
            className="w-full rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 py-2 text-xs font-extrabold cursor-pointer"
          >
            +1 (Satuan)
          </button>
          <div className="flex gap-1.5 pt-1">
            <button
              onClick={() => setElevatorDial(0)}
              className="flex-1 rounded-xl bg-slate-800 text-white py-2 text-xs font-bold cursor-pointer"
            >
              Reset
            </button>
            <button
              onClick={() => handleSelect(elevatorDial)}
              className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white py-2 text-xs font-extrabold cursor-pointer"
            >
              Naik!
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Left: Si 0 Hint & Scaffolding Bubble */}
      {si0Message && (
        <div className="fixed bottom-28 left-4 z-20 max-w-md clay-card rounded-2xl px-4 py-2.5 flex items-center gap-2.5 text-amber-950">
          <Lightbulb className="w-5 h-5 text-amber-600 shrink-0" />
          <p className="text-xs sm:text-sm font-bold leading-snug">Si 0: {si0Message}</p>
        </div>
      )}

      {/* Bottom-Center: Tactile Answer Choices & Grade 3 Direct Input */}
      <div className="fixed bottom-4 inset-x-4 z-20 flex flex-col items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {choiceButtons.map((b) => (
            <button
              key={b.value}
              disabled={Boolean(sessionReward)}
              onClick={() => handleSelect(b.value)}
              className="min-w-[120px] rounded-2xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-400 px-6 py-3 font-display text-xl font-bold text-amber-950 shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              {b.label}
            </button>
          ))}
        </div>

        {currentQuestion.allow_direct_input && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={directInput}
              onChange={(e) => setDirectInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleDirectSubmit();
              }}
              placeholder="Ketik jawaban (Kelas 3)..."
              className="rounded-full bg-amber-50 border-2 border-sky-400 px-4 py-1.5 text-sm font-bold text-slate-900 focus:outline-none w-52"
            />
            <button
              onClick={handleDirectSubmit}
              className="flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-1.5 text-sm font-extrabold shadow cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </div>
        )}
      </div>

      <RewardModal />
    </div>
  );
}
