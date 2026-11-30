# Eksport "bazy" roweru dla konfiguratora: caly komplet BEZ kokpitu (kolekcja Kokpit: mostek, kierownica, chwyty,
# klamki, V-brake, fajki), bez dzwonka (siedzi na kierownicy), bez podloza i obiektow pomocniczych.
# Uruchomienie (Blender 5.0): blender -b <komplet.blend> -P eksport_baza.py -- <wyjscie.glb>
import bpy, sys
out = sys.argv[sys.argv.index("--") + 1]
kok = bpy.data.collections.get("Kokpit")
skip = set(kok.all_objects) if kok else set()
BEZ = ("Podloze", "Cyklorama", "Cien_lapacz", "Dzwonek", "Kam_")
bpy.ops.object.select_all(action='DESELECT')
n = 0
for o in bpy.context.view_layer.objects:
    if o.type == 'MESH' and o.visible_get() and o not in skip and not o.name.startswith(BEZ):
        o.select_set(True); n += 1
# oba warianty boku opony zostaja w pliku? GLB eksportuje tylko uzyte materialy - wariant podmienia strona (tekstura png)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_extras=False)
print("BAZA", n, "obiektow, pominieto kokpit:", len(skip), out)
