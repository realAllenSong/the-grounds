"""Real massing from the lidar grid: which roofs slope, and where a big building steps up. Reads web/public/data/campus.json, writes masses.json beside it.
For each building: p = [eave, ridge] (dm above its base) when the roof slopes; f = [base roof, [top, u0,u1,v0,v1] ...] with boxes in the building's own frame when it is stepped."""
import numpy as np, json, math, os, sys
from scipy.ndimage import median_filter, distance_transform_edt, binary_opening, label
T=os.environ.get('UVA_DATA', os.path.dirname(os.path.abspath(__file__)) + '/../data') + '/'; W=os.path.dirname(os.path.abspath(__file__))+'/../web/public/data/'
g=np.load(T+'campus-grid-full.npz'); X0,X1,Y0,Y1,S=[float(q) for q in g['box'][:5]]; TOP,M=g['top'],g['multi']; H_,W_=TOP.shape
D=json.load(open(W+'campus.json')); out={}; dbg=sys.argv[1:]
def inside(P,x,y):
    c=np.zeros(x.shape,bool); n=len(P); j=n-1
    for i in range(n):
        (xi,yi),(xj,yj)=P[i],P[j]
        if yi!=yj: c^=((yi>y)!=(yj>y))&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)
        j=i
    return c
def frame(P):                                                       # smallest box round the outline, as obb() in the page
    best=None
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]; l=math.hypot(b[0]-a[0],b[1]-a[1])
        if l<1: continue
        c,s=(b[0]-a[0])/l,(b[1]-a[1])/l; u=[p[0]*c+p[1]*s for p in P]; v=[-p[0]*s+p[1]*c for p in P]; A=(max(u)-min(u))*(max(v)-min(v))
        if best is None or A<best[0]-1e-6: best=(A,c,s,min(u),max(u),min(v),max(v))
    return best
def rects(m,most=6):                                                # cover a mask with a few big rectangles
    m=m.copy(); tot=m.sum(); R=[]
    while len(R)<most and m.sum()>max(16,tot*.1):
        h=np.zeros(m.shape[1],int); b=(0,)
        for j in range(m.shape[0]):
            h=np.where(m[j],h+1,0); st=[]
            for i in range(len(h)+1):
                q=h[i] if i<len(h) else 0; s0=i
                while st and st[-1][1]>=q: s0,hh=st.pop(); b=max(b,(hh*(i-s0),s0,i,j-hh+1,j+1))
                st.append((s0,q))
        if b[0]<16: break
        R.append(b[1:]); m[b[3]:b[4],b[1]:b[2]]=False
    return R
def wings(P,holes,f):                                              # every big rectangle that fits the outline: a hipped roof over each, together, is the roof of the whole
    A,c,s,u0,u1,v0,v1=f; q=.5; nu,nv=int(round((u1-u0)/q)),int(round((v1-v0)/q)); V,U=np.meshgrid(v0+(np.arange(nv)+.5)*q,u0+(np.arange(nu)+.5)*q,indexing='ij'); I=inside(P,U*c-V*s,U*s+V*c)
    for h in holes: I&=~inside([(h[i]/10,h[i+1]/10) for i in range(0,len(h),2)],U*c-V*s,U*s+V*c)
    I=~binary_opening(~np.pad(I,2),np.ones((2,2)))[2:-2,2:-2]; h=np.zeros(nu,int); C=[]
    for j in range(nv):
        h=np.where(I[j],h+1,0); st=[]; nxt=I[j+1] if j+1<nv else np.zeros(nu,bool); cs=np.r_[0,np.cumsum(~nxt)]
        for i in range(nu+1):
            w=h[i] if i<nu else 0; s0=i
            while st and st[-1][1]>=w:
                s0,hh=st.pop()
                if hh>w and cs[i]>cs[s0] and min(hh,i-s0)*q>3: C.append((hh*(i-s0),s0,i,j-hh+1,j+1))
            if w: st.append((s0,w))
    got=np.zeros_like(I); R=[]; tot=I.sum()
    for a,i0,i1,j0,j1 in sorted(C,reverse=True)[:400]:
        n=(~got[j0:j1,i0:i1]).sum()
        if n<max(24,.1*a): continue
        got[j0:j1,i0:i1]=True; R.append([round((u0+i0*q)*10),round((u0+i1*q)*10),round((v0+j0*q)*10),round((v0+j1*q)*10)])
        if len(R)>=14 or (I&~got).sum()<.03*tot: break
    return R
