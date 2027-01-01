// Going into a building and out again: which building, which floor, on foot or looking down with the ceilings off.
import * as T from 'three'
import { Plan, Own, buildFloor, hooks, DAYC, CEIL, TASK, SUN, SUNC, AX } from './inside.js'
import './furnish.js'
const WHITE = new T.Color(1, .985, .955)
import { ROOMS } from './rooms.js'
const WORDS = { en: { views: ['Walk', 'Model', 'Plan'], go: n => 'Go inside ' + (n || 'this building'), out: 'Leave', here: 'This building' }, zh: { views: ['走动', '剖面', '平面'], go: n => '走进 ' + (n || '这栋楼'), out: '出去', here: '这栋楼' } }
const ZH = { 'Convergence Room': '汇聚厅', 'Gallery lounge': '长廊休息区', Ninfeo: '水晶静室', 'Movement studio': '练习室', Auditorium: '礼堂', Lobby: '门厅', 'Memorial Hall': '纪念大厅', 'Reading Room': '阅览室', 'Study Court': '中庭自习区', 'First-floor study hall': '一楼自习大厅', 'Entrance and service desk': '入口服务台', 'Harrison Institute stair hall': '楼梯大厅', 'Main lounge': '主厅', Ballroom: '宴会厅', 'Competition Pool': '泳池', 'Courts and running track': '球场和环形跑道', 'The arena': '球馆', 'Mural Hall': '壁画厅', 'Brown Science and Engineering Library': '科学与工程图书馆', Nave: '中殿', Atrium: '中庭', 'Great Hall': '大厅', 'Study atrium': '自习中庭', 'Design studio': '设计教室', 'The 26-inch refractor': '26 英寸折射望远镜', 'Main lobby': '大堂', 'Lobby lounge': '大堂', 'Dining room': '餐厅', 'Law library lounge': '法学图书馆', 'Lecture hall': '阶梯教室', 'Runk Dining Hall': 'Runk 食堂', 'Observatory Hill Dining Hall': 'O-Hill 食堂', Studio: '画室' }
const HALLS = { Auditorium: '礼堂', 'Lecture hall': '阶梯教室', Classroom: '教室' }
export function visits(X) {
  const { scene, cam, orbit, G, $ } = X, me = { on: false }, W = () => WORDS[X.lang()], root = new T.Group(); root.visible = false; scene.add(root)
  const all = X.all.map(b => ({ ...b, ...(ROOMS[b.name] || {}) })); for (const [n, r] of Object.entries(ROOMS)) if (r.ring && !all.some(b => b.name === n)) all.push({ name: n, holes: [], ...r, a: r.a || 500 })
  for (const b of all) if (typeof b.z === 'function') b.z = b.z(G)
  const inR = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
  const roomName = s => X.lang() !== 'zh' ? s : ZH[s] || s.replace(/^(Auditorium|Lecture hall|Classroom)(?= )/, k => HALLS[k])
  let P, b, n = 0, back, near = null, tick = 0; const cache = new Map()
  const dist = (b, x, y) => { let d = 1e9; const r = b.ring; for (let i = 0; i < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)), px = ax + (bx - ax) * t, py = ay + (by - ay) * t, q = Math.hypot(px - x, py - y); if (q < d) { d = q; dist.p = [px, py] } } return d }
  const byName = q => q.b || all.filter(o => o.name === q.n || o.name?.replace('Pavillion', 'Pavilion') === q.n).sort((p, r) => Math.hypot(p.x - q.x, p.y - q.y) - Math.hypot(r.x - q.x, r.y - q.y))[0]
  // everything already outside steps aside within the building's outline (one cell wider, to take the walls and trim with it)
  function cut(on) {
    if (on && !P.mask) { const { nx, ny, in: I } = P, a = new Uint8Array(nx * ny), R = b.wide ?? 2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let h = 0; for (let y = -R; y <= R && !h; y++) for (let x = -R; x <= R && !h; x++) if (I[(j + y) * nx + i + x] && i + x >= 0 && i + x < nx) h = 1; a[j * nx + i] = h ? 255 : 0 } P.mask = new T.DataTexture(a, nx, ny, T.RedFormat); P.mask.unpackAlignment = 1; P.mask.needsUpdate = true }
    const M = X.U; if (on) { M.maskT.value = P.mask; M.maskB.value.set(P.u0, P.v0, P.nx * .5, P.ny * .5) } M.maskA.value.set(P.O.c, P.O.s, on ? 1 : 0)
    scene.traverse(o => { if (o.userData.hall === b.name && b.name || o.userData.sid === b.id && b.id !== undefined) o.visible = !on; if (o.userData.on && o.userData.make) o.userData.away = on ? b.id : -1 }); b.hide?.(scene, on, P, T)
  }
  const free = (u, v, f) => { for (const hall of [true, false]) for (let r = 0; r < 40; r += .5) for (let a = 0; a < 12; a++) { const x = u + r * Math.cos(a * .5236), y = v + r * Math.sin(a * .5236), z = P.lv(f); if ((hall ? P.id[P.cell(x, y)] === 0 && P.id[P.cell(x + 1, y)] === 0 && P.id[P.cell(x - 1, y)] === 0 && P.id[P.cell(x, y + 1)] === 0 : P.id[P.cell(x, y)] >= 0) && P.id[P.cell(x, y)] !== 1 && ![[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]].some(([p, q]) => P.blocked(x + p, y + q, z))) return [x, y] } return [u, v] }
  // how far one can walk a straight line from here with room on both sides
  const bare = (u, v, z) => { const [x, y] = P.toXY(u, v); return !P.blocked(u, v, z) && X.body().room(x, -y, P.z + z, .24) }
  const ahead = (u, v, a, z, far = 16) => { const c = Math.cos(a), q = Math.sin(a); let d = .3; for (; d < far; d += .35) { const x = u + c * d, y = v + q * d, h = P.height(x, y, z); if (Math.abs(h - z) > .42 || !bare(x, y, h)) break; z = h } return d }
  // turn to the longest way open from here
  const fresh = () => { root.updateMatrixWorld(true); X.body().forget() }
  function face(u, v) { let bst = -1, y = 0; const z = P.lv(n); for (let i = 0; i < 32; i++) { const a = i / 16 * Math.PI, d = ahead(u, v, a, z); if (d > bst) { bst = d; y = a } } face.d = bst; return y }
  // and if that is not far, a step or two along the corridor may do better
  const settle = (u, v) => { fresh(); const z = P.lv(n), id = P.id[P.cell(u, v)]; let y = face(u, v), m = face.d, o = [u, v, y]; if (m < 9) for (const w of [1, 2, 3, 4.5]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = u + Math.cos(a) * w, t = v + Math.sin(a) * w; if (P.id[P.cell(x, t)] !== id || ahead(u, v, a, z, w) < w - .3 || !bare(x, t, z)) continue; y = face(x, t); if (face.d - w * .3 > m) { m = face.d - w * .3; o = [x, t, y] } } return o }
  const aim = y => { const a = y + P.a; X.look(Math.atan2(-Math.cos(a), Math.sin(a)), 0) }
  const near2 = f => P.halls?.some(h => f >= h.f && f < h.f + h.span && n >= h.f - 1 && n <= h.f + h.span)
  function show() {
    const walking = X.mode() === 'walk'
    X.U.topY.value = walking || b.build ? 1e9 : P.z + P.lv(n) + P.H - .04
    const shown = f => !!P.floors[f] && (walking ? b.build || Math.abs(f - n) < 2 || near2(f) : f <= n)
    for (let f = 0; f < P.F; f++) {
      const g = P.floors[f]?.group
      if (!g) continue
      g.visible = shown(f)
      // Close both ends of the stairwell only at the edge of the drawn floors.
      const { lid, bottom, top } = g.userData
      if (lid) lid.visible = walking && !shown(f + 1)
      if (bottom) bottom.visible = walking && !shown(f - 1)
      top.visible = walking || f < n && !P.halls?.some(h => h.f === f && f + h.span > n)
    }
    for (const q of $('#floors div').children) {
      const current = +q.dataset.f === n
      q.classList.toggle('on', current)
      q.setAttribute('aria-pressed', current)
    }
  }
  function floor(f, keep) {
    if (!keep) { X.nav.finish(); X.stopMotion() }
    setTimeout(() => me.on && map()); n = Math.max(0, Math.min(P.F - 1, f)); if (!P.floors[n]) root.add(buildFloor(P, n).group); show(); clearTimeout(me.t); me.t = setTimeout(() => { const open = b.build ? null : P.over(...P.toUV(cam.position.x, -cam.position.z)); for (const q of b.build ? P.levels.keys() : [...Array.from({ length: open?.span > 1 ? open.span : 0 }, (_, i) => open.f + i), n - 1, n + 1, ...Array.from({ length: P.F }, (_, i) => i).filter(near2)]) if (me.on && q >= 0 && q < P.F && !P.floors[q]) { root.add(buildFloor(P, q, show).group); show() } }, 250)
    if (keep) return; if (X.mode() === 'walk') { const [u, v] = P.toUV(cam.position.x, -cam.position.z), [a, c, w] = settle(...free(u, v, n)), [x, y] = P.toXY(a, c); cam.position.set(x, P.z + P.lv(n) + 1.65, -y); aim(w) } else { const d = P.z + P.lv(n) - orbit.target.y; orbit.target.y += d; orbit.cursor.y += d; cam.position.y += d } }
  // stand at the back of a named room, looking at its front
  const hall = h => { if (h.view) { const [x, y, tx, ty] = h.view, k = h.scale; h = { ...h, spot: [x * k, y * k, tx * k, ty * k] } } const back = [0, .1, -.1, .2, -.2, .3, -.3], _ = (floor(h.f, true), fresh()), at = (x, y) => { const c = Math.cos(h.a), q = Math.sin(h.a); return [h.u + x * c - y * q, h.v + x * q + y * c] }, z0 = h.f * P.H, end = h.spot ? at(h.spot[2], h.spot[3]) : at(0, h.d / 2 - 1), way = []; const deep = h.spot ? h.spot[1] + 3 : -h.d * .15; for (let y = h.spot ? h.spot[1] : -h.d / 2 + 1.2; y < deep; y += .4) for (const x of h.spot ? [0, .02, -.02, .05, -.05, .1, -.1] : back) { const [u, v] = at(x * h.w + (h.spot ? h.spot[0] : 0), y), z = P.height(u, v, z0); if (P.id[P.cell(u, v)] !== h.id || [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].some(([p, q]) => P.blocked(u + p, v + q, z)) || !bare(u, v, z)) continue; const dir = Math.atan2(end[1] - v, end[0] - u); let m = 0, w = dir; for (const t of [0, .12, -.12, .25, -.25, .4, -.4]) { const d = ahead(u, v, dir + t, z, 8) - Math.abs(t) * 3; if (d > m + .2) { m = d; w = dir + t } } way.push([m - way.length * .02, u, v, z, w]); if (m > 6 || way.length > 90) break }
    // behind a row of seats there is no way on: look for the aisle, near the back, that leads down to the front
    if (!way.some(q => q[0] > 3)) for (let y = -h.d / 2 + .7; y < h.d * .1; y += .5) for (let x = -h.w / 2 + .5; x < h.w / 2 - .4; x += .4) { const [u, v] = at(x, y), z = P.height(u, v, z0); if (P.id[P.cell(u, v)] !== h.id || !bare(u, v, z)) continue; const dir = Math.atan2(end[1] - v, end[0] - u), str = dir + Math.atan2(Math.sin(h.a + Math.PI / 2 - dir), Math.cos(h.a + Math.PI / 2 - dir)); for (const w of [dir, dir + .12, dir - .12, dir + .25, dir - .25, str]) way.push([ahead(u, v, w, z, 9) - Math.abs(Math.atan2(Math.sin(w - dir), Math.cos(w - dir))) * 2 - (y + h.d / 2) * .25 - Math.abs(x) * .06, u, v, z, w]) }
    if (!way.length) return
    X.stopMotion()
    me.view = 'walk'
    free3()
    const [, u, v, z, dir] = way.reduce((a, b) => b[0] > a[0] + .5 ? b : a); if (X.mode() !== 'walk') { X.set('walk'); orbit.enabled = false; cam.fov = X.fov(); cam.updateProjectionMatrix() } const [a, b2] = P.toXY(u, v); cam.position.set(a, P.z + z + 1.65, -b2); aim(dir); show(); X.text(); return true }
  const title = t => (X.lang() === 'zh' && t.zh) || t.name?.replace('Pavillion', 'Pavilion') || W().here
  me.ready = (t, room) => cache.get(t)?.floors.some(Boolean) && !room ? null : hooks.door?.(t, room); me.title = title
  me.hall = k => P.halls?.[k] && hall(P.halls[k])
  me.enter = (t, f = 0, at, room) => {
    if (me.on) me.leave(true, true)
    X.stopMotion(true)
    b = t
    if (!cache.has(b)) { if (cache.size > 2) { const k = cache.keys().next().value; drop(cache.get(k)); cache.delete(k) } cache.set(b, b.build ? new Own(b) : new Plan(b)) } P = cache.get(b); back = { p: cam.position.clone(), t: orbit.target.clone(), m: X.mode(), y: X.yaw() }; me.on = true; me.P = P; AX.value.set(P.O.c, P.O.s); root.clear(); for (const q of P.floors) if (q) root.add(q.group); root.visible = true; cut(true); document.body.classList.add('in'); $('#enter').hidden = true; $('#floors').hidden = false; me.view = 'walk'; free3()
    const B = $('#floors div'); B.replaceChildren(...Array.from({ length: P.F }, (_, i) => { const q = document.createElement('button'); q.textContent = b.level ? b.level[i] : i + 1; q.dataset.f = i; q.onclick = () => X.soft(() => floor(i), () => hooks.storey?.(P, i)); return q })); $('#rooms').replaceChildren(...(P.halls || []).map(h => { const q = document.createElement('button'); q.textContent = roomName(h.name); q.onclick = () => X.soft(() => hall(h), () => hooks.storey?.(P, h.f)); return q })); X.set('walk'); orbit.enabled = false; cam.rotation.order = 'YXZ'; cam.fov = X.fov(); cam.updateProjectionMatrix(); floor(b.start ?? f, true); me.words()
    let u, v, y; if (at || b.spawn) [u, v, y] = at || b.spawn; else { const s = back.m === 'walk' ? P.toUV(back.p.x, -back.p.z) : (() => { let m, k = 1e9; for (let i = 0; i < P.ring.length; i++) { const q = P.ring[i], w = P.ring[(i + 1) % P.ring.length], x = (q[0] + w[0]) / 2, z = (q[1] + w[1]) / 2, [wx, wy] = P.toXY(x, z), h = Math.abs(G.at(wx, -wy) - P.z) - Math.min(20, Math.hypot(w[0] - q[0], w[1] - q[1])) * .1; if (h < k) { k = h; m = [x, z] } } return m })(); let k = 0, m = 1e9; for (let i = 0; i < P.id.length; i++) if (P.id[i] === 0) { const [x, z] = P.mid(i % P.nx, (i / P.nx) | 0), q = Math.hypot(x - s[0], z - s[1]); if (q < m) { m = q; k = i } } [u, v] = P.mid(k % P.nx, (k / P.nx) | 0) } if (!at) { [u, v] = free(u, v, n); if (y === undefined) [u, v, y] = settle(u, v) }
    y ??= face(u, v); const [x, w] = P.toXY(u, v); cam.position.set(x, P.z + P.lv(n) + 1.65, -w); aim(y); orbit.target.set(x, P.z + P.lv(n), -w); show(); if (!at && f === 0 && P.halls?.length) {
      const requested = room && P.halls.find(h => h.room === room)
      const entry = P.halls.find(h => h.f === b.start)
      const lobby = back.m === 'walk' && P.halls.find(h => /lobby|entrance/i.test(h.name))
      hall(requested || entry || lobby || P.halls[0])
    }
    X.hint('in')
    views()
  }
  const drop = P => { P.mask?.dispose(); for (const f of P.floors) f?.group.traverse(o => o.geometry?.dispose()) }
  me.leave = (quiet, stay) => { if (!me.on) return; me.on = false; root.visible = false; clearTimeout(me.t); cut(false); X.stopMotion(); near = null; tick = 0; free3(); document.body.classList.remove('in'); $('#floors').hidden = true; if (stay) return; const p = back; cam.position.copy(p.p); orbit.target.copy(p.t); X.set('orbit'); orbit.enabled = true; cam.fov = 48; cam.updateProjectionMatrix(); if (!quiet && p.m === 'walk') { X.setMode('walk'); X.look(p.y + Math.PI, 0) } X.text(); me.refresh() }
  // three ways to look at a floor: on foot, as a cut model to turn round, as a plan from straight above
  const free3 = () => Object.assign(orbit, { minDistance: 4, maxDistance: 2600, minPolarAngle: 0, maxPolarAngle: 1.53, enableRotate: true, screenSpacePanning: false, maxTargetRadius: Infinity, mouseButtons: { LEFT: 0, MIDDLE: 1, RIGHT: 2 }, touches: { ONE: 0, TWO: 2 } })
  const views = () => { [...$('#views').children].forEach((q, i) => { q.textContent = W().views[i]; const on = me.view === ['walk', 'orbit', 'plan'][i]; q.classList.toggle('on', on); q.setAttribute('aria-pressed', on) }); map() }
  me.drop = (x, z) => { if (!me.on) return; const [u, v] = free(...P.toUV(x, -z), n), [a, c] = P.toXY(u, v), h = P.z + P.lv(n), d = orbit.target.clone().sub(cam.position).setY(0), y = me.view === 'plan' || d.length() < .5 ? null : Math.atan2(-d.x, -d.z), w = y ?? (() => { const f = face(u, v) + P.a; return Math.atan2(-Math.cos(f), Math.sin(f)) })(); orbit.enabled = false; X.nav.glide(new T.Vector3(a, h + 1.65, -c), new T.Quaternion().setFromEuler(new T.Euler(0, w, 0, 'YXZ')), X.fov(), () => { X.set('walk'); me.view = 'walk'; free3(); cam.rotation.order = 'YXZ'; X.look(w, 0); show(); views(); X.text() }, .95) }
  me.mode = m => { if (!me.on) return false; if (m === 'walk') { if (X.mode() === 'walk') return true; me.drop(orbit.target.x, orbit.target.z); return true }
    const [x, y] = P.toXY((P.O.u0 + P.O.u1) / 2, (P.O.v0 + P.O.v1) / 2), h = P.z + P.lv(n), lu = P.O.u1 - P.O.u0, lv = P.O.v1 - P.O.v0, R = Math.hypot(lu, lv), t = new T.Vector3(x, h, -y), k = Math.tan(24 * Math.PI / 180), as = Math.min(1, cam.aspect); let to
    X.stopMotion(); free3(); orbit.enabled = false; if (m === 'plan') { const D = Math.max(Math.max(lu, lv) / Math.max(cam.aspect, 1), Math.min(lu, lv)) * (cam.aspect < 1 ? 1 / Math.max(.62, cam.aspect) : 1) * .62 / k + 6, a = P.a + (lu >= lv ? 0 : Math.PI / 2) + (cam.aspect < 1 ? Math.PI / 2 : 0); to = new T.Vector3(x + Math.sin(a) * .02, h + D, -y + Math.cos(a) * .02) } else { const D = R * .5 / k / as * .92 + 5, f = cam.position.clone().sub(t).setY(0); if (f.length() < 1 || X.mode() === 'walk') f.set(Math.sin(X.yaw()), 0, Math.cos(X.yaw())); f.normalize(); to = t.clone().addScaledVector(f, D * .68).add(new T.Vector3(0, D * .73, 0)) }
    X.set('orbit'); me.view = m; show(); views(); X.nav.glide(to, t, 48, () => { orbit.target.copy(t); orbit.cursor.copy(t); Object.assign(orbit, { minDistance: 5, maxDistance: R * 4 / as + 30, maxTargetRadius: R * .6 }); if (m === 'plan') Object.assign(orbit, { maxPolarAngle: .0004, enableRotate: false, screenSpacePanning: true, mouseButtons: { LEFT: 2, MIDDLE: 1, RIGHT: 2 }, touches: { ONE: 1, TWO: 2 } }); else orbit.maxPolarAngle = 1.35; orbit.enabled = true; orbit.update() }, 1.1); X.text(); return true }
  // the little plan in the corner, and where you are on it
  let mini = null; const mc = $('#map'); function map() { const key = P && n; if (!me.on) return; mini = P.minis ||= []; if (!mini[key]) { const w = P.sw, h = P.sh, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = P.u0 + (i + .5) * .25, v = P.v0 + (j + .5) * .25, k = ((h - 1 - j) * w + i) * 4, q = P.in[(j >> 1) * P.nx + (i >> 1)]; if (!q) continue; const b = P.blocked(u, v, P.lv(n)); I.data[k] = b ? 120 : 246; I.data[k + 1] = b ? 106 : 236; I.data[k + 2] = b ? 90 : 218; I.data[k + 3] = b ? 255 : 210 } g.putImageData(I, 0, 0); mini[key] = c } draw() }
  function draw() { const c = mini?.[n]; if (!c || !P) return; const W = mc.clientWidth || 160, H = Math.round(Math.max(44, Math.min(W * .95, W * c.height / c.width))), d = Math.min(2, devicePixelRatio), g = mc.getContext('2d'); if (mc.width !== W * d || mc.height !== H * d) { mc.width = W * d; mc.height = H * d; mc.style.height = H + 'px' } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const k = Math.min(W / c.width, H / c.height), ox = (W - c.width * k) / 2, oy = (H - c.height * k) / 2; mc.k = { k, ox, oy, h: c.height }; g.drawImage(c, ox, oy, c.width * k, c.height * k); if (X.mode() !== 'walk') return; const [u, v] = P.toUV(cam.position.x, -cam.position.z), x = ox + (u - P.u0) * 4 * k, y = oy + (c.height - (v - P.v0) * 4) * k, a = X.yaw() - P.a; g.save(); g.translate(x, y); g.rotate(-a); const G2 = g.createRadialGradient(0, 0, 0, 0, 0, 26); G2.addColorStop(0, '#e9a15bcc'); G2.addColorStop(1, '#e9a15b00'); g.fillStyle = G2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 26, -Math.PI / 2 - .55, -Math.PI / 2 + .55); g.fill(); g.restore(); g.fillStyle = '#e07b2a'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 4.4, 0, 7); g.fill(); g.stroke() }
  mc.onclick = e => { if (!me.on || !mc.k) return; const r = mc.getBoundingClientRect(), { k, ox, oy, h } = mc.k, u = P.u0 + (e.clientX - r.x - ox) / k / 4, v = P.v0 + (h - (e.clientY - r.y - oy) / k) / 4, [x, y] = P.toXY(...free(u, v, n)); if (X.mode() !== 'walk') me.drop(x, -y); else if (!(Math.hypot(x - cam.position.x, y + cam.position.z) < 45 && X.nav.walkTo(x, -y))) X.soft(() => { X.stopMotion(); cam.position.x = x; cam.position.z = -y }) }
  $('#views').replaceChildren(...['walk', 'orbit', 'plan'].map(m => { const q = document.createElement('button'); q.onclick = () => me.view !== m && me.mode(m); return q }))
  // indoors the floor plan has a say too: each quarter-metre square that is wall, void or furniture pushes back
  me.cells = (x, z, foot, r, push) => { const [u, v] = P.toUV(x, -z), S = .25, i0 = Math.floor((u - r - P.u0) / S), i1 = Math.floor((u + r - P.u0) / S), j0 = Math.floor((v - r - P.v0) / S), j1 = Math.floor((v + r - P.v0) / S), h = foot - P.z, { c, s } = P.O; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = P.u0 + i * S, b = P.v0 + j * S; if (!P.blocked(a + S / 2, b + S / 2, h)) continue; let du = u - Math.max(a, Math.min(a + S, u)), dv = v - Math.max(b, Math.min(b + S, v)), d = Math.hypot(du, dv), k = r - d; if (k <= 0) continue; if (!d) { const L = [[u - a, -1, 0], [a + S - u, 1, 0], [v - b, 0, -1], [b + S - v, 0, 1]].sort((p, q) => p[0] - q[0])[0]; k = r + L[0]; du = L[1]; dv = L[2]; d = 1 } du /= d; dv /= d; push(k, du * c - dv * s, -(du * s + dv * c)) } }
  me.footing = (x, z, foot) => P.z + P.height(...P.toUV(x, -z), foot - P.z)
  me.solid = (x, z) => P.blocked(...P.toUV(x, -z), cam.position.y - 1.65 - P.z); me.ground = (x, z) => P.z + P.height(...P.toUV(x, -z), cam.position.y - 1.65 - P.z)
  me.words = () => { if (me.on) { views(); [...$('#rooms').children].forEach((q, i) => { const h = P.halls[i]; q.textContent = roomName(h.name) }) } $('#leave').textContent = W().out; if (me.on) $('#floors strong').textContent = (X.lang() === 'zh' && b.zh) || b.name?.replace('Pavillion', 'Pavilion') || W().here; if (near) {
    const room = X.mode() === 'orbit' && X.picked()?.room
    $('#enter').textContent = W().go((near.name?.replace('Pavillion', 'Pavilion') || W().here) + (room ? ' ' + room : ''))
  } }
  me.tick = () => { const day = 1 - X.U.night.value, h = X.kl(); DAYC.value.copy(h.color).lerp(WHITE, .5 * day).multiplyScalar(.05 + 1.05 * day); if (me.on) { const home = /dorm|flat/.test(P.use); CEIL.value.setRGB(1, P.use === 'own' ? .92 - .06 * (1 - day) : .92, P.use === 'own' ? .80 - .14 * (1 - day) : .8).multiplyScalar(P.use === 'own' ? 1 : home ? .5 - .28 * (1 - day) : .75 + .2 * (1 - day)); TASK.value.setRGB(1, .8, .58).multiplyScalar(.2 + (home ? 1.1 : .8) * (1 - day)); { const d = X.sunDir(); SUN.value.set(d.x, d.y, d.z, 1.25 * day * day * Math.min(1, Math.max(0, (d.y - .04) * 6))); SUNC.value.setRGB(1, .62 + .3 * Math.min(1, d.y * 2), .3 + .45 * Math.min(1, d.y * 2)) } if (X.mode() === 'walk') { const f = P.nf(cam.position.y - 1.65 - P.z); if (f !== n) { floor(f, true); map() } if (!(tick++ % 3)) draw() } return } if (tick++ % 12) return
    me.refresh()
  }
  me.refresh = (force = false) => {
    if (me.on) return
    let t = null; if (X.mode() === 'walk') { let m = 3.2; for (const o of all) { if (Math.abs(o.x - cam.position.x) + Math.abs(o.y + cam.position.z) > 220) continue; const d = dist(o, cam.position.x, -cam.position.z); if (d < m) { m = d; t = o } } } else if (X.picked()) t = byName(X.picked()); if (force || t !== near) { near = t; $('#enter').hidden = !t; me.words() } }
  $('#enter').onclick = () => {
    const target = near, room = X.mode() === 'orbit' && X.picked()?.room
    if (target) X.soft(() => { if (!me.on && near === target) me.enter(target, 0, undefined, room) }, () => me.ready(target, room), title(target))
  }
  $('#leave').onclick = () => X.soft(() => me.leave()); me.root = root; Object.defineProperty(me, 'near', { get: () => near }); me.at = (x, y, h) => { for (const o of all) if (Math.abs(o.x - x) + Math.abs(o.y - y) < 260 && h < o.z + Math.max(3, (o.floors || 2) * (o.H || 4)) + 2.5 && inR(o.ring, x, y)) return o; return null }; me.all = all; me.find = s => all.find(o => o.name?.includes(s)); me.floor = floor; Object.defineProperty(me, 'n', { get: () => n }); return me
}
