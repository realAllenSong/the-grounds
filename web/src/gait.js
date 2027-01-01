// What it is like to be somebody walking: a body with weight, two feet that strike the ground, a head carried by them.
// main.js moves the feet and asks the walls; this says how fast they want to go, and where the eyes are in between.
const { sin, cos, exp, hypot, PI, max, min, abs, ceil } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => max(a, min(b, x))
// Grounds is large: a brisk walk, and a run that gets you to class
export const WALK = 2.15, RUN = 6.2
const spring = (w, z) => ({ x: 0, v: 0, go(dt, to = 0) { const n = ceil(dt / .008); dt /= n; for (let i = 0; i < n; i++) { this.v += (-w * w * (this.x - to) - 2 * z * w * this.v) * dt; this.x += this.v * dt } return this.x } })
export function gait(still) {
  const m = still ? 0 : 1, g = { ph: 0, sp: 0, n: 0, side: 1, force: 0, back: false, x: 0, y: 0, z: 0, t: 0 }, dip = spring(21, .5), nod = spring(17, .6), roll = spring(9, .8), surge = spring(7, .9), wide = spring(6, 1), P = new Float64Array(6); let last = 0, yaw0 = null, foot0 = null, on = false
  // r, f: what the hand asks for, sideways and forward, -1 to 1. vel: how fast the body goes now, over the ground; it takes a moment to get going and a moment to stop
  g.ask = (dt, r, f, run, yaw, vel, ahead = 0) => {
    const l = hypot(r, f), k = min(1, l), top = mix(WALK, RUN, f > .2 ? run : 0) * (l ? (f < 0 ? mix(1, .72, -f / l) : 1) * (1 - .12 * abs(r) / l) : 0) * k, s = sin(yaw), c = cos(yaw), wx = l ? (-s * f + c * r) / l * top - s * ahead : -s * ahead, wz = l ? (-c * f - s * r) / l * top - c * ahead : -c * ahead
    const ex = wx - vel.x, ez = wz - vel.y, e = hypot(ex, ez), a = (l > .05 ? 6.5 + 4 * run : 9) * dt, q = e > 1e-4 ? min(1, max(a, e * (1 - exp(-dt * 5))) / e) : 1; vel.x += ex * q; vel.y += ez * q; g.back = f < -.2 }
  // the step that was really taken: one foot after the other, longer with speed; the head is lowest just after the heel comes down
  g.went = (dt, d, yaw, vel) => {
    if (!(dt > 0)) return; const sp = g.sp = mix(g.sp, min(9, d / dt), 1 - exp(-dt * 12)), u = clamp((sp - 2.4) / 3), stride = .62 + .15 * sp + .2 * u
    if (sp > .15) { const p = g.ph; g.ph += d / stride * PI; if (Math.floor(g.ph / PI) !== Math.floor(p / PI)) { g.side = -g.side; g.n++; g.force = clamp(.45 + sp * .17, .4, 1.5); dip.v -= (.05 + .05 * sp) * m; nod.v -= (.012 + .010 * sp) * m } } else if (g.ph % PI > .2) g.ph += dt * 2.2
    const f = -vel.x * sin(yaw) - vel.y * cos(yaw); surge.go(dt, clamp((f - last) / max(dt, 1e-3), -9, 9) * .0014 * m); last = f; g.t += dt }
  // the head: weight in the turn of the eye, lean, breath. It is laid on top of where the body is and taken off again before the next step
  g.off = cam => { if (!on) return; on = false; const p = cam.position; if (abs(p.x - P[0]) + abs(p.y - P[1]) + abs(p.z - P[2]) > 1e-4) return; p.x -= P[3]; p.y -= P[4]; p.z -= P[5] }
  g.pose = (cam, dt, yaw, pitch) => {
    const w = yaw0 === null || dt <= 0 ? 0 : Math.atan2(sin(yaw - yaw0), cos(yaw - yaw0)) / dt; yaw0 = yaw; const sp = g.sp, k = clamp(sp / 1.3) * m, u = clamp((sp - 2.4) / 3), idle = (1 - k) * m, c = g.ph, t = g.t
    const up = -cos(2 * c - .5) * mix(.018, .038, u) * k, side = sin(c) * mix(.016, .025, u) * k + sin(t * .53 + 1) * .005 * idle, fw = sin(2 * c) * .007 * k + sin(t * .37) * .004 * idle; dip.go(dt); nod.go(dt); roll.go(dt, clamp(w * sp * .0055, -.045, .045) * m + sin(c) * mix(.004, .008, u) * k); wide.go(dt, u * m)
    const sx = -sin(yaw), sz = -cos(yaw), dx = sx * fw - sz * side, dy = up + dip.x + sin(t * 1.55) * .0032 * (idle + .3 * m), dz = sz * fw + sx * side, p = cam.position; p.x += dx; p.y += dy; p.z += dz; P[0] = p.x; P[1] = p.y; P[2] = p.z; P[3] = dx; P[4] = dy; P[5] = dz; on = true
    cam.rotation.set(pitch + nod.x + surge.x + sin(2 * c + .4) * mix(.0021, .0046, u) * k + sin(t * 1.55 + .8) * .0011 * m, yaw + sin(c + .3) * .0027 * k + sin(t * .41) * .0016 * idle, roll.x, 'YXZ'); cam.zoom = 1 / (1 + .07 * wide.x) }
  g.up = () => on ? P[4] : 0
  g.rest = cam => { g.off(cam); for (const s of [dip, nod, roll, surge, wide]) s.x = s.v = 0; g.sp = last = 0; yaw0 = null; cam.zoom = 1 }
  return g }
