// Ikony edytora kroniki: złote rysunki kreską, jak w panelach mapy (wspolne/atlas.css → .atlas-ikona).
// ik('zapisz') → <svg>; nieznana nazwa daje kropkę.

import { esc } from './pomocnicze.js';
import { svgRodzaju, svgDeportacji } from './rysunki.js';

const IKONY = {
  kronika: 'M4 5h16v12H4ZM2 21h20M8 9l3 2-3 2Zm5 0h4m-4 4h4',
  zamknij: 'M6 6l12 12M6 18 18 6',
  zapisz: 'M5 4h11l3 3v13H5ZM8 4v5h7V4M8 20v-6h8v6',
  graj: 'M7 4.5v15L19 12Z',
  stop: 'M7 7h10v10H7Z',
  cofnij: 'M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
  plus: 'M12 5v14M5 12h14',
  szukaj: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21',
  punkt: 'M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21ZM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  strzalka: 'M4 19C6 11 11 7 19 6M14 3l5.5 3L16 11',
  obszar: 'M5 6l6-2 8 3-1 8-7 5-6-4ZM8 9l7 7M6 13l5 5M12 6l6 6',
  gwiazdka: 'm12 3.5 2.6 5.5 6 0.8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-0.8Z',
  gora: 'M12 19V5M6 11l6-6 6 6',
  dol: 'M12 5v14M6 13l6 6 6-6',
  lewo: 'M15 5l-7 7 7 7',
  prawo: 'M9 5l7 7-7 7',
  kopiuj: 'M9 9h11v11H9ZM5 15H4V4h11v1',
  usun: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
  olowek: 'M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3',
  kamera: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 2v5M12 17v5M2 12h5M17 12h5',
  aparat: 'M4 8h4l2-3h4l2 3h4v11H4ZM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  trasa: 'M4 19c5 0 3-7 8-7s3-7 8-7M17 3l3 2-2 3M3 19h2',
  napis: 'M4 5h16v11h-9l-4 4v-4H4ZM8 9h8M8 12h5',
  plansza: 'M3 5h18v13H3ZM7 9h10M8 12h8M10 15h4',
  porownanie: 'M12 4v16M8 20h8M5 7h14M5 7l-3 6h6ZM19 7l-3 6h6Z',
  zdjecie: 'M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4M15 8.5h0.01',
  film: 'M4 5h16v14H4ZM8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4',
  nagranie: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  linia: 'M4 17l5-6 5 3 6-8M4 17h0.01M9 11h0.01M14 14h0.01M20 6h0.01',
  przedpo: 'M4 5h16v14H4ZM12 3v18M7 12H9M15 12h2M9 9.5 6.5 12 9 14.5M15 9.5l2.5 2.5-2.5 2.5',
  tymczasem: 'M3 5h8v14H3ZM13 5h8v14h-8ZM6 9h2M16 9h2M6 15h2M16 15h2',
  pytanie: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-0.70.4-1 0.9-1 1.7M12 16.5h0.01',
  quiz: 'M2 9l10-5 10 5-10 5ZM6 11.5V16c3 2.5 9 2.5 12 0v-4.5M22 9v5',
  gra: 'M4 8h5a2 2 0 1 1 4 0h7v5a2 2 0 1 0 0 4v3H4v-4a2 2 0 1 0 0-4Z',
  kolejnosc: 'M9 6h11M9 12h11M9 18h11M4 5l1-1v4M3.5 11h2l-2 3h2M3.5 17h2l-1 1.5 1 1.5h-2',
  komentarz: 'M4 4h16v12h-7l-4 4v-4H4ZM8 12V9.5A1.5 1.5 0 0 1 9.5 8M13 12V9.5A1.5 1.5 0 0 1 14.5 8',
  czekaj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.5 2',
  wyczysc: 'M9 20 3.5 14.5 14 4l6 6L10 20ZM8.5 9.5l6 6M9 20h11',
  rok: 'M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5M8 14h3M13 14h3',
  nuta: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 9 18ZM19 16a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 19 16Z',
  glosnik: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11',
  mapa: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14',
  opublikuj: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',
  json: 'M8 4c-2.5 0-2.5 1-2.5 4S5 12 3.5 12C5 12 5.5 13 5.5 16s0 4 2.5 4M16 4c2.5 0 2.5 1 2.5 4s0.5 4 2 4c-1.5 0-2 1-2 4s0 4-2.5 4',
  szablon: 'M4 4h16v5H4ZM4 12h7v8H4ZM14 12h6v8h-6Z',
  zestaw: 'M4 7h6l2 2h8v10H4ZM8 13h8M8 16h5',
  tekst: 'M6 3h9l4 4v14H6ZM15 3v4h4M9 12h7M9 15.5h7',
  os: 'M3 12h18M6 9v6M12 7v10M18 9v6',
  drukarka: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7Z',
  sprawdz: 'M4.5 12.5l5 5L20 7',
  liczby: 'M4 20h16M7 20v-7M12 20V5M17 20v-10',
  wersje: 'M4 8h14l-3-3M20 16H6l3 3',
  ustawienia: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  narzedzia: 'M14 6a4 4 0 0 1 5-3l-2.5 2.5 2 2L21 5a4 4 0 0 1-5.5 5L7 19l-2.5-2.5L13 8',
  sceny: 'M4 5h4v4H4ZM11 7h9M4 13h4v4H4ZM11 15h9',
  oko: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  zasieg: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  samolot: 'M12 3v18M12 9l9 5v2l-9-3-9 3v-2ZM9 20l3-1.5 3 1.5',
  portret: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-5 3.5-7 8-7s8 2 8 7',
  uwaga: 'M12 4 2.5 20h19ZM12 10v4.5M12 17.5h0.01',
  link: 'M10 14l4-4M9 11l-3 3a3.5 3.5 0 0 0 5 5l3-3M15 13l3-3a3.5 3.5 0 0 0-5-5l-3 3',
  wiecej: 'M6 12h0.01M12 12h0.01M18 12h0.01'
};
export const ik = (nazwa, klasa = '') => `<svg class="atlas-ikona${klasa ? ` ${klasa}` : ''}" aria-hidden="true" viewBox="0 0 24 24"><path d="${IKONY[nazwa] ?? 'M12 12h.01'}"/></svg>`;

