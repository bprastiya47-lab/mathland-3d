import * as THREE from 'three';
import type { DistrictSlug, NpcId } from '../types/game';

export interface IslandConfig {
  slug: DistrictSlug;
  shortName: string;
  fullName: string;
  pos: [number, number, number];
  radius: number;
  walkRadius: number;
  topColor: string;
  rimColor: string;
  pillBg: string;
  duelId: string;
  seed: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
  label?: string;
}

export interface PathCorridor {
  id: string;
  islandSlug: DistrictSlug | 'central';
  start: [number, number];
  end: [number, number];
  halfWidth: number;
}

export type LandmarkKind =
  | 'mathmart'
  | 'clock_tower'
  | 'barn_lumbung'
  | 'logic_tower'
  | 'lighthouse'
  | 'market_stall';

export type PropKind =
  | 'tree'
  | 'lamp'
  | 'rice_paddy'
  | 'geo_stones'
  | 'fruit_crates'
  | 'market_cart';

export interface LandmarkPlacement {
  id: string;
  islandSlug: DistrictSlug | 'central';
  kind: LandmarkKind;
  pos: [number, number, number];
  rotY: number;
  scale: number;
  colliderRadius: number;
}

export interface PropPlacement {
  id: string;
  districtSlug: DistrictSlug;
  kind: PropKind;
  pos: [number, number, number];
  rotY: number;
  scale: number;
  colliderRadius: number;
  foliageColor?: string;
  tilt?: number;
}

export interface FencePlacement {
  districtSlug: DistrictSlug;
  posts: Array<{ pos: [number, number, number]; rotY: number }>;
}

/**
 * Consistent diorama scale standards across HubWorld:
 * - Si 0 height: ~1.0 unit (base model ~1.30 * 0.77 = 1.00)
 * - NPC height: ~1.3 units (base model ~1.48 * 0.88 = 1.30)
 * - Tree height: 2.0 - 2.8 units (base model ~2.18 * [0.95..1.25] = 2.07..2.73)
 * - House / Barn / Stall height: 2.5 - 3.0 units
 * - Tower / Lighthouse height: 4.0 - 5.0 units
 */
export const MAP_SCALES = {
  si0: 0.77,
  npc: 0.88,
  mathmart: 0.88,
  clockTower: 0.82,
  barn: 1.0,
  logicTower: 1.0,
  lighthouse: 1.0,
  marketStall: 1.0,
} as const;

export const CENTRAL_ISLAND = {
  x: 0,
  z: 0,
  radius: 7.0,
  walkRadius: 6.45,
  seed: 1.1,
};

export const DISTRICT_ZONES = {
  npcMaxRadius: 1.8,
  buildingRadius: 3.2,
  clusterMinRadius: 3.6,
  clusterMaxRadius: 4.6,
  rimMinRadius: 4.8,
} as const;

export const PATH_WIDTH = 1.4;
export const PATH_HALF_WIDTH = PATH_WIDTH * 0.5; // 0.70
export const BRIDGE_HALF_WIDTH = 1.05; // total deck width 2.1

export const DISTRICT_CONFIGS: IslandConfig[] = [
  {
    slug: 'desa_angka',
    shortName: 'Desa Angka',
    fullName: 'Desa Angka & Operasi',
    pos: [-13.5, 0, -9.5],
    radius: 5.5,
    walkRadius: 5.15,
    topColor: '#4ADE80',
    rimColor: '#FDE68A',
    pillBg: 'bg-emerald-400 text-emerald-950 border-emerald-200',
    duelId: 'si1_rival',
    seed: 2.3,
  },
  {
    slug: 'menara_logika',
    shortName: 'Menara Logika',
    fullName: 'Menara Logika & Pola',
    pos: [13.5, 0, -9.5],
    radius: 5.5,
    walkRadius: 5.15,
    topColor: '#A78BFA',
    rimColor: '#FEF3C7',
    pillBg: 'bg-violet-400 text-violet-950 border-violet-200',
    duelId: 'shadow_scale',
    seed: 3.7,
  },
  {
    slug: 'teluk_geometri',
    shortName: 'Teluk Geometri',
    fullName: 'Teluk Geometri & Ukuran',
    pos: [-13.5, 0, 10.5],
    radius: 5.5,
    walkRadius: 5.15,
    topColor: '#FDE68A',
    rimColor: '#F59E0B',
    pillBg: 'bg-sky-400 text-sky-950 border-sky-200',
    duelId: 'si9_council',
    seed: 4.9,
  },
  {
    slug: 'pasar_dunia_nyata',
    shortName: 'Pasar',
    fullName: 'Pasar Dunia Nyata',
    pos: [13.5, 0, 10.5],
    radius: 5.5,
    walkRadius: 5.15,
    topColor: '#FB923C',
    rimColor: '#FBCFE8',
    pillBg: 'bg-orange-400 text-orange-950 border-orange-200',
    duelId: 'market_mirror',
    seed: 6.1,
  },
];

