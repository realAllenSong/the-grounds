// Looks for gaps: rays from inside every building that reach the outdoors without passing a window. node test/leak.mjs CHROME [SEED] [COUNT] [--walkable]
import p from 'puppeteer-core'
const b = await p.launch({ executablePath: process.argv[2], headless: 'shell', args: ['--use-angle=metal', '--enable-gpu'] }), g = await b.newPage(); g.on('pageerror', e => console.log('ERR', e.message)); await g.setViewport({ width: 320, height: 200 }); await g.goto('http://localhost:7373/?t=13'); await g.waitForFunction(() => window.__uva, { timeout: 60000 })
console.log(await g.evaluate(async (seed, sec, count, walkable) => { const U = __uva, I = U.inside, { cast } = await import('/src/nav.js'); U.renderer.setAnimationLoop(null); let sd = seed * 7919 + 13; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, L = I.all.filter(o => o.name && !o.build), T0 = performance.now(), V = U.cam.position.constructor, rows = []; let rays = 0, leaks = 0, nb = 0, blocked = 0
  const kinds = {}, reg = (P, u, v) => { const k = P.cell(u, v); return k < 0 ? -1 : P.id[k] }
  for (let i = seed; i < L.length * 9 && (count ? nb < count : performance.now() - T0 < sec * 1000); i += 7) { const o = L[i % L.length]; I.enter(o); const P = I.P; if (!P.stairs || !P.edges) { I.leave(true); continue } nb++; const n = Math.floor(R() * P.F); I.floor(n); for (const q of [n - 1, n + 1]) if (q >= 0 && q < P.F && !P.floors[q]) I.floor(q, true); I.floor(n)
    // Keep the raw geometry probe intact. In the optional visitor pass,
    // include the floors the viewer loads around tiered halls and stairs.
    let active = -1, M = [], bad = 0, r = 0, ex = null
    function load(f) {
      if (active === f) return
      if (walkable) {
        const needed = new Set([f - 1, f + 1])
        for (const h of P.halls) if (f >= h.f - 1 && f <= h.f + h.span) {
          for (let j = h.f; j < h.f + h.span; j++) needed.add(j)
        }
        for (const q of needed) if (q >= 0 && q < P.F && !P.floors[q]) I.floor(q, true)
        I.floor(f, true)
        I.root.updateMatrixWorld(true)
      }
      active = f
      M = []
      I.root.traverseVisible(m => m.isMesh && M.push(m))
    }
    for (let s = 0; s < 14; s++) { let k, t = 0; do k = Math.floor(R() * P.id.length); while ((P.id[k] < 0 || (s < 5 && P.stairs.length && P.id[k] !== 1)) && t++ < 4000); const [u, v] = P.mid(k % P.nx, k / P.nx | 0), [x, y] = P.toXY(u, v), foot = walkable ? P.height(u, v, n * P.H) : n * P.H, z = P.z + foot + (walkable ? 1.68 : 1.5)
      if (P.hall(P.id[k], n)?.sky) continue
      load(walkable ? P.nf(foot) : n)
      if (walkable) {
        U.body.look(x, P.z + foot, -y, 0, true)
        if (P.blocked(u, v, foot) || U.body.depth(x, -y, P.z + foot, .22) > .012) {
          blocked++
          // Draw the same random directions even if this position is inside a wall.
          for (let j = 0; j < 52; j++) R()
          continue
        }
      }
      for (let q = 0; q < 26; q++) { const a = R() * 6.283, e = (R() - .5) * 1.9, d = new V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), ray = { origin: new V(x, z, -y), direction: d }; ray.copy = 0; const ry = new U.Ray(ray.origin, d); let h = null; r++; for (const m of M) { const c = cast(m, ry, h ? h.t : 400); if (c) { h = c; break } } if (h) continue
        // where does it leave the outline?
        const du = d.x * P.O.c + -d.z * P.O.s, dv = -d.x * P.O.s + -d.z * P.O.c; let best = 1e9; for (const g of [P.ring, ...P.holes]) for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length], ex = b[0] - a[0], ey = b[1] - a[1], D = du * ey - dv * ex; if (Math.abs(D) < 1e-9) continue; const t = ((a[0] - u) * ey - (a[1] - v) * ex) / D, w = ((a[0] - u) * dv - (a[1] - v) * du) / D; if (t > 0 && w >= 0 && w <= 1 && t < best) best = t }
        const hz = z - P.z + d.y * best, f = Math.floor(hz / P.H), cu = u + du * best, cv = v + dv * best, zz = hz - f * P.H, F = P.floors[f]; let win = false; if (F && f >= 0 && Math.abs(f - active) < 2) for (const w of F.wins) { if (!w.glass) continue; const L0 = (w.e + .5) / w.m, wx = w.a[0] + (w.b[0] - w.a[0]) * L0, wy = w.a[1] + (w.b[1] - w.a[1]) * L0; if (Math.hypot(cu - wx, cv - wy) < w.l / w.m / 2 && zz > .3) win = true } if (win || P.use === 'garage') continue
        bad++; const kd = (best > 1e8 ? 'startout' : Math.abs(f - n) > 1 ? 'storey' : f < 0 ? 'under' : 'wall') + (P.id[k] === 1 ? ' stair' : P.hall(P.id[k], n) ? ' hall' : ' room'); kinds[kd] = (kinds[kd] || 0) + 1; if (!ex) ex = [kd, 'floor', n, 'from', u.toFixed(1), v.toFixed(1), 'out', cu.toFixed(2), cv.toFixed(2), zz.toFixed(2), 'H', P.H.toFixed(1)].join(' ') } }
    rays += r; leaks += bad; if (bad) rows.push([bad / r, o.name, bad + '/' + r, ex].join(' | ')); I.leave(true) }
  rows.sort((a, b) => parseFloat(b) - parseFloat(a)); return [nb, 'buildings', rays, 'rays', leaks, 'leaks', rows.length, 'leaky', blocked, 'blocked origins'].join(' ') + '\n' + JSON.stringify(kinds) + '\n' + rows.slice(0, 22).map(s => s.slice(s.indexOf('|') + 2)).join('\n') }, Number(process.argv[3]) || 1, 40, Number(process.argv[4]), process.argv.includes('--walkable'))); await b.close()
