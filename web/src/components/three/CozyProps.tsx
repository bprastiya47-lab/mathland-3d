import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { audioEngine } from '../../systems/audio';
import { useGameStore } from '../../store/useGameStore';

/** Rounded Matte Clay Island Mound with Soft Sandy Rim */
export function IslandMound({
  position = [0, 0, 0],
  radius = 6,
  height = 1.2,
  topColor = '#4ADE80',
  rimColor = '#FDE68A',
  onClick,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  topColor?: string;
  rimColor?: string;
  onClick?: (point: THREE.Vector3) => void;
}) {
  return (
    <group position={position}>
      {/* Sandy Base Collar */}
      <mesh position={[0, -height * 0.48, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 1.04, radius * 1.18, height * 0.72, 32]} />
        <meshStandardMaterial color={rimColor} roughness={0.88} />
      </mesh>
      {/* Top Clay Cap */}
      <mesh
        position={[0, -height * 0.12, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          if (onClick) {
            e.stopPropagation();
            onClick(e.point);
          }
        }}
      >
        <cylinderGeometry args={[radius * 0.96, radius * 1.03, height * 0.36, 32]} />
        <meshStandardMaterial color={topColor} roughness={0.85} />
      </mesh>
    </group>
  );
}

/** Layered Multi-Tier Wooden-Toy Clay Tree (click for playful bounce + sparkles!) */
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
  const [puff, setPuff] = useState(false);

  useFrame((_, delta) => {
    if (!ref.current) return;
    if (bounce.current > 0) {
      bounce.current = Math.max(0, bounce.current - delta * 4.2);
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
        window.setTimeout(() => setPuff(false), 600);
      }}
    >
      {/* Tapered Trunk */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.22, 1.15, 14]} />
        <meshStandardMaterial color="#92400E" roughness={0.86} />
      </mesh>
      {/* 3 Layered Rounded Canopy Puffs */}
      <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.72, 18, 14]} />
        <meshStandardMaterial color={foliageColor} roughness={0.82} />
      </mesh>
      <mesh position={[0.32, 1.65, 0.16]} castShadow>
        <sphereGeometry args={[0.5, 16, 12]} />
        <meshStandardMaterial color={foliageColor} roughness={0.8} />
      </mesh>
      <mesh position={[-0.28, 1.72, -0.14]} castShadow>
        <sphereGeometry args={[0.46, 16, 12]} />
        <meshStandardMaterial color={foliageColor} roughness={0.8} />
      </mesh>
      {puff && <Sparkles count={14} scale={2.2} position={[0, 1.6, 0]} size={3} color="#FEF08A" />}
    </group>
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
      pop.current = Math.max(0, pop.current - delta * 4);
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
        <sphereGeometry args={[0.95, 16, 14]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.9} />
      </mesh>
      <mesh position={[-0.75, -0.12, 0.1]}>
        <sphereGeometry args={[0.68, 16, 14]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.9} />
      </mesh>
      <mesh position={[0.78, -0.14, -0.08]}>
        <sphereGeometry args={[0.72, 16, 14]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Real-Time Giant Wooden Clock Tower (hands synced to device local time!) */
export function ClockTower3D({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const hourRef = useRef<THREE.Group>(null);
  const minRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const now = new Date();
    const m = now.getMinutes() + now.getSeconds() / 60;
    const h = (now.getHours() % 12) + m / 60;
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hourRef.current) hourRef.current.rotation.z = -(h / 12) * Math.PI * 2;
  });

  return (
    <group position={position} scale={scale}>
      {/* Stone Plinth Base */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.7, 2.1]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.86} />
      </mesh>
      {/* Main Tower Shaft */}
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 3.1, 1.65]} />
        <meshStandardMaterial color="#FEF3C7" roughness={0.82} />
      </mesh>
      {/* Arched Wooden Doorway */}
      <mesh position={[0, 0.95, 0.84]} castShadow>
        <boxGeometry args={[0.56, 0.85, 0.08]} />
        <meshStandardMaterial color="#92400E" roughness={0.84} />
      </mesh>
      {/* Pitched Terracotta Roof Cap */}
      <mesh position={[0, 4.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.5, 1.45, 4]} />
        <meshStandardMaterial color="#FB923C" roughness={0.78} />
      </mesh>
      {/* Glowing Cream Clock Dial */}
      <group position={[0, 2.75, 0.85]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.1, 28]} />
          <meshStandardMaterial color="#B45309" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.06, 28]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive="#FDE68A"
            emissiveIntensity={isNight ? 1.35 : 0.15}
            roughness={0.5}
          />
        </mesh>
        {/* 12 Tick Marks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.08]}>
              <boxGeometry args={[0.045, 0.1, 0.03]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
          );
        })}
        {/* Hour Hand */}
        <group ref={hourRef} position={[0, 0, 0.1]}>
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.07, 0.36, 0.03]} />
            <meshStandardMaterial color="#EA580C" />
          </mesh>
        </group>
        {/* Minute Hand */}
        <group ref={minRef} position={[0, 0, 0.13]}>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[0.05, 0.5, 0.03]} />
            <meshStandardMaterial color="#0284C7" />
          </mesh>
        </group>
      </group>
      <LampPost3D position={[1.35, 0, 1.15]} />
    </group>
  );
}

