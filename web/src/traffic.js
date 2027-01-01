// The few cars under way. They drive a net of streets that has no dead ends, keep to the right, turn at the corners on a curve, slow for bends,
// stop at their stop signs, take a junction one at a time, and wait for whoever is in the way. Wheels steer and roll, lamps brake and blink.
import { network } from './road-net.js'
const { hypot, atan, atan2, abs, min, max, sqrt, sin, cos, floor, PI, random, exp, round } = Math

const OFF = { primary: 2.3, secondary: 2, tertiary: 1.25, residential: 1.5, unclassified: 1.4 }
const STEP = 1

// D: the map. usable(way): may a car under way use it (not where the kerb is parked on a narrow street)
export function traffic(D, usable) {
  const N = network(D), nodes = new Map(), node = p => { const k = p[0] + ',' + p[1]; return nodes.get(k) || nodes.set(k, { key: k, x: p[0], y: p[1], out: [] }).get(k) }
  // links: a street from one corner to the next, to be driven either way
  const shared = new Map(); for (const w of N.ways) for (const p of w.P) { const k = p[0] + ',' + p[1]; shared.set(k, (shared.get(k) || 0) + 1) }
  let links = []
  for (const w of N.ways) { if (!usable(w)) continue; let i0 = 0
    for (let i = 1; i < w.P.length; i++) if (i === w.P.length - 1 || shared.get(w.P[i][0] + ',' + w.P[i][1]) > 1) { links.push({ w, i0, i1: i, a: node(w.P[i0]), b: node(w.P[i]) }); i0 = i } }
  // cut away every dead end, so that no car ever comes to the end of its road
  for (;;) { const deg = new Map(); for (const l of links) for (const n of [l.a, l.b]) deg.set(n, (deg.get(n) || 0) + 1); const keep = links.filter(l => l.a !== l.b && deg.get(l.a) > 1 && deg.get(l.b) > 1); if (keep.length === links.length) break; links = keep }
  for (const l of links) for (const d of [1, -1]) {
    let P = l.w.P.slice(l.i0, l.i1 + 1); if (d < 0) P = P.reverse()
    const off = OFF[l.w.k], lane = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], u = i ? norm(a, p) : norm(p, b), v = i < P.length - 1 ? norm(p, b) : u, x = u[0] + v[0], y = u[1] + v[1], m = hypot(x, y) || 1, k = off / max(.6, m / 2); return [p[0] + y / m * k, p[1] - x / m * k] })
    const S = [0]; for (let i = 1; i < lane.length; i++) S.push(S[i - 1] + hypot(lane[i][0] - lane[i - 1][0], lane[i][1] - lane[i - 1][1]))
    const from = d > 0 ? l.a : l.b, to = d > 0 ? l.b : l.a
    from.out.push({ l, d, from, to, P: lane, S, len: S.at(-1), dir0: norm(P[0], P[1]), dir1: norm(P.at(-2), P.at(-1)) })
  }
  const all = []; for (const n of nodes.values()) for (const o of n.out) all.push(o)
  // where a car may appear, every dozen metres
  const spots = []; for (const o of all) for (let s = 4; s < o.len - 8; s += 12) { const [x, y] = on(o, s); spots.push([o, s, x, -y]) }
  const locks = new Map(), busy = [...nodes.values()].filter(n => n.out.length > 2); for (const n of busy) n.hub = n
  const root = n => n.hub === n ? n : (n.hub = root(n.hub))
  for (const a of busy) for (const b of busy) if (a !== b && hypot(a.x - b.x, a.y - b.y) < 18) root(b).hub = root(a)
  function norm(a, b) { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1; return [x / l, y / l] }
  function on(o, s) { let i = 0; while (i < o.P.length - 2 && o.S[i + 1] < s) i++; const a = o.P[i], b = o.P[i + 1], t = (s - o.S[i]) / (o.S[i + 1] - o.S[i] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
  // the armed joint a link comes into, for its stop sign and how far back its curve starts
  const armAt = o => { const n = N.nodes.get(o.to.key); return n?.arms.find(a => a.w === o.l.w && a.set !== undefined && a.d === (o.d > 0 ? -1 : 1)) }
  // how far back from the node a car leaves the straight
  const trim = (o, end) => { const nd = end ? o.to : o.from, n = N.nodes.get(nd.key), a = n?.arms.find(a => a.w === o.l.w && a.d === (end === (o.d > 0) ? -1 : 1)); return min(o.len * .45, nd.out.length > 2 ? max(4.5, a?.set || 0) : 3) }

  // a mover's path: points a metre or so apart, with the distance run to each and the speed the bend there allows
  const push = (c, x, y) => { let n = c.px.length; const l = n ? hypot(x - c.px[n - 1], y - c.py[n - 1]) : 0
    // a point that doubles back (the inside of a tight bend) is dropped
    if (n && l < .25 || n > 1 && (x - c.px[n - 1]) * (c.px[n - 1] - c.px[n - 2]) + (y - c.py[n - 1]) * (c.py[n - 1] - c.py[n - 2]) < 0) return
    c.px.push(x); c.py.push(y); c.ps.push(n ? c.ps[n - 1] + l : 0); c.pv.push(99)
    // the bend is judged over a few metres, not at one crumb of the line
    let m = n - 1; while (m > 0 && c.ps[n] - c.ps[m] < 3) m--; let q = m - 1; while (q > 0 && c.ps[m] - c.ps[q] < 3) q--
    if (q >= 0) { const a = atan2(c.py[m] - c.py[q], c.px[m] - c.px[q]), e = atan2(y - c.py[m], x - c.px[m]), k = abs(atan2(sin(e - a), cos(e - a))) / max(1, (c.ps[n] - c.ps[q]) / 2); if (k > .025) c.pv[m] = max(2.8, sqrt(2 / k)) } }
  const straight = (c, o, s0, s1) => { for (let s = s0; s < s1; s += STEP) push(c, ...on(o, s)); push(c, ...on(o, s1)) }
  const length = c => c.ps.at(-1)
  const extend = c => {
    const o = c.tip, end = o.to
    let opts = end.out.filter(q => q.to !== o.from || q.l !== o.l)
    if (!opts.length) opts = end.out
    const turn = q => atan2(o.dir1[0] * q.dir0[1] - o.dir1[1] * q.dir0[0], o.dir1[0] * q.dir0[0] + o.dir1[1] * q.dir0[1])
    const easy = opts.filter(q => abs(turn(q)) < 2.5); if (easy.length) opts = easy
    const W = opts.map(q => exp(1.8 * cos(turn(q))) * (1 + q.l.w.rank * .5)); let r = random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < W.length - 1 && (r -= W[i]) > 0) i++
    const q = opts[i], t0 = trim(o, true), t1 = trim(q, false), u0 = length(c), arm = armAt(o)
    // the straight up to the corner, the curve through it, then the next street (its own straight is laid by the next call)
    straight(c, o, min(c.tipS, o.len - t0 - .5), o.len - t0)
    const a = on(o, o.len - t0), b = on(q, t1), da = norm(on(o, max(0, o.len - t0 - 1)), a), db = norm(b, on(q, min(q.len, t1 + 1))), k = hypot(b[0] - a[0], b[1] - a[1]) * .42, enter = length(c)
    for (let j = 1; j < 14; j++) { const t = j / 14, m = 1 - t; push(c, m * m * m * a[0] + 3 * m * m * t * (a[0] + da[0] * k) + 3 * m * t * t * (b[0] - db[0] * k) + t * t * t * b[0], m * m * m * a[1] + 3 * m * m * t * (a[1] + da[1] * k) + 3 * m * t * t * (b[1] - db[1] * k) + t * t * t * b[1]) }
    push(c, ...b)
    const angle = turn(q)
    if (end.out.length > 2) {
      const line = arm?.stop ? enter - ((arm.stopLine || arm.stop) - t0) : null
      c.gates.push({ key: root(end).key, from: o.from.key, hold: line ?? enter, stop: line !== null, waited: 0, exit: length(c), turn: abs(angle) > .6 ? (angle > 0 ? 1 : -1) : 0 })
    }
    c.tip = q; c.tipS = t1
  }
  const trimPath = c => { let n = 0; while (n < c.ps.length - 3 && c.ps[n + 1] < c.u - 8) n++; if (n > 40) { for (const k of ['px', 'py', 'ps', 'pv']) c[k].splice(0, n) } }
  const point = (c, u) => { const S = c.ps; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; S[m] < u ? lo = m : hi = m } const t = max(0, min(1, (u - S[lo]) / (S[hi] - S[lo] || 1))); return [c.px[lo] + (c.px[hi] - c.px[lo]) * t, c.py[lo] + (c.py[hi] - c.py[lo]) * t] }

  // a junction belongs to one approach at a time: those who come the same way may follow each other through
  const holds = (c, g) => locks.get(g.key)?.cars.has(c)
  const take = (c, g) => { const L = locks.get(g.key); if (!L) locks.set(g.key, { from: g.from, cars: new Set([c]) }); else if (L.from === g.from) L.cars.add(c); else return false; return true }
  const drop = (c, k) => { const L = locks.get(k); if (L) { L.cars.delete(c); if (!L.cars.size) locks.delete(k) } }
  const release = c => { for (const k of [...locks.keys()]) drop(c, k) }
  // put a car down somewhere on the net, going
  const spawn = (c, spot, speed) => {
    release(c); const [o, s] = spot
    Object.assign(c, { px: [], py: [], ps: [], pv: [], gates: [], tip: o, tipS: s, u: 0, v: speed, stuck: 0, t: random() * 9 })
    while (!c.ps.length || length(c) < 60) extend(c)
  }
  // one step: hl half its length, wb between the axles, people [[x, z]], cars the others
  const step = (c, dt, cars, people) => {
    while (length(c) - c.u < 60 || c.gates.length && length(c) - c.gates.at(-1).exit < 12) extend(c)
    let goal = c.vmax
    const stopAt = d => { goal = min(goal, d <= .05 ? 0 : sqrt(4 * d)) }
    // bends ahead
    for (let i = 0; i < c.ps.length; i++) { const d = c.ps[i] - c.u; if (d < -1 || d > 30 || c.pv[i] > 90) continue; goal = min(goal, sqrt(c.pv[i] * c.pv[i] + 4 * max(0, d - c.hl))) }
    // whoever is in the lane ahead: those going the same way, and anyone else who has stopped across it (never one coming the other way)
    const ahead = []; for (let d = 0; d <= 26; d += 1.2) ahead.push([...point(c, c.u + d), d])
    let room = 99
    for (const o of cars) if (o !== c && o.on && hypot(o.x - c.x, o.z - c.z) < 34) {
      for (const [x, y, d] of ahead) { if (d < .5) continue; if (hypot(o.x - x, -o.z - y) < 1.9) { const dot = o.hx * c.hx + o.hz * c.hz; /* where two lanes cross at a fork, one of an oncoming pair gives way */ if (dot > .15 || dot > -.6 && o.v < .3 && d > c.hl && c.stuck < 8 || dot <= -.6 && o.i < c.i && d > c.hl + 1 && d < 14) { stopAt(d - c.hl - o.hl - 1.4); room = min(room, d - o.hl) } break } }
    }
    // corners: the stop line, and the junction if the other ways have it
    let blink = 0
    for (let i = 0; i < c.gates.length; i++) {
      const g = c.gates[i], front = c.u + c.hl
      if (c.u - c.hl > g.exit) { c.gates.splice(i--, 1); if (!c.gates.some(h => h.key === g.key && h.hold - c.u < 24)) drop(c, g.key); continue }
      if (g.turn && g.hold - front < 30) blink ||= g.turn
      if (holds(c, g)) { if (front < g.hold && c.stuck > 5) drop(c, g.key); else continue }
      if (g.hold - front > 28) continue
      if (g.stop && g.waited < 1.1) { stopAt(g.hold - front); if (g.hold - front < .7 && c.v < .15) g.waited += dt; break }
      // asked for only when nothing stands between the car and the far side, and the earlier corners are its own
      if (front > g.hold + .5) continue
      // corners too close to stand between are taken together or not at all, so nobody waits inside one for the next
      let j = i + 1; while (j < c.gates.length && c.gates[j].hold - c.gates[j - 1].exit < c.hl * 2 + 3) j++
      const row = c.gates.slice(i, j), free = h => holds(c, h) || !locks.get(h.key) || locks.get(h.key).from === h.from
      if (g.hold - front < 14 && room > min(g.exit - c.u, g.hold - c.u + 8) && c.gates.slice(0, i).every(h => holds(c, h) || front > h.hold + .5) && row.every(free)) { for (const h of row) take(c, h); continue }
      stopAt(g.hold - front); break
    }
    for (const [px, pz] of people) { if (abs(px - c.x) > 28 || abs(pz - c.z) > 28) continue
      for (const [x, y, d] of ahead) if (hypot(px - x, -pz - y) < 2) { stopAt(d - c.hl - 1.8); break } }
    const want = goal - c.v, braking = want < -.25 || c.v < .25
    c.v = max(0, c.v + max(-7 * dt, min(1.9 * dt, want)))
    c.u += c.v * dt; c.roll += c.v * dt / c.R; c.t += dt
    c.stuck = c.v < .2 ? c.stuck + dt : 0
    trimPath(c)
    // where it is, which way it heads, and how far the front wheels are turned
    const [x, y] = point(c, c.u), f = point(c, c.u + c.wb / 2), b = point(c, c.u - c.wb / 2), n = point(c, c.u + c.wb / 2 + 2.2)
    let hx = f[0] - b[0], hy = f[1] - b[1]; if (hypot(hx, hy) < .3) { const q = point(c, c.u + c.wb); hx = q[0] - x; hy = q[1] - y }
    const l = hypot(hx, hy) || 1; hx /= l; hy /= l
    const head = atan2(hy, hx), next = atan2(n[1] - f[1], n[0] - f[0]), turn = atan2(sin(next - head), cos(next - head))
    const steer = max(-.6, min(.6, atan(c.wb * turn / (c.wb / 2 + 1.1))))
    c.steer += (steer - c.steer) * min(1, dt * 7)
    c.x = x; c.z = -y; c.hx = hx; c.hz = -hy
    c.signal = (braking ? 1 : 0) + (blink && floor(c.t * 2.8) % 2 === 0 ? (blink > 0 ? 2 : 4) : 0)
  }
  return { spots, spawn, step, release, links: links.length, lanes: all.map(o => o.P) }
}
