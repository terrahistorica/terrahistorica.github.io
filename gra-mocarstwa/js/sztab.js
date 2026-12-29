// ============================================================================
//  MOCARSTWA – sztab wojenny: przygotowanie ataku, wspólny atak w umówionej turze, plany operacji, cele wojny, odwody, okrążenia i jeńcy,
//  panowanie w powietrzu i na morzu, bombardowanie gospodarki, zmęczenie wojną, pomoc z zewnątrz, rozejm i ziemia za pokój
//  Okno: js/okno-sztabu.js. Równowaga świata, załogi i traktaty: js/rownowaga.js. Objaśnienia: js/opisy.js.
//  Stan państwa: N.fr = { wróg: { plan, planR, cel, odw: odwody w %, sw: świeżość 0–100, rz: { v, do }, rzR, bon: [{ v, do, co }], wie: tura planu wroga, który znamy, koc: tura kotła, bomR, pomR } }
//    N.przyg = { cel, t: tury przygotowań, od, wie }, N.zm = zmęczenie wojną 0–100, N.jen = { państwo: tys. jeńców }, N.jenP = { państwo: 1 = jeńcy pracują }, N.bomb = { cel nalotów: { st, do } }
//  Wojna w: pnN / pnM = 'a' | 'b' – kto panuje w powietrzu / na morzu, roz = rozejm do tury, rozR = kiedy był
//  stan.term = [{ id, a: organizator, cel, r: tura ataku, cz: [uczestnicy], wie }], stan.zlP = [{ od, dla, do }] = złoża oddane w pokoju
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, doplata, polegli } = W;
  const F = Z.ZASADY.sztab = {
    // przygotowanie: premia do siły po tylu turach, przez ile tur wojny działa, koszt na turę (gotowość = utrzymanie po skończeniu), szansa wykrycia na turę, premia ostrzeżonego obrońcy
    przygotowanie: { premia: [0, 0, 0.15, 0.25], trwa: 3, koszt: 12, gotowosc: 5, paliwo: 1, wykrycie: 0.15, obrona: 0.08, relacje: 12 },
    // wspólny atak: za ile tur najpóźniej, premia za wspólne uderzenie, siła sojusznika na froncie (zwykły sojusznik: ZASADY.wojna.sojusznik), szansa przecieku na turę
    termin: { max: 3, ilu: 4, premia: 0.1, trwa: 3, sila: 0.8, przeciek: 0.12, relacje: 20, wycofanie: 15 },
    plany: { zmiana: 4, koszt: 10, kradziez: { koszt: 12, szansa: 0.4 } },
    // odwody: część wojska poza frontem; świeżość spada o „ubytek”, wraca o „powrot” za każdy 1% odwodów; pełne zmęczenie oddziałów = −kara siły; rzucone odwody: premia = odwody × rzut
    odwody: { max: 40, krok: 10, ubytek: 6, powrot: 0.45, obrona: 2, kara: 0.25, rzut: 1.2, trwa: 2, co: 4 },
    kociol: { zolnierze: 0.12, sprzet: 0.12, jency: 0.6, zmeczenie: 10, co: 4 },
    jency: { okup: 0.35, praca: 0.05, relacje: 1.5, ucieczki: 0.05, ziemia: 0.03, powrot: 3 },
    niebo: { przewaga: 0.64, rok: 1930, sila: 0.06, zaopatrzenie: -12 }, morze: { przewaga: 0.64, zaopatrzenie: -8, podatki: 0.04, przerzut: 0.3 },
    bomby: { koszt: 14, paliwo: 2, szansa: 0.4, max: 3, trwa: 4, cywile: 0.35, relacje: 3, straty: 0.04, drony: 0.1 },
    zmeczenie: { wojna: 1.6, max: 3, daleko: 1, straty: 0.6, ojczyzna: 0.5, pokoj: 8, poparcie: 0.5, sila: 0.18, protesty: 50, podatki: 0.04, dezercje: 70, ucieka: 0.01, ustroj: { demokracja: 1.2, dyktatura: 0.7 }, oredzie: { koszt: 14, ile: 16, co: 3 } },
    pomoc: { kasa: 30, bron: 22, premia: 0.08, trwa: 4, ochotnicy: 4, premiaO: 0.04, relacje: 8, wrog: 7, co: 2 },
    rozejm: { tury: 4, co: 6 }, pokoj: { relacje: -45, zloza: 10, zlozaCzesc: 0.5, kasa: 0.35, wplywy: 45, pakt: 10 }
  };
  // plany operacji: opis = plakietki [tekst, czy dobra]
  Z.PLANY = {
    blysk: { nazwa: 'Wojna błyskawiczna', ikona: '⚡', opis: [['przez 2 tury siła +30%', 1], ['potem przez 3 tury −15%', 0]] },
    wyniszczenie: { nazwa: 'Wyniszczenie', ikona: '🪓', opis: [['wróg traci co turę 3% żołnierzy', 1], ['zmęczenie wroga rośnie szybciej', 1], ['siła −8%', 0]] },
    okrazenie: { nazwa: 'Okrążenie', ikona: '⭕', opis: [['kocioł już od +80 na dwóch kierunkach', 1], ['w kotle straty wroga ×1,6', 1], ['siła −5%', 0]] },
    stolica: { nazwa: 'Uderzenie na stolicę', ikona: '🏛️', opis: [['od frontu +50 wróg traci poparcie i ochotę do walki', 1], ['siła −15%, gdy front się cofa', 0]] },
    obrona: { nazwa: 'Obrona w głębi', ikona: '🧱', opis: [['siła +18% na własnej ziemi', 1], ['siła −15%, gdy front jest po stronie wroga', 0]] }
  };
  // cele wojny: front = potrzebny postęp, gniew = mnożnik gniewu świata (js/rownowaga.js)
  Z.CELE_WOJNY = {
    kasa: { nazwa: 'Odszkodowanie', ikona: '💰', front: 25, gniew: 0.4, opis: '35% skarbca i reparacje' },
    zloza: { nazwa: 'Złoża', ikona: '⛏️', front: 30, gniew: 0.5, opis: 'połowa jego wydobycia przez 10 tur' },
    prowincja: { nazwa: 'Jedna prowincja', ikona: '🗺️', front: 35, gniew: 0.5, opis: 'terytorium przy granicy' },
    rzad: { nazwa: 'Zmiana rządu', ikona: '🏛️', front: 55, gniew: 0.7, opis: 'przyjazny rząd i pakt o nieagresji' },
    kraj: { nazwa: 'Cały kraj', ikona: '🏴', front: 100, gniew: 1, opis: 'kapitulacja: satelita albo wcielenie' }
  };
  Z.CELE_BOMB = {
    elektrownie: { nazwa: 'Elektrownie', ikona: '⚡', mod: { prad: -0.08, podatki: -0.02 }, opis: 'mniej prądu i podatków' },
    fabryki: { nazwa: 'Fabryki broni', ikona: '🏭', mod: { fabryki: -0.2 }, opis: 'wolniejsza produkcja sprzętu' },
    rafinerie: { nazwa: 'Rafinerie', ikona: '🛢️', mod: { zuzycie: 0.06, podatki: -0.02 }, paliwo: 0.2, opis: 'mniej paliwa' },
    kolej: { nazwa: 'Kolej', ikona: '🚂', mod: { podatki: -0.01 }, zaop: -7, opis: 'gorsze zaopatrzenie frontu' }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`, rok = stan => Z.scen(stan).rok, moce = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const cena = Z.cenaSztabu = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * doplata(stan.narody[n]));
  const plac = (stan, n, k) => { const N = stan.narody[n], c = cena(stan, n, k); if (N.skarb < c) return `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`; N.skarb = zaokr(N.skarb - c); return null; };
  // własny ciąg losowań – nie zmienia reszty gry
  const los = Z.losSztabu = function (stan) {
    let t = (stan.losSz = ((stan.losSz === undefined ? (stan.ziarno || 1) ^ 0x3C6EF35F : stan.losSz) + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const PUSTY = { sw: 100 };
  const fr = (stan, n, x) => { const N = stan.narody[n]; N.fr = N.fr || {}; return N.fr[x] || (N.fr[x] = { sw: 100 }); };
  Z.frontSztabu = (stan, n, x) => (stan.narody[n].fr || {})[x] || PUSTY;
  const bok = (w, n) => (w.a === n ? 'a' : 'b'), zolnierze = (stan, n, tys) => W.dodajUlamek(stan.narody[n], 'wojsko', tys / Z.DZIALY.wojsko.jedn.krok);
  const premia = Z.premiaFrontu = (stan, n, x, v, tury, co) => { const f = fr(stan, n, x); f.bon = (f.bon || []).filter(b => b.co !== co && b.do >= stan.runda).concat({ v, do: stan.runda + tury - 1, co }); };

  // ---- Siła na froncie: wszystkie składniki sztabu ------------------------------------------------------------------------------
  Z.efektPlanu = function (stan, n, x) {
    const f = Z.frontSztabu(stan, n, x), w = Z.wojna(stan, n, x); if (!f.plan || !w) return 0;
    const t = stan.runda - Math.max(f.planR || 0, w.od), po = w.a === n ? w.postep : -w.postep;
    let v = f.plan === 'blysk' ? (t < 2 ? 0.3 : t < 5 ? -0.15 : 0) : f.plan === 'wyniszczenie' ? -0.08 : f.plan === 'okrazenie' ? -0.05 : f.plan === 'stolica' ? (po < 0 ? -0.15 : 0) : po <= 10 ? 0.18 : -0.15;
    if (v > 0 && Z.znaPlan(stan, x, n)) v /= 2;   // wróg wykradł plan
    return v;
  };
  Z.znaPlan = (stan, n, x) => { const f = Z.frontSztabu(stan, x, n); return !!f.plan && Z.frontSztabu(stan, n, x).wie === f.planR; };
  Z.skladnikiSztabu = function (stan, n, x) {
    const w = Z.wojna(stan, n, x), f = Z.frontSztabu(stan, n, x), l = [], d = (opis, v) => { if (Math.abs(v) >= 0.005) l.push({ opis, v }); }; if (!w) return l;
    if (f.plan) d(`plan: ${Z.PLANY[f.plan].nazwa.toLowerCase()}`, Z.efektPlanu(stan, n, x));
    for (const b of f.bon || []) if (b.do >= stan.runda) d(b.co, b.v);
    if (f.rz && f.rz.do >= stan.runda) d('rzucone odwody', f.rz.v);
    if (f.odw) d('odwody poza frontem', -f.odw / 100);
    d('zmęczone oddziały', -F.odwody.kara * (1 - f.sw / 100));
    d('zmęczenie wojną', -F.zmeczenie.sila * Math.max(0, (stan.narody[n].zm || 0) - 20) / 80);
    if (w.pnN === bok(w, n)) d('panowanie w powietrzu', F.niebo.sila);
    return l;
  };
  { const front = Z.mnoznikFrontu, naFroncie = Z.silaNaFroncie, zaop = Z.zaopatrzenieFrontu, przerzut = Z.przerzut, przesun = Z.przesunFront;
    Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x); return stan.narody[n].fr || stan.narody[n].zm ? v * Math.max(0.35, 1 + Z.skladnikiSztabu(stan, n, x).reduce((a, y) => a + y.v, 0)) : v; };
    // wspólny atak: sojusznik walczy całą armią, a nie jej połową
    Z.silaNaFroncie = function (stan, n, x) {
      const s = naFroncie(stan, n, x), l = stan.wspolne; if (!l || !l.length) return s;
      const rodzaj = Z.rodzajFrontu(stan, n, x); let v = s;
      for (const p of l) if (p.r && p.cel === x && (p.a === n || p.b === n)) { const y = p.a === n ? p.b : p.a; if (stan.narody[y].zyje && Z.wWojnie(stan, y, x) && Z.wSojuszu(stan, y, n)) v += Z.silaWojska(stan, y, rodzaj, x) / Math.sqrt(Math.max(1, Z.wrogowie(stan, y).length)) * Z.mnoznikFrontu(stan, y, x) * (F.termin.sila - Z.ZASADY.wojna.sojusznik); }
      return v;
    };
    Z.zaopatrzenieFrontu = function (stan, n, x) {
      const z = zaop(stan, n, x), w = Z.wojna(stan, n, x); if (!w) return z;
      const o = bok(w, x), B = (stan.narody[n].bomb || {}).kolej, d = [];
      if (w.pnN === o) d.push({ opis: 'wróg panuje w powietrzu', v: F.niebo.zaopatrzenie });
      if (w.pnM === o) d.push({ opis: 'wróg panuje na morzu', v: F.morze.zaopatrzenie });
      if (B && B.do >= stan.runda) d.push({ opis: 'zbombardowana kolej', v: Z.CELE_BOMB.kolej.zaop * B.st });
      return d.length ? { v: ogr(z.v + d.reduce((a, y) => a + y.v, 0), Z.ZASADY.dowodzenie.zaopatrzenie.min, 100), sk: z.sk.concat(d) } : z;
    };
    Z.przerzut = (stan, n, x) => { const v = przerzut(stan, n, x), w = v < 1 || Z.zasieg(stan, n, x) !== 'lad' ? Z.wojna(stan, n, x) : null; return w && w.pnM ? Math.min(1, v * (1 + (w.pnM === bok(w, n) ? 1 : -1) * F.morze.przerzut)) : v; };
    // rozejm: front stoi
    Z.przesunFront = (stan, w, r) => przesun(stan, w, w.roz >= stan.runda ? r.map(x => (x === null ? null : 0)) : r);
  }
  Z.rozejm = (stan, n, x) => { const w = Z.wojna(stan, n, x); return w && w.roz >= stan.runda ? w.roz - stan.runda + 1 : 0; };
  const cicho = ['atak', 'szturm']; for (const k of cicho) { const stare = AKCJE[k]; AKCJE[k] = (stan, n, a, N) => { const c = k === 'szturm' ? (Z.miasto(stan, a.m) || {}).kto : a.cel; return c && Z.rozejm(stan, n, c) ? zle(`Trwa rozejm, jeszcze ${tur(Z.rozejm(stan, n, c))}.`) : stare(stan, n, a, N); }; }

  // ---- Przygotowanie ataku --------------------------------------------------------------------------------------------------------
  const Q = F.przygotowanie;
  Z.przygotowania = (stan, n) => stan.narody[n].przyg || null;
  Z.premiaPrzygotowan = (stan, n) => { const p = stan.narody[n].przyg; return p ? Q.premia[Math.min(3, p.t)] : 0; };
  Z.bladPrzygotowan = function (stan, n, cel) {
    const N = stan.narody[n], C = stan.narody[cel];
    if (!C || !C.zyje || cel === n) return 'Wybierz państwo.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (Z.patron(stan, n)) return 'Państwo satelickie nie wypowiada wojen.';
    if (Z.wWojnie(stan, n, cel)) return 'Wojna już trwa.'; if (Z.wSojuszu(stan, n, cel)) return 'To twój sojusznik.'; if (N.przyg) return N.przyg.cel === cel ? 'Przygotowania już trwają.' : `Szykujesz już atak na: ${naz(stan, N.przyg.cel)}.`;
    return N.skarb < cena(stan, n, Q.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(cena(stan, n, Q.koszt))}).` : (N.sur.paliwo || 0) < Q.paliwo ? 'Brakuje paliwa.' : null;
  };
  function przygotowaniaTura(stan, n, N) {
    const p = N.przyg; if (!p) return; const C = stan.narody[p.cel];
    if (!C.zyje || Z.wSojuszu(stan, n, p.cel) || Z.patron(stan, n)) { delete N.przyg; return; }
    const c = cena(stan, n, p.t >= 3 ? Q.gotowosc : Q.koszt);
    if (N.skarb < c || (N.sur.paliwo || 0) < Q.paliwo) { raport(N, `🎯 Brakuje pieniędzy albo paliwa: przygotowania do ataku na państwo ${C.nazwa} przerwane.`); delete N.przyg; return; }
    N.skarb = zaokr(N.skarb - c); N.sur.paliwo -= Q.paliwo; p.t++;
    if (p.t === 2 || p.t === 3) raport(N, `🎯 Atak na państwo ${C.nazwa} przygotowany: siła +${Math.round(Q.premia[p.t] * 100)}% przez pierwsze ${tur(Q.trwa)} wojny.${p.t === 2 ? ' Jeszcze tura: +25%.' : ''}`);
    if (!p.wie && los(stan) < ogr(Q.wykrycie + 0.03 * (Z.fmtTw ? (C.d.wywiadW || 0) - (N.d.wywiadW || 0) : 0), 0.04, 0.45)) {
      p.wie = 1; Z.zmienRelacje(stan, n, p.cel, -Q.relacje); raport(C, `🕵️ ⚠ Wywiad: ${N.nazwa} szykuje atak na nas.`); raport(N, `🕵️ ${C.nazwa} wie o twoich przygotowaniach i wzmacnia obronę.`);
    }
  }

  // ---- Wspólny atak w umówionej turze ------------------------------------------------------------------------------------------------
  const T0 = F.termin;
  Z.terminy = (stan, n) => (stan.term || []).filter(t => t.cz.includes(n));
  const chetniDoTerminu = Z.chetniDoTerminu = (stan, n, cel) => Object.keys(stan.narody).filter(x => x !== n && x !== cel && stan.narody[x].zyje && Z.wSojuszu(stan, n, x) && !Z.jestPatronem(stan, x, n) && !Z.wSojuszu(stan, x, cel) && !Z.zalezne(stan, x, cel) && !Z.wWojnie(stan, x, cel));
  Z.bladTerminu = function (stan, n, cel, za) {
    const C = stan.narody[cel]; if (!C || !C.zyje || cel === n) return 'Wybierz państwo.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (Z.patron(stan, n)) return 'Państwo satelickie nie wypowiada wojen.';
    if (Z.wSojuszu(stan, n, cel)) return 'To twój sojusznik.'; if (Z.wWojnie(stan, n, cel)) return 'Wojna już trwa. Poproś sojusznika o wspólny atak w Dyplomacji.'; if (Z.terminy(stan, n).some(t => t.cel === cel)) return 'Wspólny atak na to państwo jest już umówiony.';
    if (za !== undefined && !(za >= 1 && za <= T0.max)) return `Wybierz od 1 do ${T0.max} tur.`; if (!Z.wojnaDozwolona(Object.assign({}, stan, { runda: stan.runda + (za || 1) }))) return 'Pokój na start: wybierz późniejszą turę.';
    return chetniDoTerminu(stan, n, cel).length ? null : 'Nie masz sojusznika, który mógłby ruszyć na ten kraj.';
  };
  // czy wojsko dotrze na front: granica, transport morski albo przemarsz przez ziemię uczestnika, który graniczy z celem
  Z.dojdzie = (stan, n, x, razem) => Z.styk(stan, n, x) || Z.przerzut(stan, n, x) >= 0.3 || razem.some(y => y !== n && Z.styk(stan, y, x) && (Z.styk(stan, n, y) || Z.przerzut(stan, n, y) >= 0.3 || Z.przerzut(stan, n, x) >= 0.1));
  W.NAZWY_PROP.termin = 'wspólnego ataku';
  const nowyTermin = (stan, a, cel, r) => { const t = { id: stan.nastepneId++, a, cel, r, cz: [a] }; stan.term = (stan.term || []).concat(t); return t; };
  const terminPropozycji = (stan, p) => p.proba || (stan.term || []).find(t => t.id === p.tid);
  Z.haki.propozycja.termin = {
    blad: (stan, n, cel, d) => { const t = terminPropozycji(stan, d); return !t ? 'Ten plan jest już nieaktualny.' : t.cz.includes(cel) ? 'Już się zgodził.' : t.r <= stan.runda ? 'Termin już minął.' : !Z.wSojuszu(stan, n, cel) ? 'Tylko sojusznik.' : Z.wSojuszu(stan, cel, t.cel) || Z.zalezne(stan, cel, t.cel) ? 'Jest sprzymierzony z celem.' : null; },
    przyjmij: (stan, p) => { const t = terminPropozycji(stan, p); if (t && !t.cz.includes(p.do)) t.cz.push(p.do); Z.zmienRelacje(stan, p.od, p.do, 3); },
    odmowa: (stan, p) => { raport(stan.narody[p.od], `🤝 ${naz(stan, p.do)} nie weźmie udziału we wspólnym ataku.`); if (los(stan) < 0.15) przeciek(stan, terminPropozycji(stan, p)); },
    ocen: (stan, p) => {
      const t = terminPropozycji(stan, p), ja = p.do; if (!t) return false; const rc = Z.relacja(stan, ja, t.cel);
      if (Z.wrogowie(stan, ja).filter(x => x !== t.cel).length) return { zgoda: false, powod: 'walczy już na innym froncie' }; if (rc >= 15) return { zgoda: false, powod: 'nie ma sporu z tym państwem' }; if (stan.narody[ja].d.stabilnosc <= -2) return { zgoda: false, powod: 'kraj jest zbyt niespokojny' };
      if (Z.pakt(stan, ja, t.cel)) return { zgoda: false, powod: 'ma z nim pakt o nieagresji' };
      if (!Z.dojdzie(stan, ja, t.cel, t.cz)) return { zgoda: false, powod: 'to za daleko' };
      const sily = t.cz.concat(ja).reduce((a, x) => a + Z.silaWojska(stan, x), 0) / Math.max(0.01, Z.silaKoalicji(stan, t.cel, ja)); if (sily < 0.9) return { zgoda: false, powod: 'razem jesteście za słabi' };
      const agresor = Z.agresorSwiata && Z.agresorSwiata(stan) === t.cel; return Z.relacja(stan, ja, p.od) >= T0.relacje - (agresor ? 25 : 0) && (rc < -10 || sily > 1.5 || agresor) ? true : { zgoda: false, powod: 'za słabe relacje albo brak sporu z celem' };
    },
    opis: (stan, p) => { const t = terminPropozycji(stan, p); return t ? `proponuje <b class="czerwony">wspólny atak na: ${naz(stan, t.cel)}</b> za ${tur(t.r - stan.runda)}. Wypowiadacie wojnę w tej samej chwili i walczycie całą armią` : 'proponuje wspólny atak (nieaktualne)'; }
  };
  function przeciek(stan, t) {
    if (!t || t.wie) return; t.wie = 1; const C = stan.narody[t.cel]; for (const x of t.cz) Z.zmienRelacje(stan, x, t.cel, -15);
    raport(C, `🕵️ ⚠ Przeciek: ${t.cz.map(x => naz(stan, x)).join(', ')} – wspólny atak na nas za ${tur(Math.max(1, t.r - stan.runda))}.`); for (const x of t.cz) raport(stan.narody[x], `🕵️ Plan wspólnego ataku wyciekł. ${C.nazwa} wzmacnia obronę.`);
  }
  function terminyRunda(stan) {
    for (const t of (stan.term || []).slice()) {
      t.cz = t.cz.filter(x => stan.narody[x].zyje && !Z.wSojuszu(stan, x, t.cel) && !(Z.patron(stan, x) && !t.cz.some(y => Z.jestPatronem(stan, y, x))));
      const zyje = stan.narody[t.cel].zyje && t.cz.includes(t.a), teraz = stan.runda + 1;   // hak działa na koniec rundy: atak rusza z początkiem następnej
      if (zyje && t.r > teraz) { if (!t.wie && los(stan) < T0.przeciek * (t.cz.length - 1)) przeciek(stan, t); continue; }
      stan.term = stan.term.filter(x => x !== t); if (!zyje) continue;
      if (t.cz.length < 2) { raport(stan.narody[t.a], `🤝 Nikt nie dołączył do wspólnego ataku na państwo ${naz(stan, t.cel)}. Plan odwołany.`); continue; }
      wpis(stan, `⚔ Wspólny atak na: ${naz(stan, t.cel)}. Uderzają razem: ${t.cz.map(x => naz(stan, x)).join(', ')}.`, 'wazne', t.cz.concat(t.cel));
      for (const x of t.cz) { if (!stan.narody[t.cel].zyje) break; if (!Z.wWojnie(stan, x, t.cel)) { if (!Z.moznaDolaczyc(stan, x, t.cel)) continue; if (Z.patron(stan, x)) W.wypowiedzWojne(stan, x, t.cel); else AKCJE.wojna(stan, x, { cel: t.cel }); } if (Z.wWojnie(stan, x, t.cel)) premia(stan, x, t.cel, T0.premia, T0.trwa + 1, 'wspólne uderzenie'); }
      for (const w of stan.wojny) if (w.od === stan.runda && ((w.b === t.cel && t.cz.includes(w.a)) || (w.a === t.cel && t.cz.includes(w.b)))) w.od = teraz;
      for (const x of t.cz) if (x !== t.a) stan.wspolne = (stan.wspolne || []).concat({ a: t.a, b: x, cel: t.cel, od: stan.runda, r: 1 });
      if (t.wie) for (const x of t.cz) premia(stan, t.cel, x, Q.obrona, Q.trwa + 1, 'ostrzeżona obrona');
    }
    if (stan.term && !stan.term.length) delete stan.term;
  }

  // ---- Koniec wojny z warunkiem --------------------------------------------------------------------------------------------------------
  function koniecWojny(stan, a, b) { stan.wojny = stan.wojny.filter(w => !((w.a === a && w.b === b) || (w.a === b && w.b === a))); stan.relacje[W.klucz(a, b)] = F.pokoj.relacje; }
  Z.koniecWojny = koniecWojny;
  const wynik = {
    kasa: (stan, n, x) => { const X = stan.narody[x], c = zaokr(Math.max(0, X.skarb) * F.pokoj.kasa); X.skarb = zaokr(X.skarb - c); stan.narody[n].skarb = zaokr(stan.narody[n].skarb + c); stan.przywileje.push({ od: x, dla: n, do: stan.runda + Z.ZASADY.przywilejTury }); return `+${Z.kasa(c)} i reparacje`; },
    zloza: (stan, n, x) => { stan.zlP = (stan.zlP || []).filter(z => !(z.od === x && z.dla === n)).concat({ od: x, dla: n, do: stan.runda + F.pokoj.zloza }); return `połowa wydobycia przez ${tur(F.pokoj.zloza)}`; },
    prowincja: (stan, n, x) => { const t = Z.ziemieDoWziecia(stan, n, x)[0]; if (t) W.zmienWlasciciela(stan, t, n); return t ? Z.nazwaT(stan, t) : 'bez ziemi'; },
    rzad: (stan, n, x) => { const X = stan.narody[x]; stan.relacje[W.klucz(n, x)] = 30; X.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, X.d.stabilnosc - 1); X.agresja = (X.agresja || 0) * 0.5; if (Z.malyKraj(stan, x)) WP.zmien(stan, x, n, F.pokoj.wplywy); stan.pakty = (stan.pakty || []).filter(p => !((p.a === n && p.b === x) || (p.a === x && p.b === n))).concat({ a: n, b: x, od: stan.runda, do: stan.runda + F.pokoj.pakt }); return 'przyjazny rząd'; }
  };
  Z.celWojny = (stan, n, x) => Z.frontSztabu(stan, n, x).cel || 'kraj';
  Z.bladCeluWojny = function (stan, n, x, co) {
    const C = Z.CELE_WOJNY[co]; if (!C || co === 'kraj') return 'Cały kraj zdobywasz na froncie.'; if (!Z.wWojnie(stan, n, x)) return 'Nie ma wojny.'; if (Z.celWojny(stan, n, x) !== co) return 'To nie jest twój cel w tej wojnie.';
    const po = Z.postep(stan, n, x), wyn = Z.wynikWojny(stan, n, x); if (po < C.front && !(wyn && wyn.zajete > wyn.stracone)) return `Potrzebny front +${C.front}.`;
    return co === 'prowincja' && !Z.ziemieDoWziecia(stan, n, x).length ? 'Nie ma takiej ziemi przy granicy.' : null;
  };
  // czy komputer ma dość wojny: przegrywa, jest słabszy albo zmęczony
  const maDosc = (stan, ja, on) => { const sily = Z.silaNaFroncie(stan, ja, on) / Math.max(0.001, Z.silaNaFroncie(stan, on, ja)); return Z.postep(stan, ja, on) <= -45 || sily < 0.95 || (stan.narody[ja].zm || 0) >= 45 || stan.narody[ja].d.stabilnosc <= -2; };
  Z.PROP_WOJENNE = ['celWojny', 'rozejm', 'ziemiaPokoj', 'jency', 'okup'];   // propozycje, które można składać w czasie wojny
  W.NAZWY_PROP.celWojny = 'pokoju na warunkach'; W.NAZWY_PROP.rozejm = 'rozejmu'; W.NAZWY_PROP.ziemiaPokoj = 'ziemi za pokój'; W.NAZWY_PROP.jency = 'wymiany jeńców'; W.NAZWY_PROP.okup = 'wykupu jeńców';
  Object.assign(Z.haki.propozycja, {
    celWojny: { blad: (stan, n, cel, d) => Z.bladCeluWojny(stan, n, cel, d.co), odmowa: (stan, p) => raport(stan.narody[p.od], `🎯 ${naz(stan, p.do)} odrzuca twoje warunki i walczy dalej.`),
      przyjmij: (stan, p) => { const co = p.co; let t; if (co === 'prowincja') { t = wynik[co](stan, p.od, p.do); koniecWojny(stan, p.od, p.do); } else { koniecWojny(stan, p.od, p.do); t = wynik[co](stan, p.od, p.do); } wpis(stan, `🕊 Pokój: ${naz(stan, p.od)} osiąga cel wojny z państwem ${naz(stan, p.do)} (${Z.CELE_WOJNY[co].nazwa.toLowerCase()}: ${t}).`, 'wazne', [p.od, p.do]); W.przeliczFronty(stan); for (const x of [p.od, p.do]) if (stan.narody[x].zyje) W.synchronizuj(stan, x); },
      ocen: (stan, p) => (maDosc(stan, p.do, p.od) ? true : { zgoda: false, powod: 'chce walczyć dalej' }), opis: (stan, p) => `żąda na koniec wojny: <b>${(Z.CELE_WOJNY[p.co] || {}).nazwa || '?'}</b> (${(Z.CELE_WOJNY[p.co] || {}).opis || ''})` },
    rozejm: { blad: (stan, n, cel) => { const w = Z.wojna(stan, n, cel); return !w ? 'Nie ma wojny.' : w.roz >= stan.runda ? 'Rozejm już trwa.' : w.rozR !== undefined && w.rozR + F.rozejm.co > stan.runda ? `Następny rozejm za ${tur(w.rozR + F.rozejm.co - stan.runda)}.` : null; },
      przyjmij: (stan, p) => { const w = Z.wojna(stan, p.od, p.do); w.roz = w.rozR = stan.runda + F.rozejm.tury - 1; wpis(stan, `🕊 Rozejm na ${tur(F.rozejm.tury)}: ${naz(stan, p.od)} i ${naz(stan, p.do)}. Front stoi w miejscu.`, 'wazne', [p.od, p.do]); },
      ocen: (stan, p) => { const po = Z.postep(stan, p.do, p.od), N = stan.narody[p.do]; return po <= 5 || (N.zm || 0) >= 40 || Z.frontSztabu(stan, p.do, p.od).sw <= 40 || Z.wrogowie(stan, p.do).length > 1 ? true : { zgoda: false, powod: 'wygrywa i nie chce przerwy' }; }, opis: () => `proponuje <b>rozejm na ${tur(F.rozejm.tury)}</b>: front stoi, nikt nie atakuje` },
    ziemiaPokoj: { blad: (stan, n, cel, d) => (!Z.wWojnie(stan, n, cel) ? 'Nie ma wojny.' : !Z.ziemieZaPokoj(stan, n, cel).includes(d.t) ? 'Tej ziemi nie możesz oddać.' : null),
      przyjmij: (stan, p) => { W.zmienWlasciciela(stan, p.t, p.do); koniecWojny(stan, p.od, p.do); W.przeliczFronty(stan); wpis(stan, `🕊 Ziemia za pokój: ${naz(stan, p.od)} oddaje ${Z.nazwaT(stan, p.t)}. Wojnę kończy ${naz(stan, p.do)}.`, 'wazne', [p.od, p.do]); },
      ocen: (stan, p) => { const po = Z.postep(stan, p.do, p.od); return po < 60 || (stan.narody[p.do].zm || 0) >= 40 ? true : { zgoda: false, powod: 'chce zdobyć więcej' }; }, opis: (stan, p) => `oddaje <b>${stan.t[p.t] ? Z.nazwaT(stan, p.t) : '?'}</b> w zamian za pokój` },
    jency: { blad: (stan, n, cel) => (Z.jency(stan, n, cel) >= 0.5 && Z.jency(stan, cel, n) >= 0.5 ? null : 'Obie strony muszą mieć jeńców.'), przyjmij: (stan, p) => { const ile = Math.min(Z.jency(stan, p.od, p.do), Z.jency(stan, p.do, p.od)); zwolnij(stan, p.od, p.do, ile); zwolnij(stan, p.do, p.od, ile); Z.zmienRelacje(stan, p.od, p.do, 6); wpis(stan, `🤝 Wymiana jeńców: ${naz(stan, p.od)} i ${naz(stan, p.do)}, po ${Z.liczba(ile, 1)} tys. żołnierzy.`, 'dyplomacja', [p.od, p.do]); }, ocen: () => true, opis: () => 'proponuje <b>wymianę jeńców</b> po równo' },
    okup: { blad: (stan, n, cel) => (Z.jency(stan, n, cel) < 0.5 ? 'Nie masz jego żołnierzy.' : null), przyjmij: (stan, p) => { const ile = Z.jency(stan, p.od, p.do), c = Math.min(cenaOkupu(stan, p.od, p.do), Math.max(0, stan.narody[p.do].skarb)); stan.narody[p.do].skarb = zaokr(stan.narody[p.do].skarb - c); stan.narody[p.od].skarb = zaokr(stan.narody[p.od].skarb + c); zwolnij(stan, p.od, p.do, ile); Z.zmienRelacje(stan, p.od, p.do, 4); raport(stan.narody[p.od], `💰 ${naz(stan, p.do)} wykupuje jeńców: +${Z.kasa(c)}.`); },
      ocen: (stan, p) => (stan.narody[p.do].skarb >= cenaOkupu(stan, p.od, p.do) * 1.5 ? true : { zgoda: false, powod: 'nie ma na to pieniędzy' }), opis: (stan, p) => `zwolni <b>${Z.liczba(Z.jency(stan, p.od, p.do), 1)} tys. twoich żołnierzy</b> za ${Z.kasa(cenaOkupu(stan, p.od, p.do))}` }
  });
  Z.ziemieZaPokoj = (stan, n, x) => { const l = Z.ziemieDoWziecia(stan, x, n), odd = Z.terytoriaNarodu(stan, n).filter(t => stan.t[t].r === x && t !== stan.narody[n].stolica); return [...new Set(odd.concat(l))]; };

  // ---- Jeńcy ---------------------------------------------------------------------------------------------------------------------------
  const J = F.jency;
  Z.jency = (stan, n, x) => ((stan.narody[n].jen || {})[x]) || 0;
  const cenaOkupu = Z.cenaOkupu = (stan, n, x) => zaokr(J.okup * Z.jency(stan, n, x) * Z.mnoznikCenBroni(stan, x));
  const bierz = (stan, n, x, tys) => { const N = stan.narody[n]; N.jen = N.jen || {}; N.jen[x] = Math.round((Z.jency(stan, n, x) + tys) * 10) / 10; };
  function zwolnij(stan, n, x, tys) { const N = stan.narody[n], ile = Math.min(tys, Z.jency(stan, n, x)); if (ile <= 0) return; N.jen[x] = Math.round((N.jen[x] - ile) * 10) / 10; if (N.jen[x] < 0.5) { delete N.jen[x]; if (N.jenP) delete N.jenP[x]; } if (stan.narody[x].zyje) zolnierze(stan, x, ile); if (!Object.keys(N.jen).length) { delete N.jen; delete N.jenP; } }
  Z.dochodJencow = (stan, n) => { const N = stan.narody[n]; if (!N.jenP) return 0; let s = 0; for (const x of Object.keys(N.jenP)) s += Z.jency(stan, n, x); return s ? zaokr(s * J.praca * Z.mnoznikCenBroni(stan, n)) : 0; };
  let licze = false; Z.haki.dochod.push((stan, n) => { if (licze || !stan.narody[n].jenP) return 0; licze = true; try { return Z.dochodJencow(stan, n); } finally { licze = false; } });   // mnożnik cen sam pyta o podatki
  Z.haki.ziemia.push((stan, t, stary, nowy) => { if (!Z.wWojnie(stan, stary, nowy) || !stan.narody[stary].zyje) return; const ile = Math.round(Z.zolnierze(stan.narody[stary]) * J.ziemia * 10) / 10; if (ile >= 1) { zolnierze(stan, stary, -ile); bierz(stan, nowy, stary, ile); } });

  // ---- Bombardowanie gospodarki -------------------------------------------------------------------------------------------------------------
  const B0 = F.bomby;
  const udzial = (stan, n, x, k) => { const a = Z.mocRodzaju(stan, n, k), b = Z.mocRodzaju(stan, x, k); return a + b > 0 ? a / (a + b) : 0; };
  Z.szansaBombardowania = function (stan, n, x) { const w = Z.wojna(stan, n, x); return Math.round(ogr(B0.szansa + 0.5 * (udzial(stan, n, x, 'lotnictwo') - 0.3) + (w && w.pnN === bok(w, n) ? 0.12 : 0) + (rok(stan) >= 2000 && Z.ileSprzetu(stan.narody[n], 'mq9') >= 3 ? B0.drony : 0) - 0.04 * Math.min(5, Z.ileSprzetu(stan.narody[x], 'patriot')), 0.1, 0.9) * 100) / 100; };
  Z.bladBombardowania = function (stan, n, x) {
    const N = stan.narody[n]; if (!Z.wWojnie(stan, n, x)) return 'Nie prowadzisz tej wojny.'; if (rok(stan) < F.niebo.rok) return 'W tych czasach jeszcze niedostępne.'; if (Z.rozejm(stan, n, x)) return 'Trwa rozejm.'; if (Z.frontSztabu(stan, n, x).bomR === stan.runda) return 'Naloty w tej turze już były.';
    if (!(Z.mocRodzaju(stan, n, 'lotnictwo') > 0)) return 'Nie masz lotnictwa.'; const c = cena(stan, n, B0.koszt); return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : (N.sur.paliwo || 0) < B0.paliwo ? 'Brakuje paliwa.' : null;
  };
  Z.bomby = (stan, n) => Object.entries(stan.narody[n].bomb || {}).filter(([, b]) => b.do >= stan.runda).map(([co, b]) => ({ co, st: b.st, tur: b.do - stan.runda + 1 }));
  Z.haki.kraj.push((stan, n, dodaj) => { for (const b of Z.bomby(stan, n)) { const mod = {}; for (const [k, v] of Object.entries(Z.CELE_BOMB[b.co].mod)) mod[k] = v * b.st; dodaj('naloty', {}, mod); } });
  Z.haki.wydobycie.push((stan, n, w) => { const b = (stan.narody[n].bomb || {}).rafinerie; if (b && b.do >= stan.runda && w.paliwo > 0) w.paliwo = zaokr(w.paliwo * (1 - Z.CELE_BOMB.rafinerie.paliwo * b.st), 100); });
  const przelicz = (stan, n) => { const N = stan.narody[n]; if (N.zyje && N.kr) Z.przeliczKraj(stan, n); if (N.zyje) W.synchronizuj(stan, n); };

  // ---- Akcja gry: { typ: 'sztab', co, … } -------------------------------------------------------------------------------------------------------
  const CO = {
    przygotuj(stan, n, a, N) { const b = Z.bladPrzygotowan(stan, n, a.cel); if (b) return zle(b); plac(stan, n, Q.koszt); N.sur.paliwo -= Q.paliwo; N.przyg = { cel: a.cel, t: 0, od: stan.runda }; return { ok: true, tekst: `Zaczynasz przygotowania do ataku: ${naz(stan, a.cel)}. Za 2 tury siła +15%, za 3 tury +25%.` }; },
    przerwij(stan, n, a, N) { if (!N.przyg) return zle('Nie szykujesz ataku.'); delete N.przyg; return { ok: true, tekst: 'Przygotowania przerwane.' }; },
    termin(stan, n, a) {
      const za = Math.floor(+a.za), b = Z.bladTerminu(stan, n, a.cel, za); if (b) return zle(b);
      const moga = chetniDoTerminu(stan, n, a.cel), z = [...new Set(Array.isArray(a.z) ? a.z : [])].filter(x => moga.includes(x)); if (!z.length) return zle('Wybierz przynajmniej jednego sojusznika.'); if (z.length > T0.ilu) return zle(`Najwyżej ${T0.ilu} sojuszników.`);
      const t = nowyTermin(stan, n, a.cel, stan.runda + za), tak = [], nie = [], czeka = [];
      for (const x of z) { if (Z.jestPatronem(stan, n, x)) { t.cz.push(x); tak.push(naz(stan, x)); continue; } const w = W.propozycja(stan, n, x, { typ: 'termin', tid: t.id }); if (!w.ok) nie.push(naz(stan, x)); else if (w.zgoda) tak.push(naz(stan, x)); else if (w.zgoda === false) nie.push(`${naz(stan, x)}${/ – (.+)\.$/.test(w.tekst) ? ` (${w.tekst.match(/ – (.+)\.$/)[1]})` : ''}`); else czeka.push(naz(stan, x)); }
      if (!tak.length && !czeka.length) { stan.term = stan.term.filter(x => x !== t); if (!stan.term.length) delete stan.term; return { ok: true, udana: false, tekst: `Nikt się nie zgodził: ${nie.join(', ')}.` }; }
      return { ok: true, udana: true, tekst: `Wspólny atak na: ${naz(stan, a.cel)} za ${tur(za)}.${tak.length ? ` Zgadzają się: ${tak.join(', ')}.` : ''}${czeka.length ? ` Czekasz na odpowiedź: ${czeka.join(', ')}.` : ''}${nie.length ? ` Odmawiają: ${nie.join(', ')}.` : ''}` };
    },
    wycofaj(stan, n, a) { const t = (stan.term || []).find(x => String(x.id) === String(a.id) && x.cz.includes(n)); if (!t) return zle('Nie ma takiego planu.'); for (const x of t.cz) if (x !== n) Z.zmienRelacje(stan, n, x, -(t.a === n ? 4 : T0.wycofanie)); t.cz = t.cz.filter(x => x !== n); if (t.a === n) stan.term = stan.term.filter(x => x !== t); if (!stan.term.length) delete stan.term; return { ok: true, tekst: t.a === n ? 'Wspólny atak odwołany.' : 'Wycofujesz się ze wspólnego ataku.' }; },
    plan(stan, n, a) {
      const p = Object.hasOwn(Z.PLANY, a.p || '') ? a.p : null, x = a.cel; if (!p) return zle('Nie ma takiego planu.'); if (!stan.narody[x] || !stan.narody[x].zyje || x === n) return zle('Wybierz państwo.'); if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.');
      const f = fr(stan, n, x), wojna = Z.wWojnie(stan, n, x); if (f.plan === p) return zle('Ten plan już obowiązuje.');
      if (wojna && f.plan) { const cz = f.planR + F.plany.zmiana - stan.runda; if (cz > 0) return zle(`Plan zmienisz za ${tur(cz)}.`); const b = plac(stan, n, F.plany.koszt); if (b) return zle(b); }
      f.plan = p; f.planR = stan.runda; return { ok: true, tekst: `Plan wojny (${naz(stan, x)}): ${Z.PLANY[p].nazwa.toLowerCase()}.` };
    },
    cel(stan, n, a) {
      const x = a.cel, c = Object.hasOwn(Z.CELE_WOJNY, a.c || '') ? a.c : null; if (!c) return zle('Nie ma takiego celu.'); if (!stan.narody[x] || !stan.narody[x].zyje || x === n) return zle('Wybierz państwo.');
      const byl = Z.celWojny(stan, n, x), G = Z.CELE_WOJNY; if (byl === c) return zle('To już jest twój cel.'); if (c === 'prowincja' && !Z.ziemieDoWziecia(stan, n, x).length) return zle('Ten kraj nie ma prowincji przy twojej granicy.'); fr(stan, n, x).cel = c;
      if (Z.wWojnie(stan, n, x) && Z.zmianaCelu) Z.zmianaCelu(stan, n, x, G[byl].gniew, G[c].gniew); return { ok: true, tekst: `Cel wojny (${naz(stan, x)}): ${G[c].nazwa.toLowerCase()}.` };
    },
    warunki(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'celWojny', co: Z.celWojny(stan, n, a.cel) }); },
    rozejm(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'rozejm' }); },
    ziemia(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'ziemiaPokoj', t: String(a.t) }); },
    kradziez(stan, n, a, N) {
      const x = a.cel, f = fr(stan, n, x), g = Z.frontSztabu(stan, x, n); if (!Z.wWojnie(stan, n, x)) return zle('Nie prowadzisz tej wojny.'); if (!g.plan) return zle('Wróg nie ma jeszcze planu.'); if (Z.znaPlan(stan, n, x)) return zle('Znasz już ten plan.'); if (f.krR === stan.runda) return zle('Jedna próba na turę.');
      const b = plac(stan, n, F.plany.kradziez.koszt); if (b) return zle(b); f.krR = stan.runda; const sz = Z.szansaKradziezy(stan, n, x); if (los(stan) >= sz) return { ok: true, udana: false, tekst: 'Wywiad wraca z niczym.' };
      f.wie = g.planR; return { ok: true, udana: true, tekst: `Masz plan wroga: ${Z.PLANY[g.plan].nazwa.toLowerCase()}. Jego premia spada o połowę.` };
    },
    odwody(stan, n, a) { const v = Math.floor(+a.v), O = F.odwody; if (!Z.wWojnie(stan, n, a.cel)) return zle('Nie prowadzisz tej wojny.'); if (!(v >= 0 && v <= O.max) || v % O.krok) return zle(`Odwody od 0 do ${O.max}%, co ${O.krok}%.`); fr(stan, n, a.cel).odw = v; return { ok: true, tekst: v ? `Odwody: ${v}% wojska odpoczywa za frontem.` : 'Całe wojsko walczy na froncie.' }; },
    rzut(stan, n, a) { const f = fr(stan, n, a.cel), O = F.odwody; if (!Z.wWojnie(stan, n, a.cel)) return zle('Nie prowadzisz tej wojny.'); if (!f.odw) return zle('Nie masz odwodów.'); if (f.rzR !== undefined && f.rzR + O.co > stan.runda) return zle(`Znów za ${tur(f.rzR + O.co - stan.runda)}.`); f.rz = { v: Math.round(f.odw * O.rzut) / 100, do: stan.runda + O.trwa - 1 }; f.rzR = stan.runda; f.odw = 0; return { ok: true, tekst: `Odwody idą do walki: siła +${Math.round(f.rz.v * 100)}% przez ${tur(O.trwa)}.` }; },
    bombarduj(stan, n, a, N) {
      const x = a.cel, b = Z.bladBombardowania(stan, n, x), C = Object.hasOwn(Z.CELE_BOMB, a.c || '') ? Z.CELE_BOMB[a.c] : null; if (b) return zle(b); if (!C) return zle('Wybierz cel nalotów.');
      const X = stan.narody[x], f = fr(stan, n, x), sz = Z.szansaBombardowania(stan, n, x); plac(stan, n, B0.koszt); N.sur.paliwo -= B0.paliwo; f.bomR = stan.runda; const ok = los(stan) < sz; W.stracSprzet(stan, n, 'lotnictwo', B0.straty * (ok ? 0.4 : 1));
      if (!ok) return { ok: true, udana: false, tekst: `Naloty (${C.nazwa.toLowerCase()}): obrona przeciwlotnicza odparła samoloty.` };
      const B = X.bomb = X.bomb || {}, st = Math.min(B0.max, (B[a.c] && B[a.c].do >= stan.runda ? B[a.c].st : 0) + 1); B[a.c] = { st, do: stan.runda + B0.trwa }; przelicz(stan, x);
      const cyw = los(stan) < B0.cywile * (rok(stan) >= 2000 ? 0.7 : 1); if (cyw) { X.zm = Math.max(0, (X.zm || 0) - 4); for (const y of moce(stan)) if (y !== n && y !== x && !Z.wWojnie(stan, y, x)) Z.urazPodboju(stan, n, y, B0.relacje, x); }
      wpis(stan, `💣 ${N.nazwa} bombarduje: ${C.nazwa.toLowerCase()} (${X.nazwa}).${cyw ? ' Giną cywile, świat protestuje.' : ''}`, 'wojna', [n, x]); return { ok: true, udana: true, tekst: `${C.nazwa}: zniszczenia na poziomie ${st} z ${B0.max} przez ${tur(B0.trwa)}.${cyw ? ` Ofiary cywilne: relacje z mocarstwami −${B0.relacje}.` : ''}` };
    },
    oredzie(stan, n, a, N) { const O = F.zmeczenie.oredzie; if (!N.zm) return zle('Ludzie nie są zmęczeni wojną.'); if (N.orR !== undefined && N.orR + O.co > stan.runda) return zle(`Znów za ${tur(N.orR + O.co - stan.runda)}.`); const b = plac(stan, n, O.koszt); if (b) return zle(b); N.orR = stan.runda; N.zm = Math.max(0, N.zm - O.ile); return { ok: true, tekst: `Orędzie do narodu: zmęczenie wojną −${O.ile}.` }; },
    pomoc(stan, n, a, N) {
      const x = a.cel, y = a.wrog, b = Z.bladPomocy(stan, n, x, y); if (b) return zle(b); const P = F.pomoc, X = stan.narody[x]; if (!['kasa', 'bron', 'ochotnicy'].includes(a.r)) return zle('Wybierz rodzaj pomocy.');
      if (a.r === 'ochotnicy') { if (Z.zolnierze(N) < 60) return zle('Za mało wojska.'); zolnierze(stan, n, -P.ochotnicy); zolnierze(stan, x, P.ochotnicy); premia(stan, x, y, P.premiaO, P.trwa, 'ochotnicy'); }
      else { const c = cena(stan, n, P[a.r]), z = plac(stan, n, P[a.r]); if (z) return zle(z); if (a.r === 'kasa') X.skarb = zaokr(X.skarb + c); else premia(stan, x, y, P.premia, P.trwa, 'broń z zagranicy'); }
      N.pomR = Object.assign(N.pomR || {}, { [x]: stan.runda }); Z.zmienRelacje(stan, n, x, P.relacje); Z.zmienRelacje(stan, n, y, -P.wrog);
      wpis(stan, `📦 ${N.nazwa} pomaga w wojnie: ${X.nazwa} (${{ kasa: 'pieniądze', bron: 'broń', ochotnicy: 'ochotnicy' }[a.r]}).`, 'dyplomacja', [n, x, y]); return { ok: true, tekst: `Pomoc dla państwa ${X.nazwa} w drodze.` };
    },
    wymiana(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'jency' }); }, okup(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'okup' }); },
    praca(stan, n, a, N) { if (!Z.jency(stan, n, a.cel)) return zle('Nie masz jego żołnierzy.'); N.jenP = N.jenP || {}; if (N.jenP[a.cel]) delete N.jenP[a.cel]; else N.jenP[a.cel] = 1; const wl = !!N.jenP[a.cel]; if (!Object.keys(N.jenP).length) delete N.jenP; return { ok: true, tekst: wl ? 'Jeńcy pracują. Relacje z ich krajem będą spadać.' : 'Jeńcy wracają do obozu.' }; }
  };
  AKCJE.sztab = (stan, n, a, N) => (Object.hasOwn(CO, a.co || '') ? CO[a.co](stan, n, a, N) : zle('Nieznane polecenie.'));
  Z.szansaKradziezy = (stan, n, x) => Math.round(ogr(F.plany.kradziez.szansa + 0.06 * ((stan.narody[n].d.wywiadZ || 0) - (stan.narody[x].d.wywiadW || 0)), 0.1, 0.85) * 100) / 100;
  Z.bladPomocy = function (stan, n, x, y) {
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!x || !y || !stan.narody[x] || !stan.narody[y] || x === n || y === n || !Z.wWojnie(stan, x, y)) return 'To państwo nie prowadzi tej wojny.'; if (Z.wWojnie(stan, n, x)) return 'Prowadzisz z nim wojnę.'; if (Z.zalezne(stan, n, y)) return 'Jego wróg to twój sojusznik.';
    const p = (stan.narody[n].pomR || {})[x]; return p !== undefined && p + F.pomoc.co > stan.runda ? `Znów za ${tur(p + F.pomoc.co - stan.runda)}.` : null;
  };

  // ---- Zmęczenie wojną, panowanie, kotły: na koniec rundy ------------------------------------------------------------------------------------------
  const U = F.zmeczenie;
  Z.haki.poparcie.push((stan, n, N, dodaj) => { if (N.zm >= 10) dodaj('zmęczenie wojną', -U.poparcie * N.zm / 100); });
  Z.haki.mnoznikPodatkow.push((stan, n) => { const N = stan.narody[n]; let v = N.zm >= U.protesty ? -U.podatki : 0; if (N.fr) for (const w of stan.wojny) if (w.pnM && (w.a === n || w.b === n) && w.pnM !== bok(w, n) && N.bud.port) v -= F.morze.podatki; return v; });
  function zmeczenieRunda(stan) {
    const ile = {}; for (const w of stan.wojny) if (!(w.roz >= stan.runda)) for (const n of [w.a, w.b]) (ile[n] = ile[n] || []).push(w);
    for (const n of Object.keys(stan.narody)) {
      const N = stan.narody[n], l = ile[n]; if (!N.zyje || (!l && !N.zm)) { if (N.zmZ !== undefined) delete N.zmZ; continue; }
      const z = Z.zolnierze(N); let d = -U.pokoj;
      if (l) {
        d = U.wojna * Math.min(U.max, l.length) + (N.zmZ > z ? Math.min(8, (N.zmZ - z) / N.zmZ * 100 * U.straty) : 0) + (l.some(w => w.a === n && Z.zasieg(stan, n, w.b) === 'daleko') ? U.daleko : 0);
        if (l.every(w => w.b === n) || l.some(w => { const k = w.a === n ? w.b : w.a; return Z.wynikWojny(stan, n, k).stracone > 0; })) d *= U.ojczyzna;   // naród broni własnej ziemi
        d *= U.ustroj[N.kr && N.kr.u] || 1;
      }
      N.zm = Math.round(ogr((N.zm || 0) + d, 0, 100) * 10) / 10; if (l) N.zmZ = Math.round(z * 10) / 10; else delete N.zmZ;
      if (N.zm >= U.dezercje) { zolnierze(stan, n, -z * U.ucieka); raport(N, `🏃 Dezercje: −${Z.liczba(z * U.ucieka, 1)} tys. żołnierzy. Ludzie mają dość wojny.`); } else if (N.zm >= U.protesty) raport(N, `📢 Protesty przeciw wojnie: podatki −${Math.round(U.podatki * 100)}%.`);
      if (!N.zm) delete N.zm;
    }
  }
  function panowanie(stan, w) {
    const kto = (k, p) => { const a = Z.mocRodzaju(stan, w.a, k), b = Z.mocRodzaju(stan, w.b, k); return a + b < 0.02 ? null : a / (a + b) >= p ? 'a' : b / (a + b) >= p ? 'b' : null; };
    const N = rok(stan) >= F.niebo.rok ? kto('lotnictwo', F.niebo.przewaga) : null, M = Z.maMorze(stan, w.a) && Z.maMorze(stan, w.b) ? kto('flota', F.morze.przewaga) : null;
    if (N) w.pnN = N; else delete w.pnN; if (M) w.pnM = M; else delete w.pnM;
  }
  function kociol(stan, n, x) {
    const K = F.kociol, f = fr(stan, n, x), ok = f.plan === 'okrazenie', p = Z.kierunkiFrontu(stan, n, x); if (!p || (f.koc !== undefined && f.koc + K.co > stan.runda)) return;
    if (p.filter(v => v >= (ok ? 80 : 100)).length < 2) return;
    const X = stan.narody[x], m = ok ? 1.6 : 1, tys = Z.zolnierze(X) * K.zolnierze * m; f.koc = stan.runda; zolnierze(stan, x, -tys); W.stracSprzet(stan, x, 'wojsko', K.sprzet * m); bierz(stan, n, x, tys * K.jency); X.zm = Math.min(100, (X.zm || 0) + K.zmeczenie);
    wpis(stan, `⭕ Kocioł: ${naz(stan, n)} okrąża wojska państwa ${X.nazwa}. Straty ${Z.liczba(tys, 0)} tys. żołnierzy, w niewoli ${Z.liczba(tys * K.jency, 0)} tys.`, 'wojna', [n, x]);
  }
  function frontyRunda(stan) {
    const O = F.odwody;
    for (const w of stan.wojny.slice()) {
      panowanie(stan, w); if (w.roz !== undefined && w.roz < stan.runda) delete w.roz;
      for (const [n, x] of [[w.a, w.b], [w.b, w.a]]) {
        const f = fr(stan, n, x), stoi = w.roz >= stan.runda; f.sw = Math.round(ogr(f.sw + (stoi ? 12 : -O.ubytek + O.powrot * (f.odw || 0) + (Z.postawa(stan, n, x) === 'obrona' ? O.obrona : 0)), 0, 100) * 10) / 10;
        if (f.bon) { f.bon = f.bon.filter(b => b.do >= stan.runda); if (!f.bon.length) delete f.bon; } if (f.rz && f.rz.do < stan.runda) delete f.rz;
        if (stoi) continue; const X = stan.narody[x];
        if (f.plan === 'wyniszczenie') { zolnierze(stan, x, -Z.zolnierze(X) * 0.03); X.zm = Math.min(100, (X.zm || 0) + 2); }
        if (f.plan === 'stolica' && Z.postep(stan, n, x) >= 50 && los(stan) < 0.4) { X.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, X.d.stabilnosc - 1); X.zm = Math.min(100, (X.zm || 0) + 12); wpis(stan, `🏛️ ${naz(stan, n)} ostrzeliwuje stolicę: ${X.nazwa} traci ducha walki.`, 'wojna', [n, x]); }
        kociol(stan, n, x);
      }
    }
    // sprzątanie po wojnach, jeńcy wracają po pokoju, naprawa po nalotach
    for (const [n, N] of Object.entries(stan.narody)) {
      if (N.fr) { for (const x of Object.keys(N.fr)) if (!stan.narody[x].zyje || (!Z.wWojnie(stan, n, x) && !(N.przyg && N.przyg.cel === x) && !Z.terminy(stan, n).some(t => t.cel === x) && !(N.fr[x].planR === stan.runda || N.fr[x].cel) && !N.fr[x].bon)) delete N.fr[x]; if (!Object.keys(N.fr).length) delete N.fr; }
      if (N.jen) for (const x of Object.keys(N.jen)) { if (!stan.narody[x].zyje || !N.zyje) { delete N.jen[x]; continue; } if (!Z.wWojnie(stan, n, x)) { zwolnij(stan, n, x, Math.max(2, N.jen[x] / J.powrot)); if (!N.jen) break; } else if (N.jenP && N.jenP[x]) { Z.zmienRelacje(stan, n, x, -J.relacje); for (const y of moce(stan)) if (y !== n && y !== x) Z.zmienRelacje(stan, n, y, -0.3); zwolnij(stan, n, x, N.jen[x] * J.ucieczki); if (!N.jen) break; } }
      if (N.jen && !Object.keys(N.jen).length) { delete N.jen; delete N.jenP; }
      if (N.bomb) { let zm = false; for (const k of Object.keys(N.bomb)) if (N.bomb[k].do < stan.runda) { delete N.bomb[k]; zm = true; } if (!Object.keys(N.bomb).length) delete N.bomb; if (zm) przelicz(stan, n); }
    }
  }
  Z.haki.runda.push(stan => { terminyRunda(stan); frontyRunda(stan); zmeczenieRunda(stan); if (stan.zlP) { stan.zlP = stan.zlP.filter(z => z.do > stan.runda && stan.narody[z.od].zyje && stan.narody[z.dla].zyje && !Z.wWojnie(stan, z.od, z.dla)); if (!stan.zlP.length) delete stan.zlP; } });
  Z.haki.wojna.push((stan, a, b) => {
    const A = stan.narody[a], p = A.przyg; fr(stan, a, b); fr(stan, b, a);
    if (p && p.cel === b) { const v = Q.premia[Math.min(3, p.t)]; if (v) premia(stan, a, b, v, Q.trwa, 'przygotowany atak'); if (p.wie) premia(stan, b, a, Q.obrona, Q.trwa, 'ostrzeżona obrona'); delete A.przyg; }
  });
  Z.haki.tura.push((stan, n, N) => {
    przygotowaniaTura(stan, n, N);
    if (stan.zlP) for (const z of stan.zlP.filter(q => q.dla === n)) { const o = Z.mocarstwo(stan, z.od) ? Z.wydobycie(stan, z.od) : Z.zlozaNarodu(stan, z.od), l = Object.entries(o).filter(([k, q]) => q > 0 && Z.SUROWCE[k]).sort((a, b) => b[1] * Z.SUROWCE[b[0]].cena - a[1] * Z.SUROWCE[a[0]].cena).slice(0, 2), t = [];
      for (const [k, q] of l) { let ile = Math.floor(Math.min(q, Z.limitDaniny(k)) * F.pokoj.zlozaCzesc + 0.5); if (Z.mocarstwo(stan, z.od)) { ile = Math.min(ile, Math.floor(stan.narody[z.od].sur[k] || 0)); stan.narody[z.od].sur[k] = zaokr((stan.narody[z.od].sur[k] || 0) - ile, 1000); } if (ile > 0) { W.dodajSurowiec(stan, n, k, ile, 0.1); t.push(`${Z.SUROWCE[k].nazwa.toLowerCase()} ${Z.ilosc(k, ile)}`); } } if (t.length) raport(N, `⛏️ Złoża z traktatu (${naz(stan, z.od)}): ${t.join(', ')}.`); }
  });
  Z.haki.upadek.push((stan, n) => { const N = stan.narody[n]; for (const k of ['fr', 'przyg', 'zm', 'zmZ', 'jen', 'jenP', 'bomb', 'pomR']) delete N[k]; if (stan.term) { stan.term = stan.term.filter(t => t.a !== n && t.cel !== n); for (const t of stan.term) t.cz = t.cz.filter(x => x !== n); if (!stan.term.length) delete stan.term; } });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!Z.mocarstwo(stan, n)) return; const wr = Z.wrogowie(stan, n).filter(x => Z.wWojnie(stan, n, x));
    for (const x of wr) { const f = Z.frontSztabu(stan, n, x); if (!f.plan) dodaj({ id: 'plan' + x, w: 68, t: `Wojna z państwem ${naz(stan, x)} nie ma planu. Wybierz go w sztabie.`, okno: 'dowodztwo:sztab' }); else if (f.sw < 40 && !f.odw) dodaj({ id: 'odw' + x, w: 58, t: `Oddziały na froncie (${naz(stan, x)}) są wyczerpane. Zostaw część wojska w odwodach.`, okno: 'dowodztwo:sztab' }); if (Z.celWojny(stan, n, x) !== 'kraj' && !Z.bladCeluWojny(stan, n, x, Z.celWojny(stan, n, x))) dodaj({ id: 'celw' + x, w: 82, t: `Cel wojny osiągnięty. Możesz zażądać pokoju od państwa ${naz(stan, x)}.`, okno: 'dowodztwo:sztab', wazne: true }); }
    if (N.zm >= U.protesty) dodaj({ id: 'zmecz', w: 74, t: `Zmęczenie wojną: ${Math.round(N.zm)} na 100. Wygłoś orędzie albo zawrzyj rozejm.`, okno: 'dowodztwo:sztab' });
    if (N.przyg && N.przyg.t >= 3) dodaj({ id: 'przyg', w: 64, t: `Atak na państwo ${naz(stan, N.przyg.cel)} jest gotowy: siła +25%.`, okno: 'dowodztwo:sztab' });
  });

  // ---- Komputer ----------------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const g = (stan, n, k) => A0.gust(stan, n, 'sz' + k), ma = (stan, n, k, r = 2) => stan.narody[n].skarb > cena(stan, n, k) * r + 6;
    // zamiast od razu wypowiadać wojnę silnemu: przygotowania albo wspólny atak. true = wojny jeszcze nie ma
    AI.szykuj = function (stan, n, x) {
      const N = stan.narody[n]; if (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, x)) return false; if (N.przyg) return N.przyg.cel === x && N.przyg.t < 2; if (Z.terminy(stan, n).length) return true;
      if (!Z.bladTerminu(stan, n, x, 2) && los(stan) < 0.85) { const z = chetniDoTerminu(stan, n, x).filter(y => czlowiek(stan.narody[y]) || Z.mocarstwo(stan, y)).slice(0, 3); if (z.length) { Z.akcja(stan, n, { typ: 'sztab', co: 'termin', cel: x, z, za: 2 }); if (Z.terminy(stan, n).length) return true; } }
      return los(stan) < 0.6 && !Z.bladPrzygotowan(stan, n, x) && Z.akcja(stan, n, { typ: 'sztab', co: 'przygotuj', cel: x }).ok;
    };
    function przedWojna(stan, n, N) {
      const p = N.przyg; if (!p || p.t < 2 || Z.wrogowie(stan, n).length) { if (p && Z.wrogowie(stan, n).length) delete N.przyg; return; }
      if (Z.ochronaStartu(stan, p.cel) || Z.relacja(stan, n, p.cel) > 25) { delete N.przyg; return; }
      const r = Z.silaWojska(stan, n) * (1 + Z.premiaPrzygotowan(stan, n)) / Math.max(0.01, Z.silaKoalicji(stan, p.cel, n) * Z.premiaObroncy(stan, p.cel, n)); if (r >= 1.1) Z.akcja(stan, n, { typ: 'wojna', cel: p.cel }); else if (p.t >= 3) delete N.przyg;
    }
    function naWojnie(stan, n, N, x) {
      const f = Z.frontSztabu(stan, n, x), r = Z.silaNatarcia(stan, n, x) / Math.max(0.001, Z.silaObrony(stan, x, n)), po = Z.postep(stan, n, x), w = Z.wojna(stan, n, x), dl = stan.runda - w.od;
      if (!f.plan) Z.akcja(stan, n, { typ: 'sztab', co: 'plan', cel: x, p: r < 0.85 ? 'obrona' : r >= 1.35 ? (g(stan, n, 'p' + x) < 0.5 ? 'blysk' : 'okrazenie') : g(stan, n, 'p' + x) < 0.35 ? 'wyniszczenie' : g(stan, n, 'p' + x) < 0.7 ? 'okrazenie' : 'stolica' });
      else if (f.plan === 'blysk' && dl > 5 || f.plan === 'obrona' && r > 1.3 || f.plan !== 'obrona' && r < 0.7) if (stan.runda - f.planR >= F.plany.zmiana && ma(stan, n, F.plany.koszt, 3)) Z.akcja(stan, n, { typ: 'sztab', co: 'plan', cel: x, p: r < 0.85 ? 'obrona' : 'okrazenie' });
      if (!f.cel && dl <= 1 && w.a === n && Z.mocarstwo(stan, x)) { const u = g(stan, n, 'c' + x); if (u < 0.5) Z.akcja(stan, n, { typ: 'sztab', co: 'cel', cel: x, c: u < 0.15 ? 'kasa' : u < 0.35 && Z.ziemieDoWziecia(stan, n, x).length ? 'prowincja' : 'rzad' }); }
      const c = Z.celWojny(stan, n, x); if (c !== 'kraj' && !Z.bladCeluWojny(stan, n, x, c) && !stan.propozycje.some(p => p.od === n && p.do === x) && los(stan) < 0.6) { Z.akcja(stan, n, { typ: 'sztab', co: 'warunki', cel: x }); if (!Z.wWojnie(stan, n, x)) return; }
      if (f.sw < 60 && !f.odw && r > 0.7) Z.akcja(stan, n, { typ: 'sztab', co: 'odwody', cel: x, v: 20 }); else if (f.odw && f.sw > 88) { if (r > 0.9 && po > 0) Z.akcja(stan, n, { typ: 'sztab', co: 'rzut', cel: x }); else Z.akcja(stan, n, { typ: 'sztab', co: 'odwody', cel: x, v: 0 }); }
      if (r < 0.9 && po < -15 && los(stan) < 0.2 && !Z.haki.propozycja.rozejm.blad(stan, n, x)) Z.akcja(stan, n, { typ: 'sztab', co: 'rozejm', cel: x });
      if (po < -55 && r < 0.75 && los(stan) < 0.15) { const l = Z.ziemieZaPokoj(stan, n, x); if (l.length && Z.terytoriaNarodu(stan, n).length > 1) { Z.akcja(stan, n, { typ: 'sztab', co: 'ziemia', cel: x, t: l[0] }); if (!Z.wWojnie(stan, n, x)) return; } }
      if (Z.mocarstwo(stan, x) && ma(stan, n, B0.koszt, 4) && los(stan) < 0.35 && !Z.bladBombardowania(stan, n, x) && Z.szansaBombardowania(stan, n, x) >= 0.45) Z.akcja(stan, n, { typ: 'sztab', co: 'bombarduj', cel: x, c: ['fabryki', 'elektrownie', 'kolej', 'rafinerie'][Math.floor(los(stan) * 4)] });
      if (Z.mocarstwo(stan, x) && los(stan) < 0.08 && ma(stan, n, F.plany.kradziez.koszt, 5) && Z.frontSztabu(stan, x, n).plan && !Z.znaPlan(stan, n, x)) Z.akcja(stan, n, { typ: 'sztab', co: 'kradziez', cel: x });
      if (Z.jency(stan, n, x) >= 0.5 && los(stan) < 0.3 && !stan.propozycje.some(p => p.od === n && p.do === x)) Z.akcja(stan, n, { typ: 'sztab', co: Z.jency(stan, x, n) >= 0.5 ? 'wymiana' : 'okup', cel: x });
    }
    const stare = AI.dowodzenie;
    AI.dowodzenie = function (stan, n, N) {
      stare(stan, n, N); if (!Z.mocarstwo(stan, n)) return;
      przedWojna(stan, n, N);
      for (const x of Z.wrogowie(stan, n)) if (N.zyje && Z.wWojnie(stan, n, x)) naWojnie(stan, n, N, x);
      if (N.zm >= 45 && ma(stan, n, U.oredzie.koszt, 2)) Z.akcja(stan, n, { typ: 'sztab', co: 'oredzie' });
      // pomoc przyjacielowi, który walczy z kimś, kogo nie lubi
      if (!Z.wrogowie(stan, n).length && ma(stan, n, F.pomoc.bron, 6) && los(stan) < 0.08) for (const w of stan.wojny) { const p = [[w.a, w.b], [w.b, w.a]].find(([x, y]) => x !== n && y !== n && Z.relacja(stan, n, x) >= 30 && Z.relacja(stan, n, y) < -15 && !Z.bladPomocy(stan, n, x, y)); if (p) { Z.akcja(stan, n, { typ: 'sztab', co: 'pomoc', cel: p[0], wrog: p[1], r: 'bron' }); break; } }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
