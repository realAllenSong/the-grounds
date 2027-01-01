// Depth for the dressed buildings (dress.js builds their frames and glass): the glass is given a set-back opening, glazing bars and a room behind it,
// lamplight falls on sills and on the ground, and rain pipes run down the walls. Everything here hangs on a building as dress.js adds it, and leaves with it.
import * as T from 'three'
import { patch, U } from './world.js'
import { GLAZING, litAt } from './panes.js'
const { max, min, round, hypot, sin, floor } = Math, rnd = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s) }

let glass, spill, pipe
const make = () => {
  glass = patch(new T.MeshStandardMaterial({ roughness: .72, vertexColors: true }), { head: 'attribute vec4 gz,pn;attribute vec3 sd;varying vec4 vG,vP;varying vec3 vD;', body: 'vG=gz;vP=pn;vD=sd;' }, { color: `vec3 gE=vec3(0.),rN=vec3(0.);float gls=0.;
  if(vG.z>.5){float far=length(vW-cam);vec3 In=normalize(vW-cam),Ng=normalize((vec4(vNormal,0.)*viewMatrix).xyz);if(dot(Ng,In)>0.)Ng=-Ng;vec3 Tw=normalize(vec3(Ng.z,0.,-Ng.x));
    float way=dot(dFdx(vW),Tw)*dFdx(vP.x)+dot(dFdy(vW),Tw)*dFdy(vP.x)<0.?-1.:1.;Tw*=way;
    bool fan=vP.z<.01;vec2 sz=fan?vec2(1.2,1.):vP.zw,hs=sz*.5,p=fan?vec2(0.):vec2(vP.x,vP.y-hs.y);float fw=fan?.02:max(max(fwidth(vP.x),fwidth(vP.y)),.002),dark=step(.5,diffuseColor.g);
    vec3 D=vec3(dot(In,Tw),In.y,max(-dot(In,Ng),.14));float deep=(fan?0.:mix(.17,.07,dark))*(1.-smoothstep(150.,300.,far));vec2 q=p+D.xy/D.z*deep,qa=q;if(vD.z>.5)qa.y=min(q.y,0.);
    float see=fan?1.:box2(qa,hs,fw),rev=1.-see;vec3 fc=dark>.5?vec3(.035,.038,.042):vec3(.76,.74,.69);
    /* the sides of the opening: one jamb catches the light, the head is in its own shade, the sill takes the sky */
    vec2 ov=abs(qa)-hs;bool side=ov.x>ov.y;vec3 rn=side?-Tw*sign(q.x):vec3(0.,-sign(q.y),0.);vec3 rcol=side?fc*.80:q.y>0.?fc*.42:fc*1.05;if(rev>.5)rN=normalize(rn+Ng*.3);
    vec3 sunW=vec3(0.,1.,0.);
#if NUM_DIR_LIGHTS>0
    sunW=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
#endif
    float sn=dot(sunW,Ng),shade=sn>.02&&!fan?1.-box2(qa+vec2(dot(sunW,Tw),sunW.y)/max(sn,.16)*(deep+.05),hs,max(fw,.015)):0.;shade*=1.-night;
    vec3 ga,ge,lamp;glazing(fan?vec2(vP.x*.3,1.4):q+vec2(0.,hs.y),sz,D,reflect(In,Ng),max(0.,-dot(In,Ng)),vD.x,vD.y,fw,fogColor,ga,ge,lamp);
    float frm=fan?0.:see*(1.-box2(qa,hs-mix(.055,.03,dark),fw));vec2 n=max(vec2(1.),vG.zw),cell=sz/n,dl=abs(fract((q+hs)/cell-.5)-.5)*cell;float mun=fan?0.:max(n.x>1.?box1(dl.x,.014,fw)*step(abs(q.x),hs.x-cell.x*.5):0.,n.y>1.?box1(dl.y,.014,fw)*step(abs(q.y),hs.y-cell.y*.5):0.);float bars=max(frm,see*mun);
    vec3 c=mix(rcol,ga,see-bars);c=mix(c,fc*(dark>.5?1.:.93),bars);c*=1.-.45*shade;gls=see-bars;gE=ge*gls*(1.-.32*shade)*mix(1.,mix(.7,1.,night),dark)+lamp*(.17*rev*(side?.75:q.y>0.?.45:1.)+.07*frm+.04*see*mun);
    diffuseColor.rgb=c;}
  else if(vG.w<-.5){float ph=vW.y/.075;vec2 bk=vec2((vW.x+vW.z)/.22+.5*mod(floor(ph),2.),ph),f=abs(fract(bk)-.5);float k=(1.-smoothstep(9.,32.,length(vW-cam)))*(1.-smoothstep(.18,.5,fwidth(ph)));diffuseColor.rgb*=1.+k*(.35*h21(floor(bk))-.18);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.38,.32),max(smoothstep(.45,.49,f.x),smoothstep(.40,.47,f.y))*.55*k);diffuseColor.rgb*=.80+.40*fbm(vec2(vW.x+vW.z,vW.y)*.8);}
  else{diffuseColor.rgb*=.90+.16*fbm(vec2(vW.x+vW.z,vW.y*2.)*1.3);
    /* weather on painted wood and stone: faint streaks and patches, so a long cornice is not one flat white */
    float st=vn(vec2((vW.x+vW.z)*3.1,vW.y*.45)),pc=vn(vec2((vW.x-vW.z)*.23,vW.y*.6));diffuseColor.rgb*=1.-.16*smoothstep(.55,.9,st)-.10*smoothstep(.5,.85,pc);}`, emit: 'roughnessFactor=mix(roughnessFactor,.14,gls);if(dot(rN,rN)>.1)normal=normalize(mat3(viewMatrix)*rN);totalEmissiveRadiance+=gE;' }, 'varying vec4 vG,vP;varying vec3 vD;' + GLAZING)
  /* lamplight that leaves a lit window: added on top of the sill and the ground below */
  spill = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }), { head: 'attribute vec4 sp;varying vec4 vP;varying vec2 vU;', body: 'vP=sp;vU=uv;' }, { color: `float on=step(fract(vP.x*53.71),lit*vP.y),g=fract(vP.x*113.3);vec3 tone=g<.62?vec3(1.,.56,.22):g<.9?vec3(1.,.74,.44):g<.965?vec3(.86,.90,1.):vec3(.36,.52,1.);
    float k;if(vP.z>.5)k=.11*(1.-.6*vU.y);else{float u=abs(vU.x-.5)*2.,spread=.55+.45*vU.y;k=.11*(1.-smoothstep(spread*.35,spread,u))*(1.-vU.y)*smoothstep(0.,.25,vU.y+.08)*(.75+.5*vn(vW.xz*2.3));}
    diffuseColor=vec4(tone*k*on*night*vP.w*(1.-smoothstep(70.,190.,length(vW-cam))),1.);` }, 'varying vec4 vP;varying vec2 vU;uniform float lit;')
  spill.visible = U.night.value > .02
  pipe = new T.MeshStandardMaterial({ roughness: .55, metalness: .1, vertexColors: true })
}

