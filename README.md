# xBike Builder

Konfigurator 3D rowerów restomod na stalowych ramach z lat 90. (Trek 830 1996, Giant Terrago ~1993).
Strona statyczna (three.js z CDN, bez budowania) w `docs/` — publikowana przez GitHub Pages (gałąź `main`, folder `/docs`).

Do wyboru: rama, kierownica (cross z poprzeczką / miejska / jaskółka / riser 31,8), mostek (wpuszczany / ahead / ahead 31,8)
i jego kolor, kolor V-brake, chwyty, opony Billy Bonkers (brązowy / czarny bok), siodło ze sztycą (klasyczne / sportowe),
korba (Deore LX 36T / 4-śrubowa BCD 104 z zębatką 32–38T i przeliczonym łańcuchem), kolor korby (4 wykończenia). Kierownica i mostek 31,8 występują tylko w parze.
Konfiguracja zapisuje się w adresie (`#rower=trek&...`). Części 31,8, sztyca, siodełko i korba: `../czesci/`.

## Jak działa
- `docs/modele/baza_<rower>.glb` — rower bez kokpitu, siodła i napędu.
- `docs/modele/kokpit_<rower>_<kierownica>_<mostek>.glb` — 7 wariantów kokpitu na rower.
- `docs/modele/siodlo_<rower>_{oryginalne,nowe}.glb`, `naped_<rower>_{oryginalny,nowy32..nowy38}.glb` (zębatki: `bash narzedzia/zebatki.sh`, ~3,5 min/wariant).
- Po zmianie modeli podbij `WERSJA_MODELI` w `docs/app.js` (omija pamięć podręczną przeglądarki).
- Kolory (chwyty, hamulce, mostek, opony) podmienia `docs/app.js` po nazwach obiektów i materiałów.

## Odświeżenie modeli (po zmianach w Blenderze)
```
bash narzedzia/generuj_modele.sh   # surowe GLB -> surowe/ (~25 min; z przebudową napędu 32T i przywróceniem kopii)
bash narzedzia/kompresuj.sh        # uproszczenie (bez boków opon) + meshopt + WebP -> docs/modele/
```
Źródła: `../buildy/trek-830-restomod/` i `../ramy/giant-terrago/` (skrypt kokpitu Treka w trybie `KOKPIT_GLB`).
Podgląd lokalny: `python -m http.server 8765 --directory docs`.

Projekt fanowski, niezwiązany z Trek Bicycle ani Giant; logotypy należą do ich właścicieli.
