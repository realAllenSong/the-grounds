// How a body stands and walks, worked out afresh from the distance covered and the clock. A foot on the ground stays where it was put: it goes back exactly as fast as the body goes on.
import { J, PELVIS, CHEST, HEAD, THIGH, SHIN, FOOT, UARM, FARM, HAND, HANG, BONES, ss, lerp } from './folk-body.js'
const { PI, sin, cos, sqrt, max, min, abs, atan2, acos, hypot } = Math, TAU = 2 * PI, fr = x => x - Math.floor(x)
const M = () => new Float64Array(12), ROOT = M(), B = Array.from({ length: BONES }, M), Q = M()
// out = P · (move to q) · turn (roll then lean then yaw) · (move back from the joint p)
function set(o, P, q, p, rx, ry = 0, rz = 0, sc = 1) {
  const cx = cos(rx), sx = sin(rx), cy = cos(ry), sy = sin(ry), cz = cos(rz), sz = sin(rz)
  // Ry · Rz · Rx
  const a = cy * cz * sc, b = (-cy * sz * cx + sy * sx) * sc, c = (cy * sz * sx + sy * cx) * sc, d = sz * sc, e = cz * cx * sc, f = -cz * sx * sc, g = -sy * cz * sc, h = (sy * sz * cx + cy * sx) * sc, i = (-sy * sz * sx + cy * cx) * sc
  const tx = q[0] - (a * p[0] + b * p[1] + c * p[2]), ty = q[1] - (d * p[0] + e * p[1] + f * p[2]), tz = q[2] - (g * p[0] + h * p[1] + i * p[2])
  o[0] = P[0] * a + P[1] * d + P[2] * g; o[1] = P[0] * b + P[1] * e + P[2] * h; o[2] = P[0] * c + P[1] * f + P[2] * i; o[3] = P[0] * tx + P[1] * ty + P[2] * tz + P[3]
  o[4] = P[4] * a + P[5] * d + P[6] * g; o[5] = P[4] * b + P[5] * e + P[6] * h; o[6] = P[4] * c + P[5] * f + P[6] * i; o[7] = P[4] * tx + P[5] * ty + P[6] * tz + P[7]
  o[8] = P[8] * a + P[9] * d + P[10] * g; o[9] = P[8] * b + P[9] * e + P[10] * h; o[10] = P[8] * c + P[9] * f + P[10] * i; o[11] = P[8] * tx + P[9] * ty + P[10] * tz + P[11]
}
const at = (m, x, y, z, out) => { out[0] = m[0] * x + m[1] * y + m[2] * z + m[3]; out[1] = m[4] * x + m[5] * y + m[6] * z + m[7]; out[2] = m[8] * x + m[9] * y + m[10] * z + m[11]; return out }
const ID = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0), O = [0, 0, 0]
const HIPS = [[J.hipX, J.hip, 0], [-J.hipX, J.hip, 0]], KNEES = [[J.hipX, J.knee, 0], [-J.hipX, J.knee, 0]], ANK = [[J.hipX, J.ankle, 0], [-J.hipX, J.ankle, 0]], SHO = [[J.shX, J.sh, -.01], [-J.shX, J.sh, -.01]], ELB = [[J.elbowX, J.elbow, -.01], [-J.elbowX, J.elbow, -.01]], WRI = [[J.wristX, J.wrist, 0], [-J.wristX, J.wrist, 0]], MID = [0, .95, 0], WAIST = [0, J.waist, 0], NECK = [0, J.neck, -.01]
const a_ = J.hip - J.knee, b_ = J.knee - J.ankle, hip = [[0, 0, 0], [0, 0, 0]], ankle = [[0, 0, 0], [0, 0, 0]], pitch = [0, 0], knee = [0, 0, 0], tmp = [0, 0, 0], W = [[0, 0, 0], [0, 0, 0]]
const HEEL = -.062, BALL = .115, DUTY = .62
// the foot of one leg at point q of its cycle: where the ankle is and how the sole is tipped (toe up is positive)
function foot(q, L, out) {
  const stance = q => { const z = DUTY * L * .5 - .012 - q * L; let p = 0, pz = 0; if (q < .11) { p = .38 * (1 - q / .11) * min(1, L); pz = HEEL } else if (q > .38) { const r = (q - .38) / (DUTY - .38); p = -.80 * r * r * min(1, L); pz = BALL } const c = cos(p), s = sin(p); out[1] = J.ankle * c - pz * s; out[2] = z + pz - J.ankle * s - pz * c; return p }
  if (q < DUTY) return stance(q)
  const u = (q - DUTY) / (1 - DUTY), pa = stance(DUTY), ya = out[1], za = out[2], pb = stance(0), yb = out[1], zb = out[2], k = u * u * (3 - 2 * u)
  out[1] = lerp(ya, yb, k) + .055 * min(1, L) * sin(PI * u) * (1 - .4 * u); out[2] = lerp(za, zb, k) - .05 * L * sin(TAU * u) * (1 - u) * .5; return lerp(pa, pb, ss(0, .85, u))
}
export const stride = (h, speed) => .80 * h * Math.pow(speed / 1.25, .45)
// ---- arms put where they are wanted: a hand is given a place, the elbow a side to bend to
const R9 = () => new Float64Array(9), R1 = R9(), R2 = R9(), R3 = R9(), F0 = R9(), F1 = R9()
const frame = (F, d, s) => { const l = hypot(d[0], d[1], d[2]) || 1, x = d[0] / l, y = d[1] / l, z = d[2] / l, k = s[0] * x + s[1] * y + s[2] * z; let a = s[0] - x * k, b = s[1] - y * k, c = s[2] - z * k; const n = hypot(a, b, c) || 1; a /= n; b /= n; c /= n; F[0] = x; F[1] = a; F[2] = y * c - z * b; F[3] = y; F[4] = b; F[5] = z * a - x * c; F[6] = z; F[7] = c; F[8] = x * b - y * a }
// the turn that takes a thing lying along d0 with s0 beside it to lie along d1 with s1 beside it
const aim = (R, d0, s0, d1, s1) => { frame(F0, d0, s0); frame(F1, d1, s1); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = F1[i * 3] * F0[j * 3] + F1[i * 3 + 1] * F0[j * 3 + 1] + F1[i * 3 + 2] * F0[j * 3 + 2] }
// out = P · (turn by R about the joint p, which comes to q)
function turned(o, P, q, p, R) { for (let i = 0; i < 3; i++) { const a = P[i * 4], b = P[i * 4 + 1], c = P[i * 4 + 2]; for (let j = 0; j < 3; j++) o[i * 4 + j] = a * R[j] + b * R[3 + j] + c * R[6 + j]; o[i * 4 + 3] = P[i * 4 + 3] + a * (q[0] - (R[0] * p[0] + R[1] * p[1] + R[2] * p[2])) + b * (q[1] - (R[3] * p[0] + R[4] * p[1] + R[5] * p[2])) + c * (q[2] - (R[6] * p[0] + R[7] * p[1] + R[8] * p[2])) } }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], HINGE = [-1, 0, 0], DOWN = [0, -1, 0]
// rise: the shoulder lifts with the breath. → how far the elbow is bent
function reach(k, sg, wrist, pole, fingers, palm, rise) {
  const S = SHO[k], E0 = ELB[k], W0 = WRI[k], a = hypot(...sub(E0, S)), b = hypot(...sub(W0, E0)), to = sub(wrist, S), far = hypot(...to), d = max(.08, min(a + b - 2e-3, far)), u = to.map(x => x / far), j = u[0] * pole[0] + u[1] * pole[1] + u[2] * pole[2], v = [0, 1, 2].map(i => pole[i] - u[i] * j), n = hypot(...v) || 1, cA = max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))), sA = sqrt(1 - cA * cA)
  const E = [0, 1, 2].map(i => S[i] + (u[i] * cA + v[i] / n * sA) * a), W = [0, 1, 2].map(i => S[i] + u[i] * d), h = cross(sub(E, S), sub(W, E)), S1 = [S[0], S[1] + rise, S[2]], E1 = [E[0], E[1] + rise, E[2]], W1 = [W[0], W[1] + rise, W[2]]
  if (hypot(...h) < 1e-6) h[0] = -1
  aim(R1, sub(E0, S), HINGE, sub(E, S), h); turned(B[UARM[k]], B[CHEST], S1, S, R1)
  aim(R2, sub(W0, E0), HINGE, sub(W, E), h); turned(B[FARM[k]], B[CHEST], E1, E0, R2)
  aim(R3, DOWN, [-sg, 0, 0], fingers, palm); turned(B[HAND[k]], B[CHEST], W1, W0, R3)
  return acos(max(-1, min(1, (a * a + b * b - d * d) / (2 * a * b)))) * -1 + PI
}
// a place on the hips, as the chest sees it: the chest is the hips turned by C about the waist
const onHips = (w, C) => { const d = sub(w, WAIST); return [0, 1, 2].map(i => WAIST[i] + C[i] * d[0] + C[4 + i] * d[1] + C[8 + i] * d[2]) }
const REL = new Float64Array(12)
// how somebody who stands holds their arms. → place of the wrist, side of the elbow, the fingers, the palm
function rest(style, k, sg, p, n) {
  const g = p.wide * .012, r = i => fr(p.seed * 91.7 + k * 3.1 + i)
  if (style === 'pocket') return [[sg * (.156 + g), .935, .080 + g], [sg * .45, .1, -1], [-sg * .22, -.93, -.3], [-sg * .5, 0, -.87], true]
  if (style === 'folded') { const z = .188 + g + (p.bulk || 0); return [[-sg * .085, 1.150 + (k ? 0 : .045), z + (k ? .012 : -.004)], [sg * .8, -.65, .45], [-sg * .95, .16, -.28], [0, -.2, -1]] }
  if (style === 'strap') return [[sg * (.125 + g), 1.20, .158 + g + (p.bulk || 0)], [sg * .22, -.35, -1], [-sg * .8, .5, -.34], [-sg * .15, -.25, -.96]]
  if (style === 'behind') return [[sg * .03, .945 - (k ? .02 : 0), -.175 - g], [sg, .15, -.55], [-sg * .7, -.7, .15], [0, 0, -1], true]
  if (style === 'clasp') return [[sg * .035, .935 + (k ? 0 : .012), .165 + g + (k ? 0 : .014)], [sg, -.1, -.35], [-sg * .85, -.52, 0], [0, -.1, -1], true]
  if (style === 'up') return [[sg * .36, 1.80, .12], [sg, -.4, -.3], [sg * .1, 1, .1], [0, 0, 1]]
  if (style === 'fore') return [[sg * .2, 1.38, .52], [sg * .4, -1, 0], [0, 0, 1], [0, -1, 0]]
  // loose: a little bent at the elbow, the palm to the thigh and half to the back, no two arms the same
  return [[sg * (.225 + .03 * p.wide + .025 * r(1)), .872 + .012 * r(2) + .006 * n, -.005 + .075 * r(3)], [sg * .35, 0, -1], [-sg * (.03 + .08 * r(4)), -1, .04 + .1 * r(5)], [-sg * .8, 0, -.6]]
}
function standing(p) {
  const h = fr(p.seed * 29.3), s = fr(p.seed * 57.9), j = fr(p.seed * 13.7) < .5 ? 0 : 1
  if (p.rest) return [p.rest, p.rest]
  if (h < .15 && !p.satchel) return ['folded', 'folded']
  if (h < .31 && p.pack) return s < .45 ? ['strap', 'strap'] : j ? ['loose', 'strap'] : ['strap', 'loose']
  if (h < .45) return ['pocket', 'pocket']
  if (h < .64) return j ? ['loose', 'pocket'] : ['pocket', 'loose']
  if (h < .71 && !p.pack) return ['behind', 'behind']
  if (h < .78) return ['clasp', 'clasp']
  return ['loose', 'loose']
}
// p: { x y z yaw scale, L stride (0 stands), ph phase, speed, t, seed, act, side, look, nod, stoop, head, long }  → out: BONES × 12 floats from o, and the bends
export function pose(p, out, o, bend) {
  const { L, t, seed, act } = p, walk = L > 0, ph = p.ph, w = walk ? min(1.25, p.speed / 1.25) : 0, s1 = sin(TAU * ph), c1 = cos(TAU * ph)
  set(ROOT, ID, [p.x, p.y, p.z], O, 0, p.yaw, 0, p.scale)
  // hips: down when both feet are on the ground, over the standing leg, turning with the stride
  /* one who stands puts the weight on one leg for a while, then on the other: that hip is higher, the other knee gives */
  const side = walk ? 0 : (p.skirt ? .5 : 1) /* a skirt or a coat gives the knee less room */ * max(-1, min(1, 2.6 * sin(t * (.07 + .05 * fr(seed * 5.3)) + seed * 40))) * (.65 + .35 * fr(seed * 3.9))
  const shift = walk ? .020 * sin(TAU * ph - .3) : .036 * side + .005 * sin(t * .9 + seed * 9), yawP = walk ? -.09 * c1 * w : .09 * sin(seed * 31), roll = walk ? .045 * s1 * w : .072 * side
  for (let k = 0; k < 2; k++) { const A = ankle[k], sg = k ? -1 : 1
    if (walk) { pitch[k] = foot(fr(ph + k * .5), L, A); A[0] = sg * (.078 + .012 * p.wide) } else { const free = max(0, -side * sg); pitch[k] = 0; A[0] = sg * (.092 + .022 * fr(seed * 7) + .028 * free); A[1] = J.ankle; A[2] = sg * (fr(seed * 13) - .5) * .06 + (p.skirt ? .02 : .085) * free * (.6 + .4 * fr(seed * 19)) } }
  let drop = (walk ? .012 + .022 * w * (.5 + .5 * cos(2 * TAU * ph)) : .006) + max(0, p.stoop - .06) * .12 /* old knees stay a little bent */
  // no leg is longer than it is
  for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1, q = fr(ph + k * .5); if (walk && q > DUTY + .02 && q < .97) continue; const dz = ankle[k][2], dx = ankle[k][0] - sg * J.hipX - shift, max_ = (a_ + b_) * .9985, top = ankle[k][1] + sqrt(max(.2, max_ * max_ - dz * dz - dx * dx)); drop = max(drop, J.hip + sg * J.hipX * sin(roll) - top) }
  set(B[PELVIS], ROOT, [shift, .95 - drop, p.stoop * -.04], MID, p.stoop * .25, yawP, roll)
  // legs: hip and ankle are given, the knee goes where it must, forward
  for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1, H = hip[k], A = ankle[k]; { const c = cos(yawP), s = sin(yawP); H[0] = shift + sg * J.hipX * c; H[2] = -sg * J.hipX * s + p.stoop * -.04; H[1] = .95 - drop + (J.hip - .95) + sg * J.hipX * sin(roll) }
    const dx = A[0] - H[0], dy = A[1] - H[1], dz = A[2] - H[2], gam = atan2(dx, -dy), down = hypot(dx, dy), d = max(.3, min(a_ + b_ - 1e-4, hypot(down, dz))), th = atan2(dz, down) + acos(min(1, (a_ * a_ + d * d - b_ * b_) / (2 * a_ * d))), kd = a_ * cos(th), kf = a_ * sin(th), sn = atan2(dz - kf, down - kd)
    knee[0] = H[0] + sin(gam) * kd; knee[1] = H[1] - cos(gam) * kd; knee[2] = H[2] + kf; set(B[THIGH[k]], ROOT, H, HIPS[k], -th, 0, gam); set(B[SHIN[k]], ROOT, knee, KNEES[k], -sn, 0, gam)
    tmp[0] = knee[0] + sin(gam) * b_ * cos(sn); tmp[1] = knee[1] - cos(gam) * b_ * cos(sn); tmp[2] = knee[2] + b_ * sin(sn); set(B[FOOT[k]], ROOT, tmp, ANK[k], -pitch[k], sg * (.09 + (walk ? 0 : .26 * max(0, -side * sg)))); bend[2 + k] = max(0, th - sn) }
  // shoulders turn against the hips
  const lean = p.stoop + (walk ? .045 * w : .0), breathe = sin(t * 1.6 + seed * 20) * .006, talk = act === 'talk' ? max(0, sin(t * .55 + seed * 6.28)) : 0
  at(B[PELVIS], WAIST[0], WAIST[1], WAIST[2], tmp); set(Q, B[PELVIS], WAIST, WAIST, lean + breathe + talk * .02 * sin(t * 3), -yawP * 1.9, -roll * (walk ? .8 : 1.55) /* the shoulders tip against the hips */); B[CHEST].set(Q)
  set(REL, ID, WAIST, WAIST, lean + breathe, -yawP * 1.9, -roll * (walk ? .8 : 1.55))
  // head level and looking where it likes
  at(B[CHEST], 0, J.neck, -.01, tmp); const R0 = ROOT; { const sc = p.scale; const dx = tmp[0] - R0[3], dy = tmp[1] - R0[7], dz = tmp[2] - R0[11], c = cos(p.yaw), s = sin(p.yaw); tmp[0] = (dx * c - dz * s) / sc; tmp[1] = dy / sc; tmp[2] = (dx * s + dz * c) / sc }
  const phone = act === 'phone', nod = p.nod + (phone ? .50 : 0) + p.stoop * -.1 + (talk ? .05 * sin(t * 4.3) : 0), look = p.look + (phone ? 0 : (walk ? .24 : .62) * max(-1, min(1, 2.2 * sin(seed * 70 + t * .31) * sin(t * .13 + seed * 5)))) /* one who stands looks about, and holds it */
  set(B[HEAD], ROOT, tmp, NECK, nod, look, walk ? -.01 * s1 : .03 * sin(seed * 50), p.head)
  // arms: swinging against the legs, or busy
  const held = walk || act === 'phone' ? null : standing(p)
  for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1, mine = k === p.side
    if (held && !(act === 'talk' && (mine || held[0] === 'folded' && talk > .05)) && !(act === 'bag' && k === 0) && !(p.satchel && k === 0 && !p.rest)) { const H = rest(held[k], k, sg, p, sin(t * .41 + k * 2 + seed * 9)); if (H[4]) { H[0] = onHips(H[0], REL) } bend[k] = reach(k, sg, H[0], H[1], H[2], H[3], .004 * sin(t * 1.6 + seed * 20)); at(B[HAND[k]], WRI[k][0], WRI[k][1], WRI[k][2], W[k]); continue }
    let fwd = walk ? (k ? c1 : -c1) * .34 * w * (.75 + .5 * fr(seed * 11)) * (1 - 2.5 * max(0, p.stoop - .06)) + .03 : .02 + .02 * sin(t * .7 + k + seed), el = walk ? .24 + .42 * max(0, fwd) : .22 + .14 * fr(seed * 3 + k), out_ = .012 + .032 * p.wide, twist = .10 + .05 * fr(seed * 7.7), turn = .30 + .14 * fr(seed * 7.7), inw = .03, wrist = 0
    if (act === 'phone' && k === 1) { fwd = .30; el = 1.62; out_ = .05; twist = .55; wrist = -.15 } else if (act === 'phone' && !walk) { fwd = .03; el = .2 }
    if (act === 'bag' && k === 0) { fwd *= .25; el = .06; out_ = .15 }
    if (act === 'satchel' && k === 0) { fwd *= .4; out_ = .14 }
    if (act === 'talk' && mine) { const g = talk; fwd = .05 + .38 * g + .06 * sin(t * 3.1 + seed) * g; el = .2 + 1.25 * g + .18 * sin(t * 4.7) * g; twist = .25 * g + .2 * sin(t * 2.3) * g; out_ = .11 }
    if (act === 'wait' && fr(seed * 17) < .4) { fwd = -.05; el = .55; inw = -.25; out_ = .12 }
    const busy = wrist || mine && (act === 'talk' || act === 'lead' || act === 'led') || act === 'phone' || act === 'behind' || act === 'umbrella' && k || act === 'pole' && !k
    set(B[UARM[k]], B[CHEST], SHO[k], SHO[k], -fwd, -sg * twist * .5, sg * out_); set(B[FARM[k]], B[UARM[k]], ELB[k], ELB[k], -el, -sg * twist, -sg * inw); set(B[HAND[k]], B[FARM[k]], WRI[k], WRI[k], -wrist - .05, busy ? 0 : -sg * turn, 0); bend[k] = el
    at(B[HAND[k]], WRI[k][0], WRI[k][1], WRI[k][2], W[k]) }
  // what hangs from a hand keeps upright
  for (let k = 0; k < 2; k++) { const h = W[k], c = cos(p.yaw), s = sin(p.yaw), sc = p.scale, dx = h[0] - ROOT[3], dy = h[1] - ROOT[7], dz = h[2] - ROOT[11]; tmp[0] = (dx * c - dz * s) / sc; tmp[1] = dy / sc; tmp[2] = (dx * s + dz * c) / sc; set(B[HANG[k]], ROOT, tmp, WRI[k], walk ? .10 * s1 * (k ? -1 : 1) : 0, 0, 0) }
  B[3].set(B[CHEST])
  for (let i = 0; i < BONES; i++) out.set(B[i], o + i * 12)
}

