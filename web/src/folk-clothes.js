// Clothes as shapes (brought over from the Ningbo city, modern ones only): each outfit is a garment over hips and chest, two sleeves, two legs or a skirt, hands and shoes. Heads with their hair, and the things people carry, are parts of their own.
import { J, build, ring, head, hair, curtain, tail, bun, hand, shoe, skull, ss, lerp, locks, LOCK, TRIM, HANGS, PELVIS, CHEST, HEAD, THIGH, SHIN, FOOT, UARM, FARM, HAND, HANG, SKIN, TOP, LEG, HAIR, SHOE, BAG, INNER, STRAW, DARK, SOLE, COTTON, DENIM, NYLON, LEATHER, WOOL, SILK, REED, FLESH, STRAND, ZIPPER, ZIP, BUTTONS, KNOTS, POUCH, QUILT, CROTCH, TEE, STRAP, CURL, hairline } from './folk-body.js'
const { hypot, PI, sin, cos, abs, max, min, pow, round } = Math, one = b => [b, b, 0]
// half width, front and back of a bare man and woman at heights up the trunk
const AT = [.84, .90, .97, 1.04, 1.12, 1.20, 1.27, 1.33, 1.375, 1.412, 1.436, 1.458]
const MAN = [[.150, .092, .105], [.163, .100, .122], [.158, .098, .112], [.142, .095, .092], [.145, .100, .094], [.158, .112, .102], [.170, .118, .108], [.178, .112, .106], [.186, .099, .100], [.178, .082, .092], [.136, .069, .081], [.082, .056, .066]]
const WOMAN = [[.152, .086, .112], [.170, .094, .128], [.158, .092, .110], [.124, .080, .076], [.126, .092, .078], [.138, .122, .088], [.146, .126, .092], [.152, .102, .092], [.160, .085, .086], [.153, .071, .079], [.116, .060, .070], [.071, .050, .058]]
const bone = y => y < .99 ? one(PELVIS) : y < 1.16 ? [PELVIS, CHEST, ss(.99, 1.16, y)] : one(CHEST)
// The shoulder reads as one surface: the trunk slopes up the trapezius to the neck, and the top of the sleeve carries that line on over the deltoid, its inner side sunk in the trunk.
// E: half width over both shoulders at heights (a man); the sleeve and the trunk take the same bones at the same place, so nothing opens when the arm swings
const E = [[1.28, 0], [1.33, .188], [1.38, .196], [1.41, .188], [1.43, .170], [1.452, .134], [1.468, .094], [1.478, .062]]
const over = y => { let i = 1; while (i < E.length - 1 && E[i][0] < y) i++; const A = E[i - 1], B = E[i]; return lerp(A[1], B[1], max(0, min(1, (y - A[0]) / (B[0] - A[0])))) }
const carried = (x, y) => (.85 * ss(.115, .232, abs(x))) * ss(1.215, 1.34, y) * (1 - .35 * ss(1.40, 1.46, y)) /* how much of a spot on the shoulder goes with the upper arm: spread over 10 cm */
function shoulders(m, a0, a1, R, sex, more) {
  const wide = y => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const A = R[i], B = R[i + 1]; return lerp(A.rx, B.rx, max(0, min(1, (y - A.y) / (B.y - A.y || 1)))) }
  m.warp(a0, a1, v => { const Y = v[1] + (sex ? .008 : 0); if (Y < 1.20 || Y > 1.48) return
    const w = wide(v[1]), to = over(Y); if (to > 0) { const T = (to + more * ss(1.48, 1.40, Y)) * (sex ? .915 : 1); if (T > w) v[0] *= 1 + (T / w - 1) * ss(.35, 1, abs(v[0]) / w) }
    /* the fold under the arm is in its own shade */
    v[6] *= 1 - .22 * ss(.12, .17, abs(v[0])) * ss(1.205, 1.245, Y) * ss(1.30, 1.26, Y)
    const q = carried(v[0], Y); if (q > .001 && v[3] === CHEST && v[4] === CHEST) { v[4] = UARM[v[0] > 0 ? 0 : 1]; v[5] = q } })
}
// the trunk of a garment from its hem to its collar. ease: how far it stands off the body; box: how straight it falls
function trunk(m, B, { hem = .90, ease = .010, box = 0, slot = TOP, fab = COTTON, mark = 0, puff = 0, sex = 0, join = false, rumple = .0035, stand = 0, delt = 0 }) {
  const R = [], at = i => [B[i][0] + ease, B[i][1] + ease, B[i][2] + ease], wide = [max(B[1][0], B[6][0] * (sex ? .92 : .93)), B[5][1], B[1][2] * .92]
  for (let i = 0; i < AT.length; i++) { const y = AT[i]; if (y < hem - .005) continue; let [w, f, b] = at(i); const k = box * ss(1.36, 1.15, y); w = lerp(w, max(w, wide[0] + ease), k); f = lerp(f, max(f, wide[1] * .86 + ease), k); b = lerp(b, max(b, wide[2] * .86 + ease), k); if (puff && y < 1.42) { const q = puff * (.55 + .45 * (i % 2 ? 1 : -.2)); w += q; f += q; b += q } R.push(ring(y, 0, 0, w, f, b, bone(y), y < .93 && !join ? .85 : 1, 2.4)) }
  const h = R[0]; if (hem < h.y - .005) R.unshift(ring(hem, 0, 0, h.rx * 1.01, h.f, h.b, h.k, .8, 2.4)); else h.y = hem
  /* the hem of an open coat stands off the hips and shows its edge */
  if (stand) { R[0].rx += stand; R[0].f += stand; R[0].b += stand; R[1].rx += stand * .3; R[1].f += stand * .3; R[1].b += stand * .3 }
  const z = R[0]; if (!join) R.unshift(ring(z.y + .022, 0, 0, z.rx * .86, z.f * .83, z.b * .83, z.k, .1), ring(z.y - .003, 0, 0, z.rx * .97, z.f * .96, z.b * .96, z.k, .3, 2.4, 1), ring(z.y - .002, 0, 0, z.rx * 1.015, z.f * 1.02, z.b * 1.02, z.k, .7, 2.4, 1))
  R.push(ring(1.476, 0, -.008, .050, .042, .048, one(CHEST), .6))
  const a = m.at()
  // cloth gathers above the waist and under the arms
  m.loft(R, slot, fab, [32, 10, 6], mark, (y, t) => rumple * (sin(y * 83 + 2.3 * sin(t * 2 + 1)) * sin(t * 3 + y * 31) * ss(1.20, 1.10, y) * (join ? ss(1.05, 1.11, y) : 1) + .5 * sin(y * 67 - abs(sin(t)) * 6) * ss(.6, 1, abs(sin(t))) * ss(1.34, 1.24, y) * (join ? ss(1.05, 1.11, y) : 1)), [[1.22, 1.48, .014]])
  if (m.lod < 2) shoulders(m, a, m.at(), R, sex, delt + puff + max(0, ease - .012))
  return [a, m.at(), R[0], join ? R : R.slice(3)]
}
// a raised strip lying on the front of a garment along [x, y] points: a placket, a zip, the flap of a pocket, a lapel
function strip(m, R, pts, { w = .012, lift = .006, slot = TOP, fab = COTTON, mark = 0 } = {}) {
  if (m.lod) return
  const on = (x, y, out) => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const A = R[i], B = R[i + 1], t = max(0, min(1, (y - A.y) / (B.y - A.y))), rx = lerp(A.rx, B.rx, t), f = lerp(A.f, B.f, t); return [x, y, f * pow(max(.02, 1 - pow(min(1, abs(x) / rx), 2.4)), 1 / 2.4) + out, ...bone(y)] }
  const P = []; for (let i = 0; i + 1 < pts.length; i++) { const A = pts[i], B = pts[i + 1], n = max(1, Math.ceil(hypot(B[0] - A[0], B[1] - A[1]) / .028)); for (let j = 0; j < n; j++) P.push([0, 1, 2].map(q => lerp(A[q] ?? w, B[q] ?? w, j / n))) } const E = pts.at(-1); P.push([E[0], E[1], E[2] ?? w])
  m.sheet(P.map(([x, y, h], j) => { const A = P[max(0, j - 1)], B = P[min(P.length - 1, j + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = hypot(dx, dy) || 1, ux = dy / l * h, uy = -dx / l * h; return [[...on(x - ux, y - uy, -.004), .45], [...on(x - ux, y - uy, lift), .9], [...on(x + ux, y + uy, lift), 1], [...on(x + ux, y + uy, -.004), .6]] }), slot, fab, mark, false)
}
// a collar round the neck, open a little in front: it has a thickness, and its points (if any) lie down on the chest
function collar(m, { y = 1.452, h = .032, r = .058, open = .5, slot = TOP, fab = COTTON, lie = .01, point = 0 }) {
  if (m.lod === 2) return; const n = m.lod ? 9 : 28, row = (yy, rr, o, pt = 0, op = 1) => Array.from({ length: n }, (_, i) => { const t = open * o + i / (n - 1) * (2 * PI - 2 * open * o), e = max(0, cos(t)) ** 6; return [sin(t) * (rr + pt * e * .25) * 1.06, yy - .022 * max(0, cos(t)) - pt * e, -.008 + cos(t) * (rr + pt * e * .75), CHEST, CHEST, 0, op] })
  m.sheet([row(y - .008, r + .006, 1), row(y + h, r - .002, 1, 0, .8), row(y + h + .006, r + lie * .5 + .003, 1.1), row(y + h * .3, r + lie + .014, 1.25, point), row(y + h * .3 - .008, r + lie + .010, 1.25, point, .35)], slot, fab, 0, false)
}
function sleeve(m, side, { to = J.wrist + .012, r = 1, slot = TOP, fab = COTTON, cuff = 0, sex = 0, into }) {
  const s = side ? -1 : 1, x = y => s * (y > J.elbow ? lerp(J.elbowX, J.shX + .012, (y - J.elbow) / (J.sh - J.elbow)) : lerp(J.wristX, J.elbowX, (y - J.wrist) / (J.elbow - J.wrist))), U = UARM[side], F = FARM[side], w = sex ? .88 : 1
  const R = [], add = (y, rx, f, b, k, o = 1) => y > to + .025 && R.push(ring(y, x(y), -.010 * ss(J.wrist, J.elbow, y), rx * r * w, f * r * w, b * r * w, k, o))
  const cap = (y, cx, rx, rz, k, o) => R.push(ring(sex ? y - .008 : y, s * cx * (sex ? .935 : 1), -.010, rx * w, rz * r * w, rz * r * w, k, o))
  const g = min(1, r); cap(1.447, .128, .008, .012, one(U), .9); cap(1.434, .146, .028 * g, .028, one(U), .95); cap(1.414, .161, .040 * g, .040, one(U), 1); cap(1.388, .172, .047 * g, .048, one(U), 1); cap(1.355, .180, .051 * r, .053, one(U), 1); cap(1.318, .187, .050 * r, .054, one(U), .97); add(1.27, .049, .054, .054, one(U), .95); add(1.20, .042, .050, .050, one(U)); add(1.14, .042, .047, .049, [U, F, .15]); add(1.11, .041, .045, .049, [U, F, .5]); add(1.08, .041, .046, .046, [U, F, .85]); add(1.02, .040, .045, .043, one(F))
  const E = [[.95, .036, .040], [.88, .030, .037], [.855, .029, .036]].filter(e => e[0] > to + .02); for (const e of E) add(e[0], e[1], e[2], e[2], one(F))
  const k = one(to < J.elbow - .04 ? F : U), last = to > 1.0 ? [.046, .050] : cuff ? [.036 + cuff, .042 + cuff] : [.033, .040], c = (y, q, o) => ring(y, x(to), -.004, last[0] * r * w * q, last[1] * r * w * q, last[1] * r * w * q, k, o, 2, 1)
  /* the cuff is a band of its own, a step out from the sleeve, open at the end */
  if (m.lod === 0) R.push(c(to + .040, .97, .7), c(to + .036, cuff ? 1.04 : 1.10, 1))
  R.push(c(to + .002, cuff ? 1.04 : 1.10, 1), c(to - .002, 1.06, .85), c(to + .004, .86, .35), c(to + .03, .66, .2))
  const a0 = m.at(); m.loft(R, slot, fab, [18, 7, 5], 1 + side, null, [[1.20, 1.39, .016], [1.03, 1.19, .016], [to, .99, .022]])
  /* up in the shoulder it goes with the trunk round it, and by the armpit wholly with the arm */
  if (m.lod < 2) m.warp(a0, m.at(), v => { const Y = v[1] + (sex ? .008 : 0); if (Y <= 1.215) return; v[3] = CHEST; v[4] = U; v[5] = lerp(carried(v[0], Y), 1, ss(1.37, 1.265, Y)) })
  if (into) m.weld(a0, m.at(), ...into, 1.28, 1.48, (x, y) => ss(.232, .165, abs(x)) * ss(1.28, 1.345, y - (sex ? -.008 : 0))) /* lit as the trunk is where they join, as itself out on the arm */
  // a short sleeve leaves the arm bare
  if (to > .88) { const B = []; const add2 = (y, r_, k) => B.push(ring(y, x(y), -.006, r_ * w, r_ * w * 1.1, r_ * w * 1.1, k)); if (to <= .95) { add2(.93, .026, one(F)) } else { if (to > J.elbow) { add2(1.24, .034, one(U)); add2(1.14, .032, [U, F, .15]); add2(1.11, .031, [U, F, .5]); add2(1.07, .034, [U, F, .9]) } else add2(to + .03, .034, one(F)); add2(Math.min(1.01, to - .02), .033, one(F)); add2(.93, .026, one(F)) } add2(.865, .020, one(F)); add2(.845, .019, [F, HAND[side], .6]); m.loft(B, SKIN, FLESH, [10, 6, 4]) }
}
function leg(m, side, { from = .93, to = .075, r = 1, slot = LEG, fab = COTTON, wide = 0, sex = 0, skin = false, hem = 0 }) {
  const s = side ? -1 : 1, x = s * J.hipX, P = PELVIS, Th = THIGH[side], S = SHIN[side], R = []
  const add = (y, rx, f, b, k, o = 1, dz = 0, dx = 0) => { if (y <= from && y >= to) R.push(ring(y, x + s * dx, dz, rx * r * 1.05, f * r * 1.05, b * r * 1.05, k, o, 2, y > .58 || y < .24)) }
  if (skin) { add(.74, .070, .074, .082, [P, Th, .75], .5); add(.68, .068, .070, .074, one(Th), .55); add(.62, .062, .064, .066, one(Th), .6); add(.54, .046, .052, .046, [Th, S, .15]); add(.50, .044, .052, .042, [Th, S, .5]); add(.45, .042, .044, .048, [Th, S, .9]); add(.37, .046, .040, .062, one(S), 1, -.004); add(.28, .040, .036, .052, one(S), 1, -.006); add(.18, .028, .028, .032, one(S), 1, -.008); add(.11, .026, .028, .030, one(S), 1, -.008); add(.075, .030, .034, .032, [S, FOOT[side], .5]); m.loft(R, SKIN, FLESH, [12, 6, 4]); return }
  const w = wide, k = sex ? .94 : 1
  add(.975, .060, .072, .085, one(P), .8, -.004, -.006); add(.93, .080 * k, .088, .105, [P, Th, .3], .7, -.008, -.002); add(.86, .084 * k, .090, .100, [P, Th, .7], .6, -.006, -.001); add(.80, .081 * k, .086, .088, one(Th), .72, -.002); add(.70, .070 * k + w * .3, .076 + w * .3, .074 + w * .3, one(Th), .92); add(.58, .058 + w * .5, .063 + w * .5, .056 + w * .5, [Th, S, .1]); add(.53, .054 + w * .6, .060 + w * .6, .052 + w * .6, [Th, S, .3]); add(.50, .053 + w * .6, .060 + w * .6, .050 + w * .6, [Th, S, .5]); add(.47, .052 + w * .6, .056 + w * .6, .052 + w * .6, [Th, S, .75]); add(.42, .050 + w * .7, .050 + w * .7, .058 + w * .7, one(S)); add(.34, .050 + w * .8, .050 + w * .8, .060 + w * .8, one(S)); add(.24, .046 + w * .8, .048 + w * .8, .052 + w * .8, one(S))
  if (to < .16) { add(.17, .044 + w * .9, .050 + w, .048 + w, one(S)); add(.125, .046 + w, .058 + w, .050 + w, one(S), 1, .002); add(.105, .044 + w, .056 + w, .050 + w, [S, FOOT[side], .2], .92); R.push(ring(to, x, .004, (.047 + w) * r, (.064 + w) * r, (.055 + w) * r, [S, FOOT[side], .35], .85, 2, 1), ring(to + .004, x, .004, .032, .036, .034, one(S), .25)) }
  else { const A = R.at(-1), c = (y, q, o) => ring(y, A.x, A.z, A.rx * q, A.f * q, A.b * q, A.k, o, 2, 1); R.push(c(to + .030, 1.0, .9), c(to + .027, 1.06, 1), c(to, 1.07, .9), c(to + .004, .9, .35), c(to + .05, .72, .2)) }
  R.unshift(ring(from + .02, x - s * .02, -.004, .02, .02, .02, one(P), .5))
  /* what a coat hangs over is in its shade */
  if (hem) for (const q of R) q.o *= 1 - .55 * ss(hem - .09, hem + .01, q.y)
  if (hem && hem < .8) for (const q of R) if (q.y > hem + .02) { q.f *= .66; q.b *= .86; q.rx *= .86 } /* under a long coat the thighs keep inside it */
  if (hem && hem < .8) for (const q of R) if (q.y > hem - .1 && q.y <= hem + .02) q.f *= .84
  m.loft(R, slot, fab, [20, 8, 5], 3 + side, null, [[.40, .60, .017], [to, .24, .016], [.72, .90, .028]])
}
// the seat of the trousers, under whatever hangs over it
function seat(m, B, { slot = LEG, fab = COTTON, ease = .006, top = 1.04, hem = 0 }) {
  const R = [ring(.79, 0, -.004, .03, .03, .03, one(PELVIS), .4), ring(.825, 0, -.006, .085, .048, .085, one(PELVIS), .5)]; for (let i = 0; i < 4; i++) { const y = AT[i] > top ? top : AT[i], in_ = y > 1 ? .016 : y > .95 ? .004 : 0; R.push(ring(y, 0, 0, B[i][0] + ease - in_, B[i][1] + ease - in_ - (y < .93 ? .022 : .008), B[i][2] + ease - in_, one(PELVIS), y < .9 ? .65 : .85, 2.2)) }
  R.push(ring(top + .01, 0, 0, B[3][0] * .8, B[3][1] * .7, B[3][2] * .7, one(PELVIS), .4)); if (hem) for (const q of R) q.o *= 1 - .5 * ss(hem - .09, hem + .01, q.y); if (hem && hem < .8) for (const q of R) { q.f *= .66; q.b *= .9; q.rx *= .9 } m.loft(R, slot, fab, [22, 8, 6], CROTCH)
}
// cloth that hangs from the waist or the shoulders and follows the thighs a little on each side
function skirt(m, B, { from = 1.04, to = .48, flare = .06, slot = LEG, fab = COTTON, pleat = 0, mark = 0, front = 1, ease = .004, join }) {
  // joined: it goes on from the last ring of what is above it, point for point
  const n = (join ? [32, 10, 6] : [56, 14, 8])[m.lod], h = [13, 4, 2][m.lod], rows = []
  const i0 = from > 1.1 ? 5 : 3, W = (y) => { if (y >= AT[1]) { let i = 1; while (i < AT.length - 1 && AT[i + 1] < y) i++; const t = max(0, min(1, (y - AT[i]) / (AT[i + 1] - AT[i]))); return [0, 1, 2].map(q => lerp(B[i][q], B[i + 1][q], t)) } const t = (AT[1] - y) / (AT[1] - to); return [B[1][0] + flare * t, B[1][1] + flare * t * front, B[1][2] + flare * t * .5] }
  for (let j = join ? 0 : -1; j <= h + 1; j++) { const u = max(0, min(1, j / h)), y = j < 0 ? from + .008 : j > h ? to + .03 : lerp(from, to, u), [w, f, b] = W(max(y, to)), e = j < 0 ? .002 : ease + (.012 - ease * .4) * ss(0, .3, u), inn = j < 0 ? .9 : j > h ? .86 : 1, near = join ? ss(from - .18, from, y) : 0, J_ = (own, i) => lerp(own, join?.[i] ?? own, near)
    const W_ = J_(w + e, 'rx'), Fz = J_(f * (y < .9 ? front : 1) + e, 'f'), Bz = J_(b + e, 'b'), q = join ? 2.4 : 2.3
    rows.push(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, sn = sin(t), c = cos(t), k = pow(pow(abs(sn), q) + pow(abs(c), q), -1 / q), p = 1 + pleat * ss(.1, .6, u) * sin(t * 14) + .045 * ss(.15, .9, u) * sin(t * 9 + 1) * sin(t * 4), x = sn * W_ * k * inn * p, z = c * (c > 0 ? Fz : Bz) * k * inn * p; return [x, y, z, ...bone(y), j > h ? .3 : lerp(1, .82, u)] })) }
  const a = m.at()
  m.sheet(rows.reverse(), slot + HANGS, fab, mark) // bottom row first, so that the cloth faces outwards like the trunk it joins
  return [a, m.at()]
}
// top, what is below, shoes, the cloth of each
function dress(m, o) {
  const delt = { down: .016, jacket: .004, hoodie: .004, coat: .004, suit: .004, shirt: -.003, tee: -.003, dress: -.004 }[o.top] ?? 0, sex = o.sex || 0, B = sex ? WOMAN : MAN, ft = o.ft ?? COTTON, fb = o.fb ?? COTTON, top = o.top
  let body
  const legs = o.bottom === 'trousers', shorts = o.bottom === 'shorts'
  // one garment to the ankles, or to the knee: trunk and skirt meet ring to ring and are lit as one
  const whole = (t, k) => { const A = trunk(m, B, { ...t, join: true, sex, delt }), C = skirt(m, B, { ...k, join: A[2], slot: TOP, fab: t.fab, mark: t.mark, ease: t.ease ?? .01 }); m.meet(A[0], A[1], C[0], C[1]); return A }
  // hem: where a coat ends, to shade what is under it
  let under = 0
  const zip = (y0, y1, lift) => { strip(m, body[3], [[0, y0], [0, y1]], { w: .0026, lift: lift + .0015, slot: DARK, fab: LEATHER, mark: ZIPPER }); for (const x of [-.0065, .0065]) strip(m, body[3], [[x, y0], [x, y1]], { w: .0038, lift: lift - .0015, fab: ft, mark: ZIP }); strip(m, body[3], [[0, y1 - .002], [.004, y1 - .045]], { w: .003, lift: lift + .004, slot: DARK, fab: LEATHER, mark: ZIPPER }) }
  // the welt of a slanting pocket and the flap of a flat one
  const welt = (x0, y0, x1, y1, mark, fab, lift = .006) => { for (const s of [-1, 1]) strip(m, body[3], [[s * x0, y0], [s * x1, y1]], { w: .0065, lift, fab, mark }) }
  const flap = (x, y, w, mark, lift = .006) => strip(m, body[3], [[x - w, y], [x + w, y]], { w: .012, lift, fab: ft, mark })
  if (top === 'jacket') { under = .93; body = trunk(m, B, { hem: .93, ease: .016, box: .7, fab: ft, mark: ZIP, sex, delt, stand: .011 }); collar(m, { fab: ft, open: .42, h: .036, r: .061, lie: .016, point: .018 }); zip(.945, 1.385, .005); welt(.075, 1.115, .118, 1.01, ZIP, ft) }
  if (top === 'coat') { under = .66; body = whole({ hem: 1.04, ease: .018, box: .5, fab: ft, mark: BUTTONS }, { from: 1.04, to: .66, flare: .026 }); collar(m, { fab: ft, open: .62, h: .03, r: .064, lie: .03, point: .045 }); strip(m, body[3], [[.012, 1.05], [.012, 1.32]], { w: .016, fab: ft, mark: BUTTONS }); for (const s of [-1, 1]) strip(m, body[3], [[s * .052, 1.425, .012], [s * .058, 1.34, .024], [s * .012, 1.21, .006]], { lift: .009, fab: ft, mark: BUTTONS }); welt(.07, 1.09, .12, 1.055, BUTTONS, ft) }
  if (top === 'down') { under = .88; body = trunk(m, B, { hem: .88, ease: .016, box: .9, puff: .012, fab: NYLON, mark: QUILT, sex, delt, stand: .008 }); collar(m, { fab: NYLON, open: .25, h: .064, r: .068, lie: .006 }); zip(.895, 1.43, .012); welt(.085, 1.10, .13, .985, QUILT, NYLON, .010) }
  if (top === 'hoodie') { under = .93; body = trunk(m, B, { hem: .93, ease: .018, box: .75, fab: WOOL, mark: POUCH, sex, delt, stand: -.008 /* a ribbed band draws the hem in */ }); collar(m, { fab: WOOL, open: .5, h: .02, r: .064, lie: .025 })
    m.loft([ring(1.295, 0, -.122, .012, .008, .008, one(CHEST), .6), ring(1.305, 0, -.122, .050, .022, .024, one(CHEST), .65), ring(1.335, 0, -.121, .082, .031, .037, one(CHEST), .75), ring(1.39, 0, -.110, .104, .04, .052, one(CHEST), .9), ring(1.45, 0, -.085, .09, .035, .05, one(CHEST)), ring(1.475, 0, -.06, .05, .02, .03, one(CHEST), .7)], TOP, WOOL, [24, 8, 5], 0, (y, t) => (.006 * sin(t * 5 + y * 40) - .012 * Math.exp(-(((t - PI) / .22) ** 2))) * ss(1.29, 1.36, y)) }
  if (top === 'shirt' || top === 'tee') { const tucked = o.bottom === 'skirt'; body = trunk(m, B, { hem: tucked ? 1.035 : .97, ease: tucked ? .006 : .009, box: top === 'tee' ? .5 : .25, fab: ft, mark: top === 'tee' ? TEE : BUTTONS, sex, delt, stand: tucked ? 0 : .006 }); if (!tucked) under = .97
    if (top === 'shirt') { collar(m, { fab: ft, open: .3, h: .022, r: .058, lie: .016, point: .034 }); strip(m, body[3], [[0, tucked ? 1.05 : .985], [0, 1.385]], { w: .014, lift: .0055, fab: ft, mark: BUTTONS }) } else collar(m, { fab: ft, open: 0, h: .006, r: .059, lie: .004 }) }
  if (top === 'suit') { under = .89; body = trunk(m, B, { hem: .89, ease: .014, box: .55, fab: ft, mark: BUTTONS, sex, delt, stand: .008 }); collar(m, { fab: ft, open: .28, h: .03, r: .061, lie: .02, point: .012 })
    strip(m, body[3], [[.012, .90], [.012, 1.20]], { w: .014, lift: .0055, fab: ft, mark: BUTTONS })
    for (const s of [-1, 1]) strip(m, body[3], [[s * .050, 1.432, .010], [s * .068, 1.35, .024], [s * .010, 1.20, .004]], { lift: .0085, fab: ft, mark: BUTTONS }); welt(.055, .995, .122, .99, BUTTONS, ft); strip(m, body[3], [[.058, 1.285], [.108, 1.295]], { w: .006, fab: ft, mark: BUTTONS }) }
  if (top === 'dress') { body = whole({ hem: 1.04, ease: .007, fab: ft }, { from: 1.04, to: .46, flare: .085, pleat: .03 }); collar(m, { fab: ft, open: 0, h: .006, r: .060, lie: .004 }); if (m.lod === 0) m.loft(body[3].filter(r => r.y > 1.02 && r.y < 1.09).slice(0, 1).flatMap(r => [-.016, -.012, .012, .016].map((d, i) => ring(1.055 + d, 0, 0, r.rx + (i % 3 ? .007 : .001), r.f + (i % 3 ? .007 : .001), r.b + (i % 3 ? .007 : .001), r.k, .9, 2.4, 1))), TOP, SILK, [32, 0, 0]) /* a sash at the waist */ }
  const short = top === 'dress' || top === 'tee'
  for (const side of [0, 1]) {
    sleeve(m, side, { sex, into: body.slice(0, 2), fab: top === 'down' ? NYLON : top === 'hoodie' ? WOOL : ft, to: short ? (top === 'dress' ? 1.25 : 1.19) : J.wrist + .012, r: top === 'down' ? 1.34 : top === 'shirt' || short ? .93 : 1.08 })
    hand(m, side, sex)
    if (legs) leg(m, side, { sex, fab: fb, hem: under, wide: fb === DENIM ? 0 : .006, to: .072 })
    else if (shorts) { const k = one(SHIN[side]), x = (side ? -1 : 1) * J.hipX
      leg(m, side, { skin: true, from: .75 /* well up inside even the shortest pair, or the leg ends in mid-air below the hem */, r: .9 /* thinner up inside, or it comes through the cloth when the knee bends */ }); leg(m, side, { sex, fab: fb, to: o.len || .55, wide: .018, hem: under })
      m.loft([ring(.085, x, 0, .031, .035, .034, k), ring(.135, x, -.003, .031, .033, .035, k), ring(.139, x, -.003, .025, .027, .028, k, .5)], INNER, COTTON, [12, 6, 0]) }   /* a sock */
    else leg(m, side, { skin: true, from: .56 })
    shoe(m, side, o.shoe || 'leather', sex)
  }
  if (legs || shorts) seat(m, B, { fab: fb, hem: under }); if (o.bottom === 'skirt') { seat(m, B, { slot: LEG, fab: fb, top: 1.05 }); skirt(m, B, { from: 1.05, to: o.len || .50, flare: o.flare ?? .045, fab: fb, pleat: o.pleat || 0 }) }
}
const D = o => m => dress(m, o)
// the strap of a rucksack: a padded band, rounded and bound at its edges, over the shoulder and down the chest; a plastic slider, then thin webbing under the arm and back to the bag
function strap(m, s, B) {
  const Y = AT, at = y => { let i = 0; while (i < Y.length - 2 && Y[i + 1] < y) i++; const t = (y - Y[i]) / (Y[i + 1] - Y[i]); /* clear of a padded jacket, or the strap sinks into it and comes out in rags */
    return [0, 1].map(q => .018 + max(lerp(B[i][q], B[i + 1][q], t), q && y > 1.08 && y < 1.34 ? B[5][1] * .86 : 0)) }
  const front = (x, y) => { const [w, f] = at(y); return f * pow(max(.02, 1 - pow(min(1, x / w), 2.4)), 1 / 2.4) }, thin = B === WOMAN
  /* x y z, the way out of the cloth, half width, half thickness */
  let P = [[.066, 1.355, -.150, 0, .2, -1, .022, .006], [.078, 1.425, -.108, 0, .7, -.7, .025, .008], [.090, 1.473, -.040, .1, 1, -.1, .026, .008], [.098, 1.466, .030, .15, .9, .45, .025, .008], [.102, 1.408, 0, .15, .35, .9, .024, .0085], [.106, 1.335, 0, .2, .1, 1, .024, .0085], [.112, 1.255, 0, .3, 0, 1, .022, .0075], [.124, 1.19, 0, .4, -.05, .9, .016, .005], [.136, 1.165, 0, .45, -.05, .9, .0085, .0018], [.166, 1.10, .050, 1, 0, .5, .0085, .0015], [.170, 1.07, -.04, 1, 0, -.2, .0085, .0015], [.120, 1.06, -.150, .5, 0, -1, .0085, .0015]].map(p => p[2] === 0 ? [p[0] - (thin ? .006 : 0), p[1], front(p[0], p[1]) + p[7] * .5, ...p.slice(3)] : p)
  const n = m.lod ? 1 : 4, L = []; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const t = k / n, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; L.push(b.map((_, q) => q > 5 ? lerp(b[q], c[q], t) : .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) } L.push(P.at(-1))
  /* every step of the way down the front lies outside the shirt, not only the corners of the line: the chest bulges between them */
  for (const p of L) if (p[2] > 0 && p[1] > 1.17 && p[1] < 1.43) p[2] = max(p[2], front(p[0], p[1]) + p[7] * .6)
  const sec = m.lod ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, -.25], [1.02, .35], [.86, .7], [.62, 1], [.2, 1.1], [-.2, 1.1], [-.62, 1], [-.86, .7], [-1.02, .35], [-1, -.25], [-.7, -.8], [.7, -.8]], o = m.at()
  m.sheet(L.map((p, j) => { const A = L[max(0, j - 1)], B = L[min(L.length - 1, j + 1)], d = [0, 1, 2].map(q => B[q] - A[q]), N = p.slice(3, 6), l = Math.hypot(...N), v = N.map(x => x / l), u = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], k = Math.hypot(...u) || 1
    return sec.map(([a, b]) => { const q = [0, 1, 2].map(i => p[i] + u[i] / k * a * p[6] + v[i] * b * p[7]); return [s * q[0], q[1], q[2], ...bone(p[1]) /* bends with the shirt under it, or the shirt comes through */, b > .5 ? 1 : b > 0 ? .7 : .4] }) }), BAG, NYLON)
  if (m.lod) return
  for (let i = o; i < m.at(); i++) { const q = (i - o) % sec.length, [a, b] = sec[q]; m.tag(i, STRAP + (b < -.5 ? 0 : max(0, min(1, (a + 1) / 2))) * .9) }
  /* the slider where the padding ends */
  const S = P[8]; m.tube([[s * (S[0] - .018), S[1] + .004, front(S[0] - .018, S[1]) + .006, .0045, [CHEST, CHEST, 0]], [s * (S[0] + .012), S[1] - .004, front(S[0] + .012, S[1]) + .006, .0045, [CHEST, CHEST, 0]]], DARK, LEATHER, [6, 0, 0])
}
export const OUTFIT = {
  jacket: D({ top: 'jacket', bottom: 'trousers', shoe: 'sneaker', ft: NYLON, fb: DENIM }), suit: D({ top: 'suit', bottom: 'trousers', ft: WOOL, fb: WOOL }), hoodie: D({ top: 'hoodie', bottom: 'trousers', shoe: 'sneaker', fb: DENIM }),
  shirt: D({ top: 'shirt', bottom: 'trousers', shoe: 'leather' }), tee: D({ top: 'tee', bottom: 'trousers', shoe: 'sneaker', fb: DENIM }), down: D({ top: 'down', bottom: 'trousers', shoe: 'sneaker', fb: DENIM }),
  teeshorts: D({ top: 'tee', bottom: 'shorts', shoe: 'sneaker' }), hoodshorts: D({ top: 'hoodie', bottom: 'shorts', shoe: 'sneaker' }), shirtshorts: D({ top: 'shirt', bottom: 'shorts', shoe: 'leather' }),
  wjacket: D({ sex: 1, top: 'jacket', bottom: 'trousers', shoe: 'sneaker', fb: DENIM }), wshirt: D({ sex: 1, top: 'shirt', bottom: 'skirt', len: .50, shoe: 'leather' }), wtee: D({ sex: 1, top: 'tee', bottom: 'trousers', shoe: 'sneaker', fb: DENIM }),
  wdown: D({ sex: 1, top: 'down', bottom: 'trousers', shoe: 'sneaker' }), whoodie: D({ sex: 1, top: 'hoodie', bottom: 'trousers', shoe: 'sneaker' }), wdress: D({ sex: 1, top: 'dress', bottom: 'none', shoe: 'sneaker' }), wcoat: D({ sex: 1, top: 'coat', bottom: 'trousers', ft: WOOL }),
  wteeshorts: D({ sex: 1, top: 'tee', bottom: 'shorts', len: .66, shoe: 'sneaker' }), whoodshorts: D({ sex: 1, top: 'hoodie', bottom: 'shorts', len: .66, shoe: 'sneaker' }),
}
// ---- heads: a face, and hair or what covers it
const H = f => m => { head(m); f(m) }
// a head of hair: the cap close to the skull and the locks over it
const mane = (m, o, l = {}) => { hair(m, l.fringe ? { ...o, front: (o.front ?? 1.676) - l.fringe * .2 } : o); locks(m, { ...o, ...l }) }
// a plait swells and narrows at every crossing of its three strands
const braid = (m, pts) => { const P = []; for (let i = 0; i + 1 < pts.length; i++) { const A = pts[i], B = pts[i + 1], n = m.lod ? 1 : max(1, round(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / .012)); for (let j = 0; j < n; j++) P.push(A.map((v, q) => lerp(v, B[q], j / n))) } P.push(pts.at(-1))
  const at = (p, r) => [p[0], p[1], p[2], r, [HEAD, CHEST, ss(1.56, 1.40, p[1])], .9]
  if (m.lod) return m.tube(P.map(p => at(p, p[3])), HAIR, STRAND, [8, 5, 4])
  for (let k = 0; k < 3; k++) { let s = 0; m.tube(P.map((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); const a = s / .058 * 2 * PI + k * 2 * PI / 3, r = p[3], end = i > P.length - 3; return at([p[0] + (end ? 0 : sin(a) * r * .52), p[1], p[2] + (end ? 0 : sin(2 * a) * r * .28)], r * (end ? .6 : .66)) }), HAIR, STRAND, [7, 0, 0]) } }
