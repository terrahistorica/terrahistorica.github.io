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
import { utworzDzwieki, czyEfekt, czyOdglos } from './kronika-dzwieki.js';
import { utworzLektora, polskieGlosy, nazwaGlosu } from './kronika-lektor.js';
import { htmlPlanszy, tekstyPlanszy, tekstyLektoraPlanszy, zrodlaKroniki, czyStylPlanszy, CZAS_NAPISOW } from './kronika-plansze.js';
import { ustawienie, htmlUstawien, klikUstawien, naZmianeUstawien } from './kronika-ustawienia.js';
import { utworzEfekty, bledyEfektow } from './kronika-efekty.js';
import { utworzFront, dniFrontu, NAZWA_FRONTU } from './kronika-front.js';
import { ruszaFront } from './kronika-plan-frontu.js';
import { utworzZajecie } from './kronika-zajecie.js';
import { utworzRenderer, utworzLoty } from './kronika-kamera.js';
import { podKursorem, utworzKolejke } from './kronika-klik.js';
import { utworzSceny, bledyScen, tekstySceny } from './kronika-sceny.js';
import { utworzLiczby, daneLiczb } from './kronika-liczby.js';
import { utworzWykres, bledyWykresu } from './kronika-wykres.js';
import { utworzNauke, utworzSlownik, bledyNauki, pytaniaQuizu, CZEKA_NA_WIDZA, CZAS_NAUKI } from './kronika-nauka.js';
import { drukujKarte } from './kronika-karty.js';
import { T, jezykTeraz, ustawJezyk, zapamietanyJezyk, maAngielski, wJezyku, tlumaczEkran } from './kronika-jezyk.js';
import { zdjeciaKroku, tekstyZdjecia, najazd, prostokat, ustawDokument, htmlZdjecia, podpisZdjecia, kropkiGalerii, htmlPortretu, maZdjecia } from './kronika-zdjecia.js';
import { utworzCzas, datyScen, czytajDate, dataKrotka, tekstLicznika, htmlLicznika, ustawLicznik, zakresLicznika, dzienTekst } from './kronika-czas.js';

const PO_BEZRUCHU = 5000;                 // ms bez ruchu myszki do automatycznego wznowienia
const DOMYSLNE = { obiekt: 6, napis: 5, plansza: 5, czekaj: 2, lot: 2.5, rysowanie: 2.6, porownanie: 12, zdjecie: 7, film: 10, nagranie: 15, linia: 6, przedpo: 14, tymczasem: 11, komentarz: 8, ...CZAS_NAUKI };   // sekundy
const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
/** Czas sceny po zmianie „wszystkie sceny krócej / dłużej” (pole kroniki "zmianaCzasu", w sekundach); najmniej 1 s. */
export const czasZeZmiana = (sekundy, zmiana) => Math.max(1, sekundy + (Number(zmiana) || 0));
export const ZMIANA_CZASU = { min: -5, max: 10 };
/** Tempo czytania napisów (znaki na sekundę) – automatyczny czas sceny i ostrzeżenia w edytorze. */
export const TEMPO_CZYTANIA = 17;
const MIN_AUTO = { obiekt: 4, napis: 4, plansza: 4, zdjecie: 7, linia: 5, przedpo: 14, tymczasem: 9, komentarz: 7 };
const MIN_ZDJECIA = { kolejne: 5, najazd: 9 };   // s – następne zdjęcia galerii; zbliżenie i skan z zaznaczonym zdaniem
/** Ile sekund potrzeba na przeczytanie tekstów (tytuł, tekst, podpis…), w górę do pół sekundy; brak tekstu = 0. */
export function czasCzytania(...teksty) {
  const znaki = teksty.map(t => String(t ?? '').trim()).filter(Boolean).join(' ').length;
  return znaki ? Math.ceil((znaki / TEMPO_CZYTANIA) * 2) / 2 : 0;
}
/** Czasy zdjęć galerii po kolei (sekundy, bez „zmianaCzasu”): wpisany "czas" dotyczy jednego zdjęcia. */
export function czasyZdjec(k, auto) {
  return zdjeciaKroku(k).map((z, n) => {
    if (Number(k.czas) > 0) return Number(k.czas);
    const zNajazdem = !!(najazd(z) || prostokat(z));
    const najmniej = zNajazdem ? MIN_ZDJECIA.najazd : n ? MIN_ZDJECIA.kolejne : MIN_AUTO.zdjecie;
    return auto ? Math.max(najmniej, czasCzytania(...tekstyZdjecia(z)) + (zNajazdem ? 2 : 0)) : Math.max(DOMYSLNE.zdjecie, zNajazdem ? najmniej : 0);
  });
}
/** Czas kroku w sekundach (bez „zmianaCzasu”): wpisany "czas" → z długości tekstu (kronika z "czasAuto") → domyślny. */
export function czasKroku(k, typ, auto, ...teksty) {
  if (typ === 'zdjecie' && zdjeciaKroku(k).length) return czasyZdjec(k, auto).reduce((a, b) => a + b, 0);
  if (Number(k.czas) > 0) return Number(k.czas);
  if (typ === 'plansza' && k.styl === 'napisy') return CZAS_NAPISOW;
  const czytanie = auto ? czasCzytania(...teksty) : 0;
  return czytanie ? Math.max(MIN_AUTO[typ] ?? 0, czytanie) : DOMYSLNE[typ];
}
/** Tytuł i tekst, które widać w kroku (o – obiekt mapy; przy podzielonej strzałce n = numer części). */
export function tekstyKroku(k, o = null, n = null) {
  if (k.typ === 'plansza') return [...tekstyPlanszy(k), tekstLicznika(k)];
  if (k.typ === 'zdjecie') return zdjeciaKroku(k).flatMap(tekstyZdjecia);
  if (k.typ === 'film') return [k.tytul, k.podpis];
  if (k.typ === 'nagranie') return [];                       // głos z nagrania i napisy – czas = długość nagrania
  if (tekstySceny(k)) return tekstySceny(k);
  if (k.dymek === false) return [];
  if (k.typ === 'linia') return [k.tytul, k.tekst];
  if (k.typ === 'komentarz') return [k.tekst, k.autor];
  if (k.typ === 'napis') return [k.tytul, k.tekst, tekstLicznika(k)];
  if (k.typ !== 'obiekt') return [];
  const c = n == null ? null : k.czesci?.[n] ?? {};
  return [c?.tytul ?? k.tytul ?? o?.nazwa, c ? c.tekst ?? (n ? '' : k.tekst ?? krotkiOpis(o?.opis)) : k.tekst ?? krotkiOpis(o?.opis), n ? '' : tekstLicznika(k)];
}
/** Nazwa rozdziału, który zaczyna krok: "rozdzial": "nazwa" albo true (= tytuł kroku); null = krok nie zaczyna rozdziału. */
export const nazwaRozdzialu = k => (typeof k?.rozdzial === 'string' && k.rozdzial.trim()) || (k?.rozdzial ? k.tytul || 'Rozdział' : null);
/** Rozdziały kroniki: [{ scena, nazwa }] (scena – numer od 0). */
export const rozdzialySceny = sceny => sceny.flatMap((sc, i) => {
  const k = sc.find(x => nazwaRozdzialu(x));
  return k ? [{ scena: i, nazwa: nazwaRozdzialu(k) }] : [];
});
/** Najważniejsze sceny (krok z "wazna": true) – numery od 0; z nich składa się wersja skrócona. */
export const wazneSceny = sceny => sceny.flatMap((sc, i) => (sc.some(k => k.wazna) ? [i] : []));
/** Od ilu najważniejszych scen widz może wybrać wersję skróconą. */
export const MIN_SKROTU = 3;
const TYPY = ['kamera', 'obiekt', 'napis', 'plansza', 'porownanie', 'zdjecie', 'film', 'nagranie', 'linia', 'przedpo', 'tymczasem', 'pytanie', 'quiz', 'gra', 'kolejnosc', 'komentarz', 'czekaj', 'wyczysc', 'rok'];
const NAZWY_TYPOW = { znacznik: 'Wydarzenie', ruch: 'Ruch wojsk', deportacja: 'Deportacja', obszar: 'Obszar', napis: 'Miejsce', linia: 'Linia na mapie', zdjecie: 'Zdjęcie', film: 'Film', nagranie: 'Nagranie archiwalne', zaklad: 'Zakład przemysłowy lub złoże' };
/** Rozszerzenia plików zdjęć i filmów (lista w edytorze, kopiowanie przy publikacji). */
export const PLIKI_ZDJEC = /\.(jpe?g|png|webp|gif|avif)$/i;
export const PLIKI_FILMOW = /\.(mp4|webm|ogv|m4v)$/i;
export const PLIKI_DZWIEKU = /\.(mp3|ogg|m4a|wav|aac)$/i;
/** Napisy nagrania: [{ od: sekunda, tekst }] posortowane; błędne wpisy pomija. */
export const napisyNagrania = k => (Array.isArray(k.napisy) ? k.napisy : []).filter(n => n && Number(n.od) >= 0 && n.tekst).map(n => ({ od: Number(n.od), tekst: String(n.tekst) })).sort((a, b) => a.od - b.od);
/** Najwięcej państw na jednej planszy porównania. */
export const MAKS_STRON = 7;
const KOLOR_PLANU = '#c98bff';            // „co by było, gdyby” – kolor, którego nie ma żadna prawdziwa strzałka
const PRZERWANE = Symbol('przerwane');
const PREDKOSCI = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3];
const predkoscTekst = p => `${String(p).replace('.', ',')}×`;
const KLUCZ_PREDKOSCI = 'studio:kronika-predkosc';
const KLUCZ_SEPII = 'studio:kronika-sepia';       // '1' = zdjęcia w sepii
const KLUCZ_POSTEPU = 'studio:kronika-postep';    // { nazwa kroniki: { scena, sceny, kiedy } } – wznowienie oglądania
const OD_SCENY = 3;                               // od której sceny (licząc od 0) warto proponować wznowienie
/** localStorage bez błędów (tryb prywatny, zablokowane dane strony). */
function pamiec(klucz, wartosc) {
  try { if (wartosc === undefined) return localStorage.getItem(klucz); localStorage.setItem(klucz, wartosc); } catch { /* bez zapamiętywania */ }
  return null;
}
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
    if (k.typ === 'zdjecie' && Array.isArray(k.galeria) && k.galeria.some(z => !z?.plik)) bledy.push(`${nr}: zdjęcie w galerii potrzebuje pliku`);
    if ((k.typ === 'zdjecie' || k.typ === 'film') && k.pokaz === 'mapa' && !punkt(k.gdzie)) bledy.push(`${nr}: ${k.typ === 'film' ? 'film' : 'zdjęcie'} przy miejscu na mapie potrzebuje "gdzie": [szer, dł]`);
    if (k.typ === 'nagranie' && !k.plik) bledy.push(`${nr}: nagranie potrzebuje "plik" (np. studio/kroniki/nagrania/przemowienie.mp3)`);
    if (k.typ === 'plansza' && k.styl && !czyStylPlanszy(k.styl)) bledy.push(`${nr}: nieznany styl planszy „${k.styl}”`);
    if (k.efekt != null && !czyEfekt(k.efekt)) bledy.push(`${nr}: nieznany efekt dźwiękowy „${k.efekt}”`);
    if (k.odglosy != null && k.odglosy !== false && !czyOdglos(k.odglosy)) bledy.push(`${nr}: nieznane odgłosy tła „${k.odglosy}”`);
    if (k.muzyka != null && k.muzyka !== false && typeof k.muzyka !== 'string') bledy.push(`${nr}: "muzyka" to nazwa muzyki, plik, "glowna" albo false (cisza)`);
    if (k.kalendarz != null && k.kalendarz !== false && !czytajDate(k.kalendarz, +s.rok || null)) bledy.push(`${nr}: nieczytelna data w kalendarzu „${k.kalendarz}” (np. 9 września 1939)`);
    if (k.licznik != null && !zakresLicznika(k)) bledy.push(`${nr}: licznik potrzebuje liczby w polu "do" (np. 663000 albo „100000–170000”)`);
    for (const b of [...bledyEfektow(k), ...bledyScen(k), ...bledyWykresu(k, s.front), ...bledyNauki(k)]) bledy.push(`${nr}: ${b}`);
    if (k.daty != null && !(Array.isArray(k.daty) && k.daty.every(d => d && punkt(d.gdzie) && (czytajDate(d.data, +s.rok || null) || (k.droga && !d.data && d.miejsce))))) bledy.push(`${nr}: każda data na strzałce potrzebuje "data" (np. 9 września 1939) i "gdzie": [szer, dł]`);
    if (k.po != null && !(Number(k.po) >= 0)) bledy.push(`${nr}: "po" to liczba sekund (opóźnienie startu w scenie)`);
    if (k.odcinek != null && !(Array.isArray(k.odcinek) && k.odcinek.length === 2 && k.odcinek.every(x => Number.isInteger(+x) && +x >= 0) && +k.odcinek[0] < +k.odcinek[1]))
      bledy.push(`${nr}: "odcinek" to dwa numery punktów trasy [od, do], np. [0, 2]`);
    if (k.typ === 'rok' && k.tlo != null && !Number.isInteger(+k.tlo)) bledy.push(`${nr}: "tlo" to rok mapy w tle`);
    if (k.podziel != null && !(Array.isArray(k.podziel) && k.podziel.every(x => Number.isInteger(+x) && +x >= 1))) bledy.push(`${nr}: "podziel" to lista numerów punktów trasy, np. [1]`);
    if (k.typ === 'porownanie') {
      if (k.zrodlo === 'reczne') { if (!Array.isArray(k.wiersze) || !k.wiersze.length) bledy.push(`${nr}: porównanie ręczne potrzebuje "wiersze"`); }
      else if (!Array.isArray(k.panstwa) || k.panstwa.length < 2 || k.panstwa.length > MAKS_STRON || !Array.isArray(k.wskazniki) || !k.wskazniki.length) bledy.push(`${nr}: porównanie z danych potrzebuje "panstwa" (od 2 do ${MAKS_STRON}) i "wskazniki"`);
    }
    const krok = { ...k, nr: i };
    if (k.razem && sceny.length) sceny.at(-1).push(krok);
    else sceny.push([krok]);
  });
  const wlasne = (Array.isArray(s.wlasne) ? s.wlasne : []).filter((o, i) => {
    const dobry = o?.id && (o.typ === 'znacznik' ? punkt([o.lat, o.lng]) : ['ruch', 'deportacja'].includes(o.typ) && Array.isArray(o.pkt) && o.pkt.length >= 2 && o.pkt.every(punkt));
    if (!dobry) bledy.push(`własny obiekt ${i + 1} („${o?.nazwa ?? o?.id ?? ''}”): potrzebuje "id", "typ" (znacznik albo ruch) i miejsca ("lat", "lng" albo "pkt")`);
    return dobry;
  }).map(o => ({ ...o, wlasny: true }));
  if (s.zmianaCzasu != null && !Number.isFinite(+s.zmianaCzasu)) bledy.push('"zmianaCzasu" (sekundy dodane do każdej sceny) musi być liczbą, np. 1 albo -1');
  if (s.dzienWojny && !czytajDate(s.dzienWojny)) bledy.push('"dzienWojny" to data pierwszego dnia wojny, np. 1 września 1939');
  if (s.front && !NAZWA_FRONTU.test(String(s.front))) bledy.push('"front" to nazwa danych frontu, np. 1939 (plik front-1939.json)');
  if (s.tlo != null && !Number.isInteger(+s.tlo)) bledy.push('"tlo" (rok mapy w tle) musi być rokiem, np. 1940');
  return { rozdzialy: rozdzialySceny(sceny), wazne: wazneSceny(sceny), czasAuto: s.czasAuto === true, tytul: s.tytul || 'Kronika', opis: s.opis ?? '', mapa: s.mapa ?? 'mapa-historyczna', rok: Number.isInteger(+s.rok) ? +s.rok : null,
    tlo: s.tlo != null && Number.isInteger(+s.tlo) ? +s.tlo : null,
    zmianaCzasu: Number.isFinite(+s.zmianaCzasu) ? Math.min(ZMIANA_CZASU.max, Math.max(ZMIANA_CZASU.min, +s.zmianaCzasu)) : 0, muzyka: s.muzyka === undefined ? 'wbudowana' : s.muzyka,
    rytm: s.rytm === true, dzwiekSymboli: s.dzwiekSymboli === true,
    front: s.front ? String(s.front) : null, ludnosc: s.ludnosc === true, zaklady: s.zaklady === true, kalendarz: s.kalendarz === true, os: s.os === true, dzienWojny: s.dzienWojny ?? null, dzienWojnyOpis: s.dzienWojnyOpis ?? null, wlasne, sceny, bledy,
    slownik: Array.isArray(s.slownik) ? s.slownik : [], autor: s.autor ?? '', nastepna: s.nastepna || null, zrodla: Array.isArray(s.zrodla) ? s.zrodla : [], muzykaZrodlo: s.muzykaZrodlo ?? '' };
}

/**
 * mapa – mapa Leaflet; L – biblioteka Leaflet
 * obiekt(id, rok) → obiekt z pliku mapy albo null
 *   (własne punkty i strzałki kroniki są w samej kronice: "wlasne": [{ id, typ, nazwa, data, lat, lng | pkt, … }])
 * ksztaltObszaru(obiekt, rok) → wielokąty Leaflet [[[szer, dł]…]…] albo null
 * rok() → bieżący rok mapy; ustawRok(r) → Promise (koniec, gdy mapa narysowała ten rok)
 * naZmiane(stan) – po każdej zmianie stanu (np. przycisk na pasku mapy)
 * symbole() → katalog symboli mapy (wspolne/symbole.js); potencjal() → Promise z danymi „Potencjał” (plansze porównań);
 * flaga(kod) → adres obrazka flagi; muzykaPlik(sciezka) → Promise z adresem pliku muzyki z folderu projektu
 * mediaPlik(sciezka) → Promise z adresem zdjęcia albo filmu (domyślnie to samo co muzykaPlik)
 * kolejnaKronika(nazwa) → Promise z { tytul, uruchom() } albo null (przycisk „Następna kronika” na końcu i w epilogu)
 * linkSceny(n) → adres, który otwiera kronikę od sceny n (od 1); null = bez przycisku „link do sceny” na pasku
 */
