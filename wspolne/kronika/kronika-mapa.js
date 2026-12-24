// Kronika na prawdziwej mapie historycznej (etap 10d studia). Wczytuje ją wspolne/kronika/start.js.
//   • przycisk „Kronika” na dolnym pasku mapy (#narzedzia-mapy) i okienko z listą opublikowanych kronik,
//   • „▶ Kronika” w rozwiniętym gotowym zestawie, gdy kronika ma pole „zestaw” z id tego zestawu,
//   • link do kroniki: …/index.html?kronika=<nazwa> (kronika rusza sama po otwarciu mapy), z &scena=<numer> – od tej sceny,
//     z &skrot=1 – wersja skrócona, z &jezyk=en – po angielsku (gdy kronika ma tłumaczenie).
// Serie (serie.json obok spis.json): „II Wojna Światowa” to jedna pozycja listy, po kliknięciu widać rozdziały – kronika-serie.js.
// Kroniki publikuje studio (edytor kroniki → „➡ Opublikuj na mapie”): pliki <nazwa>.json i spis.json w folderze kronik
// mapy (mapa-historyczna/kroniki/), własna muzyka w kroniki/muzyka/. Odtwarzacz (kronika.js) jest ten sam co w studiu.

import { utworzKronike } from './kronika.js';
import { podlaczOknoUstawien } from './kronika-ustawienia.js';
import { wynikiKroniki } from './kronika-nauka.js';
import { jezykTeraz } from './kronika-jezyk.js';
import { PLIK_SERII, przygotujSerie, rozdzialKroniki, tylkoWSerii, zNastepnym, nazwaRozdzialu, htmlSerii, htmlRozdzialow } from './kronika-serie.js';
import { mapaKrajow, lataGeo, czesciObszaru, naWielokaty } from './kronika-rysunki.js';

const IKONY = {
  kronika: 'M4 5h16v12H4ZM2 21h20M8 9l3 2-3 2Zm5 0h4m-4 4h4',
  zamknij: 'M6 6l12 12M6 18 18 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  gra: 'M7 4.5v15L19 12Z'
};
const znak = k => `<svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="${IKONY[k]}"/></svg>`;
const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const $ = id => document.getElementById(id);
const LIMIT_LAT = 4;                       // ile plików granic (lata/<rok>.geojson) trzymać w pamięci

let mapa = null, cfg = null, kronika = null, przycisk = null, okno = null;
let spis = [];                             // [{ nazwa, plik, tytul, rok, zestaw, sceny, czas }]
let spisGotowy = Promise.resolve([]);
let serie = [];                            // serie kronik (serie.json) – kronika-serie.js
let otwartaSeria = null;                   // id serii, której rozdziały widać na liście
let rok = null;
let grana = null;                          // nazwa odtwarzanej kroniki (link do sceny)
let granaSeria = null;                     // seria, z której ruszyła kronika (następny rozdział na końcu)
const jest = nazwa => spis.some(k => k.nazwa === nazwa);
document.addEventListener('mojamapa:rok', e => { if (e.detail?.rok != null) rok = +e.detail.rok; });

/** Folder kronik mapy (np. …/mapa-historyczna/kroniki/) – tam, gdzie spis.json. */
const folderKronik = () => new URL('./', new URL(cfg?.kroniki ?? 'kroniki/spis.json', location.href));
const adres = p => new URL(p, location.href).href;

