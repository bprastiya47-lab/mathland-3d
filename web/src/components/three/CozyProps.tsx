import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SafeText } from './SafeText';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { audioEngine } from '../../systems/audio';
import { useGameStore } from '../../store/useGameStore';
import { getIslandShapeRadius } from '../../world/islandNav';
import {
  createIslandLayerGeometry,
  createOrganicTrunkGeometry,
  createRoundedBoxGeometry,
  createSteppedPedestalGeometry,
  createStorybookRoofGeometry,
  createSweptFinGeometry,
} from './proceduralShapes';
import {
  getClayBumpMap,
  getFabricWeaveBumpMap,
  getStoneGrainBumpMap,
  getWoodGrainBumpMap,
} from './proceduralTextures';
import { addTerrainDetail } from './terrainDetail';

/** Sculpted Multi-Layered Clay Island with Rounded Sandy Beach & Beveled Terrace */
export function IslandMound({
  position = [0, 0, 0],
  radius = 6,
  height = 1.2,
  topColor = '#4ADE80',
  rimColor = '#FDE68A',
  seed = 1.1,
  onClick,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  topColor?: string;
  rimColor?: string;
  seed?: number;
  onClick?: (point: THREE.Vector3) => void;
}) {
  const sandGeo = useMemo(
    () => createIslandLayerGeometry(radius, height * 0.85, seed, getIslandShapeRadius, 'beach'),
    [radius, height, seed]
  );
  const topGeo = useMemo(
    () => createIslandLayerGeometry(radius * 0.98, height * 0.44, seed, getIslandShapeRadius, 'top'),
    [radius, height, seed]
  );

  // Subtle decorative coastal pebbles tucked along the sandy bank
  const shorePebbles = useMemo(() => {
    const items: { x: number; z: number; s: number; ry: number; col: string }[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = seed * 1.7 + i * ((Math.PI * 2) / 6) + 0.35;
      const r = getIslandShapeRadius(ang, radius * 1.03, seed);
      items.push({
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r,
        s: 0.22 + (i % 3) * 0.08,
        ry: ang,
        col: i % 2 === 0 ? '#CBD5E1' : '#94A3B8',
      });
    }
    return items;
  }, [radius, seed]);

  const clayBump = useMemo(() => getClayBumpMap(), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      sandGeo.dispose();
      topGeo.dispose();
    };
  }, [sandGeo, topGeo]);

  return (
    <group position={position}>
      {/* Submerged Reef Base Collar */}
      <mesh geometry={sandGeo} position={[0, -height * 0.16, 0]} receiveShadow>
        <meshStandardMaterial color={rimColor} roughness={0.92} bumpMap={clayBump} bumpScale={0.028} onBeforeCompile={addTerrainDetail} />
      </mesh>
      {/* Top Sculpted Clay Cap with Rounded Shoulder */}
      <mesh
        geometry={topGeo}
        position={[0, 0, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          if (onClick) {
            e.stopPropagation();
            onClick(e.point);
          }
        }}
      >
        <meshStandardMaterial color={topColor} roughness={0.88} bumpMap={clayBump} bumpScale={0.032} onBeforeCompile={addTerrainDetail} />
      </mesh>
      {/* Soft Rounded Coastal Pebbles */}
      {shorePebbles.map((pb, idx) => (
        <mesh
          key={idx}
          position={[pb.x, -height * 0.22, pb.z]}
          rotation={[0, pb.ry, 0]}
          scale={[pb.s * 1.35, pb.s * 0.72, pb.s]}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={pb.col} roughness={0.92} bumpMap={stoneBump} bumpScale={0.024} />
        </mesh>
      ))}
    </group>
  );
}

/** Layered Multi-Tier Wooden-Toy Clay Tree with Root Flare & Branches */
export function ClayTree({
  position = [0, 0, 0],
  scale = 1,
  foliageColor = '#4ADE80',
  tilt = 0.04,
}: {
  position?: [number, number, number];
  scale?: number;
  foliageColor?: string;
  tilt?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const bounce = useRef(0);
  const timerRef = useRef<number | null>(null);
  const [puff, setPuff] = useState(false);

  const trunkGeo = useMemo(() => createOrganicTrunkGeometry(1.18, 0.24, 0.11), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const clayBump = useMemo(() => getClayBumpMap(), []);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [trunkGeo]);

  const crown = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!ref.current) return;
    if (crown.current) {
      const t = state.clock.elapsedTime + position[0] + position[2];
      crown.current.rotation.z = Math.sin(t * 1.3) * 0.045;
      crown.current.rotation.x = Math.sin(t * 0.9) * 0.028;
    }
    if (bounce.current > 0) {
      bounce.current = Math.max(0, bounce.current - Math.min(delta, 0.05) * 4.2);
      const s = 1 + Math.sin(bounce.current * Math.PI) * 0.22;
      ref.current.scale.set(scale / Math.sqrt(s), scale * s, scale / Math.sqrt(s));
    }
  });

  return (
    <group
      ref={ref}
      position={position}
      scale={scale}
      rotation={[0, 0, tilt]}
      onClick={(e) => {
        e.stopPropagation();
        bounce.current = 1;
        setPuff(true);
        audioEngine.playSfx('pop');
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setPuff(false);
          timerRef.current = null;
        }, 600);
      }}
    >
      {/* Flared Organic Tapered Trunk + Forked Branches */}
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#7C2D12" roughness={0.9} bumpMap={woodBump} bumpScale={0.025} />
      </mesh>
      <mesh position={[0.18, 0.96, 0.08]} rotation={[0.15, 0, -0.58]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 0.48, 8]} />
        <meshStandardMaterial color="#92400E" roughness={0.88} bumpMap={woodBump} bumpScale={0.02} />
      </mesh>
      <mesh position={[-0.16, 1.02, -0.06]} rotation={[-0.12, 0, 0.54]} castShadow>
        <cylinderGeometry args={[0.05, 0.075, 0.44, 8]} />
        <meshStandardMaterial color="#92400E" roughness={0.88} bumpMap={woodBump} bumpScale={0.02} />
      </mesh>
      {/* Tajuk: gugusan daun bergoyang ditiup angin + buah + akar */}
      <group ref={crown} position={[0, 1.15, 0]}>
        <TreeCrown color={foliageColor} seed={position[0] * 7 + position[2] * 3} />
      </group>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.22, 0.05, Math.cos(a) * 0.22]} rotation={[Math.cos(a) * 1.25, 0, -Math.sin(a) * 1.25]} castShadow>
          <coneGeometry args={[0.09, 0.34, 7]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.9} />
        </mesh>
      ))}
      {puff && <Sparkles count={12} scale={2.2} position={[0, 1.6, 0]} size={3} color="#FEF08A" />}
    </group>
  );
}

const LEAF_GEO = new THREE.IcosahedronGeometry(1, 1);
const LEAF_MAT = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
const FRUIT_MAT = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 });

/** Ratusan helai dalam satu draw call */
function TreeCrown({ color, seed }: { color: string; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 150;
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const rnd = (i: number) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const k = 0.72 + rnd(i) * 0.28;
      o.position.set(Math.cos(a) * r * 0.8 * k, 0.45 + y * 0.66 * k, Math.sin(a) * r * 0.8 * k);
      o.rotation.set(rnd(i + 1) * 3, rnd(i + 2) * 3, rnd(i + 3) * 3);
      o.scale.setScalar(0.15 + rnd(i + 4) * 0.09);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      // bagian atas lebih terang seperti kena matahari
      mesh.setColorAt(i, c.set(color).offsetHSL((rnd(i + 5) - 0.5) * 0.05, 0.05, y * 0.09 - 0.07 + (rnd(i + 6) - 0.5) * 0.08));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [color, seed]);
  return (
    <>
      <instancedMesh ref={ref} args={[LEAF_GEO, LEAF_MAT, N]} castShadow receiveShadow />
      {[[0.72, 0.3, 0.35], [-0.6, 0.15, 0.55], [0.15, 0.62, 0.78], [-0.75, 0.6, -0.2]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} scale={0.085} geometry={LEAF_GEO} material={FRUIT_MAT} castShadow />
      ))}
    </>
  );
}

