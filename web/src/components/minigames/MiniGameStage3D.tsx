import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AtmosphereRig } from '../three/AtmosphereRig';
import { StylizedWater } from '../three/StylizedWater';
import { Si0Mascot3D } from '../three/Si0Mascot3D';
import { IslandMound, ToySubmarine3D } from '../three/CozyProps';
import { SafeText } from '../three/SafeText';
import {
  createPizzaSliceGeometry,
  createRoundedBoxGeometry,
  createStorybookRoofGeometry,
  createToyCarBodyGeometry,
} from '../three/proceduralShapes';
import { getClayBumpMap, getWoodGrainBumpMap } from '../three/proceduralTextures';
import { normalizeMathText } from '../../utils/questionNormalize';
import type { DistrictSlug, MathQuestion } from '../../types/game';

interface MiniGameStage3DProps {
  minigameId: string;
  districtSlug: DistrictSlug;
  question: MathQuestion;
  solvedCount: number;
  status: 'idle' | 'correct' | 'wrong';
  elevatorDialValue: number;
  locked?: boolean;
  onSelectAnswer: (val: number) => void;
}

const DISTRICT_SKY: Record<DistrictSlug, { top: string; horizon: string; floor: string }> = {
  desa_angka: { top: '#38BDF8', horizon: '#BAE6FD', floor: '#4ADE80' },
  menara_logika: { top: '#A78BFA', horizon: '#FEF3C7', floor: '#DDD6FE' },
  teluk_geometri: { top: '#0284C7', horizon: '#38BDF8', floor: '#FDE68A' },
  pasar_dunia_nyata: { top: '#FB923C', horizon: '#FEF3C7', floor: '#FEF3C7' },
};

