import { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Flame, Gem, HeartHandshake, Lightbulb, Map, Sparkles, Swords, Volume2 } from 'lucide-react';
import * as THREE from 'three';
import { AtmosphereRig } from '../components/three/AtmosphereRig';
import { StylizedWater } from '../components/three/StylizedWater';
import { Si0Mascot3D } from '../components/three/Si0Mascot3D';
import { NpcVisualModel } from '../components/three/NpcCharacters3D';
import { IslandMound } from '../components/three/CozyProps';
import { QuestionVisual } from '../components/ui/QuestionVisual';
import { FullscreenButton } from '../components/ui/FullscreenButton';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';
import type { NpcId } from '../types/game';

function DuelCameraRig() {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    camera.position.lerp(new THREE.Vector3(0, 3.35, 8.85), Math.min(1, dt * 6));
    camera.lookAt(0, 0.85, -0.15);
  });
  return null;
}

function FloatingShadowScale({
  accent,
  reaction,
  reactionSeq,
}: {
  accent: string;
  reaction: 'idle' | 'correct' | 'wrong';
  reactionSeq: number;
}) {
  const beamRef = useRef<THREE.Group>(null);
  const pulseRef = useRef(0);
  const lastSeqRef = useRef(reactionSeq);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (reactionSeq !== lastSeqRef.current) {
      lastSeqRef.current = reactionSeq;
      if (reactionSeq > 0) pulseRef.current = 1.0;
    }
    if (pulseRef.current > 0) {
      pulseRef.current = Math.max(0, pulseRef.current - dt);
    }
    if (beamRef.current) {
      const sway =
        pulseRef.current > 0
          ? Math.sin(pulseRef.current * Math.PI * 5) * (reaction === 'correct' ? 0.32 : 0.18)
          : Math.sin(t * 2.2) * 0.14;
      beamRef.current.position.y = 1.92 + Math.sin(t * 2.5) * 0.08;
      beamRef.current.rotation.z = sway;
      beamRef.current.rotation.y = Math.sin(t * 0.9) * 0.22;
    }
  });

  return (
    <group ref={beamRef} position={[0, 1.92, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.55, 0.09, 0.12]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} roughness={0.34} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.1, 0]} castShadow>
        <coneGeometry args={[0.12, 0.22, 12]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
      </mesh>
      {[-0.68, 0.68].map((px, i) => (
        <group key={i} position={[px, -0.18, 0]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.25} metalness={0.75} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.22, 0.16, 0.06, 16]} />
            <meshStandardMaterial color={i === 0 ? '#FDE047' : '#A78BFA'} roughness={0.26} metalness={0.68} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function AbsoluteNullBoss3D({
  accent,
  reaction,
  reactionSeq,
}: {
  accent: string;
  reaction: 'idle' | 'correct' | 'wrong';
  reactionSeq: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef(0);
  const lastSeqRef = useRef(reactionSeq);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (reactionSeq !== lastSeqRef.current) {
      lastSeqRef.current = reactionSeq;
      if (reactionSeq > 0) pulseRef.current = 1.0;
    }
    if (pulseRef.current > 0) {
      pulseRef.current = Math.max(0, pulseRef.current - dt);
    }
    if (rootRef.current) {
      const surge = pulseRef.current > 0 ? Math.sin(pulseRef.current * Math.PI) * 0.28 : 0;
      rootRef.current.position.y = 1.25 + Math.sin(t * 2.1) * 0.16 + surge;
      rootRef.current.rotation.y =
        t * 0.45 + (reaction === 'correct' && pulseRef.current > 0 ? pulseRef.current * 2.2 : 0);
      const s = 1 + (reaction === 'correct' ? surge * 0.45 : -surge * 0.2);
      rootRef.current.scale.setScalar(s);
    }
    if (coreRef.current) {
      coreRef.current.rotation.x = t * 1.1;
      coreRef.current.rotation.z = t * 0.7;
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.72, 24]} />
        <meshBasicMaterial color="#1E1B4B" transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <group ref={rootRef} position={[0, 1.25, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[i * 0.78, i * 1.05, 0]} castShadow>
            <torusGeometry args={[0.62 + i * 0.22, 0.085, 14, 32]} />
            <meshPhysicalMaterial
              color={i === 0 ? accent : i === 1 ? '#A78BFA' : '#38BDF8'}
              emissive={accent}
              emissiveIntensity={1.15}
              roughness={0.22}
              metalness={0.55}
              clearcoat={0.85}
              clearcoatRoughness={0.12}
            />
          </mesh>
        ))}
        <mesh ref={coreRef} castShadow>
          <octahedronGeometry args={[0.36, 0]} />
          <meshPhysicalMaterial
            color="#FDE047"
            emissive="#F59E0B"
            emissiveIntensity={1.35}
            roughness={0.12}
            metalness={0.22}
            clearcoat={1.0}
            clearcoatRoughness={0.08}
          />
        </mesh>
      </group>
    </group>
  );
}

const DUEL_TO_NPC: Record<string, NpcId> = {
  si1_rival: 'si1',
  shadow_scale: 'penjaga_menara',
  si9_council: 'si9',
  market_mirror: 'pedagang_pasar',
};

