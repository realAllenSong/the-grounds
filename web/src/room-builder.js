// Beside the page: a building's plan is laid out and its floors furnished, exactly as the page would, and handed over as plain arrays.
import './room-builder-env.js'
import { Plan, Own, buildFloor, hooks, SOFT, LIN } from './inside.js'
import './furnish.js'
import { ROOMS, kit } from './rooms.js'
hooks.plain = true; const made = new Map(), line = []; let busy = false
const bag = (o, L = new Set()) => { if (ArrayBuffer.isView(o)) L.add(o.buffer); else if (o && typeof o === 'object') for (const k in o) bag(o[k], L); return L }
async function next() {
  if (busy) return; busy = true; while (line.length) { const m = line.shift(); try {
    let P = made.get(m.key); if (!P) { const o = { ...m.b, ...(ROOMS[m.b.name] || {}), z: m.b.z }; for (let i = 0; /Rotunda/.test(o.name) && !kit.statue.t && i < 100; i++) await new Promise(r => setTimeout(r, 30)); P = o.build ? new Own(o) : new Plan(o); made.set(m.key, P); if (made.size > (SOFT.on ? 6 : 2)) made.delete(made.keys().next().value) }
    const L = m.first ? [P.b.start ?? 0, (P.halls?.find(h => h.f === P.b.start) || P.halls?.find(h => /lobby|entrance/i.test(h.name)) || P.halls?.[0])?.f ?? 0] : m.room ? [P.halls?.find(h => h.room === m.room)?.f].filter(f => f !== undefined && !m.have.includes(f)) : [m.n]
    for (const n of new Set(L)) { const F = buildFloor(P, n), G = F.group, all = G.flat ? [] : [...G.s, ...G.top]; P.floors[n] = undefined; if (G.flat) postMessage({ id: m.id, n, F }, [...bag(G)]); else if (m.near) { const N = all.map(s => s.near); postMessage({ id: m.id, n, F: N }, [...bag(N)]) } else { if (P.stairs && !(m.first && n === L.at(-1))) { G.thin = true; for (const s of all) if (!s.stay) s.near = undefined } postMessage({ id: m.id, n, F }, [...bag(G)]) } await new Promise(r => setTimeout(r)) } const o = m.first && P.halls?.find(h => h.span > 1 && h.f === L.at(-1)); postMessage({ id: m.id, end: true, open: o ? Array.from({ length: o.span - 1 }, (_, i) => o.f + 1 + i).filter(f => f < P.F) : undefined })
  } catch (e) { postMessage({ id: m.id, error: e.stack || String(e) }) } } busy = false
}
addEventListener('message', e => { const m = e.data; if (m.base) { LIN.value = m.lin; SOFT.on = m.soft } else { let i = 0; while (i < line.length && (line[i].rank || 0) < (m.rank || 0)) i++; line.splice(i, 0, m); next() } })
