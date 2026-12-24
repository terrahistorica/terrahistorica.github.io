// Narzędzia edytora kronik (etap 19): szablony, szkic z zestawu mapy, szkic z tekstu (kalendarium), kontrola przed publikacją,
// statystyki, porównanie wersji scena po scenie i wybór scen z innej kroniki. Same funkcje – okna otwiera kronika-edytor.js.

import { czytajDate, dzienTekst } from '../../wspolne/kronika/kronika-czas.js';
import { esc } from './pomocnicze.js';
import { maAngielski, tekstyDoTlumaczenia, zeSciezki } from '../../wspolne/kronika/kronika-jezyk.js';

const MIESIACE = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const miesiacDnia = d => { const x = new Date(d * 864e5); return `${MIESIACE[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
const uprosc = t => String(t ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Liczba z polską odmianą: ile(5, 'scena', 'sceny', 'scen') → „5 scen”. */
export const ile = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c}`;

// ---------- szablony ----------
/** Miejsca do uzupełnienia w szablonie są w nawiasach kwadratowych – wyłapuje je kontrola przed publikacją. */
export const DO_UZUPELNIENIA = /\[[^\]]*(wpisz|wybierz|wstaw)[^\]]*\]/i;
const plansza = (styl, tytul, reszta = {}) => ({ typ: 'plansza', styl, tytul, ...reszta });
export const SZABLONY = [
  {
    id: 'kampania', nazwa: 'Kampania wojskowa', opis: 'czołówka, tło, siły stron, przebieg tydzień po tygodniu, bilans, epilog, źródła',
    kroki: w => [
      { typ: 'kamera', ...w, lot: 0 },
      plansza('czolowka', '[wpisz tytuł kampanii]', { podtytul: '[wpisz daty: od – do]', tekst: '[wpisz jedno zdanie: o czym jest ta kronika]', wazna: true }),
      plansza('bilans', 'Tło', { rozdzial: 'Tło', punkty: ['[wpisz datę] | [wpisz wydarzenie przed wojną]'] }),
      plansza('sily', 'Siły stron', { rozdzial: 'Siły stron', kolumny: [{ nazwa: '[wpisz pierwszą stronę]', wiersze: ['[wpisz armię] | [wpisz dowódcę]'] }, { nazwa: '[wpisz drugą stronę]', wiersze: ['[wpisz armię] | [wpisz dowódcę]'] }], zrodlo: '[wpisz źródło]', wazna: true }),
      { typ: 'napis', gdzie: w.srodek, tytul: '[wpisz: pierwszy dzień]', tekst: '[wpisz, co się stało; dymek przesuniesz na mapie]', rozdzial: 'Początek walk', wazna: true },
      { typ: 'napis', gdzie: w.srodek, tytul: '[wpisz: przełom kampanii]', tekst: '[wpisz, co się stało]', rozdzial: 'Przełom', wazna: true },
      { typ: 'napis', gdzie: w.srodek, tytul: '[wpisz: ostatnie walki]', tekst: '[wpisz, co się stało]', rozdzial: 'Koniec walk', wazna: true },
      plansza('bilans', 'Straty', { rozdzial: 'Bilans', punkty: ['[wpisz stronę] | [wpisz straty]'], zrodlo: '[wpisz źródło]', wazna: true }),
      plansza('epilog', 'Co było później', { punkty: ['[wpisz datę] | [wpisz wydarzenie]'] }),
      plansza('napisy', 'Źródła')
    ]
  },
  {
    id: 'bitwa', nazwa: 'Bitwa', opis: 'miejsce, dowódcy, siły, przebieg w kilku fazach, wynik',
    kroki: w => [
      { typ: 'kamera', srodek: w.srodek, zoom: Math.max(4, w.zoom - 2), lot: 0 },
      plansza('czolowka', '[wpisz nazwę bitwy]', { podtytul: '[wpisz datę]', wazna: true }),
      { typ: 'kamera', ...w, lot: 4 },
      { typ: 'napis', gdzie: w.srodek, tytul: 'Miejsce', tekst: '[wpisz, dlaczego to miejsce było ważne]', rozdzial: 'Przed bitwą' },
      plansza('biogram', '[wpisz pierwszego dowódcę]', { podtytul: '[wpisz funkcję]', tekst: '[wpisz dwa zdania]' }),
      plansza('biogram', '[wpisz drugiego dowódcę]', { podtytul: '[wpisz funkcję]', tekst: '[wpisz dwa zdania]' }),
      { typ: 'porownanie', zrodlo: 'reczne', tytul: 'Siły stron', strony: [{ nazwa: '[wpisz stronę]' }, { nazwa: '[wpisz stronę]' }], wiersze: [{ nazwa: 'Żołnierze', a: '[wpisz]', b: '[wpisz]' }], zrodloOpis: '[wpisz źródło]', czas: 12, wazna: true },
      ...['Natarcie', 'Kontratak', 'Rozstrzygnięcie'].map(f => ({ typ: 'napis', gdzie: w.srodek, tytul: f, tekst: '[wpisz, co się stało]', rozdzial: f, wazna: true })),
      plansza('bilans', 'Wynik bitwy', { punkty: ['[wpisz stronę] | [wpisz straty]'], tekst: '[wpisz znaczenie bitwy]', zrodlo: '[wpisz źródło]', wazna: true }),
      plansza('napisy', 'Źródła')
    ]
  },
  {
    id: 'traktat', nazwa: 'Traktat i zmiana granic', opis: 'co było przed, rozmowy, postanowienia, mapa przed i po, skutki',
    kroki: w => [
      { typ: 'kamera', ...w, lot: 0 },
      plansza('czolowka', '[wpisz nazwę traktatu]', { podtytul: '[wpisz miejsce i datę]', wazna: true }),
      { typ: 'napis', gdzie: w.srodek, tytul: 'Sytuacja przed traktatem', tekst: '[wpisz, o co toczył się spór]', rozdzial: 'Przed traktatem' },
      plansza('cytat', '', { tekst: '[wpisz dosłowny cytat]', autor: '[wpisz autora]', funkcja: '[wpisz funkcję]', data: '[wpisz datę]', zrodlo: '[wpisz źródło]' }),
      plansza('bilans', 'Postanowienia', { rozdzial: 'Postanowienia', punkty: ['[wpisz: kto] | [wpisz: co dostał albo stracił]'], zrodlo: '[wpisz źródło]', wazna: true }),
      { typ: 'napis', gdzie: w.srodek, tytul: 'Zmiana granic', tekst: '[wstaw zamiast tego dymka scenę „Przed i po” i wybierz w niej obszary]', rozdzial: 'Zmiana granic', wazna: true },
      plansza('epilog', 'Skutki', { rozdzial: 'Skutki', punkty: ['[wpisz datę] | [wpisz wydarzenie]'], wazna: true }),
      plansza('napisy', 'Źródła')
    ]
  }
];

