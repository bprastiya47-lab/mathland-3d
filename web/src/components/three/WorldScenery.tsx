import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import {
  ALL_PATH_CORRIDORS,
  CENTRAL_ISLAND,
  DISTRICT_CONFIGS,
  DISTRICT_FENCE_ARCS,
  DISTRICT_ZONES,
  TELUK_PIER,
  getIslandShapeRadius,
  isPointInsideObstacle,
  isPointOnPath,
  seededRandom,
} from '../../world/islandNav';
import {
  createBalloonEnvelopeGeometry,
  createBillowingSailGeometry,
  createBirdWingGeometry,
  createBlossomHeadGeometry,
  createBoatHullGeometry,
  createOrganicRockGeometry,
  createRoundedBoxGeometry,
  createStorybookRoofGeometry,
} from './proceduralShapes';
import {
  getFabricWeaveBumpMap,
  getStoneGrainBumpMap,
  getWoodGrainBumpMap,
} from './proceduralTextures';

function createSoftMountainGeometry(radius = 12, height = 10): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.15, 0),
    new THREE.Vector2(radius * 0.94, height * 0.22),
    new THREE.Vector2(radius * 0.68, height * 0.52),
    new THREE.Vector2(radius * 0.38, height * 0.8),
    new THREE.Vector2(radius * 0.16, height * 0.95),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const ridge = 1 + Math.sin(ang * 3 + 0.5) * 0.1 + Math.cos(ang * 5) * 0.05;
      pos.setX(i, x * ridge);
      pos.setZ(i, z * ridge);
      if (y > height * 0.15) {
        pos.setY(i, y + Math.sin(ang * 2) * 0.18);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Builds a lush multi-blade grass tuft geometry (4 fanned blades per clump)
 * so grass reads as soft rumpun rumput instead of single spiked cones.
 */
function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const blades = [
    { rx: 0.22, rz: 0.18, ry: 0.2, h: 0.28, ox: 0.03, oz: 0.02 },
    { rx: -0.25, rz: -0.14, ry: 1.4, h: 0.24, ox: -0.04, oz: 0.01 },
    { rx: 0.14, rz: -0.24, ry: 2.6, h: 0.31, ox: 0.01, oz: -0.04 },
    { rx: -0.16, rz: 0.2, ry: 3.9, h: 0.22, ox: -0.02, oz: 0.03 },
  ];
  const positions: number[] = [];
  const normals: number[] = [];

  for (const b of blades) {
    const g = new THREE.ConeGeometry(0.055, b.h, 4);
    g.translate(0, b.h * 0.5, 0);
    g.rotateX(b.rx);
    g.rotateZ(b.rz);
    g.rotateY(b.ry);
    g.translate(b.ox, 0, b.oz);
    const nonIdx = g.toNonIndexed();
    nonIdx.computeVertexNormals();
    const pos = nonIdx.attributes.position as THREE.BufferAttribute;
    const norm = nonIdx.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
    }
    g.dispose();
    nonIdx.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

/** Check whether an angle on an island faces a bridge corridor so walkways stay clean */
function isNearBridgeSector(ix: number, iz: number, ang: number): boolean {
  if (ix === 0 && iz === 0) {
    return DISTRICT_CONFIGS.some((d) => {
      const bAng = Math.atan2(d.pos[2], d.pos[0]);
      const diff = Math.abs(Math.atan2(Math.sin(ang - bAng), Math.cos(ang - bAng)));
      return diff < 0.34;
    });
  }
  const toCenter = Math.atan2(-iz, -ix);
  const diff = Math.abs(Math.atan2(Math.sin(ang - toCenter), Math.cos(ang - toCenter)));
  return diff < 0.42;
}

/**
 * Instanced wind-swaying grass tufts (rim r > 4.8) and pastel flowers (r < 4.75)
 * keeping paths, talking zones, and obstacles strictly clear.
 */
function WindFoliage({ isHigh }: { isHigh: boolean }) {
  const grassCount = isHigh ? 120 : 56;
  const flowerCount = isHigh ? 44 : 20;

  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const uTimeRef = useRef({ value: 0 });

  const tuftGeo = useMemo(() => buildGrassTuftGeometry(), []);
  const blossomGeo = useMemo(() => createBlossomHeadGeometry(0.14), []);

  const grassMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: '#4ADE80',
      roughness: 0.88,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = uTimeRef.current;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float hMask = clamp(position.y / 0.32, 0.0, 1.0);
        #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
          float phase = instPos.x * 0.45 + instPos.z * 0.38;
        #else
          float phase = 0.0;
        #endif
        transformed.x += sin(uWindTime * 2.1 + phase) * 0.075 * hMask;
        transformed.z += cos(uWindTime * 1.7 + phase * 1.2) * 0.05 * hMask;
        `
      );
    };
    return m;
  }, []);

  const flowerMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.72,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = uTimeRef.current;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
          float phase = instPos.x * 0.6 + instPos.z * 0.5;
        #else
          float phase = 0.0;
        #endif
        transformed.x += sin(uWindTime * 2.3 + phase) * 0.055;
        `
      );
    };
    return m;
  }, []);

  useEffect(() => {
    return () => {
      tuftGeo.dispose();
      blossomGeo.dispose();
      grassMat.dispose();
      flowerMat.dispose();
    };
  }, [tuftGeo, blossomGeo, grassMat, flowerMat]);

  useEffect(() => {
    const rng = seededRandom(101.7);
    const grassIslands = [
      {
        x: CENTRAL_ISLAND.x,
        z: CENTRAL_ISLAND.z,
        minR: 5.5,
        maxR: 6.35,
        seed: CENTRAL_ISLAND.seed,
        slug: 'central',
      },
      ...DISTRICT_CONFIGS.map((d) => ({
        x: d.pos[0],
        z: d.pos[2],
        minR: DISTRICT_ZONES.rimMinRadius + 0.05,
        maxR: d.radius - 0.25,
        seed: d.seed,
        slug: d.slug,
      })),
    ];

    if (grassRef.current) {
      let placed = 0;
      let attempt = 0;
      while (placed < grassCount && attempt < grassCount * 8) {
        const isl = grassIslands[attempt % grassIslands.length];
        const ang = rng() * Math.PI * 2;
        attempt++;
        if (isNearBridgeSector(isl.x, isl.z, ang)) continue;
        if (isl.slug === 'teluk_geometri' && Math.cos(ang - TELUK_PIER.pierAng) > 0.86) continue;
        const dist = isl.minR + rng() * (isl.maxR - isl.minR);
        const wx = isl.x + Math.cos(ang) * dist;
        const wz = isl.z + Math.sin(ang) * dist;
        if (isPointOnPath(wx, wz, 0.35) || isPointInsideObstacle(wx, wz, 0.4)) continue;
        _dummy.position.set(wx, 0.03, wz);
        _dummy.rotation.set(0, ang, 0);
        const s = 0.82 + rng() * 0.4;
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        grassRef.current.setMatrixAt(placed, _dummy.matrix);
        _color.setHSL(0.3 + ((placed % 5) - 2) * 0.02, 0.65, 0.52 + (placed % 3) * 0.05);
        grassRef.current.setColorAt(placed, _color);
        placed++;
      }
      grassRef.current.count = placed;
      grassRef.current.instanceMatrix.needsUpdate = true;
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
      grassRef.current.computeBoundingSphere();
    }

    const flowerIslands = [
      {
        x: CENTRAL_ISLAND.x,
        z: CENTRAL_ISLAND.z,
        minR: 4.8,
        maxR: 6.0,
        seed: CENTRAL_ISLAND.seed,
        slug: 'central',
      },
      ...DISTRICT_CONFIGS.map((d) => ({
        x: d.pos[0],
        z: d.pos[2],
        minR: 3.45,
        maxR: DISTRICT_ZONES.clusterMaxRadius + 0.1, // Strictly inside r < 4.8 rim
        seed: d.seed,
        slug: d.slug,
      })),
    ];

    if (flowerRef.current) {
      const palette = ['#F472B6', '#FACC15', '#FFFBEB', '#C084FC', '#FB923C'];
      let placed = 0;
      let attempt = 0;
      while (placed < flowerCount && attempt < flowerCount * 8) {
        const isl = flowerIslands[attempt % flowerIslands.length];
        const ang = rng() * Math.PI * 2;
        attempt++;
        if (isNearBridgeSector(isl.x, isl.z, ang)) continue;
        if (isl.slug === 'teluk_geometri' && Math.cos(ang - TELUK_PIER.pierAng) > 0.86) continue;
        const dist = isl.minR + rng() * (isl.maxR - isl.minR);
        const wx = isl.x + Math.cos(ang) * dist;
        const wz = isl.z + Math.sin(ang) * dist;
        if (isPointOnPath(wx, wz, 0.35) || isPointInsideObstacle(wx, wz, 0.45)) continue;
        _dummy.position.set(wx, 0.02, wz);
        _dummy.rotation.set(0, ang, 0);
        const s = 0.85 + rng() * 0.35;
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        flowerRef.current.setMatrixAt(placed, _dummy.matrix);
        _color.set(palette[placed % palette.length]);
        flowerRef.current.setColorAt(placed, _color);
        placed++;
      }
      flowerRef.current.count = placed;
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
      flowerRef.current.computeBoundingSphere();
    }
  }, [grassCount, flowerCount]);

  useFrame((state) => {
    uTimeRef.current.value = state.clock.elapsedTime;
  });

  return (
    <>
      <instancedMesh ref={grassRef} args={[tuftGeo, undefined, grassCount]} material={grassMat} />
      <instancedMesh ref={flowerRef} args={[blossomGeo, undefined, flowerCount]} material={flowerMat} />
    </>
  );
}

