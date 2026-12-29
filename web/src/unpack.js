// A deployment or a weak connection can interrupt either the response or the
// body. Retry the individual file, not the whole scene and all its downloads.
export async function asset(url, read = r => r.json()) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 25000)
    try {
      const r = await fetch(url, { signal: controller.signal, cache: attempt ? 'reload' : 'default' })
      if (!r.ok || /html/i.test(r.headers.get('content-type'))) throw Error(url + ' ' + r.status)
      return await read(r)
    } catch (error) {
      if (attempt === 2) throw new Error('Could not load ' + url, { cause: error })
    } finally {
      clearTimeout(timer)
    }
    await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)))
  }
}

// The files may also have been decompressed by the host.
async function unpack(r) {
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2)
  if (h[0] !== 31 || h[1] !== 139) return b
  if (self.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js'), o = gunzipSync(new Uint8Array(b))
  return o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength)
}

export function unzip(url, grid) {
  return asset(url, async r => {
    const data = await unpack(r)
    if (grid) {
      const { nx, ny } = await grid
      if (data.byteLength !== nx * ny * 2) throw Error('Incomplete height map')
    } else {
      const view = new DataView(data)
      if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(8, true) !== data.byteLength) throw Error('Incomplete GLB')
    }
    return data
  })
}
// heights: each is stored as the difference from what its west, south and south-west neighbours predict; low bytes first, then high bytes
export function heights(buf, nx, ny) {
  const e = new Uint8Array(buf), n = nx * ny, h = new Uint16Array(n)
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const z = e[k] | e[n + k] << 8, d = z >> 1 ^ -(z & 1); h[k] = d + (i ? h[k - 1] : 0) + (j ? h[k - nx] : 0) - (i && j ? h[k - nx - 1] : 0) }
  return h
}
