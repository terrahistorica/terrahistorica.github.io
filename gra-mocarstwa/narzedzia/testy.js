// ============================================================================
//  MOCARSTWA – testy gry
//  Uruchomienie (w terminalu VS Code, w folderze gra-mocarstwa):
//      node narzedzia/testy.js            – szybki zestaw (kilkanaście sekund)
//      node narzedzia/testy.js dlugi      – dłuższe partie (ok. pół minuty)
//  Na końcu wypisuje, ile sprawdzeń przeszło. Kod wyjścia 1 = coś nie działa.
// ============================================================================
'use strict';
const path = require('path');
const G = (...p) => path.join(__dirname, '..', ...p);
globalThis.window = globalThis;
require(G('scenariusze', '2026.js')); require(G('scenariusze', '1936.js')); require(G('scenariusze', 'bonusy-stale.js')); require(G('scenariusze', 'eksport.js')); require(G('scenariusze', 'zloza.js'));
const M = require(G('js', 'logika.js')); require(G('js', 'ai.js'));
const DLUGI = process.argv.includes('dlugi');

let dobre = 0, zle = 0;
const ok = (opis, warunek) => { if (warunek) dobre++; else zle++; console.log((warunek ? '  ✔ ' : '  ✘ BŁĄD: ') + opis); };
const blisko = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const naglowek = t => console.log('\n' + t);

// ---------------------------------------------------------------------------
// Czy stan gry jest spójny? Zwraca listę usterek (pusta = wszystko dobrze).
function usterki(stan) {
  const u = [];
  for (const k of stan.kontrakty) if (!stan.narody[k.od] || !stan.narody[k.dla] || k.od === k.dla || !M.SUROWCE[k.s] || !Number.isInteger(k.ile) || k.ile < 1 || !(k.cena > 0) || !(k.zostalo >= 1) || !M.ZASADY.kontrakty.czas[k.tury]) u.push('zły kontrakt ' + JSON.stringify(k));
  if (new Set(stan.kontrakty.map(k => k.id)).size !== stan.kontrakty.length) u.push('powtórzone numery kontraktów');
  for (const w of stan.wojny) for (const k of ['a', 'b']) if ((w['p' + k] && !M.POSTAWY[w['p' + k]]) || !((w['o' + k] || 0) >= 0 && (w['o' + k] || 0) <= M.ZASADY.pozycyjna.okopyMax)) u.push('zła postawa albo okopy ' + JSON.stringify(w));
  for (const x of stan.pakty || []) if (!stan.narody[x.a] || !stan.narody[x.b] || x.a === x.b || !(x.do > x.od)) u.push('zły pakt ' + JSON.stringify(x));
  for (const k of stan.kontyngenty) if (!stan.narody[k.od] || !stan.narody[k.dla] || !Object.keys(k.dal).length || Object.values(k.dal).some(x => !(x > 0)) || Object.values(k.wzial).some(x => !(x >= 0))) u.push('zły kontyngent ' + JSON.stringify(k));
  for (const [n, N] of Object.entries(stan.narody)) {
    const ziemie = M.terytoriaNarodu(stan, n), p = (zle, opis) => { if (zle) u.push(N.nazwa + ': ' + opis); };
    p(N.zyje && !ziemie.length, 'żyje bez ziemi'); p(!N.zyje && ziemie.length, 'nie żyje, a ma ziemię');
    p(N.zyje && stan.t[N.stolica].w !== n, 'stolica w cudzych rękach');
    p(!(N.skarb >= -0.05) || !Number.isFinite(N.skarb), 'skarb ' + N.skarb);
    for (const s in N.sur) p(!(N.sur[s] >= 0) || !Number.isFinite(N.sur[s]), 'surowiec ' + s + ' = ' + N.sur[s]);
    for (const k in N.d) p(!Number.isInteger(N.d[k]) || N.d[k] > 10 || N.d[k] < (M.DZIALY[k].minus ? 0 : -5), 'dział ' + k + ' = ' + N.d[k]);
    for (const k in N.ul) p(!(N.ul[k] >= 0 && N.ul[k] < 1), 'ułamek ' + k + ' = ' + N.ul[k]);
    const bud = Object.values(N.bud).reduce((a, b) => a + b, 0) + Object.values(N.kopalnie).reduce((a, b) => a + b, 0) + Object.values(N.szyby).reduce((a, b) => a + b, 0);
    p(Object.values(N.kopalnie).concat(Object.values(N.szyby)).some(x => !(x > 0)) || Object.values(N.urobek).some(x => !(x >= 0 && x < 1)), 'kopalnie / urobek');
    p(bud !== N.obiekty.length + N.czeka.length, `budynków ${bud}, a znaczników ${N.obiekty.length} + ${N.czeka.length} czekających`);
    if (N.zyje) for (const o of N.obiekty) p(stan.t[o.t].w !== n, 'budynek na cudzej ziemi');
    for (const o of N.obiekty) p(o.poz !== undefined && !(Number.isInteger(o.poz) && o.poz >= 1 && o.poz <= M.maxPoziomBudynku()), 'poziom budynku ' + o.poz);
    for (const k of M.WOJSKA) p(N.d[k] < M.ZASADY.minWojsko, 'wojska poniżej minimum: ' + k + ' = ' + N.d[k]);
    p(!(N.bank.ile >= 0) || !(N.bank.premia >= 0), 'bank złota');
    p(!Number.isFinite(M.podatki(stan, n).netto) || M.podatki(stan, n).netto < 0, 'podatki');
    p(!Number.isFinite(M.potega(stan, n)), 'potęga');
    p(Object.values(N.licz).some(x => !(x >= 0)), 'liczniki');
    p(N.spec.length > M.WOJSKA.length || new Set(N.spec).size !== N.spec.length, 'więcej niż jedna operacja specjalna jednego rodzaju wojsk w turze');
    p(N.dostawy.some(d => !M.SUROWCE[d.s] || !(d.ile > 0) || !(d.za >= 1)), 'dostawy');
    p(Object.entries(N.eksport || {}).some(([x, e]) => !M.SUROWCE[x] || !Number.isInteger(e.ile) || e.ile < 0 || e.ile > M.ZASADY.kontrakty.eksportMax || !Array.isArray(e.zakaz)), 'oferta eksportu');
    p(N.tarcze.length > M.ZASADY.ochrona.max || N.tarcze.some(d => !Number.isInteger(d)), 'tarcze ochronne');
    p(!Number.isInteger(N.glowice) || N.glowice < 0 || N.glowice > M.PRZEROB.glowica.max, 'głowice');
    const Zd = N.zad;
    if (Zd) {
      p(Zd.male.length !== M.ZASADY.zadania.male, 'liczba małych zadań');
      p(Zd.pkt !== Zd.zrobione.reduce((a, z) => a + z.pkt, 0), 'punkty zadań nie zgadzają się z listą wykonanych');
      const typy = Zd.male.filter(Boolean).map(z => z.t);
      p(new Set(typy).size !== typy.length, 'dwa małe zadania tego samego typu');
      for (const z of [Zd.duze].concat(Zd.male).filter(Boolean)) { const i = M.zadanieInfo(stan, n, z); p(!i.czesci.length || i.czesci.some(c => !Number.isFinite(c.p) || c.p < 0 || c.p > 1), 'postęp zadania ' + z.t); }
    }
  }
  for (const w of stan.wojny) if (!stan.narody[w.a].zyje || !stan.narody[w.b].zyje) u.push('wojna z nieistniejącym państwem');
  for (const x of stan.umowy) if (!stan.narody[x.a].zyje || !stan.narody[x.b].zyje || M.wWojnie(stan, x.a, x.b)) u.push('umowa handlowa z wrogiem albo nieistniejącym państwem');
  for (const b of stan.blokady.concat(stan.blokadyMorskie)) if (!stan.narody[b.kto].zyje || !stan.narody[b.cel].zyje) u.push('blokada nieistniejącego państwa');
  for (const z of stan.satelity) if (!stan.narody[z.s] || !stan.narody[z.p] || z.s === z.p || M.wWojnie(stan, z.s, z.p) || stan.satelity.filter(x => x.s === z.s).length > 1) u.push('zła zależność państwa satelickiego');
  for (const z of stan.satelity) if (stan.narody[z.s].zyje && stan.narody[z.p].zyje && stan.sojusze.some(g => g.czlonkowie.includes(z.s))) u.push('państwo satelickie w sojuszu');
  for (const k of stan.koncesje) if (!M.KONCESJE[k.typ] || !stan.narody[k.od] || !stan.narody[k.dla] || k.od === k.dla || !Number.isInteger(k.do)) u.push('zła koncesja');
  for (const o of stan.opozycja) if (!stan.narody[o.od] || !stan.narody[o.cel] || o.od === o.cel || !stan.narody[o.od].zyje || !stan.narody[o.cel].zyje) u.push('złe finansowanie opozycji');
  for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje && (stan.opozycja.filter(o => o.od === n).length > M.ZASADY.opozycja.max || !(M.ziemie(stan, n) >= 0))) u.push(stan.narody[n].nazwa + ': opozycja / ziemie');
  for (const b of stan.blokadySzlakow) if (!M.SZLAKI[b.szlak] || !stan.narody[b.kto].zyje || !Number.isInteger(b.do)) u.push('zła blokada szlaku morskiego');
  for (const i of stan.inwestycje) {
    if (!stan.narody[i.od].zyje || !stan.narody[i.w].zyje || i.od === i.w) u.push('firma zagraniczna nieistniejącego państwa');
    else if (stan.t[i.t].w !== i.w) u.push('firma zagraniczna na ziemi, która zmieniła właściciela');
  }
  for (const n of Object.keys(stan.narody)) {
    const moje = stan.inwestycje.filter(i => i.od === n);
    if (moje.length > M.ZASADY.inwestycje.max || Object.values(moje.reduce((a, i) => (a[i.w] = (a[i.w] || 0) + 1, a), {})).some(x => x > M.ZASADY.inwestycje.naPanstwo)) u.push(stan.narody[n].nazwa + ': za dużo firm zagranicznych');
  }
  if (JSON.stringify(JSON.parse(JSON.stringify(stan))) !== JSON.stringify(stan)) u.push('stan nie przechodzi zapisu i wczytania');
  return u;
}
// gra jednego człowieka: wybiera zestaw i zaczyna pierwszą turę
function gra(kto, ziarno = 5, scenariusz = '2026') {
  const s = M.nowaGra({ scenariusz, gracze: [].concat(kto), ziarno });
  for (const n of [].concat(kto)) M.akcja(s, n, { typ: 'wybierzZestaw', i: 0 });
  M.dalej(s);
  return s;
}
// Inne państwa (komputer) też inwestują, wymuszają koncesje, mają satelitów i finansują opozycję – testy liczą tylko to, co dotyczy Polski
const inwPOL = s => s.inwestycje.filter(i => i.od === 'POL');
const koncPOL = s => s.koncesje.filter(x => x.dla === 'POL');
const satPOL = s => s.satelity.filter(x => x.p === 'POL' || x.s === 'POL');
const opoPOL = s => s.opozycja.filter(o => o.od === 'POL');
// oddaje ruch wskazanemu państwu / zaczyna jego turę od nowa (podatki, dostawy, kontrakty)
const naTure = (s, n) => { s.kolej = s.kolejnosc.indexOf(n); s.narody[n].zestawy = null; };
const poczatekTury = (s, n) => { naTure(s, n); s.narody[n].tura = 0; M.rozpocznijTure(s); };
const ustawRelacje = (s, a, b, ile) => { s.relacje[[a, b].sort().join('|')] = ile; };
const kopia = s => JSON.parse(JSON.stringify(s));
const POZ = M.ZASADY.rozbudowa.poziomy, P1 = POZ[1];   // mnożniki poziomów budynków; nowy budynek = poziom 1
const bogaty = (s, n, kasa = 5000, sur = 20) => { s.narody[n].skarb = kasa; for (const x in s.narody[n].sur) s.narody[n].sur[x] = sur; };

// ---------------------------------------------------------------------------
naglowek('1. Start gry i państwa');
{
  const s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 }), N = Object.values(s.narody);
  ok('22 grywalne państwa w 2026, 16 w 1936', window.SCENARIUSZE['2026'].grywalne.length === 22 && window.SCENARIUSZE['1936'].grywalne.length === 16);
  ok('każde grywalne państwo ma 2 stałe bonusy i zdolność specjalną', N.filter(x => x.zdolnosc && x.stale && Object.keys(x.stale).length === 2).length === 22);
  ok('równy start: ten sam skarb i zapasy, brak sojuszy i wojen', N.every(x => x.skarb === N[0].skarb && x.sur.ropa === N[0].sur.ropa) && !s.wojny.length && !s.sojusze.length);
  ok('pięć zestawów bonusów: 3 odkryte i 2 zakryte', (() => { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 1 }).narody.POL.zestawy; return g.length === 5 && g.filter(z => z.ukryty).length === 2; })());
  ok('każdy zestaw ma wszystkie 9 działów', M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 2 }).narody.POL.zestawy.every(z => Object.keys(M.DZIALY).every(k => k in z.b)));
  ok('stan świeżej gry jest spójny', usterki(s).length === 0);
}

naglowek('2. Zdolności specjalne');
{
  let s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 });
  const z = n => s.narody[n];
  const bezModyfikatorow = (n, f) => { const N = z(n), k = N.d.korupcja, t = N.d.technologia; N.d.korupcja = 0; N.d.technologia = 0; const w = f(); N.d.korupcja = k; N.d.technologia = t; return w; };
  const krok = (n, d) => { const L = z(n).d[d]; z(n).d[d] = 0; const w = bezModyfikatorow(n, () => M.kosztRozwoju(s, n, d).pieniadze); z(n).d[d] = L; return w; };
  const bud = (n, typ, tryb) => bezModyfikatorow(n, () => M.kosztBudowy(s, n, typ, tryb));
  ok('Chiny: zero korupcji', z('CHN').d.korupcja === 0);
  ok('Francja: elektrownia atomowa od początku', z('FRA').bud.elektrownia === 1);
  ok('Rosja, Brazylia, Indonezja, Arabia Saudyjska: własne wydobycie', M.wydobycie(s, 'RUS').gaz >= 1 && M.wydobycie(s, 'BRA').zelazo >= 1 && M.wydobycie(s, 'IDN').kobalt >= 1 && M.wydobycie(s, 'SAU').ropa >= 1);
  ok('Ukraina broni się lepiej niż inni', M.premiaObroncy(s, 'UKR') > M.premiaObroncy(s, 'POL'));
  ok('Wielka Brytania sprzedaje surowce za 85%, pozostali za 60%', blisko(M.cenaSprzedazy(s, 'GBR', 'wegiel'), 0.85 * M.SUROWCE.wegiel.cena) && blisko(M.cenaSprzedazy(s, 'POL', 'wegiel'), 0.6 * M.SUROWCE.wegiel.cena));
  ok('Pakistan: mobilizacja bez surowców', Object.keys(M.kosztMobilizacji(s, 'PAK').sur).length === 0 && Object.keys(M.kosztMobilizacji(s, 'POL').sur).length > 0);
  ok('Polska: rozwój wojska tańszy o 30%', blisko(krok('POL', 'wojsko'), 0.7 * krok('DEU', 'wojsko'), 0.11));
  ok('Japonia: rozwój technologii tańszy o 30%', blisko(krok('JPN', 'technologia'), 0.7 * krok('DEU', 'technologia'), 0.11));
  ok('Niemcy budują firmę o turę szybciej', bud('DEU', 'firma', 'budowa').tury === bud('POL', 'firma', 'budowa').tury - 1);
  ok('Korea Południowa: odkup budynków tańszy o 30%', blisko(bud('KOR', 'firma', 'kupno').pieniadze, 0.7 * bud('POL', 'firma', 'kupno').pieniadze, 0.11));
  ok('Egipt: opłaty za Kanał Sueski', M.podatki(s, 'EGY').inne > 0 && M.podatki(s, 'POL').inne === 0);
  s.blokady.push({ c: 'suez', kto: 'EGY', cel: 'IRN', do: null }, { c: 'suez', kto: 'EGY', cel: 'POL', do: null });
  ok('Iran odporny na blokady cieśnin', M.blokadySurowcow(s, 'IRN').size === 0 && M.blokadySurowcow(s, 'POL').size > 0);
  // Izrael: +20 agentów co turę (0,2 kroku)
  s = M.nowaGra({ scenariusz: '2026', gracze: ['ISR', 'USA'], ziarno: 5 });
  for (const n of ['ISR', 'USA']) M.akcja(s, n, { typ: 'wybierzZestaw', i: 0 });
  let n = M.dalej(s), pomiary = [], karta = null;
  const bezZdolnosci = g => { const k = kopia(g); k.narody.USA.zdolnosc = null; return k; };
  for (let i = 0; i < 14 && n; i++) {
    if (n === 'ISR') pomiary.push([s.runda, s.narody.ISR.d.wywiadZ + s.narody.ISR.ul.wywiadZ]);
    if (n === 'USA' && karta === null) karta = blisko(M.cenaKontraktu(s, 'USA', 'IRQ', 'ropa', 4).cena / M.cenaKontraktu(bezZdolnosci(s), 'USA', 'IRQ', 'ropa', 4).cena, 0.9, 0.01);
    M.akcja(s, n, { typ: 'koniecTury' }); n = M.dalej(s);
  }
  const [a, b] = [pomiary[0], pomiary[pomiary.length - 1]];
  ok(`Izrael: +20 agentów co turę (po ${b[0] - a[0]} turach +${Math.round((b[1] - a[1]) * 100)})`, b[0] > a[0] && blisko(b[1] - a[1], 0.2 * (b[0] - a[0]), 1e-6));
  ok('USA: kontrakty surowcowe tańsze o 10%', karta === true);
}

