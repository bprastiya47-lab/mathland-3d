import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { NPC_PROFILES } from '../../data/npcDialogues';
import { DISTRICT_ZONES, MAP_SCALES, seededRandom } from '../../world/islandNav';
import {
  createRoundedBoxGeometry,
  createStorybookRoofGeometry,
} from './proceduralShapes';
import { getClayBumpMap, getWoodGrainBumpMap } from './proceduralTextures';
import type { NpcId } from '../../types/game';

interface NpcCharacterProps {
  npcId: NpcId;
  marker: 'none' | 'new' | 'progress';
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  npcPosMapRef: React.MutableRefObject<Record<NpcId, THREE.Vector3>>;
  isTalking: boolean;
  onClick: () => void;
}

const _tmpVec = new THREE.Vector3();

export interface NpcVisualModelProps {
  npcId: NpcId;
  isTalking?: boolean;
  isNear?: boolean;
  reaction?: 'idle' | 'correct' | 'wrong';
  reactionSeq?: number;
}

interface FacePlacement {
  eyeY: number;
  eyeX: number;
  eyeZ: number;
  blushY: number;
  blushX: number;
  blushZ: number;
  smileY: number;
  smileZ: number;
}

const FACE_BY_NPC: Record<NpcId, FacePlacement> = {
  // 8 (Arsiparis): eyes perched across the plump upper loop
  arsiparis: {
    eyeY: 0.99,
    eyeX: 0.1,
    eyeZ: 0.135,
    blushY: 0.92,
    blushX: 0.165,
    blushZ: 0.12,
    smileY: 0.89,
    smileZ: 0.14,
  },
  // 1 (Si 1): eyes on upper-middle stem face
  si1: {
    eyeY: 0.74,
    eyeX: 0.075,
    eyeZ: 0.138,
    blushY: 0.66,
    blushX: 0.118,
    blushZ: 0.12,
    smileY: 0.63,
    smileZ: 0.142,
  },
  // 2 (Penjaga Menara): eyes on rounded top crest of 2
  penjaga_menara: {
    eyeY: 0.97,
    eyeX: 0.095,
    eyeZ: 0.128,
    blushY: 0.89,
    blushX: 0.155,
    blushZ: 0.115,
    smileY: 0.86,
    smileZ: 0.132,
  },
  // 9 (Si 9): eyes on upper loop crest of 9
  si9: {
    eyeY: 1.0,
    eyeX: 0.105,
    eyeZ: 0.135,
    blushY: 0.93,
    blushX: 0.165,
    blushZ: 0.12,
    smileY: 0.9,
    smileZ: 0.14,
  },
  // 4 (Pedagang Pasar): eyes across horizontal crossbar of 4
  pedagang_pasar: {
    eyeY: 0.51,
    eyeX: 0.09,
    eyeZ: 0.126,
    blushY: 0.44,
    blushX: 0.175,
    blushZ: 0.112,
    smileY: 0.42,
    smileZ: 0.128,
  },
};

