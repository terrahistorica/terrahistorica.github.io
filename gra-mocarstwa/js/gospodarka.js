// ============================================================================
//  MOCARSTWA – gospodarka świata i kraju: światowe ceny surowców, stal i paliwo, żywność, prąd, inflacja, giełda
//  Liczby: ZASADY.finanse w js/logika.js. Okno: js/okno-gospodarki.js. Objaśnienia: js/opisy.js.
//  Stan państwa (tylko mocarstwa): N.go = { siec: prąd z dawnej sieci (GW), rola: żywność z rolnictwa na turę, prad: 0–1 moc budynków,
//    inf: inflacja, k: o ile drożej przez inflację, st: stopy procentowe (0–2), stR: tura zmiany, dr: skutek dodruku, drR: tura dodruku, susza: do tury, h: historia }
//  Stan świata: stan.ceny (surowiec → mnożnik), stan.cenyO (zwykły popyt), stan.cenyH (historia), stan.wstrz (skoki cen),
//    stan.gielda = { k: { państwo: kurs }, u: { państwo: { kto: % } }, h: { państwo: [cena] }, r: { 'kto|państwo': [tura, ile] } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, F = Z.ZASADY.finanse, { AKCJE, zaokr, ogr, wpis, dodajSurowiec, zmienRelacje = Z.zmienRelacje } = W;
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  const naz = (stan, n) => stan.narody[n].nazwa, perk = (N, k) => Z.perk(N, k);
  // własny ciąg losowań – nie zmienia reszty gry
  function los(stan) {
    let t = (stan.losGo = ((stan.losGo === undefined ? (stan.ziarno || 1) ^ 0x2C1B3C6D : stan.losGo) + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].go && stan.narody[n].zyje);

  // żyzność ziemi mocarstw: 0 jałowa, 1 słaba, 2 dobra, 3 żyzna (przybliżenie; brak wpisu = dobra) – mnoży plony farm
  Z.ZYZNOSC = {
    2026: { USA: 3, UKR: 3, BRA: 3, ARG: 3, FRA: 3, CAN: 3, RUS: 3, AUS: 2, GBR: 1, JPN: 1, KOR: 1, IRN: 1, EGY: 1, CHE: 1, ISR: 1, SAU: 0, ARE: 0 },
    1936: { 2: 3, 365: 3, 140: 3, 160: 3, 220: 3, 20: 3, 900: 2, 200: 1, 740: 1, 630: 1, 651: 1, 225: 1, 670: 0 },
    1914: { 2: 3, 365: 3, 140: 3, 160: 3, 220: 3, 20: 3, 300: 3, 360: 3, 900: 2, 200: 1, 740: 1, 630: 1, 211: 1 },
    1945: { 2: 3, 365: 3, 140: 3, 160: 3, 220: 3, 20: 3, 900: 2, 200: 1, 740: 1, 630: 1, 651: 1, 225: 1, 670: 0 },
    1962: { 2: 3, 365: 3, 140: 3, 160: 3, 220: 3, 20: 3, 900: 2, 200: 1, 740: 1, 630: 1, 651: 1, 732: 1, 666: 1, 265: 1, 670: 0 }
  };
  Z.zyznosc = (stan, n) => { const x = (Z.ZYZNOSC[Z.daneScen(stan)] || {})[n]; return x === undefined ? 2 : x; };

  // ---- Żywność --------------------------------------------------------------------------------------------------------------
  Z.suszaTrwa = (stan, n) => { const g = stan.narody[n].go; return g && g.susza >= stan.runda ? g.susza - stan.runda + 1 : 0; };
  // plony na turę: { rola, farmy, razem } – rolnictwo z początku gry (razy ziemie, które zostały) i farmy
  Z.plonyKraju = function (stan, n) {
    const N = stan.narody[n], g = N.go;
    if (!g) return { rola: 0, farmy: 0, razem: 0 };
    const m = (Z.suszaTrwa(stan, n) ? F.rola.susza : 1) * (1 + perk(N, 'farmy')) * (stan.kl ? Z.wplywKlimatu(stan).plony : 1);
    const rola = g.rola * (g.ziemie === undefined ? 1 : g.ziemie) * m, farmy = Z.mocBudynkow(stan, n, 'farma') * F.rola.farma * F.rola.zyznosc[Z.zyznosc(stan, n)] * m;
    return { rola, farmy, razem: rola + farmy };
  };
  Z.plony = (stan, n) => Z.plonyKraju(stan, n).razem;

  // ---- Huta i rafineria ----------------------------------------------------------------------------------------------------
  // z = ile zabierają przy pełnej pracy, na = ile dadzą towaru (mniej, gdy brakuje surowca); wyd = wydobycie na turę, jeśli już policzone
  const ZERO = { z: {}, na: {} }, ZAKLADY = Object.keys(F.przerob);
  Z.przerob = function (stan, n, wyd) {
    const N = stan.narody[n];
    if (!ZAKLADY.some(t => N.bud[t])) return ZERO;
    const w = { z: {}, na: {} };
    for (const [typ, P] of Object.entries(F.przerob)) {
      const m = Z.mocBudynkow(stan, n, typ);
      if (!(m > 0)) continue;
      let cz = 1;
      for (const [s, q] of Object.entries(P.z)) { w.z[s] = (w.z[s] || 0) + q * m; if (wyd) cz = Math.min(cz, (N.sur[s] + (wyd[s] || 0) + Z.zKontraktow(stan, n, s)) / (q * m)); }
      const pt = 1 + Z.premiaTowaru(stan, n, typ);   // ciepło z atomu, stacja towarowa
      for (const [s, q] of Object.entries(P.na)) w.na[s] = (w.na[s] || 0) + q * m * Math.max(0, cz) * pt;
    }
    return w;
  };
  // początek tury: surowce z magazynu → towar; to, co miasta i wojsko zużyją w tej turze, zostaje
  Z.przerobTure = function (stan, n) {
    const N = stan.narody[n];
    if (!ZAKLADY.some(t => N.bud[t])) return;
    const zz = Z.zuzycie(stan, n), cyw = zz.cyw, brak = [];
    for (const [typ, P] of Object.entries(F.przerob)) {
      const m = Z.mocBudynkow(stan, n, typ);
      if (!(m > 0)) continue;
      let cz = 1;
      for (const [s, q] of Object.entries(P.z)) cz = Math.min(cz, Math.max(0, N.sur[s] - Math.ceil((cyw[s] || 0) + (zz.woj[s] || 0))) / (q * m));
      if (cz < 0.5) brak.push(Z.BUDYNKI[typ].nazwa.toLowerCase());
      if (!(cz > 0)) continue;
      for (const [s, q] of Object.entries(P.z)) Z.pobierz(N, s, q * m * cz);
      const pt = 1 + Z.premiaTowaru(stan, n, typ);
      for (const [s, q] of Object.entries(P.na)) {
        const razem = Math.round(((N.urobek[s] || 0) + q * m * cz * pt) * 10000) / 10000, pelne = Math.floor(razem + 1e-9);
        N.urobek[s] = Math.max(0, Math.round((razem - pelne) * 10000) / 10000);
        if (pelne > 0) dodajSurowiec(stan, n, s, pelne);
      }
    }
    if (brak.length) raport(N, `🏭 Za mało surowców: ${brak.join(' i ')} prawie stoi.`);
  };
  // wojna bez paliwa: brakującą część wojsko zastępuje zwykłą ropą (więcej); woj = zużycie wojska (zmieniane)
  Z.ropaZaPaliwo = function (stan, n, woj) {
    const N = stan.narody[n];
    if (!(woj.paliwo > 0) || N.sur.paliwo >= woj.paliwo) return;
    const brak = woj.paliwo - N.sur.paliwo, ropa = Math.min(N.sur.ropa, brak * F.ropaZaPaliwo);
    if (!(ropa > 0)) return;
    woj.paliwo = Math.max(0, woj.paliwo - ropa / F.ropaZaPaliwo); woj.ropa = (woj.ropa || 0) + ropa;
    if (woj.paliwo < 0.01) delete woj.paliwo;
    raport(N, `⛽ Brak paliwa: wojsko pali zwykłą ropę (${Z.ilosc('ropa', Math.round(ropa * 10) / 10)}).`);
  };
  // działania wojenne i operacje wojska: paliwo zamiast ropy
  for (const O of Object.values(Z.ATAKI).concat(Object.values(Z.SPECJALNE))) if (O.sur && O.sur.ropa) { O.sur = Object.assign({}, O.sur, { paliwo: O.sur.ropa }); delete O.sur.ropa; }

  // ---- Prąd -------------------------------------------------------------------------------------------------------------------
  // podbity kraj wnosi własną sieć: T.siec = tyle prądu, ile brały zdobyte tam budynki i miasta (bez zdobytych elektrowni); stan.siecT = lista takich ziem
  const siecPodbita = (stan, n) => (stan.siecT || []).reduce((a, t) => a + (stan.t[t].w === n ? stan.t[t].siec || 0 : 0), 0);
  function zapiszSiec(stan, t, n) {
    const T = stan.t[t], N = stan.narody[n], P = F.prad; let v = 0;
    if (T.r !== n && Z.mocarstwo(stan, n)) { for (const o of N.obiekty) if (o.t === t) { if (P.bierze[o.typ]) v += P.bierze[o.typ] * P.poziom[o.poz || 1] * (o.fuz ? 2 : 1); else if (P.daje[o.typ]) v -= P.daje[o.typ] * (Z.ZASADY.rozbudowa.zyski[o.poz || 1] || 1); } for (const m of Z.miasta(stan, n)) if (m.t === t) v += m.lud / 1000 * P.miasto; }
    v = Math.round(v * 100) / 100; const l = (stan.siecT || []).filter(x => x !== t); if (v > 0) { T.siec = v; l.push(t); } else delete T.siec; if (l.length) stan.siecT = l; else delete stan.siecT;
  }
  Z.haki.ziemia.push((stan, t, stary, nowy) => zapiszSiec(stan, t, nowy));
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.t && s.narody && s.siecT === undefined) for (const [t, T] of Object.entries(s.t)) if (T.w !== T.r && s.narody[T.w] && Z.mocarstwo(s, T.w)) zapiszSiec(s, t, T.w); return s; }; }
  // { bierze, daje, wsk (0–1), kto: [{ co, v }] zużycie, skad: [{ co, v }] źródła }
  Z.pradKraju = function (stan, n) {
    const N = stan.narody[n], P = F.prad, kto = {}, skad = [];
    let bierze = 0, daje = N.go ? N.go.siec : 0;
    for (const o of N.obiekty) { const b = P.bierze[o.typ]; if (!b || o.wl || Z.nieDziala(N, o)) continue; const v = b * P.poziom[o.poz || 1] * (o.fuz ? 2 : 1); kto[o.typ] = (kto[o.typ] || 0) + v; bierze += v; }
    const lud = Z.miasta(stan, n).reduce((a, m) => a + (m.okr ? 0 : m.lud), 0) / 1000 * P.miasto;
    bierze += lud;
    if (N.go) skad.push({ co: 'dawna sieć', v: N.go.siec });
    const zp = siecPodbita(stan, n); if (zp) { skad.push({ co: 'sieć podbitych ziem', v: zp }); daje += zp; }
    for (const [typ, q] of Object.entries(P.daje)) {
      if (!N.bud[typ]) continue;
      const v = (typ === 'atomowa' ? Z.mocAtomu(N) : Z.mocBudynkow(stan, n, typ)) * q * (typ === 'wiatrak' || typ === 'panele' ? 1 + perk(N, 'oze') : 1) * (1 + perk(N, 'prad'));
      if (v > 0) { skad.push({ co: Z.BUDYNKI[typ].nazwa.toLowerCase(), v }); daje += v; }
    }
    const l = Object.entries(kto).map(([typ, v]) => ({ co: Z.BUDYNKI[typ].nazwa.toLowerCase(), v })).concat({ co: 'miasta', v: lud }).sort((a, b) => b.v - a.v);
    return { bierze, daje, wsk: bierze > daje + 1e-9 ? ogr(daje / bierze, P.min, 1) : 1, kto: l, skad };
  };
  // sprzedaż nadwyżki prądu z własnych elektrowni (dawna sieć się nie liczy): { gw, ile (pieniądze na turę) }
  Z.eksportPradu = function (stan, n) {
    const N = stan.narody[n], E = F.prad.eksport; if (!N.go || !Z.mocarstwo(stan, n)) return { gw: 0, ile: 0, atom: 0 };
    const p = Z.pradKraju(stan, n), gw = Math.max(0, Math.min(p.daje - p.bierze, p.daje - N.go.siec - siecPodbita(stan, n), p.bierze * E.max));
    const at = Z.eksportAtomu(N);   // elektrownie atomowe pracujące na eksport (js/atom.js)
    return { gw: gw + at.gw, ile: Math.round((gw * E.cena + at.ile) * 100) / 100, atom: at.ile };
  };
  Z.haki.dochod.push((stan, n) => (stan.narody[n].go || {}).eksp || 0);
  Z.przeliczPrad = function (stan, n) {
    const N = stan.narody[n]; if (!N.go) return;
    // pierwsza tura: sieć ma zapas także dla firm z wylosowanej karty bonusów
    if (stan.runda <= 1) { const p = Z.pradKraju(stan, n); if (p.daje < p.bierze * F.prad.start) N.go.siec = Math.round((N.go.siec + p.bierze * F.prad.start - p.daje) * 10 + 0.5) / 10; }
    N.go.prad = Math.round(Z.pradKraju(stan, n).wsk * 1000) / 1000;
    const e = Z.eksportPradu(stan, n).ile; if (e) N.go.eksp = e; else delete N.go.eksp;   // dochód ze sprzedaży prądu
  };

  // ---- Inflacja ----------------------------------------------------------------------------------------------------------------
  // średnia cena świata surowców, które kraj zużywa (1 = zwykła)
  Z.sredniaCena = function (stan, n) {
    let a = 0, b = 0;
    for (const [s, q] of Object.entries(Z.zuzycie(stan, n).razem)) if (Z.SUROWCE[s]) { const w = q * Z.SUROWCE[s].cena; a += w * Z.cenaSwiata(stan, s); b += w; }
    return b > 0 ? a / b : 1;
  };
  Z.skladnikiInflacji = function (stan, n) {
    const N = stan.narody[n], g = N.go, I = F.inflacja, l = [];
    if (!g) return l;
    const dodaj = (opis, v) => { if (Math.abs(v) >= 0.05) l.push({ opis, v: Math.round(v * 10) / 10 }); };
    dodaj('zwykła', I.baza);
    dodaj('ceny świata', (Z.sredniaCena(stan, n) - 1) * I.ceny);
    if (Z.wrogowie(stan, n).length) dodaj('wojna', I.wojna);
    if (N.gw) dodaj('gospodarka wojenna', I.gw);
    if (g.prad < 1) dodaj('brak prądu', (1 - g.prad) * I.prad);
    if (N.braki && N.braki >= stan.runda - 1) dodaj('braki surowców', I.braki);
    if (N.kr) {
      dodaj(N.kr.p ? 'wysokie podatki' : 'niskie podatki', I.podatki[N.kr.p]);
      dodaj('wydatki budżetu', Object.values(N.kr.b).reduce((a, p) => a + I.budzet[p], 0));
    }
    dodaj(g.st ? 'wysokie stopy' : 'niskie stopy', I.stopy[g.st].v);
    dodaj('dodruk pieniędzy', g.dr || 0);
    return l;
  };
  Z.celInflacji = (stan, n) => ogr(Z.skladnikiInflacji(stan, n).reduce((a, x) => a + x.v, 0), 0, F.inflacja.max);
  const kosztInflacji = g => Math.round(Math.max(0, g.inf - F.inflacja.bez) * 10) / 1000;
  Z.haki.poparcie.push((stan, n, N, dodaj) => { const I = F.inflacja; if (N.go && N.go.inf > I.gniew) dodaj('inflacja', -(N.go.inf - I.gniew) / I.poparcie); });
  Z.haki.mnoznikPodatkow.push((stan, n) => { const g = stan.narody[n].go; return g ? F.inflacja.stopy[g.st].podatki : 0; });
  Z.kwotaDodruku = (stan, n) => zaokr(Math.max(0, Z.podatki(stan, n).netto) * F.inflacja.dodruk.kwota);
  Z.czekaStopy = (stan, n) => { const g = stan.narody[n].go; return g && g.stR ? Math.max(0, g.stR + F.inflacja.co - stan.runda) : 0; };
  Z.czekaDodruk = (stan, n) => { const g = stan.narody[n].go; return g && g.drR ? Math.max(0, g.drR + F.inflacja.dodruk.przerwa - stan.runda) : 0; };
  AKCJE.finanse = function (stan, n, a, N) {
    const g = N.go, zle = blad => ({ ok: false, blad });
    if (!g) return zle('To państwo nie ma własnego banku centralnego.');
    if (a.co === 'stopy') {
      const p = +a.p; if (![0, 1, 2].includes(p) || p === g.st) return zle('Wybierz inne stopy procentowe.');
      const t = Z.czekaStopy(stan, n); if (t) return zle(`Stopy można zmienić za ${tur(t)}.`);
      g.st = p; g.stR = stan.runda; return { ok: true, tekst: `Stopy procentowe: ${['niskie', 'zwykłe', 'wysokie'][p]}.` };
    }
    if (a.co === 'dodruk') {
      const t = Z.czekaDodruk(stan, n); if (t) return zle(`Następny dodruk za ${tur(t)}.`);
      const c = Z.kwotaDodruku(stan, n); if (!(c > 0)) return zle('Nie ma czego dodrukować.');
      N.skarb = zaokr(N.skarb + c); g.dr = (g.dr || 0) + F.inflacja.dodruk.v; g.drR = stan.runda;
      return { ok: true, tekst: `Dodruk: +${Z.kasa(c)}. Inflacja wzrośnie.` };
    }
    return zle('Nieznane polecenie.');
  };

  // ---- Giełda --------------------------------------------------------------------------------------------------------------------
  const Gi = F.gielda, gielda = stan => stan.gielda || (stan.gielda = { k: {}, u: {}, h: {}, r: {} });
  // PKB z początku tury świata (gielda.p) – ceny udziałów nie skaczą w trakcie tury
  const pkb = (stan, n) => { const p = (stan.gielda || {}).p; return p && p[n] !== undefined ? p[n] : Math.max(0, Z.pkbBudynkow(stan, n)); };
  Z.kursGieldy = (stan, n) => ((stan.gielda || {}).k || {})[n] || 1;
  Z.cenaAkcji = (stan, n) => Math.max(0.1, zaokr(pkb(stan, n) * Gi.cena * Z.kursGieldy(stan, n), 100));   // 1% udziałów (×10 mln $)
  Z.udzial = (stan, kto, n) => (((stan.gielda || {}).u || {})[n] || {})[kto] || 0;
  Z.sprzedaneUdzialy = (stan, n) => Object.values(((stan.gielda || {}).u || {})[n] || {}).reduce((a, b) => a + b, 0);
  Z.spolki = stan => mocarstwa(stan);
  // moje udziały: [{ cel, ile (%), wartosc, dywidenda, wojna }]
  Z.portfel = function (stan, n) {
    const u = (stan.gielda || {}).u, l = [];
    if (u) for (const [cel, x] of Object.entries(u)) if (x[n] > 0 && stan.narody[cel] && stan.narody[cel].zyje) { const wojna = Z.wWojnie(stan, n, cel); l.push({ cel, ile: x[n], wartosc: Z.zyskAkcji(stan, cel, x[n]), dywidenda: wojna ? 0 : zaokr(x[n] * pkb(stan, cel) * Gi.dywidenda, 100), wojna }); }
    return l;
  };
  Z.dywidendaZ1 = (stan, n) => zaokr(pkb(stan, n) * Gi.dywidenda, 100);
  Z.dywidendy = (stan, n) => (stan.gielda ? zaokr(Z.portfel(stan, n).reduce((a, x) => a + x.dywidenda, 0), 100) : 0);
  Z.haki.dochod.push((stan, n) => (stan.gielda && stan.narody[n].go ? Z.dywidendy(stan, n) : 0));
  Z.kupioneWTurze = (stan, n, cel) => { const x = ((stan.gielda || {}).r || {})[n + '|' + cel]; return x && x[0] === stan.runda ? x[1] : 0; };
  // powód, dla którego nie da się kupić / sprzedać „ile” procent (null = można)
  Z.bladAkcji = function (stan, n, co, cel, ile) {
    const N = stan.narody[n], C = stan.narody[cel];
    if (!N.go || !C || !C.go || !C.zyje) return 'Na giełdzie są tylko mocarstwa.';
    if (cel === n) return 'Nie kupuje się udziałów we własnym państwie.';
    if (!(ile >= 1) || ile % 1) return 'Podaj liczbę udziałów.';
    if (Z.wWojnie(stan, n, cel)) return 'Trwa wojna: udziały są zamrożone.';
    if (co === 'sprzedaj') return Z.udzial(stan, n, cel) < ile ? 'Nie masz tylu udziałów.' : null;
    if (Z.sankcje(stan, cel, n)) return 'Sankcje: to państwo nie sprzedaje ci udziałów.';
    if (Z.udzial(stan, n, cel) + ile > Gi.naPanstwo) return `Najwyżej ${Gi.naPanstwo}% jednego państwa.`;
    if (Z.sprzedaneUdzialy(stan, cel) + ile > Gi.razem) return 'Nie ma już tylu udziałów na sprzedaż.';
    if (Z.kupioneWTurze(stan, n, cel) + ile > Gi.naTure) return `Najwyżej ${Gi.naTure}% jednego państwa na turę.`;
    return N.skarb < Z.kosztAkcji(stan, cel, ile) ? 'Za mało pieniędzy.' : null;
  };
  // duże zlecenie samo zmienia kurs (Gi.ruch za każdy procent): płaci się średni kurs z całego zlecenia
  Z.kosztAkcji = (stan, cel, ile) => zaokr(ile * Z.cenaAkcji(stan, cel) * (1 + Gi.ruch * ile / 2) * (1 + Gi.prowizja), 100);
  Z.zyskAkcji = (stan, cel, ile) => zaokr(ile * Z.cenaAkcji(stan, cel) * (1 - Gi.ruch * ile / 2) * (1 - Gi.prowizja), 100);
  AKCJE.gielda = function (stan, n, a, N) {
    const ile = Math.floor(+a.ile), co = a.co === 'sprzedaj' ? 'sprzedaj' : 'kup', b = Z.bladAkcji(stan, n, co, a.cel, ile);
    if (b) return { ok: false, blad: b };
    const g = gielda(stan), u = g.u[a.cel] = g.u[a.cel] || {}, k = Z.kursGieldy(stan, a.cel);
    if (co === 'kup') {
      const c = Z.kosztAkcji(stan, a.cel, ile);
      N.skarb = zaokr(N.skarb - c); u[n] = (u[n] || 0) + ile; g.r[n + '|' + a.cel] = [stan.runda, Z.kupioneWTurze(stan, n, a.cel) + ile];
      g.k[a.cel] = ogr(Math.round(k * (1 + Gi.ruch * ile) * 1000) / 1000, Gi.min, Gi.max);
      return { ok: true, tekst: `Kupiono ${ile}% udziałów: ${naz(stan, a.cel)} (${Z.kasa(c)}).` };
    }
    const z = Z.zyskAkcji(stan, a.cel, ile);
    N.skarb = zaokr(N.skarb + z); u[n] -= ile; if (!(u[n] > 0)) delete u[n];
    g.k[a.cel] = ogr(Math.round(k * (1 - Gi.ruch * ile) * 1000) / 1000, Gi.min, Gi.max);
    return { ok: true, tekst: `Sprzedano ${ile}% udziałów: ${naz(stan, a.cel)} (+${Z.kasa(z)}).` };
  };
  Z.haki.wojna.push((stan, a, b) => { if (stan.gielda) for (const n of [a, b]) if (stan.narody[n] && stan.narody[n].go) stan.gielda.k[n] = ogr(Math.round(Z.kursGieldy(stan, n) * (1 - Gi.wojna) * 1000) / 1000, Gi.min, Gi.max); });
  Z.haki.upadek.push((stan, n) => {
    const g = stan.gielda;
    if (g) { for (const kto of Object.keys(g.u[n] || {})) if (stan.narody[kto].zyje) stan.narody[kto].raport.push(`📉 Giełda: ${naz(stan, n)} upada, twoje udziały przepadły.`); delete g.u[n]; delete g.k[n]; delete g.h[n]; if (g.p) delete g.p[n]; for (const u of Object.values(g.u)) delete u[n]; }
    delete stan.narody[n].go;
  });

  // ---- Co rundę: ceny świata i kursy --------------------------------------------------------------------------------------------
  function cenySwiata(stan) {
    const C = F.ceny, podaz = Z.swiat(stan).sumaWyd, popyt = {};
    for (const n of mocarstwa(stan)) for (const [s, q] of Object.entries(Z.zuzycie(stan, n).razem)) popyt[s] = (popyt[s] || 0) + q;
    for (const k of stan.kontrakty || []) popyt[k.s] = (popyt[k.s] || 0) + k.ile * 0.5;
    const O = stan.cenyO = stan.cenyO || {}, H = stan.cenyH = stan.cenyH || {}, ceny = stan.ceny = stan.ceny || {};
    stan.wstrz = (stan.wstrz || []).filter(x => x.do >= stan.runda);
    if (stan.runda > 2 && los(stan) < C.wstrzas) {
      const l = Object.keys(Z.SUROWCE).filter(s => !Z.SUROWCE[s].spec && !stan.wstrz.some(x => x.s === s)), s = l[Math.floor(los(stan) * l.length)], v = C.wstrzasIle[0] + los(stan) * (C.wstrzasIle[1] - C.wstrzasIle[0]), plus = los(stan) < 0.6;
      stan.wstrz.push({ s, v: Math.round((plus ? v : -v) * 100) / 100, do: stan.runda + C.wstrzasTury - 1 });
      wpis(stan, `${plus ? '📈' : '📉'} Świat: ${Z.SUROWCE[s].nazwa.toLowerCase()} ${plus ? 'drożeje' : 'tanieje'} nawet o ${Math.round(v * 100)}% (${C.wstrzasTury} tury).`, 'info', mocarstwa(stan));
    }
    for (const s of Object.keys(Z.SUROWCE)) {
      if (Z.SUROWCE[s].spec) continue;   // surowce specjalne mają stałą cenę (js/materialy.js)
      if (O[s] === undefined) O[s] = { p: (podaz[s] || 0) + 5 };   // p = podaż na początku gry, o = zwykły stosunek popytu do podaży
      const r = ((popyt[s] || 0) + O[s].p) / ((podaz[s] || 0) + O[s].p);
      O[s].o = Math.round((O[s].o === undefined ? r : O[s].o + (r - O[s].o) * C.odniesienie) * 10000) / 10000;
      const w = stan.wstrz.filter(x => x.s === s).reduce((a, x) => a + x.v, 0), nac = Z.naciskCeny ? Z.naciskCeny(stan, s) : 0;
      // broń naftowa działa ponad zwykłymi granicami ceny: bez tego przy cenie leżącej na dolnej granicy nie byłoby jej widać
      const min = C.min + Math.min(0, nac), max = C.max + Math.max(0, nac), cel = ogr(ogr(1 + C.sila * (r / O[s].o - 1) + w, C.min, C.max) + nac, min, max), teraz = ceny[s] || 1, krok = C.krok * (w || nac ? 2 : 1);
      ceny[s] = ogr(Math.round((teraz + ogr(cel - teraz, -krok, krok) + (los(stan) - 0.5) * C.szum) * 1000) / 1000, Math.min(min, teraz), Math.max(max, teraz));
      H[s] = (H[s] || [1]).concat(ceny[s]).slice(-C.historia);
    }
  }
  function kursy(stan) {
    const g = gielda(stan), l = mocarstwa(stan);
    g.p = Object.fromEntries(l.map(n => [n, zaokr(Math.max(0, Z.pkbBudynkow(stan, n)))]));
    for (const n of l) {
      const k = Z.kursGieldy(stan, n), wojna = Z.wrogowie(stan, n).length ? 0.02 : 0;
      g.k[n] = ogr(Math.round((k + (1 - k) * Gi.powrot + (los(stan) - 0.5) * Gi.szum - wojna - (stan.kryzys ? Gi.kryzys : 0)) * 1000) / 1000, Gi.min, Gi.max);
      g.h[n] = (g.h[n] || []).concat(Z.cenaAkcji(stan, n)).slice(-Gi.historia);
    }
    for (const k of Object.keys(g.r)) if (g.r[k][0] < stan.runda) delete g.r[k];
  }
  Z.haki.runda.push(stan => { cenySwiata(stan); kursy(stan); });

  // ---- Początek tury państwa: inflacja, prąd, żywność ----
  Z.haki.tura.push((stan, n, N) => {
    if (!N.go) { if (Z.mocarstwo(stan, n)) nowaGospodarka(stan, n); else return; }
    const g = N.go, I = F.inflacja, przed = g.prad;
    g.ziemie = Math.round(Math.min(1, Z.ziemie(stan, n)) * 1000) / 1000;
    if (g.dr) { g.dr = Math.max(0, g.dr - I.dodruk.spadek); if (!g.dr) delete g.dr; }
    const r = Z.celInflacji(stan, n) - g.inf;
    if (stan.runda > 1) g.inf = Math.round((g.inf + Math.sign(r) * Math.min(Math.abs(r), I.krok)) * 10) / 10;
    g.k = kosztInflacji(g); g.h = (g.h || []).concat(g.inf).slice(-12);
    Z.przeliczPrad(stan, n);
    if (g.prad < 1) raport(N, `🔌 Brakuje prądu: budynki pracują z mocą ${Math.round(g.prad * 100)}%.`); else if (przed < 1) raport(N, '🔌 Prądu znowu wystarcza.');
    if (g.inf >= I.gniew && g.inf - I.gniew < I.krok && r > 0) raport(N, `💹 Inflacja ${Z.liczba(g.inf, 1)}%: wszystko drożeje, a poparcie spada.`);
    const d = Z.dywidendy(stan, n); if (d > 0) raport(N, `📈 Giełda: dywidendy ${Z.kasa(d)} na turę.`);
  });

  // ---- Nowa gra i stare zapisy ----
  function nowaGospodarka(stan, n) {
    const N = stan.narody[n], g = N.go = { siec: 0, rola: 0, prad: 1, inf: F.inflacja.baza, k: 0, st: 1 };
    const lud = Z.miasta(stan, n).reduce((a, m) => a + m.lud, 0) / 1000;
    g.rola = Math.round(lud * F.rola.zuzycie * 100) / 100;
    g.siec = Math.round(Z.pradKraju(stan, n).bierze * F.prad.zapas * 10) / 10;
    // stary zapis: elektrownie, które już stoją, liczą się od razu
    const p = Z.pradKraju(stan, n); if (p.daje > p.bierze * F.prad.zapas) g.siec = Math.max(1, Math.round((g.siec - (p.daje - p.bierze * F.prad.zapas)) * 10) / 10);
    return g;
  }
  const uzupelnij = stan => { for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje && !stan.narody[n].go && Z.mocarstwo(stan, n)) nowaGospodarka(stan, n); return stan; };
  { const nowaGra = Z.nowaGra, dostosuj = Z.dostosujZapis;
    Z.nowaGra = ust => { const s = nowaGra(ust), l = mocne(s), bierze = l.map(n => Z.pradKraju(s, n).bierze), srednio = bierze.reduce((a, x) => a + x, 0) / (l.length || 1), lud = l.length ? Math.max(...l.map(n => Z.miasta(s, n).reduce((a, m) => a + m.lud, 0))) / 1000 : 0;
      uzupelnij(s);
      // równy start: wszyscy mają tyle samo prądu z sieci i tyle samo plonów (kto wylosował więcej firm, ma prąd także dla nich)
      l.forEach((n, i) => { s.narody[n].go.siec = Math.round(Math.max(srednio * F.prad.zapas, bierze[i] * F.prad.start) * 10) / 10; s.narody[n].go.rola = Math.round(lud * F.rola.zuzycie * 100) / 100; });
      return s; };
    Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody) uzupelnij(s); return s; }; }
  function mocne(stan) { return Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n)); }

  // ---- Polityka i gospodarka: ustawy, żądania partii ----
  Object.assign(Z.SKUTKI, { oze: ['prąd z wiatru i słońca', '%', 1], farmy: ['plony', '%', 1] });
  Z.USTAWY.oze.mod.oze = 0.25; Z.USTAWY.wies.mod.farmy = 0.2;
  Z.ZADANIA_RZADU.push((stan, n, p, dodaj) => {
    const st = stan.narody[n].kr.zadS || 1;
    if ((p === 'cl' || p === 'sl') && !Z.blokadaAtomu(stan, n, 'wiatrak') && Z.najlepszeMiasto(stan, n, 'wiatrak', true)) dodaj({ t: 'bud', b: 'wiatrak', cel: Z.liczbaBudynkow(stan, n, 'wiatrak', true) + (st >= 3 ? 3 : 2) });
  });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const g = N.go; if (!g) return;
    const p = Z.pradKraju(stan, n);
    if (g.prad < 1) dodaj({ id: 'prad', w: 84, t: `Brakuje prądu: budynki pracują z mocą ${Math.round(g.prad * 100)}%. Postaw elektrownię albo wiatraki.`, okno: 'gospodarka:prad', wazne: g.prad < 0.9 });
    else if (p.daje < p.bierze * 1.05) dodaj({ id: 'pradmalo', w: 44, t: 'Zapas prądu się kończy. Następne budynki mogą pracować słabiej.', okno: 'gospodarka:prad' });
    if (g.inf >= F.inflacja.gniew + 1) dodaj({ id: 'inf', w: 58 + g.inf, t: `Inflacja ${Z.liczba(g.inf, 1)}%. Podnieś stopy procentowe albo ogranicz wydatki.`, okno: 'gospodarka:przeglad' });
    const zyw = Z.plony(stan, n) + Z.zKontraktow(stan, n, 'zywnosc') - (Z.zuzycie(stan, n).cyw.zywnosc || 0);
    if (zyw < -0.3) dodaj({ id: 'farma', w: 47, t: 'Kraj zjada więcej, niż rodzi ziemia. Postaw farmę albo podpisz kontrakt na żywność.', okno: 'gospodarka:prad' });
  });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    const gust = (stan, n, k) => A.gust(stan, n, 'go' + k);
    AI.gospodarka = function (stan, n, N) {
      const g = N.go; if (!g) return;
      const wojna = Z.wrogowie(stan, n).length > 0;
      const stac = (typ, zapas) => { const k = Z.kosztBudowy(stan, n, typ, 'budowa'), zuz = zuzycie(); return N.skarb >= k.pieniadze * zapas + 8 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0)); };
      let zz = null; const zuzycie = () => zz || (zz = Z.zuzycie(stan, n).razem);
      const buduj = (typ, zapas) => !Z.blokadaAtomu(stan, n, typ) && !(Z.BUDYNKI[typ].max && Z.liczbaBudynkow(stan, n, typ, true) >= Z.BUDYNKI[typ].max) && stac(typ, zapas) && Z.akcja(stan, n, { typ: 'buduj', budynek: typ, tryb: 'budowa' }).ok;
      const wBudowie = l => N.budowy.some(b => l.includes(b.typ)) || N.czeka.some(b => l.includes(b.typ));
      // prąd: zawsze trochę zapasu
      const zrodla = ['elektrownia', 'wiatrak', 'panele'], p = Z.pradKraju(stan, n);
      if (p.daje < p.bierze * (wojna ? 1.05 : 1.15) && (p.wsk < 1 || !wBudowie(zrodla))) {
        const ile = t => F.prad.daje[t] * Z.ZASADY.rozbudowa.zyski[1], cena = t => Z.kosztBudowy(stan, n, t, 'budowa').pieniadze / ile(t);
        zrodla.filter(t => !Z.blokadaAtomu(stan, n, t)).sort((a, b) => cena(a) - cena(b)).some(t => buduj(t, p.daje < p.bierze ? 1 : 1.3));
      }
      // żywność: farma, gdy rodzi się mniej, niż kraj zjada
      const zyw = Z.plony(stan, n) - (zuzycie().zywnosc || 0);
      if (zyw < -0.4 && !Z.suszaTrwa(stan, n) && Z.zyznosc(stan, n) > 0 && !wBudowie(['farma'])) buduj('farma', 1.2);
      // huta dla czołgów i okrętów, rafineria na wojnę
      if (!wojna && !wBudowie(['huta', 'rafineria']) && N.budowy.length < 3) {
        if (!N.bud.huta && (N.bud.zaklPancerne || N.bud.stoczniaWoj) && gust(stan, n, 'huta') < 0.7) buduj('huta', 1.8);
        else if (!N.bud.rafineria && Z.stopienZloza(stan, n, 'ropa') > 0 && stan.runda > 6 && gust(stan, n, 'raf') < 0.5) buduj('rafineria', 2);
      }
      // stopy procentowe i dodruk
      if (!Z.czekaStopy(stan, n)) { const cel = g.inf >= F.inflacja.gniew + 1 ? 2 : g.inf <= 2.5 && Z.celInflacji(stan, n) <= 3 && gust(stan, n, 'st') < 0.35 ? 0 : g.inf < 5 || g.st === 0 ? 1 : g.st; if (cel !== g.st) Z.akcja(stan, n, { typ: 'finanse', co: 'stopy', p: cel }); }
      if (wojna && N.skarb < 5 && g.inf < 8 && !Z.czekaDodruk(stan, n)) Z.akcja(stan, n, { typ: 'finanse', co: 'dodruk' });
      // giełda: sprzedaje przy pustej kasie albo drogim kursie, kupuje tanio z nadwyżki
      const mam = stan.gielda ? Z.portfel(stan, n).filter(x => !x.wojna) : [];
      if (mam.length && (N.skarb < 3 || (wojna && N.skarb < 20))) { const x = mam.sort((a, b) => b.wartosc - a.wartosc)[0]; Z.akcja(stan, n, { typ: 'gielda', co: 'sprzedaj', cel: x.cel, ile: Math.min(x.ile, 5) }); }
      else if (!wojna && stan.runda > 3 && N.skarb > 30 && gust(stan, n, 'gie' + stan.runda) < 0.25) {
        const c = mocarstwa(stan).filter(x => x !== n && Z.relacja(stan, n, x) > -30 && !Z.bladAkcji(stan, n, 'kup', x, 2)).sort((a, b) => Z.kursGieldy(stan, a) - Z.kursGieldy(stan, b))[0];
        if (c && Z.kosztAkcji(stan, c, 2) < N.skarb * 0.15) Z.akcja(stan, n, { typ: 'gielda', co: 'kup', cel: c, ile: 2 });
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