naglowek('3. Kontrakty surowcowe, sprzedaż i bank złota');
{
  const R = M.ZASADY, K = R.kontrakty, s = gra('POL'), N = s.narody.POL;
  bogaty(s, 'POL');
  // rynek jak na samym początku gry: bez kontraktów i ofert, które komputer zdążył złożyć przed turą gracza
  s.kontrakty = []; for (const X of Object.values(s.narody)) { X.eksport = {}; X.krajowy = {}; }
  const moc = M.scen(s).grywalne, oferty = M.ofertyKontraktow(s, 'POL');
  ok('kart surowców już nie ma, są oferty kontraktów na każdy surowiec', N.karty === undefined && !M.akcja(s, 'POL', { typ: 'zamow', karta: 0 }).ok && Object.keys(M.SUROWCE).every(x => oferty.some(o => o.s === x && o.podaz > 0)));
  ok('eksporterami są zwykłe państwa; mocarstwo sprzedaje dopiero to, co samo wystawi (start zostaje równy)', oferty.every(o => !moc.includes(o.od)) && moc.every(m => Object.keys(M.SUROWCE).every(x => M.podazEksportu(s, m, x) === 0)));
  { const sumy = {}; for (const o of oferty) sumy[o.s] = (sumy[o.s] || 0) + o.podaz;
    ok('łączna podaż surowca zależy od liczby mocarstw, a poziomy z pliku dzielą ją między eksporterów', Object.keys(M.SUROWCE).every(x => Math.abs(sumy[x] - moc.length * K.podaz[x]) <= Math.max(3, 0.35 * moc.length * K.podaz[x]))
      && (() => { const ropa = oferty.filter(o => o.s === 'ropa').sort((a, b) => b.podaz - a.podaz); return ropa[0].od === 'IRQ' && ropa[0].podaz > ropa[ropa.length - 1].podaz; })()); }
  // --- cena
  const cena = (g, tury = 4, od = 'IRQ', x = 'ropa') => M.cenaKontraktu(g, 'POL', od, x, tury);
  { const g = kopia(s), c0 = M.SUROWCE.ropa.cena;
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne); const baza = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.przyjazne); const przyj = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne - 1); const chlod = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.minRelacje - 1); const odm = cena(g).odmowa;
    ustawRelacje(g, 'POL', 'IRQ', K.minRelacje); const naStyk = cena(g).odmowa;
    ok('cena zależy od relacji: przyjazne −10%, zwykłe cena bazowa, chłodne +15%, bardzo złe – odmowa', blisko(baza, c0, 0.011) && blisko(przyj, c0 * 0.9, 0.011) && blisko(chlod, c0 * 1.15, 0.011) && !!odm && !naStyk
      && !M.akcja((ustawRelacje(g, 'POL', 'IRQ', K.minRelacje - 1), g), 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 }).ok);
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne);
    ok('dłuższy kontrakt jest tańszy: 8 tur −5%, 12 tur −10%', blisko(cena(g, 8).cena, c0 * 0.95, 0.011) && blisko(cena(g, 12).cena, c0 * 0.9, 0.011) && !M.akcja(g, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 5 }).ok);
    g.kryzys = { typ: 'kryzysNaftowy', do: g.runda + 3 };
    ok('kryzys naftowy: ropa w nowych kontraktach i na czarnym rynku droższa o 60%', blisko(cena(g).cena, c0 * 1.6, 0.011) && blisko(M.cenaCzarnegoRynku(g, 'POL', 'ropa'), c0 * K.czarny.cena * 1.6, 0.011) && blisko(M.cenaKontraktu(g, 'POL', 'ZAF', 'wegiel', 4).cena, M.cenaKontraktu(s, 'POL', 'ZAF', 'wegiel', 4).cena, 0.001));
    g.kryzys = null; g.satelity.push({ s: 'IRQ', p: 'POL', od: 1 }); ustawRelacje(g, 'POL', 'IRQ', -60);
    ok('państwo satelickie nie odmawia patronowi i sprzedaje mu 25% taniej', !cena(g).odmowa && blisko(cena(g).cena, c0 * 1.15 * (1 - K.rabatSatelity), 0.011));
    g.umowy.push({ a: 'POL', b: 'IRQ', od: 1 }); ustawRelacje(g, 'POL', 'IRQ', 100);
    ok('kontraktu nie da się od razu odsprzedać z zyskiem (nawet przy wszystkich zniżkach naraz)', Object.keys(M.SUROWCE).every(x => oferty.filter(o => o.s === x).every(o => { const k2 = kopia(g); k2.satelity.push({ s: o.od, p: 'POL', od: 1 }); k2.umowy.push({ a: 'POL', b: o.od, od: 1 }); ustawRelacje(k2, 'POL', o.od, 100); return M.cenaKontraktu(k2, 'POL', o.od, x, 12).cena > M.cenaSprzedazy(k2, 'POL', x); })));
  }
  // --- podpisanie i dostawy
  const of = oferty.filter(o => o.s === 'ropa' && !o.odmowa && !o.ladem && o.wolne >= 3).sort((a, b) => b.wolne - a.wolne)[0];
  const D = s.narody[of.od], skarb0 = N.skarb, skarbD = D.skarb, wolne0 = M.wolnyEksport(s, of.od, 'ropa'), c4 = M.cenaKontraktu(s, 'POL', of.od, 'ropa', 4).cena, rel0 = M.relacja(s, 'POL', of.od);
  const w = M.akcja(s, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 2, tury: 4 }), kon = M.kontraktyNarodu(s, 'POL')[0];
  ok('kontrakt: sam wybierasz ilość na turę, pierwsza dostawa wyrusza od razu i jest płatna z góry', w.ok && kon && kon.ile === 2 && kon.cena === c4 && kon.zostalo === 3 && N.dostawy.some(d => d.s === 'ropa' && d.ile === 2 && d.za === 1 && d.k === kon.id) && blisko(skarb0 - N.skarb, 2 * c4, 0.06));
  ok(`eksporter zarabia (${Math.round(K.zyskEksportera * 100)}% ceny), jego wolna podaż maleje, relacje +${K.relacje}`, blisko(D.skarb - skarbD, 2 * c4 * K.zyskEksportera, 0.06) && M.wolnyEksport(s, of.od, 'ropa') === wolne0 - 2 && M.sprzedane(s, of.od, 'ropa') >= 2 && M.relacja(s, 'POL', of.od) === rel0 + K.relacje && M.zKontraktow(s, 'POL', 'ropa') === 2);
  ok('nie kupisz więcej, niż eksporter ma jeszcze wolne', !M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 1, tury: 4 }).ok && M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 2, tury: 4 }).ok && !M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 0, tury: 4 }).ok);
  { const g = kopia(s); M.akcja(g, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 2, tury: 4 }); naTure(g, 'DEU'); bogaty(g, 'DEU');
    const odm = M.akcja(g, 'DEU', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 1, tury: 4 });
    ok('podaż eksportera jest wspólna dla wszystkich kupców: kto pierwszy, ten lepszy', !odm.ok && /sprzedany/.test(odm.blad) && M.ofertyKontraktow(g, 'DEU', 'ropa').find(o => o.od === of.od).wolne === 0); }
  { const g = kopia(s), X = g.narody.POL, ropa0 = X.sur.ropa; X.sur.ropa = 0; const sk = X.skarb, pod = M.podatki(g, 'POL');
    poczatekTury(g, 'POL');
    ok('na początku tury poprzednia dostawa dociera, a następna wyrusza (płatność co turę)', M.kontraktyNarodu(g, 'POL')[0].zostalo === 2 && X.dostawy.filter(d => d.k === kon.id).length === 1 && X.raport.some(t => /Kontrakt: Ropa/.test(t)) && X.sur.ropa >= 2 - M.zuzycie(g, 'POL').razem.ropa && X.skarb < sk + pod.netto + pod.inne + 0.01);
    poczatekTury(g, 'POL'); ok('kontrakt na 4 tury to 4 dostawy', M.kontraktyNarodu(g, 'POL').length === 1 && M.kontraktyNarodu(g, 'POL')[0].zostalo === 1);
    poczatekTury(g, 'POL'); ok('po ostatniej dostawie kontrakt wygasa i zwalnia podaż eksportera', M.kontraktyNarodu(g, 'POL').length === 0 && X.raport.some(t => /Kontrakt wygasł/.test(t)) && X.dostawy.some(d => d.k === kon.id) && usterki(g).length === 0); }
  // --- limit
  { const g = kopia(s), X = g.narody.POL, lim = () => M.limitKontraktow(g, 'POL');
    X.d.dyplomacja = 0; X.bud.port = 0; const l0 = lim();
    X.d.dyplomacja = 2; const l2 = lim(); X.d.dyplomacja = 5; const l5 = lim(); X.d.dyplomacja = 0; X.bud.port = 1; const lp = lim(); X.obiekty.push({ typ: 'port', s: null, t: 'POL', p: [52, 20], poz: 2 }); const lp2 = lim(); X.obiekty.pop(); X.bud.port = 0; g.umowy.push({ a: 'POL', b: 'CZE', od: 1 }); const lu = lim();
    ok('limit kontraktów: 3 na start, +1 za każde 20 placówek dyplomatycznych, +1 za nowy port (+2 po rozbudowie), +1 za umowę handlową', l0 === K.limit && l2 === l0 + 1 && l5 === l0 + 2 && lp === l0 + Math.floor(K.port * P1) && lp2 === l0 + K.port && lu === l0 + K.umowa);
    g.umowy = []; const inne = oferty.filter(o => !o.odmowa && o.wolne >= 1 && o.od !== of.od); let podpisane = 1, ost = null;
    for (const o of inne) { ost = M.akcja(g, 'POL', { typ: 'kontrakt', od: o.od, s: o.s, ile: 1, tury: 4 }); if (ost.ok) podpisane++; else break; }
    ok('ponad limit kontraktu się nie podpisze', podpisane === l0 && ost && !ost.ok && /limit/.test(ost.blad) && M.wolneKontrakty(g, 'POL') === 0); }
  // --- zerwanie, brak zapłaty, blokada, wojna
  { const g = kopia(s), X = g.narody.POL, sk = X.skarb, skD = g.narody[of.od].skarb, r = M.relacja(g, 'POL', of.od);
    const z = M.akcja(g, 'POL', { typ: 'zerwijKontrakt', id: kon.id }), kara = K.kara * 2 * c4;
    ok(`zerwanie kontraktu: kara = ${K.kara} dostawy dla dostawcy, relacje −${K.relacjeZerwania}`, z.ok && M.kontraktyNarodu(g, 'POL').length === 0 && blisko(sk - X.skarb, kara, 0.06) && blisko(g.narody[of.od].skarb - skD, kara, 0.06) && M.relacja(g, 'POL', of.od) === r - K.relacjeZerwania && !M.akcja(g, 'POL', { typ: 'zerwijKontrakt', id: kon.id }).ok); }
  { const g = kopia(s), X = g.narody.POL, r = M.relacja(g, 'POL', of.od); g.kontrakty[0].cena = 99999;
    poczatekTury(g, 'POL'); const pierwszy = M.kontraktyNarodu(g, 'POL').length === 1 && g.kontrakty[0].brak === 1 && !X.dostawy.some(d => d.k === kon.id) && X.raport.some(t => /brak .* na dostawę/.test(t));
    poczatekTury(g, 'POL');
    ok('nieopłacona dostawa przepada, a druga z rzędu zrywa kontrakt z karą', pierwszy && M.kontraktyNarodu(g, 'POL').length === 0 && M.relacja(g, 'POL', of.od) === r - K.relacjeZerwania && X.skarb >= 0 && usterki(g).length === 0); }
  { const g = kopia(s), X = g.narody.POL; g.blokadySzlakow.push({ szlak: M.szlakNarodu(g, 'POL'), kto: 'ARG', do: g.runda + 3 });
    const bez = kopia(s); poczatekTury(bez, 'POL'); poczatekTury(g, 'POL');
    ok('zablokowany szlak morski wstrzymuje dostawę: nie płacisz, ale czas kontraktu biegnie', !!M.szlakZablokowany(g, 'POL') && M.kontraktyNarodu(g, 'POL')[0].zostalo === 2 && !X.dostawy.some(d => d.k === kon.id) && X.raport.some(t => /wstrzymana/.test(t)) && blisko(X.skarb - bez.narody.POL.skarb, 2 * c4, 0.06)); }
  { const g = kopia(s); M.akcja(g, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 3, tury: 8 }); naTure(g, 'IRN'); M.akcja(g, 'IRN', { typ: 'wojna', cel: of.od });
    const przed = g.narody.POL.skarb; poczatekTury(g, 'POL'); const nowe = g.narody.POL.dostawy.filter(d => d.s === 'ropa' && d.k);
    ok('dostawca w stanie wojny przysyła połowę (i tylko za tyle płacisz)', M.wWojnie(g, 'IRN', of.od) && nowe.map(d => d.ile).sort().join() === '1,2' && M.kontraktyNarodu(g, 'POL').length === 2); }
  { const g = kopia(s), sk = g.narody.POL.skarb; g.narody.POL.d.wojsko = 9; M.akcja(g, 'POL', { typ: 'wojna', cel: of.od });
    ok('wojna między stronami zrywa kontrakt bez kary', M.wWojnie(g, 'POL', of.od) && g.kontrakty.length === 0 && g.narody.POL.skarb === sk && !M.akcja(g, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 1, tury: 4 }).ok); }
  // --- zdobyte złoża
  { const g = kopia(s), zl = M.zlozaNarodu(g, 'IRQ').ropa; M.akcja(g, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 });
    const mial = g.kontrakty.filter(k => k.od === 'IRQ').length; for (const t of M.terytoriaNarodu(g, 'IRQ')) if (t !== g.narody.IRQ.stolica || true) g.t[t].w = 'SYR'; g.narody.IRQ.zyje = false;
    poczatekTury(g, 'POL');
    ok('kto zdobędzie terytorium eksportera, przejmuje jego eksport; stare kontrakty wygasają bez kary', mial >= 1 && zl > 0 && !g.kontrakty.some(k => k.od === 'IRQ') && M.podazEksportu(g, 'SYR', 'ropa') === zl && M.ofertyKontraktow(g, 'POL', 'ropa').some(o => o.od === 'SYR' && o.podaz === zl));
    for (const t of Object.keys(g.t)) if (g.t[t].w === 'SYR' && M.zlozaTerytorium(g, t).ropa) g.t[t].w = 'POL';
    ok('mocarstwo, które zdobyło złoża, dostaje połowę ich eksportu do magazynów (jak z kopalni)', blisko(M.wydobycie(g, 'POL').ropa, zl * K.zdobyte) && M.podazEksportu(g, 'POL', 'ropa') === 0); }
  // --- oferta eksportu mocarstwa
  { const g = kopia(s), X = g.narody.POL, G = g.narody.DEU; naTure(g, 'DEU'); bogaty(g, 'DEU');
    const e = M.akcja(g, 'DEU', { typ: 'eksport', s: 'wegiel', ile: 4 });
    naTure(g, 'POL'); ustawRelacje(g, 'POL', 'DEU', K.chlodne); const cw = M.cenaKontraktu(g, 'POL', 'DEU', 'wegiel', 4).cena, skG = G.skarb;
    const k1 = M.akcja(g, 'POL', { typ: 'kontrakt', od: 'DEU', s: 'wegiel', ile: 3, tury: 4 });
    ok('mocarstwo wystawia ofertę eksportu, a kupiec sam podpisuje kontrakt; towar idzie z magazynów sprzedawcy, który dostaje całą cenę', e.ok && k1.ok && G.sur.wegiel === 17 && blisko(G.skarb - skG, 3 * cw, 0.06) && M.wolnyEksport(g, 'DEU', 'wegiel') === 1 && M.ofertyKontraktow(g, 'POL', 'wegiel').some(o => o.od === 'DEU' && o.ladem));
    naTure(g, 'DEU');
    ok('oferty nie da się obniżyć poniżej podpisanych kontraktów ani wystawić ponad limit', !M.akcja(g, 'DEU', { typ: 'eksport', s: 'wegiel', ile: 2 }).ok && M.akcja(g, 'DEU', { typ: 'eksport', s: 'wegiel', ile: 3 }).ok && !M.akcja(g, 'DEU', { typ: 'eksport', s: 'wegiel', ile: K.eksportMax + 1 }).ok && !M.akcja(g, 'DEU', { typ: 'eksport', s: 'xx', ile: 1 }).ok);
    ok('sprzedawca może wskazać, komu nie sprzedaje', M.akcja(g, 'DEU', { typ: 'eksport', s: 'gaz', ile: 2, zakaz: ['POL', 'xx', 'DEU'] }).ok && G.eksport.gaz.zakaz.join() === 'POL' && (naTure(g, 'POL'), !M.akcja(g, 'POL', { typ: 'kontrakt', od: 'DEU', s: 'gaz', ile: 1, tury: 4 }).ok) && (naTure(g, 'FRA'), bogaty(g, 'FRA'), M.akcja(g, 'FRA', { typ: 'kontrakt', od: 'DEU', s: 'gaz', ile: 1, tury: 4 }).ok));
    const g2 = kopia(g); g2.narody.DEU.sur.wegiel = 0; poczatekTury(g2, 'POL'); const raz1 = g2.kontrakty.some(k => k.od === 'DEU' && k.dla === 'POL' && k.pusto === 1); g2.narody.DEU.sur.wegiel = 0; poczatekTury(g2, 'POL');
    ok('gdy sprzedawca dwa razy z rzędu nie ma towaru, kontrakt wygasa', raz1 && !g2.kontrakty.some(k => k.od === 'DEU' && k.dla === 'POL'));
    naTure(g, 'DEU'); const zr = M.akcja(g, 'DEU', { typ: 'zerwijKontrakt', id: g.kontrakty.find(k => k.od === 'DEU' && k.dla === 'POL').id });
    ok('sprzedawca też może zerwać kontrakt – wtedy to on płaci karę', zr.ok && !g.kontrakty.some(k => k.od === 'DEU' && k.dla === 'POL') && usterki(g).length === 0); }
  // --- czarny rynek i rynek krajowy
  { const g = kopia(s), X = g.narody.POL, sk = X.skarb, c = M.cenaCzarnegoRynku(g, 'POL', 'uran');
    const a1 = M.akcja(g, 'POL', { typ: 'czarnyRynek', s: 'uran', ile: K.czarny.ile + 1 }), a2 = M.akcja(g, 'POL', { typ: 'czarnyRynek', s: 'uran', ile: K.czarny.ile }), a3 = M.akcja(g, 'POL', { typ: 'czarnyRynek', s: 'ropa', ile: 1 });
    ok(`czarny rynek: najwyżej ${K.czarny.ile} jednostek, raz na turę, za ${K.czarny.cena}× cenę, dostawa w następnej turze`, !a1.ok && a2.ok && !a3.ok && blisko(c, M.SUROWCE.uran.cena * K.czarny.cena, 0.011) && blisko(sk - X.skarb, K.czarny.ile * c, 0.06) && X.dostawy.some(d => d.s === 'uran' && d.ile === K.czarny.ile && d.za === 1));
    naTure(g, 'CZE'); bogaty(g, 'CZE', 500, 0);
    g.narody.CZE.krajowy = {}; g.narody.CZE.dostawy = [];
    ok('zwykłe państwo nie podpisuje kontraktów – kupuje na rynku krajowym i nie zabiera podaży', !M.akcja(g, 'CZE', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 }).ok && !M.akcja(g, 'CZE', { typ: 'czarnyRynek', s: 'ropa', ile: 1 }).ok && !M.akcja(g, 'CZE', { typ: 'eksport', s: 'ropa', ile: 1 }).ok
      && M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'ropa', ile: 5 }).ok && M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'gaz', ile: 5 }).ok && !M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'wegiel', ile: 5 }).ok && g.narody.CZE.dostawy.length === 2
      && (naTure(g, 'POL'), !M.akcja(g, 'POL', { typ: 'zaopatrzenie', s: 'ropa', ile: 5 }).ok)); }
  ok('stan gry po kontraktach jest spójny', usterki(s).length === 0);
  // bank złota
  s.narody.POL.sur.zloto = 10;
  ok('wpłata złota do banku', M.akcja(s, 'POL', { typ: 'bankWplac', ile: 10 }).ok && s.narody.POL.bank.ile === 10 && s.narody.POL.sur.zloto === 0);
  const przed = M.wartoscBanku(s, 'POL');
  for (let i = 0; i < 4; i++) { M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s); }
  ok(`złoto w banku drożeje o ${Math.round(R.bank.procent * 100)}% co turę (po 4 turach +${Math.round(s.narody.POL.bank.premia * 100)}%)`, blisko(s.narody.POL.bank.premia, 4 * R.bank.procent) && M.wartoscBanku(s, 'POL') > przed);
  const skarb = s.narody.POL.skarb, wart = M.wartoscBanku(s, 'POL', 5);
  ok('sprzedaż z banku wypłaca wartość z premią', M.akcja(s, 'POL', { typ: 'bankSprzedaj', ile: 5 }).ok && blisko(s.narody.POL.skarb, skarb + wart, 0.11));
  s.narody.POL.sur.zloto = 0;
  ok('wypłata do magazynu: złoto wraca bez premii', M.akcja(s, 'POL', { typ: 'bankWyplac', ile: 5 }).ok && s.narody.POL.sur.zloto === 5 && s.narody.POL.bank.ile === 0);
}

