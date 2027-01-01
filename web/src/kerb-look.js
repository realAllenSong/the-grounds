// What cars and street furniture are made of: one standard material (so the sun, sky, fog, shadows and lamplight reach them as they reach everything else),
// told by a number per vertex what each surface is. Plus the painted words: plates, signs, street-name blades.
import * as T from 'three'
import { patch } from './world.js'

const SIZE = 2048
export const RECT = {}   // [u0, v0, u1, v1] in the atlas, v upwards
export const BLADE = { cols: 4, w: 512, h: 80 }
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return [c, c.getContext('2d')] }
const texture = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
const font = (px, w = 'bold') => `${w} ${px}px "Helvetica Neue", Arial, sans-serif`
export const GLYPH = { x: 0, y: 260, w: 56, h: 100, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' }

export function paintAtlas() {
  const [c, g] = canvas(); g.textAlign = 'center'; g.textBaseline = 'middle'
  const box = (name, x, y, w, h, draw) => { RECT[name] = [(x + 1) / SIZE, 1 - (y + h - 1) / SIZE, (x + w - 1) / SIZE, 1 - (y + 1) / SIZE]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore() }
  const fill = (col, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h) }
  const words = (t, x, y, px, col, max) => { g.fillStyle = col; g.font = font(px); g.fillText(t, x, y, max) }
  const rim = (w, h, col, inset, lw, r = 24) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, r); g.stroke() }
  box('plate', 0, 0, 512, 256, (w, h) => { fill('#eef0ee', w, h); rim(w, h, '#9aa0a8', 5, 5, 26); words('VIRGINIA', w / 2, 36, 40, '#16307a'); words('· · ·', w / 2, 230, 30, '#16307a'); g.fillStyle = '#8b9098'; for (const x of [70, w - 70]) for (const y of [26, h - 26]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill() } })
  // the plate's characters, white on black, to be used as a stencil
  g.fillStyle = '#000'; g.fillRect(GLYPH.x, GLYPH.y, GLYPH.w * 36, GLYPH.h); [...GLYPH.chars].forEach((ch, i) => { g.fillStyle = '#fff'; g.font = font(86); g.fillText(ch, GLYPH.x + i * GLYPH.w + GLYPH.w / 2, GLYPH.y + GLYPH.h / 2 + 3, GLYPH.w - 8) })
  const Y = 380
  box('stop', 0, Y, 512, 512, (w, h) => { fill('#e9e9e4', w, h); g.fillStyle = '#b3141b'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g[i ? 'lineTo' : 'moveTo'](w / 2 + 254 * Math.cos(a), h / 2 + 254 * Math.sin(a)) } g.fill(); words('STOP', w / 2, h / 2 + 8, 190, '#f2f2ee', 420) })
  box('speed', 520, Y, 384, 480, (w, h) => { fill('#e6e8e4', w, h); rim(w, h, '#111', 14, 12); words('SPEED', w / 2, 78, 90, '#111'); words('LIMIT', w / 2, 168, 90, '#111'); words('25', w / 2, 340, 260, '#111') })
  box('nopark', 912, Y, 320, 480, (w, h) => { fill('#e6e8e4', w, h); rim(w, h, '#a8151b', 12, 12); words('NO', w / 2, 80, 110, '#a8151b'); words('PARKING', w / 2, 190, 76, '#a8151b', 270); words('ANY', w / 2, 300, 76, '#a8151b'); words('TIME', w / 2, 390, 76, '#a8151b') })
  box('ped', 1240, Y, 512, 512, (w, h) => { fill('#c4dc16', w, h); g.strokeStyle = '#111'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36)
    // drawn upright on a diamond, so turned back here
    g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = g.strokeStyle = '#111'; g.lineCap = 'round'; const L = (p, lw) => { g.lineWidth = lw; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke() }
    g.beginPath(); g.arc(8, -138, 34, 0, 7); g.fill(); L([[-4, -88], [-18, 28]], 62); L([[0, -74], [52, -26], [96, -14]], 28); L([[-12, -74], [-62, -36], [-78, 14]], 28); L([[-18, 24], [30, 80], [44, 168]], 40); L([[-24, 24], [-48, 100], [-96, 160]], 40) })
  const Z = 900
  box('bus', 0, Z, 256, 384, (w, h) => { fill('#e6e8e4', w, h); g.fillStyle = '#14355f'; g.fillRect(0, 0, w, 150); g.fillStyle = '#eef0f0'; g.beginPath(); g.roundRect(68, 26, 120, 96, 18); g.fill(); g.fillStyle = '#14355f'; g.fillRect(80, 40, 96, 36); for (const x of [92, 164]) { g.beginPath(); g.arc(x, 102, 10, 0, 7); g.fill() } words('BUS', w / 2, 210, 96, '#14355f'); words('STOP', w / 2, 300, 84, '#14355f') })
  box('emergency', 264, Z, 96, 512, (w, h) => { fill('#15468f', w, h); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); words('EMERGENCY', 0, 2, 68, '#f4f4f0', h - 30) })
  box('mail', 370, Z, 256, 128, (w, h) => { fill('#10336f', w, h); words('MAIL', w / 2, h / 2, 74, '#e8ebf0') })
  box('pay', 640, Z, 256, 384, (w, h) => { fill('#2c3136', w, h); g.fillStyle = '#1558a8'; g.fillRect(14, 14, w - 28, 80); words('PAY HERE', w / 2, 56, 44, '#fff', 210); g.fillStyle = '#0c1410'; g.fillRect(34, 116, 188, 92); words('ENTER PLATE', w / 2, 146, 26, '#8fe0a8'); words('PRESS START', w / 2, 182, 24, '#8fe0a8'); g.fillStyle = '#8d949b'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(52 + j * 54, 226 + i * 28, 40, 20); g.fillStyle = '#111'; g.fillRect(60, 346, 136, 12) })
  box('trash', 910, Z, 256, 128, (w, h) => { fill('#15181a', w, h); words('LANDFILL', w / 2, h / 2, 50, '#d9dcd6', 230) })
  box('recycle', 1176, Z, 256, 128, (w, h) => { fill('#1c5aa8', w, h); words('RECYCLE', w / 2, h / 2, 50, '#fff', 230) })
  return texture(c)
}
export function paintBlades(names) {
  const [c, g] = canvas(); g.textAlign = 'center'; g.textBaseline = 'middle'
  names.forEach((n, i) => { const x = i % BLADE.cols * BLADE.w, y = Math.floor(i / BLADE.cols) * BLADE.h; g.fillStyle = '#0b5c3b'; g.fillRect(x, y, BLADE.w, BLADE.h); g.strokeStyle = '#e8ece6'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, BLADE.w - 10, BLADE.h - 10); g.fillStyle = '#f2f4ee'; g.font = font(50); g.fillText(n, x + BLADE.w / 2, y + BLADE.h / 2 + 3, BLADE.w - 34) })
  return texture(c)
}