// ---------- szkic z obiektów (zestaw mapy) ----------
/**
 * Kroki z obiektów mapy po dacie. lista: [{ o: obiekt, rok }]. Rok startowy (rokTeraz) – bez kroku „rok”, dopóki się nie zmieni.
 * → { kroki, bezDaty: [nazwy] } – obiekty bez czytelnej daty trafiają na koniec swojego roku.
 */
export function krokiZObiektow(lista, { rokTeraz = null, rozdzialy = true } = {}) {
  const wpisy = lista.map(({ o, rok }, n) => {
    const d = czytajDate(o.data, rok);
    return { o, rok, n, dzien: d?.od ?? null };
  }).sort((a, b) => a.rok - b.rok || (a.dzien ?? Infinity) - (b.dzien ?? Infinity) || a.n - b.n);
  const miesiace = new Set(wpisy.filter(w => w.dzien != null).map(w => miesiacDnia(w.dzien)));
  const kroki = [], bezDaty = [];
  let r = rokTeraz, m = null;
  for (const { o, rok, dzien } of wpisy) {
    if (rok !== r) { if (r != null) kroki.push({ typ: 'rok', rok }); r = rok; }
    const k = { typ: 'obiekt', id: o.id };
    if (o.typ === 'obszar') k.kamera = true;
    if (dzien == null) bezDaty.push(o.nazwa ?? o.id);
    else if (rozdzialy && miesiace.size > 1 && miesiacDnia(dzien) !== m) { m = miesiacDnia(dzien); k.rozdzial = m; }
    kroki.push(k);
  }
  return { kroki, bezDaty, rok: wpisy[0]?.rok ?? null };
}

