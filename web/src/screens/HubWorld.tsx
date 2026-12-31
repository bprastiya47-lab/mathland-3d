import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Clock,
  Coins,
  Compass,
  GraduationCap,
  Play,
  ScrollText,
  Sparkles,
  Star,
  Store,
  Swords,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { AtmosphereRig } from '../components/three/AtmosphereRig';
import { StylizedWater } from '../components/three/StylizedWater';
import { Si0Mascot3D } from '../components/three/Si0Mascot3D';
import {
  ClayCloud,
  ClayTree,
  ClockTower3D,
  HarmonyCrystal3D,
  IslandMound,
  LampPost3D,
  LoreShard3D,
  MathMartKiosk3D,
  Windmill3D,
  WoodenNpc3D,
} from '../components/three/CozyProps';
import { ATMOSPHERE_PRESETS } from '../systems/dayNight';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';
import type { DistrictSlug } from '../types/game';

interface InteractableSpec {
  id: string;
  label: string;
  pos: [number, number, number];
  kind: 'mathmart' | 'npc' | 'lore';
  npcId?: string;
  loreId?: string;
  dialogueKey?: string;
  offerDuelId?: string;
  offerAct4Moral?: boolean;
}

const DISTRICT_CONFIGS: {
  slug: DistrictSlug;
  shortName: string;
  fullName: string;
  pos: [number, number, number];
  radius: number;
  topColor: string;
  rimColor: string;
  pillBg: string;
  duelId: string;
}[] = [
  {
    slug: 'desa_angka',
    shortName: 'Desa Angka',
    fullName: 'Desa Angka & Operasi',
    pos: [-13.5, 0, -9.5],
    radius: 5.5,
    topColor: '#4ADE80',
    rimColor: '#B45309',
    pillBg: 'bg-emerald-400 text-emerald-950 border-emerald-200',
    duelId: 'si1_rival',
  },
  {
    slug: 'menara_logika',
    shortName: 'Menara Logika',
    fullName: 'Menara Logika & Pola',
    pos: [13.5, 0, -9.5],
    radius: 5.5,
    topColor: '#A78BFA',
    rimColor: '#FEF3C7',
    pillBg: 'bg-violet-400 text-violet-950 border-violet-200',
    duelId: 'shadow_scale',
  },
  {
    slug: 'teluk_geometri',
    shortName: 'Teluk Geometri',
    fullName: 'Teluk Geometri & Ukuran',
    pos: [-13.5, 0, 10.5],
    radius: 5.5,
    topColor: '#38BDF8',
    rimColor: '#FDE68A',
    pillBg: 'bg-sky-400 text-sky-950 border-sky-200',
    duelId: 'si9_council',
  },
  {
    slug: 'pasar_dunia_nyata',
    shortName: 'Pasar',
    fullName: 'Pasar Dunia Nyata',
    pos: [13.5, 0, 10.5],
    radius: 5.5,
    topColor: '#FB923C',
    rimColor: '#F472B6',
    pillBg: 'bg-orange-400 text-orange-950 border-orange-200',
    duelId: 'market_mirror',
  },
];

const LORE_SHARDS: { id: string; pos: [number, number, number] }[] = [
  { id: 'lore_01', pos: [-11.5, 0.15, -7.2] },
  { id: 'lore_04', pos: [11.2, 0.15, -7.4] },
  { id: 'lore_07', pos: [-11.2, 0.15, 8.2] },
  { id: 'lore_10', pos: [11.2, 0.15, 8.2] },
];

/** Wooden Connector Bridge between Central Plaza and a District Island */
function WoodenBridge({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const mid: [number, number, number] = [
    (from[0] + to[0]) * 0.5,
    -0.06,
    (from[2] + to[2]) * 0.5,
  ];
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  return (
    <mesh position={mid} rotation={[0, angle, 0]} receiveShadow castShadow>
      <boxGeometry args={[2.1, 0.22, len]} />
      <meshStandardMaterial color="#B45309" roughness={0.85} />
    </mesh>
  );
}

interface HubSceneProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  moveTargetRef: React.MutableRefObject<THREE.Vector3 | null>;
  focusedDistrict: DistrictSlug | null;
  cameraMode: 'follow' | 'overview';
  onNearbyChange: (item: InteractableSpec | null) => void;
  onTriggerInteract: (item: InteractableSpec) => void;
  interactables: InteractableSpec[];
}