/** Helper: world point on a district island from polar offsets around d.pos */
function districtPolar(
  d: IslandConfig,
  r: number,
  ang: number,
  y = 0.05
): [number, number, number] {
  return [
    Number((d.pos[0] + Math.cos(ang) * r).toFixed(3)),
    y,
    Number((d.pos[2] + Math.sin(ang) * r).toFixed(3)),
  ];
}

/** Outward angle opposite the incoming bridge for a district island */
export function getDistrictOppositeAngle(d: IslandConfig): number {
  return Math.atan2(d.pos[2], d.pos[0]);
}

/** Angle pointing from district center toward its incoming bridge */
export function getDistrictBridgeAngle(d: IslandConfig): number {
  return Math.atan2(-d.pos[2], -d.pos[0]);
}

/** Y rotation so an object whose local front is +Z faces a target point (tx, tz) */
export function facePointRotY(x: number, z: number, tx: number, tz: number): number {
  return Number(Math.atan2(tx - x, tz - z).toFixed(4));
}

/** Single-source NPC home coordinates (all inside r < 1.8 middle talking zone and clear of 1.4-wide paths) */
export const NPC_HOME_POSITIONS: Record<NpcId, [number, number, number]> = {
  arsiparis: [2.45, 0.05, 0.0],
  si1: districtPolar(DISTRICT_CONFIGS[0], 0, 0),
  penjaga_menara: districtPolar(DISTRICT_CONFIGS[1], 0, 0),
  si9: districtPolar(DISTRICT_CONFIGS[2], 0, 0),
  pedagang_pasar: districtPolar(DISTRICT_CONFIGS[3], 0, 0),
};

export const PLAYER_SPAWN_POS: [number, number, number] = [0, 0, 1.2];

/** 4 pedestal kristal melingkar (r = 4.6) di sela mulut jembatan */
export const PEDESTAL_RING_RADIUS = 4.6;
export const CRYSTAL_PEDESTALS: { pos: [number, number, number]; color: string }[] = (
  [
    [180, '#4ADE80'],
    [110, '#A78BFA'],
    [70, '#38BDF8'],
    [0, '#FB923C'],
  ] as const
).map(([deg, color]) => {
  const a = (deg * Math.PI) / 180;
  return {
    pos: [
      Number((Math.cos(a) * PEDESTAL_RING_RADIUS).toFixed(3)),
      0.05,
      Number((Math.sin(a) * PEDESTAL_RING_RADIUS).toFixed(3)),
    ],
    color,
  };
});

/** Titik awal dan akhir jembatan, tepat di tepi pulau (sedikit masuk ke darat agar menempel) */
export function getBridgeSpan(d: IslandConfig, overlap = 0.35) {
  const len = Math.hypot(d.pos[0], d.pos[2]);
  const ux = d.pos[0] / len;
  const uz = d.pos[2] / len;
  const centralShore = getIslandShapeRadius(Math.atan2(uz, ux), CENTRAL_ISLAND.radius, CENTRAL_ISLAND.seed);
  const districtShore = getIslandShapeRadius(Math.atan2(-uz, -ux), d.radius, d.seed);
  const a = centralShore - overlap;
  const b = len - districtShore + overlap;
  return {
    from: [ux * a, 0, uz * a] as [number, number, number],
    to: [ux * b, 0, uz * b] as [number, number, number],
  };
}

