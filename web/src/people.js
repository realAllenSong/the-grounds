// Students on their way somewhere: they follow the mapped footpaths, keep to the right, walk in twos, stop to talk, and thin out at night.
// Who they are and how they look and move is folk.js; this file only says where each one is, which way they face and what they are doing.
import { folk, who } from './folk.js'
import { stride } from './folk-gait.js'
import { underfoot } from './road-net.js'
const { PI, abs, min, max, floor, sin, cos, hypot, atan2, random } = Math, ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, pick = (L, r) => L[floor(r * L.length)]
// how busy it is, by the hour: slow mornings, the rush between classes, an evening trickle
const busy = h => { const K = [[5, .02], [7.5, .15], [9, .7], [11, 1], [13, 1], [16, .95], [18, .7], [20, .4], [22, .18]]; for (let i = 1; i < K.length; i++) if (h < K[i][0]) return max(.02, K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (h - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return .18 }

export function people(G, D, solid, U, phone) {
  // the footpaths as a net of points; paths that share a point are joined there
  const X = [], Y = [], L = [], at = new Map(), cell = new Map(), node = (x, y) => { const k = x + ',' + y; let n = at.get(k); if (n === undefined) { at.set(k, n = X.length); X.push(x / 10); Y.push(-y / 10); L.push([]); const c = floor(x / 400) + ',' + floor(-y / 400); if (!cell.has(c)) cell.set(c, []); cell.get(c).push(n) } return n }
  for (const [k, , , br, area, q] of D.r) { if (br || area || !/^(footway|path|pedestrian|steps|cycleway)$/.test(k)) continue; for (let i = 0; i + 3 < q.length; i += 2) { const a = node(q[i], q[i + 1]), b = node(q[i + 2], q[i + 3]), l = hypot(X[a] - X[b], Y[a] - Y[b]); if (l < .05) continue; let ok = true; for (let t = 0; t <= l && ok; t += .8) if (solid(X[a] + (X[b] - X[a]) * t / l, Y[a] + (Y[b] - Y[a]) * t / l)) ok = false; if (ok) { L[a].push(b); L[b].push(a) } } }
  const N = phone ? 40 : 96, F = folk(phone, N), grp = F.group; grp.userData.pass = 1; grp.F = F; grp.who = who
  const porch = (x, z) => abs(x) > 26 && abs(x) < 64 && z > -20 && z < 250   // under the colonnades there is only room for one, past the rocking chairs
  const trunk = (x, z) => { const t = G.stems; for (let i = 0; i < t.length; i += 4) if (abs(t[i] / 10 - x) < 1.4 && abs(t[i + 1] / 10 + z) < 1.4) return true; return false }
  const S = []; let live = 0
  const near = (cx, cz, r0, r1) => { const C = []; for (let i = floor((cx - r1) / 40); i <= floor((cx + r1) / 40); i++) for (let j = floor((cz - r1) / 40); j <= floor((cz + r1) / 40); j++) { const c = cell.get(i + ',' + j); if (c) for (const n of c) { const d = hypot(X[n] - cx, Y[n] - cz); if (d > r0 && d < r1 && L[n].length) C.push(n) } } return C }
  const next = (a, b) => { const O = L[b].filter(n => n !== a); if (!O.length) return a; const d = atan2(Y[b] - Y[a], X[b] - X[a]); let best = O[0], w = 1e9; for (const n of O) { let t = abs(atan2(Y[n] - Y[b], X[n] - X[b]) - d) % (2 * PI); if (t > PI) t = 2 * PI - t; t += random() * 1.5; if (t < w) { w = t; best = n } } return best }
  const put = (i, C, cx, cz) => { const p = S[i], n = pick(C, random()), o = pick(L[n], random()); Object.assign(p, { a: n, b: o, t: 0, v: 1.15 + random() * .5, side: .3 + random() * .35, off: 0, ph: random() * 6, on: true, mate: null, still: 0, amp: 1, x: X[n], z: Y[n], yaw: atan2(X[o] - X[n], Y[o] - Y[n]), y: undefined, now: undefined, c: who(), born: now0, look: 0, e: random(), seed: random() }); return p }
  function fill(i, cx, cz, r0, r1) {
    const C = near(cx, cz, r0, r1); if (C.length < 3) { S[i].on = false; return }
    const p = put(i, C, cx, cz); if (i % 14 === 0 && i + 2 < N) {                    // a few who have stopped to talk, off the path
      const w = hypot(X[p.b] - X[p.a], Y[p.b] - Y[p.a]) || 1, k = random() < .5 ? 1 : -1, lawn = abs(cx) < 60 && cz > -10 && cz < 240, gx = lawn ? (random() - .5) * 44 : X[p.a] - (Y[p.b] - Y[p.a]) / w * 3 * k, gz = lawn ? max(48, min(205, cz + (random() - .5) * 110)) : Y[p.a] + (X[p.b] - X[p.a]) / w * 3 * k, n = random() < .5 ? 2 : 3, a0 = random() * 6.28; if (porch(gx, gz) || trunk(gx, gz) || [0, 1, 2, 3].some(q => solid(gx + cos(q * 1.57) * 1.1, gz + sin(q * 1.57) * 1.1))) return
      for (let j = 0; j < n; j++) { const q = j ? put(i + j, C, cx, cz) : p, a = a0 + j / n * 2 * PI; q.still = 1; q.amp = 0; q.x = gx + cos(a) * .55; q.z = gz + sin(a) * .55; q.yaw = atan2(gx - q.x, gz - q.z) } }
    else if (i % 7 === 3 && i + 1 < N) { const q = put(i + 1, C, cx, cz); Object.assign(q, { mate: p }); p.v = min(p.v, 1.3) } }
  for (let i = 0; i < N; i++) S.push({ on: false })
  let first = true, now0 = 0
  // what is handed to folk.js, one at a time
  const P = { x: 0, y: 0, z: 0, yaw: 0, scale: 1, L: 0, ph: 0, speed: 0, t: 0, seed: 0, act: '', side: 0, look: 0, nod: 0, stoop: 0, head: 1, wide: 0 }
  grp.userData.update = (dt, now, cam, eye, hour, sun, night, hide) => {
    grp.visible = !hide && cam.high < 160; if (!grp.visible) { first = true; return } const cx = eye.x, cz = eye.z, R = cam.high < 12 ? 95 : 130, want = floor(N * busy(hour)); live = 0; now0 = first ? -1e9 : now
    for (let i = 0; i < N; i++) { const p = S[i]; const d = p.on ? hypot(p.x - cx, p.z - cz) : 1e9
      if (i >= want) { if (p.on && d > 45) p.on = false; if (first) p.on = false } else if (d > R + 25 && !(p.mate && p.mate.on && hypot(p.mate.x - cx, p.mate.z - cz) < R) && (first || random() < .06)) { if (!(i % 7 === 4 && S[i - 1].on && i - 1 < want) && !(i % 14 > 0 && i % 14 < 3 && S[i - i % 14].still && S[i - i % 14].on)) fill(i, cx, cz, first ? 5 : R * .72, R) }
    }
    F.begin(cam.cam, sun, night); const C = cam.cam.position; if (cam.high < 4) { const v = grp.walker?.(now); if (v) F.draw(v.c, v.p, 1, true) }
    for (let i = 0; i < N; i++) { const p = S[i]; if (!p.on) continue; let speed = 0
      if (p.mate) { const q = p.mate; if (!q.on || q.a === undefined) { p.mate = null; continue } const w = porch(q.x, q.z), tx = q.x + (w ? -sin(q.yaw) * 1.3 : cos(q.yaw) * .72), tz = q.z - (w ? cos(q.yaw) * 1.3 : sin(q.yaw) * .72); const dx = tx - p.x, dz = tz - p.z, l = hypot(dx, dz); if (l > 6) { p.x = tx; p.z = tz } else { const k = min(1, dt * 4); p.x += dx * k; p.z += dz * k } p.yaw = q.yaw; speed = q.now ?? q.v }
      else if (!p.still) { let ax = X[p.a], az = Y[p.a], bx = X[p.b], bz = Y[p.b], l = hypot(bx - ax, bz - az) || .1; const dx = cx - p.x, dz = cz - p.z, dd = hypot(dx, dz), fx = sin(p.yaw), fz = cos(p.yaw), ahead = dx * fx + dz * fz; let dodge = 0; if (cam.high < 4 && dd < 3 && ahead > -.3) { const s = dx * -cos(p.yaw) + dz * sin(p.yaw); dodge = (s >= 0 ? -1 : 1) * (1.25 - min(1.2, abs(s))); if (abs(s) < .55 && dd < .9) speed = -1 }
        p.off += (dodge - p.off) * min(1, dt * 2.5); const v = speed < 0 ? 0 : p.v; speed = v; p.now = v; p.t += v * dt; while (p.t > l) { p.t -= l; const c = next(p.a, p.b); p.a = p.b; p.b = c; ax = X[p.a]; az = Y[p.a]; bx = X[p.b]; bz = Y[p.b]; l = hypot(bx - ax, bz - az) || .1 }
        const ux = (bx - ax) / l, uz = (bz - az) / l, s = (porch(p.x, p.z) ? 0 : p.side) + p.off, tx = ax + ux * p.t - uz * s, tz = az + uz * p.t + ux * s, k = min(1, dt * 5), hx = tx - p.x, hz = tz - p.z; if (hypot(hx, hz) > 5) { p.x = tx; p.z = tz } else { p.x += hx * k; p.z += hz * k } let da = atan2(ux, uz) - p.yaw; da = atan2(sin(da), cos(da)); p.yaw += da * min(1, dt * 5) }
      p.amp += ((p.still || speed <= 0 ? 0 : min(1.1, speed / 1.35)) - p.amp) * min(1, dt * 6); const c = p.c, v = speed > 0 ? speed : p.v, cyc = stride(1.72 * c.scale, v); p.ph += speed > 0 ? speed * dt / cyc : 0
      const gy = underfoot(G, p.x, -p.z); p.y = p.y === undefined || abs(p.y - gy) > 1.5 ? gy : p.y + (gy - p.y) * min(1, dt * 10); if (hypot(p.x - cx, p.z - cz) < .55 && cam.high < 4) continue
      live++
      // what the hands do and where the eyes go
      const amp = ss(.03, .7, p.amp), act = p.still ? 'talk' : !p.mate && p.e > .92 ? 'phone' : c.satchel ? 'satchel' : ''
      const rx = C.x - p.x, rz = C.z - p.z, near = hypot(rx, rz); let look = 0, nod = 0
      // a glance at whoever comes close; two walking turn to each other now and then
      const a_ = atan2(rx * cos(p.yaw) - rz * sin(p.yaw), rx * sin(p.yaw) + rz * cos(p.yaw))
      if (cam.high < 4 && near < 3.8 && abs(a_) < 2.1 && p.e < .75) { const w = ss(3.8, 2.3, near) * ss(2.1, 1.2, abs(a_)) * (act === 'phone' ? ss(2.2, 1.2, near) : 1); look = max(-1, min(1, a_)) * w; nod = (-max(-.45, min(.45, (C.y - p.y - 1.55 * c.scale) / max(near, .6))) - (act === 'phone' ? .5 : 0)) * w }
      else if (p.mate) look = (cos(p.yaw) * (p.x - p.mate.x) - sin(p.yaw) * (p.z - p.mate.z) > 0 ? -.6 : .6) * ss(.1, .7, sin(now * .37 + p.seed * 17))
      p.look += (look - p.look) * min(1, dt * 5)
      P.x = p.x; P.y = p.y; P.z = p.z; P.yaw = p.yaw; P.scale = c.scale; P.speed = v * amp; P.L = amp > .01 ? cyc * amp / c.scale : 0; P.ph = p.ph % 1; P.t = now; P.seed = p.seed; P.act = act; P.side = p.e < .7 ? 1 : 0; P.look = p.look; P.nod = nod; P.stoop = c.stoop; P.head = c.headSize; P.wide = c.wide
      F.draw(c, P, min(1, (now - p.born) * 1.6)) }
    first = false; F.end()
  }
  grp.S = S; Object.defineProperty(grp, 'live', { get: () => live }); return grp
}
