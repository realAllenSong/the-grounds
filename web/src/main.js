import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { body } from './body.js'
import { asset, unzip, heights } from './unpack.js'
import { LAMP, hang, light } from './lamps.js'
import { skins } from './skin.js'
import { U, Ground, terrain, roads, buildings, grass, paving, horizon, woods, lamps, extraTex } from './world.js'
import { rooted } from './road-net.js'
import { trees, CLEAR } from './trees.js'
import * as L from './landmarks.js'
import { edges } from './edges.js'
import { colonnade } from './colonnade.js'
import { halls, own, gone } from './halls.js'
import { nav } from './nav.js'
import { people } from './people.js'
import { sound } from './sound.js'
import { kerbside } from './kerbside.js'
import { visits } from './visit.js'
import { wardrobe } from './dress.js'
import { deepen, hourly } from './ordinary.js'
import { camera } from './post.js'
import { LIN, SOFT, rooms } from './room-crew.js'
import { gait } from './gait.js'
import { visitor } from './self.js'
import { NICK, SPOTS, ZH } from './names.js'
const $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), phone = matchMedia('(pointer:coarse)').matches || innerWidth < 700
const L10N = { en: { t: 'The Grounds', other: '中文', hints: ['W A S D or the arrow keys to walk, Shift to run. Drag to look. You can also click the ground.', 'Use the stick to walk, or tap where you want to go. Drag to look around.', 'W A S D or the arrow keys to walk, Shift to run. Drag to look. You can also click the floor.', 'Use the stick to walk, or tap the floor. Drag to look around.'], blocked: 'No path to that spot. Try a doorway or an aisle.', nearby: 'Walking to the closest reachable spot.', find: 'Find a place', none: 'Nothing by that name', walk: 'Walk', fly: 'From above', about: 'About', load: 'Laying out the Grounds', unavailable: 'The campus could not load. Check your connection and try again.', retry: 'Try again', fail: 'This browser could not draw the Grounds. It needs WebGL 2.', close: 'Close', sound: 'Sound', sun: 'Time of day', places: ['Rotunda', 'The Lawn', 'Old Cabell Hall', 'Scott Stadium', 'All Grounds'], info: ['The University of Virginia’s Grounds, rebuilt to scale from public measurements. A personal project by an alum. Not affiliated with or endorsed by the University.', 'Free and open source. If a building is wrong, or you can go and take a photo of one, <a href="https://github.com/realAllenSong/the-grounds" target="_blank" rel="noopener">you can fix it on GitHub</a>.', 'Building outlines and paths © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Heights, ground and trees from US Geological Survey lidar. Rotunda measured from the UVA Library’s public domain scan. Pavilions from Historic American Buildings Survey drawings. Statues and the Memorial to Enslaved Laborers stand where OpenStreetMap places them.', 'Some of it is filled in: the woods beyond the edge, the kinds of trees, most windows (including all of those at the back of the Pavilions), the height of the garden walls, the way the benches face, the lamps along the walks, and what stands outside the Lawn rooms. Some 150 University buildings were dressed from photographs; the sides no photograph shows are guesses, and so are the other houses in town. Indoors, about forty rooms follow photographs. Every other floor plan is made up, with the furniture in it, and so are the people on the paths. The sounds are public domain recordings made elsewhere. The Aviator comes from the UVA Library’s public domain scan; the other statues are simple likenesses. The memorial is built from its published size; the names and the engraved eyes of Isabella Gibbons are left out, and are best seen in person.', 'Drag to turn, pinch or scroll to move closer. Click a building to pick it, then go inside. On foot: drag to look, click the ground to walk there, or use W A S D, Shift to run.'] },
  zh: { t: '弗大校园', other: 'English', hints: ['W A S D 或方向键走，按住 Shift 跑，拖动看四周，也可以点地面走过去', '用摇杆走，或者点地面走过去，拖动看四周', 'W A S D 或方向键走，按住 Shift 跑，拖动看四周，也可以点地板走过去', '用摇杆走，或者点地板走过去，拖动看四周'], blocked: '这里走不到，试试门口或过道。', nearby: '正在走向目标附近能到达的位置。', find: '找楼或地点', none: '没找到这个地方', walk: '步行', fly: '从高处看', about: '关于', load: '正在铺开校园', unavailable: '校园加载失败，请检查网络后重试。', retry: '重新加载', fail: '这个浏览器画不出校园，需要支持 WebGL 2。', close: '关闭', sound: '声音', sun: '时间', places: ['圆厅', '大草坪', 'Old Cabell Hall', 'Scott 体育场', '整个校园'], info: ['按公开测量数据，等比例重建的弗吉尼亚大学主校区。校友的个人作品，与学校没有隶属关系。', '免费，代码开源。哪栋楼不对，或者你能去现场拍张照片，都可以<a href="https://github.com/realAllenSong/the-grounds" target="_blank" rel="noopener">在 GitHub 上改</a>。', '楼的轮廓和道路来自 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 贡献者</a>；高度、地形和树来自美国地质调查局的激光雷达；圆厅按弗大图书馆的公有领域扫描量出来；十座 Pavilion 参考美国历史建筑测绘图。雕像和奴工纪念碑（Memorial to Enslaved Laborers）的位置来自 OpenStreetMap。', '有些地方是补上去的：边界以外的树林、树的种类、大部分窗户（Pavilion 背面的窗全是）、花园墙的高度、长椅的朝向，路边的灯，还有 Lawn 房间门口的东西。学校的楼有一百五十栋左右照着照片做，照片没拍到的那几面是推测，镇上其他房子也是推测。室内大约四十个厅照着照片做，其余的楼层平面和家具都是编的，路上的行人也是。声音是公有领域的实地录音，不是在弗大录的。飞行员雕像用弗大图书馆的公有领域扫描，其他雕像只做了大致的样子。纪念碑按公布的尺寸建，上面的名字和 Isabella Gibbons 的双眼没有仿制，值得到现场去看。', '拖动转视角，双指或滚轮拉近。点一栋楼选中它，就能走进去。步行时拖动看四周，点地面走过去，也可以用 W A S D，按住 Shift 跑。'] } }