/** Bandul, bendera, dan burung yang mengitari puncak menara */
function TowerLife() {
  const pendulum = useRef<THREE.Group>(null);
  const flag = useRef<THREE.Mesh>(null);
  const birds = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (pendulum.current) pendulum.current.rotation.z = Math.sin(t * Math.PI) * 0.35;
    if (flag.current) { flag.current.rotation.y = Math.sin(t * 5) * 0.35; flag.current.scale.x = 1 + Math.sin(t * 9) * 0.08; }
    if (birds.current) {
      birds.current.rotation.y = t * 0.55;
      birds.current.children.forEach((b, i) => {
        b.position.y = 5.5 + Math.sin(t * 1.7 + i * 2) * 0.3;
        b.children[0].rotation.z = Math.sin(t * 11 + i) * 0.7;
        b.children[1].rotation.z = -Math.sin(t * 11 + i) * 0.7;
      });
    }
  });
  return (
    <>
      <group ref={pendulum} position={[0, 2.0, 0.9]}>
        <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.02, 0.02, 0.5, 6]} /><meshStandardMaterial color="#92400E" /></mesh>
        <mesh position={[0, -0.54, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.05, 20]} /><meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.3} /></mesh>
      </group>
      <group position={[0, 5.8, 0]}>
        <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.02, 0.02, 0.55, 6]} /><meshStandardMaterial color="#475569" /></mesh>
        <mesh ref={flag} position={[0, 0.4, 0]}>
          <shapeGeometry args={[new THREE.Shape([new THREE.Vector2(0, 0.14), new THREE.Vector2(0.55, 0), new THREE.Vector2(0, -0.14)])]} />
          <meshStandardMaterial color="#F43F5E" side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={birds}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[Math.cos(i * 2.1) * 2.1, 5.5, Math.sin(i * 2.1) * 2.1]} rotation={[0, -i * 2.1, 0]}>
            {[1, -1].map((s) => (
              <group key={s}><mesh position={[s * 0.16, 0, 0]}><boxGeometry args={[0.3, 0.025, 0.12]} /><meshStandardMaterial color="#FFFFFF" /></mesh></group>
            ))}
            <mesh scale={[0.07, 0.07, 0.16]} geometry={LEAF_GEO}><meshStandardMaterial color="#F8FAFC" /></mesh>
          </group>
        ))}
      </group>
      {/* jendela hangat dan kotak bunga di sisi menara */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.85, 2.4, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <mesh><circleGeometry args={[0.26, 24]} /><meshStandardMaterial color="#FDE68A" emissive="#FBBF24" emissiveIntensity={0.6} /></mesh>
          <mesh><torusGeometry args={[0.27, 0.05, 8, 24]} /><meshStandardMaterial color="#92400E" /></mesh>
          <mesh position={[0, -0.38, 0.08]}><boxGeometry args={[0.62, 0.14, 0.18]} /><meshStandardMaterial color="#B45309" /></mesh>
          {[-0.2, 0, 0.2].map((x, i) => (
            <mesh key={x} position={[x, -0.28, 0.1]} scale={0.085} geometry={LEAF_GEO}><meshStandardMaterial color={['#F472B6', '#FACC15', '#A78BFA'][i]} flatShading /></mesh>
          ))}
        </group>
      ))}
    </>
  );
}

/** Soft Multi-Sphere Drifting Clay Cloud */
export function ClayCloud({
  position = [0, 8, 0],
  scale = 1,
  driftSpeed = 0.22,
}: {
  position?: [number, number, number];
  scale?: number;
  driftSpeed?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const pop = useRef(0);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.position.x = position[0] + Math.sin(state.clock.elapsedTime * driftSpeed) * 2.8;
    ref.current.position.y = position[1] + Math.cos(state.clock.elapsedTime * 0.6) * 0.2;
    if (pop.current > 0) {
      pop.current = Math.max(0, pop.current - Math.min(delta, 0.05) * 4);
      const s = scale * (1 + Math.sin(pop.current * Math.PI) * 0.24);
      ref.current.scale.setScalar(s);
    }
  });

  return (
    <group
      ref={ref}
      position={position}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        pop.current = 1;
        audioEngine.playSfx('pop');
      }}
    >
      <mesh>
        <sphereGeometry args={[0.95, 14, 12]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.92} />
      </mesh>
      <mesh position={[-0.75, -0.12, 0.1]}>
        <sphereGeometry args={[0.68, 12, 10]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.92} />
      </mesh>
      <mesh position={[0.78, -0.14, -0.08]}>
        <sphereGeometry args={[0.72, 12, 10]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.92} />
      </mesh>
    </group>
  );
}

/** Real-Time Storybook Clock Tower with Beveled Timber Framing & Bell Roof */
export function ClockTower3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const hourRef = useRef<THREE.Group>(null);
  const minRef = useRef<THREE.Group>(null);

  const shaftGeo = useMemo(() => createRoundedBoxGeometry(1.66, 3.05, 1.66, 0.24, 0.08), []);
  const corniceGeo = useMemo(() => createRoundedBoxGeometry(1.94, 0.22, 1.94, 0.28, 0.06), []);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(1.42, 1.52, 20), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      shaftGeo.dispose();
      corniceGeo.dispose();
      roofGeo.dispose();
    };
  }, [shaftGeo, corniceGeo, roofGeo]);

  useFrame(() => {
    const now = new Date();
    const m = now.getMinutes() + now.getSeconds() / 60;
    const h = (now.getHours() % 12) + m / 60;
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hourRef.current) hourRef.current.rotation.z = -(h / 12) * Math.PI * 2;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Octagonal Stone Plinth Base + Upper Collar */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.28, 1.44, 0.6, 8]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} bumpMap={stoneBump} bumpScale={0.024} />
      </mesh>
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.15, 1.24, 0.16, 8]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.88} bumpMap={stoneBump} bumpScale={0.024} />
      </mesh>

      {/* Beveled Cream Stucco Shaft + Rounded Timber Corner Pillars */}
      <mesh geometry={shaftGeo} position={[0, 2.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#FEF3C7" roughness={0.82} bumpMap={stoneBump} bumpScale={0.014} />
      </mesh>
      {[
        [-0.74, -0.74],
        [0.74, -0.74],
        [-0.74, 0.74],
        [0.74, 0.74],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 2.2, cz]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 2.95, 10]} />
          <meshStandardMaterial color="#B45309" roughness={0.82} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
      ))}

      {/* Corbelled Cornice Band */}
      <mesh geometry={corniceGeo} position={[0, 3.74, 0]} castShadow>
        <meshStandardMaterial color="#D97706" roughness={0.78} bumpMap={woodBump} bumpScale={0.016} />
      </mesh>

      {/* Arched Wooden Doorway + Brass Doorknob */}
      <group position={[0, 0.74, 0.84]}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
          <meshStandardMaterial color="#92400E" roughness={0.84} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
        <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
          <meshStandardMaterial color="#92400E" roughness={0.84} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.32, 0.36, 12]} />
          <meshStandardMaterial color="#78350F" roughness={0.86} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
        <mesh position={[0.16, 0.28, 0.06]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.75} />
        </mesh>
      </group>

      {/* Bell-Curved Storybook Spire Roof + Golden Finial Orb */}
      <mesh geometry={roofGeo} position={[0, 3.84, 0]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.74} />
      </mesh>
      <mesh position={[0, 5.42, 0]} castShadow>
        <sphereGeometry args={[0.16, 14, 12]} />
        <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.75} />
      </mesh>
      <mesh position={[0, 5.66, 0]}>
        <coneGeometry args={[0.05, 0.34, 8]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.26} metalness={0.72} />
      </mesh>

      {/* Glowing Cream Clock Dial with Brass Bezel & Studs */}
      <group position={[0, 2.75, 0.86]}>
        <mesh>
          <torusGeometry args={[0.68, 0.08, 12, 28]} />
          <meshStandardMaterial color="#B45309" roughness={0.28} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.64, 0.64, 0.08, 28]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive="#FDE68A"
            emissiveIntensity={isNight ? 1.4 : 0.12}
            roughness={0.5}
          />
        </mesh>
        {/* Angka 1-12 agar bisa dipakai belajar jam */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) / 12) * Math.PI * 2;
          return (
            <SafeText key={i} position={[Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0.045]} fontSize={0.13} color="#1E293B" anchorX="center" anchorY="middle">
              {String(i + 1)}
            </SafeText>
          );
        })}
        {/* Center Rivet */}
        <mesh position={[0, 0, 0.1]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* Hour Hand */}
        <group ref={hourRef} position={[0, 0, 0.06]}>
          <mesh position={[0, 0.17, 0]}>
            <capsuleGeometry args={[0.035, 0.28, 6, 8]} />
            <meshStandardMaterial color="#EA580C" roughness={0.5} />
          </mesh>
        </group>
        {/* Minute Hand */}
        <group ref={minRef} position={[0, 0, 0.09]}>
          <mesh position={[0, 0.24, 0]}>
            <capsuleGeometry args={[0.025, 0.42, 6, 8]} />
            <meshStandardMaterial color="#0284C7" roughness={0.5} />
          </mesh>
        </group>
      </group>
      <TowerLife />
      <LampPost3D position={[1.38, 0, 1.15]} />
    </group>
  );
}

/** Detail hidup untuk gedung: asap cerobong, bendera kecil, semak bunga, lentera */
function HouseLife({ smoke, bunting, flowers }: { smoke?: [number, number, number]; bunting?: [number, number, number]; flowers: [number, number] }) {
  const puffs = useRef<THREE.Group>(null);
  const flags = useRef<THREE.Group>(null);
  const lamps = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    puffs.current?.children.forEach((m, i) => {
      const k = (t * 0.28 + i / 5) % 1;
      m.position.set(Math.sin(k * 5 + i) * 0.18 + k * 0.35, k * 1.5, 0);
      m.scale.setScalar(0.07 + Math.sin(k * Math.PI) * 0.16);
    });
    flags.current?.children.forEach((m, i) => { m.rotation.x = Math.sin(t * 3.5 + i * 0.9) * 0.4; });
    lamps.current?.children.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.8 + i * 2) * 0.14; });
  });
  const [fx, fz] = flowers;
  return (
    <group>
      {smoke && (
        <group position={smoke}>
          <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.13, 0.16, 0.5, 10]} /><meshStandardMaterial color="#9CA3AF" roughness={0.9} /></mesh>
          <group ref={puffs}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} geometry={LEAF_GEO}><meshStandardMaterial color="#F8FAFC" transparent opacity={0.65} depthWrite={false} /></mesh>
            ))}
          </group>
        </group>
      )}
      {bunting && (
        <group position={[0, bunting[1], bunting[2]]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, bunting[0], 5]} /><meshStandardMaterial color="#78350F" /></mesh>
          <group ref={flags}>
            {Array.from({ length: 9 }, (_, i) => (
              <group key={i} position={[(i / 8 - 0.5) * bunting[0] * 0.95, 0, 0]}>
                <mesh position={[0, -0.1, 0]} rotation={[Math.PI, Math.PI / 4, 0]} scale={[1, 1, 0.2]}>
                  <coneGeometry args={[0.1, 0.2, 4]} />
                  <meshStandardMaterial color={['#F43F5E', '#FACC15', '#38BDF8', '#4ADE80'][i % 4]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      )}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * fx, 0.16, fz]}>
          {[[0, 0, 0, 0.2], [0.17, -0.04, 0.03, 0.14], [-0.16, -0.05, -0.02, 0.13]].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} scale={r} geometry={LEAF_GEO}><meshStandardMaterial color="#22C55E" flatShading /></mesh>
          ))}
          {[[0.02, 0.18, 0.08], [0.18, 0.08, 0.1], [-0.15, 0.06, 0.1], [-0.04, 0.12, -0.14]].map((q, i) => (
            <mesh key={i} position={q as [number, number, number]} scale={0.055} geometry={LEAF_GEO}>
              <meshStandardMaterial color={['#F472B6', '#FDE047', '#FFFFFF', '#C084FC'][i]} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={lamps}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * fx * 0.72, 1.25, fz - 0.06]}>
            <mesh position={[0, -0.09, 0]}><cylinderGeometry args={[0.008, 0.008, 0.18, 4]} /><meshStandardMaterial color="#334155" /></mesh>
            <mesh position={[0, -0.24, 0]} scale={[0.09, 0.12, 0.09]} geometry={LEAF_GEO}>
              <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}


