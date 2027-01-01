// The body under the clothes (brought over from the Ningbo city): the skeleton's joints, the tool that skins rings of points into a surface, and head, face, hair, hands and shoes.
// Model space: a grown person 1.72 m tall, y up, +z forward, +x their left. A vertex follows two bones.
import * as T from 'three'
const { PI, sin, cos, abs, max, min, exp, sqrt, sign, pow, round, floor } = Math
export const J = { hip: .92, knee: .50, ankle: .085, hipX: .09, waist: 1.02, neck: 1.45, sh: 1.40, shX: .175, elbow: 1.11, elbowX: .207, wrist: .855, wristX: .213 }
// bones. 16 and 17 sit at the wrists but never turn: what hangs from a hand hangs straight
export const PELVIS = 0, CHEST = 1, HEAD = 2, THIGH = [4, 7], SHIN = [5, 8], FOOT = [6, 9], UARM = [10, 12], FARM = [11, 13], HAND = [14, 15], HANG = [16, 17], BONES = 18
export const SKIN = 0, TOP = 1, LEG = 2, HAIR = 3, SHOE = 4, BAG = 5, INNER = 6, STRAW = 7, DARK = 8, SOLE = 9
export const COTTON = 0, DENIM = 1, NYLON = 2, LEATHER = 3, WOOL = 4, SILK = 5, REED = 6, FLESH = 7, STRAND = 8
// what the shader paints or creases: 1..4 elbows and knees, then the fronts of garments
export const ZIP = 10, BUTTONS = 11, KNOTS = 12, POUCH = 13, QUILT = 14, CROTCH = 15, FACE = 16, TEE = 17, ZIPPER = 18, LACE = 19, LOCK = 20, PART = 30, TRIM = 40, CURL = 41, STRAP = 42
// added to the slot of cloth that hangs free: the shader pushes it out of the way of the legs
export const HANGS = 16
export const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
export function build(lod) {
  const p = [], s = [], a = [], ix = [], welds = [], me = { lod }
  me.at = () => p.length / 3
  // where one piece of cloth runs into another (vertices a0…a1 into b0…b1, above y0) the two are lit as one, so that no seam shows
  me.weld = (a0, a1, b0, b1, y0, y1, reach = .05) => welds.push([a0, a1, b0, b1, y0, y1, reach])
  // two edges that lie on each other are lit as one
  me.meet = (a0, a1, b0, b1) => welds.push([a0, a1, b0, b1])
  me.across = (i, x) => { a[i * 4 + 2] = LOCK + x }
  me.tag = (i, x) => { a[i * 4 + 2] = x }
  // push vertices a0…a1 about after they are made: fn gets [x, y, z, bone, bone, weight, openness] and changes it
  me.warp = (a0, a1, fn) => { for (let i = a0; i < a1; i++) { const v = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], s[i * 3], s[i * 3 + 1], s[i * 3 + 2], a[i * 4 + 3]]; fn(v); for (let c = 0; c < 3; c++) { p[i * 3 + c] = v[c]; s[i * 3 + c] = v[c + 3] } a[i * 4 + 3] = v[6] } }
  // rows of points [x, y, z, bone, bone, weight of the second, open to the sky], joined row to row
  me.sheet = (rows, slot, fab, mark = 0, closed = true) => { const o = p.length / 3, n = rows[0].length; for (const r of rows) for (const v of r) { p.push(v[0], v[1], v[2]); s.push(v[3], v[4], v[5]); a.push(slot, fab, mark, v[6] ?? 1) }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < (closed ? n : n - 1); i++) { const A = o + j * n + i, B = o + j * n + (i + 1) % n; ix.push(A, B, A + n, B, B + n, A + n) } }
  // rings {y x z rx f b: half width, reach forward and back; k: two bones and a weight; o: openness; q: squareness}. Near ones are filled in smoothly, far ones thinned
  me.loft = (R, slot, fab, N, mark = 0, rumple, fine) => { const n = N[lod]; if (!n) return; let L = R
    if (lod === 0) { L = []; for (let i = 0; i + 1 < R.length; i++) { const P = R[max(0, i - 1)], A = R[i], B = R[i + 1], Q = R[min(R.length - 1, i + 2)]; L.push(A); if (A.hard || abs(A.y - B.y) < .048) continue; const c = k => (-(P[k]) + 9 * A[k] + 9 * B[k] - Q[k]) / 16, same = A.k[0] === B.k[0] && A.k[1] === B.k[1]; L.push({ y: c('y'), x: c('x'), z: c('z'), rx: max(0, c('rx')), f: max(0, c('f')), b: max(0, c('b')), q: A.q, o: (A.o + B.o) / 2, k: same ? [A.k[0], A.k[1], (A.k[2] + B.k[2]) / 2] : A.k }) } L.push(R.at(-1)) }
    if (lod === 0 && fine) { const F = [L[0]]; for (let i = 0; i + 1 < L.length; i++) { const A = L[i], B = L[i + 1], mid = (A.y + B.y) / 2, band = fine.find(([lo, hi]) => mid > lo && mid < hi), n = band ? Math.ceil(abs(B.y - A.y) / band[2] - .2) : 1; for (let j = 1; j < n; j++) { const t = j / n; F.push({ y: lerp(A.y, B.y, t), x: lerp(A.x, B.x, t), z: lerp(A.z, B.z, t), rx: lerp(A.rx, B.rx, t), f: lerp(A.f, B.f, t), b: lerp(A.b, B.b, t), q: A.q, o: lerp(A.o, B.o, t), k: A.k[0] === B.k[0] && A.k[1] === B.k[1] ? [A.k[0], A.k[1], lerp(A.k[2], B.k[2], t)] : t < .5 ? A.k : B.k }) } F.push(B) } L = F }
    else if (R.length > 4) L = R.filter((r, i) => i === 0 || i === R.length - 1 || r.hard || i % (lod + 1) === 0)
    me.sheet(L.map(r => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, sn = sin(t), c = cos(t), e = r.q || 2, k = pow(pow(abs(sn), e) + pow(abs(c), e), -1 / e) * (1 + (rumple && lod < 2 ? rumple(r.y, t) / max(.02, r.rx) : 0)); return [r.x + sn * r.rx * k, r.y, r.z + c * (c > 0 ? r.f : r.b) * k, r.k[0], r.k[1], r.k[2], r.o] })), slot, fab, mark) }
  // a tube along a bent line [x, y, z, radius, [bones]], for plaits, straps, fingers and poles
  me.tube = (P, slot, fab, N, mark = 0, flat = 1) => { const n = N[lod]; if (!n) return; const L = lod === 0 || P.length < 4 ? P : P.filter((q, i) => i === 0 || i === P.length - 1 || i % (lod + 1) === 0)
    me.sheet(L.map((q, j) => { const A = L[max(0, j - 1)], B = L[min(L.length - 1, j + 1)], d = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), u = new T.Vector3(1, 0, 0); if (abs(d.x) > .9) u.set(0, 0, 1); const v = new T.Vector3().crossVectors(d, u).normalize(); u.crossVectors(v, d); return Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, c = cos(t) * q[3], w = sin(t) * q[3] * flat; return [q[0] + u.x * c + v.x * w, q[1] + u.y * c + v.y * w, q[2] + u.z * c + v.z * w, ...q[4], q[5] ?? 1] }) }), slot, fab, mark) }
  me.done = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('skin', new T.Float32BufferAttribute(s, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(a, 4)); g.setIndex(ix); g.computeVertexNormals()
    const N = g.attributes.normal.array; for (const [a0, a1, b0, b1, y0, y1, reach] of welds) for (let i = a0; i < a1; i++) { if (reach === undefined) { for (let q = b0; q < b1; q++) if (Math.abs(p[q * 3] - p[i * 3]) + Math.abs(p[q * 3 + 1] - p[i * 3 + 1]) + Math.abs(p[q * 3 + 2] - p[i * 3 + 2]) < .002) { const v = [0, 1, 2].map(c => N[i * 3 + c] + N[q * 3 + c]), l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) N[i * 3 + c] = N[q * 3 + c] = v[c] / l } continue } const y = p[i * 3 + 1]; if (y < y0) continue; const f = typeof reach === 'function', far = f ? .09 : reach; let best = far * far, j = -1; for (let q = b0; q < b1; q++) { if (f && N[q * 3] * N[i * 3] + N[q * 3 + 1] * N[i * 3 + 1] + N[q * 3 + 2] * N[i * 3 + 2] < .2) continue /* never the other side of the shoulder */; const d = (p[q * 3] - p[i * 3]) ** 2 + (p[q * 3 + 1] - y) ** 2 + (p[q * 3 + 2] - p[i * 3 + 2]) ** 2; if (d < best) { best = d; j = q } } if (j < 0) continue
      const w = f ? reach(p[i * 3], y) : ss(y0, y0 + (y1 - y0) * .5, y) * max(0, 1 - .65 * sqrt(best) / reach); for (let c = 0; c < 3; c++) N[i * 3 + c] = lerp(N[i * 3 + c], N[j * 3 + c], w); const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let c = 0; c < 3; c++) N[i * 3 + c] /= l }
    g.tris = ix.length / 3; return g }
  return me
}
export const ring = (y, x, z, rx, f, b, k, o = 1, q = 2, hard) => ({ y, x, z, rx, f, b, k, o, q, hard })
const one = b => [b, b, 0]
// ---- the head: height, half width, front, back
const SKULL = [[1.487, .006, .060, .036], [1.494, .027, .079, .020], [1.505, .040, .086, -.012], [1.519, .049, .086, -.036], [1.537, .058, .087, -.058], [1.556, .065, .088, -.074], [1.578, .070, .089, -.088], [1.602, .073, .088, -.097], [1.628, .076, .092, -.101], [1.655, .075, .089, -.101], [1.682, .069, .078, -.093], [1.703, .056, .060, -.078], [1.717, .038, .037, -.058], [1.724, .004, -.006, -.016]]
export function skull(y) { let i = 1; while (i < SKULL.length - 1 && SKULL[i][0] < y) i++; const A = SKULL[i - 1], B = SKULL[i], t = max(0, min(1, (y - A[0]) / (B[0] - A[0]))); return [lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t)] }
const g = (x, s) => exp(-(x / s) * (x / s))
// the planes of a face, as bumps on the front of the skull
function face(x, y) { const ax = abs(x); let d = .0050 * g(y - 1.622, .0075) * g(ax - .028, .026) - .0105 * g(ax - .0315, .0135) * g(y - 1.604, .0088) + .0040 * g(ax - .050, .017) * g(y - 1.578, .014)
  const t = (1.612 - y) / .046; if (t > 0 && t < 1.25) d += (t < 1 ? .002 + .021 * t * sqrt(t) : .023 * max(0, 1 - (t - 1) * 5)) * g(x, .0062 + .0055 * t * t)
  d += .0034 * g(ax - .0315, .0095) * g(y - 1.6035, .0055) + .0014 * g(ax - .031, .013) * g(y - 1.6115, .0025) + .0022 * g(ax - .052, .016) * g(y - 1.571, .016) - .0018 * g(ax - .033, .018) * g(y - 1.548, .016)
  d += .0036 * g(ax - .0095, .0045) * g(y - 1.5675, .0045) + .0052 * g(y - 1.5375, .0038) * g(x, .019) - .0032 * g(y - 1.5320, .0022) * g(x, .022) + .0044 * g(y - 1.5265, .0038) * g(x, .016) - .0030 * g(y - 1.517, .004) * g(x, .018) + .0045 * g(y - 1.502, .008) * g(x, .022) - .003 * g(ax - .045, .012) * g(y - 1.540, .016); return d }
