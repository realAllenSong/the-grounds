# The Lawn: terraces, ten pavilions, colonnades, student rooms. Run inside build.py's namespace.
# Positions: OSM outlines and lidar heights in campus/data; orders and fronts: HABS drawings and photographs.
CD = os.path.join(HERE, "..", "campus", "data"); tj = json.load(open(CD+"/terrain.json")); TG = np.fromfile(CD+"/terrain.u16", "<u2").reshape(tj["ny"], tj["nx"])*tj["scale"]+tj["offset"]
def hgt(x, y):
    fx, fy = np.clip((np.asarray(x, float)-tj["x0"])/tj["step"]-.25, 0, tj["nx"]-1.01), np.clip((np.asarray(y, float)-tj["y0"])/tj["step"]-.25, 0, tj["ny"]-1.01); i, j = fx.astype(int), fy.astype(int); a, b = fx-i, fy-j
    return (TG[j,i]*(1-a)+TG[j,i+1]*a)*(1-b)+(TG[j+1,i]*(1-a)+TG[j+1,i+1]*a)*b+LAWN
lev = lambda y: LAWN+(0 if y > -104 else -1.18 if y > -177 else -2.35)
SHUT = mat("shutters", (.012,.016,.014), .5); LB = Mesh("lawn brick", [BRICK, WHITE, STONE, WALK]); LW = Mesh("lawn trim", [WHITE, SHUT, SLATE, DOOR]); RAILS = Mesh("lawn railings", [WHITE])
def bar(M, P, a, z, b, w, t, o=0, m=0):                                              # a thin square bar from (a,z) to (b,w)
    d = np.array([b-a, w-z]); L_ = np.hypot(*d); n = np.array([-d[1], d[0]])/L_*t/2; q = [(a+n[0],z+n[1]),(b+n[0],w+n[1]),(b-n[0],w-n[1]),(a-n[0],z-n[1])]
    M.face([P(u,v,o+t/2) for u, v in q][::-1], None, m); M.face([P(u,v,o-t/2) for u, v in q], None, m)
    for (u0,v0),(u1,v1) in ((q[0],q[1]),(q[2],q[3])): M.face([P(u0,v0,o-t/2),P(u1,v1,o-t/2),P(u1,v1,o+t/2),P(u0,v0,o+t/2)], None, m)
def railing(P, a, b, z, h=.86, o=0, bay=1.9):                                          # the white Chinese lattice
    n = max(1, round(abs(b-a)/bay)); us = np.linspace(a, b, n+1)
    for u in us: box(RAILS, P, u-.055, u+.055, z, z+h+.06, o-.055, o+.055)
    bar(RAILS, P, a, z+h, b, z+h, .075, o); bar(RAILS, P, a, z+.12, b, z+.12, .05, o)
    for u, w in zip(us, us[1:]):
        lo, hi, c, d = z+.12, z+h, (u+w)/2, (w-u)/2
        for s in (-1, 1): bar(RAILS, P, c-s*d, lo, c+s*d, hi, .035, o); bar(RAILS, P, c-s*d, (lo+hi)/2, c, hi if s > 0 else lo, .03, o); bar(RAILS, P, c, lo if s > 0 else hi, c+s*d, (lo+hi)/2, .03, o)
def sash(P, c, zb, zt, gw=1.05, lit=0, shut=True):
    window(P, c, zb, zt, 4, 6, lit, LW, G, gw)
    if shut:
        for s in (-1, 1):
            a, b = sorted((c+s*(gw/2+.17), c+s*(gw/2+.17+gw/2))); box(LW, P, a, b, zb-.02, zt+.05, .0, .05, 1)
            for i in range(int((zt-zb)/.12)): box(LW, P, a+.05, b-.05, zb+.03+i*.12, zb+.10+i*.12, .05, .066, 1)