function coils(m, { front, side, back, thick, count }) {
  if (m.lod) return; const rnd = i => { const s = sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s) }
  for (let i = 0; i < count; i++) { const r = k => rnd(i * 7.13 + k + thick * 900), t = ((i + r(1)) / count * 7.0 % 1) * 2 * PI - PI, a = abs(t), y0 = hairline(t, front, side, back), y = lerp(y0 + .012, 1.722, r(2) * .98), [w, f, b] = skull(y), cz = (f + b) / 2, dz = (f - b) / 2, up = ss(1.655, 1.722, y), out = thick * (.88 + .22 * r(3)) * (.30 + .70 * ss(0, .4, (y - y0) / (1.724 - y0))), c = [sin(t) * (w + out), y + thick * .75 * up, cz + cos(t) * (dz + out)], s = .0045 + .0035 * r(4), turn = r(5) * 6.28
    m.tube([0, 1, 2, 3, 4].map(j => { const q = turn + j * 1.5, o = (j - 1) * s * .38; return [c[0] + sin(t) * o + cos(t) * cos(q) * s, c[1] + sin(q) * s + up * o, c[2] + cos(t) * o - sin(t) * cos(q) * s, j === 4 ? .0004 : .0021 - j * .00025, [HEAD, HEAD, 0], .9] }), HAIR, STRAND, [3, 0, 0], CURL) }
}
// hair from a lower edge to an upper one, open at the front; how near a point is to any edge goes with it, so that the shader can thin it out there
function horseshoe(m) {
  const lod = m.lod, n = [52, 12, 6][lod], h = [10, 3, 2][lod], open = .90
  m.sheet(Array.from({ length: h + 1 }, (_, j) => Array.from({ length: n }, (_, i) => { const u = j / h, from = open + .34 * (2 * u - 1) ** 2, t = from + i / (n - 1) * (2 * PI - 2 * from), a = Math.PI - abs(t - PI), lo = (a < 1.25 ? 1.608 : lerp(1.604, 1.545, ss(1.6, 2.6, a))) + .0045 * sin(t * 19) * sin(t * 7 + 2), hi = lerp(1.670, 1.692, ss(1.2, 2.4, a)) + .005 * sin(t * 11 + 1) * sin(t * 29), y = lerp(lo, hi, u), [w, f, b] = skull(y), cz = (f + b) / 2, dz = (f - b) / 2, o = j && j < h ? .0028 : .0006, edge = min(1, 1.15 * min(u, 1 - u), (a - from) * .8), sn = sin(t), c = cos(t), e = c > 0 ? 2.25 : 2.05, k = pow(pow(abs(sn), e) + pow(abs(c), e), -1 / e)
    return [sn * (w + o) * k, y, cz + c * (dz + o) * k, HEAD, HEAD, 0, .8 + .2 * max(0, edge)] })), HAIR, STRAND, lod ? 0 : TRIM, false)
}
export const HEADS = {
  short: H(m => mane(m, { thick: .012, burn: .034, trim: 1 }, { fringe: .006, count: 150, wave: .32, seed: 1 })), crop: H(m => mane(m, { thick: .005, front: 1.678, side: 1.628, back: 1.555, mess: .001, burn: .030, trim: 1 }, { long: .002, count: 90, wave: .15, stray: 3, seed: 2 })),
  side: H(m => mane(m, { thick: .015, mess: .004, front: 1.668, part: .024, burn: .036, trim: .85 }, { fringe: .008, long: .012, count: 130, seed: 3 })),
  // bald on top: a band of close hair round the sides and the back that thins into the skin at every edge
  bald: H(m => horseshoe(m)),
  bob: H(m => { mane(m, { thick: .013, burn: .03, front: 1.668, side: 1.598, back: 1.500, part: -.020 }, { fringe: .022, long: .035, count: 120, seed: 5 }); curtain(m, { to: 1.505, flare: .012, open: .92 }) }),
  long: H(m => { mane(m, { thick: .012, burn: .03, front: 1.672, side: 1.600, back: 1.500, part: .004 }, { long: .075, count: 130, wave: .12, seed: 6 }); curtain(m, { to: 1.29, flare: .02, open: 1.2, back: .045 }) }),
  pony: H(m => { mane(m, { thick: .009, burn: .022, front: 1.672, side: 1.60, part: -.012 }, { long: .004, fringe: .012, wave: .1, seed: 7 }); tail(m, [[0, 1.655, -.095, .018], [0, 1.66, -.130, .030], [0, 1.625, -.155, .033], [0, 1.56, -.160, .030], [0, 1.49, -.150, .022], [0, 1.43, -.145, .012], [0, 1.40, -.143, .002]], STRAND, HAIR, [8, 5, 4], 4) }),
  bun: H(m => { mane(m, { thick: .009, burn: .022, front: 1.674, side: 1.60, part: 0 }, { long: .003, wave: .08, count: 90, seed: 8 }); bun(m, 1.585, -.115, .040) }),
  braids: H(m => { mane(m, { thick: .010, front: 1.668, side: 1.612, part: 0 }, { long: .006, fringe: .016, wave: .1, seed: 9 }); for (const s of [-1, 1]) braid(m, [[s * .058, 1.56, -.062, .020], [s * .078, 1.51, -.048, .024], [s * .082, 1.478, -.014, .019], [s * .072, 1.44, .080, .018] /* over the slope of the shoulder, not through it */, [s * .060, 1.345, .126, .015] /* down between the neck and a bag's straps, not through them */, [s * .058, 1.30, .138, .017], [s * .056, 1.24, .140, .009], [s * .056, 1.222, .140, .002]]) }),
  cap: H(m => { mane(m, { thick: .005, front: 1.656, side: 1.61, back: 1.54 }, { count: 50, top: 1.655, long: .004, stray: 4, seed: 11 }); capOn(m) }),
  ponycap: H(m => { mane(m, { thick: .008, front: 1.66, side: 1.60 }, { count: 50, long: .004, stray: 4, seed: 13 }); capOn(m); tail(m, [[0, 1.60, -.100, .018], [0, 1.605, -.135, .028], [0, 1.57, -.158, .030], [0, 1.50, -.160, .027], [0, 1.44, -.150, .018], [0, 1.40, -.143, .002]], STRAND, HAIR, [8, 5, 4], 4) }),
  // tight curls, short and full
  curls: H(m => { const o = { front: 1.667, side: 1.612, back: 1.535, thick: .022 }; hair(m, { ...o, mess: .002, rough: .007 }); coils(m, { ...o, count: 170 }) }),
  afro: H(m => { const o = { front: 1.673, side: 1.60, back: 1.52, thick: .050 }; hair(m, { ...o, mess: .002, rough: .010 }); coils(m, { ...o, count: 210 }) }),
  fade: H(m => { hair(m, { front: 1.678, side: 1.645, back: 1.60, thick: .012, mess: 0, burn: .02, rough: .003 }) }),
}
const capOn = m => { hair(m, { front: 1.662, side: 1.655, back: 1.625, thick: .018, mess: 0, slot: BAG, fab: COTTON }); visor(m, 1.664, .06) }
function visor(m, y, len) { if (m.lod === 2) return; const n = m.lod ? 6 : 16; m.sheet([0, .55, 1].map(u => Array.from({ length: n }, (_, i) => { const t = -1.0 + i / (n - 1) * 2, [w, f, b] = skull(y), x = sin(t) * (w + .02), z = (f + b) / 2 + cos(t) * ((f - b) / 2 + .02); return [x * (1 - .05 * u), y - u * u * len * .25 - .001, z + u * len * cos(t), HEAD, HEAD, 0, 1] })), BAG, COTTON, 0, false) }
// ---- things carried
const ball = (m, y, x, z, rx, ry, rz, k, slot, fab, N = [14, 7, 5], q = 2) => m.loft([-1, -.85, -.5, 0, .5, .85, 1].map(u => { const c = Math.sqrt(1 - u * u) * .9 + .1; return ring(y + u * ry, x, z, rx * c, rz * c, rz * c, k, 1, q) }), slot, fab, N)
// the bag itself, with a front pocket and the zips that close the two
function pack(m, B) { const k = one(CHEST)
  m.loft([ring(1.035, 0, -.160, .10, .045, .045, k, .55, 3), ring(1.06, 0, -.176, .130, .062, .068, k, .75, 3.4), ring(1.16, 0, -.188, .140, .070, .080, k, 1, 3.4), ring(1.28, 0, -.182, .132, .068, .072, k, 1, 3.2), ring(1.36, 0, -.164, .108, .052, .056, k, 1, 3), ring(1.40, 0, -.150, .055, .022, .024, k, .9)], BAG, NYLON, [28, 10, 6])
  if (m.lod < 2) for (const s of [-1, 1]) strap(m, s, B)
  if (m.lod) return
  m.loft([ring(1.05, 0, -.232, .06, .02, .012, k, .6, 3), ring(1.065, 0, -.236, .105, .022, .030, k, .8, 4), ring(1.17, 0, -.250, .110, .022, .032, k, 1, 4), ring(1.205, 0, -.250, .095, .022, .026, k, 1, 4), ring(1.215, 0, -.248, .05, .01, .01, k, .7, 3)], BAG, NYLON, [28, 0, 0])
  m.tube([[-.09, 1.19, -.274, .003, k], [-.045, 1.201, -.279, .003, k], [0, 1.205, -.281, .003, k], [.045, 1.201, -.279, .003, k], [.09, 1.19, -.274, .003, k]], DARK, LEATHER, [5, 0, 0])
  m.tube([[-.118, 1.17, -.222, .0032, k], [-.105, 1.30, -.238, .0032, k], [-.06, 1.362, -.224, .0032, k], [0, 1.378, -.218, .0032, k], [.06, 1.362, -.224, .0032, k], [.105, 1.30, -.238, .0032, k], [.118, 1.17, -.222, .0032, k]], DARK, LEATHER, [5, 0, 0])
  m.tube([[-.035, 1.392, -.148, .006, k], [-.018, 1.425, -.150, .006, k], [.018, 1.425, -.150, .006, k], [.035, 1.392, -.148, .006, k]], BAG, NYLON, [6, 0, 0])
}
export const PROP = {
  backpack: m => pack(m, MAN), wbackpack: m => pack(m, WOMAN),
  satchel: m => { const P = one(PELVIS), r = (y, a, b) => ring(y, .232, 0, a, b, b, P, 1, 7); m.loft([r(.835, .012, .09), ring(.845, .232, 0, .042, .13, .13, P, .8, 7, 1), r(.93, .048, .135), r(1.01, .038, .132), ring(1.035, .232, 0, .022, .125, .125, P, 1, 7, 1), r(1.042, .004, .08)], BAG, LEATHER, [20, 8, 5]); m.tube([[.225, 1.04, .0, .012, [PELVIS, CHEST, .1]], [.19, 1.16, .075, .011, [PELVIS, CHEST, .8]], [.152, 1.30, .132, .011, [CHEST, CHEST, 0]], [.130, 1.428, .045, .013, [CHEST, CHEST, 0]], [.132, 1.425, -.05, .013, [CHEST, CHEST, 0]], [.16, 1.28, -.125, .011, [CHEST, CHEST, 0]], [.20, 1.12, -.115, .011, [PELVIS, CHEST, .6]], [.225, 1.02, -.02, .012, [PELVIS, CHEST, .1]]], BAG, LEATHER, [6, 4, 0], 0, .45) },
  phone: m => { const k = one(HAND[1]), x = -J.wristX + .012, y = J.wrist - .085; m.loft([ring(y - .068, x, .030, .004, .034, .034, k, 1, 8, 1), ring(y - .066, x, .030, .0045, .037, .037, k, 1, 8), ring(y + .082, x, .030, .0045, .037, .037, k, 1, 8, 1), ring(y + .084, x, .030, .003, .032, .032, k, 1, 8)], DARK, SILK, [12, 8, 0]) },
}
// ---- far off, one plain shape for all of a kind
function plain(m, below, shorts) {
  const P = one(PELVIS), C = one(CHEST), K = one(HEAD)
  m.loft([ring(.92, 0, 0, .15, .09, .11, P), ring(1.08, 0, 0, .15, .10, .10, [PELVIS, CHEST, .5]), ring(1.33, 0, 0, .19, .12, .115, C), ring(1.43, 0, 0, .13, .07, .08, C), ring(1.47, 0, 0, .04, .03, .04, C)], TOP, COTTON, [7, 7, 7])
  m.loft([ring(1.47, 0, 0, .045, .045, .05, K), ring(1.51, 0, .01, .05, .07, .05, K), ring(1.58, 0, 0, .073, .09, .08, K), ring(1.655, 0, 0, .075, .09, .095, K)], SKIN, FLESH, [6, 6, 6])
  m.loft([ring(1.62, 0, -.02, .078, .085, .095, K), ring(1.69, 0, -.006, .072, .085, .09, K), ring(1.735, 0, -.008, .01, .01, .01, K)], HAIR, STRAND, [6, 6, 6])
  for (const side of [0, 1]) { const s = side ? -1 : 1, x = s * J.hipX
    m.loft([ring(1.40, s * J.shX, 0, .045, .05, .05, [CHEST, UARM[side], .5]), ring(1.11, s * J.elbowX, 0, .04, .045, .045, [UARM[side], FARM[side], .5]), ring(.87, s * J.wristX, 0, .03, .035, .035, one(FARM[side])), ring(.71, s * (J.wristX - .01), 0, .012, .025, .025, one(HAND[side]))], TOP, COTTON, [4, 4, 4])
    m.loft([ring(.94, x, 0, .08, .09, .10, [PELVIS, THIGH[side], .4]), ring(.50, x, 0, .055, .06, .055, [THIGH[side], SHIN[side], .5]), ring(.08, x, 0, .045, .055, .05, one(SHIN[side]))].slice(0, shorts ? 2 : 3), LEG, COTTON, [4, 4, 4])
    if (shorts) m.loft([ring(.50, x, 0, .05, .055, .05, [THIGH[side], SHIN[side], .5]), ring(.08, x, 0, .033, .038, .037, one(SHIN[side]))], SKIN, FLESH, [4, 4, 4])
    m.loft([ring(.005, x, .05, .05, .12, .11, one(FOOT[side]), .8, 3), ring(.09, x, .02, .044, .07, .06, one(FOOT[side]))], SHOE, LEATHER, [4, 4, 4]) }
  if (below === 'skirt') m.loft([ring(.48, 0, 0, .21, .16, .15, P, .8), ring(.80, 0, 0, .18, .12, .13, P), ring(1.04, 0, 0, .14, .09, .09, P)], LEG, COTTON, [8, 8, 8])
}
export const FAR = { farman: m => plain(m), farskirt: m => plain(m, 'skirt'), farshorts: m => plain(m, '', true) }
const ALL = { ...OUTFIT, ...HEADS, ...PROP, ...FAR }
export function part(name, lod) { const m = build(lod); ALL[name](m); return m.done() }
