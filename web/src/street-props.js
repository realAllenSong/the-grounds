// Things that stand along an American street. Each is built about its own foot: y up, z out of its face, metres. lod 0 near, 2 farther off.
import { B, rgb, norm, sub, cross } from './car-geo.js'
import { RECT } from './kerb-look.js'
const { sin, cos, PI, max } = Math

const GALV = 0x8d9296, BLACK = 0x121415, BLUE = 0x1b4f9c
// a shape turned about a standing axis: profile [[radius, height]] from the foot up
function lathe(b, prof, n, x = 0, z = 0) { const rows = prof.map(([r, y]) => Array.from({ length: n }, (_, j) => { const a = -j / n * 2 * PI; return [x + r * cos(a), y, z + r * sin(a)] })); b.grid(rows, { closed: true, crease: Array.from({ length: n }, (_, j) => j).filter(() => n < 7) }) }
const box = (b, x, y, z, w, h, d) => { const a = w / 2, c = h / 2, e = d / 2, P = (i, j, k) => [x + i * a, y + j * c, z + k * e]
  for (const q of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) b.quad(...q.map(p => P(...p))) }
// a flat face with a picture on it: corners [x, y] going round counter-clockwise as the viewer sees it, uv 0..1 across the box they make
function picture(b, pts, z, rect, col = 0xffffff, back = false) {
  b.use('face', col); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = max(...xs), y0 = Math.min(...ys), y1 = max(...ys), [u0, v0, u1, v1] = rect
  const ids = pts.map(([x, y]) => b.v([back ? -x : x, y, z], [0, 0, back ? -1 : 1], { ...b.s, piv: [u0 + (u1 - u0) * (x - x0) / (x1 - x0), v0 + (v1 - v0) * (y - y0) / (y1 - y0), 0] })); for (let i = 1; i + 1 < ids.length; i++) b.t(ids[0], ids[i], ids[i + 1]) }
// a metal sheet of the same outline behind the face
function backing(b, pts, z) { b.use('metal', 0x9a9fa3); const ids = pts.map(([x, y]) => b.v([x, y, z], [0, 0, -1])); for (let i = 1; i + 1 < ids.length; i++) b.t(ids[0], ids[i + 1], ids[i]) }
const rect = (w, h, y) => [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]]
const post = (b, h, r = .033) => { b.use('metal', GALV); lathe(b, [[r, -.1], [r, h]], b.lod ? 4 : 8) }
function signPost(b, outline, uv, top) { post(b, top); picture(b, outline, .042, uv); backing(b, outline, .034) }

