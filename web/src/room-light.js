// Light inside a building, worked out from the room itself: daylight through its own windows, its own lamps, what the floor and walls throw back,
// and the dark under a table. The room is cut into small cubes (room-voxel.js, beside the page); the graphics card then follows light between them
// into a grid of points a hand or two apart, a little each frame, and stops when it has settled. Every surface reads the grid.
import * as T from 'three'
const AW = 768, AH = 384, DMAX = 4, N0 = 96, V3 = (...a) => ({ value: new T.Vector3(...a) }), V4 = (...a) => ({ value: new T.Vector4(...a) })
const no2 = new T.DataTexture(new Uint8Array(4), 1, 1); no2.needsUpdate = true; const no3 = new T.Data3DTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); no3.needsUpdate = true; const noA = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1); noA.needsUpdate = true
const noS = new T.DepthTexture(1, 1, T.UnsignedIntType); noS.compareFunction = T.LessEqualCompare; noS.image = { width: 1, height: 1 }
// what the surfaces read. rO: the plan's turn and origin. o, s, n, g: a grid's corner, size, points each way and spacing. rM: how much the grid counts, how far from the last grid to this one
export const LU = { rF0: { value: no2 }, rF1: { value: no2 }, rV: { value: no3 }, rK: { value: noA }, rP: { value: no2 }, rSun: { value: null }, rO: V4(1, 0, 0, 0), ro0: V3(), rs0: V3(1, 1, 1), rn0: V4(1, 1, 1, 1), rg0: V4(1, 1, 1, 1), ro1: V3(), rs1: V3(1, 1, 1), rn1: V4(1, 1, 1, 1), rg1: V4(1, 1, 1, 1), rb0: V3(0, 0, 0), rb1: V3(0, 0, 0), rM: V4(0, 1, 0, 0), rd: { value: .15 }, rX: { value: new T.Matrix4() }, rS: V4(0, 1, 0, 0), rE: { value: new T.Color(0, 0, 0) }, rDay: { value: new T.Color(1, 1, 1) }, rT: { value: 0 }, rHas: V4(0, 0, 0, 0) }
const GRID = `
void vol(sampler2D F,vec3 l,vec4 n,vec4 g,out vec3 R0,out mat3 R1){float z=clamp(n.z*pow(clamp(l.z/g.z,0.,1.),g.w)-.5,0.,n.z-1.001),k=floor(z),f=z-k;vec2 q=clamp(l.xy/g.xy,vec2(.5),n.xy-.5),S=vec2(${AW}.,${AH * 3}.),a=(vec2(mod(k,n.w),floor(k/n.w+1e-4))*n.xy+q)/S;k+=1.;vec2 b=(vec2(mod(k,n.w),floor(k/n.w+1e-4))*n.xy+q)/S;
  for(int c=0;c<3;c++){vec2 o=vec2(0.,float(c)/3.);vec4 t=mix(textureLod(F,a+o,0.),textureLod(F,b+o,0.),f);R0[c]=t.x;R1[c]=t.yzw;}}
void side(sampler2D F,vec3 l,vec3 m,vec3 o,vec4 n,vec4 g,out vec3 R0,out mat3 R1){vec3 p=l+o;float z=clamp(n.z*pow(clamp(p.z/g.z,0.,1.),g.w)-.5,0.,n.z-1.001),k=floor(z),f=z-k,S=0.;vec2 u=clamp(p.xy/g.xy-.5,vec2(0.),n.xy-1.001),b=floor(u),h=u-b;R0=vec3(0.);R1=mat3(0.);
  for(int i=0;i<8;i++){vec3 e=vec3(float(i&1),float((i>>1)&1),float(i>>2));float K=k+e.z;vec3 P=vec3((b+e.xy+.5)*g.xy,g.z*pow((K+.5)/n.z,1./g.w)),t=mix(1.-vec3(h,f),vec3(h,f),e);float w=t.x*t.y*t.z*(smoothstep(.35,.85,dot(P-l,m)/g.x)+1e-3);if(w<1e-4)continue;ivec2 q=ivec2(vec2(mod(K,n.w),floor(K/n.w+1e-4))*n.xy+b+e.xy);vec4 G=texelFetch(F,q+ivec2(0,${AH}),0);w*=G.x+.002;S+=w;R0.g+=G.x*w;R1[1]+=G.yzw*w;G=texelFetch(F,q,0)*w;R0.r+=G.x;R1[0]+=G.yzw;G=texelFetch(F,q+ivec2(0,${AH * 2}),0)*w;R0.b+=G.x;R1[2]+=G.yzw;}
  S=1./max(S,1e-7);R0*=S;R1*=S;}
vec3 away(vec3 l,vec3 n,vec4 N,vec4 g){vec3 o=n*vec3(g.xy*.62,clamp(.5*g.z/N.z,.07,.22));vec2 s=l.xy/g.xy-.5;if(abs(n.x)>.995)o.x=((n.x>0.?ceil(s.x+.12):floor(s.x-.12))-s.x)*g.x;if(abs(n.y)>.995)o.y=((n.y>0.?ceil(s.y+.12):floor(s.y-.12))-s.y)*g.y;return o;}
vec3 irr(vec3 R0,mat3 R1,vec3 N){vec3 L=vec3(length(R1[0]),length(R1[1]),length(R1[2]))+1e-6,r=min(L/max(R0,vec3(1e-5)),vec3(.97)),q=clamp(.5+.5*(N*R1)/L,0.,1.),p=1.+2.*r,a=(1.-r)/(1.+r);return max(R0,vec3(0.))*(a+(1.-a)*(p+1.)*pow(q,p));}
vec3 into(vec4 O,vec3 W){vec2 p=vec2(W.x-O.z,-W.z-O.w);return vec3(p.x*O.x+p.y*O.y,-p.x*O.y+p.y*O.x,W.y);}
vec3 turn(vec4 O,vec3 N){return vec3(N.x*O.x-N.z*O.y,-N.x*O.y-N.z*O.x,N.y);}
`
const TRACE = `
float far_(vec3 p){return textureLod(vox,p/vs,0.).a*${DMAX}.;}
bool gone_(vec3 p){return any(lessThan(p,vec3(0.)))||any(greaterThan(p,vs));}
vec3 slope_(vec3 p){vec2 e=vec2(1.,-1.)*vd*.9;vec3 n=e.xyy*far_(p+e.xyy)+e.yyx*far_(p+e.yyx)+e.yxy*far_(p+e.yxy)+e.xxx*far_(p+e.xxx);float l=length(n);return l>1e-5?n/l:vec3(0.);}
vec4 cube_(vec3 p){ivec3 S=textureSize(vox,0);return texelFetch(vox,clamp(ivec3(p/vd),ivec3(0),S-1),0);}
`
// ---- what the interior material includes: glow is the light at a place and how far the grid can be trusted there; sunny the sun's reach; mirrored what a polished thing shows of the room, a look along r to the first thing in the way
export const LIGHT = `uniform sampler2D rF0,rF1,rP;uniform sampler3D rV;uniform sampler2DArray rK;uniform sampler2DShadow rSun;uniform vec4 rO,rn0,rg0,rn1,rg1,rM,rS,rHas;uniform vec3 ro0,rs0,ro1,rs1,rb0,rb1,rE,rDay;uniform float rd,rT;uniform mat4 rX;
#define vox rV
#define vs rs1
#define vd rd
${GRID}${TRACE}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float bent=0.;
void look_(sampler2D F,vec3 l,vec3 n,vec4 N,vec4 g,out vec3 R0,out mat3 R1){if(bent>.5&&abs(n.z)<.995)side(F,l,n,n*vec3(g.xy*mix(.85,1.75,smoothstep(.998,.97,max(abs(n.x),abs(n.y)))),clamp(.5*g.z/N.z,.07,.22)),N,g,R0,R1);else vol(F,l+away(l,n,N,g),N,g,R0,R1);}
float glow(vec3 W,vec3 N,out vec3 R0,out mat3 R1){vec3 p=into(rO,W),n=turn(rO,N),l=p-ro1;float k=0.;R0=vec3(0.);R1=mat3(0.);
  vec3 e=min(l,rs1-l);float w=rM.x*clamp(min(e.x,e.y)/.9,0.,1.)*step(-.3,e.z);
  float q_=length(p.xy+n.xy*.25);if(q_>rb1.y&&l.z<rb1.x)l.z=min(l.z,rb1.z);
  if(w>0.){look_(rF1,l,n,rn1,rg1,R0,R1);k=w;}
  if(rM.y<1.){vec3 a=p-ro0,f=min(a,rs0-a);float u=rM.z*clamp(min(f.x,f.y)/.9,0.,1.)*step(-.3,f.z);vec3 A=vec3(0.);mat3 B=mat3(0.);if(q_>rb0.y&&a.z<rb0.x)a.z=min(a.z,rb0.z);if(u>0.)look_(rF0,a,n,rn0,rg0,A,B);float m=mix(u<=0.?1.:0.,1.,rM.y);if(w<=0.)m=0.;R0=mix(A,R0,m);R1=B*(1.-m)+R1*m;k=mix(u,w,rM.y);}
  return k;}
float sunny(vec3 W,vec3 N){vec4 q=rX*vec4(W+N*.026,1.);if(rS.w<=0.||any(lessThan(q.xyz,vec3(0.)))||any(greaterThan(q.xyz,vec3(1.))))return 0.;float a=ign(gl_FragCoord.xy+5.588*rT)*6.2832,s=0.;vec2 c=vec2(cos(a),sin(a))*rS.z;s+=texture(rSun,vec3(q.xy,q.z-rM.w));s+=texture(rSun,vec3(q.xy+c,q.z-rM.w));s+=texture(rSun,vec3(q.xy-c,q.z-rM.w));s+=texture(rSun,vec3(q.xy+c.yx*vec2(1.,-1.)*.6,q.z-rM.w));if(s<.01)return 0.;float o=0.;for(int i=0;i<6;i++){float b=a+float(i)*1.0472;o+=texture(rSun,vec3(q.xy+vec2(cos(b),sin(b))*rS.z*2.6,q.z-rM.w));}return s*.25*smoothstep(1.9,3.3,o);}
vec3 mirrored(vec3 l,vec3 r,float j){float t=vd*(.9+.5*j);vec3 p=l;for(int i=0;i<20;i++){p=l+r*t;if(gone_(p))break;float s=far_(p);if(s<.5*vd){vec4 q=cube_(p+r*.35*vd);if(q.a>.5*vd/${DMAX}.)q=cube_(p+r*.9*vd);if(q.r>.99&&q.g>.99&&q.b<.01)return ceilc*3.2+rDay*.4;if(q.g>.99&&q.b>.99&&q.r<.01)return rDay*1.7;vec3 R0;mat3 R1;vol(rF1,p-r*vd,rn1,rg1,R0,R1);return q.rgb*irr(R0,R1,-r);}t+=max(s*.96,.5*vd);}
  return r.z>0.?rDay*mix(1.5,2.2,min(r.z*3.,1.)):rDay*vec3(.30,.30,.20);}
`
// ---- following the light
// true when something stands in the way within L
const MARCH = `
bool stop_(vec3 a,vec3 d,float L,out float t){t=vd*.6;for(int i=0;i<44;i++){if(t>=L)return false;vec3 p=a+d*t;if(gone_(p))return false;float s=far_(p);if(s<.5*vd)return true;t+=max(s*.95,.5*vd);}return false;}
float seen_(vec3 a,vec3 d,float L){float t=vd*.6,m=1.;for(int i=0;i<52;i++){if(t>=L)break;vec3 p=a+d*t;if(gone_(p))break;float s=far_(p)/vd;if(s<.12)return 0.;m=min(m,s*1.7);t+=vd*max(s*.9,.28);}return smoothstep(.3,.95,m);}`
const SOLVE = `precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform sampler2D p0,p1,p2,F,lt,lg;uniform sampler3D vox;uniform sampler2DShadow sun;uniform vec3 vs,day,ceil_,task,sc;uniform vec4 n,g,sd;uniform float vd,it,w,gam,sky,sb;uniform ivec3 lc;uniform mat4 sx;
${GRID}${TRACE}${MARCH}
void main(){ivec2 f=ivec2(gl_FragCoord.xy),N=ivec2(n.xy),T=f/N;int k=T.y*int(n.w)+T.x;o0=o1=o2=vec4(0.);if(T.x>=int(n.w)||k>=int(n.z))return;vec3 l=vec3((vec2(f-T*N)+.5)*g.xy,g.z*pow((float(k)+.5)/n.z,gam));
  vec4 o_=texelFetch(vox,ivec3(l/vd),0);if(far_(l)<.62*vd||o_.r>.002&&o_.r<.006&&o_.g<.006&&o_.b<.006){float s=0.;for(int i=0;i<6;i++){ivec2 q;if(i<4){ivec2 c=f-T*N+ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);if(any(lessThan(c,ivec2(0)))||any(greaterThanEqual(c,N)))continue;q=T*N+c;}else{int K=k+(i==4?1:-1);if(K<0||K>=int(n.z))continue;q=f-T*N+ivec2(K%int(n.w),K/int(n.w))*N;}vec4 a=texelFetch(p0,q,0);if(a.x<=0.)continue;o0+=a;o1+=texelFetch(p1,q,0);o2+=texelFetch(p2,q,0);s+=1.;}if(s>0.){o0/=s;o1/=s;o2/=s;}return;}
  for(int i=0;i<3;i++){float q=far_(l);if(q>1.75*vd)break;l+=slope_(l)*(1.8*vd-q);}
  vec4 A=vec4(0.),B=A,C=A;ivec3 c=clamp(ivec3(l*.5),ivec3(0),lc-1);int row=c.z*lc.y+c.y;
  for(int i=0;i<16;i++){int id=int(texelFetch(lg,ivec2(c.x*4+i/4,row),0)[i%4]*255.+.5);if(id==255)break;vec4 a=texelFetch(lt,ivec2(id,0),0),b=texelFetch(lt,ivec2(id,1),0),e=texelFetch(lt,ivec2(id,2),0);vec2 j=fract(vec2(.75487767,.56984029)*(it+1.)+vec2(.61803,.3247)*float(id))*2.-1.;vec3 P=a.xyz,col;float E;
    if(b.x>0.){P+=vec3(-b.w*b.x*j.x,b.z*b.x*j.x,b.y*j.y);}else P+=vec3(j,(fract(j.x*7.3)-.5)*.2)*e.z;
    vec3 d=P-l;float r2=dot(d,d),r=sqrt(r2)+1e-5;d/=r;
    if(b.x>0.){float q=-dot(d.xy,b.zw);if(q<=0.)continue;float S=4.*b.x*b.y;E=a.w*S*q*smoothstep(0.,.35,q)/(3.14159*(r2+.06*S));col=day*mix(vec3(.30,.295,.22),vec3(1.),smoothstep(-.10,.22,d.z));}
    else{bool ts=e.x>1.5&&e.x<2.5;E=a.w*2.6*(e.y>.5?.22+.78*max(d.z,0.):e.y<-.5?.10+.90*max(-d.z,0.):1.)/(r2+(ts?.10:.5)+e.z*e.z);col=e.x<.5?day:e.x<1.5?ceil_:ts?task:ceil_.g*vec3(1.05,1.01,.95);if(ts)E*=.42;}
    if(E*max(col.r,col.b)<.0025)continue;float q_=seen_(l,d,r-max(max(.22,vd*1.2),b.x>0.?0.:min(e.z*1.1,1.)));if(q_<=0.)continue;vec4 h=vec4(1.,d)*E*.25*q_;A+=h*col.r;B+=h*col.g;C+=h*col.b;}
  const int ND=5;for(int j=0;j<ND;j++){float i=it*float(ND)+float(j);float z=1.-2.*fract(.5+i*.75487767),a=6.2831853*fract(i*.56984029),q=sqrt(max(0.,1.-z*z));vec3 d=vec3(q*cos(a),q*sin(a),z),R=vec3(0.);float t;
    if(stop_(l,d,90.,t)){vec3 p=l+d*t;vec4 v=cube_(p+d*.35*vd);if(v.a>.5*vd/${DMAX}.)v=cube_(p+d*.9*vd);if(v.a>.5*vd/${DMAX}.)v.rgb=vec3(.4);if(v.r>.99&&v.g>.99&&v.b<.01)v.rgb=vec3(.7);else if(v.g>.99&&v.b>.99&&v.r<.01){R=day*2.6*mix(.35,1.,smoothstep(-.1,.2,d.z));v.rgb=vec3(0.);}
      vec3 m=slope_(p-d*.3*vd);if(dot(m,d)>-.05)m=normalize(m-d*(dot(m,d)+.3)+1e-4);vec3 R0;mat3 R1;vec3 P=p+m*vd*.9;vol(F,P+m*vec3(g.xy*.5,.1),n,g,R0,R1);vec3 E=irr(R0,R1,m);
      if(sd.w>0.){vec4 s=sx*vec4(P,1.);float u=max(dot(m,sd.xyz),0.);if(u>0.&&all(greaterThan(s.xyz,vec3(0.)))&&all(lessThan(s.xyz,vec3(1.))))E+=sc*u*texture(sun,vec3(s.xy,s.z-sb));}
      float y_=dot(v.rgb,vec3(.3,.59,.11));R+=min(mix(vec3(y_),v.rgb,.72)*1.06,vec3(.92))*E;}
    else if(sky>0.)R=day*sky*(d.z>0.?vec3(1.):vec3(.30,.295,.22));
    vec4 h=vec4(1.,d)/float(ND);A+=h*R.r;B+=h*R.g;C+=h*R.b;}
  o0=mix(texelFetch(p0,f,0),A,w);o1=mix(texelFetch(p1,f,0),B,w);o2=mix(texelFetch(p2,f,0),C,w);}`
