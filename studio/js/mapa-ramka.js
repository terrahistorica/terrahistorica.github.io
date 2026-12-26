// Studio – prawdziwa mapa projektu w ramce widoku „Mapa lat” (strona studio/mapa.html).
//
// Ten plik wczytuje index.html wybranej mapy (?mapa=…) i uruchamia go tutaj: te same style, ten sam silnik
// (wspolne/silnik.js + wspolne/atlas.js) i te same ustawienia – wygląd i przyciski są 1:1 jak na mapie.
// Pliki mapy NIE są zmieniane: studio tylko „opakowuje” jej uruchomienie:
//   • przełącznik map w nagłówku prowadzi do tej samej ramki z inną mapą (zamiast do strony mapy),
//   • przycisk „Edytor” na dolnym pasku otwiera edytor studia (punkty i rysunki robocze zapisywane w plikach
//     studio/punkty, studio/rysunki, studio/szkice – na mapę trafiają po „➡ Przenieś na mapę”),
//   • na dolnym pasku jest dodatkowy przycisk „Notatki” (notatki bieżącego roku w półprzezroczystym okienku).
// Studio (strona nadrzędna) udostępnia usługi w window.studioUslugi, ramka – w window.studioMapa.

import { utworzDane, wpisPanstwa, PLIK_PANSTW, sciezkaRoku } from './dane-mapy.js';
import { utworzPunkty } from './punkty.js';
import { utworzRysunki, mapaKrajow, lataGeo, czesciObszaru, naWielokaty } from './rysunki.js';
import { utworzKronike, przygotujScenariusz } from '../../wspolne/kronika/kronika.js';
import { podlaczOknoUstawien, ustawienie } from '../../wspolne/kronika/kronika-ustawienia.js';
import { utworzEdytorKronik, FOLDERY_PUBLIKACJI } from './kronika-edytor.js';
import { plikiFolderu, czytajJsonZ } from './pliki-studia.js';
import { esc } from './pomocnicze.js';
import { utworzWidokSerii } from './kronika-seria.js';
import { ik } from './kronika-ikony.js';
import { PLIK_SERII, przygotujSerie, rozdzialKroniki, tylkoWSerii, zNastepnym, nazwaRozdzialu, htmlSerii, htmlRozdzialow } from '../../wspolne/kronika/kronika-serie.js';
import { uchwytZeSciezki } from './folder.js';

const MAPY = ['mapa-historyczna', 'mapa-historyczno-gospodarcza', 'mapa-geograficzna'];
const KLUCZ_STANU = 'studio:mapa';
const parametr = new URLSearchParams(location.search).get('mapa');
const klucz = MAPY.includes(parametr) ? parametr : MAPY[0];
const KORZEN_WWW = new URL('../../', import.meta.url);               // folder projektu na serwerze (Live Server)
const ADRES_MAPY = new URL(`${klucz}/index.html`, KORZEN_WWW);
const ADRES_RAMKI = new URL('../mapa.html', import.meta.url);
const adresRamki = k => `${ADRES_RAMKI.href}?mapa=${encodeURIComponent(k)}`;

const uslugi = (() => { try { return window.parent !== window ? window.parent.studioUslugi ?? null : null; } catch { return null; } })();
const $ = id => document.getElementById(id);

// ikony w stylu atlasu (te same linie co w wspolne/atlas.js)
const IKONY = {
  edytor: 'M3 17 17 3q1-1 2 0l2 2q1 1 0 2L7 21l-5 1ZM15 5l4 4M3 17l4 4m5 0h10',
  zamknij: 'M6 6l12 12M6 18 18 6',
  notatki: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18M12 8h4M12 12h4',
  kronika: 'M4 5h16v12H4ZM2 21h20M8 9l3 2-3 2Zm5 0h4m-4 4h4'
};
const znak = k => `<svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="${IKONY[k]}"/></svg>`;

let mapa = null, cfg = null;
let rok = null;
const naRokSluchacze = [];
document.addEventListener('mojamapa:rok', e => { for (const f of naRokSluchacze) f(e.detail?.rok); });

function komunikat(tekst) {
  const d = document.createElement('div');
  d.className = 'ramka-komunikat';
  d.innerHTML = tekst;
  document.body.append(d);
}

// ---------- 1. wczytanie prawdziwej mapy ----------
function wczytajSkrypt(atrybuty) {
  return new Promise(gotowe => {
    const s = document.createElement('script');
    Object.assign(s, atrybuty);
    s.onload = s.onerror = gotowe;
    document.body.append(s);
  });
}

