// A body to walk with: an upright cylinder that meets the very triangles on screen, slides along them, and steps up onto anything lower than a knee.
import * as T from 'three'
const { min, max, abs, hypot, floor, ceil } = Math, RUN = 32, REACH = 3.6, HEAD = 1.8
export const KNEE = .43
const V = new T.Vector3(), M = new T.Matrix4(), B = new T.Box3(), Q = new T.Box3()
// boxes round runs of triangles, in the mesh's own space, made the first time somebody comes near it
function runs(g) {
  if (g.runs32) return g.runs32; const p = g.attributes.position, ix = g.index?.array, N = floor((ix ? ix.length : p.count) / 3), b = new Float32Array(ceil(N / RUN) * 6)
  for (let c = 0; c * RUN < N; c++) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let k = c * RUN * 3, e = min(N, (c + 1) * RUN) * 3; k < e; k++) { const i = ix ? ix[k] : k, x = p.getX(i), y = p.getY(i), z = p.getZ(i); x0 = min(x0, x); y0 = min(y0, y); z0 = min(z0, z); x1 = max(x1, x); y1 = max(y1, y); z1 = max(z1, z) } b.set([x0, y0, z0, x1, y1, z1], c * 6) }
  return g.runs32 = b
}
export function body(X) {
  const me = {}, C = new T.Vector3(1e9, 0, 0); let tris = new Float32Array(9 * 4096), n = 0, root = null, age = 0, stems = null
  function take(g, m) {
    const b = runs(g), p = g.attributes.position, ix = g.index?.array, N = floor((ix ? ix.length : p.count) / 3), L = Q.copy(B).applyMatrix4(M.copy(m).invert())
    for (let c = 0; c * 6 < b.length; c++) { const o = c * 6; if (b[o] > L.max.x || b[o + 3] < L.min.x || b[o + 1] > L.max.y || b[o + 4] < L.min.y || b[o + 2] > L.max.z || b[o + 5] < L.min.z) continue
      for (let t = c * RUN, e = min(N, t + RUN); t < e; t++) { if (n * 9 + 9 > tris.length) { const w = new Float32Array(tris.length * 2); w.set(tris); tris = w } const o = n * 9; for (let k = 0; k < 3; k++) { V.fromBufferAttribute(p, ix ? ix[t * 3 + k] : t * 3 + k).applyMatrix4(m); tris[o + k * 3] = V.x; tris[o + k * 3 + 1] = V.y; tris[o + k * 3 + 2] = V.z }
        const q = tris; if (max(q[o], q[o + 3], q[o + 6]) < B.min.x || min(q[o], q[o + 3], q[o + 6]) > B.max.x || max(q[o + 2], q[o + 5], q[o + 8]) < B.min.z || min(q[o + 2], q[o + 5], q[o + 8]) > B.max.z || max(q[o + 1], q[o + 4], q[o + 7]) < B.min.y || min(q[o + 1], q[o + 4], q[o + 7]) > B.max.y) continue; n++ } } }
  const one = new T.Matrix4(), both = new T.Matrix4()
  function see(o) {
    if (!o.visible || o.userData.pass) return; if (o.isMesh && o.geometry.attributes.position && !o.material.alphaTest && !o.isSprite) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox()
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); both.multiplyMatrices(o.matrixWorld, one); if (Q.copy(g.boundingBox).applyMatrix4(both).intersectsBox(B)) take(g, both) } } else if (Q.copy(g.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(B)) take(g, o.matrixWorld) }
    for (const c of o.children) see(c) }
  // everything solid within reach, gathered again as the walker moves on or the scenery changes
  me.look = (x, y, z, now, force) => { const r = X.root(); if (!force && r === root && hypot(x - C.x, z - C.z) < 1.4 && abs(y - C.y) < .5 && now - age < 700) return; root = r; age = now; C.set(x, y, z); n = 0; B.min.set(x - REACH, y - 1.5, z - REACH); B.max.set(x + REACH, y + 3, z + REACH); see(r)
    stems = []; const t = X.stems(); if (t) for (let i = 0; i < t.length; i += 4) { const a = t[i] / 10 - x, b = -t[i + 1] / 10 - z; if (abs(a) < REACH && abs(b) < REACH) stems.push(a + x, b + z, min(.5, max(.12, t[i + 2] / 10 * .019))) } }
  const poly = new Float64Array(16), out = [0, 0, 0]
  // how deep a circle at (x, z) reaches into what stands between knee and head, and the way out
  function deepest(x, z, foot, r) {
    let best = 0; const lo = foot + KNEE, hi = foot + HEAD, q = tris
    const push = (d, dx, dz) => { if (d > best) { best = d; out[0] = dx; out[1] = dz } }
    for (let i = 0, o = 0; i < n; i++, o += 9) {
      if (min(q[o], q[o + 3], q[o + 6]) > x + r || max(q[o], q[o + 3], q[o + 6]) < x - r || min(q[o + 2], q[o + 5], q[o + 8]) > z + r || max(q[o + 2], q[o + 5], q[o + 8]) < z - r || min(q[o + 1], q[o + 4], q[o + 7]) > hi || max(q[o + 1], q[o + 4], q[o + 7]) < lo) continue
      let m = 0; for (let k = 0; k < 3; k++) { const a = o + k * 3, b = o + (k + 1) % 3 * 3, ya = q[a + 1], yb = q[b + 1]; if (ya >= lo && ya <= hi) { poly[m++] = q[a]; poly[m++] = q[a + 2] } const cut = h => { const t = (h - ya) / (yb - ya); poly[m++] = q[a] + (q[b] - q[a]) * t; poly[m++] = q[a + 2] + (q[b + 2] - q[a + 2]) * t }, L = (ya - lo) * (yb - lo) < 0, H = (ya - hi) * (yb - hi) < 0; if (L && H) { if (ya < yb) { cut(lo); cut(hi) } else { cut(hi); cut(lo) } } else if (L) cut(lo); else if (H) cut(hi) }
      if (!m) continue; let d2 = 1e9, px = 0, pz = 0, inn = m > 4, sg = 0; for (let k = 0; k < m; k += 2) { const ax = poly[k], az = poly[k + 1], bx = poly[(k + 2) % m], bz = poly[(k + 3) % m], ex = bx - ax, ez = bz - az, l = ex * ex + ez * ez, t = l ? max(0, min(1, ((x - ax) * ex + (z - az) * ez) / l)) : 0, cx = ax + ex * t, cz = az + ez * t, d = (x - cx) ** 2 + (z - cz) ** 2; if (d < d2) { d2 = d; px = cx; pz = cz } const w = ex * (z - az) - ez * (x - ax); if (abs(w) > 1e-9) { if (!sg) sg = w > 0 ? 1 : -1; else if (sg * w < 0) inn = false } }
      if (inn) { let area = 0; for (let k = 0; k < m; k += 2) area += poly[k] * poly[(k + 3) % m] - poly[(k + 2) % m] * poly[k + 1]; if (abs(area) < 1e-5) inn = false }
      const d = Math.sqrt(d2); if (inn) push(r + d, (px - x) / (d || 1), (pz - z) / (d || 1)); else if (d < r) push(r - d, d ? (x - px) / d : 1, d ? (z - pz) / d : 0) }
    for (let i = 0; i < stems.length; i += 3) { const dx = x - stems[i], dz = z - stems[i + 1], d = hypot(dx, dz), R = r + stems[i + 2]; if (d < R) push(R - d, d ? dx / d : 1, d ? dz / d : 0) }
    X.cells?.(x, z, foot, r, push); return best
  }
  me.depth = (x, z, foot, r) => deepest(x, z, foot, r)
  // the highest thing underfoot that one can step onto
  me.floor = (x, z, foot, base) => { let h = base; const q = tris; for (let i = 0, o = 0; i < n; i++, o += 9) { const ax = q[o], az = q[o + 2], bx = q[o + 3], bz = q[o + 5], cx = q[o + 6], cz = q[o + 8]; if (min(ax, bx, cx) > x || max(ax, bx, cx) < x || min(az, bz, cz) > z || max(az, bz, cz) < z) continue; const D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (abs(D) < 1e-7) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * q[o + 1] + v * q[o + 4] + (1 - u - v) * q[o + 7]; if (y > h && y <= foot + KNEE) { const ux = bx - ax, uy = q[o + 4] - q[o + 1], uz = bz - az, vx = cx - ax, vy = q[o + 7] - q[o + 1], vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (abs(ny) > .6 * Math.sqrt(nx * nx + ny * ny + nz * nz)) h = y } } return h }
  // slide from (x, z) by (dx, dz); s = { x, z, foot }
  me.go = (s, dx, dz, r, ground, now) => {
    const l = hypot(dx, dz), k = max(1, ceil(l / .12)); dx /= k; dz /= k
    for (let i = 0; i < k; i++) { me.look(s.x, s.foot, s.z, now); const was = deepest(s.x, s.z, s.foot, r); let x = s.x + dx, z = s.z + dz, d = 0; for (let t = 0; t < 7; t++) { d = deepest(x, z, s.foot, r); if (d < .002) break; x += out[0] * (d + .001); z += out[1] * (d + .001) }
      if (d > .012 && d >= was - .001 || hypot(x - s.x, z - s.z) > hypot(dx, dz) + .06 && was < .012) break
      const f = ground(x, z, s.foot); if (deepest(x, z, f, r) > .02 && f > s.foot + .02) break; s.x = x; s.z = z; s.foot = f }
    return s }
  // for finding a way: is there room at (x, z)? Answers are kept on an eighth-metre grid, from triangles gathered four metres at a time
  let tiles = new Map(), room = new Map(), of = null
  const within = (x, z, foot, f) => { if (of !== X.root() || room.size > 4e5) { of = X.root(); tiles = new Map(); room = new Map() } const a = Math.round(x / 4), b = Math.round(z / 4), c = Math.round(foot), k = a + ',' + b + ',' + c, was = [tris, n, stems, root, age, C.x, C.y, C.z]; let t = tiles.get(k); if (!t) { tris = new Float32Array(9 * 2048); me.look(a * 4, c, b * 4, 0, true); tiles.set(k, t = [tris.slice(0, n * 9), n, stems]) } [tris, n, stems] = t; const r = f(); [tris, n, stems, root, age] = was; C.set(was[5], was[6], was[7]); return r }
  me.room = (x, z, foot, r) => { const i = Math.round(x * 8), j = Math.round(z * 8), k = i + ',' + j + ',' + Math.round(foot * 8), h = of === X.root() ? room.get(k) : undefined; if (h !== undefined) return h; const v = within(i / 8, j / 8, foot, () => deepest(i / 8, j / 8, foot, r)) < .01; room.set(k, v); return v }
  // At a tight starting point the cached eighth-metre cell can straddle a wall.
  me.clearAt = (x, z, foot, r) => within(x, z, foot, () => deepest(x, z, foot, r)) < .002
  me.rise = (x, z, foot, base) => within(x, z, foot, () => me.floor(x, z, foot, base))
  me.forget = () => { of = null }
  // the nearest place with room to stand
  me.settle = (s, r, ground, now) => { for (let R = 0; R < 12; R += .3) for (let a = 0, m = R ? ceil(R * 12) : 1; a < m; a++) { const x = s.x + R * Math.cos(a / m * 6.2832), z = s.z + R * Math.sin(a / m * 6.2832); me.look(x, s.foot, z, now); const f = ground(x, z, s.foot); if (abs(f - s.foot) < 1.5 && deepest(x, z, f, r + .08) < .01) { s.x = x; s.z = z; s.foot = f; return true } } return false }
  Object.defineProperty(me, 'n', { get: () => n }); return me
}
