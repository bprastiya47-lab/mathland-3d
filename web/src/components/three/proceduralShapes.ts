import * as THREE from 'three';

/** Centered 2D rounded rectangle Shape */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const r = Math.max(0.005, Math.min(radius, width * 0.46, height * 0.46));
  const hw = width * 0.5;
  const hh = height * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Centered beveled rounded box (drop-in replacement for sharp BoxGeometry) */
export function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.14,
  bevel = 0.045
): THREE.BufferGeometry {
  const b = Math.min(bevel, width * 0.2, height * 0.28, depth * 0.2);
  const w = Math.max(0.02, width - b * 2);
  const d = Math.max(0.02, depth - b * 2);
  const h = Math.max(0.01, height - b * 2);
  const shape = createRoundedRectShape(w, d, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted organic island terrace layer (smooth rounded rim + flat walkable inner plaza) */
export function createIslandLayerGeometry(
  radius: number,
  height: number,
  seed: number,
  shapeRadiusFn: (angle: number, baseR: number, seed: number) => number,
  kind: 'beach' | 'top'
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] =
    kind === 'beach'
      ? [
          new THREE.Vector2(0, -height),
          new THREE.Vector2(radius * 1.18, -height),
          new THREE.Vector2(radius * 1.14, -height * 0.62),
          new THREE.Vector2(radius * 1.06, -height * 0.24),
          new THREE.Vector2(radius * 0.99, -height * 0.06),
          new THREE.Vector2(radius * 0.92, 0),
          new THREE.Vector2(0, 0),
        ]
      : [
          new THREE.Vector2(0, -height),
          new THREE.Vector2(radius * 1.02, -height),
          new THREE.Vector2(radius * 1.01, -height * 0.45),
          new THREE.Vector2(radius * 0.97, -height * 0.14),
          new THREE.Vector2(radius * 0.91, -height * 0.03),
          new THREE.Vector2(radius * 0.82, 0),
          new THREE.Vector2(0, 0),
        ];

  const geo = new THREE.LatheGeometry(pts, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const ang = Math.atan2(z, x);
      const mod = shapeRadiusFn(ang, 1.0, seed);
      // Subtle gentle coastal undulation near rim while keeping center flat for walking
      const rimFactor = Math.min(1, r / (radius * 0.85));
      const bump = kind === 'top' && y > -0.005 ? 0 : Math.sin(ang * 4 + seed) * 0.025 * rimFactor;
      pos.setX(i, x * mod);
      pos.setZ(i, z * mod);
      pos.setY(i, y + bump);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Smooth bell-curved storybook tower / cottage roof using LatheGeometry */
export function createStorybookRoofGeometry(
  radius: number,
  height: number,
  segments = 24
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.06, 0),
    new THREE.Vector2(radius * 1.02, height * 0.1),
    new THREE.Vector2(radius * 0.72, height * 0.36),
    new THREE.Vector2(radius * 0.42, height * 0.68),
    new THREE.Vector2(radius * 0.16, height * 0.9),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/** Teardrop hot air balloon envelope */
export function createBalloonEnvelopeGeometry(radius = 1.9): THREE.BufferGeometry {
  const r = radius;
  const pts = [
    new THREE.Vector2(0, -1.25 * r),
    new THREE.Vector2(0.32 * r, -1.18 * r),
    new THREE.Vector2(0.56 * r, -0.82 * r),
    new THREE.Vector2(0.86 * r, -0.32 * r),
    new THREE.Vector2(1.0 * r, 0.2 * r),
    new THREE.Vector2(0.92 * r, 0.66 * r),
    new THREE.Vector2(0.62 * r, 0.98 * r),
    new THREE.Vector2(0.26 * r, 1.14 * r),
    new THREE.Vector2(0, 1.18 * r),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

/** Pointed curved wooden boat hull */
export function createBoatHullGeometry(length = 2.6, width = 1.18, depth = 0.56): THREE.BufferGeometry {
  const hl = length * 0.5;
  const hw = width * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, hl);
  s.quadraticCurveTo(hw, hl * 0.4, hw * 0.86, -hl * 0.75);
  s.quadraticCurveTo(hw * 0.55, -hl, 0, -hl);
  s.quadraticCurveTo(-hw * 0.55, -hl, -hw * 0.86, -hl * 0.75);
  s.quadraticCurveTo(-hw, hl * 0.4, 0, hl);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: depth * 0.65,
    bevelEnabled: true,
    bevelThickness: depth * 0.22,
    bevelSize: width * 0.08,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Sleek swept hydroplane / submarine tail fin */
export function createSweptFinGeometry(
  chord = 0.36,
  span = 0.36,
  thickness = 0.055
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-chord * 0.5, 0);
  s.quadraticCurveTo(-chord * 0.25, span * 0.88, chord * 0.22, span);
  s.lineTo(chord * 0.5, span * 0.86);
  s.quadraticCurveTo(chord * 0.46, span * 0.3, chord * 0.44, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness * 0.5,
    bevelEnabled: true,
    bevelThickness: thickness * 0.25,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.25);
  geo.computeVertexNormals();
  return geo;
}

/** Crescent gull wing silhouette for ambient bird flock */
export function createBirdWingGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.12);
  s.quadraticCurveTo(0.24, 0.22, 0.48, 0.02);
  s.quadraticCurveTo(0.24, 0.06, 0, -0.08);
  s.quadraticCurveTo(-0.24, 0.06, -0.48, 0.02);
  s.quadraticCurveTo(-0.24, 0.22, 0, 0.12);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Watertight beveled pizza slice wedge for Fraction Pizzeria */
export function createPizzaSliceGeometry(
  radius = 1.65,
  sliceAngle = Math.PI / 2,
  height = 0.14
): THREE.BufferGeometry {
  const angle = Math.max(0.25, Math.min(Math.PI * 1.92, sliceAngle));
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(radius, 0);
  s.absarc(0, 0, radius, 0, angle, false);
  s.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.03, height - 0.04),
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Rounded wooden toy block with smooth beveled edges */
export function createToyCarBodyGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.92, -0.22);
  s.lineTo(0.92, -0.22);
  s.quadraticCurveTo(0.98, 0.08, 0.65, 0.14);
  s.lineTo(0.42, 0.18);
  s.quadraticCurveTo(0.22, 0.5, -0.05, 0.5);
  s.lineTo(-0.48, 0.5);
  s.quadraticCurveTo(-0.74, 0.45, -0.82, 0.16);
  s.quadraticCurveTo(-0.98, 0.08, -0.92, -0.22);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Tapered wooden toy tree trunk with flared root base (pivot at bottom y = 0) */
export function createOrganicTrunkGeometry(height = 1.2, baseR = 0.28, topR = 0.11): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseR * 1.18, 0),
    new THREE.Vector2(baseR * 0.96, height * 0.14),
    new THREE.Vector2(baseR * 0.68, height * 0.42),
    new THREE.Vector2(topR * 1.15, height * 0.78),
    new THREE.Vector2(topR, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001 && y < height * 0.28) {
      const ang = Math.atan2(z, x);
      const rootFlute = 1 + Math.sin(ang * 4) * 0.14 * (1 - y / (height * 0.28));
      pos.setX(i, x * rootFlute);
      pos.setZ(i, z * rootFlute);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Smooth grounded river stone / clay coastal boulder */
export function createOrganicRockGeometry(radius = 0.46, seed = 1.7): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const n =
      1 +
      Math.sin(ang * 3 + seed) * 0.11 +
      Math.cos(y * 5.2 - seed * 1.4) * 0.09 +
      Math.sin((x + z) * 4.5 + seed) * 0.06;
    x *= n;
    z *= n * 0.92;
    y *= y < 0 ? 0.48 : 0.78 * n;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Turned wooden peg figurine torso with rounded shoulder & grounded skirt rim (pivot y = 0) */
export function createPegBodyGeometry(
  baseRadius = 0.34,
  waistRadius = 0.26,
  shoulderRadius = 0.24,
  height = 0.94
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseRadius * 0.96, 0),
    new THREE.Vector2(baseRadius, height * 0.08),
    new THREE.Vector2(baseRadius * 0.92, height * 0.26),
    new THREE.Vector2(waistRadius, height * 0.56),
    new THREE.Vector2(shoulderRadius * 1.04, height * 0.84),
    new THREE.Vector2(shoulderRadius * 0.72, height * 0.97),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

/** Carved stepped diorama plinth for Harmony Crystals & Lore Shards (pivot y = 0) */
export function createSteppedPedestalGeometry(
  baseR = 0.48,
  topR = 0.34,
  height = 0.7
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseR, 0),
    new THREE.Vector2(baseR, height * 0.22),
    new THREE.Vector2(baseR * 0.84, height * 0.28),
    new THREE.Vector2(topR * 1.02, height * 0.78),
    new THREE.Vector2(topR * 1.12, height * 0.84),
    new THREE.Vector2(topR * 1.12, height * 0.96),
    new THREE.Vector2(topR * 0.95, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.computeVertexNormals();
  return geo;
}

/** Billowing curved triangular canvas sail for distant wooden sailboats */
export function createBillowingSailGeometry(width = 1.25, height = 2.0): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 10, 12);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = (y + height * 0.5) / height; // 0 bottom .. 1 top
    const taper = 1 - v * 0.82;
    const u = x / (width * 0.5); // -1 .. 1
    const nx = x * taper + width * 0.22 * v;
    const belly = Math.sin(v * Math.PI) * (1 - u * u * 0.45) * 0.32;
    pos.setXYZ(i, nx, y, belly);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Multi-petal storybook clay flower head with raised center bud (for InstancedMesh foliage) */
export function createBlossomHeadGeometry(radius = 0.14): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const addPart = (g: THREE.BufferGeometry) => {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    nonIdx.computeVertexNormals();
    const p = nonIdx.attributes.position as THREE.BufferAttribute;
    const n = nonIdx.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    g.dispose();
    if (nonIdx !== g) nonIdx.dispose();
  };

  // Short grounded stem
  const stem = new THREE.CylinderGeometry(0.018, 0.024, 0.14, 6);
  stem.translate(0, 0.07, 0);
  addPart(stem);

  // 5 rounded petals fanned around y = 0.14
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(radius * 0.45, 7, 6);
    petal.scale(1.1, 0.42, 0.85);
    petal.translate(Math.cos(a) * radius * 0.56, 0.14, Math.sin(a) * radius * 0.56);
    addPart(petal);
  }

  // Center pollen dome
  const center = new THREE.SphereGeometry(radius * 0.36, 8, 6);
  center.scale(1, 0.65, 1);
  center.translate(0, 0.155, 0);
  addPart(center);

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

