# Eksport modeli do konfiguratora z gotowego kompletu roweru (Blender 5.0):
#   baza_<rower>.glb               rower BEZ kokpitu, siodla (sztyca+siodlo+odblask) i napedu (korby, zebatka, lancuch, przerzutka, pedaly)
#   siodlo_<rower>_oryginalne.glb  sztyca + siodlo + odblask z kompletu
#   siodlo_<rower>_nowe.glb        sztyca 31,6 + siodelko uzytkownika (czesci/), rura sztycy zwezona do srednicy ramy
#   naped_<rower>_oryginalny.glb   korby + zebatka 36T + lancuch + przerzutka + pedaly z kompletu
# Uruchomienie: blender -b <komplet.blend> -P eksport_warianty.py -- <katalog_wyj> <rower> <d_sztycy_mm> [tylko_naped=<nazwa>]
#   tryb tylko_naped: zapisuje wylacznie naped_<rower>_<nazwa>.glb (np. z kompletu przebudowanego z korba 32T)
import bpy, bmesh, sys, os, math
from mathutils import Vector as V, Matrix

a = sys.argv[sys.argv.index("--") + 1:]
OUT, R, D_POST = a[0], a[1], float(a[2])
TYLKO_NAPED = a[3].split("=", 1)[1] if len(a) > 3 and a[3].startswith("tylko_naped=") else None
CZESCI = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "czesci"))

kok = bpy.data.collections.get("Kokpit")
KOK = set(kok.all_objects) if kok else set()
BEZ = ("Podloze", "Cyklorama", "Cien_lapacz", "Dzwonek", "Kam_")
SIODLO = ("Sztyca", "Siodlo", "Odblask")
NAPED = ("Korba", "Zebatka", "Sruba_tarczy", "Lancuch", "Apex1", "Pedal")
meshes = [o for o in bpy.context.view_layer.objects if o.type == 'MESH' and o.visible_get() and o not in KOK and not o.name.startswith(BEZ)]

def export(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    p = os.path.join(OUT, name)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_extras=False)
    print("GLB", name, len(objs))

grp = lambda pre: [o for o in meshes if o.name.startswith(pre)]
if TYLKO_NAPED:
    export(grp(NAPED), "naped_%s_%s.glb" % (R, TYLKO_NAPED)); raise SystemExit(0)

export([o for o in meshes if not o.name.startswith(SIODLO + NAPED)], "baza_%s.glb" % R)
export(grp(SIODLO), "siodlo_%s_oryginalne.glb" % R)
export(grp(NAPED), "naped_%s_oryginalny.glb" % R)

# ------------------------------------------------------------------ nowe siodlo + sztyca (czesci uzytkownika)
# os rury sztycy w rowerze: glowny kierunek wierzcholkow Sztyca_rura (do gory), punkt = srodek
rura = bpy.data.objects["Sztyca_rura"]
P = [rura.matrix_world @ v.co for v in rura.data.vertices]
c = sum(P, V()) / len(P)
import numpy as np
A = np.array([[p.x - c.x, p.y - c.y, p.z - c.z] for p in P]); w, vec = np.linalg.eigh(A.T @ A)
ax = V(vec[:, -1].tolist()).normalized()
if ax.z < 0: ax = -ax
sad = bpy.data.objects["Siodlo"]
Z_TOP = max((sad.matrix_world @ v.co).z for v in sad.data.vertices)          # gora siodla - zostaje na tej samej wysokosci

# os sztycy w pliku SketchUp (mm): punkty srodkow przekrojow [POMIAR], tyl roweru = +X pliku, bok = Y pliku
F0, F1 = V((17.0, 62.4, 10.0)), V((112.9, 64.5, 300.0))     # os ma lekki dryf w bok (y 62,4 -> 64,5) - wazne przy zwezaniu
e1 = (F1 - F0).normalized(); e2 = (V((0, 1, 0)) - e1 * e1.y).normalized(); e3 = e1.cross(e2)
b1 = ax; b2 = V((0, -1, 0)); b3 = b1.cross(b2)
Rm = Matrix((b1, b2, b3)).transposed() @ Matrix((e1, e2, e3))               # plik -> rower (obrot)
HEAD_Z = 318.0                                                             # ponizej: rura sztycy (zwezana), powyzej glowica

