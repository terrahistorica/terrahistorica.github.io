// ============================================================================
//  MOCARSTWA – zadania z nowszych części gry: ekspansja, badania, wojna w sieci, atom, kolej, igrzyska
//  Dochodzą do zadań z js/logika.js (Z.ZADANIA): te same zasady losowania, wymiany i nagród.
//  Liczniki (N.licz): placowkiE, polaE, koalicjeE, wladza, wielkie, patenty, cyber, linie, stacje, medale, igrzyska
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, A = Z.ZASADY;
  const licz = (N, k) => N.licz[k] || 0, start = (N, ...k) => Object.fromEntries(k.map(x => [x, licz(N, x)]));
  const przyrost = (N, z, k, cel, opis) => ({ opis: `${opis}: ${cel}`, jest: licz(N, k) - (z[k] || 0), cel });
  const moc = (stan, n) => Z.mocarstwo(stan, n), bojowe = (N, cel) => ({ opis: `Udane operacje bojowe: ${cel}`, jest: licz(N, 'bojowe'), cel });
  // stan ekspansji: liczy się to, co masz teraz
  const moje = (stan, n) => (stan.eks ? Z.placowkiEkspansji(stan, n) : []), obszary = (stan, n) => new Set(moje(stan, n).map(id => Z.SEKTORY[id].o)).size;
  const prowadzi = (stan, n) => moje(stan, n).filter(id => Z.prowadzi(stan, id) === n).length, wSieci = (stan, n) => moje(stan, n).filter(id => Z.SEKTORY[id].o === 'cyber').length;
  const badania = N => (N.bad ? N.bad.zn.length : 0), jestSiec = stan => Z.obszary(stan).includes('cyber'), miasta = (stan, n) => Z.miasta(stan, n).filter(m => !m.wl).length;
  const bazy = (stan, n) => Math.max(0, ...moje(stan, n).map(id => Z.poziomPola(stan, n, id, 'baza')));
  const wszystkieBadania = stan => Object.values(Z.drzewko(stan)).reduce((a, g) => a + g.l.length, 0);

  // Zadania główne: rozbudowa i operacje bojowe, jak w pozostałych
  Object.assign(Z.ZADANIA.duze, {
    noweZiemie: { pkt: 30, nazwa: 'Zdobywca nowych ziem', temat: 'eks', nowe: (stan, n, N) => (moc(stan, n) ? start(N, 'polaE') : null),
      czesci: (stan, n, N, z) => [{ opis: 'Obszary ekspansji z twoją placówką: 4', jest: obszary(stan, n), cel: 4 }, { opis: 'Miejsca, w których prowadzisz: 5', jest: prowadzi(stan, n), cel: 5 }, przyrost(N, z, 'polaE', 6, 'Budynki na polach (nowe i rozbudowane)'), bojowe(N, 4)] },
    wiedza: { pkt: 30, nazwa: 'Państwo wiedzy', temat: 'nauka', nowe: (stan, n, N) => (N.bad ? Object.assign(start(N, 'patenty'), { bad: badania(N) }) : null),
      czesci: (stan, n, N, z) => [{ opis: 'Nowe badania: 10', jest: badania(N) - z.bad, cel: 10 }, przyrost(N, z, 'patenty', 2, 'Patenty (badania pierwsze na świecie)'), { opis: 'Wybitni uczeni: 2', jest: Z.uczeniPanstwa(stan, n).length, cel: 2 }, bojowe(N, 4)] },
    cyfrowa: { pkt: 30, nazwa: 'Potęga cyfrowa', temat: 'cyber', nowe: (stan, n, N) => (moc(stan, n) && jestSiec(stan) ? start(N, 'cyber') : null),
      czesci: (stan, n, N, z) => [{ opis: 'Placówki w cyberprzestrzeni: 2', jest: wSieci(stan, n), cel: 2 }, przyrost(N, z, 'cyber', 4, 'Udane cyberataki'), { opis: 'Obrona sieci na poziomie 3', jest: stan.eks ? Z.obronaSieci(stan, n) : 0, cel: 3 }, bojowe(N, 4)] },
    stalIPrad: { pkt: 30, nazwa: 'Kraj torów i stacji', temat: 'kolej', nowe: (stan, n, N) => (miasta(stan, n) >= 3 ? start(N, 'linie', 'stacje') : null),
      czesci: (stan, n, N, z) => [{ opis: 'Kolej na poziomie 3', jest: N.kolej || 0, cel: 3 }, przyrost(N, z, 'linie', 2, 'Nowe linie kolejowe'), przyrost(N, z, 'stacje', 10, 'Stacje (nowe i rozbudowane)'), bojowe(N, 4)] }
  });
  const eks = (pkt, ...k) => (stan, n, N) => (moc(stan, n) ? Object.assign(start(N, ...k), { pkt }) : null);
  Object.assign(Z.ZADANIA.male, {
    placowki: { nazwa: 'Nowe przyczółki', temat: 'eks', nowe: eks(10, 'placowkiE'), czesci: (stan, n, N, z) => [przyrost(N, z, 'placowkiE', 5, 'Zbuduj lub rozbuduj placówki w ekspansji')] },
    kierunki: { nazwa: 'Cztery strony świata', temat: 'eks', nowe: (stan, n) => (moc(stan, n) && obszary(stan, n) < 2 ? { pkt: 10 } : null), czesci: (stan, n) => [{ opis: 'Miej placówki w 3 obszarach ekspansji', jest: obszary(stan, n), cel: 3 }] },
    pola: { nazwa: 'Budowniczy', temat: 'eks', nowe: eks(10, 'polaE'), czesci: (stan, n, N, z) => [przyrost(N, z, 'polaE', 4, 'Postaw lub rozbuduj budynki na polach placówek')] },
    wladza: { nazwa: 'Gospodarz obszaru', temat: 'eks', nowe: eks(12, 'wladza'), czesci: (stan, n, N, z) => [{ opis: 'Zdobądź władzę nad obszarem ekspansji (sam albo w koalicji)', jest: licz(N, 'wladza') - z.wladza, cel: 1 }] },
    wspolnie: { nazwa: 'Wspólny front', temat: 'eks', nowe: eks(8, 'koalicjeE'), czesci: (stan, n, N, z) => [przyrost(N, z, 'koalicjeE', 2, 'Zawrzyj koalicje o obszar')] },
    daleko: { nazwa: 'Daleka straż', temat: 'eks', nowe: (stan, n) => (moc(stan, n) && bazy(stan, n) < 1 ? { pkt: 10 } : null), czesci: (stan, n) => [{ opis: 'Baza wojskowa na polu placówki: poziom 2', jest: bazy(stan, n), cel: 2 }] },
    stulecie: { nazwa: 'Dzieło stulecia', temat: 'eks', nowe: eks(12, 'wielkie'), czesci: (stan, n, N, z) => [przyrost(N, z, 'wielkie', 1, 'Ukończ wielki projekt')] },
    postep: { nazwa: 'Postęp', temat: 'nauka', nowe: (stan, n, N) => (N.bad && badania(N) + 5 <= wszystkieBadania(stan) ? { bad: badania(N), pkt: 10 } : null), czesci: (stan, n, N, z) => [{ opis: 'Ukończ badania: 5', jest: badania(N) - z.bad, cel: 5 }] },
    patent: { nazwa: 'Pierwsi na świecie', temat: 'nauka', nowe: (stan, n, N) => (N.bad ? Object.assign(start(N, 'patenty'), { pkt: 12 }) : null), czesci: (stan, n, N, z) => [przyrost(N, z, 'patenty', 2, 'Zdobądź patenty (badania pierwsze na świecie)')] },
    umysly: { nazwa: 'Wielkie umysły', temat: 'nauka', nowe: (stan, n, N) => (N.bad && Z.uczeniPanstwa(stan, n).length < 1 ? { pkt: 10 } : null), czesci: (stan, n) => [{ opis: 'Zatrudnij 2 wybitnych uczonych', jest: Z.uczeniPanstwa(stan, n).length, cel: 2 }] },
    cyberwojsko: { nazwa: 'Cyberwojsko', temat: 'cyber', nowe: (stan, n, N) => (moc(stan, n) && jestSiec(stan) ? Object.assign(start(N, 'cyber'), { pkt: 10 }) : null), czesci: (stan, n, N, z) => [przyrost(N, z, 'cyber', 3, 'Przeprowadź udane cyberataki')] },
    mur: { nazwa: 'Mur w sieci', temat: 'cyber', nowe: (stan, n) => (moc(stan, n) && jestSiec(stan) && !(stan.eks && Z.obronaSieci(stan, n)) ? { pkt: 8 } : null), czesci: (stan, n) => [{ opis: 'Rozbuduj obronę sieci do poziomu 3', jest: stan.eks ? Z.obronaSieci(stan, n) : 0, cel: 3 }] },
    reaktor: { nazwa: 'Ciepło z atomu', temat: 'atom', nowe: (stan, n, N) => (!Z.cieplownie(N).length ? { pkt: 12 } : null), czesci: (stan, n, N) => [{ opis: 'Elektrownia atomowa na poziomie 2', jest: Z.poziomAtomu(stan, n), cel: 2 }, { opis: 'Ciepłownia atomowa: 1', jest: Z.cieplownie(N).length, cel: 1 }] },
    linie: { nazwa: 'Drogi żelazne', temat: 'kolej', nowe: (stan, n, N) => (miasta(stan, n) >= 3 && (N.lin || []).length < 2 ? Object.assign(start(N, 'linie'), { pkt: 8 }) : null), czesci: (stan, n, N, z) => [przyrost(N, z, 'linie', 2, 'Zbuduj linie kolejowe')] },
    stacje: { nazwa: 'Zawiadowca', temat: 'kolej', nowe: (stan, n, N) => (miasta(stan, n) >= 2 ? Object.assign(start(N, 'stacje'), { pkt: 8 }) : null), czesci: (stan, n, N, z) => [przyrost(N, z, 'stacje', 5, 'Zbuduj lub rozbuduj stacje')] },
    igrzyska: { nazwa: 'Święto sportu', temat: 'igrzyska', nowe: eks(12, 'medale', 'igrzyska'), czesci: (stan, n, N, z) => [{ opis: 'Stań na podium igrzysk albo je zorganizuj', jest: licz(N, 'medale') - z.medale + licz(N, 'igrzyska') - z.igrzyska, cel: 1 }] }
  });

  // Komputer: tematy obecnych zadań (js/ekspansja-koalicje.js i js/ekspansja-pola.js chętniej wtedy inwestują), a operacje bojowe i kolej jak przy pozostałych zadaniach
  Z.maZadanieZ = (stan, n, temat) => Z.zadaniaNarodu(stan.narody[n]).some(z => (Z.ZADANIA.duze[z.t] || Z.ZADANIA.male[z.t] || {}).temat === temat);
  const sprzet = { blackhawk: 4, b2: 1 };
  Object.assign(Z.POTRZEBY_ZADAN, {
    noweZiemie: N => ({ d: { wojsko: 2 }, sprz: sprzet, bojowe: 4 - licz(N, 'bojowe') }), wiedza: N => ({ d: { wojsko: 2, technologia: 7 }, bud: { laboratorium: 2 }, sprz: sprzet, bojowe: 4 - licz(N, 'bojowe') }),
    cyfrowa: N => ({ d: { wojsko: 2 }, sprz: sprzet, bojowe: 4 - licz(N, 'bojowe') }), stalIPrad: N => ({ d: { wojsko: 2 }, sprz: sprzet, kolej: 3, bojowe: 4 - licz(N, 'bojowe') }),
    reaktor: () => ({ bud: { atomowa: 1 }, atom: 2 }), patent: () => ({ bud: { laboratorium: 2 } }), postep: () => ({ bud: { laboratorium: 1 } }), igrzyska: () => ({ miasto: A.igrzyska.miasto })
  });
  const O = Z.EKS.ocena;
  Z.WPLYWY.gdyAI.push(() => { O.push((stan, n, id, S) => (Z.maZadanieZ(stan, n, 'eks') ? 0.2 : 0) + (S.o === 'cyber' && Z.maZadanieZ(stan, n, 'cyber') ? 0.4 : 0)); });
})(typeof window !== 'undefined' ? window : globalThis);
