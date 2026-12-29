// ============================================================================
//  Nowe rodzaje zagadek w „Kto, gdzie, kiedy”. Każdy rodzaj ma plik typy/<rodzaj>.js:
//    TYPY.dodaj('mapa', { nazwa, opis, jak (HTML zasad), obrazek (SVG 320×150), przycisk?, stan: z => początkowy stan,
//      start: A => ({ rysuj(), sprawdz() → { ok, html } albo { t: 'tekst', blad: true|false }, rada(n) → tekst albo null }) }, [zagadki])
//    A: { z – zagadka, s – stan (zapisuje się sam), el – miejsce na ekranie, zmien(fn, bezCofania), blad(tekst), powiedz(tekst), cofnij() }
//  Zagadka: { id, poziom 1–4, rok, miejsce, tytul, wstep, rady: […], droga: […], plik? (skrypty do wczytania) + pola rodzaju }
//  Kontrola wszystkich: node minigry/narzedzia/sprawdz-nowe.js
// ============================================================================
(function (g) {
  'use strict';
  const T = g.TYPY = { LISTA: [], POZIOMY: ['łatwa', 'średnia', 'trudna', 'bardzo trudna'], GRUPY: [['Gdzie i kiedy', ['mapa', 'scena', 'gdzie', 'klatki']], ['Kto i jak', ['tlum', 'rozklad', 'przeprawa', 'podarty']]] };
  T.dodaj = (id, typ, lista) => { T[id] = typ; lista.forEach((z, i) => T.LISTA.push(Object.assign({ rodzaj: id, poziom: i + 1 }, z))); };
  const baza = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '', mam = {};
  T.wczytaj = plik => plik ? mam[plik] = mam[plik] || new Promise((ok, zle) => { const s = document.createElement('script'); s.src = baza + plik; s.onload = ok; s.onerror = () => { delete mam[plik]; zle(); }; document.head.append(s); }) : Promise.resolve();
  T.hhmm = m => { m = ((m % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  /** powtarzalny los z ziarna: to samo ziarno daje to samo */
  T.los = z => { let a = z >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /** klawisze Enter i spacja na elementach SVG z role="button" */
  T.klawisze = el => el.addEventListener('keydown', e => { const x = e.target.closest('g[role=button]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); x.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
})(typeof window === 'undefined' ? globalThis : window);