// ---------- szkic z tekstu (kalendarium) ----------
const DATA_NA_POCZATKU = /^\s*[•*–—-]?\s*((?:\d{1,2}\s*[.–—-]\s*)?\d{1,2}(?:\s*[–—-]\s*\d{1,2})?\s*(?:\.\s*\d{1,2}(?:\.\s*\d{4})?|[IVX]+(?![a-zA-Ząćęłńóśźż])|[a-ząćęłńóśźż]{3,12})(?:\s*(?:\/|[–—-])\s*\d{1,2}\s*(?:[a-ząćęłńóśźż]{3,12}|[IVX]+))?(?:\s*\d{4})?(?:\s*r\.)?)\s*(?:[–—:|-]\s*|\.\s+|\s+)(.+)$/;
/**
 * Kalendarium → wpisy [{ data, dzien, tekst, rok, obiekt }]. Wiersz z datą zaczyna wpis, wiersz bez daty należy do poprzedniego.
 * obiekty – Map(rok → [obiekty mapy]); obiekt o tej samej nazwie (albo nazwie zawartej w tekście i zgodnej dacie) zostaje dopasowany.
 */
export function wpisyZTekstu(tekst, rokDomyslny, obiekty = new Map()) {
  const wpisy = [], pominiete = [];
  let rok = rokDomyslny;
  for (const wiersz of String(tekst ?? '').replace(/\r/g, '').split('\n')) {
    const t = wiersz.trim();
    if (!t) continue;
    const samRok = /^(?:rok\s*)?(\d{4})(?:\s*r\.?|\s*rok)?:?$/i.exec(t);
    if (samRok) { rok = +samRok[1]; continue; }
    const m = DATA_NA_POCZATKU.exec(t);
    const d = m ? dataWiersza(m[1], rok) : null;
    if (d) {
      const r = new Date(d.od * 864e5).getUTCFullYear();
      wpisy.push({ data: d.tekst, dzien: d.od, rok: r, tekst: m[2].trim() });
      rok = r;
    } else if (wpisy.length) wpisy.at(-1).tekst += ` ${t}`;
    else pominiete.push(t);
  }
  for (const w of wpisy) w.obiekt = dopasuj(w, obiekty.get(w.rok) ?? []);
  return { wpisy, pominiete };
}
/** Data z początku wiersza, także „1.09” bez roku; tekst zawsze z rokiem, np. „3 IX 1939”. */
function dataWiersza(t, rok) {
  const krotka = /^(\d{1,2})\.\s*(\d{1,2})\.?$/.exec(t.trim());
  const s = krotka ? (rok ? `${krotka[1]}.${krotka[2]}.${rok}` : '') : t.trim().replace(/(\d)\.\s*(?=[a-zA-Ząćęłńóśźż])/g, '$1 ').replace(/\.\s+(?=\d)/g, '.');
  const d = czytajDate(s, rok);
  if (!d) return null;
  const r = new Date(d.od * 864e5).getUTCFullYear();
  return { ...d, tekst: /^\d+\.\d+\.\d+$/.test(s) ? dzienTekst(d.od) : /\d{4}/.test(d.tekst) ? d.tekst : `${d.tekst} ${r}` };
}
function dopasuj(w, lista) {
  const t = ` ${uprosc(w.tekst)} `;
  let naj = null;
  for (const o of lista) {
    const n = uprosc(o.nazwa);
    if (n.length < 5) continue;
    const d = czytajDate(o.data, w.rok);
    const tenDzien = d && w.dzien >= d.od && w.dzien <= (d.do ?? d.od);
    if (t.trim() === n || (t.includes(` ${n} `) && tenDzien)) if (!naj || n.length > uprosc(naj.nazwa).length) naj = o;
  }
  return naj;
}
/** Pierwsze zdanie jako tytuł (krótkie), reszta jako tekst. */
export function podzielTekst(t) {
  const m = /^(.{8,90}?[^\s.]{3,}[.:!?])\s+(.+)$/s.exec(t);
  if (m) return { tytul: m[1].replace(/[.:]$/, ''), tekst: m[2] };
  if (t.length <= 80) return { tytul: t.replace(/\.$/, ''), tekst: '' };
  return { tytul: '', tekst: t };
}
/** Wpisy → kroki: dopasowane obiekty mapy, reszta jako dymki w środku mapy („bezMiejsca” – do wskazania) albo plansze. */
export function krokiZWpisow(wpisy, { jako = 'napis', srodek, rokTeraz = null, dopasowane = true }) {
  const kroki = [];
  let r = rokTeraz;
  for (const w of wpisy) {
    if (w.rok !== r) { if (r != null) kroki.push({ typ: 'rok', rok: w.rok }); r = w.rok; }
    if (dopasowane && w.obiekt) { kroki.push({ typ: 'obiekt', id: w.obiekt.id, ...(w.obiekt.typ === 'obszar' ? { kamera: true } : {}) }); continue; }
    const { tytul, tekst } = podzielTekst(w.tekst);
    const data = w.data;
    if (jako === 'plansza') kroki.push({ typ: 'plansza', tytul: tytul || data, ...(tytul ? { podtytul: data } : {}), tekst, kalendarz: data });
    else kroki.push({ typ: 'napis', gdzie: [...srodek], bezMiejsca: true, ...(tytul ? { tytul } : {}), tekst: tekst || tytul, data, kalendarz: data });
  }
  return kroki;
}