export function hourly(t) { U.lit.value = litAt(t); if (spill) spill.visible = U.night.value > .02 }

/* which bay, floor and wall a pane is on, counted as the painted walls count them (world.js), so both give it the same room */
function room(b, A, B, w, D, q) {
  const tx = (B[0] - A[0]) / w, tz = (B[2] - A[2]) / w, x = (A[0] + B[0]) / 2, y = -(A[2] + B[2]) / 2, nx = -tz, ny = -tx
  const rings = [b.ring, ...b.holes, ...(b.up || []).map(m => m.ring)]
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length], l = hypot(c[0] - a[0], c[1] - a[1]); if (l < 1.6) continue
    const ux = (c[0] - a[0]) / l, uy = (c[1] - a[1]) / l, s = (x - a[0]) * ux + (y - a[1]) * uy
    if (uy * nx - ux * ny < .99 || s < 0 || s > l || Math.abs((x - a[0]) * uy - (y - a[1]) * ux) > .25) continue
    const bay = floor(s / (l / max(1, round(l / b.S.W.b)))), f = floor(((A[1] + D[1]) / 2 - b.z) / b.S.H)
    return (((bay * 37 + f * 101 + floor(nx * 5 - ny * 11 + 20.37) * 53 + q * 29) % 257 + 257) % 257 + .5) / 257
  }
  return 0
}

