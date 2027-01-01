// A small mesh workshop for cars and street furniture (brought over from the Ningbo city). x to the left of the driver, y up, z forwards, metres; the ground is y = 0.
import * as T from 'three'
const { sin, cos, PI, hypot, abs, sign, max, min } = Math
// what a surface is made of; the shader in kerb-look.js reads the number
export const M = { paint: 0, glass: 1, dark: 2, matte: 3, gloss: 4, metal: 5, head: 6, tail: 7, plate: 8, coat: 9, sign: 10, amber: 11, face: 12, blade: 13 }
// how a vertex moves: 0 with the body, 1 rolling wheel, 2 rolling and steering, 3 steering only, 4 crank, 5..8 legs, 9 pedal
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(v => v * v)
export class B {
  constructor(lod = 0) { this.lod = lod; this.p = []; this.n = []; this.c = []; this.i = []; this.a = []; this.ix = []; this.gx = []; this.s = { m: 3, col: [.02, .02, .02], ao: 1, part: 0, piv: [0, 0, 0] } }
  // state for what is drawn next
  use(m, col = 0x222222, o = {}) { this.s = { m: M[m], col: typeof col === 'number' ? rgb(col) : col, ao: o.ao ?? 1, part: o.part ?? 0, piv: o.piv || [0, 0, 0] }; return this }
  v(p, n, s = this.s) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(...s.col); this.i.push(s.m, s.ao); this.a.push(s.part, ...s.piv); return this.p.length / 3 - 1 }
  t(a, b, c, m = this.s.m) { (m === M.glass && this.lod === 0 ? this.gx : this.ix).push(a, b, c) }
  get count() { return (this.ix.length + this.gx.length) / 3 }
  // rows[i][j]: a surface. Outwards = across j cross across i. crease: columns that stay sharp. state(i, j) may change the material of a patch
  grid(rows, { flip = false, crease = [], state, closed = false } = {}) {
    const R = rows.length, C = rows[0].length, keys = new Map(), at = (i, j) => rows[i][closed ? (j + C) % C : j], cr = new Set(crease)
    const nrm = (i, j, jq) => { const a = at(max(i - 1, 0), j), b = at(min(i + 1, R - 1), j); let du = sub(b, a); const lo = cr.has(j) ? (jq < j ? j - 1 : j) : closed ? j - 1 : max(j - 1, 0), hi = cr.has(j) ? (jq < j ? j : j + 1) : closed ? j + 1 : min(j + 1, C - 1); let dv = sub(at(i, hi), at(i, lo)); let n = cross(dv, du)
      if (hypot(...n) < 1e-9) { const i2 = i === 0 ? 1 : i === R - 1 ? R - 2 : i; du = sub(at(min(i2 + 1, R - 1), j), at(max(i2 - 1, 0), j)); dv = sub(at(i2, hi), at(i2, lo)); n = cross(dv, du) } n = norm(n); return flip ? mul(n, -1) : n }
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C + (closed ? 1 : 0); j++) {
      const s = state ? state(i, j) : this.s; if (!s) continue
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const k = a + ',' + (b % C) + ',' + (cr.has(b % C) ? (b > j ? 'a' : 'b') : '') + ',' + s.m + ',' + s.col[0] + ',' + s.ao; let x = keys.get(k); if (x === undefined) { x = this.v(at(a, b), nrm(a, b % C, cr.has(b % C) ? j + .5 : b), s); keys.set(k, x) } return x })
      if (flip) { this.t(q[0], q[1], q[2], s.m); this.t(q[0], q[2], q[3], s.m) } else { this.t(q[0], q[2], q[1], s.m); this.t(q[0], q[3], q[2], s.m) } }
    return this }
  quad(a, b, c, d) { const n = norm(cross(sub(b, a), sub(d, a))), q = [a, b, c, d].map(p => this.v(p, n)); this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]); return this }
  // copy everything drawn since mark() to the other side
  mark() { return [this.p.length / 3, this.ix.length, this.gx.length] }
  mirror([v0, i0, g0]) { const v1 = this.p.length / 3, off = v1 - v0
    for (let k = v0; k < v1; k++) { this.p.push(-this.p[3 * k], this.p[3 * k + 1], this.p[3 * k + 2]); this.n.push(-this.n[3 * k], this.n[3 * k + 1], this.n[3 * k + 2]); this.c.push(this.c[3 * k], this.c[3 * k + 1], this.c[3 * k + 2]); this.i.push(this.i[2 * k], this.i[2 * k + 1]); const pt = this.a[4 * k]; this.a.push(pt >= 5 && pt <= 6 ? pt + 2 : pt, -this.a[4 * k + 1], this.a[4 * k + 2], this.a[4 * k + 3]) }
    for (const [L, a] of [[this.ix, i0], [this.gx, g0]]) { const e = L.length; for (let k = a; k < e; k += 3) L.push(L[k] + off, L[k + 2] + off, L[k + 1] + off) } return this }
  both(fn) { const m = this.mark(); fn(); return this.mirror(m) }
  // a round bar along points; r a number or a function of 0..1
  tube(pts, r, n = 8, { cap = true, flat = 1 } = {}) {
    const rows = [], N = pts.length, rad = typeof r === 'function' ? r : () => r; let u = null
    for (let i = 0; i < N; i++) { const d = norm(sub(pts[min(i + 1, N - 1)], pts[max(i - 1, 0)])); if (!u) u = norm(cross(d, abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])); u = norm(sub(u, mul(d, u[0] * d[0] + u[1] * d[1] + u[2] * d[2]))); const w = cross(d, u), R = rad(i / (N - 1)); rows.push(Array.from({ length: n }, (_, j) => { const a = j / n * 2 * PI; return add(pts[i], add(mul(u, cos(a) * R), mul(w, sin(a) * R * flat))) })) }
    if (cap) { const e = i => Array(n).fill(pts[i]); rows.unshift(rows[0]); rows.unshift(e(0)); rows.push(rows.at(-1)); rows.push(e(N - 1)) }
    return this.grid(rows, { closed: true }) }
  // a box with rounded edges: e near 0 = sharp box, 1 = egg
  blob([x, y, z], [w, h, d], e = .3, nu, nv) {
    nu ||= [14, 8, 4][this.lod]; nv ||= [10, 6, 3][this.lod]; const f = (c, e) => sign(c) * abs(c) ** e, rows = []
    for (let i = 0; i <= nv; i++) { const b = (i / nv - .5) * PI; rows.push(Array.from({ length: nu }, (_, j) => { const a = -j / nu * 2 * PI + PI / nu; return [x + f(cos(b), e) * f(cos(a), e) * w / 2, y + f(sin(b), e) * h / 2, z + f(cos(b), e) * f(sin(a), e) * d / 2] })) }
    return this.grid(rows, { closed: true }) }
  // turned about an axle along x: profile [[out along the axle, radius]] from the inside of the car outwards
  revolve([cx, cy, cz], side, prof, n, state) {
    const rows = prof.map(([a, r]) => Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI; return [cx + side * a, cy + sin(t) * r, cz + cos(t) * r] }))
    return this.grid(rows, { closed: true, flip: side < 0, crease: [], state }) }
  // ring of a circle in a plane given by two axes
  ring(c, u, w, R, r, n = 20, m = 6) { const pts = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI; return add(c, add(mul(u, cos(a) * R), mul(w, sin(a) * R))) }); return this.tube(pts, r, m, { cap: false }) }
  geometry() {
    const g = new T.InstancedBufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('nn', f(this.n, 3)); g.setAttribute('col', f(this.c, 3)); g.setAttribute('info', f(this.i, 2)); g.setAttribute('anim', f(this.a, 4))
    const big = this.p.length / 3 > 65535, I = l => new (big ? T.Uint32BufferAttribute : T.Uint16BufferAttribute)(l, 1); g.setIndex(I(this.ix)); g.userData = { tris: this.count, glass: this.gx.length ? I(this.gx) : null }; g.computeBoundingBox(); return g }
}