// ---------- dane mapy (pliki obok index.html) ----------
const jsony = new Map();
function json(url) {
  if (!jsony.has(url)) {
    jsony.set(url, fetch(url).then(o => {
      if (!o.ok) throw new Error(`${new URL(url).pathname}: HTTP ${o.status}`);
      return o.json();
    }).catch(e => { jsony.delete(url); throw e; }));
  }
  return jsony.get(url);
}
const indeksObiektow = () => json(adres(cfg.obiekty));
/** Obiekt mapy o danym id z plików jego roku (dane/obiekty/<rok>.json według indeksu). */
async function obiektMapy(id, r) {
  const ind = await indeksObiektow();
  const folder = new URL('./', adres(cfg.obiekty));
  for (const p of (ind.pliki ?? []).filter(x => x.od <= r && r <= x.do)) {
    const w = await json(new URL(p.plik, folder).href).catch(() => null);
    const o = (w?.obiekty ?? (Array.isArray(w) ? w : []))?.find?.(x => x.id === id);
    if (o) return o;
  }
  return null;
}
// granice lat: kilka ostatnio użytych w pamięci (jeden rok to kilkadziesiąt MB po wczytaniu)
const granice = new Map();
function graniceRoku(r) {
  if (granice.has(r)) { const g = granice.get(r); granice.delete(r); granice.set(r, g); return g; }
  const g = fetch(adres(String(cfg.lata.plik).replace('{rok}', r))).then(o => {
    if (!o.ok) throw new Error(`granice ${r}: HTTP ${o.status}`);
    return o.json();
  });
  g.catch(() => granice.delete(r));
  granice.set(r, g);
  while (granice.size > LIMIT_LAT) granice.delete(granice.keys().next().value);
  return g;
}
/** Kształt obszaru liczony z granic państw – tak jak na mapie (wspolne/silnik.js → geometriaObszaru). */
async function ksztaltObszaru(o, r) {
  if (typeof turf === 'undefined' || !o.geo) return null;
  const lata = new Set();
  lataGeo(o.geo, r, lata);
  const kraje = new Map();
  for (const x of lata) {
    const g = await graniceRoku(x).catch(() => null);
    if (g) kraje.set(x, mapaKrajow(g));
  }
  const ind = await indeksObiektow();
  return naWielokaty(czesciObszaru(o.geo, kraje, ind.ksztalty ?? {}, r));
}

// ---------- rok mapy ----------
function warstwyKrajow() {
  const w = [];
  mapa.eachLayer(l => { if (l.feature && l.options?.pane === 'kraje') w.push(l); });
  return w;
}
/** Zmiana roku przez kronikę: pole roku silnika, potem czekanie, aż mapa narysuje granice nowego roku. */
async function rokDlaKroniki(r) {
  if (r == null || r === rok) return;
  const pole = $('rok-etykieta');
  if (!pole) return;
  const stare = new Set(warstwyKrajow().map(l => L.stamp(l)));
  pole.value = r;
  pole.dispatchEvent(new Event('change'));
  const t0 = performance.now();
  while (performance.now() - t0 < 20000) {
    await new Promise(ok => setTimeout(ok, 100));
    if (rok !== r) continue;
    const teraz = warstwyKrajow();
    if (teraz.length && !teraz.some(l => stare.has(L.stamp(l)))) break;
  }
  await new Promise(ok => setTimeout(ok, 350));          // obiekty roku rysują się zaraz po granicach
}

// ---------- odtwarzacz ----------
function gracz() {
  kronika ??= utworzKronike({
    mapa, L,
    obiekt: obiektMapy,
    ksztaltObszaru,
    rok: () => rok,
    ustawRok: rokDlaKroniki,
    naZmiane: st => {
      if (st !== 'stop') return;
      const u = new URL(location.href);                  // po zamknięciu kroniki link ?kronika= już nie obowiązuje
      if (u.searchParams.has('kronika')) { for (const p of ['kronika', 'scena', 'skrot', 'jezyk']) u.searchParams.delete(p); history.replaceState(history.state, '', u); }
    },
    symbole: () => window.MojaMapaSymbole ?? null,
    potencjal: () => json(adres(cfg.potencjal ?? 'dane/potencjal.json')),
    flaga: kod => adres(`${cfg.flagi?.folder ?? 'flagi/'}${encodeURIComponent(kod)}.png`),
    kolejnaKronika: nazwa => {
      const w = spis.find(k => k.nazwa === nazwa);
      const r = granaSeria?.rozdzialy.find(x => x.nazwa === nazwa), id = granaSeria?.id;
      return w ? { tytul: r ? nazwaRozdzialu(r) : w.tytul ?? nazwa, uruchom: () => uruchom(nazwa, null, false, null, id) } : null;
    },
    linkSceny: n => (grana ? adresKroniki(grana, n) : null),
    muzykaPlik: async sciezka => new URL(sciezka, folderKronik()).href      // „muzyka/plik.mp3” – względem folderu kronik
  });
  return kronika;
}

