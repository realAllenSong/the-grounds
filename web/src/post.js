// What a camera adds after the light has landed: soft shade where things meet, a little glow round what is too bright, and the room seen again in its polished floor.
import * as T from 'three'
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', HF = { type: T.HalfFloatType, depthBuffer: false }
const pass = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...o }), tx = v => ({ value: v || null })
// the floor as a mirror: x its height, y how much it shows, z 1 while the mirror itself is being drawn
export const MIR = { tex: tx(), at: { value: new T.Vector3(0, 0, 0) }, px: { value: new T.Vector2(1, 1) } }
const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; MIR.tex.value = blank
export function camera(renderer, scene, cam, phone) {
  const me = { shade: !phone, mirror: true, post: !phone }, size = new T.Vector2(), tri = new T.Mesh(new T.PlaneGeometry(2, 2), null), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); tri.frustumCulled = false
  const draw = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(tri, flat) }
  let W = 0, H = 0, main, ao, ao2, dn = [], up = [], mir
  const NF = { value: new T.Vector2() }, PR = { value: new T.Vector2() }
  const DEPTH = 'uniform sampler2D dep;uniform vec2 nf,pr;vec2 sn(vec2 p){vec2 s=vec2(textureSize(dep,0));return(floor(p*s+.01)+.5)/s;}float vz(vec2 p){float d=texture2D(dep,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}vec3 vp(vec2 p){p=sn(p);float z=vz(p);return vec3((p*2.-1.)/pr*z,-z);}\n'
  // scalable ambient obscurance: twelve looks around each point, wider the farther away it is
  const mAO = pass({ dep: tx(), nf: NF, pr: PR, px: { value: new T.Vector2() }, rad: { value: 1 } }, DEPTH + `varying vec2 u;uniform vec2 px;uniform float rad;void main(){vec3 p=vp(u);float z=-p.z;if(z>nf.y*.9||z>1400.){gl_FragColor=vec4(1.,z,0.,1.);return;}
    vec3 a=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-p,d=p-vp(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float R=rad*clamp(z*.05,1.,7.),R2=R*R,rp=min(R*pr.y/z*.5,.12);float ph=6.2832*fract(52.9829189*fract(dot(floor(u/px),vec2(.06711056,.00583715))));float s=0.;
    for(int i=0;i<12;i++){float t=(float(i)+.5)/12.;float g=ph+float(i)*2.39996;vec2 o=vec2(cos(g)*px.x/px.y,sin(g))*rp*t;vec3 v=vp(u+o)-p;float vv=dot(v,v),f=max(R2-vv,0.);s+=f*f*f*max((dot(v,n)-.012*z*.12-.01)/(.02+vv),0.);}
    gl_FragColor=vec4(.26+.74*clamp(1.-s*4./(R2*R2*R2*12.)*R,0.,1.),z,0.,1.);}`)
  const mBL = pass({ t: tx(), d: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,u).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(t,u+d*float(i)).rg;float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.g-c.g)/(.03*c.g+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`)
  const T13 = 'vec3 s(vec2 o){return min(texture2D(t,u+o*p).rgb,vec3(24.));}', mDN = pass({ t: tx(), p: { value: new T.Vector2() }, cut: { value: 0 } }, `varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float cut;${T13}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(cut,cut*2.6,l);}gl_FragColor=vec4(c,1.);}`)
  const mUP = pass({ t: tx(), b: tx(), p: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D t,b;uniform vec2 p;${T13}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,0.))+s(vec2(-1.,0.))+s(vec2(0.,1.))+s(vec2(0.,-1.)))*.125+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.0625;gl_FragColor=vec4(c*.62+texture2D(b,u).rgb*.38,1.);}`)
  const mOUT = pass({ t: tx(), a: tx(), b: tx(), px: { value: new T.Vector2() }, k: { value: new T.Vector3(1, .1, 0) } }, `varying vec2 u;uniform sampler2D t,a,b;uniform vec2 px;uniform vec3 k;vec3 C(vec2 o){return texture2D(t,u+o*px).rgb;}
    void main(){vec3 c=C(vec2(0.));vec3 m=(C(vec2(1.,0.))+C(vec2(-1.,0.))+C(vec2(0.,1.))+C(vec2(0.,-1.)))*.25;c=max(c+(c-m)*.34/(1.+2.*max(max(m.r,m.g),m.b)),vec3(0.));float l=dot(c,vec3(.3,.6,.1));float o=mix(1.,texture2D(a,u).r,k.x*(1.-clamp(texture2D(t,u).a-1.,0.,1.)));o=mix(o,1.,.55*smoothstep(.25,1.6,l));c*=mix(vec3(o),vec3(1.),vec3(.10,.05,0.)*(1.-o));c+=texture2D(b,u).rgb*k.y;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 e=gl_FragColor.rgb;e=mix(e,e*e*(3.-2.*e),.12);gl_FragColor.rgb=e+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`, { toneMapped: true })
  function fit() {
    renderer.getDrawingBufferSize(size); if (size.x === W && size.y === H) return; W = size.x; H = size.y; for (const r of [main, ao, ao2, mir, ...dn, ...up]) r?.dispose(); main?.depthTexture?.dispose(); dn = []; up = []; main = null
    const q = phone ? .4 : .5; mir = new T.WebGLRenderTarget(W * q | 0, H * q | 0, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
    if (!me.post) return
    main = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }); const w = W >> 1, h = H >> 1; ao = new T.WebGLRenderTarget(w, h, HF); ao2 = ao.clone(); for (let i = 1; i < 7; i++) dn.push(new T.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), HF)); for (let i = 1; i < 6; i++) up.push(dn[i - 1].clone())
  }
  const rc = new T.PerspectiveCamera(), flip = new T.Matrix4(), c0 = new T.Color(); rc.matrixAutoUpdate = rc.matrixWorldAutoUpdate = false
  // draw the room upside down through its floor; the floor then reads the picture at its own place on the screen
  function reflect(root, y) {
    cam.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.near = cam.near; rc.far = cam.far; flip.makeScale(1, -1, 1).setPosition(0, 2 * y, 0); rc.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); rc.matrixWorld.copy(rc.matrixWorldInverse).invert()
    const off = []; root.traverseVisible(o => { if (o.userData.pass) off.push(o) }); off.forEach(o => { o.visible = false }); MIR.tex.value = blank; MIR.at.value.z = 1; renderer.getClearColor(c0); const a = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(mir); renderer.clear(); renderer.render(root, rc); renderer.setRenderTarget(null); renderer.setClearColor(c0, a); MIR.at.value.z = 0; MIR.tex.value = mir.texture; off.forEach(o => { o.visible = true })
  }
  me.render = (room) => {
    fit(); MIR.at.value.y = 0; MIR.px.value.set(1 / W, 1 / H)
    if (room && me.mirror && room.show > .01) { MIR.at.value.set(room.y, room.show, 0); reflect(room.root, room.y) }
    if (!main) { renderer.setRenderTarget(null); renderer.render(scene, cam); return }
    renderer.setRenderTarget(main); renderer.render(scene, cam); const auto = renderer.shadowMap.needsUpdate
    if (me.shade) {
      NF.value.set(cam.near, cam.far); PR.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]); const px = 1 / ao.width, py = 1 / ao.height
      mAO.uniforms.dep.value = main.depthTexture; mAO.uniforms.px.value.set(px, py); mAO.uniforms.rad.value = room ? .5 : 1; draw(mAO, ao); mBL.uniforms.t.value = ao.texture; mBL.uniforms.d.value.set(px, 0); draw(mBL, ao2); mBL.uniforms.t.value = ao2.texture; mBL.uniforms.d.value.set(0, py); draw(mBL, ao)
      let s = main; dn.forEach((d, i) => { mDN.uniforms.t.value = s.texture; mDN.uniforms.p.value.set(1 / s.width, 1 / s.height); mDN.uniforms.cut.value = i ? 0 : .75; draw(mDN, d); s = d }); for (let i = up.length - 1; i >= 0; i--) { mUP.uniforms.t.value = s.texture; mUP.uniforms.p.value.set(1 / s.width, 1 / s.height); mUP.uniforms.b.value = dn[i].texture; draw(mUP, up[i]); s = up[i] }
    }
    const o = mOUT.uniforms; o.t.value = main.texture; o.a.value = me.shade ? ao.texture : blank; o.b.value = me.shade ? up[0].texture : blank; o.px.value.set(1 / W, 1 / H); o.k.value.set(me.shade ? 1 : 0, me.shade ? (room ? .22 : .12) : 0, 0); draw(mOUT, null); renderer.shadowMap.needsUpdate = auto
  }
  return me
}
