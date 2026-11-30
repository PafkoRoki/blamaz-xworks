#!/bin/bash
# Warianty napedu z korba uzytkownika: zebatki 32/34/36/38T dla Treka i Terrago.
# Dla kazdej: przebudowa od etapu 4 (KORBA=nowa ZEBATKA_T=N; lancuch i przerzutka liczone od nowa), eksport
# naped_<rower>_nowy<N>.glb, na koniec PRZYWROCENIE kopii plikow kompletu (domyslny model bez zmian).
# bash narzedzia/zebatki.sh [trek|terrago] [lista zebow]   (np. bash narzedzia/zebatki.sh trek "34 36")
cd "$(dirname "$0")/.."; S="$(pwd)"; ROOT="$(cd .. && pwd)"
B5="/d/SteamLibrary/steamapps/common/Blender/blender.exe"
LOG="$S/surowe/zebatki.log"; echo "START $(date +%T)" >> "$LOG"
ROWERY="${1:-trek terrago}"; ZEBY="${2:-32 34 36 38}"
for R in $ROWERY; do
  if [ $R = trek ]; then D="$ROOT/buildy/trek-830-restomod"; P=trek_830_21in; POST=26.6
       CMD='& ./przebuduj.ps1 -Od 4 -Opony brazowe'
  else D="$ROOT/ramy/giant-terrago"; P=giant_terrago_20in; POST=30.0
       CMD='& ../../narzedzia/przebuduj_terrago.ps1 -Od 4'; fi
  K="$D/_kopia_generuj"
  if [ ! -d "$K" ]; then mkdir -p "$K"; cp "$D/${P}_rower_naped.blend" "$D/${P}_komplet.blend" "$D/${P}_komplet.glb" "$D"/*_report.json "$K/"
    for f in odblask_blue_lug_mini.blend kokpit_terrago.glb kokpit_trek.glb; do [ -f "$D/$f" ] && cp "$D/$f" "$K/"; done; fi
  for T in $ZEBY; do
    (cd "$D" && powershell -NoProfile -ExecutionPolicy Bypass -Command "\$env:KORBA='nowa'; \$env:ZEBATKA_T='$T'; $CMD") > /dev/null 2>&1
    iconv -f UTF-16 -t UTF-8 "$D/log_build_przerzutka_apex.txt" 2>/dev/null | grep -E "LANCUCH|KOLIZJE" | sed "s/^/$R $T: /" >> "$LOG"
    iconv -f UTF-16 -t UTF-8 "$D/log_build_naped.txt" "$D/log_naped.txt" 2>/dev/null | grep -E "KORBA_NOWA zebatka|Traceback|Error" | sed "s/^/$R $T: /" >> "$LOG"
    "$B5" -b "$D/${P}_komplet.blend" -P narzedzia/eksport_warianty.py -- "$S/surowe" $R $POST tylko_naped=nowy$T 2>&1 | grep -E "^GLB|Error" >> "$LOG"
  done
  cp "$K"/* "$D/" && rm -r "$K" && echo "PRZYWROCONO $R $(date +%T)" >> "$LOG"
done
echo "KONIEC $(date +%T)" >> "$LOG"
