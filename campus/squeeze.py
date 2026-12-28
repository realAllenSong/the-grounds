"""Packs the heavy files the page loads, and checks each one unpacks to exactly what went in: python3 campus/squeeze.py
Reads campus/data/terrain.u16 and any new web/public/{data/stadium.bin,models/*.glb}; writes .z files (gzip) and removes the unpacked copies in web/public."""
import array, glob, gzip, json, os
R = os.path.dirname(os.path.abspath(__file__)) + '/../'; W = R + 'web/public/'
def put(path, raw):
    z = gzip.compress(raw, 9, mtime=0); assert gzip.decompress(z) == raw; open(path, 'wb').write(z); print(os.path.relpath(path, R), len(raw) >> 10, 'KB ->', len(z) >> 10, 'KB')
m = json.load(open(R + 'campus/data/terrain.json')); nx, ny = m['nx'], m['ny']; a = array.array('H', open(R + 'campus/data/terrain.u16', 'rb').read()); lo = bytearray(); hi = bytearray()
for j in range(ny):
    for i in range(nx):
        k = j * nx + i; d = a[k] - (a[k-1] if i else 0) - (a[k-nx] if j else 0) + (a[k-nx-1] if i and j else 0); d = (d + 32768) % 65536 - 32768; z = d * 2 if d >= 0 else -d * 2 - 1; lo.append(z & 255); hi.append(z >> 8)
h = array.array('H', bytes(2 * nx * ny))
for j in range(ny):
    for i in range(nx):
        k = j * nx + i; z = lo[k] | hi[k] << 8; h[k] = ((z >> 1) ^ -(z & 1)) + (h[k-1] if i else 0) + (h[k-nx] if j else 0) - (h[k-nx-1] if i and j else 0) & 65535
assert h == a; put(W + 'data/terrain.z', bytes(lo + hi))
for f in [W + 'data/stadium.bin'] + glob.glob(W + 'models/*.glb'):
    if os.path.exists(f): put(f.rsplit('.', 1)[0] + '.z', open(f, 'rb').read()); os.remove(f)
