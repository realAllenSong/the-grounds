// Lamplight that really falls on things. Every lit material learns the lamps near it: a coarse map of Grounds says which four matter at each spot, a small table says where they hang and how strong they are.
// Must be the first of our modules to load, so that every material made after it knows the lamps.
import * as T from 'three'
const S = 1024, TW = 128, dead = (d, w, h, f, t, n) => { const x = new T.DataTexture(d, w, h, f, t); x.internalFormat = n; x.minFilter = x.magFilter = T.NearestFilter; x.unpackAlignment = 1; x.needsUpdate = true; return x }
export const LAMP = { lmI: { value: dead(new Uint16Array(4), 1, 1, T.RGBAIntegerFormat, T.UnsignedShortType, 'RGBA16UI') }, lmT: { value: dead(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType, 'RGBA32F') }, lmX: { value: new T.Vector4(0, 0, 1, 0) } }   // lmX: corner, size, how brightly they burn
// kinds: 0 a lantern on a post; 1 a globe under the colonnade ceiling, with the columns beside it; 2 a floodlight on the ground
const PARS = `#ifndef LAMPS_
#define LAMPS_
uniform highp usampler2D lmI;uniform highp sampler2D lmT;uniform vec4 lmX;
vec4 lmG(int i,int k){int n=i*3+k;return texelFetch(lmT,ivec2(n%${TW},n/${TW}),0);}
float lmLight(int id,vec3 W,out vec3 L,out vec3 tint){
  vec4 A=lmG(id,0),B=lmG(id,1),C=lmG(id,2);vec3 v=A.xyz-W;float d2=dot(v,v),R2=B.x*B.x,w=1.-d2*d2/(R2*R2);L=v*inversesqrt(d2+1e-6);tint=vec3(1.,.62,.30);if(w<=0.)return 0.;
  float f=A.w*w*w/(d2+.35);
  if(B.y<.5){f*=smoothstep(1.,.80,-L.y)*.92+.08;}
  else if(B.y<1.5){tint=vec3(1.,.70,.42);f*=1.-smoothstep(A.y+.30,A.y+.36,W.y);
    float s=C.x,q=(W.x-30.35*s)*s,a=(A.x-30.35*s)*s;                       // the row of columns stands between the globe and the grass
    if(q<0.){float t=a/(a-q),z=t*(W.z-A.z),y=mix(A.y,W.y,t),c=abs(fract(z/B.z)-.5)*B.z,soft=.02+.09*(1.-t);f*=smoothstep(.19-soft,.19+soft,c)*smoothstep(C.y-.12,C.y,y)*step(y,C.y+3.24);}
    f*=1.-step(33.45,W.x*s);}
  else{tint=vec3(1.,.74,.46);if(B.z>0.)f*=1.-step(B.z,W.y);f*=smoothstep(C.w,mix(C.w,1.,.6),dot(-L,C.xyz));}
  return f;}
#endif
`
const LOOP = `
#ifndef NO_LAMPS
if(lmX.w>0.){vec3 lW=cameraPosition+(vec4(geometryPosition,0.)*viewMatrix).xyz;vec2 lu=(lW.xz-lmX.xy)/lmX.z;if(lu.x>0.&&lu.y>0.&&lu.x<1.&&lu.y<1.){
  uvec4 li=texelFetch(lmI,ivec2(lu*${S}.),0);
  for(int k=0;k<4;k++){int id=int(li[k]);if(id==0)break;vec3 lL,lt;float lf=lmLight(id,lW,lL,lt)*lmX.w;if(lf<.002)continue;directLight.direction=normalize((viewMatrix*vec4(lL,0.)).xyz);directLight.color=lt*lf;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);reflectedLight.indirectDiffuse+=diffuseColor.rgb*lt*lf*.055;}}}
#endif
`
T.ShaderChunk.lights_pars_begin = PARS + T.ShaderChunk.lights_pars_begin
T.ShaderChunk.lights_fragment_begin += LOOP
// whatever a material does to its shader, the lamps come along; its own text still tells shaders apart
Object.defineProperty(T.Material.prototype, 'onBeforeCompile', { configurable: true, get() { return this._obc || plain }, set(f) { const g = function (s, r) { Object.assign(s.uniforms, LAMP); f.call(this, s, r) }; g.toString = () => f.toString(); this._obc = g } })
function plain(s) { Object.assign(s.uniforms, LAMP) }
const all = []
export const hang = (x, y, z, power, reach, o = {}) => { all.push({ x, y, z, p: power, r: reach, k: o.k || 0, bay: o.bay || 0, c: o.c || [0, 0, 0, 0] }) }   // y is up, z south
export function light(x0, z0, size) {
  const n = all.length + 1, h = Math.ceil(n * 3 / TW), t = new Float32Array(TW * h * 4); all.forEach((l, i) => { const o = (i + 1) * 12; t.set([l.x, l.y, l.z, l.p, l.r, l.k, l.bay, 0, ...l.c], o) })
  const I = new Uint16Array(S * S * 4), V = new Float32Array(S * S * 4), c = size / S
  all.forEach((l, i) => { const a = Math.max(0, Math.floor((l.x - l.r - x0) / c)), b = Math.min(S - 1, Math.ceil((l.x + l.r - x0) / c)), d = Math.max(0, Math.floor((l.z - l.r - z0) / c)), e = Math.min(S - 1, Math.ceil((l.z + l.r - z0) / c))
    for (let j = d; j <= e; j++) for (let k = a; k <= b; k++) { const dx = x0 + (k + .5) * c - l.x, dz = z0 + (j + .5) * c - l.z, q = dx * dx + dz * dz, w = 1 - q * q / l.r ** 4; if (w <= 0) continue; const f = l.p * w * w / (q + 6), o = (j * S + k) * 4; let s = 0; while (s < 4 && V[o + s] >= f) s++; if (s > 3) continue; for (let m = 3; m > s; m--) { V[o + m] = V[o + m - 1]; I[o + m] = I[o + m - 1] } V[o + s] = f; I[o + s] = i + 1 } })
  LAMP.lmI.value = dead(I, S, S, T.RGBAIntegerFormat, T.UnsignedShortType, 'RGBA16UI'); LAMP.lmT.value = dead(t, TW, h, T.RGBAFormat, T.FloatType, 'RGBA32F'); LAMP.lmX.value.set(x0, z0, size, LAMP.lmX.value.w); return n - 1
}