/** Path corridors (width 1.4 = halfWidth 0.7) from each bridge end to island center */
export const CENTRAL_PATH_CORRIDORS: PathCorridor[] = DISTRICT_CONFIGS.map((d) => {
  const len = Math.hypot(d.pos[0], d.pos[2]);
  const ux = d.pos[0] / len;
  const uz = d.pos[2] / len;
  return {
    id: `path_central_${d.slug}`,
    islandSlug: 'central',
    start: [
      Number(getBridgeSpan(d).from[0].toFixed(3)),
      Number(getBridgeSpan(d).from[2].toFixed(3)),
    ],
    end: [Number((ux * 0.9).toFixed(3)), Number((uz * 0.9).toFixed(3))],
    halfWidth: PATH_HALF_WIDTH,
  };
});

export const DISTRICT_PATH_CORRIDORS: PathCorridor[] = DISTRICT_CONFIGS.map((d) => {
  const len = Math.hypot(d.pos[0], d.pos[2]);
  const ux = -d.pos[0] / len;
  const uz = -d.pos[2] / len;
  return {
    id: `path_${d.slug}`,
    islandSlug: d.slug,
    start: [
      Number(getBridgeSpan(d).to[0].toFixed(3)),
      Number(getBridgeSpan(d).to[2].toFixed(3)),
    ],
    end: [
      Number((d.pos[0] + ux * 1.2).toFixed(3)),
      Number((d.pos[2] + uz * 1.2).toFixed(3)),
    ],
    halfWidth: PATH_HALF_WIDTH,
  };
});

export const ALL_PATH_CORRIDORS: PathCorridor[] = [
  ...CENTRAL_PATH_CORRIDORS,
  ...DISTRICT_PATH_CORRIDORS,
];

/** Central Island Buildings placed strictly clear of all 4 bridge paths, facing (0, 0) */
export const CENTRAL_LANDMARKS: LandmarkPlacement[] = [
  {
    id: 'mathmart_kiosk',
    islandSlug: 'central',
    kind: 'mathmart',
    pos: [-1.55, 0.05, -4.15],
    rotY: facePointRotY(-1.55, -4.15, 0, 0),
    scale: MAP_SCALES.mathmart,
    colliderRadius: 1.5,
  },
  {
    id: 'central_clock_tower',
    islandSlug: 'central',
    kind: 'clock_tower',
    pos: [1.85, 0.05, -4.05],
    rotY: facePointRotY(1.85, -4.05, 0, 0),
    scale: MAP_SCALES.clockTower,
    colliderRadius: 1.12,
  },
];

/** One signature Hero Building per District at r = 3.2 opposite the bridge, facing island center */
export const DISTRICT_HERO_BUILDINGS: LandmarkPlacement[] = DISTRICT_CONFIGS.map((d) => {
  const angOpp = getDistrictOppositeAngle(d);
  const pos = districtPolar(d, DISTRICT_ZONES.buildingRadius, angOpp, 0.05);
  const rotY = facePointRotY(pos[0], pos[2], d.pos[0], d.pos[2]);

  if (d.slug === 'desa_angka') {
    return {
      id: 'hero_desa_barn',
      islandSlug: d.slug,
      kind: 'barn_lumbung',
      pos,
      rotY,
      scale: MAP_SCALES.barn,
      colliderRadius: 1.12,
    };
  }
  if (d.slug === 'menara_logika') {
    return {
      id: 'hero_menara_tower',
      islandSlug: d.slug,
      kind: 'logic_tower',
      pos,
      rotY,
      scale: MAP_SCALES.logicTower,
      colliderRadius: 1.05,
    };
  }
  if (d.slug === 'teluk_geometri') {
    return {
      id: 'hero_teluk_lighthouse',
      islandSlug: d.slug,
      kind: 'lighthouse',
      pos,
      rotY,
      scale: MAP_SCALES.lighthouse,
      colliderRadius: 1.02,
    };
  }
  return {
    id: 'hero_pasar_stall',
    islandSlug: d.slug,
    kind: 'market_stall',
    pos,
    rotY,
    scale: MAP_SCALES.marketStall,
    colliderRadius: 1.12,
  };
});

