// Halls people remember, dressed from photographs. The mass and roof come from the survey as for every other building (buildings() leaves their windows out);
// here each wall gets its own windows, arches, columns and trim. `face` works in wall coordinates: u along the wall, d outward, z height.
import * as T from 'three'
import { Kit, V } from './landmarks.js'

export const own = /^(Aquatic and Fitness Center|Observatory Hill Dining|Memorial Gymnasium|John Paul Jones Arena|Rice Hall|Thornton Hall|Shannon Library|Newcomb Hall|Brooks Hall)$/
export const gone = /^Leander McCormick Observatory$/                       // built whole below

class Hall extends Kit {
  constructor(G, b) { super(); this.G = G; Object.assign(this, b || {}) }
  // run fn in a frame with its origin at (ox,oy), first axis along angle a, second axis outward
  at(ox, oy, a, fn) {
    const L = [this.w, this.t, this.r, this.g, this.d], n = L.map(l => l.p.length), c = Math.cos(a), s = Math.sin(a); this.f = [ox, oy, c, s]; fn(this)
    L.forEach((l, i) => { for (let k = n[i]; k < l.p.length; k += 3) { const x = l.p[k], y = -l.p[k + 2], nx = l.n[k], ny = -l.n[k + 2]; l.p[k] = ox + x * c - y * s; l.p[k + 2] = -(oy + x * s + y * c); l.n[k] = nx * c - ny * s; l.n[k + 2] = -(nx * s + ny * c) } }); this.f = null
  }
  // walls longer than min, merged where the outline only bends by a few degrees
  walls(min, fn) {
    const r = this.ring, m = r.length, dir = i => Math.atan2(r[(i + 1) % m][1] - r[i][1], r[(i + 1) % m][0] - r[i][0]), turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); let s = 0; for (let i = 0; i < m; i++) if (turn(dir((i + m - 1) % m), dir(i)) > .12) { s = i; break }
    for (let i = 0; i < m;) { const a = r[(s + i) % m], d0 = dir((s + i) % m); let j = i + 1; while (j < m && turn(dir((s + j) % m), d0) < .12) j++; const b = r[(s + j) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > min) { const an = Math.atan2(a[1] - b[1], a[0] - b[0]); this.at(b[0], b[1], an, () => fn(L, (an + Math.PI / 2 + Math.PI * 4) % (Math.PI * 2) * 180 / Math.PI)) } i = j }   // second argument: bearing the wall faces, degrees from +x
  }
  ground(u, d = 1) { const [ox, oy, c, s] = this.f; return this.G.at(ox + u * c - d * s, -(oy + u * s + d * c)) }
  clear(u, z, w = 1) { return z > Math.max(this.ground(u - w / 2), this.ground(u + w / 2)) + .25 }
  brick(x0, x1, y0, y1, z0, z1) { this.block(x0, x1, y0, y1, z0, z1, 0, 3) }
  arch(x, z0, z1, w, nx = 4, nz = 6, y = 0, fr = .16) {                       // round-headed window, z1 at the crown
    const h = w / 2, sp = z1 - h, N = 12, t = .045; this.q(this.g, V(x + h, y + .03, z0), V(x - h, y + .03, z0), V(x - h, y + .03, sp), V(x + h, y + .03, sp)); this.box(x - h - fr, x - h, y, y + .13, z0, sp); this.box(x + h, x + h + fr, y, y + .13, z0, sp); this.box(x - h - fr - .06, x + h + fr + .06, y, y + .22, z0 - .14, z0)
    for (let i = 0; i < N; i++) { const a = Math.PI * i / N, b = Math.PI * (i + 1) / N, P = (r, an, d) => V(x + r * Math.cos(an), y + d, sp + r * Math.sin(an)); this.q(this.g, V(x, y + .03, sp), P(h, b, .03), P(h, b, .03), P(h, a, .03)); this.q(this.t, P(h, a, .13), P(h, b, .13), P(h + fr, b, .13), P(h + fr, a, .13)); this.q(this.t, P(h + fr, a, .13), P(h + fr, b, .13), P(h + fr, b, 0), P(h + fr, a, 0)); if (i % 3 === 0 && i) this.q(this.t, P(h * .3, a - .03, .08), P(h * .3, a + .03, .08), P(h, a + .012, .08), P(h, a - .012, .08)) }
    for (let i = 1; i < nx; i++) this.box(x - h + w * i / nx - t / 2, x - h + w * i / nx + t / 2, y, y + .07, z0, sp); for (let i = 1; i <= nz; i++) { const z = z0 + (sp - z0) * i / nz; this.box(x - h, x + h, y, y + .07, z - t / 2, z + t / 2) } this.box(x - .12, x + .12, y, y + .2, z1 - .02, z1 + fr + .2)
  }
  col(x, y, z0, z1, r, taper = .84, to = this.t, base = true) { const N = 18; if (base) { this.box(x - r * 1.3, x + r * 1.3, y - r * 1.3, y + r * 1.3, z0, z0 + r * .35); this.box(x - r * 1.22, x + r * 1.22, y - r * 1.22, y + r * 1.22, z1 - r * .32, z1) } for (let k = 0; k < 4; k++) { const a0 = k / 4, a1 = (k + 1) / 4, R = q => r * (1 - (1 - taper) * q * q), za = z0 + (z1 - z0) * a0, zb = z0 + (z1 - z0) * a1; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, p = (q, an, z) => V(x + R(q) * Math.cos(an), y + R(q) * Math.sin(an), z); this.q(to, p(a0, a, za), p(a0, b, za), p(a1, b, zb), p(a1, a, zb)) } } }
  pediment(x0, x1, y0, y1, z0, z1) { const m = (x0 + x1) / 2; for (const y of [y0, y1]) this.q(this.w, V(x1, y, z0), V(x0, y, z0), V(m, y, z1), V(m, y, z1), [.001, 1], [0, .35, 1]); this.gableY(x0, x1, y0 - .3, y1 + .45, z0, z1, .5); for (const s of [-1, 1]) { const e = s < 0 ? x0 - .5 : x1 + .5; for (const [o, d] of [[0, .5], [.28, .62]]) this.q(this.t, V(e, y1 + d, z0 - .35 + o), V(m, y1 + d, z1 - .35 + o), V(m, y1 + d, z1 - .05 + o * .6), V(e, y1 + d, z0 - .05 + o * .6)) } this.box(x0 - .5, x1 + .5, y1, y1 + .5, z0 - .4, z0) }
  cornice(L, z, h = .7, d = .5) { this.box(-d, L + d, 0, d * .55, z - h, z - h * .4); this.box(-d, L + d, 0, d, z - h * .4, z) }
  glass(x0, x1, z0, z1, nx, nz, y = .06, t = .09) { this.q(this.g, V(x1, y, z0), V(x0, y, z0), V(x0, y, z1), V(x1, y, z1)); for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; this.box(x - t / 2, x + t / 2, y, y + .1, z0, z1) } for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0) * i / nz; this.box(x0, x1, y, y + .1, z - t / 2, z + t / 2) } }
}
const each = (L, bay, fn) => { const n = Math.max(1, Math.round(L / bay)); for (let i = 0; i < n; i++) fn(L * (i + .5) / n, i, n) }
const std = (color, roughness, o = {}) => new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide, ...o })

