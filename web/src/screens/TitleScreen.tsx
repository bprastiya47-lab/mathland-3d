import { useRef, useState } from 'react';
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
import { ATMOSPHERE_PRESETS } from '../systems/dayNight';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';

/** Subtle cursor parallax + smooth zoom-in camera when MULAI is clicked */
function TitleCameraRig({ zooming }: { zooming: boolean }) {
  const targetPos = useRef(new THREE.Vector3(0, 6.4, 15.2));
  useFrame((state, delta) => {
    const k = Math.min(1, delta * (zooming ? 3.2 : 4.0));
    if (zooming) {
      targetPos.current.set(0, 2.6, 5.2);
    } else {
      const px = state.pointer.x * 1.45;
      const py = state.pointer.y * 0.75;
      targetPos.current.set(px, 6.4 + py, 15.2);
    }
    state.camera.position.lerp(targetPos.current, k);
    state.camera.lookAt(0, 1.35, 0);
  });
  return null;
}

/** Interactive Number Blocks on Title Island (click to pop & bounce!) */
function NumberBlockProp({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const pop = useRef(0);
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
    <mesh
      ref={ref}
      position={position}
      castShadow
      receiveShadow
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
      <boxGeometry args={[0.72, 0.72, 0.72]} />
      <meshStandardMaterial color={color} roughness={0.76} />
    </mesh>
  );
}

export function TitleScreen() {
  const snapshot = useGameStore((s) => s.snapshot);
  const timePhase = useGameStore((s) => s.timePhase);
  const demoTimeMode = useGameStore((s) => s.demoTimeMode);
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
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 6.4, 15.2], fov: 44, near: 0.1, far: 220 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.98 }}
      >
        <AtmosphereRig />
        <TitleCameraRig zooming={zooming} />
        <StylizedWater y={-0.42} size={180} islands={[{ x: 0, z: 0, radius: 6.4 }]} />

        {/* Main Island Mound */}
        <IslandMound position={[0, 0, 0]} radius={6.2} height={1.25} topColor="#4ADE80" rimColor="#FDE68A" />

        {/* Landmark Props */}
        <ClockTower3D position={[-2.9, 0.05, -2.4]} scale={0.95} />
        <Windmill3D position={[3.3, 0.05, -2.1]} scale={0.92} />
        <MathMartKiosk3D position={[0.2, 0.05, -3.5]} />
        <PatternTrain3D radius={4.85} />
        <ToySubmarine3D position={[8.2, -0.05, 3.6]} />

        {/* Interactive Si 0 Mascot in Foreground */}
        <Si0Mascot3D position={[0, 0.08, 2.3]} scale={1.18} />

        {/* Clickable Number Blocks */}
        <NumberBlockProp position={[-2.1, 0.42, 2.4]} color="#FB923C" />
        <NumberBlockProp position={[-1.3, 0.42, 2.8]} color="#38BDF8" />
        <NumberBlockProp position={[1.9, 0.42, 2.5]} color="#A78BFA" />
        <NumberBlockProp position={[2.6, 0.42, 2.0]} color="#F472B6" />

        {/* Multi-tier Clay Trees */}
        <ClayTree position={[-4.4, 0.05, 0.7]} scale={1.05} foliageColor="#4ADE80" tilt={0.05} />
        <ClayTree position={[-3.7, 0.05, 2.6]} scale={0.85} foliageColor="#22C55E" tilt={-0.06} />
        <ClayTree position={[4.2, 0.05, 1.1]} scale={1.0} foliageColor="#4ADE80" tilt={-0.04} />
        <ClayTree position={[3.6, 0.05, 3.1]} scale={0.8} foliageColor="#86EFAC" tilt={0.05} />

        {/* Drifting Soft Clouds */}
        <ClayCloud position={[-8.5, 7.2, -9]} scale={1.15} driftSpeed={0.2} />
        <ClayCloud position={[7.8, 8.1, -11]} scale={1.3} driftSpeed={0.16} />
        <ClayCloud position={[0.5, 9.0, -14]} scale={1.0} driftSpeed={0.25} />
      </Canvas>

      {/* Top Frosted Pill Status Bar */}
      <div className="pointer-events-none fixed top-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={cycleTimePhase}
            className="clay-pill flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold text-amber-50 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Clock className="w-4 h-4 text-amber-300" />
            <span>
              {preset.label} ({demoTimeMode ? 'Demo' : 'Real'})
            </span>
          </button>
          <button
            onClick={toggleBgm}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Music className={`w-4 h-4 ${bgmEnabled ? 'text-violet-300' : 'text-slate-400'}`} />
            <span>BGM {bgmEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={toggleSfx}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            {sfxEnabled ? (
              <Volume2 className="w-4 h-4 text-sky-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
            <span>SFX {sfxEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="clay-pill flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold text-yellow-300">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span>{stars}</span>
          </div>
          <div className="clay-pill flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold text-amber-300">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{coins}</span>
          </div>
        </div>
      </div>

      {/* Center Hero Title & Prominent Tactile MULAI Pill */}
      <div className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-10 flex flex-col items-center text-center px-4">
        <motion.div
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="clay-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide text-amber-200 mb-3"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>THE ZERO PARADOX · KRONIK PULAU MATHLAND</span>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-amber-50 drop-shadow-[0_6px_18px_rgba(15,23,42,0.58)]"
        >
          MATHLAND 3D
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-2 max-w-lg text-sm sm:text-base font-bold text-white/95 drop-shadow-[0_2px_8px_rgba(15,23,42,0.7)]"
        >
          Petualangan matematika 3D bersama Si 0 — klik Si 0, pohon, awan, atau balok angka di pulau!
        </motion.p>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-8 sm:bottom-10 z-20 flex flex-col items-center gap-3 px-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playSfx('chime');
            setShowGradeModal(true);
          }}
          className="pointer-events-auto flex items-center gap-3 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-100 px-10 py-4 font-display text-xl sm:text-2xl font-bold text-amber-950 shadow-[0_12px_32px_rgba(245,158,11,0.48)] cursor-pointer"
        >
          <Play className="w-6 h-6 fill-amber-950 text-amber-950" />
          <span>MULAI PETUALANGAN</span>
        </motion.button>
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
