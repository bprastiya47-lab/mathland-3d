import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Coins,
  Compass,
  Home,
  Play,
  ScrollText,
  Settings,
  Star,
  Store,
  Swords,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { AtmosphereRig } from '../components/three/AtmosphereRig';
import { StylizedWater } from '../components/three/StylizedWater';
import { Si0Mascot3D } from '../components/three/Si0Mascot3D';
import { NpcCharacter3D } from '../components/three/NpcCharacters3D';
import { WorldScenery } from '../components/three/WorldScenery';
import { SurfaceDetail } from '../components/three/SurfaceDetail';
import { TouchControls } from '../components/ui/TouchControls';
import { FullscreenButton } from '../components/ui/FullscreenButton';
import { MapDebugOverlay, useIsMapDebug } from '../components/three/MapDebugOverlay';
import {
  BarnLumbung3D,
  ClayCloud,
  ClayTree,
  ClockTower3D,
  FestivalPlazaBanner3D,
  FruitCrates3D,
  GeoStones3D,
  HarmonyCrystal3D,
  IslandMound,
  LampPost3D,
  LighthouseTower3D,
  LogicStoneTower3D,
  LoreShard3D,
  MarketCart3D,
  MarketFountain3D,
  MarketPavilion3D,
  MathMartDecoration3D,
  MathMartKiosk3D,
  RicePaddy3D,
  ToySubmarine3D,
} from '../components/three/CozyProps';
import { createRoundedBoxGeometry } from '../components/three/proceduralShapes';
import { getStoneGrainBumpMap, getWoodGrainBumpMap } from '../components/three/proceduralTextures';
import {
  CENTRAL_ISLAND,
  CENTRAL_LANDMARKS,
  CRYSTAL_PEDESTALS,
  DISTRICT_CONFIGS,
  DISTRICT_HERO_BUILDINGS,
  DISTRICT_PROP_CLUSTERS,
  LORE_SHARDS,
  MAP_SCALES,
  PASAR_FOUNTAIN,
  PLAYER_SPAWN_POS,
  getBridgeSpan,
  TELUK_PIER,
  WATER_ISLANDS,
  computeWaypoints,
  isPointInsideObstacle,
  isPointOnPath,
  resolveWalkStep,
  type CircleCollider,
} from '../world/islandNav';
import { NPC_PROFILES, resolveNpcDialogue } from '../data/npcDialogues';
import { audioEngine } from '../systems/audio';
import { useGameStore } from '../store/useGameStore';
import type { DistrictSlug, NpcId } from '../types/game';

interface InteractableSpec {
  id: string;
  label: string;
  pos: [number, number, number];
  kind: 'mathmart' | 'npc' | 'lore' | 'submarine';
  npcId?: NpcId;
  loreId?: string;
  dialogueKey?: string;
  offerDuelId?: string;
  offerAct4Moral?: boolean;
  marker?: 'none' | 'new' | 'progress';
}

const NPC_IDS: NpcId[] = ['arsiparis', 'si1', 'penjaga_menara', 'si9', 'pedagang_pasar'];

const _camVec = new THREE.Vector3();
const _lookVec = new THREE.Vector3();