/** Link do kroniki, z numerem sceny (od 1) – od tej sceny. */
function adresKroniki(nazwa, scena = null) {
  const u = new URL(location.href);
  for (const p of ['rok', 'widok', 'kw', 'scena', 'skrot', 'jezyk']) u.searchParams.delete(p);
  u.searchParams.set('kronika', nazwa);
  if (scena) u.searchParams.set('scena', scena);
  if (scena && jezykTeraz() === 'en') u.searchParams.set('jezyk', 'en');        // link do sceny otwiera się w tym języku, w którym go skopiowano
  return u.href;
}

/** scena – numer od 1 (z linku); bez niej kronika sama pyta, czy wrócić do ostatnio oglądanego miejsca. */
async function uruchom(nazwa, scena = null, skrot = false, jezyk = null, idSerii = null) {
  await spisGotowy;
  if (serie.some(x => x.id === nazwa)) { otwartaSeria = nazwa; pokazListe(true); return; }      // link do całej serii: lista jej rozdziałów
  const wpis = spis.find(k => k.nazwa === nazwa);
  if (!wpis) { pokazListe(true, `Nie ma kroniki „${nazwa}” na tej mapie – wybierz jedną z listy.`); return; }
  pokazListe(false);
  const okienko = $('okno-obiektu');
  if (okienko && !okienko.hidden) okienko.querySelector('[data-akcja="zamknij"]')?.click();
  let s;
  try {
    const o = await fetch(new URL(wpis.plik, folderKronik()), { cache: 'no-cache' });
    if (!o.ok) throw new Error(`HTTP ${o.status}`);
    s = await o.json();
  } catch (e) {
    pokazListe(true, `Nie wczytano kroniki „${wpis.tytul ?? nazwa}” (${e.message}).`);
    return;
  }
  grana = nazwa;
  // rozdział z listy serii (albo kronika, która jest tylko w serii) proponuje na końcu następny rozdział
  granaSeria = idSerii || tylkoWSerii(serie, nazwa) ? rozdzialKroniki(serie, nazwa, idSerii)?.seria ?? null : null;
  if (granaSeria) s = zNastepnym(s, granaSeria, nazwa, jest);
  const bledy = await gracz().odtworz(s, { nazwa, od: scena ? scena - 1 : null, skrot, jezyk });
  if (bledy?.length) pokazListe(true, `Kronika „${wpis.tytul ?? nazwa}” ma błędy: ${bledy.join('; ')}`);
}

