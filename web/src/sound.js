// What the place sounds like: birds and wind by day, crickets after dark, voices where people are, and your own steps on brick, grass or floorboards.
// Every sound is a field recording in the public domain (CC0); NOTICE lists them. Nothing is fetched until sound is on and somebody has set off on foot.
const LOOPS = { birds: 36, wind: 36, night: 30, voices: 26, room: 18 }, FEET = ['stone', 'grass', 'leaves', 'floor', 'wood'], { min, max, floor, random, hypot } = Math
export function sound({ m, D, phone }) {
  // which square metres are paved
  const w = m.nx * m.step | 0, h = m.ny * m.step | 0, paved = new Uint8Array(w * h), W = { primary: 11, secondary: 9.5, tertiary: 8.5, residential: 7, unclassified: 6.5, service: 4.4, pedestrian: 4.5, steps: 2.4 }
  for (const [k, , , , area, q] of D.r) { if (area) continue; const r = (W[k.replace('_link', '')] || 2) / 2 + .3, R = Math.ceil(r); for (let i = 0; i + 3 < q.length; i += 2) { const ax = q[i] / 10 - m.x0, ay = q[i + 1] / 10 - m.y0, bx = q[i + 2] / 10 - m.x0, by = q[i + 3] / 10 - m.y0, n = max(1, Math.ceil(hypot(bx - ax, by - ay))); for (let t = 0; t <= n; t++) { const x = ax + (bx - ax) * t / n, y = ay + (by - ay) * t / n; for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) { const a = floor(x) + u, b = floor(y) + v; if (a >= 0 && b >= 0 && a < w && b < h && hypot(a + .5 - x, b + .5 - y) <= r) paved[b * w + a] = 1 } } } }
  const hard = (x, z) => { const a = floor(x - m.x0), b = floor(-z - m.y0); return a >= 0 && b >= 0 && a < w && b < h && paved[b * w + a] === 1 || Math.abs(x) > 28 && Math.abs(x) < 46 && z > 20 && z < 240 || hypot(x, z) < 42 }
  let on = true; try { on = localStorage.getItem('sound') !== 'off' } catch { }
  const me = { get on() { return on }, hard, log: [] }; let A = null, main, air, out, gain = {}, feet = {}, px = 0, pz = 0, gone = 0, last = -1, side = 1, begun = false
  const get = async n => { const r = await fetch(`./sound/${n}.mp3`); if (!r.ok) throw Error(n + ' ' + r.status); const b = await r.arrayBuffer(); return new Promise((y, x) => A.decodeAudioData(b, y, x)) }
  function begin() {                                                             // must run inside a tap or a key press: browsers keep pages silent until then
    if (!on) return; if (A) { if (A.state !== 'running') A.resume(); return } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); A.resume?.(); main = A.createGain(); main.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; main.connect(lim).connect(A.destination)
    air = A.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 18000; air.Q.value = .3; out = A.createGain(); air.connect(out).connect(main)
    for (const n in LOOPS) { const g = gain[n] = A.createGain(); g.gain.value = 0; g.connect(n === 'room' ? main : air); get(n).then(b => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LOOPS[n]; s.connect(g); s.start(0, .1 + random() * (LOOPS[n] - 1)) }).catch(e => console.warn(e)) }
    for (const n of FEET) get(n).then(b => feet[n] = b).catch(e => console.warn(e))
  }
  const to = (p, v, t = .5) => p.setTargetAtTime(v, A.currentTime, t)
  function step(kind, vol) { const b = feet[kind]; if (!b || A.state !== 'running') return; let i; do i = floor(random() * 10); while (i === last); last = i; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = .93 + random() * .14; g.gain.value = vol * (.8 + random() * .35); s.connect(g); if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = side * .14; side = -side; g.connect(p).connect(main) } else g.connect(main); s.start(0, i * .5, .45); me.log.push(kind); if (me.log.length > 40) me.log.shift() }
  me.toggle = () => { on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off') } catch { } if (on) begin(); else if (A) { to(main.gain, 0, .08); setTimeout(() => !on && A.suspend(), 400) } return on }
  me.touch = walking => { if (walking) begun = true; if (begun && !document.hidden) begin() }
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.suspend(); else if (on) A.resume() })
  let due = 0, was = 0, pace = 0, heel
  // S: what the frame knows: x, z, high, walking, inside (its use, or null), night, crowd
  me.tick = (now, S) => {
    const d = hypot(S.x - px, S.z - pz); px = S.x; pz = S.z; const dt = max(1, now - was); was = now; pace += (d / dt * 1000 - pace) * min(1, dt / 200); if (!A || !on) return; const stride = pace > 5 ? 1.25 : .78
    if (S.walking && d < 1.2) { gone += d; if (S.heel === undefined ? gone > stride : S.heel !== heel) { gone = 0; heel = S.heel; const loud = S.heel === undefined ? 1 : .5 + .6 * S.force; if (S.inside) step(/dorm|flat|house|church|own/.test(S.inside) ? 'wood' : 'floor', .30 * loud); else if (hard(S.x, S.z)) step('stone', .30 * loud); else { step('grass', .34 * loud); if (random() < .45) step('leaves', .14 * loud) } } else if (d < .002) gone = max(gone - .01, stride * .5) }
    if (now < due) return; due = now + 250; const I = !!S.inside, up = min(1, max(0, (S.high - 8) / 140)), day = 1 - S.night
    to(main.gain, begun ? .85 : 0, .8); to(air.frequency, I ? 520 : 18000, .25); to(out.gain, I ? .34 : 1, .25); to(gain.birds.gain, day * (.55 - .4 * up)); to(gain.wind.gain, .30 + .45 * up); to(gain.night.gain, S.night * (.6 - .4 * up)); to(gain.voices.gain, min(.38, S.crowd * .035) * (1 - up)); to(gain.room.gain, I ? .30 : 0, .3)
  }
  me.state = () => A && { state: A.state, main: main.gain.value, feet: Object.keys(feet), gains: Object.fromEntries(Object.entries(gain).map(([k, g]) => [k, +g.gain.value.toFixed(3)])) }
  return me
}
