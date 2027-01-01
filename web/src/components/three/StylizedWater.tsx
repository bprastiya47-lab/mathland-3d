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
  uniform vec4 uIslands[5]; // xy = center xz, z = baseRadius, w = seed
  uniform int uIslandCount;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  #include <fog_pars_fragment>

  float organicRadius(float angle, float baseR, float seed) {
    float wave =
      sin(angle * 3.0 + seed) * 0.045 +
      cos(angle * 5.0 - seed * 1.3) * 0.028 +
      sin(angle * 7.0 + seed * 0.7) * 0.014;
    return baseR * (1.0 + wave);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 41.23);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Dual-layer sunlit caustic web in shallow lagoons
  float causticPattern(vec2 p, float t) {
    vec2 uv1 = p * 0.55 + vec2(t * 0.14, -t * 0.11);
    vec2 uv2 = p * 0.62 + vec2(-t * 0.12, t * 0.15);
    float w1 = abs(sin(uv1.x * 2.1 + cos(uv1.y * 1.9 + t * 0.7)));
    float w2 = abs(cos(uv2.y * 2.3 + sin(uv2.x * 1.8 - t * 0.6)));
    float ridge = 1.0 - min(w1, w2);
    return pow(clamp(ridge, 0.0, 1.0), 4.2);
  }

  // Analytical capillary micro-ripple normal perturbation
  vec3 capillaryNormal(vec2 p, float t) {
    float nx =
      cos(p.x * 1.9 + p.y * 0.7 + t * 1.8) * 0.045 +
      cos(p.x * 3.4 - p.y * 2.1 - t * 2.3) * 0.028;
    float nz =
      sin(p.y * 2.1 - p.x * 0.9 + t * 1.6) * 0.045 +
      sin(p.y * 3.7 + p.x * 1.6 - t * 2.1) * 0.028;
    return vec3(-nx, 1.0, -nz);
  }

  void main() {
    float minDist = 999.0;
    for (int i = 0; i < 5; i++) {
      if (i < uIslandCount) {
        vec2 rel = vWorldPos.xz - uIslands[i].xy;
        float ang = atan(rel.y, rel.x);
        float effR = organicRadius(ang, uIslands[i].z, uIslands[i].w);
        float d = length(rel) - effR;
        minDist = min(minDist, d);
      }
    }

    vec3 N = normalize(vNormal + capillaryNormal(vWorldPos.xz, uTime) * 0.45);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Depth-based water gradient from translucent turquoise lagoon to deep sea
    float depthGrad = smoothstep(-0.2, 13.5, minDist);
    vec3 waterCol = mix(uShallow, uDeep, depthGrad);

    // Shallow sunlit underwater caustics fading smoothly away from coastlines
    float shallowMask = (1.0 - smoothstep(0.0, 5.2, minDist)) * step(-0.5, minDist);
    float caustics = causticPattern(vWorldPos.xz, uTime);
    vec3 causticTint = mix(uShallow * 1.35 + vec3(0.18, 0.22, 0.16), vec3(0.25, 0.35, 0.55), uNightMix);
    waterCol += causticTint * caustics * shallowMask * mix(0.42, 0.12, uNightMix);

    // Subsurface turquoise glow along backlit wave crests
    float crestMask = smoothstep(-0.06, 0.22, vWaveHeight);
    float backScatter = pow(max(dot(-V, L), 0.0), 2.8);
    vec3 sssTint = mix(vec3(0.08, 0.24, 0.24), vec3(0.04, 0.08, 0.16), uNightMix);
    waterCol += sssTint * (crestMask * 0.65 + crestMask * backScatter * 0.85);

    // Controlled Fresnel sky reflection preserving rich diorama color
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    waterCol = mix(waterCol, uSkyColor, fresnel * mix(0.36, 0.24, uNightMix));

    // Crisp sun / moon specular glints broken across micro-ripples
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), mix(88.0, 52.0, uNightMix));
    waterCol += uSunColor * spec * mix(1.05, 0.48, uNightMix);

    // Frothy organic shoreline surf & animated ripple rings
    float foamNoise = valueNoise(vWorldPos.xz * 1.45 + vec2(uTime * 0.26, -uTime * 0.2));
    float foamWave = sin(minDist * 3.8 - uTime * 2.5 + foamNoise * 2.1) * 0.5 + 0.5;
    float innerFoam = (1.0 - smoothstep(0.0, 0.78, abs(minDist) - foamNoise * 0.22));
    float outerRipple = (1.0 - smoothstep(0.45, 2.55, minDist)) * smoothstep(0.48, 0.88, foamWave) * (0.45 + foamNoise * 0.35);
    float foamMask = clamp(innerFoam * 0.92 + outerRipple, 0.0, 1.0) * step(-0.7, minDist);
    vec3 foamColor = mix(vec3(0.97, 0.99, 1.0), vec3(0.68, 0.78, 0.98), uNightMix * 0.65);
    waterCol = mix(waterCol, foamColor, foamMask * 0.88);

    // Subtle transparency right on shallow sandy shore edge
    float shoreAlpha = mix(0.86, 0.97, smoothstep(-0.1, 1.4, minDist));
    gl_FragColor = vec4(waterCol, shoreAlpha);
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
