// Serie kronik – jedna pozycja na liście „Kronika”, a w środku rozdziały (np. „II Wojna Światowa” i jej 34 rozdziały).
// Wspólne dla mapy (kronika-mapa.js) i studia (studio/js/mapa-ramka.js, studio/js/kronika-seria.js).
//
// Plik serie.json leży obok spisu kronik mapy (mapa-historyczna/kroniki/serie.json):
//   { "serie": [ { "id", "tytul", "lata", "rok", "rozdzialy": [ { "nr", "tytul", "lata", "nazwa", "czesc"?, "samodzielna"? } ] } ] }
//   nazwa       – nazwa pliku kroniki bez .json (rozdział bez pliku jest na liście jako „w przygotowaniu”),
//   czesc       – nagłówek nad rozdziałem (początek części, np. „Azja i Pacyfik”),
//   samodzielna – kronika jest też osobno na głównej liście.
// Każdy rozdział działa jak zwykła kronika. Uruchomiony z serii proponuje na końcu następny gotowy rozdział
// (pole „nastepna” w pliku kroniki się nie zmienia – jest podmieniane tylko na czas oglądania).

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
export const PLIK_SERII = 'serie.json';

/** Serie z pliku serie.json: tylko poprawne wpisy, rozdziały w kolejności numerów. */
export function przygotujSerie(d) {
  return (Array.isArray(d?.serie) ? d.serie : []).filter(s => s?.id && Array.isArray(s.rozdzialy)).map(s => ({
    ...s, id: String(s.id), tytul: s.tytul ?? s.id,
    rozdzialy: s.rozdzialy.filter(r => r?.nazwa).sort((a, b) => (a.nr ?? 0) - (b.nr ?? 0))
  }));
}
/** Seria i rozdział kroniki o tej nazwie: { seria, rozdzial } albo null. */
export function rozdzialKroniki(serie, nazwa, idSerii = null) {
  for (const seria of serie) {
    if (idSerii && seria.id !== idSerii) continue;
    const rozdzial = seria.rozdzialy.find(r => r.nazwa === nazwa);
    if (rozdzial) return { seria, rozdzial };
  }
  return null;
}
/** Czy kronika jest tylko w serii (nie ma jej osobno na głównej liście). */
export const tylkoWSerii = (serie, nazwa) => serie.some(s => s.rozdzialy.some(r => r.nazwa === nazwa && r.samodzielna !== true));
/** Następny gotowy rozdział serii (jest(nazwa) – czy kronika istnieje) albo null. */
export function nastepnyRozdzial(seria, nazwa, jest) {
  const i = seria.rozdzialy.findIndex(r => r.nazwa === nazwa);
  return i < 0 ? null : seria.rozdzialy.slice(i + 1).find(r => jest(r.nazwa)) ?? null;
}
/** Kronika uruchomiona z serii: na końcu proponuje następny rozdział, a nie kronikę z własnego pola „nastepna”. */
export function zNastepnym(s, seria, nazwa, jest) {
  const n = seria && nastepnyRozdzial(seria, nazwa, jest);
  const k = { ...s };
  if (seria) { if (n) k.nastepna = n.nazwa; else delete k.nastepna; }
  return k;
}
export const nazwaRozdzialu = r => `${r.nr}. ${r.tytul}`;
export const odmiana = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c);

const TOM = 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3ZM5 17a3 3 0 0 1 3-3h11M9 8h6';
const STRZALKA = 'M9 5l7 7-7 7';
const WSTECZ = 'M15 5l-7 7 7 7';
const svg = d => `<svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;

/** Pozycja serii na głównej liście. boczny – dodatkowy przycisk (HTML). */
export function htmlSerii(seria, jest, boczny = '') {
  const n = seria.rozdzialy.length, gotowe = seria.rozdzialy.filter(r => jest(r.nazwa)).length;
  return `<div class="sk-wiersz"><button type="button" class="sk-kronika sk-seria" data-seria="${esc(seria.id)}" title="Pokaż rozdziały">
      <span class="sk-gra">${svg(TOM)}</span>
      <span class="sk-opis"><b>${esc(seria.tytul)}</b><small>${[seria.lata, `${n} ${odmiana(n, 'rozdział', 'rozdziały', 'rozdziałów')}`, gotowe < n ? `gotowe: ${gotowe}` : null].filter(Boolean).map(esc).join(' · ')}</small></span>
      <span class="sk-dalej">${svg(STRZALKA)}</span>
    </button>${boczny}</div>`;
}
/** Lista rozdziałów. wiersz(rozdzial) → HTML gotowego rozdziału albo '' (wtedy „w przygotowaniu”); akcje – HTML pod nagłówkiem. */
export function htmlRozdzialow(seria, wiersz, akcje = '') {
  return `<div class="sk-naglowek"><button type="button" class="sk-wstecz" data-seria-wstecz title="Wszystkie kroniki">${svg(WSTECZ)}<span>Wszystkie kroniki</span></button>
      <b>${esc(seria.tytul)}</b><small>${esc(seria.lata ?? '')}</small></div>${akcje}` + seria.rozdzialy.map(r => (r.czesc ? `<h4 class="sk-czesc">${esc(r.czesc)}</h4>` : '') +
    (wiersz(r) || `<div class="sk-wiersz"><div class="sk-kronika sk-brak" title="Tego rozdziału jeszcze nie ma">
      <span class="sk-gra sk-nr">${esc(r.nr)}</span><span class="sk-opis"><b>${esc(r.tytul)}</b><small>${esc([r.lata, 'w przygotowaniu'].filter(Boolean).join(' · '))}</small></span></div></div>`)).join('');
}