/** Cozy Arched Wooden Plank Footbridge with Beveled Deck, Stone Abutments, Pilings & Turned Rail Posts */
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

  // from/to sudah berada di tepi pulau, jadi seluruh panjang dipakai
  const spanLen = len;
  const plankCount = Math.max(6, Math.floor(spanLen / 0.5));
  const postIndices = [0, Math.floor(plankCount / 3), Math.floor((plankCount * 2) / 3), plankCount - 1];

  const deckGeo = useMemo(
    () => createRoundedBoxGeometry(1.94, 0.14, len, 0.18, 0.04),
    [len]
  );
  const abutmentGeo = useMemo(
    () => createRoundedBoxGeometry(2.26, 0.24, 0.62, 0.16, 0.04),
    []
  );

  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      deckGeo.dispose();
      abutmentGeo.dispose();
    };
  }, [deckGeo, abutmentGeo]);

  return (
    <group position={mid} rotation={[0, angle, 0]}>
      {/* Continuous rounded timber side stringers */}
      {[-0.92, 0.92].map((sx, idx) => (
        <mesh key={`str-${idx}`} position={[sx, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.11, len, 10]} />
          <meshStandardMaterial color="#78350F" roughness={0.84} bumpMap={woodBump} bumpScale={0.016} />
        </mesh>
      ))}
      {/* Beveled continuous plank bed for seamless walking */}
      <mesh geometry={deckGeo} position={[0, -0.02, 0]} receiveShadow>
        <meshStandardMaterial color="#92400E" roughness={0.86} bumpMap={woodBump} bumpScale={0.016} />
      </mesh>
      {/* Stone Bridgehead Abutments at Water Span Edges */}
      {[-spanLen * 0.5, spanLen * 0.5].map((az, idx) => (
        <mesh key={`ab-${idx}`} geometry={abutmentGeo} position={[0, 0.0, az]} castShadow receiveShadow>
          <meshStandardMaterial color="#CBD5E1" roughness={0.9} bumpMap={stoneBump} bumpScale={0.02} />
        </mesh>
      ))}
      {/* Individual subtly arched rounded planks along the water crossing */}
      {Array.from({ length: plankCount }).map((_, i) => {
        const u = i / Math.max(1, plankCount - 1);
        const pz = (u - 0.5) * spanLen;
        const archY = 0.08 + Math.sin(u * Math.PI) * 0.12;
        return (
          <mesh key={`pl-${i}`} position={[0, archY, pz]} rotation={[0, 0, Math.PI / 2]} receiveShadow castShadow>
            <capsuleGeometry args={[0.085, 1.84, 4, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#D97706' : '#B45309'}
              roughness={0.8}
              bumpMap={woodBump}
              bumpScale={0.015}
            />
          </mesh>
        );
      })}
      {/* Turned Cylindrical Pilings & Finial Posts along water span */}
      {postIndices.map((pi) => {
        const u = pi / Math.max(1, plankCount - 1);
        const pz = (u - 0.5) * spanLen;
        const archY = 0.08 + Math.sin(u * Math.PI) * 0.12;
        return [-0.98, 0.98].map((rx, sIdx) => (
          <group key={`post-${pi}-${sIdx}`} position={[rx, archY, pz]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.1, 1.35, 10]} />
              <meshStandardMaterial color="#78350F" roughness={0.84} bumpMap={woodBump} bumpScale={0.015} />
            </mesh>
            <mesh position={[0, 0.56, 0]} castShadow>
              <sphereGeometry args={[0.105, 12, 12]} />
              <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.74} />
            </mesh>
          </group>
        ));
      })}
      {/* Rounded Cylindrical Handrails */}
      {[-0.98, 0.98].map((rx, i) => (
        <mesh key={`rail-${i}`} position={[rx, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, spanLen, 8]} />
          <meshStandardMaterial color="#B45309" roughness={0.8} bumpMap={woodBump} bumpScale={0.014} />
        </mesh>
      ))}
    </group>
  );
}

interface HubSceneProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  waypointsRef: React.MutableRefObject<THREE.Vector3[]>;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  focusedDistrict: DistrictSlug | null;
  cameraMode: 'follow' | 'overview';
  inputBlocked: boolean;
  talkingNpcId: NpcId | null;
  onNearbyIdChange: (id: string | null) => void;
  onTriggerInteractId: (id: string) => void;
  interactables: InteractableSpec[];
}

