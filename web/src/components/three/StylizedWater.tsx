import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ATMOSPHERE_PRESETS } from '../../systems/dayNight';
import { useGameStore } from '../../store/useGameStore';

export interface IslandFoamCircle {
  x: number;
  z: number;
  radius: number;
  seed?: number;
}

interface StylizedWaterProps {
  y?: number;
  size?: number;
  islands?: IslandFoamCircle[];
}

const WATER_VERT = `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  #include <fog_pars_vertex>

  // Sum of 3 gentle Gerstner-inspired waves + analytical normal
  vec3 gerstner(vec2 p, vec2 dir, float steepness, float wavelength, float speed, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, p) - c * uTime);
    float a = steepness / k;

    tangent += vec3(
      -d.x * d.x * (steepness * sin(f)),
      d.x * (steepness * cos(f)),
      -d.x * d.y * (steepness * sin(f))
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sin(f)),
      d.y * (steepness * cos(f)),
      -d.y * d.y * (steepness * sin(f))
    );
    return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
  }

  void main() {
    vec4 baseWp = modelMatrix * vec4(position, 1.0);
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);

    vec3 disp = vec3(0.0);
    disp += gerstner(baseWp.xz, vec2(1.0, 0.35), 0.11, 16.0, 0.48, tangent, binormal);
    disp += gerstner(baseWp.xz, vec2(-0.55, 0.85), 0.08, 11.0, 0.56, tangent, binormal);
    disp += gerstner(baseWp.xz, vec2(0.25, -0.95), 0.05, 6.5, 0.72, tangent, binormal);

    vec4 wp = vec4(baseWp.xyz + disp, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(cross(binormal, tangent));
    vWaveHeight = disp.y;

    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const WATER_FRAG = `
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSkyColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uNightMix;
  uniform vec4 uIslands[5];
  uniform int uIslandCount;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  #include <fog_pars_fragment>

  float organicRadius(float a, float r, float s) {
    return r * (1.0 + sin(a * 3.0 + s) * 0.045 + cos(a * 5.0 - s * 1.3) * 0.028 + sin(a * 7.0 + s * 0.7) * 0.014);
  }
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // tinggi riak: 4 lapis noise yang diputar agar tidak terlihat berulang
  float ripples(vec2 p) {
    float h = 0.0, a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      h += a * noise(p + uTime * (0.35 + 0.12 * float(i)));
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return h;
  }
  float caustic(vec2 p) {
    float a = noise(p * 1.3 + uTime * 0.25);
    float b = noise(p * 1.3 - uTime * 0.21 + 17.0);
    return pow(1.0 - abs(a - b), 9.0);
  }

  void main() {
    float dist = 999.0;
    for (int i = 0; i < 5; i++) {
      if (i < uIslandCount) {
        vec2 rel = vWorldPos.xz - uIslands[i].xy;
        dist = min(dist, length(rel) - organicRadius(atan(rel.y, rel.x), uIslands[i].z, uIslands[i].w));
      }
    }
    vec3 toCam = cameraPosition - vWorldPos;
    vec3 V = normalize(toCam);
    vec3 L = normalize(uSunDir);

    vec2 p = vWorldPos.xz * 0.55;
    const float e = 0.12;
    float h = ripples(p);
    // riak diratakan di kejauhan supaya tidak berkedip
    float strength = 0.85 / (1.0 + length(toCam) * 0.05);
    vec3 N = normalize(vNormal + vec3(h - ripples(p + vec2(e, 0.0)), 0.0, h - ripples(p + vec2(0.0, e))) / e * strength);

    float depth = 1.0 - exp(-max(dist, 0.0) * 0.28);
    vec3 body = mix(uShallow, uDeep, depth);
    vec3 sand = mix(vec3(0.86, 0.75, 0.52), vec3(0.12, 0.15, 0.24), uNightMix);
    float clear = exp(-max(dist, 0.0) * 1.1);
    body = mix(body, sand, clear * 0.55);
    body += caustic(vWorldPos.xz + N.xz) * clear * mix(0.45, 0.1, uNightMix);
    body *= 0.86 + 0.2 * max(dot(N, L), 0.0);
    body += uShallow * smoothstep(0.0, 0.22, vWaveHeight) * 0.12;

    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    vec3 sky = mix(uSkyColor, uSkyColor * vec3(0.45, 0.65, 0.95), pow(R.y, 0.6));
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 col = mix(body, sky, clamp(fresnel, 0.0, 0.75));

    float s = max(dot(R, L), 0.0);
    col += uSunColor * (pow(s, 420.0) * 1.6 + pow(s, 60.0) * 0.18) * mix(1.0, 0.4, uNightMix);

    float n = noise(vWorldPos.xz * 2.6 + uTime * 0.3);
    float edge = 1.0 - smoothstep(0.05, 0.42, abs(dist) + (n - 0.5) * 0.5);
    float band = smoothstep(0.82, 1.0, sin(dist * 4.5 - uTime * 2.0 + n * 2.5)) * (1.0 - smoothstep(0.3, 2.0, dist)) * smoothstep(0.35, 0.7, n);
    float foam = clamp(edge + band * 0.7, 0.0, 1.0) * step(-0.7, dist);
    col = mix(col, mix(vec3(0.96, 0.99, 1.0), vec3(0.6, 0.7, 0.9), uNightMix * 0.65), foam * 0.9);

    gl_FragColor = vec4(col, mix(0.88, 0.98, depth));
    #include <fog_fragment>
  }