/** Grouped 3-5 trees & district signature props at r = 3.6..4.6, strictly clear of paths & hero buildings */
export const DISTRICT_PROP_CLUSTERS: PropPlacement[] = (() => {
  const items: PropPlacement[] = [];
  for (const d of DISTRICT_CONFIGS) {
    const angOpp = getDistrictOppositeAngle(d);

    if (d.slug === 'desa_angka') {
      const p1 = districtPolar(d, 4.05, angOpp - 0.9, 0.05);
      const p2 = districtPolar(d, 4.15, angOpp + 1.02, 0.05);
      const p3 = districtPolar(d, 3.95, angOpp + 1.68, 0.05);
      const paddy = districtPolar(d, 3.9, angOpp - 1.56, 0.04);
      items.push(
        { id: 'desa_tree_1', districtSlug: d.slug, kind: 'tree', pos: p1, rotY: 0.4, scale: 1.12, colliderRadius: 0.46, foliageColor: '#22C55E', tilt: 0.04 },
        { id: 'desa_tree_2', districtSlug: d.slug, kind: 'tree', pos: p2, rotY: 1.8, scale: 0.98, colliderRadius: 0.42, foliageColor: '#4ADE80', tilt: -0.05 },
        { id: 'desa_tree_3', districtSlug: d.slug, kind: 'tree', pos: p3, rotY: 2.7, scale: 1.22, colliderRadius: 0.48, foliageColor: '#22C55E', tilt: 0.03 },
        { id: 'desa_paddy', districtSlug: d.slug, kind: 'rice_paddy', pos: paddy, rotY: angOpp - 1.56 + Math.PI * 0.5, scale: 1.0, colliderRadius: 0.72 }
      );
    } else if (d.slug === 'menara_logika') {
      const p1 = districtPolar(d, 4.08, angOpp - 0.98, 0.05);
      const p2 = districtPolar(d, 4.12, angOpp + 1.02, 0.05);
      const p3 = districtPolar(d, 3.92, angOpp + 1.68, 0.05);
      const l1 = districtPolar(d, 3.65, angOpp - 0.48, 0.05);
      const l2 = districtPolar(d, 3.65, angOpp + 0.48, 0.05);
      items.push(
        { id: 'menara_tree_1', districtSlug: d.slug, kind: 'tree', pos: p1, rotY: 0.9, scale: 1.08, colliderRadius: 0.45, foliageColor: '#A78BFA', tilt: -0.04 },
        { id: 'menara_tree_2', districtSlug: d.slug, kind: 'tree', pos: p2, rotY: 2.1, scale: 1.24, colliderRadius: 0.48, foliageColor: '#8B5CF6', tilt: 0.05 },
        { id: 'menara_tree_3', districtSlug: d.slug, kind: 'tree', pos: p3, rotY: 3.1, scale: 0.96, colliderRadius: 0.42, foliageColor: '#C4B5FD', tilt: -0.03 },
        { id: 'menara_lamp_1', districtSlug: d.slug, kind: 'lamp', pos: l1, rotY: 0, scale: 1.0, colliderRadius: 0.24 },
        { id: 'menara_lamp_2', districtSlug: d.slug, kind: 'lamp', pos: l2, rotY: 0, scale: 1.0, colliderRadius: 0.24 }
      );
    } else if (d.slug === 'teluk_geometri') {
      const p1 = districtPolar(d, 4.05, angOpp - 1.02, 0.05);
      const p2 = districtPolar(d, 3.98, angOpp - 1.68, 0.05);
      const geo = districtPolar(d, 3.92, angOpp + 1.48, 0.05);
      const lamp = districtPolar(d, 4.2, angOpp + 0.56, 0.05);
      items.push(
        { id: 'teluk_tree_1', districtSlug: d.slug, kind: 'tree', pos: p1, rotY: 0.5, scale: 1.06, colliderRadius: 0.44, foliageColor: '#38BDF8', tilt: 0.05 },
        { id: 'teluk_tree_2', districtSlug: d.slug, kind: 'tree', pos: p2, rotY: 1.7, scale: 1.18, colliderRadius: 0.47, foliageColor: '#4ADE80', tilt: -0.04 },
        { id: 'teluk_geo_stones', districtSlug: d.slug, kind: 'geo_stones', pos: geo, rotY: facePointRotY(geo[0], geo[2], d.pos[0], d.pos[2]), scale: 1.0, colliderRadius: 0.72 },
        { id: 'teluk_lamp', districtSlug: d.slug, kind: 'lamp', pos: lamp, rotY: 0, scale: 1.0, colliderRadius: 0.24 }
      );
    } else {
      const p1 = districtPolar(d, 4.05, angOpp + 0.96, 0.05);
      const p2 = districtPolar(d, 3.96, angOpp + 1.64, 0.05);
      const crates = districtPolar(d, 3.72, angOpp - 0.62, 0.05);
      const cart = districtPolar(d, 4.08, angOpp - 1.38, 0.05);
      const lamp = districtPolar(d, 3.68, angOpp + 0.48, 0.05);
      items.push(
        { id: 'pasar_tree_1', districtSlug: d.slug, kind: 'tree', pos: p1, rotY: 1.1, scale: 1.06, colliderRadius: 0.44, foliageColor: '#FB923C', tilt: -0.05 },
        { id: 'pasar_tree_2', districtSlug: d.slug, kind: 'tree', pos: p2, rotY: 2.3, scale: 1.2, colliderRadius: 0.48, foliageColor: '#FDBA74', tilt: 0.04 },
        { id: 'pasar_crates', districtSlug: d.slug, kind: 'fruit_crates', pos: crates, rotY: facePointRotY(crates[0], crates[2], d.pos[0], d.pos[2]), scale: 1.0, colliderRadius: 0.56 },
        { id: 'pasar_cart', districtSlug: d.slug, kind: 'market_cart', pos: cart, rotY: facePointRotY(cart[0], cart[2], d.pos[0], d.pos[2]) + 0.35, scale: 1.0, colliderRadius: 0.68 },
        { id: 'pasar_lamp', districtSlug: d.slug, kind: 'lamp', pos: lamp, rotY: 0, scale: 1.0, colliderRadius: 0.24 }
      );
    }
  }
  return items;
})();

