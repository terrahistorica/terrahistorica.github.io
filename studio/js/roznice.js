// Podgląd zmian (diff) między dwiema wersjami tekstu.
// Liczenie: biblioteka jsdiff (CDN, globalnie „Diff”). Wyświetlanie: tabela jak w Gicie –
// czerwone wiersze usunięte (−), zielone dodane (+), dookoła po 3 wiersze bez zmian.
// W parze „usunięty → dodany” podświetlony jest dokładnie zmieniony fragment; bardzo długie linie
// (np. pliki lat – cały plik w jednej linii) są przycinane do okolicy zmiany.

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';

const KONTEKST = 3;
const MAKS_WIERSZY = 3000;     // ile wierszy zmian narysować najwyżej
const OKOLICA = 80;            // ile znaków pokazać przed i po zmianie w długiej linii
const MAKS_ZMIANY = 400;       // dłuższy zmieniony fragment jest skracany w środku
const MAKS_LINII = 300;        // linia bez pary dłuższa od tego jest ucinana
const liczba = n => n.toLocaleString('pl-PL');

function naLinie(wartosc) {
  const l = wartosc.split('\n');
  if (l.at(-1) === '') l.pop();
  return l;
}

/** Porównuje teksty. Zwraca { dodane, usuniete, wiersze, bloki } albo { bezZmian } / { zaDuzo } / { blad }. */
export function policzRoznice(stary, nowy) {
  if (stary === nowy) return { bezZmian: true, dodane: 0, usuniete: 0 };
  if (typeof window.Diff === 'undefined') return { blad: 'Nie wczytano biblioteki porównywania (jsdiff) z internetu – sprawdź połączenie i odśwież stronę (F5).' };
  const czesci = window.Diff.diffLines(stary, nowy, { maxEditLength: 30000, timeout: 1500 });
  if (!czesci) {
    const a = naLinie(stary).length, b = naLinie(nowy).length;
    return { zaDuzo: true, opis: `Zmian jest za dużo, żeby je pokazać wiersz po wierszu (było ${liczba(a)} wierszy, będzie ${liczba(b)}).` };
  }
  const wiersze = [];
  let ns = 1, nn = 1, dodane = 0, usuniete = 0;
  for (const c of czesci) {
    for (const tekst of naLinie(c.value)) {
      if (c.added) { wiersze.push({ typ: '+', nowy: nn++, tekst }); dodane++; }
      else if (c.removed) { wiersze.push({ typ: '-', stary: ns++, tekst }); usuniete++; }
      else wiersze.push({ typ: ' ', stary: ns++, nowy: nn++, tekst });
    }
  }
  // pary „usunięty → dodany” – do podświetlenia zmienionego fragmentu
  for (let i = 0; i < wiersze.length;) {
    if (wiersze[i].typ !== '-') { i++; continue; }
    let j = i;
    while (j < wiersze.length && wiersze[j].typ === '-') j++;
    let k = j;
    while (k < wiersze.length && wiersze[k].typ === '+') k++;
    for (let p = 0; p < Math.min(j - i, k - j); p++) polacz(wiersze[i + p], wiersze[j + p]);
    i = k;
  }
  // bloki: zmienione wiersze z kontekstem dookoła
  const bloki = [];
  for (let i = 0; i < wiersze.length; i++) {
    if (wiersze[i].typ === ' ') continue;
    const od = Math.max(0, i - KONTEKST), doW = Math.min(wiersze.length - 1, i + KONTEKST);
    const ost = bloki.at(-1);
    if (ost && od <= ost[1] + 1) ost[1] = Math.max(ost[1], doW); else bloki.push([od, doW]);
  }
  return { dodane, usuniete, wiersze, bloki };
}

/** Wspólny początek i koniec dwóch linii → środek to zmiana. */
function polacz(a, b) {
  const x = a.tekst, y = b.tekst;
  let p = 0;
  const maks = Math.min(x.length, y.length);
  while (p < maks && x.charCodeAt(p) === y.charCodeAt(p)) p++;
  let s = 0;
  while (s < maks - p && x.charCodeAt(x.length - 1 - s) === y.charCodeAt(y.length - 1 - s)) s++;
  a.zmiana = [p, x.length - s];
  b.zmiana = [p, y.length - s];
}