def import_czesc(nazwa, mapa):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(CZESCI, nazwa, nazwa + ".glb"))
    out = []
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True); continue
        me = o.data; me.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
        me.transform(Matrix.Scale(1000.0, 4))                                # mm, uklad pliku
        mn = me.materials[0].name.split(".")[0] if me.materials and me.materials[0] else ""
        o.name = me.name = mapa.get(mn, nazwa + "_" + mn)
        out.append(o)
    return out

parts = import_czesc("sztyca", {"czarny_mat": "Sztyca_31_6", "srebrny_sruby": "Sztyca_31_6_sruby"}) + \
        import_czesc("siodelko", {"czarny_mat": "Siodlo_spod", "szary_pokrycie": "Siodlo_pokrycie", "srebrny_sruby": "Siodlo_szyny_stal"})
def mat(name, col, metal, rough):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    return m
MATS = {"Sztyca_31_6": mat("Sztyca_czarna_anod", (0.018, 0.018, 0.02), 0.5, 0.42),
        "Sztyca_31_6_sruby": mat("Sruby_szczotkowane", (0.66, 0.67, 0.69), 1.0, 0.33),
        "Siodlo_spod": mat("Siodlo_skorupa_czarna", (0.012, 0.012, 0.013), 0.0, 0.6),
        "Siodlo_pokrycie": mat("Siodlo_pokrycie_czarne", (0.022, 0.022, 0.024), 0.0, 0.45),
        "Siodlo_szyny_stal": mat("Siodlo_szyny_stal", (0.55, 0.56, 0.58), 1.0, 0.3)}
for o in parts:
    if o.name in MATS: o.data.materials.clear(); o.data.materials.append(MATS[o.name])
k = (D_POST - 1.2) / 31.6                                       # 0,6 mm luzu na promieniu (sztyca nie moze wyjsc przez scianke rury)
for o in parts:
    if o.name != "Sztyca_31_6": continue
    # rura w modelu ma pierscienie tylko na dole i przy glowicy - bez dodatkowego ciecia zwezenie robi dlugi stozek,
    # ktory u wylotu rury podsiodlowej jest grubszy od ramy. Ciecie tuz pod glowica: zwezony odcinek ma stala srednice.
    bm_ = bmesh.new(); bm_.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm_, geom=bm_.verts[:] + bm_.edges[:] + bm_.faces[:], plane_co=(0, 0, HEAD_Z - 4.0), plane_no=(0, 0, 1))
    bm_.to_mesh(o.data); bm_.free()
    for v in o.data.vertices:                                              # zwezenie rury do srednicy ramy
        if v.co.z < HEAD_Z:
            q = v.co - F0; along = e1 * q.dot(e1); v.co = F0 + along + (q - along) * k
T0 = Matrix.Translation(c * 1000) @ Rm.to_4x4() @ Matrix.Translation(-F0)          # mm
zt = max((T0 @ v.co).z for o in parts if o.name.startswith("Siodlo") for v in o.data.vertices)
T = Matrix.Scale(0.001, 4) @ Matrix.Translation(ax * ((Z_TOP * 1000 - zt) / ax.z)) @ T0
for o in parts:
    o.data.transform(T)
    bm_ = bmesh.new(); bm_.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=0.00001)
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces); bm_.to_mesh(o.data); bm_.free()
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
print("SIODLO_NOWE os", tuple(round(x, 3) for x in ax), "gora siodla z=%.1f mm" % (Z_TOP * 1000), "sztyca zwezona do", D_POST)
export(parts, "siodlo_%s_nowe.glb" % R)
