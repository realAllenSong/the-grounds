// Floors are furnished beside the page (room-builder.js), so the picture never waits for a chair: the building one comes near to before its door is opened, and the storeys above and below once inside.
import { Group } from 'three'
import { hooks, unpack, lift, strip, fill, SOFT, LIN, rooms as light } from './inside.js'
import { ROOMS } from './rooms.js'
export { SOFT, LIN }
let W = null, id = 0, tick = 0; const jobs = new Map(), store = new Map()          // store: for a building, its floors made and not yet used
const key = new Map(), number = b => key.get(b) ?? (key.set(b, key.size), key.size - 1)
function plain(b) { const own = ROOMS[b.name] || {}, o = { z: b.z }; for (const k in b) if (k !== 'z' && typeof b[k] !== 'function' && (!(k in own) || k === 'ring')) o[k] = b[k]; return o }
function crew() {
  if (W !== null) return W; try { W = new Worker(new URL('./room-builder.js', import.meta.url), { type: 'module' }) } catch { return W = false }
  W.onerror = e => { console.warn('ROOM builder', e.message || ''); W = false; for (const j of jobs.values()) j.fail?.(); jobs.clear() }
  W.onmessage = ({ data: m }) => { const j = jobs.get(m.id); if (!j) return; if (m.end) { jobs.delete(m.id); return j.end?.(m) } if (m.error) { console.warn('ROOM builder', m.error); jobs.delete(m.id); return j.fail?.() } j.got(m.n, m.F) }
  W.postMessage({ base: document.baseURI, lin: LIN.value, soft: SOFT.on }); return W
}
function ask(b, what, j) { const w = crew(); if (!w) return false; jobs.set(++id, j); try { w.postMessage({ id, key: number(b), b: plain(b), ...what }) } catch (e) { console.warn('ROOM builder', e.message); jobs.delete(id); return false } return true }
const open = F => ({ ...F, raw: F.group.raw, group: F.group.flat ? lift(F.group) : unpack(F.group), thin: F.group.thin }), parts = F => F.group.userData.squares?.filter(s => s.far) || F.group.userData.whole.map(far => ({ far, whole: true }))
// A floor that is ready is handed to the graphics card a few megabytes a frame, drawn with nothing in it, before anyone sees it: otherwise all of it would go in the one frame the door opens
const oven = new Group(); oven.userData.room = true; const heat = [], shed = F => { F.cold = null; F.group.removeFromParent(); F.group.traverse(o => o.geometry?.dispose()) }
function bake(F, ready) { const o = open(F); o.cold = parts(o); for (const c of o.group.children) c.visible = false; for (const s of o.cold) s.far.visible = false; o.ready = ready; heat.push(o); return o }
function serve(F) { const i = heat.indexOf(F); if (i >= 0) heat.splice(i, 1); F.cold = null; F.group.removeFromParent(); for (const s of parts(F)) { s.far.visible = true; s.far.frustumCulled = !s.whole; s.far.geometry.setDrawRange(0, Infinity) } const u = F.group.userData; for (const c of F.group.children) c.visible = c !== u.bottom && c !== u.lid && !u.squares?.some(s => s.near === c); return F }
function warmth(scene) {
  if (!heat.length) { if (oven.parent) oven.removeFromParent(); return } if (oven.parent !== scene) scene.add(oven); const F = heat[0]; if (F.group.parent !== oven) { oven.clear(); oven.add(F.group); F.at = 0 } for (const s of F.cold.slice(F.from || 0, F.at)) s.far.visible = false; F.from = F.at
  if (F.at >= F.cold.length) { serve(F); F.ready?.(F); return } let room = 4e6; while (F.at < F.cold.length && room > 0) { const s = F.cold[F.at++], g = s.far.geometry; room -= g.attributes.position.count * 36 + g.index.count * 2; g.setDrawRange(0, 0); s.far.frustumCulled = false; s.far.visible = true; for (let p = s.far.parent; p && p !== F.group; p = p.parent) p.visible = true }
}
// what buildFloor asks first. Something already made is used; a floor that can wait is sent for, and an empty group stands in for it
hooks.crew = (P, n, late) => {
  const s = store.get(P.b), F = s?.get(n); if (F) { s.delete(n); return P.floors[n] = serve(F) } if (!late) return null
  const w = P.awaited ||= []; if (w[n]) return w[n]; const stand = { group: new Group() }, fail = () => { w[n] = null; stand.group.removeFromParent() }, done = F => { w[n] = null; const at = stand.group.parent; stand.group.removeFromParent(); if (P.floors[n]) return shed(F); P.floors[n] = F; if (at) { at.add(F.group); late() } }
  if (s?.due?.has(n)) { s.want.set(n, { done, fail }); return w[n] = stand }
  return ask(P.b, { n }, { got: (_, F) => bake(F, done), fail }) ? w[n] = stand : null
}
const empty = () => { for (const s of store.values()) for (const F of s.values()) { const i = heat.indexOf(F); if (i >= 0) heat.splice(i, 1); shed(F) } store.clear() }
// the building one stands in front of. A phone saves its strength for the door one has stood at for a second
let stood = null, since = 0
function ahead(inside, cam) {
  let b = inside.near; if (!SOFT.on) { if (b !== stood) { stood = b; since = performance.now() } if (!b || performance.now() - since < 900) return } else if (!b) { let m = 9; for (const o of inside.all) { if (Math.abs(o.x - cam.position.x) > 200 || Math.abs(o.y + cam.position.z) > 200 || cam.position.y > o.z + 14) continue; for (let i = 0, r = o.ring; i < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, x = cam.position.x, y = -cam.position.z, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)), d = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); if (d < m) { m = d; b = o } } } }
  if (!b || store.has(b) || waits.length) return; send(b)
}
// the storeys that stand open to the hall one will arrive in: nobody should look up into a gap
function above(b, s, L) { s.due = new Set(); s.want = new Map(); for (const n of L) { if (s.has(n)) continue; const gone = () => { s.due.delete(n); const w = s.want.get(n); s.want.delete(n); return w }; s.due.add(n); if (!ask(b, { n, rank: 0 }, { got: (_, F) => { const w = gone(); if (w) bake(F, w.done); else if (store.get(b) === s) s.set(n, bake(F)) }, fail: () => gone()?.fail() })) s.due.delete(n) } }
const send = (b, rank = 1) => { empty(); const s = new Map(); store.set(b, s); const end = m => { s.done = true; if (m?.open && store.get(b) === s && (SOFT.on || rank > 2)) above(b, s, m.open) }; if (ask(b, { first: true, rank }, { got: (n, F) => { if (store.get(b) === s) s.set(n, bake(F)) }, end, fail: end })) return s; store.delete(b); return null }
// Whoever opens a door before its rooms are ready waits behind a cover, not in front of a frozen picture: a promise that is kept once the floors are made and the card has them. Null: nothing to wait for
const waits = [], until = ok => ok() ? null : new Promise(r => waits.push({ ok, r, t: performance.now() })), cool = F => F && !heat.includes(F)
hooks.door = (b, room) => {
  if (!crew()) return null; const s = store.get(b) || send(b, 3); if (!s) return null; let more = true
  const ask2 = () => { more = false; if (room) { more = true; const end = () => { more = false }; if (!ask(b, { room, have: [...s.keys()], rank: 3 }, { got: (n, F) => { if (store.get(b) === s && !s.has(n)) s.set(n, bake(F)) }, end, fail: end })) more = false } }
  let asked = false; return until(() => { if (s.done && !asked) { asked = true; ask2() } return store.get(b) !== s || s.done && !more && [...s.values()].every(cool) })
}
hooks.storey = (P, n) => {
  if (P.floors[n] || !crew()) return null; let s = store.get(P.b); if (!s) { empty(); store.set(P.b, s = new Map()); s.done = true } let gone_ = false
  if (!s.has(n) && !P.awaited?.[n] && !ask(P.b, { n, rank: 3 }, { got: (_, F) => { if (!P.floors[n] && store.get(P.b) === s && !s.has(n)) s.set(n, bake(F)) }, fail: () => { gone_ = true } })) return null
  return until(() => gone_ || P.floors[n] || store.get(P.b) !== s || cool(s.get(n)))
}
function answer() { for (let i = waits.length; i--;) { const w = waits[i]; if (w.ok() || performance.now() - w.t > 4e4) { waits.splice(i, 1); w.r() } } }
// once inside: the other rooms the building is known for, which a press of a button may open at any moment; and the near set of the floor one stands on, if it came without
let last = null; const left = new Map()
function keep({ P, n }) {
  if (last && last !== P) { for (const F of last.floors) if (F && !F.thin) strip(F); left.clear() } last = P; if (!P.halls) return
  const F = P.floors[n], now = performance.now(); left.set(n, now); if (F?.thin && !F.asked) { F.asked = true; if (!ask(P.b, { n, near: true, rank: -1 }, { got: (_, L) => { if (P.floors[n] === F && last === P) fill(F, L) }, end: () => { F.asked = false }, fail: () => { } })) F.asked = false }
  P.floors.forEach((f, m) => { if (!f || f.thin || m === n) return; if (!left.has(m)) left.set(m, now); if (now - left.get(m) > 15e3) strip(f) })
  if (P.asked || jobs.size) return; P.asked = true; let s = store.get(P.b); if (!s) { empty(); store.set(P.b, s = new Map()) } for (const m of new Set(P.halls.map(h => h.f))) if (!P.floors[m] && !s.has(m)) ask(P.b, { n: m, rank: 2 }, { got: (_, F) => { if (!P.floors[m] && store.get(P.b) === s) s.set(m, bake(F)) } })
}
export function rooms(R, inside, scene, cam, dt) { if (++tick > 90) { if (inside.on) { if (SOFT.on && tick % 10 === 0) keep(inside) } else if (tick % 20 === 0) ahead(inside, cam) } warmth(scene); answer(); if (SOFT.on) light(R, inside, scene, cam, dt) }