const PUB = `precision highp float;precision highp int;precision highp sampler3D;layout(location=0) out vec4 o;uniform sampler2D p0,p1,p2;uniform sampler3D vox;uniform vec3 vs;uniform float vd,gam;uniform vec4 n,g;
${TRACE}
vec4 get(int c,ivec2 f){return c==0?texelFetch(p0,f,0):c==1?texelFetch(p1,f,0):texelFetch(p2,f,0);}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);int c=f.y/${AH};f.y-=c*${AH};o=get(c,f);ivec2 N=ivec2(n.xy),T=f/N,q=f-T*N;int k=T.y*int(n.w)+T.x;if(T.x>=int(n.w)||k>=int(n.z))return;vec3 l=vec3((vec2(q)+.5)*g.xy,g.z*pow((float(k)+.5)/n.z,gam));float a=far_(l),w=a<.62*vd?.25:1.,b=clamp(.26/g.x,.45,.95);o*=w;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;ivec2 e=q+ivec2(i,j);if(any(lessThan(e,ivec2(0)))||any(greaterThanEqual(e,N)))continue;vec3 m=l+vec3(vec2(i,j)*g.xy,0.);if(far_(m)<.62*vd||far_(mix(l,m,.5))<.55*vd&&a>=.62*vd)continue;float t=(i==0||j==0?1.:.7)*b;o+=t*get(c,f+ivec2(i,j));w+=t;}
  o/=w;}`