/** Wooden fence post arcs inside r <= 4.55 (Desa Angka signature + gentle borders away from rim r > 4.8) */
export const DISTRICT_FENCE_ARCS: FencePlacement[] = DISTRICT_CONFIGS.map((d) => {
  const angOpp = getDistrictOppositeAngle(d);
  const startAng = d.slug === 'desa_angka' ? angOpp - 2.25 : angOpp - 0.58;
  const stepCount = d.slug === 'desa_angka' ? 6 : 4;
  const stepAng = d.slug === 'desa_angka' ? 0.24 : 0.38;
  const radius = d.slug === 'desa_angka' ? 4.48 : 4.42;
  const posts = Array.from({ length: stepCount }, (_, k) => {
    const ang = startAng + k * stepAng;
    const p = districtPolar(d, radius, ang, 0.34);
    return { pos: p, rotY: -ang };
  });
  return { districtSlug: d.slug, posts };
});

/** Teluk Geometri Pier jutting into open bay water + moored Yellow Submarine */
export const TELUK_PIER = (() => {
  const teluk = DISTRICT_CONFIGS.find((d) => d.slug === 'teluk_geometri')!;
  const angOpp = getDistrictOppositeAngle(teluk);
  const pierAng = angOpp + 0.85; // West-southwest into clear open water
  const deckPos = districtPolar(teluk, 6.3, pierAng, 0.04);
  const rotY = Number((Math.PI - pierAng).toFixed(4));
  const subPos = districtPolar(teluk, 8.75, pierAng + 0.24, -0.15);
  return {
    pos: deckPos,
    rotY,
    pierAng,
    interactPos: districtPolar(teluk, 4.75, pierAng, 0),
    submarinePos: subPos,
    submarineRotY: Number((-pierAng + Math.PI * 0.5).toFixed(4)),
  };
})();

/** Pasar Dunia Nyata Stone Fountain placed cleanly off-path at r=2.45 (active when repaired or Crystal 4 unlocked) */
export const PASAR_FOUNTAIN = (() => {
  const pasar = DISTRICT_CONFIGS.find((d) => d.slug === 'pasar_dunia_nyata')!;
  const angOpp = getDistrictOppositeAngle(pasar);
  return {
    pos: districtPolar(pasar, 2.45, angOpp - 1.15, 0.05),
    colliderRadius: 0.58,
  };
})();

