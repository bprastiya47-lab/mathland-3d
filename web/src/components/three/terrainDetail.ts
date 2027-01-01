/** Tekstur pasir dan rumput prosedural untuk permukaan pulau (dipasang ke meshStandardMaterial) */
export const TERRAIN_GLSL = `
float tHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float tNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(tHash(i),tHash(i+vec2(1.0,0.0)),f.x),mix(tHash(i+vec2(0.0,1.0)),tHash(i+vec2(1.0,1.0)),f.x),f.y);}
vec3 terrain(vec3 base, vec2 p){
  float big = tNoise(p*0.45)*0.65 + tNoise(p*1.3)*0.35;
  float fine = tNoise(p*11.0);
  if (base.g > base.r * 1.15) {
    vec3 grass = mix(base*0.72, base*vec3(1.12,1.08,0.8), smoothstep(0.25,0.75,big));
    return grass * (0.84 + 0.32*tNoise(p*vec2(17.0,15.0)));
  }
  float ripple = sin((p.x*0.8 + p.y*0.5 + tNoise(p*0.7)*2.5)*6.0);
  vec3 sand = base * (0.82 + 0.26*big) * (0.94 + 0.12*fine) * (1.0 + 0.035*ripple);
  sand = mix(sand, base*0.55, step(0.93, tNoise(p*23.0))*0.6);
  return sand;
}
`;

export function addTerrainDetail(shader: { vertexShader: string; fragmentShader: string }) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainPos;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainPos;\n' + TERRAIN_GLSL)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = terrain(diffuseColor.rgb, vTerrainPos.xz);');
}
