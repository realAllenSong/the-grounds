"""What each researched building looks like, from campus/looks.json (notes made while looking at photographs; one building per line). Writes web/public/data/dress.json keyed by the name used in campus.json."""
import json,os,re
R=os.path.dirname(os.path.abspath(__file__))+'/../'
E=json.load(open(R+'campus/looks.json')); names={b[0] for b in json.load(open(R+'web/public/data/campus.json'))['b']}
same={'McCormick Road houses':"Bonnycastle House,Dabney House,Echols House,Emmet House,Hancock House,Humphreys House,Kent House,Lefevre House,Metcalf House,Page House",'Hereford houses':"Norris House,Johnson House,Whyburn House,Malone House,Weedon House",'Slaughter Recreation Center':'James C Slaughter Recreation Center','Brown Hall (School of Law)':'Brown Hall','Slaughter Hall (School of Law)':'Slaughter Hall','Saunders Hall (Darden, North Grounds)':'Saunders Hall'}
K=['sash','punched','ribbon','curtain','slot','arch','none']; out={}; lost=[]
def win(w):
    if not w: return None
    k=w.get('kind') or 'sash'; d={'sash':(1.15,1.9),'punched':(1.3,1.8),'ribbon':(2.6,1.5),'curtain':(1.8,3.2),'slot':(.8,3),'arch':(1.5,2.8),'none':(0,0)}[k]; W=min(6,max(.6,w.get('w') or d[0])); H=min(11,max(.6,w.get('h') or d[1])); B=min(9,max(W+.35,w.get('bay') or 3.1)); nx=w.get('nx') or 2; nz=w.get('nz') or 3
    if k in('sash','arch') and nx>4: nx=3
    if nx>5: nx=2
    if nz>6: nz=4 if k in('sash','arch') else 3
    return {'k':k,'w':round(W,2),'h':round(H,2),'b':round(B,2),'nx':nx,'nz':nz,'l':w.get('lintel') if w.get('lintel') in('flatarch','stone') else '','d':int(w.get('frame')=='dark')}
for e in E:
    o={'w':e['wall'],'c':e['wallHex'],'t':e.get('trim') or 'white','F':max(1,int(e.get('floors') or 2)),'r':e.get('roof') or 'flat','rc':e.get('roofHex'),'W':win(e.get('windows')) or win({'kind':'sash'})}
    if e.get('confidence')=='low': o['low']=1
    for a,b in(('G','ground'),('T','top')):
        if e.get(b): o[a]=win(e[b])
    if e.get('bands'): o['b']=[{'base':0,'cornice':-1}.get(x,int(x[5:])-1 if x[:5]=='floor' and x[5:].isdigit() else None) for x in e['bands']]; o['b']=[x for x in o['b'] if x is not None]
    for a,b in(('p','piers'),('bal','balustrade'),('ch','chimneys'),('dm','dormers'),):
        if e.get(b): o[a]=int(e[b])
    o['e']=[[x.get('side') or '',x['type'],int(x.get('columns') or 0),{'1floor':1,'2floor':2,'full':9}.get(x.get('height'),1),round(float(x.get('width') or 4),1)] for x in e.get('entrances') or []]
    for n in (same[e['name']].split(',') if e['name'] in same else [e['name']]):
        if n in names: out[n]=o
        else: lost.append(n)
fix=lambda n,**k: out.setdefault(n,{}).update(k)          # heights the 2015 survey could not know, from floor counts in photographs
for n,h in {'School of Data Science':18.5,'Virginia Guesthouse':23,'Student Health and Wellness Center':17,'Contemplative Commons':15,'Karsh Institute of Democracy':15}.items():
    if n in out: out[n]['h']=h
if 'Student Health and Wellness Center' not in out: out['Student Health and Wellness Center']={'w':'redbrick','c':'#8e4c3b','t':'concrete','F':4,'r':'flat','W':win({'kind':'punched','w':1.4,'h':2.2,'bay':3,'frame':'dark'}),'e':[['','canopy',2,1,8]],'h':17}
json.dump(out,open(R+'web/public/data/dress.json','w'),separators=(',',':')); print(len(out),'buildings; no match:',lost,os.path.getsize(R+'web/public/data/dress.json'))
