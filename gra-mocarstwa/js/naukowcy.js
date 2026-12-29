// ============================================================================
//  MOCARSTWA – naukowcy: przydział do zadań, doświadczenie, wybitni uczeni, patenty, wyjazdy i przyjazdy
//  Badania i drzewko: js/nauka.js. Okno: js/okno-nauki.js. Objaśnienia: js/opisy.js.
//  Stan: N.nk = { d: doświadczenie 0–100, t: naukowcy (tys.) z poprzedniej tury, p: { bad, prz, woj, zdr } w %, plan: przydział od następnej tury, pod: tura ostatniego podkupienia, mig: tys. w ostatniej turze }
//    stan.ucz = { r: [wolni uczeni], w: { uczony: [państwo, od tury] } }, stan.pat = { technologia: { n: właściciel, do: tura, pl: [kto płaci] } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, los, doplata, perk } = W;
  const F = Z.ZASADY.badacze = {
    // doświadczenie: tempo badań rośnie od ×1 (0) do ×2 (100); co turę „tura” + szkoły i laboratoria (ZASADY.kraj.szkoly.badacze), po badaniu „badanie”; nowi mają „nowi”
    start: 20, tura: 0.4, badanie: 1.5, nowi: 10,
    przydzial: { bad: 40, prz: 30, woj: 15, zdr: 15 },
    // skutek za każde 10 tys. naukowców w danym zadaniu (× 0,7–1,2 zależnie od doświadczenia), najwyżej „max”
    skutki: { prz: { pkb: 0.012, fabryki: 0.02 }, woj: { sila: 0.018, doswiadczenie: 0.03 }, zdr: { ludnosc: 0.035, poparcie: 0.12 } },
    max: { pkb: 0.07, fabryki: 0.15, sila: 0.09, doswiadczenie: 0.2, ludnosc: 0.25, poparcie: 1 },
    uczeni: { max: 3, rynek: 4, coIle: 3, koszt: 22, tempo: 0.3, podkup: { koszt: 34, szansa: 0.5, relacje: 12, przerwa: 4, ochrona: 5 }, odejscie: 0.12 },
    patent: { tury: 12, udzial: 0.02 },
    wyjazdy: { prog: -0.15, dobre: 0.2, naTure: 0.025, przyjazd: 0.03, wojna: 0.35, zakazy: 0.25, dyktatura: 0.1, prasa: 0.1, budzet: 0.12, uczelnia: 0.08, uczelnieMax: 0.24 }
  };
  Z.ZADANIA_NAUKI = { bad: ['Badania', '🔬'], prz: ['Przemysł', '🏭'], woj: ['Wojsko', '🎖️'], zdr: ['Zdrowie', '🩺'] };
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa;
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  Z.ileNaukowcow = N => Math.max(0, Z.wartoscDzialu('technologia', N.d.technologia + ((N.ul || {}).technologia || 0)));   // w tys.

  // ---- Doświadczenie i przydział ---------------------------------------------------------------------------------------------------
  Z.doswiadczenieNauki = N => (N.nk ? N.nk.d : F.start);
  Z.tempoDoswiadczenia = N => 1 + Z.doswiadczenieNauki(N) / 100;
  Z.udzialBadan = N => (N.nk ? N.nk.p.bad / F.przydzial.bad : 1);
  // skutki pracy naukowców poza badaniami; p = przydział (domyślnie obecny)
  Z.skutkiNaukowcow = function (stan, n, p) {
    const N = stan.narody[n], w = {}; if (!N.nk) return w; const q = p || N.nk.p, tys = Z.ileNaukowcow(N) / 10, d = 0.7 + N.nk.d / 200;
    for (const [z, S] of Object.entries(F.skutki)) for (const [k, v] of Object.entries(S)) { const x = Math.round(Math.min(F.max[k], v * tys * q[z] / 100 * d) * 1000) / 1000; if (x) w[k] = x; }
    return w;
  };
  Z.przyrostDoswiadczenia = (stan, n) => Math.round((F.tura + Z.naukaBadaczy(stan, n)) * (1 - Z.doswiadczenieNauki(stan.narody[n]) / 100) * 100) / 100;
  Z.haki.kraj.push((stan, n, dodaj) => {
    const N = stan.narody[n]; if (!N.nk) return; const m = Z.skutkiNaukowcow(stan, n); if (Object.keys(m).length) dodaj('naukowcy', {}, m);
    for (const id of Z.uczeniPanstwa(stan, n)) { const U = Z.uczony(stan, id); if (U) dodaj(U.nazwa, {}, Z.DZIEDZINY[U.gal]); }
  });

  // ---- Wybitni uczeni: w dawnych epokach prawdziwi, w 2026 zmyśleni -------------------------------------------------------------------
  Z.DZIEDZINY = { wojsko: { sila: 0.03 }, gospodarka: { pkb: 0.025 }, spoleczenstwo: { poparcie: 0.5 }, wywiad: { zwiad: 0.04 }, energia: { prad: 0.1 }, ekspansja: { eksCena: 0.08 }, medycyna: { ludnosc: 0.12 }, informatyka: { podatki: 0.025 } };
  Z.UCZENI = {
    1914: { energia: ['Maria Skłodowska-Curie', 'Albert Einstein', 'Ernest Rutherford', 'Nikola Tesla'], medycyna: ['Karl Landsteiner', 'Kazimierz Funk', 'Shibasaburō Kitasato', 'Iwan Pawłow'], informatyka: ['Emmy Noether', 'Agner Erlang', 'Jagadish Chandra Bose'], ekspansja: ['Fridtjof Nansen', 'Konstantin Ciołkowski'], gospodarka: ['Carl Bosch', 'Frederick Taylor'], wojsko: ['Nikołaj Żukowski', 'Ludwig Prandtl'], spoleczenstwo: ['Maria Montessori', 'John Dewey'], wywiad: ['Étienne Bazeries'] },
    1936: { energia: ['Enrico Fermi', 'Irène Joliot-Curie', 'Niels Bohr', 'Piotr Kapica'], medycyna: ['Alexander Fleming', 'Howard Florey', 'Ludwik Hirszfeld'], informatyka: ['Alan Turing', 'Stefan Banach', 'Konrad Zuse'], ekspansja: ['Auguste Piccard', 'Robert Goddard', 'Siergiej Korolow'], gospodarka: ['John Maynard Keynes', 'Wallace Carothers'], wojsko: ['Frank Whittle', 'Robert Watson-Watt'], spoleczenstwo: ['Margaret Mead', 'Lew Wygotski'], wywiad: ['Marian Rejewski', 'William Friedman'] },
    1945: { energia: ['Robert Oppenheimer', 'Lew Landau', 'Lise Meitner'], medycyna: ['Selman Waksman', 'Jonas Salk', 'Gerty Cori'], informatyka: ['John von Neumann', 'Grace Hopper', 'Claude Shannon'], ekspansja: ['Harald Sverdrup', 'Siergiej Korolow', 'Jacques Cousteau'], gospodarka: ['Norman Borlaug', 'Wassily Leontief'], wojsko: ['Igor Sikorski', 'Andriej Tupolew'], spoleczenstwo: ['Abraham Maslow', 'Margaret Mead'], wywiad: ['Joan Clarke', 'William Friedman'] },
    1962: { energia: ['Andriej Sacharow', 'Maria Goeppert-Mayer', 'Abdus Salam'], medycyna: ['Albert Sabin', 'Rosalyn Yalow', 'Frederick Sanger'], informatyka: ['Grace Hopper', 'Jack Kilby', 'Claude Shannon'], ekspansja: ['Katherine Johnson', 'James Van Allen', 'Siergiej Korolow', 'Jacques Piccard'], gospodarka: ['Norman Borlaug', 'Milton Friedman'], wojsko: ['Clarence Johnson', 'Andriej Tupolew'], spoleczenstwo: ['Margaret Mead', 'Jean Piaget'], wywiad: ['Edwin Land'] },
    2026: { energia: ['Ilse Morwenn', 'Tadeo Quispari', 'Radosz Wielgomir'], medycyna: ['Amara Diolunde', 'Henrike Solvang', 'Kaito Muramori'], informatyka: ['Noor Haldane', 'Ziyan Feirou', 'Mirela Ostravec'], ekspansja: ['Bram Ostervik', 'Leilani Kahoano', 'Sanja Vukmerić'], gospodarka: ['Oluwa Bankoré', 'Piet Vandermolen'], wojsko: ['Gideon Straßmark', 'Yareli Montenuño'], spoleczenstwo: ['Ines Cabrallo', 'Aarav Deshmane'], wywiad: ['Orla Finnerack', 'Timur Bekzatov'] }
  };
  const spisU = {};
  const epokaU = stan => { const r = Z.scen(stan).rok; return r >= 2000 ? 2026 : r >= 1960 ? 1962 : r >= 1945 ? 1945 : r >= 1930 ? 1936 : 1914; };
  const lista = stan => { const e = epokaU(stan); return spisU[e] || (spisU[e] = Object.entries(Z.UCZENI[e]).flatMap(([gal, l]) => l.map((nazwa, i) => ({ id: `${gal}-${i}`, gal, nazwa })))); };
  Z.wszyscyUczeni = lista;
  Z.uczony = (stan, id) => lista(stan).find(u => u.id === id) || null;
  Z.uczeniPanstwa = (stan, n) => (stan.ucz ? Object.keys(stan.ucz.w).filter(id => stan.ucz.w[id][0] === n) : []);
  Z.wolniUczeni = stan => (stan.ucz ? stan.ucz.r : []);
  Z.tempoGalezi = (stan, n, gal) => 1 + F.uczeni.tempo * Z.uczeniPanstwa(stan, n).filter(id => Z.uczony(stan, id) && Z.uczony(stan, id).gal === gal).length + (Z.premiaUczelni ? Z.premiaUczelni(stan, n, gal) : 0);   // uczeni i uczelnie z tą specjalizacją
  Z.cenaUczonego = (stan, n, podkup) => zaokr((podkup ? F.uczeni.podkup.koszt : F.uczeni.koszt) * (1 + 0.25 * Z.uczeniPanstwa(stan, n).length) * doplata(stan.narody[n]));
  // państwo przyciąga ludzi nauki albo ich wypycha: około −1…+1
  Z.warunkiNauki = function (stan, n) {
    const N = stan.narody[n], kr = Z.kraj(stan, n), Q = F.wyjazdy, l = [['poparcie', ogr((Z.poparcieProc(N) - 50) / 50, -1, 1) * 0.8]];
    if (Z.wrogowie(stan, n).length) l.push(['wojna', -Q.wojna]);
    if (kr) { const u = id => kr.ust.some(x => x.id === id); if (u('cenzura')) l.push(['cenzura', -Q.zakazy]); if (u('prasa')) l.push(['wolna prasa', Q.prasa]); if (kr.u === 'dyktatura') l.push(['dyktatura', -Q.dyktatura]); l.push(['pieniądze na naukę', kr.b.nau ? Q.budzet : -Q.budzet]); }
    const uc = Math.min(Q.uczelnieMax, Q.uczelnia * (N.bud.uczelnia || 0)); if (uc) l.push(['uczelnie', uc]);
    return { v: Math.round(l.reduce((a, x) => a + x[1], 0) * 100) / 100, l };
  };
  Z.szansaPodkupienia = (stan, n, id) => { const x = stan.ucz && stan.ucz.w[id]; return x ? Math.round(ogr(F.uczeni.podkup.szansa + (Z.warunkiNauki(stan, n).v - Z.warunkiNauki(stan, x[0]).v) * 0.4, 0.1, 0.85) * 100) / 100 : 0; };
  Z.bladUczonego = function (stan, n, id) {
    const N = stan.narody[n], U = Z.uczony(stan, id), Q = F.uczeni; if (!N.nk) return 'Uczonych zatrudniają tylko mocarstwa.'; if (!U || !stan.ucz) return 'Nie ma takiej osoby.';
    const x = stan.ucz.w[id]; if (x && x[0] === n) return 'Już pracuje dla ciebie.'; if (!x && !stan.ucz.r.includes(id)) return 'Teraz nie szuka pracy.';
    if (Z.uczeniPanstwa(stan, n).length >= Q.max) return `Najwyżej ${Q.max} wybitnych uczonych.`;
    if (x) { if (stan.runda < x[1] + Q.podkup.ochrona) return `Ma umowę jeszcze przez ${tur(x[1] + Q.podkup.ochrona - stan.runda)}.`; if (N.nk.pod !== undefined && stan.runda < N.nk.pod + Q.podkup.przerwa) return `Następna próba za ${tur(N.nk.pod + Q.podkup.przerwa - stan.runda)}.`; }
    const c = Z.cenaUczonego(stan, n, !!x); return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  const odswiez = (stan, n) => { if (stan.narody[n].kr) { Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); } };
  AKCJE.naukowcyPlan = function (stan, n, a, N) {
    if (!N.nk) return zle('Tylko dla mocarstw.'); const p = {}; let suma = 0;
    for (const z of Object.keys(Z.ZADANIA_NAUKI)) { const v = Math.round(+(a.p || {})[z]); if (!(v >= 0 && v <= 100)) return zle('Podaj część od 0 do 100%.'); p[z] = v; suma += v; }
    if (suma !== 100) return zle('Razem musi być 100%.');
    N.nk.plan = p; if (Object.keys(p).every(z => p[z] === N.nk.p[z])) delete N.nk.plan;
    return { ok: true, tekst: N.nk.plan ? 'Nowy przydział naukowców ruszy od następnej tury.' : 'Przydział bez zmian.' };
  };
  AKCJE.uczony = function (stan, n, a, N) {
    const U = Z.uczony(stan, a.id);
    if (a.co === 'zwolnij') { if (!U || !stan.ucz || (stan.ucz.w[a.id] || [])[0] !== n) return zle('Ta osoba u ciebie nie pracuje.'); delete stan.ucz.w[a.id]; odswiez(stan, n); return { ok: true, tekst: `${U.nazwa}: koniec współpracy.` }; }
    if (a.co !== 'zatrudnij') return zle('Nieznane polecenie.');
    const b = Z.bladUczonego(stan, n, a.id); if (b) return zle(b);
    const x = stan.ucz.w[a.id], c = Z.cenaUczonego(stan, n, !!x); N.skarb = zaokr(N.skarb - c);
    if (x) {
      const byl = x[0], udane = los(stan) < Z.szansaPodkupienia(stan, n, a.id); N.nk.pod = stan.runda; Z.zmienRelacje(stan, n, byl, -F.uczeni.podkup.relacje);
      raport(stan.narody[byl], `🧑‍🔬 ${N.nazwa} ${udane ? 'podkupuje ci' : 'próbuje podkupić'}: ${U.nazwa}.`);
      if (!udane) return { ok: true, udane, tekst: `${U.nazwa} odmawia. Relacje −${F.uczeni.podkup.relacje}.` };
      stan.ucz.w[a.id] = [n, stan.runda]; odswiez(stan, byl);
    } else { stan.ucz.r = stan.ucz.r.filter(i => i !== a.id); stan.ucz.w[a.id] = [n, stan.runda]; }
    odswiez(stan, n); wpis(stan, `🧑‍🔬 ${U.nazwa} pracuje teraz dla: ${N.nazwa}.`, 'dyplomacja', [n].concat(x ? [x[0]] : []));
    return { ok: true, udane: true, tekst: `${U.nazwa} pracuje dla ciebie: ${Z.opisSkutkow(Z.DZIEDZINY[U.gal]).map(q => q.t).join(', ')}, badania „${Z.drzewko(stan)[U.gal].nazwa}” szybsze o ${Math.round(F.uczeni.tempo * 100)}%.` };
  };

  // ---- Patenty: pierwszy na świecie zarabia na następnych ---------------------------------------------------------------------------
  Z.patentAktywny = (stan, id) => { const P = (stan.pat || {})[id]; return P && P.do >= stan.runda && stan.narody[P.n].zyje ? P : null; };
  Z.oplataPatentu = (stan, id) => zaokr(Z.ZASADY.badania.pieniadze[Z.technologia(stan, id).i] * F.patent.udzial * Math.max(1, stan.infl || 1), 100);
  const placi = (stan, P, x) => stan.narody[x].zyje && !Z.wWojnie(stan, P.n, x) && !Z.sankcje(stan, P.n, x);
  // { dostaje, placi, moje: [{ id, ile, kto }], cudze: [{ id, n, ile }] }
  Z.patenty = function (stan, n) {
    const w = { dostaje: 0, placi: 0, moje: [], cudze: [] };
    for (const id of Object.keys(stan.pat || {})) {
      const P = Z.patentAktywny(stan, id); if (!P) continue; const o = Z.oplataPatentu(stan, id);
      if (P.n === n) { const kto = P.pl.filter(x => placi(stan, P, x)); w.moje.push({ id, kto, ile: zaokr(o * kto.length, 100), do: P.do }); w.dostaje += o * kto.length; }
      else if (P.pl.includes(n) && placi(stan, P, n)) { w.cudze.push({ id, n: P.n, ile: o, do: P.do }); w.placi += o; }
    }
    w.dostaje = zaokr(w.dostaje, 100); w.placi = zaokr(w.placi, 100); return w;
  };
  Z.haki.dochod.push((stan, n) => { if (!stan.pat || !stan.narody[n].nk) return 0; const p = Z.patenty(stan, n); return zaokr(p.dostaje - p.placi); });
  // js/nauka.js: ktoś właśnie poznał technologię; obca = licencja (już zapłacona)
  Z.przyPoznaniu = function (stan, n, id, x, obca) {
    const N = stan.narody[n]; if (N.nk && !obca) N.nk.d = Math.min(100, Math.round((N.nk.d + F.badanie + x.i * 0.5) * 10) / 10);
    const P = Z.patentAktywny(stan, id);
    if (P) { if (!obca && P.n !== n && !P.pl.includes(n)) P.pl.push(n); return; }
    if (obca || (stan.pat || {})[id] || Z.ktoZna(stan, id).some(k => k !== n)) return;
    (stan.pat = stan.pat || {})[id] = { n, do: stan.runda + F.patent.tury - 1, pl: [] }; N.licz.patenty = (N.licz.patenty || 0) + 1;
    raport(N, `📜 Przełom: „${x.T.nazwa}” to twój patent na ${tur(F.patent.tury)}. Następni będą płacić co turę.`);
    if (x.i >= 2) wpis(stan, `📜 Pierwsze na świecie: ${x.T.nazwa} (${N.nazwa}).`, 'wazne', [n]);
  };

  // ---- Tura i runda -----------------------------------------------------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    const K = N.nk; if (!K) return;
    const t = Z.ileNaukowcow(N), d0 = K.d; if (t > K.t * 1.003 && K.t > 0) K.d = (K.d * K.t + F.nowi * (t - K.t)) / t; K.t = Math.round(t * 100) / 100;
    K.d = Math.round(ogr(K.d + Z.przyrostDoswiadczenia(stan, n), 0, 100) * 10) / 10;
    if (K.plan) { K.p = K.plan; delete K.plan; raport(N, '🔬 Naukowcy pracują już według nowego przydziału.'); }
    if (Math.floor(K.d / 25) > Math.floor(d0 / 25)) raport(N, `🎓 Doświadczenie naukowców: ${Math.round(K.d)}. Badania idą ${Z.liczba(1 + K.d / 100, 2)} raza szybciej.`);
    odswiez(stan, n);
  });
  Z.haki.runda.push(stan => {
    if (!stan.ucz) return; const Q = F.wyjazdy, l = Z.scen(stan).grywalne.filter(n => stan.narody[n].zyje && stan.narody[n].nk).map(n => ({ n, N: stan.narody[n], v: Z.warunkiNauki(stan, n).v }));
    // wyjazdy i przyjazdy
    let pula = 0; for (const x of l) { delete x.N.nk.mig; if (stan.runda < 4 || x.v >= Q.prog) continue; const ile = Math.round(Z.ileNaukowcow(x.N) * Q.naTure * Math.min(1, Q.prog - x.v + 0.3) * 100) / 100; if (ile < 0.05) continue; W.dodajUlamek(x.N, 'technologia', -ile / Z.DZIALY.technologia.jedn.krok); x.N.nk.mig = -ile; pula += ile; raport(x.N, `🧳 Naukowcy wyjeżdżają: ${Z.liczba(ile, 1)} tys. w tej turze.`); }
    const chc = l.filter(x => x.v >= Q.dobre), suma = chc.reduce((a, x) => a + x.v, 0);
    if (pula > 0) for (const x of chc) { const ile = Math.round(Math.min(pula * x.v / suma, Z.ileNaukowcow(x.N) * Q.przyjazd) * 100) / 100; if (ile < 0.02) continue; W.dodajUlamek(x.N, 'technologia', ile / Z.DZIALY.technologia.jedn.krok); x.N.nk.mig = ile; if (ile >= 0.3) raport(x.N, `🧳 Przyjeżdżają naukowcy z zagranicy: ${Z.liczba(ile, 1)} tys.`); }
    // uczeni: przy złych warunkach odchodzą; co kilka tur zmienia się lista szukających pracy
    const U = stan.ucz;
    for (const id of Object.keys(U.w)) { const n = U.w[id][0], N = stan.narody[n]; if (!N.zyje) { delete U.w[id]; continue; } if (stan.runda > U.w[id][1] + 3 && Z.warunkiNauki(stan, n).v < Q.prog - 0.15 && los(stan) < F.uczeni.odejscie) { delete U.w[id]; odswiez(stan, n); raport(N, `🧳 ${Z.uczony(stan, id).nazwa} wyjeżdża z kraju.`); if (U.r.length < F.uczeni.rynek) U.r.push(id); } }
    if (stan.runda % F.uczeni.coIle === 0 || U.r.length < 2) { if (U.r.length >= F.uczeni.rynek) U.r.shift(); const w = lista(stan).map(u => u.id).filter(id => !U.w[id] && !U.r.includes(id)); if (w.length && U.r.length < F.uczeni.rynek) U.r.push(w[Math.floor(los(stan) * w.length)]); }
    if (stan.pat) for (const [id, P] of Object.entries(stan.pat)) { if (P.do + 1 === stan.runda) { raport(stan.narody[P.n], `📜 Patent wygasa: ${Z.technologia(stan, id).T.nazwa}.`); } if (P.pl.length && P.do < stan.runda) P.pl = []; }
  });
  function uzupelnij(stan) {
    for (const n of Z.scen(stan).grywalne) { const N = stan.narody[n]; if (N && N.zyje && N.bad && !N.nk) { N.nk = { d: F.start, t: Math.round(Z.ileNaukowcow(N) * 100) / 100, p: Object.assign({}, F.przydzial) }; Z.przeliczKraj(stan, n); } }
    if (!stan.ucz) { const l = lista(stan).map(u => u.id), r = []; let h = Math.floor(stan.los || 1) >>> 0; while (r.length < F.uczeni.rynek) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const id = l[(h >>> 8) % l.length]; if (!r.includes(id)) r.push(id); } stan.ucz = { r, w: {} }; }
    return stan;
  }
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = ust => uzupelnij(nowa(ust)); Z.dostosujZapis = stan => { const s = dostosuj(stan); return s && s.narody ? uzupelnij(s) : s; }; }
  Z.haki.upadek.push((stan, n) => { delete stan.narody[n].nk; if (stan.ucz) for (const id of Object.keys(stan.ucz.w)) if (stan.ucz.w[id][0] === n) delete stan.ucz.w[id]; });

  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!N.nk) return;
    if (Z.warunkiNauki(stan, n).v < F.wyjazdy.prog) dodaj({ id: 'wyj', w: 55, t: 'Naukowcy wyjeżdżają z kraju. Popraw poparcie albo warunki pracy.', okno: 'nauka:ludzie' });
    if (stan.runda > 3 && Z.uczeniPanstwa(stan, n).length < F.uczeni.max && N.skarb > Z.cenaUczonego(stan, n) * 2 && Z.wolniUczeni(stan).length) dodaj({ id: 'ucz', w: 42, t: 'Wybitni uczeni szukają pracy.', okno: 'nauka:ludzie' });
  });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    const nauka = AI.nauka;
    AI.nauka = function (stan, n, N) {
      nauka(stan, n, N); if (!N.nk) return; const g = k => A0.gust(stan, n, 'nk' + k), wojna = Z.wrogowie(stan, n).length > 0;
      const cel = wojna ? { bad: 30, prz: 25, woj: 35, zdr: 10 } : g('b') > 0.6 ? { bad: 55, prz: 25, woj: 10, zdr: 10 } : g('p') > 0.6 ? { bad: 35, prz: 45, woj: 10, zdr: 10 } : F.przydzial;
      if (stan.runda > 2 && Object.keys(cel).some(z => cel[z] !== (N.nk.plan || N.nk.p)[z])) Z.akcja(stan, n, { typ: 'naukowcyPlan', p: Object.assign({}, cel) });
      if (stan.runda > 3 && Z.uczeniPanstwa(stan, n).length < F.uczeni.max && N.skarb > Z.cenaUczonego(stan, n) * 2.2 + 15 && Z.wolniUczeni(stan).length) Z.akcja(stan, n, { typ: 'uczony', co: 'zatrudnij', id: Z.wolniUczeni(stan).slice().sort((a, b) => g(b) - g(a))[0] });
      else if (N.skarb > Z.cenaUczonego(stan, n, true) * 3 && g('k' + stan.runda % 7) > 0.85 && Z.uczeniPanstwa(stan, n).length < 2) { const id = Object.keys(stan.ucz.w).find(i => { const x = stan.ucz.w[i][0]; return x !== n && Z.relacja(stan, n, x) < -10 && !Z.bladUczonego(stan, n, i) && Z.szansaPodkupienia(stan, n, i) >= 0.5; }); if (id) Z.akcja(stan, n, { typ: 'uczony', co: 'zatrudnij', id }); }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