# column kinds, unit height 7.1 m (giant) and the Tuscan of the colonnade
def giant(kind):
    M = Mesh("giant "+kind, [WHITE]); H = 7.1; r = .44; sh = [(r*(1-.16*max(0,(t-.3)/.7)**1.6), .42+(H-1.0)*t) for t in np.linspace(0, 1, 9)]
    box(M, flat(0,-.6,1,0), -.6, .6, 0, .16, -1.2, 0); lathe(M, tor(.52,.16,.14)+[(.49,.31)]+tor(.485,.31,.08)+[(r,.42)]+sh+tor(.385,H-.56,.05)+[(.37,H-.5)], 28)
    if kind == "Doric": lathe(M, [(.37,H-.5),(.37,H-.26),(.40,H-.24),(.48,H-.14)], 28); box(M, flat(0,-.52,1,0), -.52, .52, H-.14, H, -1.04, 0)
    if kind == "Ionic":
        lathe(M, [(.37,H-.5),(.37,H-.36),(.47,H-.26)], 28); box(M, flat(0,-.5,1,0), -.5, .5, H-.09, H, -1.0, 0); box(M, flat(0,-.42,1,0), -.42, .42, H-.27, H-.09, -.84, 0)
        for sx in (-1, 1):
            for i in range(14):
                a, b = 2*pi*i/14, 2*pi*(i+1)/14; f = lambda t, y, q=.19: (sx*.44+q*cos(t), y, H-.30+q*sin(t)); M.face([f(a,-.46),f(b,-.46),f(b,.46),f(a,.46)])
                for y in (-.46, .46): M.face([(sx*.44, y, H-.30), f(a,y), f(b,y)][::1 if y < 0 else -1]); M.face([f(a,y*1.03,.12),f(b,y*1.03,.12),f(b,y*1.03,.07),f(a,y*1.03,.07)])
    return M.done(40)
if True:
    gi = {k: giant(k) for k in ("Doric", "Ionic")}
    for o in gi.values(): o.location = (0, 0, -80)
    tc = Mesh("tuscan", [WHITE]); box(tc, flat(0,-.33,1,0), -.33, .33, 0, .12, -.66, 0); lathe(tc, tor(.30,.12,.11)+[(.27,.27),(.265,.9),(.255,1.6),(.215,2.85)]+tor(.225,2.86,.05)+[(.215,2.93),(.215,3.05),(.27,3.12)], 20); box(tc, flat(0,-.29,1,0), -.29, .29, 3.12, 3.22, -.58, 0); to = tc.done(40); to.location = (0, 0, -80)
# name, side, y north, y south, front columns, order, pediment, wall line |x|, back |x|, eave and ridge above the terrace
PAV = [("II",1,-20.1,-31.6,4,"Ionic",True,33.4,46.0,8.3,11.3), ("I",-1,-20.2,-34.5,4,"Doric",True,33.0,45.6,8.4,11.8), ("IV",1,-49.9,-62.3,4,"Doric",True,33.4,46.0,8.4,11.5), ("III",-1,-50.0,-62.4,4,"Corinthian",True,33.0,46.0,8.2,11.0),
       ("VI",1,-89.2,-102.7,0,None,False,33.4,46.4,8.6,11.4), ("V",-1,-88.8,-102.9,6,"Ionic",False,33.0,46.5,8.4,11.4), ("VIII",1,-133.6,-145.4,0,"Corinthian",False,33.0,46.0,8.8,10.6), ("VII",-1,-134.0,-145.9,6,"Tuscan",True,33.0,46.0,8.3,11.2),
       ("X",1,-176.3,-190.0,4,"Doric",True,33.4,46.5,8.5,12.0), ("IX",-1,-177.1,-190.4,0,None,False,33.0,46.0,8.0,11.0)]
def gable(M, x0, x1, yc, hw, z0, z1, m):
    for s in (-1, 1): q = [(x0, yc+s*hw, z0), (x1, yc+s*hw, z0), (x1, yc, z1), (x0, yc, z1)]; M.face(q if (s < 0) == (x1 > x0) else q[::-1], None, m)
