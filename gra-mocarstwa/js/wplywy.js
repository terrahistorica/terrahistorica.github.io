// ============================================================================
//  MOCARSTWA – walka o wpływy w mniejszych krajach (etap 1: podstawa)
//  Każdy kraj spoza mocarstw ma 100% podzielone między mocarstwa i własną niezależność.
//  Stan: stan.wp.k[kraj] = { u: { mocarstwo: % }, kul: { mocarstwo: poziom mediów }, ost: { 'działanie|mocarstwo': runda },
//        bud: ile budynków dostał w pomocy, sat: [patroni], sk: zamożność (mnożnik cen), nt: podatki na turę }
//  Czego kraju nie ma w stan.wp, ten jest w 100% niezależny – dzięki temu stare zapisy działają bez przeróbek.
//  Kolejne etapy dopisują działania do Z.WPLYWY.akcje i czynniki do Z.WPLYWY.mnozniki.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { zaokr, ogr, wpis } = W;
  const R = Z.ZASADY.wplywy = {
    progi: { kontrakty: 25, strefa: 50, danina: 75, satelita: 100 },
    odblokuj: [0, 10, 25, 50],         // przy tylu % wpływów pojawiają się kolejne działania
    akcje: { baza: 3, zaDyplomacje: 3, max: 6 },   // działań na turę: baza + 1 za każde „zaDyplomacje” poziomów siły dyplomacji
    punkty: 0.2,                       // punktów nagrody co turę za każdy kraj w strefie (8 punktów = nagroda do wyboru, js/zwyciestwo.js)
    kontrakty: { 25: 0.1, 50: 0.2, 75: 0.25 },     // tańsze kontrakty w kraju według wpływów
    obcaStrefa: 0.15,                  // dopłata do kontraktów w cudzej strefie (gdy samemu ma się tam mniej niż 25%)
    danina: 0.05,                      // część podatków kraju od 75% wpływów
    cena: { dochod: 70, kraj: [0.7, 1.5] },        // ceny rosną z podatkami mocarstwa (dochod = podatki, przy których cena jest podstawowa) i z zamożnością kraju
    skala: { koszt: [0, 1, 2.5, 6], zysk: [0, 1, 1.5, 2.2], nazwy: ['', 'zwykły', 'duży', 'wielki'] },
    stale: { ambasada: 1, konsulat: 0.5, firma: 0.4, kopalnia: 0.5, umowa: 0.3, baza: 1, kultura: 0.3, max: 3 },   // wpływy co turę
    zanik: 1,                          // bez stałej obecności wpływy maleją co turę o tyle (poza własną strefą)
    kulturaMax: 3, budynkow: 3,
    przeciwwaga: { od: 40, razy: 1.6 },   // gdy jedno mocarstwo ma co najmniej 40%, kraj chętniej przyjmuje pomoc od słabszych
    kontrolaPatrona: 0.6,              // w cudzym satelicie działania rywali dają mniej (i kraj nie szuka przeciwwagi)
    opor: { od: 75, razy: 0.5 },       // im bliżej podporządkowania, tym trudniej: od 75% wpływy z działań rosną wolniej
    wojna: { sasiedzi: 15, relacje: 15, strefa: 25, poparcie: 0.5 },   // cena napaści na mniejszy kraj
    poBuncie: 40, przewrot: 25
  };
  const WP = Z.WPLYWY = { akcje: {}, mnozniki: [], blokady: [], poDzialaniu: [], stale: [], obecni: [], runda: [] };   // obecni: kto jeszcze ma w kraju coś stałego (dodaj(kraj, mocarstwo))
  WP.mnozniki.push((stan, n, k) => (Z.wplyw(stan, k, n) >= R.opor.od ? ['opór kraju', R.opor.razy] : null));
  const cudzySatelita = (stan, n, k) => { const p = Z.patroni(stan, k); return p.length > 0 && !p.includes(n); };
  WP.mnozniki.push((stan, n, k) => (cudzySatelita(stan, n, k) ? ['kontrola patrona', R.kontrolaPatrona] : null));
  WP.mnozniki.push((stan, n, k) => { if (cudzySatelita(stan, n, k)) return null; const x = Z.wplywyKraju(stan, k)[0]; return x && x.n !== n && x.ile >= R.przeciwwaga.od ? ['kraj szuka przeciwwagi', R.przeciwwaga.razy] : null; });
  WP.GRUPY = { gospodarka: '💰 Gospodarka', polityka: '🏛️ Polityka', wojsko: '🎖️ Wojsko', tajne: '🕵️ Tajne' };

  // ---- Odczyt -------------------------------------------------------------------
  const PUSTY = Object.freeze({ u: Object.freeze({}) });
  const dane = (stan, k) => (stan.wp && stan.wp.k[k]) || PUSTY;
  const kraj = WP.kraj = function (stan, k) {   // do zapisu: zakłada wpis kraju
    stan.wp = stan.wp || { k: {} };
    return stan.wp.k[k] || (stan.wp.k[k] = { u: {}, kul: {}, ost: {} });
  };
  WP.dane = dane;
  Z.malyKraj = (stan, k) => !!stan.narody[k] && stan.narody[k].zyje && !Z.mocarstwo(stan, k);
  Z.maleKraje = stan => Object.keys(stan.narody).filter(k => Z.malyKraj(stan, k));
  Z.wplyw = (stan, k, n) => dane(stan, k).u[n] || 0;
  Z.wplywyKraju = (stan, k) => Object.entries(dane(stan, k).u).map(([n, ile]) => ({ n, ile })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1));
  Z.niezaleznosc = (stan, k) => Math.max(0, zaokr(100 - Object.values(dane(stan, k).u).reduce((a, x) => a + x, 0)));
  Z.strefaKraju = (stan, k) => { const x = Z.wplywyKraju(stan, k)[0]; return x && x.ile >= R.progi.strefa ? x.n : null; };
  Z.strefa = (stan, n) => Object.keys((stan.wp || { k: {} }).k).filter(k => stan.wp.k[k].u[n] >= R.progi.strefa && Z.malyKraj(stan, k));
  Z.krajeZWplywem = (stan, n, od = 0.1) => Object.keys((stan.wp || { k: {} }).k).filter(k => stan.wp.k[k].u[n] >= od && Z.malyKraj(stan, k));
  Z.sporny = (stan, k) => { const [a, b] = Z.wplywyKraju(stan, k); return !!b && b.ile >= 15 && a.ile - b.ile <= 15; };
  // region świata według położenia stolicy na początku gry
  Z.REGIONY = { europa: 'Europa', wschod: 'Bliski Wschód i Kaukaz', afryka: 'Afryka', azja: 'Azja', polnoc: 'Ameryka Północna i Środkowa', poludnie: 'Ameryka Południowa', oceania: 'Oceania' };
  const regiony = {};
  Z.region = function (stan, k) {
    const m = regiony[stan.scenariusz] = regiony[stan.scenariusz] || {};
    if (m[k]) return m[k];
    const sc = Z.scen(stan), [a, b] = sc.terytoria[sc.narody[k].stolica].s;
    m[k] = b < -30 ? (a >= 7.5 ? 'polnoc' : 'poludnie') : (b >= 130 && a < 0) || b < -150 ? 'oceania' : a >= 35.5 && b < 41 ? 'europa'
      : b >= 58 ? 'azja' : a >= 12.5 && b >= 34.5 && !['ERI', 'SDN'].includes(k) || (a >= 34.5 && b >= 32) ? (b >= 58 || (a > 38.9 && b > 50.5) ? 'azja' : 'wschod') : 'afryka';
    return m[k];
  };

  // ---- Zmiana wpływów -------------------------------------------------------------
  // Przyrost zabiera wszystkim pozostałym (i niezależności) proporcjonalnie do tego, co mają; spadek wraca do niezależności.
  // Zwraca, o ile naprawdę zmienił się udział.
  const zmien = WP.zmien = function (stan, k, n, ile) {
    if (!ile || !Z.malyKraj(stan, k)) return 0;
    const K = kraj(stan, k), jest = K.u[n] || 0;
    let nowy = ogr(jest + ile, 0, 100);
    if (nowy > jest) {
      const reszta = 100 - jest, zostaje = reszta > 0 ? (100 - nowy) / reszta : 0;
      for (const x of Object.keys(K.u)) if (x !== n) { K.u[x] = zaokr(K.u[x] * zostaje, 100); if (K.u[x] < 0.1) delete K.u[x]; }
    }
    nowy = zaokr(nowy, 100);
    if (nowy >= 99.5) { nowy = 100; for (const x of Object.keys(K.u)) if (x !== n) delete K.u[x]; }
    if (nowy < 0.1) delete K.u[n]; else K.u[n] = nowy;
    const S = R.progi.strefa, N = stan.narody[n];
    if (jest < S && nowy >= S) { N.licz.strefy = (N.licz.strefy || 0) + 1; oglos(stan, `🌐 ${stan.narody[k].nazwa} wchodzi do strefy wpływów: ${N.nazwa} (${Math.round(nowy)}%).`, k, n); }
    else if (jest >= S && nowy < S) oglos(stan, `🌐 ${stan.narody[k].nazwa} wychodzi ze strefy wpływów: ${N.nazwa}.`, k, n);
    return zaokr(nowy - jest, 100);
  };
  // wpis dla zainteresowanych: sprawcy i mocarstw, które mają w kraju co najmniej 10%
  const oglos = WP.oglos = (stan, tekst, k, ...kto) => wpis(stan, tekst, 'dyplomacja', [k, ...kto, ...Object.entries(dane(stan, k).u).filter(x => x[1] >= 10).map(x => x[0])]);

  // ---- Stałe wpływy co turę ----------------------------------------------------------
  Z.staleWplywy = function (stan, k, n) {
    const S = R.stale, w = [], pl = Z.placowka(stan, n, k);
    if (Z.wWojnie(stan, n, k)) return { ile: 0, zrodla: [] };
    if (pl) w.push([Z.ZASADY.placowki[pl.rodzaj].nazwa, S[pl.rodzaj]]);
    const f = (stan.inwestycje || []).filter(i => i.od === n && i.w === k && !(i.za > 0)).length, kop = (stan.kopZag || []).filter(x => x.od === n && x.w === k && !(x.za > 0)).length;
    if (f) w.push([`Firmy: ${f}`, S.firma * f]);
    if (kop) w.push([`Kopalnie: ${kop}`, S.kopalnia * kop]);
    if (Z.maUmowe(stan, n, k)) w.push(['Umowa handlowa', S.umowa]);
    if (Z.maBazy(stan, n, k)) w.push(['Bazy wojskowe', S.baza]);
    const kul = (dane(stan, k).kul || {})[n];
    if (kul) w.push([`Kultura i media: ${kul}`, S.kultura * kul]);
    for (const g of WP.stale) { const x = g(stan, k, n); if (x) w.push(x); }
    return { ile: zaokr(ogr(w.reduce((a, x) => a + x[1], 0), -S.max, S.max), 100), zrodla: w };
  };

  // ---- Działania -------------------------------------------------------------------
  // akcje[co] = { nazwa, ikona, grupa, prog (od ilu % wpływów), koszt, zysk, przerwa (tury), skala (czy można dać więcej),
  //   blad(stan, n, k, a) → tekst albo null, zrob(stan, n, k, a, N, C, wynik) → tekst skutku }
  WP.akcje.szkola = { nazwa: 'Szkoła', ikona: '🏫', grupa: 'gospodarka', prog: 0, koszt: 6, zysk: 3, przerwa: 2, skala: true, pomoc: true, opis: 'kraj dostaje naukowców',
    zrob: (stan, n, k, a, N, C) => { W.dodajUlamek(C, 'technologia', 0.3); } };
  WP.akcje.droga = { nazwa: 'Droga', ikona: '🛣️', grupa: 'gospodarka', prog: 0, koszt: 10, zysk: 4.5, przerwa: 2, skala: true, pomoc: true, opis: 'kraj dostaje warsztat', zrob: dajBudynek('warsztat') };
  WP.akcje.elektrownia = { nazwa: 'Elektrownia', ikona: '⚡', grupa: 'gospodarka', prog: 10, koszt: 20, zysk: 7.5, przerwa: 3, skala: true, pomoc: true, opis: 'kraj dostaje elektrownię', zrob: dajBudynek('elektrownia') };
  WP.akcje.port = { nazwa: 'Port', ikona: '⚓', grupa: 'gospodarka', prog: 10, koszt: 20, zysk: 7.5, przerwa: 3, skala: true, pomoc: true, opis: 'kraj nad morzem dostaje magazyny',
    blad: (stan, n, k) => (Z.maMorze(stan, k) ? null : 'Ten kraj nie leży nad morzem.'), zrob: dajBudynek('magazyn') };
  WP.akcje.kultura = { nazwa: 'Kultura i media', ikona: '📺', grupa: 'polityka', prog: 0, koszt: 5, zysk: 1, przerwa: 2, opis: 'stałe wpływy co turę, których rywal nie skasuje (3 poziomy)',
    blad: (stan, n, k) => (((dane(stan, k).kul || {})[n] || 0) >= R.kulturaMax ? 'Twoje media działają tu już na najwyższym poziomie.' : null),
    zrob: (stan, n, k) => { const K = kraj(stan, k); K.kul = K.kul || {}; K.kul[n] = (K.kul[n] || 0) + 1; return `Stałe wpływy +${W.lb(R.stale.kultura)}% na turę.`; } };
  WP.akcje.bron = { nazwa: 'Dostawa broni', ikona: '📦', grupa: 'wojsko', prog: 10, koszt: 11, zysk: 4.5, przerwa: 2, skala: true, opis: 'kraj dostaje 25 tys. żołnierzy',
    zrob: (stan, n, k, a, N, C) => { W.dodajUlamek(C, 'wojsko', 0.5); } };
  function dajBudynek(typ) {
    return (stan, n, k, a, N, C) => { const K = kraj(stan, k); if ((K.bud || 0) < R.budynkow) { K.bud = (K.bud || 0) + 1; W.dodajObiekt(stan, k, typ, 1, C.stolica); W.synchronizuj(stan, k); } };
  }

  Z.limitWplywow = (stan, n) => { const A = R.akcje; return ogr(A.baza + Math.floor(Math.max(0, stan.narody[n].d.dyplomacja) / A.zaDyplomacje), A.baza, A.max); };
  Z.wolneWplywy = (stan, n) => { const x = stan.narody[n].wpA; return Z.limitWplywow(stan, n) - (x && x.r === stan.runda ? x.ile : 0); };
  // mnożnik ceny: bogatsze mocarstwo płaci więcej (liczone raz na turę), zamożniejszy kraj jest droższy
  Z.mnoznikCenWplywow = function (stan, n) {
    const N = stan.narody[n];
    if (!N.wpM || N.wpM.r !== stan.runda) N.wpM = { r: stan.runda, m: zaokr(Math.max(1, Z.podatki(stan, n).netto / R.cena.dochod), 100) };
    return N.wpM.m;
  };
  const skalaA = (A, a) => (A.skala && [1, 2, 3].includes(+(a || {}).skala) ? +a.skala : 1);
  Z.cenaWplywu = function (stan, n, k, co, a) {
    const A = WP.akcje[co], b = typeof A.koszt === 'function' ? A.koszt(stan, n, k, a || {}) : A.koszt;
    return zaokr(b * R.skala.koszt[skalaA(A, a)] * (dane(stan, k).sk || 1) * Z.mnoznikCenWplywow(stan, n) * W.doplata(stan.narody[n]) * WP.cenyExtra.reduce((x, f) => x * f(stan, n, k, A, co), 1));
  };
  WP.cenyExtra = [];
  // przewidywany zysk (w punktach %) z listą czynników
  Z.zyskWplywu = function (stan, n, k, co, a) {
    const A = WP.akcje[co], b = typeof A.zysk === 'function' ? A.zysk(stan, n, k, a || {}) : A.zysk, czynniki = [];
    let m = R.skala.zysk[skalaA(A, a)];
    if (b > 0) for (const f of WP.mnozniki) { const x = f(stan, n, k, A, co, a || {}); if (x && x[1] !== 1) { czynniki.push(x); m *= x[1]; } }
    return { ile: zaokr(b * m, 10), czynniki };
  };
  Z.przerwaWplywu = (stan, n, k, co) => { const x = (dane(stan, k).ost || {})[co + '|' + n]; return x === undefined ? 0 : Math.max(0, x + (WP.akcje[co].przerwa || 1) - stan.runda); };
  // dlaczego działania nie da się teraz wykonać (null = można); bezPieniedzy = pomija koszt i limit (do listy odblokowanych)
  Z.bladWplywu = function (stan, n, k, co, a = {}, bezPieniedzy) {
    const A = WP.akcje[co], N = stan.narody[n];
    if (!A) return 'Nie ma takiego działania.';
    if (!Z.mocarstwo(stan, n)) return 'O wpływy walczą tylko mocarstwa.';
    if (!stan.narody[k] || !stan.narody[k].zyje) return 'Wybierz kraj.';
    if (!Z.malyKraj(stan, k)) return `${stan.narody[k].nazwa} to mocarstwo – wpływy zdobywa się tylko w mniejszych krajach.`;
    if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.';
    if (Z.wplyw(stan, k, n) < (A.prog || 0)) return `Potrzeba ${A.prog}% wpływów.`;
    for (const f of WP.blokady) { const b = f(stan, n, k, A, co, a); if (b) return b; }
    const b = A.blad && A.blad(stan, n, k, a);
    if (b) return b;
    const p = Z.przerwaWplywu(stan, n, k, co);
    if (p) return `Znów za ${p} ${p === 1 ? 'turę' : p < 5 ? 'tury' : 'tur'}.`;
    if (bezPieniedzy) return null;
    if (!A.bezLimitu && Z.wolneWplywy(stan, n) <= 0) return `W tej turze to już wszystkie działania (${Z.limitWplywow(stan, n)}).`;
    const c = Z.cenaWplywu(stan, n, k, co, a);
    return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  // akcja gry: { typ: 'wplyw', co, cel, skala, … }
  W.AKCJE.wplyw = function (stan, n, a, N) {
    const k = a.cel, A = WP.akcje[a.co], bl = Z.bladWplywu(stan, n, k, a.co, a);
    if (bl) return { ok: false, blad: bl };
    const C = stan.narody[k], K = kraj(stan, k), cena = Z.cenaWplywu(stan, n, k, a.co, a), z = Z.zyskWplywu(stan, n, k, a.co, a);
    N.skarb = zaokr(N.skarb - cena);
    if (!A.bezLimitu) N.wpA = { r: stan.runda, ile: (N.wpA && N.wpA.r === stan.runda ? N.wpA.ile : 0) + 1 };
    K.ost = K.ost || {}; K.ost[a.co + '|' + n] = stan.runda;
    N.licz.wplywy = (N.licz.wplywy || 0) + 1;
    const wynik = { ile: z.ile, udana: undefined }, skutek = A.zrob ? A.zrob(stan, n, k, a, N, C, wynik) : null;
    const zmiana = wynik.ile ? zmien(stan, k, n, wynik.ile) : 0;
    if (zmiana > 0 && !A.wrogie) Z.zmienRelacje(stan, n, k, 3);
    for (const f of WP.poDzialaniu) f(stan, n, k, A, a.co, zmiana, wynik);
    satelitaZWplywow(stan, k, n);
    return Object.assign({ ok: true, tekst: `${A.nazwa} (${C.nazwa}): ${zmiana ? `wpływy ${zmiana > 0 ? '+' : '−'}${W.lb(Math.abs(zmiana))}%, razem ${W.lb(Z.wplyw(stan, k, n))}%.` : ''}${skutek ? ' ' + skutek : ''}`.trim() }, wynik.udana === undefined ? {} : { udana: wynik.udana });
  };

  // ---- 100% = satelita bez wojny; zostaje, dopóki patron ma co najmniej 50% (przy dwóch patronach – 25%) ---------------
  function satelitaZWplywow(stan, k, n) {
    if (Z.wplyw(stan, k, n) < R.progi.satelita || Z.jestPatronem(stan, n, k) || Z.nietykalny(stan, k)) return;
    const K = kraj(stan, k);
    W.ustanowSatelite(stan, k, n, true); K.sat = [n];
    wpis(stan, `🌐 ${stan.narody[k].nazwa} zostaje państwem satelickim bez wojny – patron: ${stan.narody[n].nazwa}.`, 'wazne', [n, k]);
  }
  function pilnujSatelitow(stan, k) {
    const teraz = Z.patroni(stan, k).filter(p => Z.mocarstwo(stan, p)), D = dane(stan, k), byli = D.sat || [];
    if (!teraz.length && !byli.length) return;
    const K = kraj(stan, k), nowi = teraz.filter(p => !byli.includes(p));
    for (const p of byli) if (!teraz.includes(p) && (K.u[p] || 0) > R.poBuncie) K.u[p] = R.poBuncie;   // bunt, wykup albo uwolnienie
    if (nowi.length) K.u = teraz.length > 1 ? Object.fromEntries(teraz.map(p => [p, zaokr(100 / teraz.length, 100)])) : { [teraz[0]]: 100 };   // satelita po wojnie
    K.sat = teraz;
    const min = teraz.length > 1 ? R.progi.strefa / 2 : R.progi.strefa;
    // dyktatura patrona: wystarczy mu połowa zwykłych wpływów (js/satelity.js)
    for (const p of teraz) if ((K.u[p] || 0) < min * (Z.nakazy && Z.nakazy(stan, p, k).dykt ? Z.ZASADY.zaleznosc.dyktaturaWplywy : 1)) {
      stan.satelity = stan.satelity.filter(x => !(x.s === k && x.p === p));
      K.sat = K.sat.filter(x => x !== p);
      wpis(stan, `🕊 ${stan.narody[k].nazwa} nie jest już państwem satelickim: ${stan.narody[p].nazwa} ma tam za mało wpływów.`, 'wazne', [p, k]);
    }
    if (!K.sat.length) delete K.sat;
  }

  // ---- Koniec rundy ----------------------------------------------------------------
  Z.haki.runda.push(stan => {
    const male = Z.maleKraje(stan), moc = Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
    stan.wp = stan.wp || { k: {} };
    for (const k of Object.keys(stan.wp.k)) if (!male.includes(k)) delete stan.wp.k[k];
    // zamożność krajów: raz na rundę, żeby ceny nie skakały w trakcie tury
    const netto = {}; let suma = 0;
    for (const k of male) { netto[k] = Z.podatki(stan, k).netto; suma += netto[k]; }
    const sr = Math.max(1, suma / Math.max(1, male.length));
    // kto ma w kraju cokolwiek stałego (żeby nie sprawdzać wszystkich par)
    const obecni = {}, dod = (k, n) => { if (netto[k] !== undefined) (obecni[k] = obecni[k] || new Set()).add(n); };
    for (const p of stan.placowki || []) dod(p.w, p.kto);
    for (const i of stan.inwestycje || []) dod(i.w, i.od);
    for (const x of stan.kopZag || []) dod(x.w, x.od);
    for (const u of stan.umowy) { dod(u.a, u.b); dod(u.b, u.a); }
    for (const x of stan.koncesje) dod(x.od, x.dla);
    for (const f of WP.obecni) f(stan, dod);
    for (const k of male) {
      const K = kraj(stan, k);
      K.nt = zaokr(netto[k]); K.sk = zaokr(ogr(0.6 + 0.4 * netto[k] / sr, R.cena.kraj[0], R.cena.kraj[1]), 100);
      for (const n of Object.keys(K.u)) if (!stan.narody[n].zyje || !Z.mocarstwo(stan, n)) delete K.u[n];
      const kto = new Set([...(obecni[k] || []), ...Object.keys(K.u), ...Object.keys(K.kul || {})].filter(n => moc.includes(n)));
      const zmiany = [...kto].map(n => { const s = Z.staleWplywy(stan, k, n).ile; return [n, s || ((K.u[n] || 0) < R.progi.strefa ? -R.zanik : 0)]; }).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
      for (const [n, ile] of zmiany) if (ile > 0 || K.u[n]) zmien(stan, k, n, ile);
    }
    for (const f of WP.runda) f(stan, male, moc);
    for (const k of male) { for (const n of Object.keys(stan.wp.k[k].u)) satelitaZWplywow(stan, k, n); pilnujSatelitow(stan, k); }
    // punkty za kraje w strefie
    for (const n of moc) {
      const N = stan.narody[n], pkt = Z.punktyZaStrefy(stan, n);
      if (N.zad && pkt) N.zad.wpl = zaokr((N.zad.wpl || 0) + pkt, 1000);
    }
  });
  Z.punktyZaStrefy = (stan, n) => zaokr(Z.strefa(stan, n).length * R.punkty, 1000);

  // początek tury człowieka: co się zmieniło od jego poprzedniej tury
  Z.haki.tura.push((stan, n, N) => {
    if (N.gracz !== 'czlowiek' || !stan.wp) return;
    const teraz = Object.fromEntries(Z.krajeZWplywem(stan, n).map(k => [k, Z.wplyw(stan, k, n)])), byly = N.wpOst || {};
    const zm = [...new Set([...Object.keys(teraz), ...Object.keys(byly)])].filter(k => stan.narody[k].zyje).map(k => ({ k, t: teraz[k] || 0, d: (teraz[k] || 0) - (byly[k] || 0) }));
    N.wpOst = teraz;
    const pkt = Z.punktyZaStrefy(stan, n);
    if (pkt) N.raport.push(`🌐 Strefa wpływów: ${Z.strefa(stan, n).length} ${Z.strefa(stan, n).length === 1 ? 'kraj' : 'krajów'}, do nagrody +${W.lb(pkt)} na turę.`);
    for (const x of zm.filter(x => Math.abs(x.d) >= 0.5).sort((a, b) => a.d - b.d).slice(0, 8)) N.raport.push(`🌐 ${x.d < 0 ? '⚠ ' : ''}${stan.narody[x.k].nazwa}: wpływy ${Math.round(x.t)}% (${x.d > 0 ? '+' : '−'}${W.lb(Math.abs(zaokr(x.d)))}%).`);
  });

  // ---- Korzyści i skutki w reszcie gry ---------------------------------------------------
  Z.haki.cenaKontraktu.push((stan, n, od) => {
    if (!stan.wp || !stan.wp.k[od] || !Z.malyKraj(stan, od)) return null;
    const w = Z.wplyw(stan, od, n), prog = [75, 50, 25].find(p => w >= p);
    if (prog) return { m: 1 - R.kontrakty[prog], opis: `wpływy ${Math.round(w)}% −${Math.round(R.kontrakty[prog] * 100)}%` };
    const kto = Z.strefaKraju(stan, od);
    return kto && kto !== n ? { m: 1 + R.obcaStrefa, opis: `strefa wpływów: ${stan.narody[kto].nazwa} +${Math.round(R.obcaStrefa * 100)}%` } : null;
  });
  Z.haki.kopalnia.push((stan, n, cel) => {   // pierwszeństwo do złóż
    const kto = Z.strefaKraju(stan, cel);
    return kto && kto !== n && Z.wplyw(stan, cel, n) < R.progi.kontrakty ? `${stan.narody[cel].nazwa} jest w strefie wpływów: ${stan.narody[kto].nazwa}. Kopalnię kupisz dopiero przy ${R.progi.kontrakty}% wpływów.` : null;
  });
  // od 75% kraj oddaje część podatków (satelita płaci już trybut)
  Z.daninyWplywow = (stan, n) => Z.krajeZWplywem(stan, n, R.progi.danina).filter(k => !Z.jestPatronem(stan, n, k)).map(k => ({ k, ile: zaokr((stan.wp.k[k].nt || 0) * R.danina) }));
  Z.haki.dochod.push((stan, n) => (stan.wp && Z.mocarstwo(stan, n) ? Z.daninyWplywow(stan, n).reduce((a, x) => a + x.ile, 0) : 0));

  const maleSasiednie = (stan, k) => Z.sasiedniNarody(stan, k).filter(x => Z.malyKraj(stan, x));
  Z.haki.wojna.push((stan, a, b) => {
    const mocA = Z.mocarstwo(stan, a), mocB = Z.mocarstwo(stan, b);
    if (mocA === mocB) return;
    const p = mocA ? a : b, k = mocA ? b : a;
    if (Z.wplyw(stan, k, p)) zmien(stan, k, p, -100);
    if (stan.wp && stan.wp.k[k] && stan.wp.k[k].kul) delete stan.wp.k[k].kul[p];
    if (!mocA) return;   // to mniejszy kraj zaczął
    const Rw = R.wojna, A = stan.narody[a], S = Z.strefaKraju(stan, k), sas = maleSasiednie(stan, k);
    for (const x of sas) { if (Z.wplyw(stan, x, a)) zmien(stan, x, a, -Rw.sasiedzi); Z.zmienRelacje(stan, a, x, -Rw.relacje); }
    W.dodajUlamek(A, 'stabilnosc', -Rw.poparcie);
    if (S && S !== a) { Z.zmienRelacje(stan, a, S, -Rw.strefa); stan.narody[S].casus[a] = stan.runda + Z.ZASADY.koncesje.casus; }
    wpis(stan, `🌐 Napaść na: ${stan.narody[k].nazwa}. ${A.nazwa} traci wpływy w tym kraju${sas.length ? ' i u jego sąsiadów' : ''}.`, 'wojna', [a, k].concat(S ? [S] : []));
  });
  Z.haki.upadek.push((stan, n) => {
    if (!stan.wp) return;
    delete stan.wp.k[n];
    for (const K of Object.values(stan.wp.k)) { delete K.u[n]; if (K.kul) delete K.kul[n]; }
  });
  Z.haki.przewrot.push((stan, k, sponsor) => {
    if (!Z.malyKraj(stan, k) || !Z.mocarstwo(stan, sponsor)) return;
    for (const x of Z.wplywyKraju(stan, k)) if (x.n !== sponsor) zmien(stan, k, x.n, -x.ile / 2);
    zmien(stan, k, sponsor, R.przewrot);
  });
  WP.maleSasiednie = maleSasiednie;

  // ---- Zadania za wpływy ------------------------------------------------------------------
  const wRegionie = (stan, n) => { const w = {}; for (const k of Z.strefa(stan, n)) { const r = Z.region(stan, k); w[r] = (w[r] || 0) + 1; } return Math.max(0, ...Object.values(w)); };
  Object.assign(Z.ZADANIA.male, {
    strefaWplywow: { nazwa: 'Strefa wpływów', nowe: (stan, n) => (Z.mocarstwo(stan, n) ? { pkt: 12 } : null), czesci: (stan, n) => [{ opis: 'Miej w strefie wpływów 5 krajów', jest: Z.strefa(stan, n).length, cel: 5 }] },
    region: { nazwa: 'Przyczółek', nowe: (stan, n) => (Z.mocarstwo(stan, n) ? { pkt: 10 } : null), czesci: (stan, n) => [{ opis: 'Miej w strefie wpływów 3 kraje z jednego regionu', jest: wRegionie(stan, n), cel: 3 }] },
    dzialania: { nazwa: 'Długie ręce', nowe: (stan, n, N) => (Z.mocarstwo(stan, n) ? { start: N.licz.wplywy || 0, pkt: 8 } : null), czesci: (stan, n, N, z) => [{ opis: 'Wykonaj 25 działań w walce o wpływy', jest: (N.licz.wplywy || 0) - z.start, cel: 25 }] }
  });
  if (typeof module !== 'undefined') module.exports = WP;
})(typeof window !== 'undefined' ? window : globalThis);