/** Cozy Striped-Awning MathMart / Kios Si 0 3D Building */
export function MathMartKiosk3D({
  position = [0, 0, 0],
  onClick,
}: {
  position?: [number, number, number];
  onClick?: () => void;
}) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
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
        if (onClick) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Wooden Deck */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.24, 2.7]} />
        <meshStandardMaterial color="#B45309" roughness={0.85} />
      </mesh>
      {/* Main Kiosk Body */}
      <mesh position={[0, 1.2, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 1.9, 2.0]} />
        <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
      </mesh>
      {/* Warm Glowing Shop Window */}
      <mesh position={[0, 1.32, 0.87]}>
        <boxGeometry args={[1.9, 0.85, 0.08]} />
        <meshStandardMaterial
          color="#FDE68A"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 1.5 : 0.35}
          roughness={0.3}
        />
      </mesh>
      {/* Wooden Counter Shelf */}
      <mesh position={[0, 0.82, 1.02]} castShadow>
        <boxGeometry args={[2.2, 0.18, 0.42]} />
        <meshStandardMaterial color="#D97706" roughness={0.8} />
      </mesh>
      {/* Striped Pastel Pink & Cream Awning */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((ax, idx) => (
        <mesh key={idx} position={[ax, 1.98, 1.02]} rotation={[0.32, 0, 0]} castShadow>
          <boxGeometry args={[0.46, 0.12, 0.92]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#F472B6' : '#FFFBEB'} roughness={0.74} />
        </mesh>
      ))}
      {/* Overhanging Pitched Roof */}
      <mesh position={[0, 2.62, -0.15]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.35, 1.15, 4]} />
        <meshStandardMaterial color="#FB923C" roughness={0.76} />
      </mesh>
      {/* Stepping Stones */}
      {[1.65, 2.25].map((sz, i) => (
        <mesh key={i} position={[i === 0 ? -0.25 : 0.2, 0.04, sz]} receiveShadow>
          <cylinderGeometry args={[0.34, 0.38, 0.08, 14]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
        </mesh>
      ))}
      <LampPost3D position={[-1.95, 0, 1.1]} />
    </group>
  );
}

