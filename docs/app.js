// xBike Builder - konfigurator 3D (three.js, bez kroku budowania).
// Modele: modele/baza_<rower>.glb (rower bez kokpitu) + modele/kokpit_<rower>_<kierownica>_<mostek>.glb.
// Kolory (chwyty, hamulce, mostek, opony) podmieniane na stronie po nazwach obiektow/materialow.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// ------------------------------------------------------------------ katalog opcji
const ROWERY = {
  trek: { nazwa: 'Trek 830 restomod', opis: '1996, rama 21", widelec +30 mm, 1×9',
    domyslne: { kierownica: 'cross', mostek: 'wpuszczany', mostekKolor: 'rama', hamulce: 'xtr', chwyty: 'pomarancz', opony: 'brazowe' } },
  terrago: { nazwa: 'Giant Terrago', opis: '~1993, rama 20", 1×9',
    domyslne: { kierownica: 'jaskolka', mostek: 'ahead', mostekKolor: 'czarny', hamulce: 'czarne', chwyty: 'fiolet', opony: 'czarne' } },
};
const GRUPY = [
  { id: 'rower', tytul: 'Rama', opcje: Object.entries(ROWERY).map(([id, r]) => ({ id, nazwa: r.nazwa, opis: r.opis, ikona: id === 'trek' ? 'TR' : 'GI' })) },
  { id: 'kierownica', tytul: 'Kierownica', opcje: [
    { id: 'cross', nazwa: 'Cross z poprzeczką', opis: 'chrom, 640 mm, wznios 95 (zał.)', ikona: 'X' },
    { id: 'miejska', nazwa: 'Miejska gięta', opis: '610 mm, końce cofnięte 265 mm', ikona: 'U' },
    { id: 'jaskolka', nazwa: 'Jaskółka', opis: '640 mm, wznios 65, 8° do tyłu', ikona: 'V' } ] },
  { id: 'mostek', tytul: 'Mostek', opcje: [
    { id: 'wpuszczany', nazwa: 'Wpuszczany (quill)', opis: 'w stylu ABT, 150 mm, 6°', ikona: 'Q' },
    { id: 'ahead', nazwa: 'Ahead + adapter', opis: '100 mm, +7°, podkładki 20 mm', ikona: 'A' } ] },
  { id: 'mostekKolor', tytul: 'Kolor mostka', opcje: [
    { id: 'rama', nazwa: 'W kolorze ramy', opis: 'lakierowany razem z ramą', kolor: null },
    { id: 'srebrny', nazwa: 'Srebrny', opis: 'satynowane aluminium', kolor: '#c9cbcf' },
    { id: 'czarny', nazwa: 'Czarny', opis: 'anodowany mat', kolor: '#1b1b1d' } ] },
  { id: 'hamulce', tytul: 'Hamulce V-brake', opcje: [
    { id: 'xtr', nazwa: 'Szare „XTR”', opis: 'satynowe alu jak Shimano M950', kolor: '#7c7f86' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'anodowane', kolor: '#18181a' } ] },
  { id: 'chwyty', tytul: 'Chwyty lock-on', opcje: [
    { id: 'pomarancz', nazwa: 'Pomarańczowe', opis: 'kolor obrysu naklejek Treka', kolor: '#c8743f' },
    { id: 'fiolet', nazwa: 'Fioletowe', opis: 'jak pociągnięcia lakieru Terrago', kolor: '#5c2bc0' },
    { id: 'czarne', nazwa: 'Czarne', opis: 'guma mat', kolor: '#1a1a1a' },
    { id: 'przezroczyste', nazwa: 'Półprzezroczyste', opis: 'fioletowy żel', kolor: '#a88ff0' } ] },
  { id: 'opony', tytul: 'Opony Billy Bonkers 26×2.1', opcje: [
    { id: 'brazowe', nazwa: 'Brązowy bok', opis: 'skinwall', kolor: '#8a5a3a' },
    { id: 'czarne', nazwa: 'Czarny bok', opis: 'blackwall, srebrne napisy', kolor: '#151515' } ] },
];
const nazwaOpcji = (g, o) => GRUPY.find(x => x.id === g).opcje.find(x => x.id === o)?.nazwa ?? o;