naglowek('3a. Zadania');
{
  const R = M.ZASADY.zadania, s0 = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 });
  ok('zadania mają 22 mocarstwa, reszta świata nie', Object.values(s0.narody).filter(N => N.zad).length === 22);
  const s = gra('POL'), N = s.narody.POL, Zd = N.zad;
  ok(`na początku: 1 zadanie główne za 30 pkt i ${R.male} małych, każde innego typu`, Zd.duze && Zd.duze.pkt === 30 && Zd.male.filter(Boolean).length === R.male && new Set(Zd.male.map(z => z.t)).size === R.male);
  ok('małe zadania są warte około 10 pkt (8–12)', Zd.male.every(z => z.pkt >= 8 && z.pkt <= 12));
  const wojskowe = z => !!M.ZADANIA.male[z.t].woj;
  ok(`co najmniej ${R.wojskowe} małe zadania wymagają operacji wojskowych`, Zd.male.filter(wojskowe).length >= R.wojskowe);
  ok('każde zadanie główne wymaga operacji wojskowych', (() => { for (let z = 1; z <= 25; z++) { const g = gra('POL', z), d = g.narody.POL.zad.duze; if (!M.zadanieInfo(g, 'POL', d).czesci.some(c => /operacje bojowe|Misje|zwiady|terytoria/.test(c.opis))) return false; } return true; })());
  { const g = gra('POL', 9); bogaty(g, 'POL'); const m = g.narody.POL.zad.male, i = m.findIndex(z => z && wojskowe(z)), j = m.findIndex(z => z && !wojskowe(z));
    M.akcja(g, 'POL', { typ: 'wymienZadanie', i }); const j2 = g.narody.POL.zad.male[j] ? j : g.narody.POL.zad.male.findIndex(z => z && !wojskowe(z)); M.akcja(g, 'POL', { typ: 'wymienZadanie', i: j2 });
    ok('wymiana nie pozwala uciec od zadań wojskowych (wojskowe → wojskowe)', g.narody.POL.zad.male[i] && wojskowe(g.narody.POL.zad.male[i]) && (!g.narody.POL.zad.male[j2] || !wojskowe(g.narody.POL.zad.male[j2]))); }
  ok('żadne zadanie nie jest wykonane od razu', !M.zadanieInfo(s, 'POL', Zd.duze).gotowe && Zd.male.every(z => !M.zadanieInfo(s, 'POL', z).gotowe) && Zd.pkt === 0);
  // wymiana
  bogaty(s, 'POL');
  // (po dodaniu pieniędzy i surowców część zadań mogła zaliczyć się sama – wymieniamy te, które zostały)
  const wolne = () => Zd.male.findIndex(Boolean);
  const i1 = wolne(), k1 = M.kosztWymiany(s, 'POL'), stare = Zd.male[i1].t, skarb = N.skarb, w1 = M.akcja(s, 'POL', { typ: 'wymienZadanie', i: i1 });
  ok('wymiana małego zadania: inne zadanie, pieniądze pobrane', w1.ok && Zd.male[i1] && Zd.male[i1].t !== stare && blisko(N.skarb, skarb - k1, 0.11));
  const k2 = M.kosztWymiany(s, 'POL'); M.akcja(s, 'POL', { typ: 'wymienZadanie', i: wolne() }); const k3 = M.kosztWymiany(s, 'POL');
  ok(`każda kolejna wymiana jest droższa (${M.kasa(k1)} → ${M.kasa(k2)} → ${M.kasa(k3)})`, k2 > k1 && k3 > k2);
  N.skarb = 0;
  ok('bez pieniędzy wymiany nie ma', !M.akcja(s, 'POL', { typ: 'wymienZadanie', i: wolne() }).ok && !M.akcja(s, 'POL', { typ: 'wymienZadanie', i: 99 }).ok);
  // zaliczenie: podmieniamy jedno małe zadanie na „rozwiń wojsko” i je wykonujemy
  bogaty(s, 'POL'); N.d.wojsko = 2;
  Zd.male = Zd.male.map(() => null); Zd.pkt = 0; Zd.zrobione = [];   // zostaje tylko jedno, znane zadanie
  Zd.male[0] = { t: 'rozwoj', pkt: 10, od: s.runda, k: 'wojsko', start: 2, cel: 4 };
  M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'wojsko' });
  const w2 = M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'wojsko' });
  ok('zadanie zalicza się samo po spełnieniu warunku', Zd.pkt === 10 && Zd.male[0] === null && (w2.zadania || []).length === 1);
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('po wykonaniu zadania nowe się nie pojawia', Zd.male.every(z => z === null));
  // zwycięstwo
  Zd.pkt = 50; Zd.zrobione.push({ nazwa: 'test', pkt: 40, r: 1 });
  Zd.male[1] = { t: 'rozwoj', pkt: 10, od: s.runda, k: 'technologia', start: N.d.technologia, cel: N.d.technologia + 1 };
  bogaty(s, 'POL'); M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'technologia' });
  ok(`${R.cel} punktów za zadania kończy grę od razu`, s.koniec && s.koniec.powod === 'zadania' && s.koniec.zwyciezca === 'POL');
  // sama potęga nie wygrywa
  const t = gra('POL'); for (const k in t.narody.POL.d) t.narody.POL.d[k] = M.DZIALY[k].minus ? 0 : 10;
  t.narody.POL.zad.duze = null; t.narody.POL.zad.male = t.narody.POL.zad.male.map(() => null);
  M.akcja(t, 'POL', { typ: 'koniecTury' }); M.dalej(t);
  ok('sama potęga nie kończy już gry', !t.koniec);
  // pomoc: relacje rosną tylko raz na turę
  const p = gra('POL'); bogaty(p, 'POL');
  M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 }); const r1 = M.relacja(p, 'POL', 'DEU');
  M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 }); M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 });
  ok('pomoc poprawia relacje tylko raz na turę (nie da się ich nabić drobnymi przelewami)', r1 > 0 && M.relacja(p, 'POL', 'DEU') === r1);
}

naglowek('4. Sklep: rozwój, programy, operacje, budowa');
{
  const s = gra('POL'); bogaty(s, 'POL');
  const N = s.narody.POL, w0 = N.d.wojsko;
  ok('dział można rozwinąć kilka razy w jednej turze', M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'wojsko' }).ok && M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'wojsko' }).ok && N.d.wojsko === w0 + 2);
  const p1 = M.akcja(s, 'POL', { typ: 'program', dzial: 'gospodarka' }), p2 = M.akcja(s, 'POL', { typ: 'program', dzial: 'gospodarka' }), p3 = M.akcja(s, 'POL', { typ: 'program', dzial: 'technologia' });
  ok('tani program: raz na turę w każdym dziale', p1.ok && !p2.ok && p3.ok);
  ok('tani program kosztuje 25% pełnego kroku', blisko(M.kosztProgramu(s, 'POL', 'dyplomacja'), M.kosztRozwoju(s, 'POL', 'dyplomacja').pieniadze * M.ZASADY.program.cena, 0.11));
  N.d.wywiadZ = 0; N.ops = [];
  const k1 = M.kosztOperacji(s, 'POL', 'terror'); M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' });
  const k2 = M.kosztOperacji(s, 'POL', 'terror');
  const cena = k => (typeof k === 'number' ? k : k.pieniadze);
  ok('kolejna operacja w tej samej turze jest droższa', cena(k2) > cena(k1));
  let ile = 1; while (ile < 10 && M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' }).ok) ile++;
  ok(`najwyżej ${M.ZASADY.operacjiMax} operacji na turę`, ile === M.ZASADY.operacjiMax);
  const b1 = M.akcja(s, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'kupno' }), b2 = M.akcja(s, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'budowa' });
  ok('firma: odkup od inwestorów (1 tura) i budowa od zera (kilka tur)', b1.ok && b2.ok && N.budowy.some(b => b.za === 1) && N.budowy.some(b => b.za > 1));
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('gotowy budynek czeka na wskazanie miejsca na mapie', N.czeka.length === 1);
  const st = M.scen(s).terytoria[N.stolica].s;
  ok('nie można postawić budynku w cudzym państwie', !M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: s.narody.DEU.stolica, p: [52.5, 13.4] }).ok);
  ok('postawienie budynku na własnej ziemi', M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: N.stolica, p: st }).ok && N.obiekty.length === 1 && N.czeka.length === 0);
  const pot = M.potega(s, 'POL'); N.bud.magazyn += 40;
  ok(`budynki dają najwyżej ${M.ZASADY.potegaBudynkiMax} punktów potęgi`, M.potega(s, 'POL') - pot <= M.ZASADY.potegaBudynkiMax); N.bud.magazyn -= 40;
  ok('stan po zakupach jest spójny', usterki(s).length === 0);
}

naglowek('4a. Małe budynki');
{
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  const male = Object.keys(M.BUDYNKI).filter(t => M.BUDYNKI[t].maly), duze = Object.keys(M.BUDYNKI).filter(t => !M.BUDYNKI[t].maly);
  ok(`${male.length} małych budynków obok ${duze.length} dużych`, male.length === 10 && duze.length === 6);
  ok('każdy mały budynek jest tańszy od najtańszego dużego i powstaje w 1 turę', male.every(t => M.BUDYNKI[t].koszt < Math.min(...duze.map(d => M.BUDYNKI[d].koszt)) && M.kosztBudowy(s, 'POL', t, 'budowa').tury === 1));
  ok('małych budynków nie odkupuje się od inwestorów', M.kosztBudowy(s, 'POL', 'koszary', 'kupno') === null && !M.akcja(s, 'POL', { typ: 'buduj', budynek: 'koszary', tryb: 'kupno' }).ok);
  const pkb0 = M.podatki(s, 'POL').podstawa, poj0 = M.pojemnosc(s, 'POL'), pot0 = M.potega(s, 'POL');
  for (const t of ['warsztat', 'sklad', 'koszary', 'uczelnia']) M.akcja(s, 'POL', { typ: 'buduj', budynek: t, tryb: 'budowa' });
  ok('budynek rozwijający dział: najwyżej jeden', !M.akcja(s, 'POL', { typ: 'buduj', budynek: 'koszary', tryb: 'budowa' }).ok);
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('po jednej turze stoją i czekają na miejsce na mapie', N.bud.warsztat === 1 && N.bud.sklad === 1 && N.bud.koszary === 1 && N.czeka.length === 4);
  ok('nowy warsztat (poziom 1): +1,2 mld $ PKB – 60% pełnej wartości', blisko(M.podatki(s, 'POL').podstawa - pkb0, 2 * P1, 0.01));
  ok('nowy skład surowców: +3 000 t pojemności (60% z 5 000)', M.pojemnosc(s, 'POL') === poj0 + Math.floor(5 * P1 + 1e-9));
  ok('mały budynek to pół punktu potęgi', M.punktyBudynkow(s, 'POL') === 2);
  const w0 = N.d.wojsko + (N.ul.wojsko || 0), t0 = N.d.technologia + (N.ul.technologia || 0);
  // w trakcie tury świata wojsko i naukę mogą zmienić także wydarzenia losowe i cudze operacje – dlatego sprawdzamy na kilku kopiach z różnym losem
  const przyrost = [1, 2, 3, 4, 5, 6].map(zn => { const k = JSON.parse(JSON.stringify(s)), K = k.narody.POL; k.los = zn * 4099; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); return [K.d.wojsko + (K.ul.wojsko || 0) - w0, K.d.technologia + (K.ul.technologia || 0) - t0]; });
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('nowe koszary i uczelnia co turę dodają 6/100 kroku (3 tys. żołnierzy, 600 naukowców)', przyrost.filter(x => blisko(x[0], 0.1 * P1, 0.001)).length >= 3 && przyrost.filter(x => blisko(x[1], 0.1 * P1, 0.001)).length >= 3);
  // mała kopalnia
  const m = gra('POL'), K = m.narody.POL; bogaty(m, 'POL', 5000, 10);
  ok('mała kopalnia wymaga wyboru surowca', !M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa' }).ok);
  const kd = M.kosztBudowy(m, 'POL', 'kopalnia', 'budowa'), km = M.kosztBudowy(m, 'POL', 'szyb', 'budowa');
  ok('mała kopalnia jest tańsza i szybsza niż duża, ale wydobywa mniej', km.pieniadze < kd.pieniadze / 2 && km.tury < kd.tury && M.wydobycieSzybu('wegiel') < M.SUROWCE.wegiel.wydobycie && M.wydobycieSzybu('uran') < M.SUROWCE.uran.wydobycie);
  M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'wegiel' }); M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'uran' });
  M.akcja(m, 'POL', { typ: 'koniecTury' }); M.dalej(m);
  ok('po turze stoją dwie małe kopalnie', K.szyby.wegiel === 1 && K.szyby.uran === 1 && M.liczbaBudynkow(m, 'POL', 'szyb') === 2 && blisko(M.wydobycie(m, 'POL').wegiel, M.SUROWCE.wegiel.wydobycie / 2 * P1 * M.mnoznikZloza(m, 'POL', 'wegiel')) && blisko(M.wydobycie(m, 'POL').uran, M.SUROWCE.uran.wydobycie / 2 * P1 * M.mnoznikZloza(m, 'POL', 'uran')));
  K.sur.uran = 0; K.urobek = {};
  for (let i = 0; i < 4; i++) { M.akcja(m, 'POL', { typ: 'koniecTury' }); M.dalej(m); }
  ok(`mała kopalnia wydobywa połowę tego, co duża (uran: ${M.ilosc('uran', M.wydobycieSzybu('uran'))} na turę, węgiel: ${M.ilosc('wegiel', M.wydobycieSzybu('wegiel'))})`, K.sur.uran === Math.floor(4 * M.wydobycieSzybu('uran') * P1 * M.mnoznikZloza(m, 'POL', 'uran') + 1e-9) && usterki(m).length === 0);
  // złoża mocarstw
  { const g = gra('POL'), Rz = M.ZASADY.zloza; bogaty(g, 'POL', 5000, 20);
    ok('złoża: każde mocarstwo ma wpis w scenariusze/zloza.js i przynajmniej dwa surowce do wydobycia', ['2026', '1936'].every(sc => (M.SCENARIUSZE || SCENARIUSZE)[sc].grywalne.every(n => ZLOZA[sc][n] && Object.keys(ZLOZA[sc][n]).every(x => M.SUROWCE[x] && ZLOZA[sc][n][x] >= 0 && ZLOZA[sc][n][x] <= 5) && Object.values(ZLOZA[sc][n]).filter(x => x > 0).length >= 2)));
    ok('złoże zmienia wydajność kopalni: ubogie 50%, średnie 100%, ogromne 150%', M.zloze(g, 'POL', 'wegiel') === 5 && blisko(M.mnoznikZloza(g, 'POL', 'wegiel'), Rz.mnoznik[5]) && M.zloze(g, 'POL', 'uran') === 1 && blisko(M.mnoznikZloza(g, 'POL', 'uran'), Rz.mnoznik[1]) && Rz.mnoznik[1] === 0.5 && Rz.mnoznik[3] === 1 && Rz.mnoznik[5] === 1.5
      && (() => { const k = kopia(g); k.narody.POL.kopalnie = { wegiel: 2 }; k.narody.SAU.kopalnie = { ropa: 1 }; k.narody.JPN.kopalnie = { zloto: 1 }; return blisko(M.wydobycie(k, 'POL').wegiel, 2 * P1 * M.SUROWCE.wegiel.wydobycie * 1.5) && blisko(M.wydobycie(k, 'SAU').ropa - (M.zd(k, 'SAU').surowce || {}).ropa, P1 * M.SUROWCE.ropa.wydobycie * 1.5) && blisko(M.wydobycie(k, 'JPN').zloto, P1 * M.SUROWCE.zloto.wydobycie * 0.75); })());
    const bez = M.akcja(g, 'POL', { typ: 'buduj', budynek: 'kopalnia', tryb: 'budowa', s: 'rzadkie' });
    ok('bez złoża kopalni nie da się zbudować ani odkupić (Polska nie ma metali rzadkich)', M.zloze(g, 'POL', 'rzadkie') === 0 && !bez.ok && /brak złóż/.test(bez.blad) && !M.akcja(g, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'rzadkie' }).ok && !M.akcja(g, 'POL', { typ: 'buduj', budynek: 'kopalnia', tryb: 'kupno', s: 'rzadkie' }).ok && M.akcja(g, 'POL', { typ: 'buduj', budynek: 'kopalnia', tryb: 'budowa', s: 'wegiel' }).ok);
    ok('start zostaje równy: złoże bez kopalni nic nie daje', M.scen(g).grywalne.every(n => Object.keys(g.narody[n].kopalnie).length === 0 && Object.keys(M.wydobycie(g, n)).every(x => (M.zd(g, n).surowce || {})[x] > 0)));
    ok('zwykłe państwo buduje kopalnie bez ograniczeń (złoże średnie)', M.zloze(g, 'CZE', 'rzadkie') === 3 && M.mnoznikZloza(g, 'CZE', 'ropa') === 1);
    { const k = kopia(g); const t = Object.keys(k.t).find(x => M.zlozaTerytorium(k, x).rzadkie); k.t[t].w = 'POL';
      ok('zdobyte terytorium eksportera daje mocarstwu złoże tego surowca', M.zloze(k, 'POL', 'rzadkie') === Rz.zdobyte && M.akcja(k, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'rzadkie' }).ok); }
    { const k = kopia(g); k.narody.POL.kopalnie = { rzadkie: 1 };
      ok('kopalnia zdobyta na wojnie pracuje zwyczajnie, choć własnego złoża brak', blisko(M.wydobycie(k, 'POL').rzadkie, P1 * M.SUROWCE.rzadkie.wydobycie)); } }
  let tylkoDuze = true;
  for (let z = 1; z <= 40; z++) { const g = gra('POL', z); for (const x of g.narody.POL.zad.male) if (x && x.t === 'budynek' && M.BUDYNKI[x.typ].maly) tylkoDuze = false; }
  ok('zadanie „postaw budynek” dotyczy tylko dużych budynków', tylkoDuze);
  ok('stan po budowie jest spójny', usterki(s).length === 0);
}

naglowek('5. Dyplomacja i wojna');
{
  const s = gra('POL'); bogaty(s, 'POL'); bogaty(s, 'DEU', 300);
  ok('komputer nie odda pieniędzy za nic', /odrzuca/.test(M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [], chce: [{ typ: 'pieniadze', ile: 100 }] }).tekst || ''));
  ok('komputer kupi surowiec za uczciwą cenę', /przyjmuj/.test(M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'surowiec', s: 'ropa', ile: 5 }], chce: [{ typ: 'pieniadze', ile: 10 }] }).tekst || ''));
  ok('nazwy państw w liczbie mnogiej: „Niemcy odrzucają”', M.gram('Niemcy odrzuca propozycję.') === 'Niemcy odrzucają propozycję.' && M.gram('Polska odrzuca propozycję.') === 'Polska odrzuca propozycję.');
  ok('nie można działać przeciw samemu sobie', ['wojna', 'umowa', 'pokoj'].every(t => !M.akcja(s, 'POL', { typ: t, cel: 'POL' }).ok) && !M.akcja(s, 'POL', { typ: 'dar', cel: 'POL', kwota: 5 }).ok);
  ok('wypowiedzenie wojny sąsiadowi', M.akcja(s, 'POL', { typ: 'wojna', cel: 'BLR' }).ok && M.wWojnie(s, 'POL', 'BLR'));
  ok('wojna zrywa umowę handlową i nie pozwala na nową', !M.akcja(s, 'POL', { typ: 'umowa', cel: 'BLR' }).ok && !M.maUmowe(s, 'POL', 'BLR'));
  const a1 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'BLR' }), a2 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'BLR' });
  ok('działanie wojenne: raz na turę przeciw jednemu wrogowi', a1.ok && !a2.ok);
  ok('nie można atakować państwa, z którym nie ma wojny', !M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'DEU' }).ok);
  ok('stan po wojnie jest spójny', usterki(s).length === 0);
}

