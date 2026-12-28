"""Garden walls, retaining walls, hedges, fences and benches from OpenStreetMap (ODbL) -> web/public/data/edges.json. Campus metres x10."""
import json,math,sys
kx=111320*math.cos(math.radians(38.03556)); ky=110990; c,s=math.cos(math.radians(23)),math.sin(math.radians(23))
def P(p):
    a=(p['lon']+78.50347)*kx-6.40; b=(p['lat']-38.03556)*ky-8.68; return a*c-b*s,a*s+b*c
W=[];B=[]
for x in json.load(open(sys.argv[1]))['elements']:
    t=x['tags']
    if x['type']=='node':
        if t.get('amenity')=='bench': B+=[round(v*10) for v in P(x)]
        continue
    k=t['barrier']
    try: h=float(t.get('height','0').split()[0])
    except ValueError: h=0
    q=[round(v*10) for p in x['geometry'] for v in P(p)]
    W.append([k,t.get('material',''),h,q])
json.dump({'w':W,'b':B},open(sys.argv[2],'w'),separators=(',',':'))
L={}
for k,m,h,q in W: L[k]=L.get(k,0)+sum(math.dist(q[i:i+2],q[i+2:i+4]) for i in range(0,len(q)-2,2))/10
print({k:round(v) for k,v in L.items()},'benches',len(B)//2)
