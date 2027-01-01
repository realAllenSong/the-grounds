// What makes a street's edge: the curve of tar round each corner, the concrete kerb with its ramps, pavements that stop at the kerb and go on across it,
// painted crossings where a mapped walk crosses and stop lines where a sign stands.
import * as T from 'three'
import { network, finder, tar, deck, LIFT, PAVE } from './road-net.js'
const { hypot, abs, min, max, floor, ceil, PI, sin, cos } = Math

const KERB = .17
export function edges(G, D, solid) {
  const N = network(D), street = finder(N.ways.filter(w => !w.br)), ground = (x, y) => max(G.at(x, -y), G.skin(x, y))
  const service = finder(D.r.filter(r => r[0] === 'service' && !r[3] && !r[4]).map(r => { const P = []; for (let i = 0; i < r[5].length; i += 2) P.push([r[5][i] / 10, r[5][i + 1] / 10]); return { P, hw: 2.2 } }))
  const lots = D.a.filter(a => a[0] === 'parking').map(a => { const r = []; for (let i = 0; i < a[3].length; i += 2) r.push([a[3][i] / 10, a[3][i + 1] / 10]); return { r, x0: min(...r.map(p => p[0])), x1: max(...r.map(p => p[0])), y0: min(...r.map(p => p[1])), y1: max(...r.map(p => p[1])) } })
  const inLot = (x, y) => lots.some(o => { if (x < o.x0 || x > o.x1 || y < o.y0 || y > o.y1) return false; let c = false; const r = o.r; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c })

  // ---------------- the tar round the corners: from the node out to the curve, in three rings so that it follows the ground
  const fill = { p: [], uv: [], rw: [], ix: [] }, corner = new Map(), ck = (x, y) => floor(x / 16) * 100003 + floor(y / 16)
  const fan = (n, rim, lift) => { const R = 3, base = fill.p.length / 3; for (const [x, y] of rim) for (let j = 0; j <= R; j++) { const px = n.x + (x - n.x) * j / R, py = n.y + (y - n.y) * j / R; fill.p.push(px, G.at(px, -py) + .047 + lift, -py); fill.uv.push(px * .93 + py * .37 + 400, py * .93 - px * .37); fill.rw.push(0) }
    for (let i = 0; i + 1 < rim.length; i++) for (let j = 0; j < R; j++) { const a = base + i * (R + 1) + j, b = a + R + 1, up = (rim[i][0] - n.x) * (rim[i + 1][1] - n.y) - (rim[i][1] - n.y) * (rim[i + 1][0] - n.x) > 0; up ? fill.ix.push(a, b + 1, b, a, a + 1, b + 1) : fill.ix.push(a, b, b + 1, a, b + 1, a + 1) } }
  for (const n of N.joints) for (const c of n.corners) {
    const { A, B } = c, lift = LIFT(min(A.w.rank, B.w.rank)) - .004, la = [-A.dir[1], A.dir[0]], rb = [B.dir[1], -B.dir[0]], ea = [n.x + la[0] * A.w.hw, n.y + la[1] * A.w.hw], eb = [n.x + rb[0] * B.w.hw, n.y + rb[1] * B.w.hw]
    if (c.arc) { const rim = [[n.x + A.dir[0] * c.tA, n.y + A.dir[1] * c.tA], ...c.arc(c.R), [n.x + B.dir[0] * c.tB, n.y + B.dir[1] * c.tB]]; fan(n, rim, lift)
      for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const k = ck(c.C[0] + u * 16, c.C[1] + v * 16); (corner.get(k) || corner.set(k, []).get(k)).push([n, rim]) } }
    // the outer side of a bend: a round end, so that two square-cut ribbons leave no notch
    else if (c.phi > PI + .03 && c.phi < 2 * PI - .5) { const a0 = Math.atan2(ea[1] - n.y, ea[0] - n.x); let da = Math.atan2(eb[1] - n.y, eb[0] - n.x) - a0; da = (da % (2 * PI) + 2 * PI) % (2 * PI); if (da < PI) fan(n, Array.from({ length: 6 }, (_, j) => { const t = j / 5, r = A.w.hw + (B.w.hw - A.w.hw) * t; return [n.x + cos(a0 + da * t) * r, n.y + sin(a0 + da * t) * r] }), lift) }
  }
  deck(fill.p, fill.ix)
  const inPoly = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
  const inCorner = (x, y) => (corner.get(ck(x, y)) || []).some(([n, rim]) => inPoly([[n.x, n.y], ...rim], x, y))
  // is this point on a carriageway (of any street, or a corner's curve), widened by m
  const onTar = (x, y, m) => { const s = street(x, y); return !!s && s.off < m || inCorner(x, y) }

  // ---------------- pavements: pushed out where they would run along inside a street, cut where they cross one
  const ramps = new Map(), ramp = (x, y) => { const k = ck(x, y); (ramps.get(k) || ramps.set(k, []).get(k)).push([x, y]) }
  const rampAt = (x, y) => { let d = 9; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [a, b] of ramps.get(ck(x + u * 16, y + v * 16)) || []) d = min(d, hypot(a - x, b - y)); return d }
  const paint = [], pads = [], painted = []
  const walk = (q, hw, steps) => {
    const P = []; for (let i = 0; i + 3 < q.length; i += 2) { const ax = q[i] / 10, ay = q[i + 1] / 10, bx = q[i + 2] / 10, by = q[i + 3] / 10, l = hypot(bx - ax, by - ay); if (l < .05) continue; const s = street((ax + bx) / 2, (ay + by) / 2), n = max(1, ceil(l / (s && s.off < l / 2 + 4 ? 1.4 : 3))); for (let t = 0; t < n; t++) P.push([ax + (bx - ax) * t / n, ay + (by - ay) * t / n, (bx - ax) / l, (by - ay) / l]) }
    if (!P.length) return []
    P.push([q.at(-2) / 10, q.at(-1) / 10, P.at(-1)[2], P.at(-1)[3]])
    if (!steps) for (const p of P) { const s = street(p[0], p[1]); if (!s) continue; const along = abs(p[2] * s.tx + p[3] * s.ty), out = s.w.hw + KERB + hw
      if (along > .82 && s.d < out) { const side = (p[0] - s.px) * -s.ty + (p[1] - s.py) * s.tx >= 0 ? 1 : -1; p[0] = s.px - s.ty * out * side; p[1] = s.py + s.tx * out * side } }
    const inside = P.map(p => !steps && onTar(p[0], p[1], KERB * .5))
    const meet = (a, b) => { let lo = 0, hi = 1; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; onTar(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, KERB * .5) ? hi = m : lo = m } return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo] }
    const runs = []; let run = null, gap = null
    for (let i = 0; i < P.length; i++) {
      if (!inside[i]) { if (!run) { run = []; if (i) { const e = meet(P[i], P[i - 1]); run.push(e); gap ||= { from: null }; gap.to = e } } run.push([P[i][0], P[i][1]]); if (gap) { cross(gap.from, gap.to); gap = null } continue }
      if (run) { const e = meet(P[i - 1], P[i]); run.push(e); runs.push(run); run = null; gap = { from: e } }
      else if (!gap) gap = { from: null }
      if (i === P.length - 1 && gap.from) cross(gap.from, [P[i][0], P[i][1]], true)
      if (!gap.from) gap.first ||= [P[i][0], P[i][1]]
    }
    if (run) runs.push(run)
    // a walk that begins in the middle of the road: the half crossing from there to its first kerb
    if (inside[0] && runs.length) cross(runs[0][0], [P[0][0], P[0][1]], true)
    return runs.filter(r => r.length > 1)
  }
  // a crossing from a kerb at a towards b (another kerb, or the middle of the road)
  function cross(a, b, half) {
    if (!a || !b) return
    const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.6 || L > 26) return
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, s = street(mx, my); if (!s || s.off > 0 || abs(ux * s.tx + uy * s.ty) > .72) return
    for (const e of half ? [a] : [a, b]) { ramp(e[0], e[1]); const d = e === a ? 1 : -1; pads.push([e[0] - ux * d * .35, e[1] - uy * d * .35, ux, uy]) }
    if (painted.some(p => hypot(p[0] - mx, p[1] - my) < 2.2)) return; painted.push([mx, my]); N.crossings.push({ x: mx, y: my, w: s.w, s: s.s })
    // the larger streets get the ladder of bars, the small ones two lines
    const W = 2.6, sx = -uy, sy = ux, bar = (p0, p1, wide) => { const l = hypot(p1[0] - p0[0], p1[1] - p0[1]), n = max(1, ceil(l / .8)), ex = (p1[0] - p0[0]) / l, ey = (p1[1] - p0[1]) / l, ox = -ey * wide / 2, oy = ex * wide / 2
      for (let i = 0; i < n; i++) { const p = [p0[0] + ex * l * i / n, p0[1] + ey * l * i / n], q = [p0[0] + ex * l * (i + 1) / n, p0[1] + ey * l * (i + 1) / n]; paint.push([[p[0] - ox, p[1] - oy], [q[0] - ox, q[1] - oy], [q[0] + ox, q[1] + oy], [p[0] + ox, p[1] + oy]]) } }
    if (s.w.rank >= 2) for (let t = .55; t < L - .3; t += 1.1) bar([a[0] + ux * t - sx * W / 2, a[1] + uy * t - sy * W / 2], [a[0] + ux * t + sx * W / 2, a[1] + uy * t + sy * W / 2], .5)
    else for (const e of [-1, 1]) bar([a[0] + ux * .25 + sx * e * W / 2, a[1] + uy * .25 + sy * e * W / 2], [a[0] + ux * (L - .2) + sx * e * W / 2, a[1] + uy * (L - .2) + sy * e * W / 2], .2)
  }

  // ---------------- what is left to build once the walks are known: stop lines, kerbs, paint
  const finish = (grp) => {
    for (const n of N.joints) for (const a of n.arms) if (a.stop) {
      let back = a.stop; for (const c of N.crossings) if (c.w === a.w) { const d = (c.s - a.s) * a.d; if (d > 0 && d < a.stop + 7) back = max(back, d + 2.2) }
      if (back > a.len - 3) continue; a.stopLine = back
      const [x, y, tx, ty] = N.at(a.w, a.s + a.d * back), lx = -ty * a.d, ly = tx * a.d, wx = tx * .2, wy = ty * .2, hw = a.w.hw
      for (let i = 0; i < 4; i++) { const f = .15 + (hw - .55) * i / 4, g = .15 + (hw - .55) * (i + 1) / 4; paint.push([[x + lx * f - wx, y + ly * f - wy], [x + lx * g - wx, y + ly * g - wy], [x + lx * g + wx, y + ly * g + wy], [x + lx * f + wx, y + ly * f + wy]]) }
    }
    const cells = new Map(), bin = (x, y) => { const k = floor(x / 200) + ',' + floor(y / 200); return cells.get(k) || cells.set(k, { stone: [], paint: [], pad: [] }).get(k) }
    const height = (x, y) => tar(x, y) ?? ground(x, y) + .045
    for (const q of paint) { const L = bin(...q[0]).paint, v = q.map(([x, y]) => [x, height(x, y) + .008, -y]); L.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]) }
    // the yellow dimpled plate where a walk steps off the kerb
    for (const [x, y, ux, uy] of pads) { const L = bin(x, y).pad, v = [[-.3, -.7], [.3, -.7], [.3, .7], [-.3, .7]].map(([a, b]) => { const px = x + ux * a - uy * b, py = y + uy * a + ux * b; return [px, height(px, py) + .034, -py] }); L.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]) }
    // a run of kerb: points along its middle, and for each the unit pointing away from the road
    const kerb = (pts) => {
      if (pts.length < 2) return
      // on the straight, one piece in three is enough; curves, ramps and ends keep them all
      let skip = 0; pts = pts.filter((p, i) => { const q = pts[i - 1], r = pts[i + 1]; if (!q || !r || skip >= 2 || rampAt(p[0], p[1]) < 2.6 || p[2] * r[2] + p[3] * r[3] < .9995) { skip = 0; return true } skip++; return false })
      const sec = pts.map(([x, y, ox, oy], i) => { const end = i === 0 || i === pts.length - 1, d = rampAt(x, y), up = end ? .015 : .015 + .11 * max(0, min(1, (d - 1.2) / .7)), road = height(x - ox * .16, y - oy * .16), h = road + up, w = KERB / 2
        return [[x - ox * w, road - .06, -(y - oy * w)], [x - ox * w, h - .012, -(y - oy * w)], [x - ox * (w - .02), h, -(y - oy * (w - .02))], [x + ox * w, h, -(y + oy * w)], [x + ox * w, min(road, ground(x + ox * .2, y + oy * .2), G.skin(x + ox * .25, y + oy * .25, G.low)) - .08, -(y + oy * w)]] })
      const L = bin(pts[0][0], pts[0][1]).stone
      for (let i = 0; i + 1 < sec.length; i++) deck([...sec[i][1], ...sec[i + 1][1], ...sec[i + 1][3], ...sec[i][3]], [0, 1, 2, 0, 2, 3], PAVE)
      for (let i = 0; i + 1 < sec.length; i++) for (let j = 0; j < 4; j++) { const a = sec[i][j], b = sec[i + 1][j], c = sec[i + 1][j + 1], d = sec[i][j + 1]; L.push(...a, ...b, ...c, ...a, ...c, ...d) }
    }
    const clear = (x, y, own) => !solid(x, -y) && !onTar(x, y, -.02) && !((service(x, y)?.off ?? 9) < .3) && !inLot(x, y) && abs(G.at(x, -y) - ground(x, y)) < .5
    for (const w of N.ways) if (!w.br) for (const side of [1, -1]) {
      const mouths = w.mouth[side > 0 ? 1 : 0]; let run = []
      const cuts = [0, w.len]; for (const [a, b] of mouths) cuts.push(max(0, a), min(w.len, b)); for (let s = 0; s < w.len; s += 1.1) cuts.push(s); cuts.sort((a, b) => a - b)
      let prev = -9
      for (const s of cuts) {
        if (s - prev < .25) continue; prev = s
        const [, , ax, ay] = N.at(w, s - .5), [x, y, bx, by] = N.at(w, s + .01), l = hypot(ax + bx, ay + by) || 1, tx = (ax + bx) / l, ty = (ay + by) / l, o = (w.hw + KERB / 2) / max(.6, l / 2), px = x - ty * side * o, py = y + tx * side * o
        if (!mouths.some(([a, b]) => s > a + .02 && s < b - .02) && clear(px, py)) run.push([px, py, -ty * side, tx * side])
        else { kerb(run); run = [] }
      }
      kerb(run)
    }
    for (const n of N.joints) for (const c of n.corners) if (c.arc) { let run = []; const r = c.R - KERB / 2; if (r < .2) continue
      for (const [x, y] of c.arc(r)) { if (clear(x, y)) run.push([x, y, (c.C[0] - x) / r, (c.C[1] - y) / r]); else { kerb(run); run = [] } } kerb(run) }
    return cells
  }
  return { N, fill, walk, finish }
}
