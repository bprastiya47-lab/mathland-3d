import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Coins,
  GraduationCap,
  Music,
  Play,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import * as THREE from 'three';
import { AtmosphereRig } from '../components/three/AtmosphereRig';
import { StylizedWater } from '../components/three/StylizedWater';
import { Si0Mascot3D } from '../components/three/Si0Mascot3D';
import { HorizonScenery } from '../components/three/WorldScenery';
import {
  ClayCloud,
  ClayTree,
  ClockTower3D,
  IslandMound,
  MathMartKiosk3D,
  PatternTrain3D,
  ToySubmarine3D,
  Windmill3D,
} from '../components/three/CozyProps';
import { createRoundedBoxGeometry } from '../components/three/proceduralShapes';
import { getWoodGrainBumpMap } from '../components/three/proceduralTextures';
import { ATMOSPHERE_PRESETS } from '../systems/dayNight';
import { HoldParentButton } from '../components/ui/HoldParentButton';
import { FullscreenButton } from '../components/ui/FullscreenButton';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

/** Subtle cursor parallax + smooth zoom-in camera keeping top sky clear for hero title */
function TitleCameraRig({ zooming }: { zooming: boolean }) {
  const targetPos = useRef(new THREE.Vector3(0, 5.8, 18.2));
  useFrame((state, delta) => {
    const k = Math.min(1, delta * (zooming ? 3.2 : 4.0));
    if (zooming) {
      targetPos.current.set(0, 2.6, 5.4);
      state.camera.position.lerp(targetPos.current, k);
      state.camera.lookAt(0, 1.35, 0);
    } else {
      const px = state.pointer.x * 1.35;
      const py = state.pointer.y * 0.55;
      targetPos.current.set(px, 5.8 + py, 18.2);
      state.camera.position.lerp(targetPos.current, k);
      state.camera.lookAt(0, 2.85, -0.4);
    }
  });
  return null;
}

/** Interactive Rounded Wooden Number Blocks on Title Island (click to pop & bounce!) */
function NumberBlockProp({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const ref = useRef<THREE.Group>(null);
  const pop = useRef(0);
  const blockGeo = useMemo(() => createRoundedBoxGeometry(0.74, 0.74, 0.74, 0.16, 0.05), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      blockGeo.dispose();
    };
  }, [blockGeo]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    if (pop.current > 0) {
      pop.current = Math.max(0, pop.current - delta * 4.5);
      ref.current.position.y = position[1] + Math.sin(pop.current * Math.PI) * 0.55;
      ref.current.rotation.y += delta * 6.0;
    } else {
      ref.current.position.y = position[1];
    }
  });
  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        pop.current = 1;
        audioEngine.playSfx('pop');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh geometry={blockGeo} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.68} bumpMap={woodBump} bumpScale={0.012} />
      </mesh>
      <mesh position={[0, 0, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 16]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.64} />
      </mesh>
    </group>
  );
}