function HubScene3D({
  playerPosRef,
  moveTargetRef,
  focusedDistrict,
  cameraMode,
  onNearbyChange,
  onTriggerInteract,
  interactables,
}: HubSceneProps) {
  const snapshot = useGameStore((s) => s.snapshot);
  const keysRef = useRef<Record<string, boolean>>({});
  const playerVisualRef = useRef<THREE.Group>(null);
  const [isMoving, setIsMoving] = useState(false);
  const movingFlagRef = useRef(false);
  const lastNearbyIdRef = useRef<string | null>(null);
  const yawRef = useRef(0);

  const crystals = snapshot?.story?.crystals_unlocked ?? [false, false, false, false];
  const unlockedLore = snapshot?.story?.lore_logs_unlocked ?? [];
  const placedDecorations = snapshot?.loadout?.placed_decorations ?? [];

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const desiredCam = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = playerPosRef.current;

    // 1. WASD / Arrow movement
    let ix = 0;
    let iz = 0;
    if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) iz -= 1;
    if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) iz += 1;
    if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) ix -= 1;
    if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) ix += 1;

    let movingNow = false;
    const speed = 7.4;

    if (ix !== 0 || iz !== 0) {
      moveTargetRef.current = null;
      const len = Math.hypot(ix, iz);
      const vx = (ix / len) * speed * dt;
      const vz = (iz / len) * speed * dt;
      p.x = THREE.MathUtils.clamp(p.x + vx, -18.5, 18.5);
      p.z = THREE.MathUtils.clamp(p.z + vz, -14.5, 15.5);
      yawRef.current = Math.atan2(vx, vz);
      movingNow = true;
    } else if (moveTargetRef.current) {
      const t = moveTargetRef.current;
      const dx = t.x - p.x;
      const dz = t.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        const step = Math.min(dist, speed * dt);
        p.x += (dx / dist) * step;
        p.z += (dz / dist) * step;
        yawRef.current = Math.atan2(dx, dz);
        movingNow = true;
      } else {
        moveTargetRef.current = null;
      }
    }

    if (movingNow !== movingFlagRef.current) {
      movingFlagRef.current = movingNow;
      setIsMoving(movingNow);
    }

    if (playerVisualRef.current) {
      playerVisualRef.current.position.set(p.x, 0.08, p.z);
      playerVisualRef.current.rotation.y = yawRef.current;
    }

    // 2. Nearest interactable detection (zero cluttered floating labels!)
    let best: InteractableSpec | null = null;
    let bestDist = 3.5;
    for (const item of interactables) {
      const d = Math.hypot(p.x - item.pos[0], p.z - item.pos[2]);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    const nextId = best?.id ?? null;
    if (nextId !== lastNearbyIdRef.current) {
      lastNearbyIdRef.current = nextId;
      onNearbyChange(best);
    }

    // 3. Smooth third-person follow / district zoom / overview camera
    if (focusedDistrict) {
      const cfg = DISTRICT_CONFIGS.find((d) => d.slug === focusedDistrict);
      if (cfg) {
        desiredCam.current.set(cfg.pos[0], 9.5, cfg.pos[2] + 10.5);
        desiredLook.current.set(cfg.pos[0], 0.8, cfg.pos[2]);
      }
    } else if (cameraMode === 'overview') {
      desiredCam.current.set(0, 26, 26);
      desiredLook.current.set(0, 0, 0.5);
    } else {
      desiredCam.current.set(p.x, 8.8, p.z + 10.6);
      desiredLook.current.set(p.x, 0.9, p.z);
    }

    state.camera.position.lerp(desiredCam.current, Math.min(1, dt * 4.5));
    state.camera.lookAt(desiredLook.current);
  });

  const handleTerrainClick = (point: THREE.Vector3) => {
    audioEngine.unlock();
    moveTargetRef.current = new THREE.Vector3(
      THREE.MathUtils.clamp(point.x, -18.5, 18.5),
      0,
      THREE.MathUtils.clamp(point.z, -14.5, 15.5)
    );
  };

  const waterIslands = useMemo(
    () => [
      { x: 0, z: 0, radius: 7.4 },
      ...DISTRICT_CONFIGS.map((d) => ({ x: d.pos[0], z: d.pos[2], radius: d.radius + 0.5 })),
    ],
    []
  );

  return (
    <>
      <AtmosphereRig />
      <StylizedWater y={-0.42} size={220} islands={waterIslands} />

      {/* Central Warm Matte Plaza Island */}
      <IslandMound
        position={[0, 0, 0]}
        radius={7.0}
        height={1.2}
        topColor="#E9D8B4"
        rimColor="#FDE68A"
        onClick={handleTerrainClick}
      />

      {/* 4 Wooden Bridges */}
      {DISTRICT_CONFIGS.map((d) => (
        <WoodenBridge key={`br-${d.slug}`} from={[0, 0, 0]} to={d.pos} />
      ))}

      {/* 4 District Islands with Distinct Matte Palettes & Landmarks */}
      {DISTRICT_CONFIGS.map((d) => (
        <group key={d.slug}>
          <IslandMound
            position={d.pos}
            radius={d.radius}
            height={1.15}
            topColor={d.topColor}
            rimColor={d.rimColor}
            onClick={handleTerrainClick}
          />
          <ClayTree
            position={[d.pos[0] - 3.1, 0.05, d.pos[2] - 2.4]}
            scale={0.95}
            foliageColor={d.slug === 'desa_angka' ? '#22C55E' : d.topColor}
          />
          <ClayTree
            position={[d.pos[0] + 3.2, 0.05, d.pos[2] - 2.1]}
            scale={0.82}
            foliageColor={d.topColor}
            tilt={-0.06}
          />
          <LampPost3D position={[d.pos[0] - 2.6, 0.05, d.pos[2] + 2.6]} />
        </group>
      ))}

      {/* Central Landmarks: MathMart Kiosk + Giant Clock Tower + Windmill */}
      <MathMartKiosk3D
        position={[-2.9, 0.05, -2.6]}
        onClick={() => {
          const item = interactables.find((i) => i.id === 'mathmart');
          if (item) onTriggerInteract(item);
        }}
      />
      <ClockTower3D position={[3.2, 0.05, -2.8]} scale={0.92} />
      <Windmill3D position={[15.6, 0.05, -11.5]} scale={0.85} />

      {/* 4 Harmony Crystal Pedestals at Central Plaza */}
      {[
        { pos: [-2.0, 0.05, 3.2] as [number, number, number], color: '#4ADE80' },
        { pos: [-0.7, 0.05, 3.8] as [number, number, number], color: '#A78BFA' },
        { pos: [0.7, 0.05, 3.8] as [number, number, number], color: '#38BDF8' },
        { pos: [2.0, 0.05, 3.2] as [number, number, number], color: '#FB923C' },
      ].map((c, idx) => (
        <HarmonyCrystal3D key={idx} position={c.pos} color={c.color} unlocked={Boolean(crystals[idx])} />
      ))}

      {/* Purchased 3D District Decorations */}
      {placedDecorations.length > 0 && (
        <group>
          {placedDecorations.map((decId, idx) => {
            const angle = (idx / Math.max(placedDecorations.length, 1)) * Math.PI * 2;
            return (
              <LampPost3D
                key={decId}
                position={[Math.cos(angle) * 5.2, 0.05, Math.sin(angle) * 5.2]}
              />
            );
          })}
        </group>
      )}

      {/* 5 Interactive NPCs */}
      {[
        { id: 'npc_arsiparis', pos: [2.6, 0.05, -0.5] as [number, number, number], color: '#6366F1', hat: '#FACC15' },
        { id: 'npc_si1', pos: [-13.2, 0.05, -8.8] as [number, number, number], color: '#22C55E', hat: '#B45309' },
        { id: 'npc_penjaga', pos: [13.2, 0.05, -8.8] as [number, number, number], color: '#8B5CF6', hat: '#FEF3C7' },
        { id: 'npc_si9', pos: [-13.2, 0.05, 9.8] as [number, number, number], color: '#0EA5E9', hat: '#FDE68A' },
        { id: 'npc_pedagang', pos: [13.2, 0.05, 9.8] as [number, number, number], color: '#F97316', hat: '#F472B6' },
      ].map((npc) => (
        <WoodenNpc3D
          key={npc.id}
          position={npc.pos}
          color={npc.color}
          hatColor={npc.hat}
          onClick={() => {
            const item = interactables.find((i) => i.id === npc.id);
            if (item) onTriggerInteract(item);
          }}
        />
      ))}

      {/* Collectible Lore Log Shards */}
      {LORE_SHARDS.map((shard) => (
        <LoreShard3D
          key={shard.id}
          position={shard.pos}
          collected={unlockedLore.includes(shard.id)}
          onClick={() => {
            const item = interactables.find((i) => i.id === shard.id);
            if (item) onTriggerInteract(item);
          }}
        />
      ))}

      {/* Playable Free-Roaming Si 0 */}
      <group ref={playerVisualRef} position={[0, 0.08, 1.2]}>
        <Si0Mascot3D isMoving={isMoving} clickable />
      </group>

      {/* Drifting Clouds */}
      <ClayCloud position={[-12, 11.5, -14]} scale={1.35} driftSpeed={0.18} />
      <ClayCloud position={[14, 12.2, -16]} scale={1.45} driftSpeed={0.14} />
      <ClayCloud position={[0, 13.0, -20]} scale={1.2} driftSpeed={0.22} />
    </>
  );
}

