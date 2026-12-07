// xBike Builder - konfigurator 3D (three.js, bez kroku budowania).
// Modele: modele/baza_<rower>.glb (rama, kola, kaseta...) + kokpit_<rower>_<kierownica>_<mostek>.glb
//         + siodlo_<rower>_<wariant>.glb (sztyca + siodlo) + naped_<rower>_<korba>.glb (korby, zebatka, lancuch, przerzutka, pedaly).
// Kolory (chwyty, hamulce, mostek, opony) podmieniane na stronie po nazwach obiektow/materialow.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

// ------------------------------------------------------------------ katalog opcji
const ROWERY = {
  trek: { nazwa: 'Trek 830', opis: '1996, rama 21", 1×9', nr: '001 · 1996', tytul: 'TREK 830', pod: 'MT. TRACK XC',
    spec: 'główka Ø36 · stery 1 1/8″ gwint · sztyca Ø26,6 · BSA 68 · HA 69,0° SA 71,9° · baza 1081',
    kokpitBaza: 'cross_wpuszczany',
    domyslne: { kola: 'brak', kierownica: 'cross', mostek: 'brak', kierownicaKolor: 'srebrna', mostekKolor: 'srebrny', hamulce: 'brak', klamki: 'oryginalne', chwyty: 'pomarancz', opony: 'brak', siodlo: 'brak', sztycaKolor: 'chrom', korba: 'brak', zebatka: '32', korbaKolor: 'szczotkowany' } },
  terrago: { nazwa: 'Giant Terrago', opis: '~1993, rama 20", 1×9', nr: '002 · ~1993', tytul: 'GIANT TERRAGO', pod: 'CR-MO 4130 · RESTOMOD',
    spec: 'główka Ø33 · stery 1″ gwint · sztyca Ø30,0 · BSA 68 · HA 70,5° SA 73,5° · baza 1052',
    kokpitBaza: 'jaskolka_ahead',
    domyslne: { kola: 'brak', kierownica: 'jaskolka', mostek: 'brak', kierownicaKolor: 'anoda', mostekKolor: 'czarny', hamulce: 'brak', klamki: 'oryginalne', chwyty: 'fiolet', opony: 'brak', siodlo: 'brak', sztycaKolor: 'chrom', korba: 'brak', zebatka: '32', korbaKolor: 'szczotkowany' } },
};
const GRUPY = [
  { id: 'rower', tytul: 'Rama', opcje: Object.entries(ROWERY).map(([id, r]) => ({ id, nazwa: r.nazwa, opis: r.opis, ikona: id === 'trek' ? 'TR' : 'GI', spec: r.spec })) },
  { id: 'kola', tytul: 'Koła', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'goła rama', ikona: '—' },
    { id: 'srebrne', nazwa: 'Srebrne', opis: 'obręcze satynowane alu, bieżnia hamulca szczotkowana, piasty polerowane', kolor: '#c9cbcf',
      spec: 'obręcz 26″ (559) × 25 · 36 szprych Ø2,0, 3-krzyż · szprychy 264,9 / 262,7–264,1' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'obręcze i piasty czarna anoda, bieżnia hamulca srebrna szczotkowana', kolor: '#151517',
      spec: 'obręcz 26″ (559) × 25 · 36 szprych Ø2,0, 3-krzyż · szprychy 264,9 / 262,7–264,1' } ] },
  { id: 'opony', tytul: 'Opony', tylkoGdy: s => s.kola !== 'brak', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'same obręcze', ikona: '—' },
    { id: 'brazowe', nazwa: 'Billy Bonkers skinwall', opis: 'Schwalbe 26×2.1, brązowy bok', kolor: '#8a5a3a', spec: '26×2.1 (54-559) · Ø koła 667' },
    { id: 'czarne', nazwa: 'Billy Bonkers blackwall', opis: 'Schwalbe 26×2.1, czarny bok, srebrne napisy', kolor: '#151515', spec: '26×2.1 (54-559) · Ø koła 667' },
    { id: 'dth_tan', nazwa: 'Maxxis DTH tanwall', opis: 'niski bieżnik w jodełkę, karmelowy bok, EXO', kolor: '#ba7c4e', spec: '26×2.15 (54-559) · Ø koła ok. 666 · bieżnik 2,3 (zał.)' },
    { id: 'dth_czarne', nazwa: 'Maxxis DTH black', opis: 'niski bieżnik w jodełkę, czarny bok, szare napisy', kolor: '#161617', spec: '26×2.15 (54-559) · Ø koła ok. 666 · bieżnik 2,3 (zał.)' },
    { id: 'jackrabbit', nazwa: 'CST Jack Rabbit', opis: 'XC, sześciokątne klocki, czarny bok, biały napis', kolor: '#111112', spec: '26×2.1 (54-559) · Ø koła ok. 666 · klocki 2,4–2,8 (zał.)' } ] },
  { id: 'korba', tytul: 'Korba', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'bez napędu (korby, łańcuch, przerzutka, pedały)', ikona: '—' },
    { id: 'oryginalny', nazwa: 'Deore LX 5-ramienna', opis: 'zębatka 36T narrow-wide', ikona: 'LX',
      spec: 'korby 175 · BCD 94/56 · kwadrat, oś 132,5 (BSA 68) · Q-factor 180 · łańcuch 108 og.' },
    { id: 'nowy', nazwa: '4-śrubowa na kwadrat', opis: 'Twój model, zębatka do wyboru niżej', ikona: '104',
      spec: 'korby 175 · BCD 104/64 · kwadrat (BSA 68) · Q-factor ok. 177' } ] },
  { id: 'zebatka', tytul: 'Zębatka (korba 4-śrubowa)', tylkoGdy: s => s.korba === 'nowy', opcje: [
    { id: '32', nazwa: '32T', opis: 'narrow-wide, 4 śruby', ikona: '32', spec: { trek: 'Ø zewn. 137 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 106 og. · 4,0 do widełki', terrago: 'Ø zewn. 137 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 104 og. · 4,0 do widełki' } },
    { id: '34', nazwa: '34T', opis: 'narrow-wide, 4 śruby', ikona: '34', spec: { trek: 'Ø zewn. 145 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 106 og. · 3,4 do widełki', terrago: 'Ø zewn. 145 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 106 og. · 3,4 do widełki' } },
    { id: '36', nazwa: '36T', opis: 'narrow-wide, 4 śruby', ikona: '36', spec: { trek: 'Ø zewn. 154 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 108 og. · 2,7 do widełki', terrago: 'Ø zewn. 154 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 106 og. · 2,6 do widełki' } },
    { id: '38', nazwa: '38T', opis: 'narrow-wide, 4 śruby · najciaśniej przy widełce', ikona: '38', spec: { trek: 'Ø zewn. 162 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 108 og. · 1,8 do widełki', terrago: 'Ø zewn. 162 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 47,9 · łańcuch 108 og. · 1,8 do widełki' } } ] },
  { id: 'korbaKolor', tytul: 'Kolor korby', tylkoGdy: s => s.korba !== 'brak', opcje: [
    { id: 'czarna', nazwa: 'Czarna anoda', opis: 'satynowa', kolor: '#151517' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3' },
    { id: 'szczotkowany', nazwa: 'Srebrny szczotkowany', opis: 'satyna, jak Deore LX', kolor: '#c4c7cc' },
    { id: 'xtr', nazwa: 'Szary „XTR”', opis: 'jak Shimano M950', kolor: '#7c7f86' } ] },
  { id: 'hamulce', tytul: 'Hamulce V-brake', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'bez hamulców', ikona: '—' },
    { id: 'xtr', nazwa: 'Szare „XTR”', opis: 'satynowe alu jak Shimano M950', kolor: '#7c7f86', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'anodowane', kolor: '#18181a', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' } ] },
  { id: 'klamki', tytul: 'Klamki hamulcowe', tylkoGdy: s => s.hamulce !== 'brak' && s.mostek !== 'brak', opcje: [
    { id: 'oryginalne', nazwa: 'Czarne ze srebrną dźwignią', opis: 'korpus anodowany, dźwignia polerowane alu', ikona: 'K',
      spec: 'obejma Ø22,2 · dźwignia 2-palcowa' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'korpus i dźwignia, lustrzany połysk', kolor: '#eef0f3',
      spec: 'obejma Ø22,2 · dźwignia 2-palcowa' } ] },
  { id: 'siodlo', tytul: 'Siodło i sztyca', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'bez sztycy', ikona: '—' },
    { id: 'oryginalne', nazwa: 'Klasyczne', opis: 'sztyca alu z jarzmem, odblask Blue Lug pod siodłem', ikona: 'S',
      spec: { trek: 'siodło dł. 275 · szyny Ø7, rozstaw 43 · sztyca Ø26,6, wsunięta 130', terrago: 'siodło dł. 275 · szyny Ø7, rozstaw 43 · sztyca Ø30,0, wsunięta 103' } },
    { id: 'nowe', nazwa: 'Sportowe z wycięciem', opis: 'Twój model, sztyca z setbackiem, bez odblasku', ikona: 'S2',
      spec: { trek: 'siodło 278 × 130 · sztyca 31,6 → Ø26,6 (rama), dł. 354', terrago: 'siodło 278 × 130 · sztyca 31,6 → Ø30,0 (rama), dł. 354' } },
    { id: 'wygodne', nazwa: 'Komfortowe na sprężynach', opis: 'elastomery, klasyczne jarzemko na świecę', ikona: 'K',
      spec: { trek: 'siodło 241 × 160 · świeca Ø22,2, dł. 251 · tulejka 22,2 → Ø26,6 (rama) · jarzemko obrócone o 18°',
              terrago: 'siodło 241 × 160 · świeca Ø22,2, dł. 252 · tulejka 22,2 → Ø30,0 (rama) · jarzemko obrócone o 16,5°' } } ] },
  { id: 'sztycaKolor', tytul: 'Kolor sztycy', tylkoGdy: s => s.siodlo !== 'brak', opcje: [
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3' },
    { id: 'szczotkowany', nazwa: 'Srebrny szczotkowany', opis: 'satyna', kolor: '#c4c7cc' },
    { id: 'czarna', nazwa: 'Czarna anoda', opis: 'satynowa', kolor: '#151517' } ] },
  { id: 'mostek', tytul: 'Mostek', opcje: [
    { id: 'brak', nazwa: 'Brak', opis: 'bez kokpitu (mostek, kierownica, chwyty)', ikona: '—' },
    { id: 'wpuszczany', nazwa: 'Wpuszczany (quill)', opis: 'Dry Silver (tylko ten kolor), w stylu ABT, spawany TIG', kolor: '#aca696',
      spec: 'wysięg 150 · +6° · trzon Ø25,4 × 180 · zacisk kier. Ø25,4 × 36 · rura wysięgu Ø32' },
    { id: 'wpuszczany100', nazwa: 'Wheeler Z-Trax 1 1/8", 100 mm', opis: 'przydymiony, satyna w połysku jak XLC (tylko ten kolor), kształt jak ABT', kolor: '#4d4f54',
      spec: 'wysięg 100 · +6° · trzon Ø25,4 × 180 · zacisk kier. Ø25,4 × 36 · rura wysięgu Ø32' },
    { id: 'ahead', nazwa: 'Ahead 25,4 x 100 mm', opis: 'adapter z gwintowanego widelca, nakładka na 4 śruby', ikona: 'A',
      spec: 'wysięg 100 · +7° · zacisk sterów Ø28,6 × 36 · zacisk kier. Ø25,4 × 40 · adapter: trzon Ø22,2 · podkładki 10+5+5' },
    { id: 'ahead318', nazwa: 'Ahead 31,8 x 90 mm', opis: 'Twój model z top capem', ikona: '31',
      spec: 'wysięg 87 · −5° · zacisk sterów Ø28,6 × 40 · zacisk kier. Ø31,8 × 45 · top cap Ø32,6 · podkładki 10+5+5' },
    { id: 'fomotor', nazwa: 'Ahead 25,4 x 60 mm', opis: 'ahead 7°, model GrabCAD, nakładka na 4 śruby', ikona: 'F',
      spec: 'wysięg 60 · ok. +6° · zacisk sterów Ø28,6 × 40 · zacisk kier. Ø25,4 × 42 · adapter: trzon Ø22,2 · podkładki 10+5+5' } ] },
  { id: 'kierownica', tytul: 'Kierownica', tylkoGdy: s => s.mostek !== 'brak', opcje: [
    { id: 'cross', nazwa: 'Cross z poprzeczką', opis: 'stal chromowana, wymiary założone (zdjęcie bez skali)', ikona: 'X',
      spec: 'szer. 640 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 95 · tył 5° / góra 3° · poprzeczka Ø19' },
    { id: 'miejska', nazwa: 'Miejska gięta', opis: 'srebrna, kształt ze zdjęcia użytkownika', ikona: 'U',
      spec: 'szer. 610 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 18 · końce cofnięte 265' },
    { id: 'jaskolka', nazwa: 'Jaskółka', opis: 'MTB riser z lat 90.', ikona: 'V',
      spec: 'szer. 640 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 65 · tył 8° / góra 3°' },
    { id: 'riser318', nazwa: 'Riser 31,8', opis: 'czarna, Twój model', ikona: '31',
      spec: 'szer. 683 · zacisk Ø31,8 · chwyt Ø22,5 · wznios 40 · końce cofnięte 35 (≈6°)' },
    { id: 'xlc', nazwa: 'XLC turystyczna 31,8', opis: 'przydymiony, satyna w połysku (tylko ten kolor), kształt M', kolor: '#4d4f54',
      spec: 'szer. 630 · zacisk Ø31,8 · chwyt Ø22,2 · garb ok. 38, końce cofnięte ok. 100, wznios ok. 22' },
    { id: 'zoom', nazwa: 'ZOOM 600 x 25,4mm ALU', opis: 'prosta (flat), srebrne polerowane alu (tylko ten kolor)', kolor: '#d9dbdf',
      spec: 'szer. 600 · zacisk Ø25,4 · chwyt Ø22,2 · bez wzniosu · tył ok. 6° (zał.)' },
    { id: 'mwave', nazwa: 'M-WAVE 620 x 25,4mm ALU biała', opis: 'riser, biały lakier połysk (tylko ten kolor)', kolor: '#f2f1ec',
      spec: 'szer. 620 · zacisk Ø25,4 · chwyt Ø22,2 · wznios ok. 40 · tył 9° / góra 5° (zał.)' },
    { id: 'mooncruiser', nazwa: 'Ergotec Moon Cruiser 610 x 25,4mm STAL', opis: 'kształt M, chrom (tylko ten kolor)', kolor: '#eef0f3',
      spec: 'szer. 610 · zacisk Ø25,4 · chwyt Ø22,2 · garb ok. 69, końce +35, cofnięte ok. 100 (zał.)' },
    { id: 'bmx', nazwa: 'BMX / cruiser', opis: 'chrom, model GrabCAD (trzon odcięty)', ikona: 'B',
      spec: 'szer. 546 · rura Ø22,2 (w zacisku 25,4 tulejka redukcyjna) · wznios 51 · końce cofnięte 25' } ] },
  { id: 'kierownicaKolor', tytul: 'Kolor kierownicy', tylkoGdy: s => s.mostek !== 'brak' && !STALY_KOLOR_KIEROWNICY.has(s.kierownica), opcje: [
    { id: 'anoda', nazwa: 'Czarna anoda', opis: 'satyna', kolor: '#18181a' },
    { id: 'mat', nazwa: 'Czarny mat', opis: 'głęboki mat', kolor: '#0b0b0c' },
    { id: 'szczotkowana', nazwa: 'Srebrna szczotkowana', opis: 'satyna', kolor: '#c4c7cc' },
    { id: 'srebrna', nazwa: 'Srebrna', opis: 'polerowane aluminium', kolor: '#e4e6ea' },
    { id: 'biala', nazwa: 'Biała', opis: 'lakier połysk', kolor: '#f2f1ec' } ] },
  { id: 'mostekKolor', tytul: 'Kolor mostka', tylkoGdy: s => s.mostek !== 'brak' && !STALY_KOLOR_MOSTKA[s.mostek], opcje: [
    { id: 'srebrny', nazwa: 'Srebrny', opis: 'satynowane aluminium', kolor: '#c9cbcf' },
    { id: 'czarny', nazwa: 'Czarny', opis: 'anodowany mat', kolor: '#1b1b1d' } ] },
  { id: 'chwyty', tytul: 'Chwyty lock-on', tylkoGdy: s => s.mostek !== 'brak', opcje: [
    { id: 'pomarancz', nazwa: 'Pomarańczowe', opis: 'kolor obrysu naklejek Treka', kolor: '#c8743f', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'fiolet', nazwa: 'Fioletowe', opis: 'jak pociągnięcia lakieru Terrago', kolor: '#5c2bc0', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'guma mat', kolor: '#1a1a1a', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'przezroczyste', nazwa: 'Fioletowy żel', opis: 'półprzezroczyste', kolor: '#a88ff0', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'bezbarwne', nazwa: 'Przezroczyste', opis: 'bezbarwny żel', kolor: '#e6edf0', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'neon', nazwa: 'Zielony neon', opis: 'guma fluo', kolor: '#4dff1f', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'zolte', nazwa: 'Żółte', opis: 'guma mat', kolor: '#f2c414', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'niebieskie', nazwa: 'Niebieskie', opis: 'guma mat', kolor: '#2a6fd6', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' } ] }
];
// kierownica 31,8 i mostek 31,8 tylko razem (inne kierownice maja zacisk 25,4)
// kierownice pasujace do mostka (srednica zacisku; BMX 22,2 w zacisku 25,4 z tulejka redukcyjna)
const K254 = ['cross', 'miejska', 'jaskolka', 'bmx', 'zoom', 'mwave', 'mooncruiser'];
// kierownice na stanie w jednym kolorze (bez wyboru koloru): kolor z modelu
const STALY_KOLOR_KIEROWNICY = new Set(['xlc', 'zoom', 'mwave', 'mooncruiser']);
const KOMPAT = { wpuszczany: K254, wpuszczany100: K254, ahead: K254, fomotor: K254, ahead318: ['riser318', 'xlc'] };
// mostki na stanie w jednym kolorze (bez wyboru): Kalloy ABT, Wheeler Z-Trax
const STALY_KOLOR_MOSTKA = { wpuszczany: 'drysilver', wpuszczany100: 'satyna' };
const pasuje = (s, k) => (KOMPAT[s.mostek] ?? []).includes(k);
function dopasujKierownice(s) {
  if (s.mostek === 'brak' || pasuje(s, s.kierownica)) return;
  const pref = ROWERY[s.rower].domyslne.kierownica;
  s.kierownica = pasuje(s, pref) ? pref : KOMPAT[s.mostek][0];
}
const aktywna = g => !g.tylkoGdy || g.tylkoGdy(stan);
let EKW = null;   // ekwipunek.json (narzedzia/ekwipunek.py)
// arkusz xBiking jest nadrzedny: czesc na stanie -> nazwa z arkusza (kolumna "Czesc"), inaczej nazwa modelu ze strony
const html = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nazwaOpcji = (g, o) => { const n = EKW?.czesci?.[g]?.[o]?.nazwy;
  return n ? n.map(html).join(' / ') : GRUPY.find(x => x.id === g).opcje.find(x => x.id === o)?.nazwa ?? o; };
// wymiary (mm) opcji: tekst albo { trek, terrago }, gdy zaleza od ramy
const specOpcji = (o, rower = stan.rower) => !o.spec ? '' : (typeof o.spec === 'string' ? o.spec : o.spec[rower] ?? '');

// stan z adresu (#rower=trek&kierownica=cross...) albo domyslny
function stanZAdresu() {
  const p = new URLSearchParams(location.hash.slice(1));
  const rower = ROWERY[p.get('rower')] ? p.get('rower') : 'trek';
  const s = { rower, ...ROWERY[rower].domyslne };
  for (const g of GRUPY) {
    const v = p.get(g.id); if (v && g.opcje.some(o => o.id === v)) s[g.id] = v;
    if (!g.opcje.some(o => o.id === s[g.id])) s[g.id] = g.opcje[0].id;      // brak domyslnej -> pierwsza opcja
  }
  dopasujKierownice(s);
  return s;
}
let stan = stanZAdresu();

// ------------------------------------------------------------------ scena
const canvas = document.getElementById('c'), stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.9;
const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 50);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.minDistance = 0.5; controls.maxDistance = 6; controls.maxPolarAngle = Math.PI * 0.54;
const sun = new THREE.DirectionalLight(0xfff6ea, 1.6);
sun.position.set(1.5, 3.2, 2.0); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 0.5, far: 8 });
sun.shadow.radius = 6; sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.55 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
ground.material.userData.outlineParameters = { visible: false };

