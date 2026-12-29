// ============================================================================
//  MOCARSTWA – zyski z wojny (1.01): łup od razu po zdobyciu ziemi (pieniądze, surowce, sprzęt), zdobyta technologia i naukowcy,
//  radość w kraju i silniejsze, doświadczone wojsko przez kilka tur
//  Okna: podgląd łupu przed wojną (js/interfejs.js, js/okno-tempa.js). Objaśnienia: js/opisy.js.
//  Stan: N.lupB = { r, v: podatki przed wojną, z: [wrogowie] }, N.lupR = tura złupienia całego kraju, stan.t[x].lu = tura złupienia ziemi,
//        N.zwyc = { do, p: poparcie, s: do tury (siła wojska) }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { zaokr, ogr, wpis } = W;
  const F = Z.ZASADY.zdobycze = {
    podatki: 2.5,                                // tyle tur podatków pokonanego kraju dostaje zwycięzca (za cały kraj; za jedną ziemię odpowiednia część)
    surowce: 0.5, sprzet: 0.3,                   // część zapasów (kraj, który zostaje satelitą) i sprzętu
    naukowcy: 0.25, naukowcyMax: 1.5, nauka: 3,  // część naukowców (najwyżej tyle poziomów); gdy nie ma nowej technologii: punkty badań z tylu tur
    poparcie: { mocarstwo: 2, maly: 1, tury: 6 }, sila: { ile: 0.1, tury: 4 },
    przerwa: 12                                  // ten sam kraj i tę samą ziemię można złupić raz na tyle tur
  };
  const naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const swieze = (r, stan) => r !== undefined && stan.runda - r < F.przerwa;
  const bazaPodatkow = (stan, n) => { const N = stan.narody[n], teraz = Math.max(0, Z.podatki(stan, n).netto); return N.lupB ? Math.max(N.lupB.v, teraz) : teraz; };
  const zapamietaj = (stan, n, x) => { const N = stan.narody[n], v = zaokr(Math.max(0, Z.podatki(stan, n).netto)); if (!N.lupB || !Z.wrogowie(stan, n).length) N.lupB = { r: stan.runda, v, z: [x] }; else if (!N.lupB.z.includes(x)) N.lupB.z.push(x); };
  Z.haki.wojna.push((stan, a, b) => { zapamietaj(stan, a, b); zapamietaj(stan, b, a); });

  // technologia, którą zna pokonany, a zwycięzca może ją od razu zrozumieć
  const nowaTech = (stan, zw, prz) => { const A = Z.badania(stan, zw), B = Z.badania(stan, prz); return A && B ? B.zn.find(id => !Z.znaTech(stan, zw, id) && !Z.bladTech(stan, zw, id)) || null : null; };
  const krokiNauki = (stan, prz) => { const N = stan.narody[prz], D = Z.DZIALY.technologia.jedn; return Math.round(Math.min(F.naukowcyMax, Math.max(0, Z.wartoscDzialu('technologia', N.d.technologia + ((N.ul || {}).technologia || 0))) * F.naukowcy / D.krok) * 100) / 100; };
  const sprzetDoWziecia = (stan, prz) => { const w = {}; for (const [typ, q] of Object.entries(stan.narody[prz].sprzet || {})) { const S = Z.SPRZET[typ], x = Math.floor(q * F.sprzet); if (S && !S.piechota && x > 0) w[typ] = x; } return w; };
  const surowceDoWziecia = (stan, prz) => { const w = {}; for (const [s, q] of Object.entries(stan.narody[prz].sur || {})) { const x = Math.floor(q * F.surowce); if (x > 0) w[s] = x; } return w; };

  // co przyniesie podbicie całego kraju: { kasa, sur, sprzet, tech, naukowcy (tys.) }
  Z.podgladLupu = function (stan, zw, prz) {
    const P = stan.narody[prz], zl = swieze(P.lupR, stan), moje = Z.terytoriaNarodu(stan, prz).filter(t => stan.t[t].r === prz && !swieze(stan.t[t].lu, stan)).length / Math.max(1, stan.t0[prz] || 1);
    return { kasa: zaokr((zl ? 0 : bazaPodatkow(stan, prz) * F.podatki * Math.min(1, moje)) + Math.max(0, P.skarb) * Z.ZASADY.wojna.kontrybucja), sur: surowceDoWziecia(stan, prz), sprzet: sprzetDoWziecia(stan, prz), tech: nowaTech(stan, zw, prz), naukowcy: Math.round(krokiNauki(stan, prz) * Z.DZIALY.technologia.jedn.krok * 10) / 10 };
  };

  function radosc(stan, zw, prz) {
    const A = stan.narody[zw], p = Z.mocarstwo(stan, prz) ? F.poparcie.mocarstwo : F.poparcie.maly;
    A.zwyc = { do: stan.runda + F.poparcie.tury, p: Math.max(p, A.zwyc && A.zwyc.do >= stan.runda ? A.zwyc.p : 0), s: stan.runda + F.sila.tury };
    if (A.kr && Z.przeliczKraj) Z.przeliczKraj(stan, zw);
  }
  // cały kraj pokonany; satelita = kraj zostaje, więc oddaje tylko część zapasów (podbity do końca oddaje wszystko – logika.js, upadek)
  function lupKraju(stan, zw, prz, satelita) {
    const A = stan.narody[zw], P = stan.narody[prz], l = []; if (swieze(P.lupR, stan)) return; P.lupR = stan.runda;
    if (satelita) {
      const ziemie = Z.terytoriaNarodu(stan, prz).filter(t => stan.t[t].r === prz && !swieze(stan.t[t].lu, stan)), k = zaokr(bazaPodatkow(stan, prz) * F.podatki * Math.min(1, ziemie.length / Math.max(1, stan.t0[prz] || 1)));
      for (const t of ziemie) stan.t[t].lu = stan.runda; if (k > 0) { A.skarb = zaokr(A.skarb + k); l.push(Z.kasa(k)); }
      const s = surowceDoWziecia(stan, prz), w = []; for (const [x, q] of Object.entries(s)) { P.sur[x] -= q; W.dodajSurowiec(stan, zw, x, q); w.push(`${Z.SUROWCE[x].nazwa.toLowerCase()} ${Z.ilosc(x, q)}`); } if (w.length) l.push(w.join(', '));
    }
    const sp = sprzetDoWziecia(stan, prz), w = []; for (const [typ, q] of Object.entries(sp)) { W.dodajSprzet(P, typ, -q); W.dodajSprzet(A, typ, q); w.push(`${q}× ${Z.nazwaSprzetu(stan, typ)}`); } if (w.length) l.push(w.join(', '));
    if (Z.mocarstwo(stan, zw)) {
      const t = nowaTech(stan, zw, prz), nk = krokiNauki(stan, prz);
      if (t) { Z.poznajTech(stan, zw, t, `Zdobyta technologia (${naz(stan, prz)})`); l.push(`technologia: ${Z.technologia(stan, t).T.nazwa}`); }
      else if (A.bad) { const p = Math.round(Z.punktyNauki(stan, zw) * F.nauka * 10) / 10; A.bad.p = Math.round((A.bad.p + p) * 10) / 10; l.push(`${W.lb(p)} pkt badań`); }
      if (nk > 0) { W.dodajUlamek(A, 'technologia', nk); if (satelita) W.dodajUlamek(P, 'technologia', -nk); l.push(`${W.lb(Math.round(nk * Z.DZIALY.technologia.jedn.krok * 10) / 10)} tys. naukowców`); }
    }
    radosc(stan, zw, prz);
    if (l.length) wpis(stan, `💰 Łupy wojenne państwa ${A.nazwa} (${P.nazwa}): ${l.join('; ')}.`, 'wojna', [zw, prz]);
  }
  Z.haki.satelita.push((stan, s, pat, dobrowolnie) => { const B = stan.narody[s].lupB; if (!dobrowolnie && B && B.z.includes(pat)) lupKraju(stan, pat, s, true); });
  Z.haki.upadek.unshift((stan, n, zw) => { if (zw && stan.narody[zw] && stan.narody[zw].zyje && stan.narody[n].lupB && Z.wWojnie(stan, zw, n)) lupKraju(stan, zw, n, false); });   // na początku: potem kraj traci listę technologii
  Z.haki.ziemia.push((stan, t, stary, nowy) => {
    const T = stan.t[t], S = stan.narody[stary]; if (T.r !== stary || !S.lupB || !Z.wWojnie(stan, stary, nowy) || swieze(T.lu, stan) || swieze(S.lupR, stan)) return;
    const k = zaokr(Math.max(0, S.lupB.v) * F.podatki / Math.max(1, stan.t0[stary] || 1)); T.lu = stan.runda; if (!(k > 0)) return;
    const A = stan.narody[nowy]; A.skarb = zaokr(A.skarb + k); raport(A, `💰 Łup (${Z.nazwaT(stan, t)}): +${Z.kasa(k)}.`);
  });
  Z.haki.poparcie.push((stan, n, N, dodaj) => { if (N.zwyc && N.zwyc.do >= stan.runda) dodaj('zwycięstwo w wojnie', N.zwyc.p); });
  Z.haki.kraj.push((stan, n, dodaj) => { const x = stan.narody[n].zwyc; if (x && x.s >= stan.runda) dodaj('wojsko po zwycięstwie', {}, { sila: F.sila.ile }); });
  Z.haki.runda.push(stan => {
    for (const [n, N] of Object.entries(stan.narody)) { if (N.zwyc && N.zwyc.do < stan.runda) delete N.zwyc; if (N.lupB && !Z.wrogowie(stan, n).length) delete N.lupB; if (N.lupR !== undefined && !swieze(N.lupR, stan)) delete N.lupR; }
    for (const T of Object.values(stan.t)) if (T.lu !== undefined && !swieze(T.lu, stan)) delete T.lu;
  });
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = function (stan) { const s = dostosuj(stan); if (s && s.narody && s.wojny) for (const w of s.wojny) for (const [a, b] of [[w.a, w.b], [w.b, w.a]]) if (s.narody[a] && s.narody[a].zyje && !(s.narody[a].lupB && s.narody[a].lupB.z.includes(b))) zapamietaj(s, a, b); return s; }; }
})(typeof window !== 'undefined' ? window : globalThis);
