// Wpisanie punktu albo strzałki kroniki do zwykłej mapy historycznej (mapa-historyczna/dane/obiekty/<rok>.json).
// Używa go edytor kroniki („Dodaj do mapy historycznej”) i widok całej serii. Zawsze najpierw pytanie – rok, kategoria,
// państwa i podobne obiekty, które już są na mapie – a przed zapisem kopia zapasowa pliku mapy.

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { utworzDanePunktow } from './punkty-dane.js';
import { czytajDate } from '../../wspolne/kronika/kronika-czas.js';

export const TYPY_NA_MAPE = { znacznik: 'punkt', ruch: 'strzałka', deportacja: 'deportacja' };
/** Pola obiektu, które idą na mapę. */
const POLA_MAPY = ['typ', 'nazwa', 'data', 'lat', 'lng', 'pkt', 'kolor', 'symbol', 'rozmiar', 'rodzajRuchu', 'grubosc', 'opis', 'opisZrodla', 'opisUwagi'];

const rokDnia = n => new Date(n * 86400000).getUTCFullYear();
/** Lata wydarzenia z jego daty: [od, do] (nieczytelna data = rok kroniki). */
export function lataObiektu(o, rokKroniki) {
  const d = czytajDate(o.data, rokKroniki);
  return d ? [rokDnia(d.od), rokDnia(d.do)] : [rokKroniki, rokKroniki];
}

/**
 * L – Leaflet (odległości); daneMapy – dane mapy studia (czytajJson); kopie – kopie zapasowe; korzen() – folder projektu
 * obiektyRoku(rok) → obiekty z pliku roku mapy; ustawStan(tekst, rodzaj)
 */