// ------------------------------------------------------------------ tryb cartoon: toon (3 pasy swiatla) + kontury
const outline = new OutlineEffect(renderer, { defaultThickness: 0.003, defaultColor: [0.07, 0.07, 0.078], defaultAlpha: 1 });   // grafit olowka (#4a4a4f w sRGB; kolor podawany liniowo)
const amb = new THREE.AmbientLight(0xffffff, 0); scene.add(amb);
const tony = new Uint8Array([70, 160, 255]);
const gradTex = new THREE.DataTexture(tony, tony.length, 1, THREE.RedFormat);
gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter; gradTex.needsUpdate = true;
const toonCache = new Map();
function toon(m) {
  if (toonCache.has(m)) return toonCache.get(m);
  const t = new THREE.MeshToonMaterial({ color: m.color ? m.color.clone() : new THREE.Color('#888'), map: m.map ?? null, gradientMap: gradTex,
    transparent: m.transparent, opacity: m.opacity ?? 1, alphaTest: m.alphaTest ?? 0, side: m.side });
  if (m.metalness > 0.5 && !m.map) t.color.offsetHSL(0, 0, 0.08);          // metal bez odbic otoczenia - lekko rozjasnij
  t.name = m.name; toonCache.set(m, t); return t;
}
let cartoon = false;
try { cartoon = localStorage.getItem('xbike-cartoon') === '1'; } catch (e) {}
function stylModelu() {
  root.traverse(o => {
    if (!o.isMesh) return;
    if (cartoon) { if (!o.material.isMeshToonMaterial) { o.userData.matStd = o.material; o.material = toon(o.material); } }
    else if (o.material.isMeshToonMaterial && o.userData.matStd) o.material = o.userData.matStd;
  });
  amb.intensity = cartoon ? 1.15 : 0; sun.intensity = cartoon ? 2.2 : 1.6;
  scene.environmentIntensity = cartoon ? 0 : 0.9;
}

