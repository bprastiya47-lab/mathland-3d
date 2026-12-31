import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { ATMOSPHERE_PRESETS } from '../../systems/dayNight';
import { useGameStore } from '../../store/useGameStore';

interface AtmosphereRigProps {
  overrideSkyTop?: string;
  overrideSkyHorizon?: string;
}

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  varying vec3 vWorldPos;
  void main() {
    float h = normalize(vWorldPos).y;
    float t = clamp(pow(max(h, 0.0), 0.58), 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uTopColor, t);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function AtmosphereRig({ overrideSkyTop, overrideSkyHorizon }: AtmosphereRigProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const preset = ATMOSPHERE_PRESETS[timePhase];
  const isNight = timePhase === 'night';

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color(overrideSkyTop ?? preset.skyTop) },
          uHorizonColor: { value: new THREE.Color(overrideSkyHorizon ?? preset.skyHorizon) },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      }),
    []
  );

  const targetTop = useMemo(
    () => new THREE.Color(overrideSkyTop ?? preset.skyTop),
    [overrideSkyTop, preset.skyTop]
  );
  const targetHorizon = useMemo(
    () => new THREE.Color(overrideSkyHorizon ?? preset.skyHorizon),
    [overrideSkyHorizon, preset.skyHorizon]
  );
  const moonRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const k = Math.min(1, delta * 3.5);
    skyMat.uniforms.uTopColor.value.lerp(targetTop, k);
    skyMat.uniforms.uHorizonColor.value.lerp(targetHorizon, k);
    if (moonRef.current) {
      moonRef.current.rotation.y += delta * 0.08;
    }
  });

  return (
    <>
      <color attach="background" args={[overrideSkyHorizon ?? preset.fogColor]} />
      <fog attach="fog" args={[overrideSkyHorizon ?? preset.fogColor, 32, 115]} />

      {/* Smooth Gradient Sky Dome */}
      <mesh material={skyMat} scale={140}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>

      {/* Soft Cozy Lighting (Never Pitch-Black Shadows!) */}
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        color={preset.hemiSky}
        groundColor={preset.hemiGround}
        intensity={preset.hemiIntensity}
      />
      <directionalLight
        castShadow
        position={preset.sunPos}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={2}
        shadow-camera-far={90}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0005}
      />

      {/* Night Stars, Glowing Moon & Warm Fireflies */}
      {isNight && (
        <>
          <Stars radius={75} depth={30} count={1400} factor={3.2} saturation={0.2} fade speed={0.8} />
          <mesh ref={moonRef} position={[-22, 26, -34]}>
            <sphereGeometry args={[2.6, 24, 24]} />
            <meshStandardMaterial
              color="#FEF9C3"
              emissive="#FDE68A"
              emissiveIntensity={1.6}
              roughness={0.6}
            />
          </mesh>
          <Sparkles
            count={46}
            scale={[28, 6, 28]}
            position={[0, 2.8, 0]}
            size={3.2}
            speed={0.45}
            color="#FDE047"
          />
        </>
      )}

      {/* Selective Subtle Bloom strictly on glowing lamps, windows, crystals & Si 0 night aura */}
      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.08}
          luminanceSmoothing={0.25}
          intensity={isNight ? 0.55 : 0.34}
        />
      </EffectComposer>
    </>
  );
}
