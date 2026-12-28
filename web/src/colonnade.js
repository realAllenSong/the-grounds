// The covered walks along the Lawn, seen from inside: open rafters under a boarded ceiling, worn herringbone brick, panelled doors with louvred shutters, lights, and what students leave outside.
import * as T from 'three'
import { patch } from './world.js'
const lev = y => (y > -104 ? 0 : y > -177 ? -1.18 : -2.35) + .17
const PAV = { 1: [[-20.1, -31.6], [-49.9, -62.3], [-89.2, -102.7, 1], [-133.6, -145.4, 1], [-176.3, -190]], '-1': [[-20.2, -34.5], [-50, -62.4], [-88.8, -102.9], [-134, -145.9], [-177.1, -190.4, 1]] }
class Boxes { constructor() { this.m = [] } add(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { this.m.push(new T.Matrix4().compose(new T.Vector3(x, z, -y), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sz, sy))) }   // centre in plan metres, sizes along x, y, height
  mesh(geo, mat, shadow = true) { const o = new T.InstancedMesh(geo, mat, this.m.length); this.m.forEach((m, i) => o.setMatrixAt(i, m)); o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); return o } }
export function colonnade(white, solidAt) {
  const out = new T.Group(), cube = new T.BoxGeometry(1, 1, 1), raft = new Boxes(), trim = new Boxes(), slat = new Boxes(), door = new Boxes(), brass = new Boxes(), card = new Boxes(), lampB = new Boxes(), wood = new Boxes(), log = new Boxes(), iron = new Boxes(), planes = { roof: [], floor: [] }
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (const s of [1, -1]) { const P = PAV[s], spans = P.slice(0, -1).map((p, i) => [p[1], P[i + 1][0], 1]).concat(P.filter(p => p[2]).map(p => [p[0], p[1], 0]))
    for (const [a, b, own] of P) if (!own) planes.floor.push([s, a, b, lev((a + b) / 2) + .03]) // the walk runs on past the pavilions with tall porticoes
    for (const [a, b, rooms] of spans) { const L = a - b, m = (a + b) / 2, z = lev(m - .01), n = Math.round(L / .62)
      planes.roof.push([s, a, b, z + 3.205]); planes.floor.push([s, a, b, z + .03]); for (let i = 0; i <= n; i++) raft.add(s * 32.02, a - .06 - (L - .12) * i / n, z + 3.125, 2.72, .075, .17)
      trim.add(s * 33.32, m, z + 3.1, .1, L, .2)
      const bays = Math.max(2, Math.round(L / 2.15)); for (let i = 1; i < bays; i += 3) { const y = a - L * (i + .5) / bays; lampB.add(s * 31.85, y, z + 2.97, .2, .2, .13); iron.add(s * 31.85, y, z + 3.05, .24, .24, .035) }
      if (!rooms) continue; const k = Math.max(1, Math.round(L / 3.9)), X = d => s * (33.4 - d)
      for (let i = 0; i < k; i++) { const y = a - L * (i + .5) / k
        // six-panel door: raised stiles and rails over the leaf
        for (const [w, h, dy, dz] of [[.13, 2, -.43, 1], [.13, 2, .43, 1], [.11, 2, 0, 1], [.98, .2, 0, .1], [.98, .13, 0, .82], [.98, .12, 0, 1.45], [.98, .12, 0, 1.94]]) door.add(X(-.07), y + dy, z + dz, .035, w, h)
        brass.add(X(-.02), y - s * .39, z + .98, .06, .055, .055); card.add(X(-.045), y, z + 1.56, .012, .13, .085)
        for (const g of [-1, 1]) { const c = y + g * .88; for (const e of [-.21, .21]) slat.add(X(.065), c + e, z + 1.2, .035, .055, 2.28); for (const h of [.09, 1.2, 2.31]) slat.add(X(.065), c, z + h, .035, .46, .08); for (let j = 0; j < 36; j++) { const h = .17 + j * .0605; if (Math.abs(h - 1.2) > .05) slat.add(X(.062), c, z + h, .012, .38, .05, 0, 0, s * .6) } }
        trim.add(X(.06), y, z + .03, .22, 1.24, .07)
        const r = rnd(), side = rnd() < .5 ? -1 : 1, cy = y + side * 1.62
        if (r < .42) { const x = s * 32.78, t = -s * Math.PI / 2 + (rnd() - .5) * .5, F = new T.Matrix4().makeRotationY(t).setPosition(x, z, -cy), R = (px, py, pz, sx, sy, sz, rx = 0) => wood.m.push(F.clone().multiply(new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)), new T.Vector3(sx, sy, sz))))   // a rocking chair, facing the grass
          R(0, .43, .02, .54, .035, .48, -.06); for (const g of [-1, 1]) { R(g * .26, .34, .24, .04, .62, .04); R(g * .24, .7, -.27, .04, 1.18, .04, -.2); R(g * .27, .65, 0, .06, .025, .56); for (let q = -3; q <= 3; q++) R(g * .26, .035 + q * q * .0085, q * .13, .035, .035, .145, -q * .125) } for (let q = 0; q < 6; q++) R(-.2 + q * .08, .82, -.3, .045, .74, .016, -.2); R(0, 1.2, -.37, .52, .1, .025, -.2) }
        else if (r < .8) { const w = .75, x0 = s * 33.16; for (const g of [-1, 1]) { iron.add(x0, cy + g * w / 2, z + .33, .03, .03, .66); iron.add(x0 - s * .24, cy + g * w / 2, z + .33, .03, .03, .66) } for (let q = 0; q < 5; q++) for (let c = 0; c < 6 - (q === 4 ? Math.floor(rnd() * 4) : 0); c++) { const d = .1 + rnd() * .035; log.add(x0 - s * .1 + (rnd() - .5) * .05, cy - w / 2 + .075 + c * .12, z + .07 + q * .115, d, d, .4 + rnd() * .06, 0, 0, Math.PI / 2) } } } } }
  const quad = (list, up) => { const p = [], n = [], u = []; for (const [s, a, b, z] of list) { const x0 = s * 30.12, x1 = s * 33.4, v = [[x0, a], [x1, a], [x1, b], [x0, a], [x1, b], [x0, b]]; for (const [x, y] of v) { p.push(x, z, -y); n.push(0, up, 0); u.push(Math.abs(x) - 30.12, y) } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g }
  const vary = ['varying vec2 vQ;', { head: 'varying vec2 vQ;', body: 'vQ=uv;' }]
  const boards = patch(new T.MeshStandardMaterial({ roughness: .75, side: T.DoubleSide }), vary[1], { color: 'float bw=vQ.x/.135,be=abs(fract(bw)-.5),bd=length(vW-cam);vec3 bc=vec3(.66,.64,.585)*(.9+.14*h21(vec2(floor(bw),2.)))*(.9+.2*fbm(vQ*vec2(3.,.7)));diffuseColor.rgb=mix(bc,vec3(.2,.19,.17),smoothstep(.45,.49,be)*(1.-smoothstep(6.,26.,bd))*.8);' }, vary[0])
  // herringbone at 45 degrees, bricks 20 x 10 cm, worn pale down the middle and dark along the wall and the column line
  const paving = patch(new T.MeshStandardMaterial({ roughness: .93, side: T.DoubleSide }), vary[1], { color: `vec2 hq=mat2(.7071,-.7071,.7071,.7071)*vQ/.102;vec2 hc=floor(hq),hf=fract(hq);float hk=mod(hc.x-hc.y,4.);vec2 id;vec2 lo;
    if(hk<.5){id=hc;lo=vec2(hf.x,hf.y);}else if(hk<1.5){id=hc-vec2(1.,0.);lo=vec2(hf.x+1.,hf.y);}else if(hk<2.5){id=hc-vec2(0.,1.)+vec2(.37);lo=vec2(hf.y+1.,hf.x);}else{id=hc+vec2(.37);lo=vec2(hf.y,hf.x);}
    float ed=min(min(lo.x,2.-lo.x),min(lo.y,1.-lo.y)),nr=1.-smoothstep(5.,20.,length(vW-cam));float rr=h21(id*1.31+3.);vec3 pc=mix(vec3(.36,.15,.10),vec3(.50,.27,.19),rr);pc=mix(pc,vec3(.235,.13,.11),step(.86,h21(id+9.)));pc=mix(vec3(.40,.20,.145),pc,nr*.85+.1);
    pc=mix(pc,vec3(.50,.44,.36),(1.-smoothstep(.05,.11,ed+.03*vn(vQ*60.)))*nr*.8);float wear=exp(-pow((vQ.x-1.75)/.75,2.));pc*=.72+.34*wear+.36*(fbm(vQ*1.7)-.5);pc=mix(pc,vec3(.13,.125,.075),.5*smoothstep(.55,.0,vQ.x)*smoothstep(.35,.65,fbm(vQ*4.)));pc+=.05*wear*vec3(.8,.7,.6)*smoothstep(.45,.7,fbm(vQ*2.6+7.));diffuseColor.rgb=pc*1.55;` }, vary[0])
  const flat = (c, r = .7, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o })
  const add = (m, order) => { if (order) m.renderOrder = order; m.receiveShadow = true; out.add(m); return m }
  add(new T.Mesh(quad(planes.roof, -1), boards)); add(new T.Mesh(quad(planes.floor, 1), paving)); out.add(raft.mesh(cube, white), trim.mesh(cube, white), slat.mesh(cube, flat(0x10201a, .55), false), door.mesh(cube, flat(0x9db0a2, .5), false), brass.mesh(cube, flat(0x9a7a3a, .35, { metalness: .8 }), false), card.mesh(cube, flat(0xe9e4d6), false), iron.mesh(cube, flat(0x141414, .5, { metalness: .5 })), wood.mesh(cube, flat(0xcfc8b8, .6)), log.mesh(new T.CylinderGeometry(.5, .5, 1, 7), flat(0x6a4f38, .95)))
  const glow = new T.MeshStandardMaterial({ color: 0xe8e2d2, roughness: .4, emissive: 0xffb469, emissiveIntensity: 0 }), l = lampB.mesh(new T.SphereGeometry(.5, 14, 10), glow, false); l.userData.glow = glow; out.add(l); out.userData.glow = glow; return out
}