/** Tapered Wooden Windmill with Smoothly Rotating Angled Sails */
export function Windmill3D({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (bladesRef.current) bladesRef.current.rotation.z -= delta * 1.15;
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 1.12, 3.5, 16]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.84} />
      </mesh>
      <mesh position={[0, 3.9, 0]} castShadow>
        <coneGeometry args={[0.92, 1.05, 16]} />
        <meshStandardMaterial color="#A78BFA" roughness={0.76} />
      </mesh>
      <group ref={bladesRef} position={[0, 3.15, 0.88]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.22, 12]} />
          <meshStandardMaterial color="#B45309" roughness={0.78} />
        </mesh>
        {[0, 1, 2, 3].map((idx) => (
          <group key={idx} rotation={[0, 0, (idx * Math.PI) / 2]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <boxGeometry args={[0.12, 2.0, 0.06]} />
              <meshStandardMaterial color="#92400E" roughness={0.82} />
            </mesh>
            <mesh position={[0.24, 1.25, 0.02]} rotation={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.42, 1.35, 0.04]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.76} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Cozy Wooden Street Lamp Post (glows warmly with Bloom at night) */
export function LampPost3D({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 1.9, 10]} />
        <meshStandardMaterial color="#475569" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <sphereGeometry args={[0.19, 14, 14]} />
        <meshStandardMaterial
          color="#FEF9C3"
          emissive="#FBBF24"
          emissiveIntensity={isNight ? 2.2 : 0.2}
          roughness={0.3}
        />
      </mesh>
      {isNight && (
        <pointLight position={[0, 2.0, 0]} color="#FDE68A" intensity={2.0} distance={6.5} decay={1.6} />
      )}
    </group>
  );
}

/** Expressive Wooden-Peg NPC Figure */
export function WoodenNpc3D({
  position,
  color,
  hatColor = '#FACC15',
  onClick,
}: {
  position: [number, number, number];
  color: string;
  hatColor?: string;
  onClick?: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2.4 + position[0]) * 0.06;
    }
  });

  return (
    <group
      ref={ref}
      position={position}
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
      {/* Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.42, 18]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {/* Peg Body */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.3, 0.55, 8, 16]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      {/* Wooden Head */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <sphereGeometry args={[0.28, 18, 16]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.78} />
      </mesh>
      {/* Glossy Eyes */}
      {[-0.09, 0.09].map((ex, i) => (
        <mesh key={i} position={[ex, 1.18, 0.24]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.12} />
        </mesh>
      ))}
      {/* Hat Cap */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <coneGeometry args={[0.26, 0.34, 14]} />
        <meshStandardMaterial color={hatColor} roughness={0.74} />
      </mesh>
    </group>
  );
}

/** Harmony Crystal Pedestal (lights up with radiant bloom when Act is cleared!) */
export function HarmonyCrystal3D({
  position,
  color,
  unlocked,
}: {
  position: [number, number, number];
  color: string;
  unlocked: boolean;
}) {
  const crystalRef = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * (unlocked ? 1.3 : 0.3);
      crystalRef.current.position.y =
        1.25 + Math.sin(state.clock.elapsedTime * 2.5 + position[0]) * (unlocked ? 0.14 : 0.04);
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.48, 0.7, 14]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.85} />
      </mesh>
      <mesh ref={crystalRef} position={[0, 1.25, 0]} castShadow>
        <octahedronGeometry args={[0.36, 0]} />
        <meshStandardMaterial
          color={unlocked ? color : '#64748B'}
          emissive={unlocked ? color : '#000000'}
          emissiveIntensity={unlocked ? 1.8 : 0}
          roughness={unlocked ? 0.25 : 0.85}
        />
      </mesh>
      {unlocked && <pointLight position={[0, 1.3, 0]} color={color} intensity={1.8} distance={5} />}
    </group>
  );
}

/** Spinning Collectible Lore Log Shard */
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
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 1.8;
      ref.current.position.y = 0.8 + Math.sin(state.clock.elapsedTime * 3.0) * 0.14;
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
    >
      <mesh ref={ref}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial
          color="#C084FC"
          emissive="#A855F7"
          emissiveIntensity={1.9}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/** Animated Wooden Pattern Train circling the Title Island */
export function PatternTrain3D({ radius = 4.6 }: { radius?: number }) {
  const pivotRef = useRef<THREE.Group>(null);
  const isNight = useGameStore((s) => s.timePhase === 'night');
  useFrame((_, delta) => {
    if (pivotRef.current) pivotRef.current.rotation.y += delta * 0.36;
  });

  const cars = [
    { angle: 0, color: '#FB923C' },
    { angle: -0.26, color: '#38BDF8' },
    { angle: -0.52, color: '#A78BFA' },
  ];

  return (
    <group ref={pivotRef}>
      {cars.map((car, i) => (
        <group
          key={i}
          position={[Math.cos(car.angle) * radius, 0.36, Math.sin(car.angle) * radius]}
          rotation={[0, -car.angle, 0]}
        >
          <mesh castShadow>
            <boxGeometry args={[0.62, 0.56, 0.96]} />
            <meshStandardMaterial color={car.color} roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.65, 0.22, 0.38]} />
            <meshStandardMaterial
              color="#FEF9C3"
              emissive="#FDE047"
              emissiveIntensity={isNight ? 1.8 : 0.15}
            />
          </mesh>
          {i === 0 && (
            <mesh position={[0, 0.42, 0.25]} castShadow>
              <cylinderGeometry args={[0.12, 0.1, 0.34, 12]} />
              <meshStandardMaterial color="#7C2D12" roughness={0.82} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** Bobbing Yellow Wooden Submarine in the Bay */
export function ToySubmarine3D({ position = [7.6, -0.05, 3.8] }: { position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = position[1] + Math.sin(t * 2.2) * 0.14;
    ref.current.rotation.z = Math.sin(t * 1.5) * 0.07;
  });

  return (
    <group ref={ref} position={position} rotation={[0, -0.8, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.42, 1.15, 10, 18]} />
        <meshStandardMaterial color="#FACC15" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.28, 0.38, 16]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.35} />
      </mesh>
    </group>
  );
}
