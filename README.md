# xBike Builder

Konfigurator 3D rowerów restomod na stalowych ramach z lat 90. (Trek 830 1996, Giant Terrago ~1993).
Strona statyczna (three.js z CDN, bez budowania) w `docs/` — publikowana przez GitHub Pages (gałąź `main`, folder `/docs`).

Do wyboru: rama, kierownica (cross z poprzeczką / miejska / jaskółka), mostek (wpuszczany / ahead) i jego kolor,
kolor V-brake, chwyty, opony Billy Bonkers (brązowy / czarny bok). Konfiguracja zapisuje się w adresie (`#rower=trek&...`).

## Jak działa
- `docs/modele/baza_<rower>.glb` — cały rower bez kokpitu.
- `docs/modele/kokpit_<rower>_<kierownica>_<mostek>.glb` — 6 wariantów kokpitu na rower (geometria).
- Kolory (chwyty, hamulce, mostek, opony) podmienia `docs/app.js` po nazwach obiektów i materiałów.

## Odświeżenie modeli (po zmianach w Blenderze)
```
bash narzedzia/generuj_modele.sh   # surowe GLB (Blender 5 baza, Blender 3.5 kokpity) -> surowe/
bash narzedzia/kompresuj.sh        # meshopt + WebP -> docs/modele/ (~19 MB razem)
```
Źródła: `../buildy/trek-830-restomod/` i `../ramy/giant-terrago/` (skrypt kokpitu Treka w trybie `KOKPIT_GLB`).
Podgląd lokalny: `python -m http.server 8765 --directory docs`.

Projekt fanowski, niezwiązany z Trek Bicycle ani Giant; logotypy należą do ich właścicieli.
