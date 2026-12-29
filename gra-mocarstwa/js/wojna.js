// ============================================================================
//  MOCARSTWA – prowadzenie wojny: kierunki frontu, generałowie, wyszkolenie i doświadczenie, zaopatrzenie, pogoda, okupacja, bazy, konferencja pokojowa
//  Okno: js/okno-wojny.js. Objaśnienia: js/opisy.js.
//  Stan państwa: N.woj = { wysz: 0–100 wyszkolenie, dosw: 0–100 doświadczenie, cwR: tura ćwiczeń, zol: żołnierze na początku tury,
//    gen: [{ id, s (specjalność), p (poziom 1–3), d (tury walki), w (na której wojnie), ran (ranny do tury) }], kand: [{ s, p }], kandR, konw: { wróg: do tury } }
//  Wojna w: ka / kb = podział wojsk na kierunki w % (strona a / b), o = [3] odchylenia kierunków od średniego postępu, wa / wb = wkład w wojnę,
//    pg / pgN = pogoda teraz i w następnej turze, na / nb = zaopatrzenie przecięte przez wroga do tury
//  Ziemia: stan.t[x].ok = { op: opór 0–100, rz: 0 łagodne / 1 twarde rządy, z: załoga 0–2, od }
//  stan.bazyL = [{ n (czyja), k (gdzie), z: 'wplyw' | 'sojusz' | 'ultimatum' | 'traktat', od }], stan.konf = [{ id, prz, ucz: { państwo: punkty }, start, wzieli, do }]
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, doplata, polegli, perk } = W;
  const F = Z.ZASADY.dowodzenie = {
    // kierunki: podział wojsk co „krok” %, od min do max; przelamanie = premia do siły na pozostałych kierunkach za każdy przełamany
    kierunki: { krok: 10, min: 10, max: 70, przelamanie: 0.15 },
    // wyszkolenie z ćwiczeń i doświadczenie z walk: największa premia do siły; spadek na turę
    wyszkolenie: { max: 0.25, spadek: 1.5, dno: 100 }, doswiadczenie: { max: 0.2, wojna: 2.5, wojny: 2, sukces: 1, spadek: 0.5, nazwy: ['rekruci', 'przeszkoleni', 'doświadczeni', 'weterani', 'elita'] },
    cwiczenia: { male: { nazwa: 'Małe ćwiczenia', ile: 8, koszt: 10, ropa: 1 }, duze: { nazwa: 'Wielkie manewry', ile: 16, koszt: 24, ropa: 3, sasiedzi: 2 }, wspolne: { nazwa: 'Ćwiczenia z sojusznikiem', ile: 12, koszt: 15, ropa: 2, relacje: 3 } },
    // generałowie: najwyżej „max”, na jednej wojnie „naWojne”; poziom 2 i 3 po tylu turach walki; premia × mnoznik poziomu
    generalowie: { max: 5, naWojne: 3, kandydaci: 4, co: 8, koszt: 26, zaPoziom: 12, prog: [0, 4, 10], mnoznik: [0, 1, 1.5, 2], rana: 0.04, ranny: 3 },
    // zaopatrzenie frontu w %: każdy brakujący punkt zabiera 0,4 punktu siły
    zaopatrzenie: { sila: 0.4, min: 40, morze: -10, daleko: -25, ziemia: -6, ziemiaMax: -24, opor: -0.15, kolej: 3, ciezarowki: 10, baza: 10, konwoj: 20, konwojTury: 3, konwojKoszt: 12, konwojPaliwo: 2, nalot: -15, nalotTury: 2 },
    // okupacja: opór na start i zmiana na turę; produkcja budynków spada o opór × praca; zaloga = opór i jaka część wojska jest związana (na jedno terytorium)
    // rzady: zysk = mnożnik tego, co dają budynki na tej ziemi; podatki i surowce osobno dla kraju: js/okupacja.js
    okupacja: { start: 45, rzady: [{ nazwa: 'Łagodne', opor: -6, zysk: 0.8 }, { nazwa: 'Zwykłe', opor: -3, zysk: 1 }, { nazwa: 'Wyzysk', opor: 3, zysk: 1.3, relacje: -1, poparcie: -0.1 }], zaloga: [{ nazwa: 'Bez załogi', opor: 3, sila: 0 }, { nazwa: 'Mała załoga', opor: -3, sila: 0.015 }, { nazwa: 'Duża załoga', opor: -6, sila: 0.04 }], silaMax: 0.3,
      praca: 0.55, partyzanci: 0.12, straty: 0.05, kasa: 0.02, powstanie: 92, powstanieSzansa: 0.1 },
    // bazy: premia do siły na froncie za każdą bazę obok wroga (najwyżej „max”); u mocarstw najwyżej „uMocarstw”; ultimatum = po ilu turach gospodarz może ją usunąć
    bazy: { sila: 0.06, max: 3, uMocarstw: 3, koszt: 24, relacje: 40, wplywy: 4, usun: 8, uraz: 25 },
    // konferencja: warunek żądania, czas na wybór, cena warunków w punktach wkładu (1 punkt = 1 punkt frontu, zdobyta ziemia = „ziemia”)
    konferencja: { min: 60, front: 30, czas: 2, ziemia: 40, relacje: -60 }
  };
  // specjalności generałów: opis i premia na poziomie 1 (przy poziomie 2 i 3 × mnoznik)
  Z.GENERALOWIE = {
    szturm: { nazwa: 'Mistrz natarcia', ikona: '⚔️', v: 0.1, opis: 'siła na froncie, gdy nie stoisz w obronie' },
    obrona: { nazwa: 'Mistrz obrony', ikona: '🧱', v: 0.1, opis: 'siła na froncie, gdy nie nacierasz' },
    pancerny: { nazwa: 'Dowódca czołgów', ikona: '🚜', v: 0.08, opis: 'siła na froncie lądowym' },
    lotnik: { nazwa: 'Dowódca lotnictwa', ikona: '✈️', v: 0.08, opis: 'siła na froncie, gdy masz samoloty' },
    admiral: { nazwa: 'Admirał', ikona: '⚓', v: 0.12, opis: 'siła na froncie morskim' },
    logistyk: { nazwa: 'Logistyk', ikona: '🚚', v: 20, pkt: true, opis: 'zaopatrzenie frontu' },
    teren: { nazwa: 'Znawca terenu', ikona: '🏔️', v: 0.05, opis: 'siła na froncie; pogoda przeszkadza o połowę mniej' },
    oblezenie: { nazwa: 'Mistrz oblężeń', ikona: '🏰', v: 0.15, opis: 'siła w szturmie na miasto' },
    desant: { nazwa: 'Dowódca desantu', ikona: '🪂', v: 0.15, opis: 'siła na froncie za morzem i na dalekim froncie' },
    kontratak: { nazwa: 'Mistrz kontrataku', ikona: '↩️', v: 0.14, opis: 'siła na froncie, gdy front cofa się w twoją stronę' },
    strateg: { nazwa: 'Strateg', ikona: '🗺️', v: 0.04, opis: 'siła na wszystkich frontach, także ze sztabu' },
    medyk: { nazwa: 'Opiekun żołnierzy', ikona: '⛑️', v: 0.2, opis: 'mniej poległych, także ze sztabu' },
    szkoleniowiec: { nazwa: 'Szkoleniowiec', ikona: '📋', v: 0.3, opis: 'szybsze doświadczenie i lepsze ćwiczenia, także ze sztabu' },
    namiestnik: { nazwa: 'Namiestnik', ikona: '🏳️', v: 3, sztuki: true, opis: 'opór na zajętej ziemi spada szybciej, także ze sztabu' }
  };
  // pogoda: o ile słabsze natarcie, lotnictwo i flota; zaop = zaopatrzenie obu stron
  Z.POGODA = {
    pogodnie: { nazwa: 'pogodnie', ikona: '☀️', natarcie: 0, lot: 0, morze: 0 }, deszcz: { nazwa: 'deszcz', ikona: '🌧️', natarcie: 0.08, lot: 0.12, morze: 0.05 },
    bloto: { nazwa: 'błoto', ikona: '🟤', natarcie: 0.2, lot: 0.03, morze: 0, zaop: -10 }, snieg: { nazwa: 'śnieżyca', ikona: '🌨️', natarcie: 0.15, lot: 0.2, morze: 0.05, zaop: -10 },
    mroz: { nazwa: 'mróz', ikona: '❄️', natarcie: 0.1, lot: 0.05, morze: 0.05, zaop: -15 }, upal: { nazwa: 'upał', ikona: '🥵', natarcie: 0.1, lot: 0, morze: 0, zaop: -5 },
    sztorm: { nazwa: 'sztorm', ikona: '🌊', natarcie: 0.05, lot: 0.2, morze: 0.3 }, mgla: { nazwa: 'mgła', ikona: '🌫️', natarcie: 0.05, lot: 0.25, morze: 0.1 }
  };
  // szanse pogody: klimat → pora roku (0 zima, 1 wiosna, 2 lato, 3 jesień) → [rodzaj, waga]
  const KLIMAT = {
    chlodny: [[['snieg', 4], ['mroz', 4], ['pogodnie', 2]], [['bloto', 5], ['deszcz', 2], ['pogodnie', 3]], [['pogodnie', 7], ['deszcz', 3]], [['bloto', 3], ['deszcz', 3], ['mgla', 2], ['pogodnie', 2]]],
    umiarkowany: [[['snieg', 2], ['deszcz', 3], ['mgla', 2], ['pogodnie', 3]], [['deszcz', 3], ['bloto', 2], ['pogodnie', 5]], [['pogodnie', 7], ['upal', 2], ['deszcz', 1]], [['deszcz', 4], ['mgla', 2], ['pogodnie', 4]]],
    goracy: [[['pogodnie', 8], ['deszcz', 2]], [['pogodnie', 6], ['upal', 4]], [['upal', 6], ['pogodnie', 4]], [['pogodnie', 7], ['upal', 3]]],
    tropiki: [[['deszcz', 4], ['pogodnie', 6]], [['deszcz', 5], ['bloto', 2], ['pogodnie', 3]], [['deszcz', 5], ['bloto', 3], ['pogodnie', 2]], [['deszcz', 4], ['pogodnie', 6]]]
  };
  Z.PORY = ['zima', 'wiosna', 'lato', 'jesień'];
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, naz = (stan, n) => stan.narody[n].nazwa;
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`, zle = blad => ({ ok: false, blad }), str = (w, n) => (w.a === n ? 'a' : 'b');
  // własny ciąg losowań – nie zmienia reszty gry
  function los(stan) {
    let t = (stan.losWo = ((stan.losWo === undefined ? (stan.ziarno || 1) ^ 0x51ED270B : stan.losWo) + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const losuj = (stan, l) => { let x = los(stan) * l.reduce((a, b) => a + b[1], 0); for (const [k, w] of l) { x -= w; if (x < 0) return k; } return l[l.length - 1][0]; };
  const armia = (stan, n) => { const N = stan.narody[n]; return N.woj || (N.woj = { wysz: 0, dosw: 0, gen: [] }); };
  Z.armia = (stan, n) => stan.narody[n].woj || { wysz: 0, dosw: 0, gen: [] };

  // ---- Kierunki frontu ---------------------------------------------------------------------------------------------------------
  const ROWNO = [100 / 3, 100 / 3, 100 / 3];
  Z.podzialWojsk = (stan, n, x) => { const w = Z.wojna(stan, n, x); return (w && w['k' + str(w, n)]) || null; };   // null = po równo
  // postęp na trzech kierunkach (dodatni = na korzyść strony a); średnia zawsze równa się w.postep
  function kierunki(w) {
    const p0 = ogr(w.postep, -100, 100);
    if (!w.o) return [p0, p0, p0];
    const p = w.o.map(x => ogr(p0 + x, -100, 100));
    for (let i = 0; i < 6; i++) { const brak = p0 * 3 - p[0] - p[1] - p[2]; if (Math.abs(brak) < 0.01) break; const wolne = [0, 1, 2].filter(j => (brak > 0 ? p[j] < 100 : p[j] > -100)); if (!wolne.length) break; for (const j of wolne) p[j] = ogr(p[j] + brak / wolne.length, -100, 100); }
    return p;
  }
  Z.kierunkiFrontu = (stan, n, x) => { const w = Z.wojna(stan, n, x); return w ? kierunki(w).map(p => Math.round((w.a === n ? p : -p) * 10) / 10) : null; };
  // nazwy kierunków: front ciągnie się z północy na południe albo z zachodu na wschód (zależy, jak leżą walczące kraje)
  Z.nazwyKierunkow = function (stan, n, x) {
    const T = Z.scen(stan).terytoria, c = Z.celFrontu(stan, n, x) || Z.celFrontu(stan, x, n), A = c ? T[c.z] : T[stan.narody[n].stolica], B = c ? T[c.cel] : T[stan.narody[x].stolica];
    if (!A || !B) return ['północ', 'środek', 'południe'];
    const dl = Math.abs(((A.s[1] - B.s[1] + 540) % 360) - 180) * Math.cos((A.s[0] + B.s[0]) / 2 * Math.PI / 180), sz = Math.abs(A.s[0] - B.s[0]);
    return dl >= sz ? ['północ', 'środek', 'południe'] : ['zachód', 'środek', 'wschód'];
  };
  // mnożniki siły obu stron na kierunkach; wojska z przełamanego kierunku przechodzą na pozostałe
  Z.mnoznikiKierunkow = function (stan, w) {
    if (!w.ka && !w.kb && !w.o) return null;
    const p = kierunki(w), stoi = p.map(x => Math.abs(x) >= 100), wolne = stoi.filter(x => !x).length, K = F.kierunki;
    const ud = (l, i) => (stoi[i] ? 0 : l[i] + (wolne ? l.reduce((a, x, j) => a + (stoi[j] ? x : 0), 0) / wolne : 0)) / 100 * (wolne || 1);
    const za = p.filter(x => x >= 100).length, zb = p.filter(x => x <= -100).length;
    return p.map((x, i) => (stoi[i] ? null : [ud(w.ka || ROWNO, i) * (1 + K.przelamanie * za), ud(w.kb || ROWNO, i) * (1 + K.przelamanie * zb)]));
  };
  const zapisz = (w, p) => { const s = zaokr((p[0] + p[1] + p[2]) / 3); w.postep = s; if (p.every(x => Math.abs(x - s) < 0.06)) delete w.o; else w.o = p.map(x => Math.round((x - s) * 100) / 100); };
  // koniec rundy: ruch na każdym kierunku (r = [3], null = kierunek przełamany); wkład w wojnę liczy się od średniego ruchu
  Z.przesunFront = function (stan, w, r) {
    const przed = w.postep, zywe = r.filter(x => x !== null), sr = zywe.length ? zywe.reduce((a, b) => a + b, 0) / zywe.length : 0, p = kierunki(w);
    zapisz(w, p.map((x, i) => ogr(x + (r[i] === null ? (Math.sign(sr) === Math.sign(x) ? 0 : sr) : r[i]), -100, 100)));
    wklad(w, w.postep - przed);
    for (const [i, x] of kierunki(w).entries()) if (Math.abs(x) >= 100 && Math.abs(p[i]) < 100 && Math.abs(w.postep) < 100) { const zw = x > 0 ? w.a : w.b, pr = x > 0 ? w.b : w.a; wpis(stan, `💥 Przełamanie frontu (${Z.nazwyKierunkow(stan, zw, pr)[i]}): ${naz(stan, zw)} – ${naz(stan, pr)}.`, 'wojna', [zw, pr]); }
  };
  // działanie wojenne: przesuwa cały front albo jeden kierunek (k)
  Z.poAtaku = function (stan, w, n, ruch, k) {
    const v = w.a === n ? ruch : -ruch, przed = zaokr(w.postep - v);
    if ([0, 1, 2].includes(k)) { const p = kierunki(Object.assign({}, w, { postep: przed })); const cel = p[k] + 3 * v, nad = cel - ogr(cel, -100, 100), inne = [0, 1, 2].filter(i => i !== k); p[k] = cel - nad; for (const i of inne) p[i] = ogr(p[i] + nad / 2, -100, 100); zapisz(w, p); }   // nadwyżka z przełamanego kierunku pcha pozostałe – inaczej front stawał na 99,3
    wklad(w, w.postep - przed);
    if (ruch > 0) { const A = armia(stan, n); A.dosw = ogr(A.dosw + F.doswiadczenie.sukces, 0, 100); }
  };
  function wklad(w, v) { if (v > 0) w.wa = Math.round((w.wa || 0) + v); else if (v < 0) w.wb = Math.round((w.wb || 0) - v); }
  Z.wkladWojenny = (stan, n, x) => { const w = Z.wojna(stan, n, x); return w ? w['w' + str(w, n)] || 0 : 0; };
  AKCJE.kierunki = function (stan, n, a) {
    const w = Z.wojna(stan, n, a.cel), K = F.kierunki, p = Array.isArray(a.p) ? a.p.map(Number) : [];
    if (!w) return zle('Nie prowadzisz wojny z tym państwem.');
    if (a.p === null) { delete w['k' + str(w, n)]; return { ok: true, tekst: 'Wojska stoją po równo na całym froncie.' }; }
    if (p.length !== 3 || p.some(x => !(x >= K.min && x <= K.max) || x % K.krok) || p[0] + p[1] + p[2] !== 100) return zle(`Podziel 100% wojsk na trzy kierunki (co ${K.krok}%, od ${K.min}% do ${K.max}%).`);
    w['k' + str(w, n)] = p;
    return { ok: true, tekst: `Podział wojsk: ${Z.nazwyKierunkow(stan, n, a.cel).map((x, i) => `${x} ${p[i]}%`).join(', ')}.` };
  };

  // ---- Wyszkolenie, doświadczenie, ćwiczenia ------------------------------------------------------------------------------------
  Z.zaloga = (stan, n) => { let s = 0; if (stan.okL) for (const t of stan.okL) { const T = stan.t[t]; if (T.w === n && T.ok) s += F.okupacja.zaloga[T.ok.z].sila; } return Math.min(F.okupacja.silaMax, s); };
  Z.mnoznikSily = function (stan, n) {
    const A = stan.narody[n].woj; if (!A) return 1;
    return (1 + F.wyszkolenie.max * A.wysz / 100) * (1 + F.doswiadczenie.max * A.dosw / 100) * (1 - Z.zaloga(stan, n));
  };
  Z.stopienWojska = d => F.doswiadczenie.nazwy[Math.min(4, Math.floor(d / 20))];
  Z.kosztCwiczen = (stan, n, co) => ({ pieniadze: zaokr(F.cwiczenia[co].koszt * doplata(stan.narody[n]) * (1 + Math.max(0, stan.narody[n].d.wojsko) / 10)), sur: { ropa: F.cwiczenia[co].ropa } });
  Z.bladCwiczen = function (stan, n, co, z) {
    const N = stan.narody[n], C = F.cwiczenia[co], A = Z.armia(stan, n);
    if (!C) return 'Nie ma takich ćwiczeń.';
    if (!Z.mocarstwo(stan, n)) return 'Ćwiczenia prowadzą tylko mocarstwa.';
    if (Z.wrogowie(stan, n).length) return 'W czasie wojny nie ma ćwiczeń.';
    if (A.cwR === stan.runda) return 'Ćwiczenia w tej turze już były.';
    if (co === 'wspolne' && (!z || !stan.narody[z] || !stan.narody[z].zyje || !Z.wSojuszu(stan, n, z))) return 'Wybierz sojusznika.';
    if (A.wysz >= 100) return 'Wojsko jest w pełni wyszkolone.';
    const k = Z.kosztCwiczen(stan, n, co);
    return N.skarb < k.pieniadze ? `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).` : N.sur.ropa < k.sur.ropa ? 'Brakuje ropy.' : null;
  };
  // licea i uczelnie: żołnierze uczą się szybciej
  Z.zyskCwiczen = (stan, n, co) => Math.round(F.cwiczenia[co].ile * (1 + (Z.premiaSzkolWojska ? Z.premiaSzkolWojska(stan, n) : 0) + zeSztabu(stan, n, 'szkoleniowiec')) * 10) / 10;
  AKCJE.cwiczenia = function (stan, n, a, N) {
    const b = Z.bladCwiczen(stan, n, a.co, a.z); if (b) return zle(b);
    const C = F.cwiczenia[a.co], k = Z.kosztCwiczen(stan, n, a.co), A = armia(stan, n), v = Z.zyskCwiczen(stan, n, a.co);
    N.skarb = zaokr(N.skarb - k.pieniadze); N.sur.ropa -= k.sur.ropa; A.cwR = stan.runda; A.wysz = ogr(Math.round((A.wysz + v) * 10) / 10, 0, 100);
    if (C.sasiedzi) for (const x of Z.sasiedniNarody(stan, n)) if (Z.mocarstwo(stan, x) && Z.relacja(stan, n, x) < 0) Z.zmienRelacje(stan, n, x, -C.sasiedzi);
    if (a.co === 'wspolne') { if (Z.mocarstwo(stan, a.z)) { const B = armia(stan, a.z); B.wysz = ogr(B.wysz + v / 2, 0, 100); } Z.zmienRelacje(stan, n, a.z, C.relacje); }
    return { ok: true, tekst: `${C.nazwa}: wyszkolenie ${Math.round(A.wysz)}/100 (+${Z.liczba(v, 1)}).` };
  };

  // ---- Generałowie --------------------------------------------------------------------------------------------------------------
  const zdrowy = (stan, g) => !(g.ran >= stan.runda);
  Z.premiaGenerala = g => Z.GENERALOWIE[g.s].v * F.generalowie.mnoznik[g.p];
  const naFroncie = (stan, n, x) => { const A = stan.narody[n].woj; return A && A.gen.length ? A.gen.filter(g => g.w === x && zdrowy(stan, g)) : []; };
  Z.generalowieNaFroncie = naFroncie;
  // generał, który pomaga całemu wojsku, także ze sztabu: liczy się najlepszy zdrowy
  function zeSztabu(stan, n, s) { const A = (stan.narody[n] || {}).woj; return A ? A.gen.reduce((a, g) => (g.s === s && zdrowy(stan, g) ? Math.max(a, Z.premiaGenerala(g)) : a), 0) : 0; }
  Z.zeSztabu = zeSztabu;
  Z.premiaOblezenia = (stan, n, x) => naFroncie(stan, n, x).reduce((a, g) => a + (g.s === 'oblezenie' ? Z.premiaGenerala(g) : 0), 0);
  Z.kosztGenerala = (stan, n, g) => zaokr((F.generalowie.koszt + F.generalowie.zaPoziom * (g.p - 1)) * doplata(stan.narody[n]));
  AKCJE.general = function (stan, n, a, N) {
    const G = F.generalowie, A = armia(stan, n), i = Math.floor(+a.i);
    if (!Z.mocarstwo(stan, n)) return zle('Generałów mianują tylko mocarstwa.');
    if (a.co === 'mianuj') {
      const k = (A.kand || [])[i]; if (!k) return zle('Nie ma takiego kandydata.');
      if (A.gen.length >= G.max) return zle(`Najwyżej ${G.max} generałów.`);
      const c = Z.kosztGenerala(stan, n, k); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
      N.skarb = zaokr(N.skarb - c); A.kand.splice(i, 1);
      A.gen.push({ id: stan.nastepneId++, s: k.s, p: k.p, d: G.prog[k.p - 1], w: Z.wrogowie(stan, n).find(x => A.gen.filter(g => g.w === x).length < G.naWojne) || null });
      return { ok: true, tekst: `Nowy generał: ${Z.GENERALOWIE[k.s].nazwa.toLowerCase()} (poziom ${k.p}).` };
    }
    const g = A.gen[i]; if (!g) return zle('Nie ma takiego generała.');
    if (a.co === 'zwolnij') { A.gen.splice(i, 1); return { ok: true, tekst: `${Z.GENERALOWIE[g.s].nazwa}: odchodzi ze służby.` }; }
    if (a.co === 'przydziel') {
      if (!a.cel) { g.w = null; return { ok: true, tekst: `${Z.GENERALOWIE[g.s].nazwa}: wraca do sztabu.` }; }
      if (!Z.wWojnie(stan, n, a.cel)) return zle('Nie prowadzisz tej wojny.');
      if (g.w !== a.cel && A.gen.filter(x => x.w === a.cel).length >= G.naWojne) return zle(`Na jednej wojnie najwyżej ${G.naWojne} generałów.`);
      g.w = a.cel; return { ok: true, tekst: `${Z.GENERALOWIE[g.s].nazwa}: dowodzi na froncie (${naz(stan, a.cel)}).` };
    }
    return zle('Nieznane polecenie.');
  };
  function kandydaci(stan, n) {
    const l = Object.keys(Z.GENERALOWIE), A = armia(stan, n); A.kand = []; A.kandR = stan.runda;
    while (A.kand.length < F.generalowie.kandydaci) { const s = l.splice(Math.floor(los(stan) * l.length), 1)[0]; A.kand.push({ s, p: los(stan) < 0.2 ? 2 : 1 }); }
  }

  // ---- Pogoda -------------------------------------------------------------------------------------------------------------------
  Z.poraRoku = (stan, sz) => (sz < 0 ? (stan.kwartal + 1) % 4 : stan.kwartal - 1);
  const miejsceWojny = (stan, w) => { const c = Z.celFrontu(stan, w.a, w.b) || Z.celFrontu(stan, w.b, w.a), t = c ? c.cel : stan.narody[w.b].stolica, T = Z.scen(stan).terytoria[t]; return T ? T.s : [50, 20]; };
  function losujPogode(stan, w, krok) {
    const s = miejsceWojny(stan, w), a = Math.abs(s[0]), kw = ((stan.kwartal - 1 + krok) % 4) + 1, pora = s[0] < 0 ? (kw + 1) % 4 : kw - 1, k = a >= 50 ? 'chlodny' : a >= 35 ? 'umiarkowany' : a >= 15 ? 'goracy' : 'tropiki';
    return Z.rodzajFrontu(stan, w.a, w.b) === 'morze' && los(stan) < (pora === 0 || pora === 3 ? 0.35 : 0.15) ? 'sztorm' : losuj(stan, KLIMAT[k][pora]);
  }
  function pogodaWojen(stan) { for (const w of stan.wojny) { w.pg = w.pgN || losujPogode(stan, w, 0); w.pgN = losujPogode(stan, w, 1); } }
  Z.pogoda = (stan, n, x) => { const w = Z.wojna(stan, n, x); return { teraz: Z.POGODA[(w && w.pg) || 'pogodnie'], potem: w && w.pgN ? Z.POGODA[w.pgN] : null }; };
  // o ile pogoda osłabia działanie: co = natarcie / lot / morze; znawca terenu przepoławia karę
  Z.karaPogody = function (stan, n, x, co) {
    const w = Z.wojna(stan, n, x); if (!w || !w.pg) return 0;
    const v = Z.POGODA[w.pg][co] || 0; return v && naFroncie(stan, n, x).some(g => g.s === 'teren') ? v / 2 : v;
  };
  Z.pogodaFrontu = (stan, w) => (w.pg ? Z.POGODA[w.pg].natarcie : 0);   // tempo ruchu frontu na koniec tury

  // ---- Zaopatrzenie frontu ------------------------------------------------------------------------------------------------------
  Z.zaopatrzenieFrontu = function (stan, n, x) {
    const Q = F.zaopatrzenie, N = stan.narody[n], A = N.woj, w = Z.wojna(stan, n, x), sk = [], dodaj = (opis, v) => { if (Math.abs(v) >= 0.5) sk.push({ opis, v: Math.round(v) }); }, g = Z.zasieg(stan, n, x);
    if (g !== 'lad' && !(Z.przezBrame && Z.przezBrame(stan, n, x))) dodaj(g === 'daleko' ? 'daleki front' : 'front za morzem', Q[g]);
    let ile = 0, op = 0; if (stan.okL) for (const t of stan.okL) { const T = stan.t[t]; if (T.w === n && T.r === x && T.ok) { ile++; op += T.ok.op; } }
    if (ile) { dodaj('daleko od własnego kraju', Math.max(Q.ziemiaMax, Q.ziemia * ile)); dodaj('partyzanci', op / ile * Q.opor); }
    const P = w && w.pg && Z.POGODA[w.pg].zaop; if (P) dodaj(Z.POGODA[w.pg].nazwa, P);
    if (w && w['n' + str(w, n)] >= stan.runda) dodaj('naloty wroga', Q.nalot);
    if (sk.length) {   // to, co pomaga, tylko wyrównuje braki
      dodaj('kolej', Q.kolej * Z.poziomKolei(N)); dodaj('stacje wojskowe', Z.zaopatrzenieStacji(N)); const sp = N.sprzet || {}; dodaj('ciężarówki i transport', Math.min(Q.ciezarowki, ((sp.hemtt || 0) + 10 * (sp.c130 || 0)) / 20));
      if (Z.bazyObok(stan, n, x).length) dodaj('baza w pobliżu', Q.baza);
      if (A && A.konw && A.konw[x] >= stan.runda) dodaj('konwoje', Q.konwoj);
      dodaj('technologie i ministrowie', perk(N, 'zaop') * 100);
      for (const y of naFroncie(stan, n, x)) if (y.s === 'logistyk') dodaj('logistyk', Z.premiaGenerala(y));
    }
    return { v: ogr(100 + sk.reduce((a, y) => a + y.v, 0), Q.min, 100), sk };
  };
  Z.kosztKonwoju = (stan, n) => ({ pieniadze: zaokr(F.zaopatrzenie.konwojKoszt * doplata(stan.narody[n])), sur: { paliwo: F.zaopatrzenie.konwojPaliwo } });
  AKCJE.konwojFrontu = function (stan, n, a, N) {
    if (!Z.wWojnie(stan, n, a.cel)) return zle('Nie prowadzisz tej wojny.');
    const A = armia(stan, n), k = Z.kosztKonwoju(stan, n); A.konw = A.konw || {};
    if (A.konw[a.cel] >= stan.runda) return zle('Konwoje już jadą.');
    if (N.skarb < k.pieniadze) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`); if (N.sur.paliwo < k.sur.paliwo) return zle('Brakuje paliwa.');
    N.skarb = zaokr(N.skarb - k.pieniadze); N.sur.paliwo -= k.sur.paliwo; A.konw[a.cel] = stan.runda + F.zaopatrzenie.konwojTury - 1;
    return { ok: true, tekst: `Konwoje na front (${naz(stan, a.cel)}): zaopatrzenie +${F.zaopatrzenie.konwoj}% na ${tur(F.zaopatrzenie.konwojTury)}.` };
  };
  // udany nalot przecina zaopatrzenie wroga
  Z.poNalocie = (stan, n, cel) => { const w = Z.wojna(stan, n, cel); if (w) w['n' + str(w, cel)] = stan.runda + F.zaopatrzenie.nalotTury; };

  // siła na jednym froncie: generałowie, zaopatrzenie, bazy obok wroga
  Z.mnoznikFrontu = function (stan, n, x) {
    const N = stan.narody[n]; let v = 1; if (!Z.wWojnie(stan, n, x)) return 1;
    const l = naFroncie(stan, n, x);
    if (l.length) { const po = Z.postawa(stan, n, x), lad = Z.rodzajFrontu(stan, n, x) === 'lad';
      for (const g of l) if (g.s === 'teren' || (g.s === 'szturm' && po !== 'obrona') || (g.s === 'obrona' && po !== 'natarcie') || (g.s === 'pancerny' && lad) || (g.s === 'admiral' && !lad) || (g.s === 'desant' && Z.zasieg(stan, n, x) !== 'lad') || (g.s === 'kontratak' && Z.postep(stan, n, x) < 0) || (g.s === 'lotnik' && Z.mocRodzaju(stan, n, 'lotnictwo') > 0)) v += Z.premiaGenerala(g); }
    v += zeSztabu(stan, n, 'strateg');
    v *= (1 + F.bazy.sila * Math.min(F.bazy.max, Z.bazyObok(stan, n, x).length)) * (1 + (Z.premiaOczu ? Z.premiaOczu(stan, n, x) : 0)) * (1 + (Z.premiaWrogosci ? Z.premiaWrogosci(stan, n, x) : 0));
    if (N.woj) v *= 1 - F.zaopatrzenie.sila * (1 - Z.zaopatrzenieFrontu(stan, n, x).v / 100);
    return v;
  };

  // ---- Bazy wojskowe -------------------------------------------------------------------------------------------------------------
  Z.bazyNarodu = (stan, n) => (stan.bazyL || []).filter(b => b.n === n && stan.narody[b.k].zyje);
  const sasiaduje = (stan, k, x, lad) => Z.terytoriaNarodu(stan, k).some(t => Object.entries(Z.sasiedzi(stan, t)).some(([y, typ]) => stan.t[y].w === x && (!lad || typ === 'l')));
  Z.bazyObok = (stan, n, x) => (stan.bazyL && stan.bazyL.length ? stan.bazyL.filter(b => b.n === n && b.k !== x && sasiaduje(stan, b.k, x)) : []);
  // granica lądowa przez bazę: baza jednej strony stoi w kraju obok drugiej
  Z.frontZBazy = (stan, a, b) => stan.bazyL.some(q => (q.n === a && q.k !== b && sasiaduje(stan, q.k, b, true)) || (q.n === b && q.k !== a && sasiaduje(stan, q.k, a, true)));
  Z.gospodarzeBaz = (stan, n) => (stan.bazyL || []).filter(b => b.n === n).map(b => b.k);
  function odswiezBazy(stan) {
    const l = (stan.bazyL || []).filter(b => b.z !== 'wplyw' && stan.narody[b.n].zyje && stan.narody[b.k].zyje && !Z.wWojnie(stan, b.n, b.k) && (b.z !== 'sojusz' || Z.wSojuszu(stan, b.n, b.k)));
    for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) if (K.baza && stan.narody[K.baza.n] && stan.narody[K.baza.n].zyje && stan.narody[k].zyje && !l.some(b => b.n === K.baza.n && b.k === k)) l.push({ n: K.baza.n, k, z: 'wplyw', od: K.baza.od || stan.runda });
    if (l.length) stan.bazyL = l; else delete stan.bazyL;
  }
  Z.odswiezBazy = odswiezBazy;
  function postawBaze(stan, n, k, z) {
    if (Z.malyKraj(stan, k)) { const K = WP.kraj(stan, k); K.baza = { n, od: stan.runda }; WP.zmien(stan, k, n, F.bazy.wplywy); }
    stan.bazyL = (stan.bazyL || []).filter(b => !(b.n === n && b.k === k)).concat({ n, k, z, od: stan.runda });
    wpis(stan, `🏕️ Baza wojskowa (${naz(stan, k)}): ${naz(stan, n)}.`, 'wazne', [n, k]);
  }
  Z.postawBaze = postawBaze;
  { const B = WP.akcje.baza, stare = B.zrob; B.zrob = (stan, n, k, a) => { const w = stare(stan, n, k, a); odswiezBazy(stan); return w; }; }
  // baza u mocarstwa-sojusznika: prośba, opłata dla gospodarza
  Z.kosztBazy = (stan, n) => zaokr(F.bazy.koszt * doplata(stan.narody[n]));
  W.NAZWY_PROP.bazaSoj = 'bazy wojskowej';
  Z.haki.propozycja.bazaSoj = {
    blad: (stan, n, cel) => (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel) ? 'W małym kraju bazę stawia się w oknie „Wpływy”.' : !Z.wSojuszu(stan, n, cel) ? 'Bazę można postawić tylko u sojusznika.' : (stan.bazyL || []).some(b => b.n === n && b.k === cel) ? 'Masz już tam bazę.'
      : Z.bazyNarodu(stan, n).filter(b => Z.mocarstwo(stan, b.k)).length >= F.bazy.uMocarstw ? `Najwyżej ${F.bazy.uMocarstw} bazy u mocarstw.` : stan.narody[n].skarb < Z.kosztBazy(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.kosztBazy(stan, n))}).` : null),
    przyjmij: (stan, p) => { const c = Z.kosztBazy(stan, p.od); stan.narody[p.od].skarb = zaokr(stan.narody[p.od].skarb - c); stan.narody[p.do].skarb = zaokr(stan.narody[p.do].skarb + c); postawBaze(stan, p.od, p.do, 'sojusz'); Z.zmienRelacje(stan, p.od, p.do, 5); },
    ocen: (stan, p) => (Z.jestPatronem(stan, p.od, p.do) || Z.chec(stan, p.do, p.od, 'bazaSoj') >= F.bazy.relacje ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${F.bazy.relacje - Z.sympatia(stan, p.do, p.od, 'bazaSoj')})` }),
    opis: (stan, p) => `prosi o zgodę na <b>bazę wojskową</b> u ciebie; płaci ${Z.kasa(Z.kosztBazy(stan, p.od))}`
  };
  AKCJE.baza = function (stan, n, a, N) {
    if (a.co === 'popros') return W.propozycja(stan, n, a.cel, { typ: 'bazaSoj' });
    const l = stan.bazyL || [];
    if (a.co === 'wycofaj') { const b = l.find(x => x.n === n && x.k === a.cel); if (!b) return zle('Nie masz tam bazy.'); if (Z.malyKraj(stan, b.k)) { const K = WP.kraj(stan, b.k); if (K.baza && K.baza.n === n) delete K.baza; } stan.bazyL = l.filter(x => x !== b); odswiezBazy(stan); return { ok: true, tekst: `${naz(stan, a.cel)}: baza zamknięta.` }; }
    if (a.co === 'usun') {
      const b = l.find(x => x.k === n && x.n === a.cel); if (!b) return zle('To państwo nie ma u ciebie bazy.');
      const cz = b.z === 'sojusz' ? 0 : Math.max(0, b.od + F.bazy.usun - stan.runda); if (cz) return zle(`Bazę możesz usunąć za ${tur(cz)}.`);
      stan.bazyL = l.filter(x => x !== b); odswiezBazy(stan); Z.zmienRelacje(stan, n, a.cel, -F.bazy.uraz); if (b.z !== 'sojusz') stan.narody[a.cel].casus[n] = stan.runda + 3;
      wpis(stan, `🏕️ ${N.nazwa} usuwa obcą bazę: ${naz(stan, a.cel)}.`, 'wazne', [n, a.cel]); return { ok: true, tekst: `Baza usunięta. Relacje −${F.bazy.uraz}.` };
    }
    return zle('Nieznane polecenie.');
  };
  // przegrany front, na którym walczyła tylko baza: przepada baza, a nie całe państwo
  Z.stracBaze = function (stan, w, zw, prz) {
    const b = (stan.bazyL || []).find(q => q.n === prz && q.k !== zw && sasiaduje(stan, q.k, zw, true)); if (!b || Z.styk(stan, zw, prz, true)) return false;
    if (Z.malyKraj(stan, b.k)) { const K = WP.kraj(stan, b.k); if (K.baza && K.baza.n === prz) delete K.baza; }
    stan.bazyL = stan.bazyL.filter(x => x !== b); w.postep = 0; delete w.o; odswiezBazy(stan);
    wpis(stan, `💥 ${naz(stan, zw)} zdobywa bazę (${naz(stan, b.k)}): ${naz(stan, prz)} traci punkt natarcia.`, 'wojna', [zw, prz]); return true;
  };
  Z.haki.koncesja.push((stan, n, cel, rodzaj) => { if (rodzaj === 'wojskowa' && Z.mocarstwo(stan, n)) postawBaze(stan, n, cel, 'ultimatum'); });

  // ---- Okupacja i partyzanci -----------------------------------------------------------------------------------------------------
  const odswiezOkupacje = stan => { for (const T of Object.values(stan.t)) if (T.ok && T.w === T.r) delete T.ok;   // ziemia wróciła do właściciela (także w starych zapisach)
    const l = Object.keys(stan.t).filter(t => stan.t[t].ok); if (l.length) stan.okL = l; else delete stan.okL; };
  const pracaOkupacji = (stan, n) => { for (const o of stan.narody[n].obiekty) { const T = stan.t[o.t]; if (T && T.ok && T.w === n) o.op = Math.round((1 - F.okupacja.praca * T.ok.op / 100) * (Z.zyskOkupacji ? Z.zyskOkupacji(stan, n, T, o) : 1) * 100) / 100; else if (T && T.r !== n && T.w === n && Z.zyskOkupacji && Z.zyskOkupacji(stan, n, T, o) !== 1) o.op = Z.zyskOkupacji(stan, n, T, o); else if (o.op !== undefined) delete o.op; } };
  Z.pracaOkupacji = pracaOkupacji; Z.odswiezOkupacje = odswiezOkupacje;
  Z.okupacje = (stan, n) => (stan.okL || []).filter(t => stan.t[t].w === n).map(t => Object.assign({ t }, stan.t[t].ok));
  Z.zmianaOporu = (stan, n, ok) => F.okupacja.rzady[ok.rz].opor + F.okupacja.zaloga[ok.z].opor + (Z.oporZPodatkow ? Z.oporZPodatkow(stan, n, ok) : 0);
  Z.haki.ziemia.push((stan, t, stary, nowy) => {
    const T = stan.t[t], w = Z.wojna(stan, stary, nowy); if (w) { delete w.o; w['w' + str(w, nowy)] = (w['w' + str(w, nowy)] || 0) + F.konferencja.ziemia; }
    delete T.ok; delete T.wc; delete T.wz; if (T.r !== nowy && Z.mocarstwo(stan, nowy)) { const u = ((stan.narody[nowy].okK || {})[T.r]) || {}; T.ok = { op: F.okupacja.start, rz: u.rz === undefined ? 1 : u.rz, z: u.z === undefined ? 1 : u.z, od: stan.runda }; armia(stan, nowy); }
    odswiezOkupacje(stan); pracaOkupacji(stan, nowy);
  });
  AKCJE.okupacja = function (stan, n, a) {
    const T = stan.t[a.t]; if (!T || T.w !== n || !T.ok) return zle('To nie jest okupowana ziemia.');
    if (a.rz !== undefined) { if (![0, 1, 2].includes(+a.rz)) return zle('Wybierz sposób rządzenia.'); T.ok.rz = +a.rz; }
    if (a.z !== undefined) { if (![0, 1, 2].includes(+a.z)) return zle('Wybierz załogę.'); T.ok.z = +a.z; }
    W.synchronizuj(stan, n);
    return { ok: true, tekst: `${Z.nazwaT(stan, a.t)}: rządy: ${F.okupacja.rzady[T.ok.rz].nazwa.toLowerCase()}, ${F.okupacja.zaloga[T.ok.z].nazwa.toLowerCase()}.` };
  };
  Z.haki.poparcie.push((stan, n, N, dodaj) => { if (stan.okL) { const l = Z.okupacje(stan, n).filter(x => x.rz === 2).length; if (l) dodaj('wyzysk na zajętych ziemiach', Math.max(-1, F.okupacja.rzady[2].poparcie * l)); } });
  function okupacjaTura(stan, n, N) {
    const O = F.okupacja, l = Z.okupacje(stan, n); if (!l.length) return;
    const teren = Z.armia(stan, n).gen.some(g => g.s === 'teren' && zdrowy(stan, g)) ? -2 - zeSztabu(stan, n, 'namiestnik') : -zeSztabu(stan, n, 'namiestnik'); let twarde = 0;
    for (const { t } of l) {
      const T = stan.t[t], ok = T.ok, op = ok.op; if (stan.runda > ok.od) ok.op = ogr(Math.round(op + Z.zmianaOporu(stan, n, ok) + teren), 0, 100); if (ok.rz === 2) twarde++;
      if (ok.op <= 0) { delete T.ok; raport(N, `🏳️ ${Z.nazwaT(stan, t)}: opór wygasł.`); continue; }
      if (ok.op >= O.powstanie && ok.z === 0 && stan.narody[T.r].zyje && !Z.zalezne(stan, n, T.r) && los(stan) < O.powstanieSzansa) {
        wpis(stan, `✊ Powstanie: ${Z.nazwaT(stan, t)} wraca do państwa ${naz(stan, T.r)}.`, 'wazne', [n, T.r]); W.zmienWlasciciela(stan, t, T.r); continue; }
      if (los(stan) < O.partyzanci * ok.op / 100) { const kw = zaokr(Math.max(0, N.skarb) * O.kasa); polegli(N, O.straty); N.skarb = zaokr(N.skarb - kw); raport(N, `💣 Partyzanci (${Z.nazwaT(stan, t)}): −2,5 tys. żołnierzy${kw >= 0.1 ? `, −${Z.kasa(kw)}` : ''}.`); }
    }
    if (twarde) for (const x of Z.scen(stan).grywalne) if (x !== n && stan.narody[x].zyje) Z.urazPodboju(stan, n, x, -O.rzady[2].relacje, stan.t[l[0].t].r);
    odswiezOkupacje(stan); pracaOkupacji(stan, n);
  }

  // ---- Konferencja pokojowa -------------------------------------------------------------------------------------------------------
  const ziemieDoWziecia = (stan, n, x) => { const l = Z.terytoriaNarodu(stan, x); if (l.length < 2) return []; const moje = new Set(Z.terytoriaNarodu(stan, n)); return l.filter(t => t !== stan.narody[x].stolica && Object.keys(Z.sasiedzi(stan, t)).some(y => moje.has(y))); };
  Z.WARUNKI = {
    kasa: { nazwa: 'Pieniądze od razu', ikona: '💰', cena: 25, opis: '25% skarbca pokonanego', zrob: (stan, n, x) => { const X = stan.narody[x], c = zaokr(Math.max(0, X.skarb) * 0.25); X.skarb = zaokr(X.skarb - c); stan.narody[n].skarb = zaokr(stan.narody[n].skarb + c); return `+${Z.kasa(c)}`; } },
    reparacje: { nazwa: 'Reparacje', ikona: '🧾', cena: 35, opis: () => `${Math.round(Z.ZASADY.przywilejProcent * 100)}% jego podatków przez ${tur(Z.ZASADY.przywilejTury)}`, zrob: (stan, n, x) => { stan.przywileje.push({ od: x, dla: n, do: stan.runda + Z.ZASADY.przywilejTury }); return 'reparacje co turę'; } },
    rozbrojenie: { nazwa: 'Rozbrojenie', ikona: '🕊️', cena: 45, wspolny: true, opis: 'pokonany traci 40% sprzętu i 20% żołnierzy', zrob: (stan, n, x) => { const X = stan.narody[x]; for (const [t, q] of Object.entries(X.sprzet || {})) W.dodajSprzet(X, t, -Math.floor(q * 0.4)); W.dodajUlamek(X, 'wojsko', -Z.zolnierze(X) * 0.2 / Z.DZIALY.wojsko.jedn.krok); return 'pokonany oddaje broń'; } },
    baza: { nazwa: 'Baza wojskowa', ikona: '🏕️', cena: 35, opis: 'stawiasz bazę w jego kraju', blad: (stan, n, x) => (Z.mocarstwo(stan, n) ? null : 'Bazy mają tylko mocarstwa.'), zrob: (stan, n, x) => { postawBaze(stan, n, x, 'traktat'); return 'baza stoi'; } },
    naukowcy: { nazwa: 'Naukowcy i plany', ikona: '🔬', cena: 30, wspolny: true, opis: 'jego naukowcy przechodzą do ciebie', zrob: (stan, n, x) => { const X = stan.narody[x], v = Math.min(0.5, Math.max(0, X.d.technologia)); W.dodajUlamek(X, 'technologia', -v); W.dodajUlamek(stan.narody[n], 'technologia', 0.5); return `+${Z.liczba(0.5 * Z.DZIALY.technologia.jedn.krok, 1)} tys. naukowców`; } },
    wplywy: { nazwa: 'Strefa wpływów', ikona: '🌐', cena: 30, wspolny: true, opis: 'połowa jego wpływów w trzech krajach', blad: (stan, n, x) => (Z.krajeZWplywem(stan, x).length ? null : 'Nie ma wpływów w innych krajach.'),
      zrob: (stan, n, x) => { const l = Z.krajeZWplywem(stan, x).sort((a, b) => Z.wplyw(stan, b, x) - Z.wplyw(stan, a, x)).slice(0, 3); for (const k of l) { const v = Z.wplyw(stan, k, x) / 2; WP.zmien(stan, k, x, -v); WP.zmien(stan, k, n, v); } return l.map(k => naz(stan, k)).join(', '); } },
    ziemia: { nazwa: 'Ziemia przy granicy', ikona: '🗺️', cena: 70, wiele: true, opis: 'jedno jego terytorium obok twojej ziemi (nie stolica)', blad: (stan, n, x) => (ziemieDoWziecia(stan, n, x).length ? null : 'Nie ma takiej ziemi.'), zrob: (stan, n, x, a) => { const l = ziemieDoWziecia(stan, n, x), t = l.includes(a.t) ? a.t : l[0]; W.zmienWlasciciela(stan, t, n); return Z.nazwaT(stan, t); } },
    satelita: { nazwa: 'Państwo zależne', ikona: '⛓️', cena: 140, wspolny: true, opis: 'zostaje twoim państwem satelickim', blad: (stan, n, x) => (Z.nietykalny(stan, x) ? 'Chronią go głowice jądrowe.' : Z.patron(stan, x) ? 'Ma już patrona.' : Z.patron(stan, n) ? 'Sam masz patrona.' : null), zrob: (stan, n, x) => { W.ustanowSatelite(stan, x, n); if (czlowiek(stan.narody[n]) && Z.poKapitulacji) Z.poKapitulacji(stan, n, x); return 'nowy satelita'; } }
  };
  Z.opisWarunku = W0 => (typeof W0.opis === 'function' ? W0.opis() : W0.opis);
  Z.ziemieDoWziecia = ziemieDoWziecia;
  Z.konferencje = stan => stan.konf || [];
  Z.konferencjaNarodu = (stan, n) => Z.konferencje(stan).find(k => k.ucz[n] !== undefined) || null;
  Z.cenaWarunku = (stan, k, n, co) => { const X = Z.WARUNKI[co]; return Math.round(X.cena * (co === 'satelita' && Z.malyKraj(stan, k.prz) ? 0.5 : 1) * (X.wiele ? 1 + 0.4 * k.wzieli.filter(x => x.n === n && x.co === co).length : 1)); };
  Z.bladWarunku = function (stan, k, n, co) {
    const X = Z.WARUNKI[co]; if (!X) return 'Nie ma takiego warunku.'; if (!stan.narody[k.prz].zyje) return 'To państwo już nie istnieje.';
    if (!X.wiele && k.wzieli.some(x => x.co === co && (X.wspolny || x.n === n))) return 'Już uzgodnione.';
    const b = X.blad && X.blad(stan, n, k.prz); if (b) return b;
    return k.ucz[n] < Z.cenaWarunku(stan, k, n, co) ? 'Za mało punktów.' : null;
  };
  // czy n może zażądać konferencji od państwa x (null = tak)
  Z.bladKonferencji = function (stan, n, x) {
    const K = F.konferencja; if (!Z.wWojnie(stan, n, x)) return 'Nie ma wojny.'; if (!Z.mocarstwo(stan, n)) return 'Konferencje zwołują tylko mocarstwa.';
    const w = Z.wynikWojny(stan, n, x), p = Z.wkladWojenny(stan, n, x);
    if (p < K.min) return `Za mały wkład w wojnę (${p} z ${K.min} punktów).`;
    return w.postep >= K.front || w.zajete > w.stracone ? null : `Potrzebna przewaga: front +${K.front} albo zajęta ziemia wroga.`;
  };
  W.NAZWY_PROP.konf = 'konferencji pokojowej';
  Z.haki.propozycja.konf = {
    blad: (stan, n, cel) => Z.bladKonferencji(stan, n, cel),
    przyjmij: (stan, p) => otworzKonferencje(stan, p.od, p.do),
    odmowa: (stan, p) => { wpis(stan, `${naz(stan, p.do)} nie zgadza się na konferencję pokojową (żądał: ${naz(stan, p.od)}).`, 'dyplomacja', [p.od, p.do]); },
    ocen: (stan, p) => {
      const w = Z.wynikWojny(stan, p.do, p.od); if (!w) return false; const sily = Z.silaNaFroncie(stan, p.do, p.od) / Math.max(0.001, Z.silaNaFroncie(stan, p.od, p.do));
      return w.postep <= -60 || (w.stracone > 0 && sily < 0.9) || (w.postep <= -30 && sily < 0.75) || (stan.narody[p.do].d.stabilnosc <= -2 && w.postep < 0) ? true : { zgoda: false, powod: 'chce walczyć dalej' }; },
    opis: (stan, p) => `żąda <b>konferencji pokojowej</b>: wojna się kończy, a zwycięzcy wybierają warunki (wkład: ${Z.wkladWojenny(stan, p.od, p.do)} pkt)`
  };
  AKCJE.konferencja = function (stan, n, a) {
    if (a.co === 'zadaj') return W.propozycja(stan, n, a.cel, { typ: 'konf' });
    const k = Z.konferencje(stan).find(x => x.ucz[n] !== undefined && (a.id === undefined || String(x.id) === String(a.id))); if (!k) return zle('Nie bierzesz udziału w konferencji.');
    if (a.co === 'koniec') { delete k.ucz[n]; zamknij(stan, k); return { ok: true, tekst: 'Kończysz rozmowy.' }; }
    if (a.co !== 'wybierz') return zle('Nieznane polecenie.');
    const b = Z.bladWarunku(stan, k, n, a.w); if (b) return zle(b);
    const X = Z.WARUNKI[a.w], c = Z.cenaWarunku(stan, k, n, a.w); k.ucz[n] -= c; k.wzieli.push({ n, co: a.w });
    const t = X.zrob(stan, n, k.prz, a); wpis(stan, `🕊️ Konferencja (${naz(stan, k.prz)}): ${naz(stan, n)} – ${X.nazwa.toLowerCase()} (${t}).`, 'wazne', [n, k.prz]);
    if (stan.narody[k.prz].zyje) W.synchronizuj(stan, k.prz); W.synchronizuj(stan, n); zamknij(stan, k);
    return { ok: true, tekst: `${X.nazwa}: ${t}.` };
  };
  // koniec, gdy nikt nie może już nic wybrać
  function zamknij(stan, k) {
    for (const n of Object.keys(k.ucz)) if (!stan.narody[n].zyje || !Object.keys(Z.WARUNKI).some(co => !Z.bladWarunku(stan, k, n, co))) delete k.ucz[n];
    if (Object.keys(k.ucz).length && stan.narody[k.prz].zyje) return;
    stan.konf = stan.konf.filter(x => x !== k); if (!stan.konf.length) delete stan.konf;
  }
  function otworzKonferencje(stan, n, prz) {
    const ucz = {}, kto = Z.wrogowie(stan, prz).filter(x => x === n || (Z.wSojuszu(stan, x, n) && Z.mocarstwo(stan, x) && Z.wkladWojenny(stan, x, prz) > 0));
    for (const x of kto) ucz[x] = Z.wkladWojenny(stan, x, prz);
    // wojna się kończy: wszyscy sojusznicy zwycięzcy zawierają pokój z pokonanym
    for (const x of Z.wrogowie(stan, prz)) if (x === n || Z.wSojuszu(stan, x, n)) { stan.wojny = stan.wojny.filter(w => !((w.a === x && w.b === prz) || (w.a === prz && w.b === x))); stan.relacje[W.klucz(x, prz)] = F.konferencja.relacje; }
    const k = { id: stan.nastepneId++, prz, ucz, start: Object.assign({}, ucz), wzieli: [], do: stan.runda + F.konferencja.czas }; stan.konf = (stan.konf || []).concat(k); if (stan.misja && stan.misja.n === prz) stan.misja.konf = stan.runda;   // wyzwania obronne liczą podpis
    wpis(stan, `🕊️ Konferencja pokojowa: ${naz(stan, prz)} przyjmuje warunki zwycięzców (${kto.map(x => `${naz(stan, x)} ${ucz[x]} pkt`).join(', ')}).`, 'wazne', kto.concat(prz));
    for (const x of kto) if (!czlowiek(stan.narody[x])) wybierzAI(stan, k, x);
    if (stan.konf && stan.konf.includes(k)) zamknij(stan, k); W.przeliczFronty(stan);
  }
  function wybierzAI(stan, k, n) {
    const kol = stan.narody[k.prz].agresja >= 0.15 ? ['satelita', 'rozbrojenie', 'ziemia', 'reparacje', 'baza', 'wplywy', 'naukowcy', 'kasa'] : ['satelita', 'ziemia', 'reparacje', 'wplywy', 'baza', 'naukowcy', 'kasa', 'rozbrojenie'];
    for (let i = 0; i < 8 && k.ucz[n] !== undefined; i++) { const co = kol.find(c => !Z.bladWarunku(stan, k, n, c)); if (!co) break; k.ucz[n] -= Z.cenaWarunku(stan, k, n, co); k.wzieli.push({ n, co }); const t = Z.WARUNKI[co].zrob(stan, n, k.prz, {}); wpis(stan, `🕊️ Konferencja (${naz(stan, k.prz)}): ${naz(stan, n)} – ${Z.WARUNKI[co].nazwa.toLowerCase()} (${t}).`, 'wazne', [n, k.prz]); if (!stan.narody[k.prz].zyje) break; }
    delete k.ucz[n]; W.synchronizuj(stan, n); if (stan.narody[k.prz].zyje) W.synchronizuj(stan, k.prz);
  }

  // ---- Co rundę i co turę ---------------------------------------------------------------------------------------------------------
  Z.haki.runda.push(stan => { odswiezBazy(stan); pogodaWojen(stan); for (const k of Z.konferencje(stan).slice()) if (k.do < stan.runda) { k.ucz = {}; zamknij(stan, k); } });
  Z.haki.wojna.push((stan, a, b) => {
    if ((stan.bazyL || []).length) odswiezBazy(stan);
    for (const [n, x] of [[a, b], [b, a]]) if (Z.mocarstwo(stan, n)) { const A = armia(stan, n); for (const g of A.gen) if (!g.w && A.gen.filter(y => y.w === x).length < F.generalowie.naWojne) g.w = x; }
  });
  Z.haki.upadek.push((stan, n) => { if (stan.bazyL) stan.bazyL = stan.bazyL.filter(b => b.n !== n && b.k !== n); for (const K of Object.values((stan.wp || { k: {} }).k)) if (K.baza && K.baza.n === n) delete K.baza; for (const k of Z.konferencje(stan).slice()) { delete k.ucz[n]; zamknij(stan, k); } delete stan.narody[n].woj; for (const t of stan.okL || []) if (stan.t[t].w === n) delete stan.t[t].ok; odswiezOkupacje(stan); });
  Z.haki.tura.push((stan, n, N) => {
    if (!Z.mocarstwo(stan, n)) return;
    const A = armia(stan, n), D = F.doswiadczenie, wr = Z.wrogowie(stan, n), G = F.generalowie;
    // nowi rekruci rozcieńczają doświadczenie
    const zol = Z.zolnierze(N); if (A.zol > 0 && zol > A.zol * 1.02) A.dosw = (A.dosw * A.zol + Z.doswiadczenieRekrutow(stan, n) * (zol - A.zol)) / zol; A.zol = Math.round(zol);   // nowi żołnierze przychodzą z tym, czego nauczyły ich licea i uczelnie
    A.dosw = ogr(Math.round((A.dosw + (wr.length ? D.wojna * Math.min(D.wojny, wr.length) * (1 + perk(N, 'doswiadczenie') + zeSztabu(stan, n, 'szkoleniowiec')) : -D.spadek)) * 10) / 10, 0, 100);
    if (A.cwR !== stan.runda - 1 && !wr.length) A.wysz = Math.max(Math.min(A.wysz, Math.round((Z.premiaSzkolWojska ? Z.premiaSzkolWojska(stan, n) : 0) * F.wyszkolenie.dno)), Math.round((A.wysz - F.wyszkolenie.spadek) * 10) / 10, 0);
    for (const g of A.gen) {
      if (g.ran && zdrowy(stan, g)) delete g.ran;
      if (g.w && !wr.includes(g.w)) g.w = null; if (!g.w || !zdrowy(stan, g)) continue;
      g.d++; if (g.p < 3 && g.d >= G.prog[g.p]) { g.p++; raport(N, `🎖️ ${Z.GENERALOWIE[g.s].nazwa}: awans na poziom ${g.p}.`); }
      if (los(stan) < G.rana) { g.ran = stan.runda + G.ranny; raport(N, `🏥 ${Z.GENERALOWIE[g.s].nazwa}: ranny, wraca za ${tur(G.ranny)}.`); }
    }
    if (A.konw) { for (const x of Object.keys(A.konw)) if (A.konw[x] < stan.runda) delete A.konw[x]; if (!Object.keys(A.konw).length) delete A.konw; }
    if (!A.kandR || stan.runda - A.kandR >= G.co) kandydaci(stan, n);
    okupacjaTura(stan, n, N);
    const k = Z.konferencjaNarodu(stan, n); if (k) { if (czlowiek(N)) raport(N, `🕊️ Konferencja pokojowa (${naz(stan, k.prz)}): masz ${k.ucz[n]} punktów do wydania.`); else { wybierzAI(stan, k, n); zamknij(stan, k); } }
  });
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody && s.t) { odswiezBazy(s); odswiezOkupacje(s); } return s; }; }

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const wr = Z.wrogowie(stan, n), A = Z.armia(stan, n), k = Z.konferencjaNarodu(stan, n);
    if (k) dodaj({ id: 'konf', w: 96, t: `Konferencja pokojowa: wybierz warunki dla państwa ${naz(stan, k.prz)}.`, okno: 'dowodztwo:konferencja', wazne: true });
    for (const x of wr) { if (!Z.bladKonferencji(stan, n, x)) dodaj({ id: 'konfz' + x, w: 70, t: `Wygrywasz z państwem ${naz(stan, x)}. Możesz zażądać konferencji pokojowej.`, okno: 'dowodztwo:konferencja' }); const z = Z.zaopatrzenieFrontu(stan, n, x).v; if (z < 70) dodaj({ id: 'zaop' + x, w: 66, t: `Słabe zaopatrzenie frontu (${naz(stan, x)}): ${z}%. Wyślij konwoje.`, okno: 'dowodztwo:fronty' }); }
    // generałowie: wolne miejsca i ktoś, na kogo stać skarbiec
    if (Z.mocarstwo(stan, n) && A.gen.length < F.generalowie.max && (A.kand || []).some(g => Z.kosztGenerala(stan, n, g) <= N.skarb)) dodaj({ id: 'gen', w: wr.length && !A.gen.length ? 62 : 56, t: wr.length && !A.gen.length ? 'Prowadzisz wojnę bez generała. Mianuj dowódcę.' : `Generałowie: ${A.gen.length} z ${F.generalowie.max}. Możesz mianować następnego.`, okno: 'dowodztwo:generalowie', wazne: true });
    const op = Z.okupacje(stan, n).filter(x => Z.zmianaOporu(stan, n, x) > 0).length; if (op) dodaj({ id: 'okup', w: 60, t: 'Na zajętej ziemi rośnie opór. Zostaw tam załogę.', okno: 'dowodztwo:okupacja' });
    if (!wr.length && stan.runda > 5 && A.wysz < 20 && N.skarb > 40) dodaj({ id: 'cwicz', w: 24, t: 'Wojsko jest słabo wyszkolone. Zorganizuj ćwiczenia.', okno: 'dowodztwo:armia' });
  });

  // ---- Komputer ----------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const gust = (stan, n, k) => A0.gust(stan, n, 'wo' + k);
    AI.dowodzenie = function (stan, n, N) {
      if (!Z.mocarstwo(stan, n)) return;
      const A = armia(stan, n), wr = Z.wrogowie(stan, n), stac = (c, r = 1) => N.skarb >= c * r + 6;
      // generałowie: na wojnie od razu, w pokoju jeden z nadwyżki
      const morze = wr.some(x => Z.rodzajFrontu(stan, n, x) === 'morze'), cena = g => ({ szturm: 5, pancerny: 4, obrona: 4, lotnik: 3, teren: 3, logistyk: morze ? 4 : 1, admiral: morze ? 6 : 0, oblezenie: 3.5, desant: morze ? 6 : 0, kontratak: 3, strateg: 3.5, medyk: 2.5, szkoleniowiec: 2.5, namiestnik: Z.okupacje(stan, n).length ? 4 : 0 }[g.s] * g.p);
      if (A.kand && A.kand.length && A.gen.length < (wr.length ? Math.min(F.generalowie.max, 2 + wr.length) : stan.runda > 6 ? 1 : 0)) { const i = A.kand.map((g, j) => [j, cena(g)]).sort((a, b) => b[1] - a[1])[0]; if (i[1] > 2 && stac(Z.kosztGenerala(stan, n, A.kand[i[0]]), wr.length ? 1.2 : 2.5)) Z.akcja(stan, n, { typ: 'general', co: 'mianuj', i: i[0] }); }
      A.gen.forEach((g, i) => { if (!g.w) { const x = wr.find(y => A.gen.filter(q => q.w === y).length < F.generalowie.naWojne); if (x) Z.akcja(stan, n, { typ: 'general', co: 'przydziel', i, cel: x }); } });
      // ćwiczenia w pokoju: bojowe państwa ćwiczą więcej
      if (!wr.length && stan.runda > 3 && A.wysz < 30 + 50 * gust(stan, n, 'cw')) { const z = Z.sojusznicyTraktatowi(stan, n).find(x => Z.mocarstwo(stan, x)), co = z ? 'wspolne' : N.skarb > 70 ? 'duze' : 'male', k = Z.kosztCwiczen(stan, n, co); if (stac(k.pieniadze, 3) && N.sur.ropa >= k.sur.ropa + 4) Z.akcja(stan, n, { typ: 'cwiczenia', co, z }); }
      for (const x of wr) {
        if (!Z.wWojnie(stan, n, x)) continue;
        if (!Z.bladKonferencji(stan, n, x) && los(stan) < 0.45) { Z.akcja(stan, n, { typ: 'konferencja', co: 'zadaj', cel: x }); if (!Z.wWojnie(stan, n, x)) continue; }
        // silniejszy skupia wojska na kierunku, na którym jest najdalej; słabszy wzmacnia ten, który się sypie
        const p = Z.kierunkiFrontu(stan, n, x), r = Z.silaNatarcia(stan, n, x) / Math.max(0.001, Z.silaObrony(stan, x, n)), zyw = [0, 1, 2].filter(i => Math.abs(p[i]) < 100);
        if (zyw.length === 3 && (stan.runda + Math.floor(gust(stan, n, 'ki') * 10)) % 3 === 0) { const i = zyw.sort((a, b) => (r >= 1 ? p[b] - p[a] : p[a] - p[b]) || gust(stan, n, 'k' + a) - gust(stan, n, 'k' + b))[0]; Z.akcja(stan, n, { typ: 'kierunki', cel: x, p: [0, 1, 2].map(j => (j === i ? 50 : 0) || (j === (i + 1) % 3 ? 30 : 20)) }); }
        const z = Z.zaopatrzenieFrontu(stan, n, x), k = Z.kosztKonwoju(stan, n); if (z.v <= 78 && stac(k.pieniadze, 2) && N.sur.paliwo >= k.sur.paliwo) Z.akcja(stan, n, { typ: 'konwojFrontu', cel: x });
      }
      // załogi na zajętych ziemiach
      for (const o of Z.okupacje(stan, n)) { const z = o.op > 70 ? 2 : 1, rz = o.op > 60 ? 0 : o.op < 25 && gust(stan, n, 'rz') < 0.3 ? 2 : 1; if (z !== o.z || rz !== o.rz) Z.akcja(stan, n, { typ: 'okupacja', t: o.t, z, rz }); }
      // baza u sojuszniczego mocarstwa i usuwanie narzuconych baz
      if (stan.runda > 6 && N.skarb > 90 && los(stan) < 0.05) { const x = Z.sojusznicyTraktatowi(stan, n).find(y => !Z.haki.propozycja.bazaSoj.blad(stan, n, y) && Z.relacja(stan, n, y) >= F.bazy.relacje); if (x) Z.akcja(stan, n, { typ: 'baza', co: 'popros', cel: x }); }
      for (const b of (stan.bazyL || []).filter(q => q.k === n && q.z !== 'sojusz' && stan.runda - q.od >= F.bazy.usun)) if (!wr.length && Z.silaWojska(stan, n) > Z.silaWojska(stan, b.n) * 0.9 && los(stan) < 0.15) { Z.akcja(stan, n, { typ: 'baza', co: 'usun', cel: b.n }); break; }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