const HEAD = 'attribute vec3 col,boot;attribute vec2 mi;attribute vec4 anim,doors,lines,iPaint,iState;varying vec3 kC,kL,kB;varying vec2 kUv;varying float kAo;flat varying float kM;flat varying vec4 kP,kS,kD,kLn;'
// wheels turn about their own axle, and the front pair steers (the few cars that are moving); callipers steer without turning
const BODY = `if(anim.x>.5){vec3 pv=anim.yzw;if(anim.x<2.5){float an=iState.x;vec2 d=transformed.yz-pv.yz;transformed.yz=pv.yz+vec2(d.x*cos(an)-d.y*sin(an),d.x*sin(an)+d.y*cos(an));}
  if(anim.x>1.5&&anim.x<3.5){float st=iState.w;vec2 d=transformed.xz-pv.xz;transformed.xz=pv.xz+vec2(d.x*cos(st)+d.y*sin(st),d.y*cos(st)-d.x*sin(st));}}
kC=col;kL=position;kM=mi.x;kAo=mi.y;kUv=anim.yz;kP=iPaint;kS=iState;kD=doors;kLn=lines;kB=boot;`
const FHEAD = 'uniform sampler2D atlas,blades;uniform vec4 uPlate;varying vec3 kC,kL,kB;varying vec2 kUv;varying float kAo;flat varying float kM;flat varying vec4 kP,kS,kD,kLn;float r_=.8,mt_=0.;vec3 em_=vec3(0.);\n/* what a car mirrors: sky, a ragged line of trees and fronts round the horizon, the tar below */\nvec3 around(vec3 R){float az=atan(R.z,R.x),sk=.07+.2*vn(vec2(az*4.+3.,2.))*vn(vec2(az*13.,7.))+.05*vn(vec2(az*31.,1.));vec3 sky=mix(vec3(.62,.70,.82),vec3(.16,.30,.60),smoothstep(0.,.75,R.y));vec3 town=mix(vec3(.07,.072,.045),vec3(.19,.11,.07),smoothstep(.45,.65,vn(vec2(az*7.,R.y*25.))));vec3 c=mix(town,sky,smoothstep(sk-.035,sk+.045,R.y));return mix(c,vec3(.075,.07,.065),smoothstep(.015,-.04,R.y))*(1.-.95*clamp(night,0.,1.));}'
const COLOR = `{int k=int(kM+.5);vec3 al=kC;float d_=length(vW-cam),seed=kP.a;
  if(k==0||k==9){al=k==0?kP.rgb:kC;float gr=dot(al,vec3(.333)),sat=max(max(al.r,al.g),al.b)-min(min(al.r,al.g),al.b);/* white and black are solid, the rest metallic, with flakes that catch the light close to */mt_=k==0&&gr<.5&&max(max(al.r,al.g),al.b)>.012?.55:0.;r_=mt_>0.?.3:.16;if(mt_>0.&&d_<5.)al*=1.+.2*(h21(floor(vec2(kL.z+kL.x,kL.y)*420.))-.5)*(1.-d_/5.);
    if(k==0&&kLn.x<9.){ /* the gaps between panels: doors, hood, tailgate */
      float w=max(fwidth(kL.z),fwidth(kL.y)),gap=9.;bool side=abs(kL.x)>kLn.w*.9;
      if(side&&kL.y>kLn.x&&kL.y<kB.z+.02){for(int i=0;i<4;i++){float z=kD[i]+(kL.y-.6)*(i==0?-.12:.04);gap=min(gap,abs(kL.z-z));}if(kL.z<kD.x&&kL.z>kD.z)gap=min(gap,abs(kL.y-kLn.x-.03));}
      if(kL.y>kB.z-.3&&kL.z>kLn.y&&kL.z<kLn.z&&!side)gap=min(gap,min(abs(abs(kL.x)-kLn.w*(1.-.12*(kL.z-kLn.y))),abs(kL.z-kLn.y-.02*kL.x*kL.x)));
      if(side&&kL.y>.55&&kL.y<1.){float fz=abs(kL.z-(kD.z-.25));gap=min(gap,abs(length(vec2(fz,kL.y-.86))-.075)+step(kL.x,0.)*9.);}
      float vis=min(1.,.007/max(w,1e-4)),ln=(1.-smoothstep(.0035,.0035+w*1.2,gap))*vis;al*=1.-.93*ln;r_=mix(r_,.8,ln);al*=1.+.5*(1.-smoothstep(.002,.007,abs(gap-.009)))*vis;/* the turned edge beside each gap catches the light */}
    /* road dust, thickest low down */
    float dust=smoothstep(.74,.2,kL.y+.24*vn(kL.zy*5.+seed*9.))*(.35+.55*vn(kL.zy*23.+kL.x*9.))*(k==0?1.:.5);al=mix(al,vec3(.17,.14,.10),dust*.5);r_=mix(r_,.9,dust*.8);mt_*=1.-dust*.7;
    if(!gl_FrontFacing){al=vec3(.016,.017,.02);r_=.9;mt_=0.;}}
  else if(k==1){al=vec3(.012,.018,.022);r_=.04;}
  else if(k==2){al=vec3(.006,.008,.01);r_=.08;}
  else if(k==3){al*=.85+.3*vn(kL.zy*55.+kL.x*31.);al=mix(al,vec3(.12,.098,.072),smoothstep(.6,.05,kL.y)*smoothstep(.35,.75,vn(kL.zy*9.+seed*7.))*.55);r_=.88;}
  else if(k==4){r_=.3;}
  else if(k==5){mt_=.85;r_=.34;al*=.9+.2*vn(kL.yz*60.);}
  else if(k==6){mt_=.7;r_=.12;al*=.75+.25*step(.3,abs(fract(kL.x*70.)-.5));em_=vec3(1.,.93,.8)*kS.y*9.;}
  else if(k==7){r_=.14;al*=.8+.25*smoothstep(.2,.8,vn(kL.xy*40.));em_=vec3(1.,.025,.01)*(kS.y*.55+mod(floor(kS.z+.5),2.)*(kL.y>.3?1.15:0.));}
  else if(k==10){r_=.3;em_=kC*(.12+night*2.6);}
  else if(k==11){r_=.15;float sg=floor(kS.z+.5);em_=vec3(1.,.42,.02)*4.*mod(floor(sg/(kL.x>0.?2.:4.)),2.);}
  else if(k==8){ /* a plate: white, blue characters, a number that is nobody's */
    al=texture2D(atlas,mix(uPlate.xy,uPlate.zw,kUv)).rgb;float x=(kUv.x-.05)/.9*8.,i=floor(x);vec2 f=vec2(fract(x),(kUv.y-.17)/.54);
    float h=h21(vec2(floor(seed*997.)+i*17.3,i+floor(seed*61.)));float ch=i<2.5?floor(h*25.99):26.+floor(h*9.99);if(i<.5)ch=19.+floor(h*6.99);
    float inside_=step(0.,x)*step(x,8.)*step(0.,f.y)*step(f.y,1.)*step(.5,abs(i-3.));
    vec2 gu=vec2((ch+clamp(f.x,.02,.98))*${(GLYPH.w / SIZE).toFixed(6)},1.-(${(GLYPH.y + GLYPH.h).toFixed(1)}-f.y*${GLYPH.h.toFixed(1)})/${SIZE}.);
    float on=textureGrad(atlas,gu,dFdx(kUv)*vec2(.19,.03),dFdy(kUv)*vec2(.19,.03)).r*inside_;al=mix(al,vec3(.008,.03,.16),on);r_=.35;}
  else if(k==12){al=texture2D(atlas,kUv).rgb*.86;r_=.45;em_=al*night*.06;}
  else if(k==13){float n=floor(kS.z+.5);vec2 c=vec2(mod(n,${BLADE.cols}.),floor(n/${BLADE.cols}.));al=texture2D(blades,vec2((c.x+kUv.x)/${BLADE.cols}.,1.-(c.y+1.-kUv.y)*${(BLADE.h / SIZE).toFixed(6)})).rgb*.9;r_=.45;em_=al*night*.06;}
  al*=mix(1.,kAo,.85);diffuseColor.rgb=al;}`

