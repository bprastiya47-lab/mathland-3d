import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { AtmosphereRig } from '../three/AtmosphereRig';
import { StylizedWater } from '../three/StylizedWater';
import { Si0Mascot3D } from '../three/Si0Mascot3D';
import type { DistrictSlug, MathQuestion } from '../../types/game';

interface MiniGameStage3DProps {
  minigameId: string;
  districtSlug: DistrictSlug;
  question: MathQuestion;
  solvedCount: number;
  status: 'idle' | 'correct' | 'wrong';
  elevatorDialValue: number;
  onSelectAnswer: (val: number) => void;
}

const DISTRICT_SKY: Record<DistrictSlug, { top: string; horizon: string; floor: string }> = {
  desa_angka: { top: '#38BDF8', horizon: '#BAE6FD', floor: '#4ADE80' },
  menara_logika: { top: '#A78BFA', horizon: '#FEF3C7', floor: '#DDD6FE' },
  teluk_geometri: { top: '#0284C7', horizon: '#38BDF8', floor: '#FDE68A' },
  pasar_dunia_nyata: { top: '#FB923C', horizon: '#FEF3C7', floor: '#FEF3C7' },
};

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
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.76} />
      </mesh>
      <Text
        position={[0, size[1] * 0.5 + 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.46}
        color="#FFFBEB"
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
}

function ShapeMesh({ slug, color }: { slug: string; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 1.1;
  });

  return (
    <mesh ref={ref} castShadow>
      {slug === 'lingkaran' ? (
        <cylinderGeometry args={[0.56, 0.56, 0.14, 28]} />
      ) : slug === 'segitiga' ? (
        <coneGeometry args={[0.58, 0.85, 3]} />
      ) : slug === 'persegi' ? (
        <boxGeometry args={[0.82, 0.82, 0.16]} />
      ) : slug === 'persegi_panjang' ? (
        <boxGeometry args={[1.15, 0.6, 0.16]} />
      ) : slug === 'bola' ? (
        <sphereGeometry args={[0.5, 24, 18]} />
      ) : slug === 'tabung' ? (
        <cylinderGeometry args={[0.42, 0.42, 0.96, 24]} />
      ) : slug === 'kerucut' ? (
        <coneGeometry args={[0.5, 1.0, 20]} />
      ) : slug === 'limas' ? (
        <coneGeometry args={[0.56, 0.95, 4]} />
      ) : slug === 'balok' ? (
        <boxGeometry args={[1.1, 0.62, 0.68]} />
      ) : (
        <boxGeometry args={[0.82, 0.82, 0.82]} />
      )}
      <meshStandardMaterial color={color} roughness={0.68} />
    </mesh>
  );
}

