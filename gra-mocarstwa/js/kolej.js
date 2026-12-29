// ============================================================================
//  MOCARSTWA – kolej: linie między miastami i stacje (pasażerskie, towarowe, wojskowe)
//  Państwo: N.kolej = poziom torów (0–4), N.lin = [[miasto, miasto]], N.stT / N.stW = razem stacje towarowe / wojskowe (policzone)
//  Miasto: m.sk = { p, t, w } – poziomy stacji 0–3; działają, gdy miasto ma linię, a kolej nie stoi. Okno: js/okno-kolei.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { AKCJE, zaokr, zaplac, niestac, doplata } = W;
  const F = Object.assign(Z.ZASADY.kolej, {
    linia: { start: 6, zaStopien: 1, max: 24, morze: 1.6, zelazo: 2 },   // cena (×10 mln $) + za stopień odległości; przez morze (prom) drożej
    stacje: { koszt: [0, 9, 14, 22], cement: [0, 2, 3, 4], wezel: 0.2, wezelMax: 1.6,   // każda następna linia w mieście: stacje +20%
      p: { nazwa: 'Pasażerska', ikona: '🚉', pkb: 0.05, przyrost: 0.0012 },             // za poziom: PKB budynków w mieście, przyrost ludności
      t: { nazwa: 'Towarowa', ikona: '🚛', towar: 0.07, dostawa: 0.015, dostawaMax: 0.15 },   // zakłady i kopalnie przy mieście, podwójna dostawa od sąsiadów
      w: { nazwa: 'Wojskowa', ikona: '🎖️', mobilizacja: 0.03, mobilizacjaMax: 0.3, zaop: 2.5, zaopMax: 20 } }
  });
  const S = F.stacje, zle = blad => ({ ok: false, blad }), czlowiek = N => N.gracz === 'czlowiek', RODZ = ['p', 't', 'w'];
  Z.STACJE = RODZ;
  const odl = (a, b) => Math.hypot(a.p[0] - b.p[0], (a.p[1] - b.p[1]) * Math.cos((a.p[0] + b.p[0]) * Math.PI / 360));
  const drzewo = Z.drzewoLinii;   // dawne linie: każde miasto z najbliższym na lądzie (mniejsze kraje)
  const dobre = (m, n) => !!m && m.kto === n && !m.wl && !(m.za > 0);
  // linie państwa jako pary miast; zerwane, gdy miasto straci państwo
  Z.linieMiast = function (stan, n) {
    const l = stan.narody[n].lin; if (!l) return drzewo(stan, n);
    return l.map(([a, b]) => [Z.miasto(stan, a), Z.miasto(stan, b)]).filter(([a, b]) => dobre(a, n) && dobre(b, n));
  };
  Z.linieKolei = (stan, n) => Z.linieMiast(stan, n).map(([a, b]) => [a.p, b.p]);
  Z.linieWMiescie = (stan, m) => { const N = stan.narody[m.kto]; let w = 0; if (N && N.lin) for (const [a, b] of N.lin) if ((a === m.id && dobre(Z.miasto(stan, b), m.kto)) || (b === m.id && dobre(Z.miasto(stan, a), m.kto))) w++; return w; };
  // ile daje stacja: poziom × węzeł (0, gdy nie działa)
  Z.mocStacji = function (stan, m, r) {
    const poz = (m.sk || {})[r]; if (!poz || m.wl || m.okr) return 0;
    const N = stan.narody[m.kto]; if (!N || !(Z.poziomKolei(N) > 0)) return 0;
    const l = Z.linieWMiescie(stan, m); return l ? poz * Math.min(S.wezelMax, 1 + S.wezel * (l - 1)) : 0;
  };
  Z.premiaPasazerskiej = (stan, m) => (m.sk && m.sk.p ? S.p.pkb * Z.mocStacji(stan, m, 'p') : 0);
  Z.przyrostStacji = (stan, m) => (m.sk && m.sk.p ? S.p.przyrost * Z.mocStacji(stan, m, 'p') : 0);
  Z.premiaTowarowej = (stan, n, id) => { const m = id && stan.narody[n].lin && Z.miasto(stan, id); return m && m.kto === n && m.sk && m.sk.t ? S.t.towar * Z.mocStacji(stan, m, 't') : 0; };
  Z.przeliczStacje = function (stan, n) {
    const N = stan.narody[n]; if (!N.lin) return; let t = 0, w = 0;
    for (const m of Z.miasta(stan, n)) if (m.sk) { t += Z.mocStacji(stan, m, 't'); w += Z.mocStacji(stan, m, 'w'); }
    if (t) N.stT = zaokr(t, 100); else delete N.stT; if (w) N.stW = zaokr(w, 100); else delete N.stW;
  };
  Z.premiaDostawKolei = N => Math.min(S.t.dostawaMax, S.t.dostawa * (N.stT || 0));
  Z.premiaMobilizacjiStacji = N => Math.min(S.w.mobilizacjaMax, S.w.mobilizacja * (N.stW || 0));
  Z.zaopatrzenieStacji = N => (Z.poziomKolei(N) > 0 ? Math.min(S.w.zaopMax, S.w.zaop * (N.stW || 0)) : 0);
  // jedna wspólna premia kopalń: średnia ze stacji towarowych przy kopalniach
  Z.premiaKopalnKolei = function (stan, n) {
    const N = stan.narody[n]; if (!N.stT) return 0; let moc = 0, w = 0;
    for (const o of N.obiekty) if (o.typ === 'kopalnia') { const x = Z.mocObiektu(stan, n, o); moc += x; w += x * Z.premiaTowarowej(stan, n, o.m); }
    return moc ? w / moc : 0;
  };

  // ---- Budowa --------------------------------------------------------------------------------------------------------------
  const ladem = (stan, n, a, b) => {   // czy między miastami jest droga lądem przez własną ziemię
    if (a.t === b.t) return true; const byly = new Set([a.t]), kol = [a.t];
    while (kol.length) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, kol.pop()) || {})) if (typ === 'l' && !byly.has(x) && stan.t[x] && stan.t[x].w === n) { if (x === b.t) return true; byly.add(x); kol.push(x); }
    return false;
  };
  Z.kosztLinii = function (stan, n, a, b) {
    const L = F.linia, A = Z.miasto(stan, a), B = Z.miasto(stan, b); if (!A || !B) return null; const lad = ladem(stan, n, A, B);
    return { pieniadze: zaokr(Math.min(L.max, L.start + L.zaStopien * odl(A, B)) * (lad ? 1 : L.morze) * doplata(stan.narody[n])), sur: { zelazo: L.zelazo }, prom: !lad };
  };
  Z.bladLinii = function (stan, n, a, b) {
    const N = stan.narody[n]; if (!N.lin) return 'Tylko dla mocarstw.';
    if (a === b || !dobre(Z.miasto(stan, a), n) || !dobre(Z.miasto(stan, b), n)) return 'Wybierz dwa różne swoje miasta.';
    if (!(N.kolej > 0)) return 'Najpierw odbuduj kolej.';
    if (N.lin.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return 'Ta linia już istnieje.';
    return niestac(N, Z.kosztLinii(stan, n, a, b)) || null;
  };
  Z.kosztStacji = (stan, n, m, r) => { const p = ((m.sk || {})[r] || 0) + 1; return S.koszt[p] ? { pieniadze: zaokr(S.koszt[p] * doplata(stan.narody[n])), sur: { cement: S.cement[p] }, poziom: p } : null; };
  Z.bladStacjiKolei = function (stan, n, id, r) {
    const m = Z.miasto(stan, id), N = stan.narody[n]; if (!RODZ.includes(r)) return 'Nie ma takiej stacji.';
    if (!N.lin || !dobre(m, n)) return 'Wybierz swoje miasto.'; if (m.okr) return 'Miasto jest okrążone.';
    if (!Z.linieWMiescie(stan, m)) return 'Miasto nie ma linii kolejowej.';
    const k = Z.kosztStacji(stan, n, m, r); if (!k) return 'Najwyższy poziom.';
    if (k.poziom > (N.kolej || 0)) return `Potrzeba kolei na poziomie ${k.poziom}.`;
    if (m.skR === stan.runda) return 'W tym mieście budowano już w tej turze.';
    return niestac(N, k) || null;
  };
  AKCJE.linia = function (stan, n, a, N) {
    const b = Z.bladLinii(stan, n, a.a, a.b); if (b) return zle(b);
    const k = Z.kosztLinii(stan, n, a.a, a.b); zaplac(N, k); N.lin.push([a.a, a.b]); N.licz.linie = (N.licz.linie || 0) + 1; W.synchronizuj(stan, n); Z.przeliczStacje(stan, n);
    return { ok: true, tekst: `Linia ${Z.miasto(stan, a.a).n} – ${Z.miasto(stan, a.b).n} gotowa${k.prom ? ' (prom kolejowy)' : ''}.` };
  };
  AKCJE.stacja = function (stan, n, a, N) {
    const b = Z.bladStacjiKolei(stan, n, a.m, a.r); if (b) return zle(b);
    const m = Z.miasto(stan, a.m), k = Z.kosztStacji(stan, n, m, a.r); zaplac(N, k); m.sk = m.sk || {}; m.sk[a.r] = k.poziom; m.skR = stan.runda; N.licz.stacje = (N.licz.stacje || 0) + 1;
    Z.przeliczStacje(stan, n); W.synchronizuj(stan, n);
    return { ok: true, tekst: `${m.n}: stacja ${S[a.r].nazwa.toLowerCase()} – poziom ${k.poziom}.` };
  };
  // miasta, których jeszcze nic nie łączy z siecią
  Z.miastaBezLinii = (stan, n) => Z.miasta(stan, n).filter(m => dobre(m, n) && !m.okr && !Z.linieWMiescie(stan, m));

  // ---- Start, stare zapisy, tura ------------------------------------------------------------------------------------------
  const najblizsze = (stan, n, m, l) => l.filter(x => x !== m).sort((x, y) => (ladem(stan, n, m, y) - ladem(stan, n, m, x)) || odl(m, x) - odl(m, y) || (x.id < y.id ? -1 : 1))[0];
  function uzupelnij(stan, nowa) {
    for (const n of Object.keys(stan.narody)) { const N = stan.narody[n]; if (N.lin || !N.zyje || !Z.mocarstwo(stan, n)) continue;
      if (!nowa) { N.lin = drzewo(stan, n).map(([a, b]) => [a.id, b.id]); continue; }
      const l = Z.miasta(stan, n), st = l.find(m => m.stol) || l[0], x = st && najblizsze(stan, n, st, l); N.lin = x ? [[st.id, x.id]] : []; }
    return stan;
  }
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = u => uzupelnij(nowa(u), true); Z.dostosujZapis = stan => { const s = dostosuj(stan); return s && s.narody && s.miasta ? uzupelnij(s) : s; }; }
  Z.haki.tura.push((stan, n, N) => {
    if (!N.lin) return;
    if (N.lin.length) { const l = N.lin.filter(x => x.every(id => { const m = Z.miasto(stan, id); return m && (m.kto === n || m.wl === n); })); if (l.length !== N.lin.length) N.lin = l; }
    if (!czlowiek(N) && N.kolej > 0 && N.skarb > 70 && !Z.wrogowie(stan, n).some(x => Z.frontLadowy(stan, n, x) && N.skarb < 200)) {
      const bez = Z.miastaBezLinii(stan, n), siec = Z.miasta(stan, n).filter(m => dobre(m, n) && Z.linieWMiescie(stan, m));
      if (bez.length && stan.runda % 2 === 0) { const m = bez[0], x = najblizsze(stan, n, m, siec.length ? siec : Z.miasta(stan, n).filter(q => dobre(q, n))); if (x && Z.kosztLinii(stan, n, m.id, x.id).pieniadze * 3 < N.skarb) Z.akcja(stan, n, { typ: 'linia', a: m.id, b: x.id }); }
      if (siec.length && N.skarb > 90) {
        const wojna = Z.wrogowie(stan, n).length, zakl = m => N.obiekty.filter(o => o.m === m.id && (o.typ === 'kopalnia' || Z.ZATRZYMYWANE.includes(o.typ))).length;
        const l = siec.flatMap(m => RODZ.map(r => ({ m, r, w: (r === 'p' ? 1 + m.poz * 0.15 : r === 't' ? zakl(m) * 0.35 : wojna ? 1.6 : 0.4) / (((m.sk || {})[r] || 0) + 1) }))).filter(x => !Z.bladStacjiKolei(stan, n, x.m.id, x.r)).sort((x, y) => y.w - x.w || (x.m.id < y.m.id ? -1 : 1))[0];
        if (l && Z.kosztStacji(stan, n, l.m, l.r).pieniadze * 4 < N.skarb) Z.akcja(stan, n, { typ: 'stacja', m: l.m.id, r: l.r });
      }
    }
    Z.przeliczStacje(stan, n);
  });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => { if (!N.lin || !(N.kolej > 0) || stan.runda < 3) return; const b = Z.miastaBezLinii(stan, n); if (b.length && N.skarb > 40) dodaj({ id: 'linie', w: 38, t: `${b[0].n}: miasto bez linii kolejowej.`, okno: 'sklep:kolej' }); });
})(typeof window !== 'undefined' ? window : globalThis);