/** Instanced sculpted coastal river rocks along island outer rims (r > 4.8) & 1.4-wide stone path pavers */
function RocksAndPaths() {
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const pathsRef = useRef<THREE.InstancedMesh>(null);
  const rockCount = 28;
  const slabsPerPath = 5;
  const pathCount = ALL_PATH_CORRIDORS.length * slabsPerPath;

  const rockGeo = useMemo(() => createOrganicRockGeometry(0.46, 1.9), []);
  const cobbleGeo = useMemo(() => createRoundedBoxGeometry(1.12, 0.06, 0.72, 0.2, 0.022), []);
  const stoneBump = useMemo(() => getStoneGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      rockGeo.dispose();
      cobbleGeo.dispose();
    };
  }, [rockGeo, cobbleGeo]);

  useEffect(() => {
    const rng = seededRandom(204.3);
    const islands = [
      { x: CENTRAL_ISLAND.x, z: CENTRAL_ISLAND.z, minR: 6.55, maxR: 7.05, seed: CENTRAL_ISLAND.seed, slug: 'central' },
      ...DISTRICT_CONFIGS.map((d) => ({
        x: d.pos[0],
        z: d.pos[2],
        minR: DISTRICT_ZONES.rimMinRadius + 0.15,
        maxR: d.radius + 0.12,
        seed: d.seed,
        slug: d.slug,
      })),
    ];

    if (rocksRef.current) {
      let placed = 0;
      let attempt = 0;
      while (placed < rockCount && attempt < rockCount * 6) {
        const isl = islands[attempt % islands.length];
        const ang = attempt * 1.45 + isl.seed;
        attempt++;
        if (isNearBridgeSector(isl.x, isl.z, ang)) continue;
        if (isl.slug === 'teluk_geometri' && Math.cos(ang - TELUK_PIER.pierAng) > 0.85) continue;
        const baseDist = isl.minR + rng() * (isl.maxR - isl.minR);
        const r = getIslandShapeRadius(ang, baseDist, isl.seed);
        const wx = isl.x + Math.cos(ang) * r;
        const wz = isl.z + Math.sin(ang) * r;
        if (isPointOnPath(wx, wz, 0.4)) continue;
        _dummy.position.set(wx, -0.05, wz);
        _dummy.rotation.set(0.2 * (attempt % 3), ang, 0.1 * (attempt % 2));
        const sx = 0.48 + rng() * 0.42;
        const sy = 0.3 + rng() * 0.28;
        _dummy.scale.set(sx, sy, sx * 0.9);
        _dummy.updateMatrix();
        rocksRef.current.setMatrixAt(placed, _dummy.matrix);
        _color.set(placed % 2 === 0 ? '#94A3B8' : '#CBD5E1');
        rocksRef.current.setColorAt(placed, _color);
        placed++;
      }
      rocksRef.current.count = placed;
      rocksRef.current.instanceMatrix.needsUpdate = true;
      if (rocksRef.current.instanceColor) rocksRef.current.instanceColor.needsUpdate = true;
      rocksRef.current.computeBoundingSphere();
    }

    if (pathsRef.current) {
      let idx = 0;
      for (const corridor of ALL_PATH_CORRIDORS) {
        const dx = corridor.end[0] - corridor.start[0];
        const dz = corridor.end[1] - corridor.start[1];
        const yaw = Math.atan2(dx, dz);
        const slabWidth = corridor.halfWidth * 1.72; // ~1.2m inside 1.4m path
        for (let step = 0; step < slabsPerPath; step++) {
          if (idx >= pathCount) break;
          const t = (step + 0.5) / slabsPerPath;
          const px = corridor.start[0] + dx * t;
          const pz = corridor.start[1] + dz * t;
          _dummy.position.set(px, 0.032, pz);
          _dummy.rotation.set(0, yaw + (step % 2 === 0 ? 0.08 : -0.08), 0);
          _dummy.scale.set(slabWidth / 1.12, 1, 1);
          _dummy.updateMatrix();
          pathsRef.current.setMatrixAt(idx, _dummy.matrix);
          _color.set(step % 2 === 0 ? '#E2E8F0' : '#CBD5E1');
          pathsRef.current.setColorAt(idx, _color);
          idx++;
        }
      }
      pathsRef.current.count = idx;
      pathsRef.current.instanceMatrix.needsUpdate = true;
      if (pathsRef.current.instanceColor) pathsRef.current.instanceColor.needsUpdate = true;
      pathsRef.current.computeBoundingSphere();
    }
  }, [pathCount]);

  return (
    <>
      <instancedMesh ref={rocksRef} args={[rockGeo, undefined, rockCount]} receiveShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.92} bumpMap={stoneBump} bumpScale={0.028} />
      </instancedMesh>
      <instancedMesh ref={pathsRef} args={[cobbleGeo, undefined, pathCount]} receiveShadow>
        <meshStandardMaterial color="#E2E8F0" roughness={0.9} bumpMap={stoneBump} bumpScale={0.02} />
      </instancedMesh>
    </>
  );
}