naglowek('5a. Wojska lądowe, marynarka, lotnictwo i operacje specjalne');
{
  // wynik zależy od losu, więc próbujemy na kopiach gry z różnym ziarnem, aż trafi się udana (albo nieudana) próba
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = JSON.parse(JSON.stringify(stan)); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  ok('trzy rodzaje wojsk jako osobne działy', M.WOJSKA.join() === 'wojsko,flota,lotnictwo' && M.DZIALY.flota.nazwa === 'Marynarka wojenna' && M.DZIALY.lotnictwo.nazwa === 'Lotnictwo');
  ok('każdy rodzaj wojsk rozwija się osobno', M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'flota' }).ok && M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'lotnictwo' }).ok && M.akcja(s, 'POL', { typ: 'program', dzial: 'flota' }).ok);
  for (const k of M.WOJSKA) N.d[k] = 0;
  N.d.wojsko = 4; const zu1 = M.zuzycie(s, 'POL').woj; N.d.wojsko = 0; N.d.flota = 4; N.d.lotnictwo = 2; const zu2 = M.zuzycie(s, 'POL').woj;
  ok('utrzymanie: wojska lądowe zużywają rudę żelaza, flota i lotnictwo – ropę', zu1.zelazo === 2 && !zu1.ropa && zu2.ropa === 3 && !zu2.zelazo);
  ok('front lądowy z sąsiadem, morski bez granicy lądowej', M.rodzajFrontu(s, 'POL', 'DEU') === 'lad' && M.rodzajFrontu(s, 'POL', 'AUS') === 'morze');
  for (const k of M.WOJSKA) N.d[k] = 0;
  const lad0 = M.silaWojska(s, 'POL', 'lad'), mor0 = M.silaWojska(s, 'POL', 'morze');
  N.d.flota = 5; const lad1 = M.silaWojska(s, 'POL', 'lad'), mor1 = M.silaWojska(s, 'POL', 'morze');
  N.d.flota = 0; N.d.lotnictwo = 5; const lad2 = M.silaWojska(s, 'POL', 'lad'), mor2 = M.silaWojska(s, 'POL', 'morze'); N.d.lotnictwo = 0;
  ok('flota wzmacnia tylko front morski, lotnictwo – oba', blisko(lad1, lad0) && mor1 > mor0 && lad2 > lad0 && mor2 > mor0);
  // operacje specjalne
  ok('za słabe wojska nie wykonają operacji', !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'DEU' }).ok && !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'xx', cel: 'DEU' }).ok);
  for (const k of M.WOJSKA) N.d[k] = 6;
  const rel0 = M.relacja(s, 'POL', 'DEU'), stab0 = s.narody.DEU.d.stabilnosc + (s.narody.DEU.ul.stabilnosc || 0);
  const m1 = M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'misja', cel: 'DEU' });
  ok('misja stabilizacyjna: zawsze udana, relacje +15, poparcie gospodarza w górę', m1.ok && m1.udana && M.relacja(s, 'POL', 'DEU') === rel0 + 15 && s.narody.DEU.d.stabilnosc + (s.narody.DEU.ul.stabilnosc || 0) > stab0);
  ok('jeden rodzaj wojsk – jedna operacja na turę', !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'DEU' }).ok && N.spec.length === 1);
  N.dostawy = [{ s: 'ropa', ile: 10, za: 2 }, { s: 'uran', ile: 5, za: 1 }]; N.sur.ropa = 5; N.sur.uran = 0;
  ok('most powietrzny: dostawy docierają od razu', M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'most' }).ok && N.dostawy.length === 0 && N.sur.ropa >= 13 && N.sur.uran === 5);
  ok('desant morski tylko w czasie wojny', !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'desant', cel: 'DEU' }).ok);
  // operacje zależne od losu – na kopiach
  const baza = gra('POL'); bogaty(baza, 'POL'); for (const k of M.WOJSKA) baza.narody.POL.d[k] = 6;
  baza.narody.FRA.dostawy = [{ s: 'wegiel', ile: 5, za: 2 }, { s: 'zloto', ile: 10, za: 2 }];
  const kon = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'konwoj', cel: 'FRA' });
  ok('przechwycenie transportu: największa dostawa zmienia właściciela, relacje spadają', kon && kon.s.narody.FRA.dostawy.length === 1 && kon.s.narody.POL.dostawy.some(d => d.s === 'zloto' && d.ile === 10) && M.relacja(kon.s, 'POL', 'FRA') === M.relacja(baza, 'POL', 'FRA') - M.SPECJALNE.konwoj.wrogie);
  const blo = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'blokada', cel: 'FRA' });
  const bt = M.ZASADY.specjalne.blokadaTury;
  ok(`blokada morska: surowce masowe celu droższe i wolniejsze, po ${bt} turach znika`, blo && M.blokadySurowcow(blo.s, 'FRA').has('ropa') && !M.blokadySurowcow(blo.s, 'FRA').has('zloto') && !M.blokadySurowcow(baza, 'FRA').has('ropa')
    && (() => { for (let i = 0; i < bt - 1; i++) { M.akcja(blo.s, 'POL', { typ: 'koniecTury' }); M.dalej(blo.s); } const jeszcze = !!M.blokadaMorska(blo.s, 'FRA'); for (let i = 0; i < 2; i++) { M.akcja(blo.s, 'POL', { typ: 'koniecTury' }); M.dalej(blo.s); } return jeszcze && !M.blokadaMorska(blo.s, 'FRA'); })());
  // dopłata z blokady trafia do blokującego (dwóch graczy: Polska blokuje, Niemcy zamawiają)
  {
    const g = gra(['POL', 'DEU']); const doTury = n => { let i = 0; while (M.naTurze(g) !== n && i++ < 10) { M.akcja(g, M.naTurze(g), { typ: 'koniecTury' }); M.dalej(g); } };
    doTury('POL'); bogaty(g, 'POL'); g.narody.POL.d.flota = 10; g.narody.DEU.tarcze = [];
    let udana = false; for (let i = 0; i < 20 && !udana; i++) { g.narody.POL.spec = []; udana = M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'blokada', cel: 'DEU' }).udana; }
    bogaty(g, 'DEU'); g.kontrakty = []; g.kontrakty.push({ id: 9001, od: 'IRQ', dla: 'DEU', s: 'ropa', ile: 5, cena: 4, zostalo: 4, tury: 4, start: 1, brak: 0 });
    const przed = g.narody.POL.skarb, przedD = g.narody.DEU.skarb, pod = M.podatki(g, 'DEU');
    poczatekTury(g, 'DEU');
    ok('blokada portów: dostawa z kontraktu droższa o połowę i o turę dłuższa, a dopłatę dostaje blokujący', udana && blisko(g.narody.POL.skarb - przed, 10, 0.11) && g.narody.DEU.dostawy.some(d => d.k === 9001 && d.za === 2) && g.narody.DEU.skarb <= przedD + pod.netto + pod.inne - 30 + 0.11);
  }
  ok('Iran jest odporny także na blokadę morską', !M.akcja(JSON.parse(JSON.stringify(baza)), 'POL', { typ: 'specjalna', rodzaj: 'blokada', cel: 'IRN' }).ok);
  baza.narody.FRA.bud.firma = 1; baza.narody.FRA.obiekty.push({ typ: 'firma', s: null, t: baza.narody.FRA.stolica, p: [48, 2] });
  baza.narody.FRA.skarb = 200; for (const x in baza.narody.FRA.sur) baza.narody.FRA.sur[x] = 3; baza.narody.FRA.sur.zloto = 20; baza.narody.POL.sur.zloto = 0;
  const raj = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'FRA' });
  const kr = M.kosztSpecjalnej(baza, 'POL', 'rajd').pieniadze, Ls = M.ZASADY.specjalne;
  ok('rajd komandosów przynosi łup: 10% skarbca celu i jego najcenniejszy zapas', raj && blisko(raj.s.narody.FRA.skarb, 180, 0.11) && blisko(raj.s.narody.POL.skarb, baza.narody.POL.skarb - kr + 20, 0.11)
    && raj.s.narody.FRA.sur.zloto === 20 - Ls.lupSurowca && raj.s.narody.POL.sur.zloto === Ls.lupSurowca && usterki(raj.s).length === 0);
  ok('udany rajd się opłaca: łup wart więcej niż koszt operacji', raj && 20 + Ls.lupSurowca * M.SUROWCE.zloto.cena * 0.7 > kr + 1 * M.SUROWCE.ropa.cena);
  const zw = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'zwiad', cel: 'FRA' });
  ok('zwiad lotniczy daje wgląd w państwo celu', zw && M.wglad(zw.s, 'POL', 'FRA') && !M.wglad(baza, 'POL', 'FRA'));
  const zle = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'bombowce', cel: 'FRA' }, false);
  ok('nieudana operacja to straty własne', zle && zle.s.narody.POL.d.lotnictwo + zle.s.narody.POL.ul.lotnictwo < 6);
  M.akcja(baza, 'POL', { typ: 'wojna', cel: 'BLR' });
  const des = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'desant', cel: 'BLR' });
  ok('desant w czasie wojny przesuwa front', des && M.postep(des.s, 'POL', 'BLR') === M.postep(baza, 'POL', 'BLR') + M.ZASADY.specjalne.desant);
  ok('udane operacje bojowe są liczone do zadań', des && des.s.narody.POL.licz.spec === 1 && des.s.narody.POL.licz.bojowe === 1 && des.s.narody.POL.licz.s_desant === 1 && raj.s.narody.POL.licz.s_rajd === 1 && zw.s.narody.POL.licz.bojowe === 0);
}

naglowek('5b. Ochrona prewencyjna');
{
  const R = M.ZASADY.ochrona;
  // Polska atakuje, Niemcy (drugi gracz) się bronią
  const s = gra(['POL', 'DEU']); let kto = M.naTurze(s);
  const doTury = n => { let i = 0; while (M.naTurze(s) !== n && i++ < 10) { M.akcja(s, M.naTurze(s), { typ: 'koniecTury' }); M.dalej(s); } };
  doTury('DEU'); bogaty(s, 'DEU');
  const k1 = M.kosztOchrony(s, 'DEU'), sk = s.narody.DEU.skarb, o1 = M.akcja(s, 'DEU', { typ: 'ochrona' });
  ok('wykupienie tarczy: pieniądze pobrane, tarcza aktywna', o1.ok && M.tarcze(s, 'DEU').length === 1 && blisko(s.narody.DEU.skarb, sk - k1, 0.11));
  const k2 = M.kosztOchrony(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'ochrona' }); M.akcja(s, 'DEU', { typ: 'ochrona' });
  ok(`każda kolejna tarcza droższa (${M.kasa(k1)} → ${M.kasa(k2)}), najwyżej ${R.max} naraz`, k2 > k1 && M.tarcze(s, 'DEU').length === R.max && !M.akcja(s, 'DEU', { typ: 'ochrona' }).ok);
  doTury('POL'); bogaty(s, 'POL'); for (const k of M.WOJSKA) s.narody.POL.d[k] = 10; s.narody.POL.d.wywiadZ = 10;
  s.narody.DEU.bud.firma = 1; s.narody.DEU.obiekty.push({ typ: 'firma', s: null, t: s.narody.DEU.stolica, p: [52.5, 13.4] });
  const bud = () => Object.values(s.narody.DEU.bud).reduce((a, b) => a + b, 0);
  const b0 = bud(), stab0 = s.narody.DEU.d.stabilnosc;
  const a1 = M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' });
  ok('tarcza odpiera operację tajną i wskazuje sprawcę', a1.ok && a1.udana === false && a1.wykryty === true && s.narody.DEU.d.stabilnosc === stab0 && M.tarcze(s, 'DEU').length === R.max - 1);
  const a2 = M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'bombowce', cel: 'DEU' });
  ok('tarcza odpiera operację specjalną wojsk (napastnik ma straty)', a2.ok && a2.udana === false && bud() === b0 && M.tarcze(s, 'DEU').length === R.max - 2 && s.narody.POL.d.lotnictwo + s.narody.POL.ul.lotnictwo < 10);
  M.akcja(s, 'POL', { typ: 'wojna', cel: 'DEU' });
  const front0 = M.postep(s, 'POL', 'DEU'), a3 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'DEU' });
  ok('tarcza odpiera działanie wojenne (ofensywa stoi w miejscu)', a3.ok && a3.udana === false && M.postep(s, 'POL', 'DEU') === front0 && M.tarcze(s, 'DEU').length === 0);
  let przeszlo = false;
  for (let i = 0; i < 12 && !przeszlo; i++) { s.narody.POL.ataki = []; bogaty(s, 'POL'); const a = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'DEU' }); przeszlo = a.ok && a.udana; }
  ok('bez tarczy atak może się udać', przeszlo && bud() < b0 + 1);
  ok('państwo pamięta, że było celem ataku', s.narody.DEU.napad === s.runda);
  // wygasanie
  const w = gra('POL'); bogaty(w, 'POL'); M.akcja(w, 'POL', { typ: 'ochrona' });
  let trwa = 0; for (let i = 0; i < R.tury + 2 && M.tarcze(w, 'POL').length; i++) { trwa++; M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w); }
  ok(`nieużyta tarcza wygasa po ${R.tury} turach`, trwa === R.tury && w.narody.POL.tarcze.length === 0);
  ok('misja stabilizacyjna (przyjazna) nie zużywa tarczy gospodarza', (() => { const g = gra(['POL', 'DEU']); while (M.naTurze(g) !== 'DEU') { M.akcja(g, M.naTurze(g), { typ: 'koniecTury' }); M.dalej(g); } bogaty(g, 'DEU'); M.akcja(g, 'DEU', { typ: 'ochrona' }); while (M.naTurze(g) !== 'POL') { M.akcja(g, M.naTurze(g), { typ: 'koniecTury' }); M.dalej(g); } bogaty(g, 'POL'); g.narody.POL.d.wojsko = 3; return M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'misja', cel: 'DEU' }).udana && M.tarcze(g, 'DEU').length === 1; })());
  ok('stan po atakach jest spójny', usterki(s).length === 0);
}

naglowek('5c. Relacje, sojusznik, uran i kobalt, łupy wojenne');
{
  const R = M.ZASADY;
  // dobre relacje → podatki
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  const p0 = M.podatki(s, 'POL').netto, wrogowie0 = M.przyjaciele(s, 'POL').length;
  for (const x of ['DEU', 'FRA', 'CZE']) s.relacje[['POL', x].sort().join('|')] = 50;
  ok(`każde przyjazne państwo (relacje +${R.przyjazn.prog}) podnosi podatki o ${Math.round(R.przyjazn.podatki * 100)}%`, M.przyjaciele(s, 'POL').length === wrogowie0 + 3 && blisko(M.podatki(s, 'POL').netto / p0, 1 + 3 * R.przyjazn.podatki, 0.005));
  for (const x of Object.keys(s.narody).slice(0, 30)) if (x !== 'POL') s.relacje[['POL', x].sort().join('|')] = 60;
  ok(`liczy się najwyżej ${R.przyjazn.max} przyjaciół`, blisko(M.podatki(s, 'POL').netto / p0, 1 + R.przyjazn.max * R.przyjazn.podatki, 0.005));
  s.relacje['DEU|POL'] = 70; s.umowy.push({ a: 'POL', b: 'DEU', od: 1 }); const zPrz = M.wagaUmow(s, 'POL'); s.relacje['DEU|POL'] = 0;
  ok('umowa handlowa z bliskim przyjacielem jest warta półtorej', zPrz === R.przyjazn.umowaMnoznik && M.wagaUmow(s, 'POL') === 1); s.umowy.pop();
  // sojusz z warunkami: przy słabych relacjach komputer chce zapłaty
  { const a = gra('POL'); bogaty(a, 'POL'); a.narody.POL.d.dyplomacja = 0; a.relacje['DEU|POL'] = 0; a.narody.DEU.skarb = 100;
    const bez = M.akcja(a, 'POL', { typ: 'oferta', cel: 'DEU', daje: [], chce: [], sojusz: true });
    ok('sojusz bez zapłaty przy słabych relacjach jest odrzucany', !M.wSojuszu(a, 'POL', 'DEU') && /odrzuc/.test(bez.tekst || ''));
    const zPlata = M.akcja(a, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'pieniadze', ile: 200 }], chce: [], sojusz: true });
    ok('sojusz kupiony za pieniądze', zPlata.ok && M.wSojuszu(a, 'POL', 'DEU') && blisko(a.narody.DEU.skarb, 300, 0.11));
    const b = gra('POL'); bogaty(b, 'POL'); b.narody.POL.d.dyplomacja = 0; b.relacje['DEU|POL'] = 0;
    M.akcja(b, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'przywilej' }, { typ: 'surowiec', s: 'zloto', ile: 15 }], chce: [], sojusz: true });
    ok('sojusz za surowce i przywileje handlowe (stały dochód)', M.wSojuszu(b, 'POL', 'DEU') && b.przywileje.some(p => p.od === 'POL' && p.dla === 'DEU'));
    const c = gra('POL'); bogaty(c, 'POL'); c.relacje['DEU|POL'] = 80; c.narody.DEU.skarb = 400;
    M.akcja(c, 'POL', { typ: 'oferta', cel: 'DEU', daje: [], chce: [{ typ: 'pieniadze', ile: 10 }], sojusz: true });
    ok('przyjazne państwo samo zapłaci za sojusz (niewiele)', M.wSojuszu(c, 'POL', 'DEU') && blisko(c.narody.DEU.skarb, 390, 0.11)); }
  // prośba do sojusznika
  ok('o pomoc można prosić tylko sojusznika', !M.akcja(s, 'POL', { typ: 'prosba', cel: 'FRA' }).ok);
  s.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'FRA'] }); s.narody.FRA.skarb = 200; s.narody.FRA.sur.ropa = 25; N.sur.ropa = 0; N.skarb = 100;
  const pr = M.akcja(s, 'POL', { typ: 'prosba', cel: 'FRA' });
  ok('sojusznik daje pieniądze (10% skarbca) i brakujący surowiec', pr.ok && blisko(N.skarb, 120, 0.11) && blisko(s.narody.FRA.skarb, 180, 0.11) && N.sur.ropa === R.prosba.surowiec && s.narody.FRA.sur.ropa === 25 - R.prosba.surowiec);
  ok(`o pomoc można prosić raz na ${R.prosba.tury} tury`, !M.akcja(s, 'POL', { typ: 'prosba', cel: 'FRA' }).ok);
  M.akcja(s, 'POL', { typ: 'wojna', cel: 'BLR' }); N.prosby = {};
  M.akcja(s, 'POL', { typ: 'prosba', cel: 'FRA' });
  ok('w czasie wojny sojusznik staje po twojej stronie', M.wWojnie(s, 'FRA', 'BLR'));
  // uran i kobalt
  const u = gra('POL'), U = u.narody.POL; bogaty(u, 'POL'); U.d.korupcja = 0;
  const g0 = U.d.gospodarka + (U.ul.gospodarka || 0), t0 = U.d.technologia + (U.ul.technologia || 0), w0 = U.d.flota + (U.ul.flota || 0), ob0 = M.premiaObroncy(u, 'POL');
  const a1 = M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'atom' }), a2 = M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'atom' });
  ok('energetyka jądrowa: 30 kg uranu → PKB +5 mld $, raz na turę', a1.ok && !a2.ok && U.sur.uran === 17 && blisko(U.d.gospodarka + (U.ul.gospodarka || 0) - g0, 0.5, 0.001));
  ok('głowica jądrowa: 80 kg uranu → obrona +10%', M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'glowica' }).ok && U.glowice === 1 && U.sur.uran === 9 && blisko(M.premiaObroncy(u, 'POL') - ob0, R.glowicaObrona));
  ok('kobalt: stopy wzmacniają wszystkie wojska, akumulatory – technologię', M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'stopy' }).ok && M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'akumulatory' }).ok && U.sur.kobalt === 14
    && blisko(U.d.flota + (U.ul.flota || 0) - w0, 0.2, 0.001) && blisko(U.d.technologia + (U.ul.technologia || 0) - t0, 0.5, 0.001));
  U.sur.uran = 0; ok('bez surowca projektu nie ma', !M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'glowica' }).ok && !M.akcja(u, 'POL', { typ: 'przerob', rodzaj: 'xx' }).ok);
  // łupy wojenne: Polska zdobywa terytorium Białorusi z czterema budynkami
  const w = gra('POL'), P = w.narody.POL, B = w.narody.BLR; bogaty(w, 'POL');
  const zB = M.terytoriaNarodu(w, 'BLR');
  B.bud.firma = 2; B.bud.magazyn = 1; B.bud.warsztat = 1; B.budowy = []; B.kopalnie = {}; B.szyby = {};
  B.obiekty = [{ typ: 'firma', s: null, t: zB[0], p: [53, 27] }, { typ: 'firma', s: null, t: zB[0], p: [53.2, 27] }, { typ: 'magazyn', s: null, t: zB[0], p: [53.4, 27] }, { typ: 'warsztat', s: null, t: zB[0], p: [53.6, 27] }];
  for (const k in B.bud) if (!['firma', 'magazyn', 'warsztat'].includes(k)) B.bud[k] = 0;
  B.skarb = 100; B.tarcze = []; for (const k of M.WOJSKA) { P.d[k] = 10; B.d[k] = M.ZASADY.minWojsko; }
  M.akcja(w, 'POL', { typ: 'wojna', cel: 'BLR' });
  const f0 = P.bud.firma, m0 = P.bud.magazyn, sk0 = P.skarb; let tur = 0;
  while (M.terytoriaNarodu(w, 'BLR').includes(zB[0]) && tur++ < 12) { P.ataki = []; bogaty(w, 'POL', P.skarb); M.akcja(w, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'BLR' }); if (M.terytoriaNarodu(w, 'BLR').includes(zB[0])) { M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w); } }
  ok('zdobyte terytorium: zwycięzca przejmuje połowę stojących tam budynków (najcenniejsze)', w.t[zB[0]].w === 'POL' && P.bud.firma === f0 + 2 && P.bud.magazyn === m0 && usterki(w).length === 0);
  ok(`i bierze kontrybucję (${Math.round(R.lupy.skarb * 100)}% skarbca pokonanego)`, w.dziennik.some(d => d.tekst.includes('bierze kontrybucję')));
}

