// ============================================================================
//  MOCARSTWA – kampanie (przebudowa 27.12.2026): 13 osobnych gier, każda innego gatunku, z własną planszą i zasadami.
//  Ten plik to tylko wspólny szkielet: spis kampanii, losowanie, rozdziały, powtórki, wynik i medale. Nie ma tu żadnych zasad gry.
//  Zasady kampanii: js/kampanie/<id>.js (bez okien, działa też w Node), ekran: js/kampanie/<id>-ekran.js i js/kampanie/<id>.css.
//  Okna wspólne (okładka rozdziału, wynik, menu, lista kampanii): js/kampanie/ekran.js.
//
//  Partia k = { kg: 1, id, poz, wybor, nr (rozdział 1..), los, powt, medale: [], wynik: null | { wygrana, medal, tekst }, g: {…stan kampanii…} }
//  Kampania Z.KG.gra(id, D), D:
//    nowa(k)            ustawia k.g na początku kampanii (k.poz, k.wybor są już znane)
//    zacznij(k)         początek rozdziału k.nr (cele, nowe zasady, wydarzenia); wywoływane także dla rozdziału 1, po nowa(k)
//    cele(k)            [{ t: opis, jest, cel, ok, tekst: 'zamiast liczb', zle: true = grozi porażka, p: 0–1 }] – cele bieżącego rozdziału
//    epilog(k)          tekst zakończenia całej kampanii (zależny od wyborów)
//    bot(k)             gra sam bieżący rozdział aż do k.wynik (do testów i sprawdzania trudności)
//    kontrola(k)        opcjonalnie: tekst błędu, gdy stan jest niemożliwy (do testów), inaczej null
//  Koniec rozdziału ustawia kampania: KG.wygrana(k, medal 1–3, tekst) albo KG.porazka(k, tekst).
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa = global.Mocarstwa || {}, KG = Z.KG = { GRY: {}, SPIS: {}, KOLEJNOSC: [] };
  // powt: ile razy na kampanię można powtórzyć rozdział (null = bez limitu); sila: ogólny mnożnik trudności dla kampanii
  KG.POZIOMY = {
    latwy:   { nazwa: 'Łatwy', opis: 'Więcej czasu i zapasów. Rozdział można powtarzać bez limitu.', sila: 0.8, powt: null, nr: 0 },
    sredni:  { nazwa: 'Średni', opis: 'Zwykłe zasady. Sześć powtórek na całą kampanię.', sila: 1, powt: 6, nr: 1 },
    trudny:  { nazwa: 'Trudny', opis: 'Mniej czasu, silniejsi przeciwnicy. Trzy powtórki na całą kampanię.', sila: 1.2, powt: 3, nr: 2 },
    legenda: { nazwa: 'Legenda', opis: 'Najsilniejsi przeciwnicy. Jedna porażka kończy kampanię.', sila: 1.4, powt: 0, nr: 3 }
  };
  KG.ZNAK = ['', '🥉', '🥈', '🥇'];

  // ---- Spis: to widać na liście, zanim wczytają się pliki kampanii ------------------------------------------------------------------------------
  // X: { nazwa, ikona, gatunek, opis, kolor, rozdzialy: [{ nazwa, cel (krótko) }], wybor: { t, l: [{ id, n, op }] } albo brak, pliki: true gdy ma CSS }
  KG.spis = (id, X) => { KG.SPIS[id] = Object.assign({ id }, X); if (!KG.KOLEJNOSC.includes(id)) KG.KOLEJNOSC.push(id); };
  KG.gra = (id, D) => { KG.GRY[id] = Object.assign({ id }, D); };
  KG.idMedalu = (id, nr) => `kg-${id}-${nr}`;

  // ---- Losowanie: zależy tylko od k.los, więc zapis i wczytanie niczego nie zmieniają --------------------------------------------------------------
  const los = KG.los = k => { k.los = (k.los * 16807) % 2147483647; return (k.los - 1) / 2147483646; };
  KG.szansa = (k, p) => los(k) < p;
  KG.rzut = (k, a, b) => a + Math.floor(los(k) * (b - a + 1));                    // liczba całkowita a..b
  KG.wybierz = (k, l) => l[Math.floor(los(k) * l.length)];
  KG.tasuj = (k, l) => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(los(k) * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  KG.zWag = (k, l) => { let s = los(k) * l.reduce((a, [, w]) => a + w, 0); for (const [x, w] of l) { s -= w; if (s <= 0) return x; } return l[l.length - 1][0]; };   // l = [[rzecz, waga]]

  // ---- Liczby i odmiana ------------------------------------------------------------------------------------------------------------------------------------------
  KG.ogr = (x, a, b) => Math.max(a, Math.min(b, x));
  KG.zaokr = (x, m = 0) => { const p = Math.pow(10, m); return Math.round((x + Number.EPSILON) * p) / p; };
  KG.liczba = (x, m = 0) => { const [c, d] = Math.abs(KG.zaokr(x, m)).toFixed(m).split('.'), z = c.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'), u = d && d.replace(/0+$/, ''); return `${KG.zaokr(x, m) < 0 ? '−' : ''}${z}${u ? ',' + u : ''}`; };
  KG.znak = (x, m = 0) => (x > 0 ? '+' : '') + KG.liczba(x, m);
  KG.odmiana = (n, jeden, kilka, wiele) => { const a = Math.abs(n), d = a % 10, s = a % 100; return a === 1 ? jeden : d >= 2 && d <= 4 && (s < 12 || s > 14) ? kilka : wiele; };
  KG.tur = n => `${n} ${KG.odmiana(n, 'tura', 'tury', 'tur')}`;
  // wartość zależna od poziomu: KG.poz(k, łatwy, średni, trudny, legenda)
  KG.poz = (k, l, s, t, le) => [l, s, t, le][KG.POZIOMY[k.poz].nr];
  KG.sila = k => KG.POZIOMY[k.poz].sila;

  // ---- Partia i rozdziały --------------------------------------------------------------------------------------------------------------------------------------------
  KG.nowa = function (id, { poz = 'sredni', wybor, ziarno } = {}) {
    const X = KG.SPIS[id], D = KG.GRY[id], w = X.wybor ? (X.wybor.l.some(x => x.id === wybor) ? wybor : X.wybor.l[0].id) : null;
    const k = { kg: 1, id, poz: KG.POZIOMY[poz] ? poz : 'sredni', wybor: w, nr: 1, los: (Math.abs(Math.floor(ziarno === undefined ? Date.now() : ziarno)) * 48271 + 1) % 2147483646 + 1, powt: 0, medale: [], wynik: null, g: {} };
    for (let i = 0; i < 5; i++) los(k);
    D.nowa(k); D.zacznij(k); return k;
  };
  const koniec = (k, wygrana, medal, tekst) => { if (!k.wynik) k.wynik = { wygrana, medal: wygrana ? KG.ogr(Math.round(medal) || 1, 1, 3) : 0, tekst: tekst || (wygrana ? 'Cel osiągnięty.' : 'Cel nieosiągnięty.') }; return k.wynik; };
  KG.wygrana = (k, medal, tekst) => koniec(k, true, medal, tekst);
  KG.porazka = (k, tekst) => koniec(k, false, 0, tekst);
  KG.ostatni = k => k.nr >= KG.SPIS[k.id].rozdzialy.length;
  KG.jestNastepny = k => !!(k.wynik && k.wynik.wygrana && !KG.ostatni(k));
  KG.nastepny = k => { if (!KG.jestNastepny(k)) return false; k.medale[k.nr - 1] = k.wynik.medal; k.nr++; k.wynik = null; KG.GRY[k.id].zacznij(k); return true; };
  // powtórka: stan z początku rozdziału, inne losowania; null = nie ma już powtórek
  KG.zostaloPowtorek = k => { const l = KG.POZIOMY[k.poz].powt; return l === null ? Infinity : Math.max(0, l - k.powt); };
  KG.powtorz = (kopia, powt) => { const k = JSON.parse(typeof kopia === 'string' ? kopia : JSON.stringify(kopia)), l = KG.POZIOMY[k.poz].powt; if (l !== null && powt >= l) return null; k.powt = powt + 1; k.los = (k.los * 31 + 7919 * (powt + 1)) % 2147483646 + 1; k.wynik = null; return k; };
  KG.cele = k => KG.GRY[k.id].cele(k);
  // medal za tempo: ile zużyto z limitu (0–1)
  KG.medalZaTempo = (zuzyte, limit) => (zuzyte <= limit * 0.7 ? 3 : zuzyte <= limit * 0.87 ? 2 : 1);
  if (typeof module !== 'undefined' && module.exports) module.exports = KG;
})(typeof window !== 'undefined' ? window : globalThis);