/** Turned Wooden Fences driven strictly from DISTRICT_FENCE_ARCS (inside r < 4.8) */
function IslandFences() {
  const postsRef = useRef<THREE.InstancedMesh>(null);
  const capsRef = useRef<THREE.InstancedMesh>(null);
  const railsRef = useRef<THREE.InstancedMesh>(null);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  const totalPosts = DISTRICT_FENCE_ARCS.reduce((acc, arc) => acc + arc.posts.length, 0);
  const totalRails = DISTRICT_FENCE_ARCS.reduce(
    (acc, arc) => acc + Math.max(0, arc.posts.length - 1),
    0
  );

  useEffect(() => {
    if (!postsRef.current || !capsRef.current || !railsRef.current) return;
    let postIdx = 0;
    let railIdx = 0;
    for (const arc of DISTRICT_FENCE_ARCS) {
      for (const post of arc.posts) {
        _dummy.position.set(post.pos[0], post.pos[1], post.pos[2]);
        _dummy.rotation.set(0, post.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        postsRef.current.setMatrixAt(postIdx, _dummy.matrix);

        _dummy.position.set(post.pos[0], post.pos[1] + 0.34, post.pos[2]);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        capsRef.current.setMatrixAt(postIdx, _dummy.matrix);
        postIdx++;
      }

      for (let j = 0; j < arc.posts.length - 1; j++) {
        const a = new THREE.Vector3(...arc.posts[j].pos);
        const b = new THREE.Vector3(...arc.posts[j + 1].pos);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const dist = a.distanceTo(b);
        const yaw = Math.atan2(b.x - a.x, b.z - a.z);
        _dummy.position.set(mid.x, 0.44, mid.z);
        _dummy.rotation.set(Math.PI / 2, 0, -yaw);
        _dummy.scale.set(1, dist, 1);
        _dummy.updateMatrix();
        railsRef.current.setMatrixAt(railIdx++, _dummy.matrix);
      }
    }
    postsRef.current.count = postIdx;
    capsRef.current.count = postIdx;
    railsRef.current.count = railIdx;
    postsRef.current.instanceMatrix.needsUpdate = true;
    capsRef.current.instanceMatrix.needsUpdate = true;
    railsRef.current.instanceMatrix.needsUpdate = true;
    postsRef.current.computeBoundingSphere();
    capsRef.current.computeBoundingSphere();
    railsRef.current.computeBoundingSphere();
  }, []);

  return (
    <>
      <instancedMesh ref={postsRef} args={[undefined, undefined, totalPosts]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.64, 10]} />
        <meshStandardMaterial color="#92400E" roughness={0.86} bumpMap={woodBump} bumpScale={0.02} />
      </instancedMesh>
      <instancedMesh ref={capsRef} args={[undefined, undefined, totalPosts]} castShadow>
        <sphereGeometry args={[0.095, 10, 8]} />
        <meshStandardMaterial color="#B45309" roughness={0.82} bumpMap={woodBump} bumpScale={0.015} />
      </instancedMesh>
      <instancedMesh ref={railsRef} args={[undefined, undefined, totalRails]} castShadow>
        <cylinderGeometry args={[0.036, 0.036, 1, 8]} />
        <meshStandardMaterial color="#B45309" roughness={0.84} bumpMap={woodBump} bumpScale={0.018} />
      </instancedMesh>
    </>
  );
}

