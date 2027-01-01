import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ALL_PATH_CORRIDORS,
  CENTRAL_ISLAND,
  DISTRICT_CONFIGS,
  DISTRICT_ZONES,
  PLAYER_COLLIDER_RADIUS,
  STATIC_OBSTACLES,
  getIslandShapeRadius,
} from '../../world/islandNav';
import type { NpcId } from '../../types/game';

const NPC_IDS: NpcId[] = ['arsiparis', 'si1', 'penjaga_menara', 'si9', 'pedagang_pasar'];

export function useIsMapDebug(): boolean {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('debug') === 'map';
  }, []);
}

function createCirclePoints(cx: number, cz: number, r: number, segments = 48, seed?: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const rad = seed !== undefined ? getIslandShapeRadius(a, r, seed) : r;
    pts.push(new THREE.Vector3(cx + Math.cos(a) * rad, 0.12, cz + Math.sin(a) * rad));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/**
 * Debug overlay rendered only when `?debug=map` is in the URL.
 * Visualizes walkable island borders, district zones (r<1.8, r=3.6..4.6, r>4.8),
 * width-1.4 path corridors, static circular colliders, and live Si 0 + NPC colliders.
 */
export function MapDebugOverlay({
  playerPosRef,
  npcPosMapRef,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  npcPosMapRef: React.MutableRefObject<Record<NpcId, THREE.Vector3>>;
}) {
  const playerRingRef = useRef<THREE.Mesh>(null);
  const npcRingRefs = useRef<(THREE.Mesh | null)[]>([]);

  const lineMaterials = useMemo(
    () => ({
      walkBorder: new THREE.LineBasicMaterial({ color: '#38BDF8' }),
      npcZone: new THREE.LineBasicMaterial({ color: '#22C55E' }),
      clusterZone: new THREE.LineBasicMaterial({ color: '#A855F7' }),
      rimZone: new THREE.LineBasicMaterial({ color: '#F97316' }),
      pathEdge: new THREE.LineBasicMaterial({ color: '#FACC15' }),
    }),
    []
  );

  const lineObjects = useMemo(() => {
    const list: { key: string; line: THREE.Line }[] = [];

    const centralWalkGeo = createCirclePoints(
      CENTRAL_ISLAND.x,
      CENTRAL_ISLAND.z,
      CENTRAL_ISLAND.walkRadius,
      64,
      CENTRAL_ISLAND.seed
    );
    list.push({
      key: 'walk-central',
      line: new THREE.Line(centralWalkGeo, lineMaterials.walkBorder),
    });

    for (const d of DISTRICT_CONFIGS) {
      const walkGeo = createCirclePoints(d.pos[0], d.pos[2], d.walkRadius, 56, d.seed);
      const npcGeo = createCirclePoints(d.pos[0], d.pos[2], DISTRICT_ZONES.npcMaxRadius, 36);
      const clMinGeo = createCirclePoints(d.pos[0], d.pos[2], DISTRICT_ZONES.clusterMinRadius, 40);
      const rimGeo = createCirclePoints(d.pos[0], d.pos[2], DISTRICT_ZONES.rimMinRadius, 48);

      list.push({ key: `walk-${d.slug}`, line: new THREE.Line(walkGeo, lineMaterials.walkBorder) });
      list.push({ key: `npc-${d.slug}`, line: new THREE.Line(npcGeo, lineMaterials.npcZone) });
      list.push({ key: `cluster-${d.slug}`, line: new THREE.Line(clMinGeo, lineMaterials.clusterZone) });
      list.push({ key: `rim-${d.slug}`, line: new THREE.Line(rimGeo, lineMaterials.rimZone) });
    }

    return list;
  }, [lineMaterials]);

  useEffect(() => {
    return () => {
      lineObjects.forEach((o) => o.line.geometry.dispose());
      Object.values(lineMaterials).forEach((m) => m.dispose());
    };
  }, [lineObjects, lineMaterials]);

  useFrame(() => {
    if (playerRingRef.current) {
      playerRingRef.current.position.set(playerPosRef.current.x, 0.16, playerPosRef.current.z);
    }
    NPC_IDS.forEach((id, idx) => {
      const mesh = npcRingRefs.current[idx];
      const np = npcPosMapRef.current[id];
      if (mesh && np) {
        mesh.position.set(np.x, 0.16, np.z);
      }
    });
  });

  return (
    <group>
      {/* Walkable organic perimeters + District zone circles (r<1.8 green, r=3.6 purple, r=4.8 orange) */}
      {lineObjects.map((o) => (
        <primitive key={o.key} object={o.line} />
      ))}

      {/* Width 1.4 Path Corridors */}
      {ALL_PATH_CORRIDORS.map((c) => {
        const dx = c.end[0] - c.start[0];
        const dz = c.end[1] - c.start[1];
        const len = Math.hypot(dx, dz);
        const mx = (c.start[0] + c.end[0]) * 0.5;
        const mz = (c.start[1] + c.end[1]) * 0.5;
        const yaw = Math.atan2(dx, dz);
        return (
          <mesh
            key={c.id}
            position={[mx, 0.11, mz]}
            rotation={[-Math.PI / 2, 0, -yaw]}
          >
            <planeGeometry args={[c.halfWidth * 2, len]} />
            <meshBasicMaterial color="#FACC15" transparent opacity={0.38} depthWrite={false} />
          </mesh>
        );
      })}

      {/* Static Obstacle Colliders (Red Rings) */}
      {STATIC_OBSTACLES.map((obs, idx) => (
        <mesh
          key={obs.label ?? idx}
          position={[obs.x, 0.14, obs.z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[Math.max(0.05, obs.r - 0.06), obs.r, 28]} />
          <meshBasicMaterial color="#EF4444" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ))}

      {/* Live Si 0 Player Collider Ring (Cyan) */}
      <mesh ref={playerRingRef} position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[PLAYER_COLLIDER_RADIUS - 0.06, PLAYER_COLLIDER_RADIUS, 28]} />
        <meshBasicMaterial color="#06B6D4" transparent opacity={0.95} depthWrite={false} />
      </mesh>

      {/* Live NPC Collider Rings (Magenta) */}
      {NPC_IDS.map((id, idx) => (
        <mesh
          key={id}
          ref={(el) => {
            npcRingRefs.current[idx] = el;
          }}
          position={[0, 0.16, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.42, 0.48, 24]} />
          <meshBasicMaterial color="#EC4899" transparent opacity={0.92} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
