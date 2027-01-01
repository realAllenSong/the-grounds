// American cars of 2015-2026, all invented: no badges, no copied faces. A body is a few surfaces given by formulas (side view lines give heights, plan view lines widths):
// the wall all round from sill to waist, the hood, glass and roof above it, and what closes the two ends. Every normal is taken from the formula, never from the
// neighbouring vertices, so panels are smooth between their press lines and creased only on them. Lamps, grille, seals and handles are laid on the same formulas.
import { B, M, add, sub, mul, norm, cross, lerp, rgb } from './car-geo.js'
const { sin, cos, sqrt, abs, max, min, sign, PI, ceil, floor, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), sm = x => { x = clamp(x); return x * x * (3 - 2 * x) }
// a smooth line through [z, y] points that never overshoots; hard = straight between them
export function curve(P, hard = false) {
  const n = P.length, d = [], m = []; for (let i = 0; i + 1 < n; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]))
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]))
  return z => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (z > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (z - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return hard ? P[i][1] + (P[i + 1][1] - P[i][1]) * t : P[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + P[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2) }
}
const BLACK = 0x17181a, TRIM = 0x1d1e20, CHROME = 0xd8dadc
// ---- a sheet of a surface f(u, v), outwards = du cross dv. Normals from f itself; at the rim of the sheet they look inwards only, which is what keeps a crease sharp
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
function sheet(b, U, V, f, state) {
  const u0 = min(U[0], U.at(-1)), u1 = max(U[0], U.at(-1)), v0 = min(V[0], V.at(-1)), v1 = max(V[0], V.at(-1)), eu = (u1 - u0) * 1e-3, ev = (v1 - v0) * 1e-3
  const normal = (u, v) => { for (let k = 0; k < 4; k++) { const n = cross(sub(f(min(u + eu, u1), v), f(max(u - eu, u0), v)), sub(f(u, min(v + ev, v1)), f(u, max(v - ev, v0)))); if (hypot(...n) > 1e-12) return norm(n); u += ((u0 + u1) / 2 - u) * .03; v += ((v0 + v1) / 2 - v) * .03 } return [0, 1, 0] }
  /* a list given backwards turns the sheet to face the other way */
  const turn = sign(U.at(-1) - U[0]) * sign(V.at(-1) - V[0]) || 1, P = U.map(u => V.map(v => f(u, v))), N = [], keys = new Map(), nrm = (i, j) => (N[i] ||= [])[j] ||= mul(normal(U[i], V[j]), turn)
  for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) {
    const s = state((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2, i, j); if (!s) continue
    const [a, c, d, e] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => { const k = p + ',' + q + ',' + s.id; let x = keys.get(k); if (x === undefined) { x = b.v(P[p][q], nrm(p, q), s); keys.set(k, x) } return x })
    b.t(a, c, d, s.m); b.t(a, d, e, s.m) }
}
let styles = 0
const style = (m, col = 0, ao = 1) => ({ id: ++styles, m: M[m], col: rgb(col), ao, part: 0, piv: [0, 0, 0] })
const PAINT = style('paint'), SILL = style('matte', 0x0c0c0d, .45), CLAD = style('matte', 0x1b1c1e, .9), PILLAR = style('gloss', 0x07080a), LEDGE = style('gloss', 0x0b0c0e)
// glass: green in the colour marks the darker pane behind the front doors
const GAP = style('matte', 0x030303, .22)
const GLASS = style('glass', 0x001000), DARKGLASS = style('glass', 0x00ff00)
// ---- the body: every surface of it, as formulas
function shape(S) {
  const z0 = S.top[0][0], z1 = S.top.at(-1)[0], top = curve(S.top, S.hard), belt = curve(S.belt, S.hard), W = S.W / 2
  const under = curve(S.under || [[z0, S.clear + .1], [z0 + .3, S.clear + .02], [z0 + .8, S.clear], [z1 - .8, S.clear], [z1 - .25, S.clear + .01], [z1, S.clear + .05]])
  const ra = S.R + (S.gap ?? .055), arch = z => { let y = -1; for (const a of S.axles) { const d = z - a; if (abs(d) < ra) y = max(y, S.R + sqrt(ra * ra - d * d)) } return y }
  const zf = z1 - S.Lf, zr = z0 + S.Lr
  const hw = z => { const a = clamp((z - (z1 - 1.3)) / 1.3), c = clamp((z0 + 1.1 - z) / 1.1); return W * (1 - (S.tf ?? .09) * a ** 2.2 - (S.tr ?? .06) * c ** 2.2) }
  // how far in from the widest line the wall stands at height y: tucked under at the sill, a hollow along the doors, a press line at the shoulder and the turn in to the waist
  const inset = (z, y) => { const yu = under(z), bl = belt(z), ys = bl - S.sh, t = y - yu; let i
    if (y >= ys) { const k = clamp((y - ys) / (bl - ys)); i = -.004 + .03 * k + .036 * k * k * k }
    else if (t < .12) { const k = clamp(t / .12); i = .075 - .058 * sm(k) }
    else { const k = clamp((t - .12) / max(.1, ys - yu - .12)); i = .017 - .021 * k - .019 * sin(PI * k) + .028 * sin(PI * clamp((k - .04) / .66)) ** 2 * (S.hollow ?? 1) * clamp((abs(z - (S.axles[0] + S.axles[1]) / 2) - (S.axles[1] - S.axles[0]) / 2 + ra + .3) / -.25) }
    // the wings swell over the wheels
    for (const a of S.axles) { const d = clamp(1 - ((z - a) / (ra + .34)) ** 2); i -= (S.flare ?? .03) * d * d * sm((y - S.R * .6) / .25) * (1 - sm((y - ys + .04) / .2)) }
    return i }
  const nose = curve(S.nose), tail = curve(S.tail)
  // the wall: s = 0 at the middle of the nose, 1 where the front corner meets the side, 2 where the side meets the tail, 3 at the middle of the tail; t from sill (0) to waist (1)
  const P = (s, t) => { let zb, c = 1, w = 0, prof = null, n
    if (s < 1) { const a = (1 - s) * PI / 2; n = S.nf; const q = sin(a) ** (2 / n); c = max(0, cos(a)) ** (2 / n); zb = zf + S.Lf * q; w = q * q * q; prof = nose }
    else if (s <= 2) zb = zf + (zr - zf) * (s - 1)
    else { const a = (s - 2) * PI / 2; n = S.nr; const q = sin(a) ** (2 / n); c = max(0, cos(a)) ** (2 / n); zb = zr - S.Lr * q; w = q * q * q; prof = tail }
    const yu = under(zb), bl = belt(zb), z = zb + (prof ? prof(t) * w : 0); let y = yu + (bl - yu) * t
    if (s >= .6 && s <= 2.4) y = max(y, arch(z))
    return [(hw(zb) - inset(zb, y)) * c, y, z] }
  // where on the wall a place is: by how far along the side, or how far out on a face (a share of the half width)
  const sZ = z => 1 + (zf - z) / (zf - zr), sF = f => 1 - Math.acos(min(.9995, f ** (S.nf / 2))) / (PI / 2), sR = f => 2 + Math.acos(min(.9995, f ** (S.nr / 2))) / (PI / 2)
  const tY = (z, y) => (y - under(z)) / (belt(z) - under(z))
  const wn = (s, t) => { const e = 2e-3, n = cross(sub(P(min(3, s + e), t), P(max(0, s - e), t)), sub(P(s, t + e), P(s, t - e))); return hypot(...n) > 1e-12 ? norm(n) : [0, 0, s < 1.5 ? 1 : -1] }
  const on = (s, t, off = 0) => { s = clamp(s, 0, 3); return add(P(s, t), mul(wn(clamp(s, 2e-3, 3 - 2e-3), t), off)) }
  // the section above the waist at z, q = 0 at the waist to 1 in the middle: hood or boot lid, or glass and roof where the side view stands high over the waist
  const memo = new Map(), section = z => { let F = memo.get(z); if (F) return F
    const bl = belt(z), tp = top(z), H = max(.004, tp - bl), xe = hw(z) - inset(z, bl), g = sm((tp - bl - .05) / .2), drop = S.drop ?? .1, xr = xe * (S.roof ?? .72), rail = max(H - drop, .035), inHood = S.hood ? clamp((z - S.hood[0]) / .25) : 0
    const hx = curve([[.07, xe - .04], [.3, (xe - .04 + xr + .02) / 2 + .016], [.52, xr + .02], [.62, xr - .025], [.72, xr - .1], [.86, xr * .42], [1, 0]]), hy = curve([[.07, .014], [.3, (rail + .014) * .52], [.52, rail], [.62, lerp([0, rail, 0], [0, H, 0], .55)[1]], [.72, H - drop * .2], [.86, H - .007], [1, H]])
    F = q => { const deck = [xe * (1 - q), H * (.5 * (1 - (1 - min(1, q / .16)) ** 2) + .5 * (1 - (1 - q) ** 2)) + .016 * inHood * max(0, 1 - abs(q - .3) / (q < .3 ? .16 : .1))]
      if (g <= 0) return deck; const a = q < .07 ? [xe - .04 * q / .07, .014 * q / .07] : [hx(q), hy(q)]; return [deck[0] + (a[0] - deck[0]) * g, deck[1] + (a[1] - deck[1]) * g, g] }
    memo.set(z, F); return F }
  const U = (z, q) => { const a = section(z)(q); return [a[0], belt(z) + a[1], z] }
  // over the two ends: from the waist line round the nose (or tail) in to the section where the corner begins
  const ramp = (p, v) => 1 - (1 - v) ** p
  const end = front => (s, v) => { const A = P(s, 1), zc = front ? zf : zr, q = clamp(front ? 1 - s : s - 2), z = A[2] + (zc - A[2]) * v, C = section(zc)(q)
    return [A[0] + (C[0] - A[0]) * v, belt(z) + (A[1] - belt(A[2])) * (1 - v) + section(z)(q)[1] * ramp(front ? S.pf ?? 3 : S.pr ?? 3, v), z] }
  const un = (z, q) => { const e = 2e-3, n = cross(sub(U(z - e, q), U(z + e, q)), sub(U(z, min(1, q + e)), U(z, max(0, q - e)))); return hypot(...n) > 1e-12 ? norm(n) : [0, 1, 0] }
  // a place above the waist, anywhere along the car
  const over = (z, q, off = 0) => { let p, n
    if (z <= zf && z >= zr) { p = U(z, q); n = un(z, clamp(q, .003, .997)) }
    else { const front = z > zf, f = end(front), zc = front ? zf : zr, s = front ? 1 - q : 2 + q, A = P(s, 1), v = clamp((z - A[2]) / (zc - A[2] || 1e-6)); p = f(s, v)
      const e = 2e-3, s0 = front ? 0 : 2, s1 = front ? 1 : 3; n = cross(sub(f(min(s1, s + e), v), f(max(s0, s - e), v)), sub(f(s, min(1, v + e)), f(s, max(0, v - e)))); n = hypot(...n) > 1e-12 ? norm(n) : [0, 1, 0] }
    return add(p, mul(n, off)) }
  return { z0, z1, zf, zr, top, belt, under, hw, arch, ra, inset, P, on, sZ, sF, sR, tY, U, over, section, end }
}
const Q_ = [0, .07, .14, .3, .4, .52, .62, .72, .86, 1]
function body(b, S, F) {
  const lod = b.lod, { zf, zr, sZ } = F, inR = (z, r) => r && z > r[0] && z < r[1]
  // stations along the side: an even run, and every place where something begins or ends
  const keys = [zf, zr]; if (lod === 0) keys.push(...S.cuts, ...S.top.map(p => p[0])); else if (lod === 1) keys.push(...S.screen, ...S.back.filter(z => z < 9), S.glass[0], S.glass[1]); else keys.push(...S.screen, S.back[1] < 9 ? S.back[1] : zr, 0)
  for (const a of S.axles) for (const t of lod === 0 ? [-1.08, -1.001, -.95, -.82, -.6, -.32, 0, .32, .6, .82, .95, 1.001, 1.08] : lod === 1 ? [-1.001, -.86, -.5, 0, .5, .86, 1.001] : [-1, 0, 1]) keys.push(a + t * F.ra)
  if (lod < 2) for (let z = zr, st = lod === 0 ? .17 : 1.1; z < zf; z += st) keys.push(z)
  keys.sort((a, c) => c - a); const zs = []; for (const z of keys) if (z <= zf && z >= zr && (!zs.length || zs.at(-1) - z > (lod === 2 ? .3 : lod === 1 ? .1 : .025))) zs.push(z); zs[zs.length - 1] = zr
  // round the corners: even steps of the angle, and (at the ends above) the places where glass and pillar meet
  const n = [11, 4, 2][lod], front = steps(0, 1, n), back = steps(2, 3, n), side = zs.map(sZ); side[0] = 1; side[side.length - 1] = 2
  const band = (z, k) => { const H = F.belt(z) - F.under(z); return [0, .12 / H, .25 / H, 1 - S.sh / H, 1][k] }
  const zb = s => s < 1 ? F.zf : s > 2 ? F.zr : F.zf + (F.zr - F.zf) * (s - 1)
  const rows = [[1, 3, 7, 5], [1, 1, 2, 2], [1, 0, 1, 0]][lod]
  for (let k = 0; k < 4; k++) for (const ss of [front, side, back]) if (rows[k]) sheet(b, ss, steps(0, 1, rows[k]), (s, v) => { const z = zb(s), a = band(z, k), c = band(z, lod === 2 && k === 2 ? 4 : lod === 2 && k === 0 ? 2 : k + 1); return F.P(s, a + (c - a) * v) }, () => k === 0 ? SILL : k === 1 && S.clad ? CLAD : PAINT)
  // above the waist
  const mat = (z, q) => { const g = F.section(z)(q)[2] ?? 0
    if (S.pickup && z < S.cab) return null
    if (q < .07) return g > .4 && inR(z, S.glass) ? LEDGE : PAINT
    if (q < .52) { if (g > .25 && inR(z, S.glass)) return S.pillars.some(([p, h]) => abs(z - p) < h) ? PILLAR : z < S.privacy ? DARKGLASS : GLASS; return PAINT }
    if (q < .72) return PAINT
    return inR(z, S.screen) ? GLASS : inR(z, S.back) ? DARKGLASS : PAINT }
  const qs = lod === 0 ? [[0, .07, 1], [.07, .52, 7], [.52, .72, 4], [.72, 1, 6]] : lod === 1 ? [[0, .07, 1], [.07, .52, 2], [.52, .72, 1], [.72, 1, 2]] : [[0, .07, 1], [.07, .52, 1], [.52, .72, 1], [.72, 1, 1]]
  const zz = zs.filter(z => !S.pickup || z > S.cab - .001)
  // (u runs backwards along the car, so that du cross dq points up)
  for (const [a, c, m] of qs) sheet(b, zz.map(z => -z), steps(a, c, m), (u, q) => F.U(-u, q), (u, q) => mat(-u, q))
  // the ends: split where the bands of the section meet, so those edges stay straight
  for (const isFront of [true, false]) { if (S.pickup && !isFront) continue
    const f = F.end(isFront), zc = isFront ? zf : zr, ss = q => isFront ? 1 - q : 2 + q
    const vs = lod === 0 ? 10 : lod === 1 ? 2 : 1, cuts = (isFront ? S.screen : S.back).filter(z => isFront ? z > zc : z < zc)
    for (const [a, c, m] of qs) { const [s0, s1] = isFront ? [ss(c), ss(a)] : [ss(a), ss(c)], U_ = steps(s0, s1, m)
      // stations between rim and corner, crowded at the rim where it turns over, with the edges of the glass among them
      const V = steps(0, 1, vs).map(v => v ** 1.6); if (lod < 2) for (const z of cuts) { const A = F.P(ss((a + c) / 2), 1)[2], v = (z - A) / (zc - A); if (v > .01 && v < .99) V.push(v) } V.sort((x, y) => x - y)
      sheet(b, U_, V, f, (s, v) => { const z = f(s, v)[2]; return mat(z, clamp(isFront ? 1 - s : s - 2, .001, .999)) }) }
  }
}
// ---- things laid on the wall and the glass by the same formulas
function laid(b, F) {
  // four corners [s, t]: inner bottom, outer bottom, outer top, inner top
  const patch = (C, off, nu = 10, nv = 4, bulge = 0) => { const lod = b.lod; if (lod) { nu = lod === 1 ? 4 : 1; nv = lod === 1 ? 2 : 1; off += .008 }
    const at = (u, v) => { const lo = [C[0][0] + (C[1][0] - C[0][0]) * u, C[0][1] + (C[1][1] - C[0][1]) * u], hi = [C[3][0] + (C[2][0] - C[3][0]) * u, C[3][1] + (C[2][1] - C[3][1]) * u]; return F.on(lo[0] + (hi[0] - lo[0]) * v, lo[1] + (hi[1] - lo[1]) * v, off + bulge * sqrt(max(0, sin(PI * clamp(u, .02, .98)) * sin(PI * clamp(v, .02, .98))))) }
    // which way it faces follows from the order of its corners
    const s = { id: ++styles, ...b.s }, n = cross(sub(at(.55, .5), at(.45, .5)), sub(at(.5, .55), at(.5, .45))), out = sub(F.on((C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2, 1), F.on((C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2)), ok = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0
    if (ok) sheet(b, steps(0, 1, nu), steps(0, 1, nv), at, () => s); else sheet(b, steps(0, 1, nv), steps(0, 1, nu), (v, u) => at(u, v), () => s) }
  // a bead through places [s, t]
  const line = (pts, r, off = 0, n = 4, closed = false) => { if (closed) pts = [...pts, pts[0]]; const q = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], c = pts[i + 1], m = b.lod ? 2 : max(2, ceil(max(abs(c[0] - a[0]) * 10, abs(c[1] - a[1]) * 7))); for (let k = 0; k < m; k++) q.push(F.on(a[0] + (c[0] - a[0]) * k / m, a[1] + (c[1] - a[1]) * k / m, off)) } q.push(F.on(...pts.at(-1), off)); b.tube(q, r, b.lod ? 3 : n, { cap: false }) }
  // a bead along the glass: at a height q of the section, from z to z
  const rail = (q, za, zb, r, off = 0, n = 16) => { if (zb - za < .05) return; b.tube(steps(za, zb, b.lod ? 4 : n).map(z => F.over(z, q, off)), r, b.lod ? 3 : 4, { cap: false }) }
  // a shut line: a narrow slot in shadow with the turned edge of the next panel catching the light beside it. P places on the skin, N the skin's normals there
  const gap = (P, N, w = .0042, paint = PAINT) => { const dark = GAP, row = P.map((p, i) => { const n = N[i], d = norm(sub(P[min(i + 1, P.length - 1)], P[max(i - 1, 0)])), a = norm(cross(n, d)), at = k => add(p, mul(a, w * k)), lit = norm(sub(n, mul(a, .75))); return [b.v(at(-.6), n, dark), b.v(at(.3), n, dark), b.v(at(.3), lit, paint), b.v(at(1.15), norm(sub(n, mul(a, .25))), paint)] })
    for (let i = 0; i + 1 < row.length; i++) for (const [j, k] of [[0, 1], [2, 3]]) { const q = [row[i][j], row[i + 1][j], row[i + 1][k], row[i][k]], V = v => [b.p[3 * v], b.p[3 * v + 1], b.p[3 * v + 2]], f = cross(sub(V(q[1]), V(q[0])), sub(V(q[3]), V(q[0]))), m = N[i], out = f[0] * m[0] + f[1] * m[1] + f[2] * m[2] >= 0
      if (out) { b.t(q[0], q[1], q[2], 0); b.t(q[0], q[2], q[3], 0) } else { b.t(q[0], q[2], q[1], 0); b.t(q[0], q[3], q[2], 0) } } }
  const seam = (pts, w, paint) => { const P = [], N = [], one = (s, t) => { const p = F.on(s, t, .0018); P.push(p); N.push(norm(sub(F.on(s, t, 1), F.on(s, t, 0)))) }
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], c = pts[i + 1], m = max(2, ceil(max(abs(c[0] - a[0]) * 12, abs(c[1] - a[1]) * 9))); for (let k = 0; k < m; k++) one(a[0] + (c[0] - a[0]) * k / m, a[1] + (c[1] - a[1]) * k / m) } one(...pts.at(-1)); gap(P, N, w, paint) }
  return { patch, line, rail, gap, seam }
}
// rays from far away, for the number plate, which wants the proudest point of what it sits on
export function draper(b) {
  const tri = []; for (const L of [b.ix, b.gx]) for (let i = 0; i < L.length; i += 3) tri.push([0, 1, 2].map(k => [b.p[3 * L[i + k]], b.p[3 * L[i + k] + 1], b.p[3 * L[i + k] + 2]]))
  const hit = (s, u, v) => { let best = null; for (const [a, c, d] of tri) { const x0 = c[0] - a[0], y0 = c[1] - a[1], x1 = d[0] - a[0], y1 = d[1] - a[1], den = x0 * y1 - x1 * y0; if (abs(den) < 1e-9) continue; const px = u - a[0], py = v - a[1], s1 = (px * y1 - x1 * py) / den, s2 = (x0 * py - px * y0) / den; if (s1 < -1e-4 || s2 < -1e-4 || s1 + s2 > 1.0002) continue; const h = a[2] + (c[2] - a[2]) * s1 + (d[2] - a[2]) * s2; if (best === null || h * s > best * s) best = h } return best }
  return { hit }
}
// ---- a wheel: tyre with its sidewall, rim, spokes, disc and calliper
export function wheel(b, x, z, R, wd, front, style = 'alloy') {
  const lod = b.lod, side = sign(x), c = [x, R, z], part = front ? 2 : 1, n = [22, 12, 7][lod], o = { part, piv: c }, h = wd / 2, ri = R * (style === 'spoke' ? .84 : style === 'heavy' ? .58 : .665)
  if (lod === 2) { b.use('matte', 0x131313, o).revolve(c, side, [[-h, R], [h, R]], 6); b.use('metal', style === 'heavy' ? 0x3a3c3e : style === 'spoke' ? 0x222222 : 0x6e7276, o).revolve(c, side, [[h, R], [h, 0]], 6); return }
  b.use('matte', 0x141414, o).revolve(c, side, lod === 0 ? [[-h * .9, ri], [-h, ri + (R - ri) * .5], [-h * .9, R - .018], [-h * .6, R - .002], [-h * .22, R], [-h * .2, R - .008], [-h * .14, R - .008], [-h * .12, R], [h * .12, R], [h * .14, R - .008], [h * .2, R - .008], [h * .22, R], [h * .6, R - .002], [h * .9, R - .018], [h * 1.04, ri + (R - ri) * .55], [h * .94, ri + (R - ri) * .2], [h * 1.0, ri + .012], [h * .86, ri]] : [[-h, ri], [-h * .8, R - .008], [0, R], [h * .8, R - .008], [h, ri + (R - ri) * .5], [h * .86, ri]], n)
  const rim = style === 'spoke' ? 0x1b1b1c : style === 'heavy' ? 0x44484a : style === 'steel' ? 0xb4b8bb : 0xc9ccd0
  b.use('metal', rim, o).revolve(c, side, [[h * .86, ri], [h * .9, ri * .955], [h * .7, ri * .9], [h * .2, ri * .87]], n)
  if (style === 'spoke') { for (let i = 0; i < (lod ? 6 : 12); i++) { const a = i / (lod ? 6 : 12) * 2 * PI; b.tube([[x, R + sin(a) * ri * .9, z + cos(a) * ri * .9], [x + side * h * .7, R + sin(a) * .05, z + cos(a) * .05]], .016, 4, { cap: false }) } b.revolve(c, side, [[h, .07], [h * 1.3, .04], [h * 1.3, 0]], 8); return }
  b.use('matte', 0x0c0c0d, { ...o, ao: .5 }).revolve(c, side, [[-h * .25, ri * .88], [-h * .25, 0]], n)
  if (lod === 0) { b.use('metal', 0x77716c, o).revolve(c, side, [[-h * .05, ri * .76], [h * .02, ri * .74], [h * .02, ri * .3]], n); b.use('gloss', style === 'heavy' ? 0x222222 : 0x6b1d18, { part: front ? 3 : 0, piv: c }).blob([x + side * h * .1, R + ri * .28, z - ri * .55], [.05, .15, .08], .5, 8, 5) }
  b.use('metal', rim, o)
  if (style === 'alloy' || style === 'five' || style === 'multi' || style === 'aero') { const N = style === 'multi' ? 10 : style === 'aero' ? 7 : 5; for (let i = 0; i < N; i++) for (const d of lod || style !== 'alloy' ? [0] : [-.17, .17]) { const a = i / N * 2 * PI + d, a2 = i / N * 2 * PI + d * (style === 'alloy' ? 2.1 : 1) + (style === 'aero' ? .5 : 0), p = (r, ang, ax) => [x + side * ax, R + sin(ang) * r, z + cos(ang) * r]; b.tube([p(.045, a, h * .82), p(ri * .55, a, h * .86), p(ri * .93, a2, h * .7)], t => (style === 'multi' ? (lod ? .02 : .014) : style === 'five' ? .042 * (1 - .3 * sin(PI * t)) : style === 'aero' ? .05 : lod ? .032 : .019) * (1 - .25 * t), lod ? 3 : 5, { cap: false, flat: style === 'alloy' ? .55 : .42 }) }
    b.revolve(c, side, [[h * .7, .075], [h * .95, .06], [h * .95, .032]], lod ? 8 : 16); b.use('gloss', 0x222427, o).revolve(c, side, [[h * .95, .032], [h * 1.02, 0]], lod ? 8 : 16) }
  else { b.revolve(c, side, style === 'heavy' ? [[h * .25, ri * .87], [h * .35, ri * .6], [h * .85, ri * .42], [h * 1.05, ri * .3], [h * 1.05, 0]] : [[h * .5, ri * .87], [h * .92, ri * .72], [h * .7, ri * .5], [h * .95, ri * .28], [h * .98, 0]], n)
    b.use('matte', 0x151515, o); if (lod === 0) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.blob([x + side * h * (style === 'heavy' ? .9 : .82), R + sin(a) * ri * .5, z + cos(a) * ri * .5], [.02, .035, .035], 1, 6, 4) } }
}
export const plate = (b, D, dir, y, color) => { const wd = .155; if (b.lod === 2) return; const z = D.hit(dir, 0, y), zz = [D.hit(dir, wd, y), D.hit(dir, -wd, y), D.hit(dir, 0, y + .075), D.hit(dir, 0, y - .075), z].filter(v => v !== null), q = (dir > 0 ? max(...zz) : min(...zz)) + dir * .02; b.use('matte', 0x08090a); b.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [dir * u * (wd + .035), y + v * .097, q - dir * .006])); b.use('plate', color)
  // the shader reads the place inside the plate from piv
  const P = [[-wd, -.078], [wd, -.078], [wd, .078], [-wd, .078]].map(([u, v]) => [dir * u, v]), ids = P.map(([u, v]) => b.v([u, y + v, q], [0, 0, dir], { ...b.s, piv: [dir * u / wd / 2 + .5, v / .156 + .5, 0] })); b.t(ids[0], ids[1], ids[2]); b.t(ids[0], ids[2], ids[3]) }
