"""Whole campus from public data into one frame: origin = Rotunda axis, +y = north along the Lawn, z = 0 at the Lawn below the south steps.
Inputs in $UVA_DATA (USGS lidar 2015, OSM). Outputs campus/data/*. stage 1: grids; stage 2: vectors."""
import numpy as np, json, math, sys, os
T=os.environ.get('UVA_DATA', os.path.dirname(os.path.abspath(__file__)) + '/../data') + '/'; OUT=os.path.dirname(os.path.abspath(__file__))+'/data/'; C=np.array([6.40,8.68]); Z0=176.30
X0,X1,Y0,Y1=-1250,1250,-1500,900; S=1.0
if sys.argv[1]=='grid':
    d=np.load(T+'data/lidar/grounds.npz'); e=d['e'].astype('f4')-C[0]; n=d['n'].astype('f4')-C[1]; z=d['z'].astype('f4')-Z0; cl=d['cls']
    th=23.0   # direction of the outlines on both sides of the Lawn (OSM, length-weighted peak); Old Cabell Hall sits at 22.93
    c,s=math.cos(math.radians(th)),math.sin(math.radians(th)); x=e*c-n*s; y=e*s+n*c; del e,n
    k=(x>X0)&(x<X1)&(y>Y0)&(y<Y1)&(cl!=7)&(cl!=18); x,y,z,cl=x[k],y[k],z[k],cl[k]; nr=d['nret'][k]; W,H=int((X1-X0)/S),int((Y1-Y0)/S); i=((y-Y0)/S).astype(np.int32)*W+((x-X0)/S).astype(np.int32)
    g=cl==2; cnt=np.bincount(i[g],minlength=W*H); gz=np.bincount(i[g],z[g],minlength=W*H)/np.maximum(cnt,1); gz[cnt==0]=np.nan
    top=np.full(W*H,-1e9,'f4'); np.maximum.at(top,i,z); top[top<-1e8]=np.nan; multi=np.bincount(i,nr>1,minlength=W*H)/np.maximum(np.bincount(i,minlength=W*H),1)
    from scipy.ndimage import distance_transform_edt as D
    gz=gz.reshape(H,W); ix=D(np.isnan(gz),return_distances=False,return_indices=True); hole=np.isnan(gz); gz=gz[tuple(ix)]
    np.savez(T+'campus-grid.npz',ground=gz.astype('f4'),top=top.reshape(H,W),multi=multi.reshape(H,W).astype('f4'),hole=hole,axis=th,box=[X0,X1,Y0,Y1,S]); print('ground',gz.min(),gz.max(),'cells without ground %.2f'%hole.mean())
    k=(abs(x)<75)&(y>-330)&(y<60); np.savez(T+'lawn-points.npz',x=x[k],y=y[k],z=z[k],c=cl[k]); print('lawn points',k.sum())