/** Cozy Rounded-Corner MathMart Boutique Kiosk with Scalloped Awning */
export function MathMartKiosk3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  onClick,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  onClick?: () => void;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const deckGeo = useMemo(() => createRoundedBoxGeometry(3.45, 0.26, 2.75, 0.32, 0.06), []);
  const bodyGeo = useMemo(() => createRoundedBoxGeometry(2.78, 1.88, 1.98, 0.24, 0.06), []);
  const windowGeo = useMemo(() => createRoundedBoxGeometry(1.92, 0.88, 0.14, 0.16, 0.03), []);
  const counterGeo = useMemo(() => createRoundedBoxGeometry(2.26, 0.18, 0.46, 0.14, 0.04), []);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(2.08, 1.12, 20), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const fabricBump = useMemo(() => getFabricWeaveBumpMap(), []);

  useEffect(() => {
    return () => {
      deckGeo.dispose();
      bodyGeo.dispose();
      windowGeo.dispose();
      counterGeo.dispose();
      roofGeo.dispose();
    };
  }, [deckGeo, bodyGeo, windowGeo, counterGeo, roofGeo]);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={() => {
        if (onClick) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Rounded Wooden Veranda Deck */}
      <mesh geometry={deckGeo} position={[0, 0.13, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#B45309" roughness={0.85} bumpMap={woodBump} bumpScale={0.022} />
      </mesh>
      {/* Beveled Main Kiosk Body */}
      <mesh geometry={bodyGeo} position={[0, 1.18, -0.15]} castShadow receiveShadow>
        <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
      </mesh>
      {/* Timber Corner Posts */}
      {[-1.34, 1.34].map((px) =>
        [-1.06, 0.78].map((pz, idx) => (
          <mesh key={`${px}-${idx}`} position={[px, 1.18, pz]} castShadow>
            <cylinderGeometry args={[0.09, 0.1, 1.85, 10]} />
            <meshStandardMaterial color="#92400E" roughness={0.82} bumpMap={woodBump} bumpScale={0.018} />
          </mesh>
        ))
      )}
      {/* Rounded Warm Glowing Shop Window */}
      <mesh geometry={windowGeo} position={[0, 1.32, 0.84]}>
        <meshPhysicalMaterial
          color="#FDE68A"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 1.55 : 0.25}
          roughness={0.2}
          clearcoat={0.9}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {/* Rounded Wooden Counter Shelf + Candy Display Jars */}
      <mesh geometry={counterGeo} position={[0, 0.82, 1.04]} castShadow>
        <meshStandardMaterial color="#D97706" roughness={0.8} bumpMap={woodBump} bumpScale={0.018} />
      </mesh>
      {[-0.65, 0.65].map((jx, idx) => (
        <mesh key={idx} position={[jx, 1.02, 1.08]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 0.24, 12]} />
          <meshPhysicalMaterial
            color={idx === 0 ? '#F472B6' : '#38BDF8'}
            roughness={0.18}
            clearcoat={1.0}
            clearcoatRoughness={0.06}
          />
        </mesh>
      ))}
      {/* Scalloped Curved Pastel Awning */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((ax, idx) => (
        <group key={idx} position={[ax, 1.98, 1.02]} rotation={[0.32, 0, 0]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.21, 0.56, 6, 12]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#F472B6' : '#FFFBEB'}
              roughness={0.76}
              bumpMap={fabricBump}
              bumpScale={0.014}
            />
          </mesh>
          <mesh position={[0, -0.08, 0.42]} castShadow>
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#F472B6' : '#FFFBEB'}
              roughness={0.76}
              bumpMap={fabricBump}
              bumpScale={0.014}
            />
          </mesh>
        </group>
      ))}
      {/* Storybook Bell-Curved Cottage Roof + Finial + Mini Chimney */}
      <mesh geometry={roofGeo} position={[0, 2.08, -0.15]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.74} />
      </mesh>
      <mesh position={[0, 3.24, -0.15]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.75} />
      </mesh>
      <mesh position={[0.85, 2.85, -0.55]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.55, 10]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.86} />
      </mesh>
      {/* Stepping Stones */}
      {[1.65, 2.25].map((sz, i) => (
        <mesh key={i} position={[i === 0 ? -0.25 : 0.2, 0.04, sz]} receiveShadow>
          <cylinderGeometry args={[0.34, 0.38, 0.08, 14]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
        </mesh>
      ))}
      <LampPost3D position={[-1.95, 0, 1.1]} />
      <HouseLife smoke={[0.85, 3.35, -0.55]} bunting={[2.8, 2.1, 2]} flowers={[1.6, 1.3]} />
    </group>
  );
}

/** Tapered Wooden Windmill with Dome Cap, Doorway & Curved Framed Sails */
export function Windmill3D({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const bladesRef = useRef<THREE.Group>(null);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(0.98, 1.12, 18), []);
  const sailGeo = useMemo(() => createRoundedBoxGeometry(0.42, 1.32, 0.045, 0.08, 0.015), []);

  useEffect(() => {
    return () => {
      roofGeo.dispose();
      sailGeo.dispose();
    };
  }, [roofGeo, sailGeo]);

  useFrame((_, delta) => {
    if (bladesRef.current) bladesRef.current.rotation.z -= Math.min(delta, 0.05) * 1.15;
  });

  return (
    <group position={position} scale={scale}>
      {/* Stone Collar Base */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.14, 1.26, 0.5, 16]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 1.12, 3.2, 18]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.84} />
      </mesh>
      {/* Arched Doorway */}
      <mesh position={[0, 0.58, 1.02]} castShadow>
        <capsuleGeometry args={[0.24, 0.34, 6, 12]} />
        <meshStandardMaterial color="#92400E" roughness={0.84} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, 3.42, 0]} castShadow>
        <meshStandardMaterial color="#A78BFA" roughness={0.74} />
      </mesh>
      <mesh position={[0, 4.58, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.4} />
      </mesh>
      <group ref={bladesRef} position={[0, 3.15, 0.88]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.24, 14]} />
          <meshStandardMaterial color="#B45309" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#FACC15" roughness={0.4} metalness={0.35} />
        </mesh>
        {[0, 1, 2, 3].map((idx) => (
          <group key={idx} rotation={[0, 0, (idx * Math.PI) / 2]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.055, 2.0, 8]} />
              <meshStandardMaterial color="#92400E" roughness={0.82} />
            </mesh>
            <mesh geometry={sailGeo} position={[0.25, 1.25, 0.02]} rotation={[0, 0.18, 0]} castShadow>
              <meshStandardMaterial color="#FEF3C7" roughness={0.76} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Desa Angka Signature Barn / Lumbung (height ~2.75, faces +Z) */
export function BarnLumbung3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  restored = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  restored?: boolean;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const plinthGeo = useMemo(() => createRoundedBoxGeometry(2.05, 0.28, 1.75, 0.22, 0.05), []);
  const bodyGeo = useMemo(() => createRoundedBoxGeometry(1.85, 1.45, 1.5, 0.2, 0.05), []);
  const eaveGeo = useMemo(() => createRoundedBoxGeometry(2.02, 0.12, 1.64, 0.18, 0.03), []);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(1.42, 1.05, 18), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      plinthGeo.dispose();
      bodyGeo.dispose();
      eaveGeo.dispose();
      roofGeo.dispose();
    };
  }, [plinthGeo, bodyGeo, eaveGeo, roofGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={plinthGeo} position={[0, 0.14, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.92} bumpMap={stoneBump} bumpScale={0.022} />
      </mesh>
      <mesh geometry={bodyGeo} position={[0, 0.98, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#DC2626" roughness={0.82} bumpMap={woodBump} bumpScale={0.016} />
      </mesh>
      {/* Timber Corner Framing Posts & Eaves Band */}
      {[-0.86, 0.86].map((cx) =>
        [-0.68, 0.68].map((cz, i) => (
          <mesh key={`${cx}-${i}`} position={[cx, 0.98, cz]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 1.42, 8]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.82} bumpMap={woodBump} bumpScale={0.015} />
          </mesh>
        ))
      )}
      <mesh geometry={eaveGeo} position={[0, 1.66, 0]} castShadow>
        <meshStandardMaterial color="#92400E" roughness={0.82} bumpMap={woodBump} bumpScale={0.018} />
      </mesh>
      {/* Arched Barn Door with White Cross Braces */}
      <mesh position={[0, 0.72, 0.76]} castShadow>
        <capsuleGeometry args={[0.3, 0.45, 6, 12]} />
        <meshStandardMaterial color="#92400E" roughness={0.84} bumpMap={woodBump} bumpScale={0.018} />
      </mesh>
      {[-0.4, 0.4].map((tilt, i) => (
        <mesh key={i} position={[0, 0.68, 0.83]} rotation={[0, 0, tilt]}>
          <cylinderGeometry args={[0.025, 0.025, 0.54, 6]} />
          <meshStandardMaterial color="#FFFBEB" roughness={0.82} />
        </mesh>
      ))}
      {/* Glowing Loft Window + Porched Milk Barrel */}
      <mesh position={[0, 1.38, 0.76]}>
        <cylinderGeometry args={[0.16, 0.16, 0.08, 14]} />
        <meshStandardMaterial
          color="#FEF08A"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 1.5 : 0.22}
        />
      </mesh>
      <mesh position={[0.68, 0.46, 0.72]} castShadow>
        <cylinderGeometry args={[0.15, 0.17, 0.36, 12]} />
        <meshStandardMaterial color="#D97706" roughness={0.82} bumpMap={woodBump} bumpScale={0.016} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, 1.7, 0]} castShadow>
        <meshStandardMaterial color="#B45309" roughness={0.78} bumpMap={woodBump} bumpScale={0.016} />
      </mesh>
      <mesh position={[0, 2.78, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.76} />
      </mesh>
      {/* Restored Desa Angka: Emerald & Gold Festive Bunting + Glowing Lantern */}
      {restored && (
        <group>
          {[-0.68, -0.34, 0, 0.34, 0.68].map((bx, i) => (
            <mesh key={`bt-${i}`} position={[bx, 1.56, 0.84]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.09, 0.16, 4]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#4ADE80' : '#FACC15'}
                emissive={i % 2 === 0 ? '#22C55E' : '#F59E0B'}
                emissiveIntensity={0.35}
                roughness={0.62}
              />
            </mesh>
          ))}
          <mesh position={[-0.72, 0.72, 0.76]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={1.65} />
          </mesh>
        </group>
      )}
      <HouseLife smoke={[0.6, 2.6, -0.3]} bunting={restored ? undefined : [2, 1.62, 0.95]} flowers={[0.92, 0.98]} />
    </group>
  );
}