export function MiniGameStage3D({
  minigameId,
  districtSlug,
  question,
  solvedCount,
  status,
  elevatorDialValue,
  onSelectAnswer,
}: MiniGameStage3DProps) {
  const sky = DISTRICT_SKY[districtSlug];
  const mascotMood = status === 'correct' ? 'happy' : status === 'wrong' ? 'thinking' : 'idle';
  const p = question.payload;
  const choices = question.choices;

  const isWaterStage =
    minigameId === 'bridge_crossing' ||
    minigameId === 'number_line_frog' ||
    minigameId === 'fair_share_penguins' ||
    minigameId === 'shape_submarine';

  return (
    <>
      <AtmosphereRig overrideSkyTop={sky.top} overrideSkyHorizon={sky.horizon} />

      {/* Ground / Water Base */}
      {isWaterStage ? (
        <StylizedWater y={-0.35} size={90} islands={[{ x: 0, z: 0, radius: 5.0 }]} />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <planeGeometry args={[48, 48]} />
          <meshStandardMaterial color={sky.floor} roughness={0.88} />
        </mesh>
      )}

      {/* District 1: Bridge Crossing */}
      {minigameId === 'bridge_crossing' && (
        <group>
          {[-5.2, 5.2].map((x) => (
            <mesh key={x} position={[x, 0, 0]} receiveShadow castShadow>
              <boxGeometry args={[4.2, 1.1, 6.8]} />
              <meshStandardMaterial color="#4ADE80" roughness={0.86} />
            </mesh>
          ))}
          {Array.from({ length: solvedCount }).map((_, idx) => (
            <mesh key={idx} position={[-2.5 + idx * 1.25, 0.45, 0]} castShadow>
              <boxGeometry args={[1.1, 0.22, 1.85]} />
              <meshStandardMaterial color="#D97706" roughness={0.8} />
            </mesh>
          ))}
          <Text position={[0, 2.35, -2.0]} fontSize={0.72} color="#7C2D12">
            {String(p.expression ?? question.prompt_text)}
          </Text>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.15, 0.55, 2.5]}
              color="#B45309"
              label={String(val)}
              size={[1.5, 0.26, 1.05]}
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
          <mesh position={[0, 0.22, -0.5]} castShadow receiveShadow>
            <boxGeometry args={[6.6, 0.44, 2.2]} />
            <meshStandardMaterial color="#B45309" roughness={0.84} />
          </mesh>
          <mesh position={[1.7, 1.5, -0.5]} castShadow>
            <boxGeometry args={[1.1, 2.2, 1.1]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.74} />
          </mesh>
          <Text position={[1.7, 2.95, -0.5]} fontSize={0.5} color="#7C2D12">
            {`Target: ${Number(p.target_value ?? 10)}`}
          </Text>
          <mesh position={[-1.4, 1.1, -0.5]} castShadow>
            <boxGeometry args={[1.1, 1.3, 1.1]} />
            <meshStandardMaterial color="#D97706" roughness={0.78} />
          </mesh>
          <Text position={[-1.4, 2.4, -0.5]} fontSize={0.46} color="#065F46">
            {`Ada: ${Number(p.starting_blocks ?? 4)} + ?`}
          </Text>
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
          <mesh position={[0, 0.05, 0]} castShadow>
            <boxGeometry args={[9.2, 0.16, 0.36]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          <Text position={[0, 2.3, -1.4]} fontSize={0.55} color="#064E3B">
            {`Awal: ${Number(p.start_pos ?? 0)} | Lompat ${
              Number(p.delta ?? 1) >= 0 ? `+${Number(p.delta ?? 1)}` : Number(p.delta ?? 1)
            }`}
          </Text>
          <mesh position={[-3.5, 0.42, 0]} castShadow>
            <sphereGeometry args={[0.4, 18, 14]} />
            <meshStandardMaterial color="#22C55E" roughness={0.72} />
          </mesh>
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
              <Text position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.5} color="#0F172A">
                {String(val)}
              </Text>
            </group>
          ))}
          <Si0Mascot3D position={[-4.4, 0.2, -1.6]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 1: Number Parking */}
      {minigameId === 'number_parking' && (
        <group>
          <mesh position={[0, 0.05, 0.2]} receiveShadow>
            <boxGeometry args={[9.4, 0.14, 6.0]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.9} />
          </mesh>
          <group position={[0, 0.42, 2.2]}>
            <mesh castShadow>
              <boxGeometry args={[1.25, 0.52, 1.85]} />
              <meshStandardMaterial color="#FB923C" roughness={0.72} />
            </mesh>
            <Text position={[0, 0.72, 0]} fontSize={0.48} color="#7C2D12">
              {String(p.car_label ?? '?')}
            </Text>
          </group>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 2.2, 0.18, -1.35]}
              color="#B45309"
              label={String(val)}
              size={[1.6, 0.14, 2.1]}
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
          <Text position={[0, 2.4, -1.5]} fontSize={0.56} color="#0C4A6E">
            {`${Number(p.total_fish ?? 8)} Ikan : ${Number(p.penguin_count ?? 2)} Penguin`}
          </Text>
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
            </group>
          ))}
          <Si0Mascot3D position={[-3.6, 0.3, 1.3]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Balance Scale */}
      {minigameId === 'balance_scale' && (
        <group>
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.52, 2.2, 18]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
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
            <mesh castShadow>
              <boxGeometry args={[5.4, 0.22, 0.34]} />
              <meshStandardMaterial color="#7C3AED" roughness={0.72} />
            </mesh>
            {[-2.3, 2.3].map((px, idx) => (
              <mesh key={idx} position={[px, 0.18, 0]} castShadow>
                <cylinderGeometry args={[1.0, 0.78, 0.18, 22]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.76} />
              </mesh>
            ))}
          </group>
          <Text position={[0, 3.45, -0.5]} fontSize={0.58} color="#4C1D95">
            {String(p.equation_display ?? '')}
          </Text>
          {choices.map((val, i) => (
            <ClickableBlock
              key={val}
              position={[(i - (choices.length - 1) * 0.5) * 1.85, 0.42, 2.5]}
              color="#10B981"
              label={String(val)}
              size={[0.85, 0.72, 0.85]}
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
              <boxGeometry args={[0.24, 4.8, 0.24]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.78} />
            </mesh>
          ))}
          <group
            position={[
              0,
              0.75 + Math.min(1, elevatorDialValue / (p.allow_hundreds ? 1000 : 100)) * 2.9,
              -0.4,
            ]}
          >
            <mesh castShadow>
              <boxGeometry args={[2.0, 1.35, 1.35]} />
              <meshStandardMaterial color="#7C3AED" roughness={0.74} />
            </mesh>
            <Text position={[0, 0, 0.72]} fontSize={0.44} color="#FEF08A">
              {`Lantai ${elevatorDialValue}`}
            </Text>
          </group>
          <Text position={[0, 4.35, -0.4]} fontSize={0.46} color="#4C1D95">
            {p.allow_hundreds
              ? `${Number(p.hundreds ?? 0)} Ratusan + ${Number(p.tens ?? 0)} Puluhan + ${Number(p.ones ?? 0)} Satuan`
              : `${Number(p.tens ?? 0)} Puluhan + ${Number(p.ones ?? 0)} Satuan`}
          </Text>
          <Si0Mascot3D position={[-3.3, 0, 1.0]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Pattern Train */}
      {minigameId === 'pattern_train' && (
        <group>
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[13.5, 0.14, 1.3]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          {((p.sequence_labels as string[]) ?? []).map((lbl, idx, arr) => {
            const cols = (p.sequence_colors as string[]) ?? [];
            const x = (idx - (arr.length - 1) * 0.5) * 1.7;
            return (
              <group key={idx} position={[x, 0.62, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[1.35, 0.9, 1.0]} />
                  <meshStandardMaterial color={cols[idx] ?? '#A78BFA'} roughness={0.74} />
                </mesh>
                <Text position={[0, 0, 0.54]} fontSize={0.48} color="#FFFBEB">
                  {String(lbl)}
                </Text>
              </group>
            );
          })}
          <Si0Mascot3D position={[-4.5, 0, 1.8]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 2: Vault Decoder */}
      {minigameId === 'vault_decoder' && (
        <group>
          <mesh position={[-1.3, 1.35, -0.4]} castShadow>
            <boxGeometry args={[2.7, 2.7, 2.0]} />
            <meshStandardMaterial color="#7C3AED" roughness={0.72} />
          </mesh>
          <mesh position={[-1.3, 1.25, 0.68]} castShadow>
            <torusGeometry args={[0.45, 0.14, 14, 28]} />
            <meshStandardMaterial color="#FACC15" roughness={0.45} metalness={0.35} />
          </mesh>
          <Text position={[2.0, 1.8, -0.2]} maxWidth={4.2} fontSize={0.36} color="#4C1D95">
            {((p.clues as string[]) ?? ['Kode Brankas']).join('\n')}
          </Text>
          <Si0Mascot3D position={[2.3, 0, 1.6]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 3: Shape Submarine */}
      {minigameId === 'shape_submarine' && (
        <group>
          <mesh position={[0, 1.0, 2.8]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.5, 1.2, 10, 18]} />
            <meshStandardMaterial color="#FDE047" roughness={0.62} />
          </mesh>
          {((p.options as { answer_id?: number; shape_slug?: string; label?: string; color_hex?: string }[]) ?? []).map(
            (opt, i, arr) => (
              <group
                key={opt.answer_id ?? i}
                position={[(i - (arr.length - 1) * 0.5) * 2.8, 1.5, -1.6]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectAnswer(Number(opt.answer_id ?? i));
                }}
              >
                <mesh>
                  <torusGeometry args={[1.0, 0.12, 14, 32]} />
                  <meshStandardMaterial color="#FEF3C7" roughness={0.55} />
                </mesh>
                <ShapeMesh slug={String(opt.shape_slug ?? 'kubus')} color={String(opt.color_hex ?? '#FB923C')} />
                <Text position={[0, -1.3, 0]} fontSize={0.36} color="#FFFBEB">
                  {String(opt.label ?? '')}
                </Text>
              </group>
            )
          )}
        </group>
      )}

      {/* District 3: Math Launch */}
      {minigameId === 'math_launch' && (
        <group>
          <mesh position={[0, 0.7, 2.7]} rotation={[-1.1, 0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.36, 1.35, 16]} />
            <meshStandardMaterial color="#0284C7" roughness={0.66} />
          </mesh>
          <Text position={[0, 3.25, -1.6]} fontSize={0.56} color="#0C4A6E">
            {String(p.expression ?? '?')}
          </Text>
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

      {/* District 3: Clock Tower */}
      {minigameId === 'clock_tower' && (
        <group>
          <mesh position={[0, 2.1, -0.8]} castShadow>
            <boxGeometry args={[3.6, 4.2, 1.3]} />
            <meshStandardMaterial color="#0284C7" roughness={0.78} />
          </mesh>
          <mesh position={[0, 2.35, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.55, 1.55, 0.14, 32]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.68} />
          </mesh>
          {/* Clock Hands */}
          <group
            position={[0, 2.35, 0.04]}
            rotation={[
              0,
              0,
              -THREE.MathUtils.degToRad(
                ((Number(p.target_hour ?? 3) % 12) + Number(p.target_minute ?? 0) / 60) * 30
              ),
            ]}
          >
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[0.15, 0.78, 0.08]} />
              <meshStandardMaterial color="#FB923C" />
            </mesh>
          </group>
          <group
            position={[0, 2.35, 0.1]}
            rotation={[0, 0, -THREE.MathUtils.degToRad(Number(p.target_minute ?? 0) * 6)]}
          >
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[0.1, 1.15, 0.08]} />
              <meshStandardMaterial color="#0284C7" />
            </mesh>
          </group>
          <Si0Mascot3D position={[-3.3, 0, 1.1]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 3: Measurement Garden */}
      {minigameId === 'measurement_garden' && (
        <group>
          <mesh position={[-1.9, 2.0, -0.5]} castShadow>
            <boxGeometry args={[0.5, 4.0, 0.18]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.2, -0.5]} castShadow>
            <cylinderGeometry args={[0.15, 0.18, 2.4, 14]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.4, -0.5]} castShadow>
            <sphereGeometry args={[0.55, 18, 14]} />
            <meshStandardMaterial color="#22C55E" roughness={0.8} />
          </mesh>
          <Text position={[1.8, 2.8, -0.5]} fontSize={0.44} color="#0C4A6E">
            {`${String(p.plant_name ?? 'Pohon')}: ${Number(p.primary_height ?? 5)} ${String(p.unit_label ?? 'cm')}`}
          </Text>
          <Si0Mascot3D position={[-3.6, 0, 1.2]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Ice Cream Shop */}
      {minigameId === 'ice_cream_shop' && (
        <group>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.2, 1.3, 1.8]} />
            <meshStandardMaterial color="#FB923C" roughness={0.78} />
          </mesh>
          <mesh position={[0, 3.4, -0.2]} castShadow>
            <boxGeometry args={[6.8, 0.42, 2.4]} />
            <meshStandardMaterial color="#F472B6" roughness={0.74} />
          </mesh>
          <mesh position={[0, 1.8, 0.2]} castShadow>
            <coneGeometry args={[0.42, 1.0, 16]} />
            <meshStandardMaterial color="#D97706" roughness={0.84} />
          </mesh>
          {((p.items as { flavor?: string; price?: number; color_hex?: string }[]) ?? []).map((it, idx) => (
            <mesh key={idx} position={[0, 2.35 + idx * 0.46, 0.2]} castShadow>
              <sphereGeometry args={[0.38 - idx * 0.03, 18, 14]} />
              <meshStandardMaterial color={String(it.color_hex ?? '#F472B6')} roughness={0.68} />
            </mesh>
          ))}
          <Text position={[-2.0, 2.3, 0.2]} maxWidth={2.5} fontSize={0.34} color="#7C2D12">
            {((p.items as { flavor?: string; price?: number }[]) ?? [])
              .map((it) => `${it.flavor}: ${it.price} Koin`)
              .join('\n')}
          </Text>
          <Si0Mascot3D position={[2.1, 0.85, -1.0]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Fraction Pizzeria */}
      {minigameId === 'fraction_pizzeria' && (
        <group>
          <mesh position={[0, 0.08, 0.2]} castShadow>
            <cylinderGeometry args={[2.0, 2.1, 0.16, 28]} />
            <meshStandardMaterial color="#B45309" roughness={0.82} />
          </mesh>
          {Array.from({ length: Math.max(1, Number(p.denominator ?? 2)) }).map((_, i, arr) => {
            const num = Number(p.numerator ?? 1);
            const topped = i < num;
            const ang = (i / arr.length) * Math.PI * 2;
            return (
              <group key={i} rotation={[0, ang, 0]} position={[0, topped ? 0.36 : 0.2, 0.2]}>
                <mesh position={[0, 0, 0.82]} castShadow>
                  <boxGeometry args={[0.9, 0.16, 1.35]} />
                  <meshStandardMaterial color={topped ? '#EF4444' : '#FEF3C7'} roughness={0.72} />
                </mesh>
              </group>
            );
          })}
          <Text position={[0, 2.25, -1.2]} fontSize={0.5} color="#7C2D12">
            {`${Number(p.numerator ?? 1)} potong dari ${Number(p.denominator ?? 2)} potong`}
          </Text>
          <Si0Mascot3D position={[-3.2, 0, 0.8]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Mini Graph Zoo */}
      {minigameId === 'mini_graph_zoo' && (
        <group>
          <mesh position={[0, 0.12, -0.5]} castShadow>
            <boxGeometry args={[7.8, 0.24, 2.0]} />
            <meshStandardMaterial color="#B45309" roughness={0.82} />
          </mesh>
          {((p.bars as { animal?: string; count?: number; color_hex?: string }[]) ?? []).map((b, i, arr) => {
            const scaleVal = Math.max(1, Number(p.scale ?? 1));
            const h = Math.max(0.4, (Number(b.count ?? 1) / scaleVal) * 0.42);
            const x = (i - (arr.length - 1) * 0.5) * 1.9;
            return (
              <group key={i} position={[x, 0.24, -0.5]}>
                <mesh position={[0, h * 0.5, 0]} castShadow>
                  <boxGeometry args={[0.92, h, 0.92]} />
                  <meshStandardMaterial color={String(b.color_hex ?? '#FB923C')} roughness={0.74} />
                </mesh>
                <Text position={[0, h + 0.35, 0]} fontSize={0.44} color="#0F172A">
                  {String(b.count ?? 0)}
                </Text>
                <Text position={[0, 0.1, 1.0]} fontSize={0.34} color="#7C2D12">
                  {String(b.animal ?? '')}
                </Text>
              </group>
            );
          })}
          <Si0Mascot3D position={[-4.0, 0, 1.5]} mood={mascotMood} clickable={false} />
        </group>
      )}

      {/* District 4: Jump Pad Math */}
      {minigameId === 'jump_pad_math' && (
        <group>
          <Text position={[0, 3.0, -1.5]} fontSize={0.62} color="#7C2D12">
            {String(p.expression ?? '?')}
          </Text>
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
                <Text position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.5} color="#FFFBEB">
                  {String(val)}
                </Text>
              </group>
            );
          })}
          <Si0Mascot3D position={[0, 0, 2.2]} mood={mascotMood} clickable={false} />
        </group>
      )}
    </>
  );
}