def hip(M, x0, x1, y0, y1, z0, z1, m):
    xc0, xc1, yc = x0+(x1-x0)*.38, x1-(x1-x0)*.38, (y0+y1)/2; A_, B_, C_, D_ = (x0,y0,z0), (x1,y0,z0), (x1,y1,z0), (x0,y1,z0); R0, R1 = (xc0,yc,z1), (xc1,yc,z1)
    for q in ([A_,B_,R1,R0],[B_,C_,R1],[C_,D_,R0,R1],[D_,A_,R0]): M.face(q, None, m)
def chimney(x, y, z0, z1, w=1.0, d=1.5): 
    for q in (flat(x-w/2,y-d/2,1,0), flat(x+w/2,y+d/2,-1,0)): box(LB, q, 0, w, z0, z1, -d, 0); box(LB, q, -.08, w+.08, z1-.35, z1-.1, -d-.08, .08)
CORN = [(0,0),(.05,.02),(.05,.42),(.09,.44),(.09,.82),(.16,.88),(.30,.92),(.50,.96),(.50,1.08),(.60,1.18),(.62,1.24),(0,1.26)]
random.seed(5); ROOMS = []
for name, s, yn, ys, nc, order, ped, xw, xb, ev, rg in PAV:
    z = lev((yn+ys)/2)+.17; yc, hw = (yn+ys)/2, (yn-ys)/2; F = flat(s*xw, yc, 0, -s); ze, zr = z+ev, z+rg; cz = ze-1.26; bays = (-hw*.62, 0, hw*.62); xf = 29.6
    # brick body
    hs = [(c-.525, c+.525, z+.95, z+3.05) for c in bays if c] + [(c-.525, c+.525, z+4.75, z+6.55) for c in bays] + [(-.6, .6, z, z+2.75)]
    if name == "VII": hs = [(c-.85, c+.85, z, (lambda c: lambda u: z+2.0+math.sqrt(max(0,.85**2-(u-c)**2)))(c)) for c in (-4.6,-2.3,0,2.3,4.6)] + [h for h in hs if h[2] > z+4]
    if name == "IX": hs = [h for h in hs if h[2] != z and not (h[0] < 0 < h[1])] + [(-2.0, 2.0, z, lambda u: z+4.3+math.sqrt(max(0,4-u*u)))]
    wall(LB, F, -hw, hw, z-4, cz, hs, 5, .25, 0, 1)
    for q in (1, -1):
        S_ = flat(s*xw, yc+q*hw, q*s*-1.0 if False else (-1 if q > 0 else 1), 0); ln = xb-xw; rngx = sorted((0, -s*ln if q > 0 else s*ln)); mids = [rngx[0]+ln*t for t in (.2,.5,.8)]
        wall(LB, S_, rngx[0], rngx[1], z-4, cz, [(c-.5, c+.5, a, b) for c in mids for a, b in ((z+.95,z+3.05),(z+4.75,z+6.55))], 5, .2, 0, 1)
        for c in mids: sash(S_, c, z+.95, z+3.05, 1.0, random.choice((0,1,2))); sash(S_, c, z+4.75, z+6.55, 1.0, random.choice((0,0,1)))
    Bk = flat(s*xb, yc, 0, s); wall(LB, Bk, -hw, hw, z-4, cz, [], 6)
    for c in bays:
        if name not in ("VII", "IX") and c: sash(F, c, z+.95, z+3.05, 1.05, random.choice((1,2,2)))
        if name != "IX" or c: sash(F, c, z+4.75, z+6.55, 1.05, random.choice((0,1,2)))
    if name == "IX":                                                                      # the half-domed niche
        t = np.linspace(-pi/2, pi/2, 17); q = lambda a, zz, r=2.0: F(r*sin(a), zz, -r*cos(a))
        for a, b in zip(t, t[1:]):
            LW.face([q(b,z), q(a,z), q(a,z+4.3), q(b,z+4.3)][::-1])
            for k in range(6): u, w = k*pi/12, (k+1)*pi/12; LW.face([q(a,z+4.3+2*sin(u),2*cos(u)), q(b,z+4.3+2*sin(u),2*cos(u)), q(b,z+4.3+2*sin(w),2*cos(w)), q(a,z+4.3+2*sin(w),2*cos(w))])
        sash(F, bays[0], z+.95, z+3.05, 1.05, 1); sash(F, bays[2], z+.95, z+3.05, 1.05, 2)
    if name == "VII":
        for c in (-4.6,-2.3,0,2.3,4.6): box(LW, F, c-.85, c+.85, z, z+2.9, -2.2, -2.1, 3)
    elif name != "IX":
        box(LW, F, -.6, .6, z, z+2.2, -.2, -.14, 3); G.face([F(-.6,z+2.2,-.16),F(.6,z+2.2,-.16),F(.6,z+2.75,-.16),F(-.6,z+2.75,-.16)], None, 2); box(LW, F, -.75, .75, z+2.75, z+2.95, -.1, .06)
        for sg in (-1, 1): box(LW, F, *sorted((sg*.6, sg*.76)), z, z+2.8, -.1, .05)
    # portico of giant columns, or a plain cornice
    front = xf if nc else xw
    x0, x1 = s*front, s*xb; path = [(x1, yc-hw), (x0, yc-hw), (x0, yc+hw), (x1, yc+hw), ]
    path = path if s < 0 else path[::-1]
    sweep(LW, [(o, cz+h) for o, h in CORN], [(a, b) for a, b in path][::1 if s > 0 else 1] if False else ([(x1,yc+hw),(x0,yc+hw),(x0,yc-hw),(x1,yc-hw)] if s > 0 else [(x1,yc-hw),(x0,yc-hw),(x0,yc+hw),(x1,yc+hw)])[::-1])
    if nc:
        LW.face([(s*xf, yc-hw, cz+.01), (s*xf, yc+hw, cz+.01), (s*xw, yc+hw, cz+.01), (s*xw, yc-hw, cz+.01)][::s])
        lower = 3.35 if name == "VII" else 0; hcol = cz-z-lower
        for i in range(nc):
            y = yc+hw-.55-(2*hw-1.1)*i/(nc-1); loc = (s*(xf+.52), y, z+lower)
            if order == "Corinthian": q = inst(col, "pcol", loc, 0, (.93, .93, hcol/8.70))
            else: q = inst(gi["Doric" if order == "Tuscan" else order], "pcol", loc, 0 if order != "Ionic" else pi/2, (.62 if name == "VII" else 1,)*2+(hcol/7.1,))
        if name == "VII": A_ = flat(s*(xf+.2), yc, 0, -s); wall(LB, A_, -hw, hw, z-1, z+3.0, [(c-.85, c+.85, z, (lambda c: lambda u: z+1.9+math.sqrt(max(0,.85**2-(u-c)**2)))(c)) for c in (-4.6,-2.3,0,2.3,4.6)], 5, .6, 0, 0); box(LW, A_, -hw, hw, z+3.0, z+3.35, -3.2, .1); railing(A_, -hw+.2, hw-.2, z+3.35, .9, -.5)
        else: Bc = flat(s*(xw-1.35), yc, 0, -s); box(LW, Bc, -hw+.3, hw-.3, z+3.55, z+3.75, -1.35, 0); railing(Bc, -hw+.35, hw-.35, z+3.75, .9, -.08)
    if ped:
        gable(LW, s*(front-.62), s*xb, yc, hw+.62, ze-.02, zr, 2); T_ = flat(s*front, yc, 0, -s); H_ = zr-ze; w_ = hw+.62; LW.face([T_(-w_+.4,ze), T_(w_-.4,ze), T_(0,zr-.25)])
        for sg in (-1, 1):
            for a, b, t0, t1 in ((0,.55,-.05,.10),(0,.35,-.22,-.05)): q = [T_(sg*w_, ze+t0, b), T_(0, zr+t0, b), T_(0, zr+t1, b), T_(sg*w_, ze+t1, b)]; LW.face(q[::-sg]); r_ = [T_(sg*w_, ze+t0, b), T_(0, zr+t0, b), T_(0, zr+t0, 0), T_(sg*w_, ze+t0, 0)]; LW.face(r_[::sg])
        for i in range(12): a, b = pi*i/12, pi*(i+1)/12; f = lambda r, a, o: T_(r*cos(a), ze+.55+r*sin(a), o); G.face([T_(0,ze+.55,.03), f(.9,a,.03), f(.9,b,.03)], None, 1); LW.face([f(.9,a,.06), f(1.06,a,.06), f(1.06,b,.06), f(.9,b,.06)])
        for i in range(1, 6): a = pi*i/6; bar(LW, T_, .2*cos(a), ze+.55+.2*sin(a), .92*cos(a), ze+.55+.92*sin(a), .03, .05)
    elif name in ("V", "VI", "VIII", "IX"): hip(LW, *sorted((s*(front-.6), s*(xb+.6))), yc-hw-.6, yc+hw+.6, ze-.02, zr if name != "V" else zr-.6, 2)
    chimney(s*(xw+xb)/2, yc, ze, zr+1.6)
    if nc: box(LB, flat(s*xf-(.0 if s > 0 else 0), yc, 0, -s), -hw, hw, z-3, z, -(xw-xf), .25, 3)