function wheels(b, S, style) { const x = S.W / 2 - S.tw / 2 - .03; S.axles.forEach((z, i) => { for (const s of [1, -1]) wheel(b, s * (x - (S.dual && i === 0 ? .03 : 0)), z, S.R, S.tw * (S.dual && i === 0 ? 1.7 : 1), i === S.axles.length - 1, style) }) }
// ---- what shows through the glass
function cabin(b, S, F) {
  if (b.lod > 0) return; const w = S.W / 2, seatY = S.seatY ?? F.belt(0) - .52, dz = S.driver, x = S.dx ?? w * .43
  b.use('matte', 0x17181a, { ao: .28 }); b.quad([-w * .86, seatY - .1, S.pickup ? S.cab + .02 : F.zr], [-w * .86, seatY - .1, S.dash], [w * .86, seatY - .1, S.dash], [w * .86, seatY - .1, S.pickup ? S.cab + .02 : F.zr])
  b.use('matte', 0x222326, { ao: .55 }).blob([0, F.belt(S.dash) - .1, S.dash - .12], [w * 1.66, .2, .34], .35); b.use('gloss', 0x0b0d10).blob([.02, F.belt(S.dash) + .04, S.dash - .22], [.28, .15, .03], .3, 8, 5)
  const seat = (sx, z) => { const y = min(seatY, F.top(z - .37) - 1.0); b.use('matte', 0x2b2c30, { ao: .6 }).blob([sx, y, z + .02], [.48, .14, .46], .35, 8, 5); b.tube([[sx, y + .03, z - .18], [sx, y + .34, z - .29], [sx, y + .58, z - .35]], t => .082 * (1 - .25 * t * t), 10, { flat: 2.9 }); b.use('matte', 0x333438, { ao: .8 }).blob([sx, y + .76, z - .37], [.24, .17, .1], .6, 8, 6); for (const d of [-.05, .05]) b.use('metal', 0x8a8e92).tube([[sx + d, y + .62, z - .36], [sx + d, y + .7, z - .37]], .008, 4) }
  for (const z of S.seats) for (const sx of [w * .42, -w * .42]) seat(abs(z - dz) < .01 ? sign(sx) * x : sx, z)
  const c = [x, F.belt(dz) - .05, dz + .42]; b.use('gloss', 0x161618).ring(c, [1, 0, 0], norm([0, .92, .4]), .18, .017, 18, 6); b.tube([c, [x, c[1] - .1, c[2] + .22]], .03, 6); b.tube([[x - .17, c[1], c[2]], [x + .17, c[1], c[2]]], .02, 5)
  b.blob([0, F.top(S.screen[0]) - .1, S.screen[0] - .06], [.2, .06, .02], .4, 8, 5) // the mirror inside
}
// ---- lamps, grille, intakes, seams, seals, handles: one half, mirrored with the body
function dressing(b, S, F) {
  const lod = b.lod; if (lod === 2) { const [hx, t0, t1] = S.head, L = laid(b, F); b.use('head', 0x8f9aa2); L.patch([[F.sF(hx), t0], [1.04, t0 + .05], [1.04, t1], [F.sF(hx), t1 - .03]], .012); b.use('tail', 0x8a0c0e); const [tx, u0, u1] = S.tl; L.patch([[F.sR(tx), u0], [1.96, u0], [1.96, u1], [F.sR(tx), u1]], .012); b.use('matte', 0x08090a); if (S.grille) L.patch([[0, S.grille[1]], [F.sF(S.grille[0]), S.grille[1]], [F.sF(S.grille[0]), S.grille[2]], [0, S.grille[2]]], .01); return }
  const L = laid(b, F), { sF, sR, sZ, tY } = F, zero = 0
  // ---- the face
  const [hx, t0, t1] = S.head, hi = sF(hx), so = S.headWrap ?? 1.035, lamp = [[hi, t0], [so, t0 + .07], [so + .05, t1], [hi, t1 - .035]]
  b.use('gloss', 0x0a0c0e); L.patch(lamp, .004, 14, 4)
  const inl = (u, v) => { const lo = [lamp[0][0] + (lamp[1][0] - lamp[0][0]) * u, lamp[0][1] + (lamp[1][1] - lamp[0][1]) * u], h = [lamp[3][0] + (lamp[2][0] - lamp[3][0]) * u, lamp[3][1] + (lamp[2][1] - lamp[3][1]) * u]; return [lo[0] + (h[0] - lo[0]) * v, lo[1] + (h[1] - lo[1]) * v] }
  const H = (t1 - t0) * (F.belt(F.z1) - F.under(F.z1)), eye = (u, v, r, ring) => { const [s, t] = inl(u, v), p = F.on(s, t, .016), n = norm(sub(F.on(s, t, .1), p)), a = norm(cross(n, [0, 1, 0])), c = cross(a, n); b.use('metal', 0x2a2d30).ring(p, a, c, r * 1.25, .007, 14, 5); b.use('head', 0xcfd8de).blob(add(p, mul(n, -.004)), [r * 1.5, r * 1.5, r * .8], 1, 10, 6); if (ring) { b.use('head', 0xf4f8fa).ring(add(p, mul(n, .004)), a, c, r * 1.55, .0065, 20, 5) } }
  const chrome = (u0, u1, v0, v1) => { b.use('metal', 0x9aa2a8); L.patch([inl(u0, v0), inl(u1, v0), inl(u1, v1), inl(u0, v1)], .007, 6, 2) }, drl = (pts, r = .0085) => { b.use('head', 0xf4f8fa); L.line(pts.map(a => inl(...a)), lod ? r * 1.4 : r, .012) }
  const kind = S.lamp || 'blade'
  if (kind === 'ring') { chrome(.08, .52, .14, .86); if (lod === 0) eye(.3, .5, H * .3, true); drl([[.5, .8], [.97, .86]]) }
  else if (kind === 'stack') { // upright blocks with a C of light round them
    for (const [u0, u1] of [[.08, .36], [.42, .7]]) { chrome(u0, u1, .16, .46); chrome(u0, u1, .56, .84); if (lod === 0) { b.use('head', 0xe4ebef); L.patch([inl(u0 + .05, .24), inl(u1 - .05, .24), inl(u1 - .05, .4), inl(u0 + .05, .4)], .01, 3, 1); L.patch([inl(u0 + .05, .62), inl(u1 - .05, .62), inl(u1 - .05, .76), inl(u0 + .05, .76)], .01, 3, 1) } }
    drl([[.02, .9], [.5, .93], [.96, .9]], .012); drl([[.96, .9], [.97, .12], [.5, .07]], .012) }
  else if (kind === 'ell') { chrome(.06, .74, .24, .72); if (lod === 0) { b.use('head', 0xdbe4ea); for (const u of [.18, .34, .5]) L.patch([inl(u, .36), inl(u + .09, .36), inl(u + .09, .62), inl(u, .62)], .012, 2, 1) } drl([[.03, .84], [.7, .86], [.98, .86]]); drl([[.98, .86], [.93, .1], [.6, .06]]) }
  else { chrome(.05, .7, .2, .62); if (lod === 0) { for (const u of [.24, .5]) eye(u, .42, H * .22); b.use('metal', 0x50565b); for (const u of [.38, .64]) L.line([inl(u, .08), inl(u + .06, .9)], .004, .012, 4) } drl([[.03, .74], [.45, .82], [.97, .86]]) }
  b.use('amber', 0xc4741a); L.patch([inl(.78, .18), inl(.94, .22), inl(.93, kind === 'blade' ? .58 : .34), inl(.76, kind === 'blade' ? .55 : .32)], .009, 4, 2)
  if (lod === 0) { b.use('glass', 0xffffff); L.patch(lamp, .018, 14, 5, .014); b.use('gloss', 0x101214); L.line(lamp, .006, .006, 5, true) }
  if (S.grille) { const [gx, g0, g1, gn = 4] = S.grille, a = sF(gx * .78), c = sF(gx)
    b.use('matte', 0x08090a, { ao: .55 }); L.patch([[0, g0], [a, g0], [c, g1], [0, g1]], .004, 12, 5)
    if (lod === 0) { b.use('metal', 0x595e63); for (let i = 1; i < gn; i++) { const t = i / gn; L.line([[0, g0 + (g1 - g0) * t], [a + (c - a) * t - .02, g0 + (g1 - g0) * t]], .0065, .01, 4) }
      b.use('gloss', 0x15171a); for (let k = 1; k < 5; k++) L.line([[a * k / 5, g0 + .01], [c * k / 5, g1 - .01]], .0035, .008, 4) }
    b.use(S.chromeGrille ? 'metal' : 'gloss', S.chromeGrille ? 0xcdd0d3 : 0x1a1c1f); L.line([[0, g0], [a, g0], [c, g1], [0, g1]], lod ? .012 : .011, .01, 6) }
  else { b.use('head', 0xcfdbe4); L.line([[0, t1 - .045], [hi, t1 - .045]], .008, .008); b.use('gloss', 0x0b0c0d); L.patch([[0, .5], [sF(.3), .5], [sF(.34), .56], [0, .56]], .004, 6, 2) }
  const [ix, i0, i1] = S.intake
  b.use('matte', 0x08090a, { ao: .5 }); L.patch([[0, i0], [sF(ix * .84), i0], [sF(ix), i1], [0, i1]], .004, 12, 4)
  if (lod === 0) { b.use('matte', 0x202225); for (const t of [.34, .67]) L.line([[0, i0 + (i1 - i0) * t], [sF(ix * .9), i0 + (i1 - i0) * t]], .006, .01, 4)
    b.use('gloss', 0x141518); L.line([[0, i0], [sF(ix * .84), i0], [sF(ix), i1], [0, i1]], .009, .006) }
  const pocket = [[sF(.74), i0 + .015], [.97, i0 + .04], [1.01, S.pocket ?? .34], [sF(.68), (S.pocket ?? .34) - .06]]
  b.use('matte', 0x0a0b0c, { ao: .7 }); L.patch(pocket, .004, 6, 3)
  if (lod === 0) { b.use('head', 0x9aa6ae); L.line([[sF(.76), i0 + .09], [.9, i0 + .12]], .008, .012); b.use('gloss', 0x18191c); L.line(pocket, .008, .006, 5, true) }
  b.use('matte', 0x121315); L.line([[0, .035], [sF(.6), .035], [1, .05]], .018, 0, 5)
  // where the bumper's skin ends and the wing begins
  const seam = S.clad ? .3 : 0
  const skin = S.face || PAINT, up = S.upper || PAINT; if (lod === 0) L.seam([[sZ(S.axles.at(-1) + F.ra * .98), t0 - .1], [1, t0 - .025], [hi, t0 - .045], [sF(hx * .8), S.grille ? min(t0 - .045, S.grille[2] + .03) : t0 - .045], [0, S.grille ? min(t0 - .045, S.grille[2] + .03) : t0 - .045]], .0036, skin)
  // ---- the tail
  const [tx, u0, u1] = S.tl, ti = sR(tx), to = S.tlWrap ?? 1.965, tm = (u0 + u1) / 2, back = [[ti, u0 + .03], [to, u0], [to - .03, u1], [ti, u1 - .02]]
  b.use('tail', 0x5c0609); L.patch(back, .004, 12, 4)
  if (S.tailStack) { const at = (u, v) => { const lo = [back[0][0] + (back[1][0] - back[0][0]) * u, back[0][1] + (back[1][1] - back[0][1]) * u], h = [back[3][0] + (back[2][0] - back[3][0]) * u, back[3][1] + (back[2][1] - back[3][1]) * u]; return [lo[0] + (h[0] - lo[0]) * v, lo[1] + (h[1] - lo[1]) * v] }, box = (m, c, v0, v1, u0 = .14, u1 = .86) => { b.use(m, c); L.patch([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], .009, 5, 3, .006) }
    box('tail', 0xc21217, .66, .93); box('gloss', 0xc4cbd1, .47, .6); box('tail', 0xc21217, .24, .41); box('amber', 0x8a3a06, .07, .18)
    if (lod === 0) { b.use('gloss', 0x0d0e10); for (const v of [.205, .44, .63]) L.line([at(.08, v), at(.92, v)], .006, .011, 4); b.use('tail', 0xe8333a); for (const v of [.74, .85, .33]) L.line([at(.2, v), at(.8, v)], .0035, .016, 4) } }
  else {
  b.use('tail', 0xd4161a); const at_ = k => to + (ti - to) * k; L.line([[ti + (3 - ti) * .02, u1 - .06], [at_(.3), u1 - .045], [to + .02, u1 - .05]], lod ? .014 : .01, .01); if (lod === 0) { L.line([[at_(.3), u1 - .045], [at_(.12), tm], [at_(.18), u0 + .06], [ti - .02, u0 + .07]], .008, .01) }
  b.use('gloss', 0xb8bec4); L.patch([[ti - .01, u0 + .07], [lerp([ti, 0, 0], [2.1, 0, 0], .45)[0], u0 + .065], [lerp([ti, 0, 0], [2.1, 0, 0], .45)[0], tm - .01], [ti - .01, tm - .005]], .006, 3, 2)
  b.use('amber', 0x8a3a06); L.patch([[lerp([ti, 0, 0], [2.1, 0, 0], .55)[0], u0 + .065], [2.13, u0 + .06], [2.13, tm - .015], [lerp([ti, 0, 0], [2.1, 0, 0], .55)[0], tm - .01]], .007, 3, 2)
  }
  if (lod === 0) { b.use('glass', 0xffffff); L.patch(back, .016, 12, 4, .012); b.use('gloss', 0x0d0e10); L.line(back, .006, .005, 5, true) }
  if (S.tail3) { const f = F.end(false), p = (s, v) => { const e = 2e-3, n = norm(cross(sub(f(min(3, s + e), v), f(max(2, s - e), v)), sub(f(s, v + e), f(s, max(0, v - e))))); return add(f(s, v), mul(n, .013)) }; b.use('tail', 0x8a0b0e); const H = S.tail3 * .62, edge = v => [2.04 + .02 * v / H, 2.22 - .08 * v / H], us = { id: 'up', ...b.s }; sheet(b, steps(0, 1, 6), steps(0, 1, 5), (u, k) => { const e = edge(k * H); return p(e[0] + (e[1] - e[0]) * u, k * H) }, () => us); if (lod === 0) { b.use('tail', 0xd4161a).tube(steps(0, H * .94, 8).map(v => add(p((edge(v)[0] + edge(v)[1]) / 2, v), [0, .003, -.003])), .007, 5, { cap: false }); b.use('gloss', 0x0d0e10).tube([...steps(0, H, 8).map(v => p(edge(v)[0], v)), ...steps(H, 0, 8).map(v => p(edge(v)[1], v))], .006, 4, { cap: false }) } }
  b.use('matte', 0x17181a); L.patch([[sR(.86), .02], [3, .02], [3, .27], [sR(.9), .3]], .004, 12, 3)
  if (lod === 0) { L.seam([[sZ(S.axles[0] - F.ra * .98), S.seamR ?? .6], [2, S.seamR ?? .6], [2.4, S.seamR ?? .6], [3, S.seamR ?? .6]], .0036, skin); L.seam([[sR(tx - .04), (S.seamR ?? .6) + .01], [sR(tx - .01), 1]], .0036, skin)
    // the doors: each shut line from the sill to the waist, leaning a little, and the line under them
    const ds = S.doors, yb = z => F.under(z) + .15
    for (const [i, z] of ds.entries()) L.seam(steps(0, 1, 5).map(k => { const y = yb(z) + (F.belt(z) - .012 - yb(z)) * k, zz = z + (y - .6) * (i ? .04 : -.12); return [sZ(zz), tY(zz, y)] }), .0046)
    if (ds.length > 1) L.seam(steps(ds.at(-1), ds[0], 8).map(z => [sZ(z), tY(z, yb(z))]), .004) }
  if (lod === 0) {
    if (S.exhaust !== 0) { const s = sR(.56), p = F.on(s, .15, .012); b.use('metal', 0xc2c6ca).ring(p, [1, 0, 0], [0, .8, 0], .045, .012, 16, 6); b.use('dark', 0x020202).blob(add(p, [0, 0, .004]), [.08, .06, .02], 1, 10, 5) }
    b.use('tail', 0x6a0a0c); L.line([[sR(.72), .36], [sR(.9), .37]], .012, .004)
    b.use('metal', 0xc9ced2); L.line([[sR(.24), (S.plateR ?? .74) + .14], [3, (S.plateR ?? .74) + .14]], .011, .01)
  }
  // ---- rubber and bright work round the glass
  const [gz0, gz1] = S.glass, mid = z => F.section(z)(.52)[2] ?? 0, from = a => { let z = a; while (z < gz1 - .1 && mid(z) < .45) z += .03; return z }, to_ = a => { let z = a; while (z > gz0 + .1 && mid(z) < .45) z -= .03; return z }, za = from(gz0), zb = to_(gz1)
  b.use(S.bright ? 'metal' : 'gloss', S.bright ? 0xc4c7ca : 0x08090a); L.rail(.07, za, to_(S.cowl ?? gz1), .0065, .003)
  b.use('gloss', 0x08090a); L.rail(.52, za, zb, .013, .003); if (lod === 0) L.rail(.72, S.screen[0] + .02, S.screen[1] - .02, .011, .002, 10)
  if (lod === 0) { for (const z of [gz0 + .005, gz1 - .005]) if (mid(z) > .4) b.tube(steps(.07, .52, 8).map(q => F.over(z, q, .003)), .011, 5, { cap: false })
    if (S.back[0] < 9) { L.rail(.72, S.back[0] + .02, S.back[1] - .02, .011, .002, 8); for (const z of S.back) b.tube(steps(.72, 1, 7).map(q => F.over(z, q, .003)), .012, 5, { cap: false }) }
    b.tube(steps(.72, 1, 7).map(q => F.over(S.screen[0], q, .004)), .012, 5, { cap: false }) }
  // the black plastic the wipers rest in, and the shut lines of the hood and the lid
  b.use('matte', 0x08090a).tube(steps(.6, 1, 10).map(q => F.over(S.screen[1] + .02, q, .004)), .022, 5, { cap: false, flat: .35 })
  const gapOver = (pts, off) => L.gap(pts.map(a => F.over(...a, off)), pts.map(a => norm(sub(F.over(...a, off + .5), F.over(...a, off)))), .004, up)
  if (lod === 0) { const q = S.hoodQ ?? .15; gapOver(steps(S.screen[1] + .02, F.zf, 26).map(z => [z, q]), .002); const f = F.end(true), at = (s, v, o) => { const e = 2e-3, n = norm(cross(sub(f(min(1, s + e), v), f(max(0, s - e), v)), sub(f(s, v + e), f(s, v - e)))); const m = n[1] < 0 ? mul(n, -1) : n; return [add(f(s, v), mul(m, o)), m] }, Q = steps(1 - q, .002, 24).map(s => at(s, .06, .0022)); L.gap(Q.map(a => a[0]), Q.map(a => a[1]), .004, skin) }
  if (S.lid && lod === 0) { const q = .17; gapOver(steps(S.back[0] - .06, F.zr, 14).map(z => [z, q]), .0018); const f = F.end(false), Q = steps(2 + q, 2.998, 20).map(s => add(f(s, .05), [0, .002, -.001])); L.gap(Q, Q.map(() => [0, .93, -.37]), .004, up) }
  // third brake lamp, at the top of the rear glass
  if (S.back[0] < 9) { b.use('tail', 0x8a0c0e).tube([0, 1].map(k => F.over(S.back[1] - .015, 1 - k * .08, .008)), .013, 5) }
  // door handles in their cups
  for (const hz of lod ? [] : S.handles) { const y = F.belt(hz) - S.sh - .055, t = z => tY(z, y), dt = .021 / (F.belt(hz) - F.under(hz))
    b.use('matte', 0x0a0a0b); L.patch([[sZ(hz + .11), t(hz) - dt], [sZ(hz - .1), t(hz) - dt], [sZ(hz - .1), t(hz) + dt], [sZ(hz + .11), t(hz) + dt]], .002, 4, 2)
    b.use(S.bright ? 'metal' : 'paint', S.bright ? 0xc4c7ca : 0).tube([.085, .05, -.05, -.08].map((d, i) => F.on(sZ(hz + d), t(hz + d) + dt * .35, i === 0 || i === 3 ? .006 : .024)), .012, lod ? 4 : 7) }
  // the arches: a lip of paint or a broad black moulding, the turn inwards, and the dark well behind the wheel
  for (const a of S.axles) { const r0 = F.ra - .002, wide = S.clad ? S.clad : .032, X = (z, y) => F.on(sZ(z), tY(z, y))[0], lift = S.clad ? .016 : .007
    const at = (th, k, off) => { const r = r0 + wide * k, z = a - cos(th) * r, y = max(F.under(z) + .01, S.R + sin(th) * r); return [X(z, y) + off, y, z] }
    const th = steps(-.16, PI + .16, lod ? 10 : 22)
    b.use(S.clad ? 'matte' : 'paint', S.clad ? 0x1b1c1e : 0); const ms = { id: 'arch' + a, ...b.s }; sheet(b, th, steps(0, 1, 3), (u, k) => at(u, k, [.006, lift, lift * .8, -.002][Math.round(k * 3)]), () => ms)
    if (lod === 0) { b.use('matte', 0x101112, { ao: .6 }); const inn = { id: 'in' + a, ...b.s }; sheet(b, th, [0, 1], (u, k) => at(u, 0, .006 - .07 * k), () => inn) }
    b.use('matte', 0x08090a, { ao: .3 }); const well = { id: 'w' + a, ...b.s }, xo = F.hw(a) - .07, xi = F.hw(a) - .46, R2 = F.ra + .012
    sheet(b, steps(0, PI, lod ? 6 : 14), [0, 1], (u, k) => [xo + (xi - xo) * k, max(.16, S.R + sin(u) * R2), a - cos(u) * R2], () => well); sheet(b, steps(0, PI, lod ? 6 : 14), [0, 1], (u, k) => [xi, max(.16, S.R + sin(u) * R2 * k), a - cos(u) * R2 * k], () => well) }
  // under the floor
  b.use('matte', 0x0a0a0b, { ao: .3 }).quad([0, F.under(F.zr) + .03, F.z0 + .25], [S.W / 2 - .47, F.under(F.zr) + .03, F.z0 + .25], [S.W / 2 - .47, F.under(F.zf) + .03, F.z1 - .25], [0, F.under(F.zf) + .03, F.z1 - .25])
  // the mirror on its stalk
  { const z = S.mirror ?? S.screen[1] - .14, bl = F.belt(z), xe = F.U(z, 0)[0], x = xe + .15
    b.use('matte', 0x0b0c0d).tube([[xe - .04, bl + .005, z + .05], [xe + .03, bl + .045, z + .01], [x - .08, bl + .085, z - .005]], t => .026 - .006 * t, 6)
    b.use('paint', 0).blob([x, bl + .125, z - .005], [.2, .11, .11], .55, lod ? 8 : 18, lod ? 5 : 12); b.use('gloss', 0x101113).blob([x - .004, bl + .078, z - .005], [.19, .045, .1], .5, lod ? 8 : 14, lod ? 4 : 8)
    b.use('metal', 0x8d99a3).quad([x - .082, bl + .083, z - .062], [x - .082, bl + .168, z - .062], [x + .078, bl + .16, z - .062], [x + .078, bl + .088, z - .062])
    if (lod === 0) { b.use('amber', 0xc8641a).tube([[x - .03, bl + .13, z + .052], [x + .06, bl + .126, z + .04], [x + .095, bl + .124, z + .005]], .007, 5) } }
  if (S.rails) for (const d of [0]) { const za_ = S.back[1] < 9 ? S.back[1] + .06 : gz0 + .5, zb_ = S.screen[0] - .08; b.use(S.rails === 'black' ? 'gloss' : 'metal', S.rails === 'black' ? 0x141517 : 0xb9bdc1).tube(steps(0, 1, 12).map(k => F.over(za_ + (zb_ - za_) * k, .66, k === 0 || k === 1 ? .004 : .05)), .017, lod ? 4 : 7); b.use('matte', 0x101112); for (const k of [.16, .5, .84]) { const z = za_ + (zb_ - za_) * k; b.tube([F.over(z, .66, .002), F.over(z, .66, .048)], .018, 5, { cap: false }) } }
}
// the bed of a pickup: rail caps, inner walls, the floor, and the back of the cab
function bed(b, S, F) {
  const floor_ = .95, xi = F.hw(-2) - .13, zi = F.z0 + .14, zc = S.cab, rail = z => F.belt(z), V = [0, 1], mk = (m, c, ao = 1) => { b.use(m, c, { ao }); const s = { id: ++styles, ...b.s }; return () => s }
  const E = s => F.P(s, 1), I = s => s < 2.5 ? [xi, rail(F.z0), F.zr + (zi - F.zr) * (s - 2) * 2] : [xi * (3 - s) * 2, rail(F.z0), zi]
  sheet(b, steps(2, 3, b.lod ? 4 : 12), V, (s, v) => { const a = E(s), c = I(s); return [a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v + .004 * (1 - v), a[2] + (c[2] - a[2]) * v] }, mk('matte', 0x141517))
  sheet(b, [-zc, -F.zr], V, (u, v) => { const a = F.P(F.sZ(-u), 1); return [a[0] + (xi - a[0]) * v, a[1] + .004, -u] }, mk('matte', 0x141517))
  sheet(b, steps(zi, zc, 4), [1, 0], (z, v) => [xi, rail(z) + (floor_ - rail(z)) * v, z], mk('matte', 0x1c1d1f, .7))
  sheet(b, steps(0, xi, 2), [1, 0], (x, v) => [x, rail(F.z0) + (floor_ - rail(F.z0)) * v, zi], mk('matte', 0x1c1d1f, .7))
  sheet(b, steps(0, xi, 2), [zc, zi], (x, z) => [x, floor_, z], mk('matte', 0x202123, .6))
  if (b.lod === 0) for (let x = .08; x < xi - .05; x += .17) b.use('matte', 0x17181a, { ao: .7 }).tube([[x, floor_ + .004, zi + .05], [x, floor_ + .004, zc - .05]], .018, 5)
  const C = F.section(zc)
  const wy0 = F.belt(zc) + .07, wy1 = F.belt(zc) + C(1)[1] - .13, wx = .66, paint_ = mk('paint', 0), glass_ = () => DARKGLASS
  // the wall round the window: q runs across, v from the roof down; the opening is left out of it and glazed
  const Y = (q, y) => { const a = C(q); return [a[0], y, zc] }, roofY = q => F.belt(zc) + C(q)[1], qw = steps(0, 1, 40).find(q => C(q)[0] < wx) ?? .5
  sheet(b, steps(0, qw, b.lod ? 3 : 8), [1, 0], (q, v) => Y(q, floor_ + (roofY(q) - floor_) * (1 - v)), paint_)
  sheet(b, steps(qw, 1, b.lod ? 3 : 8), [1, 0], (q, v) => Y(q, wy1 + (roofY(q) - wy1) * (1 - v)), paint_)
  sheet(b, steps(qw, 1, b.lod ? 3 : 8), [1, 0], (q, v) => Y(q, floor_ + (wy0 - floor_) * (1 - v)), paint_)
  const xw = C(qw)[0]
  sheet(b, steps(0, xw, 3), [1, 0], (x, v) => [x, wy0 + (wy1 - wy0) * (1 - v), zc + .004], glass_)
  if (b.lod === 0) { b.use('gloss', 0x08090a).tube([[0, wy0, zc - .006], [xw - .03, wy0, zc - .006], [xw, wy0 + .03, zc - .006], [xw, wy1 - .03, zc - .006], [xw - .03, wy1, zc - .006], [0, wy1, zc - .006]], .016, 5, { cap: false }); b.tube([[.24, wy0, zc - .004], [.24, wy1, zc - .004]], .008, 4) }
  b.use('tail', 0x8a0c0e).tube([[0, 1.9, zc - .012], [.13, 1.89, zc - .012]], .016, 5)
}
// ---- the types. Numbers are the middle of what such cars measure; lamps and openings are [how far out (share of half width), from t, to t], t from sill (0) to waist (1)
const stretch = (S, k) => ({ ...S, axles: S.axles.map(z => z * k), top: S.top.map(([z, y]) => [z * k, y]), belt: S.belt.map(([z, y]) => [z * k, y]), glass: S.glass.map(z => z * k), pillars: S.pillars.map(([z, h]) => [z * k, h]), screen: S.screen.map(z => z * k), back: S.back.map(z => z * k), privacy: S.privacy * k, handles: S.handles.map(z => z * k), doors: S.doors.map(z => z * k), seats: S.seats.map(z => z * k), driver: S.driver * k, dash: S.dash * k, hood: S.hood?.map(z => z * k), boot: S.boot?.map(z => z * k), mirror: S.mirror && S.mirror * k })
// side profiles of the two faces: [t, how far back from the foremost (rearmost) point]
const NOSE = [[0, -.075], [.12, -.018], [.26, 0], [.56, -.002], [.72, -.014], [.86, -.032], [1, -.08]]
const TAIL = [[0, .11], [.14, .03], [.34, 0], [.52, .004], [.6, .012], [.66, .045], [1, .085]]
const UPRIGHT = [[0, -.07], [.12, -.018], [.28, 0], [.6, -.002], [.78, -.016], [.9, -.036], [1, -.085]]
const HATCHT = [[0, .09], [.14, .02], [.36, 0], [.52, .006], [.58, .04], [1, .055]]
const sedan = { W: 1.8, R: .325, tw: .215, clear: .15, axles: [-1.33, 1.37], top: [[-2.28, .99], [-2.22, 1.075], [-2.08, 1.095], [-1.68, 1.12], [-1.4, 1.19], [-.9, 1.39], [-.38, 1.455], [.12, 1.44], [.46, 1.375], [1.2, .99], [1.62, .935], [2.06, .87], [2.22, .83], [2.3, .775]], belt: [[-2.28, .97], [-1.6, 1.035], [0, .955], [1.2, .93], [1.7, .875], [2.06, .83], [2.3, .745]], glass: [-1.34, 1.1], privacy: -.42, pillars: [[-.22, .05], [-1.0, .045]], screen: [.46, 1.17], back: [-1.42, -.9], handles: [-.06, -.9], doors: [1.1, -.22, -1.1], seats: [.02, -.82], driver: .02, dash: 1.02, roof: .73, hood: [1.22, 2.24], boot: [-2.22, -1.55], lid: true, wheels: 'alloy',
  Lf: .52, Lr: .52, nf: 4.6, nr: 4, sh: .11, nose: NOSE, tail: TAIL, head: [.5, .68, .92], grille: [.43, .42, .68, 4], intake: [.62, .08, .3], tl: [.4, .71, .92] }