/** Flocking coastal gulls circling overhead with crescent wings */
function BirdFlock({ count = 10 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const wingGeo = useMemo(() => createBirdWingGeometry(), []);

  useEffect(() => {
    return () => {
      wingGeo.dispose();
    };
  }, [wingGeo]);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const orbitR = 16 + (i % 3) * 6;
      const speed = 0.24 + (i % 4) * 0.04;
      const ang = t * speed + i * 0.62;
      const x = Math.cos(ang) * orbitR;
      const z = Math.sin(ang) * orbitR * 0.82 - 4;
      const y = 10.5 + (i % 3) * 1.4 + Math.sin(t * 2.5 + i) * 0.4;
      const flap = Math.sin(t * 8.5 + i * 1.4) * 0.38;
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, -ang, flap);
      _dummy.scale.set(1.25, 1, 1.25);
      _dummy.updateMatrix();
      ref.current.setMatrixAt(i, _dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[wingGeo, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial color="#FFFBEB" roughness={0.75} />
    </instancedMesh>
  );
}

/** Daytime butterflies & nighttime glowing fireflies (InstancedMesh) */
function AmbientCritters({ isHigh }: { isHigh: boolean }) {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const count = isHigh ? 22 : 10;
  const ref = useRef<THREE.InstancedMesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const isl = i % 5 === 0 ? { x: 0, z: 0 } : { x: DISTRICT_CONFIGS[i % 4].pos[0], z: DISTRICT_CONFIGS[i % 4].pos[2] };
      const r = 1.8 + (i % 4) * 0.9;
      const a = t * (isNight ? 0.45 : 0.9) + i * 1.1;
      const x = isl.x + Math.cos(a) * r;
      const z = isl.z + Math.sin(a * 1.2) * r;
      const y = (isNight ? 1.2 : 0.95) + Math.sin(t * 3.0 + i) * 0.45;
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, a, Math.sin(t * 14 + i) * 0.5);
      const s = isNight ? 0.09 : 0.14;
      _dummy.scale.set(s, s * 0.5, s * 1.2);
      _dummy.updateMatrix();
      ref.current.setMatrixAt(i, _dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={isNight ? '#FDE047' : '#F472B6'}
        emissive={isNight ? '#FACC15' : '#000000'}
        emissiveIntensity={isNight ? 2.2 : 0}
        roughness={0.5}
      />
    </instancedMesh>
  );
}