naglowek('5d. Umowy handlowe, firmy zagraniczne, szlaki morskie, znaczniki');
{
  const R = M.ZASADY, K = R.kontrakty;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = JSON.parse(JSON.stringify(stan)); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const rel = (s, a, b, ile) => { s.relacje[[a, b].sort().join('|')] = ile; };
  // --- umowy handlowe
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  const pod0 = M.podatki(s, 'POL').netto, lim0 = M.limitKontraktow(s, 'POL'), cenaIRQ = M.cenaKontraktu(s, 'POL', 'IRQ', 'ropa', 4).cena, cenaKWT = M.cenaKontraktu(s, 'POL', 'KWT', 'ropa', 4).cena;
  s.umowy.push({ a: 'POL', b: 'IRQ', od: 1 });
  ok(`umowa handlowa: podatki +${Math.round(R.podatkiUmowa * 100)}%, kontrakty u tego partnera tańsze o ${Math.round(K.rabatUmowy * 100)}% i miejsce na jeden kontrakt więcej`,
    blisko(M.podatki(s, 'POL').netto / pod0, 1 + R.podatkiUmowa, 0.005) && blisko(M.cenaKontraktu(s, 'POL', 'IRQ', 'ropa', 4).cena / cenaIRQ, 1 - K.rabatUmowy, 0.01) && M.limitKontraktow(s, 'POL') === lim0 + K.umowa && M.cenaKontraktu(s, 'POL', 'KWT', 'ropa', 4).cena === cenaKWT);
  for (const x of ['FRA', 'CZE', 'SVK', 'LTU', 'SWE', 'ITA', 'ESP']) s.umowy.push({ a: 'POL', b: x, od: 1 });
  ok('każda kolejna umowa handlowa to kolejny kontrakt', M.limitKontraktow(s, 'POL') === lim0 + 8 * K.umowa);
  // --- firmy zagraniczne
  const f = gra('POL'), F = f.narody.POL; bogaty(f, 'POL', 1000);
  rel(f, 'POL', 'DEU', -10);
  ok('firma zagraniczna wymaga poprawnych relacji i innego państwa', !M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'DEU' }).ok && !M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'POL' }).ok && !M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'XXX' }).ok);
  rel(f, 'POL', 'DEU', 30);
  const pkbJa = M.podatki(f, 'POL').podstawa, pkbOn = M.podatki(f, 'DEU').podstawa, koszt = M.kosztInwestycji(f, 'POL'), skarb = F.skarb;
  const inw = M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'DEU' });
  ok('inwestycja: droższa od zwykłej firmy, płatna od razu, poprawia relacje', inw.ok && koszt > M.kosztBudowy(f, 'POL', 'firma', 'budowa').pieniadze && blisko(F.skarb, skarb - koszt) && M.relacja(f, 'POL', 'DEU') === 36 && inwPOL(f).length === 1);
  ok('w budowie firma jeszcze nic nie daje', blisko(M.podatki(f, 'POL').podstawa, pkbJa) && blisko(M.podatki(f, 'DEU').podstawa, pkbOn));
  for (let i = 0; i < R.inwestycje.tury; i++) { M.akcja(f, 'POL', { typ: 'koniecTury' }); M.dalej(f); }
  f.narody.POL.d.gospodarka = gra('POL').narody.POL.d.gospodarka;
  ok(`gotowa firma: inwestor +${R.inwestycje.pkb} mld $ PKB (więcej niż zwykła firma), gospodarz +${R.inwestycje.pkbGospodarza} mld $`,
    inwPOL(f).length === 1 && !(inwPOL(f)[0].za > 0) && M.inwestycjeNarodu(f, 'POL').length === 1 && M.inwestycjeW(f, 'DEU').length === 1 && R.inwestycje.pkb > R.podatkiZaFirme);
  { // wpływ na PKB liczony przy tych samych pozostałych danych
    const k = JSON.parse(JSON.stringify(f)), zJa = M.podatki(k, 'POL').podstawa, zOn = M.podatki(k, 'DEU').podstawa; k.inwestycje = [];
    ok('PKB obu stron rośnie dokładnie o tyle, ile zapisano w zasadach', blisko(zJa - M.podatki(k, 'POL').podstawa, R.inwestycje.pkb * M.ziemie(k, 'POL')) && blisko(zOn - M.podatki(k, 'DEU').podstawa, R.inwestycje.pkbGospodarza * M.ziemie(k, 'DEU')));
  }
  bogaty(f, 'POL', 5000); rel(f, 'POL', 'DEU', 40);
  M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'DEU' });
  ok(`najwyżej ${R.inwestycje.naPanstwo} firmy w jednym państwie`, inwPOL(f).length === 2 && !M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'DEU' }).ok);
  for (const x of ['FRA', 'CZE', 'SVK', 'LTU']) { rel(f, 'POL', x, 40); M.akcja(f, 'POL', { typ: 'inwestuj', cel: x }); }
  ok(`najwyżej ${R.inwestycje.max} firm zagranicznych, każda kolejna droższa`, inwPOL(f).length === R.inwestycje.max && !M.akcja(f, 'POL', { typ: 'inwestuj', cel: 'LTU' }).ok && M.kosztInwestycji(f, 'POL') > koszt * 1.5);
  const dzialajaca = f.inwestycje.find(i => i.w === 'DEU' && !(i.za > 0)), wBudowie = f.inwestycje.find(i => i.w === 'DEU' && i.za > 0);
  const stoi = (g, i) => g.narody.DEU.obiekty.some(o => o.typ === 'firma' && o.p[0] === i.p[0] && o.p[1] === i.p[1]);
  rel(f, 'POL', 'DEU', -100);
  // tura świata bywa burzliwa (trzęsienie ziemi może zburzyć świeżo przejętą firmę), więc sprawdzamy na kopiach z różnym losem
  const poTurze = [1, 2, 3, 4, 5, 6].map(zn => { const k = JSON.parse(JSON.stringify(f)); k.los = zn * 4099; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); return k; });
  ok('bardzo złe relacje: gospodarz nacjonalizuje firmy (działająca staje się jego zwykłą firmą, budowana przepada)', poTurze.every(k => !k.inwestycje.some(i => i.od === 'POL' && i.w === 'DEU') && k.inwestycje.filter(i => i.od === 'POL').length <= R.inwestycje.max - 2 && !stoi(k, wBudowie) && usterki(k).length === 0)
    && poTurze.filter(k => stoi(k, dzialajaca)).length >= 4);
  const w = gra('POL'); bogaty(w, 'POL', 1000); rel(w, 'POL', 'CZE', 40); M.akcja(w, 'POL', { typ: 'inwestuj', cel: 'CZE' });
  M.akcja(w, 'POL', { typ: 'wojna', cel: 'CZE' }); M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w);
  ok('wojna z gospodarzem: firma przepada', inwPOL(w).length === 0 && !M.akcja(w, 'POL', { typ: 'inwestuj', cel: 'CZE' }).ok);

  // --- szlaki morskie
  const z = gra('POL'); bogaty(z, 'POL'); z.narody.POL.d.flota = 8;
  ok('każde państwo ma swój szlak morski (oba scenariusze)', ['2026', '1936'].every(sc => { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 3 }); return Object.keys(g.narody).every(n => M.SZLAKI[M.szlakNarodu(g, n)]); })
    && M.szlakNarodu(z, 'POL') === 'polnocny' && M.szlakNarodu(z, 'CHN') === 'malakka' && M.szlakNarodu(z, 'USA') === 'atlantyk');
  ok('szlaki mają poprawne współrzędne', Object.values(M.SZLAKI).every(S => S.nazwa && S.punkty.every(c => c.length >= 2 && c.every(q => Math.abs(q[0]) <= 85 && Math.abs(q[1]) <= 180))));
  ok('operacje na szlaku wymagają floty i wskazania szlaku', !M.akcja(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku' }).ok && !M.akcja(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'xx' }).ok
    && (() => { const k = JSON.parse(JSON.stringify(z)); k.narody.POL.d.flota = 1; return !M.akcja(k, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' }).ok; })());
  z.umowy.push({ a: 'CHN', b: 'IND', od: 1 });
  const relCHN = M.relacja(z, 'POL', 'CHN'), handelCHN = M.premiaHandlowa(z, 'CHN');
  z.kontrakty = []; z.narody.CHN.skarb = 900;
  z.kontrakty.push({ id: 9101, od: 'IRQ', dla: 'CHN', s: 'ropa', ile: 2, cena: 4, zostalo: 4, tury: 4, start: 1, brak: 0 }, { id: 9102, od: 'MNG', dla: 'CHN', s: 'wegiel', ile: 2, cena: 2, zostalo: 4, tury: 4, start: 1, brak: 0 });
  const b = proba(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' });
  ok(`blokada szlaku: trwa ${R.szlaki.blokadaTury} tury, relacje −${R.szlaki.relacje} z użytkownikami`, b && b.s.blokadySzlakow.filter(x => x.kto === 'POL').length === 1 && b.s.blokadySzlakow.find(x => x.kto === 'POL').do === b.s.runda + R.szlaki.blokadaTury && M.relacja(b.s, 'POL', 'CHN') === relCHN - R.szlaki.relacje && M.relacja(b.s, 'POL', 'DEU') === M.relacja(z, 'POL', 'DEU'));
  ok('zablokowany szlak: handel o połowę słabszy', b && handelCHN > 0 && blisko(M.premiaHandlowa(b.s, 'CHN'), handelCHN * R.handel.zablokowany) && !!M.szlakZablokowany(b.s, 'CHN'));
  if (b) { const k = kopia(b.s), C = k.narody.CHN; C.dostawy = []; poczatekTury(k, 'CHN');
    ok('zablokowany szlak wstrzymuje kontrakty zza morza, ale sąsiad lądowy dostarcza dalej', !C.dostawy.some(d => d.k === 9101) && C.dostawy.some(d => d.k === 9102 && d.za === 1) && C.raport.some(t => /wstrzymana/.test(t)) && k.kontrakty.find(x => x.id === 9101).zostalo === 3 && M.styk(k, 'CHN', 'MNG')); }
  ok('blokada nie dotyka blokującego, jego sojuszników ani innych szlaków', b && !M.szlakZablokowany(b.s, 'POL') && !M.szlakZablokowany(b.s, 'DEU') && !M.akcja(b.s, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok
    && (() => { const k = JSON.parse(JSON.stringify(b.s)); k.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'CHN'] }); return !M.szlakZablokowany(k, 'CHN') && !!M.szlakZablokowany(k, 'IDN'); })());
  ok('blokada wygasa sama po wyznaczonym czasie', b && (() => { const g = JSON.parse(JSON.stringify(b.s)); for (let i = 0; i <= R.szlaki.blokadaTury; i++) { M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); } return !g.blokadySzlakow.some(x => x.kto === 'POL') && usterki(g).length === 0; })());
  ok('nie można zablokować szlaku, który już jest zablokowany', b && !M.akcja(b.s, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' }).ok);
  // przejmowanie statków
  const st = gra('POL'); bogaty(st, 'POL'); st.narody.POL.d.flota = 8;
  for (const n of M.uzytkownicySzlaku(st, 'malakka')) st.narody[n].dostawy = [];
  ok('przejmowanie statków: bez obcych transportów na szlaku nie ma czego brać', !M.akcja(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok);
  st.narody.CHN.dostawy = [{ s: 'wegiel', ile: 15, za: 2 }]; st.narody.KOR.dostawy = [{ s: 'zloto', ile: 10, za: 1 }, { s: 'ropa', ile: 5, za: 1 }];
  const kp = proba(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' });
  ok('przejmowanie statków: najcenniejszy transport na szlaku zmienia właściciela', kp && kp.s.narody.KOR.dostawy.length === 1 && kp.s.narody.CHN.dostawy.length === 1 && kp.s.narody.POL.dostawy.some(d => d.s === 'zloto' && d.ile === 10)
    && M.relacja(kp.s, 'POL', 'KOR') === M.relacja(st, 'POL', 'KOR') - M.SPECJALNE.kaperstwo.wrogie && kp.s.narody.POL.licz.s_kaperstwo === 1);
  const kn = proba(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }, false);
  ok('nieudane przejęcie: transport płynie dalej, flota ponosi straty', kn && kn.s.narody.KOR.dostawy.length === 2 && kn.s.narody.POL.d.flota + (kn.s.narody.POL.ul.flota || 0) < 8);
  ok(`po przejęciu statków państwo przez ${R.szlaki.konwoj} tury pływa w konwojach: nie da się mu zabrać kolejnego transportu`, kp && M.wKonwoju(kp.s, 'KOR') && kp.s.narody.KOR.konwoj === kp.s.runda + R.szlaki.konwoj
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.narody.POL.spec = []; g.narody.CHN.dostawy = []; return M.lupNaSzlaku(g, 'POL', 'malakka') === null && !M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok; })()
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.narody.POL.spec = []; const l = M.lupNaSzlaku(g, 'POL', 'malakka'); return l && l.kto === 'CHN'; })()
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.runda += R.szlaki.konwoj + 1; g.narody.CHN.dostawy = []; return !M.wKonwoju(g, 'KOR') && M.lupNaSzlaku(g, 'POL', 'malakka').kto === 'KOR'; })());
  { const g = JSON.parse(JSON.stringify(st)); g.narody.KOR.d.flota = 0; g.narody.CHN.d.flota = 10; const slaba = M.szansaNaSzlaku(g, 'POL', 'malakka', 'kaperstwo'), blok = M.szansaNaSzlaku(g, 'POL', 'malakka', 'blokadaSzlaku');
    g.narody.KOR.d.flota = 10; const silna = M.szansaNaSzlaku(g, 'POL', 'malakka', 'kaperstwo');
    ok('przejęcie zależy od floty państwa, do którego płynie transport, a blokada – od najsilniejszej floty na szlaku', slaba === 0.9 && silna < slaba && blok === silna); }
  ok('Arabia Saudyjska: pola naftowe dają co turę 1 000 t ropy', M.ZDOLNOSCI.ropa.surowce.ropa === 1 && gra('SAU').narody.SAU.zdolnosc === 'ropa');
  st.narody.KOR.tarcze = [st.runda + 3];
  const kt = M.akcja(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' });
  ok('ochrona prewencyjna chroni też transport na szlaku', kt.ok && kt.udana === false && st.narody.KOR.dostawy.length === 2 && st.narody.KOR.tarcze.length === 0);

  // --- znaczniki na mapie
  const fs = require('fs');
  const kopiaSym = require(G('js', 'symbole.js')), wspolny = fs.existsSync(G('..', 'wspolne', 'symbole.js')) ? require(G('..', 'wspolne', 'symbole.js')) : null;
  const uzyte = new Set(Object.values(M.ZNAKI.budynki).concat(Object.values(M.ZNAKI.surowce)).concat(Object.values(M.ZNAKI).filter(Array.isArray)).map(zn => zn[0]));
  ok(`wszystkie ${uzyte.size} symboli używanych na mapie są w katalogu symboli` + (wspolny ? ' (w kopii gry i we wspólnym katalogu map)' : ''), [...uzyte].every(k => kopiaSym.symbole[k] && kopiaSym.symbole[k].rysunek && (!wspolny || wspolny.symbole[k])));
  ok('każdy budynek i każdy surowiec ma swój symbol i kolor', Object.keys(M.BUDYNKI).every(bd => M.BUDYNKI[bd].wybor || /^#[0-9a-f]{6}$/.test((M.ZNAKI.budynki[bd] || [])[1])) && Object.keys(M.SUROWCE).every(x => /^#[0-9a-f]{6}$/.test((M.ZNAKI.surowce[x] || [])[1]))
    && M.znakBudynku({ typ: 'kopalnia', s: 'uran' })[0] === 'uran' && M.znakBudynku({ typ: 'firma' })[0] === 'przemysl');
  if (wspolny && JSON.stringify(wspolny.symbole) !== JSON.stringify(kopiaSym.symbole)) console.log('  ℹ js/symbole.js różni się od ../wspolne/symbole.js – gra uruchamiana obok folderu „wspolne” bierze symbole stamtąd.');
}

naglowek('5e. Wynik wojny i okupacja, państwa satelickie, ultimatum, finansowanie opozycji');
{
  const R = M.ZASADY;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 80; z++) { const k = JSON.parse(JSON.stringify(stan)); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const rel = (s, a, b, ile) => { s.relacje[[a, b].sort().join('|')] = ile; };
  const tura = (s, n) => { s.kolej = s.kolejnosc.indexOf(n); s.narody[n].zestawy = null; };   // oddaje ruch wskazanemu państwu
  const silny = (s, n) => { bogaty(s, n); for (const k of M.WOJSKA) s.narody[n].d[k] = 10; s.narody[n].d.technologia = 8; };
  // --- wynik wojny i okupacja frontowa
  const s = gra('POL'); bogaty(s, 'POL');
  M.akcja(s, 'POL', { typ: 'wojna', cel: 'BLR' });
  const W = M.wojna(s, 'POL', 'BLR'), z0 = M.ziemie(s, 'POL');
  W.postep = (W.a === 'POL' ? 1 : -1) * 40;
  const ok1 = M.okupacjeFrontowe(s), wyn = M.wynikWojny(s, 'POL', 'BLR'), cel = M.celFrontu(s, 'POL', 'BLR');
  ok('front +40: sporne terytorium jest w 40% okupowane przez nacierającego', ok1.length === 1 && ok1[0].kto === 'POL' && ok1[0].komu === 'BLR' && blisko(ok1[0].ulamek, 0.4) && cel && ok1[0].t === cel.cel && s.t[cel.cel].w === 'BLR');
  ok('okupacja od razu zabiera dochody: obrońca traci 40% wartości terytorium, okupant zyskuje połowę tego', blisko(M.ziemie(s, 'BLR'), 1 - 0.4 / s.t0.BLR) && blisko(M.ziemie(s, 'POL'), z0 + 0.4 * R.okupacja / s.t0.BLR));
  ok('wynik wojny: front, zajęte i stracone terytoria, sporne terytorium', wyn.postep === 40 && wyn.zajete === 0 && wyn.stracone === 0 && wyn.sporne === cel.cel && wyn.front === 'lad' && M.wynikWojny(s, 'BLR', 'POL').postep === -40 && M.wynikWojny(s, 'POL', 'DEU') === null);
  W.postep = (W.a === 'POL' ? 1 : -1) * -30;
  ok('gdy front się cofa, okupowane jest terytorium drugiej strony', M.okupacjeFrontowe(s)[0].kto === 'BLR' && s.t[M.okupacjeFrontowe(s)[0].t].w === 'POL' && M.ziemie(s, 'POL') < z0 && M.ziemie(s, 'BLR') > 1);
  { const k = JSON.parse(JSON.stringify(s)), Wk = M.wojna(k, 'POL', 'BLR'); silny(k, 'POL'); Wk.postep = (Wk.a === 'POL' ? 1 : -1) * 99; const c = M.celFrontu(k, 'POL', 'BLR').cel;
    M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
    ok('przy 100 pada to samo terytorium, które było okupowane', k.t[c].w === 'POL' && usterki(k).length === 0); }

  // --- państwa satelickie
  const b = gra('POL'); silny(b, 'POL'); M.akcja(b, 'POL', { typ: 'wojna', cel: 'BLR' });
  const Wb = M.wojna(b, 'POL', 'BLR'), ustaw = (st, p) => { const w = M.wojna(st, 'POL', 'BLR'); w.postep = (w.a === 'POL' ? 1 : -1) * p; };
  b.narody.BLR.d.wojsko = 9; b.narody.BLR.d.lotnictwo = 9; b.narody.BLR.d.flota = 9; b.narody.BLR.d.technologia = 8; b.narody.BLR.sur.zelazo = 50; b.narody.BLR.sur.ropa = 50; ustaw(b, 0);
  const odm = M.akcja(b, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'satelita' });
  ok('niepokonane państwo nie przyjmie zależności', odm.ok && odm.zgoda === false && satPOL(b).length === 0 && M.wWojnie(b, 'POL', 'BLR') && !M.akcja(b, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'xx' }).ok);
  ustaw(b, 60); b.sojusze.push({ nazwa: 'Test', czlonkowie: ['BLR', 'KAZ'] });
  const zg = M.akcja(b, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'satelita' });
  ok('pokój z zapisem o zależności: pokonany zostaje państwem satelickim, wojna się kończy', zg.ok && zg.zgoda && !M.wWojnie(b, 'POL', 'BLR') && M.patron(b, 'BLR') === 'POL' && M.satelityNarodu(b, 'POL').join() === 'BLR' && M.zalezne(b, 'POL', 'BLR'));
  ok('satelita wychodzi z sojuszy, a patron i satelita są wobec siebie jak sojusznicy', !b.sojusze.some(g => g.czlonkowie.includes('BLR')) && M.wSojuszu(b, 'POL', 'BLR') && M.sojusznicy(b, 'BLR').includes('POL') && M.sojusznicy(b, 'POL').includes('BLR'));
  const pBLR = M.podatki(b, 'BLR'), pPOL = M.podatki(b, 'POL');
  ok(`satelita oddaje patronowi ${Math.round(R.satelita.trybut * 100)}% podatków, patron zyskuje +${R.satelita.potega} potęgi`, blisko(pBLR.oddaje, pBLR.brutto * R.satelita.trybut, 0.06) && blisko(pPOL.dostaje, pBLR.oddaje, 0.06)
    && (() => { const k = JSON.parse(JSON.stringify(b)); k.satelity = []; return M.potega(b, 'POL') === M.potega(k, 'POL') + R.satelita.potega; })());
  { const k = JSON.parse(JSON.stringify(b)), skarb = k.narody.POL.skarb; tura(k, 'BLR'); k.narody.BLR.tura = 0; M.rozpocznijTure(k);
    ok('trybut naprawdę wpływa do skarbca patrona na początku tury satelity', k.narody.POL.skarb > skarb && blisko(k.narody.POL.skarb - skarb, M.podatki(k, 'BLR').oddaje, 0.6));
    ok('satelita nie wypowiada wojen i nie zawiera sojuszy', !M.akcja(k, 'BLR', { typ: 'wojna', cel: 'LTU' }).ok && !M.akcja(k, 'BLR', { typ: 'sojusz', cel: 'LTU' }).ok && !M.akcja(k, 'BLR', { typ: 'oferta', cel: 'LTU', daje: [], chce: [], sojusz: true }).ok && !M.akcja(k, 'BLR', { typ: 'zerwij', cel: 'POL' }).ok);
    ok('bunt: wojna z patronem kończy zależność', M.akcja(k, 'BLR', { typ: 'wojna', cel: 'POL' }).ok && M.patron(k, 'BLR') === null && M.wWojnie(k, 'POL', 'BLR') && usterki(k).length === 0); }
  { const k = JSON.parse(JSON.stringify(b)); tura(k, 'LTU'); M.akcja(k, 'LTU', { typ: 'wojna', cel: 'BLR' });
    ok('napaść na satelitę wciąga do wojny patrona', M.wWojnie(k, 'LTU', 'BLR') && M.wWojnie(k, 'LTU', 'POL')); }
  { const k = JSON.parse(JSON.stringify(b)); const r0 = M.relacja(k, 'POL', 'BLR');
    const Rk = R.kontyngent, lv = (g, n) => { const p = M.poziomy(g.narody[n]); return [p.wojsko, p.flota, p.lotnictwo]; };
    { const g = kopia(b); for (const k of ['wojsko', 'flota', 'lotnictwo']) { g.narody.POL.d[k] = 3; g.narody.POL.ul[k] = 0; g.narody.BLR.d[k] = 1; g.narody.BLR.ul[k] = 0; } const p0 = lv(g, 'POL'), s0 = lv(g, 'BLR'), relK = M.relacja(g, 'POL', 'BLR'), moze = M.mozliwyKontyngent(g, 'BLR');
      const kt = M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'BLR' }), p1 = lv(g, 'POL'), s1 = lv(g, 'BLR');
      ok('kontyngent: satelita wysyła 50 tys. żołnierzy, 5 okrętów i 20 samolotów (po 1 kroku), sam słabnie o tyle samo', kt.ok && moze.wojsko === 1 && moze.flota === 1 && moze.lotnictwo === 1 && p1.every((x, i) => blisko(x, p0[i] + 1)) && s1.every((x, i) => blisko(x, s0[i] - 1))
        && g.kontyngenty.length === 1 && g.kontyngenty[0].do === g.runda + Rk.tury && M.relacja(g, 'POL', 'BLR') === relK - Rk.relacje && /50 tys\. żołnierzy, 5 okrętów, 20 samolotów/.test(kt.tekst));
      ok('o kontyngent prosi tylko patron swojego satelitę i tylko jeden naraz', !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'BLR' }).ok && !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'LTU' }).ok && !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'POL' }).ok);
      { const h = kopia(g); h.runda += Rk.tury - 1; poczatekTury(h, 'POL'); const jeszcze = h.kontyngenty.length === 1; h.runda += 1; poczatekTury(h, 'POL');
        ok(`po ${Rk.tury} turach kontyngent wraca do domu`, jeszcze && h.kontyngenty.length === 0 && lv(h, 'POL').every((x, i) => blisko(x, p0[i], 0.3)) && lv(h, 'BLR').every((x, i) => blisko(x, s0[i], 0.3)) && usterki(h).length === 0); }
      { const h = kopia(g); M.akcja(h, 'POL', { typ: 'uwolnij', cel: 'BLR' });
        ok('uwolnienie satelity odsyła kontyngent od razu', h.kontyngenty.length === 0 && lv(h, 'POL').every((x, i) => blisko(x, p0[i])) && lv(h, 'BLR').every((x, i) => blisko(x, s0[i]))); }
      { const h = kopia(g); naTure(h, 'BLR'); M.akcja(h, 'BLR', { typ: 'wojna', cel: 'POL' });
        ok('bunt satelity też odsyła kontyngent', M.wWojnie(h, 'POL', 'BLR') && h.kontyngenty.length === 0 && lv(h, 'BLR').every((x, i) => blisko(x, s0[i]))); }
      { const h = kopia(b); for (const k of ['wojsko', 'flota', 'lotnictwo']) { h.narody.BLR.d[k] = -5; h.narody.BLR.ul[k] = 0; }
        ok('satelita bez wojsk niczego nie wyśle', !M.akcja(h, 'POL', { typ: 'kontyngent', cel: 'BLR' }).ok && h.kontyngenty.length === 0); } }
    ok('patron może uwolnić satelitę', !M.akcja(k, 'POL', { typ: 'uwolnij', cel: 'LTU' }).ok && M.akcja(k, 'POL', { typ: 'uwolnij', cel: 'BLR' }).ok && satPOL(k).length === 0 && M.relacja(k, 'POL', 'BLR') === r0 + 40 && !M.wSojuszu(k, 'POL', 'BLR')); }
  { const k = gra('POL'); bogaty(k, 'POL'); M.akcja(k, 'POL', { typ: 'wojna', cel: 'BLR' });
    const w = M.akcja(k, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'poddanie' });
    ok('można też samemu oddać się w zależność, żeby zakończyć wojnę', w.ok && w.zgoda && M.patron(k, 'POL') === 'BLR' && !M.wWojnie(k, 'POL', 'BLR') && !M.akcja(k, 'POL', { typ: 'wojna', cel: 'LTU' }).ok && usterki(k).length === 0); }
  { const k = JSON.parse(JSON.stringify(b)); for (let i = 0; i < 3; i++) { M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); }
    ok('zależność trwa przez kolejne tury, stan gry pozostaje spójny', usterki(k).length === 0 && (M.patron(k, 'BLR') === 'POL' || M.wWojnie(k, 'POL', 'BLR') || !k.narody.BLR.zyje)); }

  // --- wojna bez wspólnej granicy: wygrana na froncie kończy wojnę kapitulacją
  { const k = gra('ISR'); silny(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'RUS' });
    const w = M.wojna(k, 'ISR', 'RUS'), skarbR = k.narody.RUS.skarb = 400, skarbI = k.narody.ISR.skarb;
    for (const x of M.WOJSKA) k.narody.RUS.d[x] = -3;
    ok('Izrael i Rosja nie mają wspólnej granicy – nie ma terytorium do zajęcia', !M.styk(k, 'ISR', 'RUS') && M.celFrontu(k, 'ISR', 'RUS') === null && M.okupacjeFrontowe(k).length === 0);
    w.postep = (w.a === 'ISR' ? 1 : -1) * 99; const ziemieR = M.terytoriaNarodu(k, 'RUS').length;
    M.akcja(k, 'ISR', { typ: 'koniecTury' }); M.dalej(k);
    ok('front 100 bez wspólnej granicy: wojna się kończy, pokonany płaci kontrybucję i zostaje państwem satelickim zwycięzcy', !M.wWojnie(k, 'ISR', 'RUS') && M.patron(k, 'RUS') === 'ISR' && M.patron(k, 'ISR') === null
      && M.terytoriaNarodu(k, 'RUS').length === ziemieR && k.dziennik.some(d => d.tekst.includes('kapituluje') && d.tekst.includes('patron: Izrael')) && usterki(k).length === 0); }
  { const k = gra('ISR'); bogaty(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'RUS' });
    const w = M.wojna(k, 'ISR', 'RUS'); for (const x of M.WOJSKA) { k.narody.ISR.d[x] = -3; k.narody.RUS.d[x] = 10; } k.narody.RUS.sur.zelazo = 50; k.narody.RUS.sur.ropa = 50;
    w.postep = (w.a === 'ISR' ? 1 : -1) * -99;
    M.akcja(k, 'ISR', { typ: 'koniecTury' }); M.dalej(k);
    ok('to samo w drugą stronę: przegrana na froncie robi z gracza państwo satelickie, nie niszczy go', k.narody.ISR.zyje && !M.wWojnie(k, 'ISR', 'RUS') && M.patron(k, 'ISR') === 'RUS' && usterki(k).length === 0); }
  { const k = gra('ISR'); silny(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'CYP' }); const w = M.wojna(k, 'ISR', 'CYP'); w.postep = (w.a === 'ISR' ? 1 : -1) * 80;
    const a = M.akcja(JSON.parse(JSON.stringify(k)), 'ISR', { typ: 'pokoj', cel: 'CYP', warunek: 'satelita' }), b2 = M.akcja(JSON.parse(JSON.stringify(k)), 'ISR', { typ: 'pokoj', cel: 'CYP', warunek: 'poddanie' });
    ok('komunikat po pokoju mówi wprost, kto jest patronem', /Cypr zostaje państwem satelickim \(patron: Izrael\)/.test(a.tekst) && /Izrael zostaje państwem satelickim \(patron: Cypr\)/.test(b2.tekst)); }

  // --- ultimatum i koncesje
  const u = gra('POL'); bogaty(u, 'POL');
  for (const k of M.WOJSKA) u.narody.POL.d[k] = 0;
  ok('słabe państwo nie postawi ultimatum (groźba musi być wiarygodna)', M.przewaga(u, 'POL', 'LTU') < R.koncesje.przewaga && M.szansaUltimatum(u, 'POL', 'LTU') === 0 && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'gospodarcza' }).ok
    && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'xx' }).ok && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'POL', rodzaj: 'wojskowa' }).ok);
  silny(u, 'POL'); u.sojusze = u.sojusze.filter(g => !g.czlonkowie.includes('LTU'));
  const sz = M.szansaUltimatum(u, 'POL', 'LTU');
  ok('przewaga wojskowa daje szansę, że słabszy ustąpi', M.przewaga(u, 'POL', 'LTU') >= R.koncesje.przewaga && sz > 0.3 && sz <= 0.9);
  u.narody.LTU.sur.zloto = 20; const zl0 = u.narody.POL.sur.zloto, r0 = M.relacja(u, 'POL', 'LTU');
  const g1 = proba(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'gospodarcza' });
  ok(`koncesja gospodarcza: ${Math.round(R.koncesje.podatki * 100)}% podatków przez ${R.koncesje.tury} tur i część najcenniejszego surowca`, g1 && koncPOL(g1.s).length === 1 && koncPOL(g1.s)[0].do === g1.s.runda + R.koncesje.tury
    && blisko(M.podatki(g1.s, 'LTU').oddaje, M.podatki(g1.s, 'LTU').brutto * R.koncesje.podatki, 0.06) && M.podatki(g1.s, 'POL').dostaje > 0 && g1.s.narody.LTU.sur.zloto === 20 - R.koncesje.surowiec && g1.s.narody.POL.sur.zloto > zl0
    && M.relacja(g1.s, 'POL', 'LTU') === r0 - R.koncesje.relacje);
  ok('jedno ultimatum na turę, a to samo państwo dopiero po przerwie', g1 && !M.akcja(g1.s, 'POL', { typ: 'ultimatum', cel: 'LVA', rodzaj: 'gospodarcza' }).ok
    && (() => { const k = g1.s; k.narody.POL.ult = 0; return !M.akcja(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' }).ok; })());
  { const k = JSON.parse(JSON.stringify(u)); k.sojusze.push({ nazwa: 'Bałtyk', czlonkowie: ['LTU', 'FIN'] });
    for (const x of M.WOJSKA) k.narody.FIN.d[x] = -3;
    const dyp = k.narody.POL.d.dyplomacja + (k.narody.POL.ul.dyplomacja || 0), wpl = k.narody.LTU.d.wplywy;
    const p1 = proba(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'polityczna' });
    ok('koncesja polityczna: zrywa sojusze, blokuje nowe, podnosi obce wpływy i twoją dyplomację', p1 && !p1.s.sojusze.some(g => g.czlonkowie.includes('LTU')) && M.bezSojuszy(p1.s, 'LTU') && p1.s.narody.LTU.d.wplywy === Math.min(10, wpl + R.koncesje.wplywy)
      && blisko(p1.s.narody.POL.d.dyplomacja + (p1.s.narody.POL.ul.dyplomacja || 0), Math.min(10, dyp + R.koncesje.dyplomacja)) && !M.akcja(p1.s, 'POL', { typ: 'sojusz', cel: 'LTU' }).ok); }
  { const k = JSON.parse(JSON.stringify(u)); for (const x of M.WOJSKA) k.narody.LTU.d[x] = 2;
    const sila0 = M.silaWojska(k, 'POL'), prem0 = M.premiaObroncy(k, 'LTU', 'POL');
    const w1 = proba(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' });
    ok('koncesja wojskowa: demobilizacja, bazy (+10% siły) i brak premii obrońcy przeciw temu, kto ma bazy', w1 && M.WOJSKA.every(x => blisko(w1.s.narody.LTU.d[x] + (w1.s.narody.LTU.ul[x] || 0), 2 - R.koncesje.demobilizacja))
      && M.bazy(w1.s, 'POL') === 1 && blisko(M.silaWojska(w1.s, 'POL') / sila0, 1 + R.koncesje.bazy, 0.001) && prem0 > 1 && M.premiaObroncy(w1.s, 'LTU', 'POL') === 1 && M.premiaObroncy(w1.s, 'LTU', 'DEU') === prem0);
    if (w1) { const g = w1.s; for (let i = 0; i <= R.koncesje.tury; i++) { M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); }
      ok(`koncesja wygasa po ${R.koncesje.tury} turach`, !g.koncesje.some(x => x.od === 'LTU' && x.dla === 'POL') && usterki(g).length === 0); } }
  { const odmowa = proba(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' }, false);
    const st0 = odmowa ? odmowa.s.narody.POL.d.stabilnosc : 0;
    ok('odmowa: relacje w dół, powód do wojny – wypowiedzenie jej nie obniża poparcia', odmowa && koncPOL(odmowa.s).length === 0 && M.relacja(odmowa.s, 'POL', 'LTU') === r0 - R.koncesje.relacje - R.koncesje.odmowa
      && odmowa.s.narody.POL.casus.LTU === odmowa.s.runda + R.koncesje.casus && M.akcja(odmowa.s, 'POL', { typ: 'wojna', cel: 'LTU' }).ok && odmowa.s.narody.POL.d.stabilnosc === st0
      && (() => { const k = gra('POL'); const a = k.narody.POL.d.stabilnosc; M.akcja(k, 'POL', { typ: 'wojna', cel: 'LTU' }); return k.narody.POL.d.stabilnosc === Math.max(R.minStabilnosc, a - 1); })()); }
  { const k = gra(['POL', 'DEU']); silny(k, 'POL'); for (const x of M.WOJSKA) k.narody.DEU.d[x] = -2; k.sojusze = k.sojusze.filter(g => !g.czlonkowie.includes('DEU'));
    const kto = M.naTurze(k), on = kto === 'POL' ? 'DEU' : 'POL';
    if (kto !== 'POL') { silny(k, 'DEU'); for (const x of M.WOJSKA) k.narody.POL.d[x] = -2; }
    const w = M.akcja(k, kto, { typ: 'ultimatum', cel: on, rodzaj: 'gospodarcza' });
    const moje = st => st.koncesje.filter(x => x.od === on && x.dla === kto);   // inne państwa też zawierają koncesje – liczymy tylko tę parę
    ok('ultimatum wobec gracza czeka na jego odpowiedź', w.ok && k.propozycje.some(p => p.typ === 'ultimatum' && p.do === on) && moje(k).length === 0);
    const k2 = JSON.parse(JSON.stringify(k)), id = k.propozycje.find(p => p.typ === 'ultimatum').id;
    ok('gracz może ustąpić albo odmówić', M.akcja(k, on, { typ: 'odpowiedz', id, zgoda: true }).ok && moje(k).length === 1
      && M.akcja(k2, on, { typ: 'odpowiedz', id, zgoda: false }).ok && moje(k2).length === 0 && k2.narody[kto].casus[on] > 0); }

  // --- finansowanie opozycji
  const o = gra('POL'); bogaty(o, 'POL', 1000); o.narody.POL.d.wywiadZ = 8; o.narody.LTU.d.wywiadW = 0; o.narody.LTU.d.stabilnosc = 2; o.narody.LTU.ul.stabilnosc = 0;
  const sk0 = o.narody.POL.skarb, kosztO = M.kosztOpozycji(o, 'POL');
  const start = M.akcja(o, 'POL', { typ: 'opozycja', cel: 'LTU' });
  ok('finansowanie opozycji: pierwsza rata od razu, drugi raz w tym samym państwie się nie da', start.ok && blisko(o.narody.POL.skarb, sk0 - kosztO) && opoPOL(o).length === 1 && !M.akcja(o, 'POL', { typ: 'opozycja', cel: 'LTU' }).ok && !M.akcja(o, 'POL', { typ: 'opozycja', cel: 'POL' }).ok);
  ok(`najwyżej ${R.opozycja.max} państwa naraz; finansowanie można wstrzymać`, M.akcja(o, 'POL', { typ: 'opozycja', cel: 'LVA' }).ok && !M.akcja(o, 'POL', { typ: 'opozycja', cel: 'EST' }).ok && M.akcja(o, 'POL', { typ: 'opozycjaStop', cel: 'LVA' }).ok
    && !M.akcja(o, 'POL', { typ: 'opozycjaStop', cel: 'LVA' }).ok && opoPOL(o).length === 1);
  const poTurach = [1, 2, 3, 4, 5, 6, 7, 8].map(zn => { const k = JSON.parse(JSON.stringify(o)); k.los = zn * 4099; const st = k.narody.LTU.d.stabilnosc; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); return { k, spadek: st - (k.narody.LTU.d.stabilnosc + (k.narody.LTU.ul.stabilnosc || 0)) }; });
  const ciche = poTurach.filter(x => opoPOL(x.k).length === 1);
  ok('co turę poparcie rządu w państwie celu spada, a sponsor płaci ratę', ciche.length >= 5 && ciche.filter(x => x.spadek >= R.opozycja.efekt * M.skutecznoscOpozycji(o, 'POL', 'LTU') - 0.001).length >= 4 && M.skutecznoscOpozycji(o, 'POL', 'LTU') === 1);
  { const k = JSON.parse(JSON.stringify(o)); k.narody.POL.d.wywiadZ = 0; k.narody.LTU.d.wywiadW = 10;
    ok('silny kontrwywiad celu: mała skuteczność i duże ryzyko wykrycia', M.skutecznoscOpozycji(k, 'POL', 'LTU') === 0.2 && M.wykrycieOpozycji(k, 'POL', 'LTU') === 0.4 && M.wykrycieOpozycji(o, 'POL', 'LTU') === 0.03);
    const wykryte = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(zn => { const g = JSON.parse(JSON.stringify(k)); g.los = zn * 4099; const r = M.relacja(g, 'POL', 'LTU'); M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); return { g, r }; }).filter(x => opoPOL(x.g).length === 0);
    ok('wykrycie: siatka rozbita, finansowanie ustaje, relacje wyraźnie gorsze', wykryte.length >= 1 && wykryte.every(x => M.relacja(x.g, 'POL', 'LTU') <= x.r - R.opozycja.relacje + 6 && x.g.dziennik.some(d => d.tekst.includes('wykrywa')))); }
  { const k = JSON.parse(JSON.stringify(o)); k.narody.LTU.d.stabilnosc = R.opozycja.przewrotOd - 1; k.sojusze.push({ nazwa: 'Bałtyk', czlonkowie: ['LTU', 'FIN'] }); k.satelity.push({ s: 'LTU', p: 'RUS', od: 1 }); k.sojusze = k.sojusze.filter(g => g.nazwa === 'Bałtyk' ? false : true);
    const przewroty = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(zn => { const g = JSON.parse(JSON.stringify(k)); g.los = zn * 4099; M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); return g; }).filter(g => g.dziennik.some(d => d.tekst.includes('Przewrót')));
    ok('przy bardzo niskim poparciu dochodzi do przewrotu: nowy rząd zrywa zależność i wiąże się ze sponsorem', przewroty.length >= 1 && przewroty.every(g => M.patron(g, 'LTU') === null && g.opozycja.every(x => x.cel !== 'LTU') && M.relacja(g, 'POL', 'LTU') >= R.opozycja.poPrzewrocie - 6 && usterki(g).length === 0)); }
  { const k = JSON.parse(JSON.stringify(o)); k.opozycja = []; k.narody.LVA.tarcze = [k.runda + 3]; const r = M.relacja(k, 'POL', 'LVA');
    const w = M.akcja(k, 'POL', { typ: 'opozycja', cel: 'LVA' });
    ok('ochrona prewencyjna rozbija siatkę już na starcie', w.ok && w.udana === false && opoPOL(k).length === 0 && k.narody.LVA.tarcze.length === 0 && M.relacja(k, 'POL', 'LVA') === r - R.opozycja.relacje); }
  { const k = JSON.parse(JSON.stringify(o)); k.narody.POL.skarb = 0; k.narody.POL.d.gospodarka = -5; M.akcja(k, 'POL', { typ: 'koniecTury' }); k.narody.POL.skarb = -0; M.dalej(k);
    ok('stan gry spójny także wtedy, gdy sponsorowi kończą się pieniądze', usterki(k).length === 0); }
  ok('nowe symbole znaczników (wojna, państwo satelickie) są w katalogu', ['wojnaWygrana', 'wojnaRemis', 'wojnaPrzegrana', 'satelita'].every(x => require(G('js', 'symbole.js')).symbole[M.ZNAKI[x][0]]));
}