const root = new THREE.Group(); scene.add(root);
let baza = null, kokpit = null, naped = null, siodlo = null, oponyB = null;   // oponyB: bieznik z osobnego pliku (DTH, Jack Rabbit) zamiast klockow z bazy

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// ------------------------------------------------------------------ ladowanie (z pamiecia podreczna)
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const WERSJA_MODELI = 12;                                   // podbij po zmianie modeli (omija pamiec podreczna przegladarki)
const cache = new Map(), wLocie = new Map();
const elLoader = document.getElementById('loader'), elTxt = document.getElementById('loadtxt');
const elPct = document.getElementById('loadpct'), elBar = document.getElementById('loadbar');
function pokazPostep(f) { const p = Math.round(Math.min(1, f) * 100); elPct.textContent = p; elBar.style.setProperty('--p', p + '%'); }
// onp(ulamek 0..1) - postep pobierania jednego pliku
// plik juz w drodze (np. z pobierania w tle) -> dopisz sluchacza postepu; blad -> usun z wLocie (ponowna proba mozliwa)
function wczytaj(url, onp) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  const w = wLocie.get(url);
  if (w) { if (onp) w.sluch.add(onp); return w.p; }
  const sluch = new Set(onp ? [onp] : []);
  const p = new Promise((ok, err) => loader.load(url + '?v=' + WERSJA_MODELI, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    cache.set(url, g.scene); wLocie.delete(url); ok(g.scene);
  }, e => { if (e.total) for (const f of sluch) f(e.loaded / e.total); }, e => { wLocie.delete(url); err(e); }));
  wLocie.set(url, { p, sluch }); return p;
}
// pobieranie w tle: po jednym pliku naraz i tylko gdy nic nie laduje sie na zadanie uzytkownika
const kolejkaTla = [];
let tloDziala = false;
async function pobierajWTle() {
  if (tloDziala) return; tloDziala = true;
  while (kolejkaTla.length) {
    if (wLocie.size) { await new Promise(r => setTimeout(r, 400)); continue; }    // ustap miejsca biezacemu budowaniu
    const u = kolejkaTla.shift();
    if (!cache.has(u)) await wczytaj(u).catch(() => {});
  }
  tloDziala = false;
}
const texLoader = new THREE.TextureLoader();
const tekstura = url => { const t = texLoader.load(url); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const TEX_OPON = { brazowe: tekstura('tekstury/opona_brazowa.webp?v=2'), czarne: tekstura('tekstury/opona_czarna.webp?v=2'),
                   dth_tan: tekstura('tekstury/opona_dth_tan.webp?v=5'), dth_czarne: tekstura('tekstury/opona_dth_czarna.webp?v=5'),
                   jackrabbit: tekstura('tekstury/opona_jackrabbit.webp?v=2') };
// opony z wlasnym bieznikiem (plik opony_<rower>_<wzor>.glb); Billy Bonkers = klocki w bazie
const WZOR_OPONY = { dth_tan: 'dth', dth_czarne: 'dth', jackrabbit: 'jackrabbit' };
const bieznik = (s = stan) => s.kola !== 'brak' && WZOR_OPONY[s.opony] || null;
const inny = s => bieznik(s) !== (oponyB?.userData.wzor ?? null);

// ------------------------------------------------------------------ materialy wariantow
const std = (kolor, metal, rough, extra = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(kolor), metalness: metal, roughness: rough, ...extra });
const MAT = {
  chwyty: {
    pomarancz: std('#c8743f', 0, 0.62), fiolet: std('#5c2bc0', 0, 0.62), czarne: std('#1a1a1a', 0, 0.7),
    przezroczyste: new THREE.MeshPhysicalMaterial({ color: '#b9a3ff', metalness: 0, roughness: 0.3, transmission: 0.7, thickness: 0.02, ior: 1.45 }),
    bezbarwne: new THREE.MeshPhysicalMaterial({ color: '#f4f8fa', metalness: 0, roughness: 0.22, transmission: 0.85, thickness: 0.02, ior: 1.45 }),
    neon: std('#45f51a', 0, 0.55, { emissive: new THREE.Color('#1f8f08'), emissiveIntensity: 0.6 }),
    zolte: std('#f2c414', 0, 0.6), niebieskie: std('#2a6fd6', 0, 0.6),
  },
  kierownica: { anoda: std('#141416', 0.55, 0.4), mat: std('#0b0b0c', 0.05, 0.9), szczotkowana: std('#cfd2d7', 1, 0.33),
                srebrna: std('#e6e8ec', 1, 0.14), biala: std('#f2f1ec', 0, 0.3) },
  hamulce: { xtr: std('#7c7f86', 1, 0.42), czarne: std('#141416', 0.5, 0.48), chrom: std('#f2f4f7', 1, 0.04) },
  klamkiChrom: std('#f2f4f7', 1, 0.04),
  mostek: { srebrny: std('#cfd1d5', 1, 0.26), czarny: std('#141416', 0.5, 0.48),
            drysilver: std(new THREE.Color().setRGB(0.42, 0.39, 0.31), 0.75, 0.4),     // Kalloy ABT: Dry Silver (wartosci jak Lakier_Dry_Silver)
            satyna: std(new THREE.Color().setRGB(0.30, 0.30, 0.32), 1, 0.22) },         // Wheeler Z-Trax: jak XLC (Kierownica_chrom_przydymiony)
  korba: { czarna: std('#141416', 0.55, 0.4), chrom: std('#f2f4f7', 1, 0.04), szczotkowany: std('#cfd2d7', 1, 0.33), xtr: std('#7c7f86', 1, 0.42) },
  sztyca: { chrom: std('#f2f4f7', 1, 0.04), szczotkowany: std('#cfd2d7', 1, 0.33), czarna: std('#141416', 0.55, 0.4) },
  kola: { czarne: std('#141416', 0.55, 0.42) }, bieznia: std('#cfd2d7', 1, 0.33),   // czarna anoda / szczotkowane alu
  sruby: std('#c9ccd1', 1, 0.33),                          // wszystkie sruby: srebrne szczotkowane
};
const czyMostek = n => /^Mostek(_nakladka|_spoina|_klin)?/.test(n) && !/sruba|nakretka|zaslepka/.test(n);
const czyChwyt = n => /^Chwyt_[LP]$/.test(n);
const czyKorba = n => /^Korba_[LP]$/.test(n);
const czySztyca = n => /^Sztyca_(rura|szyjka|kolyska_dolna|plytka_gorna|lapka_[LP]|31_6)$/.test(n);
// sruby (i nakretki srub mocujacych) - zawsze srebrne szczotkowane; nie: nakretka sterow, piasty, pedaly
const czySruba = n => /(sruba|sruby|screw|iso_4036)/i.test(n) && !/^(Pedal_|Kolo_|Stery_)/.test(n)
  || /^(Sztyca|Zacisk|Mostek)_nakretka$|^Klamka_[LP]_nakretka_M5$/.test(n);
const nazwaObiektu = o => (o.isMesh && o.parent && !o.parent.isScene && o.parent.name && o.name.startsWith(o.parent.name)) ? o.parent.name : o.name;

// budowa od gołej ramy: części widoczne dopiero po wybraniu (koła/opony/kaseta w bazie, hamulce i klamki w kokpicie)
function widocznosc() {
  const kola = stan.kola !== 'brak', opony = kola && stan.opony !== 'brak';
  if (baza) baza.traverse(o => {
    if (!o.isMesh) return; const n = nazwaObiektu(o);
    if (/^Kolo_/.test(n)) o.visible = /opona_klocki/.test(n) ? opony && !bieznik() : /opona/.test(n) ? opony : kola;
    else if (/^Kaseta_/.test(n)) o.visible = kola;
    else if (n === 'Suport_os') o.visible = stan.korba !== 'brak';
  });
  const ham = stan.hamulce !== 'brak', kier = stan.mostek !== 'brak';
  if (kokpit) kokpit.traverse(o => {
    if (!o.isMesh) return; const n = nazwaObiektu(o);
    o.visible = /^(Hamulec|Kolanko)_/.test(n) ? ham : /^Klamka_/.test(n) ? ham && kier : kier;
  });
}
function zastosujKolory() {
  widocznosc();
  if (kokpit) kokpit.traverse(o => {
    if (!o.isMesh) return;
    const n = nazwaObiektu(o), mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (czyChwyt(n)) o.material = MAT.chwyty[stan.chwyty];
    else if (/^Kierownica(_poprzeczka)?$/.test(n)) {                       // kolor kierownicy (tulejka redukcyjna bez zmian)
      o.userData.matPierw ??= (o.material.isMeshToonMaterial ? o.userData.matStd : o.material);
      o.material = (!STALY_KOLOR_KIEROWNICY.has(stan.kierownica) && MAT.kierownica[stan.kierownicaKolor]) || o.userData.matPierw;   // stały kolor: z modelu
    }
    else if (/^Klamka_[LP]_(korpus|dzwignia)$/.test(n)) {
      o.userData.matPierw ??= (o.material.isMeshToonMaterial ? o.userData.matStd : o.material);   // oryginal z modelu
      o.material = stan.klamki === 'chrom' ? MAT.klamkiChrom : o.userData.matPierw;
    }
    else if (mn === 'Hamulec_XTR_szary') o.material = MAT.hamulce[stan.hamulce] ?? o.material;
    else if (czyMostek(n)) o.material = MAT.mostek[STALY_KOLOR_MOSTKA[stan.mostek] ?? stan.mostekKolor];
  });
  if (naped) naped.traverse(o => { if (o.isMesh && czyKorba(nazwaObiektu(o))) o.material = MAT.korba[stan.korbaKolor]; });
  if (siodlo) siodlo.traverse(o => { if (o.isMesh && czySztyca(nazwaObiektu(o))) o.material = MAT.sztyca[stan.sztycaKolor]; });
  // siodlo klasyczne: podzial pokrycie/skorupa w modelu przecina wierzch siodla po skosie (dwa odcienie) -> jeden material
  if (siodlo) {
    let pokr = null; siodlo.traverse(o => { if (o.isMesh && (o.userData.matOrig ?? (o.userData.matOrig = o.material.name)) === 'Siodlo_pokrycie') pokr = o.userData.matPierw ??= (o.material.isMeshToonMaterial ? o.userData.matStd : o.material); });
    if (pokr) siodlo.traverse(o => { if (o.isMesh && (o.userData.matOrig ?? (o.userData.matOrig = o.material.name)) === 'Siodlo_skorupa') o.material = pokr; });
  }
  root.traverse(o => { if (o.isMesh && czySruba(nazwaObiektu(o))) o.material = MAT.sruby; });
  if (baza) baza.traverse(o => {      // kola: bieznia hamulca zawsze srebrna szczotkowana; czarne = obrecze i piasty czarna anoda
    if (!o.isMesh) return;
    const mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (!['Obrecz_alu', 'Obrecz_bieznia_hamulca', 'Piasta_alu_polerowana'].includes(mn)) return;
    o.userData.matPierw ??= (o.material.isMeshToonMaterial ? o.userData.matStd : o.material);
    if (mn === 'Obrecz_bieznia_hamulca') o.material = MAT.bieznia;
    else o.material = stan.kola === 'czarne' ? MAT.kola.czarne : o.userData.matPierw;
  });
  stylModelu();
  if (baza) baza.traverse(o => {
    if (!o.isMesh) return;
    const mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (mn === 'Guma_bok_zdjecie' || mn === 'Guma_bok_czarna') {
      const m = o.userData.matOpony ?? (o.userData.matOpony = new THREE.MeshStandardMaterial({ metalness: 0 }));
      m.map = TEX_OPON[stan.opony] ?? null; m.roughness = /czarne|jackrabbit/.test(stan.opony) ? 0.8 : 0.72; m.needsUpdate = true;
      o.material = m;
    }
  });
}

