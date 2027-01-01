import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { createRoundedBoxGeometry, createSweptFinGeometry } from './proceduralShapes';
import { getClayBumpMap } from './proceduralTextures';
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
  /** Keep scene pointLights <= 3: enable only on the main hero Si 0 */
  allowNightLight?: boolean;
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
  allowNightLight = true,
}: Si0Mascot3DProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const storeLoadout = useGameStore((s) => s.snapshot?.loadout);
  const recordSi0Click = useGameStore((s) => s.recordSi0Click);
  const activeLoadout = loadout ?? storeLoadout;
  const isNight = timePhase === 'night';

  const bodyGroupRef = useRef<THREE.Group>(null);
  const companionRef = useRef<THREE.Group>(null);
  const eyeLeftRef = useRef<THREE.Group>(null);
  const eyeRightRef = useRef<THREE.Group>(null);
  const jumpProgress = useRef(0);
  const isJumping = useRef(false);
  const sparkleTimerRef = useRef<number | null>(null);
  const [sparkling, setSparkling] = useState(false);

  const gradBoardGeo = useMemo(() => createRoundedBoxGeometry(0.56, 0.055, 0.56, 0.09, 0.018), []);
  const glassesBridgeGeo = useMemo(() => createRoundedBoxGeometry(0.14, 0.028, 0.032, 0.01, 0.008), []);
  const compWingGeo = useMemo(() => createSweptFinGeometry(0.14, 0.2, 0.028), []);
  const clayBump = useMemo(() => getClayBumpMap(), []);

  useEffect(() => {
    return () => {
      gradBoardGeo.dispose();
      glassesBridgeGeo.dispose();
      compWingGeo.dispose();
      if (sparkleTimerRef.current !== null) {
        window.clearTimeout(sparkleTimerRef.current);
      }
    };
  }, [gradBoardGeo, glassesBridgeGeo, compWingGeo]);

  const triggerJump = () => {
    isJumping.current = true;
    jumpProgress.current = 0;
    setSparkling(true);
    if (sparkleTimerRef.current !== null) window.clearTimeout(sparkleTimerRef.current);
    sparkleTimerRef.current = window.setTimeout(() => {
      setSparkling(false);
      sparkleTimerRef.current = null;
    }, 750);
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const g = bodyGroupRef.current;
    if (!g) return;

    // Gentle blinking every ~4 seconds
    const blinkCycle = t % 4.1;
    const blinkScaleY = blinkCycle > 3.92 ? 0.12 : 1.0;
    if (eyeLeftRef.current) eyeLeftRef.current.scale.y = blinkScaleY;
    if (eyeRightRef.current) eyeRightRef.current.scale.y = blinkScaleY;

    if (isJumping.current) {
      jumpProgress.current += dt * 1.9;
      const p = Math.min(jumpProgress.current, 1);
      const arc = Math.sin(p * Math.PI) * 1.15;
      g.position.y = 0.62 + arc;
      g.rotation.y = p * Math.PI * 2;
      g.rotation.x = 0;
      g.rotation.z = 0;
      const stretch = 1 + Math.sin(p * Math.PI * 2) * 0.14;
      g.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      if (p >= 1) {
        isJumping.current = false;
        g.rotation.y = 0;
        g.scale.set(1, 1, 1);
      }
    } else if (mood === 'happy') {
      g.position.y = 0.66 + Math.abs(Math.sin(t * 7.5)) * 0.28;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0, Math.min(1, dt * 8));
      g.rotation.y = Math.sin(t * 5) * 0.28;
      g.rotation.z = Math.sin(t * 6) * 0.08;
      const s = 1 + Math.sin(t * 7.5) * 0.06;
      g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    } else if (mood === 'thinking') {
      g.position.y = 0.62 + Math.sin(t * 2.2) * 0.04;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0, Math.min(1, dt * 8));
      g.rotation.z = Math.sin(t * 4.5) * 0.16;
      g.rotation.y = 0;
      g.scale.set(1.03, 0.97, 1.03);
    } else if (isMoving) {
      // Fixed: playful gentle forward tilt + waddle instead of flipping head-over-heels!
      g.position.y = 0.62 + Math.abs(Math.sin(t * 10.5)) * 0.16;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.08, Math.min(1, dt * 10));
      g.rotation.z = Math.sin(t * 10.5) * 0.08;
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, 0, Math.min(1, dt * 8));
      const bounce = 1 + Math.sin(t * 10.5) * 0.04;
      g.scale.set(1 / Math.sqrt(bounce), bounce, 1 / Math.sqrt(bounce));
    } else {
      // Cozy breathing idle
      g.position.y = 0.62 + Math.sin(t * 2.6) * 0.08;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0, Math.min(1, dt * 8));
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, 0, Math.min(1, dt * 8));
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, 0, Math.min(1, dt * 8));
      const breath = 1 + Math.sin(t * 2.6) * 0.03;
      g.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
    }

    if (companionRef.current) {
      companionRef.current.position.set(
        Math.cos(t * 1.9) * 0.98,
        1.15 + Math.sin(t * 3.4) * 0.18,
        Math.sin(t * 1.9) * 0.98
      );
      companionRef.current.rotation.y = -t * 1.9 + Math.PI * 0.5;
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
  const isFireflyComp = comp === 'comp_firefly' || comp === 'comp_firefly_jar';
  const isCrownAcc = acc === 'acc_golden_crown' || acc === 'acc_royal_crown';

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
        {/* Main Rounded Cozy Clay Torus Body (#FFFBEB) + Subtle Inner Trim */}
        <mesh castShadow receiveShadow scale={[0.92, 1.12, 1.0]}>
          <torusGeometry args={[0.42, 0.21, 28, 52]} />
          <meshStandardMaterial
            color="#FFFBEB"
            roughness={0.74}
            metalness={0.02}
            bumpMap={clayBump}
            bumpScale={0.014}
            emissive="#FDE68A"
            emissiveIntensity={isNight ? 0.55 : 0.0}
          />
        </mesh>
        <mesh position={[0, -0.02, 0.04]} scale={[0.92, 1.1, 1.0]}>
          <torusGeometry args={[0.24, 0.032, 12, 36]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.55} />
        </mesh>

        {/* Glossy Clearcoated Resin Eyes + Dual Specular Catchlights + Blink */}
        {[-0.16, 0.16].map((ex, i) => (
          <group key={i} ref={i === 0 ? eyeLeftRef : eyeRightRef} position={[ex, 0.34, 0.185]}>
            <mesh>
              <sphereGeometry args={[0.064, 16, 14]} />
              <meshPhysicalMaterial
                color="#0F172A"
                roughness={0.06}
                metalness={0.05}
                clearcoat={1.0}
                clearcoatRoughness={0.05}
              />
            </mesh>
            <mesh position={[0.022, 0.024, 0.05]}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#FFFFFF"
                emissiveIntensity={1.4}
              />
            </mesh>
            <mesh position={[-0.018, -0.018, 0.054]}>
              <sphereGeometry args={[0.01, 8, 8]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.8} />
            </mesh>
          </group>
        ))}

        {/* Rosy Clay Blush Cheeks */}
        {[-0.27, 0.27].map((cx, i) => (
          <mesh key={i} position={[cx, 0.25, 0.19]} scale={[1.22, 0.72, 0.5]}>
            <sphereGeometry args={[0.056, 12, 10]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.84} />
          </mesh>
        ))}

        {/* Cheerful Minimal Smile */}
        <mesh position={[0, 0.22, 0.21]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.065, 0.018, 10, 22, Math.PI]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.48} />
        </mesh>

        {/* Night Warm Soft Aura PointLight (counted within scene budget of <= 3) */}
        {isNight && allowNightLight && (
          <pointLight color="#FDE68A" intensity={2.6} distance={7} decay={1.7} />
        )}

        {/* Equipped MathMart 3D Accessories */}
        {acc === 'acc_ribbon_bow' && (
          <group position={[0, 0.72, 0.04]}>
            <mesh position={[-0.14, 0, 0]} rotation={[0, 0, 0.35]} castShadow>
              <coneGeometry args={[0.11, 0.22, 12]} />
              <meshStandardMaterial color="#F43F5E" roughness={0.72} />
            </mesh>
            <mesh position={[0.14, 0, 0]} rotation={[0, 0, -0.35]} castShadow>
              <coneGeometry args={[0.11, 0.22, 12]} />
              <meshStandardMaterial color="#F43F5E" roughness={0.72} />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.07, 12, 12]} />
              <meshStandardMaterial color="#FBBF24" roughness={0.5} />
            </mesh>
          </group>
        )}

        {acc === 'acc_chef_hat' && (
          <group position={[0, 0.73, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.22, 0.16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.16, 0]} castShadow>
              <sphereGeometry args={[0.26, 16, 14]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
            </mesh>
            <mesh position={[-0.12, 0.14, 0.06]}>
              <sphereGeometry args={[0.16, 12, 10]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
            </mesh>
            <mesh position={[0.12, 0.14, 0.06]}>
              <sphereGeometry args={[0.16, 12, 10]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
            </mesh>
          </group>
        )}

        {acc === 'acc_explorer_hat' && (
          <group position={[0, 0.72, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.42, 0.44, 0.07, 24]} />
              <meshStandardMaterial color="#92400E" roughness={0.84} />
            </mesh>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.24, 20]} />
              <meshStandardMaterial color="#D97706" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.27, 0.03, 8, 22]} />
              <meshStandardMaterial color="#FACC15" roughness={0.45} metalness={0.25} />
            </mesh>
          </group>
        )}

        {acc === 'acc_star_glasses' && (
          <group position={[0, 0.34, 0.24]}>
            {[-0.16, 0.16].map((gx, idx) => (
              <mesh key={idx} position={[gx, 0, 0]}>
                <torusGeometry args={[0.105, 0.024, 12, 24]} />
                <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
              </mesh>
            ))}
            <mesh geometry={glassesBridgeGeo}>
              <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
            </mesh>
          </group>
        )}

        {acc === 'acc_grad_cap' && (
          <group position={[0, 0.74, 0]}>
            <mesh geometry={gradBoardGeo} position={[0, 0.09, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <meshStandardMaterial color="#1E293B" roughness={0.78} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.22, 0.25, 0.14, 18]} />
              <meshStandardMaterial color="#334155" roughness={0.78} />
            </mesh>
            <mesh position={[0.26, 0.03, 0.12]}>
              <cylinderGeometry args={[0.015, 0.02, 0.16, 8]} />
              <meshStandardMaterial color="#FACC15" roughness={0.4} metalness={0.35} />
            </mesh>
            <mesh position={[0.26, -0.05, 0.12]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={0.45} />
            </mesh>
          </group>
        )}

        {isCrownAcc && (
          <group position={[0, 0.76, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.2, 0.18, 8]} />
              <meshStandardMaterial
                color="#FACC15"
                roughness={0.24}
                metalness={0.78}
                emissive="#F59E0B"
                emissiveIntensity={0.25}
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
          <Sparkles count={20} scale={1.8} size={3.4} speed={1.5} color="#FDE047" />
        )}
      </group>

      {/* Equipped Orbiting Floating Companion */}
      {comp && (
        <group ref={companionRef}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshStandardMaterial
              color={
                comp === 'comp_butterfly'
                  ? '#F472B6'
                  : comp === 'comp_bluebird'
                  ? '#38BDF8'
                  : isFireflyComp
                  ? '#FDE047'
                  : '#A78BFA'
              }
              emissive={isFireflyComp ? '#FACC15' : '#000000'}
              emissiveIntensity={isFireflyComp ? 1.8 : 0}
              roughness={0.62}
            />
          </mesh>
          <mesh
            geometry={compWingGeo}
            position={[-0.12, 0.04, 0]}
            rotation={[0.25, 0, 0.85]}
          >
            <meshStandardMaterial
              color={comp === 'comp_mini_paper_dragon' ? '#C4B5FD' : '#FFFBEB'}
              roughness={0.72}
            />
          </mesh>
          <mesh
            geometry={compWingGeo}
            position={[0.12, 0.04, 0]}
            rotation={[0.25, Math.PI, 0.85]}
          >
            <meshStandardMaterial
              color={comp === 'comp_mini_paper_dragon' ? '#C4B5FD' : '#FFFBEB'}
              roughness={0.72}
            />
          </mesh>
          {comp === 'comp_mini_paper_dragon' && (
            <mesh position={[0, 0.02, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.06, 0.24, 6]} />
              <meshStandardMaterial color="#F59E0B" roughness={0.65} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}
