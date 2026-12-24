// Rysunki dla lat na podglądzie mapy (etap 7).
//
// • Pokazuje ruchy wojsk, deportacje i obszary roku z plików mapy (mapa-historyczna/dane/obiekty/<rok>.json)
//   tak jak mapa: wzór linii i grot z katalogu wspolne/ruchy.js, obszary liczone z granic państw (Turf).
// • Okienko „✏️ Rysunki” na mapie: warstwy, szukaj, ➕ Ruch wojsk / Deportacja / Obszar, szkice robocze.
// • Kliknięcie rysunku: opis w prawym panelu. Rysunek z mapy można „✎ Poprawić” albo „🗑 Usunąć z mapy” –
//   zmiana trafia do pliku roboczego studio/rysunki/<rok>.json (jak punkty). Rysunek roboczy ma formularz,
//   a jego punkty (trasy albo ręcznie narysowanego obszaru) da się przeciągać.
// • „➡ Przenieś na mapę” wpisuje zmiany robocze do pliku mapy (podgląd zmian + kopia zapasowa).
// • Szkice robocze (linia, strzałka, obszar, napis) zostają tylko w studiu: studio/szkice/<rok>.json.
//
// Obszar narysowany ręcznie zapisuje się jako  "geo": { "gw": [państwa pod kształtem], "przytnij": [[[szer, dł], …]] }
// – mapa wycina wtedy z tych państw część leżącą w narysowanym kształcie (ląd, bez morza).
// Nie trzeba więc dopisywać nowego kształtu do obiekty.json.

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { oknoRoznic } from './roznice.js';
import { wczytajKatalog } from './katalogi.js';
import { sciezkaRoku } from './dane-mapy.js';
import { utworzDanePunktow, sciezkaRoboczych, slugId, bezOgonkow, PLIK_INDEKSU } from './punkty-dane.js';
import { utworzRysowanie } from './rysowanie.js';
import { GROTY, grotRuchu, kreskaRodzaju, nakladkaRodzaju, katStrzalki, mapaKrajow, recznyKsztalt, lataGeo, czesciObszaru, naWielokaty }
  from '../../wspolne/kronika/kronika-rysunki.js';
// groty, wzory linii i geometria obszarów są wspólne z kroniką na mapie (wspolne/kronika/kronika-rysunki.js)
export { GROTY, grotRuchu, kreskaRodzaju, nakladkaRodzaju, katStrzalki, mapaKrajow, recznyKsztalt, lataGeo, czesciObszaru, naWielokaty };

export const FOLDER_RYSUNKOW = 'studio/rysunki';
export const FOLDER_SZKICOW = 'studio/szkice';
const KLUCZ = 'studio:rysunki';
const PLIK_RUCHOW = 'wspolne/ruchy.js';
const SVG_NS = 'http://www.w3.org/2000/svg';

const TYPY = {
  ruch: { nazwa: 'Ruch wojsk', mn: 'Ruchy wojsk' },
  deportacja: { nazwa: 'Deportacja', mn: 'Deportacje' },
  obszar: { nazwa: 'Obszar', mn: 'Obszary' },
  szkic: { nazwa: 'Szkic roboczy', mn: 'Szkice robocze' }
};
const KSZTALTY_SZKICU = { linia: 'linia', strzalka: 'strzałka', obszar: 'obszar', napis: 'napis' };
const WZORY = [['jednolity', 'Jednolity'], ['pasy', 'Pasy ukośne'], ['poziome', 'Pasy poziome'], ['kratka', 'Kratka'], ['kropki', 'Kropki']];
const OPIS_ZMIANY = {
  nowy: ['✚', 'Nowy rysunek – roboczy'],
  poprawka: ['✎', 'Poprawka rysunku z mapy – robocza'],
  usuniecie: ['🗑', 'Do usunięcia z mapy – zmiana robocza'],
  szkic: ['✎', 'Szkic roboczy – tylko w studiu, nie trafia na mapę']
};
const DOMYSLNE = {
  ruch: { kolor: '#ff1744', grubosc: 5 },
  deportacja: { kolor: '#ff9100', grubosc: 4 },
  obszar: { kolor: '#1e88e5', krycie: 0.5, wzor: 'pasy' },
  szkic: { kolor: '#ffd740' }
};
const ileZmian = n => `${n} ${n === 1 ? 'zmiana' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'zmiany' : 'zmian'}`;
const zaokr = v => Math.round(v * 10000) / 10000;

// ---------- katalog rodzajów ruchów (wspolne/ruchy.js z folderu projektu) ----------
let katalogRuchow = null;
const rodzajeRuchow = () => katalogRuchow?.rodzaje ?? {};
/** Katalog rodzajów ruchów dla innych modułów (warstwy mapy) – wczytuje go, jeśli jeszcze nie ma. */
export async function zapewnijRuchy(korzen) {
  if (!katalogRuchow && korzen) katalogRuchow = await wczytajKatalog(korzen, PLIK_RUCHOW, 'MojaMapaRuchy');
}
export const rodzajZnany = k => typeof k === 'string' && k !== '' && Object.hasOwn(rodzajeRuchow(), k);

/** Miniatura rodzaju ruchu (linia ze wzorem i grotem) w kolorze currentColor. */
export function svgRodzaju(rodzaj, szer = 56, wys = 22, g = 2.6) {
  const r = Math.min(wys - 2, Math.round(10 + g * 2)), y = wys / 2;
  const kreska = (rodzaj && kreskaRodzaju(rodzaj, g)) || '';
  const nak = rodzaj ? nakladkaRodzaju(rodzaj, g * 1.5) : null;
  return `<svg class="rz" width="${szer}" height="${wys}" viewBox="0 0 ${szer} ${wys}" aria-hidden="true">` +
    `<line x1="3" y1="${y}" x2="${szer - r / 2 - 2}" y2="${y}" stroke="currentColor" stroke-width="${nak ? g * 1.5 : g}" stroke-linecap="round"${kreska ? ` stroke-dasharray="${kreska}"` : ''}/>` +
    (nak ? `<line x1="5" y1="${y}" x2="${szer - r / 2 - 4}" y2="${y}" stroke="${nak.kolor}" stroke-width="${nak.grubosc}"${nak.kreska ? ` stroke-dasharray="${nak.kreska}"` : ''}/>` : '') +
    `<svg x="${szer - r - 2}" y="${y - r / 2}" width="${r}" height="${r}" viewBox="0 0 22 22">${grotRuchu(rodzaj, 'currentColor')}</svg></svg>`;
}
export const svgDeportacji = (szer = 56, wys = 22) => `<svg class="rz" width="${szer}" height="${wys}" viewBox="0 0 ${szer} ${wys}" aria-hidden="true">` +
  `<line x1="3" y1="11" x2="${szer - 12}" y2="11" stroke="currentColor" stroke-width="1.5" opacity=".55"/>` +
  `<line x1="3" y1="11" x2="${szer - 12}" y2="11" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 9"/>` +
  `<svg x="${szer - 18}" y="3" width="16" height="16" viewBox="0 0 22 22">${GROTY.otwarty('currentColor')}</svg></svg>`;

// Wzory wypełnienia obszarów – takie same jak na mapie (wspolne/silnik.js → budujWzor)
export function budujWzor(id, wzor, k, k2) {
  const tlo = k2 ? `<rect width="8" height="8" fill="${k2}"/>` : `<rect width="8" height="8" fill="${k}" fill-opacity="0.25"/>`;
  const W = {
    pasy: [' patternTransform="rotate(45)"', `<rect width="4" height="8" fill="${k}"/>`],
    poziome: ['', `<rect width="8" height="${k2 ? 4 : 3}" fill="${k}"/>`],
    kratka: ['', `<rect width="8" height="2" fill="${k}"/><rect width="2" height="8" fill="${k}"/>`],
    kropki: ['', `<circle cx="4" cy="4" r="2" fill="${k}"/>`]
  };
  const [obrot, rysunek] = W[wzor] ?? W.kropki;
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8"${obrot}>${tlo}${rysunek}</pattern>`;
}

/**
 * dane – wspólne dane mapy; kopie – kopie zapasowe
 * naPanel(pokaz, tytul) – pokaż/ukryj panel rysunku zamiast panelu państwa
 * zmienRok(r) – przejście do innego roku; nazwaKraju(gw) – nazwa państwa w bieżącym roku; pokazPanstwo(gw) – zaznacz państwo
 * przedWyborem() – zamknij punkt (etap 6) przed wyborem rysunku; true = można
 * przechwycKlik(latlng) – kliknięcie w rysunek w trybie „➕ Dodaj punkt”; true = obsłużone
 * naZmianePlikuMapy() – po przeniesieniu na mapę (punkty muszą wczytać plik od nowa)
 */