// ------------------------------------------------------------------ budowa modelu
let ladowanie = 0, pierwszy = true;
const plikNapedu = (s = stan) => s.korba === 'nowy' ? `naped_${s.rower}_nowy${s.zebatka}` : `naped_${s.rower}_oryginalny`;
async function zbuduj() {
  const nr = ++ladowanie;
  ustawPrzyciski(true);
  try {
    // goła rama + tylko założone części; hamulce siedzą w pliku kokpitu (bez kierownicy: kokpit bazowy, widoczne same hamulce)
    const kok = stan.mostek !== 'brak' ? `${stan.kierownica}_${stan.mostek}` : stan.hamulce !== 'brak' ? ROWERY[stan.rower].kokpitBaza : null;
    const pliki = [`modele/baza_${stan.rower}.glb`, kok && `modele/kokpit_${stan.rower}_${kok}.glb`,
                   stan.siodlo !== 'brak' && `modele/siodlo_${stan.rower}_${stan.siodlo}.glb`, stan.korba !== 'brak' && `modele/${plikNapedu()}.glb`,
                   bieznik() && `modele/opony_${stan.rower}_${bieznik()}.glb`];
    const post = pliki.map(u => !u || cache.has(u) ? 1 : 0);
    const odswiez = () => { if (nr === ladowanie) pokazPostep(post.reduce((a, b) => a + b, 0) / post.length); };
    if (post.some(x => x < 1)) { elTxt.textContent = 'ŁADOWANIE'; odswiez(); elLoader.classList.remove('hidden'); stage.classList.add('laduje'); }
    const [b, k, sd, np, op] = await Promise.all(pliki.map((u, i) =>
      u ? wczytaj(u, f => { post[i] = f; odswiez(); }).then(x => { post[i] = 1; odswiez(); return x; }) : null));
    if (nr !== ladowanie) return;
    root.clear(); for (const x of [b, k, sd, np, op]) if (x) root.add(x);
    baza = b; kokpit = k ?? null; naped = np ?? null; siodlo = sd ?? null; oponyB = op ?? null; if (op) op.userData.wzor = bieznik();
    zastosujKolory();
    if (pierwszy) { ustawWidok('34', false); pierwszy = false; }
    ground.position.y = new THREE.Box3().setFromObject(b).min.y + 0.0005;
    przygotujOdblask(siodlo); pchnijOdblask(1);             // trojkat na gumce: zmiana czesci lekko rusza rowerem
    rozstrzel();                                              // nowe czesci od razu w biezacym stanie rozstrzelenia
  } catch (e) {
    elTxt.textContent = 'BŁĄD ŁADOWANIA'; console.error(e); return;
  } finally { if (nr === ladowanie) ustawPrzyciski(false); }
  elLoader.classList.add('hidden'); stage.classList.remove('laduje');
  // dociagnij w tle pozostale kokpity tego roweru
  const reszta = [];
  for (const g of ['cross', 'miejska', 'jaskolka', 'zoom', 'mwave', 'mooncruiser']) for (const m of ['wpuszczany', 'wpuszczany100', 'ahead']) reszta.push(`kokpit_${stan.rower}_${g}_${m}`);
  reszta.push(...['cross', 'miejska', 'jaskolka', 'bmx', 'zoom', 'mwave', 'mooncruiser'].map(k => `kokpit_${stan.rower}_${k}_fomotor`), `kokpit_${stan.rower}_bmx_wpuszczany`, `kokpit_${stan.rower}_bmx_wpuszczany100`, `kokpit_${stan.rower}_bmx_ahead`,
              `kokpit_${stan.rower}_riser318_ahead318`, `kokpit_${stan.rower}_xlc_ahead318`, `siodlo_${stan.rower}_oryginalne`, `siodlo_${stan.rower}_nowe`, `siodlo_${stan.rower}_wygodne`,
              `naped_${stan.rower}_oryginalny`, `opony_${stan.rower}_dth`, `opony_${stan.rower}_jackrabbit`, ...['32', '34', '36', '38'].map(z => `naped_${stan.rower}_nowy${z}`));
  kolejkaTla.length = 0; kolejkaTla.push(...reszta.map(n => `modele/${n}.glb`));
  setTimeout(pobierajWTle, 1500);
}

// ------------------------------------------------------------------ kamera
const tween = { t: 1 };
function ustawWidok(v, anim = true) {
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  // waski (pionowy) kadr: odsun kamere, zeby caly rower miescil sie w szerokosci
  const R = Math.max(s.x, s.y) * 1.02 * Math.max(1, 1.45 / camera.aspect);
  let cel = c.clone(), poz;
  // os glTF: X do przodu roweru, Y w gore, +Z = strona napedu
  if (v === 'bok') poz = c.clone().add(new THREE.Vector3(0, 0.05, R * 1.55));
  else if (v === 'przod') poz = c.clone().add(new THREE.Vector3(R * 1.5, 0.15, 0.25));
  else if (v === 'gora') poz = c.clone().add(new THREE.Vector3(0, R * 1.6, 0.001));
  else if (v === 'kokpit') {
    // kokpit zawiera tez tylny V-brake -> celuj w sama kierownice
    const kier = kokpit.getObjectByName('Kierownica') ?? kokpit;
    cel = new THREE.Box3().setFromObject(kier).getCenter(new THREE.Vector3());
    poz = cel.clone().add(new THREE.Vector3(-0.75, 0.45, 0.55));
  } else poz = c.clone().add(new THREE.Vector3(R * 0.95, R * 0.28, R * 1.15));
  if (!anim) { camera.position.copy(poz); controls.target.copy(cel); controls.update(); return; }
  Object.assign(tween, { t: 0, p0: camera.position.clone(), c0: controls.target.clone(), p1: poz, c1: cel });
}
// przelacznik widokow: strzalki lewo / prawo przechodza po kolei przez widoki kamery
const WIDOKI = [['34', '3/4'], ['bok', '1/4'], ['przod', '2/4'], ['kokpit', '4/4'], ['gora', '5/4']];   // 1/4 bok, 2/4 przod, 4/4 kokpit, 5/4 gora
const elWidok = document.getElementById('widok-nazwa');
let nrWidoku = 0;
function przelaczWidok(krok) {
  nrWidoku = (nrWidoku + krok + WIDOKI.length) % WIDOKI.length;
  elWidok.textContent = WIDOKI[nrWidoku][1]; elWidok.classList.remove('wolny');
  ustawWidok(WIDOKI[nrWidoku][0]);
}
document.getElementById('widok-pop').addEventListener('click', () => przelaczWidok(-1));
document.getElementById('widok-nast').addEventListener('click', () => przelaczWidok(1));
controls.addEventListener('start', () => elWidok.classList.add('wolny'));   // reczne obracanie: nazwa przygasa

// ------------------------------------------------------------------ ekran CRT: tytul, strzalki
function ekran() {
  const r = ROWERY[stan.rower];
  document.getElementById('tytul-nr').textContent = r.nr;
  document.getElementById('tytul-nazwa').textContent = r.tytul;
  document.getElementById('tytul-opis').textContent = r.pod;
}
// przelaczniki: cartoon, jasny motyw (zapamietane w przegladarce)
const elCart = document.getElementById('cartoon'), elTryb = document.getElementById('tryb');
function przyciski() {
  const jasny = document.documentElement.dataset.theme === 'light';
  elCart.setAttribute('aria-pressed', String(cartoon)); elCart.textContent = cartoon ? 'CARTOON [ON]' : 'CARTOON [OFF]';
  elTryb.setAttribute('aria-pressed', String(jasny)); elTryb.textContent = jasny ? 'JASNY [ON]' : 'JASNY [OFF]';
  ground.material.opacity = jasny ? 0.28 : 0.55;
}
elCart.addEventListener('click', () => {
  cartoon = !cartoon; try { localStorage.setItem('xbike-cartoon', cartoon ? '1' : '0'); } catch (e) {}
  stylModelu(); przyciski();
});
elTryb.addEventListener('click', () => {
  const jasny = document.documentElement.dataset.theme !== 'light';
  if (jasny) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('xbike-motyw', jasny ? 'light' : 'dark'); } catch (e) {}
  przyciski();
});
przyciski();

addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const ids = Object.keys(ROWERY), i = ids.indexOf(stan.rower);
  wybierz('rower', ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length]); e.preventDefault();
});