/** Jumping colorful fish arcs around the bridges */
function JumpingFish() {
  const fishRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const spots: [number, number][] = [
    [-7.5, -1.5],
    [8.2, 2.2],
    [-2.5, 9.8],
  ];

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    spots.forEach(([sx, sz], i) => {
      const m = fishRefs[i].current;
      if (!m) return;
      const cycle = (t * 0.45 + i * 0.37) % 1.0;
      if (cycle < 0.32) {
        const p = cycle / 0.32;
        const x = sx + (p - 0.5) * 2.2;
        const y = -0.65 + Math.sin(p * Math.PI) * 1.55;
        m.visible = true;
        m.position.set(x, y, sz);
        m.rotation.z = (0.5 - p) * 1.8;
      } else {
        m.visible = false;
      }
    });
  });

  return (
    <>
      {spots.map((_, i) => (
        <mesh key={i} ref={fishRefs[i]} visible={false}>
          <capsuleGeometry args={[0.12, 0.28, 4, 8]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#FB923C' : '#38BDF8'} roughness={0.45} />
        </mesh>
      ))}
    </>
  );
}

/** Distant Horizon: Rounded coastal mountain domes, curved sailboats, teardrop hot air balloons, lighthouse */
export function HorizonScenery() {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const boat1Ref = useRef<THREE.Group>(null);
  const boat2Ref = useRef<THREE.Group>(null);
  const balloon1Ref = useRef<THREE.Group>(null);
  const balloon2Ref = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  const mountainGeo = useMemo(() => createSoftMountainGeometry(1.0, 1.0), []);
  const lighthouseRoofGeo = useMemo(() => createStorybookRoofGeometry(0.88, 0.95, 16), []);
  const boatHull1Geo = useMemo(() => createBoatHullGeometry(2.7, 1.24, 0.56), []);
  const boatHull2Geo = useMemo(() => createBoatHullGeometry(2.3, 1.12, 0.5), []);
  const cabinGeo = useMemo(() => createRoundedBoxGeometry(0.68, 0.34, 0.78, 0.14, 0.04), []);
  const sailGeo = useMemo(() => createBillowingSailGeometry(1.3, 2.05), []);
  const balloon1Geo = useMemo(() => createBalloonEnvelopeGeometry(1.95), []);
  const balloon2Geo = useMemo(() => createBalloonEnvelopeGeometry(1.7), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);
  const fabricBump = useMemo(() => getFabricWeaveBumpMap(), []);

  useEffect(() => {
    return () => {
      mountainGeo.dispose();
      lighthouseRoofGeo.dispose();
      boatHull1Geo.dispose();
      boatHull2Geo.dispose();
      cabinGeo.dispose();
      sailGeo.dispose();
      balloon1Geo.dispose();
      balloon2Geo.dispose();
    };
  }, [
    mountainGeo,
    lighthouseRoofGeo,
    boatHull1Geo,
    boatHull2Geo,
    cabinGeo,
    sailGeo,
    balloon1Geo,
    balloon2Geo,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (boat1Ref.current) {
      const a = t * 0.065;
      boat1Ref.current.position.set(Math.cos(a) * 32, -0.12 + Math.sin(t * 1.6) * 0.14, Math.sin(a) * 28);
      boat1Ref.current.rotation.y = -a;
      boat1Ref.current.rotation.z = Math.sin(t * 1.2) * 0.05;
    }
    if (boat2Ref.current) {
      const a = -t * 0.05 + 2.4;
      boat2Ref.current.position.set(Math.cos(a) * 38, -0.12 + Math.sin(t * 1.4 + 1.2) * 0.16, Math.sin(a) * 33);
      boat2Ref.current.rotation.y = -a + Math.PI;
    }
    if (balloon1Ref.current) {
      balloon1Ref.current.position.y = 14 + Math.sin(t * 0.45) * 1.2;
      balloon1Ref.current.position.x = 28 + Math.cos(t * 0.18) * 3.0;
    }
    if (balloon2Ref.current) {
      balloon2Ref.current.position.y = 16.5 + Math.cos(t * 0.4) * 1.4;
      balloon2Ref.current.position.x = -32 + Math.sin(t * 0.15) * 3.2;
    }
    if (beamRef.current) {
      beamRef.current.rotation.y += dt * 0.9;
    }
  });

  const distantIslands: { pos: [number, number, number]; r: number; h: number; col: string }[] = [
    { pos: [-48, -0.8, -42], r: 14, h: 11, col: '#64748B' },
    { pos: [44, -0.8, -48], r: 18, h: 14, col: '#475569' },
    { pos: [-6, -0.8, -62], r: 22, h: 17, col: '#64748B' },
    { pos: [56, -0.8, 12], r: 15, h: 10, col: '#94A3B8' },
    { pos: [-54, -0.8, 22], r: 13, h: 9.5, col: '#94A3B8' },
    { pos: [0, -0.8, 58], r: 20, h: 12, col: '#64748B' },
  ];

  return (
    <group>
      {/* Soft Layered Mountain Domes */}
      {distantIslands.map((m, i) => (
        <group key={i} position={m.pos}>
          <mesh geometry={mountainGeo} scale={[m.r, m.h, m.r]}>
            <meshStandardMaterial color={m.col} roughness={0.94} />
          </mesh>
          <mesh
            geometry={mountainGeo}
            position={[m.r * 0.55, 0, -2]}
            rotation={[0, 1.1, 0]}
            scale={[m.r * 0.65, m.h * 0.68, m.r * 0.65]}
          >
            <meshStandardMaterial color="#94A3B8" roughness={0.95} />
          </mesh>
          {m.h >= 12 && (
            <mesh
              geometry={mountainGeo}
              position={[0, m.h * 0.64, 0]}
              scale={[m.r * 0.36, m.h * 0.37, m.r * 0.36]}
            >
              <meshStandardMaterial color="#E2E8F0" roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}

      {/* Distant Rotating Lighthouse Island */}
      <group position={[-30, -0.2, -22]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[3.4, 4.3, 1.4, 18]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.8, 0]} castShadow>
          <cylinderGeometry args={[0.7, 1.15, 4.4, 16]} />
          <meshStandardMaterial color="#FFFBEB" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.7, 0]}>
          <cylinderGeometry args={[0.92, 1.0, 1.1, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.78} />
        </mesh>
        <mesh ref={beamRef} position={[0, 5.2, 0]}>
          <sphereGeometry args={[0.52, 12, 12]} />
          <meshStandardMaterial
            color="#FEF9C3"
            emissive="#FDE047"
            emissiveIntensity={isNight ? 2.6 : 0.8}
          />
        </mesh>
        <mesh geometry={lighthouseRoofGeo} position={[0, 5.55, 0]}>
          <meshStandardMaterial color="#DC2626" roughness={0.74} />
        </mesh>
      </group>

      {/* Curved Sailboat 1 with Billowing Canvas Sail */}
      <group ref={boat1Ref} position={[32, -0.1, 0]}>
        <mesh geometry={boatHull1Geo} castShadow>
          <meshStandardMaterial color="#92400E" roughness={0.8} bumpMap={woodBump} bumpScale={0.022} />
        </mesh>
        <mesh geometry={cabinGeo} position={[0, 0.34, -0.45]}>
          <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.5, 0.1]}>
          <cylinderGeometry args={[0.055, 0.065, 2.7, 8]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.84} bumpMap={woodBump} bumpScale={0.015} />
        </mesh>
        <mesh position={[0, 0.65, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 1.28, 8]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.84} bumpMap={woodBump} bumpScale={0.015} />
        </mesh>
        <mesh geometry={sailGeo} position={[0, 1.68, 0.64]} rotation={[0, Math.PI / 2, 0]}>
          <meshStandardMaterial color="#FFFBEB" roughness={0.82} bumpMap={fabricBump} bumpScale={0.016} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Curved Sailboat 2 with Billowing Canvas Sail */}
      <group ref={boat2Ref} position={[-35, -0.1, 14]}>
        <mesh geometry={boatHull2Geo} castShadow>
          <meshStandardMaterial color="#F97316" roughness={0.78} bumpMap={woodBump} bumpScale={0.02} />
        </mesh>
        <mesh geometry={cabinGeo} position={[0, 0.3, -0.35]} scale={[0.85, 0.85, 0.85]}>
          <meshStandardMaterial color="#FFFBEB" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.35, 0.08]}>
          <cylinderGeometry args={[0.05, 0.06, 2.35, 8]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.84} bumpMap={woodBump} bumpScale={0.015} />
        </mesh>
        <mesh position={[0, 0.6, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 1.1, 8]} />
          <meshStandardMaterial color="#7C2D12" roughness={0.84} bumpMap={woodBump} bumpScale={0.015} />
        </mesh>
        <mesh geometry={sailGeo} position={[0, 1.5, 0.54]} rotation={[0, Math.PI / 2, 0]} scale={[0.85, 0.85, 0.85]}>
          <meshStandardMaterial color="#FEF3C7" roughness={0.82} bumpMap={fabricBump} bumpScale={0.016} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Teardrop Hot Air Balloon 1 */}
      <group ref={balloon1Ref} position={[28, 14, -22]}>
        <mesh geometry={balloon1Geo}>
          <meshStandardMaterial color="#FB7185" roughness={0.78} bumpMap={fabricBump} bumpScale={0.02} />
        </mesh>
        <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.92, 0.14, 10, 24]} />
          <meshStandardMaterial color="#FDE047" roughness={0.72} bumpMap={fabricBump} bumpScale={0.016} />
        </mesh>
        <mesh position={[0, -2.55, 0]}>
          <sphereGeometry args={[0.18, 8, 8]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FB923C" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, -3.2, 0]}>
          <cylinderGeometry args={[0.52, 0.42, 0.72, 14]} />
          <meshStandardMaterial color="#B45309" roughness={0.88} bumpMap={woodBump} bumpScale={0.02} />
        </mesh>
      </group>

      {/* Teardrop Hot Air Balloon 2 */}
      <group ref={balloon2Ref} position={[-32, 16.5, -18]}>
        <mesh geometry={balloon2Geo}>
          <meshStandardMaterial color="#38BDF8" roughness={0.78} bumpMap={fabricBump} bumpScale={0.02} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.68, 0.12, 10, 24]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.72} bumpMap={fabricBump} bumpScale={0.016} />
        </mesh>
        <mesh position={[0, -2.25, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FB923C" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, -2.85, 0]}>
          <cylinderGeometry args={[0.46, 0.36, 0.65, 14]} />
          <meshStandardMaterial color="#B45309" roughness={0.88} bumpMap={woodBump} bumpScale={0.02} />
        </mesh>
      </group>
    </group>
  );
}