export function utworzRysunki({ el, dane, kopie, ustawStan, otworzWEdytorze, naPanel, zmienRok, nazwaKraju, pokazPanstwo,
  przedWyborem = async () => true, przechwycKlik = () => false, naZmianePlikuMapy = () => {} }) {
  const d = utworzDanePunktow({
    dane, kopie, folder: FOLDER_RYSUNKOW, klucz: 'obiekty', typy: ['ruch', 'deportacja', 'obszar'],
    opisPliku: rok => `Robocze rysunki Studia Terra Historica dla roku ${rok} (ruchy wojsk, deportacje, obszary). Pole "studio": nowy = nowy rysunek, poprawka = zmieniona wersja rysunku z mapy (to samo id), usuniecie = rysunek z mapy do usunięcia. „➡ Przenieś na mapę” wpisuje je do pliku mapy i usuwa stąd.`
  });
  const ds = utworzDanePunktow({
    dane, kopie, folder: FOLDER_SZKICOW, klucz: 'szkice', typy: [],
    opisPliku: rok => `Szkice robocze Studia Terra Historica dla roku ${rok} – linie, strzałki, obszary i napisy tylko do pracy w studiu. Nie trafiają na mapę.`
  });
  const rysowanie = utworzRysowanie({ ustawStan });

  let korzen = null, mapa = null, sterowanie = null, rendObszary = null;
  let grupa = null, grupaUchwytow = null;
  const warstwyObiektu = new Map();      // id → [warstwy Leaflet]
  let zywe = [];                          // warstwy wybranego rysunku poprawiane w trakcie przeciągania
  let rok = null;
  let mapowe = [], sciezkaMapy = null, idWPliku = new Set();
  let robocze = [], szkice = [];
  let kategorie = new Map(), ksztaltyInd = {};
  let lataRob = [], lataSzk = [];
  let wybrany = null;                     // id wybranego rysunku
  let forma = null;                       // rysunek roboczy w formularzu (kopia)
  let niezapisany = false;
  let migawka = '';
  let token = 0, tokenLiczenia = 0;
  let sygnatura = '';
  let ciagniecie = false, odlozone = false;
  const kraje = new Map();                // rok → Map gw → obiekt GeoJSON
  let geometrie = new Map();              // JSON geo → wielokąty albo null
  let kluczGeometrii = '';
  let liczenie = null;                    // { zrobione, wszystkie } w trakcie liczenia obszarów
  let typyTrybu = null;                   // null = wszystkie; mapa gospodarcza / geograficzna: tylko ['obszar'] (+ szkice)

  const zapamietane = (() => { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } })();
  const filtr = {
    widoczne: zapamietane.widoczne !== false, zwiniete: !!zapamietane.zwiniete, szukaj: '',
    warstwy: { ruch: true, deportacja: true, obszar: true, szkic: true, ...(zapamietane.warstwy ?? {}) }
  };
  const zapiszFiltr = () => {
    try { localStorage.setItem(KLUCZ, JSON.stringify({ widoczne: filtr.widoczne, zwiniete: filtr.zwiniete, warstwy: filtr.warstwy })); } catch { /* brak miejsca */ }
  };

  // ---------- lista rysunków roku = mapa + zmiany robocze + szkice ----------
  function polaczone() {
    const wgId = new Map(robocze.map(r => [r.id, r]));
    const wynik = mapowe.map(m => {
      const r = wgId.get(m.id);
      return r ? { p: r, rodzaj: r.studio, mapowy: m } : { p: m, rodzaj: 'mapa', mapowy: m };
    });
    for (const r of robocze) if (r.studio === 'nowy') wynik.push({ p: r, rodzaj: 'nowy', mapowy: null });
    for (const s of szkice) wynik.push({ p: s, rodzaj: 'szkic', mapowy: null });
    if (forma && niezapisany && !wynik.some(w => w.p.id === forma.id)) wynik.push({ p: forma, rodzaj: forma.typ === 'szkic' ? 'szkic' : 'nowy', mapowy: null });
    if (forma) for (const w of wynik) if (w.p.id === forma.id) { w.p = forma; w.rodzaj = forma.typ === 'szkic' ? 'szkic' : forma.studio; }
    return wynik;
  }
  const nazwaRys = p => p.typ === 'szkic' ? (String(p.tekst ?? '').split('\n')[0].trim() || `Szkic – ${KSZTALTY_SZKICU[p.ksztalt] ?? 'linia'}`) : (p.nazwa || 'Bez nazwy');
  const pasujeDoSzukania = p => !filtr.szukaj || [p.nazwa, p.tekst, p.opis, p.data, p.strona, p.status, p.zaleznyOd, p.trasa, (p.panstwa ?? []).join(' ')]
    .some(x => bezOgonkow(x).includes(bezOgonkow(filtr.szukaj)));
  const dozwolony = w => !typyTrybu || w.p.typ === 'szkic' || typyTrybu.includes(w.p.typ);
  const widoczny = w => dozwolony(w) && (w.p.id === wybrany || (filtr.widoczne && filtr.warstwy[w.p.typ] !== false && pasujeDoSzukania(w.p)));
  const nazwaKat = id => kategorie.get(id)?.nazwa ?? id ?? '(bez kategorii)';

  // ---------- geometria obszarów ----------
  const kluczGeo = geo => JSON.stringify(geo ?? null);
  const geometriaDla = p => geometrie.get(kluczGeo(p.geo));
  async function zaladujLata(lata) {
    for (const r of lata) {
      if (kraje.has(r)) continue;
      try { kraje.set(r, mapaKrajow((await dane.czytajJson(sciezkaRoku(r))).dane)); } catch { kraje.set(r, new Map()); }
    }
  }
  function policz(geo) {
    try {
      const w = naWielokaty(czesciObszaru(geo, kraje, ksztaltyInd, rok));
      return w.length ? w : null;
    } catch (e) {
      console.warn('Nie udało się wyliczyć obszaru:', e);
      return null;
    }
  }
  /** Liczy (jeśli trzeba) kształt jednego obszaru – np. po zmianie w formularzu. */
  async function przygotujGeometrie(p) {
    if (p?.typ !== 'obszar' || !p.geo) return;
    const k = kluczGeo(p.geo);
    if (geometrie.has(k)) return;
    const lata = new Set();
    lataGeo(p.geo, rok, lata);
    await zaladujLata(lata);
    geometrie.set(k, policz(p.geo));
  }
  /** Liczy w tle kształty wszystkich obszarów roku (z przerwami, żeby strona nie zamarzła). */
  async function policzObszary() {
    const moj = ++tokenLiczenia;
    const lista = polaczone().filter(w => w.p.typ === 'obszar' && w.p.geo && !geometrie.has(kluczGeo(w.p.geo)));
    if (!lista.length) { liczenie = null; return; }
    const lata = new Set();
    for (const w of lista) lataGeo(w.p.geo, rok, lata);
    await zaladujLata(lata);
    if (moj !== tokenLiczenia) return;
    liczenie = { zrobione: 0, wszystkie: lista.length };
    odswiezSterowanie();
    let t = performance.now();
    for (const w of lista) {
      const k = kluczGeo(w.p.geo);
      if (!geometrie.has(k)) geometrie.set(k, policz(w.p.geo));
      liczenie.zrobione++;
      if (performance.now() - t > 40) {
        await new Promise(r => setTimeout(r, 0));
        if (moj !== tokenLiczenia) return;
        odswiezSterowanie();
        t = performance.now();
      }
    }
    liczenie = null;
    rysuj();
  }
  /** Państwa pod narysowanym kształtem (bez okruchów wzdłuż granicy). */
  function panstwaPod(pts) {
    const m = kraje.get(rok);
    if (!m || pts.length < 3) return [];
    let wiel;
    try { wiel = wielokatTurf(pts); } catch { return []; }
    const pole = turf.area(wiel);
    const wynik = [];
    for (const [gw, f] of m) {
      if (!nachodza(bboxOf(f), bboxOf(wiel))) continue;
      let c = null;
      try { c = turf.intersect(f, wiel); } catch { continue; }
      if (!c) continue;
      const a = turf.area(c);
      if (a >= pole * 0.01 || a >= turf.area(f) * 0.5) wynik.push(/^\d+$/.test(gw) ? Number(gw) : gw);
    }
    return wynik;
  }
  const przecinaSie = pts => { try { return pts.length >= 4 && turf.kinks(wielokatTurf(pts)).features.length > 0; } catch { return true; } };

  // ---------- rysowanie na mapie ----------
  function wypelnienie(p) {
    const k = String(p.kolor || '#ffffff');
    const wz = p.wzor || 'jednolity';
    if (wz === 'jednolity' || wz === 'flaga' || !rendObszary?._container) return k;
    const k2 = p.kolor2 ? String(p.kolor2) : null;
    const bezp = t => t.replace(/[^a-z0-9]/gi, '_');
    const id = `wz-st-${bezp(wz)}-${bezp(k)}${k2 ? '-' + bezp(k2) : ''}`;
    const svg = rendObszary._container;
    let defs = svg.querySelector('defs');
    if (!defs) { defs = document.createElementNS(SVG_NS, 'defs'); svg.prepend(defs); }
    if (!defs.querySelector(`#${id}`)) defs.insertAdjacentHTML('beforeend', budujWzor(id, wz, esc(k), k2 && esc(k2)));
    return `url(#${id})`;
  }

  function dymek(w) {
    const p = w.p;
    const typ = p.typ === 'szkic' ? `Szkic: ${KSZTALTY_SZKICU[p.ksztalt] ?? 'linia'}` : TYPY[p.typ]?.nazwa;
    return `<b>${esc(nazwaRys(p))}</b><br><span class="wyciszony">${esc(typ)}${p.data ? ` · ${esc(p.data)}` : ''}${p.strona ? ` · ${esc(p.strona)}` : ''}</span>` +
      (w.rodzaj !== 'mapa' && w.rodzaj !== 'szkic' ? `<br><i>${esc(OPIS_ZMIANY[w.rodzaj][1])}</i>` : '');
  }

  function ikonaGrotu(a, b, g, html) {
    const r = Math.round(12 + g * 3);
    return L.divIcon({
      className: 'strzalka-glowa', iconSize: [r, r], iconAnchor: [r / 2, r / 2],
      html: `<svg width="${r}" height="${r}" viewBox="0 0 22 22" style="transform:rotate(${katStrzalki(a, b)}deg)">${html}</svg>`
    });
  }

  function rysujObiekt(w) {
    const p = w.p;
    const wyb = p.id === wybrany;
    const roboczy = w.rodzaj === 'nowy' || w.rodzaj === 'poprawka';
    const usuwany = w.rodzaj === 'usuniecie';
    const op = usuwany ? 0.35 : 1;
    const edytowany = !!forma && p.id === forma.id;
    const warstwy = [];
    const dodaj = (l, zywa) => { grupa.addLayer(l); warstwy.push(l); if (edytowany && zywa) zywe.push({ l, zywa }); return l; };
    const klik = e => {
      L.DomEvent.stopPropagation(e);
      if (rysowanie.aktywne()) { rysowanie.klik(e.latlng); return; }
      if (przechwycKlik(e.latlng)) return;
      wybierz(p.id);
    };
    const linie = { pane: 'rysunkiLinie' };

    if (p.typ === 'obszar') {
      const wiele = geometriaDla(p);
      const kolor = String(p.kolor || '#ffffff');
      if (wiele?.length) {
        const obszar = L.polygon(wiele, {
          pane: 'rysunkiObszary', renderer: rendObszary,
          fillColor: wypelnienie(p), fillOpacity: (Number(p.krycie ?? 0.6) || 0.6) * op,
          color: wyb ? '#ffffff' : roboczy ? '#ffd740' : (p.kontur ?? kolor), opacity: op,
          weight: wyb ? 2.5 : roboczy ? 2 : (p.kontur ? 2.5 : 1.5), dashArray: wyb || roboczy || usuwany ? '6 4' : null
        });
        obszar.on('click', klik);
        obszar.bindTooltip(dymek(w), { sticky: true, className: 'dymek-mapy', direction: 'top', offset: [0, -8] });
        dodaj(obszar);
      }
      const reczny = recznyKsztalt(p.geo);
      if (edytowany && reczny) {
        dodaj(L.polygon(reczny, { ...linie, interactive: false, color: '#ffd740', weight: 1.5, dashArray: '4 4', fill: false }), 'ksztalt');
      }
    } else if (p.typ === 'szkic') {
      const kolor = String(p.kolor || DOMYSLNE.szkic.kolor);
      const pts = p.pkt ?? [];
      if (p.ksztalt === 'napis') {
        if (pts.length) {
          const m = L.marker(pts[0], {
            pane: 'rysunkiGroty', keyboard: false,
            icon: L.divIcon({ className: 'napis-szkicu' + (wyb ? ' wybrany' : ''), iconSize: null, html: `<span style="color:${esc(kolor)}">${esc(nazwaRys(p))}</span>` })
          });
          m.on('click', klik);
          dodaj(m);
        }
      } else if (p.ksztalt === 'obszar') {
        if (pts.length >= 3) {
          if (wyb) dodaj(L.polygon(pts, { ...linie, interactive: false, color: '#ffffff', weight: 6, opacity: 0.35, fill: false }), 'ksztalt');
          const o = L.polygon(pts, { ...linie, color: kolor, weight: 2.5, dashArray: '8 6', fillColor: kolor, fillOpacity: 0.15 });
          o.on('click', klik);
          o.bindTooltip(dymek(w), { sticky: true, className: 'dymek-mapy', direction: 'top', offset: [0, -8] });
          dodaj(o, 'ksztalt');
        }
      } else if (pts.length >= 2) {
        if (wyb) dodaj(L.polyline(pts, { ...linie, interactive: false, color: '#ffffff', weight: 9, opacity: 0.35, lineCap: 'round', lineJoin: 'round' }), 'linia');
        dodaj(L.polyline(pts, { ...linie, interactive: false, color: kolor, weight: 3, dashArray: '8 6', lineCap: 'round', lineJoin: 'round' }), 'linia');
        const pole = L.polyline(pts, { ...linie, color: kolor, opacity: 0, weight: 16 });
        pole.on('click', klik);
        pole.bindTooltip(dymek(w), { sticky: true, className: 'dymek-mapy', direction: 'top', offset: [0, -8] });
        dodaj(pole, 'linia');
        if (p.ksztalt === 'strzalka') dodaj(L.marker(pts.at(-1), { pane: 'rysunkiGroty', interactive: false, icon: ikonaGrotu(pts.at(-2), pts.at(-1), 2, GROTY.otwarty(esc(kolor))) }), 'grot');
      }
    } else {
      // ruch wojsk albo deportacja
      const pts = p.pkt ?? [];
      if (pts.length >= 2) {
        const dep = p.typ === 'deportacja';
        const g = Number(p.grubosc) || 5;
        const kolor = String(p.kolor || '#ffffff');
        const rodzaj = !dep && rodzajZnany(p.rodzajRuchu) ? p.rodzajRuchu : null;
        const kreska = dep ? `0.1 ${g * 2 + 4}` : (rodzaj && kreskaRodzaju(rodzaj, g)) || (p.przerywana ? '10 8' : null);
        if (wyb || roboczy) {
          dodaj(L.polyline(pts, { ...linie, interactive: false, color: wyb ? '#ffffff' : '#ffd740', weight: g + 8, opacity: wyb ? 0.45 : 0.3, lineCap: 'round', lineJoin: 'round' }), 'linia');
        }
        if (dep) dodaj(L.polyline(pts, { ...linie, interactive: false, color: kolor, weight: Math.max(1.5, g / 3), opacity: 0.55 * op, lineJoin: 'round' }), 'linia');
        const linia = dodaj(L.polyline(pts, { ...linie, interactive: false, color: kolor, weight: g, opacity: 0.95 * op, lineCap: 'round', lineJoin: 'round', dashArray: kreska }), 'linia');
        const nak = rodzaj ? nakladkaRodzaju(rodzaj, g) : null;
        if (nak) dodaj(L.polyline(pts, { ...linie, interactive: false, color: nak.kolor, weight: nak.grubosc, opacity: 0.95 * op, lineCap: 'butt', lineJoin: 'round', dashArray: nak.kreska }), 'linia');
        if (usuwany) dodaj(L.polyline(pts, { ...linie, interactive: false, color: '#ff5252', weight: 2, dashArray: '4 6', opacity: 0.9 }), 'linia');
        const pole = L.polyline(pts, { ...linie, color: kolor, opacity: 0, weight: Math.max(18, g + 14), lineCap: 'round', lineJoin: 'round' });
        pole.on('click', klik);
        pole.on('mouseover', () => linia.setStyle({ weight: g + 2 }));
        pole.on('mouseout', () => linia.setStyle({ weight: g }));
        pole.bindTooltip(dymek(w), { sticky: true, className: 'dymek-mapy', direction: 'top', offset: [0, -8] });
        dodaj(pole, 'linia');
        const html = dep ? GROTY.otwarty(esc(kolor)) : grotRuchu(rodzaj, esc(kolor));
        const grot = L.marker(pts.at(-1), { pane: 'rysunkiGroty', interactive: false, opacity: op, icon: ikonaGrotu(pts.at(-2), pts.at(-1), g, html) });
        grot._html = html; grot._g = g;
        dodaj(grot, 'grot');
      }
    }
    warstwyObiektu.set(p.id, warstwy);
  }

  /** Punkty, które można przeciągać w wybranym rysunku roboczym (null = brak). */
  function punktyEdycji() {
    if (!forma || forma.studio === 'usuniecie' || forma.id !== wybrany) return null;
    if (forma.typ === 'obszar') return recznyKsztalt(forma.geo);
    return Array.isArray(forma.pkt) ? forma.pkt : null;
  }
  const minPunktow = p => (p.typ === 'obszar' || p.ksztalt === 'obszar') ? 3 : p.ksztalt === 'napis' ? 1 : 2;
  const zamkniety = p => p.typ === 'obszar' || p.ksztalt === 'obszar';

  /** Podgląd w trakcie przeciągania: przesuwa linie / obrys i grot wybranego rysunku. */
  function podgladKsztaltu(pts) {
    for (const { l, zywa } of zywe) {
      if (zywa === 'linia' || zywa === 'ksztalt') l.setLatLngs(pts);
      if (zywa === 'grot' && pts.length >= 2) {
        l.setLatLng(pts.at(-1));
        l.setIcon(ikonaGrotu(pts.at(-2), pts.at(-1), l._g ?? 2, l._html ?? GROTY.otwarty('#ffd740')));
      }
    }
    if (forma?.ksztalt === 'napis') for (const l of warstwyObiektu.get(forma.id) ?? []) if (l.setLatLng) l.setLatLng(pts[0]);
  }

  const ikonaUchwytu = srodek => L.divIcon({ className: 'uchwyt-rysunku' + (srodek ? ' srodek' : ''), iconSize: srodek ? [10, 10] : [13, 13] });

  function rysujUchwyty() {
    if (!grupaUchwytow) return;
    grupaUchwytow.clearLayers();
    const pts = punktyEdycji();
    if (!pts) return;
    const p = forma;
    const koniecCiagniecia = async () => {
      ciagniecie = false;
      await poZmianieKsztaltu();
      if (odlozone) { odlozone = false; rysuj(); }
    };
    pts.forEach((pt, i) => {
      const m = L.marker(pt, { pane: 'rysunkiUchwyty', draggable: true, keyboard: false, icon: ikonaUchwytu(false), zIndexOffset: 1000 });
      m.bindTooltip(pts.length > minPunktow(p) ? 'Przeciągnij · prawy klik – usuń punkt' : 'Przeciągnij', { direction: 'top', offset: [0, -8], className: 'dymek-mapy' });
      m.on('click', e => L.DomEvent.stopPropagation(e));
      m.on('dragstart', () => { ciagniecie = true; m.closeTooltip(); });
      m.on('drag', () => { const ll = m.getLatLng(); pts[i] = [zaokr(ll.lat), zaokr(ll.lng)]; podgladKsztaltu(pts); });
      m.on('dragend', koniecCiagniecia);
      m.on('contextmenu', async e => {
        L.DomEvent.stop(e);
        if (pts.length <= minPunktow(p)) { ustawStan(`Ten rysunek musi mieć co najmniej ${minPunktow(p)} punkty.`, 'blad'); return; }
        pts.splice(i, 1);
        await poZmianieKsztaltu();
      });
      grupaUchwytow.addLayer(m);
    });
    // środki odcinków: przeciągnięcie wstawia nowy punkt
    const odcinki = pts.length < 2 ? 0 : zamkniety(p) ? pts.length : pts.length - 1;
    for (let i = 0; i < odcinki; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const m = L.marker([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { pane: 'rysunkiUchwyty', draggable: true, keyboard: false, icon: ikonaUchwytu(true), zIndexOffset: 900 });
      m.bindTooltip('Przeciągnij, by dodać punkt', { direction: 'top', offset: [0, -6], className: 'dymek-mapy' });
      m.on('click', e => L.DomEvent.stopPropagation(e));
      m.on('dragstart', () => { ciagniecie = true; m.closeTooltip(); const ll = m.getLatLng(); pts.splice(i + 1, 0, [zaokr(ll.lat), zaokr(ll.lng)]); });
      m.on('drag', () => { const ll = m.getLatLng(); pts[i + 1] = [zaokr(ll.lat), zaokr(ll.lng)]; podgladKsztaltu(pts); });
      m.on('dragend', koniecCiagniecia);
      grupaUchwytow.addLayer(m);
    }
  }

  /** Po przeciągnięciu / usunięciu punktu: obszar liczy państwa i kształt od nowa, potem przerysowanie. */
  async function poZmianieKsztaltu() {
    if (!forma) return;
    if (forma.typ === 'obszar') {
      const pts = recznyKsztalt(forma.geo);
      if (pts) forma.geo.gw = panstwaPod(pts);
      await przygotujGeometrie(forma);
      pokazKsztaltWFormularzu();
    }
    przerysujJeden(forma.id);
    odswiezPrzyciski();
  }

  function rysuj() {
    if (!mapa || !grupa) return;
    if (ciagniecie) { odlozone = true; return; }
    grupa.clearLayers();
    warstwyObiektu.clear();
    zywe = [];
    const lista = polaczone().filter(widoczny);
    // obszary pod spodem, linie i szkice nad nimi (osobne warstwy mapy), wybrany na wierzchu
    lista.sort((a, b) => (a.p.id === wybrany) - (b.p.id === wybrany));
    for (const w of lista) rysujObiekt(w);
    rysujUchwyty();
    odswiezSterowanie();
  }
  function przerysujJeden(id) {
    if (!grupa) return;
    if (ciagniecie) { odlozone = true; return; }
    for (const l of warstwyObiektu.get(id) ?? []) grupa.removeLayer(l);
    warstwyObiektu.delete(id);
    if (forma?.id === id) zywe = [];
    const w = polaczone().find(x => x.p.id === id);
    if (w && widoczny(w)) rysujObiekt(w);
    rysujUchwyty();
  }

  // ---------- okienko „✏️ Rysunki” na mapie ----------
  function utworzSterowanie() {
    const Kontrolka = L.Control.extend({
      onAdd() {
        const div = L.DomUtil.create('div', 'punkty-ster rysunki-ster');
        div.innerHTML = `
          <div class="ps-glowa">
            <label title="Pokaż rysunki tego roku: ruchy wojsk, deportacje, obszary, szkice"><input type="checkbox" class="rs-widoczne"> \u270F\uFE0F Rysunki <span class="ps-licznik rs-licznik"></span></label>
            <button type="button" class="ps-zwin rs-zwin" title="Zwiń / rozwiń">▾</button>
          </div>
          <div class="ps-tresc">
            <div class="rs-dodaj">
              <button type="button" class="przycisk maly" data-dodaj="ruch" title="Narysuj trasę: klikaj kolejne punkty, Enter albo dwuklik – koniec">+ Ruch wojsk</button>
              <button type="button" class="przycisk maly" data-dodaj="deportacja" title="Narysuj trasę deportacji: klikaj kolejne punkty, Enter albo dwuklik – koniec">+ Deportacja</button>
              <button type="button" class="przycisk maly" data-dodaj="obszar" title="Obrysuj obszar: klikaj kolejne punkty, Enter albo dwuklik – koniec">+ Obszar</button>
            </div>
            <div class="rs-szkice" title="Szkice robocze – tylko w studiu, nie trafiają na mapę">Szkic:
              ${Object.entries(KSZTALTY_SZKICU).map(([k, n]) => `<button type="button" class="link" data-szkic="${k}">${n}</button>`).join(' · ')}
            </div>
            <input type="search" class="ps-szukaj rs-szukaj" placeholder="Szukaj rysunku w tym roku…" autocomplete="off">
            <div class="ps-wyniki rs-wyniki"></div>
            <div class="ps-kat-glowa">Warstwy</div>
            <div class="ps-kategorie rs-warstwy"></div>
            <div class="rs-liczenie wyciszony"></div>
            <div class="rs-robocze"></div>
          </div>`;
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        return div;
      }
    });
    sterowanie = new Kontrolka({ position: 'topright' }).addTo(mapa).getContainer();
    const q = s => sterowanie.querySelector(s);
    q('.rs-widoczne').checked = filtr.widoczne;
    sterowanie.classList.toggle('zwiniete', filtr.zwiniete);
    q('.rs-widoczne').addEventListener('change', e => { filtr.widoczne = e.target.checked; zapiszFiltr(); rysuj(); });
    q('.rs-zwin').addEventListener('click', () => { filtr.zwiniete = !filtr.zwiniete; sterowanie.classList.toggle('zwiniete', filtr.zwiniete); zapiszFiltr(); });
    q('.rs-szukaj').addEventListener('input', e => { filtr.szukaj = e.target.value.trim(); rysuj(); });
    sterowanie.addEventListener('click', async e => {
      const t = e.target;
      const warstwa = t.closest('[data-warstwa]');
      if (warstwa && t.matches('input')) { filtr.warstwy[warstwa.dataset.warstwa] = t.checked; zapiszFiltr(); rysuj(); return; }
      const dod = t.closest('[data-dodaj]');
      if (dod) { await dodaj(dod.dataset.dodaj); return; }
      const sz = t.closest('[data-szkic]');
      if (sz) { await dodaj('szkic', sz.dataset.szkic); return; }
      const wynik = t.closest('[data-rysunek]');
      if (wynik) { await wybierz(wynik.dataset.rysunek, { pokaz: true }); return; }
      const r = t.closest('[data-rok]');
      if (r) { zmienRok(+r.dataset.rok); return; }
      if (t.closest('.rs-przenies-wszystkie')) przenies(null);
    });
  }

  function probkaTypu(typ, kolor = 'currentColor') {
    if (typ === 'ruch') return `<span class="rs-probka" style="color:${kolor}">${svgRodzaju('', 34, 14, 2.2)}</span>`;
    if (typ === 'deportacja') return `<span class="rs-probka" style="color:${kolor}">${svgDeportacji(34, 14)}</span>`;
    if (typ === 'obszar') return `<span class="rs-probka obszar" style="--k:${kolor}"></span>`;
    return '<span class="rs-probka szkic"></span>';
  }

  function odswiezSterowanie() {
    if (!sterowanie) return;
    const q = s => sterowanie.querySelector(s);
    const wszystkie = polaczone().filter(dozwolony);
    const ileWidac = wszystkie.filter(widoczny).length;
    q('.rs-licznik').textContent = rok == null ? '' : `${ileWidac === wszystkie.length ? wszystkie.length : `${ileWidac}/${wszystkie.length}`}`;
    for (const b of sterowanie.querySelectorAll('[data-dodaj]')) {
      b.hidden = !!typyTrybu && !typyTrybu.includes(b.dataset.dodaj);
      b.disabled = !sciezkaMapy || rok == null;
      b.classList.toggle('glowny', rysowanie.aktywne() && b.dataset.dodaj === rysowanieTyp);
    }
    for (const b of sterowanie.querySelectorAll('[data-szkic]')) b.disabled = rok == null;

    q('.rs-wyniki').innerHTML = filtr.szukaj
      ? (wszystkie.filter(w => pasujeDoSzukania(w.p)).slice(0, 40).map(w => `<button type="button" class="ps-wynik" data-rysunek="${esc(w.p.id)}">
          ${probkaTypu(w.p.typ, esc(w.p.kolor || '#ffffff'))}<span>${esc(nazwaRys(w.p))}</span></button>`).join('') ||
        '<div class="wyciszony">Brak rysunków pasujących do szukania.</div>')
      : '';

    const ile = { ruch: 0, deportacja: 0, obszar: 0, szkic: 0 };
    for (const w of wszystkie) ile[w.p.typ] = (ile[w.p.typ] ?? 0) + 1;
    q('.rs-warstwy').innerHTML = Object.entries(TYPY).filter(([k]) => !typyTrybu || k === 'szkic' || typyTrybu.includes(k)).map(([k, t]) => `<label data-warstwa="${k}">
        <input type="checkbox" ${filtr.warstwy[k] !== false ? 'checked' : ''}>${probkaTypu(k)}<span>${esc(t.mn)}</span><span class="wyciszony">${ile[k] ?? 0}</span></label>`).join('') +
      (sciezkaMapy || rok == null ? '' : '<div class="wyciszony">Brak pliku obiektów dla tego roku – można rysować tylko szkice.</div>');
    q('.rs-liczenie').textContent = liczenie ? `Liczę kształty obszarów: ${liczenie.zrobione}/${liczenie.wszystkie}…` : '';

    const rodz = { nowy: 0, poprawka: 0, usuniecie: 0 };
    for (const r of robocze) rodz[r.studio] = (rodz[r.studio] ?? 0) + 1;
    const inne = lataRob.filter(r => r !== rok);
    const inneSzk = lataSzk.filter(r => r !== rok);
    q('.rs-robocze').innerHTML = (robocze.length ? `<div class="ps-robocze-ramka">
        <b>Robocze w ${rok}: ${ileZmian(robocze.length)}</b>
        <div class="wyciszony">${[rodz.nowy && `nowe: ${rodz.nowy}`, rodz.poprawka && `poprawki: ${rodz.poprawka}`, rodz.usuniecie && `usunięcia: ${rodz.usuniecie}`].filter(Boolean).join(' · ')}</div>
        <button type="button" class="przycisk maly rs-przenies-wszystkie" title="Wpisz wszystkie robocze rysunki tego roku do pliku mapy (z podglądem zmian)">➡ Przenieś wszystkie na mapę</button>
      </div>` : '') +
      (inne.length ? `<div class="ps-inne-lata">Robocze rysunki także w: ${inne.map(r => `<button type="button" class="link" data-rok="${r}">${r}</button>`).join(', ')}</div>` : '') +
      (inneSzk.length ? `<div class="ps-inne-lata">Szkice także w: ${inneSzk.map(r => `<button type="button" class="link" data-rok="${r}">${r}</button>`).join(', ')}</div>` : '');
  }

  // ---------- panel rysunku ----------
  const akapity = t => String(t ?? '').split(/\n\s*\n/).filter(a => a.trim()).map(a => `<p>${esc(a).replace(/\n/g, '<br>')}</p>`).join('');
  const odcisk = p => JSON.stringify(p ?? null, (k, v) => (k.startsWith('_') ? undefined : v));
  const brudny = () => !!forma && (niezapisany || odcisk(forma) !== migawka);
  const tytulPanelu = p => p.typ === 'szkic' ? 'Szkic' : TYPY[p.typ]?.nazwa ?? 'Rysunek';

  function pokazPanel() {
    if (!wybrany) { el.info.innerHTML = ''; naPanel(false); return; }
    const w = polaczone().find(x => x.p.id === wybrany);
    if (!w) { wybrany = null; forma = null; naPanel(false); return; }
    naPanel(true, tytulPanelu(w.p));
    if (forma && forma.id === wybrany && forma.studio !== 'usuniecie') pokazFormularz();
    else pokazOpis(w);
  }

  function glowa(p) {
    const kolor = esc(p.kolor || '#ffffff');
    const probka = p.typ === 'ruch' ? `<span class="rs-duza" style="color:${kolor}">${svgRodzaju(rodzajZnany(p.rodzajRuchu) ? p.rodzajRuchu : '', 56, 22, 3)}</span>`
      : p.typ === 'deportacja' ? `<span class="rs-duza" style="color:${kolor}">${svgDeportacji()}</span>`
        : p.typ === 'obszar' ? `<span class="rs-probka obszar duza" style="--k:${kolor}"></span>` : '';
    const opis = p.typ === 'szkic' ? `Szkic: ${KSZTALTY_SZKICU[p.ksztalt] ?? 'linia'}` : [TYPY[p.typ]?.nazwa, p.data, nazwaKat(p.kat)].filter(Boolean).join(' · ');
    return `<div class="punkt-glowa">${probka}<div><h2>${esc(nazwaRys(p))}</h2><div class="wyciszony">${esc(opis)}</div></div></div>`;
  }

  function listaPanstwGeo(p) {
    const gw = [...new Set((Array.isArray(p.geo) ? p.geo : [p.geo]).flatMap(g => (g?.rok == null || g.rok === rok) ? (g?.gw ?? []) : []).map(String))];
    return gw.map(k => `<button type="button" class="link" data-gw="${esc(k)}">${esc(nazwaKraju(k) ?? `kod ${k}`)}</button>`).join(', ');
  }

  function pokazOpis(w) {
    const p = w.p;
    const zmiana = w.rodzaj !== 'mapa' ? OPIS_ZMIANY[w.rodzaj] : null;
    const znane = ['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'miejsceRegion', 'strona', 'pkt', 'kolor', 'grubosc', 'opis', 'panstwa',
      'zrodloInformacji', 'rodzajRuchu', 'trasa', 'liczba', 'zaleznyOd', 'status', 'geo', 'opisZDokumentu', 'studio'];
    const inne = Object.entries(p).filter(([k]) => !znane.includes(k));
    const fakty = [
      p.strona && `Strona: <b>${esc(p.strona)}</b>`,
      p.miejsceRegion && `Miejsce: <b>${esc(p.miejsceRegion)}</b>`,
      p.liczba != null && p.liczba !== '' && `Liczba: <b>${esc(p.liczba)}</b>`,
      p.typ === 'ruch' && `Rodzaj ruchu: ${esc(rodzajZnany(p.rodzajRuchu) ? rodzajeRuchow()[p.rodzajRuchu].nazwa : 'zwykła strzałka')}`,
      p.status && `Status: <b>${esc(p.status)}</b>`,
      p.zaleznyOd && `Zależny od: ${esc(p.zaleznyOd)}`,
      p.typ === 'obszar' && p.geo && `Na mapie z państw: ${listaPanstwGeo(p) || '—'}`,
      p.typ === 'obszar' && geometriaDla(p) === null && '<span class="blad-tekst">Kształtu nie udało się wyliczyć (pusty albo błędny).</span>',
      p.panstwa?.length && `Państwa: ${esc(p.panstwa.join(', '))}`,
      p.trasa && `<span class="wyciszony">Trasa: ${esc(p.trasa)}</span>`
    ].filter(Boolean);
    el.info.innerHTML = `
      ${zmiana ? `<div class="punkt-zmiana ${w.rodzaj}">${zmiana[0]} ${esc(zmiana[1])}</div>` : ''}
      ${glowa(p)}
      <div class="punkt-fakty">${fakty.map(f => `<div>${f}</div>`).join('')}</div>
      <div class="punkt-przyciski">
        ${w.rodzaj === 'mapa' ? `
          <button type="button" class="przycisk maly" data-akcja="popraw" title="Utwórz kopię roboczą i popraw pola albo przeciągnij punkty">✎ Popraw</button>
          <button type="button" class="przycisk maly niebezpieczny" data-akcja="usun-z-mapy" title="Oznacz do usunięcia (zmiana robocza – plik mapy zmieni się dopiero po „Przenieś na mapę”)">🗑 Usuń z mapy…</button>`
        : `
          <button type="button" class="przycisk maly glowny" data-akcja="przenies" title="Wpisz tę zmianę do pliku mapy (z podglądem zmian)">➡ Przenieś na mapę</button>
          <button type="button" class="przycisk maly" data-akcja="porzuc">↩ Cofnij usunięcie</button>`}
        <button type="button" class="przycisk maly" data-akcja="w-pliku" title="Otwórz plik mapy w edytorze w miejscu tego rysunku">📝 W pliku mapy</button>
        <button type="button" class="przycisk maly" data-akcja="przybliz">🔍 Przybliż</button>
      </div>
      <div class="punkt-opis">${akapity(p.opis) || '<p class="wyciszony">Brak opisu.</p>'}</div>
      ${p.opisZDokumentu ? `<details class="punkt-inne"><summary>Opis z dokumentu</summary><div class="punkt-opis">${akapity(p.opisZDokumentu)}</div></details>` : ''}
      ${inne.length ? `<details class="punkt-inne"><summary>Inne pola z pliku (${inne.length})</summary>
        <table class="dane-panstwa">${inne.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</td></tr>`).join('')}</table></details>` : ''}
      <p class="zrodlo">id: ${esc(p.id)}${p.zrodloInformacji ? ` · źródło informacji: ${esc(p.zrodloInformacji)}` : ''}<br>plik: ${esc(sciezkaMapy ?? '')}</p>`;
  }

  const pole = (id, etykieta, wartosc, { placeholder = '', lista = '' } = {}) =>
    `<label>${etykieta} <input id="${id}" value="${esc(wartosc ?? '')}" placeholder="${esc(placeholder)}"${lista ? ` list="${lista}"` : ''}></label>`;
  const poleOpisu = (id, etykieta, wartosc, wiersze, placeholder) =>
    `<label>${etykieta} <textarea id="${id}" rows="${wiersze}" placeholder="${esc(placeholder)}">${esc(wartosc ?? '')}</textarea></label>`;

  function kolorHex(k, domyslny = '#ffd740') {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = domyslny;
    c.fillStyle = String(k ?? domyslny);
    return /^#[0-9a-f]{6}$/i.test(c.fillStyle) ? c.fillStyle : domyslny;
  }

  function siatkaRodzajow(wybrany) {
    const przycisk = (k, nazwa, opis) => `<button type="button" class="rz-przycisk${(k || '') === (wybrany || '') ? ' aktywny' : ''}" data-rodzaj-ruchu="${esc(k)}"` +
      ` title="${esc(nazwa)}${opis ? ` – ${esc(opis)}` : ''}">${svgRodzaju(k)}<span>${esc(nazwa)}</span></button>`;
    if (!katalogRuchow) return `<div class="rz-siatka">${przycisk('', 'Zwykła strzałka', '')}</div><p class="wyciszony">Nie wczytano katalogu rodzajów ruchów (wspolne/ruchy.js).</p>`;
    return `<div class="rz-siatka">${przycisk('', 'Zwykła strzałka', 'bez rodzaju')}${Object.entries(rodzajeRuchow()).map(([k, r]) => przycisk(k, r.nazwa ?? k, r.opis)).join('')}</div>`;
  }

  function opisKsztaltu(p) {
    if (p.typ === 'obszar') {
      const reczny = recznyKsztalt(p.geo);
      const g = geometriaDla(p);
      return `<div>${reczny ? `Narysowany ręcznie, punkty: <b>${reczny.length}</b> – przeciągaj je na mapie (kółko w połowie boku dodaje punkt, prawy klik usuwa punkt).` : 'Kształt z granic państw i kształtów pomocniczych (pole „geo”).'}</div>
        <div>Na mapie z państw: ${listaPanstwGeo(p) || '<span class="blad-tekst">żadnego – kształt musi obejmować ląd</span>'}</div>
        ${reczny && przecinaSie(reczny) ? '<div class="blad-tekst">Obrys przecina sam siebie – przesuń punkty.</div>' : ''}
        ${g === null ? '<div class="blad-tekst">Kształtu nie udało się wyliczyć (pusty albo błędny).</div>' : g === undefined ? '<div class="wyciszony">liczę kształt…</div>' : ''}`;
    }
    const n = p.pkt?.length ?? 0;
    if (p.ksztalt === 'napis') return '<div>Przeciągnij kółko na mapie, by przesunąć napis.</div>';
    return `<div>Punkty: <b>${n}</b> – przeciągaj je na mapie (kółko w połowie odcinka dodaje punkt, prawy klik usuwa punkt).</div>`;
  }
  function pokazKsztaltWFormularzu() {
    const k = el.info.querySelector('.rf-ksztalt-opis');
    if (k && forma) k.innerHTML = opisKsztaltu(forma);
  }

  function pokazFormularz() {
    const p = forma;
    const zmiana = OPIS_ZMIANY[p.typ === 'szkic' ? 'szkic' : p.studio];
    const kolor = kolorHex(p.kolor, DOMYSLNE[p.typ]?.kolor ?? '#ffd740');
    let srodek = '';
    if (p.typ === 'szkic') {
      srodek = `
        ${poleOpisu('rf-tekst', p.ksztalt === 'napis' ? 'Tekst napisu' : 'Notatka do szkicu', p.tekst, 4, p.ksztalt === 'napis' ? 'np. 6. Armia' : 'Co oznacza ten szkic? (pierwsza linia = nazwa)')}
        <div class="pk-wiersz">
          <label>Kolor <input type="color" id="rf-kolor" value="${esc(kolor)}"></label>
          ${p.ksztalt === 'linia' || p.ksztalt === 'strzalka' ? `<label class="rf-zaznacz"><input type="checkbox" id="rf-grot" ${p.ksztalt === 'strzalka' ? 'checked' : ''}> grot na końcu</label>` : ''}
        </div>
        <p class="wyciszony">Szkic zostaje tylko w studiu (<code>${esc(sciezkaRoboczych(rok, FOLDER_SZKICOW))}</code>) – nie trafia na mapę.</p>`;
    } else {
      const wspolne1 = `
        ${pole('rf-nazwa', 'Nazwa', p.nazwa, { placeholder: p.typ === 'obszar' ? 'np. Iran – strefa radziecka' : 'np. Natarcie na Stalingrad' })}
        ${pole('rf-data', 'Data', p.data, { placeholder: 'np. 28 czerwca – 18 listopada 1942 r.' })}`;
      const kat = `${pole('rf-kat', 'Kategoria', p.kat ? `${nazwaKat(p.kat)} · ${p.kat}` : '', { placeholder: 'wybierz z listy…', lista: 'rf-lista-kat' })}<datalist id="rf-lista-kat"></datalist>`;
      const wspolne2 = `
        ${pole('rf-panstwa', 'Państwa', (p.panstwa ?? []).join(', '), { placeholder: 'po przecinku, np. Niemcy, ZSRR' })}
        ${poleOpisu('rf-opis', 'Opis', p.opis, 8, 'Opis (pusta linia = nowy akapit)')}`;
      const zrodlo = pole('rf-zrodlo', 'Źródło informacji', p.zrodloInformacji, { placeholder: 'można zostawić puste' });
      if (p.typ === 'obszar') {
        srodek = `${wspolne1}
          ${pole('rf-zalezny', 'Zależny od', p.zaleznyOd, { placeholder: 'np. ZSRR' })}
          ${pole('rf-status', 'Status', p.status, { placeholder: 'np. okupacja niemiecka' })}
          ${kat}${wspolne2}${zrodlo}
          <fieldset class="pk-wyglad"><legend>Wygląd</legend>
            <div class="pk-wiersz">
              <label>Kolor <input type="color" id="rf-kolor" value="${esc(kolor)}"></label>
              <label>Wzór <select id="rf-wzor">${(WZORY.some(([k]) => k === (p.wzor || 'jednolity')) ? WZORY : [...WZORY, [p.wzor, p.wzor]]).map(([k, n]) => `<option value="${esc(k)}" ${(p.wzor || 'jednolity') === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
            </div>
            <div class="pk-wiersz">
              <label class="rf-zaznacz"><input type="checkbox" id="rf-kolor2-tak" ${p.kolor2 ? 'checked' : ''}> drugi kolor (tło wzoru) <input type="color" id="rf-kolor2" value="${esc(kolorHex(p.kolor2, '#ffffff'))}"></label>
            </div>
            <div class="pk-wiersz">
              <label class="rf-zaznacz"><input type="checkbox" id="rf-kontur-tak" ${p.kontur ? 'checked' : ''}> wyraźny kontur <input type="color" id="rf-kontur" value="${esc(kolorHex(p.kontur, '#90caf9'))}"></label>
            </div>
            <label>Krycie: <b class="rf-krycie-ile">${Math.round((p.krycie ?? 0.6) * 100)}%</b> <input type="range" id="rf-krycie" min="5" max="100" step="5" value="${Math.round((p.krycie ?? 0.6) * 100)}"></label>
          </fieldset>
          <fieldset class="pk-polozenie"><legend>Kształt</legend>
            <div class="rf-ksztalt-opis">${opisKsztaltu(p)}</div>
            <div class="punkt-przyciski"><button type="button" class="przycisk maly" data-akcja="narysuj-od-nowa" title="Obrysuj obszar jeszcze raz – zastąpi obecny kształt">✏ Narysuj kształt od nowa</button></div>
            <details class="rf-geo"><summary>Zaawansowane: pole „geo” (JSON)</summary>
              <textarea id="rf-geo" rows="6" spellcheck="false">${esc(JSON.stringify(p.geo ?? null))}</textarea>
              <div class="pk-wiersz"><button type="button" class="przycisk maly" data-akcja="zastosuj-geo">Zastosuj</button><span class="rf-geo-blad blad-tekst"></span></div>
              <p class="wyciszony">Format jak w plikach mapy: <code>{"gw":[kody państw],"przytnij":[…],"odejmij":[…],"rok":…}</code> albo lista takich części.</p>
            </details>
          </fieldset>`;
      } else {
        const dep = p.typ === 'deportacja';
        const grubosci = [2, 3, 4, 5, 6, 8, 10, 12];
        const g = Number(p.grubosc) || DOMYSLNE[p.typ].grubosc;
        srodek = `${wspolne1}
          ${dep ? '' : pole('rf-miejsce', 'Miejsce / region', p.miejsceRegion, { placeholder: 'np. Stalingrad, ZSRR' })}
          ${pole('rf-strona', 'Strona', p.strona, { placeholder: 'np. III Rzesza (Wehrmacht, Heer)', lista: 'rf-lista-stron' })}<datalist id="rf-lista-stron"></datalist>
          ${dep ? pole('rf-liczba', 'Liczba osób', p.liczba, { placeholder: 'np. ok. 320 tys.' }) : ''}
          ${kat}${wspolne2}
          ${pole('rf-trasa', 'Trasa (opis słowny)', p.trasa, { placeholder: 'np. Charków → Woroneż → Stalingrad' })}
          ${zrodlo}
          <fieldset class="pk-wyglad"><legend>Wygląd</legend>
            <div class="pk-wiersz">
              <label>Kolor <input type="color" id="rf-kolor" value="${esc(kolor)}"></label>
              <label>Grubość <select id="rf-grubosc">${(grubosci.includes(g) ? grubosci : [...grubosci, g].sort((a, b) => a - b)).map(x => `<option value="${x}" ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
            </div>
            ${dep ? '' : `<details class="rf-rodzaje"><summary>Rodzaj ruchu: <b class="rf-rodzaj-nazwa">${esc(rodzajZnany(p.rodzajRuchu) ? rodzajeRuchow()[p.rodzajRuchu].nazwa : 'zwykła strzałka')}</b> <span class="wyciszony">(kliknij, by zmienić)</span></summary>
              <div class="rf-siatka-rodzajow" style="color:${esc(kolor)}">${siatkaRodzajow(p.rodzajRuchu)}</div></details>`}
          </fieldset>`;
      }
    }
    const linia = p.typ !== 'obszar';
    const inne = p.typ === 'szkic' ? [] : Object.keys(p).filter(k => !['rok', 'rokDo', 'id', 'typ', 'studio', 'kat', 'nazwa', 'data', 'miejsceRegion', 'strona', 'liczba', 'panstwa', 'opis',
      'trasa', 'zrodloInformacji', 'kolor', 'grubosc', 'rodzajRuchu', 'pkt', 'zaleznyOd', 'status', 'wzor', 'kolor2', 'kontur', 'krycie', 'geo'].includes(k) && !k.startsWith('_'));
    const porzuc = p.typ === 'szkic' ? (niezapisany ? '✕ Porzuć' : '🗑 Usuń szkic') : p.studio === 'nowy' ? (niezapisany ? '✕ Porzuć' : '🗑 Usuń rysunek') : '↩ Cofnij poprawkę';
    el.info.innerHTML = `
      <div class="punkt-zmiana ${p.typ === 'szkic' ? 'szkic' : p.studio}">${zmiana[0]} ${esc(zmiana[1])}${niezapisany ? ' · <b>niezapisany</b>' : ''}</div>
      <form class="punkt-formularz rysunek-formularz" autocomplete="off" onsubmit="return false">
        ${srodek}
        ${linia ? `<fieldset class="pk-polozenie"><legend>${p.ksztalt === 'napis' ? 'Położenie' : 'Kształt'}</legend>
          <div class="rf-ksztalt-opis">${opisKsztaltu(p)}</div>
          <div class="punkt-przyciski">
            ${p.ksztalt === 'napis' ? '' : `<button type="button" class="przycisk maly" data-akcja="narysuj-od-nowa" title="Narysuj jeszcze raz – zastąpi obecny kształt">✏ Narysuj od nowa</button>`}
            ${p.typ === 'ruch' || p.typ === 'deportacja' || p.ksztalt === 'strzalka' || p.ksztalt === 'linia' ? '<button type="button" class="przycisk maly" data-akcja="odwroc" title="Zamień początek z końcem (grot na drugim końcu)">⇄ Odwróć kierunek</button>' : ''}
          </div></fieldset>` : ''}
        ${inne.length ? `<p class="wyciszony pk-inne">Inne pola z pliku zostają bez zmian: ${inne.map(esc).join(', ')}.</p>` : ''}
      </form>
      <div class="punkt-przyciski">
        <button type="button" class="przycisk maly glowny" data-akcja="zapisz" title="Zapisz w pliku roboczym (Ctrl+S)">💾 Zapisz roboczo</button>
        ${p.typ === 'szkic' ? (p.ksztalt === 'napis' ? '' : `<button type="button" class="przycisk maly" data-akcja="zamien" title="Utwórz nowy rysunek dla mapy z tym samym kształtem (szkic zostaje)">↪ Zamień w ${p.ksztalt === 'obszar' ? 'obszar' : 'ruch wojsk'}</button>`)
          : '<button type="button" class="przycisk maly" data-akcja="przenies" title="Wpisz tę zmianę do pliku mapy (z podglądem zmian)">➡ Przenieś na mapę</button>'}
        <button type="button" class="przycisk maly" data-akcja="porzuc">${porzuc}</button>
        <button type="button" class="przycisk maly" data-akcja="przybliz">🔍 Przybliż</button>
        ${p.typ !== 'szkic' && p.studio === 'poprawka' ? '<button type="button" class="przycisk maly" data-akcja="w-pliku">📝 W pliku mapy</button>' : ''}
      </div>
      <p class="zrodlo">id: ${esc(niezapisany && p.studio === 'nowy' ? '(nada się przy zapisie)' : p.id)} · rok ${rok}<br>
        ${niezapisany ? 'jeszcze nie ma go w pliku roboczym' : `plik roboczy: ${esc(sciezkaRoboczych(rok, p.typ === 'szkic' ? FOLDER_SZKICOW : FOLDER_RYSUNKOW))}`}</p>`;

    const lista = el.info.querySelector('#rf-lista-kat');
    if (lista) {
      const wRoku = [...new Set(polaczone().filter(w => w.p.typ === p.typ).map(w => w.p.kat).filter(Boolean))];
      const opcje = [...wRoku, ...[...kategorie.keys()].filter(k => !wRoku.includes(k))];
      lista.innerHTML = opcje.map(k => `<option value="${esc(nazwaKat(k))} · ${esc(k)}">`).join('');
    }
    const strony = el.info.querySelector('#rf-lista-stron');
    if (strony) strony.innerHTML = [...new Set(polaczone().map(w => w.p.strona).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl')).map(s => `<option value="${esc(s)}">`).join('');
    odswiezPrzyciski();
  }

  function odczytajKategorie(tekst) {
    tekst = tekst.trim();
    if (!tekst) return null;
    const id = /·\s*(\S+)\s*$/.exec(tekst)?.[1] ?? tekst;
    if (kategorie.has(id)) return id;
    const t = bezOgonkow(tekst);
    return [...kategorie.values()].find(k => bezOgonkow(k.nazwa) === t)?.id ?? undefined;
  }

  /** Pole formularza → rysunek; bez zmiany treści pole zostaje takie jak w pliku (ten sam typ, brak = brak). */
  function ustawPole(k, wartosc, rodzaj = 'tekst') {
    if (rodzaj === 'tekst' || rodzaj === 'opis') {
      const v = rodzaj === 'opis' ? wartosc.replace(/\s+$/, '') : wartosc.trim();
      if (String(forma[k] ?? '') !== v) forma[k] = v;
    } else if (rodzaj === 'lista') {
      const v = wartosc.split(',').map(s => s.trim()).filter(Boolean);
      if ((forma[k] ?? []).join(', ') !== v.join(', ')) forma[k] = v;
    } else if (rodzaj === 'liczba') {
      const n = Number(wartosc);
      if (Number.isFinite(n) && Number(forma[k]) !== n) forma[k] = n;
    } else if (rodzaj === 'kolor') {
      if (kolorHex(forma[k], '#000001') !== wartosc.toLowerCase()) forma[k] = wartosc;
    }
  }

  function zFormularza() {
    if (!forma) return;
    const f = el.info;
    const pole = id => f.querySelector('#' + id);
    const v = id => pole(id)?.value;
    if (!f.querySelector('.rysunek-formularz')) return;
    const jesli = (id, k, rodzaj) => { if (pole(id)) ustawPole(k, v(id), rodzaj); };
    if (forma.typ === 'szkic') {
      jesli('rf-tekst', 'tekst', 'opis');
      jesli('rf-kolor', 'kolor', 'kolor');
      if (pole('rf-grot')) forma.ksztalt = pole('rf-grot').checked ? 'strzalka' : 'linia';
      return;
    }
    jesli('rf-nazwa', 'nazwa'); jesli('rf-data', 'data'); jesli('rf-miejsce', 'miejsceRegion'); jesli('rf-strona', 'strona');
    jesli('rf-liczba', 'liczba'); jesli('rf-zalezny', 'zaleznyOd'); jesli('rf-status', 'status');
    jesli('rf-panstwa', 'panstwa', 'lista'); jesli('rf-opis', 'opis', 'opis'); jesli('rf-trasa', 'trasa'); jesli('rf-zrodlo', 'zrodloInformacji');
    jesli('rf-kolor', 'kolor', 'kolor'); jesli('rf-grubosc', 'grubosc', 'liczba');
    if (pole('rf-kat')) {
      const kat = odczytajKategorie(v('rf-kat'));
      forma._katNieznana = kat === undefined ? v('rf-kat').trim() : null;
      if (kat !== undefined && kat !== forma.kat) forma.kat = kat;
    }
    if (pole('rf-wzor') && (forma.wzor || 'jednolity') !== v('rf-wzor')) forma.wzor = v('rf-wzor');
    if (pole('rf-krycie')) {
      const n = Math.round(Number(v('rf-krycie'))) / 100;
      if (Math.abs(n - Number(forma.krycie ?? 0.6)) > 0.001) forma.krycie = n;
    }
    for (const [tak, kol, k] of [['rf-kolor2-tak', 'rf-kolor2', 'kolor2'], ['rf-kontur-tak', 'rf-kontur', 'kontur']]) {
      if (!pole(tak)) continue;
      if (pole(tak).checked) ustawPole(k, v(kol), 'kolor');
      else if (forma[k] != null) forma[k] = null;
    }
  }

  function odswiezPrzyciski() {
    const b = el.info.querySelector('[data-akcja="zapisz"]');
    if (!b) return;
    b.disabled = !brudny();
    b.textContent = brudny() ? '💾 Zapisz roboczo' : '✓ Zapisane roboczo';
  }

  el.info.addEventListener('input', e => {
    if (!forma || !e.target.closest('.rysunek-formularz') || e.target.id === 'rf-geo') return;
    zFormularza();
    if (e.target.id === 'rf-kat') e.target.classList.toggle('zle', forma._katNieznana != null && forma._katNieznana !== '');
    if (e.target.id === 'rf-krycie') el.info.querySelector('.rf-krycie-ile').textContent = `${e.target.value}%`;
    if (e.target.id === 'rf-kolor') { const s = el.info.querySelector('.rf-siatka-rodzajow'); if (s) s.style.color = e.target.value; }
    if (['rf-kolor', 'rf-grubosc', 'rf-wzor', 'rf-krycie', 'rf-kolor2', 'rf-kolor2-tak', 'rf-kontur', 'rf-kontur-tak', 'rf-grot', 'rf-tekst', 'rf-nazwa', 'rf-data', 'rf-strona'].includes(e.target.id)) przerysujJeden(forma.id);
    odswiezPrzyciski();
  });
  el.info.addEventListener('change', e => {
    if (!forma || e.target.id !== 'rf-kat') return;
    zFormularza();
    if (forma.kat && !forma._katNieznana) e.target.value = `${nazwaKat(forma.kat)} · ${forma.kat}`;
  });

  el.info.addEventListener('click', async e => {
    const gw = e.target.closest('[data-gw]');
    if (gw) { if (await odznacz()) pokazPanstwo(gw.dataset.gw); return; }
    const rodzaj = e.target.closest('[data-rodzaj-ruchu]');
    if (rodzaj && forma) {
      forma.rodzajRuchu = rodzaj.dataset.rodzajRuchu;
      for (const b of el.info.querySelectorAll('.rz-przycisk')) b.classList.toggle('aktywny', b === rodzaj);
      el.info.querySelector('.rf-rodzaj-nazwa').textContent = rodzajZnany(forma.rodzajRuchu) ? rodzajeRuchow()[forma.rodzajRuchu].nazwa : 'zwykła strzałka';
      przerysujJeden(forma.id);
      odswiezPrzyciski();
      return;
    }
    const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
    if (!akcja || !wybrany) return;
    const w = polaczone().find(x => x.p.id === wybrany);
    if (!w) return;
    if (akcja === 'przybliz') przesunDo(w.p.id);
    if (akcja === 'w-pliku') otworzWEdytorze(sciezkaMapy, { szukaj: `"id": "${w.p.id}"` });
    if (akcja === 'popraw') {
      forma = { ...structuredClone(w.mapowy), studio: 'poprawka' };
      niezapisany = true;
      migawka = odcisk(forma);
      rysuj();
      pokazPanel();
      ustawStan('Kopia robocza – zmień pola albo przeciągnij punkty na mapie, potem „💾 Zapisz roboczo”. Plik mapy na razie bez zmian.');
    }
    if (akcja === 'usun-z-mapy') await oznaczDoUsuniecia(w);
    if (akcja === 'zapisz') await zapisz();
    if (akcja === 'porzuc') await porzuc(w);
    if (akcja === 'przenies') {
      if (brudny() && !(await zapisz())) return;
      await przenies([wybrany]);
    }
    if (akcja === 'odwroc' && forma?.pkt) {
      forma.pkt.reverse();
      przerysujJeden(forma.id);
      odswiezPrzyciski();
    }
    if (akcja === 'narysuj-od-nowa') await narysujOdNowa();
    if (akcja === 'zastosuj-geo') await zastosujGeo();
    if (akcja === 'zamien') await zamienSzkic();
  });

  // ---------- działania ----------
  async function mozeOpuscic() {
    if (!brudny()) return true;
    const w = await zapytaj({
      tytul: 'Niezapisany rysunek',
      tresc: `<p>Rysunek <b>${esc(nazwaRys(forma))}</b> ma niezapisane zmiany.</p>`,
      przyciski: [
        { tekst: 'Anuluj', wartosc: null },
        { tekst: 'Porzuć zmiany', wartosc: 'porzuc', niebezpieczny: true },
        { tekst: '💾 Zapisz roboczo', wartosc: 'zapisz', glowny: true }
      ]
    });
    if (w === 'zapisz') return zapisz();
    if (w === 'porzuc') { forma = null; niezapisany = false; return true; }
    return false;
  }

  async function wybierz(id, { pokaz = false } = {}) {
    if (id === wybrany) { if (pokaz) przesunDo(id); return true; }
    if (!(await przedWyborem())) return false;
    if (!(await mozeOpuscic())) return false;
    wybrany = id;
    const w = polaczone().find(x => x.p.id === id);
    if (w && (w.rodzaj === 'nowy' || w.rodzaj === 'poprawka' || w.rodzaj === 'szkic')) {
      const zrodlo = w.rodzaj === 'szkic' ? szkice : robocze;
      forma = structuredClone(zrodlo.find(r => r.id === id) ?? w.p);
      niezapisany = false;
      migawka = odcisk(forma);
    } else forma = null;
    rysuj();
    pokazPanel();
    if (pokaz) przesunDo(id);
    return true;
  }

  function granice(p) {
    let pts = [];
    if (p.typ === 'obszar') pts = (geometriaDla(p) ?? []).flat(2).concat(recznyKsztalt(p.geo) ?? []);
    else pts = p.pkt ?? [];
    return pts.length ? L.latLngBounds(pts) : null;
  }
  function przesunDo(id) {
    const w = polaczone().find(x => x.p.id === id);
    const b = w && granice(w.p);
    if (b?.isValid()) mapa.fitBounds(b, { maxZoom: 6, padding: [40, 40] });
  }

  async function odznacz() {
    if (!wybrany) return true;
    if (!(await mozeOpuscic())) return false;
    if (rysowanie.aktywne()) rysowanie.anuluj();
    wybrany = null;
    forma = null;
    niezapisany = false;
    rysuj();
    pokazPanel();
    return true;
  }

  const najczestszaKat = typ => {
    const ile = new Map();
    for (const m of mapowe) if (m.typ === typ) ile.set(m.kat, (ile.get(m.kat) ?? 0) + 1);
    return [...ile].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };
  let rysowanieTyp = null;

  /** ➕ Nowy rysunek: najpierw rysowanie na mapie, potem formularz. */
  async function dodaj(typ, ksztalt = null) {
    if (rysowanie.aktywne()) { rysowanie.anuluj(); if (rysowanieTyp === typ && !ksztalt) return; }
    if (typ !== 'szkic' && !sciezkaMapy) return;
    if (!(await przedWyborem()) || !(await mozeOpuscic())) return;
    wybrany = null; forma = null; niezapisany = false;
    rysuj(); pokazPanel();
    const tryb = typ === 'obszar' || ksztalt === 'obszar' ? 'wielokat' : ksztalt === 'napis' ? 'punkt' : 'linia';
    const kolor = DOMYSLNE[typ].kolor;
    rysowanieTyp = typ;
    odswiezSterowanie();
    const opis = typ === 'szkic' ? `szkic (${KSZTALTY_SZKICU[ksztalt]})` : TYPY[typ].nazwa.toLowerCase();
    ustawStan(`Rysujesz: ${opis}. Klikaj na mapie; Enter albo dwuklik kończy, Esc anuluje.`);
    const r0 = rok;
    const pkt = await rysowanie.start(tryb, { kolor, opis });
    rysowanieTyp = null;
    odswiezSterowanie();
    if (!pkt || rok !== r0) return;
    const tymczasowe = `nowy-${Date.now()}`;
    if (typ === 'szkic') {
      forma = { id: `szkic-${rok}-${Date.now().toString(36)}`, typ: 'szkic', ksztalt, tekst: '', kolor, pkt };
    } else {
      forma = { rok, rokDo: rok, id: tymczasowe, kat: typ === 'obszar' ? null : najczestszaKat(typ), typ, nazwa: '', data: '', studio: 'nowy' };
      if (typ === 'obszar') {
        Object.assign(forma, { zaleznyOd: '', status: '', kolor, krycie: DOMYSLNE.obszar.krycie, wzor: DOMYSLNE.obszar.wzor, geo: { gw: panstwaPod(pkt), przytnij: [pkt] } });
        await przygotujGeometrie(forma);
      } else {
        Object.assign(forma, typ === 'ruch' ? { miejsceRegion: '', strona: '' } : { strona: '', liczba: '' });
        Object.assign(forma, { pkt, kolor, grubosc: DOMYSLNE[typ].grubosc });
      }
      Object.assign(forma, { opis: '', panstwa: [], trasa: typ === 'obszar' ? undefined : '', zrodloInformacji: '' });
      if (forma.trasa === undefined) delete forma.trasa;
    }
    niezapisany = true;
    migawka = odcisk(forma);
    wybrany = forma.id;
    rysuj();
    pokazPanel();
    el.info.querySelector(typ === 'szkic' ? '#rf-tekst' : '#rf-nazwa')?.focus();
    ustawStan(typ === 'szkic' ? 'Szkic narysowany – dopisz notatkę i „💾 Zapisz roboczo”.'
      : typ === 'obszar' && !forma.geo.gw.length ? 'Kształt nie obejmuje lądu żadnego państwa – narysuj go jeszcze raz na lądzie.'
        : `Nowy rysunek: wpisz nazwę i opis, ${typ === 'obszar' ? 'wybierz' : 'sprawdź'} kategorię, potem „💾 Zapisz roboczo”.`, typ === 'obszar' && !forma.geo?.gw?.length ? 'blad' : undefined);
  }

  async function narysujOdNowa() {
    if (!forma) return;
    const tryb = zamkniety(forma) ? 'wielokat' : 'linia';
    const r0 = rok, id = forma.id;
    const pkt = await rysowanie.start(tryb, { kolor: forma.typ === 'obszar' ? '#ffd740' : String(forma.kolor || '#ffd740'), opis: nazwaRys(forma) });
    if (!pkt || rok !== r0 || forma?.id !== id) return;
    if (forma.typ === 'obszar') {
      forma.geo = { gw: panstwaPod(pkt), przytnij: [pkt] };
      await przygotujGeometrie(forma);
    } else forma.pkt = pkt;
    rysuj();
    pokazPanel();
  }

  async function zastosujGeo() {
    const t = el.info.querySelector('#rf-geo');
    const blad = el.info.querySelector('.rf-geo-blad');
    let geo;
    try {
      geo = JSON.parse(t.value);
      const czesci = Array.isArray(geo) ? geo : [geo];
      if (!czesci.length || czesci.some(g => !g || typeof g !== 'object' || Array.isArray(g) || !Array.isArray(g.gw))) throw new Error('każda część musi mieć listę "gw"');
      for (const g of czesci) for (const k of ['przytnij', 'odejmij']) if (g[k] != null && !Array.isArray(g[k])) throw new Error(`"${k}" musi być listą`);
    } catch (e) {
      blad.textContent = `Błąd: ${e.message}`;
      return;
    }
    blad.textContent = '';
    forma.geo = geo;
    await przygotujGeometrie(forma);
    rysuj();
    pokazPanel();
    el.info.querySelector('.rf-geo')?.setAttribute('open', '');
  }

  async function zamienSzkic() {
    if (!forma || forma.typ !== 'szkic' || !sciezkaMapy) { if (!sciezkaMapy) ustawStan(`Brak pliku obiektów mapy dla roku ${rok}.`, 'blad'); return; }
    if (!(await mozeOpuscic())) return;
    const s = szkice.find(x => x.id === wybrany) ?? forma;
    const obszar = s.ksztalt === 'obszar';
    const typ = obszar ? 'obszar' : 'ruch';
    const nazwa = String(s.tekst ?? '').split('\n')[0].trim();
    forma = { rok, rokDo: rok, id: `nowy-${Date.now()}`, kat: obszar ? null : najczestszaKat(typ), typ, nazwa, data: '', studio: 'nowy' };
    if (obszar) {
      Object.assign(forma, { zaleznyOd: '', status: '', kolor: DOMYSLNE.obszar.kolor, krycie: DOMYSLNE.obszar.krycie, wzor: DOMYSLNE.obszar.wzor, geo: { gw: panstwaPod(s.pkt), przytnij: [structuredClone(s.pkt)] } });
      await przygotujGeometrie(forma);
    } else Object.assign(forma, { miejsceRegion: '', strona: '', pkt: structuredClone(s.pkt), kolor: DOMYSLNE.ruch.kolor, grubosc: DOMYSLNE.ruch.grubosc });
    Object.assign(forma, { opis: String(s.tekst ?? '').split('\n').slice(1).join('\n').trim(), panstwa: [], zrodloInformacji: '' });
    if (!obszar) forma.trasa = '';
    niezapisany = true;
    migawka = odcisk(forma);
    wybrany = forma.id;
    rysuj();
    pokazPanel();
    el.info.querySelector('#rf-nazwa')?.focus();
    ustawStan(`Nowy ${obszar ? 'obszar' : 'ruch wojsk'} ze szkicu (szkic zostaje). Uzupełnij pola i „💾 Zapisz roboczo”.`);
  }

  function sprawdzForme() {
    const b = [];
    const p = forma;
    if (p.typ === 'szkic') {
      if ((p.pkt?.length ?? 0) < minPunktow(p)) b.push('za mało punktów');
      if (p.ksztalt === 'napis' && !String(p.tekst ?? '').trim()) b.push('wpisz tekst napisu');
      return b;
    }
    if (!p.nazwa) b.push('wpisz nazwę');
    if (p._katNieznana) b.push(`nie ma kategorii „${p._katNieznana}” – wybierz z listy`);
    else if (!p.kat || !kategorie.has(p.kat)) b.push('wybierz kategorię z listy');
    if (p.typ === 'obszar') {
      const reczny = recznyKsztalt(p.geo);
      if (reczny && przecinaSie(reczny)) b.push('obrys obszaru przecina sam siebie – przesuń punkty');
      else if (!geometriaDla(p)?.length) b.push('kształt obszaru jest pusty – musi obejmować ląd jakiegoś państwa');
    } else {
      const pts = p.pkt ?? [];
      if (pts.length < 2) b.push('trasa musi mieć co najmniej 2 punkty');
      if (pts.some(([a, c]) => !(Math.abs(a) <= 90) || !Number.isFinite(c))) b.push('punkt trasy poza mapą');
    }
    return b;
  }

  async function zapisz() {
    if (!forma || forma.studio === 'usuniecie') return true;
    zFormularza();
    await przygotujGeometrie(forma);
    const bledy = sprawdzForme();
    if (bledy.length) {
      ustawStan(`Nie zapisano rysunku: ${bledy.join('; ')}.`, 'blad');
      return false;
    }
    const szkic = forma.typ === 'szkic';
    const dd = szkic ? ds : d;
    try {
      const swieze = (await dd.robocze(rok)).punkty;
      if (!szkic && forma.studio === 'nowy' && niezapisany) {
        const zajete = new Set([...idWPliku, ...swieze.map(r => r.id)]);
        const stare = forma.id;
        forma.id = slugId(`${forma.typ === 'obszar' ? '' : forma.typ + ' '}${forma.nazwa}`, rok, zajete);
        if (wybrany === stare) wybrany = forma.id;
      }
      const doZapisu = JSON.parse(odcisk(forma));
      const i = swieze.findIndex(r => r.id === forma.id);
      const lista = i >= 0 ? swieze.map((r, j) => (j === i ? doZapisu : r)) : swieze.concat(doZapisu);
      await dd.zapiszRobocze(rok, lista);
      if (szkic) {
        szkice = lista;
        if (!lataSzk.includes(rok)) lataSzk = [...lataSzk, rok].sort((a, b) => a - b);
      } else {
        robocze = lista;
        if (!lataRob.includes(rok)) lataRob = [...lataRob, rok].sort((a, b) => a - b);
      }
      niezapisany = false;
      migawka = odcisk(forma);
      rysuj();
      pokazPanel();
      ustawStan(szkic ? `Zapisano szkic w ${sciezkaRoboczych(rok, FOLDER_SZKICOW)}.`
        : `Zapisano roboczo „${forma.nazwa}” w ${sciezkaRoboczych(rok, FOLDER_RYSUNKOW)}. Na mapę trafi po „➡ Przenieś na mapę”.`, 'ok');
      return true;
    } catch (e) {
      console.error(e);
      ustawStan(`Nie zapisano rysunku: ${e.message}`, 'blad');
      return false;
    }
  }

  async function oznaczDoUsuniecia(w) {
    const t = await zapytaj({
      tytul: 'Usunąć rysunek z mapy?',
      tresc: `<p>${esc(TYPY[w.p.typ].nazwa)} <b>${esc(w.p.nazwa)}</b> zostanie <b>oznaczony do usunięcia</b> (zmiana robocza).</p>
        <p class="wyciszony">Plik mapy zmieni się dopiero po „➡ Przenieś na mapę” – wtedy zobaczysz podgląd zmian,
        a poprzednia wersja pliku trafi do kopii zapasowych.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null, glowny: true }, { tekst: '🗑 Oznacz do usunięcia', wartosc: 'tak', niebezpieczny: true }]
    });
    if (!t) return;
    try {
      const lista = (await d.robocze(rok)).punkty.filter(r => r.id !== w.p.id).concat({ ...structuredClone(w.mapowy), studio: 'usuniecie' });
      await d.zapiszRobocze(rok, lista);
      robocze = lista;
      forma = null;
      if (!lataRob.includes(rok)) lataRob = [...lataRob, rok].sort((a, b) => a - b);
      rysuj();
      pokazPanel();
      ustawStan(`„${w.p.nazwa}” oznaczony do usunięcia (roboczo).`, 'ok');
    } catch (e) {
      ustawStan(`Nie zapisano zmiany: ${e.message}`, 'blad');
    }
  }

  async function porzuc(w) {
    const rodzaj = forma?.id === w.p.id ? (forma.typ === 'szkic' ? 'szkic' : forma.studio) : w.rodzaj;
    if ((rodzaj === 'nowy' || rodzaj === 'szkic') && niezapisany) {
      forma = null; niezapisany = false; wybrany = null;
      rysuj(); pokazPanel();
      return;
    }
    if (rodzaj === 'poprawka' && niezapisany) {
      forma = null; niezapisany = false;
      rysuj(); pokazPanel();
      return;
    }
    const nazwa = esc(nazwaRys(w.p));
    const pytania = {
      nowy: ['Usunąć roboczy rysunek?', `Rysunek <b>${nazwa}</b> zniknie z pliku roboczego (kopia zostanie w studio/_kopie).`, '🗑 Usuń rysunek'],
      poprawka: ['Cofnąć poprawkę?', `Poprawka rysunku <b>${nazwa}</b> zniknie – zostanie wersja z mapy.`, '↩ Cofnij poprawkę'],
      usuniecie: ['Cofnąć usunięcie?', `Rysunek <b>${nazwa}</b> zostanie na mapie.`, '↩ Cofnij usunięcie'],
      szkic: ['Usunąć szkic?', `Szkic <b>${nazwa}</b> zniknie (kopia zostanie w studio/_kopie).`, '🗑 Usuń szkic']
    }[rodzaj];
    const t = await zapytaj({
      tytul: pytania[0], tresc: `<p>${pytania[1]}</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: pytania[2], wartosc: 'tak', glowny: true }]
    });
    if (!t) return;
    try {
      if (rodzaj === 'szkic') {
        const lista = (await ds.robocze(rok)).punkty.filter(r => r.id !== w.p.id);
        await ds.zapiszRobocze(rok, lista);
        szkice = lista;
        if (!lista.length) lataSzk = lataSzk.filter(r => r !== rok);
      } else {
        const lista = (await d.robocze(rok)).punkty.filter(r => r.id !== w.p.id);
        await d.zapiszRobocze(rok, lista);
        robocze = lista;
        if (!lista.length) lataRob = lataRob.filter(r => r !== rok);
      }
      forma = null; niezapisany = false;
      if (rodzaj === 'nowy' || rodzaj === 'szkic') wybrany = null;
      rysuj(); pokazPanel();
      ustawStan(`${pytania[2].replace(/^\S+\s/, '')}: „${nazwaRys(w.p)}”.`, 'ok');
    } catch (e) {
      ustawStan(`Nie zapisano zmiany: ${e.message}`, 'blad');
    }
  }

  /** Przeniesienie zmian roboczych (ids = lista id albo null = wszystkie z roku) do pliku mapy. */
  async function przenies(ids) {
    if (brudny() && !(await zapisz())) return;
    const zmiany = robocze.filter(r => !ids || ids.includes(r.id));
    if (!zmiany.length) { ustawStan('Brak zapisanych zmian roboczych do przeniesienia.', 'blad'); return; }
    let p;
    try {
      p = await d.przygotujPrzeniesienie(rok, zmiany);
    } catch (e) {
      ustawStan(`Nie można przenieść: ${e.message}`, 'blad');
      return;
    }
    if (p.bledy.length) {
      await zapytaj({
        tytul: 'Nie można przenieść',
        tresc: `<p>Plik mapy <code>${esc(p.sciezka)}</code> nie pasuje do zmian roboczych:</p><ul>${p.bledy.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
          <p class="wyciszony">Cofnij te zmiany robocze (↩) albo sprawdź plik mapy.</p>`,
        przyciski: [{ tekst: 'Zamknij', wartosc: null, glowny: true }]
      });
      return;
    }
    const rodz = { nowy: 0, poprawka: 0, usuniecie: 0 };
    for (const z of zmiany) rodz[z.studio]++;
    const { wartosc } = await oknoRoznic({
      tytul: `Przenieść na mapę: ${p.sciezka.split('/').pop()}?`,
      stary: p.stary,
      nowy: p.nowy,
      opis: `<p>Do pliku <code>${esc(p.sciezka)}</code> trafi: ${[rodz.nowy && `nowe rysunki: <b>${rodz.nowy}</b>`, rodz.poprawka && `poprawki: <b>${rodz.poprawka}</b>`, rodz.usuniecie && `usunięcia: <b>${rodz.usuniecie}</b>`].filter(Boolean).join(', ')}.
        Poprzednia wersja pliku trafi do kopii zapasowych. Te zmiany znikną z pliku roboczego.</p>
        ${p.formatInny ? '<div class="komunikat ostrzezenie">Plik mapy ma nietypowe formatowanie – po zapisie zmieni się też układ innych wierszy.</div>' : ''}`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '➡ Przenieś na mapę', wartosc: 'tak', glowny: true }]
    });
    if (wartosc !== 'tak') return;
    try {
      const kopia = await d.wykonajPrzeniesienie(p);
      const przeniesione = new Set(zmiany.map(z => z.id));
      const lista = (await d.robocze(rok)).punkty.filter(r => !przeniesione.has(r.id));
      await d.zapiszRobocze(rok, lista);
      if (!lista.length) lataRob = lataRob.filter(r => r !== rok);
      if (forma && przeniesione.has(forma.id)) { forma = null; niezapisany = false; }
      if (wybrany && przeniesione.has(wybrany) && zmiany.find(z => z.id === wybrany)?.studio === 'usuniecie') wybrany = null;
      await wczytaj(rok);
      pokazPanel();
      naZmianePlikuMapy();
      ustawStan(`Przeniesiono na mapę (${ileZmian(zmiany.length)}) – zapisano ${p.sciezka}` + (kopia ? ` · kopia: ${kopia.sciezka}` : ''), 'ok');
    } catch (e) {
      console.error(e);
      ustawStan(`Nie przeniesiono: ${e.message}`, 'blad');
    }
  }

  // ---------- wczytywanie roku ----------
  async function wczytaj(r) {
    const moj = ++token;
    let m = { sciezka: null, znaczniki: [], idWPliku: new Set(), lastModified: null }, rob = { punkty: [], lastModified: null };
    let szk = { punkty: [], lastModified: null }, ind = null, geojson = null;
    try {
      [ind, geojson] = await Promise.all([dane.czytajJson(PLIK_INDEKSU), dane.czytajJson(sciezkaRoku(r))]);
      [m, rob] = await Promise.all([d.mapowe(r), d.robocze(r)]);
    } catch (e) {
      if (moj !== token) return;
      if (e.name !== 'NotFoundError') ustawStan(`Rysunki roku ${r}: ${e.message}`, 'blad');
    }
    try { szk = await ds.robocze(r); } catch (e) { if (moj === token) ustawStan(`Szkice roku ${r}: ${e.message}`, 'blad'); }
    if (moj !== token) return;
    const nowa = [r, m.sciezka, m.lastModified, rob.lastModified, szk.lastModified, ind?.plik.lastModified, geojson?.plik.lastModified].join('|');
    if (nowa === sygnatura && rok === r) return;     // nic się nie zmieniło na dysku (np. powrót do okna)
    sygnatura = nowa;
    rok = r;
    mapowe = m.znaczniki;
    sciezkaMapy = m.sciezka;
    idWPliku = m.idWPliku;
    robocze = rob.punkty;
    szkice = szk.punkty;
    kategorie = new Map((ind?.dane.kategorie ?? []).map(k => [k.id, k]));
    ksztaltyInd = ind?.dane.ksztalty ?? {};
    const kg = `${r}|${geojson?.plik.lastModified}|${ind?.plik.lastModified}`;
    if (kg !== kluczGeometrii) { kluczGeometrii = kg; geometrie = new Map(); kraje.clear(); }
    if (geojson) kraje.set(r, mapaKrajow(geojson.dane));
    if (wybrany && !polaczone().some(w => w.p.id === wybrany)) { wybrany = null; forma = null; niezapisany = false; }
    rysuj();
    pokazPanel();
    policzObszary().catch(e => console.warn('Obszary:', e));
  }

  return {
    ustawKorzen(nowy) {
      korzen = nowy;
      d.ustawKorzen(nowy);
      ds.ustawKorzen(nowy);
      if (rysowanie.aktywne()) rysowanie.anuluj();
      rok = null; mapowe = []; robocze = []; szkice = []; wybrany = null; forma = null; niezapisany = false;
      lataRob = []; lataSzk = []; sygnatura = ''; geometrie = new Map(); kraje.clear(); kluczGeometrii = '';
      katalogRuchow = window.MojaMapaRuchy ?? null;
    },
    /** Wywoływane raz, po utworzeniu mapy Leaflet. */
    async ustawMape(m) {
      mapa = m;
      mapa.createPane('rysunkiObszary').style.zIndex = 410;
      mapa.createPane('rysunkiLinie').style.zIndex = 420;
      mapa.createPane('rysunkiGroty').style.zIndex = 430;
      mapa.createPane('rysunkiUchwyty').style.zIndex = 640;
      rendObszary = L.svg({ pane: 'rysunkiObszary', padding: 0.3 });
      mapa.addLayer(rendObszary);
      grupa = L.layerGroup().addTo(mapa);
      grupaUchwytow = L.layerGroup().addTo(mapa);
      rysowanie.ustawMape(mapa, 'rysunkiUchwyty');
      utworzSterowanie();
      if (korzen && !katalogRuchow) katalogRuchow = await wczytajKatalog(korzen, PLIK_RUCHOW, 'MojaMapaRuchy');
    },
    async pokazRok(r) {
      if (rysowanie.aktywne() && r !== rok) rysowanie.anuluj();
      if (korzen && !katalogRuchow) katalogRuchow = await wczytajKatalog(korzen, PLIK_RUCHOW, 'MojaMapaRuchy');
      [lataRob, lataSzk] = await Promise.all([d.lataRoboczych(), ds.lataRoboczych()]);
      await wczytaj(r);
    },
    /** Kliknięcie w mapę / państwo w trakcie rysowania – true = obsłużone przez rysowanie. */
    przechwycKlik(latlng) {
      if (!rysowanie.aktywne()) return false;
      rysowanie.klik(latlng);
      return true;
    },
    mozeOpuscic,
    odznacz,
    wybierz,
    brudny,
    zapisz,
    czyWybrany: () => !!wybrany,
    czyRysowanie: () => rysowanie.aktywne(),
    /** Rodzaje rysunków widoczne w trybie mapy (null = wszystkie; np. ['obszar'] na mapie gospodarczej). */
    ustawTypy(typy) {
      typyTrybu = typy?.length ? [...typy] : null;
      if (rysowanie.aktywne()) rysowanie.anuluj();
      rysuj();
    },
    anulujRysowanie: () => { if (rysowanie.aktywne()) rysowanie.anuluj(); }
  };
}