const xover = { W: 1.86, R: .36, tw: .235, clear: .2, axles: [-1.3, 1.38], clad: .075, rails: 'silver', top: [[-2.24, 1.12], [-2.2, 1.24], [-2.0, 1.56], [-1.65, 1.655], [-.8, 1.69], [.05, 1.675], [.45, 1.6], [1.18, 1.14], [1.62, 1.08], [2.04, 1.02], [2.18, .99], [2.27, .935]], belt: [[-2.24, 1.08], [-1.8, 1.18], [0, 1.08], [1.2, 1.045], [1.8, .99], [2.27, .895]], glass: [-1.72, 1.08], privacy: -.4, pillars: [[-.2, .055], [-1.22, .06]], screen: [.46, 1.17], back: [-2.17, -1.76], handles: [-.06, -.96], doors: [1.1, -.2, -1.16], seats: [.04, -.84], driver: .04, dash: 1.0, roof: .75, hood: [1.2, 2.24], wheels: 'five', hollow: .8, flare: .026,
  Lf: .48, Lr: .42, nf: 4.2, nr: 4.2, lamp: 'ell', sh: .125, nose: UPRIGHT, tail: HATCHT, head: [.54, .73, .93], grille: [.5, .44, .72, 5], intake: [.58, .09, .36], pocket: .42, tl: [.72, .68, .995], tail3: .34, pf: 3.4, pr: 7, plateR: .68, seamR: .5 }
