// ============================================================================
//  MOCARSTWA – praca budynków: zatrzymywanie zakładów, kierunki liceów, specjalizacje uczelni technicznych
//  Budynek: o.wyl = 1 (właściciel zatrzymał produkcję: bez surowców, prądu, towaru i PKB, a pracownicy wracają do miasta),
//           o.kier = kierunek liceum (ZASADY.szkoly.kierunki) albo gałąź nauki uczelni (Z.drzewko), o.kierR = tura ostatniej zmiany
//  Okna: js/okno-budynkow.js. Objaśnienia: js/opisy.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { AKCJE } = W;
  const F = Z.ZASADY.szkoly = {
    zmiana: 4,   // kierunek można zmienić najwyżej raz na tyle tur
    // liczby przy pełnej wartości budynku (poziom 2)
    kierunki: {
      przemysl:  { nazwa: 'Przemysł', ikona: '🏭', firmy: 0.15, max: 0.45 },          // firmy w tym samym mieście: o tyle więcej PKB
      gornictwo: { nazwa: 'Górnictwo', ikona: '⛏️', kopalnie: 0.1, max: 0.4 },        // wszystkie kopalnie w kraju: o tyle więcej wydobycia
      wojsko:    { nazwa: 'Wojsko', ikona: '🎖️', rekrut: 12, rekrutMax: 60, cwiczenia: 0.12, cwiczeniaMax: 0.6 }   // doświadczenie nowych żołnierzy i szybsze ćwiczenia
    },
    uczelnia: { tempo: 0.15, max: 0.45 }   // badania w wybranej gałęzi nauki
  };
  const zle = blad => ({ ok: false, blad }), czlowiek = N => N.gracz === 'czlowiek';

  // ---- Zatrzymywanie zakładów ------------------------------------------------------------------------------------------
  Z.ZATRZYMYWANE = Object.keys(Z.ZASADY.finanse.przerob).concat('recykling');
  // { i: numer budynku } albo { rodzaj: typ | 'wszystkie' }, wl: true = pracuje, false = stoi
  AKCJE.praca = function (stan, n, a, N) {
    const wl = !!a.wl, moze = o => o && !o.wl && Z.ZATRZYMYWANE.includes(o.typ);
    const l = a.rodzaj !== undefined ? N.obiekty.filter(o => moze(o) && (a.rodzaj === 'wszystkie' || o.typ === a.rodzaj)) : [N.obiekty[a.i]].filter(moze);
    if (!l.length) return zle('Nie ma tu zakładu, który można zatrzymać.');
    const zm = l.filter(o => !!o.wyl === wl);
    if (!zm.length) return zle(wl ? 'Zakład już pracuje.' : 'Zakład już stoi.');
    for (const o of zm) if (wl) delete o.wyl; else o.wyl = 1;
    Z.praca(stan, n);
    const nazwa = zm.length === 1 ? Z.BUDYNKI[zm[0].typ].nazwa : `Zakłady (${zm.length})`, bezLudzi = wl ? zm.filter(o => o.stoi).length : 0;
    return { ok: true, tekst: `${nazwa}: produkcja ${wl ? 'wznowiona' : 'zatrzymana'}.${bezLudzi ? ` Brakuje pracowników: ${bezLudzi} stoi.` : ''}` };
  };

  // ---- Kierunki liceów i specjalizacje uczelni ---------------------------------------------------------------------------
  Z.kierunek = o => (o.typ === 'liceum' ? (F.kierunki[o.kier] ? o.kier : 'przemysl') : o.typ === 'uczelnia' ? o.kier || null : null);
  Z.bladKierunku = function (stan, n, i, k) {
    const o = stan.narody[n].obiekty[i];
    if (!o || o.wl || !['liceum', 'uczelnia'].includes(o.typ)) return 'To nie jest twoja szkoła.';
    if (!Object.prototype.hasOwnProperty.call(o.typ === 'liceum' ? F.kierunki : Z.drzewko(stan), k)) return 'Nie ma takiego kierunku.';
    if (o.kier === k) return 'Ten kierunek już jest wybrany.';
    const za = o.kierR ? o.kierR + F.zmiana - stan.runda : 0;
    return za > 0 ? `Kierunek można zmienić za ${za} ${za === 1 ? 'turę' : za < 5 ? 'tury' : 'tur'}.` : null;
  };
  AKCJE.kierunek = function (stan, n, a, N) {
    const b = Z.bladKierunku(stan, n, a.i, a.k); if (b) return zle(b);
    const o = N.obiekty[a.i]; o.kier = a.k; o.kierR = stan.runda;
    return { ok: true, tekst: `${Z.BUDYNKI[o.typ].nazwa}: ${(o.typ === 'liceum' ? F.kierunki : Z.drzewko(stan))[a.k].nazwa.toLowerCase()}.` };
  };
  const moc = (stan, n, typ, k, m) => { const N = stan.narody[n]; let w = 0; if (N.bud[typ]) for (const o of N.obiekty) if (o.typ === typ && Z.kierunek(o) === k && (!m || o.m === m)) w += Z.mocObiektu(stan, n, o); return w; };
  Z.premiaLiceumFirm = (stan, n, m) => Math.min(F.kierunki.przemysl.max, F.kierunki.przemysl.firmy * moc(stan, n, 'liceum', 'przemysl', m));
  Z.premiaLiceumKopaln = (stan, n) => Math.min(F.kierunki.gornictwo.max, F.kierunki.gornictwo.kopalnie * moc(stan, n, 'liceum', 'gornictwo'));
  Z.premiaSzkolWojska = (stan, n) => Math.min(F.kierunki.wojsko.cwiczeniaMax, F.kierunki.wojsko.cwiczenia * moc(stan, n, 'liceum', 'wojsko'));
  Z.doswiadczenieRekrutow = (stan, n) => Math.min(F.kierunki.wojsko.rekrutMax, F.kierunki.wojsko.rekrut * moc(stan, n, 'liceum', 'wojsko'));
  Z.premiaUczelni = (stan, n, gal) => Math.min(F.uczelnia.max, F.uczelnia.tempo * moc(stan, n, 'uczelnia', gal));

  // ---- Komputer: zakłady stają, gdy ich towar się nie mieści; szkoły dostają kierunek --------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    if (czlowiek(N) || !Z.mocarstwo(stan, n)) return;
    const poj = Z.pojemnosc(stan, n), P = Z.ZASADY.finanse.przerob; let zmiana = false;
    N.obiekty.forEach((o, i) => {
      if (P[o.typ] && !o.wl) {
        const pelno = Object.keys(P[o.typ].na).every(s => N.sur[s] >= poj * (o.wyl ? 0.7 : 0.97));
        if (pelno !== !!o.wyl) { if (pelno) o.wyl = 1; else delete o.wyl; zmiana = true; }
      } else if (o.typ === 'recykling' && o.wyl) { delete o.wyl; zmiana = true; }
      else if (o.typ === 'uczelnia' && !o.kier) { const g = Object.keys(Z.drzewko(stan)), b = (N.bad || {}).w, x = b && b[0] && Z.technologia(stan, b[0].id); o.kier = x ? x.gal : g[(i + stan.runda) % g.length]; o.kierR = stan.runda; }
      else if (o.typ === 'liceum' && (!o.kier || (o.kierR || 0) + 8 <= stan.runda)) {
        const kop = N.obiekty.filter(q => q.typ === 'kopalnia').length, gor = N.obiekty.filter(q => q.typ === 'liceum' && q !== o && q.kier === 'gornictwo').length;
        const k = Z.wrogowie(stan, n).length ? 'wojsko' : kop >= 4 && gor < 2 ? 'gornictwo' : 'przemysl';
        if (o.kier !== k) { o.kier = k; o.kierR = stan.runda; }
      }
    });
    if (zmiana) Z.praca(stan, n);
  });
})(typeof window !== 'undefined' ? window : globalThis);
