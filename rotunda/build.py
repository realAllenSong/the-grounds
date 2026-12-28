"""The Rotunda from measurements of the 2020 UVA Library scan. Metres; x east, y north, origin on the drum axis, z as in the scan (lawn 127.27).
usage: blender -b -P build.py -- OUT.png [--view lawn|close|west] [--w 1920] [--spp 96] [--blend FILE]"""
import bpy, sys, json, math, random, os
import numpy as np
from math import pi, sin, cos, radians as rad
A = sys.argv[sys.argv.index("--")+1:]; OUT = A[0]
opt = lambda k, d: A[A.index(k)+1] if k in A else d
HERE = os.path.dirname(os.path.abspath(__file__)); random.seed(7); rng = np.random.default_rng(7)
R, LAWN, FLOOR, COURT = 11.81, 127.27, 129.75, 126.0
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# ---------- materials ----------
def mat(name, col, rough=.6, metal=0, emit=None, es=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = es
    return m
def noise_mix(m, c1, c2, scale, detail=6, bump=0, obj=True):
    t = m.node_tree; N, L = t.nodes, t.links; b = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail
    L.new(tc.outputs["Object"], n.inputs["Vector"]); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
    r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].color = (*c2, 1); L.new(n.outputs["Fac"], r.inputs["Fac"]); L.new(r.outputs["Color"], b.inputs["Base Color"])
    if bump: bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01; L.new(n.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m
WHITE = noise_mix(mat("white paint", (.8,.78,.73), .5), (.70,.67,.61), (.83,.81,.76), 1.3)
STONE = noise_mix(mat("stone", (.6,.57,.5), .75), (.42,.39,.34), (.62,.58,.51), 2.2, 9, .25)
ROOF = noise_mix(mat("dome", (.75,.74,.71), .45), (.63,.62,.59), (.78,.77,.74), .5)
SLATE = noise_mix(mat("roof", (.2,.2,.21), .6), (.13,.13,.14), (.24,.24,.25), 3)
DARK = mat("iron", (.02,.02,.022), .4, .6); DOOR = mat("door", (.36,.47,.40), .4); BRONZE = mat("bronze", (.05,.045,.035), .45, .7); PLASTER = mat("plaster", (.72,.62,.46), .9); FLOORM = mat("floor", (.22,.12,.06), .5)
WALK = noise_mix(mat("walk", (.3,.14,.1), .8), (.20,.09,.06), (.34,.17,.12), 5, 8, .3)
GLASS = mat("glass", (.02,.022,.026), .04)
def clear():
    m = mat("clear glass", (1,1,1)); t = m.node_tree; N, L = t.nodes, t.links; f = N.new("ShaderNodeFresnel"); f.inputs["IOR"].default_value = 1.5; a = N.new("ShaderNodeBsdfTransparent"); a.inputs["Color"].default_value = (.92,.95,.92,1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .015; x = N.new("ShaderNodeMixShader")
    L.new(f.outputs[0], x.inputs[0]); L.new(a.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], N["Material Output"].inputs["Surface"]); return m
CLEAR = clear(); WARM = mat("lit glass", (.03,.025,.02), .05, 0, (1,.50,.17), 1.0); DIM = mat("dim glass", (.03,.03,.03), .05, 0, (1,.48,.16), .28)
def room(m, k):
    t = m.node_tree; N, L = t.nodes, t.links; g = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.1; n.inputs["Detail"].default_value = 2; L.new(g.outputs["Position"], n.inputs["Vector"])
    x = N.new("ShaderNodeMapRange"); x.inputs["From Min"].default_value = .35; x.inputs["From Max"].default_value = .7; x.inputs["To Min"].default_value = .45*k; x.inputs["To Max"].default_value = .85*k; L.new(n.outputs["Fac"], x.inputs["Value"]); L.new(x.outputs["Result"], N["Principled BSDF"].inputs["Emission Strength"])
room(WARM, 1.0); room(DIM, .3)
SKYL = mat("skylight", (.05,.05,.05), .1, 0, (1,.68,.36), 1.2); LAMP = mat("lamp", (1,.8,.5), .5, 0, (1,.6,.25), 40)
def brick():
    m = mat("brick", (.3,.09,.05), .85); t = m.node_tree; N, L = t.nodes, t.links; b = N["Principled BSDF"]; uv = N.new("ShaderNodeUVMap")
    k = N.new("ShaderNodeTexBrick"); k.inputs["Scale"].default_value = 1; k.inputs["Brick Width"].default_value = .215; k.inputs["Row Height"].default_value = .073; k.inputs["Mortar Size"].default_value = .0055; k.inputs["Mortar Smooth"].default_value = .3
    k.inputs["Color1"].default_value = (.185,.048,.034,1); k.inputs["Color2"].default_value = (.115,.030,.024,1); k.inputs["Mortar"].default_value = (.30,.235,.20,1); L.new(uv.outputs["UV"], k.inputs["Vector"])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .55; n.inputs["Detail"].default_value = 8; L.new(uv.outputs["UV"], n.inputs["Vector"])
    x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs["Factor"].default_value = .7; L.new(k.outputs["Color"], x.inputs["A"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (.62,.58,.56,1); r.color_ramp.elements[1].position = .7; r.color_ramp.elements[1].color = (1.15,1.1,1.05,1); L.new(n.outputs["Fac"], r.inputs["Fac"]); L.new(r.outputs["Color"], x.inputs["B"]); L.new(x.outputs["Result"], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.invert = True; bp.inputs["Strength"].default_value = .5; bp.inputs["Distance"].default_value = .006; L.new(k.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"]); return m
BRICK = brick()

# ---------- mesh helpers ----------
class Mesh:
    def __init__(s, name, mats): s.name, s.mats, s.v, s.f, s.uv, s.m = name, mats, [], [], [], []
    def face(s, pts, uv=None, m=0):
        i = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i, i+len(pts)))); s.uv += uv or [(0,0)]*len(pts); s.m.append(m)
    def done(s, smooth=None):
        me = bpy.data.meshes.new(s.name); me.from_pydata(s.v, [], s.f); u = me.uv_layers.new(name="UVMap"); u.data.foreach_set("uv", np.array(s.uv, "f4").ravel())
        for q in s.mats: me.materials.append(q)
        me.polygons.foreach_set("material_index", s.m); o = bpy.data.objects.new(s.name, me); sc.collection.objects.link(o)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(me); b.free()
        if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=rad(smooth))
        return o
def inst(o, name, loc, rz=0, sc_=(1,1,1)):
    q = bpy.data.objects.new(name, o.data); sc.collection.objects.link(q); q.location = loc; q.rotation_euler = (0,0,rz); q.scale = sc_; return q
drum = lambda u, z, o=0: ((R+o)*sin(u/R), -(R+o)*cos(u/R), z)               # u: arc metres, 0 = south, + = east
def flat(ox, oy, dx, dy):                                                       # u along (dx,dy), out = right-hand side
    return lambda u, z, o=0: (ox+dx*u+dy*o, oy+dy*u-dx*o, z)
def wall(M, P, u0, u1, z0, z1, holes, step=.4, depth=.25, m=0, rm=0):
    """holes: (ua, ub, zbottom, top) where top is a number or a function of u"""
    cuts = {u0, u1}
    for a, b, zb, zt in holes: cuts |= set(np.linspace(a, b, 25 if callable(zt) else 2))
    cs = sorted(cuts); us = [cs[0]]
    for a, b in zip(cs, cs[1:]): n = max(1, math.ceil((b-a)/step)); us += [a+(b-a)*i/n for i in range(1, n+1)]
    T = lambda h, u: h[3](u) if callable(h[3]) else h[3]
    for a, b in zip(us, us[1:]):
        if b-a < 1e-6: continue
        lo = [(z0, z0)]; hs = sorted([h for h in holes if h[0] < (a+b)/2 < h[1]], key=lambda h: h[2]); segs = []; cur = (z0, z0)
        for h in hs: segs.append((cur, (h[2], h[2]))); cur = (T(h, a), T(h, b))
        segs.append((cur, (z1, z1)))
        for (p, q), (r, s) in segs:
            if r-p < 1e-6 and s-q < 1e-6: continue
            M.face([P(a,p), P(b,q), P(b,s), P(a,r)], [(a,p),(b,q),(b,s),(a,r)], m)
        for h in hs:
            ta, tb = T(h, a), T(h, b); M.face([P(a,ta), P(b,tb), P(b,tb,-depth), P(a,ta,-depth)], None, rm); M.face([P(a,h[2],-depth), P(b,h[2],-depth), P(b,h[2]), P(a,h[2])], None, rm)
    for h in holes:
        for u, fl in ((h[0], 0), (h[1], 1)):
            q = [P(u,h[2]), P(u,T(h,u)), P(u,T(h,u),-depth), P(u,h[2],-depth)]; M.face(q[::-1] if fl else q, None, rm)
def box(M, P, a, b, z0, z1, o0, o1, m=0):
    n = max(1, math.ceil((b-a)/.35)) if P is drum else 1; us = np.linspace(a, b, n+1)
    for u, w in zip(us, us[1:]):
        M.face([P(u,z0,o1), P(w,z0,o1), P(w,z1,o1), P(u,z1,o1)], [(u,z0),(w,z0),(w,z1),(u,z1)], m); M.face([P(u,z1,o1), P(w,z1,o1), P(w,z1,o0), P(u,z1,o0)], None, m); M.face([P(u,z0,o0), P(w,z0,o0), P(w,z0,o1), P(u,z0,o1)], None, m)
    M.face([P(a,z0,o0), P(a,z0,o1), P(a,z1,o1), P(a,z1,o0)], None, m); M.face([P(b,z0,o1), P(b,z0,o0), P(b,z1,o0), P(b,z1,o1)], None, m)
def sweep(M, prof, path, closed=False, m=0):
    """extrude an (out, z) moulding along a plan path; outward is to the right of the path"""
    p = np.array(path, float); n = len(p); off = []
    for i in range(n):
        d1 = p[i]-p[i-1] if closed or i else p[1]-p[0]; d2 = p[(i+1)%n]-p[i] if closed or i < n-1 else p[-1]-p[-2]
        d1, d2 = d1/np.linalg.norm(d1), d2/np.linalg.norm(d2); a, b = np.array([d1[1],-d1[0]]), np.array([d2[1],-d2[0]]); k = a+b; off.append(k/max(k@a, .2))
    for i in range(n if closed else n-1):
        j = (i+1)%n
        for (o, z), (q, w) in zip(prof, prof[1:]): M.face([(*(p[i]+off[i]*o), z), (*(p[j]+off[j]*o), z), (*(p[j]+off[j]*q), w), (*(p[i]+off[i]*q), w)], None, m)
def lathe(M, prof, n=64, c=(0,0), m=0, a0=0, a1=2*pi):
    t = np.linspace(a0, a1, n+1)
    for i in range(n):
        for (r, z), (q, w) in zip(prof, prof[1:]):
            f = lambda rr, zz, a: (c[0]+rr*cos(a), c[1]+rr*sin(a), zz); pts = [f(r,z,t[i]), f(r,z,t[i+1])] + ([f(q,w,t[i+1])] if q < 1e-5 else [f(q,w,t[i+1]), f(q,w,t[i])]); M.face(pts, None, m)

# ---------- windows ----------
def window(P, c, zb, zt, cols, rows, lit, W=None, F=None, gw=1.42, ped=False):
    """casing + sashes + glass; the hole is gw wide"""
    a, b = c-gw/2, c+gw/2
    for x0, x1, z0, z1 in ((a-.16, a+.01, zb-.02, zt+.17), (b-.01, b+.16, zb-.02, zt+.17), (a, b, zt-.01, zt+.17)): box(W, P, x0, x1, z0, z1, -.1, .045)
    box(W, P, a-.22, b+.22, zb-.12, zb, -.1, .10)
    fr = .055
    for x0, x1, z0, z1 in ((a, a+fr, zb, zt), (b-fr, b, zb, zt), (a, b, zb, zb+.09), (a, b, zt-fr, zt), (a, b, (zb+zt)/2-.03, (zb+zt)/2+.03)): box(W, P, x0, x1, z0, z1, -.19, -.12)
    for i in range(1, cols): u = a+fr+(gw-2*fr)*i/cols; box(W, P, u-.012, u+.012, zb+.05, zt-.05, -.18, -.135)
    for i in range(1, rows): z = zb+.06+(zt-zb-.12)*i/rows; box(W, P, a+.04, b-.04, z-.012, z+.012, -.18, -.135)
    n = 4
    for i in range(n): u, w = a+gw*i/n, a+gw*(i+1)/n; F.face([P(u,zb,-.165), P(w,zb,-.165), P(w,zt,-.165), P(u,zt,-.165)], None, 3 if P is drum or zb > 126 and gw > 1.3 else lit)
    if ped: pediment(W, P, c, zt+.17, gw+.32)
def pediment(W, P, c, z, w):
    h = w/2; box(W, P, c-h, c+h, z, z+.30, -.02, .06); box(W, P, c-h-.13, c+h+.13, z+.30, z+.37, -.02, .20); box(W, P, c-h-.2, c+h+.2, z+.37, z+.44, -.02, .28); n = 10; H = (h+.2)*.46
    for s in (-1, 1):
        for i in range(n):
            t0, t1 = i/n, (i+1)/n; u0, u1 = c+s*(h+.2)*(1-t0), c+s*(h+.2)*(1-t1); y0, y1 = z+.44+H*t0, z+.44+H*t1; q = [(u0,y0),(u1,y1)]
            if s > 0: q = q[::-1]
            (ua, za), (ub, zb_) = q
            W.face([P(ua,z+.44,.05), P(ub,z+.44,.05), P(ub,zb_,.05), P(ua,za,.05)])
            for lo, hi, o in ((-.02,.10,.28), (-.10,-.02,.18)): W.face([P(ua,za+lo,o), P(ub,zb_+lo,o), P(ub,zb_+hi,o), P(ua,za+hi,o)]); W.face([P(ua,za+lo,.0), P(ub,zb_+lo,.0), P(ub,zb_+lo,o), P(ua,za+lo,o)])
            W.face([P(ua,za+.10,.28), P(ub,zb_+.10,.28), P(ub,zb_+.10,-.02), P(ua,za+.10,-.02)])

B = Mesh("brick walls", [BRICK, WHITE, STONE]); W = Mesh("trim", [WHITE, STONE, DOOR]); G = Mesh("glazing", [GLASS, DIM, WARM, CLEAR])
# drum: five windows a side, 18 degrees apart, three floors
wins = [(127.42, 129.02, 4, 4, False), (130.74, 133.30, 4, 6, True), (135.26, 137.86, 4, 6, False)]
centres = [s*R*rad(a) for s in (1, -1) for a in (54, 72, 90, 108, 126)]; umax = math.asin(7.32/R)*R
holes = [(c-.71, c+.71, zb, zt) for c in centres for zb, zt, *_ in wins]
for s in (0, 1):
    a, b = (umax, pi*R-umax); a, b = (a, b) if s == 0 else (-b, -a); wall(B, drum, a, b, COURT, 138.45, [h for h in holes if a < h[0] < b], .35, .2, 0, 1); wall(B, drum, a, b, 141.2, 143.8, [], .35)
for c in centres:
    for k, (zb, zt, cs, rs, ped) in enumerate(wins): window(drum, c, zb, zt, cs, rs, random.choice((2, 2, 1)) if k == 1 else random.choice((2, 1, 1, 0)), W, G, ped=ped)
# measured mouldings: water table, entablature, attic base, attic cornice
ENT = [(0,138.40),(.03,138.42),(.03,138.66),(.055,138.67),(.055,138.90),(.12,138.98),(.12,139.04),(.0,139.06),(.0,139.68),(.05,139.72),(.09,139.80),(.17,139.82),(.17,139.98),(.23,140.02),(.60,140.04),(.60,140.20),(.66,140.23),(.74,140.36),(.76,140.42),(.5,140.50),(.18,140.56)]
ang = math.asin(7.32/R)
for s0 in (0, pi):
    for prof in ([(.05,COURT),(.05,127.0),(.09,127.05),(.09,127.14),(0,127.2)], ENT, [(.18,140.56),(.19,141.05),(.03,141.2)], [(.0,143.75),(.05,143.80),(.18,143.86),(.22,143.95),(.33,144.02),(.36,144.16),(.30,144.2),(-.35,144.5)]):
        lathe(W, [(R+o, z) for o, z in prof], 96, m=1 if prof[0][1] == COURT else 0, a0=s0-(pi/2-ang), a1=s0+(pi/2-ang))
for i in range(210):                                                                                         # modillions
    a = i*2*pi/210
    if abs(cos(a))*R < 7.6: continue
    u = R*(a+pi/2); box(W, drum, u-.07, u+.07, 139.88, 140.02, .15, .55)
# dome: steps from the scan, curve from the aerial lidar (lidar height - 49.1)
st = [(11.5,144.5),(10.72,144.72),(10.72,145.1)]; r0 = 10.72
for r, z in ((10.4,145.5),(9.92,145.98),(9.5,146.35),(9.1,146.75),(8.65,147.15),(8.2,147.55),(7.72,147.95)): st += [(r+.02, st[-1][1]+.03), (r, z)]
D = Mesh("dome", [ROOF, SKYL]); lathe(D, st+[(7.0,148.17),(6.2,148.62),(5.4,149.02),(4.6,149.38),(3.8,149.68),(3.0,149.93),(2.62,150.02),(2.6,150.72),(2.72,150.74),(2.72,150.86),(2.5,150.9)], 128); lathe(D, [(2.5,150.9),(0,151.5)], 32, m=1); D.done(28)

# ---------- porticoes ----------
def portico(sg, yc, rows):
    """sg -1 = south, +1 = north; yc = |y| of the front columns"""
    X, yw, ye, ya = 7.32, 11.85, yc+.45, 7.0
    P = flat(0, sg*yw, 1, 0) if sg < 0 else flat(0, sg*yw, -1, 0)
    hs = [(c-.71, c+.71, zb, zt) for c in (-3.66, 3.66) for zb, zt in ((130.74,133.30),(135.26,137.86))] + [(-.71,.71,135.26,137.86), (-.9,.9,FLOOR,133.35)]
    wall(B, P, -X, X, COURT, 138.45, hs, 3, .2, 0, 1)
    for c in (-3.66, 3.66): window(P, c, 130.74, 133.30, 4, 6, 2, W, G, ped=True); window(P, c, 135.26, 137.86, 4, 6, 1, W, G)
    window(P, 0, 135.26, 137.86, 4, 6, 2, W, G)
    for x0, x1, z0, z1 in ((-1.1,-.88,FLOOR,133.55),(.88,1.1,FLOOR,133.55),(-.9,.9,133.33,133.55)): box(W, P, x0, x1, z0, z1, -.1, .05)
    pediment(W, P, 0, 133.55, 2.2); box(W, P, -.9, .9, FLOOR, 132.5, -.2, -.14, 2); box(W, P, -.9, .9, 132.5, 132.6, -.2, -.08)
    G.face([P(-.9,132.6,-.17), P(.9,132.6,-.17), P(.9,133.35,-.17), P(-.9,133.35,-.17)], None, 3)
    if sg < 0:
        for x in (-5.45, 5.45): box(PLQ, P, x-.5, x+.5, 131.1, 132.75, -.02, .06); box(PLQ, P, x-.42, x+.42, 131.2, 132.65, .05, .075); box(PLQ, P, x-.6, x+.6, 132.75, 132.85, -.02, .1)
    for s in (-1, 1):
        for z0 in (FLOOR+.25, FLOOR+1.45): box(W, P, .45*s-.33, .45*s+.33, z0, z0+(1.0 if z0 < 131 else 1.1), -.14, -.12, 2)
        side = flat(s*X, 0, 0, s); lo, hi = sorted((s*sg*ya, s*sg*yw)); wall(B, side, lo, hi, COURT, 138.45, [], 3)
    out = [(-X,-ya),(-X,-ye),(X,-ye),(X,-ya)]; out = out if sg < 0 else [(-x,-y) for x, y in out]
    # entablature front line sits .05 outside the shafts' necks
    sweep(W, ENT, out[::-1] if False else out)
    q = [(x*(1-.9/7.32) if True else x, y) for x, y in out]
    for (z, ) in ((138.42,),): W.face([(-X,sg*ye,z),(X,sg*ye,z),(X,sg*yw,z),(-X,sg*yw,z)][::sg])
    # attic block behind the pediment, roof, tympanum with its round window
    at_ = [(-X,-ya),(-X,-yw),(X,-yw),(X,-ya)]; at_ = at_ if sg < 0 else [(-x,-y) for x, y in at_]
    wall(B, P, -X, X, 140.4, 143.8, [], 5)
    for s in (-1, 1): side = flat(s*X, 0, 0, s); lo, hi = sorted((s*sg*ya, s*sg*yw)); wall(B, side, lo, hi, 140.4, 143.8, [], 5)
    sweep(W, [(.18,140.56),(.19,141.05),(.03,141.2)], at_); sweep(W, [(.0,143.75),(.05,143.80),(.18,143.86),(.22,143.95),(.33,144.02),(.36,144.16),(.30,144.2),(-.35,144.5)], at_); W.face([(-X,sg*yw,144.49),(X,sg*yw,144.49),(X,sg*6,144.49),(-X,sg*6,144.49)][::-sg])
    for s in (-1, 1): Q_ = flat(s*6.88, sg*(yw+.42), -sg, 0); box(W, Q_, -.46, .46, FLOOR+.3, 138.42, -.6, 0); box(W, Q_, -.56, .56, FLOOR, FLOOR+.3, -.6, .1); box(W, Q_, -.54, .54, 137.6, 137.7, -.6, .06); box(W, Q_, -.6, .6, 138.25, 138.42, -.6, .13)
    zb, H, hw, yo = 140.5, 3.22, X+.76, ye+.76
    for s in (-1, 1): D2.face([(s*hw,sg*yo,zb),(0,sg*yo,zb+H),(0,sg*5,zb+H),(s*hw,sg*5,zb)][::-s*sg])
    T = flat(0, sg*(ye+.0), 1, 0) if sg < 0 else flat(0, sg*ye, -1, 0); n = 40; tri = lambda u: zb-.12+(H)*(1-abs(u)/hw)
    circ = lambda u: 141.78+math.sqrt(max(0, .78**2-u*u))
    us = np.linspace(-hw+.3, hw-.3, 121)
    for u, w in zip(us, us[1:]):
        if abs((u+w)/2) < .78:
            f = lambda v: math.sqrt(max(0, .78**2-min(.78, abs(v))**2)); W.face([T(u,140.4),T(w,140.4),T(w,141.78-f(w)),T(u,141.78-f(u))]); W.face([T(u,141.78+f(u)),T(w,141.78+f(w)),T(w,tri(w)),T(u,tri(u))])
        else: W.face([T(u,140.4),T(w,140.4),T(w,tri(w)),T(u,tri(u))])
    for i in range(48):
        a, b = 2*pi*i/48, 2*pi*(i+1)/48; pr = [(.70,-.12),(.70,.06),(.86,.10),(.92,0)]
        for (r, o), (q_, w_) in zip(pr, pr[1:]): W.face([T(r*cos(a),141.78+r*sin(a),o), T(q_*cos(a),141.78+q_*sin(a),w_), T(q_*cos(b),141.78+q_*sin(b),w_), T(r*cos(b),141.78+r*sin(b),o)][::-1])
        PLQ.face([T(0,141.78,-.1), T(.72*cos(a),141.78+.72*sin(a),-.1), T(.72*cos(b),141.78+.72*sin(b),-.1)], None, 1)
    def hand(a, r0, r1, w): c_, s_ = sin(a), cos(a); W.face([T(r0*c_-w*s_,141.78+r0*s_+w*c_,-.07), T(r1*c_-w*s_,141.78+r1*s_+w*c_,-.07), T(r1*c_+w*s_,141.78+r1*s_-w*c_,-.07), T(r0*c_+w*s_,141.78+r0*s_-w*c_,-.07)][::-1])
    for i in range(12):
        for o_ in ((-.05, .05) if i % 3 else (-.09, 0, .09)): hand(i*pi/6+o_, .50, .66, .012)
    hand(rad(175), -.1, .36, .028); hand(rad(300), -.12, .56, .018)
    for s in (-1, 1):                                                                        # raking cornice
        d = np.array([hw, -H]) / math.hypot(hw, H); nrm = np.array([H, hw])/math.hypot(hw, H); L_ = math.hypot(hw, H)
        rk = [(0,-.42),(.05,-.40),(.09,-.32),(.17,-.30),(.17,-.18),(.60,-.16),(.60,.0),(.74,.12),(.76,.18),(-.3,.18)]
        for (o, h), (o2, h2) in zip(rk, rk[1:]):
            f = lambda t, h, o: T(s*max(0, (d[0]*t+nrm[0]*h)) if t > 0 else 0, zb+H+(d[1]*t+nrm[1]*h if t > 0 else h*L_/hw), o); q = [f(0,h,o), f(L_,h,o), f(L_,h2,o2), f(0,h2,o2)]; W.face(q[::s])
        for i in range(1, 22):
            t = L_*i/22; e_ = [T(s*(d[0]*(t+k)+nrm[0]*h), zb+H+d[1]*(t+k)+nrm[1]*h, o) for o in (.15,.55) for k, h in ((-.07,-.30),(.07,-.30),(.07,-.17),(-.07,-.17))]
            for f_ in ((0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(0,3,7,4)): W.face([e_[i_] for i_ in f_])
    mod = [((u, sg*ye), 0) for u in np.linspace(-X, X, 32)]
    for i in range(32): u = -X+2*X*i/31; box(W, T, u-.07, u+.07, 139.88, 140.02, .15, .55)
    for s in (-1, 1):
        S = flat(s*X, 0, 0, s)
        for i in range(19): v = s*sg*(ye-.2-i*.47); box(W, S, v-.07, v+.07, 139.88, 140.02, .15, .55)
    for y in rows:
        for i in range(6):
            if y == yc or i in (0, 5): COLS.append(((-6.89+2.757*i)*(1), sg*y))
    # podium and steps
    hs = 7.55; box(W, flat(0, sg*(yc+.68), -sg, 0) , -hs, hs, FLOOR-.18, FLOOR, -9, 0, 1)
PLQ = Mesh("tablets", [BRONZE, mat("clock", (.008,.008,.009), .3)]); D2 = Mesh("portico roofs", [SLATE]); COLS = []; portico(-1, 19.72, (19.72, 16.96, 14.21)); portico(1, 15.11, (15.11,)); D2.done(); PLQ.done()

RM = Mesh("rooms", [PLASTER, FLOORM]); lathe(RM, [(6.6,126.05),(6.6,139)], 48)
for z0, z1 in ((126.1,129.4),(129.78,134.6),(134.95,138.9)): lathe(RM, [(R-.3,z0),(6.6,z0)], 48, m=1); lathe(RM, [(6.6,z1),(R-.3,z1)], 48)
for sg in (-1, 1):
    for z0 in (129.78, 134.95): box(RM, flat(0,sg*9.2,-sg,0) if False else flat(0,sg*9.0,1 if sg < 0 else -1,0), -7.1, 7.1, z0-.3, z0, 0, 2.6, 1); box(RM, flat(0,sg*9.0,1 if sg < 0 else -1,0), -7.1, 7.1, z0+3.95 if z0 > 133 else 134.6, z0+4.0 if z0 > 133 else 134.7, 0, 2.6); box(RM, flat(0,sg*8.9,1 if sg < 0 else -1,0), -7.1, 7.1, z0, z0+4.6, -.1, 0)
RM.done(); random.seed(11)
def lamp(x, y, z, e): l = bpy.data.lights.new("room", "POINT"); l.energy = e; l.color = (1,.62,.30); l.shadow_soft_size = .18; o = bpy.data.objects.new("room", l); o.location = (x,y,z); sc.collection.objects.link(o)
for z, k in ((128.9, .35), (133.3, 1), (137.9, .8)):
    for i in range(10):
        a = pi*(i+.5)/5
        if random.random() < .82: lamp(8.9*cos(a), 8.9*sin(a), z, 130*k*random.uniform(.6,1.3))
for x in (-3.66, 0, 3.66):
    for z in (133.4, 137.8): lamp(x, -10.3, z, 60); lamp(x, 10.3, z, 60)

# ---------- Corinthian column (profile from the scan) ----------
C = Mesh("column", [WHITE]); cp = json.load(open(HERE+"/measured/col_profile.json"))
pts = [(z, r) for z, r, _ in cp if 130.18 < z < 137.56 and .39 < r < .475]; pz = np.array([p[0] for p in pts]); k = np.polyfit(pz-134, [p[1] for p in pts], 4)
b0 = 0.0; q = .68
for a, b, z0, z1 in ((-q, q, 0, .16),): box(C, flat(0,-q,1,0), a, b, z0, z1, -2*q, 0)
tor = lambda r, z, h: [(r+h/2*sin(t), z+h/2-h/2*cos(t)) for t in np.linspace(0, pi, 7)]
lathe(C, tor(.60,.16,.15)+[(.55,.32),(.535,.36),(.55,.385)]+tor(.545,.385,.09)+[(.50,.49)]+[(float(np.polyval(k, z-134)), float(z-FLOOR)) for z in np.linspace(130.28, 137.52, 20)]+tor(.415,7.78,.06)+[(.40,7.85),(.40,8.2),(.43,8.45),(.52,8.55)], 40)
ZC = 7.84
def leaf(a, z, h, w, out, r0):                                                                  # acanthus: a lobed sheet that curls out at the tip
    nu, nv = 9, 9; g = []
    for j in range(nv):
        t = j/(nv-1); y = z+h*(t if t < .82 else .82+.10*sin((t-.82)/.18*pi)); o = r0+.012+out*(t**3.2)+(.0 if t < .82 else (t-.82)*.25); ww = w*(.78+.45*sin(pi*min(1,t*1.05))**.8)*(1 if t < .75 else max(.12, 1-((t-.75)/.27)**1.7))*(1+.16*abs(sin(t*pi*4.5))); row = []
        for i in range(nu): s = (i/(nu-1)-.5)*2; rr = o-.05*s*s+.030*cos(s*pi*3)*(1-.3*t); aa = a+s*ww/2/r0; row.append((rr*cos(aa), rr*sin(aa), y-.02*s*s))
        g.append(row)
    for j in range(nv-1):
        for i in range(nu-1): C.face([g[j][i], g[j][i+1], g[j+1][i+1], g[j+1][i]])
for i in range(8): leaf(i*pi/4, ZC-.02, .33, .36, .20, .42); leaf(i*pi/4+pi/8, ZC, .55, .36, .25, .41); leaf(i*pi/4, ZC+.24, .40, .24, .26, .43)
for i in range(4):
    a = pi/4+i*pi/2
    for s in (-1, 1):                                                                            # corner volutes: ribbon spirals
        path = [(.43+.02*t*3, ZC+.36+.07*t*3) for t in np.linspace(0,1,4)] + [(.60+(.115-.085*t)*sin(-1.0+t*9.5)*1.0, ZC+.60-(.115-.085*t)*cos(-1.0+t*9.5+pi)) for t in np.linspace(0,1,26)]
        for (r, z), (r2, z2) in zip(path, path[1:]):
            n = np.array([-sin(a), cos(a)]); e = np.array([cos(a), sin(a)]); f = lambda r, z, o: (*(e*r+n*o), z); C.face([f(r,z,.0), f(r2,z2,.0), f(r2,z2,s*.055), f(r,z,s*.055)])
    a = i*pi/2; lathe(C, [(.0,.0)]*0 or [(.05,ZC+.60),(.075,ZC+.66),(.05,ZC+.72)], 8, (.60*cos(a), .60*sin(a)))
ab = []                                                                                          # abacus with hollow sides
for i in range(4):
    a = i*pi/2
    for t in np.linspace(-1, 1, 9)[:-1]: d = .56+.14*t*t; ab.append((d*cos(a)-t*.62*sin(a)*1.0, d*sin(a)+t*.62*cos(a)))
for z0, z1, g in ((ZC+.63, ZC+.70, .95), (ZC+.70, ZC+.83, 1.03)):
    for i in range(len(ab)): p, q2 = ab[i], ab[(i+1)%len(ab)]; C.face([(p[0]*g,p[1]*g,z0),(q2[0]*g,q2[1]*g,z0),(q2[0]*g,q2[1]*g,z1),(p[0]*g,p[1]*g,z1)])
    C.face([(p[0]*g,p[1]*g,z0) for p in ab][::-1]); C.face([(p[0]*g,p[1]*g,z1) for p in ab])
col = C.done(35); col.location = (*COLS[0], FLOOR)
for i, p in enumerate(COLS[1:]): inst(col, f"column {i}", (*p, FLOOR))

# ---------- steps, terrace wings, balustrade ----------
S = Mesh("steps", [STONE, BRICK, WALK])
def stairs(y0, z0, n, run, rise, x, sg):
    for i in range(n): y = y0+run*i; z = z0-rise*(i+1); box(S, flat(0, sg*(y+run), -sg, 0), -x, x, COURT-1.2, z, -run, 0); box(S, flat(0, sg*(y+run), -sg, 0), -x, x, z-.045, z+.004, -run, .03)
stairs(20.40, FLOOR, 15, .335, .165, 7.55, -1); stairs(15.8, FLOOR, 23, .335, .165, 7.55, 1)
for sg in (-1, 1):
    yf, yb = 20.1, 11.2
    for s in (-1, 1):
        P = flat(0, sg*yf, 1, 0) if sg < 0 else flat(0, sg*yf, -1, 0); a, b = (7.55, 30.5) if s > 0 else (-30.5, -7.55); hs = [(s*9.93-.92, s*9.93+.92, 127.3, (lambda c: lambda u: 128.05+math.sqrt(max(0,.92**2-(u-c)**2)))(s*9.93))]
        cs = [s*(12.62+2.72*k) for k in range(7)]
        hs += [(c-.92, c+.92, 128.02, (lambda c: lambda u: 128.05+math.sqrt(max(0,.92**2-(u-c)**2)))(c)) for c in cs if abs(c) < 29.4]; wall(B, P, a, b, COURT-.5, 129.35, hs, 3, .3, 0, 1)
        G.face([P(s*9.93-.92,127.3,-.29),P(s*9.93+.92,127.3,-.29),P(s*9.93+.92,129,-.29),P(s*9.93-.92,129,-.29)], None, 2)
        for c in cs:
            if abs(c) > 29.4: continue
            G.face([P(c-.92,128.0,-.28),P(c+.92,128.0,-.28),P(c+.92,129,-.28),P(c-.92,129,-.28)], None, random.choice((1,2,2)))
            for i in range(1, 6):
                t = pi*i/6; n = np.array([-sin(t), cos(t)])*.014; e = np.array([cos(t), sin(t)]); q = [e*.2+n, e*.92+n, e*.92-n, e*.2-n]; W.face([P(c+v[0], 128.05+v[1], -.2) for v in q])
            for r0, r1 in ((.18,.21),(.54,.57),(.86,.93)):
                for i in range(20): t0, t1 = pi*i/20, pi*(i+1)/20; W.face([P(c+r*cos(t), 128.05+r*sin(t), -.19) for r, t in ((r0,t0),(r1,t0),(r1,t1),(r0,t1))])
        for c in cs+[s*9.93]: box(W, P, c-.13, c+.13, 128.95, 129.36, -.02, .05)
        for o, z0, z1 in ((.08,129.33,129.47),(.16,129.47,129.60),(.24,129.60,129.78)): box(W, P, a, b, z0, z1, -.5, o)
        box(S, P, a, b, 129.5, 129.76, -(yf-yb), 0, 2)
        box(W, P, a, b, 129.78, 129.90, -.16, .16); box(W, P, a, b, 130.52, 130.66, -.17, .17); ps = [s*(7.8+2.72*k) for k in range(9)]
        for c in ps: box(W, P, c-.2, c+.2, 129.78, 130.68, -.19, .19)
        for c in ps[:-1]:
            for i in range(6): BAL.append((*P(c+s*(.42+.375*i), 129.9, 0)[:2], 129.9)) if 'BAL' in globals() else globals().__setitem__('BAL', [(*P(c+s*(.42+.375*i), 129.9, 0)[:2], 129.9)])
bl = Mesh("baluster", [WHITE]); lathe(bl, [(.085,0),(.085,.06),(.05,.08),(.06,.12),(.092,.2),(.085,.28),(.05,.42),(.042,.48),(.06,.5),(.05,.53),(.08,.56),(.08,.63)], 14); bo = bl.done(40); bo.location = BAL[0]
for i, p in enumerate(BAL[1:]): inst(bo, f"b{i}", p)
# iron handrails on the south steps
for x in (-7.2, -2.6, 2.6, 7.2):
    top, bot = np.array([x,-20.45,FLOOR+.92]), np.array([x,-25.5,LAWN+.92]); cu = bpy.data.curves.new("rail","CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .022
    for ln in [(top, bot)]+[((top+(bot-top)*t), (top+(bot-top)*t)-np.array([0,0,.95])) for t in np.linspace(0, 1, 8)]: sp = cu.splines.new("POLY"); sp.points.add(1); sp.points[0].co = (*ln[0],1); sp.points[1].co = (*ln[1],1)
    cu.materials.append(DARK); sc.collection.objects.link(bpy.data.objects.new("rail", cu))
B.done(); W.done(30); S.done()

# ---------- ground ----------
def plane(name, x0, x1, y0, y1, z, m): q = Mesh(name, [m]); q.face([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]); return q.done()
def leafmat(name, c1, c2):
    m = mat(name, c1, .55); t = m.node_tree; N, L = t.nodes, t.links; b = N["Principled BSDF"]; g = N.new("ShaderNodeNewGeometry"); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (*c1,1); r.color_ramp.elements[1].color = (*c2,1); L.new(g.outputs["Random Per Island"], r.inputs["Fac"]); L.new(r.outputs["Color"], b.inputs["Base Color"])
    tr = N.new("ShaderNodeBsdfTranslucent"); L.new(r.outputs["Color"], tr.inputs["Color"]); mx = N.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .35; L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs["Surface"]); return m
CAMY = float(opt("--camy", "-98"))
def leaves(pts, size, m, name):
    n = len(pts); a = rng.normal(size=(n,3)); a /= np.linalg.norm(a, axis=1)[:,None]; b = np.cross(a, rng.normal(size=(n,3))); b /= np.linalg.norm(b, axis=1)[:,None]; s = size*rng.uniform(.7,1.3,(n,1)); v = np.stack([pts-a*s, pts+b*s*.45, pts+a*s, pts-b*s*.45], 1).astype("f4")
    me = bpy.data.meshes.new(name); me.vertices.add(4*n); me.vertices.foreach_set("co", v.ravel()); me.loops.add(4*n); me.loops.foreach_set("vertex_index", np.arange(4*n)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n)*4); me.update(); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
hd = []
for s in (-1, 1):
    for c in np.arange(11.6, 29, 1.15): hd.append(np.array([s*c, -21.3, LAWN+.42])+rng.normal(size=(5200,3))*[.27,.24,.2])
leaves(np.concatenate(hd), .035, leafmat("hedge", (.02,.05,.012), (.07,.11,.03)), "hedge")
GLB = opt("--glb", None); src = open(HERE+"/lawn.py").read(); exec(src.split("# ---------- ground with the real terraces")[0] if GLB else src)
G.done()
if GLB:                                                                                       # the same buildings for the web page: no ground, trees or lights
    bpy.context.view_layer.update(); n = {}
    for o in list(sc.objects):
        k = o.name.split(".")[0]; keep = o.type in ("MESH", "CURVE") and o.matrix_world.translation.z > -10 and k not in ("hedge", "rooms", "grass")
        if keep and o.type == "CURVE": o.data.bevel_resolution = 0
        o.select_set(keep)
        if keep and o.type == "MESH": a = n.setdefault(k, [0, 0]); a[0] += 1; a[1] = len(o.data.polygons)
    print("GLB", n); bpy.ops.export_scene.gltf(filepath=GLB, use_selection=True, export_apply=False, export_yup=True, export_materials="EXPORT", export_normals=True, export_texcoords=True, export_animations=False, export_lights=False, export_cameras=False); sys.exit(0)
# ---------- light ----------
def light(kind, loc, e, col, size=.2): l = bpy.data.lights.new("l", kind); l.energy = e; l.color = col; l.shadow_soft_size = size; o = bpy.data.objects.new("l", l); o.location = loc; o.visible_glossy = False; sc.collection.objects.link(o); return o
for x in (-4.1, 0, 4.1): light("POINT", (x, -16.2, 136.6), 300, (1,.62,.30), .25)
for x, y, z in ROOMS:
    if y > -110: light("POINT", (x, y, z), 38, (1,.6,.28), .1)
for s in (-1, 1):
    for x in (6.0, 3.0): o = light("SPOT", (s*x, -27.5, LAWN+.2), 700, (1,.70,.42), .3); o.data.spot_size = rad(75); o.data.spot_blend = 1; o.rotation_euler = (rad(180-52), 0, 0) ; o.rotation_euler = (rad(142),0,0)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; sk = N.new("ShaderNodeTexSky")
types = [e.identifier for e in sk.bl_rna.properties["sky_type"].enum_items]; sk.sky_type = next(t for t in ("MULTIPLE_SCATTERING", "NISHITA") if t in types); sk.sun_disc = False; sk.sun_elevation = rad(float(opt("--sun", "1.2"))); sk.sun_rotation = rad(248)
tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2,1.6,9); mp.inputs["Rotation"].default_value = (.12,.05,.4); cn = N.new("ShaderNodeTexNoise"); cn.inputs["Scale"].default_value = 2.1; cn.inputs["Detail"].default_value = 9; cn.inputs["Roughness"].default_value = .6; cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = .50; cr.color_ramp.elements[1].position = .78
cr.color_ramp.elements[1].color = (.75,.75,.75,1); L.new(tc.outputs["Generated"], mp.inputs[0]); L.new(mp.outputs[0], cn.inputs["Vector"]); L.new(cn.outputs["Fac"], cr.inputs["Fac"]); cm = N.new("ShaderNodeMix"); cm.data_type = "RGBA"; cm.inputs["B"].default_value = (1.5,.72,.50,1); L.new(cr.outputs["Color"], cm.inputs["Factor"]); L.new(sk.outputs[0], cm.inputs["A"]); L.new(cm.outputs["Result"], N["Background"].inputs[0]); N["Background"].inputs[1].default_value = float(opt("--sky", ".6"))
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 2.4; sun.angle = rad(2.5); sun.color = (1,.50,.26); so = bpy.data.objects.new("sun", sun); so.rotation_euler = (rad(83), 0, rad(-58)); sc.collection.objects.link(so)
# ---------- camera ----------
V = {"lawn": ((-2.6,-96,129.0), (0,-12,136.4), 38), "ortho": ((0,-200,137.5), (0,0,137.5), 50), "close": ((-9,-34,129.2), (.5,-15,136.3), 26), "west": ((-34,-30,131), (0,-6,135), 28)}[opt("--view", "lawn")]
cam = bpy.data.cameras.new("c"); cam.lens = V[2]; cam.clip_end = 900; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co; co.location = V[0]
from mathutils import Vector; co.rotation_euler = (Vector(V[1])-Vector(V[0])).to_track_quat("-Z", "Y").to_euler()
if opt("--view", "lawn") == "lawn": co.rotation_euler[0] = rad(90); cam.shift_y = .125                       # keep the columns upright
if opt("--view", "lawn") == "ortho":
    cam.type = "ORTHO"; cam.ortho_scale = 60
    for o in sc.objects:
        if o.name.split(".")[0] in ("t", "grass", "fallen", "tc", "hedge"): o.hide_render = True
sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
for d in pr.devices: d.use = d.type == "METAL"
sc.cycles.device = "GPU"; sc.cycles.samples = int(opt("--spp", "96")); sc.cycles.use_denoising = True; sc.cycles.sample_clamp_indirect = 6; sc.render.resolution_x = int(opt("--w", "1920")); sc.render.resolution_y = int(sc.render.resolution_x*9/16)
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = float(opt("--ev", "0")); sc.render.filepath = OUT
if "--blend" in A: bpy.ops.wm.save_as_mainfile(filepath=opt("--blend", ""))
bpy.ops.render.render(write_still=True); print("polygons", sum(len(o.data.polygons) for o in sc.objects if o.type == "MESH"))
