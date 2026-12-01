# Wariant siodla do konfiguratora: siodelko komfortowe (GrabCAD, modele_zewnetrzne/bike_seat_16) na sztycy-swiecy Ø22,2.
# Jarzemko z modelu (obejma z pionowym otworem Ø22,0 [POMIAR]) obraca sie na swojej srubie o kat rury podsiodlowej,
# siodelko zostaje poziomo; z otworu jarzemka wyciagnieta prosta rura sztycy wzdluz osi rury podsiodlowej.
# W ramie (Ø26,6 Trek / Ø30,0 Terrago) rura 22,2 siedzi w tulejce redukcyjnej z kolnierzem na rurze podsiodlowej.
# Gora siodla na tej samej wysokosci co w oryginale; dolny koniec rury tam, gdzie oryginalnej sztycy.
# Uruchomienie (Blender 5): blender -b <komplet.blend> -P siodlo_wygodne.py -- <katalog_wyj> <rower> <d_sztycy_mm>
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector as V, Matrix

a = sys.argv[sys.argv.index("--") + 1:]
OUT, R, D_POST = a[0], a[1], float(a[2])
SRC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "modele_zewnetrzne", "bike_seat_16", "siodlo_wygodne.glb"))

BORE_C = V((0.0, -40.9))          # [POMIAR] os otworu jarzemka w pliku (x, y), mm
BORE_Z = (-18.6, 24.4)            # [POMIAR] zakres otworu wzdluz osi
BOLT_YZ = V((-25.9, -1.6))        # [POMIAR] os sruby jarzemka (rownolegla do X pliku)
D_TUBE = 22.2                     # [KATALOG] sztyca-swieca 7/8" (otwor w modelu Ø22,0 -> rura 21,95 w modelu, bez przenikania)
SHIM_LEN, COLLAR_T, COLLAR_OVER = 45.0, 2.5, 2.0   # [ZALOZENIE] tulejka redukcyjna: dlugosc w ramie, kolnierz

def mm_pts(o): return [o.matrix_world @ v.co * 1000.0 for v in o.data.vertices]
def pca(P):
    A = np.array([p[:] for p in P]); c = A.mean(0); w, E = np.linalg.eigh(np.cov((A - c).T))
    return V(c.tolist()), V(E[:, -1].tolist())
# os rury sztycy w rowerze (jak w eksport_warianty.py)
c, ax = pca(mm_pts(bpy.data.objects["Sztyca_rura"]))
if ax.z < 0: ax = -ax
ax.y = 0; ax.normalize()
c.y = 0
z_top = max(p.z for p in mm_pts(bpy.data.objects["Siodlo"]))           # gora oryginalnego siodla
post_bot = min((p - c).dot(ax) for p in mm_pts(bpy.data.objects["Sztyca_rura"]))
tube_top = max((p - c).dot(ax) for p in mm_pts(bpy.data.objects["Rura_podsiodlowa"]))   # koniec rury podsiodlowej
bpy.data.objects["Sztyca_rura"].name = "Sztyca_rura_oryginal"                      # nazwa wolna dla nowej rury (podmiana koloru na stronie)

# import czesci (metry, uklad pliku) -> mm, uklad roweru: x = przod (y pliku), y = -x pliku, z = gora
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=SRC)
parts = []
Mf = Matrix(((0, 1, 0), (-1, 0, 0), (0, 0, 1))).to_4x4()
for o in [o for o in bpy.data.objects if o not in before]:
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True); continue
    me = o.data; me.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
    o.name = me.name = o.name.split(".")[0]
    me.transform(Mf @ Matrix.Scale(1000.0, 4)); parts.append(o)
for o in [o for o in bpy.data.objects if o not in before and o not in parts]:
    bpy.data.objects.remove(o, do_unlink=True)
