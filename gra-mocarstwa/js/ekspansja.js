// ============================================================================
//  MOCARSTWA – ekspansja: sektory, wyprawy, placówki, kontrola akwenów, zdobywanie cudzych placówek
//  Spis obszarów i sektorów: js/ekspansja-dane.js. Okno: js/okno-ekspansji.js, mapa: js/mapa-ekspansja.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks = { v: numer zmiany, s: { sektor: { p: { mocarstwo: [poziom 1–3, od tury] }, blok: do tury (impas) } },
//          wyp: [{ id, n, s, co: 'wyprawa' | 'placowka', za }], inc: [{ id, s, a (żąda), b (ma ustąpić), st, ruch, do }], odkr: { sektor: pierwszy odkrywca } }
//        N.eks = { odk: { sektor: 1 | 2 (2 = złoże: pierwsza placówka taniej) }, zad: { sektor: tura ostatniego żądania }, des: tura desantu }
//  Kolejne części (Arktyka, oceany, kosmos…) dopisują się do list w Z.EKS.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, los, doplata, perk } = W;
  const E = Z.ZASADY.ekspansja = {
    od: 5, naraz: 5, miejsc: 4,
    // placówka: moc korzyści i ceny (×10 mln $) kolejnych poziomów, czas budowy w turach
    moc: [0, 0.5, 1, 1.8], koszt: [0, 10, 14, 22], tury: [0, 2, 2, 3], wzrost: 0.015,
    inni: 0.4,   // kto jest w sektorze, ale w nim nie prowadzi, dostaje taką część korzyści
    wyprawa: { koszt: 6, tury: 2, wypadek: 0.18, zloze: 0.3, rabat: 0.5, odkrywca: 0.15 },
    // akwen: prowadzący płaci mniej za dostawy morskie, inni trochę więcej; cło od każdego obcego mocarstwa na szlakach akwenu
    akwen: { taniej: 0.12, drozej: 0.03, clo: 0.005, cloMax: 0.04, front: 0.16, wplywy: 0.2, zwiad: 0.08, szlak: 0.12 },
    odkup: { mnoznik: 2.2, relacje: 5 },
    desant: { koszt: 9, paliwo: 2, obrona: [0, 0.8, 1.05, 1.4], straty: 0.35 },
    zadanie: { od: 4, koszt: 6, podbicie: 9, podbicia: 3, czas: 2, przerwa: 8, relacje: 8, wojna: 12, impas: 5, casus: 4, poparcie: 0.4 }
  };
  // Każdy obszar ma własną cenę i tempo zwrotu (Z.OBSZARY[o].eko). S.cel = ile sektor ma dawać na turę na poziomie 2 (×10 mln $).
  // Zwykłe surowce są skalowane do części „sur” tej kwoty, resztę po odjęciu podatków wypłaca stały dochód kor.kasa (rośnie z cenami placówek). Surowce specjalne są ponad to.
  for (const S of Object.values(Z.SEKTORY)) {
    const kor = S.kor, eko = Z.OBSZARY[S.o].eko, zwykle = Object.keys(kor.sur || {}).filter(s => !Z.SUROWCE[s].spec), wart = () => zwykle.reduce((a, s) => a + kor.sur[s] * Z.SUROWCE[s].cena, 0);
    S.cel = Math.round(((S.tylkoWyprawa ? 0 : E.koszt[1] + E.koszt[2]) + (S.wyprawa ? E.wyprawa.koszt : 0)) * S.koszt / eko.zwrot * 100) / 100;
    if (zwykle.length && eko.sur) { const m = S.cel * eko.sur / wart(); for (const s of zwykle) kor.sur[s] = Math.max(0.05, Math.round(kor.sur[s] * m * 100) / 100); }
    const brak = Math.round((S.cel - wart() - 60 * ((kor.mod || {}).podatki || 0)) * 10) / 10; if (brak > 0) kor.kasa = brak;
  }
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  // dostep(stan, n, id, S, co) → powód odmowy; ceny(stan, n, id, S, co) → mnożnik; moc(stan, n, id, S) → mnożnik korzyści; korzysci(stan, n, dodaj);
  // obok(stan, n, id) → true, gdy państwo może żądać wycofania z sektora bez własnej placówki; spokoj(stan, id, S) → true, gdy traktat wyklucza tu spory i desanty; akcje[co](stan, n, a, N) → dodatkowe działania; limit(stan, n) → dodatkowe działania naraz; koniecWyprawy / nowaPlacowka(stan, n, id, S); runda(stan, mocarstwa); ryzyko(stan, n, id, S) → mnożnik ryzyka wypadku; poZmianie(stan, id, S) po każdej zmianie placówek
  const X = Z.EKS = { dostep: [], ceny: [], moc: [], korzysci: [], limit: [], akcje: {}, koniecWyprawy: [], nowaPlacowka: [], runda: [], ryzyko: [], ocena: [], silaAkwenu: [], spokoj: [], obok: [], poZmianie: [] };
  // zdolność państwa działająca w tym sektorze (Kanada, Indonezja, Pakistan): { cena, sur, bud } albo pusty obiekt
  X.zdolnosc = (stan, n, S) => { const F = Z.zd(stan, n).eks; return F && ((F.obszary || []).includes(S.o) || (F.znak && S[F.znak])) ? F : {}; };
  X.ceny.push((stan, n, id, S) => X.zdolnosc(stan, n, S).cena || 1);
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const ek = stan => stan.eks || (stan.eks = { v: 0, s: {}, wyp: [], inc: [], odkr: {} });
  const moje = N => N.eks || (N.eks = { odk: {} });
  Object.assign(X, { ek, moje, mocarstwa, tur });

  // ---- Co jest w tym scenariuszu -----------------------------------------------------------------------------------------------
  const pamSek = {}, wLatach = (S, rok) => rok >= (S.od || 0) && rok <= (S.dopoki || 9999);
  function spis(stan) {
    if (pamSek[stan.scenariusz]) return pamSek[stan.scenariusz];
    const rok = Z.scen(stan).rok, l = Object.keys(Z.SEKTORY).filter(id => { const S = Z.SEKTORY[id], O = Z.OBSZARY[S.o]; return O && wLatach(O, rok) && wLatach(S, rok) && (!S.kraj || S.kraj.some(k => Z.scen(stan).narody[k])); });
    return (pamSek[stan.scenariusz] = { l, zbior: new Set(l), obszary: Object.keys(Z.OBSZARY).filter(o => l.some(id => Z.SEKTORY[id].o === o)) });
  }
  Z.sektory = (stan, o) => (o ? spis(stan).l.filter(id => Z.SEKTORY[id].o === o) : spis(stan).l);
  Z.obszary = stan => spis(stan).obszary;
  Z.jestSektor = (stan, id) => spis(stan).zbior.has(id);

  // ---- Placówki i prowadzący ------------------------------------------------------------------------------------------------------
  // [{ n, poz, od }] od najsilniejszej; przy równych poziomach prowadzi ten, kto zdobył go wcześniej
  Z.placowkiSektora = (stan, id) => { const s = ((stan.eks || {}).s || {})[id]; return s ? Object.entries(s.p).map(([n, [poz, od]]) => ({ n, poz, od })).sort((a, b) => b.poz - a.poz || a.od - b.od || (a.n < b.n ? -1 : 1)) : []; };
  Z.poziomPlacowki = (stan, n, id) => { const s = ((stan.eks || {}).s || {})[id]; return s && s.p[n] ? s.p[n][0] : 0; };
  Z.impas = (stan, id) => { const s = ((stan.eks || {}).s || {})[id]; return s && s.blok > stan.runda ? s.blok - stan.runda : 0; };
  Z.prowadzi = (stan, id) => { const l = Z.placowkiSektora(stan, id); return l.length ? l[0].n : null; };
  Z.placowkiEkspansji = (stan, n) => (stan.eks ? spis(stan).l.filter(id => Z.poziomPlacowki(stan, n, id)) : []);

  // liczone raz na zmianę: kto rządzi akwenami i co kto ma z ekspansji
  const pamiec = new WeakMap();
  function pam(stan) {
    let p = pamiec.get(stan); const v = (stan.eks || {}).v || 0;
    if (!p || p.v !== v || p.r !== stan.runda) pamiec.set(stan, p = { v, r: stan.runda, akw: null, kor: {} });
    return p;
  }
  // siła mocarstw w akwenie: poziomy baz na wyspach, porty (js/ekspansja-pola.js) i patrole floty
  Z.silaWAkwenie = function (stan, akw) {
    const w = {};
    for (const id of spis(stan).l) { const S = Z.SEKTORY[id]; if (S.akw !== akw || !S.jeden) continue; for (const x of Z.placowkiSektora(stan, id)) w[x.n] = (w[x.n] || 0) + x.poz; }
    for (const f of X.silaAkwenu) f(stan, akw, (n, ile) => { w[n] = (w[n] || 0) + ile; });
    return Object.entries(w).map(([n, ile]) => ({ n, ile: Math.round(ile * 100) / 100 })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1));
  };
  Z.kontrolaAkwenu = function (stan, akw) {
    if (!stan.eks) return null;
    const p = pam(stan);
    if (!p.akw) { p.akw = {}; for (const a of Object.keys(Z.AKWENY)) { const l = Z.silaWAkwenie(stan, a); p.akw[a] = l.length && l[0].ile >= 1 && (l.length < 2 || l[0].ile > l[1].ile) ? l[0].n : null; } }
    return p.akw[akw];
  };
  Z.akwenyNarodu = (stan, n) => Object.keys(Z.AKWENY).filter(a => Z.kontrolaAkwenu(stan, a) === n);
  Z.akwenSzlaku = szlak => Object.keys(Z.AKWENY).find(a => Z.AKWENY[a].szlaki.includes(szlak)) || null;
  // odległość w stopniach (dość dokładna do zasięgów akwenów)
  const odl = Z.odlegloscSt = (a, b) => { const r = Math.PI / 180, x = Math.sin(a[0] * r) * Math.sin(b[0] * r) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.cos((a[1] - b[1]) * r); return Math.acos(ogr(x, -1, 1)) / r; };
  const pamKraje = {};
  Z.krajeAkwenu = function (stan, akw) {   // państwa, których stolica leży w zasięgu akwenu i które mają morze
    const k = stan.scenariusz + '|' + akw;
    if (!pamKraje[k]) { const sc = Z.scen(stan), A = Z.AKWENY[akw]; pamKraje[k] = Object.keys(sc.narody).filter(n => sc.terytoria[sc.narody[n].stolica] && odl(sc.terytoria[sc.narody[n].stolica].s, A.s) <= A.r); }
    return pamKraje[k];
  };
  // akweny, które obejmują to państwo
  const pamAkw = {}; Z.akwenyKraju = (stan, n) => { const k = stan.scenariusz + '|' + n; return pamAkw[k] || (pamAkw[k] = Object.keys(Z.AKWENY).filter(a => Z.krajeAkwenu(stan, a).includes(n))); };
  Z.kontrolujeOkolice = (stan, n, cel) => !!stan.eks && Z.akwenyKraju(stan, cel).some(a => Z.kontrolaAkwenu(stan, a) === n);

  // ---- Korzyści -------------------------------------------------------------------------------------------------------------------
  Z.mocPoziomu = (stan, n, id, p) => E.moc[p] * X.moc.reduce((a, f) => a * f(stan, n, id, Z.SEKTORY[id]), 1);   // korzyści na podanym poziomie, razem z premiami
  Z.mocSektora = (stan, n, id) => (Z.impas(stan, id) ? 0 : Z.mocPoziomu(stan, n, id, Z.poziomPlacowki(stan, n, id)));
  // po ilu turach zwróci się następny poziom placówki: pieniądze, podatki i wszystkie surowce razem (null = nie przynosi dochodu)
  Z.turZwrotu = function (stan, n, id) {
    const S = Z.SEKTORY[id], p = Z.poziomPlacowki(stan, n, id); if (S.tylkoWyprawa || p >= 3) return null; const l = Z.placowkiSektora(stan, id), pierwszy = !l.length || l[0].n === n || p + 1 > l[0].poz;
    const m = (Z.mocPoziomu(stan, n, id, p + 1) - Z.mocPoziomu(stan, n, id, p)) * (pierwszy ? 1 : Z.czescInnych(S)), ms = m * (X.zdolnosc(stan, n, S).sur || 1), sur = Object.fromEntries(Object.entries((S.kor || {}).sur || {}).map(([s, q]) => [s, q * ms]));
    const zysk = Z.kasaEkspansji((S.kor.kasa || 0) * m, Z.wartoscZwyklych(sur), Z.mnoznikCenBroni(stan, n)) + Object.entries(sur).reduce((a, [s, q]) => a + q * Z.SUROWCE[s].cena, 0) + ((S.kor.mod || {}).podatki || 0) * m * Math.max(0, Z.podatki(stan, n).netto);
    return zysk > 0 ? Math.max(1, Math.round(Z.cenaEkspansji(stan, n, id, 'placowka') / zysk)) : null;
  };
  Z.czescInnych = S => (S.stala ? 1 : S.lowisko && E.oceany ? E.oceany.lowisko.inni : E.inni);
  // { mod: skutki w kraju, sur: surowce na turę, sek: [prowadzone sektory] }
  Z.korzysciEkspansji = function (stan, n) {
    if (!stan.eks) return { mod: {}, sur: {}, sek: [], kasa: 0 };
    const p = pam(stan);
    if (!p.kor[n]) {
      const w = p.kor[n] = { mod: {}, sur: {}, sek: [], kasa: 0, zw: 0 }, dod = (o, k, v) => { o[k] = (o[k] || 0) + v; };
      const dodaj = (kor, m = 1, ms = m) => { for (const [k, v] of Object.entries(kor.mod || {})) dod(w.mod, k, v * m); for (const [s, q] of Object.entries(kor.sur || {})) { dod(w.sur, s, q * ms); if (!Z.SUROWCE[s].spec) w.zw += q * ms * Z.SUROWCE[s].cena; } w.kasa += (kor.kasa || 0) * m; };
      for (const id of spis(stan).l) if (Z.poziomPlacowki(stan, n, id)) { const S = Z.SEKTORY[id], pierwszy = Z.prowadzi(stan, id) === n, m = Z.mocSektora(stan, n, id) * (pierwszy ? 1 : Z.czescInnych(S)); if (pierwszy) w.sek.push(id); if (m) dodaj(S.kor || {}, m, m * (X.zdolnosc(stan, n, S).sur || 1)); }
      for (const f of X.korzysci) f(stan, n, dodaj);
      for (const o of [w.mod, w.sur]) for (const k of Object.keys(o)) { o[k] = Math.round(o[k] * 10000) / 10000; if (!o[k]) delete o[k]; }
    }
    return p.kor[n];
  };
  // Ceny placówek rosną z dochodami państwa, a ilość surowców nie: różnicę dopłaca dochód, żeby każde miejsce zwracało się tak samo szybko przez całą grę
  Z.kasaEkspansji = (kasa, zwykle, mn) => kasa * mn + zwykle * (mn - 1);
  Z.wartoscZwyklych = sur => Object.entries(sur || {}).reduce((a, [s, q]) => a + (Z.SUROWCE[s].spec ? 0 : q * Z.SUROWCE[s].cena), 0);
  let licze = false;   // mnożnik cen sam pyta o podatki: przy tym zagnieżdżonym pytaniu dochód z ekspansji nie jest potrzebny
  Z.dochodEkspansji = function (stan, n) {
    if (licze || !stan.eks || !Z.mocarstwo(stan, n)) return 0;
    const k = Z.korzysciEkspansji(stan, n); if (!k.kasa && !k.zw) return 0;
    licze = true; try { return zaokr(Z.kasaEkspansji(k.kasa, k.zw, Z.mnoznikCenBroni(stan, n))); } finally { licze = false; }
  };
  Z.haki.dochod.push(Z.dochodEkspansji);
  Z.haki.kraj.push((stan, n, dodaj) => { const k = Z.korzysciEkspansji(stan, n); if (Object.keys(k.mod).length) dodaj('ekspansja', {}, k.mod); });
  Z.haki.wydobycie.push((stan, n, w) => { if (stan.eks) for (const [s, q] of Object.entries(Z.korzysciEkspansji(stan, n).sur)) w[s] = zaokr((w[s] || 0) + q, 100); });
  // po każdej zmianie przeliczyć państwa, których dotyczyła
  function odswiez(stan, kto) { for (const n of new Set(kto)) if (n && stan.narody[n] && stan.narody[n].zyje && stan.narody[n].kr) { Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); } }
  function zmien(stan, id, fn) {
    const S = Z.SEKTORY[id], byl = Z.prowadzi(stan, id), kto = Z.placowkiSektora(stan, id).map(x => x.n), ab = S.akw ? Z.kontrolaAkwenu(stan, S.akw) : null;
    fn(ek(stan).s[id] = ek(stan).s[id] || { p: {} });
    if (!Object.keys(stan.eks.s[id].p).length && !stan.eks.s[id].blok) delete stan.eks.s[id];
    for (const f of X.poZmianie) f(stan, id, S);
    stan.eks.v++;
    const ap = S.akw ? Z.kontrolaAkwenu(stan, S.akw) : null, jest = Z.prowadzi(stan, id);
    if (ab !== ap && ap) wpis(stan, `⚓ ${naz(stan, ap)} przejmuje kontrolę: ${Z.AKWENY[S.akw].nazwa}.`, 'wazne', [ab, ap].filter(Boolean).concat(Z.silaWAkwenie(stan, S.akw).map(x => x.n)));
    odswiez(stan, kto.concat(byl, jest, ab, ap));
    return { byl, jest };
  }
  X.zmien = zmien; X.odswiez = odswiez; X.wolneRece = (stan, a, b) => wolneRece(stan, a, b);

  // ---- Ile działań naraz, ceny, warunki ------------------------------------------------------------------------------------------------
  Z.techEkspansji = stan => Z.drzewko(stan).gospodarka.l[4];   // ta technologia daje trzecie działanie naraz
  Z.limitEkspansji = (stan, n) => E.naraz + (Z.znaTech(stan, n, Z.techEkspansji(stan).id) || Z.placowkiEkspansji(stan, n).some(id => Z.SEKTORY[id].badania && Z.poziomPlacowki(stan, n, id) >= 2) ? 1 : 0) + X.limit.reduce((a, f) => a + f(stan, n), 0);
  Z.trwaEkspansja = (stan, n) => (stan.eks ? stan.eks.wyp.filter(w => w.n === n) : []);
  X.wolneMiejsca = (stan, id) => Math.max(0, (Z.SEKTORY[id].miejsc || E.miejsc) - Z.placowkiSektora(stan, id).length);
  Z.odkryty = (stan, n, id) => !Z.SEKTORY[id].wyprawa || !!((stan.narody[n].eks || {}).odk || {})[id] || Z.poziomPlacowki(stan, n, id) > 0;
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * doplata(stan.narody[n]));   // doplata zawiera już poziom trudności
  X.cena = cena;
  Z.cenaEkspansji = function (stan, n, id, co) {
    const S = Z.SEKTORY[id], poz = Z.poziomPlacowki(stan, n, id), odk = ((stan.narody[n].eks || {}).odk || {})[id];
    const b = co === 'wyprawa' ? E.wyprawa.koszt : E.koszt[Math.min(3, poz + 1)] * (odk === 2 && !poz ? E.wyprawa.rabat : 1) * (((stan.eks || {}).odkr || {})[id] === n ? 1 - E.wyprawa.odkrywca : 1);
    return zaokr((Z.materialyPlacowki ? Z.materialyPlacowki(stan, n, id, co).doplata : 0) + cena(stan, n, b * (S.koszt || 1) * (1 + E.wzrost * Z.placowkiEkspansji(stan, n).length) * (1 - ogr(perk(stan.narody[n], 'eksCena'), -0.3, 0.45)) * X.ceny.reduce((a, f) => a * f(stan, n, id, S, co), 1)));   // + dopłata za brakujące materiały (js/ekspansja-swiat.js)
  };
  Z.turyEkspansji = (stan, n, id, co) => (co === 'wyprawa' ? E.wyprawa.tury : E.tury[Math.min(3, Z.poziomPlacowki(stan, n, id) + 1)]);
  Z.nastepneDzialanie = (stan, n, id) => (Z.odkryty(stan, n, id) ? 'placowka' : 'wyprawa');
  // dlaczego nie można (null = można); bezPieniedzy pomija koszt i limit działań
  Z.bladEkspansji = function (stan, n, id, co, bezPieniedzy) {
    const S = Z.SEKTORY[id], N = stan.narody[n];
    if (!S || !Z.jestSektor(stan, id)) return 'Nie ma takiego sektora.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (stan.runda < (stan.misja ? 2 : E.od)) return `Od tury ${E.od}.`;
    const l = Z.placowkiSektora(stan, id), poz = Z.poziomPlacowki(stan, n, id);
    if (co !== 'wyprawa' && co !== 'placowka') return 'Nieznane polecenie.';
    if (Z.trwaEkspansja(stan, n).some(w => w.s === id)) return 'Prace już trwają.';
    if (co === 'wyprawa' && S.stala) return 'Tu wysyła się wyprawę badawczą.';
    if (co === 'wyprawa' && Z.odkryty(stan, n, id)) return 'Sektor jest już zbadany.';
    if (co === 'placowka' && !Z.odkryty(stan, n, id)) return 'Najpierw wyprawa.';
    if (poz >= 3) return 'Najwyższy poziom.';
    if (S.jeden && l.length && l[0].n !== n) return `Miejsce zajmuje: ${naz(stan, l[0].n)}.`;
    if (S.jeden && !poz) { const w = stan.eks && stan.eks.wyp.find(q => q.s === id && q.co === 'placowka'); if (w) return `Buduje tu już: ${naz(stan, w.n)}.`; }
    if (!S.jeden && !poz && l.length >= (S.miejsc || E.miejsc)) return 'Nie ma wolnego miejsca. Żądaj, żeby ktoś ustąpił.';
    for (const f of X.dostep) { const b = f(stan, n, id, S, co); if (b) return b; }
    if (bezPieniedzy) return null;
    if (Z.trwaEkspansja(stan, n).length >= Z.limitEkspansji(stan, n)) return `Najwyżej ${Z.limitEkspansji(stan, n)} działania naraz.`;
    const c = Z.cenaEkspansji(stan, n, id, co);
    return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  Z.ryzykoWyprawy = (stan, n, id) => Math.round(ogr(E.wyprawa.wypadek * (Z.SEKTORY[id].ryzyko || 1) * (1 - ogr(perk(stan.narody[n], 'eksRyz'), 0, 0.7)) * X.ryzyko.reduce((a, f) => a * f(stan, n, id, Z.SEKTORY[id]), 1), 0.02, 0.6) * 100) / 100;
  Z.znakSektora = id => { const S = Z.SEKTORY[id], E0 = Z.ZNAKI.ekspansja; return E0[S.znak] || E0[S.o] || E0.wyspy; };
  Z.nazwaPoziomu = (id, poz) => (Z.SEKTORY[id].poziomy || Z.OBSZARY[Z.SEKTORY[id].o].poziomy || ['', 'stacja', 'baza', 'osada'])[poz];

  // ---- Zdobywanie cudzych placówek ------------------------------------------------------------------------------------------------------
  // desant: tylko w czasie wojny, raz na turę
  Z.spokojnySektor = (stan, id) => { const S = Z.SEKTORY[id]; return !!S.bezSporu || X.spokoj.some(f => f(stan, id, S)); };
  Z.szansaDesantu = function (stan, n, id, cel) {
    const a = Z.silaWojska(stan, n, 'morze', cel), b = Z.silaWojska(stan, cel, 'morze', n) * E.desant.obrona[Z.poziomPlacowki(stan, cel, id)];
    return Math.round(ogr(a / Math.max(0.01, a + b), 0.08, 0.9) * 100) / 100;
  };
  Z.kosztDesantu = (stan, n) => ({ pieniadze: cena(stan, n, E.desant.koszt), sur: { paliwo: E.desant.paliwo } });
  Z.bladDesantu = function (stan, n, id, cel) {
    const S = Z.SEKTORY[id], N = stan.narody[n]; if (!S || !Z.poziomPlacowki(stan, cel, id)) return 'Nie ma tu takiej placówki.';
    if (S.bezDesantu) return 'Tu nie da się wysłać wojska.'; if (X.spokoj.some(f => f(stan, id, S))) return 'Traktat zabrania tu walk.';
    if (!Z.wWojnie(stan, n, cel)) return 'Tylko w czasie wojny.';
    if ((N.eks || {}).des === stan.runda) return 'Jeden desant na turę.';
    if (N.d.wojsko < 1) return 'Za mało wojska.';
    const k = Z.kosztDesantu(stan, n); if (N.skarb < k.pieniadze) return `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`;
    return (N.sur.paliwo || 0) < k.sur.paliwo ? 'Brakuje paliwa.' : null;
  };
  // kryzys w czasie pokoju: żądanie, żeby rywal wycofał się z sektora
  const wolneRece = (stan, a, b) => !Z.wSojuszu(stan, a, b) && !Z.zalezne(stan, a, b) && !Z.pakt(stan, a, b) && !Z.wWojnie(stan, a, b);
  Z.incydenty = stan => (stan.eks || {}).inc || [];
  Z.cenaZadania = (stan, n) => cena(stan, n, E.zadanie.koszt);
  Z.cenaPodbiciaSektora = (stan, n, x) => cena(stan, n, E.zadanie.podbicie * (x.st + 1));
  const obecnyObok = (stan, n, id) => { const S = Z.SEKTORY[id]; return Z.placowkiEkspansji(stan, n).some(x => (S.akw ? Z.SEKTORY[x].akw === S.akw : Z.SEKTORY[x].o === S.o)); };
  Z.bladZadania = function (stan, n, id, cel) {
    const N = stan.narody[n], Q = E.zadanie, S = Z.SEKTORY[id];
    if (!S || !cel || cel === n || !Z.poziomPlacowki(stan, cel, id)) return 'Nie ma tu takiej placówki.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (stan.runda < Q.od) return `Od tury ${Q.od}.`;
    if (!obecnyObok(stan, n, id) && !X.obok.some(f => f(stan, n, id))) return S.akw ? 'Potrzebna twoja placówka w tym akwenie.' : 'Potrzebna twoja placówka w tym obszarze.';
    if (Z.spokojnySektor(stan, id)) return S.bezSporu ? 'O to miejsce nie można się spierać.' : 'Traktat zabrania tu sporów.';
    if (!wolneRece(stan, n, cel) && !(Z.traktat(stan, n, cel) && !Z.zalezne(stan, n, cel) && !Z.pakt(stan, n, cel))) return Z.wWojnie(stan, n, cel) ? 'Trwa wojna. Wyślij desant.' : 'Łączy was sojusz, pakt albo zależność.';
    if (Z.incydenty(stan).some(x => x.s === id || (x.a === n && x.b === cel) || (x.a === cel && x.b === n))) return 'Spór już trwa.';
    if (Z.impas(stan, id)) return `Impas, jeszcze ${tur(Z.impas(stan, id))}.`;
    const p = ((N.eks || {}).zad || {})[id]; if (p !== undefined && p + Q.przerwa > stan.runda) return `Znów za ${tur(p + Q.przerwa - stan.runda)}.`;
    return N.skarb < Z.cenaZadania(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaZadania(stan, n))}).` : null;
  };
  function nowySpor(stan, a, b, id, powod) {
    ek(stan).inc.push({ id: stan.nastepneId++, s: id, a, b, st: 0, ruch: b, do: stan.runda + E.zadanie.czas });
    Z.zmienRelacje(stan, a, b, -E.zadanie.relacje); if (WP.napnij) WP.napnij(stan, 2);
    wpis(stan, `🚩 ⚠ ${powod || `${naz(stan, a)} żąda wycofania z sektora`}: ${Z.SEKTORY[id].nazwa}. Ma ustąpić: ${naz(stan, b)}.`, 'wazne', [a, b]);
  }
  X.nowySpor = nowySpor;
  function ustap(stan, x) {
    const n = x.ruch, z = n === x.a ? x.b : x.a, S = Z.SEKTORY[x.s]; stan.eks.inc = stan.eks.inc.filter(y => y !== x);
    stan.narody[z].licz.incydenty = (stan.narody[z].licz.incydenty || 0) + 1;
    if (n === x.b || Z.poziomPlacowki(stan, n, x.s)) zmien(stan, x.s, s => {
      if (!s.p[n]) return;
      if (S.jeden) { delete s.p[n]; if (n === x.b) s.p[z] = [1, stan.runda]; }   // wyspa: rywal wycofuje bazę, żądający stawia swoją
      else if (--s.p[n][0] <= 0) delete s.p[n]; else s.p[n][1] = stan.runda;
    }); else W.dodajUlamek(stan.narody[n], 'stabilnosc', -E.zadanie.poparcie);
    wpis(stan, `🚩 ${naz(stan, n)} ustępuje: ${S.nazwa}. Spór wygrywa ${naz(stan, z)}.`, 'wazne', [n, z]);
  }

  // ---- Akcja gry: { typ: 'ekspansja', co: 'wyprawa' | 'placowka' | 'desant' | 'zadaj' | 'ruch' | 'odkup', s, cel, id, r } ----------------------
  AKCJE.ekspansja = function (stan, n, a, N) {
    const id = a.s, S = Z.SEKTORY[id];
    if (a.co === 'wyprawa' || a.co === 'placowka') {
      const b = Z.bladEkspansji(stan, n, id, a.co); if (b) return zle(b);
      const c = Z.cenaEkspansji(stan, n, id, a.co), t = Z.turyEkspansji(stan, n, id, a.co);
      N.skarb = zaokr(N.skarb - c); if (Z.zuzyjMaterialy) Z.zuzyjMaterialy(stan, n, id, a.co); ek(stan).wyp.push({ id: stan.nastepneId++, n, s: id, co: a.co, za: t });
      return { ok: true, tekst: `${S.nazwa}: ${a.co === 'wyprawa' ? 'wyprawa wyrusza, wróci' : `${Z.nazwaPoziomu(id, Z.poziomPlacowki(stan, n, id) + 1)} gotowa`} za ${tur(t)}.` };
    }
    if (a.co === 'desant') {
      const b = Z.bladDesantu(stan, n, id, a.cel); if (b) return zle(b);
      const k = Z.kosztDesantu(stan, n), sz = Z.szansaDesantu(stan, n, id, a.cel), udana = los(stan) < sz;
      N.skarb = zaokr(N.skarb - k.pieniadze); for (const [s, q] of Object.entries(k.sur)) N.sur[s] -= q; moje(N).des = stan.runda;
      W.dodajUlamek(N, 'wojsko', -E.desant.straty * (udana ? 0.5 : 1)); if (udana) W.dodajUlamek(stan.narody[a.cel], 'wojsko', -E.desant.straty * 0.6);
      if (udana) zmien(stan, id, s => { const poz = s.p[a.cel][0]; delete s.p[a.cel]; if (S.jeden) s.p[n] = [Math.max(1, poz - 1), stan.runda]; });
      wpis(stan, `🚩 ${naz(stan, n)} atakuje placówkę: ${S.nazwa} (${naz(stan, a.cel)}). ${udana ? 'Desant udany' : 'Desant odparty'}.`, 'wojna', [n, a.cel]);
      return { ok: true, udana, tekst: udana ? `${S.nazwa}: placówka zdobyta.` : 'Desant się nie udał.' };
    }
    if (a.co === 'zadaj') {
      const b = Z.bladZadania(stan, n, id, a.cel); if (b) return zle(b);
      if (Z.traktat(stan, n, a.cel) && Z.zlamSojusz) Z.zlamSojusz(stan, n, a.cel, 'żądanie placówki');   // zajęcie placówki sojusznika łamie sojusz
      N.skarb = zaokr(N.skarb - Z.cenaZadania(stan, n)); const M0 = moje(N); (M0.zad = M0.zad || {})[id] = stan.runda;
      nowySpor(stan, n, a.cel, id); return { ok: true, tekst: `Żądanie wysłane. ${naz(stan, a.cel)} ma ${tur(E.zadanie.czas)} na odpowiedź.` };
    }
    if (a.co === 'ruch') {
      const x = Z.incydenty(stan).find(y => String(y.id) === String(a.id)), Q = E.zadanie; if (!x || x.ruch !== n) return zle('Nie czeka na ciebie taki spór.');
      const r = n === x.a ? x.b : x.a, T = Z.SEKTORY[x.s];
      if (a.r === 'ustap') { ustap(stan, x); return { ok: true, tekst: `${T.nazwa}: ustępujesz.` }; }
      if (a.r !== 'podbij') return zle('Ustąp albo podbij stawkę.');
      const c = Z.cenaPodbiciaSektora(stan, n, x); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
      N.skarb = zaokr(N.skarb - c); x.st++; x.ruch = r; x.do = stan.runda + Q.czas; Z.zmienRelacje(stan, n, r, -Q.relacje); if (WP.napnij) WP.napnij(stan, 3);
      if (x.st >= Q.podbicia) {   // nikt nie ustąpił: impas w sektorze; powód do wojny dostaje tylko człowiek – komputer nie zaczyna wojny z powodu incydentu
        stan.eks.inc = stan.eks.inc.filter(y => y !== x); Z.zmienRelacje(stan, n, r, -Q.wojna);
        zmien(stan, x.s, s => { s.blok = stan.runda + Q.impas; });
        for (const [p, q] of [[n, r], [r, n]]) if (czlowiek(stan.narody[p])) stan.narody[p].casus[q] = Math.max(stan.narody[p].casus[q] || 0, stan.runda + Q.casus);
        wpis(stan, `🚩 ⚠ ${T.nazwa}: nikt nie ustąpił (${naz(stan, n)}, ${naz(stan, r)}). Impas na ${tur(Q.impas)}.`, 'wazne', [n, r]);
        return { ok: true, tekst: `Impas: sektor przez ${tur(Q.impas)} nikomu nic nie daje.` };
      }
      wpis(stan, `🚩 ⚠ Spór: ${T.nazwa}. Stawkę podbija ${naz(stan, n)} (${x.st} z ${Q.podbicia}). Teraz kolej: ${naz(stan, r)}.`, 'wazne', [n, r]);
      return { ok: true, tekst: `Podbijasz stawkę (${x.st} z ${Q.podbicia}). Teraz kolej: ${naz(stan, r)}.` };
    }
    if (a.co === 'odkup') return a.cel && stan.narody[a.cel] ? W.propozycja(stan, n, a.cel, { typ: 'sektor', s: String(id) }) : zle('Wybierz placówkę.');
    return Object.hasOwn(X.akcje, a.co || '') ? X.akcje[a.co](stan, n, a, N) : zle('Nieznane polecenie.');
  };

  // odkupienie placówki: propozycja z ceną
  Z.cenaOdkupu = (stan, n, cel, id) => { const poz = Z.poziomPlacowki(stan, cel, id); return cena(stan, n, E.koszt.slice(1, poz + 1).reduce((a, x) => a + x, 0) * ((Z.SEKTORY[id] || {}).koszt || 1) * E.odkup.mnoznik * (Z.kontrolaAkwenu(stan, (Z.SEKTORY[id] || {}).akw) === cel ? 1.4 : 1)); };
  W.NAZWY_PROP.sektor = 'sprzedaży placówki';
  Z.haki.propozycja.sektor = {
    blad: (stan, n, cel, d) => { const S = Z.SEKTORY[d.s]; return !S || !Z.jestSektor(stan, d.s) || !Z.poziomPlacowki(stan, cel, d.s) ? 'Nie ma tu takiej placówki.' : !S.jeden ? 'Odkupić można tylko bazę na wyspie.' : Z.incydenty(stan).some(x => x.s === d.s) ? 'Trwa spór o to miejsce.' : stan.narody[n].skarb < Z.cenaOdkupu(stan, n, cel, d.s) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaOdkupu(stan, n, cel, d.s))}).` : null; },
    przyjmij: (stan, p) => {
      if (!Z.poziomPlacowki(stan, p.do, p.s)) return; const c = Z.cenaOdkupu(stan, p.od, p.do, p.s), O = stan.narody[p.od], D = stan.narody[p.do]; if (O.skarb < c) return;
      O.skarb = zaokr(O.skarb - c); D.skarb = zaokr(D.skarb + c); zmien(stan, p.s, s => { const poz = s.p[p.do][0]; delete s.p[p.do]; s.p[p.od] = [poz, stan.runda]; });
      wpis(stan, `🚩 Baza sprzedana: ${Z.SEKTORY[p.s].nazwa}. Nowy właściciel: ${naz(stan, p.od)}, dawny: ${naz(stan, p.do)}.`, 'wazne', [p.od, p.do]);
    },
    ocen: (stan, p) => { const ch = Z.chec(stan, p.do, p.od, 'sektor'); return Z.jestPatronem(stan, p.od, p.do) || ch >= E.odkup.relacje + (Z.kontrolaAkwenu(stan, Z.SEKTORY[p.s].akw) === p.do ? 20 : 0) ? true : { zgoda: false, powod: 'nie chce oddać tego miejsca (za słabe relacje)' }; },
    opis: (stan, p) => `chce odkupić <b>bazę: ${Z.SEKTORY[p.s] ? Z.SEKTORY[p.s].nazwa : '?'}</b> za ${Z.kasa(Z.cenaOdkupu(stan, p.od, p.do, p.s))}`
  };

  // ---- Skutki kontroli akwenu ----------------------------------------------------------------------------------------------------------------
  const Q = E.akwen;
  Z.haki.cenaKontraktu.push((stan, n, od, s, czarny) => {
    if (!stan.eks || czarny || !Z.mocarstwo(stan, n)) return null;
    const a = Z.akwenSzlaku(Z.szlakNarodu(stan, n)), k = a && Z.kontrolaAkwenu(stan, a);
    if (!k || Z.sasiedniNarody(stan, n).includes(od)) return null;
    return k === n ? { m: 1 - Q.taniej, opis: `kontrola akwenu −${Math.round(Q.taniej * 100)}%` } : Z.wSojuszu(stan, n, k) ? null : { m: 1 + Q.drozej, opis: `opłata za przepływ (${naz(stan, k)}) +${Math.round(Q.drozej * 100)}%` };
  });
  // cło: część podatków za każde obce mocarstwo (nie sojusznika) na szlakach akwenu
  Z.cloAkwenu = function (stan, n, a) {
    let ile = 0; for (const x of Z.scen(stan).grywalne) if (x !== n && stan.narody[x].zyje && Z.akwenSzlaku(Z.szlakNarodu(stan, x)) === a && !Z.wSojuszu(stan, n, x)) ile++;
    return Math.min(Q.cloMax, Math.round(Q.clo * ile * 1000) / 1000);
  };
  Z.cloAkwenow = (stan, n) => (stan.eks ? Z.akwenyNarodu(stan, n).reduce((a, x) => a + Z.cloAkwenu(stan, n, x), 0) : 0);
  Z.haki.mnoznikPodatkow.push((stan, n) => (stan.eks && Z.mocarstwo(stan, n) ? Z.cloAkwenow(stan, n) : 0));
  { // wojna: siła w regionie i zasięg do dalekich wrogów; zwiad i blokady szlaków
    const front = Z.mnoznikFrontu, zasieg = Z.zasieg, zwiad = Z.szansaZwiadu, szlak = Z.szansaNaSzlaku;
    Z.mnoznikFrontu = (stan, n, x) => front(stan, n, x) * (stan.eks && Z.wWojnie(stan, n, x) && Z.kontrolujeOkolice(stan, n, x) ? 1 + Q.front : 1);
    Z.zasieg = (stan, a, b) => { const z = zasieg(stan, a, b); return z === 'daleko' && stan.eks && Z.mocarstwo(stan, a) && Z.kontrolujeOkolice(stan, a, b) ? 'morze' : z; };
    Z.szansaZwiadu = (stan, n, cel) => { const z = zwiad(stan, n, cel); return stan.eks && Z.kontrolujeOkolice(stan, n, cel) ? Math.round(ogr(z + Q.zwiad, 0, Math.max(z, Z.ZASADY.zwiady.max)) * 100) / 100 : z; };
    Z.szansaNaSzlaku = (stan, n, s, rodzaj) => { const z = szlak(stan, n, s, rodzaj), k = stan.eks && Z.kontrolaAkwenu(stan, Z.akwenSzlaku(s)); return !k ? z : ogr(z + (k === n ? Q.szlak : -Q.szlak / 2), 0.1, 0.9); };
  }
  WP.stale.push((stan, k, n) => (stan.eks && Z.kontrolujeOkolice(stan, n, k) ? ['Kontrola akwenu', Q.wplywy] : null));
  WP.obecni.push((stan, dodaj) => { if (stan.eks) for (const a of Object.keys(Z.AKWENY)) { const n = Z.kontrolaAkwenu(stan, a); if (n) for (const k of Z.krajeAkwenu(stan, a)) if (stan.narody[k].zyje) dodaj(k, n); } });

  // ---- Tury -----------------------------------------------------------------------------------------------------------------------------------
  function koniecPrac(stan, n, N, w) {
    const S = Z.SEKTORY[w.s], V = E.wyprawa; if (!S) return;
    if (w.co === 'wyprawa') {
      if (los(stan) < Z.ryzykoWyprawy(stan, n, w.s)) { raport(N, `🧭 ⚠ ${S.nazwa}: wyprawa zaginęła. Trzeba wysłać następną.`); return; }
      const zl = los(stan) < V.zloze, E0 = ek(stan); moje(N).odk[w.s] = zl ? 2 : 1;
      if (!E0.odkr[w.s]) { E0.odkr[w.s] = n; N.licz.odkrycia = (N.licz.odkrycia || 0) + 1; wpis(stan, `🧭 Pierwsza wyprawa u celu: ${S.nazwa} (${N.nazwa}).`, 'wazne', [n]); }
      raport(N, `🧭 ${S.nazwa}: sektor zbadany${zl ? ', dogodne miejsce: pierwsza placówka o połowę taniej' : ''}.`);
      for (const f of X.koniecWyprawy) f(stan, n, w.s, S);
      return;
    }
    if (S.jeden && Z.placowkiSektora(stan, w.s).some(x => x.n !== n)) { raport(N, `🚩 ${S.nazwa}: miejsce zajął ktoś inny, prace przerwane.`); return; }
    const { byl, jest } = zmien(stan, w.s, s => { s.p[n] = [Math.min(3, (s.p[n] ? s.p[n][0] : 0) + 1), stan.runda]; });
    const poz = Z.poziomPlacowki(stan, n, w.s); N.licz.placowkiE = (N.licz.placowkiE || 0) + 1;
    raport(N, `🚩 Gotowe: ${S.nazwa}, ${Z.nazwaPoziomu(w.s, poz)}.`);
    if (byl && byl !== jest && jest === n) wpis(stan, `🚩 ${N.nazwa} przejmuje prowadzenie: ${S.nazwa} (przedtem ${naz(stan, byl)}).`, 'wazne', [n, byl]);
    for (const f of X.nowaPlacowka) f(stan, n, w.s, S);
  }
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.eks) return;
    for (const w of Z.trwaEkspansja(stan, n)) if (--w.za <= 0) { stan.eks.wyp = stan.eks.wyp.filter(x => x !== w); koniecPrac(stan, n, N, w); }
    for (const x of Z.incydenty(stan)) if (x.ruch === n) raport(N, `🚩 ⚠ ${Z.SEKTORY[x.s].nazwa}: spór z państwem ${naz(stan, x.a === n ? x.b : x.a)} czeka na twoją odpowiedź.`);
  });
  Z.haki.runda.push(stan => {
    if (!stan.eks) return;
    const moc = mocarstwa(stan);
    for (const x of Z.incydenty(stan).slice()) {
      if (!moc.includes(x.a) || !moc.includes(x.b) || !wolneRece(stan, x.a, x.b) || !Z.poziomPlacowki(stan, x.b, x.s)) stan.eks.inc = stan.eks.inc.filter(y => y !== x);
      else if (x.do <= stan.runda) ustap(stan, x);   // brak odpowiedzi = ustąpienie
    }
    for (const id of Object.keys(stan.eks.s)) { const s = stan.eks.s[id]; if (s.blok && s.blok <= stan.runda + 1) { const kto = Object.keys(s.p); delete s.blok; if (!kto.length) delete stan.eks.s[id]; stan.eks.v++; odswiez(stan, kto); } }
    for (const f of X.runda) f(stan, moc);
  });
  Z.haki.upadek.push((stan, n, zw) => {
    if (!stan.eks) return;
    const l = Z.placowkiEkspansji(stan, n), bierze = zw && stan.narody[zw] && stan.narody[zw].zyje && Z.mocarstwo(stan, zw);
    stan.eks.wyp = stan.eks.wyp.filter(w => w.n !== n); stan.eks.inc = stan.eks.inc.filter(x => x.a !== n && x.b !== n);
    for (const id of l) zmien(stan, id, s => { const poz = s.p[n][0]; delete s.p[n]; if (bierze) s.p[zw] = s.p[zw] ? [Math.max(s.p[zw][0], poz), s.p[zw][1]] : [poz, stan.runda]; });   // zdobywca całego kraju przejmuje wszystkie jego placówki
    delete stan.narody[n].eks;
  });

  // ---- Start i stare zapisy --------------------------------------------------------------------------------------------------------------------
  // miejsca, których już nie ma na liście (od 27.12.2026 jest ich mniej): państwo odzyskuje pieniądze za placówki i trwające prace
  function sprzatnij(stan) {
    const e = stan.eks, zwrot = {}, oddaj = (n, k) => { if (stan.narody[n] && stan.narody[n].zyje) zwrot[n] = (zwrot[n] || 0) + k; };
    for (const id of Object.keys(e.s)) if (!Z.jestSektor(stan, id)) { for (const [n, [poz]] of Object.entries(e.s[id].p || {})) oddaj(n, E.koszt.slice(1, poz + 1).reduce((a, x) => a + x, 0)); delete e.s[id]; }
    e.wyp = e.wyp.filter(w => { if (Z.jestSektor(stan, w.s)) return true; oddaj(w.n, w.co === 'wyprawa' ? E.wyprawa.koszt : E.koszt[1]); return false; });
    e.inc = e.inc.filter(x => Z.jestSektor(stan, x.s) && Z.poziomPlacowki(stan, x.b, x.s));
    for (const o of [e.odkr, e.low, e.pie]) if (o) for (const id of Object.keys(o)) if (!Z.jestSektor(stan, id)) delete o[id];
    if (Z.WIELKIE) for (const [id, n] of Object.entries(e.wlk || {})) if (!Z.WIELKIE[id]) { oddaj(n, E.wielka.projekt.rata * E.wielka.projekt.tury); delete e.wlk[id]; }
    for (const [n, N] of Object.entries(stan.narody)) { const x = N.eks; if (!x) continue; if (x.bud && Z.WIELKIE && !Z.WIELKIE[x.bud.id]) { N.skarb = zaokr(N.skarb + (x.bud.wst || 0)); delete x.bud; } for (const k of ['odk', 'zad']) if (x[k]) for (const id of Object.keys(x[k])) if (!Z.SEKTORY[id]) delete x[k][id]; if (x.osz) x.osz = x.osz.filter(id => Z.SEKTORY[id]); }
    const kto = Object.keys(zwrot); if (!kto.length) return; e.v++;
    for (const n of kto) { const N = stan.narody[n], c = cena(stan, n, zwrot[n]); N.skarb = zaokr(N.skarb + c); raport(N, `🧭 Nowy układ ekspansji: miejsc jest mniej. Za usunięte placówki wraca ${Z.kasa(c)}.`); }
    odswiez(stan, kto);
  }
  function uzupelnij(stan, nowa) {
    if (!stan.eks) {
      ek(stan);
      const H = nowa && (Z.BAZY_HISTORYCZNE || {})[stan.scenariusz];   // scenariusz historyczny: prawdziwe bazy
      if (H) for (const [n, w] of Object.entries(H)) if (stan.narody[n] && stan.narody[n].zyje) for (const [id, poz] of Object.entries(w)) if (Z.jestSektor(stan, id)) zmien(stan, id, s => { s.p[n] = [poz, 1]; });
    }
    sprzatnij(stan); return stan;
  }
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = ust => uzupelnij(nowa(ust), true); Z.dostosujZapis = stan => { const s = dostosuj(stan); return s && s.narody ? uzupelnij(s) : s; }; }

  // ---- Doradca ------------------------------------------------------------------------------------------------------------------------------------
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!stan.eks || !Z.mocarstwo(stan, n)) return;
    if (Z.incydenty(stan).some(x => x.ruch === n)) dodaj({ id: 'spor', w: 90, t: 'Spór o placówkę czeka na odpowiedź: ustąp albo podbij stawkę.', okno: 'ekspansja:spory', wazne: true });
    if (stan.runda >= E.od && Z.trwaEkspansja(stan, n).length === 0 && !Z.placowkiEkspansji(stan, n).length && spis(stan).l.some(id => !Z.bladEkspansji(stan, n, id, Z.nastepneDzialanie(stan, n, id)))) dodaj({ id: 'ekspansja', w: 41, t: 'Wyspy czekają na pierwszą bazę. Kto ma ich w akwenie najwięcej, ten zbiera cło.', okno: 'ekspansja:wyspy' });
  });

  // ---- Komputer -------------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const g = (stan, n, k) => A0.gust(stan, n, 'ek' + k);
    // ile wart jest sektor dla mocarstwa: stałe upodobanie, bliskość, szansa na prowadzenie
    X.wartosc = function (stan, n, id) {
      const S = Z.SEKTORY[id], l = Z.placowkiSektora(stan, id), poz = Z.poziomPlacowki(stan, n, id), pierwszy = l[0], T = Z.scen(stan).terytoria[stan.narody[n].stolica];
      let o = 1 + 1.1 * g(stan, n, id) + (S.wart || 0) + 0.5 * (7 / Z.OBSZARY[S.o].eko.zwrot - 1);
      if (S.p && T) o += Math.max(0, 1 - odl(T.s, S.p) / 70);
      if (S.akw) { const k = Z.kontrolaAkwenu(stan, S.akw), moja = Z.akwenSzlaku(Z.szlakNarodu(stan, n)) === S.akw; o += (moja ? 0.6 : 0) + (k === n ? 0.25 : k ? 0.1 : 0.45); }
      if (pierwszy && pierwszy.n !== n) o -= pierwszy.poz - poz >= 2 ? 1 : pierwszy.poz >= 3 ? 1.4 : 0.35; else if (poz) o -= 0.25 * poz;
      for (const f of X.ocena) o += f(stan, n, id, S);
      return o;
    };
    AI.ekspansja = function (stan, n, N, budzet) {
      if (!stan.eks || !Z.mocarstwo(stan, n)) return;
      for (const x of Z.incydenty(stan).filter(y => y.ruch === n)) {   // odpowiedź na spór: siła, pieniądze, charakter
        const r = x.a === n ? x.b : x.a, c = Z.cenaPodbiciaSektora(stan, n, x), st = Z.silaWojska(stan, n) / Math.max(1, Z.silaWojska(stan, r));
        const sz = ogr(0.3 + 0.3 * (st - 1) + (N.agresja || 0) + 0.25 * (g(stan, n, 'u' + x.id) - 0.5) - 0.12 * x.st, 0.05, 0.85);
        Z.akcja(stan, n, { typ: 'ekspansja', co: 'ruch', id: x.id, r: los(stan) < sz && c < N.skarb * 0.5 ? 'podbij' : 'ustap' });
      }
      const od = E.od + Math.floor(3 * g(stan, n, 'od')); if (stan.runda < od) return;
      if (X.ai) for (const f of X.ai) f(stan, n, N, budzet);
      const cel = Z.celKomputera(stan, n) === 'odkrywca';
      if (Z.trwaEkspansja(stan, n).length < Z.limitEkspansji(stan, n) && los(stan) < (cel ? 0.95 : 0.65)) {
        let naj = null, max = -9;
        for (const id of spis(stan).l) {
          const co = Z.nastepneDzialanie(stan, n, id); if (Z.bladEkspansji(stan, n, id, co, true)) continue;
          const c = Z.cenaEkspansji(stan, n, id, co); if (c > budzet) continue;
          const o = X.wartosc(stan, n, id) - 0.5 * c / Math.max(1, budzet) + (cel && !Z.poziomPlacowki(stan, n, id) ? 0.3 : 0); if (o > max) { max = o; naj = { id, co }; }
        }
        if (naj && max > 1) Z.akcja(stan, n, { typ: 'ekspansja', co: naj.co, s: naj.id });
      }
      // żądanie wobec rywala o złych relacjach, desant w czasie wojny
      const wojna = Z.wrogowie(stan, n);
      if (wojna.length && N.skarb > Z.kosztDesantu(stan, n).pieniadze * 4 && los(stan) < 0.3) for (const id of spis(stan).l) { const x = Z.placowkiSektora(stan, id).find(p => wojna.includes(p.n)); if (x && !Z.bladDesantu(stan, n, id, x.n) && Z.szansaDesantu(stan, n, id, x.n) >= 0.5) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'desant', s: id, cel: x.n }); break; } }
      const lid = X.lider ? X.lider(stan) : null, przeciw = lid && lid !== n && los(stan) < 0.12;   // lider drogi „Odkrywca”: więcej żądań
      if (!wojna.length && (przeciw || los(stan) < 0.03 + (N.agresja || 0) * 0.1)) for (const id of spis(stan).l) {
        const x = Z.placowkiSektora(stan, id)[0]; if (!x || x.n === n || (przeciw ? x.n !== lid || Z.relacja(stan, n, lid) > 25 : Z.relacja(stan, n, x.n) > -10) || Z.ochronaStartu(stan, x.n) || Z.silaWojska(stan, n) < Z.silaWojska(stan, x.n) * 1.1) continue;
        if (!Z.traktat(stan, n, x.n) && !Z.bladZadania(stan, n, id, x.n) && Z.cenaZadania(stan, n) < N.skarb * 0.2) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zadaj', s: id, cel: x.n }); break; }
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