/** Collectible Lore Shards placed cleanly in open spots inside r = 3.1..3.3 on each district */
export const LORE_SHARDS: { id: string; pos: [number, number, number] }[] = (() => {
  const desa = DISTRICT_CONFIGS[0];
  const menara = DISTRICT_CONFIGS[1];
  const teluk = DISTRICT_CONFIGS[2];
  const pasar = DISTRICT_CONFIGS[3];
  return [
    { id: 'lore_01', pos: districtPolar(desa, 3.15, getDistrictOppositeAngle(desa) + 0.62, 0.08) },
    { id: 'lore_04', pos: districtPolar(menara, 3.15, getDistrictOppositeAngle(menara) - 0.62, 0.08) },
    { id: 'lore_07', pos: districtPolar(teluk, 3.25, getDistrictOppositeAngle(teluk) - 0.62, 0.08) },
    { id: 'lore_10', pos: districtPolar(pasar, 3.15, getDistrictOppositeAngle(pasar) + 0.62, 0.08) },
  ];
})();

/** Water shoreline foam definitions derived directly from CENTRAL_ISLAND and DISTRICT_CONFIGS */
export const WATER_ISLANDS = [
  {
    x: CENTRAL_ISLAND.x,
    z: CENTRAL_ISLAND.z,
    radius: CENTRAL_ISLAND.radius + 0.35,
    seed: CENTRAL_ISLAND.seed,
  },
  ...DISTRICT_CONFIGS.map((d) => ({
    x: d.pos[0],
    z: d.pos[2],
    radius: d.radius + 0.38,
    seed: d.seed,
  })),
];

/** Single-source static circular obstacles aggregated from all landmarks, pedestals, and props */
export const STATIC_OBSTACLES: CircleCollider[] = [
  ...CENTRAL_LANDMARKS.map((m) => ({
    x: m.pos[0],
    z: m.pos[2],
    r: m.colliderRadius,
    label: m.id,
  })),
  ...CRYSTAL_PEDESTALS.map((c, idx) => ({
    x: c.pos[0],
    z: c.pos[2],
    r: 0.52,
    label: `crystal_${idx}`,
  })),
  ...DISTRICT_HERO_BUILDINGS.map((b) => ({
    x: b.pos[0],
    z: b.pos[2],
    r: b.colliderRadius,
    label: b.id,
  })),
  ...DISTRICT_PROP_CLUSTERS.map((p) => ({
    x: p.pos[0],
    z: p.pos[2],
    r: p.colliderRadius,
    label: p.id,
  })),
  {
    x: PASAR_FOUNTAIN.pos[0],
    z: PASAR_FOUNTAIN.pos[2],
    r: PASAR_FOUNTAIN.colliderRadius,
    label: 'pasar_fountain',
  },
];

/**
 * Deterministic organic shoreline modulation shared between IslandMound mesh
 * and StylizedWater shoreline foam shader so foam hugs the exact coast.
 */
export function getIslandShapeRadius(angle: number, baseRadius: number, seed: number): number {
  const wave =
    Math.sin(angle * 3.0 + seed) * 0.045 +
    Math.cos(angle * 5.0 - seed * 1.3) * 0.028 +
    Math.sin(angle * 7.0 + seed * 0.7) * 0.014;
  return baseRadius * (1 + wave);
}

/** Deterministic PRNG for procedural placement that stays identical across reloads */
export function seededRandom(seed: number): () => number {
  let s = Math.floor(seed * 100000) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Check distance squared from point (px, pz) to segment (ax, az)-(bx, bz) */
export function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  const t = abLenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq)) : 0;
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

/** Returns true if point (x, z) falls inside any 1.4-wide island path corridor (plus optional margin) */
export function isPointOnPath(x: number, z: number, margin = 0): boolean {
  for (const path of ALL_PATH_CORRIDORS) {
    const maxR = path.halfWidth + margin;
    if (
      pointToSegmentDistSq(x, z, path.start[0], path.start[1], path.end[0], path.end[1]) <=
      maxR * maxR
    ) {
      return true;
    }
  }
  return false;
}

/** Returns true if point (x, z) overlaps any static obstacle collider (plus optional margin) */
export function isPointInsideObstacle(x: number, z: number, margin = 0): boolean {
  for (const obs of STATIC_OBSTACLES) {
    const r = obs.r + margin;
    const dx = x - obs.x;
    const dz = z - obs.z;
    if (dx * dx + dz * dz <= r * r) return true;
  }
  return false;
}

