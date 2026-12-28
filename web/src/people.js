// Students on their way somewhere: they follow the mapped footpaths, keep to the right, walk in twos, stop to talk, and thin out at night.
// One body, drawn many times; the walk is worked out on the graphics card from a phase that advances with the distance covered.
import * as T from 'three'
const { PI, abs, min, max, floor, sin, cos, hypot, atan2, random } = Math
const BODY = 0, LT = 1, LS = 2, RT = 3, RS = 4, LA = 5, LF = 6, RA = 7, RF = 8, HEAD = 9, TOP = 0, LEGS = 1, HAIR = 2, SKIN = 3, SHOE = 4, BAG = 5, EYE = 6, LONG = 7
function figure() {
  const p = [], b = [], ix = []
  // rings of [height, sideways, forward, half width, half depth], skinned into a tube
  const loft = (rings, bone, slot, N = 10, sq = 0) => { const o = p.length / 3; for (const [y, x, z, rx, rz] of rings) for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, c = cos(a), s = sin(a), k = sq ? (abs(c) ** 4 + abs(s) ** 4) ** -.25 : 1; p.push(x + c * rx * k, y, z + s * rz * k); b.push(bone, slot) }
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) { const a = o + j * N + i, c = o + j * N + (i + 1) % N; ix.push(a, a + N, c, c, a + N, c + N) } }
  const egg = (y, x, z, rx, ry, rz, bone, slot, N = 10, M = 6) => loft(Array.from({ length: M + 1 }, (_, i) => { const t = -PI / 2 + PI * i / M, q = max(.02, cos(t)); return [y + sin(t) * ry, x, z, rx * q, rz * q] }), bone, slot, N)
  loft([[.80, 0, 0, .10, .08], [.86, 0, -.005, .165, .115], [.95, 0, -.005, .165, .115], [1.0, 0, 0, .15, .105]], BODY, LEGS, 12)
  loft([[.865, 0, 0, .05, .04], [.87, 0, 0, .178, .128], [.93, 0, 0, .18, .13], [1.06, 0, .004, .168, .124], [1.2, 0, .006, .18, .13], [1.32, 0, 0, .19, .122], [1.395, 0, -.005, .172, .1], [1.435, 0, -.008, .11, .078], [1.465, 0, -.004, .066, .062], [1.47, 0, 0, .05, .045]], BODY, TOP, 14)
  loft([[1.42, 0, -.004, .05, .05], [1.52, 0, .008, .046, .048]], BODY, SKIN, 8)
  loft([[1.475, 0, .024, .018, .022], [1.49, 0, .022, .042, .05], [1.53, 0, .012, .064, .078], [1.58, 0, .006, .073, .088], [1.63, 0, .002, .076, .093], [1.68, 0, 0, .07, .087], [1.72, 0, -.004, .045, .06], [1.735, 0, -.006, .01, .012]], HEAD, SKIN, 12)
  egg(1.583, 0, .098, .011, .02, .016, HEAD, SKIN, 6, 4); for (const s of [-1, 1]) { egg(1.612, s * .029, .083, .0105, .0065, .008, HEAD, EYE, 6, 4); egg(1.59, s * .078, -.002, .01, .024, .015, HEAD, SKIN, 6, 4) }
  loft([[1.535, 0, -.062, .02, .012], [1.55, 0, -.052, .062, .046], [1.6, 0, -.036, .081, .068], [1.645, 0, -.022, .086, .086], [1.675, 0, -.006, .085, .1], [1.71, 0, -.008, .074, .09], [1.742, 0, -.012, .045, .058], [1.752, 0, -.014, .006, .008]], HEAD, HAIR, 12)
  loft([[1.33, 0, -.098, .03, .012], [1.345, 0, -.096, .075, .028], [1.42, 0, -.086, .09, .04], [1.52, 0, -.058, .09, .056], [1.62, 0, -.032, .088, .072], [1.66, 0, -.02, .05, .05]], HEAD, LONG, 12)
  for (const [s, t, k, u, f] of [[1, LT, LS, LA, LF], [-1, RT, RS, RA, RF]]) {
    loft([[.93, s * .078, 0, .06, .07], [.88, s * .083, 0, .086, .098], [.74, s * .085, .002, .08, .088], [.56, s * .084, .004, .06, .066], [.47, s * .083, .004, .054, .06]].reverse(), t, LEGS); loft([[.07, s * .083, -.01, .05, .056], [.13, s * .083, -.01, .05, .056], [.32, s * .083, -.006, .056, .064], [.47, s * .083, .002, .056, .062], [.51, s * .083, .004, .045, .05]], k, LEGS)
    loft([[0, s * .086, .035, .04, .12], [.004, s * .086, .036, .048, .135], [.035, s * .086, .036, .05, .137], [.06, s * .086, .022, .045, .115], [.09, s * .085, -.008, .044, .064], [.105, s * .085, -.012, .035, .045]], k, SHOE, 10)
    loft([[1.07, s * .222, -.005, .044, .048], [1.14, s * .22, -.004, .048, .053], [1.28, s * .205, -.002, .052, .058], [1.345, s * .188, -.002, .05, .056], [1.385, s * .165, -.004, .034, .042], [1.4, s * .15, -.004, .01, .015]], u, TOP); loft([[.845, s * .23, .004, .032, .036], [.86, s * .23, .004, .036, .04], [.98, s * .227, 0, .041, .045], [1.08, s * .222, -.004, .046, .05], [1.12, s * .221, -.004, .035, .04]], f, TOP)
    loft([[.735, s * .226, .022, .012, .018], [.76, s * .227, .02, .02, .032], [.8, s * .229, .014, .023, .04], [.84, s * .23, .008, .022, .032], [.87, s * .23, .004, .02, .026]], f, SKIN, 8); loft([[1.02, s * .1, .118, .017, .012], [1.2, s * .11, .135, .018, .012], [1.36, s * .112, .1, .018, .014], [1.425, s * .1, .02, .018, .02], [1.38, s * .1, -.1, .018, .016]], BODY, BAG, 6) }
  loft([[.99, 0, -.19, .02, .02], [1.0, 0, -.19, .135, .06], [1.06, 0, -.2, .15, .085], [1.24, 0, -.198, .148, .088], [1.38, 0, -.185, .13, .07], [1.44, 0, -.17, .09, .045], [1.45, 0, -.165, .01, .01]], BODY, BAG, 14, 1)
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('bone', new T.Float32BufferAttribute(b, 2)); g.setIndex(ix); g.computeVertexNormals(); return g
}
const HEADV = `attribute vec2 bone;attribute vec4 who,gait;attribute vec3 cA,cB,cC,cD;varying vec3 vC;
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void turn(inout vec3 p,inout vec3 n,float y,float z,float a){mat2 m=rt(a);p.yz=m*(p.yz-vec2(y,z))+vec2(y,z);n.yz=m*n.yz;}
void stepOut(inout vec3 p,inout vec3 n){float b=bone.x,f=gait.x,A=gait.y,flag=gait.z;float left=(b<2.5||(b>4.5&&b<6.5))?0.:3.14159;float ph=f+left,sw=.44*A*sin(ph);
 if(bone.y>4.5&&bone.y<5.5&&mod(flag,2.)<.5)p=vec3(0.,1.2,0.);if(bone.y>6.5&&mod(floor(flag/2.),2.)<.5)p=vec3(0.,1.6,0.);
 float dir=1.;if(b>.5&&b<4.5){if(b>1.5&&b<2.5||b>3.5){turn(p,n,.49,.0,(.10+.95*pow(max(0.,cos(ph)),1.4))*A);}turn(p,n,.9,0.,-sw);}
 else if(b>4.5&&b<8.5){float r=(b<6.5)?0.:1.;float hold=step(3.5,flag)*(1.-r);if(b>5.5&&b<6.5||b>7.5)turn(p,n,1.1,0.,-(.22+.22*A+.18*A*sin(ph+3.14159)+hold*1.45));turn(p,n,1.37,0.,.38*A*sin(ph)*(1.-hold*.8)-hold*.3);}
 else if(b>8.5){float look=(1.-A)*.35*sin(who.w*7.+uT*.35);mat2 m=rt(look);p.xz=m*p.xz;n.xz=m*n.xz;if(flag>3.5)turn(p,n,1.5,0.,.3);}
 if(b<.5||b>4.5){turn(p,n,.9,0.,.035*A);mat2 m=rt(.09*A*sin(f)*smoothstep(.9,1.4,p.y));p.xz=m*p.xz;}
 p.y-=.9*(1.-cos(.44*A*sin(f)));p*=who.y;mat2 m=rt(-who.x);p.xz=m*p.xz;n.xz=m*n.xz;}
vec3 dye(){float s=bone.y;return s<.5?cA:s<1.5?cB:s<2.5||s>6.5?cC:s<3.5?cD:s<4.5?mix(vec3(.045),vec3(.62,.61,.58),step(.5,who.z)):s<5.5?cB*.45+vec3(.02,.022,.03):vec3(.02);}
`
const hex = s => new T.Color(s), pick = (L, r) => L[floor(r * L.length)]
const TOPS = ['#1c2a4d', '#1c2a4d', '#d9681d', '#8b8f96', '#2b2c30', '#e8e3d6', '#6d1f24', '#35523f', '#8a6d4b', '#a9b8c9', '#474f63', '#c7a25a', '#57384f', '#5c6b57', '#b4543a'].map(hex), PANTS = ['#26324a', '#1a1b1f', '#3a4a66', '#8c7a5c', '#4b4d52', '#202a3d', '#5a6d86', '#2c2620'].map(hex), HAIRS = ['#1a1210', '#120d0b', '#3a2416', '#5b3a20', '#8a6236', '#b98f55', '#2a1a12', '#4d2a1a'].map(hex), SKINS = ['#e6b697', '#d9a27e', '#c98d66', '#a56b45', '#7a4a2e', '#54321f', '#edc4a8', '#8f5a3a'].map(hex)
// how busy it is, by the hour: slow mornings, the rush between classes, an evening trickle
const busy = h => { const K = [[5, .02], [7.5, .15], [9, .7], [11, 1], [13, 1], [16, .95], [18, .7], [20, .4], [22, .18]]; for (let i = 1; i < K.length; i++) if (h < K[i][0]) return max(.02, K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (h - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return .18 }

export function people(G, D, solid, U, phone) {
  // the footpaths as a net of points; paths that share a point are joined there
  const X = [], Y = [], L = [], at = new Map(), cell = new Map(), node = (x, y) => { const k = x + ',' + y; let n = at.get(k); if (n === undefined) { at.set(k, n = X.length); X.push(x / 10); Y.push(-y / 10); L.push([]); const c = floor(x / 400) + ',' + floor(-y / 400); if (!cell.has(c)) cell.set(c, []); cell.get(c).push(n) } return n }
  for (const [k, , , br, area, q] of D.r) { if (br || area || !/^(footway|path|pedestrian|steps|cycleway)$/.test(k)) continue; for (let i = 0; i + 3 < q.length; i += 2) { const a = node(q[i], q[i + 1]), b = node(q[i + 2], q[i + 3]), l = hypot(X[a] - X[b], Y[a] - Y[b]); if (l < .05) continue; let ok = true; for (let t = 0; t <= l && ok; t += .8) if (solid(X[a] + (X[b] - X[a]) * t / l, Y[a] + (Y[b] - Y[a]) * t / l)) ok = false; if (ok) { L[a].push(b); L[b].push(a) } } }
  const N = phone ? 40 : 96, g = new T.InstancedBufferGeometry(), f = figure(); for (const k of ['position', 'normal', 'bone']) g.setAttribute(k, f.attributes[k]); g.setIndex(f.index)
  const attr = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a }, pos = attr('spot', 3), who = attr('who', 4), gait = attr('gait', 4), cA = attr('cA', 3), cB = attr('cB', 3), cC = attr('cC', 3), cD = attr('cD', 3), uT = { value: 0 }
  const mat = new T.MeshStandardMaterial({ roughness: .86 }); mat.customProgramCacheKey = () => 'uvaPeople'; mat.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;attribute vec3 spot;' + HEADV).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal;vec3 pq=position;stepOut(pq,objectNormal);vC=dye();').replace('#include <begin_vertex>', 'vec3 transformed=pq+spot;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <color_fragment>', 'diffuseColor.rgb=vC;') }
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.pass = 1
  // each one's shadow: a soft streak laid on the ground away from the sun
  const sg = new T.InstancedBufferGeometry(), sq = new T.PlaneGeometry(1, 1); sg.setAttribute('position', sq.attributes.position); sg.setIndex(sq.index); sg.setAttribute('spot', pos); const uS = { value: new T.Vector4(0, 1, 1, .4) }
  const sm = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { s: uS }, vertexShader: 'attribute vec3 spot;uniform vec4 s;varying vec2 q;void main(){float a=position.y+.5;q=vec2(position.x*2.,a);vec2 d=s.xy,e=vec2(-d.y,d.x);vec2 w=spot.xz+d*(a*(s.z+.5)-.25)+e*position.x*.62;gl_Position=projectionMatrix*viewMatrix*vec4(w.x,spot.y+.035,w.y,1.);}', fragmentShader: 'uniform vec4 s;varying vec2 q;void main(){float L=s.z+.5,y=q.y*L-.25;float body=smoothstep(1.,.25,abs(q.x))*smoothstep(-.25,.05,y)*(1.-smoothstep(s.z*.55,s.z+.2,y));float foot=smoothstep(.34,.05,length(vec2(q.x*.31,y)));gl_FragColor=vec4(.02,.02,.04,max(body*s.w,foot*.42));}' })); sm.frustumCulled = false; sm.renderOrder = 1; sm.userData.pass = 1
  const grp = new T.Group(); grp.add(sm, m); grp.userData.pass = 1
  const porch = (x, z) => abs(x) > 26 && abs(x) < 64 && z > -20 && z < 250   // under the colonnades there is only room for one, past the rocking chairs
  const trunk = (x, z) => { const t = G.stems; for (let i = 0; i < t.length; i += 4) if (abs(t[i] / 10 - x) < 1.4 && abs(t[i + 1] / 10 + z) < 1.4) return true; return false }
  const S = []; let live = 0
  const near = (cx, cz, r0, r1) => { const C = []; for (let i = floor((cx - r1) / 40); i <= floor((cx + r1) / 40); i++) for (let j = floor((cz - r1) / 40); j <= floor((cz + r1) / 40); j++) { const c = cell.get(i + ',' + j); if (c) for (const n of c) { const d = hypot(X[n] - cx, Y[n] - cz); if (d > r0 && d < r1 && L[n].length) C.push(n) } } return C }
  const next = (a, b) => { const O = L[b].filter(n => n !== a); if (!O.length) return a; const d = atan2(Y[b] - Y[a], X[b] - X[a]); let best = O[0], w = 1e9; for (const n of O) { let t = abs(atan2(Y[n] - Y[b], X[n] - X[b]) - d) % (2 * PI); if (t > PI) t = 2 * PI - t; t += random() * 1.5; if (t < w) { w = t; best = n } } return best }
  const dress = (p, i) => { const r = random; who.setXYZW(i, 0, .93 + r() * .13, r(), r() * 9); const c = (A, o) => { A.setXYZ(i, o.r * p.k, o.g * p.k, o.b * p.k) }; p.k = .85 + r() * .3; c(cA, pick(TOPS, r())); c(cB, pick(PANTS, r())); const sk = floor(r() * 8); c(cD, SKINS[sk]); c(cC, sk > 1 && sk !== 6 ? HAIRS[floor(r() * 2.4)] : pick(HAIRS, r())); p.long = r() < .45; p.flag = (r() < .55 ? 1 : 0) + (p.long ? 2 : 0) + (r() < .1 ? 4 : 0); for (const A of [cA, cB, cC, cD, who]) A.needsUpdate = true }
  const put = (i, C, cx, cz) => { const p = S[i], n = pick(C, random()), o = pick(L[n], random()); Object.assign(p, { a: n, b: o, t: 0, v: 1.15 + random() * .5, side: .3 + random() * .35, off: 0, ph: random() * 6, on: true, mate: null, still: 0, amp: 1, x: X[n], z: Y[n], yaw: atan2(X[o] - X[n], Y[o] - Y[n]) }); dress(p, i); return p }
  function fill(i, cx, cz, r0, r1) {
    const C = near(cx, cz, r0, r1); if (C.length < 3) { S[i].on = false; return }
    const p = put(i, C, cx, cz); if (i % 14 === 0 && i + 2 < N) {                    // a few who have stopped to talk, off the path
      const w = hypot(X[p.b] - X[p.a], Y[p.b] - Y[p.a]) || 1, k = random() < .5 ? 1 : -1, lawn = abs(cx) < 60 && cz > -10 && cz < 240, gx = lawn ? (random() - .5) * 44 : X[p.a] - (Y[p.b] - Y[p.a]) / w * 3 * k, gz = lawn ? max(48, min(205, cz + (random() - .5) * 110)) : Y[p.a] + (X[p.b] - X[p.a]) / w * 3 * k, n = random() < .5 ? 2 : 3, a0 = random() * 6.28; if (porch(gx, gz) || trunk(gx, gz) || [0, 1, 2, 3].some(q => solid(gx + cos(q * 1.57) * 1.1, gz + sin(q * 1.57) * 1.1))) return
      for (let j = 0; j < n; j++) { const q = j ? put(i + j, C, cx, cz) : p, a = a0 + j / n * 2 * PI; q.still = 1; q.amp = 0; q.x = gx + cos(a) * .55; q.z = gz + sin(a) * .55; q.yaw = atan2(gx - q.x, gz - q.z) } }
    else if (i % 7 === 3 && i + 1 < N) { const q = put(i + 1, C, cx, cz); Object.assign(q, { mate: p }); p.v = min(p.v, 1.3) } }
  for (let i = 0; i < N; i++) S.push({ on: false })
  let first = true
  grp.userData.update = (dt, now, cam, eye, hour, sun, night, hide) => {
    grp.visible = !hide && cam.high < 160; if (!grp.visible) { first = true; return } uT.value = now; const cx = eye.x, cz = eye.z, R = cam.high < 12 ? 95 : 130, want = floor(N * busy(hour)); live = 0
    const el = max(.12, sun.y), sl = hypot(sun.x, sun.z) || 1; uS.value.set(-sun.x / sl, -sun.z / sl, min(5.5, 1.7 * sl / el), .5 * (1 - night) * min(1, el * 4))
    for (let i = 0; i < N; i++) { const p = S[i]; const d = p.on ? hypot(p.x - cx, p.z - cz) : 1e9
      if (i >= want) { if (p.on && d > 45) p.on = false; if (first) p.on = false } else if (d > R + 25 && !(p.mate && p.mate.on && hypot(p.mate.x - cx, p.mate.z - cz) < R) && (first || random() < .06)) { if (!(i % 7 === 4 && S[i - 1].on && i - 1 < want) && !(i % 14 > 0 && i % 14 < 3 && S[i - i % 14].still && S[i - i % 14].on)) fill(i, cx, cz, first ? 5 : R * .72, R) }
    }
    for (let i = 0; i < N; i++) { const p = S[i]; pos.setY(i, -1e4); if (!p.on) continue; let speed = 0
      if (p.mate) { const q = p.mate; if (!q.on || q.a === undefined) { p.mate = null; continue } const w = porch(q.x, q.z), tx = q.x + (w ? -sin(q.yaw) * 1.3 : cos(q.yaw) * .72), tz = q.z - (w ? cos(q.yaw) * 1.3 : sin(q.yaw) * .72); const dx = tx - p.x, dz = tz - p.z, l = hypot(dx, dz); if (l > 6) { p.x = tx; p.z = tz } else { const k = min(1, dt * 4); p.x += dx * k; p.z += dz * k } p.yaw = q.yaw; speed = q.now ?? q.v }
      else if (!p.still) { let ax = X[p.a], az = Y[p.a], bx = X[p.b], bz = Y[p.b], l = hypot(bx - ax, bz - az) || .1; const dx = cx - p.x, dz = cz - p.z, dd = hypot(dx, dz), fx = sin(p.yaw), fz = cos(p.yaw), ahead = dx * fx + dz * fz; let dodge = 0; if (cam.high < 4 && dd < 3 && ahead > -.3) { const s = dx * -cos(p.yaw) + dz * sin(p.yaw); dodge = (s >= 0 ? -1 : 1) * (1.25 - min(1.2, abs(s))); if (abs(s) < .55 && dd < .9) speed = -1 }
        p.off += (dodge - p.off) * min(1, dt * 2.5); const v = speed < 0 ? 0 : p.v; speed = v; p.now = v; p.t += v * dt; while (p.t > l) { p.t -= l; const c = next(p.a, p.b); p.a = p.b; p.b = c; ax = X[p.a]; az = Y[p.a]; bx = X[p.b]; bz = Y[p.b]; l = hypot(bx - ax, bz - az) || .1 }
        const ux = (bx - ax) / l, uz = (bz - az) / l, s = (porch(p.x, p.z) ? 0 : p.side) + p.off, tx = ax + ux * p.t - uz * s, tz = az + uz * p.t + ux * s, k = min(1, dt * 5), hx = tx - p.x, hz = tz - p.z; if (hypot(hx, hz) > 5) { p.x = tx; p.z = tz } else { p.x += hx * k; p.z += hz * k } let da = atan2(ux, uz) - p.yaw; da = atan2(sin(da), cos(da)); p.yaw += da * min(1, dt * 5) }
      p.amp += ((p.still || speed <= 0 ? 0 : min(1.1, speed / 1.35)) - p.amp) * min(1, dt * 6); p.ph += speed > 0 ? speed * dt / 1.5 * 2 * PI : 0
      const gy = G.walk(p.x, p.z) + .06; p.y = p.y === undefined || abs(p.y - gy) > 1.5 ? gy : p.y + (gy - p.y) * min(1, dt * 10); if (hypot(p.x - cx, p.z - cz) < .55 && cam.high < 4) continue
      live++; pos.setXYZ(i, p.x, p.y, p.z); who.setX(i, p.yaw); gait.setXYZW(i, p.ph % (2 * PI), p.amp, p.flag, 0) }
    first = false; pos.needsUpdate = who.needsUpdate = gait.needsUpdate = true
  }
  grp.S = S; Object.defineProperty(grp, 'live', { get: () => live }); return grp
}
