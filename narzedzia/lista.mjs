import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f); const r = doc.getRoot();
  console.log('==', f);
  for (const m of r.listMaterials()) {
    const t = m.getBaseColorTexture();
    console.log(' MAT', m.getName(), m.getBaseColorFactor().map(v=>v.toFixed(2)).join(','), 'met', m.getMetallicFactor().toFixed(2), 'rough', m.getRoughnessFactor().toFixed(2), t ? 'TEX '+t.getName()+' '+t.getSize() : '');
  }
}