// ---------- kontrola przed publikacją ----------
export const LIMIT_DYMKA = 320;                      // znaków w dymku na mapie (dłuższy zasłania mapę)
const teksty = k => ['tytul', 'podtytul', 'tekst', 'zrodlo', 'zrodloOpis', 'autor', 'funkcja', 'data', 'nazwa'].map(p => k[p]).concat(k.punkty ?? [], (k.kolumny ?? []).flatMap(c => [c?.nazwa, ...(c?.wiersze ?? [])]), (k.strony ?? []).flatMap(s => [s?.nazwa, s?.tytul]), (k.wiersze ?? []).flatMap(w => [w?.nazwa, w?.a, w?.b])).filter(x => typeof x === 'string');
/**
 * Lista uwag [{ i: numer kroku albo null, waga: 'blad' | 'uwaga', co, opis }].
 * bledy – z przygotujScenariusz; brakPlikow – ścieżki plików, których nie ma; obiektKroku(k, i) → obiekt | null | undefined (jeszcze nie wiadomo)
 * krotkie – numery kroków za krótkich na przeczytanie
 */
export function kontrola(dane, { bledy = [], brakPlikow = [], obiektKroku = () => undefined, krotkie = [], pliki = () => [] } = {}) {
  const w = [];
  const dodaj = (i, waga, co, opis) => w.push({ i, waga, co, opis });
  for (const b of bledy) { const n = /^krok (\d+)/.exec(b); dodaj(n ? +n[1] - 1 : null, 'blad', 'Błąd w kronice', b.replace(/^krok \d+:\s*/, '')); }
  const brak = new Set(brakPlikow);
  if (typeof dane.muzyka === 'string' && brak.has(dane.muzyka)) dodaj(null, 'blad', 'Brakujący plik', dane.muzyka);
  dane.kroki.forEach((k, i) => {
    for (const p of pliki(k)) if (brak.has(p)) dodaj(i, 'blad', 'Brakujący plik', p);
    if (k.typ === 'obiekt' && k.id && obiektKroku(k, i) === null) dodaj(i, 'blad', 'Brak obiektu', `na mapie nie ma obiektu „${k.id}”`);
    const pola = teksty(k).filter(t => DO_UZUPELNIENIA.test(t));
    if (pola.length) dodaj(i, 'blad', 'Szablon do uzupełnienia', pola[0]);
    for (const z of ['zdjecie', 'film', 'nagranie'].includes(k.typ) ? [k, ...(k.galeria ?? [])] : []) if (z?.plik && !z.zrodlo) dodaj(i, 'blad', k.typ === 'zdjecie' ? 'Zdjęcie bez źródła' : k.typ === 'film' ? 'Film bez źródła' : 'Nagranie bez źródła', z.plik.split('/').pop());
    if (k.portret && !k.portretZrodlo) dodaj(i, 'blad', 'Portret bez źródła', k.portret.split('/').pop());
    if (k.typ === 'plansza' && ['cytat', 'gazeta', 'sily', 'wykres'].includes(k.styl) && !k.zrodlo) dodaj(i, 'uwaga', 'Plansza bez źródła', k.tytul || k.autor || k.gazeta || k.styl);
    if (k.typ === 'porownanie' && k.zrodlo === 'reczne' && !k.zrodloOpis) dodaj(i, 'uwaga', 'Porównanie bez źródła', k.tytul ?? '');
    if (k.plan && !k.zrodlo) dodaj(i, 'uwaga', 'Plan „co by było, gdyby” bez źródła', k.tytul ?? '');
    if (k.typ === 'komentarz' && !k.zrodlo) dodaj(i, 'blad', 'Komentarz bez źródła', k.autor ?? '');
    if (k.bezMiejsca) dodaj(i, 'uwaga', 'Dymek bez wskazanego miejsca', k.tytul || (k.tekst ?? '').slice(0, 60));
    const dymek = k.typ === 'obiekt' && k.dymek !== false ? String(k.tekst ?? '') : k.typ === 'napis' ? String(k.tekst ?? '') : '';
    if (dymek.length > LIMIT_DYMKA) dodaj(i, 'uwaga', 'Za długi dymek', `${dymek.length} znaków (najlepiej do ${LIMIT_DYMKA})`);
    if (krotkie.includes(i)) dodaj(i, 'uwaga', 'Za krótka scena', 'widz nie zdąży przeczytać tekstu');
  });
  if (maAngielski(dane)) { const n = dane.kroki.filter((k, i) => tekstyDoTlumaczenia(k, k.typ === 'obiekt' ? obiektKroku(k, i) : null).some(x => !zeSciezki(k.en, x.gdzie))).length; if (n) dodaj(null, 'uwaga', 'Niepełne tłumaczenie', `sceny bez angielskiego tekstu: ${n} – widz zobaczy tam polski`); }
  if (!String(dane.autor ?? '').trim()) dodaj(null, 'uwaga', 'Brak autora', 'pole „Autor” u góry edytora');
  if (!dane.kroki.some(k => k.styl === 'napisy')) dodaj(null, 'uwaga', 'Brak napisów końcowych', 'plansza „Napisy końcowe” zbiera wszystkie źródła');
  return w;
}

