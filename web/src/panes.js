// A window of an ordinary building, shared by the painted walls (world.js) and the dressed ones (ordinary.js):
// what is behind the glass (blinds, curtains, a room traced by the view ray), what the glass reflects, and which rooms are lit at which hour.

// the share of rooms with a lamp on, by the clock. A guess at how a university town lives, not a survey
const CLOCK = [[0, .15], [1, .06], [2, .025], [5, .025], [6.5, .2], [8, .2], [9.5, .1], [16, .14], [17.5, .36], [19.5, .5], [21, .46], [22.5, .32], [24, .15]]
export const litAt = t => { for (let i = 1; i < CLOCK.length; i++) if (t <= CLOCK[i][0]) { const [a, x] = CLOCK[i - 1], [b, y] = CLOCK[i]; return x + (y - x) * (t - a) / (b - a) } return .15 }

/* needs vn() and h21() from world.js, and the uniforms night, lit.
   box1: how much of a pixel w wide, d from the middle of a strip of half width h, lies inside the strip; a thin bar fades instead of flickering.
   glazing: p metres on the glass (x from the middle, y from the sill), sz of the window, D the view ray (x along the wall, y up, z into it),
   R the reflected ray in the world, seed of this room, share of this building's rooms that are lit, fw metres to a pixel, sky the colour of the horizon (the fog's).
   out: alb takes daylight like any surface, emi is light of its own, lamp is the colour of the lamp if the room is lit (else 0) */
export const GLAZING = `uniform float lit;
float box1(float d,float h,float w){return clamp((min(d+.5*w,h)-max(d-.5*w,-h))/w,0.,1.);}
float box2(vec2 p,vec2 h,float w){return box1(p.x,h.x,w)*box1(p.y,h.y,w);}
void glazing(vec2 p,vec2 sz,vec3 D,vec3 R,float nv,float seed,float share,float fw,vec3 sky,out vec3 alb,out vec3 emi,out vec3 lamp){
  float a=fract(seed*7.31),b=fract(seed*17.77),c=fract(seed*39.17),e=fract(seed*71.93),g=fract(seed*113.3);float amb=dot(sky,vec3(.3,.5,.2));
  float fine=1.-smoothstep(.07,.22,fw),on=step(fract(seed*53.71),lit*share);vec3 tone=g<.62?vec3(1.,.56,.22):g<.9?vec3(1.,.74,.44):g<.965?vec3(.86,.90,1.):vec3(.36,.52,1.);tone*=.55+.75*fract(seed*29.3);lamp=on*tone*night;
  vec2 sl=D.xy/D.z;
  /* the room: a box behind the glass, wider and taller than the window */
  float rw=max(sz.x*.5+.45+.7*c,1.5),yf=-.85,yc=sz.y+.45,deep=2.6+1.8*e;vec3 o=vec3(p,0.),d=vec3(D.xy,D.z);
  float tb=deep/d.z,tx=abs(d.x)>1e-4?(sign(d.x)*rw-o.x)/d.x:1e5,ty=abs(d.y)>1e-4?((d.y>0.?yc:yf)-o.y)/d.y:1e5,t=min(tb,min(tx,ty));vec3 h=o+d*t;
  vec3 wall=a<.34?vec3(.42,.36,.27):a<.64?vec3(.46,.44,.40):a<.84?vec3(.30,.34,.33):vec3(.40,.27,.21);vec3 rc;
  if(t==tb){rc=wall;float fx=h.x/rw;float soft=max(fw*1.5,.02);float cab=smoothstep(soft,-soft,(abs(fx-(b-.5)*1.1)-.26)*rw)*smoothstep(soft,-soft,h.y-.35-1.1*c);float pic=smoothstep(soft,-soft,(abs(fx+(c-.5)*1.3)-.16)*rw)*smoothstep(soft,-soft,abs(h.y-1.25)-.28);rc=mix(rc,vec3(.09,.055,.035),cab*fine);rc=mix(rc,vec3(.10,.13,.17),pic*fine*(1.-cab));}
  else if(t==tx)rc=wall*.72*(1.-.45*step(.6,e)*step(h.y,1.3)*step(abs(h.z-deep*.6),.5)*fine);
  else rc=d.y>0.?vec3(.62,.60,.56):vec3(.12,.075,.045);
  float inw=clamp(h.z/deep,0.,1.),lampd=length(vec3(h.x-(b-.5)*rw*.8,(h.y-yc+.3)*1.2,h.z-deep*.55));
  vec3 rm=mix(wall*.55,rc,fine);vec3 room=rm*amb*.34*(1.-.55*inw);room+=rm*lamp*(1.8/(1.+.55*lampd*lampd)+.22);
  alb=vec3(0.);
  /* curtains at the sides, hanging in folds just inside */
  if(b<.42){vec2 q=p+sl*.11;float cw=sz.x*(.10+.22*c),m=box1(abs(q.x)-sz.x*.5,cw,max(fw,.004));float fold=mix(1.,.72+.42*sin(q.x*46.+seed*40.)*sin(q.x*17.),1.-smoothstep(.015,.05,fw));vec3 cc=e<.3?vec3(.52,.47,.38):e<.55?vec3(.40,.12,.09):e<.78?vec3(.17,.25,.32):vec3(.62,.60,.56);room=mix(room,cc*fold*(amb*.22+lamp*.75),m);alb=cc*fold*.035*m;}
  /* a blind or shade let down some of the way */
  float down=a<.55?0.:fract(a*9.7)*.55+.10;down=c>.95?.93:down;
  {vec2 q=p+sl*.05;float edge=sz.y*(1.-down),m=step(.001,down)*clamp((q.y-edge)/max(fw,.003)+.5,0.,1.);float slat=mix(1.,.80+.34*smoothstep(.25,.75,fract(q.y/.062)),(1.-smoothstep(.012,.04,fw))*step(e,.55));vec3 bc=e<.55?vec3(.70,.69,.63):e<.8?vec3(.66,.58,.42):vec3(.40,.42,.42);
   room=mix(room,bc*slat*(amb*.20+lamp*(.42+.30*smoothstep(sz.y,0.,abs(q.y-sz.y*.8)))),m);alb=mix(alb,bc*slat*.045,m);
   float bar=step(.001,down)*box1(q.y-edge,.016,max(fw,.003));room=mix(room,vec3(.05)+lamp*.1,bar*.6);}
  /* the glass: the sky in its upper reflection, trees and roofs in the lower */
  float fr=.09+.78*pow(1.-nv,4.);float wob=vn(vec2(atan(R.z,R.x)*9.+seed*5.,R.y*7.+p.y*.35));
  vec3 up=mix(sky*1.05,sky*vec3(.42,.60,.98),smoothstep(.03,.55,R.y)),low=sky*vec3(.13,.15,.10);vec3 rf=mix(low,up,smoothstep(-.05,.13,R.y+.34*(wob-.5)+.05*vn(p*2.3+seed*9.)));
  emi=room*(1.-fr)+rf*fr*(.6+.8*e);alb*=1.-fr;
}
`
