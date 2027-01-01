// The streets as a net: which arms meet at each corner, how far back the curve of each corner begins, who has the stop sign, and where the tar lies.
// roads() in world.js draws from it; the kerbside's signs, parked cars and moving cars read it, so that all agree.
const { hypot, atan2, sin, cos, tan, abs, min, max, floor, ceil, round, PI } = Math

export const WIDE = { primary: 11, secondary: 9.5, tertiary: 8.5, residential: 7, unclassified: 6.5 }
export const RANK = { primary: 4, secondary: 3, tertiary: 2, residential: 1, unclassified: 1 }
export const LIFT = r => max(0, r - 1) * .004   // where two streets cross, the larger lies a few millimetres over the other, so that they do not fight
export const historic = (x, y) => abs(x) < 170 && y > -330 && y < 75

let made = null
export function network(D) {
  if (made?.D === D) return made
  const ways = [], nodes = new Map()
  D.r.forEach(([k0, , name, br, area, q], id) => {
    const k = k0.replace('_link', ''); if (area || !RANK[k]) return
    const P = [], S = [0]; for (let i = 0; i < q.length; i += 2) P.push([q[i] / 10, q[i + 1] / 10]); for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    const w = { id, k, name: name || '', br, P, S, len: S.at(-1), hw: WIDE[k] / 2, rank: RANK[k], zones: [], mouth: [[], []] }; ways.push(w)
    if (!br) P.forEach((p, i) => { const key = p[0] + ',' + p[1], n = nodes.get(key) || nodes.set(key, { key, x: p[0], y: p[1], arms: [] }).get(key); for (const d of [-1, 1]) if (P[i + d]) n.arms.push({ n, w, i, d, s: S[i] }) })
  })
  const at = (w, s) => { let i = 0; while (i < w.P.length - 2 && w.S[i + 1] < s) i++; const a = w.P[i], b = w.P[i + 1], l = w.S[i + 1] - w.S[i] || 1, t = max(0, min(1, (s - w.S[i]) / l)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  // which way an arm sets off: judged a few metres out, not by its first crumb of a segment
  const dirOf = (a, back) => { const [x, y] = at(a.w, max(0, min(a.w.len, a.s + a.d * back))), l = hypot(x - a.n.x, y - a.n.y) || 1; return [(x - a.n.x) / l, (y - a.n.y) / l] }
  const joints = []
  for (const n of nodes.values()) {
    const arms = n.arms; if (arms.length < 2 || arms.length === 2 && arms[0].w === arms[1].w) continue
    for (const a of arms) { a.len = a.d > 0 ? a.w.len - a.s : a.s; a.dir = dirOf(a, min(4, a.len || 1)); a.a = atan2(a.dir[1], a.dir[0]); a.set = 0 }
    arms.sort((p, q) => p.a - q.a)
    n.corners = []
    for (let i = 0; i < arms.length; i++) {
      const A = arms[i], B = arms[(i + 1) % arms.length], phi = ((B.a - A.a) % (2 * PI) + 2 * PI) % (2 * PI) || 2 * PI
      if (phi < .45 || phi > 2.75) { n.corners.push({ A, B, phi }); continue }
      const [ax, ay] = A.dir, [bx, by] = B.dir, la = [-ay, ax], rb = [by, -bx], qx = rb[0] * B.w.hw - la[0] * A.w.hw, qy = rb[1] * B.w.hw - la[1] * A.w.hw, den = ax * by - ay * bx
      const t = (qx * by - qy * bx) / den, u = (qx * ay - qy * ax) / den, small = A.w.rank < 2 || B.w.rank < 2
      // as wide a curve as the two arms have room for
      let R = small ? 4.2 : 6; const room = min(A.len, B.len, 26) - max(t, u); R = max(.8, min(R, room * tan(phi / 2)))
      const tau = R / tan(phi / 2), tA = t + tau, tB = u + tau
      if (tA > 30 || tB > 30) { n.corners.push({ A, B, phi }); continue }
      const X = [n.x + la[0] * A.w.hw + ax * t, n.y + la[1] * A.w.hw + ay * t], bl = hypot(ax + bx, ay + by) || 1, h = R / sin(phi / 2), C = [X[0] + (ax + bx) / bl * h, X[1] + (ay + by) / bl * h]
      const TA = [X[0] + ax * tau, X[1] + ay * tau], TB = [X[0] + bx * tau, X[1] + by * tau]
      const a0 = atan2(TA[1] - C[1], TA[0] - C[0]); let da = atan2(TB[1] - C[1], TB[0] - C[0]) - a0; da -= 2 * PI * Math.round(da / (2 * PI))
      const steps = max(3, ceil(abs(da) * R / .8))
      n.corners.push({ A, B, phi, C, R, tA, tB, arc: r => Array.from({ length: steps + 1 }, (_, j) => [C[0] + cos(a0 + da * j / steps) * r, C[1] + sin(a0 + da * j / steps) * r]) })
      A.set = max(A.set, tA); B.set = max(B.set, tB)
      // the straight kerbs of the two arms stop where this curve takes over
      A.w.mouth[A.d > 0 ? 1 : 0].push(A.d > 0 ? [A.s, A.s + tA] : [A.s - tA, A.s]); B.w.mouth[B.d > 0 ? 0 : 1].push(B.d > 0 ? [B.s, B.s + tB] : [B.s - tB, B.s])
    }
    joints.push(n)
    // lines are not painted through a junction: all go where another street at least as large comes in, only the side lines where a lesser one does
    if (arms.length > 2) for (const a of arms) {
      const others = arms.filter(b => b !== a && !(b.w.name === a.w.name && a.w.name) && abs(b.dir[0] * a.dir[0] + b.dir[1] * a.dir[1]) < .9); if (!others.length) continue
      const set = max(a.set, ...others.map(b => b.w.hw + .5)), code = others.some(b => b.w.rank >= a.w.rank) ? 2 : 1
      a.w.zones.push(a.d > 0 ? [a.s, a.s + set, code] : [a.s - set, a.s, code])
    }
    // who stops: the lesser street; where all are small, all four ways, or the stem of a T
    if (arms.length >= 3 && !historic(n.x, n.y)) {
      const top = max(...arms.map(a => a.w.rank)), low = arms.filter(a => a.w.rank < top)
      let need = low
      if (!low.length && top === 1) need = arms.length >= 4 ? arms : [arms.reduce((m, a) => { const v = abs(arms.reduce((s, b) => s + (a === b ? 0 : a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1]), 0)); return !m || v < m.v ? { a, v } : m }, null).a]
      for (const a of need) { const cross = max(...arms.filter(b => abs(b.dir[0] * a.dir[0] + b.dir[1] * a.dir[1]) < .8).map(b => b.w.hw), 3), back = max(cross + 1.8, a.set + .3); if (a.len > back + 5) a.stop = back }
    }
  }
  return made = { D, ways, nodes, joints, at, crossings: [] }
}

// which street (or any thing with P and hw) runs nearest a point: how far from its line, which way it runs there, and on which side the point is
export function finder(ways, cell = 24, pad = 14) {
  const map = new Map(), key = (i, j) => i * 100003 + j
  for (const w of ways) for (let i = 0; i + 1 < w.P.length; i++) { const [ax, ay] = w.P[i], [bx, by] = w.P[i + 1], s = { w, i, ax, ay, bx, by }; for (let u = floor((min(ax, bx) - pad) / cell); u <= floor((max(ax, bx) + pad) / cell); u++) for (let v = floor((min(ay, by) - pad) / cell); v <= floor((max(ay, by) + pad) / cell); v++) { const k = key(u, v); (map.get(k) || map.set(k, []).get(k)).push(s) } }
  const near = (x, y) => map.get(key(floor(x / cell), floor(y / cell))) || []
  // deepest = the one whose carriageway the point is furthest inside (or nearest to)
  return (x, y, skip) => { let best = null, bd = 1e9; for (const s of near(x, y)) { if (s.w === skip) continue; const vx = s.bx - s.ax, vy = s.by - s.ay, t = max(0, min(1, ((x - s.ax) * vx + (y - s.ay) * vy) / (vx * vx + vy * vy || 1))), px = s.ax + vx * t, py = s.ay + vy * t, d = hypot(px - x, py - y); if (d - s.w.hw < bd) { bd = d - s.w.hw; const l = hypot(vx, vy) || 1; best = { w: s.w, d, off: bd, px, py, tx: vx / l, ty: vy / l, s: s.w.S ? s.w.S[s.i] + t * l : 0 } } } return best }
}

// the tar as it is drawn, so that wheels, drains and paint stand on it and not on the ground somewhere under it
const DECK = new Map(), CELL = 4
// walks, their round slabs and the tops of kerbs: walked on, but not driven or painted on
export const PAVE = new Map()
export function deck(pos, index, map = DECK) {
  const n = index ? index.length : pos.length / 3
  for (let i = 0; i < n; i += 3) {
    const t = []; for (let k = 0; k < 3; k++) { const v = index ? index[i + k] : i + k; t.push(pos[3 * v], -pos[3 * v + 2], pos[3 * v + 1]) }
    for (let u = floor(min(t[0], t[3], t[6]) / CELL); u <= floor(max(t[0], t[3], t[6]) / CELL); u++) for (let v = floor(min(t[1], t[4], t[7]) / CELL); v <= floor(max(t[1], t[4], t[7]) / CELL); v++) { const k = u * 100003 + v; (map.get(k) || map.set(k, []).get(k)).push(t) }
  }
}
// height of the highest tar at (x east, y north), or null where there is none
export function tar(x, y, map = DECK) {
  let best = null
  for (const t of map.get(floor(x / CELL) * 100003 + floor(y / CELL)) || []) {
    const x0 = t[3] - t[0], y0 = t[4] - t[1], x1 = t[6] - t[0], y1 = t[7] - t[1], den = x0 * y1 - x1 * y0; if (abs(den) < 1e-9) continue
    const px = x - t[0], py = y - t[1], a = (px * y1 - x1 * py) / den, b = (x0 * py - px * y0) / den; if (a < -1e-4 || b < -1e-4 || a + b > 1.0002) continue
    const h = t[2] + (t[5] - t[2]) * a + (t[8] - t[2]) * b; if (best === null || h > best) best = h
  }
  return best
}

// where the soles of someone on foot go, (x east, y north): the highest thing drawn there, else the turf. Where the walking height is not the ground's (the stands), that
export function underfoot(G, x, y) {
  const w = G.walk(x, -y); if (abs(w - G.at(x, -y)) > .05) return w + .04
  const a = tar(x, y), b = tar(x, y, PAVE), top = a === null ? b : b === null ? a : max(a, b)
  return top !== null && abs(top - w) < .7 ? top : G.skin(x, y, G.turf || G.h) + .012
}

// The survey knows the tops of the trees, and a crown that leans over a street put its trunk in the tar. Such a trunk steps back to the nearest ground behind the kerb, or beside the path; one with nowhere to go is left out.
// t: [x, y, height, crown] in tenths of a metre, one after the other
export function rooted(t, D, solid) {
  const lots = D.a.filter(a => a[0] === 'parking').map(a => { const r = []; for (let i = 0; i < a[3].length; i += 2) r.push([a[3][i] / 10, a[3][i + 1] / 10]); return { r, x0: min(...r.map(p => p[0])), x1: max(...r.map(p => p[0])), y0: min(...r.map(p => p[1])), y1: max(...r.map(p => p[1])) } })
  const inLot = (x, y) => lots.some(({ r, x0, x1, y0, y1 }) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c })
  const hard = (x, y) => tar(x, y) !== null || tar(x, y, PAVE) !== null, free = (x, y, r) => !solid(x, -y) && !hard(x, y) && !hard(x + r, y) && !hard(x - r, y) && !hard(x, y + r) && !hard(x, y - r)
  const grid = new Map(), key = (x, y) => floor(x / 4) * 100003 + floor(y / 4), put = (x, y) => { const k = key(x, y); (grid.get(k) || grid.set(k, []).get(k)).push(x, y) }, crowd = (x, y) => { for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const g = grid.get(key(x + u * 4, y + v * 4)); if (g) for (let i = 0; i < g.length; i += 2) if (hypot(g[i] - x, g[i + 1] - y) < 2.4) return true } return false }
  const out = [], late = [], count = { moved: 0, left: 0 }; for (let i = 0; i < t.length; i += 4) { const x = t[i] / 10, y = t[i + 1] / 10; if (hard(x, y)) { late.push(i); continue } put(x, y); out.push(t[i], t[i + 1], t[i + 2], t[i + 3]) }
  for (const i of late) { const x = t[i] / 10, y = t[i + 1] / 10, road = tar(x, y) !== null, lot = road && inLot(x, y), far = lot ? 3 : 9, r = min(.5, max(.2, t[i + 2] / 10 * .019)) + .15; let at = null
    for (let d = .4; d <= far && !at; d += .4) for (let k = 0, n = ceil(d * 5) + 3; k < n; k++) { const a = (k + (i % 7) / 7) / n * 2 * PI, u = x + d * cos(a), v = y + d * sin(a); if (free(u, v, r) && !crowd(u, v)) { at = [u, v]; break } }
    if (!at && road && !lot) { count.left++; continue } if (at) count.moved++; else at = [x, y]; put(...at); out.push(round(at[0] * 10), round(at[1] * 10), t[i + 2], t[i + 3]) }
  rooted.count = count; return out
}