/** Returns true if (x, z) lies on the organic central island, a district island, or one of the 4 bridges. */
export function isWalkable(x: number, z: number): boolean {
  const centralAng = Math.atan2(z - CENTRAL_ISLAND.z, x - CENTRAL_ISLAND.x);
  const centralWalkR = getIslandShapeRadius(centralAng, CENTRAL_ISLAND.walkRadius, CENTRAL_ISLAND.seed);
  if (Math.hypot(x - CENTRAL_ISLAND.x, z - CENTRAL_ISLAND.z) <= centralWalkR) {
    return true;
  }
  for (const d of DISTRICT_CONFIGS) {
    const ang = Math.atan2(z - d.pos[2], x - d.pos[0]);
    const walkR = getIslandShapeRadius(ang, d.walkRadius, d.seed);
    if (Math.hypot(x - d.pos[0], z - d.pos[2]) <= walkR) {
      return true;
    }
  }
  const bridgeCheckSq = (BRIDGE_HALF_WIDTH - 0.1) ** 2;
  for (const d of DISTRICT_CONFIGS) {
    if (pointToSegmentDistSq(x, z, 0, 0, d.pos[0], d.pos[2]) <= bridgeCheckSq) {
      return true;
    }
  }
  return false;
}

/** Returns the island slug containing (x, z), or 'central' / 'bridge'. */
export function getRegionAt(x: number, z: number): DistrictSlug | 'central' | 'bridge' {
  if (Math.hypot(x, z) <= CENTRAL_ISLAND.radius) return 'central';
  for (const d of DISTRICT_CONFIGS) {
    if (Math.hypot(x - d.pos[0], z - d.pos[2]) <= d.radius) return d.slug;
  }
  return 'bridge';
}

export const PLAYER_COLLIDER_RADIUS = 0.42;

/** Pushes (x, z) outside any circular static or NPC obstacle. */
function pushOutObstacles(
  x: number,
  z: number,
  dynamicObstacles: CircleCollider[]
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  const all = dynamicObstacles.length > 0 ? [...STATIC_OBSTACLES, ...dynamicObstacles] : STATIC_OBSTACLES;
  for (let pass = 0; pass < 2; pass++) {
    for (const obs of all) {
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const d = Math.hypot(dx, dz);
      const minDist = obs.r + PLAYER_COLLIDER_RADIUS;
      if (d < minDist) {
        if (d > 1e-4) {
          const push = (minDist - d) / d;
          rx += dx * push;
          rz += dz * push;
        } else {
          rz += minDist;
        }
      }
    }
  }
  return { x: rx, z: rz };
}

/**
 * Resolves a movement step with walkable-area clamping, edge sliding along
 * island/bridge borders, and circular obstacle push-out.
 */
export function resolveWalkStep(
  fromX: number,
  fromZ: number,
  dx: number,
  dz: number,
  dynamicObstacles: CircleCollider[] = []
): { x: number; z: number; moved: boolean } {
  let nx = fromX + dx;
  let nz = fromZ + dz;

  const pushed = pushOutObstacles(nx, nz, dynamicObstacles);
  nx = pushed.x;
  nz = pushed.z;

  if (isWalkable(nx, nz)) {
    return {
      x: nx,
      z: nz,
      moved: Math.hypot(nx - fromX, nz - fromZ) > 1e-4,
    };
  }

  const tryX = pushOutObstacles(fromX + dx, fromZ, dynamicObstacles);
  if (isWalkable(tryX.x, tryX.z)) {
    return {
      x: tryX.x,
      z: tryX.z,
      moved: Math.hypot(tryX.x - fromX, tryX.z - fromZ) > 1e-4,
    };
  }

  const tryZ = pushOutObstacles(fromX, fromZ + dz, dynamicObstacles);
  if (isWalkable(tryZ.x, tryZ.z)) {
    return {
      x: tryZ.x,
      z: tryZ.z,
      moved: Math.hypot(tryZ.x - fromX, tryZ.z - fromZ) > 1e-4,
    };
  }

  const stepLen = Math.hypot(dx, dz);
  if (stepLen > 1e-4) {
    let bestCenterX = 0;
    let bestCenterZ = 0;
    let bestDist = Math.hypot(fromX, fromZ) - CENTRAL_ISLAND.walkRadius;
    for (const d of DISTRICT_CONFIGS) {
      const dist = Math.hypot(fromX - d.pos[0], fromZ - d.pos[2]) - d.walkRadius;
      if (dist < bestDist) {
        bestDist = dist;
        bestCenterX = d.pos[0];
        bestCenterZ = d.pos[2];
      }
    }
    const rx = fromX - bestCenterX;
    const rz = fromZ - bestCenterZ;
    const rLen = Math.hypot(rx, rz);
    if (rLen > 1e-4) {
      const tx = -rz / rLen;
      const tz = rx / rLen;
      const proj = dx * tx + dz * tz;
      const sx = fromX + tx * proj;
      const sz = fromZ + tz * proj;
      const slide = pushOutObstacles(sx, sz, dynamicObstacles);
      if (isWalkable(slide.x, slide.z)) {
        return {
          x: slide.x,
          z: slide.z,
          moved: Math.hypot(slide.x - fromX, slide.z - fromZ) > 1e-4,
        };
      }
    }
  }

  return { x: fromX, z: fromZ, moved: false };
}