f2b = lambda x, y, z: Mf @ V((x, y, z))
# obrot obejmy na srubie: os otworu (z pliku) -> os sztycy
beta = math.atan2(ax.x, ax.z)
pivot = f2b(0, BOLT_YZ.x, BOLT_YZ.y)
Rb = Matrix.Translation(pivot) @ Matrix.Rotation(beta, 4, 'Y') @ Matrix.Translation(-pivot)
obejma = bpy.data.objects["Siodlo_jarzmo_obejma"]; obejma.data.transform(Rb)
B0 = Rb @ f2b(BORE_C.x, BORE_C.y, 0.0)                                    # punkt na osi otworu (po obrocie)
# przesuniecie: gora siodla = z_top, os otworu na osi rury podsiodlowej
zt = max(v.co.z for v in bpy.data.objects["Siodlo_pokrycie"].data.vertices)
tz = z_top - zt
n = V((ax.z, 0, -ax.x))
tx = -((B0 + V((0, 0, tz)) - c).dot(n)) / n.x
T = Matrix.Translation(V((tx, 0, tz)))
for o in parts: o.data.transform(T)
B = T @ B0
s_bore_top = (B - c).dot(ax) + BORE_Z[1] - 1.0
s_bore_bot = (B - c).dot(ax) + BORE_Z[0]

def mat(name, col, metal, rough):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    return m
M_POST = mat("Sztyca_chrom", (0.93, 0.94, 0.95), 1.0, 0.05)               # kolor podmieniany na stronie (Sztyca_rura)
M_SHIM = mat("Tulejka_alu_szczotkowana", (0.80, 0.81, 0.83), 1.0, 0.33)
def tube(name, s0, s1, r_out, r_in, mat_, seg=64):
    x = V((0, 1, 0)); y = ax.cross(x)
    bm = bmesh.new()
    ring = lambda s, r: [bm.verts.new(c + ax * s + (x * math.cos(2 * math.pi * k / seg) + y * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)]
    o0, o1 = ring(s0, r_out), ring(s1, r_out)
    for k in range(seg): bm.faces.new((o0[k], o0[(k + 1) % seg], o1[(k + 1) % seg], o1[k]))
    if r_in:
        i0, i1 = ring(s0, r_in), ring(s1, r_in)
        for k in range(seg):
            k1 = (k + 1) % seg
            bm.faces.new((i0[k1], i0[k], i1[k], i1[k1]))
            bm.faces.new((o1[k], o1[k1], i1[k1], i1[k])); bm.faces.new((o0[k1], o0[k], i0[k], i0[k1]))
    else:
        bm.faces.new(list(reversed(o0))); bm.faces.new(o1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat_)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); parts.append(ob); return ob
r_model = 10.975                                                           # w otworze Ø22,0 modelu (bez przenikania)
tube("Sztyca_rura", post_bot, s_bore_top, r_model, None, M_POST)
tube("Sztyca_tulejka_redukcyjna", tube_top - SHIM_LEN, tube_top, (D_POST - 0.4) / 2, r_model + 0.05, M_SHIM)
tube("Sztyca_tulejka_kolnierz", tube_top, tube_top + COLLAR_T, D_POST / 2 + COLLAR_OVER, r_model + 0.05, M_SHIM)

S = Matrix.Scale(0.001, 4)
for o in parts: o.data.transform(S)
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
wid = s_bore_bot - tube_top - COLLAR_T
print("SIODLO_WYGODNE kat_obejmy=%.1f st. rura Ø%.1f dl=%.0f mm, widoczna=%.0f mm, w ramie=%.0f mm, tulejka %.1f->%.1f"
      % (math.degrees(beta), D_TUBE, s_bore_top - post_bot, wid, tube_top - post_bot, D_TUBE, D_POST))
if os.environ.get("PODGLAD"): print("PODGLAD")
else:
    p = os.path.join(OUT, "siodlo_%s_wygodne.glb" % R)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_extras=False)
    print("GLB", os.path.basename(p), len(parts))