// Aquatic and Fitness Center: long brown-red walls, punched white-grid windows under stone lintels, gabled bays with one tall window
function afc(k) {
  const { z, top } = k, H = top - z
  k.walls(9, L => { const gabs = L > 40 ? [L * .25, L * .75] : L > 22 ? [L / 2] : []; k.box(0, L, 0, .07, z + H * .80, z + H * .80 + .32); k.box(-.2, L + .2, 0, .3, top - .3, top)
    for (const u of gabs) { k.brick(u - 5.2, u + 5.2, -2, 1.1, z - 3, top + .3); k.pediment(u - 5.2, u + 5.2, -8, 1.1, top + .3, top + 3.4); const f = Math.max(z + 1.2, k.ground(u, 2) + .8); if (top - f > 5) { k.glass(u - 1.9, u + 1.9, f, top - 2.6, 4, Math.round((top - 2.6 - f) / 1.15), 1.14, .12); k.box(u - 2.6, u + 2.6, 1.1, 1.24, top - 2.4, top - 2.05) } }
    each(L, 6.4, u => { if (gabs.some(g => Math.abs(g - u) < 7.4)) return; const a = z + H * .56; if (k.clear(u, a, 3)) { k.glass(u - 1.5, u + 1.5, a, a + 2.5, 4, 3, .05, .11); k.box(u - 1.9, u + 1.9, 0, .12, a + 2.62, a + 2.95) } const b = z + 1; if (k.clear(u, b, 3)) k.glass(u - 1.1, u + 1.1, b, b + 1.9, 3, 2, .05, .1) }) })
}
// Observatory Hill Dining: open arcade at the ground, a row of tall white-grid windows above, white clerestory with a curved roof
function ohill(k) {
  const { z, top } = k; let best = null
  k.walls(6, L => { if (!best || L > best.L) best = { L, f: k.f }; const n = Math.max(1, Math.round(L / 4.7)), w = L / n, big = L > 24
    for (let i = 0; i < n; i++) { const u = w * (i + .5), g = Math.max(z, k.ground(u)), a = z + 4.9; if (g < z + 1.6) { k.glass(u - w * .39, u + w * .39, g + .05, z + 3.5, 4, 2, .05, .1) } if (k.clear(u, a, 3)) { k.glass(u - w * .29, u + w * .29, a, top - 1.7, 4, 5, .05, .13); k.box(u - w * .5 + .14, u - w * .5 + .5, 0, .16, z + 4.2, top - 1.2) } } k.box(0, L, 0, .1, z + 3.9, z + 4.15); k.box(-.15, L + .15, 0, .22, top - .28, top) })
  k.at(best.f[0], best.f[1], Math.atan2(best.f[3], best.f[2]), () => { const L = best.L, x0 = 5, x1 = L - 5, y0 = -24, y1 = -5, h = 2.6, N = 8; k.box(x0, x1, y0, y1, top - .4, top + .5); k.box(x0, x1, y0 + .2, y1 - .2, top + h - .5, top + h); for (const [y, s] of [[y1 - .3, 1], [y0 + .3, -1]]) { k.q(k.g, V(x0, y, top + .5), V(x1, y, top + .5), V(x1, y, top + h - .5), V(x0, y, top + h - .5)); each(x1 - x0, 1.6, u => k.box(x0 + u - .08, x0 + u + .08, y - .05, y + .1 * s, top + .5, top + h - .5)) }
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, Y = q => y0 - .8 + (y1 - y0 + 1.6) * q, Z = q => top + h + Math.sin(Math.PI * q) * 2.7; k.roof(V(x0 - .8, Y(a), Z(a)), V(x1 + .8, Y(a), Z(a)), V(x1 + .8, Y(b), Z(b)), V(x0 - .8, Y(b), Z(b))); for (const x of [x0, x1]) k.q(k.t, V(x, Y(a), top + h), V(x, Y(b), top + h), V(x, Y(b), Z(b)), V(x, Y(a), Z(a))) }
    k.arch(L * .72, top + h - .4, top + h + 2.6, 5.4, 6, 1, y1 + .5, .35) })
}
// Memorial Gymnasium: Ionic portico on the north end, giant half columns and arched lights down both sides
function memGym(k) {
  const { z, top } = k, f = z + 3.6
  k.walls(6, (L, b) => { const N = Math.abs(b - 90) < 30, long = L > 60; k.box(0, L, 0, .16, f - .55, f); k.box(-.3, L + .3, 0, .45, top - 2.1, top - .9); k.box(-.7, L + .7, 0, .85, top - .9, top - .45); k.box(-.2, L + .2, -.3, .1, top - .45, top + .55)
    if (long) { const a = 20, e = L - 24, n = 9, w = (e - a) / n; for (let i = 0; i <= n; i++) k.col(a + w * i, .35, f, top - 2.1, .62); for (let i = 0; i < n; i++) k.arch(a + w * (i + .5), f + 1.2, top - 3, w * .56, 5, 5); for (const [p, q] of [[1, a - 1.5], [e + 1.5, L - 1]]) each(q - p, 3.6, u => { for (const [s0, s1] of [[f + .8, f + 3.4], [f + 5, f + 7.1]]) if (k.clear(p + u, s0)) k.sash(p + u, s0, s1, 1.5, 0, 4, 4, .2) }); each(L, 5, u => { if (k.clear(u, z + 1, 1.4)) k.sash(u, z + 1, z + 2.6, 1.3, 0, 3, 3) }) }
    else each(L, 3.7, u => { if (N && L > 25 && Math.abs(u - L / 2) < 7.5) return; for (const [s0, s1] of [[f + .8, f + 3.4], [f + 5, f + 7.1]]) if (k.clear(u, s0)) k.sash(u, s0, s1, 1.5, 0, 4, 4, .2) }) })
  const px0 = -389.7, px1 = -376.6, y0 = 97.8, y1 = 101.6; k.box(px0, px1, y0 - 1, y1 + .5, z - 1, f); for (let i = 0; i < 6; i++) k.col(px0 + .7 + (px1 - px0 - 1.4) * i / 5, y1 - .4, f, top - 2.1, .5); k.box(px0 - .1, px1 + .1, y0, y1 + .15, top - 2.1, top - .9); k.box(px0 - .5, px1 + .5, y0, y1 + .6, top - .9, top - .4); k.box(px0, px1, y0, y1, top - .4, top + 1.1); for (let i = 1; i <= 14; i++) k.box(px0 + 2, px1 - 2, y1, y1 + .5 + i * .34, f - i * .17 - .3, f - i * .17)
  k.at(px1, y0 + .05, Math.PI, () => { }); for (const x of [-386.4, -383.15, -379.9]) { k.box(x - 1, x + 1, y0, y0 + 2.6 - 2.45, f, f + 3.3); k.box(x - .75, x + .75, y0 + .1, y0 + .2, f, f + 3) }
  k.brick(-393, -372, 18, 80, top - .5, top + 2.2); k.gableY(-393, -372, 17.5, 80.5, top + 2.2, top + 5.9, .6); for (const y of [18, 80]) k.q(k.w, V(-393, y, top + 2.2), V(-372, y, top + 2.2), V(-382.5, y, top + 5.8), V(-382.5, y, top + 5.8), [.001, 1], [0, .35, 1])
}
// John Paul Jones Arena: round white columns carrying a ring beam and raking pergola arms along the curved west front, brick piers and glass behind
function jpj(k) {
  const { top } = k; k.walls(4, L => { const z = Math.max(k.z, k.ground(L / 2) - .1); k.box(-.2, L + .2, 0, .3, top - .5, top); k.box(0, L, 0, .1, z + 9, z + 9.7); each(L, 6.4, u => { const g = Math.max(z, k.ground(u)) + .3; k.box(u + 2.75, u + 3.05, 0, .35, z, top - .5); if (z + 8 - g > 3) k.glass(u - 2.1, u + 2.1, g, z + 5.2, 4, 3, .05, .12); if (k.clear(u, z + 6.4)) k.glass(u - 2.1, u + 2.1, z + 6.4, z + 8.6, 3, 1, .05, .12) }) })
  const c = [-729, 945], R = 66, n = 17, A = i => Math.PI * (.80 + .47 * i / (n - 1)); let gz = -1e9; for (let i = 0; i < n; i++) gz = Math.max(gz, k.G.at(c[0] + R * Math.cos(A(i)), -(c[1] + R * Math.sin(A(i))))); const h = gz + 8.6
  for (let i = 0; i < n; i++) { const a = A(i), x = c[0] + R * Math.cos(a), y = c[1] + R * Math.sin(a); k.col(x, y, k.G.at(x, -y) - .3, h, .85, .74); if (i < n - 1) for (let j = 0; j < 3; j++) { const p = a + (A(i + 1) - a) * j / 3, q = a + (A(i + 1) - a) * (j + 1) / 3, m = (p + q) / 2, l = R * (q - p) + .1; k.at(c[0] + R * Math.cos(m), c[1] + R * Math.sin(m), m - Math.PI / 2, () => { k.box(-l / 2, l / 2, -.8, .8, h, h + 1.5); if (j % 3 === 0 || j === 1) { const s = (u, y0, y1, z0, z1) => { for (const x of [u - .22, u + .22]) k.q(k.t, V(x, y0, z0 - .8), V(x, y1, z1 - .4), V(x, y1, z1), V(x, y0, z0)); k.q(k.t, V(u - .22, y0, z0), V(u + .22, y0, z0), V(u + .22, y1, z1), V(u - .22, y1, z1)); k.q(k.t, V(u - .22, y0, z0 - .8), V(u + .22, y0, z0 - .8), V(u + .22, y1, z1 - .4), V(u - .22, y1, z1 - .4)); k.box(u - .22, u + .22, y1 - .1, y1, z1 - .4, z1) }; s(0, -6, 4.2, h + 1.5, h + 4) } }) } }
}
// Rice Hall: concave west front of glass behind stacked white fins, a brick stair tower at its north end, a glass corner, long brick sides with tall windows, wide thin cornice
function rice(k) {
  const { z, top } = k, W = [[-447.8, -647.8], [-448.6, -653.4], [-449.9, -657.6], [-449.7, -662.4], [-450.8, -667.8], [-453.6, -674.3]], F = 5, g0 = Math.min(...W.map(p => k.G.at(p[0] - 2, -p[1]))), H = (top - g0) / F
  for (let i = 1; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(b[0], b[1], Math.atan2(a[1] - b[1], a[0] - b[0]), () => { k.glass(0, L, g0, top - .3, Math.round(L / 1.3), F * 2, .1, .08); for (let f = 0; f < F; f++) { k.box(-.1, L + .1, 1.3, 1.75, g0 + H * (f + 1) - .32, g0 + H * (f + 1)); each(L, 1.75, (u, j) => { const o = (f % 2 ? .45 : 0); k.box(u - .14 + o, u + .14 + o, 1.15, 1.95, g0 + H * f, g0 + H * (f + 1) - .3) }) } }) }
  k.walls(8, (L, b) => { const south = Math.abs(b - 270) < 20, n = Math.round(L / 4.4), w = L / n; k.box(0, L, 0, .12, g0 + H - .1, g0 + H + .25); k.glass(.6, L - .6, top - 3, top - .5, Math.round(L / 2.2), 1, .05, .12)
    for (let i = 0; i < n; i++) { const u = w * (i + .5); if (south && u < 6 || !south && L < 20 && b > 150 && b < 210) continue; for (const [a, c] of [[g0 + H + .8, g0 + H * 3 - .5], [g0 + H * 3 + .3, top - 3.7]]) if (k.clear(u, a)) k.glass(u - .85, u + .85, a, c, 2, 4, .05, .1); if (k.clear(u, g0 + .8)) k.glass(u - 1.2, u + 1.2, g0 + .8, g0 + H - .6, 3, 2, .05, .1) } })
  k.at(-445.4, -679.7, 0, () => { }); const s0 = [-452.4, -677.6], s1 = [-445.4, -679.9], L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]); k.at(s1[0], s1[1], Math.atan2(s0[1] - s1[1], s0[0] - s1[0]), () => k.glass(0, L, g0, top - .3, 6, F * 3, .12, .08))
  const r = k.ring, m = r.length, C = r.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m], [0, 0]), out = r.map(p => { const d = Math.hypot(p[0] - C[0], p[1] - C[1]), o = p[0] < -446 ? 2.6 : 1.3; return new T.Vector2(p[0] + (p[0] - C[0]) / d * o, p[1] + (p[1] - C[1]) / d * o) }); for (const f of T.ShapeUtils.triangulateShape(out, [])) for (const h of [top, top + .5]) { const q = f.map(i => V(out[i].x, out[i].y, h)); k.q(k.t, q[0], q[1], q[2], q[2]) } out.forEach((p, i) => { const q = out[(i + 1) % m]; k.q(k.t, V(p.x, p.y, top), V(q.x, q.y, top), V(q.x, q.y, top + .5), V(p.x, p.y, top + .5)) })
}
// Thornton Hall: square sashes below, tall round-headed windows above, white band between, three arched doors where the walk arrives
function thornton(k) {
  const { z, top } = k, H = top - z, up = z + H * .5
  k.walls(6, (L, b) => { k.box(0, L, 0, .14, up - .25, up + .1); k.cornice(L, top, .8, .55); each(L, 3.5, u => { const g = k.ground(u); if (k.clear(u, up - 3.5, 1.2)) k.sash(u, up - 3.5, up - 1.1, 1.3, 0, 4, 4, .15); if (k.clear(u, up - 7, 1.2)) k.sash(u, up - 7, up - 5, 1.2, 0, 3, 3, .13); if (g < up + .6) k.arch(u, up + .75, top - 1.35, 1.75, 4, 4) }) })
  chimneys(k, 4)
}
function chimneys(k, n, h = 5) { const b = k.ring.reduce((s, p) => [Math.min(s[0], p[0]), Math.max(s[1], p[0]), Math.min(s[2], p[1]), Math.max(s[3], p[1])], [1e9, -1e9, 1e9, -1e9]), X = b[1] - b[0] > b[3] - b[2]; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = X ? b[0] + (b[1] - b[0]) * t : (b[0] + b[1]) / 2, y = X ? (b[2] + b[3]) / 2 : b[2] + (b[3] - b[2]) * t; if (!hit(k.ring, x, y) || k.holes?.some(q => hit(q, x, y))) continue; k.brick(x - .8, x + .8, y - .6, y + .6, k.top - 1, k.top + h); k.box(x - .95, x + .95, y - .75, y + .75, k.top + h, k.top + h + .25) } }
const hit = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
// Shannon Library: giant half columns between tall arched windows on the south front, deep entablature, stone balustrade
function library(k) {
  const { z, top } = k; let i0 = 0
  k.walls(8, (L, b) => { const front = Math.abs(b - 270) < 25 && L > 24, g = Math.max(z, k.ground(L / 2)); k.box(-.4, L + .4, 0, .35, top - 2, top - .9); k.box(-.7, L + .7, 0, .8, top - .9, top - .5)
    k.box(-.3, L + .3, -.15, .3, top - .5, top - .3); k.box(-.3, L + .3, -.15, .3, top + .45, top + .65); each(L, .42, u => k.box(u - .07, u + .07, -.02, .13, top - .3, top + .45)); each(L, 4, u => k.box(u - .3, u + .3, -.15, .3, top - .3, top + .65))
    if (front) { const n = Math.max(3, Math.round(L / 4.4)), w = L / n, f = g + 1.3; for (let i = 0; i <= n; i++) k.col(Math.min(L - .6, Math.max(.6, w * i)), .4, f, top - 2, .52); for (let i = 0; i < n; i++) { const u = w * (i + .5), hi = top - 2.9, door = i === (n >> 1); k.arch(u, door ? f + 4.6 : f + .9, hi, w * .56, 5, door ? 3 : 7); if (door) { k.leaves(u, .06, f, f + 2.9, .95); for (const s of [-1, 1]) k.box(u + s * 1.1 - .14, u + s * 1.1 + .14, 0, .28, f, f + 3.3); k.box(u - 1.45, u + 1.45, 0, .45, f + 3.3, f + 3.8) } } k.box(-.4, L + .4, 0, 1.2, g - 3, f) }
    else each(L, 3.8, u => { for (let a = top - 5.1; a > z + 1; a -= 3.8) if (k.clear(u, a)) k.sash(u, a, a + 2.2, 1.35, 0, 4, 4, .15) }) })
}
// Newcomb Hall: sashes with flat arches, a pedimented centre with a fanlit door to the east, a columned porch to the west, tall chimneys
function newcomb(k) {
  const { z, top } = k; k.walls(4, L => { k.cornice(L, top, .7, .5); each(L, 3.7, u => { for (let a = z + 1.1; a + 2.3 < top - .9; a += 3.9) if (k.clear(u, a)) k.sash(u, a, a + 2.2, 1.3, 0, 4, 4, .14) }) })
  k.at(-248.05, -77, Math.PI / 2 + Math.PI, () => { }); k.at(-247.9, -63, -Math.PI / 2, () => { const L = 14, g = k.ground(7); k.brick(0, L, -1, .5, z - 3, top + .2); k.pediment(0, L, -9, .5, top + .2, top + 4.3); k.arch(7, top + .75, top + 2.6, 2.6, 4, 1, .52); const f = Math.max(g, z) + .4; k.leaves(7, .52, f, f + 2.7, 1.05); k.arch(7, f + 2.85, f + 4.3, 2.3, 4, 1, .52); for (const u of [3, 11]) { k.sash(u, f + .7, f + 3.1, 1.4, .5, 4, 4, .15); k.sash(u, f + 5, f + 7.1, 1.4, .5, 4, 4, .15) } k.sash(7, f + 5.2, f + 7.3, 1.5, .5, 4, 4, .15) })
  k.at(-305.2, -80, Math.PI / 2, () => { const f = Math.max(k.ground(9, 3), z) + .3; k.box(0, 18, 0, 4.4, f - 3, f); for (let i = 0; i < 6; i++) k.col(1 + 16 * i / 5, 3.7, f, f + 6.4, .42); k.box(.2, 17.8, 0, 4.3, f + 6.4, f + 7.3); k.box(-.2, 18.2, 0, 4.7, f + 7.3, f + 7.7) })
  for (const [x, y] of [[-256, -66], [-256, -75], [-264, -60], [-264, -100], [-272, -118]]) { k.brick(x - .9, x + .9, y - .7, y + .7, top - 1, top + 6.2); k.box(x - 1.05, x + 1.05, y - .85, y + .85, top + 6.2, top + 6.5) }
}
// Brooks Hall: round-headed windows in cream stone, bands and a bracketed cornice
function brooks(k) { const { z, top } = k; k.walls(6, L => { k.cornice(L, top, 1.1, .75); each(L, .9, u => k.box(u - .1, u + .1, .2, .6, top - 1.25, top - .55)); for (let a = z + 1.4, i = 0; a + 3.4 < top - 1.2; a += 5, i++) { k.box(0, L, 0, .16, a - .5, a - .2); k.box(0, L, 0, .1, a + 2.1, a + 2.35); each(L, 3.7, u => { if (k.clear(u, a)) k.arch(u, a, a + 3.4, 1.5, 2, 3, 0, .34) }) } }) }

