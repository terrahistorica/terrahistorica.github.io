// ============================================================================
//  MOCARSTWA – ekspansja na północy: wyprawy na bieguny, Arktyka (lód, lodołamacze, Szlak Północny, wycieki, stacje ostrzegania), Grenlandia
//  Sektory: js/ekspansja-dane.js, wspólne zasady: js/ekspansja.js, okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Stan: N.eks.lod = lodołamacze 0–3, N.eks.lodR = tura ostatniej budowy, N.eks.rad = [sektory ze stacją ostrzegania],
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
    wyciek: { szansa: 0.012, tury: 3, koszt: 8, relacje: 4 },
    radar: { koszt: 24, tarcza: 0.06, max: 0.18, zwiad: 0.02 }
  };
  const G = E.grenlandia = {
    start: 65, cel: 60, protest: 30, placowka: 5, wplywy: [0, 8, 16, 24], obcy: 1.3,
    inwestycja: { koszt: 16, nas: 6, wplywy: 4, przerwa: 2 },
    kupno: { koszt: 240, wplywy: 30, nas: -25, odmowa: -10, relacje: 10, przerwa: 10 },
    referendum: { koszt: 30, wplywy: 40, nas: 50, zysk: 8, strata: 3, relacje: 12, przerwa: 8 },
    stow: { koszt: 60, wplywy: 60, nas: 50, zmiana: 5 }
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
  X.ceny.push((stan, n, id, S) => (S.o === 'arktyka' || S.topi ? 1 - A.topiCena * Z.topnienie(stan) : 1) * (S.o === 'arktyka' && Z.brzegArktyki(stan, n) ? 1 - A.brzeg : 1));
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
    const r = Z.stacjeOstrzegania(stan, n).length; if (r) dodaj({ mod: { zwiad: A.radar.zwiad * r } });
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

  // ---- Stacje wczesnego ostrzegania: wzmacniają tarczę antyrakietową i zwiad ------------------------------------------------------------
  Z.stacjeOstrzegania = (stan, n) => (((stan.narody[n] || {}).eks || {}).rad || []).filter(id => Z.poziomPlacowki(stan, n, id) > 0);
  Z.bladRadaru = function (stan, n, id) {
    const N = stan.narody[n], S = Z.SEKTORY[id]; if (!S || !S.radar || !Z.jestSektor(stan, id)) return 'Tu nie da się postawić stacji.';
    if (!Z.poziomPlacowki(stan, n, id)) return 'Najpierw placówka.'; if (Z.stacjeOstrzegania(stan, n).includes(id)) return 'Stacja już stoi.';
    if (rok(stan) < 1950 && !Z.maRakiety(stan)) return 'Dopiero gdy ktoś zbuduje rakiety.';
    return N.skarb < X.cena(stan, n, A.radar.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(X.cena(stan, n, A.radar.koszt))}).` : null;
  };
  Z.maRakiety = stan => Z.scen(stan).grywalne.some(n => Z.arsenal(stan, n).rak > 0);
  X.akcje.radar = function (stan, n, a, N) { const b = Z.bladRadaru(stan, n, a.s); if (b) return zle(b); N.skarb = zaokr(N.skarb - X.cena(stan, n, A.radar.koszt)); const M0 = X.moje(N); M0.rad = Z.stacjeOstrzegania(stan, n).concat(a.s); stan.eks.v++; X.odswiez(stan, [n]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: stacja ostrzegania działa.` }; };
  { const tarcza = Z.szansaTarczy; Z.szansaTarczy = (stan, cel) => { const t = tarcza(stan, cel); return t > 0 && stan.eks ? Math.min(0.95, t + Math.min(A.radar.max, A.radar.tarcza * Z.stacjeOstrzegania(stan, cel).length)) : t; }; }

  // ---- Grenlandia ------------------------------------------------------------------------------------------------------------------------
  const daneG = Z.daneGrenlandii = stan => Z.scen(stan).grenlandia || null;
  Z.grenlandia = stan => { const D = daneG(stan); return D && stan.narody[D.kraj] && stan.narody[D.kraj].zyje ? D.kraj : null; };
  const grl = stan => stan.eks.grl || (stan.eks.grl = { nas: G.start, st: 'aut', ost: {} });
  Z.stanGrenlandii = stan => { const g = Z.grenlandia(stan); if (!g || !stan.eks) return null; const x = stan.eks.grl || { nas: G.start, st: 'aut', ost: {} }, op = daneG(stan).opiekun; return { kraj: g, nas: x.nas, st: x.st, pat: Z.patron(stan, g), opiekun: x.st === 'aut' && stan.narody[op] && stan.narody[op].zyje ? op : null, protest: x.nas < G.protest }; };
  const nastroj = (stan, ile) => { const x = grl(stan), b = x.nas; x.nas = Math.round(ogr(x.nas + ile, 0, 100) * 10) / 10; if (b >= G.protest && x.nas < G.protest) wpis(stan, '✊ ⚠ Grenlandia: protesty mieszkańców przeciw obcym firmom i bazom.', 'wazne', Z.scen(stan).grywalne.filter(n => stan.narody[n].zyje && Z.wplyw(stan, Z.grenlandia(stan), n) > 0)); };
  // sektory: potrzebne wpływy w kraju; gdy kraj ma patrona, inni płacą więcej; po podboju tylko nowy właściciel i jego sojusznicy
  X.dostep.push((stan, n, id, S, co) => {
    if (S.o !== 'grenlandia') return null; const g = Z.grenlandia(stan), D = daneG(stan);
    if (!g) { const w = D && stan.t[D.kraj] && stan.t[D.kraj].w; return w === n || (w && Z.wSojuszu(stan, w, n)) ? null : 'Ziemię zajmuje inne państwo.'; }
    if (Z.wWojnie(stan, n, g)) return 'Trwa wojna z Grenlandią.';
    const p = co === 'wyprawa' ? 0 : G.wplywy[Math.min(3, Z.poziomPlacowki(stan, n, id) + 1)]; return Z.wplyw(stan, g, n) < p ? `Potrzebne wpływy w Grenlandii: ${p}%.` : null;
  });
  X.ceny.push((stan, n, id, S) => { if (S.o !== 'grenlandia') return 1; const x = Z.stanGrenlandii(stan); return x ? (x.pat && x.pat !== n ? G.obcy : 1) * (x.protest ? 1.3 : 1) : 1; });
  X.moc.push((stan, n, id, S) => { if (S.o !== 'grenlandia') return 1; const x = Z.stanGrenlandii(stan); return x && x.protest ? 0.5 : 1; });
  X.nowaPlacowka.push((stan, n, id, S) => { if (S.o === 'grenlandia' && Z.grenlandia(stan) && !S.badania) nastroj(stan, -G.placowka); });
  const czeka = (stan, co, n) => { const o = grl(stan).ost[co + '|' + n]; return o === undefined ? 0 : Math.max(0, o + G[co].przerwa - stan.runda); };
  Z.szansaKupna = (stan, n) => { const D = daneG(stan), g = Z.grenlandia(stan); return Math.round(ogr(0.1 + Z.relacja(stan, n, D.opiekun) / 250 + Z.wplyw(stan, g, n) / 300 + Z.wplyw(stan, D.opiekun, n) / 200, 0.03, 0.75) * 100) / 100; };
  Z.szansaNiepodleglosci = (stan, n) => Math.round(ogr(0.15 + Z.wplyw(stan, Z.grenlandia(stan), n) / 160 + (grl(stan).nas - 50) / 200, 0.05, 0.9) * 100) / 100;
  Z.cenaGrenlandii = (stan, n, r) => (r === 'stow' ? X.cena(stan, n, G.stow.koszt) : G[r] ? X.cena(stan, n, G[r].koszt) : 0);
  Z.bladGrenlandii = function (stan, n, r) {
    const x = Z.stanGrenlandii(stan), N = stan.narody[n], Q = G[r]; if (!x) return 'Grenlandia nie jest już osobnym krajem.'; if (!['inwestycja', 'kupno', 'referendum', 'stow'].includes(r)) return 'Nieznane polecenie.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (stan.runda < E.od) return `Od tury ${E.od}.`; if (Z.wWojnie(stan, n, x.kraj)) return 'Trwa wojna z Grenlandią.';
    if (r === 'kupno' && !x.opiekun) return 'Dania nie rządzi już Grenlandią.'; if (r === 'referendum' && x.st !== 'aut') return 'Grenlandia jest już niepodległa.'; if (r === 'stow' && x.st === 'aut') return 'Najpierw niepodległość.';
    if (r === 'stow' && x.pat) return x.pat === n ? 'Umowa już obowiązuje.' : `Grenlandię wiąże umowa: ${naz(stan, x.pat)}.`; if (r !== 'inwestycja' && Z.patron(stan, n)) return 'Państwo satelickie nie zawiera takich umów.';
    if (Q.przerwa && czeka(stan, r, n)) return `Znów za ${X.tur(czeka(stan, r, n))}.`; if (Q.wplywy && r !== 'inwestycja' && Z.wplyw(stan, x.kraj, n) < Q.wplywy) return `Potrzebne wpływy: ${Q.wplywy}%.`; if ((r === 'referendum' || r === 'stow') && x.nas < Q.nas) return `Potrzebne zadowolenie mieszkańców: ${Q.nas}.`;
    return N.skarb < Z.cenaGrenlandii(stan, n, r) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaGrenlandii(stan, n, r))}).` : null;
  };
  X.akcje.grl = function (stan, n, a, N) {
    const r = a.r, b = Z.bladGrenlandii(stan, n, r); if (b) return zle(b);
    const x = grl(stan), g = Z.grenlandia(stan), op = daneG(stan).opiekun, c = Z.cenaGrenlandii(stan, n, r), Q = G[r]; if (Q.przerwa) x.ost[r + '|' + n] = stan.runda;
    if (r === 'inwestycja') { N.skarb = zaokr(N.skarb - c); nastroj(stan, Q.nas); const z = WP.zmien(stan, g, n, Q.wplywy); return { ok: true, tekst: `Grenlandia: szkoły i mieszkania. Wpływy +${Z.liczba(z, 1)}%, zadowolenie mieszkańców rośnie.` }; }
    if (r === 'kupno') {
      const tak = los(stan) < Z.szansaKupna(stan, n);
      if (!tak) { N.skarb = zaokr(N.skarb - c * 0.1); nastroj(stan, Q.odmowa); Z.zmienRelacje(stan, n, op, -Q.relacje); wpis(stan, `🧊 ${naz(stan, op)} odrzuca ofertę kupna Grenlandii. Oferta: ${N.nazwa}.`, 'wazne', [n, op, g]); return { ok: true, udana: false, tekst: 'Dania odrzuca ofertę. Rozmowy kosztowały 10% ceny.' }; }
      N.skarb = zaokr(N.skarb - c); stan.narody[op].skarb = zaokr(stan.narody[op].skarb + c); nastroj(stan, Q.nas); x.st = 'zal'; WP.zmien(stan, g, n, 15); W.ustanowSatelite(stan, g, n, true);
      wpis(stan, `🧊 ⚠ Grenlandia sprzedana za ${Z.kasa(c)}. Nowy opiekun: ${N.nazwa}.`, 'wazne', Z.scen(stan).grywalne.slice()); return { ok: true, udana: true, tekst: 'Dania zgadza się. Grenlandia jest teraz twoim państwem satelickim.' };
    }
    N.skarb = zaokr(N.skarb - c);
    if (r === 'referendum') {
      const tak = los(stan) < Z.szansaNiepodleglosci(stan, n); Z.zmienRelacje(stan, n, op, -Q.relacje);
      if (!tak) { WP.zmien(stan, g, n, -Q.strata); wpis(stan, `🗳️ Grenlandia: referendum w sprawie niepodległości przegrane. Zwolennik: ${N.nazwa}.`, 'wazne', [n, op, g]); return { ok: true, udana: false, tekst: 'Mieszkańcy głosują przeciw niepodległości.' }; }
      x.st = 'nie'; WP.zmien(stan, g, n, Q.zysk); wpis(stan, `🗳️ ⚠ Grenlandia ogłasza niepodległość po referendum. Pomogło jej państwo ${N.nazwa}.`, 'wazne', Z.scen(stan).grywalne.slice()); return { ok: true, udana: true, tekst: 'Mieszkańcy wybierają niepodległość.' };
    }
    nastroj(stan, Q.zmiana); x.st = 'zal'; W.ustanowSatelite(stan, g, n, true); wpis(stan, `🧊 ⚠ Umowa o stowarzyszeniu: Grenlandia i ${N.nazwa}.`, 'wazne', Z.scen(stan).grywalne.slice()); return { ok: true, udana: true, tekst: 'Umowa podpisana. Grenlandia jest twoim państwem satelickim.' };
  };
  X.runda.push(stan => {
    const g = Z.grenlandia(stan); if (!g) return; const x = grl(stan); x.nas = Math.round((x.nas + ogr(G.cel - x.nas, -2, 1)) * 10) / 10;
    const pat = Z.patron(stan, g); if (pat && x.st !== 'zal') x.st = 'zal'; else if (!pat && x.st === 'zal') x.st = 'nie';
    if (x.nas < G.protest) for (const { n } of Z.wplywyKraju(stan, g).slice()) WP.zmien(stan, g, n, -0.5);
  });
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
      if (wolna) { T.w = D.kraj; for (const m of s.miasta.filter(x => x.kto === D.kraj)) if (stan.miasta) { const id = 'm' + stan.nastepneId++; for (const o of stan.narody[D.kraj].obiekty) if (o.m === m.id) o.m = id; stan.miasta.push(Object.assign(m, { id })); } } else stan.narody[D.kraj].zyje = false;
      if (stan.t0) { stan.t0[D.kraj] = 1; if (stan.t0[D.opiekun] > 1) stan.t0[D.opiekun]--; }
    }
    return dostosuj(stan);
  }; }

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const g0 = (stan, n, k) => A0.gust(stan, n, 'ek' + k);
    X.ocena.push((stan, n, id, S) => (S.tylkoWyprawa ? (stan.eks.odkr[id] ? -0.9 : 0.5) : 0));   // liczy się pierwszy
    X.ocena.push((stan, n, id, S) => (S.o === 'arktyka' ? (Z.brzegArktyki(stan, n) ? 0.35 : -0.1) + (S.szlakN && Z.szlakPolnocny(stan).gosp !== n ? 0.15 : 0) : S.o === 'grenlandia' ? 0.1 + Z.wplyw(stan, Z.grenlandia(stan) || 'x', n) / 200 : 0));
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      if (jestArktyka(stan)) {
        const chce = 0.35 + (Z.brzegArktyki(stan, n) ? 0.35 : 0); if (g0(stan, n, 'lod') < chce && los(stan) < 0.12 && !Z.bladLodolamacza(stan, n) && Z.cenaLodolamacza(stan, n).pieniadze <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'lodolamacz' });
        if (Z.stacjeOstrzegania(stan, n).length < 2 && Z.obrona(stan, n, 'tarcza') > 0 && los(stan) < 0.1) { const id = Z.placowkiEkspansji(stan, n).find(x => Z.SEKTORY[x].radar && !Z.bladRadaru(stan, n, x)); if (id && X.cena(stan, n, A.radar.koszt) <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'radar', s: id }); }
      }
      const x = Z.stanGrenlandii(stan); if (!x || g0(stan, n, 'grl') < (Z.brzegArktyki(stan, n) ? 0.45 : 0.72) || los(stan) > 0.25) return;
      const w = Z.wplyw(stan, x.kraj, n), rob = r => !Z.bladGrenlandii(stan, n, r) && Z.cenaGrenlandii(stan, n, r) <= Math.max(budzet, r === 'inwestycja' ? 0 : N.skarb * 0.6) && Z.akcja(stan, n, { typ: 'ekspansja', co: 'grl', r }).ok;
      if (x.st === 'nie' && w >= G.stow.wplywy) rob('stow'); else if (x.st === 'aut' && w >= G.referendum.wplywy && Z.szansaNiepodleglosci(stan, n) >= 0.45) rob('referendum'); else if (x.st === 'aut' && Z.szansaKupna(stan, n) >= 0.5) rob('kupno'); else if (w < 70) rob('inwestycja');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
