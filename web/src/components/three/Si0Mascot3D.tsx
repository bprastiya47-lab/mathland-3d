import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import type { EquippedLoadout } from '../../types/game';

interface Si0Mascot3DProps {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  mood?: 'idle' | 'happy' | 'thinking';
  isMoving?: boolean;
  clickable?: boolean;
  onClick?: () => void;
  loadout?: EquippedLoadout;
}

export function Si0Mascot3D({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  mood = 'idle',
  isMoving = false,
  clickable = true,
  onClick,
  loadout,
}: Si0Mascot3DProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const storeLoadout = useGameStore((s) => s.snapshot?.loadout);
  const recordSi0Click = useGameStore((s) => s.recordSi0Click);
  const activeLoadout = loadout ?? storeLoadout;
  const isNight = timePhase === 'night';

  const bodyGroupRef = useRef<THREE.Group>(null);
  const companionRef = useRef<THREE.Group>(null);
  const jumpProgress = useRef(0);
  const isJumping = useRef(false);
  const [sparkling, setSparkling] = useState(false);

  const triggerJump = () => {
    isJumping.current = true;
    jumpProgress.current = 0;
    setSparkling(true);
    window.setTimeout(() => setSparkling(false), 750);
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = bodyGroupRef.current;
    if (!g) return;

    if (isJumping.current) {
      jumpProgress.current += delta * 1.9;
      const p = Math.min(jumpProgress.current, 1);
      const arc = Math.sin(p * Math.PI) * 1.15;
      g.position.y = 0.62 + arc;
      g.rotation.y = p * Math.PI * 2;
      const stretch = 1 + Math.sin(p * Math.PI * 2) * 0.14;
      g.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      if (p >= 1) {
        isJumping.current = false;
        g.rotation.y = 0;
        g.scale.set(1, 1, 1);
      }
    } else if (mood === 'happy') {
      g.position.y = 0.66 + Math.abs(Math.sin(t * 7.5)) * 0.28;
      g.rotation.y = Math.sin(t * 5) * 0.28;
      g.rotation.z = Math.sin(t * 6) * 0.08;
      const s = 1 + Math.sin(t * 7.5) * 0.06;
      g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    } else if (mood === 'thinking') {
      g.position.y = 0.62 + Math.sin(t * 2.2) * 0.04;
      g.rotation.z = Math.sin(t * 4.5) * 0.18;
      g.rotation.y = 0;
      g.scale.set(1.03, 0.97, 1.03);
    } else if (isMoving) {
      g.position.y = 0.62 + Math.abs(Math.sin(t * 10.5)) * 0.16;
      g.rotation.x += delta * 6.5;
      g.rotation.z = 0;
      g.scale.set(1.04, 0.96, 1.04);
    } else {
      // Cozy breathing idle
      g.position.y = 0.62 + Math.sin(t * 2.6) * 0.08;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0, Math.min(1, delta * 8));
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, 0, Math.min(1, delta * 8));
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, 0, Math.min(1, delta * 8));
      const breath = 1 + Math.sin(t * 2.6) * 0.03;
      g.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
    }

    if (companionRef.current) {
      companionRef.current.position.set(
        Math.cos(t * 1.9) * 0.95,
        1.15 + Math.sin(t * 3.4) * 0.18,
        Math.sin(t * 1.9) * 0.95
      );
      companionRef.current.rotation.y = -t * 1.9;
    }
  });

  const handlePointerDown = (e: { stopPropagation: () => void }) => {
    if (!clickable) return;
    e.stopPropagation();
    triggerJump();
    recordSi0Click();
    onClick?.();
  };

  const acc = activeLoadout?.si0_accessory ?? null;
  const comp = activeLoadout?.floating_companion ?? null;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Soft Ground Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.56, 24]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group
        ref={bodyGroupRef}
        position={[0, 0.62, 0]}
        onClick={handlePointerDown}
        onPointerOver={() => {
          if (clickable) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Main Rounded Cozy Torus Body (#FFFBEB) */}
        <mesh castShadow receiveShadow scale={[0.92, 1.12, 1.0]}>
          <torusGeometry args={[0.42, 0.21, 32, 64]} />
          <meshStandardMaterial
            color="#FFFBEB"
            roughness={0.76}
            metalness={0.02}
            emissive="#FDE68A"
            emissiveIntensity={isNight ? 0.55 : 0.0}
          />
        </mesh>

        {/* Glossy Expressive Eyes + White Specular Catchlights */}
        {[-0.16, 0.16].map((ex, i) => (
          <group key={i} position={[ex, 0.34, 0.185]}>
            <mesh>
              <sphereGeometry args={[0.062, 18, 14]} />
              <meshStandardMaterial color="#1E293B" roughness={0.1} metalness={0.05} />
            </mesh>
            <mesh position={[0.022, 0.024, 0.048]}>
              <sphereGeometry args={[0.022, 12, 10]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#FFFFFF"
                emissiveIntensity={1.4}
              />
            </mesh>
          </group>
        ))}

        {/* Rosy Blush Cheeks */}
        {[-0.27, 0.27].map((cx, i) => (
          <mesh key={i} position={[cx, 0.25, 0.19]} scale={[1.2, 0.72, 0.5]}>
            <sphereGeometry args={[0.055, 14, 12]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.82} />
          </mesh>
        ))}

        {/* Cheerful Minimal Smile */}
        <mesh position={[0, 0.22, 0.21]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.065, 0.017, 10, 20, Math.PI]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.5} />
        </mesh>

        {/* Night Warm Soft Aura PointLight */}
        {isNight && (
          <pointLight color="#FDE68A" intensity={2.2} distance={5.5} decay={1.6} />
        )}

        {/* Equipped MathMart 3D Accessories */}
        {acc === 'acc_ribbon_bow' && (
          <group position={[0, 0.72, 0.04]}>
            <mesh position={[-0.14, 0, 0]} rotation={[0, 0, 0.35]} castShadow>
              <coneGeometry args={[0.11, 0.22, 12]} />
              <meshStandardMaterial color="#F472B6" roughness={0.72} />
            </mesh>
            <mesh position={[0.14, 0, 0]} rotation={[0, 0, -0.35]} castShadow>
              <coneGeometry args={[0.11, 0.22, 12]} />
              <meshStandardMaterial color="#F472B6" roughness={0.72} />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.07, 14, 14]} />
              <meshStandardMaterial color="#FBBF24" roughness={0.5} />
            </mesh>
          </group>
        )}

        {acc === 'acc_explorer_hat' && (
          <group position={[0, 0.72, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.42, 0.44, 0.07, 24]} />
              <meshStandardMaterial color="#B45309" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.24, 24]} />
              <meshStandardMaterial color="#D97706" roughness={0.8} />
            </mesh>
          </group>
        )}

        {acc === 'acc_star_glasses' && (
          <group position={[0, 0.34, 0.24]}>
            {[-0.16, 0.16].map((gx, idx) => (
              <mesh key={idx} position={[gx, 0, 0]}>
                <torusGeometry args={[0.105, 0.022, 10, 20]} />
                <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.35} />
              </mesh>
            ))}
            <mesh>
              <boxGeometry args={[0.12, 0.025, 0.025]} />
              <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.35} />
            </mesh>
          </group>
        )}

        {acc === 'acc_grad_cap' && (
          <group position={[0, 0.74, 0]}>
            <mesh position={[0, 0.08, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <boxGeometry args={[0.56, 0.05, 0.56]} />
              <meshStandardMaterial color="#1E293B" roughness={0.78} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.22, 0.25, 0.14, 20]} />
              <meshStandardMaterial color="#334155" roughness={0.78} />
            </mesh>
            <mesh position={[0.26, 0.02, 0.12]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={0.4} />
            </mesh>
          </group>
        )}

        {acc === 'acc_royal_crown' && (
          <group position={[0, 0.76, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.2, 0.18, 8]} />
              <meshStandardMaterial
                color="#FACC15"
                roughness={0.32}
                metalness={0.45}
                emissive="#F59E0B"
                emissiveIntensity={0.35}
              />
            </mesh>
            {[0, 1, 2, 3].map((k) => {
              const a = (k / 4) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 0.19, 0.14, Math.sin(a) * 0.19]}>
                  <sphereGeometry args={[0.045, 10, 10]} />
                  <meshStandardMaterial color="#F43F5E" emissive="#F43F5E" emissiveIntensity={0.9} />
                </mesh>
              );
            })}
          </group>
        )}

        {sparkling && (
          <Sparkles count={22} scale={1.8} size={3.6} speed={1.5} color="#FDE047" />
        )}
      </group>

      {/* Equipped Orbiting Floating Companion */}
      {comp && (
        <group ref={companionRef}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 16, 14]} />
            <meshStandardMaterial
              color={
                comp === 'comp_butterfly'
                  ? '#F472B6'
                  : comp === 'comp_bluebird'
                  ? '#38BDF8'
                  : comp === 'comp_firefly_jar'
                  ? '#FDE047'
                  : '#A78BFA'
              }
              emissive={comp === 'comp_firefly_jar' ? '#FACC15' : '#000000'}
              emissiveIntensity={comp === 'comp_firefly_jar' ? 1.8 : 0}
              roughness={0.62}
            />
          </mesh>
          <mesh position={[-0.14, 0.04, 0]} rotation={[0, 0, 0.4]}>
            <boxGeometry args={[0.16, 0.03, 0.12]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.7} />
          </mesh>
          <mesh position={[0.14, 0.04, 0]} rotation={[0, 0, -0.4]}>
            <boxGeometry args={[0.16, 0.03, 0.12]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}