# colonnades and rooms between the pavilions
for s in (-1, 1):
    P_ = sorted([(p[2], p[3], p[0]) for p in PAV if p[1] == s], reverse=True); ends = [(a[1], b[0]) for a, b in zip(P_, P_[1:])]
    spans = ends + [(yn, ys) for n_, yn, ys in [(p[0], p[2], p[3]) for p in PAV if p[1] == s and p[0] in ("VI", "VIII", "IX")]]
    for yn, ys in spans:
        z = lev((yn+ys)/2-.01)+.17; plain = (yn, ys) not in ends; L_ = yn-ys; C_ = flat(s*30.15, (yn+ys)/2, 0, -s); n = max(2, round(L_/2.15)); h = L_/2
        for i in range(n+1): inst(to, "tcol", (s*30.35, yn-L_*i/n, z))
        for a, b, o in ((3.22,3.5,.02),(3.5,3.62,.10),(3.62,3.74,.22)): box(LW, C_, -h, h, z+a, z+b, -3.4, o)
        box(LB, C_, -h, h, z-3, z, -3.4, .25, 3); railing(C_, -h, h, z+3.74, .84, -.15)
        if plain: continue
        W_ = flat(s*33.4, (yn+ys)/2, 0, -s); k = max(1, round(L_/3.9)); cs = [-h+L_*(i+.5)/k for i in range(k)]; wall(LB, W_, -h, h, z-3, z+3.3, [(c-.5, c+.5, z, z+2.35) for c in cs], 5, .16, 0, 1)
        for c in cs:
            lit = random.random() < .6; box(LW, W_, c-.5, c+.5, z, z+2.0, -.13, -.08, 3); G.face([W_(c-.5,z+2.0,-.1),W_(c+.5,z+2.0,-.1),W_(c+.5,z+2.35,-.1),W_(c-.5,z+2.35,-.1)], None, 2 if lit else 0); box(LW, W_, c-.62, c+.62, z+2.35, z+2.5, -.08, .05)
            for sg in (-1, 1): box(LW, W_, *sorted((c+sg*.5, c+sg*.62)), z, z+2.4, -.08, .05); box(LW, W_, *sorted((c+sg*.64, c+sg*1.12)), z+.05, z+2.35, 0, .05, 1)
            ROOMS.append((s*31.8, (yn+ys)/2-s*c if False else W_(c, 0)[1], z+3.05))
        box(LW, flat(s*33.3, (yn+ys)/2, 0, -s), -h, h, z+3.74, z+3.9, -5.6, 0, 2); wall(LB, flat(s*38.7, (yn+ys)/2, 0, s), -h, h, z-4, z+3.8, [], 6)
        for c in cs[::2]: chimney(s*36, W_(c+.5*L_/k, 0)[1], z+3.7, z+5.5, .7, .9)