let lang = /^zh(?:[-_]|$)/i.test(qs.get('lang')) ? 'zh' : 'en', S = L10N[lang], names = [], mode = 'orbit'
const TALL = [[[2, 3.4, 92], [0, 8, 0]], [[0, 1.9, 172], [0, 6, 0]], [[0, .5, 262], [0, 1, 316]]] // phones held upright: straight down the axis
const PLACES = [[[17, 5.5, 70], [0, 9, 0]], [[-7, 1.9, 150], [1, 6, 0]], [[5, 4, 232], [0, 3, 312]], [[-560, 120, 1180], null], [[-520, 430, 760], [40, 0, 120]]]
function failed(message) {
  $('#loadmsg').textContent = message
  $('#load i').hidden = true
  const button = $('#retry')
  button.textContent = S.retry
  button.hidden = false
  button.onclick = () => location.reload()
}
const bar = f => $('#load b').style.width = f * 100 + '%'; $('#loadmsg').textContent = S.load
const renderer = (() => { try { const o = { alpha: false, antialias: phone, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: qs.has('shot') }, context = $('#c').getContext('webgl2', o); if (!context) throw 0; return new T.WebGLRenderer({ canvas: $('#c'), context, ...o }) } catch { failed(S.fail); return null } })()
// Without WebGL the page stays on the translated recovery screen.
if (renderer) {
let dpr = Math.min(devicePixelRatio, phone ? 1.6 : Math.max(1, Math.min(2, Math.sqrt(3.8e6 / (innerWidth * innerHeight))))); renderer.setPixelRatio(dpr); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.17; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false
const scene = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, .15, 6000), sun = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xffffff, 0x554433, 1); scene.fog = new T.Fog(0xffffff, 200, 3200); scene.add(sun, sun.target, hemi); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .25
// sky: gradient, sun glow, thin high cloud
const sky = new T.Mesh(new T.SphereGeometry(5000, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { env: { value: 0 }, zen: { value: new T.Color() }, hor: { value: new T.Color() }, glow: { value: new T.Color() }, dir: { value: new T.Vector3() }, night: U.night, time: U.time }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 zen,hor,glow,dir;uniform float night,time,env;varying vec3 d;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,dir),0.);vec3 c=mix(hor,zen,pow(y,.42))*(1.+.22*(1.-night));c+=glow*(pow(s,6.)*.28+pow(s,90.)*.5+pow(s,2500.)*9.)*smoothstep(-.09,.02,dir.y);if(v.y>.02){vec2 p=v.xz/(v.y+.12);float k=smoothstep(.50,.82,fb(p*vec2(.8,1.7)+time*.003))*smoothstep(.02,.22,v.y);c=mix(c,mix(hor*1.25,glow*1.3+hor*.3,pow(s,3.)*.8),k*.6);if(night>.01){c+=vec3(.105,.066,.036)*night*pow(1.-min(1.,y*1.9),4.);for(int i=0;i<2;i++){vec2 g=v.xz/(v.y+.55)*(i==0?70.:150.),q=floor(g),f=fract(g)-.5;float r1=h(q+float(i)*31.);if(r1>(i==0?.988:.962)){vec2 o=vec2(h(q+3.),h(q+7.))*.6-.3;float w=max(fwidth(g.x),fwidth(g.y)),m=pow(h(q+11.),5.);c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),h(q+19.))*exp(-dot(f-o,f-o)/(w*w*.26))*(.06+1.2*m)*night*night*night*smoothstep(.06,.4,v.y);}}}}if(env>.5){float q=atan(v.z,v.x),ln=.05+.10*fb(vec2(q*3.,1.))+.05*fb(vec2(q*17.,4.));vec3 wood=mix(vec3(.055,.055,.028),vec3(.16,.085,.03),fb(vec2(q*9.,v.y*30.)))*(.35+hor);vec3 soil=vec3(.13,.13,.055)*(.25+hor);c=mix(mix(soil,wood,smoothstep(-.10,-.01,v.y)),c,smoothstep(ln-.03,ln+.02,v.y));}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; scene.add(sky)
// the sky is also what windows, bronze and wet-looking stone reflect: a small picture of it, taken again when the hour changes
const lens = camera(renderer, scene, cam, phone); LIN.value = lens.post ? 1 : 0; SOFT.on = !phone; const pm = new T.PMREMGenerator(renderer), heaven = new T.Scene(); let envAt = 0, envOld = true, envRT = null; T.ShaderChunk.lights_fragment_maps = T.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '').replace('radiance += iblRadiance;', 'radiance += iblRadiance * ( 1. - smoothstep( .62, .86, material.roughness ) );')   // turf, brick and gravel are too rough to mirror the sky
{ const m = sky.material.clone(); m.uniforms = { ...sky.material.uniforms, env: { value: 1 } }; const s = new T.Mesh(sky.geometry, m); s.frustumCulled = false; heaven.add(s) }
function skylight(now) { if (!envOld || now - envAt < 140) return; envOld = false; envAt = now; const o = envRT; envRT = pm.fromScene(heaven, 0, 1, 6000); scene.environment = envRT.texture; o?.dispose() }
const lerpK = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = T.MathUtils.clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return a.slice(1).map((v, j) => typeof v === 'number' && v < 100 && j > 4 ? v + (b[j + 1] - v) * f : new T.Color(v).lerp(new T.Color(b[j + 1]), f)) }
const DAY = [ // altitude°, zenith, horizon, glow, sunlight, sky light, sun strength, sky strength
  [-14, 0x070d1c, 0x1b2233, 0x000000, 0x8fa6d8, 0x34487a, .55, 1.25], [-5, 0x14244a, 0x7a5a5c, 0xff7a3a, 0x9fb0dd, 0x5a689a, .50, 1.45], [1, 0x3a5a8c, 0xe6a779, 0xff8a45, 0xff9a58, 0x8b93b5, 1.7, 1.25], [8, 0x2f6cb8, 0xdcd3c4, 0xffc58a, 0xffc78e, 0xb2bdd0, 4.0, .94], [28, 0x1c5cb8, 0xaecde8, 0xffefd8, 0xffe9ce, 0xcad2dd, 4.9, .98], [60, 0x1a58b4, 0xa8cae8, 0xffffff, 0xfff6ea, 0xbfd2ee, 5, 1.2]]
