/** Panggung 3D mini-game: WebGL murni (ray marching), tanpa library tambahan. */
export const THEMES = ['sea', 'sky', 'meadow', 'market', 'cave'];
export const HEROES = ['sub', 'cannon', 'frog', 'car', 'si0', 'penguin'];
export const TARGETS = ['gate', 'balloon', 'plank', 'slot', 'pad', 'crate', 'door', 'wagon', 'weight', 'pot', 'plate', 'cone', 'bucket'];
export const SHAPES = ['lingkaran', 'segitiga', 'persegi', 'persegi_panjang', 'bola', 'tabung', 'kerucut', 'limas', 'balok', 'kubus'];

export type V3 = [number, number, number];
export interface StageState {
  theme: number; hero: number; target: number;
  targets: { pos: V3; state: number; shape: number; color: V3 }[];
  heroPos: V3; yaw: number; ball: V3 | null;
}

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime,uTheme,uHeroKind,uKind,uYaw; uniform int uN;
uniform vec4 uT[4]; uniform float uShape[4]; uniform vec3 uCol[4];
uniform vec3 uHero,uCam,uLook; uniform vec4 uBall;

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.03;a*=.5;}return v;}

float sph(vec3 p,float r){return length(p)-r;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float torus(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}

// bentuk geometri di dalam gerbang
float shape(vec3 p,float s){
 if(s<.5)return max(length(p.xy)-.48,abs(p.z)-.08);
 if(s<1.5){float t=max(abs(p.x)*.866+p.y*.5,-p.y)-.27;return max(t,abs(p.z)-.08);}
 if(s<2.5)return box(p,vec3(.42,.42,.08),.02);
 if(s<3.5)return box(p,vec3(.56,.32,.08),.02);
 p.xz*=rot(uTime*.8); p.yz*=rot(.35);
 if(s<4.5)return sph(p,.46);
 if(s<5.5)return cyl(p,.34,.44);
 if(s<6.5){float r=.42*clamp((.46-p.y)/.92,0.,1.);return max(length(p.xz)-r,abs(p.y)-.46)*.8;}
 if(s<7.5){float r=.44*clamp((.44-p.y)/.88,0.,1.);return max(max(abs(p.x),abs(p.z))-r,abs(p.y)-.44)*.8;}
 if(s<8.5)return box(p,vec3(.52,.3,.34),.03);
 return box(p,vec3(.36),.03);
}

// material: 1 lantai, 2..5 sasaran, 6 bentuk, 10+ pahlawan
vec2 targetObj(vec3 p,int i,vec4 t,float s){
 vec3 q=p-t.xyz; float m=2.+float(i);
 float bound=length(q)-1.5; if(bound>.4)return vec2(bound,m);
 if(t.w>1.5)q.x+=sin(uTime*40.)*.08;
 if(t.w>.5&&t.w<1.5)q/=1.+.08*sin(uTime*14.);
 vec2 r;
 if(uKind<.5){r=vec2(torus(q,.88,.14),m); if(s>-.5)r=U(r,vec2(shape(q,s),6.+float(i)*.01));}
 else if(uKind<1.5){q.y-=sin(uTime*1.6+float(i)*2.)*.08;
  r=vec2(ell(q-vec3(0,.12,0),vec3(.72,.86,.72)),m); r=U(r,vec2(cyl(q+vec3(0,1.05,0),.015,.3),30.));}
 else if(uKind<2.5){r=vec2(box(q,vec3(.88,.24,.45),.07),m);}
 else if(uKind<3.5){q.y+=.55;r=vec2(box(q,vec3(.9,.1,.9),.03),30.);r=U(r,vec2(box(q-vec3(0,.12,0),vec3(.76,.05,.76),.02),m));}
 else if(uKind<4.5){r=vec2(cyl(q+vec3(0,.35,0),.8,.16)-.06,m);r=U(r,vec2(cyl(q+vec3(0,.8,0),.3,.3),30.));}
 else if(uKind<5.5){r=vec2(box(q,vec3(.74,.68,.6),.14),m);}
 else if(uKind<6.5){r=vec2(box(q,vec3(.7,1.,.18),.12),m);r=U(r,vec2(sph(q-vec3(.48,-.15,.22),.09),31.));}
 else if(uKind<7.5){ // gerbong
  r=vec2(box(q-vec3(0,.05,0),vec3(.84,.44,.5),.12),m);r=U(r,vec2(box(q-vec3(0,.55,0),vec3(.94,.08,.58),.06),30.));
  vec3 w=vec3(abs(q.x)-.5,q.y+.48,q.z-.48);r=U(r,vec2(cyl(w.xzy,.24,.08)-.02,11.));r=U(r,vec2(cyl(w.xzy-vec3(0,.1,0),.08,.03),31.));}
 else if(uKind<8.5){ // anak timbangan
  float k=.66-.2*clamp(q.y+.45,0.,1.);r=vec2(max(length(q.xz)-k,abs(q.y)-.5)*.9-.04,m);r=U(r,vec2(torus(q-vec3(0,.66,0),.2,.07),30.));}
 else if(uKind<9.5){ // pot bunga
  float k=.48+.2*clamp(q.y+.5,0.,.8);r=vec2(max(length(q.xz)-k,abs(q.y+.15)-.42)*.85-.03,m);
  r=U(r,vec2(torus((q-vec3(0,.3,0)).xzy,.62,.08),m));r=U(r,vec2(ell(q-vec3(0,.52,0),vec3(.42,.3,.42)),17.));
  r=U(r,vec2(sph(vec3(abs(q.x)-.2,q.y-.76,q.z),.13),32.));}
 else if(uKind<10.5){ // piring pizza
  vec3 z=q;z.yz*=rot(-1.);r=vec2(cyl(z,.86,.07)-.02,30.);r=U(r,vec2(cyl(z-vec3(0,.1,0),.68,.06)-.03,m));
  r=U(r,vec2(torus((z-vec3(0,.14,0)).xzy,.68,.09),16.));r=U(r,vec2(sph(vec3(abs(z.x)-.28,z.y-.18,abs(z.z)-.24),.11),18.));}
 else if(uKind<11.5){ // es krim
  float k=.5*clamp((q.y+1.)/1.,0.,1.);r=vec2(max(length(q.xz)-k,abs(q.y+.5)-.5)*.8,33.);
  r=U(r,vec2(sph(q-vec3(0,.28,0),.55+.025*sin(q.x*22.)*sin(q.z*22.)),m));r=U(r,vec2(sph(q-vec3(0,.9,0),.15),18.));}
 else{ // ember ikan
  float k=.52+.18*clamp(q.y+.5,0.,1.);r=vec2(max(length(q.xz)-k,abs(q.y)-.46)*.85-.03,m);
  r=U(r,vec2(torus((q-vec3(0,.46,0)).xzy,.68,.07),30.));r=U(r,vec2(ell(q-vec3(0,.6,0),vec3(.14,.3,.1)),14.));}
 return r;
}

vec2 heroObj(vec3 p){
 vec3 q=p-uHero; float bound=length(q)-1.5; if(bound>.4)return vec2(bound,10.);
 q.xz*=rot(-uYaw); vec2 r; vec3 s=vec3(abs(q.x),q.yz);
 if(uHeroKind<.5){ // kapal selam, hidung menjauhi kamera
  q.y-=sin(uTime*2.)*.05; s=vec3(abs(q.x),q.yz);
  r=vec2(ell(q,vec3(.58,.52,.98)),10.);
  r=U(r,vec2(box(q-vec3(0,.55,.1),vec3(.24,.2,.3),.14),10.));
  r=U(r,vec2(cyl(q-vec3(0,.88,.1),.055,.2),30.));
  r=U(r,vec2(box(q-vec3(0,1.06,0),vec3(.07,.06,.17),.04),13.));
  r=U(r,vec2(torus((s-vec3(.55,.05,.05)).zyx,.18,.05),30.));
  r=U(r,vec2(ell(s-vec3(.53,.05,.05),vec3(.06,.16,.16)),14.));
  vec3 f=q-vec3(0,0,1.05); f.xy*=rot(uTime*9.);
  r=U(r,vec2(min(box(f,vec3(.34,.06,.03),.02),box(f,vec3(.06,.34,.03),.02)),13.));
 } else if(uHeroKind<1.5){ // meriam: laras meruncing, ring kuningan, roda berjari-jari
  vec3 c=q-vec3(0,.22,0); c.yz*=rot(-.48);           // c.z negatif = arah moncong
  float rad=.25+.09*clamp((c.z+.75)/1.35,0.,1.);
  float barrel=max(length(c.xy)-rad,abs(c.z+.12)-.74)-.015;
  barrel=max(barrel,-max(length(c.xy)-.15,c.z+.55));  // lubang moncong
  r=vec2(barrel*.9,15.);
  r=U(r,vec2(torus(c-vec3(0,0,-.84),.22,.07),31.));
  r=U(r,vec2(torus(c-vec3(0,0,-.3),.29,.045),31.));
  r=U(r,vec2(torus(c-vec3(0,0,.3),.33,.045),31.));
  r=U(r,vec2(sph(c-vec3(0,0,.66),.3),15.));
  r=U(r,vec2(sph(c-vec3(0,0,1.),.1),31.));
  vec3 w=vec3(abs(q.x)-.5,q.y+.2,q.z-.08);
  float tyre=torus(w.zyx,.43,.09);
  float ang=atan(w.z,w.y); float k=mod(ang+.3927,.7854)-.3927; float len=length(w.yz);
  float spoke=max(length(vec2(len*sin(k),w.x))-.04,len-.43);
  r=U(r,vec2(tyre,16.));
  r=U(r,vec2(spoke*.8,34.));
  r=U(r,vec2(cyl(w.yxz,.11,.11),31.));
  r=U(r,vec2(box(q-vec3(0,-.16,.1),vec3(.4,.14,.36),.07),34.));
  vec3 t=q-vec3(0,-.34,.62); t.yz*=rot(.42);
  r=U(r,vec2(box(t,vec3(.17,.1,.55),.05),16.));
 } else if(uHeroKind<2.5){ // katak
  r=vec2(ell(q,vec3(.68,.48,.62)),17.);
  r=U(r,vec2(sph(s-vec3(.3,.48,-.18),.23),17.));
  r=U(r,vec2(sph(s-vec3(.3,.52,-.37),.11),11.));
  r=U(r,vec2(ell(s-vec3(.55,-.36,.1),vec3(.3,.15,.45)),17.));
 } else if(uHeroKind<3.5){ // mobil, menghadap sasaran
  r=vec2(box(q,vec3(.55,.24,.88),.17),18.);
  r=U(r,vec2(box(q-vec3(0,.38,.1),vec3(.42,.24,.45),.2),14.));
  r=U(r,vec2(cyl((s-vec3(.55,-.25,0)-vec3(0,0,sign(q.z)*.52)).yxz,.22,.09)-.02,11.));
  r=U(r,vec2(sph(s-vec3(.3,.02,.86),.1),13.));
 } else if(uHeroKind<4.5){ // Si 0: angka nol
  vec3 z=q; z.y*=.76; r=vec2(torus(z,.45,.23),19.);
  r=U(r,vec2(sph(s-vec3(.16,.59,.23),.085),11.));
  r=U(r,vec2(sph(s-vec3(.18,.63,.29),.03),12.));
 } else { // penguin
  r=vec2(ell(q-vec3(0,.05,0),vec3(.52,.72,.48)),11.);
  r=U(r,vec2(ell(q-vec3(0,-.06,.17),vec3(.38,.54,.35)),12.));
  r=U(r,vec2(sph(s-vec3(.16,.42,.4),.09),12.));r=U(r,vec2(sph(s-vec3(.16,.42,.485),.045),11.));
  r=U(r,vec2(ell(q-vec3(0,.28,.5),vec3(.12,.07,.16)),13.));
  r=U(r,vec2(ell(s-vec3(.2,-.66,.18),vec3(.17,.08,.26)),13.));
 }
 return r;
}

float ground(vec3 p){
 float h=0.;
 if(uTheme<.5)h=fbm(p.xz*.5)*.5-.55; else if(uTheme>1.5&&uTheme<2.5)h=fbm(p.xz*.25)*.35-.3; else h=-.15;
 return p.y-h;
}
vec2 scene(vec3 p){
 vec2 r=vec2(ground(p)*.8,1.);
 for(int i=0;i<4;i++)if(i<uN)r=U(r,targetObj(p,i,uT[i],uShape[i]));
 r=U(r,heroObj(p));
 if(uBall.w>.5)r=U(r,vec2(sph(p-uBall.xyz,.24),11.));
 return r;
}
vec3 normalAt(vec3 p){vec2 e=vec2(.004,-.004);
 return normalize(e.xyy*scene(p+e.xyy).x+e.yyx*scene(p+e.yyx).x+e.yxy*scene(p+e.yxy).x+e.xxx*scene(p+e.xxx).x);}
float shadow(vec3 ro,vec3 l){float res=1.,t=.06;
 for(int i=0;i<22;i++){float h=scene(ro+l*t).x;res=min(res,9.*h/t);t+=clamp(h,.08,.6);if(res<.02||t>7.)break;}
 return clamp(res,0.,1.);}

vec3 skyColor(vec3 d){
 float h=clamp(d.y,0.,1.);
 if(uTheme<.5){float ray=pow(noise(vec2(d.x*14.+sin(uTime*.3),uTime*.25)),3.)*smoothstep(-.05,.25,d.y);
  return mix(vec3(.02,.24,.4),vec3(.22,.68,.82),smoothstep(-.2,.3,d.y))+ray*.22;}
 if(uTheme>3.5)return mix(vec3(.16,.1,.3),vec3(.05,.03,.12),h)+step(.985,noise(d.xy*70.))*.6;
 vec3 c=mix(vec3(.82,.92,1.),vec3(.2,.52,.9),pow(h*3.,.7));
 vec2 uv=d.xz/(d.y+.16)*1.3+uTime*.012;
 c=mix(c,vec3(1.),smoothstep(.48,.78,fbm(uv))*smoothstep(0.,.08,d.y)*.9);
 return c;
}

vec3 albedo(float m,vec3 p,out float gloss){
 gloss=.15;
 if(m<1.5){
  if(uTheme<.5)return mix(vec3(.6,.5,.33),vec3(.8,.7,.47),fbm(p.xz*2.5))*(.9+.2*noise(p.xz*30.));
  if(uTheme<2.5){float n=fbm(p.xz*1.3);vec3 g=mix(vec3(.16,.38,.08),vec3(.46,.66,.16),n);
   return g*(.8+.4*noise(p.xz*vec2(26.,22.)));}
  if(uTheme<3.5){float plank=floor(p.x*1.6);return vec3(.55,.33,.16)*(.75+.35*fbm(vec2(p.x*22.,p.z*1.2+plank*7.)))*(1.-.4*step(.96,fract(p.x*1.6)));}
  return mix(vec3(.2,.16,.3),vec3(.42,.36,.55),fbm(p.xz*1.7));
 }
 if(m<6.){for(int i=0;i<4;i++)if(abs(m-2.-float(i))<.1){
   float st=uT[i].w; gloss=.45;
   vec3 c=uKind<.5?vec3(.95,.68,.12):uKind<1.5?uCol[i]:uKind<2.5?vec3(.55,.32,.13)*(.75+.4*fbm(vec2(p.x*3.,p.y*26.))):
    uKind<3.5?vec3(.12,.16,.22):uKind<4.5?vec3(.5,.75,.18):uKind<5.5?vec3(.72,.47,.22)*(.8+.35*fbm(p.xy*vec2(2.,18.))):uKind<6.5?vec3(.6,.35,.15):uKind<7.5?uCol[i]:uKind<8.5?vec3(.2,.34,.52):uKind<9.5?vec3(.74,.3,.14):uKind<10.5?vec3(1.,.72,.2):uKind<11.5?uCol[i]:vec3(.16,.5,.72);
   if(st>.5&&st<1.5)c=vec3(.15,.75,.28); if(st>1.5)c=vec3(.86,.14,.14); return c;}}
 if(m<7.){gloss=.3;for(int i=0;i<4;i++)if(abs(m-6.-float(i)*.01)<.005)return uCol[i];}
 gloss=.5;
 if(m<10.5)return vec3(.98,.72,.05);
 if(m<11.5)return vec3(.03,.04,.07);
 if(m<12.5)return vec3(.95);
 if(m<13.5)return vec3(.95,.36,.05);
 if(m<14.5){gloss=.9;return vec3(.35,.7,.9);}
 if(m<15.5)return vec3(.04,.36,.66);
 if(m<16.5)return vec3(.36,.18,.07);
 if(m<17.5)return vec3(.18,.62,.16);
 if(m<18.5)return vec3(.82,.07,.06);
 if(m<19.5)return vec3(.88,.92,.95);
 if(m<30.5)return vec3(.25,.27,.3);
 if(m<31.5){gloss=.9;return vec3(.95,.75,.15);}
 if(m<32.5)return vec3(.95,.3,.55);
 if(m>33.5&&m<34.5)return vec3(.62,.34,.13)*(.85+.3*fbm(p.xy*vec2(3.,20.)));
 gloss=.1;return vec3(.78,.5,.2)*(1.-.35*step(.8,max(fract((p.x+p.y)*7.),fract((p.x-p.y)*7.))));
}

void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
 vec3 fw=normalize(uLook-uCam),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);
 vec3 rd=normalize(fw*2.2+uv.x*rt+uv.y*up);
 float t=0.;vec2 h=vec2(1.,0.);bool hit=false;
 for(int i=0;i<90;i++){h=scene(uCam+rd*t);if(h.x<.003*(1.+t*.15)){hit=true;break;}t+=h.x;if(t>45.)break;}
 vec3 col=skyColor(rd);
 if(hit){
  vec3 p=uCam+rd*t,n=normalAt(p),l=normalize(vec3(-.45,.8,.5));
  float gloss;vec3 base=albedo(h.y,p,gloss);
  float dif=max(dot(n,l),0.)*shadow(p+n*.02,l);
  float ao=clamp(.35+.65*scene(p+n*.25).x/.25,0.,1.);
  vec3 amb=mix(vec3(.3,.26,.22),vec3(.5,.62,.78),n.y*.5+.5);
  col=base*(amb*ao*.85+vec3(1.15,1.05,.9)*dif);
  col+=pow(max(dot(reflect(rd,n),l),0.),40.)*gloss*step(.001,dif);
  col+=skyColor(reflect(rd,n))*pow(1.-max(dot(n,-rd),0.),4.)*gloss*.6;
  if(uTheme<.5){float a=noise(p.xz*2.+uTime*.5),b=noise(p.xz*2.-uTime*.4+9.);
   col+=pow(1.-abs(a-b),10.)*.25*max(n.y,0.);}
  col=mix(col,skyColor(vec3(rd.x,.01,rd.z)),1.-exp(-max(t-length(uLook-uCam)-2.,0.)*(uTheme<.5?.09:.045)));
 }
 if(uTheme<.5){vec2 g=uv*vec2(9.,9.);g.y-=uTime*.9;vec2 c=floor(g);vec2 f=fract(g)-.5;
  float b=step(.93,hash(c));col+=b*(smoothstep(.16,.12,length(f))-smoothstep(.1,.06,length(f)))*.4;}
 gl_FragColor=vec4(col,1.);
}`;

export function camera(n: number, w: number, h: number) {
  const halfW = n * 1.25 + 0.2;
  const dist = Math.max(9.5, (4.4 * halfW * h) / Math.max(1, w) + 1);
  const look: V3 = [0, 1.05, 0.8];
  const cam: V3 = [0, look[1] + dist * 0.27, look[2] + dist * 0.96];
  return { cam, look };
}

/** Posisi titik 3D di layar (px), sama dengan kamera di shader */
export function project(p: V3, n: number, w: number, h: number) {
  const { cam, look } = camera(n, w, h);
  const f = look.map((v, i) => v - cam[i]);
  const len = Math.hypot(f[0], f[1], f[2]);
  const [, fy, fz] = f.map((v) => v / len);
  const r = p.map((v, i) => v - cam[i]);
  const z = r[1] * fy + r[2] * fz;
  const k = (2.2 * h) / z;
  return { x: w / 2 + r[0] * k, y: h / 2 - (r[1] * -fz + r[2] * fy) * k, unit: k };
}

/** Menggambar terus-menerus. Mengembalikan null jika WebGL tidak tersedia. */
export function createStage(canvas: HTMLCanvasElement, read: () => StageState) {
  const gl = canvas.getContext('webgl');
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);

  let raf = 0, scale = 1, last = 0, slow = 0, fast = 0;
  const frame = (ms: number) => {
    const s = read();
    // turunkan resolusi jika perangkat lambat
    slow = last && ms - last > 34 ? slow + 1 : Math.max(0, slow - 1);
    last = ms;
    fast = slow ? 0 : fast + 1;
    if (slow > 30 && scale > 0.6) { scale *= 0.85; slow = 0; }
    if (fast > 180 && scale < 1) { scale = Math.min(1, scale / 0.85); fast = 0; } // pulihkan ketajaman
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    // ikuti kerapatan layar (maks 2x), dibatasi ±2 juta piksel agar ray marching tetap lancar
    const q = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2_000_000 / Math.max(1, cw * ch))) * scale;
    const w = Math.max(1, Math.round(cw * q)), h = Math.max(1, Math.round(ch * q));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const n = Math.min(4, s.targets.length);
    const { cam, look } = camera(n, cw, ch);
    gl.uniform2f(U('uRes'), w, h);
    gl.uniform1f(U('uTime'), ms / 1000);
    gl.uniform1f(U('uTheme'), s.theme);
    gl.uniform1f(U('uHeroKind'), s.hero);
    gl.uniform1f(U('uKind'), s.target);
    gl.uniform1f(U('uYaw'), s.yaw);
    gl.uniform1i(U('uN'), n);
    for (let i = 0; i < n; i++) {
      const t = s.targets[i];
      gl.uniform4f(U(`uT[${i}]`), t.pos[0], t.pos[1], t.pos[2], t.state);
      gl.uniform1f(U(`uShape[${i}]`), t.shape);
      gl.uniform3fv(U(`uCol[${i}]`), t.color);
    }
    gl.uniform3fv(U('uHero'), s.heroPos);
    gl.uniform3fv(U('uCam'), cam);
    gl.uniform3fv(U('uLook'), look);
    gl.uniform4f(U('uBall'), ...(s.ball ?? [0, 0, 0]), s.ball ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