const onHead = (y, t, out = 0, bumps = 1) => { const [w, f, b] = skull(y), cz = (f + b) / 2, dz = (f - b) / 2, sn = sin(t), c = cos(t), e = c > 0 ? 2.25 : 2.05, k = pow(pow(abs(sn), e) + pow(abs(c), e), -1 / e), x = sn * (w + out) * k; let z = cz + c * (dz + out) * k; if (bumps && c > .2) z += face(x, y) * ss(.2, .6, c); return [x, y, z] }
const angles = (n, lean) => Array.from({ length: n }, (_, i) => { const u = i / n * 2 - 1; return sign(u) * pow(abs(u), lean) * PI }) // closer together on the face
export function head(m) {
  const lod = m.lod, n = [32, 12, 6][lod], A = angles(n, [1.5, 1.2, 1][lod])
  const Y = lod === 0 ? [1.487, 1.492, 1.499, 1.507, 1.514, 1.519, 1.524, 1.528, 1.532, 1.536, 1.540, 1.546, 1.552, 1.557, 1.562, 1.567, 1.573, 1.580, 1.587, 1.593, 1.598, 1.603, 1.609, 1.616, 1.624, 1.636, 1.655, 1.678, 1.700, 1.715, 1.724] : lod === 1 ? [1.488, 1.505, 1.525, 1.538, 1.567, 1.585, 1.604, 1.624, 1.655, 1.69, 1.713, 1.724] : [1.488, 1.53, 1.60, 1.69, 1.724]
  m.sheet(Y.map(y => A.map(t => [...onHead(y, t), HEAD, HEAD, 0, y < 1.5 ? .7 : 1])), SKIN, FLESH, FACE)
  // neck
  m.loft([ring(1.40, 0, -.012, .072, .060, .066, one(CHEST), .7), ring(1.45, 0, -.012, .058, .052, .060, [CHEST, HEAD, .25], .9), ring(1.49, 0, -.008, .054, .050, .058, [CHEST, HEAD, .7], .8), ring(1.54, 0, -.012, .050, .048, .052, one(HEAD), .8)], SKIN, FLESH, [12, 7, 4])
  if (lod < 2) for (const s of [-1, 1]) { // ears: a shell lying back along the head, a rim standing off it, a hollow inside
    const E = (u, v, o) => [s * (skull(1.584 + v * .026)[0] * .965 + o), 1.584 + v * .027, -.012 + u * .0155 - v * .007, HEAD, HEAD, 0, .9], N = lod ? 6 : 12
    m.sheet([[1.0, -.001], [1.0, .0065], [.78, .0095], [.52, .0045], [.22, .0030], [0, .003]].map(([r, h]) => Array.from({ length: N }, (_, i) => { const t = i / N * 2 * PI, v = sin(t), u = cos(t) * (v < 0 ? .70 : 1); return E(u * r, v * r, h * (u < 0 ? 1.15 : .7)) })), SKIN, FLESH) }
}
// ---- hair lies on the skull from a hairline up to the crown, and locks lie over it and break its edge
export const hairline = (t, front, side, back, burn = 0) => { const a = abs(t); return -burn * exp(-(((a - 1.27) / .17) ** 2)) + (a < .55 ? front - .004 * a : a < 1.25 ? lerp(front - .004, side, ss(.55, 1.25, a)) : a < 1.8 ? lerp(side, side - .012, ss(1.25, 1.8, a)) : lerp(side - .012, back, ss(1.8, 2.7, a))) + .0030 * sin(t * 13 + 1) * ss(.6, 1.4, a) + .0004 * sin(t * 13) * ss(.3, .7, a) }
export function hair(m, { front = 1.676, side = 1.618, back = 1.535, thick = .011, mess = .002, slot = HAIR, fab = STRAND, part, burn = 0, trim = 0, rough = 0 }) { /* trim: cut short round the ears and the neck, 1 = down to the skin at the edge */
  const lod = m.lod, n = [48, 12, 6][lod], A = angles(n, 1), h = [10, 3, 2][lod] + (rough && !lod ? 6 : 0), mark = rough ? CURL : trim && !lod ? TRIM : part === undefined ? 0 : PART + round(part / .008)
  m.sheet(Array.from({ length: h + 1 }, (_, j) => A.map((t, i) => { const u = j / h, y0 = hairline(t, front, side, back, burn), y = lerp(y0, 1.724, 1 - pow(1 - u, 1.25)), o = j ? thick * (.30 + .70 * ss(0, .4, u)) * (1 - .78 * trim * ss(.75, 1.15, abs(t)) * ss(1.690, 1.655, y)) + mess * sin(t * 9 + u * 7) * cos(t * 4 - u * 13) + rough * (rnd((i % n) * 7.3 + j * 13.1) - .5) * (lod ? .5 : 1) : .0019 /* clear of the skin, or the two fight and the edge comes out as saw teeth */, q = j === h ? [0, 1.724 + thick * .9, -.012] : onHead(y, t, o, 0); /* the top is a dome, not a point */ return [q[0], q[1] + (j && j < h ? thick * .9 * ss(1.655, 1.722, y) : 0), q[2], HEAD, HEAD, 0, lerp(.8, 1, u)] })), slot, fab, slot === HAIR ? mark : 0)
}
// a chance number that is the same every time
const rnd = i => { const s = sin(i * 127.1 + 311.7) * 43758.5453; return s - floor(s) }
// one lock: a narrow blade from (t0, y0) to (t1, y1) round the head, standing off by o0 at its root and o1 at its tip, ending in a point
function lock(m, t0, y0, t1, y1, w, o0, o1, puff, taper = .82) {
  const n = m.lod ? 3 : 6, rows = []
  for (let j = 0; j <= n; j++) { const u = j / n, t = lerp(t0, t1, u), y = lerp(y0, y1, u * u * .45 + u * .55), o = lerp(o0, o1, u) + puff * sin(PI * u), half = w * (1 - taper * u * u) / .09, low = ss(1.55, 1.44, y)
    rows.push([-1, 0, 1].map(c => { const q = onHead(max(y, 1.56), t + c * half, o + (c ? 0 : .0022), 0); return [q[0], min(y + o * .9 * ss(1.655, 1.722, y), 1.738), q[2], HEAD, low > 0 ? CHEST : HEAD, low * .8, u] })) }
  const o = m.at(); m.sheet(rows, HAIR, STRAND, LOCK, false); for (let i = o; i < m.at(); i++) m.across(i, ((i - o) % 3) * .45)
}
// locks all over: each falls from nearer the crown to a little past the hairline. part: a parting they are combed away from. fringe: how far the front ones come down
export function locks(m, { front = 1.676, side = 1.618, back = 1.535, thick = .011, part, fringe = 0, long = .006, count = 110, wave = .25, stray = 18, seed = 1, top = 9, burn = 0, trim = 0 }) {
  if (m.lod === 2) return; const n = m.lod ? round(count * .22) : count, w = m.lod ? .020 : .0095
  for (let i = 0; i < n; i++) { const r = k => rnd(seed * 31 + i * 7.13 + k), t1 = ((i + r(1) * .8) / n * 3.0 % 1) * 2 * PI - PI, a = abs(t1), y1 = max(trim && a > .7 ? lerp(1.668, 1.604, ss(1.5, 2.5, a)) + .012 * r(11) : 0, hairline(t1, front, side, back, burn) - (fringe && a < .75 ? .006 : a < (long > .02 ? 1.15 : 1.9) && (long < .02 || !fringe || a < .75) ? -.004 : long) * (.3 + r(2)) /* with no fringe nothing hangs over the eyes */ - (a < .75 ? fringe ? fringe * (.62 + .62 * r(9)) : -.002 - .004 * r(9) : 0))
    let t0 = t1 + (r(3) - .5) * wave * 2; const y0 = min(top, lerp(y1, 1.722, .45 + .5 * r(4))); if (y0 < y1 + .006) continue
    if (part !== undefined && y0 > 1.69 && a < 2.2) { const px = Math.asin(max(-.9, min(.9, part / .06))); t0 = a < 1.2 ? px + (r(5) - .5) * .15 : lerp(t1, t1 > 0 ? PI - px : -PI + px, .5) }
    lock(m, t0, y0, t1 + (r(6) - .5) * wave, y1, w * (.6 + .8 * r(7)) * (fringe && a < .75 ? 1.35 : 1), top < 9 ? .001 : thick * .9, .0025 + .004 * r(8), .003 * r(10), fringe && a < .9 ? .74 : .86) }
  // stray hairs that have come loose
  for (let i = 0; i < (m.lod || trim ? 0 : stray); i++) { const r = k => rnd(seed * 17 + i * 3.7 + k), t = r(1) * 2 * PI - PI, y = min(top, i % 2 ? 1.70 + .018 * r(2) : hairline(t, front, side, back) + .012 + .05 * r(2)); lock(m, t, y, t + (r(3) - .5) * .9, y - .012 - .025 * r(4), .0016, thick, thick + .008 + .012 * r(5), 0) }
}
// a fall of hair round the back and sides, down to `to`
export function curtain(m, { from = 1.665, to = 1.50, flare = .014, open = .95, back = .012 }) {
  const lod = m.lod, n = [24, 9, 5][lod], h = [7, 3, 2][lod]
  for (const inner of lod ? [0] : [0, 1]) m.sheet(Array.from({ length: h + 1 }, (_, j) => Array.from({ length: n }, (_, i) => { const t = open + i / (n - 1) * (2 * PI - 2 * open), u = j / h, edge = min(i, n - 1 - i) / (n - 1), y = lerp(from, to + .03 * (1 - ss(0, .2, edge)), u), yy = max(y, 1.575), [w, f, b] = skull(yy), cz = (f + b) / 2, dz = (f - b) / 2, out = .011 + flare * u + .003 * sin(t * 11 + u * 3) - inner * .008, low = ss(1.55, 1.44, y), k = [HEAD, CHEST, low * .8], lump = .0035 * sin(t * 17 + u * 5) * u, drop = j === h ? .016 * sin(t * 37) * sin(t * 13 + 1) : 0; return [sin(t) * (w + out + lump) * (1 + low * .25), y + drop, cz + cos(t) * (dz + out + lump) - back * u - low * .03 * max(0, -cos(t)), ...k, inner ? .5 : lerp(.95, .72, u)] })), HAIR, STRAND, 0, false)
  if (lod) return
  for (let i = 0; i < 34; i++) { const r = k => rnd(i * 5.31 + k + from * 40 + to * 90), t = open + .06 + (i + r(1) * .7) / 34 * (2 * PI - 2 * open - .12), y0 = lerp(from, to, .08 + .3 * r(2)), y1 = to + .045 * r(3) - .018, wide = .05 + .06 * r(4), rows = []
    for (let j = 0; j <= 6; j++) { const u = j / 6, y = lerp(y0, y1, u), U_ = max(0, min(1, (from - y) / (from - to))), low = ss(1.55, 1.44, y), [w, f, b] = skull(max(y, 1.575)), cz = (f + b) / 2, dz = (f - b) / 2, out = .014 + flare * U_ + .004 * sin(PI * u) + .003 * sin(u * 7 + i)
      rows.push([-1, 0, 1].map(c => { const a = t + c * wide * (1 - .7 * u * u) + .05 * sin(u * 5 + i * 2.1) * u, o = out + (c ? 0 : .003); return [sin(a) * (w + o) * (1 + low * .25), y, cz + cos(a) * (dz + o) - back * U_ - low * .03 * max(0, -cos(a)), HEAD, CHEST, low * .8, lerp(.3, 1, u)] })) }
    const o = m.at(); m.sheet(rows, HAIR, STRAND, LOCK, false); for (let q = o; q < m.at(); q++) m.across(q, ((q - o) % 3) * .45) }
}
// gathered hair hangs in several strands, each ending where it likes
export function tail(m, pts, fab = STRAND, slot = HAIR, N = [8, 5, 4], loose = 1) { if (!m.lod) pts = pts.flatMap((p, i) => { if (i === pts.length - 1) return [p]; const a = pts[max(0, i - 1)], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)]; return [p, p.map((v, k) => (-a[k] + 9 * v + 9 * c[k] - d[k]) / 16)] }); const n = pts.length
  const many = loose > 1 && !m.lod ? loose + 4 : m.lod ? 1 : loose; for (let s = 0; s < many; s++) m.tube(pts.map(([x, y, z, r], i) => { const u = i / (n - 1), a = s * 2.4 + i * .36, o = s ? r * (.62 + .3 * rnd(s * 7)) * min(1, u * 3) : 0; return [x + sin(a) * o, y + (s && i === n - 1 ? .06 * rnd(s * 13) - .015 : 0), z + cos(a) * o, r * (s ? many > 4 ? .26 + .2 * rnd(s * 3) : .48 + .08 * s : m.lod ? 1 : .86) * (i === n - 1 ? .15 : 1) * (loose > 1 || m.lod ? 1 : 1.35), [HEAD, CHEST, ss(1.56, 1.40, y)], .9] }), slot, fab, N) }