let pave, sward, rds, walkway, bulbs, G, land, far, grassMat, hour = Number(qs.get('t')?.trim() || 15.6), sunDir = new T.Vector3()
function setTime(t) {
  hour = t = Number.isFinite(t) ? T.MathUtils.clamp(t, 0, 24) : 15.6
  const lat = 38.0356 * Math.PI / 180, dec = -18 * Math.PI / 180, H = (t - 12.05) * 15 * Math.PI / 180, alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H)), e = Math.sin(az) * Math.cos(alt), n = Math.cos(az) * Math.cos(alt), a = 23 * Math.PI / 180
  sunDir.set(e * Math.cos(a) - n * Math.sin(a), Math.sin(alt), -(e * Math.sin(a) + n * Math.cos(a))); const deg = alt * 180 / Math.PI, [z, h, g, sl, kl, si, ki] = lerpK(DAY, deg), u = sky.material.uniforms; u.zen.value = z; u.hor.value = h; u.glow.value = g; u.dir.value.copy(sunDir)
  U.night.value = T.MathUtils.smoothstep(-deg, -3, 6); lens.night = U.night.value * U.night.value; hourly(t); if (deg < -2) sunDir.set(.45, .75, .5).normalize(); if (bulbs) bulbs.material.emissiveIntensity = U.night.value * 5; if (walkway) walkway.userData.glow.emissiveIntensity = U.night.value * 6; renderer.toneMappingExposure = 1.17 * (1 + .55 * U.night.value); sun.color = sl; sun.intensity = si; hemi.color = kl; hemi.groundColor.set(0x6b5a45).lerp(kl, .15); hemi.intensity = ki * 2.1; scene.fog.color.copy(h).lerp(z, .12)
  if (far) { const f = far.material.uniforms; f.sun.value.copy(sunDir); f.sunC.value.copy(sl).multiplyScalar(si * .32); f.amb.value.copy(kl).multiplyScalar(ki * .5) }
  const minutes = Math.round(t * 60)
  $('#clock').textContent = String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
  $('#time').setAttribute('aria-valuetext', $('#clock').textContent)
  shadowAt.set(1e9, 0, 0); envOld = true
}
const shadowAt = new T.Vector3(1e9, 0, 0), orbit = new OrbitControls(cam, renderer.domElement); Object.assign(orbit, { enableDamping: true, dampingFactor: .06, maxPolarAngle: 1.53, minDistance: 4, maxDistance: 2600, zoomToCursor: !phone, screenSpacePanning: false })
function shadows() { const f = mode === 'walk' ? cam.position : orbit.target, d = mode === 'walk' ? 70 : T.MathUtils.clamp(cam.position.distanceTo(orbit.target) * .9, 70, 700); if (shadowAt.distanceTo(f) < d * .12 && Math.abs(shadowAt.w - d) < d * .2) return; shadowAt.copy(f); shadowAt.w = d; const c = sun.shadow.camera; Object.assign(c, { left: -d, right: d, top: d, bottom: -d, near: 10, far: 2400 }); c.updateProjectionMatrix(); sun.shadow.normalBias = d / 700; { const x = new T.Vector3(0, 1, 0).cross(sunDir).normalize(), y = sunDir.clone().cross(x), q = 2 * d / sun.shadow.mapSize.x, r = v => Math.round(f.dot(v) / q) * q; sun.target.position.copy(x.multiplyScalar(r(x))).add(y.multiplyScalar(r(y))).addScaledVector(sunDir, f.dot(sunDir)) } sun.position.copy(sun.target.position).addScaledVector(sunDir, 1100); renderer.shadowMap.needsUpdate = true }
// walking
let inside = null, yaw = 0, pitch = 0, block, eye = 1.68; const keys = new Set(), stick = { x: 0, y: 0 }, vel = new T.Vector2()
const solid = (x, z) => { const m = G.m, i = Math.floor(x - m.x0), j = Math.floor(-z - m.y0); return i < 1 || j < 1 || i >= block.w - 1 || j >= block.h - 1 || block.d[j * block.w + i] }
function footprint(D) { const m = G.m, w = m.nx * m.step, h = m.ny * m.step, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; for (const [, k, , , , , q] of D.b) { if (k === 'roof') continue; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i] / 10 - m.x0, q[i + 1] / 10 - m.y0); g.fill() } const a = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 127; return { w, h, d } }
const trees2 = (x, z) => { const t = G.stems; for (let i = 0; i < t.length; i += 4) if (Math.abs(t[i] / 10 - x) < 6.5 && Math.abs(t[i + 1] / 10 + z) < 6.5) return true; return false }
// A camera can have only one destination. Finish an outdoor flight before
// saving the return point, and never carry a walk or a glide to a new floor.
function stopMotion(land = false) {
  if (land && fly) { cam.position.copy(fly.b); orbit.target.copy(fly.d) }
  fly = null
  move?.cancel()
  vel.set(0, 0)
  at0.x = Infinity
  resetStick()
  $('#hint').classList.remove('on')
}
function setMode(m) { if (inside?.on && inside.mode(m)) return; walker.rest(cam); stopMotion(true); mode = m; CLEAR.value = m === 'walk' ? 0 : 1; orbit.enabled = m === 'orbit'; $('#walk').textContent = m === 'walk' ? S.fly : S.walk; shadowAt.set(1e9, 0, 0); if (m === 'walk') { cam.rotation.order = 'YXZ'; let x = orbit.target.x, z = orbit.target.z; const low = cam.position.y - G.at(cam.position.x, cam.position.z) < 12 && !solid(cam.position.x, cam.position.z); if (low) { x = cam.position.x; z = cam.position.z } else { const X0 = x, Z0 = z; let best = -1e9; for (let a = 0; a < 32; a++) { const c = Math.sin(a * Math.PI / 16), q = Math.cos(a * Math.PI / 16); let edge = 0; for (let r = 0; r < 150; r += 2) if (solid(X0 + c * r, Z0 + q * r)) edge = r; else if (r - edge > 10) break; for (let r = edge + 5; r < edge + 34; r += 4) { const px = X0 + c * r, pz = Z0 + q * r, h = G.at(px, pz); if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([i, j]) => solid(px + i, pz + j))) continue; let up = 0; for (let k = 3; k < 16; k += 3) up = Math.max(up, (G.at(px - c * k, pz - q * k) - h) / k); const flat = Math.abs(G.at(px + 2, pz) - G.at(px - 2, pz)) + Math.abs(G.at(px, pz + 2) - G.at(px, pz - 2)), front = ((cam.position.x - X0) * c + (cam.position.z - Z0) * q) / (Math.hypot(cam.position.x - X0, cam.position.z - Z0) || 1), v = -up * 70 - flat * 9 - Math.abs(r - edge - (edge ? 20 : 5)) * .35 + front * 6 - (trees2(px, pz) ? 14 : 0); if (v > best) { best = v; x = px; z = pz } } } } const d = new T.Vector3(orbit.target.x - x, 0, orbit.target.z - z); if (d.length() < 4) d.copy(orbit.target).sub(cam.position); yaw = Math.atan2(-d.x, -d.z); const see = a => { let k = 0; while (k < 90 && !solid(x - Math.sin(a) * k, z - Math.cos(a) * k)) k += 2; return k }; if (see(yaw) < 14) { let b = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, k = see(a); if (k > b) { b = k; yaw = a } } } pitch = .06; cam.position.set(x, G.at(x, z) + eye, z); cam.fov = fov(); move.sync(); hint('out') } else { cam.fov = 48; const d = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); orbit.target.copy(cam.position).addScaledVector(d, 25); cam.position.addScaledVector(d, -45).add(new T.Vector3(0, 32, 0)) } cam.updateProjectionMatrix() }
let fly = null; const go = (p, t, now) => { if (inside?.on) inside.leave(true); if (mode === 'walk') setMode('orbit'); fly = null; const a = new T.Vector3(...p), b = new T.Vector3(...t); a.y = Math.max(a.y, G.at(a.x, a.z) + 1.6); if (now || matchMedia('(prefers-reduced-motion:reduce)').matches) { cam.position.copy(a); orbit.target.copy(b); return } fly = { a: cam.position.clone(), b: a, c: orbit.target.clone(), d: b, t: 0, T: T.MathUtils.clamp(cam.position.distanceTo(a) / 260, 1.4, 3.4) } }
const goto = o => { for (const b of $('#places').children) b.classList.remove('on'); const r = T.MathUtils.clamp(Math.sqrt(o.a) * 1.7, 34, 190) * Math.max(1, .95 / cam.aspect); go([o.x - r * .62, o.h + r * .55, -o.y + r * .9], [o.x, o.h - 5, -o.y]) }
// interface
function text() { S = L10N[lang]; hush(); document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.title = $('h1').textContent = S.t; $('#lang').textContent = S.other; $('#q').placeholder = S.find; $('#q').setAttribute('aria-label', S.find); $('#time').setAttribute('aria-label', S.sun); $('#about').textContent = S.about; $('#walk').textContent = mode === 'walk' ? S.fly : S.walk; inside?.words(); $('#places').replaceChildren(...S.places.map((n, i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { place(i) }; return b })); $('#info').innerHTML = S.info.map(p => `<p>${p}</p>`).join('') + `<button type="button">${S.close}</button>` }
const place = (i, now) => { picked = null; $('#q').value = ''; $('#hits').hidden = true; inside?.refresh(); [...$('#places').children].forEach((b, j) => b.classList.toggle('on', i === j)); const [p, t] = (cam.aspect < .8 && TALL[i]) || PLACES[i]; if (t) go(p, t, now); else { const o = { x: -620, y: -820 }; go([-800, 75, 800], [o.x, -18, -o.y], now) } }
$('#lang').onclick = () => { lang = lang === 'en' ? 'zh' : 'en'; text(); if (!$('#hits').hidden) hits(); else if (picked && $('#q').value) $('#q').value = labelFor(picked) }; $('#walk').onclick = () => setMode(mode === 'walk' ? 'orbit' : 'walk'); $('#about').onclick = () => { keys.clear(); stopMotion(); $('#info').showModal(); $('#info').focus(); $('#info').scrollTop = 0 }; $('#time').oninput = e => setTime(+e.target.value); $('#info').onclick = e => (e.target === $('#info') || e.target.tagName === 'BUTTON') && $('#info').close()
// what people on Grounds call them
const called = n => (n + ' | ' + (NICK[n] || '')).toLowerCase(), plain = s => s.toLowerCase().replace(/['’.]/g, '').replace(/[-/&,()]+/g, ' ').replace(/^the /, '').replace(/\s+/g, ' ').trim()
// how well a name answers what was typed: whole name, start of a name, start of a word, every word somewhere; 0 is no
const fits = (n, q) => { let m = 0; called(n).split(' | ').forEach((k, i) => { k = plain(k); const own = i ? 0 : .5, w = k.split(' '); let v = 0; if (k === q) v = 9; else if (k.startsWith(q)) v = 7; else if ((' ' + k).includes(' ' + q)) v = 5; else if (/[\u4e00-\u9fff]/.test(q) ? k.includes(q) : q.length > 2 && k.includes(q)) v = 3; else if (q.includes(' ') && q.split(' ').every(t => w.some(x => x.startsWith(t)))) v = 4; if (v) m = Math.max(m, v + own) }); return m }
const labelFor = o => (lang === 'zh' && ZH[o.n] || o.n) + (o.room ? ' ' + o.room : '')
function search(q) {
  if (!q) return []
  // Keep buildings and aliases as before. A room number can have more than
  // one answer (Chemistry 402 and Wilson 402, for instance).
  const results = names.map(o => [fits(o.n, q), o]).filter(([rank]) => rank)
  const match = q.match(/^(.*?)(?:room |教室 *)?([a-z]?\d{3,4})$/i)
  if (match) {
    const prefix = match[1].trim(), room = match[2].toUpperCase()
    for (const b of inside.all) {
      if (!b.halls?.some(h => h.room === room)) continue
      const rank = prefix ? fits(b.name, prefix) : 1
      if (!rank) continue
      const place = names.find(o => o.n === b.name)
      if (place) results.push([10 + rank, { ...place, b, room }])
    }
  }
  const out = []
  for (const [, o] of results.sort((a, b) => b[0] - a[0] || b[1].a - a[1].a)) {
    if (out.some(p => p.room === o.room && p.n.replace(/^The /, '') === o.n.replace(/^The /, '') && Math.hypot(p.x - o.x, p.y - o.y) < 60)) continue
    out.push(o)
    if (out.length === 7) break
  }
  return out
}
let sel = 0
const hits = () => {
  const q = $('#q').value.trim(), H = $('#hits')
  picked = null
  inside?.refresh()
  H.hidden = !q
  H.replaceChildren()
  if (!q) return
  const results = search(plain(q))
  sel = Math.min(sel, Math.max(0, results.length - 1))
  if (!results.length) H.append(Object.assign(document.createElement('p'), { textContent: S.none }))
  results.forEach((o, i) => {
    const li = document.createElement('li'), button = document.createElement('button')
    button.textContent = labelFor(o)
    button.classList.toggle('on', i === sel)
    button.onclick = () => {
      $('#q').value = labelFor(o)
      H.hidden = true
      $('#q').blur()
      picked = o
      goto(o)
      inside.refresh(true)
    }
    li.append(button)
    H.append(li)
  })
  H.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
}
$('#q').oninput = () => { sel = 0; hits() }; $('#q').onkeydown = e => { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'ArrowDown') { sel++; hits(); e.preventDefault() } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); hits(); e.preventDefault() } else if (e.key === 'Enter') { if ($('#hits').hidden) hits(); $('#hits .on')?.click() } else if (e.key === 'Escape') { $('#q').value = ''; hits(); $('#q').blur() } }
addEventListener('keydown', e => {
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || $('#info').open) return
  if (e.target === $('#time') && e.code.startsWith('Arrow')) return
  if (e.target.matches?.('input,button') && e.code === 'Space') return
  keys.add(e.code)
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', () => { keys.clear(); resetStick() })
const cv = renderer.domElement; let move = null; cv.addEventListener('pointerdown', () => { fly = null; $('#hits').hidden = true; document.activeElement?.blur?.() }); cv.addEventListener('wheel', () => fly = null, { passive: true })
const fov = () => { const b = inside?.on ? 66 : 62; return cam.aspect >= 1 ? b : Math.min(84, Math.max(b, 2 * Math.atan(Math.tan(25 * Math.PI / 180) / cam.aspect) * 180 / Math.PI)) }
let fadeTimer, transition = 0
// A cover while the place changes. wait: what must be ready first; it lifts when the picture runs evenly again
function soft(f, wait, name = '') {
  const id = ++transition, d = $('#fade'), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  clearTimeout(fadeTimer); d.textContent = ''
  if (qs.has('shot')) { d.classList.remove('on'); return f() }
  const ready = wait?.(); if (still && !ready) { d.classList.remove('on'); return f() }
  d.classList.add('on')
  const go = () => {
    if (id !== transition) return
    try { f() } finally { let even = 0, n = 0, t = performance.now(); requestAnimationFrame(function look(q) { if (id !== transition) return; even = q - t < 50 ? even + 1 : 0; t = q; if (even > 2 || ++n > 30) { d.classList.remove('on'); d.textContent = '' } else requestAnimationFrame(look) }) }
  }
  fadeTimer = setTimeout(async () => { if (ready) { const s = setTimeout(() => { if (id === transition) d.textContent = name }, 200); await ready; clearTimeout(s) } go() }, 170)
}
const hush = () => { const b = $('#sound'); b.hidden = !ear; if (!ear) return; b.setAttribute('aria-pressed', ear.on); b.setAttribute('aria-label', S.sound); b.title = S.sound }; $('#sound').onclick = () => { ear.toggle(); hush() }
const hinted = new Set()
let hintT
function notice(message, delay = 3200) {
  if (qs.has('shot')) return
  const el = $('#hint')
  el.textContent = message
  el.classList.add('on')
  clearTimeout(hintT)
  hintT = setTimeout(() => el.classList.remove('on'), delay)
}
function hint(k) {
  if (hinted.has(k)) return
  hinted.add(k)
  notice(S.hints[(k === 'in' ? 2 : 0) + (phone ? 1 : 0)], 9000)
}
const st = $('#stick'), sm = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.x) / r.width * 2 - 1, y = (e.clientY - r.y) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; st.firstElementChild.style.transform = `translate(${stick.x * 36}px,${stick.y * 36}px)` }; st.onpointerdown = e => { st.setPointerCapture(e.pointerId); sm(e) }; st.onpointermove = e => st.hasPointerCapture(e.pointerId) && sm(e); st.onpointerup = st.onpointercancel = st.onlostpointercapture = resetStick
function resetStick() { stick.x = stick.y = 0; st.firstElementChild.style.transform = '' }
let picked = null, tag; const v3 = new T.Vector3(); function label() { if (!tag) { tag = document.createElement('span'); $('#labels').append(tag) } const o = picked; if (!o || inside?.on) { tag.style.opacity = 0; return } v3.set(o.x, o.h + 4, -o.y).project(cam); tag.textContent = labelFor(o); tag.style.opacity = v3.z < 1 && cam.position.distanceTo(new T.Vector3(o.x, o.h, -o.y)) < 700 ? 1 : 0; tag.style.transform = `translate(-50%,-100%) translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px)` }
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; if (mode === 'walk') cam.fov = fov(); cam.updateProjectionMatrix() } addEventListener('resize', size); size()
// frame
// one step on foot: what the keys, the wheel or the path ask for, and what the walls, trunks and furniture allow
const walker = gait(matchMedia('(prefers-reduced-motion: reduce)').matches); let me = null; const at0 = { x: 1e9, z: 0, foot: 0 }
const under = (x, z, foot) => inside.on ? inside.footing(x, z, foot) : me.floor(x, z, foot, G.walk(x, z)), girth = () => inside.on ? .22 : .34
function stride(dt, now, led, ax, az) {
  const p = cam.position, r = girth(); let dx = vel.x * dt, dz = vel.y * dt; if (led) { dx = p.x - ax; dz = p.z - az; p.x = ax; p.z = az; vel.set(0, 0) }
  if (Math.hypot(p.x - at0.x, p.z - at0.z) > .02 || Math.abs(p.y - eye - at0.foot) > 2.5) { at0.x = p.x; at0.z = p.z; at0.foot = p.y - eye; me.look(p.x, at0.foot, p.z, now, true); at0.foot = under(p.x, p.z, at0.foot); if (me.depth(p.x, p.z, at0.foot, r) > .02) me.settle(at0, r, under, now) }   // put down somewhere new
  const x0 = at0.x, z0 = at0.z, want = Math.hypot(dx, dz); if (want > 1e-5) me.go(at0, dx, dz, r, under, now); const got = Math.hypot(at0.x - x0, at0.z - z0)
  if (!led && dt > 0) { const k = Math.min(1, dt * 12); vel.x += ((at0.x - x0) / dt - vel.x) * k; vel.y += ((at0.z - z0) / dt - vel.y) * k }
  p.x = at0.x; p.z = at0.z
  if (led) move.progress(dt)
  const w = dt > 0 ? got / dt : 0; p.y += (at0.foot + eye - p.y) * Math.min(1, dt * (10 + w * 1.5)); return got
}
function onfoot(dt, now) { walker.off(cam); const turn = (keys.has('ArrowLeft') || keys.has('KeyQ') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyE') ? 1 : 0); move.look(dt, turn); const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y, s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + stick.x, ax = cam.position.x, az = cam.position.z, ex = move.step(dt, f || s), hx = ex === null ? 0 : ex, run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : .5 * T.MathUtils.clamp(Math.hypot(stick.x, stick.y) * 5 - 4, 0, 1); walker.ask(dt, s, f, run, yaw, vel, hx); walker.went(dt, stride(dt, now, ex === null, ax, az), yaw, vel); walker.pose(cam, dt, yaw, pitch) }
// which floor is underfoot, and so which one mirrors the room
let polish = 0, polishY = 0; function glassy() { const P = inside.P, on = mode === 'walk' && P; let y = polishY, want = 0; if (on) { const f = cam.position.y - eye - P.z, l = P.lv(P.nf(f)); if (Math.abs(l - f) < .3) { y = P.z + l; want = 1 } } if (Math.abs(y - polishY) > .01) { polish = 0; polishY = y } polish = qs.has('shot') ? want : polish + (want - polish) * .12; return { root: inside.root, y: polishY, show: polish } }
// How finely to draw: only the time between two pictures tells. Most of them late for a second, or many for two: a step coarser. Five quiet seconds: a step finer. A step that failed is left alone, each time for longer. True as long as there is still a coarser step to go to
const STEP = [.5, .58, .66, .76, .87, 1], dots = k => k * k * cv.width * cv.height; let seen = -60, late = 0, good = 0, bad = 0, failed = 9, failedAt = 0, wait = 12e3; const draw_ = k => { lens.scale = k; seen = -20; late = good = bad = 0 }; if (!phone && !qs.has('shot')) draw_(+qs.get('res') || (STEP.findLast(k => k * k * innerWidth * innerHeight * dpr * dpr < 2e6) ?? .5))
function pace(ms) { if (phone || qs.has('res') || !lens.taa || !lens.shade) return false; if (document.hidden || ms > 260 || ms <= 0) return true; const i = Math.max(0, STEP.findIndex(v => v >= lens.scale - .02)); if (++seen <= 0) return true; if (ms > 20.5) late++; if (seen < 80) return i > 0 || late < 40
  const l = late / seen, t = performance.now(); seen = late = 0; if (t - failedAt > wait) failed = 9
  if (l > .2) { good = 0; if (++bad >= 2 || l > .6) { if (!i) return false; wait = t - failedAt < 4 * wait ? Math.min(6e5, wait * 2) : 12e3; failed = i; failedAt = t; draw_(STEP[i - 1]) } } else { bad = 0; if (l < .04) { if (++good >= 4 && i < STEP.length - 1 && i + 1 < failed && dots(STEP[i + 1]) < 3.3e6) draw_(STEP[i + 1]) } else good = 0 } return true }
let prev = 0, slow = 0, tr, gr, suits, folk = null, ear = null, kerb = null; function frame(now) {
  const ms_ = now - prev, dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; U.time.value = now / 1000; if (st.hidden !== !(phone && mode === 'walk')) { st.hidden = !st.hidden; stick.x = stick.y = 0; st.firstElementChild.style.transform = '' }
  if (fly) { fly.t = Math.min(1, fly.t + dt / fly.T); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, e); cam.position.y += Math.sin(e * Math.PI) * Math.min(90, fly.a.distanceTo(fly.b) * .12); orbit.target.lerpVectors(fly.c, fly.d, e); if (fly.t >= 1) fly = null }
  if (move.tween(dt)) cam.updateProjectionMatrix(); else if (mode === 'orbit') { orbit.update(); if (!inside.on) orbit.target.y = Math.max(orbit.target.y, G.at(orbit.target.x, orbit.target.z)); const g = inside.on ? -1e9 : G.at(cam.position.x, cam.position.z) + 1.2; if (cam.position.y < g) cam.position.y = g }
  else onfoot(dt, now)
  U.cam.value.copy(cam.position); sky.position.copy(cam.position); const high = Math.max(0, cam.position.y - G.at(cam.position.x, cam.position.z)); cam.near = inside.on && mode === 'walk' ? .08 : T.MathUtils.clamp(high * .02, .12, 4); cam.updateProjectionMatrix(); gr.visible = high < 28 && !inside.on; if (gr.visible) pave.update(cam.position.x, cam.position.z); if (sward) sward.visible = high < 5 && !inside.on; inside.tick(); LAMP.lmX.value.w = inside.on ? 0 : U.night.value * 1.7; scene.fog.color.copy(sky.material.uniforms.hor.value).lerp(sky.material.uniforms.zen.value, .08 * (1 - Math.min(1, high / 200))).multiplyScalar(1 + .22 * (1 - Math.min(1, U.night.value))); scene.fog.near = 120 + high * 2; scene.fog.far = 2900 + high * 2.2; tr.userData.update(cam.position); suits.userData.update(cam.position, qs.has('shot'), slow > 3); if (kerb?.userData.update(dt, now / 1000, cam, orbit.target, hour, U.night.value, inside.on, mode === 'walk')) me.forget(); folk?.userData.update(dt, now / 1000, { high, cam }, mode === 'walk' ? cam.position : orbit.target, hour, sunDir, U.night.value, inside.on || slow > 30); if (ear) { const crowd = folk?.visible ? folk.S.reduce((n, p) => n + (p.on && Math.hypot(p.x - cam.position.x, p.z - cam.position.z) < 28 ? 1 : 0), 0) : 0; ear.tick(now, { x: cam.position.x, z: cam.position.z, high, walking: mode === 'walk', inside: inside.on ? inside.P?.use || 'room' : null, night: U.night.value, crowd, heel: walker.n, force: walker.force }) } shadows(); label(); skylight(now); rooms(renderer, inside, scene, cam, dt * 1000); lens.render(inside.on ? glassy() : null)
  if (!qs.has('shot')) { slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5); if (qs.has('res') || pace(ms_)) { if (slow > 90) slow = 30 } else if (slow > 25 && lens.shade && dpr <= 1.3) { lens.shade = false; slow = 0 } else if (slow > 25 && lens.mirror && inside.on) { lens.mirror = false; slow = 0 } else if (slow > 40 && dpr > .8) { dpr = Math.max(.8, dpr * .8); renderer.setPixelRatio(dpr); size(); slow = 0 } }
}
async function start() {
  text()
  let done = 0
  const step = p => p.then(v => { bar(++done / 11); return v })
  const bare = qs.has('nohero')
  const optional = async p => {
    try { return await p } catch (e) { console.warn(e); return null }
  }
  const model = name => bare ? null : optional(unzip('./models/' + name + '.z'))
  const lawn = model('lawn'), statues = model('statues'), aviator = model('aviator')
  const terrainGrid = asset('./data/terrain.json'), stadiumGrid = asset('./data/stadium.json')
  const [D, m, h, sm, sb, ED, MS, DR] = await Promise.all([
    asset('./data/campus.json'), terrainGrid, unzip('./data/terrain.z', terrainGrid),
    stadiumGrid, unzip('./data/stadium.z', stadiumGrid), asset('./data/edges.json'),
    asset('./data/masses.json'), asset('./data/dress.json')
  ].map(step))
  await new Promise(r => setTimeout(r))
  G = new Ground(m, heights(h, m.nx, m.ny)); const stands = L.calm(sm, sb); G.grade(D); G.seat(sm, stands); const ter = terrain(G, D); land = ter.userData.land; block = footprint(D); const lp = lamps(G, D, solid); bulbs = lp.userData.bulb; const hz = horizon(G); scene.add(ter, rds = roads(G, D, solid), hz); hz.updateMatrixWorld(); const W2 = m.nx * m.step, H2 = m.ny * m.step; G.edge = (x, z) => { if (x > m.x0 && x < m.x0 + W2 && -z > m.y0 && -z < m.y0 + H2) return G.at(x, z) - .1; const f = Math.max(Math.abs(x - m.x0 - W2 / 2) / W2 * 2, Math.abs(-z - m.y0 - H2 / 2) / H2 * 2); return T.MathUtils.lerp(G.at(x, z), 5, Math.min(1, (f - 1) / .5)) - .6 }; { const t = []; for (let i = 0; i < D.t.length; i += 4) if (Math.hypot(D.t[i] / 10 - 168.9, D.t[i + 1] / 10 - 31.7) > 13.5) { const k = Math.hypot(D.t[i] / 10 + 693.5, D.t[i + 1] / 10 + 787.5) < 3 ? i - 4 : i; t.push(D.t[k], D.t[k + 1], D.t[k + 2], D.t[k + 3]) }   // the survey took a goal post for a tree
    D.t = rooted(t, D, solid) } D.nReal = D.t.length / 4; G.stems = D.t; D.t = D.t.concat(woods(G, D)); extraTex(G, D, lp.userData.L); scene.add(lp, edges(G, D, ED, block, solid)); bar(.7); await new Promise(r => setTimeout(r)); let hero = null
  if (await lawn) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const mesh = await optional(loader.parseAsync(await lawn, ''))
    if (mesh) {
      hero = L.dress(mesh.scene, 127.27)
      scene.add(hero, L.northSteps(L.heroMaterials().stone))
      if (await statues) {
        const group = await optional(loader.parseAsync(await statues, ''))
        if (group) scene.add(L.statues(group.scene, G, L.heroMaterials().stone))
      }
    }
  }
  if (await aviator) {
    const monument = await optional(L.aviator(new GLTFLoader(), G, aviator))
    if (monument) scene.add(monument)
  }
  const b = buildings(G, D, !!hero, (n, ...a) => gone.test(n) || L.skip(n, ...a), own, MS, DR); names = b.names; names.push({ n: 'Scott Stadium', x: -620, y: -820, h: 0, a: 9000 }, ...SPOTS.map(([n, x, y, a = 900]) => ({ n, x, y, h: G.at(x, -y) + 6, a, spot: true }))); const white = L.heroMaterials()['white paint']; G.field = sm.field; scene.add(b.grp, suits = wardrobe(G, D, b.suits, phone, b.worn), halls(G, b.bodies, white), L.oldCabell(G, white), L.chapel(G, white), L.amphitheater(G), L.memorial(G), hero ? L.backs(white) : new T.Group(), hero ? (walkway = colonnade(white)) : new T.Group(), L.pitches(G, D), L.stadium(sm, stands)); deepen(suits, G); bar(.85)
  { // the Rotunda is lit from the ground after dark: two floods for the front, four for the drum and the dome, and small ones at the feet of the columns
    const F = (x, y, z, tx, ty, tz, p, r, cos = .5, top = 0) => { const g = Math.max(z, G.at(x, -y) + .35), d = new T.Vector3(tx - x, tz - g, -(ty - y)).normalize(); hang(x, g, -y, p, r, { k: 2, bay: top, c: [d.x, d.y, d.z, cos] }) }
    if (hero) { for (const s of [-1, 1]) { F(s * 8, -36, 0, s * 1.5, -19, 11, 150, 42, .80); F(s * 21, -13, 0, 0, 0, 15, 170, 38, .66); F(s * 19, 17, 0, 0, 0, 14, 150, 38, .66) } for (const x of [-4.2, 4.2]) F(x, -18.2, 3, x, -12.2, 9, 26, 15, .05, 12.2) }
    const e = 1400; light(-e, -e, e * 2) } await new Promise(r => setTimeout(r)); pave = paving(renderer, [rds, ...(walkway ? [walkway] : [])]); skins(renderer, phone); gr = grass(G, land, phone ? 60000 : 170000, 34, pave); grassMat = gr.material; scene.add(gr); scene.add(kerb = kerbside(G, D, solid, phone, renderer)); if (!phone) { sward = grass(G, land, 62000, 7, pave, true); scene.add(sward) } if (!qs.has('shot')) { ear = sound({ m, D, phone }); hush(); for (const k of ['pointerup', 'keydown', 'click']) addEventListener(k, () => ear.touch(mode === 'walk' || inside?.on), true) } if (!qs.has('shot') || qs.has('people')) scene.add(folk = people(G, D, solid, U, phone)); if (folk) folk.walker = now => mode === 'walk' && !inside.on ? visitor(at0.x, cam.position.y - walker.up() - eye, at0.z, yaw, pitch, eye, walker, now) : null; tr = trees(renderer, G, D, phone ? 60 : 200, phone ? 70 : 130); far = tr.userData.far; scene.add(tr); if (!Number.isFinite(hour)) hour = 15.6
  if (!qs.has('shot')) hour = T.MathUtils.clamp(hour, +$('#time').min, +$('#time').max)
  $('#time').value = hour; renderer.localClippingEnabled = true; move = nav({ cam, scene, cv, G, solid, body: () => me, foot: () => at0.foot, inside: () => inside, mode: () => mode, yaw: () => yaw, pitch: () => pitch, set: (y, p) => { yaw = y; pitch = p }, touch: matchMedia('(pointer:coarse)').matches, shot: qs.has('shot'), at: (x, y, h) => inside.at(x, y, h), moved: () => $('#hint').classList.remove('on'), message: key => notice(S[key]), tapNear: b => { if (inside.near !== b) return false; soft(() => inside.enter(b), () => inside.ready(b), inside.title(b)); return true }, pick: b => { picked = b && { n: b.name?.replace('Pavillion', 'Pavilion') || '', x: b.x, y: b.y, h: b.z + (b.floors || 2) * (b.H || 4), a: b.a || 400, b }; inside.refresh(true) } }); me = body({ root: () => inside.on ? inside.root : scene, stems: () => inside.on ? null : G.stems, cells: (...a) => inside.on ? inside.cells(...a) : kerb?.userData.cells(...a) }); for (const o of [ter, hz, gr, tr, sky]) o.userData.pass = 1; inside = visits({ renderer, scene, cam, orbit, G, U, names, $, all: b.all, lang: () => lang, hour: () => hour, kl: () => hemi, sunDir: () => sunDir, sun, mode: () => mode, set: m => { mode = m }, look: (y, p) => { yaw = y; pitch = p; move.sync() }, yaw: () => yaw, fov, soft, hint, stopMotion, get nav() { return move }, body: () => me, setMode, picked: () => picked, solid, text }); setTime(hour); bar(1)
  const c = qs.get('cam')?.split(',').map(s => s.trim() ? Number(s) : NaN)
  const index = Number(qs.get('place'))
  if (c?.length === 6 && c.every(v => Number.isFinite(v) && Math.abs(v) < 1e5) && c.slice(0, 3).some((v, i) => v !== c[i + 3])) { orbit.maxPolarAngle = 3; go(c.slice(0, 3), c.slice(3), true) } else place(Number.isInteger(index) && PLACES[index] ? index : 0, true); if (qs.has('walk')) setMode('walk'); skylight(performance.now()); envOld = true; await lens.ready(); renderer.setAnimationLoop(frame); setTimeout(() => $('#load').classList.add('off'), 250); try { sessionStorage.removeItem('again') } catch { } window.__uva = { door: (b, room) => new Promise(r => soft(() => { inside.enter(b, 0, undefined, room); r() }, () => inside.ready(b, room), inside.title(b))), Ray: T.Ray, onfoot, look: (a, p = 0) => { yaw = a; pitch = p; move.sync() }, scene, inside, body: me, stride: (dt, now, x, z) => { vel.set(x, z); stride(dt, now, false) }, keys, nav: move, frame, step: (p, t, h, ms) => { renderer.setAnimationLoop(null); fly = null; if (h !== undefined && Math.abs(h - hour) > 1e-4) setTime(h); cam.position.set(...p); orbit.target.set(...t); frame(ms) }, cam, orbit, renderer, setTime, setMode, go, G, names, goto, solid, get folk() { return folk }, get kerb() { return kerb }, get ear() { return ear }, get mode() { return mode } }
}
start().catch(e => { console.error(e); failed(S.unavailable) })
}
