// Punkty z opisami na podglądzie mapy (etap 6).
//
// • Pokazuje znaczniki roku z plików mapy (mapa-historyczna/dane/obiekty/<rok>.json) – tymi samymi symbolami
//   co mapa (katalog wspolne/symbole.js, czytany z folderu projektu).
// • Okienko „📍 Punkty” na mapie: włącz/wyłącz, szukaj, kategorie, ➕ Dodaj punkt, robocze zmiany roku.
// • Kliknięcie punktu: opis w prawym panelu. Punkt z mapy można „✎ Poprawić” albo „🗑 Usunąć z mapy” –
//   to tworzy zmianę roboczą w studio/punkty/<rok>.json. Punkt roboczy ma formularz i da się go przeciągać.
// • „➡ Przenieś na mapę” wpisuje zmiany robocze do pliku mapy (podgląd zmian + kopia zapasowa).

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { oknoRoznic } from './roznice.js';
import { wczytajKatalog } from './katalogi.js';
import { utworzDanePunktow, sciezkaRoboczych, POLA_FORMULARZA, slugId, bezOgonkow } from './punkty-dane.js';

const KLUCZ = 'studio:punkty';
const PLIK_SYMBOLI = 'wspolne/symbole.js';
const ROZMIARY = [[0.75, 'Mały'], [1, 'Zwykły'], [1.35, 'Duży'], [1.75, 'Bardzo duży']];
const KOLOR_DOMYSLNY = '#ffd740';
const OPIS_ZMIANY = {
  nowy: ['✚', 'Nowy punkt – roboczy'],
  poprawka: ['✎', 'Poprawka punktu z mapy – robocza'],
  usuniecie: ['🗑', 'Do usunięcia z mapy – zmiana robocza']
};
const ileZmian = n => `${n} ${n === 1 ? 'zmiana' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'zmiany' : 'zmian'}`;

// ---------- symbole (wspolne/symbole.js z folderu projektu) ----------
let symbole = null;          // { rozmiar, grupy, symbole }
async function wczytajSymbole(korzen) {
  symbole = await wczytajKatalog(korzen, PLIK_SYMBOLI, 'MojaMapaSymbole');
}
const symbolZnany = k => !!(k && symbole?.symbole?.[k]);
/** Katalog symboli dla innych modułów (warstwy mapy) – wczytuje go, jeśli jeszcze nie ma. */
export async function zapewnijSymbole(korzen) {
  if (!symbole && korzen) await wczytajSymbole(korzen);
}

function svgSymbolu(klucz, kolor, px) {
  const rysunek = symbole?.symbole?.[klucz]?.rysunek ?? '';
  return `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${kolor ? ` style="color:${esc(kolor)}"` : ''} aria-hidden="true">` +
    `<g class="sz-obrys">${rysunek}</g><g class="sz-rys">${rysunek}</g></svg>`;
}
const svgKolka = (kolor, px, r) =>
  `<svg class="sz" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true"><circle cx="${px / 2}" cy="${px / 2}" r="${r}" fill="${esc(kolor ?? 'currentColor')}" stroke="#0c0f1f" stroke-width="2"/></svg>`;

/** Wygląd jak na mapie: symbol z katalogu (nieznany = kółko), kolor, rozmiar 0,5–4. */
function wyglad(p) {
  const r = Number(p.rozmiar ?? 1);
  return { symbol: symbolZnany(p.symbol) ? p.symbol : null, kolor: p.kolor || KOLOR_DOMYSLNY, rozmiar: r > 0 ? Math.min(4, Math.max(0.5, r)) : 1 };
}
export function htmlIkony(p, skala = 1) {
  const w = wyglad(p);
  if (w.symbol) {
    const px = Math.round((symbole?.rozmiar ?? 24) * w.rozmiar * skala);
    return { px, html: svgSymbolu(w.symbol, w.kolor, px) };
  }
  const r = 7 * w.rozmiar * skala;
  const px = Math.round(2 * r + 4);
  return { px, html: svgKolka(w.kolor, px, r) };
}

/**
 * dane – wspólne dane mapy (czytajJson z pamięcią); kopie – kopie zapasowe
 * naPanel(pokaz) – pokaż/ukryj panel punktu zamiast panelu państwa; zmienRok(r) – przejście do innego roku
 * przedWyborem() – zamknij rysunek (etap 7) przed wyborem punktu; true = można
 */
