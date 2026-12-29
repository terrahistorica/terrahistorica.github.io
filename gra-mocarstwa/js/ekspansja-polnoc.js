// ============================================================================
//  MOCARSTWA – ekspansja na północy: wyprawy na bieguny, Arktyka (lód, lodołamacze, Szlak Północny, wycieki), Grenlandia (sektory z „grl”)
//  Sektory: js/ekspansja-dane.js, wspólne zasady: js/ekspansja.js, okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Stan: N.eks.lod = lodołamacze 0–3, N.eks.lodR = tura ostatniej budowy,
//        stan.eks.s[sektor].wyc = do której tury trwa wyciek, stan.eks.grl = { nas: nastrój 0–100, st: 'aut' | 'nie' | 'zal', ost: { 'działanie|mocarstwo': tura } }
//        (aut = autonomia pod opieką Danii, nie = niepodległa, zal = stowarzyszona z mocarstwem, czyli państwo satelickie)
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, ogr, wpis, los } = W;
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const A = E.arktyka = {
    topi: [1.5, 1.65, 1.8], topiCena: 0.08, brzeg: 0.2, brzegWplywy: 25,   // ocieplenie w °C, od którego lód topnieje o kolejny stopień
    lod: { koszt: [22, 36, 54], stal: [2, 3, 4], przerwa: 4, ryzyko: 0.2 },
    szlak: { suma: 3, podatki: 0.01, topnienie: 0.005, kontrakty: 0.03, lodolamacze: 2 },
    wyciek: { szansa: 0.018, tury: 3, koszt: 8, relacje: 4 }
  };
  const G = E.grenlandia = {
    obcy: 1.3   // gdy Grenlandia jest czyimś państwem satelickim, inni płacą tyle razy więcej
  };
  const rok = stan => Z.scen(stan).rok;

  // ---- Wyprawy na bieguny (sektory „tylko wyprawa”): pierwszy odkrywca ma korzyść na stałe, następni jednorazowo naukowców ----
  X.dostep.push((stan, n, id, S, co) => (S.tylkoWyprawa && co === 'placowka' ? 'Tu prowadzi się tylko wyprawę.' : null));
  X.korzysci.push((stan, n, dodaj) => { for (const id of Z.sektory(stan)) if (Z.SEKTORY[id].tylkoWyprawa && stan.eks.odkr[id] === n) dodaj(Z.SEKTORY[id].kor); });
  X.koniecWyprawy.push((stan, n, id, S) => { if (S.tylkoWyprawa) { if (stan.eks.odkr[id] !== n) W.dodajUlamek(stan.narody[n], 'technologia', 0.5); stan.eks.v++; X.odswiez(stan, [n]); } });

  // ---- Lód -----------------------------------------------------------------------------------------------------------------
  Z.topnienie = stan => (stan.kl ? A.topi.filter(t => stan.kl.t >= t).length : 0);
  Z.lodolamacze = (stan, n) => ((stan.narody[n] || {}).eks || {}).lod || 0;
  Z.dostepLodu = (stan, n) => Z.lodolamacze(stan, n) + Z.topnienie(stan);
  const jestArktyka = Z.jestArktyka = stan => !!stan.eks && Z.obszary(stan).includes('arktyka');
  const BRZEG = { USA: 1, CAN: 1, RUS: 1, NOR: 1, DNK: 1, ISL: 1, GRL: 1, SWE: 1, FIN: 1, 2: 1, 20: 1, 365: 1, 385: 1, 390: 1, 395: 1, 3901: 1, 380: 1, 375: 1 };
  Z.krajeArktyczne = stan => Object.keys(BRZEG).filter(k => stan.narody[k] && stan.narody[k].zyje);
  // zniżka: własny arktyczny brzeg albo silne wpływy w kraju arktycznym
  Z.brzegArktyki = (stan, n) => !!BRZEG[n] || Z.krajeArktyczne(stan).some(k => Z.malyKraj(stan, k) && Z.wplyw(stan, k, n) >= A.brzegWplywy);
  X.dostep.push((stan, n, id, S) => (S.lod && Z.dostepLodu(stan, n) < S.lod ? `Lód: potrzebne lodołamacze poziomu ${S.lod - Z.topnienie(stan)}.` : null));
  X.ceny.push((stan, n, id, S) => (S.o === 'arktyka' || S.topi ? 1 - A.topiCena * Z.topnienie(stan) : 1) * (S.o === 'arktyka' && !S.grl && Z.brzegArktyki(stan, n) ? 1 - A.brzeg : 1));
  X.ryzyko.push((stan, n, id, S) => (['arktyka', 'bieguny', 'antarktyda'].includes(S.o) ? 1 - A.lod.ryzyko * Z.lodolamacze(stan, n) : 1));
  Z.cenaLodolamacza = (stan, n) => { const p = Z.lodolamacze(stan, n); return p >= 3 ? null : { pieniadze: X.cena(stan, n, A.lod.koszt[p]), stal: A.lod.stal[p] }; };
  Z.bladLodolamacza = function (stan, n) {
    const N = stan.narody[n], c = Z.cenaLodolamacza(stan, n); if (!jestArktyka(stan)) return 'W tych czasach jeszcze niedostępne.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (stan.runda < E.od) return `Od tury ${E.od}.`; if (!c) return 'Najwyższy poziom.';
    const cz = (N.eks || {}).lodR === undefined ? 0 : N.eks.lodR + A.lod.przerwa - stan.runda; if (cz > 0) return `Następny poziom za ${X.tur(cz)}.`;
    return N.skarb < c.pieniadze ? `Za mało pieniędzy (potrzeba ${Z.kasa(c.pieniadze)}).` : (N.sur.stal || 0) < c.stal ? `Za mało stali (potrzeba ${Z.ilosc('stal', c.stal)}).` : null;
  };
  X.akcje.lodolamacz = function (stan, n, a, N) {
    const b = Z.bladLodolamacza(stan, n); if (b) return zle(b); const c = Z.cenaLodolamacza(stan, n), M0 = X.moje(N);
    N.skarb = zaokr(N.skarb - c.pieniadze); N.sur.stal -= c.stal; M0.lod = (M0.lod || 0) + 1; M0.lodR = stan.runda; stan.eks.v++; X.odswiez(stan, [n]);
    return { ok: true, tekst: `Flota lodołamaczy: poziom ${M0.lod}.` };
  };

  // ---- Szlak Północny: otwiera go topnienie albo lodołamacze gospodarza; gospodarz = najwyższa suma placówek przy szlaku ----
  Z.szlakPolnocny = function (stan) {
    const w = {}; for (const id of Z.sektory(stan, 'arktyka')) if (Z.SEKTORY[id].szlakN) for (const x of Z.placowkiSektora(stan, id)) w[x.n] = (w[x.n] || 0) + x.poz;
    const sily = Object.entries(w).map(([n, ile]) => ({ n, ile })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1)), t = Z.topnienie(stan);
    const gosp = sily.length && sily[0].ile >= A.szlak.suma && (sily.length < 2 || sily[0].ile > sily[1].ile) ? sily[0].n : null;
    return { sily, gosp, otwarty: t >= 1 || (!!gosp && Z.lodolamacze(stan, gosp) >= A.szlak.lodolamacze), zysk: A.szlak.podatki + A.szlak.topnienie * t };
  };
  X.korzysci.push((stan, n, dodaj) => {
    if (!jestArktyka(stan)) return;
    const S = Z.szlakPolnocny(stan); if (S.otwarty && S.gosp === n) dodaj({ mod: { podatki: S.zysk } });
    if (S.otwarty && Z.lodolamacze(stan, n)) dodaj({ mod: { kontrakty: A.szlak.kontrakty } });
  });

  // ---- Wycieki ropy ---------------------------------------------------------------------------------------------------------------
  Z.wyciek = (stan, id) => { const s = ((stan.eks || {}).s || {})[id]; return s && s.wyc > stan.runda ? s.wyc - stan.runda : 0; };
  X.moc.push((stan, n, id) => (Z.wyciek(stan, id) ? 0 : 1));
  X.runda.push(stan => {
    for (const id of Object.keys(stan.eks.s)) {
      const S = Z.SEKTORY[id], s = stan.eks.s[id], n = S.wyciek && Z.prowadzi(stan, id); if (s.wyc && s.wyc <= stan.runda + 1) { delete s.wyc; stan.eks.v++; X.odswiez(stan, Object.keys(s.p)); }
      if (!n || Z.wyciek(stan, id) || Z.impas(stan, id) || los(stan) >= A.wyciek.szansa * S.wyciek * Z.poziomPlacowki(stan, n, id)) continue;
      const N = stan.narody[n], c = Math.min(Math.max(0, N.skarb), X.cena(stan, n, A.wyciek.koszt)); N.skarb = zaokr(N.skarb - c); s.wyc = stan.runda + 1 + A.wyciek.tury; stan.eks.v++; X.odswiez(stan, [n]);
      for (const k of new Set(Z.krajeArktyczne(stan).concat(Z.placowkiSektora(stan, id).map(x => x.n)))) if (k !== n) Z.zmienRelacje(stan, n, k, -A.wyciek.relacje);
      wpis(stan, `🛢️ ⚠ Wyciek ropy: ${S.nazwa}. Winowajca: ${N.nazwa}.`, 'wazne', Z.scen(stan).grywalne.slice()); raport(N, `🛢️ Wyciek: ${S.nazwa}. Sprzątanie −${Z.kasa(c)}, sektor stoi ${A.wyciek.tury} tury.`);
    }
  });

  // ---- Grenlandia ------------------------------------------------------------------------------------------------------------------------
  const daneG = Z.daneGrenlandii = stan => Z.scen(stan).grenlandia || null;
  Z.grenlandia = stan => { const D = daneG(stan); return D && stan.narody[D.kraj] && stan.narody[D.kraj].zyje ? D.kraj : null; };
  Z.stanGrenlandii = stan => { const g = Z.grenlandia(stan); if (!g || !stan.eks) return null; const op = daneG(stan).opiekun, pat = Z.patron(stan, g); return { kraj: g, pat, opiekun: !pat && stan.narody[op] && stan.narody[op].zyje ? op : null }; };
  // miejsca na Grenlandii kupuje się jak wszystkie inne; po podboju wyspy tylko nowy właściciel i jego sojusznicy
  X.dostep.push((stan, n, id, S, co) => {
    if (!S.grl) return null; const g = Z.grenlandia(stan), D = daneG(stan);
    if (!g) { const w = D && stan.t[D.kraj] && stan.t[D.kraj].w; return w === n || (w && Z.wSojuszu(stan, w, n)) ? null : 'Ziemię zajmuje inne państwo.'; }
    return Z.wWojnie(stan, n, g) ? 'Trwa wojna z Grenlandią.' : null;
  });
  X.ceny.push((stan, n, id, S) => { if (!S.grl) return 1; const x = Z.stanGrenlandii(stan); return x && x.pat && x.pat !== n ? G.obcy : 1; });
  // Dania broni Grenlandii, dopóki się nią opiekuje
  Z.haki.wojna.push((stan, a, b) => {
    const x = stan.eks && Z.stanGrenlandii(stan); if (!x || b !== x.kraj || !x.opiekun || a === x.opiekun) return; const op = x.opiekun;
    if (Z.wWojnie(stan, op, a)) return; if (Z.zalezne(stan, op, a) || Z.wSojuszu(stan, op, a)) { Z.zmienRelacje(stan, op, a, -40); return; }
    W.wypowiedzWojne(stan, op, a);
  });

  // ---- Stare zapisy: Grenlandia dochodzi jako osobny kraj (bierzemy ją ze świeżej gry w tym samym scenariuszu) ----------------------------
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = function (stan) {
    const D = stan && stan.narody && stan.scenariusz && (global.SCENARIUSZE || {})[stan.scenariusz] && global.SCENARIUSZE[stan.scenariusz].grenlandia;
    if (D && !stan.narody[D.kraj] && stan.t && stan.t[D.kraj]) {
      const s = Z.nowaGra({ scenariusz: stan.scenariusz, gracze: [], ziarno: 1 }), T = stan.t[D.kraj], wolna = T.w === D.opiekun; stan.narody[D.kraj] = s.narody[D.kraj]; T.r = D.kraj;
      if (wolna) { T.w = D.kraj; if (stan.miasta) { const nowe = {}; for (const m of s.miasta.filter(x => x.kto === D.kraj)) { nowe[m.id] = 'm' + stan.nastepneId++; stan.miasta.push(Object.assign({}, m, { id: nowe[m.id] })); } for (const o of stan.narody[D.kraj].obiekty) if (nowe[o.m]) o.m = nowe[o.m]; } } else stan.narody[D.kraj].zyje = false;
      if (stan.t0) { stan.t0[D.kraj] = 1; if (stan.t0[D.opiekun] > 1) stan.t0[D.opiekun]--; }
    }
    return dostosuj(stan);
  }; }

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const g0 = (stan, n, k) => A0.gust(stan, n, 'ek' + k);
    X.ocena.push((stan, n, id, S) => (S.tylkoWyprawa ? (stan.eks.odkr[id] ? -0.9 : 0.5) : 0));   // liczy się pierwszy
    X.ocena.push((stan, n, id, S) => (S.grl ? 0.15 + (Z.brzegArktyki(stan, n) ? 0.2 : 0) : S.o === 'arktyka' ? (Z.brzegArktyki(stan, n) ? 0.35 : -0.1) + (S.szlakN && Z.szlakPolnocny(stan).gosp !== n ? 0.15 : 0) : 0));
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      if (jestArktyka(stan)) {
        const chce = 0.35 + (Z.brzegArktyki(stan, n) ? 0.35 : 0); if (g0(stan, n, 'lod') < chce && los(stan) < 0.12 && !Z.bladLodolamacza(stan, n) && Z.cenaLodolamacza(stan, n).pieniadze <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'lodolamacz' });
      }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
