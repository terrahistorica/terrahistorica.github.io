// ============================================================================
//  MOCARSTWA – drogi do zwycięstwa (etap 3: hegemon, gospodarka, nauka, przywódca świata, nagrody za zadania, wyścig, alarm, cele komputera, historia)
//  Droga = Z.DROGI[id] = { nazwa, ikona, opis, tury (ile tur utrzymać warunek; 0 = wygrana od razu), tajna, final,
//    stan(stan, n) → { czesci: [{ opis, jest, cel, jedn }], ok, p (opcjonalnie własny postęp 0–1) } }
//  Stan: stan.zw = { wyl: { droga: 1 } (wyłączone przed grą), tr: { droga: { mocarstwo: ile tur trwa warunek } }, cele: { mocarstwo: droga } (komputer),
//    alarm: { 'mocarstwo|droga': tura }, hist: [{ r, t }] (ważne chwile), wyk: { od: tura, n: { mocarstwo: [% w kolejnych turach] } }, wyb (wybory przywódcy) }
//    N.nag = [{ duza, opcje: [{ co, … }] }] – nagrody do wybrania; N.prg = { et (gotowe etapy), za (tury do końca etapu) } – wielki program
//  Apokalipsa (js/apokalipsa.js) jest jedną z dróg, ale o wygranej decyduje jej zegar. Etap 4: js/drogi.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr, ogr, wpis, los, wybierz } = W;
  const R = Z.ZASADY.zwyciestwo = {
    alarm: 0.7,                              // od tego postępu świat przeszkadza
    alarmRelacje: 3,
    strefaNagroda: 8,                        // tyle punktów strefy wpływów = jedna nagroda do wyboru
    hegemon: { 2026: 0.1, 1936: 0.18, tury: 6 },
    gospodarka: { 2026: 0.05, 1936: 0.08, tury: 6 },
    nauka: { od: 10, koszt: [90, 130, 200, 300, 400], tury: [2, 2, 3, 3, 3], tw: [3, 5, 7, 8, 9], lab: [1, 1, 2, 2, 3], sabotaz: { koszt: 14, szansa: 0.4, tury: 2, max: 2 } },
    przywodca: { od: 32, co: 8, czas: 2, prog: 0.6, kworum: { 2026: 0.4, 1936: 0.62 }, mocarstwo: 2, koszt: 40, relMale: 12, relMoc: 15, przeciw: -5, wplyw: 20, obietnice: { koszt: 18, kraje: 12, relacje: 12, max: 3 } },
    nagrody: { male: 1, duze: 3 },
    historia: 80, wykres: 150
  };
  const naz = (stan, n) => stan.narody[n].nazwa, proc = x => Math.round(x * 100) + '%';
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const zw = Z.zw = stan => stan.zw || (stan.zw = { wyl: {}, tr: {}, cele: {}, alarm: {}, hist: [], wyk: { od: stan.runda, n: {} } });
  Z.drogaWlaczona = (stan, id) => !(((stan.zw || {}).wyl || {})[id]);
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * (stan.narody[n].trud || 1));
  const prog = Z.progDrogi;
  // zapis ważnej chwili do historii partii
  Z.notuj = function (stan, t) { const h = zw(stan).hist; h.push({ r: stan.runda, t: Z.gram(t) }); if (h.length > R.historia) h.splice(1, h.length - R.historia); };

  // ---- Liczby o całym świecie (poza zapisem gry; liczone raz na turę, a w turze człowieka jeszcze raz) ----
  const pamiec = new WeakMap(), bliskoPamiec = new WeakMap();
  Z.swiat = function (stan) {
    const k = (stan.narody[Z.naTurze(stan)] || {}).gracz === 'czlowiek' ? stan.kolej : -1;
    let p = pamiec.get(stan);
    if (!p || p.r !== stan.runda || p.k !== k) {
      p = { r: stan.runda, k, pkb: {}, wyd: {}, suma: 0, sumaWyd: {} };
      for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje) {
        p.suma += p.pkb[n] = Math.max(0, Z.podatki(stan, n).podstawa);
        const w = p.wyd[n] = Z.mocarstwo(stan, n) ? Z.wydobycie(stan, n) : Z.zlozaNarodu(stan, n);   // mniejsze kraje: złoża eksportowe
         for (const [s, q] of Object.entries(w)) p.sumaWyd[s] = (p.sumaWyd[s] || 0) + q;
      }
      pamiec.set(stan, p);
    }
    return p;
  };
  Z.swiatOdNowa = stan => { pamiec.delete(stan); bliskoPamiec.delete(stan); };   // po ręcznej zmianie stanu (testy)
  Z.udzialPkb = (stan, n) => { const s = Z.swiat(stan); return s.suma > 0 ? (s.pkb[n] || 0) / s.suma : 0; };

  // ---- Drogi ------------------------------------------------------------------------------------------------
  Z.DROGI = {};
  Z.DROGI.hegemon = { nazwa: 'Hegemon', ikona: '👑', wplywyAI: 2, tury: R.hegemon.tury, opis: 'mniejsze kraje w twojej strefie', final: 'Mniejsze kraje pytają o zdanie tylko jedną stolicę.',
    stan: (stan, n) => { const jest = Z.krajeHegemona(stan, n), cel = Z.celHegemona(stan); return { ok: jest >= cel, czesci: [{ opis: 'Kraje w strefie', jest, cel }] }; } };
  Z.krajeHegemona = (stan, n) => new Set(Z.strefa(stan, n).concat(Z.satelityNarodu(stan, n).filter(s => Z.malyKraj(stan, s)))).size;
  Z.celHegemona = stan => Math.max(3, Math.ceil(Object.keys(stan.narody).filter(k => !(Z.scen(stan).grywalne || []).includes(k)).length * prog(stan, R.hegemon, 'hegemon')));
  Z.DROGI.gospodarka = { nazwa: 'Potęga gospodarcza', ikona: '💹', wplywyAI: 0.6, tury: R.gospodarka.tury, opis: 'udział w PKB świata', final: 'Świat handluje tak, jak chce jego największa gospodarka.',
    stan: (stan, n) => { const jest = Z.udzialPkb(stan, n) * 100, cel = prog(stan, R.gospodarka, 'gospodarka') * 100; return { ok: jest >= cel, czesci: [{ opis: Z.kontynent && Z.kontynent(stan) ? 'PKB kontynentu' : 'PKB świata', jest, cel, jedn: '%' }] }; } };

  // ---- Nauka: wielki program ------------------------------------------------------------------------------------
  Z.ETAPY_PROGRAMU = { 2026: ['Rakieta nośna', 'Lot załogowy', 'Stacja orbitalna', 'Lądowanie na Księżycu', 'Baza na Księżycu'], 1936: ['Rakieta doświadczalna', 'Silnik na paliwo ciekłe', 'Kosmodrom', 'Lot próbny', 'Pierwszy satelita'] };
  Z.etapyProgramu = stan => Z.ETAPY_PROGRAMU[Z.epoka(stan)];
  Z.program = (stan, n) => stan.narody[n].prg || { et: 0, za: 0 };
  Z.daneProgramu = stan => (Z.programMisji ? Z.programMisji(stan, R.nauka) : R.nauka);   // js/misje.js: w wyzwaniach inne wymagania
  Z.rataProgramu = (stan, n) => { const e = Z.program(stan, n).et, X = Z.daneProgramu(stan); return e >= 5 ? 0 : cena(stan, n, X.koszt[e] / X.tury[e]); };
  const labow = (stan, n) => stan.narody[n].obiekty.filter(o => o.typ === 'laboratorium' && !o.stoi && !o.sab && !o.wl).length;
  Z.bladProgramu = function (stan, n) {
    const p = Z.program(stan, n), X = Z.daneProgramu(stan);
    if (!Z.drogaWlaczona(stan, 'nauka') && !(Z.jestKosmos && Z.jestKosmos(stan))) return 'Ta droga jest wyłączona w tej partii.';   // etapy otwierają też kosmos (js/ekspansja-kosmos.js)
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (stan.runda < X.od) return `Od tury ${X.od}.`;
    if (p.et >= 5) return 'Program ukończony.';
    if (p.za) return 'Etap już trwa.';
    if (Z.techWojska(stan.narody[n]) < X.tw[p.et] - 1e-9) return `Potrzebna technologia wojska ${X.tw[p.et]}.`;
    if (labow(stan, n) < X.lab[p.et]) return `Potrzebne działające laboratoria: ${X.lab[p.et]}.`;
    return stan.narody[n].skarb < Z.rataProgramu(stan, n) ? `Za mało pieniędzy (pierwsza rata ${Z.kasa(Z.rataProgramu(stan, n))}).` : null;
  };
  W.AKCJE.program = function (stan, n, a, N) {
    const bl = Z.bladProgramu(stan, n);
    if (bl) return { ok: false, blad: bl };
    const p = N.prg = N.prg || { et: 0, za: 0 };
    N.skarb = zaokr(N.skarb - Z.rataProgramu(stan, n)); p.za = Z.daneProgramu(stan).tury[p.et]; p.sab = 0;
    return { ok: true, tekst: `${Z.etapyProgramu(stan)[p.et]}: gotowe za ${p.za} ${W.tur(p.za)}.` };
  };
  Z.haki.tura.push((stan, n, N) => {
    const p = N.prg;
    if (!p || !p.za) return;
    if (--p.za <= 0) {
      p.za = 0; p.et++; const nazwa = Z.etapyProgramu(stan)[p.et - 1];
      wpis(stan, `🔭 ${N.nazwa}: ${nazwa} (etap ${p.et} z 5).`, 'wazne', mocarstwa(stan)); Z.notuj(stan, `🔭 ${N.nazwa}: ${nazwa}`);
      return;
    }
    const rata = Z.rataProgramu(stan, n);
    if (N.skarb >= rata) { N.skarb = zaokr(N.skarb - rata); N.raport.push(`🔭 ${Z.etapyProgramu(stan)[p.et]}: rata ${Z.kasa(rata)}, zostało ${p.za} ${W.tur(p.za)}.`); }
    else { p.za++; N.raport.push(`🔭 ⚠ ${Z.etapyProgramu(stan)[p.et]}: brak pieniędzy na ratę (${Z.kasa(rata)}), prace stoją.`); }
  });
  Z.DROGI.nauka = { nazwa: 'Wielki program', ikona: '🔭', wplywyAI: 0.6, tury: 0, opis: 'pięć etapów, każdy płacony w ratach', final: 'Kto pierwszy sięga gwiazd, ten pisze historię.',
    stan: (stan, n) => { const p = Z.program(stan, n), t = Z.daneProgramu(stan).tury[p.et] || 1, jest = p.et + (p.za ? (t - Math.min(t, p.za)) / t : 0); return { ok: p.et >= 5, p: ogr(jest / 5, 0, 1), czesci: [{ opis: 'Etapy', jest: p.et, cel: 5 }] }; } };
  const poz = (N, k) => N.d[k] + ((N.ul || {})[k] || 0);
  Z.szansaSabotazuProgramu = (stan, n, cel) => ogr(R.nauka.sabotaz.szansa + 0.05 * (poz(stan.narody[n], 'wywiadZ') - poz(stan.narody[cel], 'wywiadW')), 0.1, 0.8);
  Z.cenaSabotazuProgramu = (stan, n) => cena(stan, n, R.nauka.sabotaz.koszt);
  Z.bladSabotazuProgramu = function (stan, n, cel) {
    const C = stan.narody[cel];
    if (!C || !C.zyje || cel === n) return 'Nieprawidłowy cel.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (!Z.program(stan, cel).za) return 'Nie trwa tam żaden etap programu.';
    if ((Z.program(stan, cel).sab || 0) >= R.nauka.sabotaz.max) return 'Ten etap jest już dobrze pilnowany.';
    if (stan.narody[n].prgS === stan.runda) return 'Jeden sabotaż programu na turę.';
    return stan.narody[n].skarb < Z.cenaSabotazuProgramu(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaSabotazuProgramu(stan, n))}).` : null;
  };
  W.AKCJE.sabotazProgramu = function (stan, n, a, N) {
    const bl = Z.bladSabotazuProgramu(stan, n, a.cel);
    if (bl) return { ok: false, blad: bl };
    const C = stan.narody[a.cel], X = R.nauka.sabotaz;
    N.skarb = zaokr(N.skarb - Z.cenaSabotazuProgramu(stan, n)); N.prgS = stan.runda;
    if (los(stan) >= Z.szansaSabotazuProgramu(stan, n, a.cel)) { Z.zmienRelacje(stan, n, a.cel, -20); wpis(stan, `🔭 ${C.nazwa} łapie sabotażystów programu (${N.nazwa}).`, 'tajne', [n, a.cel]); return { ok: true, udana: false, tekst: 'Nie udało się, relacje −20.' }; }
    C.prg.za += X.tury; C.prg.sab = (C.prg.sab || 0) + 1;
    wpis(stan, `🔭 ⚠ Sabotaż programu: ${C.nazwa}, opóźnienie ${X.tury} tury.`, 'wazne', [n, a.cel]);
    return { ok: true, udana: true, tekst: `Program opóźniony o ${X.tury} tury.` };
  };

  // ---- Przywódca świata: wybory co kilka tur ----------------------------------------------------------------------------
  // stan.zw.wyb = { do (tura liczenia), k: { kandydat: ile razy obiecywał } }
  Z.wybory = stan => (stan.zw || {}).wyb || null;
  Z.nastepneWybory = stan => { const X = R.przywodca; return stan.runda <= X.od ? X.od : X.od + Math.ceil((stan.runda - X.od) / X.co) * X.co; };
  // jak wyborca widzi kandydata: liczba dodatnia = zagłosuje za nim
  function ocenaKandydata(stan, k, n) {
    const X = R.przywodca, r = Z.relacja(stan, k, n);
    if (Z.wWojnie(stan, k, n)) return -99;
    if (Z.jestPatronem(stan, n, k)) return 100;
    if (Z.malyKraj(stan, k)) { const w = Z.wplyw(stan, k, n); return (w >= X.wplyw ? w - X.wplyw + 1 : 0) + (r >= X.relMale ? r - X.relMale + 1 : 0) || Math.max(w - X.wplyw, r - X.relMale); }
    const b = Z.blokMocarstwa(stan, k);
    return r - X.relMoc + (Z.wSojuszu(stan, k, n) ? 25 : 0) + (b && b.moc.includes(n) ? 20 : 0) + 0.001;
  }
  const waga = (stan, k) => (Z.malyKraj(stan, k) ? 1 : R.przywodca.mocarstwo);
  // wynik przy podanych kandydatach: { razem (wszystkie głosy świata), oddane, g: { kandydat: głosy }, przeciw }; obojętni się wstrzymują
  // druga = druga tura: kto głosował na odpadającego kandydata, ten się wstrzymuje
  Z.sondazSwiata = function (stan, kand, druga) {
    const w = { razem: 0, oddane: 0, g: {}, przeciw: 0, kworum: prog(stan, R.przywodca.kworum, 'kworum') }; for (const n of kand) w.g[n] = 0;
    for (const k of Object.keys(stan.narody)) {
      if (!stan.narody[k].zyje) continue;
      const q = waga(stan, k); w.razem += q;
      if (kand.includes(k)) { w.g[k] += q; w.oddane += q; continue; }
      let naj = null, max = 0; for (const n of kand) { const o = ocenaKandydata(stan, k, n); if (o > max) { max = o; naj = n; } }
      const reczny = ((stan.zw || {}).wyb || { gl: {} }).gl || {};
      let nie = !naj && kand.length > 0 && kand.every(n => Z.relacja(stan, k, n) <= R.przywodca.przeciw);
      if (reczny[k] !== undefined) { naj = kand.includes(reczny[k]) ? reczny[k] : null; nie = !naj && !(druga && reczny[k] !== 'przeciw'); } else if (stan.narody[k].gracz === 'czlowiek') { naj = null; nie = false; }
      if (naj) w.g[naj] += q; else if (nie) w.przeciw += q;
      if (naj || nie) w.oddane += q;
    }
    return w;
  };
  // { u: część oddanych głosów, za: głosy za, kworum: ile głosów za potrzeba, ok }
  const wynikKandydata = (s, n) => { const kworum = Math.ceil(s.razem * s.kworum), u = s.oddane ? s.g[n] / s.oddane : 0; return { n, u, za: s.g[n], kworum, ok: u >= R.przywodca.prog && s.g[n] >= kworum }; };
  Z.poparcieSwiata = (stan, n) => { const w = Z.wybory(stan), kand = w && w.k[n] !== undefined ? Object.keys(w.k) : [n]; return wynikKandydata(Z.sondazSwiata(stan, kand), n); };
  // przebieg wyborów: { l: wyniki pierwszej tury, druga: wyniki dogrywki dwóch najlepszych albo null (gdy ktoś ma już 60% albo kandydat jest jeden) }
  Z.przebiegWyborow = function (stan, kand) {
    const licz = (k, d) => { const s = Z.sondazSwiata(stan, k, d); return k.map(n => wynikKandydata(s, n)).sort((a, b) => b.za - a.za || (a.n < b.n ? -1 : 1)); }, l = licz(kand);
    return { l, druga: l.length > 1 && l[0].u < R.przywodca.prog ? licz([l[0].n, l[1].n], true) : null };
  };
  // na co może liczyć kandydat: wynik drugiej tury, jeśli do niej wejdzie
  const prognoza = (stan, n) => { const w = Z.wybory(stan); if (!w || w.k[n] === undefined) return Z.poparcieSwiata(stan, n); const x = Z.przebiegWyborow(stan, Object.keys(w.k)); return (x.druga || []).find(y => y.n === n) || x.l.find(y => y.n === n); };
  const opisPoparcia = x => `${proc(x.u)}, głosy ${x.za} / ${x.kworum}`;
  Z.DROGI.przywodca = { nazwa: 'Przywódca świata', ikona: '🕊️', wagaAI: 0.8, wplywyAI: 1.6, tury: 0, opis: 'wygrane wybory światowe', final: 'Narody świata wybrały jeden głos, który mówi za wszystkich.',
    stan: (stan, n) => { const x = prognoza(stan, n), cel = R.przywodca.prog * 100; const w = Z.wybory(stan);
      return { ok: false, p: (w && w.k[n] !== undefined ? 0.95 : 0.65) * Math.min(1, x.u * 100 / cel) * Math.min(1, x.za / x.kworum), czesci: [{ opis: 'Głosy za', jest: x.za, cel: x.kworum }, { opis: 'Poparcie', jest: x.u * 100, cel, jedn: '%' }] }; } };
  Z.bladKandydata = function (stan, n) {
    const w = Z.wybory(stan);
    if (!Z.drogaWlaczona(stan, 'przywodca')) return 'Ta droga jest wyłączona w tej partii.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (!w) return `Wybory w turze ${Z.nastepneWybory(stan)}.`;
    if (w.k[n] !== undefined) return 'Już kandydujesz.';
    if (Z.wyrzutek(stan, n)) return 'Świat cię nie dopuści: prowadzisz projekt zagłady.';
    return stan.narody[n].skarb < cena(stan, n, R.przywodca.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(cena(stan, n, R.przywodca.koszt))}).` : null;
  };
  Z.cenaKandydata = (stan, n) => cena(stan, n, R.przywodca.koszt);
  Z.cenaObietnic = (stan, n) => cena(stan, n, R.przywodca.obietnice.koszt * (1 + ((Z.wybory(stan) || { k: {} }).k[n] || 0)));
  W.AKCJE.wybory = function (stan, n, a, N) {
    const w = Z.wybory(stan), X = R.przywodca;
    if (a.co === 'kandyduj') {
      const bl = Z.bladKandydata(stan, n); if (bl) return { ok: false, blad: bl };
      N.skarb = zaokr(N.skarb - Z.cenaKandydata(stan, n)); w.k[n] = 0;
      wpis(stan, `🗳️ ${N.nazwa} kandyduje na przywódcę świata.`, 'wazne', mocarstwa(stan)); return { ok: true, tekst: `Kandydujesz. Poparcie: ${opisPoparcia(Z.poparcieSwiata(stan, n))}.` };
    }
    if (!w) return { ok: false, blad: `Wybory w turze ${Z.nastepneWybory(stan)}.` };
    if (a.co === 'obietnice') {
      if (w.k[n] === undefined) return { ok: false, blad: 'Najpierw kandyduj.' };
      if (w.k[n] >= X.obietnice.max) return { ok: false, blad: `Najwyżej ${X.obietnice.max} razy przed wyborami.` };
      const c = Z.cenaObietnic(stan, n); if (N.skarb < c) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` };
      N.skarb = zaokr(N.skarb - c); w.k[n]++;
      const l = Object.keys(stan.narody).filter(k => k !== n && stan.narody[k].zyje && w.k[k] === undefined && !Z.wWojnie(stan, k, n)).map(k => ({ k, o: ocenaKandydata(stan, k, n) })).filter(x => x.o <= 0).sort((p, q) => q.o - p.o || (p.k < q.k ? -1 : 1)).slice(0, X.obietnice.kraje);
      for (const x of l) Z.zmienRelacje(stan, n, x.k, X.obietnice.relacje);
      return { ok: true, tekst: `Obietnice: relacje +${X.obietnice.relacje} z ${l.length} krajami. Poparcie: ${opisPoparcia(Z.poparcieSwiata(stan, n))}.` };
    }
    if (a.co === 'glos') {
      if (!Z.mocarstwo(stan, n) || w.k[n] !== undefined) return { ok: false, blad: 'Nie możesz głosować.' };
      if (a.na !== 'przeciw' && w.k[a.na] === undefined) return { ok: false, blad: 'Nie ma takiego kandydata.' };
      (w.gl = w.gl || {})[n] = a.na; return { ok: true, tekst: `Twój głos: ${a.na === 'przeciw' ? 'przeciw wszystkim' : naz(stan, a.na)}.` };
    }
    return { ok: false, blad: 'Nieznane działanie.' };
  };
  function wyborySwiata(stan, moc) {
    const X = R.przywodca, z = zw(stan);
    if (!Z.drogaWlaczona(stan, 'przywodca')) return;
    if (z.wyb && z.wyb.do <= stan.runda) {
      const kand = Object.keys(z.wyb.k).filter(n => moc.includes(n)), { l, druga } = Z.przebiegWyborow(stan, kand); delete z.wyb;
      if (!l.length) { wpis(stan, '🗳️ Wybory przywódcy świata: nikt nie kandydował.', 'dyplomacja', moc); return; }
      const spis = q => q.slice(0, 3).map(x => `${naz(stan, x.n)} ${proc(x.u)}`).join(', '), t = spis(l) + (druga ? `; druga tura: ${spis(druga)}` : ''), naj = (druga || l)[0];
      wpis(stan, `🗳️ Wybory przywódcy świata: ${t}. Potrzeba ${proc(X.prog)} i ${naj.kworum} głosów (najlepszy ma ${naj.za}).`, 'wazne', moc); Z.notuj(stan, `🗳️ Wybory światowe: ${t}`);
      if (naj.ok) wygrana(stan, naj.n, 'przywodca');
    } else if (!z.wyb && stan.runda >= X.od - X.czas && (stan.runda - X.od + X.czas) % X.co === 0) {
      z.wyb = { do: stan.runda + X.czas, k: {} };
      wpis(stan, `🗳️ Za ${X.czas} tury wybory przywódcy świata. Można kandydować.`, 'wazne', moc);
    }
  }

  // ---- Apokalipsa jako droga (wygrywa sama, przez zegar) ------------------------------------------------------------------
  Z.DROGI.apokalipsa = { nazwa: 'Apokalipsa', ikona: '☢️', wplywyAI: 0.6, tury: 0, tajna: true, opis: 'zegar zagłady i 5 tur odliczania', final: 'Zegar zagłady wybił. Świat, jaki znamy, przestał istnieć.',
    stan: (stan, n) => { const a = Z.apokalipsa(stan, n), z = a ? a.z : 0; return { ok: false, p: !a ? 0 : a.odl != null ? 0.75 + 0.05 * (Z.ZASADY.apokalipsa.odliczanie.tury - a.odl) : z / 100 * 0.75, czesci: [{ opis: 'Zegar', jest: Math.round(z), cel: 100 }] }; } };

  // ---- Postęp ------------------------------------------------------------------------------------------------------------------
  Z.drogi = stan => Object.keys(Z.DROGI).filter(id => Z.drogaWlaczona(stan, id));
  // { p, ok, tur (ile tur trwa warunek), tury, czesci }
  Z.postepDrogi = function (stan, n, id) {
    const D = Z.DROGI[id], s = D.stan(stan, n), tur = (((stan.zw || {}).tr || {})[id] || {})[n] || 0;
    let p = s.p;
    if (p === undefined) { const cz = s.czesci.map(c => ogr(c.cel ? c.jest / c.cel : 0, 0, 1)); p = cz.reduce((a, x) => a + x, 0) / Math.max(1, cz.length); }
    if (D.tury) p = 0.8 * p + (s.ok ? 0.2 * Math.min(1, tur / D.tury) : 0);   // warunek = 80%, utrzymanie go = 20%
    return { id, p: ogr(p || 0, 0, 1), ok: s.ok, tur, tury: D.tury, czesci: s.czesci, uwaga: s.uwaga };
  };
  Z.wyscig = function (stan, n) { return Z.drogi(stan).map(id => Z.postepDrogi(stan, n, id)).sort((a, b) => b.p - a.p); };
  Z.najlepszaDroga = (stan, n) => Z.wyscig(stan, n)[0] || null;
  // co o cudzym postępie wie państwo ja: tajne drogi dopiero po wykryciu albo od progu alarmu
  Z.jawnaDroga = function (stan, ja, n, x) {
    if (n === ja || !Z.DROGI[x.id].tajna || (ja && Z.widziWszystko(stan, ja, n))) return true;   // ja = null: to, co wiedzą wszyscy
    return Z.DROGI[x.id].wykryta ? Z.DROGI[x.id].wykryta(stan, n, ja) || x.p >= R.alarm : x.p >= R.alarm;
  };
  Z.DROGI.apokalipsa.wykryta = (stan, n) => Z.apoWykryta(stan, n);
  Z.znanyWyscig = (stan, ja, n) => Z.wyscig(stan, n).filter(x => Z.jawnaDroga(stan, ja, n, x));
  // dla komputera: jak blisko wygranej jest państwo (0–100), według jawnych dróg; liczone raz na turę
  Z.bliskoWygranej = function (stan, n) {
    let m = bliskoPamiec.get(stan); if (!m || m.r !== stan.runda) bliskoPamiec.set(stan, m = { r: stan.runda, w: {} });
    if (m.w[n] === undefined) m.w[n] = Z.mocarstwo(stan, n) ? Math.round(100 * Math.max(0, ...Z.znanyWyscig(stan, null, n).map(x => x.p))) : 0;
    return m.w[n];
  };
  function wygrana(stan, n, id, razem) {
    if (stan.koniec || stan.misja) return;   // w wyzwaniach i kampaniach liczy się tylko cel misji (js/misje.js)
    const D = Z.DROGI[id];
    stan.koniec = { zwyciezca: n, powod: id, zamknieta: false }; if (razem) stan.koniec.razem = razem;
    wpis(stan, `🏆 ${razem ? razem.map(x => naz(stan, x)).join(', ') : naz(stan, n)} – zwycięstwo: ${D.nazwa}!`, 'wazne', mocarstwa(stan)); Z.notuj(stan, `🏆 ${naz(stan, n)}: ${D.nazwa}`);
  }
  Z.wygrana = wygrana;

  // ---- Nagrody za zadania i za strefę wpływów ----------------------------------------------------------------------------------
  Z.NAGRODY = {
    kasa:     { nazwa: 'Pieniądze', ikona: '💰', ile: (s, n, d) => zaokr(Math.max(20, Z.podatki(s, n).netto) * (d ? 4 : 1.3)), opis: q => `+${Z.kasa(q)}`, daj: (s, n, N, q) => { N.skarb = zaokr(N.skarb + q); } },
    surowce:  { nazwa: 'Surowce', ikona: '📦', ile: (s, n, d) => (d ? 12 : 4), opis: q => `+${Z.ilosc('ropa', q)} każdego surowca (rzadkie: +${Z.ilosc('uran', q)})`, daj: (s, n, N, q) => { for (const x of Object.keys(Z.SUROWCE)) W.dodajSurowiec(s, n, x, q); } },
    wojsko:   { nazwa: 'Ochotnicy', ikona: '🪖', moze: (s, n, N) => N.d.wojsko <= Z.ZASADY.maxPoziom - 3, ile: (s, n, d) => (d ? 3 : 1), opis: q => `+${Math.round(q * Z.DZIALY.wojsko.jedn.krok)} tys. żołnierzy`, daj: (s, n, N, q) => W.dodajUlamek(N, 'wojsko', q) },
    nauka:    { nazwa: 'Nauka', ikona: '🔬', moze: (s, n, N) => Z.techWojska(N) < Z.ZASADY.maxPoziom - 0.5, ile: (s, n, d) => (d ? 1.5 : 0.5), opis: q => `technologia wojska +${W.lb(q)}`, daj: (s, n, N, q) => { N.tw = Math.min(Z.ZASADY.maxPoziom, zaokr(Z.techWojska(N) + q, 1000)); } },
    agenci:   { nazwa: 'Agenci', ikona: '🕵️', moze: (s, n, N) => N.d.wywiadZ <= Z.ZASADY.maxPoziom - 2, ile: (s, n, d) => (d ? 2 : 0.7), opis: q => `+${Math.round(q * Z.DZIALY.wywiadZ.jedn.krok)} agentów`, daj: (s, n, N, q) => W.dodajUlamek(N, 'wywiadZ', q) },
    poparcie: { nazwa: 'Poparcie', ikona: '⚖️', moze: (s, n, N) => N.d.stabilnosc <= Z.ZASADY.maxPoziom - 2, ile: (s, n, d) => (d ? 2 : 0.8), opis: q => `poparcie +${W.lb(q * 5)}%`, daj: (s, n, N, q) => W.dodajUlamek(N, 'stabilnosc', q) },
    wplywy:   { nazwa: 'Wpływy', ikona: '🌐', moze: (s, n) => Z.mocarstwo(s, n) && Z.maleKraje(s).length >= 5, ile: (s, n, d) => (d ? 15 : 8), opis: (q, d) => `+${q}% w ${d ? 5 : 3} krajach`, daj: (s, n, N, q, d) => { for (const k of Z.maleKraje(s).filter(k => !Z.wWojnie(s, n, k)).sort((a, b) => (Z.wplyw(s, a, n) >= 75) - (Z.wplyw(s, b, n) >= 75) || Z.wplyw(s, b, n) - Z.wplyw(s, a, n) || Z.relacja(s, n, b) - Z.relacja(s, n, a) || (a < b ? -1 : 1)).slice(0, d ? 5 : 3)) WP.zmien(s, k, n, q); } },
    relacje:  { nazwa: 'Dobre imię', ikona: '🤝', ile: (s, n, d) => (d ? 15 : 6), opis: q => `relacje z mocarstwami +${q}`, daj: (s, n, N, q) => { for (const x of mocarstwa(s)) if (x !== n && !Z.wWojnie(s, n, x)) Z.zmienRelacje(s, n, x, q); } }
  };
  Z.dodajNagrode = function (stan, n, duza, za) {
    const N = stan.narody[n], pula = Object.keys(Z.NAGRODY).filter(k => !Z.NAGRODY[k].moze || Z.NAGRODY[k].moze(stan, n, N)), opcje = [];
    while (opcje.length < 3) opcje.push(pula.splice(Math.floor(los(stan) * pula.length), 1)[0]);
    (N.nag = N.nag || []).push({ duza: duza ? 1 : 0, opcje, za });
  };
  W.AKCJE.nagroda = function (stan, n, a, N) {
    const i = Number(a.i), g = (N.nag || [])[i];
    if (!g || !g.opcje.includes(a.w)) return { ok: false, blad: 'Nie ma takiej nagrody.' };
    const X = Z.NAGRODY[a.w], q = X.ile(stan, n, !!g.duza), t = X.opis(q, !!g.duza);
    N.nag.splice(i, 1); if (!N.nag.length) delete N.nag;
    X.daj(stan, n, N, q, !!g.duza);
    return { ok: true, tekst: `${X.ikona} ${X.nazwa}: ${t}.` };
  };
  // wykonane zadanie = nagroda (js/logika.js woła ten hak zamiast liczyć punkty do wygranej)
  Z.haki.zadanie.push((stan, n, info) => { Z.dodajNagrode(stan, n, info.duze, info.duze ? info.nazwa : info.opis); if (info.duze && Z.mocarstwo(stan, n)) Z.notuj(stan, `🎯 ${naz(stan, n)}: ${info.nazwa}`); });

  // nowa gra: ust.wylaczone = [drogi, których w tej partii nie ma]; co najmniej jedna zostaje
  const nowaGra = Z.nowaGra;
  Z.nowaGra = function (ust) {
    const stan = nowaGra(ust), z = zw(stan), wyl = (ust.wylaczone || []).filter(id => Z.DROGI[id]);
    if (wyl.length < Object.keys(Z.DROGI).length) for (const id of wyl) z.wyl[id] = 1;
    return stan;
  };

  // ---- Koniec rundy ------------------------------------------------------------------------------------------------------------------
  Z.haki.runda.push(stan => {
    const moc = mocarstwa(stan), z = zw(stan), punkt = {};
    // strefa wpływów: co kilka punktów nagroda
    for (const n of moc) { const N = stan.narody[n]; if (N.zad && N.zad.wplN === undefined) N.zad.wplN = Math.floor((N.zad.wpl || 0) / R.strefaNagroda); if (N.zad && Math.floor((N.zad.wpl || 0) / R.strefaNagroda) > (N.zad.wplN || 0)) { N.zad.wplN = (N.zad.wplN || 0) + 1; Z.dodajNagrode(stan, n, false, 'strefa wpływów'); } }
    if (!stan.koniec) wyborySwiata(stan, moc);
    for (const id of Z.drogi(stan)) {
      const D = Z.DROGI[id], tr = z.tr[id] = z.tr[id] || {};
      for (const n of moc) {
        const s = D.stan(stan, n);
        if (s.ok) tr[n] = (tr[n] || 0) + 1; else delete tr[n];
        const x = Z.postepDrogi(stan, n, id); punkt[n] = Math.max(punkt[n] || 0, D.tajna ? 0 : Math.round(x.p * 100));
        // alarm: pierwszy raz od progu
        const k = n + '|' + id;
        if (x.p >= R.alarm && !z.alarm[k]) { z.alarm[k] = stan.runda; wpis(stan, `🏁 ⚠ ${naz(stan, n)} jest blisko wygranej: ${D.nazwa} (${proc(x.p)}).`, 'wazne', moc); Z.notuj(stan, `🏁 ${naz(stan, n)} blisko wygranej: ${D.nazwa}`); }
        else if (z.alarm[k] && x.p < R.alarm - 0.15) delete z.alarm[k];
        if (x.p >= R.alarm && id !== 'apokalipsa') for (const y of moc) if (y !== n && !Z.wSojuszu(stan, n, y) && !(Z.blokMocarstwa(stan, n) || { moc: [] }).moc.includes(y)) Z.zmienRelacje(stan, n, y, -R.alarmRelacje);
        if (s.ok && tr[n] >= Math.max(1, D.tury) && !stan.koniec) (D.wygrana || wygrana)(stan, n, id);
      }
      for (const n of Object.keys(tr)) if (!moc.includes(n)) delete tr[n];
      if (!Object.keys(tr).length) delete z.tr[id];
    }
    // wykres: najlepszy jawny postęp każdego mocarstwa w kolejnych turach
    const dl = stan.runda - z.wyk.od;
    if (dl >= 0 && dl < R.wykres) for (const n of moc) { const l = z.wyk.n[n] = z.wyk.n[n] || []; while (l.length < dl) l.push(0); l[dl] = punkt[n] || 0; }
  });
  Z.haki.wojna.push((stan, a, b) => { if (Z.mocarstwo(stan, a) && Z.mocarstwo(stan, b)) Z.notuj(stan, `⚔ Wojna: ${naz(stan, a)} – ${naz(stan, b)}`); });
  Z.haki.upadek.push((stan, n) => { if ((Z.scen(stan).grywalne || []).includes(n)) Z.notuj(stan, `💥 Upada ${naz(stan, n)}`); const N = stan.narody[n]; delete N.prg; delete N.nag; });
  Z.haki.uderzenie.push((stan, n, a) => { if (a.co !== 'chem') Z.notuj(stan, `${Z.BRONIE[a.co].ikona} ${naz(stan, n)} uderza: ${naz(stan, a.cel)}`); });
  Z.haki.apokalipsa.push((stan, n, co, zb) => Z.notuj(stan, `🕊 Apokalipsa zatrzymana: ${naz(stan, n)}${zb ? `, zbawca: ${naz(stan, zb)}` : ''}`));

  // ---- Komputer: każde mocarstwo ma swój cel --------------------------------------------------------------------------------------------
  Z.celKomputera = function (stan, n) {
    if (stan.apoAI === n) return 'apokalipsa';
    const c = zw(stan).cele;
    if (!c[n] || !Z.drogaWlaczona(stan, c[n])) {
      const l = Z.drogi(stan).filter(id => id !== 'apokalipsa' && !Z.DROGI[id].bezCelu);
      if (!l.length) return null;
      const wagi = l.map(id => ({ id, w: (Z.DROGI[id].wagaAI || 1) * (0.25 + WP.skrot(stan, n, 'cel' + id) / 4294967296) })).sort((a, b) => b.w - a.w); c[n] = wagi[0].id;
    }
    return c[n];
  };
  Z.haki.runda.push(stan => {
    if (stan.runda < 15 || stan.runda % 8) return;
    for (const n of mocarstwa(stan)) { if (stan.narody[n].gracz === 'czlowiek') continue; const c = Z.celKomputera(stan, n), x = Z.wyscig(stan, n).find(y => !Z.DROGI[y.id].bezCelu && y.id !== 'apokalipsa'); if (x && c !== 'apokalipsa' && x.p > Z.postepDrogi(stan, n, c).p + 0.25) zw(stan).cele[n] = x.id; }
  });
  WP.gdyAI.push((AI, A) => {
    // lider wyścigu: komputer chętniej wchodzi mu w drogę
    A.ocenyKraju.push((stan, n, k, moj, r) => (r && Z.bliskoWygranej(stan, r.n) >= 70 && Z.postepDrogi(stan, r.n, 'hegemon').p >= 0.6 ? 1.4 : 0) + (Z.celKomputera(stan, n) === 'hegemon' ? (moj >= 25 && moj < 60 ? 0.9 : 0) : 0));
    AI.zwyciestwo = function (stan, n, N, budzet) {
      while (N.nag && N.nag.length) { const g = N.nag[0], c = Z.celKomputera(stan, n), wol = [c === 'hegemon' || c === 'przywodca' ? 'wplywy' : c === 'nauka' ? 'nauka' : 'kasa', 'kasa', 'wplywy', 'nauka', 'surowce', 'wojsko']; if (!Z.akcja(stan, n, { typ: 'nagroda', i: 0, w: wol.find(x => g.opcje.includes(x)) || g.opcje[0] }).ok) break; }
      if (!Z.mocarstwo(stan, n)) return;
      const cel = Z.celKomputera(stan, n), g = x => A.gust(stan, n, x + stan.runda), p = Z.program(stan, n), rata = Z.rataProgramu(stan, n);
      // program: ma go w celu albo jest już daleko; rata nie może zjeść całej kasy
      if (!p.za && p.et < 5 && !Z.bladProgramu(stan, n) && (cel === 'nauka' ? rata < N.skarb * 0.8 : p.et === 0 ? g('prg') < 0.03 && rata < N.skarb * 0.2 : rata < N.skarb * 0.25 && (!Z.zapalKosmosu || p.et < Z.zapalKosmosu(stan, n) || g('prg') < 0.08))) Z.akcja(stan, n, { typ: 'program' });
      const w = Z.wybory(stan);
      if (w && !Z.bladKandydata(stan, n) && Z.postepDrogi(stan, n, 'przywodca').p >= (cel === 'przywodca' ? 0.15 : 0.4) && Z.cenaKandydata(stan, n) < N.skarb * 0.5) Z.akcja(stan, n, { typ: 'wybory', co: 'kandyduj' });
      if (w && w.k[n] !== undefined) for (let i = 0; i < 3; i++) if (Z.poparcieSwiata(stan, n).ok || Z.cenaObietnic(stan, n) > N.skarb * 0.5 || !Z.akcja(stan, n, { typ: 'wybory', co: 'obietnice' }).ok) break;
      // przeszkadza temu, kto jest blisko: sabotaż programu, sankcje
      for (const x of mocarstwa(stan)) {
        if (x === n || Z.wSojuszu(stan, n, x) || Z.bliskoWygranej(stan, x) < 60) continue;
        if (Z.program(stan, x).et >= 3 && Z.program(stan, x).za && g('sp' + x) < 0.07 && Z.cenaSabotazuProgramu(stan, n) < N.skarb * 0.4) Z.akcja(stan, n, { typ: 'sabotazProgramu', cel: x });
        if (Z.bliskoWygranej(stan, x) >= 70 && Z.relacja(stan, n, x) < 0 && g('sa' + x) < 0.05) Z.akcja(stan, n, { typ: 'sankcje', cel: x });
      }
    };
    // ile pieniędzy na wpływy w stosunku do zwykłej części dochodu
    AI.wagaWplywow = (stan, n) => { const D = Z.DROGI[Z.celKomputera(stan, n)]; return (D && D.wplywyAI) || 1; };
  });
})(typeof window !== 'undefined' ? window : globalThis);