export function street(atlas, blades) {
  const uni = { atlas: { value: atlas }, blades: { value: blades }, uPlate: { value: new T.Vector4(...RECT.plate) } }
  const emit = 'roughnessFactor=r_;metalnessFactor=mt_;totalEmissiveRadiance+=em_;{int k=int(kM+.5);if((k==0||k==9||k==4)&&gl_FrontFacing){/* clear coat: the surroundings slide and bend over the panels */vec3 R_=reflect(normalize(vW-cameraPosition),inverseTransformDirection(normal,viewMatrix));float f_=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);totalEmissiveRadiance+=around(R_)*(.075+.6*f_)*clamp((.7-r_)*2.,0.,1.);}}'
  const solid = patch(new T.MeshStandardMaterial({ side: T.DoubleSide, shadowSide: T.BackSide }), { head: HEAD, body: BODY }, { color: COLOR, emit }, FHEAD, uni)
  // glass near the eye: mostly what is behind it, plus all that it mirrors
  const glass = patch(new T.MeshStandardMaterial({ transparent: true, depthWrite: false, side: T.FrontSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }),
    { head: HEAD, body: BODY }, { color: 'diffuseColor=vec4(vec3(.010,.016,.019)*.4,.4);', emit: 'roughnessFactor=.03;metalnessFactor=0.;{float f_=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.),lens=step(.5,kC.r);vec3 R_=reflect(normalize(vW-cameraPosition),inverseTransformDirection(normal,viewMatrix));totalEmissiveRadiance+=around(R_)*(.07+.7*f_)*(1.-.45*lens);diffuseColor.a=mix(mix(.34,.85,f_),.09+.4*f_,lens);diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a,.74),step(.5,kC.g)*(1.-lens));/* the darker panes behind the front doors */diffuseColor.rgb*=1.-lens;}' }, FHEAD, uni)
  return { solid, glass }
}

// the dark that gathers under a car
export function shade() {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14, side: T.DoubleSide,
    vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q;void main(){vec2 d=max(abs(q)-vec2(.55,.72),0.)/vec2(.45,.28);float a=.62*(1.-smoothstep(0.,1.,length(d)));a*=1.-.25*smoothstep(.2,.55,abs(q.x))*(1.-smoothstep(.4,.7,abs(q.y)));gl_FragColor=vec4(0.,0.,0.,a);}' })
}