// ------------------------------------------------------------------ panel
const elGroups = document.getElementById('groups'), elSum = document.getElementById('summary');
// grupy startowo zwiniete; rozwiniete zapamietane w przegladarce
let rozwiniete = new Set();
try { rozwiniete = new Set(JSON.parse(localStorage.getItem('xbike-rozwiniete') || '[]')); } catch { }
function przelaczGrupe(id) {
  rozwiniete.has(id) ? rozwiniete.delete(id) : rozwiniete.add(id);
  try { localStorage.setItem('xbike-rozwiniete', JSON.stringify([...rozwiniete])); } catch { }
  rysujPanel();
}
// ekwipunek z arkusza xBiking (narzedzia/ekwipunek.py): NA STANIE x N albo WIZJA (model bez czesci na stanie)
fetch('ekwipunek.json?v=' + Date.now()).then(r => r.ok ? r.json() : null).then(e => { EKW = e; rysujPanel(); }).catch(() => {});
function stanEkw(g, id) {
  const c = EKW?.czesci?.[g]; if (!c || id === 'brak') return '';
  const e = c[id];
  return e ? `<span class="ekw jest">NA STANIE ×${e.sztuk}</span>` : '<span class="ekw wizja">WIZJA</span>';
}
function rysujPanel() {
  elGroups.innerHTML = '';
  for (const g of GRUPY) {
    const d = document.createElement('div'); d.className = 'group';
    const off = !aktywna(g);
    if (off) d.classList.add('off');
    const zw = !rozwiniete.has(g.id); if (zw) d.classList.add('zwinieta');
    d.innerHTML = `<h3><button type="button" class="zwin" aria-expanded="${!zw}" aria-controls="opts-${g.id}">` +
      `<span class="t">${g.tytul}</span><span class="wybor">${nazwaOpcji(g.id, stan[g.id])}</span></button></h3>` +
      `<div class="opts" id="opts-${g.id}"${zw ? ' hidden' : ''}></div>`;
    d.querySelector('.zwin').addEventListener('click', () => przelaczGrupe(g.id));
    for (const o of g.opcje) {
      if (g.id === 'kierownica' && !pasuje(stan, o.id)) continue;
      const b = document.createElement('button'); b.className = 'opt'; b.type = 'button';
      b.setAttribute('aria-pressed', String(stan[g.id] === o.id));
      const sw = o.kolor ? `<span class="sw" style="background:${o.kolor}"></span>`
        : `<span class="sw icon">${o.ikona ?? ''}</span>`;
      const sp = specOpcji(o);
      b.innerHTML = `${sw}<span><b>${nazwaOpcji(g.id, o.id)}${stanEkw(g.id, o.id)}</b><small>${o.opis}</small>${sp ? `<span class="spec">${sp}</span>` : ''}</span>`;
      if (off) b.disabled = true;
      b.addEventListener('click', () => wybierz(g.id, o.id));
      d.querySelector('.opts').append(b);
    }
    elGroups.append(d);
  }
  elSum.innerHTML = GRUPY.filter(g => aktywna(g) && stan[g.id] !== 'brak').map(g => {
    const o = g.opcje.find(x => x.id === stan[g.id]), sp = o ? specOpcji(o) : '';
    return `<li><span>${g.tytul}</span><span>${nazwaOpcji(g.id, stan[g.id])}${sp ? `<em>${sp}</em>` : ''}</span></li>`;
  }).join('');
}
function ustawPrzyciski(blok) {
  elGroups.querySelectorAll('.group:not(.off) .opt').forEach(b => { b.disabled = blok; });
}
function zapiszAdres() {
  history.replaceState(null, '', '#' + new URLSearchParams(stan).toString());
}
function wybierz(g, v) {
  if (stan[g] === v) return;
  if (g === 'rower') stan = { rower: v, ...ROWERY[v].domyslne };
  else {
    const stare = stan[g]; stan[g] = v;
    if (g === 'korba') stan.korbaKolor = v === 'nowy' ? 'czarna' : 'szczotkowany';
    if (g === 'siodlo') stan.sztycaKolor = v === 'nowe' ? 'czarna' : 'chrom';
    if (g === 'mostek') dopasujKierownice(stan);                                          // kierownica pasujaca do mostka
  }
  zapiszAdres(); rysujPanel(); ekran();
  if (['rower', 'kierownica', 'mostek', 'siodlo', 'korba', 'zebatka', 'hamulce'].includes(g) || (['kola', 'opony'].includes(g) && inny(stan))) zbuduj(); else zastosujKolory();
}
// losowy build na wybranej ramie: kompletny rower (bez opcji 'brak'), kazda grupa po kolei, kierownica tylko pasujaca do mostka
const los = a => a[Math.floor(Math.random() * a.length)];
document.getElementById('losuj').addEventListener('click', () => {
  const s = { rower: stan.rower };
  Object.assign(s, ROWERY[s.rower].domyslne);
  for (const g of GRUPY) {
    if (g.id === 'rower' || (g.tylkoGdy && !g.tylkoGdy(s))) continue;
    const opcje = g.opcje.filter(o => o.id !== 'brak' && (g.id !== 'kierownica' || pasuje(s, o.id)));
    if (opcje.length) s[g.id] = los(opcje).id;
  }
  stan = s; zapiszAdres(); rysujPanel(); ekran(); zbuduj();
});
document.getElementById('share').addEventListener('click', async e => {
  zapiszAdres();
  try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'SKOPIOWANO ✓'; }
  catch { e.target.textContent = 'SKOPIUJ ADRES Z PASKA'; }
  setTimeout(() => { e.target.textContent = 'KOPIUJ LINK DO KONFIGURACJI'; }, 1800);
});

// ------------------------------------------------------------------ specyfikacja PDF (A4)
// Strona A4 rysowana na plotnie 2D (systemowa Helvetica/Arial - polskie znaki bez osadzania fontu), zapisana jako JPEG
// i zawinieta w minimalny plik PDF (bez bibliotek). Na dole klikalny link do tej konfiguracji.
const A4 = { w: 1240, h: 1754, pt: [595.28, 841.89] };            // 150 dpi
const PDF_M = 96;                                                  // margines strony [px]
const PDF_KOL = { ink: '#1a1a1c', muted: '#6e6b66', linia: '#d9d5cc', akcent: '#b0106e' };
const tekst = s => { const d = document.createElement('div'); d.innerHTML = String(s); return d.textContent; };