naglowek('5f. Rozbudowa budynków, dywersje i minimum wojsk, działania na froncie, sojusze, pakty, usunięte zadania');
{
  const R = M.ZASADY, maks = M.maxPoziomBudynku();
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 80; z++) { const k = kopia(stan); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  // --- rozbudowa budynków
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 5000, 25); N.d.korupcja = 0; N.obiekty = []; for (const t in N.bud) N.bud[t] = 0; N.kopalnie = {}; N.szyby = {}; N.czeka = [];
  const pelna = M.BUDYNKI.firma.koszt, kb = M.kosztBudowy(s, 'POL', 'firma', 'budowa'), kk = M.kosztBudowy(s, 'POL', 'firma', 'kupno');
  ok('nowy budynek kosztuje 60% pełnej ceny (pieniądze, surowce, odkup)', blisko(kb.pieniadze, pelna * P1, 0.06) && blisko(kk.pieniadze, M.BUDYNKI.firma.kupno * P1, 0.06) && Object.entries(kb.sur).every(([x, q]) => q === Math.ceil(M.BUDYNKI.firma.sur[x] * P1 - 1e-9)) && POZ.join() === '0,0.6,1,1.5,2.25' && maks === 4);
  const pkb0 = M.podatki(s, 'POL').podstawa, ziemie = M.ziemie(s, 'POL');
  N.bud.firma = 1; N.obiekty.push({ typ: 'firma', s: null, t: 'POL', p: [52, 20] });
  const pkb = () => (M.podatki(s, 'POL').podstawa - pkb0) / ziemie, koszty = [], przyrosty = [pkb()];
  for (let poz = 2; poz <= maks; poz++) { const k = M.kosztRozbudowy(s, 'POL', 0); koszty.push(k.pieniadze); const sk = N.skarb, w = M.akcja(s, 'POL', { typ: 'rozbuduj', i: 0 });
    if (poz === 2) ok('rozbudowa działa od razu i kosztuje przyrost wartości × 85% pełnej ceny; ten sam budynek tylko raz na turę', w.ok && N.obiekty[0].poz === 2 && blisko(sk - N.skarb, pelna * (POZ[2] - POZ[1]) * R.rozbudowa.cena, 0.06) && !M.akcja(s, 'POL', { typ: 'rozbuduj', i: 0 }).ok);
    przyrosty.push(pkb()); N.obiekty[0].rozb = 0; }
  ok('firma na poziomach 1–4 daje 60%, 100%, 150% i 225% pełnej wartości (3 / 5 / 7,5 / 11,25 mld $ PKB)', przyrosty.every((x, i) => blisko(x, 5 * POZ[i + 1], 0.06)) && koszty[0] < koszty[1] && koszty[1] < koszty[2]);
  ok('powyżej poziomu 4 rozbudować się nie da', N.obiekty[0].poz === maks && M.kosztRozbudowy(s, 'POL', 0) === null && !M.akcja(s, 'POL', { typ: 'rozbuduj', i: 0 }).ok && !M.akcja(s, 'POL', { typ: 'rozbuduj', i: 7 }).ok);
  { const g = kopia(s), X = g.narody.POL; X.obiekty = []; X.bud.firma = 0; const z0 = M.zuzycie(g, 'POL').cyw, w0 = M.wydobycie(g, 'POL');
    X.bud.elektrownia = 1; X.obiekty.push({ typ: 'elektrownia', s: null, t: 'POL', p: [52, 20] });
    const e1 = [M.zuzycie(g, 'POL').cyw.wegiel, M.wydobycie(g, 'POL').wegiel || 0]; X.obiekty[0].poz = 2; const e2 = [M.zuzycie(g, 'POL').cyw.wegiel, M.wydobycie(g, 'POL').wegiel || 0];
    X.obiekty[0].poz = 4; const e4 = M.zuzycie(g, 'POL').cyw, w4 = M.wydobycie(g, 'POL');
    ok('elektrownia: poziom 1 oszczędza 600 t węgla, poziom 2 cały 1000 t, poziom 4 także gaz i część ropy', e1[0] === z0.wegiel && blisko(e1[1] - (w0.wegiel || 0), P1) && e2[0] === z0.wegiel - 1 && blisko(e2[1], w0.wegiel || 0) && e4.wegiel === z0.wegiel - 1 && e4.gaz === z0.gaz - 1 && e4.ropa === z0.ropa && blisko((w4.ropa || 0) - (w0.ropa || 0), 0.25));
    X.obiekty = []; X.bud.elektrownia = 0; X.bud.zbrojeniownia = 3; const sila0 = (() => { const k = kopia(g); k.narody.POL.bud.zbrojeniownia = 0; return M.silaWojska(k, 'POL'); })();
    for (let i = 0; i < 3; i++) X.obiekty.push({ typ: 'zbrojeniownia', s: null, t: 'POL', p: [52, 20], poz: 1 });
    const z1 = M.silaWojska(g, 'POL') / sila0; X.obiekty.forEach(o => { o.poz = 4; }); const z4 = M.silaWojska(g, 'POL') / sila0;
    ok(`fabryki zbrojeniowe: 3 nowe dają +18%, a po pełnej rozbudowie najwyżej +${R.zbrojeniowniaMax * 10}%`, blisko(z1, 1 + 0.1 * 3 * P1, 0.001) && blisko(z4, 1 + 0.1 * R.zbrojeniowniaMax, 0.001));
    X.obiekty = [{ typ: 'port', s: null, t: 'POL', p: [54, 18], poz: 1 }]; X.bud.zbrojeniownia = 0; X.bud.port = 1; const l = [1, 2, 3, 4].map(q => { X.obiekty[0].poz = q; return M.limitKontraktow(g, 'POL'); });
    ok('port: +1, +2, +3 i +4 kontrakty na kolejnych poziomach', l[1] - l[0] === 1 && l[2] - l[0] === 2 && l[3] - l[0] === 3 && (() => { X.bud.port = 0; X.obiekty = []; return M.limitKontraktow(g, 'POL') === l[0] - 1; })()); }
  { const g = kopia(s); naTure(g, 'DEU'); bogaty(g, 'DEU'); g.narody.DEU.d.wywiadZ = 10; g.narody.POL.tarcze = []; g.narody.POL.budowy = [];
    const sab = proba(g, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok('sabotaż zabiera rozbudowanemu budynkowi jeden poziom zamiast go niszczyć', sab && sab.s.narody.POL.obiekty.length === 1 && sab.s.narody.POL.obiekty[0].poz === maks - 1 && sab.s.narody.POL.bud.firma === 1 && usterki(sab.s).length === 0);
    const g2 = kopia(g); g2.narody.POL.obiekty[0].poz = 1; const sab2 = proba(g2, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok('budynek na poziomie 1 sabotaż niszczy całkiem', sab2 && sab2.s.narody.POL.obiekty.length === 0 && sab2.s.narody.POL.bud.firma === 0);
    const g3 = kopia(g); g3.narody.POL.obiekty = []; g3.narody.POL.bud.firma = 0; g3.narody.POL.d.gospodarka = 0; g3.narody.POL.ul.gospodarka = 0; const sab3 = proba(g3, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok('sabotaż państwa bez budynków obniża PKB także wtedy, gdy gospodarka jest na poziomie startowym', sab3 && sab3.s.narody.POL.d.gospodarka === -1); }
  // --- dywersje i minimum wojsk
  { const g = gra('POL'), X = g.narody.POL, C = g.narody.DEU; bogaty(g, 'POL', 9000); X.d.wywiadZ = 10; C.tarcze = [];
    for (const k of M.WOJSKA) { C.d[k] = 0; C.ul[k] = 0; }
    ok('minimum wojsk: 100 tys. żołnierzy, 5 okrętów, 40 samolotów', M.minPoziom('wojsko') === -3 && M.fmtDzial('wojsko', -3) === '100 tys. żołnierzy' && M.fmtDzial('flota', -3) === '5 okrętów' && M.fmtDzial('lotnictwo', -3) === '40 samolotów' && M.minPoziom('gospodarka') === R.minPoziom);
    let stan = g, udane = 0;
    for (let i = 0; i < 6; i++) { stan.narody.POL.ops = []; const d = proba(stan, 'POL', { typ: 'operacja', rodzaj: 'dywersja', cel: 'DEU' }); if (!d) break; stan = d.s; udane++; }
    ok('dywersja zabiera 50 tys. żołnierzy także armii startowej (250 tys.) – trzy udane zbijają ją do 100 tys., kolejna jest odrzucana', udane === 3 && stan.narody.DEU.d.wojsko === -3 && (() => { stan.narody.POL.ops = []; const w = M.akcja(stan, 'POL', { typ: 'operacja', rodzaj: 'dywersja', cel: 'DEU' }); return !w.ok && /minimum/.test(w.blad); })());
    const f = proba(g, 'POL', { typ: 'operacja', rodzaj: 'dywersjaF', cel: 'DEU' }), l = proba(g, 'POL', { typ: 'operacja', rodzaj: 'dywersjaL', cel: 'DEU' });
    ok('dywersja we flocie (−5 okrętów) i w lotnictwie (−20 samolotów)', f && f.s.narody.DEU.d.flota === -1 && f.s.narody.DEU.d.wojsko === 0 && l && l.s.narody.DEU.d.lotnictwo === -1 && f.s.dziennik.slice(-3).some(d => /ubyło 5 okrętów/.test(d.tekst)) && l.s.dziennik.slice(-3).some(d => /ubyło 20 samolotów/.test(d.tekst)));
    const u = kopia(g); u.narody.DEU.d.wojsko = -3; u.narody.DEU.ul.wojsko = 0.4; u.wojny.push({ a: 'POL', b: 'DEU', od: u.runda, postep: 0 });
    const ud = proba(u, 'POL', { typ: 'atak', rodzaj: 'uderzenie', cel: 'DEU' });
    ok('uderzenia i straty wojenne też nie zbiją wojsk poniżej minimum', ud && ud.s.narody.DEU.d.wojsko === -3 && ud.s.narody.DEU.ul.wojsko === 0 && usterki(ud.s).length === 0); }
  // --- działania przesuwające front
  { const g = gra('POL'), X = g.narody.POL; bogaty(g, 'POL', 9000, 25); g.narody.BLR.tarcze = []; g.sojusze = [];
    for (const k of M.WOJSKA) { X.d[k] = 4; g.narody.BLR.d[k] = 0; g.narody.BLR.ul[k] = 0; }
    g.wojny.push({ a: 'POL', b: 'BLR', od: g.runda, postep: 0 }); const wojna = st => M.wojna(st, 'POL', 'BLR');
    ok('nowe działania wojenne są na liście i mają prognozę', ['artyleria', 'pancerne', 'powietrzne', 'morskie', 'kontratak'].every(r => M.ATAKI[r] && M.ATAKI[r].front && M.prognozaAtaku(g, 'POL', 'BLR', r)) && M.prognozaAtaku(g, 'POL', 'BLR', 'pancerne').szansa > 0.5 && M.prognozaAtaku(g, 'POL', 'DEU', 'artyleria') === null);
    { const k = kopia(g), w0 = M.poziomy(k.narody.BLR).wojsko, a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'BLR' });
      ok('ostrzał artyleryjski: pewny mały krok naprzód, wróg traci 10 tys. żołnierzy, raz na turę', a.ok && a.udana && wojna(k).postep >= 1 && wojna(k).postep <= 15 && blisko(w0 - M.poziomy(k.narody.BLR).wojsko, 0.2) && !M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'BLR' }).ok); }
    { const tak = proba(g, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' }), slaby = kopia(g); for (const k of M.WOJSKA) { slaby.narody.POL.d[k] = -3; slaby.narody.BLR.d[k] = 6; }
      const nie = proba(slaby, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' }, false);
      ok('uderzenie pancerne: udane przesuwa front o 25, nieudane cofa o 8', tak && wojna(tak.s).postep === 25 && nie && wojna(nie.s).postep === -8); }
    { const k = kopia(g); const a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' }), p1 = wojna(k).postep, b = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'morskie', cel: 'BLR' });
      ok('ofensywa powietrzna i wsparcie floty: przewaga w lotnictwie albo flocie przesuwa front, obie strony tracą sprzęt', a.ok && p1 >= 10 && p1 <= 20 && b.ok && wojna(k).postep > p1 && M.poziomy(k.narody.POL).lotnictwo < 4 && M.poziomy(k.narody.BLR).flota < 0 && N.licz !== undefined); }
    { const k = kopia(g); const zle = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' }); wojna(k).postep = -40;
      const a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' }), po = wojna(k).postep; wojna(k).postep = -3; k.narody.POL.ataki = [];
      const b = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' });
      ok('kontratak: tylko gdy przegrywasz, odzyskuje teren, ale nie przesunie frontu poza punkt wyjścia', !zle.ok && a.ok && po > -40 && po <= 0 && b.ok && wojna(k).postep === 0); }
    { const k = kopia(g); k.wojny.push({ a: 'POL', b: 'ESP', od: k.runda, postep: 0 });
      ok('ostrzał i uderzenie pancerne wymagają granicy lądowej; lotnictwo i flota działają także przez morze', !M.frontLadowy(k, 'POL', 'ESP') && !M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'ESP' }).ok && !M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'ESP' }).ok && M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'ESP' }).ok && M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'morskie', cel: 'ESP' }).ok); }
    { const k = kopia(g); k.narody.BLR.tarcze = [k.runda + 3]; const sk = k.narody.POL.skarb, a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' });
      ok('ochrona prewencyjna zatrzymuje także nowe natarcia', a.ok && a.udana === false && wojna(k).postep === 0 && k.narody.BLR.tarcze.length === 0 && k.narody.POL.skarb < sk); }
    { const k = kopia(g); wojna(k).postep = 95; k.narody.POL.d.lotnictwo = 10; const t0 = M.terytoriaNarodu(k, 'POL').length; M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' });
      ok('działanie, które doprowadza front do 100, od razu rozstrzyga bitwę o terytorium', (M.terytoriaNarodu(k, 'POL').length > t0 || !k.narody.BLR.zyje) && usterki(k).length === 0); } }
  // --- wojna pozycyjna: postawy, okopy, wyczerpanie natarcia, sojusznicy, desant
  { const g = gra('POL'), X = g.narody.POL, B = g.narody.BLR, Rp = R.pozycyjna; bogaty(g, 'POL', 9000, 25); g.sojusze = []; g.satelity = []; B.tarcze = []; B.skarb = 0; for (const x in B.sur) B.sur[x] = 3;
    for (const k of M.WOJSKA) { X.d[k] = 2; X.ul[k] = 0; B.d[k] = 2; B.ul[k] = 0; } X.d.technologia = B.d.technologia = 0; X.d.stabilnosc = B.d.stabilnosc = 0; X.bud.zbrojeniownia = B.bud.zbrojeniownia = 0; X.mob = B.mob = 0; X.zaop = B.zaop = true; X.glowice = B.glowice = 0;
    g.wojny.push({ a: 'POL', b: 'BLR', od: g.runda, postep: 0 }); const W = st => M.wojna(st, 'POL', 'BLR');
    ok(`front sam rusza się o połowę wolniej (tempo ${R.wojna.tempo}), a desant daje +${R.specjalne.desant}`, R.wojna.tempo === 110 && R.specjalne.desant === 25 && /o 25 /.test(M.SPECJALNE.desant.opis));
    ok('postawa: domyślnie równowaga, zmiana raz na turę na każdy front', M.postawa(g, 'POL', 'BLR') === 'rownowaga' && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'rownowaga' }).ok && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'xx' }).ok && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'DEU', postawa: 'obrona' }).ok
      && (() => { const k = kopia(g); return M.akcja(k, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'obrona' }).ok && M.postawa(k, 'POL', 'BLR') === 'obrona' && M.postawaZmieniona(k, 'POL', 'BLR') && !M.akcja(k, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'natarcie' }).ok; })());
    const z = (pa, pb, oa = 0, ob = 0, postep = 0) => { const k = kopia(g), w = W(k); w.pa = pa; w.pb = pb; w.oa = oa; w.ob = ob; w.postep = postep; return k; };
    const f = (...a) => M.prognozaFrontu(z(...a), 'POL', 'BLR');
    const fS = (...a) => { const k = z(...a); k.narody.POL.d.wojsko = 5; return M.prognozaFrontu(k, 'POL', 'BLR'); };   // to samo, gdy Polska jest wyraźnie silniejsza
    ok('natarcie pcha front mocniej niż równowaga; obrona wroga hamuje natarcie; kto się broni, nie idzie naprzód; dwie obrony = front stoi', f('natarcie', 'rownowaga') > f('rownowaga', 'rownowaga') && fS('rownowaga', 'rownowaga') > 0 && fS('rownowaga', 'obrona') < fS('rownowaga', 'rownowaga') && fS('natarcie', 'obrona') > fS('rownowaga', 'obrona') && f('rownowaga', 'obrona') === 0 && f('obrona', 'rownowaga') <= 0 && f('obrona', 'obrona') === 0
      && (() => { const k = z('obrona', 'rownowaga'); k.narody.POL.d.wojsko = 9; return M.prognozaFrontu(k, 'POL', 'BLR') === 0; })());
    { const bez = z('rownowaga', 'rownowaga'), obr = z('rownowaga', 'obrona', 0, 2);
      ok(`obrona: +${Math.round((Rp.obrona - 1) * 100)}% siły i +${Rp.okop * 100}% za każdy poziom okopów`, blisko(M.silaObrony(obr, 'BLR', 'POL') / M.silaObrony(bez, 'BLR', 'POL'), Rp.obrona * (1 + 2 * Rp.okop), 0.001) && M.okopy(obr, 'BLR', 'POL') === 2 && M.prognozaAtaku(obr, 'POL', 'BLR', 'ofensywa').ruch < M.prognozaAtaku(bez, 'POL', 'BLR', 'ofensywa').ruch); }
    { const k = z('obrona', 'rownowaga'), w0 = M.poziomy(k.narody.POL).wojsko; const okopy = [];
      for (let i = 0; i < 4; i++) { M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); if (M.wWojnie(k, 'POL', 'BLR')) { k.narody.BLR.skarb = 0; okopy.push(M.okopy(k, 'POL', 'BLR')); } }
      ok(`w obronie okopy rosną co turę, najwyżej do ${Rp.okopyMax}`, okopy.length === 4 && okopy[0] === 1 && okopy[1] === 2 && okopy[2] === Rp.okopyMax && okopy[3] === Rp.okopyMax && usterki(k).length === 0);
      const r = kopia(k); W(r).pa = 'rownowaga'; M.akcja(r, 'POL', { typ: 'koniecTury' }); M.dalej(r);
      const n = kopia(k); W(n).za = 0; const pn = M.akcja(n, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'natarcie' });
      ok('poza obroną okopy słabną o poziom na turę, a przejście do natarcia porzuca je od razu', M.wWojnie(r, 'POL', 'BLR') && M.okopy(r, 'POL', 'BLR') === Rp.okopyMax - 1 && pn.ok && M.okopy(n, 'POL', 'BLR') === 0); }
    { const k = z('rownowaga', 'obrona', 3, 2); M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'BLR' }); const poOstrzale = [M.okopy(k, 'BLR', 'POL'), M.okopy(k, 'POL', 'BLR')];
      M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'BLR' });
      ok('ostrzał artyleryjski burzy poziom okopów wroga, a własny szturm wyprowadza wojsko z okopów', poOstrzale[0] === 1 && poOstrzale[1] === 3 && M.okopy(k, 'POL', 'BLR') === 0);
      M.akcja(k, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'obrona' }); M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
      ok('po szturmie okopy w tej turze nie rosną', !M.wWojnie(k, 'POL', 'BLR') || M.okopy(k, 'POL', 'BLR') === 0); }
    { const k0 = z('rownowaga', 'rownowaga', 0, 0, 0), k1 = z('rownowaga', 'rownowaga', 0, 0, 100), k2 = z('rownowaga', 'rownowaga', 0, 0, -60);
      ok(`wyczerpanie natarcia: przy froncie +100 nacierający ma o ${Rp.wyczerpanie * 100}% mniej siły, wycofany – pełną`, blisko(M.wyczerpanie(k1, 'POL', 'BLR'), 1 - Rp.wyczerpanie) && blisko(M.silaNatarcia(k1, 'POL', 'BLR') / M.silaNatarcia(k0, 'POL', 'BLR'), 1 - Rp.wyczerpanie, 0.001) && M.wyczerpanie(k2, 'POL', 'BLR') === 1 && blisko(M.wyczerpanie(k2, 'BLR', 'POL'), 1 - Rp.wyczerpanie * 0.6)); }
    { const k = z('natarcie', 'rownowaga'), w0 = M.poziomy(k.narody.POL).wojsko; k.narody.BLR.skarb = 0; k.los = 4242; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
      ok('natarcie co turę kosztuje żołnierzy', M.poziomy(k.narody.POL).wojsko <= w0 - Rp.straty + 1e-9); }
    { const k = z('rownowaga', 'rownowaga'), a0 = M.silaRodzajuNaFroncie(k, 'BLR', 'POL', 'lotnictwo'), p0 = M.prognozaAtaku(k, 'POL', 'BLR', 'powietrzne').ruch, s0 = M.silaObrony(k, 'BLR', 'POL');
      k.sojusze.push({ nazwa: 'T', czlonkowie: ['BLR', 'KAZ'], od: 1 }); k.narody.KAZ.d.lotnictwo = 8; k.narody.KAZ.d.wojsko = 8; k.wojny.push({ a: 'POL', b: 'KAZ', od: k.runda, postep: 0 });
      ok(`sojusznik walczący z tym samym wrogiem liczy się w ${R.wojna.sojusznik * 100}% we wszystkich działaniach (także w powietrzu i na morzu)`, M.silaRodzajuNaFroncie(k, 'BLR', 'POL', 'lotnictwo') > a0 && M.prognozaAtaku(k, 'POL', 'BLR', 'powietrzne').ruch < p0 && M.silaSojusznikowNaFroncie(k, 'BLR', 'POL') > 0 && M.silaObrony(k, 'BLR', 'POL') > s0
        && blisko(M.silaSojusznikowNaFroncie(k, 'BLR', 'POL'), M.silaWojska(k, 'KAZ', M.rodzajFrontu(k, 'BLR', 'POL')) * R.wojna.sojusznik, 0.001)); }
  }
  // --- sojusze, staż umów, pakty
  { const g = gra('POL'), X = g.narody.POL; bogaty(g, 'POL', 5000); g.sojusze = []; g.umowy = []; g.kontrakty = [];
    const sila0 = M.silaWojska(g, 'POL'), szansa0 = M.szansaOperacji(g, 'DEU', 'POL'), cena0 = M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4).cena;
    g.sojusze.push({ nazwa: 'T1', czlonkowie: ['POL', 'IRQ'], od: g.runda });
    ok(`sojusznik: +${R.sojusz.manewry * 100}% siły wojsk, obce operacje trudniejsze o ${R.sojusz.wywiad * 100} pkt proc., kontrakty tańsze o ${R.sojusz.kontrakty * 100}%`, blisko(M.silaWojska(g, 'POL') / sila0, 1 + R.sojusz.manewry, 0.001) && blisko(szansa0 - M.szansaOperacji(g, 'DEU', 'POL'), R.sojusz.wywiad, 0.001) && blisko(M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4).cena / cena0, 1 - R.sojusz.kontrakty, 0.01) && M.traktat(g, 'POL', 'IRQ'));
    ustawRelacje(g, 'POL', 'IRQ', R.kontrakty.minRelacje - 5);
    ok('sojusznik może odmówić kontraktu, gdy relacje są bardzo złe', !!M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4).odmowa);
    for (const x of ['CZE', 'LTU', 'SVK', 'SWE']) g.sojusze.push({ nazwa: 'T' + x, czlonkowie: ['POL', x], od: g.runda });
    const zSat = kopia(g); zSat.sojusze = []; zSat.satelity.push({ s: 'CZE', p: 'POL', od: 1 });
    ok(`manewry dają najwyżej +${R.sojusz.manewry * R.sojusz.manewryMax * 100}%, a państwo satelickie to nie sojusznik z traktatu`, blisko(M.silaWojska(g, 'POL') / sila0, 1 + R.sojusz.manewry * R.sojusz.manewryMax, 0.001) && blisko(M.silaWojska(zSat, 'POL'), sila0 * (M.silaWojska(zSat, 'POL') / M.silaWojska((() => { const k = kopia(zSat); k.satelity = []; return k; })(), 'POL')), 0.001) && M.sojusznicyTraktatowi(zSat, 'POL').length === 0);
    { const k = kopia(g); k.sojusze = [{ nazwa: 'T', czlonkowie: ['POL', 'CZE'], od: 1 }]; k.narody.CZE.d.technologia = 6; k.narody.POL.d.technologia = 1; k.narody.POL.ul.technologia = 0; const bez = kopia(k); bez.sojusze = [];
      poczatekTury(k, 'POL'); poczatekTury(bez, 'POL');
      ok('słabszy technologicznie sojusznik co turę nadrabia', blisko(M.poziomy(k.narody.POL).technologia - M.poziomy(bez.narody.POL).technologia, R.sojusz.technologia, 0.001)); }
    { const k = kopia(g); k.sojusze = []; k.umowy = [{ a: 'POL', b: 'CZE', od: k.runda }]; const p0 = M.premiaHandlowa(k, 'POL'); k.runda += R.staz.co * 2; const p2 = M.premiaHandlowa(k, 'POL'); k.runda += R.staz.co * 20;
      ok(`staż umowy handlowej: co ${R.staz.co} tury +${R.staz.podatki * 100}% podatków, najwyżej +${R.staz.podatki * R.staz.max * 100}%`, M.stazUmowy(k, k.umowy[0]) === R.staz.max && blisko(p2 - p0, 2 * R.staz.podatki, 0.0001) && blisko(M.premiaHandlowa(k, 'POL') - p0, R.staz.max * R.staz.podatki, 0.0001)); }
    // pakt o nieagresji
    { const k = gra('POL'); bogaty(k, 'POL', 5000); k.sojusze = []; ustawRelacje(k, 'POL', 'CZE', 0); ustawRelacje(k, 'POL', 'DEU', 5);
      const w = M.akcja(k, 'POL', { typ: 'pakt', cel: 'CZE' }), pk = M.pakt(k, 'POL', 'CZE');
      ok(`pakt o nieagresji: na ${R.pakt.tury} tur, relacje +${R.pakt.start}`, w.ok && w.zgoda && pk && pk.do === k.runda + R.pakt.tury && M.relacja(k, 'POL', 'CZE') === R.pakt.start && M.paktyNarodu(k, 'POL').join() === 'CZE' && !M.akcja(k, 'POL', { typ: 'pakt', cel: 'CZE' }).ok && usterki(k).length === 0);
      ok('z paktem nie postawisz ultimatum, a bardzo wrogie państwo paktu nie podpisze', !M.akcja(k, 'POL', { typ: 'ultimatum', cel: 'CZE', rodzaj: 'gospodarcza' }).ok && (() => { const q = kopia(k); ustawRelacje(q, 'POL', 'LTU', -60); const o = M.akcja(q, 'POL', { typ: 'pakt', cel: 'LTU' }); return o.ok && o.zgoda === false && !M.pakt(q, 'POL', 'LTU'); })());
      { const q = kopia(k), r0 = M.relacja(q, 'POL', 'CZE'); M.akcja(q, 'POL', { typ: 'koniecTury' }); M.dalej(q);
        ok('w czasie paktu relacje rosną co turę', M.pakt(q, 'POL', 'CZE') && M.relacja(q, 'POL', 'CZE') >= r0 + R.pakt.relacje); }
      { const q = kopia(k); q.pakty.find(x => [x.a, x.b].includes('POL')).do = q.runda + 1; M.akcja(q, 'POL', { typ: 'koniecTury' }); M.dalej(q);
        ok('pakt wygasa po czasie', !M.pakt(q, 'POL', 'CZE') && !q.pakty.some(x => [x.a, x.b].includes('POL'))); }
      { const q = kopia(k), rDEU = M.relacja(q, 'POL', 'DEU'); q.narody.POL.d.wojsko = 8; const bezPaktu = kopia(q); bezPaktu.pakty = []; M.akcja(bezPaktu, 'POL', { typ: 'wojna', cel: 'CZE' }); const st = bezPaktu.narody.POL.d.stabilnosc; const wo = M.akcja(q, 'POL', { typ: 'wojna', cel: 'CZE' });
        ok(`złamanie paktu: wojna wybucha, ale poparcie −${R.pakt.stabilnosc * 5}% i relacje z mocarstwami −${R.pakt.opinia}`, wo.ok && /pakt/.test(wo.tekst) && M.wWojnie(q, 'POL', 'CZE') && !M.pakt(q, 'POL', 'CZE') && q.narody.POL.d.stabilnosc === st - R.pakt.stabilnosc && M.relacja(q, 'POL', 'DEU') === rDEU - R.pakt.opinia && usterki(q).length === 0); } }
  }
  // --- usunięte zadania
  { const k = gra('POL'), X = k.narody.POL;
    ok('proste zadania (Inwestycja, Partnerzy handlowi, Czyste ręce, Suwerenność, Pomoc zagraniczna) zostały usunięte', ['budynek', 'umowa', 'korupcja', 'wplywy', 'pomoc'].every(t => !M.ZADANIA.male[t]) && Object.keys(M.ZADANIA.male).length >= 14 && X.zad.male.every(z => z && M.ZADANIA.male[z.t]));
    X.zad.male[3] = { t: 'umowa', start: 0, pkt: 8 }; const info = M.zadanieInfo(k, 'POL', X.zad.male[3]); M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'wegiel', ile: 1 });
    poczatekTury(k, 'POL');
    ok('stary zapis z usuniętym zadaniem działa dalej: zadanie zostaje wymienione na inne', info.gotowe === false && X.zad.male[3] && !!M.ZADANIA.male[X.zad.male[3].t] && X.raport.some(t => /usunięte z gry/.test(t)) && usterki(k).length === 0); }
}

