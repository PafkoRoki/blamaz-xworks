#!/bin/bash
# Generuje surowe GLB do konfiguratora (surowe/), potem kompresja: narzedzia/kompresuj.sh
#   baza_<rower>.glb                     - rower bez kokpitu (Blender 5, z gotowego kompletu)
#   kokpit_<rower>_<kierownica>_<mostek>.glb - warianty kokpitu (Blender 3.5, skrypt kokpitu Treka w trybie KOKPIT_GLB)
# Uruchom z folderu strony: bash narzedzia/generuj_modele.sh
cd "$(dirname "$0")/.."
ROOT="$(cd .. && pwd)"
B5="/d/SteamLibrary/steamapps/common/Blender/blender.exe"
B35="/c/Program Files/Blender Foundation/Blender 3.5/blender.exe"
KOK="$ROOT/buildy/trek-830-restomod/build_kokpit.py"
OUT="$(pwd)/surowe"; mkdir -p "$OUT"; LOG="$OUT/generuj.log"; echo "START $(date +%T)" > "$LOG"
declare -A DIR=( [trek]="$ROOT/buildy/trek-830-restomod" [terrago]="$ROOT/ramy/giant-terrago" )
declare -A KOMPLET=( [trek]="trek_830_21in_komplet.blend" [terrago]="giant_terrago_20in_komplet.blend" )
declare -A NAPED=( [trek]="trek_830_21in_rower_naped.blend" [terrago]="giant_terrago_20in_rower_naped.blend" )
for R in trek terrago; do
  "$B5" -b "${DIR[$R]}/${KOMPLET[$R]}" -P narzedzia/eksport_baza.py -- "$OUT/baza_$R.glb" 2>&1 | grep -E "^BAZA|Error|Traceback" >> "$LOG"
  for KIER in cross miejska jaskolka; do
    for MOST in wpuszczany ahead; do
      KOKPIT_DIR="${DIR[$R]}" KOKPIT_GLB="$OUT/kokpit_${R}_${KIER}_${MOST}.glb" KIEROWNICA=$KIER MOSTEK=$MOST \
        "$B35" -b "${DIR[$R]}/${NAPED[$R]}" -P "$KOK" 2>&1 | grep -E "^KOKPIT_GLB|Error|Traceback" >> "$LOG"
    done
  done
done
echo "KONIEC $(date +%T)" >> "$LOG"