// zrzut roweru z biezacego widoku kamery, w wyzszej rozdzielczosci, przyciety do tego, co widac
function zrzutRoweru(szer = 1800) {
  const w = canvas.clientWidth, pr = renderer.getPixelRatio();
  const rysuj = () => cartoon ? outline.render(scene, camera) : renderer.render(scene, camera);
  renderer.setPixelRatio(Math.min(szer / w, 6)); rysuj();
  const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0);
  renderer.setPixelRatio(pr); rysuj();
  const { data } = x.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) {
    if (data[(y * c.width + xx) * 4 + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const p = 12; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(c.width, x1 + p); y1 = Math.min(c.height, y1 + p);
  const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}

// lamanie tekstu do szerokosci (po slowach; za dlugie slowo - po znakach)
function zlam(x, t, maxW) {
  const linie = []; let l = '';
  for (const slowo of String(t).split(' ')) {
    const prob = l ? l + ' ' + slowo : slowo;
    if (x.measureText(prob).width <= maxW) { l = prob; continue; }
    if (l) linie.push(l);
    l = slowo;
    while (x.measureText(l).width > maxW) {
      let n = l.length; while (n > 1 && x.measureText(l.slice(0, n)).width > maxW) n--;
      linie.push(l.slice(0, n)); l = l.slice(n);
    }
  }
  if (l) linie.push(l);
  return linie;
}

async function wczytajObraz(src) {
  const img = new Image(); img.src = src;
  try { await img.decode(); return img; } catch { return null; }
}

async function stronySpecyfikacji() {
  const r = ROWERY[stan.rower], F = getComputedStyle(document.body).fontFamily;
  const font = (wag, px) => `${wag} ${px}px ${F}`;
  const logo = await wczytajObraz('logo.svg?v=2');
  const zrzut = zrzutRoweru();
  const adres = location.href, data = new Date().toLocaleDateString('pl-PL');
  const wiersze = GRUPY.filter(g => aktywna(g) && stan[g.id] !== 'brak').map(g => {
    const o = g.opcje.find(x => x.id === stan[g.id]);
    return { etykieta: g.tytul, nazwa: tekst(nazwaOpcji(g.id, stan[g.id])), spec: o ? tekst(specOpcji(o)) : '', opis: o?.opis ? tekst(o.opis) : '' };
  });

  const strony = [];
  let x, y, nr = 0;
  const nowa = () => {
    const c = document.createElement('canvas'); c.width = A4.w; c.height = A4.h;
    x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, A4.w, A4.h); x.textBaseline = 'alphabetic';
    strony.push({ c, linki: [] }); nr++;
    // naglowek: paski + logo bLMz + WORKS, po prawej data
    const pasy = ['#d2462e', '#e6a23c', '#f0d75a', '#3fae7a', '#3b7fd1'];
    x.save(); x.translate(PDF_M + 8, PDF_M); x.transform(1, 0, -0.45, 1, 0, 0);
    pasy.forEach((k, i) => { x.fillStyle = k; x.fillRect(i * 18, -26, 18, 26); }); x.restore();
    let lx = PDF_M + 112;
    if (logo) { const lh = 26, lw = lh * 165.74 / 28.06; x.drawImage(logo, lx, PDF_M - lh, lw, lh); lx += lw + 14; }
    x.fillStyle = PDF_KOL.ink; x.font = font(700, 26); x.fillText('WORKS', lx, PDF_M - 2);
    x.fillStyle = PDF_KOL.muted; x.font = font(400, 20); x.textAlign = 'right';
    x.fillText(`Specyfikacja buildu · ${data}`, A4.w - PDF_M, PDF_M - 4); x.textAlign = 'left';
    x.fillStyle = PDF_KOL.ink; x.fillRect(PDF_M, PDF_M + 22, A4.w - 2 * PDF_M, 2);
    y = PDF_M + 22 + 60;
  };
  const stopka = (s, i, n) => {
    const k = s.c.getContext('2d'), dol = A4.h - PDF_M;
    k.fillStyle = PDF_KOL.linia; k.fillRect(PDF_M, dol - 118, A4.w - 2 * PDF_M, 1);
    k.fillStyle = PDF_KOL.muted; k.font = font(700, 17); k.fillText('KONFIGURACJA ONLINE', PDF_M, dol - 86);
    k.font = font(400, 17); k.textAlign = 'right'; k.fillText(`${i + 1} / ${n}`, A4.w - PDF_M, dol - 86); k.textAlign = 'left';
    k.fillStyle = PDF_KOL.akcent; k.font = font(400, 17);
    const linie = zlam(k, adres, A4.w - 2 * PDF_M).slice(0, 3);
    linie.forEach((l, j) => k.fillText(l, PDF_M, dol - 58 + j * 22));
    s.linki.push({ x: PDF_M, y: dol - 76, w: A4.w - 2 * PDF_M, h: linie.length * 22 + 6, url: adres });
    k.fillStyle = PDF_KOL.muted; k.font = font(400, 15);
    k.fillText('Modele proceduralne (Blender + Python) na podstawie skanów i zdjęć prawdziwych ram. Wymiary oznaczone „zał.” są założone.', PDF_M, dol + 10);
  };
  const DOL = A4.h - PDF_M - 140;                                 // ponizej tylko stopka

  nowa();
  // tytul roweru
  x.fillStyle = PDF_KOL.muted; x.font = font(500, 20); x.fillText(r.nr.toUpperCase(), PDF_M, y);
  x.fillStyle = PDF_KOL.ink; x.font = font(700, 58); x.fillText(r.tytul, PDF_M, y + 62);
  x.fillStyle = PDF_KOL.muted; x.font = font(500, 22); x.fillText(r.pod, PDF_M, y + 98);
  y += 130;
  // zrzut roweru (biezacy widok)
  const boxW = A4.w - 2 * PDF_M, boxH = 560;
  if (zrzut) {
    const s = Math.min(boxW / zrzut.width, boxH / zrzut.height);
    const w = zrzut.width * s, h = zrzut.height * s;
    x.imageSmoothingQuality = 'high';
    x.drawImage(zrzut, PDF_M + (boxW - w) / 2, y + (boxH - h) / 2, w, h);
  }
  y += boxH + 50;
  // tabela specyfikacji
  x.fillStyle = PDF_KOL.ink; x.font = font(700, 24); x.fillText('SPECYFIKACJA', PDF_M, y);
  y += 16; x.fillRect(PDF_M, y, A4.w - 2 * PDF_M, 2); y += 40;
  const kolL = PDF_M, kolP = PDF_M + 300, szerP = A4.w - PDF_M - kolP;
  for (const w of wiersze) {
    x.font = font(700, 24); const ln = zlam(x, w.nazwa, szerP);
    x.font = font(400, 19); const lo = w.opis ? zlam(x, w.opis, szerP) : [];
    const ls = w.spec ? zlam(x, w.spec, szerP) : [];
    x.font = font(700, 17); const le = zlam(x, w.etykieta.toUpperCase(), kolP - kolL - 24);   // etykieta lamana w swojej kolumnie
    const h = Math.max(ln.length * 30 + lo.length * 26 + ls.length * 26, le.length * 22) + 26;
    if (y + h > DOL) nowa();
    x.fillStyle = PDF_KOL.muted; x.font = font(700, 17); le.forEach((l, j) => x.fillText(l, kolL, y + j * 22));
    let yy = y;
    x.fillStyle = PDF_KOL.ink; x.font = font(700, 24); ln.forEach(l => { x.fillText(l, kolP, yy + 2); yy += 30; });
    x.fillStyle = '#3d3b38'; x.font = font(400, 19); lo.forEach(l => { x.fillText(l, kolP, yy); yy += 26; });
    x.fillStyle = PDF_KOL.muted; ls.forEach(l => { x.fillText(l, kolP, yy); yy += 26; });
    y = Math.max(yy, y + le.length * 22) + 4;
    x.fillStyle = PDF_KOL.linia; for (let d = PDF_M; d < A4.w - PDF_M; d += 10) x.fillRect(d, y, 5, 1);
    y += 34;
  }
  strony.forEach((s, i) => stopka(s, i, strony.length));
  return strony;
}

// minimalny PDF: kazda strona = jeden obraz JPEG na cala strone + adnotacje-linki
async function zlozPdf(strony, tytul) {
  const enc = new TextEncoder(), czesci = [], ofs = []; let dl = 0;
  const dodaj = d => { const b = typeof d === 'string' ? enc.encode(d) : d; czesci.push(b); dl += b.length; };
  const obiekt = (n, ...t) => { ofs[n] = dl; dodaj(`${n} 0 obj\n`); t.forEach(dodaj); dodaj('\nendobj\n'); };
  const hex16 = s => '<FEFF' + [...s].map(ch => { const c = ch.codePointAt(0); return c > 0xffff ? '003F' : c.toString(16).padStart(4, '0'); }).join('').toUpperCase() + '>';
  const strPdf = s => '(' + s.replace(/[\\()]/g, m => '\\' + m) + ')';
  const [W, H] = A4.pt, sx = W / A4.w, sy = H / A4.h, n = strony.length;
  dodaj('%PDF-1.4\n'); dodaj(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obiekt(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obiekt(2, `<< /Type /Pages /Count ${n} /Kids [${strony.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  obiekt(3, `<< /Title ${hex16(tytul)} /Creator ${hex16('BLMZ WORKS')} /Producer ${hex16('BLMZ WORKS / xbike-builder')} >>`);
  for (let i = 0; i < n; i++) {
    const s = strony[i], b = 4 + i * 3;
    const jpg = new Uint8Array(await (await new Promise(ok => s.c.toBlob(ok, 'image/jpeg', 0.9))).arrayBuffer());
    const annots = s.linki.map(l => `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${(l.x * sx).toFixed(2)} ${(H - (l.y + l.h) * sy).toFixed(2)} ${((l.x + l.w) * sx).toFixed(2)} ${(H - l.y * sy).toFixed(2)}] /A << /S /URI /URI ${strPdf(l.url)} >> >>`).join(' ');
    obiekt(b, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${b + 2} 0 R >> >> /Contents ${b + 1} 0 R${annots ? ` /Annots [${annots}]` : ''} >>`);
    const tresc = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obiekt(b + 1, `<< /Length ${tresc.length} >>\nstream\n${tresc}\nendstream`);
    obiekt(b + 2, `<< /Type /XObject /Subtype /Image /Width ${A4.w} /Height ${A4.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream');
  }
  const ile = 4 + n * 3, xref = dl;
  dodaj(`xref\n0 ${ile}\n0000000000 65535 f \n` + ofs.slice(1, ile).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  dodaj(`trailer\n<< /Size ${ile} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(czesci, { type: 'application/pdf' });
}

const elPdf = document.getElementById('pdf');
elPdf.addEventListener('click', async () => {
  if (elPdf.disabled) return;
  zapiszAdres(); elPdf.disabled = true; elPdf.textContent = 'GENERUJĘ PDF…';
  try {
    const r = ROWERY[stan.rower];
    const blob = await zlozPdf(await stronySpecyfikacji(), `BLMZ WORKS – ${r.nazwa} – specyfikacja`);
    const plik = `BLMZ-WORKS_${r.nazwa.replace(/\s+/g, '-')}_${new Date().toISOString().slice(0, 10)}.pdf`;
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = plik; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    elPdf.textContent = 'POBRANO ✓';
  } catch (e) { console.error(e); elPdf.textContent = 'NIE UDAŁO SIĘ – SPRÓBUJ PONOWNIE'; }
  setTimeout(() => { elPdf.disabled = false; elPdf.textContent = 'POBIERZ SPECYFIKACJĘ PDF'; }, 1800);
});
// ------------------------------------------------------------------ karta projektu (holo)
// Kolekcjonerska karta buildu: awers rysowany na plotnie 2D (zrzut roweru, nazwa, czesci, geometria), w oknie
// pokazany z efektem holo (CSS: przechyl 3D za wskaznikiem, teczowa folia na ramce i oknie z rowerem, brokat, odblask).
// PNG do pobrania to sam awers (bez ruchomej folii; w ramce zostaje stala pastelowa tecza).
const KARTA = { w: 750, h: 1050, s: 2 };                           // proporcje karty kolekcjonerskiej 63×88 mm
const KARTA_ART = { x: 48, y: 124, w: 654, h: 400 };               // okno z rowerem (folia CSS uzywa tych samych liczb)
const prost = (x, X, Y, W, H, R) => { x.beginPath(); x.roundRect(X, Y, W, H, R); };
const paski = (x, X, Y, w, h) => {                                 // skosne teczowe paski jak w naglowku strony
  x.save(); x.translate(X, Y); x.transform(1, 0, -0.45, 1, 0, 0);
  ['#d2462e', '#e6a23c', '#f0d75a', '#3fae7a', '#3b7fd1'].forEach((k, i) => { x.fillStyle = k; x.fillRect(i * w, -h, w, h); });
  x.restore();
};
// tekst w jednej linii: zmniejsza font do min, potem ucina z wielokropkiem
function wpasuj(x, t, maxW, wag, px, min, F) {
  for (let p = px; p >= min; p--) { x.font = `${wag} ${p}px ${F}`; if (x.measureText(t).width <= maxW) return t; }
  while (t.length > 1 && x.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

async function rysujKarte() {
  const r = ROWERY[stan.rower], F = getComputedStyle(document.body).fontFamily;
  const font = (wag, px) => `${wag} ${px}px ${F}`;
  const logo = await wczytajObraz('logo.svg?v=2');
  const zrzut = zrzutRoweru(1600);
  const { w: W, h: H, s: S } = KARTA, M = 48, A = KARTA_ART;
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const x = c.getContext('2d'); x.scale(S, S); x.textBaseline = 'alphabetic';

  // ramka: srebro z pastelowa tecza (na zywo przykryta folia CSS)
  let g = x.createLinearGradient(0, 0, W, H);
  ['#ebe8e2', '#c9d8e8', '#e8cfe1', '#f2e6c2', '#cde8d7', '#dcd8d0', '#b5b2ac'].forEach((k, i, a) => g.addColorStop(i / (a.length - 1), k));
  x.fillStyle = g; prost(x, 0, 0, W, H, 36); x.fill();
  x.fillStyle = '#f3f0e9'; prost(x, 22, 22, W - 44, H - 44, 20); x.fill();

  // naglowek: rok nad nazwa, po prawej numer karty
  const [nrKarty, rok] = r.nr.split('·').map(s => s.trim());
  x.fillStyle = '#6e6b66'; x.font = font(700, 15); x.fillText(`BUILD · ${rok ?? ''}`, M, 62);
  x.fillStyle = '#1a1a1c'; x.fillText(wpasuj(x, r.tytul, W - 2 * M - 120, 700, 44, 28, F), M, 104);
  x.textAlign = 'right'; x.fillStyle = '#6e6b66'; x.font = font(700, 13); x.fillText('NR', W - M, 62);
  x.fillStyle = '#b0106e'; x.font = font(700, 40); x.fillText(nrKarty, W - M, 104); x.textAlign = 'left';

  // okno z rowerem: jasne tlo z delikatnymi liniami, zrzut z biezacego widoku
  x.fillStyle = '#b9b3a7'; prost(x, A.x - 6, A.y - 6, A.w + 12, A.h + 12, 10); x.fill();
  x.save(); prost(x, A.x, A.y, A.w, A.h, 6); x.clip();
  g = x.createRadialGradient(A.x + A.w / 2, A.y + A.h * 0.45, 20, A.x + A.w / 2, A.y + A.h / 2, A.w * 0.7);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1eee8'); g.addColorStop(1, '#d9d4ca');   // jasne tlo (papier)
  x.fillStyle = g; x.fillRect(A.x, A.y, A.w, A.h);
  x.fillStyle = 'rgba(0,0,0,.025)'; for (let yy = A.y; yy < A.y + A.h; yy += 4) x.fillRect(A.x, yy, A.w, 1);
  if (zrzut) {
    const p = 22, s = Math.min((A.w - 2 * p) / zrzut.width, (A.h - 2 * p) / zrzut.height), w = zrzut.width * s, h = zrzut.height * s;
    x.imageSmoothingQuality = 'high'; x.drawImage(zrzut, A.x + (A.w - w) / 2, A.y + (A.h - h) / 2, w, h);
  }
  paski(x, A.x + 22, A.y + 30, 10, 14);
  x.restore();

  // wstega pod oknem: podtytul + opis ramy
  const wy = A.y + A.h + 14;
  g = x.createLinearGradient(M, 0, W - M, 0); g.addColorStop(0, '#d4d0c8'); g.addColorStop(0.5, '#ece9e3'); g.addColorStop(1, '#cfcac1');
  x.fillStyle = g; prost(x, M + 20, wy, W - 2 * M - 40, 30, 4); x.fill();
  x.fillStyle = '#3d3b38'; x.textAlign = 'center';
  x.fillText(wpasuj(x, tekst(`${r.pod} · ${r.opis}`), W - 2 * M - 70, 'italic 600', 15, 11, F), W / 2, wy + 21); x.textAlign = 'left';

  // czesci (jak „ataki” na karcie): etykieta grupy + nazwa czesci, font dobierany tak, zeby wszystko weszlo
  // kolory i zebatka dopisane do swojej czesci (krotsza lista): „Deore LX 5-ramienna · srebrny szczotkowany”
  const DOPISZ = { zebatka: 'korba', korbaKolor: 'korba', sztycaKolor: 'siodlo', kierownicaKolor: 'kierownica', mostekKolor: 'mostek' };
  const wiersze = [], wg = {};
  for (const g of GRUPY) {
    if (g.id === 'rower' || !aktywna(g) || stan[g.id] === 'brak') continue;
    const o = g.opcje.find(q => q.id === stan[g.id]), nazwa = tekst(nazwaOpcji(g.id, stan[g.id]));
    const cel = wg[DOPISZ[g.id]];
    if (cel) { cel.nazwa += ' · ' + (g.id === 'zebatka' ? nazwa : nazwa.toLowerCase()); if (o?.kolor) cel.kolor = o.kolor; continue; }
    wg[g.id] = { etykieta: (g.id === 'siodlo' ? 'Siodło / sztyca' : g.tytul).toUpperCase(), nazwa, kolor: o?.kolor };
    wiersze.push(wg[g.id]);
  }
  const Y0 = wy + 58, Y1 = 900, kolN = M + 200, szerN = W - M - kolN, szerE = kolN - M - 34;
  let uklad = null;
  for (let fs = 24; fs >= 13 && !uklad; fs--) {
    const fe = Math.round(fs * 0.74), lista = [];
    let h = 0;
    for (const w of wiersze) {
      x.font = font(700, fs); const ln = zlam(x, w.nazwa, szerN).slice(0, 2);
      x.font = font(700, fe); const le = zlam(x, w.etykieta, szerE).slice(0, 2);
      const wys = Math.max(ln.length * fs * 1.22, le.length * fe * 1.3) + fs * 0.55;
      lista.push({ ...w, ln, le, wys }); h += wys;
    }
    if (h <= Y1 - Y0 || fs === 13) uklad = { fs, fe, lista };
  }
  x.fillStyle = '#1a1a1c'; x.fillRect(M, Y0 - 24, W - 2 * M, 2);
  if (!wiersze.length) {
    x.fillStyle = '#6e6b66'; x.font = font(500, 19); x.fillText('Goła rama — części dobierzesz w konfiguratorze.', M, Y0 + 20);
  } else {
    let y = Y0, reszta = 0;
    for (const w of uklad.lista) {
      if (y + w.wys > Y1 + 6) { reszta++; continue; }
      const fs = uklad.fs, fe = uklad.fe;
      if (w.kolor) { x.fillStyle = w.kolor; x.beginPath(); x.arc(M + 8, y - fe * 0.35, 7, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; x.stroke(); }
      else { x.fillStyle = '#c9c4ba'; x.beginPath(); x.arc(M + 8, y - fe * 0.35, 3, 0, 7); x.fill(); }
      x.fillStyle = '#6e6b66'; x.font = font(700, fe); w.le.forEach((l, j) => x.fillText(l, M + 26, y + j * fe * 1.3));
      x.fillStyle = '#1a1a1c'; x.font = font(700, fs); w.ln.forEach((l, j) => x.fillText(l, kolN, y + j * fs * 1.22));
      y += w.wys;
    }
    if (reszta) { x.fillStyle = '#6e6b66'; x.font = font(600, 14); x.textAlign = 'right'; x.fillText(`+ ${reszta} więcej w specyfikacji PDF`, W - M, Y1 + 4); x.textAlign = 'left'; }
  }

  // stopka: geometria ramy drobnym drukiem, logo, data
  x.fillStyle = '#d9d5cc'; x.fillRect(M, 916, W - 2 * M, 1);
  x.fillStyle = '#6e6b66'; x.font = font(400, 13);
  zlam(x, tekst(r.spec), W - 2 * M).slice(0, 2).forEach((l, j) => x.fillText(l, M, 940 + j * 18));
  paski(x, M + 6, 1002, 9, 16);
  let lx = M + 62;
  if (logo) { const lh = 18, lw = lh * 165.74 / 28.06; x.drawImage(logo, lx, 1002 - lh, lw, lh); lx += lw + 9; }
  x.fillStyle = '#1a1a1c'; x.font = font(700, 18); x.fillText('WORKS', lx, 1001);
  x.fillStyle = '#6e6b66'; x.font = font(500, 14); x.textAlign = 'right';
  x.fillText(`${wiersze.length} części · ${new Date().toLocaleDateString('pl-PL')}`, W - M, 1000); x.textAlign = 'left';
  return c;
}

// brokat: drobne iskry na przezroczystym tle (kafelek CSS)
function teksturaBrokatu() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d');
  for (let i = 0; i < 260; i++) {
    const a = Math.random() ** 3, r = Math.random() < 0.08 ? 1.6 : 0.8;
    x.fillStyle = `rgba(255,255,255,${(0.25 + a * 0.75).toFixed(2)})`;
    x.beginPath(); x.arc(Math.random() * 160, Math.random() * 160, r, 0, 7); x.fill();
  }
  return c.toDataURL('image/png');
}

const elKartaBtn = document.getElementById('karta-btn'), elKartaOkno = document.getElementById('karta-okno');
const elKarta = document.getElementById('karta'), elKartaImg = document.getElementById('karta-img');
const elKartaPng = document.getElementById('karta-png'), elKartaZamknij = document.getElementById('karta-zamknij');
const spokoj = matchMedia('(prefers-reduced-motion: reduce)');
let kartaPlotno = null, kartaUrl = null, kartaCel = null, kartaRaf = 0, kartaPoz = { x: 0.5, y: 0.5, o: 0 };
elKarta.style.setProperty('--brokat', `url(${teksturaBrokatu()})`);

function kartaKlatka(t) {
  // bez wskaznika karta sama lekko sie kolysze (chyba ze system prosi o ograniczenie ruchu)
  const cel = kartaCel ?? (spokoj.matches ? { x: 0.5, y: 0.5, o: 0.2 }
    : { x: 0.5 + 0.22 * Math.sin(t / 1400), y: 0.5 + 0.16 * Math.sin(t / 1100 + 1), o: 0.35 });
  const k = kartaCel ? 0.22 : 0.06;
  for (const q of ['x', 'y', 'o']) { kartaPoz[q] += (cel[q] - kartaPoz[q]) * k; if (!Number.isFinite(kartaPoz[q])) kartaPoz[q] = 0.5; }
  const { x, y, o } = kartaPoz, s = elKarta.style;
  s.setProperty('--mx', (x * 100).toFixed(2) + '%'); s.setProperty('--my', (y * 100).toFixed(2) + '%');
  s.setProperty('--rx', ((0.5 - y) * 22).toFixed(2) + 'deg'); s.setProperty('--ry', ((x - 0.5) * 26).toFixed(2) + 'deg');
  s.setProperty('--o', o.toFixed(3));
  s.setProperty('--d', Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2).toFixed(3));   // odleglosc od srodka (sila brokatu)
  kartaRaf = requestAnimationFrame(kartaKlatka);
}
const kartaWskaznik = e => {
  const b = elKarta.getBoundingClientRect(), c = v => Math.min(1, Math.max(0, v));
  const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
  if (Number.isFinite(x) && Number.isFinite(y)) kartaCel = { x: c(x), y: c(y), o: 1 };   // zdarzenie bez wspolrzednych pomijane
};
elKarta.addEventListener('pointerdown', e => { elKarta.setPointerCapture(e.pointerId); kartaWskaznik(e); });
elKarta.addEventListener('pointermove', kartaWskaznik);
for (const ev of ['pointerleave', 'pointerup', 'pointercancel']) elKarta.addEventListener(ev, e => { if (ev !== 'pointerup' || e.pointerType !== 'mouse') kartaCel = null; });

function zamknijKarte() {
  elKartaOkno.hidden = true; cancelAnimationFrame(kartaRaf); kartaCel = null;
  document.body.classList.remove('bez-przewijania'); elKartaBtn.focus();
}
elKartaBtn.addEventListener('click', async () => {
  if (elKartaBtn.disabled) return;
  zapiszAdres(); elKartaBtn.disabled = true; elKartaBtn.textContent = 'TWORZĘ KARTĘ…';
  try {
    kartaPlotno = await rysujKarte();
    const blob = await new Promise(ok => kartaPlotno.toBlob(ok, 'image/png'));
    if (kartaUrl) URL.revokeObjectURL(kartaUrl);
    kartaUrl = URL.createObjectURL(blob); elKartaImg.src = kartaUrl; await elKartaImg.decode();
    elKartaImg.alt = `Karta kolekcjonerska ${ROWERY[stan.rower].nazwa}`;
    kartaPoz = { x: 0.5, y: 0.5, o: 0 };
    elKartaOkno.hidden = false; document.body.classList.add('bez-przewijania');
    cancelAnimationFrame(kartaRaf); kartaRaf = requestAnimationFrame(kartaKlatka);
    elKartaZamknij.focus();
  } catch (e) { console.error(e); alert('Nie udało się stworzyć karty. Spróbuj ponownie.'); }
  elKartaBtn.disabled = false; elKartaBtn.textContent = 'KARTA KOLEKCJONERSKA';
});
elKartaZamknij.addEventListener('click', zamknijKarte);
elKartaOkno.addEventListener('click', e => { if (e.target === elKartaOkno) zamknijKarte(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !elKartaOkno.hidden) zamknijKarte(); });
elKartaPng.addEventListener('click', () => {
  if (!kartaUrl) return;
  const a = document.createElement('a');
  a.href = kartaUrl; a.download = `BLMZ-WORKS_karta_${ROWERY[stan.rower].nazwa.replace(/\s+/g, '-')}_${new Date().toISOString().slice(0, 10)}.png`;
  document.body.append(a); a.click(); a.remove();
});

addEventListener('hashchange', () => { const s = stanZAdresu(); const geo = ['rower', 'kierownica', 'mostek', 'siodlo', 'korba', 'zebatka'].some(k => s[k] !== stan[k]) || inny(s); stan = s; rysujPanel(); ekran(); geo ? zbuduj() : zastosujKolory(); });

// ------------------------------------------------------------------ widok rozstrzelony (explode)
// Kazda czesc (wezel GLB) odjezdza w swoja strone: kola na boki ramy, opony z obreczy, naped na zewnatrz, siodlo w gore,
// kokpit w gore, chwyty i klamki na boki, hamulce od bossow. Rama zostaje. (three: x przod, y gora, z = prawa strona)
let explode = false, expT = 0;
const elExpl = document.getElementById('explode');
function kierunek(n, c) {
  const bok = Math.sign(c.z) || 1, W = (x, y, z) => new THREE.Vector3(x, y, z);
  if (/^Kolo_przednie/.test(n)) return /opona/.test(n) ? W(0.32, 0, -0.17) : W(0.32, 0, 0);
  if (/^Kolo_tylne/.test(n)) return /opona/.test(n) ? W(-0.32, 0, -0.17) : W(-0.32, 0, 0);
  if (/^Kaseta_/.test(n)) return W(-0.32, 0, 0.14);
  if (/^(Korba|Zebatka|Sruba_tarczy|Lancuch|Apex1|Pedal|Suport_os)/.test(n)) return W(0, -0.05, bok * 0.24);
  if (/^(Sztyca|Siodlo|Odblask)/.test(n)) return W(-0.07, 0.27, 0);
  if (/^Chwyt_/.test(n)) return W(0.06, 0.24, bok * 0.13);
  if (/^Klamka_/.test(n)) return W(0.06, 0.24, bok * 0.07);
  if (/^(Hamulec_przod|Kolanko_przod)/.test(n)) return W(0.15, 0, bok * 0.11);
  if (/^(Hamulec_tyl|Kolanko_tyl)/.test(n)) return W(-0.15, 0, bok * 0.11);
  if (/^(Mostek(?!_(gorny|dolny))|Kierownica|Adapter|Podkladka|Top_cap)/.test(n)) return W(0.06, 0.24, 0);
  return null;
}
function rozstrzel() {
  const k = expT * expT * (3 - 2 * expT);                    // gladki start i koniec
  for (const r of [baza, kokpit, naped, siodlo, oponyB]) {
    if (!r) continue;
    for (const o of r.children) {
      if (!o.userData.exp) {
        const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
        o.userData.exp = { p0: o.position.clone(), d: kierunek(o.name, c) };
      }
      const e = o.userData.exp; if (e.d) o.position.copy(e.p0).addScaledVector(e.d, k);
    }
  }
}
function przyciskExplode() { elExpl.setAttribute('aria-pressed', String(explode)); elExpl.textContent = explode ? 'EXPLODE [ON]' : 'EXPLODE [OFF]'; }
elExpl.addEventListener('click', () => {
  explode = !explode; przyciskExplode();
  // kamera odsuwa sie przy rozstrzeleniu (czesci wychodza poza kadr) i wraca przy skladaniu
  const d = camera.position.clone().sub(controls.target).multiplyScalar(explode ? 1.4 : 1 / 1.4);
  Object.assign(tween, { t: 0, p0: camera.position.clone(), c0: controls.target.clone(), p1: controls.target.clone().add(d), c1: controls.target.clone() });
});


// ------------------------------------------------------------------ odblask Blue Lug: wahadlo na gumce (fizyka)
// Stoper, tasma i trojkat bujaja sie jako calosc wokol gory stopera (2 osie); petla gumki na szynach stoi. Pobudzenie: przeciaganie mysza/palcem oraz ruch siodla (EXPLODE, zmiana czesci).
const G = 9.81, BUJ = { c: 1.1 };                          // tlumienie wahadla
let wah = null;                                            // { grupa, linka, reszta[], L, Lg, ax, az, vx, vz, st, vs, p1, p2, dt1 }
function przygotujOdblask(sd) {
  if (!sd) { wah = null; return; }
  if (sd.userData.wah) { wah = sd.userData.wah; return; }
  // Petla gumki (Odblask_linka) na szynach stoi. Wahadlo: stoper z guzikiem, niebieska tasma i trojkat z szwami,
  // obrot wokol gory stopera (tam gumka wchodzi w stoper).
  const czesci = sd.children.filter(o => /^Odblask_/.test(o.name) && !/^Odblask_linka/.test(o.name));
  const stoper = czesci.filter(o => /^Odblask_stoper/.test(o.name));
  if (!stoper.length) { wah = null; return; }
  sd.updateMatrixWorld(true);
  const bs = new THREE.Box3(), bc = new THREE.Box3();
  stoper.forEach(o => bs.expandByObject(o)); czesci.forEach(o => bc.expandByObject(o));
  const pivot = new THREE.Vector3((bs.min.x + bs.max.x) / 2, bs.max.y, (bs.min.z + bs.max.z) / 2);
  const grupa = new THREE.Group(); grupa.name = 'Odblask_wahadlo'; grupa.position.copy(pivot); sd.add(grupa);
  for (const o of czesci) { o.position.sub(pivot); grupa.add(o); }
  const L = Math.max(0.03, pivot.y - bc.getCenter(new THREE.Vector3()).y);
  // odcinek gumki w stoperze i pod nim (na nim wisi tasma) obraca sie razem z wahadlem; petla na szynach stoi
  const lk = sd.children.find(o => /^Odblask_linka/.test(o.name)), me = lk && (lk.isMesh ? lk : lk.getObjectByProperty('isMesh', true));
  let sznur = null;
  if (me) {
    // pozycje w GLB sa skwantowane (meshopt, int16 znormalizowane) -> zamiana na float, zeby mozna je bylo przesuwac
    const q = me.geometry.attributes.position, f = new Float32Array(q.count * 3);
    for (let k = 0; k < q.count; k++) { f[3 * k] = q.getX(k); f[3 * k + 1] = q.getY(k); f[3 * k + 2] = q.getZ(k); }
    me.geometry.setAttribute('position', new THREE.BufferAttribute(f, 3));
    const pa = me.geometry.attributes.position, pivL = me.worldToLocal(pivot.clone()), orig = Float32Array.from(f), waga = new Float32Array(pa.count);
    const rampa = 0.002 / me.matrixWorld.getMaxScaleOnAxis();     // 2 mm przejscia w jednostkach lokalnych siatki
    for (let k = 0; k < pa.count; k++) waga[k] = Math.min(1, Math.max(0, (pivL.y - orig[3 * k + 1]) / rampa));
    me.frustumCulled = false; sznur = { me, pivL, orig, waga };
  }
  wah = sd.userData.wah = { grupa, sznur, L, ax: 0, az: 0, vx: 0, vz: 0, p1: null, p2: null };
}
function pchnijOdblask(v = 1) { if (wah) { wah.vx += (Math.random() - 0.5) * 3 * v; wah.vz += (Math.random() * 0.5 + 0.5) * 3 * v; } }
let chwyt = null;                                            // przeciaganie: { plaszczyzna }
const ray = new THREE.Raycaster(), mysz = new THREE.Vector2();
function promien(e) {
  const r = canvas.getBoundingClientRect();
  mysz.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mysz, camera);
}
function celPrzeciagania(e) {
  promien(e); const pv = wah.grupa.getWorldPosition(new THREE.Vector3()), q = new THREE.Vector3();
  if (!ray.ray.intersectPlane(chwyt.plaszczyzna, q)) return;
  const d = q.sub(pv);
  const kat = (a) => Math.max(-1.3, Math.min(1.3, a));
  const nx = kat(Math.atan2(-d.z, -d.y)), nz = kat(Math.atan2(d.x, -d.y));
  wah.vx = (nx - wah.ax) * 30; wah.vz = (nz - wah.az) * 30; wah.ax = nx; wah.az = nz;
}
addEventListener('pointerdown', e => {
  if (!wah || !wah.grupa.visible || e.target !== canvas) return;
  promien(e);
  if (!ray.intersectObject(wah.grupa, true).length) return;
  const pv = wah.grupa.getWorldPosition(new THREE.Vector3());
  chwyt = { plaszczyzna: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), pv) };
  controls.enabled = false; canvas.setPointerCapture?.(e.pointerId); e.stopPropagation();
}, true);
addEventListener('pointermove', e => { if (chwyt) celPrzeciagania(e); }, true);
addEventListener('pointerup', () => { if (chwyt) { chwyt = null; controls.enabled = true; } }, true);
canvas.style.touchAction = 'none';
function krokOdblasku(dt) {
  if (!wah) return;
  const pv = wah.grupa.getWorldPosition(new THREE.Vector3());
  let a = new THREE.Vector3();                               // przyspieszenie zaczepu (ruch siodla przy EXPLODE)
  if (wah.p1 && wah.p2 && wah.dt1) a = pv.clone().sub(wah.p1).multiplyScalar(1 / dt).sub(wah.p1.clone().sub(wah.p2).multiplyScalar(1 / wah.dt1)).multiplyScalar(1 / dt);
  wah.p2 = wah.p1; wah.p1 = pv; wah.dt1 = dt;
  a.multiplyScalar(3).clampLength(0, 80);                   // wzmocnione x3, zeby ruch siodla byl wyraznie widoczny
  const n = 6, h = dt / n, L = wah.L;
  for (let i = 0; i < n && !chwyt; i++) {
    wah.vz += (-(G / L) * Math.sin(wah.az) - (a.x / L) * Math.cos(wah.az) - BUJ.c * wah.vz) * h;
    wah.vx += (-(G / L) * Math.sin(wah.ax) + (a.z / L) * Math.cos(wah.ax) - BUJ.c * wah.vx) * h;
    wah.az += wah.vz * h; wah.ax += wah.vx * h;
  }
  wah.grupa.rotation.set(wah.ax, 0, wah.az);
  if (wah.sznur) {
    const { me, pivL, orig: o, waga } = wah.sznur, pa = me.geometry.attributes.position, d = new THREE.Vector3();
    const R = new THREE.Matrix4().makeRotationFromEuler(wah.grupa.rotation);
    for (let k = 0; k < pa.count; k++) {
      const w = waga[k]; if (!w) continue;
      d.set(o[3 * k] - pivL.x, o[3 * k + 1] - pivL.y, o[3 * k + 2] - pivL.z).applyMatrix4(R);
      pa.setXYZ(k, o[3 * k] + (pivL.x + d.x - o[3 * k]) * w, o[3 * k + 1] + (pivL.y + d.y - o[3 * k + 1]) * w, o[3 * k + 2] + (pivL.z + d.z - o[3 * k + 2]) * w);
    }
    pa.needsUpdate = true;
  }
}
const zegar = new THREE.Clock();

// ------------------------------------------------------------------ petla
const ease = t => 1 - Math.pow(1 - t, 3);
renderer.setAnimationLoop(() => {
  if (tween.t < 1) {
    tween.t = Math.min(1, tween.t + 0.045); const k = ease(tween.t);
    camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.c0, tween.c1, k);
  }
  const cel = explode ? 1 : 0;
  if (expT !== cel) { expT = cel > expT ? Math.min(1, expT + 0.03) : Math.max(0, expT - 0.03); rozstrzel(); }
  krokOdblasku(Math.min(1 / 30, zegar.getDelta()));
  controls.update(); cartoon ? outline.render(scene, camera) : renderer.render(scene, camera);
});
resize(); rysujPanel(); ekran(); zbuduj();
window.xbike = { camera, controls, scene, root };          // do debugowania z konsoli