// ---------- przycisk i lista ----------
/** Najlepszy wynik quizu z tej przeglądarki. */
const wynikTekst = k => { const q = wynikiKroniki(k.nazwa).quiz; return q ? `quiz: ${q.najlepszy} / ${q.z}` : null; };
const ileMin = s => (s >= 90 ? `ok. ${Math.round(s / 60)} min` : `ok. ${Math.max(1, Math.round(s))} s`);
/** Wiersz kroniki na liście; rozdzial – pozycja w serii (numer zamiast ▶, tytuł i daty rozdziału). */
function wierszKroniki(k, rozdzial = null) {
  return `<div class="sk-wiersz">
        <button type="button" class="sk-kronika" data-kronika="${esc(k.nazwa)}"${rozdzial ? ` data-z-serii="${esc(otwartaSeria)}"` : ''} title="Odtwórz kronikę">
          <span class="sk-gra${rozdzial ? ' sk-nr' : ''}">${rozdzial ? esc(rozdzial.nr) : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKONY.gra}"/></svg>`}</span>
          <span class="sk-opis"><b>${esc(rozdzial?.tytul ?? k.tytul)}</b>${k.tytulEn && !rozdzial ? `<small class="sk-en" lang="en">EN: ${esc(k.tytulEn)}</small>` : ''}<small>${[rozdzial ? rozdzial.lata : k.rok, k.czas ? ileMin(k.czas) + (k.czasSkrotu ? ` albo ${ileMin(k.czasSkrotu).replace('ok. ', '')} w skrócie` : '') : null, wynikTekst(k), k.sceny ? `${k.sceny} scen` : null].filter(Boolean).map(esc).join(' · ')}</small>
            ${k.zestawNazwa && !rozdzial ? `<small class="sk-zestaw">🗂 ${esc(k.zestawNazwa)}</small>` : ''}</span>
        </button><button type="button" class="sk-boczny" data-link="${esc(k.nazwa)}" title="Kopiuj link do tej kroniki" aria-label="Kopiuj link">${znak('link')}</button></div>`;
}
function wypelnijListe() {
  const pole = okno.querySelector('.kl-lista'), seria = serie.find(s => s.id === otwartaSeria);
  if (seria) {
    pole.innerHTML = htmlRozdzialow(seria, r => { const k = spis.find(x => x.nazwa === r.nazwa); return k ? wierszKroniki(k, r) : ''; });
    return;
  }
  const lista = spis.filter(k => !tylkoWSerii(serie, k.nazwa)).sort((a, b) => (a.rok ?? 0) - (b.rok ?? 0) || String(a.tytul).localeCompare(String(b.tytul), 'pl'));
  const zSerii = serie.filter(s => s.rozdzialy.some(r => jest(r.nazwa)))
    .map(s => htmlSerii(s, jest, `<button type="button" class="sk-boczny" data-link="${esc(s.id)}" title="Kopiuj link do listy rozdziałów" aria-label="Kopiuj link">${znak('link')}</button>`)).join('');
  pole.innerHTML = zSerii + lista.map(k => wierszKroniki(k)).join('') || '<p class="kl-pusto">Na tej mapie nie ma jeszcze kronik.</p>';
}
function pokazListe(pokaz, uwaga = '') {
  if (!okno) return;
  const u = okno.querySelector('.kl-uwaga');
  u.textContent = uwaga;
  u.hidden = !uwaga;
  okno.hidden = !pokaz;
  przycisk?.setAttribute('aria-expanded', String(pokaz));
  if (!pokaz) return;
  wypelnijListe();
  const r = przycisk.getBoundingClientRect();
  const szer = okno.offsetWidth || 360;
  okno.style.left = `${Math.max(8, Math.min(innerWidth - szer - 8, r.left + r.width / 2 - szer / 2))}px`;
  okno.style.bottom = `${Math.max(8, innerHeight - r.top + 10)}px`;
}
function zbudujPrzycisk() {
  const dock = $('narzedzia-mapy');
  if (!dock || przycisk) return;
  przycisk = document.createElement('button');
  przycisk.type = 'button';
  przycisk.id = 'kronika-przycisk';
  przycisk.title = 'Kronika – animowana opowieść o wydarzeniach (jak w filmie dokumentalnym)';
  przycisk.setAttribute('aria-controls', 'kronika-lista');
  przycisk.setAttribute('aria-expanded', 'false');
  przycisk.setAttribute('aria-label', 'Kronika');
  przycisk.innerHTML = `${znak('kronika')}<span>Kronika</span>`;
  dock.append(przycisk);

  okno = document.createElement('div');
  okno.id = 'kronika-lista';
  okno.className = 'kronika-lista sk-okno';
  okno.hidden = true;
  okno.setAttribute('role', 'dialog');
  okno.setAttribute('aria-label', 'Kroniki');
  okno.innerHTML = `
    <div class="kl-glowa">${znak('kronika')}<strong>Kroniki</strong>
      <button type="button" class="kl-zamknij" title="Zamknij" aria-label="Zamknij">${znak('zamknij')}</button></div>
    <p class="kl-uwaga" role="alert" hidden></p>
    <div class="kl-lista"></div>
    <p class="kl-rada">Kronika to animowana opowieść na mapie. Ruch myszką wstrzymuje ją (zmienisz to w ⚙ na pasku kroniki), ← / → – poprzednia / następna scena.</p>`;
  document.body.append(okno);
  L.DomEvent.disableScrollPropagation(okno);
  L.DomEvent.disableClickPropagation(okno);

  przycisk.addEventListener('click', () => pokazListe(okno.hidden));
  okno.addEventListener('click', e => {
    if (e.target.closest('.kl-zamknij')) { pokazListe(false); przycisk.focus(); return; }
    const k = e.target.closest('[data-kronika]');
    if (k) { uruchom(k.dataset.kronika, null, false, null, k.dataset.zSerii ?? null); return; }
    const se = e.target.closest('[data-seria], [data-seria-wstecz]');
    if (se) {                                               // seria → jej rozdziały albo powrót do głównej listy
      otwartaSeria = se.dataset.seria ?? null;
      wypelnijListe();
      okno.querySelector('.kl-lista').scrollTop = 0;
      okno.querySelector(otwartaSeria ? '[data-seria-wstecz]' : '[data-seria]')?.focus({ preventScroll: true });
      return;
    }
    const l = e.target.closest('[data-link]');
    if (l) {
      const link = adresKroniki(l.dataset.link);
      navigator.clipboard?.writeText(link).then(() => {
        l.classList.add('skopiowany');
        l.title = 'Skopiowano link';
        setTimeout(() => { l.classList.remove('skopiowany'); l.title = 'Kopiuj link do tej kroniki'; }, 1800);
      }, () => prompt('Link do kroniki:', link));
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !okno.hidden) pokazListe(false); });
}

// ---------- wejścia z start.js ----------
/** Spis opublikowanych kronik (Promise z listą z spis.json) – zaraz po wczytaniu modułu. */
export function przygotuj(obietnicaSpisu) {
  spisGotowy = Promise.resolve(obietnicaSpisu).then(l => {
    spis = (Array.isArray(l) ? l : []).filter(k => k && typeof k.nazwa === 'string' && typeof k.plik === 'string');
    return spis;
  });
}
/** „▶ Kronika” w rozwiniętym zestawie z pliku (id zestawu "g-<id>"), gdy jest opublikowana kronika tego zestawu. */
export function przyciskZestawu(z, miejsce) {
  if (!z?.staly) return;
  spisGotowy.then(() => {
    const k = spis.find(x => x.zestaw != null && `g-${x.zestaw}` === z.id);
    if (!k || miejsce.childElementCount) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = '▶ Kronika';
    b.title = `Odtwórz kronikę „${k.tytul}” – animowaną opowieść o tym zestawie`;
    b.addEventListener('click', e => { e.stopPropagation(); uruchom(k.nazwa); });
    miejsce.append(b);
  });
}
/** Interfejs mapy gotowy (silnik wywołał interfejsAtlasu): przycisk na dolnym pasku i ewentualny start z linku. */
export async function podlacz({ map, cfg: c }) {
  mapa = map;
  cfg = c;
  const pole = $('rok-etykieta');
  if (pole && Number.isFinite(+pole.value)) rok ??= +pole.value;
  await spisGotowy;
  serie = przygotujSerie(await fetch(new URL(PLIK_SERII, folderKronik()), { cache: 'no-cache' }).then(o => (o.ok ? o.json() : null)).catch(() => null));
  if (!spis.length) return;                                 // mapa bez kronik wygląda jak dawniej
  // nazwy zestawów do listy (z indeksu obiektów – tego samego, z którego silnik bierze gotowe zestawy)
  indeksObiektow().then(ind => {
    const nazwy = new Map((ind?.zestawy ?? []).map(z => [String(z.id), z.nazwa]));
    for (const k of spis) if (k.zestaw != null) k.zestawNazwa = nazwy.get(String(k.zestaw)) ?? null;
  }).catch(() => {});
  zbudujPrzycisk();
  podlaczOknoUstawien();
  const adresStrony = new URL(location.href).searchParams;
  const z = adresStrony.get('kronika'), scena = parseInt(adresStrony.get('scena'), 10);
  if (z) setTimeout(() => uruchom(z, scena > 0 ? scena : null, adresStrony.get('skrot') === '1', adresStrony.get('jezyk')), 600);                // start z linku – po narysowaniu mapy
}
