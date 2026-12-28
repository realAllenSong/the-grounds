"""campus/data/*.json to the compact files the page loads: decimetres, short keys, nothing private."""
import json,gzip,shutil,os
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; B,W,T=[json.load(open(D+'campus/data/'+n+'.json')) for n in('buildings','ways','trees')]
i=lambda v:round(v*10); flat=lambda q:[c for p in q for c in(i(p[0]),i(p[1]))]
b=[[b['n'] or '',b['k'],i(b['z']),i(b['e']),i(b['r']),1 if b['new'] else 0,flat(b['p']),[flat(h) for h in b['h']]] for b in B]
r=[[r['k'],r['s'] or '',r['n'] or '',1 if r['b'] else 0,1 if r['area'] else 0,flat(r['p'])] for r in W['roads'] if not r['tu']]
a=[[a['k'],a['sp'] or '',a['n'] or '',flat(a['p'])] for a in W['areas']]; t=[c for t in T for c in(i(t[0]),i(t[1]),i(t[2]),i(t[3]))]; O=D+'web/public/data/'
json.dump(dict(b=b,r=r,a=a,t=t),open(O+'campus.json','w'),separators=(',',':'),ensure_ascii=False); shutil.copy(D+'campus/data/terrain.json',O)
for n in('campus.json',): s=open(O+n,'rb').read(); print(n,len(s)>>10,'KB, sent as',len(gzip.compress(s))>>10,'KB')
print('now run campus/squeeze.py for the ground'); print('buildings',len(b),'roads',len(r),'trees',len(t)//4)