export function bun(m, y, z, r) { const N = [14, 7, 5]; m.loft([-1, -.8, -.4, 0, .4, .8, 1].map(u => { const q = r * sqrt(1 - u * u) + .002; return ring(y + u * r * .82, 0, z + .010, q * 1.3, q * .85, q * .85, one(HEAD), .9) }), HAIR, STRAND, N, 0, (yy, t) => .0022 * sin(t * 5 + (yy - y) * 140)) }
// ---- a hand hangs at the side, palm to the leg, fingers a little curled
export function hand(m, side, sex) {
  const s = side ? -1 : 1, x = s * J.wristX, k = one(HAND[side]), w = sex ? .9 : 1, y = J.wrist
  if (m.lod === 2) { m.loft([ring(y, x, 0, .016, .022, .022, k), ring(y - .09, x, .008, .014, .04, .035, k), ring(y - .17, x - s * .012, .01, .004, .008, .008, k)], SKIN, FLESH, [0, 0, 4]); return }
  m.loft([ring(y + .012, x, 0, .019 * w, .027 * w, .025 * w, [FARM[side], HAND[side], .5]), ring(y - .014, x, .003, .017 * w, .033 * w, .029 * w, k), ring(y - .045, x - s * .002, .005, .0155 * w, .043 * w, .035 * w, k, 1, 3), ring(y - .075, x - s * .005, .005, .012 * w, .042 * w, .034 * w, k, 1, 3), ring(y - .092, x - s * .007, .005, .008 * w, .037 * w, .030 * w, k, 1, 3, 1), ring(y - .096, x - s * .008, .005, .002, .01, .01, k)], SKIN, FLESH, [14, 7, 0])
  const F = (z, len, r) => m.tube([[x - s * .005, y - .082, z, r, k], [x - s * .016, y - .082 - len * .42, z + .001, r * .92, k], [x - s * .037, y - .082 - len * .68, z + .002, r * .84, k], [x - s * .057, y - .082 - len * .74, z + .002, r * .62, k], [x - s * .063, y - .081 - len * .73, z + .002, .001, k]], SKIN, FLESH, [7, 0, 0])
  if (m.lod === 0) { F(.029 * w, .072 * w, .0092 * w); F(.0095 * w, .082 * w, .0096 * w); F(-.0105 * w, .075 * w, .0092 * w); F(-.028 * w, .059 * w, .0080 * w) } else m.loft([ring(y - .09, x - s * .007, .004, .009, .036, .03, k, 1, 3), ring(y - .135, x - s * .017, .004, .007, .032, .027, k, 1, 3), ring(y - .165, x - s * .03, .004, .002, .012, .01, k)], SKIN, FLESH, [0, 6, 0])
  m.tube([[x - s * .004, y - .022, .022, .0135 * w, k], [x - s * .010, y - .052, .045, .0115 * w, k], [x - s * .017, y - .080, .055, .0095 * w, k], [x - s * .021, y - .098, .058, .006 * w, k], [x - s * .022, y - .102, .059, .001, k]], SKIN, FLESH, [6, 4, 0])
}
// ---- a shoe: a sole with an edge of its own, the upper, and laces or a strap over the instep
export function shoe(m, side, kind, sex) {
  const s = side ? -1 : 1, x = s * J.hipX, k = one(FOOT[side]), n = [16, 8, 5][m.lod], sneaker = kind === 'sneaker', cloth = kind === 'cloth', fab = sneaker ? NYLON : cloth ? COTTON : LEATHER
  const P = [[-.072, .024, .058], [-.062, .040, .080], [-.035, .046, .096], [.0, .046, .108], [.04, .047, .090], [.085, .052, .070], [.13, .050, .054], [.162, .037, .043], [.178, .012, .028]], L = m.lod === 2 ? [P[0], P[2], P[5], P[8]] : m.lod === 1 ? [P[0], P[1], P[3], P[5], P[7], P[8]] : P
  const row = (z, w, h, lo, hi, o = 1) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, sn = sin(t), c = cos(t), q = pow(pow(abs(sn), 3) + pow(abs(c), 3), -1 / 3), mid = (lo + hi) / 2, r = (hi - lo) / 2; return [x + sn * w * q, mid + c * r * q * (c > 0 ? 1 - .12 * abs(sn) : 1), z, ...k, c < -.3 ? .65 * o : o] })
  const sole = sneaker ? .030 : cloth ? .019 : .018, slot = sneaker || cloth ? SOLE : DARK
  m.sheet([row(-.077, .006, 0, .010, .022), ...L.map(([z, w, h], i) => row(z * 1.025, w * 1.09, h, .001, sole + (i ? 0 : .006))), row(.187, .004, 0, .008, .022)], slot, LEATHER)
  m.sheet([row(-.073, .006, 0, .035, .04), ...L.map(([z, w, h]) => row(z, w * .97, h, sole - .005, h)), row(.179, .004, 0, .022, .027)], SHOE, fab)
  if (m.lod) return
  const top = z => { let i = 1; while (i < P.length - 1 && P[i][0] < z) i++; const A = P[i - 1], B = P[i]; return lerp(A[2], B[2], (z - A[0]) / (B[0] - A[0])) + .0015 }
  const bar = (z0, z1, w, r, slot_, f) => m.tube([[x - w, top(z0) - w * w * 6, z0, r, k], [x, top((z0 + z1) / 2) + .002, (z0 + z1) / 2, r, k], [x + w, top(z1) - w * w * 6, z1, r, k]], slot_, f, [5, 0, 0], LACE)
  if (cloth) { if (sex) bar(.05, .05, .044, .0045, SHOE, COTTON) } else for (let i = 0; i < 4; i++) { const z = .028 + i * .017; bar(z, z, .017, .0019, DARK, COTTON); if (sneaker) bar(z + .006, z + .012, .015, .0011, SOLE, COTTON) }
}
