#!/bin/bash
# Generuje surowe GLB do konfiguratora (surowe/), potem kompresja: narzedzia/kompresuj.sh
#   baza_<rower>.glb, siodlo_<rower>_{oryginalne,nowe}.glb, naped_<rower>_oryginalny.glb
#       - eksport_warianty.py z gotowego kompletu (Blender 5)
#   opony_<rower>_<wzor>.glb - narzedzia/opona_bieznik.py (dth, jackrabbit; boki: tekstury z opona_tekstury.py)
#   siodlo_<rower>_wygodne.glb - narzedzia/siodlo_wygodne.py (Blender 5; model z modele_zewnetrzne/bike_seat_16)
#   kokpit_<rower>_<kierownica>_<mostek>.glb
#       - skrypt kokpitu Treka w trybie KOKPIT_GLB (Blender 3.5); 6 kombinacji 25,4 + para 31,8 (riser318 + ahead318)
#   naped_<rower>_nowy.glb (korba uzytkownika 32T)
#       - przebudowa od etapu 4 z KORBA=nowa (lancuch i przerzutka liczone od nowa), eksport, PRZYWROCENIE kopii plikow
# Uruchom z folderu strony: bash narzedzia/generuj_modele.sh [bez_korby]
cd "$(dirname "$0")/.."
ROOT="$(cd .. && pwd)"; HERE="$(pwd)"
B5="/d/SteamLibrary/steamapps/common/Blender/blender.exe"
B35="/c/Program Files/Blender Foundation/Blender 3.5/blender.exe"
KOK="$ROOT/buildy/trek-830-restomod/build_kokpit.py"
OUT="$HERE/surowe"; mkdir -p "$OUT"; LOG="$OUT/generuj.log"; echo "START $(date +%T)" > "$LOG"
declare -A DIR=( [trek]="$ROOT/buildy/trek-830-restomod" [terrago]="$ROOT/ramy/giant-terrago" )
declare -A PRE=( [trek]="trek_830_21in" [terrago]="giant_terrago_20in" )
declare -A POST=( [trek]="26.6" [terrago]="30.0" )
for R in trek terrago; do
  D="${DIR[$R]}"; P="${PRE[$R]}"
  "$B5" -b "$D/${P}_komplet.blend" -P narzedzia/eksport_warianty.py -- "$OUT" $R ${POST[$R]} 2>&1 | grep -E "^GLB|^SIODLO|Error|Traceback" >> "$LOG"
  "$B5" -b "$D/${P}_komplet.blend" -P narzedzia/siodlo_wygodne.py -- "$OUT" $R ${POST[$R]} 2>&1 | grep -E "^GLB|^SIODLO|Error|Traceback" >> "$LOG"
  for WZ in dth jackrabbit; do   # bieznik Maxxis DTH, CST Jack Rabbit
    "$B5" -b "$D/${P}_komplet.blend" -P narzedzia/opona_bieznik.py -- "$OUT" $R $WZ 2>&1 | grep -E "^GLB|Error|Traceback" >> "$LOG"
  done
  KOMBI="cross:wpuszczany cross:ahead miejska:wpuszczany miejska:ahead jaskolka:wpuszczany jaskolka:ahead riser318:ahead318 cross:fomotor miejska:fomotor jaskolka:fomotor bmx:fomotor bmx:wpuszczany bmx:ahead xlc:ahead318 cross:wpuszczany100 miejska:wpuszczany100 jaskolka:wpuszczany100 bmx:wpuszczany100 zoom:wpuszczany zoom:wpuszczany100 zoom:ahead zoom:fomotor mwave:wpuszczany mwave:wpuszczany100 mwave:ahead mwave:fomotor mooncruiser:wpuszczany mooncruiser:wpuszczany100 mooncruiser:ahead mooncruiser:fomotor"
  for kb in $KOMBI; do
    KIER=${kb%%:*}; MOST=${kb##*:}
    KOKPIT_DIR="$D" KOKPIT_GLB="$OUT/kokpit_${R}_${KIER}_${MOST}.glb" KIEROWNICA=$KIER MOSTEK=$MOST \
      "$B35" -b "$D/${P}_rower_naped.blend" -P "$KOK" 2>&1 | grep -E "^KOKPIT_GLB|Error|Traceback" >> "$LOG"
  done
  [ "$1" = "bez_korby" ] && continue
  # korba 32T: kopia -> przebudowa z KORBA=nowa -> eksport napedu -> przywrocenie kopii
  K="$D/_kopia_generuj"; mkdir -p "$K"
  cp "$D/${P}_rower_naped.blend" "$D/${P}_komplet.blend" "$D/${P}_komplet.glb" "$D"/*_report.json "$K/"
  [ -f "$D/odblask_blue_lug_mini.blend" ] && cp "$D/odblask_blue_lug_mini.blend" "$K/"
  [ -f "$D/kokpit_terrago.glb" ] && cp "$D/kokpit_terrago.glb" "$K/"
  if [ $R = trek ]; then
    (cd "$D" && powershell -NoProfile -ExecutionPolicy Bypass -Command '$env:KORBA="nowa"; & ./przebuduj.ps1 -Od 4 -Opony brazowe') >> "$LOG" 2>&1
  else
    (cd "$D" && powershell -NoProfile -ExecutionPolicy Bypass -Command '$env:KORBA="nowa"; & ../../narzedzia/przebuduj_terrago.ps1 -Od 4') >> "$LOG" 2>&1
  fi
  "$B5" -b "$D/${P}_komplet.blend" -P narzedzia/eksport_warianty.py -- "$OUT" $R ${POST[$R]} tylko_naped=nowy 2>&1 | grep -E "^GLB|Error" >> "$LOG"
  cp "$K"/* "$D/" && rm -r "$K" && echo "PRZYWROCONO $R" >> "$LOG"
done
echo "KONIEC $(date +%T)" >> "$LOG"