const pickup = { W: 2.03, R: .415, tw: .285, clear: .3, axles: [-1.84, 1.84], clad: .085, top: [[-2.9, 1.42], [-1.22, 1.42], [-1.17, 1.6], [-1.12, 1.9], [-.95, 1.955], [0, 1.965], [.55, 1.93], [.82, 1.86], [1.42, 1.42], [1.7, 1.37], [2.5, 1.37], [2.82, 1.33], [2.93, 1.27]], under: [[-2.9, .52], [-2.5, .43], [-2.0, .36], [1.9, .36], [2.55, .42], [2.93, .5]], belt: [[-2.9, 1.41], [-1.22, 1.42], [0, 1.38], [1.4, 1.34], [2.3, 1.29], [2.93, 1.22]], glass: [-.98, 1.28], privacy: -.06, pillars: [[0, .05]], screen: [.82, 1.4], back: [9, 9], cab: -1.12, handles: [.2, -.7], doors: [1.34, .0, -1.04], seats: [.36, -.62], driver: .36, dash: 1.26, roof: .84, hood: [1.45, 2.85], mirror: 1.18, seatY: .98, gap: .075, drop: .1, pickup: true, wheels: 'alloy', rails: 'black', flare: .04, hollow: .4, bright: true, chromeGrille: true, tf: .04, tr: .012,
  Lf: .38, Lr: .22, nf: 6.5, nr: 8, sh: .17, nose: [[0, -.08], [.16, -.01], [.3, 0], [.82, -.006], [1, -.045]], tail: [[0, .06], [.2, .01], [.3, 0], [.34, .03], [1, .02]], head: [.68, .63, .93], headWrap: .99, tlWrap: 1.985, grille: [.65, .38, .9, 5], intake: [.6, .09, .3], pocket: .34, tailStack: true, lamp: 'stack', tl: [.955, .52, .95], plateR: .52, seamR: .3, exhaust: 0, pf: 4 }
