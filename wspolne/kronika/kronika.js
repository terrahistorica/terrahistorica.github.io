// „Kronika”: odtwarzacz scenariusza na mapie, jak w filmach dokumentalnych – wspólny dla studia
// (studio/js/mapa-ramka.js) i prawdziwej mapy historycznej (wspolne/kronika/kronika-mapa.js).
//
// W czasie kroniki na mapie zostają tylko państwa (podkład) i obiekty kroniki – wszystkie inne obiekty mapy
// i cały interfejs (nagłówek, oś lat, dolny pasek, panele, przyciski) znikają. Kamera przelatuje do wybranych
// miejsc albo płynie w trakcie sceny (za rysującą się strzałką, wzdłuż trasy), strzałki ruchów wojsk rysują się
// na oczach widza, punkty pulsują, obszary pojawiają się płynnie, nad nimi wyskakują dymki z tekstem,
// a plansze pokazują tytuły i podsumowania. Wszystko z obiektów, które już są na mapie (scenariusz podaje ich id).
// Do tego zdjęcia i krótkie filmy (kroki „zdjecie” i „film”): duża plansza na środku ekranu albo ramka przy miejscu
// na mapie, z podpisem i źródłem; w czasie filmu z dźwiękiem muzyka kroniki cichnie.
//
// Ruch myszką, kliknięcie, kółko myszy albo dotyk wstrzymują kronikę i pokazują pasek sterowania.
// Kronika wraca sama po 5 s bez ruchu – a gdy otwarta jest karta opisu obiektu (klik w obiekt kroniki),
// dopiero 5 s po jej zamknięciu. Przycisk ⏸ zatrzymuje na stałe (do ▶). Spacja = ▶/⏸,
// ← / → = poprzednia / następna scena; inne skróty klawiszowe w czasie kroniki nie działają.
//
// Format scenariusza (plik studio/kroniki/<nazwa>.json, opublikowany: mapa-historyczna/kroniki/<nazwa>.json) – opis
// w studio/CZYTAJ-MNIE.md, rozdział „Kroniki”. Instrukcja dla mapy: wspolne/kronika/CZYTAJ-MNIE.md.

import { GROTY, grotRuchu, kreskaRodzaju, nakladkaRodzaju, katStrzalki } from './kronika-rysunki.js';
import { svgSymbolu } from './kronika-symbole.js';
import { utworzMuzyke, czyStylMuzyki } from './kronika-muzyka.js';

const PO_BEZRUCHU = 5000;                 // ms bez ruchu myszki do automatycznego wznowienia
const DOMYSLNE = { obiekt: 6, napis: 5, plansza: 5, czekaj: 2, lot: 2.5, rysowanie: 2.6, porownanie: 12, zdjecie: 7, film: 10 };   // sekundy
const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
/** Czas sceny po zmianie „wszystkie sceny krócej / dłużej” (pole kroniki "zmianaCzasu", w sekundach); najmniej 1 s. */
export const czasZeZmiana = (sekundy, zmiana) => Math.max(1, sekundy + (Number(zmiana) || 0));
export const ZMIANA_CZASU = { min: -5, max: 10 };
const TYPY = ['kamera', 'obiekt', 'napis', 'plansza', 'porownanie', 'zdjecie', 'film', 'czekaj', 'wyczysc', 'rok'];
const NAZWY_TYPOW = { znacznik: 'Wydarzenie', ruch: 'Ruch wojsk', deportacja: 'Deportacja', obszar: 'Obszar', napis: 'Miejsce', zdjecie: 'Zdjęcie', film: 'Film' };
/** Rozszerzenia plików zdjęć i filmów (lista w edytorze, kopiowanie przy publikacji). */
export const PLIKI_ZDJEC = /\.(jpe?g|png|webp|gif|avif)$/i;
export const PLIKI_FILMOW = /\.(mp4|webm|ogv|m4v)$/i;
const PRZERWANE = Symbol('przerwane');
const punkt = p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(+v));
/** Kolory stron na planszy porównania (oś / alianci / inne – jak w oknie „Potencjał”). */
export const KOLORY_STRON = { os: '#e5534b', alianci: '#4a90e2', inne: '#a0a8b0' };

/** Trasa strzałki podzielona w punktach o podanych numerach (od 1 do przedostatniego): [[pkt…], [pkt…]…]. */
export function podzielTrase(pkt, podziel) {
  const n = pkt?.length ?? 0;
  const ciecia = [...new Set((Array.isArray(podziel) ? podziel : []).map(Number).filter(i => Number.isInteger(i) && i >= 1 && i <= n - 2))].sort((a, b) => a - b);
  if (!ciecia.length) return [pkt];
  const czesci = [];
  let od = 0;
  for (const c of [...ciecia, n - 1]) { czesci.push(pkt.slice(od, c + 1)); od = c; }
  return czesci;
}

/** Liczba po polsku: 7 100 000 → „7,1 mln”, 2770 → „2 770”. */
export function liczbaPl(n) {
  if (!Number.isFinite(n)) return '–';
  const pl = (x, m) => x.toLocaleString('pl-PL', { maximumFractionDigits: m });
  const a = Math.abs(n);
  if (a >= 1e9) return `${pl(n / 1e9, a >= 1e11 ? 0 : 1)} mld`;
  if (a >= 1e6) return `${pl(n / 1e6, a >= 1e8 ? 0 : 1)} mln`;
  return pl(n, a < 10 ? 2 : a < 100 ? 1 : 0);
}

