// Real wear for what stands close to the eye. A layer is a change of colour (1 = none) and a height, so every wall keeps the colour it was given. Pictures: public/skin, colour above, height below.
import * as T from 'three'
// metres covered [across, up], depth in metres
const SKINS = { redbrick: [.88, 1, .007], granite: [1, 1, .0016], asphalt: [2, 2, .004], walk: [2, 2, .004], bark: [.6, .9, .02] }, names = Object.keys(SKINS), NL = names.length
const flat = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); flat.needsUpdate = true
// how many of the screen's dots are really drawn along each side
export const FINE = { k: 1 }
export const SK = { uSkin: { value: flat }, uSkinN: { value: flat }, uSkinOn: { value: 0 }, uSkinHas: { value: 0 }, uSkinFine: { value: 1 } }, LAYER = Object.fromEntries(names.map((n, i) => [n, i]))
export const SKIN = `uniform sampler2DArray uSkin,uSkinN;uniform float uSkinOn,uSkinFine;uniform int uSkinHas;vec2 sl_=vec2(0.),q_=vec2(0.);
const vec3 SKM[${NL}]=vec3[](${names.map(n => `vec3(${SKINS[n].map(v => v.toFixed(5)).join(',')})`).join(',')});
vec4 skinRaw(int l,vec2 u,vec2 dx,vec2 dy,float fx,out vec2 sl){dx*=uSkinFine;dy*=uSkinFine;vec3 K=SKM[l];vec4 c=textureGrad(uSkin,vec3(u,float(l)),dx,dy);vec2 n=textureGrad(uSkinN,vec3(u,float(l)),dx,dy).rg;c.rgb*=c.rgb*4.;sl=(n-.50196)*256.*K.z/K.xy*vec2(fx,1.)*uSkinOn;return mix(vec4(1.),c,uSkinOn);}
vec4 skin(int l,vec2 q,out vec2 sl){vec2 M=1./SKM[l].xy;return skinRaw(l,q*M,dFdx(q)*M,dFdy(q)*M,1.,sl);}
// a wall of bricks, every one taken from another place in the picture, so nothing repeats. flem 1: Flemish bond, a long face and a short one by turns, as on the Lawn; 0: long faces only, as in a wall one brick thick
vec4 bricks(vec2 q,float flem,out vec2 sl,out vec2 id){const vec2 B=vec2(.2127,.0677);float r=floor(q.y/B.y),fy=fract(q.y/B.y),x=q.x/B.x,u;
  if(flem>.5){float a=x/1.5+.5*mod(r,2.),c=floor(a),f=fract(a)*1.5;if(f<1.){u=f;id=vec2(c*2.,r);}else{f=(f-1.)*2.;u=f<.5?f*.5:.5+f*.5;id=vec2(c*2.+1.,r);}}else{float a=x+.5*mod(r,2.);u=fract(a);id=vec2(floor(a),r);}
  vec2 h=mod(id,511.);float a=h21(h+.5),b=h21(h+17.3),fx=h21(h+41.7)<.5?-1.:1.;if(fx<0.)u=1.-u;int c=1+int(a*14.999);float x0=((21674>>c)&1)!=0?118.:246.;
  vec2 t=vec2((x0+256.*(floor(b*4.)+u))/1024.,1.-(62.+68.267*(float(c)-fy))/1024.),g=vec2(fx/(B.x*4.),1./(B.y*15.));return skinRaw(${LAYER.redbrick},t,dFdx(q)*g,dFdy(q)*g,fx,sl);}
// the face of one brick laid flat; u runs 0 to 1 along and across it
vec4 face(vec2 u,vec2 id,vec2 dx,vec2 dy,out vec2 sl){vec2 h=mod(id,511.);float a=h21(h+.5),b=h21(h+17.3);if(h21(h+41.7)<.5)u=1.-u;int c=1+int(a*14.999);float x0=((21674>>c)&1)!=0?118.:246.;const vec2 g=vec2(.225,.047);
  vec2 t=vec2((x0+256.*floor(b*4.)+14.+228.*u.x)/1024.,1.-(62.+68.267*float(c)-11.-46.*u.y)/1024.);return skinRaw(${LAYER.redbrick},t,dx*g,dy*g,1.,sl);}
#ifndef FLAT_SHADED
vec3 nudge(vec3 N,vec3 eye,vec2 sl,vec2 q,float face){vec3 a=dFdx(eye),b=dFdy(eye);vec2 p=dFdx(q),r=dFdy(q);vec3 A=cross(b,N),C=cross(N,a),X=A*p.x+C*r.x,Y=A*p.y+C*r.y;float m=max(dot(X,X),dot(Y,Y));return m==0.?N:normalize(N-(X*sl.x+Y*sl.y)*face*inversesqrt(m));}
#endif
`
let asked
export function skins(R, small) { return asked ||= (async () => {
  const S = small ? 512 : 1024, data = new Uint8Array(S * S * 4 * NL).fill(128), nor = new Uint8Array(S * S * 2 * NL).fill(128), nap = () => new Promise(r => setTimeout(r, 0)); let got = 0
  await Promise.all(names.map(async (n, l) => { try {
    const r = await fetch(`./skin/${n}.webp`); if (!r.ok || !(r.headers.get('content-type') || '').includes('image')) return; const im = await createImageBitmap(await r.blob()), c = Object.assign(document.createElement('canvas'), { width: S, height: S * 2 }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, S, S * 2); const p = g.getImageData(0, 0, S, S * 2).data, o = S * S * 4 * l, on = S * S * 2 * l, H = S * S * 4, at = (x, y) => p[H + (y & S - 1) * S * 4 + (x & S - 1) * 4]
    for (let y = 0; y < S; y++) { const Y = S - 1 - y; for (let x = 0; x < S; x++) { const i = (Y * S + x) * 4, k = o + (y * S + x) * 4; data[k] = p[i]; data[k + 1] = p[i + 1]; data[k + 2] = p[i + 2]; data[k + 3] = p[H + i]; const q = on + (y * S + x) * 2; nor[q] = Math.max(0, Math.min(255, 128 + (at(x + 1, Y) - at(x - 1, Y)) * .5 / 255 * S)); nor[q + 1] = Math.max(0, Math.min(255, 128 + (at(x, Y - 1) - at(x, Y + 1)) * .5 / 255 * S)) } if (y % 256 === 255) await nap() }
    got |= 1 << l } catch { /* the walls stay as they were drawn */ } })); if (!got) return
  const tex = (d, f) => { const t = new T.DataArrayTexture(d, S, S, NL); t.format = f; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.unpackAlignment = 1; t.needsUpdate = true; t.onUpdate = () => { t.image = { ...t.image, data: null }; t.onUpdate = null }; return t }
  SK.uSkin.value = tex(data, T.RGBAFormat); SK.uSkinN.value = tex(nor, T.RGFormat); SK.uSkinHas.value = got; const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 900); SK.uSkinOn.value = k; if (k < 1) requestAnimationFrame(f) }; f() })() }