/** Desa Angka Signature Prop: Compact 3-Plot Sculpted Rice Paddy Terrace + Bamboo Spout */
export function RicePaddy3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  restored = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  restored?: boolean;
}) {
  const paddyGeo = useMemo(() => createRoundedBoxGeometry(0.4, 0.12, 1.08, 0.14, 0.03), []);

  useEffect(() => {
    return () => {
      paddyGeo.dispose();
    };
  }, [paddyGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {[-0.42, 0, 0.42].map((ox, i) => (
        <group key={i} position={[ox, 0.05 + i * 0.04, 0]}>
          <mesh geometry={paddyGeo} receiveShadow>
            <meshStandardMaterial
              color={restored ? (i % 2 === 0 ? '#4ADE80' : '#FACC15') : (i % 2 === 0 ? '#84CC16' : '#A3E635')}
              roughness={0.84}
            />
          </mesh>
          {restored &&
            [-0.32, 0, 0.32].map((oz, j) => (
              <mesh key={`stalk-${j}`} position={[0, 0.14, oz]} castShadow>
                <capsuleGeometry args={[0.035, 0.14, 4, 8]} />
                <meshStandardMaterial color="#FDE047" roughness={0.72} />
              </mesh>
            ))}
        </group>
      ))}
      <mesh position={[0.46, 0.28, -0.44]} rotation={[0, 0, -0.35]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 0.56, 10]} />
        <meshStandardMaterial color="#65A30D" roughness={0.82} />
      </mesh>
    </group>
  );
}

/** Menara Logika Signature Tiered Stone Tower (height ~4.55, faces +Z) */
export function LogicStoneTower3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  restored = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  restored?: boolean;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const runesRef = useRef<THREE.Group>(null);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(0.98, 1.15, 20), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      roofGeo.dispose();
    };
  }, [roofGeo]);

  useFrame((_, delta) => {
    if (restored && runesRef.current) {
      runesRef.current.rotation.y += Math.min(delta, 0.05) * 0.9;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Tier 1: Wide Stone Base + Masonry Collar */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 1.06, 1.0, 18]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.94} bumpMap={stoneBump} bumpScale={0.028} />
      </mesh>
      <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.06, 10, 24]} />
        <meshStandardMaterial color="#64748B" roughness={0.92} bumpMap={stoneBump} bumpScale={0.024} />
      </mesh>
      {/* Tier 2: Mid Cream-Stone Shaft */}
      <mesh position={[0, 1.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.74, 0.88, 1.48, 18]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.88} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      {/* Tier 3: Upper Observation Gallery + Parapet Merlons */}
      <mesh position={[0, 2.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.82, 0.72, 0.86, 18]} />
        <meshStandardMaterial color="#DDD6FE" roughness={0.84} bumpMap={stoneBump} bumpScale={0.018} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.79, 3.3, Math.sin(a) * 0.79]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.2, 8]} />
            <meshStandardMaterial color="#C4B5FD" roughness={0.84} bumpMap={stoneBump} bumpScale={0.018} />
          </mesh>
        );
      })}
      {/* Arched Door + Step + Glowing Upper Window */}
      <mesh position={[0, 0.1, 0.98]} receiveShadow>
        <cylinderGeometry args={[0.38, 0.44, 0.16, 12]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      <mesh position={[0, 0.44, 0.96]} castShadow>
        <capsuleGeometry args={[0.24, 0.34, 6, 12]} />
        <meshStandardMaterial color="#78350F" roughness={0.84} />
      </mesh>
      <mesh position={[0, 1.85, 0.78]}>
        <capsuleGeometry args={[0.16, 0.28, 6, 10]} />
        <meshStandardMaterial
          color="#FEF08A"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 1.8 : 0.28}
        />
      </mesh>
      {/* Bell-curved Violet Spire Roof + Dual Brass Armillary Rings */}
      <mesh geometry={roofGeo} position={[0, 3.26, 0]} castShadow>
        <meshStandardMaterial color="#7C3AED" roughness={0.74} />
      </mesh>
      <mesh position={[0, 4.46, 0]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
      </mesh>
      <mesh position={[0, 3.05, 0]} rotation={[0.4, 0, 0.2]}>
        <torusGeometry args={[0.96, 0.045, 8, 28]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.78} />
      </mesh>
      <mesh position={[0, 3.05, 0]} rotation={[-0.35, 0.4, -0.25]}>
        <torusGeometry args={[0.91, 0.032, 8, 26]} />
        <meshStandardMaterial color="#FDE047" roughness={0.22} metalness={0.78} />
      </mesh>
      {/* Restored Menara Logika: Orbiting Violet Harmonic Crystal Runes */}
      {restored && (
        <group ref={runesRef} position={[0, 3.05, 0]}>
          {[0, 1, 2].map((ri) => {
            const a = (ri / 3) * Math.PI * 2;
            return (
              <mesh key={`rune-${ri}`} position={[Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15]}>
                <octahedronGeometry args={[0.12, 0]} />
                <meshPhysicalMaterial
                  color="#C4B5FD"
                  emissive="#A78BFA"
                  emissiveIntensity={1.65}
                  roughness={0.14}
                  clearcoat={1.0}
                />
              </mesh>
            );
          })}
        </group>
      )}
      <HouseLife bunting={[1.6, 1.25, 1.02]} flowers={[0.85, 0.95]} />
    </group>
  );
}