export function utworzPunkty({ el, dane, kopie, ustawStan, otworzWEdytorze, naPanel, zmienRok, przedWyborem = async () => true }) {
  const d = utworzDanePunktow({ dane, kopie });
  let korzen = null, mapa = null, warstwa = null, sterowanie = null;
  let rok = null;
  let mapowe = [], sciezkaMapy = null, idWPliku = new Set();
  let robocze = [];
  let kategorie = new Map();             // id → { id, nazwa }
  let lataRob = [];
  const znaczniki = new Map();           // id → L.marker
  let wybrany = null;                    // id wybranego punktu
  let szkic = null;                      // punkt roboczy w formularzu (kopia)
  let niezapisany = false;               // szkic nie jest jeszcze w pliku roboczym (nowy albo świeża poprawka)
  let migawka = '';
  let dodawanie = false;
  let token = 0;
  let sygnatura = '';                    // rok + daty zmian plików – bez zmian = bez przerysowania
  let ciagniecie = false, odlozone = false;   // w trakcie przeciągania punktu nie przerysowujemy warstwy
  let wylaczone = false;                 // mapa gospodarcza / geograficzna: bez znaczników (jak na prawdziwych mapach)

  const zapamietane = (() => { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } })();
  const filtr = { widoczne: zapamietane.widoczne !== false, zwiniete: !!zapamietane.zwiniete, szukaj: '', ukryteKat: new Set(zapamietane.ukryteKat ?? []) };
  const zapiszFiltr = () => {
    try { localStorage.setItem(KLUCZ, JSON.stringify({ widoczne: filtr.widoczne, zwiniete: filtr.zwiniete, ukryteKat: [...filtr.ukryteKat].slice(-500) })); } catch { /* brak miejsca */ }
  };

  // ---------- lista punktów roku = mapa + zmiany robocze ----------
  function polaczone() {
    const wgId = new Map(robocze.map(r => [r.id, r]));
    const wynik = mapowe.map(m => {
      const r = wgId.get(m.id);
      return r ? { p: r, rodzaj: r.studio, mapowy: m } : { p: m, rodzaj: 'mapa', mapowy: m };
    });
    for (const r of robocze) if (r.studio === 'nowy') wynik.push({ p: r, rodzaj: 'nowy', mapowy: null });
    if (szkic && niezapisany && szkic.studio === 'nowy' && !wgId.has(szkic.id)) wynik.push({ p: szkic, rodzaj: 'nowy', mapowy: null });
    // punkt w formularzu pokazuje bieżący szkic
    if (szkic) for (const w of wynik) if (w.p.id === szkic.id) { w.p = szkic; w.rodzaj = szkic.studio; }
    return wynik;
  }
  const pasujeDoSzukania = p => !filtr.szukaj || [p.nazwa, p.opis, p.data, p.miejsceRegion, (p.panstwa ?? []).join(' ')]
    .some(x => bezOgonkow(x).includes(bezOgonkow(filtr.szukaj)));
  const widoczny = w => !wylaczone && (w.p.id === wybrany ||
    (filtr.widoczne && !filtr.ukryteKat.has(w.p.kat) && pasujeDoSzukania(w.p)));

  // ---------- rysowanie ----------
  function ikona(w) {
    const { px, html } = htmlIkony(w.p);
    const klasy = ['punkt-mapy', w.rodzaj !== 'mapa' ? `roboczy ${w.rodzaj}` : '', w.p.id === wybrany ? 'wybrany' : ''].filter(Boolean).join(' ');
    return L.divIcon({ className: klasy, iconSize: [px, px], html });
  }

  function rysuj() {
    if (!mapa || !warstwa) return;
    if (ciagniecie) { odlozone = true; return; }
    warstwa.clearLayers();
    znaczniki.clear();
    for (const w of polaczone()) {
      if (!widoczny(w)) continue;
      const { px } = htmlIkony(w.p);
      const ciagniety = !!szkic && w.p.id === szkic.id && szkic.studio !== 'usuniecie';
      const m = L.marker([w.p.lat, w.p.lng], {
        icon: ikona(w), pane: 'punktyStudia', keyboard: false, riseOnHover: true, draggable: ciagniety,
        zIndexOffset: w.p.id === wybrany ? 1000 : w.rodzaj !== 'mapa' ? 500 : 0
      });
      m.bindTooltip(`<b>${esc(w.p.nazwa || 'Bez nazwy')}</b>${w.p.data ? `<br><span class="wyciszony">${esc(w.p.data)}</span>` : ''}` +
        (w.rodzaj !== 'mapa' ? `<br><i>${esc(OPIS_ZMIANY[w.rodzaj][1])}</i>` : ''),
      { direction: 'top', offset: [0, -px / 2 - 2], className: 'dymek-mapy' });
      m.on('click', e => { L.DomEvent.stopPropagation(e); wybierz(w.p.id); });
      if (ciagniety) {
        m.on('dragstart', () => { ciagniecie = true; });
        m.on('dragend', () => {
          ciagniecie = false;
          if (odlozone) { odlozone = false; setTimeout(rysuj, 0); }
          const ll = m.getLatLng();
          szkic.lat = Math.round(ll.lat * 10000) / 10000;
          szkic.lng = Math.round(L.Util.wrapNum(ll.lng, [-180, 180], true) * 10000) / 10000;
          const f = el.info;
          f.querySelector('#pk-lat').value = szkic.lat;
          f.querySelector('#pk-lng').value = szkic.lng;
          odswiezPrzyciski();
        });
      }
      warstwa.addLayer(m);
      znaczniki.set(w.p.id, m);
    }
    odswiezSterowanie();
  }

  // ---------- okienko „📍 Punkty” na mapie ----------
  function utworzSterowanie() {
    const Kontrolka = L.Control.extend({
      onAdd() {
        const div = L.DomUtil.create('div', 'punkty-ster');
        div.innerHTML = `
          <div class="ps-glowa">
            <label title="Pokaż punkty (znaczniki) tego roku"><input type="checkbox" class="ps-widoczne"> 📍 Punkty <span class="ps-licznik"></span></label>
            <button type="button" class="ps-zwin" title="Zwiń / rozwiń">▾</button>
          </div>
          <div class="ps-tresc">
            <button type="button" class="przycisk maly ps-dodaj" title="Kliknij, a potem kliknij miejsce na mapie">+ Dodaj punkt</button>
            <input type="search" class="ps-szukaj" placeholder="Szukaj punktu w tym roku…" autocomplete="off">
            <div class="ps-wyniki"></div>
            <div class="ps-kat-glowa">Kategorie
              <button type="button" class="link" data-wszystkie="1">wszystkie</button> ·
              <button type="button" class="link" data-wszystkie="0">żadna</button></div>
            <div class="ps-kategorie"></div>
            <div class="ps-robocze"></div>
          </div>`;
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        return div;
      }
    });
    sterowanie = new Kontrolka({ position: 'topright' }).addTo(mapa).getContainer();
    sterowanie.hidden = wylaczone;
    const q = s => sterowanie.querySelector(s);
    q('.ps-widoczne').checked = filtr.widoczne;
    sterowanie.classList.toggle('zwiniete', filtr.zwiniete);
    q('.ps-widoczne').addEventListener('change', e => { filtr.widoczne = e.target.checked; zapiszFiltr(); rysuj(); });
    q('.ps-zwin').addEventListener('click', () => { filtr.zwiniete = !filtr.zwiniete; sterowanie.classList.toggle('zwiniete', filtr.zwiniete); zapiszFiltr(); });
    q('.ps-dodaj').addEventListener('click', () => (dodawanie ? anulujDodawanie() : zacznijDodawanie()));
    q('.ps-szukaj').addEventListener('input', e => { filtr.szukaj = e.target.value.trim(); rysuj(); });
    sterowanie.addEventListener('click', async e => {
      const t = e.target;
      if (t.closest('[data-wszystkie]')) {
        const wl = t.closest('[data-wszystkie]').dataset.wszystkie === '1';
        for (const id of katRoku()) wl ? filtr.ukryteKat.delete(id) : filtr.ukryteKat.add(id);
        zapiszFiltr(); rysuj(); return;
      }
      const kat = t.closest('[data-kat]');
      if (kat && t.matches('input')) {
        t.checked ? filtr.ukryteKat.delete(kat.dataset.kat) : filtr.ukryteKat.add(kat.dataset.kat);
        zapiszFiltr(); rysuj(); return;
      }
      const wynik = t.closest('[data-punkt]');
      if (wynik) { await wybierz(wynik.dataset.punkt, { pokaz: true }); return; }
      const r = t.closest('[data-rok]');
      if (r) { zmienRok(+r.dataset.rok); return; }
      if (t.closest('.ps-przenies-wszystkie')) przenies(null);
    });
  }

  const katRoku = () => [...new Set(polaczone().map(w => w.p.kat))];

  function odswiezSterowanie() {
    if (!sterowanie) return;
    const q = s => sterowanie.querySelector(s);
    const wszystkie = polaczone();
    const ileWidac = wszystkie.filter(widoczny).length;
    q('.ps-licznik').textContent = rok == null ? '' : `${ileWidac === wszystkie.length ? wszystkie.length : `${ileWidac}/${wszystkie.length}`}`;
    q('.ps-dodaj').disabled = !sciezkaMapy;
    q('.ps-dodaj').textContent = dodawanie ? '✕ Anuluj dodawanie' : '+ Dodaj punkt';
    q('.ps-dodaj').classList.toggle('glowny', dodawanie);
    q('.ps-dodaj').title = sciezkaMapy ? 'Kliknij, a potem kliknij miejsce na mapie' : `Brak pliku obiektów mapy dla roku ${rok}`;

    // wyniki szukania
    q('.ps-wyniki').innerHTML = filtr.szukaj
      ? (wszystkie.filter(w => pasujeDoSzukania(w.p)).slice(0, 40).map(w => `<button type="button" class="ps-wynik" data-punkt="${esc(w.p.id)}">
          <span class="ps-ikona">${htmlIkony(w.p, 0.7).html}</span><span>${esc(w.p.nazwa || 'Bez nazwy')}</span></button>`).join('') ||
        '<div class="wyciszony">Brak punktów pasujących do szukania.</div>')
      : '';

    // kategorie roku z liczbą punktów
    const ile = new Map();
    for (const w of wszystkie) ile.set(w.p.kat, (ile.get(w.p.kat) ?? 0) + 1);
    q('.ps-kategorie').innerHTML = [...ile].sort((a, b) => nazwaKat(a[0]).localeCompare(nazwaKat(b[0]), 'pl')).map(([k, n]) =>
      `<label data-kat="${esc(k)}" title="${esc(k)}"><input type="checkbox" ${filtr.ukryteKat.has(k) ? '' : 'checked'}>
        <span>${esc(nazwaKat(k))}</span><span class="wyciszony">${n}</span></label>`).join('') ||
      `<div class="wyciszony">${sciezkaMapy ? 'W tym roku nie ma punktów.' : 'Brak pliku obiektów dla tego roku.'}</div>`;

    // zmiany robocze
    const rodzaje = { nowy: 0, poprawka: 0, usuniecie: 0 };
    for (const r of robocze) rodzaje[r.studio] = (rodzaje[r.studio] ?? 0) + 1;
    const inne = lataRob.filter(r => r !== rok);
    q('.ps-robocze').innerHTML = (robocze.length ? `<div class="ps-robocze-ramka">
        <b>Robocze w ${rok}: ${ileZmian(robocze.length)}</b>
        <div class="wyciszony">${[rodzaje.nowy && `nowe: ${rodzaje.nowy}`, rodzaje.poprawka && `poprawki: ${rodzaje.poprawka}`, rodzaje.usuniecie && `usunięcia: ${rodzaje.usuniecie}`].filter(Boolean).join(' · ')}</div>
        <button type="button" class="przycisk maly ps-przenies-wszystkie" title="Wpisz wszystkie zmiany robocze tego roku do pliku mapy (z podglądem zmian)">➡ Przenieś wszystkie na mapę</button>
      </div>` : '') +
      (inne.length ? `<div class="ps-inne-lata">Robocze zmiany także w: ${inne.map(r => `<button type="button" class="link" data-rok="${r}">${r}</button>`).join(', ')}</div>` : '');
  }

  const nazwaKat = id => kategorie.get(id)?.nazwa ?? id ?? '(bez kategorii)';

  // ---------- panel punktu ----------
  const akapity = t => String(t ?? '').split(/\n\s*\n/).filter(a => a.trim()).map(a => `<p>${esc(a).replace(/\n/g, '<br>')}</p>`).join('');
  const odcisk = p => JSON.stringify(POLA_FORMULARZA.map(k => p?.[k] ?? null));
  const brudny = () => !!szkic && (niezapisany || odcisk(szkic) !== migawka);

  function pokazPanel() {
    if (!wybrany) { el.info.innerHTML = ''; naPanel(false); return; }
    const w = polaczone().find(x => x.p.id === wybrany);
    if (!w) { wybrany = null; szkic = null; naPanel(false); return; }
    naPanel(true);
    if (szkic && szkic.id === wybrany && szkic.studio !== 'usuniecie') pokazFormularz(w);
    else pokazOpis(w);
  }

  function glowaPunktu(p) {
    return `<div class="punkt-glowa"><span class="punkt-ikona">${htmlIkony(p, 1.25).html}</span>
      <div><h2>${esc(p.nazwa || 'Bez nazwy')}</h2>
      <div class="wyciszony">${[p.data, nazwaKat(p.kat)].filter(Boolean).map(esc).join(' · ')}</div></div></div>`;
  }

  function pokazOpis(w) {
    const p = w.p;
    const zmiana = w.rodzaj !== 'mapa' ? OPIS_ZMIANY[w.rodzaj] : null;
    const inne = Object.entries(p).filter(([k]) => !['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'miejsceRegion', 'lat', 'lng', 'kolor', 'symbol',
      'rozmiar', 'opis', 'panstwa', 'zrodloInformacji', 'studio'].includes(k));
    el.info.innerHTML = `
      ${zmiana ? `<div class="punkt-zmiana ${w.rodzaj}">${zmiana[0]} ${esc(zmiana[1])}</div>` : ''}
      ${glowaPunktu(p)}
      <div class="punkt-fakty">
        ${p.miejsceRegion ? `<div>Miejsce: <b>${esc(p.miejsceRegion)}</b></div>` : ''}
        ${p.panstwa?.length ? `<div>Państwa: ${esc(p.panstwa.join(', '))}</div>` : ''}
        <div class="wyciszony">Położenie: ${esc(p.lat)}, ${esc(p.lng)}</div>
      </div>
      <div class="punkt-przyciski">
        ${w.rodzaj === 'mapa' ? `
          <button type="button" class="przycisk maly" data-akcja="popraw" title="Utwórz kopię roboczą i popraw pola albo przeciągnij punkt">✎ Popraw</button>
          <button type="button" class="przycisk maly niebezpieczny" data-akcja="usun-z-mapy" title="Oznacz do usunięcia (zmiana robocza – plik mapy zmieni się dopiero po „Przenieś na mapę”)">🗑 Usuń z mapy…</button>`
        : `
          <button type="button" class="przycisk maly glowny" data-akcja="przenies" title="Wpisz tę zmianę do pliku mapy (z podglądem zmian)">➡ Przenieś na mapę</button>
          <button type="button" class="przycisk maly" data-akcja="porzuc">↩ Cofnij usunięcie</button>`}
        <button type="button" class="przycisk maly" data-akcja="w-pliku" title="Otwórz plik mapy w edytorze w miejscu tego punktu">📝 W pliku mapy</button>
        <button type="button" class="przycisk maly" data-akcja="przybliz">🔍 Przybliż</button>
      </div>
      <div class="punkt-opis">${akapity(p.opis) || '<p class="wyciszony">Brak opisu.</p>'}</div>
      ${inne.length ? `<details class="punkt-inne"><summary>Inne pola z pliku (${inne.length})</summary>
        <table class="dane-panstwa">${inne.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</td></tr>`).join('')}</table></details>` : ''}
      <p class="zrodlo">id: ${esc(p.id)}${p.zrodloInformacji ? ` · źródło informacji: ${esc(p.zrodloInformacji)}` : ''}<br>plik: ${esc(sciezkaMapy ?? '')}</p>`;
  }

  function pokazFormularz(w) {
    const p = szkic;
    const zmiana = OPIS_ZMIANY[p.studio];
    const inne = Object.keys(p).filter(k => !['rok', 'rokDo', 'id', 'typ', 'studio', ...POLA_FORMULARZA].includes(k));
    const rozmiary = ROZMIARY.some(([r]) => r === Number(p.rozmiar ?? 1)) ? ROZMIARY : [...ROZMIARY, [Number(p.rozmiar), `Własny (${p.rozmiar})`]];
    el.info.innerHTML = `
      <div class="punkt-zmiana ${p.studio}">${zmiana[0]} ${esc(zmiana[1])}${niezapisany ? ' · <b>niezapisana</b>' : ''}</div>
      <form class="punkt-formularz" autocomplete="off" onsubmit="return false">
        <label>Nazwa <input id="pk-nazwa" value="${esc(p.nazwa ?? '')}" placeholder="np. Bitwa pod Kurskiem" required></label>
        <label>Data <input id="pk-data" value="${esc(p.data ?? '')}" placeholder="np. 5 lipca – 23 sierpnia 1943 r."></label>
        <label>Miejsce / region <input id="pk-miejsce" value="${esc(p.miejsceRegion ?? '')}" placeholder="np. Kursk, ZSRR"></label>
        <label>Kategoria <input id="pk-kat" list="pk-lista-kat" value="${esc(p.kat ? `${nazwaKat(p.kat)} · ${p.kat}` : '')}" placeholder="wybierz z listy…"></label>
        <datalist id="pk-lista-kat"></datalist>
        <label>Państwa <input id="pk-panstwa" value="${esc((p.panstwa ?? []).join(', '))}" placeholder="po przecinku, np. Niemcy, ZSRR"></label>
        <label>Opis <textarea id="pk-opis" rows="9" placeholder="Opis wydarzenia (pusta linia = nowy akapit)">${esc(p.opis ?? '')}</textarea></label>
        <label>Źródło informacji <input id="pk-zrodlo" value="${esc(p.zrodloInformacji ?? '')}" placeholder="np. dokument-1942 (można zostawić puste)"></label>
        <fieldset class="pk-wyglad">
          <legend>Wygląd</legend>
          <details class="pk-symbole">
            <summary><span class="pk-symbol-teraz">${htmlIkony(p).html}</span> Symbol: <b class="pk-symbol-nazwa">${esc(symbolZnany(p.symbol) ? symbole.symbole[p.symbol].nazwa : 'kółko')}</b> <span class="wyciszony">(kliknij, by zmienić)</span></summary>
            <div class="pk-siatka" style="color:${esc(wyglad(p).kolor)}">${siatkaSymboli(p.symbol)}</div>
          </details>
          <div class="pk-wiersz">
            <label>Kolor <input type="color" id="pk-kolor" value="${esc(kolorHex(p.kolor))}"></label>
            <label>Wielkość <select id="pk-rozmiar">${rozmiary.map(([r, n]) => `<option value="${r}" ${Number(p.rozmiar ?? 1) === r ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          </div>
        </fieldset>
        <fieldset class="pk-polozenie">
          <legend>Położenie <span class="wyciszony">(albo przeciągnij punkt na mapie)</span></legend>
          <div class="pk-wiersz">
            <label>Szerokość <input type="number" id="pk-lat" step="0.0001" min="-90" max="90" value="${esc(p.lat)}"></label>
            <label>Długość <input type="number" id="pk-lng" step="0.0001" min="-180" max="180" value="${esc(p.lng)}"></label>
          </div>
        </fieldset>
        ${inne.length ? `<p class="wyciszony pk-inne">Inne pola z pliku zostają bez zmian: ${inne.map(esc).join(', ')}.</p>` : ''}
      </form>
      <div class="punkt-przyciski">
        <button type="button" class="przycisk maly glowny" data-akcja="zapisz" title="Zapisz w pliku roboczym studio/punkty/${rok}.json (Ctrl+S)">💾 Zapisz roboczo</button>
        <button type="button" class="przycisk maly" data-akcja="przenies" title="Wpisz tę zmianę do pliku mapy (z podglądem zmian)">➡ Przenieś na mapę</button>
        <button type="button" class="przycisk maly" data-akcja="porzuc">${p.studio === 'nowy' ? (niezapisany ? '✕ Porzuć' : '🗑 Usuń punkt') : '↩ Cofnij poprawkę'}</button>
        <button type="button" class="przycisk maly" data-akcja="przybliz">🔍 Przybliż</button>
      </div>
      <p class="zrodlo">id: ${esc(p.id ?? '(nada się przy zapisie)')} · rok ${rok}<br>
        ${niezapisany ? 'jeszcze nie ma go w pliku roboczym' : `plik roboczy: ${esc(sciezkaRoboczych(rok))}`}</p>`;

    const lista = el.info.querySelector('#pk-lista-kat');
    const wRoku = katRoku().filter(Boolean);
    const opcje = [...wRoku, ...[...kategorie.keys()].filter(k => !wRoku.includes(k))];
    lista.innerHTML = opcje.map(k => `<option value="${esc(nazwaKat(k))} · ${esc(k)}">`).join('');
    odswiezPrzyciski();
  }

  function siatkaSymboli(wybranySymbol) {
    const przycisk = (k, nazwa, opis, html) => `<button type="button" class="sz-przycisk${(k || null) === (symbolZnany(wybranySymbol) ? wybranySymbol : null) ? ' aktywny' : ''}"
      data-symbol="${esc(k)}" title="${esc(nazwa)}${opis ? ` – ${esc(opis)}` : ''}">${html}</button>`;
    let html = `<div class="sz-siatka">${przycisk('', 'Kółko', 'zwykły znacznik', svgKolka(null, 22, 6.5))}</div>`;
    if (!symbole?.symbole) return html + '<p class="wyciszony">Nie wczytano katalogu symboli (wspolne/symbole.js).</p>';
    const grupy = (symbole.grupy ?? []).map(g => ({ ...g, lista: [] }));
    for (const [k, s] of Object.entries(symbole.symbole)) {
      let g = grupy.find(x => x.id === s.grupa) ?? grupy.find(x => x.id === 'inne');
      if (!g) grupy.push(g = { id: 'inne', nazwa: 'Inne', lista: [] });
      g.lista.push([k, s]);
    }
    return html + grupy.filter(g => g.lista.length).map(g => `<div class="sz-grupa">${esc(g.nazwa)}</div>
      <div class="sz-siatka">${g.lista.map(([k, s]) => przycisk(k, s.nazwa ?? k, s.opis, svgSymbolu(k, null, 22))).join('')}</div>`).join('');
  }

  function kolorHex(k) {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = '#ffd740';
    c.fillStyle = String(k ?? KOLOR_DOMYSLNY);
    return /^#[0-9a-f]{6}$/i.test(c.fillStyle) ? c.fillStyle : '#ffd740';
  }

  function odczytajKategorie(tekst) {
    tekst = tekst.trim();
    if (!tekst) return null;
    const id = /·\s*(\S+)\s*$/.exec(tekst)?.[1] ?? tekst;
    if (kategorie.has(id)) return id;
    const t = bezOgonkow(tekst);
    return [...kategorie.values()].find(k => bezOgonkow(k.nazwa) === t)?.id ?? undefined;   // undefined = nie rozpoznano
  }

  /** Formularz → szkic (bez zapisu). */
  function zFormularza() {
    if (!szkic) return;
    const f = el.info;
    const v = id => f.querySelector('#' + id)?.value ?? '';
    if (!f.querySelector('#pk-nazwa')) return;
    szkic.nazwa = v('pk-nazwa').trim();
    szkic.data = v('pk-data').trim();
    szkic.miejsceRegion = v('pk-miejsce').trim();
    const kat = odczytajKategorie(v('pk-kat'));
    szkic._katNieznana = kat === undefined ? v('pk-kat').trim() : null;
    if (kat !== undefined) szkic.kat = kat;
    szkic.panstwa = v('pk-panstwa').split(',').map(s => s.trim()).filter(Boolean);
    szkic.opis = v('pk-opis').replace(/\s+$/, '');
    szkic.zrodloInformacji = v('pk-zrodlo').trim();
    szkic.kolor = v('pk-kolor');
    szkic.rozmiar = Number(v('pk-rozmiar')) || 1;
    const lat = parseFloat(v('pk-lat')), lng = parseFloat(v('pk-lng'));
    if (Number.isFinite(lat)) szkic.lat = lat;
    if (Number.isFinite(lng)) szkic.lng = lng;
  }

  function odswiezPrzyciski() {
    const b = el.info.querySelector('[data-akcja="zapisz"]');
    if (!b) return;
    b.disabled = !brudny();
    b.textContent = brudny() ? '💾 Zapisz roboczo' : '✓ Zapisane roboczo';
  }

  /** Odświeżenie wyglądu punktu na mapie po zmianie pól (kolor, symbol, wielkość, położenie, nazwa). */
  function odswiezZnacznik() {
    const m = znaczniki.get(szkic?.id);
    if (!m) { rysuj(); return; }
    m.setIcon(ikona({ p: szkic, rodzaj: szkic.studio }));
    if (m.options.draggable && m.dragging) { m.dragging.disable(); m.dragging.enable(); }   // nowa ikona = nowy element do chwytania
    m.setLatLng([szkic.lat, szkic.lng]);
    const { px } = htmlIkony(szkic);
    m.setTooltipContent(`<b>${esc(szkic.nazwa || 'Bez nazwy')}</b>${szkic.data ? `<br><span class="wyciszony">${esc(szkic.data)}</span>` : ''}<br><i>${esc(OPIS_ZMIANY[szkic.studio][1])}</i>`);
    m.getTooltip().options.offset = [0, -px / 2 - 2];
    const t = el.info.querySelector('.pk-symbol-teraz');
    if (t) t.innerHTML = htmlIkony(szkic).html;
    const s = el.info.querySelector('.pk-siatka');
    if (s) s.style.color = wyglad(szkic).kolor;
  }

  el.info.addEventListener('input', e => {
    if (!szkic || !e.target.closest('.punkt-formularz')) return;
    zFormularza();
    e.target.classList.toggle('zle', e.target.id === 'pk-kat' && szkic._katNieznana != null && szkic._katNieznana !== '');
    if (['pk-kolor', 'pk-rozmiar', 'pk-lat', 'pk-lng', 'pk-nazwa', 'pk-data'].includes(e.target.id)) odswiezZnacznik();
    odswiezPrzyciski();
  });
  el.info.addEventListener('change', e => {
    if (!szkic || e.target.id !== 'pk-kat') return;
    zFormularza();
    if (szkic.kat && !szkic._katNieznana) e.target.value = `${nazwaKat(szkic.kat)} · ${szkic.kat}`;
  });

  el.info.addEventListener('click', async e => {
    const sym = e.target.closest('[data-symbol]');
    if (sym && szkic) {
      szkic.symbol = sym.dataset.symbol || null;
      for (const b of el.info.querySelectorAll('.sz-przycisk')) b.classList.toggle('aktywny', b === sym);
      el.info.querySelector('.pk-symbol-nazwa').textContent = szkic.symbol ? symbole.symbole[szkic.symbol].nazwa : 'kółko';
      odswiezZnacznik();
      odswiezPrzyciski();
      return;
    }
    const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
    if (!akcja || !wybrany) return;
    const w = polaczone().find(x => x.p.id === wybrany);
    if (!w) return;
    if (akcja === 'przybliz') mapa.setView([w.p.lat, w.p.lng], Math.max(mapa.getZoom(), 5));
    if (akcja === 'w-pliku') otworzWEdytorze(sciezkaMapy, { szukaj: `"id": "${w.p.id}"` });
    if (akcja === 'popraw') {
      szkic = { ...structuredClone(w.mapowy), studio: 'poprawka' };
      niezapisany = true;
      migawka = odcisk(szkic);
      rysuj();
      pokazPanel();
      ustawStan('Kopia robocza – zmień pola albo przeciągnij punkt, potem „💾 Zapisz roboczo”. Plik mapy na razie bez zmian.');
    }
    if (akcja === 'usun-z-mapy') await oznaczDoUsuniecia(w);
    if (akcja === 'zapisz') await zapisz();
    if (akcja === 'porzuc') await porzuc(w);
    if (akcja === 'przenies') {
      if (brudny() && !(await zapisz())) return;     // nowy punkt dostaje przy zapisie stałe id
      await przenies([wybrany]);
    }
  });

  // ---------- działania ----------
  /** Pytanie przed porzuceniem niezapisanego punktu. true = można iść dalej. */
  async function mozeOpuscic() {
    if (!brudny()) return true;
    const w = await zapytaj({
      tytul: 'Niezapisany punkt',
      tresc: `<p>Punkt <b>${esc(szkic.nazwa || 'Bez nazwy')}</b> ma niezapisane zmiany.</p>`,
      przyciski: [
        { tekst: 'Anuluj', wartosc: null },
        { tekst: 'Porzuć zmiany', wartosc: 'porzuc', niebezpieczny: true },
        { tekst: '💾 Zapisz roboczo', wartosc: 'zapisz', glowny: true }
      ]
    });
    if (w === 'zapisz') return zapisz();
    if (w === 'porzuc') { szkic = null; niezapisany = false; return true; }
    return false;
  }

  async function wybierz(id, { pokaz = false } = {}) {
    if (id === wybrany) { if (pokaz) przesunDo(id); return true; }
    if (!(await przedWyborem())) return false;
    if (!(await mozeOpuscic())) return false;
    wybrany = id;
    const w = polaczone().find(x => x.p.id === id);
    // punkt roboczy (nowy / poprawka) od razu w formularzu
    if (w && (w.rodzaj === 'nowy' || w.rodzaj === 'poprawka')) {
      szkic = structuredClone(robocze.find(r => r.id === id) ?? w.p);
      niezapisany = false;
      migawka = odcisk(szkic);
    } else szkic = null;
    rysuj();
    pokazPanel();
    if (pokaz) przesunDo(id);
    return true;
  }

  function przesunDo(id) {
    const w = polaczone().find(x => x.p.id === id);
    if (w) mapa.setView([w.p.lat, w.p.lng], Math.max(mapa.getZoom(), 4));
  }

  async function odznacz() {
    if (!wybrany) return true;
    if (!(await mozeOpuscic())) return false;
    wybrany = null;
    szkic = null;
    niezapisany = false;
    rysuj();
    pokazPanel();
    return true;
  }

  function zacznijDodawanie() {
    if (!sciezkaMapy) return;
    dodawanie = true;
    mapa.getContainer().classList.add('tryb-dodawania');
    ustawStan('Kliknij na mapie miejsce nowego punktu (Esc – anuluj).');
    odswiezSterowanie();
  }
  function anulujDodawanie() {
    dodawanie = false;
    mapa?.getContainer().classList.remove('tryb-dodawania');
    odswiezSterowanie();
  }

  async function dodajW(latlng) {
    anulujDodawanie();
    if (!(await przedWyborem())) return;
    if (!(await mozeOpuscic())) return;
    const tymczasowe = `nowy-${Date.now()}`;
    // kategoria: najczęstsza w tym roku (do zmiany w formularzu)
    const ile = new Map();
    for (const m of mapowe) ile.set(m.kat, (ile.get(m.kat) ?? 0) + 1);
    const kat = [...ile].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    szkic = {
      rok, rokDo: rok, id: tymczasowe, kat, typ: 'znacznik', nazwa: '', data: '', miejsceRegion: '',
      lat: Math.round(latlng.lat * 10000) / 10000, lng: Math.round(L.Util.wrapNum(latlng.lng, [-180, 180], true) * 10000) / 10000,
      kolor: KOLOR_DOMYSLNY, symbol: null, rozmiar: 1, opis: '', panstwa: [], zrodloInformacji: '', studio: 'nowy'
    };
    niezapisany = true;
    migawka = odcisk(szkic);
    wybrany = tymczasowe;
    rysuj();
    pokazPanel();
    el.info.querySelector('#pk-nazwa')?.focus();
    ustawStan('Nowy punkt: wpisz nazwę i opis, sprawdź kategorię, potem „💾 Zapisz roboczo”.');
  }

  function sprawdzSzkic() {
    const bledy = [];
    if (!szkic.nazwa) bledy.push('wpisz nazwę');
    if (szkic._katNieznana) bledy.push(`nie ma kategorii „${szkic._katNieznana}” – wybierz z listy`);
    else if (!szkic.kat || !kategorie.has(szkic.kat)) bledy.push('wybierz kategorię z listy');
    if (!(Math.abs(szkic.lat) <= 90) || !(Math.abs(szkic.lng) <= 180)) bledy.push('położenie poza mapą (szerokość −90…90, długość −180…180)');
    return bledy;
  }

  async function zapisz() {
    if (!szkic || szkic.studio === 'usuniecie') return true;
    zFormularza();
    const bledy = sprawdzSzkic();
    if (bledy.length) {
      ustawStan(`Nie zapisano punktu: ${bledy.join('; ')}.`, 'blad');
      return false;
    }
    try {
      const swieze = (await d.robocze(rok)).punkty;
      if (szkic.studio === 'nowy' && niezapisany) {
        const zajete = new Set([...idWPliku, ...swieze.map(r => r.id)]);
        const stare = szkic.id;
        szkic.id = slugId(szkic.nazwa, rok, zajete);
        if (wybrany === stare) wybrany = szkic.id;
      }
      const { _katNieznana, ...doZapisu } = szkic;
      const lista = swieze.filter(r => r.id !== szkic.id).concat(doZapisu);
      await d.zapiszRobocze(rok, lista);
      robocze = lista;
      niezapisany = false;
      migawka = odcisk(szkic);
      if (!lataRob.includes(rok)) lataRob = [...lataRob, rok].sort((a, b) => a - b);
      rysuj();
      pokazPanel();
      ustawStan(`Zapisano roboczo „${szkic.nazwa}” w ${sciezkaRoboczych(rok)}. Na mapę trafi po „➡ Przenieś na mapę”.`, 'ok');
      return true;
    } catch (e) {
      console.error(e);
      ustawStan(`Nie zapisano punktu: ${e.message}`, 'blad');
      return false;
    }
  }

  async function oznaczDoUsuniecia(w) {
    const t = await zapytaj({
      tytul: 'Usunąć punkt z mapy?',
      tresc: `<p>Punkt <b>${esc(w.p.nazwa)}</b> zostanie <b>oznaczony do usunięcia</b> (zmiana robocza).</p>
        <p class="wyciszony">Plik mapy zmieni się dopiero po „➡ Przenieś na mapę” – wtedy zobaczysz podgląd zmian,
        a poprzednia wersja pliku trafi do kopii zapasowych.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null, glowny: true }, { tekst: '🗑 Oznacz do usunięcia', wartosc: 'tak', niebezpieczny: true }]
    });
    if (!t) return;
    try {
      const swieze = (await d.robocze(rok)).punkty.filter(r => r.id !== w.p.id);
      const lista = swieze.concat({ ...structuredClone(w.mapowy), studio: 'usuniecie' });
      await d.zapiszRobocze(rok, lista);
      robocze = lista;
      szkic = null;
      if (!lataRob.includes(rok)) lataRob = [...lataRob, rok].sort((a, b) => a - b);
      rysuj();
      pokazPanel();
      ustawStan(`„${w.p.nazwa}” oznaczony do usunięcia (roboczo).`, 'ok');
    } catch (e) {
      ustawStan(`Nie zapisano zmiany: ${e.message}`, 'blad');
    }
  }

  async function porzuc(w) {
    const rodzaj = szkic?.id === w.p.id ? szkic.studio : w.rodzaj;
    if (rodzaj === 'nowy' && niezapisany) {   // nowy, jeszcze nie w pliku – po prostu znika
      szkic = null; niezapisany = false; wybrany = null;
      rysuj(); pokazPanel();
      return;
    }
    if (rodzaj === 'poprawka' && niezapisany) {   // świeża poprawka – wracamy do wersji z mapy
      szkic = null; niezapisany = false;
      rysuj(); pokazPanel();
      return;
    }
    const pytania = {
      nowy: ['Usunąć roboczy punkt?', `Punkt <b>${esc(w.p.nazwa)}</b> zniknie z pliku roboczego (kopia zostanie w studio/_kopie).`, '🗑 Usuń punkt'],
      poprawka: ['Cofnąć poprawkę?', `Poprawka punktu <b>${esc(w.p.nazwa)}</b> zniknie – zostanie wersja z mapy.`, '↩ Cofnij poprawkę'],
      usuniecie: ['Cofnąć usunięcie?', `Punkt <b>${esc(w.p.nazwa)}</b> zostanie na mapie.`, '↩ Cofnij usunięcie']
    }[rodzaj];
    const t = await zapytaj({
      tytul: pytania[0], tresc: `<p>${pytania[1]}</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: pytania[2], wartosc: 'tak', glowny: true }]
    });
    if (!t) return;
    try {
      const lista = (await d.robocze(rok)).punkty.filter(r => r.id !== w.p.id);
      await d.zapiszRobocze(rok, lista);
      robocze = lista;
      if (!lista.length) lataRob = lataRob.filter(r => r !== rok);
      szkic = null; niezapisany = false;
      if (rodzaj === 'nowy') wybrany = null;
      rysuj(); pokazPanel();
      ustawStan(`${pytania[2].replace(/^\S+\s/, '')}: „${w.p.nazwa}”.`, 'ok');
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
      opis: `<p>Do pliku <code>${esc(p.sciezka)}</code> trafi: ${[rodz.nowy && `nowe punkty: <b>${rodz.nowy}</b>`, rodz.poprawka && `poprawki: <b>${rodz.poprawka}</b>`, rodz.usuniecie && `usunięcia: <b>${rodz.usuniecie}</b>`].filter(Boolean).join(', ')}.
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
      if (szkic && przeniesione.has(szkic.id)) { szkic = null; niezapisany = false; }
      if (wybrany && przeniesione.has(wybrany) && zmiany.find(z => z.id === wybrany)?.studio === 'usuniecie') wybrany = null;
      await wczytaj(rok);
      pokazPanel();
      ustawStan(`Przeniesiono na mapę (${ileZmian(zmiany.length)}) – zapisano ${p.sciezka}` + (kopia ? ` · kopia: ${kopia.sciezka}` : ''), 'ok');
    } catch (e) {
      console.error(e);
      ustawStan(`Nie przeniesiono: ${e.message}`, 'blad');
    }
  }

  // ---------- wczytywanie roku ----------
  async function wczytaj(r) {
    const moj = ++token;
    let m, rob, ind;
    try {
      [m, rob, ind] = await Promise.all([d.mapowe(r), d.robocze(r), d.indeks()]);
    } catch (e) {
      if (moj !== token) return;
      rok = r; mapowe = []; robocze = []; sciezkaMapy = null; sygnatura = '';
      // brak obiekty.json / pliku roku – okienko pokaże „Brak pliku obiektów”; inne błędy na pasku stanu
      if (e.name !== 'NotFoundError') ustawStan(`Punkty roku ${r}: ${e.message}`, 'blad');
      rysuj();
      return;
    }
    if (moj !== token) return;
    const nowa = `${r}|${m.sciezka}|${m.lastModified}|${rob.lastModified}|${ind.kategorie?.length}`;
    if (nowa === sygnatura && rok === r) return;     // nic się nie zmieniło na dysku (np. powrót do okna)
    sygnatura = nowa;
    rok = r;
    mapowe = m.znaczniki;
    sciezkaMapy = m.sciezka;
    idWPliku = m.idWPliku;
    robocze = rob.punkty;
    kategorie = new Map((ind.kategorie ?? []).map(k => [k.id, k]));
    if (wybrany && !polaczone().some(w => w.p.id === wybrany)) { wybrany = null; szkic = null; niezapisany = false; }
    rysuj();
    pokazPanel();
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && dodawanie) { anulujDodawanie(); ustawStan('Anulowano dodawanie punktu.'); }
  });

  return {
    ustawKorzen(nowy) {
      korzen = nowy;
      d.ustawKorzen(nowy);
      rok = null; mapowe = []; robocze = []; wybrany = null; szkic = null; niezapisany = false; lataRob = []; sygnatura = '';
      symbole = window.MojaMapaSymbole ?? null;
    },
    /** Wywoływane raz, po utworzeniu mapy Leaflet. */
    async ustawMape(m) {
      mapa = m;
      mapa.createPane('punktyStudia').style.zIndex = 450;
      warstwa = L.layerGroup().addTo(mapa);
      utworzSterowanie();
      if (korzen && !symbole) await wczytajSymbole(korzen);
    },
    /** Punkty dla roku (po zmianie roku albo powrocie do widoku). */
    async pokazRok(r) {
      if (korzen && !symbole) await wczytajSymbole(korzen);
      lataRob = await d.lataRoboczych();
      await wczytaj(r);
    },
    mozeOpuscic,
    odznacz,
    wybierz,
    brudny,
    zapisz,
    czyDodawanie: () => dodawanie,
    /** Mapa historyczna: punkty widać; gospodarcza i geograficzna: bez punktów (okienko „📍 Punkty” znika). */
    ustawWlaczone(tak) {
      wylaczone = !tak;
      if (wylaczone && dodawanie) anulujDodawanie();
      if (sterowanie) sterowanie.hidden = wylaczone;
      rysuj();
    },
    dodajW,
    anulujDodawanie,
    czyWybrany: () => !!wybrany
  };
}