ns=nf=0
for k,b in enumerate(D['b']):
    name,kind,z,e,t,new,q,holes=b; P=[(q[i]/10,q[i+1]/10) for i in range(0,len(q),2)]; z/=10
    if new or len(P)<3: continue
    f=frame(P)
    if not f: continue
    A,c,s,u0,u1,v0,v1=f; nu,nv=int(math.ceil(u1-u0)),int(math.ceil(v1-v0))
    if nu*nv<70 or max(nu,nv)>400: continue
    V,U=np.meshgrid(v0+np.arange(nv)+.5,u0+np.arange(nu)+.5,indexing='ij'); x=U*c-V*s; y=U*s+V*c; I=inside(P,x,y)
    for h in holes: I&=~inside([(h[i]/10,h[i+1]/10) for i in range(0,len(h),2)],x,y)
    ix=np.clip(((x-X0)/S).astype(int),0,W_-1); iy=np.clip(((y-Y0)/S).astype(int),0,H_-1); h=TOP[iy,ix]-z; mu=np.nan_to_num(M[iy,ix]); core=distance_transform_edt(np.pad(I,1))[1:-1,1:-1]
    ok=I&np.isfinite(h)&(core>1.5)&(mu<.4)&(h>1.8)
    if ok.sum()<35 or ok.sum()<.35*(I&(core>1.5)).sum(): continue
    near=distance_transform_edt(~ok,return_distances=False,return_indices=True); h=median_filter(h[tuple(near)],3); hv=h[ok]
    gu,gv=np.gradient(h,axis=1),np.gradient(h,axis=0); sl=np.hypot(gu,gv); slope=((sl>.2)&(sl<1.6))[ok].mean()
    lo,hi=np.percentile(hv,[6,96])
    if slope>.5 and hi-lo>1.2 and hi-lo<14: out[k]={'p':[round(float(np.percentile(hv,5))*10),round(float(hi)*10)],'r':wings(P,holes,f),'a':[round(c,4),round(s,4)]}; ns+=1; continue
    if ok.sum()<260 or np.percentile(hv,97)-np.percentile(hv,5)<2.4: continue
    H,ed=np.histogram(hv,np.arange(1.5,75,.5)); cl=[]; Hs=np.convolve(H,[.25,.5,.25],'same')
    for i in np.argsort(-Hs):
        if Hs[i]<max(9,.018*len(hv)): break
        v=ed[i]+.25
        if all(abs(v-w)>2.4 for w in cl): cl.append(v)
    cl.sort()
    if len(cl)<2: continue
    ar=[((hv>=(cl[i]+cl[i-1])/2 if i else hv>-1)).sum() for i in range(len(cl))]; 
    while len(cl)>1 and 1-ar[1]/len(hv)<.05: cl.pop(0); ar.pop(0)    # a porch is not the main roof
    B=[]
    for i in range(1,len(cl)):
        m=binary_opening(I&(h>(cl[i]+cl[i-1])/2),np.ones((3,3)))
        if m.sum()<24: continue
        for r in rects(m): 
            uu=[r[0]+u0,r[1]+u0,r[2]+v0,r[3]+v0]; B.append([round(cl[i]*10)]+[round(a*10) for a in uu])
    if B: 
        big=max([c_ for c_,a_ in zip(cl,ar) if a_>.3*len(hv)]); out[k]={'f':[round(cl[0]*10),round(big*10),B],'a':[round(c,4),round(s,4)]}; nf+=1
    if name in dbg: print(name,[round(c_,1) for c_ in cl],[int(a_) for a_ in ar],len(B),'old',e,t)
json.dump(out,open(W+'masses.json','w'),separators=(',',':')); print('sloped',ns,'stepped',nf,'bytes',os.path.getsize(W+'masses.json'))