/** Teluk Geometri Signature Coastal Lighthouse (height ~4.5, faces +Z) */
export function LighthouseTower3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  restored = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  restored?: boolean;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const beaconRef = useRef<THREE.Group>(null);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(0.84, 0.92, 18), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      roofGeo.dispose();
    };
  }, [roofGeo]);

  useFrame((_, delta) => {
    if (beaconRef.current) beaconRef.current.rotation.y += Math.min(delta, 0.05) * (restored ? 1.8 : 1.1);
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 1.04, 0.7, 18]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.94} bumpMap={stoneBump} bumpScale={0.028} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.84, 2.35, 20]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.82} bumpMap={stoneBump} bumpScale={0.015} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.72, 0.78, 0.62, 20]} />
        <meshStandardMaterial color="#EF4444" roughness={0.76} bumpMap={stoneBump} bumpScale={0.014} />
      </mesh>
      {/* Doorway + Stone Porch Step */}
      <mesh position={[0, 0.1, 0.92]} receiveShadow>
        <cylinderGeometry args={[0.36, 0.42, 0.14, 12]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      <mesh position={[0, 0.56, 0.86]} castShadow>
        <capsuleGeometry args={[0.2, 0.28, 6, 10]} />
        <meshStandardMaterial color="#0284C7" roughness={0.78} />
      </mesh>
      {/* Gallery Deck + Safety Railing + Glowing Beacon */}
      <mesh position={[0, 3.04, 0]} castShadow>
        <cylinderGeometry args={[0.74, 0.64, 0.18, 18]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh position={[0, 3.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.025, 8, 22]} />
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.68} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.66, 3.2, Math.sin(a) * 0.66]}>
            <cylinderGeometry args={[0.022, 0.022, 0.26, 6]} />
            <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.55} />
          </mesh>
        );
      })}
      <group ref={beaconRef} position={[0, 3.36, 0]}>
        <mesh>
          <cylinderGeometry args={[0.42, 0.42, 0.48, 16]} />
          <meshPhysicalMaterial
            color="#FEF9C3"
            emissive="#FDE047"
            emissiveIntensity={restored ? (isNight ? 2.8 : 1.4) : (isNight ? 2.2 : 0.75)}
            roughness={0.14}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
          />
        </mesh>
        {restored && (
          <mesh position={[0, 0, 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.92, 3.2, 16, 1, true]} />
            <meshBasicMaterial
              color="#FEF08A"
              transparent
              opacity={isNight ? 0.22 : 0.12}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>
      <mesh geometry={roofGeo} position={[0, 3.58, 0]} castShadow>
        <meshStandardMaterial color="#DC2626" roughness={0.72} />
      </mesh>
      <mesh position={[0, 4.52, 0]}>
        <sphereGeometry args={[0.11, 10, 10]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
      </mesh>
      <HouseLife bunting={[1.5, 1.2, 1.0]} flowers={[0.85, 0.95]} />
    </group>
  );
}

/** Teluk Geometri Prop: Sculpted Geometric Stone Monoliths (Sphere, Cone, Cube, Cylinder) */
export function GeoStones3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const plinthGeo = useMemo(() => createRoundedBoxGeometry(1.36, 0.22, 1.12, 0.2, 0.04), []);
  const cubeGeo = useMemo(() => createRoundedBoxGeometry(0.44, 0.44, 0.44, 0.08, 0.025), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      plinthGeo.dispose();
      cubeGeo.dispose();
    };
  }, [plinthGeo, cubeGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={plinthGeo} position={[0, 0.11, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.94} bumpMap={stoneBump} bumpScale={0.026} />
      </mesh>
      <mesh geometry={cubeGeo} position={[-0.36, 0.42, 0.15]} castShadow>
        <meshStandardMaterial color="#38BDF8" roughness={0.76} bumpMap={stoneBump} bumpScale={0.018} />
      </mesh>
      <mesh position={[0.32, 0.52, 0.12]} castShadow>
        <coneGeometry args={[0.26, 0.62, 18]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.76} bumpMap={stoneBump} bumpScale={0.018} />
      </mesh>
      <mesh position={[0.02, 0.48, -0.26]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.56, 16]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.92} bumpMap={stoneBump} bumpScale={0.024} />
      </mesh>
      <mesh position={[-0.02, 0.88, -0.26]} castShadow>
        <sphereGeometry args={[0.2, 14, 12]} />
        <meshStandardMaterial color="#FDE68A" roughness={0.74} bumpMap={stoneBump} bumpScale={0.016} />
      </mesh>
    </group>
  );
}