export function utworzNaMape({ L, daneMapy, kopie, korzen, obiektyRoku, ustawStan }) {
  const magazyn = utworzDanePunktow({ dane: daneMapy, kopie });
  let naMapie = new Map();                                             // rok → Set id obiektów z pliku mapy
  async function idRoku(r) {
    if (!naMapie.has(r)) naMapie.set(r, new Set((await obiektyRoku(r).catch(() => [])).map(o => o.id)));
    return naMapie.get(r);
  }
  /** Rok mapy, na której obiekt o tym id już jest, albo null. */
  async function rokNaMapie(id, [od, doR]) {
    for (let r = od; r <= doR; r++) if ((await idRoku(r)).has(id)) return r;
    return null;
  }

  const km = (a, b) => L.latLng(a).distanceTo(L.latLng(b)) / 1000;
  const punkty = o => (o.pkt?.length ? [o.pkt[0], o.pkt.at(-1)] : [[o.lat, o.lng]]);
  /** Obiekty roku podobne do o: ten sam typ, blisko i w podobnym czasie. */
  function podobne(o, lista, r) {
    const d = czytajDate(o.data, r), P = punkty(o);
    return lista.filter(x => {
      if ((x.typ === 'znacznik') !== (o.typ === 'znacznik') || !TYPY_NA_MAPE[x.typ]) return false;
      const Q = punkty(x);
      if (o.typ === 'znacznik' ? !(km(P[0], Q[0]) < 40) : !(km(P.at(-1), Q.at(-1)) < 90)) return false;
      const e = czytajDate(x.data, r);
      return !d || !e || (d.od <= e.do + 5 && e.od <= d.do + 5);
    }).slice(0, 6);
  }
  /** Kategoria najbliższych obiektów tego samego typu z podobnego czasu (podpowiedź – można zmienić w pytaniu). */
  function kategoriaObok(o, lista, r) {
    const d = czytajDate(o.data, r), P = punkty(o).at(-1), glosy = new Map();
    for (const x of lista) {
      if (x.typ === 'obszar' || !TYPY_NA_MAPE[x.typ] || !x.kat) continue;
      const e = czytajDate(x.data, r), blisko = !d || !e || (d.od <= e.do + 20 && e.od <= d.do + 20);
      const waga = (x.kolor === o.kolor ? 2 : 1) * (blisko ? 2 : 1) * (x.typ === o.typ ? 1.5 : 1) / (km(P, punkty(x).at(-1)) + 60) ** 2;
      glosy.set(x.kat, (glosy.get(x.kat) ?? 0) + waga);
    }
    return [...glosy].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  }

  /** Pyta i wpisuje obiekt do pliku mapy. Zwraca rok, do którego trafił, albo null (anulowane lub błąd). */
  async function dodaj(o, zakres) {
    magazyn.ustawKorzen(korzen());
    const tresc = document.createElement('div');
    tresc.className = 'ss-okno';
    const lata = [], listy = new Map();
    for (let r = zakres[0]; r <= zakres[1]; r++) lata.push(r);
    const listaRoku = async r => { if (!listy.has(r)) listy.set(r, await obiektyRoku(r)); return listy.get(r); };
    tresc.innerHTML = `<p><b>${esc(o.nazwa)}</b> (${esc([TYPY_NA_MAPE[o.typ], o.data].filter(Boolean).join(', '))}) trafi na zwykłą mapę historyczną, razem z opisem i źródłami. W kronice nic się nie zmieni.</p>
      ${o.opis ? '' : '<p class="ss-o-bez-opisu">Ten obiekt nie ma jeszcze opisu – na mapie po kliknięciu będzie widać samą nazwę i datę.</p>'}
      <div class="ss-o-pola"><label>Rok na mapie <select class="ss-o-rok">${lata.map(r => `<option>${r}</option>`).join('')}</select></label>
      <label>Kategoria <select class="ss-o-kat"></select></label>
      <label class="ss-o-szerokie">Państwa (po przecinku, mogą zostać puste) <input class="ss-o-panstwa" placeholder="np. Polska, Niemcy" value="${esc([].concat(o.panstwa ?? []).join(', '))}"></label></div>
      <div class="ss-o-podobne"></div>`;
    const wybor = tresc.querySelector('.ss-o-rok'), kat = tresc.querySelector('.ss-o-kat');
    try {
      const kategorie = new Map(((await magazyn.indeks())?.kategorie ?? []).map(k => [k.id, k.nazwa ?? k.id]));
      const odswiez = async () => {
        const r = +wybor.value, lista = await listaRoku(r), wRoku = [...new Set(lista.map(x => x.kat).filter(Boolean))], pod = kategoriaObok(o, lista, r);
        kat.innerHTML = wRoku.sort((a, b) => String(kategorie.get(a) ?? a).localeCompare(String(kategorie.get(b) ?? b), 'pl')).map(k => `<option value="${esc(k)}"${k === pod ? ' selected' : ''}>${esc(kategorie.get(k) ?? k)}</option>`).join('');
        const p = podobne(o, lista, r);
        tresc.querySelector('.ss-o-podobne').innerHTML = p.length
          ? `<div class="komunikat ostrzezenie"><b>Na mapie w ${r} r. są już podobne obiekty:</b><ul>${p.map(x => `<li>${esc(x.nazwa)} (${esc(x.data ?? '')})</li>`).join('')}</ul>Jeśli to jest to samo wydarzenie, na mapie będzie widać dwa razy.</div>` : '';
      };
      await odswiez();
      wybor.addEventListener('change', () => odswiez().catch(() => {}));
    } catch (e) { ustawStan(`Nie można dodać: ${e.message}`, 'blad'); return null; }
    const tak = await zapytaj({ tytul: 'Dodać do mapy historycznej?', tresc, przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Dodaj do mapy', wartosc: 'tak', glowny: true }] });
    if (tak !== 'tak') return null;
    const r = +wybor.value;
    const nowy = { studio: 'nowy', rok: r, rokDo: r, id: o.id, kat: kat.value, panstwa: tresc.querySelector('.ss-o-panstwa').value.split(',').map(x => x.trim()).filter(Boolean) };
    for (const p of POLA_MAPY) if (o[p] != null) nowy[p] = structuredClone(o[p]);
    try {
      const p = await magazyn.przygotujPrzeniesienie(r, [nowy]);
      if (p.bledy.length) throw new Error(p.bledy.join('; '));
      const kopia = await magazyn.wykonajPrzeniesienie(p);
      naMapie.delete(r);
      ustawStan(`Dodano do mapy historycznej: „${o.nazwa}”, rok ${r} (${p.sciezka})${kopia ? ` · kopia: ${kopia.sciezka}` : ''}`, 'ok');
      return r;
    } catch (e) {
      console.error(e);
      ustawStan(`Nie dodano do mapy: ${e.message}`, 'blad');
      return null;
    }
  }
  return { dodaj, rokNaMapie, wyczysc: () => { naMapie = new Map(); } };
}