// ---------- statystyki ----------
/** zestaw – gotowy zestaw mapy ({ nazwa, obiekty: [{ id, rok, nazwa }] }) albo null; rokKroku(i); czasy – [sekundy scen] */
export function statystyki(dane, { zestaw = null, rokKroku, czasy = [], wazne = [] }) {
  const typy = new Map();
  const uzyte = new Set();
  dane.kroki.forEach((k, i) => {
    const t = k.typ === 'kamera' && k.trasa ? 'trasa' : k.typ;
    typy.set(t, (typy.get(t) ?? 0) + 1);
    const dodaj = id => { if (id) uzyte.add(`${rokKroku(i)}|${id}`); };
    if (k.typ === 'obiekt') dodaj(k.id);
    for (const s of k.strony ?? []) for (const o of s?.obiekty ?? []) dodaj(typeof o === 'string' ? o : o?.id);
  });
  const wlasne = new Set((dane.wlasne ?? []).map(o => o.id));
  const z = zestaw?.obiekty ?? [];
  const wZestawie = new Set(z.map(o => `${o.rok}|${o.id}`));
  const spoza = [...new Set(dane.kroki.flatMap((k, i) => (k.typ === 'obiekt' && k.id && !wlasne.has(k.id) && !wZestawie.has(`${rokKroku(i)}|${k.id}`) ? [k.id] : [])))];
  const zdjecia = dane.kroki.flatMap(k => (k.typ === 'zdjecie' ? [k, ...(k.galeria ?? [])] : [])).length;
  return {
    typy: [...typy].sort((a, b) => b[1] - a[1]), zdjecia, wlasne: wlasne.size, spoza,
    uzyte: z.filter(o => uzyte.has(`${o.rok}|${o.id}`)), brakuje: z.filter(o => !uzyte.has(`${o.rok}|${o.id}`)),
    czas: czasy.reduce((a, b) => a + b, 0), srednio: czasy.length ? czasy.reduce((a, b) => a + b, 0) / czasy.length : 0,
    najdluzsza: czasy.indexOf(Math.max(...czasy)), wazne: wazne.length, czasSkrotu: wazne.reduce((a, n) => a + (czasy[n] ?? 0), 0)
  };
}