/**
 * Clamp a clicked world point to the nearest walkable spot.
 */
export function clampToWalkable(x: number, z: number): THREE.Vector3 {
  if (isWalkable(x, z)) return new THREE.Vector3(x, 0, z);
  let bestX = 0;
  let bestZ = 0;
  let bestScore = Infinity;

  const candidates = [
    { cx: 0, cz: 0, r: CENTRAL_ISLAND.walkRadius - 0.3, seed: CENTRAL_ISLAND.seed },
    ...DISTRICT_CONFIGS.map((d) => ({ cx: d.pos[0], cz: d.pos[2], r: d.walkRadius - 0.3, seed: d.seed })),
  ];
  for (const c of candidates) {
    const dx = x - c.cx;
    const dz = z - c.cz;
    const dist = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);
    const effR = getIslandShapeRadius(ang, c.r, c.seed);
    const over = Math.max(0, dist - effR);
    if (over < bestScore) {
      bestScore = over;
      if (dist > 1e-4) {
        bestX = c.cx + (dx / dist) * effR;
        bestZ = c.cz + (dz / dist) * effR;
      } else {
        bestX = c.cx;
        bestZ = c.cz;
      }
    }
  }
  return new THREE.Vector3(bestX, 0, bestZ);
}

/**
 * Computes a clean waypoint path between islands so clicking on another
 * island walks across the bridge and central plaza instead of cutting across water.
 */
export function computeWaypoints(from: THREE.Vector3, rawTarget: THREE.Vector3): THREE.Vector3[] {
  const target = clampToWalkable(rawTarget.x, rawTarget.z);
  const startReg = getRegionAt(from.x, from.z);
  const endReg = getRegionAt(target.x, target.z);

  if (startReg === endReg) {
    return [target];
  }

  const bridgeEntry = (slug: DistrictSlug, distFromCenter: number): THREE.Vector3 => {
    const cfg = DISTRICT_CONFIGS.find((d) => d.slug === slug)!;
    const len = Math.hypot(cfg.pos[0], cfg.pos[2]);
    return new THREE.Vector3((cfg.pos[0] / len) * distFromCenter, 0, (cfg.pos[2] / len) * distFromCenter);
  };

  const waypoints: THREE.Vector3[] = [];
  if (startReg !== 'central' && startReg !== 'bridge') {
    const cfg = DISTRICT_CONFIGS.find((d) => d.slug === startReg)!;
    const len = Math.hypot(cfg.pos[0], cfg.pos[2]);
    waypoints.push(bridgeEntry(startReg, len - cfg.walkRadius + 0.5));
    waypoints.push(bridgeEntry(startReg, 4.9));
  }

  if (endReg !== 'central' && endReg !== 'bridge') {
    const cfg = DISTRICT_CONFIGS.find((d) => d.slug === endReg)!;
    const len = Math.hypot(cfg.pos[0], cfg.pos[2]);
    waypoints.push(bridgeEntry(endReg, 4.9));
    waypoints.push(bridgeEntry(endReg, len - cfg.walkRadius + 0.5));
  }

  waypoints.push(target);
  return waypoints;
}