// stan z adresu (#rower=trek&kierownica=cross...) albo domyslny
function stanZAdresu() {
  const p = new URLSearchParams(location.hash.slice(1));
  const rower = ROWERY[p.get('rower')] ? p.get('rower') : 'trek';
  const s = { rower, ...ROWERY[rower].domyslne };
  for (const g of GRUPY) { const v = p.get(g.id); if (v && g.opcje.some(o => o.id === v)) s[g.id] = v; }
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
const ground = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const root = new THREE.Group(); scene.add(root);
let baza = null, kokpit = null;

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// ------------------------------------------------------------------ ladowanie (z pamiecia podreczna)
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map(), wLocie = new Map();
const elLoader = document.getElementById('loader'), elProg = document.getElementById('prog'), elTxt = document.getElementById('loadtxt');
function wczytaj(url, napis, cicho = false) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  if (wLocie.has(url)) return wLocie.get(url);
  if (!cicho) { elLoader.classList.remove('hidden'); elTxt.textContent = napis; elProg.style.width = '0%'; }
  const p = new Promise((ok, err) => loader.load(url, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    cache.set(url, g.scene); wLocie.delete(url); ok(g.scene);
  }, e => { if (!cicho && e.total) elProg.style.width = (100 * e.loaded / e.total).toFixed(0) + '%'; }, err));
  wLocie.set(url, p); return p;
}
const texLoader = new THREE.TextureLoader();
const tekstura = url => { const t = texLoader.load(url); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const TEX_OPON = { brazowe: tekstura('tekstury/opona_brazowa.webp'), czarne: tekstura('tekstury/opona_czarna.webp') };

// ------------------------------------------------------------------ materialy wariantow
const std = (kolor, metal, rough, extra = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(kolor), metalness: metal, roughness: rough, ...extra });
const MAT = {
  chwyty: {
    pomarancz: std('#c8743f', 0, 0.62), fiolet: std('#5c2bc0', 0, 0.62), czarne: std('#1a1a1a', 0, 0.7),
    przezroczyste: new THREE.MeshPhysicalMaterial({ color: '#b9a3ff', metalness: 0, roughness: 0.3, transmission: 0.7, thickness: 0.02, ior: 1.45 }),
  },
  hamulce: { xtr: std('#7c7f86', 1, 0.42), czarne: std('#141416', 0.5, 0.48) },
  mostek: { srebrny: std('#cfd1d5', 1, 0.26), czarny: std('#141416', 0.5, 0.48) },
};
const czyMostek = n => /^Mostek(_nakladka|_spoina|_klin)?/.test(n) && !/sruba|nakretka|zaslepka/.test(n);
const czyChwyt = n => /^Chwyt_[LP]$/.test(n);
const nazwaObiektu = o => (o.isMesh && o.parent && !o.parent.isScene && o.parent.name && o.name.startsWith(o.parent.name)) ? o.parent.name : o.name;

function materialRamy() {
  // lakier ramy z bazy (Trek: srebrny szampan; Terrago: atlas pociagniec pedzla -> bez tekstury, czarny polysk)
  let m = null;
  baza?.traverse(o => { if (!m && o.isMesh && nazwaObiektu(o).startsWith('Rura_gorna')) m = o.material; });
  if (!m) return MAT.mostek.srebrny;
  if (!m.map) return m;
  return std('#111014', 0.1, 0.28);
}

