# The Lawn's bronzes, sculpted from round shapes blended together. Rough likenesses in pose and size only.
# uv run --no-project --with numpy --with scikit-image --with trimesh python statues.py OUT.glb
import sys,numpy as np,trimesh
from skimage.measure import marching_cubes
H=.0165; lo=np.array([-1.,-.12,-1.]); n=(np.array([2.,2.75,2.4])/H).astype(int)
P=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*H for i in range(3)],indexing='ij'),-1).astype(np.float32)
def cap(a,b,r,q=None):
    a,b=np.array(a,float),np.array(b,float); q=r if q is None else q; d=b-a; t=np.clip(((P-a)@d)/max(d@d,1e-9),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(r+(q-r)*t)
def ell(c,r): r=np.array(r,float); return (np.linalg.norm((P-np.array(c))/r,axis=-1)-1)*r.min()
def box(c,h,r=.03): q=np.abs(P-np.array(c))-np.array(h)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def mix(parts,k):
    d=parts[0]
    for e in parts[1:]: h=np.clip(.5+.5*(e-d)/k,0,1); d=e*(1-h)+d*h-k*h*(1-h)
    return d
def folds(d,a,f,y0,y1): # cloth hangs in uneven vertical pleats
    x,y,z=P[...,0],P[...,1],P[...,2]; w=np.clip((y-y0)/.15,0,1)*np.clip((y1-y)/.15,0,1); t=np.arctan2(x,z+.12)
    return d+a*w*(np.sin(t*f+3*np.sin(y*3.1)+y*2)+.5*np.sin(t*f*2.3+y*7))
def sub(d,e,k): h=np.clip(.5-.5*(d+e)/k,0,1); return d*(1-h)-e*h+k*h*(1-h)
def curls(d,a,f): # hair and beard: broken, tufted surface
    x,y,z=(P[...,i]*f for i in range(3)); return d+a*(np.sin(x+1.7*np.sin(y*.8))*np.sin(y*.9+1.3*np.sin(z))*np.sin(z*1.1+x*.4)-.35*np.abs(np.sin(y*.7+x*.5)))
def head(c,s=1,beard=0,hair=0):
    x,y,z=c; at=lambda a,b,e:(x+a*s,y+b*s,z+e*s)
    sk=mix([ell(at(0,.035,-.02),(.102*s,.125*s,.128*s)),ell(at(0,-.055,.045),(.076*s,.098*s,.078*s)),cap(at(-.05,.034,.092),at(.05,.034,.092),.021*s),cap(at(-.056,-.03,.07),at(.056,-.03,.07),.026*s)],.035*s)
    for q in(-1,1): sk=sub(sk,ell(at(.036*q,.004,.128),(.021*s,.014*s,.022*s)),.014*s); sk=mix([sk,ell(at(.035*q,.004,.097),(.0165*s,.0135*s,.015*s)),ell(at(.1*q,-.01,-.005),(.012*s,.032*s,.02*s))],.006*s)
    sk=mix([sk,cap(at(0,.022,.112),at(0,-.032,.139),.0105*s,.0175*s)],.014*s)
    if not beard: sk=mix([sk,cap(at(-.022,-.072,.108),at(.022,-.072,.108),.011*s),ell(at(0,-.115,.085),(.034*s,.026*s,.03*s))],.014*s)
    if hair: sk=mix([sk,curls(mix([ell(at(0,.06,-.035),(.116*s,.118*s,.128*s))]+[ell(at(.09*q,.0,-.045),(.04*s,.085*s,.07*s)) for q in(-1,1)]+[ell(at(0,-.07,-.1),(.085*s,.1*s,.05*s))],.03*s),.011*s,75/s)],.008*s)
    if beard: sk=mix([sk,curls(mix([ell(at(0,-.135,.07),(.07*s,.1*s,.062*s)),cap(at(-.07,-.06,.035),at(-.035,-.14,.06),.032*s),cap(at(.07,-.06,.035),at(.035,-.14,.06),.032*s),cap(at(-.035,-.073,.112),at(.035,-.073,.112),.016*s)],.03*s),.012*s,68/s)],.008*s)
    return sk
def seated(chair):
    robe=[] if chair else [cap((-.3,1.56,-.12),(.12,1.12,.17),.1,.13),cap((.12,1.12,.17),(.32,.92,.2),.13,.16),cap((.3,1.55,-.16),(.4,.7,-.3),.13,.2)]
    body=[ell((0,.88,-.1),(.31,.26,.28)),cap((0,.9,-.12),(0,1.48,-.1),.25,.27),cap((-.3,1.53,-.1),(.3,1.53,-.1),.125),cap((0,1.6,-.08),(0,1.78,-.03),.085)]
    for s in(-1,1): body+=[cap((.17*s,.86,0),(.27*s,.9,.55),.18,.135),cap((.27*s,.9,.55),(.27*s,.14,.62),.125,.075),cap((.27*s,.06,.58),(.29*s,.05,.82),.075,.055)]
    cloth=folds(mix(body+robe+[cap((-.22,.6,.4),(.22,.6,.4),.2),ell((0,.5,.1),(.42,.45,.42))],.09),.02,19,.12,1.6)
    arms=[cap((-.35,1.5,-.1),(-.46,1.12,.05),.105,.085),cap((-.46,1.12,.05),(-.31,1.02,.5),.08,.05),ell((-.3,1.0,.56),(.06,.045,.09)),cap((.35,1.5,-.1),(.48,1.13,.08),.105,.085),cap((.48,1.13,.08),(.3,1.04,.52),.08,.05),ell((.29,1.02,.58),(.06,.045,.09))]
    d=mix([cloth]+arms,.035)
    return mix([d,box((0,.42,-.2),(.48,.4,.42)),box((0,1.05,-.52),(.44,.55,.07)),box((-.52,.95,-.05),(.05,.06,.4)),box((.52,.95,-.05),(.05,.06,.4))],.012) if chair else mix([d,ell((0,.36,-.18),(.62,.5,.52)),ell((0,.03,.2),(.78,.1,.78))],.05)
def lapels(d,y0,yw,zf,w=.13): # collar, turned lapels, cravat and buttons
    x,y,z=P[...,0],P[...,1],P[...,2]
    p=[d]+[cap((q*.075,y0+.03,zf-.1),(q*.115,y0-.12,zf-.035),.04,.034) for q in(-1,1)]+[cap((q*.115,y0-.12,zf-.035),(q*.03,yw,zf+.012),.034,.014) for q in(-1,1)]
    p+=[cap((-.07,y0+.04,-.07),(.07,y0+.04,-.07),.045)]+[ell((0,y0-.02+.045*k-.05,zf-.055-.012*k),(.042-.006*k,.034,.032)) for k in range(3)]
    d=mix(p,.02); return mix([d]+[ell((.045,yw+.02+.07*k,zf+.008-.012*k),(.013,.013,.013)) for k in range(4)],.006)
def coat(hem,flare):
    x,y,z=P[...,0],P[...,1],P[...,2]; t=np.clip((1.12-y)/(1.12-hem),0,1); r=.185+flare*t**1.25; q=np.hypot(x/1.12,(z+.02)/.86); sk=q-r
    sk=folds(sk,.016,13,hem-.2,1.05); sk=np.maximum(np.maximum(sk,hem-y),y-1.16)*.8
    slit=np.maximum(np.abs(x)-(.012+.075*t),np.maximum(-z,y-1.0)); return sub(sk,slit,.02)
def standing(long=0):
    b=[cap((-.12,.95,0),(-.14,.5,.03),.11,.08),cap((-.14,.5,.03),(-.16,.1,-.01),.074,.05),cap((-.16,.05,-.03),(-.19,.045,.18),.055,.045),cap((.12,.95,0),(.16,.52,.08),.11,.08),cap((.16,.52,.08),(.18,.1,.09),.074,.05),cap((.18,.05,.07),(.23,.045,.27),.055,.045)]+[cap((-.14,.47,.03),(-.143,.43,.028),.084),cap((.16,.49,.08),(.164,.45,.08),.084)]
    top=mix([ell((0,1.08,-.02),(.215,.17,.175)),cap((0,1.08,-.02),(0,1.42,-.02),.19,.215),cap((-.225,1.5,-.02),(.225,1.5,-.02),.098),cap((0,1.56,0),(0,1.74,.02),.068)],.07)
    d=mix([mix(b,.02),lapels(mix([top,coat(.16 if long else .5,.17 if long else .13)],.035),1.55,1.1,.185)],.012)
    arms=[cap((-.3,1.48,-.02),(-.4,1.2,-.02),.092,.08),cap((-.4,1.2,-.02),(-.385,1.0,.17),.076,.066),cap((-.385,1.03,.14),(-.382,.99,.18),.082),ell((-.37,.95,.23),(.045,.055,.045)),cap((.3,1.48,-.02),(.42,1.2,-.04),.092,.08)]
    if long: arms+=[cap((.42,1.2,-.04),(.24,1.12,.22),.076,.066),cap((.28,1.13,.17),(.245,1.12,.215),.082),ell((.2,1.12,.27),(.055,.045,.045)),box((.04,1.17,.32),(.2,.14,.014),.01),cap((-.385,1.0,.17),(-.16,1.08,.29),.066,.05),ell((-.13,1.09,.3),(.05,.045,.04))]
    else: arms+=[cap((.42,1.2,-.04),(.45,1.05,.13),.076,.066),cap((.448,1.07,.11),(.45,1.03,.15),.082),ell((.45,1.0,.19),(.045,.045,.055)),cap((-.37,.95,.24),(-.42,.02,.3),.016)]+[cap((.5+.075*np.cos(a),.03,.06+.075*np.sin(a)),(.5+.075*np.cos(a),.94,.06+.075*np.sin(a)),.034) for a in np.arange(7)*.8976]+[cap((.5,.05,.06),(.5,.92,.06),.07)]
    return mix([mix([d]+arms,.022),box((0,.0,.03),(.6,.035,.42))],.02)
def boy():
    return mix([folds(mix([ell((.24,.32,.86),(.2,.18,.19)),cap((.24,.35,.86),(.22,.7,.82),.155,.15),cap((.08,.74,.84),(.36,.74,.82),.075)],.06),.012,14,.2,.8),cap((.22,.8,.83),(.2,.88,.85),.055),cap((.3,.28,.9),(.05,.32,1.12),.1,.075),cap((.05,.32,1.12),(-.3,.12,1.02),.075,.05),cap((.16,.25,.92),(-.2,.18,.9),.1,.07),cap((-.2,.18,.9),(-.48,.07,.78),.07,.05),cap((.06,.72,.86),(-.06,.52,1.02),.058,.048),cap((-.06,.52,1.02),(-.16,.62,1.12),.045,.035),cap((-.22,.4,1.08),(-.27,.78,1.02),.026),cap((-.1,.4,1.1),(-.03,.8,1.04),.026),cap((-.27,.72,1.02),(-.04,.74,1.04),.02)],.03)
S={'homer':(mix([seated(0),head((0,1.95,-.0),1.2,1,1),boy(),head((.2,1.02,.88),.95,0,1)],.03)),
   'jefferson seated':mix([lapels(seated(1),1.58,1.12,.17),head((0,1.95,.0),1.12,0,1)],.03),
   'washington':mix([standing(),head((0,1.88,.03),.95,0,1)],.02),
   'jefferson':mix([standing(1),head((0,1.88,.03),.95,0,1)],.02)}
sc=trimesh.Scene()
for k,d in S.items():
    v,f,_,_=marching_cubes(d,0,spacing=(H,)*3); m=trimesh.Trimesh(v+lo,f[:,::-1]); m=max(m.split(only_watertight=False),key=lambda q:len(q.faces)); trimesh.smoothing.filter_taubin(m,iterations=4)
    if m.volume<0: m.invert()
    print(k,len(m.faces),m.bounds.round(2).tolist()); m.vertex_normals; sc.add_geometry(m,node_name=k,geom_name=k)
sc.export(sys.argv[1])