// McCormick Observatory: 45 ft ribbed dome with its shutter open, on a brick drum with raking buttresses, and the low office wing
export function mccormick(G) {
  const k = new Hall(G), cx = -1407.75, cy = -937.2, R = 7.05, z = G.at(cx, -cy) - .2, H = 7.4, N = 48, S = 12, slit = 2.1, out = new T.Group(), pol = (r, a, h) => V(cx + r * Math.cos(a), cy + r * Math.sin(a), h)
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2; k.q(k.w, pol(R, a, z - 3), pol(R, b, z - 3), pol(R, b, z + H), pol(R, a, z + H), [.001, 1], [0, .35, 1]); k.q(k.t, pol(R + .35, a, z + H - .1), pol(R + .35, b, z + H - .1), pol(R + .35, b, z + H + .4), pol(R + .35, a, z + H + .4)); k.q(k.t, pol(R - .3, a, z + H + .4), pol(R - .3, b, z + H + .4), pol(R + .35, b, z + H + .4), pol(R + .35, a, z + H + .4)) }
  for (let i = 0; i < S; i++) { const a = (i + .5) / S * Math.PI * 2; k.at(cx + (R - .05) * Math.cos(a), cy + (R - .05) * Math.sin(a), a - Math.PI / 2, () => {   // one raking brick pier: stone courses lie on its two slopes
      const h = .4, B = [[1.8, z - 3], [1.8, z + 1.7], [.72, z + 3.5], [.72, z + 4.35], [0, z + 4.95]], bk = (...p) => k.q(k.w, ...p, [.001, 1], [0, .35, 1])
      for (let q = 0; q < 4; q++) { const [y0, z0] = B[q], [y1, z1] = B[q + 1]; bk(V(h, 0, z0), V(h, y0, z0), V(h, y1, z1), V(h, 0, z1)); bk(V(-h, y0, z0), V(-h, 0, z0), V(-h, 0, z1), V(-h, y1, z1)); if (y0 === y1) bk(V(h, y0, z0), V(-h, y0, z0), V(-h, y0, z1), V(h, y0, z1)) }
      for (const [q, n] of [[1, 3], [3, 1]]) for (let e = 0; e < n; e++) { const g = f => [B[q][0] + (B[q + 1][0] - B[q][0]) * f, B[q][1] + (B[q + 1][1] - B[q][1]) * f], [y0, z0] = g((e + .02) / n), [y1, z1] = g((e + .98) / n), w = h + .03, o = .07, p = (x, y, zz, d) => V(x, y + d * .86, zz + d * .5); k.q(k.t, p(w, y0, z0, o), p(-w, y0, z0, o), p(-w, y1, z1, o), p(w, y1, z1, o)); k.q(k.t, p(w, y0, z0, -.1), p(-w, y0, z0, -.1), p(-w, y0, z0, o), p(w, y0, z0, o)); for (const x of [-w, w]) k.q(k.t, p(x, y0, z0, -.1), p(x, y0, z0, o), p(x, y1, z1, o), p(x, y1, z1, -.1)) } })
    const m = i / S * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(m - 2.3), Math.cos(m - 2.3))) > .5) k.at(cx + (R + .02) * Math.cos(m), cy + (R + .02) * Math.sin(m), m - Math.PI / 2, () => { if (i % 2) k.box(-.75, .75, 0, .2, z + 1.35, z + 1.55); else k.arch(0, z + 1.6, z + 4.4, 1.05, 2, 4, 0, .16) }) }
  const WING = [[-1435.2, -924.2, Math.atan2(4.8, 11.1), 12.1, 7.4, 4.6], [-1424.6, -924.6, Math.atan2(4.8, 11.1), 5, 3.2, 4], [-1421.7, -917.7, Math.atan2(3.9, 9.3), 10.1, 14.6, 4.9]]
  for (const [ox, oy, a, L, D, h] of WING) k.at(ox, oy, a, () => { k.block(0, L, -D, 0, z - 3, z + h, 1, 3.2); k.hip(0, L, -D, 0, z + h, z + h + 2.2, .5); k.box(-.3, L + .3, -D - .3, .3, z + h - .3, z + h) })
  for (const [ox, oy, a, L, D, h] of WING) { const c = Math.cos(a), t = Math.sin(a), at = (x, y) => [ox + x * c - y * t, oy + x * t + y * c]; for (const [p, an, l] of [[at(0, 0), a, L], [at(L, 0), a - Math.PI / 2, D], [at(L, -D), a + Math.PI, L], [at(0, -D), a + Math.PI / 2, D]]) k.at(...p, an, () => each(l, 2.7, u => { if (l > 4 && k.clear(u, z + 1.1, 1.2)) k.arch(u, z + 1.1, z + 3.5, 1, 2, 4, 0, .12) })) }
  out.add(k.done(std(0xcfc8b8, .8)))
  // the dome turns, so the opening can face anywhere; here south-east, toward the Lawn
  const d = new T.Group(), P = [], Q = [], A = 72, B = 18, r = 6.86, metal = std(0xdfe3e4, .42, { metalness: .35 }), dark = std(0x0c0d10, .9), pt = (a, e, q = r) => [q * Math.cos(e) * Math.cos(a), q * Math.sin(e), -q * Math.cos(e) * Math.sin(a)]
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = (i + .5) / A * Math.PI * 2, e = (j + .5) / B * Math.PI / 2, side = r * Math.cos(e) * Math.sin(a), front = Math.cos(a) > 0 || e > 1.35, open = Math.abs(side) < slit / 2 && front && e > .22, a0 = i / A * Math.PI * 2, a1 = (i + 1) / A * Math.PI * 2, e0 = j / B * Math.PI / 2, e1 = (j + 1) / B * Math.PI / 2, f = [pt(a0, e0), pt(a1, e0), pt(a1, e1), pt(a0, e0), pt(a1, e1), pt(a0, e1)]; (open ? null : P)?.push(...f.flat()) }
  const mesh = (p, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; d.add(o); return o }; mesh(P, metal)
  const rib = new T.TorusGeometry(r + .03, .045, 5, 24, Math.PI / 2); for (let i = 0; i < 36; i++) { const o = new T.Mesh(rib, metal); o.rotation.y = (i + .5) / 36 * Math.PI * 2; if (Math.abs(Math.sin(o.rotation.y)) * r > slit / 2 + .1 || Math.cos(o.rotation.y) < 0) d.add(o) }
  const inner = new T.Mesh(new T.SphereGeometry(r - .25, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), dark); d.add(inner); for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(r + .12, .13, 6, 30, Math.PI / 2 - .2), metal); t.rotation.z = .2; t.position.z = s * slit / 2; d.add(t); const u = new T.Mesh(new T.TorusGeometry(r + .28, .5, 4, 24, .8), metal); u.scale.z = .16; u.rotation.z = .45; u.position.z = s * (slit / 2 + .55); d.add(u) }
  const tube = new T.Mesh(new T.CylinderGeometry(.42, .36, 5.6, 20), std(0xb9b4a6, .45, { metalness: .4 })); tube.position.set(3.1, 3.1, 0); tube.rotation.z = -Math.PI / 4; d.add(tube); const fin = new T.Mesh(new T.CylinderGeometry(.32, .4, .8, 12), metal); fin.position.y = r + .3; d.add(fin); d.position.set(cx, z + H + .35, -cy); d.rotation.y = -.55; out.add(d); return out
}

const MAKE = { 'Aquatic and Fitness Center': afc, 'Observatory Hill Dining': ohill, 'Memorial Gymnasium': memGym, 'John Paul Jones Arena': jpj, 'Rice Hall': rice, 'Thornton Hall': thornton, 'Shannon Library': library, 'Newcomb Hall': newcomb, 'Brooks Hall': brooks }
export function halls(G, bodies, white) {
  const g = new T.Group(), cream = std(0xc9b48c, .8), pale = std(0xcbc6ba, .75), tan = std(0xd6cdb4, .5)
  for (const b of bodies) { const k = new Hall(G, b); MAKE[b.name](k); const o = k.done(b.name === 'Brooks Hall' ? cream : b.name === 'John Paul Jones Arena' ? pale : b.name === 'Rice Hall' ? tan : white); o.userData.hall = b.name; g.add(o) }
  const mc = mccormick(G); mc.userData.hall = 'Leander McCormick Observatory'; g.add(mc); return g
}
