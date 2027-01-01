// Skin, hair and cloth of the people, brought over from the Ningbo city and lit by this page's own sun, sky and lamps: the body is an ordinary standard material,
// so that shadows, fog and lamplight come to it as they do to everything else. Bones and colours of everyone come from a sheet of numbers, one row per person.
import * as T from 'three'
import { U } from './world.js'
export const WIDE = 64 // texels per person: 54 for bones, then top/fade, legs/elbow, hair/elbow, skin/knee, shoes/knee, head shape, bag/own number, inner, face as it is now, gaze
const FOLDS = `float folds(vec3 b,int mk,float bd,float sd){float s=mk==1||mk==3?1.:-1.;bd=min(bd,1.5);
 if(mk<3){float a=atan(b.x-s*.207,b.z+.01),d=b.y-1.11,r=sin(d*150.+1.7*sin(a*2.+sd*9.)+sin(a*3.+d*40.));
  float h=r*abs(r)*exp(-d*d/.0030)*(.3+.7*(.5+.5*cos(a)))*(.0022+.0050*bd);
  h+=sin(b.y*155.+a*2.+sd*5.+sin(a*3.+sd)*1.5)*exp(-pow((b.y-.925)/.042,2.))*.0024;
  return h+sin((b.y+a*.035*s)*92.+sd*3.+sin(a*2.))*exp(-pow((b.y-1.27)/.06,2.))*.0020;}
 float a=atan(b.x-s*.09,b.z),ca=cos(a),front=smoothstep(.1,.9,ca),d=b.y-.50,r=sin(d*132.+1.9*sin(a*2.+sd*9.)+1.2*sin(a*3.-d*30.));
 float h=r*abs(r)*exp(-d*d/.0060)*(.0020+.0062*bd)*(.3+.7*smoothstep(.4,-.7,ca));
 h+=.0065*bd*front*exp(-pow((d-.012)/.028,2.));
 h+=sin((b.y-ca*.024+.007*sin(a*3.+sd*7.))*125.)*smoothstep(.245,.16,b.y)*(.0032+.0030*front);
 h+=sin((b.y-s*sin(a)*.055)*118.+sd*4.+sin(a*2.)*1.3)*smoothstep(.68,.79,b.y)*smoothstep(.94,.86,b.y)*.0030*(.4+.6*front);
 return h+sin(b.y*31.+a*2.+sd*13.)*sin(a*3.+b.y*11.+sd)*.0011;}
// a skirt or gown hangs in folds that open out downwards and roll as the legs go by
float drape(vec3 b,float sd,float sway){float a=atan(b.x,b.z),w=smoothstep(.99,.55,b.y);return (sin(a*9.+1.5*sin(a*3.+sd*6.)+sd*20.+sway*9.)*.75+.25*sin(a*17.+sd*7.-sway*6.))*w*(.006+.017*smoothstep(.95,.35,b.y));}
`
const VH = `attribute vec3 skin;attribute vec4 aux;attribute float row;uniform highp sampler2D uBody;
varying vec3 vN,vP,vB;flat varying vec4 vA;flat varying vec3 vC,vIn;flat varying vec4 vBend,vMood,vLook;flat varying vec3 vMe;flat varying vec3 vSkin;flat varying ivec2 vCut;varying float vO,vZ;
vec4 tx(int i){return texelFetch(uBody,ivec2(i,int(row)),0);}
`+FOLDS
const VB = `vec3 q=vec3(0.),m=vec3(0.);{vec3 p=position,n=normal;int a=int(skin.x),b=int(skin.y);float w=skin.z;vec4 c0=tx(54),c1=tx(55),c2=tx(56),c3=tx(57),c4=tx(58),f=tx(59),c6=tx(60);int slot=int(aux.x+.5);bool hangs=slot>=16;if(hangs)slot-=16;vec4 mood=tx(62);
 // bare shins, thinner than the trousers they replace
 float code=tx(61).a;vCut=ivec2(int(code*.5+.01)%32-1,int(code/64.+.001)-1);bool bare=slot==2&&p.y<.45&&int(code+.1)%2==1;if(bare){float cx=sign(p.x)*.09;p.x=cx+(p.x-cx)*.68;p.z*=.68;}
 // the jaw drops to talk, the corners of the mouth and the cheeks rise in a smile
 if(a==2&&slot==0){float fz=smoothstep(.02,.06,p.z);p.y-=mood.x*.0085*smoothstep(1.533,1.527,p.y)*smoothstep(1.47,1.50,p.y)*fz;p.y+=mood.y*.0030*exp(-pow((abs(p.x)-.040)/.016,2.)-pow((p.y-1.562)/.016,2.))*fz;p.z+=mood.y*.0018*exp(-pow((abs(p.x)-.043)/.018,2.)-pow((p.y-1.567)/.016,2.))*fz;}
 // cloth folds, deeper at a bent elbow or knee
 float seed=c6.a,sway=0.;if(aux.z>.5&&aux.z<4.5&&slot!=0&&!bare){int mk=int(aux.z+.5);p+=n*folds(p,mk,mk==1?c1.a:mk==2?c2.a:mk==3?c3.a:c4.a,seed);}
 // the padded strap of a bag lies on a puffed jacket, not in it
 if(aux.z>41.9&&aux.z<42.95&&vCut.x==4&&p.y<1.44)p.z+=sign(p.z)*.022*smoothstep(0.,.06,abs(p.z));
 // the belly of the well fed
 if(a<2&&b<2&&slot!=0&&f.z>.03)p.z+=(f.z-.03)*.55*smoothstep(0.,.08,p.z)*exp(-pow((p.y-1.08)/.10,2.));
 if(a==2){float j=1.-smoothstep(1.50,1.60,p.y);p.x*=1.+f.x*j+f.w*.4;p.y=1.6+(p.y-1.6)*(1.+f.y);p.z*=1.+f.w*.3;if(slot==0&&aux.z>15.5&&p.z>.07)p.z+=(p.z-.085)*f.w*2.5*step(1.55,p.y)*step(p.y,1.61);}
 else if(a<2){p.xz*=1.+f.z;}else if(a>=10){p.x+=sign(p.x)*f.z*.16;}else if(a==4||a==7){p.x=sign(p.x)*.09+(p.x-sign(p.x)*.09)*(1.+f.z*.8);p.z*=1.+f.z*.8;}
 for(int i=0;i<2;i++){int k=(i==0?a:b)*3;float g=i==0?1.-w:w;if(g<=0.)continue;vec4 r0=tx(k),r1=tx(k+1),r2=tx(k+2),v=vec4(p,1.);q+=g*vec3(dot(r0,v),dot(r1,v),dot(r2,v));m+=g*vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));}
 // a skirt or gown goes where the legs inside it go, so that no knee or shin comes through
 if(hangs&&p.y<.98){vec3 F=vec3(tx(0).z,tx(1).z,tx(2).z);F/=max(length(F),1e-4);float fr=0.,bk=0.;
  for(int i=0;i<2;i++){float s=i==0?1.:-1.;int bone=p.y>.50?(i==0?4:7):(i==0?5:8);vec4 v=vec4(s*.09,p.y,0.,1.);vec3 leg=vec3(dot(tx(bone*3),v),dot(tx(bone*3+1),v),dot(tx(bone*3+2),v)),hip=vec3(dot(tx(0),v),dot(tx(1),v),dot(tx(2),v));
   float d=dot(leg-hip,F),wt=smoothstep(-.13,.05,s*p.x);fr=max(fr,d*wt);bk=min(bk,d*wt);}
  q+=F*mix(bk,fr,smoothstep(-.07,.07,p.z))*smoothstep(.99,.82,p.y);sway=fr-bk;}
 if(hangs){float l=length(p.xz);if(l>.03){vec3 out_=vec3(dot(tx(0).xz,p.xz),dot(tx(1).xz,p.xz),dot(tx(2).xz,p.xz));q+=out_/l*drape(p,seed,sway);}}
 vC=slot==0?c3.rgb:slot==1?c0.rgb:slot==2?c1.rgb:slot==3?c2.rgb:slot==4?c4.rgb:slot==5?c6.rgb:slot==6?tx(61).rgb:slot==7?vec3(.36,.25,.11):slot==8?vec3(.012,.011,.012):vec3(.52,.50,.46);
 vSkin=c3.rgb;vMood=mood;vLook=tx(63);vZ=aux.z;
 if(bare)vC=c3.rgb;
 vIn=slot==0?c2.rgb /* on the face: the colour of the hair, for a beard */:tx(61).rgb;vBend=vec4(c1.a,c2.a,c3.a,c4.a);vMe=vec3(c0.a,c6.a,sway);vA=aux;vO=aux.w;vB=position;vN=m;vP=q;}
vec3 objectNormal=m;`
const FH = `uniform float night;uniform sampler2D uFaces,uCloth;uniform vec2 uFaceN,uClothN;varying vec3 vN,vP,vB;flat varying vec4 vA;flat varying vec3 vC,vIn;flat varying vec4 vBend,vMood,vLook;flat varying vec3 vMe;flat varying vec3 vSkin;flat varying ivec2 vCut;varying float vO,vZ;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p),j=mod(i+1.,512.);i=mod(i,512.);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(vec2(j.x,i.y)),f.x),mix(h2(vec2(i.x,j.y)),h2(j),f.x),f.y);}
// where round the trunk or a leg a spot lies on a panel seen from the front, or from behind, 0 to 1 from its left edge to its right
vec2 round_(vec2 q){float a=atan(q.x,q.y);return abs(a)<1.5708?vec2(.5+a*.31831,1.):vec2(.5-(a>0.?3.14159-a:-3.14159-a)*.31831,0.);}
vec3 cloth(int c,vec2 u){vec3 t=texture2D(uCloth,(clamp(u,.012,.988)+vec2(c%4,c/4))/uClothN).rgb;return t*t*2.5;}
float dot2(vec2 p,vec2 r){return length(p/r);}
// a line or a patch with a soft edge one pixel wide
float ink(float d,float px){return 1.-smoothstep(-px,px,d);}
`+FOLDS+`
float fRough=.86,fH=0.,fAo=1.,fCatch=0.,fDist=0.;int fFab=0;float fThin=0.;vec3 fAlb=vec3(0.);
void look_(){float catch_;
 float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(ign>=vMe.x)discard;
 int slot=int(vA.x+.5),fab=int(vA.y+.5),mark=int(vA.z+.5);bool hangs=slot>=16;vec3 P=vP,n=normalize(vN);if(!gl_FrontFacing)n=-n;
 float dist=length(cameraPosition-P),px=max(length(fwidth(vB)),1e-4),fine=1.-smoothstep(.0007,.0024,px),h=0.,rough=.86,ao=vO,seed=vMe.y;vec3 alb=vC;vec3 b=vB;bool front=b.z>0.;
 catch_=0.;
 if(fab==7){rough=.58;int mug=int(vLook.w*.25+.01)-1;float age=vLook.z,male=vLook.w-4.*float(mug+1);if(float(mug/4)>uFaceN.y-.5)mug=uFaceN.y<.5?-1:mug==8?0:mug==9?5:mug==10?4:mug==11?3:-1; /* pictures not there yet: a grown face of the same skin, aged below */
  // blood and sun: no skin is one colour
  alb*=.90+.12*n2(b.xy*70.+seed*30.+b.z*40.)+.08*n2(b.xy*260.+b.z*190.);alb=mix(alb,alb*vec3(1.08,.90,.84),smoothstep(.45,.75,n2(b.xy*33.+seed*9.))*.6);if(mark==16)alb=mix(alb,alb*.66,step(.90,n2(b.xy*520.+b.z*410.+seed*50.))*age*.6);
  if(mark==16){float hl=smoothstep(1.642,1.682,b.y);alb*=1.-.16*hl;rough=mix(rough,.74,hl);} /* under the hairline: shaded by the hair, and no shine */
  if(mark==16&&mug>=0){ // a face from the sheet of faces (bake/faces.py): how much lighter, darker or redder than the skin each spot is; lids and the open mouth are drawn over it
   float x=abs(b.x),y=b.y,f=smoothstep(.01,.045,b.z),open=vMood.x,shut=max(vMood.w,vMood.z*.22+vMood.y*.10);vec2 uv=vec2(clamp(b.x/.172+.5,.004,.996),clamp((1.697-y)/.215,.004,.996));
   vec3 tx=texture2D(uFaces,(uv+vec2(mod(float(mug),uFaceN.x),floor(float(mug)/uFaceN.x)))/uFaceN).rgb;float up_=max(smoothstep(1.626,1.658,y),smoothstep(.040,.056,abs(b.x))*smoothstep(1.606,1.620,y)/* the temples too: the picture has its own hair there */);if(up_>0.){ /* towards the hairline the picture gives way to its own forehead, blurred, and then half to plain skin: its edge would show as a band */vec3 fh=textureLod(uFaces,(vec2(.5,.30)+vec2(mod(float(mug),uFaceN.x),floor(float(mug)/uFaceN.x)))/uFaceN,4.5).rgb;tx=mix(tx,sqrt(mix(fh*fh,vec3(.4),.5)),up_);}tx=mix(vec3(1.),tx*tx*2.5,f);float lum=dot(tx,vec3(.30,.55,.15));
   vec2 e=vec2(x-.0318,y-1.6035);float t_=clamp(e.x/.0148,-1.,1.),arch=1.-t_*t_,top=.0066*arch+e.x*.07,bot=-.0044*arch+e.x*.07,eye=ink(max(e.y-top,max(bot-e.y,abs(e.x)-.0143)),px)*f;
   alb=vC*mix(1.,alb.g/max(vC.g,1e-4),.35)*tx;h+=(min(lum,1.3)-1.)*.0011*fine*smoothstep(.55,.85,lum)*(1.-eye);
   float ld=mix(top,bot+.0006,shut),lidded=ink(ld-e.y,px*.7)*ink(e.y-top-.0016,px+.0006)*ink(abs(e.x)-.0150,px)*f*smoothstep(.02,.10,shut);alb=mix(alb,vC*vec3(.84,.76,.74),lidded);alb=mix(alb,vec3(.010,.006,.005),ink(abs(e.y-ld)-max(.0009,px*.5),px*.6)*ink(abs(e.x)-.0145,px)*f*smoothstep(.02,.10,shut)*.9);
   float nigh=1.-smoothstep(.0014,.0034,px);rough=mix(rough,.18,eye*(1.-lidded)*nigh);catch_=ink(length(e-vec2(.0019*sign(b.x),.0021))-.0010,px*.5)*eye*(1.-lidded)*nigh*.7;
   float mw=.0232,q=clamp(b.x/mw,-1.,1.),dy=y-1.5322+.0004*q*q,lips=ink(max(dy-.0060*(1.-q*q*.8),-dy-.0085*(1.-q*q)),px+.0006)*f;rough=mix(rough,.40,lips);
   float gap=ink(max(dy-.0004,-dy-.0004-.0036*(1.-q*q)),px*.6)*ink(abs(b.x)-mw*.72,px)*f*smoothstep(.04,.25,open);alb=mix(alb,dy>-.0013&&abs(b.x)<mw*.5?vec3(.30,.27,.22):vec3(.020,.006,.006),gap);
   if(male>1.5){float bb=smoothstep(1.548,1.530,y+.014*smoothstep(.02,.05,x))*smoothstep(1.472,1.488,y)*(1.-lips)*smoothstep(-.02,.02,b.z)*step(1.5,male);if(bb>0.){float hr_=n2(vec2(b.x*900.+b.z*650.+n2(b.xy*300.)*3.,y*330.));alb=mix(alb,vIn*(.5+1.1*hr_)+.002,bb*(.66+.3*hr_));rough=mix(rough,.8,bb);h+=bb*hr_*.0011;}}
  }else if(mark==16){float x=abs(b.x),y=b.y,f=step(.045,b.z),open=vMood.x,smile=vMood.y,tired=vMood.z,blink=vMood.w;
   // red in the cheeks, the nose and the ears
   alb=mix(alb,alb*vec3(1.12,.76,.70),(.22+.3*fract(seed*5.3))*exp(-dot(vec2(x-.047,y-1.570),vec2(x-.047,y-1.570))/.00045)*f);
   alb=mix(alb,alb*vec3(1.09,.78,.72),.4*ink(dot2(vec2(b.x,y-1.567),vec2(.015,.011))-1.,.6)*f);
   alb=mix(alb,alb*vec3(1.10,.76,.70),.55*smoothstep(.064,.072,x)*smoothstep(1.555,1.565,y)*smoothstep(1.615,1.605,y));
   // the hollow of the eye, the lids, the eye itself
   float nigh_=1.-smoothstep(.0017,.0040,px);vec2 e=vec2(x-.0318,y-1.6035);float t_=clamp(e.x/.0145,-1.,1.),arch=1.-t_*t_,shut=max(blink,tired*.38+smile*.22),
    top=.0070*arch*(1.-.10*t_)+e.x*.07,bot=-.0046*arch+e.x*.07,lid=mix(top,bot+.0008,shut),up=e.y-lid,lo=bot+smile*.0012-e.y;
   float eye=ink(max(up,max(lo,abs(e.x)-.0143)),px*.8)*f;
   alb=mix(alb,alb*vec3(.70,.62,.60),ink(dot2(e-vec2(-.001,.003),vec2(.021,.0125))-1.,.5)*mix(.75,.55,nigh_)*f);
   alb=mix(alb,alb*vec3(.80,.72,.78),ink(dot2(e+vec2(0.,.0085),vec2(.015,.004))-1.,.6)*(tired*.7+age*.5)*f);
   vec2 gz=vec2(vLook.x*sign(b.x),vLook.y),ie=e-gz-vec2(-.0006,.0004);float ir=length(ie);
   vec3 ball=vec3(.40,.36,.33)*(1.-.35*smoothstep(.006,.0145,abs(e.x)))*(1.-.45*smoothstep(-.0035,.0,up));
   ball=mix(ball,mix(vec3(.050,.022,.008),vec3(.016,.008,.004),smoothstep(.0030,.0056,ir)),ink(ir-.0060,px*.8));ball=mix(ball,vec3(.0015),ink(ir-.0027,px*.8));
   // from a few steps away an eye is one small dark thing: no white, no shine
   float nigh=1.-smoothstep(.0017,.0040,px);ball=mix(vec3(.085,.055,.043),ball*mix(.72,1.,1.-smoothstep(.0008,.0020,px)),nigh);
   alb=mix(alb,ball,eye);rough=mix(rough,mix(.62,.16,nigh),eye);
   catch_=ink(length(ie-vec2(.0019*sign(b.x),.0021))-.0011,px*.5)*eye*(1.-smoothstep(.0010,.0024,px));
   float lash=max(.0010,px*.55)*(.8+.5*smoothstep(-.01,.012,e.x));alb=mix(alb,vec3(.010,.006,.005),ink(abs(up-.0006)-lash,px*.6)*ink(abs(e.x-.0006)-.0146,px)*f*.95);
   alb=mix(alb,alb*vec3(.55,.42,.40),ink(abs(lo+.0001)-.0005,px)*ink(abs(e.x)-.012,px)*f*.55);
   alb=mix(alb,alb*.58,ink(abs(e.y-top-.0036-shut*.001)-.0006,px)*ink(abs(e.x)-.0125,.003)*f*(.55+.3*age));
   // brows, hair by hair
   float bx=clamp((x-.012)/.042,0.,1.),by=1.6212+.0052*sin(bx*2.3)-.0022*smoothstep(.040,.056,x)+smile*.0007-tired*.0008+open*.0006,th=(male>.5?.0036:.0024)*(1.-.65*smoothstep(.038,.056,x));
   th=max(th,px*1.1);float br=1.25*ink(abs(y-by)-th*.75,px*.7+.0009)*ink(abs(x-.0335)-.0215,.004)*f,hr=n2(vec2((x*1.0+y*.45)*1500.,(y-x*.3)*330.));
   alb=mix(alb,mix(vC*.10+vec3(.010),vec3(.16,.15,.14),step(.75,age)*.8),br*clamp(.45+hr*.75,0.,1.));
   // nose: the wings and the shadow under it, two nostrils
   alb=mix(alb,alb*.72,ink(abs(length(vec2((x-.0118)*1.25,y-1.5612))-.0062)-.0008,px)*step(.011,x)*step(y,1.566)*f*.55);
   alb=mix(alb,alb*vec3(.20,.13,.11),ink(dot2(vec2(x-.0070,y-1.5578-.12*(x-.007)),vec2(.0040,.0022))-1.,.45)*f);
   alb=mix(alb,alb*vec3(.72,.62,.60),ink(dot2(vec2(b.x,y-1.5550),vec2(.010,.0030))-1.,.7)*f*.6);
   // lips and the line between them
   float mw=.0232+.0016*smile,q=clamp(b.x/mw,-1.,1.),my=1.5322+(.0042*smile-.0022*tired+.0012*(seed-.3))*q*q-.0004*q*q,dy=y-my,
    up_=(.0066-.0026*exp(-b.x*b.x/.000022))*(1.-q*q*.85),dn=.0088*(1.-q*q)*(male>.5?.86:1.);
   float lips=ink(max(dy-up_,-dy-dn-open*.001),px*.9+.0004)*ink(abs(b.x)-mw,px)*f;
   vec3 lip=alb*(male>.5?vec3(.86,.60,.57):vec3(.92,.45,.47));lip*=dy>0.?.80:1.0+.12*exp(-pow((dy+.0042)/.0022,2.)-pow(b.x/.011,2.));lip*=.92+.16*n2(vec2(b.x*900.,y*200.));
   alb=mix(alb,lip,lips*(male>.5?.85:.95));rough=mix(rough,.34,lips);
   float gap=ink(max(dy-.0002,-dy-.0004-step(.02,open)*.0036),px*.6)*ink(abs(b.x)-mw*(1.-.3*step(.05,open)),px)*f;
   alb=mix(alb,vec3(.045,.012,.010),ink(abs(dy)-max(.00062,px*.38),px*.6)*ink(abs(b.x)-mw*.96,px)*f);
   alb=mix(alb,dy>-.0013&&abs(b.x)<mw*.55?vec3(.30,.27,.22):vec3(.020,.006,.006),gap*smoothstep(.04,.25,open));
   alb=mix(alb,alb*.66,ink(dot2(vec2(x-mw-.0006,y-my-.0002),vec2(.0022,.0028))-1.,.6)*f*.7);
   alb*=1.+.07*ink(abs(x-.0042)-.0011,px)*step(1.539,y)*step(y,1.553)*f;
   alb=mix(alb,alb*.80,ink(dot2(vec2(b.x,y-1.5195),vec2(.014,.0035))-1.,.6)*f*.6);
   // a shaved beard shows blue-grey, a day's growth shows as dots
   if(male>.5){float bd=smoothstep(1.556,1.536,y+.012*smoothstep(.02,.05,x))*smoothstep(1.478,1.495,y)*(1.-lips)*smoothstep(.0,.03,b.z),st=step(.5,fract(seed*3.1));
    alb=mix(alb,alb*vec3(.74,.77,.82),bd*(.25+.5*st)*fract(seed*7.7+.3));alb=mix(alb,alb*.45,bd*st*step(.74,n2(b.xy*900.+b.z*700.))*fine);
    float bb=smoothstep(1.548,1.530,y+.014*smoothstep(.02,.05,x))*smoothstep(1.472,1.488,y)*(1.-lips)*smoothstep(-.02,.02,b.z)*step(1.5,male);if(bb>0.){float hr_=n2(vec2(b.x*900.+b.z*650.+n2(b.xy*300.)*3.,y*330.));alb=mix(alb,vIn*(.5+1.1*hr_)+.002,bb*(.66+.3*hr_));rough=mix(rough,.8,bb);h+=bb*hr_*.0011;}}
  }else if(b.y<.9){ // a hand: knuckles, finger joints and tips redder than the back
   float kn=exp(-pow((b.y-.768)/.010,2.))+.6*exp(-pow((b.y-.733)/.008,2.))+.8*smoothstep(.722,.690,b.y);alb=vC*(.97+.06*n2(b.xy*60.+b.z*50.));alb*=mix(vec3(1.),vec3(1.05,.82,.78),min(kn,1.)*.75);h-=.0004*exp(-pow((b.y-.735)/.003,2.));rough=.55;}
  if(mark==16){float x=abs(b.x),y=b.y,f=smoothstep(.01,.045,b.z),smile=vMood.y,lum=dot(alb,vec3(.3,.55,.15))/max(dot(vC,vec3(.3,.55,.15)),.004),mw=.0232,q=clamp(b.x/mw,-1.,1.),dy=y-1.5322+.0004*q*q,lips=ink(max(dy-.0060*(1.-q*q*.8),-dy-.0085*(1.-q*q)),px+.0006)*f;vec2 e=vec2(x-.0318,y-1.6035);
   // lines: from the nose past the mouth, under the eye, across the forehead, round the eyes' corners
   float fold=ink(abs(x-.0172-(1.564-y)*.44-.004*sin((1.564-y)*90.))-.0010,px+.0012)*smoothstep(1.527,1.542,y)*smoothstep(1.566,1.558,y)*f;
   alb*=1.-fold*(.10+.28*age+.14*smile);h-=fold*.0009*(age+smile*.6);
   float fh=ink(abs(fract((y-1.640+.002*sin(b.x*60.+seed*9.)+.0016*sin(b.x*190.+y*300.))/.0105)-.5)-.40,.08)*step(1.638,y)*step(y,1.672)*smoothstep(.052,.030,x)*f*step(.4,age);
   alb*=1.-.13*age*fh*n2(vec2(b.x*90.,y*40.));h+=fh*.0004;
   float crow=ink(abs(fract(atan(y-1.6035,x-.047)*3.2)-.5)-.42,.07)*smoothstep(.046,.050,x)*smoothstep(.062,.054,x)*smoothstep(.012,.006,abs(y-1.6035))*f;alb*=1.-.18*age*crow;h-=crow*.00012*age;
   if(mug>=0){
   /* brows are the colour of the head's hair; age draws the mouth thinner, hoods the lids, bags under the eyes, spots the skin and opens its pores */
   {float bx=clamp((x-.012)/.042,0.,1.),by=1.6212+.0052*sin(bx*2.3)-.0022*smoothstep(.040,.056,x),br=ink(abs(y-by)-.0042,.0022)*ink(abs(x-.0335)-.0222,.004)*f,dk=smoothstep(.92,.45,lum);
    alb=mix(alb,vIn*.5*(.7+.7*n2(vec2((x+y*.45)*1500.,(y-x*.3)*330.)))+.006,br*dk*.6*smoothstep(.3,.6,age)); /* a young face keeps the brows it came with */}
   if(age>.18){float k=smoothstep(.15,1.,age);vec2 sk=vec2(atan(b.x,b.z+.01)*.085,b.y) /* or the marks run in streaks down the side of the head */;float pr=n2(sk*1200.)-.5,sp=smoothstep(.55,.80,n2(sk*260.+seed*17.)*n2(sk.yx*170.+3.));
    alb=mix(alb,alb*vec3(.78,.64,.52),sp*k*.45);alb*=1.+pr*.08*k*fine;h+=pr*.00012*k*fine+(n2(sk*290.)-.5)*.00022*k*fine;
    float bag=ink(abs(dot2(e+vec2(0.,.0012),vec2(.0175,.0105))-1.)-.10,.22)*smoothstep(-.002,-.007,e.y)*f;alb*=1.-.15*k*bag;h-=.00014*k*bag; /* more than this and the bump draws a ring like an eyeglass */
    float hood=ink(abs(e.y-.0095+e.x*e.x*22.)-.0012,px+.0006)*ink(abs(e.x-.002)-.0140,.003)*f;alb*=1.-.26*k*hood;h-=.0002*k*hood;
    float thin=lips*max(smoothstep(.0022,.0052,dy),smoothstep(.0030,.0065,-dy));alb=mix(alb,vC*.93,thin*k*.85);
    float pl=ink(abs(fract((b.x+n2(b.xy*300.)*.0012)/.0043)-.5)-.40,.10)*smoothstep(.0052,.0068,dy)*smoothstep(.0135,.0105,dy)*ink(abs(b.x)-.015,.004)*f;alb*=1.-.14*k*pl;
    float mar=ink(abs(x-.0262-(1.526-y)*.22)-.0011,px+.0012)*smoothstep(1.500,1.512,y)*smoothstep(1.532,1.522,y)*f;alb*=1.-.26*k*mar;h-=.0002*k*mar;
    alb=mix(alb,alb*vec3(1.06,.90,.86),k*.5*ink(dot2(vec2(x-.048,y-1.566),vec2(.022,.016))-1.,.8)*f);}
   }
  }
  else if(b.y>1.40&&b.y<1.56){ /* the neck: shaded by the jaw above and by the collar round its foot, two cords down the front */
   float fr_=smoothstep(-.01,.03,b.z);alb*=1.-.26*smoothstep(1.478,1.448,b.y)-.16*smoothstep(1.478,1.505,b.y)*smoothstep(1.520,1.492,b.y)*fr_;float cord=exp(-pow((abs(b.x)-.012-(b.y-1.45)*.42)/.0065,2.))*smoothstep(1.445,1.46,b.y)*smoothstep(1.525,1.49,b.y)*fr_;h+=cord*.0013+(n2(b.xy*330.+b.z*210.)-.5)*.0004*fine;alb*=.97+.06*cord;}
 }else if(fab==8){
  if(mark==41){if(abs(dot(n,normalize(cameraPosition-P)))<.55*n2(b.xy*420.+b.z*310.)-.06)discard;float a=atan(b.x,b.z),s=n2(vec2(a*38.,b.y*240.)+n2(vec2(a*17.,b.y*110.))*2.5),s2=n2(vec2(a*80.+seed*9.,b.y*520.));alb*=.55+.75*s+.35*s2*fine;if(vO<.86&&b.y>1.54){float k=clamp((vO-.8)*5./.22,0.,1.),gr=n2(vec2(a*290.,b.y*130.));if(k*1.2<gr*.8+(ign-.5)*.05+.08)discard;}h=(s*.0030+s2*.0010)*fine;rough=.72;}
  else if(mark>=20&&mark<=21){ // a lock: fine hairs across it, parting towards the tip
   float u=(vZ-20.)/.9,al=vO,a=atan(b.x,b.z),s=n2(vec2(u*5.+a*47.+b.y*31.,al*1.7+seed*13.));
   if(s+(ign-.5)*(.22+.40*al)<smoothstep(.38,1.,al)*.80-.06+smoothstep(.62,1.,abs(u-.5)*2.)*.24)discard;
   float st=n2(vec2(u*13.+a*71.,al*2.+b.y*9.));alb*=.70+.60*st+.18*n2(vec2(u*40.+a*90.,al*5.));alb=mix(alb,alb*1.5+vec3(.004,.002,0.),step(.82,n2(vec2(a*23.,seed*31.)))*.7);ao=.72+.28*al;rough=.5;h=st*.0009*fine;
   if(vLook.z>.28)alb=mix(alb,vec3(.20,.19,.18),step(.80,n2(vec2(u*17.+a*130.,b.y*4.)))*min(vLook.z,.6));
  }else{ // the close hair: strands run from the crown downwards, thin and uneven at the edge
   float a=b.z<-.11&&b.y<1.64?atan(b.x*3.,b.z+.14):atan(b.x,b.z),edge=(vO-.8)*5.;
   if(mark==40){ // cut short: round the ears and the neck it thins out to the skin, hair by hair
    float sz=smoothstep(.72,1.05,abs(a)),fd=mix(mix(.16,.56,sz),.26,smoothstep(1.7,2.5,abs(a))),k=clamp(edge/fd,0.,1.),gr=n2(vec2(a*210.,b.y*520.))*.55+n2(vec2(a*470.,b.y*900.+7.))*.45;gr=n2(vec2(a*270.,b.y*95.));if(k*1.2<gr*.8+(ign-.5)*.04+.08)discard;alb=mix(vSkin*.6,alb,clamp(k*.85+gr*.5-.2,0.,1.));
   }else if(vO>.795&&b.y>1.54){if(edge<.46*n2(vec2(a*230.,b.y*55.))*n2(vec2(a*61.,seed*9.))+.24*n2(vec2(a*150.,b.y*60.))-.11+(ign-.5)*.22)discard;alb=mix(vSkin*.72,alb,clamp(edge*3.0+n2(vec2(a*260.,b.y*70.))*.9-.38,0.,1.));}
   float s=n2(vec2(a*34.+n2(b.xy*25.)*3.,b.y*9.+seed*20.)),s2=n2(vec2(a*90.+b.y*40.,b.y*30.));alb*=.66+.50*s+.25*s2*fine;h=(s*.0016+s2*.0004)*fine;rough=.55;if(vLook.z>.28)alb=mix(alb,vec3(.20,.19,.18),step(.77,n2(vec2(a*190.,b.y*11.+seed)))*min(vLook.z,.6));
   if(mark>=26&&mark<=34&&b.y>1.665&&b.z>-.055){float px_=float(mark-30)*.008;float d=abs(b.x-px_-.0015*(n2(vec2(b.z*200.,3.))-.5));alb=mix(alb,vSkin*.5,ink(d-.0011,px*.7)*.85);}
  }
 }else{
  float wr=n2(vec2(b.x*14.+b.z*9.,b.y*30.+b.x*11.)+seed*40.)+.3*n2(vec2((b.x+b.z)*40.,b.y*75.));
  h=(wr-.65)*.0030*(fab==2?1.5:fab==3?.35:fab==6?0.:1.);
  // folds that hang and gather: broad soft ridges, closest at the waist
  if(fab!=6&&fab!=3&&dist<9.){float fo=n2(vec2((b.x*1.3+b.z)*24.+seed*7.,b.y*7.+b.x*4.))-.5;h+=fo*.0050;ao*=1.+fo*.20;float wz=exp(-pow((b.y-1.04)/.08,2.)),cr=n2(vec2((b.x+b.z*.7)*22.+seed*3.,b.y*75.+b.x*30.))-.5;wz*=fab==5?.25:1.;h+=cr*.0032*wz;ao*=1.+cr*.14*wz;}
  if(fab==0){float wv=n2(b.xy*700.+b.z*400.);alb*=1.+(wv-.5)*.28*fine;rough=.93;}
  if(fab==1){float tw=sin((b.x+b.z+b.y*.7)*1100.),wn=n2(vec2((b.x+b.z)*800.,b.y*90.));alb*=1.+(tw*.10+(wn-.5)*.35)*fine;alb*=1.+.09*exp(-pow((abs(b.x)-.09)/.032,2.)-pow((b.y-.70)/.13,2.))*step(.03,b.z); /* worn paler on the thigh */rough=.90;}
  rough=.93;if(fab==2){rough=slot==1&&mark==14?.66:.80;}
  if(fab==3){rough=slot==4?.40:.48;alb*=.85+.3*n2(b.xy*260.+b.z*180.);}
  if(fab==4){float kn=sin(b.x*900.+b.z*900.)*sin(b.y*700.);alb*=1.+(kn*.10+(n2(b.xy*300.)-.5)*.2)*fine;rough=.95;}
  if(fab==5){rough=.66;alb*=1.+.10*smoothstep(.55,.75,n2(b.xy*45.+b.z*30.))*fine;}
  if(fab==6){float wx=sin(b.x*520.+b.z*130.),wy=sin((b.y*1.7+b.z)*420.),w_=(mod(floor(b.x*83.+b.y*9.)+floor(b.z*83.+b.y*67.),2.)<1.?wx:wy);alb*=1.+w_*.28*fine+(n2(b.xz*40.)-.5)*.4;h=w_*.0012*fine;rough=.8;}
  // real cloth: panels of garments from a sheet of pictures (bake/cloth.py), wrapped round the trunk, the arms and the legs. They bring their own seams, buttons, pockets and folds
  bool pic=false;if(uClothN.y>.5&&fab!=6&&fab!=3){vec3 tx=vec3(1.);
   if(slot==1&&mark>9&&mark<18&&vCut.x>=0){int c=vCut.x;float hem=hangs&&c==5?.68/* a coat is the cardigan drawn out long */:c==11?.98:c==4?.88:c==6||c==8?.89:c==9||c==10||c==5?.87:c==2||c==3||c==7?.96:.93;vec2 r=round_(b.xz+vec2(0.,.01));int bk=c==0||c==9||c==8||c==6?12:c==10||c==11?15:c==1?14:13;/* a back that is not there yet is plain cloth */bool none=r.y<=.5&&float(bk/4)>uClothN.y-.5;
    if(r.y>.5||c!=4&&c!=5){{/* below the inside of the collar, which the neck would hide */float top_=r.y<=.5?.02:c==3||c==7?.115:c==1?.095:c==2?.08:.05;tx=none?cloth(3,vec2(.12+.76*r.x,.17+.74*(1.462-b.y)/(1.462-hem))):cloth(r.y>.5?c:bk,vec2(r.x,mix(top_,1.,(1.462-b.y)/(1.462-hem))));}}else tx=cloth(c,vec2(r.x*.3+(r.x<.5?.0:.7),(1.462-b.y)/(1.462-hem)));pic=true;if(c==5&&b.y<1.)tx=max(tx,vec3(.62)); /* the coat's picture has black where it ran out beside the pockets */if(b.y<hem+.02)tx=mix(cloth(3,vec2(r.x,.3+fract(b.y*1.3)*.6)),tx,smoothstep(hem-.03,hem+.02,b.y));}
   else if(slot==1&&(mark==1||mark==2)&&vCut.x>=0&&vCut.x!=7/* a dress is one plain cloth, sleeves and all */){float s=mark==1?1.:-1.,a=atan(b.z,s*(b.x-s*.195));tx=cloth(vCut.x==4?4:3,vec2(.5+a*(vCut.x==4?.13:.095),vCut.x==4?(1.462-b.y)/.58:.44+(1.43-b.y)*.86));if(vCut.x!=4){vec3 av=textureLod(uCloth,(vec2(.34,.5)+vec2(vCut.x%4,vCut.x/4))/uClothN,5.).rgb /* the tone of the body of the same garment */;tx=mix(min(av*av*2.5,vec3(1.1)),min(tx,vec3(1.15)),.45*smoothstep(1.32,1.22,b.y)/* the top of the sleeve takes the body's tone, not the picture's own shine */);}}
   if(slot==1&&mark>9&&mark<18&&vCut.x>=0&&vCut.x!=4/* a quilted coat keeps its ribs */){float sh=smoothstep(.10,.18,abs(b.x))*smoothstep(1.24,1.34,b.y);if(sh>0.){ /* the shoulder and the top of the sleeve are one cloth: both take the garment's own tone */vec3 av=textureLod(uCloth,(vec2(.34,.5)+vec2(vCut.x%4,vCut.x/4))/uClothN,5.).rgb;tx=mix(tx,min(av*av*2.5,vec3(1.1)),sh);}}
   else if(slot==2&&vCut.y>=0&&mark>2&&mark<16){vec2 r;if(mark==15)r=round_(b.xz);else{float s=mark==3?1.:-1.;r=round_(vec2(b.x-s*.09,b.z));r.x=.5+(r.y>.5?1.:-1.)*s*.25+(r.x-.5)*.5;}int pn=vCut.y==0&&r.y<.5?19:16+vCut.y;float v=mix((1.03-b.y)/.54,.5+(.76-b.y)/1.37,smoothstep(.80,.72,b.y));tx=cloth(pn,vec2(r.x,v));pic=true;
    /* the picture's crease runs the whole leg like a painted stripe: most of it is taken out */if(mark!=15){float cr=exp(-pow((abs(b.x)-.09)/.022,2.))*.8*smoothstep(.93,.84,b.y);if(cr>.03)tx=mix(tx,(cloth(pn,vec2(r.x-.055,v))+cloth(pn,vec2(r.x+.055,v)))*.5,cr);}}
   if(slot==2)tx=min(tx,vec3(1.3));float lum=dot(tx,vec3(.25,.6,.15)),near_=1.-smoothstep(4.,16.,dist);alb*=mix(vec3(1.),tx,.95);h=mix(h,h*.4+(min(lum,1.2)-1.)*.0024,near_);}
  // folds where the body bends, and in cloth that hangs: tone as well as relief
  if(mark>0&&mark<5&&slot!=0){float g=folds(b,mark,mark==1?vBend.x:mark==2?vBend.y:mark==3?vBend.z:vBend.w,seed);h+=g*1.15;ao*=clamp(1.+g*30.,.68,1.14);}
  if(slot==1&&!hangs&&mark>9&&mark<18&&mark!=14){float a=atan(b.x,b.z),g=sin(b.y*125.+2.2*sin(a*2.+seed*9.)+sin(a*5.+b.y*20.))*exp(-pow((b.y-1.04)/.055,2.))*.0022+sin((b.y-abs(b.x)*.75)*105.+seed*5.)*smoothstep(.09,.16,abs(b.x))*exp(-pow((b.y-1.26)/.07,2.))*.0020;h+=g;ao*=1.+g*30.;}
  if(hangs){float g=drape(b,seed,vMe.z);h+=g;ao*=clamp(1.+g*20.,.74,1.12);}
  if(vCut.x==7&&slot==1&&(mark==0||mark>9)){ /* a dress: princess seams from shoulder to hem, side seams, a waist band with the skirt gathered under it, two rows of stitching at the hem */
    float a=atan(b.x,b.z),xs=.062+max(0.,1.04-b.y)*.10,ps=ink(abs(abs(b.x)-xs)-.0009,px)*step(b.y,1.34)+ink(abs(abs(a)-1.5708)-.009,.006)*step(b.y,1.28),wb=ink(abs(b.y-1.052)-.022,px),ed=ink(abs(abs(b.y-1.052)-.023)-.0009,px),hm=ink(abs(b.y-.488)-.0009,px)+ink(abs(b.y-.478)-.0007,px);
    float gat=sin(a*46.+2.*sin(a*7.+seed*9.))*exp(-max(0.,1.03-b.y)/.07)*step(b.y,1.03);h+=gat*.0022+wb*.0012-ps*.0008-(ed+hm)*.0007;alb*=1.-.20*min(ps+ed*1.4+hm,1.);ao*=(1.+gat*.07)*(1.-.07*wb);alb*=.97+.06*n2(b.xy*500.+b.z*300.)*fine;rough=.9;}
  if(mark==15){h+=sin((b.y-abs(b.x)*.8)*170.+n2(b.xy*40.)*3.)*.003*exp(-pow((b.y-.86)/.045,2.))*step(0.,b.z);float fly=ink(abs(b.x-.012)-.0012,px)*step(.86,b.y)*step(b.y,1.0)*step(.04,b.z);alb*=1.-.35*fly;alb=mix(alb,vec3(.05,.028,.016),ink(abs(b.y-1.005)-.018,px)*step(1.5,float(fab==1)+fract(seed*5.7)*2.));}
  // fronts: zips, buttons, knots, pockets, quilting
  if(mark==10&&!pic){float op=(b.y-1.27)*.36;if(front&&abs(b.x)<op){alb=vIn;h=0.;rough=.9;ao*=.9;}alb*=1.-.45*ink(abs(abs(b.x)-max(op,0.))-.0035,px)*step(1.27,b.y)*float(front);
   if(front&&b.y<1.27){alb=mix(alb,vec3(.20,.20,.19),ink(abs(b.x)-.0030,px)*(.6+.4*step(.5,fract(b.y*260.)))*.8);alb*=1.-.5*ink(abs(abs(b.x)-.008)-.0008,px);h+=.0025*exp(-pow((abs(b.x)-.009)/.004,2.));}
   alb*=1.-.45*ink(abs(abs(b.x)-.092-(1.09-b.y)*.35)-.0018,px)*step(.99,b.y)*step(b.y,1.11)*float(front);alb*=1.-.3*ink(abs(b.y-.965)-.0015,px);}
  if((mark==11||mark==17)&&!pic){if(mark==11){float op=(b.y-1.34)*.5;if(front&&abs(b.x)<op&&b.y>1.34){alb=fab==4?vIn:vC*.0+mix(vC,vIn,.5);ao*=.85;}
    if(front){alb*=1.-.35*ink(abs(b.x-.016)-.0009,px)*step(b.y,1.36);h+=.0018*exp(-pow(b.x/.014,2.));float by=abs(fract((b.y-.02)/.085)-.5)*.085;float bt=ink(length(vec2(b.x,by))-.0072,px)*step(b.y,1.33);alb=mix(alb,vC*.25+vec3(.02),bt);h+=bt*.002;
     if(fab==4){float pk=ink(abs(b.y-1.06)-.0015,px)*step(.055,abs(b.x))*step(abs(b.x),.13)+ink(abs(b.y-1.29)-.0015,px)*step(.05,abs(b.x))*step(abs(b.x),.115);alb*=1.-.45*pk;}}}
   else alb*=1.-.3*ink(abs(b.y-.99)-.0012,px);}
  if(mark==12&&front&&!pic){float yy=b.y,flap=yy>1.30?(1.455-yy)*.75:.116+(1.30-yy)*.04;float seam=ink(abs(b.x+flap*step(.0,1.0))-.0022,px)*step(1.0,yy);alb*=1.-.35*seam;
    float kx=-flap,by=abs(fract((yy-.04)/.095)-.5)*.095;if(yy<1.36&&yy>.96){float fr_=ink(abs(by)-.0032,px)*ink(abs(b.x-kx)-.022,px)+ink(length(vec2(b.x-kx,by))-.006,px);alb=mix(alb,vC*.45+vec3(.006),min(fr_,1.));h+=min(fr_,1.)*.002;}}
  if(mark==13&&!pic){if(front){float pk=ink(abs(b.y-1.10+max(0.,abs(b.x)-.07)*1.2)-.0016,px)*step(abs(b.x),.115)+ink(abs(abs(b.x)-.085-(1.10-b.y)*.55)-.0016,px)*step(.96,b.y)*step(b.y,1.085);alb*=1.-.4*min(pk,1.);
    float ds=ink(abs(abs(b.x)-.022-(1.42-b.y)*.04)-.0032,px)*step(1.24,b.y)*step(b.y,1.43);alb=mix(alb,vec3(.55,.53,.50),ds*.85);h+=ds*.002;}h+=sin((b.x+b.z)*420.)*.0007*smoothstep(.975,.955,b.y)*fine;}
  if(mark==14&&!pic){float q=abs(fract((b.y-.02)/.082)-.5);h+=.010*(1.-pow(1.-2.*q,3.))*.5-.004;ao*=1.-.3*smoothstep(.40,.5,q);if(front)alb*=1.-.5*ink(abs(b.x)-.003,px);}
  if(mark>0&&mark<3&&abs(b.y-.875)<.012)alb*=.82;
  // the ribbed bands of a knitted top
  if(slot==1&&mark==13&&b.y<.972){h+=sin((b.x+b.z*.7)*900.)*.0009*fine;alb*=.9;}
  // a rucksack strap: bound edges, two rows of stitches, a coarse weave
  if(vZ>41.9&&slot==5){float u=(vZ-42.)/.9,e=abs(u-.5)*2.;alb*=1.-.45*smoothstep(.80,.92,e);float st=ink(abs(e-.62)-.035,.03)*step(.45,fract(b.y*170.+b.z*170.));alb=mix(alb,alb*1.5+.02,st*fine);h+=(1.-e*e)*.002-st*.0004+sin(b.y*900.+b.x*600.)*sin(b.y*900.-b.x*600.)*.00025*fine;rough=.72;}
  if(mark==18){float t=step(.5,fract(b.y*230.));alb=vec3(.085,.082,.075)*(.5+t);rough=.30;h=t*.0006*fine;ao=max(ao,.85);}
 }
 // black cloth still gives back a little light, or its folds are lost
 fThin=vCut.x==7&&slot==1?.18+.5*smoothstep(1.05,.85,b.y):0.;
 if(fab<7&&slot!=8)alb+=.014*(1.-smoothstep(.0,.06,dot(alb,vec3(.3,.55,.15))))*vec3(.95,1.,1.1);
 fRough=rough;fH=h;fAo=ao*(.72+.28*smoothstep(0.,.7,b.y));fCatch=catch_;fDist=dist;fFab=fab;fAlb=alb;}
`
// bumps from the height, by the way it changes across the screen
const BUMP = `{vec3 p_=-vViewPosition,dx=dFdx(p_),dy=dFdy(p_),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1),k=1.-smoothstep(5.,14.,fDist);vec3 g=sign(det)*(dFdx(fH)*r1+dFdy(fH)*r2)*k;vec3 nn=abs(det)*normal-g;if(dot(nn,nn)>1e-20)normal=normalize(nn);}`
// how the skin lets light round its edge, how hair shines across its strands, the soft fuzz on cloth
const LIT = `reflectedLight.indirectDiffuse*=fAo;reflectedLight.indirectSpecular*=fAo;reflectedLight.directDiffuse*=mix(1.,fAo,.6);
#if NUM_DIR_LIGHTS>0
{vec3 sd=directionalLights[0].direction,sc=directionalLights[0].color,up=viewMatrix[1].xyz;float nl=dot(normal,sd),nv=max(dot(normal,geometryViewDir),0.),ny=dot(normal,up),rim=pow(1.-nv,3.);
 vec3 sky=vec3(0.),gnd=vec3(0.);
 #if NUM_HEMI_LIGHTS>0
 sky=hemisphereLights[0].skyColor;gnd=hemisphereLights[0].groundColor;
 #endif
 // what the sunlit lawn and paths throw back up at somebody standing on them
 vec3 bounce=sc*max(dot(sd,up),0.)*.085*vec3(1.,.94,.78)*clamp(.75-.5*ny,0.,1.);
 float seen=clamp(dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(fAlb*sc,vec3(.106))*max(nl,0.),1e-4),0.,1.)*step(.02,nl)+step(nl,.02)*step(.0,nl+.3)*.5;
 if(fFab==7){float w=clamp((nl+.5)/1.5,0.,1.);reflectedLight.directDiffuse+=fAlb*sc*.3183*max(w-max(nl,0.),0.)*vec3(1.,.40,.28)*.45*seen;
  // a face turned from the sun is still lit by the whole sky and the ground, and its sheen shows its shape
  reflectedLight.indirectDiffuse+=fAlb*.3183*(sky*(.52+.2*ny)+gnd*.25+bounce*1.6+sky*vec3(.09,.03,.02))*fAo;reflectedLight.indirectSpecular+=(sky*(.5+.5*ny)+bounce)*(.005+.030*rim)*fAo*(1.-.6*smoothstep(1.645,1.68,vB.y));}
 else if(fFab==8){vec3 t=normalize(up-normal*dot(normal,up)),H=normalize(geometryViewDir+sd);float th=dot(t,H)+(n2(vec2(atan(vB.x,vB.z)*90.,3.))-.5)*.25+.08,s=pow(max(1.-th*th,0.),40.)*.8+pow(max(1.-(th-.28)*(th-.28),0.),12.)*.25;reflectedLight.directSpecular=reflectedLight.directSpecular*.25+sc*seen*.045*s*(vC*5.+.10)*smoothstep(-.1,.4,nl+.3);reflectedLight.indirectDiffuse+=fAlb*.3183*(sky*.15+bounce)*fAo;}
 else{if(fRough>.7){reflectedLight.directSpecular*=.25;reflectedLight.indirectSpecular*=.5;} /* matt cloth: no glare off a shoulder seen edge-on */reflectedLight.indirectDiffuse+=fAlb*.3183*bounce*fAo;
  /* thin cloth lets the sun through, most at the edges of a skirt seen against it */
  if(fThin>0.){float thr=pow(max(dot(-geometryViewDir,sd),0.),3.)*.3+max(-nl,0.)*.1;reflectedLight.indirectDiffuse+=fAlb*sc*.3183*thr*(.5+.8*rim)*fThin;}
  // black cloth shows its shape by a soft sheen more than by its colour
  float dark=(1.-smoothstep(.015,.09,dot(fAlb,vec3(.3,.55,.15))))*(fFab==3?.4:1.);reflectedLight.indirectSpecular+=dark*fAo*(sky*(.5+.5*ny)*(.004+.016*pow(1.-nv,1.5))+sc*seen*.007*pow(max(dot(normal,normalize(sd+geometryViewDir)),0.),4.));reflectedLight.indirectDiffuse+=(fAlb*.55+.005)*(sky*.30+sc*seen*.025)*rim*fAo*(fFab==4||fFab==0?.65:.40);}}
#endif
`
// two sheets of pictures, both optional: without them everything is drawn by the shader alone
export const FACES = { uFaces: { value: null }, uFaceN: { value: new T.Vector2(4, 0) }, uCloth: { value: null }, uClothN: { value: new T.Vector2(4, 0) } }
export function skinned(body) {
  const m = new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide }); m.customProgramCacheKey = () => 'uvaFolk'
  m.onBeforeCompile = s => { Object.assign(s.uniforms, FACES, { uBody: { value: body }, night: U.night })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <beginnormal_vertex>', VB).replace('#include <begin_vertex>', 'vec3 transformed=q;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FH).replace('#include <color_fragment>', 'look_();diffuseColor.rgb=fAlb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fRough;').replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(fCatch*.22*(1.-.8*night));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIT) }
  return m
}
// the shadow of each on the ground: dark under the feet, and a soft one leaning away from the sun wherever the sun reaches that ground
export function shadow(uS) {
  const m = new T.ShadowMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  m.customProgramCacheKey = () => 'uvaFolkShade'
  m.onBeforeCompile = s => { s.uniforms.uS = uS
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 spot;uniform vec4 uS;varying vec2 q;varying float L;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', 'vec2 d=uS.xy,e=vec2(-d.y,d.x);L=uS.z*spot.w;q=vec2(position.x,position.z*.5+.5);vec2 w=d*(q.y*(L+.7)-.35)+e*position.x*.36;vec3 transformed=vec3(spot.x+w.x,spot.y+.035,spot.z+w.y);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uS;varying vec2 q;varying float L;').replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', 'float y=q.y*(L+.7)-.35,x=q.x*.36;float b=smoothstep(.34,.06,abs(x))*smoothstep(-.15,.1,y)*(1.-smoothstep(L*.5,L+.3,y)),f=smoothstep(.34,.03,length(vec2(x,y)));gl_FragColor=vec4(.0,.0,.01,clamp(b*(b>0.?getShadowMask():0.)*uS.w+f*.42,0.,.62));') }
  return m
}