/** Pierwsze zdania opisu (do ok. 170 znaków) – tekst dymka, gdy scenariusz go nie podaje. */
export function krotkiOpis(opis, max = 170) {
  const t = String(opis ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  // koniec zdania: . ! ? i wielka litera (albo cudzysłów, cyfra) po spacji – ale nie po skrócie (gen., feldmarsz., ok., r.…)
  const SKROTY = /(^|\s)(gen|feldmarsz|marsz|adm|płk|ppłk|kpt|por|mjr|ok|tzw|m\.in|św|dr|nr|r|ur|zm|tys|mln|mld|im|ul|pn|płd|wsch|zach|ks|bp|abp|kard|św|prof|inż|ang|niem|ros|fr|wł|ros|tj|np|itd|itp|dz|godz|km|tzn|płn|n\.e|p\.n\.e|[A-ZŁŚŻ])\.$/;
  const zdania = [];
  let od = 0;
  for (const m of t.matchAll(/[.!?]+(?=\s+[A-ZĄĆĘŁŃÓŚŹŻ0-9„"(])/g)) {
    const koniec = m.index + m[0].length;
    const przed = t.slice(Math.max(od, m.index - 14), koniec);
    if (m[0] === '.' && (SKROTY.test(przed) || /(^|\s)\d+\.$/.test(przed))) continue;   // skrót albo liczebnik („2. Grupa”)
    zdania.push(t.slice(od, koniec).trim());
    od = koniec;
  }
  zdania.push(t.slice(od).trim());
  let w = '';
  for (const z of zdania.filter(Boolean)) {
    if (w && `${w} ${z}`.length > max) break;
    w = w ? `${w} ${z}` : z;
  }
  w = w || t;
  return w.length > max + 40 ? `${w.slice(0, max).replace(/\s+\S*$/, '')}…` : w;
}

/**
 * Sprawdza scenariusz i dzieli kroki na sceny (krok z "razem": true dołącza do poprzedniej sceny).
 * Zwraca { tytul, opis, mapa, rok, sceny: [[krok…]…], bledy: [tekst…] }.
 */
export function przygotujScenariusz(s) {
  const bledy = [];
  if (!s || typeof s !== 'object') return { sceny: [], bledy: ['plik nie zawiera scenariusza (obiektu JSON)'] };
  const kroki = Array.isArray(s.kroki) ? s.kroki : [];
  if (!kroki.length) bledy.push('brak kroków (pole "kroki")');
  const sceny = [];
  kroki.forEach((k, i) => {
    const nr = `krok ${i + 1}`;
    if (!k || typeof k !== 'object' || !TYPY.includes(k.typ)) { bledy.push(`${nr}: nieznany typ „${k?.typ ?? ''}” (możliwe: ${TYPY.join(', ')})`); return; }
    if (k.typ === 'obiekt' && !k.id) bledy.push(`${nr}: brak "id" obiektu`);
    if (k.typ === 'obiekt' && k.kamera != null && ![true, false, 'sledz'].includes(k.kamera)) bledy.push(`${nr}: "kamera" może być true, false albo "sledz"`);
    if (k.typ === 'kamera') {
      const trasa = Array.isArray(k.trasa) && k.trasa.length >= 2 && k.trasa.every(punkt);
      if (!trasa && !(punkt(k.srodek) && Number.isFinite(+k.zoom))) bledy.push(`${nr}: kamera potrzebuje "srodek": [szer, dł] i "zoom" albo "trasa": [[szer, dł], …]`);
    }
    if (k.typ === 'napis' && !punkt(k.gdzie)) bledy.push(`${nr}: napis potrzebuje "gdzie": [szer, dł]`);
    if (k.typ === 'rok' && !Number.isInteger(+k.rok)) bledy.push(`${nr}: brak "rok"`);
    if ((k.typ === 'zdjecie' || k.typ === 'film') && !k.plik) bledy.push(`${nr}: ${k.typ === 'film' ? 'film' : 'zdjęcie'} potrzebuje "plik" (np. studio/kroniki/media/westerplatte.jpg)`);
    if ((k.typ === 'zdjecie' || k.typ === 'film') && k.pokaz === 'mapa' && !punkt(k.gdzie)) bledy.push(`${nr}: ${k.typ === 'film' ? 'film' : 'zdjęcie'} przy miejscu na mapie potrzebuje "gdzie": [szer, dł]`);
    if (k.po != null && !(Number(k.po) >= 0)) bledy.push(`${nr}: "po" to liczba sekund (opóźnienie startu w scenie)`);
    if (k.odcinek != null && !(Array.isArray(k.odcinek) && k.odcinek.length === 2 && k.odcinek.every(x => Number.isInteger(+x) && +x >= 0) && +k.odcinek[0] < +k.odcinek[1]))
      bledy.push(`${nr}: "odcinek" to dwa numery punktów trasy [od, do], np. [0, 2]`);
    if (k.typ === 'rok' && k.tlo != null && !Number.isInteger(+k.tlo)) bledy.push(`${nr}: "tlo" to rok mapy w tle`);
    if (k.podziel != null && !(Array.isArray(k.podziel) && k.podziel.every(x => Number.isInteger(+x) && +x >= 1))) bledy.push(`${nr}: "podziel" to lista numerów punktów trasy, np. [1]`);
    if (k.typ === 'porownanie') {
      if (k.zrodlo === 'reczne') { if (!Array.isArray(k.wiersze) || !k.wiersze.length) bledy.push(`${nr}: porównanie ręczne potrzebuje "wiersze"`); }
      else if (!Array.isArray(k.panstwa) || k.panstwa.length !== 2 || !Array.isArray(k.wskazniki) || !k.wskazniki.length) bledy.push(`${nr}: porównanie z danych potrzebuje "panstwa": [A, B] i "wskazniki"`);
    }
    const krok = { ...k, nr: i };
    if (k.razem && sceny.length) sceny.at(-1).push(krok);
    else sceny.push([krok]);
  });
  if (s.zmianaCzasu != null && !Number.isFinite(+s.zmianaCzasu)) bledy.push('"zmianaCzasu" (sekundy dodane do każdej sceny) musi być liczbą, np. 1 albo -1');
  if (s.tlo != null && !Number.isInteger(+s.tlo)) bledy.push('"tlo" (rok mapy w tle) musi być rokiem, np. 1940');
  return { tytul: s.tytul || 'Kronika', opis: s.opis ?? '', mapa: s.mapa ?? 'mapa-historyczna', rok: Number.isInteger(+s.rok) ? +s.rok : null,
    tlo: s.tlo != null && Number.isInteger(+s.tlo) ? +s.tlo : null,
    zmianaCzasu: Number.isFinite(+s.zmianaCzasu) ? Math.min(ZMIANA_CZASU.max, Math.max(ZMIANA_CZASU.min, +s.zmianaCzasu)) : 0, muzyka: s.muzyka === undefined ? 'wbudowana' : s.muzyka, sceny, bledy };
}

/**
 * mapa – mapa Leaflet; L – biblioteka Leaflet
 * obiekt(id, rok) → obiekt z pliku mapy albo null
 * ksztaltObszaru(obiekt, rok) → wielokąty Leaflet [[[szer, dł]…]…] albo null
 * rok() → bieżący rok mapy; ustawRok(r) → Promise (koniec, gdy mapa narysowała ten rok)
 * naZmiane(stan) – po każdej zmianie stanu (np. przycisk na pasku mapy)
 * symbole() → katalog symboli mapy (wspolne/symbole.js); potencjal() → Promise z danymi „Potencjał” (plansze porównań);
 * flaga(kod) → adres obrazka flagi; muzykaPlik(sciezka) → Promise z adresem pliku muzyki z folderu projektu
 * mediaPlik(sciezka) → Promise z adresem zdjęcia albo filmu (domyślnie to samo co muzykaPlik)
 */
export function utworzKronike({ mapa, L, obiekt, ksztaltObszaru, rok, ustawRok, naZmiane = () => {},
  symbole = () => null, potencjal = async () => null, flaga = () => null, muzykaPlik = async () => null, mediaPlik = null }) {
  const muzyka = utworzMuzyke();
  const adresyMedia = new Map();           // ścieżka → Promise z adresem (zdjęcia wczytują się zawczasu)
  function adresMedia(sciezka) {
    const s = String(sciezka ?? '');
    if (!adresyMedia.has(s)) {
      const p = Promise.resolve((mediaPlik ?? muzykaPlik)(s));
      p.catch(() => adresyMedia.delete(s));
      adresyMedia.set(s, p);
    }
    return adresyMedia.get(s);
  }
  let zrodloMuzyki = null;                 // 'wbudowana' | adres pliku | null
  // ---------- warstwy ----------
  if (!mapa.getPane('kronika')) {
    mapa.createPane('kronika').style.zIndex = 600;
    mapa.createPane('kronikaDymki').style.zIndex = 640;
    mapa.getPane('kronika').style.pointerEvents = 'none';          // klikalne są tylko obiekty kroniki (CSS)
    mapa.getPane('kronikaDymki').style.pointerEvents = 'none';
  }
  if (!mapa.getPane('kronikaZnaki')) {                              // znaczniki nad strzałkami, pod dymkami
    mapa.createPane('kronikaZnaki').style.zIndex = 630;
    mapa.getPane('kronikaZnaki').style.pointerEvents = 'none';
  }
  const rend = L.svg({ pane: 'kronika', padding: 0.5 });
  const grupa = L.layerGroup().addTo(mapa);
  const kontener = mapa.getContainer();
  const opisy = new Map();                 // klucz w data-kronika → obiekt mapy (karta opisu)
  let nrOpisu = 0;
  function oznacz(warstwa, o) {
    const el = warstwa.getElement?.();
    if (!el || !o) return;
    const k = String(++nrOpisu);
    opisy.set(k, o);
    el.dataset.kronika = k;
  }

  // ---------- zegar (stoi w czasie pauzy) ----------
  let czas = 0, ostatnia = null, raf = null;
  let biegnie = false;                     // czy zegar idzie (stan 'gra')
  let pokolenie = 0;                       // zmiana = przerwanie bieżących kroków (skok, koniec)
  const czekajace = new Set();             // { cel, ok, pok }
  const klatki = new Set();                // funkcje wywoływane w każdej klatce
  function petla(t) {
    if (ostatnia != null && biegnie) czas += Math.min(100, t - ostatnia);
    ostatnia = t;
    for (const f of [...klatki]) f();
    for (const w of [...czekajace]) {
      if (w.pok !== pokolenie) { czekajace.delete(w); w.ok(false); } else if (czas >= w.cel) { czekajace.delete(w); w.ok(true); }
    }
    raf = requestAnimationFrame(petla);
  }
  const czekaj = ms => new Promise(ok => czekajace.add({ cel: czas + ms, ok, pok: pokolenie }));
  async function poczekaj(ms) { if (!(await czekaj(ms))) throw PRZERWANE; }
  const lagodnie = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  /** Animacja zależna od zegara kroniki (t 0 → 1). */
  function animuj(ms, krok, wygladzaj = true) {
    const start = czas, pok = pokolenie;
    return new Promise((ok, zle) => {
      const f = () => {
        if (pok !== pokolenie) { klatki.delete(f); zle(PRZERWANE); return; }
        const t = Math.min(1, (czas - start) / ms);
        krok(wygladzaj ? lagodnie(t) : t);
        if (t >= 1) { klatki.delete(f); ok(); }
      };
      klatki.add(f);
      f();
    });
  }
  const sprawdz = pok => { if (pok !== pokolenie) throw PRZERWANE; };

  // ---------- stan ----------
  let scen = null;                         // przygotowany scenariusz
  let indeks = 0;                          // bieżąca scena
  let stan = 'stop';                       // stop | start | gra | pauza | pauza-auto | powrot | koniec
  let rokKroniki = null;                   // rok obiektów kroniki (z którego pliku są strzałki, znaczniki, obszary)
  let tloKroniki = null;                   // rok mapy w tle (np. 1940 – granice tuż przed wydarzeniami z 1941)
  let kamera = null;                       // ostatnie ustawienie kamery: (czas lotu w s) => void
  let ostatniRuch = 0;
  let pozycja = null;                      // ostatnie położenie myszy (fałszywe „mousemove” bez ruchu są pomijane)
  let ciszaDo = 0;                         // chwilę po ▶ ruch ręki odsuwanej od przycisku nie zatrzymuje kroniki
  let pasek = null, plansze = null, karta = null, czasUkrycia = null;

  let snapMapy = null;                     // zoomSnap mapy sprzed kroniki (w kronice kamera płynie także ułamkowym zoomem)
  function ustawStan(s) {
    if (s !== 'stop' && snapMapy == null) { snapMapy = mapa.options.zoomSnap ?? 1; mapa.options.zoomSnap = 0; }
    if (s === 'stop' && snapMapy != null) {
      mapa.options.zoomSnap = snapMapy;
      snapMapy = null;
      mapa.setView(mapa.getCenter(), Math.round(mapa.getZoom()), { animate: false });
    }
    if (s !== 'gra') koniecKlatek();
    if (s === 'stop') zapasRysowania(false); else if (stan === 'stop') zapasRysowania(true);
    stan = s;
    biegnie = s === 'gra';
    if (s === 'gra' || s === 'powrot') muzyka.wznow();
    else if (s === 'pauza') muzyka.pauza();
    else if (s === 'pauza-auto') muzyka.przycisz();
    else if (s === 'koniec' || s === 'stop') muzyka.stop();
    document.body.classList.toggle('kronika-trwa', s !== 'stop');
    kontener.classList.toggle('kronika-wstrzymana', s === 'pauza' || s === 'pauza-auto');
    plansze?.classList.toggle('wstrzymane', s !== 'gra');            // zdjęcia stoją (powolne przybliżanie), filmy pauzują
    odswiezPasek();
    // pasek wyskakuje przy pauzie, powrocie i końcu; w czasie gry tylko chowa się, jeśli był widoczny
    if (s !== 'gra' && s !== 'start') pokazPasek();
    else if (s === 'gra' && pasek && !pasek.classList.contains('schowany')) pokazPasek();
    naZmiane(s);
  }

  // ---------- kamera ----------
  // Zatrzymanie lotu bez animacji. (mapa.stop() w Leaflet dokańcza przybliżenie animacją, która potrafi
  // nadpisać kamerę ustawioną zaraz potem – np. przy skoku do innej sceny.)
  function zatrzymajKamere() { koniecKlatek(); mapa.setView(mapa.getCenter(), mapa.getZoom(), { animate: false }); }
  const MARGINES = { paddingTopLeft: [70, 70], paddingBottomRight: [70, 90] };
  const kameraNa = (srodek, zoom) => lot => (koniecKlatek(), lot == null || lot <= 0
    ? mapa.setView(srodek, zoom, { animate: false }) : mapa.flyTo(srodek, zoom, { duration: lot }));
  const kameraGranice = (b, maxZoom = 6) => lot => (koniecKlatek(), lot == null || lot <= 0
    ? mapa.fitBounds(b, { ...MARGINES, maxZoom, animate: false }) : mapa.flyToBounds(b, { ...MARGINES, maxZoom, duration: lot }));
  function lotKamery(ustaw) { kamera = ustaw; ustaw(null); }
  async function lec(ustaw, lot) {
    kamera = ustaw;
    ustaw(lot);
    await poczekaj(lot * 1000 + 150);
  }
  /**
   * Kamera ustawiana w każdej klatce (płynie w trakcie sceny). W pauzie stoi – widz może przesuwać mapę.
   * Jak flyTo w Leaflet: w klatce warstwy tylko się przesuwają i skalują (transformacja CSS), a pełne
   * przerysowanie granic państw jest dopiero na końcu ruchu albo po większym przesunięciu – inaczej każda klatka
   * przeliczałaby wszystkie granice od nowa (ekran przygasał i szarpał).
   */
  let ruchKamery = null;                   // { srodek, zoom } z ostatniego pełnego przerysowania
  function kameraKlatka(srodek, zoom) {
    kamera = kameraNa(srodek, zoom);
    if (!biegnie) return;
    if (ruchKamery) {
      const r = mapa.getSize();
      const px = mapa.project(srodek, zoom).distanceTo(mapa.project(ruchKamery.srodek, zoom));
      if (px > Math.min(r.x, r.y) * 0.45 || Math.abs(zoom - ruchKamery.zoom) > 0.4) koniecKlatek();
    }
    if (!ruchKamery) { ruchKamery = { srodek, zoom }; mapa._moveStart(true, false); }
    mapa._move(srodek, zoom, null, true);
    mapa.fire('zoom').fire('move');        // warstwy (granice, znaczniki, podkład) przesuwają się za kamerą
  }
  function koniecKlatek() {
    if (!ruchKamery) return;
    ruchKamery = null;
    mapa._moveEnd(true);
  }
  // Na czas kroniki warstwy rysują zapas wokół widoku (płynna kamera nie odsłania pustych brzegów).
  const zapasy = new Map();
  function zapasRysowania(wl) {
    for (const r of Object.values(mapa._layers ?? {})) {
      if (!(r instanceof L.Renderer)) continue;
      if (wl) { if (!zapasy.has(r)) zapasy.set(r, r.options.padding); r.options.padding = Math.max(r.options.padding ?? 0.1, 0.8); }
      else if (zapasy.has(r)) r.options.padding = zapasy.get(r);
      r._update?.();
    }
    if (!wl) zapasy.clear();
  }
  const P = L.Projection.SphericalMercator;
  /** Punkt na łamanej (rzut Merkatora) w ułamku t długości. */
  function naTrasie(pts, t) {
    const xy = pts.map(p => P.project(L.latLng(p)));
    const dl = [0];
    for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + xy[i].distanceTo(xy[i - 1]));
    const cel = dl.at(-1) * t;
    let i = 1;
    while (i < dl.length - 1 && dl[i] < cel) i++;
    const u = Math.min(1, (cel - dl[i - 1]) / ((dl[i] - dl[i - 1]) || 1));
    return P.unproject(L.point(xy[i - 1].x + (xy[i].x - xy[i - 1].x) * u, xy[i - 1].y + (xy[i].y - xy[i - 1].y) * u));
  }
  /** Kamera płynie wzdłuż trasy (panorama), zoom zmienia się płynnie od bieżącego do "zoom". */
  async function przelot(k) {
    const pts = k.trasa.map(p => L.latLng(+p[0], +p[1]));
    const zOd = Number.isFinite(+k.zoomOd) ? +k.zoomOd : mapa.getZoom();
    const zDo = Number.isFinite(+k.zoom) ? +k.zoom : zOd;
    if (mapa.getCenter().distanceTo(pts[0]) > 30000 || Math.abs(mapa.getZoom() - zOd) > 0.2) await lec(kameraNa(pts[0], zOd), Number(k.dolot ?? 1.2));
    await animuj(czasZeZmiana(Number(k.lot) || 6, scen?.zmianaCzasu) * 1000, t => kameraKlatka(naTrasie(pts, t), zOd + (zDo - zOd) * t), k.plynnie !== false);
    koniecKlatek();
  }

  // ---------- rysowanie obiektów ----------
  function dodaj(l) { grupa.addLayer(l); return l; }
  /** Usuwa to, co narysowała kronika (zostawObszary – bez zajętych ziem, np. przy tle mapy z wcześniejszego roku). */
  function wyczysc(natychmiast = false, zostawObszary = false) {
    const stare = grupa.getLayers().filter(l => !(zostawObszary && l._kronikaObszar));
    if (zostawObszary) { for (const [kl, o] of opisy) if (o.typ !== 'obszar') opisy.delete(kl); } else opisy.clear();
    if (natychmiast || !stare.length) { stare.forEach(l => grupa.removeLayer(l)); return; }
    for (const l of stare) l.getElement?.()?.classList.add('kronika-znika');
    setTimeout(() => stare.forEach(l => grupa.removeLayer(l)), 600);
  }

  function dymek(ll, { tytul, data, tekst, kolor, o, odstep = 18 }) {
    const html = `<div class="kronika-dymek" style="--k:${esc(kolor || '#efc686')};--odstep:${Math.round(odstep)}px" title="${o ? 'Kliknij, żeby przeczytać cały opis' : ''}">` +
      (tytul ? `<b class="kd-tytul">${esc(tytul)}</b>` : '') + (data ? `<span class="kd-data">${esc(data)}</span>` : '') +
      (tekst ? `<span class="kd-tekst">${esc(tekst)}</span>` : '') + '</div>';
    const m = L.marker(ll, { pane: 'kronikaDymki', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html }) });
    dodaj(m);
    const el = () => m.getElement()?.querySelector('.kronika-dymek');
    if (o) { const e = el(); if (e) { const k = String(++nrOpisu); opisy.set(k, o); e.dataset.kronika = k; } }
    requestAnimationFrame(() => el()?.classList.add('widoczny'));
    const ustawStrone = () => el()?.classList.toggle('pod', mapa.latLngToContainerPoint(m.getLatLng()).y < 200);
    ustawStrone();
    return {
      przesun(nowe) { m.setLatLng(nowe); ustawStrone(); },
      zamknij() { el()?.classList.remove('widoczny'); el()?.classList.add('znika'); setTimeout(() => grupa.removeLayer(m), 450); }
    };
  }

  /** Strzałka ruchu wojsk / deportacji – wygląd jak na mapie (wspolne/ruchy.js), rysowana od początku do grotu. */
  function linia(o, pelny = o) {
    const pts = (o.pkt ?? []).map(p => L.latLng(p[0], p[1]));
    if (pts.length < 2) return null;
    const dep = o.typ === 'deportacja';
    const g = Number(o.grubosc) || 4;
    const kolor = o.kolor || '#ffd740';
    const rodzaj = dep ? null : o.rodzajRuchu || null;
    const kreska = dep ? `0.1 ${g * 2 + 4}` : (rodzaj && kreskaRodzaju(rodzaj, g)) || null;
    const wsp = { pane: 'kronika', renderer: rend, interactive: false, lineJoin: 'round' };
    const czesci = [];
    if (dep) czesci.push(dodaj(L.polyline([], { ...wsp, color: kolor, weight: Math.max(1.5, g / 3), opacity: 0.6 })));
    czesci.push(dodaj(L.polyline([], { ...wsp, className: 'kronika-linia', color: kolor, weight: g, opacity: 0.97, lineCap: 'round', dashArray: kreska })));
    const nak = rodzaj ? nakladkaRodzaju(rodzaj, g) : null;
    if (nak) czesci.push(dodaj(L.polyline([], { ...wsp, color: nak.kolor, weight: nak.grubosc, opacity: 0.95, lineCap: 'butt', dashArray: nak.kreska })));
    // szeroka, niewidoczna linia nad strzałką – łatwiej w nią kliknąć (karta opisu)
    const pole = dodaj(L.polyline([], { ...wsp, className: 'kronika-pole', color: kolor, weight: Math.max(18, g + 14), opacity: 0, lineCap: 'round' }));
    czesci.push(pole);
    oznacz(pole, pelny);
    const r = Math.round(12 + g * 3);
    const grot = dep ? GROTY.otwarty(esc(kolor)) : grotRuchu(rodzaj, esc(kolor));
    const glowa = dodaj(L.marker(pts[0], { pane: 'kronika', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-grot', iconSize: [r, r], iconAnchor: [r / 2, r / 2], html: `<svg width="${r}" height="${r}" viewBox="0 0 22 22">${grot}</svg>` }) }));
    oznacz(glowa, pelny);
    const xy = pts.map(p => P.project(p));
    const dl = [0];
    for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + xy[i].distanceTo(xy[i - 1]));
    const razem = dl.at(-1) || 1;
    function postep(t) {
      const cel = razem * Math.max(0.001, t);
      let i = 1;
      while (i < dl.length - 1 && dl[i] < cel) i++;
      const u = Math.min(1, (cel - dl[i - 1]) / ((dl[i] - dl[i - 1]) || 1));
      const czubek = P.unproject(L.point(xy[i - 1].x + (xy[i].x - xy[i - 1].x) * u, xy[i - 1].y + (xy[i].y - xy[i - 1].y) * u));
      const sciezka = [...pts.slice(0, i), czubek];
      for (const c of czesci) c.setLatLngs(sciezka);
      glowa.setLatLng(czubek);
      const svg = glowa.getElement()?.querySelector('svg');
      if (svg) svg.style.transform = `rotate(${katStrzalki(pts[i - 1], i === pts.length - 1 && u >= 1 ? pts[i] : czubek)}deg)`;
      return czubek;
    }
    return { postep, kolor, start: pts[0], granice: L.latLngBounds(pts) };
  }

  /** Znacznik: jego symbol z katalogu mapy (większy niż na mapie, nad strzałkami), w swojej scenie animowany i pulsujący. */
  function znak(ll, o) {
    const kolor = o.kolor || '#ffd740';
    const def = symbole()?.symbole?.[o.symbol];
    const px = Math.round(64 * Math.min(1.25, Math.max(0.85, Math.sqrt(Number(o.rozmiar) || 1))));
    const srodek = def ? svgSymbolu(o.symbol, def.rysunek, kolor, px) : '<b class="kz-kolko"></b>';
    const m = dodaj(L.marker(ll, { pane: 'kronikaZnaki', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-znak', iconSize: [0, 0],
        html: `<div class="kz gra" style="--k:${esc(kolor)};--px:${px}px"><i class="kz-puls"></i><i class="kz-puls"></i><span class="kz-tlo"></span>${srodek}</div>` }) }));
    oznacz(m, o);
    const el = () => m.getElement()?.querySelector('.kz');
    return { px, uspokoj: () => { el()?.classList.remove('gra'); el()?.classList.add('spokojny'); } };
  }

  async function obszar(o, r) {
    const wielokaty = await ksztaltObszaru(o, r).catch(() => null);
    if (!wielokaty?.length) return null;
    const kolor = o.kolor || '#ffd740';
    const w = dodaj(L.polygon(wielokaty, { pane: 'kronika', renderer: rend, interactive: false, className: 'kronika-obszar',
      color: kolor, weight: 2.5, opacity: 0, fillColor: kolor, fillOpacity: 0, dashArray: '8 5' }));
    w._kronikaObszar = true;
    oznacz(w, o);
    return { warstwa: w, kolor, granice: w.getBounds() };
  }

  const tytulObiektu = (o, k) => k.tytul ?? o.nazwa ?? '';
  /** Czas sceny w ms: "czas" kroku (albo domyślny) + zmiana całej kroniki. */
  const msSceny = (k, domyslny) => czasZeZmiana(Number(k.czas) || domyslny, scen?.zmianaCzasu) * 1000;
  /** Trasa strzałki w kroku: cała albo "odcinek": [od, do] (numery punktów od 0). */
  function trasaKroku(o, k) {
    const pkt = o.pkt ?? [];
    if (!Array.isArray(k.odcinek)) return pkt;
    const a = Math.max(0, +k.odcinek[0]), b = Math.min(pkt.length - 1, +k.odcinek[1]);
    return b > a ? pkt.slice(a, b + 1) : pkt;
  }
  const dataObiektu = (o, k) => (k.data === false ? '' : k.data ?? String(o.data ?? '').replace(/\s*\(.*\)\s*$/, ''));
  const tekstObiektu = (o, k) => (k.tekst != null ? k.tekst : krotkiOpis(o.opis));

  /** Krok „obiekt”: z animacją (natychmiast = false) albo od razu w stanie końcowym (przy skoku). */
  async function krokObiekt(k, natychmiast) {
    const pok = pokolenie;
    const r = rokKroniki ?? rok();
    const o = await obiekt(k.id, r);
    sprawdz(pok);
    if (!o) { if (!natychmiast) pokazBlad(`Brak obiektu „${k.id}” w roku ${r}`); return; }
    if (k.tylkoObszar && o.typ !== 'obszar') return;          // przy skoku: po „Wyczyść” z zostawionymi obszarami
    const czasKroku = msSceny(k, DOMYSLNE.obiekt);
    const zDymkiem = k.dymek !== false && !natychmiast;
    const wDymku = kolor => ({ tytul: tytulObiektu(o, k), data: dataObiektu(o, k), tekst: tekstObiektu(o, k), kolor, o });

    if (o.typ === 'ruch' || o.typ === 'deportacja') {
      // "odcinek": [od, do] – tylko część trasy (kolejne odcinki tej samej strzałki mogą być w osobnych scenach);
      // "rodzajRuchu" – wygląd strzałki w kronice (grot, kreska), np. inny dla każdego odcinka
      const baza = { ...o, pkt: trasaKroku(o, k), ...(k.rodzajRuchu ? { rodzajRuchu: k.rodzajRuchu } : {}) };
      const czesci = podzielTrase(baza.pkt, k.podziel);
      if (czesci.length > 1) {                // jedna strzałka mapy pokazana jako kilka (np. na Kalinin, potem na Klin)
        for (let n = 0; n < czesci.length; n++) {
          const c = k.czesci?.[n] ?? {};
          const kc = { ...k, podziel: null, czas: c.czas ?? k.czas,
            tytul: c.tytul ?? `${tytulObiektu(o, k)} (${n + 1}/${czesci.length})`,
            data: c.data ?? (n ? false : k.data), tekst: c.tekst ?? (n ? '' : k.tekst) };
          await krokRuchu({ ...baza, pkt: czesci[n], ...(c.rodzajRuchu ? { rodzajRuchu: c.rodzajRuchu } : {}) }, kc, o, natychmiast, pok);
        }
        return;
      }
      return krokRuchu(baza, k, o, natychmiast, pok);
    }
    if (o.typ === 'znacznik' && Number.isFinite(o.lat)) {
      const ll = L.latLng(o.lat, o.lng);
      const p = znak(ll, o);
      if (natychmiast) { p.uspokoj(); return; }
      await kameraDla(k, L.latLngBounds([ll, ll]));
      const d = zDymkiem ? dymek(ll, { ...wDymku(o.kolor), odstep: p.px / 2 + 4 }) : null;
      await poczekaj(czasKroku);
      d?.zamknij();
      p.uspokoj();
      return;
    }
    if (o.typ === 'obszar') {
      const a = await obszar(o, r);
      sprawdz(pok);
      if (!a) { if (!natychmiast) pokazBlad(`Nie udało się policzyć kształtu obszaru „${o.nazwa ?? k.id}”`); return; }
      const krycie = Number(k.krycie ?? 0.32);
      if (natychmiast) { a.warstwa.setStyle({ opacity: 0.9, fillOpacity: krycie }); return; }
      await kameraDla(k, a.granice);
      const d = zDymkiem ? dymek(a.granice.getCenter(), wDymku(a.kolor)) : null;
      const start = czas;
      await animuj(1400, t => a.warstwa.setStyle({ opacity: 0.9 * t, fillOpacity: krycie * t }));
      await poczekaj(Math.max(0, czasKroku - (czas - start)));
      d?.zamknij();
    }
  }

  /** Strzałka ruchu (cała albo część podzielonej): o – trasa do narysowania, pelny – obiekt mapy (karta opisu). */
  async function krokRuchu(o, k, pelny, natychmiast, pok) {
    const czasKroku = msSceny(k, DOMYSLNE.obiekt);
    const zDymkiem = k.dymek !== false && !natychmiast;
    const wDymku = kolor => ({ tytul: tytulObiektu(pelny, k), data: dataObiektu(pelny, k), tekst: tekstObiektu(pelny, k), kolor, o: pelny });
    {
      const sledz = k.kamera === 'sledz';
      const zSledz = Number.isFinite(+k.zoom) ? +k.zoom : mapa.getZoom();
      if (!natychmiast && (o.pkt?.length ?? 0) >= 2) {
        if (sledz) await lec(kameraNa(L.latLng(o.pkt[0][0], o.pkt[0][1]), zSledz), Number(k.lot ?? 1.4));
        else await kameraDla(k, L.latLngBounds(o.pkt));
        sprawdz(pok);
      }
      const l = linia(o, pelny);    // strzałka powstaje dopiero po locie kamery (grot nie czeka w miejscu startu)
      if (!l) return;
      if (natychmiast) { l.postep(1); return; }
      const ms = Math.min(czasKroku - 600, (Number(k.rysowanie) || DOMYSLNE.rysowanie) * 1000);
      const d = zDymkiem ? dymek(l.start, wDymku(l.kolor)) : null;
      const start = czas;
      let srodek = mapa.getCenter();
      await animuj(Math.max(300, ms), t => {
        const c = l.postep(t);
        d?.przesun(c);
        if (sledz && biegnie) {             // kamera płynie za czubkiem strzałki (z lekkim opóźnieniem)
          srodek = L.latLng(srodek.lat + (c.lat - srodek.lat) * 0.12, srodek.lng + (c.lng - srodek.lng) * 0.12);
          kameraKlatka(srodek, zSledz);
        }
      });
      koniecKlatek();
      await poczekaj(Math.max(0, czasKroku - (czas - start)));
      d?.zamknij();
    }
  }
  /** Kamera do obiektu: "kamera": true – zawsze, false – nigdy, brak – gdy obiektu nie widać w całości. */
  async function kameraDla(k, b) {
    if (k.kamera === false) return;
    const widok = mapa.getBounds().pad(-0.08);
    if (k.kamera !== true && widok.contains(b)) return;
    await lec(kameraGranice(b, Number(k.zoom) || 6), Number(k.lot ?? 1.8));
  }

  async function krokPlansza(k) {
    const el = document.createElement('div');
    el.className = `kronika-plansza${k.styl ? ` ${k.styl}` : ''}`;
    el.innerHTML = (k.tytul ? `<h2>${esc(k.tytul)}</h2>` : '') + (k.podtytul ? `<p class="kp-podtytul">${esc(k.podtytul)}</p>` : '') +
      (k.tekst ? `<p>${esc(k.tekst).replace(/\n/g, '<br>')}</p>` : '');
    plansze.append(el);
    requestAnimationFrame(() => el.classList.add('widoczna'));
    try { await poczekaj(msSceny(k, DOMYSLNE.plansza)); }
    finally { el.classList.remove('widoczna'); el.classList.add('znika'); setTimeout(() => el.remove(), 600); }
  }

  // ---------- plansza porównania (etap 10c) ----------
  /** Dane planszy: { tytul, podtytul, strony: [{ nazwa, kolor, flaga, opis }×2], wiersze: [{ nazwa, uwaga, a, b }], zrodlo }. */
  async function danePorownania(k) {
    const kolory = [k.strony?.[0]?.kolor, k.strony?.[1]?.kolor];
    if (k.zrodlo === 'reczne') {
      const strony = [0, 1].map(i => ({ nazwa: k.strony?.[i]?.nazwa || (i ? 'Strona B' : 'Strona A'), kolor: kolory[i] || (i ? KOLORY_STRON.alianci : KOLORY_STRON.os) }));
      const wart = v => {
        const s = String(v ?? '').trim();
        const n = parseFloat(s.replace(/\s/g, '').replace(',', '.'));
        return { tekst: s || '–', min: Number.isFinite(n) ? n : null, max: Number.isFinite(n) ? n : null };
      };
      return { tytul: k.tytul, podtytul: k.podtytul, strony, zrodlo: k.zrodloOpis ?? '',
        wiersze: (k.wiersze ?? []).map(w => ({ nazwa: w.nazwa ?? '', uwaga: w.jednostka ?? '', a: wart(w.a), b: wart(w.b) })) };
    }
    const p = await potencjal();
    const r = String(k.rok ?? rokKroniki ?? rok());
    const lato = p?.lata?.[r];
    if (!lato) throw new Error(`brak danych porównania dla roku ${r}`);
    const kraje = (k.panstwa ?? []).map(n => lato.panstwa.find(x => x.nazwa === n));
    if (kraje.some(x => !x)) throw new Error(`brak państwa „${(k.panstwa ?? []).find((n, i) => !kraje[i])}” w danych roku ${r}`);
    const strony = kraje.map((x, i) => ({ nazwa: x.nazwa, flaga: x.flaga ? flaga(x.flaga) : null, opis: p.strony?.[x.strona] ?? '',
      kolor: kolory[i] || (i && kraje[0].strona === x.strona ? '#f0a04b' : KOLORY_STRON[x.strona] ?? KOLORY_STRON.inne) }));
    const wart = (v, f) => {
      const m = Number(f?.mnoznik) || 1;
      if (v == null) return { tekst: 'brak danych', min: null, max: null };
      const [a, b] = Array.isArray(v) ? v.map(x => x * m) : [v * m, v * m];
      const j = f?.jednostka && !['szt.'].includes(f.jednostka) ? ` ${f.jednostka}` : '';
      return { tekst: (a === b ? liczbaPl(a) : `${liczbaPl(a)}–${liczbaPl(b)}`) + j, min: a, max: b, liczy: a === b, j };
    };
    // uwaga pod nazwą wiersza: nawias z nagłówka arkusza bez jednostek i bez uwag o innych państwach
    const nazwy = kraje.map(x => x.nazwa);
    const uwaga = id => (/\(([^)]*)\)/.exec(lato.naglowki?.[id] ?? '')?.[1] ?? '').split(/;\s*|,\s*/)
      .filter(c => c && !/^(tys\.|szt\.|mld|mln|dział|%)/i.test(c) && (!c.includes(':') || nazwy.some(n => c.split(':')[0].includes(n))))
      .join('; ');
    const wiersze = (k.wskazniki ?? []).map(id => {
      const w = p.wskazniki.find(x => x.id === id);
      return w ? { nazwa: w.nazwa, uwaga: uwaga(id), a: wart(kraje[0].liczby?.[id], w.format), b: wart(kraje[1].liczby?.[id], w.format) } : null;
    }).filter(Boolean);
    return { tytul: k.tytul ?? `${kraje[0].nazwa} i ${kraje[1].nazwa} w ${r} r.`, podtytul: k.podtytul, strony, wiersze,
      zrodlo: `Dane mapy: ${p.zrodlo ?? 'Potencjał państw'}` };
  }

  async function krokPorownanie(k) {
    const pok = pokolenie;
    let d;
    try { d = await danePorownania(k); } catch (e) { pokazBlad(`Porównanie: ${e.message}`); return; }
    sprawdz(pok);
    const el = document.createElement('div');
    el.className = 'kronika-plansza kronika-porownanie';
    const strona = (s, kl) => `<div class="kpr-strona ${kl}" style="--s:${esc(s.kolor)}">${s.flaga ? `<img src="${esc(s.flaga)}" alt="">` : '<span class="kpr-bez-flagi"></span>'}<b>${esc(s.nazwa)}</b>${s.opis ? `<small>${esc(s.opis)}</small>` : ''}</div>`;
    el.innerHTML = `${d.tytul ? `<h2>${esc(d.tytul)}</h2>` : ''}${d.podtytul ? `<p class="kp-podtytul">${esc(d.podtytul)}</p>` : ''}
      <div class="kpr-glowa">${strona(d.strony[0], 'a')}<span class="kpr-vs">vs</span>${strona(d.strony[1], 'b')}</div>
      <div class="kpr-wiersze">${d.wiersze.map((w, i) => `<div class="kpr-wiersz" style="--i:${i}">
        <div class="kpr-nazwa">${esc(w.nazwa)}${w.uwaga ? `<small>${esc(w.uwaga)}</small>` : ''}</div>
        <div class="kpr-pasy">
          <span class="kpr-wart a">${esc(w.a.tekst)}</span>
          <div class="kpr-pas a" style="--s:${esc(d.strony[0].kolor)}"><i class="kpr-max"></i><i class="kpr-min"></i></div>
          <div class="kpr-pas b" style="--s:${esc(d.strony[1].kolor)}"><i class="kpr-max"></i><i class="kpr-min"></i></div>
          <span class="kpr-wart b">${esc(w.b.tekst)}</span>
        </div></div>`).join('')}</div>
      ${d.zrodlo ? `<p class="kpr-zrodlo">${esc(d.zrodlo)}</p>` : ''}`;
    plansze.append(el);
    requestAnimationFrame(() => el.classList.add('widoczna'));
    const pasy = [...el.querySelectorAll('.kpr-wiersz')].map((w, i) => {
      const r = d.wiersze[i];
      const skala = Math.max(r.a.max ?? 0, r.b.max ?? 0) || 1;
      return { w, r, skala };
    });
    const krok = 450, wzrost = 1100;
    try {
      await animuj(pasy.length * krok + wzrost + 300, t => {
        const ms = t * (pasy.length * krok + wzrost + 300);
        pasy.forEach(({ w, r, skala }, i) => {
          const u = Math.max(0, Math.min(1, (ms - 300 - i * krok) / wzrost));
          const e = 1 - (1 - u) ** 3;
          w.classList.toggle('widoczny', ms > 300 + i * krok - 200);
          for (const [kl, v] of [['a', r.a], ['b', r.b]]) {
            const pas = w.querySelector(`.kpr-pas.${kl}`);
            pas.querySelector('.kpr-min').style.width = `${((v.min ?? 0) / skala) * 100 * e}%`;
            pas.querySelector('.kpr-max').style.width = `${((v.max ?? 0) / skala) * 100 * e}%`;
            if (v.liczy) w.querySelector(`.kpr-wart.${kl}`).textContent = u >= 1 ? v.tekst : liczbaPl(v.min * e) + v.j;   // liczby rosną razem z paskiem
          }
        });
      }, false);
      await poczekaj(Math.max(0, msSceny(k, DOMYSLNE.porownanie) - (pasy.length * krok + wzrost + 300)));
    } finally { el.classList.remove('widoczna'); el.classList.add('znika'); setTimeout(() => el.remove(), 600); }
  }

  // ---------- zdjęcia i filmy ----------
  /** Czeka (najdłużej 8 s), aż przeglądarka zna długość filmu. */
  const metadane = v => new Promise(ok => {
    if (v.readyState >= 1) { ok(); return; }
    v.addEventListener('loadedmetadata', () => ok(), { once: true });
    v.addEventListener('error', () => ok(), { once: true });
    setTimeout(ok, 8000);
  });
  const podpisMedia = k => (k.tytul || k.podpis || k.zrodlo) ? `<figcaption>${k.tytul ? `<b>${esc(k.tytul)}</b>` : ''}${k.podpis ? `<span>${esc(k.podpis)}</span>` : ''}${k.zrodlo ? `<small>${esc(k.zrodlo)}</small>` : ''}</figcaption>` : '';
  /**
   * Zdjęcie albo film: "pokaz": "plansza" (domyślnie – duża plansza na środku, zdjęcie powoli się przybliża) albo "mapa"
   * (ramka przy miejscu "gdzie"). Film gra tylko, gdy kronika gra (pauza = pauza filmu); "od" / "do" – fragment w sekundach,
   * "dzwiek": false – bez dźwięku. Czas sceny filmu = długość (fragmentu) filmu, chyba że podano "czas".
   */
  async function krokMedia(k) {
    const pok = pokolenie;
    const film = k.typ === 'film';
    const adres = await adresMedia(k.plik).catch(() => null);
    sprawdz(pok);
    if (!adres) { pokazBlad(`Nie znaleziono pliku „${k.plik}”`); return; }
    const od = Math.max(0, Number(k.od) || 0), doS = Number(k.do) > od ? Number(k.do) : null;
    let media, ms;
    if (film) {
      media = document.createElement('video');
      media.preload = 'auto';
      media.playsInline = true;
      media.muted = k.dzwiek === false;
      media.src = adres;
      await metadane(media);
      sprawdz(pok);
      if (od) media.currentTime = od;
      const dl = (doS ?? media.duration) - od;
      ms = Number(k.czas) > 0 ? msSceny(k, DOMYSLNE.film) : (Number.isFinite(dl) && dl > 0 ? dl : DOMYSLNE.film) * 1000;
    } else {
      media = new Image();
      media.decoding = 'async';
      media.alt = k.tytul ?? '';
      media.src = adres;
      ms = msSceny(k, DOMYSLNE.zdjecie);
    }
    media.className = 'km-plik';
    const naMapie = k.pokaz === 'mapa' && punkt(k.gdzie);
    const ruch = !film && k.ruch !== false ? ' km-ruch' : '';
    const html = `<figure class="km-figura${film ? ' km-film' : ''}" style="--czas:${Math.round(ms)}ms"><div class="km-okno${ruch}"></div>${podpisMedia(k)}</figure>`;
    let el, znacznik = null;
    if (naMapie) {
      znacznik = dodaj(L.marker(L.latLng(+k.gdzie[0], +k.gdzie[1]), { pane: 'kronikaDymki', interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html: `<div class="kronika-media-mapa">${html}</div>` }) }));
      el = znacznik.getElement()?.querySelector('.kronika-media-mapa');
      if (el && mapa.latLngToContainerPoint(znacznik.getLatLng()).y < mapa.getSize().y * 0.45) el.classList.add('pod');
    } else {
      el = document.createElement('div');
      el.className = 'kronika-plansza kronika-media';
      el.innerHTML = html;
      plansze.append(el);
    }
    if (!el) return;
    el.querySelector('.km-okno').append(media);
    const opis = { typ: k.typ, nazwa: k.tytul || (film ? 'Film' : 'Zdjęcie'), opis: k.podpis ?? '', zrodloInformacji: k.zrodlo ?? '', obraz: film ? null : adres, kolor: '#efc686' };
    { const kl = String(++nrOpisu); opisy.set(kl, opis); el.dataset.kronika = kl; }
    requestAnimationFrame(() => el.classList.add('widoczna'));
    // film gra razem z zegarem kroniki: pauza kroniki = pauza filmu
    let probuje = false, przyciszona = false;
    const synchro = () => {
      if (!film) return;
      if (biegnie && media.paused && !media.ended && !probuje && !(doS && media.currentTime >= doS)) {
        probuje = true;
        media.play().catch(() => { if (!media.muted) { media.muted = true; return media.play(); } }).catch(() => {}).finally(() => { probuje = false; });
      } else if ((!biegnie || (doS && media.currentTime >= doS)) && !media.paused) media.pause();
      const dzwiek = !media.muted && !media.paused;
      if (dzwiek !== przyciszona) { przyciszona = dzwiek; muzyka.film(dzwiek); }
    };
    klatki.add(synchro);
    try { await poczekaj(ms); }
    finally {
      klatki.delete(synchro);
      if (film) { media.pause(); if (przyciszona) muzyka.film(false); }
      el.classList.remove('widoczna');
      el.classList.add('znika');
      setTimeout(() => { if (znacznik) grupa.removeLayer(znacznik); else el.remove(); if (film) { media.removeAttribute('src'); media.load(); } }, 600);
    }
  }

  /** Napis: dymek w dowolnym miejscu; z "symbol" – także znacznik z symbolem (np. korona stolicy), który zostaje na mapie. */
  async function krokNapis(k, natychmiast) {
    const ll = L.latLng(+k.gdzie[0], +k.gdzie[1]);
    const z = k.symbol ? znak(ll, { symbol: k.symbol, kolor: k.kolor || '#efc686', rozmiar: k.rozmiar, nazwa: k.tytul, opis: k.tekst, typ: 'napis' }) : null;
    if (natychmiast) { z?.uspokoj(); return; }
    const d = k.dymek === false ? null : dymek(ll, { tytul: k.tytul, tekst: k.tekst, kolor: k.kolor, odstep: z ? z.px / 2 + 4 : 18 });
    try { await poczekaj(msSceny(k, DOMYSLNE.napis)); } finally { d?.zamknij(); z?.uspokoj(); }
  }

  /** Krok „rok”: rok obiektów i rok mapy w tle ("tlo", domyślnie ten sam). */
  async function krokRok(k) {
    const pok = pokolenie;
    rokKroniki = +k.rok;
    tloKroniki = Number.isInteger(+k.tlo) && k.tlo != null ? +k.tlo : rokKroniki;
    if (rok() === tloKroniki) return;
    wyczysc();
    await ustawRok(tloKroniki);
    sprawdz(pok);
  }

  async function wykonaj(k) {
    if (Number(k.po) > 0) await poczekaj(Number(k.po) * 1000);       // opóźnienie startu w scenie
    switch (k.typ) {
      case 'kamera':
        if (Array.isArray(k.trasa)) return przelot(k);
        return lec(kameraNa(L.latLng(+k.srodek[0], +k.srodek[1]), +k.zoom), Number(k.lot ?? DOMYSLNE.lot));
      case 'obiekt': return krokObiekt(k, false);
      case 'napis': return krokNapis(k, false);
      case 'plansza': return krokPlansza(k);
      case 'porownanie': return krokPorownanie(k);
      case 'zdjecie': case 'film': return krokMedia(k);
      case 'czekaj': return poczekaj(msSceny(k, DOMYSLNE.czekaj));
      case 'wyczysc': wyczysc(false, k.zostawObszary === true); return poczekaj(400);
      case 'rok': return krokRok(k);
    }
  }

  /** Stan mapy przed sceną n (skok ⏮ ⏭): rok, narysowane obiekty i kamera bez animacji. */
  async function przygotujScene(n) {
    let r = scen.rok ?? rok(), tl = scen.tlo ?? r, kam = null, rysowane = [];
    for (const sc of scen.sceny.slice(0, n)) {
      for (const k of sc) {
        if (k.typ === 'rok') { r = +k.rok; tl = Number.isInteger(+k.tlo) && k.tlo != null ? +k.tlo : r; rysowane = []; }
        else if (k.typ === 'napis' && k.symbol) rysowane.push(k);
        else if (k.typ === 'wyczysc') rysowane = k.zostawObszary === true ? rysowane.filter(x => x.typ === 'obiekt').map(x => ({ ...x, tylkoObszar: true })) : [];
        else if (k.typ === 'kamera') kam = { k };
        else if (k.typ === 'obiekt') { rysowane.push(k); if (k.kamera === true || k.kamera === 'sledz') kam = { k, obiekt: true }; }
      }
    }
    const pok = pokolenie;
    rokKroniki = r;
    tloKroniki = tl;
    if (rok() !== tl) { await ustawRok(tl); sprawdz(pok); }
    for (const k of rysowane) await (k.typ === 'napis' ? krokNapis(k, true) : krokObiekt(k, true));
    sprawdz(pok);
    if (kam?.k.typ === 'kamera') {
      if (Array.isArray(kam.k.trasa)) {
        const z = Number.isFinite(+kam.k.zoom) ? +kam.k.zoom : Number.isFinite(+kam.k.zoomOd) ? +kam.k.zoomOd : mapa.getZoom();
        lotKamery(kameraNa(L.latLng(+kam.k.trasa.at(-1)[0], +kam.k.trasa.at(-1)[1]), z));
      } else lotKamery(kameraNa(L.latLng(+kam.k.srodek[0], +kam.k.srodek[1]), +kam.k.zoom));
    } else if (kam?.obiekt) {
      const o = await obiekt(kam.k.id, r);
      const pts = o?.pkt ? trasaKroku(o, kam.k) : (Number.isFinite(o?.lat) ? [[o.lat, o.lng]] : null);
      if (pts && kam.k.kamera === 'sledz') lotKamery(kameraNa(L.latLng(pts.at(-1)[0], pts.at(-1)[1]), Number.isFinite(+kam.k.zoom) ? +kam.k.zoom : mapa.getZoom()));
      else if (pts) lotKamery(kameraGranice(L.latLngBounds(pts), Number(kam.k.zoom) || 6));
    }
  }

  async function graj(od) {
    const pok = pokolenie;
    try {
      for (indeks = od; indeks < scen.sceny.length; indeks++) {
        odswiezPasek();
        await Promise.all(scen.sceny[indeks].map(wykonaj));
        sprawdz(pok);
      }
      indeks = scen.sceny.length;
      ustawStan('koniec');
    } catch (e) {
      if (e !== PRZERWANE) { console.error(e); pokazBlad(e.message ?? String(e)); ustawStan('pauza'); }
    }
  }

  async function skocz(n) {
    if (!scen) return;
    n = Math.max(0, Math.min(scen.sceny.length - 1, n));
    pokolenie++;
    zatrzymajKamere();
    wyczysc(true);
    plansze.replaceChildren();
    const bylaPauza = stan === 'pauza';
    ciszaDo = performance.now() + 1500;
    ustawStan('start');
    if (zrodloMuzyki && !muzyka.gra()) muzyka.start(zrodloMuzyki);
    try { await przygotujScene(n); } catch (e) { if (e === PRZERWANE) return; throw e; }
    indeks = n;
    ustawStan(stan === 'pauza-auto' ? 'pauza-auto' : bylaPauza ? 'pauza' : 'gra');
    graj(n);
  }

  // ---------- pauza i wznawianie ----------
  function wstrzymaj(auto) {
    if (!['gra', 'powrot', 'pauza-auto', 'start'].includes(stan)) return;
    zatrzymajKamere();
    ostatniRuch = performance.now();
    ustawStan(auto ? 'pauza-auto' : 'pauza');
  }
  async function wznow(reczne = false) {
    if (!['pauza', 'pauza-auto'].includes(stan)) return;
    if (reczne) ciszaDo = performance.now() + 1500;
    zamknijKarte();
    ustawStan('powrot');
    const pok = pokolenie;
    try {
      if (tloKroniki != null && rok() !== tloKroniki) { await ustawRok(tloKroniki); sprawdz(pok); }
      if (kamera && stan === 'powrot') {           // widz mógł przesunąć mapę w pauzie – kamera wraca na miejsce
        kamera(1);
        await new Promise(ok => setTimeout(ok, 1050));
      }
    } catch { return; }
    if (stan === 'powrot' && pok === pokolenie) ustawStan('gra');
  }
  function aktywnosc(e) {
    if (stan === 'stop' || stan === 'koniec') return;
    if (e.target?.closest?.('.kronika-pasek')) return;
    if (e.type === 'pointermove') {
      const p = [e.clientX, e.clientY];
      const ruszyl = !pozycja || Math.hypot(p[0] - pozycja[0], p[1] - pozycja[1]) > 4;
      pozycja = p;
      if (!ruszyl) return;
    }
    if (stan === 'pauza-auto') { ostatniRuch = performance.now(); pokazPasek(); return; }
    if (performance.now() < ciszaDo && e.type === 'pointermove') return;
    if (stan === 'gra' || stan === 'powrot' || stan === 'start') wstrzymaj(true);
  }
  for (const typ of ['pointermove', 'pointerdown', 'wheel', 'touchstart']) document.addEventListener(typ, aktywnosc, { capture: true, passive: true });

  /**
   * Klawiatura w czasie kroniki (także na ekranie końcowym): działają tylko spacja (pauza / wznów), ← i → (poprzednia /
   * następna scena) oraz Esc (zamyka kartę opisu). Skróty mapy, studia i przesuwanie mapy strzałkami są wyłączone.
   * Klawisze przeglądarki (F5, Ctrl+R, F12, Ctrl +/−…) działają dalej. Zwraca true, gdy kronika przejęła klawisz.
   */
  function klawisz(e) {
    if (stan === 'stop' || !scen) return false;
    e.stopImmediatePropagation();
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const przegladarka = /^F\d+$/.test(k) || (ctrl && ['r', 'R', '+', '-', '=', '0'].includes(k)) || (ctrl && e.shiftKey && /^[ijcIJC]$/.test(k));
    if (przegladarka || ['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return true;
    const el = e.target?.closest?.('.kronika-pasek input, .kronika-pasek button');
    if (el?.matches('input') && !['Escape', ' '].includes(k)) return true;     // suwak głośności: strzałki zmieniają głośność
    if (k === ' ' && el?.matches('button')) return true;                         // spacja na przycisku paska = klik w przycisk
    e.preventDefault();
    if (ctrl || e.altKey) return true;
    if (k === ' ') { if (stan === 'pauza' || stan === 'pauza-auto') wznow(true); else wstrzymaj(false); }
    else if (k === 'Escape') { if (karta && !karta.hidden) zamknijKarte(); }
    else if (k === 'ArrowLeft' && !e.repeat) { if (stan === 'koniec') skocz(scen.sceny.length - 1); else if (indeks > 0) skocz(indeks - 1); }
    else if (k === 'ArrowRight' && !e.repeat) { if (stan !== 'koniec' && indeks < scen.sceny.length - 1) skocz(indeks + 1); }
    return true;
  }
  window.addEventListener('keydown', klawisz, true);       // okno, nie dokument: przed wszystkimi skrótami mapy i studia
  // W czasie kroniki klik w mapę nie otwiera okien mapy (państwa są tylko tłem); klik w obiekt kroniki – karta opisu.
  kontener.addEventListener('click', e => {
    if (stan === 'stop' || e.target.closest?.('.leaflet-control')) return;
    e.stopPropagation();
    e.preventDefault();
    const el = e.target.closest?.('[data-kronika]');
    if (el && opisy.has(el.dataset.kronika)) pokazKarte(opisy.get(el.dataset.kronika));
  }, true);
  setInterval(() => {
    if (stan !== 'pauza-auto') return;
    if (karta && !karta.hidden) ostatniRuch = performance.now();
    const zostalo = PO_BEZRUCHU - (performance.now() - ostatniRuch);
    if (zostalo <= 0) { wznow(); return; }
    const s = pasek?.querySelector('.kp-stan');
    if (s) s.textContent = karta && !karta.hidden ? 'Wstrzymano – wróci 5 s po zamknięciu opisu' : `Wstrzymano – wznowienie za ${Math.ceil(zostalo / 1000)} s`;
  }, 200);

  // ---------- karta opisu (klik w obiekt kroniki) ----------
  function pokazKarte(o) {
    if (!['pauza', 'pauza-auto'].includes(stan) && stan !== 'koniec') wstrzymaj(true);
    const akapity = String(o.opis ?? '').split(/\n\s*\n/).map(a => a.trim()).filter(Boolean).map(a => `<p>${esc(a).replace(/\n/g, '<br>')}</p>`).join('');
    const fakty = [['Data', o.data], ['Miejsce', o.miejsceRegion], ['Strona', o.strona], ['Państwa', Array.isArray(o.panstwa) ? o.panstwa.join(', ') : o.panstwa],
      ['Zależność', o.zaleznyOd && `${o.zaleznyOd}${o.status ? ` – ${o.status}` : ''}`]].filter(([, v]) => v);
    karta.innerHTML = `
      <div class="kk-glowa" style="--k:${esc(o.kolor || '#efc686')}"><span class="kk-typ">${esc(NAZWY_TYPOW[o.typ] ?? 'Obiekt')}</span>
        <button type="button" class="kk-zamknij" title="Zamknij (Esc)" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
      <div class="kk-tresc">${o.obraz ? `<img class="kk-obraz" src="${esc(o.obraz)}" alt="">` : ''}<h2>${esc(o.nazwa ?? '')}</h2>
        ${fakty.length ? `<dl>${fakty.map(([n, v]) => `<dt>${esc(n)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${akapity || '<p class="kk-pusto">Brak opisu.</p>'}
        ${o.zrodloInformacji ? `<p class="kk-zrodlo">Źródło: ${esc(o.zrodloInformacji)}</p>` : ''}</div>`;
    karta.hidden = false;
    karta.scrollTop = 0;
    pokazPasek();
  }
  function zamknijKarte() { if (karta) { karta.hidden = true; ostatniRuch = performance.now(); } }

  // ---------- pasek sterowania ----------
  const IKONA = {
    wstecz: 'M6 5v14M19 5 9 12l10 7Z', dalej: 'M18 5v14M5 5l10 7-10 7Z', gra: 'M7 4.5v15L19 12Z', pauza: 'M7 5h3.5v14H7ZM13.5 5H17v14h-3.5Z',
    od: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5', zamknij: 'M6 6l12 12M6 18 18 6',
    ekran: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', ekranWyjdz: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5',
    glosnik: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4ZM15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10', cisza: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4ZM15.5 9.5l5 5M20.5 9.5l-5 5'
  };
  const ikona = (k, kontur = false) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${kontur ? 'kontur' : ''}"><path d="${IKONA[k]}"/></svg>`;
  function zbudujPasek() {
    pasek = document.createElement('div');
    pasek.className = 'kronika-pasek';
    pasek.hidden = true;
    pasek.setAttribute('role', 'region');
    pasek.setAttribute('aria-label', 'Kronika');
    pasek.innerHTML = `
      <button type="button" class="kp-btn" data-kp="wstecz" title="Poprzednia scena (←)">${ikona('wstecz')}</button>
      <button type="button" class="kp-btn kp-glowny" data-kp="gra" title="Odtwórz / wstrzymaj (spacja)">${ikona('pauza')}</button>
      <button type="button" class="kp-btn" data-kp="dalej" title="Następna scena (→)">${ikona('dalej')}</button>
      <div class="kp-srodek">
        <div class="kp-gora"><strong class="kp-tytul"></strong><span class="kp-licznik"></span></div>
        <div class="kp-postep" title="Kliknij, żeby przejść do sceny"></div>
        <div class="kp-stan" aria-live="polite"></div>
      </div>
      <div class="kp-dzwiek"><button type="button" class="kp-btn kp-maly" data-kp="dzwiek" title="Wycisz muzykę">${ikona('glosnik', true)}</button>
        <input type="range" class="kp-glosnosc" min="0" max="1" step="0.05" aria-label="Głośność muzyki" title="Głośność muzyki"></div>
      <button type="button" class="kp-btn kp-maly" data-kp="ekran" title="Pełny ekran">${ikona('ekran', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="zamknij" title="Zakończ kronikę">${ikona('zamknij', true)}</button>`;
    document.body.append(pasek);
    L.DomEvent.disableClickPropagation(pasek);
    L.DomEvent.disableScrollPropagation(pasek);
    pasek.addEventListener('click', e => {
      const b = e.target.closest('[data-kp]');
      if (b) {
        const a = b.dataset.kp;
        if (a === 'gra') {
          if (stan === 'koniec') skocz(0);
          else if (stan === 'pauza' || stan === 'pauza-auto') wznow(true);
          else wstrzymaj(false);
        } else if (a === 'wstecz') skocz(stan === 'koniec' ? scen.sceny.length - 1 : indeks - 1);
        else if (a === 'dalej') { if (indeks < scen.sceny.length - 1) skocz(indeks + 1); }
        else if (a === 'ekran') pelnyEkran();
        else if (a === 'dzwiek') muzyka.wycisz();
        else if (a === 'zamknij') zakoncz();
        return;
      }
      const s = e.target.closest('.kp-scena');
      if (s) skocz(+s.dataset.n);
    });
    plansze = document.createElement('div');
    plansze.className = 'kronika-plansze';
    document.body.append(plansze);
    plansze.addEventListener('click', e => {                     // klik w duże zdjęcie / film – karta z podpisem i źródłem
      const el = e.target.closest('[data-kronika]');
      if (el && opisy.has(el.dataset.kronika)) pokazKarte(opisy.get(el.dataset.kronika));
    });
    karta = document.createElement('aside');
    karta.className = 'kronika-karta';
    karta.hidden = true;
    karta.setAttribute('role', 'dialog');
    karta.setAttribute('aria-label', 'Opis obiektu');
    document.body.append(karta);
    L.DomEvent.disableScrollPropagation(karta);
    karta.addEventListener('click', e => { if (e.target.closest('.kk-zamknij')) zamknijKarte(); });
    document.addEventListener('fullscreenchange', odswiezPasek);
    const suwak = pasek.querySelector('.kp-glosnosc');
    suwak.value = muzyka.glosnosc();
    suwak.addEventListener('input', () => muzyka.ustawGlosnosc(suwak.value));
    muzyka.naZmiane(odswiezDzwiek);
    odswiezDzwiek();
  }
  function odswiezDzwiek() {
    if (!pasek) return;
    const b = pasek.querySelector('[data-kp="dzwiek"]');
    const cicho = muzyka.wyciszona() || muzyka.glosnosc() === 0;
    b.innerHTML = ikona(cicho ? 'cisza' : 'glosnik', true);
    b.title = cicho ? 'Włącz muzykę' : 'Wycisz muzykę';
    b.classList.toggle('wyciszony', cicho);
    pasek.querySelector('.kp-glosnosc').value = muzyka.wyciszona() ? 0 : muzyka.glosnosc();
    pasek.querySelector('.kp-dzwiek').hidden = !zrodloMuzyki;
  }
  function pelnyEkran() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => pokazBlad('Przeglądarka nie pozwoliła na pełny ekran'));
  }
  /** W trakcie gry pasek chowa się po chwili; wraca przy pauzie, ruchu myszy i na końcu. */
  function pokazPasek() {
    if (!pasek) return;
    pasek.classList.remove('schowany');
    clearTimeout(czasUkrycia);
    if (stan === 'gra') czasUkrycia = setTimeout(() => { if (stan === 'gra') pasek.classList.add('schowany'); }, 2200);
  }
  function odswiezPasek() {
    if (!pasek) return;
    pasek.hidden = stan === 'stop';
    if (!scen) return;
    const n = scen.sceny.length;
    pasek.querySelector('.kp-tytul').textContent = scen.tytul;
    pasek.querySelector('.kp-licznik').textContent = stan === 'koniec' ? 'koniec' : `${Math.min(n, indeks + 1)} / ${n}`;
    const postep = pasek.querySelector('.kp-postep');
    if (postep.childElementCount !== n) postep.innerHTML = scen.sceny.map((sc, i) => `<button type="button" class="kp-scena" data-n="${i}" title="Scena ${i + 1}"></button>`).join('');
    [...postep.children].forEach((b, i) => { b.classList.toggle('byla', i < indeks || stan === 'koniec'); b.classList.toggle('teraz', i === indeks && stan !== 'koniec'); });
    const gra = pasek.querySelector('[data-kp="gra"]');
    const wstrzymana = stan === 'pauza' || stan === 'pauza-auto' || stan === 'koniec';
    gra.innerHTML = stan === 'koniec' ? ikona('od', true) : ikona(wstrzymana ? 'gra' : 'pauza');
    gra.title = stan === 'koniec' ? 'Od początku' : wstrzymana ? 'Odtwórz (spacja)' : 'Wstrzymaj (spacja)';
    pasek.querySelector('[data-kp="wstecz"]').disabled = indeks <= 0 && stan !== 'koniec';
    pasek.querySelector('[data-kp="dalej"]').disabled = indeks >= n - 1 || stan === 'koniec';
    const ekran = pasek.querySelector('[data-kp="ekran"]');
    ekran.innerHTML = ikona(document.fullscreenElement ? 'ekranWyjdz' : 'ekran', true);
    ekran.title = document.fullscreenElement ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran';
    pasek.querySelector('.kp-stan').textContent = {
      start: 'Przygotowanie…', gra: '', pauza: 'Wstrzymano – ▶ albo spacja, żeby wznowić', powrot: 'Powrót do kroniki…',
      'pauza-auto': 'Wstrzymano – wznowienie za 5 s', koniec: 'Koniec kroniki – ↺ od początku albo ✕'
    }[stan] ?? '';
    pasek.classList.toggle('wstrzymana', wstrzymana);
  }
  function pokazBlad(t) {
    const s = pasek?.querySelector('.kp-stan');
    if (s) { s.textContent = `⚠ ${t}`; s.classList.add('blad'); setTimeout(() => s.classList.remove('blad'), 4000); }
    console.warn('Kronika:', t);
  }

  function zakoncz() {
    pokolenie++;
    zatrzymajKamere();
    wyczysc();
    plansze?.replaceChildren();
    zamknijKarte();
    if (document.fullscreenElement) document.exitFullscreen?.();
    const r = rokKroniki;
    scen = null;
    kamera = null;
    rokKroniki = null;
    tloKroniki = null;
    zrodloMuzyki = null;
    muzyka.film(false);
    ustawStan('stop');
    if (r != null && rok() !== r) ustawRok(r);         // po kronice z innym tłem mapa wraca do roku kroniki
    cancelAnimationFrame(raf);
    raf = null;
  }

  zbudujPasek();

  return {
    /** Start scenariusza (obiekt z pliku), od sceny „od” (podgląd z edytora). Zwraca listę błędów (pusta = gra). */
    async odtworz(dane, { od = 0 } = {}) {
      const s = przygotujScenariusz(dane);
      if (s.bledy.length) return s.bledy;
      if (scen) zakoncz();
      scen = s;
      indeks = 0;
      zrodloMuzyki = null;
      if (czyStylMuzyki(s.muzyka)) zrodloMuzyki = s.muzyka;        // muzyka wbudowana (spokojna, marsz, bitwa…)
      else if (s.muzyka) {
        zrodloMuzyki = await muzykaPlik(String(s.muzyka)).catch(() => null);
        if (!zrodloMuzyki) setTimeout(() => pokazBlad(`Nie znaleziono muzyki „${s.muzyka}” – kronika bez muzyki`), 500);
      }
      odswiezDzwiek();
      if (zrodloMuzyki) muzyka.start(zrodloMuzyki);
      // zdjęcia wczytują się zawczasu (scena z dużym zdjęciem nie czeka na plik)
      for (const k of s.sceny.flat()) if (k.typ === 'zdjecie' && k.plik) adresMedia(k.plik).then(a => { if (a) new Image().src = a; }).catch(() => {});
      if (raf == null) { ostatnia = null; raf = requestAnimationFrame(petla); }
      pozycja = null;
      await skocz(od);
      return [];
    },
    zakoncz,
    wstrzymaj: () => wstrzymaj(false),
    wznow: () => wznow(true),
    skocz,
    stan: () => stan,
    scena: () => indeks,
    /** Klawisz naciśnięty poza ramką mapy (np. w panelu studia) – ta sama obsługa co w ramce. */
    klawisz,
    tytul: () => scen?.tytul ?? null,
    trwa: () => stan !== 'stop',
    muzyka: () => muzyka.stanDzwieku()
  };
}
