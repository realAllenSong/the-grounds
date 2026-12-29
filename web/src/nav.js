// Moving through the place by hand: drag to look (it follows the finger and coasts), tap a spot to walk there round walls and through doors,
// wheel or pinch to go forward, and one smooth camera move whenever the view changes.
import * as T from 'three'
import { KNEE } from './body.js'
const { PI, sin, cos, min, max, abs, hypot, exp } = Math
// ray against a big merged mesh: its triangles were laid down room by room, so boxes round runs of 48 of them throw nearly all away
const A_ = new T.Vector3(), B_ = new T.Vector3(), C_ = new T.Vector3(), H_ = new T.Vector3(), M_ = new T.Matrix4(), R_ = new T.Ray(), X_ = new T.Box3()
export function cast(o, r, far) {
  if (o.isInstancedMesh) { const h = new T.Raycaster(r.origin, r.direction, 0, far).intersectObject(o, false)[0]; return h && { t: h.distance, p: h.point, n: h.face.normal.clone().transformDirection(o.matrixWorld) } }
  const g = o.geometry, p = g.attributes.position, ix = g.index?.array, N = (ix ? ix.length : p.count) / 3, V = (k, v) => v.fromBufferAttribute(p, ix ? ix[k] : k); if (!N) return null
  if (!g.runs) { const b = g.runs = new Float32Array(Math.ceil(N / 48) * 6); for (let c = 0; c * 48 < N; c++) { X_.makeEmpty(); for (let k = c * 144, e = min(N, c * 48 + 48) * 3; k < e; k++) X_.expandByPoint(V(k, A_)); b.set([X_.min.x, X_.min.y, X_.min.z, X_.max.x, X_.max.y, X_.max.z], c * 6) } }
  R_.copy(r).applyMatrix4(M_.copy(o.matrixWorld).invert()); const b = g.runs, two = o.material.side === T.DoubleSide; let best = null
  for (let c = 0; c * 6 < b.length; c++) { X_.min.fromArray(b, c * 6); X_.max.fromArray(b, c * 6 + 3); if (!R_.intersectsBox(X_)) continue; for (let t = c * 48, e = min(N, t + 48); t < e; t++) { V(t * 3, A_); V(t * 3 + 1, B_); V(t * 3 + 2, C_); if (!R_.intersectTriangle(A_, B_, C_, !two, H_)) continue; const d = H_.distanceTo(R_.origin); if (d < far && d > .02) { far = d; best = { t: d, p: H_.clone(), n: new T.Vector3().crossVectors(B_.clone().sub(A_), C_.clone().sub(A_)).normalize() } } } }
  if (best) { best.p.applyMatrix4(o.matrixWorld); best.n.transformDirection(o.matrixWorld) } return best
}
// shortest way over open floor. ok(x, z, h) gives the height to stand at, or null. Ends at the reachable point nearest to the goal
export function route(s, g, ok, step, most = 26000) {
  const K = (i, j) => (i + 4096) * 8192 + j + 4096, open = [], seen = new Map(), at = n => [s.x + n.i * step, s.z + n.j * step], far = (i, j) => hypot(s.x + i * step - g.x, s.z + j * step - g.z)
  const put = n => { let k = open.push(n) - 1; while (k) { const p = k - 1 >> 1; if (open[p].f <= n.f) break; open[k] = open[p]; k = p } open[k] = n }, take = () => { const r = open[0], n = open.pop(); if (open.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[c].f >= n.f) break; open[k] = open[c]; k = c } open[k] = n } return r }
  const a = { i: 0, j: 0, h: s.h, c: 0, f: far(0, 0), p: null }; put(a); seen.set(K(0, 0), 0); let best = a, bd = far(0, 0), n
  // Adjacent cells query the same piece of floor up to eight times. Keep
  // samples only for this route, and never reuse one at a different height.
  const samples = new Map()
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  while (open.length && most-- > 0) {
    n = take(); if (n.c > seen.get(K(n.i, n.j)) + 1e-6) continue; const d = far(n.i, n.j); if (d < bd - 1e-6) { bd = d; best = n } if (d < step * .75) break
    let free = 0
    for (const [di, dj] of dirs) {
      const mask = (di > 0 ? 1 : di < 0 ? 2 : 0) | (dj > 0 ? 4 : dj < 0 ? 8 : 0)
      const diagonal = di && dj
      if (diagonal && (free & mask) !== mask) continue
      const i = n.i + di, j = n.j + dj, k = K(i, j)
      const c = n.c + (diagonal ? Math.SQRT2 : 1) * step
      const visited = seen.get(k) <= c + 1e-6
      if (diagonal && visited) continue
      let sample = samples.get(k)
      if (!sample || sample.from !== n.h) {
        sample = { from: n.h, h: ok(s.x + i * step, s.z + j * step, n.h) }
        samples.set(k, sample)
      }
      if (sample.h === null) continue
      free |= mask
      if (visited) continue
      seen.set(k, c)
      put({ i, j, h: sample.h, c, f: c + far(i, j), p: n })
    }
  }
  const L = []; for (n = best; n; n = n.p) L.push({ x: at(n)[0], z: at(n)[1], h: n.h }); L.reverse(); if (L.length < 2) return []
  const clear = (a, b) => { const l = hypot(b.x - a.x, b.z - a.z), m = Math.ceil(l / (step * .5)); let h = a.h; for (let i = 1; i <= m; i++) { h = ok(a.x + (b.x - a.x) * i / m, a.z + (b.z - a.z) * i / m, h); if (h === null) return false } return abs(h - b.h) < .7 }
  const out = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = min(L.length - 1, i + 60); while (j > i + 1 && !clear(L[i], L[j])) j--; out.push(L[j]); i = j } return out
}
export function nav(X) {
  const { cam, scene, cv, G } = X, me = { busy: false }, P = new Map(), ray = new T.Raycaster(), v2 = new T.Vector2(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let yT = 0, pT = 0, vy = 0, vp = 0, path = null, push = 0, down = null, hover = null, last = 0, tw = null, pinch = 0
  const ring = new T.Mesh(new T.RingGeometry(.17, .23, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false })), goal = ring.clone(); goal.material = ring.material.clone(); goal.material.color.set(0xf0a45c); ring.visible = goal.visible = false; ring.renderOrder = goal.renderOrder = 3; scene.add(ring, goal)
  me.sync = () => { yT = X.yaw(); pT = X.pitch(); vy = vp = 0 }; me.stop = () => { path = null; push = 0; goal.visible = false }
  const aim = (x, y) => { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); return ray.ray }
  // what is under the pointer: a floor or wall indoors, the ground or a building outdoors
  me.hit = (x, y) => { const r = aim(x, y), I = X.inside(); if (I?.on) { const L = []; for (const g of I.root.children) if (g.visible) g.traverseVisible(o => o.isMesh && L.push(o)); ray.far = 400; let h = null; for (const o of L) { if (o.material.transparent && o.material.opacity <= .5) continue; const q = cast(o, r, h ? h.t : 400); if (q) h = q } if (!h) return null; const n = h.n; if (n.dot(r.direction) > 0) n.negate(); return { p: h.p, floor: n.y > .6, n } }
    const p = r.origin.clone(); for (let t = 0, s = .3; t < 4000; t += s) { s = X.mode() === 'walk' ? .2 + t * .004 : 1 + t * .0015; p.addScaledVector(r.direction, s); const b = X.solid(p.x, p.z) && X.at(p.x, -p.z, p.y); if (b) return { p, b }; if (p.y < G.at(p.x, p.z) + .03) return { p: p.setY(G.walk(p.x, p.z)), floor: true, t }; if (p.y > 700) return null } return null }
  const okIn = (x, z, h) => {
    const Q = X.inside().P, [u, v] = Q.toUV(x, -z)
    for (const [a, b] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) {
      if (Q.blocked(u + a, v + b, h)) return null
    }
    const k = Q.height(u, v, h)
    if (abs(k - h) > KNEE) return null
    return X.body().room(x, z, k + Q.z, .24) ? k : null
  }
  const trunk = (x, z) => { if (!me.trunks) { me.trunks = new Set(); const t = G.stems; for (let i = 0; i < t.length; i += 4) { const a = t[i] / 10, b = -t[i + 1] / 10; for (const p of [-.45, 0, .45]) for (const q of [-.45, 0, .45]) me.trunks.add(Math.round((a + p) * 2) * 65536 + Math.round((b + q) * 2)) } } return me.trunks.has(Math.round(x * 2) * 65536 + Math.round(z * 2)) }, okOut = (x, z, h) => { const c = cam.position; if (hypot(x - c.x, z - c.z) < (want?.blocks.length ? 14 : 9) || want?.blocks.some(p => hypot(x - p.x, z - p.z) < 14)) { const k = X.body().rise(x, z, h, G.walk(x, z)); return abs(k - h) > .8 || !X.body().room(x, z, k, .36) ? null : k } if (trunk(x, z)) return null; for (const [a, b] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) if (X.solid(x + a, z + b)) return null; return G.walk(x, z) }
  // Refine the route around an obstacle discovered on foot. Keep these
  // neighbourhoods for this walk so a later detour cannot undo an earlier one.
  let want = null
  me.walkTo = (x, z, again) => {
    const I = X.inside(), c = cam.position, d = hypot(x - c.x, z - c.z)
    want = again || { x, z, blocks: [] }
    const s = { x: c.x, z: c.z, h: I.on ? I.ground(c.x, c.z) - I.P.z : X.foot() }
    const step = I.on ? .25 : d < 14 ? .35 : max(.6, d / 120)
    const pass = I.on ? okIn : okOut
    const L = route(s, { x, z }, (x, z, h) => {
      const k = pass(x, z, h)
      if (k !== null || hypot(x - s.x, z - s.z) > step * 1.5) return k
      // A narrow first step still has to fit the actual walking cylinder.
      const height = I.on ? I.footing(x, z, I.P.z + h) : X.body().rise(x, z, h, G.walk(x, z))
      const next = I.on ? height - I.P.z : height
      return abs(next - h) <= KNEE && X.body().clearAt(x, z, height, I.on ? .22 : .34) ? next : null
    }, step)
    if (L.length < 2) {
      me.stop()
      if (d >= .6) X.message('blocked')
      return false
    }
    // Store the distance *after* each waypoint. A wall can shorten a stride,
    // so distance requested by the camera is not distance covered on foot.
    const e = L.at(-1)
    e.rest = 0
    for (let i = L.length - 2; i >= 0; i--) {
      const a = L[i], b = L[i + 1]
      a.rest = b.rest + hypot(a.x - b.x, a.z - b.z)
    }
    const l = L[0].rest
    path = { L, i: 1, l, v: 0, stuck: 0, top: T.MathUtils.clamp(l / 2.6, 2.4, I.on ? 7 : 14), turn: L.length > 2 && l > 5 }
    goal.position.set(e.x, (I.on ? I.P.z + e.h : G.walk(e.x, e.z)) + .03, e.z)
    goal.visible = true
    X.moved()
    if (hypot(e.x - x, e.z - z) > 1.5) X.message('nearby')
    return true
  }
  me.progress = dt => {
    if (!path) return
    const c = cam.position, q = path.L[path.i]
    const distance = hypot(q.x - c.x, q.z - c.z)
    const left = distance + q.rest
    if (distance < .035) {
      if (++path.i === path.L.length) return me.stop()
      path.stuck = 0
    } else {
      path.stuck = path.l - left < dt * path.v * .2 ? path.stuck + dt : 0
    }
    path.l = left
    if (path.stuck < .22) return
    if (left < .4) return me.stop()
    if (want.blocks.length >= 6) { me.stop(); X.message('blocked'); return }
    want.blocks.push({ x: c.x, z: c.z })
    me.walkTo(want.x, want.z, want)
  }
  function tap(x, y) { const I = X.inside(), h = me.hit(x, y); if (X.mode() === 'walk') { if (!h) return; if (h.b && X.tapNear(h.b)) return; if (h.floor || h.b) return me.walkTo(h.p.x, h.p.z); me.walkTo(h.p.x + h.n.x * .5, h.p.z + h.n.z * .5) } else if (I?.on) { if (h) I.drop(h.p.x, h.p.z) } else X.pick(h?.b || null) }
  const scale = () => (cam.fov * PI / 180) / innerHeight * (X.touch ? 1.7 : 1.35)
  cv.addEventListener('pointerdown', e => { if (tw || e.button) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = P.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), d: 0 } : null; if (P.size === 2) { const [a, b] = [...P.values()]; pinch = hypot(a.x - b.x, a.y - b.y) } if (X.mode() === 'walk') { cv.setPointerCapture(e.pointerId); vy = vp = 0; cv.style.cursor = 'grabbing' } })
  cv.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse' && X.mode() === 'walk') hover = [e.clientX, e.clientY]; return } const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; if (down) down.d += hypot(dx, dy); if (X.mode() !== 'walk') return; if (P.size === 2) { const [a, b] = [...P.values()], d = hypot(a.x - b.x, a.y - b.y); push += (d - pinch) * .045; pinch = d; path = null; goal.visible = false; return } const k = scale(); yT += dx * k; pT = T.MathUtils.clamp(pT + dy * k, -1.25, 1.35); const now = performance.now(), dt = max(4, now - (q.t || now - 16)) / 1000; q.t = now; vy += (dx * k / dt - vy) * .5; vp += (dy * k / dt - vp) * .5; vy = T.MathUtils.clamp(vy, -2.6, 2.6); vp = T.MathUtils.clamp(vp, -1.4, 1.4); if (path && down?.d > 12) path.turn = false })
  const up = e => { if (!P.delete(e.pointerId)) return; cv.style.cursor = ''; const now = performance.now(), d = down; down = null; if (d && e.type === 'pointerup' && d.d < (X.touch ? 12 : 6) && now - d.t < 450) { vy = vp = 0; tap(e.clientX, e.clientY) } else if (now - (e.timeStamp || now) > 90 || still) vy = vp = 0 }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => hover = null)
  cv.addEventListener('wheel', e => { if (X.mode() !== 'walk') return; e.preventDefault(); path = null; goal.visible = false; push = T.MathUtils.clamp(push - e.deltaY * (e.ctrlKey ? .05 : e.deltaMode ? .22 : .0075), -7, 7) }, { passive: false })
  // turning, every frame on foot; returns the extra walking speed asked for by path, wheel or pinch
  me.look = (dt, turn) => { if (turn) { yT += turn * dt * 1.9; vy = 0 } if (!P.size) { yT += vy * dt; pT = T.MathUtils.clamp(pT + vp * dt, -1.25, 1.35); const f = exp(-dt * 5.2); vy *= f; vp *= f } const k = 1 - exp(-dt * 26); X.set(X.yaw() + (yT - X.yaw()) * k, X.pitch() + (pT - X.pitch()) * k) }
  me.step = (dt, keys) => {
    if (keys) me.stop(); const now = performance.now(), c = cam.position; if (hover && now - last > 60) { last = now; const h = P.size ? null : me.hit(...hover); ring.visible = !!(h?.floor && c.distanceTo(h.p) < 70); if (ring.visible) { ring.position.copy(h.p); ring.position.y += .03; ring.scale.setScalar(max(1, c.distanceTo(h.p) / 7)) } cv.style.cursor = P.size ? 'grabbing' : h ? 'pointer' : ''; hover = null } if (P.size && down?.d > 8 || X.mode() !== 'walk') ring.visible = false
    if (goal.visible) { goal.scale.setScalar(max(1, c.distanceTo(goal.position) / 9) * (1 + .12 * sin(now / 140))) }
    if (path) {
      const q = path.L[path.i], dx = q.x - c.x, dz = q.z - c.z, d = hypot(dx, dz)
      path.v += (min(path.top, .5 + path.l * 2.4) - path.v) * min(1, dt * 7)
      const k = d ? min(1, path.v * dt / d) : 0
      c.x += dx * k
      c.z += dz * k
      if (path.turn && !P.size && d > .05) {
        const a = Math.atan2(-dx, -dz) - yT, turn = Math.atan2(sin(a), cos(a))
        if (abs(turn) > .35) yT += turn * min(1, dt * 1.9)
      }
      return null
    }
    if (abs(push) < .02) { push = 0; return 0 } const v = push * 5; push *= exp(-dt * 5); return v }
  // one move of the camera from where it is to somewhere else
  const q0 = new T.Quaternion(), q1 = new T.Quaternion(); me.glide = (to, look, fov, done, sec = 1) => { me.stop(); ring.visible = false; if (still || X.shot) { cam.position.copy(to); if (fov) cam.fov = fov; cam.updateProjectionMatrix(); done?.(); return } if (look.isQuaternion) q1.copy(look); else q1.setFromRotationMatrix(new T.Matrix4().lookAt(to, look, abs(to.x - look.x) + abs(to.z - look.z) < .2 ? new T.Vector3(look.x - to.x, 0, look.z - to.z).normalize() : cam.up)); tw = { a: cam.position.clone(), b: to.clone(), qa: cam.quaternion.clone(), qb: q1.clone(), fa: cam.fov, fb: fov || cam.fov, t: 0, sec, done } }
  me.tween = dt => { if (!tw) return false; tw.t = min(1, tw.t + dt / tw.sec); const e = tw.t < .5 ? 4 * tw.t ** 3 : 1 - (2 - 2 * tw.t) ** 3 / 2; cam.position.lerpVectors(tw.a, tw.b, e); cam.quaternion.slerpQuaternions(tw.qa, tw.qb, e); cam.fov = tw.fa + (tw.fb - tw.fa) * e; if (tw.t >= 1) { const d = tw.done; tw = null; P.clear(); d?.() } return true }
  me.finish = () => { if (tw) me.tween(tw.sec) }
  me.cancel = () => { tw = null; me.stop(); P.clear(); down = hover = null; ring.visible = false; cv.style.cursor = ''; me.sync() }
  Object.defineProperty(me, 'path', { get: () => path }); return me
}