export function HubWorld() {
  const snapshot = useGameStore((s) => s.snapshot);
  const districts = useGameStore((s) => s.districts);
  const timePhase = useGameStore((s) => s.timePhase);
  const demoTimeMode = useGameStore((s) => s.demoTimeMode);
  const hubCameraMode = useGameStore((s) => s.hubCameraMode);

  const setScreen = useGameStore((s) => s.setScreen);
  const openModal = useGameStore((s) => s.openModal);
  const cycleTimePhase = useGameStore((s) => s.cycleTimePhase);
  const toggleHubCamera = useGameStore((s) => s.toggleHubCamera);
  const selectGrade = useGameStore((s) => s.selectGrade);
  const startMiniGame = useGameStore((s) => s.startMiniGame);
  const playDialogue = useGameStore((s) => s.playDialogue);
  const recordNpcTalk = useGameStore((s) => s.recordNpcTalk);
  const unlockLoreLog = useGameStore((s) => s.unlockLoreLog);
  const launchDuel = useGameStore((s) => s.launchDuel);
  const showToast = useGameStore((s) => s.showToast);

  const playerPosRef = useRef(new THREE.Vector3(0, 0, 1.2));
  const moveTargetRef = useRef<THREE.Vector3 | null>(null);
  const [nearby, setNearby] = useState<InteractableSpec | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictSlug | null>(null);

  const story = snapshot?.story;
  const crystals = story?.crystals_unlocked ?? [false, false, false, false];
  const all4Crystals = crystals.slice(0, 4).every(Boolean);

  // Trigger Prologue on first Hub arrival
  useEffect(() => {
    if (story && !story.prologue_seen) {
      playDialogue({ key: 'prologue_intro' });
    }
  }, [story?.prologue_seen]);

  const interactables = useMemo<InteractableSpec[]>(() => {
    const unlockedLore = story?.lore_logs_unlocked ?? [];
    const list: InteractableSpec[] = [
      { id: 'mathmart', label: 'Buka Kios MathMart Si 0', pos: [-2.9, 0, -2.6], kind: 'mathmart' },
      {
        id: 'npc_arsiparis',
        label: all4Crystals ? 'Bicara dengan Arsiparis (Final Boss!)' : 'Bicara dengan Arsiparis',
        pos: [2.6, 0, -0.5],
        kind: 'npc',
        npcId: 'arsiparis',
        dialogueKey: all4Crystals ? 'epilogue_pre_duel' : 'npc_arsiparis_idle',
        offerDuelId: all4Crystals ? 'absolute_null' : undefined,
      },
      {
        id: 'npc_si1',
        label: 'Bicara dengan Si 1 (Desa Angka)',
        pos: [-13.2, 0, -8.8],
        kind: 'npc',
        npcId: 'si1',
        dialogueKey: 'act1_pre_duel',
        offerDuelId: 'si1_rival',
      },
      {
        id: 'npc_penjaga',
        label: 'Bicara dengan Penjaga Menara',
        pos: [13.2, 0, -8.8],
        kind: 'npc',
        npcId: 'penjaga_menara',
        dialogueKey: 'act2_pre_duel',
        offerDuelId: 'shadow_scale',
      },
      {
        id: 'npc_si9',
        label: 'Bicara dengan Si 9 (Dewan Pilar)',
        pos: [-13.2, 0, 9.8],
        kind: 'npc',
        npcId: 'si9',
        dialogueKey: 'act3_pre_duel',
        offerDuelId: 'si9_council',
      },
      {
        id: 'npc_pedagang',
        label: 'Bicara dengan Pedagang Pasar',
        pos: [13.2, 0, 9.8],
        kind: 'npc',
        npcId: 'pedagang_pasar',
        dialogueKey: 'act4_pre_duel',
        offerAct4Moral: !story?.act4_moral_choice,
        offerDuelId: story?.act4_moral_choice ? 'market_mirror' : undefined,
      },
    ];
    for (const s of LORE_SHARDS) {
      if (!unlockedLore.includes(s.id)) {
        list.push({
          id: s.id,
          label: `Ambil Serpihan Kronik (${s.id.toUpperCase()})`,
          pos: s.pos,
          kind: 'lore',
          loreId: s.id,
        });
      }
    }
    return list;
  }, [story, all4Crystals]);

  const triggerInteract = (item: InteractableSpec) => {
    audioEngine.unlock();
    if (item.kind === 'mathmart') {
      openModal('mathmart');
    } else if (item.kind === 'lore' && item.loreId) {
      if (unlockLoreLog(item.loreId)) {
        showToast('Catatan Kronik baru terbuka! Baca di Buku Kronik.');
      }
    } else if (item.kind === 'npc' && item.npcId) {
      recordNpcTalk(item.npcId);
      playDialogue({
        key: item.dialogueKey ?? 'npc_arsiparis_idle',
        offerDuelId: item.offerDuelId,
        offerAct4Moral: item.offerAct4Moral,
      });
    }
  };

  // [E] hotkey for nearby interactable
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && nearby) {
        triggerInteract(nearby);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nearby]);

  const preset = ATMOSPHERE_PRESETS[timePhase];
  const grade = (snapshot?.selected_grade ?? 1) as 1 | 2 | 3;
  const stars = snapshot?.total_stars ?? 0;
  const coins = snapshot?.coins ?? 0;
  const bestStars = snapshot?.best_stars_by_game ?? {};

  const activeDistrictMeta = useMemo(
    () =>
      districts.find(
        (d) => d.id === selectedDistrict || d.slug === selectedDistrict
      ) ?? null,
    [districts, selectedDistrict]
  );
  const activeDistrictCfg = useMemo(
    () => DISTRICT_CONFIGS.find((d) => d.slug === selectedDistrict) ?? null,
    [selectedDistrict]
  );

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 9.2, 11.8], fov: 46, near: 0.1, far: 260 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.98 }}
      >
        <HubScene3D
          playerPosRef={playerPosRef}
          moveTargetRef={moveTargetRef}
          focusedDistrict={selectedDistrict}
          cameraMode={hubCameraMode}
          onNearbyChange={setNearby}
          onTriggerInteract={triggerInteract}
          interactables={interactables}
        />
      </Canvas>

      {/* TOP HUD: Compact Left Cluster + Right Icon/Short-Label Pills */}
      <div className="pointer-events-none fixed top-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
        {/* Top-Left Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              audioEngine.playSfx('pop');
              setScreen('title');
            }}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-sky-300" />
            <span>Judul</span>
          </button>

          <div className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-extrabold text-yellow-300">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span>{stars}</span>
          </div>

          <div className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-extrabold text-amber-300">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{coins}</span>
          </div>

          <button
            onClick={() => selectGrade(((grade % 3) + 1) as 1 | 2 | 3)}
            title="Klik untuk ganti Kelas 1 / 2 / 3"
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-extrabold text-emerald-300 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span>Kelas {grade}</span>
          </button>
        </div>

        {/* Top-Right Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            onClick={() => openModal('chronicle')}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-violet-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-violet-300" />
            <span>Kronik</span>
          </button>

          <button
            onClick={() => openModal('quests')}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-emerald-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-emerald-300" />
            <span>Quest</span>
          </button>

          <button
            onClick={() => openModal('mathmart')}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-100 px-4 py-2 text-sm font-extrabold text-amber-950 shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Store className="w-4 h-4 text-amber-950" />
            <span>MathMart</span>
          </button>

          <button
            onClick={toggleHubCamera}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-sky-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Camera className="w-4 h-4 text-sky-300" />
            <span>{hubCameraMode === 'follow' ? 'Ikuti' : 'Peta'}</span>
          </button>

          <button
            onClick={cycleTimePhase}
            className="clay-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-amber-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Clock className="w-4 h-4 text-amber-300" />
            <span>
              {preset.label} ({demoTimeMode ? 'Demo' : 'Real'})
            </span>
          </button>
        </div>
      </div>

      {/* Subtle Free-Roam Controls Hint (top-center when no drawer open) */}
      {!selectedDistrict && !nearby && (
        <div className="pointer-events-none fixed top-16 inset-x-0 z-10 flex justify-center">
          <div className="clay-pill rounded-full px-4 py-1 text-xs font-bold text-slate-200/90 flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            <span>WASD / Panah atau Klik Tanah untuk menggerakkan Si 0</span>
          </div>
        </div>
      )}

      {/* Contextual [E] Interaction Pill floating neatly above the bottom dock */}
      <AnimatePresence>
        {nearby && !selectedDistrict && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            className="fixed bottom-24 inset-x-0 z-20 flex justify-center px-4 pointer-events-none"
          >
            <button
              onClick={() => triggerInteract(nearby)}
              className="pointer-events-auto clay-pill flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-extrabold text-amber-50 hover:scale-105 active:scale-95 transition cursor-pointer border-amber-300/60"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-400 text-amber-950 font-display text-xs font-bold shadow">
                E
              </span>
              <span>{nearby.label}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Center Floating Pastel District Dock */}
      {!selectedDistrict && (
        <div className="fixed bottom-4 inset-x-0 z-20 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto clay-pill flex flex-wrap items-center justify-center gap-2 rounded-full p-2">
            {DISTRICT_CONFIGS.map((d) => (
              <button
                key={d.slug}
                onClick={() => {
                  audioEngine.playSfx('pop');
                  setSelectedDistrict(d.slug);
                }}
                className={`${d.pillBg} border-2 rounded-full px-4 py-2 font-display text-sm font-bold shadow hover:scale-105 active:scale-95 transition cursor-pointer`}
              >
                {d.shortName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* District Mini-Games Bottom Drawer */}
      <AnimatePresence>
        {selectedDistrict && activeDistrictCfg && (
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            className="fixed bottom-4 inset-x-4 z-30 mx-auto max-w-5xl clay-card rounded-3xl p-5 text-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="font-display text-2xl font-bold text-amber-950">
                  {activeDistrictCfg.fullName}
                </h3>
                <p className="text-xs font-bold text-slate-600">
                  Pilih mini-game untuk Kelas {grade} atau tantang Duel Harmoni distrik ini!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => launchDuel(activeDistrictCfg.duelId)}
                  className="flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 text-sm font-extrabold shadow cursor-pointer transition"
                >
                  <Swords className="w-4 h-4" />
                  <span>Duel Distrik</span>
                </button>
                <button
                  onClick={() => setSelectedDistrict(null)}
                  className="flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2 text-sm font-bold cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {(activeDistrictMeta?.minigames ?? []).map((mg) => {
                const earned = bestStars[mg.id] ?? 0;
                return (
                  <motion.button
                    key={mg.id}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => startMiniGame(mg.id, activeDistrictCfg.slug)}
                    className="flex flex-col justify-between rounded-2xl bg-white border-2 border-amber-200 hover:border-amber-400 p-3.5 text-left shadow-sm cursor-pointer transition"
                  >
                    <div>
                      <div className="font-display text-base font-bold text-slate-900 leading-tight">
                        {mg.name}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-600 line-clamp-2">
                        {mg.short_tagline ?? mg.description ?? 'Tantangan 5 soal seru bersama Si 0!'}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {[0, 1, 2].map((i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < earned
                                ? 'fill-yellow-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-amber-950">
                        <Play className="w-3 h-3 fill-amber-950" />
                        Main
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