const VS = 'void main(){gl_Position=vec4(position.xy,0.,1.);}'
const raw = (fs, uniforms) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms, vertexShader: 'in vec3 position;' + VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending })

export const light = { on: false, ok: false, k: 1, budget: 1, glossy: true }                 // on: this machine is to do it at all
let W = null, R = null, gid = 0, rid = 0, tri, flat, mS, mP, cur = null, old = null, wait = null, pool = [], fade = 1, frame = 0, sunRT = null, sunCam, sunMat, sunScene, sunKey = '', ready = false, asked = false, warm0 = 0
const tx = () => ({ value: null })
function start(r) {
  asked = true; R = r; const ex = r.extensions; if (!ex.has('EXT_color_buffer_float') && !ex.has('EXT_color_buffer_half_float')) return
  try { W = new Worker(new URL('./room-voxel.js', import.meta.url), { type: 'module' }) } catch (e) { console.warn('ROOM no worker', e.message); return }
  W.onmessage = ({ data: m }) => { if (m.t === 'region') landed(m); else if (m.t === 'skins') { const t = new T.DataArrayTexture(m.data, m.S, m.S, m.NL); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; r.initTexture(t); LU.rK.value = t; LU.rHas.value.x = 1 } else if (m.t === 'prints') { const t = new T.DataTexture(m.data, m.S, m.H); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; r.initTexture(t); LU.rP.value = t; LU.rHas.value.y = 1 } }
  W.onerror = e => console.warn('ROOM worker error', e.message, e.filename, e.lineno)
  W.postMessage({ t: 'skins', S: 512 }); W.postMessage({ t: 'prints', S: 2048 })
  tri = new T.Mesh(new T.PlaneGeometry(2, 2), null); tri.frustumCulled = false; flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  sunRT = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), generateMipmaps: false }); sunRT.depthTexture.compareFunction = T.LessEqualCompare; sunRT.depthTexture.minFilter = sunRT.depthTexture.magFilter = T.LinearFilter; LU.rSun.value = sunRT.depthTexture
  sunCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); sunCam.layers.enable(31); sunMat = new T.ShaderMaterial({ side: T.DoubleSide, colorWrite: false, vertexShader: 'attribute vec4 lit;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);float k=lit.z;if(k==9.||k==19.||k==24.)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }); sunScene = new T.Scene(); sunScene.overrideMaterial = sunMat
  mS = raw(SOLVE, { p0: tx(), p1: tx(), p2: tx(), F: tx(), lt: tx(), lg: tx(), vox: tx(), sun: LU.rSun, vs: V3(), day: { value: new T.Color() }, ceil_: { value: new T.Color() }, task: { value: new T.Color() }, sc: { value: new T.Color() }, n: V4(), g: V4(), sd: V4(), vd: { value: .15 }, it: { value: 0 }, w: { value: 1 }, gam: { value: 1 }, sky: { value: 0 }, sb: { value: .0006 }, lc: { value: new T.Vector3() }, sx: { value: new T.Matrix4() } })
  { const u = mS.uniforms; mP = raw(PUB, { p0: tx(), p1: tx(), p2: tx(), vox: u.vox, vs: u.vs, vd: u.vd, gam: u.gam, n: u.n, g: u.g }) }
  const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }; for (let i = 0; i < 2; i++) pool.push({ A: new T.WebGLRenderTarget(AW, AH, { ...o, count: 3 }), B: new T.WebGLRenderTarget(AW, AH, { ...o, count: 3 }), F: new T.WebGLRenderTarget(AW, AH * 3, { ...o, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) })
  // a dry run far from any door: shaders, targets and the empty shadow map are ready before the first room is
  const was = r.getRenderTarget(); for (const p of pool) for (const t of [p.A, p.B, p.F]) r.initRenderTarget(t); r.setRenderTarget(sunRT); r.clear(); tri.material = mS; r.setRenderTarget(pool[0].A); const a = r.compileAsync(tri, flat); tri.material = mP; r.setRenderTarget(pool[0].F); const b = r.compileAsync(tri, flat); r.setRenderTarget(was); Promise.all([a, b]).then(() => { ready = true }, e => console.warn('ROOM shaders', e))
}
const draw = (m, to) => { tri.material = m; R.setRenderTarget(to); R.render(tri, flat) }

// ---- which part of the building to work out
function want(P, n, cam) {
  const own = P.use === 'own', [ou, ov] = [0, 0], [u, v] = P.toUV(cam.position.x, -cam.position.z), O = P.O, h = own ? null : P.halls.find(h => h.id === P.id[P.cell(u, v)] && n >= h.f && n < h.f + h.span)
  let b, floors, z0, z1, hall = null, key, cap = 23, fixed = null, slab = null, out = own ? null : [P.ring, ...P.holes]
  if (own) { const Z = P.b.zone?.(n, P) || { levels: [n], z: [P.levels[n] - .25, P.levels[n + 1] ?? P.levels[n] + 5] }; floors = Z.levels; z0 = P.z + Z.z[0]; z1 = P.z + Z.z[1]; b = [O.u0 - .3, O.v0 - .3, O.u1 + .3, O.v1 + .3]; key = 'own' + floors[0]; cap = 60; fixed = Z.cal; slab = Z.slab || null; out = Z.ring || null }
  else if (h) { const t = Math.abs(Math.sin(h.a)) > .5, w = (t ? h.d : h.w) / 2, d = (t ? h.w : h.d) / 2; hall = [h.u - w, h.v - d, h.u + w, h.v + d]; b = [h.u - w - 1.6, h.v - d - 1.6, h.u + w + 1.6, h.v + d + 1.6]; floors = Array.from({ length: h.span }, (_, i) => h.f + i); z0 = P.z + h.f * P.H - .25 + Math.min(0, h.low || 0); z1 = P.z + h.f * P.H + Math.max(h.top + .5, h.span * P.H); key = h.id; cap = 46; fixed = h.cal }
  else { b = [O.u0 - 1, O.v0 - 1, O.u1 + 1, O.v1 + 1]; floors = [n]; z0 = P.z + P.lv(n) - .07; z1 = P.z + P.lv(n) + P.H - .25; key = 'f' + n }   // the room itself: the hollow over its ceiling, where sun may fall in, is no part of it
  // long rooms are taken a stretch at a time, in whole steps, so two stretches agree where they meet
  for (const [i, c] of [[0, u], [1, v]]) { const a = b[i], e = b[i + 2]; if (e - a > cap) { const st = 2, x = Math.round(c / st) * st, lo = Math.max(a, Math.min(e - cap, x - cap / 2)); b[i] = lo; b[i + 2] = lo + cap } }
  return { key, b, floors, z0, z1, hall, u, v, h, fixed, slab, out, seed: own || h ? [u - b[0], v - b[1], cam.position.y - z0] : null }
}
const far = (r, w) => { if (!r || r.P !== w.P || r.key !== w.key && !(typeof r.key === 'number' && r.key === w.key)) return true; const e = Math.min(w.u - r.b[0] > 0 ? 99 : -1, 99), m = 6.5; return (w.b[0] !== r.b[0] && Math.abs(w.b[0] - r.b[0]) > m - 1e-3) || (w.b[1] !== r.b[1] && Math.abs(w.b[1] - r.b[1]) > m - 1e-3) || e < 0 }
function post(P, f) {                                                            // hand a floor's triangles over, a piece a frame, copied so the walker keeps his own
  const F = P.floors[f]; if (!F?.raw) return !!F; F.ids ||= []; const q = F.raw[F.ids.length]; if (q) { const id = ++gid; W.postMessage({ t: 'geo', id, ...q }); F.ids.push(id) } return F.ids.length >= F.raw.length
}
let held = null; const drop = r => { if (r) for (const k of ['vox', 'lt', 'lg']) { r[k]?.dispose(); r[k] = null } }
function leave() { if (held) for (const F of held.floors) if (F?.ids) { for (const id of F.ids) W.postMessage({ t: 'drop', id }); F.ids = null } held = null; if (wait) drop(wait); drop(cur); drop(old); cur = old = wait = null; LU.rM.value.set(0, 1, 0, LU.rM.value.w) }
function ask(P, w) {
  const O = P.O, o = P.o || [0, 0], U = w.b[2] - w.b[0], V = w.b[3] - w.b[1], H = w.z1 - w.z0, d = Math.max(.125, Math.cbrt(U * V * H / 1.05e6)), n = [Math.ceil(U / d), Math.ceil(V / d), Math.ceil(H / d)]; if (!w.seed) w.z0 -= (n[2] * d - H) / 2
  const lights = [], legacy = [], L0 = []; for (const f of w.floors) for (const L of P.floors[f]?.lights || []) L0.push(L)
  const at = (x, y) => { const [u, v] = P.toUV(x, y); return [u - w.b[0], v - w.b[1]] }
  for (const L of L0) { const [u, v] = at(L.x, L.y), h = L.z - w.z0; if (u < -3 || v < -3 || u > U + 3 || v > V + 3 || h < -1 || h > H + 2) continue
    if (!L.task && !L.win || L.win) { if (!L.task) legacy.push([u, v, h, L.i, L.r, L.f || .16, L.day ? 1 : 0]) }
    if (L.win) { const q = L.win; lights.push([q[0] - w.b[0], q[1] - w.b[1], q[2] - w.z0, 7, q[3], q[4], q[5], q[6], 0, 0]) } else { const e = L.e ?? L.i; if (e > 0) lights.push([u, v, h, e, 0, 0, 0, 0, L.task ? 2 : L.day ? 0 : L.hue ? 3 : 1, L.dn || 0, L.rad || .06]) } }
  if (lights.length > 250) { lights.sort((a, b) => Math.hypot(a[0] - w.u + w.b[0], a[1] - w.v + w.b[1]) - Math.hypot(b[0] - w.u + w.b[0], b[1] - w.v + w.b[1])); lights.length = 250 }
  const r = { rid: ++rid, P, ...w, O: [O.c, O.s, o[0], o[1]], n, d, U: n[0] * d, V: n[1] * d, H: n[2] * d, lights, wins: lights.some(l => l[4] > 0), t: performance.now() }
  W.postMessage({ t: 'region', rid: r.rid, geos: w.floors.flatMap(f => P.floors[f]?.ids || []), O: r.O, box: [w.b[0], w.b[1], w.z0], n, d, lights, old: legacy, eye: Math.min(1.35, H * .5), sky: false, ring: w.out && w.out.map(g => g.map(p => [p[0] - w.b[0], p[1] - w.b[1]])), fixed: w.fixed, seed: w.seed, hall: w.hall && [w.hall[0] - w.b[0], w.hall[1] - w.b[1], w.hall[2] - w.b[0], w.hall[3] - w.b[1]], in: { a: P.in, nx: P.nx, ny: P.ny, u0: P.u0, v0: P.v0, C: .5 } })
  return r
}
function landed(m) {
  const r = wait; if (!r || r.rid !== m.rid) return; if (cur && !cur.vox) cur = null; r.cal = m.cal; r.ms = m.ms
  const t = new T.Data3DTexture(m.vox, ...r.n); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; r.vox = t
  const nl = Math.max(1, r.lights.length), a = new Float32Array(nl * 12); r.lights.forEach((L, i) => { a.set([L[0], L[1], L[2], L[3]], i * 4); a.set([L[4], L[5], L[6], L[7]], (nl + i) * 4); a.set([L[8], L[9], L[10] || 0, 0], (nl * 2 + i) * 4) }); r.lt = new T.DataTexture(a, nl, 3, T.RGBAFormat, T.FloatType); r.lt.needsUpdate = true
  r.g = m.g; r.lg = new T.DataTexture(m.list, m.g[0] * 4, m.g[1] * m.g[2]); r.lg.needsUpdate = true
  // the points: closer together near the floor where the room is high
  let nz = !r.seed ? Math.max(8, Math.min(r.H < 4.4 ? 12 : 16, Math.floor(r.H / .31))) : r.H < 4.4 ? 12 : r.H < 7.5 ? 16 : 24, gam = r.H < 4.4 ? 1 : r.H < 7.5 ? 1.25 : 1.6, s = Math.max(.2, Math.sqrt(r.U * r.V * nz / (AW * AH * .97))), nx, ny, c; for (; ; s *= 1.02) { nx = Math.ceil(r.U / s); ny = Math.ceil(r.V / s); c = Math.floor(AW / nx); if (c && Math.ceil(nz / c) * ny <= AH) break } r.nz = nz; r.gam = gam; r.N = [nx, ny, nz, c]; r.sp = [r.U / nx, r.V / ny]; r.rows = Math.ceil(nz / c)
  r.it = 0; r.m = 0; r.row = 0; r.buf = pool.find(p => p !== cur?.buf) || pool[0]; if (old && old.buf === r.buf) { drop(old); old = null; fade = 1; LU.rM.value.y = 1 } r.fresh = true; R.initTexture(t); r.solving = true
}
// ---- the sun's own map of the room
const qv = new T.Vector3(), toL = new T.Matrix4(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1)
function sunMap(r, S, root) {
  const d = qv.set(S.x, S.y, S.z).normalize().clone(), c = r.O[0], s = r.O[1], world = (u, v, h) => new T.Vector3(r.O[2] + u * c - v * s, h, -(r.O[3] + u * s + v * c)), mid = world((r.b[0] + r.b[2]) / 2, (r.b[1] + r.b[3]) / 2, (r.z0 + r.z1) / 2); sunCam.position.copy(mid).addScaledVector(d, 60); sunCam.up.set(0, 1, 0); sunCam.lookAt(mid); sunCam.updateMatrixWorld(); const I = sunCam.matrixWorldInverse; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zf = 0; for (const u of [r.b[0], r.b[2]]) for (const v of [r.b[1], r.b[3]]) for (const h of [r.z0, r.z1]) { const q = world(u, v, h).applyMatrix4(I); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); zf = Math.max(zf, -q.z) }
  Object.assign(sunCam, { left: x0, right: x1, top: y1, bottom: y0, near: 1, far: zf + 1 }); sunCam.updateProjectionMatrix(); const off = []; root.traverse(o => { if (o.userData.pass && o.visible) { o.visible = false; off.push(o) } }); const lids = []; for (const g of root.children) { const t = g.userData.top; if (t && !t.visible) { t.visible = true; lids.push(t) } }
  const ca = new T.Color(), al = R.getClearAlpha(); R.getClearColor(ca); sunScene.children = [root]; R.setRenderTarget(sunRT); R.clear(); R.render(sunScene, sunCam); sunScene.children = []; off.forEach(o => { o.visible = true }); lids.forEach(o => { o.visible = false }); R.setClearColor(ca, al)
  LU.rX.value.copy(bias).multiply(sunCam.projectionMatrix).multiply(I); const wd = Math.max(x1 - x0, y1 - y0); LU.rS.value.z = Math.max(.016 / wd, 1.15 / 2048); LU.rM.value.w = (.003 + wd / 2048 * .35) / zf; mS.uniforms.sb.value = .03 / zf
  toL.set(c, -s, 0, r.O[2] + r.b[0] * c - r.b[1] * s, 0, 0, 1, r.z0, -s, -c, 0, -(r.O[3] + r.b[0] * s + r.b[1] * c), 0, 0, 0, 1); mS.uniforms.sx.value.copy(LU.rX.value).multiply(toL)
}
// one share of a pass: some rows of the atlas
function work(r, E, share) {
  const u = mS.uniforms, b = r.buf; u.vox.value = r.vox; u.lt.value = r.lt; u.lg.value = r.lg; u.vs.value.set(r.U, r.V, r.H); u.vd.value = r.d; u.n.value.set(...r.N); u.g.value.set(r.sp[0], r.sp[1], r.H, 1 / r.gam); u.gam.value = r.gam; u.lc.value.set(...r.g); u.F.value = r.fresh ? no2 : b.F.texture
  const c0 = r.fixed ? r.cal[0] : .8 * Math.min(1.9, Math.max(.45, r.cal[0])), c1 = r.fixed ? r.cal[1] : .87 * Math.min(1.9, Math.max(.5, r.cal[1])); u.day.value.copy(E.day).multiplyScalar(c0 * light.dayK); { const g = (E.ceil.r + E.ceil.g + E.ceil.b) / 3 * .3, q = u.ceil_.value.copy(E.ceil).multiplyScalar(.7); q.r += g; q.g += g; q.b += g; q.multiplyScalar(c1 * light.ceilK) }; u.task.value.copy(E.task).multiplyScalar(light.taskK); u.sc.value.copy(E.sunc).multiplyScalar(E.sun.w * light.sunK); { const s = E.sun, [c, q] = r.O; u.sd.value.set(s.x * c - s.z * q, -s.x * q - s.z * c, s.y, s.w > .01 ? 1 : 0) } u.sky.value = r.wins ? 0 : 1.6
  u.it.value = r.it; r.m ||= 0; u.w.value = r.fresh ? 1 : Math.max(1 / (r.m + 1), 1 / 60); [u.p0.value, u.p1.value, u.p2.value] = b.A.textures
  const y0 = r.row * r.N[1], y1 = Math.min(r.rows, r.row + share) * r.N[1]; b.B.scissorTest = true; b.B.scissor.set(0, y0, AW, Math.min(AH, y1) - y0); draw(mS, b.B); b.B.scissorTest = false; r.row += share
  if (r.row >= r.rows) { r.row = 0; [b.A, b.B] = [b.B, b.A]; const q = mP.uniforms;[q.p0.value, q.p1.value, q.p2.value] = b.A.textures; draw(mP, b.F); r.fresh = false; r.it++; r.m++; if (r.it === 5 || r.it === 14) r.m = 3 }
}
light.dayK = 1; light.ceilK = 1; light.taskK = 1; light.sunK = 5
const sent = new T.Vector4(), last = { day: -1, ceil: -1, task: -1 }, lum = c => c.r + c.g + c.b
const show = r => { const q = r.N; LU.rF1.value = r.buf.F.texture; LU.rV.value = r.vox; LU.rd.value = r.d; LU.rO.value.set(...r.O); LU.ro1.value.set(r.b[0], r.b[1], r.z0); LU.rs1.value.set(r.U, r.V, r.H); LU.rn1.value.set(...q); LU.rg1.value.set(r.sp[0], r.sp[1], r.H, 1 / r.gam); if (r.slab) { const z = k => r.H * Math.pow((k + .5) / q[2], r.gam); let k = 0; while (z(k + 1) < r.slab[0] - .05) k++; LU.rb1.value.set(r.slab[0], r.slab[1], z(k)) } else LU.rb1.value.set(0, 0, 0) }   // a thin ceiling in mid-air: what hangs below it is lit from below it only
const hold = () => { for (const a of 'osngb') LU['r' + a + '0'].value.copy(LU['r' + a + '1'].value); LU.rF0.value = LU.rF1.value }
// called once a frame before the picture is drawn. E: the hour's colours, and the sun
export function step(r, inside, cam, E, dt = 16) {
  if (!light.on) return; if (!asked) { if (++warm0 > 20) start(r); return } if (!W) return
  frame++; LU.rT.value = frame % 64; const M = LU.rM.value; light.ok = false; if (!inside.on || !ready) { if (!inside.on && held) leave(); return }
  const P = inside.P; if (held !== P) { leave(); held = P }
  LU.rDay.value.copy(E.day)
  const was = r.getRenderTarget(), auto = r.shadowMap.needsUpdate; const w = want(P, inside.n, cam); w.P = P
  if (!wait && far(cur, w)) { let all = true; for (const f of w.floors) if (f < P.F && !post(P, f)) all = false; if (all) { wait = ask(P, w); frame0 = frame } }
  const S = E.sun; if (wait?.solving || cur) {
    const q = wait?.solving ? wait : cur, key = q.rid + ' ' + w.floors.filter(f => P.floors[f]).length; const moved = Math.abs(S.x - sent.x) + Math.abs(S.y - sent.y) + Math.abs(S.z - sent.z) > .004
    if (S.w > .01 && (key !== sunKey || moved)) { sunMap(q, S, inside.root); sunKey = key; if (moved) { q.m = Math.min(q.m, 3); cur && (cur.m = Math.min(cur.m, 6)) } sent.copy(S) }
    const c = [lum(E.day), lum(E.ceil), lum(E.task)]; if (Math.abs(c[0] - last.day) + Math.abs(c[1] - last.ceil) + Math.abs(c[2] - last.task) > .02) { [last.day, last.ceil, last.task] = c; if (cur) cur.m = Math.min(cur.m, 4); if (wait) wait.m = Math.min(wait.m, 4) }
  }
  LU.rS.value.set(S.x, S.y, LU.rS.value.z, S.w > .01 && cur ? 1 : 0); LU.rE.value.copy(E.sunc).multiplyScalar(S.w * light.sunK)
  if (wait?.solving) { const q = wait; for (let i = 0; i < light.k; i++) work(q, E, q.it < 3 ? q.rows : Math.max(1, Math.ceil(q.rows * .5))); if (q.it >= (cur ? 12 : 4)) { if (cur) { hold(); old = cur; fade = 0 } else { fade = 1; M.x = 0 } cur = q; wait = null; show(cur); cur.t0 = frame; light.last = { ms: q.ms, cal: q.cal, N: q.N, n: q.n, d: q.d, lights: q.lights.length } } }
  else if (cur && cur.m < N0) work(cur, E, dt > 26 ? 1 : Math.max(1, Math.ceil(cur.rows * .5)))
  const st = Math.min(.1, dt / 1000); if (cur) { light.ok = true; M.x = Math.min(1, M.x + st / .45); if (light.now) M.x = 1; if (fade < 1) { fade = Math.min(1, fade + st / .6); if (light.now) fade = 1; M.z = 1; if (fade === 1) { drop(old); old = null } } M.y = fade }
  r.setRenderTarget(was); r.shadowMap.needsUpdate = auto
}
let frame0 = 0
export const state = () => ({ on: light.on, ready, cur: cur && { key: cur.key, it: cur.it, m: cur.m, b: cur.b, N: cur.N, n: cur.n, d: cur.d, cal: cur.cal, ms: cur.ms, lights: cur.lights.length, wins: cur.wins }, wait: !!wait, has: LU.rHas.value.toArray() })
