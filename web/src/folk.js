// The people themselves, brought over from the Ningbo city (folk*.js there): who each one is — students and visitors of every background, dressed for a mild autumn — and how they are drawn.
// Each is a few shared parts (clothes, head, what they carry) in three grades of detail, posed by folk-gait.js. Where they walk is people.js.
import { cut } from './self.js'
import * as T from 'three'
import { part } from './folk-clothes.js'
import { pose } from './folk-gait.js'
import { skinned, shadow, WIDE, FACES } from './folk-shader.js'
import { BONES } from './folk-body.js'
const { PI, max, min, sin, floor, random } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const col = L => L.split(' ').map(s => new T.Color('#' + s)), pick = (L, r) => L[floor(r * .9999 * L.length)]
// a pick by weight from 'name weight name weight …'
const odds = s => { const a = s.split(' '), L = []; for (let i = 0; i < a.length; i += 2) for (let k = 0; k < +a[i + 1]; k++) L.push(a[i]); return L }
const MEN = odds('hoodie 18 tee 13 teeshorts 17 jacket 16 shirt 12 shirtshorts 9 hoodshorts 8 down 5 suit 2'), WOMEN = odds('whoodie 18 wtee 16 wteeshorts 15 whoodshorts 10 wjacket 16 wdress 10 wshirt 6 wdown 6 wcoat 3')
const OLDM = odds('jacket 5 shirt 4 suit 2'), OLDW = odds('wcoat 4 wjacket 4 wdress 2')
const TOPS = col('1c2a4d 1c2a4d 1c2a4d d9691a d9691a e2e0d8 e2e0d8 888c94 888c94 222327 2f4a39 6d1f24 9db6d2 d5c9ae b9604f 7f9172 48607f 93744e'), DRESS = col('e0dbce 233457 b65c4c 7f9877 d5812f 33343a 8fa9c8 e0b9b2')
const PANTS = col('2f4260 2f4260 46607f 1d2436 1a1b1f 1a1b1f 9d8965 55575c 4f5238'), SHORTS = col('a9946c a9946c 1f2a47 6c7076 1b1c20 beb49f a7685a 3f5a7a'), SHOES = col('cfcdc6 cfcdc6 cfcdc6 1a1b1e 5a4030 74777c 1f2a44'), BOOTS = col('3a2a20 1a1b1e 6b4a33')
const BAGS = col('16181d 16181d 1d2a47 1d2a47 c25a14 3b4436 5a3a26 6e6a63 7b2e2e 232428'), INNERS = col('dcdad3 dcdad3 23252a 7d8fa6 1c2a4d 9aa0a8')
const SKINS = col('d2ab91 c89e84 bf937a b68d6c ab7d5c 9a6b4a 835637 6d422b 573522 442a1e'), HAIRS = col('0f0b0a 0f0b0a 17100c 241710 3a2414 57381d 7a5630 a8854f 6e2f18'), GREY = col('77736e a8a49d 4f4c48')
// panels of the sheet of clothes (public/skin/cloth.webp) by outfit: 0 blouson, 1 hoodie, 2 shirt, 3 tee, 4 down, 5 cardigan, 6 suit, 7 pullover; trousers: 0 jeans, 1 pressed
const CUT = { jacket: 0, wjacket: 0, hoodie: 1, whoodie: 1, hoodshorts: 1, whoodshorts: 1, shirt: 2, wshirt: 2, shirtshorts: 2, tee: 3, wtee: 3, teeshorts: 3, wteeshorts: 3, down: 4, wdown: 4, wcoat: 5, suit: 6, wdress: 7 }
// faces of the sheet of faces (public/skin/faces.webp, twelve people who do not exist), by the depth of the skin (0 to 9) they are put on
const mugOf = (woman, old, skin, e) => old ? woman ? skin < 3 ? 8 : skin < 6 ? 11 : 1 : skin < 5 ? 10 : 9 : woman ? skin > 5 ? 1 : skin > 3 ? 3 : skin === 3 ? e < .5 ? 3 : 2 : e < .5 ? 0 : e < .85 ? 2 : 8 : skin > 5 ? e < .8 ? 5 : 9 : skin > 3 ? e < .6 ? 6 : 7 : skin === 3 ? 7 : e < .8 ? 4 : 7
// the last few made: people are made in the order they are set down, so two who walk or talk together come one after the other, and they must not be alike
const recent = [], alike = c => recent.reduce((n, o) => n + (o.top === c.top ? 2 : 0) + (o.outfit === c.outfit ? 1 : 0) + (o.head === c.head && o.woman === c.woman ? 2 : 0) + (o.mug === c.mug && o.woman === c.woman && c.mug >= 0 ? 2 : 0) + (Math.abs(o.scale - c.scale) < .012 ? 1 : 0), 0)
export function who(seed) {
  if (seed !== undefined) return person(seed)
  let best, least = 1e9; for (let i = 0; i < 8 && least > 1; i++) { const c = person(random()), n = alike(c); if (n < least) { least = n; best = c } }
  recent.push(best); if (recent.length > 3) recent.shift(); return best
}
function person(seed) {
  let k = 0; const r = () => { const x = sin(seed * 9301 + ++k * 49.297) * 43758.5453; return x - floor(x) }
  const woman = r() < .5, old = r() < .08, skin = floor(r() * 10), deep = skin >= 6, outfit = pick(old ? woman ? OLDW : OLDM : woman ? WOMEN : MEN, r())
  const head = pick(odds(woman ? deep ? 'curls 5 afro 3 braids 3 bun 3 pony 2 long 2 bob 2' : old ? 'bob 5 bun 3' : 'long 8 pony 5 bob 3 bun 2 braids 1 curls 1 ponycap 2' : deep ? 'fade 6 curls 4 crop 3 afro 2 cap 3 bald 1' : old ? 'short 3 side 3 bald 3 crop 2' : 'short 6 crop 4 side 5 cap 4 curls 1 long 1 fade 2'), r())
  const hair = old && r() < .85 ? pick(GREY, r()) : pick(deep || skin === 5 ? HAIRS.slice(0, 4) : HAIRS, r()), shorts = /shorts/.test(outfit), dress = outfit === 'wdress'
  const top = pick(dress ? DRESS : TOPS, r()), leg = outfit === 'suit' ? top : pick(shorts ? SHORTS : PANTS, r())
  const c = { seed, woman, old, outfit, head, top, leg, shoe: pick(outfit === 'suit' || outfit === 'shirt' || outfit === 'shirtshorts' || outfit === 'wcoat' ? BOOTS : SHOES, r()), skin: SKINS[skin], hair, bag: pick(BAGS, r()), inner: shorts ? INNERS[0] : pick(INNERS, r()), props: [],
    scale: (woman ? .895 : .953) + .115 * r() - (old ? .025 : 0), headSize: 1, wide: outfit === 'wdress' || outfit === 'wshirt' ? -1 : woman ? 0 : .6, stoop: old ? .11 + .12 * r() : .05 * r() - .02,
    face: [(woman ? -.07 : .03) + .11 * (r() - .5), .09 * (r() - .5), .22 * (r() - (woman ? .62 : .45)) + (r() < .12 ? .03 : 0), .10 * (r() - .5)], beard: !woman && !old && r() < .14 }
  c.mug = mugOf(woman, old, skin, seed * 7.77 % 1); c.cut = [CUT[outfit] ?? -1, outfit === 'suit' || /shorts/.test(outfit) || old || woman && seed * 5.31 % 1 < .4 ? 1 : 0]
  // a cap is the colour of the bag, so those who wear one carry the school's blue or orange often
  if (!old && !dress && r() < .6) c.props.push('backpack'); else if (woman && r() < .4) { c.props.push('satchel'); c.satchel = true }
  return c
}
export function folk(phone, N) {
  const NEAR = phone ? 6 : 11, MIDDLE = phone ? 18 : 30, me = { group: new T.Group(), n: 0 }
  const data = new Float32Array(N * WIDE * 4), sheet = new T.DataTexture(data, WIDE, N, T.RGBAFormat, T.FloatType); sheet.needsUpdate = true
  if (!FACES.uFaces.value) for (const [k, n, file] of [['uFaces', 'uFaceN', 'faces'], ['uCloth', 'uClothN', 'cloth']]) { FACES[k].value = new T.Texture(); new T.TextureLoader().load(`./skin/${file}.webp`, t => { t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; FACES[k].value = t; FACES[n].value.y = Math.round(t.image.height / 400) || 1 }, undefined, () => {}) }
  const mat = skinned(sheet), meshes = new Map(), bend = [0, 0, 0, 0], uS = { value: new T.Vector4(0, 1, 1, .4) }
  const sg = new T.InstancedBufferGeometry(), spot = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); spot.setUsage(T.DynamicDrawUsage); sg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); sg.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); sg.setIndex([0, 2, 1, 0, 3, 2]); sg.setAttribute('spot', spot); sg.instanceCount = 0
  const sm = new T.Mesh(sg, shadow(uS)); sm.frustumCulled = false; sm.receiveShadow = true; sm.renderOrder = 1; me.group.add(sm)
  // bodies are made as people first appear, which would leave their long shader to be built in the first frame: an empty one stands here so that it is built with the rest
  const blank = new T.Mesh(new T.BufferGeometry(), mat); blank.receiveShadow = true; blank.userData.pass = 1; me.group.add(blank)
  // one mesh per part and grade, made the first time somebody needs it
  const wear = (name, lod, n, own) => { const key = name + lod + (own ? 'own' : ''); let m = meshes.get(key); if (!m) { const g = own ? cut(part(name, lod)) : part(name, lod), row = new T.InstancedBufferAttribute(new Float32Array(N), 1); row.setUsage(T.DynamicDrawUsage); g.setAttribute('row', row); m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.pass = 1; m.n = 0; m.row = row; me.group.add(m); meshes.set(key, m) } m.row.array[m.n++] = n }
  const view = new T.Frustum(), PV = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 1.6)
  const put = (n, k, c) => { const o = (n * WIDE + k) * 4; data[o] = c.r; data[o + 1] = c.g; data[o + 2] = c.b }
  // the face as it is this moment: mouth open, smile, blink; where the eyes are; how old, man (2: with a beard) or not
  const mood = (c, p, d, o) => { const e = k => { const x = c.seed * k + .41; return x - floor(x) }, t = p.t, talk = p.act === 'talk' ? clamp((sin(t * .55 + p.seed * 6.28) + .1) / .6) : 0, period = 2.6 + 3.4 * e(57.1), b = (t / period + e(23.9)) % 1 * period, step = floor(t * .9 + e(7.3) * 9), g = k => { const x = sin((step + k) * 127.1 + c.seed * 311.7) * 43758.5453; return x - floor(x) - .5 }
    data[o] = talk * clamp(.5 + .7 * sin(t * 11.3 + p.seed * 9) * sin(t * 4.1) + .2 * sin(t * 17)); data[o + 1] = e(91.3) < .25 ? .85 : talk * .35; data[o + 2] = c.old ? .25 : e(91.3) > .9 ? .6 : 0; data[o + 3] = b < .16 && d < 12 ? sin(b / .16 * PI) : 0
    data[o + 4] = g(1) * .0042 + clamp(p.look, -1, 1) * .0022; data[o + 5] = g(2) * .0012 - (p.act === 'phone' ? .0016 : 0); data[o + 6] = c.old ? 1 : e(3.7) * e(3.7) * .35; data[o + 7] = (c.woman ? 0 : c.beard ? 2 : 1) + 4 * ((c.mug ?? -1) + 1) }
  // an empty frame; eye: the camera, so that those behind it are not drawn; sun: toward it, night: 0..1
  me.begin = (eye, sun, night) => { me.n = 0; for (const m of meshes.values()) m.n = 0; eye.updateMatrixWorld(); view.setFromProjectionMatrix(PV.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); me.eye = eye.position
    const el = max(.12, sun.y), l = Math.hypot(sun.x, sun.z) || 1; uS.value.set(-sun.x / l, -sun.z / l, min(5, 1.65 * l / el), .42 * (1 - night) * min(1, el * 4)) }
  // draw one: c = who, p = how they stand now, fade 0..1 as they come into being
  me.draw = (c, p, fade, own) => { const C = me.eye, d = Math.hypot(p.x - C.x, p.y + .9 - C.y, p.z - C.z); ball.center.set(p.x, p.y + 1, p.z); const n = me.n; if (n >= N || d > 9 && !view.intersectsSphere(ball)) return; me.n++
    const lod = d < NEAR ? 0 : d < MIDDLE ? 1 : 2
    p.pack = c.props.includes('backpack'); p.skirt = /coat|dress|skirt/.test(c.outfit); p.satchel = !!c.satchel; p.bulk = c.outfit === 'down' || c.outfit === 'wdown' ? .028 : /jacket|hoodie|coat|suit/.test(c.outfit) ? .012 : 0
    pose(p, data, n * WIDE * 4, bend)
    const o = n * WIDE * 4 + BONES * 12; put(n, 54, c.top); put(n, 55, c.leg); put(n, 56, c.hair); put(n, 57, c.skin); put(n, 58, c.shoe); put(n, 60, c.bag); put(n, 61, c.inner)
    data[o + 3] = fade; data[o + 7] = bend[0]; data[o + 11] = bend[1]; data[o + 15] = bend[2]; data[o + 19] = bend[3]; data.set(c.face, o + 20); mood(c, p, d, o + 32); { const n = 4 * FACES.uClothN.value.y, [a, b] = c.cut; data[o + 31] = 2 * ((a < n ? a : -1) + 1) + 64 * ((16 + b < n ? b : -1) + 1) } data[o + 27] = c.woman ? (c.seed * 3.3 % 1) * .49 : .001 + c.seed * 3.3 % 1
    if (own) wear(c.outfit, 0, n, true); else if (lod === 2) wear(/wdress|wshirt/.test(c.outfit) ? 'farskirt' : /shorts/.test(c.outfit) ? 'farshorts' : 'farman', 2, n)
    else { wear(c.outfit, lod, n); wear(c.head, lod, n); for (const q of c.props) wear(q === 'backpack' && c.woman ? 'wbackpack' /* straps cut to her chest */ : q, lod, n); if (p.act === 'phone') wear('phone', lod, n) }
    spot.setXYZW(n, p.x, p.y, p.z, p.scale) }
  me.end = () => { for (const m of meshes.values()) { m.geometry.instanceCount = m.n; m.visible = m.n > 0; if (m.n) { m.row.clearUpdateRanges(); m.row.addUpdateRange(0, m.n); m.row.needsUpdate = true } } sg.instanceCount = me.n; sm.visible = me.n > 0; if (me.n) { spot.needsUpdate = true; sheet.needsUpdate = true } }
  return me
}
