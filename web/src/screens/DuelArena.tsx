import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Flame, Gem, HeartHandshake, Lightbulb, Map, Sparkles, Swords, Volume2 } from 'lucide-react';
import * as THREE from 'three';
import { AtmosphereRig } from '../components/three/AtmosphereRig';
import { StylizedWater } from '../components/three/StylizedWater';
import { Si0Mascot3D } from '../components/three/Si0Mascot3D';
import { IslandMound } from '../components/three/CozyProps';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

function DuelOpponent3D({ duelId, accent }: { duelId: string; accent: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = 1.2 + Math.sin(t * 2.1) * 0.16;
    ref.current.rotation.y = Math.sin(t * 0.9) * 0.25;
  });

  return (
    <group ref={ref} position={[2.6, 1.2, -0.4]}>
      {duelId === 'si1_rival' && (
        <mesh castShadow>
          <capsuleGeometry args={[0.42, 1.4, 8, 16]} />
          <meshStandardMaterial color={accent} roughness={0.72} />
        </mesh>
      )}
      {duelId === 'shadow_scale' && (
        <mesh castShadow>
          <boxGeometry args={[2.5, 0.28, 0.42]} />
          <meshStandardMaterial color={accent} roughness={0.68} />
        </mesh>
      )}
      {duelId === 'si9_council' && (
        <group>
          <mesh position={[0, 0.42, 0]} castShadow>
            <torusGeometry args={[0.52, 0.18, 16, 32]} />
            <meshStandardMaterial color={accent} roughness={0.68} />
          </mesh>
          <mesh position={[0.44, -0.25, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 1.4, 16]} />
            <meshStandardMaterial color={accent} roughness={0.68} />
          </mesh>
        </group>
      )}
      {duelId === 'market_mirror' && (
        <mesh castShadow>
          <boxGeometry args={[1.45, 2.0, 0.24]} />
          <meshStandardMaterial color={accent} roughness={0.42} metalness={0.18} />
        </mesh>
      )}
      {duelId === 'absolute_null' && (
        <group>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              rotation={[i * 0.75, i * 1.05, 0]}
              castShadow
            >
              <torusGeometry args={[0.68 + i * 0.26, 0.1, 14, 32]} />
              <meshStandardMaterial
                color={i === 0 ? accent : '#A78BFA'}
                emissive={accent}
                emissiveIntensity={1.25}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

export function DuelArena() {
  const activeDuel = useGameStore((s) => s.activeDuel);
  const duelFeedback = useGameStore((s) => s.duelFeedback);
  const duelVictory = useGameStore((s) => s.duelVictory);
  const setScreen = useGameStore((s) => s.setScreen);
  const submitDuelAnswer = useGameStore((s) => s.submitDuelAnswer);
  const triggerDuelBurst = useGameStore((s) => s.triggerDuelBurst);
  const requestDuelHint = useGameStore((s) => s.requestDuelHint);

  if (!activeDuel) return null;

  const q = activeDuel.current_question;
  const payloadOptions = Array.isArray(q.payload?.options)
    ? (q.payload.options as { label?: string; answer_id?: number }[])
    : null;
  const buttons: { label: string; value: number }[] = payloadOptions
    ? payloadOptions.map((o, idx) => ({
        label: String(o.label ?? o.answer_id ?? idx),
        value: Number(o.answer_id ?? idx),
      }))
    : q.choices.map((c) => ({ label: String(c), value: c }));

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 3.6, 8.2], fov: 46 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.98 }}
      >
        <AtmosphereRig overrideSkyTop="#312E81" overrideSkyHorizon="#A78BFA" />
        <StylizedWater y={-0.65} size={140} islands={[{ x: 0, z: 0, radius: 6.4 }]} />
        <IslandMound position={[0, 0, 0]} radius={6.2} height={0.9} topColor="#E9D8B4" rimColor="#FDE68A" />

        {/* Glowing Harmony Ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[4.75, 5.1, 48]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#FACC15"
            emissiveIntensity={1.4}
            roughness={0.35}
          />
        </mesh>

        <Si0Mascot3D
          position={[-2.6, 0.08, 0.7]}
          rotationY={0.55}
          mood={duelVictory ? 'happy' : 'idle'}
        />
        <DuelOpponent3D duelId={activeDuel.duel_id} accent={activeDuel.accent_color_hex} />
      </Canvas>

      {/* Top Harmony Bar HUD */}
      <div className="fixed top-3.5 inset-x-4 z-20 mx-auto max-w-4xl clay-card !border-yellow-400 rounded-3xl p-4 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setScreen('hub')}
              className="flex items-center gap-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Map className="w-4 h-4" />
              <span>Peta</span>
            </button>
            <div className="flex items-center gap-1.5 font-display text-lg sm:text-xl font-bold text-slate-900">
              <Swords className="w-5 h-5 text-violet-600" />
              <span>
                {activeDuel.opponent_name} — {activeDuel.opponent_title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm font-extrabold">
            <span className="rounded-full bg-violet-100 text-violet-800 px-3 py-1">
              Fase {activeDuel.current_phase}/{activeDuel.total_phases}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-orange-100 text-orange-800 px-3 py-1">
              <Flame className="w-4 h-4 text-orange-500" />
              Streak {Math.min(activeDuel.streak, 3)}/3
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-emerald-700 shrink-0">
            <HeartHandshake className="w-4 h-4" />
            <span>Harmoni</span>
          </div>
          <div className="h-4 flex-1 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${activeDuel.harmony_percent}%` }}
            />
          </div>
          <span className="text-sm font-extrabold text-emerald-700 w-12 text-right">
            {activeDuel.harmony_percent}%
          </span>
        </div>
      </div>

      {/* Bottom Turn Action Deck */}
      <div className="fixed bottom-3.5 inset-x-4 z-20 mx-auto max-w-4xl clay-card !border-violet-400 rounded-3xl p-4 sm:p-5 text-slate-900">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg sm:text-xl font-bold text-slate-900 flex-1">
            {q.prompt_text}
          </p>
          <button
            onClick={() => audioEngine.speakText(q.tts_text || q.prompt_text)}
            title="Bacakan soal"
            className="w-11 h-11 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shadow cursor-pointer shrink-0"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-1.5 text-xs sm:text-sm font-bold text-amber-900">{duelFeedback}</p>

        {!duelVictory && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
            {buttons.map((b) => (
              <button
                key={b.value}
                onClick={() => submitDuelAnswer(b.value)}
                className="min-w-[116px] rounded-2xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-400 px-5 py-2.5 font-display text-lg font-bold text-amber-950 shadow-sm hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
          {!duelVictory ? (
            <>
              <button
                onClick={() => requestDuelHint()}
                className="flex items-center gap-1.5 rounded-full bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Petunjuk Si 0</span>
              </button>
              <button
                disabled={!activeDuel.crystal_burst_ready}
                onClick={() => triggerDuelBurst()}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
                  activeDuel.crystal_burst_ready
                    ? 'bg-amber-500 hover:bg-amber-400 text-amber-950 shadow-lg cursor-pointer animate-pulse'
                    : 'bg-slate-200 text-slate-500 cursor-default'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {activeDuel.crystal_burst_ready
                    ? 'LEDAKAN KRISTAL SIAP!'
                    : `Ledakan Kristal (${Math.min(activeDuel.streak, 3)}/3)`}
                </span>
              </button>
            </>
          ) : (
            <button
              onClick={() => setScreen('hub')}
              className="flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2.5 font-display text-base font-bold shadow cursor-pointer"
            >
              <Gem className="w-4 h-4" />
              <span>Kembali ke Hub Pulau</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
