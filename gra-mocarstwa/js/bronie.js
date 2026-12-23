// ============================================================================
//  MOCARSTWA – broń masowego rażenia (etap 1: broń chemiczna, biologiczna i jądrowa, rakiety, obrona, traktaty, szantaż)
//  Głowice jądrowe zostają w N.glowice / N.glowiceW (js/logika.js); reszta w N.ars:
//    { chem, bio (sztuki), rak (poziom rakiet 0–3), prod: [{ co, za }], ob: { maski, szczep, schrony, tarcza } (poziomy 0–3),
//      ud: { r, ile } (uderzenia w tej turze), kara (tura końca kary za złamanie traktatu), blef (niespełnione groźby), groz: { cel: tura } }
//    N.odwet = { sprawca: tura } – do tej tury odpowiedź tą samą bronią kosztuje o połowę mniej
//    stan.epi = [{ id, od (sprawca albo null), start, k: { kraj: tura końca }, byli: { kraj: 1 } }] – epidemie
//    miasto.skaz = tura, do której miasto jest skażone
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr, ogr, wpis, los, wybierz } = W;
  const R = Z.ZASADY.bronie = {
    chem: { koszt: 16, sur: { gaz: 3, wegiel: 3 }, tury: 2, max: 10, lab: 1, tw: 0 },
    bio:  { koszt: 30, sur: { rzadkie: 1, kobalt: 1 }, tury: 3, max: 10, lab: 2, tw: 3 },
    rakiety: { koszt: [0, 30, 60, 100], tw: [0, 2, 4, 6], tury: 2, zelazo: 6, region: 45 },   // poziom 1: kraj sąsiadujący przez morze, 2: do „region” stopni, 3: cały świat
    obrona: { max: 3, tury: 1, maski: { koszt: 8, sila: 0.25 }, szczep: { koszt: 12, sila: 0.25 }, schrony: { koszt: 20, sila: 0.2 }, tarcza: { koszt: 45, sila: 0.15, tw: 4 } },
    uderzenia: 2,                          // uderzeń na turę
    skutki: {
      chem: { front: 12, wojsko: 0.05, miasto: 0.04, skazenie: 0.004, tury: 2, relacje: 12, poparcie: 0.6, napiecie: 6, wplywy: 2 },
      bio:  { front: 6, wojsko: 0.04, miasto: 0.02, relacje: 18, poparcie: 1, napiecie: 9, wplywy: 3 },
      atom: { front: 30, wojsko: 0.25, sprzet: 0.25, miasto: 0.45, budynki: 0.7, przepada: 0.35, umocnienia: 2, skazenie: 0.012, tury: 5, sasiedzi: 0.004, turySasiedzi: 3, relacje: 35, poparcie: 2, napiecie: 25, wplywy: 10 }
    },
    odwet: { tury: 3, razy: 0.5 },
    epidemia: { ludnosc: 0.012, podatki: 0.08, tury: 4, szansa: 0.3, max: 14 },
    traktat: { wykrycie: 0.25, relacje: 6, podatki: 0.05, tury: 5 },
    szantaz: { relacje: 25, napiecie: 4, przerwa: 8, blef: 3, kasa: 0.6, wplywy: 0.5 },
    ai: { skarb: 0.25 }
  };
  Z.BRONIE = {
    chem: { nazwa: 'Broń chemiczna', ladunek: 'ładunek chemiczny', ikona: '🧪', ob: 'maski' },
    bio:  { nazwa: 'Broń biologiczna', ladunek: 'ładunek biologiczny', ikona: '🦠', ob: 'szczep' },
    atom: { nazwa: 'Głowica jądrowa', ladunek: 'głowica jądrowa', ikona: '☢️', ob: 'schrony' }
  };
  Z.OBRONA = {
    maski:   { nazwa: 'Maski', ikona: '😷', opis: `broń chemiczna −${Math.round(R.obrona.maski.sila * 100)}%` },
    szczep:  { nazwa: 'Szczepionki', ikona: '💉', opis: `broń biologiczna i epidemie −${Math.round(R.obrona.szczep.sila * 100)}%` },
    schrony: { nazwa: 'Schrony dla ludności', ikona: '🏚️', opis: `głowice −${Math.round(R.obrona.schrony.sila * 100)}%` },
    tarcza:  { nazwa: 'Tarcza antyrakietowa', ikona: '🛰️', opis: `+${Math.round(R.obrona.tarcza.sila * 100)}% szans zestrzelenia` }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, proc = x => Math.round(x * 100) + '%';
  const PUSTY = Object.freeze({ chem: 0, bio: 0, rak: 0, prod: Object.freeze([]), ob: Object.freeze({}) });
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  Z.arsenal = (stan, n) => stan.narody[n].ars || PUSTY;
  const ars = (stan, n) => { const N = stan.narody[n]; return N.ars || (N.ars = { chem: 0, bio: 0, rak: 0, prod: [], ob: {} }); };
  Z.wezArsenal = ars;
  Z.ileBroni = (stan, n, co) => (co === 'atom' ? stan.narody[n].glowice || 0 : Z.arsenal(stan, n)[co] || 0);
  Z.wProdukcji = (stan, n, co) => (co === 'atom' ? (stan.narody[n].glowiceW || []).length : Z.arsenal(stan, n).prod.filter(x => x.co === co).length);
  Z.obrona = (stan, n, co) => Z.arsenal(stan, n).ob[co] || 0;
  // najwyższy poziom działającego laboratorium
  Z.poziomLaboratorium = (stan, n) => stan.narody[n].obiekty.reduce((a, o) => (o.typ === 'laboratorium' && !o.stoi && !o.sab && !o.wl ? Math.max(a, o.poz || 1) : a), 0);
  Z.nazwaRakiet = (stan, p) => (stan.scenariusz === '1936' ? ['samoloty przy granicy', 'bombowce dalekiego zasięgu', 'rakiety V-1', 'rakiety międzykontynentalne'] : ['wyrzutnie przy granicy', 'rakiety krótkiego zasięgu', 'rakiety średniego zasięgu', 'rakiety międzykontynentalne'])[p];

  // ---- Produkcja ---------------------------------------------------------------------
  // co: chem | bio | rakiety | maski | szczep | schrony | tarcza; ceny rosną z dochodem (wolniej niż on sam)
  Z.mnoznikCenBroni = (stan, n) => zaokr(Math.pow(Z.mnoznikCenWplywow(stan, n), 0.8), 100);
  Z.kosztBroni = function (stan, n, co) {
    const d = (1 + Z.ZASADY.doplataKorupcja * stan.narody[n].d.korupcja) * (stan.narody[n].trud || 1) * Z.mnoznikCenBroni(stan, n), A = Z.arsenal(stan, n);
    if (R[co] && co !== 'rakiety' && co !== 'obrona') return { pieniadze: zaokr(R[co].koszt * d), sur: R[co].sur, tury: R[co].tury };
    if (co === 'rakiety') { const p = Math.min(3, A.rak + 1); return { pieniadze: zaokr(R.rakiety.koszt[p] * d), sur: { zelazo: R.rakiety.zelazo * p }, tury: R.rakiety.tury }; }
    const p = Math.min(R.obrona.max, Z.obrona(stan, n, co) + 1);
    return { pieniadze: zaokr(R.obrona[co].koszt * p * d), sur: {}, tury: R.obrona.tury };
  };
  Z.bladBroni = function (stan, n, co) {
    const N = stan.narody[n], A = Z.arsenal(stan, n), tw = Z.techWojska(N);
    if (co === 'chem' || co === 'bio') {
      const X = R[co], lab = Z.poziomLaboratorium(stan, n);
      if (lab < X.lab) return `Potrzebne działające laboratorium na poziomie ${X.lab}.`;
      if (tw < X.tw - 1e-9) return `Potrzebna technologia wojska ${X.tw}.`;
      return A[co] + Z.wProdukcji(stan, n, co) >= X.max ? `Najwyżej ${X.max} sztuk (razem z produkcją).` : null;
    }
    if (co === 'rakiety') {
      if (A.rak >= 3) return 'Masz już rakiety o największym zasięgu.';
      if (A.prod.some(x => x.co === co)) return 'Rakiety są już w budowie.';
      return tw < R.rakiety.tw[A.rak + 1] - 1e-9 ? `Potrzebna technologia wojska ${R.rakiety.tw[A.rak + 1]}.` : null;
    }
    if (!Z.OBRONA[co]) return 'Nie ma takiej broni ani obrony.';
    if (Z.obrona(stan, n, co) >= R.obrona.max) return 'Najwyższy poziom.';
    if (A.prod.some(x => x.co === co)) return 'Już w budowie.';
    return tw < (R.obrona[co].tw || 0) - 1e-9 ? `Potrzebna technologia wojska ${R.obrona[co].tw}.` : null;
  };
  const NAZWA_CO = co => (Z.BRONIE[co] ? Z.BRONIE[co].ladunek : co === 'rakiety' ? 'rakiety' : Z.OBRONA[co].nazwa.toLowerCase());
  W.AKCJE.bron = function (stan, n, a, N) {
    const bl = Z.bladBroni(stan, n, a.co);
    if (bl) return { ok: false, blad: bl };
    const k = Z.kosztBroni(stan, n, a.co), b = W.niestac(N, k);
    if (b) return { ok: false, blad: b };
    W.zaplac(N, k); ars(stan, n).prod.push({ co: a.co, za: k.tury });
    return { ok: true, tekst: `W budowie: ${NAZWA_CO(a.co)}, gotowe za ${k.tury} ${W.tur(k.tury)}.` };
  };
  Z.haki.tura.push((stan, n, N) => {
    if (!N.ars) return;
    const A = N.ars;
    for (const x of A.prod) x.za--;
    for (const x of A.prod.filter(x => x.za <= 0)) {
      if (x.co === 'chem' || x.co === 'bio') A[x.co]++;
      else if (x.co === 'rakiety') { A.rak++; N.raport.push(`🚀 Gotowe: ${Z.nazwaRakiet(stan, A.rak)}.`); continue; }
      else A.ob[x.co] = (A.ob[x.co] || 0) + 1;
      N.raport.push(`${(Z.BRONIE[x.co] || Z.OBRONA[x.co]).ikona} Gotowe: ${NAZWA_CO(x.co)}.`);
    }
    A.prod = A.prod.filter(x => x.za > 0);
  });
  Z.haki.upadek.push((stan, n) => { delete stan.narody[n].ars; delete stan.narody[n].odwet; });

  // ---- Zasięg i uderzenie ------------------------------------------------------------------
  // jakiego poziomu rakiet trzeba, żeby dosięgnąć państwa
  Z.potrzebneRakiety = function (stan, n, cel) {
    const z = Z.zasieg(stan, n, cel);
    if (z === 'lad') return 0;
    if (z === 'morze') return 1;
    const st = x => { const N = stan.narody[x], m = (stan.miasta || []).find(q => q.kto === x && q.stol); return m ? m.p : Z.scen(stan).terytoria[N.stolica].s; };
    return Z.odleglosc(st(n), st(cel)) <= R.rakiety.region ? 2 : 3;
  };
  Z.szansaTarczy = (stan, cel) => R.obrona.tarcza.sila * Z.obrona(stan, cel, 'tarcza');
  Z.uderzeniaTeraz = (stan, n) => { const u = Z.arsenal(stan, n).ud; return u && u.r === stan.runda ? u.ile : 0; };
  // ile zostaje ze skutku po obronie celu (1 = nic nie chroni)
  Z.oslona = (stan, cel, co) => 1 - R.obrona[Z.BRONIE[co].ob].sila * Z.obrona(stan, cel, Z.BRONIE[co].ob);
  // miejsce (z okna): „front” albo numer miasta
  const cel = a => (a.miejsce === undefined ? a : Object.assign({}, a, a.miejsce === 'front' ? { gdzie: 'front' } : { gdzie: 'miasto', miasto: isNaN(+a.miejsce) ? a.miejsce : +a.miejsce }));
  Z.bladUderzenia = function (stan, n, a) {
    const X = Z.BRONIE[a.co], C = stan.narody[a.cel];
    if (!X) return 'Nie ma takiej broni.';
    if (!C || !C.zyje || a.cel === n) return 'Nieprawidłowy cel.';
    if (!Z.wWojnie(stan, n, a.cel)) return 'Tej broni użyjesz tylko w czasie wojny.';
    if (Z.ileBroni(stan, n, a.co) < 1) return `Nie masz: ${X.ladunek}.`;
    if (Z.uderzeniaTeraz(stan, n) >= R.uderzenia) return `Najwyżej ${R.uderzenia} uderzenia na turę.`;
    const p = Z.potrzebneRakiety(stan, n, a.cel);
    if (Z.arsenal(stan, n).rak < p) return `Za daleko – potrzebne ${Z.nazwaRakiet(stan, p)}.`;
    if (a.gdzie !== 'front' && a.gdzie !== 'miasto') return 'Wybierz front albo miasto.';
    if (a.gdzie === 'miasto') { const m = Z.miasto(stan, a.miasto); if (!m || m.kto !== a.cel || m.za > 0) return 'Wybierz miasto wroga.'; }
    return null;
  };
  // co się stanie (do okna i dla komputera)
  Z.prognozaUderzenia = function (stan, n, a) {
    const S = R.skutki[a.co], o = Z.oslona(stan, a.cel, a.co), m = a.gdzie === 'miasto' ? Z.miasto(stan, a.miasto) : null;
    return { tarcza: Z.szansaTarczy(stan, a.cel), front: m ? 0 : Math.round(S.front * o), wojsko: m ? 0 : S.wojsko * o, ludnosc: m ? zaokr(m.lud * S.miasto * o) : 0, odwet: Z.maOdwet(stan, n, a.cel), relacje: Math.round(S.relacje * (Z.maOdwet(stan, n, a.cel) ? R.odwet.razy : 1)) };
  };
  Z.maOdwet = (stan, n, cel) => ((stan.narody[n].odwet || {})[cel] || 0) >= stan.runda;
  const skaz = (stan, n, ile, tury, zr) => { const N = stan.narody[n]; N.skazenie = (N.skazenie || []).concat({ ile, do: stan.runda + tury, zr }); };
  // świat potępia sprawcę
  function potepienie(stan, n, co, cel) {
    const S = R.skutki[co], q = Z.maOdwet(stan, n, cel) ? R.odwet.razy : 1;
    for (const x of Object.keys(stan.narody)) if (x !== n && stan.narody[x].zyje) Z.zmienRelacje(stan, n, x, -S.relacje * q);
    W.dodajUlamek(stan.narody[n], 'stabilnosc', -S.poparcie * q);
    WP.napnij(stan, S.napiecie * q);
    if (stan.wp) for (const k of Z.krajeZWplywem(stan, n)) WP.zmien(stan, k, n, -S.wplywy * q);
    if (co === 'atom' && q === 1) for (const x of mocarstwa(stan)) if (x !== n) stan.narody[x].casus[n] = Math.max(stan.narody[x].casus[n] || 0, stan.runda + 6);
    const C = stan.narody[cel]; C.odwet = C.odwet || {}; C.odwet[n] = stan.runda + R.odwet.tury;
    if (Z.uchwala(stan, 'bron')) kara(stan, n, 'użycie broni');
  }
  W.AKCJE.uderzenie = function (stan, n, a, N) {
    a = cel(a);
    const bl = Z.bladUderzenia(stan, n, a);
    if (bl) return { ok: false, blad: bl };
    const X = Z.BRONIE[a.co], S = R.skutki[a.co], C = stan.narody[a.cel], m = a.gdzie === 'miasto' ? Z.miasto(stan, a.miasto) : null, A = ars(stan, n);
    const o = Z.oslona(stan, a.cel, a.co), gdzie = m ? m.n : 'front';
    if (a.co === 'atom') N.glowice--; else A[a.co]--;
    A.ud = { r: stan.runda, ile: Z.uderzeniaTeraz(stan, n) + 1 };
    N.licz.bronie = (N.licz.bronie || 0) + 1; C.napad = stan.runda;
    if (A.groz) delete A.groz[a.cel];
    for (const f of Z.haki.uderzenie) f(stan, n, a);
    if (los(stan) < Z.szansaTarczy(stan, a.cel)) {
      potepienie(stan, n, a.co, a.cel);
      wpis(stan, `${X.ikona} ${N.nazwa} atakuje: ${C.nazwa} (${gdzie}). Tarcza antyrakietowa zestrzeliwuje ładunek.`, 'wazne', mocarstwa(stan).concat(n, a.cel));
      return { ok: true, udana: false, tekst: 'Tarcza antyrakietowa zestrzeliła ładunek.' };
    }
    const skutki = [];
    if (m) {
      const ub = zaokr(m.lud * S.miasto * o, 10); m.lud = Math.max(Z.ZASADY.miasta.minLud, zaokr(m.lud - ub, 10)); skutki.push(`ludność −${Z.liczba(ub)} tys.`);
      if (S.skazenie) { m.skaz = stan.runda + S.tury; skaz(stan, a.cel, S.skazenie * o, S.tury, a.co); }
      if (a.co === 'atom') {
        let znik = 0, stoja = 0;
        for (const b of C.obiekty.filter(b => b.m === m.id && !b.poza)) {
          if (los(stan) >= S.budynki * o) continue;
          if (los(stan) < S.przepada) { C.obiekty.splice(C.obiekty.indexOf(b), 1); W.zdejmijBudynek(C, b.typ, b.s); znik++; } else { if ((b.poz || 1) > 1) b.poz--; b.sab = 1; delete b.naprawa; stoja++; }
        }
        m.um = Math.max(0, (m.um || 0) - S.umocnienia);
        if (znik || stoja) skutki.push(`budynki: ${znik} zniszczone, ${stoja} stoi`);
        for (const x of Z.sasiedniNarody(stan, a.cel)) if (x !== n && stan.narody[x].zyje) skaz(stan, x, S.sasiedzi, S.turySasiedzi, 'atom');
        W.dodajUlamek(C, 'stabilnosc', -0.6);
      }
    } else {
      const w = Z.wojna(stan, n, a.cel), ile = S.front * o * (w.a === n ? 1 : -1), byl = w.postep;
      w.postep = ogr(zaokr(w.postep + ile), Math.min(-99, byl), Math.max(99, byl)); skutki.push(`front +${Math.round(Math.abs(w.postep - byl))}`);
      const z = Z.zolnierze(C) * S.wojsko * o; W.dodajUlamek(C, 'wojsko', -z / Z.DZIALY.wojsko.jedn.krok); skutki.push(`żołnierze −${Z.liczba(z)} tys.`);
      if (S.sprzet) for (const kat of ['wojsko', 'lotnictwo']) W.stracSprzet(stan, a.cel, kat, S.sprzet * o);
      if (S.skazenie) skaz(stan, a.cel, S.skazenie * o * 0.5, S.tury, a.co);
    }
    if (a.co === 'bio') { Z.nowaEpidemia(stan, a.cel, n); skutki.push('epidemia'); }
    potepienie(stan, n, a.co, a.cel);
    W.synchronizuj(stan, a.cel); W.przeliczFronty(stan);
    wpis(stan, `${X.ikona} ${N.nazwa} używa broni masowego rażenia: ${C.nazwa}, ${gdzie} (${skutki.join(', ')}).`, 'wazne', mocarstwa(stan).concat(n, a.cel));
    return { ok: true, udana: true, tekst: `${X.nazwa} – ${gdzie}: ${skutki.join(', ')}.` };
  };

  // ---- Epidemie --------------------------------------------------------------------------------
  Z.epidemie = stan => stan.epi || [];
  Z.maEpidemie = (stan, n) => Z.epidemie(stan).some(e => e.k[n] !== undefined);
  Z.nowaEpidemia = function (stan, k, od) {
    const e = { id: stan.nastepneId++, od: od || null, start: stan.runda, k: { [k]: stan.runda + R.epidemia.tury }, byli: { [k]: 1 } };
    (stan.epi = stan.epi || []).push(e);
    wpis(stan, `🦠 Epidemia: ${naz(stan, k)}. Może przejść do sąsiadów.`, 'wazne', [k, ...Z.sasiedniNarody(stan, k), ...(od ? [od] : [])]);
    return e;
  };
  Z.haki.mnoznikPodatkow.push((stan, n) => (stan.epi && Z.maEpidemie(stan, n) ? -R.epidemia.podatki * (1 - R.obrona.szczep.sila * Z.obrona(stan, n, 'szczep')) : 0));
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.epi || !Z.maEpidemie(stan, n)) return;
    const u = Z.ludnosc(stan, n) * R.epidemia.ludnosc * (1 - R.obrona.szczep.sila * Z.obrona(stan, n, 'szczep'));
    Z.zmienLudnosc(stan, n, -u); N.raport.push(`🦠 Epidemia: ludność −${Z.liczba(u)} tys., podatki −${proc(R.epidemia.podatki)}.`);
  });
  function rozchodzenie(stan) {
    if (!stan.epi) return;
    for (const e of stan.epi) {
      const nowe = [];
      if (stan.runda - e.start < R.epidemia.max) for (const k of Object.keys(e.k)) {
        if (!stan.narody[k].zyje) continue;
        const l = Z.sasiedniNarody(stan, k).filter(x => stan.narody[x] && stan.narody[x].zyje && !e.byli[x]);
        if (!l.length) continue;
        const x = wybierz(stan, l);
        if (los(stan) < R.epidemia.szansa * (1 - R.obrona.szczep.sila * Z.obrona(stan, x, 'szczep')) && !e.byli[x]) { e.byli[x] = 1; nowe.push(x); }
      }
      for (const k of Object.keys(e.k)) if (!stan.narody[k].zyje || e.k[k] <= stan.runda) delete e.k[k];
      for (const x of nowe) { e.k[x] = stan.runda + R.epidemia.tury; wpis(stan, `🦠 Epidemia dociera do państwa ${naz(stan, x)}.`, 'wazne', [x]); }
    }
    stan.epi = stan.epi.filter(e => Object.keys(e.k).length);
    if (!stan.epi.length) delete stan.epi;
  }

  // ---- Traktaty i inspekcje (nowe tematy głosowań światowych) -----------------------------------------
  WP.TEMATY.bron = { nazwa: 'Zakaz broni masowego rażenia', opis: `kto jest przyłapany na produkcji albo jej używa: podatki −${proc(R.traktat.podatki)}, relacje −${R.traktat.relacje} ze wszystkimi` };
  WP.TEMATY.inspekcje = { nazwa: 'Inspekcje arsenałów', opis: 'arsenały wszystkich mocarstw są jawne' };
  WP.zdania = Object.assign(WP.zdania || {}, {
    bron: (stan, n) => (Z.silaArsenalu(stan, n) > 0 || Z.wProdukcji(stan, n, 'atom') ? 'przeciw' : 'za'),
    inspekcje: (stan, n) => (Z.silaArsenalu(stan, n) > 1 ? 'przeciw' : 'za')
  });
  Z.silaArsenalu = (stan, n) => { const A = Z.arsenal(stan, n); return A.chem * 0.3 + A.bio * 0.6 + (stan.narody[n].glowice || 0); };
  function kara(stan, n, za) {
    const A = ars(stan, n);
    if (A.kara > stan.runda) return;
    A.kara = stan.runda + R.traktat.tury;
    for (const x of mocarstwa(stan)) if (x !== n) Z.zmienRelacje(stan, n, x, -R.traktat.relacje);
    wpis(stan, `☣️ ${naz(stan, n)} łamie światowy zakaz (${za}): podatki −${proc(R.traktat.podatki)} przez ${R.traktat.tury} tur.`, 'wazne', mocarstwa(stan));
  }
  Z.haki.mnoznikPodatkow.push((stan, n) => ((stan.narody[n].ars || {}).kara > stan.runda ? -R.traktat.podatki : 0));
  // czy ja znam arsenał państwa: własny, sojusznika, przy inspekcjach albo z raportu zwiadu wojskowego (wtedy dane z tamtej tury)
  Z.ukrytePrzedInspekcja = () => false;   // etap 2: przekupieni inspektorzy
  Z.znanyArsenal = function (stan, ja, kto) {
    const pelny = () => { const A = Z.arsenal(stan, kto); return { chem: A.chem, bio: A.bio, atom: stan.narody[kto].glowice || 0, rak: A.rak, tarcza: A.ob.tarcza || 0 }; };
    if (ja === kto || Z.widziWszystko(stan, ja, kto) || (Z.uchwala(stan, 'inspekcje') && Z.mocarstwo(stan, kto) && !Z.ukrytePrzedInspekcja(stan, kto))) return Object.assign(pelny(), { r: stan.runda });
    const r = Z.raport(stan, ja, kto, 'wojsko');
    return r && r.d.ars ? Object.assign({}, r.d.ars, { r: r.r }) : null;
  };

  // ---- Szantaż ----------------------------------------------------------------------------------------------
  W.NAZWY_PROP.szantaz = '(groźba)';
  Z.ZADANIA_SZANTAZU = { kasa: 'pieniądze', kraj: 'wpływy w kraju', pokoj: 'pokój' };
  const kwotaSzantazu = (stan, cel) => zaokr(Math.max(0, stan.narody[cel].skarb) * R.szantaz.kasa);
  // jak bardzo cel boi się groźby (0–1)
  Z.strach = function (stan, n, cel, co) {
    const ile = Math.min(3, Z.ileBroni(stan, n, co)), A = Z.arsenal(stan, n), waga = { atom: 0.2, bio: 0.11, chem: 0.07 }[co] || 0;
    const sila = Z.silaWojska(stan, n) / Math.max(0.05, Z.silaWojska(stan, cel));
    return ogr(0.1 + waga * ile + 0.12 * ogr(sila - 1, -1, 2) - 0.09 * Math.min(5, stan.narody[cel].glowice || 0) - 0.05 * Z.obrona(stan, cel, 'tarcza') - 0.12 * (A.blef || 0) + (Z.wWojnie(stan, n, cel) ? 0.1 : 0) + 0.05 * Math.min(4, stan.narody[n].licz.bronie || 0), 0, 0.95);
  };
  Z.haki.propozycja.szantaz = {
    blad: (stan, n, cel, d) => {
      const A = Z.arsenal(stan, n);
      if (!Z.BRONIE[d.co] || !Z.ZADANIA_SZANTAZU[d.zada]) return 'Wybierz broń i żądanie.';
      if (Z.ileBroni(stan, n, d.co) < 1) return `Nie masz: ${Z.BRONIE[d.co].ladunek}.`;
      if (A.rak < Z.potrzebneRakiety(stan, n, cel)) return 'Ten kraj leży poza zasięgiem twoich rakiet.';
      if (Z.wSojuszu(stan, n, cel)) return 'To twój sojusznik.';
      if (d.id === undefined && ((A.szant || {})[cel] || 0) > stan.runda) return `Kolejna groźba za ${A.szant[cel] - stan.runda} ${W.tur(A.szant[cel] - stan.runda)}.`;
      if (d.zada === 'pokoj') return Z.wWojnie(stan, n, cel) ? null : 'Nie ma wojny.';
      if (Z.wWojnie(stan, n, cel)) return 'W czasie wojny możesz zażądać tylko pokoju.';
      if (d.zada === 'kraj') return Z.malyKraj(stan, d.k) && Z.wplyw(stan, d.k, cel) >= 5 ? null : 'Wybierz kraj, w którym to mocarstwo ma co najmniej 5% wpływów.';
      return null;
    },
    przyjmij: (stan, p) => {
      const C = stan.narody[p.do], N = stan.narody[p.od]; let co = 'pokój';
      if (p.zada === 'kasa') { const q = kwotaSzantazu(stan, p.do); C.skarb = zaokr(C.skarb - q); N.skarb = zaokr(N.skarb + q); co = Z.kasa(q); }
      else if (p.zada === 'kraj') { const jest = Z.wplyw(stan, p.k, p.do); WP.zmien(stan, p.k, p.do, -jest); WP.zmien(stan, p.k, p.od, jest * R.szantaz.wplywy); co = `wpływy w kraju ${naz(stan, p.k)}`; }
      else { stan.wojny = stan.wojny.filter(w => !((w.a === p.od && w.b === p.do) || (w.a === p.do && w.b === p.od))); stan.relacje[W.klucz(p.od, p.do)] = -70; W.przeliczFronty(stan); }
      W.dodajUlamek(C, 'stabilnosc', -0.3);
      wpis(stan, `${Z.BRONIE[p.co].ikona} ${C.nazwa} ulega groźbie państwa ${N.nazwa}: ${co}.`, 'wazne', [p.od, p.do]);
    },
    odmowa: (stan, p) => {
      const N = stan.narody[p.od], A = ars(stan, p.od);
      N.casus[p.do] = Math.max(N.casus[p.do] || 0, stan.runda + R.szantaz.blef); (A.groz = A.groz || {})[p.do] = stan.runda + R.szantaz.blef;
      W.dodajUlamek(stan.narody[p.do], 'stabilnosc', 0.2);
      wpis(stan, `✊ ${naz(stan, p.do)} nie ulega groźbie państwa ${N.nazwa}.`, 'wazne', [p.od, p.do]);
    },
    ocen: (stan, p) => (WP.skrot(stan, p.do, 'szantaz' + p.od + stan.runda) / 4294967296 < Z.strach(stan, p.od, p.do, p.co) ? true : { zgoda: false, powod: 'nie wierzy w groźbę' }),
    opis: (stan, p) => `grozi ci bronią (<b>${Z.BRONIE[p.co].nazwa.toLowerCase()}</b>) i żąda: <b>${p.zada === 'kasa' ? Z.kasa(kwotaSzantazu(stan, p.do)) : p.zada === 'kraj' ? `twoich wpływów w kraju ${naz(stan, p.k)}` : 'pokoju'}</b>`
  };
  W.AKCJE.szantaz = function (stan, n, a) {
    const w = W.propozycja(stan, n, a.cel, { typ: 'szantaz', co: a.co, zada: a.zada, k: a.k });
    if (!w.ok) return w;
    const A = ars(stan, n); A.szant = A.szant || {}; A.szant[a.cel] = stan.runda + R.szantaz.przerwa;
    if (!Z.wWojnie(stan, n, a.cel)) Z.zmienRelacje(stan, n, a.cel, -R.szantaz.relacje);
    WP.napnij(stan, R.szantaz.napiecie);
    if (w.zgoda !== undefined) w.tekst = w.zgoda ? `${naz(stan, a.cel)} ulega groźbie.` : `${naz(stan, a.cel)} nie ulega. Masz ${R.szantaz.blef} tury na atak, potem groźba okaże się blefem.`;
    return w;
  };

  // ---- Koniec rundy ----------------------------------------------------------------------------------------------
  Z.haki.runda.push(stan => {
    rozchodzenie(stan);
    for (const m of stan.miasta || []) if (m.skaz && m.skaz <= stan.runda) delete m.skaz;
    const zakaz = Z.uchwala(stan, 'bron'), jawne = Z.uchwala(stan, 'inspekcje');
    for (const n of Object.keys(stan.narody)) {
      const N = stan.narody[n];
      if (N.odwet) { for (const x of Object.keys(N.odwet)) if (N.odwet[x] <= stan.runda) delete N.odwet[x]; if (!Object.keys(N.odwet).length) delete N.odwet; }
      if (!N.ars) continue;
      const A = N.ars;
      if (A.szant) for (const x of Object.keys(A.szant)) if (A.szant[x] <= stan.runda) delete A.szant[x];
      if (A.groz) for (const x of Object.keys(A.groz)) {   // groźba bez pokrycia: następne działają słabiej
        if (A.groz[x] > stan.runda) continue;
        delete A.groz[x]; A.blef = (A.blef || 0) + 1; wpis(stan, `${N.nazwa}: groźba okazuje się blefem.`, 'dyplomacja', [n, x]);
      }
      if (zakaz && N.zyje && (A.prod.some(x => Z.BRONIE[x.co]) || (N.glowiceW || []).length) && !Z.ukrytePrzedInspekcja(stan, n) && los(stan) < (jawne ? 1 : R.traktat.wykrycie)) kara(stan, n, 'tajna produkcja');
    }
  });

  // ---- Komputer ----------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    const g = (stan, n, x) => A.gust(stan, n, x);
    // wydaje najwyżej budzet; zwraca, ile wydał
    AI.bronie = function (stan, n, N, budzet) {
      if (!Z.mocarstwo(stan, n)) return;
      const moje = Z.arsenal(stan, n), wrogowie = Z.wrogowie(stan, n), ag = N.agresja || 0.03;
      let kasa = Math.min(budzet, N.skarb);
      const kup = co => { if (Z.bladBroni(stan, n, co)) return false; const k = Z.kosztBroni(stan, n, co); if (k.pieniadze > kasa || W.niestac(N, k)) return false; const w = Z.akcja(stan, n, { typ: 'bron', co }); if (w.ok) kasa -= k.pieniadze; return w.ok; };
      // obrona: gdy wróg albo nielubiany sąsiad ma znaną broń (komputer też nie wie wszystkiego – patrzy na uderzenia i wojny)
      const bity = Object.keys(N.odwet || {}).length > 0, grozni = wrogowie.filter(x => Z.silaArsenalu(stan, x) > 0);
      if (bity || grozni.length) {
        const co = grozni.some(x => (stan.narody[x].glowice || 0) > 0) ? ['tarcza', 'schrony', 'maski', 'szczep'] : ['maski', 'szczep', 'tarcza'];
        for (const x of co) if (kup(x)) break;
      } else if (Z.maEpidemie(stan, n)) kup('szczep');
      else if (g(stan, n, 'ob' + stan.runda) < 0.03) kup(['maski', 'szczep', 'schrony', 'tarcza'][Math.floor(g(stan, n, 'obr' + stan.runda) * 4)]);
      // własna broń: nieliczne, bardziej wojownicze mocarstwa i tylko z umiarem
      const chce = g(stan, n, 'arsenal') < 0.15 + ag * 1.5 + (wrogowie.length ? 0.15 : 0);
      if (chce && !Z.uchwala(stan, 'bron') && stan.runda >= 8) {
        if (moje.chem + Z.wProdukcji(stan, n, 'chem') < (wrogowie.length ? 4 : 2) && g(stan, n, 'ch' + stan.runda) < 0.4) kup('chem');
        if (moje.bio + Z.wProdukcji(stan, n, 'bio') < 1 && g(stan, n, 'arsenal') < 0.08 && g(stan, n, 'bi' + stan.runda) < 0.25) kup('bio');
      }
      if ((N.glowice || 0) > 0 && moje.rak < 2 && g(stan, n, 'rak' + stan.runda) < 0.25) kup('rakiety');
      // użycie: odwet tą samą bronią zawsze, chemiczna w ciężkiej wojnie, głowica tylko w ostateczności
      const spokojny = stan.trudnosc === 'spokojny';
      for (const x of wrogowie) {
        const po = Z.postep(stan, n, x), odw = Z.maOdwet(stan, n, x);
        const wal = (co, gdzie) => { const m = gdzie === 'miasto' ? Z.miasta(stan, x).sort((a, b) => b.lud - a.lud)[0] : null; return Z.akcja(stan, n, { typ: 'uderzenie', co, cel: x, gdzie: m ? 'miasto' : 'front', miasto: m && m.id }).ok; };
        if (odw && (N.glowice || 0) > 0 && stan.narody[x].licz.atomowe) wal('atom', g(stan, n, 'cel' + stan.runda) < 0.5 ? 'miasto' : 'front');
        else if (odw && moje.bio) wal('bio', 'front');
        else if (odw && moje.chem) wal('chem', 'front');
        else if (!spokojny && moje.chem && los(stan) < (po <= -20 ? 0.35 : 0.03) + ag) wal('chem', 'front');
        else if (!spokojny && po <= -80 && (N.glowice || 0) > 0 && !(stan.narody[x].glowice > 0) && los(stan) < 0.12) wal('atom', 'front');
      }
      // groźba: rzadko, wobec słabszego przeciwnika bez własnych głowic
      if (!spokojny && (N.glowice || 0) > 0 && g(stan, n, 'gr' + stan.runda) < 0.02 + ag * 0.2) {
        const cel = mocarstwa(stan).filter(x => x !== n && Z.relacja(stan, n, x) <= -30 && !Z.wWojnie(stan, n, x) && !Z.haki.propozycja.szantaz.blad(stan, n, x, { co: 'atom', zada: 'kasa' })).sort((a, b) => Z.strach(stan, n, b, 'atom') - Z.strach(stan, n, a, 'atom'))[0];
        if (cel && Z.strach(stan, n, cel, 'atom') > 0.4) Z.akcja(stan, n, { typ: 'szantaz', cel, co: 'atom', zada: 'kasa' });
      }
      return budzet - kasa;
    };
  });
  Z.haki.uderzenie.push((stan, n, a) => { if (a.co === 'atom') { const L = stan.narody[n].licz; L.atomowe = (L.atomowe || 0) + 1; } });
})(typeof window !== 'undefined' ? window : globalThis);