naglowek('6. Błędne dane nie psują gry');
{
  const s = gra('POL'); bogaty(s, 'POL', 500, 10);
  const smieci = [NaN, -4, 0, 'abc', undefined, null, Infinity, 2.7];
  for (const ile of smieci) {
    M.akcja(s, 'POL', { typ: 'sprzedaj', s: 'ropa', ile }); M.akcja(s, 'POL', { typ: 'dar', cel: 'DEU', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'dar', cel: 'DEU', kwota: ile });
    M.akcja(s, 'POL', { typ: 'bankWplac', ile }); M.akcja(s, 'POL', { typ: 'bankWyplac', ile }); M.akcja(s, 'POL', { typ: 'bankSprzedaj', ile });
    M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'surowiec', s: 'ropa', ile }], chce: [{ typ: 'pieniadze', ile }] }); M.akcja(s, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile, tury: ile }); M.akcja(s, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile, tury: 4 }); M.akcja(s, 'POL', { typ: 'czarnyRynek', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'eksport', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'zerwijKontrakt', id: ile });
  }
  ok('bzdurne ilości (puste pole, ujemne, ułamki, tekst) nie psują skarbu ani magazynów', usterki(s).length === 0);
  ok('nieznana akcja i nieistniejące państwo są odrzucane', !M.akcja(s, 'POL', { typ: 'cokolwiek' }).ok && !M.akcja(s, 'POL', { typ: 'wojna', cel: 'XXX' }).ok && !M.akcja(s, 'XXX', { typ: 'koniecTury' }).ok);
  ok('nie można grać w cudzej turze', !M.akcja(s, 'DEU', { typ: 'rozwin', dzial: 'wojsko' }).ok);
}

