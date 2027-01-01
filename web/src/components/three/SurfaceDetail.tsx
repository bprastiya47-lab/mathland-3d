/** Memberi tekstur prosedural (daun, kayu, batu, genteng, plester) pada benda di dalamnya. */
import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type Kind = 'leaf' | 'wood' | 'stone' | 'roof' | 'plaster';

export const SURFACE_GLSL = `
float sHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float sNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(sHash(i),sHash(i+vec2(1.0,0.0)),f.x),mix(sHash(i+vec2(0.0,1.0)),sHash(i+vec2(1.0,1.0)),f.x),f.y);}
vec3 leafSurface(vec3 c, vec2 p){
  float clump=sNoise(p*5.0), tip=sNoise(p*19.0);
  return c*(0.62+0.5*clump+0.22*tip) + vec3(0.07,0.08,0.0)*smoothstep(0.65,0.95,tip);
}
vec3 woodSurface(vec3 c, vec2 p){
  float grain=sNoise(vec2(p.x*2.0, p.y*30.0+sNoise(p*3.0)*3.0));
  float knot=smoothstep(0.8,0.95,sNoise(p*vec2(3.0,8.0)));
  return c*(0.68+0.6*grain)*(1.0-0.35*knot);
}
vec3 stoneSurface(vec3 c, vec2 p){
  vec2 g=p*vec2(2.2,3.6); g.x+=mod(floor(g.y),2.0)*0.5;
  vec2 f=abs(fract(g)-0.5);
  float mortar=max(step(0.46,f.x),step(0.43,f.y));
  vec3 block=c*(0.8+0.35*sHash(floor(g))+0.2*sNoise(p*14.0));
  return mix(block, c*0.55, mortar);
}
vec3 roofSurface(vec3 c, vec2 p){
  vec2 g=p*vec2(4.0,5.0); g.x+=mod(floor(g.y),2.0)*0.5;
  vec2 f=fract(g);
  float curve=0.18*(1.0-pow(2.0*f.x-1.0,2.0));
  float shade=0.65+0.55*smoothstep(0.0,0.7,f.y-curve+0.15);
  return c*shade*(0.85+0.3*sHash(floor(g)));
}
vec3 plasterSurface(vec3 c, vec2 p){
  return c*(0.86+0.18*sNoise(p*3.0)+0.08*sNoise(p*22.0));
}
`;

function kindOf(color: THREE.Color): Kind | null {
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl, THREE.SRGBColorSpace);
  const h = hsl.h * 360;
  if (hsl.l > 0.78) return 'plaster';
  if (hsl.s < 0.22) return hsl.l > 0.2 ? 'stone' : null;
  if (h >= 70 && h <= 170) return 'leaf';
  if (h >= 12 && h <= 45 && hsl.l < 0.55) return 'wood';
  if ((h < 12 || h > 340) && hsl.s > 0.4) return 'roof';
  return null;
}

const ROUND = /Sphere|Icosahedron|Dodecahedron|Cone/;

function apply(mesh: THREE.Mesh, material: THREE.Material) {
  const mat = material as THREE.MeshStandardMaterial;
  // lewati bahan yang sudah punya shader sendiri (misalnya tanah pulau) atau tembus pandang
  if (!mat.isMeshStandardMaterial || mat.transparent || mat.userData.surface !== undefined) return;
  if (mat.emissive.getHex() !== 0) return; // lampu dan kristal dibiarkan
  if (Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile')) return;
  const kind = kindOf(mat.color);
  mat.userData.surface = kind;
  if (!kind) return;
  const lumpy = kind === 'leaf' && ROUND.test(mesh.geometry.type);
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfPos;\nvarying vec3 vSurfNormal;\n' + (lumpy ? SURFACE_GLSL : ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${lumpy ? 'transformed *= 1.0 + (sNoise(position.xy*5.0 + position.z*3.7) - 0.5) * 0.26;' : ''}
        vec4 surfPos = vec4(transformed, 1.0);
        vec3 surfNormal = objectNormal;
        #ifdef USE_INSTANCING
          surfPos = instanceMatrix * surfPos;
          surfNormal = mat3(instanceMatrix) * surfNormal;
        #endif
        vSurfPos = (modelMatrix * surfPos).xyz;
        vSurfNormal = mat3(modelMatrix) * surfNormal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfPos;\nvarying vec3 vSurfNormal;\n' + SURFACE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(normalize(vSurfNormal));
        vec2 surfUv = an.y > 0.7 ? vSurfPos.xz : (an.x > an.z ? vSurfPos.zy : vSurfPos.xy);
        diffuseColor.rgb = ${kind}Surface(diffuseColor.rgb, surfUv);`);
  };
  mat.customProgramCacheKey = () => `surface-${kind}-${lumpy}`;
  mat.needsUpdate = true;
}

export function SurfaceDetail({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const frames = useRef(0);
  // diperiksa berkala karena sebagian benda dimuat belakangan
  useFrame(() => {
    if (frames.current++ % 90 !== 0) return;
    group.current?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => apply(mesh, m));
    });
  });
  return <group ref={group}>{children}</group>;
}