export const PROPS = {
  // somebody at the wheel of a car that is going: the foot of this one is the middle of the head
  driver(b) { const n = b.lod ? 6 : 10; b.use('matte', 0x8a6a55).blob([0, 0, .01], [.18, .23, .2], .9, n, n - 2); b.use('matte', 0x2a1d15).blob([0, .055, -.015], [.2, .16, .21], .9, n, 5); b.use('matte', 0x2c3440).blob([0, -.36, -.05], [.44, .5, .25], .5, n, 6)
    if (!b.lod) for (const s of [1, -1]) b.use('matte', 0x2c3440).tube([[s * .2, -.2, -.02], [s * .23, -.42, .16], [s * .1, -.36, .42]], .045, 5) },
  stop(b) { const oct = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * PI / 4; return [.405 * cos(a), 2.3 + .405 * sin(a)] }); signPost(b, oct, [...RECT.stop], 2.6) },
  speed(b) { signPost(b, rect(.6, .75, 2.2), RECT.speed, 2.55) },
  nopark(b) { signPost(b, rect(.3, .45, 2.15), RECT.nopark, 2.36) },
  ped(b) { const d = [[0, 2.4 - .53], [.53, 2.4], [0, 2.4 + .53], [-.53, 2.4]]; post(b, 2.45); const [u0, v0, u1, v1] = RECT.ped; b.use('face', 0xffffff)
    // the picture was drawn square and hangs by a corner
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; const ids = d.map(([x, y], i) => b.v([x, y, .042], [0, 0, 1], { ...b.s, piv: [...uv[i], 0] })); b.t(ids[0], ids[1], ids[2]); b.t(ids[0], ids[2], ids[3]); backing(b, d, .034) },
  nameless(b) { post(b, 2.95, .038); if (!b.lod) { b.use('metal', 0x6f7478); box(b, 0, 2.98, 0, .09, .06, .09) } },
  bus(b) { signPost(b, rect(.36, .54, 2.35), RECT.bus, 2.65) },
  hydrant(b) { const n = b.lod ? 6 : 14; b.use('coat', 0xa81c14); lathe(b, [[.17, -.05], [.17, .07], [.125, .09], [.115, .48], [.155, .5], [.155, .55], [.13, .56], [.125, .62], [.09, .7], [.045, .735], [0, .74]], n)
    b.use('coat', 0xc7c9c6); lathe(b, [[.035, .73], [.035, .79], [0, .795]], 5); b.use('coat', 0xa81c14); for (const s of [1, -1]) b.tube([[0, .4, 0], [s * .17, .4, 0]], .055, b.lod ? 5 : 10); b.tube([[0, .36, 0], [0, .36, .18]], .08, b.lod ? 5 : 10)
    if (!b.lod) { b.use('metal', 0xb9bcbc); for (const s of [1, -1]) b.tube([[s * .17, .4, 0], [s * .19, .4, 0]], .034, 8); b.tube([[0, .36, .18], [0, .36, .2]], .05, 8) } },
  phone(b) { b.use('coat', BLUE); box(b, 0, 1.15, 0, .24, 2.3, .2); box(b, 0, 2.33, 0, .3, .06, .26); b.use('metal', 0x55595e); lathe(b, [[.05, 2.36], [.05, 2.44]], 6)
    b.use('sign', 0x2a63ff); lathe(b, [[.085, 2.43], [.095, 2.5], [.08, 2.62], [0, 2.66]], b.lod ? 6 : 12)
    picture(b, rect(.13, .74, 1.78), .102, RECT.emergency); picture(b, rect(.13, .74, 1.78), -.102, RECT.emergency, 0xffffff, true)
    b.use('metal', 0xb6babd); box(b, 0, 1.12, .105, .17, .36, .015); if (!b.lod) { b.use('gloss', 0x0d0d0e); box(b, 0, 1.2, .115, .11, .07, .012); b.use('gloss', 0xa0100f); lathe(b, [[.026, 1.03], [.026, 1.07], [0, 1.072]], 8, 0, .118) } },
  trash(b) { bin(b, BLACK, RECT.trash, 0x191c1e) },
  recycle(b) { bin(b, 0x1c4f8c, RECT.recycle, 0x1c4f8c) },
  rack(b) { b.use('metal', 0x2b2e30); for (let i = 0; i < 5; i++) { const x = -1.3 + i * .65, n = b.lod ? 4 : 10, pts = [[x, 0, -.3], [x, .62, -.3]]; for (let k = 1; k < n; k++) { const a = PI - k / n * PI; pts.push([x, .62 + sin(a) * .22, cos(a) * .3]) } pts.push([x, .62, .3], [x, 0, .3]); b.tube(pts, .028, b.lod ? 4 : 7, { cap: false }) } },
  bike(b) { const R = .335, n = b.lod ? 10 : 28, m = b.lod ? 3 : 5, hub = z => [0, R, z]
    for (const z of [-.52, .52]) { b.use('matte', 0x141414).ring(hub(z), [0, 0, 1], [0, 1, 0], R - .022, .022, n, m); if (!b.lod) { b.use('metal', 0xaeb2b5).ring(hub(z), [0, 0, 1], [0, 1, 0], R - .052, .011, n, 4); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; b.tube([hub(z), [0, R + sin(a) * (R - .06), z + cos(a) * (R - .06)]], .0022, 3, { cap: false }) } b.blob(hub(z), [.09, .05, .05], 1, 6, 4) } }
    b.use('paint', 0); const BB = [0, .29, -.08], ST = [0, .8, -.24], HT = [0, .78, .34], HB = [0, .66, .37], t = (p, q, r = .017) => b.tube([p, q], r, b.lod ? 3 : 6, { cap: false })
    t(BB, ST); t(BB, HB, .021); t(ST, HT); t(BB, hub(-.52), .012); t(ST, hub(-.52), .011); t(HT, HB, .022); b.use('metal', 0x9ca0a3); t(HB, hub(.52), .016); t(HT, [0, .93, .3], .014); t([-.26, .95, .28], [.26, .95, .28], .012)
    b.use('matte', 0x151515); t(ST, [0, .88, -.27], .013); b.blob([0, .9, -.27], [.13, .05, .27], .6, 8, 4); if (!b.lod) { for (const s of [1, -1]) { t([s * .26, .95, .28], [s * .19, .95, .28], .019); box(b, s * .11, .29 + s * .14, -.08, .1, .025, .07); t(BB, [s * .07, .29 + s * .14, -.08], .01) } b.use('metal', 0x8f9396).ring(BB, [0, 0, 1], [0, 1, 0], .1, .008, 16, 4) } },
  mailbox(b) { b.use('coat', 0x0b3377); for (const x of [-.24, .24]) for (const z of [-.2, .2]) box(b, x, .14, z, .05, .3, .05)
    const n = b.lod ? 5 : 12, prof = [[.3, .24], [.3, .98]]; for (let i = 0; i <= n; i++) { const a = i / n * PI; prof.push([.3 * cos(a), .98 + .24 * sin(a)]) } prof.push([-.3, .24], [.3, .24])
    const rows = prof.map(([z, y]) => [[-.28, y, z], [.28, y, z]]); b.grid(rows, { flip: true, crease: [] })
    for (const s of [1, -1]) { const ids = prof.slice(0, -1).map(([z, y]) => b.v([s * .28, y, z], [s, 0, 0])); for (let i = 1; i + 1 < ids.length; i++) s > 0 ? b.t(ids[0], ids[i + 1], ids[i]) : b.t(ids[0], ids[i], ids[i + 1]) }
    picture(b, rect(.4, .2, .72), .305, RECT.mail); if (!b.lod) { b.use('metal', 0x9aa0a6); box(b, 0, 1.06, .3, .34, .035, .04); b.use('matte', 0x05070a); box(b, 0, 1.0, .296, .4, .03, .012) } },
  shelter(b) { b.use('coat', 0x23282c); for (const x of [-1.5, 1.5]) for (const z of [-.65, .65]) box(b, x, 1.2, z, .08, 2.4, .08); box(b, 0, 2.45, 0, 3.4, .1, 1.7); b.use('metal', 0xa9adb0); box(b, 0, 2.52, 0, 3.2, .05, 1.5)
    b.use('coat', 0x23282c); for (const y of [.35, 2.05]) { box(b, 0, y, -.65, 3.0, .05, .05); for (const x of [-1.5, 1.5]) box(b, x, y, -.2, .05, .05, .9) } for (const x of [-.5, .5]) box(b, x, 1.2, -.65, .04, 1.75, .04)
    b.use('glass', 0x0a1216); b.quad([-1.47, .38, -.65], [1.47, .38, -.65], [1.47, 2.02, -.65], [-1.47, 2.02, -.65]); for (const s of [1, -1]) b.quad([s * 1.5, .38, -.62], [s * 1.5, .38, .22], [s * 1.5, 2.02, .22], [s * 1.5, 2.02, -.62])
    seat(b, 0, -.34, 2.2) },
  bench(b) { seat(b, 0, 0, 1.7) },
  pole(b) { pole(b, false) },
  polecan(b) { pole(b, true) },
  drain(b) { b.use('metal', 0x26282a); box(b, 0, -.004, 0, .42, .03, .9); b.use('matte', 0x040404); for (let i = 0; i < (b.lod ? 3 : 7); i++) box(b, 0, .013, -.36 + i * (b.lod ? .36 : .12), .32, .004, .045) },
  manhole(b) { const n = b.lod ? 10 : 28; b.use('metal', 0x35332f); lathe(b, [[.4, .004], [.36, .008], [0, .008]], n); if (!b.lod) { b.use('metal', 0x5a554d).ring([0, .008, 0], [1, 0, 0], [0, 0, 1], .29, .007, 28, 3); b.ring([0, .008, 0], [1, 0, 0], [0, 0, 1], .16, .006, 20, 3); b.use('matte', 0x0a0a0a); for (const s of [1, -1]) box(b, s * .33, .009, 0, .045, .003, .022) } },
  pay(b) { b.use('coat', 0x2c3136); box(b, 0, .72, 0, .42, 1.44, .3); b.use('metal', 0x8b9298); box(b, 0, 1.47, 0, .48, .06, .36); picture(b, rect(.34, .51, 1.08), .153, RECT.pay); b.use('dark', 0x0a1420); box(b, 0, 1.56, -.02, .42, .1, .02) },
  dumpster(b) { const green = 0x1f4a35; b.use('coat', green); box(b, 0, .78, 0, 1.9, 1.1, 1.15); box(b, 0, 1.34, 0, 2.0, .07, 1.25)
    for (const x of [-.95, .95]) { box(b, x * 1.04, .98, 0, .09, .14, .55); if (!b.lod) for (const z of [-.3, .3]) box(b, x * .5, .78, z * 1.93, .09, 1.1, .03) }
    b.use('matte', 0x16181a); for (const s of [1, -1]) { b.quad([s * .03, 1.38, .66], [s * .03 + .0001, 1.5, -.6], [s * .98, 1.5, -.6], [s * .98, 1.38, .66]); box(b, s * .5, 1.43, .02, .93, .025, 1.22) }
    for (const x of [-.72, .72]) for (const z of [-.42, .42]) { box(b, x, .17, z, .09, .13, .09); b.tube([[x - .04, .09, z], [x + .04, .09, z]], .09, b.lod ? 5 : 10) } },
  cone(b) { b.use('matte', 0x111111); box(b, 0, .02, 0, .38, .04, .38); b.use('coat', 0xe85a10); lathe(b, [[.13, .04], [.095, .28]], b.lod ? 6 : 14); b.use('coat', 0xe4e6e2); lathe(b, [[.095, .28], [.07, .45]], b.lod ? 6 : 14); b.use('coat', 0xe85a10); lathe(b, [[.07, .45], [.028, .72], [0, .725]], b.lod ? 6 : 14) },
  blade(b) { b.use('blade', 0xffffff); for (const d of [1, -1]) { const ids = [[-.46, -.075, 0, 0], [.46, -.075, 1, 0], [.46, .075, 1, 1], [-.46, .075, 0, 1]].map(([x, y, u, v]) => b.v([d * x, y, d * .012], [0, 0, d], { ...b.s, piv: [u, v, 0] })); b.t(ids[0], ids[1], ids[2]); b.t(ids[0], ids[2], ids[3]) }
    b.use('metal', GALV); for (const y of [-.079, .079]) box(b, 0, y, 0, .93, .012, .03) },
}
function bin(b, col, label, lid) { const n = b.lod ? 7 : 16; b.use('gloss', col); lathe(b, [[.24, 0], [.25, .06], [.29, .9]], n); b.use('gloss', lid); lathe(b, [[.29, .9], [.325, .92], [.325, .99], [.22, 1.08], [.13, 1.09], [.11, 1.03]], n)
  b.use('matte', 0x030303); lathe(b, [[.11, 1.03], [0, 1.02]], n); if (!b.lod) { b.use('gloss', col); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; b.tube([[cos(a) * .258, .08, sin(a) * .258], [cos(a) * .296, .88, sin(a) * .296]], .014, 4, { cap: false }) } } picture(b, rect(.26, .13, .72), .31, label) }