// ---------- porównanie wersji ----------
const NAZWY_POL = { tytul: 'tytuł', tekst: 'tekst', podtytul: 'podtytuł', podpis: 'podpis', czas: 'czas', kamera: 'kamera', srodek: 'miejsce kamery', zoom: 'przybliżenie', gdzie: 'miejsce', data: 'data', kalendarz: 'data w kalendarzu', zrodlo: 'źródło', plik: 'plik', muzyka: 'muzyka', efekt: 'efekt dźwiękowy', odglosy: 'odgłosy', razem: 'łączenie scen', rozdzial: 'rozdział', wazna: 'wersja skrócona', galeria: 'galeria', punkty: 'punkty', kolumny: 'kolumny', wykres: 'wykres', strony: 'strony', wiersze: 'wiersze', portret: 'portret', po: 'opóźnienie', licznik: 'licznik', daty: 'daty na strzałce', front: 'front', lektor: 'lektor', notatka: 'notatka dla prowadzącego' };
const NAZWY_USTAWIEN = { tytul: 'tytuł', rok: 'rok startowy', tlo: 'tło mapy', muzyka: 'muzyka', zmianaCzasu: 'czas wszystkich scen', czasAuto: 'automatyczny czas scen', rytm: 'rytm muzyki', kalendarz: 'kalendarz', front: 'front', os: 'oś wydarzeń', zestaw: 'zestaw', autor: 'autor', nastepna: 'następna kronika', zrodla: 'źródła', wlasne: 'własne punkty i strzałki', opis: 'opis', ludnosc: 'licznik ludności', zaklady: 'zakłady na mapie', quiz: 'quiz', slownik: 'słowniczek', en: 'wersja angielska' };
const rowne = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Podobieństwo kroków: ten sam obiekt / tytuł / plik = ta sama scena, nawet po zmianie tekstu. */
const klucz = k => `${k.typ}|${k.id ?? ''}|${k.styl ?? ''}|${k.id && !k.odcinek ? '' : JSON.stringify(k.odcinek ?? '')}|${k.id ? '' : k.tytul ?? k.plik ?? k.autor ?? JSON.stringify(k.srodek ?? k.gdzie ?? k.rok ?? '')}`;
/** Różnice między dwiema wersjami kroniki → { ustawienia: [nazwy], sceny: [{ rodzaj: 'nowa'|'usunieta'|'zmieniona'|'przesunieta', k, stary, nr, pola }] } */
export function porownajWersje(stara, nowa) {
  const ustawienia = [...new Set([...Object.keys(stara ?? {}), ...Object.keys(nowa ?? {})])].filter(p => p !== 'kroki' && p !== 'mapa' && !rowne(stara?.[p], nowa?.[p])).map(p => NAZWY_USTAWIEN[p] ?? p);
  const a = stara?.kroki ?? [], b = nowa?.kroki ?? [];
  const wolne = new Map();
  a.forEach((k, i) => { const q = klucz(k); if (!wolne.has(q)) wolne.set(q, []); wolne.get(q).push(i); });
  const para = b.map(k => wolne.get(klucz(k))?.shift() ?? null);
  // sceny bez pary: ta sama kolejność i typ między sparowanymi sąsiadami = zmieniony tytuł
  const zajete = new Set(para.filter(x => x != null));
  b.forEach((k, j) => { if (para[j] != null) return; const po = j ? para[j - 1] : -1; if (po == null) return; const i = po + 1; if (i < a.length && !zajete.has(i) && a[i].typ === k.typ) { para[j] = i; zajete.add(i); } });
  const sceny = [];
  let ost = -1;
  // najdłuższy rosnący ciąg par = sceny na swoim miejscu, reszta przesunięta
  const naMiejscu = rosnacy(para);
  b.forEach((k, j) => {
    const i = para[j];
    if (i == null) { sceny.push({ rodzaj: 'nowa', k, nr: j }); return; }
    for (let x = ost + 1; x < i; x++) if (naMiejscu.has(j) && !zajete.has(x)) sceny.push({ rodzaj: 'usunieta', k: a[x], nr: x });
    if (naMiejscu.has(j)) ost = i;
    const pola = [...new Set([...Object.keys(a[i]), ...Object.keys(k)])].filter(p => !rowne(a[i][p], k[p])).map(p => NAZWY_POL[p] ?? p);
    if (pola.length) sceny.push({ rodzaj: 'zmieniona', k, stary: a[i], nr: j, pola });
    else if (!naMiejscu.has(j)) sceny.push({ rodzaj: 'przesunieta', k, nr: j });
  });
  for (let x = ost + 1; x < a.length; x++) if (!zajete.has(x)) sceny.push({ rodzaj: 'usunieta', k: a[x], nr: x });
  return { ustawienia, sceny };
}
function rosnacy(para) {
  const dl = [], skad = [];
  let naj = -1;
  para.forEach((v, j) => {
    if (v == null) return;
    dl[j] = 1; skad[j] = -1;
    for (let q = 0; q < j; q++) if (para[q] != null && para[q] < v && dl[q] + 1 > dl[j]) { dl[j] = dl[q] + 1; skad[j] = q; }
    if (naj < 0 || dl[j] > dl[naj]) naj = j;
  });
  const w = new Set();
  for (; naj >= 0; naj = skad[naj]) w.add(naj);
  return w;
}
const RODZAJE = { nowa: ['+', 'nowa scena'], usunieta: ['−', 'usunięta'], zmieniona: ['✎', 'zmieniona'], przesunieta: ['↕', 'przesunięta'] };
/** nazwaKroku(k) → tytuł kroku do pokazania. */
export function htmlWersji({ ustawienia, sceny }, nazwaKroku) {
  if (!ustawienia.length && !sceny.length) return '<p>Te wersje są takie same.</p>';
  const skrot = t => (t == null ? '(puste)' : String(typeof t === 'object' ? JSON.stringify(t) : t).slice(0, 220));
  return `${ustawienia.length ? `<p>Zmienione ustawienia: <b>${ustawienia.map(esc).join(', ')}</b>.</p>` : ''}
    <ul class="kn-wersje">${sceny.map(s => `<li class="kn-${s.rodzaj}"><b class="kn-znak">${RODZAJE[s.rodzaj][0]}</b> <span>krok ${s.nr + 1}: <b>${esc(nazwaKroku(s.k, s.nr))}</b> <small>${RODZAJE[s.rodzaj][1]}${s.pola ? `: ${s.pola.map(esc).join(', ')}` : ''}</small>
      ${s.rodzaj === 'zmieniona' ? ['tytul', 'tekst'].filter(p => s.stary[p] !== s.k[p]).map(p => `<small class="kn-bylo">− ${esc(skrot(s.stary[p]))}</small><small class="kn-jest">+ ${esc(skrot(s.k[p]))}</small>`).join('') : ''}</span></li>`).join('')}</ul>`;
}