/** Pasar Dunia Nyata Signature Fabric-Canopied Market Pavilion (height ~2.75, faces +Z) */
export function MarketPavilion3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  restored = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  restored?: boolean;
}) {
  const deckGeo = useMemo(() => createRoundedBoxGeometry(2.15, 0.22, 1.55, 0.22, 0.05), []);
  const counterGeo = useMemo(() => createRoundedBoxGeometry(1.78, 0.72, 0.82, 0.16, 0.04), []);
  const signGeo = useMemo(() => createRoundedBoxGeometry(1.22, 0.24, 0.08, 0.06, 0.02), []);
  const roofGeo = useMemo(() => createStorybookRoofGeometry(1.48, 0.82, 18), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const fabricBump = useMemo(() => getFabricWeaveBumpMap(), []);

  useEffect(() => {
    return () => {
      deckGeo.dispose();
      counterGeo.dispose();
      signGeo.dispose();
      roofGeo.dispose();
    };
  }, [deckGeo, counterGeo, signGeo, roofGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={deckGeo} position={[0, 0.11, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#B45309" roughness={0.86} bumpMap={woodBump} bumpScale={0.022} />
      </mesh>
      <mesh geometry={counterGeo} position={[0, 0.56, 0.12]} castShadow receiveShadow>
        <meshStandardMaterial color="#FDBA74" roughness={0.8} bumpMap={woodBump} bumpScale={0.018} />
      </mesh>
      {/* Woven Produce Baskets on Counter */}
      {[-0.48, 0.48].map((bx, i) => (
        <group key={i} position={[bx, 0.98, 0.22]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.15, 0.18, 12]} />
            <meshStandardMaterial color="#92400E" roughness={0.86} bumpMap={woodBump} bumpScale={0.018} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshStandardMaterial color={i === 0 ? '#4ADE80' : '#FACC15'} roughness={0.72} />
          </mesh>
        </group>
      ))}
      {/* 4 Timber Canopy Posts */}
      {[-0.86, 0.86].map((px) =>
        [-0.56, 0.56].map((pz, idx) => (
          <mesh key={`${px}-${idx}`} position={[px, 1.08, pz]} castShadow>
            <cylinderGeometry args={[0.065, 0.08, 1.9, 10]} />
            <meshStandardMaterial color="#78350F" roughness={0.84} bumpMap={woodBump} bumpScale={0.018} />
          </mesh>
        ))
      )}
      {/* Wooden Signboard */}
      <mesh geometry={signGeo} position={[0, 1.72, 0.6]} castShadow>
        <meshStandardMaterial color="#FEF3C7" roughness={0.8} bumpMap={woodBump} bumpScale={0.015} />
      </mesh>
      {/* Scalloped Striped Fabric Awning */}
      {[-0.72, -0.36, 0, 0.36, 0.72].map((ax, idx) => (
        <mesh key={idx} position={[ax, 1.95, 0.18]} rotation={[0.25, 0, 0]} castShadow>
          <capsuleGeometry args={[0.17, 0.92, 6, 10]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#F43F5E' : '#FFFBEB'}
            roughness={0.78}
            bumpMap={fabricBump}
            bumpScale={0.015}
          />
        </mesh>
      ))}
      <mesh geometry={roofGeo} position={[0, 1.96, -0.05]} castShadow>
        <meshStandardMaterial color="#FB7185" roughness={0.78} bumpMap={fabricBump} bumpScale={0.015} />
      </mesh>
      <mesh position={[0, 2.8, -0.05]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.76} />
      </mesh>
      {/* Restored Pasar Dunia Nyata: Glowing Warm Festival Paper Lanterns under Awning */}
      {restored &&
        [-0.64, 0, 0.64].map((lx, i) => (
          <mesh key={`ml-${i}`} position={[lx, 1.62, 0.68]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial
              color={i === 1 ? '#FEF08A' : '#FDA4AF'}
              emissive={i === 1 ? '#FACC15' : '#FB7185'}
              emissiveIntensity={1.5}
              roughness={0.35}
            />
          </mesh>
        ))}
      <HouseLife bunting={[2.2, 1.55, 1.1]} flowers={[1.05, 0.95]} />
    </group>
  );
}

/** Pasar Dunia Nyata Prop: Wooden Fruit Crates & Baskets */
export function FruitCrates3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const crateGeo = useMemo(() => createRoundedBoxGeometry(0.56, 0.42, 0.52, 0.1, 0.03), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      crateGeo.dispose();
    };
  }, [crateGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={crateGeo} position={[-0.28, 0.21, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#B45309" roughness={0.85} bumpMap={woodBump} bumpScale={0.02} />
      </mesh>
      <mesh geometry={crateGeo} position={[0.3, 0.21, 0.14]} rotation={[0, 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#D97706" roughness={0.84} bumpMap={woodBump} bumpScale={0.02} />
      </mesh>
      {/* Colorful round fruits */}
      {[
        { pos: [-0.34, 0.46, -0.04] as [number, number, number], col: '#EF4444' },
        { pos: [-0.2, 0.46, 0.06] as [number, number, number], col: '#FACC15' },
        { pos: [0.24, 0.47, 0.12] as [number, number, number], col: '#4ADE80' },
        { pos: [0.38, 0.47, 0.18] as [number, number, number], col: '#FB923C' },
      ].map((f, i) => (
        <mesh key={i} position={f.pos} castShadow>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color={f.col} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** Pasar Dunia Nyata Prop: Two-Wheeled Wooden Merchant Cart */
export function MarketCart3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const bedGeo = useMemo(() => createRoundedBoxGeometry(0.84, 0.34, 1.12, 0.14, 0.04), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      bedGeo.dispose();
    };
  }, [bedGeo]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={bedGeo} position={[0, 0.38, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#D97706" roughness={0.82} bumpMap={woodBump} bumpScale={0.02} />
      </mesh>
      {/* 2 Large Wooden Wheels */}
      {[-0.46, 0.46].map((wx, i) => (
        <mesh key={i} position={[wx, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
          <meshStandardMaterial color="#78350F" roughness={0.86} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
      ))}
      {/* Pull Handles */}
      {[-0.28, 0.28].map((hx, i) => (
        <mesh key={i} position={[hx, 0.32, 0.72]} rotation={[Math.PI * 0.46, 0, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
          <meshStandardMaterial color="#92400E" roughness={0.85} bumpMap={woodBump} bumpScale={0.016} />
        </mesh>
      ))}
      {/* Display Melon & Pumpkins inside cart */}
      <mesh position={[0, 0.62, -0.1]} castShadow>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#22C55E" roughness={0.75} />
      </mesh>
      <mesh position={[0.14, 0.6, 0.2]} castShadow>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color="#F97316" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** Cozy Wooden Street Lamp Post (emissive + bloom only, no extra pointLight to stay within <= 3 budget!) */
export function LampPost3D({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 1.9, 10]} />
        <meshStandardMaterial color="#475569" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <sphereGeometry args={[0.19, 12, 12]} />
        <meshStandardMaterial
          color="#FEF9C3"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 2.2 : 0.15}
          roughness={0.3}
        />
      </mesh>
      {/* Decorative cap */}
      <mesh position={[0, 2.18, 0]}>
        <coneGeometry args={[0.24, 0.14, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.78} />
      </mesh>
    </group>
  );
}

/** Distinct 3D MathMart Purchased Decorations (unique rounded model per catalog item ID!) */
export function MathMartDecoration3D({
  itemId,
  position,
}: {
  itemId: string;
  position: [number, number, number];
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const isGolden = useGameStore((s) => s.timePhase === 'golden_hour');
  const spinRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const lanternBodyGeo = useMemo(() => createRoundedBoxGeometry(0.42, 0.52, 0.42, 0.16, 0.04), []);
  const lanternRoofGeo = useMemo(() => createStorybookRoofGeometry(0.36, 0.28, 12), []);
  const bannerGeo = useMemo(() => createRoundedBoxGeometry(0.9, 0.54, 0.07, 0.12, 0.02), []);
  const bladeGeo = useMemo(() => createSweptFinGeometry(0.24, 0.36, 0.035), []);
  const archBeamGeo = useMemo(() => createRoundedBoxGeometry(3.1, 0.28, 0.34, 0.12, 0.05), []);

  useEffect(() => {
    return () => {
      lanternBodyGeo.dispose();
      lanternRoofGeo.dispose();
      bannerGeo.dispose();
      bladeGeo.dispose();
      archBeamGeo.dispose();
    };
  }, [lanternBodyGeo, lanternRoofGeo, bannerGeo, bladeGeo, archBeamGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (spinRef.current) spinRef.current.rotation.z -= dt * 2.2;
    if (beaconRef.current) beaconRef.current.rotation.y += dt * 1.4;
  });

  if (itemId === 'dec_desa_lanterns') {
    return (
      <group position={position}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.09, 1.8, 10]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.84} />
        </mesh>
        <mesh geometry={lanternBodyGeo} position={[0, 1.85, 0]} castShadow>
          <meshStandardMaterial
            color="#FED7AA"
            emissive="#FB923C"
            emissiveIntensity={isNight || isGolden ? 2.1 : 0.35}
            roughness={0.45}
          />
        </mesh>
        <mesh geometry={lanternRoofGeo} position={[0, 2.08, 0]}>
          <meshStandardMaterial color="#B45309" roughness={0.82} />
        </mesh>
      </group>
    );
  }

  if (itemId === 'dec_menara_banners') {
    return (
      <group position={position}>
        <mesh position={[0, 1.25, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.07, 2.5, 10]} />
          <meshStandardMaterial color="#92400E" roughness={0.84} />
        </mesh>
        <mesh position={[0, 2.54, 0]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh geometry={bannerGeo} position={[0.46, 2.05, 0]} castShadow>
          <meshStandardMaterial color="#A78BFA" roughness={0.8} />
        </mesh>
        <mesh position={[0.46, 2.05, 0.045]}>
          <capsuleGeometry args={[0.05, 0.62, 6, 8]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.75} />
        </mesh>
      </group>
    );
  }

  if (itemId === 'dec_teluk_lighthouse') {
    return (
      <group position={position}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.46, 1.8, 16]} />
          <meshStandardMaterial color="#FFFBEB" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.38, 0.42, 0.42, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.76} />
        </mesh>
        <mesh ref={beaconRef} position={[0, 1.98, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.34, 12]} />
          <meshStandardMaterial
            color="#FEF9C3"
            emissive="#FDE047"
            emissiveIntensity={isNight ? 2.4 : 0.7}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 2.32, 0]} castShadow>
          <coneGeometry args={[0.34, 0.38, 14]} />
          <meshStandardMaterial color="#DC2626" roughness={0.72} />
        </mesh>
      </group>
    );
  }

  if (itemId === 'dec_pasar_pinwheels') {
    return (
      <group position={position}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.07, 1.9, 10]} />
          <meshStandardMaterial color="#92400E" roughness={0.85} />
        </mesh>
        <group ref={spinRef} position={[0, 1.85, 0.14]}>
          <mesh>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#FEF08A" roughness={0.4} />
          </mesh>
          {['#FB7185', '#FACC15', '#38BDF8', '#4ADE80'].map((c, idx) => (
            <group key={idx} rotation={[0, 0, (idx * Math.PI) / 2]}>
              <mesh geometry={bladeGeo} position={[0.08, 0.06, 0]}>
                <meshStandardMaterial color={c} roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }

  if (itemId === 'dec_island_fireworks_arch') {
    return (
      <group position={position}>
        <mesh position={[-1.15, 1.35, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 2.7, 12]} />
          <meshStandardMaterial color="#DC2626" roughness={0.74} />
        </mesh>
        <mesh position={[1.15, 1.35, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 2.7, 12]} />
          <meshStandardMaterial color="#DC2626" roughness={0.74} />
        </mesh>
        <mesh geometry={archBeamGeo} position={[0, 2.72, 0]} castShadow>
          <meshStandardMaterial color="#F59E0B" roughness={0.62} />
        </mesh>
        {[-1.15, 1.15].map((px, i) => (
          <mesh key={i} position={[px, 2.94, 0]}>
            <sphereGeometry args={[0.18, 12, 10]} />
            <meshStandardMaterial color="#FACC15" roughness={0.4} metalness={0.3} />
          </mesh>
        ))}
        {[-0.7, 0, 0.7].map((lx, i) => (
          <mesh key={i} position={[lx, 2.38, 0]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#FACC15"
              emissiveIntensity={isNight || isGolden ? 2.2 : 0.4}
            />
          </mesh>
        ))}
      </group>
    );
  }

  // Fallback tidy flower planter for unknown item IDs
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.3, 0.44, 10]} />
        <meshStandardMaterial color="#B45309" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <sphereGeometry args={[0.34, 10, 10]} />
        <meshStandardMaterial color="#F472B6" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Harmony Crystal Stepped Stone Pedestal (emissive bloom; pointLight only enabled when passed within budget!) */
export function HarmonyCrystal3D({
  position,
  color,
  unlocked,
  allowPointLight = false,
}: {
  position: [number, number, number];
  color: string;
  unlocked: boolean;
  allowPointLight?: boolean;
}) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const plinthGeo = useMemo(() => createSteppedPedestalGeometry(0.48, 0.34, 0.7), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      plinthGeo.dispose();
    };
  }, [plinthGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * (unlocked ? 1.3 : 0.3);
      crystalRef.current.position.y =
        1.25 + Math.sin(state.clock.elapsedTime * 2.5 + position[0]) * (unlocked ? 0.14 : 0.04);
    }
    if (auraRef.current && unlocked) {
      auraRef.current.rotation.z += dt * 1.1;
    }
  });

  return (
    <group position={position}>
      <mesh geometry={plinthGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#E2E8F0" roughness={0.88} bumpMap={stoneBump} bumpScale={0.022} />
      </mesh>
      <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.37, 0.032, 8, 22]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.76} />
      </mesh>
      <mesh ref={crystalRef} position={[0, 1.25, 0]} castShadow>
        <octahedronGeometry args={[0.36, 0]} />
        <meshPhysicalMaterial
          color={unlocked ? color : '#64748B'}
          emissive={unlocked ? color : '#000000'}
          emissiveIntensity={unlocked ? 1.9 : 0}
          roughness={unlocked ? 0.14 : 0.86}
          metalness={unlocked ? 0.12 : 0.02}
          clearcoat={unlocked ? 1.0 : 0.1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {unlocked && (
        <>
          <mesh ref={auraRef} position={[0, 1.25, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[0.48, 0.02, 8, 24]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} roughness={0.25} />
          </mesh>
          <Sparkles count={8} scale={1.1} position={[0, 1.3, 0]} size={2.2} speed={0.5} color={color} />
        </>
      )}
      {unlocked && allowPointLight && (
        <pointLight position={[0, 1.3, 0]} color={color} intensity={2.2} distance={6.5} decay={1.6} />
      )}
    </group>
  );
}

/** Spinning Collectible Lore Log Shard mounted on a carved stepped mini stone pedestal */
export function LoreShard3D({
  position,
  collected,
  onClick,
}: {
  position: [number, number, number];
  collected: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const plinthGeo = useMemo(() => createSteppedPedestalGeometry(0.34, 0.24, 0.3), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      plinthGeo.dispose();
    };
  }, [plinthGeo]);

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 1.8;
      ref.current.position.y = 0.72 + Math.sin(state.clock.elapsedTime * 3.0) * 0.12;
    }
  });
  if (collected) return null;
  return (
    <group
      position={position}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh geometry={plinthGeo} receiveShadow castShadow>
        <meshStandardMaterial color="#E2E8F0" roughness={0.88} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      <mesh ref={ref} position={[0, 0.72, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshPhysicalMaterial
          color="#C084FC"
          emissive="#A855F7"
          emissiveIntensity={1.9}
          roughness={0.14}
          metalness={0.1}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </mesh>
    </group>
  );
}

/** Animated Rounded Wooden Toy Pattern Train circling the Title Island on a grounded railway track */
export function PatternTrain3D({ radius = 5.05 }: { radius?: number }) {
  const pivotRef = useRef<THREE.Group>(null);
  const bounceRef = useRef(0);
  const steamRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const wheelRefs = useRef<THREE.Mesh[]>([]);
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const cabGeo = useMemo(() => createRoundedBoxGeometry(0.66, 0.44, 0.88, 0.14, 0.04), []);
  const chassisGeo = useMemo(() => createRoundedBoxGeometry(0.7, 0.12, 0.96, 0.12, 0.03), []);
  const sleeperGeo = useMemo(() => createRoundedBoxGeometry(0.78, 0.045, 0.14, 0.03, 0.012), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  const sleeperCount = 38;
  const sleepers = useMemo(() => {
    return Array.from({ length: sleeperCount }, (_, i) => {
      const ang = (i / sleeperCount) * Math.PI * 2;
      return {
        x: Math.cos(ang) * radius,
        z: Math.sin(ang) * radius,
        rotY: -ang,
      };
    });
  }, [radius]);

  useEffect(() => {
    return () => {
      cabGeo.dispose();
      chassisGeo.dispose();
      sleeperGeo.dispose();
    };
  }, [cabGeo, chassisGeo, sleeperGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    // Decreasing rotation.y moves cars at (R cos a, R sin a) forward in the +Z nose direction
    if (pivotRef.current) {
      pivotRef.current.rotation.y -= dt * 0.34;
      if (bounceRef.current > 0) {
        bounceRef.current = Math.max(0, bounceRef.current - dt * 3.5);
        pivotRef.current.position.y = Math.sin(bounceRef.current * Math.PI) * 0.18;
      } else {
        pivotRef.current.position.y = 0;
      }
    }
    for (const w of wheelRefs.current) {
      if (w) w.rotation.x += dt * 7.5;
    }
    steamRefs.forEach((sRef, idx) => {
      const m = sRef.current;
      if (!m) return;
      const cyc = (t * 0.9 + idx * 0.33) % 1.0;
      m.position.set(0, 0.62 + cyc * 0.68, 0.28 - cyc * 0.52);
      const s = 0.06 + Math.sin(cyc * Math.PI) * 0.09;
      m.scale.setScalar(s);
    });
  });

  const cars = [
    { angle: 0, color: '#FB923C' },
    { angle: -0.24, color: '#38BDF8' },
    { angle: -0.48, color: '#A78BFA' },
    { angle: -0.72, color: '#4ADE80' },
  ];

  let wheelIdx = 0;

  return (
    <group>
      {/* Grounded Circular Ballast Bed, Wooden Sleepers & Dual Steel Rails */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[radius - 0.44, radius + 0.44, 64]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.94} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      {sleepers.map((sl, i) => (
        <mesh
          key={`sl-${i}`}
          geometry={sleeperGeo}
          position={[sl.x, 0.032, sl.z]}
          rotation={[0, sl.rotY, 0]}
          receiveShadow
        >
          <meshStandardMaterial color="#78350F" roughness={0.86} bumpMap={woodBump} bumpScale={0.018} />
        </mesh>
      ))}
      {[radius - 0.25, radius + 0.25].map((railR, ri) => (
        <mesh key={`rail-${ri}`} position={[0, 0.064, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <torusGeometry args={[railR, 0.026, 8, 72]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.76} />
        </mesh>
      ))}

      {/* Moving Toy Train */}
      <group
        ref={pivotRef}
        onClick={(e) => {
          e.stopPropagation();
          bounceRef.current = 1;
          audioEngine.playSfx('chime');
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {cars.map((car, i) => (
          <group
            key={i}
            position={[Math.cos(car.angle) * radius, 0.37, Math.sin(car.angle) * radius]}
            rotation={[0, -car.angle, 0]}
          >
            {/* Wooden Chassis Frame */}
            <mesh geometry={chassisGeo} position={[0, -0.09, 0]} castShadow>
              <meshStandardMaterial color="#7C2D12" roughness={0.82} bumpMap={woodBump} bumpScale={0.015} />
            </mesh>

            {/* Brass Coupler Link trailing to previous car */}
            {i > 0 && (
              <mesh position={[0, -0.09, 0.56]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.32, 8]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.28} metalness={0.72} />
              </mesh>
            )}

            {i === 0 ? (
              // Rounded Toy Locomotive facing +Z
              <group>
                {/* Front Brass Cowcatcher Bumper */}
                <mesh position={[0, -0.08, 0.52]} rotation={[0.45, 0, 0]} castShadow>
                  <coneGeometry args={[0.26, 0.24, 4]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.26} metalness={0.74} />
                </mesh>
                {/* Boiler Cylinder + Brass Trim Ring */}
                <mesh position={[0, 0.1, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.24, 0.42, 8, 16]} />
                  <meshStandardMaterial color={car.color} roughness={0.68} bumpMap={woodBump} bumpScale={0.014} />
                </mesh>
                <mesh position={[0, 0.1, 0.22]} rotation={[0, 0, 0]}>
                  <torusGeometry args={[0.245, 0.024, 8, 20]} />
                  <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.76} />
                </mesh>
                {/* Locomotive Cab + Cream Roof */}
                <mesh geometry={cabGeo} position={[0, 0.18, -0.24]} scale={[0.96, 1.15, 0.52]} castShadow>
                  <meshStandardMaterial color="#EA580C" roughness={0.72} bumpMap={woodBump} bumpScale={0.014} />
                </mesh>
                <mesh position={[0, 0.46, -0.24]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <capsuleGeometry args={[0.08, 0.58, 6, 12]} />
                  <meshStandardMaterial color="#FFFBEB" roughness={0.72} />
                </mesh>
                {/* Flared Smokestack + Brass Collar */}
                <mesh position={[0, 0.42, 0.28]} castShadow>
                  <cylinderGeometry args={[0.125, 0.08, 0.3, 14]} />
                  <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.57, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.125, 0.022, 8, 16]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.76} />
                </mesh>
                {/* Rising Animated Steam Puffs */}
                {steamRefs.map((sRef, si) => (
                  <mesh key={si} ref={sRef} position={[0, 0.7, 0.28]}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshStandardMaterial color="#FFFFFF" roughness={0.88} transparent opacity={0.85} />
                  </mesh>
                ))}
                {/* Warm Glowing Front Headlight */}
                <mesh position={[0, 0.12, 0.49]}>
                  <sphereGeometry args={[0.1, 12, 10]} />
                  <meshStandardMaterial
                    color="#FEF9C3"
                    emissive="#FDE047"
                    emissiveIntensity={isNight ? 2.2 : 0.45}
                  />
                </mesh>
              </group>
            ) : (
              // Rounded Toy Passenger Carriage
              <group>
                <mesh geometry={cabGeo} position={[0, 0.12, 0]} castShadow>
                  <meshStandardMaterial color={car.color} roughness={0.7} bumpMap={woodBump} bumpScale={0.014} />
                </mesh>
                <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.28, 0.28, 0.8, 14, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#FFFBEB" roughness={0.74} />
                </mesh>
                {[-0.22, 0.22].map((wz, wi) => (
                  <mesh key={wi} position={[0, 0.18, wz]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.1, 0.1, 0.69, 12]} />
                    <meshStandardMaterial
                      color="#FEF9C3"
                      emissive="#FDE047"
                      emissiveIntensity={isNight ? 1.8 : 0.25}
                    />
                  </mesh>
                ))}
              </group>
            )}

            {/* 4 Spinning Wooden/Brass Wheels grounded on the rails */}
            {[-0.25, 0.25].map((wx, wi) =>
              [-0.28, 0.28].map((wz, wj) => {
                const idx = wheelIdx++;
                return (
                  <group key={`${wi}-${wj}`} position={[wx, -0.18, wz]}>
                    <mesh
                      ref={(el) => {
                        if (el) wheelRefs.current[idx] = el;
                      }}
                      rotation={[0, 0, Math.PI / 2]}
                      castShadow
                    >
                      <cylinderGeometry args={[0.13, 0.13, 0.08, 14]} />
                      <meshStandardMaterial color="#78350F" roughness={0.78} bumpMap={woodBump} bumpScale={0.015} />
                    </mesh>
                    <mesh position={[wx > 0 ? 0.042 : -0.042, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.05, 0.05, 0.02, 10]} />
                      <meshStandardMaterial color="#F59E0B" roughness={0.26} metalness={0.76} />
                    </mesh>
                  </group>
                );
              })
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Detailed Wooden-Toy Yellow Submarine used across Beranda, Teluk Geometri Pier, and Shape Submarine Mini-Game.
 * Faces +X in local coordinates.
 */
export function ToySubmarine3D({
  position = [7.6, -0.05, 3.8],
  rotationY = -0.8,
  scale = 1,
  cruisePatrol = false,
  showSi0Pilot = false,
  showBubbles = true,
  diveSurge = false,
  tiltYaw = 0,
  onClick,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  cruisePatrol?: boolean;
  showSi0Pilot?: boolean;
  showBubbles?: boolean;
  diveSurge?: boolean;
  tiltYaw?: number;
  onClick?: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const propRef = useRef<THREE.Group>(null);
  const periRef = useRef<THREE.Group>(null);
  const bubbleRefs = [
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
  ];
  const bounceRef = useRef(0);
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const finGeo = useMemo(() => createSweptFinGeometry(0.32, 0.36, 0.055), []);
  const divePlaneGeo = useMemo(() => createSweptFinGeometry(0.34, 0.3, 0.05), []);

  useEffect(() => {
    return () => {
      finGeo.dispose();
      divePlaneGeo.dispose();
    };
  }, [finGeo, divePlaneGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (bounceRef.current > 0) {
      bounceRef.current = Math.max(0, bounceRef.current - dt * 3.4);
    }
    const bounceLift = Math.sin(bounceRef.current * Math.PI) * 0.38;

    if (rootRef.current) {
      if (cruisePatrol) {
        const patrolX = Math.sin(t * 0.45) * 1.45;
        const patrolZ = Math.cos(t * 0.35) * 0.75;
        rootRef.current.position.set(
          position[0] + patrolX,
          position[1] + Math.sin(t * 2.2) * 0.14 + bounceLift,
          position[2] + patrolZ
        );
        rootRef.current.rotation.y = rotationY + Math.cos(t * 0.45) * 0.28 + tiltYaw;
      } else {
        const surgeOffset = diveSurge ? Math.sin(t * 9) * 0.12 : 0;
        rootRef.current.position.set(
          position[0],
          position[1] + Math.sin(t * 2.2) * 0.11 + bounceLift + surgeOffset,
          position[2]
        );
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          rotationY + tiltYaw,
          dt * 6
        );
      }
      rootRef.current.rotation.z = Math.sin(t * 1.6) * 0.06 + (diveSurge ? 0.08 : 0);
      rootRef.current.rotation.x = Math.cos(t * 1.4) * 0.04;
    }

    if (propRef.current) {
      propRef.current.rotation.x += dt * (diveSurge ? 16 : 9);
    }
    if (periRef.current) {
      periRef.current.rotation.y = Math.sin(t * 0.9) * 0.45;
    }
    if (showBubbles) {
      bubbleRefs.forEach((bRef, idx) => {
        const m = bRef.current;
        if (!m) return;
        const cycle = (t * 0.75 + idx * 0.27) % 1.0;
        m.position.set(
          -1.25 - cycle * 0.9,
          -0.05 + cycle * 0.75 + Math.sin(t * 5 + idx) * 0.08,
          (idx % 2 === 0 ? 1 : -1) * (0.12 + cycle * 0.18)
        );
        const s = Math.max(0.01, (1 - cycle) * (0.09 + (idx % 2) * 0.04));
        m.scale.setScalar(s);
      });
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        bounceRef.current = 1;
        if (onClick) onClick();
        else audioEngine.playSfx('boing');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Main Hull (Golden Yellow Capsule) */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <capsuleGeometry args={[0.46, 1.32, 12, 22]} />
        <meshStandardMaterial color="#FACC15" roughness={0.56} />
      </mesh>

      {/* Painted Orange Bow Nose Cap + Brass Collar */}
      <mesh position={[0.92, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <sphereGeometry args={[0.38, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#FB923C" roughness={0.54} />
      </mesh>
      <mesh position={[0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.475, 0.475, 0.1, 22]} />
        <meshStandardMaterial color="#D97706" roughness={0.5} />
      </mesh>

      {/* Front Glass Dome Canopy */}
      <mesh position={[0.36, 0.34, 0]}>
        <sphereGeometry args={[0.32, 18, 14]} />
        <meshPhysicalMaterial
          color="#BAE6FD"
          roughness={0.1}
          metalness={0.05}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
          ior={1.45}
          transparent
          opacity={showSi0Pilot ? 0.56 : 0.84}
        />
      </mesh>

      {/* Mini Si 0 Pilot peeking inside the Canopy when diving */}
      {showSi0Pilot && (
        <group position={[0.36, 0.32, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.14, 0.055, 10, 18]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.68} />
          </mesh>
          <mesh position={[-0.045, 0.03, 0.055]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0.045, 0.03, 0.055]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      )}

      {/* Conning Tower & Rotating Periscope */}
      <mesh position={[-0.18, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.29, 0.4, 18]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.62} />
      </mesh>
      <group ref={periRef} position={[-0.18, 0.68, 0]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.055, 0.34, 12]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[0.1, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.2, 12]} />
          <meshStandardMaterial color="#EF4444" roughness={0.58} />
        </mesh>
        <mesh position={[0.2, 0.28, 0]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#38BDF8"
            emissiveIntensity={isNight ? 1.8 : 0.7}
          />
        </mesh>
      </group>

      {/* 3 Glowing Portholes per side */}
      {[-0.38, 0, 0.38].map((px, i) =>
        [-0.44, 0.44].map((pz, sideIdx) => (
          <group key={`${i}-${sideIdx}`} position={[px, 0.04, pz]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 0.05, 14]} />
              <meshStandardMaterial color="#B45309" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, pz > 0 ? 0.025 : -0.025]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.02, 12]} />
              <meshStandardMaterial
                color="#FEF9C3"
                emissive="#FDE047"
                emissiveIntensity={isNight ? 1.8 : 0.45}
              />
            </mesh>
          </group>
        ))
      )}

      {/* Swept Beveled Side Dive Planes */}
      {[-0.44, 0.44].map((wz, idx) => (
        <mesh
          key={idx}
          geometry={divePlaneGeo}
          position={[0.08, -0.06, wz]}
          rotation={[wz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0]}
          castShadow
        >
          <meshStandardMaterial color="#FB923C" roughness={0.62} />
        </mesh>
      ))}

      {/* Swept Beveled Tail Cruciform Fins */}
      <mesh geometry={finGeo} position={[-0.86, 0.12, 0]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.65} />
      </mesh>
      <mesh geometry={finGeo} position={[-0.86, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.65} />
      </mesh>
      <mesh geometry={finGeo} position={[-0.86, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.65} />
      </mesh>

      {/* Spinning 4-Blade Rounded Brass Stern Propeller */}
      <group ref={propRef} position={[-1.16, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.075, 0.12, 6, 12]} />
          <meshStandardMaterial color="#B45309" roughness={0.28} metalness={0.74} />
        </mesh>
        {[0, 1].map((idx) => (
          <mesh key={idx} rotation={[idx * (Math.PI / 2), 0, 0]}>
            <capsuleGeometry args={[0.055, 0.36, 6, 10]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.76} />
          </mesh>
        ))}
      </group>

      {/* Rising Water Wake / Underwater Bubbles */}
      {showBubbles &&
        bubbleRefs.map((bRef, idx) => (
          <mesh key={idx} ref={bRef} position={[-1.3, 0, 0]}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshStandardMaterial
              color="#E0F2FE"
              emissive="#BAE6FD"
              emissiveIntensity={0.35}
              transparent
              opacity={0.78}
            />
          </mesh>
        ))}
    </group>
  );
}

/** Pasar Dunia Nyata Stone Fountain that fills with sparkling water jets once repaired or Crystal 4 unlocked */
export function MarketFountain3D({
  position,
  active,
}: {
  position: [number, number, number];
  active: boolean;
}) {
  const dropRefs = [
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
  ];
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    dropRefs.forEach((dRef, idx) => {
      const m = dRef.current;
      if (!m) return;
      const cyc = (t * 1.15 + idx * 0.25) % 1.0;
      const a = (idx / 4) * Math.PI * 2 + t * 0.6;
      const r = cyc * 0.34;
      const y = 0.72 + Math.sin(cyc * Math.PI) * 0.34 - cyc * 0.42;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const s = 0.045 * (1 - cyc * 0.45);
      m.scale.setScalar(Math.max(0.01, s));
    });
  });

  return (
    <group position={position}>
      {/* Carved Stone Outer Basin */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.62, 0.32, 18]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.9} bumpMap={stoneBump} bumpScale={0.022} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.52, 0.065, 10, 22]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.88} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      {/* Central Spout Pillar */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.17, 0.56, 12]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.88} bumpMap={stoneBump} bumpScale={0.02} />
      </mesh>
      <mesh position={[0, 0.74, 0]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial color={active ? '#F59E0B' : '#94A3B8'} roughness={0.28} metalness={active ? 0.72 : 0.1} />
      </mesh>
      {/* Water Pool & Animated Fountain Jets */}
      {active && (
        <>
          <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.47, 20]} />
            <meshPhysicalMaterial
              color="#38BDF8"
              emissive="#0EA5E9"
              emissiveIntensity={0.35}
              roughness={0.08}
              clearcoat={1.0}
            />
          </mesh>
          {dropRefs.map((dRef, i) => (
            <mesh key={i} ref={dRef} position={[0, 0.74, 0]}>
              <sphereGeometry args={[1, 8, 8]} />
              <meshPhysicalMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={0.5} roughness={0.06} clearcoat={1.0} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

/** Central Plaza Harmony Ring & Festival Lanterns when all 4 Crystals unite / Finale is won */
export function FestivalPlazaBanner3D({
  allCrystals,
  finaleWon,
}: {
  allCrystals: boolean;
  finaleWon: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ringRef.current && allCrystals) {
      ringRef.current.rotation.z += Math.min(delta, 0.05) * 0.45;
    }
  });

  if (!allCrystals && !finaleWon) return null;

  return (
    <group>
      {/* Golden Harmonic Ring uniting the 4 Crystal Pedestals */}
      <mesh ref={ringRef} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.52, 4.68, 64]} />
        <meshStandardMaterial
          color="#FACC15"
          emissive="#F59E0B"
          emissiveIntensity={finaleWon ? 1.8 : 1.1}
          roughness={0.25}
        />
      </mesh>
      {finaleWon && (
        <>
          <Sparkles count={28} scale={[8, 4.5, 8]} position={[0, 2.4, 1.5]} size={3.2} speed={0.45} color="#FDE047" />
          {/* 4 Festive Floating Plaza Lanterns above the 4 Bridge Entrances */}
          {[
            [-3.9, 2.35, -2.75],
            [3.9, 2.35, -2.75],
            [-3.9, 2.35, 3.05],
            [3.9, 2.35, 3.05],
          ].map((lp, idx) => (
            <group key={`fl-${idx}`} position={lp as [number, number, number]}>
              <mesh>
                <sphereGeometry args={[0.18, 12, 10]} />
                <meshStandardMaterial
                  color={['#4ADE80', '#A78BFA', '#38BDF8', '#FB923C'][idx]}
                  emissive={['#22C55E', '#8B5CF6', '#0EA5E9', '#F97316'][idx]}
                  emissiveIntensity={1.65}
                  roughness={0.25}
                />
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
}