export function utworzKronike({ mapa, L, obiekt: obiektMapy, ksztaltObszaru, rok, ustawRok, naZmiane = () => {},
  symbole = () => null, potencjal = async () => null, flaga = () => null, muzykaPlik = async () => null, mediaPlik = null, linkSceny = null, kolejnaKronika = null }) {
  /** Obiekt kroku: własny kroniki (pole "wlasne", nie ma go na mapie) albo z pliku mapy. */
  let wlasne = new Map();
  const obiekt = (id, r) => wlasne.get(id) ?? obiektMapy(id, r);
  const muzyka = utworzMuzyke();
  const dzwieki = utworzDzwieki(muzyka);
  const lektor = utworzLektora({ naZmiane: () => odswiezDzwiek(), naGlos: m => muzyka.lektor(m) });
  const gotoweMedia = new Map();           // ścieżka → adres (już wczytany), np. portrety do dymków
  const adresyMedia = new Map();           // ścieżka → Promise z adresem (zdjęcia wczytują się zawczasu)
  function adresMedia(sciezka) {
    const s = String(sciezka ?? '');
    if (!adresyMedia.has(s)) {
      const p = Promise.resolve((mediaPlik ?? muzykaPlik)(s));
      p.then(a => { if (a) gotoweMedia.set(s, a); }, () => adresyMedia.delete(s));
      adresyMedia.set(s, p);
    }
    return adresyMedia.get(s);
  }
  let zrodloMuzyki = null;                 // muzyka główna: 'wbudowana' | … | adres pliku | null
  let zDzwiekiem = false;                  // kronika ma cokolwiek do słuchania (muzyka, efekty, odgłosy, nagrania)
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
  const rend = utworzRenderer({ mapa, L, pane: 'kronika', padding: 0.5 });      // linie trzymają się mapy także w czasie lotu kamery
  const grupa = L.layerGroup().addTo(mapa);
  const kontener = mapa.getContainer();
  const opisy = new Map();                 // klucz w data-kronika → obiekt mapy (karta opisu)
  let nrOpisu = 0;
  let rysowanyKrok = null;                 // podgląd: { nr, klucz, tytul(o) } kroku, który się właśnie rysuje
  const krokiObiektow = new Map();         // klucz w data-kronika → rysowanyKrok
  function oznacz(warstwa, o) {
    const el = warstwa.getElement?.();
    if (!el || !o) return;
    const k = String(++nrOpisu);
    opisy.set(k, o);
    el.dataset.kronika = k;
    if (rysowanyKrok) {                     // podgląd w edytorze: klik w obiekt wybiera jego krok
      krokiObiektow.set(k, rysowanyKrok);
      if (el instanceof SVGElement) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = rysowanyKrok.tytul(o); el.append(t); } else el.title = rysowanyKrok.tytul(o);
    }
  }

  // ---------- zegar (stoi w czasie pauzy) ----------
  let czas = 0, ostatnia = null, raf = null;
  let biegnie = false;                     // czy zegar idzie (stan 'gra')
  // prędkość odtwarzania (przycisk na pasku, zapamiętana w przeglądarce): zegar kroniki idzie szybciej albo wolniej
  let predkosc = PREDKOSCI.includes(+pamiec(KLUCZ_PREDKOSCI)) ? +pamiec(KLUCZ_PREDKOSCI) : 1;
  let pokolenie = 0;                       // zmiana = przerwanie bieżących kroków (skok, koniec)
  const czasMapy = utworzCzas({ czas: () => czas, naScene: n => skocz(n) });      // kalendarz i oś wydarzeń (etap 13)
  const czekajace = new Set();             // { cel, ok, pok }
  const klatki = new Set();                // funkcje wywoływane w każdej klatce
  function petla(t) {
    if (ostatnia != null && biegnie) czas += Math.min(100, t - ostatnia) * predkosc;
    ostatnia = t;
    for (const f of [...klatki]) f();
    czasMapy.klatka();
    front.klatka();
    liczby.klatka(front.dzien(), front.klucz(), front.zajete);
    for (const w of [...czekajace]) {
      if (w.pok !== pokolenie) { czekajace.delete(w); w.ok(false); } else if (czas >= w.cel) { czekajace.delete(w); w.ok(true); }
    }
    raf = requestAnimationFrame(petla);
  }
  const czekaj = ms => new Promise(ok => czekajace.add({ cel: czas + ms, ok, pok: pokolenie }));
  async function poczekaj(ms) { if (!(await czekaj(ms))) throw PRZERWANE; }
  /** Czeka na kliknięcie widza (pytanie, gra, tryb lekcji): podlacz(ok) dostaje funkcję kończącą; skok do innej sceny przerywa czekanie. */
  function naWidza(podlacz) {
    const pok = pokolenie;
    return new Promise((ok, zle) => {
      const f = () => { if (pok !== pokolenie) { klatki.delete(f); zle(PRZERWANE); } };
      klatki.add(f);
      podlacz(v => { klatki.delete(f); if (pok === pokolenie) ok(v); else zle(PRZERWANE); });
    });
  }
  // ---------- tryb lekcji (etap 20): następna scena dopiero po kliknięciu ----------
  let nagrywa = false;                     // nagranie filmu (studio): bez paska, pytań i reakcji na myszkę
  const lekcja = () => ustawienie('lekcja') && !nagrywa;
  const naDalej = new Set();               // sceny czekające na kliknięcie prowadzącego
  let klikniete = false;                   // czy w tej scenie prowadzący już kliknął „dalej”
  const czekajNaDalej = () => naWidza(ok => { klikniete = true; naDalej.add(ok); odswiezPasek(); }).finally(() => odswiezPasek());
  function dalejWLekcji() {
    if (!naDalej.size) return false;
    const l = [...naDalej];
    naDalej.clear();
    l.forEach(f => f());
    return true;
  }
  /** Koniec sceny: czeka ms (przy „rytm” – do uderzenia muzyki), a potem aż lektor skończy mówić. */
  async function poczekajSceny(ms) {
    if (lekcja()) { await czekajNaDalej(); return; }
    if (scen?.rytm) {                      // uderzenie liczone drugi raz tuż przed końcem (zegar kroniki mógł się spóźnić)
      const cel = muzyka.doRytmu(ms / predkosc), koniec = Math.min(400, cel);
      await poczekaj((cel - koniec) * predkosc);
      await poczekaj((koniec ? muzyka.doRytmu(koniec) : 0) * predkosc);
    } else await poczekaj(ms);
    if (!lektor.mowi()) return;
    while (lektor.mowi()) await poczekaj(80);
    await poczekaj(350);                   // oddech po ostatnim słowie
  }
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

  // ---------- efekty na mapie (etap 16: okrążenia, reflektor, ostrzał, naloty, żetony, rzeki, wzory, śnieg) ----------
  const efekty = utworzEfekty({ mapa, L, dodaj, usun: l => grupa.removeLayer(l), rend, animuj, czas: () => czas, klatki, wlaczone: () => ustawienie('efekty'), symbole, znaki: () => znaki.map(z => z.ll) });
  // ---------- front i sceny z dwoma obrazami (etap 17) ----------
  const liczby = utworzLiczby({ mapa, L, oznacz, dzienTekst });       // ludność i zakłady (etap 18)
  const front = utworzFront({ mapa, L, czas: () => czas, ksztaltObszaru: (o, r) => wielokatyObszaru(o, r), dodatek: d => liczby.legenda(d) });
  const zajecie = utworzZajecie({ mapa, L });   // obszar koloruje się za strzałką (kroniki bez frontu)
  let krokiFrontu = [];                    // obiekty kolejnych scen (plan frontu)
  let dniSceny = [];                       // stan frontu w kolejnych scenach (dniFrontu)
  let planowe = [];                        // strzałki i linie planów („co by było, gdyby”) – znikają po swojej scenie
  const podwojne = utworzSceny({ mapa, L, plansze: () => plansze, obiekt: (id, r) => obiekt(id, r), wielokaty: (o, r) => wielokatyObszaru(o, r), animuj, poczekaj, czas: () => czas, symbole,
    front: () => scen?.front, frontDnia: () => front.dzien() });
  /** Śnieg pada od sceny z "snieg": true do sceny z "snieg": false. */
  const padaWScenie = n => scen.sceny.slice(0, n + 1).flat().reduce((w, k) => k.snieg ?? w, false);
  naZmianeUstawien(id => { if (id === 'liczby') front.odswiez(); if (id === 'lekcja') { if (!ustawienie('lekcja')) dalejWLekcji(); pokazNotatke(); odswiezPasek(); } });
  naZmianeUstawien(id => { if (id === 'efekty' && scen && stan !== 'stop' && stan !== 'koniec') efekty.ustawSnieg(padaWScenie(indeks)); });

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
  let interakcja = null;                   // otwarte pytanie albo gra (element) – ruch myszki nie zatrzymuje wtedy kroniki
  const slownik = utworzSlownik();
  let nazwaWynikow = null;                 // nazwa kroniki przy zapisie wyników (null = podgląd w edytorze)
  let pasek = null, plansze = null, karta = null, czasUkrycia = null;

  let snapMapy = null;                     // zoomSnap mapy sprzed kroniki (w kronice kamera płynie także ułamkowym zoomem)
  let kolejna = null;                      // { tytul, uruchom } – następna kronika serii (pole "nastepna")
  /** Po zakończeniu: okienko z przyciskiem do następnej kroniki. */
  function pokazKolejna() {
    plansze?.querySelector('.kronika-kolejna')?.remove();
    if (stan !== 'koniec' || !kolejna) return;
    const el = document.createElement('div');
    el.className = 'kronika-plansza kronika-kolejna widoczna';
    el.innerHTML = `<p>Następna kronika</p><h2>${esc(kolejna.tytul)}</h2><button type="button" class="kl-nastepna" data-nastepna>▶ Oglądaj</button>`;
    plansze.append(el);
  }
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
    lektor.wstrzymaj(s !== 'gra');
    if (s === 'gra' || s === 'powrot') muzyka.wznow();
    else if (s === 'pauza') muzyka.pauza();
    else if (s === 'pauza-auto') muzyka.przycisz();
    else if (s === 'koniec' || s === 'stop') muzyka.stop();
    document.body.classList.toggle('kronika-trwa', s !== 'stop');
    kontener.classList.toggle('kronika-wstrzymana', s === 'pauza' || s === 'pauza-auto');
    pokazKolejna();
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
  const loty = utworzLoty({ mapa, L, renderery: () => [...zapasy.keys()] });
  function zatrzymajKamere() { koniecKlatek(); loty.zahamuj(); }
  /** Wąski ekran (telefon): dymki na dole, mniej przycisków na pasku, przesuwanie palcem między scenami. */
  const waski = () => mapa.getSize().x < 700;
  const margines = () => (waski() ? { paddingTopLeft: [28, 90], paddingBottomRight: [28, Math.round(mapa.getSize().y * 0.34)] } : { paddingTopLeft: [70, 70], paddingBottomRight: [70, 90] });
  const kameraNa = (srodek, zoom) => lot => (koniecKlatek(), lot == null || lot <= 0
    ? (loty.zahamuj(), mapa.setView(srodek, zoom, { animate: false })) : loty.lec(srodek, zoom, lot));
  const kameraGranice = (b, maxZoom = 6) => lot => (koniecKlatek(), lot == null || lot <= 0
    ? (loty.zahamuj(), mapa.fitBounds(b, { ...margines(), maxZoom, animate: false })) : lecDoGranic(b, maxZoom, lot));
  function lecDoGranic(b, maxZoom, lot) { const c = mapa._getBoundsCenterZoom(b, { ...margines(), maxZoom }); loty.lec(c.center, c.zoom, lot); }
  function lotKamery(ustaw) { kamera = ustaw; ustaw(null); }
  async function lec(ustaw, lot) {
    kamera = ustaw;
    ustaw(lot / predkosc);                 // lot Leafleta idzie zwykłym zegarem, więc skraca się razem z prędkością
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
    if (natychmiast) { efekty.przerwij(); podwojne.przerwij(); }
    planowe = [];
    znaki = [];
    const stare = grupa.getLayers().filter(l => !(zostawObszary && l._kronikaObszar));
    for (const [kl, o] of opisy) if (!o.staly && !(zostawObszary && o.typ === 'obszar')) opisy.delete(kl);
    if (natychmiast || !stare.length) { stare.forEach(l => grupa.removeLayer(l)); return; }
    for (const l of stare) l.getElement?.()?.classList.add('kronika-znika');
    setTimeout(() => stare.forEach(l => grupa.removeLayer(l)), 600);
  }

  /** Licznik kroku rośnie w pierwszej połowie sceny (el – dymek albo plansza). */
  function liczLicznik(el, k, ms) {
    if (!el || !zakresLicznika(k)) return;
    animuj(Math.max(600, Math.min(3200, ms * 0.55)), t => ustawLicznik(el, k, t)).catch(() => {});
  }
  /** Przy krawędzi ekranu okienko (dymek, ramka ze zdjęciem) odsuwa się w bok, a jego strzałka zostaje nad punktem. */
  function odsunOdBrzegu(e, x) {
    if (!e) return;
    const pol = e.offsetWidth / 2, szer = mapa.getSize().x, luz = Math.max(0, pol - 24);
    const bok = Math.max(-luz, Math.min(luz, Math.max(8 + pol - x, 0) || Math.min(szer - 8 - pol - x, 0)));
    e.style.setProperty('--bok', `${Math.round(bok)}px`);
  }
  /** Ramka przy miejscu na mapie: trzyma się w oknie także wtedy, gdy mapa się przesuwa. */
  function pilnujRamki(znacznik, el) {
    const ustaw = () => odsunOdBrzegu(el, mapa.latLngToContainerPoint(znacznik.getLatLng()).x);
    ustaw();
    mapa.on('move', ustaw);
    znacznik.on('remove', () => mapa.off('move', ustaw));
  }
  function dymek(ll, { tytul, data, tekst, kolor, o, odstep = 18, k = null, ms = 6000, wDol = false, wolne = null }) {
    const portret = k ? htmlPortretu(k, gotoweMedia.get(String(k.portret ?? ''))) : '';
    const html = `<div class="kronika-dymek${portret ? ' z-portretem' : ''}" style="--k:${esc(kolor || '#efc686')};--odstep:${Math.round(odstep)}px" title="${o ? 'Kliknij, żeby przeczytać cały opis' : ''}">` + (portret ? `${portret}<span class="kd-srodek">` : '') +
      (tytul ? `<b class="kd-tytul">${esc(tytul)}</b>` : '') + (data ? `<span class="kd-data">${esc(data)}</span>` : '') +
      (tekst ? `<span class="kd-tekst">${esc(tekst)}</span>` : '') + (k ? htmlLicznika(k) : '') + (portret ? '</span>' : '') + '</div>';
    const m = L.marker(ll, { pane: 'kronikaDymki', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html }) });
    dodaj(m);
    let naDole = null;                     // telefon: dymek leży na dole ekranu, a nie przy punkcie
    if (waski()) {
      naDole = m.getElement().querySelector('.kronika-dymek');
      naDole.classList.add('na-dole');
      kontener.append(naDole);
      m.on('remove', () => naDole.remove());
      L.DomEvent.disableScrollPropagation(naDole);
    }
    const el = () => naDole ?? m.getElement()?.querySelector('.kronika-dymek');
    if (o) { const e = el(); if (e) { const k = String(++nrOpisu); opisy.set(k, o); e.dataset.kronika = k; } }
    slownik.oznacz(el());
    requestAnimationFrame(() => el()?.classList.add('widoczny'));
    const prog = Math.max(200, (el()?.offsetHeight ?? 0) + odstep + 14 + czasMapy.gora());   // nad obiektem brak miejsca – dymek pod nim
    // strzałka biegnąca na południe: dymek pod grotem, żeby jej nie zasłaniał (gdy na dole jest miejsce)
    let teraz = odstep;                    // bieżąca odległość dymka od punktu
    const ustawStrone = () => {
      if (naDole) return;
      const { x, y } = mapa.latLngToContainerPoint(m.getLatLng()), e = el(), h = e?.offsetHeight ?? 0, dolEkranu = mapa.getSize().y;
      odsunOdBrzegu(e, x);
      let pod = y < prog || (wDol && y + h + odstep + 24 < dolEkranu);
      if (wolne && e) {                    // miejsce zajęte przez żeton albo pierścień okrążenia: dymek staje za nim, jeśli się zmieści
        const gora = Math.max(odstep, wolne.gora), dol = Math.max(odstep, wolne.dol);
        const podKalendarzem = scen?.kalendarz && x - e.offsetWidth / 2 < 225 && y - gora - h < 150;       // tabliczka z datą w lewym górnym rogu
        const naGorze = !podKalendarzem && y - gora - h - 14 >= czasMapy.gora(), naDole = y + dol + h + 14 < dolEkranu;
        if (naGorze || naDole) pod = naDole && (wDol || !naGorze);
        teraz = naGorze || naDole ? (pod ? dol : gora) : odstep;
        e.style.setProperty('--odstep', `${Math.round(teraz)}px`);
      }
      e?.classList.toggle('pod', pod);
    };
    ustawStrone();
    mapa.on('move', ustawStrone);
    m.on('remove', () => mapa.off('move', ustawStrone));
    if (k) liczLicznik(el(), k, ms);
    return {
      przesun(nowe, zajete = null) { m.setLatLng(nowe); if (zajete) wolne = zajete; ustawStrone(); },
      /** Odsuwa dymek od strzałki (najwyżej o 90 px), żeby nie zasłaniał podanych etykiet z datami. */
      odslon(etykiety) {
        const e = el();
        if (!e || naDole || !etykiety.length) return;
        const pod = e.classList.contains('pod'), a = m.getElement().getBoundingClientRect(), w = e.offsetWidth / 2, h = e.offsetHeight;
        let nowy = teraz;
        const bok = parseFloat(e.style.getPropertyValue('--bok')) || 0;
        const pola = etykiety.map(x => x.getBoundingClientRect()).filter(r => r.right > a.left + bok - w - 4 && r.left < a.left + bok + w + 4)
          .map(r => pod ? [r.top - a.top, r.bottom - a.top] : [a.top - r.bottom, a.top - r.top]).sort((x, y) => x[0] - y[0]);
        for (const [od, do_] of pola) if (do_ > nowy - 6 && od < nowy + h) nowy = do_ + 8;
        const ekran = mapa.getSize().y, y = mapa.latLngToContainerPoint(m.getLatLng()).y;
        if (nowy > teraz && nowy <= teraz + 90 && (pod ? y + nowy + h < ekran - 8 : y - nowy - h > czasMapy.gora() + 8)) e.style.setProperty('--odstep', `${Math.round(nowy)}px`);
      },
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
    const kreska = o.kreska ? o.kreska : dep || o.droga ? `0.1 ${g * 2 + 5}` : (rodzaj && kreskaRodzaju(rodzaj, g)) || null;
    const wsp = { pane: 'kronika', renderer: rend, interactive: false, lineJoin: 'round' };
    const czesci = [];
    if (o.obwodka) czesci.push(dodaj(L.polyline([], { ...wsp, className: 'kronika-linia', color: '#0b1524', weight: g + 5, opacity: 0.75, lineCap: 'round' })));
    if (dep) czesci.push(dodaj(L.polyline([], { ...wsp, color: kolor, weight: Math.max(1.5, g / 3), opacity: 0.6 })));
    czesci.push(dodaj(L.polyline([], { ...wsp, className: 'kronika-linia', color: kolor, weight: g, opacity: 0.97, lineCap: 'round', dashArray: kreska })));
    const nak = rodzaj && !o.droga ? nakladkaRodzaju(rodzaj, g) : null;
    if (nak) czesci.push(dodaj(L.polyline([], { ...wsp, color: nak.kolor, weight: nak.grubosc, opacity: 0.95, lineCap: 'butt', dashArray: nak.kreska })));
    const zeby = o.umocnienia ? dodaj(L.polygon([], { ...wsp, className: 'kronika-umocnienia', color: '#0b1524', weight: 1.2, opacity: 0.9, fillColor: kolor, fillOpacity: 0.97 })) : null;
    // szeroka, niewidoczna linia nad strzałką – łatwiej w nią kliknąć (karta opisu)
    const pole = dodaj(L.polyline([], { ...wsp, className: 'kronika-pole', color: kolor, weight: Math.max(18, g + 14), opacity: 0, lineCap: 'round' }));
    czesci.push(pole);
    oznacz(pole, pelny);
    const r = Math.round(12 + g * 3);
    const grot = o.bezGrotu ? '' : dep || o.droga ? GROTY.otwarty(esc(kolor)) : grotRuchu(rodzaj, esc(kolor));
    const glowa = dodaj(L.marker(pts[0], { pane: 'kronika', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-grot', iconSize: [r, r], iconAnchor: [r / 2, r / 2], html: `<svg width="${r}" height="${r}" viewBox="0 0 22 22">${grot}</svg>` }) }));
    oznacz(glowa, pelny);
    const xy = pts.map(p => P.project(p));
    const dl = [0];
    for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + xy[i].distanceTo(xy[i - 1]));
    const razem = dl.at(-1) || 1;
    // umocnienia (linia Maginota, Wał Zachodni): trójkąty wzdłuż linii, skierowane w stronę przeciwnika ("strona": 1 albo -1)
    const trojkaty = [];
    if (zeby) {
      const krok = (Number(o.umocnienia) > 1 ? Number(o.umocnienia) : 13) * 1000 / Math.cos(pts[0].lat * Math.PI / 180), str = Number(o.strona) < 0 ? -1 : 1;
      for (let d = krok / 2, i = 1; d < razem; d += krok) {
        while (i < dl.length - 1 && dl[i] < d) i++;
        const dd = (dl[i] - dl[i - 1]) || 1, ux = (xy[i].x - xy[i - 1].x) / dd, uy = (xy[i].y - xy[i - 1].y) / dd, u = d - dl[i - 1];
        const x = xy[i - 1].x + ux * u, y = xy[i - 1].y + uy * u, b = krok * 0.4, h = krok * 0.68 * str;
        trojkaty.push({ d, r: [[x - ux * b, y - uy * b], [x + ux * b, y + uy * b], [x - uy * h, y + ux * h]].map(p => P.unproject(L.point(p[0], p[1]))) });
      }
    }
    // droga ewakuacji: przystanki zostają na mapie jako kropki; żeton jednostki jedzie za grotem
    const przystanki = (o.droga ? o.przystanki ?? [] : []).map(p => ({ t: Math.min(0.985, najblizejTrasy(pts, p).t), m: dodaj(L.marker(p, { pane: 'kronika', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html: `<i class="kronika-przystanek" style="--k:${esc(kolor)}"></i>` }) })) }));
    const zeton = o.zeton ? efekty.zeton(o.zeton, kolor, pts[0], pelny.id ?? null) : null;
    function postep(t) {
      const cel = razem * Math.max(0.001, t);
      let i = 1;
      while (i < dl.length - 1 && dl[i] < cel) i++;
      const u = Math.min(1, (cel - dl[i - 1]) / ((dl[i] - dl[i - 1]) || 1));
      const czubek = P.unproject(L.point(xy[i - 1].x + (xy[i].x - xy[i - 1].x) * u, xy[i - 1].y + (xy[i].y - xy[i - 1].y) * u));
      const sciezka = [...pts.slice(0, i), czubek];
      for (const c of czesci) c.setLatLngs(sciezka);
      zeby?.setLatLngs(trojkaty.filter(z => z.d <= cel).map(z => [z.r]));
      glowa.setLatLng(czubek);
      const svg = glowa.getElement()?.querySelector('svg'), kat = katStrzalki(pts[i - 1], i === pts.length - 1 && u >= 1 ? pts[i] : czubek);
      if (svg) svg.style.transform = `rotate(${kat}deg)`;
      zeton?.ustaw(czubek, kat);
      for (const p of przystanki) p.m.getElement()?.firstElementChild.classList.toggle('widoczny', t >= p.t);
      return czubek;
    }
    /** Ułamek trasy (0–1) najbliższy miejscu p i odległość od niej. */
    const naPoludnie = pts[0].lat - pts.at(-1).lat > Math.abs(pts.at(-1).lng - pts[0].lng) * (o.droga ? 0 : 0.65);
    return { postep, kolor, warstwy: [...czesci, glowa], naPoludnie, uspokoj: () => zeton?.spokojny(), zajete: () => zeton?.zajete() ?? null, start: pts[0], granice: L.latLngBounds(pts), miejsce: p => najblizejTrasy(pts, p).t };
  }
  /** Najbliższe miejsce na trasie: { t – ułamek długości, d – odległość (piksele mapy przy powiększeniu 0) }. */
  function najblizejTrasy(pts, p) {
    const xy = pts.map(q => P.project(L.latLng(q))), c = P.project(L.latLng(p));
    let dl = 0, wynik = { t: 0, d: Infinity };
    for (let i = 1; i < xy.length; i++) {
      const a = xy[i - 1], b = xy[i], ab = b.distanceTo(a) || 1e-9;
      const u = Math.max(0, Math.min(1, ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / ab ** 2));
      const d = c.distanceTo(L.point(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u));
      if (d < wynik.d) wynik = { t: dl + ab * u, d };
      dl += ab;
    }
    return { t: wynik.t / (dl || 1), d: wynik.d };
  }
  /** Daty wzdłuż strzałki: pojawiają się, gdy grot mija miejsce. */
  function datyTrasy(l, k) {
    const rk = rokKroniki ?? rok();
    const lista = (k.daty ?? []).map(d => ({ t: l.miejsce(d.gdzie), dzien: czytajDate(d.data, rk)?.do, d }));
    const znaki = lista.map(({ t, d }) => ({ t, m: dodaj(L.marker(d.gdzie, { pane: 'kronikaZnaki', interactive: false, keyboard: false, zIndexOffset: 2000000,
      icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html: `<div class="kronika-data-trasy"><i></i><span>${d.data ? esc(dataKrotka(d.data, rk)) : ''}${d.miejsce ? ` <b>${esc(d.miejsce)}</b>` : ''}</span></div>` }) })) }));
    const el = z => z.m.getElement()?.querySelector('.kronika-data-trasy');
    return {
      punkty: lista.filter(x => x.dzien != null).sort((a, b) => a.t - b.t),
      postep(t) { for (const z of znaki) if (t >= Math.min(0.985, z.t)) el(z)?.classList.add('widoczna'); },
      etykiety: () => znaki.flatMap(z => [...(el(z)?.children ?? [])]),
      zamknij() { for (const z of znaki) { el(z)?.classList.remove('widoczna'); setTimeout(() => grupa.removeLayer(z.m), 450); } }
    };
  }

  // ---------- układ znaczników: po swojej scenie są mniejsze, a przy kolizji starszy odsuwa się od nowszego ----------
  const SKALA_SPOKOJNA = 0.75;             // to samo w kronika.css (.kz.spokojny)
  let znaki = [], zoomUkladu = null, ukladZaplanowany = false;
  /** Najmłodszy (i animowany) zostaje w swoim miejscu; starsze, które by na niego zachodziły, szukają najbliższego wolnego miejsca. */
  function rozsunZnaki() {
    ukladZaplanowany = false;
    znaki = znaki.filter(z => grupa.hasLayer(z.m));
    if (!znaki.length) return;
    const zoom = mapa.getZoom();
    zoomUkladu = zoom;
    const zajete = [];
    for (const z of [...znaki].sort((a, b) => (a.spokojny - b.spokojny) || b.nr - a.nr)) {
      const p = mapa.project(z.ll, zoom), r = z.px * 0.37 * (z.spokojny ? SKALA_SPOKOJNA : 1) + 3;
      const wolne = (x, y) => zajete.every(q => Math.hypot(q.x - x, q.y - y) >= q.r + r);
      let dx = 0, dy = 0;
      if (!wolne(p.x, p.y)) {
        const blisko = zajete.reduce((n, q) => (Math.hypot(q.x - p.x, q.y - p.y) - q.r < Math.hypot(n.x - p.x, n.y - p.y) - n.r ? q : n));
        const daleko = Math.hypot(p.x - blisko.x, p.y - blisko.y);
        z.kat ??= daleko > 2 ? Math.atan2(p.y - blisko.y, p.x - blisko.x) : Math.PI * 0.75;
        szukaj: for (let d = 4; d <= 160; d += 4) {
          for (let i = 0; i < 24; i++) {     // najpierw w stronę, w którą znacznik już jest odsunięty, potem coraz dalej na boki
            const a = z.kat + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 12;
            const x = Math.cos(a) * d, y = Math.sin(a) * d;
            if (wolne(p.x + x, p.y + y)) { dx = x; dy = y; z.kat = a; break szukaj; }
          }
        }
      } else z.kat = null;
      zajete.push({ x: p.x + dx, y: p.y + dy, r });
      const el = z.el();
      if (el) { el.style.setProperty('--dx', `${Math.round(dx)}px`); el.style.setProperty('--dy', `${Math.round(dy)}px`); }
    }
  }
  function zaplanujUklad() {
    if (ukladZaplanowany) return;
    ukladZaplanowany = true;
    requestAnimationFrame(rozsunZnaki);
  }
  mapa.on('zoom', () => { if (znaki.length && Math.abs(mapa.getZoom() - (zoomUkladu ?? 99)) > 0.1) zaplanujUklad(); });

  /** Znacznik: jego symbol z katalogu mapy (większy niż na mapie, nad strzałkami), w swojej scenie animowany i pulsujący. */
  function znak(ll, o) {
    const kolor = o.kolor || '#ffd740';
    const def = symbole()?.symbole?.[o.symbol];
    const px = Math.round(64 * Math.min(1.25, Math.max(0.85, Math.sqrt(Number(o.rozmiar) || 1))));
    const srodek = def ? svgSymbolu(o.symbol, def.rysunek, kolor, px) : '<b class="kz-kolko"></b>';
    const nr = (znaki.at(-1)?.nr ?? 0) + 1;
    const m = dodaj(L.marker(ll, { pane: 'kronikaZnaki', interactive: false, keyboard: false, zIndexOffset: nr * 5000,     // nowszy na wierzchu
      icon: L.divIcon({ className: 'kronika-znak', iconSize: [0, 0],
        html: `<div class="kz gra" style="--k:${esc(kolor)};--px:${px}px"><i class="kz-puls"></i><i class="kz-puls"></i><span class="kz-tlo"></span>${srodek}</div>` }) }));
    oznacz(m, o);
    const el = () => m.getElement()?.querySelector('.kz');
    const z = { m, ll: L.latLng(ll), px, nr, spokojny: false, kat: null, el };
    znaki.push(z);
    zaplanujUklad();
    return { px, uspokoj: () => { el()?.classList.remove('gra'); el()?.classList.add('spokojny'); z.spokojny = true; zaplanujUklad(); } };
  }

  const ksztalty = new Map();
  async function wielokatyObszaru(o, r) {
    const kl = `${r}|${o.id}|${JSON.stringify(o.geo ?? null)}`;       // kształt liczy się długo, więc raz na kronikę
    if (!ksztalty.has(kl)) ksztalty.set(kl, ksztaltObszaru(o, r).catch(() => null));
    const wielokaty = await ksztalty.get(kl);
    if (!wielokaty?.length) ksztalty.delete(kl);
    return wielokaty?.length ? wielokaty : null;
  }
  async function obszar(o, r) {
    const wielokaty = await wielokatyObszaru(o, r);
    if (!wielokaty) return null;
    const kolor = o.kolor || '#ffd740';
    const w = dodaj(L.polygon(wielokaty, { pane: 'kronika', renderer: rend, interactive: false, className: 'kronika-obszar',
      color: kolor, weight: 2.5, opacity: 0, fillColor: kolor, fillOpacity: 0, dashArray: '8 5' }));
    w._kronikaObszar = true;
    // obszar pod strzałkami, deportacjami, liniami i rzekami, także tymi, które narysowały się przed nim
    const nad = [...w._path.parentNode.children].find(e => !e.classList.contains('kronika-obszar'));
    if (nad) nad.before(w._path);
    oznacz(w, o);
    return { warstwa: w, kolor, granice: w.getBounds(), wielokaty };
  }

  // ---------- dźwięk sceny ----------
  /** Chwila, w której scena się pokazuje (po przelocie kamery): efekt, dźwięk symbolu i lektor. */
  function wejscieSceny(k, o = null, symbol = false) {
    front.naMiejscu();
    if (k.efekt) dzwieki.efekt(k.efekt);
    else if (symbol && scen?.dzwiekSymboli) dzwieki.symbol(symbole()?.symbole?.[k.symbol ?? o?.symbol]?.grupa);
    if (!lektor.wlaczony() || ['film', 'nagranie'].includes(k.typ)) return;
    if (k.lektor && jezykTeraz() === 'pl') {
      const pok = pokolenie;
      nagranieLektora(k.lektor).then(a => { if (pok === pokolenie) lektor.mow(a ? { nagranie: a, tempo: predkosc, stoi: !biegnie } : { tekst: tekstLektora(k, o), tempo: predkosc, stoi: !biegnie }); });
    } else {
      const t = tekstLektora(k, o);
      if (t && !lektor.mowi()) lektor.mow({ tekst: t, tempo: predkosc, stoi: !biegnie });      // dwa kroki w jednej scenie: czytany jest pierwszy
    }
  }
  const nagranieLektora = plik => adresMedia(plik).catch(() => null);
  const tekstLektora = (k, o) => (k.lektorTekst ?? (k.typ === 'porownanie' ? [k.tytul] : k.typ === 'plansza' ? [...tekstyLektoraPlanszy(k), tekstLicznika(k)] : tekstyKroku(k, o)).map(t => String(t ?? '').trim()).filter(Boolean).map(t => (/[.!?…]$/.test(t) ? t : `${t}.`)).join(' '));
  /** Muzyka i odgłosy, które mają grać w scenie n (ostatnia zmiana w tej albo wcześniejszej scenie). */
  function dzwiekSceny(n) {
    let m = 'glowna', tlo = null;
    scen.sceny.slice(0, n + 1).forEach((sc, i) => {
      for (const k of sc) {
        if (k.muzyka !== undefined && k.muzyka !== null) m = k.muzyka;
        if (k.odglosy !== undefined && k.odglosy !== null) { if (k.odglosy === false) tlo = null; else if (k.odglosyDalej || i === n) tlo = k.odglosy; }
      }
    });
    return { muzyka: m, odglosy: tlo };
  }
  let nrZmianyMuzyki = 0;
  async function ustawDzwiekSceny(n) {
    if (!zDzwiekiem) return;
    const d = dzwiekSceny(n), nr = ++nrZmianyMuzyki;
    dzwieki.odglosy(d.odglosy);
    let m = d.muzyka === 'glowna' ? zrodloMuzyki ?? 'cisza' : d.muzyka === false ? 'cisza' : d.muzyka;
    if (m !== 'cisza' && m !== zrodloMuzyki && !czyStylMuzyki(m)) {
      m = await Promise.resolve(muzykaPlik(m)).catch(() => null);
      if (!m) { pokazBlad(`Nie znaleziono muzyki „${d.muzyka}”`); return; }
    }
    if (nr === nrZmianyMuzyki && stan !== 'stop') muzyka.zmien(m);
  }

  const tytulObiektu = (o, k) => k.tytul ?? o.nazwa ?? '';
  /** Czas sceny w ms: "czas" kroku (albo z długości tekstu, albo domyślny) + zmiana całej kroniki. */
  const msSceny = (k, typ, ...teksty) => czasZeZmiana(czasKroku(k, typ, scen?.czasAuto, ...teksty), scen?.zmianaCzasu) * 1000;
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
    let o = await obiekt(k.id, r);
    sprawdz(pok);
    // "opis" w kroku – karta pokazuje opis tej sceny (np. jednego etapu strzałki), a nie opis całego obiektu mapy
    if (o && k.opis) o = { ...o, nazwa: tytulObiektu(o, k), data: k.data || o.data, opis: k.opis, opisZrodla: k.opisZrodla, opisUwagi: k.opisUwagi };
    if (!o) { if (!natychmiast) pokazBlad(`Brak obiektu „${k.id}” w roku ${r}`); return; }
    if (k.tylkoObszar && o.typ !== 'obszar') return;          // przy skoku: po „Wyczyść” z zostawionymi obszarami
    const msKroku = msSceny(k, 'obiekt', ...tekstyKroku(k, o));
    const zDymkiem = k.dymek !== false && !natychmiast;
    const wDymku = kolor => ({ tytul: tytulObiektu(o, k), data: dataObiektu(o, k), tekst: tekstObiektu(o, k), kolor, o, k, ms: msKroku });

    if (o.typ === 'ruch' || o.typ === 'deportacja') {
      // "odcinek": [od, do] – tylko część trasy (kolejne odcinki tej samej strzałki mogą być w osobnych scenach);
      // "rodzajRuchu" – wygląd strzałki w kronice (grot, kreska), np. inny dla każdego odcinka
      const baza = { ...o, pkt: trasaKroku(o, k), ...(k.rodzajRuchu ? { rodzajRuchu: k.rodzajRuchu } : {}),
        ...(k.zeton ? { zeton: k.zeton } : {}), ...(k.droga ? { droga: true, przystanki: (k.daty ?? []).map(d => d.gdzie) } : {}) };
      const czesci = podzielTrase(baza.pkt, k.podziel);
      if (czesci.length > 1) {                // jedna strzałka mapy pokazana jako kilka (np. na Kalinin, potem na Klin)
        for (let n = 0; n < czesci.length; n++) {
          const c = k.czesci?.[n] ?? {};
          const kc = { ...k, podziel: null, czas: c.czas ?? k.czas,
            tytul: c.tytul ?? `${tytulObiektu(o, k)} (${n + 1}/${czesci.length})`,
            data: c.data ?? (n ? false : k.data), tekst: c.tekst ?? (n ? '' : k.tekst),
            daty: (k.daty ?? []).filter(d => czesci.map(cz => najblizejTrasy(cz, d.gdzie).d).reduce((naj, x, j, w) => (x < w[naj] ? j : naj), 0) === n),
            nr: -1,                       // kalendarz nie biegnie osobno po częściach strzałki
            frontCzesci: { nr: k.nr, od: n / czesci.length, ile: 1 / czesci.length, pkt: baza.pkt },
            ...(n ? { portret: null, efekt: null, lektor: null, lektorTekst: null, licznik: null } : {}) };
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
      wejscieSceny(k, o, true);
      const koniecEfektow = efekty.scena(k, ll, { kolor: o.kolor });
      const d = zDymkiem ? dymek(ll, { ...wDymku(o.kolor), odstep: p.px / 2 + 4, wolne: efekty.miejsceOkrazenia(k, ll) }) : null;
      await poczekajSceny(msKroku);
      d?.zamknij();
      p.uspokoj();
      koniecEfektow();
      return;
    }
    if (o.typ === 'obszar') {
      const a = await obszar(o, r);
      sprawdz(pok);
      if (!a) { if (!natychmiast) pokazBlad(`Nie udało się policzyć kształtu obszaru „${o.nazwa ?? k.id}”`); return; }
      const krycie = Math.min(1, Number(k.krycie ?? 0.32) * (k.wzor && efekty.wzor(a.warstwa, k.wzor, a.kolor) ? 2 : 1));      // wzór ma przerwy, więc sam jest mocniejszy
      if (natychmiast) { a.warstwa.setStyle({ opacity: 0.9, fillOpacity: krycie }); return; }
      await kameraDla(k, a.granice);
      wejscieSceny(k, o);
      const koniecEfektow = efekty.scena(k, a.granice.getCenter(), { km: polowaKm(a.granice), kolor: a.kolor });
      const d = zDymkiem ? dymek(a.granice.getCenter(), wDymku(a.kolor)) : null;
      const start = czas;
      if (!(k.zaStrzalka && await zajmijZaStrzalka(k, a, krycie, r, pok))) await animuj(1400, t => a.warstwa.setStyle({ opacity: 0.9 * t, fillOpacity: krycie * t }));
      await poczekajSceny(Math.max(0, msKroku - (czas - start)));
      d?.zamknij();
      koniecEfektow();
    }
  }

  /** Obszar z "zaStrzalka": odsłania się wzdłuż strzałek tej sceny, za ich grotami. false – w scenie nie ma strzałki. */
  async function zajmijZaStrzalka(k, a, krycie, r, pok) {
    const inne = await Promise.all(scen.sceny[indeks].filter(s => s.typ === 'obiekt' && s !== k && s.id !== k.id).map(s => obiekt(s.id, r)));
    sprawdz(pok);
    const ile = inne.filter(x => x?.typ === 'ruch').length;
    if (!ile) return false;
    const kolory = zajecie.odslaniaj(a.warstwa, a.wielokaty), od = czas;
    a.warstwa.setStyle({ opacity: 0.9, fillOpacity: krycie });
    kolory.klatka();
    try {
      while (!zajecie.doszly(ile) && (zajecie.ruszyly() || czas - od < 9000)) { await animuj(120, () => kolory.klatka()); }
      await animuj(700, t => kolory.klatka(t));
    } finally { kolory.zdejmij(); }
    return true;
  }

  /** Strzałka ruchu (cała albo część podzielonej): o – trasa do narysowania, pelny – obiekt mapy (karta opisu). */
  async function krokRuchu(o, k, pelny, natychmiast, pok) {
    const msKroku = msSceny(k, 'obiekt', ...tekstyKroku(k, pelny));
    const zDymkiem = k.dymek !== false && !natychmiast;
    const wDymku = kolor => ({ tytul: tytulObiektu(pelny, k), data: dataObiektu(pelny, k), tekst: tekstObiektu(pelny, k), kolor, o: pelny, k, ms: msKroku });
    {
      const sledz = k.kamera === 'sledz';
      const zSledz = Number.isFinite(+k.zoom) ? +k.zoom : mapa.getZoom();
      if (!natychmiast && (o.pkt?.length ?? 0) >= 2) {
        if (sledz) await lec(kameraNa(L.latLng(o.pkt[0][0], o.pkt[0][1]), zSledz), Number(k.lot ?? 1.4));
        else await kameraDla(k, L.latLngBounds(o.pkt));
        sprawdz(pok);
      }
      if (!natychmiast) await razemZInnymi(k, pok);
      const l = linia(o, pelny);    // strzałka powstaje dopiero po locie kamery (grot nie czeka w miejscu startu)
      if (!l) return;
      if (natychmiast) { l.postep(1); l.uspokoj(); return; }
      wejscieSceny(k, pelny);
      const koniecEfektow = efekty.scena(k, l.granice.getCenter(), { km: polowaKm(l.granice), kolor: l.kolor });
      const ms = Math.min(msKroku - 600, (Number(k.rysowanie) || DOMYSLNE.rysowanie) * 1000);
      const d = zDymkiem ? dymek(l.start, { ...wDymku(l.kolor), wDol: l.naPoludnie }) : null;
      const daty = datyTrasy(l, k);
      const start = czas;
      let srodek = mapa.getCenter();
      await animuj(Math.max(300, ms), t => {
        const c = l.postep(t);
        const nr = k.frontCzesci?.nr ?? k.nr, tCalej = k.frontCzesci ? czescTrasy(k.frontCzesci, o.pkt, t) : t;
        front.strzalka(nr, tCalej);
        zajecie.strzalka(nr, k.frontCzesci?.pkt ?? o.pkt, tCalej);
        daty.postep(t);
        czasMapy.strzalka(k.nr, t, daty.punkty);
        d?.przesun(c, l.zajete());
        if (sledz && biegnie) {             // kamera płynie za czubkiem strzałki (z lekkim opóźnieniem)
          srodek = L.latLng(srodek.lat + (c.lat - srodek.lat) * 0.12, srodek.lng + (c.lng - srodek.lng) * 0.12);
          kameraKlatka(srodek, zSledz);
        }
      });
      koniecKlatek();
      d?.odslon([...daty.etykiety(), ...mapa.getPane('kronikaEfekty').querySelectorAll('.kronika-rzeka-nazwa')]);
      await poczekajSceny(Math.max(0, msKroku - (czas - start)));
      d?.zamknij();
      daty.zamknij();
      l.uspokoj();
      koniecEfektow();
    }
  }
  /** Kilka strzałek, które w jednej scenie prowadzą front, rusza razem – dopiero gdy kamera doleci (front idzie za wszystkimi grotami). */
  let start_ = null;
  async function razemZInnymi(k, pok) {
    const s = start_;
    if (!s || !s.kroki.has(k.frontCzesci?.nr ?? k.nr) || k.frontCzesci?.od > 0) return;
    s.gotowe.add(k.frontCzesci?.nr ?? k.nr);
    const od = czas;
    while (s.gotowe.size < s.kroki.size && czas - od < 5000) { await poczekaj(40); sprawdz(pok); }
  }
  /** Ułamek całej trasy, gdy podzielona strzałka rysuje swoją część f do miejsca t. */
  function czescTrasy(f, pkt, t) {
    const a = najblizejTrasy(f.pkt, pkt[0]).t, b = najblizejTrasy(f.pkt, pkt.at(-1)).t;
    return b > a ? a + (b - a) * t : f.od + f.ile * t;
  }
  /** Połowa przekątnej prostokąta w kilometrach (domyślny promień reflektora dla strzałek i obszarów). */
  const polowaKm = b => b.getNorthEast().distanceTo(b.getSouthWest()) / 2000;
  let poPominieciu = false;                  // wersja skrócona: scena zaraz po pominiętych
  /** Kamera do obiektu: "kamera": true – zawsze, false – nigdy, brak – gdy obiektu nie widać w całości. */
  async function kameraDla(k, b) {
    if (poPominieciu && k.kamera !== true) {                       // wersja skrócona: poprzedniej sceny nie było, więc kamera zawsze dolatuje
      await lec(kameraGranice(b, Number(k.zoom) || 6), Number(k.lot ?? 1.8));
      return;
    }
    if (k.kamera === false) {
      // na telefonie mieści się mniej mapy: gdy punktu wcale nie widać, kamera przesuwa się do niego bez zmiany przybliżenia
      if (mapa.getSize().x < 700 && !mapa.getBounds().contains(b.getCenter())) await lec(kameraNa(b.getCenter(), mapa.getZoom()), Number(k.lot ?? 1.8));
      return;
    }
    const widok = mapa.getBounds().pad(-0.08);
    if (k.kamera !== true && widok.contains(b)) return;
    await lec(kameraGranice(b, Number(k.zoom) || 6), Number(k.lot ?? 1.8));
  }

  async function krokPlansza(k) {
    const pok = pokolenie;
    const obraz = k.styl === 'biogram' && k.plik ? await adresMedia(k.plik).catch(() => null) : null;
    sprawdz(pok);
    const dane = k.styl === 'wykres' && k.wykres?.dane && scen.front ? await daneLiczb(scen.front).catch(e => { pokazBlad(e.message); return null; }) : null;
    sprawdz(pok);
    if (k.styl === 'biogram' && k.plik && !obraz) pokazBlad(`Nie znaleziono pliku „${k.plik}”`);
    const el = document.createElement('div');
    el.className = `kronika-plansza${k.styl ? ` styl-${k.styl}` : ''}`;
    el.innerHTML = htmlPlanszy(k, { licznik: htmlLicznika(k), flaga, obraz, autor: scen.autor, nastepna: kolejna, liczby: dane, rok: rokKroniki, zrodla: k.styl === 'napisy' ? zrodlaKroniki(scen) : [] });
    plansze.append(el);
    const rolka = el.querySelector('.kl-rolka');
    requestAnimationFrame(() => el.classList.add('widoczna'));
    wejscieSceny(k);
    liczLicznik(el, k, msSceny(k, 'plansza', ...tekstyKroku(k)));
    if (!['cytat', 'gazeta', 'napisy'].includes(k.styl)) slownik.oznacz(el);
    if (k.styl === 'wykres') { const w = utworzWykres(el); animuj(Math.max(900, Math.min(5200, msSceny(k, 'plansza', ...tekstyKroku(k)) * 0.45)), w.postep).catch(() => {}); }
    try {
      if (rolka) {                         // napisy końcowe: przewijają się od dołu do góry (pauza i prędkość jak w całej kronice)
        const wys = el.clientHeight, droga = wys + rolka.offsetHeight;
        await animuj(Math.max(msSceny(k, 'plansza'), rolka.children.length * 800), t => { rolka.style.transform = `translateY(${Math.round((wys - droga * t) * 10) / 10}px)`; }, false);
      } else await poczekajSceny(msSceny(k, 'plansza', ...tekstyKroku(k)));
    } finally { el.classList.remove('widoczna'); el.classList.add('znika'); setTimeout(() => el.remove(), 600); }
  }

  // ---------- plansza porównania (etap 10c) ----------
  /** Dane planszy: { tytul, podtytul, strony: [{ nazwa, kolor, flaga, opis }×2], wiersze: [{ nazwa, uwaga, a, b }], zrodlo }. */
  async function danePorownania(k) {
    const kolory = (k.strony ?? []).map(s => s?.kolor);
    if (k.zrodlo === 'reczne') {
      const ile = Math.min(MAKS_STRON, Math.max(2, k.strony?.length ?? 2));
      const strony = Array.from({ length: ile }, (_, i) => ({ nazwa: k.strony?.[i]?.nazwa || `Strona ${'ABCDEFG'[i]}`, kolor: kolory[i] || [KOLORY_STRON.os, KOLORY_STRON.alianci][i] || KOLORY_STRON.inne }));
      const wart = v => {
        const s = String(v ?? '').trim();
        const n = parseFloat(s.replace(/\s/g, '').replace(',', '.'));
        return { tekst: s || '–', min: Number.isFinite(n) ? n : null, max: Number.isFinite(n) ? n : null };
      };
      return { tytul: k.tytul, podtytul: k.podtytul, strony, zrodlo: k.zrodloOpis ?? '',
        wiersze: (k.wiersze ?? []).map(w => ({ nazwa: w.nazwa ?? '', uwaga: w.jednostka ?? '', a: wart(w.a), b: wart(w.b), w: [w.a, w.b, ...(w.dalsze ?? [])].slice(0, ile).map(wart) })) };
    }
    const p = await potencjal();
    const r = String(k.rok ?? rokKroniki ?? rok());
    const lato = p?.lata?.[r];
    if (!lato) throw new Error(`brak danych porównania dla roku ${r}`);
    const kraje = (k.panstwa ?? []).map(n => lato.panstwa.find(x => x.nazwa === n));
    if (kraje.some(x => !x)) throw new Error(`brak państwa „${(k.panstwa ?? []).find((n, i) => !kraje[i])}” w danych roku ${r}`);
    const strony = kraje.map((x, i) => ({ nazwa: x.nazwa, flaga: x.flaga ? flaga(x.flaga) : null, opis: p.strony?.[x.strona] ?? '',
      kolor: kolory[i] || (i && kraje.length === 2 && kraje[0].strona === x.strona ? '#f0a04b' : KOLORY_STRON[x.strona] ?? KOLORY_STRON.inne) }));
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
      .filter(c => c && !/^(jak obok|tys\.|szt\.|mld|mln|dział|%)/i.test(c) && (!c.includes(':') || nazwy.some(n => c.split(':')[0].includes(n))))
      .join('; ');
    const wiersze = (k.wskazniki ?? []).map(id => {
      const w = p.wskazniki.find(x => x.id === id);
      return w ? { nazwa: w.nazwa, uwaga: uwaga(id), a: wart(kraje[0].liczby?.[id], w.format), b: wart(kraje[1].liczby?.[id], w.format), w: kraje.map(x => wart(x.liczby?.[id], w.format)) } : null;
    }).filter(Boolean);
    return { tytul: k.tytul ?? (kraje.length > 2 ? `Porównanie państw w ${r} r.` : `${kraje[0].nazwa} i ${kraje[1].nazwa} w ${r} r.`), podtytul: k.podtytul, strony, wiersze,
      zrodlo: `Dane mapy: ${p.zrodlo ?? 'Potencjał państw'}` };
  }

  /** Porównanie trzech i więcej państw: wiersz = państwo, kolumna = wskaźnik; pasek pod liczbą – względem największej w kolumnie. */
  async function krokWieluStron(k, d) {
    const el = document.createElement('div'), kol = d.wiersze.length;
    el.className = 'kronika-plansza kronika-porownanie kronika-wiele';
    el.innerHTML = `${d.tytul ? `<h2>${esc(d.tytul)}</h2>` : ''}${d.podtytul ? `<p class="kp-podtytul">${esc(d.podtytul)}</p>` : ''}
      <table class="kpw" style="--kol:${kol}"><thead><tr><td></td>${d.wiersze.map(w => `<th scope="col">${esc(w.nazwa)}${w.uwaga ? `<small>${esc(w.uwaga)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>
      ${d.strony.map((s, i) => `<tr style="--s:${esc(s.kolor)}"><th scope="row">${s.flaga ? `<img src="${esc(s.flaga)}" alt="">` : '<span class="kpr-bez-flagi"></span>'}<b>${esc(s.nazwa)}</b></th>${d.wiersze.map(w => `<td><span>${esc(w.w[i]?.tekst ?? '–')}</span><div><i class="kpr-max"></i><i class="kpr-min"></i></div></td>`).join('')}</tr>`).join('')}</tbody></table>
      ${d.zrodlo ? `<p class="kpr-zrodlo">${esc(d.zrodlo)}</p>` : ''}`;
    plansze.append(el);
    requestAnimationFrame(() => el.classList.add('widoczna'));
    const skale = d.wiersze.map(w => Math.max(...w.w.map(v => v?.max ?? 0)) || 1), wiersze = [...el.querySelectorAll('tbody tr')], ms = 900 + wiersze.length * 280;
    try {
      wejscieSceny(k);
      await animuj(ms, t => wiersze.forEach((tr, i) => {
        const u = Math.max(0, Math.min(1, (t * ms - 200 - i * 280) / 700)), e = 1 - (1 - u) ** 3;
        tr.classList.toggle('widoczny', t * ms > i * 280);
        [...tr.querySelectorAll('td')].forEach((td, j) => {
          const v = d.wiersze[j].w[i];
          td.querySelector('.kpr-min').style.width = `${((v?.min ?? 0) / skale[j]) * 100 * e}%`;
          td.querySelector('.kpr-max').style.width = `${((v?.max ?? 0) / skale[j]) * 100 * e}%`;
        });
      }), false);
      await poczekajSceny(Math.max(0, msSceny(k, 'porownanie') - ms));
    } finally { el.classList.remove('widoczna'); el.classList.add('znika'); setTimeout(() => el.remove(), 600); }
  }
  async function krokPorownanie(k) {
    const pok = pokolenie;
    let d;
    try { d = await danePorownania(k); } catch (e) { pokazBlad(`Porównanie: ${e.message}`); return; }
    sprawdz(pok);
    if (d.strony.length > 2) return krokWieluStron(k, d);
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
      wejscieSceny(k);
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
      await poczekajSceny(Math.max(0, msSceny(k, 'porownanie') - (pasy.length * krok + wzrost + 300)));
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
  /**
   * Zdjęcie albo galeria: "pokaz": "plansza" (domyślnie) albo "mapa" (ramka przy miejscu "gdzie"). Kolejne zdjęcia galerii
   * wchodzą na to samo miejsce; najazd, zaznaczone zdanie i powolne przybliżanie to animacje CSS (pauza kroniki je zatrzymuje).
   */
  async function krokZdjecia(k) {
    const pok = pokolenie;
    const czasy = czasyZdjec(k, scen?.czasAuto), calosc = msSceny(k, 'zdjecie'), suma = czasy.reduce((a, b) => a + b, 0) || 1;
    const lista = (await Promise.all(zdjeciaKroku(k).map(async (z, n) => ({ z, ms: calosc * czasy[n] / suma, adres: await adresMedia(z.plik).catch(() => null) }))));
    sprawdz(pok);
    for (const b of lista.filter(x => !x.adres)) pokazBlad(`Nie znaleziono pliku „${b.z.plik}”`);
    const zdjecia = lista.filter(x => x.adres);
    if (!zdjecia.length) return;
    const html = `<div class="km-stos">${zdjecia.map(x => htmlZdjecia(x.z, x.adres)).join('')}</div>${kropkiGalerii(zdjecia.length)}`;
    let el, znacznik = null;
    if (k.pokaz === 'mapa' && punkt(k.gdzie)) {
      znacznik = dodaj(L.marker(L.latLng(+k.gdzie[0], +k.gdzie[1]), { pane: 'kronikaDymki', interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html: `<div class="kronika-media-mapa">${html}</div>` }) }));
      el = znacznik.getElement()?.querySelector('.kronika-media-mapa');
    } else {
      el = document.createElement('div');
      el.className = 'kronika-plansza kronika-media';
      el.innerHTML = html;
      plansze.append(el);
    }
    if (!el) return;
    const figury = [...el.querySelectorAll('.km-figura')], kropki = [...el.querySelectorAll('.km-kropki i')];
    const pokaz = n => {
      const { z, ms, adres } = zdjecia[n], okno = figury[n].querySelector('.km-okno');
      figury.forEach((f, i) => f.classList.toggle('jest', i === n));
      kropki.forEach((f, i) => f.classList.toggle('jest', i === n));
      figury[n].style.setProperty('--czas', `${Math.round(ms / predkosc)}ms`);
      if (prostokat(z)) ustawDokument(okno, prostokat(z));
      if (okno.dataset.ruch) okno.classList.add(okno.dataset.ruch);
      const kl = String(++nrOpisu);
      opisy.set(kl, { typ: 'zdjecie', nazwa: z.tytul || k.tytul || 'Zdjęcie', opis: [z.cytat && `„${z.cytat}”`, z.podpis].filter(Boolean).join('\n\n'), zrodloInformacji: z.zrodlo ?? '', link: z.link, obraz: adres, kolor: '#efc686' });
      el.dataset.kronika = kl;
    };
    try {
      // wielkość ramki jest znana dopiero po wczytaniu zdjęć (najdłużej 4 s)
      await Promise.race([Promise.all(figury.map(f => f.querySelector('img').decode().catch(() => {}))), new Promise(ok => setTimeout(ok, 4000))]);
      sprawdz(pok);
      if (znacznik) {                      // nad miejscem, a gdy tam się nie mieści – pod nim (tam, gdzie jest więcej luzu)
        const y = mapa.latLngToContainerPoint(znacznik.getLatLng()).y, nad = y - czasMapy.gora() - 24, pod = mapa.getSize().y - y - 24;
        el.classList.toggle('pod', el.offsetHeight > nad && pod > nad);
        if (Math.max(nad, pod) < el.offsetHeight) el.style.setProperty('--ramka', `${Math.max(90, 210 - (el.offsetHeight - Math.max(nad, pod)))}px`);
        pilnujRamki(znacznik, el);
      }
      pokaz(0);
      requestAnimationFrame(() => el.classList.add('widoczna'));
      wejscieSceny(k);
      for (let n = 0; n < zdjecia.length; n++) {
        if (n) pokaz(n);
        await (n < zdjecia.length - 1 ? poczekaj(zdjecia[n].ms) : poczekajSceny(zdjecia[n].ms));
      }
    } finally {
      el.classList.remove('widoczna');
      el.classList.add('znika');
      setTimeout(() => { if (znacznik) grupa.removeLayer(znacznik); else el.remove(); }, 600);
    }
  }
  /**
   * Film: "pokaz": "plansza" (domyślnie – duża plansza na środku) albo "mapa"
   * (ramka przy miejscu "gdzie"). Film gra tylko, gdy kronika gra (pauza = pauza filmu); "od" / "do" – fragment w sekundach,
   * "dzwiek": false – bez dźwięku. Czas sceny filmu = długość (fragmentu) filmu, chyba że podano "czas".
   */
  async function krokMedia(k) {
    const pok = pokolenie;
    const adres = await adresMedia(k.plik).catch(() => null);
    sprawdz(pok);
    if (!adres) { pokazBlad(`Nie znaleziono pliku „${k.plik}”`); return; }
    const od = Math.max(0, Number(k.od) || 0), doS = Number(k.do) > od ? Number(k.do) : null;
    const media = document.createElement('video');
    media.preload = 'auto';
    media.playsInline = true;
    media.muted = k.dzwiek === false;
    media.src = adres;
    await metadane(media);
    sprawdz(pok);
    if (od) media.currentTime = od;
    const dl = (doS ?? media.duration) - od;
    const ms = Number(k.czas) > 0 ? msSceny(k, 'film') : (Number.isFinite(dl) && dl > 0 ? dl : DOMYSLNE.film) * 1000;
    media.className = 'km-plik';
    const naMapie = k.pokaz === 'mapa' && punkt(k.gdzie);
    const html = `<figure class="km-figura km-film"><div class="km-okno"></div>${podpisZdjecia(k)}</figure>`;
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
    if (znacznik) pilnujRamki(znacznik, el);
    const opis = { typ: k.typ, nazwa: k.tytul || 'Film', opis: k.podpis ?? '', zrodloInformacji: k.zrodlo ?? '', link: k.link, kolor: '#efc686' };
    { const kl = String(++nrOpisu); opisy.set(kl, opis); el.dataset.kronika = kl; }
    requestAnimationFrame(() => el.classList.add('widoczna'));
    // film gra razem z zegarem kroniki: pauza kroniki = pauza filmu
    let probuje = false, przyciszona = false;
    const synchro = () => {
      if (media.playbackRate !== predkosc) media.playbackRate = predkosc;
      if (biegnie && media.paused && !media.ended && !probuje && !(doS && media.currentTime >= doS)) {
        probuje = true;
        media.play().catch(() => { if (!media.muted) { media.muted = true; return media.play(); } }).catch(() => {}).finally(() => { probuje = false; });
      } else if ((!biegnie || (doS && media.currentTime >= doS)) && !media.paused) media.pause();
      const dzwiek = !media.muted && !media.paused;
      if (dzwiek !== przyciszona) { przyciszona = dzwiek; muzyka.film(dzwiek); }
    };
    klatki.add(synchro);
    wejscieSceny(k);
    try { await poczekaj(ms); }
    finally {
      klatki.delete(synchro);
      media.pause();
      if (przyciszona) muzyka.film(false);
      el.classList.remove('widoczna');
      el.classList.add('znika');
      setTimeout(() => { if (znacznik) grupa.removeLayer(znacznik); else el.remove(); media.removeAttribute('src'); media.load(); }, 600);
    }
  }

  /**
   * Archiwalne nagranie głosu: plansza z tytułem, zdjęciem ("obraz") albo falą dźwięku i napisami pod spodem.
   * "od" / "do" – fragment w sekundach; "napisy": [{ "od": sekunda od początku fragmentu, "tekst": "…" }].
   */
  async function krokNagranie(k) {
    const pok = pokolenie;
    const adres = await adresMedia(k.plik).catch(() => null);
    const obraz = k.obraz ? await adresMedia(k.obraz).catch(() => null) : null;
    sprawdz(pok);
    if (!adres) { pokazBlad(`Nie znaleziono nagrania „${k.plik}”`); return; }
    const a = new Audio();
    a.preload = 'auto';
    a.src = adres;
    await metadane(a);
    sprawdz(pok);
    const od = Math.max(0, Number(k.od) || 0), doS = Number(k.do) > od ? Number(k.do) : Number.isFinite(a.duration) ? a.duration : od + DOMYSLNE.nagranie;
    if (od) a.currentTime = od;
    const napisy = napisyNagrania(k);
    const el = document.createElement('div');
    el.className = 'kronika-plansza kronika-nagranie';
    el.innerHTML = `<figure class="km-figura">${obraz ? `<div class="km-okno"><img class="km-plik" src="${esc(obraz)}" alt=""></div>` : ''}
      <div class="kn-fala" aria-hidden="true">${Array.from({ length: 48 }, (_, i) => `<i style="--n:${i};--h:${(0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))).toFixed(2)}"></i>`).join('')}</div>
      <figcaption>${k.tytul ? `<b>${esc(k.tytul)}</b>` : ''}${k.podpis ? `<span>${esc(k.podpis)}</span>` : ''}</figcaption>
      <p class="kn-napis" aria-live="polite"></p>
      ${k.zrodlo ? `<small>${esc(k.zrodlo)}</small>` : ''}</figure>`;
    { const kl = String(++nrOpisu); opisy.set(kl, { typ: 'nagranie', nazwa: k.tytul || 'Nagranie', obraz, kolor: '#efc686', zrodloInformacji: k.zrodlo ?? '',
      opis: [k.podpis, napisy.map(n => n.tekst).join(' ')].filter(Boolean).join('\n\n') }); el.dataset.kronika = kl; }
    plansze.append(el);
    requestAnimationFrame(() => el.classList.add('widoczna'));
    const napis = el.querySelector('.kn-napis'), fala = [...el.querySelectorAll('.kn-fala i')];
    let probuje = false, teraz = -1;
    const synchro = () => {
      if (a.playbackRate !== predkosc) a.playbackRate = predkosc;
      const koniec = a.ended || a.currentTime >= doS;
      if (biegnie && a.paused && !koniec && !probuje) { probuje = true; a.play().catch(() => {}).finally(() => { probuje = false; }); }
      else if ((!biegnie || koniec) && !a.paused) a.pause();
      muzyka.film(!a.paused);
      const s = a.currentTime - od, u = s / (doS - od);
      fala.forEach((f, i) => f.classList.toggle('byla', i / fala.length <= u));
      const n = napisy.findLastIndex(x => x.od <= s + 0.05);
      if (n !== teraz) { teraz = n; napis.textContent = napisy[n]?.tekst ?? ''; }
    };
    if (k.efekt) dzwieki.efekt(k.efekt);
    klatki.add(synchro);
    try {
      // koniec = koniec fragmentu; gdy przeglądarka zablokuje dźwięk, scena i tak trwa tyle co nagranie (napisy da się przeczytać)
      const start = czas, ms = (doS - od) * 1000;
      while (czas - start < ms || (!a.paused && a.currentTime < doS && czas - start < ms + 3000)) {
        await poczekaj(100);
        if (a.paused && biegnie && a.currentTime <= od + 0.05) { const s = (czas - start) / 1000, n = napisy.findLastIndex(x => x.od <= s); if (n >= 0) napis.textContent = napisy[n].tekst; }
      }
      await poczekaj(600);
    } finally {
      klatki.delete(synchro);
      a.pause();
      muzyka.film(false);
      el.classList.remove('widoczna');
      el.classList.add('znika');
      setTimeout(() => { el.remove(); a.removeAttribute('src'); a.load(); }, 600);
    }
  }

  /** Napis: dymek w dowolnym miejscu; z "symbol" – także znacznik z symbolem (np. korona stolicy), który zostaje na mapie. */
  async function krokNapis(k, natychmiast) {
    const ll = L.latLng(+k.gdzie[0], +k.gdzie[1]);
    const z = k.symbol ? znak(ll, { symbol: k.symbol, kolor: k.kolor || '#efc686', rozmiar: k.rozmiar, nazwa: k.tytul, opis: k.tekst, typ: 'napis' }) : null;
    if (natychmiast) { z?.uspokoj(); return; }
    const d = k.dymek === false ? null : dymek(ll, { tytul: k.tytul, tekst: k.tekst, kolor: k.kolor, odstep: z ? z.px / 2 + 4 : 18, k, ms: msSceny(k, 'napis', ...tekstyKroku(k)) });
    wejscieSceny(k, null, !!k.symbol);
    const koniecEfektow = efekty.scena(k, ll, { kolor: k.kolor || '#efc686' });
    try { await poczekajSceny(msSceny(k, 'napis', ...tekstyKroku(k))); } finally { d?.zamknij(); z?.uspokoj(); koniecEfektow(); }
  }

  /**
   * Krok „linia”: granica albo linia planu rysowana na oczach widza ("pkt" od początku do końca). Zostaje na mapie do „Wyczyść”,
   * a z "plan": true (co by było, gdyby) jest przerywana, fioletowa i znika po swojej scenie. "grot": true – strzałka planowanego uderzenia.
   */
  async function krokLinia(k, natychmiast) {
    const pelny = { typ: 'linia', nazwa: k.tytul || (k.plan ? 'Plan' : 'Linia'), data: k.data, opis: k.opis ?? k.tekst, opisZrodla: k.zrodlo };
    const l = linia({ typ: 'ruch', pkt: k.pkt, kolor: k.kolor || (k.plan ? KOLOR_PLANU : '#ffffff'), grubosc: Number(k.grubosc) || 5, bezGrotu: !k.grot, obwodka: !k.grot, umocnienia: k.umocnienia, strona: k.strona,
      kreska: k.plan ? '9 10' : null }, pelny);
    if (!l) return;
    if (k.plan) planowe.push(...l.warstwy);
    if (natychmiast) { l.postep(1); return; }
    for (const w of l.warstwy) w.setOpacity ? w.setOpacity(0) : w.setStyle({ opacity: 0 });
    const pok = pokolenie;
    await kameraDla({ ...k, kamera: k.kamera ?? false }, L.latLngBounds(k.pkt));
    sprawdz(pok);
    for (const w of l.warstwy) w.setOpacity ? w.setOpacity(1) : w.setStyle({ opacity: w.options.weight > 17 ? 0 : 0.97 });
    const zTekstem = !!(k.tytul || k.tekst) && k.dymek !== false, ms = msSceny(k, 'linia', ...tekstyKroku(k));
    if (zTekstem) wejscieSceny(k);
    const koniecEfektow = efekty.scena(k, l.granice.getCenter(), { km: polowaKm(l.granice), kolor: l.kolor });
    const daty = datyTrasy(l, k), start = czas;
    const ekran = mapa.getSize(), miejsce = punkt(k.gdzie) ? L.latLng(k.gdzie) : l.granice.getCenter();
    const gdzie = ekran.x < 700 ? mapa.containerPointToLatLng([ekran.x / 2, ekran.y - 130]) : miejsce;      // na telefonie dymek stoi na dole, żeby nie uciekł poza ekran
    const d = zTekstem ? dymek(gdzie, { tytul: k.tytul, data: k.data || '', tekst: k.tekst, kolor: l.kolor, o: pelny, k, ms, odstep: 14 }) : null;
    try {
      await animuj(Math.max(400, Math.min(ms - 600, (Number(k.rysowanie) || 3.4) * 1000)), t => { l.postep(t); daty.postep(t); });
      await poczekajSceny(Math.max(0, ms - (czas - start)));
    } finally { d?.zamknij(); daty.zamknij(); koniecEfektow(); }
  }
  /** Tabliczka „Co by było, gdyby…” na czas sceny z planem (krok z "plan": true). */
  function tabliczkaPlanu(sc) {
    const k = sc.find(x => x.plan);
    if (!k) return () => {};
    const el = document.createElement('div');
    el.className = 'kronika-gdyby';
    el.innerHTML = `<b>${esc(k.planTytul || 'Co by było, gdyby…')}</b><span><i></i> ${esc(k.planPodpis || 'plan, który się nie spełnił')}</span>${k.zrodlo ? `<small>Źródło: ${esc(k.zrodlo)}</small>` : ''}`;
    plansze.append(el);
    requestAnimationFrame(() => el.classList.add('widoczna'));
    return () => {
      el.classList.remove('widoczna');
      setTimeout(() => el.remove(), 500);
      for (const w of planowe) { w.getElement?.()?.classList.add('kronika-znika'); setTimeout(() => grupa.removeLayer(w), 600); }
      planowe = [];
    };
  }
  async function krokPodwojny(k) {
    const r = rokKroniki ?? rok(), ms = msSceny(k, k.typ, ...tekstyKroku(k)), wejscie = () => wejscieSceny(k);
    if (k.typ === 'tymczasem') return podwojne.tymczasem(k, { rok: r, ms, wejscie });
    await lec(kameraNa(L.latLng(+k.srodek[0], +k.srodek[1]), +k.zoom - (mapa.getSize().x < 700 ? 0.9 : 0)), Number(k.lot ?? DOMYSLNE.lot));
    return podwojne.przedpo(k, { rok: r, ms, wejscie });
  }

  // ---------- nauka: pytanie, quiz, mini-gry, komentarz (etap 20) ----------
  const nauka = utworzNauke({ mapa, L, plansze: () => plansze, nazwa: () => nazwaWynikow });
  /** Widok gry: wszystkie miejsca mieszczą się nad tacką z nazwami. */
  function kadrGry(k) {
    const dol = Math.min(mapa.getSize().y * 0.55, 310), gora = 70, granice = L.latLngBounds(k.elementy.map(e => e.gdzie.map(Number)));
    const zoom = Math.min(+k.zoom, mapa.getBoundsZoom(granice, false, L.point(170, dol + gora + 60)));
    const p = mapa.project(granice.getCenter(), zoom).add([0, (dol - gora) / 2]);
    return kameraNa(mapa.unproject(p, zoom), zoom);
  }
  async function krokNauki(k) {
    if (!ustawienie('pytania') || nagrywa) return;
    const pok = pokolenie;
    let quiz = null;
    if (k.typ === 'quiz') { quiz = await pytaniaQuizu(k).catch(e => { pokazBlad(e.message); return null; }); sprawdz(pok); if (!quiz?.pytania.length) return; }
    if (k.typ === 'gra') { await lec(kadrGry(k), Number(k.lot ?? DOMYSLNE.lot)); document.body.classList.add('kronika-gra-na-mapie'); }
    wejscieSceny(k);
    let el = null;
    try {
      await naWidza(ok => { el = k.typ === 'quiz' ? nauka.quiz(k, quiz, ok) : nauka[k.typ](k, ok); interakcja = el; odswiezPasek(); });
      if (stan === 'pauza' || stan === 'pauza-auto') wznow(true);
    } finally {
      if (interakcja === el) interakcja = null;
      el?.sprzataj?.();
      document.body.classList.remove('kronika-gra-na-mapie');
      el?.classList.remove('widoczna');
      setTimeout(() => el?.remove(), 400);
      odswiezPasek();
    }
  }
  async function krokKomentarz(k) {
    const el = nauka.komentarz(k);
    slownik.oznacz(el);
    wejscieSceny(k);
    try { await poczekajSceny(msSceny(k, 'komentarz', ...tekstyKroku(k))); } finally { el.classList.remove('widoczna'); setTimeout(() => el.remove(), 500); }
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
    if (k.portret) { const pok = pokolenie; await adresMedia(k.portret).catch(() => null); sprawdz(pok); }
    switch (k.typ) {
      case 'kamera': case 'czekaj': case 'wyczysc': case 'rok': if (k.efekt) dzwieki.efekt(k.efekt);
    }
    switch (k.typ) {
      case 'kamera':
        if (Array.isArray(k.trasa)) return przelot(k);
        return lec(kameraNa(L.latLng(+k.srodek[0], +k.srodek[1]), +k.zoom), Number(k.lot ?? DOMYSLNE.lot));
      case 'obiekt': return krokObiekt(k, false);
      case 'napis': return krokNapis(k, false);
      case 'linia': return krokLinia(k, false);
      case 'przedpo': case 'tymczasem': return krokPodwojny(k);
      case 'plansza': return krokPlansza(k);
      case 'pytanie': case 'quiz': case 'gra': case 'kolejnosc': return krokNauki(k);
      case 'komentarz': return krokKomentarz(k);
      case 'porownanie': return krokPorownanie(k);
      case 'zdjecie': return krokZdjecia(k);
      case 'film': return krokMedia(k);
      case 'nagranie': return krokNagranie(k);
      case 'czekaj': { const koniecEfektow = efekty.scena(k, null); await poczekaj(msSceny(k, 'czekaj')); koniecEfektow(); return; }
      case 'wyczysc': wyczysc(false, k.zostawObszary === true); return poczekaj(400);
      case 'rok': return krokRok(k);
    }
  }

  /** Gdzie na mapie jest obiekt kroku: { granice, koniec? } – to samo miejsce, do którego leci kamera w czasie sceny. */
  async function miejsceKroku(k, r) {
    const o = await obiekt(k.id, r);
    if (!o) return null;
    if (o.pkt) {
      const p = podzielTrase(trasaKroku(o, k), k.podziel).at(-1);
      return p?.length ? { granice: L.latLngBounds(p), koniec: L.latLng(p.at(-1)[0], p.at(-1)[1]) } : null;
    }
    if (Number.isFinite(o.lat)) { const p = L.latLng(o.lat, o.lng); return { granice: L.latLngBounds([p, p]), koniec: p }; }
    if (o.typ !== 'obszar') return null;
    const w = await wielokatyObszaru(o, r);
    return w?.length ? { granice: L.polygon(w).getBounds() } : null;
  }

  /** Stan mapy przed sceną n (skok ⏮ ⏭): rok, narysowane obiekty i kamera bez animacji. */
  async function przygotujScene(n) {
    let r = scen.rok ?? rok(), tl = scen.tlo ?? r, kam = null, poKamerze = [], rysowane = [];
    for (const sc of scen.sceny.slice(0, n)) {
      for (const k of sc) {
        if (k.typ === 'rok') { r = +k.rok; tl = Number.isInteger(+k.tlo) && k.tlo != null ? +k.tlo : r; rysowane = []; }
        else if ((k.typ === 'napis' && k.symbol) || (k.typ === 'linia' && !k.plan)) rysowane.push(k);
        else if (k.typ === 'przedpo') { kam = { k }; poKamerze = []; }
        else if (k.typ === 'wyczysc') rysowane = k.zostawObszary === true ? rysowane.filter(x => x.typ === 'obiekt').map(x => ({ ...x, tylkoObszar: true })) : [];
        else if (k.typ === 'kamera') { kam = { k }; poKamerze = []; }
        else if (k.typ === 'obiekt') {
          rysowane.push(k);
          if (k.kamera === true || k.kamera === 'sledz') { kam = { k, obiekt: true, r }; poKamerze = []; } else poKamerze.push({ k, r });
        }
      }
    }
    const pok = pokolenie;
    rokKroniki = r;
    tloKroniki = tl;
    if (rok() !== tl) { await ustawRok(tl); sprawdz(pok); }
    for (const k of rysowane) await (k.typ === 'napis' ? krokNapis(k, true) : k.typ === 'linia' ? krokLinia(k, true) : krokObiekt(k, true));
    sprawdz(pok);
    if (['kamera', 'przedpo'].includes(kam?.k.typ)) {
      if (Array.isArray(kam.k.trasa)) {
        const z = Number.isFinite(+kam.k.zoom) ? +kam.k.zoom : Number.isFinite(+kam.k.zoomOd) ? +kam.k.zoomOd : mapa.getZoom();
        lotKamery(kameraNa(L.latLng(+kam.k.trasa.at(-1)[0], +kam.k.trasa.at(-1)[1]), z));
      } else lotKamery(kameraNa(L.latLng(+kam.k.srodek[0], +kam.k.srodek[1]), +kam.k.zoom));
    } else if (kam?.obiekt) {
      const m = await miejsceKroku(kam.k, kam.r);
      sprawdz(pok);
      if (m?.koniec && kam.k.kamera === 'sledz') lotKamery(kameraNa(m.koniec, Number.isFinite(+kam.k.zoom) ? +kam.k.zoom : mapa.getZoom()));
      else if (m) lotKamery(kameraGranice(m.granice, Number(kam.k.zoom) || 6));
    }
    // sceny bez własnej kamery też mogły ją przesunąć (kameraDla) – inaczej po skoku obiekt byłby poza ekranem
    const telefon = mapa.getSize().x < 700;
    for (const { k, r: rk } of poKamerze) {
      if (k.kamera === false && !telefon) continue;
      const m = await miejsceKroku(k, rk);
      sprawdz(pok);
      if (!m) continue;
      if (k.kamera === false) { if (!mapa.getBounds().contains(m.granice.getCenter())) lotKamery(kameraNa(m.granice.getCenter(), mapa.getZoom())); }
      else if (!mapa.getBounds().pad(-0.08).contains(m.granice)) lotKamery(kameraGranice(m.granice, Number(k.zoom) || 6));
    }
  }

  // ---------- wersja skrócona (etap 19): tylko sceny z "wazna": true ----------
  let skrot = false;
  const maSkrot = s => (s?.wazne.length ?? 0) >= MIN_SKROTU;
  const nastepna = i => (skrot ? scen.wazne.find(n => n > i) ?? scen.sceny.length : i + 1);
  const poprzednia = i => (skrot ? scen.wazne.filter(n => n < i).at(-1) ?? scen.wazne[0] : i - 1);
  const pierwsza = () => (skrot ? scen.wazne[0] : 0);
  const ostatniaScena = () => (skrot ? scen.wazne.at(-1) : scen.sceny.length - 1);
  /** Czas scen w sekundach (przybliżony – bez opisów obiektów mapy). */
  const czasScen = (s, numery) => numery.reduce((a, n) => a + Math.max(...s.sceny[n].map(k => czasZeZmiana(czasKroku(k, k.typ, s.czasAuto, ...tekstyKroku(k)) || Number(k.lot) || 1, s.zmianaCzasu))) + 0.8, 0);
  const minuty = s => `ok. ${Math.max(1, Math.round(s / 60))} min`;
  /** Pominięte sceny a…b-1: ich obiekty pojawiają się od razu, bez dymków i kamery; kamera dolatuje, gdy następna scena jej nie rusza. */
  async function dograj(a, b) {
    const pok = pokolenie;
    let kam = null;
    for (const k of scen.sceny.slice(a, b).flat()) {
      if (k.typ === 'rok') await krokRok(k);
      else if (k.typ === 'wyczysc') wyczysc(false, k.zostawObszary === true);
      else if (k.typ === 'obiekt') await krokObiekt(k, true);
      else if (k.typ === 'napis' && k.symbol) await krokNapis(k, true);
      else if (k.typ === 'linia' && !k.plan) await krokLinia(k, true);
      if (k.typ === 'kamera') kam = k;
      sprawdz(pok);
    }
    const swoja = scen.sceny[b].some(k => k.typ === 'kamera');
    poPominieciu = !swoja;
    if (!kam || swoja || !scen.sceny[b].some(k => (k.typ === 'obiekt' && k.kamera === false) || ['napis', 'linia', 'czekaj'].includes(k.typ) || k.pokaz === 'mapa')) return;
    const cel = Array.isArray(kam.trasa) ? kam.trasa.at(-1) : kam.srodek;
    await lec(kameraNa(L.latLng(+cel[0], +cel[1]), Number(kam.zoom) || mapa.getZoom()), 1.6);
    poPominieciu = false;
  }

  async function graj(od) {
    const pok = pokolenie;
    let byla = od;
    poPominieciu = false;
    try {
      for (indeks = od; indeks < scen.sceny.length; indeks = nastepna(indeks)) {
        if (skrot && indeks > od && indeks > byla + 1) await dograj(byla + 1, indeks);
        byla = indeks;
        odswiezPasek();
        zapiszPostep();
        ustawDzwiekSceny(indeks);
        efekty.ustawSnieg(padaWScenie(indeks));
        const zData = scen.sceny[indeks].find(k => k.kalendarz) ?? scen.sceny[indeks][0];
        czasMapy.scena(indeks, indeks === od, msSceny(zData, zData.typ, ...tekstyKroku(zData)) || 5000);
        const rusza = krokiFrontu[indeks]?.filter(x => x.pkt?.length > 1 && ruszaFront(x.o, x.k)).map(x => x.k.nr) ?? [];
        zajecie.scena();
        start_ = rusza.length > 1 ? { kroki: new Set(rusza), gotowe: new Set() } : null;
        front.scenaPlanu(indeks, dniSceny[indeks], { odRazu: indeks === od, rusza, kamera: scen.sceny[indeks].some(k => k.typ === 'obiekt'), ms: Math.max(...scen.sceny[indeks].map(k => msSceny(k, k.typ, ...tekstyKroku(k)) || 0), 2500) });
        const bezPlanu = tabliczkaPlanu(scen.sceny[indeks]);
        slownik.chowaj();
        pokazNotatke();
        klikniete = false;
        await Promise.all(scen.sceny[indeks].map(wykonaj));
        sprawdz(pok);
        if (lekcja() && !klikniete && scen.sceny[indeks].some(k => ['film', 'nagranie', 'przedpo', 'tymczasem', 'porownanie'].includes(k.typ))) { await czekajNaDalej(); sprawdz(pok); }
        poPominieciu = false;
        bezPlanu();
      }
      indeks = scen.sceny.length;
      zapiszPostep();
      dzwieki.stop(true);
      efekty.ustawSnieg(false);
      ustawStan('koniec');
    } catch (e) {
      if (e !== PRZERWANE) { console.error(e); pokazBlad(e.message ?? String(e)); ustawStan('pauza'); }
    }
  }

  // ---------- wznowienie oglądania (scena zapamiętana w przeglądarce) ----------
  let nazwaPostepu = null;                 // null = bez zapamiętywania (np. podgląd z edytora)
  const postepy = () => { try { return JSON.parse(pamiec(KLUCZ_POSTEPU)) ?? {}; } catch { return {}; } };
  function zapiszPostep() {
    if (!nazwaPostepu || !scen) return;
    const p = postepy();
    if (indeks >= scen.sceny.length) delete p[nazwaPostepu];             // obejrzana do końca – następnym razem od początku
    else if (indeks >= OD_SCENY) p[nazwaPostepu] = { scena: indeks, sceny: scen.sceny.length, kiedy: Date.now(), ...(skrot ? { skrot: true } : {}) };
    else return;                                                         // początek kroniki nie kasuje zapamiętanego miejsca
    pamiec(KLUCZ_POSTEPU, JSON.stringify(p));
  }
  let pytanie = null;                      // otwarte pytanie „Wznowić oglądanie?”: { el, koniec(wybor) }
  /**
   * Pyta, skąd zacząć i którą wersję → { scena, skrot } albo null (rezygnacja). Bez zapamiętanego miejsca i bez wersji skróconej:
   * od razu od początku.
   */
  function skadZaczac(s, nazwa) {
    pytanie?.koniec(null);
    const p = postepy()[nazwa];
    const wraca = !!p && p.sceny === s.sceny.length && p.scena >= OD_SCENY && p.scena < s.sceny.length;
    if (!wraca && !maSkrot(s)) return Promise.resolve({ scena: 0, skrot: false });
    const r = wraca && s.rozdzialy.filter(x => x.scena <= p.scena).at(-1);
    return new Promise(ok => {
      const wrocDo = document.activeElement;
      const el = document.createElement('div');
      el.className = 'kronika-pytanie';
      el.innerHTML = `<div class="kw-okno" role="dialog" aria-modal="true" aria-label="Wznowienie kroniki">
        <button type="button" class="kk-zamknij" data-kw="nie" title="Zamknij (Esc)" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
        <h2>${esc(s.tytul)}</h2>
        ${wraca ? `<p>Ostatnio: scena ${p.scena + 1} z ${s.sceny.length}${r ? ` – „${esc(r.nazwa)}”` : ''}</p>` : '<p>Którą wersję chcesz obejrzeć?</p>'}
        <div class="kw-przyciski">${wraca ? '<button type="button" class="kw-btn glowny" data-kw="dalej">▶ Oglądaj dalej</button>' : ''}
          <button type="button" class="kw-btn${wraca ? '' : ' glowny'}" data-kw="od-nowa">${wraca ? '↺ Od początku' : '▶ Cała kronika'}${maSkrot(s) ? `<small>${minuty(czasScen(s, s.sceny.map((_, i) => i)))}</small>` : ''}</button>
          ${maSkrot(s) ? `<button type="button" class="kw-btn" data-kw="skrot">▶ Wersja skrócona<small>${minuty(czasScen(s, s.wazne))}</small></button>` : ''}</div></div>`;
      const koniec = w => { pytanie = null; el.remove(); wrocDo?.focus?.({ preventScroll: true }); ok(w); };
      pytanie = { el, koniec };
      el.addEventListener('click', e => {
        const w = e.target.closest('[data-kw]')?.dataset.kw;
        if (w || e.target === el) koniec(w === 'dalej' ? { scena: p.scena, skrot: p.skrot === true && maSkrot(s) } : w === 'od-nowa' ? { scena: 0, skrot: false } : w === 'skrot' ? { scena: s.wazne[0], skrot: true } : null);
      });
      document.body.append(el);
      L.DomEvent.disableScrollPropagation(el);
      el.querySelector('.glowny').focus();
    });
  }
  /** Klawisze przy pytaniu: Tab, Enter i spacja działają na przyciskach, Esc zamyka; skróty mapy czekają. */
  function klawiszPytania(e) {
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); pytanie.koniec(null); return; }
    if (e.key === 'Tab') {                                               // fokus krąży po przyciskach pytania
      e.preventDefault();
      const b = [...pytanie.el.querySelectorAll('button')];
      b[(b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    } else if (!['Enter', ' '].includes(e.key) && !/^F\d+$/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault();
  }

  async function skocz(n) {
    if (!scen) return;
    n = Math.max(0, Math.min(scen.sceny.length - 1, n));
    pokolenie++;
    zatrzymajKamere();
    wyczysc(true);
    plansze.replaceChildren();
    const bylaPauza = stan === 'pauza';
    lektor.stop();
    dzwieki.stop();
    muzyka.film(false);
    ciszaDo = performance.now() + 1500;
    ustawStan('start');
    if (zDzwiekiem && !muzyka.gra()) muzyka.start(zrodloMuzyki ?? 'cisza');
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
    zamknijListy();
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
    if (stan === 'stop' || stan === 'koniec' || nagrywa) return;
    if (interakcja && !interakcja.isConnected) interakcja = null;
    if (interakcja && e.type !== 'wheel') { if (!e.target?.closest?.('.kronika-nauka')) pokazPasek(); return; }
    if (e.target?.closest?.('.kronika-notatka')) return;
    if (e.target?.closest?.('.kronika-pasek') || (e.type === 'pointerdown' && e.target?.closest?.('.kronika-os'))) return;
    if (e.type === 'pointerdown') zamknijListy();
    if (lekcja() && ['gra', 'powrot', 'start'].includes(stan)) { pokazPasek(); return; }        // prowadzący może swobodnie ruszać myszką i mapą
    if (e.type === 'pointermove') {
      const p = [e.clientX, e.clientY];
      const ruszyl = !pozycja || Math.hypot(p[0] - pozycja[0], p[1] - pozycja[1]) > 4;
      pozycja = p;
      if (!ruszyl) return;
    }
    // „kronika gra mimo ruchu myszki”: sam ruch tylko pokazuje pasek; przesuwanie mapy (wciśnięty przycisk) działa jak dawniej
    if (e.type === 'pointermove' && !e.buttons && ustawienie('mysz')) { pokazPasek(); return; }
    if (stan === 'pauza-auto') { ostatniRuch = performance.now(); pokazPasek(); return; }
    if (performance.now() < ciszaDo && e.type === 'pointermove') return;
    if (stan === 'gra' || stan === 'powrot' || stan === 'start') wstrzymaj(true);
  }
  for (const typ of ['pointermove', 'pointerdown', 'wheel', 'touchstart']) document.addEventListener(typ, aktywnosc, { capture: true, passive: true });

  // Telefon: szybkie machnięcie palcem w bok = następna / poprzednia scena; powolne przeciąganie przesuwa mapę jak dotąd.
  let palec = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    palec = e.touches.length === 1 && stan !== 'stop' && !e.target.closest?.('input, .kronika-notatka, .kna-gra, .kna-kolejnosc, .kronika-karta, .kronika-os, .kp-rozdzialy, .kronika-przedpo, .leaflet-control') ? { x: t.clientX, y: t.clientY, t: performance.now() } : null;
  }, { capture: true, passive: true });
  document.addEventListener('touchend', e => {
    const p = palec, t = e.changedTouches[0];
    palec = null;
    if (!p || !scen || stan === 'stop' || e.touches.length) return;
    const dx = t.clientX - p.x, dy = t.clientY - p.y;
    if (performance.now() - p.t > 450 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (dx < 0) { if (stan !== 'koniec' && indeks < ostatniaScena()) skocz(nastepna(indeks)); } else if (stan === 'koniec') skocz(ostatniaScena()); else if (indeks > pierwsza()) skocz(poprzednia(indeks));
  }, { capture: true, passive: true });

  /**
   * Klawiatura w czasie kroniki (także na ekranie końcowym): działają tylko spacja (pauza / wznów), ← i → (poprzednia /
   * następna scena) oraz Esc (zamyka kartę opisu). Skróty mapy, studia i przesuwanie mapy strzałkami są wyłączone.
   * Klawisze przeglądarki (F5, Ctrl+R, F12, Ctrl +/−…) działają dalej. Zwraca true, gdy kronika przejęła klawisz.
   */
  function klawisz(e) {
    if (pytanie) { klawiszPytania(e); return true; }
    if (stan === 'stop' || !scen) return false;
    e.stopImmediatePropagation();
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const przegladarka = /^F\d+$/.test(k) || (ctrl && ['r', 'R', '+', '-', '=', '0'].includes(k)) || (ctrl && e.shiftKey && /^[ijcIJC]$/.test(k));
    if (przegladarka || ['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return true;
    const el = e.target?.closest?.('.kronika-pasek input, .kronika-pasek button, .kronika-os button, .kronika-nauka button, .kronika-notatka button');
    if (el?.matches('input') && !['Escape', ' '].includes(k)) return true;     // suwak głośności: strzałki zmieniają głośność
    if ((k === ' ' || k === 'Enter' || k === 'Tab') && el?.matches('button')) return true;      // spacja / Enter na przycisku paska = klik, Tab = następny
    e.preventDefault();
    if (ctrl || e.altKey) return true;
    if (interakcja && /^[1-9]$/.test(k)) { interakcja.querySelector(`[data-odp="${k - 1}"]:not(:disabled)`)?.click(); return true; }
    if (interakcja && (k === ' ' || k === 'Enter')) { interakcja.querySelector('[data-nauka="dalej"]:not([hidden])')?.click(); return true; }
    if (k.toLowerCase() === 'n' && lekcja()) { zwinNotatke(); return true; }
    if (stan === 'gra' && naDalej.size && [' ', 'Enter', 'ArrowRight', 'PageDown'].includes(k) && !e.repeat) { dalejWLekcji(); return true; }
    if (k === 'PageUp' && lekcja() && indeks > pierwsza()) { skocz(poprzednia(indeks)); return true; }        // pilot do prezentacji
    if (k === ' ') { if (stan === 'pauza' || stan === 'pauza-auto') wznow(true); else wstrzymaj(false); }
    else if (k === 'Escape') { if (otwartaLista()) zamknijListy(); else if (karta && !karta.hidden) zamknijKarte(); }
    else if (k === 'ArrowLeft' && !e.repeat) { if (stan === 'koniec') skocz(ostatniaScena()); else if (indeks > pierwsza()) skocz(poprzednia(indeks)); }
    else if (k === 'ArrowRight' && !e.repeat) { if (stan !== 'koniec' && indeks < ostatniaScena()) skocz(nastepna(indeks)); }
    return true;
  }
  window.addEventListener('keydown', klawisz, true);       // okno, nie dokument: przed wszystkimi skrótami mapy i studia
  // W czasie kroniki klik w mapę nie otwiera okien mapy (państwa są tylko tłem); klik w obiekt kroniki – karta opisu.
  /** Obiekt kroniki przy podświetlonym elemencie: znacznik przed strzałką, strzałka przed obszarem (kronika-klik.js). */
  function wagaObiektu(el) {
    const cel = el.closest?.('[data-kronika]'), kl = cel?.dataset.kronika;
    if (kl == null || !kontener.contains(cel) || !opisy.has(kl)) return null;
    return { klucz: krokiObiektow.get(kl)?.nr ?? opisy.get(kl), ile: cel.matches('path.kronika-obszar') ? 3 : cel.matches('path, .kronika-grot') ? 1 : 0 };
  }
  const kolejkaKlikow = utworzKolejke(() => `${mapa.getZoom()}|${mapa.getCenter()}`);
  kontener.addEventListener('click', e => {
    if (podgladNaKlik && stan === 'stop') {
      if (mapa.dragging?.moved?.()) return;                       // przesuwanie mapy, nie klik
      if (e.target.closest?.('.leaflet-control, .leaflet-kronikaEd-pane')) return;      // przyciski mapy i uchwyty edytora
      const w = kolejkaKlikow(e.clientX, e.clientY, podKursorem(e.clientX, e.clientY, el => (krokiObiektow.has(el.closest?.('[data-kronika]')?.dataset.kronika) ? wagaObiektu(el) : null)));
      if (w) { e.stopPropagation(); e.preventDefault(); podgladNaKlik(w.klucz, w.ile); }
      return;
    }
    if (stan === 'stop' || e.target.closest?.('.leaflet-control')) return;
    e.stopPropagation();
    e.preventDefault();
    const slowo = e.target.closest?.('.ksl');
    if (slowo) { slownik.pokaz(slowo); return; }
    if (slownik.widoczny()) { slownik.chowaj(); return; }
    const el = podKursorem(e.clientX, e.clientY, wagaObiektu)[0]?.el.closest('[data-kronika]') ?? e.target.closest?.('[data-kronika]');
    if (el && opisy.has(el.dataset.kronika)) pokazKarte(opisy.get(el.dataset.kronika));
    else if (stan === 'gra' && !mapa.dragging?.moved?.()) dalejWLekcji();
  }, true);
  setInterval(() => {
    if (stan !== 'pauza-auto') return;
    if ((karta && !karta.hidden) || otwartaLista() || slownik.widoczny() || (!ustawienie('mysz') && czasMapy.podMysza())) ostatniRuch = performance.now();
    const zostalo = PO_BEZRUCHU - (performance.now() - ostatniRuch);
    if (zostalo <= 0) { wznow(); return; }
    const s = pasek?.querySelector('.kp-stan');
    if (s && performance.now() < komunikatDo) return;
    if (s) s.textContent = listaRozdzialow() ? 'Wstrzymano – wybierz rozdział albo zamknij listę' : listaGlosow() ? 'Wstrzymano – wybierz lektora albo zamknij listę' : otwarteMenu() ? 'Wstrzymano – wróci 5 s po zamknięciu ustawień' : karta && !karta.hidden ? 'Wstrzymano – wróci 5 s po zamknięciu opisu' : `Wstrzymano – wznowienie za ${Math.ceil(zostalo / 1000)} s`;
  }, 200);

  // ---------- notatki dla prowadzącego (tryb lekcji) ----------
  let notatka = null, oknoNotatek = null, notatkaZwinieta = pamiec('studio:kronika-notatka-zwinieta') === '1';
  const notatkiSceny = n => (scen?.sceny[n] ?? []).map(k => k.notatka).filter(Boolean).join('\n\n');
  const nazwaSceny = n => (scen?.sceny[n] ?? []).map(k => k.tytul || k.pytanie || wlasne.get(k.id)?.nazwa).find(Boolean) ?? '';
  function trescNotatki() {
    const t = notatkiSceny(indeks), nast = nazwaSceny(nastepna(indeks));
    return `<p class="kno-scena">${esc(T('Scena'))} ${indeks + 1} / ${scen.sceny.length}${nazwaSceny(indeks) ? ` · <b>${esc(nazwaSceny(indeks))}</b>` : ''}</p>
      <div class="kno-tekst">${t ? esc(t).replace(/\n/g, '<br>') : `<i>${esc(T('Do tej sceny nie ma notatki.'))}</i>`}</div>${nast ? `<p class="kno-dalej">${esc(T('Następna'))}: ${esc(nast)}</p>` : ''}`;
  }
  function pokazNotatke() {
    if (oknoNotatek?.closed) oknoNotatek = null;
    const widac = !!scen && stan !== 'stop' && lekcja();
    if (oknoNotatek && scen) { const d = oknoNotatek.document.querySelector('main'); if (d) d.innerHTML = trescNotatki(); }
    if (!widac || oknoNotatek) { if (notatka) notatka.hidden = true; return; }
    if (!notatka) {
      notatka = document.createElement('aside');
      notatka.className = 'kronika-notatka';
      notatka.setAttribute('aria-label', 'Notatki dla prowadzącego');
      document.body.append(notatka);
      L.DomEvent.disableScrollPropagation(notatka);
      notatka.addEventListener('click', e => {
        const a = e.target.closest('[data-notatka]')?.dataset.notatka;
        if (a === 'zwin') zwinNotatke(); else if (a === 'okno') otworzOknoNotatek();
      });
    }
    notatka.hidden = false;
    notatka.classList.toggle('zwinieta', notatkaZwinieta);
    notatka.innerHTML = `<div class="kno-glowa"><strong>${esc(T('Notatki'))}</strong><button type="button" data-notatka="okno" title="${esc(T('Osobne okno – na ekran, którego nie widzi klasa'))}">⧉</button><button type="button" data-notatka="zwin" title="${esc(T('Pokaż albo schowaj (N)'))}">${notatkaZwinieta ? '▴' : '▾'}</button></div>${notatkaZwinieta ? '' : trescNotatki()}`;
  }
  function zwinNotatke() { notatkaZwinieta = !notatkaZwinieta; pamiec('studio:kronika-notatka-zwinieta', notatkaZwinieta ? '1' : '0'); pokazNotatke(); }
  /** Notatki w osobnym oknie: na drugim ekranie, z przyciskami ← →. */
  function otworzOknoNotatek() {
    const w = window.open('', 'kronika-notatki', 'width=560,height=620');
    if (!w) { pokazBlad('Przeglądarka zablokowała nowe okno – zezwól na wyskakujące okna'); return; }
    oknoNotatek = w;
    w.document.title = 'Notatki dla prowadzącego';
    w.document.body.innerHTML = `<style>body{margin:0;padding:22px 26px;background:#0f2032;color:#eef3f8;font:20px/1.55 system-ui,sans-serif}b{color:#efc686}.kno-scena,.kno-dalej{color:#9fb3c4;font-size:15px}button{margin-right:8px;padding:10px 20px;border-radius:10px;border:1px solid #efc686;background:#17304a;color:#efc686;font:600 16px system-ui;cursor:pointer}</style><main></main><p><button data-r="-1">←</button><button data-r="1">→</button></p>`;
    w.document.addEventListener('click', e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === '1') { if (!(stan === 'gra' && dalejWLekcji()) && indeks < ostatniaScena()) skocz(nastepna(indeks)); } else if (r === '-1' && indeks > pierwsza()) skocz(poprzednia(indeks)); });
    w.document.addEventListener('keydown', e => klawisz(e));
    pokazNotatke();
  }

  // ---------- karta opisu (klik w obiekt kroniki) ----------
  /** Źródła opisu: zwykły tekst, a [tytuł](https://adres) staje się linkiem. */
  const zLinkami = t => String(t ?? '').split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/).map(c => {
    const m = c.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    return m ? `<a href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>` : esc(c);
  }).join('');
  function pokazKarte(o) {
    if (!['pauza', 'pauza-auto'].includes(stan) && stan !== 'koniec') wstrzymaj(true);
    const en = jezykTeraz() === 'en', krokEn = en ? scen?.sceny.flat().find(k => k.id != null && k.id === o.id && k.tytul && k.odcinek == null) : null;
    const lista = v => (en ? [].concat(v).flatMap(x => String(x).split(/,\s*/)).map(x => T(x)).join(', ') : Array.isArray(v) ? v.join(', ') : v);
    const akapity = String(o.opis ?? '').split(/\n\s*\n/).map(a => a.trim()).filter(Boolean).map(a => `<p>${esc(a).replace(/\n/g, '<br>')}</p>`).join('');
    const fakty = [['Data', o.data], ['Miejsce', o.miejsceRegion], ['Strona', o.strona && lista(o.strona)], ['Państwa', o.panstwa && lista(o.panstwa)],
      ['Zależność', o.zaleznyOd && `${o.zaleznyOd}${o.status ? ` – ${o.status}` : ''}`]].filter(([, v]) => v);
    karta.innerHTML = `
      <div class="kk-glowa" style="--k:${esc(o.kolor || '#efc686')}"><span class="kk-typ">${esc(NAZWY_TYPOW[o.typ] ?? 'Obiekt')}</span>
        <button type="button" class="kk-zamknij" title="Zamknij (Esc)" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
      <div class="kk-tresc">${o.obraz ? `<img class="kk-obraz" src="${esc(o.obraz)}" alt="">` : ''}<h2>${esc(krokEn?.tytul ?? o.nazwa ?? '')}</h2>
        ${fakty.length ? `<dl>${fakty.map(([n, v]) => `<dt>${esc(n)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${akapity ? (en ? `<p class="kk-pusto">The full description is available in Polish only.</p><div lang="pl">${akapity}</div>` : akapity) : o.wlasny ? '' : '<p class="kk-pusto">Brak opisu.</p>'}
        ${o.opisZrodla || o.opisUwagi ? `<details class="kk-zrodla"><summary>Źródła${o.opisUwagi ? ' i rozbieżności' : ''}</summary>${o.opisZrodla ? `<p>${zLinkami(o.opisZrodla)}</p>` : ''}${o.opisUwagi ? `<p><b>Rozbieżności:</b> ${zLinkami(o.opisUwagi)}</p>` : ''}</details>` : ''}
        ${o.zrodloInformacji && !/^(dokument|opisy)(-[a-z0-9]+)+$/.test(o.zrodloInformacji) /* bez etykiet technicznych, np. dokument-1939 */ ? `<p class="kk-zrodlo">Źródło: ${esc(o.zrodloInformacji)}${/^https:\/\//.test(o.link ?? '') ? ` · <a href="${esc(o.link)}" target="_blank" rel="noopener">strona pliku</a>` : ''}</p>` : ''}</div>`;
    karta.hidden = false;
    karta.scrollTop = 0;
    pokazPasek();
  }
  function zamknijKarte() { if (karta) { karta.hidden = true; ostatniRuch = performance.now(); } }

  // ---------- rozdziały, prędkość, link do sceny (przyciski na pasku) ----------
  let komunikatDo = 0;                     // chwilowy komunikat na pasku (np. „Skopiowano link”) – odliczanie go nie zasłania
  const listaRozdzialow = () => !!pasek && !pasek.querySelector('.kp-rozdzialy').hidden;
  const listaGlosow = () => !!pasek && !pasek.querySelector('.kp-glosy').hidden;
  /** Małe okienka nad paskiem: 'predkosc' (lista prędkości) i 'ustawienia' (⚙). */
  const otwarteMenu = () => pasek?.querySelector('.kp-menu:not([hidden])')?.dataset.menu ?? null;
  const otwartaLista = () => listaRozdzialow() || listaGlosow() || !!otwarteMenu();
  function zamknijListy() { pokazRozdzialy(false); pokazGlosy(false); pokazMenu(null); }
  function pokazMenu(ktore) {
    if (!pasek || otwarteMenu() === ktore) return;
    if (ktore) { pokazRozdzialy(false); pokazGlosy(false); }
    for (const m of pasek.querySelectorAll('.kp-menu')) {
      m.hidden = m.dataset.menu !== ktore;
      pasek.querySelector(`[data-kp="${m.dataset.menu}"]`).setAttribute('aria-expanded', String(!m.hidden));
    }
    ostatniRuch = performance.now();
    if (!ktore) return;
    rysujMenu();
    if (['gra', 'powrot', 'start'].includes(stan)) wstrzymaj(true);
  }
  const NA_TELEFONIE_W_MENU = ['predkosc', 'dzwiek', 'efekty', 'os', 'sepia', 'skrot', 'link', 'ekran'];      // na wąskim ekranie te przyciski są w ⚙
  function rysujMenu() {
    pasek.querySelector('[data-menu="predkosc"]').innerHTML = PREDKOSCI.map(p => `<button type="button" class="kp-rozdzial kp-tempo${p === predkosc ? ' teraz' : ''}" data-tempo="${p}" aria-pressed="${p === predkosc}"><span>${p === predkosc ? '✓' : ''}</span><b>${predkoscTekst(p)}</b><small>${p === 1 ? 'normalnie' : ''}</small></button>`).join('');
    pasek.querySelector('[data-menu="ustawienia"]').innerHTML = `${htmlUstawien()}<button type="button" class="ku-wiersz ku-karta" data-karta><span class="ku-tekst"><b>🖨 ${esc(T('Karta pracy'))}</b><small>${esc(T('Zadania do tej kroniki do wydrukowania, z kluczem odpowiedzi.'))}</small></span></button>
      <div class="ku-wiecej">${[...pasek.querySelectorAll(':scope > .kp-btn:not([hidden]), .kp-dzwiek > .kp-btn')].filter(b => NA_TELEFONIE_W_MENU.includes(b.dataset.kp)).map(b => `<button type="button" class="kp-btn${b.classList.contains('wyciszony') ? ' wyciszony' : ''}${b.classList.contains('aktywny') ? ' aktywny' : ''}" data-kp="${b.dataset.kp}">${b.innerHTML}<span>${esc(b.title.replace(/ \(.*| ?:.*$/g, ''))}</span></button>`).join('')}</div>`;
  }
  /** Lista lektora: wyłączony albo jeden z polskich głosów przeglądarki. */
  function pokazGlosy(pokaz) {
    if (!pasek) return;
    const l = pasek.querySelector('.kp-glosy');
    if (l.hidden === !pokaz) return;
    if (pokaz) { pokazRozdzialy(false); pokazMenu(null); }
    pasek.querySelector('[data-kp="lektor"]').setAttribute('aria-expanded', String(!!pokaz));
    l.hidden = !pokaz;
    ostatniRuch = performance.now();
    if (!pokaz) return;
    if (['gra', 'powrot', 'start'].includes(stan)) wstrzymaj(true);
    rysujGlosy();
  }
  function rysujGlosy() {
    const l = pasek.querySelector('.kp-glosy'), g = polskieGlosy(), w = lektor.wybor();
    const nagrania = jezykTeraz() === 'pl' && scen?.sceny.flat().some(k => k.lektor);
    const teraz = w && (g.some(x => x.name === w) ? w : g[0]?.name ?? 'auto');
    const poz = (v, nazwa, opis = '') => `<button type="button" class="kp-rozdzial kp-glos${teraz === v ? ' teraz' : ''}" data-glos="${esc(v)}" aria-pressed="${teraz === v}"><span>${teraz === v ? '✓' : ''}</span><b>${esc(nazwa)}</b><small>${esc(opis)}</small></button>`;
    l.innerHTML = poz('', 'Bez lektora') + g.map((x, i) => poz(x.name, nazwaGlosu(x), i ? '' : 'domyślny')).join('') + (!g.length && nagrania ? poz('auto', 'Nagrany lektor') : '') +
      (g.length ? '' : '<p>Ta przeglądarka nie ma polskiego głosu. Najwięcej głosów ma Microsoft Edge.</p>');
  }
  const rozdzialSceny = n => scen?.rozdzialy.filter(r => r.scena <= n).at(-1) ?? null;
  function pokazRozdzialy(pokaz) {
    if (!pasek) return;
    const l = pasek.querySelector('.kp-rozdzialy');
    if (l.hidden === !pokaz) return;
    pasek.querySelector('[data-kp="rozdzialy"]').setAttribute('aria-expanded', String(!!pokaz));
    l.hidden = !pokaz;
    ostatniRuch = performance.now();
    if (!pokaz) return;
    pokazGlosy(false);
    pokazMenu(null);
    if (['gra', 'powrot', 'start'].includes(stan)) wstrzymaj(true);     // widz wybiera – kronika czeka
    const teraz = rozdzialSceny(Math.min(indeks, scen.sceny.length - 1));
    let numer = 0;                          // wstęp i zakończenie nie mają numeru
    l.innerHTML = scen.rozdzialy.map((r, i) => {
      const nr = /^(wstęp|prolog|epilog|zakończenie)$/i.test(r.nazwa.trim()) ? '–' : ++numer;
      const doSceny = scen.rozdzialy[i + 1]?.scena ?? scen.sceny.length;
      return `<button type="button" class="kp-rozdzial${r === teraz ? ' teraz' : ''}" data-n="${r.scena}"${r === teraz ? ' aria-current="true"' : ''}><span>${nr}</span><b>${esc(r.nazwa)}</b><small>${doSceny > r.scena + 1 ? `${r.scena + 1}–${doSceny}` : doSceny}</small></button>`;
    }).join('');
    l.querySelector('.teraz')?.scrollIntoView({ block: 'nearest' });
  }
  function przelaczSkrot(wl = !skrot) {
    if (!maSkrot(scen)) return;
    skrot = wl;
    komunikat(skrot ? `Wersja skrócona: ${scen.wazne.length} najważniejszych scen` : 'Wszystkie sceny');
    odswiezPasek();
  }
  /** Oś wydarzeń po angielsku: te same daty, nazwy scen z tłumaczenia. */
  const nazwyDat = (daty, s) => (jezykTeraz() !== 'en' ? daty : daty.map((d, i) => {
    if (!d?.nazwa) return d;
    const k = s.sceny[i]?.find(x => x.nr === d.nr) ?? s.sceny[i]?.[0];
    return { ...d, nazwa: k?.tytul || s.wlasne.find(o => o.id === k?.id)?.nazwa || (k?.autor ? `Quote: ${k.autor}` : '') || d.nazwa };
  }));
  /** Przełącza kronikę na angielski albo polski w miejscu – od początku bieżącej sceny. */
  function przelaczJezyk() {
    if (!scen || !maAngielski(surowe)) return;
    const byl = jezykTeraz(), nowy = byl === 'en' ? 'pl' : 'en';
    ustawJezyk(nowy, true);
    const s = przygotujScenariusz(wJezyku(surowe));
    if (s.bledy.length) { ustawJezyk(byl, true); pokazBlad(s.bledy[0]); return; }
    s.frontZrodla = scen.frontZrodla;
    s.liczbyZrodla = scen.liczbyZrodla;
    zamknijListy();
    zamknijKarte();
    scen = s;
    wlasne = new Map(s.wlasne.map(o => [o.id, o]));
    slownik.ustaw(s.slownik);
    slownik.chowaj();
    kluczPaska = String(performance.now());
    tlumaczEkran();
    if (dniOsi && (s.kalendarz || s.os)) czasMapy.start(nazwyDat(dniOsi, s), s, s.sceny);
    odswiezPasek();
    komunikat(nowy === 'en' ? 'English version' : 'Wersja polska');
    skocz(Math.min(indeks, s.sceny.length - 1));
  }
  function zmienPredkosc(p) {
    if (!PREDKOSCI.includes(p)) return;
    predkosc = p;
    pamiec(KLUCZ_PREDKOSCI, String(predkosc));
    lektor.tempo(predkosc);
    odswiezPasek();
  }
  function komunikat(t) {
    komunikatDo = performance.now() + 2500;
    const s = pasek?.querySelector('.kp-stan');
    if (s) s.textContent = t;
    setTimeout(() => { if (performance.now() >= komunikatDo) odswiezPasek(); }, 2600);
  }
  function kopiujLink() {
    const n = Math.min(indeks + 1, scen.sceny.length), adres = linkSceny?.(n);
    if (!adres) return;
    const recznie = () => prompt(`Link do sceny ${n}:`, adres);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(adres).then(() => komunikat(`Skopiowano link do sceny ${n}`), recznie); else recznie();
  }

  // ---------- pasek sterowania ----------
  const IKONA = {
    ustawienia: 'M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4ZM19 12c0-.5 0-1-.1-1.4l2-1.5-2-3.4-2.4 1a7 7 0 0 0-2.4-1.4L13.7 2.8h-3.4L9.9 5.3a7 7 0 0 0-2.4 1.4l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2.8l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 2.4 1.4l.4 2.5h3.4l.4-2.5a7 7 0 0 0 2.4-1.4l2.4 1 2-3.4-2-1.5c.1-.4.1-.9.1-1.4Z',
    skrot: 'M4 6h16M4 12h6M4 18h6M14 12h6M17 9l3 3-3 3',
    os: 'M3 14h18M6 11v6M12 11v6M18 11v6M9 5h6l-3 4Z',
    sepia: 'M4 5h16v14H4Z M4 16l4.5-5 4 4.5 2.5-2.5 5 5 M15.5 9.2h.01',
    efekty: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z M10 21h4 M2.5 9a8 8 0 0 1 2.3-4.6 M21.5 9a8 8 0 0 0-2.3-4.6',
    lektor: 'M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6',
    rozdzialy: 'M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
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
        <div class="kp-gora"><strong class="kp-tytul"></strong><span class="kp-rozdzial-teraz"></span><span class="kp-licznik"></span></div>
        <div class="kp-stan" aria-live="polite"></div>
      </div>
      <button type="button" class="kp-btn kp-maly" data-kp="rozdzialy" title="Rozdziały" aria-expanded="false">${ikona('rozdzialy', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="os" hidden>${ikona('os', true)}</button>
      <button type="button" class="kp-btn kp-maly kp-jezyk" data-kp="jezyk" hidden></button>
      <button type="button" class="kp-btn kp-maly" data-kp="skrot" hidden>${ikona('skrot', true)}</button>
      <button type="button" class="kp-btn kp-maly kp-predkosc" data-kp="predkosc" aria-expanded="false"></button>
      <div class="kp-dzwiek"><button type="button" class="kp-btn kp-maly" data-kp="dzwiek" title="Wycisz muzykę">${ikona('glosnik', true)}</button>
        <input type="range" class="kp-glosnosc" min="0" max="1" step="0.05" aria-label="Głośność muzyki" title="Głośność muzyki"></div>
      <button type="button" class="kp-btn kp-maly" data-kp="efekty">${ikona('efekty', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="lektor" aria-expanded="false">${ikona('lektor', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="sepia" hidden>${ikona('sepia', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="ustawienia" title="Ustawienia kroniki" aria-expanded="false">${ikona('ustawienia', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="link" title="Kopiuj link do tej sceny">${ikona('link', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="ekran" title="Pełny ekran">${ikona('ekran', true)}</button>
      <button type="button" class="kp-btn kp-maly" data-kp="zamknij" title="Zakończ kronikę">${ikona('zamknij', true)}</button>
      <div class="kp-postep" title="Kliknij, żeby przejść do sceny"></div>
      <div class="kp-rozdzialy" role="group" aria-label="Rozdziały kroniki" hidden></div>
      <div class="kp-rozdzialy kp-glosy" role="group" aria-label="Lektor" hidden></div>
      <div class="kp-rozdzialy kp-menu" data-menu="predkosc" role="group" aria-label="Prędkość" hidden></div>
      <div class="kp-rozdzialy kp-menu" data-menu="ustawienia" role="group" aria-label="Ustawienia kroniki" hidden></div>`;
    document.body.append(pasek);
    L.DomEvent.disableClickPropagation(pasek);
    L.DomEvent.disableScrollPropagation(pasek);
    pasek.addEventListener('click', e => {
      const b = e.target.closest('[data-kp]');
      if (b) {
        const a = b.dataset.kp;
        if (a === 'gra') {
          if (stan === 'koniec') skocz(pierwsza());
          else if (stan === 'pauza' || stan === 'pauza-auto') wznow(true);
          else wstrzymaj(false);
        } else if (a === 'wstecz') skocz(stan === 'koniec' ? ostatniaScena() : poprzednia(indeks));
        else if (a === 'dalej') { if (stan === 'gra' && dalejWLekcji()) return; if (indeks < ostatniaScena()) skocz(nastepna(indeks)); }
        else if (a === 'skrot') przelaczSkrot();
        else if (a === 'jezyk') przelaczJezyk();
        else if (a === 'ekran') pelnyEkran();
        else if (a === 'dzwiek') muzyka.wycisz();
        else if (a === 'efekty') { muzyka.ustawEfekty(!muzyka.efektyWlaczone()); if (!muzyka.efektyWlaczone()) dzwieki.stop(true); else if (scen) ustawDzwiekSceny(Math.min(indeks, scen.sceny.length - 1)); }
        else if (a === 'lektor') pokazGlosy(!listaGlosow());
        else if (a === 'rozdzialy') pokazRozdzialy(!listaRozdzialow());
        else if (a === 'predkosc' || a === 'ustawienia') pokazMenu(otwarteMenu() === a ? null : a);
        else if (a === 'link') kopiujLink();
        else if (a === 'sepia') { ustawSepie(!document.body.classList.contains('kronika-sepia')); komunikat(document.body.classList.contains('kronika-sepia') ? 'Zdjęcia w sepii' : 'Zdjęcia bez sepii'); }
        else if (a === 'os') { komunikat(czasMapy.przelaczOs() ? 'Oś wydarzeń włączona' : 'Oś wydarzeń ukryta'); odswiezPasek(); }
        else if (a === 'zamknij') zakoncz();
        if (b.closest('.ku-wiecej') && otwarteMenu() === 'ustawienia') rysujMenu();
        return;
      }
      const t = e.target.closest('.kp-tempo');
      if (t) { zmienPredkosc(+t.dataset.tempo); pokazMenu(null); komunikat(`Prędkość ${predkoscTekst(predkosc)}`); return; }
      if (e.target.closest('[data-karta]')) { drukujKarte(surowe, { mapa, L }).catch(b => pokazBlad(b.message)); return; }
      if (e.target.closest('.kp-menu')) { klikUstawien(e); return; }
      const s = e.target.closest('.kp-scena, .kp-rozdzial');
      const g = e.target.closest('.kp-glos');
      if (g) { lektor.ustaw(g.dataset.glos); rysujGlosy(); komunikat(lektor.wlaczony() ? 'Lektor włączony – od następnej sceny' : 'Lektor wyłączony'); return; }
      if (s) { zamknijListy(); skocz(+s.dataset.n); }
    });
    plansze = document.createElement('div');
    plansze.className = 'kronika-plansze';
    document.body.append(plansze);
    plansze.addEventListener('click', e => {
      if (e.target.closest('[data-nastepna]')) { e.stopPropagation(); const n = kolejna; if (n) { zakoncz(); n.uruchom(); } }
    });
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
  /** Sepia: brązowy odcień wszystkich zdjęć i portretów; wybór widza jest zapamiętany. */
  function ustawSepie(wl, zapamietaj = true) {
    document.body.classList.toggle('kronika-sepia', wl);
    if (zapamietaj) pamiec(KLUCZ_SEPII, wl ? '1' : '0');
    const b = pasek?.querySelector('[data-kp="sepia"]');
    if (!b) return;
    b.hidden = !scen || !maZdjecia(scen.sceny.flat());
    b.title = wl ? 'Sepia: włączona (kliknij, żeby wyłączyć)' : 'Sepia: stary, brązowy odcień zdjęć';
    b.classList.toggle('aktywny', wl);
    b.setAttribute('aria-pressed', String(wl));
  }
  function odswiezDzwiek() {
    if (!pasek) return;
    const b = pasek.querySelector('[data-kp="dzwiek"]');
    const cicho = muzyka.wyciszona() || muzyka.glosnosc() === 0;
    b.innerHTML = ikona(cicho ? 'cisza' : 'glosnik', true);
    b.title = cicho ? 'Włącz muzykę' : 'Wycisz muzykę';
    b.classList.toggle('wyciszony', cicho);
    pasek.querySelector('.kp-glosnosc').value = muzyka.wyciszona() ? 0 : muzyka.glosnosc();
    pasek.querySelector('.kp-dzwiek').hidden = !zDzwiekiem;
    const ef = pasek.querySelector('[data-kp="efekty"]'), le = pasek.querySelector('[data-kp="lektor"]');
    ef.hidden = !scen || !(scen.dzwiekSymboli || scen.sceny.flat().some(k => k.efekt || k.odglosy));
    ef.title = muzyka.efektyWlaczone() ? 'Wyłącz efekty dźwiękowe' : 'Włącz efekty dźwiękowe';
    ef.classList.toggle('wyciszony', !muzyka.efektyWlaczone());
    ef.setAttribute('aria-pressed', String(muzyka.efektyWlaczone()));
    le.title = lektor.wlaczony() ? 'Lektor: włączony (kliknij, żeby zmienić głos albo wyłączyć)' : 'Lektor: wyłączony (kliknij, żeby wybrać głos)';
    le.classList.toggle('aktywny', lektor.wlaczony());
    if (listaGlosow()) rysujGlosy();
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
    if (postep.dataset.kronika !== kluczPaska) {                         // nowa kronika: odcinki scen, przerwy na początku rozdziałów
      postep.dataset.kronika = kluczPaska;
      const poczatki = new Set(scen.rozdzialy.map(r => r.scena));
      postep.innerHTML = scen.sceny.map((sc, i) => {
        const r = rozdzialSceny(i);
        return `<button type="button" class="kp-scena${i && poczatki.has(i) ? ' poczatek' : ''}" data-n="${i}" title="Scena ${i + 1}${r ? ` · ${esc(r.nazwa)}` : ''}"></button>`;
      }).join('');
    }
    pasek.querySelector('.kp-rozdzial-teraz').textContent = stan === 'koniec' ? '' : rozdzialSceny(indeks)?.nazwa ?? '';
    pasek.querySelector('[data-kp="rozdzialy"]').hidden = !scen.rozdzialy.length;
    pasek.querySelector('[data-kp="link"]').hidden = !linkSceny;
    const os = pasek.querySelector('[data-kp="os"]');
    os.hidden = !czasMapy.maOs();
    os.title = czasMapy.osWlaczona() ? 'Ukryj oś wydarzeń' : 'Pokaż oś wydarzeń';
    os.classList.toggle('wyciszony', !czasMapy.osWlaczona());
    os.setAttribute('aria-pressed', String(czasMapy.osWlaczona()));
    const pr = pasek.querySelector('[data-kp="predkosc"]');
    pr.textContent = predkoscTekst(predkosc);
    pr.title = `Prędkość: ${predkoscTekst(predkosc)} (kliknij, żeby zmienić)`;
    [...postep.children].forEach((b, i) => { b.classList.toggle('byla', i < indeks || stan === 'koniec'); b.classList.toggle('teraz', i === indeks && stan !== 'koniec'); });
    const gra = pasek.querySelector('[data-kp="gra"]');
    const czekaNaKlik = stan === 'gra' && (naDalej.size > 0 || !!interakcja);
    pasek.classList.toggle('czeka', czekaNaKlik);
    const wstrzymana = stan === 'pauza' || stan === 'pauza-auto' || stan === 'koniec';
    gra.innerHTML = stan === 'koniec' ? ikona('od', true) : ikona(wstrzymana ? 'gra' : 'pauza');
    gra.title = stan === 'koniec' ? 'Od początku' : wstrzymana ? 'Odtwórz (spacja)' : 'Wstrzymaj (spacja)';
    pasek.querySelector('[data-kp="wstecz"]').disabled = indeks <= pierwsza() && stan !== 'koniec';
    pasek.querySelector('[data-kp="dalej"]').disabled = indeks >= ostatniaScena() || stan === 'koniec';
    const jz = pasek.querySelector('[data-kp="jezyk"]'), en = jezykTeraz() === 'en';
    jz.hidden = !maAngielski(surowe);
    jz.textContent = en ? 'PL' : 'EN';
    jz.title = en ? 'Wersja polska (Polish version)' : 'English version (wersja angielska)';
    const sk = pasek.querySelector('[data-kp="skrot"]');
    sk.hidden = !maSkrot(scen);
    sk.classList.toggle('aktywny', skrot);
    sk.setAttribute('aria-pressed', String(skrot));
    sk.title = skrot ? 'Wersja skrócona (kliknij, żeby oglądać wszystkie sceny)' : `Wersja skrócona: ${scen.wazne.length} najważniejszych scen, ${minuty(czasScen(scen, scen.wazne))}`;
    [...postep.children].forEach((b, i) => b.classList.toggle('pominieta', skrot && !scen.wazne.includes(i)));
    const ekran = pasek.querySelector('[data-kp="ekran"]');
    ekran.innerHTML = ikona(document.fullscreenElement ? 'ekranWyjdz' : 'ekran', true);
    ekran.title = document.fullscreenElement ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran';
    pasek.querySelector('.kp-stan').textContent = {
      start: 'Przygotowanie…', gra: interakcja ? 'Kronika czeka na odpowiedź' : naDalej.size ? 'Tryb lekcji: klik w mapę, spacja albo → – następna scena' : '', pauza: 'Wstrzymano – ▶ albo spacja, żeby wznowić', powrot: 'Powrót do kroniki…',
      'pauza-auto': 'Wstrzymano – wznowienie za 5 s', koniec: 'Koniec kroniki – ↺ od początku albo ✕'
    }[stan] ?? '';
    pasek.classList.toggle('wstrzymana', wstrzymana);
  }
  let kluczPaska = '';                     // zmienia się z każdym startem kroniki
  function pokazBlad(t) {
    const s = pasek?.querySelector('.kp-stan');
    if (s) { s.textContent = `⚠ ${t}`; s.classList.add('blad'); setTimeout(() => s.classList.remove('blad'), 4000); }
    console.warn('Kronika:', t);
  }

  function zakoncz() {
    pokolenie++;
    zatrzymajKamere();
    wyczysc();
    efekty.przerwij();
    podwojne.przerwij();
    interakcja = null;
    naDalej.clear();
    if (notatka) notatka.hidden = true;
    if (oknoNotatek && !oknoNotatek.closed) oknoNotatek.close();
    oknoNotatek = null;
    slownik.chowaj();
    front.koniec();
    liczby.koniec();
    dniSceny = [];
    plansze?.replaceChildren();
    zamknijKarte();
    zamknijListy();
    if (document.fullscreenElement) document.exitFullscreen?.();
    const r = rokKroniki;
    scen = null;
    kamera = null;
    rokKroniki = null;
    tloKroniki = null;
    zrodloMuzyki = null;
    czasMapy.koniec();
    efekty.koniecSniegu();
    lektor.stop();
    dzwieki.stop(true);
    muzyka.film(false);
    ustawStan('stop');
    dniOsi = null;
    nagrywa = false;
    document.body.classList.remove('kronika-film');
    ustawJezyk('pl');
    tlumaczEkran();
    if (r != null && rok() !== r) ustawRok(r);         // po kronice z innym tłem mapa wraca do roku kroniki
    cancelAnimationFrame(raf);
    raf = null;
  }

  zbudujPasek();

  // ---------- podgląd w edytorze: obiekty kroniki na mapie, bez odtwarzania ----------
  let podgladNaKlik = null, podpisPodgladu = null;
  let surowe = null;                       // kronika z pliku (karta pracy, zmiana języka)
  let dniOsi = null;                       // daty scen (liczone zawsze z wersji polskiej)
  const kluczKroku = k => (k.typ === 'napis' || k.typ === 'linia' ? `${k.typ}|${k.nr}` : JSON.stringify([k.id, k.odcinek ?? null, k.podziel ?? null, k.rodzajRuchu ?? null]));
  /** Kroki, które zostawiają coś na mapie: [{ k, r }] i rok tła. doKroku = null – cała kronika naraz; numer – stan mapy na koniec sceny z tym krokiem. */
  function krokiPodgladu(s, doKroku) {
    let r = s.rok ?? rok(), tlo = s.tlo ?? r, lista = [];
    const byly = new Set();
    const ostatniaScena = doKroku == null ? null : s.sceny.filter(sc => sc[0].nr <= doKroku).at(-1);
    for (const sc of s.sceny) {
      if (doKroku != null && sc[0].nr > doKroku) break;
      for (const k of sc) {
        if (k.typ === 'rok') {
          r = +k.rok;
          if (doKroku != null) { tlo = Number.isInteger(+k.tlo) && k.tlo != null ? +k.tlo : r; lista = []; }
        } else if (k.typ === 'wyczysc') {
          if (doKroku != null) lista = k.zostawObszary === true ? lista.filter(x => x.k.typ === 'obiekt').map(x => ({ ...x, k: { ...x.k, tylkoObszar: true } })) : [];
        } else if (k.typ === 'obiekt' || (k.typ === 'napis' && k.symbol) || (k.typ === 'linia' && (!k.plan || doKroku == null || sc === ostatniaScena))) {
          const kl = `${r}|${kluczKroku(k)}`;
          if (doKroku == null && byly.has(kl)) continue;                 // cała kronika: każdy obiekt raz
          byly.add(kl);
          lista.push({ k, r });
        }
      }
    }
    return { lista, tlo };
  }
  /** Przed pierwszym dniem ataku frontu nie widać; później nie znika, gdy opowieść wraca do wcześniejszej daty. */
  function odAtaku(dni, daty, przed) {
    let byl = false;
    return przed == null ? dni : dni.map((d, i) => {
      if (d && !byl && daty[i]?.od != null && daty[i].od <= przed) return { ...d, widac: false };
      if (d?.widac && d.do != null) byl = true;
      return d;
    });
  }
  /** Obiekty kolejnych scen: [[{ k, o, pkt – pokazana trasa, rok }]] (plan frontu). */
  async function obiektyScen(sceny, r) {
    const w = [];
    for (const sc of sceny) {
      const l = [];
      for (const k of sc) {
        if (k.typ === 'rok') r = +k.rok;
        const o = k.typ === 'obiekt' ? await Promise.resolve(obiekt(k.id, r)).catch(() => null) : null;
        if (o) l.push({ k, o, pkt: trasaKroku(o, k), rok: r });
      }
      w.push(l);
    }
    return w;
  }
  /** Front w podglądzie: stan z końca wybranej sceny (przy podglądzie całej kroniki – bez frontu). */
  let nrFrontu = 0;
  async function frontPodgladu(s, doKroku) {
    const nr = ++nrFrontu;
    if (!s.front || doKroku == null) { front.ustaw(null); return; }
    try {
      const daty = await datyScen(s.sceny, s.rok ?? rok(), obiekt), i = s.sceny.filter(sc => sc[0].nr <= doKroku).length - 1;
      await front.wczytaj(s.front);
      if (nr !== nrFrontu || podpisPodgladu == null) return;
      const dni = odAtaku(dniFrontu(s.sceny, daty, s.rok), daty, front.przedAtakiem()), kroki = await obiektyScen(s.sceny, s.rok ?? rok());
      if (nr !== nrFrontu || podpisPodgladu == null) return;
      front.zaplanuj(dni, kroki);
      front.ustawScene(i, dni[i]);
    } catch (e) { console.warn('Front w podglądzie:', e.message); }
  }
  function koniecPodgladu() {
    if (podpisPodgladu == null) return;
    nrFrontu++;
    front.koniec();
    pokolenie++;
    podpisPodgladu = podgladNaKlik = rysowanyKrok = null;
    krokiObiektow.clear();
    document.body.classList.remove('kronika-podglad');
    wyczysc(true);
    rokKroniki = null;
  }
  /** Rysuje obiekty kroniki zamiast obiektów mapy. dane = null – powrót do zwykłej mapy. naKlik(nr, ile) – numer kroku klikniętego obiektu i ile obiektów leży w tym miejscu. */
  async function podglad(dane, { doKroku = null, naKlik = () => {} } = {}) {
    if (stan !== 'stop' || scen) return;
    if (!dane) { koniecPodgladu(); return; }
    const s = przygotujScenariusz(dane), { lista, tlo } = krokiPodgladu(s, doKroku);
    podgladNaKlik = naKlik;
    frontPodgladu(s, doKroku);
    const podpis = JSON.stringify([tlo, lista.map(({ k, r }) => [r, kluczKroku(k), k.tylkoObszar, k.krycie, k.zeton, k.wzor, k.droga && k.daty, k.typ === 'napis' ? [k.gdzie, k.symbol, k.kolor, k.rozmiar] : k.typ === 'linia' ? [k.pkt, k.kolor, k.grot, k.plan, k.grubosc] : 0, k.czesci?.map(c => c.rodzajRuchu)]),
      s.wlasne.map(o => ({ ...o, opis: 0, opisZrodla: 0, opisUwagi: 0, nazwa: 0 }))]);
    if (podpis === podpisPodgladu) return;
    podpisPodgladu = podpis;
    const pok = ++pokolenie, stare = grupa.getLayers();
    document.body.classList.add('kronika-podglad');
    wlasne = new Map(s.wlasne.map(o => [o.id, o]));
    try {
      if (rok() !== tlo) { await ustawRok(tlo); sprawdz(pok); }
      znaki = [];
      for (const { k, r } of lista) {
        rokKroniki = r;
        rysowanyKrok = { nr: k.nr, klucz: kluczKroku(k), tytul: o => `${k.tytul || o.nazwa || 'Napis'} (krok ${k.nr + 1})` };
        await (k.typ === 'napis' ? krokNapis(k, true) : k.typ === 'linia' ? krokLinia(k, true) : krokObiekt(k, true));
        sprawdz(pok);
      }
    } catch (e) { if (e !== PRZERWANE) { console.error('Podgląd kroniki:', e); podpisPodgladu = ''; } } finally {
      for (const l of stare) grupa.removeLayer(l);
      if (pok === pokolenie) { rysowanyKrok = null; zaplanujUklad(); }
    }
  }
  /** Wyróżnia w podglądzie obiekt kroku (k – krok z numerem "nr") albo nic. */
  function zaznaczWPodgladzie(k) {
    const kl = k && kluczKroku(k);
    for (const [d, w] of krokiObiektow) kontener.querySelector(`[data-kronika="${d}"]`)?.classList.toggle('kronika-wybrany', w.klucz === kl);
  }
  /** Miejsca wszystkich obiektów kroniki: prostokąt, w którym mieści się większość z nich (bez pojedynczych dalekich punktów). */
  function zasiegPodgladu() {
    const pkt = [];
    grupa.eachLayer(l => { const p = l.getLatLng?.(); if (p) pkt.push(p); });
    if (!pkt.length) return null;
    const srodkowe = v => { const w = [...v].sort((a, b) => a - b), n = Math.floor(w.length * 0.14); return [w[n], w[w.length - 1 - n]]; };
    const [s, n] = srodkowe(pkt.map(p => p.lat)), [z, w] = srodkowe(pkt.map(p => p.lng));
    return L.latLngBounds([s, z], [n, w]);
  }

  return {
    podglad,
    zaznaczWPodgladzie,
    zasiegPodgladu,

    /**
     * Start scenariusza (obiekt z pliku). od – numer sceny (link do sceny, podgląd z edytora); nazwa – pod nią przeglądarka
     * pamięta obejrzane miejsce, a start bez „od” pyta, czy wrócić do niego. Zwraca listę błędów (pusta = gra; null = widz zrezygnował).
     */
    async odtworz(dane, { od = null, nazwa = null, skrot: skrotem = false, jezyk = null, film = false } = {}) {
      const pl = przygotujScenariusz(dane);
      if (pl.bledy.length) return pl.bledy;
      koniecPodgladu();
      if (scen) zakoncz();
      ustawJezyk(maAngielski(dane) ? (['pl', 'en'].includes(jezyk) ? jezyk : zapamietanyJezyk()) : 'pl');
      let s = jezykTeraz() === 'en' ? przygotujScenariusz(wJezyku(dane)) : pl;
      if (s.bledy.length) { console.warn('Wersja angielska kroniki ma błędy:', s.bledy); ustawJezyk('pl'); s = pl; }
      tlumaczEkran();
      let zWyboru = { scena: od, skrot: skrotem && maSkrot(s) };
      if (od == null) zWyboru = nazwa && !skrotem ? await skadZaczac(s, nazwa) : { scena: zWyboru.skrot ? s.wazne[0] : 0, skrot: zWyboru.skrot };
      if (!zWyboru) { if (!scen) { ustawJezyk('pl'); tlumaczEkran(); } return null; }
      od = zWyboru.scena;
      skrot = zWyboru.skrot;
      nazwaPostepu = nazwa;
      nazwaWynikow = nazwa ? String(nazwa).split('/').pop().replace(/\.json$/i, '') : null;
      surowe = dane;
      nagrywa = film;
      document.body.classList.toggle('kronika-film', film);
      slownik.ustaw(s.slownik);
      kluczPaska = String(performance.now());
      scen = s;
      kolejna = null;
      if (s.nastepna && kolejnaKronika && !film) kolejna = await Promise.resolve(kolejnaKronika(s.nastepna)).catch(() => null);
      if (scen !== s) return [];
      wlasne = new Map(s.wlasne.map(o => [o.id, o]));
      indeks = 0;
      zrodloMuzyki = null;
      if (czyStylMuzyki(s.muzyka)) zrodloMuzyki = s.muzyka;        // muzyka wbudowana (spokojna, marsz, bitwa…)
      else if (s.muzyka) {
        zrodloMuzyki = await muzykaPlik(String(s.muzyka)).catch(() => null);
        if (!zrodloMuzyki) setTimeout(() => pokazBlad(`Nie znaleziono muzyki „${s.muzyka}” – kronika bez muzyki`), 500);
      }
      zDzwiekiem = !!zrodloMuzyki || s.dzwiekSymboli || s.sceny.flat().some(k => k.muzyka || k.efekt || k.odglosy);
      odswiezDzwiek();
      ustawSepie(pamiec(KLUCZ_SEPII) === '1', false);
      if (zDzwiekiem) muzyka.start(zrodloMuzyki ?? 'cisza');
      // zdjęcia wczytują się zawczasu (scena z dużym zdjęciem nie czeka na plik)
      for (const p of new Set(s.sceny.flat().flatMap(k => [k.portret, ...(k.typ === 'zdjecie' ? zdjeciaKroku(k).map(z => z.plik) : [])]).filter(Boolean))) adresMedia(p).then(a => { if (a) new Image().src = a; }).catch(() => {});
      if (raf == null) { ostatnia = null; raf = requestAnimationFrame(petla); }
      pozycja = null;
      dniSceny = [];
      if (s.kalendarz || s.os || s.front) {
        const daty = dniOsi = await datyScen(pl.sceny, s.rok ?? rok(), obiekt).catch(() => []);          // daty zawsze z polskiej wersji (tylko w niej są po polsku)
        if (scen !== s) return [];                         // w tym czasie widz zamknął albo włączył inną kronikę
        if (s.kalendarz || s.os) czasMapy.start(nazwyDat(daty, s), s, s.sceny);
        if (s.front) {
          dniSceny = dniFrontu(pl.sceny, daty, s.rok);
          await front.wczytaj(s.front).catch(e => { console.error('Front:', e); setTimeout(() => pokazBlad(`Nie udało się pokazać frontu (${e.message})`), 500); });
          if (scen !== s) return [];
          dniSceny = odAtaku(dniSceny, daty, front.przedAtakiem());
          krokiFrontu = await obiektyScen(pl.sceny, s.rok ?? rok());
          if (scen !== s) return [];
          front.zaplanuj(dniSceny, krokiFrontu);
          s.frontZrodla = front.zrodla();
          await liczby.wczytaj(s.front, { ludnosc: s.ludnosc, zaklady: s.zaklady }).catch(e => console.warn('Liczby:', e.message));
          if (scen !== s) return [];
          s.liczbyZrodla = liczby.zrodla().filter(([co]) => (/^Zakłady/.test(co) ? s.zaklady : s.ludnosc || s.sceny.flat().some(k => k.wykres?.dane)));
        }
      }
      if (!s.front) await front.wczytaj(null);
      await skocz(od);
      return [];
    },
    zakoncz,
    wstrzymaj: () => wstrzymaj(false),
    wznow: () => wznow(true),
    skocz,
    stan: () => stan,
    scena: () => indeks,
    skrot: () => skrot,
    /** Klawisz naciśnięty poza ramką mapy (np. w panelu studia) – ta sama obsługa co w ramce. */
    klawisz,
    tytul: () => scen?.tytul ?? null,
    trwa: () => stan !== 'stop',
    muzyka: () => muzyka.stanDzwieku(),
    /** Dla testów: stan frontu. */
    front: () => front.stan(),
    frontPlan: () => front.planStan(),
    /** Dla testów: ludność i zakłady. */
    liczby: () => liczby.stan(),
    /** Dla testów: czy pada śnieg. */
    pada: () => efekty.pada(),
    /** Dla testów: efekty, odgłosy, lektor, faza rytmu. */
    czas: () => czasMapy.stan(),
    dzwiek: () => ({ ...dzwieki.stan(), lektor: lektor.stan(), faza: muzyka.faza() })
  };
}