function DuelOpponent3D({
  duelId,
  accent,
  reaction,
  reactionSeq,
}: {
  duelId: string;
  accent: string;
  reaction: 'idle' | 'correct' | 'wrong';
  reactionSeq: number;
}) {
  const npcId = DUEL_TO_NPC[duelId];

  return (
    <group position={[2.45, 0.08, -0.2]} rotation={[0, -0.58, 0]} scale={1.15}>
      {/* Challenger glowing ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.62, 0.76, 32]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={1.1}
          roughness={0.35}
        />
      </mesh>

      {npcId ? (
        <>
          <NpcVisualModel
            npcId={npcId}
            reaction={reaction}
            reactionSeq={reactionSeq}
          />
          {duelId === 'shadow_scale' && (
            <FloatingShadowScale
              accent={accent}
              reaction={reaction}
              reactionSeq={reactionSeq}
            />
          )}
        </>
      ) : (
        <AbsoluteNullBoss3D
          accent={accent}
          reaction={reaction}
          reactionSeq={reactionSeq}
        />
      )}
    </group>
  );
}

export function DuelArena() {
  const activeDuel = useGameStore((s) => s.activeDuel);
  const duelFeedback = useGameStore((s) => s.duelFeedback);
  const duelVictory = useGameStore((s) => s.duelVictory);
  const duelReaction = useGameStore((s) => s.duelReaction);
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

  const si0Mood =
    duelVictory || duelReaction.kind === 'correct'
      ? 'happy'
      : duelReaction.kind === 'wrong'
      ? 'thinking'
      : 'idle';

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 3.35, 8.85], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      >
        <DuelCameraRig />
        <AtmosphereRig overrideSkyTop="#312E81" overrideSkyMid="#6366F1" overrideSkyHorizon="#A78BFA" />
        <StylizedWater y={-0.65} size={220} islands={[{ x: 0, z: 0, radius: 6.4, seed: 1.5 }]} />
        <IslandMound position={[0, 0, 0]} radius={6.2} height={0.9} topColor="#E9D8B4" rimColor="#FDE68A" seed={1.5} />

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
          position={[-2.45, 0.08, 0.45]}
          rotationY={0.58}
          scale={1.12}
          mood={si0Mood}
        />
        <DuelOpponent3D
          duelId={activeDuel.duel_id}
          accent={activeDuel.accent_color_hex}
          reaction={duelReaction.kind}
          reactionSeq={duelReaction.seq}
        />
      </Canvas>

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5 gap-2">
        {/* Top Harmony Bar HUD */}
        <div className="pointer-events-auto mx-auto w-full max-w-4xl clay-card !border-yellow-400 rounded-3xl p-2.5 sm:p-4 text-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => setScreen('hub')}
                className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer shrink-0"
              >
                <Map className="w-4 h-4" />
                <span>Peta</span>
              </button>
              <div className="flex items-center gap-1.5 font-display text-sm sm:text-xl font-bold text-slate-900 min-w-0">
                <Swords className="w-5 h-5 text-violet-600 shrink-0" />
                <span className="truncate">
                  {activeDuel.opponent_name}: {activeDuel.opponent_title}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
              <span className="rounded-full bg-violet-100 text-violet-800 px-3 py-1">
                Fase {activeDuel.current_phase}/{activeDuel.total_phases}
              </span>
              <span className="flex items-center gap-1 rounded-full bg-orange-100 text-orange-800 px-3 py-1">
                <Flame className="w-4 h-4 text-orange-500" />
                Streak {Math.min(activeDuel.streak, 3)}/3
              </span>
              <FullscreenButton variant="duel" />
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-emerald-700 shrink-0">
              <HeartHandshake className="w-4 h-4" />
              <span>Harmoni</span>
            </div>
            <div className="h-3.5 sm:h-4 flex-1 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-300"
                style={{ width: `${activeDuel.harmony_percent}%` }}
              />
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-emerald-700 w-11 text-right">
              {activeDuel.harmony_percent}%
            </span>
          </div>
        </div>

        {/* Bottom Visual + Turn Action Deck */}
        <div className="flex flex-col items-center gap-2 w-full">
          {!duelVictory && (
            <div className="pointer-events-auto flex justify-center w-full max-w-4xl">
              <QuestionVisual question={q} compact />
            </div>
          )}

          <div className="pointer-events-auto mx-auto w-full max-w-4xl clay-card !border-violet-400 rounded-3xl p-3 sm:p-4 text-slate-900">
            <div className="flex items-center justify-between gap-2.5">
              <p className="font-display text-sm sm:text-xl font-bold text-slate-900 flex-1 leading-snug">
                {q.prompt_text}
              </p>
              <button
                onClick={() => audioEngine.speakText(q.tts_text || q.prompt_text)}
                title="Bacakan soal"
                aria-label="Bacakan soal"
                className="min-w-[48px] min-h-[48px] w-12 h-12 rounded-full bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shadow cursor-pointer shrink-0"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-1 text-xs sm:text-sm font-bold text-amber-900">{duelFeedback}</p>

            {!duelVictory && (
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                {buttons.map((b) => (
                  <button
                    key={b.value}
                    onClick={() => submitDuelAnswer(b.value)}
                    className="min-w-[96px] sm:min-w-[116px] min-h-[48px] rounded-2xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-400 px-4 sm:px-5 py-2 font-display text-base sm:text-lg font-bold text-amber-950 shadow-sm hover:scale-105 active:scale-95 transition cursor-pointer"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
              {!duelVictory ? (
                <>
                  <button
                    onClick={() => requestDuelHint()}
                    className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600" />
                    <span>Petunjuk Si 0</span>
                  </button>
                  <button
                    disabled={!activeDuel.crystal_burst_ready}
                    onClick={() => triggerDuelBurst()}
                    className={`min-h-[48px] flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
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
                  className="min-h-[48px] flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2.5 font-display text-base font-bold shadow cursor-pointer"
                >
                  <Gem className="w-4 h-4" />
                  <span>Kembali ke Hub Pulau</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
