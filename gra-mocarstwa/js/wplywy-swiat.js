// ============================================================================
//  MOCARSTWA – walka o wpływy, etap 6: rywalizacja światowa
//  głosowania, przewaga w regionie, bloki, tajne umowy o podziale, konferencja światowa, prestiż, napięcie na świecie
//  Stan: stan.wp.nap = napięcie 0–100; glos = trwające głosowanie { temat, cel, do, g: { mocarstwo: 'za' | 'przeciw' } }; uchwaly = [{ temat, cel, do }];
//        bloki = [{ id, zal, moc: [...] }] (kraj w bloku: K.blok = id); podzialy = [{ a, b, ka, kb, do }] (ka bierze a, kb bierze b); prestiz = { co: { n, do } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, D = WP.dane, { zaokr, ogr, wpis, wybierz } = W;
  const S = R.swiat = {
    glosowanie: { co: 8, czas: 2, trwa: 8, sankcje: 0.06, fundusz: 0.8, handel: 0.08, wolnosc: 10 },
    region: { udzial: 0.3, min: 3, podatki: 0.04, punkty: 0.2 },
    blok: { koszt: 40, max: 3, swoi: 1.15, obcy: 0.75, relacje: 15 },
    podzial: { czas: 12, relacje: 40, opinia: 8, strata: 20 },
    konferencja: { co: 10, kraje: 3, wplywy: 15 },
    prestiz: { co: 8, wystawa: { koszt: 22, kraje: 5, zysk: 2 }, igrzyska: { koszt: 45, kraje: 8, zysk: 3 }, kosmos: { koszt: 85, kraje: 12, zysk: 4, technologia: 3 } },
    napiecie: { spada: 2, czesc: 0.08, wrogie: 0.4, wojna: 9, wojnaMaly: 4, prog: [50, 75], ceny: [1.15, 1.3], kontrakty: [1.08, 1.15], poparcie: 0.5 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, wp = stan => stan.wp || (stan.wp = { k: {} }), proc = x => Math.round(x * 100) + '%';
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));

  // ---- Napięcie na świecie -------------------------------------------------------------------
  Z.napiecie = stan => (stan.wp || {}).nap || 0;
  Z.stopienNapiecia = stan => S.napiecie.prog.filter(p => Z.napiecie(stan) >= p).length;   // 0 spokój, 1 wysokie, 2 bardzo wysokie
  WP.napnij = (stan, ile) => {
    const byl = Z.stopienNapiecia(stan); wp(stan).nap = ogr(zaokr(Z.napiecie(stan) + ile, 100), 0, 100);
    if (Z.stopienNapiecia(stan) > byl) wpis(stan, `🌐 ⚠ Napięcie na świecie rośnie: ${Math.round(stan.wp.nap)} / 100. Działania i kontrakty drożeją.`, 'wazne', mocarstwa(stan));
  };
  WP.poDzialaniu.push((stan, n, k, A) => { if (A.wrogie) WP.napnij(stan, S.napiecie.wrogie); });
  WP.cenyExtra.push(stan => [1, ...S.napiecie.ceny][Z.stopienNapiecia(stan)]);
  Z.haki.cenaKontraktu.push(stan => { const m = [1, ...S.napiecie.kontrakty][Z.stopienNapiecia(stan)]; return m > 1 ? { m, opis: `napięcie na świecie +${Math.round((m - 1) * 100)}%` } : null; });
  Z.haki.wojna.push((stan, a, b) => {
    const dwa = Z.mocarstwo(stan, a) && Z.mocarstwo(stan, b);
    if (dwa && Z.stopienNapiecia(stan) && !((stan.narody[a].casus || {})[b] >= stan.runda)) W.dodajUlamek(stan.narody[a], 'stabilnosc', S.napiecie.poparcie);   // łatwiej o wojnę: mniejsza strata poparcia
    WP.napnij(stan, dwa ? S.napiecie.wojna : Z.mocarstwo(stan, a) || Z.mocarstwo(stan, b) ? S.napiecie.wojnaMaly : 1);
  });

  // ---- Głosowania światowe ----------------------------------------------------------------------
  WP.TEMATY = {
    sankcje: { nazwa: 'Sankcje światowe', opis: `podatki wskazanego mocarstwa −${proc(S.glosowanie.sankcje)}` },
    fundusz: { nazwa: 'Fundusz pomocy', opis: `działania gospodarcze tańsze o ${proc(1 - S.glosowanie.fundusz)}` },
    tajne:   { nazwa: 'Zakaz działań tajnych', opis: 'nikt nie prowadzi działań tajnych w mniejszych krajach' },
    handel:  { nazwa: 'Wolny handel', opis: `kontrakty tańsze o ${proc(S.glosowanie.handel)}` },
    wolnosc: { nazwa: 'Wolność krajów', opis: `mocarstwa, które mają co najmniej ${R.progi.danina}% w kraju, tracą tam ${S.glosowanie.wolnosc}%` }
  };
  Z.uchwala = (stan, temat) => ((stan.wp || {}).uchwaly || []).find(u => u.temat === temat && u.do > stan.runda) || null;
  Z.silaGlosu = (stan, n) => 1 + Z.strefa(stan, n).length;
  Z.haki.mnoznikPodatkow.push((stan, n) => { const u = Z.uchwala(stan, 'sankcje'); return u && u.cel === n ? -S.glosowanie.sankcje : 0; });
  WP.cenyExtra.push((stan, n, k, A) => (A.grupa === 'gospodarka' && Z.uchwala(stan, 'fundusz') ? S.glosowanie.fundusz : 1));
  WP.blokady.push((stan, n, k, A) => (A.grupa === 'tajne' && Z.uchwala(stan, 'tajne') ? 'Obowiązuje światowy zakaz działań tajnych.' : null));
  Z.haki.cenaKontraktu.push(stan => (Z.uchwala(stan, 'handel') ? { m: 1 - S.glosowanie.handel, opis: `wolny handel −${proc(S.glosowanie.handel)}` } : null));
  W.AKCJE.glosuj = function (stan, n, a) {
    const g = (stan.wp || {}).glos;
    if (!g || !Z.mocarstwo(stan, n)) return { ok: false, blad: 'Nie trwa teraz żadne głosowanie.' };
    if (!['za', 'przeciw'].includes(a.g)) return { ok: false, blad: 'Zagłosuj za albo przeciw.' };
    if (g.g[n]) return { ok: false, blad: 'Twój głos jest już oddany.' };
    g.g[n] = a.g;
    return { ok: true, tekst: `Głos oddany: ${a.g} (${WP.TEMATY[g.temat].nazwa.toLowerCase()}), siła głosu ${Z.silaGlosu(stan, n)}.` };
  };
  // zdanie komputera zależy od interesu
  const zdanie = (stan, n, g) => {
    const h = WP.skrot(stan, n, 'glos' + g.do) / 4294967296;
    if (g.temat === 'sankcje') return g.cel === n || Z.wSojuszu(stan, n, g.cel) || Z.relacja(stan, n, g.cel) > 15 ? 'przeciw' : Z.relacja(stan, n, g.cel) < 0 || h < 0.4 ? 'za' : 'przeciw';
    if (WP.zdania && WP.zdania[g.temat]) return WP.zdania[g.temat](stan, n, g);
    if (g.temat === 'wolnosc') return Z.krajeZWplywem(stan, n, R.progi.danina).length ? 'przeciw' : 'za';
    return h < (g.temat === 'tajne' ? 0.45 : 0.65) ? 'za' : 'przeciw';
  };
  function nowyGlos(stan, moc) {
    const temat = wybierz(stan, Object.keys(WP.TEMATY).filter(t => !Z.uchwala(stan, t) && (!WP.TEMATY[t].gdy || WP.TEMATY[t].gdy(stan)))), g = { temat, do: stan.runda + S.glosowanie.czas, g: {} };
    if (temat === 'sankcje') g.cel = moc.map(n => ({ n, o: moc.reduce((a, x) => a + (x === n ? 0 : Z.relacja(stan, n, x)), 0) })).sort((a, b) => a.o - b.o || (a.n < b.n ? -1 : 1))[0].n;   // najmniej lubiane mocarstwo
    stan.wp.glos = g;
    wpis(stan, `🌐 🗳️ Głosowanie światowe: ${WP.TEMATY[temat].nazwa.toLowerCase()}${g.cel ? ` (${naz(stan, g.cel)})` : ''}. Głosy przez ${S.glosowanie.czas} tury.`, 'dyplomacja', moc);
  }
  function policzGlosy(stan, moc) {
    const g = stan.wp.glos, w = { za: 0, przeciw: 0 }; delete stan.wp.glos;
    for (const n of moc) { const z = g.g[n] || (stan.narody[n].gracz === 'ai' ? zdanie(stan, n, g) : null); if (z) w[z] += Z.silaGlosu(stan, n); }
    const tak = w.za > w.przeciw && (!g.cel || moc.includes(g.cel));
    if (tak && g.temat === 'wolnosc') for (const n of moc) for (const k of Z.krajeZWplywem(stan, n, R.progi.danina)) WP.zmien(stan, k, n, -S.glosowanie.wolnosc);
    else if (tak) (stan.wp.uchwaly = stan.wp.uchwaly || []).push({ temat: g.temat, cel: g.cel, do: stan.runda + S.glosowanie.trwa });
    wpis(stan, `🌐 🗳️ ${WP.TEMATY[g.temat].nazwa}${g.cel ? ` (${naz(stan, g.cel)})` : ''}: ${tak ? 'przyjęte' : 'odrzucone'}, ${w.za} do ${w.przeciw}.`, 'wazne', moc);
  }

  // ---- Przewaga w regionie ---------------------------------------------------------------------------
  Z.przewagaRegionu = function (stan, r) {   // { n, ile, z, pelna }: kto ma w regionie najwięcej krajów w strefie
    const kraje = Z.maleKraje(stan).filter(k => Z.region(stan, k) === r), w = {};
    for (const k of kraje) { const n = Z.strefaKraju(stan, k); if (n) w[n] = (w[n] || 0) + 1; }
    const [n, ile] = Object.entries(w).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || [null, 0];
    return { n, ile, z: kraje.length, potrzeba: Math.max(S.region.min, Math.ceil(kraje.length * S.region.udzial)), pelna: ile >= Math.max(S.region.min, Math.ceil(kraje.length * S.region.udzial)) };
  };
  Z.regionyMocarstwa = (stan, n) => Object.keys(((stan.wp || {}).reg) || {}).filter(r => stan.wp.reg[r] === n);
  Z.haki.mnoznikPodatkow.push((stan, n) => S.region.podatki * Z.regionyMocarstwa(stan, n).length);
  const punkty = Z.punktyZaStrefy;
  Z.punktyZaStrefy = (stan, n) => zaokr(punkty(stan, n) + S.region.punkty * Z.regionyMocarstwa(stan, n).length, 1000);

  // ---- Bloki --------------------------------------------------------------------------------------------
  Z.bloki = stan => (stan.wp || {}).bloki || [];
  Z.blokMocarstwa = (stan, n) => Z.bloki(stan).find(b => b.moc.includes(n)) || null;
  Z.blokKraju = (stan, k) => { const id = D(stan, k).blok; return (id && Z.bloki(stan).find(b => b.id === id)) || null; };
  Z.nazwaBloku = (stan, b) => `blok: ${naz(stan, b.zal)}`;
  W.AKCJE.blok = function (stan, n, a, N) {
    const b = Z.blokMocarstwa(stan, n);
    if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Bloki tworzą tylko mocarstwa.' };
    if (a.co === 'zaloz') {
      const c = zaokr(S.blok.koszt * Z.mnoznikCenWplywow(stan, n) * (stan.narody[n].trud || 1));
      if (b) return { ok: false, blad: 'Jesteś już w bloku.' };
      if (Z.bloki(stan).length >= S.blok.max) return { ok: false, blad: `Na świecie są już ${S.blok.max} bloki.` };
      if (N.skarb < c) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` };
      N.skarb = zaokr(N.skarb - c); wp(stan).bloki = stan.wp.bloki || []; stan.wp.bloki.push({ id: stan.nastepneId++, zal: n, moc: [n] });
      wpis(stan, `🌐 ${N.nazwa} zakłada blok.`, 'wazne', mocarstwa(stan)); return { ok: true, tekst: 'Blok założony. Zaproś mocarstwa i przyjmij kraje ze swojej strefy.' };
    }
    if (a.co === 'opusc') { if (!b) return { ok: false, blad: 'Nie jesteś w żadnym bloku.' }; wyjdz(stan, b, n); return { ok: true, tekst: 'Opuszczasz blok.' }; }
    if (a.co === 'zapros') return W.propozycja(stan, n, a.cel, { typ: 'blok' });
    return { ok: false, blad: 'Nieznane działanie.' };
  };
  function wyjdz(stan, b, n) {
    b.moc = b.moc.filter(x => x !== n);
    for (const x of b.moc) if (stan.narody[x].zyje && stan.narody[n].zyje) Z.zmienRelacje(stan, n, x, -S.blok.relacje);
    if (b.moc.length) { if (b.zal === n) b.zal = b.moc[0]; } else { stan.wp.bloki = stan.wp.bloki.filter(x => x !== b); for (const K of Object.values(stan.wp.k)) if (K.blok === b.id) delete K.blok; }
    wpis(stan, `🌐 ${naz(stan, n)} opuszcza blok.`, 'dyplomacja', [n, ...b.moc]);
  }
  W.NAZWY_PROP.blok = 'wejścia do bloku';
  Z.haki.propozycja.blok = {
    blad: (stan, n, cel) => (!Z.blokMocarstwa(stan, n) ? 'Najpierw załóż blok.' : !Z.mocarstwo(stan, cel) ? 'Kraje przyjmujesz do bloku w oknie kraju.' : Z.blokMocarstwa(stan, cel) ? `${naz(stan, cel)} jest już w bloku.` : null),
    przyjmij: (stan, p) => { const b = Z.blokMocarstwa(stan, p.od); for (const x of b.moc) Z.zmienRelacje(stan, x, p.do, 10); b.moc.push(p.do); wpis(stan, `🌐 ${naz(stan, p.do)} wchodzi do bloku (${naz(stan, b.zal)}).`, 'wazne', mocarstwa(stan)); },
    ocen: (stan, p) => { const b = Z.blokMocarstwa(stan, p.od), rel = Z.relacja(stan, p.do, p.od); return b.moc.some(x => Z.wWojnie(stan, x, p.do) || Z.relacja(stan, x, p.do) < -20) ? { zgoda: false, powod: 'spór z członkiem bloku' } : rel >= 15 ? true : { zgoda: false, powod: 'za słabe relacje (potrzeba 15)' }; },
    opis: stan => `zaprasza cię <b>do swojego bloku</b> <span class="wyciszony">(w krajach bloku twoje wpływy ×${W.lb(S.blok.swoi)}, obcych ×${W.lb(S.blok.obcy)})</span>`
  };
  WP.akcje.doBloku = { nazwa: 'Przyjmij do bloku', ikona: '🧩', grupa: 'polityka', prog: 50, koszt: 12, zysk: 2, przerwa: 4, opis: `wpływy członków bloku ×${W.lb(S.blok.swoi)}, obcych ×${W.lb(S.blok.obcy)}`,
    ukryta: (stan, n) => !Z.blokMocarstwa(stan, n), blad: (stan, n, k) => (!Z.blokMocarstwa(stan, n) ? 'Nie jesteś w żadnym bloku.' : Z.blokKraju(stan, k) ? 'Kraj należy już do bloku.' : null), zrob: (stan, n, k) => { WP.kraj(stan, k).blok = Z.blokMocarstwa(stan, n).id; } };
  WP.mnozniki.push((stan, n, k) => { const b = Z.blokKraju(stan, k); return b ? (b.moc.includes(n) ? ['kraj twojego bloku', S.blok.swoi] : ['kraj obcego bloku', S.blok.obcy]) : null; });
  Z.haki.wojna.push((stan, a, k) => { const b = Z.malyKraj(stan, k) && Z.blokKraju(stan, k); if (b) for (const n of b.moc) if (n !== a) { Z.zmienRelacje(stan, a, n, -S.blok.relacje); stan.narody[n].casus[a] = Math.max(stan.narody[n].casus[a] || 0, stan.runda + Z.ZASADY.koncesje.casus); } });

  // ---- Tajne umowy o podziale ---------------------------------------------------------------------------------
  Z.podzialy = (stan, n) => ((stan.wp || {}).podzialy || []).filter(p => p.do > stan.runda && (!n || p.a === n || p.b === n));
  // umowa, którą mocarstwo n złamie, działając w kraju k
  Z.obietnicaPodzialu = (stan, n, k) => Z.podzialy(stan, n).find(p => (p.a === n ? p.kb : p.ka) === k) || null;
  W.NAZWY_PROP.podzial = 'tajnej umowy o podziale';
  Z.haki.propozycja.podzial = {
    blad: (stan, n, cel, d) => (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel) ? 'Tajne umowy zawierają tylko mocarstwa.' : !Z.malyKraj(stan, d.moj) || !Z.malyKraj(stan, d.twoj) || d.moj === d.twoj ? 'Wybierz dwa różne kraje.' : Z.podzialy(stan, n).some(p => p.a === cel || p.b === cel) ? 'Macie już tajną umowę.' : null),
    przyjmij: (stan, p) => { (wp(stan).podzialy = stan.wp.podzialy || []).push({ a: p.od, b: p.do, ka: p.moj, kb: p.twoj, do: stan.runda + S.podzial.czas }); Z.zmienRelacje(stan, p.od, p.do, 6); wpis(stan, `🌐 🤫 Tajna umowa: ${naz(stan, p.moj)} dla ${naz(stan, p.od)}, ${naz(stan, p.twoj)} dla ${naz(stan, p.do)} (${S.podzial.czas} tur).`, 'dyplomacja', [p.od, p.do], [p.od, p.do]); },
    ocen: (stan, p) => (Z.wplyw(stan, p.moj, p.do) > Z.wplyw(stan, p.twoj, p.do) + 10 ? { zgoda: false, powod: 'ma tam zbyt duże wpływy' } : Z.relacja(stan, p.do, p.od) < -30 ? { zgoda: false, powod: 'za słabe relacje (potrzeba −30)' } : true),
    opis: (stan, p) => `proponuje <b>tajną umowę o podziale</b>: ${naz(stan, p.moj)} dla niego, <b>${naz(stan, p.twoj)}</b> dla ciebie <span class="wyciszony">(${S.podzial.czas} tur; kto zacznie działać w cudzym kraju, traci ${S.podzial.strata}% w swoim i zaufanie mocarstw)</span>`
  };
  W.AKCJE.podzial = (stan, n, a) => W.propozycja(stan, n, a.cel, { typ: 'podzial', moj: a.moj, twoj: a.twoj });
  WP.poDzialaniu.push((stan, n, k) => {
    const p = Z.obietnicaPodzialu(stan, n, k);
    if (!p) return;
    const r = p.a === n ? p.b : p.a, swoj = p.a === n ? p.ka : p.kb;
    stan.wp.podzialy = stan.wp.podzialy.filter(x => x !== p);
    Z.zmienRelacje(stan, n, r, -S.podzial.relacje); for (const x of mocarstwa(stan)) if (x !== n && x !== r) Z.zmienRelacje(stan, n, x, -S.podzial.opinia);
    WP.zmien(stan, swoj, n, -S.podzial.strata); WP.zapamietaj(stan, swoj, n, -3);
    wpis(stan, `🌐 ⚠ ${naz(stan, n)} łamie tajną umowę o podziale z państwem ${naz(stan, r)} (${naz(stan, k)}). Sprawa wychodzi na jaw: ${naz(stan, swoj)} −${S.podzial.strata}%.`, 'wazne', mocarstwa(stan));
  });
  WP.ostrzezenie = (stan, n, k) => { const p = Z.obietnicaPodzialu(stan, n, k); return p ? `Złamiesz tajną umowę z państwem ${naz(stan, p.a === n ? p.b : p.a)}: relacje −${S.podzial.relacje}, −${S.podzial.strata}% w kraju ${naz(stan, p.a === n ? p.ka : p.kb)}.` : null; };

  // ---- Prestiż -----------------------------------------------------------------------------------------------------
  Z.PRESTIZ = { wystawa: { nazwa: 'Wystawa światowa', ikona: '🎪' }, igrzyska: { nazwa: 'Igrzyska', ikona: '🏅' }, kosmos: { nazwa: 'Lot w kosmos', ikona: '🚀' } };
  Z.nazwaPrestizu = (stan, co) => (co === 'kosmos' && Z.epoka(stan) === '1936' ? 'Lot dookoła świata' : Z.PRESTIZ[co].nazwa);
  Z.cenaPrestizu = (stan, n, co) => zaokr(S.prestiz[co].koszt * Z.mnoznikCenWplywow(stan, n) * (stan.narody[n].trud || 1));
  Z.bladPrestizu = function (stan, n, co) {
    if (!Z.PRESTIZ[co]) return 'Nie ma takiego wydarzenia.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    const p = ((stan.wp || {}).prestiz || {})[co], P = S.prestiz[co];
    if (p && p.do > stan.runda) return `${naz(stan, p.n)} było szybsze. Znów za ${p.do - stan.runda} ${W.tur(p.do - stan.runda)}.`;
    if (P.technologia && stan.narody[n].d.technologia < P.technologia) return `Potrzeba technologii na poziomie ${P.technologia}.`;
    return stan.narody[n].skarb < Z.cenaPrestizu(stan, n, co) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaPrestizu(stan, n, co))}).` : null;
  };
  W.AKCJE.prestiz = function (stan, n, a, N) {
    const bl = Z.bladPrestizu(stan, n, a.co), P = S.prestiz[a.co];
    if (bl) return { ok: false, blad: bl };
    N.skarb = zaokr(N.skarb - Z.cenaPrestizu(stan, n, a.co)); wp(stan).prestiz = stan.wp.prestiz || {}; stan.wp.prestiz[a.co] = { n, do: stan.runda + S.prestiz.co };
    const l = Z.maleKraje(stan).filter(k => !Z.wWojnie(stan, n, k)).sort((x, y) => Z.wplyw(stan, y, n) - Z.wplyw(stan, x, n) || Z.relacja(stan, n, y) - Z.relacja(stan, n, x) || (x < y ? -1 : 1)).slice(0, P.kraje);
    for (const k of l) WP.zmien(stan, k, n, P.zysk);
    wpis(stan, `🌐 ${Z.PRESTIZ[a.co].ikona} ${Z.nazwaPrestizu(stan, a.co)}: ${N.nazwa} zyskuje wpływy w ${l.length} krajach.`, 'wazne', mocarstwa(stan));
    return { ok: true, tekst: `${Z.nazwaPrestizu(stan, a.co)}: +${P.zysk}% wpływów w ${l.length} krajach.` };
  };

  // ---- Koniec rundy ------------------------------------------------------------------------------------------------------
  WP.runda.push((stan, male, moc) => {
    const w = stan.wp;
    if (w.nap) { w.nap = Math.max(0, zaokr(w.nap * (1 - S.napiecie.czesc) - S.napiecie.spada, 100)); if (!w.nap) delete w.nap; }
    if (w.uchwaly) { w.uchwaly = w.uchwaly.filter(u => u.do > stan.runda && (!u.cel || moc.includes(u.cel))); if (!w.uchwaly.length) delete w.uchwaly; }
    if (w.glos && w.glos.do <= stan.runda) policzGlosy(stan, moc);
    else if (!w.glos && stan.runda > 1 && stan.runda % S.glosowanie.co === S.glosowanie.co - 2) nowyGlos(stan, moc);
    // bloki: znikają martwe mocarstwa, zerwane przez wojnę i kraje poza strefą członków
    for (const b of Z.bloki(stan).slice()) for (const n of b.moc.slice()) if (!moc.includes(n) || b.moc.some(x => x !== n && Z.wWojnie(stan, x, n)) || (stan.narody[n].gracz === 'ai' && b.moc[0] !== n && b.moc.some(x => x !== n && Z.relacja(stan, x, n) < -25))) wyjdz(stan, b, n);
    if (w.bloki && !w.bloki.length) delete w.bloki;
    for (const k of male) if (w.k[k].blok) { const b = Z.blokKraju(stan, k); if (!b || !b.moc.some(n => Z.wplyw(stan, k, n) >= R.progi.kontrakty)) delete w.k[k].blok; }
    if (w.podzialy) { w.podzialy = w.podzialy.filter(p => p.do > stan.runda && moc.includes(p.a) && moc.includes(p.b) && male.includes(p.ka) && male.includes(p.kb) && !Z.wWojnie(stan, p.a, p.b)); if (!w.podzialy.length) delete w.podzialy; }
    // konferencja: licytacja o kilka krajów naraz (przetargi z polem konf)
    if (stan.runda >= S.konferencja.co && stan.runda % S.konferencja.co === 0) {
      const l = male.filter(k => !Z.patroni(stan, k).length && !w.przetargi.some(p => p.k === k)).sort((a, b) => Z.niezaleznosc(stan, a) + WP.skrot(stan, a, 'konf' + stan.runda) / 1e8 - Z.niezaleznosc(stan, b) - WP.skrot(stan, b, 'konf' + stan.runda) / 1e8).slice(0, S.konferencja.kraje);
      for (const k of l) w.przetargi.push({ id: stan.nastepneId++, k, do: stan.runda + R.gospodarka.przetarg.czas, oferty: {}, konf: true });
      if (l.length) wpis(stan, `🌐 🏛️ Konferencja światowa: licytacja o kraje ${l.map(k => naz(stan, k)).join(', ')}.`, 'wazne', moc);
    }
    // przewaga w regionach
    const reg = {};
    for (const r of Object.keys(Z.REGIONY)) {
      const p = Z.przewagaRegionu(stan, r), byl = (w.reg || {})[r];
      if (p.pelna) reg[r] = p.n;
      if ((reg[r] || null) !== (byl || null)) wpis(stan, reg[r] ? `🌐 🏆 ${naz(stan, p.n)} ma przewagę w regionie: ${Z.REGIONY[r]} (${p.ile} z ${p.z} krajów).` : `🌐 ${naz(stan, byl)} traci przewagę w regionie: ${Z.REGIONY[r]}.`, 'wazne', moc);
    }
    if (Object.keys(reg).length) w.reg = reg; else delete w.reg;
  });

  // ---- Komputer ------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    A.ocenyKraju.push((stan, n, k, moj) => {
      if (Z.obietnicaPodzialu(stan, n, k)) return -20;   // dotrzymuje tajnych umów
      const r = Z.region(stan, k), b = Z.blokKraju(stan, k), wReg = Z.strefa(stan, n).filter(x => x !== k && Z.region(stan, x) === r).length;
      return Math.min(1, wReg * 0.3) + (b ? (b.moc.includes(n) ? 0.3 : -0.5) : 0);
    });
    A.ocenyAkcji.push((stan, n, k, co, w) => (co === 'doBloku' ? w * 2.5 : w));
    A.dodatkowe.push((stan, n, N, kasa, cele) => {
      let wydane = 0; const g = x => A.gust(stan, n, x + stan.runda), blok = Z.blokMocarstwa(stan, n);
      if (stan.wp && stan.wp.glos && !stan.wp.glos.g[n]) Z.akcja(stan, n, { typ: 'glosuj', g: zdanie(stan, n, stan.wp.glos) });
      for (const co of ['kosmos', 'igrzyska', 'wystawa']) { const c = Z.cenaPrestizu(stan, n, co); if (wydane + c <= N.skarb * 0.4 && g(co) < 0.12 && Z.akcja(stan, n, { typ: 'prestiz', co }).ok) { wydane += c; break; } }
      if (!blok && stan.runda >= 6 && Z.strefa(stan, n).length >= 2 && g('blok') < 0.12) { const c = S.blok.koszt * Z.mnoznikCenWplywow(stan, n) * (stan.narody[n].trud || 1); if (wydane + c <= N.skarb * 0.5 && Z.akcja(stan, n, { typ: 'blok', co: 'zaloz' }).ok) wydane += c; }
      else if (blok && blok.moc.length < 6 && g('zapr') < 0.25) { const c = mocarstwa(stan).filter(x => !Z.blokMocarstwa(stan, x) && Z.relacja(stan, n, x) >= 15).sort((a, b) => Z.relacja(stan, n, b) - Z.relacja(stan, n, a))[0]; if (c) Z.akcja(stan, n, { typ: 'blok', co: 'zapros', cel: c }); }
      if (g('podz') < 0.06 && Z.podzialy(stan, n).length < 2) {
        const moje = Z.krajeZWplywem(stan, n, 10);
        const x = moje.flatMap(moj => WP.rywale(stan, n, moj).filter(r => Z.wplyw(stan, moj, r) < Z.wplyw(stan, moj, n) && !Z.wWojnie(stan, n, r)).map(r => ({ r, moj, twoj: Z.krajeZWplywem(stan, r, 10).find(k => k !== moj && Z.wplyw(stan, k, r) > Z.wplyw(stan, k, n)) }))).find(x => x.twoj);
        if (x) Z.akcja(stan, n, { typ: 'podzial', cel: x.r, moj: x.moj, twoj: x.twoj });
      }
      return wydane;
    });
  });

  // ---- Okna -----------------------------------------------------------------------------------------------------------------
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod, kasa, kropka } = WO.P, kto = n => `<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`, t = d => { const x = Math.max(0, d - UI.stan.runda); return `${x} ${W.tur(x)}`; }, json = WO.pom.json;
    const opcje = l => l.map(([w, n]) => `<option value="${w}">${esc(n)}</option>`).join('');
    function swiat() {
      const s = UI.stan, ja = UI.ja, nap = Z.napiecie(s), st = Z.stopienNapiecia(s), gl = (s.wp || {}).glos, b = Z.blokMocarstwa(s, ja), wolne = mocarstwa(s).filter(n => n !== ja && !Z.blokMocarstwa(s, n)).sort((x, y) => Z.relacja(s, ja, y) - Z.relacja(s, ja, x));
      const uch = ((s.wp || {}).uchwaly || []).map(u => `<span>🗳️ ${WP.TEMATY[u.temat].nazwa}${u.cel ? `: ${kto(u.cel)}` : ''}, ${t(u.do)}</span>`), umowy = Z.podzialy(s, ja).map(p => { const r = p.a === ja ? p.b : p.a; return `<span>🤫 ${kto(r)}: ty ${esc(narod(p.a === ja ? p.ka : p.kb).nazwa)}, on ${esc(narod(p.a === ja ? p.kb : p.ka).nazwa)}, ${t(p.do)}</span>`; });
      return `<h3 class="sekcja">🌡️ Napięcie na świecie</h3><div class="wp-nap"><span class="wp-pasek duzy"><span style="width:${nap}%;background:${['#5fae7d', '#d9a441', '#c5463a'][st]}"></span>${S.napiecie.prog.map(p => `<i style="left:${p}%"></i>`).join('')}</span><b>${Math.round(nap)} / 100</b></div>
        ${st ? `<div class="wp-cechy"><span class="czerwony">działania +${Math.round((S.napiecie.ceny[st - 1] - 1) * 100)}%</span><span class="czerwony">kontrakty +${Math.round((S.napiecie.kontrakty[st - 1] - 1) * 100)}%</span></div>` : ''}
        <h3 class="sekcja">🗳️ Głosowanie światowe</h3>${gl ? `<div class="wp-zdarzenie"><span class="wp-ikona">🗳️</span><span><b>${WP.TEMATY[gl.temat].nazwa}${gl.cel ? `: ${esc(narod(gl.cel).nazwa)}` : ''}</b><small class="wyciszony">${WP.TEMATY[gl.temat].opis} · ${t(gl.do)} · siła głosu ${Z.silaGlosu(s, ja)}</small></span>${gl.g[ja] ? `<span>głos: <b>${gl.g[ja]}</b></span>` : `<button class="maly" data-wp='${json({ typ: 'glosuj', g: 'za' })}'>👍 Za</button><button class="maly" data-wp='${json({ typ: 'glosuj', g: 'przeciw' })}'>👎 Przeciw</button>`}</div>` : `<div class="wyciszony">Następne za ${((S.glosowanie.co - 2 - s.runda) % S.glosowanie.co + S.glosowanie.co) % S.glosowanie.co || S.glosowanie.co} tur.</div>`}${uch.length ? `<div class="wp-cechy">${uch.join('')}</div>` : ''}
        <h3 class="sekcja">🏅 Prestiż</h3><div class="wp-akcje">${Object.keys(Z.PRESTIZ).map(co => { const bl = Z.bladPrestizu(s, ja, co), P = S.prestiz[co]; return `<button class="wp-akcja" data-wp='${json({ typ: 'prestiz', co })}' ${bl ? 'disabled' : ''}><span class="wp-ikona">${Z.PRESTIZ[co].ikona}</span><b>${Z.nazwaPrestizu(s, co)}</b><small>${kasa(Z.cenaPrestizu(s, ja, co))} · <span class="zielony">+${P.zysk}%</span> w ${P.kraje} krajach</small>${bl ? `<small class="wp-powod">${esc(bl)}</small>` : ''}</button>`; }).join('')}</div>
        <h3 class="sekcja">🧩 Bloki</h3>${Z.bloki(s).map(x => `<div class="wp-zdarzenie"><span class="wp-ikona">🧩</span><span><b>${esc(narod(x.zal).nazwa)}</b><small>${x.moc.map(n => kropka(narod(n).kolor) + kto(n)).join(', ')} · krajów: ${Z.maleKraje(s).filter(k => D(s, k).blok === x.id).length}</small></span>${x === b ? `<button class="maly" data-wp='${json({ typ: 'blok', co: 'opusc' })}' data-pytaj="Opuścić blok? Relacje z członkami −${S.blok.relacje}." data-tak="Opuść blok">Opuść</button>` : ''}</div>`).join('') || '<div class="wyciszony">Brak bloków.</div>'}
        ${b ? (wolne.length ? `<div class="wp-form rzad"><select data-pole="cel" aria-label="Mocarstwo">${opcje(wolne.map(n => [n, `${narod(n).nazwa} (relacje ${Z.relacja(s, ja, n)})`]))}</select><button class="maly glowny" data-wp='${json({ typ: 'blok', co: 'zapros' })}'>Zaproś do bloku</button></div>` : '') : `<button class="maly" data-wp='${json({ typ: 'blok', co: 'zaloz' })}' ${Z.bloki(s).length >= S.blok.max ? 'disabled' : ''}>Załóż blok <small>${kasa(zaokr(S.blok.koszt * Z.mnoznikCenWplywow(s, ja)))}</small></button>`}
        ${umowy.length ? `<h3 class="sekcja">🤫 Tajne umowy</h3><div class="wp-cechy">${umowy.join('')}</div>` : ''}
        <h3 class="sekcja">🏆 Regiony</h3><div class="wp-lista">${Object.entries(Z.REGIONY).map(([r, nazwa]) => { const p = Z.przewagaRegionu(s, r); return p.z ? `<div class="wp-region"><span>${nazwa}</span><span>${p.n ? `${kropka(narod(p.n).kolor)}${kto(p.n)} ${p.ile}` : '–'} / ${p.potrzeba}</span><span>${p.pelna ? '🏆' : ''}</span></div>` : ''; }).join('')}</div>
        <div class="wp-dane">${WO.P.temat('wplywySwiat')}</div>`;
    }
    WO.zakladki.push({ id: 'swiat', nazwa: 'Świat', licznik: () => { const g = (UI.stan.wp || {}).glos; return g && !g.g[UI.ja] ? 1 : 0; }, html: swiat });
    WO.sekcje.push({ przed: true, html: k => { const s = UI.stan, b = Z.blokKraju(s, k), p = Z.obietnicaPodzialu(s, UI.ja, k); return b || p ? `<div class="wp-cechy">${b ? `<span>🧩 blok: ${kto(b.zal)}</span>` : ''}${p ? `<span class="czerwony">🤫 tajna umowa: ten kraj bierze ${kto(p.a === UI.ja ? p.b : p.a)}, ${t(p.do)}</span>` : ''}</div>` : ''; } });
    WO.sekcje.push({ html: k => {
      const s = UI.stan, ja = UI.ja, ryw = mocarstwa(s).filter(n => n !== ja && !Z.wWojnie(s, n, ja)).sort((a, b) => Z.wplyw(s, k, b) - Z.wplyw(s, k, a) || narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl')), kraje = Z.maleKraje(s).filter(x => x !== k).sort((a, b) => narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl'));
      return ryw.length && kraje.length ? `<h3 class="sekcja">🤫 Tajna umowa o podziale</h3><div class="wp-zdarzenie wp-form"><span>Ty bierzesz: <b>${esc(narod(k).nazwa)}</b></span><label class="wp-pole">Mocarstwo <select data-pole="cel">${opcje(ryw.map(n => [n, narod(n).nazwa]))}</select></label><label class="wp-pole">bierze <select data-pole="twoj">${opcje(kraje.map(x => [x, narod(x).nazwa]))}</select></label><button class="maly glowny" data-wp='${json({ typ: 'podzial', moj: k })}'>Zaproponuj</button></div>` : ''; } });
  });
})(typeof window !== 'undefined' ? window : globalThis);