function zastosujKolory() {
  if (kokpit) kokpit.traverse(o => {
    if (!o.isMesh) return;
    const n = nazwaObiektu(o), mn = o.userData.matOrig ?? (o.userData.matOrig = o.material.name);
    if (czyChwyt(n)) o.material = MAT.chwyty[stan.chwyty];
    else if (mn === 'Hamulec_XTR_szary') o.material = MAT.hamulce[stan.hamulce];
    else if (czyMostek(n)) o.material = stan.mostekKolor === 'rama' ? materialRamy() : MAT.mostek[stan.mostekKolor];
  });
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
async function zbuduj() {
  const nr = ++ladowanie;
  ustawPrzyciski(true);
  try {
    const [b, k] = await Promise.all([
      wczytaj(`modele/baza_${stan.rower}.glb`, 'Ładowanie ramy…'),
      wczytaj(`modele/kokpit_${stan.rower}_${stan.kierownica}_${stan.mostek}.glb`, 'Ładowanie kokpitu…'),
    ]);
    if (nr !== ladowanie) return;
    root.clear(); root.add(b, k); baza = b; kokpit = k;
    zastosujKolory();
    if (pierwszy) { ustawWidok('34', false); pierwszy = false; }
    ground.position.y = new THREE.Box3().setFromObject(b).min.y + 0.0005;
  } catch (e) {
    elTxt.textContent = 'Nie udało się wczytać modelu: ' + e.message; console.error(e); return;
  } finally { if (nr === ladowanie) ustawPrzyciski(false); }
  elLoader.classList.add('hidden');
  // dociagnij w tle pozostale kokpity tego roweru
  for (const g of ['cross', 'miejska', 'jaskolka']) for (const m of ['wpuszczany', 'ahead'])
    setTimeout(() => wczytaj(`modele/kokpit_${stan.rower}_${g}_${m}.glb`, '', true).catch(() => {}), 1500);
}

// ------------------------------------------------------------------ kamera
const tween = { t: 1 };
function ustawWidok(v, anim = true) {
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  // waski (pionowy) kadr: odsun kamere, zeby caly rower miescil sie w szerokosci
  const R = Math.max(s.x, s.y) * 1.25 * Math.max(1, 1.45 / camera.aspect);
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
document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => ustawWidok(b.dataset.view)));

// ------------------------------------------------------------------ panel
const elGroups = document.getElementById('groups'), elSum = document.getElementById('summary');
function rysujPanel() {
  elGroups.innerHTML = '';
  for (const g of GRUPY) {
    const d = document.createElement('div'); d.className = 'group';
    d.innerHTML = `<h3>${g.tytul}</h3><div class="opts"></div>`;
    for (const o of g.opcje) {
      const b = document.createElement('button'); b.className = 'opt'; b.type = 'button';
      b.setAttribute('aria-pressed', String(stan[g.id] === o.id));
      const sw = o.kolor ? `<span class="sw" style="background:${o.kolor}"></span>`
        : `<span class="sw icon">${o.ikona ?? (g.id === 'mostekKolor' ? 'R' : '')}</span>`;
      b.innerHTML = `${sw}<span><b>${o.nazwa}</b><small>${o.opis}</small></span>`;
      b.addEventListener('click', () => wybierz(g.id, o.id));
      d.querySelector('.opts').append(b);
    }
    elGroups.append(d);
  }
  elSum.innerHTML = GRUPY.map(g => `<li><span>${g.tytul}</span><span>${nazwaOpcji(g.id, stan[g.id])}</span></li>`).join('');
}
function ustawPrzyciski(blok) {
  elGroups.querySelectorAll('.opt').forEach(b => { b.disabled = blok; });
}
function zapiszAdres() {
  history.replaceState(null, '', '#' + new URLSearchParams(stan).toString());
}
function wybierz(g, v) {
  if (stan[g] === v) return;
  if (g === 'rower') stan = { rower: v, ...ROWERY[v].domyslne };
  else stan[g] = v;
  zapiszAdres(); rysujPanel();
  if (['rower', 'kierownica', 'mostek'].includes(g)) zbuduj(); else zastosujKolory();
}
document.getElementById('share').addEventListener('click', async e => {
  zapiszAdres();
  try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Skopiowano link'; }
  catch { e.target.textContent = 'Skopiuj adres z paska'; }
  setTimeout(() => { e.target.textContent = 'Kopiuj link do tej konfiguracji'; }, 1800);
});
addEventListener('hashchange', () => { const s = stanZAdresu(); const geo = ['rower', 'kierownica', 'mostek'].some(k => s[k] !== stan[k]); stan = s; rysujPanel(); geo ? zbuduj() : zastosujKolory(); });

// ------------------------------------------------------------------ petla
const ease = t => 1 - Math.pow(1 - t, 3);
renderer.setAnimationLoop(() => {
  if (tween.t < 1) {
    tween.t = Math.min(1, tween.t + 0.045); const k = ease(tween.t);
    camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.c0, tween.c1, k);
  }
  controls.update(); renderer.render(scene, camera);
});
resize(); rysujPanel(); zbuduj();
