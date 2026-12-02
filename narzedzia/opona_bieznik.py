# Bieznik opon do konfiguratora (Blender 5.0), na tym samym korpusie opony co Billy Bonkers (korpus i bok z bazy,
# bok = tekstura z opona_tekstury.py). Tu powstaje tylko bieznik:
#   Kolo_przednie_opona_<wzor>, Kolo_tylne_opona_<wzor>  -> opony_<rower>_<wzor>.glb (wspolrzedne swiata jak baza_<rower>.glb)
# Wzory [ZDJECIE, uproszczone]:
#   dth         Maxxis DTH 26x2.15: gesta jodelka - na srodku strzalki "V", po bokach skosne klocki przesuniete o pol
#               podzialki, na barkach prostokaty na przemian dlugie/krotkie (schodkowa krawedz).
#   jackrabbit  CST Jack Rabbit 26x2.1: XC - na srodku pary szesciokatnych klockow (mijankowo), posrednie wieksze
#               szesciokaty przesuniete o pol podzialki, na barkach prostokatne klocki na przemian dluzsze/krotsze.
# Uruchomienie: blender -b <komplet.blend> -P opona_bieznik.py -- <katalog_wyj> <rower> <wzor>
import bpy, bmesh, sys, os, math
from mathutils import Vector as V, Matrix

a = sys.argv[sys.argv.index("--") + 1:]
OUT, R, WZOR = a[0], a[1], a[2]

# korpus opony - te same stale co build_kola.py (oba rowery identyczne) [POMIAR modelu]
TIRE_W, CROWN, RC = 50.0, 330.5, 303.0
HW = TIRE_W / 2
# 1 stopien profilu na srodku bieznika = (CROWN - RC) * pi / 180 = ok. 0,48 mm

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

def klocek(bm, rogi, th0, h, zwez=0.08):
    # rogi: n x (phi [deg], s [mm wzdluz obwodu od th0]) w kolejnosci obwodu; graniastoslup po normalnej, gora zwezona
    dol, gora = [], []
    for phi, s in rogi:
        _, _, r = surf(phi, th0)
        P, N, _ = surf(phi, th0 + s / r)
        dol.append(P - N * 1.0); gora.append((P, N))
    n = len(rogi); c = sum((p for p, _ in gora), V()) / n
    gv = [bm.verts.new(p + nn * h + (c - p) * zwez) for p, nn in gora]
    dv = [bm.verts.new(p) for p in dol]
    try:
        bm.faces.new(list(reversed(dv))); bm.faces.new(gv)
        for i in range(n):
            bm.faces.new((dv[i], dv[(i + 1) % n], gv[(i + 1) % n], gv[i]))
    except ValueError:
        pass

def szesciokat(dc, sc, hw, hl):
    # szesciokat o srodku (dc [deg od osi bieznika], sc [mm]); hw = pol szerokosci w poprzek [deg], hl = pol dlugosci [mm]
    return [(dc - hw, sc - hl * 0.5), (dc - hw, sc + hl * 0.5), (dc, sc + hl), (dc + hw, sc + hl * 0.5), (dc + hw, sc - hl * 0.5), (dc, sc - hl)]

def dth(bm):
    H, PITCH, GAP = 2.3, 300, 1.1       # [ZAL.] niski bieznik (Billy Bonkers 2,8); podzialka ~7 mm [ZDJECIE]
    P = 2 * math.pi * (CROWN + H) / PITCH; w = P - GAP
    k = 0.16                            # skos ramion jodelki: mm wzdluz obwodu na stopien profilu
    for i in range(PITCH):
        th0 = 2 * math.pi * i / PITCH
        for sg in (1, -1):
            d = lambda deg: 180 + sg * deg
            klocek(bm, [(d(0.6), 0), (d(20), 20 * k), (d(20), 20 * k + w), (d(0.6), w)], th0, H)
            o = P / 2
            klocek(bm, [(d(23), o + 23 * k), (d(43), o + 43 * k), (d(43), o + 43 * k + w), (d(23), o + 23 * k + w)], th0, H)
            dl = 66 if i % 2 == 0 else 59
            klocek(bm, [(d(46), 0), (d(dl), 0), (d(dl), w), (d(46), w)], th0, H)

def jackrabbit(bm):
    # klocki: srodek 2,4 / posrednie 2,7 / bark 2,8 mm [ZAL.] - w obrysie Billy Bonkers (2,8), przeswity w ramach bez zmian
    PITCH = 180                         # podzialka ~11,6 mm [ZDJECIE: ok. 1/5 szerokosci opony]
    P = 2 * math.pi * (CROWN + 2.4) / PITCH
    for i in range(PITCH):
        th0 = 2 * math.pi * i / PITCH
        for sg in (1, -1):
            s_sr = 0.0 if sg > 0 else P / 2                                              # mijanka lewa/prawa
            klocek(bm, szesciokat(180 + sg * 7.0, s_sr, 6.2, 3.7), th0, 2.4)               # srodek
            klocek(bm, szesciokat(180 + sg * 22, s_sr + P / 2, 7.6, 3.9), th0, 2.7)        # posrednie
            dl = 58 if (i + (sg < 0)) % 2 == 0 else 51                                    # bark: na przemian dluzszy
            klocek(bm, [(180 + sg * 34, s_sr - P * 0.3), (180 + sg * dl, s_sr - P * 0.3),
                        (180 + sg * dl, s_sr + P * 0.3), (180 + sg * 34, s_sr + P * 0.3)], th0, 2.8)

WZORY = {"dth": dth, "jackrabbit": jackrabbit}

mat = bpy.data.materials.get("Guma_opona")
nowe = []
for kolo in ("Kolo_przednie", "Kolo_tylne"):
    wz = bpy.data.objects[kolo + "_opona_klocki"]
    bm = bmesh.new(); WZORY[WZOR](bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    nazwa = "%s_opona_%s" % (kolo, WZOR)
    me = bpy.data.meshes.new(nazwa); bm.to_mesh(me); bm.free()
    me.transform(Matrix.Scale(0.001, 4))
    for p in me.polygons: p.use_smooth = False
    me.materials.append(mat)
    ob = bpy.data.objects.new(nazwa, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.matrix_world = wz.matrix_world.copy()
    nowe.append(ob)
    print(ob.name, len(me.vertices), "wierz.", len(me.polygons), "scian")

bpy.ops.object.select_all(action='DESELECT')
for o in nowe: o.select_set(True)
p = os.path.join(OUT, "opony_%s_%s.glb" % (R, WZOR))
bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_extras=False)
print("GLB", p)