function HubScene3D({
  playerPosRef,
  waypointsRef,
  joystickRef,
  focusedDistrict,
  cameraMode,
  inputBlocked,
  talkingNpcId,
  onNearbyIdChange,
  onTriggerInteractId,
  interactables,
}: HubSceneProps) {
  const snapshot = useGameStore((s) => s.snapshot);
  const isMapDebug = useIsMapDebug();
  const { gl } = useThree();
  const keysRef = useRef<Record<string, boolean>>({});
  const playerVisualRef = useRef<THREE.Group>(null);
  const [isMoving, setIsMoving] = useState(false);
  const movingFlagRef = useRef(false);
  const lastNearbyIdRef = useRef<string | null>(null);
  const yawRef = useRef(0);

  // Camera orbit & zoom state (drag to rotate, scroll/pinch to zoom)
  const camOrbitYawRef = useRef(0);
  const camZoomRef = useRef(1.0);
  const dragActiveRef = useRef(false);
  const dragDistRef = useRef(0);
  const lastDragXRef = useRef(0);
  const lastPinchDistRef = useRef<number | null>(null);

  // Live NPC world positions updated every frame by NpcCharacter3D
  const npcPosMapRef = useRef<Record<NpcId, THREE.Vector3>>({
    arsiparis: new THREE.Vector3(...NPC_PROFILES.arsiparis.homePos),
    si1: new THREE.Vector3(...NPC_PROFILES.si1.homePos),
    penjaga_menara: new THREE.Vector3(...NPC_PROFILES.penjaga_menara.homePos),
    si9: new THREE.Vector3(...NPC_PROFILES.si9.homePos),
    pedagang_pasar: new THREE.Vector3(...NPC_PROFILES.pedagang_pasar.homePos),
  });

  const story = snapshot?.story;
  const crystals = story?.crystals_unlocked ?? [false, false, false, false];
  const unlockedLore = story?.lore_logs_unlocked ?? [];
  const placedDecorations = snapshot?.loadout?.placed_decorations ?? [];
  const allCrystalsUnlocked = crystals.slice(0, 4).every(Boolean);
  const finaleWon = Boolean(story?.defeated_duels?.includes('absolute_null'));
  const marketFountainActive = Boolean(crystals[3] || story?.act4_moral_choice === 'repair');

  // Keyboard listeners + blur reset so Si 0 never gets stuck walking
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const clearAll = () => {
      keysRef.current = {};
      joystickRef.current.x = 0;
      joystickRef.current.y = 0;
      dragActiveRef.current = false;
      lastPinchDistRef.current = null;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clearAll);
    };
  }, [joystickRef]);

  // Clear keys immediately whenever input becomes blocked (dialogue/modal/drawer open)
  useEffect(() => {
    if (inputBlocked) {
      keysRef.current = {};
      waypointsRef.current = [];
      joystickRef.current.x = 0;
      joystickRef.current.y = 0;
      if (movingFlagRef.current) {
        movingFlagRef.current = false;
        setIsMoving(false);
      }
    }
  }, [inputBlocked, waypointsRef, joystickRef]);

  // Camera drag-rotate & wheel/pinch zoom listeners attached to canvas
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (inputBlocked) return;
      if (e.button === 0 || e.button === 2) {
        dragActiveRef.current = true;
        dragDistRef.current = 0;
        lastDragXRef.current = e.clientX;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragActiveRef.current || inputBlocked) return;
      const dx = e.clientX - lastDragXRef.current;
      lastDragXRef.current = e.clientX;
      dragDistRef.current += Math.abs(dx);
      if (Math.abs(dx) > 0.5) {
        camOrbitYawRef.current = THREE.MathUtils.clamp(
          camOrbitYawRef.current - dx * 0.0055,
          -1.25,
          1.25
        );
      }
    };
    const onPointerUp = () => {
      dragActiveRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (inputBlocked) return;
      camZoomRef.current = THREE.MathUtils.clamp(
        camZoomRef.current + e.deltaY * 0.0008,
        0.68,
        1.55
      );
    };
    const onTouchMove = (e: TouchEvent) => {
      if (inputBlocked || e.touches.length !== 2) return;
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      if (lastPinchDistRef.current !== null) {
        const diff = lastPinchDistRef.current - dist;
        camZoomRef.current = THREE.MathUtils.clamp(
          camZoomRef.current + diff * 0.003,
          0.68,
          1.55
        );
      }
      lastPinchDistRef.current = dist;
    };
    const onTouchEnd = () => {
      lastPinchDistRef.current = null;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
    };
  }, [gl, inputBlocked]);

  const mathMartPos = useMemo<[number, number, number]>(
    () => CENTRAL_LANDMARKS.find((l) => l.kind === 'mathmart')?.pos ?? [-1.55, 0.05, -4.15],
    []
  );
  const clockTowerSpec = useMemo(
    () => CENTRAL_LANDMARKS.find((l) => l.kind === 'clock_tower'),
    []
  );
  const decorationPositions = useMemo(() => {
    const spots: [number, number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + 0.35;
      const x = Number((Math.cos(ang) * 5.05).toFixed(3));
      const z = Number((Math.sin(ang) * 5.05).toFixed(3));
      if (!isPointOnPath(x, z, 0.45) && !isPointInsideObstacle(x, z, 0.55)) {
        spots.push([x, 0.05, z]);
      }
    }
    return spots;
  }, []);

  // Dynamic NPC colliders reused in useFrame without allocating extra arrays
  const npcCollidersRef = useRef<CircleCollider[]>(
    NPC_IDS.map(() => ({ x: 0, z: 0, r: 0.48 }))
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = playerPosRef.current;

    // Sync NPC dynamic colliders
    for (let i = 0; i < NPC_IDS.length; i++) {
      const np = npcPosMapRef.current[NPC_IDS[i]];
      npcCollidersRef.current[i].x = np.x;
      npcCollidersRef.current[i].z = np.z;
    }

    let movingNow = false;
    const speed = 7.4;

    if (!inputBlocked) {
      // Combine keyboard WASD/Arrows + virtual joystick input
      let ix = joystickRef.current.x;
      let iz = joystickRef.current.y;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) iz -= 1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) iz += 1;
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) ix -= 1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) ix += 1;

      const inputMag = Math.hypot(ix, iz);
      if (inputMag > 0.12) {
        waypointsRef.current = [];
        // Rotate movement vector by camera orbit yaw so W always moves forward relative to screen
        const cosY = Math.cos(camOrbitYawRef.current);
        const sinY = Math.sin(camOrbitYawRef.current);
        const nx = ix / Math.max(1, inputMag);
        const nz = iz / Math.max(1, inputMag);
        const wx = nx * cosY + nz * sinY;
        const wz = -nx * sinY + nz * cosY;
        const stepLen = speed * Math.min(1, inputMag) * dt;
        const res = resolveWalkStep(p.x, p.z, wx * stepLen, wz * stepLen, npcCollidersRef.current);
        p.x = res.x;
        p.z = res.z;
        if (res.moved) {
          yawRef.current = Math.atan2(wx, wz);
          movingNow = true;
        }
      } else if (waypointsRef.current.length > 0) {
        const t = waypointsRef.current[0];
        const dx = t.x - p.x;
        const dz = t.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.28) {
          const step = Math.min(dist, speed * dt);
          const res = resolveWalkStep(
            p.x,
            p.z,
            (dx / dist) * step,
            (dz / dist) * step,
            npcCollidersRef.current
          );
          p.x = res.x;
          p.z = res.z;
          yawRef.current = Math.atan2(dx, dz);
          movingNow = res.moved;
          if (!res.moved) {
            waypointsRef.current = [];
          }
        } else {
          waypointsRef.current.shift();
        }
      }
    } else if (talkingNpcId) {
      // Face the NPC while conversing
      const np = npcPosMapRef.current[talkingNpcId];
      const targetYaw = Math.atan2(np.x - p.x, np.z - p.z);
      const diff = Math.atan2(Math.sin(targetYaw - yawRef.current), Math.cos(targetYaw - yawRef.current));
      yawRef.current += diff * Math.min(1, dt * 7);
    }

    if (movingNow !== movingFlagRef.current) {
      movingFlagRef.current = movingNow;
      setIsMoving(movingNow);
    }

    if (playerVisualRef.current) {
      playerVisualRef.current.position.set(p.x, 0.08, p.z);
      playerVisualRef.current.rotation.y = yawRef.current;
    }

    // Nearest interactable using LIVE NPC positions
    let bestId: string | null = null;
    let bestDist = 3.5;
    for (const item of interactables) {
      const ix = item.npcId ? npcPosMapRef.current[item.npcId].x : item.pos[0];
      const iz = item.npcId ? npcPosMapRef.current[item.npcId].z : item.pos[2];
      const d = Math.hypot(p.x - ix, p.z - iz);
      if (d < bestDist) {
        bestDist = d;
        bestId = item.id;
      }
    }
    if (bestId !== lastNearbyIdRef.current) {
      lastNearbyIdRef.current = bestId;
      onNearbyIdChange(bestId);
    }

    // Camera modes: three-quarter dialogue framing above bottom box -> district focus -> overview -> follow + orbit/zoom
    if (talkingNpcId) {
      const np = npcPosMapRef.current[talkingNpcId];
      const midX = (p.x + np.x) * 0.5;
      const midZ = (p.z + np.z) * 0.5;
      const dx = np.x - p.x;
      const dz = np.z - p.z;
      const len = Math.max(0.01, Math.hypot(dx, dz));
      const dirX = dx / len;
      const dirZ = dz / len;
      const perpX = -dirZ;
      const perpZ = dirX;
      // Three-quarter angle behind/beside Si 0 looking slightly downward so both sit above DialogueOverlay
      _camVec.set(
        midX + perpX * 3.8 - dirX * 1.4,
        2.1,
        midZ + perpZ * 3.8 - dirZ * 1.4
      );
      _lookVec.set(midX, 0.08, midZ);
    } else if (focusedDistrict) {
      const cfg = DISTRICT_CONFIGS.find((d) => d.slug === focusedDistrict);
      if (cfg) {
        _camVec.set(cfg.pos[0], 9.2, cfg.pos[2] + 10.6);
        _lookVec.set(cfg.pos[0], 0.8, cfg.pos[2]);
      }
    } else if (cameraMode === 'overview') {
      const z = camZoomRef.current;
      const yaw = camOrbitYawRef.current;
      _camVec.set(Math.sin(yaw) * 28 * z, 25 * z, Math.cos(yaw) * 28 * z);
      _lookVec.set(0, 0, 0.5);
    } else {
      const z = camZoomRef.current;
      const yaw = camOrbitYawRef.current;
      const dist = 10.8 * z;
      _camVec.set(p.x + Math.sin(yaw) * dist, 8.6 * z, p.z + Math.cos(yaw) * dist);
      _lookVec.set(p.x, 0.9, p.z);
    }

    state.camera.position.lerp(_camVec, Math.min(1, dt * 4.5));
    state.camera.lookAt(_lookVec);
  });

  const handleTerrainClick = (point: THREE.Vector3) => {
    if (inputBlocked || dragDistRef.current > 6) return;
    audioEngine.unlock();
    waypointsRef.current = computeWaypoints(playerPosRef.current, point);
  };

  // Max 3 pointLights across entire Hub: 1 on Si 0 (night) + up to 2 unlocked crystal pedestals
  let crystalLightsUsed = 0;

  return (
    <>
      <AtmosphereRig />
      <StylizedWater y={-0.42} size={280} islands={WATER_ISLANDS} />
      <SurfaceDetail>
      <WorldScenery />

      {/* Central Warm Matte Plaza Island (organic non-circular coastline) */}
      <IslandMound
        position={[CENTRAL_ISLAND.x, 0, CENTRAL_ISLAND.z]}
        radius={CENTRAL_ISLAND.radius}
        height={1.2}
        topColor="#E9D8B4"
        rimColor="#FDE68A"
        seed={CENTRAL_ISLAND.seed}
        onClick={handleTerrainClick}
      />

      {/* 4 Wooden Bridges */}
      {DISTRICT_CONFIGS.map((d) => (
        <WoodenBridge key={`br-${d.slug}`} {...getBridgeSpan(d)} />
      ))}

      {/* 4 District Islands */}
      {DISTRICT_CONFIGS.map((d) => (
        <IslandMound
          key={d.slug}
          position={d.pos}
          radius={d.radius}
          height={1.15}
          topColor={d.topColor}
          rimColor={d.rimColor}
          seed={d.seed}
          onClick={handleTerrainClick}
        />
      ))}

      {/* Central Landmarks: MathMart Kiosk + Clock Tower facing center */}
      <MathMartKiosk3D
        position={mathMartPos}
        rotationY={CENTRAL_LANDMARKS[0].rotY}
        scale={CENTRAL_LANDMARKS[0].scale}
        onClick={() => {
          if (!inputBlocked) onTriggerInteractId('mathmart');
        }}
      />
      {clockTowerSpec && (
        <ClockTower3D
          position={clockTowerSpec.pos}
          rotationY={clockTowerSpec.rotY}
          scale={clockTowerSpec.scale}
        />
      )}

      {/* 4 District Hero Signature Buildings (at r=3.2 opposite bridge, facing center) */}
      {DISTRICT_HERO_BUILDINGS.map((b) => {
        if (b.kind === 'barn_lumbung') {
          return (
            <BarnLumbung3D
              key={b.id}
              position={b.pos}
              rotationY={b.rotY}
              scale={b.scale}
              restored={Boolean(crystals[0])}
            />
          );
        }
        if (b.kind === 'logic_tower') {
          return (
            <LogicStoneTower3D
              key={b.id}
              position={b.pos}
              rotationY={b.rotY}
              scale={b.scale}
              restored={Boolean(crystals[1])}
            />
          );
        }
        if (b.kind === 'lighthouse') {
          return (
            <LighthouseTower3D
              key={b.id}
              position={b.pos}
              rotationY={b.rotY}
              scale={b.scale}
              restored={Boolean(crystals[2])}
            />
          );
        }
        return (
          <MarketPavilion3D
            key={b.id}
            position={b.pos}
            rotationY={b.rotY}
            scale={b.scale}
            restored={Boolean(crystals[3])}
          />
        );
      })}

      {/* Grouped Trees & Signature District Props (3-5 per district inside r=3.6..4.6) */}
      {DISTRICT_PROP_CLUSTERS.map((p) => {
        if (p.kind === 'tree') {
          return (
            <ClayTree
              key={p.id}
              position={p.pos}
              scale={p.scale}
              foliageColor={p.foliageColor ?? '#4ADE80'}
              tilt={p.tilt ?? 0.04}
            />
          );
        }
        if (p.kind === 'lamp') {
          return <LampPost3D key={p.id} position={p.pos} />;
        }
        if (p.kind === 'rice_paddy') {
          return (
            <RicePaddy3D
              key={p.id}
              position={p.pos}
              rotationY={p.rotY}
              scale={p.scale}
              restored={Boolean(crystals[0])}
            />
          );
        }
        if (p.kind === 'geo_stones') {
          return <GeoStones3D key={p.id} position={p.pos} rotationY={p.rotY} scale={p.scale} />;
        }
        if (p.kind === 'fruit_crates') {
          return <FruitCrates3D key={p.id} position={p.pos} rotationY={p.rotY} scale={p.scale} />;
        }
        return <MarketCart3D key={p.id} position={p.pos} rotationY={p.rotY} scale={p.scale} />;
      })}

      {/* Pasar Dunia Nyata Fountain: fills & jets sparkling water upon Act 4 repair or Crystal 4 */}
      <MarketFountain3D position={PASAR_FOUNTAIN.pos} active={marketFountainActive} />

      {/* Docked Interactive Yellow Submarine right beside Teluk Geometri's Wooden Pier */}
      <ToySubmarine3D
        position={TELUK_PIER.submarinePos}
        rotationY={TELUK_PIER.submarineRotY}
        scale={1.08}
        showBubbles
        onClick={() => {
          if (!inputBlocked) onTriggerInteractId('teluk_submarine');
        }}
      />

      {/* 4 Harmony Crystal Pedestals at Central Plaza (strict pointLight budget <= 2) */}
      {CRYSTAL_PEDESTALS.map((c, idx) => {
        const unlocked = Boolean(crystals[idx]);
        const allowLight = unlocked && crystalLightsUsed < 2;
        if (allowLight) crystalLightsUsed++;
        return (
          <HarmonyCrystal3D
            key={idx}
            position={c.pos}
            color={c.color}
            unlocked={unlocked}
            allowPointLight={allowLight}
          />
        );
      })}

      {/* Central Plaza Harmonic Ring & Festival Lanterns when all 4 Crystals or Finale are restored */}
      <FestivalPlazaBanner3D allCrystals={allCrystalsUnlocked} finaleWon={finaleWon} />

      {/* Purchased 3D District Decorations placed cleanly off paths */}
      {placedDecorations.length > 0 && decorationPositions.length > 0 && (
        <group>
          {placedDecorations.map((decId, idx) => (
            <MathMartDecoration3D
              key={decId}
              itemId={decId}
              position={decorationPositions[idx % decorationPositions.length]}
            />
          ))}
        </group>
      )}
      </SurfaceDetail>

      {/* 5 Lively Distinct Interactive NPCs */}
      {NPC_IDS.map((npcId) => {
        const item = interactables.find((i) => i.npcId === npcId);
        return (
          <NpcCharacter3D
            key={npcId}
            npcId={npcId}
            marker={item?.marker ?? 'none'}
            playerPosRef={playerPosRef}
            npcPosMapRef={npcPosMapRef}
            isTalking={talkingNpcId === npcId}
            onClick={() => {
              if (!inputBlocked && item) onTriggerInteractId(item.id);
            }}
          />
        );
      })}

      {/* Collectible Lore Log Shards */}
      {LORE_SHARDS.map((shard) => (
        <LoreShard3D
          key={shard.id}
          position={shard.pos}
          collected={unlockedLore.includes(shard.id)}
          onClick={() => {
            if (!inputBlocked) onTriggerInteractId(shard.id);
          }}
        />
      ))}

      {/* Playable Free-Roaming Si 0 (consistent height ~1.0, 1 night pointLight max) */}
      <group ref={playerVisualRef} position={[PLAYER_SPAWN_POS[0], 0.08, PLAYER_SPAWN_POS[2]]}>
        <Si0Mascot3D
          scale={MAP_SCALES.si0}
          isMoving={isMoving}
          clickable={!inputBlocked}
          allowNightLight
        />
      </group>

      {/* Debug Map Overlay when ?debug=map */}
      {isMapDebug && (
        <MapDebugOverlay playerPosRef={playerPosRef} npcPosMapRef={npcPosMapRef} />
      )}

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
  const qualityMode = useGameStore((s) => s.qualityMode);
  const hubCameraMode = useGameStore((s) => s.hubCameraMode);
  const activeModal = useGameStore((s) => s.activeModal);
  const activeDialogue = useGameStore((s) => s.activeDialogue);

  const openModal = useGameStore((s) => s.openModal);
  const toggleHubCamera = useGameStore((s) => s.toggleHubCamera);
  const startMiniGame = useGameStore((s) => s.startMiniGame);
  const playDialogue = useGameStore((s) => s.playDialogue);
  const recordNpcTalk = useGameStore((s) => s.recordNpcTalk);
  const unlockLoreLog = useGameStore((s) => s.unlockLoreLog);
  const launchDuel = useGameStore((s) => s.launchDuel);
  const showToast = useGameStore((s) => s.showToast);

  const playerPosRef = useRef(new THREE.Vector3(...PLAYER_SPAWN_POS));
  const waypointsRef = useRef<THREE.Vector3[]>([]);
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [nearbyId, setNearbyId] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictSlug | null>(null);

  const story = snapshot?.story;
  const inputBlocked = Boolean(activeDialogue || activeModal || selectedDistrict);

  // Trigger Prologue on first Hub arrival
  useEffect(() => {
    if (story && !story.prologue_seen) {
      playDialogue({ key: 'prologue_intro', npcId: 'arsiparis' });
    }
  }, [story?.prologue_seen]);

  // Build fresh interactables using exact progress-based dialogue resolution & single-source positions
  const interactables = useMemo<InteractableSpec[]>(() => {
    const unlockedLore = story?.lore_logs_unlocked ?? [];
    const mathMartPos: [number, number, number] =
      CENTRAL_LANDMARKS.find((l) => l.kind === 'mathmart')?.pos ?? [-1.55, 0.05, -4.15];
    const list: InteractableSpec[] = [
      { id: 'mathmart', label: 'Buka Kios MathMart Si 0', pos: mathMartPos, kind: 'mathmart' },
      { id: 'teluk_submarine', label: 'Naik Kapal Selam Bentuk', pos: TELUK_PIER.interactPos, kind: 'submarine' },
      ...NPC_IDS.map((npcId) => {
        const res = resolveNpcDialogue(npcId, story);
        return {
          id: `npc_${npcId}`,
          label: res.label,
          pos: NPC_PROFILES[npcId].homePos,
          kind: 'npc' as const,
          npcId,
          dialogueKey: res.key,
          offerDuelId: res.offerDuelId,
          offerAct4Moral: res.offerAct4Moral,
          marker: res.marker,
        };
      }),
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
  }, [story]);

  // Always resolve live nearby item from latest interactables (never stale!)
  const nearby = useMemo(
    () => (nearbyId ? interactables.find((i) => i.id === nearbyId) ?? null : null),
    [nearbyId, interactables]
  );

  const triggerInteractId = useCallback(
    (id: string) => {
      if (inputBlocked) return;
      const item = interactables.find((i) => i.id === id);
      if (!item) return;
      audioEngine.unlock();
      if (item.kind === 'mathmart') {
        openModal('mathmart');
      } else if (item.kind === 'submarine') {
        startMiniGame('shape_submarine', 'teluk_geometri');
      } else if (item.kind === 'lore' && item.loreId) {
        if (unlockLoreLog(item.loreId)) {
          showToast('Catatan Kronik baru terbuka! Baca di Buku Kronik.');
        }
      } else if (item.kind === 'npc' && item.npcId) {
        recordNpcTalk(item.npcId);
        playDialogue({
          key: item.dialogueKey ?? 'npc_arsiparis',
          npcId: item.npcId,
          offerDuelId: item.offerDuelId,
          offerAct4Moral: item.offerAct4Moral,
          showBranches: true,
        });
      }
    },
    [inputBlocked, interactables, openModal, startMiniGame, unlockLoreLog, showToast, recordNpcTalk, playDialogue]
  );

  // [E] hotkey for nearby interactable (respects inputBlocked and always uses latest nearby!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !inputBlocked && nearby) {
        triggerInteractId(nearby.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inputBlocked, nearby, triggerInteractId]);

  const grade = (snapshot?.selected_grade ?? 1) as 1 | 2 | 3;
  const stars = snapshot?.total_stars ?? 0;
  const coins = snapshot?.coins ?? 0;
  const bestStars = snapshot?.best_stars_by_game ?? {};

  const activeDistrictMeta = useMemo(
    () =>
      districts.find((d) => d.id === selectedDistrict || d.slug === selectedDistrict) ?? null,
    [districts, selectedDistrict]
  );
  const activeDistrictCfg = useMemo(
    () => DISTRICT_CONFIGS.find((d) => d.slug === selectedDistrict) ?? null,
    [selectedDistrict]
  );

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 9.2, 11.8], fov: 46, near: 0.1, far: 260 }}
        gl={{ antialias: qualityMode === 'high', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      >
        <HubScene3D
          playerPosRef={playerPosRef}
          waypointsRef={waypointsRef}
          joystickRef={joystickRef}
          focusedDistrict={selectedDistrict}
          cameraMode={hubCameraMode}
          inputBlocked={inputBlocked}
          talkingNpcId={activeDialogue?.npcId ?? null}
          onNearbyIdChange={setNearbyId}
          onTriggerInteractId={triggerInteractId}
          interactables={interactables}
        />
      </Canvas>

      {/* TOP HUD: Compact Stars/Coins + Strictly 4 Action Buttons (Peta, Quest, Toko, Pengaturan) */}
      <div className="pointer-events-none fixed top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2">
        {/* Compact Status Readout */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-extrabold text-yellow-300">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span>{stars}</span>
          </div>
          <div className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-300">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{coins}</span>
          </div>
        </div>

        {/* 4 Core Action Buttons (48px+ touch target, zero overlap 360px-1920px) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <button
            onClick={toggleHubCamera}
            className={`clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer hover:scale-105 active:scale-95 ${
              hubCameraMode === 'overview' ? 'text-amber-300 border-amber-300/70' : 'text-sky-100'
            }`}
          >
            <Camera className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Peta</span>
          </button>

          <button
            onClick={() => openModal('quests')}
            className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-emerald-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Quest</span>
          </button>

          <button
            onClick={() => openModal('room')}
            className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-amber-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Home className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Kamar</span>
          </button>

          <button
            onClick={() => openModal('mathmart')}
            className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-100 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-amber-950 shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Store className="w-4 h-4 text-amber-950 shrink-0" />
            <span>Toko</span>
          </button>

          <button
            onClick={() => openModal('settings')}
            className="clay-pill min-h-[48px] flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-slate-100 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Settings className="w-4 h-4 text-violet-300 shrink-0" />
            <span>Pengaturan</span>
          </button>

          <FullscreenButton variant="pill" compact />
        </div>
      </div>

      {/* Subtle Free-Roam Controls Hint (top-center when no drawer/dialogue open) */}
      {!inputBlocked && !nearby && (
        <div className="pointer-events-none fixed top-[68px] inset-x-0 z-10 hidden md:flex justify-center">
          <div className="clay-pill rounded-full px-4 py-1 text-xs font-bold text-slate-200/90 flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            <span>WASD / Klik Tanah · Seret untuk putar · Scroll untuk zoom</span>
          </div>
        </div>
      )}

      {/* Touch Joystick & Interact Button (mobile/narrow screens) */}
      <TouchControls
        joystickRef={joystickRef}
        interactLabel={nearby?.label ?? null}
        onInteract={nearby ? () => triggerInteractId(nearby.id) : undefined}
        disabled={inputBlocked}
      />

      {/* Contextual [E] Interaction Pill floating neatly above the bottom dock (desktop) */}
      <AnimatePresence>
        {nearby && !inputBlocked && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            className="fixed bottom-24 inset-x-0 z-20 hidden sm:flex justify-center px-4 pointer-events-none"
          >
            <button
              onClick={() => triggerInteractId(nearby.id)}
              className="pointer-events-auto min-h-[48px] clay-pill flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-extrabold text-amber-50 hover:scale-105 active:scale-95 transition cursor-pointer border-amber-300/60"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-400 text-amber-950 font-display text-xs font-bold shadow">
                E
              </span>
              <span>{nearby.label}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Center Floating Pastel District Dock (single clean row even at 360px!) */}
      {!selectedDistrict && !activeDialogue && (
        <div className="fixed bottom-3 inset-x-0 z-20 flex justify-center px-2 sm:px-3 pointer-events-none">
          <div className="pointer-events-auto clay-pill grid grid-cols-4 sm:flex items-center gap-1 sm:gap-2 rounded-3xl sm:rounded-full p-1.5 max-w-full">
            {DISTRICT_CONFIGS.map((d) => (
              <button
                key={d.slug}
                onClick={() => {
                  audioEngine.playSfx('pop');
                  setSelectedDistrict(d.slug);
                }}
                className={`${d.pillBg} min-h-[48px] border-2 rounded-2xl sm:rounded-full px-2 sm:px-4 py-1.5 font-display text-[11px] sm:text-sm font-bold shadow hover:scale-105 active:scale-95 transition cursor-pointer leading-tight text-center`}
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
            className="fixed bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 z-30 mx-auto max-w-5xl max-h-[74vh] overflow-y-auto cozy-scroll clay-card rounded-3xl p-4 sm:p-5 text-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-950">
                  {activeDistrictCfg.fullName}
                </h3>
                <p className="text-xs font-bold text-slate-600">
                  Pilih mini-game untuk Kelas {grade} atau tantang Duel Harmoni distrik ini!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => launchDuel(activeDistrictCfg.duelId)}
                  className="min-h-[48px] flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 text-xs sm:text-sm font-extrabold shadow cursor-pointer transition"
                >
                  <Swords className="w-4 h-4" />
                  <span>Duel Distrik</span>
                </button>
                <button
                  onClick={() => setSelectedDistrict(null)}
                  className="min-h-[48px] flex items-center gap-1 rounded-full bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer transition"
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
                    className="min-h-[96px] flex flex-col justify-between rounded-2xl bg-white border-2 border-amber-200 hover:border-amber-400 p-3.5 text-left shadow-sm cursor-pointer transition"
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