export function NpcVisualModel({
  npcId,
  isTalking = false,
  isNear = false,
  reaction = 'idle',
  reactionSeq = 0,
}: NpcVisualModelProps) {
  const profile = NPC_PROFILES[npcId];
  const face = FACE_BY_NPC[npcId];

  const bodyRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const burstTimerRef = useRef(0);
  const lastSeqRef = useRef(reactionSeq);

  const twoArchGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.86, 0),
      new THREE.Vector3(-0.08, 1.04, 0),
      new THREE.Vector3(0.14, 1.02, 0),
      new THREE.Vector3(0.24, 0.82, 0),
      new THREE.Vector3(0.12, 0.54, 0),
      new THREE.Vector3(-0.22, 0.16, 0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.125, 14, false);
  }, []);

  const nineTailGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, 0.84, 0),
      new THREE.Vector3(0.24, 0.52, 0),
      new THREE.Vector3(0.16, 0.24, 0),
      new THREE.Vector3(-0.04, 0.14, 0),
      new THREE.Vector3(-0.21, 0.21, 0),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.132, 14, false);
  }, []);

  const gradHatGeo = useMemo(() => createRoundedBoxGeometry(0.42, 0.09, 0.42, 0.07, 0.02), []);
  const wizardRoofGeo = useMemo(() => createStorybookRoofGeometry(0.24, 0.38, 16), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const clayBump = useMemo(() => getClayBumpMap(), []);

  useEffect(() => {
    return () => {
      twoArchGeo.dispose();
      nineTailGeo.dispose();
      gradHatGeo.dispose();
      wizardRoofGeo.dispose();
    };
  }, [twoArchGeo, nineTailGeo, gradHatGeo, wizardRoofGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (reactionSeq !== lastSeqRef.current) {
      lastSeqRef.current = reactionSeq;
      if (reactionSeq > 0) {
        burstTimerRef.current = 1.05;
      }
    }

    // Blinking eyes (unique phase per NPC)
    const phaseShift = profile.homePos[0] * 0.37;
    const blinkT = (t + phaseShift) % 3.8;
    const eyeSY = blinkT > 3.63 ? 0.12 : 1.0;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = eyeSY;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = eyeSY;

    if (!bodyRef.current) return;
    const baseY = npcId === 'si9' ? 0.22 : 0;

    if (burstTimerRef.current > 0) {
      burstTimerRef.current = Math.max(0, burstTimerRef.current - dt);
      const p = 1 - burstTimerRef.current / 1.05;

      if (reaction === 'correct') {
        bodyRef.current.position.y = baseY + Math.abs(Math.sin(p * Math.PI * 2)) * 0.26;
        bodyRef.current.rotation.z = Math.sin(p * Math.PI * 3) * 0.14;
        bodyRef.current.rotation.x = 0;
        const s = 1 + Math.sin(p * Math.PI * 2) * 0.08;
        bodyRef.current.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else if (reaction === 'wrong') {
        bodyRef.current.position.y = baseY + Math.sin(p * Math.PI) * 0.05;
        bodyRef.current.rotation.z = Math.sin(p * Math.PI * 4) * 0.14;
        bodyRef.current.rotation.x = 0.08;
        bodyRef.current.scale.set(1.03, 0.97, 1.03);
      }
      return;
    }

    // Expressive squash-and-stretch clay numeral animations (just like Si 0!)
    if (isTalking) {
      bodyRef.current.position.y = baseY + Math.abs(Math.sin(t * 7.5)) * 0.09;
      bodyRef.current.rotation.z = Math.sin(t * 5.0) * 0.06;
      bodyRef.current.rotation.x = Math.sin(t * 9.0) * 0.05;
      const talkS = 1 + Math.sin(t * 7.5) * 0.04;
      bodyRef.current.scale.set(1 / Math.sqrt(talkS), talkS, 1 / Math.sqrt(talkS));
    } else if (isNear) {
      // Excited friendly bounce when Si 0 approaches
      bodyRef.current.position.y = baseY + Math.abs(Math.sin(t * 5.2)) * 0.12;
      bodyRef.current.rotation.z = Math.sin(t * 5.2) * 0.08;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 6);
      bodyRef.current.scale.set(1, 1, 1);
    } else if (npcId === 'si1') {
      // Si 1 hops playfully
      bodyRef.current.position.y = Math.abs(Math.sin(t * 4.2)) * 0.18;
      bodyRef.current.rotation.z = Math.sin(t * 2.1) * 0.05;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 6);
      const s = 1 + Math.sin(t * 4.2) * 0.035;
      bodyRef.current.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    } else if (npcId === 'si9') {
      // Si 9 floats serenely
      bodyRef.current.position.y = 0.24 + Math.sin(t * 2.0) * 0.11;
      bodyRef.current.rotation.z = Math.sin(t * 1.1) * 0.04;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 6);
      bodyRef.current.scale.set(1, 1, 1);
    } else if (npcId === 'arsiparis') {
      // 8 gently sways like a ticking pendulum
      bodyRef.current.position.y = Math.sin(t * 2.2) * 0.03;
      bodyRef.current.rotation.z = Math.sin(t * 1.9) * 0.045;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 6);
      const breath = 1 + Math.sin(t * 2.4) * 0.025;
      bodyRef.current.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
    } else if (npcId === 'penjaga_menara') {
      // 2 leans slightly with thoughtful balance
      bodyRef.current.position.y = Math.sin(t * 1.9) * 0.03;
      bodyRef.current.rotation.z = Math.sin(t * 1.4) * 0.04;
      bodyRef.current.rotation.x = Math.sin(t * 1.6) * 0.04;
      bodyRef.current.scale.set(1, 1, 1);
    } else {
      // 4 cheerful idle bounce
      bodyRef.current.position.y = Math.abs(Math.sin(t * 2.8)) * 0.05;
      bodyRef.current.rotation.z = Math.sin(t * 2.8) * 0.045;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 6);
      bodyRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group>
      {/* Ground Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.44, 18]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Pure Living 3D Clay/Wood Numeral Body per NPC */}

        {/* Si 1 -> Number 1 */}
        {npcId === 'si1' && (
          <group>
            {/* Vertical Stem */}
            <mesh position={[0, 0.61, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.145, 0.82, 8, 18]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Top-Left Angled Serif Flag */}
            <mesh position={[-0.12, 0.98, 0]} rotation={[0, 0, 0.78]} castShadow>
              <capsuleGeometry args={[0.115, 0.24, 8, 14]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Sturdy Base Pedestal Bar */}
            <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
              <capsuleGeometry args={[0.115, 0.42, 8, 14]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.74} bumpMap={woodBump} bumpScale={0.014} />
            </mesh>
            {/* Signature Green Explorer Cap on Top of 1 */}
            <group position={[0, 1.18, 0]} rotation={[0, 0, -0.14]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.21, 0.23, 0.1, 18]} />
                <meshStandardMaterial color={profile.hatColor} roughness={0.78} bumpMap={woodBump} bumpScale={0.014} />
              </mesh>
              <mesh position={[0.11, 0.03, 0.16]} rotation={[0.4, 0, 0]}>
                <sphereGeometry args={[0.05, 10, 8]} />
                <meshStandardMaterial color="#FDE047" roughness={0.5} />
              </mesh>
            </group>
          </group>
        )}

        {/* Penjaga Menara -> Number 2 */}
        {npcId === 'penjaga_menara' && (
          <group>
            <mesh geometry={twoArchGeo} castShadow receiveShadow>
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Rounded Endcap at start of 2 */}
            <mesh position={[-0.22, 0.86, 0]} castShadow>
              <sphereGeometry args={[0.125, 14, 12]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Bottom Horizontal Bar of 2 */}
            <mesh position={[0.02, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
              <capsuleGeometry args={[0.125, 0.44, 8, 16]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.74} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Signature Scholar Mortarboard Cap on Crest of 2 */}
            <group position={[0.02, 1.18, 0]}>
              <mesh geometry={gradHatGeo} castShadow>
                <meshStandardMaterial color={profile.hatColor} roughness={0.78} />
              </mesh>
              <mesh position={[0.19, -0.04, 0.14]}>
                <sphereGeometry args={[0.038, 8, 8]} />
                <meshStandardMaterial color="#FACC15" roughness={0.28} metalness={0.72} />
              </mesh>
            </group>
          </group>
        )}

        {/* Pedagang Pasar -> Number 4 */}
        {npcId === 'pedagang_pasar' && (
          <group>
            {/* Right Vertical Pillar of 4 */}
            <mesh position={[0.14, 0.61, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.125, 0.82, 8, 16]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Horizontal Crossbar of 4 */}
            <mesh position={[0.01, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
              <capsuleGeometry args={[0.125, 0.46, 8, 16]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Angled Left Strut of 4 */}
            <mesh position={[-0.04, 0.77, 0]} rotation={[0, 0, -0.56]} castShadow receiveShadow>
              <capsuleGeometry args={[0.12, 0.56, 8, 16]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Signature Market Hat Perched on Apex of 4 */}
            <group position={[0.14, 1.15, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.3, 0.34, 0.06, 18]} />
                <meshStandardMaterial color={profile.hatColor} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.1, 0]} castShadow>
                <sphereGeometry args={[0.17, 14, 12]} />
                <meshStandardMaterial color="#FFFBEB" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.175, 0.022, 8, 18]} />
                <meshStandardMaterial color="#F43F5E" roughness={0.7} />
              </mesh>
            </group>
          </group>
        )}

        {/* Arsiparis -> Number 8 */}
        {npcId === 'arsiparis' && (
          <group>
            {/* Lower Loop of 8 */}
            <mesh position={[0, 0.36, 0]} scale={[1.0, 0.96, 1.0]} castShadow receiveShadow>
              <torusGeometry args={[0.24, 0.135, 18, 36]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Upper Loop of 8 */}
            <mesh position={[0, 0.84, 0]} scale={[0.98, 0.98, 1.0]} castShadow receiveShadow>
              <torusGeometry args={[0.2, 0.135, 18, 36]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.72} bumpMap={clayBump} bumpScale={0.015} />
            </mesh>
            {/* Signature Archivist Wizard Hat on Top of 8 */}
            <group position={[0, 1.16, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.28, 0.32, 0.055, 18]} />
                <meshStandardMaterial color={profile.hatColor} roughness={0.55} />
              </mesh>
              <mesh geometry={wizardRoofGeo} position={[0, 0.02, 0]} castShadow>
                <meshStandardMaterial color={profile.hatColor} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.4, 0]}>
                <sphereGeometry args={[0.045, 10, 8]} />
                <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.76} />
              </mesh>
            </group>
          </group>
        )}

        {/* Si 9 -> Number 9 */}
        {npcId === 'si9' && (
          <group>
            {/* Upper Ring of 9 */}
            <mesh position={[0, 0.84, 0]} scale={[0.98, 1.02, 1.0]} castShadow receiveShadow>
              <torusGeometry args={[0.22, 0.135, 18, 36]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.7} bumpMap={clayBump} bumpScale={0.014} />
            </mesh>
            {/* Sweeping Tail of 9 */}
            <mesh geometry={nineTailGeo} castShadow receiveShadow>
              <meshStandardMaterial color={profile.bodyColor} roughness={0.7} bumpMap={clayBump} bumpScale={0.014} />
            </mesh>
            <mesh position={[-0.21, 0.21, 0]} castShadow>
              <sphereGeometry args={[0.132, 14, 12]} />
              <meshStandardMaterial color={profile.bodyColor} roughness={0.7} bumpMap={clayBump} bumpScale={0.014} />
            </mesh>
            {/* Floating Golden Halo & Brass Crown */}
            <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.46, 0.036, 12, 28]} />
              <meshStandardMaterial color="#FACC15" roughness={0.24} metalness={0.76} />
            </mesh>
            <mesh position={[0, 1.24, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.15, 0.15, 12]} />
              <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.78} />
            </mesh>
            {/* Crystal Brooch on Tail Curve */}
            <mesh position={[0.24, 0.52, 0.13]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshPhysicalMaterial
                color="#BAE6FD"
                emissive="#38BDF8"
                emissiveIntensity={0.65}
                roughness={0.14}
                clearcoat={1.0}
                clearcoatRoughness={0.08}
              />
            </mesh>
          </group>
        )}

        {/* Glossy Clearcoated Eyes + Catchlights on Every Numeral */}
        <group position={[-face.eyeX, face.eyeY, face.eyeZ]}>
          <mesh ref={leftEyeRef}>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshPhysicalMaterial
              color="#0F172A"
              roughness={0.06}
              metalness={0.05}
              clearcoat={1.0}
              clearcoatRoughness={0.05}
            />
          </mesh>
          <mesh position={[0.015, 0.016, 0.032]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={1.25} />
          </mesh>
        </group>
        <group position={[face.eyeX, face.eyeY, face.eyeZ]}>
          <mesh ref={rightEyeRef}>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshPhysicalMaterial
              color="#0F172A"
              roughness={0.06}
              metalness={0.05}
              clearcoat={1.0}
              clearcoatRoughness={0.05}
            />
          </mesh>
          <mesh position={[0.015, 0.016, 0.032]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={1.25} />
          </mesh>
        </group>

        {/* Rosy Clay Blush Cheeks + Warm Smile */}
        {[-face.blushX, face.blushX].map((cx, i) => (
          <mesh key={i} position={[cx, face.blushY, face.blushZ]} scale={[1.15, 0.78, 0.6]}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, face.smileY, face.smileZ]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.044, 0.013, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Distinct, lively living-numeral NPC character with pure clay/wood digit silhouette,
 * expressive blinking eyes, smooth look-at Si 0, gentle wandering around home post,
 * close-range nameplate, and quest marker.
 */
export function NpcCharacter3D({
  npcId,
  marker,
  playerPosRef,
  npcPosMapRef,
  isTalking,
  onClick,
}: NpcCharacterProps) {
  const profile = NPC_PROFILES[npcId];
  const rootRef = useRef<THREE.Group>(null);
  const markerRef = useRef<THREE.Group>(null);
  const rng = useMemo(() => seededRandom(profile.homePos[0] * 3.1 + profile.homePos[2] * 1.7), [profile.homePos]);

  const curPos = useRef(new THREE.Vector3(...profile.homePos));
  const wanderTarget = useRef(new THREE.Vector3(...profile.homePos));
  const wanderWait = useRef(1.2 + rng() * 2.5);
  const curYaw = useRef(Math.atan2(-profile.homePos[0], -profile.homePos[2]));
  const showNameRef = useRef(false);
  const [showName, setShowName] = useState(false);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = playerPosRef.current;

    const distToPlayer = Math.hypot(p.x - curPos.current.x, p.z - curPos.current.z);
    const near = distToPlayer < 5.0;

    if (near !== showNameRef.current) {
      showNameRef.current = near;
      setShowName(near);
    }

    // Wandering strictly inside r < 1.8 talking zone when player is far & not talking
    if (!isTalking && !near) {
      wanderWait.current -= dt;
      if (wanderWait.current <= 0) {
        const ang = rng() * Math.PI * 2;
        const maxOffset = Math.min(0.6, DISTRICT_ZONES.npcMaxRadius * 0.34);
        const rad = 0.2 + rng() * maxOffset;
        wanderTarget.current.set(
          profile.homePos[0] + Math.cos(ang) * rad,
          profile.homePos[1],
          profile.homePos[2] + Math.sin(ang) * rad
        );
        wanderWait.current = 3.2 + rng() * 3.5;
      }
      const dx = wanderTarget.current.x - curPos.current.x;
      const dz = wanderTarget.current.z - curPos.current.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.12) {
        const step = Math.min(d, dt * 0.85);
        curPos.current.x += (dx / d) * step;
        curPos.current.z += (dz / d) * step;
        const targetYaw = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(targetYaw - curYaw.current), Math.cos(targetYaw - curYaw.current));
        curYaw.current += diff * Math.min(1, dt * 4.0);
      }
    } else {
      // Smoothly turn toward Si 0 when close or talking
      const targetYaw = Math.atan2(p.x - curPos.current.x, p.z - curPos.current.z);
      const diff = Math.atan2(Math.sin(targetYaw - curYaw.current), Math.cos(targetYaw - curYaw.current));
      curYaw.current += diff * Math.min(1, dt * 6.0);
    }

    npcPosMapRef.current[npcId].copy(curPos.current);

    if (rootRef.current) {
      rootRef.current.position.set(curPos.current.x, curPos.current.y, curPos.current.z);
      rootRef.current.rotation.y = curYaw.current;
    }

    if (markerRef.current) {
      markerRef.current.position.y = 1.98 + Math.sin(t * 3.8) * 0.1;
      _tmpVec.copy(state.camera.position);
      markerRef.current.lookAt(_tmpVec);
    }
  });

  return (
    <group
      ref={rootRef}
      position={profile.homePos}
      scale={MAP_SCALES.npc}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <NpcVisualModel npcId={npcId} isTalking={isTalking} isNear={showName} />

      {/* Quest Marker (! = new quest/duel, ? = in progress) */}
      {marker !== 'none' && (
        <group ref={markerRef} position={[0, 2.02, 0]}>
          <mesh>
            <circleGeometry args={[0.24, 16]} />
            <meshStandardMaterial
              color={marker === 'new' ? '#FACC15' : '#38BDF8'}
              emissive={marker === 'new' ? '#F59E0B' : '#0EA5E9'}
              emissiveIntensity={1.25}
              roughness={0.3}
            />
          </mesh>
          <Html center distanceFactor={14} style={{ pointerEvents: 'none' }}>
            <span className="font-display font-bold text-slate-950 text-base leading-none select-none">
              {marker === 'new' ? '!' : '?'}
            </span>
          </Html>
        </group>
      )}

      {/* Small Nameplate shown ONLY when Si 0 is close */}
      {showName && !isTalking && (
        <Html position={[0, 1.72, 0]} center distanceFactor={13} style={{ pointerEvents: 'none' }}>
          <div className="rounded-full bg-slate-900/80 border border-amber-200/60 px-2.5 py-0.5 text-[11px] font-bold text-amber-50 whitespace-nowrap shadow">
            {profile.displayName}
          </div>
        </Html>
      )}
    </group>
  );
}