// ---------------------------------------------------------------------------
naglowek('7. Całe partie rozgrywane przez komputer (' + (DLUGI ? 'długie' : 'szybkie') + ')');
{
  const tur = DLUGI ? 70 : 30;
  for (const [sc, ziarno] of DLUGI ? [['2026', 11], ['1936', 12], ['2026', 13], ['1936', 14], ['2026', 15], ['2026', 16]] : [['2026', 11], ['1936', 12]]) {
    const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno }); let u = [], wyjatek = null;
    try { for (let r = 0; r < tur && !s.koniec; r++) { M.dalej(s, 1); u = u.concat(usterki(s)); } } catch (e) { wyjatek = e; }
    const pkt = Math.max(...Object.values(s.narody).filter(N => N.zad).map(N => N.zad.pkt));
    const wynik = s.koniec && s.koniec.zwyciezca ? `wygrywa ${s.narody[s.koniec.zwyciezca].nazwa}` : `najlepszy ma ${pkt} pkt za zadania`;
    ok(`${sc}: ${s.runda} tur bez błędów (${wynik})` + (wyjatek ? ' – ' + wyjatek.message : u.length ? ' – ' + u[0] : ''), !wyjatek && !u.length);
    if (DLUGI) ok(`${sc}: gra kończy się wykonaniem zadań`, !!s.koniec && s.koniec.powod === 'zadania');
  }
}

naglowek('8. Losowe klikanie – trzech graczy robi przypadkowe (także bezsensowne) ruchy');
{
  let ziarno = 12345; const rnd = () => { ziarno = (ziarno * 1103515245 + 12345) & 0x7fffffff; return ziarno / 0x7fffffff; };
  const los = a => a[Math.floor(rnd() * a.length)];
  function ruch(stan, n) {
    const zywe = Object.keys(stan.narody).filter(x => stan.narody[x].zyje), sas = M.sasiedniNarody(stan, n), moje = M.terytoriaNarodu(stan, n);
    const cel = rnd() < 0.6 && sas.length ? los(sas) : los(zywe), sur = los(Object.keys(M.SUROWCE)), dz = los(Object.keys(M.DZIALY)), c = los(Object.keys(M.CIESNINY));
    const ile = los([0, 1, 3, 5, 12, 999, -4, 2.7, NaN]);
    const poz = () => los([{ typ: 'pieniadze', ile: los([1, 5, 30, 9999, -3]) }, { typ: 'surowiec', s: sur, ile: los([1, 5, 50, 0]) }, { typ: 'przywilej' }, { typ: 'blokada', c, cel: los(zywe) }, { typ: 'cos' }]);
    const wrog = M.wrogowie(stan, n);
    return los([
      { typ: 'kontrakt', od: cel, s: sur, ile, tury: los([4, 8, 12, 5]) }, { typ: 'kontrakt', od: (los(M.ofertyKontraktow(stan, n)) || {}).od, s: sur, ile: los([1, 2, 4]), tury: los([4, 8, 12]) }, { typ: 'kontrakt', od: los(zywe), s: sur, ile: 1, tury: 4 },
      { typ: 'zerwijKontrakt', id: (los(stan.kontrakty) || {}).id }, { typ: 'eksport', s: sur, ile, zakaz: rnd() < 0.3 ? [cel] : undefined }, { typ: 'czarnyRynek', s: sur, ile }, { typ: 'zaopatrzenie', s: sur, ile }, { typ: 'kontyngent', cel },
      { typ: 'sprzedaj', s: sur, ile }, { typ: 'mobilizacja' }, { typ: 'rozbuduj', i: los([0, 1, 2, 5, -1, NaN]) }, { typ: 'rozbuduj', i: 0 }, { typ: 'pakt', cel }, { typ: 'postawa', cel: wrog.length ? los(wrog) : cel, postawa: los(['natarcie', 'obrona', 'rownowaga', 'xx']) },
      { typ: 'rozwin', dzial: dz }, { typ: 'rozwin', dzial: dz }, { typ: 'program', dzial: dz }, { typ: 'program', dzial: dz },
      { typ: 'buduj', budynek: los(Object.keys(M.BUDYNKI).concat('xx')), s: sur, tryb: los(['budowa', 'kupno']) },
      { typ: 'operacja', rodzaj: los(Object.keys(M.OPERACJE)), cel }, { typ: 'wojna', cel }, { typ: 'pokoj', cel }, { typ: 'umowa', cel },
      { typ: 'oferta', cel, daje: rnd() < 0.7 ? [poz()] : [], chce: rnd() < 0.7 ? [poz()] : [], umowa: rnd() < 0.3, sojusz: rnd() < 0.3 },
      { typ: 'zerwijUmowe', cel }, { typ: 'dar', cel, kwota: los([1, 10, 99999, -5, NaN]) }, { typ: 'dar', cel, s: sur, ile },
      { typ: 'blokuj', c, cel }, { typ: 'odblokuj', c, cel }, { typ: 'bankWplac', ile }, { typ: 'bankWyplac', ile }, { typ: 'bankSprzedaj', ile },
      { typ: 'postaw', i: los([0, 0, 1]), t: rnd() < 0.8 && moje.length ? los(moje) : los(Object.keys(stan.t)), p: [rnd() * 100 - 50, rnd() * 300 - 150] },
      { typ: 'atak', rodzaj: los(Object.keys(M.ATAKI)), cel: rnd() < 0.7 && wrog.length ? los(wrog) : cel },
      { typ: 'odpowiedz', id: (stan.propozycje.find(p => p.do === n) || { id: 99999 }).id, zgoda: rnd() < 0.5 }, { typ: 'nieznana' },
      { typ: 'wymienZadanie', i: los([0, 1, 2, 3, 4, 7]) }, { typ: 'ochrona' }, { typ: 'przerob', rodzaj: los(Object.keys(M.PRZEROB).concat('xx')) }, { typ: 'prosba', cel },
      { typ: 'specjalna', rodzaj: los(Object.keys(M.SPECJALNE).concat('xx')), cel, szlak: los(Object.keys(M.SZLAKI).concat('xx')) }, { typ: 'specjalna', rodzaj: los(['blokadaSzlaku', 'kaperstwo']), szlak: los(Object.keys(M.SZLAKI)) },
      { typ: 'inwestuj', cel }, { typ: 'inwestuj', cel: los(zywe) },
      { typ: 'ultimatum', cel, rodzaj: los(Object.keys(M.KONCESJE).concat('xx')) }, { typ: 'ultimatum', cel: los(zywe), rodzaj: los(Object.keys(M.KONCESJE)) }, { typ: 'opozycja', cel }, { typ: 'opozycjaStop', cel }, { typ: 'uwolnij', cel },
      { typ: 'pokoj', cel: wrog.length ? los(wrog) : cel, warunek: los(['satelita', 'poddanie', undefined, 'xx']) }, { typ: 'specjalna', rodzaj: los(Object.keys(M.SPECJALNE)), cel: rnd() < 0.5 && wrog.length ? los(wrog) : cel }
    ]);
  }
  const gier = DLUGI ? 8 : 2, tur = DLUGI ? 40 : 20;
  let akcji = 0, udanych = 0, wyjatki = [], u = [];
  for (let g = 0; g < gier; g++) {
    const sc = g % 2 ? '1936' : '2026', lista = window.SCENARIUSZE[sc].grywalne;
    const gracze = [lista[g % lista.length], lista[(g * 5 + 3) % lista.length], lista[(g * 7 + 8) % lista.length]].filter((x, i, a) => a.indexOf(x) === i);
    const stan = M.nowaGra({ scenariusz: sc, gracze, ziarno: 100 + g });
    for (const n of gracze) M.akcja(stan, n, { typ: 'wybierzZestaw', i: g % 5 });
    let n = M.dalej(stan), kroki = 0;
    while (n && stan.runda <= tur && kroki++ < tur * 4) {
      const N = stan.narody[n];
      if (stan.koniec && !stan.koniec.zamknieta) stan.koniec = null;   // po zwycięstwie gramy dalej
      if (rnd() < 0.5) { N.skarb += 200; for (const s in N.sur) N.sur[s] = Math.min(M.pojemnosc(stan, n), N.sur[s] + 10); }   // żeby ruchy częściej się udawały
      for (let i = 0; i < 40 && N.zyje && M.naTurze(stan) === n; i++) {
        const a = ruch(stan, n);
        try { const w = M.akcja(stan, n, a); akcji++; if (w.ok) udanych++; else if (!w.blad) u.push('odmowa bez wyjaśnienia: ' + a.typ); }
        catch (e) { wyjatki.push(a.typ + ': ' + e.message); }
      }
      try { if (N.zyje && M.naTurze(stan) === n) M.akcja(stan, n, { typ: 'koniecTury' }); n = M.dalej(stan); }
      catch (e) { wyjatki.push('tura komputera: ' + e.message); break; }
      u = u.concat(usterki(stan));
    }
  }
  ok(`${akcji} losowych ruchów (${udanych} udanych, reszta poprawnie odrzucona) – żadnego błędu programu` + (wyjatki.length ? ' – ' + wyjatki[0] : ''), wyjatki.length === 0);
  ok('stan gry spójny po każdej turze' + (u.length ? ' – ' + u[0] + ` (i ${u.length - 1} innych)` : ''), u.length === 0);
}

console.log('\n' + (zle ? `✘ ${zle} sprawdzeń NIE przeszło, ${dobre} przeszło.` : `✔ Wszystkie ${dobre} sprawdzeń przeszło.`));
process.exit(zle ? 1 : 0);