export const CARS = {
  compact: stretch(sedan, .985), sedan: { ...stretch(sedan, 1.06), W: 1.85, R: .335, bright: true, head: [.48, .69, .92], grille: [.5, .4, .7, 5], intake: [.66, .07, .28], wheels: 'multi' },
  crossover: xover,
  suv: { ...stretch(xover, 1.11), W: 2.0, R: .39, tw: .26, clear: .24, clad: .055, rails: 'black', top: [[-2.5, 1.36], [-2.46, 1.54], [-2.36, 1.84], [-2.1, 1.905], [-.8, 1.93], [.1, 1.9], [.52, 1.82], [1.22, 1.33], [1.7, 1.26], [2.3, 1.21], [2.44, 1.175], [2.52, 1.12]], belt: [[-2.5, 1.22], [-1.8, 1.28], [0, 1.22], [1.25, 1.22], [2.0, 1.16], [2.52, 1.08]], glass: [-2.14, 1.12], screen: [.52, 1.22], back: [-2.44, -2.14], roof: .8, tf: .07, tr: .03, nf: 5, nr: 5.5, Lf: .45, Lr: .36, lamp: 'stack', head: [.64, .7, .93], headWrap: 1.01, grille: [.6, .44, .88, 5], chromeGrille: true, wheels: 'alloy' },
  pickup,
  minivan: { W: 1.99, R: .35, tw: .235, clear: .17, axles: [-1.5, 1.6], top: [[-2.56, 1.2], [-2.54, 1.36], [-2.38, 1.68], [-2.05, 1.76], [-.5, 1.785], [.4, 1.73], [.82, 1.62], [1.72, 1.1], [2.1, 1.0], [2.4, .89], [2.55, .775]], belt: [[-2.56, 1.08], [-2.1, 1.13], [0, 1.05], [1.75, 1.02], [2.1, .935], [2.55, .73]], glass: [-2.14, 1.6], privacy: .2, pillars: [[.24, .055], [-1.06, .06], [1.1, .025]], screen: [.82, 1.72], back: [-2.5, -2.16], handles: [.38, .08], doors: [1.46, .24, -1.06], seats: [.6, -.45, -1.48], driver: .6, dash: 1.5, roof: .79, hood: [1.8, 2.45], mirror: 1.42, wheels: 'multi', hollow: .7,
    Lf: .46, Lr: .38, nf: 4.3, nr: 4.6, lamp: 'ell', sh: .12, nose: NOSE, tail: HATCHT, head: [.52, .73, .92], grille: [.45, .44, .68, 4], intake: [.64, .08, .33], tl: [.74, .66, .97], tail3: .42, pr: 7, plateR: .66, seamR: .5 },
  hatch: { W: 1.79, R: .315, tw: .205, clear: .16, axles: [-1.26, 1.32], top: [[-2.05, 1.02], [-2.02, 1.12], [-1.88, 1.32], [-1.62, 1.445], [-.9, 1.505], [-.1, 1.5], [.3, 1.44], [1.08, 1.0], [1.52, .925], [1.9, .855], [2.03, .8], [2.11, .73]], belt: [[-2.05, .98], [-1.5, 1.05], [0, .965], [1.08, .93], [1.6, .855], [2.11, .69]], glass: [-1.52, .97], privacy: -.45, pillars: [[-.33, .05], [-1.12, .045]], screen: [.3, 1.06], back: [-1.97, -1.6], handles: [-.2, -1.02], doors: [1.0, -.33, -1.12], seats: [-.04, -.91], driver: -.04, dash: .9, roof: .74, hood: [1.1, 2.0], wheels: 'five',
    Lf: .46, Lr: .38, nf: 3.8, lamp: 'ring', nr: 4, sh: .11, nose: NOSE, tail: HATCHT, head: [.52, .71, .91], grille: [.4, .42, .66, 3], intake: [.66, .08, .32], tl: [.72, .66, .97], tail3: .36, pr: 6, plateR: .64, seamR: .5 },
  ev: { W: 1.89, R: .365, tw: .245, clear: .16, axles: [-1.45, 1.45], clad: .05, top: [[-2.28, 1.09], [-2.24, 1.18], [-2.0, 1.36], [-1.4, 1.52], [-.55, 1.615], [.15, 1.6], [.6, 1.51], [1.45, 1.04], [1.85, .93], [2.2, .8], [2.34, .67]], belt: [[-2.28, 1.05], [-1.6, 1.16], [0, 1.03], [1.45, .98], [1.9, .89], [2.34, .645]], glass: [-1.6, 1.34], privacy: -.4, pillars: [[-.14, .05], [-1.14, .055]], screen: [.6, 1.43], back: [-1.95, -1.3], grille: null, exhaust: 0, handles: [.02, -.9], doors: [1.3, -.14, -1.12], seats: [.1, -.76], driver: .1, dash: 1.26, roof: .73, hood: [1.5, 2.3], tf: .11, wheels: 'aero',
    Lf: .5, Lr: .42, nf: 3.5, lamp: 'ring', nr: 4, sh: .13, nose: [[0, -.08], [.14, -.015], [.3, 0], [.5, -.008], [.7, -.045], [1, -.15]], tail: HATCHT, head: [.54, .74, .91], intake: [.56, .08, .28], tl: [.38, .76, .92], pr: 5, plateR: .6, seamR: .52, lid: false },
}
const WHITE = 0xe8e8e4
export function car(name, lod) {
  const S = CARS[name], b = new B(lod), keep = z => z > S.top[0][0] && z < S.top.at(-1)[0]
  S.cuts = [...S.glass, ...S.screen, ...S.back, S.privacy, S.cab ?? 99, ...S.pillars.flatMap(([z, h]) => [z - h, z + h])].filter(keep)
  const F = shape(S), w = S.W / 2
  const m0 = b.mark()
  body(b, S, F); dressing(b, S, F); if (S.pickup && lod < 2) bed(b, S, F)
  b.mirror(m0)
  if (lod < 2) { const D = draper(b), y = t => F.P(0, t)[1]
    plate(b, D, 1, y(S.plateF ?? .34), WHITE); plate(b, D, -1, F.P(3, S.plateR ?? .74)[1], WHITE) }
  wheels(b, S, S.wheels); cabin(b, S, F)
  if (lod === 0) {
    // wipers at rest, one pivot on the driver's side and one in the middle
    const z = S.screen[1], W1 = (q, d) => F.over(z - d, q, .0075)
    for (const [q0, q1, d0, d1, far] of [[.78, .985, .045, .13, 1], [.985, .8, .05, .15, -1]]) { const x0 = W1(q0, d0)[0], x1 = far * W1(q1, d1)[0], pts = steps(0, 1, 6).map(k => { const p = W1(q0 + (q1 - q0) * k, d0 + (d1 - d0) * k); p[0] = x0 + (x1 - x0) * k; return p }); b.use('matte', 0x0a0a0b).tube(pts, .007, 6, { flat: .6 }); const foot = F.over(z + .03, q0, .012); b.use('gloss', 0x18191b).tube([foot, add(pts[2], [0, .012, 0]), add(pts[4], [0, .006, 0])], .0048, 5) }
    // the fin of the aerial
    if (S.back[0] < 9) { const zf = S.back[1] + .16, y = F.U(zf, 1)[1]; b.use('gloss', 0x141517).tube([[0, y - .012, zf + .14], [0, y + .018, zf + .04], [0, y + .052, zf - .045], [0, y - .012, zf - .03]], t => .019 * sin(PI * (.15 + t * .75)), 6) }
    if (S.tail3) { const zt = S.back[0] + .02; const y = F.U(zt, 1)[1]; b.use('matte', 0x0a0a0b).tube([[-.02, y + .02, zt - .008], [w * .36, y + .05, zt + .004]], .01, 4); b.blob([-.03, y + .012, zt - .008], [.07, .04, .04], .5, 8, 5) }
  }
  if (S.pickup && lod < 2) for (const s of [1, -1]) b.use('matte', 0x17181a).tube([[s * (w + .05), .44, -1.15], [s * (w + .05), .44, 1.15]], .06, 8)
  b.info = { seat: [w * .43, min(S.seatY ?? F.belt(0) - .52, F.top(S.driver - .37) - 1.0) + .72, S.driver - .24], hw: w, hl: (F.z1 - F.z0) / 2, mid: (F.z1 + F.z0) / 2, axles: S.axles, doors: [0, 1, 2, 3].map(i => S.doors[i] ?? 99), lines: [99, 99, 99, w * .74], boot: [99, 99, F.belt(0)] }
  return b
}