async function zaladujMape() {
  const odp = await fetch(ADRES_MAPY, { cache: 'no-store' });
  if (!odp.ok) throw new Error(`nie wczytano ${ADRES_MAPY.pathname} (HTTP ${odp.status})`);
  const strona = new DOMParser().parseFromString(await odp.text(), 'text/html');

  // adresy w ustawieniach mapy (dane/obiekty.json, lata/{rok}.geojson, ../index.html…) liczą się od folderu mapy
  const base = document.createElement('base');
  base.href = new URL('./', ADRES_MAPY).href;
  document.head.prepend(base);

  // kronika mapy (wspolne/kronika/start.js, kronika.css) jest pomijana – studio ma własną listę kronik, edytor i odtwarzacz
  const kronikaMapy = adres => /(^|\/)wspolne\/kronika\//.test(adres ?? '');
  await Promise.all([...strona.querySelectorAll('link[rel="stylesheet"]')].filter(l => !kronikaMapy(l.getAttribute('href'))).map(l => new Promise(gotowe => {
    const n = document.createElement('link');
    n.rel = 'stylesheet';
    n.href = new URL(l.getAttribute('href'), ADRES_MAPY).href;
    n.onload = n.onerror = gotowe;
    document.head.append(n);
  })));
  await Promise.all(['../studio-mapa.css', '../../wspolne/kronika/kronika.css'].map(plik => new Promise(gotowe => {
    const n = document.createElement('link');
    n.rel = 'stylesheet';
    n.href = new URL(plik, import.meta.url).href;
    n.onload = n.onerror = gotowe;
    document.head.append(n);
  })));

  for (const el of strona.body.children) if (el.tagName !== 'SCRIPT') document.body.append(document.importNode(el, true));

  for (const s of strona.querySelectorAll('script')) {
    const src = s.getAttribute('src');
    if (src && kronikaMapy(src)) continue;
    if (src) { await wczytajSkrypt({ src: new URL(src, ADRES_MAPY).href, async: false }); continue; }
    if (!/MojaMapa\.start\s*\(/.test(s.textContent)) continue;      // np. skrypt doklejony przez Live Server
    if (!window.MojaMapa?.start) throw new Error('nie wczytano silnika mapy (wspolne/silnik.js)');
    przygotujStart();
    const n = document.createElement('script');
    n.textContent = s.textContent;
    document.body.append(n);
  }
  if (!mapa) throw new Error('mapa nie wystartowała – szczegóły w konsoli przeglądarki (F12)');
}

/** Opakowanie MojaMapa.start: inne adresy przełącznika map i podłączenie narzędzi studia po zbudowaniu interfejsu. */
function przygotujStart() {
  const oryginal = window.MojaMapa.start;
  window.MojaMapa.start = ustawienia => {
    const c = { ...ustawienia };
    delete c.kroniki;                                                 // opublikowane kroniki mapy – w studiu niepotrzebne
    // silnik liczy część adresów od adresu strony (location.href), a nie od <base> – podajemy mu pełne adresy plików mapy
    const pelny = v => (typeof v === 'string' && v && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(v)
      ? new URL(v, ADRES_MAPY).href.replace(/%7B/gi, '{').replace(/%7D/gi, '}') : v);
    for (const k of ['dane', 'szlaki', 'organizacjePlik', 'panstwa', 'handel', 'warstwyObiektow', 'teczki', 'potencjal', 'obiekty', 'koloryPanstw']) {
      if (k in c) c[k] = Array.isArray(c[k]) ? c[k].map(pelny) : pelny(c[k]);
    }
    c.menu = pelny(c.menu ?? '../index.html');
    if (c.lata?.plik) c.lata = { ...c.lata, plik: pelny(c.lata.plik) };
    if (c.flagi) c.flagi = { ...c.flagi, folder: pelny(c.flagi.folder), indeks: pelny(c.flagi.indeks) };
    if (Array.isArray(c.warstwyDanych)) c.warstwyDanych = c.warstwyDanych.map(w => (w?.plik ? { ...w, plik: pelny(w.plik) } : w));
    if (Array.isArray(c.mapy)) c.mapy = c.mapy.map(m => ({ ...m, adres: adresRamki(m.klucz) }));
    const interfejs = c.interfejsAtlasu;
    c.interfejsAtlasu = arg => {
      interfejs?.(arg);
      try { podlacz(arg.map, arg.cfg); } catch (e) { console.error('Studio:', e); }
    };
    return oryginal(c);
  };
}

// ---------- 2. narzędzia studia na mapie ----------
let punkty = null, rysunki = null, dane = null;
let panstwa = null;
let korzen = null;
let panel = null, przyciskEdytora = null;
let zakladka = 'punkty';
let mapaNieaktualna = false;            // po „➡ Przenieś na mapę” – mapa przeładuje się po zamknięciu edytora
let notatki = [];
let oknoNotatek = null, przyciskNotatek = null;
const sa = { punkty: true, rysunki: true };   // które zakładki edytora ma ta mapa

const ustawStan = (t, r) => uslugi?.ustawStan?.(t, r);
const jedenRok = () => cfg?.lata && cfg.lata.od === cfg.lata.do;

function zapiszStan() {
  try {
    const st = JSON.parse(localStorage.getItem(KLUCZ_STANU) ?? '{}') ?? {};
    const c = mapa.getCenter();
    Object.assign(st, { srodek: [c.lat, c.lng], zoom: mapa.getZoom(), mapa: klucz });
    if (rok != null && !jedenRok()) st.rok = rok;
    localStorage.setItem(KLUCZ_STANU, JSON.stringify(st));
  } catch { /* brak miejsca */ }
}

/** Adres tej (albo innej) mapy w ramce z bieżącym rokiem i widokiem (podkład każda mapa pamięta sama). */
function adresZeStanem(k = klucz, { rok: r = rok } = {}) {
  const u = new URL(adresRamki(k));
  if (r != null && !(k === klucz && jedenRok())) u.searchParams.set('rok', r);
  const c = mapa.getCenter();
  u.searchParams.set('widok', `${c.lat.toFixed(4)},${c.lng.toFixed(4)},${mapa.getZoom()}`);
  return u.href.replaceAll('%2C', ',');
}
function przeladuj(k = klucz, opcje) {
  uslugi?.ramkaZnika?.();
  location.href = adresZeStanem(k, opcje);
}

// --- państwa (z warstw silnika) ---
function warstwyKrajow() {
  const w = [];
  mapa.eachLayer(l => { if (l.feature && l.options?.pane === 'kraje') w.push(l); });
  return w;
}
function warstwaKraju(gw) {
  const pasujace = warstwyKrajow().filter(l => String(l.feature.id) === String(gw));
  return pasujace.find(l => { const c = l.getBounds().getCenter(); return c.lng >= -180 && c.lng <= 180; }) ?? pasujace[0] ?? null;
}
const nazwaKraju = gw => wpisPanstwa(panstwa, gw, rok)?.nazwa ?? warstwaKraju(gw)?.feature?.properties?.name ?? null;
function pokazPanstwo(gw) {
  const w = warstwaKraju(gw);
  if (!w) return false;
  const ll = w.getLatLngs();
  const wielokaty = Array.isArray(ll[0]?.[0]) ? ll : [ll];
  let b = w.getBounds(), naj = -1;
  for (const p of wielokaty) {
    const bb = L.latLngBounds(p[0]);
    const pole = (bb.getNorth() - bb.getSouth()) * (bb.getEast() - bb.getWest());
    if (pole > naj) { naj = pole; b = bb; }
  }
  mapa.fitBounds(b, { padding: [40, 40], maxZoom: 6 });
  const c = b.getCenter();
  w.fire('click', { latlng: c, layerPoint: mapa.latLngToLayerPoint(c), containerPoint: mapa.latLngToContainerPoint(c) });
  return true;
}
/**
 * Państwo jest w pliku granic roku, ale mapa nie rysuje go osobno (np. całe pod okupacją – silnik wycina
 * zajęte terytoria). Wtedy tylko przybliżenie do jego granic z pliku lat i wyjaśnienie (okna państwa nie da się otworzyć).
 */
async function przyblizDoTerytorium(gw) {
  if (!dane || !korzen) return false;
  try {
    const { dane: geo } = await dane.czytajJson(sciezkaRoku(rok));
    const f = (geo.features ?? []).find(x => String(x.id) === String(gw));
    if (!f) return false;
    const w = L.geoJSON(f);
    let b = w.getBounds(), naj = -1;
    w.eachLayer(l => {
      const ll = l.getLatLngs();
      for (const p of Array.isArray(ll[0]?.[0]) ? ll : [ll]) {
        const bb = L.latLngBounds(p[0]);
        const pole = (bb.getNorth() - bb.getSouth()) * (bb.getEast() - bb.getWest());
        if (pole > naj) { naj = pole; b = bb; }
      }
    });
    mapa.fitBounds(b, { padding: [40, 40], maxZoom: 6 });
    const nazwa = wpisPanstwa(panstwa, gw, rok)?.nazwa ?? f.properties?.name ?? `kod ${gw}`;
    ustawStan(`${nazwa}: w roku ${rok} mapa nie pokazuje tego państwa osobno – jego terytorium jest zajęte (np. pod okupacją), ` +
      `więc okna państwa nie da się otworzyć (tak samo na mapie poza studiem). Przybliżono do jego granic.`);
    return true;
  } catch { return false; }
}

// --- rok ---
function ustawRokSilnika(r) {
  const pole = $('rok-etykieta');
  if (!pole || r == null) return;
  pole.value = r;
  pole.dispatchEvent(new Event('change'));
}
/** Czeka, aż silnik narysuje granice roku r (nowe warstwy państw). */
async function czekajNaGranice(r, stare) {
  const t0 = performance.now();
  while (performance.now() - t0 < 20000) {
    await new Promise(ok => setTimeout(ok, 100));
    if (rok !== r) continue;
    const teraz = warstwyKrajow();
    if (teraz.length && !teraz.some(l => stare.has(L.stamp(l)))) return true;
  }
  return false;
}
/** Przejście do roku z linku (punkty, rysunki, notatki); mapa geograficzna ma jeden rok – wtedy mapa historyczna. */
function przejdzDoRoku(r) {
  if (r == null) return;
  if (jedenRok() && r !== cfg.lata.od) { przeladuj('mapa-historyczna', { rok: r }); return; }
  ustawRokSilnika(r);
}
let rokWToku = null;
async function naRok(r) {
  if (r == null || r === rok || r === rokWToku) return;
  const poprzedni = rok;
  if (poprzedni != null && punkty && (punkty.brudny() || rysunki.brudny())) {
    rokWToku = r;
    const mozna = (!punkty.brudny() || await punkty.mozeOpuscic()) && (!rysunki.brudny() || await rysunki.mozeOpuscic());
    rokWToku = null;
    if (!mozna) { ustawRokSilnika(poprzedni); return; }
  }
  rok = r;
  if (mapa) zapiszStan();
  odswiezNotatki();
  await zaladujRok();
}
naRokSluchacze.push(r => { naRok(r).catch(e => console.error(e)); });

// --- edytor studia ---
async function zaladujRok() {
  if (!punkty || !panel || panel.hidden || rok == null || !korzen) return;
  try {
    if (zakladka === 'punkty') await punkty.pokazRok(rok);
    else await rysunki.pokazRok(rok);
  } catch (e) {
    console.error(e);
    ustawStan(`${zakladka === 'punkty' ? 'Punkty' : 'Rysunki'} roku ${rok}: ${e.message}`, 'blad');
  }
}

function odswiezKlasy() {
  const k = mapa.getContainer();
  const otwarty = !panel.hidden;
  k.classList.toggle('studio-punkty', otwarty && zakladka === 'punkty');
  k.classList.toggle('studio-rysunki', otwarty && zakladka === 'rysunki');
  przyciskEdytora?.setAttribute('aria-expanded', String(otwarty));
  for (const b of panel.querySelectorAll('[data-se]')) {
    b.classList.toggle('aktywny', b.dataset.se === zakladka);
    b.setAttribute('aria-pressed', String(b.dataset.se === zakladka));
  }
  for (const s of panel.querySelectorAll('[data-strona]')) s.hidden = s.dataset.strona !== zakladka;
  panel.querySelector('.se-odswiez').hidden = !mapaNieaktualna;
}

const zamknijZaznaczone = async () => (await punkty.odznacz()) && (await rysunki.odznacz());
function anulujTryby() {
  if (punkty.czyDodawanie()) punkty.anulujDodawanie();
  rysunki.anulujRysowanie();
}

function otworzEdytor(z = null) {
  if (z && sa[z]) zakladka = z;
  const bylZamkniety = panel.hidden;
  panel.hidden = false;
  if (bylZamkniety) {
    // edytor jest po lewej – jak w atlasie zamyka „Warstwy” (na telefonie także panele po prawej)
    const wl = $('warstwy-lista');
    if (wl && !wl.hidden) $('warstwy-przycisk').click();
    if (matchMedia('(max-width: 760px), (max-height: 500px)').matches) {
      for (const [p, b] of [['po-reszta', 'po-naglowek'], ['ze-reszta', 'ze-naglowek'], ['atlas-podklad', 'atlas-wybor-podkladu']]) {
        if ($(p) && !$(p).hidden) $(b)?.click();
      }
    }
  }
  odswiezKlasy();
  zaladujRok();
}
async function zamknijEdytor() {
  if (panel.hidden) return true;
  if (!(await zamknijZaznaczone())) return false;
  anulujTryby();
  panel.hidden = true;
  odswiezKlasy();
  if (mapaNieaktualna) { ustawStan('Wczytywanie mapy z przeniesionymi zmianami…'); przeladuj(); }
  return true;
}
async function ustawZakladke(z) {
  if (z === zakladka || !sa[z]) return;
  if (!(await zamknijZaznaczone())) return;
  anulujTryby();
  zakladka = z;
  odswiezKlasy();
  zaladujRok();
}

function zbudujPanel() {
  panel = document.createElement('div');
  panel.id = 'studio-edytor';
  panel.className = 'panel atlas-panel atlas-lewy studio-edytor';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="atlas-naglowek">${znak('edytor')}<strong>Edytor</strong>
      <button type="button" class="se-zamknij" title="Zamknij panel" aria-label="Zamknij panel">${znak('zamknij')}</button></div>
    <div class="zakladki se-zakladki" role="group" aria-label="Co edytujesz">
      <button type="button" class="btn" data-se="punkty" title="Znaczniki wydarzeń: dodawanie, poprawki, usuwanie">📍 Punkty</button>
      <button type="button" class="btn" data-se="rysunki" title="Ruchy wojsk, deportacje, obszary i szkice">✏️ Rysunki</button>
    </div>
    <p class="podpowiedz se-podpowiedz">Zmiany zapisują się roboczo w folderze <b>studio</b>. Na mapę trafiają dopiero po „➡ Przenieś na mapę”.</p>
    <div class="komunikat se-odswiez" hidden>Plik mapy zmieniony – mapa wczyta go od nowa po zamknięciu edytora.</div>
    <div class="se-strona" data-strona="punkty">
      <button type="button" class="btn se-wroc" hidden>← Wszystkie punkty</button>
      <div class="se-info" hidden></div>
      <div class="se-ster"></div>
    </div>
    <div class="se-strona" data-strona="rysunki" hidden>
      <button type="button" class="btn se-wroc" hidden>← Wszystkie rysunki</button>
      <div class="se-info" hidden></div>
      <div class="se-ster"></div>
    </div>`;
  ($('edytor') ?? document.body).append(panel);
  panel.querySelector('.se-zamknij').addEventListener('click', () => { zamknijEdytor(); przyciskEdytora.focus(); });
  panel.addEventListener('click', e => {
    const z = e.target.closest('[data-se]');
    if (z) { ustawZakladke(z.dataset.se); return; }
    if (e.target.closest('.se-wroc')) (zakladka === 'punkty' ? punkty : rysunki).odznacz();
  });
  L.DomEvent.disableScrollPropagation(panel);
}

/** Panel punktu / rysunku zamiast listy (naPanel z modułów punkty.js i rysunki.js). */
function naPanel(ktora, pokaz) {
  const s = panel.querySelector(`[data-strona="${ktora}"]`);
  s.querySelector('.se-info').hidden = !pokaz;
  s.querySelector('.se-wroc').hidden = !pokaz;
  s.querySelector('.se-ster').hidden = pokaz;
  if (pokaz) panel.scrollTop = 0;
}

function podmienPrzyciskEdytora() {
  const stary = $('edytor-przycisk');
  if (!stary) return;
  przyciskEdytora = stary.cloneNode(true);            // ten sam wygląd, bez obsługi edytora silnika
  przyciskEdytora.classList.remove('w-edycji', 'otwarty');
  przyciskEdytora.setAttribute('aria-controls', 'studio-edytor');
  przyciskEdytora.setAttribute('aria-expanded', 'false');
  stary.replaceWith(przyciskEdytora);
  przyciskEdytora.addEventListener('click', async () => {
    if (!panel.hidden) { zamknijEdytor(); return; }
    if (edytorKronik?.otwarty() && !(await edytorKronik.zamknij())) return;     // jeden panel po lewej naraz
    widokSerii?.zamknij();
    otworzEdytor();
  });
  // „Warstwy” są po tej samej stronie – otwarcie ich zamyka edytor (jak w atlasie)
  $('warstwy-przycisk')?.addEventListener('click', () => { if ($('warstwy-lista')?.hidden && !panel.hidden) zamknijEdytor(); }, true);
}

/** Kliknięcia w mapę przy dodawaniu punktu / rysowaniu idą do studia (nie otwierają okna państwa). */
function przechwytujKlikniecia() {
  const k = mapa.getContainer();
  let start = null;
  k.addEventListener('pointerdown', e => { start = [e.clientX, e.clientY]; }, true);
  k.addEventListener('click', e => {
    if (panel.hidden || !(punkty.czyDodawanie() || rysunki.czyRysowanie())) return;
    if (e.target.closest('.leaflet-control, .rysowanie-podpowiedz')) return;
    e.stopPropagation();
    e.preventDefault();
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5) return;   // to było przesuwanie mapy
    const ll = mapa.mouseEventToLatLng(e);
    if (!rysunki.przechwycKlik(ll) && punkty.czyDodawanie()) punkty.dodajW(ll);
  }, true);
  // kliknięcie w morze zamyka otwarty punkt / rysunek
  mapa.on('click', async () => {
    if (panel.hidden) return;
    if (punkty.czyWybrany()) await punkty.odznacz();
    else if (rysunki.czyWybrany()) await rysunki.odznacz();
  });
}

let kopieMapy = null;                    // kopie zapasowe ramki – używa ich też widok całej serii kronik
async function utworzModuly() {
  dane = utworzDane();
  // przeniesienie na mapę zmienia plik mapy (kopia zapasowa poza studio/) – mapa musi go potem wczytać od nowa
  const kopieRamki = kopieMapy = Object.assign({}, uslugi.kopie, {
    zrobKopie: async (sciezka, ...reszta) => {
      const w = await uslugi.kopie.zrobKopie(sciezka, ...reszta);
      if (!String(sciezka).startsWith('studio/')) { mapaNieaktualna = true; odswiezKlasy(); }
      return w;
    }
  });
  const wspolne = { dane, kopie: kopieRamki, ustawStan, otworzWEdytorze: (s, o) => uslugi.otworzWEdytorze(s, o), zmienRok: przejdzDoRoku };
  const sPunkty = panel.querySelector('[data-strona="punkty"]');
  const sRysunki = panel.querySelector('[data-strona="rysunki"]');
  punkty = utworzPunkty({
    ...wspolne,
    el: { info: sPunkty.querySelector('.se-info') },
    naPanel: pokaz => naPanel('punkty', pokaz),
    przedWyborem: () => rysunki.odznacz()
  });
  rysunki = utworzRysunki({
    ...wspolne,
    el: { info: sRysunki.querySelector('.se-info') },
    naPanel: pokaz => naPanel('rysunki', pokaz),
    nazwaKraju,
    pokazPanstwo: gw => { pokazPanstwo(gw); },
    przedWyborem: () => punkty.odznacz(),
    przechwycKlik: latlng => { if (!punkty.czyDodawanie()) return false; punkty.dodajW(latlng); return true; },
    naZmianePlikuMapy: () => { mapaNieaktualna = true; odswiezKlasy(); }
  });
  ustawKorzen(uslugi.korzen?.() ?? null);
  // okienka „📍 Punkty” i „✏️ Rysunki” to kontrolki Leaflet – przenosimy je z mapy do panelu edytora
  await punkty.ustawMape(mapa).catch(e => console.warn('Punkty:', e));
  const sterP = mapa.getContainer().querySelector('.leaflet-control.punkty-ster:not(.rysunki-ster)');
  if (sterP) sPunkty.querySelector('.se-ster').append(sterP);
  await rysunki.ustawMape(mapa).catch(e => console.warn('Rysunki:', e));
  const sterR = mapa.getContainer().querySelector('.leaflet-control.rysunki-ster');
  if (sterR) sRysunki.querySelector('.se-ster').append(sterR);

  // mapa gospodarcza i geograficzna: bez znaczników wydarzeń i ruchów wojsk – tylko obszary (jak same mapy)
  const typy = Array.isArray(cfg.gotoweTypy) && cfg.gotoweTypy.length ? cfg.gotoweTypy : null;
  sa.punkty = !typy || typy.includes('znacznik');
  punkty.ustawWlaczone(sa.punkty);
  rysunki.ustawTypy(typy);
  panel.querySelector('[data-se="punkty"]').hidden = !sa.punkty;
  if (!sa.punkty) zakladka = 'rysunki';
}

function ustawKorzen(k) {
  korzen = k;
  dane?.ustawKorzen(k);
  punkty?.ustawKorzen(k);
  rysunki?.ustawKorzen(k);
  panstwa = null;
  if (k) dane.czytajJson(PLIK_PANSTW).then(w => { panstwa = w.dane; }).catch(() => {});
}

// ---------- 3. Notatki na dolnym pasku ----------
const notatkiRoku = () => (rok == null ? [] : notatki.filter(n => n.rok === rok));

function zbudujNotatki() {
  const dock = $('narzedzia-mapy');
  if (!dock) return;
  przyciskNotatek = document.createElement('button');
  przyciskNotatek.type = 'button';
  przyciskNotatek.id = 'studio-notatki-przycisk';
  przyciskNotatek.setAttribute('aria-label', 'Notatki');
  przyciskNotatek.setAttribute('aria-controls', 'studio-notatki');
  przyciskNotatek.setAttribute('aria-expanded', 'false');
  przyciskNotatek.innerHTML = `${znak('notatki')}<span>Notatki</span><b class="sn-licznik" hidden></b>`;
  dock.append(przyciskNotatek);

  oknoNotatek = document.createElement('div');
  oknoNotatek.id = 'studio-notatki';
  oknoNotatek.className = 'studio-notatki';
  oknoNotatek.hidden = true;
  oknoNotatek.setAttribute('role', 'dialog');
  oknoNotatek.setAttribute('aria-label', 'Notatki roku');
  document.body.append(oknoNotatek);
  L.DomEvent.disableScrollPropagation(oknoNotatek);

  przyciskNotatek.addEventListener('click', () => pokazOknoNotatek(oknoNotatek.hidden));
  oknoNotatek.addEventListener('click', e => {
    if (e.target.closest('.sn-zamknij')) { pokazOknoNotatek(false); przyciskNotatek.focus(); return; }
    // przejście do zakładki „Notatki” zamyka okienko (po powrocie na mapę go nie zasłania)
    const n = e.target.closest('[data-plik]');
    if (n) { pokazOknoNotatek(false); uslugi?.akcjeNotatek?.otworz(n.dataset.plik); return; }
    if (e.target.closest('.sn-nowa')) { pokazOknoNotatek(false); uslugi?.akcjeNotatek?.nowa({ rok, gw: null, nazwa: '' }); }
    if (e.target.closest('.sn-wszystkie')) { pokazOknoNotatek(false); uslugi?.akcjeNotatek?.wszystkie({ rok }); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !oknoNotatek.hidden && !e.target.closest?.('input, textarea, select')) pokazOknoNotatek(false);
  });
  addEventListener('resize', () => { if (!oknoNotatek.hidden) ustawMiejsceOkna(); });
  odswiezNotatki();
}

/** Okienko stoi nad przyciskiem „Notatki” (tam, gdzie akurat jest na pasku). */
function ustawMiejsceOkna() {
  const r = przyciskNotatek.getBoundingClientRect();
  const szer = oknoNotatek.offsetWidth || 340;
  const x = Math.max(8, Math.min(innerWidth - szer - 8, r.left + r.width / 2 - szer / 2));
  oknoNotatek.style.left = `${x}px`;
  oknoNotatek.style.bottom = `${Math.max(8, innerHeight - r.top + 10)}px`;
}
function pokazOknoNotatek(pokaz) {
  oknoNotatek.hidden = !pokaz;
  przyciskNotatek.setAttribute('aria-expanded', String(pokaz));
  if (pokaz) { odswiezNotatki(); ustawMiejsceOkna(); }
}

function htmlNotatki(n) {
  const znakStatusu = n.status === 'do-zrobienia' ? '☐' : n.status === 'zrobione' ? '☑' : '📒';
  return `<button type="button" class="sn-notatka${n.status === 'zrobione' ? ' zrobiona' : ''}" data-plik="${esc(n.plik)}" title="Otwórz notatkę w zakładce Notatki">
    <span class="sn-znak">${znakStatusu}</span>
    <span class="sn-opis"><b>${esc(n.tytul || 'Bez tytułu')}</b>
      ${n.tagi?.length ? `<small>${esc(n.tagi.map(t => `#${t}`).join(' '))}</small>` : ''}</span></button>`;
}
function odswiezNotatki() {
  if (!przyciskNotatek) return;
  const lista = notatkiRoku();
  const otwarte = lista.filter(n => n.status === 'do-zrobienia').length;
  const l = przyciskNotatek.querySelector('.sn-licznik');
  l.hidden = !lista.length;
  l.textContent = lista.length > 99 ? '99+' : String(lista.length);
  l.classList.toggle('do-zrobienia', otwarte > 0);
  przyciskNotatek.title = rok == null ? 'Notatki' : `Notatki roku ${rok}: ${lista.length}${otwarte ? ` (do zrobienia: ${otwarte})` : ''}`;
  if (!oknoNotatek || oknoNotatek.hidden) return;
  const ogolne = lista.filter(n => !n.gw);
  const wgPanstw = new Map();
  for (const n of lista.filter(x => x.gw)) {
    const k = n.gw;
    if (!wgPanstw.has(k)) wgPanstw.set(k, { nazwa: nazwaKraju(k) ?? n.nazwaPanstwa ?? `kod ${k}`, lista: [] });
    wgPanstw.get(k).lista.push(n);
  }
  const sortuj = a => a.sort((x, y) => String(x.tytul).localeCompare(String(y.tytul), 'pl'));
  oknoNotatek.innerHTML = `
    <div class="sn-glowa">${znak('notatki')}<strong>Notatki · ${rok ?? ''}</strong>
      <button type="button" class="sn-zamknij" title="Zamknij" aria-label="Zamknij">${znak('zamknij')}</button></div>
    <div class="sn-lista">
      ${lista.length ? '' : `<p class="sn-pusto">Brak notatek o roku ${rok ?? ''}.</p>`}
      ${ogolne.length ? `<div class="sn-grupa">O roku</div>${sortuj(ogolne).map(htmlNotatki).join('')}` : ''}
      ${[...wgPanstw.values()].sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl')).map(g =>
        `<div class="sn-grupa">${esc(g.nazwa)}</div>${sortuj(g.lista).map(htmlNotatki).join('')}`).join('')}
    </div>
    <div class="sn-przyciski">
      <button type="button" class="btn sn-nowa" title="Nowa notatka o roku ${rok ?? ''} (zakładka Notatki)">+ Nowa notatka</button>
      <button type="button" class="btn sn-wszystkie" title="Zakładka Notatki z filtrem tego roku">Wszystkie notatki roku</button>
    </div>`;
}

// ---------- 3b. Kronika (etap 10a): scenariusze ze studio/kroniki/*.json ----------
const FOLDER_KRONIK = 'studio/kroniki';
const KLUCZ_STARTU_KRONIKI = 'studio:kronika-start';    // kronika innej mapy: start po przeładowaniu ramki
const KLUCZ_EDYCJI_KRONIKI = 'studio:kronika-edycja';   // …i edycja kroniki innej mapy
const KLUCZ_SERII_KRONIKI = 'studio:kronika-seria';     // …i seria, z której listy ruszyła
const PLIK_INDEKSU_OBIEKTOW = 'mapa-historyczna/dane/obiekty.json';
const PLIK_POTENCJALU = 'mapa-historyczna/dane/potencjal.json';
let kronika = null, przyciskKroniki = null, oknoKronik = null, edytorKronik = null;
let widokSerii = null;                   // cała seria na mapie: ✎ przy „II Wojna Światowa” (kronika-seria.js)
let serie = [], otwartaSeria = null;     // serie kronik (serie.json obok spisu mapy) i seria otwarta na liście
let granaSeria = null;                   // seria, z której ruszyła kronika (następny rozdział na końcu)

async function indeksObiektow() { return (await dane.czytajJson(PLIK_INDEKSU_OBIEKTOW)).dane; }

/** Wszystkie obiekty z pliku roku (edytor kronik: wyszukiwarka, „＋ Dodaj do kroniki”). */
async function obiektyRoku(r) {
  const ind = await indeksObiektow();
  const wynik = [];
  for (const p of (ind.pliki ?? []).filter(x => x.od <= r && r <= x.do)) {
    const w = await dane.czytajJson(`mapa-historyczna/dane/${p.plik}`).catch(() => null);
    wynik.push(...(w?.dane?.obiekty ?? []));
  }
  return wynik;
}

/** Obiekt mapy o danym id z pliku roku (mapa-historyczna/dane/obiekty/<rok>.json). */
async function obiektMapy(id, r) {
  const ind = await indeksObiektow();
  for (const p of (ind.pliki ?? []).filter(x => x.od <= r && r <= x.do)) {
    const w = await dane.czytajJson(`mapa-historyczna/dane/${p.plik}`).catch(() => null);
    const o = w?.dane?.obiekty?.find(x => x.id === id);
    if (o) return o;
  }
  return null;
}
/** Kształt obszaru liczony z granic państw – tak jak na mapie (rysunki.js). */
async function ksztaltObszaru(o, r) {
  if (typeof turf === 'undefined' || !o.geo) return null;
  const lata = new Set();
  lataGeo(o.geo, r, lata);
  const kraje = new Map();
  for (const x of lata) {
    const w = await dane.czytajJson(sciezkaRoku(x)).catch(() => null);
    if (w) kraje.set(x, mapaKrajow(w.dane));
  }
  const ind = await indeksObiektow();
  return naWielokaty(czesciObszaru(o.geo, kraje, ind.ksztalty ?? {}, r));
}
/** Zmiana roku przez kronikę: czeka, aż mapa narysuje granice nowego roku. */
let rokZmieniaKronika = 0;              // odróżnia zmianę roku przez kronikę od kliknięcia na osi czasu
async function rokDlaKroniki(r) {
  if (r === rok || jedenRok()) return;
  rokZmieniaKronika++;
  try { await zmienRokKroniki(r); } finally { rokZmieniaKronika--; }
}
async function zmienRokKroniki(r) {
  const stare = new Set(warstwyKrajow().map(l => L.stamp(l)));
  ustawRokSilnika(r);
  await czekajNaGranice(r, stare);
  await new Promise(ok => setTimeout(ok, 350));         // obiekty roku rysują się zaraz po granicach
}

function zbudujKronike() {
  const dock = $('narzedzia-mapy');
  if (!dock) return;
  przyciskKroniki = document.createElement('button');
  przyciskKroniki.type = 'button';
  przyciskKroniki.id = 'studio-kronika-przycisk';
  przyciskKroniki.title = 'Kronika – animowana opowieść o wydarzeniach (jak w filmie dokumentalnym)';
  przyciskKroniki.setAttribute('aria-controls', 'studio-kroniki');
  przyciskKroniki.setAttribute('aria-expanded', 'false');
  przyciskKroniki.innerHTML = `${znak('kronika')}<span>Kronika</span>`;
  dock.insertBefore(przyciskKroniki, przyciskNotatek ?? null);
  podlaczOknoUstawien();

  oknoKronik = document.createElement('div');
  oknoKronik.id = 'studio-kroniki';
  oknoKronik.className = 'studio-notatki studio-kroniki sk-okno';
  oknoKronik.hidden = true;
  oknoKronik.setAttribute('role', 'dialog');
  oknoKronik.setAttribute('aria-label', 'Kroniki');
  document.body.append(oknoKronik);
  L.DomEvent.disableScrollPropagation(oknoKronik);

  przyciskKroniki.addEventListener('click', () => pokazOknoKronik(oknoKronik.hidden));
  oknoKronik.addEventListener('click', e => {
    if (e.target.closest('.sn-zamknij')) { pokazOknoKronik(false); przyciskKroniki.focus(); return; }
    const p = e.target.closest('[data-kronika-plik]');
    if (p) { pokazOknoKronik(false); uruchomKronike(p.dataset.kronikaPlik, p.dataset.zSerii ?? null); return; }
    const cala = e.target.closest('[data-seria-edytuj]');
    if (cala) { pokazOknoKronik(false); otworzSerie(cala.dataset.seriaEdytuj); return; }
    const se = e.target.closest('[data-seria], [data-seria-wstecz]');
    if (se) { otwartaSeria = se.dataset.seria ?? null; wypelnijListeKronik(); return; }
    const ed = e.target.closest('[data-kronika-edytuj]');
    if (ed) { pokazOknoKronik(false); otworzEdytorKronik(ed.dataset.kronikaEdytuj); return; }
    if (e.target.closest('.sk-nowa')) { pokazOknoKronik(false); otworzEdytorKronik(null); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !oknoKronik.hidden) pokazOknoKronik(false);
  });
}

function pokazOknoKronik(pokaz) {
  oknoKronik.hidden = !pokaz;
  przyciskKroniki.setAttribute('aria-expanded', String(pokaz));
  if (!pokaz) return;
  if (oknoNotatek && !oknoNotatek.hidden) pokazOknoNotatek(false);
  const r = przyciskKroniki.getBoundingClientRect();
  const szer = oknoKronik.offsetWidth || 340;
  oknoKronik.style.left = `${Math.max(8, Math.min(innerWidth - szer - 8, r.left + r.width / 2 - szer / 2))}px`;
  oknoKronik.style.bottom = `${Math.max(8, innerHeight - r.top + 10)}px`;
  wypelnijListeKronik();
}

async function listaKronik() {
  if (!korzen) return [];
  const pliki = await plikiFolderu(korzen, FOLDER_KRONIK, n => n.endsWith('.json'));
  const wynik = [];
  // opublikowane na mapach (etap 10d): nazwa pliku → mapa
  const naMapie = new Map();
  for (const [m, folder] of Object.entries(FOLDERY_PUBLIKACJI)) {
    const spis = (await czytajJsonZ(korzen, `${folder}/spis.json`).catch(() => null))?.dane;
    for (const k of Array.isArray(spis?.kroniki) ? spis.kroniki : []) if (k?.nazwa) naMapie.set(k.nazwa, m);
  }
  for (const p of pliki) {
    const sciezka = `${FOLDER_KRONIK}/${p.nazwa}`;
    try {
      const s = (await czytajJsonZ(korzen, sciezka))?.dane;
      const pr = przygotujScenariusz(s);
      wynik.push({ nazwa: p.nazwa.replace(/\.json$/i, ''), sciezka, tytul: pr.tytul, rok: pr.rok, mapa: pr.mapa, sceny: pr.sceny.length, bledy: pr.bledy,
        naMapie: naMapie.get(p.nazwa.replace(/\.json$/i, '')) === pr.mapa });
    } catch (e) {
      wynik.push({ nazwa: p.nazwa.replace(/\.json$/i, ''), sciezka, tytul: p.nazwa, bledy: [e.message] });
    }
  }
  return wynik;
}

/** Serie kronik map (serie.json w folderach publikacji). */
async function wczytajSerie() {
  const wynik = [];
  if (korzen) for (const folder of Object.values(FOLDERY_PUBLIKACJI)) wynik.push(...przygotujSerie((await czytajJsonZ(korzen, `${folder}/${PLIK_SERII}`).catch(() => null))?.dane));
  serie = wynik;
}
const NAZWY_MAP = { 'mapa-historyczna': 'historyczna', 'mapa-historyczno-gospodarcza': 'gospodarcza', 'mapa-geograficzna': 'geograficzna' };
/** Wiersz kroniki na liście; rozdzial – pozycja w serii (numer zamiast ▶, tytuł i daty rozdziału). */
function wierszKroniki(p, rozdzial = null) {
  const gra = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L19 12Z"/></svg>', kiedy = rozdzial ? rozdzial.lata : p.rok;
  return p.bledy?.length
    ? `<div class="sk-wiersz"><div class="sk-kronika sk-blad" title="${esc(p.bledy.join('\n'))}"><span class="sk-opis"><b>${esc(p.tytul)}</b><small>⚠ ${esc(p.bledy[0])}</small></span></div>
          <button type="button" class="sk-edytuj" data-kronika-edytuj="${esc(p.sciezka)}" title="Popraw w edytorze kroniki" aria-label="Popraw w edytorze kroniki">${ik('olowek')}</button></div>`
    : `<div class="sk-wiersz"><button type="button" class="sk-kronika" data-kronika-plik="${esc(p.sciezka)}"${rozdzial ? ` data-z-serii="${esc(otwartaSeria)}"` : ''} title="Odtwórz kronikę">
          <span class="sk-gra${rozdzial ? ' sk-nr' : ''}">${rozdzial ? esc(rozdzial.nr) : gra}</span>
          <span class="sk-opis"><b>${esc(rozdzial?.tytul ?? p.tytul)}</b><small>${esc(kiedy ?? '')}${kiedy ? ' · ' : ''}${p.sceny} scen${p.mapa !== klucz ? ` · mapa ${NAZWY_MAP[p.mapa] ?? p.mapa}` : ''}${p.naMapie ? ' · <span class="sk-na-mapie" title="Opublikowana – widać ją na mapie (edytor kroniki → „Usuń z mapy” ją zdejmuje)">✓ na mapie</span>' : ''}</small></span>
        </button><button type="button" class="sk-edytuj" data-kronika-edytuj="${esc(p.sciezka)}" title="Edytuj kronikę" aria-label="Edytuj kronikę">${ik('olowek')}</button></div>`;
}
async function wypelnijListeKronik() {
  oknoKronik.innerHTML = `
    <div class="sn-glowa">${znak('kronika')}<strong>Kroniki</strong>
      <button type="button" class="sn-zamknij" title="Zamknij" aria-label="Zamknij">${znak('zamknij')}</button></div>
    <div class="sn-lista"><p class="sn-pusto">Wczytywanie…</p></div>
    <div class="sn-przyciski"><button type="button" class="btn sk-nowa" title="Nowa kronika – edytor po lewej stronie mapy">+ Nowa kronika</button></div>`;
  const lista = await listaKronik().catch(e => { console.error(e); return []; });
  await wczytajSerie();
  const pole = oknoKronik.querySelector('.sn-lista'), seria = serie.find(s => s.id === otwartaSeria), jest = n => lista.some(p => p.nazwa === n);
  if (seria) {
    pole.innerHTML = htmlRozdzialow(seria, r => { const p = lista.find(x => x.nazwa === r.nazwa); return p ? wierszKroniki(p, r) : ''; },
      `<button type="button" class="btn sk-cala" data-seria-edytuj="${esc(seria.id)}" title="Mapa z samymi punktami i strzałkami ze wszystkich rozdziałów; punkt można stąd dodać do głównej mapy">${ik('olowek')}Edytuj całość na jednej mapie</button>`);
    return;
  }
  const zSerii = serie.filter(s => s.rozdzialy.some(r => jest(r.nazwa)))
    .map(s => htmlSerii(s, jest, `<button type="button" class="sk-edytuj" data-seria-edytuj="${esc(s.id)}" title="Edytuj całość: mapa z samymi punktami ze wszystkich rozdziałów" aria-label="Edytuj całość">${ik('olowek')}</button>`)).join('');
  pole.innerHTML = zSerii + lista.filter(p => !tylkoWSerii(serie, p.nazwa)).map(p => wierszKroniki(p)).join('')
    || '<p class="sn-pusto">Brak kronik. Kliknij „+ Nowa kronika” – edytor otworzy się po lewej stronie mapy.</p>';
}

async function uruchomKronike(sciezka, idSerii = null) {
  let s = (await czytajJsonZ(korzen, sciezka).catch(e => { ustawStan(`Kronika: ${e.message}`, 'blad'); return null; }))?.dane;
  if (!s) return;
  const pr = przygotujScenariusz(s);
  if (pr.mapa !== klucz && MAPY.includes(pr.mapa)) {
    sessionStorage.setItem(KLUCZ_STARTU_KRONIKI, sciezka);
    if (idSerii) sessionStorage.setItem(KLUCZ_SERII_KRONIKI, idSerii);
    przeladuj(pr.mapa, { rok: pr.rok ?? rok });
    return;
  }
  if (!(await zamknijEdytor())) return;                  // edytor studia podmienia obiekty mapy – w kronice ma być mapa 1:1
  if (edytorKronik?.otwarty() && !(await edytorKronik.zamknij())) return;
  // rozdział serii proponuje na końcu następny gotowy rozdział (kronika-serie.js)
  const nazwa = sciezka.split('/').pop().replace(/\.json$/i, '');
  await wczytajSerie();
  granaSeria = idSerii || tylkoWSerii(serie, nazwa) ? rozdzialKroniki(serie, nazwa, idSerii)?.seria ?? null : null;
  if (granaSeria) {
    const pliki = new Set((await plikiFolderu(korzen, FOLDER_KRONIK)).map(p => p.nazwa));
    s = zNastepnym(s, granaSeria, nazwa, n => pliki.has(`${n}.json`));
  }
  const bledy = await odtworzKronike(s, null, sciezka);
  if (!bledy) return;                                    // widz zamknął pytanie „oglądaj dalej / od początku”
  if (bledy.length) ustawStan(`Kronika „${pr.tytul}”: ${bledy.join('; ')}`, 'blad');
  else ustawStan(`Kronika „${pr.tytul}” – ${ustawienie('mysz') ? 'klik albo spacja' : 'ruch myszką albo klik'} wstrzymuje, po 5 s bezruchu kronika wraca.`);
}

function graczKroniki() {
  kronika ??= utworzKronike({
    mapa, L,
    obiekt: obiektMapy,
    ksztaltObszaru,
    rok: () => rok,
    ustawRok: rokDlaKroniki,
    naZmiane: st => {
      if (st === 'stop') { zapiszStan(); odswiezNotatki(); edytorKronik?.poKronice(); widokSerii?.poKronice(); }
    },
    symbole: () => window.MojaMapaSymbole ?? null,      // katalog wczytany przez silnik mapy
    potencjal: danePotencjalu,
    flaga: kod => new URL(`../mapa-historyczna/flagi/${encodeURIComponent(kod)}.png`, ADRES_MAPY).href,
    kolejnaKronika: async nazwa => {
      const sciezka = `${FOLDER_KRONIK}/${nazwa}.json`;
      const s = (await czytajJsonZ(korzen, sciezka).catch(() => null))?.dane;
      const r = granaSeria?.rozdzialy.find(x => x.nazwa === nazwa), id = granaSeria?.id ?? null;
      return s ? { tytul: r ? nazwaRozdzialu(r) : s.tytul ?? nazwa, uruchom: () => uruchomKronike(sciezka, id) } : null;
    },
    muzykaPlik: plikMuzyki
  });
  return kronika;
}
/** Własna muzyka kroniki: plik z folderu projektu (np. studio/kroniki/muzyka/moja.mp3) jako adres do odtworzenia. */
const adresyMuzyki = new Map();
async function plikMuzyki(sciezka) {
  if (/^https:\/\//i.test(sciezka)) return sciezka;             // film, nagranie albo zdjęcie odtwarzane wprost z internetu (np. Wikimedia Commons)
  if (!korzen) return null;
  if (!adresyMuzyki.has(sciezka)) {
    const plik = await (await uchwytZeSciezki(korzen, sciezka.replace(/^\/+/, ''))).getFile();
    adresyMuzyki.set(sciezka, URL.createObjectURL(plik));
  }
  return adresyMuzyki.get(sciezka);
}
/** Dane okna „Potencjał” mapy historycznej (plansze porównań kroniki) – z folderu projektu, wczytane raz. */
let potencjalObietnica = null;
function danePotencjalu() {
  potencjalObietnica ??= dane.czytajJson(PLIK_POTENCJALU).then(w => w.dane).catch(e => { potencjalObietnica = null; throw e; });
  return potencjalObietnica;
}
/** Odtworzenie scenariusza: z listy (nazwa = plik – pamięta obejrzane miejsce) albo podgląd z edytora od sceny „od”. */
async function odtworzKronike(s, od = 0, nazwa = null, opcje = {}) {
  if (oknoNotatek && !oknoNotatek.hidden) pokazOknoNotatek(false);
  if (oknoKronik && !oknoKronik.hidden) pokazOknoKronik(false);
  if ($('okno-obiektu') && !$('okno-obiektu').hidden) $('okno-obiektu').querySelector('[data-akcja="zamknij"]')?.click();   // okno mapy (silnik)
  return graczKroniki().odtworz(s, { od, nazwa, ...opcje });
}

/** Cała seria na jednej mapie (✎ przy serii): tylko punkty i strzałki z jej kronik, z „Dodaj do głównej mapy”. */
async function otworzSerie(id) {
  await wczytajSerie();
  const seria = serie.find(s => s.id === id);
  if (!seria || !widokSerii) return;
  if (klucz !== MAPY[0]) { ustawStan('Całą serię kronik widać na mapie historycznej – przejdź na nią i spróbuj jeszcze raz.', 'blad'); return; }
  if (await widokSerii.otworz(seria)) ustawStan(`„${seria.tytul}”: na mapie są tylko punkty z kronik. ✕ w panelu wraca do zwykłej mapy.`);
}

/** Edytor kroniki (etap 10b): sciezka pliku albo null = nowa kronika. Kronika innej mapy – najpierw przejście na tę mapę. */
async function otworzEdytorKronik(sciezka) {
  if (!edytorKronik) return;
  let wpis = null;
  if (sciezka) {
    let s = null;
    try { s = (await czytajJsonZ(korzen, sciezka))?.dane; } catch (e) {
      ustawStan(`Kronika: ${e.message} – otwieram plik w edytorze kodu.`, 'blad');
      uslugi?.otworzWEdytorze?.(sciezka);
      return;
    }
    if (!s) { ustawStan(`Kronika: nie ma pliku ${sciezka}`, 'blad'); return; }
    if (s.mapa && s.mapa !== klucz && MAPY.includes(s.mapa)) {
      sessionStorage.setItem(KLUCZ_EDYCJI_KRONIKI, sciezka);
      przeladuj(s.mapa, { rok: Number.isInteger(+s.rok) ? +s.rok : rok });
      return;
    }
    wpis = { sciezka, dane: s };
  }
  if (await edytorKronik.otworz(wpis)) ustawStan(sciezka ? `Edycja kroniki: ${sciezka}` : 'Nowa kronika – wpisz tytuł, a potem dodawaj sceny w zakładce „Sceny”.');
}

/** Do pliku mapy dopisano punkt albo strzałkę z kroniki – mapa wczytuje się od nowa, na roku tego punktu. */
function poDopisaniuDoMapy(r) { if (r != null) { ustawStan('Wczytywanie mapy z dodanym punktem…'); przeladuj(klucz, { rok: r }); } }

function zbudujEdytorKronik() {
  edytorKronik = utworzEdytorKronik({
    mapa, L,
    rodzic: $('edytor') ?? document.body,
    klucz,
    folder: FOLDER_KRONIK,
    rok: () => rok,
    ustawRok: rokDlaKroniki,
    obiektyRoku,
    korzen: () => korzen,
    kopie: uslugi.kopie,
    ustawStan,
    odtworz: (s, od) => odtworzKronike(s, od).then(b => { if (b?.length) ustawStan(`Kronika: ${b.join('; ')}`, 'blad'); }),
    odtworzFilm: (s, opcje) => odtworzKronike(s, opcje.od, null, opcje),
    gracz: { stan: () => kronika?.stan() ?? 'stop', zakoncz: () => kronika?.zakoncz() },
    kronikaTrwa: () => !!kronika?.trwa(),
    mapaKroniki: {
      pokaz: (s, opcje) => (s || kronika ? graczKroniki().podglad(s, opcje) : null),
      zaznacz: k => kronika?.zaznaczWPodgladzie(k),
      zasieg: () => kronika?.zasiegPodgladu() ?? null
    },
    otworzWEdytorze: s => uslugi.otworzWEdytorze(s),
    przedOtwarciem: async () => {
      if (!(await zamknijEdytor())) return false;
      widokSerii?.zamknij();
      const wl = $('warstwy-lista');                 // „Warstwy” są po tej samej stronie (jak przy Edytorze studia)
      if (wl && !wl.hidden) $('warstwy-przycisk').click();
      return true;
    },
    daneMapy: dane,
    kopieMapy,
    poZamknieciu: poDopisaniuDoMapy,
    naZapis: () => { if (oknoKronik && !oknoKronik.hidden) wypelnijListeKronik(); },
    potencjal: danePotencjalu,
    zestawyMapy: async () => ((await indeksObiektow())?.zestawy ?? []).filter(x => x?.id).map(x => ({ id: String(x.id), nazwa: x.nazwa ?? String(x.id), obiekty: x.obiekty ?? [] }))
  });
  naRokSluchacze.push(() => { const reczna = !rokZmieniaKronika; setTimeout(() => edytorKronik.naRok(reczna), 0); });
  $('warstwy-przycisk')?.addEventListener('click', () => { if ($('warstwy-lista')?.hidden && edytorKronik.otwarty()) edytorKronik.zamknij(); }, true);
  widokSerii = utworzWidokSerii({
    mapa, L,
    rodzic: $('edytor') ?? document.body,
    klucz,
    folder: FOLDER_KRONIK,
    korzen: () => korzen,
    dane,
    kopie: kopieMapy,
    mapaKroniki: {
      pokaz: (s, opcje) => (s || kronika ? graczKroniki().podglad(s, opcje) : null),
      zaznacz: k => kronika?.zaznaczWPodgladzie(k),
      zasieg: () => kronika?.zasiegPodgladu() ?? null
    },
    obiektyRoku,
    rok: () => rok,
    ustawStan,
    odtworz: (sciezka, id) => uruchomKronike(sciezka, id),
    edytuj: sciezka => otworzEdytorKronik(sciezka),
    poZamknieciu: poDopisaniuDoMapy,
    przedOtwarciem: async () => {
      if (!(await zamknijEdytor())) return false;
      if (edytorKronik.otwarty() && !(await edytorKronik.zamknij())) return false;
      const wl = $('warstwy-lista');
      if (wl && !wl.hidden) $('warstwy-przycisk').click();
      return true;
    }
  });
  $('warstwy-przycisk')?.addEventListener('click', () => { if ($('warstwy-lista')?.hidden) widokSerii.zamknij(); }, true);
}

/** Kronika innej mapy: ramka przeładowała się na tę mapę – start (albo edycja) od razu. */
function startPoPrzeladowaniu() {
  const s = sessionStorage.getItem(KLUCZ_STARTU_KRONIKI);
  if (s) { sessionStorage.removeItem(KLUCZ_STARTU_KRONIKI); const id = sessionStorage.getItem(KLUCZ_SERII_KRONIKI); sessionStorage.removeItem(KLUCZ_SERII_KRONIKI); setTimeout(() => uruchomKronike(s, id), 600); }
  const e = sessionStorage.getItem(KLUCZ_EDYCJI_KRONIKI);
  if (e) { sessionStorage.removeItem(KLUCZ_EDYCJI_KRONIKI); setTimeout(() => otworzEdytorKronik(e), 600); }
}

// ---------- 4. połączenie z mapą ----------
async function podlacz(m, c) {
  mapa = m;
  cfg = c;
  // logo „Terra Historica” i „← Wszystkie mapy” prowadzą do strony głównej – w nowej karcie, żeby nie zamknąć studia
  // (przejścia między mapami zostają w ramce)
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (a && !a.target && !a.href.startsWith(ADRES_RAMKI.href)) a.target = '_blank';
  }, true);
  if (!uslugi) {
    komunikat('Ta strona działa wewnątrz studia: otwórz <b>studio/index.html</b> i zakładkę <b>Mapa lat</b>.');
    return;
  }
  zbudujPanel();
  podmienPrzyciskEdytora();
  zbudujNotatki();
  zbudujKronike();
  await utworzModuly();
  zbudujEdytorKronik();
  przechwytujKlikniecia();
  odswiezKlasy();
  mapa.on('moveend', zapiszStan);
  if (jedenRok() && rok == null) rok = cfg.lata.od;
  zapiszStan();

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      studioMapa.zapisz();
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      uslugi.skrotWidoku?.(+e.key);
    }
  }, true);
  addEventListener('focus', () => { studioMapa.odswiez(); });
  addEventListener('pagehide', () => uslugi.ramkaZnika?.());
  uslugi.ramkaGotowa?.(studioMapa);
  startPoPrzeladowaniu();
}

