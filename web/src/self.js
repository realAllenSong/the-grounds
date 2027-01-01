// The visitor's own body, seen on looking down: chest, arms that swing, legs and shoes that go with the steps of gait.js.
// Made of the same parts as everybody else; people.js draws it once main.js has handed over the walker.
import * as T from 'three'
import { HEAD, UARM, FARM, HAND, HANG, ss } from './folk-body.js'
import { who } from './folk.js'
const { min, max, sin, cos, PI } = Math, fr = x => x - Math.floor(x), col = c => new T.Color(c)
// what the eye may see: no head, no tops of the arms, the shoulders closed over
const HIDE = new Set([HEAD, ...HANG]), ARM = new Set([...UARM, ...FARM, ...HAND]), TOP = 1.335
export function cut(g) {
  const S = g.attributes.skin.array, P = g.attributes.position.array, ix = g.index.array, keep = []
  for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].some(j => { const v = ix[i + j]; return HIDE.has(S[v * 3]) || HIDE.has(S[v * 3 + 1]) && S[v * 3 + 2] > .5 || ARM.has(S[v * 3]) && P[v * 3 + 1] > TOP })) keep.push(ix[i], ix[i + 1], ix[i + 2])
  // the top of the coat is drawn shut under the eye, so that one cannot see down into it
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]; if (ARM.has(S[i])) { const a = ss(1.20, TOP, y), x = Math.sign(P[i]) * .195; P[i] += (x - P[i]) * a; P[i + 2] *= 1 - a; continue } const u = ss(1.30, 1.45, y); if (u > 0) { P[i] *= 1 - .96 * u * u; P[i + 2] *= 1 - .96 * u; P[i + 1] = min(y, 1.34 + .15 * max(0, y - 1.34)) } }
  g.setIndex(keep); return g
}
let c = null
export function visitor(x, y, z, yaw_, pitch, tall, g, time) {
  c ||= Object.assign(who(.5), { woman: false, old: false, outfit: 'hoodie', props: [], satchel: false, top: col(0x232d4b), leg: col(0x33435c), shoe: col(0xc4c0b6), skin: col(0xb08a6c), inner: col(0xb9b5a8), face: [0, 0, 0, 0], beard: false, mug: -1, cut: [-1, 0], scale: 1, headSize: 1, wide: .3, stoop: 0 })
  const yaw = yaw_ + PI, sx = sin(yaw), sz = cos(yaw), sp = g.sp, scale = tall / 1.62
  // a full cycle is two steps of gait.js; its heel strikes are where this foot comes down
  const L = min(1.9, 2 * (.62 + .15 * sp)) * ss(.02, .55, sp), ph = fr(g.ph / (2 * PI) * (g.back ? -1 : 1))
  // Bowing the head carries the eyes out over the chest, so the body goes back as the look goes down
  const off = -.02 - .15 * ss(.75, 1.25, -pitch)
  return { c, p: { x: x + sx * off, y, z: z + sz * off, yaw, scale, L: L > .02 ? L / scale : 0, ph, speed: sp, t: time, seed: .5, act: '', side: 0, look: 0, nod: 0, stoop: -.05, head: 1, wide: .3 } }
}
