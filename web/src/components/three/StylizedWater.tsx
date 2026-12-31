import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ATMOSPHERE_PRESETS } from '../../systems/dayNight';
import { useGameStore } from '../../store/useGameStore';

interface IslandFoamCircle {
  x: number;
  z: number;
  radius: number;
}

interface StylizedWaterProps {
  y?: number;
  size?: number;
  islands?: IslandFoamCircle[];
}

const WATER_VERT = `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWave;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.28 + uTime * 1.25) * 0.10;
    float w2 = cos(wp.z * 0.32 - uTime * 1.05) * 0.08;
    wp.y += w1 + w2;
    vWave = w1 + w2;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = `
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform float uNightMix;
  uniform vec3 uIslands[5];
  uniform int uIslandCount;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    float minDist = 999.0;
    for (int i = 0; i < 5; i++) {
      if (i < uIslandCount) {
        float d = length(vWorldPos.xz - uIslands[i].xy) - uIslands[i].z;
        minDist = min(minDist, d);
      }
    }

    float depthGrad = smoothstep(-0.5, 16.0, minDist);
    vec3 col = mix(uShallow, uDeep, depthGrad);

    // Gentle sunlit shimmer ripples
    float shimmer = sin(vWorldPos.x * 0.55 + uTime * 1.4) * cos(vWorldPos.z * 0.55 - uTime * 1.2);
    col += vec3(0.05, 0.08, 0.10) * smoothstep(0.35, 0.95, shimmer) * (1.0 - uNightMix * 0.55);

    // Animated white shoreline foam ring around every island
    float foamWave = sin(minDist * 3.8 - uTime * 2.4) * 0.5 + 0.5;
    float innerFoam = 1.0 - smoothstep(0.0, 0.85, abs(minDist));
    float outerRipple = (1.0 - smoothstep(0.6, 2.2, minDist)) * smoothstep(0.55, 0.92, foamWave) * 0.55;
    float foamMask = clamp(innerFoam * 0.92 + outerRipple, 0.0, 1.0) * step(-0.6, minDist);
    vec3 foamColor = mix(vec3(0.96, 0.99, 1.0), vec3(0.68, 0.78, 0.98), uNightMix * 0.65);
    col = mix(col, foamColor, foamMask * 0.85);

    // Subtle horizon blend
    float distCenter = length(vWorldPos.xz);
    float edgeFade = smoothstep(38.0, 95.0, distCenter);
    col = mix(col, uShallow * 0.88, edgeFade * 0.35);

    gl_FragColor = vec4(col, 0.96);
  }
`;

export function StylizedWater({
  y = -0.35,
  size = 180,
  islands = [{ x: 0, z: 0, radius: 6.4 }],
}: StylizedWaterProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const preset = ATMOSPHERE_PRESETS[timePhase];

  const mat = useMemo(() => {
    const padded = Array.from({ length: 5 }, (_, i) => {
      const isl = islands[i];
      return isl ? new THREE.Vector3(isl.x, isl.z, isl.radius) : new THREE.Vector3(999, 999, 1);
    });
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uShallow: { value: new THREE.Color(preset.waterShallow) },
        uDeep: { value: new THREE.Color(preset.waterDeep) },
        uNightMix: { value: preset.nightMix },
        uIslands: { value: padded },
        uIslandCount: { value: Math.min(islands.length, 5) },
      },
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
    });
  }, []);

  const shallowTarget = useMemo(() => new THREE.Color(preset.waterShallow), [preset.waterShallow]);
  const deepTarget = useMemo(() => new THREE.Color(preset.waterDeep), [preset.waterDeep]);
  const islandSig = useRef('');

  useFrame((state, delta) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    const k = Math.min(1, delta * 3.0);
    mat.uniforms.uShallow.value.lerp(shallowTarget, k);
    mat.uniforms.uDeep.value.lerp(deepTarget, k);
    mat.uniforms.uNightMix.value = THREE.MathUtils.lerp(
      mat.uniforms.uNightMix.value,
      preset.nightMix,
      k
    );
    const sig = islands.map((i) => `${i.x},${i.z},${i.radius}`).join('|');
    if (sig !== islandSig.current) {
      islandSig.current = sig;
      const arr = mat.uniforms.uIslands.value as THREE.Vector3[];
      for (let i = 0; i < 5; i++) {
        const isl = islands[i];
        if (isl) arr[i].set(isl.x, isl.z, isl.radius);
        else arr[i].set(999, 999, 1);
      }
      mat.uniforms.uIslandCount.value = Math.min(islands.length, 5);
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} receiveShadow>
      <planeGeometry args={[size, size, 64, 64]} />
    </mesh>
  );
}
