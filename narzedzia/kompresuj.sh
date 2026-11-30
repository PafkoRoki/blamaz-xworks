#!/bin/bash
# Kompresja surowe/*.glb -> docs/modele/*.glb: uproszczenie siatek BEZ bokow opon (uprosc.mjs),
# potem meshopt + WebP 2048. Bez laczenia siatek i materialow: strona podmienia kolory po nazwach.
cd "$(dirname "$0")/.."
mkdir -p surowe/_tmp
for f in surowe/*.glb; do
  t="surowe/_tmp/$(basename "$f")"
  node narzedzia/uprosc.mjs "$f" "$t" 0.0004 > /dev/null
  npx gltf-transform optimize "$t" "docs/modele/$(basename "$f")" --compress meshopt --texture-compress webp \
    --texture-size 2048 --simplify false --palette false --join false --instance false 2>&1 | grep -E "info|error"
done
rm -rf surowe/_tmp
