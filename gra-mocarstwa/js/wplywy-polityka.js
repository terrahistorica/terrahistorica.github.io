// ============================================================================
//  MOCARSTWA – walka o wpływy, etap 4: polityka i działania tajne
//  kampania przeciw rywalowi, zamach stanu, gwarancja bezpieczeństwa, doradcy, studia, licytacje, wymiana wpływów,
//  ministrowie, referendum, rząd na uchodźstwie, kompromaty
//  Stan kraju: dor { mocarstwo: tura końca }, porw { n, do }, stu { mocarstwo: tura końca }, min { fin|obr|zag|zas: mocarstwo }, gwa { n }, prob { n, a, do },
//        soj { n }, baza { n }, uch { n, do }; licytacje to przetargi z polem tylko: [dwa mocarstwa]
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, D = WP.dane, { zaokr, ogr, wpis, los } = W;
  const P = R.polityka = {
    kampania: { strata: 6, wykrycie: 0.35, relacje: 10 },
    zamach: { szansa: 0.2, zaWplywy: 0.005, przekupny: 0.1, max: 0.7, strata: 12, relacje: 15 },
    gwarancja: { stale: 0.4, relacje: 20, czas: 2, strata: 20, sasiedzi: 5, nagroda: 15 },
    doradcy: { czas: 4, stale: 1.2, porwanie: 0.5, okup: 3, strata: 10 }, studia: { czas: 5, zysk: 7, pamiec: 2 },
    licytacja: { szansa: 0.12, wygrana: 10, strata: 6, nikt: 4 }, minister: { stale: 0.2, podatki: 0.02, wojsko: 1.2, nacisk: 0.5, kontrakty: 0.1 },
    referendum: { szansa: 0.1, zaWplywy: 0.008, strata: 8, sojusz: 0.8, min: 40 }, uchodzstwo: { czas: 10, moje: 0.8, lider: 1.5 }, kompromat: { szansa: 0.6, strata: 4, kraje: 5, relacje: 12 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa;
  WP.MINISTROWIE = { fin: { nazwa: 'Minister finansów', ikona: '💼', opis: `${Math.round(P.minister.podatki * 100)}% podatków kraju` }, obr: { nazwa: 'Minister obrony', ikona: '🪖', opis: `działania wojskowe i tajne ×${W.lb(P.minister.wojsko)}` },
    zag: { nazwa: 'Minister spraw zagranicznych', ikona: '🤵', opis: 'twoje działania dają o połowę mniejszy nacisk' }, zas: { nazwa: 'Minister zasobów', ikona: '⛏️', opis: `kontrakty tańsze o ${Math.round(P.minister.kontrakty * 100)}%` } };
  WP.REFERENDA = { baza: { nazwa: 'Referendum: baza', ikona: '🪖', opis: 'jedyna baza wojskowa w kraju' }, sojusz: { nazwa: 'Referendum: sojusz', ikona: '🤝', opis: `wpływy rywali ×${W.lb(P.referendum.sojusz)}` }, waluta: { nazwa: 'Referendum: waluta', ikona: '💱', opis: 'wspólna waluta' } };
  Z.szansaZamachu = (stan, n, k) => ogr(P.zamach.szansa + P.zamach.zaWplywy * Z.wplyw(stan, k, n) + (Z.przywodca(stan, k) === 'przekupny' ? P.zamach.przekupny : 0) + 0.02 * Math.max(0, stan.narody[n].d.wywiadZ || 0), 0.1, P.zamach.max);
  Z.szansaReferendum = (stan, n, k) => ogr(P.referendum.szansa + P.referendum.zaWplywy * Z.wplyw(stan, k, n) + 0.02 * Z.pamiec(stan, k, n), 0.05, 0.95);
  const proc = x => Math.round(x * 100) + '%';
  // wykryte działanie tajne: gorsze relacje z rywalem i pamięć kraju
  const wpadka = WP.wpadka = (stan, n, r, k, relacje, tekst) => { WP.urazRywala(stan, n, r, relacje); WP.zapamietaj(stan, k, n, -1); WP.oglos(stan, `🌐 ⚠ ${tekst}`, k, n, r); };

  Object.assign(WP.akcje, {
    kampania: { nazwa: 'Kampania przeciw rywalowi', ikona: '🗯️', grupa: 'tajne', prog: 10, koszt: 9, zysk: 1, przerwa: 2, rywal: true, wrogie: true, opis: `rywal −${P.kampania.strata}% wpływów, ${proc(P.kampania.wykrycie)} szans na wykrycie`,
      blad: (stan, n, k, a) => (WP.rywal(stan, n, k, a) ? null : 'Nie ma tu rywala.'),
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a), z = -WP.zmien(stan, k, r, -P.kampania.strata), w = los(stan) < P.kampania.wykrycie; if (w) wpadka(stan, n, r, k, P.kampania.relacje, `Wykryto kampanię przeciw: ${naz(stan, r)} (${naz(stan, k)}). Stoi za nią ${naz(stan, n)}.`); return `${naz(stan, r)} −${W.lb(z)}%${w ? ', sprawa wyszła na jaw' : ''}.`; } },
    kompromat: { nazwa: 'Kompromaty', ikona: '🗂️', grupa: 'tajne', prog: 10, koszt: 13, zysk: 0, przerwa: 4, rywal: true, wrogie: true, info: () => proc(P.kompromat.szansa), opis: `rywal −${P.kompromat.strata}% w najwyżej ${P.kompromat.kraje} krajach, w których oboje macie wpływy; wpadka psuje relacje`,
      blad: (stan, n, k, a) => (WP.rywal(stan, n, k, a) ? null : 'Nie ma tu rywala.'),
      zrob: (stan, n, k, a, N, C, wynik) => {
        const r = WP.rywal(stan, n, k, a); wynik.udana = los(stan) < P.kompromat.szansa;
        if (!wynik.udana) { wpadka(stan, n, r, k, P.kompromat.relacje, `${naz(stan, r)} odkrywa, że ${naz(stan, n)} zbiera na niego kompromaty.`); return 'Wpadka.'; }
        const l = [k, ...Z.krajeZWplywem(stan, n, 5).filter(x => x !== k && Z.wplyw(stan, x, r) > 0).sort((x, y) => Z.wplyw(stan, y, r) - Z.wplyw(stan, x, r))].slice(0, P.kompromat.kraje);
        for (const x of l) WP.zmien(stan, x, r, -P.kompromat.strata);
        WP.oglos(stan, `🌐 Kompromitujące materiały: ${naz(stan, r)} traci wpływy (${l.map(x => naz(stan, x)).join(', ')}).`, k, n, r); return `${naz(stan, r)} −${P.kompromat.strata}% w ${l.length} ${l.length === 1 ? 'kraju' : 'krajach'}.`; } },
    zamach: { nazwa: 'Zamach stanu', ikona: '🗡️', grupa: 'tajne', prog: 25, koszt: 42, zysk: 0, przerwa: 6, wrogie: true, info: (stan, n, k) => proc(Z.szansaZamachu(stan, n, k)), opis: `rywale tracą połowę wpływów, ty +${R.przewrot}%; po wpadce −${P.zamach.strata}%`,
      blad: (stan, n, k) => (Z.jestPatronem(stan, n, k) ? 'To twój satelita.' : null),
      zrob: (stan, n, k, a, N, C, wynik) => {
        const r = WP.rywal(stan, n, k); wynik.udana = los(stan) < Z.szansaZamachu(stan, n, k);
        if (wynik.udana) { for (const f of Z.haki.przewrot) f(stan, k, n); WP.oglos(stan, `🌐 Zamach stanu: ${C.nazwa}. Nowe władze wspiera ${N.nazwa}.`, k, n); return 'Udany.'; }
        WP.zmien(stan, k, n, -P.zamach.strata); WP.zapamietaj(stan, k, n, -4); Z.zmienRelacje(stan, n, k, -P.zamach.relacje); if (r) WP.urazRywala(stan, n, r, P.zamach.relacje);
        WP.oglos(stan, `🌐 ⚠ Nieudany zamach stanu: ${C.nazwa}. Stoi za nim ${N.nazwa}.`, k, n); return `Nieudany, −${P.zamach.strata}% wpływów.`; } },
    doradcy: { nazwa: 'Doradcy', ikona: '🧑‍💼', grupa: 'polityka', prog: 10, koszt: 8, zysk: 1, przerwa: P.doradcy.czas, opis: `przez ${P.doradcy.czas} tury +${W.lb(P.doradcy.stale)}% co turę; po zmianie władzy mogą zostać porwani`,
      zrob: (stan, n, k) => { const K = WP.kraj(stan, k); K.dor = K.dor || {}; K.dor[n] = stan.runda + P.doradcy.czas; } },
    okup: { nazwa: 'Zapłać okup', ikona: '💵', grupa: 'polityka', prog: 0, koszt: 15, zysk: 0, przerwa: 1, osobno: true, bezLimitu: true, bezNacisku: true, opis: 'doradcy wracają',
      blad: (stan, n, k) => ((D(stan, k).porw || {}).n === n ? null : 'Nikt nie porwał twoich doradców.'), zrob: (stan, n, k) => { delete WP.kraj(stan, k).porw; } },
    studia: { nazwa: 'Studia u ciebie', ikona: '🎓', grupa: 'polityka', prog: 0, koszt: 6, zysk: 0, przerwa: P.studia.czas, bezNacisku: true, info: () => `+${P.studia.zysk}% za ${P.studia.czas} tur`, opis: `po ${P.studia.czas} turach +${P.studia.zysk}% i pamięć +${P.studia.pamiec}`,
      blad: (stan, n, k) => ((D(stan, k).stu || {})[n] ? 'Studenci jeszcze się uczą.' : null), zrob: (stan, n, k) => { const K = WP.kraj(stan, k); K.stu = K.stu || {}; K.stu[n] = stan.runda + P.studia.czas; } },
    gwarancja: { nazwa: 'Gwarancja bezpieczeństwa', ikona: '🛡️', grupa: 'polityka', prog: 25, koszt: 10, zysk: 6, przerwa: 6, opis: `gdy ktoś napadnie kraj, masz ${P.gwarancja.czas} tury na wojnę z napastnikiem: +${P.gwarancja.nagroda}% albo −${P.gwarancja.strata}%`,
      blad: (stan, n, k) => { const g = D(stan, k).gwa; return g ? `Gwarancję daje już: ${naz(stan, g.n)}.` : null; }, zrob: (stan, n, k) => { WP.kraj(stan, k).gwa = { n }; } },
    minister: { nazwa: 'Przekup ministra', ikona: '💼', grupa: 'polityka', prog: 25, zysk: 2, przerwa: 1, osobno: true, opis: 'każdy z czterech daje inną korzyść; tracisz go po zmianie władzy; rywal może go przebić za 1,6 ceny',
      koszt: (stan, n, k, a) => ((D(stan, k).min || {})[a.m] ? 19 : 12),
      blad: (stan, n, k, a) => (!WP.MINISTROWIE[a.m] ? 'Wybierz ministra.' : (D(stan, k).min || {})[a.m] === n ? 'Ten minister już dla ciebie pracuje.' : null),
      zrob: (stan, n, k, a) => { const K = WP.kraj(stan, k); K.min = K.min || {}; K.min[a.m] = n; return `${WP.MINISTROWIE[a.m].nazwa}: ${WP.MINISTROWIE[a.m].opis}.`; } },
    referendum: { nazwa: 'Referendum', ikona: '🗳️', grupa: 'polityka', prog: 50, koszt: 20, zysk: 0, przerwa: 5, osobno: true, opis: `o bazę, sojusz albo walutę; szansa rośnie z wpływami i pamięcią; przegrane −${P.referendum.strata}%`,
      info: (stan, n, k) => proc(Z.szansaReferendum(stan, n, k)),
      blad: (stan, n, k, a) => { const pole = { baza: 'baza', sojusz: 'soj', waluta: 'wal' }[a.o], x = pole && D(stan, k)[pole]; return !pole ? 'Wybierz temat referendum.' : x && x.n === n ? 'To już obowiązuje.' : null; },
      zrob: (stan, n, k, a, N, C, wynik) => { wynik.udana = los(stan) < Z.szansaReferendum(stan, n, k); if (wynik.udana) WP.kraj(stan, k)[{ baza: 'baza', sojusz: 'soj', waluta: 'wal' }[a.o]] = { n }; else wynik.ile = -P.referendum.strata; WP.oglos(stan, `🌐 ${WP.REFERENDA[a.o].nazwa} (${C.nazwa}): ${wynik.udana ? `wygrywa ${N.nazwa}` : `${N.nazwa} przegrywa`}.`, k, n); return wynik.udana ? 'Wygrane.' : 'Przegrane.'; } },
    uchodzstwo: { nazwa: 'Rząd na uchodźstwie', ikona: '🏳️', grupa: 'polityka', prog: 0, koszt: 16, zysk: 2, przerwa: 6, wrogie: true, opis: `przez ${P.uchodzstwo.czas} tur: ty +${W.lb(P.uchodzstwo.moje)}%, prowadzący −${W.lb(P.uchodzstwo.lider)}% co turę`,
      ukryta: (stan, n, k) => { const l = Z.strefaKraju(stan, k); return !l || l === n; },
      blad: (stan, n, k) => { const l = Z.strefaKraju(stan, k); return !l || l === n ? 'Tylko w kraju, który jest w strefie rywala.' : D(stan, k).uch ? `Rząd na uchodźstwie wspiera już: ${naz(stan, D(stan, k).uch.n)}.` : null; },
      zrob: (stan, n, k) => { WP.kraj(stan, k).uch = { n, do: stan.runda + P.uchodzstwo.czas }; WP.urazRywala(stan, n, Z.strefaKraju(stan, k), 6); } }
  });

  // ---- Stałe wpływy, mnożniki i korzyści -----------------------------------------------------------
  WP.stale.push((stan, k, n) => ((D(stan, k).dor || {})[n] > stan.runda ? ['Doradcy', P.doradcy.stale] : null));
  WP.stale.push((stan, k, n) => ((D(stan, k).gwa || {}).n === n ? ['Gwarancja bezpieczeństwa', P.gwarancja.stale] : null));
  WP.stale.push((stan, k, n) => { const m = Object.values(D(stan, k).min || {}).filter(x => x === n).length; return m ? [`Ministrowie: ${m}`, P.minister.stale * m] : null; });
  WP.stale.push((stan, k, n) => ((D(stan, k).baza || {}).n === n ? ['Baza wojskowa', R.stale.baza] : null));
  WP.stale.push((stan, k, n) => { const u = D(stan, k).uch; return !u ? null : u.n === n ? ['Rząd na uchodźstwie', P.uchodzstwo.moje] : Z.strefaKraju(stan, k) === n ? ['Rząd na uchodźstwie', -P.uchodzstwo.lider] : null; });
  WP.mnozniki.push((stan, n, k, A) => ((D(stan, k).min || {}).obr === n && (A.grupa === 'wojsko' || A.grupa === 'tajne') ? ['minister obrony', P.minister.wojsko] : null));
  WP.mnozniki.push((stan, n, k) => { const s = D(stan, k).soj; return s && s.n !== n ? [`sojusz: ${naz(stan, s.n)}`, P.referendum.sojusz] : null; });
  WP.naciskRazy.push((stan, n, k) => ((D(stan, k).min || {}).zag === n ? P.minister.nacisk : 1));
  Z.haki.dochod.push((stan, n) => { let s = 0; if (stan.wp) for (const K of Object.values(stan.wp.k)) if (K.min && K.min.fin === n) s += (K.nt || 0) * P.minister.podatki; return zaokr(s); });
  Z.haki.cenaKontraktu.push((stan, n, od) => ((D(stan, od).min || {}).zas === n ? { m: 1 - P.minister.kontrakty, opis: `minister zasobów −${Math.round(P.minister.kontrakty * 100)}%` } : null));

  // zmiana władzy: ministrowie odchodzą (poza ludźmi zwycięzcy), doradcy mogą zostać porwani
  WP.poZmianieWladzy.push((stan, k, sprzyja) => {
    const K = WP.kraj(stan, k);
    if (K.min) { for (const m of Object.keys(K.min)) if (K.min[m] !== sprzyja) delete K.min[m]; if (!Object.keys(K.min).length) delete K.min; }
    for (const n of Object.keys(K.dor || {})) if (n !== sprzyja && K.dor[n] > stan.runda && !K.porw && los(stan) < P.doradcy.porwanie) {
      delete K.dor[n]; K.porw = { n, do: stan.runda + P.doradcy.okup }; WP.oglos(stan, `🌐 ⚠ ${naz(stan, k)}: porwano doradców. Okupu żądają od: ${naz(stan, n)}.`, k, n);
    }
  });
  // napaść na kraj z gwarancją
  Z.haki.wojna.push((stan, a, k) => {
    const g = Z.malyKraj(stan, k) && D(stan, k).gwa;
    if (!g || g.n === a || !stan.narody[g.n].zyje) return;
    const G = stan.narody[g.n]; WP.kraj(stan, k).prob = { n: g.n, a, do: stan.runda + P.gwarancja.czas };
    G.casus[a] = Math.max(G.casus[a] || 0, stan.runda + Z.ZASADY.koncesje.casus); Z.zmienRelacje(stan, a, g.n, -P.gwarancja.relacje);
    wpis(stan, `🌐 ⚠ ${naz(stan, a)} atakuje kraj z gwarancją: ${naz(stan, k)}. ${G.nazwa} ma ${P.gwarancja.czas} tury, żeby stanąć w jego obronie.`, 'wazne', [a, k, g.n]);
  });

  // ---- Wymiana wpływów (propozycja między mocarstwami) ---------------------------------------------------
  // od oddaje kraj „oddaje”, a druga strona kraj „chce”: kto wychodzi, traci wszystko, a partner dostaje połowę tych wpływów
  W.NAZWY_PROP.wymiana = 'wymiany wpływów';
  Z.haki.propozycja.wymiana = {
    blad: (stan, n, cel, d) => (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel) ? 'Wpływy wymieniają tylko mocarstwa.' : !Z.malyKraj(stan, d.oddaje) || !Z.malyKraj(stan, d.chce) || d.oddaje === d.chce ? 'Wybierz dwa różne kraje.'
      : Z.wplyw(stan, d.oddaje, n) < 5 ? `${naz(stan, d.oddaje)}: ${naz(stan, n)} nie ma tam 5% wpływów.` : Z.wplyw(stan, d.chce, cel) < 5 ? `${naz(stan, d.chce)}: ${naz(stan, cel)} nie ma tam 5% wpływów.` : null),
    przyjmij: (stan, p) => {
      const a = Z.wplyw(stan, p.oddaje, p.od), b = Z.wplyw(stan, p.chce, p.do);
      WP.zmien(stan, p.oddaje, p.od, -a); WP.zmien(stan, p.oddaje, p.do, a / 2); WP.zmien(stan, p.chce, p.do, -b); WP.zmien(stan, p.chce, p.od, b / 2); Z.zmienRelacje(stan, p.od, p.do, 8);
      WP.oglos(stan, `🌐 Wymiana wpływów: ${naz(stan, p.od)} wychodzi z kraju ${naz(stan, p.oddaje)}, a ${naz(stan, p.do)} z kraju ${naz(stan, p.chce)}.`, p.oddaje, p.od, p.do);
    },
    ocen: (stan, p) => { const zysk = Z.wplyw(stan, p.oddaje, p.od) / 2 + Z.wplyw(stan, p.oddaje, p.do) * 0.3, strata = Z.wplyw(stan, p.chce, p.do) * (1 - ogr(Z.relacja(stan, p.do, p.od), -50, 50) / 200); return zysk >= strata * 0.8 ? true : { zgoda: false, powod: 'za mało w zamian' }; },
    opis: (stan, p) => `proponuje <b>wymianę wpływów</b>: wychodzi z kraju <b>${naz(stan, p.oddaje)}</b> (${Math.round(Z.wplyw(stan, p.oddaje, p.od))}%), a ty z kraju <b>${naz(stan, p.chce)}</b> (${Math.round(Z.wplyw(stan, p.chce, p.do))}%)`
  };
  W.AKCJE.wymiana = (stan, n, a) => W.propozycja(stan, n, a.cel, { typ: 'wymiana', oddaje: a.oddaje, chce: a.chce });

  // ---- Koniec rundy ----------------------------------------------------------------------------------------
  WP.runda.push((stan, male, moc) => {
    for (const k of male) {
      const K = WP.kraj(stan, k), zly = n => !moc.includes(n) || Z.wWojnie(stan, n, k);
      for (const pole of ['gwa', 'baza', 'soj', 'uch', 'porw']) if (K[pole] && (zly(K[pole].n) || (pole === 'uch' && K.uch.do <= stan.runda))) delete K[pole];
      for (const pole of ['dor', 'stu']) if (K[pole]) for (const n of Object.keys(K[pole])) {
        if (zly(n)) delete K[pole][n];
        else if (K[pole][n] <= stan.runda) { delete K[pole][n]; if (pole === 'stu') { WP.zmien(stan, k, n, P.studia.zysk); WP.zapamietaj(stan, k, n, P.studia.pamiec); WP.oglos(stan, `🌐 🎓 Absolwenci wracają: ${naz(stan, k)}, ${naz(stan, n)} +${P.studia.zysk}% wpływów.`, k, n); } }
      }
      for (const pole of ['dor', 'stu']) if (K[pole] && !Object.keys(K[pole]).length) delete K[pole];
      if (K.min) { for (const m of Object.keys(K.min)) if (zly(K.min[m])) delete K.min[m]; if (!Object.keys(K.min).length) delete K.min; }
      if (K.soj && Z.wplyw(stan, k, K.soj.n) < P.referendum.min) delete K.soj;
      if (K.porw && K.porw.do <= stan.runda) { WP.zmien(stan, k, K.porw.n, -P.doradcy.strata); WP.oglos(stan, `🌐 ⚠ ${naz(stan, k)}: ${naz(stan, K.porw.n)} nie zapłaciło okupu i traci ${P.doradcy.strata}% wpływów.`, k, K.porw.n); delete K.porw; }
      if (K.prob) {
        const { n, a } = K.prob, walczy = moc.includes(n) && stan.narody[a].zyje && Z.wWojnie(stan, n, a);
        if (walczy) { WP.zmien(stan, k, n, P.gwarancja.nagroda); WP.zapamietaj(stan, k, n, 4); WP.oglos(stan, `🌐 ${naz(stan, n)} dotrzymuje gwarancji: ${naz(stan, k)} (+${P.gwarancja.nagroda}%).`, k, n); delete K.prob; }
        else if (K.prob.do <= stan.runda || !stan.narody[a].zyje || !moc.includes(n)) {
          if (stan.narody[a].zyje && moc.includes(n) && Z.wWojnie(stan, a, k)) { WP.zmien(stan, k, n, -P.gwarancja.strata); WP.zapamietaj(stan, k, n, -5); for (const x of WP.maleSasiednie(stan, k)) WP.zmien(stan, x, n, -P.gwarancja.sasiedzi); WP.oglos(stan, `🌐 ⚠ ${naz(stan, n)} nie dotrzymuje gwarancji: ${naz(stan, k)} (−${P.gwarancja.strata}%).`, k, n); delete K.gwa; }
          delete K.prob;
        }
      }
      // kraj gra na dwa fronty: licytacja dwóch najsilniejszych
      if (Z.sporny(stan, k) && !stan.wp.przetargi.some(p => p.k === k) && stan.wp.przetargi.length < 6 && los(stan) < P.licytacja.szansa) {
        const tylko = Z.wplywyKraju(stan, k).slice(0, 2).map(x => x.n);
        stan.wp.przetargi.push({ id: stan.nastepneId++, k, do: stan.runda + R.gospodarka.przetarg.czas, oferty: {}, tylko });
        WP.oglos(stan, `🌐 ⚠ ${naz(stan, k)} gra na dwa fronty i czeka na oferty: ${tylko.map(n => naz(stan, n)).join(' i ')}.`, k, ...tylko);
      }
    }
  });

  // ---- Komputer -----------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    const waga = { doradcy: 3.5, gwarancja: 0.9, uchodzstwo: 2.2 };
    A.ocenyAkcji.push((stan, n, k, co, w) => {
      if (waga[co]) return w * waga[co];
      if (co === 'studia') return 3.5;
      if (co === 'kampania' || co === 'kompromat') { const r = WP.rywal(stan, n, k); return !r || Z.wSojuszu(stan, n, r) || Z.wplyw(stan, k, r) < 10 ? 0 : (co === 'kampania' ? 4 : 5) * (r === A.rywal(stan, n) ? 1.5 : 1); }
      if (co === 'zamach') { const r = WP.rywal(stan, n, k); return r && Z.wplyw(stan, k, r) >= 25 && !Z.wSojuszu(stan, n, r) ? 26 * Z.szansaZamachu(stan, n, k) : 0; }
      return w;
    });
    A.dodatkowe.push((stan, n, N, kasa, cele) => {
      let wydane = 0; const g = x => A.gust(stan, n, x + stan.runda);
      const rob = (co, k, x) => { const c = Z.cenaWplywu(stan, n, k, co, x || {}); if (wydane + c <= kasa * 0.45 && Z.akcja(stan, n, Object.assign({ typ: 'wplyw', co, cel: k }, x)).ok) wydane += c; };
      for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) if (K.porw && K.porw.n === n && g(k + 'o') < 0.7) rob('okup', k);
      for (const { k } of cele) {
        const w = Z.wplyw(stan, k, n);
        if (w >= 25 && g(k + 'm') < 0.25) { const m = Object.keys(WP.MINISTROWIE).find(m => !(D(stan, k).min || {})[m]); if (m) rob('minister', k, { m }); }
        if (w >= 55 && g(k + 'r') < 0.2) { const o = !D(stan, k).baza ? 'baza' : !D(stan, k).wal ? 'waluta' : !D(stan, k).soj ? 'sojusz' : null; if (o) rob('referendum', k, { o }); }
      }
      // gwarancja: staje do wojny, gdy jest wyraźnie silniejszy i nie walczy gdzie indziej
      for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) if (K.prob && K.prob.n === n && stan.narody[K.prob.a].zyje && !Z.wrogowie(stan, n).length && !Z.wSojuszu(stan, n, K.prob.a) && Z.silaWojska(stan, n) > Z.silaWojska(stan, K.prob.a) * 1.2) Z.akcja(stan, n, { typ: 'wojna', cel: K.prob.a });
      // wymiana: każdy wychodzi stamtąd, gdzie jest słabszy
      if (g('wym') < 0.1) {
        const moje = Z.krajeZWplywem(stan, n, 8), para = r => ({ r, chce: moje.find(k => Z.wplyw(stan, k, r) >= 8 && Z.wplyw(stan, k, n) > Z.wplyw(stan, k, r)), oddaje: moje.find(k => Z.wplyw(stan, k, r) > Z.wplyw(stan, k, n)) });
        const x = [...new Set(moje.flatMap(k => WP.rywale(stan, n, k)))].map(para).find(x => x.chce && x.oddaje && !Z.wWojnie(stan, n, x.r));
        if (x) Z.akcja(stan, n, { typ: 'wymiana', cel: x.r, oddaje: x.oddaje, chce: x.chce });
      }
      return wydane;
    });
  });

  // ---- Okna ------------------------------------------------------------------------------------------------------
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod } = WO.P, kto = n => `<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`;
    WO.sekcje.push({ przed: true, html: k => {
      const s = UI.stan, K = D(s, k), t = d => `${d - s.runda} ${W.tur(d - s.runda)}`;
      const l = [K.gwa && `🛡️ gwarancja: ${kto(K.gwa.n)}`, K.baza && `🪖 baza: ${kto(K.baza.n)}`, K.soj && `🤝 sojusz: ${kto(K.soj.n)}`, K.uch && `🏳️ rząd na uchodźstwie: ${kto(K.uch.n)}, ${t(K.uch.do)}`, K.dor && `🧑‍💼 doradcy: ${Object.keys(K.dor).map(kto).join(', ')}`, K.stu && K.stu[UI.ja] && `🎓 studenci wracają za ${t(K.stu[UI.ja])}`].filter(Boolean);
      return (l.length ? `<div class="wp-cechy">${l.map(x => `<span>${x}</span>`).join('')}</div>` : '')
        + (K.porw && K.porw.n === UI.ja ? `<div class="wp-zdarzenie"><span class="wp-ikona">⛓️</span><span><b>Porwano twoich doradców</b><small class="wyciszony">${t(K.porw.do)}, potem −${P.doradcy.strata}%</small></span>${WO.karta(k, 'okup')}</div>` : '')
        + (K.prob && K.prob.n === UI.ja ? `<div class="wp-zdarzenie"><span class="wp-ikona">🛡️</span><span><b>${esc(narod(K.prob.a).nazwa)} napada kraj z twoją gwarancją</b><small class="wyciszony">${t(K.prob.do)} na wypowiedzenie wojny, inaczej −${P.gwarancja.strata}%</small></span><button class="maly" data-wp='${WO.pom.json({ typ: 'wojna', cel: K.prob.a })}' data-pytaj="Wypowiedzieć wojnę: ${esc(narod(K.prob.a).nazwa)}?" data-tak="Wypowiedz wojnę">⚔ Wypowiedz wojnę</button></div>` : ''); } });
    WO.sekcje.push({ html: k => {
      const s = UI.stan, ja = UI.ja, K = D(s, k), w = Z.wplyw(s, k, ja);
      let h = `<h3 class="sekcja">💼 Ministrowie</h3><div class="wp-akcje">${Object.entries(WP.MINISTROWIE).map(([m, X]) => WO.karta(k, 'minister', { m }, { nazwa: X.nazwa, ikona: X.ikona, dopisek: (K.min || {})[m] ? narod(K.min[m]).nazwa : X.opis })).join('')}</div>`;
      if (w >= 25) h += `<h3 class="sekcja">🗳️ Referendum</h3><div class="wp-akcje">${Object.entries(WP.REFERENDA).map(([o, X]) => WO.karta(k, 'referendum', { o }, { nazwa: X.nazwa.replace('Referendum: ', 'O '), ikona: X.ikona, dopisek: X.opis })).join('')}</div>`;
      const ryw = WP.rywale(s, ja, k).filter(r => Z.wplyw(s, k, r) >= 5), moje = Z.krajeZWplywem(s, ja, 5).filter(x => x !== k);
      if (ryw.length && moje.length) h += `<h3 class="sekcja">🔁 Wymiana wpływów</h3><div class="wp-zdarzenie wp-form"><label class="wp-pole">Wychodzi stąd <select data-pole="cel">${ryw.map(r => `<option value="${r}">${esc(narod(r).nazwa)} (${Math.round(Z.wplyw(s, k, r))}%)</option>`).join('')}</select></label><label class="wp-pole">Ty wychodzisz z <select data-pole="oddaje">${moje.sort((a, b) => Z.wplyw(s, a, ja) - Z.wplyw(s, b, ja)).map(x => `<option value="${x}">${esc(narod(x).nazwa)} (${Math.round(Z.wplyw(s, x, ja))}%)</option>`).join('')}</select></label><button class="maly glowny" data-wp='${WO.pom.json({ typ: 'wymiana', chce: k })}'>Zaproponuj</button></div>`;
      return h; } });
    WO.znaczkiKraju.push(k => { const K = D(UI.stan, k); return (K.porw && K.porw.n === UI.ja ? '⛓️' : '') + (K.prob && K.prob.n === UI.ja ? '🛡️' : ''); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