/** Symbol z katalogu mapy (wspolne/symbole.js) – tak jak na mapie; bez symbolu kółko. */
export function svgSymbolu(id, kolor = null, px = 24) {
  const rysunek = window.MojaMapaSymbole?.symbole?.[id]?.rysunek, styl = kolor ? ` style="color:${esc(kolor)}"` : '';
  return rysunek ? `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${styl} aria-hidden="true"><g class="sz-obrys">${rysunek}</g><g class="sz-rys">${rysunek}</g></svg>`
    : `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${styl} aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor" stroke="#0c0f1f" stroke-width="2"/></svg>`;
}
export { svgRodzaju };
/** Mały obrazek obiektu mapy: jego symbol, strzałka albo kolor obszaru. */
export function ikonaObiektu(o, { rodzajRuchu = null, px = 24 } = {}) {
  const kolor = esc(o?.kolor || '#ffd740');
  if (o?.typ === 'znacznik') return svgSymbolu(o.symbol, o.kolor || '#ffd740', px);
  if (o?.typ === 'ruch') return `<span class="ke-probka" style="color:${kolor}">${svgRodzaju(rodzajRuchu || o.rodzajRuchu || '', px + 6, 16, 2.2)}</span>`;
  if (o?.typ === 'deportacja') return `<span class="ke-probka" style="color:${kolor}">${svgDeportacji(px + 6, 22)}</span>`;
  if (o?.typ === 'obszar') return `<span class="ke-probka-obszaru" style="--k:${kolor}"></span>`;
  return ik('punkt');
}