LB.done(); LW.done(30); RAILS.done()

# ---------- ground with the real terraces ----------
def patch(mname):                                                                          # worn, patchy turf: green, straw and bare red clay
    m = mat(mname, (.08,.1,.03), 1); t = m.node_tree; N, L = t.nodes, t.links; b = N["Principled BSDF"]; g = N.new("ShaderNodeNewGeometry"); f = N.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = .16; f.inputs["Detail"].default_value = 9; f.inputs["Roughness"].default_value = .68; L.new(g.outputs["Position"], f.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = .30; e[0].color = (.105,.052,.028,1); e[1].position = .72; e[1].color = (.050,.105,.018,1)
    for p, c in ((.40,(.20,.15,.055,1)),(.50,(.13,.14,.035,1)),(.58,(.078,.125,.024,1))): q = r.color_ramp.elements.new(p); q.color = c
    L.new(f.outputs["Fac"], r.inputs["Fac"]); L.new(r.outputs["Color"], b.inputs["Base Color"]); return m
TURF = patch("turf"); xs, ys_ = np.arange(-300, 301, 2.), np.arange(-420, 261, 2.); gx, gy = np.meshgrid(xs, ys_); gz = hgt(gx, gy); me = bpy.data.meshes.new("terrain"); nx = len(xs); V_ = np.stack([gx, gy, gz], -1).reshape(-1, 3)
F_ = [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(len(ys_)-1) for i in range(nx-1) if not (abs(xs[i]+1) < 30 and -20 < ys_[j]+1 < 20)]
me.from_pydata(V_.tolist(), [], F_); me.materials.append(TURF); me.shade_smooth(); sc.collection.objects.link(bpy.data.objects.new("terrain", me)); plane("courts", -31, 31, -20.2, 20.2, COURT, WALK)
WY = json.load(open(CD+"/ways.json")); WK = Mesh("walks", [WALK, STONE])
for w in WY["roads"]:
    if w["k"] not in ("footway", "path", "pedestrian") or w["area"]: continue
    q = np.array(w["p"], float)
    if not ((abs(q[:,0]) < 110) & (q[:,1] > -260) & (q[:,1] < 90)).any(): continue
    hw_ = .95 if w["s"] != "concrete" else .8; pts_ = [q[0]]
    for a, b in zip(q, q[1:]): n = max(1, int(np.hypot(*(b-a))/1.5)); pts_ += [a+(b-a)*i/n for i in range(1, n+1)]
    for a, b in zip(pts_, pts_[1:]):
        d = b-a; l = np.hypot(*d)
        if l < .05 or (abs(a[0]) < 30 and -20 < a[1] < 20): continue
        nn = np.array([-d[1], d[0]])/l*hw_; c4 = [a+nn, a-nn, b-nn, b+nn]; WK.face([(p[0], p[1], float(hgt(*p))+.035) for p in c4], [(0,0),(0,1),(1,1),(1,0)], 0 if w["s"] != "concrete" else 1)
WK.done()
# grass blades, thinner where the turf is worn; clumps and tall weeds, not a carpet
from mathutils import noise as mn
def gpatch(px, py): return np.array([mn.fractal((x*.16+3, y*.16, 1.7), 1, 2, 5) for x, y in zip(px, py)])
BM_ = [leafmat("grass green", (.05,.105,.016), (.15,.20,.04)), leafmat("grass straw", (.24,.18,.07), (.40,.31,.13))]
def turf(n, x, y0, y1):
    px, py = rng.uniform(-x, x, n), y0+(y1-y0)*rng.random(n)**2.1; cell = {}
    kx, ky = np.round(px*2.5).astype(int), np.round(py*2.5).astype(int); key = kx*100003+ky; u, inv = np.unique(key, return_inverse=True); ux, uy = kx[np.unique(key, return_index=True)[1]]/2.5, ky[np.unique(key, return_index=True)[1]]/2.5; d = gpatch(ux, uy)[inv]+rng.normal(0, .16, n)
    keep = rng.random(n) < np.clip(.62+d*1.1, .10, 1); px, py, d = px[keep], py[keep], d[keep]; tall = rng.random(len(px)) < .012
    for gi_, k in ((0, d > -.13), (1, d <= -.13)):
        m = k.sum(); X, Y = px[k], py[k]; Z = hgt(X, Y); hh = rng.gamma(4, .0125, m)*(1+1.9*tall[k])*(1 if gi_ == 0 else .8); a = rng.uniform(0, 2*pi, m); w = .0035+.00085*(Y-y0); le = rng.normal(0, .55, (m,2))*hh[:,None]; dd = np.c_[np.cos(a), np.sin(a)]*w[:,None]; v = np.empty((m,3,3), "f4")
        v[:,0] = np.c_[X-dd[:,0], Y-dd[:,1], Z-.01]; v[:,1] = np.c_[X+dd[:,0], Y+dd[:,1], Z-.01]; v[:,2] = np.c_[X+le[:,0], Y+le[:,1], Z+hh]; me = bpy.data.meshes.new("grass"); me.vertices.add(3*m); me.vertices.foreach_set("co", v.ravel()); me.loops.add(3*m); me.loops.foreach_set("vertex_index", np.arange(3*m)); me.polygons.add(m); me.polygons.foreach_set("loop_start", np.arange(m)*3); me.update(); me.materials.append(BM_[gi_]); sc.collection.objects.link(bpy.data.objects.new("grass", me))
# ---------- trees where they stand ----------
BARK = noise_mix(mat("bark", (.1,.07,.05), .95), (.045,.036,.028), (.14,.115,.09), 9, 9, .9)
def tree2(name, m, dens, cr=.42, seed=1, evergreen=False):
    """unit tree 20 m tall, vase-shaped like the ashes and maples on the Lawn; returns [wood, leaves]"""
    g = np.random.default_rng(seed); H = 20.; br, tips = [], []
    def grow(p, d, L_, r, lv):
        k = 6; pts = [(p.copy(), r)]; q = p.copy(); r1 = r*(.78 if lv == 0 else .5)
        for i in range(k):
            d = d+g.normal(size=3)*(.05 if lv == 0 else .13)+np.array([0,0,.03+.035*lv]); d /= np.linalg.norm(d); q = q+d*L_/k; pts.append((q.copy(), r+(r1-r)*(i+1)/k))
            if lv >= 4: tips.append(q.copy())
        br.append(pts)
        if lv >= 6: return
        n = {0: 5, 1: 4, 2: 3, 3: 3, 4: 3, 5: 2}[lv]
        for j in range(n):
            a = 2*pi*(j+g.random()*.7)/n; i = k if j < 2 else int(g.integers(2, k+1)) if lv else int(g.integers(4, k+1)); perp = np.cross(d, [cos(a), sin(a), .15]); perp /= np.linalg.norm(perp); t = g.uniform(.30,.55) if lv == 0 else g.uniform(.3,.75); e = d*(1-t)+perp*t; grow(pts[i][0], e/np.linalg.norm(e), L_*g.uniform(.62,.86) if lv else H*g.uniform(.24,.30), pts[i][1]*g.uniform(.52,.72), lv+1)
    grow(np.zeros(3), np.array([0,0,1.]), H*(.24 if not evergreen else .14), .42, 0); cu = bpy.data.curves.new(name+" wood", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1; cu.bevel_resolution = 1; cu.materials.append(BARK); top = max(p[2] for p in tips); f = H/top
    for b in br:
        s_ = cu.splines.new("POLY"); s_.points.add(len(b)-1)
        for i, (p, r) in enumerate(b): s_.points[i].co = (*(p*f),1); s_.points[i].radius = max(.006, r)
    w = bpy.data.objects.new(name+" wood", cu); sc.collection.objects.link(w); out = [w]; T_ = np.array(tips)*f
    if dens: i = g.integers(0, len(T_), dens); i = i[(np.sin(T_[i,0]*.9+seed)+np.cos(T_[i,1]*1.1)+g.normal(0,.7,len(i))) > (-.6 if dens > 60000 else .5)]; out.append(leaves(T_[i]+g.normal(size=(len(i),3))*(.30 if not evergreen else .5), .085 if not evergreen else .12, m, name+" leaves"))
    return out, float(np.percentile(np.hypot(T_[:,0], T_[:,1]), 92))
FALL = [leafmat("fall gold", (.34,.17,.02), (.62,.40,.06)), leafmat("fall rust", (.22,.07,.015), (.46,.19,.03)), leafmat("green", (.022,.045,.010), (.075,.11,.028)), leafmat("brown", (.10,.06,.03), (.22,.14,.06))]
KIND = [tree2("bare a", None, 0, seed=3), tree2("bare b", None, 0, seed=8), tree2("thin gold", FALL[0], 34000, seed=5), tree2("gold", FALL[0], 110000, seed=12), tree2("rust", FALL[1], 90000, seed=21), tree2("magnolia", FALL[2], 200000, seed=30, evergreen=True)]
TR = json.load(open(CD+"/trees.json")); random.seed(3)
for x, y, h, r, sp in TR:
    if not (abs(x) < 170 and -330 < y < 190) or h < 4: continue
    lawnside = abs(x) < 29 and y < -22; mag = 24 < abs(x) < 60 and -20 < y < 40
    k = 5 if mag else random.choices((0,1,2,3,4), (4,4,2,1.5,.8) if h > 17 else (1,1,2,3.5,2.5))[0]
    objs, cr = KIND[k]; sx = max(.35, min(1.5, r/cr)); a = random.uniform(0, 6.28)
    for o in objs: q = bpy.data.objects.new("t", o.data); sc.collection.objects.link(q); q.location = (x, y, float(hgt(x, y))-.1); q.rotation_euler = (0,0,a); q.scale = (sx if h > 9 else sx*.9, sx if h > 9 else sx*.9, h/20)
for objs, _ in KIND:
    for o in objs: o.location = (0, 0, -300)
# fallen leaves gather under the trees and thin out into the open
fx, fy = [], []
for x, y, h, r, sp in TR:
    if abs(x) < 32 and CAMY-6 < y < -22 and h > 6: n = int(260*r); a, d = rng.uniform(0, 2*pi, n), np.abs(rng.normal(0, r*1.25, n)); fx.append(x+d*np.cos(a)); fy.append(y+d*np.sin(a))
fx, fy = np.concatenate(fx+[rng.uniform(-27,27,5000)]), np.concatenate(fy+[rng.uniform(CAMY,-26,5000)]); k = (abs(fx) < 28) & (fy < -25.8); fx, fy = fx[k], fy[k]; lf = np.c_[fx, fy, hgt(fx, fy)+rng.uniform(.02,.055,len(fx))]; w = rng.random(len(lf)); leaves(lf[w < .5], .05, FALL[3], "fallen"); leaves(lf[w >= .5], .05, FALL[0], "fallen")
turf(2600000, 28, CAMY-.5, -25.6)
