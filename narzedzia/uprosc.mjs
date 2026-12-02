// Upraszcza siatki GLB (meshoptimizer) z POMINIECIEM bokow opon (material Guma_bok*: tekstura z napisami
// wymaga gestej, okraglej siatki - uproszczona robila kanty i wyginala napisy).
// node narzedzia/uprosc.mjs <wej.glb> <wyj.glb> [blad=0.0004]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplifyPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer';
const [, , inp, out, err = '0.0004'] = process.argv;
await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(inp);
await doc.transform(weld());
let n = 0, pom = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  // korby, zebatki, sztyce, rury ramy: bez upraszczania (zmarszczki, splaszczone rury)
  if (/^(Korba|Zebatka|Sruba_tarczy|Sztyca|Rura_|Kolo_.*_opona_(dth|jackrabbit))/.test(mesh.getName())) { pom++; continue; }   // + sztyce i rury ramy (uproszczenie splaszczalo rure, sztyca wychodzila na wierzch)
  if (/^Guma_bok/.test(prim.getMaterial()?.getName() ?? '')) { pom++; continue; }
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0, error: Number(err) }); n++;
}
await io.write(out, doc);
console.log(`uproszczono ${n}, pominieto (boki opon) ${pom}`);
