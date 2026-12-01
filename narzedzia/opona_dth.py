# Bieznik Maxxis DTH 26x2.15 do konfiguratora (Blender 5.0), na tym samym korpusie opony co Billy Bonkers.
# Bok opony to korpus z bazy + tekstura (opona_dth_tekstura.py); tu powstaje tylko bieznik:
#   Kolo_przednie_opona_dth, Kolo_tylne_opona_dth  -> opony_<rower>_dth.glb (wspolrzedne swiata jak baza_<rower>.glb)
# Wzor [ZDJECIE, uproszczony]: gesta jodelka - na srodku strzalki "V", po bokach skosne klocki przesuniete o pol podzialki,
# na barkach prostokatne klocki na przemian dlugie/krotkie (schodkowa krawedz jak na zdjeciu z przodu).
# Uruchomienie: blender -b <komplet.blend> -P opona_dth.py -- <katalog_wyj> <rower>
import bpy, bmesh, sys, os, math
from mathutils import Vector as V, Matrix

a = sys.argv[sys.argv.index("--") + 1:]
OUT, R = a[0], a[1]

# korpus opony - te same stale co build_kola.py (oba rowery identyczne) [POMIAR modelu]
TIRE_W, CROWN, RC = 50.0, 330.5, 303.0
HW = TIRE_W / 2
H = 2.3                 # wysokosc klockow [ZAL.] - DTH jest niski (Billy Bonkers 2,8); Ø z bieznikiem ok. 666
PITCH = 300             # podzialek na obwodzie [ZDJECIE: ~7 mm]
GAP = 1.1               # szerokosc rowka miedzy klockami wzdluz obwodu [ZAL.]

def tprof(phi):
    a_r = 17.0 if math.cos(math.radians(phi)) > 0 else CROWN - RC
    return HW * math.sin(math.radians(phi)), RC - a_r * math.cos(math.radians(phi))

def surf(phi, th):
    y, r = tprof(phi); y2, r2 = tprof(phi + 0.5)
    c, s = math.cos(th), math.sin(th)
    P = V((r * c, y, r * s)); Tc = V((-s, 0, c)); Bp = V(((r2 - r) * c, y2 - y, (r2 - r) * s)).normalized()
    N = Tc.cross(Bp).normalized()
    if N.dot(V((c, 0, s))) < 0: N = -N
    return P, N, r

def klocek(bm, rogi, th0):
    # rogi: 4 x (phi [deg], s [mm wzdluz obwodu od th0]); prostopadloscian po normalnej, gora lekko zwezona
    dol, gora = [], []
    for phi, s in rogi:
        _, _, r = surf(phi, th0)
        P, N, _ = surf(phi, th0 + s / r)
        dol.append(P - N * 1.0); gora.append((P, N))
    c = sum((p for p, _ in gora), V()) / 4
    gv = [bm.verts.new(p + n * H + (c - p) * 0.08) for p, n in gora]
    dv = [bm.verts.new(p) for p in dol]
    try:
        bm.faces.new(list(reversed(dv))); bm.faces.new(gv)
        for i in range(4):
            bm.faces.new((dv[i], dv[(i + 1) % 4], gv[(i + 1) % 4], gv[i]))
    except ValueError:
        pass

def bieznik():
    bm = bmesh.new()
    P = 2 * math.pi * (CROWN + H) / PITCH          # podzialka w mm na srodku
    w = P - GAP
    k = 0.16                                        # skos ramion jodelki: mm wzdluz obwodu na stopien profilu
    for i in range(PITCH):
        th0 = 2 * math.pi * i / PITCH
        for sg in (1, -1):
            d = lambda deg: 180 + sg * deg
            # srodek: ramie strzalki od osi (0,6 deg - waski rowek w wierzcholku) do 20 deg
            klocek(bm, [(d(0.6), 0), (d(20), 20 * k), (d(20), 20 * k + w), (d(0.6), w)], th0)
            # pas posredni: skosny klocek przesuniety o pol podzialki
            o = P / 2
            klocek(bm, [(d(23), o + 23 * k), (d(43), o + 43 * k), (d(43), o + 43 * k + w), (d(23), o + 23 * k + w)], th0)
            # bark: prostokat, co drugi dluzszy (schodkowa krawedz)
            dl = 66 if i % 2 == 0 else 59
            klocek(bm, [(d(46), 0), (d(dl), 0), (d(dl), w), (d(46), w)], th0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

mat = bpy.data.materials.get("Guma_opona")
nowe = []
for kolo in ("Kolo_przednie", "Kolo_tylne"):
    wzor = bpy.data.objects[kolo + "_opona_klocki"]
    bm = bieznik()
    me = bpy.data.meshes.new(kolo + "_opona_dth"); bm.to_mesh(me); bm.free()
    me.transform(Matrix.Scale(0.001, 4))
    for p in me.polygons: p.use_smooth = False
    me.materials.append(mat)
    ob = bpy.data.objects.new(kolo + "_opona_dth", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.matrix_world = wzor.matrix_world.copy()
    nowe.append(ob)
    print(ob.name, len(me.vertices), "wierz.", len(me.polygons), "scian")

bpy.ops.object.select_all(action='DESELECT')
for o in nowe: o.select_set(True)
p = os.path.join(OUT, "opony_%s_dth.glb" % R)
bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_extras=False)
print("GLB", p)