function seat(b, x, z, w) { b.use('coat', 0x6a4a2c); for (let i = 0; i < 4; i++) box(b, x, .46, z - .17 + i * .115, w, .03, .095); for (let i = 0; i < 3; i++) box(b, x, .6 + i * .12, z - .26 - i * .03, w, .09, .028)
  b.use('metal', 0x181a1b); for (const s of [-.42, .42]) { const q = x + s * w; box(b, q, .23, z + .18, .05, .46, .05); box(b, q, .45, z - .27, .05, .9, .05); box(b, q, .43, z - .04, .05, .04, .5); if (!b.lod) box(b, q, .65, z - .04, .06, .035, .44) } }
function pole(b, can) { b.use('coat', 0x4a3a2b); lathe(b, [[.17, -.3], [.14, 4], [.11, 10.6], [0, 10.62]], b.lod ? 5 : 10)
  b.use('coat', 0x3c2f22); box(b, 0, 10.2, 0, 2.2, .11, .11); box(b, 0, 8.5, .02, .7, .09, .09); b.use('gloss', 0x54707a); if (!b.lod) for (const x of [-1, -.55, .55, 1]) lathe(b, [[.045, 10.25], [.055, 10.34], [.03, 10.42], [0, 10.43]], 6, x, 0)
  b.use('matte', 0x101010); box(b, 0, 7.4, .12, .12, .18, .1); if (!b.lod) { b.use('metal', 0x8d9296); box(b, 0, 2.2, .158, .09, .12, .012) }
  if (can) { b.use('coat', 0x7d868b); lathe(b, [[0, 8.55], [.29, 8.58], [.29, 9.45], [.2, 9.52], [0, 9.53]], b.lod ? 7 : 16, 0, .42); b.use('matte', 0x222222); b.tube([[0, 9.5, .42], [.1, 9.9, .25], [.55, 10.24, 0]], .012, 3) } }
export function prop(name, lod) { const b = new B(lod); PROPS[name](b); return b }