// ---------- sceny z innej kroniki ----------
/** Sceny kroniki: [{ nr, kroki: [i…], rok }] – krok „razem” należy do sceny poprzedniego. */
export function scenyKroniki(d) {
  const w = [];
  let rok = Number.isInteger(+d.rok) ? +d.rok : null;
  (d.kroki ?? []).forEach((k, i) => {
    if (k.typ === 'rok' && Number.isInteger(+k.rok)) rok = +k.rok;
    if (k.razem && w.length) w.at(-1).kroki.push(i); else w.push({ nr: w.length + 1, kroki: [i], rok });
  });
  return w;
}
/** Wybrane sceny innej kroniki → { kroki, wlasne } gotowe do wstawienia (kroki „rok”, gdy scena dzieje się w innym roku). */
export function kopiaScen(zrodlo, sceny, rokTeraz, wlasneCelu = []) {
  const kroki = [], wlasne = [], sa = new Set(wlasneCelu.map(o => o.id));
  let r = rokTeraz;
  for (const s of sceny) {
    const nowe = s.kroki.map(i => structuredClone(zrodlo.kroki[i]));
    if (s.rok != null && s.rok !== r && nowe.some(k => k.typ === 'obiekt' || k.strony) && nowe[0].typ !== 'rok') kroki.push({ typ: 'rok', rok: s.rok });
    if (s.rok != null) r = s.rok;
    delete nowe[0].razem;
    for (const k of nowe) { const o = k.typ === 'obiekt' && (zrodlo.wlasne ?? []).find(x => x.id === k.id); if (o && !sa.has(o.id)) { sa.add(o.id); wlasne.push(structuredClone(o)); } }
    kroki.push(...nowe);
  }
  return { kroki, wlasne };
}
