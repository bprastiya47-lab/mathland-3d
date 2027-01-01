import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { ATMOSPHERE_PRESETS } from '../../systems/dayNight';
import { useGameStore } from '../../store/useGameStore';
import { createDioramaEnvMap } from './proceduralTextures';

interface AtmosphereRigProps {
  overrideSkyTop?: string;
  overrideSkyMid?: string;
  overrideSkyHorizon?: string;
  showCelestials?: boolean;
}

const SKY_VERT = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uCloudColor;
  uniform float uTime;
  uniform float uNightMix;
  uniform vec3 uSunDir;
  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunD = normalize(uSunDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Three-stop atmospheric sky gradient: Horizon -> Mid -> Zenith
    vec3 col = h < 0.34
      ? mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h))
      : mix(uMidColor, uTopColor, smoothstep(0.34, 0.92, h));

    // Warm Mie horizon haze glow around sun azimuth
    float sunDot = max(dot(dir, sunD), 0.0);
    float horizonBand = 1.0 - smoothstep(0.0, 0.52, h);
    vec3 mieTint = mix(vec3(1.0, 0.88, 0.68), vec3(0.55, 0.68, 0.95), uNightMix);
    col += mieTint * pow(sunDot, 4.0) * horizonBand * mix(0.28, 0.12, uNightMix);

    // Layered cottony clouds with sun-facing highlight rim
    if (dir.y > 0.015) {
      vec2 cloudUv = dir.xz / (dir.y + 0.24) * 1.15 + vec2(uTime * 0.013, uTime * 0.005);
      float n = fbm(cloudUv);
      float nLit = fbm(cloudUv + sunD.xz * 0.06);
      float cloudMask = smoothstep(0.46, 0.78, n) * smoothstep(0.015, 0.22, dir.y) * (1.0 - smoothstep(0.65, 0.98, dir.y));
      float rimLight = clamp((n - nLit) * 3.5 + 0.55, 0.25, 1.0);
      vec3 shadedCloud = mix(uCloudColor * 0.84, uCloudColor * 1.08, rimLight);
      col = mix(col, shadedCloud, cloudMask * mix(0.58, 0.18, uNightMix));
    }

    // Soft sun / moon atmospheric disc & halo
    vec3 haloColor = mix(vec3(1.0, 0.94, 0.78), vec3(0.75, 0.84, 1.0), uNightMix);
    col += haloColor * pow(sunDot, 22.0) * 0.34;
    col += haloColor * smoothstep(0.992, 0.997, sunDot) * 1.25;

    // Crisp horizon seam separating sky gradient and distant ocean
    if (dir.y < 0.0) {
      col = mix(uHorizonColor, col, smoothstep(-0.06, 0.0, dir.y));
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function AtmosphereRig({
  overrideSkyTop,
  overrideSkyMid,
  overrideSkyHorizon,
  showCelestials = true,
}: AtmosphereRigProps) {
  const timePhase = useGameStore((s) => s.timePhase);
  const qualityMode = useGameStore((s) => s.qualityMode);
  const story = useGameStore((s) => s.snapshot?.story);
  const preset = ATMOSPHERE_PRESETS[timePhase];
  const isNight = timePhase === 'night';
  const isHigh = qualityMode === 'high';
  const crystalsCount = (story?.crystals_unlocked ?? []).filter(Boolean).length;
  const finaleWon = Boolean(story?.defeated_duels?.includes('absolute_null'));
  const recoveryRatio = Math.min(1, (crystalsCount + (finaleWon ? 1 : 0)) / 5);
  const { gl, scene } = useThree();

  // Procedural diorama PMREM environment map for soft natural IBL reflections
  useEffect(() => {
    const prevEnv = scene.environment;
    const prevIntensity = scene.environmentIntensity;
    const target = createDioramaEnvMap(gl);
    if (target) {
      scene.environment = target.texture;
      scene.environmentIntensity = 0.72;
    }
    return () => {
      scene.environment = prevEnv;
      scene.environmentIntensity = prevIntensity;
      target?.dispose();
    };
  }, [gl, scene]);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color(overrideSkyTop ?? preset.skyTop) },
          uMidColor: { value: new THREE.Color(overrideSkyMid ?? preset.skyMid) },
          uHorizonColor: { value: new THREE.Color(overrideSkyHorizon ?? preset.skyHorizon) },
          uCloudColor: { value: new THREE.Color(preset.cloudTint) },
          uTime: { value: 0 },
          uNightMix: { value: preset.nightMix },
          uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      }),
    []
  );

  useEffect(() => {
    return () => {
      skyMat.dispose();
    };
  }, [skyMat]);

  const targetTop = useMemo(
    () => new THREE.Color(overrideSkyTop ?? preset.skyTop),
    [overrideSkyTop, preset.skyTop]
  );
  const targetMid = useMemo(
    () => new THREE.Color(overrideSkyMid ?? preset.skyMid),
    [overrideSkyMid, preset.skyMid]
  );
  const targetHorizon = useMemo(
    () => new THREE.Color(overrideSkyHorizon ?? preset.skyHorizon),
    [overrideSkyHorizon, preset.skyHorizon]
  );
  const targetFog = useMemo(
    () => new THREE.Color(overrideSkyHorizon ?? preset.fogColor),
    [overrideSkyHorizon, preset.fogColor]
  );
  const targetCloud = useMemo(() => new THREE.Color(preset.cloudTint), [preset.cloudTint]);
  const targetSunPos = useMemo(() => new THREE.Vector3(...preset.sunPos), [preset.sunPos]);
  const targetRimPos = useMemo(
    () => new THREE.Vector3(-preset.sunPos[0] * 0.65, 16, -preset.sunPos[2] * 0.65),
    [preset.sunPos]
  );
  const targetSunColor = useMemo(() => new THREE.Color(preset.sunColor), [preset.sunColor]);
  const targetRimColor = useMemo(() => new THREE.Color(preset.hemiSky), [preset.hemiSky]);
  const targetHemiSky = useMemo(() => new THREE.Color(preset.hemiSky), [preset.hemiSky]);
  const targetHemiGround = useMemo(() => new THREE.Color(preset.hemiGround), [preset.hemiGround]);
  const targetAmbient = useMemo(() => new THREE.Color(preset.ambientColor), [preset.ambientColor]);

  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambLightRef = useRef<THREE.AmbientLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);
  const tmpVec = useRef(new THREE.Vector3());
  const moonRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = Math.min(1, dt * 2.2);
    skyMat.uniforms.uTime.value = state.clock.elapsedTime;
    skyMat.uniforms.uTopColor.value.lerp(targetTop, k);
    skyMat.uniforms.uMidColor.value.lerp(targetMid, k);
    skyMat.uniforms.uHorizonColor.value.lerp(targetHorizon, k);
    skyMat.uniforms.uCloudColor.value.lerp(targetCloud, k);
    skyMat.uniforms.uNightMix.value = THREE.MathUtils.lerp(
      skyMat.uniforms.uNightMix.value,
      preset.nightMix,
      k
    );
    tmpVec.current.copy(targetSunPos).normalize();
    skyMat.uniforms.uSunDir.value.lerp(tmpVec.current, k).normalize();

    const targetEnvIntensity = 0.74 * (1 - preset.nightMix * 0.52);
    scene.environmentIntensity = THREE.MathUtils.lerp(
      scene.environmentIntensity ?? 0.72,
      targetEnvIntensity,
      k
    );

    if (fogRef.current) fogRef.current.color.lerp(targetFog, k);
    if (bgRef.current) bgRef.current.lerp(targetFog, k);
    if (dirLightRef.current) {
      dirLightRef.current.position.lerp(targetSunPos, k);
      dirLightRef.current.color.lerp(targetSunColor, k);
      const recoveredSun = preset.sunIntensity + recoveryRatio * (isNight ? 0.05 : 0.14);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(
        dirLightRef.current.intensity,
        recoveredSun,
        k
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.position.lerp(targetRimPos, k);
      rimLightRef.current.color.lerp(targetRimColor, k);
      const targetRimIntensity = isNight ? 0.24 : 0.36;
      rimLightRef.current.intensity = THREE.MathUtils.lerp(
        rimLightRef.current.intensity,
        targetRimIntensity,
        k
      );
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(targetHemiSky, k);
      hemiLightRef.current.groundColor.lerp(targetHemiGround, k);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        preset.hemiIntensity,
        k
      );
    }
    if (ambLightRef.current) {
      ambLightRef.current.color.lerp(targetAmbient, k);
      ambLightRef.current.intensity = THREE.MathUtils.lerp(
        ambLightRef.current.intensity,
        preset.ambientIntensity,
        k
      );
    }
    if (moonRef.current) {
      moonRef.current.rotation.y += dt * 0.08;
    }
  });

  const shadowSize = isHigh ? 2048 : 1024;

  return (
    <>
      <color ref={bgRef} attach="background" args={[overrideSkyHorizon ?? preset.fogColor]} />
      <fog ref={fogRef} attach="fog" args={[overrideSkyHorizon ?? preset.fogColor, 62, 165]} />

      {/* Three-Stop Atmospheric Sky Dome with Layered Rim-Lit Clouds & Sun/Moon Halo */}
      <mesh material={skyMat} scale={165}>
        <sphereGeometry args={[1, 28, 18]} />
      </mesh>

      {/* Photographed Diorama Three-Point + Hemisphere Lighting */}
      <ambientLight ref={ambLightRef} color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        ref={hemiLightRef}
        color={preset.hemiSky}
        groundColor={preset.hemiGround}
        intensity={preset.hemiIntensity}
      />
      <directionalLight
        ref={dirLightRef}
        castShadow
        position={preset.sunPos}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={2}
        shadow-camera-far={98}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
        shadow-radius={3.2}
      />
      {/* Soft Cool Back/Rim Fill Light separating figurine silhouettes */}
      <directionalLight
        ref={rimLightRef}
        position={[-preset.sunPos[0] * 0.65, 16, -preset.sunPos[2] * 0.65]}
        color={preset.hemiSky}
        intensity={isNight ? 0.24 : 0.36}
      />

      {/* Moon & Stars at Night */}
      {showCelestials && isNight && (
        <>
          <Stars radius={85} depth={35} count={isHigh ? 1300 : 600} factor={3.2} saturation={0.2} fade speed={0.7} />
          <mesh ref={moonRef} position={[-32, 34, -52]}>
            <sphereGeometry args={[3.4, 20, 20]} />
            <meshStandardMaterial
              color="#FEF9C3"
              emissive="#FDE68A"
              emissiveIntensity={1.65}
              roughness={0.6}
            />
          </mesh>
        </>
      )}

      {/* High quality: Selective Bloom + subtle Photographic Vignette + ACES Filmic ToneMapping */}
      {isHigh && (
        <EffectComposer multisampling={2}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.08}
            luminanceSmoothing={0.28}
            intensity={isNight ? 0.52 : 0.26}
          />
          <Vignette eskil={false} offset={0.24} darkness={0.26} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}
