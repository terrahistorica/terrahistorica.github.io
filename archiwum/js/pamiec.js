// To, co strona pamięta w przeglądarce czytelnika: postęp czytania i „Moja półka”. Nic nie jest nigdzie wysyłane.
const zapasowa = {};                                            // gdy przeglądarka nie pozwala zapisywać – pamięć do zamknięcia strony
function czytaj(klucz) { try { return JSON.parse(localStorage.getItem(klucz)) ?? {}; } catch { return zapasowa[klucz] ?? {}; } }
function pisz(klucz, dane) { zapasowa[klucz] = dane; try { localStorage.setItem(klucz, JSON.stringify(dane)); } catch { /* zostaje pamięć zapasowa */ } }

// ── postęp czytania: { "t:<id>" albo "o:<id>": { p: 0–1, przeczytane: true } } ──
const POSTEP = 'archiwum-postep';
export const postep = klucz => czytaj(POSTEP)[klucz] ?? null;
export function zapiszPostep(klucz, zmiana) { const d = czytaj(POSTEP); d[klucz] = { ...d[klucz], ...zmiana }; pisz(POSTEP, d); }
export function opisPostepu(klucz) {
  const x = postep(klucz);
  return !x ? '' : x.przeczytane ? 'Przeczytane' : x.p >= 0.03 ? `Przerwane, ${Math.round(x.p * 100)}%` : '';
}

// ── półka: { "w:<id>", "t:<id>", "o:<id>": { kiedy, notatka } } ──
const POLKA = 'archiwum-polka';
const zdjete = {};                                              // zdjęte w tej wizycie: ponowne kliknięcie gwiazdki oddaje notatkę
export const polka = () => czytaj(POLKA);
export const naPolce = klucz => klucz in czytaj(POLKA);
export function przelaczPolke(klucz) {
  const d = czytaj(POLKA), jest = klucz in d;
  if (jest) { zdjete[klucz] = d[klucz]; delete d[klucz]; } else d[klucz] = zdjete[klucz] ?? { kiedy: Date.now(), notatka: '' };
  pisz(POLKA, d);
  return !jest;
}
export function zapiszNotatke(klucz, notatka) {
  const d = czytaj(POLKA);
  if (d[klucz]) { d[klucz].notatka = notatka; pisz(POLKA, d); } else if (zdjete[klucz]) zdjete[klucz].notatka = notatka;
}
const GWIAZDKA = '<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
/** Przycisk „Na półkę”; kliknięcia obsługuje js/strona.js. */
export const gwiazdka = klucz => { const jest = naPolce(klucz); return `<button type="button" class="przycisk przycisk--cichy gwiazdka" data-polka="${klucz}" aria-pressed="${jest}">${GWIAZDKA}<span>${jest ? 'Na półce' : 'Dodaj do półki'}</span></button>`; };
export function odswiezGwiazdki(klucz) {
  for (const b of document.querySelectorAll('.gwiazdka')) if (b.dataset.polka === klucz) { const jest = naPolce(klucz); b.setAttribute('aria-pressed', jest); b.querySelector('span').textContent = jest ? 'Na półce' : 'Dodaj do półki'; }
}

/** Kopiowanie z krótkim potwierdzeniem na przycisku. */
export async function kopiuj(tekst, przycisk) {
  let ok = true;
  try { await navigator.clipboard.writeText(tekst); } catch {
    const p = document.createElement('textarea');              // starsze przeglądarki i strony bez https
    p.value = tekst; p.style.cssText = 'position:fixed;opacity:0'; (przycisk.closest('dialog') ?? document.body).append(p); p.select();
    ok = document.execCommand('copy'); p.remove();
  }
  const s = przycisk.querySelector('span'); przycisk.dataset.napis ??= s.textContent;
  s.textContent = ok ? 'Skopiowano' : 'Nie udało się skopiować';
  clearTimeout(przycisk.powrot); przycisk.powrot = setTimeout(() => { s.textContent = przycisk.dataset.napis; }, 2200);
}