const studioMapa = {
  klucz,
  rok: () => rok,
  /** Widok mapy { srodek: [szer, dł], zoom } (testy, kronika). */
  widok: () => (mapa ? { srodek: [mapa.getCenter().lat, mapa.getCenter().lng], zoom: mapa.getZoom() } : null),
  kronika: () => (kronika ? { stan: kronika.stan(), scena: kronika.scena(), muzyka: kronika.muzyka(), dzwiek: kronika.dzwiek(), czas: kronika.czas() } : null),
  /** Klawisz ze strony studia (poza ramką) w czasie kroniki → true, gdy kronika go przejęła. */
  klawiszKroniki: e => kronika?.klawisz(e) ?? false,
  /** Edytor kroniki: otwarcie z zewnątrz (testy) – ścieżka pliku albo null = nowa. */
  edytujKronike: s => otworzEdytorKronik(s),
  /** Cała seria kronik na mapie (testy) i stan tego widoku. */
  edytujSerie: id => otworzSerie(id),
  seriaKronik: () => (widokSerii?.otwarty() ? widokSerii.stan() : null),
  /** Dla testów: podgląd muzyki w edytorze kroniki. */
  odsluchKroniki: () => edytorKronik?.odsluch() ?? null,
  /** Dla testów: stan publikacji kroniki otwartej w edytorze (brak / aktualna / nieaktualna…). */
  publikacjaKroniki: () => edytorKronik?.publikacja() ?? null,
  ustawKorzen,
  ustawNotatki(lista) { notatki = lista ?? []; odswiezNotatki(); },
  /** Widoczny obszar mapy { s, n, w, e } (eksport obrazu „jak na Mapie”). */
  granice() {
    if (!mapa) return null;
    const b = mapa.getBounds();
    return { s: Math.max(-85, b.getSouth()), n: Math.min(85, b.getNorth()), w: b.getWest(), e: b.getEast() };
  },
  brudny: () => !!punkty && (punkty.brudny() || rysunki.brudny() || !!edytorKronik?.brudny()),
  zapisz() {
    if (!punkty) return null;
    if (edytorKronik?.otwarty() && edytorKronik.brudny()) return edytorKronik.zapisz();
    if (punkty.brudny()) return punkty.zapisz();
    if (rysunki.brudny()) return rysunki.zapisz();
    return null;
  },
  /** Powrót do widoku albo do okna przeglądarki: pliki robocze mogły się zmienić poza studiem. */
  odswiez() { return zaladujRok(); },
  /** Opuszczenie widoku „Mapa lat”: bez trybu dodawania / rysowania. */
  ukryj() { if (punkty) anulujTryby(); edytorKronik?.anulujTryb(); if (kronika?.trwa() && !['pauza', 'koniec'].includes(kronika.stan())) kronika.wstrzymaj(); },
  /**
   * Pokaż rok (i państwo) – z notatki, zadania, importu. edytor: 'punkty' | 'rysunki' – otwórz też edytor studia.
   * Zwraca 'przeladowanie', gdy trzeba było przejść na inną mapę (wtedy studio wywoła idzDo ponownie).
   */
  async idzDo({ rok: r = null, gw = null, edytor = null } = {}) {
    if (!mapa) return null;
    if (r != null && jedenRok() && r !== cfg.lata.od) { przeladuj('mapa-historyczna', { rok: r }); return 'przeladowanie'; }
    if (edytor === 'punkty' && !sa.punkty) { przeladuj('mapa-historyczna', { rok: r ?? rok }); return 'przeladowanie'; }
    if (r != null && r !== rok) {
      const stare = new Set(warstwyKrajow().map(l => L.stamp(l)));
      ustawRokSilnika(r);
      if (gw) await czekajNaGranice(r, stare);
    }
    if (edytor) otworzEdytor(edytor);
    // świeżo wczytana mapa: granice roku mogą być jeszcze w drodze
    for (let t = 0; gw && !warstwyKrajow().length && t < 150; t++) await new Promise(ok => setTimeout(ok, 100));
    for (let t = 0; gw && !warstwaKraju(gw) && t < 20; t++) await new Promise(ok => setTimeout(ok, 100));
    if (gw && !pokazPanstwo(gw) && !(await przyblizDoTerytorium(gw))) ustawStan(`W roku ${rok} nie ma na mapie państwa o kodzie ${gw}.`, 'blad');
    return 'ok';
  }
};
window.studioMapa = studioMapa;

// jsdiff (podgląd zmian przy „Przenieś na mapę”) jest wczytany w studiu – ramka korzysta z tej samej biblioteki
try { if (!window.Diff && window.parent !== window) window.Diff = window.parent.Diff; } catch { /* inna domena */ }

zaladujMape().catch(e => {
  console.error(e);
  komunikat(`Nie udało się uruchomić mapy: ${esc(e.message)}`);
  uslugi?.ustawStan?.(`Mapa: ${e.message}`, 'blad');
});
