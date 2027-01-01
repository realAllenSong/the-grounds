// The street life that stands still, and a few cars that move: parked cars in the bays and along the kerbs, and the signs, hydrants, poles, bins and the rest,
// each put by rule along the mapped streets and walks. Where nothing is surveyed (all of it, but for the streets and their names) it is placed where such a thing would stand.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BAYS, patch } from './world.js'
import { car, CARS } from './car-body.js'
import { prop } from './street-props.js'
import { street, shade, paintAtlas, paintBlades, BLADE } from './kerb-look.js'
import { network, tar, historic } from './road-net.js'
import { traffic } from './traffic.js'
const { PI, sin, cos, abs, min, max, hypot, floor, atan2, sqrt } = Math

const HW = { primary: 5.5, secondary: 4.75, tertiary: 4.25, residential: 3.5, unclassified: 3.25, service: 2.2, footway: 1, path: .8, steps: 1.2, pedestrian: 2.25, cycleway: 1.2, track: 1.3 }
const RANK = { primary: 4, secondary: 3, tertiary: 2, residential: 1, unclassified: 1 }
const WALK = /^(footway|path|pedestrian|steps|cycleway)$/
const h = (a, b = 0, c = 0) => { const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v) }
const hs = s => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296 }
const KINDS = [['compact', .15], ['sedan', .13], ['crossover', .25], ['suv', .11], ['pickup', .18], ['minivan', .07], ['hatch', .06], ['ev', .05]]
const kindAt = r => { for (const [k, p] of KINDS) if ((r -= p) <= 0) return k; return 'crossover' }
// what colours American cars are, as shares (linear light)
const PAINTS = [[.26, [.62, .63, .62]], [.2, [.008, .008, .01]], [.19, [.13, .14, .155]], [.12, [.36, .37, .385]], [.1, [.015, .045, .16]], [.08, [.24, .012, .012]], [.02, [.02, .07, .04]], [.03, [.3, .24, .15]]]
const paintAt = r => { for (const [p, c] of PAINTS) if ((r -= p) <= 0) return c; return PAINTS[0][1] }
// how full, by the hour
const curve = K => t => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K.at(-1)[1] }
const OCC = {
  campus: curve([[0, .07], [6, .09], [8, .6], [9.5, .9], [15, .88], [17, .66], [18.5, .36], [21, .2], [24, .07]]),
  home: curve([[0, .72], [7, .68], [10, .46], [16, .5], [19, .66], [24, .72]]),
  kerb: curve([[0, .5], [7, .55], [10, .68], [16, .66], [19, .52], [24, .5]]),
}
const BUSY = curve([[0, .15], [5, .1], [7.5, .7], [9, 1], [17, 1], [19, .7], [22, .4], [24, .15]])
const HOUSE = /house|apartments|dormitory|residential|detached|terrace/

