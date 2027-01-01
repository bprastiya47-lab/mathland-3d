import * as THREE from 'three';

let cachedClayBump: THREE.DataTexture | null = null;
let cachedWoodBump: THREE.DataTexture | null = null;
let cachedStoneBump: THREE.DataTexture | null = null;
let cachedFabricBump: THREE.DataTexture | null = null;

function wrapMod(n: number, size: number): number {
  return ((n % size) + size) % size;
}

function tileHash(x: number, y: number, period: number, seed: number): number {
  const wx = wrapMod(x, period);
  const wy = wrapMod(y, period);
  const v = Math.sin(wx * 12.9898 + wy * 78.233 + seed * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

function smoothTileNoise(u: number, v: number, cells: number, seed: number): number {
  const fx = u * cells;
  const fy = v * cells;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const n00 = tileHash(x0, y0, cells, seed);
  const n10 = tileHash(x0 + 1, y0, cells, seed);
  const n01 = tileHash(x0, y0 + 1, cells, seed);
  const n11 = tileHash(x0 + 1, y0 + 1, cells, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function configureSeamlessBump(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  repeatX: number,
  repeatY: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Tactile matte polymer clay / subtle thumbprint micro-bump map */
export function getClayBumpMap(): THREE.DataTexture {
  if (cachedClayBump) return cachedClayBump;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = smoothTileNoise(u, v, 8, 1.3);
      const n2 = smoothTileNoise(u, v, 16, 4.7) * 0.55;
      const swirl =
        Math.sin((u * 3 + v * 2 + n1 * 0.45) * Math.PI * 2) * 0.14 +
        Math.cos((v * 5 - u * 2 + n2 * 0.3) * Math.PI * 2) * 0.08;
      const val = THREE.MathUtils.clamp((0.46 + (n1 * 0.65 + n2 * 0.35 - 0.5) * 0.55 + swirl) * 255, 0, 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  cachedClayBump = configureSeamlessBump(data, size, 2, 2);
  return cachedClayBump;
}

/** Seamless warm directional wood-grain bump map for planks, bridges, and turned peg toys */
export function getWoodGrainBumpMap(): THREE.DataTexture {
  if (cachedWoodBump) return cachedWoodBump;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = smoothTileNoise(u, v, 4, 2.1) * 0.42;
      const rings = Math.sin((u * 8 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const fibers = smoothTileNoise(u * 2, v * 0.5, 16, 7.3);
      const fine = smoothTileNoise(u, v, 32, 9.8) * 0.2;
      const val = THREE.MathUtils.clamp((rings * 0.55 + fibers * 0.32 + fine) * 255, 0, 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  cachedWoodBump = configureSeamlessBump(data, size, 2, 2);
  return cachedWoodBump;
}

/** Chalky mineral stone / cobblestone micro-pitting bump map */
export function getStoneGrainBumpMap(): THREE.DataTexture {
  if (cachedStoneBump) return cachedStoneBump;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = smoothTileNoise(u, v, 6, 3.1);
      const n2 = smoothTileNoise(u, v, 14, 6.4);
      const n3 = smoothTileNoise(u, v, 28, 11.2);
      const pit = n1 * 0.45 + n2 * 0.35 + n3 * 0.2;
      const val = THREE.MathUtils.clamp(pit * 255, 0, 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  cachedStoneBump = configureSeamlessBump(data, size, 2, 2);
  return cachedStoneBump;
}

/** Woven canvas / linen cross-hatch bump map for sails, awnings, and balloons */
export function getFabricWeaveBumpMap(): THREE.DataTexture {
  if (cachedFabricBump) return cachedFabricBump;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warpThread = Math.sin(u * 16 * Math.PI * 2) * 0.5 + 0.5;
      const weftThread = Math.sin(v * 16 * Math.PI * 2) * 0.5 + 0.5;
      const weave = warpThread * 0.5 + weftThread * 0.5;
      const val = THREE.MathUtils.clamp((0.35 + weave * 0.55) * 255, 0, 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  cachedFabricBump = configureSeamlessBump(data, size, 4, 4);
  return cachedFabricBump;
}

/**
 * Generates a studio-outdoor diorama PMREM environment texture for natural
 * IBL reflections on glossy eyes, brass hardware, water droplets, and clay.
 * Zero network fetches; returns null cleanly if WebGL PMREM is unavailable.
 */
export function createDioramaEnvMap(gl: THREE.WebGLRenderer): THREE.WebGLRenderTarget | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Sky-to-horizon-to-meadow equirectangular backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#60A5FA');
    grad.addColorStop(0.38, '#BAE6FD');
    grad.addColorStop(0.5, '#FEF3C7');
    grad.addColorStop(0.56, '#A7F3D0');
    grad.addColorStop(0.75, '#4ADE80');
    grad.addColorStop(1.0, '#0F766E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Warm tabletop key softbox reflection spot
    const sunGrad = ctx.createRadialGradient(178, 34, 2, 178, 34, 42);
    sunGrad.addColorStop(0.0, 'rgba(255, 251, 235, 0.98)');
    sunGrad.addColorStop(0.35, 'rgba(253, 230, 138, 0.65)');
    sunGrad.addColorStop(1.0, 'rgba(253, 230, 138, 0.0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(130, 0, 96, 80);

    // Cool sky fill softbox opposite key
    const fillGrad = ctx.createRadialGradient(58, 42, 4, 58, 42, 38);
    fillGrad.addColorStop(0.0, 'rgba(224, 242, 254, 0.85)');
    fillGrad.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.fillStyle = fillGrad;
    ctx.fillRect(18, 4, 80, 76);

    const equirect = new THREE.CanvasTexture(canvas);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.colorSpace = THREE.SRGBColorSpace;
    equirect.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const renderTarget = pmrem.fromEquirectangular(equirect);
    equirect.dispose();
    pmrem.dispose();
    return renderTarget;
  } catch {
    return null;
  }
}