export function TitleScreen() {
  const snapshot = useGameStore((s) => s.snapshot);
  const timePhase = useGameStore((s) => s.timePhase);
  const demoTimeMode = useGameStore((s) => s.demoTimeMode);
  const qualityMode = useGameStore((s) => s.qualityMode);
  const bgmEnabled = useGameStore((s) => s.bgmEnabled);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const cycleTimePhase = useGameStore((s) => s.cycleTimePhase);
  const toggleBgm = useGameStore((s) => s.toggleBgm);
  const toggleSfx = useGameStore((s) => s.toggleSfx);
  const selectGrade = useGameStore((s) => s.selectGrade);
  const setScreen = useGameStore((s) => s.setScreen);

  const [showGradeModal, setShowGradeModal] = useState(false);
  const [zooming, setZooming] = useState(false);

  const preset = ATMOSPHERE_PRESETS[timePhase];
  const stars = snapshot?.total_stars ?? 0;
  const coins = snapshot?.coins ?? 0;
  const currentGrade = snapshot?.selected_grade ?? 1;

  const handleChooseGrade = (g: 1 | 2 | 3) => {
    audioEngine.unlock();
    selectGrade(g);
    setShowGradeModal(false);
    setZooming(true);
    window.setTimeout(() => {
      setScreen('hub');
    }, 620);
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Live Playable 3D Title Island (100% Viewport) */}
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 5.8, 18.2], fov: 44, near: 0.1, far: 260 }}
        gl={{ antialias: qualityMode === 'high', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      >
        <AtmosphereRig />
        <TitleCameraRig zooming={zooming} />
        <StylizedWater y={-0.42} size={260} islands={[{ x: 0, z: 0, radius: 6.5, seed: 1.1 }]} />
        <HorizonScenery />

        {/* Main Island Mound */}
        <IslandMound position={[0, 0, 0]} radius={6.2} height={1.25} topColor="#4ADE80" rimColor="#FDE68A" seed={1.1} />

        {/* Landmark Props arranged cleanly so center skyline stays balanced */}
        <ClockTower3D position={[-3.5, 0.05, -2.1]} scale={0.84} />
        <Windmill3D position={[3.6, 0.05, -2.0]} scale={0.84} />
        <MathMartKiosk3D position={[0.1, 0.05, -3.5]} />
        <PatternTrain3D radius={5.05} />
        <ToySubmarine3D
          position={[7.2, -0.14, 4.3]}
          rotationY={-2.35}
          scale={1.15}
          cruisePatrol
          showSi0Pilot
          showBubbles
        />

        {/* Interactive Si 0 Mascot in Foreground */}
        <Si0Mascot3D position={[0, 0.08, 2.3]} scale={1.16} />

        {/* Clickable Number Blocks */}
        <NumberBlockProp position={[-2.1, 0.42, 2.4]} color="#FB923C" />
        <NumberBlockProp position={[-1.3, 0.42, 2.8]} color="#38BDF8" />
        <NumberBlockProp position={[1.9, 0.42, 2.5]} color="#A78BFA" />
        <NumberBlockProp position={[2.6, 0.42, 2.0]} color="#F472B6" />

        {/* Multi-tier Clay Trees tucked cleanly inside the railway ring */}
        <ClayTree position={[-4.05, 0.05, 0.65]} scale={0.98} foliageColor="#4ADE80" tilt={0.05} />
        <ClayTree position={[-3.35, 0.05, 2.35]} scale={0.82} foliageColor="#22C55E" tilt={-0.06} />
        <ClayTree position={[3.95, 0.05, 0.9]} scale={0.95} foliageColor="#4ADE80" tilt={-0.04} />
        <ClayTree position={[3.3, 0.05, 2.65]} scale={0.78} foliageColor="#86EFAC" tilt={0.05} />

        {/* Drifting Soft Clouds */}
        <ClayCloud position={[-9.5, 8.2, -11]} scale={1.15} driftSpeed={0.2} />
        <ClayCloud position={[8.8, 8.8, -13]} scale={1.25} driftSpeed={0.16} />
        <ClayCloud position={[0.5, 10.2, -16]} scale={1.0} driftSpeed={0.25} />
      </Canvas>

      {/* Top HUD + Hero Header stacked cleanly in flow so they NEVER overlap at 360px-1920px */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-20 flex flex-col items-center px-3 pt-3 sm:px-4 sm:pt-4 gap-2.5 sm:gap-3">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={cycleTimePhase}
              className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-50 hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="whitespace-nowrap">
                {preset.label} ({demoTimeMode ? 'Demo' : 'Real'})
              </span>
            </button>
            <button
              onClick={toggleBgm}
              className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              <Music className={`w-4 h-4 shrink-0 ${bgmEnabled ? 'text-violet-300' : 'text-slate-400'}`} />
              <span>BGM {bgmEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              onClick={toggleSfx}
              className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              {sfxEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-300 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <span>SFX {sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <div className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-extrabold text-yellow-300">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span>{stars}</span>
            </div>
            <div className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{coins}</span>
            </div>
            <FullscreenButton variant="pill" compact />
          </div>
        </div>

        {/* Hero Title in open upper sky band */}
        <div className="flex flex-col items-center text-center max-w-full">
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="clay-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] sm:text-xs font-bold tracking-wide text-amber-200 mb-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>THE ZERO PARADOX · KRONIK PULAU MATHLAND</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-amber-50 drop-shadow-[0_6px_18px_rgba(15,23,42,0.65)] leading-none"
          >
            MATHLAND 3D
          </motion.h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.18 }}
            className="mt-2 clay-pill rounded-full px-3.5 sm:px-5 py-1.5 max-w-[94vw] overflow-hidden"
          >
            <p className="text-[11px] sm:text-sm font-bold text-amber-50 whitespace-nowrap truncate">
              Petualangan matematika 3D bersama Si 0: klik Si 0, kapal selam, atau balok angka!
            </p>
          </motion.div>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 sm:bottom-7 z-20 flex flex-col items-center gap-2.5 px-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playSfx('chime');
            setShowGradeModal(true);
          }}
          className="pointer-events-auto min-h-[54px] flex items-center gap-3 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-100 px-8 sm:px-10 py-3.5 font-display text-lg sm:text-2xl font-bold text-amber-950 shadow-[0_12px_32px_rgba(245,158,11,0.48)] cursor-pointer"
        >
          <Play className="w-6 h-6 fill-amber-950 text-amber-950" />
          <span>MULAI PETUALANGAN</span>
        </motion.button>
        <div className="pointer-events-auto">
          <HoldParentButton variant="pill" />
        </div>
      </div>

      {/* Grade Selection Modal (Kelas 1 / 2 / 3) */}
      <AnimatePresence>
        {showGradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={() => setShowGradeModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="clay-card w-full max-w-xl rounded-3xl p-6 sm:p-7 text-slate-900"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center">
                    <GraduationCap className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-amber-950">
                      Pilih Kelas Belajar
                    </h2>
                    <p className="text-xs font-semibold text-slate-600">
                      Soal, petunjuk Si 0, dan suara otomatis menyesuaikan kelasmu
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                {[
                  {
                    g: 1 as const,
                    title: 'Kelas 1',
                    desc: 'Angka 0-20, +/- dasar, bentuk 2D, jam tepat, pola A-B',
                    accent: 'from-emerald-400 to-emerald-500 border-emerald-200',
                  },
                  {
                    g: 2 as const,
                    title: 'Kelas 2',
                    desc: 'Angka 0-100, +/- 2 digit, pengenalan x, setengah jam, 1/2',
                    accent: 'from-sky-400 to-sky-500 border-sky-200',
                  },
                  {
                    g: 3 as const,
                    title: 'Kelas 3',
                    desc: 'Angka 0-1000, x & :, pecahan 1/4 & 3/4, cm/m, diagram',
                    accent: 'from-violet-400 to-violet-500 border-violet-200',
                  },
                ].map((opt) => (
                  <motion.button
                    key={opt.g}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleChooseGrade(opt.g)}
                    className={`rounded-2xl bg-gradient-to-b ${opt.accent} border-2 p-4 text-left text-slate-950 shadow-md cursor-pointer ${
                      currentGrade === opt.g ? 'ring-4 ring-amber-300' : ''
                    }`}
                  >
                    <div className="font-display text-xl font-bold">{opt.title}</div>
                    <p className="mt-1.5 text-xs font-bold text-slate-900/85 leading-snug">
                      {opt.desc}
                    </p>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