if sys.argv[1]=='vector':
    from scipy.ndimage import maximum_filter, gaussian_filter
    from PIL import Image, ImageDraw
    g=np.load(T+'campus-grid-full.npz'); X0,X1,Y0,Y1=[int(q) for q in g['box'][:4]]; G,TOP,M=g['ground'],np.nan_to_num(g['top'],nan=-999),g['multi']; th=math.radians(float(g['axis'])); c,s=math.cos(th),math.sin(th); H,W=G.shape
    kx,ky=111320*math.cos(math.radians(38.03556)),110990
    def xy(p): e,n=(p['lon']+78.50347)*kx-C[0],(p['lat']-38.03556)*ky-C[1]; return (round(e*c-n*s,2),round(e*s+n*c,2))
    at=lambda A,x,y:float(A[min(H-1,max(0,int((y-Y0)/S))),min(W-1,max(0,int((x-X0)/S)))])
    els=json.load(open(T+'data/gis/osm-wide.json'))['elements']; B=[];RD=[];AR=[];osmt=[]
    mask=Image.new('L',(W,H),0); dr=ImageDraw.Draw(mask); px=lambda q:[((x-X0)/S,(y-Y0)/S) for x,y in q]
    inside=lambda q:all(X0+5<x<X1-5 and Y0+5<y<Y1-5 for x,y in q)
    def add(tags,ring,holes,oid):
        if not inside(ring): return
        im=Image.new('L',(W,H),0); 
        x0=int(min(p[0] for p in ring)-X0)-1; x1=int(max(p[0] for p in ring)-X0)+2; y0=int(min(p[1] for p in ring)-Y0)-1; y1=int(max(p[1] for p in ring)-Y0)+2
        im=Image.new('L',(x1-x0,y1-y0),0); d2=ImageDraw.Draw(im); d2.polygon([(x-X0-x0,y-Y0-y0) for x,y in ring],fill=1); [d2.polygon([(x-X0-x0,y-Y0-y0) for x,y in h],fill=0) for h in holes]
        k=np.array(im,bool); t=TOP[y0:y1,x0:x1][k]; gr=G[y0:y1,x0:x1]; gb=np.r_[gr[0],gr[-1],gr[:,0],gr[:,-1]]; t=t[t>-900]
        if len(t)<4: return
        base=float(np.percentile(gb,10)); h=t-base; med,hi=float(np.percentile(h,40)),float(np.percentile(h,92)); ok=(h>2).mean()>.5
        tag=tags.get('building','yes'); lv=float(tags['building:levels']) if tags.get('building:levels','').replace('.','').isdigit() else None
        if not ok: med=hi=(lv or 3)*3.6                                     # newer than the 2015 flight
        dr.polygon(px(ring),fill=1); B.append(dict(id=oid,n=tags.get('name'),k=tag,p=ring,h=holes,z=round(base,2),e=round(med,2),r=round(hi,2),new=not ok,lv=lv,mat=tags.get('building:material'),roof=tags.get('roof:shape')))
    for e in els:
        t=e.get('tags',{})
        if e['type']=='node' and t.get('natural')=='tree': osmt.append((*xy(e),t)); continue
        if e['type']=='relation' and 'building' in t:
            def rings(role):                                              # outlines may come in pieces: join them end to end
                P=[list(m['geometry']) for m in e.get('members',[]) if m.get('role')==role and 'geometry' in m]; out=[]
                while P:
                    r=P.pop(0)
                    while r[0]!=r[-1]:
                        n=next((q for q in P if r[-1] in (q[0],q[-1])),None)
                        if n is None: break
                        P.remove(n); r+=(n if n[0]==r[-1] else n[::-1])[1:]
                    if r[0]==r[-1] and len(r)>3: out.append([xy(p) for p in r][:-1])
                    else: print('open outline',t.get('name'),role)
                return out
            for r in rings('outer'): add(t,r,rings('inner'),e['id'])
            continue
        if 'geometry' not in e: continue
        q=[xy(p) for p in e['geometry']]
        if 'building' in t: add(t,q[:-1],[],e['id'])
        elif 'highway' in t and any(X0<x<X1 and Y0<y<Y1 for x,y in q): RD.append(dict(k=t['highway'],s=t.get('surface'),n=t.get('name'),w=t.get('width'),b=t.get('bridge'),tu=t.get('tunnel'),area=t.get('area')=='yes',p=q))
        elif any(k in t for k in('landuse','leisure','natural','amenity')) and len(q)>3 and inside(q): AR.append(dict(k=next(t[k] for k in('leisure','natural','landuse','amenity') if k in t),n=t.get('name'),sp=t.get('sport'),s=t.get('surface'),p=q[:-1]))
    BM=np.array(mask,bool); from scipy.ndimage import binary_dilation; BM2=binary_dilation(BM,iterations=1)
    ch=np.where(TOP>-900,TOP-G,0); ch[BM2]=0; ch=np.clip(ch,0,42); f=gaussian_filter(ch,1.3); TR=[]
    for R_,lo in ((5,14),(3.5,7),(2,3)):
        rad=int(R_); pk=(f==maximum_filter(f,size=2*rad+1))&(f>lo)&(f<=(99 if lo==14 else 14 if lo==7 else 7))&(M>.12)
        for j,i in zip(*np.nonzero(pk)):
            h=float(ch[max(0,j-1):j+2,max(0,i-1):i+2].max()); r=0
            for q in range(1,13):                                              # crown radius: where the canopy has fallen off in most directions
                v=[f[min(H-1,max(0,int(j+q*math.sin(a)))),min(W-1,max(0,int(i+q*math.cos(a))))] for a in np.arange(0,6.28,.52)]
                if np.mean(np.array(v)<h*.42)>.5: break
                r=q
            TR.append([round(X0+(i+.5)*S,1),round(Y0+(j+.5)*S,1),round(h,1),max(1.2,min(r+.5,h*.55)),'']) 
    a=np.array([t[:2] for t in TR]); n=0
    for x,y,t in osmt:
        i=int(np.hypot(a[:,0]-x,a[:,1]-y).argmin()); sp=t.get('genus') or t.get('species') or t.get('leaf_type') or ''
        if math.hypot(a[i,0]-x,a[i,1]-y)<4: TR[i][4]=sp; n+=1
        elif X0<x<X1 and Y0<y<Y1 and not BM[int((y-Y0)/S),int((x-X0)/S)]: TR.append([x,y,6.0,2.4,sp])
    st=2; g2=G[::st,::st]; q=np.round((g2+90)*100).astype('<u2'); q.tofile(OUT+'terrain.u16'); json.dump(dict(x0=X0,y0=Y0,step=S*st,nx=q.shape[1],ny=q.shape[0],offset=-90,scale=.01),open(OUT+'terrain.json','w'))
    json.dump(B,open(OUT+'buildings.json','w'),separators=(',',':')); json.dump(TR,open(OUT+'trees.json','w'),separators=(',',':')); json.dump(dict(roads=RD,areas=AR),open(OUT+'ways.json','w'),separators=(',',':'))
    print('buildings',len(B),'named',sum(1 for b in B if b['n']),'newer than lidar',sum(b['new'] for b in B),'| trees',len(TR),'matched',n,'of',len(osmt),'| ways',len(RD),'areas',len(AR)); print('new:',[b['n'] for b in B if b['new'] and b['n']][:60])
    lt=[t for t in TR if abs(t[0])<34 and -235<t[1]<-20]; print('trees on the Lawn',len(lt),lt)
