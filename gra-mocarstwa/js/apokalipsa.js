// ============================================================================
//  MOCARSTWA – apokalipsa (etap 2): droga do wygranej przez zegar zagłady
//  Mocarstwo zaczyna projekt, zegar rośnie wraz z arsenałem (js/bronie.js); przy 100 rusza odliczanie. Świat wykrywa projekt i go zwalcza.
//  Stan: N.apo = { od, z (zegar 0–100), wyk (tura wykrycia albo 0), ukr (tajne zakłady 0–3), dane (do), insp (do), sch (schron: 1 = gotowy), schZa,
//        odl (ile tur zostało albo null), naj (najwyższy zegar), ter (ile terytoriów było), zasl: { mocarstwo: punkty zasług } }
//    N.apoPo = tura, od której można zacząć nowy projekt; N.rep = tura końca reparacji; N.apoR = tura ostatniego rozbrajania / szukania
//    stan.apoAI = mocarstwo komputera, które w tej partii dąży do apokalipsy ('' = żadne)
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, B = Z.ZASADY.bronie, { zaokr, ogr, wpis, los, wybierz } = W;
  const R = Z.ZASADY.apokalipsa = {
    od: 10, koszt: 40, tempo: 6, spadek: 12,
    wagi: { atom: [8, 40], bio: [8, 22], chem: [8, 13], rakiety: [3, 12], schron: [1, 13] },   // ile sztuk i ile daje komplet; razem 100
    progi: { wykrycie: 25, sankcje: 50, koalicja: 75, koniec: 100 },
    odliczanie: { tury: 5, min: 90 },          // odliczanie trwa, dopóki zegar ma co najmniej „min”
    wykrycie: { szansa: 0.08, zaPunkt: 0.006, zaklady: 0.05, dane: 0.5, min: 0.02, przeciek: 0.04 },
    ukrycie: { zaklady: { koszt: 14, max: 3 }, dane: { koszt: 16, tury: 4 }, inspektorzy: { koszt: 20, tury: 8 } },
    schron: { koszt: 70, tury: 4 },
    swiat: { relacje: [2, 5, 9], wykrycie: 20, napiecie: 15, podatki: 0.12, kontrakty: 2, wojny: [2, 4], naraz: [5, 9], casus: 4 },
    kraj: { poparcie: [0.12, 0.25, 0.4], naukowcy: 0.1, wypadek: 0.015, zamach: 0.25 },
    rozbroj: { sabotaz: { koszt: 14, szansa: 0.4, sztuk: 1 }, nalot: { koszt: 20, szansa: 0.45, sztuk: 2 }, szukaj: { koszt: 8, szansa: 0.55 } },
    ziemia: 0.25,                              // utracone terytorium: tyle arsenału przepada
    kleska: { zegar: 30, bylo: 75, skarb: 0.4, podatki: 0.15, tury: 6, przerwa: 15 },
    zbawca: { min: 3, dochod: 2.5, kraje: 5, wplywy: 10, poparcie: 1 },
    ai: { szansa: 0.25, od: 12, skarb: 0.45 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, proc = x => Math.round(x * 100) + '%';
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * (stan.narody[n].trud || 1));
  const licznik = k => (stan, n) => (k === 'schron' ? ((stan.narody[n].apo || {}).sch ? 1 : 0) : k === 'rakiety' ? Z.arsenal(stan, n).rak : Z.ileBroni(stan, n, k));
  Z.CZESCI_ZEGARA = { atom: '☢️ Głowice', bio: '🦠 Broń biologiczna', chem: '🧪 Broń chemiczna', rakiety: '🚀 Rakiety', schron: '🏰 Schron rządu' };
  Z.czesciZegara = (stan, n) => Object.entries(R.wagi).map(([k, [ile, waga]]) => { const jest = licznik(k)(stan, n); return { k, nazwa: Z.CZESCI_ZEGARA[k], jest, ile, waga, daje: waga * Math.min(1, jest / ile) }; });
  Z.celZegara = (stan, n) => Math.round(Z.czesciZegara(stan, n).reduce((a, x) => a + x.daje, 0) * 10) / 10;
  Z.apokalipsa = (stan, n) => stan.narody[n].apo || null;
  Z.zegar = (stan, n) => (stan.narody[n].apo || {}).z || 0;
  Z.apoWykryta = (stan, n) => { const a = stan.narody[n].apo; return !!a && a.wyk > 0; };
  // czy państwo zna projekt (swój albo wykryty)
  Z.znaneApokalipsy = (stan, ja) => mocarstwa(stan).filter(n => n !== ja && Z.apoWykryta(stan, n));
  // stopień reakcji świata: 0 – nic, 1 – od wykrycia, 2 – sankcje, 3 – koalicja, 4 – odliczanie
  Z.stopienApokalipsy = (stan, n) => (!Z.apoWykryta(stan, n) ? 0 : stan.narody[n].apo.odl != null ? 4 : [R.progi.sankcje, R.progi.koalicja].filter(p => Z.zegar(stan, n) >= p).length + 1);
  Z.wyrzutek = (stan, n) => Z.stopienApokalipsy(stan, n) >= 2;
  Z.drogaWlaczona = Z.drogaWlaczona || (() => true);   // etap 3: wybór dróg przed grą

  // ---- Projekt i ukrywanie ---------------------------------------------------------------
  Z.cenaApokalipsy = (stan, n, co) => cena(stan, n, { start: R.koszt, schron: R.schron.koszt, zaklady: R.ukrycie.zaklady.koszt * (((stan.narody[n].apo || {}).ukr || 0) + 1), dane: R.ukrycie.dane.koszt, inspektorzy: R.ukrycie.inspektorzy.koszt }[co] || 0);
  Z.bladApokalipsy = function (stan, n, co) {
    const N = stan.narody[n], a = N.apo;
    if (!Z.drogaWlaczona(stan, 'apokalipsa')) return 'Ta droga jest wyłączona w tej partii.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (co === 'start') {
      if (a) return 'Projekt już trwa.';
      if (stan.runda < R.od) return `Od tury ${R.od}.`;
      if (N.apoPo > stan.runda) return `Po klęsce projektu odczekaj jeszcze ${N.apoPo - stan.runda} ${W.tur(N.apoPo - stan.runda)}.`;
      if (Z.patroni(stan, n).length) return 'Państwo satelickie nie zacznie projektu.';
    } else {
      if (!a) return 'Najpierw zacznij projekt.';
      if (co === 'schron' && (a.sch || a.schZa)) return a.sch ? 'Schron jest gotowy.' : `W budowie, jeszcze ${a.schZa} ${W.tur(a.schZa)}.`;
      if (co === 'zaklady' && (a.ukr || 0) >= R.ukrycie.zaklady.max) return 'Najwyższy poziom.';
      if (co === 'zaklady' && a.wyk) return 'Projekt jest już wykryty.';
      if ((co === 'dane' && a.dane > stan.runda) || (co === 'inspektorzy' && a.insp > stan.runda)) return `Działa jeszcze ${a[co === 'dane' ? 'dane' : 'insp'] - stan.runda} ${W.tur(a[co === 'dane' ? 'dane' : 'insp'] - stan.runda)}.`;
      if (co === 'dane' && a.wyk) return 'Projekt jest już wykryty.';
      if (!['schron', 'zaklady', 'dane', 'inspektorzy', 'porzuc'].includes(co)) return 'Nieznane działanie.';
    }
    const c = Z.cenaApokalipsy(stan, n, co);
    return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  W.AKCJE.apokalipsa = function (stan, n, a, N) {
    const bl = Z.bladApokalipsy(stan, n, a.co);
    if (bl) return { ok: false, blad: bl };
    N.skarb = zaokr(N.skarb - Z.cenaApokalipsy(stan, n, a.co));
    if (a.co === 'start') { N.apo = { od: stan.runda, z: 0, wyk: 0, ukr: 0, dane: 0, insp: 0, sch: 0, schZa: 0, odl: null, naj: 0, ter: Z.terytoriaNarodu(stan, n).length, zasl: {} }; return { ok: true, tekst: 'Projekt zagłady rozpoczęty. Świat jeszcze nic nie wie.' }; }
    const P = N.apo;
    if (a.co === 'porzuc') {
      if (P.wyk && P.naj >= R.progi.sankcje) { kleska(stan, n, 'rezygnacja'); return { ok: true, tekst: 'Projekt porzucony. Arsenał zniszczony, świat żąda odszkodowań.' }; }
      delete N.apo; N.apoPo = stan.runda + R.kleska.przerwa; return { ok: true, tekst: 'Projekt porzucony.' };
    }
    if (a.co === 'schron') { P.schZa = R.schron.tury; return { ok: true, tekst: `Schron rządu gotowy za ${R.schron.tury} tury.` }; }
    if (a.co === 'zaklady') { P.ukr++; return { ok: true, tekst: `Tajne zakłady: poziom ${P.ukr}.` }; }
    if (a.co === 'dane') { P.dane = stan.runda + R.ukrycie.dane.tury; return { ok: true, tekst: 'Obce wywiady dostają fałszywe dane.' }; }
    P.insp = stan.runda + R.ukrycie.inspektorzy.tury; return { ok: true, tekst: 'Inspektorzy niczego nie znajdą.' };
  };
  Z.ukrytePrzedInspekcja = (stan, n) => ((stan.narody[n].apo || {}).insp || 0) > stan.runda;
  Z.szansaWykrycia = function (stan, n) {
    const a = stan.narody[n].apo, V = R.wykrycie;
    if (!a || a.wyk || a.z < R.progi.wykrycie) return 0;
    if (a.z >= R.progi.sankcje || (Z.uchwala(stan, 'inspekcje') && !Z.ukrytePrzedInspekcja(stan, n))) return 1;
    const x = V.szansa + V.zaPunkt * (a.z - R.progi.wykrycie) - V.zaklady * (a.ukr || 0) - 0.01 * Math.max(0, stan.narody[n].d.wywiadW);
    return Math.max(V.min, x * (a.dane > stan.runda ? V.dane : 1));
  };
  function wykryj(stan, n, kto, jak) {
    const a = stan.narody[n].apo, moc = mocarstwa(stan);
    if (!a || a.wyk) return;
    a.wyk = stan.runda;
    for (const x of moc) if (x !== n) { Z.zmienRelacje(stan, n, x, -R.swiat.wykrycie); stan.narody[x].casus[n] = Math.max(stan.narody[x].casus[n] || 0, stan.runda + R.swiat.casus); }
    if (kto) zasluga(stan, n, kto, 2);
    WP.napnij(stan, R.swiat.napiecie);
    wpis(stan, `☢️ ⚠ ${naz(stan, n)} dąży do apokalipsy! Zegar zagłady: ${Math.round(a.z)} / 100${kto ? `. Odkrywa to: ${naz(stan, kto)}` : jak ? ` (${jak})` : ''}.`, 'wazne', moc);
  }
  Z.wykryjApokalipse = wykryj;
  const zasluga = (stan, n, kto, ile) => { const a = stan.narody[n].apo; if (a && kto !== n && stan.narody[kto] && Z.mocarstwo(stan, kto)) a.zasl[kto] = zaokr((a.zasl[kto] || 0) + ile, 100); };

  // ---- Reakcja świata ------------------------------------------------------------------------------
  Z.haki.mnoznikPodatkow.push((stan, n) => (stan.narody[n].apo && Z.wyrzutek(stan, n) ? -R.swiat.podatki : 0) - (stan.narody[n].rep > stan.runda ? R.kleska.podatki : 0));
  Z.haki.cenaKontraktu.push((stan, n, od, s, czarny) => (!czarny && stan.narody[n].apo && Z.wyrzutek(stan, n) ? { m: 1, odmowa: 'świat zerwał z tobą handel' } : null));
  // na drodze do apokalipsy głowice nie chronią już przed zajęciem ziemi
  const nietykalny = Z.nietykalny;
  Z.nietykalny = (stan, n) => nietykalny(stan, n) && !Z.wyrzutek(stan, n);
  // mocarstwo może dołączyć do koalicji: nie jest satelitą sprawcy i dosięgnie go wojskiem albo jest wśród najsilniejszych
  function kandydaci(stan, n) {
    return mocarstwa(stan).filter(x => x !== n && stan.narody[x].gracz === 'ai' && !Z.wWojnie(stan, x, n) && !Z.jestPatronem(stan, n, x) && Z.wrogowie(stan, x).length < 3)
      .map(x => ({ x, w: Z.silaWojska(stan, x) * ({ lad: 3, morze: 1.6, daleko: 0.7 })[Z.zasieg(stan, x, n)] })).sort((a, b) => b.w - a.w || (a.x < b.x ? -1 : 1)).map(q => q.x);
  }
  Z.koalicja = (stan, n) => mocarstwa(stan).filter(x => x !== n && Z.wWojnie(stan, x, n));
  function koalicja(stan, n, st) {
    const S = R.swiat, i = st >= 4 ? 1 : 0; let wolne = Math.min(S.wojny[i], S.naraz[i] - Z.koalicja(stan, n).length);
    if (wolne <= 0 || !Z.wojnaDozwolona(stan)) return;
    const l = [];
    for (const x of kandydaci(stan, n)) { if (wolne <= 0) break; if (Z.wSojuszu(stan, x, n)) W.opuscSojusze(stan, x, n); if (Z.zalezne(stan, x, n)) continue; stan.narody[x].casus[n] = stan.runda + 1; W.wypowiedzWojne(stan, x, n); const w = Z.wojna(stan, x, n); if (w) w.apo = 1; l.push(naz(stan, x)); wolne--; }
    if (l.length) wpis(stan, `☢️ Koalicja przeciw apokalipsie: ${l.join(', ')} – wojna z państwem ${naz(stan, n)}.`, 'wazne', mocarstwa(stan));
  }

  // ---- Rozbrajanie: sabotaż, nalot, szukanie ----------------------------------------------------------
  // zabiera sprawcy sztuki broni (najpierw to, co najbardziej podnosi zegar)
  function zniszcz(stan, n, ile) {
    const N = stan.narody[n], A = Z.wezArsenal(stan, n), l = [];
    for (let i = 0; i < ile; i++) {
      const k = [['atom', N.glowice || 0, 5], ['bio', A.bio, 2.7], ['chem', A.chem, 1.6]].filter(x => x[1] > 0);
      if (!k.length) break;
      let r = los(stan) * k.reduce((a, x) => a + x[2], 0), c = k[k.length - 1][0]; for (const x of k) { if (r < x[2]) { c = x[0]; break; } r -= x[2]; }
      if (c === 'atom') N.glowice--; else A[c]--;
      l.push(Z.BRONIE[c].ladunek);
    }
    return l;
  }
  const sztuk = (stan, n) => (stan.narody[n].glowice || 0) + Z.arsenal(stan, n).bio + Z.arsenal(stan, n).chem;
  const poz = (N, k) => N.d[k] + ((N.ul || {})[k] || 0);
  Z.cenaRozbrojenia = (stan, n, jak) => cena(stan, n, R.rozbroj[jak].koszt);
  Z.szansaRozbrojenia = function (stan, n, cel, jak) {
    const N = stan.narody[n], C = stan.narody[cel], X = R.rozbroj[jak];
    if (jak === 'nalot') { const q = Z.mocRodzaju(stan, n, 'lotnictwo') / Math.max(1, Z.mocRodzaju(stan, cel, 'lotnictwo')); return ogr(X.szansa + 0.12 * Math.log2(ogr(q, 0.25, 4)) - 0.08 * Z.obrona(stan, cel, 'tarcza'), 0.1, 0.8); }
    return ogr(X.szansa + 0.05 * (poz(N, 'wywiadZ') - poz(C, 'wywiadW')) - (jak === 'szukaj' ? 0.05 * ((C.apo || {}).ukr || 0) : 0.04 * ((C.apo || {}).ukr || 0)), 0.1, 0.85);
  };
  Z.bladRozbrojenia = function (stan, n, cel, jak) {
    const N = stan.narody[n], C = stan.narody[cel];
    if (!R.rozbroj[jak]) return 'Nieznane działanie.';
    if (!C || !C.zyje || cel === n) return 'Nieprawidłowy cel.';
    if (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel)) return 'Tylko między mocarstwami.';
    if (jak !== 'szukaj' && !Z.apoWykryta(stan, cel)) return 'Nic nie wiadomo o takim projekcie.';
    if (jak === 'szukaj' && Z.apoWykryta(stan, cel)) return 'Projekt jest już wykryty.';
    if (jak === 'nalot' && !Z.wWojnie(stan, n, cel)) return 'Nalot tylko w czasie wojny.';
    if (jak === 'nalot' && !(Z.mocRodzaju(stan, n, 'lotnictwo') > 0)) return 'Nie masz lotnictwa.';
    if (N.apoR === stan.runda) return 'Jedno takie działanie na turę.';
    return N.skarb < Z.cenaRozbrojenia(stan, n, jak) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaRozbrojenia(stan, n, jak))}).` : null;
  };
  W.AKCJE.rozbroj = function (stan, n, a, N) {
    const bl = Z.bladRozbrojenia(stan, n, a.cel, a.jak);
    if (bl) return { ok: false, blad: bl };
    const C = stan.narody[a.cel], udane = los(stan) < Z.szansaRozbrojenia(stan, n, a.cel, a.jak);
    N.skarb = zaokr(N.skarb - Z.cenaRozbrojenia(stan, n, a.jak)); N.apoR = stan.runda;
    if (a.jak === 'szukaj') {
      if (!udane) return { ok: true, udana: false, tekst: `${C.nazwa}: wywiad niczego nie ustalił.` };
      if (C.apo && C.apo.z >= 5) { wykryj(stan, a.cel, n); return { ok: true, udana: true, tekst: `${C.nazwa} dąży do apokalipsy!` }; }
      return { ok: true, udana: true, tekst: `${C.nazwa} nie prowadzi takiego projektu.` };
    }
    if (!udane) { wpis(stan, `☢️ ${C.nazwa} odpiera ${a.jak === 'nalot' ? 'nalot na zakłady' : 'sabotaż zakładów'} (${N.nazwa}).`, 'wojna', [n, a.cel]); return { ok: true, udana: false, tekst: 'Nie udało się.' }; }
    const l = zniszcz(stan, a.cel, R.rozbroj[a.jak].sztuk);
    zasluga(stan, a.cel, n, Math.max(0.5, l.length));
    wpis(stan, `☢️ ${N.nazwa}: ${a.jak === 'nalot' ? 'nalot' : 'sabotaż'} zakładów w państwie ${C.nazwa}. Zniszczono: ${l.join(', ') || 'nic'}.`, 'wazne', [n, a.cel]);
    return { ok: true, udana: true, tekst: `Zniszczono: ${l.join(', ') || 'nic'}.` };
  };

  // ---- Klęska i zbawca świata ------------------------------------------------------------------------------
  function kleska(stan, n, powod) {
    const N = stan.narody[n], a = N.apo, moc = mocarstwa(stan);
    if (!a) return;
    delete N.apo; N.apoPo = stan.runda + R.kleska.przerwa;
    N.glowice = 0; N.glowiceW = [];
    if (N.ars) { N.ars.chem = N.ars.bio = 0; N.ars.rak = Math.max(0, N.ars.rak - 1); N.ars.prod = N.ars.prod.filter(x => !Z.BRONIE[x.co]); }
    const zb = Object.entries(a.zasl).filter(x => stan.narody[x[0]].zyje && Z.mocarstwo(stan, x[0]) && x[1] >= R.zbawca.min).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0];
    if (N.zyje) {
      const kw = zaokr(Math.max(0, N.skarb) * R.kleska.skarb), wierz = moc.filter(x => x !== n);
      N.skarb = zaokr(N.skarb - kw); for (const x of wierz) stan.narody[x].skarb = zaokr(stan.narody[x].skarb + kw / wierz.length);
      N.rep = stan.runda + R.kleska.tury;
      for (const x of Z.koalicja(stan, n)) { stan.wojny = stan.wojny.filter(w => !((w.a === n && w.b === x) || (w.a === x && w.b === n))); stan.relacje[W.klucz(n, x)] = -40; }
      W.przeliczFronty(stan);
    }
    wpis(stan, `🕊 Apokalipsa zatrzymana! ${N.nazwa} traci arsenał${N.zyje ? ` i część skarbca (${powod})` : ''}.`, 'wazne', moc);
    for (const f of Z.haki.apokalipsa) f(stan, n, 'kleska', zb ? zb[0] : null);
    if (zb) zbawca(stan, zb[0]);
  }
  Z.kleskaApokalipsy = kleska;
  function zbawca(stan, x) {
    const X = stan.narody[x], S = R.zbawca, kw = zaokr(Z.podatki(stan, x).netto * S.dochod), l = Z.maleKraje(stan).filter(k => !Z.wWojnie(stan, x, k)).sort((a, b) => Z.wplyw(stan, b, x) - Z.wplyw(stan, a, x) || Z.relacja(stan, x, b) - Z.relacja(stan, x, a) || (a < b ? -1 : 1)).slice(0, S.kraje);
    X.skarb = zaokr(X.skarb + kw); for (const k of l) WP.zmien(stan, k, x, S.wplywy);
    W.dodajUlamek(X, 'stabilnosc', S.poparcie); X.licz.zbawca = (X.licz.zbawca || 0) + 1;
    for (const y of mocarstwa(stan)) if (y !== x) Z.zmienRelacje(stan, x, y, 10);
    wpis(stan, `🌟 Zbawca świata: ${X.nazwa}. Nagroda: ${Z.kasa(kw)} i +${S.wplywy}% wpływów w ${l.length} krajach.`, 'wazne', mocarstwa(stan));
  }
  Z.haki.przewrot.push((stan, k) => { if (stan.narody[k].apo) kleska(stan, k, 'przewrót'); });
  Z.haki.upadek.push((stan, n, zw) => { const N = stan.narody[n]; if (N.apo) { if (zw) zasluga(stan, n, zw, 5); kleska(stan, n, 'upadek'); } delete N.rep; });
  Z.haki.satelita.push((stan, s) => { if (stan.narody[s].apo) kleska(stan, s, 'utrata niezależności'); });

  // ---- Co turę -----------------------------------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => { const a = N.apo; if (a && a.schZa > 0 && --a.schZa === 0) { a.sch = 1; N.raport.push('🏰 Gotowe: schron rządu.'); } });
  Z.haki.runda.push(stan => {
    const moc = mocarstwa(stan);
    for (const n of moc) {
      const N = stan.narody[n], a = N.apo;
      if (!a) continue;
      // utracona ziemia: część arsenału wpada w ręce wroga
      const ter = Z.terytoriaNarodu(stan, n).length;
      if (ter < a.ter) { const l = zniszcz(stan, n, Math.ceil(sztuk(stan, n) * R.ziemia * (a.ter - ter))); if (l.length) wpis(stan, `☢️ ${N.nazwa} traci z ziemią część arsenału: ${l.length} szt.`, 'wazne', [n, ...Z.wrogowie(stan, n)]); for (const x of Z.koalicja(stan, n)) if (Z.postep(stan, x, n) >= 0) zasluga(stan, n, x, 2); }
      a.ter = ter;
      for (const x of Z.koalicja(stan, n)) if (Z.postep(stan, x, n) >= 20) zasluga(stan, n, x, 0.4);
      // zegar dąży do tego, co daje arsenał
      const cel = Z.celZegara(stan, n), byl = a.z; a.z = zaokr(cel > a.z ? Math.min(cel, a.z + R.tempo) : Math.max(cel, a.z - R.spadek)); a.naj = Math.max(a.naj, a.z);
      // kłopoty w kraju
      const st = [R.progi.sankcje, R.progi.koalicja].filter(p => a.z >= p).length;
      if (a.z >= 10) W.dodajUlamek(N, 'stabilnosc', -R.kraj.poparcie[st]);
      if (st) W.dodajUlamek(N, 'technologia', -R.kraj.naukowcy);
      if (!a.wyk && a.z >= 10 && los(stan) < R.wykrycie.przeciek * (a.dane > stan.runda ? R.wykrycie.dane : 1)) wykryj(stan, n, null, 'przeciek');
      if (!a.wyk && los(stan) < Z.szansaWykrycia(stan, n)) wykryj(stan, n, null, a.z >= R.progi.sankcje ? 'takiego arsenału nie da się ukryć' : 'praca wywiadów');
      if (Z.arsenal(stan, n).bio > 0 && !Z.maEpidemie(stan, n) && los(stan) < R.kraj.wypadek) { Z.wezArsenal(stan, n).bio--; wpis(stan, `🦠 Wypadek w laboratorium: ${N.nazwa}.`, 'wazne', [n]); Z.nowaEpidemia(stan, n, null); }
      if (N.d.stabilnosc <= Z.ZASADY.minStabilnosc && los(stan) < R.kraj.zamach) { wpis(stan, `🔥 ${N.nazwa}: wojsko odsuwa rząd, który chciał apokalipsy.`, 'wazne', moc); kleska(stan, n, 'zamach stanu'); continue; }
      if (a.naj >= R.kleska.bylo && a.z < R.kleska.zegar) { kleska(stan, n, 'rozbrojenie'); continue; }
      // świat
      const S = Z.stopienApokalipsy(stan, n);
      if (S) {
        for (const x of moc) if (x !== n) Z.zmienRelacje(stan, n, x, -R.swiat.relacje[Math.min(2, S - 1)] - (Z.relacja(stan, n, x) < 0 ? 1 : 0));
        for (const [i, p] of [R.progi.sankcje, R.progi.koalicja].entries()) if (byl < p && a.z >= p) wpis(stan, `☢️ ⚠ Zegar zagłady: ${Math.round(a.z)} / 100 (${N.nazwa}). ${i ? 'Powstaje koalicja.' : 'Świat zrywa handel i nakłada sankcje.'}`, 'wazne', moc);
      }
      if (S >= 2) {
        let ile = R.swiat.kontrakty; stan.kontrakty = stan.kontrakty.filter(k => k.dla !== n || k.czarny || ile-- <= 0);
        for (const g of stan.sojusze) if (g.czlonkowie.includes(n)) g.czlonkowie = g.czlonkowie.filter(c => c !== n); stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
      }
      if (S >= 3) koalicja(stan, n, S);
      // odliczanie
      if (a.z >= R.progi.koniec && a.odl == null) { a.odl = R.odliczanie.tury; if (!a.wyk) wykryj(stan, n, null, 'zegar wybił'); wpis(stan, `☢️ ⚠ Odliczanie: ${N.nazwa} za ${a.odl} tur sprowadzi apokalipsę.`, 'wazne', moc); }
      else if (a.odl != null) {
        if (a.z < R.odliczanie.min) { a.odl = null; wpis(stan, `☢️ Odliczanie zatrzymane (${N.nazwa}). Zegar: ${Math.round(a.z)} / 100.`, 'wazne', moc); }
        else if (--a.odl <= 0) { stan.koniec = { zwyciezca: n, powod: 'apokalipsa', zamknieta: true }; wpis(stan, `☢️ Apokalipsa. Świat ginie, a ${N.nazwa} zostaje w schronach.`, 'wazne', moc); return; }
        else wpis(stan, `☢️ ⚠ Do apokalipsy: ${a.odl} ${W.tur(a.odl).replace('turę', 'tura')} (${N.nazwa}).`, 'wazne', moc);
      }
    }
    for (const n of Object.keys(stan.narody)) if (stan.narody[n].rep <= stan.runda) delete stan.narody[n].rep;
  });

  // ---- Komputer -----------------------------------------------------------------------------------------------------------
  // najwyżej jedno mocarstwo komputera w partii; wybór zapada raz, w turze „od”
  Z.apoKomputera = function (stan) {
    if (stan.apoAI === undefined && stan.runda >= R.ai.od) {
      stan.apoAI = '';
      if (Z.drogaWlaczona(stan, 'apokalipsa') && WP.skrot(stan, 'apokalipsa', 'partia') / 4294967296 < R.ai.szansa) {
        const l = mocarstwa(stan).filter(n => stan.narody[n].gracz === 'ai' && !Z.patroni(stan, n).length).map(n => ({ n, w: (stan.narody[n].agresja || 0.03) * 4 + WP.skrot(stan, n, 'apo') / 4294967296 + Math.min(1, Z.podatki(stan, n).netto / 300) })).sort((a, b) => b.w - a.w);
        if (l.length) stan.apoAI = l[0].n;
      }
    }
    return stan.apoAI || null;
  };
  // jego potrzeby (elektrownia atomowa, laboratoria, uran) załatwia zwykła gospodarka komputera – jak zadania
  const potrzeby = Z.potrzebyZadan;
  Z.potrzebyZadan = function (stan, n) {
    const w = potrzeby(stan, n);
    if (stan.apoAI !== n || stan.narody[n].gracz !== 'ai') return w;
    w.bud.atomowa = Math.max(w.bud.atomowa || 0, stan.narody[n].bud.atomowa ? 0 : 1); w.bud.laboratorium = Math.max(w.bud.laboratorium || 0, Math.max(0, 2 - (stan.narody[n].bud.laboratorium || 0)));
    w.atom = Math.max(w.atom || 0, 3); w.glowice = Math.max(w.glowice || 0, R.wagi.atom[0] + 1); w.sur.uran = Math.max(w.sur.uran || 0, 24);
    return w;
  };
  WP.gdyAI.push((AI, A) => {
    const bronie = AI.bronie;
    AI.bronie = function (stan, n, N, budzet) {
      const wrog = Z.znaneApokalipsy(stan, n).filter(x => !Z.zalezne(stan, n, x)).sort((a, b) => Z.zegar(stan, b) - Z.zegar(stan, a))[0], g = x => A.gust(stan, n, x + stan.runda);
      // powstrzymuje cudzą apokalipsę – tym chętniej, im bliżej końca
      if (Z.mocarstwo(stan, n) && wrog && g('rozb') < [0, 0.06, 0.12, 0.2, 0.35][Z.stopienApokalipsy(stan, wrog)]) for (const jak of ['nalot', 'sabotaz']) if (!Z.bladRozbrojenia(stan, n, wrog, jak) && Z.cenaRozbrojenia(stan, n, jak) <= N.skarb * 0.5) { Z.akcja(stan, n, { typ: 'rozbroj', cel: wrog, jak }); break; }
      if (Z.apoKomputera(stan) !== n || !N.zyje || N.gracz !== 'ai') return bronie(stan, n, N, budzet);
      let kasa = Math.min(N.skarb, Math.max(budzet, N.skarb * R.ai.skarb));
      const start = kasa, kup = (a, c) => { if (c > kasa) return false; const w = Z.akcja(stan, n, a); if (w.ok) kasa -= c; return w.ok; };
      const bron = co => { if (Z.bladBroni(stan, n, co)) return false; const k = Z.kosztBroni(stan, n, co); return !W.niestac(N, k) && kup({ typ: 'bron', co }, k.pieniadze); }, apo = co => !Z.bladApokalipsy(stan, n, co) && kup({ typ: 'apokalipsa', co }, Z.cenaApokalipsy(stan, n, co));
      if (!N.apo) { if (Z.arsenal(stan, n).chem + Z.arsenal(stan, n).bio >= 2 || (N.glowice || 0) >= 1) apo('start'); }
      else { if (!N.apo.wyk) { if (N.apo.z >= 12) apo('zaklady'); if (N.apo.z >= 24) apo('dane'); if (Z.uchwala(stan, 'inspekcje')) apo('inspektorzy'); } if (N.apo.z >= 25) apo('schron'); }
      if (!Z.bladGlowicy(stan, n) && (N.glowice || 0) + (N.glowiceW || []).length < R.wagi.atom[0] + 2) { const k = Z.kosztGlowicy(stan, n); if (!W.niestac(N, k)) kup({ typ: 'glowica' }, k.pieniadze); }
      for (const co of ['bio', 'chem']) for (let i = 0; i < 2 && Z.ileBroni(stan, n, co) + Z.wProdukcji(stan, n, co) < R.wagi[co][0] + 1; i++) if (!bron(co)) break;
      bron('rakiety'); if (N.apo && N.apo.z >= 40) { bron('tarcza'); bron('schrony'); }
      return start - kasa;
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
