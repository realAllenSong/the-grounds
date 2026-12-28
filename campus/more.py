"""Widens the 1 m grids to take in Observatory Hill, the arena and North Grounds. Streams the public USGS point cloud node by node, keeps only the grids, and pastes the first survey's grid in where it exists."""
import io, json, os, math, sys, time, urllib.request, numpy as np, laspy
from concurrent.futures import ThreadPoolExecutor
T=os.environ.get('UVA_DATA', os.path.dirname(os.path.abspath(__file__)) + '/../data') + '/'; BASE="https://s3-us-west-2.amazonaws.com/usgs-lidar-public/VA_ChesapeakeBaySouth_2015/"
X0,X1,Y0,Y1=-1850,1250,-1500,1750; W,H=X1-X0,Y1-Y0; O0=(-1250,1250,-1500,900); C=(6.40,8.68); Z0=176.30; th=math.radians(23); c,s=math.cos(th),math.sin(th)
base=np.load(T+'campus-grid-wide.npz'); base={n:base[n] for n in base.files}
from scipy.ndimage import binary_opening, binary_dilation, distance_transform_edt as D
MISS=np.isnan(base['top']); MISS=binary_dilation(binary_opening(MISS[::5,::5],iterations=4),iterations=6); MISS=np.kron(MISS,np.ones((5,5),bool))[:H,:W]; print('missing m2',MISS.sum(),flush=True)   # the first download was a lon/lat box and cut the corners of the rotated square
la0,lo0=38.03556,-78.50347; ph=math.radians(la0); mlat=111132.92-559.82*math.cos(2*ph)+1.175*math.cos(4*ph); mlon=111412.84*math.cos(ph)-93.5*math.cos(3*ph); R=6378137.0
def get(u):
    for n in range(6):
        try: return urllib.request.urlopen(BASE+u,timeout=60).read()
        except Exception as e: err=e; time.sleep(2*(n+1))
    raise err
def plan(mx,my):
    lat=np.degrees(2*np.arctan(np.exp(np.asarray(my)/R))-math.pi/2); lon=np.degrees(np.asarray(mx)/R); e=(lon-lo0)*mlon-C[0]; n=(lat-la0)*mlat-C[1]; return e*c-n*s, e*s+n*c
ept=json.loads(get('ept.json')); b=ept['bounds']
def hits(k):
    d,x,y,_=map(int,k.split('-')); q=(b[3]-b[0])/2**d; ax,ay=b[0]+x*q,b[1]+y*q; m=np.linspace(0,q,9); g=np.meshgrid(ax+m,ay+m); X,Y=plan(g[0].ravel(),g[1].ravel())
    if q>400: return X.max()>X0 and X.min()<X1 and Y.max()>Y0 and Y.min()<Y1
    I=(X>X0)&(X<X1)&(Y>Y0)&(Y<Y1); return bool(I.any() and MISS[(Y[I]-Y0).astype(int),(X[I]-X0).astype(int)].any())
nodes,todo={},['0-0-0-0']; pool=ThreadPoolExecutor(12)
while todo:
    nxt=[]
    for r in pool.map(lambda k:json.loads(get(f'ept-hierarchy/{k}.json')),todo):
        for k,v in r.items():
            if hits(k): nxt.append(k) if v==-1 else nodes.__setitem__(k,v)
    todo=nxt
ks=[k for k,v in nodes.items() if v>0]; print('nodes',len(ks),'points',sum(nodes[k] for k in ks),flush=True)
if 'count' in sys.argv: sys.exit()
N=W*H; cnt=np.zeros(N,'i4'); gs=np.zeros(N,'f8'); top=np.full(N,-1e9,'f4'); al=np.zeros(N,'i4'); mu=np.zeros(N,'i4'); size=0
def node(k):
    raw=get(f'ept-data/{k}.laz'); l=laspy.read(io.BytesIO(raw)); x,y=plan(np.asarray(l.x),np.asarray(l.y)); z=(np.asarray(l.z)-Z0).astype('f4'); cl=np.asarray(l.classification); m=(x>X0)&(x<X1)&(y>Y0)&(y<Y1)&(cl!=7)&(cl!=18)
    return ((y[m]-Y0).astype('i4')*W+(x[m]-X0).astype('i4')),z[m],cl[m]==2,np.asarray(l.number_of_returns)[m]>1,len(raw)
t0=time.time()
for a in range(0,len(ks),48):
    for i,z,g,m,n in pool.map(node,ks[a:a+48]):
        np.add.at(cnt,i[g],1); np.add.at(gs,i[g],z[g]); np.maximum.at(top,i,z); np.add.at(al,i,1); np.add.at(mu,i[m],1); size+=n
    print(a+48,'of',len(ks),size>>20,'MB',round(time.time()-t0),'s',flush=True)
sh=lambda v:v.reshape(H,W); G=np.where(cnt>0,gs/np.maximum(cnt,1),np.nan).astype('f4'); top[top<-1e8]=np.nan; G,top,M=sh(G),sh(top),sh((mu/np.maximum(al,1)).astype('f4'))
hole=np.isnan(G); empty=sh(al)==0; ix=D(hole,return_distances=False,return_indices=True); G=G[tuple(ix)]
K=MISS&~np.isnan(top); o=base; ring=K&binary_dilation(~MISS,iterations=6); print('filled',K.sum(),'of',MISS.sum())
for A,n in ((G,'ground'),(top,'top'),(M,'multi'),(hole,'hole')): o[n][MISS]=A[MISS]
np.savez(T+'campus-grid-full.npz',**o); print('still empty',np.isnan(o['top']).mean().round(3))