// every pane gets its place within its own window in metres, its own room, and if it is low enough, the light it throws
function windows(G, mesh, b, spots) {
  const geo = mesh.geometry, P = geo.getAttribute('position'), gz = geo.getAttribute('gz'), col = geo.getAttribute('color'), n = P.count, pn = new Float32Array(n * 4), sd = new Float32Array(n * 3), q = floor(Math.fround(b.S.R1) * 251), share = .45 + 1.1 * (q * 97 % 101) / 101, arch = b.S.W.k === 'arch' ? 1 : 0
  const at = i => [P.getX(i), P.getY(i), P.getZ(i)], len = (a, c) => hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])
  for (let i = 0; i + 3 < n; i += 4) {
    if (gz.getZ(i) < .5) continue
    const A = at(i), B = at(i + 1), C = at(i + 2), D = at(i + 3), w = len(A, B), h = len(A, D), rect = w > .05 && h > .05 && len(B, C) > .05 && len(C, D) > .05, seed = rect && room(b, A, B, w, D, q) || rnd(col.getX(i) * 91.7, b.id * .371 + A[0] * .13 + A[2] * .29)
    for (let k = 0; k < 4; k++) { if (rect) pn.set([(k === 1 || k === 2 ? .5 : -.5) * w, k > 1 ? h : 0, w, h], (i + k) * 4); else pn.set([at(i + k)[0] - A[0], 0, 0, 0], (i + k) * 4); sd.set([seed, share, arch], (i + k) * 3) }
    if (!rect || Math.abs(A[1] - B[1]) > .01) continue
    const tx = (B[0] - A[0]) / w, tz = (B[2] - A[2]) / w, ox = -tz, oz = tx, mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, high = A[1] - G.at(mx + ox, mz + oz)
    if (high > 3.4 || high < -.3) continue
    const V = (s, d, y) => [mx + tx * s + ox * d, y, mz + tz * s + oz * d], quad = (q, kind, str) => { for (const [v, u, c] of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [0, 0, 0], [2, 1, 1], [3, 0, 1]]) { spots.p.push(...q[v]); spots.uv.push(u, c); spots.sp.push(seed, share, kind, str) } }
    quad([V(-w / 2 - .12, 0, A[1] + .006), V(w / 2 + .12, 0, A[1] + .006), V(w / 2 + .12, .17, A[1] + .006), V(-w / 2 - .12, .17, A[1] + .006)], 1, 1)
    if (high > 2.4) continue
    const far = 2 + w, half = w / 2 + 1.1, G_ = (s, d) => V(s, d, G.at(mx + tx * s + ox * d, mz + tz * s + oz * d) + .07), rows = 3
    for (let r = 0; r < rows; r++) { const a = .1 + far * r / rows, c = .1 + far * (r + 1) / rows, q = [G_(-half, a), G_(half, a), G_(half, c), G_(-half, c)]; for (const [v, u, e] of [[0, 0, r], [1, 1, r], [2, 1, r + 1], [0, 0, r], [2, 1, r + 1], [3, 0, r + 1]]) { spots.p.push(...q[v]); spots.uv.push(u, e / rows); spots.sp.push(seed, share, 0, 1 - .28 * high) } }
  }
  geo.setAttribute('pn', new T.BufferAttribute(pn, 4)); geo.setAttribute('sd', new T.BufferAttribute(sd, 3)); mesh.material = glass
}

// rain pipes: down the corners, and between bays along a long wall
function pipes(G, b) {
  const S = b.S, out = { p: [], n: [], c: [] }; if (S.allGlass || /curtain|ribbon|none/.test(S.W.k) || S.sty === 3) return null
  const col = S.house && S.R1 < .55 ? [.66, .64, .59] : S.R1 < .8 ? [.035, .037, .04] : [.09, .07, .05], top = b.z + b.e, r = b.ring
  const box = (o, t, s0, s1, d0, d1, z0, z1) => { const P = (s, d, z) => [o[0] + t[0] * s + t[1] * d, z, -(o[1] + t[1] * s - t[0] * d)], face = (q, n) => { for (const i of [0, 1, 2, 0, 2, 3]) { out.p.push(...q[i]); out.n.push(n[0], 0, -n[1]); out.c.push(...col) } }; face([P(s0, d1, z0), P(s1, d1, z0), P(s1, d1, z1), P(s0, d1, z1)], [t[1], -t[0]]); face([P(s0, d0, z0), P(s0, d1, z0), P(s0, d1, z1), P(s0, d0, z1)], [-t[0], -t[1]]); face([P(s1, d1, z0), P(s1, d0, z0), P(s1, d0, z1), P(s1, d1, z1)], [t[0], t[1]]) }
  for (let i = 0, k = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length], l = hypot(c[0] - a[0], c[1] - a[1]); if (l < 5) continue
    const t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], bays = max(1, round(l / S.W.b)), bay = l / bays, room = bay - min(S.W.w, bay - .3), step = max(2, round(13 / bay)), at = []
    if (k++ % 2 === 0) at.push(.24); for (let j = step; j < bays; j += step) if (room > .55) at.push(j * bay)
    for (const s of at) { const g = G.at(a[0] + t[0] * s + t[1] * .2, -(a[1] + t[1] * s - t[0] * .2)); if (top - g < 2.6) continue; const eave = top - (S.pitched ? .5 : .9)
      box(a, t, s - .048, s + .048, .02, .125, g - .1, eave); box(a, t, s - .12, s + .12, .02, .2, eave, eave + .24); for (let y = g + 1.7; y < eave - .4; y += 2.6) box(a, t, s - .075, s + .075, .02, .14, y, y + .05) }
  }
  if (!out.p.length) return null
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(out.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(out.c, 3)); g.computeBoundingSphere(); return g
}

export function deepen(suits, G) {
  make()
  suits.addEventListener('childadded', ({ child }) => {
    const b = child.userData.b; if (!b) return
    const spots = { p: [], uv: [], sp: [] }; for (const m of [...child.children]) windows(G, m, b, spots)
    const g = pipes(G, b); if (g) { const m = new T.Mesh(g, pipe); m.receiveShadow = true; child.add(m) }
    if (spots.p.length) { const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(spots.p, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(spots.uv, 2)); s.setAttribute('sp', new T.Float32BufferAttribute(spots.sp, 4)); s.computeBoundingSphere(); const m = new T.Mesh(s, spill); m.renderOrder = 2; child.add(m) }
  })
}
