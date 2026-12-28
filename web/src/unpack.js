// The heavy files are gzipped ahead of time (campus/squeeze.py), because many hosts send .bin and .glb as they are.
export async function unzip(url) {
  const r = await fetch(url); if (!r.ok || /html/.test(r.headers.get('content-type'))) throw Error(url + ' ' + r.status)
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); if (h[0] !== 31 || h[1] !== 139) return b            // the host already unpacked it
  if (self.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js'), o = gunzipSync(new Uint8Array(b)); return o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength)
}
// heights: each is stored as the difference from what its west, south and south-west neighbours predict; low bytes first, then high bytes
export function heights(buf, nx, ny) {
  const e = new Uint8Array(buf), n = nx * ny, h = new Uint16Array(n)
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const z = e[k] | e[n + k] << 8, d = z >> 1 ^ -(z & 1); h[k] = d + (i ? h[k - 1] : 0) + (j ? h[k - nx] : 0) - (i && j ? h[k - nx - 1] : 0) }
  return h
}