/** Teluk Geometri Wooden Pier driven from TELUK_PIER in islandNav.ts */
function DistrictSignatureProps() {
  const isNight = useGameStore((s) => s.timePhase === 'night');
  const pierDeckGeo = useMemo(() => createRoundedBoxGeometry(3.4, 0.18, 1.55, 0.2, 0.04), []);
  const pierPlankGeo = useMemo(() => createRoundedBoxGeometry(0.42, 0.05, 1.42, 0.1, 0.015), []);
  const woodBump = useMemo(() => getWoodGrainBumpMap(), []);

  useEffect(() => {
    return () => {
      pierDeckGeo.dispose();
      pierPlankGeo.dispose();
    };
  }, [pierDeckGeo, pierPlankGeo]);

  return (
    <group>
      {/* Teluk Geometri: Rounded Wooden Pier & Glowing Pier Lantern */}
      <group position={TELUK_PIER.pos} rotation={[0, TELUK_PIER.rotY, 0]}>
        <mesh geometry={pierDeckGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#B45309" roughness={0.86} bumpMap={woodBump} bumpScale={0.022} />
        </mesh>
        {[-1.35, -0.81, -0.27, 0.27, 0.81, 1.35].map((px, i) => (
          <mesh key={i} geometry={pierPlankGeo} position={[px, 0.1, 0]} receiveShadow>
            <meshStandardMaterial
              color={i % 2 === 0 ? '#D97706' : '#B45309'}
              roughness={0.86}
              bumpMap={woodBump}
              bumpScale={0.022}
            />
          </mesh>
        ))}
        {[-1.25, 0, 1.25].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, -0.45, 0.58]}>
              <cylinderGeometry args={[0.1, 0.1, 1.1, 10]} />
              <meshStandardMaterial color="#78350F" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.45, -0.58]}>
              <cylinderGeometry args={[0.1, 0.1, 1.1, 10]} />
              <meshStandardMaterial color="#78350F" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* Mooring bollard + rope coil + pier lantern at outer bay tip (-X) */}
        <mesh position={[-1.45, 0.28, -0.52]} castShadow>
          <cylinderGeometry args={[0.11, 0.13, 0.42, 12]} />
          <meshStandardMaterial color="#78350F" roughness={0.85} />
        </mesh>
        <mesh position={[-1.45, 0.5, -0.52]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshStandardMaterial color="#92400E" roughness={0.84} />
        </mesh>
        <mesh position={[-1.45, 0.18, -0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.04, 8, 16]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.85} />
        </mesh>
        <mesh position={[-1.45, 0.48, 0.54]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 0.82, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.8} />
        </mesh>
        <mesh position={[-1.45, 0.94, 0.54]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial
            color="#FEF9C3"
            emissive="#FBBF24"
            emissiveIntensity={isNight ? 2.0 : 0.35}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Combined World Scenery Layer for HubWorld */
export function WorldScenery() {
  const qualityMode = useGameStore((s) => s.qualityMode);
  const isHigh = qualityMode === 'high';

  return (
    <group>
      <HorizonScenery />
      <RocksAndPaths />
      <IslandFences />
      <DistrictSignatureProps />
      <WindFoliage isHigh={isHigh} />
      <BirdFlock count={isHigh ? 10 : 5} />
      <AmbientCritters isHigh={isHigh} />
      <JumpingFish />
    </group>
  );
}