function linia(w) {
  const t = w.tekst;
  if (w.zmiana) {
    const [a, b] = w.zmiana;
    let przed = t.slice(0, a), srodek = t.slice(a, b), po = t.slice(b);
    if (przed.length > OKOLICA) przed = '…' + przed.slice(-OKOLICA);
    if (po.length > OKOLICA) po = po.slice(0, OKOLICA) + '…';
    let srodekHtml;
    if (srodek.length > MAKS_ZMIANY) {
      srodekHtml = `${esc(srodek.slice(0, MAKS_ZMIANY / 2))}<span class="pominiete"> … ${liczba(srodek.length - MAKS_ZMIANY)} znaków … </span>${esc(srodek.slice(-MAKS_ZMIANY / 2))}`;
    } else srodekHtml = esc(srodek);
    return `${esc(przed)}${srodek ? `<mark>${srodekHtml}</mark>` : ''}${esc(po)}`;
  }
  if (t.length > MAKS_LINII) return `${esc(t.slice(0, MAKS_LINII))}<span class="pominiete"> … jeszcze ${liczba(t.length - MAKS_LINII)} znaków</span>`;
  return esc(t) || ' ';
}

/** HTML podglądu zmian. */
export function htmlRoznic(wynik) {
  if (wynik.blad) return `<div class="komunikat blad">${esc(wynik.blad)}</div>`;
  if (wynik.bezZmian) return '<div class="komunikat">Brak różnic – obie wersje są takie same.</div>';
  if (wynik.zaDuzo) return `<div class="komunikat ostrzezenie">${esc(wynik.opis)}</div>`;
  const wiersze = [];
  const przerwa = n => `<tr class="r-przerwa"><td colspan="4">⋯ ${liczba(n)} ${n === 1 ? 'wiersz' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'wiersze' : 'wierszy'} bez zmian ⋯</td></tr>`;
  let narysowane = 0, ucieto = false, poprzedni = -1;
  for (const [od, doW] of wynik.bloki) {
    if (od > poprzedni + 1) wiersze.push(przerwa(od - poprzedni - 1));
    for (let i = od; i <= doW; i++) {
      if (narysowane++ >= MAKS_WIERSZY) { ucieto = true; break; }
      const w = wynik.wiersze[i];
      const klasa = w.typ === '+' ? 'r-dod' : w.typ === '-' ? 'r-usu' : 'r-bez';
      const znak = w.typ === '-' ? '−' : w.typ;
      wiersze.push(`<tr class="${klasa}"><td class="nr">${w.stary ?? ''}</td><td class="nr">${w.nowy ?? ''}</td><td class="znak">${znak}</td><td class="kod">${linia(w)}</td></tr>`);
    }
    if (ucieto) break;
    poprzedni = doW;
  }
  if (!ucieto && poprzedni < wynik.wiersze.length - 1) wiersze.push(przerwa(wynik.wiersze.length - 1 - poprzedni));
  if (ucieto) wiersze.push(`<tr class="r-przerwa"><td colspan="4">⋯ pokazano pierwsze ${liczba(MAKS_WIERSZY)} wierszy – reszty zmian nie rysuję ⋯</td></tr>`);
  return `<div class="roznice"><table>${wiersze.join('')}</table></div>`;
}

function podsumowanie(wynik) {
  if (wynik.bezZmian || wynik.blad || wynik.zaDuzo) return '';
  return `<span class="plus">+${liczba(wynik.dodane)}</span> <span class="minus">−${liczba(wynik.usuniete)}</span>
    ${wynik.dodane + wynik.usuniete === 1 ? 'wiersz' : 'wierszy'}`;
}

/**
 * Okno z podglądem zmian.
 * { tytul, stary, nowy, opis (HTML nad podglądem), przyciski, przelacznik: { tekst, zaznaczony } }
 * Zwraca { wartosc, przelacznik } – wartość klikniętego przycisku i stan pola wyboru.
 */
export async function oknoRoznic({ tytul, stary, nowy, opis = '', przyciski, przelacznik = null }) {
  const wynik = policzRoznice(stary, nowy);
  const tresc = document.createElement('div');
  tresc.innerHTML = `
    <div class="roznice-glowa">${opis}<div class="roznice-licznik">${podsumowanie(wynik)}</div></div>
    ${htmlRoznic(wynik)}
    ${przelacznik ? `<label class="przelacznik-okna"><input type="checkbox" ${przelacznik.zaznaczony ? 'checked' : ''}> ${esc(przelacznik.tekst)}</label>` : ''}`;
  const wartosc = await zapytaj({ tytul, tresc, przyciski, szerokie: true });
  return { wartosc, przelacznik: tresc.querySelector('.przelacznik-okna input')?.checked ?? null, wynik };
}
