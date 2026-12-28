"""Scott Stadium straight from the lidar surface: one-metre heights inside the OSM outline, trees and people removed, field flattened."""
import json, sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent; d = np.load(sys.argv[1]); t, g = d["top"], d["ground"]
S = [a for a in json.load(open(R/"campus/data/ways.json"))["areas"] if a["n"] == "Scott Stadium"][0]["p"]; xs, ys = zip(*S)
x0, x1, y0, y1 = int(min(xs))-2, int(max(xs))+3, int(min(ys))-2, int(max(ys))+3
z, gg = (np.nan_to_num(a[y0+1500:y1+1500, x0+1250:x1+1250], nan=-21.) for a in (t, g))
def med(z, k):
    p = np.pad(z, k//2, "edge"); return np.median(np.stack([p[i:i+z.shape[0], j:j+z.shape[1]] for i in range(k) for j in range(k)]), 0)
Y, X = np.mgrid[y0:y1, x0:x1]; field = np.median(z[(abs(X+622) < 12) & (abs(Y+822) < 12)])
z = np.where(z-med(z, 11) > 2.6, med(z, 11), z); m = med(z, 5); z = np.where(abs(z-m) > .55, m, z)
hill = (X < -684.5) & ((X+683.7)*-46-(Y+765)*-23.8 > 25) & (Y > -831+(X+730)*.889+1.5); z = np.where(hill, med(gg, 3), z)      # the grass bank at the north end
play = abs(z-field) < 1.3; seen = np.zeros_like(play); q = [(int(-822-y0), int(-622-x0))]                  # flood fill from the middle of the field
while q:
    j, i = q.pop()
    if 0 <= j < z.shape[0] and 0 <= i < z.shape[1] and play[j, i] and not seen[j, i]: seen[j, i] = True; q += [(j+1, i), (j-1, i), (j, i+1), (j, i-1)]
for _ in range(4): s = np.pad(seen, 1); seen = (sum(s[1+a:s.shape[0]-1+a, 1+b:s.shape[1]-1+b].astype(int) for a in (-1,0,1) for b in (-1,0,1)) >= 5)
z = np.where(seen, field, z); w = np.zeros_like(z); a = np.zeros_like(z); p = np.pad(z, 4, "edge")
for i in range(9):                                                                                     # smooth the seats, keep the walls between decks
    for j in range(9): q = p[i:i+z.shape[0], j:j+z.shape[1]]; k = np.exp(-((q-z)/.9)**2-((i-4)**2+(j-4)**2)/10); w += k; a += k*q
z = np.where(seen | hill, z, a/w); im = Image.new("L", (x1-x0, y1-y0)); ImageDraw.Draw(im).polygon([(a-x0, b-y0) for a, b in S], fill=1)
np.where(np.array(im) > 0, np.clip((z+60)*100, 0, 65534), 65535).astype("<u2").tofile(R/"web/public/data/stadium.bin")
json.dump(dict(x0=x0, y0=y0, nx=x1-x0, ny=y1-y0, field=round(float(field), 2)), open(R/"web/public/data/stadium.json", "w")); print("field", field, "cells", seen.sum(), "range", z.min(), z.max())
gy, gx = np.gradient(z); n = 1/np.sqrt(gx**2+gy**2+1); l = np.clip((-gx*-.5-gy*.5+.7)*n, 0, 1); Image.fromarray((l*200+seen*50).astype("u1")[::-1]).resize(((x1-x0)*3, (y1-y0)*3), 0).save(sys.argv[2])