export function kerbside(G, D, solid, phone, renderer) {
  const grp = new T.Group(); grp.userData.pass = 1   // walkers meet these through cells(), not through their triangles
  // ---------------- the ways, and finding what is near
  const C = 24, segs = new Map(), key = (i, j) => i * 100003 + j
  const hashSeg = (s, pad) => { for (let i = floor((min(s.ax, s.bx) - pad) / C); i <= floor((max(s.ax, s.bx) + pad) / C); i++) for (let j = floor((min(s.ay, s.by) - pad) / C); j <= floor((max(s.ay, s.by) + pad) / C); j++) { const k = key(i, j); (segs.get(k) || segs.set(k, []).get(k)).push(s) } }
  const ways = []
  D.r.forEach(([k0, , name, br, area, q]) => {
    const k = k0.replace('_link', ''); if (area || !HW[k]) return
    const P = []; for (let i = 0; i < q.length; i += 2) P.push([q[i] / 10, q[i + 1] / 10]); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    const w = { id: ways.length, k, name: name || '', br, P, S, len: S.at(-1), hw: HW[k], veh: !!RANK[k], walk: WALK.test(k), cuts: [] }; ways.push(w)
    for (let i = 0; i + 1 < P.length; i++) hashSeg({ w, i, ax: P[i][0], ay: P[i][1], bx: P[i + 1][0], by: P[i + 1][1] }, 12)
  })
  const toSeg = (x, y, s) => { const vx = s.bx - s.ax, vy = s.by - s.ay, t = max(0, min(1, ((x - s.ax) * vx + (y - s.ay) * vy) / (vx * vx + vy * vy || 1))); return hypot(s.ax + vx * t - x, s.ay + vy * t - y) }
  const near = (x, y) => segs.get(key(floor(x / C), floor(y / C))) || []
  // is any way (of those asked for) within its own half width + more of this point
  const onWay = (x, y, more, want = () => true, not = null) => near(x, y).some(s => s.w !== not && want(s.w) && toSeg(x, y, s) < s.w.hw + more)
  const at = (w, s) => { let i = 0; while (i < w.P.length - 2 && w.S[i + 1] < s) i++; const a = w.P[i], b = w.P[i + 1], l = w.S[i + 1] - w.S[i] || 1, t = max(0, min(1, (s - w.S[i]) / l)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  // where other ways cross or touch each street: nothing parks or stands across those
  for (const w of ways) if (w.veh) for (let i = 0; i + 1 < w.P.length; i++) {
    const [ax, ay] = w.P[i], [bx, by] = w.P[i + 1], L = w.S[i + 1] - w.S[i], seen = new Set()
    for (let t = 0; t <= L + C; t += C) for (const s of near(ax + (bx - ax) * min(t, L) / (L || 1), ay + (by - ay) * min(t, L) / (L || 1))) {
      if (s.w === w || seen.has(s)) continue; seen.add(s)
      const r = [bx - ax, by - ay], q = [s.bx - s.ax, s.by - s.ay], den = r[0] * q[1] - r[1] * q[0]
      const margin = s.w.veh ? s.w.hw + 5.5 : s.w.walk ? 3.6 : 4.6
      let hit = null
      if (abs(den) > 1e-6) { const u = ((s.ax - ax) * q[1] - (s.ay - ay) * q[0]) / den, v = ((s.ax - ax) * r[1] - (s.ay - ay) * r[0]) / den; if (u > -.02 && u < 1.02 && v > -.02 && v < 1.02) hit = w.S[i] + max(0, min(1, u)) * L }
      // a way that stops just short of the street still comes out onto it
      if (hit === null && !s.w.walk) for (const [px, py] of [[s.ax, s.ay], [s.bx, s.by]]) { const u = max(0, min(1, ((px - ax) * r[0] + (py - ay) * r[1]) / (L * L || 1))); if (hypot(ax + r[0] * u - px, ay + r[1] * u - py) < w.hw + 1.5 && s.w.name !== w.name) hit = w.S[i] + u * L }
      if (hit !== null) w.cuts.push({ s: hit, m: margin, other: s.w }) } }
  const clearOfCuts = (w, s, half = 0) => !w.cuts.some(c => abs(c.s - s) < c.m + half)
  // trunks, and whatever has been stood already
  const stems = new Map(); { const t = G.stems; for (let i = 0; i < t.length; i += 4) { const k = key(floor(t[i] / 80), floor(t[i + 1] / 80)); (stems.get(k) || stems.set(k, []).get(k)).push(t[i] / 10, t[i + 1] / 10) } }
  const trunk = (x, y, r) => { for (let i = floor((x - r) / 8); i <= floor((x + r) / 8); i++) for (let j = floor((y - r) / 8); j <= floor((y + r) / 8); j++) { const a = stems.get(key(i, j)); if (a) for (let k = 0; k < a.length; k += 2) if (hypot(a[k] - x, a[k + 1] - y) < r) return true } return false }
  const taken = new Map(), claim = (x, y, r) => { const k = key(floor(x / 8), floor(y / 8)); (taken.get(k) || taken.set(k, []).get(k)).push([x, y, r]) }
  const busy = (x, y, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, q] of taken.get(key(floor(x / 8) + i, floor(y / 8) + j)) || []) if (hypot(a - x, b - y) < r + q) return true; return false }
  const built = (x, y, r) => solid(x, -y) || r > 0 && (solid(x + r, -y) || solid(x - r, -y) || solid(x, -y + r) || solid(x, -y - r))
  const N = network(D), curves = new Map()
  for (const n of N.joints) for (const c of n.corners) if (c.arc) { const k = key(floor(c.C[0] / 32), floor(c.C[1] / 32)); (curves.get(k) || curves.set(k, []).get(k)).push([n, c, [[n.x, n.y], [n.x + c.A.dir[0] * c.tA, n.y + c.A.dir[1] * c.tA], ...c.arc(c.R - .3), [n.x + c.B.dir[0] * c.tB, n.y + c.B.dir[1] * c.tB]]]) }
  const within = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
  const onCurve = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [, , r] of curves.get(key(floor(x / 32) + i, floor(y / 32) + j)) || []) if (within(r, x, y)) return true; return false }
  // room to stand something: no building, trunk, walk, road or other thing
  const free = (x, y, r, { walks = true, roads = true } = {}) => !historic(x, y) && !built(x, y, r + .25) && !trunk(x, y, r + .45) && !busy(x, y, r) && !(roads && onCurve(x, y)) && !(roads && onWay(x, y, r + .1, w => !w.walk)) && !(walks && onWay(x, y, r - .1, w => w.walk))

  // ---------------- what is stood, by kind
  const items = [], walls = new Map()
  const solidAt = (o, x, z) => { for (let i = floor((x - 4) / 8); i <= floor((x + 4) / 8); i++) for (let j = floor((z - 4) / 8); j <= floor((z + 4) / 8); j++) { const k = key(i, j); (walls.get(k) || walls.set(k, []).get(k)).push(o) } }
  const M = new T.Matrix4(), Vx = new T.Vector3(), Vy = new T.Vector3(), Vz = new T.Vector3()
  // the height under a wheel: the tar as it is drawn, or the ground where there is none
  const surf = (x, z) => tar(x, -z) ?? max(G.at(x, z), G.skin(x, -z)) + .02, lie0 = (x, z) => G.at(x, z)
  // the matrix of a thing at (x, y) heading (hx, hz) in the scene, standing on a slope if it has a length to feel it with
  const place = (x, y, hx, hz, up, long = 0, wide = 0, out = new Float32Array(16), H = lie0) => {
    const z = -y, l = hypot(hx, hz) || 1; hx /= l; hz /= l; let base = H(x, z) + up, dy = 0, dx = 0
    if (long) { const f = H(x + hx * long, z + hz * long), b = H(x - hx * long, z - hz * long), L = H(x + hz * wide, z - hx * wide), R = H(x - hz * wide, z + hx * wide); dy = (f - b) / (2 * long); dx = (L - R) / (2 * wide || 1); base = (f + b + L + R) / 4 + up }
    Vz.set(hx, dy, hz).normalize(); Vx.set(hz, dx, -hx); Vx.addScaledVector(Vz, -Vx.dot(Vz)).normalize(); Vy.crossVectors(Vz, Vx); M.makeBasis(Vx, Vy, Vz).setPosition(x, base, z); out.set(M.elements); return out
  }
  const add = (kind, x, y, hx, hz, o = {}) => {
    const it = { kind, x, z: -y, m: place(x, y, hx, hz, o.up ?? 0, o.long, o.wide, undefined, o.tar ? surf : lie0), paint: o.paint || [.5, .5, .5], seed: o.seed ?? h(x, y), blade: o.blade || 0 }; it.y = it.m[13]; items.push(it)
    const l = hypot(hx, hz) || 1; hx /= l; hz /= l
    if (o.r) solidAt({ x, z: -y, y: it.y, r: o.r }, x, -y)
    if (o.box) solidAt({ x, z: -y, y: it.y, c: hz, s: hx, w: o.box[0], l: o.box[1], on: it }, x, -y)
    claim(x, y, o.keep ?? o.r ?? (o.box ? max(...o.box) : .3)); return it
  }

  // ---------------- junctions
  const nodes = new Map()
  for (const w of ways) if (w.veh && !w.br) w.P.forEach((p, i) => { const k = p[0] + ',' + p[1], n = nodes.get(k) || nodes.set(k, { x: p[0], y: p[1], arms: [] }).get(k); for (const d of [-1, 1]) if (w.P[i + d]) n.arms.push({ w, s: w.S[i], d }) })
  const armDir = (a, back = 9) => { const [x0, y0] = at(a.w, a.s), [x1, y1] = at(a.w, a.s + a.d * back), l = hypot(x1 - x0, y1 - y0) || 1; return [(x1 - x0) / l, (y1 - y0) / l] }
  // beside a street at arc s, on the side that is to the right of someone heading (tx, ty): the first clear spot outwards from the kerb
  const beside = (x, y, tx, ty, hw, r, tries = [.7, 1.1, 1.6, 2.6, 3.4]) => { for (const off of tries) { const px = x + ty * (hw + off), py = y - tx * (hw + off); if (free(px, py, r)) return [px, py] } return null }
  const world = (tx, ty) => [tx, -ty]   // a direction on the map as a direction in the scene

  // names as they are read on a blade
  const short = n => n.replace(/ Street\b/, ' St').replace(/ Avenue\b/, ' Ave').replace(/ Road\b/, ' Rd').replace(/ Drive\b/, ' Dr').replace(/ Boulevard\b/, ' Blvd').replace(/ Lane\b/, ' Ln').replace(/ Court\b/, ' Ct').replace(/ Northwest\b/, ' NW').replace(/ Southwest\b/, ' SW').replace(/ Northeast\b/, ' NE').replace(/ Southeast\b/, ' SE').replace(/ North\b/, ' N').replace(/ South\b/, ' S').replace(/ Extended\b/, ' Ext')
  const blades = [], bladeOf = n => { let i = blades.indexOf(n); if (i < 0 && blades.length < 196) i = blades.push(n) - 1; return i }

  // ---- hydrants first: everything else keeps off them
  const hydrants = []
  for (const w of ways) if (w.veh && w.k !== 'primary' && !w.br) for (let s = 20 + h(w.id) * 50; s < w.len - 5; s += 95) {
    if (!clearOfCuts(w, s)) continue; const [x, y, tx, ty] = at(w, s), p = beside(x, y, tx, ty, w.hw, .22, [.55, .8, 1.2]); if (!p || hydrants.some(q => hypot(q[0] - p[0], q[1] - p[1]) < 55)) continue
    hydrants.push([...p, w, s]); add('hydrant', ...p, ...world(-ty, tx), { r: .2 }) }
  // ---- stop signs and the names of the streets
  const stops = [], corners = []
  for (const n of N.joints) for (const a of n.arms) if (a.stop) {
    const back = (a.stopLine || a.stop) - .3, [x, y, ux, uy] = N.at(a.w, a.s + a.d * back), tx = -ux * a.d, ty = -uy * a.d, p = beside(x, y, tx, ty, a.w.hw, .1)
    if (p && !stops.some(q => hypot(q[0] - p[0], q[1] - p[1]) < 9)) { stops.push(p); add('stop', ...p, ...world(-tx, -ty), { r: .06 }) } }
  for (const n of nodes.values()) {
    if (n.arms.length < 3 || historic(n.x, n.y)) continue
    const arms = n.arms.map(a => ({ ...a, dir: armDir(a) }))
    const named = arms.filter(a => a.w.name); const A = named[0], B = A && named.find(a => a.w.name !== A.w.name && abs(a.dir[0] * A.dir[0] + a.dir[1] * A.dir[1]) < .8)
    if (!B || corners.some(c => hypot(c[0] - n.x, c[1] - n.y) < 30)) continue
    for (const [sa, sb] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = n.x + sa * A.dir[0] * (B.w.hw + 1.3) + sb * B.dir[0] * (A.w.hw + 1.3), y = n.y + sa * A.dir[1] * (B.w.hw + 1.3) + sb * B.dir[1] * (A.w.hw + 1.3)
      if (!free(x, y, .1)) continue; corners.push([n.x, n.y]); add('nameless', x, y, 0, 1, { r: .06 })
      for (const [a, up] of [[A, 2.83], [B, 3.02]]) { const i = bladeOf(short(a.w.name)); if (i >= 0) { const [dx, dz] = world(...a.dir); add('blade', x, y, -dz, dx, { up, blade: i, keep: 0 }) } } break }
  }
  // ---- speed limits, crossings and no parking
  const named = new Map()
  for (const w of ways) if (w.veh && w.name && !w.br && w.k !== 'residential') { let acc = named.get(w.name) ?? 60; for (; acc < w.len; acc += 320) { const d = h(acc, w.id) < .5 ? 1 : -1, [x, y, tx, ty] = at(w, acc), p = clearOfCuts(w, acc) && beside(x, y, tx * d, ty * d, w.hw, .08); if (p) add('speed', ...p, ...world(-tx * d, -ty * d), { r: .06 }) } named.set(w.name, acc - w.len) }
  const crossed = []
  for (const w of ways) if (w.veh && RANK[w.k] >= 2 && !w.br) for (const c of w.cuts) if (c.other.walk) {
    const [x, y] = at(w, c.s); if (historic(x, y) && abs(x) < 120 || crossed.some(q => hypot(q[0] - x, q[1] - y) < 45)) continue; crossed.push([x, y])
    for (const d of [1, -1]) { const s = c.s - d * 2.6; if (s < 1 || s > w.len - 1) continue; const [px, py, tx, ty] = at(w, s), p = beside(px, py, tx * d, ty * d, w.hw, .1); if (p) add('ped', ...p, ...world(-tx * d, -ty * d), { r: .06 }) } }

  // ---------------- parked cars along the kerb
  const cars = []
  const park = (x, y, hx, hz, group, u, seed, up) => {
    const kind = kindAt(h(seed, 1)), paint = paintAt(h(seed, 2)), S = CARS[kind], hl = (S.top.at(-1)[0] - S.top[0][0]) / 2
    const it = add(kind, x, y, hx, hz, { tar: true, long: S.axles[1], wide: S.W / 2 - .1, paint, seed: h(seed, 3), box: [S.W / 2 - .02, hl - .04], keep: 1.1 })
    it.car = 1; it.group = group; it.u = u; it.hl = hl; it.hw = S.W / 2; cars.push(it)
  }
  // which streets have their kerbs parked, and on which side
  const sideOf = w => w.br || historic(w.P[0][0], w.P[0][1]) || /McCormick|University Avenue|Emmet|Jefferson Park Avenue$|Ivy Road|Hospital|Alderman/.test(w.name) ? 0 : w.k === 'residential' || w.k === 'unclassified' || w.k === 'tertiary' && hs(w.name + 'k') < .75 ? (hs(w.name || String(w.id)) < .5 ? 1 : -1) : 0
  // where along one side of a way a car can stand
  const slots = (w, side) => { const out = []
    for (let s = 8 + h(w.id) * 3; s < w.len - 7; s += 6.3) {
      const [x, y, tx, ty] = at(w, s), off = w.hw - (w.k === 'tertiary' ? .9 : 1.02), px = x - ty * off * side, py = y + tx * off * side
      if (historic(px, py) || !clearOfCuts(w, s, 2.2) || hydrants.some(q => hypot(q[0] - px, q[1] - py) < 5.5)) continue
      // the ends of the car: clear of buildings, walks and other roads
      let ok = true; for (const e of [-2.5, 0, 2.5]) { const cx = px + tx * e, cy = py + ty * e; if (built(cx - ty * side * 1.0, cy + tx * side * 1.0, 0) || onWay(cx - ty * side * .75, cy + tx * side * .75, -.05, o => o.walk, w) || onWay(cx, cy, 1.2, o => !o.walk && o.name !== w.name, w) || trunk(cx, cy, 1.25)) ok = false }
      if (ok && !busy(px, py, 1.6)) out.push([s, px, py, tx, ty]) }
    return out }
  for (const w of ways) {
    let side = w.veh ? sideOf(w) : 0; if (!side) continue
    let list = slots(w, side); const other = slots(w, -side); if (other.length > list.length * 1.4 + 1) { side = -side; list = other }   // the side that has the room
    let signAt = 25
    for (let s = 8 + h(w.id) * 3; s < w.len - 7; s += 6.3) if (s > signAt && clearOfCuts(w, s)) { const [x, y, tx, ty] = at(w, s), p = beside(x, y, tx * side, ty * side, w.hw, .08); if (p) { add('nopark', ...p, ...world(-tx * side, -ty * side), { r: .05 }); signAt = s + 90 } }
    for (const [s, px, py, tx, ty] of list) {   // on the right of the street one drives forwards, on the left backwards
      const jit = h(w.id, s), fwd = side < 0 ? 1 : -1, yaw = (h(jit, 4) - .5) * .035, [hx, hz] = world(tx * fwd, ty * fwd)
      park(px + (h(jit, 2) - .5) * .5 * tx, py + (h(jit, 2) - .5) * .5 * ty, hx - hz * yaw, hz + hx * yaw, 'kerb', h(jit, 7), jit, .05)
    }
  }
  // ---------------- and in the bays of the lots
  const lotShapes = D.a.filter(a => a[0] === 'parking').map(([, , , q]) => { const r = []; for (let i = 0; i < q.length; i += 2) r.push([q[i] / 10, q[i + 1] / 10]); return r })
  const inLot = (x, y) => lotShapes.some(r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c })
  const lots = new Map(); for (const b of BAYS) (lots.get(b[4]) || lots.set(b[4], []).get(b[4])).push(b)
  const homes = D.b.map(b => { const q = b[6]; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1] } return [x / q.length / 5, y / q.length / 5, HOUSE.test(b[1]) || /Dorm|Hall Residence|Apartments|House$/.test(b[0]) ? 1 : 0, b] })
  for (const bays of lots.values()) {
    const cx = bays.reduce((s, b) => s + b[0], 0) / bays.length, cy = bays.reduce((s, b) => s + b[1], 0) / bays.length
    let home = 0, all = 0; for (const [x, y, ho] of homes) if (abs(x - cx) < 70 && abs(y - cy) < 70) { all++; home += ho }
    const group = all && home / all > .5 ? 'home' : 'campus', fill = .86 + h(cx, cy) * .2
    for (const [x, y, nx, ny] of bays) {
      if (trunk(x, y, 1.5) || built(x, y, 1) || onWay(x, y, .9, w => w.veh || w.walk)) continue
      const seed = h(x, y), out = h(seed, 5) < .22 ? -1 : 1, yaw = (h(seed, 6) - .5) * .06, [hx, hz] = world(nx * out, ny * out), slide = (h(seed, 8) - .5) * .35
      park(x + nx * slide - ny * (h(seed, 9) - .5) * .18, y + ny * slide + nx * (h(seed, 9) - .5) * .18, hx - hz * yaw, hz + hx * yaw, group, h(seed, 7) / fill, seed, .045)
    }
    // one pay station to a sizeable lot, at the head of a bay
    if (bays.length >= 14 && group === 'campus') pay: for (const [x, y, nx, ny] of bays) for (const d of [1, -1]) { const px = x + nx * d * 3.3, py = y + ny * d * 3.3, far = [px + nx * d * 1.6, py + ny * d * 1.6]
      if (!free(px, py, .3) || inLot(...far) || BAYS.some(b => hypot(b[0] - px, b[1] - py) < 2.9)) continue
      add('pay', px, py, ...world(-nx * d, -ny * d), { box: [.25, .2] }); break pay }
  }

  // ---------------- poles and their wires, out in the town
  const wires = []
  for (const w of ways) {
    if (!w.veh || w.br || w.len < 60 || !(w.k === 'residential' || w.k === 'tertiary' || w.k === 'unclassified') || /McCormick|University Avenue|Alderman/.test(w.name)) continue
    const mid = at(w, w.len / 2); if (mid[0] > -850 && mid[0] < 260 && mid[1] > -900 && mid[1] < 230) continue
    const side = -(sideOf(w) || 1); let last = null
    for (let s = 6 + h(w.id, 3) * 12; s < w.len; s += 36) {
      const [x, y, tx, ty] = at(w, s), p = clearOfCuts(w, s) && beside(x, y, tx * -side, ty * -side, w.hw, .18, [.9, 1.3, 1.9, 2.8]); if (!p) continue
      const it = add(h(x, y) < .18 ? 'polecan' : 'pole', ...p, ...world(tx, ty), { r: .17 })
      if (last && hypot(p[0] - last[0], p[1] - last[1]) < 52) for (const [ox, hy] of [[-1, 10.4], [-.55, 10.4], [.55, 10.4], [1, 10.4], [0, 7.4]]) wires.push([[last[0] + last[2] * ox, last[3] + hy, -(last[1] - last[4] * ox)], [p[0] + ty * ox, it.y + hy, -(p[1] - tx * ox)], ox])
      last = [p[0], p[1], ty, it.y, tx] } }

  // ---------------- the walks: blue-light phones, bins, benches, bikes; the streets: bus stops, mailboxes, drains and covers
  const spread = (list, x, y, d) => { if (list.some(q => abs(q[0] - x) < d && abs(q[1] - y) < d)) return false; list.push([x, y]); return true }
  const nearBuilding = (x, y, r) => [[r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, -r * .7], [r * .7, -r * .7], [-r * .7, r * .7]].some(([i, j]) => solid(x + i, -(y + j)))
  const grounds = (x, y) => x > -1700 && x < 420 && y > -1500 && y < 550
  const phones = [], bins = [], seats = [], racks = [], mails = [], busses = []
  const walkSide = (w, s, r, f) => { const [x, y, tx, ty] = at(w, s); for (const d of [1, -1]) { const px = x + ty * d * (w.hw + r + .12), py = y - tx * d * (w.hw + r + .12); if (free(px, py, r)) { f(px, py, ...world(-ty * d, tx * d), tx, ty); return true } } return false }
  for (const w of ways) if (w.walk && w.k !== 'steps' && !w.br) for (let s = 4 + h(w.id, 9) * 20; s < w.len - 3; s += 23) {
    const [x, y] = at(w, s); if (historic(x, y) || !grounds(x, y)) continue
    const r = h(x, y, 1)
    if (r < .2 && !phones.some(q => hypot(q[0] - x, q[1] - y) < 150) && nearBuilding(x, y, 30)) walkSide(w, s, .2, (px, py, hx, hz) => { phones.push([px, py]); add('phone', px, py, hx, hz, { r: .18 }) })
    else if (r < .55 && nearBuilding(x, y, 10) && !bins.some(q => hypot(q[0] - x, q[1] - y) < 55)) walkSide(w, s, .34, (px, py, hx, hz, tx, ty) => { bins.push([px, py]); add('trash', px, py, hx, hz, { r: .33 }); const qx = px + tx * .82, qy = py + ty * .82; if (free(qx, qy, .33)) add('recycle', qx, qy, hx, hz, { r: .33 }) })
    else if (r > .84 && !seats.some(q => hypot(q[0] - x, q[1] - y) < 70)) walkSide(w, s, .9, (px, py, hx, hz) => { seats.push([px, py]); add('bench', px, py, hx, hz, { box: [.9, .34] }) })
  }
  // bike racks: where the map has bicycle parking, and by the doors of the larger buildings
  const rackAt = (x, y, hx, hz) => { add('rack', x, y, hx, hz, { box: [1.4, .34], keep: 1.6, long: .5, wide: 1.3 }); const l = hypot(hx, hz), ax = hz / l, az = -hx / l; for (let i = 0; i < 6; i++) if (h(x, y, i + 2) < .5) { const o = -1.3 + i * .52 + .1; add('bike', x + ax * o, y - az * o, hx, hz, { keep: 0, up: .01, long: .5, wide: .2, paint: paintAt(h(y, x, i)) }) } racks.push([x, y]) }
  for (const [k, , , q] of D.a) if (k === 'bicycle_parking') { let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i] / 10; y += q[i + 1] / 10 } x /= q.length / 2; y /= q.length / 2; if (!historic(x, y) && !built(x, y, 1.2)) rackAt(x, y, 0, 1) }
  for (const w of ways) if (w.walk && w.k !== 'steps' && !w.br) for (let s = 2; s < w.len; s += 17) { const [x, y] = at(w, s); if (historic(x, y) || !grounds(x, y) || h(x, y, 3) > .5 || !nearBuilding(x, y, 9) || racks.some(q => hypot(q[0] - x, q[1] - y) < 75)) continue
    walkSide(w, s, 1.5, (px, py, hx, hz) => rackAt(px, py, hx, hz)) }
  // mailboxes at a few corners
  for (const [x, y] of corners) if (h(x, y, 8) < .16 && spread(mails, x, y, 160)) for (let a = 0; a < 16; a++) { const px = x + cos(a * PI / 8) * 8.5, py = y + sin(a * PI / 8) * 8.5; if (free(px, py, .4)) { add('mailbox', px, py, ...world(x - px, 0), { box: [.3, .32] }); break } }
  // bus stops along the roads the buses would take, every other one with a shelter
  let nb = 0
  for (const w of ways) if (w.veh && !w.br && /University Avenue|McCormick|Emmet|Alderman|Jefferson Park|Rugby|Ivy Road|Stadium Road/.test(w.name)) for (let s = 25; s < w.len; s += 60) {
    const [x, y, tx, ty] = at(w, s), d = h(floor(x / 300), floor(y / 300)) < .5 ? 1 : -1
    if (historic(x, y) && abs(x) < 130 || !clearOfCuts(w, s, 3) || busses.some(q => hypot(q[0] - x, q[1] - y) < 320)) continue
    const p = beside(x, y, tx * d, ty * d, w.hw, .1); if (!p) continue; busses.push([x, y]); add('bus', ...p, ...world(-tx * d, -ty * d), { r: .06 })
    if (nb++ % 2 === 0) for (const off of [2.6, 3.6, 4.8]) { const qx = x + ty * d * (w.hw + off) + tx * d * -4, qy = y - tx * d * (w.hw + off) + ty * d * -4; if (free(qx, qy, 1.5)) { const [hx, hz] = world(-ty * d, tx * d), it = add('shelter', qx, qy, hx, hz, { keep: 2 }); const l = hypot(hx, hz), fx = hx / l, fz = hz / l, wall = (ox, oz, ww, ll) => solidAt({ x: qx + fz * ox + fx * oz, z: -qy - fx * ox + fz * oz, y: it.y, c: fz, s: fx, w: ww, l: ll }, qx, -qy); wall(0, -.65, 1.55, .06); wall(1.5, -.2, .06, .5); wall(-1.5, -.2, .06, .5); break } }
  }
  // drains by the kerb and covers in the carriageway
  // where the grass stands higher than a street's line it lies over the tar, and nothing flat belongs there
  const turf = (x, y) => G.skin(x, y)
  const tarAt = (w, s, off) => { const [x, y, tx, ty] = at(w, s); return surf(x - ty * off, -(y + tx * off)) }
  const lie = new T.Matrix4()
  for (const w of ways) if (w.veh && !w.br) { const flat = (kind, s, off) => { const [x, y, tx, ty] = at(w, s), px = x - ty * off, py = y + tx * off, tar = tarAt(w, s, off)
      if ([[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].some(([u, v]) => turf(px + u, py + v) > tar - .012)) return
      if (abs(x) < 110 && y > -330 && y < 75 || built(px, py, 0)) return
      const it = add(kind, px, py, ...world(tx, ty), { keep: 0 })
      // tilted with the tar under it, not with the ground under that
      Vz.set(tx, (tarAt(w, s + .45, off) - tarAt(w, s - .45, off)) / .9, -ty).normalize(); Vx.set(-ty, (tarAt(w, s, off + .3) - tarAt(w, s, off - .3)) / .6, -tx).addScaledVector(Vz, -Vx.dot(Vz)).normalize(); Vy.crossVectors(Vz, Vx); lie.makeBasis(Vx, Vy, Vz).setPosition(px, tar + (kind === 'manhole' ? .006 : 0), -py); it.m.set(lie.elements); it.y = tar }
    for (let s = 12 + h(w.id, 5) * 25; s < w.len - 4; s += 46) for (const d of [1, -1]) flat('drain', s, d * (w.hw - .24))
    for (let s = 22 + h(w.id, 6) * 40; s < w.len - 4; s += 58) flat('manhole', s, (h(s, w.id) < .5 ? -1 : 1) * w.hw * (.36 + .24 * h(w.id, s))) }
  // dumpsters behind the larger buildings, off their service drives
  const skips = []
  for (const w of ways) if (w.k === 'service' && !w.br) for (let s = 8; s < w.len - 4; s += 9) { const [x, y, tx, ty] = at(w, s); if (historic(x, y) || h(x, y, 4) > .3 || skips.some(q => hypot(q[0] - x, q[1] - y) < 80)) continue
    for (const d of [1, -1]) { const px = x + ty * d * (w.hw + 1.1), py = y - tx * d * (w.hw + 1.1); if (free(px, py, 1) && (solid(px + ty * d * 3, -(py - tx * d * 3)) || solid(px + ty * d * 1.9, -(py - tx * d * 1.9)))) { skips.push([x, y]); add('dumpster', px, py, ...world(-ty * d, tx * d), { box: [1.0, .65], keep: 1.3, long: .6, wide: .9 }); break } } }
  // a few cones left by some works
  { let n = 0; for (const w of ways) if (w.k === 'service' && w.len > 40 && h(w.id, 12) < .02 && n < 9) { const [x, y, tx, ty] = at(w, w.len * .5); if (historic(x, y)) continue; n++; for (let i = 0; i < 4; i++) { const px = x + tx * i * 1.3 + ty * (w.hw - .4), py = y + ty * i * 1.3 - tx * (w.hw - .4); if (!built(px, py, 0)) add('cone', px, py, 0, 1, { r: .15, up: .05 }) } } }

  // ---------------- the meshes: each kind at two or three distances
  const atlas = paintAtlas(), mats = street(atlas, paintBlades(blades))
  const geometry = (b) => {
    // where a surface closes to a point its normal comes out as nothing, and nothing lights up like a lamp
    for (let i = 0; i < b.n.length; i += 3) if (!(hypot(b.n[i], b.n[i + 1], b.n[i + 2]) > .5)) { b.n[i] = 0; b.n[i + 1] = 0; b.n[i + 2] = b.p[i + 2] < 0 ? -1 : 1 }
    const make = ix => { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(b.p, 3)); g.setAttribute('normal', f(b.n, 3)); g.setAttribute('col', f(b.c, 3)); g.setAttribute('mi', f(b.i, 2)); g.setAttribute('anim', f(b.a, 4))
      const n = b.p.length / 3, rep = v => { const a = new Float32Array(n * v.length); for (let i = 0; i < n; i++) a.set(v, i * v.length); return f(a, v.length) }, I = b.info || { doors: [99, 99, 99, 99], lines: [0, 99, 99, 1], boot: [99, 99, 0] }
      g.setAttribute('doors', rep(I.doors)); g.setAttribute('lines', rep(I.lines)); g.setAttribute('boot', rep(I.boot)); g.setIndex(ix); return g }
    return [b.ix.length ? make(b.ix) : null, b.gx.length ? make(b.gx) : null]
  }
  const NEAR = phone ? 0 : 18, MID = phone ? 60 : 90, FAR = 500
  const count = new Map(); for (const it of items) count.set(it.kind, (count.get(it.kind) || 0) + 1)
  const meshes = []
  const instanced = (geo, mat, cap, cast, paint, state, order = 0) => {
    const g = geo.clone(); g.setAttribute('iPaint', paint); g.setAttribute('iState', state)
    const o = new T.InstancedMesh(g, mat, cap); o.count = 0; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = true; o.raycast = () => { }; o.renderOrder = order; o.instanceMatrix.setUsage(T.DynamicDrawUsage); grp.add(o); return o
  }
  const level = (b, cap, cast) => {
    const [body, glass] = geometry(b), paint = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), state = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), L = { paint, state, n: 0, cap, list: [] }
    L.list.push(instanced(body, mats.solid, cap, cast, paint, state)); if (glass) L.list.push(instanced(glass, mats.glass, cap, false, paint, state, 2)); meshes.push(L); return L
  }
  const kinds = new Map(), atWheel = new Map()
  count.set('driver', phone ? 5 : 12)
  for (const [kind, n] of count) {
    const isCar = kind in CARS, cap = min(n + 16, isCar ? 2600 : 1500)
    const make = lod => { if (!isCar) return prop(kind, lod); const b = car(kind, lod); atWheel.set(kind, b.info.seat); return b }
    const far = isCar ? FAR : /^(pole|polecan|shelter|dumpster|stop|speed|ped|nameless|blade|phone)$/.test(kind) ? 230 : /^(drain|manhole|cone)$/.test(kind) ? 60 : 150
    const lv = []
    /* a phone keeps the near cars only, and only those one could touch */
    const near = NEAR || (isCar ? 7 : 0); if (near) lv.push([near, level(make(0), isCar ? min(cap, NEAR ? 90 : 12) : min(cap, 200), true)])
    lv.push([isCar ? MID : far, level(make(isCar ? 1 : 2), isCar ? min(cap, 500) : cap, !/^(drain|manhole)$/.test(kind))])
    if (isCar) lv.push([FAR, level(make(2), cap, false)])
    kinds.set(kind, { lv, far, isCar })
  }
  // the shade under the cars near by
  const quad = new T.PlaneGeometry(2, 2); quad.rotateX(-PI / 2)
  const blob = new T.InstancedMesh(quad, shade(), 500); blob.frustumCulled = false; blob.count = 0; blob.renderOrder = 1; blob.raycast = () => { }; grp.add(blob)
  const S4 = new T.Matrix4(), B4 = new T.Matrix4()
  const under = (m, hw, hl, mid = 0) => { if (blob.count >= 500) return; B4.fromArray(m); S4.makeScale(hw + .32, 1, hl + .3).setPosition(0, .016, mid); blob.setMatrixAt(blob.count++, B4.multiply(S4)) }
  // the wires, in pieces of 200 m so that those behind are not drawn
  if (wires.length) {
    const cells = new Map(), mat = patch(new T.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .7, side: T.DoubleSide }), {}, { color: '' })
    for (const [a, b, ox] of wires) { const p = [], L = hypot(a[0] - b[0], a[2] - b[2]), sag = L * .016 * (1 + abs(ox) * .2)
      for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(new T.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)) }
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(p), 8, ox ? .011 : .024, 3, false), k = floor(a[0] / 200) + ',' + floor(a[2] / 200); (cells.get(k) || cells.set(k, []).get(k)).push(g) }
    for (const list of cells.values()) { const m = new T.Mesh(mergeGeometries(list), mat); m.geometry.computeBoundingSphere(); m.raycast = () => { }; const lod = new T.LOD(), c = m.geometry.boundingSphere.center; lod.position.copy(c); m.position.copy(c).negate(); lod.addLevel(m, 0); lod.addLevel(new T.Object3D(), 320); grp.add(lod) }
  }

  // ---------------- a few cars under way: on the larger streets, and on small ones whose kerbs are not parked
  const net = traffic(D, w => !w.br && (w.rank >= 2 || !sideOf({ ...w, hw: w.hw })))
  // a parked car that reaches into a driven lane (the inside of a bend) is never there, so nothing drives through it
  { const near = new Map(); for (const P of net.lanes) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1])) || 1; for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n, k = floor(x / 8) + ',' + floor(y / 8); (near.get(k) || near.set(k, []).get(k)).push([x, y]) } }
    const reach = it => { const y = -it.z; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of near.get((floor(it.x / 8) + i) + ',' + (floor(y / 8) + j)) || []) if (hypot(p[0] - it.x, p[1] - y) < 1.95) return true; return false }
    for (const it of cars) if (it.group === 'kerb' && reach(it)) { it.u = 9; it.on = false } }
  const movers = Array.from({ length: phone ? 5 : 14 }, (_, i) => ({ on: false, i, m: new Float32Array(16), kind: null, box: { x: 0, z: 0, y: 0, c: 1, s: 0, w: 1, l: 2.3 } }))
  const moving = [...count.keys()].filter(k => k in CARS)
  let close = [], closeAt = null
  const spawn = (c, cx, cz, view, first) => {
    if (!closeAt || hypot(closeAt[0] - cx, closeAt[1] - cz) > 40) { closeAt = [cx, cz]; close = net.spots.filter(p => hypot(p[2] - cx, p[3] - cz) < 320) }
    for (let tries = 0; tries < 30 && close.length; tries++) { const spot = close[floor(Math.random() * close.length)], [, , x, z] = spot, d = hypot(x - cx, z - cz)
      // never appear under someone's eyes: near by only at the back, ahead only far off
      if (d < (first ? 35 : 60) || d > 330 || !first && d < 230 && (x - cx) * view.x + (z - cz) * view.z > -.2 * d || movers.some(o => o !== c && o.on && hypot(o.x - x, o.z - z) < 22)) continue
      const kind = kindAt(Math.random()), S = CARS[moving.includes(kind) ? kind : moving[0]]
      Object.assign(c, { on: true, kind: moving.includes(kind) ? kind : moving[0], paint: paintAt(Math.random()), seed: Math.random(), vmax: 7 + Math.random() * 3.5, R: S.R, wb: S.axles.at(-1) - S.axles[0], hl: (S.top.at(-1)[0] - S.top[0][0]) / 2, roll: 0, steer: 0, signal: 0 })
      net.spawn(c, spot, c.vmax * .6); net.step(c, 0, movers, []); return }
    c.on = false
  }
  let firstMove = true, folk = null
  const view = new T.Vector3()
  const drive = (dt, cx, cz, walker, hour, look) => {
    if (!net.spots.length || !moving.length) return
    const want = Math.round(movers.length * BUSY(hour))
    folk ||= grp.parent?.children.find(o => o.S && o.userData.update)
    const people = walker ? [[walker.x, walker.z]] : []; if (folk?.visible) for (const p of folk.S) if (p.on) people.push([p.x, p.z])
    for (const c of movers) {
      if (c.on) { const d = hypot(c.x - cx, c.z - cz), behind = (c.x - cx) * look.x + (c.z - cz) * look.z < -.2 * d
        if (d > 360 || (c.i >= want || c.stuck > 40) && (d > 180 || behind && d > 50)) { c.on = false; net.release(c) } }
      if (!c.on && c.i < want) spawn(c, cx, cz, look, firstMove)
      if (!c.on) continue
      net.step(c, min(dt, .1), movers, people)
      const S = CARS[c.kind]; place(c.x, -c.z, c.hx, c.hz, 0, S.axles[1], S.W / 2 - .1, c.m, surf)
      Object.assign(c.box, { x: c.x, z: c.z, y: c.m[13], c: c.hz, s: c.hx, w: S.W / 2, l: c.hl }) }
    firstMove = false
  }

  // ---------------- what is drawn from where
  const GRID = 48, grid = new Map(); for (const it of items) { const k = key(floor(it.x / GRID), floor(it.z / GRID)); (grid.get(k) || grid.set(k, []).get(k)).push(it) }
  const write = (L, m, paint, seed, roll, lit, blade, steer = 0) => { if (L.n >= L.cap) return; const i = L.n++; for (const o of L.list) o.instanceMatrix.array.set(m, i * 16); L.paint.array.set([paint[0], paint[1], paint[2], seed], i * 4); L.state.array.set([roll, lit, blade, steer], i * 4) }
  let hourNow = -1, last = null, occupied = 0
  const occupy = hour => { occupied = 0; for (const c of cars) { c.on = c.u < OCC[c.group](hour); if (c.on) occupied++ } }
  const rebuild = (cx, cy, cz, fx, fz, above) => {
    for (const L of meshes) L.n = 0
    blob.count = 0
    const R = above ? 1100 : FAR, ground = G.at(cx, cz)
    for (let i = floor((cx - R) / GRID); i <= floor((cx + R) / GRID); i++) for (let j = floor((cz - R) / GRID); j <= floor((cz + R) / GRID); j++) {
      const list = grid.get(key(i, j)); if (!list) continue
      const gx = (i + .5) * GRID - cx, gz = (j + .5) * GRID - cz, gd = hypot(gx, gz); if (gd > R + GRID) continue
      for (const it of list) {
        if (it.car && !it.on) continue
        const K = kinds.get(it.kind), dx = it.x - cx, dz = it.z - cz, flat = hypot(dx, dz), d = above ? hypot(flat, cy - ground) : flat
        if (!above && d > 14 && (dx * fx + dz * fz) < d * .36) continue
        let L = null
        if (above) { if (it.car ? d < R : d < K.far) L = K.lv.find(l => d < l[0])?.[1] || K.lv.at(-1)[1] }
        else L = K.lv.find(l => d < l[0])?.[1]
        if (!L) continue
        write(L, it.m, it.paint, it.seed, it.seed * 6.28, 0, it.blade)
        if (it.car && d < 70) under(it.m, it.hw, it.hl) } }
    for (const L of meshes) L.still = L.n
    blobStill = blob.count
  }
  let blobStill = 0
  const upload = (from) => { for (const L of meshes) { for (const o of L.list) { o.count = L.n; o.visible = L.n > 0 } const a = from ? L.still : 0; if (L.n <= a) continue; for (const q of [L.paint, L.state]) { q.clearUpdateRanges(); q.addUpdateRange(a * 4, (L.n - a) * 4); q.needsUpdate = true } for (const o of L.list) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(a * 16, (L.n - a) * 16); o.instanceMatrix.needsUpdate = true } } blob.instanceMatrix.needsUpdate = true }

  const dir = new T.Vector3()
  // returns true when what is solid has changed
  grp.userData.update = (dt, now, cam, eye, hour, night, hide, walking) => {
    grp.visible = !hide; if (hide) return false
    let changed = false
    if (abs(hour - hourNow) > .01) { hourNow = hour; occupy(hour); last = null; changed = true }
    cam.getWorldDirection(dir); const above = cam.position.y - G.at(cam.position.x, cam.position.z) > 28, c = walking ? cam.position : eye, yaw = atan2(dir.x, dir.z), fl = hypot(dir.x, dir.z) || 1
    const fresh = !last || hypot(c.x - last.x, c.z - last.z) > 2.5 || abs(atan2(sin(yaw - last.yaw), cos(yaw - last.yaw))) > .16 || above !== last.above || above && abs(cam.position.y - last.y) > 20 || abs(cam.fov - last.fov) > 1
    if (fresh) { last = { x: c.x, z: c.z, yaw, above, y: cam.position.y, fov: cam.fov }; rebuild(c.x, cam.position.y, c.z, dir.x / fl, dir.z / fl, above || !walking); renderer.shadowMap.needsUpdate = true }
    else { for (const L of meshes) L.n = L.still; blob.count = blobStill }
    drive(dt, c.x, c.z, walking ? cam.position : null, hour, { x: dir.x / fl, z: dir.z / fl })
    for (const m of movers) if (m.on) { const K = kinds.get(m.kind), d = hypot(m.x - c.x, m.z - c.z), L = above || !walking ? K.lv.at(-1)[1] : K.lv.find(l => d < l[0])?.[1]; if (!L) continue; write(L, m.m, m.paint, m.seed, m.roll, night > .25 ? 1 : 0, m.signal, m.steer); if (d < 70) under(m.m, CARS[m.kind].W / 2, m.box.l)
      if (d < 60) { const [sx, sy, sz] = atWheel.get(m.kind); B4.fromArray(m.m); S4.makeTranslation(sx, sy, sz); B4.multiply(S4); const D = kinds.get('driver').lv.find(l => d < l[0])?.[1]; if (D) write(D, B4.elements, m.paint, m.seed, 0, 0, 0) } }
    upload(!fresh)
    return changed
  }
  // what a walker at (x, z) runs into: push(how deep, which way out)
  const meet = (o, x, z, r, push) => {
    if (o.r) { const dx = x - o.x, dz = z - o.z, d = hypot(dx, dz), R = r + o.r; if (d < R) push(R - d, d ? dx / d : 1, d ? dz / d : 0); return }
    // a box: c, s are the z and x of the way it faces
    const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c
    if (abs(u) > o.w + r || abs(v) > o.l + r) return
    const qu = max(-o.w, min(o.w, u)), qv = max(-o.l, min(o.l, v)); let nu = u - qu, nv = v - qv, d = hypot(nu, nv), depth
    if (d > 1e-6) { depth = r - d; nu /= d; nv /= d } else if (o.w - abs(u) < o.l - abs(v)) { depth = r + o.w - abs(u); nu = u < 0 ? -1 : 1; nv = 0 } else { depth = r + o.l - abs(v); nu = 0; nv = v < 0 ? -1 : 1 }
    if (depth > 0) push(depth, nu * o.c + nv * o.s, -nu * o.s + nv * o.c)
  }
  grp.userData.cells = (x, z, foot, r, push) => {
    for (const o of walls.get(key(floor(x / 8), floor(z / 8))) || []) if (abs(o.y - foot) < 2.2 && !(o.on?.car && !o.on.on)) meet(o, x, z, r, push)
    for (const c of movers) if (c.on && abs(c.box.y - foot) < 2.2) meet(c.box, x, z, r, push)
  }
  grp.userData.census = () => ({ items: items.length, cars: cars.length, occupied, wires: wires.length, blades: blades.length, links: net.links, kinds: Object.fromEntries(count) })
  grp.userData.items = items; grp.userData.movers = movers
  return grp
}