function RoundedBox({
  size,
  color,
  roughness = 0.78,
  radius = 0.16,
  bevel = 0.045,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = false,
}: {
  size: [number, number, number];
  color: string;
  roughness?: number;
  radius?: number;
  bevel?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const [w, h, d] = size;
  const geo = useMemo(
    () => createRoundedBoxGeometry(w, h, d, radius, bevel),
    [w, h, d, radius, bevel]
  );
  const clayBump = useMemo(() => getClayBumpMap(), []);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return (
    <mesh
      geometry={geo}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <meshStandardMaterial color={color} roughness={roughness} bumpMap={clayBump} bumpScale={0.011} />
    </mesh>
  );
}

function ClickableBlock({
  position,
  color,
  label,
  size = [1.3, 0.9, 1.0],
  onClick,
}: {
  position: [number, number, number];
  color: string;
  label: string;
  size?: [number, number, number];
  onClick: () => void;
}) {
  const [w, h, d] = size;
  const geo = useMemo(
    () =>
      createRoundedBoxGeometry(
        w,
        h,
        d,
        Math.min(0.18, w * 0.2, d * 0.2),
        Math.min(0.045, h * 0.24)
      ),
    [w, h, d]
  );

  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  return (
    <group
      position={position}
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
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.7} bumpMap={woodBump} bumpScale={0.012} />
      </mesh>
      <SafeText
        position={[0, size[1] * 0.5 + 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.46}
        color="#FFFBEB"
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </SafeText>
    </group>
  );
}

function MiniGameCameraRig({ minigameId }: { minigameId: string }) {
  useFrame((state) => {
    if (minigameId === 'clock_tower') {
      state.camera.position.set(0, 4.1, 10.6);
      state.camera.lookAt(0, 1.55, -0.4);
    } else if (minigameId === 'shape_submarine') {
      state.camera.position.set(0, 4.35, 10.4);
      state.camera.lookAt(0, 1.35, -0.2);
    } else {
      state.camera.position.set(0, 4.4, 10.2);
      state.camera.lookAt(0, 1.2, 0);
    }
  });
  return null;
}

function ShapeMesh({ slug, color }: { slug: string; color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 1.05;
  });

  return (
    <group ref={ref}>
      {slug === 'lingkaran' ? (
        // Flat 2D disc facing camera so it is unmistakably a circle, not a sphere
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.12, 32]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : slug === 'segitiga' ? (
        // Flat 2D equilateral triangle plaque facing camera
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.12, 3]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : slug === 'persegi' ? (
        // Flat 2D square tile
        <mesh castShadow>
          <boxGeometry args={[0.84, 0.84, 0.12]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : slug === 'persegi_panjang' ? (
        // Flat 2D rectangle tile
        <mesh castShadow>
          <boxGeometry args={[1.18, 0.6, 0.12]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : slug === 'bola' ? (
        <mesh castShadow>
          <sphereGeometry args={[0.52, 24, 18]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ) : slug === 'tabung' ? (
        <mesh castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.96, 24]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ) : slug === 'kerucut' ? (
        <mesh castShadow>
          <coneGeometry args={[0.52, 1.0, 24]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ) : slug === 'limas' ? (
        <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.58, 0.96, 4]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : slug === 'balok' ? (
        <mesh rotation={[0.22, 0.4, 0]} castShadow>
          <boxGeometry args={[1.12, 0.6, 0.68]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ) : (
        <mesh rotation={[0.25, 0.45, 0]} castShadow>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      )}
    </group>
  );
}

function ToyCarStageMesh() {
  const carGeo = useMemo(() => createToyCarBodyGeometry(), []);
  useEffect(() => {
    return () => {
      carGeo.dispose();
    };
  }, [carGeo]);

  return (
    <group>
      <mesh geometry={carGeo} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.65} />
      </mesh>
      {/* Wheels */}
      {[-0.48, 0.48].map((wx, wi) =>
        [-0.5, 0.5].map((wz, wj) => (
          <mesh key={`${wi}-${wj}`} position={[wx, -0.26, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.14, 14]} />
            <meshStandardMaterial color="#1E293B" roughness={0.8} />
          </mesh>
        ))
      )}
      {/* Headlights */}
      {[-0.32, 0.32].map((hx, idx) => (
        <mesh key={idx} position={[hx, -0.02, -0.94]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function ClockTowerStageProp({
  hour,
  minute,
}: {
  hour: number;
  minute: number;
}) {
  const roofGeo = useMemo(() => createStorybookRoofGeometry(2.1, 1.25, 22), []);
  useEffect(() => {
    return () => {
      roofGeo.dispose();
    };
  }, [roofGeo]);

  return (
    <group>
      <RoundedBox size={[3.2, 3.1, 1.25]} color="#0284C7" position={[0, 1.55, -0.8]} radius={0.28} bevel={0.07} />
      <mesh geometry={roofGeo} position={[0, 3.05, -0.8]} castShadow>
        <meshStandardMaterial color="#FB923C" roughness={0.72} />
      </mesh>
      <mesh position={[0, 4.35, -0.8]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.76} />
      </mesh>
      <mesh position={[0, 1.78, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.32, 1.32, 0.14, 32]} />
        <meshStandardMaterial color="#FFFBEB" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.78, -0.08]}>
        <torusGeometry args={[1.34, 0.08, 12, 36]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.74} />
      </mesh>
      {Array.from({ length: 12 }).map((_, hi) => {
        const ang = (hi / 12) * Math.PI * 2;
        return (
          <mesh
            key={hi}
            position={[Math.sin(ang) * 1.08, 1.78 + Math.cos(ang) * 1.08, -0.06]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.048, 0.048, 0.04, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.78, 0.06]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#D97706" roughness={0.4} metalness={0.35} />
      </mesh>
      {/* Clock Hands */}
      <group
        position={[0, 1.78, -0.02]}
        rotation={[0, 0, -THREE.MathUtils.degToRad(((hour % 12) + minute / 60) * 30)]}
      >
        <mesh position={[0, 0.3, 0]}>
          <capsuleGeometry args={[0.065, 0.56, 6, 10]} />
          <meshStandardMaterial color="#FB923C" roughness={0.55} />
        </mesh>
      </group>
      <group
        position={[0, 1.78, 0.04]}
        rotation={[0, 0, -THREE.MathUtils.degToRad(minute * 6)]}
      >
        <mesh position={[0, 0.45, 0]}>
          <capsuleGeometry args={[0.045, 0.86, 6, 10]} />
          <meshStandardMaterial color="#0284C7" roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

function FractionPizzaStage({ denominator, numerator }: { denominator: number; numerator: number }) {
  const denom = Math.max(1, denominator);
  const gap = denom > 1 ? 0.07 : 0;
  const sliceAngle = Math.max(0.25, (Math.PI * 2) / denom - gap);
  const sliceGeo = useMemo(() => createPizzaSliceGeometry(1.58, sliceAngle, 0.16), [sliceAngle]);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      sliceGeo.dispose();
    };
  }, [sliceGeo]);

  return (
    <group>
      {/* Wooden Pizza Peel Board */}
      <mesh position={[0, 0.08, 0.2]} castShadow receiveShadow>
        <cylinderGeometry args={[2.06, 2.16, 0.16, 32]} />
        <meshStandardMaterial color="#B45309" roughness={0.8} bumpMap={woodBump} bumpScale={0.015} />
      </mesh>
      {/* Baked Golden Outer Crust Ring */}
      <mesh position={[0, 0.21, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.64, 0.14, 12, 36]} />
        <meshStandardMaterial color="#D97706" roughness={0.78} />
      </mesh>
      {/* True Wedge Pizza Slices */}
      {Array.from({ length: denom }).map((_, i) => {
        const topped = i < numerator;
        const ang = (i / denom) * Math.PI * 2 + gap * 0.5;
        return (
          <group
            key={i}
            rotation={[0, -ang, 0]}
            position={[0, topped ? 0.24 : 0.17, 0.2]}
          >
            <mesh geometry={sliceGeo} castShadow>
              <meshStandardMaterial color={topped ? '#EF4444' : '#FEF3C7'} roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function MiniGameStage3D({
  minigameId,
  districtSlug,
  question,
  solvedCount,
  status,
  elevatorDialValue,
  locked = false,
  onSelectAnswer: rawOnSelectAnswer,
}: MiniGameStage3DProps) {
  const [hoveredSubGate, setHoveredSubGate] = useState<number | null>(null);
  const onSelectAnswer = (val: number) => {
    if (!locked) rawOnSelectAnswer(val);
  };
  const sky = DISTRICT_SKY[districtSlug];
  const mascotMood = status === 'correct' ? 'happy' : status === 'wrong' ? 'thinking' : 'idle';
  const p = question.payload;
  const choices = question.choices;

  const isWaterStage =
    minigameId === 'bridge_crossing' ||
    minigameId === 'number_line_frog' ||
    minigameId === 'fair_share_penguins' ||
    minigameId === 'shape_submarine';

  const subTiltYaw = hoveredSubGate === 0 ? 0.34 : hoveredSubGate === 2 ? -0.34 : 0;

  return (
    <>
      <MiniGameCameraRig minigameId={minigameId} />
      <AtmosphereRig overrideSkyTop={sky.top} overrideSkyHorizon={sky.horizon} />

      {/* Ground / Water Base */}
      {isWaterStage ? (
        <StylizedWater
          y={minigameId === 'shape_submarine' ? -0.55 : -0.35}
          size={90}
          islands={[{ x: 0, z: 0, radius: minigameId === 'shape_submarine' ? 6.5 : 5.0 }]}
        />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <planeGeometry args={[48, 48]} />
          <meshStandardMaterial color={sky.floor} roughness={0.88} />
        </mesh>
      )}

      {/* District 1: Bridge Crossing */}
      {minigameId === 'bridge_crossing' && (
        <group>
          <IslandMound
            position={[-6.0, 0.55, 0]}
            radius={3.8}
            height={1.15}
            topColor="#4ADE80"
            rimColor="#FDE68A"
            seed={2.1}
          />
          <IslandMound
            position={[6.0, 0.55, 0]}
            radius={3.8}
            height={1.15}
            topColor="#4ADE80"
            rimColor="#FDE68A"
            seed={4.3}
          />
          {Array.from({ length: solvedCount }).map((_, idx) => (
            <RoundedBox
              key={idx}
              position={[-2.5 + idx * 1.25, 0.45, 0]}
              size={[1.12, 0.22, 1.88]}
              color="#D97706"
              radius={0.14}
              bevel={0.04}
            />
          ))}
          <SafeText position={[0, 2.35, -2.0]} fontSize={0.72} color="#7C2D12">
            {String(p.expression ?? question.prompt_text)}
          </SafeText>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.15, 0.55, 2.5]}
              color="#B45309"
              label={String(val)}
              size={[1.5, 0.28, 1.05]}
              onClick={() => onSelectAnswer(val)}
            />
          ))}
          <Si0Mascot3D
            position={[-4.0 + solvedCount * 1.25, 0.55, 0]}
            mood={mascotMood}
            clickable={false}
          />
        </group>
      )}

      {/* District 1: Math Builder */}
      {minigameId === 'math_builder' && (
        <group>
          <RoundedBox
            position={[0, 0.22, -0.5]}
            size={[6.6, 0.44, 2.2]}
            color="#B45309"
            radius={0.22}
            bevel={0.06}
            receiveShadow
          />
          <RoundedBox
            position={[1.7, 1.5, -0.5]}
            size={[1.12, 2.2, 1.12]}
            color="#FEF3C7"
            radius={0.18}
            bevel={0.05}
          />
          <SafeText position={[1.7, 2.95, -0.5]} fontSize={0.5} color="#7C2D12">
            {`Target: ${Number(p.target_value ?? 10)}`}
          </SafeText>
          <RoundedBox
            position={[-1.4, 1.1, -0.5]}
            size={[1.12, 1.3, 1.12]}
            color="#D97706"
            radius={0.18}
            bevel={0.05}
          />
          <SafeText position={[-1.4, 2.4, -0.5]} fontSize={0.46} color="#065F46">
            {`Ada: ${Number(p.starting_blocks ?? 4)} + ?`}
          </SafeText>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.0, 0.48, 2.2]}
              color="#FB923C"
              label={`+${val}`}
              onClick={() => onSelectAnswer(val)}
            />
          ))}
          <Si0Mascot3D position={[-3.8, 0, 0.8]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 1: Number Line Frog */}
      {minigameId === 'number_line_frog' && (
        <group>
          <mesh position={[0, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.14, 9.0, 8, 12]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          <SafeText position={[0, 2.3, -1.4]} fontSize={0.55} color="#064E3B">
            {`Awal: ${Number(p.start_pos ?? 0)} | Lompat ${
              Number(p.delta ?? 1) >= 0 ? `+${Number(p.delta ?? 1)}` : Number(p.delta ?? 1)
            }`}
          </SafeText>
          {/* Cute Rounded Frog */}
          <group position={[-3.5, 0.36, 0]}>
            <mesh scale={[1.15, 0.82, 1.0]} castShadow>
              <sphereGeometry args={[0.38, 18, 14]} />
              <meshStandardMaterial color="#22C55E" roughness={0.72} />
            </mesh>
            {[-0.14, 0.14].map((ez, i) => (
              <group key={i} position={[0.16, 0.3, ez]}>
                <mesh>
                  <sphereGeometry args={[0.1, 10, 10]} />
                  <meshStandardMaterial color="#FFFBEB" />
                </mesh>
                <mesh position={[0.05, 0.01, 0]}>
                  <sphereGeometry args={[0.05, 8, 8]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
              </group>
            ))}
          </group>
          {choices.map((val, i) => (
            <group
              key={val}
              position={[-0.6 + i * 2.1, 0.14, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectAnswer(val);
              }}
            >
              <mesh castShadow>
                <cylinderGeometry args={[0.78, 0.82, 0.18, 24]} />
                <meshStandardMaterial color="#4ADE80" roughness={0.76} />
              </mesh>
              <SafeText position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.5} color="#0F172A">
                {String(val)}
              </SafeText>
            </group>
          ))}
          <Si0Mascot3D position={[-4.4, 0.2, -1.6]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 1: Number Parking */}
      {minigameId === 'number_parking' && (
        <group>
          <RoundedBox
            position={[0, 0.05, 0.2]}
            size={[9.4, 0.16, 6.0]}
            color="#E2E8F0"
            radius={0.42}
            bevel={0.05}
            castShadow={false}
            receiveShadow
          />
          <group position={[0, 0.52, 2.2]}>
            <ToyCarStageMesh />
            <SafeText position={[0, 0.92, 0]} fontSize={0.48} color="#7C2D12">
              {String(p.car_label ?? '?')}
            </SafeText>
          </group>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.2, 0.18, -1.35]}
              color="#B45309"
              label={String(val)}
              size={[1.6, 0.16, 2.1]}
              onClick={() => onSelectAnswer(val)}
            />
          ))}
          <Si0Mascot3D position={[-4.0, 0.08, 2.0]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 1: Fair Share Penguins */}
      {minigameId === 'fair_share_penguins' && (
        <group>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[5.2, 5.6, 0.55, 28]} />
            <meshStandardMaterial color="#F0F9FF" roughness={0.84} />
          </mesh>
          <SafeText position={[0, 2.4, -1.5]} fontSize={0.56} color="#0C4A6E">
            {`${Number(p.total_fish ?? 8)} Ikan : ${Number(p.penguin_count ?? 2)} Penguin`}
          </SafeText>
          {Array.from({ length: Math.min(Number(p.penguin_count ?? 2), 6) }).map((_, i, arr) => (
            <group key={i} position={[(i - (arr.length - 1) * 0.5) * 1.4, 0.55, -0.2]}>
              <mesh castShadow>
                <capsuleGeometry args={[0.28, 0.5, 8, 14]} />
                <meshStandardMaterial color="#1E293B" roughness={0.74} />
              </mesh>
              <mesh position={[0, -0.04, 0.16]}>
                <sphereGeometry args={[0.21, 14, 12]} />
                <meshStandardMaterial color="#FFFBEB" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.25, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.07, 0.14, 10]} />
                <meshStandardMaterial color="#FB923C" roughness={0.65} />
              </mesh>
            </group>
          ))}
          <Si0Mascot3D position={[-3.6, 0.3, 1.3]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Balance Scale */}
      {minigameId === 'balance_scale' && (
        <group>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.52, 2.2, 20]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.22, 0]}>
            <sphereGeometry args={[0.24, 14, 12]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.45} metalness={0.3} />
          </mesh>
          <group
            position={[0, 2.2, 0]}
            rotation={[
              0,
              0,
              THREE.MathUtils.degToRad(
                status === 'correct'
                  ? 0
                  : Math.max(-16, Math.min(16, (Number(p.left_total ?? 10) - Number(p.right_known_total ?? 4)) * 2.2))
              ),
            ]}
          >
            <RoundedBox size={[5.4, 0.22, 0.34]} color="#7C3AED" radius={0.1} bevel={0.04} />
            {[-2.3, 2.3].map((px, idx) => (
              <group key={idx} position={[px, 0.18, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[1.0, 0.78, 0.18, 24]} />
                  <meshStandardMaterial color="#FEF3C7" roughness={0.76} />
                </mesh>
                <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.96, 0.06, 10, 24]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.5} />
                </mesh>
              </group>
            ))}
          </group>
          <SafeText position={[0, 3.45, -0.5]} fontSize={0.58} color="#4C1D95">
            {String(p.equation_display ?? '')}
          </SafeText>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 1.85, 0.42, 2.5]}
              color="#10B981"
              label={String(val)}
              size={[0.88, 0.72, 0.88]}
              onClick={() => onSelectAnswer(val)}
            />
          ))}
          <Si0Mascot3D position={[-4.0, 0, 1.4]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Place Value Elevator */}
      {minigameId === 'place_value_elevator' && (
        <group>
          {[-1.15, 1.15].map((rx) => (
            <mesh key={rx} position={[rx, 2.4, -0.4]} castShadow>
              <cylinderGeometry args={[0.11, 0.13, 4.8, 12]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.78} />
            </mesh>
          ))}
          <RoundedBox position={[0, 4.82, -0.4]} size={[2.75, 0.24, 0.4]} color="#DDD6FE" radius={0.1} bevel={0.04} />
          <group
            position={[
              0,
              0.75 + Math.min(1, elevatorDialValue / (p.allow_hundreds ? 1000 : 100)) * 2.9,
              -0.4,
            ]}
          >
            <RoundedBox size={[2.0, 1.35, 1.35]} color="#7C3AED" radius={0.22} bevel={0.06} />
            <SafeText position={[0, 0, 0.72]} fontSize={0.44} color="#FEF08A">
              {`Lantai ${elevatorDialValue}`}
            </SafeText>
          </group>
          <SafeText position={[0, 4.35, -0.4]} fontSize={0.46} color="#4C1D95">
            {p.allow_hundreds
              ? `${Number(p.hundreds ?? 0)} Ratusan + ${Number(p.tens ?? 0)} Puluhan + ${Number(p.ones ?? 0)} Satuan`
              : `${Number(p.tens ?? 0)} Puluhan + ${Number(p.ones ?? 0)} Satuan`}
          </SafeText>
          <Si0Mascot3D position={[-3.3, 0, 1.0]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Pattern Train (Full Toy Locomotive + Coupled Carriages on Wooden Railway) */}
      {minigameId === 'pattern_train' && (() => {
        const seqLabels = (p.sequence_labels as string[]) ?? [];
        const seqCols = (p.sequence_colors as string[]) ?? [];
        const totalUnits = seqLabels.length + 1; // 1 locomotive + N carriages
        const spacing = Math.min(1.75, 9.6 / Math.max(1, totalUnits));
        const trackWidth = Math.max(9.8, totalUnits * spacing + 2.4);
        const sleeperCount = Math.floor(trackWidth / 0.62);
        const startX = -((totalUnits - 1) * 0.5) * spacing;
        return (
          <group>
            {/* Gravel Railway Ballast Bed */}
            <RoundedBox
              position={[0, 0.04, 0]}
              size={[trackWidth, 0.12, 1.65]}
              color="#CBD5E1"
              radius={0.18}
              bevel={0.03}
              castShadow={false}
              receiveShadow
            />
            {/* Wooden Sleepers */}
            {Array.from({ length: sleeperCount }).map((_, si) => {
              const sx = (si / Math.max(1, sleeperCount - 1) - 0.5) * (trackWidth - 0.7);
              return (
                <RoundedBox
                  key={`sl-${si}`}
                  position={[sx, 0.11, 0]}
                  size={[0.2, 0.06, 1.38]}
                  color="#78350F"
                  radius={0.04}
                  bevel={0.015}
                  castShadow={false}
                  receiveShadow
                />
              );
            })}
            {/* Dual Steel Rails */}
            {[-0.44, 0.44].map((rz, ri) => (
              <mesh key={`rl-${ri}`} position={[0, 0.16, rz]} rotation={[0, 0, Math.PI / 2]} receiveShadow>
                <cylinderGeometry args={[0.032, 0.032, trackWidth - 0.3, 10]} />
                <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.76} />
              </mesh>
            ))}

            {/* Lead Toy Locomotive facing Left (-X) pulling the carriages */}
            <group position={[startX, 0.5, 0]}>
              <RoundedBox position={[0, -0.04, 0]} size={[1.44, 0.16, 1.06]} color="#7C2D12" radius={0.1} bevel={0.03} />
              <mesh position={[-0.78, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <coneGeometry args={[0.28, 0.28, 4]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.26} metalness={0.74} />
              </mesh>
              <mesh position={[-0.22, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <capsuleGeometry args={[0.3, 0.56, 8, 16]} />
                <meshStandardMaterial color="#F97316" roughness={0.68} />
              </mesh>
              <RoundedBox position={[0.36, 0.38, 0]} size={[0.64, 0.72, 0.94]} color="#EA580C" radius={0.12} bevel={0.035} />
              <mesh position={[0.36, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <capsuleGeometry args={[0.1, 0.88, 6, 12]} />
                <meshStandardMaterial color="#FFFBEB" roughness={0.72} />
              </mesh>
              {/* Smokestack & Steam Puffs */}
              <mesh position={[-0.38, 0.68, 0]} castShadow>
                <cylinderGeometry args={[0.15, 0.1, 0.36, 14]} />
                <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.55} />
              </mesh>
              <mesh position={[-0.32, 1.02, 0]}>
                <sphereGeometry args={[0.14, 10, 8]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.9} transparent opacity={0.85} />
              </mesh>
              <mesh position={[-0.12, 1.24, 0]}>
                <sphereGeometry args={[0.18, 10, 8]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.9} transparent opacity={0.75} />
              </mesh>
              {/* Front Headlight */}
              <mesh position={[-0.7, 0.28, 0]}>
                <sphereGeometry args={[0.12, 10, 10]} />
                <meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={1.1} />
              </mesh>
              {[-0.42, 0.42].map((wx, wi) =>
                [-0.46, 0.46].map((wz, wj) => (
                  <mesh key={`${wi}-${wj}`} position={[wx, -0.18, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.16, 0.16, 0.1, 12]} />
                    <meshStandardMaterial color="#78350F" roughness={0.8} />
                  </mesh>
                ))
              )}
            </group>

            {/* Coupled Pattern Carriages */}
            {seqLabels.map((lbl, idx) => {
              const x = startX + (idx + 1) * spacing;
              const isMystery = lbl === '?';
              const carColor = isMystery ? '#FEF08A' : (seqCols[idx] ?? '#A78BFA');
              return (
                <group key={idx} position={[x, 0.5, 0]}>
                  {/* Brass Coupler to previous car */}
                  <mesh position={[-spacing * 0.5, -0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.045, 0.045, spacing * 0.55, 8]} />
                    <meshStandardMaterial color="#F59E0B" roughness={0.26} metalness={0.74} />
                  </mesh>
                  <RoundedBox position={[0, -0.04, 0]} size={[1.34, 0.14, 1.04]} color="#7C2D12" radius={0.1} bevel={0.03} />
                  <RoundedBox
                    position={[0, 0.34, 0]}
                    size={[1.28, 0.68, 0.96]}
                    color={carColor}
                    radius={0.16}
                    bevel={0.045}
                  />
                  <mesh position={[0, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.38, 0.38, 1.16, 14, 1, false, 0, Math.PI]} />
                    <meshStandardMaterial color={isMystery ? '#FDE047' : '#FFFBEB'} roughness={0.74} />
                  </mesh>
                  {[-0.36, 0.36].map((wx, wi) =>
                    [-0.46, 0.46].map((wz, wj) => (
                      <mesh key={`${wi}-${wj}`} position={[wx, -0.18, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                        <cylinderGeometry args={[0.16, 0.16, 0.1, 12]} />
                        <meshStandardMaterial color="#78350F" roughness={0.8} />
                      </mesh>
                    ))
                  )}
                  <SafeText
                    position={[0, 0.34, 0.52]}
                    fontSize={0.48}
                    color={isMystery ? '#7C2D12' : '#0F172A'}
                  >
                    {String(lbl)}
                  </SafeText>
                </group>
              );
            })}
            <Si0Mascot3D position={[-4.6, 0.1, 1.8]} mood={mascotMood} clickable={false} />
          </group>
        );
      })()}

      {/* District 2: Vault Decoder */}
      {minigameId === 'vault_decoder' && (
        <group>
          <RoundedBox
            position={[-1.3, 1.35, -0.4]}
            size={[2.7, 2.7, 2.0]}
            color="#7C3AED"
            radius={0.3}
            bevel={0.08}
          />
          <group position={[-1.3, 1.25, 0.68]}>
            <mesh castShadow>
              <torusGeometry args={[0.48, 0.12, 14, 28]} />
              <meshStandardMaterial color="#FACC15" roughness={0.42} metalness={0.35} />
            </mesh>
            {[0, 1].map((sp) => (
              <mesh key={sp} rotation={[0, 0, (sp * Math.PI) / 2]}>
                <capsuleGeometry args={[0.055, 0.84, 6, 8]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.42} metalness={0.35} />
              </mesh>
            ))}
          </group>
          <SafeText position={[2.0, 1.8, -0.2]} maxWidth={4.2} fontSize={0.36} color="#4C1D95">
            {((p.clues as string[]) ?? ['Kode Brankas']).join('\n')}
          </SafeText>
          <Si0Mascot3D position={[2.3, 0, 1.6]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 3: Shape Submarine (Full Underwater Lagoon + Piloted Submarine + Ring Gates) */}
      {minigameId === 'shape_submarine' && (
        <group>
          {/* Sandy seabed cove beneath the shallow lagoon */}
          <mesh position={[0, -0.78, -0.5]} receiveShadow>
            <cylinderGeometry args={[7.2, 7.8, 0.48, 32]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.9} />
          </mesh>
          {/* Stylized Coral & Seaweed accents around lagoon edges */}
          {[
            { pos: [-4.8, -0.25, -2.5] as [number, number, number], col: '#FB7185', h: 0.9 },
            { pos: [4.9, -0.25, -2.2] as [number, number, number], col: '#34D399', h: 1.0 },
            { pos: [-4.2, -0.25, 1.4] as [number, number, number], col: '#FBBF24', h: 0.75 },
            { pos: [4.4, -0.25, 1.6] as [number, number, number], col: '#A78BFA', h: 0.85 },
          ].map((c, idx) => (
            <group key={idx} position={c.pos}>
              <mesh position={[0, c.h * 0.4, 0]} castShadow>
                <capsuleGeometry args={[0.16, c.h, 6, 10]} />
                <meshStandardMaterial color={c.col} roughness={0.78} />
              </mesh>
              <mesh position={[0.18, c.h * 0.28, 0.1]} rotation={[0, 0, -0.5]}>
                <capsuleGeometry args={[0.11, c.h * 0.55, 6, 10]} />
                <meshStandardMaterial color={c.col} roughness={0.78} />
              </mesh>
            </group>
          ))}

          {/* Full Detailed ToySubmarine3D piloted by Si 0 facing the shape gates */}
          <ToySubmarine3D
            position={[0, 0.75, 2.55]}
            rotationY={Math.PI * 0.5}
            scale={1.1}
            showSi0Pilot
            showBubbles
            diveSurge={status === 'correct'}
            tiltYaw={subTiltYaw}
          />

          {/* 3 Interactive Ring Gates */}
          {((p.options as { answer_id?: number; shape_slug?: string; label?: string; color_hex?: string }[]) ?? []).map(
            (opt, i, arr) => (
              <group
                key={opt.answer_id ?? i}
                position={[(i - (arr.length - 1) * 0.5) * 2.85, 1.62, -1.65]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectAnswer(Number(opt.answer_id ?? i));
                }}
                onPointerOver={() => {
                  setHoveredSubGate(i);
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  setHoveredSubGate(null);
                  document.body.style.cursor = 'auto';
                }}
              >
                <mesh>
                  <torusGeometry args={[1.02, 0.12, 14, 32]} />
                  <meshStandardMaterial
                    color={hoveredSubGate === i ? '#FACC15' : '#FEF3C7'}
                    emissive={hoveredSubGate === i ? '#F59E0B' : '#000000'}
                    emissiveIntensity={hoveredSubGate === i ? 0.55 : 0}
                    roughness={0.5}
                  />
                </mesh>
                <ShapeMesh slug={String(opt.shape_slug ?? 'kubus')} color={String(opt.color_hex ?? '#FB923C')} />
                <SafeText position={[0, -1.32, 0]} fontSize={0.34} color="#FFFBEB">
                  {String(opt.label ?? '')}
                </SafeText>
              </group>
            )
          )}
        </group>
      )}

      {/* District 3: Math Launch */}
      {minigameId === 'math_launch' && (
        <group>
          <mesh position={[0, 0.7, 2.7]} rotation={[-1.1, 0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.36, 1.35, 18]} />
            <meshStandardMaterial color="#0284C7" roughness={0.66} />
          </mesh>
          <SafeText position={[0, 3.25, -1.6]} maxWidth={7.2} fontSize={0.46} color="#0C4A6E">
            {normalizeMathText(String(p.expression ?? '?'))}
          </SafeText>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.35, 1.4, -1.6]}
              color="#38BDF8"
              label={String(val)}
              size={[1.4, 1.4, 0.6]}
              onClick={() => onSelectAnswer(val)}
            />
          ))}
          <Si0Mascot3D position={[-2.6, 0, 2.2]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 3: Clock Tower (compact height so roof cap is never clipped by top HUD) */}
      {minigameId === 'clock_tower' && (
        <group>
          <ClockTowerStageProp hour={Number(p.target_hour ?? 3)} minute={Number(p.target_minute ?? 0)} />
          <Si0Mascot3D position={[-3.2, 0, 1.1]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 3: Measurement Garden */}
      {minigameId === 'measurement_garden' && (
        <group>
          <RoundedBox position={[-1.9, 2.0, -0.5]} size={[0.52, 4.0, 0.2]} color="#FDE68A" radius={0.12} bevel={0.04} />
          <mesh position={[0, 0.22, -0.5]} castShadow>
            <cylinderGeometry args={[0.42, 0.3, 0.44, 16]} />
            <meshStandardMaterial color="#EA580C" roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.28, -0.5]} castShadow>
            <capsuleGeometry args={[0.14, 1.9, 8, 12]} />
            <meshStandardMaterial color="#65A30D" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.45, -0.5]} castShadow>
            <sphereGeometry args={[0.56, 18, 14]} />
            <meshStandardMaterial color="#22C55E" roughness={0.8} />
          </mesh>
          <Si0Mascot3D position={[-3.6, 0, 1.2]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Ice Cream Shop */}
      {minigameId === 'ice_cream_shop' && (
        <group>
          <RoundedBox
            position={[0, 0.65, 0]}
            size={[6.2, 1.3, 1.8]}
            color="#FB923C"
            radius={0.24}
            bevel={0.06}
            receiveShadow
          />
          {[-2.8, 2.8].map((px) => (
            <mesh key={px} position={[px, 2.25, -0.2]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 2.2, 12]} />
              <meshStandardMaterial color="#92400E" roughness={0.84} />
            </mesh>
          ))}
          {[-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7].map((ax, idx) => (
            <mesh key={idx} position={[ax, 3.35, -0.1]} rotation={[0.22, 0, 0]} castShadow>
              <capsuleGeometry args={[0.38, 1.65, 6, 10]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#F472B6' : '#FFFBEB'} roughness={0.72} />
            </mesh>
          ))}
          <mesh position={[0, 1.8, 0.2]} castShadow>
            <coneGeometry args={[0.42, 1.0, 18]} />
            <meshStandardMaterial color="#D97706" roughness={0.84} />
          </mesh>
          {((p.items as { flavor?: string; price?: number; color_hex?: string }[]) ?? []).map((it, idx) => (
            <mesh key={idx} position={[0, 2.35 + idx * 0.46, 0.2]} castShadow>
              <sphereGeometry args={[0.38 - idx * 0.03, 18, 14]} />
              <meshStandardMaterial color={String(it.color_hex ?? '#F472B6')} roughness={0.68} />
            </mesh>
          ))}
          <SafeText position={[-2.0, 2.3, 0.2]} maxWidth={2.5} fontSize={0.34} color="#7C2D12">
            {((p.items as { flavor?: string; price?: number }[]) ?? [])
              .map((it) => `${it.flavor}: ${it.price} Koin`)
              .join('\n')}
          </SafeText>
          <Si0Mascot3D position={[2.1, 0.85, -1.0]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Fraction Pizzeria */}
      {minigameId === 'fraction_pizzeria' && (
        <group>
          <FractionPizzaStage denominator={Number(p.denominator ?? 2)} numerator={Number(p.numerator ?? 1)} />
          <Si0Mascot3D position={[-3.2, 0, 0.8]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Mini Graph Zoo */}
      {minigameId === 'mini_graph_zoo' && (
        <group>
          <RoundedBox position={[0, 0.12, -0.5]} size={[7.8, 0.26, 2.0]} color="#B45309" radius={0.22} bevel={0.05} />
          {((p.bars as { animal?: string; count?: number; color_hex?: string }[]) ?? []).map((b, i, arr) => {
            const scaleVal = Math.max(1, Number(p.scale ?? 1));
            const h = Math.max(0.4, (Number(b.count ?? 1) / scaleVal) * 0.42);
            const x = (i - (arr.length - 1) * 0.5) * 1.9;
            return (
              <group key={i} position={[x, 0.24, -0.5]}>
                <RoundedBox
                  position={[0, h * 0.5, 0]}
                  size={[0.92, h, 0.92]}
                  color={String(b.color_hex ?? '#FB923C')}
                  radius={0.16}
                  bevel={0.04}
                />
                <SafeText position={[0, 0.1, 1.0]} fontSize={0.34} color="#7C2D12">
                  {String(b.animal ?? '')}
                </SafeText>
              </group>
            );
          })}
          <Si0Mascot3D position={[-4.0, 0, 1.5]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Jump Pad Math */}
      {minigameId === 'jump_pad_math' && (
        <group>
          <SafeText position={[0, 3.0, -1.5]} fontSize={0.62} color="#7C2D12">
            {String(p.expression ?? '?')}
          </SafeText>
          {choices.map((val, i) => {
            const cols = ['#FB923C', '#F472B6', '#38BDF8', '#4ADE80'];
            return (
              <group
                key={val}
                position={[(i - (choices.length - 1) * 0.5) * 2.2, 0.24, -0.3]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectAnswer(val);
                }}
              >
                <mesh castShadow>
                  <cylinderGeometry args={[0.82, 0.82, 0.2, 24]} />
                  <meshStandardMaterial color={cols[i % cols.length]} roughness={0.66} />
                </mesh>
                <SafeText position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.5} color="#FFFBEB">
                  {String(val)}
                </SafeText>
              </group>
            );
          })}
          <Si0Mascot3D position={[0, 0, 2.2]} mood={mascotMood} clickable={false} />
        </group>
      )}
    </>
  );
}
