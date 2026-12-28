"""Buildings with courtyards are relations: ask for them again with their outlines ('out tags geom' leaves the members out) and put them in osm-wide.json."""
import json,os,urllib.request,urllib.parse,time
F=os.environ.get('UVA_DATA', os.path.dirname(os.path.abspath(__file__)) + '/../data') + '/'+'data/gis/osm-wide.json'; q='[out:json][timeout:60];relation["building"](38.018,-78.532,38.062,-78.488);out geom;'
for u in ('https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'):
    try: R=json.loads(urllib.request.urlopen(urllib.request.Request(u,urllib.parse.urlencode({'data':q}).encode(),{'User-Agent':'campus-study/1.0'}),timeout=45).read())['elements']; break
    except Exception as e: print(u,e); time.sleep(3)
assert len(R)>=35 and all(r.get('members') for r in R),len(R)
d=json.load(open(F)); d['elements']=[e for e in d['elements'] if e['type']!='relation']+R; json.dump(d,open(F,'w')); print('relations with outlines',len(R))
