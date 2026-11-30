#!/bin/bash
# Kompresja surowe/*.glb -> docs/modele/*.glb (meshopt + WebP 2048, lekkie uproszczenie siatek).
# Bez laczenia siatek i materialow: strona podmienia kolory po nazwach materialow i obiektow.
cd "$(dirname "$0")/.."
for f in surowe/*.glb; do
  npx gltf-transform optimize "$f" "docs/modele/$(basename "$f")" --compress meshopt --texture-compress webp \
    --texture-size 2048 --simplify true --simplify-error 0.0004 --palette false --join false --instance false 2>&1 | grep -E "info|error"
done
# tekstury boku opon do podmiany na stronie
