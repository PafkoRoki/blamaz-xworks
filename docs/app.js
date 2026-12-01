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
  trek: { nazwa: 'Trek 830', opis: '1996, rama 21", widelec +30 mm, 1×9', nr: '001 · 1996', tytul: 'TREK 830', pod: 'MT. TRACK XC',
    spec: 'główka Ø36 · stery 1 1/8″ gwint · sztyca Ø26,6 · BSA 68 · HA 69,0° SA 71,9° · baza 1081',
    domyslne: { kierownica: 'cross', mostek: 'wpuszczany', mostekKolor: 'rama', hamulce: 'xtr', klamki: 'oryginalne', chwyty: 'pomarancz', opony: 'brazowe', siodlo: 'oryginalne', sztycaKolor: 'chrom', korba: 'oryginalny', zebatka: '32', korbaKolor: 'szczotkowany' } },
  terrago: { nazwa: 'Giant Terrago', opis: '~1993, rama 20", 1×9', nr: '002 · ~1993', tytul: 'GIANT TERRAGO', pod: 'CR-MO 4130 · RESTOMOD',
    spec: 'główka Ø33 · stery 1″ gwint · sztyca Ø30,0 · BSA 68 · HA 70,5° SA 73,5° · baza 1052',
    domyslne: { kierownica: 'jaskolka', mostek: 'ahead', mostekKolor: 'czarny', hamulce: 'czarne', klamki: 'oryginalne', chwyty: 'fiolet', opony: 'czarne', siodlo: 'oryginalne', sztycaKolor: 'chrom', korba: 'oryginalny', zebatka: '32', korbaKolor: 'szczotkowany' } },
};
const GRUPY = [
  { id: 'rower', tytul: 'Rama', opcje: Object.entries(ROWERY).map(([id, r]) => ({ id, nazwa: r.nazwa, opis: r.opis, ikona: id === 'trek' ? 'TR' : 'GI', spec: r.spec })) },
  { id: 'kierownica', tytul: 'Kierownica', opcje: [
    { id: 'cross', nazwa: 'Cross z poprzeczką', opis: 'stal chromowana, wymiary założone (zdjęcie bez skali)', ikona: 'X',
      spec: 'szer. 640 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 95 · tył 5° / góra 3° · poprzeczka Ø19' },
    { id: 'miejska', nazwa: 'Miejska gięta', opis: 'srebrna, kształt ze zdjęcia użytkownika', ikona: 'U',
      spec: 'szer. 610 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 18 · końce cofnięte 265' },
    { id: 'jaskolka', nazwa: 'Jaskółka', opis: 'MTB riser z lat 90.', ikona: 'V',
      spec: 'szer. 640 · zacisk Ø25,4 · chwyt Ø22,2 · wznios 65 · tył 8° / góra 3°' },
    { id: 'riser318', nazwa: 'Riser 31,8', opis: 'czarna, Twój model', ikona: '31',
      spec: 'szer. 683 · zacisk Ø31,8 · chwyt Ø22,5 · wznios 40 · końce cofnięte 35 (≈6°)' } ] },
  { id: 'mostek', tytul: 'Mostek', opcje: [
    { id: 'wpuszczany', nazwa: 'Wpuszczany (quill)', opis: 'w stylu ABT, spawany TIG', ikona: 'Q',
      spec: 'wysięg 150 · +6° · trzon Ø25,4 × 180 · zacisk kier. Ø25,4 × 36 · rura wysięgu Ø32' },
    { id: 'ahead', nazwa: 'Ahead + adapter', opis: 'adapter z gwintowanego widelca, nakładka na 4 śruby', ikona: 'A',
      spec: 'wysięg 100 · +7° · zacisk sterów Ø28,6 × 36 · zacisk kier. Ø25,4 × 40 · adapter: trzon Ø22,2 · podkładki 10+5+5' },
    { id: 'ahead318', nazwa: 'Ahead 31,8 + adapter', opis: 'Twój model z top capem', ikona: '31',
      spec: 'wysięg 87 · −5° · zacisk sterów Ø28,6 × 40 · zacisk kier. Ø31,8 × 45 · top cap Ø32,6 · podkładki 10+5+5' } ] },
  { id: 'mostekKolor', tytul: 'Kolor mostka', opcje: [
    { id: 'rama', nazwa: 'W kolorze ramy', opis: 'lakierowany razem z ramą', kolor: null },
    { id: 'srebrny', nazwa: 'Srebrny', opis: 'satynowane aluminium', kolor: '#c9cbcf' },
    { id: 'czarny', nazwa: 'Czarny', opis: 'anodowany mat', kolor: '#1b1b1d' } ] },
  { id: 'hamulce', tytul: 'Hamulce V-brake', opcje: [
    { id: 'xtr', nazwa: 'Szare „XTR”', opis: 'satynowe alu jak Shimano M950', kolor: '#7c7f86', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'anodowane', kolor: '#18181a', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3', spec: 'V-brake na bossach Ø8 · klamki: obejma Ø22,2' } ] },
  { id: 'klamki', tytul: 'Klamki hamulcowe', opcje: [
    { id: 'oryginalne', nazwa: 'Czarne ze srebrną dźwignią', opis: 'korpus anodowany, dźwignia polerowane alu', ikona: 'K',
      spec: 'obejma Ø22,2 · dźwignia 2-palcowa' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'korpus i dźwignia, lustrzany połysk', kolor: '#eef0f3',
      spec: 'obejma Ø22,2 · dźwignia 2-palcowa' } ] },
  { id: 'chwyty', tytul: 'Chwyty lock-on', opcje: [
    { id: 'pomarancz', nazwa: 'Pomarańczowe', opis: 'kolor obrysu naklejek Treka', kolor: '#c8743f', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'fiolet', nazwa: 'Fioletowe', opis: 'jak pociągnięcia lakieru Terrago', kolor: '#5c2bc0', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'guma mat', kolor: '#1a1a1a', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' },
    { id: 'przezroczyste', nazwa: 'Półprzezroczyste', opis: 'fioletowy żel', kolor: '#a88ff0', spec: 'dł. 135 · Ø34 · na kierownicę Ø22,2 · obejma 12' } ] },
  { id: 'opony', tytul: 'Opony Billy Bonkers 26×2.1', opcje: [
    { id: 'brazowe', nazwa: 'Brązowy bok', opis: 'skinwall', kolor: '#8a5a3a', spec: '26×2.1 (54-559) · Ø koła 667' },
    { id: 'czarne', nazwa: 'Czarny bok', opis: 'blackwall, srebrne napisy', kolor: '#151515', spec: '26×2.1 (54-559) · Ø koła 667' } ] },
  { id: 'siodlo', tytul: 'Siodło i sztyca', opcje: [
    { id: 'oryginalne', nazwa: 'Klasyczne', opis: 'sztyca alu z jarzmem, odblask Blue Lug pod siodłem', ikona: 'S',
      spec: { trek: 'siodło dł. 275 · szyny Ø7, rozstaw 43 · sztyca Ø26,6, wsunięta 130', terrago: 'siodło dł. 275 · szyny Ø7, rozstaw 43 · sztyca Ø30,0, wsunięta 103' } },
    { id: 'nowe', nazwa: 'Sportowe z wycięciem', opis: 'Twój model, sztyca z setbackiem, bez odblasku', ikona: 'S2',
      spec: { trek: 'siodło 278 × 130 · sztyca 31,6 → Ø26,6 (rama), dł. 354', terrago: 'siodło 278 × 130 · sztyca 31,6 → Ø30,0 (rama), dł. 354' } },
    { id: 'wygodne', nazwa: 'Komfortowe na sprężynach', opis: 'elastomery, klasyczne jarzemko na świecę', ikona: 'K',
      spec: { trek: 'siodło 241 × 160 · świeca Ø22,2, dł. 251 · tulejka 22,2 → Ø26,6 (rama) · jarzemko obrócone o 18°',
              terrago: 'siodło 241 × 160 · świeca Ø22,2, dł. 252 · tulejka 22,2 → Ø30,0 (rama) · jarzemko obrócone o 16,5°' } } ] },
  { id: 'sztycaKolor', tytul: 'Kolor sztycy', opcje: [
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3' },
    { id: 'szczotkowany', nazwa: 'Srebrny szczotkowany', opis: 'satyna', kolor: '#c4c7cc' },
    { id: 'czarna', nazwa: 'Czarna anoda', opis: 'satynowa', kolor: '#151517' } ] },
  { id: 'korba', tytul: 'Korba', opcje: [
    { id: 'oryginalny', nazwa: 'Deore LX 5-ramienna', opis: 'zębatka 36T narrow-wide', ikona: 'LX',
      spec: 'korby 175 · BCD 94/56 · kwadrat, oś 132,5 (BSA 68) · Q-factor 180 · łańcuch 108 og.' },
    { id: 'nowy', nazwa: '4-śrubowa na kwadrat', opis: 'Twój model, zębatka do wyboru niżej', ikona: '104',
      spec: 'korby 175 · BCD 104/64 · kwadrat (BSA 68) · Q-factor ok. 177' } ] },
  { id: 'zebatka', tytul: 'Zębatka (korba 4-śrubowa)', tylkoGdy: ['korba', 'nowy'], opcje: [
    { id: '32', nazwa: '32T', opis: 'narrow-wide, 4 śruby', ikona: '32', spec: { trek: 'Ø zewn. 137 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 106 og. · ponad 6 do widełki', terrago: 'Ø zewn. 137 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 104 og. · ponad 6 do widełki' } },
    { id: '34', nazwa: '34T', opis: 'narrow-wide, 4 śruby', ikona: '34', spec: { trek: 'Ø zewn. 145 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 106 og. · 3,7 do widełki', terrago: 'Ø zewn. 145 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 106 og. · 3,7 do widełki' } },
    { id: '36', nazwa: '36T', opis: 'narrow-wide, 4 śruby', ikona: '36', spec: { trek: 'Ø zewn. 154 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 108 og. · 3,2 do widełki', terrago: 'Ø zewn. 154 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 106 og. · 3,1 do widełki' } },
    { id: '38', nazwa: '38T', opis: 'narrow-wide, 4 śruby · najciaśniej przy widełce', ikona: '38', spec: { trek: 'Ø zewn. 162 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 108 og. · 2,6 do widełki', terrago: 'Ø zewn. 162 · zęby 3,6 / 2,0 (narrow-wide) · BCD 104 · linia łańcucha 48,7 · łańcuch 108 og. · 2,6 do widełki' } } ] },
  { id: 'korbaKolor', tytul: 'Kolor korby', opcje: [
    { id: 'czarna', nazwa: 'Czarna anoda', opis: 'satynowa', kolor: '#151517' },
    { id: 'chrom', nazwa: 'Srebrny chrom', opis: 'lustrzany połysk', kolor: '#eef0f3' },
    { id: 'szczotkowany', nazwa: 'Srebrny szczotkowany', opis: 'satyna, jak Deore LX', kolor: '#c4c7cc' },
    { id: 'xtr', nazwa: 'Szary „XTR”', opis: 'jak Shimano M950', kolor: '#7c7f86' } ] },
];
// kierownica 31,8 i mostek 31,8 tylko razem (inne kierownice maja zacisk 25,4)
const PARA_318 = { kierownica: ['riser318', 'mostek', 'ahead318'], mostek: ['ahead318', 'kierownica', 'riser318'] };
const nazwaOpcji = (g, o) => GRUPY.find(x => x.id === g).opcje.find(x => x.id === o)?.nazwa ?? o;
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
  if ((s.kierownica === 'riser318') !== (s.mostek === 'ahead318')) { s.kierownica = 'riser318'; s.mostek = 'ahead318'; }   // para 31,8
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
let baza = null, kokpit = null, naped = null, siodlo = null;

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// ------------------------------------------------------------------ ladowanie (z pamiecia podreczna)
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const WERSJA_MODELI = 7;                                   // podbij po zmianie modeli (omija pamiec podreczna przegladarki)
const cache = new Map(), wLocie = new Map();
const elLoader = document.getElementById('loader'), elTxt = document.getElementById('loadtxt');
const elPct = document.getElementById('loadpct'), elBar = document.getElementById('loadbar');
function pokazPostep(f) { const p = Math.round(Math.min(1, f) * 100); elPct.textContent = p; elBar.style.setProperty('--p', p + '%'); }
// onp(ulamek 0..1) - postep pobierania jednego pliku
function wczytaj(url, onp) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  if (wLocie.has(url)) return wLocie.get(url);
  const p = new Promise((ok, err) => loader.load(url + '?v=' + WERSJA_MODELI, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    cache.set(url, g.scene); wLocie.delete(url); ok(g.scene);
  }, e => { if (onp && e.total) onp(e.loaded / e.total); }, err));
  wLocie.set(url, p); return p;
}
const texLoader = new THREE.TextureLoader();
const tekstura = url => { const t = texLoader.load(url); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const TEX_OPON = { brazowe: tekstura('tekstury/opona_brazowa.webp?v=2'), czarne: tekstura('tekstury/opona_czarna.webp?v=2') };

// ------------------------------------------------------------------ materialy wariantow
const std = (kolor, metal, rough, extra = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(kolor), metalness: metal, roughness: rough, ...extra });
const MAT = {
  chwyty: {
    pomarancz: std('#c8743f', 0, 0.62), fiolet: std('#5c2bc0', 0, 0.62), czarne: std('#1a1a1a', 0, 0.7),
    przezroczyste: new THREE.MeshPhysicalMaterial({ color: '#b9a3ff', metalness: 0, roughness: 0.3, transmission: 0.7, thickness: 0.02, ior: 1.45 }),
  },
  hamulce: { xtr: std('#7c7f86', 1, 0.42), czarne: std('#141416', 0.5, 0.48), chrom: std('#f2f4f7', 1, 0.04) },
  klamkiChrom: std('#f2f4f7', 1, 0.04),
  mostek: { srebrny: std('#cfd1d5', 1, 0.26), czarny: std('#141416', 0.5, 0.48) },
  korba: { czarna: std('#141416', 0.55, 0.4), chrom: std('#f2f4f7', 1, 0.04), szczotkowany: std('#cfd2d7', 1, 0.33), xtr: std('#7c7f86', 1, 0.42) },
  sztyca: { chrom: std('#f2f4f7', 1, 0.04), szczotkowany: std('#cfd2d7', 1, 0.33), czarna: std('#141416', 0.55, 0.4) },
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

function materialRamy() {
  // lakier ramy z bazy (Trek: srebrny szampan; Terrago: atlas pociagniec pedzla -> bez tekstury, czarny polysk)
  let m = null;
  baza?.traverse(o => { if (!m && o.isMesh && nazwaObiektu(o).startsWith('Rura_gorna')) m = o.userData.matStd ?? o.material; });
  if (!m) return MAT.mostek.srebrny;
  if (!m.map) return m;
  return std('#111014', 0.1, 0.28);
}

function zastosujKolory() {
  if (kokpit) kokpit.traverse(o => {
    if (!o.isMesh) return;
    const n = nazwaObiektu(o), mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (czyChwyt(n)) o.material = MAT.chwyty[stan.chwyty];
    else if (/^Klamka_[LP]_(korpus|dzwignia)$/.test(n)) {
      o.userData.matPierw ??= (o.material.isMeshToonMaterial ? o.userData.matStd : o.material);   // oryginal z modelu
      o.material = stan.klamki === 'chrom' ? MAT.klamkiChrom : o.userData.matPierw;
    }
    else if (mn === 'Hamulec_XTR_szary') o.material = MAT.hamulce[stan.hamulce];
    else if (czyMostek(n)) o.material = stan.mostekKolor === 'rama' ? materialRamy() : MAT.mostek[stan.mostekKolor];
  });
  if (naped) naped.traverse(o => { if (o.isMesh && czyKorba(nazwaObiektu(o))) o.material = MAT.korba[stan.korbaKolor]; });
  if (siodlo) siodlo.traverse(o => { if (o.isMesh && czySztyca(nazwaObiektu(o))) o.material = MAT.sztyca[stan.sztycaKolor]; });
  root.traverse(o => { if (o.isMesh && czySruba(nazwaObiektu(o))) o.material = MAT.sruby; });
  stylModelu();
  if (baza) baza.traverse(o => {
    if (!o.isMesh) return;
    const mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (mn === 'Guma_bok_zdjecie' || mn === 'Guma_bok_czarna') {
      const m = o.userData.matOpony ?? (o.userData.matOpony = new THREE.MeshStandardMaterial({ metalness: 0 }));
      m.map = TEX_OPON[stan.opony]; m.roughness = stan.opony === 'czarne' ? 0.8 : 0.72; m.needsUpdate = true;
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
    const pliki = [`modele/baza_${stan.rower}.glb`, `modele/kokpit_${stan.rower}_${stan.kierownica}_${stan.mostek}.glb`,
                   `modele/siodlo_${stan.rower}_${stan.siodlo}.glb`, `modele/${plikNapedu()}.glb`];
    const post = pliki.map(u => cache.has(u) ? 1 : 0);
    const odswiez = () => { if (nr === ladowanie) pokazPostep(post.reduce((a, b) => a + b, 0) / post.length); };
    if (post.some(x => x < 1)) { elTxt.textContent = 'ŁADOWANIE'; odswiez(); elLoader.classList.remove('hidden'); stage.classList.add('laduje'); }
    const [b, k, sd, np] = await Promise.all(pliki.map((u, i) =>
      wczytaj(u, f => { post[i] = f; odswiez(); }).then(x => { post[i] = 1; odswiez(); return x; })));
    if (nr !== ladowanie) return;
    root.clear(); root.add(b, k, sd, np); baza = b; kokpit = k; naped = np; siodlo = sd;
    zastosujKolory();
    if (pierwszy) { ustawWidok('34', false); pierwszy = false; }
    ground.position.y = new THREE.Box3().setFromObject(b).min.y + 0.0005;
  } catch (e) {
    elTxt.textContent = 'BŁĄD ŁADOWANIA'; console.error(e); return;
  } finally { if (nr === ladowanie) ustawPrzyciski(false); }
  elLoader.classList.add('hidden'); stage.classList.remove('laduje');
  // dociagnij w tle pozostale kokpity tego roweru
  const reszta = [];
  for (const g of ['cross', 'miejska', 'jaskolka']) for (const m of ['wpuszczany', 'ahead']) reszta.push(`kokpit_${stan.rower}_${g}_${m}`);
  reszta.push(`kokpit_${stan.rower}_riser318_ahead318`, `siodlo_${stan.rower}_oryginalne`, `siodlo_${stan.rower}_nowe`, `siodlo_${stan.rower}_wygodne`,
              `naped_${stan.rower}_oryginalny`, ...['32', '34', '36', '38'].map(z => `naped_${stan.rower}_nowy${z}`));
  for (const n of reszta) setTimeout(() => wczytaj(`modele/${n}.glb`).catch(() => {}), 1500);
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
  else if (v === 'kokpit') {
    // kokpit zawiera tez tylny V-brake -> celuj w sama kierownice
    const kier = kokpit.getObjectByName('Kierownica') ?? kokpit;
    cel = new THREE.Box3().setFromObject(kier).getCenter(new THREE.Vector3());
    poz = cel.clone().add(new THREE.Vector3(-0.75, 0.45, 0.55));
  } else poz = c.clone().add(new THREE.Vector3(R * 0.95, R * 0.28, R * 1.15));
  if (!anim) { camera.position.copy(poz); controls.target.copy(cel); controls.update(); return; }
  Object.assign(tween, { t: 0, p0: camera.position.clone(), c0: controls.target.clone(), p1: poz, c1: cel });
}
document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.views button').forEach(x => x.classList.toggle('on', x === b)); ustawWidok(b.dataset.view);
}));
document.querySelector('.views button[data-view="34"]').classList.add('on');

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
function rysujPanel() {
  elGroups.innerHTML = '';
  for (const g of GRUPY) {
    const d = document.createElement('div'); d.className = 'group';
    const off = g.tylkoGdy && stan[g.tylkoGdy[0]] !== g.tylkoGdy[1];
    if (off) d.classList.add('off');
    d.innerHTML = `<h3>${g.tytul}</h3><div class="opts"></div>`;
    for (const o of g.opcje) {
      const b = document.createElement('button'); b.className = 'opt'; b.type = 'button';
      b.setAttribute('aria-pressed', String(stan[g.id] === o.id));
      const sw = o.kolor ? `<span class="sw" style="background:${o.kolor}"></span>`
        : `<span class="sw icon">${o.ikona ?? (g.id === 'mostekKolor' ? 'R' : '')}</span>`;
      const sp = specOpcji(o);
      b.innerHTML = `${sw}<span><b>${o.nazwa}</b><small>${o.opis}</small>${sp ? `<span class="spec">${sp}</span>` : ''}</span>`;
      if (off) b.disabled = true;
      b.addEventListener('click', () => wybierz(g.id, o.id));
      d.querySelector('.opts').append(b);
    }
    elGroups.append(d);
  }
  elSum.innerHTML = GRUPY.filter(g => !(g.tylkoGdy && stan[g.tylkoGdy[0]] !== g.tylkoGdy[1])).map(g => {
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
    const para = PARA_318[g];
    if (para && v === para[0]) stan[para[1]] = para[2];                                   // 31,8 -> druga czesc tez 31,8
    else if (para && stare === para[0]) {                                                  // wyjscie z 31,8
      const dom = ROWERY[stan.rower].domyslne[para[1]];
      stan[para[1]] = dom === para[2] ? GRUPY.find(x => x.id === para[1]).opcje[0].id : dom;
    }
  }
  zapiszAdres(); rysujPanel(); ekran();
  if (['rower', 'kierownica', 'mostek', 'siodlo', 'korba', 'zebatka'].includes(g)) zbuduj(); else zastosujKolory();
}
document.getElementById('share').addEventListener('click', async e => {
  zapiszAdres();
  try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'SKOPIOWANO ✓'; }
  catch { e.target.textContent = 'SKOPIUJ ADRES Z PASKA'; }
  setTimeout(() => { e.target.textContent = 'KOPIUJ LINK DO KONFIGURACJI'; }, 1800);
});
addEventListener('hashchange', () => { const s = stanZAdresu(); const geo = ['rower', 'kierownica', 'mostek', 'siodlo', 'korba', 'zebatka'].some(k => s[k] !== stan[k]); stan = s; rysujPanel(); ekran(); geo ? zbuduj() : zastosujKolory(); });

// ------------------------------------------------------------------ petla
const ease = t => 1 - Math.pow(1 - t, 3);
renderer.setAnimationLoop(() => {
  if (tween.t < 1) {
    tween.t = Math.min(1, tween.t + 0.045); const k = ease(tween.t);
    camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.c0, tween.c1, k);
  }
  controls.update(); cartoon ? outline.render(scene, camera) : renderer.render(scene, camera);
});
resize(); rysujPanel(); ekran(); zbuduj();
window.xbike = { camera, controls, scene, root };          // do debugowania z konsoli