`;

export function StylizedWater({
  y = -0.35,
  size = 280,
  islands = [{ x: 0, z: 0, radius: 6.4, seed: 1.1 }],
}: StylizedWaterProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const qualityMode = useGameStore((s) => s.qualityMode);
  const preset = ATMOSPHERE_PRESETS[timePhase];

  const mat = useMemo(() => {
    const padded = Array.from({ length: 5 }, (_, i) => {
      const isl = islands[i];
      return isl
        ? new THREE.Vector4(isl.x, isl.z, isl.radius, isl.seed ?? 1.0)
        : new THREE.Vector4(999, 999, 1, 0);
    });
    const customUniforms = {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(preset.waterShallow) },
      uDeep: { value: new THREE.Color(preset.waterDeep) },
      uSkyColor: { value: new THREE.Color(preset.skyHorizon) },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
      uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
      uNightMix: { value: preset.nightMix },
      uIslands: { value: padded },
      uIslandCount: { value: Math.min(islands.length, 5) },
    };
    return new THREE.ShaderMaterial({
      transparent: true,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, customUniforms]),
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
    });
  }, []);

  useEffect(() => {
    return () => {
      mat.dispose();
    };
  }, [mat]);

  const shallowTarget = useMemo(() => new THREE.Color(preset.waterShallow), [preset.waterShallow]);
  const deepTarget = useMemo(() => new THREE.Color(preset.waterDeep), [preset.waterDeep]);
  const skyTarget = useMemo(() => new THREE.Color(preset.skyHorizon), [preset.skyHorizon]);
  const sunColorTarget = useMemo(() => new THREE.Color(preset.sunColor), [preset.sunColor]);
  const sunDirTarget = useMemo(() => new THREE.Vector3(...preset.sunPos).normalize(), [preset.sunPos]);
  const islandSig = useRef('');

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    const k = Math.min(1, dt * 2.5);
    mat.uniforms.uShallow.value.lerp(shallowTarget, k);
    mat.uniforms.uDeep.value.lerp(deepTarget, k);
    mat.uniforms.uSkyColor.value.lerp(skyTarget, k);
    mat.uniforms.uSunColor.value.lerp(sunColorTarget, k);
    mat.uniforms.uSunDir.value.lerp(sunDirTarget, k);
    mat.uniforms.uNightMix.value = THREE.MathUtils.lerp(
      mat.uniforms.uNightMix.value,
      preset.nightMix,
      k
    );
    const sig = islands.map((i) => `${i.x},${i.z},${i.radius},${i.seed ?? 1}`).join('|');
    if (sig !== islandSig.current) {
      islandSig.current = sig;
      const arr = mat.uniforms.uIslands.value as THREE.Vector4[];
      for (let i = 0; i < 5; i++) {
        const isl = islands[i];
        if (isl) arr[i].set(isl.x, isl.z, isl.radius, isl.seed ?? 1.0);
        else arr[i].set(999, 999, 1, 0);
      }
      mat.uniforms.uIslandCount.value = Math.min(islands.length, 5);
    }
  });

  const segs = qualityMode === 'high' ? 88 : 48;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} receiveShadow>
      <planeGeometry args={[size, size, segs, segs]} />
    </mesh>
  );
}
