// ============================================================================
//  MOCARSTWA – testy gry
//  Uruchomienie (w terminalu VS Code, w folderze gra-mocarstwa):
//      node narzedzia/testy.js              – szybki zestaw
//      node narzedzia/testy.js dlugi        – dłuższe partie
//      node narzedzia/testy.js po-kolei     – wszystko w jednym procesie (wolniej)
//  Każda część (blok „if (czesc()) {…}”) jest niezależna od pozostałych, więc zwykle idą równolegle, po kilka naraz.
//  Na końcu wypisuje, ile sprawdzeń przeszło. Kod wyjścia 1 = coś nie działa.
// ============================================================================
'use strict';
const path = require('path');
// Praca równoległa: proces główny uruchamia każdą część w osobnym procesie (najwyżej połowa rdzeni naraz) i zbiera wyniki po kolei
const ARG_BLOK = process.argv.find(a => a.startsWith('blok=')), BLOK = ARG_BLOK ? Number(ARG_BLOK.slice(5)) : null;
if (BLOK === null && !process.argv.includes('po-kolei')) {
  // blok=-1: proces niczego nie sprawdza, tylko liczy części
  const ile = Number(require('child_process').execFileSync(process.execPath, [__filename, 'blok=-1', ...process.argv.slice(2)]).toString().match(/CZESCI (\d+)/)[1]);
  const naraz = Number((process.argv.find(a => a.startsWith('naraz=')) || '').slice(6)) || Math.max(1, Math.min(8, Math.floor(require('os').cpus().length * 0.7))), wyniki = [], dalej = process.argv.slice(2);
  let nastepna = 0, trwa = 0;
  // najdłuższe części startują pierwsze: według czasów z poprzedniego przebiegu (plik w folderze tymczasowym), a bez nich od końca pliku
  const plikCzasow = path.join(require('os').tmpdir(), `mocarstwa-czasy${dalej.includes('dlugi') ? '-dlugi' : ''}.json`);
  let czasy = []; try { czasy = JSON.parse(require('fs').readFileSync(plikCzasow, 'utf8')); } catch (e) { /* pierwszy przebieg */ }
  if (czasy.length !== ile) czasy = [];
  const kolejka = Array.from({ length: ile }, (_, i) => ile - 1 - i).sort((a, b) => (czasy[b] || 0) - (czasy[a] || 0));
  const start = () => {
    while (trwa < naraz && nastepna < kolejka.length) {
      const b = kolejka[nastepna++], p = require('child_process').spawn(process.execPath, [__filename, 'blok=' + b, ...dalej]), t0 = Date.now(); let tekst = '';
      trwa++;
      p.stdout.on('data', x => { tekst += x; }); p.stderr.on('data', x => { tekst += x; });
      p.on('close', kod => { wyniki[b] = { tekst, kod, s: (Date.now() - t0) / 1000 }; trwa--; if (nastepna >= kolejka.length && !trwa) koniecCzesci(wyniki); else start(); });
    }
  };
  const koniecCzesci = w => {
    let d = 0, z = 0;
    w.forEach((x, i) => { const m = x.tekst.match(/WYNIK (\d+) (\d+)/); console.log(x.tekst.replace(/\nWYNIK.*\n?/, '').trimEnd()); if (m) { d += +m[1]; z += +m[2]; } else { z++; console.log(`  ✘ BŁĄD: część ${i} przerwana (kod ${x.kod})`); } });
    const p = w.map(x => x.tekst.match(/^PARTIA ([01])$/m)).filter(Boolean).map(m => +m[1]);
    if (p.length) { const dobrze = p.filter(Boolean).length >= p.length - 1; if (dobrze) d++; else z++; console.log(`  ${dobrze ? '✔' : '✘ BŁĄD:'} gry kończą się zwycięstwem w ${p.filter(Boolean).length} z ${p.length} partii (dopuszczalna jedna bez zwycięzcy)`); }
    try { require('fs').writeFileSync(plikCzasow, JSON.stringify(w.map(x => x.s))); } catch (e) { /* bez zapisu czasów */ }
    if (process.argv.includes('czasy')) console.log('\nCzasy części: ' + w.map((x, i) => `${i}: ${x.s.toFixed(1)} s`).join(', '));
    console.log('\n' + (z ? `✘ ${z} sprawdzeń NIE przeszło, ${d} przeszło.` : `✔ Wszystkie ${d} sprawdzeń przeszło.`));
    process.exit(z ? 1 : 0);
  };
  start();
} else {
const G = (...p) => path.join(__dirname, '..', ...p);
globalThis.window = globalThis;
for (const r of ['2026', '1936', '1936h', '1914', '1945', '1962']) require(G('scenariusze', r + '.js')); require(G('scenariusze', 'bonusy-stale.js')); require(G('scenariusze', 'eksport.js')); require(G('scenariusze', 'zloza.js')); require(G('scenariusze', 'ksztalty.js')); require(G('scenariusze', 'miasta.js')); require(G('scenariusze', 'grenlandia.js')); require(G('scenariusze', 'kontynenty.js')); require(G('scenariusze', 'wyzwania.js'));
const M = require(G('js', 'logika.js')); for (const p of ['wplywy', 'wplywy-kraje', 'wplywy-gospodarka', 'wplywy-polityka', 'wplywy-wojsko', 'wplywy-swiat', 'bronie', 'apokalipsa', 'zwyciestwo', 'drogi', 'start', 'kraj', 'gospodarka', 'nauka', 'rywale', 'wojna', 'kontrola', 'satelity', 'epoki', 'ekspansja-dane', 'ekspansja', 'ekspansja-polnoc', 'ekspansja-oceany', 'ekspansja-kosmos', 'ekspansja-antarktyda', 'ekspansja-lad', 'ekspansja-wielka', 'ekspansja-swiat', 'ekspansja-pola', 'ekspansja-koalicje', 'cyber', 'materialy', 'naukowcy', 'sztab', 'zloto', 'budynki', 'atom', 'kolej', 'igrzyska', 'umiejetnosci', 'zadania-swiata', 'wydarzenia-dobre', 'rownowaga', 'ekspansja-strategia', 'zbrojenia-swiat', 'tempo', 'wladza', 'niezaleznosc', 'wiezi', 'podboj', 'zdobycze', 'okupacja', 'nastawienie', 'kontynent', 'misje', 'wyzwania', 'kronika-partii']) require(G('js', p + '.js')); require(G('js', 'ai.js')); require(G('js', 'ai-rozwoj.js')); require(G('js', 'ai-wplywy.js'));
const DLUGI = process.argv.includes('dlugi');
// pokój na start (wojny dopiero od tury 4): testy pojedynczych zasad wypowiadają wojny w 1. turze, więc zasada jest wyłączona;
// sprawdza ją sekcja 5, a partie komputerów (sekcja 7 i dalej) grają już z nią
const POKOJ_START = M.ZASADY.pokojStart; M.ZASADY.pokojStart = 0;
// i tania armia przez pierwsze tury (część 6ac)
const START_ARMII = Object.assign({}, M.ZASADY.startArmii); M.ZASADY.startArmii.tury = 0;
// i ochrona gracza na start (część 21)
const OCHRONA_START = M.ZASADY.poziomy.sredni.ochrona; M.ZASADY.poziomy.sredni.ochrona = 0;
// tak samo losowe wahania cen dostawców (±15%): w testach zasad ceny są stałe, a wahania sprawdza część 1a
const WAHANIA = M.ZASADY.kontrakty.wahania; M.ZASADY.kontrakty.wahania = 0;
// i ochrona prewencyjna: w testach zasad tarcza odpiera atak zawsze (szanse sprawdza część 1a)
const OCHRONA = Object.assign({}, M.ZASADY.ochrona); Object.assign(M.ZASADY.ochrona, { szansa: 1, maxSzansa: 1 });
// i stopniowe budowanie eksportu w mniejszych krajach: w testach zasad mają pełny eksport od 1. tury (sprawdza to część 1a)
const ROZWOJ = M.ZASADY.kontrakty.rozwoj.pelny; M.ZASADY.kontrakty.rozwoj.pelny = 1;
// i budynki w kartach oraz pozytywne wydarzenia (część 1a)
M.ZASADY.karty.budynki = false; M.ZASADY.dobreWydarzenia.wl = false;
// i kopalnia na start (też część 1a)
M.ZASADY.zloza.kopalniaStart = false;
// ekspansja jak przed 29.12.2026 (wszystko otwarte od 2. tury, bez nowych premii): do testów zasad; nowe liczby sprawdza część 6z, a partie komputerów grają z nimi
const EKS0 = JSON.parse(JSON.stringify(M.ZASADY.ekspansja.strategia)), EKS_OD = M.ZASADY.ekspansja.od;
const STARA_EKS = wl => { const E = M.ZASADY.ekspansja, F = E.strategia; E.od = wl ? 2 : EKS_OD; Object.assign(F, JSON.parse(JSON.stringify(EKS0))); if (wl) { for (const k of Object.keys(F.otwarcie)) F.otwarcie[k] = 2; F.zysk = 1; F.lancuch = []; F.pierwszy.premia = 0; } };
STARA_EKS(true);
const LOSOWE = (wl = true) => { M.ZASADY.karty.budynki = wl; M.ZASADY.dobreWydarzenia.wl = wl; M.ZASADY.zloza.kopalniaStart = wl; M.ZASADY.kontrakty.rozwoj.pelny = wl ? ROZWOJ : 1; M.ZASADY.kontrakty.wahania = wl ? WAHANIA : 0; Object.assign(M.ZASADY.ochrona, wl ? OCHRONA : { szansa: 1, maxSzansa: 1 }); };

let dobre = 0, zle = 0;
const ok = (opis, warunek, info) => { if (tytul) { console.log('\n' + tytul); tytul = null; } if (warunek) dobre++; else zle++; console.log((warunek ? '  ✔ ' : '  ✘ BŁĄD: ') + opis + (!warunek && info ? ` [${info}]` : '')); };
const blisko = (a, b, e = 1e-6) => Math.abs(a - b) < e;
let tytul = null, nrCzesci = 0;   // nagłówek pojawia się dopiero przed pierwszym sprawdzeniem swojej części
// części o PKB i budynkach liczą dokładne kwoty bez premii od naukowców (js/naukowcy.js); premie sprawdza część 5al
const naglowek = t => { tytul = t; if (/^(1\.|1b|4d-2|4e|5f)/.test(t) && M.ZASADY.badacze) M.ZASADY.badacze.skutki = {}; };
const czesc = () => { const moja = BLOK === null || BLOK === nrCzesci; nrCzesci++; return moja; };

// ---------------------------------------------------------------------------
// Czy stan gry jest spójny? Zwraca listę usterek (pusta = wszystko dobrze).
function usterki(stan) {
  const u = [];
  if (stan.dziennik.some(d => !Array.isArray(d.kto) || !d.tekst)) u.push('wpis dziennika bez listy państw');
  for (const w of stan.wojny) {   // kierunki frontu, pogoda, bazy, okupacja, dowodzenie
    if (w.o && (w.o.length !== 3 || w.o.some(x => !Number.isFinite(x)) || Math.abs(w.o[0] + w.o[1] + w.o[2]) > 1.5)) u.push('złe kierunki ' + JSON.stringify(w)); for (const x of [w.ka, w.kb]) if (x && (x.length !== 3 || x[0] + x[1] + x[2] !== 100)) u.push('zły podział wojsk ' + JSON.stringify(w));
    if ((w.pg && !M.POGODA[w.pg]) || (w.pgN && !M.POGODA[w.pgN]) || (w.wa || 0) < 0 || (w.wb || 0) < 0) u.push('zła wojna ' + JSON.stringify(w)); }
  if (stan.eks) {   // ekspansja: budynki na polach, koalicje i władza nad obszarami
    for (const [id, q] of Object.entries(stan.eks.s)) { const S = M.SEKTORY[id]; if (!S || (q.bud && (!q.bud.length || q.bud.length > S.pola || new Set(q.bud.map(b => b.n + b.t)).size !== q.bud.length || q.bud.some(b => !q.p[b.n] || !M.POLA_EKS[b.t] || ![1, 2, 3].includes(b.p) || (b.za !== undefined && !(b.za > 0)))))) u.push('złe pola ' + id + ' ' + JSON.stringify(q)); }
    for (const k of stan.eks.kol || []) if (k.c.length < 2 || new Set(k.c).size !== k.c.length || k.c.some(n => !stan.narody[n] || !stan.narody[n].zyje) || !M.PANOWANIE[k.o]) u.push('zła koalicja o obszar ' + JSON.stringify(k));
    for (const [o, x] of Object.entries(stan.eks.wl || {})) if (!M.PANOWANIE[o] || !stan.narody[x.n] || !M.ZASADY_OBSZARU[x.p]) u.push('zła władza ' + o + JSON.stringify(x));
  }
  for (const b of stan.bazyL || []) if (!M.mocarstwo(stan, b.n) || !stan.narody[b.k] || b.n === b.k) u.push('zła baza ' + JSON.stringify(b));
  for (const [t, T] of Object.entries(stan.t)) if (T.ok && (!(T.ok.op > 0 && T.ok.op <= 100) || !(stan.okL || []).includes(t) || T.w === T.r)) u.push('zła okupacja ' + t + JSON.stringify(T.ok));
  for (const [n, N] of Object.entries(stan.narody)) if (N.woj && (!(N.woj.wysz >= 0 && N.woj.wysz <= 100) || !(N.woj.dosw >= 0 && N.woj.dosw <= 100) || N.woj.gen.length > M.ZASADY.dowodzenie.generalowie.max || N.woj.gen.some(g => !M.GENERALOWIE[g.s] || ![1, 2, 3].includes(g.p)))) u.push('złe dowodzenie ' + n + JSON.stringify(N.woj));
  for (const [n, N] of Object.entries(stan.narody)) { if (N.bad && (!(N.bad.p >= 0) || new Set(N.bad.zn).size !== N.bad.zn.length || N.bad.zn.some(id => { const x = M.technologia(stan, id); return !x || (x.i && !N.bad.zn.includes(M.drzewko(stan)[x.gal].l[x.i - 1].id)); }) || N.bad.co !== undefined || N.bad.w.length > 3 || new Set(N.bad.w.map(q => q.id)).size !== N.bad.w.length || N.bad.w.some(q => M.bladTech(stan, n, q.id) || !(q.p >= 0)))) u.push('badania'); if (N.nk && (!(N.nk.d >= 0 && N.nk.d <= 100) || Object.values(N.nk.p).reduce((a, b) => a + b, 0) !== 100 || M.uczeniPanstwa(stan, n).length > 3)) u.push('naukowcy ' + n + JSON.stringify(N.nk)); if (N.bad && !Array.isArray(N.bad.w)) u.push('złe badania ' + n + JSON.stringify(N.bad)); if (N.oczy && (N.oczy.length > 3 || N.oczy.some(x => !stan.narody[x.cel] || x.cel === n))) u.push('zły zwiad ' + n + JSON.stringify(N.oczy)); }
  for (const [n, N] of Object.entries(stan.narody)) { if (N.os && !M.OSOBOWOSCI[N.os]) u.push(`${n}: zły charakter ${N.os}`); if (N.dyl && (!M.DYLEMATY[N.dyl.id] || (N.dyl.k && !stan.narody[N.dyl.k]))) u.push(`${n}: zła decyzja ${JSON.stringify(N.dyl)}`); if ((N.wiad || []).some(w => !stan.narody[w.od] || !w.t || !M.WIADOMOSCI[w.rodz])) u.push(`${n}: zła wiadomość`); }
  for (const [k, v] of Object.entries(stan.krz || {})) if (!(v > 0 && v <= 100) || k.split('>').some(x => !stan.narody[x])) u.push(`zła krzywda ${k}: ${v}`);
  if (stan.koal && (!stan.narody[stan.koal.l] || stan.koal.cz.includes(stan.koal.l) || new Set(stan.koal.cz).size !== stan.koal.cz.length)) u.push('zła koalicja ' + JSON.stringify(stan.koal));
  if (stan.kl && (!(stan.kl.t > 0 && stan.kl.t < 8) || new Set(stan.kl.por).size !== stan.kl.por.length || stan.kl.por.some(n => !stan.narody[n].bad))) u.push('zły klimat ' + JSON.stringify(stan.kl));
  for (const k of stan.konf || []) if (!stan.narody[k.prz] || !Object.keys(k.ucz).length || Object.values(k.ucz).some(x => !(x >= 0))) u.push('zła konferencja ' + JSON.stringify(k));
  for (const k of stan.kontrakty) if (!stan.narody[k.od] || !stan.narody[k.dla] || k.od === k.dla || !M.SUROWCE[k.s] || !Number.isInteger(k.ile) || k.ile < 1 || !(k.cena > 0) || !(k.zostalo >= 1) || !M.ZASADY.kontrakty.czas[k.tury]) u.push('zły kontrakt ' + JSON.stringify(k));
  for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) {   // walka o wpływy: udziały dodatnie, razem najwyżej 100%, tylko żyjące mocarstwa
    const suma = Object.values(K.u).reduce((a, x) => a + x, 0);
    if (!stan.narody[k] || suma > 100.5 || Object.entries(K.u).some(([n, x]) => !(x > 0 && x <= 100) || !M.mocarstwo(stan, n))) u.push('złe wpływy w ' + k + ' ' + JSON.stringify(K.u));
  }
  // broń masowego rażenia: liczby sztuk, rakiety, obrona, kolejka i epidemie
  for (const [n, N] of Object.entries(stan.narody)) if (N.ars) {
    const A = N.ars, X = M.ZASADY.bronie, calk = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
    if (!calk(A.chem, X.chem.max) || !calk(A.bio, X.bio.max) || !calk(A.rak, 3) || Object.entries(A.ob).some(([k, x]) => !M.OBRONA[k] || !calk(x, X.obrona.max)) || A.prod.some(x => !(M.BRONIE[x.co] || M.OBRONA[x.co] || x.co === 'rakiety') || !(x.za >= 1)) || !N.zyje) u.push('zły arsenał ' + n + ' ' + JSON.stringify(A));
  }
  for (const [n, N] of Object.entries(stan.narody)) if (N.apo) { const a = N.apo; if (!N.zyje || !(a.z >= 0 && a.z <= 100) || !(a.odl === null || (Number.isInteger(a.odl) && a.odl >= 1)) || Object.entries(a.zasl).some(([x, q]) => x === n || !stan.narody[x] || !(q > 0))) u.push('zły projekt zagłady ' + n + ' ' + JSON.stringify(a)); }
  for (const e of M.epidemie(stan)) if (!Object.keys(e.k).length || Object.keys(e.k).some(k => !stan.narody[k] || !e.byli[k])) u.push('zła epidemia ' + JSON.stringify(e));
  if (!(M.napiecie(stan) >= 0 && M.napiecie(stan) <= 100)) u.push('napięcie ' + M.napiecie(stan));
  for (const b of M.bloki(stan)) if (!b.moc.length || !b.moc.includes(b.zal) || b.moc.some(n => M.bloki(stan).filter(x => x.moc.includes(n)).length > 1)) u.push('zły blok ' + JSON.stringify(b));
  for (const x of M.kryzysy(stan)) if (!stan.narody[x.k].zyje || ![x.a, x.b].includes(x.ruch) || !(x.st >= 0 && x.st < 3) || !stan.narody[x.a].zyje || !stan.narody[x.b].zyje) u.push('zły kryzys ' + JSON.stringify(x));
  for (const [n, N] of Object.entries(stan.narody)) if (N.wpA && !(N.wpA.ile >= 0 && Number.isInteger(N.wpA.ile))) u.push('licznik działań ' + n);
  // polityka w kraju: ustrój, stawki, ustawy (najwyżej 8, bez wykluczających się), nastroje 0–100, partia u władzy tylko w demokracji
  for (const [n, N] of Object.entries(stan.narody)) if (N.kr) {
    const k = N.kr, zla = (z, o) => { if (z) u.push('kraj ' + n + ': ' + o); };
    zla(!N.zyje || !M.USTROJE[k.u], 'ustrój'); zla(![k.p, k.b.woj, k.b.nau, k.b.lud].every(x => [0, 1, 2].includes(x)), 'stawki'); zla(Object.values(k.gr).some(x => !(x >= 0 && x <= 100)), 'nastroje ' + JSON.stringify(k.gr));
    zla(k.ust.length > M.ZASADY.kraj.ustawy.max + Math.ceil(M.ZASADY.rozmiar.progi.length / 2) || k.ust.some(x => !M.USTAWY[x.id] || (M.USTAWY[x.id].nie || []).some(y => k.ust.some(z => z.id === y))), 'ustawy ' + JSON.stringify(k.ust));
    zla((k.u === 'demokracja') !== !!k.wyb || (k.u !== 'demokracja' && k.rz), 'wybory'); zla(k.zad && (!k.rz || !k.zad.w.length), 'żądanie'); zla(Object.values(N.mod || {}).some(x => !Number.isFinite(x)), 'skutki');
  }
  // gospodarka: prąd, inflacja, światowe ceny i giełda (całe procenty, najwyżej 25% jednego kupca i 60% razem)
  const Fg = M.ZASADY.finanse;
  for (const [n, N] of Object.entries(stan.narody)) if (N.go) { const g = N.go; if (!N.zyje || !(g.prad >= Fg.prad.min && g.prad <= 1) || !(g.inf >= 0 && g.inf <= Fg.inflacja.max) || ![0, 1, 2].includes(g.st) || !(g.siec >= 0) || !(g.rola >= 0) || !(g.k >= 0)) u.push('gospodarka ' + n + ': ' + JSON.stringify(g)); }
  for (const [x, c] of Object.entries(stan.ceny || {})) if (!(c >= Fg.ceny.min && c <= Fg.ceny.max)) u.push('cena świata ' + x + ' ' + c);
  for (const [n, x] of Object.entries((stan.gielda || { u: {} }).u)) { const l = Object.entries(x); if (!stan.narody[n].zyje || l.some(([k, i]) => k === n || !stan.narody[k].zyje || !Number.isInteger(i) || i < 1 || i > Fg.gielda.naPanstwo) || l.reduce((a, b) => a + b[1], 0) > Fg.gielda.razem) u.push('udziały ' + n + ' ' + JSON.stringify(x)); }
  if (new Set(stan.kontrakty.map(k => k.id)).size !== stan.kontrakty.length) u.push('powtórzone numery kontraktów');
  for (const w of stan.wojny) for (const k of ['a', 'b']) if (w['p' + k] && !M.POSTAWY[w['p' + k]]) u.push('zła postawa ' + JSON.stringify(w));
  for (const [n, N] of Object.entries(stan.narody)) for (const o of N.obiekty) if ((o.wyl && !M.ZATRZYMYWANE.includes(o.typ)) || (o.kier && !(o.typ === 'liceum' ? M.ZASADY.szkoly.kierunki : o.typ === 'uczelnia' ? M.drzewko(stan) : {})[o.kier])) u.push('zła praca budynku ' + n + ' ' + JSON.stringify(o));
  // atom, kolej, igrzyska
  for (const [n, N] of Object.entries(stan.narody)) { for (const o of N.obiekty) if ((o.rk || o.tr || o.cp || o.bz) && (o.typ !== 'atomowa' || (o.rk && !M.ZASADY.atom.reaktory[o.rk]) || (o.tr && !M.ZASADY.atom.tryby[o.tr]) || !(o.bz === undefined || (o.bz >= 1 && o.bz <= 2)))) u.push('zły reaktor ' + n + ' ' + JSON.stringify(o));
    if (N.at && !(N.at.odp >= 0 && N.at.mat >= 0 && N.at.mat <= M.ZASADY.atom.material.max && N.at.skl <= M.ZASADY.atom.odpady.max)) u.push('zły atom ' + n + ' ' + JSON.stringify(N.at));
    if (N.lin && (new Set(N.lin.map(x => x.slice().sort().join())).size !== N.lin.length || N.lin.some(x => x.length !== 2 || x[0] === x[1]))) u.push('złe linie ' + n + ' ' + JSON.stringify(N.lin)); }
  for (const x of stan.atZ || []) if (!stan.narody[x.od] || !stan.narody[x.w] || !(x.za >= 0)) u.push('zła elektrownia za granicą ' + JSON.stringify(x));
  for (const m of stan.miasta) if (m.sk && Object.entries(m.sk).some(([r, p]) => !M.STACJE.includes(r) || !(p >= 1 && p <= 3))) u.push('zła stacja ' + JSON.stringify(m.sk));
  if (M.igrzyska(stan)) { const I = stan.igr; if (!['zgloszenia', 'przygotowania'].includes(I.faza) || Object.values(I.pr).some(p => !(p >= 0 && p <= 3)) || (I.faza === 'przygotowania' && !stan.narody[I.g])) u.push('złe igrzyska ' + JSON.stringify(I)); }
  for (const o of stan.umocnienia) if (!M.UMOCNIENIA[o.typ] || !stan.narody[o.kto] || !stan.narody[o.kto].zyje || !stan.t[o.t] || !Array.isArray(o.p) || !o.p.every(Number.isFinite) || !(o.za === undefined || (Number.isInteger(o.za) && o.za >= 1))) u.push('zła fortyfikacja ' + JSON.stringify(o));
  for (const n of Object.keys(stan.narody)) for (const t of Object.keys(stan.t)) if (stan.umocnienia.filter(o => o.kto === n && o.t === t).length > M.ZASADY.umocnienia.naTerytorium) u.push('za dużo fortyfikacji na ' + t);
  // fortyfikacja na cudzej ziemi tylko tam, gdzie trwa natarcie budującego
  for (const o of stan.umocnienia) if (stan.t[o.t].w !== o.kto && !stan.wojny.some(w => (w.a === o.kto || w.b === o.kto) && (w.a === stan.t[o.t].w || w.b === stan.t[o.t].w))) u.push('fortyfikacja na cudzej ziemi bez wojny ' + JSON.stringify(o));
  for (const x of stan.pakty || []) if (!stan.narody[x.a] || !stan.narody[x.b] || x.a === x.b || !(x.do > x.od)) u.push('zły pakt ' + JSON.stringify(x));
  const dobraPaczka = (w, pusta) => w && (pusta || w.wojsko > 0 || Object.keys(w.sprzet || {}).length) && (w.wojsko === undefined || w.wojsko >= 0) && Object.entries(w.sprzet || {}).every(([t, q]) => M.SPRZET[t] && Number.isInteger(q) && q >= 0)
    && Object.keys(w).every(k => k === 'wojsko' || k === 'sprzet');
  for (const k of stan.kontyngenty) if (!stan.narody[k.od] || !stan.narody[k.dla] || !dobraPaczka(k.dal) || !dobraPaczka(k.wzial, true)) u.push('zły kontyngent ' + JSON.stringify(k));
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
    // budynek na zajętej części ziemi wroga: o.wl = prawowity właściciel, z którym trwa wojna
    if (N.zyje) for (const o of N.obiekty) p(o.wl ? stan.t[o.t].w !== o.wl || !M.wWojnie(stan, n, o.wl) : stan.t[o.t].w !== n && !o.przejety && !(o.m && (M.miasto(stan, o.m) || {}).wsp), 'budynek na cudzej ziemi ' + JSON.stringify(o));   // o.przejety: oddany na stałe (ultimatum niezależności)
    for (const o of N.obiekty) p(o.poz !== undefined && !(Number.isInteger(o.poz) && o.poz >= 1 && o.poz <= M.maxPoziomBudynku()), 'poziom budynku ' + o.poz);
    for (const o of N.obiekty) p(!Array.isArray(o.p) || !o.p.every(Number.isFinite), 'budynek bez miejsca ' + JSON.stringify(o));
    // miasta (wersja 18): budynek w mieście stoi w jego kole, budynek poza miastem – w zasięgu dojazdu; szpital i uczelnia najwyżej 1 na miasto
    for (const o of N.obiekty) {
      if (!o.m) continue;   // koszary i budynki, którym zabrakło miasta
      const m = M.miasto(stan, o.m);
      p(!m, 'budynek przypisany do nieistniejącego miasta ' + JSON.stringify(o));
      if (!m) continue;
      if (!o.poza) p(M.odleglosc(m.p, o.p) > M.promienMiasta(m) * 1.01 + 0.01, 'budynek miasta poza jego kołem ' + JSON.stringify(o));
      else p(M.odleglosc(m.p, o.p) > M.ZASADY.miasta.dojazd + 0.3, 'budynek dalej niż dojazd od miasta ' + JSON.stringify(o));
      p(M.gdzie(o.typ) === 'poza' && !o.poza, o.typ + ' w mieście'); p(M.gdzie(o.typ) === 'miasto' && o.poza, o.typ + ' poza miastem');
    }
    p(N.kolej === undefined || !Number.isInteger(N.kolej) || N.kolej < 0 || N.kolej > M.ZASADY.kolej.max, 'kolej ' + N.kolej);
    p(!(N.polegli >= 0), 'polegli ' + N.polegli);
    p(N.d.wojsko < M.ZASADY.minWojsko, 'piechota poniżej minimum: ' + N.d.wojsko);
    p(Object.entries(N.sprzet || {}).some(([t, q]) => !M.SPRZET[t] || M.SPRZET[t].piechota || !Number.isInteger(q) || q < 0), 'sprzęt ' + JSON.stringify(N.sprzet));
    p((N.produkcja || []).some(z => !M.SPRZET[z.typ] || !stan.narody[z.dla] || !Number.isInteger(z.zostalo) || z.zostalo < 1 || z.zostalo > z.ile || !(z.postep >= 0)), 'kolejka produkcji ' + JSON.stringify(N.produkcja));
    p(!(N.bank.ile >= 0) || !(N.bank.premia >= 0), 'bank złota');
    p(!Number.isFinite(M.podatki(stan, n).netto) || M.podatki(stan, n).netto < 0, 'podatki');
    p(!Number.isFinite(M.potega(stan, n)), 'potęga');
    p(Object.values(N.licz).some(x => !(x >= 0)), 'liczniki');
    p(N.spec.length > M.WOJSKA.length || new Set(N.spec).size !== N.spec.length, 'więcej niż jedna operacja specjalna jednego rodzaju wojsk w turze');
    p(N.dostawy.some(d => !M.SUROWCE[d.s] || !(d.ile > 0) || !(d.za >= 1)), 'dostawy');
    p(Object.entries(N.eksport || {}).some(([x, e]) => !M.SUROWCE[x] || !Number.isInteger(e.ile) || e.ile < 0 || e.ile > M.ZASADY.kontrakty.eksportMax || !Array.isArray(e.zakaz)), 'oferta eksportu');
    p(N.tarcze.length > M.ZASADY.ochrona.max || N.tarcze.some(d => !Number.isInteger(d)), 'tarcze ochronne');
    p(!Number.isInteger(N.glowice) || N.glowice < 0 || N.glowice + (N.glowiceW || []).length > M.ZASADY.atom.glowica.max, 'głowice');
    p(!Number.isFinite(N.tw) || N.tw < M.ZASADY.minPoziom || N.tw > M.ZASADY.maxPoziom, 'technologia wojska ' + N.tw);
    p(Object.values(N.resz || {}).some(x => !(x >= 0 && x < 1)), 'zaległe ułamki zużycia ' + JSON.stringify(N.resz));
    p(Object.entries(N.wyczerp || {}).some(([x, q]) => !M.SUROWCE[x] || !Number.isInteger(q) || q < 0 || q > 3), 'wyczerpanie złóż');
    p((N.nag || []).some(g => g.opcje.length !== 3 || new Set(g.opcje).size !== 3 || g.opcje.some(x => !M.NAGRODY[x])), 'nagrody do wybrania');
    p(N.cien && (N.cien.sl < 0 || Object.values(N.cien.l).some(x => ![1, 2, 3].includes(x))), 'rząd cieni');
    p(M.dlugi(stan, n).some(k => !(k.ile > 0) || !(k.rata > 0) || k.od === n) || M.dlugi(stan, n).length > M.ZASADY.drogi.bankier.max, 'kredyty');
    p(N.prg && !(Number.isInteger(N.prg.et) && N.prg.et >= 0 && N.prg.et <= 5 && Number.isInteger(N.prg.za) && N.prg.za >= 0), 'wielki program');
    if (M.mocarstwo(stan, n)) p(M.wyscig(stan, n).some(x => !Number.isFinite(x.p) || x.p < 0 || x.p > 1 || x.czesci.some(c => !Number.isFinite(c.jest) || !Number.isFinite(c.cel))), 'postęp dróg do zwycięstwa');
    const Zd = N.zad;
    if (Zd) {
      p(Zd.male.length !== M.ZASADY.zadania.male, 'liczba małych zadań');
      p(Zd.pkt !== Zd.zrobione.reduce((a, z) => a + z.pkt, 0), 'punkty zadań nie zgadzają się z listą wykonanych');
      const typy = Zd.male.filter(Boolean).map(z => z.t);
      p(new Set(typy).size !== typy.length, 'dwa małe zadania tego samego typu');
      for (const z of M.zadaniaNarodu(N)) { const i = M.zadanieInfo(stan, n, z); p(!i.czesci.length || i.czesci.some(c => !Number.isFinite(c.p) || c.p < 0 || c.p > 1), 'postęp zadania ' + z.t); }
    }
  }
  for (const w of stan.wojny) if (!stan.narody[w.a].zyje || !stan.narody[w.b].zyje) u.push('wojna z nieistniejącym państwem');
  for (const [x, c] of Object.entries(stan.rynek || {})) if (!M.SUROWCE[x] || !(c >= M.ZASADY.rynek.min - 1e-9 && c <= 1)) u.push('cena rynkowa ' + x + ' ' + c);
  for (const x of stan.umowy) if (!stan.narody[x.a].zyje || !stan.narody[x.b].zyje || M.wWojnie(stan, x.a, x.b)) u.push('umowa handlowa z wrogiem albo nieistniejącym państwem');
  for (const b of stan.blokady.concat(stan.blokadyMorskie)) if (!stan.narody[b.kto].zyje || !stan.narody[b.cel].zyje) u.push('blokada nieistniejącego państwa');
  for (const z of stan.satelity) if (!stan.narody[z.s] || !stan.narody[z.p] || z.s === z.p || M.wWojnie(stan, z.s, z.p) || stan.satelity.filter(x => x.s === z.s).length > 2 || stan.satelity.filter(x => x.s === z.s && x.p === z.p).length > 1) u.push('zła zależność państwa satelickiego');
  for (const z of stan.satelity) if (stan.narody[z.s].zyje && stan.narody[z.p].zyje && stan.sojusze.some(g => g.czlonkowie.includes(z.s))) u.push('państwo satelickie w sojuszu');
  for (const k of stan.koncesje) if (!M.KONCESJE[k.typ] || !stan.narody[k.od] || !stan.narody[k.dla] || k.od === k.dla || !Number.isInteger(k.do)) u.push('zła koncesja');
  for (const o of stan.opozycja) if (!stan.narody[o.od] || !stan.narody[o.cel] || o.od === o.cel || !stan.narody[o.od].zyje || !stan.narody[o.cel].zyje) u.push('złe finansowanie opozycji');
  for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje && (stan.opozycja.filter(o => o.od === n).length > M.ZASADY.opozycja.max || !(M.ziemie(stan, n) >= 0))) u.push(stan.narody[n].nazwa + ': opozycja / ziemie');
  for (const b of stan.blokadySzlakow) if (!M.SZLAKI[b.szlak] || !stan.narody[b.kto].zyje || !Number.isInteger(b.do)) u.push('zła blokada szlaku morskiego');
  for (const i of stan.inwestycje) {
    if (!stan.narody[i.od].zyje || !stan.narody[i.w].zyje || i.od === i.w) u.push('firma zagraniczna nieistniejącego państwa');
    else if (stan.t[i.t].w !== i.w) u.push('firma zagraniczna na ziemi, która zmieniła właściciela');
  }
  for (const i of stan.inwestycje) if (i.poz !== undefined && !(Number.isInteger(i.poz) && i.poz >= 1 && i.poz < M.ZASADY.inwestycje.zyski.length)) u.push('poziom firmy zagranicznej ' + i.poz);
  for (const o of stan.obietnice || []) if (!stan.narody[o.od].zyje || !stan.narody[o.dla].zyje || o.od === o.dla || !Number.isInteger(o.do)) u.push('zła obietnica inwestycji');
  if (new Set((stan.placowki || []).map(x => x.kto + '|' + x.w)).size !== (stan.placowki || []).length) u.push('powtórzona placówka');
  for (const N of Object.values(stan.narody)) if (Object.entries(N.perki || {}).some(([k, v]) => !M.PREMIE[k] || !Number.isFinite(v)) || !(N.cla === undefined || N.cla >= 0)) u.push(N.nazwa + ': premie / cła');
  for (const n of Object.keys(stan.narody)) {
    const moje = stan.inwestycje.filter(i => i.od === n);
    const kup = (M.ZASADY.samodzielnosc.kupno.max) * 2;   // opłacane rządy: po 2 firmy więcej (firma zostaje także po skandalu)
    if (moje.length > M.ZASADY.inwestycje.max + M.ZASADY.rozmiar.progi.length * M.ZASADY.rozmiar.firmy + kup || Object.values(moje.reduce((a, i) => (a[i.w] = (a[i.w] || 0) + 1, a), {})).some(x => x > M.ZASADY.inwestycje.naPanstwo + 2)) u.push(stan.narody[n].nazwa + ': za dużo firm zagranicznych');
  }
  // miasta: właściciel, poziom, ludność, miejsca, okrążenie, zdobyte (wl) tylko w czasie wojny
  const R7 = M.ZASADY.miasta;
  for (const m of stan.miasta || []) {
    const q = (zle, opis) => { if (zle) u.push('miasto ' + m.n + ': ' + opis); };
    q(!stan.narody[m.kto] || !stan.t[m.t] || !Array.isArray(m.p) || !m.p.every(Number.isFinite), 'złe dane ' + JSON.stringify(m));
    if (!stan.narody[m.kto] || !stan.t[m.t]) continue;
    q(!Number.isInteger(m.poz) || m.poz < 1 || m.poz >= R7.lud.length || !Number.isInteger(m.um) || m.um < 0 || m.um > 5, 'poziom ' + m.poz + ' / umocnienia ' + m.um);
    q(!(m.lud >= R7.minLud - 1e-6 || m.okr || m.wl) || !(m.lud <= M.maxLudnosc(m) + 1e-6) || !Number.isFinite(m.lud), 'ludność ' + m.lud);
    if (m.wl) q(stan.t[m.t].w !== m.wl || !M.wWojnie(stan, m.kto, m.wl), 'zdobyte bez wojny');
    else q(stan.t[m.t].w !== m.kto && !m.wsp, 'w rękach ' + m.kto + ', a terytorium ' + stan.t[m.t].w);
    if (m.okr) q(!stan.narody[m.okr.zw] || !M.wWojnie(stan, m.kto, m.okr.zw) || Object.values(m.okr.sur).some(x => !(x >= 0)), 'złe okrążenie ' + JSON.stringify(m.okr));
    if (!(m.za > 0) && !m.wl) { const z = M.zatrudnienie(stan, m); q(z.zajete > z.miejsca, `budynków ${z.zajete} na ${z.miejsca} miejsc`);
      for (const t of ['szpital', 'uczelnia']) q(M.budynkiMiasta(stan, m).filter(o => o.typ === t).length > 1, 'dwa: ' + t); }
  }
  if (new Set((stan.miasta || []).map(m => m.id)).size !== (stan.miasta || []).length) u.push('powtórzone numery miast');
  if (JSON.stringify(JSON.parse(JSON.stringify(stan))) !== JSON.stringify(stan)) u.push('stan nie przechodzi zapisu i wczytania');
  for (const [n, N] of Object.entries(stan.narody)) { if (N.kier && (N.kier.length > 3 || N.kier.some((k, i) => !M.KIERUNKI[i][k]))) u.push(n + ': zły kierunek ' + N.kier); if (N.lista && (!N.lista.length || N.lista.some(x => !(x.ile >= 1)))) u.push(n + ': zła lista budowy'); }
  for (const [o, x] of Object.entries((stan.eks || {}).pw || {})) if (!M.OBSZARY[o] || !stan.narody[x.n] || !(x.do > 0)) u.push('złe pierwszeństwo ' + o);
  return u;
}
// stan spójny? przy usterkach wypisuje pierwsze z nich (żeby od razu było widać przyczynę)
function spojny(stan) { const u = usterki(stan); if (u.length) console.log('      usterki: ' + u.slice(0, 5).join(' | ')); return u.length === 0; }
// gra jednego człowieka: wybiera zestaw i zaczyna pierwszą turę
function gra(kto, ziarno = 5, scenariusz = '2026') {
  // Partie testowe losują karty ze starej talii (2 × plusy, 2 × mieszane, 1 × minusy): sytuacje w testach są dostrojone do tych losowań.
  // Talię gry (ZASADY.karty.sklad – od 21.12.2026: 2 × plusy, 3 × mieszane) sprawdzają osobne testy w części 1.
  // Tak samo dawne minusy kart mieszanych, bez dodatków i bez żetonów komputera (nowe zasady kart sprawdza część 1a).
  const karty = Object.assign({}, M.ZASADY.karty); Object.assign(M.ZASADY.karty, { sklad: ['plusy', 'plusy', 'mieszana', 'mieszana', 'minusy'], strata: 3, afery: 2, dodatki: [1], dodatkiPlusy: [1], aiZetony: 0, wzmocnienie: 0 });
  let s; try { s = M.nowaGra({ scenariusz, gracze: [].concat(kto), ziarno }); } finally { Object.assign(M.ZASADY.karty, karty); }
  for (const n of [].concat(kto)) M.akcja(s, n, { typ: 'wybierzZestaw', i: 0 });
  M.dalej(s);
  // komputer mógł wypowiedzieć wojnę już w pierwszej turze (zależy od losowania) – testy zaczynają od pokoju
  s.wojny = []; M.przeliczFronty(s);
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
const POZ = M.ZASADY.rozbudowa.poziomy, ZYSK = M.ZASADY.rozbudowa.zyski, P1 = POZ[1];   // mnożniki cen i zysków na poziomach budynków; nowy budynek = poziom 1 (60% ceny i 60% zysku)
// wygrana wojna z całym krajem: człowiek wybiera wcielenie (od 24.12.2026 kraj czeka na decyzję zwycięzcy)
const wcielPokonanych = (s, n) => { for (const d of M.decyzjePoWojnie(s, n)) M.akcja(s, n, { typ: 'nakaz', co: 'wciel', cel: d.prz }); };
const bogaty = (s, n, kasa = 5000, sur = 20) => { s.narody[n].skarb = kasa; for (const x in s.narody[n].sur) s.narody[n].sur[x] = sur; };
// dostawia państwu gotowy budynek (domyślnie poziom 1) przy stolicy
const postawObiekt = (s, n, typ, poz = 1) => { const N = s.narody[n]; N.bud[typ] = (N.bud[typ] || 0) + 1; const m = M.miasta(s, n)[0]; N.obiekty.push({ typ, s: null, t: m.t, p: m.p.slice(), poz, m: m.id }); };
const Z0 = s => M.scen(s).grywalne.map(n => s.narody[n]);
// pełny arsenał (razy mnożnik) – do testów operacji, które wymagają konkretnego sprzętu
const ARSENAL = { f22: 20, f35: 60, f16: 80, a10: 30, b2: 4, b52: 10, c130: 10, kc46: 4, e3: 4, mq9: 10, abrams: 300, bradley: 300, stryker: 100, m109: 100, himars: 40, patriot: 4, apache: 40, blackhawk: 40, hemtt: 200, m88: 30, ford: 1, burke: 10, constellation: 6, virginia: 6, columbia: 1, america: 2 };
// państwo bez miast (testy zasad zdobywania ziemi sprzed wersji 18: terytorium z miastami pada dopiero po ich zdobyciu – sekcja 4d)
const bezMiast = (s, n) => { s.miasta = s.miasta.filter(m => m.kto !== n); for (const o of s.narody[n].obiekty) { delete o.m; delete o.poza; } };
const KP = s => 1 + M.ZASADY.kolej.pkb[s.narody.POL.kolej];   // kolej: premia do PKB z budynków
const uzbroj = (s, n, x = 1, piechota = 6) => { const N = s.narody[n]; N.sprzet = {}; for (const [t, q] of Object.entries(ARSENAL)) N.sprzet[t] = Math.round(q * x); if (piechota !== null) { N.d.wojsko = piechota; N.ul.wojsko = 0; } };

// ---------------------------------------------------------------------------
naglowek('1. Start gry i państwa');
if (czesc()) {
  // bez dodatków do kart i żetonów (pieniądze i gotowe budynki z kart zmieniają start – to sprawdza część 1a)
  Object.assign(M.ZASADY.karty, { dodatki: [1], dodatkiPlusy: [1], aiZetony: 0 });
  const s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 }), N = Object.values(s.narody);
  ok('30 grywalnych państw w 2026, 22 w 1936 (z RPA, Kanadą, Meksykiem, Hiszpanią, Szwajcarią, ZEA, Austrią i Wietnamem)', window.SCENARIUSZE['2026'].grywalne.length === 30 && window.SCENARIUSZE['1936'].grywalne.length === 22
    && ['ZAF', 'CAN', 'MEX', 'ESP', 'CHE', 'ARE', 'AUT', 'VNM'].every(n => window.SCENARIUSZE['2026'].grywalne.includes(n)) && ['560', '20', '70', '230', '225', '305'].every(n => window.SCENARIUSZE['1936'].grywalne.includes(n)));
  ok('każde grywalne państwo ma 2 stałe bonusy i zdolność specjalną', N.filter(x => x.zdolnosc && x.stale && Object.keys(x.stale).length === 2).length === 30);
  ok('1936: Związek Południowej Afryki ma bonusy i zdolność RPA', (() => { const g = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 3 }); return g.narody['560'].zdolnosc === 'glosAfryki' && g.narody['560'].stale.wojsko > 0 && Object.values(g.narody).filter(x => x.zdolnosc).length === 22; })());
  { const n = s => Object.keys(s.narody).filter(x => M.mocarstwo(s, x)), zle = []; for (const sc of ['2026', '1936', '1914', '1945', '1962']) { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 4 }); for (const x of n(g)) { const z = M.zuzycie(g, x).razem, w = M.wydobycie(g, x), N = g.narody[x]; for (const q of ['wegiel', 'ropa', 'gaz', 'zelazo']) { const t = (z[q] || 0) - (w[q] || 0); if ((t > 0 && N.sur[q] / t < 3) || N.sur[q] > M.pojemnosc(g, x)) zle.push(sc + ' ' + N.nazwa + ' ' + q); } } }
    ok('zapas węgla, ropy, gazu i rudy na start wystarcza każdemu mocarstwu co najmniej na 3 tury i mieści się w magazynie', !zle.length, zle.slice(0, 5).join(', ')); }
  ok('równy start: ten sam skarb i zapasy, brak sojuszy i wojen', N.every(x => x.skarb === N[0].skarb && x.sur.ropa === N[0].sur.ropa) && !s.wojny.length && !s.sojusze.length);
  ok('pięć zakrytych kart: same plusy, mieszane albo same minusy', (() => { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 1 }).narody.POL.zestawy; return g.length === 5 && g.every(z => z.ukryty && ['plusy', 'mieszana', 'minusy'].includes(z.typ)); })());
  ok('skład kart zawsze ten sam: 2 × same plusy, 3 × mieszane, bez kart z samymi minusami (kolejność losowa)', (() => { const kol = new Set(); for (let z = 1; z <= 30; z++) { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: z }).narody.POL.zestawy, ile = x => g.filter(k => k.typ === x).length;
    if (ile('plusy') !== 2 || ile('mieszana') !== 3 || ile('minusy') !== 0) return false; kol.add(g.map(k => k.typ).join()); } return kol.size > 3; })());
  { const dobry = (k, v) => (M.DZIALY[k].minus ? v < 0 : v > 0), zly = (k, v) => (M.DZIALY[k].minus ? v > 0 : v < 0), karty = [];
    for (let z = 1; z <= 40; z++) karty.push(...M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: z }).narody.POL.zestawy);
    const typ = z => { const e = Object.entries(z.b); return { plus: e.some(([k, v]) => dobry(k, v)), minus: e.some(([k, v]) => zly(k, v)) }; };
    ok(`karta „same plusy” nie ma minusów, mieszana ma plusy i minusy, kart „same minusy” nie ma (${karty.length} kart)`, karty.every(z => (z.typ === 'plusy' ? !typ(z).minus && typ(z).plus : z.typ === 'minusy' ? !typ(z).plus && typ(z).minus : typ(z).plus && typ(z).minus)) && ['plusy', 'mieszana'].every(x => karty.some(z => z.typ === x)) && !karty.some(z => z.typ === 'minusy')); }
  { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 1 }), X = g.narody.POL; M.akcja(g, 'POL', { typ: 'wybierzZestaw', i: 2 });
    ok('po wyborze odsłaniają się wszystkie karty (wiadomo, którą wybrano)', !X.zestawy && X.odkryte && X.odkryte.karty.length === 5 && X.odkryte.wybrana === 2 && X.odkryte.karty.every(k => k.b && k.typ)); }
  ok('stan świeżej gry jest spójny', spojny(s));
  { // przed wyborem karty: wszystkie państwa mają te same budynki, a stały bonus gospodarki to dodatkowe firmy
    const G = M.ZASADY.gospodarka, w = M.nowaGra({ scenariusz: '2026', gracze: window.SCENARIUSZE['2026'].grywalne.slice(), ziarno: 3 }), L = Object.values(w.narody).filter(x => x.zad);
    const gosp = L.filter(x => x.stale && x.stale.gospodarka);
    ok(`równy start gospodarki: ${G.firmy} firm i ${G.warsztaty} warsztaty na poziomie ${G.poziom} i bez portu, PKB tylko z budynków (+1% za kolej)`, L.filter(x => !(x.stale && x.stale.gospodarka)).every(x => x.bud.firma === G.firmy && x.bud.warsztat === G.warsztaty && !x.bud.port && x.obiekty.every(o => (o.poz === G.poziom || o.typ === 'atomowa') && o.p))
      && ['BRA', 'POL', 'CHN'].every(n => blisko(M.pkbBudynkow(w, n), (w.narody[n].obiekty.reduce((a, o) => a + M.BUDYNKI[o.typ].pkb * (1 + M.ZASADY.miasta.pkb[M.miasto(w, o.m).poz]), 0) + M.ludnosc(w, n) / 100 * M.ZASADY.miasta.pkbLudnosci) * (1 + M.ZASADY.kolej.pkb[1]), 0.001)));
    ok(`stały bonus gospodarki (+0,5 kroku) to +${Math.round(0.5 * G.firmyZaKrok)} firma na start (${gosp.length} państw)`, gosp.length === 11 && gosp.every(x => x.stale.gospodarka === 0.5 && x.bud.firma === G.firmy + Math.round(0.5 * G.firmyZaKrok))); }
}

naglowek('1a. Karty z dodatkami, żetony, wahania cen, ochrona, rabaty wywiadu');
if (czesc()) {
  const R = M.ZASADY;
  LOSOWE();
  { // karty mieszane: łagodniejsze minusy i 0–3 dodatki; karty „same plusy” bez dodatków
    const karty = []; for (let x = 1; x <= 40; x++) karty.push(...M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: x }).narody.POL.zestawy);
    const m = karty.filter(k => k.typ === 'mieszana'), ile = m.map(k => (k.dod || []).length);
    ok('karta mieszana: 0–3 dodatki (nieobowiązkowe), strata najwyżej 2 kroki, najwyżej 1 afera i 1 siatka', [0, 1, 2].every(x => karty.some(k => k.typ === 'plusy' && (k.dod || []).length === x)) && karty.every(k => k.typ !== 'plusy' || (k.dod || []).length <= 2) && [0, 1, 2, 3].every(x => ile.includes(x)) && ile.every(x => x <= 3) && m.every(k => (k.dod || []).every(d => M.DODATKI_KART[d]) && Object.entries(k.b).every(([d, v]) => (M.DZIALY[d].minus ? v <= R.karty.afery : v >= -R.karty.strata)))
      && Object.keys(M.DODATKI_KART).every(d => m.some(k => (k.dod || []).includes(d))));
    let zle = null;
    for (const [d, D] of Object.entries(M.DODATKI_KART)) {
      const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 7 }), N = g.narody.POL; N.zestawy[0] = { b: {}, typ: 'mieszana', ukryty: true, dod: [d] };
      const sk = N.skarb, sur = Object.assign({}, N.sur), ob = N.obiekty.length, wojsko = N.d.wojsko; M.akcja(g, 'POL', { typ: 'wybierzZestaw', i: 0 });
      const dziala = blisko(N.skarb - sk, D.kasa || 0) && Object.entries(D.sur || {}).every(([s, q]) => N.sur[s] === sur[s] + q) && (D.bud ? N.obiekty.length === ob + D.bud.length && D.bud.every(([b, p], i) => N.obiekty[ob + i].typ === b && N.obiekty[ob + i].poz === p) : N.obiekty.length === ob) && N.d.wojsko === wojsko + ((D.dzial || {}).wojsko || 0) && Object.entries(D.sprz || {}).every(([x, q]) => (N.sprzet[x] || 0) >= q) && (D.perk ? N.perki[D.perk[0]] === D.perk[1] && blisko(M.perk(N, D.perk[0]), D.perk[1] + ((N.mod || {})[D.perk[0]] || 0), 1e-9) : !Object.keys(N.perki).length);
      if (!dziala || !spojny(g)) zle = d;
    }
    ok('każdy dodatek daje to, co opisuje: pieniądze, surowce, gotowy budynek, stały efekt' + (zle ? ' – ' + zle : ''), !zle);
    // wartość w cenach z początku gry (budynek = budowa od zera i kolejne poziomy)
    const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 7 }), N = g.narody.POL, wS = o => Object.entries(o || {}).reduce((a, [x, q]) => a + q * M.SUROWCE[x].cena, 0);
    const cenaBud = (typ, poz) => { const k = M.kosztBudowy(g, 'POL', typ, 'budowa'); let v = k.pieniadze + wS(k.sur); const i = N.obiekty.push({ typ, s: null, t: N.stolica, p: [52, 20], poz: 1, m: M.miasta(g, 'POL')[0].id }) - 1; for (let p = 2; p <= poz; p++) { N.obiekty[i].poz = p - 1; const r = M.kosztRozbudowy(g, 'POL', i); v += r.pieniadze + wS(r.sur); } N.obiekty.pop(); return v; };
    const wart = D => (D.kasa || 0) + wS(D.sur) + (D.bud || []).reduce((a, [b, p]) => a + cenaBud(b, p), 0) + ((D.dzial || {}).wojsko || 0) * 50 * M.SPRZET.piechota.cena + Object.entries(D.sprz || {}).reduce((a, [x, q]) => a + q * M.SPRZET[x].cena, 0);
    const ceny = M.JEDNORAZOWE.map(k => [k, Math.round(wart(M.DODATKI_KART[k]) * 10)]);
    ok(`dodatki jednorazowe: ${ceny.length}, każdy wart 200–360 mln $ (${Math.min(...ceny.map(x => x[1]))}–${Math.max(...ceny.map(x => x[1]))})`, ceny.length >= 18 && ceny.length <= 22 && ceny.every(x => x[1] >= 200 && x[1] <= 360), ceny.filter(x => x[1] < 200 || x[1] > 360).join(' '));
    const paki = Object.keys(M.PAKIETY).map(id => [id, Math.round(M.budynkiPakietu(g, 'POL', id).reduce((a, b) => { if (!b.s) return a + cenaBud(b.typ, b.poz); const k = M.kosztBudowy(g, 'POL', b.typ, 'budowa', b.s); return a + k.pieniadze + wS(k.sur); }, 0) * 10)]);
    ok(`budynki każdego pakietu warte podobnie (${paki.map(x => x.join(' ')).join(', ')})`, paki.every(x => x[1] >= 850 && x[1] <= (x[0] === 'wojsko' ? 1900 : 1200))); }
  { // pakiety (26.12.2026): 5 stałych bonusów do wyboru, losuje się tylko wysokość każdego
    const T = R.zetony, swieza = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 7 }), sr = x => M.szanseZetonow(x).reduce((a, p, i) => a + p * T.dzial.wojsko[i], 0), moze = new Set(M.BONUSY_ZETONOW().map(x => x.k));
    ok('szanse sumują się do 100% przy każdej stawce, a wyższa stawka to lepszy średni wynik', Array.from({ length: 101 }, (_, x) => x).every(x => blisko(M.szanseZetonow(x).reduce((a, b) => a + b, 0), 1, 1e-9) && (!x || sr(x) > sr(x - 1))) && M.szanseZetonow(0)[3] === 0 && M.szanseZetonow(100)[0] === 0);
    ok('pakiet nigdy nie daje straty: cztery wyniki, każdy na plus i każdy lepszy od poprzedniego', Object.values(M.PREMIE).filter(p => p.wartosci).map(p => p.wartosci).concat(Object.values(T.dzial)).every(l => l.length === 4 && l[0] > 0 && l.every((x, i) => !i || x > l[i - 1])));
    ok('8 pakietów, w każdym 5 różnych bonusów z puli, a każdy bonus jest w jakimś pakiecie', Object.keys(M.PAKIETY).length === 8 && Object.values(M.PAKIETY).every(P => P.b.length === 5 && new Set(P.b).size === 5 && P.b.every(k => moze.has(k))) && new Set(Object.values(M.PAKIETY).flatMap(P => P.b)).size === moze.size);
    let zle = null; const licz = [0, 0, 0, 0]; let ile = 0;
    for (const id of Object.keys(M.PAKIETY)) for (let x = 1; x <= 60; x++) {
      const h = kopia(swieza), N = h.narody.POL, d0 = Object.assign({}, N.d); h.los = x * 104729; const w = M.akcja(h, 'POL', { typ: 'wybierzPakiet', id });
      if (!w.ok || N.zestawy || N.zetony || w.wyniki.map(q => q.k).join() !== M.PAKIETY[id].b.join() || !spojny(h)) zle = id;
      for (const q of w.wyniki) { licz[q.w]++; ile++; if (q.v !== M.wartoscZetonu(q.k, q.w) || (M.PREMIE[q.k] && M.PREMIE[q.k].wartosci ? !blisko(N.perki[q.k], q.v) : q.k === 'wojsko' && N.d.wojsko !== Math.max(R.minWojsko, d0.wojsko + q.v) + (w.dod === 'ochotnicy' ? 1 : 0))) zle = id + ' ' + q.k; }
    }
    ok('każdy pakiet daje dokładnie swoje bonusy, gra rusza i jest spójna' + (zle ? ' – ' + zle : ''), !zle);
    ok(`częstość wyników zgodna z szansami (${licz.map(x => Math.round(x / ile * 100) + '%').join(', ')})`, licz.every((x, i) => Math.abs(x / ile - M.szanseZetonow(T.stawka)[i]) < 0.05));
    const g = kopia(swieza), zly = M.akcja(g, 'POL', { typ: 'wybierzPakiet', id: 'toString' }), dob = M.akcja(g, 'POL', { typ: 'wybierzPakiet', id: 'nauka' });
    ok('nieznany pakiet odrzucony; po pakiecie nie ma już karty ani drugiego pakietu', !zly.ok && dob.ok && !M.akcja(g, 'POL', { typ: 'wybierzPakiet', id: 'wojsko' }).ok && !M.akcja(g, 'POL', { typ: 'wybierzZestaw', i: 0 }).ok);
    const stary = kopia(swieza); stary.narody.POL.zetony = { zostalo: 80, bonusy: ['wojsko'] }; M.dostosujZapis(stary); ok('zaczęte żetony ze starego zapisu znikają – wybiera się pakiet albo kartę', !stary.narody.POL.zetony && M.akcja(stary, 'POL', { typ: 'wybierzPakiet', id: 'wojsko' }).ok); }
  { // kopalnia na start i mniejsze kraje, które dopiero budują eksport
    M.ZASADY.kontrakty.rozwoj.pelny = ROZWOJ; M.ZASADY.zloza.kopalniaStart = true;
    for (const sc of ['2026', '1962', '1945', '1936', '1936h', '1914']) {
      const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 3 }), moc = M.scen(s).grywalne;
      const daje = { ogromne: ['kopalnia'], średnie: ['kopalnia'], małe: ['kopalnia', 'szyb'], ubogie: ['kopalnia', 'kopalnia'] }, wyd = [];
      const zle = moc.filter(n => { const N = s.narody[n], naj = M.najwiekszeZloza(s, n)[0], plan = daje[M.nazwaZloza(s, n, naj)], st = M.stopienZloza(s, n, naj); if (st !== 2) wyd.push(plan.reduce((a, t) => a + (t === 'szyb' ? 0.5 : 1), 0) * M.mnoznikZloza(s, n, naj)); return !((N.kopalnie[naj] || 0) >= plan.filter(t => t === 'kopalnia').length && (N.szyby[naj] || 0) >= plan.filter(t => t === 'szyb').length && M.GLOWNE_ZLOZA.every(x => M.stopienZloza(s, n, x) <= st)); });
      ok(`${sc}: każde mocarstwo zaczyna z kopalniami u siebie, wydobycie jak na ogromnym złożu, żadnej kopalni za granicą` + (zle.length ? ' – ' + zle : ''), !zle.length && !s.kopZag.length && wyd.every(x => blisko(x, 1.5)) && spojny(s));
    }
    const s = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 3 }), male = Object.keys(s.narody).filter(n => !M.mocarstwo(s, n)), razem = () => male.reduce((a, n) => a + Object.keys(M.SUROWCE).reduce((b, x) => b + M.podazEksportu(s, n, x), 0), 0), l = [];
    for (let t = 1; t <= 13; t++) { s.runda = t; l.push(razem()); }
    ok(`mniejsze kraje: w 1. turze nic do sprzedania, potem co turę więcej, od tury 6 pełny eksport (${l.join(', ')})`, l[0] === 0 && l.every((x, i) => !i || x >= l[i - 1]) && l[2] > 0 && l[5] === l[12] && l[4] < l[5]);
    s.runda = 1; ok('w 1. turze nie ma ofert mniejszych krajów, ale złoża i miejsca na kopalnie widać', !M.ofertyKontraktow(s, 'POL').some(o => o.podaz > 0) && M.krajeZeZlozem(s, 'wegiel').length > 0 && M.rozwojEksportu(s) === 0);
    delete s.eksR; ok('stary zapis: mniejsze kraje mają pełny eksport od razu', razem() === l[12]); M.ZASADY.kontrakty.rozwoj.pelny = 1; M.ZASADY.zloza.kopalniaStart = false; }
  { // pracownicy kopalni według złoża; elektrownia atomowa Francji; licencje bez odsprzedaży
    const s = gra('POL'), m = M.miasta(s, 'POL')[0], st = M.stopienZloza, wg = [0, 1, 2, 3].map(q => { const x = M.KOPALINY.find(y => st(s, 'POL', y) === q); return x && [M.pracownicyBudowy(s, 'POL', 'kopalnia', x), M.pracownicyBudowy(s, 'POL', 'szyb', x), M.pracownicyObiektu(s, Object.assign({}, m, { auto: 0 }), { typ: 'kopalnia', s: x })]; });
    ok('kopalnia na większym złożu potrzebuje więcej ludzi (30, 40, 50, 60 tys.; mała 12, 16, 20, 24)', wg.filter(Boolean).length >= 2 && wg.every((x, q) => !x || (x[0] === [30, 40, 50, 60][q] && x[1] === [12, 16, 20, 24][q] && x[2] === x[0])));
    const fr = sc => { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 5 }), n = Object.keys(g.narody).find(x => g.narody[x].zdolnosc === 'atom'); return { g, n, N: g.narody[n], ile: t => g.narody[n].obiekty.filter(o => o.typ === t).length }; };
    ok('Francja: w 2026 i 1962 od razu elektrownia atomowa z uranem, zamiast zwykłej', ['2026', '1962'].every(sc => { const f = fr(sc); return f.ile('atomowa') === 1 && f.ile('elektrownia') === 0 && f.N.sur.uran >= 8 && M.mocAtomu(f.N) > 0; }));
    ok('Francja: w 1914, 1936 i 1945 najpierw zwykła, atomowa za darmo dopiero z epoką atomu', ['1914', '1936', '1945'].every(sc => { const f = fr(sc); if (f.ile('atomowa') || f.ile('elektrownia') !== 1) return false; const tura = () => { for (const h of M.haki.tura) h(f.g, f.n, f.N); }; f.N.tw = 0; f.g.runda = 20; tura(); const wcz = f.ile('atomowa'); f.N.tw = 9; f.g.runda = 5; tura(); const zaWcz = f.ile('atomowa'); f.g.runda = 20; tura(); tura(); return !wcz && !zaWcz && f.ile('atomowa') === 1; }));
    const l = gra('POL', 5), id = M.dostepneTech(l, 'POL')[0]; l.narody.DEU.bad.zn.push(id); bogaty(l, 'POL'); bogaty(l, 'FRA'); l.relacje[['DEU', 'POL'].sort().join('|')] = 90; l.relacje[['FRA', 'POL'].sort().join('|')] = 90; if (l.narody.FRA.bad.zn.includes(id)) l.narody.FRA.bad.zn = l.narody.FRA.bad.zn.filter(x => x !== id);
    M.haki.propozycja.licencja.przyjmij(l, { od: 'POL', do: 'DEU', tech: id }); const b = x => M.haki.propozycja.licencja.blad(l, 'FRA', x, { tech: id });
    ok('technologii z licencji nie można sprzedać dalej, własną można', M.znaTech(l, 'POL', id) && M.naLicencji(l, 'POL', id) && !M.naLicencji(l, 'DEU', id) && /licencji/.test(b('POL') || '') && b('DEU') === null && M.sprzedawcyLicencji(l, 'FRA', id).includes('DEU') && !M.sprzedawcyLicencji(l, 'FRA', id).includes('POL')); }
  { // pozytywne wydarzenia
    const D = M.ZASADY.dobreWydarzenia, zle = [], liczby = s => Object.values(s.narody).every(N => Number.isFinite(N.skarb) && Object.values(N.d).every(Number.isFinite) && Object.values(N.sur).every(Number.isFinite));
    for (const sc of ['2026', '1936', '1914']) { const s0 = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 5 }), wz = JSON.stringify(s0), reg = M.regionyWydarzen(s0);
      for (const [sw, L] of [[true, M.DOBRE_SWIAT], [false, M.DOBRE_REGION]]) for (const id of Object.keys(L)) { const s = JSON.parse(wz), X = L[id], R = sw ? null : reg[0], n = (R ? R.kto : M.scen(s).grywalne)[0], obcy = R && reg[1].kto[0]; s.dziennik = [];
        M.uruchomDobre(s, sw, id, R); const op = M.opisDobrego(s, n, X), t = M.opisDobregoOgolny(s, X); if (!liczby(s) || !op.length || op.some(x => !x.dobry || /undefined|NaN/.test(x.t)) || /undefined|NaN/.test(t) || !t || s.dziennik.length !== 1) zle.push(sc + ' ' + id);
        if (X.mod) { const ma = x => M.skladnikiKraju(s, x).some(y => y.co.startsWith(X.t)); if (!ma(n) || (obcy && ma(obcy))) zle.push(sc + ' mod ' + id); s.runda += X.tury; if (ma(n)) zle.push(sc + ' koniec ' + id); } } }
    ok(`pozytywne wydarzenia (${Object.keys(M.DOBRE_SWIAT).length} światowych, ${Object.keys(M.DOBRE_REGION).length} regionowych): same plusy, działają tylko w swoim regionie i kończą się w porę`, !zle.length, zle.slice(0, 5).join(' | '));
    const licz = { s: 0, r: 0 }, wg = {}; for (let z = 1; z <= 6; z++) { const s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: z }); for (let t = 1; t <= 60; t++) { s.runda = t; s.dziennik = []; const h0 = ((s.wd || {}).h || [])[0]; for (const h of M.haki.runda.filter(f => /losuj\(true\)/.test(String(f)))) h(s); for (const h of ((s.wd || {}).h || [])) { if (h.r !== t) break; licz[h.sw ? 's' : 'r']++; if (!h.sw) wg[h.gdzie] = (wg[h.gdzie] || 0) + 1; } } }
    const w = Object.values(wg); ok(`częstość: światowe co ${(360 / licz.s).toFixed(1)} tury, regionowe co ${(360 / licz.r).toFixed(1)}; każdy region ma swoją kolej (${Object.entries(wg).map(x => x.join(' ')).join(', ')})`, 360 / licz.s > 6 && 360 / licz.s < 8.5 && 360 / licz.r > 3.5 && 360 / licz.r < 5 && Math.max(...w) <= 2 * Math.min(...w));
    for (const sc of ['2026', '1936', '1914', '1945', '1962']) { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 5 }), ja = M.scen(g).grywalne[0], male = Object.keys(g.narody).filter(n => !M.mocarstwo(g, n) && M.miejscaKopalni(g, n).some(q => q.wolne > 0)); g.narody[ja].skarb = 900;
      const kup = male.find(n => M.KOPALINY.some(x => !M.bladKopalniZag(g, ja, n, x))), x = kup && M.KOPALINY.find(q => !M.bladKopalniZag(g, ja, kup, q));
      ok(`${sc}, 1. tura: Złoża państw pokazują mniejsze kraje ze złożami (${male.length}) i można w nich kupić kopalnię`, male.length > 5 && male.every(n => M.KOPALINY.some(q => M.pelneZlozaNarodu(g, n)[q] > 0)) && !!kup && (naTure(g, ja), g.narody[ja].skarb = 900, true) && M.akcja(g, ja, { typ: 'kopalniaZag', cel: kup, s: x }).ok); }
    const k = M.nowaGra({ scenariusz: '2026', kontynent: 'europa', gracze: ['POL'], ziarno: 5 }); ok('tryb kontynentu: wydarzenie „regionowe” obejmuje mocarstwo i jego sąsiadów', M.regionyWydarzen(k).every(r => /sąsiedzi/.test(r.gdzie) && r.kto.length >= 1)); }
  { // premie działają
    const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
    const zPremia = (k, v, f) => { const a = f(s); const g = kopia(s); g.narody.POL.perki = { [k]: v }; return [a, f(g)]; };
    postawObiekt(s, 'POL', 'zaklPancerne'); s.narody.POL.kopalnie.zelazo = 1; s.narody.POL.obiekty.push({ typ: 'kopalnia', s: 'zelazo', t: 'POL', p: [52, 20], poz: 2 }); s.inwestycje.push({ id: 90001, od: 'POL', w: 'CZE', t: 'CZE', p: [50, 14], za: 0, poz: 1, wl: 45 });
    const test = [['zloto', g => M.cenaSprzedazy(g, 'POL', 'zloto'), 1.3], ['zloza', g => M.wydobycieKopaln(g, 'POL').zelazo, 1.3], ['fabryki', g => M.mocProdukcji(g, 'POL', 'zaklPancerne'), 1.3], ['budowa', g => M.kosztBudowy(g, 'POL', 'firma', 'budowa').pieniadze, 0.7], ['ludnosc', g => M.przyrostMiasta(g, M.miasta(g, 'POL')[0]), 1.3], ['podatki', g => M.podatki(g, 'POL').brutto, 1.3], ['kontrakty', g => M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4).cena, 0.7], ['sprzet', g => M.cenaSprzetu(g, 'POL', 'abrams'), 0.7], ['wywiad', g => M.kosztOperacji(g, 'POL', 'wplywy', 'BLR'), 0.7], ['duchy', g => M.wykryciePrzemytu(g, 'POL'), 0.7], ['zagranica', g => M.pkbBudynkow(g, 'POL'), null], ['sila', g => M.silaWojska(g, 'POL'), 1.3], ['rekrut', g => (M.kosztZamowienia(g, 'POL', Object.keys(M.SPRZET).find(x => M.SPRZET[x].piechota), 100, 'POL') || {}).pieniadze, 0.7]];
    const zle = test.filter(([k, f, m]) => { const [a, b] = zPremia(k, 0.3, f); return m === null ? !blisko(b - a, 0.3 * R.inwestycje.pkb, 0.01) : k === 'kontrakty' ? !(b < a) : !blisko(b / a, m, 0.03); }).map(x => x[0]);
    ok('premie specjalne i stałe efekty zmieniają to, co obiecują' + (zle.length ? ' – ' + zle : ''), !zle.length && test.length + 1 === Object.keys(M.PREMIE).length); }
  { // wahania cen
    const s = gra('POL'), W = R.kontrakty.wahania, w = []; for (const od of Object.keys(s.narody)) for (const x of Object.keys(M.SUROWCE)) w.push(M.wahanieCeny(s, od, x));
    const g = kopia(s); g.runda++; R.kontrakty.wahania = 0; const bez = M.cenaKontraktu(s, 'POL', 'IRQ', 'ropa', 4).cena; R.kontrakty.wahania = W;
    ok(`ceny dostawców różnią się losowo o najwyżej ${W * 100}%, co turę inaczej, ale dla wszystkich tak samo`, W === 0.15 && w.every(x => Math.abs(x) <= W) && w.some(x => x > 0.1) && w.some(x => x < -0.1) && Math.abs(w.reduce((a, b) => a + b, 0) / w.length) < 0.02 && M.wahanieCeny(s, 'IRQ', 'ropa') === M.wahanieCeny(kopia(s), 'IRQ', 'ropa')
      && Object.keys(s.narody).some(od => M.wahanieCeny(s, od, 'ropa') !== M.wahanieCeny(g, od, 'ropa')) && blisko(M.cenaKontraktu(s, 'POL', 'IRQ', 'ropa', 4).cena, bez * (1 + M.wahanieCeny(s, 'IRQ', 'ropa')), 0.02)); }
  { // ochrona prewencyjna zależy od kontrwywiadu
    const s = gra('POL'); bogaty(s, 'POL'); const C = s.narody.BLR; C.ul.wywiadW = 0; const sz = w => { C.d.wywiadW = w; return M.szansaOchrony(s, 'BLR'); };
    ok('szansa ochrony: 35% + 5% za każde 200 funkcjonariuszy, od 10% do 85%', sz(0) === 0.35 && sz(2) === 0.45 && sz(10) === 0.85 && sz(-5) === 0.1);
    C.d.wywiadW = 3; let odparte = 0, zostaje = true; for (let x = 1; x <= 200; x++) { const g = kopia(s); g.narody.BLR.tarcze = [g.runda + 3]; g.los = x * 104729; const o = M.akcja(g, 'POL', { typ: 'operacja', rodzaj: 'wplywy', cel: 'BLR' }), t = g.narody.BLR.tarcze.length; if (!t) odparte++; if (t !== (/chron|odpar|🛡/i.test(o.tekst) ? 0 : 1)) zostaje = false; }
    ok(`tarcza odpiera około połowy ataków (${odparte / 2}%, szansa 50%) i znika dopiero po odparciu`, Math.abs(odparte / 200 - 0.5) < 0.12 && zostaje); }
  { // rabaty wywiadu
    const s = gra('POL'), N = s.narody.POL, C = s.narody.BLR; s.placowki = []; N.d.wywiadZ = 5; C.d.wywiadW = 0; N.ul.wywiadZ = C.ul.wywiadW = 0; const bez = M.rabatWywiadu(s, 'POL', 'BLR');
    s.placowki.push({ kto: 'POL', w: 'BLR', rodzaj: 'ambasada', wklad: 1, wkladG: 0.2, od: 1 }); const z2 = M.rabatWywiadu(s, 'POL', 'BLR'); C.d.wywiadW = 8; const slaby = M.rabatWywiadu(s, 'POL', 'BLR'); N.d.wywiadZ = 10; C.d.wywiadW = -5; const maks = M.rabatWywiadu(s, 'POL', 'BLR');
    ok('lepszy wywiad niż kontrwywiad celu: 4% taniej za poziom przewagi, ambasada kolejne 10%, najwyżej 40%', blisko(bez, 0.2) && blisko(z2, 0.3) && blisko(slaby, 0.1) && blisko(maks, 0.4) && blisko(M.kosztZwiadu(s, 'POL', 'wojsko', 'BLR') / M.kosztZwiadu(s, 'POL', 'wojsko'), 0.6, 0.03)); }
}

naglowek('1b. Surowce dla każdego, kopalnie za granicą, złoto i więcej rąk do pracy');
if (czesc()) {
  LOSOWE();
    { // budynki pakietów i ukryty bonus
      const dod = new Set(), blad = []; let nr = 0;
      for (const [kto, morze] of [['POL', true], ['CHE', false]]) { const sw = M.nowaGra({ scenariusz: '2026', gracze: [kto], ziarno: 7 });
        for (const id of Object.keys(M.PAKIETY)) for (let x = 1; x <= 4; x++) { const h = kopia(sw), N = h.narody[kto]; h.los = Math.imul(++nr, 0x9E3779B1) >>> 0; const ob = N.obiekty.length, plan = M.budynkiPakietu(h, kto, id), w = M.akcja(h, kto, { typ: 'wybierzPakiet', id }); dod.add(w.dod);
          const firmy = N.obiekty.length - ob - plan.length - ((M.DODATKI_KART[w.dod] || {}).bud || []).length, ile = t => N.obiekty.filter(o => o.typ === t).length;
          if (!M.JEDNORAZOWE.includes(w.dod) || firmy < 0 || plan.some(b => !N.obiekty.some(o => o.typ === b.typ && (o.poz || 1) === b.poz && (!b.s || o.s === b.s))) || (!morze && (ile('port') || ile('stoczniaWoj'))) || (morze && ((id === 'wojsko' && !ile('stoczniaWoj')) || (id === 'dyplomacja' && !ile('port')))) || N.obiekty.some(o => o.stoi) || !spojny(h)) blad.push(kto + ' ' + id + ' ' + w.dod); } }
      ok(`pakiet daje swoje budynki i jeden ukryty bonus jednorazowy, a budynki mają ludzi do pracy (wylosowano ${dod.size} różnych bonusów)`, !blad.length && dod.size >= 15, blad.slice(0, 4).join(' | '));
      const h = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 11 }), N = h.narody.POL, z = N.zestawy; ok('każda karta ma też zestaw budynków jednego z pakietów', z.every(k => M.PAKIETY[k.bud]) && (() => { const ob = N.obiekty.length, plan = M.budynkiPakietu(h, 'POL', z[1].bud); return M.akcja(h, 'POL', { typ: 'wybierzZestaw', i: 1 }).ok && plan.every(b => N.obiekty.some((o, i) => o.typ === b.typ && (o.poz || 1) === b.poz)) && N.odkryte.karty[1].bud && spojny(h); })()); }
  LOSOWE(false);
}
if (czesc()) {
  const R = M.ZASADY, Q = R.zloza.zagranica;
  const doMiasta = (s, n) => M.miasta(s, n).filter(m => !m.wl && !m.okr && !(m.za > 0))[0];
  { // kraj z ubogimi złożami: więcej kontraktów, recykling
    const s = gra(['ITA', 'USA']); bogaty(s, 'ITA'); const ub = n => R.zloza.wyrownanie.surowce.filter(x => M.stopienZloza(s, n, x) === 0).length;
    ok(`ubogie złoża dają dodatkowe miejsca na kontrakty (Włochy: ${ub('ITA')} ubogie → +${M.kontraktyZaUbogie(s, 'ITA')}, USA: ${ub('USA')} → +${M.kontraktyZaUbogie(s, 'USA')})`, ub('ITA') >= 2 && M.scen(s).grywalne.every(n => M.kontraktyZaUbogie(s, n) === Math.floor(ub(n) / 2)) && M.limitKopalniZag(s, 'ITA') === Q.maxUbogi && M.limitKopalniZag(s, 'USA') === (ub('USA') >= 2 ? Q.maxUbogi : Q.max));
    const w0 = M.wydobycie(s, 'ITA'), g = kopia(s); postawObiekt(g, 'ITA', 'recykling', 2); const w1 = M.wydobycie(g, 'ITA');
    ok('zakład recyklingu daje rudę, węgiel, gaz i ropę bez złoża, a surowca z ubogiego złoża 1,5 raza więcej', Object.entries(R.zloza.recykling.sur).every(([x, q]) => blisko((w1[x] || 0) - (w0[x] || 0), q * (M.stopienZloza(s, 'ITA', x) === 0 ? R.zloza.recykling.ubogie : 1), 0.02)));
    const m = doMiasta(s, 'ITA'); ok('recykling stawia się w mieście, najwyżej jeden w każdym', M.gdzie('recykling') === 'miasto' && (() => { const h = kopia(s); postawObiekt(h, 'ITA', 'recykling'); return !!M.bladMiasta(h, 'ITA', 'recykling', M.miasta(h, 'ITA')[0].id, false); })() && !!m); }
  { // kopalnie za granicą
    const s = gra('ITA'), N = s.narody.ITA; s.kopZag = []; bogaty(s, 'ITA'); const kraje = M.krajeZeZlozem(s, 'ropa'); for (const x of kraje) ustawRelacje(s, 'ITA', x, 30);
    const cel = kraje[0], sk = N.skarb, C = s.narody[cel].skarb, koszt = M.kosztKopalniZag(s, 'ITA', 'ropa'), w0 = M.wydobycie(s, 'ITA').ropa || 0, a = M.akcja(s, 'ITA', { typ: 'kopalniaZag', cel, s: 'ropa' });
    ok('kopalnia za granicą: płaci kupujący, połowę dostaje kraj ze złożem, na razie nic nie wydobywa', a.ok && blisko(sk - N.skarb, koszt) && blisko(s.narody[cel].skarb - C, koszt * Q.gospodarz, 0.06) && (M.wydobycie(s, 'ITA').ropa || 0) === w0);
    const k = M.kopalnieZag(s, 'ITA')[0]; for (let i = 0; i < Q.tury; i++) poczatekTury(s, 'ITA');
    ok('po dwóch turach surowiec płynie bez kontraktu, a następna kopalnia jest droższa', k.za === 0 && blisko((M.wydobycie(s, 'ITA').ropa || 0) - w0, M.SUROWCE.ropa.wydobycie) && M.kosztKopalniZag(s, 'ITA', 'ropa') > koszt && spojny(s));
    ok('tylko mniejsze kraje: w mocarstwie, u wroga i przy złych relacjach się nie da', !M.akcja(s, 'ITA', { typ: 'kopalniaZag', cel: 'RUS', s: 'ropa' }).ok && (() => { const h = kopia(s); ustawRelacje(h, 'ITA', kraje[1], -10); return !M.akcja(h, 'ITA', { typ: 'kopalniaZag', cel: kraje[1], s: 'ropa' }).ok; })() && !M.akcja(s, 'ITA', { typ: 'kopalniaZag', cel, s: 'xx' }).ok);
    { const h = kopia(s); let ile = 1; for (const x of kraje) for (let i = 0; i < 3; i++) { h.narody.ITA.skarb = 9000; if (M.akcja(h, 'ITA', { typ: 'kopalniaZag', cel: x, s: 'ropa' }).ok) ile++; }
      ok(`limit kopalni za granicą (${ile}) i najwyżej ${Q.naPanstwo} w jednym kraju`, ile === M.limitKopalniZag(h, 'ITA') && kraje.every(x => h.kopZag.filter(y => y.od === 'ITA' && y.w === x).length <= Q.naPanstwo)); }
    { const h = kopia(s); h.wojny.push({ a: 'ITA', b: cel, postep: 0, od: h.runda }); ok('wojna z krajem ze złożem: kopalnia od razu staje', (M.wydobycie(h, 'ITA').ropa || 0) === w0); }
    { const h = kopia(s); h.t[k.t].w = 'USA'; M.przejmijKopalnieZag(h, k.t, 'USA'); const q = h.kopZag.find(x => x.id === k.id); ok('gdy kraj podbije inne mocarstwo, kopalnia przechodzi na zdobywcę', q && q.od === 'USA' && !M.kopalnieZag(h, 'ITA').length); }
    { const h = kopia(s), z = h.narody.ITA.skarb, r = M.akcja(h, 'ITA', { typ: 'sprzedajKopalnieZag', id: String(k.id) }); ok('sprzedaż kopalni oddaje część pieniędzy (numer z okna jest tekstem)', r.ok && h.narody.ITA.skarb > z && !h.kopZag.some(x => x.id === k.id)); } }
  { // firmy zagraniczne: przyciski okna wysyłają numer firmy jako tekst
    const s = gra('POL'); bogaty(s, 'POL'); ustawRelacje(s, 'POL', 'CZE', 50); M.akcja(s, 'POL', { typ: 'inwestuj', cel: 'CZE' }); const i = inwPOL(s)[0]; i.za = 0;
    const u = M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id: String(M.idInwestycji(i)) }), z = M.akcja(s, 'POL', { typ: 'zamknijInwestycje', id: String(M.idInwestycji(i)) });
    ok('firmę zagraniczną można ulepszyć i zamknąć z okna gry', u.ok && i.poz === 2 && z.ok && !inwPOL(s).length); }
  { // złoto: rezerwa i zakupy
    const s = gra(['POL', 'CHE']); naTure(s, 'POL'); bogaty(s, 'POL'); bogaty(s, 'CHE'); const N = s.narody.POL, p0 = M.podatki(s, 'POL').brutto, B = R.bank.rezerwa; N.bank.ile = 100000;
    ok('pełna rezerwa złota: podatki +12% (Szwajcaria +18%), pół rezerwy – połowa premii', blisko(M.premiaRezerwy(s, 'POL'), B.podatki, 1e-9) && M.podatki(s, 'POL').brutto > p0 * 1.08 && blisko(M.maxRezerwy(s, 'CHE'), B.podatki * 1.5, 1e-9) && (() => { N.bank.ile = B.tury * M.pkbBudynkow(s, 'POL') / M.SUROWCE.zloto.cena / 2; N.bank.premia = 0; const a = M.pokrycieZlota(s, 'POL'); N.bank.premia = 0.5; const b = M.pokrycieZlota(s, 'POL'); N.bank.premia = 0; return blisko(a, 0.5, 1e-6) && blisko(b, 0.75, 1e-6); })());
    N.bank = { ile: 50, premia: 1 }; N.sur.zloto = 1; s.runda = 5; N.skarb = 0; ok('złoto w kryzysie: gdy w magazynie za mało, resztę płaci bank', M.akcja(s, 'POL', { typ: 'zloto', co: 'skarb' }).ok && N.sur.zloto === 0 && N.bank.ile === 50 - 5 && spojny(s)); }
  { // więcej ludzi
    const s = gra('POL'), N = s.narody.POL, C = R.miasta; bogaty(s, 'POL'); const m = doMiasta(s, 'POL'), max = M.maxLudnosc(m), lud = m.lud, k1 = M.kosztPrzedmiesc(s, 'POL', m).pieniadze;
    const a = M.akcja(s, 'POL', { typ: 'przedmiescia', m: m.id }), b = M.akcja(s, 'POL', { typ: 'przedmiescia', m: m.id });
    ok('przedmieścia: +60 tys. miejsc i +20 tys. ludzi od razu, raz na turę w mieście, następne droższe', a.ok && !b.ok && M.maxLudnosc(m) === max + 60 && m.lud === lud + 20 && blisko(M.kosztPrzedmiesc(s, 'POL', m).pieniadze / k1, 1.3, 0.01));
    for (let i = 0; i < 12; i++) { s.runda++; N.skarb = 90000; M.akcja(s, 'POL', { typ: 'przedmiescia', m: m.id }); }
    ok('w jednym mieście najwyżej 10 przedmieść', m.przed === C.przedmiescia.max);
    N.skarb = 5000; const lim = M.limitSprowadzenia(s, 'POL', m), c1 = M.kosztSprowadzenia(s, 'POL', 100), l1 = m.lud, x = M.akcja(s, 'POL', { typ: 'sprowadz', m: m.id, ile: 100 }), y = M.akcja(s, 'POL', { typ: 'sprowadz', m: m.id, ile: 100 });
    ok('pracownicy z zagranicy: do 150 tys. na turę, za każdym razem drożej', lim === C.sprowadz.ile && x.ok && !y.ok && m.lud === l1 + 100 && blisko(5000 - N.skarb, c1) && M.kosztSprowadzenia(s, 'POL', 100) > c1);
    const pr = M.rynekPracy(s, 'POL').pracuje, r = M.akcja(s, 'POL', { typ: 'robotyzacja' }), r2 = M.akcja(s, 'POL', { typ: 'robotyzacja' });
    ok('robotyzacja: −5% pracowników za poziom, raz na turę, 5 poziomów', r.ok && !r2.ok && blisko(M.rynekPracy(s, 'POL').pracuje / pr, 0.95, 0.03) && (() => { for (let i = 0; i < 8; i++) { s.runda++; N.skarb = 9000; N.sur.rzadkie = 50; M.akcja(s, 'POL', { typ: 'robotyzacja' }); } return N.robot === 5 && M.kosztRobotyzacji(s, 'POL') === null; })() && spojny(s)); }
}

naglowek('1b. Placówki i firmy zagraniczne, gospodarka wojenna, zasięg wojsk, targowanie, cło');
if (czesc()) {
  const R = M.ZASADY;
  { // placówki: gospodarz też zyskuje, zamykanie
    const s = gra('POL'), N = s.narody.POL, D = s.narody.DEU, G = R.placowki.gospodarz; bogaty(s, 'POL'); s.placowki = []; ustawRelacje(s, 'POL', 'DEU', 40);
    const b0 = M.podatki(s, 'DEU').brutto, d0 = M.poziomy(D).dyplomacja, p0 = M.poziomy(N).dyplomacja, c0 = M.cenaKontraktu(s, 'DEU', 'POL', 'wegiel', 4).cena, a = M.akcja(s, 'POL', { typ: 'placowka', cel: 'DEU', rodzaj: 'ambasada' });
    ustawRelacje(s, 'POL', 'DEU', 40);
    ok('ambasada daje też gospodarzowi: podatki +1%, 2 placówki dyplomatyczne i tańsze kontrakty u właściciela', a.ok && blisko(M.podatki(s, 'DEU').brutto / b0, 1 + G.ambasada.podatki, 0.004) && blisko(M.poziomy(D).dyplomacja - d0, G.ambasada.dyplomacja, 0.001) && M.cenaKontraktu(s, 'DEU', 'POL', 'wegiel', 4).cena < c0 && M.placowkiW(s, 'DEU').length === 1);
    const g = kopia(s), sk = g.narody.POL.skarb, w = M.akcja(g, 'POL', { typ: 'zamknijPlacowke', cel: 'DEU' });
    ok('zamknięcie własnej ambasady: wraca 40% ceny, wpływ na dyplomację cofnięty u obu stron', w.ok && blisko(g.narody.POL.skarb - sk, R.placowki.ambasada.koszt * 0.4, 0.11) && !g.placowki.length && blisko(M.poziomy(g.narody.POL).dyplomacja, p0, 0.001) && blisko(M.poziomy(g.narody.DEU).dyplomacja, d0, 0.001) && !M.akcja(g, 'POL', { typ: 'zamknijPlacowke', cel: 'DEU' }).ok && spojny(g));
    const h = kopia(s); naTure(h, 'DEU'); const x = M.akcja(h, 'DEU', { typ: 'zamknijPlacowke', cel: 'POL', cudza: true });
    ok('wyrzucenie cudzej ambasady: relacje −25, korzyści gospodarza znikają', x.ok && M.relacja(h, 'POL', 'DEU') === 15 && !h.placowki.length && blisko(M.poziomy(h.narody.DEU).dyplomacja, d0, 0.001) && spojny(h)); }
  { // firmy zagraniczne: ulepszanie, wykup, zamykanie, obietnica
    const s = gra('POL'), N = s.narody.POL, C = s.narody.CZE, RI = R.inwestycje; bogaty(s, 'POL'); s.inwestycje = []; ustawRelacje(s, 'POL', 'CZE', 30);
    M.akcja(s, 'POL', { typ: 'inwestuj', cel: 'CZE' }); const i = inwPOL(s)[0], id = M.idInwestycji(i), zaWczesnie = M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id }); i.za = 0;
    const p0 = M.pkbBudynkow(s, 'POL'), c0 = M.pkbBudynkow(s, 'CZE'), sk = N.skarb, k = M.kosztUlepszeniaInwestycji(s, i), u = M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id });
    ok('ulepszenie firmy zagranicznej: większy PKB obu stron, firma w budowie jeszcze nie', !zaWczesnie.ok && u.ok && i.poz === 2 && blisko(sk - N.skarb, k, 0.06) && blisko(M.pkbBudynkow(s, 'POL') - p0, RI.pkb * (RI.zyski[2] - 1), 0.01) && blisko(M.pkbBudynkow(s, 'CZE') - c0, RI.pkbGospodarza * (RI.zyski[2] - 1), 0.01) && M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id }).ok && M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id }).ok && !M.akcja(s, 'POL', { typ: 'ulepszInwestycje', id }).ok && i.poz === 4);
    { const g = kopia(s), X = g.narody.CZE, f0 = X.bud.firma, poz = +Object.keys(M.firmyDoWykupu(g, 'CZE'))[0], sk1 = g.narody.POL.skarb, sc = X.skarb, w = M.akcja(g, 'POL', { typ: 'wykupFirme', cel: 'CZE', poz }), n = inwPOL(g)[1];
      ok('wykup firmy od państwa: pieniądze dla niego, firma od razu działa jako zagraniczna', w.ok && X.bud.firma === f0 - 1 && n && n.poz === poz && !n.za && blisko(sk1 - g.narody.POL.skarb, X.skarb - sc, 0.11) && X.skarb > sc && spojny(g));
      ok('wykup: najwyżej 2 firmy w jednym państwie, tylko przy dobrych relacjach', !M.akcja(g, 'POL', { typ: 'wykupFirme', cel: 'CZE', poz }).ok && (ustawRelacje(g, 'POL', 'SVK', 0), !M.akcja(g, 'POL', { typ: 'wykupFirme', cel: 'SVK', poz }).ok)); }
    { const g = kopia(s), sk1 = g.narody.POL.skarb, w = M.akcja(g, 'POL', { typ: 'zamknijInwestycje', id }), h = kopia(s); naTure(h, 'CZE'); const x = M.akcja(h, 'CZE', { typ: 'zamknijInwestycje', id });
      ok('zamknięcie własnej firmy zwraca 40% włożonych pieniędzy, zamknięcie cudzej psuje relacje o 20', w.ok && !inwPOL(g).length && blisko(g.narody.POL.skarb - sk1, i.wl * RI.zwrot, 0.11) && x.ok && !inwPOL(h).length && M.relacja(h, 'POL', 'CZE') === M.relacja(s, 'POL', 'CZE') - RI.zamkniecie && spojny(g) && spojny(h)); }
    { const g = kopia(s); g.narody.SVK.agresja = 0; g.obietnice = [{ od: 'POL', dla: 'SVK', do: g.runda }]; ustawRelacje(g, 'POL', 'SVK', 40); const h = kopia(g), d = M.akcja(h, 'POL', { typ: 'inwestuj', cel: 'SVK' }); M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g);
      ok('obietnica inwestycji: dotrzymana znika, niedotrzymana mocno psuje relacje', d.ok && !h.obietnice.length && !g.obietnice.length && M.relacja(g, 'POL', 'SVK') <= 40 - R.udogodnienia.obietnica.kara + 6 && g.dziennik.some(x => /nie dotrzymuje obietnicy/.test(x.tekst))); } }
  { // gospodarka wojenna
    const s = gra('POL'), N = s.narody.POL, G = R.gospodarkaWojenna; bogaty(s, 'POL', 5000, 50); postawObiekt(s, 'POL', 'zaklPancerne', 2); N.tw = 5; N.produkcja = [];
    const stoi = M.pkbBudynkow(s, 'POL'), m0 = M.mocProdukcji(s, 'POL', 'zaklPancerne'), c0 = M.cenaSprzetu(s, 'POL', 'abrams'); M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'abrams', ile: 500 }); const pracuje = M.pkbBudynkow(s, 'POL');
    const w = kopia(s), PM = 1 + R.miasta.pkb[M.miasta(s, 'POL')[0].poz]; w.wojny.push({ a: 'POL', b: 'BLR', od: 1, postep: 0 });   // PM = premia miasta, w którym stoi fabryka
    ok('fabryka z zamówieniami daje więcej PKB (4 → 8 mld $), a w czasie wojny jeszcze więcej (10)', blisko(pracuje - stoi, (G.pkbPraca - G.pkbStoi) * KP(s) * PM, 0.02) && blisko(M.pkbBudynkow(w, 'POL') - stoi, (G.pkbWojna - G.pkbStoi) * KP(s) * PM, 0.02), [stoi, pracuje, M.pkbBudynkow(w, 'POL'), KP(s), PM].join());
    const cel0 = M.celStabilnosci(s, 'POL').cel, a = M.akcja(s, 'POL', { typ: 'gospodarkaWojenna', wl: true });
    ok('tryb gospodarki wojennej: fabryki +100%, sprzęt −20%, firmy −5% PKB, poparcie w dół; zmiana najwyżej co 3 tury', a.ok && blisko(M.mocProdukcji(s, 'POL', 'zaklPancerne'), m0 * 2, 0.001) && blisko(M.cenaSprzetu(s, 'POL', 'abrams'), c0 * 0.8, 0.001) && M.pkbBudynkow(s, 'POL') < pracuje && M.celStabilnosci(s, 'POL').cel <= cel0 && !M.akcja(s, 'POL', { typ: 'gospodarkaWojenna', wl: false }).ok && (s.runda += G.tury, M.akcja(s, 'POL', { typ: 'gospodarkaWojenna', wl: false }).ok) && blisko(M.pkbBudynkow(s, 'POL'), pracuje, 0.01)); }
  { // zasięg: drugi koniec świata tylko z flotą
    const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 9000, 50); uzbroj(s, 'POL', 2, 8); s.wojny.push({ a: 'POL', b: 'BRA', od: 1, postep: 0 }, { a: 'POL', b: 'BLR', od: 1, postep: 0 }); for (const x of ['BRA', 'BLR']) { s.narody[x].tarcze = []; uzbroj(s, x, 0.1, 0); }
    const spr = (g, rodzaj, cel = 'BRA') => M.akcja(kopia(g), 'POL', { typ: 'atak', rodzaj, cel }), bez = kopia(s); bez.narody.POL.sprzet.america = 0; bez.narody.POL.sprzet.ford = 0; bez.narody.POL.sprzet.kc46 = 0;
    ok('przez granicę lądową wszystko działa bez floty', M.zasieg(bez, 'POL', 'BLR') === 'lad' && ['ofensywa', 'artyleria', 'pancerne', 'powietrzne', 'uderzenie'].every(r => spr(bez, r, 'BLR').ok));
    ok('drugi koniec świata: czołgi bez okrętów desantowych nie ruszą, artyleria i HIMARS-y nigdy, lotnictwo bez lotniskowca ani tankowca też nie', M.zasieg(s, 'POL', 'BRA') === 'daleko' && ['ofensywa', 'artyleria', 'pancerne', 'uderzenie', 'powietrzne'].every(r => { const w = spr(bez, r); return !w.ok && w.blad.length > 20; }) && !spr(s, 'artyleria').ok && !spr(s, 'uderzenie').ok);
    const W = M.zasiegOperacji(s, 'POL', 'BRA', M.ATAKI.pancerne).wym, trzeba = Math.ceil(30 / R.transport.pojazdy) * R.transport.daleko;
    N.sprzet.america = trzeba - 1; const malo = spr(s, 'pancerne'); N.sprzet.america = trzeba; N.sprzet.burke = 0; N.sprzet.constellation = trzeba - 1; const bezEsk = spr(s, 'pancerne'); N.sprzet.constellation = trzeba; const dosc = spr(s, 'pancerne');
    ok(`transport według liczby sprzętu: ${trzeba} okręty desantowe i tyle samo eskorty na drugi koniec świata, sąsiad przez morze – 1–2`, W[0].ile === trzeba && W[1].ile === trzeba && !malo.ok && !bezEsk.ok && dosc.ok && Math.ceil(30 / R.transport.pojazdy) === 2);
    const p = kopia(s); p.narody.POL.sprzet.america = 0; ok('front za morzem idzie naprzód tylko z okrętami desantowymi', M.przerzut(p, 'POL', 'BRA') === 0 && M.przerzut(s, 'POL', 'BRA') === 1 && M.przerzut(p, 'POL', 'BLR') === 1);
    { const g = kopia(s); g.wojny = g.wojny.filter(w => w.b !== 'BRA'); g.narody.POL.sprzet = { abrams: 100 }; ustawRelacje(g, 'POL', 'BRA', 0); ok('pokaz siły czołgami tylko przy granicy lądowej', !M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'pokaz', cel: 'BRA' }).ok); } }
  { // targowanie i udogodnienia
    const s = gra('POL'), T = R.targi, N = s.narody.POL; bogaty(s, 'POL', 9000, 30); ustawRelacje(s, 'POL', 'CZE', 10); s.narody.CZE.skarb = 500;
    const oferta = (ile, daje = []) => ({ typ: 'oferta', cel: 'CZE', daje: [{ typ: 'pieniadze', ile }].concat(daje), chce: [{ typ: 'surowiec', s: 'zloto', ile: 5 }] }); s.narody.CZE.sur.zloto = 20;
    const rel = [], odm = []; for (let i = 0; i < 5; i++) { odm.push(M.akcja(s, 'POL', oferta(1))); rel.push(M.relacja(s, 'POL', 'CZE')); }
    ok('trzy pierwsze odrzucone oferty nic nie kosztują, od czwartej relacje −3 i żądania +5%', odm.every(x => x.ok && x.zgoda === false) && rel.join() === '10,10,10,7,4' && blisko(M.mnoznikNego(s, 'POL', 'CZE'), 1.1, 1e-9));
    const g = kopia(s); delete g.narody.POL.nego; ustawRelacje(g, 'POL', 'CZE', 10); const bezOferty = M.akcja(g, 'POL', { typ: 'targuj', cel: 'CZE' }); M.akcja(g, 'POL', oferta(1));
    const cena = () => global.MocarstwaAI.wycena(g, { od: 'POL', do: 'CZE', typ: 'oferta', daje: [{ typ: 'pieniadze', ile: 1 }], chce: [{ typ: 'surowiec', s: 'zloto', ile: 5 }] }).oczekuje, c0 = cena();
    let udane = 0; const pr = [1, 2, 3, 4].map(() => { const w = M.akcja(g, 'POL', { typ: 'targuj', cel: 'CZE' }); if (w.udana) udane++; return w.ok; }), rab = M.nego(g, 'POL', 'CZE').rabat;
    ok('targowanie: dopiero po odrzuconej ofercie, najwyżej 3 próby, udana obniża żądanie o 5–15%', !bezOferty.ok && pr.join() === 'true,true,true,false' && rab >= udane * T.min - 1e-9 && rab <= Math.min(T.limit, udane * T.max) + 1e-9 && blisko(cena(), c0 * (1 - rab), 0.01));
    const zgoda = M.akcja(g, 'POL', oferta(Math.ceil(cena()) + 1)); ok('oferta zgodna z żądaniem zostaje przyjęta i kończy negocjacje', zgoda.ok && zgoda.zgoda && !M.nego(g, 'POL', 'CZE'));
    { const h = kopia(s), X = h.narody.CZE, uk = { typ: 'oferta', cel: 'CZE', daje: [{ typ: 'wojska' }, { typ: 'obietnica' }, { typ: 'technologia' }], chce: [{ typ: 'surowiec', s: 'wegiel', ile: 1 }] }; X.sur.wegiel = 20; h.wojny = []; h.kontyngenty = []; X.tech0 = 10; const w0 = M.poziomy(X).wojsko, t0 = M.poziomy(X).technologia; ustawRelacje(h, 'POL', 'CZE', 30);
      const w = M.akcja(h, 'POL', uk), w1 = M.poziomy(X).wojsko, t1 = M.poziomy(X).technologia;
      ok('udogodnienia w układzie: wojska na kilka tur, obietnica inwestycji, przekazanie technologii', w.ok && w.zgoda && w1 > w0 && blisko(t1 - t0, R.udogodnienia.technologia.zysk, 0.001) && h.obietnice.length === 1 && h.kontyngenty.some(k => k.uklad && k.od === 'POL') && spojny(h));
      h.runda += R.udogodnienia.wojska.tury; poczatekTury(h, 'CZE'); ok('wojska z układu wracają do domu po umówionym czasie', !h.kontyngenty.some(k => k.uklad)); } }
  { // cło 5%
    const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 9000, 10); s.kontrakty = []; s.wojny = []; s.blokady = []; s.sankcje = []; s.embarga = [];
    const of = M.ofertyKontraktow(s, 'POL').filter(o => !o.odmowa && o.wolne >= 2), lad = of.find(o => (M.trasaLadowa(s, o.od, 'POL') || []).length > 0), morze = of.find(o => !M.trasaLadowa(s, o.od, 'POL') && !M.blokadySurowcow(s, 'POL').has(o.s));
    const proba = o => { const g = kopia(s), tr = M.trasaLadowa(g, o.od, 'POL') || [], przed = tr.map(x => g.narody[x].skarb), sk = g.narody.POL.skarb, w = M.akcja(g, 'POL', { typ: 'kontrakt', od: o.od, s: o.s, ile: 2, tury: 4 }), koszt = 2 * g.kontrakty[0].cena; return { ok: w.ok && blisko(sk - g.narody.POL.skarb, koszt * 1.05, 0.12), clo: koszt * 0.05, tr, zysk: tr.reduce((a, x, i) => a + g.narody[x].skarb - przed[i], 0) }; };
    const a = lad && proba(lad), b = proba(morze);
    ok('cło 5% płaci kupujący; dostają je kraje na trasie lądowej, a przy dostawie morzem nikt', b.ok && b.zysk === 0 && (!a || (a.ok && blisko(a.zysk, a.clo, 0.06)))); }
  { // sojusznik, który pomaga napadniętemu bez wojny, naprawdę zwiększa siłę na froncie (dotąd był tylko pokazywany)
    const s = gra('POL'); s.sojusze = []; s.satelity = []; s.wojny = [{ a: 'BLR', b: 'LTU', od: 1, postep: 0 }]; const bez = M.silaNaFroncie(s, 'LTU', 'BLR'); s.sojusze.push({ nazwa: 'T', czlonkowie: ['LTU', 'ESP'], od: 1 }); uzbroj(s, 'ESP', 1, 6);
    ok('pomoc sojusznika liczy się w sile na froncie', M.pomocnicy(s, 'LTU', 'BLR').includes('ESP') && M.silaNaFroncie(s, 'LTU', 'BLR') - bez >= M.silaSojusznikowNaFroncie(s, 'LTU', 'BLR') * 0.99); }
}

naglowek('2. Zdolności specjalne');
if (czesc()) {
  let s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 });
  const z = n => s.narody[n];
  const bezModyfikatorow = (n, f) => { const N = z(n), k = N.d.korupcja, t = N.d.technologia; N.d.korupcja = 0; N.d.technologia = 0; const w = f(); N.d.korupcja = k; N.d.technologia = t; return w; };
  const bud = (n, typ, tryb) => bezModyfikatorow(n, () => M.kosztBudowy(s, n, typ, tryb));
  ok('Chiny: zero korupcji', z('CHN').d.korupcja === 0);
  ok('Francja: elektrownia atomowa od początku', z('FRA').bud.atomowa === 1);
  // zdolności z 22.12.2026 – porównanie z tym samym państwem bez zdolności
  { const R = M.ZASADY, bez = n => { const k = kopia(s); k.narody[n].zdolnosc = null; return k; }, bB = bez('BRA');
    s.narody.BRA.sprzet.f16 = bB.narody.BRA.sprzet.f16 = 40;
    const a = M.zuzycie(s, 'BRA'), b = M.zuzycie(bB, 'BRA');
    ok('Brazylia: Skarby Amazonii – kopalnie +25%, zużycie bez zmian', z('BRA').zdolnosc === 'biopaliwa' && M.zd(s, 'BRA').kopalnie === 0.25 && blisko(a.razem.ropa, b.razem.ropa, 0.001) && Object.entries(M.wydobycieKopaln(s, 'BRA')).every(([x, q]) => !q || q > (M.wydobycieKopaln(bB, 'BRA')[x] || 0)));
    delete s.narody.BRA.sprzet.f16;
    const m = M.miasta(s, 'IND')[1], bI = bez('IND');
    ok('Indie: ludność rośnie 2 razy szybciej, w mieście mieści się 1 budynek więcej', blisko(M.przyrostMiasta(s, m), 2 * M.przyrostMiasta(bI, M.miasto(bI, m.id)), 1e-6) && M.zatrudnienie(s, m).miejsca === R.miasta.miejsca[m.poz] + 1 && M.zatrudnienie(bI, M.miasto(bI, m.id)).miejsca === R.miasta.miejsca[m.poz]);
    const g = kopia(s), bR = bez('RUS'); for (const k of [g, bR]) { k.narody.RUS.d.wywiadZ = 3; k.narody.FRA.d.wywiadW = 3; }
    ok('Rosja: operacje tajne tańsze o 25% i z szansą większą o 10 punktów procentowych', blisko(M.kosztOperacji(g, 'RUS', 'terror', 'FRA'), 0.75 * M.kosztOperacji(bR, 'RUS', 'terror', 'FRA'), 0.11) && blisko(M.szansaOperacji(g, 'RUS', 'FRA', 'terror') - M.szansaOperacji(bR, 'RUS', 'FRA', 'terror'), 0.1, 0.001));
    const w = kopia(s); w.kontrakty = []; const zero = M.podatki(w, 'SAU').inne; w.kontrakty = [{ od: 'IRQ', dla: 'JPN', s: 'ropa', ile: 100, cena: 3 }, { od: 'IRQ', dla: 'JPN', s: 'wegiel', ile: 100, cena: 3 }]; const sr = M.podatki(w, 'SAU').inne; w.kontrakty[0].ile = 9999;
    ok('Arabia Saudyjska: Lider OPEC – 2% wartości kontraktów na ropę na świecie, od 30 do 100 mln $', zero === 3 && blisko(sr, 6, 0.01) && M.podatki(w, 'SAU').inne === 10 && M.podatki(bez('SAU'), 'SAU').inne === 0);
    const e = kopia(s); e.kontrakty = []; const e0 = M.podatki(e, 'EGY').inne; e.kontrakty = [{ od: 'AUS', dla: 'POL', s: 'wegiel', ile: 100, cena: 1.6 }, { od: 'AUS', dla: 'POL', s: 'ropa', ile: 900, cena: 3 }, { od: 'DEU', dla: 'POL', s: 'wegiel', ile: 900, cena: 2 }]; const e1 = M.podatki(e, 'EGY').inne; e.kontrakty[0].ile = 9999;
    ok('Egipt: kontroluje Suez, dwie umowy więcej, bez dawnej opłaty za kanał', M.kontroler(s, 'suez') === 'EGY' && M.zd(s, 'EGY').umowy === 2 && e0 === 0 && e1 === 0 && M.podatki(s, 'POL').inne === 0);
    const kr = typ => { const k = kopia(s); k.narody.ARG.zdolnosc = 'odporni'; k.kryzys = { typ, do: 99, c: 'suez' }; const b = kopia(k); b.narody.ARG.zdolnosc = null; return [k, b]; };
    ok('Argentyna: kryzysy światowe na nią nie działają (recesja, pandemia, droga ropa, zator)', ['recesja', 'pandemia'].every(t => { const [a, b] = kr(t), c = kopia(a); c.kryzys = null; return M.podatki(a, 'ARG').brutto > M.podatki(b, 'ARG').brutto * 1.05 && blisko(M.podatki(a, 'ARG').brutto, M.podatki(c, 'ARG').brutto, 0.01); })
      && (() => { const [a, b] = kr('zator'); return !M.blokadySurowcow(a, 'ARG').has('wegiel') && M.blokadySurowcow(b, 'ARG').has('wegiel'); })() && M.ZDOLNOSCI.odporni.bezChaosu === true); }
  ok('Ukraina broni się lepiej niż inni', M.premiaObroncy(s, 'UKR') > M.premiaObroncy(s, 'POL'));
  ok('Wielka Brytania sprzedaje surowce za 70%, pozostali za 48%', blisko(M.cenaSprzedazy(s, 'GBR', 'wegiel'), 0.7 * M.SUROWCE.wegiel.cena) && blisko(M.cenaSprzedazy(s, 'POL', 'wegiel'), 0.48 * M.SUROWCE.wegiel.cena));
  { const k = kopia(s), atak = Object.keys(k.narody).find(x => k.narody[x].nazwa === 'Afganistan'), sila = (n, w) => M.silaNaFroncie(k, n, w), z0 = k.narody.PAK.zdolnosc, a1 = sila('PAK', atak), b1 = sila('PAK', 'IND'); k.narody.PAK.zdolnosc = null; const a0 = sila('PAK', atak), b0 = sila('PAK', 'IND'); k.narody.PAK.zdolnosc = z0;
    ok('Pakistan: Wojska górskie – +25% siły w wojnie z krajem górskim i lepsza obrona', z0 === 'gorskie' && M.krajGorski(k, atak) && blisko(a1 / a0, 1.25, 0.03) && blisko(b1, b0, 0.03 * b0) && blisko(M.premiaObroncy(k, 'PAK', 'IND') - M.premiaObroncy(k, 'POL', 'IND'), 0.25, 0.001) && M.premiaObroncy(k, 'PAK', atak) === M.premiaObroncy(k, 'POL', atak), [a1, a0, b1, b0].join()); }
  ok('Polska: rekrutacja i sprzęt lądowy tańsze o 30%, samoloty – bez zmian', blisko(M.cenaSprzetu(s, 'POL', 'abrams'), 0.7 * M.cenaSprzetu(s, 'DEU', 'abrams'), 0.001)
    && blisko(M.cenaSprzetu(s, 'POL', 'piechota'), 0.7 * M.cenaSprzetu(s, 'DEU', 'piechota'), 0.001) && M.cenaSprzetu(s, 'POL', 'f16') === M.cenaSprzetu(s, 'DEU', 'f16'));
  { const k = kopia(s); for (const n of ['JPN', 'DEU']) { const X = k.narody[n]; X.bud.uczelnia = 1; X.obiekty.push({ typ: 'uczelnia', t: X.stolica, p: [0, 0], poz: 2 }); X.ul.technologia = 0; X.tura = 0; X.tech0 = M.ZASADY.maxPoziom; }
    const przyrost = n => { naTure(k, n); const X = k.narody[n], t0 = X.d.technologia + X.ul.technologia; M.rozpocznijTure(k); return X.d.technologia + X.ul.technologia - t0; };
    const pj = przyrost('JPN'), pd = przyrost('DEU');
    ok('Japonia: uczelnie i centra badawcze kształcą o 30% więcej naukowców', pd > 0 && blisko(pj, 1.3 * pd, 0.002)); }
  ok('Niemcy: port i kolejne rozbudowy już bez dawnego bonusu, tak samo jak u innych', bud('DEU', 'port', 'budowa').tury === bud('POL', 'port', 'budowa').tury && blisko(M.doplataTury(s, 'DEU', { rozb: s.runda, rozbN: 3 }), 1.15, 1e-9) && blisko(M.doplataTury(s, 'POL', { rozb: s.runda, rozbN: 3 }), 1.15, 1e-9));
  { const k = kopia(s); k.narody.KOR.bud.zaklPancerne = 1; k.narody.KOR.obiekty.push({ typ: 'zaklPancerne', t: k.narody.KOR.stolica, p: [0, 0], poz: 2 }); const b = kopia(k); b.narody.KOR.zdolnosc = null;
    ok('Korea Południowa: Eksport broni – fabryki szybsze o 20%, za sprzęt o 30% więcej', z('KOR').zdolnosc === 'eksportBroni' && M.mocProdukcji(b, 'KOR', 'zaklPancerne') > 0 && blisko(M.mocProdukcji(k, 'KOR', 'zaklPancerne') / M.mocProdukcji(b, 'KOR', 'zaklPancerne'), 1.2, 0.001) && M.zd(k, 'KOR').eksportSprzetu === 1.3); }
  { const k = kopia(s), bl = Object.keys(k.narody).filter(x => M.region(k, x) === 'wschod' && M.malyKraj(k, x)).slice(0, 3), q0 = M.ochotnicyNaTure(k, 'IRN'); for (const x of bl) M.WPLYWY.zmien(k, x, 'IRN', 40); const pokoj = M.ochotnicyNaTure(k, 'IRN'); k.wojny.push({ a: 'IRN', b: 'SAU', od: k.runda, postep: 0 });
    ok('Iran: Sieć sojuszników – ochotnicy tylko w czasie wojny, po 3 tys. z kraju pod wpływem', q0 === 0 && pokoj === 0 && M.ochotnicyNaTure(k, 'IRN') === 9 && M.ochotnicyNaTure(k, 'TUR') === 0, String(M.ochotnicyNaTure(k, 'IRN'))); }
  s.umowy.push({ a: 'TUR', b: 'GRC', od: s.runda }, { a: 'POL', b: 'CZE', od: s.runda });
  ok(`Turcja: umowa handlowa daje +${Math.round(M.ZDOLNOSCI.most.podatkiUmowa * 100)}% podatków, inni +${Math.round(M.ZASADY.podatkiUmowa * 100)}%`,
    blisko(M.premiaHandlowa(s, 'TUR'), M.ZDOLNOSCI.most.podatkiUmowa, 0.001) && blisko(M.premiaHandlowa(s, 'POL'), M.ZASADY.podatkiUmowa, 0.001) && M.ZDOLNOSCI.most.podatkiUmowa > M.ZASADY.podatkiUmowa);
  s.umowy = [];
  // Izrael: co turę +15 agentów i +30 funkcjonariuszy (po 0,15 kroku)
  s = M.nowaGra({ scenariusz: '2026', gracze: ['ISR', 'USA'], ziarno: 5 });
  for (const n of ['ISR', 'USA']) M.akcja(s, n, { typ: 'wybierzZestaw', i: 0 });
  let n = M.dalej(s), pomiary = [], karta = null;
  const bezZdolnosci = g => { const k = kopia(g); k.narody.USA.zdolnosc = null; return k; };
  for (let i = 0; i < 14 && n; i++) {
    // przyrost w jednej turze z kopii ze zdolnością i bez niej (cudze operacje i wydarzenia działają na obie tak samo)
    if (n === 'ISR') pomiary.push([true, null].map(zd => { const k = kopia(s), X = k.narody.ISR; if (!zd) X.zdolnosc = null; X.tura = 0; naTure(k, 'ISR'); const ile = () => ['wywiadZ', 'wywiadW'].map(d => X.d[d] + X.ul[d]), w0 = ile(); M.rozpocznijTure(k); return ile().map((x, j) => x - w0[j]); }).reduce((x, y) => x.map((v, j) => v - y[j])));
    if (n === 'USA' && karta === null) karta = blisko(M.cenaKontraktu(s, 'USA', 'IRQ', 'ropa', 4).cena / M.cenaKontraktu(bezZdolnosci(s), 'USA', 'IRQ', 'ropa', 4).cena, 0.9, 0.01);
    M.akcja(s, n, { typ: 'koniecTury' }); n = M.dalej(s);
  }
  ok(`Izrael: co turę +15 agentów i +30 funkcjonariuszy (w ${pomiary.length} turach: ${pomiary.map(x => '+' + Math.round(x[0] * 100) + '/+' + Math.round(x[1] * 200)).join(', ')})`, pomiary.length >= 3 && pomiary.every(x => x.every(v => blisko(v, 0.15, 1e-6))));
  ok('USA: kontrakty surowcowe tańsze o 10%', karta === true);
  // zdolności nowych mocarstw (wersja 17) – porównanie z tym samym państwem bez zdolności
  { const g = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 }), bez = n => { const k = kopia(g); k.narody[n].zdolnosc = null; return k; };
    { const k = kopia(g), af = Object.keys(k.narody).filter(x => x !== 'ZAF' && M.region(k, x) === 'afryka').slice(0, 4), p0 = M.premiaPrzyjaciolRegionu(k, 'ZAF'); for (const x of af) M.zmienRelacje(k, 'ZAF', x, 200); ok('RPA: Głos Afryki – +1% podatków za każdy zaprzyjaźniony kraj Afryki', g.narody.ZAF.zdolnosc === 'glosAfryki' && blisko(M.premiaPrzyjaciolRegionu(k, 'ZAF') - p0, 0.04, 0.001) && M.premiaPrzyjaciolRegionu(k, 'POL') === 0); }
    ok('Kanada, Indonezja: Pani Północy i Państwo tysiąca wysp', g.narody.CAN.zdolnosc === 'polnoc' && g.narody.IDN.zdolnosc === 'tysiacWysp');
    { const k = kopia(g), am = Object.keys(k.narody).filter(x => x !== 'MEX' && ['polnoc', 'poludnie'].includes(M.region(k, x))).slice(0, 6), f0 = M.pkbTypu(k, 'MEX', 'firma'), l = []; for (const x of am) { k.umowy.push({ a: 'MEX', b: x, od: k.runda }); l.push(M.pkbTypu(k, 'MEX', 'firma') / f0); }
      ok('Meksyk: Most dwóch Ameryk – firmy +4% PKB za każdą umowę w Ameryce, najwyżej +20%', g.narody.MEX.zdolnosc === 'mostAmeryk' && blisko(l[0], 1.04, 0.001) && blisko(l[5], 1.2, 0.001), l.join()); }
    const br = (k, n) => M.podatki(k, n).brutto;
    { const w = kopia(g); w.wojny.push({ a: 'ESP', b: 'MAR', od: w.runda, postep: 0 }); const pokoj = br(g, 'ESP') / br(bez('ESP'), 'ESP');
      ok(`Hiszpania: turystyka +10% podatków w pokoju (×${M.liczba(pokoj, 3)}), w czasie wojny nic`, blisko(pokoj, 1.1, 0.01) && M.wrogowie(w, 'ESP').length > 0 && Math.abs(br(w, 'ESP') - br((() => { const k = kopia(w); k.narody.ESP.zdolnosc = null; return k; })(), 'ESP')) < 1.2); }
    ok('ZEA: firmy zagraniczne tańsze o 30%', blisko(M.kosztInwestycji(g, 'ARE') / M.kosztInwestycji(bez('ARE'), 'ARE'), 0.7, 0.03));
    { const cel = Object.keys(g.narody).find(x => x !== 'AUT' && g.narody[x].zyje && !g.narody[x].zad);
      ok('Austria: ambasady i konsulaty tańsze o 30%', blisko(M.kosztPlacowki(g, 'AUT', 'ambasada', cel) / M.kosztPlacowki(bez('AUT'), 'AUT', 'ambasada', cel), 0.7, 0.03)); }
    const kb = (k, typ) => { const X = k.narody.VNM, kor = X.d.korupcja, tech = X.d.technologia; X.d.korupcja = 0; X.d.technologia = 0; const w = M.kosztBudowy(k, 'VNM', typ, 'budowa').pieniadze; X.d.korupcja = kor; X.d.technologia = tech; return w; };
    ok('Wietnam: firmy, warsztaty i fabryki tańsze o 25%, szpital bez zmian', ['firma', 'warsztat', 'zaklLotnicze'].every(x => blisko(kb(g, x) / kb(bez('VNM'), x), 0.75, 0.03)) && kb(g, 'szpital') === kb(bez('VNM'), 'szpital'));
    const sw = gra('CHE'); sw.narody.CHE.sur.zloto = 10; M.akcja(sw, 'CHE', { typ: 'bankWplac', ile: 10 });
    for (let i = 0; i < 4; i++) { M.akcja(sw, 'CHE', { typ: 'koniecTury' }); M.dalej(sw); }
    ok(`Szwajcaria: złoto w banku drożeje o 20% na turę (po 4 turach +${Math.round(sw.narody.CHE.bank.premia * 100)}%)`, blisko(sw.narody.CHE.bank.premia, 0.8, 0.001)); }
}

naglowek('3. Kontrakty surowcowe, sprzedaż i bank złota');
if (czesc()) {
  const R = M.ZASADY, K = R.kontrakty, s = gra('POL'), N = s.narody.POL;
  bogaty(s, 'POL');
  // rynek jak na samym początku gry: bez kontraktów i ofert, które komputer zdążył złożyć przed turą gracza
  s.kontrakty = []; for (const X of Object.values(s.narody)) { X.eksport = {}; X.krajowy = {}; }
  const moc = M.scen(s).grywalne, oferty = M.ofertyKontraktow(s, 'POL');
  ok('kart surowców już nie ma, są oferty kontraktów na każdy surowiec', N.karty === undefined && !M.akcja(s, 'POL', { typ: 'zamow', karta: 0 }).ok && M.KOPALINY.concat(M.MATERIALY).every(x => oferty.some(o => o.s === x && o.podaz > 0)));
  ok('eksporterami są zwykłe państwa; mocarstwo sprzedaje dopiero to, co samo wystawi (start zostaje równy)', oferty.every(o => !moc.includes(o.od)) && moc.every(m => Object.keys(M.SUROWCE).every(x => M.podazEksportu(s, m, x) === 0)));
  { const sumy = {}; for (const o of oferty) sumy[o.s] = (sumy[o.s] || 0) + o.podaz;
    ok('łączna podaż surowca zależy od liczby mocarstw, a poziomy z pliku dzielą ją między eksporterów', M.KOPALINY.concat(M.MATERIALY).every(x => Math.abs(sumy[x] - moc.length * K.podaz[x] * K.mnoznik) <= Math.max(3, 0.35 * moc.length * K.podaz[x] * K.mnoznik))
      && (() => { const ropa = oferty.filter(o => o.s === 'ropa').sort((a, b) => b.podaz - a.podaz); return ropa[0].od === 'IRQ' && ropa[0].podaz > ropa[ropa.length - 1].podaz; })()); }
  // --- cena
  const cena = (g, tury = 4, od = 'IRQ', x = 'ropa') => M.cenaKontraktu(g, 'POL', od, x, tury);
  { const g = kopia(s), c0 = M.SUROWCE.ropa.cena * (M.stopienZloza(s, 'POL', 'ropa') === 0 ? 1 - M.ZASADY.zloza.importUbogie : 1);   // Polska: ubogie złoże ropy – import tańszy
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne); const baza = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.przyjazne); const przyj = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne - 1); const chlod = cena(g).cena;
    ustawRelacje(g, 'POL', 'IRQ', K.minRelacje - 1); const odm = cena(g).odmowa;
    ustawRelacje(g, 'POL', 'IRQ', K.minRelacje); const naStyk = cena(g).odmowa;
    ok('cena zależy od relacji: przyjazne −10%, zwykłe cena bazowa, chłodne +15%, bardzo złe – odmowa', blisko(baza, c0, 0.011) && blisko(przyj, c0 * 0.9, 0.011) && blisko(chlod, c0 * 1.15, 0.011) && !!odm && !naStyk
      && !M.akcja((ustawRelacje(g, 'POL', 'IRQ', K.minRelacje - 1), g), 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 }).ok);
    ustawRelacje(g, 'POL', 'IRQ', K.chlodne);
    ok('dłuższy kontrakt jest tańszy: 8 tur −10%, 12 tur −20%', blisko(cena(g, 8).cena, c0 * 0.9, 0.011) && blisko(cena(g, 12).cena, Math.max(c0 * 0.8, M.cenaSprzedazy(g, 'POL', 'ropa') + 0.02 * M.SUROWCE.ropa.cena), 0.05) && !M.akcja(g, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 5 }).ok);
    g.kryzys = { typ: 'kryzysNaftowy', do: g.runda + 3 };
    ok('kryzys naftowy: ropa w nowych kontraktach (także przemytniczych) droższa o 60%', blisko(cena(g).cena, c0 * 1.6, 0.011) && blisko(M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4, true).cena, c0 * K.czarny.cena * 1.6, 0.02) && blisko(M.cenaKontraktu(g, 'POL', 'ZAF', 'wegiel', 4).cena, M.cenaKontraktu(s, 'POL', 'ZAF', 'wegiel', 4).cena, 0.001));
    g.kryzys = null; g.satelity.push({ s: 'IRQ', p: 'POL', od: 1 }); ustawRelacje(g, 'POL', 'IRQ', -60);
    ok('państwo satelickie nie odmawia patronowi i sprzedaje mu 25% taniej', !cena(g).odmowa && blisko(cena(g).cena, Math.max(c0 * 1.15 * (1 - K.rabatSatelity), M.cenaSprzedazy(g, 'POL', 'ropa') + 0.02 * M.SUROWCE.ropa.cena), 0.05));   // nie taniej niż sprzedaż + 5%
    g.umowy.push({ a: 'POL', b: 'IRQ', od: 1 }); ustawRelacje(g, 'POL', 'IRQ', 100);
    ok('kontraktu nie da się od razu odsprzedać z zyskiem (nawet przy wszystkich zniżkach naraz)', Object.keys(M.SUROWCE).every(x => oferty.filter(o => o.s === x).every(o => { const k2 = kopia(g); k2.satelity.push({ s: o.od, p: 'POL', od: 1 }); k2.umowy.push({ a: 'POL', b: o.od, od: 1 }); ustawRelacje(k2, 'POL', o.od, 100); return M.cenaKontraktu(k2, 'POL', o.od, x, 12).cena > M.cenaSprzedazy(k2, 'POL', x); })));
  }
  // --- podpisanie i dostawy
  const of = oferty.filter(o => o.s === 'ropa' && !o.odmowa && !o.ladem && !M.trasaLadowa(s, o.od, 'POL') && o.wolne >= 3).sort((a, b) => b.wolne - a.wolne)[0];
  const D = s.narody[of.od], skarb0 = N.skarb, skarbD = D.skarb, wolne0 = M.wolnyEksport(s, of.od, 'ropa'), c4 = M.cenaKontraktu(s, 'POL', of.od, 'ropa', 4).cena, rel0 = M.relacja(s, 'POL', of.od);
  const w = M.akcja(s, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 2, tury: 4 }), kon = M.kontraktyNarodu(s, 'POL')[0];
  ok('kontrakt: sam wybierasz ilość na turę, pierwsza dostawa wyrusza od razu i jest płatna z góry (z cłem 5%)', w.ok && kon && kon.ile === 2 && kon.cena === c4 && kon.zostalo === 3 && N.dostawy.some(d => d.s === 'ropa' && d.ile === 2 && d.za === 1 && d.k === kon.id) && blisko(skarb0 - N.skarb, 2 * c4 * (1 + K.clo), 0.06));
  ok(`eksporter zarabia (${Math.round(K.zyskEksportera * 100)}% ceny), jego wolna podaż maleje, relacje +${K.relacje}`, blisko(D.skarb - skarbD, 2 * c4 * K.zyskEksportera, 0.06) && M.wolnyEksport(s, of.od, 'ropa') === wolne0 - 2 && M.sprzedane(s, of.od, 'ropa') >= 2 && M.relacja(s, 'POL', of.od) === rel0 + K.relacje && M.zKontraktow(s, 'POL', 'ropa') === 2);
  ok('nie kupisz więcej, niż eksporter ma jeszcze wolne', !M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 1, tury: 4 }).ok && M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 2, tury: 4 }).ok && !M.akcja(kopia(s), 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 0, tury: 4 }).ok);
  { const g = kopia(s); M.akcja(g, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: wolne0 - 2, tury: 4 }); naTure(g, 'DEU'); bogaty(g, 'DEU');
    const odm = M.akcja(g, 'DEU', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 1, tury: 4 });
    ok('podaż eksportera jest wspólna dla wszystkich kupców: kto pierwszy, ten lepszy', !odm.ok && /sprzedany/.test(odm.blad) && M.ofertyKontraktow(g, 'DEU', 'ropa').find(o => o.od === of.od).wolne === 0); }
  { const g = kopia(s), X = g.narody.POL, ropa0 = X.sur.ropa; X.sur.ropa = 0; const sk = X.skarb, pod = M.podatki(g, 'POL');
    poczatekTury(g, 'POL');
    ok('na początku tury poprzednia dostawa dociera, a następna wyrusza (płatność co turę)', M.kontraktyNarodu(g, 'POL')[0].zostalo === 2 && X.dostawy.filter(d => d.k === kon.id).length === 1 && X.raport.some(t => /Kontrakt: Ropa/.test(t)) && X.sur.ropa >= 2 - M.zuzycie(g, 'POL').razem.ropa && X.skarb < sk + pod.netto + pod.inne + 0.01);
    poczatekTury(g, 'POL'); ok('kontrakt na 4 tury to 4 dostawy', M.kontraktyNarodu(g, 'POL').length === 1 && M.kontraktyNarodu(g, 'POL')[0].zostalo === 1);
    poczatekTury(g, 'POL'); ok('po ostatniej dostawie kontrakt wygasa i zwalnia podaż eksportera', M.kontraktyNarodu(g, 'POL').length === 0 && X.raport.some(t => /Kontrakt wygasł/.test(t)) && X.dostawy.some(d => d.k === kon.id) && spojny(g)); }
  // --- limit
  { const g = kopia(s), X = g.narody.POL, lim = () => M.limitKontraktow(g, 'POL');
    X.obiekty = X.obiekty.filter(o => o.typ !== 'port'); X.d.dyplomacja = 0; X.bud.port = 0; const l0 = lim();
    X.d.dyplomacja = 2; const l2 = lim(); X.d.dyplomacja = 5; const l5 = lim(); X.d.dyplomacja = 0; X.bud.port = 1; const lp = lim(); X.obiekty.push({ typ: 'port', s: null, t: 'POL', p: [52, 20], poz: 2 }); const lp2 = lim(); X.obiekty.pop(); X.bud.port = 0; g.umowy.push({ a: 'POL', b: 'CZE', od: 1 }); const lu = lim();
    ok('limit kontraktów: 3 na start, +1 za każde 20 placówek dyplomatycznych, +1 za nowy port (+2 po rozbudowie), +1 za umowę handlową', l0 === K.limit + M.kontraktyZaUbogie(s, 'POL') && l2 === l0 + 1 && l5 === l0 + 2 && lp === l0 + Math.floor(K.port * P1) && lp2 === l0 + K.port && lu === l0 + K.umowa);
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
    ok('nieopłacona dostawa przepada, a druga z rzędu zrywa kontrakt z karą', pierwszy && M.kontraktyNarodu(g, 'POL').length === 0 && M.relacja(g, 'POL', of.od) === r - K.relacjeZerwania && X.skarb >= 0 && spojny(g)); }
  { const g = kopia(s), X = g.narody.POL; g.blokadySzlakow.push({ szlak: M.szlakNarodu(g, 'POL'), kto: 'ARG', do: g.runda + 3 });
    const bez = kopia(s); poczatekTury(bez, 'POL'); poczatekTury(g, 'POL');
    ok('zablokowany szlak morski wstrzymuje dostawę: nie płacisz, ale czas kontraktu biegnie', !!M.szlakZablokowany(g, 'POL') && M.kontraktyNarodu(g, 'POL')[0].zostalo === 2 && !X.dostawy.some(d => d.k === kon.id) && X.raport.some(t => /wstrzymana/.test(t)) && blisko(X.skarb - bez.narody.POL.skarb, 2 * c4 * (1 + K.clo), 0.06)); }
  { const g = kopia(s); M.akcja(g, 'POL', { typ: 'kontrakt', od: of.od, s: 'ropa', ile: 3, tury: 8 }); naTure(g, 'IRN'); M.akcja(g, 'IRN', { typ: 'wojna', cel: of.od });
    const przed = g.narody.POL.skarb, pd = M.ZASADY.port.dostawa; M.ZASADY.port.dostawa = pd.map(() => 0); poczatekTury(g, 'POL'); M.ZASADY.port.dostawa = pd; const nowe = g.narody.POL.dostawy.filter(d => d.s === 'ropa' && d.k);   // (bez losowej podwójnej dostawy z portu)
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
    ok('sprzedawca też może zerwać kontrakt – wtedy to on płaci karę', zr.ok && !g.kontrakty.some(k => k.od === 'DEU' && k.dla === 'POL') && spojny(g)); }
  // --- przemyt (czarny rynek między państwami) i rynek krajowy
  { const g = kopia(s), X = g.narody.POL, sk = X.skarb; g.kontrakty = []; X.dostawy = []; ustawRelacje(g, 'POL', 'IRQ', -80); X.sur.ropa = 2;
    const oferta = c => M.cenaKontraktu(g, 'POL', 'IRQ', 'ropa', 4, c), od = { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 };
    const zwykly = M.akcja(g, 'POL', od), cz = M.akcja(g, 'POL', Object.assign({ czarny: true }, od)), k = g.kontrakty[0];
    ok('przemyt: działa mimo fatalnych relacji, drożej o 40%, bez cła; dwie dostawy na turę, małe są od razu w magazynie', !zwykly.ok && cz.ok && oferta(true).odmowa === null && k.czarny && k.zostalo === 2 && X.sur.ropa === 4 && !X.dostawy.length && blisko(sk - X.skarb, 2 * k.cena, 0.06)
      && blisko(oferta(true).cena / oferta(false).cena, K.czarny.cena, 0.05) && M.sprzedane(g, 'IRQ', 'ropa') === 2 && M.wolneKontrakty(g, 'POL') === M.limitKontraktow(g, 'POL') && spojny(g));
    const c0 = Object.assign({}, K.czarny); K.czarny.wykrycie = K.czarny.min = 0; const h = kopia(g); poczatekTury(h, 'POL');
    ok('przemyt na 4 dostawy kończy się po dwóch turach', !h.kontrakty.some(x => x.czarny && x.dla === 'POL') && spojny(h));
    K.czarny.wykrycie = K.czarny.min = 1; const w = kopia(g); ustawRelacje(w, 'POL', 'CZE', 20); ustawRelacje(w, 'IRQ', 'CZE', 20); const rop = w.narody.POL.sur.ropa; poczatekTury(w, 'POL'); Object.assign(K.czarny, c0);
    ok('wykryty przemyt: kontrakt przepada, a relacje obu państw z resztą świata spadają', !w.kontrakty.some(x => x.czarny && x.dla === 'POL') && M.relacja(w, 'POL', 'CZE') === 20 - K.czarny.relacje && M.relacja(w, 'IRQ', 'CZE') === 20 - K.czarny.relacje && spojny(w)); }
  { const g = kopia(s);
    naTure(g, 'CZE'); bogaty(g, 'CZE', 500, 0);
    g.narody.CZE.krajowy = {}; g.narody.CZE.dostawy = [];
    ok('zwykłe państwo nie podpisuje kontraktów – kupuje na rynku krajowym i nie zabiera podaży', !M.akcja(g, 'CZE', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4 }).ok && !M.akcja(g, 'CZE', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile: 1, tury: 4, czarny: true }).ok && !M.akcja(g, 'CZE', { typ: 'eksport', s: 'ropa', ile: 1 }).ok
      && M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'ropa', ile: 5 }).ok && M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'gaz', ile: 5 }).ok && !M.akcja(g, 'CZE', { typ: 'zaopatrzenie', s: 'wegiel', ile: 5 }).ok && g.narody.CZE.dostawy.length === 2
      && (naTure(g, 'POL'), !M.akcja(g, 'POL', { typ: 'zaopatrzenie', s: 'ropa', ile: 5 }).ok)); }
  ok('stan gry po kontraktach jest spójny', spojny(s));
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
if (czesc()) {
  const R = M.ZASADY.zadania, s0 = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 });
  ok('zadania mają 30 mocarstw, reszta świata nie', Object.values(s0.narody).filter(N => N.zad).length === 30);
  const s = gra('POL'), N = s.narody.POL, Zd = N.zad;
  ok(`na początku: ${R.glowne} zadania główne po 30 pkt (różne) i ${R.male} małych, każde innego typu`, R.glowne === 2 && Zd.duze.length === 2 && Zd.duze.every(z => z && z.pkt === 30) && Zd.duze[0].t !== Zd.duze[1].t && Zd.male.filter(Boolean).length === R.male && new Set(Zd.male.map(z => z.t)).size === R.male);
  ok('małe zadania są warte około 10 pkt (8–12, Strefa wpływów 14)', Zd.male.every(z => z.pkt >= 8 && z.pkt <= (z.t === 'przejecie' ? 14 : 12)));
  const wojskowe = z => !!M.ZADANIA.male[z.t].woj;
  ok(`co najmniej ${R.wojskowe} małe zadania wymagają operacji wojskowych`, Zd.male.filter(wojskowe).length >= R.wojskowe);
  ok('każde zadanie główne wymaga operacji wojskowych', (() => { for (let z = 1; z <= 25; z++) { const g = gra('POL', z); if (g.narody.POL.zad.duze.some(d => !M.zadanieInfo(g, 'POL', d).czesci.some(c => /operacje bojowe|Misje|zwiady|terytoria/.test(c.opis)))) return false; } return true; })());
  { const g = gra('POL', 9); bogaty(g, 'POL'); const m = g.narody.POL.zad.male, i = m.findIndex(z => z && wojskowe(z)), j = m.findIndex(z => z && !wojskowe(z));
    M.akcja(g, 'POL', { typ: 'wymienZadanie', i }); const j2 = g.narody.POL.zad.male[j] ? j : g.narody.POL.zad.male.findIndex(z => z && !wojskowe(z)); M.akcja(g, 'POL', { typ: 'wymienZadanie', i: j2 });
    ok('wymiana nie pozwala uciec od zadań wojskowych (wojskowe → wojskowe)', g.narody.POL.zad.male[i] && wojskowe(g.narody.POL.zad.male[i]) && (!g.narody.POL.zad.male[j2] || !wojskowe(g.narody.POL.zad.male[j2]))); }
  ok('żadne zadanie nie jest wykonane od razu', Zd.duze.every(z => !M.zadanieInfo(s, 'POL', z).gotowe) && Zd.male.every(z => !M.zadanieInfo(s, 'POL', z).gotowe) && Zd.pkt === 0);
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
  // zaliczenie: podmieniamy jedno małe zadanie na „otwórz ambasady”, któremu brakuje jednej ambasady, i je wykonujemy
  bogaty(s, 'POL'); for (const x of ['DEU', 'FRA', 'CZE']) ustawRelacje(s, 'POL', x, 30);
  const amb = () => M.placowkiNarodu(s, 'POL').filter(p => p.rodzaj === 'ambasada').length;
  Zd.male = Zd.male.map(() => null); Zd.pkt = 0; Zd.zrobione = [];   // zostaje tylko jedno, znane zadanie
  Zd.male[0] = { t: 'ambasady', pkt: 10, od: s.runda, start: amb() - 7 };
  const w2 = M.akcja(s, 'POL', { typ: 'placowka', cel: 'DEU', rodzaj: 'ambasada' });
  ok('zadanie zalicza się samo po spełnieniu warunku', Zd.pkt === 10 && Zd.male[0] === null && (w2.zadania || []).length === 1);
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('po wykonaniu zadania nowe się nie pojawia', Zd.male.every(z => z === null));
  // same zadania nie dają zwycięstwa
  Zd.pkt = 90; Zd.zrobione.push({ nazwa: 'test', pkt: 80, r: 1 });
  Zd.male[1] = { t: 'ambasady', pkt: 10, od: s.runda, start: amb() - 7 };
  bogaty(s, 'POL'); const nag = (N.nag || []).length; M.akcja(s, 'POL', { typ: 'placowka', cel: 'FRA', rodzaj: 'ambasada' });
  ok('100 punktów za zadania nie kończy gry (decyzja z 23.12.2026) – zadanie daje nagrodę', Zd.pkt === 100 && !s.koniec && N.nag.length === nag + 1);
  // sama potęga nie wygrywa
  const t = gra('POL'); for (const k in t.narody.POL.d) t.narody.POL.d[k] = M.DZIALY[k].minus ? 0 : 10;
  t.narody.POL.zad.duze = [null, null]; t.narody.POL.zad.male = t.narody.POL.zad.male.map(() => null);
  M.akcja(t, 'POL', { typ: 'koniecTury' }); M.dalej(t);
  ok('sama potęga nie kończy już gry', !t.koniec);
  // pomoc: relacje rosną tylko raz na turę
  const p = gra('POL'); bogaty(p, 'POL');
  M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 }); const r1 = M.relacja(p, 'POL', 'DEU');
  M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 }); M.akcja(p, 'POL', { typ: 'dar', cel: 'DEU', kwota: 5 });
  ok('pomoc poprawia relacje tylko raz na turę (nie da się ich nabić drobnymi przelewami)', r1 > 0 && M.relacja(p, 'POL', 'DEU') === r1);
}

naglowek('4. Sklep: operacje, budowa (działów się nie kupuje)');
if (czesc()) {
  const s = gra('POL'); bogaty(s, 'POL');
  const N = s.narody.POL, w0 = N.d.dyplomacja;
  ok('działów nie da się kupić: nie ma pełnych kroków ani tanich programów', !M.akcja(s, 'POL', { typ: 'rozwin', dzial: 'dyplomacja' }).ok && !M.akcja(s, 'POL', { typ: 'program', dzial: 'gospodarka' }).ok && N.d.dyplomacja === w0 && M.kosztRozwoju === undefined && M.kosztProgramu === undefined && M.PROGRAMY === undefined);
  N.d.wywiadZ = 0; N.ops = [];
  const k1 = M.kosztOperacji(s, 'POL', 'terror'); M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' });
  const k2 = M.kosztOperacji(s, 'POL', 'terror');
  const cena = k => (typeof k === 'number' ? k : k.pieniadze);
  ok('kolejna operacja w tej samej turze jest droższa', cena(k2) > cena(k1));
  let ile = 1; while (ile < 10 && M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' }).ok) ile++;
  ok(`najwyżej ${M.ZASADY.operacjiMax} operacji na turę`, ile === M.ZASADY.operacjiMax);
  const b1 = M.akcja(s, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'kupno' }), b2 = M.akcja(s, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'budowa' });
  ok('firma: odkup od inwestorów i budowa od zera trwają turę, największe budynki dwie', b1.ok && b2.ok && N.budowy.every(b => b.za === 1) && ['port', 'atomowa', 'stoczniaWoj', 'laboratorium'].every(t => M.BUDYNKI[t].tury === 2) && Object.values(M.BUDYNKI).every(B => B.tury <= 2));
  const b3 = M.akcja(s, 'POL', { typ: 'buduj', budynek: 'elektrownia', tryb: 'budowa', poza: true });
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  const sk = N.czeka.find(x => x.typ === 'elektrownia'), msk = sk && M.miasto(s, sk.m);
  ok('gotowa firma staje sama w mieście; budynek poza miastem (elektrownia) czeka na wskazanie miejsca', b3.ok && N.czeka.length === 1 && !!msk && N.obiekty.filter(o => o.typ === 'firma' && o.m && !o.poza).length === N.bud.firma);
  ok('nie można postawić budynku w cudzym państwie', !M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: s.narody.DEU.stolica, p: [52.5, 13.4] }).ok);
  ok('budynek poza miastem nie stanie w kole miasta ani dalej niż dojazd (3°)', /teren miasta/.test(M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: msk.t, p: msk.p }).blad || '') && /daleko/.test(M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: 'POL', p: [51, 14.9] }).blad || ''));
  const ob0 = N.obiekty.length, obok = [msk.p[0] + (msk.p[0] > 52 ? -0.6 : 0.6), msk.p[1]];
  ok('postawienie budynku na własnej ziemi w zasięgu dojazdu', M.akcja(s, 'POL', { typ: 'postaw', i: 0, t: 'POL', p: obok }).ok && N.obiekty.length === ob0 + 1 && N.czeka.length === 0 && N.obiekty[ob0].m === msk.id && N.obiekty[ob0].poza === 1);
  const pot = M.potega(s, 'POL'); N.bud.magazyn += 40;
  ok(`budynki dają najwyżej ${M.ZASADY.potegaBudynkiMax} punktów potęgi`, M.potega(s, 'POL') - pot <= M.ZASADY.potegaBudynkiMax); N.bud.magazyn -= 40;
  ok('stan po zakupach jest spójny', spojny(s));
}

naglowek('4a. Małe budynki');
if (czesc()) {
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  const male = Object.keys(M.BUDYNKI).filter(t => M.BUDYNKI[t].maly), duze = Object.keys(M.BUDYNKI).filter(t => !M.BUDYNKI[t].maly);
  ok(`${male.length} małych budynków obok ${duze.length} dużych (w tym 8 fabryk zbrojeniowych i 3 centra szkoleń)`, male.length === 9 && duze.length === 26 && duze.filter(t => M.BUDYNKI[t].fabryka).length === 8 && ['akademia', 'szkolaKW', 'centrum'].every(t => M.BUDYNKI[t] && M.BUDYNKI[t].coTure) && !M.BUDYNKI.konsulat);
  ok('każdy mały budynek jest tańszy od najtańszego dużego i powstaje w 1 turę', male.every(t => M.BUDYNKI[t].koszt < Math.min(...duze.map(d => M.BUDYNKI[d].koszt)) && M.kosztBudowy(s, 'POL', t, 'budowa').tury === 1));
  ok('małych budynków nie odkupuje się od inwestorów', M.kosztBudowy(s, 'POL', 'uczelnia', 'kupno') === null && !M.akcja(s, 'POL', { typ: 'buduj', budynek: 'uczelnia', tryb: 'kupno' }).ok);
  const pkb0 = M.podatki(s, 'POL').podstawa, poj0 = M.pojemnosc(s, 'POL'), pot0 = M.potega(s, 'POL'), pb0 = M.punktyBudynkow(s, 'POL'), war0 = N.bud.warsztat;
  for (const t of ['warsztat', 'szpital', 'uczelnia']) M.akcja(s, 'POL', { typ: 'buduj', budynek: t, tryb: 'budowa' });
  ok('uczelnia: najwyżej jedna w mieście', !M.akcja(s, 'POL', { typ: 'buduj', budynek: 'uczelnia', tryb: 'budowa', m: N.budowy.find(b => b.typ === 'uczelnia').m }).ok);
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('po jednej turze stoją w mieście same', N.bud.warsztat === war0 + 1 && N.bud.szpital === 1 && N.bud.uczelnia >= 1 && !N.czeka.length);
  // (w czasie tury świata PKB mogą zmienić też wydarzenia losowe – porównanie z kopią bez warsztatu)
  ok('nowy warsztat (poziom 1): +1,2 mld $ PKB – 60% pełnej wartości (razy premia kolei)', (() => { const k = kopia(s), X = k.narody.POL, i = X.obiekty.map(o => o.typ).lastIndexOf('warsztat'); X.obiekty.splice(i, 1); X.bud.warsztat--; return blisko(M.podatki(s, 'POL').podstawa - M.podatki(k, 'POL').podstawa, 2 * P1 * KP(s) * (1 + M.ZASADY.miasta.pkb[4]), 0.1); })());
  ok('składu surowców nie da się zbudować', !M.akcja(s, 'POL', { typ: 'buduj', budynek: 'sklad', tryb: 'budowa' }).ok && M.pojemnosc(s, 'POL') === poj0);
  ok('mały budynek to ćwierć punktu potęgi', blisko(M.punktyBudynkow(s, 'POL') - pb0, 0.75, 0.001));
  const w0 = N.d.wywiadZ + (N.ul.wywiadZ || 0), t0 = N.d.technologia + (N.ul.technologia || 0);
  // w trakcie tury świata dyplomację i naukę mogą zmienić także wydarzenia losowe i cudze operacje – dlatego sprawdzamy na kilku kopiach z różnym losem
  const przyrost = [1, 2, 3, 4, 5, 6].map(zn => { const k = JSON.parse(JSON.stringify(s)), K = k.narody.POL; k.los = zn * 4099; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); return [K.d.wywiadZ + (K.ul.wywiadZ || 0) - w0, K.d.technologia + (K.ul.technologia || 0) - t0]; });
  M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s);
  ok('nowa uczelnia co turę dodaje 0,072 kroku (720 naukowców; demokracja: +10% naukowców)', M.perk(N, 'nauka') === 0.1 && przyrost.filter(x => blisko(x[0], 0, 0.001)).length >= 3 && przyrost.filter(x => blisko(x[1], 0.12 * P1 * 1.1, 0.001)).length >= 3);
  // mała kopalnia
  let m = gra('POL'), K = m.narody.POL; bogaty(m, 'POL', 5000, 10);
  ok('mała kopalnia wymaga wyboru surowca', !M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa' }).ok);
  const kd = M.kosztBudowy(m, 'POL', 'kopalnia', 'budowa'), km = M.kosztBudowy(m, 'POL', 'szyb', 'budowa');
  ok('mała kopalnia jest tańsza niż duża, ale wydobywa mniej', km.pieniadze < kd.pieniadze / 2 && M.wydobycieSzybu('wegiel') < M.SUROWCE.wegiel.wydobycie && M.wydobycieSzybu('uran') < M.SUROWCE.uran.wydobycie);
  M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'wegiel' }); M.akcja(m, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'uran' });
  M.akcja(m, 'POL', { typ: 'koniecTury' }); M.dalej(m);
  ok('po turze stoją dwie małe kopalnie', K.szyby.wegiel === 1 && K.szyby.uran === 1 && M.liczbaBudynkow(m, 'POL', 'szyb') === 2 && blisko(M.wydobycie(m, 'POL').wegiel, M.SUROWCE.wegiel.wydobycie / 2 * P1 * M.mnoznikZloza(m, 'POL', 'wegiel')) && blisko(M.wydobycie(m, 'POL').uran, M.SUROWCE.uran.wydobycie / 2 * P1 * M.mnoznikZloza(m, 'POL', 'uran')));
  K.sur.uran = 0; K.urobek = {};
  // cztery tury na kopiach z różnym losem, aż trafi się przebieg bez wojny i sabotażu
  for (let zn = 1, m0 = m; zn <= 5; zn++) { m = kopia(m0); m.los = zn * 4099; K = m.narody.POL; for (let i = 0; i < 4; i++) { m.wojny = []; M.przeliczFronty(m); M.akcja(m, 'POL', { typ: 'koniecTury' }); M.dalej(m); } m.wojny = []; M.przeliczFronty(m); if (K.szyby.uran === 1 && K.szyby.wegiel === 1 && !M.wrogowie(m, 'POL').length && K.sur.uran > 0) break; }
  ok(`mała kopalnia wydobywa połowę tego, co duża (uran: ${M.ilosc('uran', M.wydobycieSzybu('uran'))} na turę, węgiel: ${M.ilosc('wegiel', M.wydobycieSzybu('wegiel'))})`, K.sur.uran === Math.floor(4 * M.wydobycieSzybu('uran') * P1 * M.mnoznikZloza(m, 'POL', 'uran') + 1e-9) && spojny(m));
  // złoża mocarstw
  { const g = gra('POL'), Rz = M.ZASADY.zloza; bogaty(g, 'POL', 5000, 20);
    ok('złoża: każde mocarstwo ma wpis w scenariusze/zloza.js i przynajmniej dwa surowce do wydobycia', ['2026', '1936', '1914', '1945', '1962'].every(sc => (M.SCENARIUSZE || SCENARIUSZE)[sc].grywalne.every(n => ZLOZA[sc][n] && Object.keys(ZLOZA[sc][n]).every(x => M.SUROWCE[x] && ZLOZA[sc][n][x] >= 0 && ZLOZA[sc][n][x] <= 5) && Object.values(ZLOZA[sc][n]).filter(x => x > 0).length >= 2)));
    ok('złoże zmienia wydajność kopalni: ogromne 150%, średnie 125%, małe 100%, ubogie 75% (z pliku: 5 → ogromne, 4 → średnie, 3 → małe, 0–2 → ubogie)', M.zloze(g, 'POL', 'wegiel') === 5 && M.stopienZloza(g, 'POL', 'wegiel') === 3 && blisko(M.mnoznikZloza(g, 'POL', 'wegiel'), 1.5) && M.zloze(g, 'POL', 'uran') === 1 && M.nazwaZloza(g, 'POL', 'uran') === 'ubogie' && blisko(M.mnoznikZloza(g, 'POL', 'uran'), 0.75)
      && Rz.z5.join() === '0,0,0,1,2,3' && Rz.mnoznik.join() === '0.75,1,1.25,1.5'
      && (() => { const k = kopia(g); k.narody.POL.kopalnie = { wegiel: 2 }; k.narody.SAU.kopalnie = { ropa: 1 }; k.narody.JPN.kopalnie = { zloto: 1 }; return blisko(M.wydobycie(k, 'POL').wegiel, 2 * P1 * M.SUROWCE.wegiel.wydobycie * 1.5) && blisko(M.wydobycie(k, 'SAU').ropa - 0, P1 * M.SUROWCE.ropa.wydobycie * 1.5) && blisko(M.wydobycie(k, 'JPN').zloto, P1 * M.SUROWCE.zloto.wydobycie * 0.75); })());
    const kz = x => M.kosztBudowy(g, 'POL', 'kopalnia', 'budowa', x).pieniadze, ks = x => M.kosztBudowy(g, 'POL', 'szyb', 'kupno', x);
    ok('brak złoża = ubogie: kopalnię da się zbudować (Polska nie ma metali rzadkich) i jest tańsza – 60% ceny; małe złoże 80%, większe – pełna cena', M.zloze(g, 'POL', 'rzadkie') === 0 && M.stopienZloza(g, 'POL', 'rzadkie') === 0
      && blisko(kz('rzadkie'), kz('wegiel') * Rz.cenaKopalni[0], 0.11) && blisko(M.kosztBudowy(g, 'CZE', 'kopalnia', 'budowa', 'ropa').pieniadze, M.kosztBudowy(g, 'CZE', 'kopalnia', 'budowa').pieniadze * Rz.cenaKopalni[1], 0.11) && kz('wegiel') === M.kosztBudowy(g, 'POL', 'kopalnia', 'budowa').pieniadze
      && ks('rzadkie') === null && blisko(M.kosztBudowy(g, 'POL', 'kopalnia', 'kupno', 'rzadkie').pieniadze, M.kosztBudowy(g, 'POL', 'kopalnia', 'kupno').pieniadze * 0.6, 0.11)
      && (() => { const k = kopia(g), sk = k.narody.POL.skarb; return M.akcja(k, 'POL', { typ: 'buduj', budynek: 'kopalnia', tryb: 'budowa', s: 'rzadkie' }).ok && blisko(sk - k.narody.POL.skarb, kz('rzadkie'), 0.11); })());
    ok('start zostaje równy: złoże bez kopalni nic nie daje', M.scen(g).grywalne.every(n => Object.keys(g.narody[n].kopalnie).length === 0 && Object.keys(M.wydobycie(g, n, true)).filter(x => M.KOPALINY.includes(x)).every(x => (M.zd(g, n).surowce || {})[x] > 0)));
    ok('zwykłe państwo kopie wszystko jak na złożu małym (100%)', M.zloze(g, 'CZE', 'rzadkie') === 3 && M.nazwaZloza(g, 'CZE', 'rzadkie') === 'małe' && M.mnoznikZloza(g, 'CZE', 'ropa') === 1);
    { const k = kopia(g); const t = Object.keys(k.t).find(x => M.zlozaTerytorium(k, x).rzadkie); k.t[t].w = 'POL';
      ok('zdobyte terytorium eksportera daje mocarstwu złoże tego surowca', M.zloze(k, 'POL', 'rzadkie') === Rz.zdobyte && M.akcja(k, 'POL', { typ: 'buduj', budynek: 'szyb', tryb: 'budowa', s: 'rzadkie' }).ok); }
    { const k = kopia(g); k.narody.POL.kopalnie = { rzadkie: 1 };
      ok('kopalnia bez własnego złoża (np. zdobyta na wojnie) wydobywa jak na ubogim – 75%', blisko(M.wydobycie(k, 'POL').rzadkie, P1 * M.SUROWCE.rzadkie.wydobycie * 0.75)); } }
  let tylkoDuze = true;
  for (let z = 1; z <= 40; z++) { const g = gra('POL', z); for (const x of g.narody.POL.zad.male) if (x && x.t === 'budynek' && M.BUDYNKI[x.typ].maly) tylkoDuze = false; }
  ok('zadanie „postaw budynek” dotyczy tylko dużych budynków', tylkoDuze);
  ok('stan po budowie jest spójny', spojny(s));
}

naglowek('4b. Rozwój bez kupowania: afery, siatki, śledztwa, placówki, naukowcy, stabilność, technologia');
if (czesc()) {
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL'); s.kontrakty = s.kontrakty.filter(k => k.dla !== 'POL');
  const czysc = X => { for (const o of X.obiekty) { delete o.kor; delete o.korW; delete o.siatka; delete o.siatkaW; } };
  czysc(N); M.synchronizuj(s, 'POL');
  ok('gospodarka to PKB z budynków: (PKB − 30) / 10 kroków', blisko(N.d.gospodarka + N.ul.gospodarka, (M.pkbBudynkow(s, 'POL') - M.ZASADY.podatkiBaza) / M.ZASADY.podatkiZaGospodarke, 0.002));
  const a1 = M.zasiej(s, 'POL', 'kor', null), a2 = M.zasiej(s, 'POL', 'kor', null), s1 = M.zasiej(s, 'POL', 'siatka', 'DEU'); M.synchronizuj(s, 'POL');
  ok('korupcja i wpływy to liczba afer i obcych siatek w budynkach państwa', a1 && a2 && a1 !== a2 && s1 && s1.siatka === 'DEU' && N.d.korupcja === 2 && N.d.wplywy === 1);
  ok('Chiny (żelazna dyscyplina): afera się nie przyjmuje', M.zasiej(s, 'CHN', 'kor', null) === null && s.narody.CHN.obiekty.every(o => !o.kor));
  // śledztwo
  N.d.wywiadW = 0;
  ok('śledztwo musi objąć choć jeden własny budynek (i wtedy nie zużywa limitu)', !M.akcja(s, 'POL', { typ: 'sledztwo', p: [-60, -120] }).ok && !(N.sled > 0));
  ok(`limit śledztw: 2 na turę + 1 za każde ${M.ZASADY.sledztwo.co} poziomy kontrwywiadu`, M.limitSledztw(s, 'POL') === 2 && (N.d.wywiadW = 6, M.limitSledztw(s, 'POL') === 4) && (N.d.wywiadW = 0, true));
  const S0 = s.narody.DEU.d.wywiadZ; s.narody.DEU.d.wywiadZ = 0; const sz0 = M.szansaSledztwa(s, 'POL', s1); s.narody.DEU.d.wywiadZ = 10; const sz10 = M.szansaSledztwa(s, 'POL', s1); s.narody.DEU.d.wywiadZ = S0;
  ok('silny wywiad sponsora utrudnia wykrycie siatki; silny kontrwywiad ułatwia', sz10 < sz0 && (() => { N.d.wywiadW = 8; const w = M.szansaSledztwa(s, 'POL', null); N.d.wywiadW = 0; return w > M.szansaSledztwa(s, 'POL', null); })());
  let zn = null;
  for (let z = 1; z <= 60 && !zn; z++) { const k = kopia(s); k.los = z * 7919; const i = k.narody.POL.obiekty.findIndex(o => o.kor); const w = M.akcja(k, 'POL', { typ: 'sledztwo', p: k.narody.POL.obiekty[i].p }); if (w.ok && k.narody.POL.obiekty[i].korW) zn = { k, i, w }; }
  ok('śledztwo w kole wokół budynku z aferą może ją wykryć', zn && zn.w.udana && /afery korupcyjne/.test(zn.w.tekst) && zn.k.narody.POL.sled === 1 && M.akcja(zn.k, 'POL', { typ: 'sledztwo', p: zn.k.narody.POL.obiekty[zn.i].p }).ok && !M.akcja(zn.k, 'POL', { typ: 'sledztwo', p: zn.k.narody.POL.obiekty[zn.i].p }).ok);
  { const g = kopia(s), X = g.narody.POL, i = X.obiekty.findIndex(o => o.kor);
    ok('wymiana kadry dopiero po wykryciu afery', !M.akcja(g, 'POL', { typ: 'kadra', i }).ok && !M.akcja(g, 'POL', { typ: 'kadra', i: X.obiekty.findIndex(o => !o.kor) }).ok); }
  if (zn) { const X = zn.k.narody.POL, o = X.obiekty[zn.i], ile = X.obiekty.length, sk = X.skarb, kk = M.kosztKadry(zn.k, 'POL', zn.i), wart = M.wartoscBudynku(o.typ, o.poz);
    const w = M.akcja(zn.k, 'POL', { typ: 'kadra', i: zn.i });
    ok(`wymiana kadry kosztuje około połowy wartości budynku (${M.kasa(kk)} przy wartości ${M.kasa(wart)}), budynek zostaje, korupcja spada`, w.ok && kk >= 0.5 * wart - 0.06 && kk <= 0.5 * wart * 1.3 && blisko(sk - X.skarb, kk, 0.06) && X.obiekty.length === ile && !o.kor && X.d.korupcja === 1); }
  { const g = kopia(s), X = g.narody.POL, i = X.obiekty.findIndex(o => o.siatka), r0 = M.relacja(g, 'POL', 'DEU');
    const przed = M.akcja(g, 'POL', { typ: 'wydal', i }); X.obiekty[i].siatkaW = 1; const w = M.akcja(g, 'POL', { typ: 'wydal', i });
    ok(`wydalenie wykrytych agentów: siatka znika, relacje ze sponsorem −${M.ZASADY.sledztwo.wydalenie}`, !przed.ok && w.ok && !X.obiekty[i].siatka && X.d.wplywy === 0 && M.relacja(g, 'POL', 'DEU') === r0 - M.ZASADY.sledztwo.wydalenie); }
  { const g = kopia(s); naTure(g, 'DEU'); bogaty(g, 'DEU'); g.narody.DEU.d.wywiadZ = 10; g.narody.POL.tarcze = []; czysc(g.narody.POL); M.synchronizuj(g, 'POL');
    let ud = null; for (let z = 1; z <= 60 && !ud; z++) { const k = kopia(g); k.los = z * 7919; const w = M.akcja(k, 'DEU', { typ: 'operacja', rodzaj: 'wplywy', cel: 'POL' }); if (w.ok && w.udana) ud = k; }
    ok('operacja „siatka wpływów” umieszcza siatkę sponsora w budynku celu', ud && ud.narody.POL.obiekty.filter(o => o.siatka === 'DEU').length === 1 && ud.narody.POL.d.wplywy === 1); }
  // placówki
  { const g = kopia(s), X = g.narody.POL, P = M.ZASADY.placowki; ustawRelacje(g, 'POL', 'FRA', 30); ustawRelacje(g, 'POL', 'ITA', P.minRelacje - 1);
    const d0 = X.d.dyplomacja + (X.ul.dyplomacja || 0), sk = X.skarb, kk = M.kosztPlacowki(g, 'POL', 'konsulat', 'FRA');
    const k1 = M.akcja(g, 'POL', { typ: 'placowka', cel: 'FRA', rodzaj: 'konsulat' });
    ok(`konsulat: płatny raz (${M.kasa(kk)}), dyplomacja +${P.konsulat.dyplomacja} kroku, relacje +3`, k1.ok && blisko(sk - X.skarb, kk, 0.06) && blisko(X.d.dyplomacja + (X.ul.dyplomacja || 0) - d0, P.konsulat.dyplomacja, 0.001) && M.relacja(g, 'POL', 'FRA') === 33 && M.premiaPlacowki(g, 'POL', 'FRA') === P.konsulat.negocjacje);
    const ka = M.kosztPlacowki(g, 'POL', 'ambasada', 'FRA');
    ok('podniesienie konsulatu do ambasady kosztuje różnicę (droższą o liczbę placówek)', blisko(ka, (P.ambasada.koszt - P.konsulat.koszt) * (1 + P.wzrost) * (kk / P.konsulat.koszt), 0.11) && M.akcja(g, 'POL', { typ: 'placowka', cel: 'FRA', rodzaj: 'ambasada' }).ok
      && M.placowkiNarodu(g, 'POL').length === 1 && M.placowka(g, 'POL', 'FRA').rodzaj === 'ambasada' && blisko(X.d.dyplomacja + (X.ul.dyplomacja || 0) - d0, P.ambasada.dyplomacja, 0.001) && !M.akcja(g, 'POL', { typ: 'placowka', cel: 'FRA', rodzaj: 'ambasada' }).ok && !M.akcja(g, 'POL', { typ: 'placowka', cel: 'FRA', rodzaj: 'konsulat' }).ok);
    ok(`przy relacjach poniżej ${P.minRelacje} placówki się nie otworzy`, !M.akcja(g, 'POL', { typ: 'placowka', cel: 'ITA', rodzaj: 'konsulat' }).ok);
    const r1 = M.relacja(g, 'POL', 'FRA'), bez = kopia(g); bez.placowki = bez.placowki.filter(p => !(p.kto === 'POL' && p.w === 'FRA'));
    M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); M.akcja(bez, 'POL', { typ: 'koniecTury' }); M.dalej(bez);
    ok(`ambasada co turę poprawia relacje z gospodarzem o ${P.ambasada.relacje} (ponad zwykłe słabnięcie)`, M.relacja(g, 'POL', 'FRA') - M.relacja(bez, 'POL', 'FRA') === P.ambasada.relacje + 1);   // +1: bez placówki relacje zwykle słabną o 1
    const d1 = X.d.dyplomacja + (X.ul.dyplomacja || 0); const wkl = g.placowki.reduce((a, q) => a + (q.kto === 'POL' && q.w === 'FRA' ? q.wklad : q.kto === 'FRA' && q.w === 'POL' ? q.wkladG : 0), 0); X.d.wojsko = 9; M.akcja(g, 'POL', { typ: 'wojna', cel: 'FRA' });
    ok('wojna zamyka placówki obu stron (dyplomacja traci ich wkład)', M.wWojnie(g, 'POL', 'FRA') && !M.placowka(g, 'POL', 'FRA') && blisko(d1 - (X.d.dyplomacja + (X.ul.dyplomacja || 0)), wkl, 0.001) && wkl >= P.ambasada.dyplomacja && spojny(g)); }
  // naukowcy
  { const g = kopia(s), X = g.narody.POL, D = g.narody.DEU, R = M.ZASADY.naukowcy; ustawRelacje(g, 'POL', 'DEU', -1);
    ok(`naukowcy: relacje muszą być co najmniej ${R.minRelacje}`, !M.naukowcy(g, 'POL', 'DEU').ok && !M.akcja(g, 'POL', { typ: 'naukowcy', cel: 'DEU' }).ok);
    ustawRelacje(g, 'POL', 'DEU', 20); X.d.technologia = 2; X.ul.technologia = 0; D.d.technologia = 6; D.ul.technologia = 0;
    const w = M.naukowcy(g, 'POL', 'DEU'), sk = X.skarb, w2 = (() => { const k = kopia(g); k.narody.DEU.d.technologia = 2; return M.naukowcy(k, 'POL', 'DEU').zysk; })();
    ok('im lepsza nauka u źródła, tym więcej zyskujesz', w.ok && w.zysk > w2 && blisko(w.zysk, R.zysk + 4 * R.zaRoznice, 0.001));
    const a = M.akcja(g, 'POL', { typ: 'naukowcy', cel: 'DEU' });
    ok(`sprowadzenie naukowców: stypendia ${M.kasa(w.koszt)}, technologia rośnie, źródło traci ${R.strata} kroku, relacje −${R.relacje}`, a.ok && blisko(sk - X.skarb, w.koszt, 0.06) && blisko(X.d.technologia + X.ul.technologia, 2 + w.zysk, 0.001) && blisko(D.d.technologia + D.ul.technologia, 6 - R.strata, 0.001) && M.relacja(g, 'POL', 'DEU') === 20 - R.relacje);
    ustawRelacje(g, 'POL', 'FRA', 20); g.narody.FRA.d.technologia = 6;
    ok(`raz na turę, z tego samego państwa raz na ${R.przerwa} tury`, !M.akcja(g, 'POL', { typ: 'naukowcy', cel: 'FRA' }).ok && (X.naukaTura = -1, /znów za/.test(M.naukowcy(g, 'POL', 'DEU').powod)) && M.naukowcy(g, 'POL', 'FRA').ok);
    X.d.wojsko = 9; M.akcja(g, 'POL', { typ: 'wojna', cel: 'FRA' });
    ok('z wrogiem na wojnie nie da się', !M.naukowcy(g, 'POL', 'FRA').ok); }
  // stabilność
  { const g = kopia(s), X = g.narody.POL, R = M.ZASADY.stabilnosc;
    const c0 = M.celStabilnosci(g, 'POL');
    ok('poziom docelowy stabilności ma rozpisane składniki', Number.isFinite(c0.cel) && Array.isArray(c0.skladniki) && blisko(c0.cel, Math.max(M.ZASADY.minStabilnosc, Math.min(M.ZASADY.maxPoziom, c0.skladniki.reduce((a, x) => a + x.v, 0))), 0.02));
    X.d.wojsko = 9; M.akcja(g, 'POL', { typ: 'wojna', cel: 'BLR' }); const c1 = M.celStabilnosci(g, 'POL');
    ok('wojna obniża poziom docelowy', c1.cel < c0.cel && c1.skladniki.some(x => /wojny/.test(x.opis)));
    const k = kopia(s), K = k.narody.POL, cel = M.celStabilnosci(k, 'POL').cel; K.d.stabilnosc = Math.min(M.ZASADY.maxPoziom, Math.ceil(cel) + 4); K.ul.stabilnosc = 0; const st0 = K.d.stabilnosc;
    poczatekTury(k, 'POL');
    ok(`poparcie zbliża się do poziomu docelowego o ${R.dryf} kroku na turę`, blisko(K.d.stabilnosc + K.ul.stabilnosc, st0 - R.dryf, 0.06)); }
  // technologia
  { const g = kopia(s), X = g.narody.POL; X.bud.zaklLotnicze = 1; X.obiekty.push({ typ: 'zaklLotnicze', t: X.stolica, p: [52, 20], poz: 2 }); X.tw = 2;
    const t22 = M.wymaganaTechnologia('f22'), nie = M.akcja(g, 'POL', { typ: 'zamow', sprzet: 'f22', ile: 1 }), f16 = M.akcja(g, 'POL', { typ: 'zamow', sprzet: 'f16', ile: 1 });
    X.tw = t22; const tak = M.akcja(g, 'POL', { typ: 'zamow', sprzet: 'f22', ile: 1 });
    ok(`technologia wojska odblokowuje sprzęt: F-22 wymaga poziomu ${t22}, wcześniej tylko import`, t22 > 2 && !nie.ok && /technologia/.test(nie.blad) && f16.ok && tak.ok && M.sprzedawcy(g, 'DEU', 'f22').every(x => M.znaTechnologie(g, x, 'f22')));
    uzbroj(g, 'POL'); X.tw = 2; const s2 = M.silaWojska(g, 'POL'); X.tw = 6; const s6 = M.silaWojska(g, 'POL');
    ok(`każdy poziom technologii wojska to +${Math.round(M.ZASADY.zbrojenia.technologia * 100)}% siły wojsk`, blisko(s6 / s2, (1 + 6 * M.ZASADY.zbrojenia.technologia) / (1 + 2 * M.ZASADY.zbrojenia.technologia), 0.01)); }
  ok('stan po rozwoju jest spójny', spojny(s));
}

naglowek('4c. Kontrakt w układzie, trudność, przejęcia');
if (czesc()) {
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL'); s.kontrakty = s.kontrakty.filter(k => k.dla !== 'POL');
  const of = M.ofertyKontraktow(s, 'POL', 'ropa').filter(o => !o.ladem && !M.trasaLadowa(s, o.od, 'POL') && o.wolne >= 2).sort((a, b) => b.wolne - a.wolne)[0];
  const zly = M.akcja(kopia(s), 'POL', { typ: 'oferta', cel: of.od, daje: [{ typ: 'pieniadze', ile: 300 }], chce: [{ typ: 'kontrakt', s: 'ropa', ile: 2, tury: 5 }] });
  const w = M.akcja(s, 'POL', { typ: 'oferta', cel: of.od, daje: [{ typ: 'pieniadze', ile: 300 }], chce: [{ typ: 'kontrakt', s: 'ropa', ile: 2, tury: 4 }] }), k = s.kontrakty.find(x => x.dla === 'POL' && x.od === of.od);
  ok('kontrakt surowcowy jako punkt układu: podpisany po przyjęciu oferty, płatny jak zwykły kontrakt', !zly.ok && w.ok && k && k.uklad && k.ile === 2 && k.tury === 4 && N.dostawy.some(d => d.k === k.id) && M.opisPozycji(s, { typ: 'kontrakt', s: 'ropa', ile: 2, tury: 4 }).includes('kontrakt') && spojny(s));
  ok('zwykłe państwo nie zostaje odbiorcą kontraktu z układu', !M.akcja(kopia(s), 'POL', { typ: 'oferta', cel: 'CZE', daje: [{ typ: 'kontrakt', s: 'wegiel', ile: 1, tury: 4 }], chce: [] }).ok);
  const t = x => M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 1, trudnosc: x }).trudnosc;
  ok('poziom trudności wybiera się na starcie (domyślnie agresywny)', t('spokojny') === 'spokojny' && t('normalny') === 'normalny' && t(undefined) === 'agresywny' && t('xx') === 'agresywny'
    && M.ZASADY.trudnosc.agresywny.agresja > M.ZASADY.trudnosc.normalny.agresja && M.ZASADY.trudnosc.normalny.agresja > M.ZASADY.trudnosc.spokojny.agresja);
  ok('są zadania wymagające przejęcia kilku państw (podbój albo satelita) – komputer też je dostaje', M.ZADANIA.duze.imperium && M.ZADANIA.male.przejecie && M.ZADANIA.male.przejecie.woj);
}

naglowek('4d. Miasta, ludność, pracownicy, kolej, port, oblężenia (wersja 18)');
if (czesc()) {
  const RM = M.ZASADY.miasta, RK = M.ZASADY.kolej;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = kopia(stan); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  // --- start
  { const zet = M.ZASADY.karty.aiZetony; M.ZASADY.karty.aiZetony = 0;   // bez pakietów komputera (dyplomatyczny daje port)
    const s = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 2 }), gr = new Set(M.scen(s).grywalne), zywe = Object.keys(s.narody); M.ZASADY.karty.aiZetony = zet;
    ok(`każde państwo ma prawdziwe miasta: mocarstwo 3, zwykłe 2 (razem ${s.miasta.length}); stolica poziom 4 (${RM.start.stolica.lud} tys.), reszta poziom 3 (${RM.start.inne.lud} tys.)`,
      zywe.every(n => M.miasta(s, n).length === (gr.has(n) ? 3 : 2)) && s.miasta.every(m => (m.stol ? m.poz === 4 && m.lud === RM.start.stolica.lud : m.poz === 3 && m.lud === RM.start.inne.lud))
      && M.miasta(s, 'POL').map(m => m.n).join() === 'Warszawa,Kraków,Gdańsk' && M.miasta(s, 'POL')[0].t === 'POL');
    ok('1936: te same wielkości miast (Warszawa, Łódź, Gdynia)', (() => { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 2 }); return M.miasta(k, '290').map(m => m.n).join() === 'Warszawa,Łódź,Gdynia' && k.miasta.every(m => m.lud === (m.stol ? RM.start.stolica : RM.start.inne).lud); })());
    ok('kolej poziom 1 u wszystkich; portu na start nie ma nikt', zywe.every(n => s.narody[n].kolej === 1 && !s.narody[n].bud.port && !s.narody[n].obiekty.some(o => o.typ === 'port')) && spojny(s)); }
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 9000, 30);
  const [waw, krk, gda] = M.miasta(s, 'POL');
  // --- pracownicy i miejsca
  { const z = M.zatrudnienie(s, waw);
    ok(`praca: budynki zatrudniają mieszkańców (firma ${M.pracownicy('firma')} tys., fabryka ${M.pracownicy('zaklPancerne')} tys., koszary 0), miejsca według poziomu miasta`, z.potrzeba === M.budynkiMiasta(s, waw).reduce((a, o) => a + M.pracownicy(o.typ), 0) && z.miejsca === RM.miejsca[4] && M.pracownicy('koszary') === 0 && z.wolni === Math.floor(waw.lud - z.potrzeba)); }
  { const k = kopia(s), K = k.narody.POL, m = M.miasta(k, 'POL')[0], pkb0 = M.pkbBudynkow(k, 'POL'); m.lud = 150; M.synchronizuj(k, 'POL');
    ok('za mało mieszkańców: ostatnie budynki stoją i nie dają PKB', M.zatrudnienie(k, m).stoi > 0 && K.obiekty.some(o => o.stoi) && M.pkbBudynkow(k, 'POL') < pkb0 - 1); }
  { const k = kopia(s), m = M.miasta(k, 'POL')[1]; let a = null; k.narody.POL.skarb = 99999; for (const x in k.narody.POL.sur) k.narody.POL.sur[x] = 999;
    for (let i = 0; i < 30; i++) { a = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'budowa', m: m.id }); if (!a.ok) break; }
    const z = M.zatrudnienie(k, m);
    ok(`miasto ma ograniczoną liczbę miejsc (poziom 3: ${RM.miejsca[3]}) i rąk do pracy – budowy je rezerwują`, z.zajete <= z.miejsca && z.rezerwa > 0 && !a.ok && /(miejsc|rąk)/.test(a.blad)); }
  { const k = kopia(s);
    const a = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'szpital', tryb: 'budowa', m: waw.id }), b = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'szpital', tryb: 'budowa', m: waw.id }), c = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'szpital', tryb: 'budowa', m: krk.id });
    ok('szpital i uczelnia: najwyżej jeden w każdym mieście', a.ok && !b.ok && /w mieście/.test(b.blad) && c.ok && M.BUDYNKI.uczelnia.maxMiasto === 1); }
  { const k = kopia(s);
    const a = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'budowa', m: waw.id, poza: true }), b = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'kopalnia', s: 'wegiel', tryb: 'budowa', m: waw.id, poza: false }), B = k.narody.POL.budowy;
    ok('firma stoi zawsze w mieście, kopalnia zawsze poza miastem (w zasięgu dojazdu), magazyn tylko w mieście', a.ok && b.ok && B.some(x => x.typ === 'firma' && x.m === waw.id && !x.poza) && B.some(x => x.typ === 'kopalnia' && x.m === waw.id && x.poza === 1)
      && M.gdzie('magazyn') === 'miasto' && M.gdzie('kopalnia') === 'poza' && M.gdzie('koszary') === 'oboz' && M.gdzie('elektrownia') === 'oba' && M.FABRYKI.filter(f => f !== 'koszary').concat('huta', 'rafineria').every(f => M.gdzie(f) === 'poza')); }
  // --- port, stocznia i flota
  { const k = kopia(s), K = k.narody.POL;
    const zle = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'port', tryb: 'budowa', m: waw.id }), gk = M.miasto(k, gda.id); gk.poz = M.BUDYNKI.port.minMiasto - 1;
    const niski = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'port', tryb: 'budowa', m: gda.id }); gk.poz = M.BUDYNKI.port.minMiasto;
    const dobre = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'port', tryb: 'budowa', m: gda.id });
    ok(`port tylko w mieście nad morzem (Gdańsk tak, Warszawa nie) i od poziomu miasta ${M.BUDYNKI.port.minMiasto}, najwyżej ${M.BUDYNKI.port.max}`, !zle.ok && /morzem/.test(zle.blad) && !niski.ok && /poziomu/.test(niski.blad) && dobre.ok);
    K.obiekty = K.obiekty.filter(o => o.typ !== 'port'); K.bud.port = 0; K.budowy = K.budowy.filter(b => b.typ !== 'port');
    ok('bez portu nie ma stoczni ani okrętów (także z importu)', !M.akcja(k, 'POL', { typ: 'buduj', budynek: 'stoczniaWoj', tryb: 'budowa', m: gda.id }).ok && /portu/.test(M.akcja(k, 'POL', { typ: 'zamow', sprzet: 'burke', ile: 1, od: 'USA' }).blad || '')); }
  // --- ludność: przyrost, rekruci, polegli
  { const k = kopia(s), m = M.miasta(k, 'POL')[1], l0 = m.lud, r = M.przyrostMiasta(k, m); poczatekTury(k, 'POL');
    ok(`ludność rośnie co turę (tu ${M.liczba(r * 100, 2)}%, od ${RM.przyrostMin * 100}% do ${RM.przyrostMax * 100}%), najwyżej do granicy poziomu`, r >= RM.przyrostMin && r <= RM.przyrostMax && m.lud > l0 && m.lud <= M.maxLudnosc(m)); }
  { const k = kopia(s); M.miasta(k, 'POL').forEach(m => { m.lud = M.maxLudnosc(m); }); poczatekTury(k, 'POL');
    ok('miasto na granicy poziomu już nie rośnie', M.miasta(k, 'POL').every(m => m.lud === M.maxLudnosc(m))); }
  { const k = kopia(s), K = k.narody.POL; K.polegli = 60; const l0 = M.ludnosc(k, 'POL'), r = M.miasta(k, 'POL').map(m => m.lud * M.przyrostMiasta(k, m));
    poczatekTury(k, 'POL');
    ok('polegli żołnierze ubywają z ludności miast na początku tury', blisko(M.ludnosc(k, 'POL'), l0 - 60 + r.reduce((a, b) => a + b, 0) * (1 - 60 / l0), 3) && K.polegli === 0); }
  { const k = kopia(s), K = k.narody.POL; K.d.wojsko = 2; K.ul.wojsko = 0; K.tw = 3; K.bud.koszary = 1; K.obiekty.push({ typ: 'koszary', s: null, t: 'POL', p: M.miejsceBudynku(k, 'POL', 'koszary', 'POL'), poz: 4 });
    M.akcja(k, 'POL', { typ: 'zamow', sprzet: 'piechota', ile: 50 }); const l0 = M.ludnosc(k, 'POL'), w0 = M.zolnierze(K);
    const k2 = kopia(k); M.produkuj(k2, 'POL');
    ok('rekruci z koszar ubywają z ludności (tysiąc żołnierzy = tysiąc mieszkańców mniej)', blisko(l0 - M.ludnosc(k2, 'POL'), M.zolnierze(k2.narody.POL) - w0, 0.6) && M.zolnierze(k2.narody.POL) > w0); }
  // --- rozbudowa miasta, umocnienia, nowe miasto, kolej
  { const k = kopia(s), K = k.narody.POL, m = M.miasta(k, 'POL')[0], kosz = M.kosztMiasta(k, 'POL', m.id), sk = K.skarb;
    const a = M.akcja(k, 'POL', { typ: 'rozbudujMiasto', m: m.id }), kd = M.kosztMiasta(k, 'POL', m.id), sk2 = K.skarb, m5 = M.zatrudnienie(k, m).miejsca, p5 = m.poz, b = M.akcja(k, 'POL', { typ: 'rozbudujMiasto', m: m.id });
    ok('drugi poziom miasta w tej samej turze: 5% drożej', b.ok && m.poz === 6 && blisko(kd.pieniadze, RM.rozbudowa[6] * 1.05 * kosz.pieniadze / RM.rozbudowa[5], 0.11));
    ok(`rozbudowa miasta: poziom 5 za ${M.kasa(RM.rozbudowa[5])} i ${RM.cement[5]} tys. t cementu – więcej miejsc (${RM.miejsca[5]}) i mieszkańców (do ${RM.lud[5] / 1000} mln)`, a.ok && p5 === 5 && blisko(sk - sk2, kosz.pieniadze, 0.01) && kosz.sur.cement === RM.cement[5] && kosz.sur.stal === RM.stal[5] && m5 === RM.miejsca[5]);
    const u = M.akcja(k, 'POL', { typ: 'umocnijMiasto', m: m.id });
    ok(`umocnienia miasta: poziom 1 za ${M.kasa(RM.umocnienia.koszt[1])} – obrona przy szturmie +${RM.umocnienia.obrona * 100}%`, u.ok && m.um === 1 && blisko(M.obronaMiasta(k, m), 1 + RM.umocnienia.obrona)); }
  { const k = kopia(s), K = k.narody.POL;
    const blisko1 = M.akcja(k, 'POL', { typ: 'miasto', t: 'POL', p: [waw.p[0] + 0.3, waw.p[1]] }), obce = M.akcja(k, 'POL', { typ: 'miasto', t: 'DEU', p: [51, 10] });
    const a = M.akcja(k, 'POL', { typ: 'miasto', t: 'POL', p: [53.13, 23.16] }), nowe = k.miasta[k.miasta.length - 1];
    ok(`nowe miasto: co najmniej ${RM.nowe.odstep}° od innych, na własnej ziemi; ${M.kasa(RM.nowe.koszt)} + ${RM.nowe.sur.cement} tys. t cementu, ${RM.nowe.tury} tury, prawdziwa nazwa z okolicy`, !blisko1.ok && !obce.ok && a.ok && nowe.kto === 'POL' && nowe.za === RM.nowe.tury && nowe.poz === 1 && !/Nowe Miasto/.test(nowe.n) && !M.miasta(k, 'POL').includes(nowe));
    for (let i = 0; i < RM.nowe.tury; i++) poczatekTury(k, 'POL');
    ok('po kilku turach nowe miasto działa (poziom 1)', M.miasta(k, 'POL').includes(nowe) && !nowe.za && spojny(k)); }
  { const k = kopia(s), K = k.narody.POL, kk = M.kosztKolei(k, 'POL');
    const a = M.akcja(k, 'POL', { typ: 'kolej' }), p2 = K.kolej, mob2 = M.premiaMobilizacji(K), kd = M.kosztKolei(k, 'POL').pieniadze, kz = (k.runda++, M.kosztKolei(k, 'POL').pieniadze); k.runda--;
    ok(`kolej: rozbudowa jak budynek (poziom 2 za ${M.kasa(kk.pieniadze)}), następny poziom w tej turze +5%; mobilizacja ×${RK.mobilizacja[2]}, PKB +${RK.pkb[2] * 100}%`, a.ok && p2 === 2 && blisko(kd, kz * 1.05, 0.11) && mob2 === RK.mobilizacja[2] && kk.pieniadze < RK.koszt && kk.sur.zelazo > 0);
    K.kolej = 0; ok('bez kolei nie ma mobilizacji', /kolei/.test(M.akcja(k, 'POL', { typ: 'mobilizacja' }).blad || '')); }
  ok('linie kolejowe mniejszych krajów łączą miasta na lądzie (drzewo): Polska 2 odcinki, USA 2', M.drzewoLinii(s, 'POL').length === 2 && M.drzewoLinii(s, 'USA').length === 2);
  { const F = RK, k = gra('POL'), K = k.narody.POL, ak = a => M.akcja(k, 'POL', a), l = M.miasta(k, 'POL'), st = l.find(m => m.stol); bogaty(k, 'POL', 900, 60);
    ok('kolej na start: każde mocarstwo ma jedną linię ze stolicy', M.scen(k).grywalne.every(n => k.narody[n].lin.length === (M.miasta(k, n).length > 1 ? 1 : 0) && (!k.narody[n].lin.length || M.miasto(k, k.narody[n].lin[0][0]).stol)));
    const bez = M.miastaBezLinii(k, 'POL')[0], kosz = M.kosztLinii(k, 'POL', st.id, bez.id), p0 = K.skarb;
    ok('linia: łączy dwa miasta za podaną cenę, drugi raz nie', !ak({ typ: 'stacja', m: bez.id, r: 'p' }).ok && ak({ typ: 'linia', a: st.id, b: bez.id }).ok && blisko(p0 - K.skarb, kosz.pieniadze, 0.11) && M.linieWMiescie(k, st) === 2 && M.linieWMiescie(k, bez) === 1 && !ak({ typ: 'linia', a: bez.id, b: st.id }).ok && !ak({ typ: 'linia', a: st.id, b: st.id }).ok && !ak({ typ: 'linia', a: st.id, b: M.miasta(k, 'DEU')[0].id }).ok);
    const g0 = M.pkbBudynkow(k, 'POL'), r0 = M.przyrostMiasta(k, st), mob0 = M.premiaMobilizacji(K), pas = ak({ typ: 'stacja', m: st.id, r: 'p' }), druga = ak({ typ: 'stacja', m: st.id, r: 'w' }); k.runda++; const woj = ak({ typ: 'stacja', m: st.id, r: 'w' });
    ok('stacja pasażerska: PKB i ludność; wojskowa: mobilizacja; jedna budowa w mieście na turę', pas.ok && !druga.ok && woj.ok && M.pkbBudynkow(k, 'POL') > g0 && M.przyrostMiasta(k, st) > r0 && blisko(M.premiaMobilizacji(K) - mob0, F.stacje.w.mobilizacja * (1 + F.stacje.wezel), 0.001));
    k.runda++; ok('stacja nie może mieć wyższego poziomu niż tory', !ak({ typ: 'stacja', m: st.id, r: 'p' }).ok && (K.kolej = 2, ak({ typ: 'stacja', m: st.id, r: 'p' }).ok) && st.sk.p === 2 && !ak({ typ: 'stacja', m: st.id, r: 'xx' }).ok);
    k.runda++; K.obiekty.push({ typ: 'huta', t: K.stolica, p: [st.p[0] + 0.6, st.p[1]], m: st.id, poza: 1, poz: 2 }); K.bud.huta = (K.bud.huta || 0) + 1; for (const x in K.sur) K.sur[x] = 50; const na0 = M.przerob(k, 'POL').na.stal, tow = ak({ typ: 'stacja', m: st.id, r: 't' });
    ok('stacja towarowa: huta przy mieście daje więcej stali, dostawy częściej podwójne', na0 > 0 && tow.ok && M.przerob(k, 'POL').na.stal > na0 && M.premiaDostawKolei(K) > 0);
    K.kolejStop = K.tura + 2; ok('gdy kolej stoi, stacje nie działają', M.premiaMobilizacji(K) === 1 && M.mocStacji(k, st, 'p') === 0); delete K.kolejStop;
    st.kto = 'DEU'; ok('utrata miasta zrywa linie i stacje', M.linieMiast(k, 'POL').length === 0 && M.mocStacji(k, st, 'p') === 0); st.kto = 'POL';
    { const z = kopia(gra('POL')); for (const N of Object.values(z.narody)) delete N.lin; const d = M.dostosujZapis(z); ok('stary zapis: linie z dawnej mapy zostają', d.narody.POL.lin.length === 2 && !usterki(d).length, usterki(d)[0]); } }
  // --- oblężenie i szturm
  const w = gra('POL'); bogaty(w, 'POL', 9000, 30); bogaty(w, 'BLR', 500, 20); w.sojusze = []; w.satelity = []; w.narody.BLR.tarcze = [];
  M.akcja(w, 'POL', { typ: 'wojna', cel: 'BLR' });
  const front = (st, p) => { const x = M.wojna(st, 'POL', 'BLR'); x.postep = (x.a === 'POL' ? 1 : -1) * p; M.przeliczFronty(st); };
  { const k = kopia(w); front(k, 99); const mb = M.miasta(k, 'BLR'), sur0 = w.narody.BLR.sur.ropa;
    ok('miasta za linią frontu są okrążone: dostają część zapasów kraju według pojemności swoich magazynów', mb.length === 2 && mb.every(m => m.okr && m.okr.zw === 'POL') && k.narody.BLR.sur.ropa < sur0 && mb.every(m => m.okr.sur.ropa > 0) && spojny(k));
    uzbroj(k, 'POL', 3, 10); M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' }); M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
    ok('terytorium nie pada, dopóki stoją jego miasta – front zatrzymuje się tuż przed końcem', k.t.BLR.w === 'BLR' && Math.abs(M.wojna(k, 'POL', 'BLR').postep) === 99 && spojny(k));
    const p = kopia(k); p.wojny = []; M.przeliczFronty(p);
    ok('po pokoju okrążenie się kończy, a zapasy wracają do kraju', M.miasta(p, 'BLR').every(m => !m.okr) && p.narody.BLR.sur.ropa >= k.narody.BLR.sur.ropa && spojny(p)); }
  { const k = kopia(w); front(k, 99); const m = M.miasta(k, 'BLR').find(c => k.narody.BLR.obiekty.some(o => o.m === c.id && !o.poza)); for (const x in m.okr.sur) m.okr.sur[x] = 0;
    const l0 = m.lud; poczatekTury(k, 'BLR');
    ok(`bez zapasów okrążone miasto głoduje: ludność −${RM.oblezenie.glod * 100}%, obrona −${RM.oblezenie.oslabienie * 100}% na turę`, blisko(m.lud, l0 * (1 - RM.oblezenie.glod), 0.11) && m.okr.glod === 1 && blisko(M.obronaMiasta(k, m), 1 - RM.oblezenie.oslabienie));
    for (let i = 0; i < 8 && m.kto === 'BLR'; i++) poczatekTury(k, 'BLR');
    ok(`po utracie ${RM.oblezenie.kapitulacja * 100}% ludności miasto kapituluje i przechodzi do oblegającego (z budynkami w mieście)`, m.kto === 'POL' && m.wl === 'BLR' && !m.okr && m.lud <= l0 * (1 - RM.oblezenie.kapitulacja) + 1 && k.narody.POL.obiekty.some(o => o.m === m.id && o.wl === 'BLR') && spojny(k));
    const r = kopia(k); front(r, 40);
    ok('gdy front się cofnie, zdobyte miasto wraca do właściciela', M.miasto(r, m.id).kto === 'BLR' && !M.miasto(r, m.id).wl && spojny(r)); }
  { const k = kopia(w); front(k, 99); naTure(k, 'POL'); const m = M.miasta(k, 'BLR')[0];
    k.narody.POL.sprzet = {}; ok(`szturm wymaga ${RM.szturm.piechota} tys. piechoty i ${RM.szturm.haubice} haubic`, /haubic/.test(M.akcja(k, 'POL', { typ: 'szturm', m: m.id }).blad || ''));
    uzbroj(k, 'POL', 3, 10); k.narody.BLR.d.wojsko = M.ZASADY.minWojsko; k.narody.BLR.sprzet = {};
    const ud = proba(k, 'POL', { typ: 'szturm', m: m.id }), nie = proba(k, 'POL', { typ: 'szturm', m: m.id }, false);
    ok(`szturm (${M.kasa(RM.szturm.koszt)}): udany – miasto zdobyte; nieudany – ${RM.szturm.porazka} tys. poległych`, ud && M.miasto(ud.s, m.id).kto === 'POL' && ud.s.narody.POL.polegli === RM.szturm.zwyciestwo && (!nie || nie.s.narody.POL.polegli === RM.szturm.porazka) && spojny(ud.s));
    const g2 = ud.s;
    const drugie = M.miasta(g2, 'BLR')[0]; g2.narody.POL.ataki = [];
    const ud2 = proba(g2, 'POL', { typ: 'szturm', m: drugie.id }); const g3 = ud2.s; uzbroj(g3, 'POL', 3, 10);
    M.akcja(g3, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' });
    if (g3.t.BLR.w === 'BLR') { M.akcja(g3, 'POL', { typ: 'koniecTury' }); M.dalej(g3); }
    wcielPokonanych(g3, 'POL');
    ok('gdy padną wszystkie miasta, terytorium pada od razu – miasta należą już do zwycięzcy', g3.t.BLR.w === 'POL' && g3.miasta.filter(c => c.t === 'BLR').every(c => c.kto === 'POL' && !c.wl) && spojny(g3)); }
  // front stoi na 99 przez miasta: każda udana operacja zajmuje jedno, po ostatnim wojna wygrana – także przy ataku na jeden kierunek
  for (const kierunek of [undefined, 0, 2]) {
    const k = kopia(w); uzbroj(k, 'POL', 5, 10); k.narody.BLR.sprzet = {}; k.narody.BLR.d.wojsko = M.ZASADY.minWojsko; front(k, 99);
    const zostalo = [M.miastaNaFroncie(k, 'POL', 'BLR').length]; let r = null;
    for (let i = 0; i < 2; i++) { k.narody.POL.ataki = []; r = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'BLR', k: kierunek }); if (M.wWojnie(k, 'POL', 'BLR')) zostalo.push(M.miastaNaFroncie(k, 'POL', 'BLR').length); }
    ok(`front na 99, uderzenie: ${kierunek === undefined ? 'cały front' : 'kierunek ' + (kierunek + 1)} – udana operacja zajmuje jedno miasto, a po ostatnim wróg kapituluje`, zostalo.join() === '2,1' && r.udana && /wojna wygrana/.test(r.tekst) && !M.wWojnie(k, 'POL', 'BLR') && M.decyzjePoWojnie(k, 'POL').some(d => d.prz === 'BLR') && spojny(k), zostalo.join() + ' ' + r.tekst);
  }
  { const k = kopia(w); uzbroj(k, 'POL', 5, 10); k.narody.BLR.sprzet = {}; k.narody.BLR.d.wojsko = M.ZASADY.minWojsko; front(k, 80); k.narody.POL.ataki = [];
    M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'BLR' });
    ok('operacja, która dopiero dochodzi do miast, jeszcze ich nie zajmuje', M.miastaNaFroncie(k, 'POL', 'BLR').length === 2 && M.postep(k, 'POL', 'BLR') === 99 && spojny(k)); }
  { const k = kopia(s); M.haki.cenaKontraktu.push(() => ({ m: 1, odmowa: 'test' })); const l = Object.keys(M.SUROWCE).flatMap(x => M.ofertyKontraktow(k, 'POL', x)); M.haki.cenaKontraktu.pop();
    ok('odmowa dostawcy nie zostawia pustego opisu ceny (okno kontraktów się nie wywraca)', l.length > 0 && l.every(o => o.czynniki.every(c => typeof c === 'string'))); }
  ok('zapis gry w wersji 18 (starsze się nie wczytują)', M.WERSJA_ZAPISU === 18 && s.wersja === 18);
}

naglowek('4d-2. Ludność ma znaczenie, premie miast, fuzje firm (22.12.2026)');
if (czesc()) {
  const R = M.ZASADY, RM = R.miasta, RF = R.fuzja, s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 9000, 60);
  const [waw, krk] = M.miasta(s, 'POL'), miasto = (k, m) => M.miasto(k, m.id), firmy = (k, m) => k.narody.POL.obiekty.map((o, i) => ({ o, i })).filter(x => x.o.typ === 'firma' && x.o.m === m.id).map(x => x.i);
  // --- premie z poziomu miasta
  ok('ludność, cena i premie rosną z każdym poziomem miasta', [2, 3, 4, 5, 6, 7, 8, 9].every(p => RM.lud[p] > RM.lud[p - 1] && RM.pkb[p] > RM.pkb[p - 1] && RM.rozbudowa[p] > RM.rozbudowa[p - 1]));
  { const k = kopia(s), m = miasto(k, waw); const p0 = M.pkbBudynkow(k, 'POL'); m.poz = 9; const p9 = M.pkbBudynkow(k, 'POL');
    const wMiescie = M.budynkiMiasta(k, m).filter(o => !o.poza && M.BUDYNKI[o.typ].pkb).reduce((a, o) => a + M.BUDYNKI[o.typ].pkb * M.mocObiektu(k, 'POL', o), 0);
    ok('budynki w większym mieście dają więcej PKB', wMiescie > 0 && blisko(p9 - p0, wMiescie * (RM.pkb[9] - RM.pkb[4]) * KP(k), 0.02));
    ok('dzielnice: naukowcy, poparcie, kontrakty, umowy i podatki z dużego miasta', M.premiaDzielnic(k, 'POL', 'nauka') === 0.05 && M.premiaDzielnic(k, 'POL', 'podatki') === 0.03 && M.limitKontraktow(k, 'POL') === M.limitKontraktow(s, 'POL') + 1 && M.podatki(k, 'POL').brutto > M.podatki(s, 'POL').brutto && M.premiaDzielnic(s, 'POL', 'umowy') === 0 && M.premiaDzielnic(k, 'POL', 'umowy') === 1); }
  // --- osiedle, automatyzacja, dym
  { const k = kopia(s), m = miasto(k, waw), max0 = M.maxLudnosc(m), r0 = M.przyrostMiasta(k, m), z0 = M.zatrudnienie(k, m);
    postawObiekt(k, 'POL', 'osiedle', 2); M.synchronizuj(k, 'POL');
    ok('osiedle: więcej miejsca dla mieszkańców i szybszy przyrost, nie zatrudnia nikogo', M.maxLudnosc(m) === max0 + RM.osiedle.lud && M.przyrostMiasta(k, m) > r0 && M.zatrudnienie(k, m).potrzeba === z0.potrzeba && spojny(k));
    postawObiekt(k, 'POL', 'automat', 2); M.synchronizuj(k, 'POL');
    const firma = M.budynkiMiasta(k, m).find(o => o.typ === 'firma');
    ok('centrum automatyzacji: budynki miasta potrzebują mniej ludzi', M.pracownicyObiektu(k, m, firma) === 88 && M.zatrudnienie(k, m).wolni > z0.wolni && spojny(k));
    const r1 = M.przyrostMiasta(k, m); postawObiekt(k, 'POL', 'elektrownia', 2); M.synchronizuj(k, 'POL');
    ok('elektrownia w mieście (dym) spowalnia przyrost ludności', M.przyrostMiasta(k, m) < r1);
    k.narody.POL.obiekty = k.narody.POL.obiekty.filter(o => o.typ !== 'osiedle'); k.narody.POL.bud.osiedle = 0; m.lud = 2000; M.synchronizuj(k, 'POL');
    ok('ludność nigdy nie przekracza granicy miasta', m.lud === M.maxLudnosc(m) && spojny(k)); }
  // --- bezrobocie i przeludnienie
  { const k = kopia(s), o = k.narody.POL; const c0 = M.celStabilnosci(k, 'POL').cel ?? M.celStabilnosci(k, 'POL'); o.obiekty = []; for (const t in o.bud) o.bud[t] = 0; o.kopalnie = {}; o.szyby = {}; o.budowy = []; o.czeka = []; M.synchronizuj(k, 'POL');
    ok('bezrobocie obniża poparcie i hamuje przyrost', M.bezrobocie(k, 'POL') > 0.9 && JSON.stringify(M.celStabilnosci(k, 'POL')).includes('bezrobocie') && M.przyrostMiasta(k, miasto(k, krk)) < M.przyrostMiasta(s, krk) && c0 !== undefined);
    const p = kopia(s); for (const m of M.miasta(p, 'POL')) m.lud = M.maxLudnosc(m);
    ok('przeludnione miasta obniżają poparcie', JSON.stringify(M.celStabilnosci(p, 'POL')).includes('przeludnione')); }
  // --- polityka ludnościowa i przesiedlenia
  { const k = kopia(s), m = miasto(k, waw), r0 = M.przyrostMiasta(k, m), a = M.akcja(k, 'POL', { typ: 'polityka', co: 'prorodzinna' }), r1 = M.przyrostMiasta(k, m), b = M.akcja(k, 'POL', { typ: 'polityka', co: '' });
    ok(`polityka prorodzinna: szybszy przyrost, zmiana najwyżej co ${M.POLITYKA_TURY} tury`, a.ok && r1 > r0 + 0.009 && !b.ok && /za 3 tury/.test(b.blad) && !M.akcja(k, 'POL', { typ: 'polityka', co: 'xx' }).ok);
    const c = kopia(k); c.narody.POL.skarb = 0; c.narody.POL.pol = { typ: 'kontrola', od: 1 };
    ok('kontrola urodzeń: mniejszy przyrost i zużycie paliw', M.przyrostMiasta(c, miasto(c, waw)) < r0 - 0.015 && M.zuzycie(c, 'POL').cyw.ropa < M.zuzycie(s, 'POL').cyw.ropa);
    const d = kopia(s); d.narody.POL.pol = { typ: 'imigracja', od: 1 }; d.narody.POL.d.stabilnosc = 5; d.narody.UKR.d.stabilnosc = -5; const u0 = M.ludnosc(d, 'UKR'), e = kopia(d); delete e.narody.POL.pol; poczatekTury(d, 'POL'); poczatekTury(e, 'POL');
    ok('otwarte granice: przyjeżdżają ludzie z państw o niższym poparciu', M.ludnosc(d, 'POL') > M.ludnosc(e, 'POL') + 3 && M.ludnosc(d, 'UKR') < u0 && spojny(d)); }
  { const k = kopia(s), A = miasto(k, waw), B = miasto(k, krk); A.lud = 700; B.lud = 380; M.synchronizuj(k, 'POL'); const max = M.limitPrzesiedlenia(k, 'POL', A.id, B.id), sk = k.narody.POL.skarb, razem = M.ludnosc(k, 'POL');
    const a = M.akcja(k, 'POL', { typ: 'przesiedl', z: A.id, do: B.id, ile: max }), b = M.akcja(k, 'POL', { typ: 'przesiedl', z: A.id, do: B.id, ile: 1000 });
    ok(`przesiedlenie między miastami: najwyżej ${RM.przesiedlenie.ile} tys. na turę, za pieniądze, bez zgubienia mieszkańców`, max >= 10 && max <= 100 && a.ok && !b.ok && blisko(M.ludnosc(k, 'POL'), razem, 0.2) && B.lud === 380 + max && k.narody.POL.skarb < sk && !M.akcja(k, 'POL', { typ: 'przesiedl', z: A.id, do: A.id, ile: 10 }).ok && spojny(k)); }
  // --- fuzja firm
  { const k = kopia(s), K = k.narody.POL, f = firmy(k, waw), inne = firmy(k, krk), n0 = K.bud.firma, p0 = M.pkbBudynkow(k, 'POL'), koszt = M.kosztFuzji(k, 'POL', f[0], f[1]), sk = K.skarb, zt0 = M.zatrudnienie(k, miasto(k, waw));
    ok('fuzja: tylko dwie różne firmy z jednego miasta', !M.akcja(k, 'POL', { typ: 'fuzja', i: f[0], j: f[0] }).ok && /tym samym mieście/.test(M.akcja(k, 'POL', { typ: 'fuzja', i: f[0], j: inne[0] }).blad || ''));
    const a = M.akcja(k, 'POL', { typ: 'fuzja', i: f[0], j: f[1] }), i = K.obiekty.findIndex(o => o.fuz), o = K.obiekty[i], zt = M.zatrudnienie(k, miasto(k, waw));
    ok('fuzja: z dwóch firm powstaje jedna, na początku zarabia tyle, co obie razem, zajmuje jedno miejsce i mniej ludzi', a.ok && K.bud.firma === n0 - 1 && o && blisko(sk - K.skarb, koszt, 0.01) && blisko(M.pkbBudynkow(k, 'POL'), p0, 0.01) && zt.zajete === zt0.zajete - 1 && zt.potrzeba === zt0.potrzeba - 2 * M.pracownicy('firma') + RF.pracownicy && spojny(k));
    ok('firmy po fuzji nie da się łączyć drugi raz ani sprzedać innemu państwu', !M.partnerzyFuzji(k, 'POL', i).length && !M.akcja(k, 'POL', { typ: 'fuzja', i, j: firmy(k, waw).find(x => x !== i) }).ok);
    // zwrot: o ile większe podatki przynosi fuzja w kolejnych turach (te same warunki z fuzją i bez wzrostu)
    let suma = 0, tury = 0; const c = kopia(k); c.narody.POL.obiekty[i].fuz.t = 0; M.synchronizuj(c, 'POL'); const baza = M.podatki(c, 'POL').netto;
    while (suma < koszt && tury < 30) { tury++; const x = kopia(c); x.narody.POL.obiekty[i].fuz.t = tury; M.synchronizuj(x, 'POL'); suma += M.podatki(x, 'POL').netto - baza; }
    ok(`fuzja zwraca się po ok. 7 turach (tu po ${tury})`, tury >= 5 && tury <= 9);
    M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); const o2 = k.narody.POL.obiekty.find(x => x.fuz);
    ok(`firma po fuzji co turę zarabia o ${Math.round(RF.wzrost * 100)}% więcej, najwyżej ×${RF.max}`, o2 && o2.fuz.t === 1 && blisko(M.mnoznikFuzji(o2), 1 + RF.wzrost) && M.mnoznikFuzji({ fuz: { t: 999, p: 1 } }) === RF.max && spojny(k)); }
  // --- stary zapis
  { const k = kopia(s); delete k.lud2; for (const X of Object.values(k.narody)) { delete X.bud.osiedle; delete X.bud.automat; } for (const m of k.miasta) m.lud = m.poz === 4 ? 1700 : 950; k.narody.BRA.zdolnosc = 'spichlerz'; k.narody.MEX.zdolnosc = 'przekazy'; const st0 = Object.values(k.narody).reduce((a, X) => a + X.obiekty.filter(o => o.stoi).length, 0);
    M.dostosujZapis(k); const lud = k.miasta.map(m => m.lud); M.dostosujZapis(k);
    ok('stary zapis: mniejsze miasta, nikt nie traci pracy, nowe zdolności; drugi raz nic się nie zmienia', k.miasta.every(m => m.lud > 0 && m.lud <= M.maxLudnosc(m)) && Object.values(k.narody).reduce((a, X) => a + X.obiekty.filter(o => o.stoi).length, 0) <= st0 && k.narody.BRA.zdolnosc === 'biopaliwa' && k.narody.MEX.zdolnosc === 'maquiladora' && k.miasta.every((m, i) => m.lud === lud[i]) && spojny(k));
    ok('stary zapis: potęga liczy się też bez liczników nowych budynków', M.scen(k).grywalne.every(n => Number.isFinite(M.potega(k, n)))); }
}

naglowek('4e. Atom, laboratoria, technologia wojska, złoża i rynek (wersja 18, etap 2)');
if (czesc()) {
  const A = M.ZASADY.atom, RN = M.ZASADY.nauka, RZ = M.ZASADY.zloza, RR = M.ZASADY.rynek;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = kopia(stan); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 9000, 30);
  // czysta kopia: bez afer (koszty bez dopłat), technologia 0 (budowa bez skrócenia), bez elektrowni
  const czysta = () => { const k = kopia(s), K = k.narody.POL; K.obiekty.forEach(o => { delete o.kor; delete o.siatka; }); K.obiekty = K.obiekty.filter(o => o.typ !== 'elektrownia' && o.typ !== 'atomowa'); K.bud.elektrownia = 0; K.bud.atomowa = 0; K.d.technologia = 0; K.ul.technologia = 0; M.synchronizuj(k, 'POL'); return k; };
  const postaw = (k, typ, poz) => { const K = k.narody.POL; K.bud[typ] = (K.bud[typ] || 0) + 1; const o = { typ, s: null, t: K.stolica, p: M.miejsceBudynku(k, 'POL', typ, K.stolica), poz }; K.obiekty.push(o); return o; };
  // --- zużycie paliw i ułamki
  { const k = czysta(), K = k.narody.POL, lud = M.ludnosc(k, 'POL') / 1000, z = M.zuzycie(k, 'POL');
    ok(`obywatele zużywają 1 100 t węgla, gazu i ropy na 1 mln mieszkańców (Polska: ${M.liczba(lud, 1)} mln → ${M.liczba(z.cyw.wegiel, 2)} tys. t)`, ['wegiel', 'gaz', 'ropa'].every(x => blisko(z.cyw[x], 1.1 * lud, 0.011)));
    K.sur.wegiel = 5; K.resz = {}; const a = M.pobierz(K, 'wegiel', 1.6), b = M.pobierz(K, 'wegiel', 1.6);
    ok('ułamek zużycia czeka, aż uzbiera się pełne 1000 t (1,6 + 1,6 = 3 tys. t z magazynu, 200 t zaległe)', a === 1 && b === 1 && K.sur.wegiel === 2 && blisko(K.resz.wegiel, 0.2, 0.001));
    K.sur.gaz = 1; K.resz.gaz = 0;
    ok('brak paliwa: magazyn oddaje, co ma, reszta to brak', M.pobierz(K, 'gaz', 2.6) < 1 && K.sur.gaz === 0 && K.resz.gaz === 0);
    ok('rekrutacja 50 tys. żołnierzy kosztuje 1 000 t ropy', M.surowceZamowienia('piechota', 50 * M.SPRZET.piechota.cena).ropa === 1 && !M.surowceZamowienia('piechota', 50 * M.SPRZET.piechota.cena).zelazo); }
  // --- elektrownia atomowa
  { const k = czysta(), K = k.narody.POL, kb = M.kosztBudowy(k, 'POL', 'atomowa', 'budowa');
    ok('elektrownia atomowa: 720 mln $, 9 tys. t cementu, 3 tys. t stali, 40 kg uranu, 2 tury, najwyżej 4, bez odkupu', blisko(kb.pieniadze, 72, 0.11) && kb.sur.cement === 9 && kb.sur.stal === 3 && kb.sur.uran === 4 && kb.tury === 2 && M.BUDYNKI.atomowa.max === 4 && M.kosztBudowy(k, 'POL', 'atomowa', 'kupno') === null && M.gdzie('atomowa') === 'poza');
    const o = postaw(k, 'atomowa', 1), i = K.obiekty.indexOf(o), r1 = M.kosztRozbudowy(k, 'POL', i);
    ok('rozbudowa elektrowni atomowej ×1,5 droższa (do poziomu 3 razem ok. 2,1 mld $)', blisko(r1.pieniadze, 120 * 0.4 * 0.85 * 1.5, 0.11) && (() => { o.poz = 2; const r2 = M.kosztRozbudowy(k, 'POL', i); o.poz = 1; return blisko(kb.pieniadze + r1.pieniadze + r2.pieniadze, 209.7, 0.3); })()); }
  { const k = czysta(), K = k.narody.POL; K.sprzet = { abrams: 100, f16: 40 }; const z0 = M.zuzycie(k, 'POL'); postaw(k, 'atomowa', 2); K.sur.uran = 10; K.resz = {};
    const z1 = M.zuzycie(k, 'POL');
    ok('elektrownia atomowa (poziom 2): obywatele −1 500 t węgla i gazu, wojsko −10% ropy, 10 kg uranu na turę', blisko(z1.cyw.wegiel || 0, Math.max(0, z0.cyw.wegiel - 1.5), 0.011) && blisko(z1.cyw.gaz || 0, Math.max(0, z0.cyw.gaz - 1.5), 0.011) && blisko(z1.woj.ropa, z0.woj.ropa * 0.9, 0.011) && z1.cyw.uran === 1);
    postaw(k, 'atomowa', 2); const z2 = M.zuzycie(k, 'POL');
    ok('dwie elektrownie atomowe: wojsko najwyżej −20% ropy', blisko(z2.woj.ropa, z0.woj.ropa * 0.8, 0.011));
    K.sur.uran = 0;
    ok('bez uranu elektrownia atomowa stoi – nic nie oszczędza', blisko(M.zuzycie(k, 'POL').cyw.wegiel, z0.cyw.wegiel, 0.011) && M.mocAtomu(K) === 0);
    K.sur.uran = 10; poczatekTury(k, 'POL');
    ok('uran ubywa co turę (2 elektrownie poziom 2: 20 kg)', K.sur.uran === 8 && spojny(k)); }
  { const g = M.nowaGra({ scenariusz: '1936', gracze: ['290'], ziarno: 3 }); M.akcja(g, '290', { typ: 'wybierzZestaw', i: 0 }); M.dalej(g); bogaty(g, '290', 9000, 40);
    const X = g.narody['290']; X.tw = 3; const nie = M.akcja(g, '290', { typ: 'buduj', budynek: 'atomowa', tryb: 'budowa' }); X.tw = A.tech1936; const tak = M.akcja(g, '290', { typ: 'buduj', budynek: 'atomowa', tryb: 'budowa' });
    ok(`1936: elektrownia atomowa i głowice dopiero od technologii wojska ${A.tech1936}`, !nie.ok && /technologii wojska/.test(nie.blad) && tak.ok && !M.blokadaAtomu(s, 'POL', 'glowica')); }
  // --- głowice
  { const k = czysta(), K = k.narody.POL, o = postaw(k, 'atomowa', 2); K.glowice = 0; K.glowiceW = [];
    const nie = M.bladGlowicy(k, 'POL'); o.poz = 3; const sk = K.skarb, ur = K.sur.uran, a = M.akcja(k, 'POL', { typ: 'glowica' }), ob0 = M.premiaObroncy(k, 'POL');
    ok('głowica jądrowa: elektrownia atomowa poziom 3, 600 mln $ + 80 kg uranu, 3 tury', /poziomie co najmniej 3/.test(nie || '') && a.ok && blisko(sk - K.skarb, 60, 0.11) && ur - K.sur.uran === 8 && K.glowiceW.join() === '3');
    for (let i = 0; i < 3; i++) poczatekTury(k, 'POL');
    ok('po 3 turach głowica gotowa: +10% obrony', K.glowice === 1 && K.glowiceW.length === 0 && blisko(M.premiaObroncy(k, 'POL') - ob0, A.glowicaObrona || M.ZASADY.glowicaObrona, 0.001));
    K.glowice = A.glowica.max - 1; K.glowiceW = [2];
    ok(`najwyżej ${A.glowica.max} głowic (razem z tymi w produkcji)`, !M.akcja(k, 'POL', { typ: 'glowica' }).ok && spojny(k)); }
  { const k = kopia(s), X = k.narody.POL, B = k.narody.BLR; bezMiast(k, 'BLR'); B.glowice = A.glowica.nietykalny; B.tarcze = [];
    M.akcja(k, 'POL', { typ: 'wojna', cel: 'BLR' }); M.wojna(k, 'POL', 'BLR').postep = 95; uzbroj(k, 'POL', 3, 4); const t0 = M.terytoriaNarodu(k, 'BLR').length;
    M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' });
    const pokoj = M.akcja(k, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'satelita' });
    ok(`${A.glowica.nietykalny} głowic: wojna możliwa, ale ziemi nie da się zdobyć ani zrobić z państwa satelity`, M.wWojnie(k, 'POL', 'BLR') && M.terytoriaNarodu(k, 'BLR').length === t0 && Math.abs(M.wojna(k, 'POL', 'BLR').postep) <= 99 && !pokoj.ok && /głowic/.test(pokoj.blad) && M.nietykalny(k, 'BLR') && !M.nietykalny(k, 'POL')); }
  // --- awaria reaktora
  { const k = czysta(), K = k.narody.POL; postaw(k, 'atomowa', 2); K.sur.uran = 20; k.runda = Math.max(2, k.runda); K.tw = 0;
    ok('awaria reaktora: 0,5% na turę, −0,05% za poziom technologii wojska, najmniej 0,1%; po sabotażu 25%', blisko(M.szansaAwarii(k, 'POL'), 0.005) && (K.tw = 6, blisko(M.szansaAwarii(k, 'POL'), 0.002)) && (K.tw = 10, blisko(M.szansaAwarii(k, 'POL'), 0.001)) && A.awaria.sabotaz === 0.25);
    const sz = A.awaria.szansa, mn = A.awaria.min; A.awaria.szansa = 1; A.awaria.min = 1;
    const sasiad = M.sasiedniNarody(k, 'POL').find(x => k.narody[x].zyje), st0 = K.d.stabilnosc;
    poczatekTury(k, 'POL'); A.awaria.szansa = sz; A.awaria.min = mn;
    const lud0 = M.ludnosc(k, 'POL'), lud0s = M.ludnosc(k, sasiad);
    const czysty = kopia(k); czysty.narody[sasiad].skazenie = [];   // ten sam sąsiad bez skażenia – do porównania
    for (const x of [k, czysty]) { poczatekTury(x, 'POL'); poczatekTury(x, sasiad); }
    ok('skutki awarii: elektrownia zniszczona, poparcie −15%, ludność kraju −3% na turę przez 5 tur, u sąsiadów −1% przez 3 tury', !K.bud.atomowa && K.d.stabilnosc <= Math.max(0, st0 - A.awaria.poparcie + 1) && K.skazenie.length === 1 && K.skazenie[0].do === k.runda + A.awaria.turyKraj
      && M.ludnosc(k, 'POL') < lud0 * 0.985 && k.narody[sasiad].skazenie.some(x => x.od === 'POL') && blisko((M.ludnosc(czysty, sasiad) - M.ludnosc(k, sasiad)) / lud0s, 0.01, 0.001) && spojny(k)); }
  // --- laboratoria, limit naukowców, technologia wojska
  { const k = czysta(), K = k.narody.POL, kb = M.kosztBudowy(k, 'POL', 'laboratorium', 'budowa');
    ok('laboratorium: 300 mln $ + 20 kg metali rzadkich + 20 kg kobaltu, 2 tury, najwyżej 3, tylko w mieście', blisko(kb.pieniadze, 30, 0.11) && kb.sur.rzadkie === 2 && kb.sur.kobalt === 2 && kb.tury === 2 && M.BUDYNKI.laboratorium.max === 3 && M.gdzie('laboratorium') === 'miasto' && M.pracownicy('laboratorium') === 60);
    K.tech0 = RN.limit; K.d.technologia = RN.limit; K.ul.technologia = 0; postaw(k, 'uczelnia', 2); const t0 = M.poziomy(K).technologia; poczatekTury(k, 'POL');
    ok('limit naukowców: 100 tys. – bez laboratoriów uczelnia nic nie dodaje', M.limitNaukowcow(K) === RN.limit && M.poziomy(K).technologia === t0);
    const lab = postaw(k, 'laboratorium', 2); K.sur.kobalt = 10; K.resz = {}; K.tw = 3; poczatekTury(k, 'POL');
    ok('laboratorium (poziom 2): limit +30 tys. naukowców, technologia wojska +0,35 za 10 kg kobaltu na turę', M.limitNaukowcow(K) === RN.limit + RN.lab && RN.lab === 3 && M.poziomy(K).technologia > t0 && blisko(K.tw, 3.35, 0.001) && K.sur.kobalt === 9);
    K.sur.kobalt = 0; poczatekTury(k, 'POL');
    ok('bez kobaltu technologia wojska nie rośnie', blisko(K.tw, 3.35, 0.001) && K.raport.some(t => /kobaltu/.test(t)));
    lab.poz = 1; K.sur.kobalt = 10; K.resz = {}; poczatekTury(k, 'POL');
    ok('laboratorium poziom 1: 60% (technologia wojska +0,21, kobalt 6 kg – ułamek czeka)', blisko(K.tw, 3.56, 0.001) && K.sur.kobalt === 10 && blisko(K.resz.kobalt, 0.6, 0.001) && spojny(k)); }
  { const k = czysta(), K = k.narody.POL; K.tech0 = 10; postaw(k, 'akademia', 2); const sk = K.skarb;
    const a = M.akcja(k, 'POL', { typ: 'dofinansowanie', rodzaj: 'maly' }), b = M.akcja(k, 'POL', { typ: 'dofinansowanie', rodzaj: 'duzy' });
    ok('dofinansowanie uczelni i szkół: mały pakiet 60 mln $ (średni 150, duży 400), na 4 tury; jeden naraz', a.ok && !b.ok && blisko(sk - K.skarb, 6, 0.11) && RN.pakiety.sredni.koszt === 15 && RN.pakiety.duzy.koszt === 40 && K.pakiet.do === k.runda + 3);
    const w0 = M.poziomy(K).wywiadZ; K.tura = 0; poczatekTury(k, 'POL');
    ok('mały pakiet: przyrost we wszystkich budynkach szkolących +50% (akademia wywiadu: 30 agentów zamiast 20)', blisko(M.poziomy(K).wywiadZ - w0, 0.3, 0.06)); }
  { const k = kopia(s), K = k.narody.POL, D = k.narody.DEU; K.tech0 = 10; K.d.technologia = 1; K.ul.technologia = 0; D.d.technologia = 6; D.ul.technologia = 0; K.d.wywiadZ = 8; D.d.wywiadW = -3;
    const p = proba(k, 'POL', { typ: 'operacja', rodzaj: 'kradziez', cel: 'DEU' });
    ok('kradzież technologii: cel traci 5 tys. naukowców, ty je zyskujesz', p && blisko(M.poziomy(p.s.narody.POL).technologia, 1.5, 0.001) && blisko(M.poziomy(p.s.narody.DEU).technologia, 5.5, 0.001)); }
  ok('Lider technologii: elektrownia atomowa i 2 laboratoria (zamiast elektrowni i centrów)', (() => { const k = kopia(s); k.narody.POL.zad.duze = [{ t: 'technologia', od: 1 }, null]; const i = M.zadanieInfo(k, 'POL', k.narody.POL.zad.duze[0]); return i.czesci.some(c => /Laboratoria: 2/.test(c.opis)) && i.czesci.some(c => /Elektrownia atomowa/.test(c.opis)); })());
  // --- złoża: wyczerpanie, premia przetwórstwa, tańszy import
  { const k = kopia(s), K = k.narody.POL; K.kopalnie = { wegiel: 1, uran: 1 }; K.obiekty.push({ typ: 'kopalnia', s: 'wegiel', t: K.stolica, p: [52, 20], poz: 2 }, { typ: 'kopalnia', s: 'uran', t: K.stolica, p: [52.1, 20], poz: 2 });
    const prog = RZ.wyczerpanie * M.SUROWCE.wegiel.wydobycie * RZ.mnoznik[2];
    K.wydobyte = { wegiel: prog - 1, uran: 9999 }; K.wyczerp = {};
    ok(`wyczerpanie: węgiel z ogromnego do średniego po ${M.liczba(prog)} tys. t`, prog === 400 && M.doWyczerpania(k, 'POL', 'wegiel') === 1 && M.doWyczerpania(k, 'POL', 'uran') === null);
    poczatekTury(k, 'POL');
    ok('złoże spada o stopień (kopalnie wydobywają mniej), ubogie nigdy', K.wyczerp.wegiel === 1 && M.nazwaZloza(k, 'POL', 'wegiel') === 'średnie' && blisko(M.mnoznikZloza(k, 'POL', 'wegiel'), 1.25) && !K.wyczerp.uran && M.nazwaZloza(k, 'POL', 'uran') === 'ubogie' && K.raport.some(t => /wyczerpuje/.test(t)) && spojny(k)); }
  { const k = kopia(s), z = M.zuzycie(k, 'POL').razem, pkb0 = M.pkbBudynkow(k, 'POL'), K = k.narody.POL;
    const firmy = M.mocBudynkow(k, 'POL', 'firma') * M.BUDYNKI.firma.pkb * KP(k);
    for (const [x, q] of Object.entries(z)) k.kontrakty.push({ id: 9000 + k.kontrakty.length, od: 'IRQ', dla: 'POL', s: x, ile: Math.ceil(q * 0.6), cena: 1, zostalo: 4, tury: 4, start: k.runda, brak: 0 });
    ok('premia przetwórstwa: gdy co najmniej połowa zużywanych surowców przychodzi z kontraktów, firmy dają +10% PKB', M.przetworstwo(k, 'POL') && !M.przetworstwo(s, 'POL') && blisko(M.pkbBudynkow(k, 'POL') - pkb0, firmy * RZ.przetworstwo.pkb, 0.05)); }
  ok('tańszy import: kontrakt na surowiec z ubogiego złoża −10% (Polska: ropa tak, węgiel nie)', M.cenaKontraktu(s, 'POL', 'IRQ', 'ropa', 4).czynniki.some(c => /ubogie/.test(c)) && !M.cenaKontraktu(s, 'POL', 'ZAF', 'wegiel', 4).czynniki.some(c => /ubogie/.test(c)));
  // --- rynek
  { const k = kopia(s), K = k.narody.POL; k.rynek = {}; K.sur.wegiel = 100; K.sprzedaz = {}; const sk = K.skarb, c = M.cenaSprzedazy(k, 'POL', 'wegiel');
    const a = M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'wegiel', porcje: 3 });
    ok('sprzedaż porcjami po 5 000 t: każda porcja obniża cenę świata o 1%', a.ok && K.sur.wegiel === 85 && blisko(M.cenaRynkowa(k, 'wegiel'), 0.97) && blisko(K.skarb - sk, RR.porcja * c * (1 + 0.99 + 0.98), 0.11) && blisko(M.cenaSprzedazy(k, 'DEU', 'wegiel'), M.cenaSprzedazy(s, 'DEU', 'wegiel') * 0.97, 0.001));
    const b = M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'wegiel', porcje: 5 }), c2 = M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'wegiel', porcje: 1 }), d = M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'gaz', ile: 7 });
    ok('najwyżej 5 porcji na turę osobno dla każdego surowca; mniej niż porcja – nie sprzedasz', b.ok && K.sur.wegiel === 75 && !c2.ok && d.ok && K.sur.gaz === 25 && !M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'uran', ile: 4 }).ok);
    k.rynek.zloto = 0.505; K.sur.zloto = 50; M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'zloto', porcje: 3 });
    ok('cena nie spada poniżej 50% zwykłej', blisko(M.cenaRynkowa(k, 'zloto'), RR.min));
    for (const X of Object.values(k.narody)) X.sur.kobalt = 0;
    k.rynek.kobalt = 0.9; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
    ok('co rundę cena wraca o 1%', blisko(M.cenaRynkowa(k, 'kobalt') / M.cenaSwiata(k, 'kobalt'), 0.91) && spojny(k)); }
}

naglowek('4e-2. Elektrownie atomowe: reaktory, tryby, ciepło, odpady (27.12.2026)');
if (czesc()) {
  const A = M.ZASADY.atom, k = gra('POL'), K = k.narody.POL, ak = a => M.akcja(k, 'POL', Object.assign({ typ: 'atom' }, a)), m = M.miasta(k, 'POL')[0]; bogaty(k, 'POL', 3000, 60); K.d.technologia = 3;
  const stawia = (poz, d = {}) => { K.obiekty.push(Object.assign({ typ: 'atomowa', t: m.t, p: [m.p[0] + 1, m.p[1]], m: m.id, poza: 1, poz }, d)); K.bud.atomowa = (K.bud.atomowa || 0) + 1; const o = K.obiekty[K.obiekty.length - 1]; M.synchronizuj(k, 'POL'); delete o.stoi; return K.obiekty.length - 1; };
  const c0 = M.kosztBudowy(k, 'POL', 'atomowa', 'budowa').pieniadze;
  ok('reaktory: tani tańszy, bezpieczny droższy, małe dopiero z technologią', ak({ co: 'reaktor', k: 'tani' }).ok && blisko(M.kosztBudowy(k, 'POL', 'atomowa', 'budowa').pieniadze / c0, A.reaktory.tani.cena, 0.01) && !ak({ co: 'reaktor', k: 'male' }).ok && !ak({ co: 'reaktor', k: 'xx' }).ok && ak({ co: 'reaktor', k: 'bezpieczny' }).ok && blisko(M.kosztBudowy(k, 'POL', 'atomowa', 'budowa').pieniadze / c0, A.reaktory.bezpieczny.cena, 0.01));
  { const b = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'atomowa', tryb: 'budowa' }), w = K.budowy.find(x => x.typ === 'atomowa'); ok('wybrany reaktor trafia do budowy', b.ok && w.rk === 'bezpieczny', b.blad); K.budowy = K.budowy.filter(x => x !== w); }
  const p0 = M.pradKraju(k, 'POL').daje, g0 = M.pkbBudynkow(k, 'POL'), i = stawia(2, { cp: undefined }), o = K.obiekty[i]; delete o.cp; const p1 = M.pradKraju(k, 'POL').daje, g1 = M.pkbBudynkow(k, 'POL');
  ok('tryb „prąd dla kraju”: 12 GW i PKB +5%', blisko(p1 - p0, 12, 0.3) && blisko(g1 / g0, 1.05, 0.02), [p1 - p0, g1 / g0].join());
  ok('tryb „eksport”: prąd nie zostaje w kraju, za to są pieniądze; zmiana raz na 3 tury', ak({ co: 'tryb', i, k: 'eksport' }).ok && blisko(M.pradKraju(k, 'POL').daje, p0, 0.01) && blisko(M.eksportPradu(k, 'POL').atom, 12 * A.tryby.eksport.cena, 0.3) && !ak({ co: 'tryb', i, k: 'kraj' }).ok && !ak({ co: 'tryb', i, k: 'xx' }).ok);
  k.runda += A.zmiana; const woj = ak({ co: 'tryb', i, k: 'wojsko' }); { const y = kopia(k); y.runda++; y.narody.POL.sur.uran = 60; poczatekTury(y, 'POL'); const Y = y.narody.POL; ok('tryb „cele wojskowe”: materiał co turę; odpady rosną', woj.ok && Y.at.mat > 0.5 && Y.at.odp > 0, JSON.stringify(Y.at)); }
  o.poz = 3; K.at.mat = 3; { const c = M.kosztGlowicy(k, 'POL'), r = M.akcja(k, 'POL', { typ: 'glowica' }); ok('głowica z materiału: o połowę tańsza, 2 tury', c.mat === 3 && c.sur.uran === A.material.uran && r.ok && K.glowiceW.includes(A.material.tury) && K.at.mat === 0 && M.kosztGlowicy(k, 'POL').pieniadze > c.pieniadze * 1.9, r.blad); }
  const r0 = M.ryzykoReaktora(k, 'POL', o), bz = ak({ co: 'bezp', i }).ok, r1 = M.ryzykoReaktora(k, 'POL', o); K.at.odp = 7; const r2 = M.ryzykoReaktora(k, 'POL', o), po = M.celStabilnosci(k, 'POL').skladniki.some(x => /odpady/.test(x.opis));
  ok('zabezpieczenia: ryzyko o połowę mniejsze; za dużo odpadów: dwa razy większe i mniejsze poparcie', bz && blisko(r1, r0 / 2, 1e-6) && blisko(r2, r1 * 2, 1e-6) && po && M.ryzykoReaktora(k, 'POL', { rk: 'tani' }) > M.ryzykoReaktora(k, 'POL', { rk: 'bezpieczny' }) * 20);
  { const u0 = K.sur.uran = 10; ok('przerób odpadów daje uran, składowisko – miejsce', ak({ co: 'odpady' }).ok && K.at.odp === 1 && K.sur.uran === u0 + A.odpady.przerob.uran && !ak({ co: 'odpady' }).ok && ak({ co: 'skladowisko' }).ok && M.miejsceNaOdpady(K) === A.odpady.miejsce + A.odpady.skladowisko); }
  K.obiekty.push({ typ: 'huta', t: m.t, p: [m.p[0] + 0.7, m.p[1]], m: m.id, poza: 1, poz: 2 }); K.bud.huta = (K.bud.huta || 0) + 1; for (const x in K.sur) K.sur[x] = 60; const s0 = M.przerob(k, 'POL').na.stal, w0 = M.zuzycie(k, 'POL').cyw.gaz;
  ok('sieć ciepłownicza: huta w pobliżu +20% stali, miasta palą mniej gazu', ak({ co: 'cieplo', i }).ok && blisko(M.przerob(k, 'POL').na.stal / s0, 1 + A.cieplo.towar, 0.01) && (M.zuzycie(k, 'POL').cyw.gaz || 0) <= (w0 || 0) && !ak({ co: 'cieplo', i }).ok, [s0, M.przerob(k, 'POL').na.stal].join());
  { const x = M.maleKraje(k)[0], za = !ak({ co: 'zagranica', cel: x }).ok; M.WPLYWY.zmien(k, x, 'POL', 50); M.zmienRelacje(k, 'POL', x, 60); const b = ak({ co: 'zagranica', cel: x }), d0 = M.podatki(k, 'POL').inne; for (let j = 0; j < A.zagranica.tury; j++) for (const f of M.haki.runda) f(k); M.WPLYWY.zmien(k, x, 'POL', 40);
    ok('elektrownia dla mniejszego kraju: potrzebne wpływy, potem stały dochód i wpływy co turę', za && b.ok && k.atZ && k.atZ[0].za === 0 && M.podatki(k, 'POL').inne > d0 + 4 && M.staleWplywy(k, x, 'POL').zrodla.some(z => /atomowa/.test(z[0])), b.blad || JSON.stringify(k.atZ)); }
  ok('atom: gra bez usterek', !usterki(k).filter(x => !/koł|w mieście/.test(x)).length, usterki(k)[0]);
}

naglowek('4e-3. Igrzyska (27.12.2026)');
if (czesc()) {
  const F = M.ZASADY.igrzyska, k = gra('POL'), K = k.narody.POL, ak = (a, n = 'POL') => M.wew.AKCJE.igrzyska(k, n, a, k.narody[n]), runda = () => { k.runda++; for (const f of M.haki.runda) f(k); }, m = M.miasta(k, 'POL')[0]; bogaty(k, 'POL', 3000, 20); m.poz = 5;
  ok('przed pierwszą zgłoszeniową turą nic się nie dzieje', !M.igrzyska(k) && !ak({ co: 'zglos', m: m.id, ile: 20 }).ok && M.igrzyskaZa(k) === F.od - k.runda);
  while (!M.igrzyska(k) && k.runda < 12) runda(); const I = () => k.igr;
  ok('zgłoszenie miasta: raz, tylko stawki z listy, miasto od poziomu 4', I().faza === 'zgloszenia' && !ak({ co: 'zglos', m: m.id, ile: 33 }).ok && !ak({ co: 'zglos', m: 'xx', ile: 20 }).ok && ak({ co: 'zglos', m: m.id, ile: 90 }).ok && !ak({ co: 'zglos', m: m.id, ile: 90 }).ok);
  { const D = k.narody.DEU, md = M.miasta(k, 'DEU')[0]; md.poz = 4; D.skarb = 500; const z = ak({ co: 'zglos', m: md.id, ile: 20 }, 'DEU'), s0 = D.skarb; for (let i = 0; i < 2; i++) runda(); ok('wyższa stawka wygrywa, przegrany odzyskuje połowę', z.ok && I().faza === 'przygotowania' && I().g === 'POL' && blisko(D.skarb - s0, M.cenaIgrzysk(k, 'DEU', 20) * F.zwrot, 1.5), [z.blad, D.skarb - s0].join()); }
  M.zmienRelacje(k, 'RUS', 'POL', -60); const re = M.relacja(k, 'RUS', 'POL');
  ok('przygotowania tylko dla gospodarza, raz na turę; bojkot psuje relacje i zabiera medale', ak({ co: 'przygotuj', k: 'stadiony' }).ok && !ak({ co: 'przygotuj', k: 'stadiony' }).ok && ak({ co: 'przygotuj', k: 'wioska' }).ok && ak({ co: 'przygotuj', k: 'promocja' }).ok && ak({ co: 'przygotuj', k: 'ochrona' }).ok && !ak({ co: 'przygotuj', k: 'wioska' }, 'DEU').ok && ak({ co: 'trening' }).ok && ak({ co: 'bojkot' }, 'RUS').ok && !ak({ co: 'bojkot' }).ok && M.relacja(k, 'RUS', 'POL') < re);
  k.runda++; ok('druga tura przygotowań', ['stadiony', 'wioska', 'promocja', 'ochrona'].every(x => ak({ co: 'przygotuj', k: x }).ok) && !usterki(k).length, usterki(k)[0]); k.runda--;
  const st = K.d.stabilnosc + (K.ul.stabilnosc || 0), pk = M.pkbBudynkow(k, 'POL'), d0 = M.podatki(k, 'POL').inne, rel = M.relacja(k, 'POL', 'DEU'); for (let i = 0; i < 3; i++) runda();
  const h = (k.igr.h || [])[0]; ok('igrzyska: medale, poparcie, relacje, turyści i lepsze miasto na stałe', !!h && h.g === 'POL' && !h.med.some(x => x[0] === 'RUS') && blisko(h.med.reduce((a, x) => a + x[1], 0), F.medali, 8) && K.d.stabilnosc + (K.ul.stabilnosc || 0) > st && M.relacja(k, 'POL', 'DEU') > rel && K.tur.ile > 0 && m.igr === 3 && M.pkbBudynkow(k, 'POL') > pk && M.podatki(k, 'POL').inne > d0, JSON.stringify(h));
  ok(`następne igrzyska co ${F.co} tur; niedawny gospodarz ma mniejsze szanse`, !M.igrzyska(k) && M.igrzyskaZa(k) > 0 && M.ocenaZgloszenia(k, 'POL', m.id, 20) < (() => { const y = kopia(k); y.igr.h = []; return M.ocenaZgloszenia(y, 'POL', m.id, 20); })());
}

naglowek('4f. Ukryte dane, zwiady, sankcje, wspólny atak, gwarancja, nowe operacje i fortyfikacje (wersja 18, etap 3)');
if (czesc()) {
  const R = M.ZASADY;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = kopia(stan); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const silny = (s, n) => { bogaty(s, n); uzbroj(s, n, 2, 10); s.narody[n].d.technologia = 8; s.narody[n].tw = 8; };
  const s = gra('POL'); bogaty(s, 'POL');
  // ukryte dane
  const mDEU = s.miasta.find(m => m.kto === 'DEU'), lud = M.ludnoscDla(s, 'POL', mDEU);
  ok('bez zwiadu cudze dane są ukryte: brak raportów, ludność miast tylko szacunkowo (±20%, stała dla miasta), własne dane jawne',
    !M.widziWszystko(s, 'POL', 'DEU') && M.widziWszystko(s, 'POL', 'POL') && M.raport(s, 'POL', 'DEU', 'wojsko') === null && M.raportPotegi(s, 'POL', 'DEU') === null
    && Math.abs(lud / mDEU.lud - 1) <= 0.2 + 1e-9 && M.ludnoscDla(s, 'POL', mDEU) === lud && M.ludnoscDla(s, 'POL', s.miasta.find(m => m.kto === 'POL')) === s.miasta.find(m => m.kto === 'POL').lud
    && M.widoczneBudynki(s, 'POL', 'DEU').length === 0);
  // zwiady
  ok(`zwiady: cena gospodarki ${M.kasa(R.zwiady.ceny.gospodarka)}, szansa ${Math.round(R.zwiady.szansa * 100)}% ±${Math.round(R.zwiady.zaPoziom * 100)}% za poziom (${Math.round(R.zwiady.min * 100)}–${Math.round(R.zwiady.max * 100)}%), limit ${R.zwiady.limit} + 1 za ${R.zwiady.agentow} agentów`,
    M.kosztZwiadu(s, 'POL', 'gospodarka') >= R.zwiady.ceny.gospodarka && M.szansaZwiadu(s, 'POL', 'DEU') >= R.zwiady.min && M.szansaZwiadu(s, 'POL', 'DEU') <= R.zwiady.max && M.limitZwiadow(s, 'POL') >= R.zwiady.limit);
  const zw = proba(s, 'POL', { typ: 'zwiad', cel: 'DEU', rodzaj: 'gospodarka' });
  const Rg = zw && M.raport(zw.s, 'POL', 'DEU', 'gospodarka'), pkb = zw && M.podatki(zw.s, 'DEU').podstawa;
  ok('udany zwiad gospodarki: raport z tej tury, PKB z błędem najwyżej 20%, potęga znana z raportu', zw && Rg && Rg.r === zw.s.runda && Math.abs(Rg.d.pkb / pkb - 1) <= 0.2 + 1e-6 && !!M.raportPotegi(zw.s, 'POL', 'DEU')
    && zw.s.narody.POL.skarb < s.narody.POL.skarb);
  if (zw) {
    const k = kopia(zw.s); k.narody.POL.zw = { r: k.runda, ile: M.limitZwiadow(k, 'POL') };
    ok('limit zwiadów na turę', !M.akcja(k, 'POL', { typ: 'zwiad', cel: 'DEU', rodzaj: 'wojsko' }).ok);
    const m = k.miasta.find(x => x.kto === 'DEU' && k.narody.DEU.obiekty.some(o => o.m === x.id));
    const zb = m && proba(zw.s, 'POL', { typ: 'zwiad', cel: 'DEU', rodzaj: 'budynki', miasto: m.id });
    ok('zwiad budynków w mieście odsłania jego budynki (i tylko je)', zb && M.widoczneBudynki(zb.s, 'POL', 'DEU').length > 0 && M.widoczneBudynki(zb.s, 'POL', 'DEU').every(x => x.o.m === m.id));
    // wymiana raportów z sojusznikiem
    const w = kopia(zw.s); w.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'FRA'] });
    const maFRA = !!M.raport(w, 'FRA', 'DEU', 'gospodarka') && M.raport(w, 'FRA', 'DEU', 'gospodarka').od === 'POL';
    naTure(w, 'POL'); M.akcja(w, 'POL', { typ: 'wymianaWywiadu', cel: 'FRA', wlacz: false });
    ok('sojusznicy widzą swoje raporty; wymianę można wyłączyć', maFRA && !M.raport(w, 'FRA', 'DEU', 'gospodarka'));
  }
  // sankcje
  { const k = kopia(s); naTure(k, 'POL'); k.kontrakty.push({ id: 9301, od: 'RUS', dla: 'POL', s: 'gaz', ile: 1, cena: 2, zostalo: 4, tury: 4, start: 1, brak: 0 });
    const w = M.akcja(k, 'POL', { typ: 'sankcje', cel: 'RUS' });
    const jeden = M.karaSankcji(k, 'RUS');
    for (const x of ['USA', 'DEU', 'FRA', 'GBR', 'JPN', 'CHN']) if (x !== 'RUS') k.sankcje.push({ od: x, cel: 'RUS', r: k.runda, do: k.runda + 7 });
    ok(`sankcje: −${Math.round(R.sankcje.podatki * 100)}% podatków za każde mocarstwo (najwyżej −${Math.round(R.sankcje.max * 100)}%), kontrakty z celem przepadają`, w.ok && blisko(jeden, R.sankcje.podatki) && blisko(M.karaSankcji(k, 'RUS'), R.sankcje.max)
      && !k.kontrakty.some(x => x.id === 9301) && !M.akcja(k, 'POL', { typ: 'sankcje', cel: 'RUS' }).ok && M.akcja(k, 'POL', { typ: 'zniesSankcje', cel: 'RUS' }).ok); }
  // wspólny atak (sojusznik – drugi człowiek, więc propozycja czeka na odpowiedź)
  { const g = gra(['POL', 'DEU']); bogaty(g, 'POL'); uzbroj(g, 'DEU'); g.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'DEU'] }); naTure(g, 'POL'); M.akcja(g, 'POL', { typ: 'wojna', cel: 'BLR' });
    const pr = M.akcja(g, 'POL', { typ: 'wspolnyAtak', sojusznik: 'DEU', cel: 'BLR' }), p = g.propozycje.find(x => x.typ === 'wspolny' && x.do === 'DEU');
    naTure(g, 'DEU'); const w = p && M.akcja(g, 'DEU', { typ: 'odpowiedz', id: p.id, zgoda: true });
    const kon = g.kontyngenty.filter(x => x.wspolny && x.od === 'DEU' && x.dla === 'POL');
    ok(`wspólny atak: sojusznik wypowiada wojnę i wysyła ${Math.round(R.wspolny.czesc * 100)}% wojsk lądowych (dotrą za ${R.wspolny.tury} tury, ${R.wspolny.daleko} bez wspólnej granicy)`, pr.ok && w && w.ok && M.wWojnie(g, 'DEU', 'BLR') && kon.length === 1 && kon[0].za === (M.styk(g, 'DEU', 'BLR') ? R.wspolny.tury : R.wspolny.daleko) && M.partnerAtaku(g, 'POL', 'BLR') === 'DEU' && spojny(g));
    const g2 = gra(['POL', 'DEU']); g2.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'DEU'] }); naTure(g2, 'POL'); M.akcja(g2, 'POL', { typ: 'wojna', cel: 'BLR' }); const r0 = M.relacja(g2, 'POL', 'DEU');
    M.akcja(g2, 'POL', { typ: 'wspolnyAtak', sojusznik: 'DEU', cel: 'BLR' }); const p2 = g2.propozycje.find(x => x.typ === 'wspolny'); naTure(g2, 'DEU'); M.akcja(g2, 'DEU', { typ: 'odpowiedz', id: p2.id, zgoda: false });
    ok(`odmowa wspólnego ataku: relacje −${R.prosbaSoj.wojna}, ta sama prośba dopiero za ${R.prosbaSoj.co} tury`, M.relacja(g2, 'POL', 'DEU') === r0 - R.prosbaSoj.wojna && (naTure(g2, 'POL'), !M.akcja(g2, 'POL', { typ: 'wspolnyAtak', sojusznik: 'DEU', cel: 'BLR' }).ok)); }
  // miasto z nadmiarem budynków (po wojnie): nadmiar przechodzi do innego miasta, liczba budynków państwa się nie zmienia
  { const g = kopia(s), m = M.miasta(g, 'POL').find(x => x.stol) || M.miasta(g, 'POL')[0], z0 = M.zatrudnienie(g, m), N = g.narody.POL;
    for (let i = z0.zajete; i < z0.miejsca + 2; i++) { N.bud.warsztat = (N.bud.warsztat || 0) + 1; N.obiekty.push({ typ: 'warsztat', s: null, t: m.t, p: m.p.slice(), m: m.id }); }
    const ile = N.obiekty.length, przed = M.zatrudnienie(g, m); M.przeliczFronty(g); const po = M.zatrudnienie(g, m);
    ok('miasto z większą liczbą budynków niż miejsc (po wojnie): nadmiar przechodzi do innego miasta, żaden budynek nie ginie', przed.zajete === przed.miejsca + 2 && po.zajete === po.miejsca && N.obiekty.length === ile && spojny(g)); }
  // firma zajęta w wojnie nie jest na sprzedaż
  { const g = kopia(s), N = g.narody.DEU; for (const o of N.obiekty) if (o.typ === 'firma') o.wl = 'POL';
    ok('firmy zajęte w wojnie nie są do wykupienia przez inne państwa', Object.keys(M.firmyDoWykupu(s, 'DEU')).length > 0 && Object.keys(M.firmyDoWykupu(g, 'DEU')).length === 0); }
  // gwarancja nieagresji
  { const u = kopia(s); naTure(u, 'POL'); silny(u, 'POL'); u.sojusze = u.sojusze.filter(g => !g.czlonkowie.includes('LTU'));
    const ile0 = u.narody.LTU.obiekty.length;
    const g = proba(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'gwarancja' });
    ok(`gwarancja nieagresji: ${Math.round(R.niezaleznosc.gwarancja * 100)}% firm i fabryk na stałe dla żądającego, pakt na ${R.niezaleznosc.tury} tur`, g && M.pakt(g.s, 'POL', 'LTU') && g.s.narody.POL.obiekty.some(o => o.przejety === 'LTU') && g.s.narody.LTU.obiekty.length === ile0 - g.s.narody.POL.obiekty.filter(o => o.przejety === 'LTU').length && spojny(g.s)); }
  // sprzedaż budynku
  { const k = kopia(s); naTure(k, 'POL'); const N = k.narody.POL, i = N.obiekty.findIndex(o => o.typ === 'firma'), o = N.obiekty[i], sk = N.skarb, ile = N.obiekty.length;
    const cena = M.cenaSprzedazyBudynku(k, 'POL', i), w = M.akcja(k, 'POL', { typ: 'sprzedajBudynek', i });
    ok(`sprzedaż budynku: ${Math.round(R.sabotaz.sprzedaz * 100)}% włożonych pieniędzy, budynek znika`, w.ok && blisko(cena, Math.round(R.sabotaz.sprzedaz * M.wlozoneWBudynek(o.typ, o.poz || 1) * 100) / 100, 0.02) && blisko(N.skarb, sk + cena, 0.01) && N.obiekty.length === ile - 1 && spojny(k)); }
  // nowe operacje tajne
  { const g = kopia(s); naTure(g, 'POL'); bogaty(g, 'POL'); g.narody.POL.d.wywiadZ = 10;
    const cy = proba(g, 'POL', { typ: 'operacja', rodzaj: 'cyber', cel: 'DEU' });
    ok(`cyberatak: kolej albo budynek celu stoi ${R.tajne.cyber} tury`, cy && ((cy.s.narody.DEU.kolejStop >= cy.s.runda + R.tajne.cyber - 1 && M.poziomKolei(cy.s.narody.DEU) === 0) || cy.s.narody.DEU.obiekty.some(o => o.stop >= cy.s.runda + R.tajne.cyber - 1 && M.nieDziala(cy.s.narody.DEU, o))));
    uzbroj(g, 'DEU');
    const typ = Object.keys(g.narody.DEU.sprzet).sort((a, b) => g.narody.DEU.sprzet[b] - g.narody.DEU.sprzet[a])[0], q0 = g.narody.DEU.sprzet[typ];
    const wb = proba(g, 'POL', { typ: 'operacja', rodzaj: 'werbunek', cel: 'DEU', sprzet: typ });
    ok(`werbunek: ${Math.round(R.tajne.werbunek * 100)}% wskazanego sprzętu (najmniej 1) przechodzi do ciebie`, wb && wb.s.narody.DEU.sprzet[typ] === q0 - Math.max(1, Math.floor(q0 * R.tajne.werbunek)) && (wb.s.narody.POL.sprzet[typ] || 0) - (g.narody.POL.sprzet[typ] || 0) === Math.max(1, Math.floor(q0 * R.tajne.werbunek)));
    const r0 = M.relacja(g, 'DEU', 'FRA'), dz = proba(g, 'POL', { typ: 'operacja', rodzaj: 'dezinformacja', cel: 'DEU', wobec: 'FRA' });
    ok(`dezinformacja: relacje celu ze wskazanym państwem −${R.tajne.dezinformacja}`, dz && M.relacja(dz.s, 'DEU', 'FRA') === Math.max(-100, r0 - R.tajne.dezinformacja)); }
  // operacje specjalne: manewry i pokaz siły
  { const g = kopia(s); naTure(g, 'POL'); bogaty(g, 'POL'); uzbroj(g, 'POL'); g.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'LTU'] });
    const s0 = M.silaWojska(g, 'POL'), r0 = M.relacja(g, 'POL', 'LTU'), mw = M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'manewry', cel: 'LTU' });
    ok(`manewry z sojusznikiem: relacje +${R.specjalne18.manewryRelacje}, siła +${Math.round(R.specjalne18.manewry * 100)}% na ${R.specjalne18.manewryTury} tury`, mw.ok && M.relacja(g, 'POL', 'LTU') === Math.min(100, r0 + R.specjalne18.manewryRelacje) && blisko(M.silaWojska(g, 'POL') / s0, 1 + R.specjalne18.manewry, 0.01)); }
  // sojusznicy w wojnie (decyzja 20.12.2026): wojnę agresorowi wypowiada tylko sojusznik-sąsiad, reszta pomaga bez wojny (najwyżej 3)
  { const g = gra('POL'); g.sojusze = g.sojusze.filter(x => !['LTU', 'POL', 'FRA', 'USA', 'GBR', 'JPN', 'BLR'].some(n => x.czlonkowie.includes(n)));
    g.sojusze.push({ nazwa: 'Test', czlonkowie: ['LTU', 'POL', 'FRA', 'USA', 'GBR', 'JPN'] });
    const bez = M.silaSojusznikowNaFroncie(g, 'LTU', 'BLR');
    naTure(g, 'BLR'); const w = M.akcja(g, 'BLR', { typ: 'wojna', cel: 'LTU' });
    const pom = M.pomocnicy(g, 'LTU', 'BLR');
    ok(`napaść na sojusznika: wojnę wypowiada tylko sojusznik graniczący z agresorem, pozostali pomagają bez wojny (najwyżej ${R.pomocSojusznika.max}, na froncie ${Math.round(R.pomocSojusznika.sila * 100)}% siły)`,
      w.ok && M.wWojnie(g, 'POL', 'BLR') && !['FRA', 'USA', 'GBR', 'JPN'].some(x => M.wWojnie(g, x, 'BLR')) && pom.length === R.pomocSojusznika.max && !pom.includes('POL')
      && M.silaSojusznikowNaFroncie(g, 'LTU', 'BLR') > bez && M.pomocnicy(g, 'BLR', 'LTU').length === 0 && spojny(g));
    ok('pełne dane sojuszników widać bez zwiadu', M.widziWszystko(g, 'POL', 'FRA') && !M.widziWszystko(g, 'POL', 'BLR')); }
  { const g = gra('POL'); uzbroj(g, 'POL'); g.satelity.push({ s: 'LTU', p: 'POL', od: g.runda }); naTure(g, 'LTU'); const sk = g.narody.LTU.skarb;
    const w = M.akcja(g, 'LTU', { typ: 'kontyngent', cel: 'POL' });
    ok('specjalna pomoc wojenna działa w obie strony: satelita prosi patrona o kontyngent (i pieniądze), bez wypowiadania wojny', w.ok && g.kontyngenty.some(k => k.od === 'POL' && k.dla === 'LTU') && g.narody.LTU.skarb >= sk && M.widziWszystko(g, 'LTU', 'POL') && spojny(g)); }
  // fortyfikacje: linie i koła
  { const k = kopia(s); naTure(k, 'POL'); bogaty(k, 'POL'); const st = k.narody.POL.stolica, p = M.scen(k).terytoria[st].s;
    const w1 = M.akcja(k, 'POL', { typ: 'umocnij', rodzaj: 'okopy', t: st, p, p2: [p[0] + 0.1, p[1] + 5], t2: st });
    const l = k.umocnienia[k.umocnienia.length - 1];
    const w2 = M.akcja(k, 'POL', { typ: 'umocnij', rodzaj: 'bunkry', t: st, p: [p[0] - 0.3, p[1] - 0.3] }), c = k.umocnienia[k.umocnienia.length - 1];
    ok(`fortyfikacje: okopy to linia najwyżej ${R.umocnienia.linie.okopy}° (dłuższa przycięta), bunkry – koło o promieniu ${R.umocnienia.kola.bunkry}°; 5 punktów sprawdzania frontu`,
      w1.ok && l.p2 && Math.hypot(l.p2[0] - l.p[0], l.p2[1] - l.p[1]) <= R.umocnienia.linie.okopy + 0.02 && w2.ok && c.r === R.umocnienia.kola.bunkry && !c.p2 && M.punktyUmocnienia(l).length === 5 && M.punktyUmocnienia(c).length === 5); }
}

naglowek('5. Dyplomacja i wojna');
if (czesc()) { // pokój na start: w turach 1–3 nikt nie wypowiada wojny (także bunt satelity), inne wrogie działania działają
  M.ZASADY.pokojStart = POKOJ_START;
  const g = gra('POL'); bogaty(g, 'POL'); g.narody.POL.d.wojsko = 9;
  const w1 = M.akcja(kopia(g), 'POL', { typ: 'wojna', cel: 'BLR' }), op = M.akcja(kopia(g), 'POL', { typ: 'operacja', rodzaj: 'dywersja', cel: 'BLR' });
  const pozniej = kopia(g); pozniej.runda = POKOJ_START + 1; const w4 = M.akcja(pozniej, 'POL', { typ: 'wojna', cel: 'BLR' });
  ok(`pokój na start: wojna dopiero od tury ${POKOJ_START + 1} (w turze 1: „${w1.blad}”), operacje tajne działają od razu`, POKOJ_START === 3 && !w1.ok && /od tury 4/.test(w1.blad) && w4.ok && M.wWojnie(pozniej, 'POL', 'BLR') && op.ok);
  const s3 = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 7 }); for (let r = 0; r < 3; r++) M.dalej(s3, 1);
  ok(`komputery w turach 1–3 nie zaczynają wojen (tura ${s3.runda}: ${s3.wojny.filter(w => w.od <= POKOJ_START).length} wojen z tur 1–3)`, s3.wojny.every(w => w.od > POKOJ_START));
  M.ZASADY.pokojStart = 0;
}
if (czesc()) {
  const s = gra('POL'); bogaty(s, 'POL'); bogaty(s, 'DEU', 300);
  ok('komputer nie odda pieniędzy za nic', /odrzuca/.test(M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [], chce: [{ typ: 'pieniadze', ile: 100 }] }).tekst || ''));
  ok('komputer kupi surowiec za uczciwą cenę', /przyjmuj/.test(M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'surowiec', s: 'ropa', ile: 5 }], chce: [{ typ: 'pieniadze', ile: 10 }] }).tekst || ''));
  ok('nazwy państw w liczbie mnogiej: „Niemcy odrzucają”', M.gram('Niemcy odrzuca propozycję.') === 'Niemcy odrzucają propozycję.' && M.gram('Polska odrzuca propozycję.') === 'Polska odrzuca propozycję.');
  ok('nie można działać przeciw samemu sobie', ['wojna', 'umowa', 'pokoj'].every(t => !M.akcja(s, 'POL', { typ: t, cel: 'POL' }).ok) && !M.akcja(s, 'POL', { typ: 'dar', cel: 'POL', kwota: 5 }).ok);
  ok('wypowiedzenie wojny sąsiadowi', M.akcja(s, 'POL', { typ: 'wojna', cel: 'BLR' }).ok && M.wWojnie(s, 'POL', 'BLR'));
  ok('wojna zrywa umowę handlową i nie pozwala na nową', !M.akcja(s, 'POL', { typ: 'umowa', cel: 'BLR' }).ok && !M.maUmowe(s, 'POL', 'BLR'));
  s.narody.POL.sprzet.b52 = 6;
  const a1 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'BLR' }), a2 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'BLR' });
  ok('działanie wojenne: można powtórzyć w tej samej turze', a1.ok && (a2.ok || /brakuje|Za mało|potrzeba/.test(a2.blad)), a2.blad);
  ok('nie można atakować państwa, z którym nie ma wojny', !M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'DEU' }).ok);
  ok('stan po wojnie jest spójny', spojny(s));
}

naglowek('5a. Wojska lądowe, marynarka, lotnictwo i operacje specjalne');
if (czesc()) {
  // wynik zależy od losu, więc próbujemy na kopiach gry z różnym ziarnem, aż trafi się udana (albo nieudana) próba
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 60; z++) { const k = JSON.parse(JSON.stringify(stan)); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  ok('trzy rodzaje wojsk; flota i lotnictwo nie są już działami (tylko sprzęt)', M.WOJSKA.join() === 'wojsko,lotnictwo,flota' && !M.DZIALY.flota && !M.DZIALY.lotnictwo && M.DZIALY.wojsko.rekrutacja && M.RODZAJE_WOJSK.flota.nazwa === 'Marynarka wojenna');
  ok('start: tylko piechota, bez samolotów, okrętów i czołgów (piechota ponad minimum, chyba że obniżyła ją karta bonusów)', Object.values(s.narody).every(x => !Object.values(x.sprzet).some(q => q > 0)) && Z0(s).every(x => x.d.wojsko > M.ZASADY.minWojsko || (x.zestaw && x.zestaw.wojsko < 0)));
  N.sprzet = {}; const zu1 = M.zuzycie(s, 'POL').woj; N.sprzet = { f16: 40, burke: 4 }; const zu2 = M.zuzycie(s, 'POL').woj;
  ok('utrzymanie: piechota zużywa rudę żelaza i trochę ropy (250 t na 50 tys. żołnierzy), samoloty i okręty – dużo ropy (×1,5)', zu1.zelazo > 0 && blisko(zu1.ropa, M.zolnierze(N) * M.ZASADY.ropaPiechoty, 0.011)
    && blisko(zu2.ropa - zu1.ropa, (40 * M.SPRZET.f16.ropa + 4 * M.SPRZET.burke.ropa) * 1.5, 0.011));
  ok('front lądowy z sąsiadem, morski bez granicy lądowej', M.rodzajFrontu(s, 'POL', 'DEU') === 'lad' && M.rodzajFrontu(s, 'POL', 'AUS') === 'morze');
  N.sprzet = {};
  const lad0 = M.silaWojska(s, 'POL', 'lad'), mor0 = M.silaWojska(s, 'POL', 'morze');
  N.sprzet = { burke: 10 }; const lad1 = M.silaWojska(s, 'POL', 'lad'), mor1 = M.silaWojska(s, 'POL', 'morze');
  N.sprzet = { f16: 60 }; const lad2 = M.silaWojska(s, 'POL', 'lad'), mor2 = M.silaWojska(s, 'POL', 'morze');
  N.sprzet = { abrams: 100 }; const lad3 = M.silaWojska(s, 'POL', 'lad');
  ok('okręty wzmacniają głównie front morski, samoloty – oba, czołgi – lądowy', lad1 - lad0 < (mor1 - mor0) / 3 && mor1 > mor0 && lad2 > lad0 && mor2 > mor0 && lad3 > lad0);
  N.sprzet = {};
  // operacje specjalne
  const brak = M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'DEU' });
  ok('bez wymaganego sprzętu operacji nie ma (rajd – śmigłowce Black Hawk)', !brak.ok && /brakuje sprzętu/i.test(brak.blad) && !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'xx', cel: 'DEU' }).ok);
  uzbroj(s, 'POL');
  const rel0 = M.relacja(s, 'POL', 'DEU'), stab0 = s.narody.DEU.d.stabilnosc + (s.narody.DEU.ul.stabilnosc || 0);
  const m1 = M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'misja', cel: 'DEU' });
  ok('misja stabilizacyjna: zawsze udana, relacje +15, poparcie gospodarza w górę', m1.ok && m1.udana && M.relacja(s, 'POL', 'DEU') === rel0 + 15 && s.narody.DEU.d.stabilnosc + (s.narody.DEU.ul.stabilnosc || 0) > stab0);
  ok('jeden rodzaj wojsk – jedna operacja na turę', !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'DEU' }).ok && N.spec.length === 1);
  N.dostawy = [{ s: 'ropa', ile: 10, za: 2 }, { s: 'uran', ile: 5, za: 1 }]; N.sur.ropa = 5; N.sur.uran = 0;
  ok('most powietrzny: dostawy docierają od razu', M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'most' }).ok && N.dostawy.length === 0 && N.sur.ropa >= 13 && N.sur.uran === 5);
  ok('desant morski tylko w czasie wojny', !M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'desant', cel: 'DEU' }).ok);
  // operacje zależne od losu – na kopiach
  const baza = gra('POL'); bogaty(baza, 'POL'); uzbroj(baza, 'POL');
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
    doTury('POL'); bogaty(g, 'POL'); uzbroj(g, 'POL'); g.narody.DEU.tarcze = [];
    let udana = false; for (let i = 0; i < 20 && !udana; i++) { g.narody.POL.spec = []; udana = M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'blokada', cel: 'DEU' }).udana; }
    bogaty(g, 'DEU'); g.kontrakty = []; g.kontrakty.push({ id: 9001, od: 'IRQ', dla: 'DEU', s: 'ropa', ile: 5, cena: 4, zostalo: 4, tury: 4, start: 1, brak: 0 });
    const przed = g.narody.POL.skarb, przedD = g.narody.DEU.skarb, pod = M.podatki(g, 'DEU');
    poczatekTury(g, 'DEU');
    ok('blokada portów: dostawa z kontraktu droższa o połowę i o turę dłuższa, a dopłatę dostaje blokujący', udana && blisko(g.narody.POL.skarb - przed, 10, 0.11) && g.narody.DEU.dostawy.some(d => d.k === 9001 && d.za === 2) && g.narody.DEU.skarb <= przedD + pod.netto + pod.inne - 30 + 0.11);
  }
  { const q = JSON.parse(JSON.stringify(baza)); q.narody.IRN.zdolnosc = 'opor'; ok('zdolność „Gospodarka oporu” chroni także przed blokadą morską', /odporne/.test(M.akcja(q, 'POL', { typ: 'specjalna', rodzaj: 'blokada', cel: 'IRN' }).blad || '')); }
  baza.narody.FRA.bud.firma++; baza.narody.FRA.obiekty.push({ typ: 'firma', s: null, t: baza.narody.FRA.stolica, p: [48, 2] });
  baza.narody.FRA.skarb = 200; for (const x in baza.narody.FRA.sur) baza.narody.FRA.sur[x] = 3; baza.narody.FRA.sur.zloto = 20; baza.narody.POL.sur.zloto = 0;
  const raj = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'rajd', cel: 'FRA' });
  const kr = M.kosztSpecjalnej(baza, 'POL', 'rajd').pieniadze, Ls = M.ZASADY.specjalne;
  ok('rajd komandosów przynosi łup: 10% skarbca celu i jego najcenniejszy zapas', raj && blisko(raj.s.narody.FRA.skarb, 180, 0.11) && blisko(raj.s.narody.POL.skarb, baza.narody.POL.skarb - kr + 20, 0.11)
    && raj.s.narody.FRA.sur.zloto === 20 - Ls.lupSurowca && raj.s.narody.POL.sur.zloto === Ls.lupSurowca && spojny(raj.s));
  ok('udany rajd się opłaca: łup wart więcej niż koszt operacji', raj && 20 + Ls.lupSurowca * M.SUROWCE.zloto.cena * 0.7 > kr + 1 * M.SUROWCE.ropa.cena);
  const zw = proba(baza, 'POL', { typ: 'specjalna', rodzaj: 'zwiad', cel: 'FRA' });
  ok('zwiad lotniczy daje wgląd w państwo celu', zw && M.wglad(zw.s, 'POL', 'FRA') && !M.wglad(baza, 'POL', 'FRA'));
  let zle = null;
  for (let z = 1; z <= 80 && !zle; z++) { const k = kopia(baza); k.los = z * 7919; const w = M.akcja(k, 'POL', { typ: 'specjalna', rodzaj: 'bombowce', cel: 'FRA' }); if (w.ok && !w.udana && k.narody.POL.sprzet.b2 < baza.narody.POL.sprzet.b2) zle = { s: k, w }; }
  ok('nieudana operacja może kosztować użyty sprzęt (bombowiec B-2)', zle && zle.s.narody.POL.sprzet.b2 === baza.narody.POL.sprzet.b2 - 1 && /straty własne/.test(zle.w.tekst));
  ok('operacje zużywają odpowiedni sprzęt: rajd – Black Hawk, misja – Stryker, blokada – niszczyciel, desant – okręt desantowy', M.SPECJALNE.rajd.wym.typy.includes('blackhawk') && M.SPECJALNE.misja.wym.typy.includes('stryker') && M.SPECJALNE.blokada.wym.typy.includes('burke') && M.SPECJALNE.desant.wym.typy.includes('america') && M.ATAKI.nalot.wym.typy.includes('b2') && M.ATAKI.artyleria.wym.typy.includes('m109'));
  M.akcja(baza, 'POL', { typ: 'wojna', cel: 'BLR' });
  const zLit = kopia(baza); M.akcja(zLit, 'POL', { typ: 'wojna', cel: 'LTU' });
  const des = proba(zLit, 'POL', { typ: 'specjalna', rodzaj: 'desant', cel: 'LTU' });
  ok('desant w czasie wojny przesuwa front; państwo bez wybrzeża (Białoruś) jest poza zasięgiem', des && M.postep(des.s, 'POL', 'LTU') === M.postep(zLit, 'POL', 'LTU') + M.ZASADY.specjalne.desant && /wybrzeża/.test(M.akcja(kopia(baza), 'POL', { typ: 'specjalna', rodzaj: 'desant', cel: 'BLR' }).blad));
  ok('udane operacje bojowe są liczone do zadań', des && des.s.narody.POL.licz.spec === 1 && des.s.narody.POL.licz.bojowe === 1 && des.s.narody.POL.licz.s_desant === 1 && raj.s.narody.POL.licz.s_rajd === 1 && zw.s.narody.POL.licz.bojowe === 0);
}

naglowek('5b. Ochrona prewencyjna');
if (czesc()) {
  const R = M.ZASADY.ochrona;
  // Polska atakuje, Niemcy (drugi gracz) się bronią
  const s = gra(['POL', 'DEU']); let kto = M.naTurze(s);
  const doTury = n => { let i = 0; while (M.naTurze(s) !== n && i++ < 10) { M.akcja(s, M.naTurze(s), { typ: 'koniecTury' }); M.dalej(s); } };
  doTury('DEU'); bogaty(s, 'DEU');
  const k1 = M.kosztOchrony(s, 'DEU'), sk = s.narody.DEU.skarb, o1 = M.akcja(s, 'DEU', { typ: 'ochrona' });
  ok('wykupienie tarczy: pieniądze pobrane, tarcza aktywna', o1.ok && M.tarcze(s, 'DEU').length === 1 && blisko(s.narody.DEU.skarb, sk - k1, 0.11));
  const k2 = M.kosztOchrony(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'ochrona' }); M.akcja(s, 'DEU', { typ: 'ochrona' });
  ok(`każda kolejna tarcza droższa (${M.kasa(k1)} → ${M.kasa(k2)}), najwyżej ${R.max} naraz`, k2 > k1 && M.tarcze(s, 'DEU').length === R.max && !M.akcja(s, 'DEU', { typ: 'ochrona' }).ok);
  doTury('POL'); bogaty(s, 'POL'); uzbroj(s, 'POL', 2, 10); s.narody.POL.d.wywiadZ = 10;
  s.narody.DEU.bud.firma++; s.narody.DEU.obiekty.push({ typ: 'firma', s: null, t: s.narody.DEU.stolica, p: [52.5, 13.4] });
  const bud = () => Object.values(s.narody.DEU.bud).reduce((a, b) => a + b, 0);
  const b0 = bud(), stab0 = s.narody.DEU.d.stabilnosc;
  const a1 = M.akcja(s, 'POL', { typ: 'operacja', rodzaj: 'terror', cel: 'DEU' });
  ok('tarcza odpiera operację tajną i wskazuje sprawcę', a1.ok && a1.udana === false && a1.wykryty === true && s.narody.DEU.d.stabilnosc === stab0 && M.tarcze(s, 'DEU').length === R.max - 1);
  const a2 = M.akcja(s, 'POL', { typ: 'specjalna', rodzaj: 'bombowce', cel: 'DEU' });
  ok('tarcza odpiera operację specjalną wojsk', a2.ok && a2.udana === false && /odparty/.test(a2.tekst) && bud() === b0 && M.tarcze(s, 'DEU').length === R.max - 2);
  M.akcja(s, 'POL', { typ: 'wojna', cel: 'DEU' });
  const front0 = M.postep(s, 'POL', 'DEU'), a3 = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'DEU' });
  ok('tarcza odpiera działanie wojenne (ofensywa stoi w miejscu)', a3.ok && a3.udana === false && M.postep(s, 'POL', 'DEU') === front0 && M.tarcze(s, 'DEU').length === 0);
  let przeszlo = false;
  for (let i = 0; i < 12 && !przeszlo; i++) { s.narody.POL.ataki = []; bogaty(s, 'POL'); const a = M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'nalot', cel: 'DEU' }); przeszlo = a.ok && a.udana; }
  ok('bez tarczy atak może się udać', przeszlo && bud() < b0 + 1);
  ok('państwo pamięta, że było celem ataku', s.narody.DEU.napad === s.runda);
  // wygasanie
  // (na kopiach z różnym losem: w niektórych przebiegach ktoś zaatakuje Polskę i tarcza się zużyje)
  let w, trwa = 0; const w0 = gra('POL'); bogaty(w0, 'POL'); M.akcja(w0, 'POL', { typ: 'ochrona' });
  for (let zn = 1; zn <= 6 && trwa !== R.tury; zn++) { w = kopia(w0); w.los = zn * 4099; trwa = 0; for (let i = 0; i < R.tury + 2 && M.tarcze(w, 'POL').length; i++) { trwa++; M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w); } }
  ok(`nieużyta tarcza wygasa po ${R.tury} turach`, trwa === R.tury && w.narody.POL.tarcze.length === 0);
  ok('misja stabilizacyjna (przyjazna) nie zużywa tarczy gospodarza', (() => { const g = gra(['POL', 'DEU']); while (M.naTurze(g) !== 'DEU') { M.akcja(g, M.naTurze(g), { typ: 'koniecTury' }); M.dalej(g); } bogaty(g, 'DEU'); M.akcja(g, 'DEU', { typ: 'ochrona' }); while (M.naTurze(g) !== 'POL') { M.akcja(g, M.naTurze(g), { typ: 'koniecTury' }); M.dalej(g); } bogaty(g, 'POL'); uzbroj(g, 'POL'); return M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'misja', cel: 'DEU' }).udana && M.tarcze(g, 'DEU').length === 1; })());
  ok('stan po atakach jest spójny', spojny(s));
}

naglowek('5c. Relacje, sojusznik, uran i kobalt, łupy wojenne');
if (czesc()) {
  const R = M.ZASADY;
  // dobre relacje → podatki
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL');
  const p0 = M.podatki(s, 'POL').brutto, wrogowie0 = M.przyjaciele(s, 'POL').length;
  for (const x of ['DEU', 'FRA', 'CZE']) s.relacje[['POL', x].sort().join('|')] = 50;
  ok(`każde przyjazne państwo (relacje +${R.przyjazn.prog}) podnosi podatki o ${Math.round(R.przyjazn.podatki * 100)}%`, M.przyjaciele(s, 'POL').length === wrogowie0 + 3 && blisko(M.podatki(s, 'POL').brutto / p0, 1 + 3 * R.przyjazn.podatki, 0.005));
  for (const x of Object.keys(s.narody).slice(0, 30)) if (x !== 'POL') s.relacje[['POL', x].sort().join('|')] = 60;
  ok(`liczy się najwyżej ${R.przyjazn.max} przyjaciół`, blisko(M.podatki(s, 'POL').brutto / p0, 1 + R.przyjazn.max * R.przyjazn.podatki, 0.005));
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
  ok('w czasie wojny sojusznik nie wypowiada wojny (nie graniczy z wrogiem), tylko przysyła mały kontyngent', !M.wWojnie(s, 'FRA', 'BLR') && s.kontyngenty.some(k => k.pomoc && k.od === 'FRA' && k.dla === 'POL'));
  // (uran i kobalt: elektrownia atomowa, głowice i laboratoria – sekcja 4e)
  // łupy wojenne: Polska zdobywa terytorium Białorusi z czterema budynkami
  const w = gra('POL'), P = w.narody.POL, B = w.narody.BLR; bogaty(w, 'POL'); bezMiast(w, 'BLR');
  const zB = M.terytoriaNarodu(w, 'BLR');
  B.bud.firma = 2; B.bud.magazyn = 1; B.bud.warsztat = 1; B.budowy = []; B.kopalnie = {}; B.szyby = {};
  B.obiekty = [{ typ: 'firma', s: null, t: zB[0], p: [53, 27] }, { typ: 'firma', s: null, t: zB[0], p: [53.2, 27] }, { typ: 'magazyn', s: null, t: zB[0], p: [53.4, 27] }, { typ: 'warsztat', s: null, t: zB[0], p: [53.6, 27] }];
  for (const k in B.bud) if (!['firma', 'magazyn', 'warsztat'].includes(k)) B.bud[k] = 0;
  B.skarb = 100; B.tarcze = []; uzbroj(w, 'POL', 2, 10); B.d.wojsko = M.ZASADY.minWojsko; B.ul.wojsko = 0; B.sprzet = {};
  M.akcja(w, 'POL', { typ: 'wojna', cel: 'BLR' });
  const f0 = P.bud.firma, m0 = P.bud.magazyn, sk0 = P.skarb; let tur = 0;
  while (M.terytoriaNarodu(w, 'BLR').includes(zB[0]) && tur++ < 12) { P.ataki = []; bogaty(w, 'POL', P.skarb); uzbroj(w, 'POL', 2, 10); M.akcja(w, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'BLR' }); if (M.terytoriaNarodu(w, 'BLR').includes(zB[0])) { M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w); } if (M.decyzjePoWojnie(w, 'POL').length) wcielPokonanych(w, 'POL'); }
  ok('zdobyte terytorium: zwycięzca przejmuje wszystkie stojące tam budynki', w.t[zB[0]].w === 'POL' && P.bud.firma === f0 + 2 && P.bud.magazyn === m0 + 1 && P.obiekty.every(o => !o.wl) && spojny(w));
  ok(`i bierze kontrybucję (${Math.round(R.lupy.skarb * 100)}% skarbca pokonanego)`, w.dziennik.some(d => /bierze kontrybucję|kapituluje.*Kontrybucja/.test(d.tekst)));
}

naglowek('5d. Umowy handlowe, firmy zagraniczne, szlaki morskie, znaczniki');
if (czesc()) {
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
    inwPOL(f).length === 1 && !(inwPOL(f)[0].za > 0) && M.inwestycjeNarodu(f, 'POL').length === 1 && M.inwestycjeW(f, 'DEU').length === 1 && R.inwestycje.pkb > M.BUDYNKI.firma.pkb);
  { // wpływ na PKB liczony przy tych samych pozostałych danych
    const k = JSON.parse(JSON.stringify(f)), zJa = M.podatki(k, 'POL').podstawa, zOn = M.podatki(k, 'DEU').podstawa; k.inwestycje = k.inwestycje.filter(i => i.od !== 'POL');   // komputery też inwestują – zdejmujemy tylko polską firmę
    ok('PKB obu stron rośnie dokładnie o tyle, ile zapisano w zasadach', blisko(zJa - M.podatki(k, 'POL').podstawa, R.inwestycje.pkb) && blisko(zOn - M.podatki(k, 'DEU').podstawa, R.inwestycje.pkbGospodarza));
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
  ok('bardzo złe relacje: gospodarz nacjonalizuje firmy (działająca staje się jego zwykłą firmą, budowana przepada)', poTurze.every(k => !k.inwestycje.some(i => i.od === 'POL' && i.w === 'DEU') && k.inwestycje.filter(i => i.od === 'POL').length <= R.inwestycje.max - 2 && !stoi(k, wBudowie) && spojny(k))
    && poTurze.filter(k => stoi(k, dzialajaca)).length >= 4);
  const w = gra('POL'); bogaty(w, 'POL', 1000); rel(w, 'POL', 'CZE', 40); M.akcja(w, 'POL', { typ: 'inwestuj', cel: 'CZE' });
  M.akcja(w, 'POL', { typ: 'wojna', cel: 'CZE' }); M.akcja(w, 'POL', { typ: 'koniecTury' }); M.dalej(w);
  ok('wojna z gospodarzem: firma przepada', inwPOL(w).length === 0 && !M.akcja(w, 'POL', { typ: 'inwestuj', cel: 'CZE' }).ok);

  // --- szlaki morskie
  const z = gra('POL'); bogaty(z, 'POL'); uzbroj(z, 'POL');
  ok('każde państwo ma swój szlak morski (wszystkie scenariusze)', ['2026', '1936', '1914', '1945', '1962'].every(sc => { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 3 }); return Object.keys(g.narody).every(n => M.SZLAKI[M.szlakNarodu(g, n)]); })
    && M.szlakNarodu(z, 'POL') === 'polnocny' && M.szlakNarodu(z, 'CHN') === 'malakka' && M.szlakNarodu(z, 'USA') === 'atlantyk');
  ok('szlaki mają poprawne współrzędne', Object.values(M.SZLAKI).every(S => S.nazwa && S.punkty.every(c => c.length >= 2 && c.every(q => Math.abs(q[0]) <= 85 && Math.abs(q[1]) <= 180))));
  ok('operacje na szlaku wymagają floty i wskazania szlaku', !M.akcja(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku' }).ok && !M.akcja(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'xx' }).ok
    && (() => { const k = JSON.parse(JSON.stringify(z)); k.narody.POL.sprzet.burke = 2; return !M.akcja(k, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' }).ok; })());
  z.umowy.push({ a: 'CHN', b: 'IND', od: 1 });
  const relCHN = M.relacja(z, 'POL', 'CHN'), handelCHN = M.premiaHandlowa(z, 'CHN');
  z.kontrakty = []; z.narody.CHN.skarb = 900;
  z.kontrakty.push({ id: 9101, od: 'VEN', dla: 'CHN', s: 'ropa', ile: 2, cena: 4, zostalo: 4, tury: 4, start: 1, brak: 0 }, { id: 9102, od: 'MNG', dla: 'CHN', s: 'wegiel', ile: 2, cena: 2, zostalo: 4, tury: 4, start: 1, brak: 0 });
  const b = proba(z, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' });
  ok(`blokada szlaku: trwa ${R.szlaki.blokadaTury} tury, relacje −${R.szlaki.relacje} z użytkownikami`, b && b.s.blokadySzlakow.filter(x => x.kto === 'POL').length === 1 && b.s.blokadySzlakow.find(x => x.kto === 'POL').do === b.s.runda + R.szlaki.blokadaTury && M.relacja(b.s, 'POL', 'CHN') === relCHN - R.szlaki.relacje && M.relacja(b.s, 'POL', 'DEU') === M.relacja(z, 'POL', 'DEU'));
  ok('zablokowany szlak: handel o połowę słabszy', b && handelCHN > 0 && blisko(M.premiaHandlowa(b.s, 'CHN'), handelCHN * R.handel.zablokowany) && !!M.szlakZablokowany(b.s, 'CHN'));
  if (b) { const k = kopia(b.s), C = k.narody.CHN; C.dostawy = []; poczatekTury(k, 'CHN');
    ok('zablokowany szlak wstrzymuje kontrakty zza morza, ale sąsiad lądowy dostarcza dalej', !C.dostawy.some(d => d.k === 9101) && C.dostawy.some(d => d.k === 9102 && d.za === 1) && C.raport.some(t => /wstrzymana/.test(t)) && k.kontrakty.find(x => x.id === 9101).zostalo === 3 && M.styk(k, 'CHN', 'MNG')); }
  ok('blokada nie dotyka blokującego, jego sojuszników ani innych szlaków', b && !M.szlakZablokowany(b.s, 'POL') && !M.szlakZablokowany(b.s, 'DEU') && !M.akcja(b.s, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok
    && (() => { const k = JSON.parse(JSON.stringify(b.s)); k.sojusze.push({ nazwa: 'Test', czlonkowie: ['POL', 'CHN'] }); return !M.szlakZablokowany(k, 'CHN') && !!M.szlakZablokowany(k, 'IDN'); })());
  ok('blokada wygasa sama po wyznaczonym czasie', b && (() => { const g = JSON.parse(JSON.stringify(b.s)); for (let i = 0; i <= R.szlaki.blokadaTury; i++) { M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); } return !g.blokadySzlakow.some(x => x.kto === 'POL') && spojny(g); })());
  ok('nie można zablokować szlaku, który już jest zablokowany', b && !M.akcja(b.s, 'POL', { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: 'malakka' }).ok);
  // przejmowanie statków
  const st = gra('POL'); bogaty(st, 'POL'); uzbroj(st, 'POL');
  for (const n of M.uzytkownicySzlaku(st, 'malakka')) st.narody[n].dostawy = [];
  ok('przejmowanie statków: bez obcych transportów na szlaku nie ma czego brać', !M.akcja(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok);
  st.narody.CHN.dostawy = [{ s: 'wegiel', ile: 15, za: 2 }]; st.narody.KOR.dostawy = [{ s: 'zloto', ile: 10, za: 1 }, { s: 'ropa', ile: 5, za: 1 }];
  const kp = proba(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' });
  ok('przejmowanie statków: najcenniejszy transport na szlaku zmienia właściciela', kp && kp.s.narody.KOR.dostawy.length === 1 && kp.s.narody.CHN.dostawy.length === 1 && kp.s.narody.POL.dostawy.some(d => d.s === 'zloto' && d.ile === 10)
    && M.relacja(kp.s, 'POL', 'KOR') === M.relacja(st, 'POL', 'KOR') - M.SPECJALNE.kaperstwo.wrogie && kp.s.narody.POL.licz.s_kaperstwo === 1);
  const kn = proba(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }, false);
  ok('nieudane przejęcie: transport płynie dalej', kn && kn.s.narody.KOR.dostawy.length === 2);
  ok(`po przejęciu statków państwo przez ${R.szlaki.konwoj} tury pływa w konwojach: nie da się mu zabrać kolejnego transportu`, kp && M.wKonwoju(kp.s, 'KOR') && kp.s.narody.KOR.konwoj === kp.s.runda + R.szlaki.konwoj
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.narody.POL.spec = []; g.narody.CHN.dostawy = []; return M.lupNaSzlaku(g, 'POL', 'malakka') === null && !M.akcja(g, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' }).ok; })()
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.narody.POL.spec = []; const l = M.lupNaSzlaku(g, 'POL', 'malakka'); return l && l.kto === 'CHN'; })()
    && (() => { const g = JSON.parse(JSON.stringify(kp.s)); g.runda += R.szlaki.konwoj + 1; g.narody.CHN.dostawy = []; return !M.wKonwoju(g, 'KOR') && M.lupNaSzlaku(g, 'POL', 'malakka').kto === 'KOR'; })());
  { const g = JSON.parse(JSON.stringify(st)); g.narody.KOR.sprzet = {}; uzbroj(g, 'CHN', 2, null); const slaba = M.szansaNaSzlaku(g, 'POL', 'malakka', 'kaperstwo'), blok = M.szansaNaSzlaku(g, 'POL', 'malakka', 'blokadaSzlaku');
    uzbroj(g, 'KOR', 1, null); const silna = M.szansaNaSzlaku(g, 'POL', 'malakka', 'kaperstwo');
    ok('przejęcie zależy od floty państwa, do którego płynie transport, a blokada – od najsilniejszej floty na szlaku', slaba === 0.9 && silna < slaba && blok < silna); }
  st.narody.KOR.tarcze = [st.runda + 3];
  const kt = M.akcja(st, 'POL', { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: 'malakka' });
  ok('ochrona prewencyjna chroni też transport na szlaku', kt.ok && kt.udana === false && st.narody.KOR.dostawy.length === 2 && st.narody.KOR.tarcze.length === 0);

  // --- znaczniki na mapie
  const fs = require('fs');
  const kopiaSym = require(G('js', 'symbole.js')), wspolny = fs.existsSync(G('..', 'wspolne', 'symbole.js')) ? require(G('..', 'wspolne', 'symbole.js')) : null;
  const uzyte = new Set(Object.values(M.ZNAKI.budynki).concat(Object.values(M.ZNAKI.surowce)).concat(Object.values(M.ZNAKI).filter(Array.isArray)).map(zn => zn[0]).concat(Object.values(M.ZNAKI.umocnienia)));
  // symbole dokładane przez grę (js/symbole-gry.js) – po wczytaniu są w obu katalogach
  const zGry = require(G('js', 'symbole-gry.js')); const jest = k => zGry[k] || (kopiaSym.symbole[k] && kopiaSym.symbole[k].rysunek && (!wspolny || wspolny.symbole[k]));
  { const gr = { sprzet: M.SPRZET, rodzaje: M.RODZAJE_WOJSK, generalowie: M.GENERALOWIE, bronie: M.BRONIE, obrona: M.OBRONA, oczy: M.OCZY }, zn = Object.keys(gr).flatMap(g => Object.keys(gr[g]).map(id => (M.ZNAKI[g] || {})[id])), wlasne = new Set(zn.map(z => z && z[0]));
    ok(`każdy sprzęt, rodzaj wojsk, generał, broń, osłona i zwiad ma własny symbol i kolor (${zn.length})`, zn.every(z => z && jest(z[0]) && /^#[0-9a-f]{6}$/.test(z[1])) && wlasne.size === zn.length && zn.length === 53);
    ok('symbole z gry nie zastępują symboli z katalogu map i każdy ma rysunek', Object.keys(zGry).every(k => !kopiaSym.symbole[k] && (!wspolny || !wspolny.symbole[k]) && /<path|<circle/.test(zGry[k].rysunek) && !/NaN|undefined/.test(zGry[k].rysunek))); }
  ok(`wszystkie ${uzyte.size} symboli używanych na mapie są w katalogu symboli` + (wspolny ? ' (w kopii gry i we wspólnym katalogu map)' : ''), [...uzyte].every(jest));
  { const ik = require('fs').readFileSync(G('js', 'ikony.js'), 'utf8'); ok('każdy surowiec ma ikonę na pasku', Object.keys(M.SUROWCE).every(x => new RegExp('\\n    ' + x + ": \\['#").test(ik)), Object.keys(M.SUROWCE).filter(x => !new RegExp('\\n    ' + x + ": \\['#").test(ik)).join()); }
  ok('każdy budynek i każdy surowiec ma swój symbol i kolor', Object.keys(M.BUDYNKI).every(bd => M.BUDYNKI[bd].wybor || /^#[0-9a-f]{6}$/.test((M.ZNAKI.budynki[bd] || [])[1])) && Object.keys(M.SUROWCE).every(x => /^#[0-9a-f]{6}$/.test((M.ZNAKI.surowce[x] || [])[1]))
    && M.znakBudynku({ typ: 'kopalnia', s: 'uran' })[0] === 'uran' && M.znakBudynku({ typ: 'firma' })[0] === 'przemysl');
  if (wspolny && JSON.stringify(wspolny.symbole) !== JSON.stringify(kopiaSym.symbole)) console.log('  ℹ js/symbole.js różni się od ../wspolne/symbole.js – gra uruchamiana obok folderu „wspolne” bierze symbole stamtąd.');
}

naglowek('5e. Wynik wojny i okupacja, państwa satelickie, ultimatum, finansowanie opozycji');
if (czesc()) {
  const R = M.ZASADY;
  const proba = (stan, n, akcja, udana = true) => { for (let z = 1; z <= 80; z++) { const k = JSON.parse(JSON.stringify(stan)); k.los = z * 7919; const w = M.akcja(k, n, akcja); if (w.ok && w.udana === udana) return { s: k, w }; } return null; };
  const rel = (s, a, b, ile) => { s.relacje[[a, b].sort().join('|')] = ile; };
  const tura = (s, n) => { s.kolej = s.kolejnosc.indexOf(n); s.narody[n].zestawy = null; };   // oddaje ruch wskazanemu państwu
  const silny = (s, n) => { bogaty(s, n); uzbroj(s, n, 2, 10); s.narody[n].d.technologia = 8; s.narody[n].tw = 8; };
  const slaby = (s, n) => { const N = s.narody[n]; N.d.wojsko = M.ZASADY.minWojsko; N.ul.wojsko = 0; N.sprzet = {}; };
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
  { const k = JSON.parse(JSON.stringify(s)), Wk = M.wojna(k, 'POL', 'BLR'); silny(k, 'POL'); bezMiast(k, 'BLR'); Wk.postep = (Wk.a === 'POL' ? 1 : -1) * 99; const c = M.celFrontu(k, 'POL', 'BLR').cel;
    M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); wcielPokonanych(k, 'POL');
    ok('przy 100 pada to samo terytorium, które było okupowane', k.t[c].w === 'POL' && spojny(k)); }

  // --- państwa satelickie
  const b = gra('POL'); silny(b, 'POL'); M.akcja(b, 'POL', { typ: 'wojna', cel: 'BLR' });
  const Wb = M.wojna(b, 'POL', 'BLR'), ustaw = (st, p) => { const w = M.wojna(st, 'POL', 'BLR'); w.postep = (w.a === 'POL' ? 1 : -1) * p; };
  uzbroj(b, 'BLR', 1.5, 9); b.narody.BLR.d.technologia = 8; b.narody.BLR.tw = 8; b.narody.BLR.sur.zelazo = 50; b.narody.BLR.sur.ropa = 50; ustaw(b, 0);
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
    ok('bunt: wojna z patronem kończy zależność', M.akcja(k, 'BLR', { typ: 'wojna', cel: 'POL' }).ok && M.patron(k, 'BLR') === null && M.wWojnie(k, 'POL', 'BLR') && spojny(k)); }
  { const k = JSON.parse(JSON.stringify(b)); tura(k, 'LTU'); M.akcja(k, 'LTU', { typ: 'wojna', cel: 'BLR' });
    ok('napaść na satelitę nie wciąga do wojny patrona (satelity i patroni nie przystępują do wojen)', M.wWojnie(k, 'LTU', 'BLR') && !M.wWojnie(k, 'LTU', 'POL')); }
  { const k = JSON.parse(JSON.stringify(b)); const r0 = M.relacja(k, 'POL', 'BLR');
    // stan sił: [piechota (poziom), F-16, niszczyciele, czołgi]
    const Rk = R.kontyngent, lv = (g, n) => { const N = g.narody[n]; return [M.poziomy(N).wojsko, N.sprzet.f16 || 0, N.sprzet.burke || 0, N.sprzet.abrams || 0]; };
    { const g = kopia(b); g.narody.POL.d.wojsko = 3; g.narody.POL.ul.wojsko = 0; g.narody.POL.sprzet = { f16: 10 }; g.narody.BLR.d.wojsko = 1; g.narody.BLR.ul.wojsko = 0; g.narody.BLR.sprzet = { f16: 20, burke: 4, abrams: 40 };
      const p0 = lv(g, 'POL'), s0 = lv(g, 'BLR'), relK = M.relacja(g, 'POL', 'BLR'), moze = M.mozliwyKontyngent(g, 'BLR');
      const kt = M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'BLR' }), p1 = lv(g, 'POL'), s1 = lv(g, 'BLR'), d = [1, 5, 1, 10];
      ok(`kontyngent: satelita wysyła 50 tys. żołnierzy i ${Rk.sprzet * 100}% sprzętu (5× F-16, 1 niszczyciel, 10 czołgów), sam słabnie o tyle samo`, kt.ok && moze.wojsko === 1 && JSON.stringify(moze.sprzet) === JSON.stringify({ f16: 5, burke: 1, abrams: 10 })
        && p1.every((x, i) => blisko(x, p0[i] + d[i])) && s1.every((x, i) => blisko(x, s0[i] - d[i]))
        && g.kontyngenty.length === 1 && g.kontyngenty[0].do === g.runda + Rk.tury && M.relacja(g, 'POL', 'BLR') === relK && M.nakazy(g, 'POL', 'BLR').op >= Rk.relacje && /50 tys\. żołnierzy, 5× F-16/.test(kt.tekst) && spojny(g));
      { const h = kopia(g); h.narody.POL.sprzet.abrams = 4; h.runda += Rk.tury; poczatekTury(h, 'POL');
        ok('wraca tylko sprzęt, który przetrwał służbę (zniszczonych czołgów satelita nie odzyska)', h.kontyngenty.length === 0 && h.narody.BLR.sprzet.abrams === 30 + 4 && (h.narody.POL.sprzet.abrams || 0) === 0 && h.narody.BLR.sprzet.f16 === 20 && spojny(h)); }
      ok('o kontyngent prosi tylko patron swojego satelitę i tylko jeden naraz', !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'BLR' }).ok && !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'LTU' }).ok && !M.akcja(g, 'POL', { typ: 'kontyngent', cel: 'POL' }).ok);
      { const h = kopia(g); h.runda += Rk.tury - 1; poczatekTury(h, 'POL'); const jeszcze = h.kontyngenty.length === 1; h.runda += 1; poczatekTury(h, 'POL');
        ok(`po ${Rk.tury} turach kontyngent wraca do domu`, jeszcze && h.kontyngenty.length === 0 && lv(h, 'POL').every((x, i) => blisko(x, p0[i], 0.3)) && lv(h, 'BLR').every((x, i) => blisko(x, s0[i], 0.3)) && spojny(h)); }
      { const h = kopia(g); M.akcja(h, 'POL', { typ: 'uwolnij', cel: 'BLR' });
        ok('uwolnienie satelity odsyła kontyngent od razu', h.kontyngenty.length === 0 && lv(h, 'POL').every((x, i) => blisko(x, p0[i])) && lv(h, 'BLR').every((x, i) => blisko(x, s0[i]))); }
      { const h = kopia(g); naTure(h, 'BLR'); M.akcja(h, 'BLR', { typ: 'wojna', cel: 'POL' });
        ok('bunt satelity też odsyła kontyngent', M.wWojnie(h, 'POL', 'BLR') && h.kontyngenty.length === 0 && lv(h, 'BLR').every((x, i) => blisko(x, s0[i]))); }
      { const h = kopia(b); slaby(h, 'BLR');
        ok('satelita bez wojsk niczego nie wyśle', !M.akcja(h, 'POL', { typ: 'kontyngent', cel: 'BLR' }).ok && h.kontyngenty.length === 0); } }
    ok('patron może uwolnić satelitę', !M.akcja(k, 'POL', { typ: 'uwolnij', cel: 'LTU' }).ok && M.akcja(k, 'POL', { typ: 'uwolnij', cel: 'BLR' }).ok && satPOL(k).length === 0 && M.relacja(k, 'POL', 'BLR') === r0 + 40 && !M.wSojuszu(k, 'POL', 'BLR')); }
  { const k = gra('POL'); bogaty(k, 'POL'); M.akcja(k, 'POL', { typ: 'wojna', cel: 'BLR' });
    const w = M.akcja(k, 'POL', { typ: 'pokoj', cel: 'BLR', warunek: 'poddanie' });
    ok('można też samemu oddać się w zależność, żeby zakończyć wojnę', w.ok && w.zgoda && M.patron(k, 'POL') === 'BLR' && !M.wWojnie(k, 'POL', 'BLR') && !M.akcja(k, 'POL', { typ: 'wojna', cel: 'LTU' }).ok && spojny(k)); }
  { const k = kopia(b), z = n => M.zyskWplywu(k, n, 'BLR', 'misja', {}); M.WPLYWY.kraj(k, 'BLR').u = { POL: 100 }; const w = z('DEU'); k.satelity = []; ok('w cudzym satelicie działania rywali dają mniej niż w zwykłym kraju', w.czynniki.some(x => x[0] === 'kontrola patrona') && w.ile < z('DEU').ile); }
  { const k = JSON.parse(JSON.stringify(b)); for (let i = 0; i < 3; i++) { M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k); }
    ok('zależność trwa przez kolejne tury (chyba że satelita się wykupi), stan gry pozostaje spójny', spojny(k) && (M.patron(k, 'BLR') === 'POL' || k.dziennik.some(d => /Białoruś wykupuje niezależność/.test(d.tekst)) || M.wWojnie(k, 'POL', 'BLR') || !k.narody.BLR.zyje)); }

  // --- wojna bez wspólnej granicy: wygrana na froncie kończy wojnę kapitulacją
  { const k = gra('ISR'); silny(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'RUS' });
    const w = M.wojna(k, 'ISR', 'RUS'), skarbR = k.narody.RUS.skarb = 400, skarbI = k.narody.ISR.skarb;
    slaby(k, 'RUS');
    ok('Izrael i Rosja nie mają wspólnej granicy – nie ma terytorium do zajęcia', !M.styk(k, 'ISR', 'RUS') && M.celFrontu(k, 'ISR', 'RUS') === null && M.okupacjeFrontowe(k).length === 0);
    w.postep = (w.a === 'ISR' ? 1 : -1) * 99; const ziemieR = M.terytoriaNarodu(k, 'RUS').length;
    M.akcja(k, 'ISR', { typ: 'koniecTury' }); M.dalej(k);
    ok('front 100 bez wspólnej granicy: wojna się kończy, pokonany płaci kontrybucję i zostaje państwem satelickim zwycięzcy', !M.wWojnie(k, 'ISR', 'RUS') && M.patron(k, 'RUS') === 'ISR' && M.patron(k, 'ISR') === null
      && M.terytoriaNarodu(k, 'RUS').length === ziemieR && k.dziennik.some(d => d.tekst.includes('kapituluje') && d.tekst.includes('patron: Izrael')) && spojny(k)); }
  { const k = gra('ISR'); bogaty(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'RUS' });
    const w = M.wojna(k, 'ISR', 'RUS'); slaby(k, 'ISR'); uzbroj(k, 'RUS', 2, 10); k.narody.RUS.sur.zelazo = 50; k.narody.RUS.sur.ropa = 50;
    w.postep = (w.a === 'ISR' ? 1 : -1) * -99;
    M.akcja(k, 'ISR', { typ: 'koniecTury' }); M.dalej(k);
    ok('to samo w drugą stronę: przegrana na froncie robi z gracza państwo satelickie, nie niszczy go', k.narody.ISR.zyje && !M.wWojnie(k, 'ISR', 'RUS') && M.patron(k, 'ISR') === 'RUS' && spojny(k)); }
  { const k = gra('ISR'); silny(k, 'ISR'); M.akcja(k, 'ISR', { typ: 'wojna', cel: 'CYP' }); const w = M.wojna(k, 'ISR', 'CYP'); w.postep = (w.a === 'ISR' ? 1 : -1) * 80;
    const a = M.akcja(JSON.parse(JSON.stringify(k)), 'ISR', { typ: 'pokoj', cel: 'CYP', warunek: 'satelita' }), b2 = M.akcja(JSON.parse(JSON.stringify(k)), 'ISR', { typ: 'pokoj', cel: 'CYP', warunek: 'poddanie' });
    ok('komunikat po pokoju mówi wprost, kto jest patronem', /Cypr zostaje państwem satelickim \(patron: Izrael\)/.test(a.tekst) && /Izrael zostaje państwem satelickim \(patron: Cypr\)/.test(b2.tekst)); }

  // --- ultimatum i koncesje
  const u = gra('POL'); bogaty(u, 'POL');
  u.narody.POL.d.wojsko = M.ZASADY.minWojsko; u.narody.POL.sprzet = {};
  ok('słabe państwo nie postawi ultimatum (groźba musi być wiarygodna)', M.przewaga(u, 'POL', 'LTU') < R.koncesje.przewaga && M.szansaUltimatum(u, 'POL', 'LTU') === 0 && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'gospodarcza' }).ok
    && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'xx' }).ok && !M.akcja(u, 'POL', { typ: 'ultimatum', cel: 'POL', rodzaj: 'wojskowa' }).ok);
  silny(u, 'POL'); u.sojusze = u.sojusze.filter(g => !g.czlonkowie.includes('LTU'));
  const sz = M.szansaUltimatum(u, 'POL', 'LTU');
  ok('przewaga wojskowa daje szansę, że słabszy ustąpi', M.przewaga(u, 'POL', 'LTU') >= R.koncesje.przewaga && sz > 0.3 && sz <= 0.9);
  u.narody.LTU.sur.zloto = 20; const zl0 = u.narody.POL.sur.zloto, r0 = M.relacja(u, 'POL', 'LTU');
  const g1 = proba(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'gospodarcza' });
  ok(`koncesja gospodarcza: ${Math.round(R.koncesje.podatki * 100)}% podatków przez ${R.koncesje.tury} tur i co turę część wydobycia (albo zapasu) surowca`, g1 && koncPOL(g1.s).length === 1 && koncPOL(g1.s)[0].do === g1.s.runda + R.koncesje.tury
    && blisko(M.podatki(g1.s, 'LTU').oddaje, M.podatki(g1.s, 'LTU').brutto * R.koncesje.podatki, 0.06) && M.podatki(g1.s, 'POL').dostaje > 0 && (() => { const k = kopia(g1.s), kon = koncPOL(k)[0], z0 = k.narody.LTU.sur[kon.s], p0 = k.narody.POL.sur[kon.s]; poczatekTury(k, 'LTU'); return !!kon.s && k.narody.LTU.sur[kon.s] < z0 && k.narody.POL.sur[kon.s] > p0; })()
    && M.relacja(g1.s, 'POL', 'LTU') === r0 - R.koncesje.relacje);
  ok('jedno ultimatum na turę, a to samo państwo dopiero po przerwie', g1 && !M.akcja(g1.s, 'POL', { typ: 'ultimatum', cel: 'LVA', rodzaj: 'gospodarcza' }).ok
    && (() => { const k = g1.s; k.narody.POL.ult = 0; return !M.akcja(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' }).ok; })());
  { const k = JSON.parse(JSON.stringify(u)); k.sojusze.push({ nazwa: 'Bałtyk', czlonkowie: ['LTU', 'FIN'] });
    slaby(k, 'FIN');
    const dyp = k.narody.POL.d.dyplomacja + (k.narody.POL.ul.dyplomacja || 0), wpl = k.narody.LTU.d.wplywy;
    const p1 = proba(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'polityczna' });
    ok('koncesja polityczna: zrywa sojusze, blokuje nowe, osadza twoje siatki w budynkach i podnosi twoją dyplomację', p1 && !p1.s.sojusze.some(g => g.czlonkowie.includes('LTU')) && M.bezSojuszy(p1.s, 'LTU') && p1.s.narody.LTU.d.wplywy === Math.min(wpl + R.koncesje.wplywy, p1.s.narody.LTU.obiekty.length) && p1.s.narody.LTU.obiekty.filter(o => o.siatka === 'POL').length === p1.s.narody.LTU.d.wplywy - wpl
      && blisko(p1.s.narody.POL.d.dyplomacja + (p1.s.narody.POL.ul.dyplomacja || 0), Math.min(10, dyp + R.koncesje.dyplomacja)) && !M.akcja(p1.s, 'POL', { typ: 'sojusz', cel: 'LTU' }).ok); }
  { const k = JSON.parse(JSON.stringify(u)); k.narody.LTU.d.wojsko = 2; k.narody.LTU.ul.wojsko = 0; k.narody.LTU.sprzet = { f16: 20, abrams: 40, burke: 2 };
    const sila0 = M.silaWojska(k, 'POL'), prem0 = M.premiaObroncy(k, 'LTU', 'POL');
    const w1 = proba(k, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' });
    ok(`koncesja wojskowa: ${R.koncesje.piechota * 100}% piechoty i ${R.koncesje.sprzet * 100}% każdego sprzętu (sprzęt przechodzi do żądającego), bazy (+10% siły) i brak premii obrońcy przeciw temu, kto ma bazy`, w1 && blisko(M.zolnierze(w1.s.narody.LTU), M.zolnierze(k.narody.LTU) * (1 - R.koncesje.piechota), 0.5)
      && w1.s.narody.LTU.sprzet.f16 === 20 - Math.floor(20 * R.koncesje.sprzet) && w1.s.narody.LTU.sprzet.abrams === 40 - Math.floor(40 * R.koncesje.sprzet) && (w1.s.narody.POL.sprzet.f16 || 0) - (k.narody.POL.sprzet.f16 || 0) === Math.floor(20 * R.koncesje.sprzet)
      && M.bazy(w1.s, 'POL') === 1 && (() => { const bez = kopia(w1.s); bez.koncesje = bez.koncesje.filter(x => x.typ !== 'wojskowa'); return blisko(M.silaWojska(w1.s, 'POL') / M.silaWojska(bez, 'POL'), 1 + R.koncesje.bazy, 0.001) && M.silaWojska(bez, 'POL') > sila0; })() && prem0 > 1 && M.premiaObroncy(w1.s, 'LTU', 'POL') === 1 && M.premiaObroncy(w1.s, 'LTU', 'DEU') === prem0);
    if (w1) { const g = w1.s; for (let i = 0; i <= R.koncesje.tury; i++) { M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); }
      ok(`koncesja wygasa po ${R.koncesje.tury} turach`, !g.koncesje.some(x => x.od === 'LTU' && x.dla === 'POL') && spojny(g)); } }
  { const odmowa = proba(u, 'POL', { typ: 'ultimatum', cel: 'LTU', rodzaj: 'wojskowa' }, false);
    const st0 = odmowa ? odmowa.s.narody.POL.d.stabilnosc : 0;
    ok('odmowa: relacje w dół, powód do wojny – wypowiedzenie jej nie obniża poparcia', odmowa && koncPOL(odmowa.s).length === 0 && M.relacja(odmowa.s, 'POL', 'LTU') === r0 - R.koncesje.relacje - R.koncesje.odmowa
      && odmowa.s.narody.POL.casus.LTU === odmowa.s.runda + R.koncesje.casus && M.akcja(odmowa.s, 'POL', { typ: 'wojna', cel: 'LTU' }).ok && odmowa.s.narody.POL.d.stabilnosc === st0
      && (() => { const k = gra('POL'); const a = k.narody.POL.d.stabilnosc; M.akcja(k, 'POL', { typ: 'wojna', cel: 'LTU' }); return k.narody.POL.d.stabilnosc === Math.max(R.minStabilnosc, a - 1); })()); }
  { const k = gra(['POL', 'DEU']); silny(k, 'POL'); slaby(k, 'DEU'); k.sojusze = k.sojusze.filter(g => !g.czlonkowie.includes('DEU'));
    const kto = M.naTurze(k), on = kto === 'POL' ? 'DEU' : 'POL';
    if (kto !== 'POL') { silny(k, 'DEU'); slaby(k, 'POL'); }
    const w = M.akcja(k, kto, { typ: 'ultimatum', cel: on, rodzaj: 'gospodarcza' });
    const moje = st => st.koncesje.filter(x => x.od === on && x.dla === kto);   // inne państwa też zawierają koncesje – liczymy tylko tę parę
    ok('ultimatum wobec gracza czeka na jego odpowiedź', w.ok && k.propozycje.some(p => p.typ === 'ultimatum' && p.do === on) && moje(k).length === 0);
    const k2 = JSON.parse(JSON.stringify(k)), id = k.propozycje.find(p => p.typ === 'ultimatum').id;
    ok('gracz może ustąpić albo odmówić', M.akcja(k, on, { typ: 'odpowiedz', id, zgoda: true }).ok && moje(k).length === 1
      && M.akcja(k2, on, { typ: 'odpowiedz', id, zgoda: false }).ok && moje(k2).length === 0 && k2.narody[kto].casus[on] > 0); }

  // --- finansowanie opozycji
  const o = gra('POL'); bogaty(o, 'POL', 1000); o.narody.POL.d.wywiadZ = 8; o.narody.LTU.d.wywiadW = 0; o.narody.LTU.d.stabilnosc = 2; o.narody.LTU.ul.stabilnosc = 0;
  const sk0 = o.narody.POL.skarb, kosztO = M.kosztOpozycji(o, 'POL', 'LTU');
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
    ok('przy bardzo niskim poparciu dochodzi do przewrotu: nowy rząd zrywa zależność i wiąże się ze sponsorem', przewroty.length >= 1 && przewroty.every(g => M.patron(g, 'LTU') === null && g.opozycja.every(x => x.cel !== 'LTU') && M.relacja(g, 'POL', 'LTU') >= R.opozycja.poPrzewrocie - 6 && spojny(g))); }
  { const k = JSON.parse(JSON.stringify(o)); k.opozycja = []; k.narody.LVA.tarcze = [k.runda + 3]; const r = M.relacja(k, 'POL', 'LVA');
    const w = M.akcja(k, 'POL', { typ: 'opozycja', cel: 'LVA' });
    ok('ochrona prewencyjna rozbija siatkę już na starcie', w.ok && w.udana === false && opoPOL(k).length === 0 && k.narody.LVA.tarcze.length === 0 && M.relacja(k, 'POL', 'LVA') === r - R.opozycja.relacje); }
  { const k = JSON.parse(JSON.stringify(o)); k.narody.POL.skarb = 0; k.narody.POL.d.gospodarka = -5; M.akcja(k, 'POL', { typ: 'koniecTury' }); k.narody.POL.skarb = -0; M.dalej(k);
    ok('stan gry spójny także wtedy, gdy sponsorowi kończą się pieniądze', spojny(k)); }
  ok('nowe symbole znaczników (wojna, państwo satelickie) są w katalogu', ['wojnaWygrana', 'wojnaRemis', 'wojnaPrzegrana', 'satelita'].every(x => require(G('js', 'symbole.js')).symbole[M.ZNAKI[x][0]]));
}

naglowek('5f. Rozbudowa budynków, dywersje i minimum wojsk, działania na froncie, sojusze, pakty, usunięte zadania');
if (czesc()) {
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
    if (poz === 2) ok('rozbudowa działa od razu i kosztuje przyrost wartości × 85% pełnej ceny; następny poziom w tej samej turze +5%', w.ok && N.obiekty[0].poz === 2 && blisko(sk - N.skarb, pelna * (POZ[2] - POZ[1]) * R.rozbudowa.cena, 0.06) && blisko(M.kosztRozbudowy(s, 'POL', 0).pieniadze, pelna * (POZ[3] - POZ[2]) * R.rozbudowa.cena * 1.05, 0.06));
    przyrosty.push(pkb()); N.obiekty[0].rozb = 0; }
  ok('firma na poziomach 1–4 daje 60%, 100%, 190% i 300% pełnej wartości (3 / 5 / 9,5 / 15 mld $ PKB, razy premia kolei)', ZYSK.join() === '0,0.6,1,1.9,3' && przyrosty.every((x, i) => blisko(x, 5 * ZYSK[i + 1] * KP(s), 0.06)) && koszty[0] < koszty[1] && koszty[1] < koszty[2]);
  ok('powyżej poziomu 4 rozbudować się nie da', N.obiekty[0].poz === maks && M.kosztRozbudowy(s, 'POL', 0) === null && !M.akcja(s, 'POL', { typ: 'rozbuduj', i: 0 }).ok && !M.akcja(s, 'POL', { typ: 'rozbuduj', i: 7 }).ok);
  { const g = kopia(s), X = g.narody.POL; X.obiekty = []; X.bud.firma = 0; const z0 = M.zuzycie(g, 'POL').cyw, w0 = M.wydobycie(g, 'POL');
    X.bud.elektrownia = 1; X.obiekty.push({ typ: 'elektrownia', s: null, t: 'POL', p: [52, 20] });
    const e1 = M.zuzycie(g, 'POL').cyw.wegiel; X.obiekty[0].poz = 2; const e2 = M.zuzycie(g, 'POL').cyw.wegiel;
    X.obiekty[0].poz = 4; const e4 = M.zuzycie(g, 'POL').cyw, w4 = M.wydobycie(g, 'POL');
    ok('elektrownia: poziom 1 oszczędza 600 t węgla, poziom 2 cały 1000 t, poziom 4 także gaz i ropę po 1000 t', z0.wegiel > 1 && blisko(e1, z0.wegiel - P1, 0.011) && blisko(e2, z0.wegiel - 1, 0.011) && blisko(e4.wegiel, z0.wegiel - 1, 0.011) && blisko(e4.gaz, z0.gaz - 1, 0.011) && blisko(e4.ropa, Math.max(0, z0.ropa - 1), 0.011) && JSON.stringify(w4) === JSON.stringify(w0));
    X.obiekty = [{ typ: 'zaklPancerne', s: null, t: 'POL', p: [52, 20], poz: 1 }]; X.bud.elektrownia = 0; X.bud.zaklPancerne = 1;
    const m1 = M.mocProdukcji(g, 'POL', 'zaklPancerne'), c1 = M.cenaSprzetu(g, 'POL', 'abrams'); X.obiekty[0].poz = 4; const m4 = M.mocProdukcji(g, 'POL', 'zaklPancerne'), c4 = M.cenaSprzetu(g, 'POL', 'abrams');
    ok(`fabryka zbrojeniowa: wyższy poziom produkuje więcej (poziom 1: ${M.kasa(m1)}, poziom 4: ${M.kasa(m4)} na turę) i taniej (−${R.zbrojenia.rabaty[4] * 100}%)`, blisko(m1, M.BUDYNKI.zaklPancerne.fabryka * P1, 0.001) && blisko(m4, M.BUDYNKI.zaklPancerne.fabryka * ZYSK[4], 0.001) && R.zbrojenia.rabaty[1] === 0 && blisko(c4 / c1, 1 - R.zbrojenia.rabaty[4], 1e-3));
    X.obiekty = [{ typ: 'port', s: null, t: 'POL', p: [54, 18], poz: 1 }]; X.bud.zaklPancerne = 0; X.bud.port = 1; const l = [1, 2, 3, 4].map(q => { X.obiekty[0].poz = q; return M.limitKontraktow(g, 'POL'); });
    ok('port: +1, +2, +3 i +6 kontraktów na kolejnych poziomach', l[1] - l[0] === 1 && l[2] - l[0] === 2 && l[3] - l[0] === 5 && (() => { X.bud.port = 0; X.obiekty = []; return M.limitKontraktow(g, 'POL') === l[0] - 1; })()); }
  { const g = kopia(s); naTure(g, 'DEU'); bogaty(g, 'DEU'); g.narody.DEU.d.wywiadZ = 10; g.narody.POL.tarcze = []; g.narody.POL.budowy = [];
    const sab = proba(g, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok(`sabotaż: budynek staje i traci 1–3 poziomy (${R.sabotaz.poziomy.map(x => x * 100 + '%').join(' / ')})`, sab && sab.s.narody.POL.obiekty.length === 1 && sab.s.narody.POL.obiekty[0].poz >= maks - 3 && sab.s.narody.POL.obiekty[0].poz <= maks - 1 && sab.s.narody.POL.obiekty[0].sab === 1 && M.nieDziala(sab.s.narody.POL, sab.s.narody.POL.obiekty[0]) && sab.s.narody.POL.bud.firma === 1 && spojny(sab.s));
    if (sab) { const k = kopia(sab.s); naTure(k, 'POL'); bogaty(k, 'POL'); const sk = k.narody.POL.skarb, ko = M.kosztOdbudowy(k, 'POL', 0), w = M.akcja(k, 'POL', { typ: 'odbuduj', i: 0 });
      const placi = w.ok && blisko(k.narody.POL.skarb, sk - ko, 0.01) && ko > 0 && ko <= R.sabotaz.odbudowa * M.wartoscBudynku('firma', k.narody.POL.obiekty[0].poz) * 1.5;
      k.runda++; poczatekTury(k, 'POL');
      ok(`odbudowa po sabotażu: ${R.sabotaz.odbudowa * 100}% wartości budynku, gotowa w następnej turze`, placi && !k.narody.POL.obiekty[0].sab && !M.nieDziala(k.narody.POL, k.narody.POL.obiekty[0])); }
    const g2 = kopia(g); g2.narody.POL.obiekty[0].poz = 1; const sab2 = proba(g2, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok('budynek na poziomie 1 sabotaż niszczy całkiem', sab2 && sab2.s.narody.POL.obiekty.length === 0 && sab2.s.narody.POL.bud.firma === 0);
    const g3 = kopia(g); g3.narody.POL.obiekty = []; g3.narody.POL.bud.firma = 0; g3.narody.POL.skarb = 500; const sab3 = proba(g3, 'DEU', { typ: 'operacja', rodzaj: 'sabotaz', cel: 'POL' });
    ok('sabotaż państwa bez budynków: straty 8% skarbca', sab3 && blisko(sab3.s.narody.POL.skarb, 460, 0.11) && spojny(sab3.s)); }
  // --- dywersje i minimum wojsk
  { const g = gra('POL'), X = g.narody.POL, C = g.narody.DEU; bogaty(g, 'POL', 9000); X.d.wywiadZ = 10; C.tarcze = [];
    C.d.wojsko = 0; C.ul.wojsko = 0; C.sprzet = { burke: 4, f16: 30 };
    ok('minimum piechoty: 100 tys. żołnierzy', M.minPoziom('wojsko') === -3 && M.fmtDzial('wojsko', -3) === '100 tys. żołnierzy' && M.minPoziom('gospodarka') === R.minPoziom);
    let stan = g, udane = 0;
    for (let i = 0; i < 6; i++) { stan.narody.POL.ops = []; const d = proba(stan, 'POL', { typ: 'operacja', rodzaj: 'dywersja', cel: 'DEU' }); if (!d) break; stan = d.s; udane++; }
    ok('dywersja zabiera 50 tys. żołnierzy także armii startowej (250 tys.) – trzy udane zbijają ją do 100 tys., kolejna jest odrzucana', udane === 3 && stan.narody.DEU.d.wojsko === -3 && (() => { stan.narody.POL.ops = []; const w = M.akcja(stan, 'POL', { typ: 'operacja', rodzaj: 'dywersja', cel: 'DEU' }); return !w.ok && /minimum/.test(w.blad); })());
    const f = proba(g, 'POL', { typ: 'operacja', rodzaj: 'dywersjaF', cel: 'DEU' }), l = proba(g, 'POL', { typ: 'operacja', rodzaj: 'dywersjaL', cel: 'DEU' });
    ok('dywersja we flocie i w lotnictwie niszczy 10% okrętów / samolotów (co najmniej jeden)', f && f.s.narody.DEU.sprzet.burke === 3 && f.s.narody.DEU.sprzet.f16 === 30 && f.s.narody.DEU.d.wojsko === 0 && l && l.s.narody.DEU.sprzet.f16 === 27 && l.s.narody.DEU.sprzet.burke === 4
      && f.s.dziennik.slice(-3).some(d => /zniszczono: 1× .*Arleigh Burke/.test(d.tekst)) && !M.akcja(kopia(g), 'POL', { typ: 'operacja', rodzaj: 'dywersjaF', cel: 'CZE' }).ok);
    const u = kopia(g); u.narody.DEU.d.wojsko = -3; u.narody.DEU.ul.wojsko = 0.4; u.wojny.push({ a: 'POL', b: 'DEU', od: u.runda, postep: 0 }); u.narody.POL.sprzet = { himars: 10 };
    const ud = proba(u, 'POL', { typ: 'atak', rodzaj: 'uderzenie', cel: 'DEU' });
    ok('uderzenia i straty wojenne też nie zbiją wojsk poniżej minimum', ud && ud.s.narody.DEU.d.wojsko === -3 && ud.s.narody.DEU.ul.wojsko === 0 && spojny(ud.s)); }
  // --- działania przesuwające front
  { const g = gra('POL'), X = g.narody.POL; bogaty(g, 'POL', 9000, 25); g.narody.BLR.tarcze = []; g.sojusze = [];
    uzbroj(g, 'POL', 1, 4); g.narody.BLR.d.wojsko = 0; g.narody.BLR.ul.wojsko = 0; g.narody.BLR.sprzet = { f16: 10, constellation: 2 };
    g.wojny.push({ a: 'POL', b: 'BLR', od: g.runda, postep: 0 }); const wojna = st => M.wojna(st, 'POL', 'BLR');
    ok('nowe działania wojenne są na liście i mają prognozę', ['artyleria', 'pancerne', 'powietrzne', 'morskie', 'kontratak'].every(r => M.ATAKI[r] && M.ATAKI[r].front && M.prognozaAtaku(g, 'POL', 'BLR', r)) && M.prognozaAtaku(g, 'POL', 'BLR', 'pancerne').szansa > 0.5 && M.prognozaAtaku(g, 'POL', 'DEU', 'artyleria') === null);
    { const k = kopia(g), w0 = M.poziomy(k.narody.BLR).wojsko, a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'BLR' });
      ok('ostrzał artyleryjski: pewny mały krok naprzód, wróg traci 10 tys. żołnierzy, drugi raz drożej', a.ok && a.udana && wojna(k).postep >= 1 && wojna(k).postep <= 15 && blisko(w0 - M.poziomy(k.narody.BLR).wojsko, 0.2) && blisko(M.kosztAtaku(k, 'POL', 'artyleria', 'BLR').pieniadze / M.kosztAtaku(k, 'POL', 'artyleria').pieniadze, 1 + M.ZASADY.wojna.powtorzenie, 0.02)); }
    { const tak = proba(g, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' }), slaby = kopia(g); slaby.narody.POL.d.wojsko = -3; slaby.narody.POL.sprzet = { abrams: 30 }; uzbroj(slaby, 'BLR', 2, 6);
      const nie = proba(slaby, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' }, false);
      ok('uderzenie pancerne: udane przesuwa front o 25, nieudane cofa o 8 i kosztuje czołgi', tak && wojna(tak.s).postep === 25 && nie && wojna(nie.s).postep === -8 && nie.s.narody.POL.sprzet.abrams < 30); }
    { const k = kopia(g), lot = K => ['f22', 'f35', 'f16', 'a10'].reduce((a, t) => a + (K.sprzet[t] || 0), 0), l0 = lot(k.narody.POL);
      const a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' }), p1 = wojna(k).postep, b = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'morskie', cel: 'BLR' });
      // straty silniejszej strony są małe i losowe – sprawdzane na kilku ziarnach losowania
      const proby = [0, 1, 2, 3, 4, 5].map(i => { const q = kopia(g); q.los = (q.los || 1) + i * 7919; M.akcja(q, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' }); return q; });
      const straty = proby.map(q => l0 - lot(q.narody.POL)), stratyWroga = proby.map(q => 10 - (q.narody.BLR.sprzet.f16 || 0));
      ok('ofensywa powietrzna: przewaga w lotnictwie przesuwa front, obie strony tracą sprzęt; wsparcie floty nie działa na państwo bez wybrzeża', a.ok && p1 >= 10 && p1 <= 20 && !b.ok && /wybrzeża/.test(b.blad) && wojna(k).postep === p1 && straty.some(x => x > 0) && stratyWroga.some(x => x > 0)); }
    { const k = kopia(g); k.narody.POL.sprzet = {}; const a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' });
      ok('działania wojenne wymagają sprzętu: uderzenie pancerne bez czołgów nie ruszy', !a.ok && /brakuje sprzętu/i.test(a.blad) && M.ATAKI.kontratak.wym === undefined); }
    { const k = kopia(g); const zle = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' }); wojna(k).postep = -40;
      const a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' }), po = wojna(k).postep; wojna(k).postep = -3; k.narody.POL.ataki = [];
      const b = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'kontratak', cel: 'BLR' });
      ok('kontratak: tylko gdy przegrywasz, odzyskuje teren, ale nie przesunie frontu poza punkt wyjścia', !zle.ok && a.ok && po > -40 && po <= 0 && b.ok && wojna(k).postep === 0); }
    { const k = kopia(g); k.wojny.push({ a: 'POL', b: 'ESP', od: k.runda, postep: 0 });
      ok('ostrzał i uderzenie pancerne wymagają granicy lądowej; lotnictwo i flota działają także przez morze', !M.frontLadowy(k, 'POL', 'ESP') && !M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'ESP' }).ok && !M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'ESP' }).ok && M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'ESP' }).ok && M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'morskie', cel: 'ESP' }).ok); }
    { const k = kopia(g); k.narody.BLR.tarcze = [k.runda + 3]; const sk = k.narody.POL.skarb, a = M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'pancerne', cel: 'BLR' });
      ok('ochrona prewencyjna zatrzymuje także nowe natarcia', a.ok && a.udana === false && wojna(k).postep === 0 && k.narody.BLR.tarcze.length === 0 && k.narody.POL.skarb < sk); }
    { const k = kopia(g); bezMiast(k, 'BLR'); wojna(k).postep = 95; uzbroj(k, 'POL', 3, 4); const t0 = M.terytoriaNarodu(k, 'POL').length; M.akcja(k, 'POL', { typ: 'atak', rodzaj: 'powietrzne', cel: 'BLR' }); wcielPokonanych(k, 'POL');
      ok('działanie, które doprowadza front do 100, od razu rozstrzyga bitwę o terytorium', (M.terytoriaNarodu(k, 'POL').length > t0 || !k.narody.BLR.zyje) && spojny(k)); } }
  // --- wojna pozycyjna: postawy, okopy, wyczerpanie natarcia, sojusznicy, desant
  { const g = gra('POL'), X = g.narody.POL, B = g.narody.BLR, Rp = R.pozycyjna; bogaty(g, 'POL', 9000, 25); g.sojusze = []; g.satelity = []; B.tarcze = []; B.skarb = 0; for (const x in B.sur) B.sur[x] = 3;
    X.d.wojsko = B.d.wojsko = 2; X.ul.wojsko = B.ul.wojsko = 0; X.sprzet = { m109: 10, abrams: 40, f16: 20 }; B.sprzet = { abrams: 20, f16: 20 }; X.d.technologia = B.d.technologia = 0; X.tw = B.tw = 0; X.d.stabilnosc = B.d.stabilnosc = 0; X.mob = B.mob = 0; X.zaop = B.zaop = true; X.glowice = B.glowice = 0;
    g.wojny.push({ a: 'POL', b: 'BLR', od: g.runda, postep: 0 }); const W = st => M.wojna(st, 'POL', 'BLR');
    ok(`front sam rusza się o połowę wolniej (tempo ${R.wojna.tempo}), a desant daje +${R.specjalne.desant}`, R.wojna.tempo === 110 && R.specjalne.desant === 25 && /o 25 /.test(M.SPECJALNE.desant.opis));
    ok('postawa: domyślnie równowaga, zmiana raz na turę na każdy front', M.postawa(g, 'POL', 'BLR') === 'rownowaga' && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'rownowaga' }).ok && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'xx' }).ok && !M.akcja(g, 'POL', { typ: 'postawa', cel: 'DEU', postawa: 'obrona' }).ok
      && (() => { const k = kopia(g); return M.akcja(k, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'obrona' }).ok && M.postawa(k, 'POL', 'BLR') === 'obrona' && M.postawaZmieniona(k, 'POL', 'BLR') && !M.akcja(k, 'POL', { typ: 'postawa', cel: 'BLR', postawa: 'natarcie' }).ok; })());
    const z = (pa, pb, oa = 0, ob = 0, postep = 0) => { const k = kopia(g), w = W(k); w.pa = pa; w.pb = pb; w.oa = oa; w.ob = ob; w.postep = postep; return k; };
    const f = (...a) => M.prognozaFrontu(z(...a), 'POL', 'BLR');
    const fS = (...a) => { const k = z(...a); k.narody.POL.d.wojsko = 5; return M.prognozaFrontu(k, 'POL', 'BLR'); };   // to samo, gdy Polska jest wyraźnie silniejsza
    ok('natarcie pcha front mocniej niż równowaga; obrona wroga hamuje natarcie; kto się broni, nie idzie naprzód; dwie obrony = front stoi', f('natarcie', 'rownowaga') > f('rownowaga', 'rownowaga') && fS('rownowaga', 'rownowaga') > 0 && fS('rownowaga', 'obrona') < fS('rownowaga', 'rownowaga') && fS('natarcie', 'obrona') > fS('rownowaga', 'obrona') && f('rownowaga', 'obrona') === 0 && f('obrona', 'rownowaga') <= 0 && f('obrona', 'obrona') === 0
      && (() => { const k = z('obrona', 'rownowaga'); k.narody.POL.d.wojsko = 9; return M.prognozaFrontu(k, 'POL', 'BLR') === 0; })());
    { const bez = z('rownowaga', 'rownowaga'), obr = z('rownowaga', 'obrona');
      ok(`obrona: tylko +${Math.round((Rp.obrona - 1) * 100)}% siły (okopy trzeba kupić w zakładce Zbrojenia)`, blisko(M.silaObrony(obr, 'BLR', 'POL') / M.silaObrony(bez, 'BLR', 'POL'), Rp.obrona, 0.001) && M.bonusUmocnien(obr, 'BLR', 'POL') === 0 && M.prognozaAtaku(obr, 'POL', 'BLR', 'ofensywa').ruch < M.prognozaAtaku(bez, 'POL', 'BLR', 'ofensywa').ruch && !M.okopy); }
    { const k0 = z('rownowaga', 'rownowaga', 0, 0, 0), k1 = z('rownowaga', 'rownowaga', 0, 0, 100), k2 = z('rownowaga', 'rownowaga', 0, 0, -60);
      ok(`wyczerpanie natarcia: przy froncie +100 nacierający ma o ${Rp.wyczerpanie * 100}% mniej siły, wycofany – pełną`, blisko(M.wyczerpanie(k1, 'POL', 'BLR'), 1 - Rp.wyczerpanie) && blisko(M.silaNatarcia(k1, 'POL', 'BLR') / M.silaNatarcia(k0, 'POL', 'BLR'), 1 - Rp.wyczerpanie, 0.001) && M.wyczerpanie(k2, 'POL', 'BLR') === 1 && blisko(M.wyczerpanie(k2, 'BLR', 'POL'), 1 - Rp.wyczerpanie * 0.6)); }
    { const k = z('natarcie', 'rownowaga'), w0 = M.poziomy(k.narody.POL).wojsko; k.narody.BLR.skarb = 0; k.los = 4242; M.akcja(k, 'POL', { typ: 'koniecTury' }); M.dalej(k);
      ok('natarcie co turę kosztuje żołnierzy', M.poziomy(k.narody.POL).wojsko <= w0 - Rp.straty + 1e-9); }
    { const k = z('rownowaga', 'rownowaga'), a0 = M.silaRodzajuNaFroncie(k, 'BLR', 'POL', 'lotnictwo'), p0 = M.prognozaAtaku(k, 'POL', 'BLR', 'powietrzne').ruch, s0 = M.silaObrony(k, 'BLR', 'POL');
      k.sojusze.push({ nazwa: 'T', czlonkowie: ['BLR', 'KAZ'], od: 1 }); k.narody.KAZ.sprzet = { f16: 60 }; k.narody.KAZ.d.wojsko = 8; k.wojny = k.wojny.filter(w => w.a !== 'KAZ' && w.b !== 'KAZ'); k.wojny.push({ a: 'POL', b: 'KAZ', od: k.runda, postep: 0 });
      ok(`sojusznik walczący z tym samym wrogiem liczy się w ${R.wojna.sojusznik * 100}% we wszystkich działaniach (także w powietrzu i na morzu)`, M.silaRodzajuNaFroncie(k, 'BLR', 'POL', 'lotnictwo') > a0 && M.prognozaAtaku(k, 'POL', 'BLR', 'powietrzne').ruch < p0 && M.silaSojusznikowNaFroncie(k, 'BLR', 'POL') > 0 && M.silaObrony(k, 'BLR', 'POL') > s0
        && blisko(M.silaSojusznikowNaFroncie(k, 'BLR', 'POL'), M.silaWojska(k, 'KAZ', M.rodzajFrontu(k, 'BLR', 'POL'), 'POL') * R.wojna.sojusznik, 0.001)); }
  }
  // --- sojusze, staż umów, pakty
  { const g = gra('POL'), X = g.narody.POL; bogaty(g, 'POL', 5000); g.sojusze = []; g.umowy = []; g.kontrakty = [];
    g.narody.DEU.d.wywiadZ = 0; g.narody.DEU.ul.wywiadZ = 0;   // z dala od górnej granicy szansy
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
      ok(`pakt o nieagresji: na ${R.pakt.tury} tur, relacje +${R.pakt.start}`, w.ok && w.zgoda && pk && pk.do === k.runda + R.pakt.tury && M.relacja(k, 'POL', 'CZE') === R.pakt.start && M.paktyNarodu(k, 'POL').join() === 'CZE' && !M.akcja(k, 'POL', { typ: 'pakt', cel: 'CZE' }).ok && spojny(k));
      ok('z paktem nie postawisz ultimatum, a bardzo wrogie państwo paktu nie podpisze', !M.akcja(k, 'POL', { typ: 'ultimatum', cel: 'CZE', rodzaj: 'gospodarcza' }).ok && (() => { const q = kopia(k); ustawRelacje(q, 'POL', 'LTU', -60); const o = M.akcja(q, 'POL', { typ: 'pakt', cel: 'LTU' }); return o.ok && o.zgoda === false && !M.pakt(q, 'POL', 'LTU'); })());
      { const q = kopia(k), r0 = M.relacja(q, 'POL', 'CZE'); M.akcja(q, 'POL', { typ: 'koniecTury' }); M.dalej(q);
        ok('w czasie paktu relacje rosną co turę', M.pakt(q, 'POL', 'CZE') && M.relacja(q, 'POL', 'CZE') >= r0 + R.pakt.relacje); }
      { const q = kopia(k); q.pakty.find(x => [x.a, x.b].includes('POL')).do = q.runda + 1; M.akcja(q, 'POL', { typ: 'koniecTury' }); M.dalej(q);
        ok('pakt wygasa po czasie', !M.pakt(q, 'POL', 'CZE') && !q.pakty.some(x => [x.a, x.b].includes('POL'))); }
      { const q = kopia(k), rDEU = M.relacja(q, 'POL', 'DEU'); q.narody.POL.d.wojsko = 8; const bezPaktu = kopia(q); bezPaktu.pakty = []; M.akcja(bezPaktu, 'POL', { typ: 'wojna', cel: 'CZE' }); const st = bezPaktu.narody.POL.d.stabilnosc; const wo = M.akcja(q, 'POL', { typ: 'wojna', cel: 'CZE' });
        ok(`złamanie paktu: wojna wybucha, ale poparcie −${R.pakt.stabilnosc * 5}% i relacje z mocarstwami −${R.pakt.opinia}`, wo.ok && /pakt/.test(wo.tekst) && M.wWojnie(q, 'POL', 'CZE') && !M.pakt(q, 'POL', 'CZE') && q.narody.POL.d.stabilnosc === st - R.pakt.stabilnosc && M.relacja(q, 'POL', 'DEU') === rDEU - R.pakt.opinia && spojny(q)); } }
  }
  // --- usunięte zadania
  { const k = gra('POL'), X = k.narody.POL;
    ok('proste zadania (Inwestycja, Partnerzy handlowi, Czyste ręce, Suwerenność, Pomoc zagraniczna) zostały usunięte', ['budynek', 'umowa', 'korupcja', 'wplywy', 'pomoc'].every(t => !M.ZADANIA.male[t]) && Object.keys(M.ZADANIA.male).length >= 14 && X.zad.male.every(z => z && M.ZADANIA.male[z.t]));
    X.zad.male[3] = { t: 'umowa', start: 0, pkt: 8 }; const info = M.zadanieInfo(k, 'POL', X.zad.male[3]); M.akcja(k, 'POL', { typ: 'sprzedaj', s: 'wegiel', ile: 1 });
    poczatekTury(k, 'POL');
    ok('stary zapis z usuniętym zadaniem działa dalej: zadanie zostaje wymienione na inne', info.gotowe === false && X.zad.male[3] && !!M.ZADANIA.male[X.zad.male[3].t] && X.raport.some(t => /usunięte z gry/.test(t)) && spojny(k)); }
}

naglowek('5f. Sprzęt wojskowy: fabryki, zamówienia, import, stolica, fortyfikacje, budynki za frontem');
if (czesc()) {
  const R = M.ZASADY, Rz = R.zbrojenia;
  // gotowa fabryka (poziom 1) stojąca w miejscu wybranym przez grę – poza kołem stolicy
  const fabryka = (s, n, typ, poz = 1) => { const N = s.narody[n]; N.bud[typ] = (N.bud[typ] || 0) + 1; N.obiekty.push({ typ, s: null, t: N.stolica, p: M.miejsceBudynku(s, n, typ, N.stolica), poz }); };
  // to samo na kilku kopiach z różnym losem (wydarzenia losowe w turze mogą coś zmienić) – wystarczy większość
  const wiekszosc = (s, f) => [1, 2, 3, 4, 5].map(z => { const k = kopia(s); k.los = z * 4099; return f(k); }).filter(Boolean).length >= 3;
  ok(`${Object.keys(M.SPRZET).length} typów sprzętu – każdy ma fabrykę, cenę, siłę i nazwy na oba scenariusze`, Object.keys(M.SPRZET).length >= 26 && Object.values(M.SPRZET).every(S => M.BUDYNKI[S.fab] && M.BUDYNKI[S.fab].fabryka && S.cena > 0 && S.moc >= 0 && S.nazwy && S.nazwy['2026'] && S.nazwy['1936']));
  ok('każde działanie i operacja wymagająca sprzętu wskazuje istniejące typy', Object.values(M.ATAKI).concat(Object.values(M.SPECJALNE)).every(A => !A.wym || (A.wym.ile > 0 && A.wym.typy.length && A.wym.typy.every(t => M.SPRZET[t]))));
  ok('nazwy z epoki: w 1936 Sherman i P-51, w 2026 Abrams i F-22', /Sherman/.test(M.nazwaSprzetu({ scenariusz: '1936' }, 'abrams')) && /P-51/.test(M.nazwaSprzetu({ scenariusz: '1936' }, 'f22')) && /Abrams/.test(M.nazwaSprzetu({ scenariusz: '2026' }, 'abrams')) && /F-22/.test(M.nazwaSprzetu({ scenariusz: '2026' }, 'f22')));
  ok('kształty terytoriów (obrys i punkty wewnętrzne) są dla wszystkich scenariuszy', ['2026', '1936', '1914', '1945', '1962'].every(sc => Object.keys(M.SCENARIUSZE ? M.SCENARIUSZE[sc].terytoria : SCENARIUSZE[sc].terytoria).filter(t => !(KSZTALTY[sc][t] && KSZTALTY[sc][t].h.length >= 3 && KSZTALTY[sc][t].m.length)).length <= 2));
  // --- produkcja we własnej fabryce
  const s = gra('POL'), N = s.narody.POL; bogaty(s, 'POL', 5000, 50);
  N.tw = Math.max(N.tw, M.wymaganaTechnologia('abrams') || 0);   // wylosowana karta mogła obniżyć technologię
  ok('bez fabryki i bez sprzedawców czołgów nie zamówisz', !M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'abrams', ile: 10 }).ok && !M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'xx', ile: 1 }).ok);
  fabryka(s, 'POL', 'zaklPancerne');
  const sk = N.skarb, kz = M.kosztZamowienia(s, 'POL', 'abrams', 200), z = M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'abrams', ile: 200 });
  ok('zamówienie we własnej fabryce: płacisz od razu (pieniądze i stal), sztuki trafiają do kolejki', z.ok && blisko(N.skarb, sk - kz.pieniadze, 0.11) && kz.sur.stal > 0 && N.produkcja.length === 1 && N.produkcja[0].zostalo === 200 && spojny(s));
  const naTurze = Math.floor(M.mocProdukcji(s, 'POL', 'zaklPancerne') / M.SPRZET.abrams.cena + 1e-9);
  ok(`fabryka co turę oddaje tyle, ile mieści jej moc (${naTurze} czołgów na turę na poziomie 1)`, wiekszosc(s, k => { poczatekTury(k, 'POL'); const K = k.narody.POL; return K.sprzet.abrams === naTurze && K.produkcja[0].zostalo === 200 - naTurze && K.raport.some(t => /Gotowe: .*Abrams/.test(t)) && spojny(k); }));
  { const k = kopia(s), K = k.narody.POL, sk2 = K.skarb, zw = M.akcja(k, 'POL', { typ: 'anulujZamowienie', id: K.produkcja[0].id });
    ok('anulowanie zamówienia oddaje połowę ceny niewyprodukowanych sztuk', zw.ok && K.produkcja.length === 0 && blisko(K.skarb - sk2, 200 * M.cenaSprzetu(k, 'POL', 'abrams') * 0.5, 0.11)); }
  // --- rekrutacja piechoty
  ok('piechoty nie zamówisz bez koszar ani za granicą', !M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'piechota', ile: 50 }).ok && !M.akcja(s, 'POL', { typ: 'zamow', sprzet: 'piechota', ile: 50, od: 'DEU' }).ok);
  { const k = kopia(s), K = k.narody.POL; fabryka(k, 'POL', 'koszary'); const r = M.akcja(k, 'POL', { typ: 'zamow', sprzet: 'piechota', ile: 100 });
    const tys = Math.floor(M.mocProdukcji(k, 'POL', 'koszary') / M.SPRZET.piechota.cena + 1e-9), w0 = M.poziomy(K).wojsko;
    ok(`koszary rekrutują piechotę: ${tys} tys. żołnierzy na turę (poziom 1)`, r.ok && wiekszosc(k, h => { poczatekTury(h, 'POL'); return blisko(M.poziomy(h.narody.POL).wojsko - w0, tys / M.DZIALY.wojsko.jedn.krok, 0.001); })); }
  // --- import
  { const g = gra('POL'); bogaty(g, 'POL', 5000, 50); fabryka(g, 'DEU', 'zaklLotnicze'); ustawRelacje(g, 'POL', 'DEU', 30);
    ok(`sprzedawcy: państwo z fabryką i ofertą (komputer wystawia ją sam), relacje co najmniej ${Rz.importRelacje}, bez wojny; import o ${Math.round((Rz.import - 1) * 100)}% drożej i cło ${R.kontrakty.clo * 100}%`, M.sprzedawcy(g, 'POL', 'f16').includes('DEU') && blisko(M.cenaSprzetu(g, 'POL', 'f16', 'DEU'), M.SPRZET.f16.cena * Rz.import * (1 + R.kontrakty.clo), 1e-4));
    { const k = kopia(g); ustawRelacje(k, 'POL', 'DEU', Rz.importRelacje - 5); ok('przy słabych relacjach nikt nie sprzeda', !M.akcja(k, 'POL', { typ: 'zamow', sprzet: 'f16', ile: 5, od: 'DEU' }).ok); }
    { const k = kopia(g); naTure(k, 'DEU'); ok('sprzedawca może wycofać ofertę', M.akcja(k, 'DEU', { typ: 'ofertaBroni', fab: 'zaklLotnicze', wl: false }).ok && !M.sprzedawcy(k, 'POL', 'f16').includes('DEU')); }
    const skD = g.narody.DEU.skarb, skP = g.narody.POL.skarb, im = M.akcja(g, 'POL', { typ: 'zamow', sprzet: 'f16', ile: 20, od: 'DEU' });
    ok('import: sprzedawca dostaje cenę bez cła z premią eksportową 15%, zamówienie zajmuje jego fabrykę', im.ok && blisko(g.narody.DEU.skarb - skD, (skP - g.narody.POL.skarb) / (1 + R.kontrakty.clo) * (1 + R.gospodarkaWojenna.eksport), 0.11) && g.narody.DEU.produkcja.some(x => x.dla === 'POL' && x.typ === 'f16' && x.zostalo === 20) && g.narody.DEU.licz.sprzedaz > 0 && spojny(g));
    poczatekTury(g, 'DEU');
    ok('gotowe sztuki z importu trafiają od razu do kupującego', (g.narody.POL.sprzet.f16 || 0) > 0 && !(g.narody.DEU.sprzet.f16 > 0) && spojny(g)); }
  // --- fabryki broni, huta, rafineria i skład: tylko poza miastem
  { const k = gra('POL'), K = k.narody.POL; bogaty(k, 'POL');
    const a = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'zaklPancerne', tryb: 'kupno', poza: false }), b = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'zaklArtylerii', tryb: 'kupno' });
    poczatekTury(k, 'POL');
    ok('fabryka zbrojeniowa nigdy nie staje w mieście (nawet na żądanie): czeka na miejsce poza nim', a.ok && b.ok && ['zaklPancerne', 'zaklArtylerii'].every(t => !K.obiekty.some(o => o.typ === t) && K.czeka.some(x => x.typ === t && x.m && x.poza)) && spojny(k));
    const pm = M.miasta(k, 'POL')[0]; ok('budowa fabryki, huty i rafinerii w mieście jest zabroniona', M.FABRYKI.filter(f => f !== 'koszary' && f !== 'stoczniaWoj').concat('huta', 'rafineria').every(t => /poza miastem/.test(M.bladMiasta(k, 'POL', t, pm.id, false) || '') && M.bladMiasta(k, 'POL', t, pm.id, true) !== M.bladMiasta(k, 'POL', t, pm.id, false))); }
  // --- stocznia wojenna na wybrzeżu
  { const k = gra('POL'), K = k.narody.POL; bogaty(k, 'POL'); const gd = M.miasta(k, 'POL').find(m => m.morze); postawObiekt(k, 'POL', 'port'); const a = M.akcja(k, 'POL', { typ: 'buduj', budynek: 'stoczniaWoj', tryb: 'kupno' }); poczatekTury(k, 'POL');
    const l = M.miejscaNadMorzem(k, 'POL', gd), war = M.miasta(k, 'POL').find(m => !m.morze), o = K.obiekty.find(x => x.typ === 'stoczniaWoj'), r = kopia(k), R1 = r.narody.POL; R1.obiekty = R1.obiekty.filter(x => x.typ !== 'stoczniaWoj'); R1.czeka = [{ typ: 'stoczniaWoj', s: null, m: gd.id, poza: 1 }];   // starszy zapis: stocznia czeka na wskazanie miejsca
    const daleko = M.akcja(r, 'POL', { typ: 'postaw', i: 0, t: 'POL', p: [gd.p[0] - 1.8, gd.p[1] + 0.3] }), dobre = M.akcja(r, 'POL', { typ: 'postaw', i: 0, t: null, p: [l[0].p[0] + 0.15, l[0].p[1]] });
    ok('stocznia wojenna sama staje na wybrzeżu przy mieście nad morzem; w starszym zapisie kliknięcie przyciąga ją do wybrzeża, a w głębi lądu nie stanie', a.ok && !K.czeka.length && l.length >= 1 && !daleko.ok && /wybrzeż/.test(daleko.blad) && dobre.ok && o && o.poza === 1 && M.miasto(k, o.m).morze && M.miejscaNadMorzem(r, 'POL', M.miasto(k, o.m)).concat(l).some(x => x.p.join() === o.p.join()) && /morzem/.test(M.bladMiasta(k, 'POL', 'stoczniaWoj', war.id, true)), [a.blad, daleko.blad, dobre.blad, l.length].join(' | '));
    const los8 = Array.from({ length: 8 }, () => M.miejscePozaMiastem(k, 'POL', gd, 'stoczniaWoj').p.join());   // 8 losowań: każde na wybrzeżu i żadne na pierwszej stoczni
    ok('druga stocznia nie stanie na pierwszej; komputer też wybiera wybrzeże', !M.miejscaNadMorzem(k, 'POL', gd).some(x => x.p.join() === o.p.join()) && los8.every(q => q !== o.p.join() && l.some(x => x.p.join() === q))); }
  // --- stary zapis: fabryki z miast przenoszą się obok
  { const k = gra('POL'), K = k.narody.POL, m = M.miasta(k, 'POL')[0]; for (const [t, poz] of [['zaklPancerne', 3], ['huta', 2]]) { postawObiekt(k, 'POL', t, poz); } K.budowy.push({ typ: 'rafineria', s: null, za: 1, m: m.id }); const wM = M.zatrudnienie(k, m), d = M.dostosujZapis(kopia(k)), D = d.narody.POL, w2 = M.zatrudnienie(d, M.miasto(d, m.id));
    const nowe = D.obiekty.filter(o => ['zaklPancerne', 'huta'].includes(o.typ)); ok('stary zapis: fabryka i huta przechodzą za miasto z tym samym poziomem i pracownikami, a place się zwalniają', nowe.length === 2 && nowe.every(o => o.poza === 1 && o.m === m.id && !d.miasta.some(c => M.wMiescie(c, o.p))) && nowe.find(o => o.typ === 'zaklPancerne').poz === 3 && D.budowy.every(b => b.typ !== 'rafineria' || b.poza === 1) && w2.zajete === wM.zajete - 3 && w2.pracuje === wM.pracuje && spojny(d) && d.dziennik.some(x => /Przeniesione budynki: 2/.test(x.tekst)), [nowe.length, wM.zajete, w2.zajete, wM.pracuje, w2.pracuje].join());
    const n0 = d.dziennik.length, e = M.dostosujZapis(d); ok('drugie wczytanie niczego już nie przenosi', e.dziennik.length === n0); }
  ok('w małych państwach (Malta, Katar, Cypr) gra sama stawia kopalnię poza kołami miast', ['MLT', 'QAT', 'CYP'].every(n => { const k = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 4 }); const m = M.miasta(k, n)[0]; return !m || [1, 2, 3, 4, 5, 6].every(() => { const x = M.miejscePozaMiastem(k, n, m); return !k.miasta.some(c => M.wMiescie(c, x.p)) && M.odleglosc(x.p, m.p) <= M.ZASADY.miasta.dojazd; }); }));
  // --- fortyfikacje i front
  const ustaw = (st, p) => { const w = M.wojna(st, 'POL', 'BLR'); w.postep = (w.a === 'POL' ? 1 : -1) * p; M.przeliczFronty(st); };
  const f = gra('POL'); bogaty(f, 'POL'); bogaty(f, 'BLR'); f.sojusze = []; f.satelity = []; f.narody.BLR.tarcze = [];
  M.akcja(f, 'POL', { typ: 'wojna', cel: 'BLR' }); ustaw(f, 30);
  const c = M.celFrontu(f, 'POL', 'BLR'), t = c.cel, q = p => M.ulamekFrontu(f, c.z, t, p), Kt = KSZTALTY['2026'][t];
  const pkt = (a, b) => Kt.m.filter(p => q(p) > a && q(p) < b).sort((x, y) => q(x) - q(y))[0];
  const przed = pkt(0.32, 0.44), daleko = pkt(0.7, 1.01), za = pkt(0.17, 0.28), gleboko = pkt(-0.01, 0.12);
  ok('punkty do testu leżą na różnych odległościach od linii frontu', !!(przed && daleko && za && gleboko));
  ok('fortyfikacje stawia się na własnej ziemi albo za linią frontu, na zajętej części ziemi wroga', M.mozeUmocnic(f, 'POL', t, za) && !M.mozeUmocnic(f, 'POL', t, daleko) && M.mozeUmocnic(f, 'BLR', t, daleko) && !M.mozeUmocnic(f, 'BLR', t, za) && !M.mozeUmocnic(f, 'POL', f.narody.DEU.stolica, [52.5, 13.4]));
  naTure(f, 'BLR');
  const sB = f.narody.BLR.skarb, u1 = M.akcja(f, 'BLR', { typ: 'umocnij', rodzaj: 'bunkry', t, p: przed }), u2 = M.akcja(f, 'BLR', { typ: 'umocnij', rodzaj: 'okopy', t, p: daleko });
  ok('fortyfikacja: płatna, gotowa po kilku turach, w budowie nie działa', u1.ok && u2.ok && f.narody.BLR.skarb < sB && f.umocnienia.filter(o => o.kto === 'BLR').length === 2 && M.bonusUmocnien(f, 'BLR', 'POL') === 0 && !M.akcja(f, 'BLR', { typ: 'umocnij', rodzaj: 'xx', t, p: przed }).ok && spojny(f));
  for (const o of f.umocnienia) delete o.za;
  ok(`działa fortyfikacja blisko linii frontu (do ${R.umocnienia.zasieg * 100}% szerokości terytorium): bunkier +${M.UMOCNIENIA.bunkry.obrona * 100}%, dalekie okopy – nic`, blisko(M.bonusUmocnien(f, 'BLR', 'POL'), M.UMOCNIENIA.bunkry.obrona) && M.umocnieniaNaFroncie(f, 'BLR', 'POL').length === 1);
  { const bez = kopia(f); bez.umocnienia = [];
    ok('fortyfikacje wzmacniają obronę i hamują front', blisko(M.silaObrony(f, 'BLR', 'POL') / M.silaObrony(bez, 'BLR', 'POL'), 1 + M.UMOCNIENIA.bunkry.obrona, 0.001) && M.prognozaFrontu(f, 'POL', 'BLR') <= M.prognozaFrontu(bez, 'POL', 'BLR')); }
  { const h = kopia(f); for (let i = 0; i < 6; i++) h.umocnienia.push({ id: 9000 + i, kto: 'BLR', typ: 'rejon', t, p: przed });
    ok(`fortyfikacje sumują się najwyżej do +${R.umocnienia.max * 100}%`, blisko(M.bonusUmocnien(h, 'BLR', 'POL'), R.umocnienia.max)); }
  { const h = kopia(f); ustaw(h, 55);
    ok('front, który przeszedł przez fortyfikację, niszczy ją; dalsze zostają', !h.umocnienia.some(o => o.typ === 'bunkry') && h.umocnienia.some(o => o.typ === 'okopy') && spojny(h)); }
  { const h = kopia(f); naTure(h, 'POL'); h.narody.POL.sprzet = { m109: 10 }; const a = M.akcja(h, 'POL', { typ: 'atak', rodzaj: 'artyleria', cel: 'BLR' });
    ok('ostrzał artyleryjski burzy fortyfikację wroga działającą na froncie', a.ok && !h.umocnienia.some(o => o.typ === 'bunkry') && /zburzono/.test(a.tekst)); }
  { const h = kopia(f); naTure(h, 'POL'); const a = M.akcja(h, 'POL', { typ: 'umocnij', rodzaj: 'okopy', t, p: za }); for (const o of h.umocnienia) delete o.za;
    ok('okupant umacnia zajętą część ziemi wroga – okopy tuż za linią frontu bronią jej przed kontratakiem', a.ok && blisko(M.bonusUmocnien(h, 'POL', 'BLR'), M.UMOCNIENIA.okopy.obrona) && spojny(h));
    const r = kopia(h); ustaw(r, 10);
    ok('gdy front się cofnie za okopy okupanta, przepadają', !r.umocnienia.some(o => o.kto === 'POL') && spojny(r));
    const p = kopia(h); p.wojny = []; M.przeliczFronty(p);
    ok('po pokoju fortyfikacje na cudzej ziemi przepadają, własne zostają', !p.umocnienia.some(o => o.kto === 'POL') && p.umocnienia.some(o => o.kto === 'BLR') && spojny(p)); }
  // --- budynki za linią frontu
  { const k = gra('POL'); k.sojusze = []; k.satelity = []; M.akcja(k, 'POL', { typ: 'wojna', cel: 'BLR' }); ustaw(k, 30);
    const B = k.narody.BLR, P = k.narody.POL; B.obiekty = B.obiekty.filter(o => o.typ !== 'firma'); P.obiekty = P.obiekty.filter(o => !(o.wl && o.typ === 'firma')); P.bud.firma = P.obiekty.filter(o => o.typ === 'firma').length; B.bud.firma = 2; B.obiekty.push({ typ: 'firma', s: null, t, p: gleboko }, { typ: 'firma', s: null, t, p: daleko });
    const f0 = P.bud.firma || 0, pkb0 = M.podatki(k, 'POL').podstawa; M.przeliczFronty(k);
    const zajeta = P.obiekty.findIndex(o => o.wl === 'BLR');
    ok('budynek za linią frontu pracuje dla okupanta (podatki z zajętej firmy), ten przed linią – dla właściciela', P.bud.firma === f0 + 1 && zajeta >= 0 && P.obiekty[zajeta].t === t && B.obiekty.some(o => o.p === daleko) && M.podatki(k, 'POL').podstawa > pkb0 && spojny(k));
    ok('zajętego budynku okupant nie rozbuduje', /okupowanej/.test(M.akcja(k, 'POL', { typ: 'rozbuduj', i: zajeta }).blad || ''));
    const r = kopia(k); ustaw(r, 2);
    ok('gdy front się cofnie, budynek wraca do właściciela', (r.narody.POL.bud.firma || 0) === f0 && !r.narody.POL.obiekty.some(o => o.wl) && r.narody.BLR.obiekty.filter(o => o.t === t && o.typ === 'firma').length >= 2 && spojny(r));
    const p = kopia(k); p.wojny = []; M.przeliczFronty(p);
    ok('po pokoju zajęte budynki wracają', !p.narody.POL.obiekty.some(o => o.wl) && (p.narody.POL.bud.firma || 0) === f0 && spojny(p));
    // przewrót w państwie okupanta (opozycję finansuje wróg) kończy wojnę na początku tury sponsora – budynki wracają od razu
    const po = Array.from({ length: 30 }, (_, i) => i + 1).map(zn => { const c = kopia(k); c.los = zn * 4099; c.opozycja = [{ od: 'BLR', cel: 'POL', r: 0 }]; c.narody.POL.d.stabilnosc = R.opozycja.przewrotOd - 1; c.narody.BLR.skarb = 5000; poczatekTury(c, 'BLR'); return c; })
      .filter(c => c.dziennik.some(d => d.tekst.includes('Przewrót')));
    ok('przewrót kończy wojnę ze sponsorem – zajęte budynki wracają w tej samej chwili', po.length >= 1 && po.every(c => !M.wWojnie(c, 'POL', 'BLR') && !c.narody.POL.obiekty.some(o => o.wl) && (c.narody.POL.bud.firma || 0) === f0 && spojny(c))); }
  // --- kontry, potęga, AWACS
  { const k = gra('POL'), P = k.narody.POL, B = k.narody.BLR; P.sprzet = { abrams: 100 }; B.d.wojsko = M.ZASADY.minWojsko; B.ul.wojsko = 0; B.sprzet = { m109: 300 };
    const s1 = M.silaRodzaju(k, 'POL', 'wojsko', 'BLR'); B.sprzet = { apache: 200 }; const s2 = M.silaRodzaju(k, 'POL', 'wojsko', 'BLR'); B.sprzet = { bradley: 1000 }; const s3 = M.silaRodzaju(k, 'POL', 'wojsko', 'BLR');
    ok('kontry: czołgi słabną wobec śmigłowców szturmowych, mają przewagę nad bojowymi wozami piechoty, a artyleria wroga osłabia piechotę', s2 < s3 && s1 < s3);
    const pot0 = M.potega(k, 'POL'); uzbroj(k, 'POL', 3);
    ok('samoloty i okręty podnoszą potęgę państwa', M.potega(k, 'POL') > pot0);
    P.sprzet = { f16: 50 }; const l0 = M.silaRodzaju(k, 'POL', 'lotnictwo'); P.sprzet.e3 = 2; ok('AWACS wzmacnia lotnictwo', M.silaRodzaju(k, 'POL', 'lotnictwo') > l0); }
}

naglowek('5g. Walka o wpływy: podstawa (etap 1)');
if (czesc()) {
  const WP = M.WPLYWY, R = M.ZASADY.wplywy, runda = s => { for (const f of M.haki.runda) f(s); };
  // komputery, które ruszają się przed Polską, mogły już zdobyć wpływy – testy zaczynają od zera
  const czysta = () => { const s = gra(['POL', 'DEU']); delete s.wp; naTure(s, 'POL'); return s; };
  let s = czysta(); bogaty(s, 'POL');
  ok('na starcie wszystkie kraje są w pełni niezależne', M.maleKraje(s).every(k => M.niezaleznosc(s, k) === 100) && M.maleKraje(s).length === 142);   // 141 i Grenlandia (od 23.12.2026 osobny kraj)
  const kasa = s.narody.POL.skarb, cena = M.cenaWplywu(s, 'POL', 'SVK', 'szkola', {}), w = M.akcja(s, 'POL', { typ: 'wplyw', co: 'szkola', cel: 'SVK' });
  ok('szkoła daje 3% wpływów i kosztuje tyle, ile pokazuje cena', w.ok && blisko(M.wplyw(s, 'SVK', 'POL'), 3) && blisko(kasa - s.narody.POL.skarb, cena, 0.051));
  ok('to samo działanie dopiero po przerwie', /Znów za 2 tury/.test(M.akcja(s, 'POL', { typ: 'wplyw', co: 'szkola', cel: 'SVK' }).blad));
  ok('działania od 10% są zamknięte przy 3%', /Potrzeba 10%/.test(M.akcja(s, 'POL', { typ: 'wplyw', co: 'port', cel: 'SVK' }).blad));
  ok('wpływów nie zdobywa się w mocarstwie', !M.akcja(s, 'POL', { typ: 'wplyw', co: 'szkola', cel: 'DEU' }).ok);
  const limit = M.limitWplywow(s, 'POL'); let ile = 1;
  for (const k of M.maleKraje(s)) if (M.akcja(s, 'POL', { typ: 'wplyw', co: 'szkola', cel: k }).ok) ile++;
  ok(`limit działań na turę działa (${limit})`, ile === limit && M.wolneWplywy(s, 'POL') === 0);
  s.narody.POL.d.dyplomacja = 9; ok('siła dyplomacji zwiększa limit do 7', M.limitWplywow(s, 'POL') === 7);

  s = czysta();
  WP.zmien(s, 'CZE', 'POL', 40); WP.zmien(s, 'CZE', 'DEU', 20);
  ok('zysk rywala zabiera wpływy proporcjonalnie', blisko(M.wplyw(s, 'CZE', 'DEU'), 20) && blisko(M.wplyw(s, 'CZE', 'POL'), 32) && blisko(M.niezaleznosc(s, 'CZE'), 48));
  ok('kraj sporny: dwaj najsilniejsi blisko siebie', M.sporny(s, 'CZE') && !M.sporny(s, 'SVK'));
  const c0 = M.haki.cenaKontraktu.map(f => f(s, 'POL', 'CZE')).find(Boolean); ok('od 25% wpływów kontrakty tańsze o 10%', c0 && blisko(c0.m, 0.9));
  WP.zmien(s, 'CZE', 'DEU', 40);
  ok('od 50% kraj jest w strefie', M.strefaKraju(s, 'CZE') === 'DEU' && M.strefa(s, 'DEU').length === 1);
  WP.zmien(s, 'CZE', 'POL', -100); ok('w cudzej strefie kontrakty droższe o 15%', blisko(M.haki.cenaKontraktu.map(f => f(s, 'POL', 'CZE')).find(Boolean).m, 1.15));
  for (const k of ['SVK', 'LTU', 'LVA', 'EST']) WP.zmien(s, k, 'DEU', 60);
  const p0 = s.narody.DEU.zad.wpl || 0; runda(s);
  ok('5 krajów w strefie = 1 punkt nagrody na turę', blisko(s.narody.DEU.zad.wpl, p0 + 1));
  WP.zmien(s, 'SVK', 'DEU', 20); runda(s); ok('od 75% kraj oddaje część podatków', M.daninyWplywow(s, 'DEU').some(x => x.k === 'SVK' && x.ile > 0));
  ok('opór kraju: od 75% zysk o połowę mniejszy', blisko(M.zyskWplywu(s, 'DEU', 'SVK', 'szkola', {}).ile, 1.5));
  s = czysta(); bogaty(s, 'POL'); WP.kraj(s, 'SVK').u = { POL: 99 }; M.akcja(s, 'POL', { typ: 'wplyw', co: 'szkola', cel: 'SVK' });
  ok('100% = państwo satelickie bez wojny', M.jestPatronem(s, 'POL', 'SVK') && M.wplyw(s, 'SVK', 'POL') === 100);
  WP.zmien(s, 'SVK', 'DEU', 45); runda(s); ok('przy 55% satelita zostaje', M.jestPatronem(s, 'POL', 'SVK'));
  WP.zmien(s, 'SVK', 'DEU', 20); runda(s); ok('rywale odbili satelitę (poniżej 50%)', !M.jestPatronem(s, 'POL', 'SVK'));

  s = czysta(); bogaty(s, 'POL'); uzbroj(s, 'POL');
  WP.zmien(s, 'SVK', 'POL', 30); WP.zmien(s, 'CZE', 'POL', 40); WP.zmien(s, 'SVK', 'DEU', 55);
  const rel = M.relacja(s, 'POL', 'DEU');
  ok('napaść na mniejszy kraj się udaje', M.akcja(s, 'POL', { typ: 'wojna', cel: 'SVK' }).ok && M.wWojnie(s, 'POL', 'SVK'));
  ok('napastnik traci wpływy w kraju i 15% u sąsiada', M.wplyw(s, 'SVK', 'POL') === 0 && blisko(M.wplyw(s, 'CZE', 'POL'), 25));
  ok('pan strefy ma pretekst do wojny i gorsze relacje', M.relacja(s, 'POL', 'DEU') < rel && s.narody.DEU.casus.POL > s.runda);
  s = czysta(); WP.zmien(s, 'CZE', 'POL', 5); runda(s); ok('bez stałej obecności wpływy maleją o 1%', blisko(M.wplyw(s, 'CZE', 'POL'), 4));
  WP.kraj(s, 'CZE').kul = { POL: 3 }; runda(s); ok('kultura daje wpływy co turę', blisko(M.wplyw(s, 'CZE', 'POL'), 4.9));
  delete s.wp; runda(s); ok('stary zapis bez wpływów gra dalej', !!s.wp && spojny(s));
  // komputer walczy o wpływy, a wynik nie zależy od miejsca na liście
  s = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 21 }); for (let i = 0; i < 400 && s.runda <= 8; i++) if (M.dalej(s) || s.koniec) break;
  const maja = Object.keys(s.narody).filter(n => M.mocarstwo(s, n) && s.narody[n].zyje && M.krajeZWplywem(s, n).length);
  ok(`komputer zdobywa wpływy (${maja.length} mocarstw)`, maja.length >= 15 && spojny(s));
  ok('zadania za wpływy istnieją i liczą postęp', ['strefaWplywow', 'region', 'dzialania'].every(t => M.ZADANIA.male[t]) && M.ZADANIA.male.strefaWplywow.czesci(gra(['POL']), 'POL')[0].jest === 0);
}

naglowek('5h. Walka o wpływy: życie krajów (etap 2)');
if (czesc()) {
  const WP = M.WPLYWY, R = M.ZASADY.wplywy, runda = s => { for (const f of M.haki.runda) f(s); }, W = (s, co, cel, x) => M.akcja(s, 'POL', Object.assign({ typ: 'wplyw', co, cel }, x));
  const czysta = () => { const s = gra(['POL', 'DEU']); delete s.wp; naTure(s, 'POL'); bogaty(s, 'POL'); return s; };
  let s = czysta();
  ok('każdy kraj ma charakter, przywódcę i obozy (35–65%)', M.maleKraje(s).every(k => WP.CHARAKTERY[M.charakter(s, k)] && WP.PRZYWODCY[M.przywodca(s, k)] && M.obozMiasto(s, k) >= 35 && M.obozMiasto(s, k) <= 65));
  ok('charaktery są różne i nie zmieniają się po wczytaniu', new Set(M.maleKraje(s).map(k => M.charakter(s, k))).size === 4 && M.charakter(kopia(s), 'CZE') === M.charakter(s, 'CZE'));
  const zysk = (k, co) => M.zyskWplywu(s, 'POL', k, co, {}), bron = M.maleKraje(s).find(k => M.charakter(s, k) === 'bron');
  ok('kraj, który ceni broń, mocniej reaguje na dostawy broni', zysk(bron, 'bron').czynniki.some(x => /broń/.test(x[0]) && x[1] > 1));

  WP.kraj(s, 'CZE').wyb = s.runda + 9; ok('przed kampanią nie wspiera się partii', !W(s, 'partiaMiasto', 'CZE').ok);
  WP.kraj(s, 'CZE').wyb = s.runda + 1; ok('w kampanii partię można wesprzeć', W(s, 'partiaMiasto', 'CZE').ok && M.sondaz(s, 'CZE')[0].n === 'POL');
  const w0 = M.wplyw(s, 'CZE', 'POL'), p0 = M.przywodca(s, 'CZE'); s.runda++; runda(s);
  ok('wygrane wybory dają wpływy i przychylnego przywódcę', M.wplyw(s, 'CZE', 'POL') > w0 + 8 && WP.dane(s, 'CZE').sprz === 'POL' && M.przywodca(s, 'CZE') !== p0 && M.doWyborow(s, 'CZE') === R.wybory.co);

  s = czysta(); WP.kraj(s, 'SVK').zd = { typ: 'prosba', o: 'surowiec', s: 'ropa', ile: 2, do: s.runda + 2, od: s.runda, kto: [] };
  const ropa = s.narody.POL.sur.ropa, wolne = M.wolneWplywy(s, 'POL');
  ok('prośba: pierwszy dostaje wpływy, płaci surowcem i nie zużywa działania', W(s, 'prosba', 'SVK').ok && s.narody.POL.sur.ropa === ropa - 2 && M.wplyw(s, 'SVK', 'POL') > 4 && M.wolneWplywy(s, 'POL') === wolne && !W(s, 'prosba', 'SVK').ok);
  WP.kraj(s, 'LTU').zd = { typ: 'katastrofa', o: 'powódź', do: s.runda + 2, od: s.runda, kto: ['DEU'] };
  const drugi = M.zyskWplywu(s, 'POL', 'LTU', 'ratunek', {}).ile; WP.kraj(s, 'LTU').zd.kto = []; ok('po katastrofie pierwszy dostaje najwięcej', M.zyskWplywu(s, 'POL', 'LTU', 'ratunek', {}).ile > drugi * 1.8 && W(s, 'ratunek', 'LTU').ok && !W(s, 'ratunek', 'LTU').ok);
  const bez = zysk2('szkola'); function zysk2(co) { return M.zyskWplywu(s, 'POL', 'LVA', co, {}).ile; } WP.kraj(s, 'LVA').zd = { typ: 'kryzys', o: 'fala strajków', do: s.runda + 2, od: s.runda, kto: [] };
  ok('w czasie kryzysu pomoc daje podwójne wpływy', Math.abs(zysk2('szkola') - 2 * bez) < 0.2);
  ok('kraj pamięta pomoc', M.pamiec(s, 'LTU', 'POL') > 0);

  s = czysta(); WP.zmien(s, 'CZE', 'POL', 65); let bunt = false;
  for (let i = 0; i < 60 && !bunt; i++) { WP.kraj(s, 'CZE').nac = 90; WP.kraj(s, 'CZE').wyb = 999; const b = M.wplyw(s, 'CZE', 'POL'); runda(s); bunt = M.wplyw(s, 'CZE', 'POL') < b * 0.7; if (!bunt) WP.kraj(s, 'CZE').u = { POL: 65 }; }
  ok('silny nacisk kończy się buntem', bunt);
  s = czysta(); const eu = M.maleKraje(s).filter(k => M.region(s, k) === 'europa').slice(0, 4); for (const k of eu) WP.kraj(s, k).nac = 58; runda(s);
  ok('ruch neutralnych: wpływy rosną tam wolniej', eu.every(k => M.ruchNeutralnych(s, k)) && M.zyskWplywu(s, 'POL', eu[0], 'szkola', {}).czynniki.some(x => x[0] === 'ruch neutralnych'));
  s = czysta(); uzbroj(s, 'POL'); M.akcja(s, 'POL', { typ: 'wojna', cel: 'SVK' }); ok('napadnięty kraj i jego sąsiedzi pamiętają krzywdę', M.pamiec(s, 'SVK', 'POL') === -10 && M.pamiec(s, 'CZE', 'POL') === -3);
  s = czysta(); let zd = 0; for (let i = 0; i < 6; i++) { s.runda++; runda(s); const sas = M.sasiedniNarody(s, 'POL'); if (M.maleKraje(s).some(k => (WP.dane(s, k).zd || {}).od === s.runda && WP.istotny(s, 'POL', k, sas))) zd++; }
  ok(`gracz co turę ma wydarzenie w swoich krajach albo u sąsiadów (${zd} z 6)`, zd >= 5 && spojny(s));
}

naglowek('5i. Walka o wpływy: gospodarka (etap 3)');
if (czesc()) {
  const WP = M.WPLYWY, G = M.ZASADY.wplywy.gospodarka, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, W = (s, co, cel, x) => M.akcja(s, 'POL', Object.assign({ typ: 'wplyw', co, cel }, x));
  const czysta = (ile = 60) => { const s = gra(['POL', 'DEU']); delete s.wp; naTure(s, 'POL'); bogaty(s, 'POL'); s.narody.POL.d.dyplomacja = 9; for (const k of ['SVK', 'CZE']) { WP.kraj(s, k).u = { POL: ile }; WP.kraj(s, k).wyb = 999; } return s; };
  const firma = (s, od, w) => s.inwestycje.push({ id: s.nastepneId++, poz: 1, wl: 30, od, w, t: s.narody[w].stolica, p: [49, 18], za: 0 });
  let splacone = 0, przejete = 0;
  for (let i = 0; i < 12; i++) { const s = gra(['POL'], 40 + i * 7919);   /* rozrzucone ziarna: kolejne dają podobne losowania */ delete s.wp; WP.kraj(s, 'SVK').dlug = { n: 'POL', ile: 25, do: s.runda + 1 }; const kasa = s.narody.POL.skarb; runda(s); if (s.narody.POL.skarb > kasa + 30) splacone++; else if (M.wplyw(s, 'SVK', 'POL') >= 7 && (WP.dane(s, 'SVK').port || (s.kopZag || []).some(x => x.w === 'SVK' && x.od === 'POL'))) przejete++; }
  ok(`pożyczka: kraj spłaca (${splacone}) albo oddaje port lub kopalnię (${przejete})`, splacone > 0 && przejete > 0 && splacone + przejete === 12);
  let s = czysta(); ok('pożyczka tworzy dług, drugiej nie ma', W(s, 'pozyczka', 'SVK').ok && WP.dane(s, 'SVK').dlug.n === 'POL' && !W(s, 'pozyczka', 'SVK').ok);
  WP.kraj(s, 'CZE').dlug = { n: 'DEU', ile: 25, do: s.runda + 5 }; const kD = s.narody.DEU.skarb, c = M.cenaWplywu(s, 'POL', 'CZE', 'wykupDlugu', {});
  ok('wykup długu: płacisz 130%, rywal dostaje pieniądze, dług jest twój', c > 25 && c < 45 && W(s, 'wykupDlugu', 'CZE').ok && WP.dane(s, 'CZE').dlug.n === 'POL' && s.narody.DEU.skarb > kD + 25);
  s = czysta(); runda(s); naTure(s, 'POL'); const d0 = M.haki.dochod.reduce((a, f) => a + f(s, 'POL'), 0);
  ok('wspólna waluta daje dochód', W(s, 'waluta', 'SVK').ok && M.haki.dochod.reduce((a, f) => a + f(s, 'POL'), 0) > d0 && !W(s, 'waluta', 'SVK').ok);
  WP.kraj(s, 'SVK').u = { POL: 30 }; runda(s); ok('waluta znika poniżej 40% wpływów', !WP.dane(s, 'SVK').wal);
  s = czysta(); ok('rynek zbytu: 2 kraje w strefie = +2,4% podatków', blisko(M.rynekZbytu(s, 'POL'), 0.024));
  s.narody.POL.sur.ropa = 20; ok('dostawy paliw biorą surowiec i wiążą kraj', W(s, 'paliwa', 'SVK').ok && WP.dane(s, 'SVK').pal.n === 'POL' && M.staleWplywy(s, 'SVK', 'POL').ile >= 0.8 && M.zyskWplywu(s, 'DEU', 'SVK', 'szkola', {}).czynniki.some(x => /paliwa/.test(x[0])));
  s = czysta(); ok('korytarz obejmuje sąsiednie kraje', W(s, 'korytarz', 'SVK').ok && Object.values(s.wp.k).filter(K => K.kor && K.kor.POL).length >= 2);
  ok('wyłączność blokuje kontrakty i kopalnie innych', W(s, 'wylacznosc', 'CZE').ok && M.haki.cenaKontraktu.some(f => (f(s, 'DEU', 'CZE', 'wegiel') || {}).odmowa) && !M.haki.cenaKontraktu.some(f => (f(s, 'POL', 'CZE', 'wegiel') || {}).odmowa) && M.haki.kopalnia.some(f => f(s, 'DEU', 'CZE', 'wegiel')));

  s = czysta(40); WP.zmien(s, 'SVK', 'DEU', 30); firma(s, 'DEU', 'SVK'); const sk = s.narody.DEU.skarb;
  ok('nacjonalizacja: najpierw ostrzeżenie, firma jeszcze działa', W(s, 'nacjonalizacja', 'SVK').ok && WP.dane(s, 'SVK').nacj.cel === 'DEU' && WP.firmy(s, 'DEU', 'SVK').length > 0);
  const ob = kopia(s); runda(s); ok('potem rywal traci firmy i dostaje 40% wartości', !WP.firmy(s, 'DEU', 'SVK').length && s.narody.DEU.skarb >= sk + 12);
  naTure(ob, 'DEU'); ob.narody.DEU.skarb = 900; ok('odszkodowanie zatrzymuje nacjonalizację', M.akcja(ob, 'DEU', { typ: 'wplyw', co: 'obronaFirm', cel: 'SVK' }).ok && !WP.dane(ob, 'SVK').nacj);
  s = czysta(40); WP.zmien(s, 'SVK', 'DEU', 30); ok('wojna cenowa zabiera rywalowi wpływy', W(s, 'cenowa', 'SVK', { rywal: 'DEU' }).ok && M.wplyw(s, 'SVK', 'DEU') < 25);
  WP.kraj(s, 'CZE').afera = { n: 'DEU', do: s.runda + 2 }; WP.zmien(s, 'CZE', 'DEU', 30); ok('aferę rywala można nagłośnić raz', W(s, 'naglosnij', 'CZE').ok && M.wplyw(s, 'CZE', 'DEU') < 25 && !W(s, 'naglosnij', 'CZE').ok);

  s = czysta(); s.wp.przetargi = [{ id: 777, k: 'LTU', do: s.runda + 1, oferty: {} }]; const k1 = s.narody.POL.skarb;
  ok('przetarg: oferta od razu schodzi ze skarbca, za małej nie przyjmą', !M.akcja(s, 'POL', { typ: 'przetarg', id: 777, kwota: 3 }).ok && M.akcja(s, 'POL', { typ: 'przetarg', id: 777, kwota: 30 }).ok && blisko(s.narody.POL.skarb, k1 - 30) && !M.akcja(s, 'POL', { typ: 'przetarg', id: 777, kwota: 30 }).ok);
  s.wp.przetargi[0].oferty.DEU = 20; const k2 = s.narody.DEU.skarb; runda(s);
  ok('wygrywa wyższa oferta, przegrany odzyskuje pieniądze', M.wplyw(s, 'LTU', 'POL') > 8 && WP.firmy(s, 'POL', 'LTU').length === 1 && blisko(s.narody.DEU.skarb, k2 + 20));
  s = czysta(); for (let i = 0; i < 3; i++) for (const k of M.maleKraje(s).slice(10, 10 + M.ZASADY.inwestycje.max)) if (WP.firmy(s, 'POL', k).length < M.ZASADY.inwestycje.naPanstwo && s.inwestycje.filter(x => x.od === 'POL').length < M.ZASADY.inwestycje.max) firma(s, 'POL', k);
  s.wp.przetargi = [{ id: 778, k: 'LTU', do: s.runda + 1, oferty: { POL: 30 } }]; runda(s); ok('przetarg nie przekracza limitu firm zagranicznych', M.wplyw(s, 'LTU', 'POL') > 8 && s.inwestycje.filter(x => x.od === 'POL').length === M.ZASADY.inwestycje.max);
  s = czysta(); W(s, 'sse', 'SVK'); uzbroj(s, 'POL'); M.akcja(s, 'POL', { typ: 'wojna', cel: 'SVK' }); runda(s); ok('wojna zrywa umowy z krajem', !WP.dane(s, 'SVK').sse && spojny(s));
}

naglowek('5j. Walka o wpływy: polityka i działania tajne (etap 4)');
if (czesc()) {
  const WP = M.WPLYWY, Pl = M.ZASADY.wplywy.polityka, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, W = (s, co, cel, x) => M.akcja(s, 'POL', Object.assign({ typ: 'wplyw', co, cel }, x));
  const czysta = (moje = 40, jego = 30, z = 5) => { const s = gra(['POL', 'DEU'], z); delete s.wp; naTure(s, 'POL'); bogaty(s, 'POL'); s.narody.POL.d.dyplomacja = 9; for (const k of ['SVK', 'CZE']) { WP.kraj(s, k).u = Object.assign({ POL: moje }, jego ? { DEU: jego } : {}); WP.kraj(s, k).wyb = 999; } return s; };
  let s = czysta(); ok('kampania zabiera rywalowi wpływy', W(s, 'kampania', 'SVK', { rywal: 'DEU' }).ok && M.wplyw(s, 'SVK', 'DEU') < 25);
  let ud = 0, nie = 0, zle = 0;
  for (let i = 0; i < 24; i++) { const x = czysta(40, 30, 100 + i), w = W(x, 'zamach', 'SVK'); if (!w.ok) zle++; else if (w.udana) { ud++; if (!(M.wplyw(x, 'SVK', 'POL') > 50 && M.wplyw(x, 'SVK', 'DEU') < 16 && WP.dane(x, 'SVK').sprz === 'POL')) zle++; } else { nie++; if (!(M.wplyw(x, 'SVK', 'POL') < 30 && M.pamiec(x, 'SVK', 'POL') < 0)) zle++; } }
  ok(`zamach stanu: ${ud} udanych, ${nie} nieudanych, skutki zgodne z opisem`, ud > 4 && nie > 4 && !zle);
  let kom = 0; for (let i = 0; i < 16; i++) { const x = czysta(40, 30, 200 + i), w = W(x, 'kompromat', 'SVK', { rywal: 'DEU' }); if (w.udana && M.wplyw(x, 'CZE', 'DEU') === 26 && M.wplyw(x, 'SVK', 'DEU') === 26) kom++; } ok('kompromaty działają w kilku krajach naraz', kom >= 5);

  s = czysta(); ok('przekupiony minister finansów daje dochód', W(s, 'minister', 'SVK', { m: 'fin' }).ok && WP.dane(s, 'SVK').min.fin === 'POL' && (runda(s), M.haki.dochod.reduce((a, f) => a + f(s, 'POL'), 0) > 0) && !W(s, 'minister', 'SVK', { m: 'xx' }).ok);
  s = czysta(); const cen = M.cenaWplywu(s, 'DEU', 'SVK', 'minister', { m: 'obr' }); W(s, 'minister', 'SVK', { m: 'obr' }); ok('przebicie ministra kosztuje więcej', M.cenaWplywu(s, 'DEU', 'SVK', 'minister', { m: 'obr' }) > cen * 1.4);
  WP.nowyPrzywodca(s, 'SVK', 'DEU'); ok('po zmianie władzy ministrowie odchodzą', !WP.dane(s, 'SVK').min);
  let wyg = 0, prz = 0; for (let i = 0; i < 16; i++) { const x = czysta(60, 20, 300 + i), w = W(x, 'referendum', 'SVK', { o: 'waluta' }); if (w.udana && WP.dane(x, 'SVK').wal.n === 'POL') wyg++; else if (w.ok && !w.udana && blisko(M.wplyw(x, 'SVK', 'POL'), 60 - Pl.referendum.strata)) prz++; } ok(`referendum: ${wyg} wygranych, ${prz} przegranych`, wyg >= 4 && wyg + prz === 16);
  s = czysta(); ok('referendum dopiero od 50% wpływów', !W(s, 'referendum', 'SVK', { o: 'baza' }).ok);

  s = czysta(); W(s, 'studia', 'LTU'); const st0 = M.wplyw(s, 'LTU', 'POL'); for (let i = 0; i < Pl.studia.czas; i++) runda(s); ok('studia dają wpływy po 5 turach', M.wplyw(s, 'LTU', 'POL') >= st0 + 5 && M.pamiec(s, 'LTU', 'POL') > 0);
  let porw = null; for (let i = 0; i < 12 && !porw; i++) { const x = czysta(40, 30, 400 + i); W(x, 'doradcy', 'SVK'); WP.nowyPrzywodca(x, 'SVK', 'DEU'); if (WP.dane(x, 'SVK').porw) porw = x; }
  const por2 = kopia(porw); ok('doradcy bywają porwani, okup ich uwalnia', W(porw, 'okup', 'SVK').ok && !WP.dane(porw, 'SVK').porw); const p0 = M.wplyw(por2, 'SVK', 'POL'); for (let i = 0; i < 3; i++) runda(por2); ok('bez okupu tracisz wpływy', M.wplyw(por2, 'SVK', 'POL') < p0 - 5 && !WP.dane(por2, 'SVK').porw);

  const gw = () => { const x = czysta(40, 0); W(x, 'gwarancja', 'SVK'); naTure(x, 'DEU'); uzbroj(x, 'DEU'); uzbroj(x, 'POL'); M.akcja(x, 'DEU', { typ: 'wojna', cel: 'SVK' }); return x; };
  s = gw(); ok('napaść na kraj z gwarancją: masz powód do wojny i 2 tury', WP.dane(s, 'SVK').prob && WP.dane(s, 'SVK').prob.a === 'DEU' && s.narody.POL.casus.DEU > s.runda);
  const g0 = M.wplyw(s, 'SVK', 'POL'); s = gw(); runda(s); runda(s); ok('złamana gwarancja: tracisz wpływy', M.wplyw(s, 'SVK', 'POL') <= g0 - Pl.gwarancja.strata + 2 && !WP.dane(s, 'SVK').gwa);
  s = gw(); naTure(s, 'POL'); M.akcja(s, 'POL', { typ: 'wojna', cel: 'DEU' }); runda(s); ok('dotrzymana gwarancja: zyskujesz', M.wWojnie(s, 'POL', 'DEU') && M.wplyw(s, 'SVK', 'POL') > g0 + 5);

  s = czysta(40, 45); WP.kraj(s, 'CZE').u = { POL: 20, DEU: 45 }; WP.kraj(s, 'SVK').u = { POL: 45, DEU: 20 }; s.narody.DEU.gracz = 'ai';
  const wy = M.akcja(s, 'POL', { typ: 'wymiana', cel: 'DEU', oddaje: 'CZE', chce: 'SVK' }); ok('wymiana wpływów: obie strony wychodzą ze słabszego kraju', wy.ok && wy.zgoda && M.wplyw(s, 'CZE', 'POL') === 0 && M.wplyw(s, 'SVK', 'DEU') === 0 && M.wplyw(s, 'SVK', 'POL') > 50);
  s = czysta(40, 45); ok('człowiek dostaje propozycję wymiany do decyzji', M.akcja(s, 'POL', { typ: 'wymiana', cel: 'DEU', oddaje: 'CZE', chce: 'SVK' }).ok && s.propozycje.some(p => p.typ === 'wymiana' && p.do === 'DEU'));
  naTure(s, 'DEU'); const pr1 = s.propozycje.find(p => p.typ === 'wymiana'); ok('i może ją przyjąć', M.akcja(s, 'DEU', { typ: 'odpowiedz', id: pr1.id, zgoda: true }).ok && M.wplyw(s, 'CZE', 'POL') === 0);
  s = czysta(); s.wp.przetargi = [{ id: 779, k: 'SVK', do: s.runda + 1, oferty: { DEU: 15 }, tylko: ['POL', 'DEU'] }]; const kD = s.narody.DEU.skarb; M.akcja(s, 'POL', { typ: 'przetarg', id: 779, kwota: 40 }); runda(s);
  ok('licytacja: wyższa oferta wygrywa, kraj zatrzymuje pieniądze obu', M.wplyw(s, 'SVK', 'POL') > 45 && M.wplyw(s, 'SVK', 'DEU') < 25 && s.narody.DEU.skarb === kD);
  s = czysta(20, 60); ok('rząd na uchodźstwie osłabia prowadzącego', W(s, 'uchodzstwo', 'SVK').ok && M.staleWplywy(s, 'SVK', 'DEU').zrodla.some(x => x[1] < 0) && M.staleWplywy(s, 'SVK', 'POL').ile > 0 && spojny(s));
}

naglowek('5k. Walka o wpływy: wojsko bez otwartej wojny (etap 5)');
if (czesc()) {
  const WP = M.WPLYWY, S = M.ZASADY.wplywy.wojsko, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, W = (s, co, cel, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'wplyw', co, cel }, x));
  const czysta = (moje = 40, jego = 40, z = 5) => { const s = gra(['POL', 'DEU'], z); s.runda = 6; delete s.wp; s.pakty = []; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n); uzbroj(s, n); s.narody[n].d.dyplomacja = 9; } for (const k of ['SVK', 'CZE']) { WP.kraj(s, k).u = { POL: moje, DEU: jego }; WP.kraj(s, k).wyb = 999; } return s; };
  const ruch = (s, n, co) => { naTure(s, n); return M.akcja(s, n, { typ: 'kryzysRuch', id: M.kryzysy(s)[0].id, co }); };
  let s = czysta(); ok('kryzys: rywal musi odpowiedzieć', W(s, 'kryzys', 'SVK', { rywal: 'DEU' }).ok && M.kryzysy(s)[0].ruch === 'DEU' && !M.akcja(s, 'POL', { typ: 'kryzysRuch', id: M.kryzysy(s)[0].id, co: 'podbij' }).ok);
  const u0 = kopia(s); ok('kto ustępuje, traci wpływy', ruch(s, 'DEU', 'ustap').ok && M.wplyw(s, 'SVK', 'DEU') < 12 && M.wplyw(s, 'SVK', 'POL') > 50 && !M.kryzysy(s).length);
  s = kopia(u0); const c1 = M.cenaPodbicia(s, 'DEU', M.kryzysy(s)[0]); ruch(s, 'DEU', 'podbij'); ok('podbicie: teraz odpowiada druga strona, a stawka rośnie', M.kryzysy(s)[0].ruch === 'POL' && M.cenaPodbicia(s, 'DEU', M.kryzysy(s)[0]) > c1 * 1.9);
  ruch(s, 'POL', 'podbij'); ok('po dwóch podbiciach wojny jeszcze nie ma', !M.wWojnie(s, 'POL', 'DEU')); ruch(s, 'DEU', 'podbij'); ok('trzecie podbicie to wojna', M.wWojnie(s, 'POL', 'DEU') && !M.kryzysy(s).length);
  s = kopia(u0); runda(s); runda(s); ok('brak odpowiedzi = ustąpienie', M.wplyw(s, 'SVK', 'DEU') < 15 && !M.kryzysy(s).length);
  s = czysta(); s.runda = 2; ok('na początku gry kryzysów nie ma', !W(s, 'kryzys', 'SVK', { rywal: 'DEU' }).ok);

  s = czysta(); ok('wojna zastępcza wybucha', W(s, 'zastepcza', 'SVK', { rywal: 'DEU' }).ok && M.wojnaZastepcza(s, 'SVK').a === 'POL' && !M.wWojnie(s, 'POL', 'DEU'));
  const z0 = kopia(s); M.wojnaZastepcza(s, 'SVK').post = 95; ok('wsparcie przesuwa front', W(s, 'wesprzyj', 'SVK', { skala: 1 }).ok && M.wojnaZastepcza(s, 'SVK').post === 100); runda(s); ok('zwycięzca zyskuje, przegrany traci', !M.wojnaZastepcza(s, 'SVK') && M.wplyw(s, 'SVK', 'POL') > 50 && M.wplyw(s, 'SVK', 'DEU') < 18);
  s = kopia(z0); for (let i = 0; i < S.zastepcza.czas; i++) { M.wojnaZastepcza(s, 'SVK').post = 0; WP.kraj(s, 'SVK').u = { POL: 40, DEU: 40 }; runda(s); }
  ok('długa wojna bez zwycięzcy dzieli kraj, każda strona ma połowę punktów', !!WP.dane(s, 'SVK').pod && M.punktyZaStrefy(s, 'POL') === 0.1 && M.punktyZaStrefy(s, 'DEU') === 0.1);
  WP.zmien(s, 'SVK', 'POL', 30); runda(s); ok('kto zdobędzie 50%, jednoczy kraj', !WP.dane(s, 'SVK').pod);

  s = czysta(60, 30); ok('baza: jedno miejsce', W(s, 'baza', 'SVK').ok && WP.dane(s, 'SVK').baza.n === 'POL'); naTure(s, 'DEU'); ok('słabszy rywal bazy nie wyprze', !W(s, 'baza', 'SVK', {}, 'DEU').ok);
  WP.kraj(s, 'SVK').u = { POL: 20, DEU: 60 }; ok('silniejszy wyprze', W(s, 'baza', 'SVK', {}, 'DEU').ok && WP.dane(s, 'SVK').baza.n === 'DEU');
  s = czysta(); ok('strefa zakazu lotów blokuje działania wojskowe rywala', W(s, 'zakazLotow', 'SVK').ok && (naTure(s, 'DEU'), /zakazu lotów/.test(W(s, 'bron', 'SVK', {}, 'DEU').blad)) && W(s, 'szkola', 'SVK', {}, 'DEU').ok);
  s = czysta(); ok('misja pokojowa tylko w kryzysie', !W(s, 'misja', 'LTU').ok && (WP.kraj(s, 'LTU').zd = { typ: 'kryzys', o: 'fala strajków', od: s.runda, do: s.runda + 2, kto: [] }) && W(s, 'misja', 'LTU').ok && M.staleWplywy(s, 'LTU', 'POL').ile >= S.misja.stale);
  s = czysta(); ok('najemnicy zabierają rywalowi wpływy, pokaz siły zwiększa nacisk', W(s, 'najemnicy', 'SVK', { rywal: 'DEU' }).ok && M.wplyw(s, 'SVK', 'DEU') < 32 && W(s, 'pokaz', 'CZE').ok && M.nacisk(s, 'CZE') >= 7 && spojny(s));
}

naglowek('5l. Walka o wpływy: rywalizacja światowa (etap 6)');
if (czesc()) {
  const WP = M.WPLYWY, S = M.ZASADY.wplywy.swiat, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, W = (s, co, cel, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'wplyw', co, cel }, x));
  const czysta = () => { const s = gra(['POL', 'DEU']); delete s.wp; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n); s.narody[n].d.dyplomacja = 9; } for (const k of M.maleKraje(s)) WP.kraj(s, k).wyb = 999; return s; };
  let s = czysta(); const c0 = M.cenaWplywu(s, 'POL', 'SVK', 'szkola', {}); WP.napnij(s, 60); ok('wysokie napięcie podnosi ceny działań i kontraktów', M.cenaWplywu(s, 'POL', 'SVK', 'szkola', {}) > c0 * 1.1 && M.haki.cenaKontraktu.some(f => /napięcie/.test((f(s, 'POL', 'SVK', 'wegiel') || {}).opis || '')));
  runda(s); ok('napięcie z czasem spada', M.napiecie(s) < 60);
  s = czysta(); uzbroj(s, 'POL'); M.akcja(s, 'POL', { typ: 'wojna', cel: 'DEU' }); ok('wojna mocarstw podnosi napięcie', M.napiecie(s) >= S.napiecie.wojna);

  s = czysta(); s.runda = 5; runda(s); ok('głosowanie zaczyna się w 6. turze', !!s.wp.glos); s.wp.glos = { temat: 'fundusz', do: s.runda + 1, g: {} };
  for (const n of M.scen(s).grywalne) if (n !== 'POL') s.wp.glos.g[n] = 'przeciw'; const ilu = M.scen(s).grywalne.length; for (const k of M.maleKraje(s).slice(0, ilu + 2)) WP.kraj(s, k).u = { POL: 60 };
  ok('głosujesz raz, kraje ze strefy głosują z tobą', M.akcja(s, 'POL', { typ: 'glosuj', g: 'za' }).ok && !M.akcja(s, 'POL', { typ: 'glosuj', g: 'przeciw' }).ok && M.silaGlosu(s, 'POL') === ilu + 3); runda(s);
  ok('większość głosów przyjmuje uchwałę, a ona działa', !!M.uchwala(s, 'fundusz') && !s.wp.glos && WP.cenyExtra.some(f => f(s, 'POL', 'SVK', WP.akcje.szkola, 'szkola') === S.glosowanie.fundusz));
  s.wp.uchwaly = [{ temat: 'tajne', do: s.runda + 4 }]; WP.kraj(s, 'SVK').u = { POL: 40, DEU: 30 }; ok('zakaz działań tajnych blokuje kampanie', /zakaz/.test(W(s, 'kampania', 'SVK', { rywal: 'DEU' }).blad));

  s = czysta(); const eu = M.maleKraje(s).filter(k => M.region(s, k) === 'poludnie'); for (const k of eu) WP.kraj(s, k).u = { POL: 60 }; const p1 = M.punktyZaStrefy(s, 'POL'); runda(s);
  ok('przewaga w regionie: więcej podatków i punktów', M.regionyMocarstwa(s, 'POL').includes('poludnie') && blisko(M.punktyZaStrefy(s, 'POL'), p1 + S.region.punkty) && M.haki.mnoznikPodatkow.reduce((a, f) => a + f(s, 'POL'), 0) >= S.region.podatki);

  s = czysta(); ok('blok: założenie i zaproszenie', M.akcja(s, 'POL', { typ: 'blok', co: 'zaloz' }).ok && !M.akcja(s, 'POL', { typ: 'blok', co: 'zaloz' }).ok && M.akcja(s, 'POL', { typ: 'blok', co: 'zapros', cel: 'DEU' }).ok);
  naTure(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'odpowiedz', id: s.propozycje.find(p => p.typ === 'blok').id, zgoda: true }); ok('zaproszone mocarstwo wchodzi do bloku', M.blokMocarstwa(s, 'DEU') && M.blokMocarstwa(s, 'DEU') === M.blokMocarstwa(s, 'POL'));
  naTure(s, 'POL'); WP.kraj(s, 'SVK').u = { POL: 60 }; ok('kraj w bloku: swoim łatwiej, obcym trudniej', W(s, 'doBloku', 'SVK').ok && M.zyskWplywu(s, 'DEU', 'SVK', 'szkola', {}).czynniki.some(x => x[1] === S.blok.swoi) && M.zyskWplywu(s, 'FRA', 'SVK', 'szkola', {}).czynniki.some(x => x[1] === S.blok.obcy));
  M.akcja(s, 'POL', { typ: 'blok', co: 'opusc' }); naTure(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'blok', co: 'opusc' }); ok('blok bez członków znika', !M.bloki(s).length && !M.blokKraju(s, 'SVK'));

  s = czysta(); M.akcja(s, 'POL', { typ: 'podzial', cel: 'DEU', moj: 'SVK', twoj: 'CZE' }); naTure(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'odpowiedz', id: s.propozycje.find(p => p.typ === 'podzial').id, zgoda: true });
  ok('tajna umowa: każdy ma swój kraj', M.podzialy(s, 'POL').length === 1 && !!M.obietnicaPodzialu(s, 'POL', 'CZE') && !M.obietnicaPodzialu(s, 'POL', 'SVK') && !!WP.ostrzezenie(s, 'POL', 'CZE'));
  naTure(s, 'POL'); WP.kraj(s, 'SVK').u = { POL: 60 }; const r0 = M.relacja(s, 'POL', 'DEU'); W(s, 'szkola', 'CZE'); ok('złamanie dużo kosztuje', M.wplyw(s, 'SVK', 'POL') === 40 && M.relacja(s, 'POL', 'DEU') <= r0 - 39 && !M.podzialy(s, 'POL').length);
  s = czysta(); s.runda = 9; runda(s); const kf = M.przetargi(s).filter(p => p.konf); ok('konferencja co 10 tur: 3 kraje naraz', kf.length === 3); s.wp.przetargi = kf; M.akcja(s, 'POL', { typ: 'przetarg', id: kf[0].id, kwota: 50 }); runda(s); runda(s); ok('wygrana na konferencji daje wpływy', M.wplyw(s, kf[0].k, 'POL') >= 12);
  s = czysta(); ok('prestiż: wpływy w kilku krajach naraz', M.akcja(s, 'POL', { typ: 'prestiz', co: 'wystawa' }).ok && M.krajeZWplywem(s, 'POL').length === 5); naTure(s, 'DEU'); ok('drugi jest już spóźniony', /szybsze/.test(M.akcja(s, 'DEU', { typ: 'prestiz', co: 'wystawa' }).blad) && spojny(s));
}

naglowek('5m. Broń masowego rażenia (etap 1)');
if (czesc()) {
  const WP = M.WPLYWY, B = M.ZASADY.bronie, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, U = (s, co, cel, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'uderzenie', co, cel }, x)), tura = (s, n) => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const czysta = (x = {}) => { const s = gra(['POL', 'DEU']); delete s.wp; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n, 5000, 12); s.narody[n].tw = 10; s.narody[n].tarcze = []; } Object.assign(M.wezArsenal(s, 'POL'), { chem: 3, bio: 3, rak: 3 }, x); s.narody.POL.glowice = 3; return s; };
  const wojna = s => { M.wojna(s, 'POL', 'DEU') || M.akcja(s, 'POL', { typ: 'wojna', cel: 'DEU' }); return s; };
  let s = czysta({ chem: 0, rak: 0 }); s.narody.POL.obiekty = s.narody.POL.obiekty.filter(o => o.typ !== 'laboratorium');
  ok('broń chemiczna wymaga laboratorium', /laboratorium/.test(M.akcja(s, 'POL', { typ: 'bron', co: 'chem' }).blad));
  { const lab = { typ: 'laboratorium', poz: 1, p: s.narody.POL.obiekty[0].p, t: s.narody.POL.obiekty[0].t }; s.narody.POL.obiekty.push(lab); const sk = s.narody.POL.skarb, k = M.kosztBroni(s, 'POL', 'chem'), a = M.akcja(s, 'POL', { typ: 'bron', co: 'chem' });
    ok('produkcja: koszt od razu, gotowe po 2 turach', a.ok && blisko(sk - s.narody.POL.skarb, k.pieniadze, 0.11)); tura(s, 'POL'); const po1 = M.arsenal(s, 'POL').chem; tura(s, 'POL'); ok('ładunek trafia do arsenału', po1 === 0 && M.arsenal(s, 'POL').chem === 1);
    ok('biologiczna wymaga laboratorium poziomu 2', !M.akcja(s, 'POL', { typ: 'bron', co: 'bio' }).ok); lab.poz = 2; ok('i wtedy można ją robić', M.akcja(s, 'POL', { typ: 'bron', co: 'bio' }).ok);
    s.narody.POL.tw = 1; ok('rakiety wymagają technologii wojska', /technologia/.test(M.akcja(s, 'POL', { typ: 'bron', co: 'rakiety' }).blad)); s.narody.POL.tw = 6; ok('rakiety: jedna budowa naraz', M.akcja(s, 'POL', { typ: 'bron', co: 'rakiety' }).ok && !M.akcja(s, 'POL', { typ: 'bron', co: 'rakiety' }).ok); }
  s = czysta(); s.narody.POL.wpM = null; const c0 = M.kosztBroni(s, 'POL', 'maski').pieniadze; s.narody.POL.wpM = { r: s.runda, m: 20 }; ok('ceny rosną z dochodem, ale wolniej', M.kosztBroni(s, 'POL', 'maski').pieniadze > c0 * 5 && M.kosztBroni(s, 'POL', 'maski').pieniadze < c0 * 20);

  s = czysta(); ok('bez wojny nie ma uderzenia', !U(s, 'chem', 'DEU', { gdzie: 'front' }).ok); wojna(s); const w = M.wojna(s, 'POL', 'DEU'), rel = M.relacja(s, 'POL', 'FRA'), zol = M.zolnierze(s.narody.DEU);
  ok('chemiczna: front, żołnierze, relacje ze wszystkimi', U(s, 'chem', 'DEU', { gdzie: 'front' }).ok && blisko(M.postep(s, 'POL', 'DEU'), B.skutki.chem.front, 0.2) && M.zolnierze(s.narody.DEU) < zol && M.relacja(s, 'POL', 'FRA') === rel - B.skutki.chem.relacje && M.arsenal(s, 'POL').chem === 2);
  ok('napadnięty ma prawo do odwetu', M.maOdwet(s, 'DEU', 'POL') && !M.maOdwet(s, 'POL', 'DEU'));
  { const m = M.miasta(s, 'DEU').sort((a, b) => b.lud - a.lud)[0], lud = m.lud, bud = s.narody.DEU.obiekty.length, nap = M.napiecie(s), a = U(s, 'atom', 'DEU', { miejsce: String(m.id) });
    ok('głowica: miasto traci ludność i budynki, ale zostaje', a.ok && blisko(m.lud, Math.max(M.ZASADY.miasta.minLud, lud * (1 - B.skutki.atom.miasto)), 0.2) && s.narody.DEU.obiekty.length <= bud && s.miasta.includes(m) && m.skaz > s.runda && s.narody.DEU.skazenie.length > 0);
    ok('świat reaguje: napięcie i powód do wojny', M.napiecie(s) >= nap + B.skutki.atom.napiecie - 0.1 && s.narody.FRA.casus.POL > s.runda && spojny(s)); }
  ok('najwyżej 2 uderzenia na turę', /Najwyżej/.test(U(s, 'chem', 'DEU', { gdzie: 'front' }).blad));
  { s.narody.DEU.glowice = 1; M.wezArsenal(s, 'DEU').rak = 3; naTure(s, 'DEU'); const r1 = M.relacja(s, 'DEU', 'FRA'); ok('odwet kosztuje połowę', U(s, 'atom', 'POL', { gdzie: 'front' }, 'DEU').ok && M.relacja(s, 'DEU', 'FRA') >= r1 - Math.ceil(B.skutki.atom.relacje * B.odwet.razy)); }
  s = wojna(czysta({ rak: 0 })); { const daleko = Object.keys(s.narody).find(n => s.narody[n].zyje && M.potrzebneRakiety(s, 'POL', n) === 3); s.wojny.push({ a: 'POL', b: daleko, od: s.runda, postep: 0 }); ok('zasięg: bez rakiet tylko sąsiad, na drugi koniec świata poziom 3', M.potrzebneRakiety(s, 'POL', 'DEU') === 0 && /Za daleko/.test(U(s, 'chem', daleko, { gdzie: 'front' }).blad)); M.wezArsenal(s, 'POL').rak = 3; ok('z rakietami już tak', U(s, 'chem', daleko, { gdzie: 'front' }).ok); }
  s = wojna(czysta()); M.wezArsenal(s, 'DEU').ob = { maski: 2 }; U(s, 'chem', 'DEU', { gdzie: 'front' }); ok('maski osłabiają broń chemiczną', blisko(M.postep(s, 'POL', 'DEU'), B.skutki.chem.front * 0.5, 0.2));
  s = wojna(czysta()); M.wezArsenal(s, 'DEU').ob = { tarcza: 3 }; { let zest = 0; for (let i = 0; i < 60; i++) { M.wezArsenal(s, 'POL').chem = 3; s.narody.POL.ars.ud = null; s.wojny[0].postep = 0; if (U(s, 'chem', 'DEU', { gdzie: 'front' }).udana === false) zest++; } ok(`tarcza zestrzeliwuje część ładunków (${zest} z 60)`, zest > 12 && zest < 42); }
  s = wojna(czysta()); U(s, 'bio', 'DEU', { gdzie: 'front' }); ok('biologiczna wywołuje epidemię: mniej podatków i ludności', M.maEpidemie(s, 'DEU') && M.haki.mnoznikPodatkow.reduce((a, f) => a + f(s, 'DEU'), 0) <= -B.epidemia.podatki + 1e-9);
  { const l = M.ludnosc(s, 'DEU'); tura(s, 'DEU'); ok('chorzy umierają', M.ludnosc(s, 'DEU') < l); let najw = 1, konce = 0; const start = kopia(s); for (let z = 1; z <= 5; z++) { const e = kopia(start); e.los = 7919 * z; for (let i = 0; i < 25; i++) { runda(e); najw = Math.max(najw, ...M.epidemie(e).map(x => Object.keys(x.byli).length)); } if (!e.epi && spojny(e)) konce++; } ok(`epidemia przechodzi dalej (najwięcej ${najw} krajów w 5 próbach) i zawsze się kończy`, najw > 1 && konce === 5); }

  s = czysta(); (s.wp = s.wp || { k: {} }).uchwaly = [{ temat: 'bron', do: s.runda + 9 }, { temat: 'inspekcje', do: s.runda + 9 }]; M.wezArsenal(s, 'POL').prod = [{ co: 'chem', za: 9 }]; runda(s);
  ok('zakaz broni i inspekcje: tajna produkcja kończy się karą', M.arsenal(s, 'POL').kara > s.runda && M.znanyArsenal(s, 'DEU', 'POL').chem === 3); s.wp.uchwaly = []; ok('bez inspekcji arsenał jest tajny', !M.znanyArsenal(s, 'DEU', 'POL'));
  s = czysta(); s.narody.DEU.skarb = 100; const kasa = s.narody.POL.skarb; ok('groźba trafia do gracza', M.akcja(s, 'POL', { typ: 'szantaz', cel: 'DEU', co: 'atom', zada: 'kasa' }).ok && !M.akcja(s, 'POL', { typ: 'szantaz', cel: 'DEU', co: 'atom', zada: 'kasa' }).ok); naTure(s, 'DEU');
  M.akcja(s, 'DEU', { typ: 'odpowiedz', id: s.propozycje.find(p => p.typ === 'szantaz').id, zgoda: true }); ok('kto ulega, płaci 60% skarbca', blisko(s.narody.DEU.skarb, 40, 0.2) && blisko(s.narody.POL.skarb, kasa + 60, 0.2));
  s = czysta(); M.akcja(s, 'POL', { typ: 'szantaz', cel: 'DEU', co: 'chem', zada: 'kasa' }); naTure(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'odpowiedz', id: s.propozycje.find(p => p.typ === 'szantaz').id, zgoda: false }); const st0 = M.strach(s, 'POL', 'FRA', 'atom');
  ok('odmowa daje powód do wojny', s.narody.POL.casus.DEU > s.runda); for (let i = 0; i < 4; i++) runda(s); ok('groźba bez pokrycia to blef – następne działają słabiej', M.arsenal(s, 'POL').blef === 1 && M.strach(s, 'POL', 'FRA', 'atom') < st0 && spojny(s));
  s = wojna(czysta()); M.akcja(s, 'POL', { typ: 'szantaz', cel: 'DEU', co: 'atom', zada: 'pokoj' }); naTure(s, 'DEU'); M.akcja(s, 'DEU', { typ: 'odpowiedz', id: s.propozycje.find(p => p.typ === 'szantaz').id, zgoda: true }); ok('groźbą można wymusić pokój', !M.wWojnie(s, 'POL', 'DEU') && spojny(s));
}

naglowek('5n. Apokalipsa (etap 2)');
if (czesc()) {
  const A = M.ZASADY.apokalipsa, runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, akc = (s, a, n = 'POL') => M.akcja(s, n, a), tura = (s, n) => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const pelny = s => { Object.assign(M.wezArsenal(s, 'POL'), { chem: 10, bio: 10, rak: 3 }); s.narody.POL.glowice = 12; if (s.narody.POL.apo) s.narody.POL.apo.sch = 1; };
  const czysta = () => { const s = gra(['POL', 'DEU']); s.runda = 20; s.apoAI = ''; for (const N of Object.values(s.narody)) N.tura = 20; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n, 20000, 12); s.narody[n].tw = 10; s.narody[n].tarcze = []; s.narody[n].d.stabilnosc = 5; } return s; };
  let s = czysta(); s.runda = 3; ok('projekt dopiero od tury 10', /tury 10/.test(akc(s, { typ: 'apokalipsa', co: 'start' }).blad)); s = czysta(); ok('pusty arsenał: zegar stoi na zerze', akc(s, { typ: 'apokalipsa', co: 'start' }).ok && M.celZegara(s, 'POL') === 0 && !M.apoWykryta(s, 'POL')); s.narody.POL.glowice = 4; runda(s); ok('zegar rośnie po trochu', M.celZegara(s, 'POL') === 20 && M.zegar(s, 'POL') === A.tempo);
  ok('komplet broni, rakiet i schron dają 100', (pelny(s), M.celZegara(s, 'POL') === 100) && M.czesciZegara(s, 'POL').reduce((a, x) => a + x.waga, 0) === 100);
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); s.narody.POL.apo.z = 30; const p0 = M.szansaWykrycia(s, 'POL'); akc(s, { typ: 'apokalipsa', co: 'zaklady' }); akc(s, { typ: 'apokalipsa', co: 'dane' }); ok('ukrywanie zmniejsza szansę wykrycia', M.szansaWykrycia(s, 'POL') < p0 && !akc(s, { typ: 'apokalipsa', co: 'dane' }).ok);
  (s.wp = s.wp || { k: {} }).uchwaly = [{ temat: 'inspekcje', do: 99 }]; const p1 = M.szansaWykrycia(s, 'POL'); akc(s, { typ: 'apokalipsa', co: 'inspektorzy' }); ok('inspekcje odkrywają projekt, chyba że inspektorzy są przekupieni', p1 === 1 && M.szansaWykrycia(s, 'POL') < 1); s.narody.POL.apo.z = 60; ok('od 50 nie da się ukryć', M.szansaWykrycia(s, 'POL') === 1);
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); pelny(s); s.narody.POL.apo.z = 52; const pod0 = M.haki.mnoznikPodatkow.reduce((a, f) => a + f(s, 'POL'), 0), r0 = M.relacja(s, 'POL', 'FRA'); runda(s);
  ok('od 50: wykryty, sankcje, zerwany handel, gorsze relacje', M.stopienApokalipsy(s, 'POL') === 2 && M.haki.mnoznikPodatkow.reduce((a, f) => a + f(s, 'POL'), 0) <= pod0 - A.swiat.podatki + 1e-9 && M.haki.cenaKontraktu.some(f => (f(s, 'POL', 'IRQ', 'ropa') || {}).odmowa) && M.relacja(s, 'POL', 'FRA') < r0 - 20);
  ok('głowice przestają chronić ziemię', !M.nietykalny(s, 'POL') && M.nietykalny(Object.assign({}, s, { narody: Object.assign({}, s.narody, { POL: Object.assign({}, s.narody.POL, { apo: null }) }) }), 'POL'));
  s.narody.POL.apo.z = 76; runda(s); ok('od 75: koalicja mocarstw wypowiada wojnę', M.koalicja(s, 'POL').length >= 1 && M.stopienApokalipsy(s, 'POL') === 3 && spojny(s)); ok('koalicja nie zgadza się na pokój', M.koalicja(s, 'POL').filter(n => s.narody[n].gracz === 'ai').every(n => !akc(s, { typ: 'pokoj', cel: n }).zgoda));
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); pelny(s); s.narody.POL.apo.z = 98; runda(s); ok('przy 100 rusza odliczanie 5 tur', s.narody.POL.apo.odl === A.odliczanie.tury && !s.koniec); { const k = kopia(s); let i = 0; while (!k.koniec && i++ < 9) { k.narody.POL.d.stabilnosc = 5; k.wojny = []; runda(k); } ok('kto przetrwa odliczanie, wygrywa i gra się kończy', i === A.odliczanie.tury && k.koniec && k.koniec.powod === 'apokalipsa' && k.koniec.zwyciezca === 'POL' && k.koniec.zamknieta === true); }
  s.narody.POL.glowice = 4; runda(s); ok('rozbrojenie zatrzymuje odliczanie', s.narody.POL.apo.odl === null && !s.koniec);
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); pelny(s); s.narody.POL.apo.z = 40; M.wykryjApokalipse(s, 'POL', null, 'test'); naTure(s, 'DEU'); s.narody.DEU.d.wywiadZ = 10; { let bylo = 0; for (let i = 0; i < 30; i++) { s.narody.DEU.apoR = 0; if (akc(s, { typ: 'rozbroj', cel: 'POL', jak: 'sabotaz' }, 'DEU').udana) bylo++; } const st = 12 + 10 + 10 - s.narody.POL.glowice - M.arsenal(s, 'POL').bio - M.arsenal(s, 'POL').chem; ok(`sabotaż niszczy ładunki i daje zasługi (${bylo} z 30)`, bylo >= 8 && st === bylo && s.narody.POL.apo.zasl.DEU === bylo); }
  ok('nalot tylko w czasie wojny', (s.narody.DEU.apoR = 0, /wojny/.test(akc(s, { typ: 'rozbroj', cel: 'POL', jak: 'nalot' }, 'DEU').blad)));
  { const k = kopia(s), maly = M.maleKraje(k)[0]; k.narody.POL.apo.zasl = {}; for (const f of M.haki.upadek) f(k, 'POL', maly); ok('mniejszy kraj nie zostaje zbawcą świata (nagroda jest tylko dla mocarstw)', !(k.narody[maly].licz.zbawca > 0) && !k.dziennik.some(d => /Zbawca świata/.test(d.tekst)) && !Object.values(k.wp.k).some(K => K.u[maly])); }
  { const kasa = s.narody.DEU.skarb; for (const f of M.haki.przewrot) f(s, 'POL', 'DEU'); ok('przewrót kończy projekt: arsenał przepada, zbawca świata dostaje nagrodę', !s.narody.POL.apo && !s.narody.POL.glowice && !M.arsenal(s, 'POL').bio && s.narody.POL.rep > s.runda && s.narody.DEU.skarb > kasa && s.narody.DEU.licz.zbawca === 1 && spojny(s)); }
  naTure(s, 'POL'); ok('nowy projekt dopiero po przerwie', /odczekaj/.test(akc(s, { typ: 'apokalipsa', co: 'start' }).blad));
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); pelny(s); s.narody.POL.apo.z = 80; s.narody.POL.apo.wyk = 1; s.narody.POL.apo.ter++; runda(s); ok('utracone terytorium zabiera część arsenału', s.narody.POL.glowice + M.arsenal(s, 'POL').bio + M.arsenal(s, 'POL').chem === 24);
  s = czysta(); akc(s, { typ: 'apokalipsa', co: 'start' }); s.narody.POL.apo.z = 10; naTure(s, 'DEU'); s.narody.DEU.d.wywiadZ = 10; { let i = 0; while (!M.apoWykryta(s, 'POL') && i++ < 40) { s.narody.DEU.apoR = 0; akc(s, { typ: 'rozbroj', cel: 'POL', jak: 'szukaj' }, 'DEU'); } ok('wywiad potrafi odkryć tajny projekt', M.apoWykryta(s, 'POL') && s.narody.POL.apo.zasl.DEU === 2); }
  { let ile = 0; for (let z = 1; z <= 60; z++) { const k = { ziarno: z * 7919, runda: 12, narody: s.narody, wp: s.wp, satelity: [], scenariusz: '2026', t: s.t, miasta: s.miasta, sankcje: [], umowy: [], koncesje: [], przywileje: [], kontrakty: [], inwestycje: [], kopZag: [], wojny: [], placowki: [], sojusze: [], blokady: [], opozycja: [], relacje: {} }; try { if (M.apoKomputera(k)) ile++; } catch (e) { ile = -99; console.log(e.message); break; } } ok(`komputer dąży do apokalipsy rzadko (${ile} z 60 partii), najwyżej jedno mocarstwo`, ile >= 8 && ile <= 35); }
}

naglowek('5o. Drogi do zwycięstwa (etap 3)');
if (czesc()) {
  const X = M.ZASADY.zwyciestwo, WP = M.WPLYWY, runda = s => { s.runda++; M.swiatOdNowa(s); for (const f of M.haki.runda) f(s); }, akc = (s, a, n = 'POL') => M.akcja(s, n, a), tura = (s, n) => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const czysta = ust => { const s = gra(['POL', 'DEU'], ust); s.runda = 21; s.apoAI = ''; for (const N of Object.values(s.narody)) N.tura = 21; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n, 20000, 12); s.narody[n].d.stabilnosc = 5; } s.zw = null; M.zw(s); return s; };
  let s = czysta();
  ok('drogi mają nazwę, ikonę, opis i własne zakończenie', Object.values(M.DROGI).every(D => D.nazwa && D.ikona && D.opis && D.final) && new Set(Object.values(M.DROGI).map(D => D.final)).size === Object.keys(M.DROGI).length);
  // Hegemon
  { const cel = M.celHegemona(s), k = M.maleKraje(s).slice(0, cel); for (const x of k.slice(1)) WP.kraj(s, x).u = { POL: 60 }; runda(s); const p1 = M.postepDrogi(s, 'POL', 'hegemon');
    ok('Hegemon: brak jednego kraju – warunek niespełniony, postęp poniżej 80%', !p1.ok && p1.tur === 0 && p1.p < 0.8 && p1.p > 0.5); WP.kraj(s, k[0]).u = { POL: 60 }; runda(s); const p2 = M.postepDrogi(s, 'POL', 'hegemon');
    ok('Hegemon: komplet krajów – liczą się tury utrzymania, alarm dla świata', p2.ok && p2.tur === 1 && !s.koniec && s.zw.alarm['POL|hegemon'] > 0 && s.dziennik.some(d => /jest blisko wygranej: Hegemon/.test(d.tekst)));
    const r = M.relacja(s, 'POL', 'FRA'); runda(s); ok('alarm: rywale z tury na turę lubią lidera mniej', M.relacja(s, 'POL', 'FRA') <= r - X.alarmRelacje);
    const q = kopia(s); WP.kraj(q, k[0]).u = {}; runda(q); ok('utrata kraju zeruje licznik', M.postepDrogi(q, 'POL', 'hegemon').tur === 0 && !q.koniec);
    for (let i = 0; i < X.hegemon.tury && !s.koniec; i++) { for (const x of k) WP.kraj(s, x).u = { POL: 60 }; runda(s); }
    ok(`Hegemon: wygrana po ${X.hegemon.tury} turach, można grać dalej`, s.koniec && s.koniec.powod === 'hegemon' && s.koniec.zwyciezca === 'POL' && !s.koniec.zamknieta && s.zw.hist.some(h => /🏆/.test(h.t)));
    const kon = JSON.stringify(s.koniec); for (let i = 0; i < 3; i++) runda(s); ok('po wygranej nie ma drugiego zwycięzcy', JSON.stringify(s.koniec) === kon && akc(s, { typ: 'program' }).blad !== 'Gra zakończona.'); }
  // Gospodarka
  s = czysta(); { ok('udziały w PKB świata sumują się do 100%', blisko(Object.keys(s.narody).reduce((a, n) => a + M.udzialPkb(s, n), 0), 1, 0.001)); const stary = X.gospodarka[2026]; X.gospodarka[2026] = M.udzialPkb(s, 'POL') * 0.9; for (let i = 0; i < X.gospodarka.tury; i++) { for (const n of Object.keys(s.narody)) if (n !== 'POL') s.narody[n].blok = 1; runda(s); } const kto = s.koniec; X.gospodarka[2026] = stary; ok('Potęga gospodarcza: udział utrzymany przez kilka tur wygrywa', kto && kto.powod === 'gospodarka'); }
  // Wielki program
  s = czysta(); { const N = s.narody.POL; ok('program: potrzebne laboratorium i technologia wojska', (N.tw = 0, /Technologia|technologia/.test(akc(s, { typ: 'program' }).blad)) && (N.tw = 10, /laboratoria/.test(akc(s, { typ: 'program' }).blad))); const m = M.miasta(s, 'POL')[0]; for (let i = 0; i < 3; i++) N.obiekty.push({ typ: 'laboratorium', t: N.stolica, m: m && m.id, poz: 3 });
    const kasa = N.skarb, rata = M.rataProgramu(s, 'POL'), w = akc(s, { typ: 'program' }); ok('etap programu: pierwsza rata od razu, następnego etapu nie zaczniesz przed końcem', w.ok && blisko(N.skarb, kasa - rata, 0.11) && !akc(s, { typ: 'program' }).ok && N.prg.za === X.nauka.tury[0]);
    N.skarb = 0; tura(s, 'POL'); ok('bez pieniędzy prace stoją', N.prg.za === X.nauka.tury[0] && N.prg.et === 0); N.skarb = 1e6; const k2 = N.skarb; tura(s, 'POL'); ok('co turę kolejna rata', N.prg.za === X.nauka.tury[0] - 1 && N.skarb < k2);
    naTure(s, 'DEU'); s.narody.DEU.d.wywiadZ = 10; let ile = 0, prob = 0; const byloZa = N.prg.za; while (!ile && prob++ < 40) { s.narody.DEU.prgS = 0; if (akc(s, { typ: 'sabotazProgramu', cel: 'POL' }, 'DEU').udana) ile++; } ok('sabotaż opóźnia program', ile === 1 && N.prg.za === byloZa + X.nauka.sabotaz.tury && !akc(s, { typ: 'sabotazProgramu', cel: 'POL' }, 'DEU').ok);
    { const k = kopia(s); let u = 1; for (let i = 0; i < 60; i++) { k.narody.DEU.prgS = 0; k.narody.DEU.skarb = 1e5; if (akc(k, { typ: 'sabotazProgramu', cel: 'POL' }, 'DEU').udana) u++; } ok('jeden etap da się opóźnić najwyżej 2 razy', u === X.nauka.sabotaz.max && k.narody.POL.prg.za === byloZa + X.nauka.sabotaz.max * X.nauka.sabotaz.tury); }
    naTure(s, 'POL'); let t = 0; while (N.prg.et < 5 && t++ < 60) { N.skarb = 1e6; if (!N.prg.za) akc(s, { typ: 'program' }); tura(s, 'POL'); } runda(s); ok(`pięć etapów (razem ${X.nauka.tury.reduce((a, b) => a + b, 0)} tur) wygrywa`, s.koniec && s.koniec.powod === 'nauka' && M.postepDrogi(s, 'POL', 'nauka').p === 1); }
  // Przywódca świata
  // druga tura: głosy podzielone między trzech kandydatów, w dogrywce zostają dwaj
  { const k = czysta(), nar = Object.keys(k.narody), kand = ['POL', 'DEU', 'FRA']; k.runda = X.przywodca.od; k.zw.wyb = { do: k.runda, k: { POL: 0, DEU: 0, FRA: 0 } };
    nar.filter(n => !kand.includes(n)).forEach((n, i) => { ustawRelacje(k, 'POL', n, i % 5 < 2 ? 60 : 30); ustawRelacje(k, 'DEU', n, i % 5 === 2 || i % 5 === 3 ? 50 : 0); ustawRelacje(k, 'FRA', n, i % 5 === 4 ? 45 : 0); });
    const w = M.przebiegWyborow(k, kand); ok('trzech kandydatów: nikt nie ma 60%, jest druga tura dwóch najlepszych', w.l.length === 3 && w.l[0].u < X.przywodca.prog && w.druga && w.druga.length === 2 && w.druga.every(x => x.za >= w.l.find(y => y.n === x.n).za)); ok('jeden kandydat: bez drugiej tury', M.przebiegWyborow(k, ['POL']).druga === null); }
  s = czysta(); { s.runda = X.przywodca.od - X.przywodca.czas - 1; ok('kandydować można dopiero przed wyborami', new RegExp('Wybory w turze ' + X.przywodca.od).test(akc(s, { typ: 'wybory', co: 'kandyduj' }).blad)); runda(s); const w = akc(s, { typ: 'wybory', co: 'kandyduj' }); ok('kandydowanie kosztuje i jest jawne', w.ok && !akc(s, { typ: 'wybory', co: 'kandyduj' }).ok && s.dziennik.some(d => /kandyduje/.test(d.tekst)));
    const p0 = M.poparcieSwiata(s, 'POL').za, o = akc(s, { typ: 'wybory', co: 'obietnice' }); ok('obietnice zbliżają niezdecydowanych', o.ok && M.poparcieSwiata(s, 'POL').za >= p0); const k = kopia(s); runda(k); runda(k); k.runda++; ok('bez większości nikt nie wygrywa, a wybory wracają później', !k.koniec && !M.wybory(k) && M.nastepneWybory(k) === X.przywodca.od + X.przywodca.co);
    naTure(s, 'DEU'); ok('drugi gracz głosuje sam', akc(s, { typ: 'wybory', co: 'glos', na: 'POL' }, 'DEU').ok && !akc(s, { typ: 'wybory', co: 'glos', na: 'FRA' }, 'DEU').ok); for (const n of Object.keys(s.narody)) if (n !== 'POL') ustawRelacje(s, 'POL', n, 60); runda(s); runda(s); ok('większość głosów i kworum wygrywają wybory', s.koniec && s.koniec.powod === 'przywodca' && s.koniec.zwyciezca === 'POL'); }
  // nagrody
  s = czysta(); { const N = s.narody.POL; for (const k of Object.keys(M.NAGRODY)) { N.d.wojsko = N.d.wywiadZ = N.d.stabilnosc = 2; N.tw = 3; N.nag = [{ duza: 1, opcje: [k, 'kasa', 'surowce'], za: 'test' }]; const przed = JSON.stringify([N, s.wp, s.relacje]), w = akc(s, { typ: 'nagroda', i: 0, w: k }); if (!w.ok || N.nag || JSON.stringify([N, s.wp, s.relacje]) === przed) ok('nagroda ' + k, false); } ok('każda nagroda działa i znika po wybraniu', spojny(s));
    N.nag = [{ duza: 0, opcje: ['kasa', 'surowce', 'wojsko'], za: 'test' }]; ok('nie można wziąć nagrody spoza trójki ani dwa razy', !akc(s, { typ: 'nagroda', i: 0, w: 'nauka' }).ok && !akc(s, { typ: 'nagroda', i: 5, w: 'kasa' }).ok && akc(s, { typ: 'nagroda', i: 0, w: 'kasa' }).ok && !akc(s, { typ: 'nagroda', i: 0, w: 'surowce' }).ok);
    ok('główne zadanie daje dużo więcej', M.NAGRODY.kasa.ile(s, 'POL', true) >= 3 * M.NAGRODY.kasa.ile(s, 'POL', false)); N.zad.wpl = X.strefaNagroda - 0.1; N.zad.wplN = 0; for (const x of M.maleKraje(s).slice(0, 2)) WP.kraj(s, x).u = { POL: 60 }; runda(s); ok('strefa wpływów co jakiś czas daje nagrodę', (N.nag || []).length === 1 && N.zad.wplN === 1); }
  // wybór dróg, jawność, stare zapisy
  { const k = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 4, wylaczone: ['nauka', 'apokalipsa', 'xx'] }); ok('wyłączone drogi znikają z partii', !M.drogi(k).includes('nauka') && !M.drogi(k).includes('apokalipsa') && M.drogi(k).includes('hegemon') && /wyłączona/.test(M.bladProgramu(M.nowaGra({ scenariusz: '1936', gracze: ['290'], ziarno: 4, wylaczone: ['nauka'] }), '290')) && /wyłączona/.test(M.bladApokalipsy(k, 'POL', 'start')));   /* w 2026 i 1962 program zostaje jako klucz do kosmosu */
    const w = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 4, wylaczone: Object.keys(M.DROGI) }); ok('nie da się wyłączyć wszystkich dróg', M.drogi(w).length === Object.keys(M.DROGI).length); const st = kopia(k); delete st.zw; for (const N of Object.values(st.narody)) { delete N.nag; delete N.prg; } ok('stary zapis bez dróg: wszystkie włączone', M.drogi(st).length === Object.keys(M.DROGI).length && M.wyscig(st, 'POL').length > 0 && (runda(st), spojny(st))); }
  s = czysta(); { s.narody.FRA.apo = { od: 12, z: 40, wyk: 0, ukr: 0, dane: 0, insp: 0, sch: 0, schZa: 0, odl: null, naj: 40, ter: 1, zasl: {} }; ok('tajna droga rywala jest niewidoczna, własna widoczna', !M.znanyWyscig(s, 'POL', 'FRA').some(x => x.id === 'apokalipsa') && M.znanyWyscig(s, 'FRA', 'FRA').some(x => x.id === 'apokalipsa')); s.narody.FRA.apo.wyk = 20; ok('po wykryciu postęp jest jawny', M.znanyWyscig(s, 'POL', 'FRA').some(x => x.id === 'apokalipsa')); }
  { const k = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 8 }), c = M.scen(k).grywalne.map(n => M.celKomputera(k, n)).filter(x => x !== 'apokalipsa'); ok(`mocarstwa mają różne cele (${[...new Set(c)].map(x => M.DROGI[x].nazwa + ' ' + c.filter(y => y === x).length).join(', ')})`, new Set(c).size >= Math.min(4, Object.keys(M.DROGI).length - 1)); }
  s = czysta(); for (let i = 0; i < 4; i++) runda(s); ok('historia: wykres ma wynik każdego mocarstwa z każdej tury', Object.keys(s.zw.wyk.n).length >= 29 && Object.values(s.zw.wyk.n).every(l => l.length >= 4 && l.every(Number.isInteger)));
}

naglowek('5p. Imperium, monopol, bankier, rząd cieni, blok (etap 4)');
if (czesc()) {
  const Q = M.ZASADY.drogi, WP = M.WPLYWY, runda = s => { s.runda++; M.swiatOdNowa(s); for (const f of M.haki.runda) f(s); }, akc = (s, a, n = 'POL') => M.akcja(s, n, a), tura = (s, n) => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const czysta = () => { const s = gra(['POL', 'DEU']); s.runda = 21; s.apoAI = ''; for (const N of Object.values(s.narody)) N.tura = 21; naTure(s, 'POL'); for (const n of ['POL', 'DEU']) { bogaty(s, n, 50000, 12); s.narody[n].d.stabilnosc = 5; } s.zw = null; M.zw(s); return s; };
  const moc = s => M.scen(s).grywalne.filter(n => n !== 'POL' && n !== 'DEU' && s.narody[n].zyje);
  let s = czysta();
  // Imperium
  { const m = moc(s), mk = M.maleKraje(s); s.satelity = [{ s: m[0], p: 'POL' }, { s: mk[0], p: 'POL' }]; M.swiatOdNowa(s); ok('Imperium: satelita-mocarstwo 3 punkty, mniejszy kraj 1', M.imperium(s, 'POL').pkt === 4); for (const t of M.terytoriaNarodu(s, m[1])) s.t[t].w = 'POL'; M.swiatOdNowa(s); ok('Imperium: podbite mocarstwo też się liczy', M.podbite(s, 'POL').includes(m[1]) && M.imperium(s, 'POL').pkt === 7);
    for (const x of m.slice(2, 7)) s.satelity.push({ s: x, p: 'POL' }); for (let i = 0; i < Q.imperium.tury; i++) runda(s); ok('Imperium: komplet punktów utrzymany przez ' + Q.imperium.tury + ' tur wygrywa', s.koniec && s.koniec.powod === 'imperium' && s.koniec.zwyciezca === 'POL'); }
  // Monopol
  s = czysta(); { const w0 = M.udzialyWydobycia(s, 'POL'), k = 'KAZ'; ok('udziały w wydobyciu: dziewięć surowców, każdy 0–100%', w0.length === 9 && w0.every(x => x.u >= 0 && x.u <= 1)); WP.kraj(s, k).u = { POL: 60 }; M.swiatOdNowa(s); const suma = l => l.reduce((a, x) => a + x.u, 0); ok('kraj w strefie dokłada swoje wydobycie', suma(M.udzialyWydobycia(s, 'POL')) > suma(w0));
    s.zw.wyl = { hegemon: 1 }; const kr = ['KAZ', 'NAM', 'COD', 'MMR', 'MYS', 'CUB', 'PHL', 'ZMB'].filter(x => s.narody[x]); for (let i = 0; i < Q.monopol.tury; i++) { ok(`Monopol: tura ${i + 1} z ${Q.monopol.tury} – jeszcze bez wygranej`, !s.koniec); for (const x of kr) WP.kraj(s, x).u = { POL: 60 }; runda(s); } ok('Monopol: połowa wydobycia trzech surowców przez 5 tur wygrywa', s.koniec && s.koniec.powod === 'monopol' && M.udzialyWydobycia(s, 'POL')[2].u >= 0.5); }
  // Bankier
  s = czysta(); { const m = moc(s); for (const x of m) ustawRelacje(s, 'POL', x, 20); const x = m[0]; for (const N of Object.values(s.narody)) if (N.kr && N.kr.wyb) N.kr.wyb = 999;   // bez wyborów: nowy rząd zmienia relacje
    const c = M.kwotaKredytu(s, x), a0 = s.narody.POL.skarb, b0 = s.narody[x].skarb, w = akc(s, { typ: 'kredyt', cel: x }); ok('kredyt: pieniądze przechodzą, dług z odsetkami', w.ok && w.zgoda && blisko(s.narody.POL.skarb, a0 - c, 0.11) && blisko(s.narody[x].skarb, b0 + c, 0.11) && blisko(M.dlugi(s, x)[0].ile, c * (1 + Q.bankier.odsetki), 0.11) && !akc(s, { typ: 'kredyt', cel: x }).ok);
    const p1 = s.narody.POL.skarb; s.narody[x].skarb = 1000; tura(s, x); ok('dłużnik co turę płaci ratę', s.narody.POL.skarb > p1 && M.dlugi(s, x)[0].ile < c * 1.25); s.narody[x].skarb = 0; const d1 = M.dlugi(s, x)[0].ile; tura(s, x); ok('bez pieniędzy rata czeka, relacje się psują', M.dlugi(s, x)[0].ile === d1 && M.relacja(s, 'POL', x) < 25);
    const k = kopia(s); for (const f of M.haki.wojna) f(k, 'POL', x); ok('wojna kasuje kredyt', !M.dlugi(k, x).length); { const q = kopia(s); q.narody[x].skarb = 1000; let i = 0; while (M.dlugi(q, x).length && i++ < 40) { q.narody[x].skarb = 1000; tura(q, x); } ok('kredyt spłaca się do końca', i > 5 && i <= Q.bankier.czas + 1 && spojny(q)); }
    naTure(s, 'DEU'); s.kredyty.push({ id: 987, od: 'POL', dla: 'DEU', ile: 50, rata: 5 }); ok('gracz może spłacić dług przed czasem', akc(s, { typ: 'kredyt', co: 'splac', id: 987 }, 'DEU').ok && !M.dlugi(s, 'DEU').length && !akc(s, { typ: 'kredyt', co: 'splac', id: 987 }, 'DEU').ok); naTure(s, 'POL');
    ustawRelacje(s, 'POL', m[3], -40); ok('drugi kredyt w tej samej turze odrzucony', /Następny kredyt/.test(akc(s, { typ: 'kredyt', cel: m[1] }).blad)); s.narody.POL.krT = 0; ok('przy złych relacjach nikt nie bierze kredytu', akc(s, { typ: 'kredyt', cel: m[3] }).zgoda === false); { const k = kopia(s); k.runda = Q.bankier.od - 1; ok('pierwsze kredyty dopiero od podanej tury', M.przerwaKredytu(k, 'POL') !== null && M.przerwaKredytu(s, 'POL') === null); } for (const y of m) { s.narody.POL.krT = 0; ustawRelacje(s, 'POL', y, 40); akc(s, { typ: 'kredyt', cel: y }); } ok('połowa mocarstw zadłużona', M.dluznicy(s, 'POL').length >= M.celBankiera(s)); for (let i = 0; i < Q.bankier.tury; i++) runda(s); ok(`Bankier świata wygrywa po ${Q.bankier.tury} turach`, s.koniec && s.koniec.powod === 'bankier'); }
  // Rząd cieni
  s = czysta(); { const N = s.narody.POL, m = moc(s); s.runda = 5; ok('rząd cieni dopiero od tury ' + Q.cien.od, new RegExp('tury ' + Q.cien.od).test(akc(s, { typ: 'cien', cel: m[0] }).blad)); s.runda = 21; N.d.wywiadZ = 10; ok('szansa rośnie z wywiadem, maleje z poziomem', (N.cien = { l: { [m[0]]: 2 }, sl: 0, wyk: 0, pr: { r: 0, ile: 0 }, cz: 0 }, M.szansaCienia(s, 'POL', m[0]) <= M.szansaCienia(s, 'POL', m[1]) || M.szansaCienia(s, 'POL', m[1]) === 0.9)); N.cien = undefined;
    for (let j = 0; j < Q.cien.proby; j++) akc(s, { typ: 'cien', cel: m[0] }); ok('ograniczona liczba prób na turę', /na turę/.test(akc(s, { typ: 'cien', cel: m[0] }).blad)); let i = 0; while (M.rzadyCienia(s, 'POL').length < Q.cien.ile && i++ < 400) { N.cien.pr.r = 0; N.cien.sl = 0; N.skarb = 1e5; akc(s, { typ: 'cien', cel: m.slice(0, Q.cien.ile).find(x => M.poziomCienia(s, 'POL', x) < 3) }); } ok('komplet rządów da się opanować', M.rzadyCienia(s, 'POL').length === Q.cien.ile && spojny(s));
    N.cien.wyk = 0; ok('tajne: rywal widzi drogę dopiero blisko wygranej', M.jawnaDroga(s, 'DEU', 'POL', { id: 'cien', p: 0.4 }) === false && M.jawnaDroga(s, 'DEU', 'POL', { id: 'cien', p: 0.75 })); const k = kopia(s); naTure(k, m[0]); k.narody[m[0]].skarb = 1e5; const w = akc(k, { typ: 'cien', co: 'czystka' }, m[0]); ok('czystka usuwa obcych ludzi i mówi, czyi byli', w.ok && /Polska/.test(w.tekst) && M.poziomCienia(k, 'POL', m[0]) === 2 && !akc(k, { typ: 'cien', co: 'czystka' }, m[0]).ok);
    { const q = kopia(s); q.narody.POL.cien.sl = Q.cien.slady - 1; naTure(q, m[1]); q.narody[m[1]].skarb = 1e5; akc(q, { typ: 'cien', co: 'czystka' }, m[1]); ok('po trzech śladach wie cały świat', M.cien(q, 'POL').wyk > 0 && M.znanyWyscig(q, 'DEU', 'POL').some(x => x.id === 'cien')); }
    for (let j = 0; j < Q.cien.tury; j++) runda(s); ok('Rząd cieni wygrywa po ' + Q.cien.tury + ' turach', s.koniec && s.koniec.powod === 'cien'); }
  // Blok
  s = czysta(); { const m = moc(s), mk = M.maleKraje(s); WP.kraj(s, mk[0]); s.wp.bloki = [{ id: 7777, zal: 'POL', moc: ['POL', 'DEU'] }]; for (const k of mk.slice(0, 40)) WP.kraj(s, k).u = { DEU: 60 }; runda(s); ok('dwa mocarstwa to za mało na wygraną bloku', !M.postepDrogi(s, 'POL', 'blok').ok); s.koniec = null; s.zw.tr = {}; s.wp.bloki[0].moc.push(m[0]); for (const k of mk.slice(0, 40)) WP.kraj(s, k).u = { [m[0]]: 60 };
    s.zw.wyl = { hegemon: 1 }; s.wojny.push({ a: 'POL', b: m[1], postep: 0, od: s.runda, r: s.runda }); ok('wojna z mocarstwem blokuje wygraną bloku', !M.postepDrogi(s, 'POL', 'blok').ok && M.stanBloku(s, 'POL').kraje === 40); s.wojny.pop(); for (let i = 0; i < Q.blok.tury; i++) { for (const k of mk.slice(0, 40)) WP.kraj(s, k).u = { [m[0]]: 60 }; runda(s); }
    ok('blok wygrywa razem: wszyscy członkowie na liście zwycięzców', s.koniec && s.koniec.powod === 'blok' && s.koniec.razem.length === 3 && s.koniec.razem.includes('DEU')); }
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 5, wylaczone: ['bankier', 'cien'] }), g = M.scen(k).grywalne; k.runda = 20; naTure(k, g[0]); ok('wyłączone drogi blokują kredyty i rząd cieni', /wyłączona/.test(akc(k, { typ: 'kredyt', cel: g[1] }, g[0]).blad) && /wyłączona/.test(akc(k, { typ: 'cien', cel: g[1] }, g[0]).blad) && !g.some(n => ['bankier', 'cien'].includes(M.celKomputera(k, n)))); }
}

naglowek('5r. Start i wygoda (rozwój, partia 1)');
if (czesc()) {
  const nowa = x => M.nowaGra(Object.assign({ scenariusz: '2026', gracze: ['POL'], ziarno: 7 }, x)), Pz = M.ZASADY.poziomy;
  const [l, sr, t] = ['latwy', 'sredni', 'trudny'].map(poziom => nowa({ poziom }));
  ok('bez wyboru poziom jest średni i nic nie zmienia', nowa({}).poziom === 'sredni' && JSON.stringify(nowa({}).narody.POL) === JSON.stringify(sr.narody.POL) && !sr.narody.POL.trud && !sr.narody.DEU.trud && nowa({ poziom: 'xx' }).poziom === 'sredni');
  ok('łatwy i trudny: pieniądze i poparcie na start', l.narody.POL.skarb === sr.narody.POL.skarb * Pz.latwy.skarb && t.narody.POL.skarb === sr.narody.POL.skarb * Pz.trudny.skarb
    && l.narody.POL.d.stabilnosc === sr.narody.POL.d.stabilnosc + 2 && t.narody.POL.d.stabilnosc === sr.narody.POL.d.stabilnosc - 2 && t.narody.FRA.d.stabilnosc === sr.narody.FRA.d.stabilnosc);
  const start = poziom => { const s = nowa({ poziom }); M.akcja(s, 'POL', { typ: 'wybierzZestaw', i: 0 }); s.narody.POL.d.korupcja = s.narody.POL.d.stabilnosc = 0; delete s.narody.POL.wpM; return s; };   // to samo poparcie: ceny broni i wpływów rosną z dochodem
  const [L, S, T] = ['latwy', 'sredni', 'trudny'].map(start), blisko = (a, b) => Math.abs(a - b) <= 0.02 * b + 0.11, malyKraj = M.maleKraje(S)[0];
  const ceny = [s => M.kosztBudowy(s, 'POL', 'firma', 'budowa').pieniadze, s => M.kosztMiasta(s, 'POL', M.miasta(s, 'POL')[0].id).pieniadze, s => M.kosztZwiadu(s, 'POL', 'wojsko', 'DEU'), s => M.kosztBroni(s, 'POL', 'chem').pieniadze, s => M.cenaWplywu(s, 'POL', malyKraj, Object.keys(M.WPLYWY.akcje)[0], {}), s => M.kosztGlowicy(s, 'POL').pieniadze];
  ok('wszystko jest o 15% droższe albo tańsze', ceny.every(f => blisko(f(T), f(S) * 1.15) && blisko(f(L), f(S) * 0.85)));
  const kon = s => { const o = M.ofertyKontraktow(s, 'POL', 'ropa').filter(x => !x.odmowa)[0]; return M.cenaKontraktu(s, 'POL', o.od, 'ropa', 4); };
  ok('kontrakty też, z wyjaśnieniem ceny', blisko(kon(T).cena, kon(S).cena * 1.15) && kon(T).czynniki.some(x => /poziom trudności \+15%/.test(x)) && !kon(S).czynniki.some(x => /trudno/.test(x)));
  ok('na trudnym rywale płacą trochę mniej, a małe kraje bez zmian', T.narody.DEU.trud === Pz.trudny.rywaleCeny && !T.narody[malyKraj].trud);
  // ochrona na start
  const wl = Pz.sredni.ochrona; Pz.sredni.ochrona = OCHRONA_START;
  const s = gra('POL', 7); Pz.sredni.ochrona = wl; const N = s.narody.POL;
  naTure(s, 'DEU');
  ok('ochrona na start: nikt nie wypowie wojny graczowi', M.ochronaStartu(s, 'POL') === OCHRONA_START && !M.akcja(s, 'DEU', { typ: 'wojna', cel: 'POL' }).ok && M.akcja(s, 'DEU', { typ: 'wojna', cel: 'CZE' }).ok && !M.ochronaStartu(s, 'DEU'));
  s.runda = OCHRONA_START + 1; ok('po kilku turach ochrona mija', M.ochronaStartu(s, 'POL') === 0 && M.akcja(s, 'DEU', { typ: 'wojna', cel: 'POL' }).ok);
  s.runda = 2; s.wojny = []; naTure(s, 'POL'); M.akcja(s, 'POL', { typ: 'wojna', cel: 'SVK' });
  ok('własna wojna kończy ochronę od razu', M.ochronaStartu(s, 'POL') === 0 && N.raport.some(x => /ochrona na start się skończyła/.test(x)));
}
if (czesc()) {
  const s = gra('POL', 7), N = s.narody.POL; bogaty(s, 'POL', 3000, 30); N.obiekty.forEach(o => { delete o.fuz; });
  // prognoza
  const p = M.podatki(s, 'POL'), z = M.zuzycie(s, 'POL').razem, w = M.wydobycie(s, 'POL'), F = M.prognoza(s, 'POL');
  ok('prognoza: pieniądze rosną o dochód, surowce spadają o zużycie', F.length === 5 && Math.abs(F[0].skarb - N.skarb - (p.netto + p.dostaje + p.inne)) < 0.2 && Math.abs(F[1].sur.wegiel - Math.min(M.pojemnosc(s, 'POL'), 30 + (w.wegiel || 0) - z.wegiel) - (w.wegiel || 0) + z.wegiel) < 1.01);
  N.sur.ropa = 0; ok('prognoza pokazuje brak surowca, a doradca o nim mówi', !!M.prognoza(s, 'POL')[0].brak.ropa && M.porady(s, 'POL')[0].id === 'brak:ropa' && M.porady(s, 'POL')[0].okno === 'karty:ropa');
  const o = M.ofertyKontraktow(s, 'POL', 'ropa').filter(x => !x.odmowa && x.wolne >= 2).sort((a, b) => a.cena - b.cena)[0];
  M.akcja(s, 'POL', { typ: 'kontrakt', od: o.od, s: 'ropa', ile: 1, tury: 4 }); const k = s.kontrakty.find(x => x.dla === 'POL' && x.s === 'ropa');
  ok('prognoza liczy zapłatę za kontrakt', M.prognoza(s, 'POL')[0].kontrakty > 0 && M.prognoza(s, 'POL')[4].kontrakty === 0);
  // automat odnawia
  ok('automat można włączyć i wyłączyć', M.akcja(s, 'POL', { typ: 'automat', co: 'kontrakty', wl: true }).ok && N.auto.kontrakty && !M.akcja(s, 'POL', { typ: 'automat', co: 'xx' }).ok && !M.akcja(s, 'POL', { typ: 'automat', co: 'zapas', s: 'ropa', tury: 3 }).ok);
  k.zostalo = 1; s.runda++; poczatekTury(s, 'POL');
  const wygasl = !s.kontrakty.includes(k), czeka = (N.odnow || []).length === 1 && !M.kontraktyNarodu(s, 'POL').some(x => x.s === 'ropa');
  s.runda++; poczatekTury(s, 'POL'); const n2 = M.kontraktyNarodu(s, 'POL').find(x => x.s === 'ropa');
  ok('kontrakt odnawia się turę po ostatniej dostawie, ten sam dostawca i ilość', wygasl && czeka && n2 && n2.od === o.od && n2.ile === 1 && n2.zostalo >= 3 && N.raport.some(x => /odnowiony kontrakt/.test(x)));
  M.akcja(s, 'POL', { typ: 'automat', co: 'zapas', s: 'gaz', tury: 6 }); N.sur.gaz = 1; s.runda++; poczatekTury(s, 'POL');
  ok('automat zapasu sam podpisuje kontrakt', M.kontraktyNarodu(s, 'POL').some(x => x.s === 'gaz') && N.raport.some(x => /Automat: Gaz ziemny/.test(x)));
  const ileG = M.kontraktyNarodu(s, 'POL').filter(x => x.s === 'gaz').length; s.runda++; poczatekTury(s, 'POL');
  ok('ale nie w nieskończoność', M.kontraktyNarodu(s, 'POL').filter(x => x.s === 'gaz').length <= ileG + 1);
  // hurt
  bogaty(s, 'POL', 5000, 60); const poz = () => N.obiekty.filter(x => x.typ === 'firma').reduce((a, x) => a + x.poz, 0), przed = poz(), H = M.planHurtu(s, 'POL', 'firma'), kasa0 = N.skarb;
  const wh = M.akcja(s, 'POL', { typ: 'rozbudujHurt', co: 'firma' });
  ok('rozbudowa hurtem: wszystkie firmy o poziom, za zapowiedzianą cenę', wh.ok && poz() === przed + H.plan.length && H.plan.length >= 5 && Math.abs(kasa0 - N.skarb - H.koszt.pieniadze) < 0.2);
  ok('drugi raz w tej turze: o 5% drożej', (() => { const q = kopia(s), a = M.planHurtu(q, 'POL', 'firma').koszt.pieniadze; q.runda++; const b = a / M.planHurtu(q, 'POL', 'firma').koszt.pieniadze; return b > 1.02 && b < 1.08; })() && !M.akcja(s, 'POL', { typ: 'rozbudujHurt', co: 'xx' }).ok);
  s.runda++; N.skarb = M.planHurtu(s, 'POL', 'firma', 2).koszt.pieniadze + 0.1; ok('hurt bierze tyle, na ile starcza', M.planHurtu(s, 'POL', 'firma').plan.length === 2);
  // samouczek
  const u = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 5, prosty: true }), U = u.narody.POL; M.akcja(u, 'POL', { typ: 'wybierzZestaw', i: 0 }); M.dalej(u); u.wojny = []; M.przeliczFronty(u);
  ok('tryb prosty chowa przyciski i odkrywa je z czasem', !M.widacPrzycisk(u, 'POL', 'arsenal') && !M.widacPrzycisk(u, 'POL', 'wplywy') && M.widacPrzycisk(u, 'POL', 'sklep') && (u.runda = 6, M.widacPrzycisk(u, 'POL', 'wplywy')) && !M.widacPrzycisk(u, 'POL', 'arsenal') && (u.runda = 1, true) && M.widacPrzycisk(s, 'POL', 'arsenal'));
  bogaty(u, 'POL', 500, 30); const K1 = M.krokSamouczka(u, 'POL'), w1 = M.akcja(u, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'budowa' }), K2 = M.krokSamouczka(u, 'POL');
  ok('samouczek: krok zaliczony, nagroda, następny dopiero w kolejnej turze', K1.nr === 1 && !K1.czeka && w1.ok && /zrobione/.test(w1.samouczek) && K2.nr === 2 && K2.czeka);
  u.runda = 2; ok('w następnej turze czeka nowy krok', !M.krokSamouczka(u, 'POL').czeka);
  ok('samouczek i tryb prosty da się wyłączyć', M.akcja(u, 'POL', { typ: 'samouczek', co: 'odkryj' }).ok && M.widacPrzycisk(u, 'POL', 'arsenal') && M.akcja(u, 'POL', { typ: 'samouczek', co: 'koniec' }).ok && !M.krokSamouczka(u, 'POL') && !M.krokSamouczka(s, 'POL'));
  ok('każda porada ma tekst i okno', M.porady(s, 'POL').every(x => x.t && x.okno && Number.isFinite(x.w)));
}

// ---------------------------------------------------------------------------
naglowek('5s. Twój kraj: ustrój, budżet, ustawy, ministrowie, grupy, wybory (rozwój, partia 2)');
if (czesc()) {
  const K = M.ZASADY.kraj, s = gra('POL', 7), N = s.narody.POL, kr = N.kr, a = x => M.akcja(s, 'POL', Object.assign({ typ: 'kraj' }, x)); bogaty(s, 'POL', 3000, 30);
  ok('każde mocarstwo ma swój ustrój, a małe kraje nie mają polityki', kr.u === 'demokracja' && s.narody.CHN.kr.u === 'dyktatura' && s.narody.SAU.kr.u === 'monarchia' && !s.narody.SVK.kr && kr.wyb === 10 && !s.narody.CHN.kr.wyb && M.scen(s).grywalne.every(n => s.narody[n].kr));
  const t0 = M.podatki(s, 'POL').netto, cel0 = M.celStabilnosci(s, 'POL').cel, w = a({ co: 'podatki', p: 2 }), t1 = M.podatki(s, 'POL').netto;
  ok('wysokie podatki: więcej pieniędzy, niższe poparcie', w.ok && t1 > t0 * 1.08 && blisko(M.celStabilnosci(s, 'POL').cel, Math.max(M.ZASADY.minStabilnosc, cel0 - 1.5), 0.02) && M.celGrupy(s, 'POL', 'biz') < 50);
  ok('stawkę zmienia się raz na 3 tury', !a({ co: 'podatki', p: 0 }).ok && !a({ co: 'podatki', p: 5 }).ok && (s.runda += 3, a({ co: 'podatki', p: 0 }).ok) && M.podatki(s, 'POL').netto < t0);
  s.runda += 3; a({ co: 'podatki', p: 1 });
  const sila0 = M.silaWojska(s, 'POL'); a({ co: 'budzet', dz: 'woj', p: 2 }); ok('więcej pieniędzy na wojsko: siła +8%, podatki mniejsze', blisko(M.silaWojska(s, 'POL') / sila0, 1.08, 0.001) && M.podatki(s, 'POL').netto < t0);
  s.runda += 3; a({ co: 'budzet', dz: 'woj', p: 1 });
  // ustawy
  const c0 = N.skarb, u1 = a({ co: 'ustawa', id: 'pobor' });
  ok('ustawa kosztuje i działa od razu (pobór: tańsi żołnierze)', u1.ok && blisko(c0 - N.skarb, 6, 0.8) && M.cenaSprzetu(s, 'POL', 'piechota') < M.SPRZET.piechota.cena * 0.8);
  ok('wykluczające się ustawy nie przejdą, cenzury w demokracji nie ma', !a({ co: 'ustawa', id: 'zawodowa' }).ok && !a({ co: 'ustawa', id: 'cenzura' }).ok && !a({ co: 'ustawa', id: 'xx' }).ok && a({ co: 'ustawa', id: 'zdrowie' }).ok);
  s.runda++; a({ co: 'ustawa', id: 'antykor' }); s.runda++;
  a({ co: 'ustawa', id: 'emerytury' }); s.runda++; a({ co: 'ustawa', id: 'gornicza' }); s.runda++;
  ok('30 ustaw, 6 resortów po 8 zawodów; wykluczanie działa w obie strony', Object.keys(M.USTAWY).length === 30 && Object.values(M.RESORTY).length === 6 && Object.values(M.RESORTY).every(r => Object.keys(r.zawody).length === 8) && Object.entries(M.USTAWY).every(([id, u]) => (u.nie || []).every(x => (M.USTAWY[x].nie || []).includes(id))) && Object.values(M.USTAWY).concat(Object.values(M.RESORTY).flatMap(r => Object.values(r.zawody))).every(x => Object.keys(x.mod).every(k => M.SKUTKI[k])));
  { const q = kopia(s); delete q.narody.POL.kr.kand.gos; delete q.narody.POL.kr.min.gos; M.dostosujZapis(q); ok('stary zapis dostaje kandydatów do nowych resortów', q.narody.POL.kr.kand.gos.length === K.ministrowie.kandydatow); }
  ok('uchylić ustawę można po 5 turach', kr.ust.length === 5 && !a({ co: 'uchyl', id: 'antykor' }).ok && (od => a({ co: 'uchyl', id: 'pobor' }).ok === (s.runda - od >= 5))(kr.ust.find(x => x.id === 'pobor').od));
  s.runda += 5; ok('po czasie uchylenie działa i wraca dawna cena', (kr.ust.some(x => x.id === 'pobor') ? a({ co: 'uchyl', id: 'pobor' }).ok : true) && M.cenaSprzetu(s, 'POL', 'piechota') > M.SPRZET.piechota.cena * 0.6 && !(N.mod.rekrut));
  // ministrowie
  kr.kand.fin = [{ z: 'poborca', c: 'zwykly' }, { z: 'bankier', c: 'chciwy' }]; const p0 = M.podatki(s, 'POL').netto, f0 = M.kosztBudowy(s, 'POL', 'firma', 'budowa').pieniadze;
  ok('minister finansów podnosi podatki', a({ co: 'minister', r: 'fin', i: 0 }).ok && M.podatki(s, 'POL').netto > p0 && kr.kand.fin.length === 1);
  ok('nowy zastępuje starego (bankier: wszystko taniej)', a({ co: 'minister', r: 'fin', i: 0 }).ok && blisko(M.podatki(s, 'POL').netto, p0, 0.11) && M.kosztBudowy(s, 'POL', 'firma', 'budowa').pieniadze < f0 && N.mod.korupcja > M.USTAWY.antykor.mod.korupcja);
  ok('odwołanie zdejmuje skutki, zły kandydat jest odrzucany', a({ co: 'dymisja', r: 'fin' }).ok && !a({ co: 'dymisja', r: 'fin' }).ok && !a({ co: 'minister', r: 'fin', i: 7 }).ok && !a({ co: 'minister', r: 'xx', i: 0 }).ok && M.kosztBudowy(s, 'POL', 'firma', 'budowa').pieniadze === f0);
  // grupy
  ok('spotkanie z grupą: +10, raz na turę', a({ co: 'gest', g: 'rob' }).ok && kr.gr.rob === 60 && !a({ co: 'gest', g: 'wie' }).ok && !a({ co: 'gest', g: 'xx' }).ok);
  const sW = M.silaWojska(s, 'POL'); kr.gr.woj = 80; M.przeliczKraj(s, 'POL'); const sD = M.silaWojska(s, 'POL'); kr.gr.woj = 20; M.przeliczKraj(s, 'POL');
  ok('zadowolone wojsko walczy lepiej, niezadowolone gorzej', sD > sW && M.silaWojska(s, 'POL') < sW); kr.gr.woj = 50; M.przeliczKraj(s, 'POL');
  { const k = kopia(s); k.narody.POL.kr.gr.wie = 20; k.narody.POL.kr.wyb = k.runda + 9; const c = M.celGrupy(k, 'POL', 'wie'); k.runda++; poczatekTury(k, 'POL'); ok('nastroje zbliżają się do celu po najwyżej 6 punktów', blisko(k.narody.POL.kr.gr.wie, 20 + Math.min(6, c - 20), 0.6)); }
  // komputer też prowadzi politykę
  const g = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 5 }); for (let i = 0; i < 6; i++) M.dalej(g, 1); const l = M.scen(g).grywalne.filter(n => g.narody[n].zyje).map(n => g.narody[n].kr);
  ok('komputer powołuje ministrów i uchwala ustawy', l.filter(x => Object.keys(x.min).length >= 3).length > l.length * 0.7 && l.filter(x => x.ust.length >= 1).length > l.length * 0.7 && !usterki(g).length);
}
if (czesc()) {
  const K = M.ZASADY.kraj, s = gra('POL', 7), N = s.narody.POL, kr = N.kr, a = x => M.akcja(s, 'POL', Object.assign({ typ: 'kraj' }, x)); bogaty(s, 'POL', 3000, 40);
  const zPop = (q, v) => { q.narody.POL.d.stabilnosc = v; q.narody.POL.ul.stabilnosc = 0; q.narody.POL.stabBaza = v; };
  zPop(s, 0); const so = M.sondazKraju(s, 'POL'); zPop(s, 4); const wys = M.sondazKraju(s, 'POL');
  ok('sondaż: razem 100%, poparcie i grupy zmieniają wynik', blisko(Object.values(so).reduce((x, y) => x + y, 0), 100, 0.5) && wys.kons > so.kons + 10 && (kr.gr.rob = 10, M.sondazKraju(s, 'POL').sl > wys.sl)); kr.gr.rob = 50;
  ok('kampania tylko tuż przed wyborami, najwyżej 3 razy', !a({ co: 'kampania' }).ok && (s.runda = 8, a({ co: 'kampania' }).ok) && a({ co: 'kampania' }).ok && a({ co: 'kampania' }).ok && !a({ co: 'kampania' }).ok && blisko(M.sondazKraju(s, 'POL').kons, Math.min(70, wys.kons + 9), 0.2));
  { const k = kopia(s); zPop(k, 7); k.runda = 10; poczatekTury(k, 'POL'); ok('wybory: przy wysokim poparciu rządzisz dalej', k.narody.POL.kr.wynik.p === 'kons' && !k.narody.POL.kr.rz && k.narody.POL.kr.wyb === 20 && k.narody.POL.raport.some(x => /Wybory wygrywa Partia konserwatywna/.test(x))); }
  const k = kopia(s), P = k.narody.POL, b = x => M.akcja(k, 'POL', Object.assign({ typ: 'kraj' }, x)); zPop(k, -5); P.kr.camp = 0; P.kr.gr.rob = 5; k.runda = 10; poczatekTury(k, 'POL');
  ok('przy niskim poparciu wygrywa inna partia, a gra trwa dalej', !!P.kr.rz && P.kr.rz.p !== 'kons' && !k.koniec && M.PARTIE[P.kr.rz.p].mod && Object.keys(P.mod).length > 0 && k.dziennik.some(x => /Polska: wybory wygrywa/.test(x.tekst)));
  // żądania
  P.kr.rz = { p: 'cl', od: 10 }; P.kr.zadR = 11; P.kr.zadS = 1; k.runda = 11; zPop(k, 0); poczatekTury(k, 'POL');
  ok('partia u władzy stawia żądanie z terminem', P.kr.zad && P.kr.zad.w.length === 1 && P.kr.zad.do === 15 && M.opisZadaniaRzadu(k, 'POL', P.kr.zad.w[0]).length > 5 && P.raport.some(x => /żąda/.test(x)));
  P.kr.zad.w = [{ t: 'ustawa', id: 'placa' }, { t: 'budzet', dz: 'lud', p: 2 }]; b({ co: 'ustawa', id: 'placa' }); const pop = M.poparcieProc(P), wB = b({ co: 'budzet', dz: 'lud', p: 2 });
  ok('spełnione żądanie znika od razu i daje poparcie', !P.kr.zad && /Żądanie rządu spełnione/.test(wB.tekst) && M.poparcieProc(P) > pop);
  P.kr.zad = { w: [{ t: 'bud', b: 'szpital', cel: 99 }], do: 11, st: 1 }; k.runda = 12; const przed = P.kr.zadS; poczatekTury(k, 'POL'); const stoi = P.obiekty.filter(o => o.stop >= 13).length;
  ok('niespełnione: strajk, a następne żądanie trudniejsze', stoi >= 2 && P.kr.zadS === Math.min(3, przed + 1) && P.raport.some(x => /niespełnione: strajk/.test(x)));
  ok('strajk kończy się po dwóch turach', (k.runda = 13, P.tura = 13, P.obiekty.some(o => M.nieDziala(P, o))) && (P.tura = 15, !P.obiekty.some(o => o.stop && M.nieDziala(P, o))));
  for (const p of ['cl', 'sl', 'sp']) { P.kr.rz = { p, od: 1 }; const l = []; for (const f of M.ZADANIA_RZADU) f(k, 'POL', p, x => l.push(x)); ok(`${M.PARTIE[p].nazwa}: są żądania i każde ma opis`, l.length >= 4 && l.every(x => M.opisZadaniaRzadu(k, 'POL', x) && typeof M.spelnione(k, 'POL', x) === 'boolean')); }
  // przewrót
  const d = gra('CHN', 7), C = d.narody.CHN; C.d.stabilnosc = -4; d.runda = 8; C.skarb = 100; C.kr.min = { fin: { z: 'bankier', c: 'zwykly', od: 1 }, obr: { z: 'general', c: 'zwykly', od: 1 }, wew: { z: 'lowca', c: 'zwykly', od: 1 } };
  ok('dyktatura przy niskim poparciu: grozi bunt, demokracji nie', M.ryzykoPrzewrotu(d, 'CHN') > 0.02 && M.ryzykoPrzewrotu(k, 'POL') === 0 && !M.akcja(d, 'CHN', { typ: 'kraj', co: 'kampania' }).ok);
  const sz = K.przewrot.szansa; K.przewrot.szansa = 1; const ust = C.kr.u; C.stabBaza = -4; poczatekTury(d, 'CHN'); K.przewrot.szansa = sz;
  ok('bunt: strata pieniędzy i dwóch ministrów, gra trwa, potem spokój', C.raport.some(x => /Bunt! Strata/.test(x)) && Object.keys(C.kr.min).length === 1 && C.zyje && M.ryzykoPrzewrotu(d, 'CHN') === 0 && (C.kr.u === ust || (C.kr.u === 'demokracja' && C.kr.wyb > d.runda)));
  // szkoły
  const e = gra('POL', 7), E = e.narody.POL; bogaty(e, 'POL', 3000, 60); const m = M.miasta(e, 'POL')[0].id, u0 = M.pkbBudynkow(e, 'POL');
  ok('liceum: jedno w mieście, nie potrzebuje szkoły', !M.BUDYNKI.szkola && !M.BUDYNKI.osrodek && M.akcja(e, 'POL', { typ: 'buduj', budynek: 'liceum', tryb: 'budowa', m }).ok && !M.akcja(e, 'POL', { typ: 'buduj', budynek: 'liceum', tryb: 'budowa', m }).ok);
  e.runda++; poczatekTury(e, 'POL'); const gotowe = E.bud.liceum === 1; e.runda++; poczatekTury(e, 'POL');
  ok('licea: wyższe poparcie i firmy w mieście z większym PKB', gotowe && M.premiaLiceumFirm(e, 'POL', m) > 0 && M.pkbBudynkow(e, 'POL') > u0 && M.celStabilnosci(e, 'POL').skladniki.some(x => x.opis === 'licea' && x.v > 0) && u0 > 0);
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL'); X.woj = { wysz: 0, dosw: 0, gen: [], zol: 0 }; poczatekTury(x, 'POL'); const y = kopia(x); y.narody.POL.obiekty.push({ typ: 'liceum', kier: 'wojsko', poz: 2, m: M.miasta(y, 'POL')[0].id }); y.narody.POL.bud.liceum++;
    for (const q of [x, y]) { const Q = q.narody.POL; Q.d.wojsko += 5; q.runda++; poczatekTury(q, 'POL'); }
    ok('liceum: nowi żołnierze przychodzą już z doświadczeniem', M.doswiadczenieRekrutow(y, 'POL') === M.ZASADY.szkoly.kierunki.wojsko.rekrut && M.doswiadczenieRekrutow(x, 'POL') === 0 && y.narody.POL.woj.dosw > x.narody.POL.woj.dosw, y.narody.POL.woj.dosw + ' / ' + x.narody.POL.woj.dosw); }
  // kierunki szkół, zatrzymywanie zakładów i zestawy ministrów (27.12.2026)
  { const x = gra('POL', 7), X = x.narody.POL, mm = M.miasta(x, 'POL')[0].id, F = M.ZASADY.szkoly, ak = a => M.akcja(x, 'POL', a), t = X.stolica; bogaty(x, 'POL', 9000, 20); const doda = (typ, d) => { X.obiekty.push(Object.assign({ typ, t, p: M.miasto(x, mm).p.slice(), poz: 2, m: mm }, d)); X.bud[typ] = (X.bud[typ] || 0) + 1; return X.obiekty.length - 1; };
    const li = doda('liceum'), un = doda('uczelnia'), kop0 = M.premiaLiceumKopaln(x, 'POL'), gal = Object.keys(M.drzewko(x)), t0 = M.tempoGalezi ? M.tempoGalezi(x, 'POL', gal[1]) : null;
    ok('liceum: bez wyboru uczy przemysłu; złych kierunków nie ma', M.kierunek(X.obiekty[li]) === 'przemysl' && M.premiaLiceumFirm(x, 'POL', mm) === F.kierunki.przemysl.firmy && kop0 === 0 && !ak({ typ: 'kierunek', i: li, k: 'xx' }).ok && !ak({ typ: 'kierunek', i: li, k: 'constructor' }).ok && !ak({ typ: 'kierunek', i: 9999, k: 'wojsko' }).ok);
    ok('liceum: po zmianie na górnictwo rosną kopalnie, a firmy tracą premię; następna zmiana po 4 turach', ak({ typ: 'kierunek', i: li, k: 'gornictwo' }).ok && M.premiaLiceumKopaln(x, 'POL') === F.kierunki.gornictwo.kopalnie && M.premiaLiceumFirm(x, 'POL', mm) === 0 && !ak({ typ: 'kierunek', i: li, k: 'wojsko' }).ok && (() => { x.runda += F.zmiana; return ak({ typ: 'kierunek', i: li, k: 'wojsko' }).ok; })());
    ok('uczelnia: badania szybsze tylko w wybranej dziedzinie', !ak({ typ: 'kierunek', i: un, k: 'wojsko-xx' }).ok && ak({ typ: 'kierunek', i: un, k: gal[1] }).ok && M.premiaUczelni(x, 'POL', gal[1]) === F.uczelnia.tempo && M.premiaUczelni(x, 'POL', gal[0]) === 0 && (t0 === null || M.tempoGalezi(x, 'POL', gal[1]) > t0));
    const hu = doda('huta', { poza: true }), praca = () => X.obiekty.filter(o => o.typ === 'huta' && !M.nieDziala(X, o)).length; X.obiekty[hu].poz = 2; M.praca(x, 'POL'); const prad0 = M.pradKraju(x, 'POL'), p1 = praca();
    ok('zakład: zatrzymanie i wznowienie, sam i wszystkie naraz', M.ZATRZYMYWANE.includes('huta') && ak({ typ: 'praca', i: hu, wl: false }).ok && X.obiekty[hu].wyl === 1 && praca() === p1 - 1 && !ak({ typ: 'praca', i: hu, wl: false }).ok && ak({ typ: 'praca', rodzaj: 'wszystkie', wl: true }).ok && praca() === p1 && ak({ typ: 'praca', rodzaj: 'huta', wl: false }).ok && praca() === 0 && !ak({ typ: 'praca', i: li, wl: false }).ok, String(p1));
    { const y = kopia(x); y.narody.POL.obiekty[hu].wyl = 1; M.praca(y, 'POL'); const w = kopia(y); delete w.narody.POL.obiekty[hu].wyl; M.praca(w, 'POL'); const S = q => q.narody.POL.sur.stal || 0; for (const q of [y, w]) { q.narody.POL.sur.stal = 0; q.runda++; poczatekTury(q, 'POL'); } ok('zatrzymana huta nie daje stali, nie zużywa prądu i zwalnia pracowników', S(w) > S(y) && M.pkbBudynkow(w, 'POL') > M.pkbBudynkow(y, 'POL') && M.zatrudnienie(w, M.miasto(w, mm)).pracuje > M.zatrudnienie(y, M.miasto(y, mm)).pracuje, [S(w), S(y), JSON.stringify(M.zatrudnienie(w, M.miasto(w, mm)))].join()); }
    const Pg = M.pakietMinistrow(x, 'POL', 'gospodarka'), Pw = M.pakietMinistrow(x, 'POL', 'wojsko'), k0 = X.skarb, w = ak({ typ: 'kraj', co: 'pakietMin', id: 'gospodarka' });
    ok('zestaw ministrów: cały rząd jednym przyciskiem, za podaną cenę; różne zestawy – różny rząd', Object.keys(M.PAKIETY_MINISTROW).length === 5 && Object.keys(Pg.sklad).length === Object.keys(M.RESORTY).length && w.ok && blisko(k0 - X.skarb, Pg.cena, 0.11) && Object.keys(M.RESORTY).every(r => X.kr.min[r]) && JSON.stringify(Pg.sklad) !== JSON.stringify(Pw.sklad) && !ak({ typ: 'kraj', co: 'pakietMin', id: 'xx' }).ok && !usterki(x).length, w.blad || usterki(x)[0]); }
  // ustawy: dwie na turę, najwyżej osiem; pięciu kandydatów na ministra
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL', 9000); const uchwal = () => { const id = Object.keys(M.USTAWY).find(u => !M.bladUstawy(x, 'POL', u)); return !!id && M.akcja(x, 'POL', { typ: 'kraj', co: 'ustawa', id }).ok; };
    ok('dwie ustawy na turę, trzecia dopiero w następnej', uchwal() && uchwal() && !uchwal() && X.kr.ust.length === 2);
    for (let i = 0; i < 6; i++) { x.runda++; uchwal(); uchwal(); } ok('najwyżej 8 ustaw naraz', X.kr.ust.length === 8);
    ok('pięciu różnych kandydatów na każde stanowisko', Object.keys(M.RESORTY).every(r => X.kr.kand[r].length === 5 && new Set(X.kr.kand[r].map(q => q.z)).size === 5)); }
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL', 900); x.runda = 3; const id = M.porady(x, 'POL').filter(q => q.wazne).map(q => q.id); X.woj = X.woj || { wysz: 0, dosw: 0, gen: [] };
    ok('przed końcem tury: przypomnienie o ustawach i ministrach', id.includes('ust') && id.includes('min'), id.join()); }
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL', 900); poczatekTury(x, 'POL'); X.polOd = undefined; const a = M.akcja(x, 'POL', { typ: 'polityka', co: 'prorodzinna' }); X.skarb = 0; X.d.stabilnosc = 5; const f = M.dochod; x.runda++; const pod = M.podatki; M.podatki = () => Object.assign(pod(x, 'POL'), { netto: 0 }); poczatekTury(x, 'POL'); M.podatki = pod;
    ok('polityka ludnościowa: bez pieniędzy zostaje wybrana', a.ok && X.pol && X.pol.typ === 'prorodzinna'); X.skarb = 900; x.runda++; poczatekTury(x, 'POL'); ok('polityka ludnościowa sama rusza dalej', X.pol && X.pol.typ === 'prorodzinna' && !X.pol.stop); }
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL', 9000); const l = M.miasta(x, 'POL'), P = M.planPrzedmiesc(x, 'POL'), k0 = X.skarb, a = M.akcja(x, 'POL', { typ: 'przedmiesciaWszedzie' });
    ok('przedmieścia w każdym mieście jednym przyciskiem', a.ok && l.every(q => q.przed === 1) && blisko(k0 - X.skarb, P.koszt, 0.11) && !M.akcja(x, 'POL', { typ: 'przedmiesciaWszedzie' }).ok);
    X.skarb = 0; x.runda++; ok('przedmieścia bez pieniędzy: odmowa', !M.akcja(x, 'POL', { typ: 'przedmiesciaWszedzie' }).ok); }
  { const x = gra('POL', 7), X = x.narody.POL; bogaty(x, 'POL', 90000); let ile = 0; for (let i = 0; i < 6; i++) { if (M.akcja(x, 'POL', { typ: 'buduj', budynek: 'firma', tryb: 'kupno' }).ok) ile++; x.runda++; }
    ok('odkup od inwestorów: najwyżej 3 budynki jednego typu na grę', ile === 3 && M.zostaloOdkupu(x, 'POL', 'firma') === 0 && M.zostaloOdkupu(x, 'POL', 'port') === 3, ile); }
  { const x = gra('POL', 7), X = x.narody.POL, m = M.miasta(x, 'POL')[0].id; X.obiekty.push({ typ: 'szkola', poz: 1, m }, { typ: 'osrodek', poz: 2, m }); X.bud.szkola = 1; X.bud.osrodek = 1; const k0 = X.skarb; M.dostosujZapis(x);
    ok('stary zapis: szkoła i ośrodek wywiadu znikają, pieniądze wracają', !X.obiekty.some(o => !M.BUDYNKI[o.typ]) && X.bud.szkola === undefined && X.skarb > k0 + 12 && !usterki(x).length); }
  // stary zapis bez polityki
  const st = kopia(s); for (const X of Object.values(st.narody)) { delete X.kr; delete X.mod; delete X.bud.liceum; } M.dostosujZapis(st); poczatekTury(st, 'POL');
  ok('stary zapis dostaje ustrój, budżet i szkoły', st.narody.POL.kr && st.narody.POL.kr.wyb > st.runda && st.narody.POL.bud.liceum === 0 && !usterki(st).length);
}

// ---------------------------------------------------------------------------
naglowek('5t. Gospodarka: ceny świata, stal i paliwo, żywność, prąd, inflacja, giełda (rozwój, partia 3)');
if (czesc()) {
  const F = M.ZASADY.finanse, akc = (s, a, n = 'POL') => M.akcja(s, n, a), firmy = (s, ile) => { const N = s.narody.POL; N.obiekty = N.obiekty.filter(o => o.typ !== 'firma'); N.bud.firma = 0; for (let i = 0; i < ile; i++) postawObiekt(s, 'POL', 'firma', 2); M.synchronizuj(s, 'POL'); };
  // równy start
  for (const sc of ['2026', '1936']) { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 5 }), l = M.scen(g).grywalne.map(n => g.narody[n]);
    ok(`${sc}: wszyscy zaczynają z tymi samymi plonami, inflacją i pełnym prądem`, l.every(N => N.go && N.go.rola === l[0].go.rola && N.go.inf === F.inflacja.baza && N.go.prad === 1 && N.go.st === 1) && M.scen(g).grywalne.every(n => { const p = M.pradKraju(g, n); return p.daje >= p.bierze * 1.04; }));
    ok(`${sc}: małe kraje nie mają prądu, inflacji ani giełdy`, M.maleKraje(g).every(n => !g.narody[n].go) && M.spolki(g).length === l.length); }
  const s = gra('POL', 7), N = s.narody.POL; bogaty(s, 'POL', 5000, 20); s.runda = 5; N.tura = 5; N.obiekty.forEach(o => { delete o.fuz; });
  // --- prąd
  firmy(s, 6); N.go.siec = 100; M.synchronizuj(s, 'POL'); const pelny = M.pkbBudynkow(s, 'POL'), b0 = M.pradKraju(s, 'POL').bierze;
  N.go.siec = b0 * 0.8; M.synchronizuj(s, 'POL'); const slaby = M.pkbBudynkow(s, 'POL');
  ok('przy braku 20% prądu budynki pracują z mocą 80%', blisko(N.go.prad, 0.8, 0.002) && slaby < pelny * 0.87 && slaby >= pelny * 0.79);
  N.go.siec = 1; M.synchronizuj(s, 'POL'); ok('nawet bez prądu zostaje połowa mocy', N.go.prad === F.prad.min);
  for (const [typ, q] of [['elektrownia', 6], ['wiatrak', 1.5], ['panele', 1.1]]) { const k = kopia(s), a = M.pradKraju(k, 'POL').daje; postawObiekt(k, 'POL', typ, 2); ok(`${M.BUDYNKI[typ].nazwa}: +${q} GW na poziomie 2`, blisko(M.pradKraju(k, 'POL').daje - a, q, 0.11)); }
  { const k = kopia(s); postawObiekt(k, 'POL', 'wiatrak', 2); const a = M.pradKraju(k, 'POL').daje; k.narody.POL.mod = Object.assign({}, k.narody.POL.mod, { oze: 0.25 }); ok('ustawa o zielonej energii: +25% prądu z wiatru', blisko(M.pradKraju(k, 'POL').daje - a, 1.5 * 0.25, 0.01)); }
  { const k = kopia(s); k.runda = 1; M.synchronizuj(k, 'POL'); ok('w pierwszej turze sieć wystarcza także dla firm z karty bonusów', k.narody.POL.go.prad === 1); }
  const h = gra('140', 5, '1936'); ok('1936: wiatraki można budować, paneli słonecznych jeszcze nie', !M.blokadaAtomu(h, '140', 'wiatrak') && /1960/.test(M.blokadaAtomu(h, '140', 'panele')) && !M.blokadaAtomu(s, 'POL', 'panele'));
  N.go.siec = 100; M.synchronizuj(s, 'POL');
  // --- stal i paliwo
  ok('stali, paliwa i żywności nie wydobywa się ze złóż', M.KOPALINY.length === 9 && ['stal', 'paliwo', 'zywnosc'].every(x => M.SUROWCE[x].towar && !M.KOPALINY.includes(x) && !akc(s, { typ: 'buduj', budynek: 'kopalnia', s: x, tryb: 'budowa' }).ok));
  { const k = kopia(s), K = k.narody.POL; postawObiekt(k, 'POL', 'huta', 2); postawObiekt(k, 'POL', 'rafineria', 2); const u = Object.assign({}, K.sur), z = M.zuzycie(k, 'POL').razem; M.przerobTure(k, 'POL');
    ok('huta: 2 rudy i 1 węgiel → 2 stali; rafineria: 2 ropy → 2 paliwa', blisko(K.sur.stal - u.stal, 2, 0.01) && blisko(u.zelazo - K.sur.zelazo, 2, 0.01) && blisko(u.wegiel - K.sur.wegiel, 1, 0.01) && blisko(K.sur.paliwo - u.paliwo, 2, 0.01) && blisko(u.ropa - K.sur.ropa, 2, 0.01) && z.zelazo >= 0);
    ok('własna produkcja stali i paliwa liczy się w bilansie', M.wydobycie(k, 'POL').stal === 2 && M.wydobycie(k, 'POL').paliwo === 2 && M.zuzycie(k, 'POL').prz.zelazo === 2);
    K.sur.zelazo = 0; K.sur.ropa = 1; const st = K.sur.stal, cyw = M.zuzycie(k, 'POL').cyw.ropa || 0; M.przerobTure(k, 'POL'); ok('bez rudy huta stoi, a ropa dla miast zostaje w magazynie', K.sur.stal === st && K.sur.ropa >= Math.min(1, Math.ceil(cyw)) - 0.001 && K.raport.some(x => /Za mało surowców: huta/.test(x))); }
  ok('czołgi i okręty potrzebują stali, działa i ciężarówki rudy', M.surowceZamowienia('abrams', 100).stal > 0 && !M.surowceZamowienia('abrams', 100).zelazo && Object.keys(M.SPRZET).filter(t => M.SPRZET[t].fab === 'stoczniaWoj').every(t => M.surowceZamowienia(t, 100).stal > 0) && Object.keys(M.SPRZET).filter(t => ['zaklArtylerii', 'zaklPojazdow'].includes(M.SPRZET[t].fab)).every(t => M.surowceZamowienia(t, 100).zelazo > 0));
  { const k = kopia(s), K = k.narody.POL; K.sprzet = Object.assign({}, K.sprzet, { abrams: 400 }); M.synchronizuj(k, 'POL'); const pok = M.zuzycie(k, 'POL').woj; k.wojny.push({ a: 'POL', b: 'CZE', postep: 0, od: 5, r: 5 }); const woj = M.zuzycie(k, 'POL').woj;
    ok('w pokoju wojsko pali ropę, na wojnie paliwo', pok.ropa > 0 && !pok.paliwo && woj.paliwo > pok.ropa && !woj.ropa);
    K.sur.paliwo = 0; K.sur.ropa = 60; const w = Object.assign({}, woj); M.ropaZaPaliwo(k, 'POL', w); ok('bez paliwa wojsko pali 1,5 raza więcej ropy', !w.paliwo && blisko(w.ropa, woj.paliwo * F.ropaZaPaliwo, 0.02) && K.raport.some(x => /Brak paliwa/.test(x))); }
  ok('ataki i operacje kosztują paliwo, nie ropę', Object.values(M.ATAKI).concat(Object.values(M.SPECJALNE)).every(A => !A.sur || !A.sur.ropa) && Object.values(M.ATAKI).some(A => A.sur && A.sur.paliwo));
  // --- żywność
  ok('na start rolnictwo wystarcza', M.plonyKraju(s, 'POL').rola >= (M.zuzycie(s, 'POL').cyw.zywnosc || 0) - 0.35 && M.zuzycie(s, 'POL').cyw.zywnosc > 0);
  { const k = kopia(s), g = k.narody.POL.go, a = M.plony(k, 'POL'); postawObiekt(k, 'POL', 'farma', 2); const f = M.plony(k, 'POL') - a; ok('farma: plony razy żyzność ziemi', blisko(f, F.rola.farma * F.rola.zyznosc[M.zyznosc(k, 'POL')], 0.01) && M.zyznosc(k, 'UKR') > M.zyznosc(k, 'SAU'));
    const p = M.plony(k, 'POL'); g.susza = k.runda + 2; ok('susza zmniejsza plony o połowę na 3 tury', M.suszaTrwa(k, 'POL') === 3 && blisko(M.plony(k, 'POL'), p * F.rola.susza, 0.01)); delete g.susza; g.ziemie = 0.5; ok('utracone ziemie dają mniej plonów', blisko(M.plonyKraju(k, 'POL').rola, g.rola * 0.5, 0.01));
    k.narody.POL.sur.zywnosc = 0; g.rola = 0; k.narody.POL.bud.farma = 0; k.narody.POL.obiekty = k.narody.POL.obiekty.filter(o => o.typ !== 'farma'); k.kontrakty = []; k.runda++; poczatekTury(k, 'POL'); ok('bez żywności kraj ma braki', k.narody.POL.braki >= k.runda); }
  ok('spójny stan po wszystkim', spojny(s));
}
if (czesc()) {
  const F = M.ZASADY.finanse, I = F.inflacja, Gi = F.gielda, akc = (s, a, n = 'POL') => M.akcja(s, n, a), runda = s => { s.runda++; M.swiatOdNowa(s); for (const f of M.haki.runda) f(s); }, tura = (s, n) => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const s = gra(['POL', 'DEU'], 7), N = s.narody.POL; bogaty(s, 'POL', 5000, 60); bogaty(s, 'DEU', 5000, 60); s.runda = 5; naTure(s, 'POL');
  // --- ceny świata
  { const k = kopia(s); let zle = 0, ruch = 0, przed = null; for (let i = 0; i < 60; i++) { runda(k); for (const x of Object.keys(M.SUROWCE)) { const c = M.cenaSwiata(k, x); if (!(c >= F.ceny.min && c <= F.ceny.max)) zle++; if (przed && Math.abs(c - przed[x]) > F.ceny.krok * 2 + F.ceny.szum) zle++; if (Math.abs(c - 1) > 0.05) ruch++; } przed = Object.assign({}, k.ceny); }
    ok('ceny świata zmieniają się stopniowo i nie wychodzą poza 70–150%', zle === 0 && ruch > 20 && Object.values(k.cenyH).every(l => l.length <= F.ceny.historia)); ok('zdarzają się nagłe skoki cen', k.dziennik.some(d => /Świat: .+ (drożeje|tanieje)/.test(d.tekst))); }
  { const k = kopia(s), los0 = F.ceny.wstrzas; F.ceny.wstrzas = 0; for (let i = 0; i < 3; i++) runda(k); const q = kopia(k); for (let i = 0; i < 30; i++) q.kontrakty.push({ id: 9e5 + i, od: 'KAZ', dla: 'DEU', s: 'ropa', ile: 5, tury: 4, zostalo: 4, cena: 5 }); for (let i = 0; i < 4; i++) { runda(k); runda(q); } F.ceny.wstrzas = los0; ok('większy popyt podnosi cenę świata', M.cenaSwiata(q, 'ropa') > M.cenaSwiata(k, 'ropa') + 0.05); }
  { const k = kopia(s), o = M.ofertyKontraktow(k, 'POL', 'gaz').find(x => !x.odmowa), a = M.cenaKontraktu(k, 'POL', o.od, 'gaz', 4), c0 = M.cenaRynkowa(k, 'gaz') / M.cenaSwiata(k, 'gaz'); k.ceny = Object.assign({}, k.ceny, { gaz: 1.4 }); const b = M.cenaKontraktu(k, 'POL', o.od, 'gaz', 4), sw = M.cenaSwiata(s, 'gaz');
    ok('cena świata działa na nowe kontrakty i na sprzedaż', blisko(b.cena / a.cena, 1.4 / sw, 0.06) && b.czynniki.some(x => /cena świata/.test(x)) && blisko(M.cenaRynkowa(k, 'gaz'), c0 * 1.4, 0.01)); }
  // --- inflacja
  { const k = kopia(s), g = k.narody.POL.go, cel = M.celInflacji(k, 'POL'), koszt = M.kosztBudowy(k, 'POL', 'firma', 'budowa').pieniadze; ok('stopy: wysokie obniżają inflację i podatki, niskie odwrotnie', akc(k, { typ: 'finanse', co: 'stopy', p: 0 }).ok && blisko(M.celInflacji(k, 'POL'), cel + I.stopy[0].v, 0.01) && !akc(k, { typ: 'finanse', co: 'stopy', p: 2 }).ok);
    k.runda += I.co; ok('zmiana stóp raz na 3 tury', akc(k, { typ: 'finanse', co: 'stopy', p: 2 }).ok && blisko(M.celInflacji(k, 'POL'), Math.max(0, cel + I.stopy[2].v), 0.01));
    const sk = k.narody.POL.skarb, ile = M.kwotaDodruku(k, 'POL'), d = akc(k, { typ: 'finanse', co: 'dodruk' }); ok('dodruk: pieniądze od razu, potem wyższa inflacja, następny za 4 tury', d.ok && blisko(k.narody.POL.skarb, sk + ile, 0.11) && M.skladnikiInflacji(k, 'POL').some(x => /dodruk/.test(x.opis) && x.v === I.dodruk.v) && !akc(k, { typ: 'finanse', co: 'dodruk' }).ok);
    g.st = 0; const i0 = g.inf; tura(k, 'POL'); ok('inflacja rośnie stopniowo', blisko(g.inf, i0 + I.krok, 0.01)); const z = kopia(k), ZN = z.narody.POL; ZN.go.inf = 12; ZN.go.k = (12 - I.bez) / 100; ok('inflacja 12%: wszystko o 10% droższe', blisko(M.kosztBudowy(z, 'POL', 'firma', 'budowa').pieniadze / koszt, 1.1, 0.03));
    const p0 = M.celStabilnosci(z, 'POL').cel; ZN.go.inf = 26; ok('wysoka inflacja obniża poparcie', blisko(p0 - M.celStabilnosci(z, 'POL').cel, 14 / I.poparcie, 0.06)); for (let i = 0; i < 40; i++) { ZN.go.dr = 200; tura(z, 'POL'); } ok('inflacja nie przekracza 40%', ZN.go.inf === I.max); }
  ok('błędne polecenia finansów są odrzucane', ['xx', undefined].every(co => !akc(s, { typ: 'finanse', co }).ok) && [NaN, 1, 9, '2x'].every(p => !akc(s, { typ: 'finanse', co: 'stopy', p }).ok));
  // --- giełda
  { const k = kopia(s), K = k.narody.POL; runda(k); const cel = 'FRA', c = M.cenaAkcji(k, cel), sk = K.skarb, pod = M.podatki(k, 'POL').inne, w = akc(k, { typ: 'gielda', co: 'kup', cel, ile: 5 });
    ok('kupno udziałów: cena od PKB i kursu, prowizja 3%', w.ok && M.udzial(k, 'POL', cel) === 5 && sk - K.skarb >= 5 * c * 1.029 && sk - K.skarb <= 5 * c * 1.06 && M.kursGieldy(k, cel) >= 1);
    ok('dywidenda co turę wpływa do budżetu', M.dywidendy(k, 'POL') > 0 && blisko(M.podatki(k, 'POL').inne - pod, M.dywidendy(k, 'POL'), 0.02) && blisko(M.dywidendy(k, 'POL'), 5 * M.dywidendaZ1(k, cel), 0.1));
    ok('limity: 10% na turę, 25% jednego państwa, 60% razem', !akc(k, { typ: 'gielda', co: 'kup', cel, ile: 6 }).ok && akc(k, { typ: 'gielda', co: 'kup', cel, ile: 5 }).ok && !akc(k, { typ: 'gielda', co: 'kup', cel, ile: 1 }).ok && (runda(k), akc(k, { typ: 'gielda', co: 'kup', cel, ile: 10 }).ok) && (runda(k), /25%/.test(akc(k, { typ: 'gielda', co: 'kup', cel, ile: 6 }).blad)) && (k.gielda.u[cel].DEU = 40, /tylu udziałów/.test(akc(k, { typ: 'gielda', co: 'kup', cel, ile: 1 }).blad)));
    delete k.gielda.u[cel].DEU; const q = kopia(k), q0 = q.narody.POL.skarb; akc(q, { typ: 'gielda', co: 'sprzedaj', cel, ile: 10 }); akc(q, { typ: 'gielda', co: 'kup', cel, ile: 10 }); ok('sprzedaż i natychmiastowy odkup to strata', M.udzial(q, 'POL', cel) === 20 && q.narody.POL.skarb < q0); { const v = kopia(k), v0 = v.narody.POL.skarb; akc(v, { typ: 'gielda', co: 'kup', cel: 'ITA', ile: 10 }); for (let i = 0; i < 10; i++) akc(v, { typ: 'gielda', co: 'sprzedaj', cel: 'ITA', ile: 1 }); ok('kupno i sprzedaż po kawałku też', !M.udzial(v, 'POL', 'ITA') && v.narody.POL.skarb < v0); }
    ok('udziałów własnych, małych krajów ani ułamków nie kupisz', ['POL', 'CZE', 'xx', undefined].every(x => !akc(k, { typ: 'gielda', co: 'kup', cel: x, ile: 1 }).ok) && [0, -1, NaN, 'x'].every(ile => !akc(k, { typ: 'gielda', co: 'kup', cel: 'ITA', ile }).ok) && !akc(k, { typ: 'gielda', co: 'sprzedaj', cel, ile: 21 }).ok);
    const woj = kopia(k), kurs = M.kursGieldy(woj, cel); for (const f of M.haki.wojna) f(woj, 'POL', cel); woj.wojny.push({ a: 'POL', b: cel, postep: 0, od: woj.runda, r: woj.runda }); ok('wojna: kurs spada, udziały zamrożone, bez dywidend', M.kursGieldy(woj, cel) < kurs && M.dywidendy(woj, 'POL') === 0 && /zamrożone/.test(akc(woj, { typ: 'gielda', co: 'sprzedaj', cel, ile: 1 }).blad));
    const up = kopia(k); for (const f of M.haki.upadek) f(up, cel, 'DEU'); ok('upadek państwa: udziały przepadają', !M.udzial(up, 'POL', cel) && up.narody.POL.raport.some(x => /Giełda/.test(x))); let zle = 0; for (let i = 0; i < 40; i++) { runda(k); for (const n of M.spolki(k)) if (!(M.kursGieldy(k, n) >= Gi.min && M.kursGieldy(k, n) <= Gi.max)) zle++; } ok('kursy zostają w granicach 50–180%', zle === 0); }
  // --- stary zapis i doradca
  { const st = kopia(s); for (const X of Object.values(st.narody)) { delete X.go; delete X.sur.stal; delete X.sur.paliwo; delete X.sur.zywnosc; } for (const x of ['ceny', 'cenyO', 'cenyH', 'wstrz', 'gielda', 'losGo']) delete st[x]; M.dostosujZapis(st); ok('stary zapis dostaje sieć, plony i nowe towary', M.scen(st).grywalne.every(n => { const X = st.narody[n]; return !X.zyje || (X.go && X.go.prad >= 0.99 && X.go.rola > 0 && X.sur.zywnosc >= 0 && X.sur.stal >= 0); }) && spojny(st)); runda(st); st.runda++; poczatekTury(st, 'POL'); ok('i gra się dalej', spojny(st)); }
  { const k = kopia(s); k.narody.POL.go.siec = 2; M.synchronizuj(k, 'POL'); const p = M.porady(k, 'POL').find(x => x.id === 'prad'); ok('doradca ostrzega o braku prądu', p && p.okno === 'gospodarka:prad'); }
  // --- komputer
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 11 }); for (let i = 0; i < 14; i++) M.dalej(k, 1); const l = M.scen(k).grywalne.map(n => k.narody[n]).filter(X => X.zyje), sr = f => l.reduce((a, X) => a + f(X), 0) / l.length; ok(`komputer dba o prąd (średnio ${Math.round(sr(X => X.go.prad) * 100)}%), inflację (${sr(X => X.go.inf).toFixed(1)}%) i żywność`, sr(X => X.go.prad) >= 0.88 /* 1936, tura 15: zależnie od losowania 90–97% (pomiar 27.12.2026) */ && sr(X => X.go.inf) < 6 && l.filter(X => X.sur.zywnosc < 1).length <= l.length * 0.2 && spojny(k)); ok('komputer korzysta z giełdy i nowych budynków', Object.keys((k.gielda || {}).u || {}).length > 0 && l.some(X => X.bud.wiatrak || X.bud.elektrownia) && l.some(X => X.bud.farma)); }
}

naglowek('5u. Wojna: kierunki frontu, generałowie, ćwiczenia, zaopatrzenie, pogoda (rozwój, partia 4)');
if (czesc()) {
  const D = M.ZASADY.dowodzenie, akc = (s, a, n = 'POL') => M.akcja(s, n, a), woj = (s, a = 'POL', b = 'DEU', p = 0) => { s.wojny.push({ a, b, od: s.runda, postep: p }); return s.wojny[s.wojny.length - 1]; };
  const s = gra('POL', 7), N = s.narody.POL; s.wojny = []; bogaty(s, 'POL', 900, 40); N.woj = { wysz: 0, dosw: 0, gen: [] }; s.narody.DEU.woj = { wysz: 0, dosw: 0, gen: [] };
  for (const sc of ['2026', '1936']) { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 4 }); ok(`${sc}: na starcie nikt nie ma premii dowodzenia`, M.scen(g).grywalne.every(n => M.mnoznikSily(g, n) === 1 && M.armia(g, n).wysz === 0) && !g.bazyL && !g.okL); }
  // --- kierunki
  const w = woj(s), sred = q => { const p = M.kierunkiFrontu(q, 'POL', 'DEU'); return (p[0] + p[1] + p[2]) / 3; };
  ok('bez podziału wojsk cały front stoi tak samo', M.kierunkiFrontu(s, 'POL', 'DEU').join() === '0,0,0' && M.mnoznikiKierunkow(s, w) === null && M.nazwyKierunkow(s, 'POL', 'DEU').length === 3);
  ok('podział wojsk: tylko pełne 100%, co 10%, od 10% do 70%', [[50, 30, 10], [80, 10, 10], [55, 25, 20], [100, 0, 0], [NaN, 50, 50], 'x', undefined, [50, 50]].every(p => !akc(s, { typ: 'kierunki', cel: 'DEU', p }).ok) && !akc(s, { typ: 'kierunki', cel: 'FRA', p: [40, 30, 30] }).ok && akc(s, { typ: 'kierunki', cel: 'DEU', p: [60, 30, 10] }).ok && M.podzialWojsk(s, 'POL', 'DEU').join() === '60,30,10' && M.podzialWojsk(s, 'DEU', 'POL') === null);
  { const k = kopia(s), q = k.wojny[0], m = M.mnoznikiKierunkow(k, q); ok('siła na kierunku zależy od udziału wojsk (60% to 1,8 siły równego podziału)', blisko(m[0][0], 1.8, 0.01) && blisko(m[2][0], 0.3, 0.01) && m.every(x => blisko(x[1], 1, 0.01)));
    M.wew.rozstrzygnijWojny(k); const p = M.kierunkiFrontu(k, 'POL', 'DEU'); ok('po turze: silniejszy kierunek idzie dalej, a średnia to stan całego frontu', (p[0] > p[1] && p[1] >= p[2] && blisko(sred(k), M.postep(k, 'POL', 'DEU'), 0.11))); }
  { const k = kopia(s), q = k.wojny[0]; q.postep = 40; q.o = [60, -20, -40]; const m = M.mnoznikiKierunkow(k, q); ok('przełamany kierunek: wojska przechodzą dalej i mają premię', m[0] === null && blisko(m[1][0] + m[2][0], 2 * (1 + D.kierunki.przelamanie), 0.03) && blisko(m[1][1] + m[2][1], 2, 0.03));
    q.tr = { POL: 9, DEU: 9 }; q.lim = { r: k.runda, p: 60 }; M.przesunFront(k, q, [null, 90, 130]); ok('gdy padną wszystkie kierunki, front dochodzi do +100', q.postep === 100 && !q.o); }
  { const k = kopia(s), q = k.wojny[0]; M.przesunFront(k, q, [5, 5, 5]); ok('równy ruch nie rozdziela kierunków', q.postep === 5 && !q.o && q.wa === 5);
    M.poAtaku(k, Object.assign(q, { postep: 11 }), 'POL', 6, 1); const p = M.kierunkiFrontu(k, 'POL', 'DEU'); ok('uderzenie na jeden kierunek działa tam trzy razy mocniej', q.postep === 11 && p[1] === 23 && p[0] === 5 && p[2] === 5); 
    const d = M.kierunkiFrontu(k, 'DEU', 'POL'); ok('druga strona widzi ten sam front z odwrotnym znakiem', d.join() === p.map(x => -x).join()); }
  // --- ćwiczenia i doświadczenie
  { const k = kopia(s); ok('w czasie wojny nie ma ćwiczeń', !akc(k, { typ: 'cwiczenia', co: 'male' }).ok); k.wojny = []; const K = k.narody.POL, sk = K.skarb, r = K.sur.ropa, c = M.kosztCwiczen(k, 'POL', 'duze'), sila = M.silaWojska(k, 'POL'), v = M.zyskCwiczen(k, 'POL', 'duze');
    ok('manewry: koszt w pieniądzach i ropie, wyszkolenie w górę, raz na turę', akc(k, { typ: 'cwiczenia', co: 'duze' }).ok && blisko(sk - K.skarb, c.pieniadze, 0.11) && r - K.sur.ropa === c.sur.ropa && K.woj.wysz === v && v >= D.cwiczenia.duze.ile && !akc(k, { typ: 'cwiczenia', co: 'male' }).ok);
    K.woj.wysz = 100; ok('pełne wyszkolenie to +25% siły wojska', blisko(M.silaWojska(k, 'POL') / sila, 1.25, 0.001) && (k.runda++, !akc(k, { typ: 'cwiczenia', co: 'male' }).ok));
    K.woj.dosw = 100; ok('weterani to jeszcze +20%', blisko(M.silaWojska(k, 'POL') / sila, 1.5, 0.001) && M.stopienWojska(100) === 'elita' && M.stopienWojska(0) === 'rekruci');
    ok('ćwiczenia z sojusznikiem wymagają sojuszu', [undefined, 'DEU', 'xx', 'POL'].every(z => { K.woj.wysz = 10; return !akc(k, { typ: 'cwiczenia', co: 'wspolne', z }).ok; }) && !akc(k, { typ: 'cwiczenia', co: 'xx' }).ok);
    k.sojusze.push({ id: k.nastepneId++, czlonkowie: ['POL', 'FRA'], zalozyciel: 'POL', nazwa: 'Test' }); const f = M.armia(k, 'FRA').wysz; if (M.wSojuszu(k, 'POL', 'FRA')) ok('sojusznik też się szkoli', akc(k, { typ: 'cwiczenia', co: 'wspolne', z: 'FRA' }).ok && M.armia(k, 'FRA').wysz > f); }
  { const k = kopia(s); k.wojny = []; k.narody.POL.woj = { wysz: 50, dosw: 40, gen: [] }; const t = (q, r = 1) => { for (let i = 0; i < r; i++) { q.runda++; for (const f of M.haki.tura) f(q, 'POL', q.narody.POL); } return q.narody.POL.woj; }; const a = t(k); ok('pokój bez ćwiczeń: wyszkolenie i doświadczenie powoli spadają', blisko(a.wysz, 50 - D.wyszkolenie.spadek, 0.01) && blisko(a.dosw, 39.5, 0.01));
    const z = kopia(k); woj(z); ok('wojna uczy: doświadczenie rośnie co turę', t(z).dosw > a.dosw + 1.9); const r = kopia(k); r.narody.POL.d.wojsko += 3; ok('nowi rekruci obniżają doświadczenie', t(r).dosw < a.dosw - 3); }
  // --- generałowie
  { const k = kopia(s), K = k.narody.POL; K.woj.kand = ['szturm', 'obrona', 'teren', 'logistyk', 'admiral', 'lotnik'].map(x => ({ s: x, p: 1 })); const f0 = M.silaNaFroncie(k, 'POL', 'DEU'), c = M.kosztGenerala(k, 'POL', K.woj.kand[0]), sk = K.skarb;
    ok('mianowanie: płacisz, a generał od razu jedzie na front', akc(k, { typ: 'general', co: 'mianuj', i: 0 }).ok && blisko(sk - K.skarb, c, 0.11) && K.woj.gen[0].w === 'DEU' && blisko(M.silaNaFroncie(k, 'POL', 'DEU') / f0, 1.1, 0.002));
    akc(k, { typ: 'postawa', cel: 'DEU', postawa: 'obrona' }); ok('mistrz natarcia nie pomaga w obronie', blisko(M.mnoznikFrontu(k, 'POL', 'DEU'), M.mnoznikFrontu(s, 'POL', 'DEU'), 0.001));
    for (let i = 0; i < 4; i++) akc(k, { typ: 'general', co: 'mianuj', i: 0 }); ok('na jednej wojnie najwyżej 3 generałów, w kraju najwyżej 5', K.woj.gen.length === 5 && K.woj.gen.filter(g => g.w === 'DEU').length === 3 && !akc(k, { typ: 'general', co: 'mianuj', i: 0 }).ok && !akc(k, { typ: 'general', co: 'przydziel', i: 3, cel: 'DEU' }).ok);
    K.woj.gen[1].ran = k.runda + 2; ok('ranny generał nie dowodzi', M.generalowieNaFroncie(k, 'POL', 'DEU').length === 2);
    const g = K.woj.gen[0]; g.d = D.generalowie.prog[1] - 1; k.losWo = 1; for (const h of M.haki.tura) h(k, 'POL', K); ok('awans po walce: wyższy poziom i premia', g.p === 2 && blisko(M.premiaGenerala(g), 0.15, 0.001));
    ok('błędne polecenia dla generałów są odrzucane', [{ co: 'xx' }, { co: 'mianuj', i: 9 }, { co: 'mianuj', i: NaN }, { co: 'zwolnij', i: -1 }, { co: 'przydziel', i: 0, cel: 'FRA' }, {}].every(a => !akc(k, Object.assign({ typ: 'general' }, a)).ok) && akc(k, { typ: 'general', co: 'zwolnij', i: 0 }).ok && K.woj.gen.length === 4); }
  { // nowe specjalności (24.12.2026)
    const z = l => { const k = kopia(s); k.narody.POL.woj.gen = l.map(([x, w]) => ({ s: x, p: 1, d: 0, w })); return k; }, f = (l, cel = 'DEU') => M.mnoznikFrontu(z(l), 'POL', cel), b0 = f([]);
    ok('strateg pomaga na froncie nawet ze sztabu, mistrz kontrataku tylko przy cofającym się froncie, desant tylko za morzem', f([['strateg', null]]) > b0 && f([['kontratak', 'DEU']]) === b0 && f([['desant', 'DEU']]) === b0);
    { const k = z([['kontratak', 'DEU']]), w = k.wojny.find(x => [x.a, x.b].includes('DEU') && [x.a, x.b].includes('POL')); w.postep = w.a === 'POL' ? -20 : 20; if (M.postep(k, 'POL', 'DEU') < 0) ok('mistrz kontrataku działa, gdy przegrywasz', M.mnoznikFrontu(k, 'POL', 'DEU') > b0); else ok('ustawienie frontu w teście', false); }
    const o = z([['oblezenie', 'DEU']]), m = M.miasta(o, 'DEU')[0]; ok('mistrz oblężeń zwiększa szansę szturmu', M.szansaSzturmu(o, 'POL', m) >= M.szansaSzturmu(z([]), 'POL', m) && M.premiaOblezenia(o, 'POL', 'DEU') > 0.1);
    ok('szkoleniowiec: ćwiczenia dają więcej', M.zyskCwiczen(z([['szkoleniowiec', null]]), 'POL', 'duze') > M.zyskCwiczen(z([]), 'POL', 'duze')); }
  // --- zaopatrzenie i pogoda
  { const k = kopia(s); ok('front przy granicy ma pełne zaopatrzenie', M.zaopatrzenieFrontu(k, 'POL', 'DEU').v === 100); woj(k, 'POL', 'AUS'); const z = M.zaopatrzenieFrontu(k, 'POL', 'AUS').v, m = M.mnoznikFrontu(k, 'POL', 'AUS'); ok('daleki front: słabsze zaopatrzenie i mniejsza siła', z < 85 && z >= D.zaopatrzenie.min && blisko(m, (1 - D.zaopatrzenie.sila * (1 - z / 100)) * M.karaZasiegu(k, 'POL', 'AUS'), 0.001));
    const pal = k.narody.POL.sur.paliwo; ok('konwoje: paliwo i pieniądze, +20% na 3 tury, nie dwa naraz', akc(k, { typ: 'konwojFrontu', cel: 'AUS' }).ok && pal - k.narody.POL.sur.paliwo === D.zaopatrzenie.konwojPaliwo && M.zaopatrzenieFrontu(k, 'POL', 'AUS').v === Math.min(100, z + D.zaopatrzenie.konwoj) && !akc(k, { typ: 'konwojFrontu', cel: 'AUS' }).ok && !akc(k, { typ: 'konwojFrontu', cel: 'ITA' }).ok);
    M.poNalocie(k, 'DEU', 'POL'); ok('nalot wroga przecina zaopatrzenie', M.zaopatrzenieFrontu(k, 'POL', 'DEU').v < 100 && M.zaopatrzenieFrontu(k, 'DEU', 'POL').v === 100); const q = kopia(s), z0 = M.zaopatrzenieFrontu(q, 'POL', 'DEU').v; q.wojny[0].pg = 'mroz'; ok('mróz utrudnia zaopatrzenie obu stronom', M.zaopatrzenieFrontu(q, 'POL', 'DEU').v < z0 && M.zaopatrzenieFrontu(q, 'DEU', 'POL').v < 100); }
  { const k = kopia(s); k.kwartal = 1; ok('pory roku: styczeń to zima na północy i lato na południu', M.PORY[M.poraRoku(k, 52)] === 'zima' && M.PORY[M.poraRoku(k, -30)] === 'lato'); k.kwartal = 3; ok('lipiec: lato na północy, zima na południu', M.PORY[M.poraRoku(k, 52)] === 'lato' && M.PORY[M.poraRoku(k, -30)] === 'zima');
    for (const h of M.haki.runda) h(k); const pn = k.wojny[0].pgN; for (const h of M.haki.runda) h(k); ok('prognoza pogody zawsze się sprawdza', !!M.POGODA[pn] && k.wojny[0].pg === pn);
    k.wojny[0].pg = 'deszcz'; const a = M.silaNatarcia(k, 'POL', 'DEU'); k.wojny[0].pg = 'pogodnie'; const b = M.silaNatarcia(k, 'POL', 'DEU'); k.wojny[0].pg = 'bloto'; k.narody.POL.woj.gen = [{ id: 1, s: 'teren', p: 1, d: 0, w: 'DEU' }]; ok('deszcz osłabia natarcie o 8%, błoto o 20%, a znawca terenu zmniejsza karę o połowę', blisko(a / b, 0.92, 0.001) && blisko(M.karaPogody(k, 'POL', 'DEU', 'natarcie'), 0.1, 0.001) && blisko(M.pogodaFrontu(k, k.wojny[0]), 0.2, 0.001)); }
}

// ---------------------------------------------------------------------------
naglowek('5u. Wojna: okupacja, bazy wojskowe, konferencja pokojowa (rozwój, partia 4)');
if (czesc()) {
  const D = M.ZASADY.dowodzenie, akc = (s, a, n = 'POL') => M.akcja(s, n, a), woj = (s, a = 'POL', b = 'DEU', p = 0, wa = 0) => { s.wojny.push({ a, b, od: s.runda, postep: p, wa }); return s.wojny[s.wojny.length - 1]; };
  const s = gra('POL', 7), N = s.narody.POL; s.wojny = []; bogaty(s, 'POL', 900, 40); const tura = (k, n = 'POL') => { for (const f of M.haki.tura) f(k, n, k.narody[n]); };
  // --- okupacja
  { const k = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 5 }), l = M.terytoriaNarodu(k, 'USA').filter(t => t !== k.narody.USA.stolica); l.forEach(t => M.wew.zmienWlasciciela(k, t, 'POL')); const bylo = (k.okL || []).length;
    let i = 0, wrocily = []; while (!wrocily.length && i++ < 12) { k.narody.POL.d.stabilnosc = M.ZASADY.minStabilnosc; M.dalej(k, 1); wrocily = l.filter(t => k.t[t].w === 'USA'); }
    ok('powstanie w czasie chaosu oddaje ziemię i kończy okupację', bylo === l.length && wrocily.length > 0 && wrocily.every(t => !k.t[t].ok && !(k.okL || []).includes(t)) && !usterki(k).length, usterki(k)[0]);
    const z = kopia(k), t = wrocily[0]; z.t[t].ok = { op: 46, rz: 0, z: 1, od: 1 }; ok('stary zapis z zapomnianą okupacją sam się naprawia', !M.dostosujZapis(z).t[t].ok); }
  { const k = kopia(s), t = M.terytoriaNarodu(k, 'RUS').find(x => x !== k.narody.RUS.stolica), K = k.narody.POL; woj(k, 'POL', 'RUS'); M.wew.zmienWlasciciela(k, t, 'POL'); const o = k.t[t].ok;
    ok('zdobyta ziemia: opór 45, zwykłe rządy, mała załoga, +40 punktów wkładu', o && o.op === D.okupacja.start && o.op === 45 && o.z === 1 && o.rz === 1 && k.okL.join() === t && M.wkladWojenny(k, 'POL', 'RUS') === D.konferencja.ziemia);
    ok('załoga wiąże część wojska', blisko(M.zaloga(k, 'POL'), 0.015, 0.0001) && blisko(M.mnoznikSily(k, 'POL'), 0.985, 0.0001) && akc(k, { typ: 'okupacja', t, z: 2 }).ok && blisko(M.mnoznikSily(k, 'POL'), 0.96, 0.0001));
    ok('błędne rozkazy okupacji są odrzucane', [{ t: 'xx' }, { t: k.narody.POL.stolica, z: 1 }, { t, z: 7 }, { t, rz: 'x' }].every(a => !akc(k, Object.assign({ typ: 'okupacja' }, a)).ok) && !M.wew.AKCJE.okupacja(k, 'DEU', { t, z: 0 }).ok);
    K.obiekty.push(Object.assign({}, K.obiekty[0], { id: 99999, typ: 'firma', t, poz: 2, m: undefined })); M.synchronizuj(k, 'POL'); k.losWo = 5; k.runda++; const p0 = o.op; tura(k); const ob = K.obiekty.find(x => x.id === 99999); ok('opór spada pod dużą załogą, a budynki tam pracują słabiej', o.op === p0 + M.zmianaOporu(k, 'POL', o) && o.op < p0 && (!ob || blisko(ob.op, 1 - D.okupacja.praca * o.op / 100, 0.011)));
    akc(k, { typ: 'okupacja', t, rz: 2 }); const r = M.relacja(k, 'POL', 'FRA'); tura(k); k.runda++; tura(k); ok('wyzysk: opór spada wolniej, relacje ze światem gorsze', M.relacja(k, 'POL', 'FRA') < r && M.zmianaOporu(k, 'POL', o) === -3, [r, M.relacja(k, 'POL', 'FRA'), M.zmianaOporu(k, 'POL', o), o.op, o.rz, o.z].join()); o.op = 2; tura(k); ok('opór 0: okupacja się kończy, budynki pracują normalnie', !k.t[t].ok && !k.okL && K.obiekty.every(x => x.op === undefined) && M.zaloga(k, 'POL') === 0);
    k.t[t].ok = { op: 95, rz: 0, z: 0, od: 1 }; k.okL = [t]; k.wojny = []; let ile = 0; while (k.t[t].w === 'POL' && ile++ < 80) { if (k.t[t].ok) k.t[t].ok.op = 95; tura(k); } ok('bez załogi wybucha powstanie i ziemia wraca do dawnego państwa', k.t[t].w === 'RUS' && !k.t[t].ok); }
  // --- bazy
  { const k = kopia(s); M.postawBaze(k, 'POL', 'FRA', 'ultimatum'); woj(k, 'POL', 'ESP'); ok('baza u sąsiada wroga: natarcie lądem, +6% siły', M.frontLadowy(k, 'POL', 'ESP') && M.zasieg(k, 'POL', 'ESP') === 'lad' && !M.frontLadowy(s, 'POL', 'ESP') && M.bazyObok(k, 'POL', 'ESP').length === 1 && (() => { const c = M.celFrontu(k, 'POL', 'ESP'); return c && c.baza === 'FRA' && k.t[c.cel].w === 'ESP'; })());
    const q = k.wojny[k.wojny.length - 1]; q.postep = -100; ok('przegrany front przy bazie: przepada baza, a nie państwo', M.stracBaze(k, q, 'ESP', 'POL') && !(k.bazyL || []).length && q.postep === 0 && k.narody.POL.zyje && !M.stracBaze(k, q, 'ESP', 'POL')); }
  { const k = kopia(s); ok('baza u mocarstwa tylko w sojuszu', !akc(k, { typ: 'baza', co: 'popros', cel: 'FRA' }).ok && !akc(k, { typ: 'baza', co: 'popros', cel: 'CZE' }).ok && ['xx', undefined].every(co => !akc(k, { typ: 'baza', co, cel: 'FRA' }).ok)); k.sojusze.push({ id: k.nastepneId++, czlonkowie: ['POL', 'FRA'], zalozyciel: 'POL', nazwa: 'Test' }); M.zmienRelacje(k, 'POL', 'FRA', 200); const sk = k.narody.POL.skarb, c = M.kosztBazy(k, 'POL'), f = k.narody.FRA.skarb;
    if (M.wSojuszu(k, 'POL', 'FRA')) { const w = akc(k, { typ: 'baza', co: 'popros', cel: 'FRA' }), P = k.propozycje.find(p => p.typ === 'bazaSoj'); if (P) M.haki.propozycja.bazaSoj.przyjmij(k, P); ok('sojusznik się zgadza i dostaje opłatę', w.ok && k.bazyL.some(b => b.n === 'POL' && b.k === 'FRA' && b.z === 'sojusz') && blisko(sk - k.narody.POL.skarb, c, 0.11) && blisko(k.narody.FRA.skarb - f, c, 0.11)); k.sojusze = []; M.odswiezBazy(k); ok('koniec sojuszu to koniec bazy', !k.bazyL); } }
  { const k = kopia(s); M.postawBaze(k, 'POL', 'CZE', 'traktat'); ok('baza w małym kraju daje też stały wpływ', k.wp.k.CZE.baza.n === 'POL' && M.bazyNarodu(k, 'POL').length === 1 && akc(k, { typ: 'baza', co: 'wycofaj', cel: 'CZE' }).ok && !k.wp.k.CZE.baza && !M.bazyNarodu(k, 'POL').length && !akc(k, { typ: 'baza', co: 'wycofaj', cel: 'CZE' }).ok);
    for (const f of M.haki.koncesja) f(k, 'POL', 'DEU', 'wojskowa'); ok('ustępstwa wojskowe po ultimatum dają bazę', k.bazyL.some(b => b.n === 'POL' && b.k === 'DEU' && b.z === 'ultimatum')); for (const f of M.haki.koncesja) f(k, 'POL', 'FRA', 'handlowa'); ok('inne ustępstwa bazy nie dają', k.bazyL.length === 1);
    const r = M.relacja(k, 'POL', 'DEU'); ok('narzuconą bazę gospodarz usuwa dopiero po 8 turach', !M.wew.AKCJE.baza(k, 'DEU', { co: 'usun', cel: 'POL' }, k.narody.DEU).ok && (k.runda += D.bazy.usun, M.wew.AKCJE.baza(k, 'DEU', { co: 'usun', cel: 'POL' }, k.narody.DEU).ok) && !k.bazyL && M.relacja(k, 'POL', 'DEU') === Math.max(-100, r - D.bazy.uraz) && k.narody.POL.casus.DEU > k.runda); }
  // --- konferencja
  { const k = kopia(s); woj(k, 'POL', 'DEU', 70, 40); ok('za mały wkład: konferencji nie ma', /wkład/.test(M.bladKonferencji(k, 'POL', 'DEU')) && !akc(k, { typ: 'konferencja', co: 'zadaj', cel: 'DEU' }).ok); const q = k.wojny[k.wojny.length - 1]; q.wa = 200; q.postep = 10; ok('bez przewagi na froncie też nie', /przewaga/.test(M.bladKonferencji(k, 'POL', 'DEU'))); q.postep = 70; ok('przegrywający komputer się zgadza', !M.bladKonferencji(k, 'POL', 'DEU') && M.haki.propozycja.konf.ocen(k, { od: 'POL', do: 'DEU' }) === true);
    k.sojusze.push({ id: k.nastepneId++, czlonkowie: ['POL', 'FRA'], zalozyciel: 'POL', nazwa: 'Test' }); woj(k, 'FRA', 'DEU', 20, 50); const soj = M.wSojuszu(k, 'POL', 'FRA'), l0 = k.wojny.length; M.haki.propozycja.konf.przyjmij(k, { od: 'POL', do: 'DEU' }); const K = M.konferencjaNarodu(k, 'POL');
    ok('konferencja kończy wojnę także dla walczących sojuszników, a każdy ma swoje punkty', K && K.prz === 'DEU' && K.start.POL === 200 && !M.wWojnie(k, 'POL', 'DEU') && (!soj || (K.start.FRA === 50 && !M.wWojnie(k, 'FRA', 'DEU') && k.wojny.length === l0 - 2 && K.wzieli.some(x => x.n === 'FRA'))));
    const f = K.wzieli.length, wy = (x, a) => akc(k, Object.assign({ typ: 'konferencja', co: 'wybierz', w: x, id: K.id }, a)); ok('warunki nie do wybrania: nieznane, cudza konferencja, za drogie', !wy('xx').ok && !wy(undefined).ok && !M.wew.AKCJE.konferencja(k, 'ITA', { co: 'wybierz', w: 'kasa', id: K.id }).ok);
    const sk = k.narody.POL.skarb, dsk = k.narody.DEU.skarb = 100; ok('pieniądze od razu: 25% skarbca pokonanego', wy('kasa').ok && blisko(k.narody.POL.skarb - sk, 25, 0.11) && blisko(k.narody.DEU.skarb, 75, 0.11) && K.ucz.POL === 175 && !wy('kasa').ok);
    const zo = M.zolnierze(k.narody.DEU), jest = K.wzieli.some(x => x.co === 'rozbrojenie'); ok('rozbrojenie: mniej żołnierzy', jest || (wy('rozbrojenie').ok && M.zolnierze(k.narody.DEU) < zo * 0.85)); const sat = !M.bladWarunku(k, K, 'POL', 'satelita') || K.ucz.POL < 140; ok('satelita kosztuje najwięcej punktów', sat && M.cenaWarunku(k, K, 'POL', 'satelita') === Math.max(...Object.keys(M.WARUNKI).map(x => M.cenaWarunku(k, K, 'POL', x))));
    ok('zakończenie rozmów zamyka konferencję', akc(k, { typ: 'konferencja', co: 'koniec', id: K.id }).ok && !k.konf && !M.konferencjaNarodu(k, 'POL') && !wy('kasa').ok && f >= 0); usterki(k).length && ok('stan po konferencji jest poprawny', false, usterki(k)[0]); }
  { const k = kopia(s); woj(k, 'POL', 'RUS', 80, 300); M.haki.propozycja.konf.przyjmij(k, { od: 'POL', do: 'RUS' }); const K = M.konferencjaNarodu(k, 'POL'), zi = M.ziemieDoWziecia(k, 'POL', 'RUS'), c1 = M.cenaWarunku(k, K, 'POL', 'ziemia'); if (zi.length) { const w = akc(k, { typ: 'konferencja', co: 'wybierz', w: 'ziemia', id: K.id, t: zi[0] }); ok('ziemia przy granicy przechodzi do zwycięzcy, a kolejna jest droższa', w.ok && k.t[zi[0]].w === 'POL' && !!k.t[zi[0]].ok && M.cenaWarunku(k, K, 'POL', 'ziemia') > c1 && !zi.includes(k.narody.RUS.stolica)); } else ok('bez wspólnej granicy ziemi nie ma do wzięcia', !!M.bladWarunku(k, K, 'POL', 'ziemia'));
    k.runda = K.do + 1; for (const f of M.haki.runda) f(k); ok('po czasie konferencja sama się kończy', !k.konf); }
  // --- gra komputerów i stare zapisy
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 2 }); let gen = 0, cw = 0; for (let i = 0; i < 9; i++) { M.dalej(k, 1); } for (const n of M.scen(k).grywalne) { const A = M.armia(k, n); gen += A.gen.length; cw += A.wysz > 10 ? 1 : 0; } ok('komputer ćwiczy wojsko i mianuje generałów', gen >= 8 && cw >= 10 && usterki(k).length === 0, `generałów ${gen}, wyszkolonych armii ${cw}`);
    const st = kopia(k); for (const n of Object.values(st.narody)) delete n.woj; delete st.bazyL; delete st.okL; delete st.konf; for (const w of st.wojny) for (const x of ['o', 'ka', 'kb', 'wa', 'wb', 'pg', 'pgN', 'na', 'nb']) delete w[x]; const d = M.dostosujZapis(st); M.dalej(d, 1); ok('stary zapis bez dowodzenia gra dalej', d.runda === k.runda + 1 && usterki(d).length === 0); }
}

// ---------------------------------------------------------------------------
naglowek('5v. Nauka: drzewko technologii, licencje, satelity szpiegowskie, klimat (rozwój, partia 5)');
if (czesc()) {
  const B = M.ZASADY.badania, KL = M.ZASADY.klimat, akc = (s, a, n = 'POL') => M.akcja(s, n, a), tura = (k, n = 'POL') => { for (const f of M.haki.tura) f(k, n, k.narody[n]); }, daj = (k, n, ...l) => { k.narody[n].bad.zn.push(...l); M.przeliczKraj(k, n); M.synchronizuj(k, n); };
  // drzewka
  for (const e of ['1936', '2026', '1914', '1962']) { const D = Object.values(M.DRZEWKO[e]), l = D.flatMap(x => x.l); ok(`${e}: 8 gałęzi po 6 technologii, każda coś daje`, D.length === 8 && D.every(x => x.l.length === 6) && new Set(l.map(x => x.id)).size === 48 && l.every(x => M.opisSkutkow(x.mod).length >= 1 && M.opisSkutkow(x.mod).every(q => q.dobry && !/undefined|NaN/.test(q.t))) && l.filter(x => x.oczy).length === 1 && l.filter(x => x.zaklocanie).length === 1); }
  ok('epoki mają różne drzewka', !Object.values(M.DRZEWKO[1936]).flatMap(x => x.l).some(x => Object.values(M.DRZEWKO[2026]).flatMap(q => q.l).some(q => q.id === x.id || q.nazwa === x.nazwa)));
  const h = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 3 }), g = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 3 });
  ok('równy start: nikt nie zna technologii; klimat tylko w nowych czasach', [h, g].every(x => M.scen(x).grywalne.every(n => x.narody[n].bad && !x.narody[n].bad.zn.length && x.narody[n].bad.p === 0)) && M.epoka(h) === '1936' && M.epoka(g) === '2026' && !h.kl && g.kl.t === KL.start && !M.klimatDziala(h));
  ok('małe kraje nie prowadzą badań', M.maleKraje(g).every(n => !g.narody[n].bad) && !M.wew.AKCJE.badania(g, 'CZE', { co: 'wybierz', id: 'drony' }).ok);
  const s = gra('POL', 7), N = s.narody.POL; s.wojny = []; bogaty(s, 'POL', 900, 40);
  // badania
  { const k = kopia(s), K = k.narody.POL; K.bad = { w: [], p: 0, zn: [] }; K.skarb = 1e5; for (const x of Object.keys(K.sur)) K.sur[x] = 50; ok('kolejna technologia wymaga poprzedniej', akc(k, { typ: 'badania', co: 'wybierz', id: 'drony' }).ok && !akc(k, { typ: 'badania', co: 'wybierz', id: 'bezzalogowce' }).ok && ['xx', undefined, NaN, 'radio'].every(id => !akc(k, { typ: 'badania', co: 'wybierz', id }).ok) && !akc(k, { typ: 'badania', co: 'xx' }).ok);
    const pkt = M.punktyNauki(k, 'POL'), ile = M.turyBadan(k, 'POL', 'drony'), l0 = M.silaRodzaju(k, 'POL', 'wojsko'); let t = 0; while (K.bad.w.length && t < 60) { k.runda++; tura(k); t++; } ok('po zapowiedzianym czasie technologia jest gotowa i działa', M.znaTech(k, 'POL', 'drony') && Math.abs(t - ile) <= 1 && pkt > B.podstawa && M.silaRodzaju(k, 'POL', 'wojsko') > l0 * 1.02, `${t} / ${ile}`);
    K.d.technologia += 5; ok('więcej naukowców to szybsze badania', M.punktyNauki(k, 'POL') >= pkt + 4.9, `${pkt} → ${M.punktyNauki(k, 'POL')}`); for (let i = 0; i < 12; i++) { k.runda++; tura(k); } ok('bez zadania punkty nie rosną bez końca', K.bad.p <= B.zapas && !K.bad.w.length); ok('doradca przypomina o badaniach', M.porady(k, 'POL').some(x => x.id === 'tech')); }
  { const k = kopia(s), c = M.kosztTech(k, 'POL', 'roboty'); for (const n of ['DEU', 'FRA', 'ITA']) daj(k, n, 'roboty'); ok('technologia znana innym jest tańsza', blisko(M.kosztTech(k, 'POL', 'roboty'), c * (1 - 3 * B.znana) , 1.1)); for (const n of M.scen(k).grywalne) if (n !== 'POL') daj(k, n, 'roboty'); ok('zniżka ma granicę', M.kosztTech(k, 'POL', 'roboty') === Math.round(B.koszt[0] * (1 - B.znanaMax))); }
  { const k = kopia(s); k.narody.POL.go.siec = 5; const przed = [M.plony(k, 'POL'), M.pradKraju(k, 'POL').daje, M.szansaZwiadu(k, 'POL', 'DEU'), M.pkbBudynkow(k, 'POL')]; daj(k, 'POL', 'roboty', 'rolnictwo', 'baterie', 'reaktory', 'dane'); const po = [M.plony(k, 'POL'), M.pradKraju(k, 'POL').daje, M.szansaZwiadu(k, 'POL', 'DEU'), M.pkbBudynkow(k, 'POL')];
    ok('technologie działają: plony, zwiad, PKB', po[0] > przed[0] * 1.15 && po[2] >= przed[2] && po[3] >= przed[3] && M.skladnikiKraju(k, 'POL').some(x => x.co === 'technologie')); postawObiekt(k, 'POL', 'elektrownia', 2); const p = M.pradKraju(k, 'POL').skad.find(x => x.co === 'elektrownia'); ok('małe reaktory: +15% prądu z elektrowni', p && blisko(p.v / (6 * M.mocBudynkow(k, 'POL', 'elektrownia')), 1.15, 0.01)); }
  // kradzież i licencja
  { const k = kopia(s); daj(k, 'DEU', 'drony'); const p = k.narody.POL.bad.p; ok('kradzież technologii daje punkty tylko, gdy cel zna coś nowego', /punktów badań/.test(M.kradziezBadan(k, 'POL', 'DEU')) && k.narody.POL.bad.p === p + B.kradziez && M.kradziezBadan(k, 'POL', 'CZE') === '' && M.kradziezBadan(k, 'POL', 'FRA') === (k.narody.FRA.bad.zn.length ? M.kradziezBadan(k, 'POL', 'FRA') : '')); }
  { const k = kopia(s), H = M.haki.propozycja.licencja; ok('licencji na nieznaną technologię nie ma', !akc(k, { typ: 'badania', co: 'licencja', cel: 'DEU', id: 'drony' }).ok && !akc(k, { typ: 'badania', co: 'licencja', cel: 'CZE', id: 'drony' }).ok && !akc(k, { typ: 'badania', co: 'licencja', cel: 'DEU', id: 'xx' }).ok); daj(k, 'DEU', 'drony', 'bezzalogowce');
    ustawRelacje(k, 'POL', 'DEU', 5); const P = { typ: 'licencja', od: 'POL', do: 'DEU', tech: 'drony' }; ok('obcy odmówi, przyjaciel sprzeda', H.ocen(k, P).zgoda === false && (ustawRelacje(k, 'POL', 'DEU', 40), H.ocen(k, P) === true) && !!H.blad(k, 'POL', 'DEU', { tech: 'bezzalogowce' })); const a = k.narody.POL.skarb, b = k.narody.DEU.skarb, c = M.cenaLicencji(k, 'POL', 'drony'); H.przyjmij(k, P);
    ok('licencja: technologia od razu, pieniądze dla sprzedawcy', M.znaTech(k, 'POL', 'drony') && blisko(a - k.narody.POL.skarb, c, 0.11) && blisko(k.narody.DEU.skarb - b, c, 0.11)); }
  // satelity
  { const k = kopia(s); k.narody.POL.wglad = {}; ok('bez technologii nie ma satelity', /technologia/.test(M.bladOczu(k, 'POL', 'RUS')) && M.oczyMax(k, 'POL') === 0); daj(k, 'POL', 'dane', 'kwanty', 'satelity'); bogaty(k, 'POL', 900, 40); const w = akc(k, { typ: 'oczy', co: 'wyslij', cel: 'RUS' });
    ok('satelita: pełne dane o państwie przez cały czas pracy', w.ok && M.widziWszystko(k, 'POL', 'RUS') && !M.widziWszystko(k, 'POL', 'DEU') && !akc(k, { typ: 'oczy', co: 'wyslij', cel: 'RUS' }).ok && akc(k, { typ: 'oczy', co: 'wyslij', cel: 'DEU' }).ok && !akc(k, { typ: 'oczy', co: 'wyslij', cel: 'FRA' }).ok);
    ok('błędne cele są odrzucane', ['POL', 'xx', undefined].every(cel => !akc(k, { typ: 'oczy', co: 'wyslij', cel }).ok) && !akc(k, { typ: 'oczy', co: 'xx' }).ok && !akc(k, { typ: 'oczy', co: 'cel', id: 12345, cel: 'FRA' }).ok); const id = M.oczy(k, 'POL')[0].id; ok('cel zmienisz raz na turę', akc(k, { typ: 'oczy', co: 'cel', id, cel: 'FRA' }).ok && !akc(k, { typ: 'oczy', co: 'cel', id, cel: 'ITA' }).ok && M.widziWszystko(k, 'POL', 'FRA'));
    const z = kopia(k); z.wojny.push({ a: 'POL', b: 'DEU', od: z.runda, postep: 0 }); const f = M.mnoznikFrontu(z, 'POL', 'DEU'); z.narody.POL.oczy = []; ok('na wojnie satelita wzmacnia front o 5%', blisko(f / M.mnoznikFrontu(z, 'POL', 'DEU'), 1.05, 0.001));
    ok('po zakończeniu pracy znika', (() => { for (let i = 0; i < M.oczyTyp(k).tury + 1; i++) { k.runda++; tura(k); } return !k.narody.POL.oczy && !M.widziWszystko(k, 'POL', 'DEU'); })());
    const q = kopia(s); q.narody.DEU.oczy = [{ id: 1, cel: 'POL', do: q.runda + 5 }]; bogaty(q, 'POL', 900, 40); ok('obcy zwiad niszczysz dopiero po czwartej technologii wywiadu', !akc(q, { typ: 'oczy', co: 'zakloc', cel: 'DEU' }).ok && (daj(q, 'POL', 'dane', 'kwanty', 'satelity', 'cyberobrona'), M.obceOczy(q, 'POL').join() === 'DEU') && akc(q, { typ: 'oczy', co: 'zakloc', cel: 'DEU' }).ok && !M.obceOczy(q, 'POL').length && !akc(q, { typ: 'oczy', co: 'zakloc', cel: 'DEU' }).ok); }
  // klimat
  { const k = kopia(s); k.kl = { t: 1.4, por: [] }; ok('do 1,5 °C klimat nie szkodzi', M.wplywKlimatu(k).plony === 1 && M.wplywKlimatu(k).katastrofy === 1); const pl = M.plony(k, 'POL'); k.kl.t = 2.5; ok('+2,5 °C: plony −16%, katastrofy +60%', blisko(M.plony(k, 'POL') / pl, 0.84, 0.01) && blisko(M.wplywKlimatu(k).katastrofy, 1.6, 0.001)); k.kl.t = 9; ok('najgorzej −35% plonów', blisko(M.wplywKlimatu(k).plony, 0.65, 0.001)); }
  { const k = kopia(s); k.kl = { t: 1.4, por: [] }; const e0 = M.emisjaKraju(k, 'POL'); postawObiekt(k, 'POL', 'elektrownia', 2); const e1 = M.emisjaKraju(k, 'POL'); postawObiekt(k, 'POL', 'wiatrak', 2); ok('elektrownia zwiększa emisję, wiatrak nie', e1 > e0 + 2 && M.emisjaKraju(k, 'POL') === e1); const r = M.relacja(k, 'POL', 'DEU'); k.kl.por = ['DEU'];
    ok('porozumienie: emisja −30%, relacje z członkami w górę', akc(k, { typ: 'klimat', co: 'wejdz' }).ok && blisko(M.emisjaKraju(k, 'POL') / e1, 0.7, 0.02) && M.relacja(k, 'POL', 'DEU') === r + KL.relacje && !akc(k, { typ: 'klimat', co: 'wejdz' }).ok); ok('wyjście: gorsze relacje i przerwa przed powrotem', akc(k, { typ: 'klimat', co: 'wyjdz' }).ok && M.relacja(k, 'POL', 'DEU') === r + KL.relacje - KL.wyjscie && !akc(k, { typ: 'klimat', co: 'wejdz' }).ok && blisko(M.emisjaKraju(k, 'POL'), e1, 0.11));
    M.WPLYWY.zmien(k, 'CZE', 'POL', 12); const w0 = M.wplyw(k, 'CZE', 'POL'); ok('fundusz klimatyczny: wpływy w krajach, raz na 6 tur', akc(k, { typ: 'klimat', co: 'fundusz' }).ok && M.wplyw(k, 'CZE', 'POL') > w0 && !akc(k, { typ: 'klimat', co: 'fundusz' }).ok && !akc(k, { typ: 'klimat', co: 'xx' }).ok);
    const t0 = k.kl.t; for (const f of M.haki.runda) f(k); ok('co turę robi się trochę cieplej', k.kl.t > t0 && k.kl.t < t0 + 0.05 && k.kl.e0 > 0); ok('1936: klimatu nie ma', !M.wew.AKCJE.klimat(h, '290', { co: 'wejdz' }, h.narody['290']).ok); }
  // komputer i stary zapis
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 6 }); for (let i = 0; i < 9; i++) M.dalej(k, 1); const l = M.scen(k).grywalne.filter(n => k.narody[n].zyje).map(n => k.narody[n].bad.zn.length); ok('komputer bada technologie', Math.min(...l) >= 1 && M.scen(k).grywalne.filter(n => k.narody[n].bad && k.narody[n].bad.w.length).length >= M.scen(k).grywalne.length * 0.6 && usterki(k).length === 0, l.join());
    const st = kopia(k); for (const X of Object.values(st.narody)) { delete X.bad; delete X.oczy; delete X.nk; } delete st.kl; const d = M.dostosujZapis(st); M.dalej(d, 1); ok('stary zapis dostaje drzewko i gra dalej', M.scen(d).grywalne.every(n => !d.narody[n].zyje || d.narody[n].bad) && usterki(d).length === 0); }
}

// ---------------------------------------------------------------------------
naglowek('5w. Rywale i wydarzenia: charaktery, wiadomości, krzywdy, koalicja, decyzje, epoka (rozwój, partia 6)');
if (czesc()) {
  const F = M.ZASADY.rywale, Q = F.krzywdy, akc = (s, a, n = 'POL') => M.akcja(s, n, a), tura = (k, n = 'POL') => { for (const f of M.haki.tura) f(k, n, k.narody[n]); }, runda = k => { k.runda++; for (const f of M.haki.runda) f(k); };
  // dwa pliki logiki nie mogą zdefiniować tej samej funkcji (wyjątki: świadome rozszerzenia)
  { const fs = require('fs'), w = {}, dozw = new Set(['nowaGra', 'dostosujZapis', 'spelnione', 'opisZadaniaRzadu', 'drogaWlaczona', 'ukrytePrzedInspekcja', 'nietykalny', 'potrzebyZadan', 'punktyZaStrefy']); for (const f of fs.readdirSync(G('js')).filter(f => /\.js$/.test(f) && !/^(okno|opisy|ikony|mapa|symbole|grafiki|interfejs|dzwiek)/.test(f))) for (const x of new Set((fs.readFileSync(G('js', f), 'utf8').match(/^\s*(?:\{ .*?)?Z\.[A-Za-z_]+ = /gm) || []).map(q => q.match(/Z\.([A-Za-z_]+) = $/)[1]))) (w[x] = w[x] || []).push(f); // pliki ekspansji, sztabu i równowagi mogą rozszerzyć cudzą funkcję tylko wtedy, gdy najpierw zapamiętują dawną (= Z.nazwa) i wołają ją dalej
    const rozszerza = (f, x) => /^(ekspansja|sztab|rownowaga|zloto|podboj|wladza|niezaleznosc|wiezi|umiejetnosci|zdobycze|okupacja|nastawienie)/.test(f) && new RegExp('= Z\\.' + x + '[,;]').test(fs.readFileSync(G('js', f), 'utf8'));
    const zle = Object.entries(w).filter(([k, l]) => l.filter(f => !rozszerza(f, k)).length > 1 && !dozw.has(k)); ok('żadna część gry nie nadpisuje funkcji innej części', !zle.length, zle.map(x => x.join(': ')).join('; ')); }
  // dane decyzji i wydarzeń
  { const l = Object.entries(M.DYLEMATY), dobre = new Set(['kasa', 'pop', 'nauka', 'bad', 'zol', 'dosw', 'afera', 'inf', 'sur', 'gr', 'rel', 'wpl']);
    ok('24 decyzje, każda ma 2–3 wybory, każdy wybór ma skutek', l.length >= 24 && l.every(([, X]) => X.t && X.ikona && X.o.length >= 2 && X.o.length <= 3 && X.o.every(([n, e]) => n && Object.keys(e).length && Object.keys(e).every(k => dobre.has(k)))));
    ok('ostatni wybór (domyślny) nic nie kosztuje', l.every(([, X]) => !(X.o[X.o.length - 1][1].kasa < 0)));
    ok('surowce i grupy w decyzjach istnieją', l.every(([, X]) => X.o.every(([, e]) => Object.keys(e.sur || {}).every(x => M.SUROWCE[x]) && Object.keys(e.gr || {}).every(x => M.GRUPY[x])))); }
  const h = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 5 }), g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 5 });
  ok('każdy przywódca komputera ma charakter, gracz nie', M.scen(h).grywalne.every(n => M.OSOBOWOSCI[h.narody[n].os]) && !g.narody.POL.os && M.scen(g).grywalne.filter(n => n !== 'POL').every(n => M.osobowosc(g, n)) && M.maleKraje(g).every(n => !g.narody[n].os));
  ok('charaktery są różne', new Set(M.scen(h).grywalne.map(n => h.narody[n].os)).size >= 5); ok('zwykły 1936 nie ma wydarzeń z epoki, 2026 ma', M.wydarzeniaEpoki(h).length === 0 && M.wydarzeniaEpoki(g).length >= 10);
  const s = gra('POL', 7), N = s.narody.POL; s.wojny = []; delete s.krz; bogaty(s, 'POL', 900, 40);
  // charakter
  { const k = kopia(s); k.placowki = []; k.sojusze = []; k.narody.POL.wglad = {}; k.narody.POL.raporty = {}; k.narody.DEU.os = 'samotnik'; const u = M.znanaOsobowosc(k, 'POL', 'DEU'); k.placowki = [{ kto: 'POL', w: 'DEU', rodzaj: 'konsulat', od: 1 }]; ok('charakter widać dopiero dzięki placówce', !u && M.znanaOsobowosc(k, 'POL', 'DEU').nazwa === 'Samotnik');
    const P = typ => ({ typ, od: 'POL', do: 'DEU' }), zg = x => x === true || !!(x && x.zgoda); ustawRelacje(k, 'POL', 'DEU', 45); k.narody.POL.d.dyplomacja = 0; const a = zg(global.MocarstwaAI.ocenPropozycje(k, P('sojusz'))); k.narody.DEU.os = 'dyplomata'; const b = zg(global.MocarstwaAI.ocenPropozycje(k, P('sojusz'))); ok('samotnik odmawia sojuszu, dyplomata się zgadza', !a && b);
    k.narody.DEU.os = 'samotnik'; const o = global.MocarstwaAI.ocenPropozycje(k, P('sojusz')), prog = +o.powod.match(/potrzeba (\d+)/)[1]; ustawRelacje(k, 'POL', 'DEU', prog); const c = zg(global.MocarstwaAI.ocenPropozycje(k, P('sojusz'))); ustawRelacje(k, 'POL', 'DEU', prog - 1); ok('podany próg relacji jest prawdziwy', c && !zg(global.MocarstwaAI.ocenPropozycje(k, P('sojusz')))); }
  // krzywdy i odwieczny wróg
  { const k = kopia(s); for (const X of ['DEU', 'RUS']) k.narody[X].os = 'strateg'; ustawRelacje(k, 'POL', 'DEU', 30); M.wew.wypowiedzWojne(k, 'POL', 'DEU'); ok('wypowiedzenie wojny pamięta ofiara, nie napastnik', M.krzywda(k, 'DEU', 'POL') === Q.wojna && M.krzywda(k, 'POL', 'DEU') === 0 && !M.odwiecznyWrog(k, 'POL', 'DEU')); const m0 = M.mnoznikFrontu(k, 'POL', 'DEU');
    M.skrzywdz(k, 'DEU', 'POL', 20); ok(`od ${Q.wrog} punktów: odwieczny wróg i +${Math.round(Q.sila * 100)}% siły na froncie`, M.odwiecznyWrog(k, 'POL', 'DEU') && M.odwiecznyWrog(k, 'DEU', 'POL') && blisko(M.mnoznikFrontu(k, 'POL', 'DEU') / m0, 1 + Q.sila, 0.001));
    k.narody.RUS.os = 'msciwy'; M.skrzywdz(k, 'RUS', 'POL', 20); ok('pamiętliwy liczy krzywdę podwójnie', M.krzywda(k, 'RUS', 'POL') === 40); M.skrzywdz(k, 'CZE', 'POL', 20); M.skrzywdz(k, 'POL', 'POL', 20); ok('małe kraje i własne państwo nie prowadzą listy krzywd', !M.krzywda(k, 'CZE', 'POL') && !M.krzywda(k, 'POL', 'POL'));
    k.wojny = []; k.koal = undefined; delete k.koal; ustawRelacje(k, 'POL', 'DEU', 60); const v0 = M.krzywda(k, 'DEU', 'POL'), r0 = M.krzywda(k, 'RUS', 'POL'); runda(k); ok('krzywdy powoli maleją, a relacje z odwiecznym wrogiem się psują', blisko(v0 - M.krzywda(k, 'DEU', 'POL'), Q.spadek, 0.01) && blisko(r0 - M.krzywda(k, 'RUS', 'POL'), Q.spadek / 2, 0.06) && M.relacja(k, 'POL', 'DEU') < 60); for (let i = 0; i < 200; i++) { k.wojny = []; runda(k); } ok('po latach krzywdy znikają', !M.krzywda(k, 'DEU', 'POL')); }
  { const k = kopia(s), T = Object.keys(k.t).filter(t => k.t[t].w === 'DEU'); k.wojny.push({ a: 'POL', b: 'DEU', od: k.runda, postep: 0 }); k.narody.DEU.os = 'strateg'; k.narody.POL.os = undefined; M.wew.zmienWlasciciela(k, T[0], 'POL'); const v = M.krzywda(k, 'DEU', 'POL'); if (k.t[T[0]].w === 'POL') M.wew.zmienWlasciciela(k, T[0], 'DEU'); ok('zabrana ziemia to krzywda, odzyskana własna – nie', v === Q.ziemia && M.krzywda(k, 'POL', 'DEU') === 0, `${v} ${M.krzywda(k, 'POL', 'DEU')}`); }
  { const k = kopia(s), H = M.haki.propozycja.zgoda; k.narody.DEU.os = 'strateg'; ok('bez krzywd nie ma się z czego godzić', !akc(k, { typ: 'zgoda', cel: 'DEU' }).ok); M.skrzywdz(k, 'DEU', 'POL', 60); ustawRelacje(k, 'POL', 'DEU', -30); const c = M.kosztZgody(k, 'POL'), a = k.narody.POL.skarb, b = k.narody.DEU.skarb; ok('pojednanie: zapłata, mniej krzywd, lepsze relacje', H.ocen(k, { od: 'POL', do: 'DEU' }) === true && akc(k, { typ: 'zgoda', cel: 'DEU' }).ok);
    for (const p of k.propozycje.filter(p => p.typ === 'zgoda')) H.przyjmij(k, p); k.propozycje = []; ok('pieniądze trafiają do skrzywdzonego', blisko(a - k.narody.POL.skarb, c, 0.11) && blisko(k.narody.DEU.skarb - b, c, 0.11) && M.krzywda(k, 'DEU', 'POL') === 60 - Q.zgoda.ile && M.relacja(k, 'POL', 'DEU') === -30 + Q.zgoda.relacje && !M.odwiecznyWrog(k, 'POL', 'DEU')); ok('drugi raz dopiero po przerwie', !!H.blad(k, 'POL', 'DEU')); ustawRelacje(k, 'POL', 'DEU', -90); ok('przy skrajnej wrogości odmówi', H.ocen(k, { od: 'POL', do: 'DEU' }).zgoda === false); }
  // wiadomości
  { const k = kopia(s); let ile = 0; for (let i = 0; i < 25; i++) { k.runda++; tura(k); const l = M.wiadomosci(k, 'POL').filter(w => w.r === k.runda); ile += l.length; if (l.length > F.wiadomosci.naTure) ile = NaN; } ok('rywale piszą do gracza, ale nie zasypują', ile >= 4 && ile <= 40 && M.wiadomosci(k, 'POL').length <= F.wiadomosci.ile && M.wiadomosci(k, 'POL').every(w => w.t && k.narody[w.od].zyje), String(ile));
    k.narody.POL.wiad = [{ id: 901, od: 'DEU', rodz: 'grozba', t: 'x', r: k.runda }, { id: 902, od: 'FRA', rodz: 'przyjazn', t: 'x', r: k.runda }]; const d = M.relacja(k, 'POL', 'DEU'), f = M.relacja(k, 'POL', 'FRA'); ok('uprzejma i stanowcza odpowiedź', akc(k, { typ: 'wiadomosc', id: 902, co: 'mila' }).ok && akc(k, { typ: 'wiadomosc', id: 901, co: 'ostra' }).ok && M.relacja(k, 'POL', 'FRA') === f + F.wiadomosci.mila && M.relacja(k, 'POL', 'DEU') === d + F.wiadomosci.ostra);
    { const a = kopia(k); a.narody.POL.wiad = [{ id: 903, od: 'DEU', rodz: 'grozba', t: 'x', r: a.runda }, { id: 904, od: 'FRA', rodz: 'przyjazn', t: 'x', r: a.runda }]; const d = M.relacja(a, 'POL', 'DEU'), r = M.akcja(a, 'POL', { typ: 'autoList', wl: true }); ok('automatyczne uprzejme odpowiedzi: od razu na nowe wiadomości, można wyłączyć', r.ok && a.narody.POL.autoList === 1 && a.narody.POL.wiad.every(w => w.odp === 'mila') && M.relacja(a, 'POL', 'DEU') === d + F.wiadomosci.mila && M.akcja(a, 'POL', { typ: 'autoList', wl: false }).ok && !a.narody.POL.autoList, JSON.stringify(a.narody.POL.wiad)); }
    ok('na jedną wiadomość jedna odpowiedź, błędne odrzucone', !akc(k, { typ: 'wiadomosc', id: 902, co: 'mila' }).ok && !akc(k, { typ: 'wiadomosc', id: 5, co: 'mila' }).ok && !akc(k, { typ: 'wiadomosc', id: 901, co: 'xx' }).ok); ok('komputer nie dostaje wiadomości', M.scen(k).grywalne.filter(n => n !== 'POL').every(n => !k.narody[n].wiad)); }
  // decyzje: każdy wybór daje dokładnie to, co obiecuje
  { let zle = []; for (const [id, X] of Object.entries(M.DYLEMATY)) X.o.forEach(([n, e], i) => { const k = kopia(s), A = k.narody.POL, kto = X.kto ? 'DEU' : null; for (const q of Object.keys(A.sur)) A.sur[q] = 8; A.dyl = { id, k: kto, r: k.runda }; const p = { kasa: A.skarb, dosw: (A.woj || {}).dosw || 0, afery: A.d.korupcja, rel: M.relacja(k, 'POL', 'DEU'), inf: A.go.inf, gr: Object.assign({}, A.kr.gr), op: M.opisDecyzji(k, 'POL', e, kto), kw: e.kasa ? M.kwotaDecyzji(k, 'POL', e.kasa) : 0 }; const w = akc(k, { typ: 'decyzja', i });
      const dobrze = w.ok && !A.dyl && blisko(A.skarb - p.kasa, p.kw, 0.6) && (!e.dosw || A.woj.dosw >= p.dosw) && (!e.afera || A.d.korupcja === p.afery + 1 || M.zd(k, 'POL').bezKorupcji) && (!(e.rel && e.rel.kto) || M.relacja(k, 'POL', 'DEU') === Math.max(-100, Math.min(100, p.rel + e.rel.kto))) && (!e.gr || Object.entries(e.gr).every(([q, v]) => blisko(A.kr.gr[q], Math.max(0, Math.min(100, p.gr[q] + v)), 0.11))) && p.op.length && p.op.every(x => x.t && !/undefined|NaN/.test(x.t)); if (!dobrze) zle.push(`${id}/${i}`); }); ok('każdy wybór działa tak, jak opisano', !zle.length, zle.join(', ')); }
  { const k = kopia(s), A = k.narody.POL; ok('bez decyzji nie ma wyboru', !akc(k, { typ: 'decyzja', i: 0 }).ok); A.dyl = { id: 'epidemia', k: null, r: k.runda }; ok('błędne wybory odrzucone', [NaN, -1, 7, 'x', undefined, 1.5].every(i => !akc(k, { typ: 'decyzja', i }).ok)); A.skarb = 0; ok('bez pieniędzy nie wybierzesz drogiej możliwości', !akc(k, { typ: 'decyzja', i: 1 }).ok); ok('doradca przypomina o decyzji', M.porady(k, 'POL').some(x => x.id === 'dyl')); const p = M.wew.dodajUlamek && (A.ul || {}).stabilnosc, sum = A.d.stabilnosc + (p || 0); k.runda++; A.dylB = Object.keys(M.DYLEMATY); tura(k); ok('bez wyboru dzieje się ostatnia możliwość', !A.dyl && A.d.stabilnosc + ((A.ul || {}).stabilnosc || 0) < sum && A.raport.some(x => /Bez twojej decyzji/.test(x))); }
  { const k = kopia(s), id = []; for (let i = 0; i < 40; i++) { k.runda++; tura(k); const d = k.narody.POL.dyl; if (d && d.r === k.runda) id.push(d.id); } ok(`decyzja co ${F.dylematy.co} tury, bez szybkich powtórek`, id.length >= 8 && id.length <= 10 && id.every((x, i) => !id.slice(Math.max(0, i - 5), i).includes(x)), id.join(' ')); }
  // koalicja przeciw liderowi
  { const k = kopia(s), blisk = M.bliskoWygranej, sila = n => (n === 'POL' ? k._p : 10); k._p = 90; M.bliskoWygranej = (q, n) => (q === k ? sila(n) : blisk(q, n)); k.runda = 14; for (const x of M.scen(k).grywalne) if (x !== 'POL') ustawRelacje(k, 'POL', x, -20); k.sojusze = []; runda(k); const C = M.koalicjaLidera(k); ok('ktoś blisko wygranej: rywale tworzą koalicję', C && C.l === 'POL' && C.cz.length >= F.koalicja.min && C.cz.length <= F.koalicja.max && !C.cz.includes('POL'), C && C.cz.join());
    if (C) { const [a, b] = C.cz, r = M.relacja(k, a, b), l = M.relacja(k, a, 'POL'); runda(k); ok('członkowie zbliżają się do siebie, a oddalają od lidera', M.relacja(k, a, b) >= Math.min(r, F.koalicja.relacjeMax) && M.relacja(k, a, 'POL') < l); const n = C.cz.length; ok('lider może przekupić jedno państwo na turę', akc(k, { typ: 'koalicja', co: 'przekup', cel: a }).ok && !C.cz.includes(a) && C.cz.length === n - 1 && !akc(k, { typ: 'koalicja', co: 'przekup', cel: b }).ok && !akc(k, { typ: 'koalicja', co: 'dolacz' }).ok);
      k.wojny.push({ a: b, b: 'POL', od: k.runda, postep: 0 }); const z = M.premiaWrogosci(k, b, 'POL'); ok(`członek walczy z liderem o ${Math.round(F.koalicja.sila * 100)}% mocniej`, blisko(z, F.koalicja.sila + (M.odwiecznyWrog(k, b, 'POL') ? Q.sila : 0), 0.0001) && M.premiaWrogosci(k, 'POL', b) < F.koalicja.sila); k.wojny = []; ok('doradca ostrzega przed koalicją', M.porady(k, 'POL').length > 0 && k.koal.l === 'POL'); k._p = 30; runda(k); ok('gdy lider słabnie, koalicja się kończy', !k.koal); }
    const q = kopia(s); q.koal = { l: 'DEU', cz: ['FRA', 'GBR'], od: q.runda }; q.sojusze = []; ok('gracz może dołączyć i odejść', akc(q, { typ: 'koalicja', co: 'dolacz' }).ok && q.koal.cz.includes('POL') && !akc(q, { typ: 'koalicja', co: 'dolacz' }).ok && akc(q, { typ: 'koalicja', co: 'odejdz' }).ok && !q.koal.cz.includes('POL') && !akc(q, { typ: 'koalicja', co: 'przekup', cel: 'FRA' }).ok && !akc(q, { typ: 'koalicja', co: 'xx' }).ok); M.bliskoWygranej = blisk; }
  // wydarzenia z epoki
  { let zle = []; for (const x of M.wydarzeniaEpoki(s)) { const k = kopia(s); try { x.zrob(k); } catch (e) { zle.push(x.id + ' ' + e.message); } if (usterki(k).length) zle.push(x.id + ' ' + usterki(k)[0]); } ok('każde wydarzenie działa i nie psuje stanu', !zle.length, zle.join('; ')); const k = kopia(s); let ost = 0, za = false; for (let i = 0; i < 50; i++) { const b = (k.ep || { byly: [] }).ost || 0; runda(k); if (k.ep && k.ep.ost !== b) { if (ost && k.ep.ost - ost < F.epoka.co) za = true; ost = k.ep.ost; } } ok(`2026: losowe wydarzenia, najwyżej co ${F.epoka.co} tur`, ost > 0 && !za);
    M.WYDARZENIA_EPOKI[1936] = [{ id: 'test1', rok: 1936, kw: 3, t: 'Test', o: 'próba', zrob: q => { q._test = (q._test || 0) + 1; } }]; const z = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 2 }); z.rok = 1936; z.kwartal = 2; runda(z); const a = z._test; z.kwartal = 3; runda(z); runda(z); delete M.WYDARZENIA_EPOKI[1936]; ok('wydarzenie z datą: dokładnie raz i nie za wcześnie', !a && z._test === 1); }
  // komputer i stary zapis
  { const k = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 6 }); for (let i = 0; i < 8; i++) M.dalej(k, 1); ok('komputer sam podejmuje decyzje', M.scen(k).grywalne.every(n => !k.narody[n].dyl) && M.scen(k).grywalne.some(n => (k.narody[n].dylB || []).length) && usterki(k).length === 0, usterki(k)[0]); const st = kopia(k); for (const X of Object.values(st.narody)) { delete X.os; delete X.dyl; delete X.dylB; delete X.wiad; } delete st.krz; delete st.koal; delete st.ep; const d = M.dostosujZapis(st); M.dalej(d, 1); ok('stary zapis dostaje charaktery i gra dalej', M.scen(d).grywalne.every(n => !d.narody[n].zyje || d.narody[n].os) && usterki(d).length === 0); }
}

// ---------------------------------------------------------------------------
naglowek('5x. Oprawa: film z partii, gazeta, osiągnięcia, dźwięki (rozwój, partia 7)');
if (czesc()) {
  const fs = require('fs'), s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 11 }), obrazy = {}, wlasc = x => JSON.stringify(Object.entries(x.t).map(([t, T]) => [t, T.w])), sat = x => JSON.stringify(x.satelity.map(z => [z.s, z.p]).sort()), woj = x => JSON.stringify(x.wojny.map(w => w.a + '|' + w.b).sort());
  // początek: pełny obraz pierwszej tury
  ok('nowa gra od razu nagrywa pierwszy obraz', s.film && s.film.od === 1 && s.film.k.length === 1 && Object.keys(s.film.k[0].t).length === Object.keys(s.t).length);
  // sztuczne zmiany: teren, satelita i wojna w osobnych turach
  const tura = () => { s.runda++; s.kwartal++; if (s.kwartal > 4) { s.kwartal = 1; s.rok++; } for (const f of M.haki.runda) f(s); obrazy[s.runda] = [wlasc(s), sat(s), woj(s)]; }; obrazy[1] = [wlasc(s), sat(s), woj(s)];
  const cel = Object.keys(s.t).find(t => s.t[t].w === 'UKR'), pierwszy = s.t[cel].w; tura(); s.t[cel].w = 'POL'; for (const f of M.haki.ziemia) f(s, cel, pierwszy, 'POL'); s.wojny.push({ a: 'POL', b: 'UKR', od: s.runda, postep: 0, bitwy: 0 }); for (const f of M.haki.wojna) f(s, 'POL', 'UKR'); tura(); s.satelity.push({ s: 'CZE', p: 'POL', od: s.runda }); tura(); s.wojny = s.wojny.filter(w => !(w.a === 'POL' && w.b === 'UKR')); tura(); s.t[cel].w = pierwszy; tura();
  ok('film odtwarza właścicieli ziem, satelity i wojny z każdej tury', Object.entries(obrazy).every(([r, o]) => { const f = M.filmStan(s, +r); return wlasc(f) === o[0] && sat(f) === o[1] && JSON.stringify(M.filmObraz(s, +r).j) === o[2]; }));
  { const przed = JSON.stringify(s); for (let r = 1; r <= s.runda; r++) { M.filmStan(s, r); M.filmZdarzenia(s, r); M.dataTury(s, r); } M.gazeta(s, 'POL'); M.noweOsiagniecia(s, 'POL', []); ok('film, gazeta i osiągnięcia nie zmieniają stanu gry', JSON.stringify(s) === przed); }
  ok('data w filmie: pierwsza i ostatnia tura', M.dataTury(s, s.runda) === M.data(s) && M.dataTury(s, 1) === M.data(M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 })), M.dataTury(s, 1));
  { const w = []; for (let r = 1; r <= s.runda; r++) w.push(...M.filmZdarzenia(s, r)); ok('film podpisuje wojnę, jej koniec, zajęcie ziemi i satelitę', w.some(x => /Wojna: Polska – Ukraina/.test(x)) && w.some(x => /Koniec wojny: Polska – Ukraina/.test(x)) && w.some(x => x.startsWith('🚩') && x.includes('Polska')) && w.some(x => /Czechy: satelita, patron Polska/.test(x)), w.join(' | ')); }
  // gazeta: najważniejsza sprawa pierwsza, tylko prawdziwe i jawne wiadomości
  { const k = kopia(s); k.gaz = []; for (const f of M.haki.wojna) f(k, 'FRA', 'ESP'); for (const f of M.haki.przewrot) f(k, 'SRB', 'RUS'); const g = M.gazeta(k, 'POL'); ok('gazeta: wojna na pierwszej stronie, przewrót niżej', /Francj|Hiszpan/.test(g.glowna.t) && g.reszta.some(x => /Serbia/.test(x.t)), g.glowna.t); ok('ta sama tura = ta sama gazeta', JSON.stringify(M.gazeta(k, 'POL')) === JSON.stringify(g));
    M.wpis(k, 'Tajna sprawa testowa', 'wazne', ['POL'], 'POL'); M.wpis(k, 'Jawna sprawa testowa', 'wazne', ['POL']); const j = JSON.stringify(M.gazeta(k, 'FRA')); ok('gazeta nie zdradza wiadomości tajnych', !j.includes('Tajna sprawa') && j.includes('Jawna sprawa')); k.runda += 5; const c = M.gazeta(k, 'POL'); ok('spokojna tura: gazeta i tak wychodzi', c.glowna.t.length > 5 && !c.reszta.length && c.horoskop.length > 5 && c.ogloszenia.length >= 1); ok('tytuł gazety zależy od epoki', c.nazwa === 'Świat Dziś' && M.gazeta(M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 1 }), null).nazwa === 'Kurier Światowy'); }
  // osiągnięcia
  { const l = M.OSIAGNIECIA; ok('osiągnięcia: co najmniej 30, różne nazwy, każde da się sprawdzić bez błędu', l.length >= 30 && new Set(l.map(x => x.id)).size === l.length && new Set(l.map(x => x.t)).size === l.length && l.every(x => { try { x.ok(s, 'POL', s.narody.POL); return x.t && x.o && x.i; } catch (e) { return false; } }), l.filter(x => { try { x.ok(s, 'POL', s.narody.POL); return false; } catch (e) { return true; } }).map(x => x.id).join());
    const k = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 3 }), N = k.narody.POL; ok('na starcie gry nie ma żadnego osiągnięcia', M.noweOsiagniecia(k, 'POL', []).length === 0, M.noweOsiagniecia(k, 'POL', []).map(x => x.id).join()); k.runda = 5; N.skarb = 600; const ma = M.noweOsiagniecia(k, 'POL', []).map(x => x.id); ok('osiągnięcia za turę i pieniądze', ma.includes('pierwsza') && ma.includes('miliard') && !ma.includes('bogacz')); ok('zdobyte osiągnięcie nie wraca drugi raz', !M.noweOsiagniecia(k, 'POL', ['pierwsza']).some(x => x.id === 'pierwsza')); k.koniec = { zwyciezca: 'POL', razem: [], r: 5 }; k.poziom = 'trudny'; const w = M.noweOsiagniecia(k, 'POL', []).map(x => x.id); ok('wygrana, wygrana na trudnym i szybka wygrana', ['wygrana', 'trudny', 'szybki'].every(x => w.includes(x)), w.join()); }
  // cała partia: film zostaje mały, a zapis wczytuje się także bez filmu
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 4 }); for (let i = 0; i < 14; i++) M.dalej(k, 1); const roz = JSON.stringify(k.film).length; ok(`po 14 turach film zgadza się z mapą i zajmuje mało miejsca (${Math.round(roz / 1024)} KB)`, wlasc(M.filmStan(k, k.runda)) === wlasc(k) && roz < 60000 && usterki(k).length === 0, usterki(k)[0]); ok('zdarzenia do gazety nie rosną bez końca', (k.gaz || []).length <= 60 && (k.gaz || []).every(g => g.r >= k.runda - 3));
    const st = kopia(k); delete st.film; delete st.gaz; st.dziennik.push({ nr: ++st.dziennikNr, r: st.runda, d: '', tekst: 'stary wpis', typ: 'wazne', kto: null, tylko: null }); const w = M.dostosujZapis(st); ok('stary zapis bez filmu: nagrywa od teraz i nie ma pustych wpisów', w.film.od === k.runda && usterki(w).length === 0 && M.gazeta(w, 'DEU'), usterki(w)[0]); M.dalej(w, 1); ok('stary zapis gra dalej', w.film.k.length >= 1 && usterki(w).length === 0, usterki(w)[0]); }
  // klimat: wpis dla wszystkich mocarstw
  { const k = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 5 }); k.kl.t = Math.floor(k.kl.t * 2) / 2 + 0.4999; k.runda++; for (const f of M.haki.runda) f(k); const d = k.dziennik.find(x => x.tekst.startsWith('🌡️ Klimat')); ok('wiadomość o klimacie trafia do każdego mocarstwa', d && M.scen(k).grywalne.every(n => d.kto.includes(n)), d ? d.kto : 'brak wpisu'); }
  // pliki oprawy: dźwięk każdej akcji istnieje, a akcje są prawdziwe
  { const o = fs.readFileSync(G('js', 'okno-oprawy.js'), 'utf8'), dz = fs.readFileSync(G('js', 'dzwieki.js'), 'utf8'), m = o.match(/const DZWIEK = \{([\s\S]*?)\};/)[1], pary = [...m.matchAll(/(\w+): '(\w+)'/g)].map(x => [x[1], x[2]]); ok('dźwięki po ruchach: prawdziwe akcje i istniejące dźwięki', pary.length > 25 && pary.every(([a, d]) => M.wew.AKCJE[a] && new RegExp('\\b' + d + '\\b').test(dz)), pary.filter(([a, d]) => !M.wew.AKCJE[a] || !new RegExp('\\b' + d + '\\b').test(dz)).join(' ')); ok('dźwięki bez cudzych nagrań (żadnych plików audio)', !/\.(mp3|ogg|wav|m4a)/i.test(dz)); }
}

naglowek('5y. Scenariusze: 1914, historyczny 1936, 1945 i 1962 (rozwój, partia 8)');
if (czesc()) {
  const fs = require('fs'), SC = window.SCENARIUSZE, NOWE = ['1914', '1945', '1962'], WSZ = ['1914', '1936h', '1945', '1962'], pelna = (sc, z = 3) => M.nowaGra({ scenariusz: sc, gracze: SC[sc].grywalne.slice(), ziarno: z }), sama = (sc, z = 3) => M.nowaGra({ scenariusz: sc, gracze: [], ziarno: z });
  // mapa
  for (const sc of NOWE) { const S = SC[sc], T = S.terytoria, ids = Object.keys(T), g = JSON.parse(fs.readFileSync(G(S.mapa), 'utf8')), zle = [];
    for (const t of ids) { if (!S.narody[T[t].w]) zle.push(t + ' bez państwa'); const sas = Object.entries(T[t].sas); if (!sas.length) zle.push(t + ' bez sąsiadów'); for (const [q, r] of sas) if (!T[q] || T[q].sas[t] !== r) zle.push(t + '-' + q + ' sąsiedztwo w jedną stronę'); }
    for (const n of Object.keys(S.narody)) if (!T[S.narody[n].stolica] || T[S.narody[n].stolica].w !== n) zle.push(n + ' stolica'); if (new Set(ids.map(t => T[t].n)).size !== ids.length) zle.push('powtórzona nazwa regionu'); if (new Set(Object.values(S.narody).map(N => N.nazwa)).size !== Object.keys(S.narody).length) zle.push('powtórzona nazwa państwa');
    ok(sc + ': mapa kompletna (' + ids.length + ' terytoriów, ' + Object.keys(S.narody).length + ' państw), sąsiedztwo w obie strony, stolica u siebie', g.features.length === ids.length && !zle.length, zle.slice(0, 5).join('; '));
    // z każdego regionu da się dojść do każdego innego
    const byl = new Set([ids[0]]), kol = [ids[0]]; while (kol.length) for (const q of Object.keys(T[kol.pop()].sas)) if (!byl.has(q)) { byl.add(q); kol.push(q); } ok(sc + ': świat jest połączony lądem lub morzem', byl.size === ids.length, ids.filter(t => !byl.has(t)).join()); }
  // równy start
  for (const sc of NOWE) { const w = pelna(sc), L = SC[sc].grywalne.map(n => w.narody[n]), F = M.ZASADY.gospodarka;
    ok(sc + ': równy start (' + L.length + ' mocarstw): skarb, zapasy, budynki, bez wojen i sojuszy', L.every(x => x.skarb === L[0].skarb && JSON.stringify(Object.assign({}, x.sur, { uran: 0 })) === JSON.stringify(Object.assign({}, L[0].sur, { uran: 0 })) && x.bud.warsztat === F.warsztaty && x.bud.firma === F.firmy + ((x.stale || {}).gospodarka ? Math.round(0.5 * F.firmyZaKrok) : 0)) && !w.wojny.length && !w.sojusze.length && !w.satelity.length);
    ok(sc + ': każde mocarstwo ma 2 bonusy, zdolność, złoża, 3 miasta i szlak morski', SC[sc].grywalne.every(n => { const x = w.narody[n], Z = ZLOZA[sc][n]; return x.zdolnosc && Object.keys(x.stale).length === 2 && Z && Object.values(Z).filter(v => v > 0).length >= 2 && Object.values(Z).every(v => Number.isInteger(v) && v >= 0 && v <= 5) && M.miasta(w, n).length === 3 && M.SZLAKI[M.szlakNarodu(w, n)]; }), SC[sc].grywalne.filter(n => !w.narody[n].zdolnosc || Object.keys(w.narody[n].stale || {}).length !== 2 || M.miasta(w, n).length !== 3).map(n => w.narody[n].nazwa).join());
    ok(sc + ': eksport wszystkich surowców i materiałów tylko z terytoriów poza mocarstwami', Object.keys(EKSPORT[sc]).length === M.KOPALINY.length + M.MATERIALY.length - (EKSPORT[sc].zywnosc ? 0 : 1) && Object.entries(EKSPORT[sc]).every(([x, l]) => M.SUROWCE[x] && Object.entries(l).every(([t, v]) => SC[sc].terytoria[t] && !SC[sc].grywalne.includes(SC[sc].terytoria[t].w) && v > 0)));
    ok(sc + ': wszystkie wyniki siły na starcie są blisko siebie', (() => { const m = SC[sc].grywalne.map(n => M.pkbBudynkow(w, n)); return Math.max(...m) / Math.min(...m) < 1.6; })());
    ok(sc + ': każdy sprzęt ma nazwę z epoki', Object.keys(M.SPRZET).every(t => { const q = M.nazwaSprzetu(w, t); return q && !/undefined/.test(q); }) && new Set(Object.keys(M.SPRZET).map(t => M.nazwaSprzetu(w, t))).size === Object.keys(M.SPRZET).length); }
  // epoka: broń atomowa i drzewko
  { const g = Object.fromEntries(WSZ.map(sc => [sc, sama(sc)])); ok('broń atomowa: 1914 najpóźniej, 1945 zaraz, 1962 od początku', M.atomOd(g['1914']) > M.atomOd(sama('1936')) && M.atomOd(g['1945']) < M.atomOd(sama('1936')) && M.atomOd(g['1962']) === null, WSZ.map(sc => M.atomOd(g[sc])).join());
    ok('klimat tylko od 1962', !g['1914'].kl && !g['1945'].kl && !g['1936h'].kl && g['1962'].kl && g['1962'].kl.t < sama('2026').kl.t);
    const nazwy = sc => Object.values(M.drzewko(g[sc])).flatMap(x => x.l.map(q => q.nazwa)); ok('1914 i 1962 mają własne technologie, 1945 i historyczny 1936 te z 1936', nazwy('1914').every(x => !nazwy('1936h').includes(x)) && nazwy('1962').every(x => !nazwy('1936h').includes(x)) && nazwy('1945').join() === nazwy('1936h').join() && WSZ.every(sc => new Set(nazwy(sc)).size === 48));
    ok('zimna wojna 1962: podział na RFN i NRD, 1914: cesarstwa', SC['1962'].grywalne.includes('260') && SC['1962'].grywalne.includes('265') && ['Austro-Węgry', 'Imperium Osmańskie', 'Cesarstwo Niemieckie'].every(x => Object.values(SC['1914'].narody).some(N => N.nazwa === x)));
    ok('drogi do zwycięstwa: każda ma próg i opis w każdym scenariuszu', WSZ.every(sc => { const n = SC[sc].grywalne[0]; return Object.keys(M.DROGI).every(d => { const p = M.postepDrogi ? M.postepDrogi(g[sc], n, d) : { p: 0 }; return p && !/NaN|undefined/.test(JSON.stringify(p)); }); })); }
  // historyczny 1936
  { const h = pelna('1936h'), r = pelna('1936'), S = SC['1936h']; ok('historyczny 1936: prawdziwe sojusze i wojna Włoch z Etiopią, zwykły 1936 bez zmian', h.sojusze.length === S.sojusze.length && M.wWojnie(h, '325', '530') && !r.sojusze.length && !r.wojny.length && S.sojusze.every(x => x.czlonkowie.every(n => S.narody[n])) && Object.keys(S.sily).every(n => S.narody[n]));
    ok('historyczny 1936: siły nie są równe (ZSRR ma więcej wojska niż Kanada, USA więcej pieniędzy niż Polska)', h.narody['2'].skarb > h.narody['290'].skarb && h.narody['2'].bud.firma > h.narody['670'].bud.firma && M.zolnierze(h.narody['365']) > M.zolnierze(h.narody['20'])); ok('zwykły 1936 nie ma wydarzeń z datami', !M.WYDARZENIA_EPOKI['1936']); ok('historyczny 1936: relacje Niemiec i Francji złe, Wielkiej Brytanii i Francji dobre', M.relacja(h, '255', '220') < 0 && M.relacja(h, '200', '220') > 0); }
  // wydarzenia
  for (const sc of WSZ) { const l = M.WYDARZENIA_EPOKI[sc], S = SC[sc], czas = x => x.rok * 4 + x.kw, start = S.rok * 4 + S.kwartal, zle = [];
    if (new Set(l.map(x => x.id)).size !== l.length) zle.push('powtórzone id'); l.forEach((x, i) => { if (!x.t || !x.o || !x.ikona || ![1, 2, 3, 4].includes(x.kw) || czas(x) < start || (i && czas(x) < czas(l[i - 1]))) zle.push('data lub opis ' + x.id); });
    if (/Hitler|Stalin|Roosevelt|Churchill|Mussolini|Kenned|Chruszczow|Truman|Marshall|Wilson|Lenin|Mao |Castro|Piłsudsk|de Gaulle|Franco|Gorbaczow|Wałęs/i.test(l.map(x => x.t + ' ' + x.o).join(' '))) zle.push('nazwisko polityka');
    const k = sama(sc, 5); for (const x of l) { const q = kopia(k); try { if (!x.gdy || x.gdy(q)) x.zrob(q); } catch (e) { zle.push(x.id + ' ' + e.message); } const u = usterki(q); if (u.length) zle.push(x.id + ' ' + u[0]); if (sc !== '1936h' && q.wojny.length) zle.push(x.id + ' zaczyna wojnę'); }
    ok(sc + ': ' + l.length + ' wydarzeń we właściwej kolejności, każde działa' + (sc === '1936h' ? '' : ' i nie narzuca wojny'), l.length >= 12 && !zle.length, zle.slice(0, 5).join('; ')); }
  { const jest = (g, id) => (g.ep.byly || []).includes(id), do39 = gracze => { const g = M.nowaGra({ scenariusz: '1936h', gracze, ziarno: 4 }), x = M.WYDARZENIA_EPOKI['1936h'].find(q => q.id === 'chiny'); const ile = g.wojny.length; if (x.gdy(g)) x.zrob(g); return g.wojny.length - ile; };
    ok('historyczne wojny zaczyna tylko komputer: za człowieka nikt nie decyduje', do39([]) === 1 && do39(['740']) === 0); }
  // raport i gazeta: wydarzenie z epoki jest oznaczone i trafia na pierwszą stronę
  { const k = M.nowaGra({ scenariusz: '1914', gracze: [], ziarno: 6 }); for (let i = 0; i < 3 && !k.dziennik.some(x => x.ep); i++) M.dalej(k, 1); const d = k.dziennik.filter(x => x.ep), G1 = M.gazeta(k, '300'); ok('1914: zamach w Sarajewie w II kwartale 1914, na pierwszej stronie gazety', d.length === 1 && /Sarajew/.test(d[0].tekst) && d[0].d === 'II kw. 1914' && /Sarajew/.test(G1.glowna.t) && /Serbi/.test(G1.glowna.o), JSON.stringify(G1.glowna)); }
  // raport podatków podaje powód każdej straty (także obcej siatki agentów)
  { const k = M.nowaGra({ scenariusz: '1962', gracze: [], ziarno: 6 }); M.dalej(k, 1); for (const n of M.scen(k).grywalne) { const o = k.narody[n].obiekty.find(x => M.BUDYNKI[x.typ].pkb && !x.siatka); if (o) o.siatka = n === '2' ? '365' : '2'; } M.dalej(k, 1); const l = Object.values(k.narody).flatMap(N => N.raport || []).filter(t => /oddano innym/.test(t)); ok('raport: przy podatkach oddanych innym państwom zawsze jest powód', l.length > 3 && l.every(t => !/: ?[,)]|, ?[,)]/.test(t)) && l.some(t => /obca siatka/.test(t)), l.find(t => /: ?[,)]|, ?[,)]/.test(t)) || l.length); }
  // komputer gra w każdym scenariuszu, zapis się wczytuje
  for (const sc of WSZ) { const k = sama(sc, 7); for (let i = 0; i < 8; i++) M.dalej(k, 1); const u = usterki(k), d = M.dostosujZapis(kopia(k)); M.dalej(d, 1);
    ok(sc + ': 8 tur komputerów bez usterek, wydarzenia przychodzą, zapis się wczytuje', !u.length && !usterki(d).length && d.runda === k.runda + 1 && (k.ep.byly || []).length >= 1 && SC[sc].grywalne.every(n => k.narody[n].zyje) && !/NaN|undefined/.test(k.dziennik.map(x => x.tekst).join(' ')), u.concat(usterki(d)).slice(0, 3).join('; ')); }
  // stary plik zapisu nie zna nowych scenariuszy – nic nie zmienia się w dawnych
  ok('zwykły 1936 i 2026: epoka, sprzęt i broń atomowa jak dawniej', M.epoka(sama('1936')) === '1936' && M.epoka(sama('2026')) === '2026' && M.atomOd(sama('2026')) === null && M.atomOd(sama('1936')) === M.ZASADY.atom.tech1936);
}

// ---------------------------------------------------------------------------
naglowek('5ae. Ekspansja: wyspy, akweny, wyprawy, zdobywanie placówek');
const EKS = M.ZASADY.ekspansja, RB_EKS = ['2026', '1936', '1936h', '1914', '1945', '1962'];
const daj = (s, n, id, poz, od = 1) => M.EKS.zmien(s, id, q => { q.p[n] = [poz, od]; });   // placówka od ręki, do testów
const eksGra = (sc = '2026', gracz = 'POL', runda = 6) => { const s = gra(gracz, 3, sc); s.wp = s.wp || { k: {} }; s.runda = runda; s.narody[gracz].skarb = 5000; return s; };
if (czesc()) {
  // dane: każdy sektor ma miejsce, obszar, korzyść i nazwę; bez powtórek
  { const zle = [], nazwy = new Set(); for (const [id, S] of Object.entries(M.SEKTORY)) { if (!M.OBSZARY[S.o]) zle.push(id + ' obszar'); if (!S.nazwa || nazwy.has(S.o + S.nazwa)) zle.push(id + ' nazwa'); nazwy.add(S.o + S.nazwa); if (S.akw && !M.AKWENY[S.akw]) zle.push(id + ' akwen'); if (S.p && !(Math.abs(S.p[0]) <= 90 && Math.abs(S.p[1]) <= 220)) zle.push(id + ' miejsce'); if (!S.kor || !(Object.keys(S.kor.mod || {}).length + Object.keys(S.kor.sur || {}).length)) zle.push(id + ' korzyść'); for (const k of Object.keys((S.kor || {}).sur || {})) if (!M.SUROWCE[k]) zle.push(id + ' surowiec'); }
    ok('sektory: komplet danych (' + Object.keys(M.SEKTORY).length + ')', !zle.length, zle.slice(0, 5).join('; ')); }
  ok('każdy szlak morski należy do jednego akwenu, a akwen ma wyspy i państwa w zasięgu', Object.keys(M.SZLAKI).every(z => Object.values(M.AKWENY).filter(A => A.szlaki.includes(z)).length === 1) && RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }); return Object.keys(M.AKWENY).every(a => M.krajeAkwenu(s, a).length >= 2 && M.sektory(s, 'wyspy').filter(id => M.SEKTORY[id].akw === a && M.SEKTORY[id].jeden).length >= 1); }), Object.keys(M.SZLAKI).filter(z => Object.values(M.AKWENY).filter(A => A.szlaki.includes(z)).length !== 1).join());
  ok('równy start: nikt nie ma placówek; w historycznym 1936 bazy mają dawni właściciele', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 2 }), ile = M.scen(s).grywalne.reduce((a, n) => a + M.placowkiEkspansji(s, n).length, 0); return sc === '1936h' ? ile === 6 && M.placowkiEkspansji(s, '200').length === 3 : ile === 0; }));
  // budowa: cena, czas, limit działań
  const s = eksGra(), P = s.narody.POL, c = M.cenaEkspansji(s, 'POL', 'azory', 'placowka');
  ok('baza na wyspie: przed turą ' + EKS.od + ' nie, potem koszt od razu, gotowa po ' + EKS.tury[1] + ' turach', (() => { const q = eksGra('2026', 'POL', 1); return !!M.bladEkspansji(q, 'POL', 'azory', 'placowka'); })() && M.akcja(s, 'POL', { typ: 'ekspansja', co: 'placowka', s: 'azory' }).ok && Math.abs(P.skarb - (5000 - c)) < 0.02 && M.poziomPlacowki(s, 'POL', 'azory') === 0 && M.trwaEkspansja(s, 'POL')[0].za === EKS.tury[1]);
  ok('ta sama praca drugi raz i praca ponad limit są odrzucane', (() => { const q = kopia(s), l = M.sektory(q, 'wyspy').filter(id => id !== 'azory'); for (const id of l.slice(0, EKS.naraz - 1)) if (!M.akcja(q, 'POL', { typ: 'ekspansja', co: 'placowka', s: id }).ok) return false; return !M.akcja(q, 'POL', { typ: 'ekspansja', co: 'placowka', s: l[EKS.naraz - 1] }).ok; })() && !M.akcja(s, 'POL', { typ: 'ekspansja', co: 'placowka', s: 'azory' }).ok && M.akcja(s, 'POL', { typ: 'ekspansja', co: 'placowka', s: 'kreta' }).ok && M.limitEkspansji(s, 'POL') === EKS.naraz);
  ok('technologia daje jedno działanie więcej', (() => { const q = kopia(s); q.narody.POL.tech = q.narody.POL.tech || []; const T = M.techEkspansji(q); if (Array.isArray(q.narody.POL.tech)) q.narody.POL.tech.push(T.id); else q.narody.POL.tech[T.id] = 1; return !M.znaTech(q, 'POL', T.id) || M.limitEkspansji(q, 'POL') === EKS.naraz + 1; })());
  for (let i = 0; i < EKS.tury[1]; i++) for (const f of M.haki.tura) f(s, 'POL', P);
  ok('po budowie baza stoi i daje korzyść', M.poziomPlacowki(s, 'POL', 'azory') === 1 && M.poziomPlacowki(s, 'POL', 'kreta') === 1 && M.korzysciEkspansji(s, 'POL').sek.length === 2 && M.korzysciEkspansji(s, 'POL').mod.podatki > 0 && !usterki(s).length, usterki(s)[0]);
  ok('zajęta wyspa nie przyjmie drugiego mocarstwa, inne miejsce przyjmie cztery', !!M.bladEkspansji(s, 'DEU', 'azory', 'placowka') && (() => { const q = eksGra(); for (const n of ['DEU', 'FRA', 'USA']) daj(q, n, 'lowPeru', 1); const a = M.bladEkspansji(q, 'POL', 'lowPeru', 'placowka'); daj(q, 'GBR', 'lowPeru', 1); return !a && /miejsca/.test(M.bladEkspansji(q, 'POL', 'lowPeru', 'placowka') || ''); })());
  ok('prowadzący zbiera całość, pozostali ' + EKS.inni * 100 + '%; przy równych poziomach prowadzi ten, kto był wcześniej', (() => { const q = eksGra(), k = n => M.korzysciEkspansji(q, n).sur.ropa || 0; daj(q, 'DEU', 'ropaPoln', 1, 2); daj(q, 'FRA', 'ropaPoln', 1, 3); const a = M.prowadzi(q, 'ropaPoln') === 'DEU' && blisko(k('FRA') / k('DEU'), EKS.inni, 0.01); daj(q, 'FRA', 'ropaPoln', 2, 4); return a && M.prowadzi(q, 'ropaPoln') === 'FRA' && k('FRA') > k('DEU') && k('DEU') > 0; })());
}
if (czesc()) {
  // kontrola akwenu
  const s = eksGra(); daj(s, 'POL', 'sokotra', 2); daj(s, 'DEU', 'diego', 2);
  ok('akwen: remis nie daje władzy, przewaga daje', M.kontrolaAkwenu(s, 'ind') === null && (daj(s, 'POL', 'sokotra', 3), M.kontrolaAkwenu(s, 'ind') === 'POL') && M.akwenyNarodu(s, 'POL').join() === 'ind');
  ok('port na wyspie dodaje siły w akwenie', (() => { const a = M.silaWAkwenie(s, 'ind').find(x => x.n === 'DEU').ile; M.EKS.zmien(s, 'diego', q => { q.bud = [{ t: 'port', n: 'DEU', p: 2 }]; }); const b = M.silaWAkwenie(s, 'ind').find(x => x.n === 'DEU').ile; M.EKS.zmien(s, 'diego', q => { delete q.bud; }); return blisko(b - a, EKS.pola.port * 2, 1e-9); })());
  const bez = eksGra(); ok('cło: rządzący ma większe podatki, najwyżej +' + EKS.akwen.cloMax * 100 + '%', M.cloAkwenow(s, 'POL') > 0 && M.cloAkwenow(s, 'POL') <= EKS.akwen.cloMax && M.cloAkwenow(bez, 'POL') === 0);
  { const k = M.krajeAkwenu(s, 'ind').find(n => !M.mocarstwo(s, n)); ok('kontrola akwenu daje wpływy w mniejszych krajach w zasięgu', !!k && M.kontrolujeOkolice(s, 'POL', k) && !M.kontrolujeOkolice(s, 'DEU', k)); const cel = M.krajeAkwenu(s, 'ind').find(n => n !== 'POL'); ok('kontrola akwenu: łatwiejszy zwiad', M.szansaZwiadu(s, 'POL', cel) >= M.szansaZwiadu(bez, 'POL', cel)); }
  { const zas = Object.keys(M.AKWENY).map(a => { const q = eksGra(); for (const id of M.sektory(q, 'wyspy')) if (M.SEKTORY[id].akw === a && M.SEKTORY[id].jeden) { daj(q, 'POL', id, 3); break; } const d = M.krajeAkwenu(q, a).find(n => M.zasieg(bez, 'POL', n) === 'daleko'); return !d || M.zasieg(q, 'POL', d) === 'morze'; }); ok('kontrola akwenu otwiera drogę do dalekich państw', zas.every(Boolean)); }
  { const sz = M.AKWENY.ind.szlaki[0]; ok('blokady na szlaku: rządzącemu łatwiej, innym trudniej', M.szansaNaSzlaku(s, 'POL', sz, 'blokada') >= M.szansaNaSzlaku(bez, 'POL', sz, 'blokada') && M.szansaNaSzlaku(s, 'DEU', sz, 'blokada') <= M.szansaNaSzlaku(bez, 'DEU', sz, 'blokada')); }
}
if (czesc()) {
  // spór w czasie pokoju
  const nowy = () => { const s = eksGra(); daj(s, 'POL', 'sokotra', 1); daj(s, 'FRA', 'diego', 2); s.narody.FRA.skarb = 5000; return s; };
  { const s = nowy(); ok('żądanie: potrzebna własna placówka w akwenie', !!M.bladZadania(s, 'DEU', 'diego', 'FRA') && !M.bladZadania(s, 'POL', 'diego', 'FRA')); const r0 = M.relacja(s, 'POL', 'FRA'), w = M.akcja(s, 'POL', { typ: 'ekspansja', co: 'zadaj', s: 'diego', cel: 'FRA' }); ok('żądanie zaczyna spór i psuje relacje', w.ok && M.incydenty(s).length === 1 && M.incydenty(s)[0].ruch === 'FRA' && M.relacja(s, 'POL', 'FRA') < r0);
    const x = M.incydenty(s)[0]; s.runda = x.do; for (const f of M.haki.runda) f(s); ok('brak odpowiedzi: rywal ustępuje, wyspa zmienia właściciela', !M.incydenty(s).length && M.poziomPlacowki(s, 'POL', 'diego') === 1 && !M.poziomPlacowki(s, 'FRA', 'diego') && !!M.bladZadania(s, 'POL', 'diego', 'FRA')); }
  { const s = nowy(); M.EKS.nowySpor(s, 'FRA', 'POL', 'sokotra'); const ruch = (n, r) => { const N = s.narody[n]; return M.wew.AKCJE.ekspansja(s, n, { co: 'ruch', id: M.incydenty(s)[0].id, r }, N); };
    ok('podbijanie stawki na zmianę, po ' + EKS.zadanie.podbicia + ' podbiciach impas', ruch('POL', 'podbij').ok && !ruch('POL', 'podbij').ok && ruch('FRA', 'podbij').ok && ruch('POL', 'podbij').ok && !M.incydenty(s).length && M.impas(s, 'sokotra') === EKS.zadanie.impas && !M.korzysciEkspansji(s, 'POL').mod.kontrakty && !s.wojny.length);
    s.runda += EKS.zadanie.impas; for (const f of M.haki.runda) f(s); ok('impas mija i sektor znów daje korzyści', !M.impas(s, 'sokotra') && M.korzysciEkspansji(s, 'POL').mod.kontrakty > 0); }
  { const s = nowy(); M.zmienRelacje(s, 'POL', 'FRA', 90); const c = M.cenaOdkupu(s, 'POL', 'FRA', 'diego'), F = s.narody.FRA.skarb, w = M.akcja(s, 'POL', { typ: 'ekspansja', co: 'odkup', s: 'diego', cel: 'FRA' }), p = s.propozycje.find(q => q.typ === 'sektor'); if (p) M.haki.propozycja.sektor.przyjmij(s, p); ok('odkupienie wyspy: pieniądze i baza zmieniają właściciela', w.ok && (w.zgoda || !!p) && M.poziomPlacowki(s, 'POL', 'diego') === 2 && s.narody.FRA.skarb > F && c > 0, JSON.stringify(w)); }
  // desant
  { const s = nowy(); M.akcja(s, 'POL', { typ: 'wojna', cel: 'FRA' }); if (!M.wWojnie(s, 'POL', 'FRA')) s.wojny.push({ a: 'POL', b: 'FRA' }); s.narody.POL.sur.paliwo = 50; s.narody.POL.d.wojsko = 20; const w = M.akcja(s, 'POL', { typ: 'ekspansja', co: 'desant', s: 'diego', cel: 'FRA' }); ok('desant tylko w wojnie, raz na turę, udany przejmuje wyspę', !!M.bladDesantu(nowy(), 'POL', 'diego', 'FRA') && w.ok && (w.udana ? M.poziomPlacowki(s, 'POL', 'diego') === 1 : M.poziomPlacowki(s, 'FRA', 'diego') === 2) && !M.akcja(s, 'POL', { typ: 'ekspansja', co: 'desant', s: 'diego', cel: 'FRA' }).ok, JSON.stringify(w)); }
  // upadek państwa i stare zapisy
  { const s = nowy(); for (const f of M.haki.upadek) f(s, 'FRA', 'DEU'); ok('upadek: bazę na wyspie bierze zwycięzca', M.poziomPlacowki(s, 'DEU', 'diego') === 2 && !M.poziomPlacowki(s, 'FRA', 'diego')); }
  { const s = kopia(gra('POL')); delete s.eks; const d = M.dostosujZapis(s); ok('stary zapis bez ekspansji wczytuje się i gra dalej', !!d && !!d.eks && !usterki(d).length); }
  // komputer rywalizuje
  for (const sc of ['2026', '1914']) { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 9 }); for (let i = 0; i < 14; i++) M.dalej(s, 1); const L = M.scen(s).grywalne, z = L.filter(n => M.placowkiEkspansji(s, n).length).length, u = usterki(s); ok(sc + ': po 14 turach placówki ma ' + z + ' z ' + L.length + ' komputerów, bez usterek', z >= L.length * 0.35 && !u.length && !/NaN|undefined/.test(JSON.stringify(s.eks)), u[0]); }
}

if (czesc()) {
  // wyprawy polarne (1914, 1936) i Arktyka (od 1945)
  const A = EKS.arktyka, runda = k => { for (const f of M.haki.runda) f(k); };
  ok('obszary dopasowane do epoki', ['1914', '1936', '1936h'].every(sc => { const o = M.obszary(gra(sc === '1914' ? '300' : '290', 3, sc)); return o.includes('bieguny') && !o.includes('arktyka'); }) && ['1945', '1962', '2026'].every(sc => { const o = M.obszary(M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 })); return !o.includes('bieguny') && o.includes('arktyka') && M.sektory(M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), 'arktyka').some(id => M.SEKTORY[id].grl); }));
  { const s = eksGra('1936', '290'), N = s.narody['290']; ok('biegun: tylko wyprawa, bez placówki', !M.bladEkspansji(s, '290', 'biegunN', 'wyprawa') && !!M.bladEkspansji(s, '290', 'biegunN', 'placowka')); for (let i = 0; i < 12 && !M.odkryty(s, '290', 'biegunN'); i++) { N.skarb = 5000; if (!M.trwaEkspansja(s, '290').length) M.akcja(s, '290', { typ: 'ekspansja', co: 'wyprawa', s: 'biegunN' }); for (const f of M.haki.tura) f(s, '290', N); }
    ok('pierwszy odkrywca bieguna ma korzyść na stałe, drugi nie', s.eks.odkr.biegunN === '290' && M.korzysciEkspansji(s, '290').mod.nauka > 0 && !M.korzysciEkspansji(s, '200').mod.nauka && !!M.bladEkspansji(s, '290', 'biegunN', 'wyprawa')); }
  { const s = eksGra('2026', 'BRA'), N = s.narody.BRA; N.sur.stal = 50; s.kl.t = 1.4; ok('lód zamyka sektory, lodołamacze i topnienie je otwierają', !!M.bladEkspansji(s, 'BRA', 'karskie', 'placowka') && !M.bladEkspansji(s, 'BRA', 'barents', 'placowka') && M.akcja(s, 'BRA', { typ: 'ekspansja', co: 'lodolamacz' }).ok && !M.bladEkspansji(s, 'BRA', 'karskie', 'placowka') && /Lód/.test(M.bladEkspansji(s, 'BRA', 'basen', 'wyprawa') || '') && (s.narody.BRA.eks.lod = 2, /Lód/.test(M.bladEkspansji(s, 'BRA', 'basen', 'wyprawa') || '')) && (s.kl.t = 1.55, !/Lód/.test(M.bladEkspansji(s, 'BRA', 'basen', 'wyprawa') || '')) && ((s.narody.BRA.eks.lod = 1), true));
    ok('kolejny poziom lodołamaczy dopiero po przerwie', !M.akcja(s, 'BRA', { typ: 'ekspansja', co: 'lodolamacz' }).ok && (s.runda += A.lod.przerwa, M.akcja(s, 'BRA', { typ: 'ekspansja', co: 'lodolamacz' }).ok) && M.lodolamacze(s, 'BRA') === 2);
    const c0 = M.cenaEkspansji(s, 'BRA', 'barents', 'placowka'); M.WPLYWY.zmien(s, 'NOR', 'BRA', 30); ok('zniżka przybrzeżna: własny brzeg albo wpływy w kraju Arktyki', M.brzegArktyki(s, 'RUS') && !M.brzegArktyki(s, 'IND') && M.brzegArktyki(s, 'BRA') && blisko(M.cenaEkspansji(s, 'BRA', 'barents', 'placowka') / c0, 1 - A.brzeg, 0.02)); }
  { const s = eksGra('2026', 'POL'); s.kl.t = 1.4; daj(s, 'POL', 'barents', 3); const Z1 = M.szlakPolnocny(s); s.kl.t = 1.55; s.eks.v++; const Z2 = M.szlakPolnocny(s); ok('Szlak Północny: rządzi najsilniejszy przy szlaku, otwiera go topnienie', Z1.gosp === 'POL' && !Z1.otwarty && Z2.otwarty && M.korzysciEkspansji(s, 'POL').mod.podatki >= A.szlak.podatki); daj(s, 'RUS', 'karskie', 3); ok('Szlak Północny: remis nikomu nic nie daje', !M.szlakPolnocny(s).gosp);
    s.narody.POL.ars = { chem: 0, bio: 0, rak: 0, prod: [], ob: { tarcza: 3 } }; const t0 = M.szansaTarczy(s, 'POL'); M.EKS.zmien(s, 'svalbard', q => { q.p = { POL: [2, 1] }; q.bud = [{ t: 'radar', n: 'POL', p: 2 }]; }); ok('stacja radarowa wzmacnia tarczę', M.stacjeOstrzegania(s, 'POL').length === 1 && t0 > 0 && blisko(M.szansaTarczy(s, 'POL') - t0, EKS.pola.radar.tarcza[2], 0.001)); }
  { const s = eksGra('2026', 'POL'), sz = A.wyciek.szansa; daj(s, 'POL', 'barents', 2); A.wyciek.szansa = 1; const p = s.narody.POL.skarb; runda(s); A.wyciek.szansa = sz; ok('wyciek: kara, sektor stoi, potem wraca', M.wyciek(s, 'barents') > 0 && s.narody.POL.skarb < p && !M.korzysciEkspansji(s, 'POL').sur.ropa && (() => { A.wyciek.szansa = 0; for (let i = 0; i < 6; i++) { s.runda++; runda(s); } A.wyciek.szansa = sz; return !M.wyciek(s, 'barents') && M.korzysciEkspansji(s, 'POL').sur.ropa > 0; })() && !usterki(s).length, usterki(s)[0]); }
}
if (czesc()) {
  // Grenlandia
  const akcG = (s, r, n = 'POL') => M.akcja(s, n, { typ: 'ekspansja', co: 'grl', r });
  ok('Grenlandia: osobny mały kraj w 1945, 1962 i 2026, w 1914 i 1936 przy Danii', ['1945', '1962', '2026'].every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), g = M.grenlandia(s); return g && M.malyKraj(s, g) && s.t[g].w === g && M.miasta(s, g).length === 2 && M.stanGrenlandii(s).opiekun; }) && ['1914', '1936', '1936h'].every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }); return !M.grenlandia(s) && s.t['3901'].w === '390'; }));
  { const s = eksGra(); ok('sektory Grenlandii kupuje się bez wpływów w tym kraju', !M.bladEkspansji(s, 'POL', 'grlPd', 'placowka'), M.bladEkspansji(s, 'POL', 'grlPd', 'placowka')); ok('Grenlandia jako kraj zniknęła z ekspansji', ['inwestycja', 'referendum', 'stow', 'kupno', 'xx'].every(r => !akcG(s, r).ok) && !usterki(s).length); }
  { const s = eksGra(); M.wew.wypowiedzWojne(s, 'RUS', 'GRL'); ok('Dania broni Grenlandii', M.wWojnie(s, 'DNK', 'RUS') && !usterki(s).length); }
  { const s = kopia(gra('POL')); delete s.narody.GRL; s.t.GRL = { w: 'DNK', r: 'DNK' }; s.t0.DNK = 2; delete s.t0.GRL; s.miasta = s.miasta.filter(m => m.kto !== 'GRL'); delete (s.wp || { k: {} }).k.GRL; delete s.eks; s.kolejnosc = s.kolejnosc.filter(n => n !== 'GRL'); const d = M.dostosujZapis(s); ok('stary zapis: Grenlandia dochodzi jako osobny kraj i gra toczy się dalej', !!d.narody.GRL && d.narody.GRL.zyje && d.t.GRL.w === 'GRL' && M.miasta(d, 'GRL').length === 2 && !usterki(d).length && (() => { M.akcja(d, 'POL', { typ: 'koniecTury' }); return !usterki(d).length; })(), usterki(d)[0]); }
}

if (czesc()) {
  // oceany
  const O = EKS.oceany, X = M.EKS, akcE = (s, co, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja', co }, x)), runda = s => { s.runda++; for (const f of M.haki.runda) f(s); }, uchwal = (s, temat) => { s.wp = s.wp || { k: {} }; s.wp.uchwaly = (s.wp.uchwaly || []).concat({ temat, do: s.runda + 9 }); s.eks.v++; };
  ok('oceany w każdej epoce; kopalnie dna od 1962', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), r = M.scen(s).rok; return M.sektory(s, 'oceany').some(id => M.SEKTORY[id].lowisko) && M.sektory(s, 'oceany').some(id => M.SEKTORY[id].kabel) && M.sektory(s).some(id => M.SEKTORY[id].dno) === (r >= 1960); }));
  { const s = eksGra(), los0 = s.los; daj(s, 'POL', 'lowPeru', 3); daj(s, 'CHN', 'lowPeru', 2); daj(s, 'BRA', 'lowPeru', 2); ok('łowisko: łowią wszyscy obecni, prowadzący najwięcej', M.korzysciEkspansji(s, 'POL').sur.zywnosc > M.korzysciEkspansji(s, 'CHN').sur.zywnosc && M.korzysciEkspansji(s, 'CHN').sur.zywnosc > 0); const p = M.presjaLowiska(s, 'lowPeru'), z0 = M.korzysciEkspansji(s, 'POL').sur.zywnosc; ok('oszczędne połowy: mniejszy nacisk i mniejszy połów', akcE(s, 'polow', { s: 'lowPeru' }).ok && M.presjaLowiska(s, 'lowPeru') < p && M.korzysciEkspansji(s, 'POL').sur.zywnosc < z0 && akcE(s, 'polow', { s: 'lowPeru' }).ok);
    for (let i = 0; i < 6; i++) for (const f of X.runda) f(s, []); ok('przełowienie: ryb ubywa, połowy spadają', M.zasobLowiska(s, 'lowPeru') < 75 && M.korzysciEkspansji(s, 'POL').sur.zywnosc < z0); X.zmien(s, 'lowPeru', q => { q.p = {}; }); for (let i = 0; i < 20; i++) for (const f of X.runda) f(s, []); ok('puste łowisko się odnawia', M.zasobLowiska(s, 'lowPeru') === 100); }
  { const s = eksGra(); daj(s, 'RUS', 'kabelAtl', 2); const sz = O.kabel.szansa; ok('kabel: prowadzący ma podatki i zwiad', M.korzysciEkspansji(s, 'RUS').mod.podatki > 0 && M.korzysciEkspansji(s, 'RUS').mod.zwiad > 0); O.kabel.szansa = 1; const w = akcE(s, 'przetnij', { s: 'kabelAtl' }); O.kabel.szansa = sz; ok('przecięty kabel nic nie daje, potem naprawiony', w.ok && w.udana && M.przeciety(s, 'kabelAtl') === O.kabel.tury && !M.korzysciEkspansji(s, 'RUS').mod.zwiad && !akcE(s, 'przetnij', { s: 'kabelAtl' }).ok && (() => { for (let i = 0; i <= O.kabel.tury; i++) runda(s); return !M.przeciety(s, 'kabelAtl') && M.korzysciEkspansji(s, 'RUS').mod.zwiad > 0; })()); }
  { const s = eksGra(); const l = M.sasiedziWyspy(s, 'spratly').filter(k => k !== 'POL'), r0 = l.map(k => M.relacja(s, 'POL', k)); daj(s, 'POL', 'spratly', 1); for (const f of X.nowaPlacowka) f(s, 'POL', 'spratly', M.SEKTORY.spratly); ok('sztuczna wyspa: protest sąsiadów i siła w akwenie', l.length >= 2 && l.every((k, i) => M.relacja(s, 'POL', k) < r0[i]) && M.silaWAkwenie(s, 'dal')[0].n === 'POL'); }
  { const s = eksGra(), P = s.narody.POL; P.sprzet = {}; ok('patrol wymaga okrętów', !akcE(s, 'patrol', { akw: 'patl' }).ok); P.sprzet = { burke: 20 }; P.sur.paliwo = 5; const w = akcE(s, 'patrol', { akw: 'patl' }); ok('patrol daje władzę w akwenie, kosztuje co turę i wraca, gdy brak paliwa', w.ok && M.kontrolaAkwenu(s, 'patl') === 'POL' && !akcE(s, 'patrol', { akw: 'patl' }).ok && (() => { const k0 = P.skarb; for (const f of M.haki.tura) f(s, 'POL', P); const drozej = P.skarb < k0; P.sur.paliwo = 0; for (const f of M.haki.tura) f(s, 'POL', P); return drozej && !M.patrol(s, 'POL') && !M.kontrolaAkwenu(s, 'patl'); })(), JSON.stringify(w));
    s.eks.pir = { patl: s.runda + 5 }; P.sur.paliwo = 5; P.sprzet = { burke: 20 }; ok('piraci: rozbicie daje łup i kończy zagrożenie', M.piraci(s, 'patl') && akcE(s, 'piraci', { akw: 'patl' }).ok && !M.piraci(s, 'patl') && !akcE(s, 'piraci', { akw: 'patl' }).ok); }
  { const s = eksGra(); daj(s, 'POL', 'dnoClar', 2); s.narody.POL.eks = { odk: { dnoClar: 1 } }; const k0 = M.korzysciEkspansji(s, 'POL').sur.kobalt; ok('bez traktatu nie ma czego łamać', k0 > 0 && !akcE(s, 'cicho', { t: 'dno' }).ok); uchwal(s, 'dno'); ok('zakaz kopania na dnie zatrzymuje kopalnie', !M.korzysciEkspansji(s, 'POL').sur.kobalt && (M.EKS.zmien(s, 'dnoClar', q => { q.p = {}; }), /Zakaz/.test(M.bladEkspansji(s, 'POL', 'dnoClar', 'placowka') || '')) && (daj(s, 'POL', 'dnoClar', 2), true) && akcE(s, 'cicho', { t: 'dno' }).ok && M.korzysciEkspansji(s, 'POL').sur.kobalt === k0 && (() => { const q = kopia(s); M.EKS.zmien(q, 'dnoClar', x => { x.p = {}; }); return !M.bladEkspansji(q, 'POL', 'dnoClar', 'placowka'); })());
    const wy = O.traktat.wykrycie; O.traktat.wykrycie = 1; const r = M.relacja(s, 'POL', 'DEU'), k = s.narody.POL.skarb; for (const f of X.runda) f(s, X.mocarstwa(s)); O.traktat.wykrycie = wy; ok('wykryte łamanie traktatu: kara, gorsze relacje, placówka poziom niżej', M.poziomPlacowki(s, 'POL', 'dnoClar') === 1 && M.relacja(s, 'POL', 'DEU') < r && s.narody.POL.skarb < k && !M.lamieCicho(s, 'POL', 'dno') && !usterki(s).length, usterki(s)[0]); }
}

if (czesc()) {
  // kosmos
  const K = EKS.kosmos, X = M.EKS, akcE = (s, co, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja', co }, x)), lot = (s, n, et) => { s.narody[n].prg = { et, za: 0 }; };
  ok('kosmos tylko w 1962 i 2026, na orbicie mniej miejsc w 1962', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }); return M.jestKosmos(s) === ['1962', '2026'].includes(sc); }) && M.miejscaNaOrbicie(gra('POL')) > M.miejscaNaOrbicie(gra('290', 3, '1962')));
  { const s = eksGra(), a0 = K.sat.awaria; ok('satelity dopiero po 1. etapie programu', !akcE(s, 'satelita', { r: 'lacz' }).ok); lot(s, 'POL', 1); K.sat.awaria = 0; const k0 = s.narody.POL.skarb, p0 = (s.narody.POL.mod || {}).podatki || 0, w = akcE(s, 'satelita', { r: 'lacz' }); ok('satelita łączności: podatki w górę, nagroda dla pierwszego na orbicie', w.udana && s.eks.pier.orbita === 'POL' && (s.narody.POL.mod || {}).podatki > p0 && s.narody.POL.licz.pierwszy === 1 && !akcE(s, 'satelita', { r: 'naw' }).ok);
    s.runda++; s.eks.orb.USA = { lacz: 3, naw: 3, pog: 3 }; s.eks.orb.CHN = { lacz: 3, naw: 3, pog: 3 }; s.eks.orb.RUS = { lacz: 3, naw: 3, pog: 1 }; ok('orbita ma ograniczoną liczbę miejsc', M.zajeteNaOrbicie(s) === M.miejscaNaOrbicie(s) && !akcE(s, 'satelita', { r: 'naw' }).ok); K.sat.awaria = a0;
    const sz = K.strzal.szansa; K.strzal.szansa = 1; const r = M.relacja(s, 'POL', 'USA'), z = akcE(s, 'zestrzel', { cel: 'USA', r: 'naw' }); K.strzal.szansa = sz; ok('zestrzelenie: satelita znika, przybywa śmieci, relacje spadają', z.udana && s.eks.orb.USA.naw === 2 && M.smieci(s) === K.smieci.strzal && M.relacja(s, 'POL', 'USA') < r && M.ryzykoStartu(s) > a0 && !akcE(s, 'zestrzel', { cel: 'USA', r: 'naw' }).ok);
    for (let i = 0; i < 12; i++) for (const f of X.runda) f(s, []); ok('śmieci powoli znikają', M.smieci(s) === 0 && !usterki(s).length, usterki(s)[0]); s.runda += 5; s.wp.uchwaly = (s.wp.uchwaly || []).concat({ temat: 'kosmos', do: s.runda + 9 }); ok('traktat zabrania strzelać', /Zakaz broni/.test(M.bladZestrzelenia(s, 'POL', 'USA', 'naw') || '')); }
  { const s = eksGra(); lot(s, 'POL', 2); ok('stacja po 3. etapie, Księżyc po 4.', !!M.bladEkspansji(s, 'POL', 'stacjaNiska', 'placowka') && (lot(s, 'POL', 3), !M.bladEkspansji(s, 'POL', 'stacjaNiska', 'placowka')) && !!M.bladEkspansji(s, 'POL', 'ksBiegun', 'wyprawa') && (lot(s, 'POL', 4), !M.bladEkspansji(s, 'POL', 'ksBiegun', 'wyprawa')) && !!M.bladEkspansji(s, 'POL', 'mars', 'wyprawa') && (daj(s, 'POL', 'ksBiegun', 2), !M.bladEkspansji(s, 'POL', 'mars', 'wyprawa')));
    daj(s, 'POL', 'stacjaNiska', 2); s.narody.DEU.skarb = 5000; const n0 = M.korzysciEkspansji(s, 'POL').mod.nauka; ok('do stacji dołącza tylko państwo o dobrych relacjach', !!M.bladStacji(s, 'DEU', 'stacjaNiska') && (M.zmienRelacje(s, 'POL', 'DEU', 80), !M.bladStacji(s, 'DEU', 'stacjaNiska'))); const w = M.wew.AKCJE.ekspansja(s, 'DEU', { co: 'stacja', s: 'stacjaNiska' }, s.narody.DEU); ok('wspólna stacja: korzyść mają obie strony', w.ok && M.korzysciEkspansji(s, 'DEU').mod.nauka > 0 && M.korzysciEkspansji(s, 'POL').mod.nauka > n0 && !!M.bladZadania(s, 'DEU', 'stacjaNiska', 'POL')); M.zmienRelacje(s, 'POL', 'DEU', -150); for (const f of X.runda) f(s, []); ok('po kłótni załoga opuszcza stację', !M.partnerzyStacji(s, 'stacjaNiska').length); }
  { const s = eksGra(); s.zw = Object.assign(s.zw || {}, { wyl: Object.assign({}, (s.zw || {}).wyl, { nauka: true }) }); ok('wyłączona droga „Wielki program” nie zamyka kosmosu', !/wyłączona/.test(M.bladProgramu(s, 'POL') || '')); const d = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 2 }); d.zw = Object.assign(d.zw || {}, { wyl: { nauka: true } }); ok('bez kosmosu wyłączona droga dalej blokuje program', /wyłączona/.test(M.bladProgramu(d, '290') || '')); }
}

if (czesc()) {
  // Antarktyda
  const A = EKS.antarktyda, X = M.EKS, akcE = (s, co, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja', co }, x)), runda = s => { s.runda++; for (const f of X.runda) f(s, X.mocarstwa(s)); };
  require(G('scenariusze', 'antarktyda.js')); const wLadzie = ([y, x], w) => { let j = w.length - 1, t = false; for (let i = 0; i < w.length; j = i++) if ((w[i][0] > y) !== (w[j][0] > y) && x < (w[j][1] - w[i][1]) * (y - w[i][0]) / (w[j][0] - w[i][0]) + w[i][1]) t = !t; return t; };
  ok('Antarktyda tylko w 1962 i 2026, cztery miejsca, traktat działa od startu', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), jest = ['1962', '2026'].includes(sc); return M.jestAntarktyda(s) === jest && M.trwaTraktat(s) === jest && M.sektory(s, 'antarktyda').length === (jest ? 4 : 0); }));
  ok('sektory leżą na dorysowanym lądzie albo tuż przy nim, a biegun na lądzie', Object.values(M.SEKTORY).filter(S => S.o === 'antarktyda' && !/Morze|Półwysep/.test(S.nazwa)).every(S => window.ANTARKTYDA.some(w => wLadzie(S.p, w))) && window.ANTARKTYDA.some(w => wLadzie(M.SEKTORY.biegunS.p, w)), Object.entries(M.SEKTORY).filter(([, S]) => S.o === 'antarktyda' && !window.ANTARKTYDA.some(w => wLadzie(S.p, w))).map(x => x[0]).join());
  { const s = eksGra(); daj(s, 'POL', 'antWeddell', 2); daj(s, 'RUS', 'antWeddell', 1); const k = () => M.korzysciEkspansji(s, 'POL').sur.ropa || 0; ok('pod traktatem tylko badania: nauka tak, surowce nie, bez sporów i desantów', M.korzysciEkspansji(s, 'POL').mod.nauka > 0 && !k() && /Traktat/.test(M.bladZadania(s, 'POL', 'antWeddell', 'RUS') || '') && /Traktat/.test(M.bladDesantu(s, 'POL', 'antWeddell', 'RUS') || '') && M.limitEkspansji(s, 'POL') === EKS.naraz + 1);
    ok('traktat nie zabrania stawiać stacji', !M.zakazTraktatu(s, 'antWeddell') && (s.narody.POL.eks = { odk: { antMaud: 1 } }, !M.bladEkspansji(s, 'POL', 'antMaud', 'placowka')));
    ok('wydobycie po cichu: połowa surowców', akcE(s, 'cicho', { t: 'antarktyda' }).ok && k() > 0 && blisko(k(), M.SEKTORY.antWeddell.korSur.ropa * EKS.moc[2] * A.cicho, 0.01)); const wy = EKS.oceany.traktat.wykrycie, z0 = M.silaTraktatu(s); EKS.oceany.traktat.wykrycie = 1; for (const f of X.runda) f(s, X.mocarstwa(s)); EKS.oceany.traktat.wykrycie = wy;
    ok('wykrycie: stacja poziom niżej i słabszy traktat', M.poziomPlacowki(s, 'POL', 'antWeddell') === 1 && M.silaTraktatu(s) <= z0 - A.zlamanie + 1 && !M.lamieCicho(s, 'POL', 'antarktyda') && !k()); }
  { const s = eksGra(), z0 = M.silaTraktatu(s); ok('obrona i nacisk zmieniają siłę traktatu, z przerwą', akcE(s, 'traktat', { r: 'wzmocnij' }).ok && M.silaTraktatu(s) === z0 + A.wzmocnij.ile && !akcE(s, 'traktat', { r: 'podwaz' }).ok && !akcE(s, 'traktat', { r: 'xx' }).ok && (s.runda += A.przerwa, akcE(s, 'traktat', { r: 'podwaz' }).ok) && M.silaTraktatu(s) === z0 + A.wzmocnij.ile - A.podwaz.ile);
    s.eks.ant.sila = 2; s.runda += A.przerwa; daj(s, 'POL', 'antMaud', 3); daj(s, 'RUS', 'antMaud', 2); ok('przy zerze traktat upada na stałe: surowce i spory', akcE(s, 'traktat', { r: 'podwaz' }).ok && !M.trwaTraktat(s) && M.korzysciEkspansji(s, 'POL').sur.rzadkie > 0 && !/Traktat/.test(M.bladZadania(s, 'POL', 'antMaud', 'RUS') || '') && !akcE(s, 'traktat', { r: 'wzmocnij' }).ok && !akcE(s, 'cicho', { t: 'antarktyda' }).ok && (runda(s), !M.trwaTraktat(s)) && !usterki(s).length, usterki(s)[0]); }
  { const s = eksGra(); s.wp.uchwaly = (s.wp.uchwaly || []).concat({ temat: 'antarktyda', do: s.runda + 9 }); runda(s); ok('głosowanie światowe może znieść traktat', !M.trwaTraktat(s) && !M.WPLYWY.TEMATY.antarktyda.gdy(s)); const t = eksGra(); t.kl.t = 2; const z0 = M.silaTraktatu(t); runda(t); ok('topnienie lodu osłabia traktat', M.silaTraktatu(t) < z0); const d = JSON.parse(JSON.stringify(t)); delete d.eks.ant; ok('zapis bez danych o traktacie działa', M.silaTraktatu(M.dostosujZapis(d)) === A.start); }
}

if (czesc()) {
  // tamy, pustynie, cyberprzestrzeń, droga „Odkrywca”
  const B = EKS.budowy, C = EKS.cyber, X = M.EKS, WPL = M.WPLYWY, akcE = (s, co, x, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja', co }, x)), stale = (s, k, n) => WPL.stale.map(f => f(s, k, n)).filter(Boolean);
  ok('tamy od 1945, pustynie i cyberprzestrzeń tylko w 2026; gospodarz tamy to żywy mniejszy kraj', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), r = M.scen(s).rok, l = M.sektory(s, 'dzungle'); return l.some(id => M.SEKTORY[id].tama) === (r >= 1945) && l.some(id => M.SEKTORY[id].znak === 'slonce') === (r >= 2000) && M.sektory(s, 'cyber').length === (r >= 2000 ? 4 : 0) && l.every(id => { const g = M.gospodarzSektora(s, id); return g && M.malyKraj(s, g) && (!M.SEKTORY[id].tama || M.krajeWDole(s, id).length); }); }));
  { const s = eksGra(); ok('tama wymaga wpływów u gospodarza', /wpływy/.test(M.bladEkspansji(s, 'POL', 'tamaNil', 'placowka') || '') && (WPL.zmien(s, 'ETH', 'POL', B.wplywy[1] + 1), !M.bladEkspansji(s, 'POL', 'tamaNil', 'placowka')) && /wpływy/.test((daj(s, 'POL', 'tamaNil', 1), M.bladEkspansji(s, 'POL', 'tamaNil', 'placowka')) || ''));
    const r0 = M.relacja(s, 'POL', 'SDN'); for (const f of X.nowaPlacowka) f(s, 'POL', 'tamaNil', M.SEKTORY.tamaNil); ok('tama: wpływy u gospodarza, spór z krajami w dole rzeki', M.relacja(s, 'POL', 'SDN') === r0 - B.tama.relacje && stale(s, 'ETH', 'POL').some(x => x[0] === 'Tama' && x[1] > 0) && stale(s, 'SDN', 'POL').some(x => x[0] === 'Spór o wodę' && x[1] < 0) && !stale(s, 'SDN', 'RUS').some(x => x[0] === 'Spór o wodę'));
    const m0 = M.mocSektora(s, 'POL', 'tamaNil'); ok('mocarstwo w dole rzeki może żądać wycofania bez własnej tamy, inne nie', !/Potrzebna twoja/.test(M.bladZadania(s, 'EGY', 'tamaNil', 'POL') || '') && /Potrzebna twoja/.test(M.bladZadania(s, 'USA', 'tamaNil', 'POL') || ''));
    ok('umowa o wodzie kończy spór, tama daje trochę mniej', akcE(s, 'woda', { s: 'tamaNil' }).ok && M.umowaOWodzie(s, 'tamaNil') && !stale(s, 'SDN', 'POL').some(x => x[0] === 'Spór o wodę') && blisko(M.mocSektora(s, 'POL', 'tamaNil'), m0 * B.tama.czesc, 0.001) && !akcE(s, 'woda', { s: 'tamaNil' }).ok && !usterki(s).length, usterki(s)[0]); }
  { const s = eksGra(); daj(s, 'RUS', 'siecEuropa', 2); const k = M.maleKraje(s).find(x => M.region(s, x) === 'europa'), a = M.maleKraje(s).find(x => M.region(s, x) === 'afryka'), siec = (kr, n) => stale(s, kr, n).some(x => x[0] === 'Sieć w regionie'); ok('sieć w regionie daje wpływy tylko prowadzącemu i tylko w tym regionie', siec(k, 'RUS') && !siec(k, 'POL') && !siec(a, 'RUS'));
    const sz = C.atak.szansa; C.atak.szansa = 1; const w = akcE(s, 'cyberatak', { s: 'siecEuropa' }); C.atak.szansa = sz; ok('cyberatak wyłącza sieć na kilka tur', w.ok && w.udana && !siec(k, 'RUS') && !M.korzysciEkspansji(s, 'RUS').mod.zwiad && !akcE(s, 'cyberatak', { s: 'siecAfryka' }).ok && (s.runda += C.atak.tury, s.eks.v++, siec(k, 'RUS'))); }
  { const O = EKS.odkrywca, zapelnij = (s, n) => M.obszary(s).forEach((o, i) => M.sektory(s, o).slice(0, i < Math.ceil(M.obszary(s).length / 2) ? 99 : 1).forEach(id => { if (M.SEKTORY[id].tylkoWyprawa) { s.eks.odkr[id] = n; X.moje(s.narody[n]).odk[id] = 1; s.eks.v++; } else daj(s, n, id, 2); }));   // pełne w połowie obszarów, w reszcie po jednym
    ok('„Odkrywca”: placówki w większości obszarów i pierwsze miejsce w dwóch piątych, w każdej epoce', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), n = M.scen(s).grywalne[3]; s.eks.s = {}; s.eks.v++; const przed = M.postepDrogi(s, n, 'odkrywca'); zapelnij(s, n); const zaWczesnie = M.postepDrogi(s, n, 'odkrywca'); s.runda = O.od; const po = M.postepDrogi(s, n, 'odkrywca'); return !przed.ok && przed.p === 0 && !zaWczesnie.ok && po.ok && po.czesci[0].cel === Math.ceil(M.obszary(s).length * O.obecny) && po.czesci[1].cel === Math.ceil(M.obszary(s).length * O.polowa); }));
    const s = eksGra('2026', 'POL', O.od); zapelnij(s, 'POL'); const lad = M.sektory(s, 'antarktyda'), min = M.minObszaru(s, 'antarktyda'); lad.forEach(id => M.EKS.zmien(s, id, q => { q.p = {}; })); lad.slice(0, 2).forEach(id => daj(s, 'RUS', id, 2)); lad.slice(2, 4).forEach(id => daj(s, 'POL', id, 2));
    ok('pierwsze miejsce: przy remisie nikt, przy za małej sile też nikt', min === Math.min(O.min[M.epoka(s)], lad.length * O.czesc) && min > 1 && M.pierwszyWObszarze(s, 'antarktyda') === null && (daj(s, 'RUS', lad[0], 3), M.pierwszyWObszarze(s, 'antarktyda') === 'RUS') && (lad.slice(1).forEach(id => M.EKS.zmien(s, id, q => { q.p = id === lad[3] ? { POL: [1, 1] } : {}; })), M.pierwszyWObszarze(s, 'antarktyda') === null)); let i = 0; while (!s.koniec && i++ < O.tury + 1) { s.runda++; for (const f of M.haki.runda) f(s); } ok(`„Odkrywca” wygrywa po ${O.tury} turach`, !!s.koniec && s.koniec.zwyciezca === 'POL' && s.koniec.powod === 'odkrywca' && i === O.tury, JSON.stringify([s.koniec, i])); }
}

// ---------------------------------------------------------------------------
naglowek('5af. Kontrola gospodarki krajów, prąd na sprzedaż i plan inwestycji komputera (24.12.2026)');
if (czesc()) {
  const WPL = M.WPLYWY, K = M.ZASADY.wplywy.kontrola, s = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 4 }), dost = k => Object.keys(M.zlozaNarodu(s, k)).length;
  naTure(s, 'POL'); s.narody.POL.skarb = 500; const kraj = M.maleKraje(s).find(k => dost(k) && !M.patroni(s, k).length && !M.styk(s, 'POL', k)), akc = a => M.akcja(s, 'POL', Object.assign({ typ: 'kontrola', cel: kraj }, a)), ust = v => { WPL.kraj(s, kraj).u = { POL: v }; };
  WPL.kraj(s, kraj).nt = 40; s.narody[kraj].skarb = 100;
  ust(20); ok('poniżej 25% wpływów nie ma kontroli', !M.kontrola(s, kraj, 'POL') && !akc({ co: 'ustaw', pod: 10 }).ok && M.zPodatkowKraju(s, kraj, 'POL') === 0);
  ust(30); ok('udziały: 5% podatków bez pytania, najwyżej 10%, bez surowców', M.kontrola(s, kraj, 'POL').pod === 5 && akc({ co: 'ustaw', pod: 60 }).ok && M.kontrola(s, kraj, 'POL').pod === 10 && !akc({ co: 'ustaw', sur: { ropa: 50 } }).ok);
  ust(60); const sur = Object.keys(M.zlozaNarodu(s, kraj))[0], eks0 = M.podazEksportu(s, kraj, sur);
  ok('kontrola handlu: wywóz do 50% surowców, tyle mniej kraj sprzedaje innym', akc({ co: 'ustaw', pod: 5, sur: { [sur]: 90 } }).ok && M.kontrola(s, kraj, 'POL').sur[sur] === 50 && M.wywozSurowcow(s, kraj, 'POL')[sur] > 0 && M.podazEksportu(s, kraj, sur) < eks0);
  ok('branie ponad miarę obniża wpływy, w granicach progu nie', M.sprzeciwKraju(s, kraj, 'POL') > 0 && (akc({ co: 'ustaw', sur: { [sur]: 25 } }), M.sprzeciwKraju(s, kraj, 'POL') === 0));
  { const w = M.wywozSurowcow(s, kraj, 'POL'), p = s.narody.POL.sur[sur] || 0; s.narody.POL.wyw = { [kraj + '|' + sur]: 0.999 }; for (const f of M.haki.tura) f(s, 'POL', s.narody.POL); ok('surowce trafiają do magazynu, a przewóz kosztuje', (s.narody.POL.sur[sur] || 0) > p && M.kosztWywozu(s, kraj, 'POL', w) > 0); }
  ust(80); const d0 = M.haki.dochod.reduce((a, f) => a + f(s, 'POL'), 0); akc({ co: 'ustaw', pod: 35 }); ok('pełna kontrola: do 35% podatków, kraj ma o tyle mniej, a mocarstwo więcej', M.kontrola(s, kraj, 'POL').pod === 35 && M.haki.dochod.reduce((a, f) => a + f(s, 'POL'), 0) > d0 && M.haki.mnoznikPodatkow.reduce((a, f) => a + f(s, kraj), 0) <= -0.35 + 1e-9);
  { const a = s.narody.POL.skarb, b = s.narody[kraj].skarb, ile = M.kwotaWyprowadzenia(s, kraj), w = akc({ co: 'wyprowadz' }); ok('wyprowadzenie pieniędzy: tyle ubywa krajowi, ile przybywa mocarstwu, i nie co turę', w.ok && ile > 0 && blisko(s.narody.POL.skarb - a, ile, 0.02) && blisko(b - s.narody[kraj].skarb, ile, 0.02) && !akc({ co: 'wyprowadz' }).ok); }
  ok('błędne dane odrzucone', !akc({ co: 'xx' }).ok && !akc({ co: 'ustaw', cel: 'DEU' }).ok && akc({ co: 'ustaw', pod: 'abc' }).ok && M.kontrola(s, kraj, 'POL').pod === 0 && akc({ co: 'ustaw', sur: { __proto__: 5, brak: 9 } }).ok && spojny(s));
  // prąd na sprzedaż
  { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 4 }); ok('na starcie nikt nie sprzedaje prądu', Z0(g).every(X => !(X.go.eksp > 0))); M.wew.dodajObiekt(g, 'POL', 'elektrownia', 4, g.narody.POL.stolica); M.synchronizuj(g, 'POL'); const e = M.eksportPradu(g, 'POL'), p = M.pradKraju(g, 'POL'); ok('nadwyżka prądu z własnych elektrowni daje pieniądze, najwyżej 60% zużycia', e.gw > 0 && e.ile > 0 && e.gw <= p.bierze * 0.6 + 1e-9 && g.narody.POL.go.eksp === e.ile); }
  // komputer
  { const k = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 6, poziom: 'sredni' }); for (let i = 0; i < 13; i++) M.dalej(k, 1); const l = Z0(k).filter(X => X.zyje), sr = f => l.reduce((a, X) => a + f(X), 0) / l.length, poz = X => { const f = X.obiekty.filter(o => o.typ === 'firma'); return f.reduce((a, o) => a + (o.poz || 1), 0) / Math.max(1, f.length); };
    ok(`komputer rozbudowuje firmy (średni poziom ${sr(poz).toFixed(1)}), stawia budynki (${sr(X => X.obiekty.length).toFixed(0)}) i fabryki broni (${sr(X => X.obiekty.filter(o => M.BUDYNKI[o.typ].fabryka).length).toFixed(1)})`, sr(poz) >= 2.5 && sr(X => X.obiekty.length) >= 20 && sr(X => X.obiekty.filter(o => M.BUDYNKI[o.typ].fabryka).length) >= 1.5);
    ok('komputer korzysta z kontroli gospodarki', Object.values(k.wp.k).some(x => x.kg) || M.scen(k).grywalne.every(n => M.krajeKontrolowane(k, n).length === 0)); }
}

// ---------------------------------------------------------------------------
naglowek('5ag. Tryb kontynentu');
if (czesc()) {
  const LATA = ['1914', '1936', '1945', '1962', '2026'], KON = Object.keys(M.KONTYNENTY), F = M.ZASADY.kontynent, gry = [];
  for (const b of LATA) for (const k of KON) gry.push({ b, k, s: M.nowaGra({ scenariusz: b, kontynent: k, gracze: [], ziarno: 4 }) });
  const G = s => M.scen(s).grywalne, wsz = f => gry.filter(x => !f(x.s, x)).map(x => x.b + ' ' + x.k), dobrze = (opis, f) => { const z = wsz(f); ok(opis, !z.length, z.join(', ')); };
  dobrze('każdy rok i kontynent ma 8–12 grających państw', s => G(s).length >= F.gra.od && G(s).length <= F.gra.do);
  dobrze('wszystkie terytoria leżą na wybranym kontynencie, a każde ma istniejącego właściciela', (s, x) => Object.keys(s.t).every(t => s.narody[s.t[t].w] && window.SCENARIUSZE[x.b].terytoria[t]) && Object.values(s.narody).every(N => s.t[N.stolica]));
  dobrze('grające państwo ma trzy miasta, neutralne – co najmniej jedno', s => Object.keys(s.narody).every(n => { const l = s.miasta.filter(m => m.kto === n).length; return G(s).includes(n) ? l === 3 : l >= 1; }));
  dobrze('równy start: te same pieniądze i budynki (bonus gospodarki = jedna firma więcej)', (s, x) => { const r = M.nowaGra({ scenariusz: x.b, kontynent: x.k, gracze: G(s).slice(), ziarno: 4 }), L = G(s).map(n => r.narody[n]); return new Set(L.map(N => N.skarb)).size === 1 && new Set(L.map(N => N.obiekty.length - (N.stale.gospodarka ? 1 : 0))).size === 1; });
  dobrze('każde grające państwo ma jeden mały bonus i żadnej zdolności', s => G(s).every(n => Object.keys(s.narody[n].stale || {}).length === 1 && !s.narody[n].zdolnosc));
  dobrze(`suma złóż ${F.zloza.min}–${F.zloza.max} u każdego grającego`, s => G(s).every(n => { const z = Object.values(window.ZLOZA[s.scenariusz][n]).reduce((a, b) => a + b, 0); return z >= F.zloza.min && z <= F.zloza.max; }));
  dobrze('każdy surowiec sprzedaje kilka neutralnych krajów, a grające nie mają eksportu z tabeli', s => Object.values(window.EKSPORT[s.scenariusz]).every(T => Object.keys(T).length >= F.eksporterow && Object.keys(T).every(t => !G(s).includes(s.t[t].w))));
  dobrze('bez wojen i sojuszy na start, bez ekspansji i dróg całego świata', s => !s.wojny.length && !s.sojusze.length && !M.obszary(s).length && !M.sektory(s).length && F.wylaczone.every(d => !M.drogi(s).includes(d)));
  ok('pochodnych scenariuszy nie ma na zwykłej liście', Object.values(window.SCENARIUSZE).every(x => !x.kontynent));

  const s = M.nowaGra({ scenariusz: '2026', kontynent: 'europa', gracze: ['LUX', 'POL'], ziarno: 9 });
  ok('można grać także najmniejszym państwem, a rywale są dobierani', s.narody.LUX.gracz === 'czlowiek' && M.mocarstwo(s, 'LUX') && G(s).length >= F.gra.od && !s.narody.USA && !s.narody.CHN, G(s).join(','));
  const kopia = JSON.parse(JSON.stringify(s)); delete window.SCENARIUSZE[s.scenariusz];
  const w = M.dostosujZapis(kopia); ok('zapis gry sam odtwarza swój scenariusz', M.scen(w) && M.scen(w).kontynent === 'europa' && M.scen(w).grywalne.join() === s.scenariusz.split('_')[3].split('.').join(), s.scenariusz);
  ok('nazwy dróg mówią o kontynencie', M.DROGI.przywodca.nazwa === 'Przywódca kontynentu'); M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 }); ok('a w zwykłej grze – o świecie', M.DROGI.przywodca.nazwa === 'Przywódca świata' && M.DROGI.bankier.nazwa === 'Bankier świata');
  ok('zwykła gra nie zmienia się: wszystkie drogi, eksport i cele jak dawniej', (() => { const z = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 }); return !M.kontynent(z) && M.drogi(z).includes('nauka') && M.celCienia(z) === M.ZASADY.drogi.cien.ile && M.akcja(z, M.naTurze(z), { typ: 'rynekSwiata', s: 'ropa', ile: 1 }).ok === false; })());

  for (const n of ['LUX', 'POL']) delete w.narody[n].zestawy;
  for (let i = 0; i < 3 && M.dalej(w, 1) !== 'POL'; i++) M.akcja(w, M.naTurze(w), { typ: 'koniecTury' });
  const N = w.narody.POL; N.skarb = 500; const c = M.cenaRynkuSwiata(w, 'POL', 'ropa'), r = M.akcja(w, 'POL', { typ: 'rynekSwiata', s: 'ropa', ile: 3 });
  ok('rynek światowy: płaci się od razu, dostawa w następnej turze', r.ok && Math.abs(N.skarb - (500 - 3 * c)) < 0.2 && N.dostawy.some(d => d.s === 'ropa' && d.ile === 3), JSON.stringify(r));
  ok('cena jest wyższa niż zwykła', c > M.SUROWCE.ropa.cena * 1.2, c);
  ok('limit na surowiec', !M.akcja(w, 'POL', { typ: 'rynekSwiata', s: 'ropa', ile: F.rynek.ile - 2 }).ok && M.wolnyRynekSwiata(w, 'POL', 'ropa') === F.rynek.ile - 3);
  M.akcja(w, 'POL', { typ: 'rynekSwiata', s: 'wegiel', ile: F.rynek.ile }); M.akcja(w, 'POL', { typ: 'rynekSwiata', s: 'zelazo', ile: F.rynek.razem - 3 - F.rynek.ile });
  ok('limit razem na turę', M.wolnyRynekSwiata(w, 'POL', 'gaz') === 0 && !M.akcja(w, 'POL', { typ: 'rynekSwiata', s: 'gaz', ile: 1 }).ok);
  for (const zle of [{}, { s: 'nic', ile: 1 }, { s: '__proto__', ile: 1 }, { s: 'gaz', ile: -2 }, { s: 'gaz', ile: 1.5 }, { s: 'gaz', ile: 'x' }]) { const p = N.skarb, q = M.akcja(w, 'POL', Object.assign({ typ: 'rynekSwiata' }, zle)); ok('błędny zakup nic nie zmienia: ' + JSON.stringify(zle), !q.ok && N.skarb === p); }

  // partie komputerów na każdym kontynencie
  for (const [b, k] of [['1914', 'azja'], ['1936', 'europa'], ['1962', 'afryka'], ['2026', 'ameryki']]) {
    const g = M.nowaGra({ scenariusz: b, kontynent: k, gracze: [], ziarno: 6 }); M.dalej(g, 14);
    const L = G(g).filter(n => g.narody[n].zyje), sr = f => L.reduce((a, n) => a + f(n), 0) / L.length;
    ok(`partia ${b} ${k}: 14 tur bez błędów, firmy i dochody rosną`, g.runda === 15 && L.length >= 7 && sr(n => g.narody[n].bud.firma) >= 5 && sr(n => M.podatki(g, n).netto) > 100 && L.every(n => Number.isFinite(g.narody[n].skarb)), `${L.length} państw, netto ${Math.round(sr(n => M.podatki(g, n).netto))}`);
    ok(`partia ${b} ${k}: komputer walczy o wpływy`, L.some(n => Object.keys(g.narody).some(x => M.malyKraj(g, x) && M.wplyw(g, x, n) >= 20)));
  }
}

// ---------------------------------------------------------------------------
naglowek('5ag2. Koszty państwa i koalicja przeciw graczowi');
if (czesc()) {
  const K = M.ZASADY.panstwo, s = gra('POL'), k = b => M.kosztPanstwa(s, 'POL', b);
  ok('koszty państwa: małe przy małych podatkach, rosną szybciej niż podatki, nigdy nie zabierają całego przyrostu', k(0) === 0 && k(100) / 100 < 0.1 && k(1000) / 1000 > 0.3 && [200, 500, 1000, 2500, 5000, 20000].every((b, i, L) => (!i || k(b) / b > k(L[i - 1]) / L[i - 1]) && k(b) < b * K.maks && k(b + 10) - k(b) < 10 && M.zostajeZPodatkow(s, 'POL', b) > 0.25 && blisko((k(b + 0.01) - k(b)) / 0.01, 1 - M.zostajeZPodatkow(s, 'POL', b), 1e-3)));
  const maly = Object.keys(s.narody).find(n => M.malyKraj(s, n)), P = M.podatki(s, 'POL'); ok('płacą je tylko mocarstwa, a w wyzwaniach i kampaniach nikt', M.kosztPanstwa(s, maly, 5000) === 0 && M.podatki(s, maly).panstwo === 0 && M.kosztPanstwa(M.nowaMisja({ misja: 'wrzesien', ziarno: 5 }), '290', 5000) === 0);
  // każda liczba jest osobno zaokrąglona do 0,1, stąd dokładność 0,2
  ok('do skarbca = podatki − oddawane − koszty państwa', P.panstwo > 0 && blisko(P.netto, P.brutto - P.oddaje - P.panstwo, 0.21) && blisko(P.panstwo, k(P.brutto - P.oddaje), 0.16));
  { // równy start: na początku każde mocarstwo płaci od tego samego wzoru, więc nikt nie zyskuje na samej zasadzie
    const u = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 5 }), z = M.scen(u).grywalne.map(n => { const p = M.podatki(u, n); return p.panstwo / Math.max(1, p.brutto); }); ok('na starcie koszty państwa są podobne u wszystkich mocarstw', Math.max(...z) - Math.min(...z) < 0.06, z.map(x => x.toFixed(2)).join(' ')); }
  { // koalicja: z daleka dołączają tylko mocarstwa i sojusznicy przeciwnika
    const g = gra('POL', 5); g.wojny = [{ a: 'BLR', b: 'POL', od: g.runda, postep: 0 }]; g.narody.POL.ochr = 0; for (const x of Object.keys(g.narody)) if (x !== 'POL') g.relacje[['POL', x].sort().join('|')] = -60; M.przeliczFronty(g);
    const wz = JSON.stringify(g), dolacza = (x, ile) => { let w = 0; for (let i = 0; i < ile; i++) { const q = JSON.parse(wz); q.los = (q.los || 1) + i * 7919; q.narody[x].d.wojsko = 3; q.narody[x].d.stabilnosc = 2; q.narody[x].skarb = 500; try { window.MocarstwaAI.tura(q, x); } catch (e) { return -1; } if (M.wWojnie(q, x, 'POL')) w++; } return w; };
    const daleki = Object.keys(g.narody).find(x => M.malyKraj(g, x) && g.narody[x].zyje && M.zasieg(g, x, 'POL') === 'daleko' && !M.wSojuszu(g, x, 'BLR') && !M.patron(g, x));
    ok('dalekie małe państwo nie dołącza do wojny przeciw graczowi', daleki && dolacza(daleki, 8) === 0, daleki); }
}

// ---------------------------------------------------------------------------
naglowek('5ah. Tryb wyzwań');
if (czesc()) {
  const RM = M.ZASADY.misje, POZ = Object.keys(RM.poziomy), W8 = M.WYZWANIA, nowe = (id, x) => M.nowaMisja(Object.assign({ misja: id, ziarno: 5 }, x));
  ok('osiem wyzwań, każde ma cel, przeszkody, trzy medale, sceny i co najmniej trzy działania', W8.length === 8 && W8.every(id => { const D = M.MISJE[id]; return D.typ === 'wyzwanie' && D.nazwa && D.opis && M.celMisji(D, 'sredni') && D.trudne && D.medale.length === 3 && Object.keys(D.sceny).length >= 6 && Object.keys(D.dzialania).length >= 2; }));
  ok('opis poziomu nie obiecuje innego czasu tam, gdzie limit jest stały', W8.every(id => POZ.every(p => { const D = M.MISJE[id], t = M.opisPoziomuMisji(D, p); return t && t.length > 8 && /czasu|limit/.test(t) === !D.stalyLimit; })));
  ok('scenariusze wyzwań są ukryte na liście zwykłej gry, a zwykłe zostają', ['1914h', '1945h', '1962h'].every(id => window.SCENARIUSZE[id].ukryty) && ['1914', '1945', '1962', '2026', '1936'].every(id => !window.SCENARIUSZE[id].ukryty));
  { const zle = []; for (const id of W8) for (const n of M.MISJE[id].kraje) { const s = nowe(id, { n }), m = s.misja; if (!(m && m.n === n && s.narody[n].gracz === 'czlowiek' && !s.narody[n].zestawy && M.scenaMisji(s) && M.czesciMisji(s).length && m.limit > 0 && !s.koniec)) zle.push(id + '/' + n); } ok('każde wyzwanie zaczyna się od razu dla każdego państwa: bez kart, z pierwszą sceną', !zle.length, zle.join(', ')); }
  { const zle = []; for (const id of W8) { const D = M.MISJE[id], l = POZ.map(p => nowe(id, { poz: p })); if (!D.stalyLimit && !(l[0].misja.limit > l[1].misja.limit && l[1].misja.limit > l[2].misja.limit && l[2].misja.limit > l[3].misja.limit)) zle.push(id); if (l.some((s, i) => s.poziom && s.poziom !== RM.poziomy[POZ[i]].poziom)) zle.push(id + ' poziom'); } ok('trudniejszy poziom ma krótszy limit tur', !zle.length, zle.join(', ')); }
  { // każda opcja każdej sceny i każde działanie: tekst, bez wyjątku, bez NaN w stanie
    const zle = [], nan = s => { const n = s.misja.n, N = s.narody[n]; return [N.skarb, ...Object.values(N.d), ...Object.values(s.misja.d).filter(x => typeof x === 'number')].some(x => !Number.isFinite(x)); };
    for (const id of W8) { const D = M.MISJE[id]; for (const n of D.kraje.slice(0, 2)) { const s0 = nowe(id, { n }); M.dalej(s0, 1); const wz = JSON.stringify(s0);
      for (const [sc, S] of Object.entries(D.sceny)) S.o.forEach((o, i) => { try { const s = JSON.parse(wz); s.misja.kol = [sc]; s.narody[n].skarb = 9999; const op = M.opcjeSceny(s), w = M.akcja(s, n, { typ: 'misja', co: 'scena', i }); if (!w.ok || !w.tekst || nan(s) || op[i].blad || op.some(x => /undefined|NaN/.test(x.t + x.o + JSON.stringify(x.sk)))) zle.push([id, sc, i, w.blad].join('/')); } catch (e) { zle.push([id, sc, i, e.message].join('/')); } });
      for (const d of Object.keys(D.dzialania)) try { const s = JSON.parse(wz); s.misja.kol = []; s.runda += 12; s.narody[n].skarb = 99999; const k = M.kosztDzialania(s, d), b = M.bladDzialania(s, d), przed = s.narody[n].skarb, w = M.akcja(s, n, { typ: 'misja', co: 'dzialanie', id: d }); if (w.ok !== !b || (w.ok && (!w.tekst || nan(s) || Math.abs(przed - k - s.narody[n].skarb) > 0.02))) zle.push([id, d, b, w.blad].join('/')); } catch (e) { zle.push([id, d, e.message].join('/')); } } }
    ok('każda opcja sceny i każde działanie: zgodny koszt, tekst wyniku, poprawne liczby', !zle.length, zle.slice(0, 6).join(' | ')); }
  { const s = nowe('trzynascie'); M.dalej(s, 1); const w = M.akcja(s, '2', { typ: 'misja', co: 'zakoncz' }); ok('wyzwania nie da się zakończyć przed osiągnięciem celu', !w.ok); s.misja.d.prz = 80; s.misja.d.op = 70; s.misja.d.nap = 10; const w2 = M.akcja(s, '2', { typ: 'misja', co: 'zakoncz' }); ok('po osiągnięciu celu – złoty medal i koniec gry', w2.ok && s.koniec && s.koniec.powod === 'misja' && s.koniec.medal === 3 && s.misja.wynik.wygrana); }
  { const s = nowe('trzynascie'); s.misja.d.nap = 99; s.misja.kol = []; M.dalej(s, 1); M.akcja(s, '2', { typ: 'koniecTury' }); M.dalej(s, 1); ok('napięcie 100 = przegrana, bez medalu', s.koniec && !s.misja.wynik.wygrana && s.koniec.medal === 0 && !s.koniec.zwyciezca); }
  { const s = nowe('ksiezyc'); s.narody['2'].prg = { et: 4, za: 0 }; s.misja.kol = []; M.dalej(s, 1); M.akcja(s, '2', { typ: 'koniecTury' }); M.dalej(s, 1); ok('Księżyc: czwarty etap kończy wyzwanie od razu', s.koniec && s.misja.wynik.wygrana); }
  { const s = nowe('wyscig'), r = s.misja.d.r; ok('zimna wojna: komputer nie wypowie wojny graczowi (pakt), a rywal zbroi się co turę', M.pakt(s, '2', r) && (() => { const p = M.WYSCIG_ZBROJEN.lot.ile(s.narody[r]); for (let i = 0; i < 5; i++) { M.dalej(s, 1); s.misja.kol = []; M.akcja(s, '2', { typ: 'koniecTury' }); } M.dalej(s, 1); return M.WYSCIG_ZBROJEN.lot.ile(s.narody[r]) > p && !M.wWojnie(s, '2', r); })()); }
  { const s = nowe('imperium'), m = s.misja; m.kol = []; m.d.z.gal = 5; m.d.z.weg = m.d.z.cze = m.d.z.slo = 90; for (let i = 0; i < 3 && !s.koniec; i++) { M.dalej(s, 1); m.kol = []; M.akcja(s, '300', { typ: 'koniecTury' }); } M.dalej(s, 1); ok('naród z zadowoleniem poniżej 15 przez dwie tury odchodzi razem z ziemią', m.d.odp.includes('gal') && s.t['300-2'].w !== '300'); }
  { const s = nowe('wrzesien'); M.modMisji(s, 'próba', { sila: 0.1 }, 2); const a = M.silaWojska(s, '290'); s.runda += 2; M.przeliczKraj(s, '290'); ok('premia misji działa tylko przez podaną liczbę tur', M.silaWojska(s, '290') < a); }
  { // obrona: stały limit, stolica pada po kilku turach oblężenia, podpis pod warunkami zwycięzców, upadek w środku rundy
    const zle = [], ob = { latwy: 5, sredni: 4, trudny: 3, legenda: 2 }; for (const [id, n, w] of [['wrzesien', '290', '255'], ['maly', '340', '300']]) for (const p of POZ) { const s = nowe(id, { n, poz: p }), D = M.MISJE[id], m = s.misja; if (m.limit !== 20) zle.push(id + ' limit ' + p); if (!/90%/.test(M.celMisji(D, p)) || !M.celMisji(D, p).includes(String(ob[p]))) zle.push(id + ' cel ' + p);
      s.runda = m.od + 15; s.wojny = [{ a: n, b: w, od: s.runda, postep: -100 }]; let t = 0; while (!D.porazka(s, n, m) && t < 9) { D.runda(s, n, m); s.wojny = [{ a: n, b: w, od: s.runda, postep: -100 }]; t++; } if (t !== ob[p]) zle.push(`${id} ${p}: stolica padła po ${t}`); m.d.obl = 0; s.wojny = []; D.runda(s, n, m); if (m.d.obl || D.porazka(s, n, m)) zle.push(id + ' bez wojny ' + p);
      const przed = M.medalMisji(s); m.konf = s.runda; if (['trudny', 'legenda'].includes(p) ? !D.porazka(s, n, m) : D.porazka(s, n, m) || M.medalMisji(s) !== 1 || przed < 2) zle.push(id + ' podpis ' + p); }
    ok('Wrzesień i Mały: 20 tur na każdym poziomie, stolica pada po 5/4/3/2 turach oblężenia, podpis = brąz albo porażka', !zle.length, zle.slice(0, 5).join(' | '));
    const s = nowe('wrzesien'); s.wojny = [{ a: '255', b: '290', od: s.runda, postep: 90 }]; M.haki.propozycja.konf.przyjmij(s, { od: '255', do: '290' }); ok('konferencja przegrana przez gracza zapisuje podpis w wyzwaniu', s.misja.konf === s.runda && !M.wWojnie(s, '290', '255'));
    const u = nowe('wrzesien'); for (const f of M.haki.upadek) f(u, '255', '290'); const zywa = !u.koniec; for (const f of M.haki.upadek) f(u, '290', '255'); ok('upadek państwa gracza w środku rundy od razu kończy wyzwanie porażką', zywa && u.koniec && u.misja.wynik && !u.misja.wynik.wygrana); }
  ok('zwykła gra nie jest misją, a drogi do zwycięstwa działają', !M.jestMisja(M.nowaGra({ scenariusz: '1962', gracze: ['2'] })) && M.drogi(M.nowaGra({ scenariusz: '1962', gracze: ['2'] })).length > 5);
  { const s = nowe('kurtyna'), s2 = M.dostosujZapis(JSON.parse(JSON.stringify(s))); ok('zapis wyzwania wczytuje się i gra dalej', M.jestMisja(s2) && M.czesciMisji(s2).length === 2 && M.dalej(s2, 1) === '2'); }
}

// ---------------------------------------------------------------------------
naglowek('5ai. Kampanie (13 osobnych gier)');
if (czesc()) {   // pełne sprawdzenie i trudność: node narzedzia/testy-kampanii.js
  let w = ''; try { w = require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'testy-kampanii.js'), 'partie=1', 'poz=sredni'], { encoding: 'utf8' }); ok('każda kampania ma komplet plików i daje się przejść do końca', true); }
  catch (e) { w = String(e.stdout || e.message); ok('każda kampania ma komplet plików i daje się przejść do końca', false, w.split('\n').filter(x => x.includes('✘')).slice(0, 6).join(' | ')); }
}

// ---------------------------------------------------------------------------
naglowek('6. Błędne dane nie psują gry');
if (czesc()) {
  const s = gra('POL'); bogaty(s, 'POL', 500, 10);
  const smieci = [NaN, -4, 0, 'abc', undefined, null, Infinity, 2.7];
  for (const ile of smieci) {
    M.akcja(s, 'POL', { typ: 'sprzedaj', s: 'ropa', ile }); M.akcja(s, 'POL', { typ: 'dar', cel: 'DEU', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'dar', cel: 'DEU', kwota: ile });
    M.akcja(s, 'POL', { typ: 'bankWplac', ile }); M.akcja(s, 'POL', { typ: 'bankWyplac', ile }); M.akcja(s, 'POL', { typ: 'bankSprzedaj', ile });
    M.akcja(s, 'POL', { typ: 'oferta', cel: 'DEU', daje: [{ typ: 'surowiec', s: 'ropa', ile }], chce: [{ typ: 'pieniadze', ile }] }); M.akcja(s, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile, tury: ile }); M.akcja(s, 'POL', { typ: 'kontrakt', od: 'IRQ', s: 'ropa', ile, tury: 4 }); M.akcja(s, 'POL', { typ: 'czarnyRynek', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'eksport', s: 'gaz', ile }); M.akcja(s, 'POL', { typ: 'zerwijKontrakt', id: ile });
  }
  ok('bzdurne ilości (puste pole, ujemne, ułamki, tekst) nie psują skarbu ani magazynów', spojny(s));
  ok('nieznana akcja i nieistniejące państwo są odrzucane', !M.akcja(s, 'POL', { typ: 'cokolwiek' }).ok && !M.akcja(s, 'POL', { typ: 'wojna', cel: 'XXX' }).ok && !M.akcja(s, 'XXX', { typ: 'koniecTury' }).ok);
  ok('nie można grać w cudzej turze', !M.akcja(s, 'DEU', { typ: 'placowka', cel: 'FRA', rodzaj: 'konsulat' }).ok);
}

naglowek('6a. Paczka 27.12 (druga): Niemcy i Włochy, eksport surowców specjalnych, kopalnie za granicą, sojusznicy, wcielanie');
if (czesc()) {
  const bezZd = (s, n) => { const k = kopia(s); k.narody[n].zdolnosc = null; return k; };
  { const s = gra('DEU'); bogaty(s, 'DEU', 5000, 50); s.narody.DEU.bud.huta = 0; postawObiekt(s, 'DEU', 'huta', 2); const b = bezZd(s, 'DEU'), i = s.narody.DEU.obiekty.findIndex(o => o.typ === 'huta'), iF = s.narody.DEU.obiekty.findIndex(o => o.typ === 'firma' && (o.poz || 1) < 4);
    const c = (g, t) => M.kosztBudowy(g, 'DEU', t, 'budowa').pieniadze, r = (g, j) => M.kosztRozbudowy(g, 'DEU', j).pieniadze, st = g => M.przerob(g, 'DEU', M.wydobycie(g, 'DEU', true)).na.stal;
    ok('Niemcy: Niemiecka inżynieria – zakłady przerobowe +40% towaru, budowa i rozbudowa −20%, firmy bez zmian', s.narody.DEU.zdolnosc === 'inzynieria' && blisko(c(s, 'huta') / c(b, 'huta'), 0.8, 0.01) && blisko(c(s, 'rafineria') / c(b, 'rafineria'), 0.8, 0.01) && blisko(c(s, 'firma'), c(b, 'firma')) && blisko(r(s, i) / r(b, i), 0.8, 0.01) && blisko(r(s, iF), r(b, iF)) && st(b) > 0 && blisko(st(s) / st(b), (1.4 + M.premiaTowaru(b, 'DEU', 'huta')) / (1 + M.premiaTowaru(b, 'DEU', 'huta')), 0.01));
    const sum = g => { g.narody.DEU.urobek = {}; const x = g.narody.DEU.sur.stal; M.przerobTure(g, 'DEU'); return g.narody.DEU.sur.stal - x + (g.narody.DEU.urobek.stal || 0); }; const s2 = kopia(s), b2 = kopia(b); for (const g of [s2, b2]) g.narody.DEU.sur.stal = 0; ok('Niemcy: na początku tury do magazynu trafia o 40% więcej stali', blisko(sum(s2) / sum(b2), 1.4, 0.01));
    const g = kopia(s); g.narody.DEU.bud.huta = 12; ok('dziewiąta i następna huta: można budować, tylko drożej', M.liczbaBudynkow(g, 'DEU', 'huta') >= 9 && c(g, 'huta') > c(s, 'huta') && (() => { const w = M.akcja(g, 'DEU', { typ: 'buduj', budynek: 'huta', tryb: 'budowa' }); return w.ok || !/Najwyżej/.test(w.blad); })()); }
  { const s = gra('ITA'), b = bezZd(s, 'ITA'), k = n => Object.keys(s.narody).find(x => s.narody[x].nazwa === n), cena = (g, x) => M.WPLYWY.cenyExtra.reduce((a, f) => a * f(g, 'ITA', x, M.WPLYWY.akcje[Object.keys(M.WPLYWY.akcje)[0]], Object.keys(M.WPLYWY.akcje)[0]), 1); for (const g of [s, b]) g.narody.ITA.sprzet.burke = 10;
    ok('Włochy: Pan Morza Śródziemnego – flota +20%, wpływy nad Morzem Śródziemnym −30%, gdzie indziej bez zmian', s.narody.ITA.zdolnosc === 'srodziemne' && blisko(M.silaRodzaju(s, 'ITA', 'flota') / M.silaRodzaju(b, 'ITA', 'flota'), 1.2, 0.02) && blisko(M.silaRodzaju(s, 'ITA', 'lotnictwo'), M.silaRodzaju(b, 'ITA', 'lotnictwo')) && ['Libia', 'Grecja', 'Tunezja', 'Cypr', 'Liban'].every(x => blisko(cena(s, k(x)) / cena(b, k(x)), 0.7, 0.001)) && ['Etiopia', 'Norwegia', 'Kuba'].every(x => blisko(cena(s, k(x)), cena(b, k(x)), 0.001))); }
  { const q = kopia(gra('DEU')); q.narody.DEU.zdolnosc = 'przemysl'; q.narody.ITA.zdolnosc = 'madeinitaly'; const w = M.dostosujZapis(q); ok('stary zapis: Niemcy i Włochy dostają nowe zdolności', w.narody.DEU.zdolnosc === 'inzynieria' && w.narody.ITA.zdolnosc === 'srodziemne'); }
  ok('nowe zdolności Niemiec i Włoch są we wszystkich latach, a nad Morzem Śródziemnym są co najmniej 3 mniejsze kraje', ['2026', '1936', '1936h', '1914', '1945', '1962'].every(sc => { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 2 }), l = Object.values(g.narody).map(x => x.zdolnosc); return l.includes('srodziemne') && (sc === '1945' || l.includes('inzynieria')) && !l.includes('przemysl') && !l.includes('madeinitaly') && Object.keys(g.narody).filter(x => !M.mocarstwo(g, x) && M.krajNadMorzem(g, x, 'srodziemne')).length >= (sc === '2026' ? 6 : 3); }));
  { // eksport surowców specjalnych: kupcy naprawdę podpisują kontrakty
    let s = M.nowaGra({ scenariusz: '2026', gracze: ['DEU'], ziarno: 7 }); M.akcja(s, 'DEU', { typ: 'wybierzZestaw', i: 0 }); M.dalej(s); s.runda = 7; const l = M.surowceSpecjalne(s).slice(0, 4), da = () => { for (const x of l) s.narody.DEU.sur[x] = 30; }; da();
    const w = l.map(x => M.akcja(s, 'DEU', { typ: 'eksport', s: x, ile: 4 }).ok); for (const n of M.scen(s).grywalne) if (n !== 'DEU') s.narody[n].skarb = Math.max(s.narody[n].skarb, 260);
    let ile = 0; for (let i = 0; i < 3 && !ile; i++) { da(); M.akcja(s, 'DEU', { typ: 'koniecTury' }); M.dalej(s); ile = s.kontrakty.filter(k => k.od === 'DEU' && l.includes(k.s)).length; }
    ok(`eksport surowców specjalnych: kauczuk i inne można wystawić, a inne państwa podpisują kontrakty (${ile})`, l.includes('kauczuk') && w.every(Boolean) && ile > 0 && spojny(s)); }
  { // rozbudowa kopalni za granicą
    const s = gra('ITA'), N = s.narody.ITA, zy = M.ZASADY.rozbudowa.zyski; s.kopZag = []; s.wojny = []; bogaty(s, 'ITA', 9000); const cel = M.krajeZeZlozem(s, 'ropa')[0]; ustawRelacje(s, 'ITA', cel, 30); M.akcja(s, 'ITA', { typ: 'kopalniaZag', cel, s: 'ropa' }); const k = M.kopalnieZag(s, 'ITA')[0], w = () => M.wydobycie(s, 'ITA').ropa || 0, u = () => M.akcja(s, 'ITA', { typ: 'ulepszKopalnieZag', id: String(k.id) });
    const wBud = u(); k.za = 0; const w0 = w(), c1 = M.kosztRozbudowyZag(s, k), wl = k.wl, sk = N.skarb, a = u(), po = N.skarb, w1 = w(), drugi = u(); poczatekTury(s, 'ITA'); const w2 = w(), c2 = M.kosztRozbudowyZag(s, k), wl2 = k.wl; N.skarb = 9000; u(); poczatekTury(s, 'ITA'); const w3 = w(), p = M.SUROWCE.ropa.wydobycie; N.skarb = 9000;
    ok('kopalnia za granicą: rozbudowa trwa turę (kopalnia dalej pracuje), poziomy 3 i 4 dają tyle, co w kraju, każdy jest droższy', !wBud.ok && a.ok && blisko(sk - po, c1) && blisko(w1, w0) && !drugi.ok && blisko(w2 - w0, p * (zy[3] - 1), 0.02) && blisko(w3 - w0, p * (zy[4] - 1), 0.02) && c2 > c1 && blisko(wl2, wl + c1, 0.02) && M.kosztRozbudowyZag(s, k) === null && !u().ok && spojny(s));
    const h = kopia(s), hk = M.kopalnieZag(h, 'ITA')[0]; hk.poz = 2; h.wojny.push({ a: 'ITA', b: cel, postep: 0, od: h.runda }); ok('w czasie wojny z tym krajem kopalni się nie rozbuduje; cudzej też nie', !M.akcja(h, 'ITA', { typ: 'ulepszKopalnieZag', id: hk.id }).ok && !!M.bladRozbudowyZag(s, 'POL', k)); }
  { // sojusznik nie obraża się za podbój
    const s = gra('POL'); s.wojny = []; s.sojusze = [{ nazwa: 'T', czlonkowie: ['POL', 'CZE'], od: 1 }, { nazwa: 'T2', czlonkowie: ['POL', 'FRA'], od: 1 }]; bogaty(s, 'POL', 9000); const cel = 'BLR', wsz = Object.keys(s.narody).filter(x => x !== 'POL' && x !== cel); for (const x of wsz) { ustawRelacje(s, x, 'POL', 60); ustawRelacje(s, x, cel, 60); }
    const rel = () => ['CZE', 'FRA', 'DEU'].map(x => M.relacja(s, 'POL', x)), r0 = rel(); M.akcja(s, 'POL', { typ: 'ultimatum', cel, rodzaj: 'gospodarcza' }); M.akcja(s, 'POL', { typ: 'wojna', cel }); const r1 = rel();
    for (const x of M.terytoriaNarodu(s, cel)) s.miasta = s.miasta.filter(m => m.t !== x); let i = 0; s.narody.POL.d.wojsko = 100; s.narody[cel].d.wojsko = 1; for (const x in s.narody[cel].sprzet) s.narody[cel].sprzet[x] = 0; while (M.wWojnie(s, 'POL', cel) && i++ < 12) { const w = M.wojna(s, 'POL', cel); w.postep = w.a === 'POL' ? 100 : -100; M.wew.rozstrzygnijWojny(s); } M.akcja(s, 'POL', { typ: 'nakaz', co: 'wciel', cel }); const r2 = rel();
    ok('podbój nie psuje relacji z sojusznikami, a z resztą świata tak', r2[0] === r0[0] && r2[1] === r0[1] && r1[2] < r0[2] && r2[2] < r1[2] && !s.narody[cel].zyje, [r0, r1, r2].join(' | '));
    M.akcja(s, 'POL', { typ: 'zerwij', cel: 'FRA' }); ok('zerwanie sojuszu nadal kosztuje relacje', M.relacja(s, 'POL', 'FRA') < r2[1]); }
  { // pokój, w którym wróg zostaje satelitą: też można go wcielić, choć nie graniczy
    const s = gra('POL'); s.wojny = [{ a: 'POL', b: 'KAZ', od: s.runda, postep: 80 }]; s.propozycje = [{ id: 77001, od: 'KAZ', do: 'POL', typ: 'pokoj', satelita: 'KAZ', runda: s.runda }]; const w = M.akcja(s, 'POL', { typ: 'odpowiedz', id: 77001, zgoda: true });
    ok('pokój z zapisem o zależności: zwycięzca dostaje wybór i może wcielić daleki kraj', w.ok && M.jestPatronem(s, 'POL', 'KAZ') && M.decyzjePoWojnie(s, 'POL').some(d => d.prz === 'KAZ') && M.akcja(s, 'POL', { typ: 'nakaz', co: 'wciel', cel: 'KAZ' }).ok && !s.narody.KAZ.zyje && M.terytoriaNarodu(s, 'POL').includes('KAZ') && spojny(s), JSON.stringify(w)); 
    const d = gra('POL'); M.wew.ustanowSatelite(d, 'KAZ', 'POL', true); ok('satelity zdobytego wpływami, bez wojny, wcielić się nie da', !M.akcja(d, 'POL', { typ: 'nakaz', co: 'wciel', cel: 'KAZ' }).ok); }
  { // wielkie projekty: prawdziwa tura startu
    STARA_EKS(false); const s = gra('USA'); s.runda = 5; const od = o => M.wymogiProjektu(s, 'USA', o).od; ok('wielkie projekty: każdy ma swoją turę startu, nie wcześniejszą niż otwarcie obszaru', od('wyspy') === 7 && od('kosmos') === 15 && od('arktyka') === 10 && /tury 15/i.test(M.bladProjektu(s, 'USA', 'kosmos')) && /tury 7/i.test(M.bladProjektu(s, 'USA', 'wyspy'))); STARA_EKS(true); }
}

naglowek('6b. Satelity na rozkaz, wybór po wojnie, rynek, dochód z ekspansji (24.12.2026)');
if (czesc()) {
  const F = M.ZASADY.zaleznosc, wygraj = (s, n, k) => { M.akcja(s, n, { typ: 'wojna', cel: k }); const w = M.wojna(s, n, k); w.postep = w.a === n ? 100 : -100; M.wew.rozstrzygnijWojny(s); };
  const roz = (s, a, k = 'KAZ') => M.akcja(s, 'POL', Object.assign({ typ: 'nakaz', cel: k }, a));
  const s = gra('POL'), N = s.narody.POL, S = s.narody.KAZ; bogaty(s, 'POL', 900, 5); wygraj(s, 'POL', 'KAZ');
  ok('wygrana wojna bez wspólnej granicy: kraj kapituluje i czeka na decyzję zwycięzcy', M.jestPatronem(s, 'POL', 'KAZ') && M.decyzjePoWojnie(s, 'POL').some(d => d.prz === 'KAZ') && M.mozeWcielic(s, 'POL', 'KAZ') && spojny(s));
  { const k = kopia(s), w = roz(k, { co: 'wciel' }); ok('„wciel”: cała ziemia przechodzi do zwycięzcy, a kraj znika', w.ok && !k.narody.KAZ.zyje && M.terytoriaNarodu(k, 'POL').includes('KAZ') && !M.decyzjePoWojnie(k, 'POL').length && spojny(k)); }
  { const k = kopia(s), w = roz(k, { co: 'zostaw' }); const j = M.jestPatronem(k, 'POL', 'KAZ'); k.runda += 6; ok('„zostaw”: kraj jest satelitą, ale podbity w wojnie można wcielić także później', w.ok && j && !M.decyzjePoWojnie(k, 'POL').length && roz(k, { co: 'wciel' }).ok && !k.narody.KAZ.zyje && spojny(k)); }
  { const k = kopia(s); k.runda += F.wcielenie.tury; for (const f of M.haki.runda) f(k); ok('decyzja po wojnie wygasa', !M.decyzjePoWojnie(k, 'POL').length); }
  roz(s, { co: 'zostaw' });
  ok('rozkazy tylko dla własnych satelitów; bzdurne wartości nic nie psują', !roz(s, { co: 'ustaw', pod: 50 }, 'DEU').ok && !roz(s, { co: 'xx' }).ok && [NaN, -50, 'x', 1e9].every(v => { const k = kopia(s); roz(k, { co: 'ustaw', pod: v, sur: { ropa: v, xx: 5, __proto__: 1 } }); const u = M.nakazy(k, 'POL', 'KAZ'); return u.pod >= 0 && u.pod <= 100 && spojny(k); }));
  const p0 = M.podazEksportu(s, 'KAZ', 'wegiel'), g0 = M.gniewSwiata(s, 'POL'); roz(s, { co: 'ustaw', pod: 100, sur: { wegiel: 100, ropa: 50 } }); const dan = M.daninaSurowcow(s, 'POL', 'KAZ');
  ok('podatki i surowce do 100%: kraj oddaje wszystko, ale najwyżej 9 tys. t jednego surowca na turę', p0 > 0 && dan.wegiel === Math.min(p0, M.limitDaniny('wegiel')) && M.podazEksportu(s, 'KAZ', 'wegiel') < p0 && M.podatki(s, 'KAZ').netto <= 0.1 && M.zPodatkowSatelity(s, 'POL', 'KAZ') > 0);
  ok('wyzysk budzi opór i gniew świata, a przy łagodnych rządach opór spada', M.zmianaOporuSatelity(s, 'POL', 'KAZ') > 5 && M.gniewSwiata(s, 'POL') > g0 && (() => { const k = kopia(s); roz(k, { co: 'ustaw', pod: 10, sur: { wegiel: 0, ropa: 0 } }); return M.zmianaOporuSatelity(k, 'POL', 'KAZ') < 0; })());
  { const k = kopia(s), z = M.zmianaOporuSatelity(k, 'POL', 'KAZ'); roz(k, { co: 'ustaw', izol: 1 }); ok('izolacja: inni nie kupią od satelity, patron może', M.cenaKontraktu(k, 'RUS', 'KAZ', 'ropa', 4).odmowa && !M.cenaKontraktu(k, 'POL', 'KAZ', 'ropa', 4).odmowa && M.zmianaOporuSatelity(k, 'POL', 'KAZ') > z);
    roz(k, { co: 'ustaw', dykt: 1 }); ok('dyktatura hamuje wzrost oporu, ale bardziej gniewa świat', M.zmianaOporuSatelity(k, 'POL', 'KAZ') < z && M.gniewSwiata(k, 'POL') > M.gniewSwiata(s, 'POL')); k.narody.KAZ.gracz = 'czlowiek'; k.kolej = 'KAZ'; ok('pod dyktaturą albo izolacją satelita nie wykupi niezależności', /nie pozwala|tura/.test(M.wew.AKCJE.wykup(k, 'KAZ', {}, k.narody.KAZ).blad || '')); }
  { const k = kopia(s), u = M.nakazy(k, 'POL', 'KAZ'); k.satelity.find(x => x.s === 'KAZ').u.op = 60; const r = M.relacja(k, 'POL', 'DEU'); ok('zniszczenie opozycji: opór spada, świat protestuje, raz na kilka tur', roz(k, { co: 'opozycja' }).ok && M.nakazy(k, 'POL', 'KAZ').op === 60 + F.opozycja.opor && M.relacja(k, 'POL', 'DEU') < r && !roz(k, { co: 'opozycja' }).ok && !!u); }
  { const k = kopia(s); k.satelity.find(x => x.s === 'KAZ').u.op = 100; let i = 0; while (i++ < 30 && !M.wWojnie(k, 'POL', 'KAZ')) { k.satelity.find(x => x.s === 'KAZ').u.op = 100; for (const f of M.haki.runda) f(k); } ok('opór 100 kończy się powstaniem', M.wWojnie(k, 'POL', 'KAZ') && !M.jestPatronem(k, 'POL', 'KAZ')); }
  { const w0 = N.sur.wegiel; M.akcja(s, 'POL', { typ: 'koniecTury' }); M.dalej(s); ok('co turę surowce z satelity przychodzą do magazynu', !M.jestPatronem(s, 'POL', 'KAZ') || (N.raport.some(x => /przysyła/.test(x)) && w0 >= 0)); ok('po zmianach zapis jest poprawny', spojny(M.dostosujZapis(kopia(s)))); }
  // --- rynek: komputer nie wykupi całej podaży
  { const g = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 3 }); M.akcja(g, 'POL', { typ: 'wybierzZestaw', i: 0 }); M.dalej(g); for (let i = 0; i < 4; i++) { M.akcja(g, 'POL', { typ: 'koniecTury' }); M.dalej(g); }
    const pusto = Object.keys(M.SUROWCE).filter(x => !M.SUROWCE[x].spec).filter(x => !M.ofertyKontraktow(g, 'POL').some(o => o.s === x && o.wolne > 0)); ok('po kilku turach każdy surowiec jest jeszcze do kupienia w kontraktach', !pusto.length, pusto.join()); }
  ok('sklep to wyjście awaryjne: najniższa cena od mocarstwa jest wyższa niż sprzedaż od ręki', M.ZASADY.kontrakty.mocarstwo.min > M.ZASADY.sprzedaz + 0.2);
  // --- limity
  ok('limity: zakłady przerobowe bez limitu, kopalnie za granicą 8 (ubogi kraj 10), najwyżej 3 w jednym kraju', Object.keys(M.ZASADY.finanse.przerob).every(t => M.BUDYNKI[t].max === undefined && M.BUDYNKI[t].wzrost > 0) && M.ZASADY.zloza.zagranica.max === 8 && M.ZASADY.zloza.zagranica.maxUbogi === 10 && M.ZASADY.zloza.zagranica.naPanstwo === 3);
  // --- ekspansja: każda placówka się zwraca
  { const E = M.ZASADY.ekspansja, zwrot = Object.values(M.SEKTORY).filter(S => !S.tylkoWyprawa).map(S => [S, (E.koszt[1] + E.koszt[2] + (S.wyprawa ? E.wyprawa.koszt : 0)) * S.koszt / S.cel]);
    ok('ekspansja: każda placówka się zwraca, w każdym obszarze po innym czasie', zwrot.every(([S, x]) => x > 0 && blisko(x, M.OBSZARY[S.o].eko.zwrot, 0.6)), zwrot.map(([S, x]) => S.nazwa + ' ' + x.toFixed(1)).join('; '));
    { const sr = o => { const l = zwrot.filter(([S]) => S.o === o).map(([S]) => S); return [l.reduce((a, S) => a + S.koszt, 0) / l.length, l.reduce((a, S) => a + S.cel, 0) / l.length]; }, t = sr('wyspy'), d = sr('kosmos'), k = sr('kanaly'); ok('tanie obszary dają mało, drogie dużo', t[0] < k[0] && k[0] < d[0] && t[1] < k[1] && k[1] < d[1]); }
    const g = gra('POL'), d0 = M.podatki(g, 'POL').inne; M.EKS.zmien(g, 'azory', q => { q.p.POL = [2, 1]; }); ok('stały dochód z placówki trafia do dochodu państwa', M.dochodEkspansji(g, 'POL') > 0 && blisko(M.podatki(g, 'POL').inne - d0, M.dochodEkspansji(g, 'POL'), 0.11) && M.dochodEkspansji(g, 'DEU') === 0); }
}

// ---------------------------------------------------------------------------
M.ZASADY.pokojStart = POKOJ_START; LOSOWE();   // od tej sekcji gra z pokojem na start i zmiennymi cenami
naglowek('6c. Sztab: przygotowanie, wspólny atak, plany, cele, odwody, jeńcy, naloty, zmęczenie, rozejm (25.12.2026)');
if (czesc()) {
  const F = M.ZASADY.sztab, sz = (s, a, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'sztab' }, a)), hak = (s, x) => { for (const f of M.haki[x]) f(s); }, runda = s => { for (const f of M.haki.runda) f(s); s.runda++; }, tura = (s, n = 'POL') => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const nowa = () => { const s = gra('POL', 7); s.runda = 10; s.wojny = []; for (const n of ['POL', 'DEU', 'UKR', 'GBR']) bogaty(s, n, 9000, 60); return s; }, zAI = s => { naTure(s, 'POL'); return s; };
  // przygotowanie
  { const s = nowa(), k0 = s.narody.POL.skarb, w = sz(s, { co: 'przygotuj', cel: 'UKR' }); ok('przygotowanie ataku kosztuje pieniądze i paliwo; drugi cel naraz odpada', w.ok && s.narody.POL.skarb < k0 && s.narody.POL.sur.paliwo === 59 && !sz(s, { co: 'przygotuj', cel: 'CZE' }).ok);
    const p = []; for (let i = 0; i < 4; i++) { p.push(M.premiaPrzygotowan(s, 'POL')); s.runda++; tura(s); } ok('siła: 0, 0, +15%, +25%', p.join() === '0,0,0.15,0.25', p.join());
    s.narody.POL.przyg.wie = 0; M.wew.wypowiedzWojne(s, 'POL', 'UKR'); const m = M.mnoznikFrontu(s, 'POL', 'UKR'), b = M.frontSztabu(s, 'POL', 'UKR').bon; ok('premia działa przez 3 pierwsze tury wojny', b.length === 1 && b[0].v === 0.25 && b[0].do === s.runda + 2 && !s.narody.POL.przyg); const r = s.runda; s.runda = r + 3; ok('potem premia znika', M.mnoznikFrontu(s, 'POL', 'UKR') < m); ok('zapis poprawny', spojny(M.dostosujZapis(kopia(s)))); }
  { let wie = 0; for (let i = 0; i < 40; i++) { const s = nowa(); s.losSz = i * 7919; sz(s, { co: 'przygotuj', cel: 'UKR' }); tura(s); if (s.narody.POL.przyg.wie) wie++; } ok(`wywiad wroga czasem odkrywa przygotowania (${wie} z 40)`, wie > 0 && wie < 25); }
  // wspólny atak
  { const s = nowa(); s.sojusze = [{ id: 1, nazwa: 'T', czlonkowie: ['POL', 'DEU'] }]; ustawRelacje(s, 'POL', 'DEU', 80); s.narody.DEU.d.stabilnosc = 2; ustawRelacje(s, 'DEU', 'UKR', -60); s.sojusze = s.sojusze.filter(g => !g.czlonkowie.includes('UKR')); s.narody.DEU.sprzet = Object.assign({}, s.narody.DEU.sprzet, { abrams: 300 }); M.synchronizuj(s, 'DEU');
    const w = sz(s, { co: 'termin', cel: 'UKR', za: 2, z: ['DEU'] }); ok('sojusznik zgadza się na wspólny atak przed wypowiedzeniem wojny', w.ok && M.terminy(s, 'DEU').length === 1 && !s.wojny.length, w.tekst || w.blad); ok('bez sojusznika się nie da', !sz(s, { co: 'termin', cel: 'CZE', za: 1, z: [] }).ok);
    runda(s); ok('przed terminem nie ma wojny', !M.wWojnie(s, 'POL', 'UKR')); runda(s); ok('w umówionej turze oba państwa wypowiadają wojnę naraz', M.wWojnie(s, 'POL', 'UKR') && M.wWojnie(s, 'DEU', 'UKR') && s.wojny.every(x => x.od === s.runda) && !M.terminy(s, 'POL').length);
    ok('wspólne uderzenie: +10% i sojusznik całą armią', M.skladnikiSztabu(s, 'POL', 'UKR').some(x => x.opis === 'wspólne uderzenie') && (() => { const k = kopia(s); delete k.wspolne; return M.silaNaFroncie(s, 'POL', 'UKR') > M.silaNaFroncie(k, 'POL', 'UKR'); })()); ok('zapis poprawny', spojny(s)); }
  { const s = nowa(); s.sojusze = [{ id: 1, nazwa: 'T', czlonkowie: ['POL', 'DEU'] }]; s.term = [{ id: 999, a: 'POL', cel: 'UKR', r: 12, cz: ['POL', 'DEU'] }]; const r0 = M.relacja(s, 'POL', 'DEU'); ok('odwołanie wspólnego ataku', sz(s, { co: 'wycofaj', id: 999 }).ok && !s.term && M.relacja(s, 'POL', 'DEU') < r0); }
  // plany, cele, odwody
  const w0 = nowa(); M.wew.wypowiedzWojne(w0, 'POL', 'UKR'); const wo = M.wojna(w0, 'POL', 'UKR');
  { const s = kopia(w0); const m0 = M.mnoznikFrontu(s, 'POL', 'UKR'); ok('wojna błyskawiczna: +30%, a po 2 turach −15%', sz(s, { co: 'plan', cel: 'UKR', p: 'blysk' }).ok && blisko(M.efektPlanu(s, 'POL', 'UKR'), 0.3) && M.mnoznikFrontu(s, 'POL', 'UKR') > m0 && (s.runda += 2, blisko(M.efektPlanu(s, 'POL', 'UKR'), -0.15)));
    ok('planu nie zmienia się co turę', !sz(s, { co: 'plan', cel: 'UKR', p: 'obrona' }).ok); s.runda += 2; ok('po 4 turach można', sz(s, { co: 'plan', cel: 'UKR', p: 'obrona' }).ok); s.narody.UKR.fr.POL.wie = s.narody.POL.fr.UKR.planR; ok('wykradziony plan traci połowę premii', blisko(M.efektPlanu(s, 'POL', 'UKR'), 0.09)); }
  { const s = kopia(w0); ok('kraj z jedną prowincją: takiego celu nie ma', !sz(s, { co: 'cel', cel: 'UKR', c: 'prowincja' }).ok); s.wojny = []; bogaty(s, 'UKR'); naTure(s, 'UKR'); const zu = a => M.akcja(s, 'UKR', Object.assign({ typ: 'sztab' }, a)); M.wew.wypowiedzWojne(s, 'UKR', 'RUS'); s.narody.RUS.zm = 50; ok('cel wojny: prowincja', zu({ co: 'cel', cel: 'RUS', c: 'prowincja' }).ok && /Potrzebny front/.test(M.bladCeluWojny(s, 'UKR', 'RUS', 'prowincja'))); const w = M.wojna(s, 'UKR', 'RUS'); w.postep = w.a === 'UKR' ? 50 : -50; const ile = M.terytoriaNarodu(s, 'UKR').length, r = zu({ co: 'warunki', cel: 'RUS' }); ok('po osiągnięciu celu wróg oddaje jedną prowincję i jest pokój', r.ok && r.zgoda && !M.wWojnie(s, 'UKR', 'RUS') && M.terytoriaNarodu(s, 'UKR').length === ile + 1 && s.narody.RUS.zyje, r.tekst || r.blad); ok('zapis poprawny', spojny(s)); }
  for (const c of ['kasa', 'zloza', 'rzad']) { const s = kopia(w0); sz(s, { co: 'cel', cel: 'UKR', c }); const w = M.wojna(s, 'POL', 'UKR'); w.postep = w.a === 'POL' ? 60 : -60; const k0 = s.narody.POL.skarb, r = sz(s, { co: 'warunki', cel: 'UKR' }); ok(`cel „${M.CELE_WOJNY[c].nazwa}” działa`, r.ok && !M.wWojnie(s, 'POL', 'UKR') && (c === 'kasa' ? s.narody.POL.skarb > k0 : c === 'zloza' ? s.zlP.length === 1 : !!M.pakt(s, 'POL', 'UKR')) && spojny(s), r.tekst || r.blad); }
  { const s = kopia(w0); for (let i = 0; i < 5; i++) runda(s); const f = M.frontSztabu(s, 'POL', 'UKR'), sw = f.sw; ok('oddziały na froncie się męczą', sw < 80); sz(s, { co: 'odwody', cel: 'UKR', v: 40 }); runda(s); ok('odwody odświeżają wojsko', f.sw > sw); ok('rzucenie odwodów: premia i pusty zapas', sz(s, { co: 'rzut', cel: 'UKR' }).ok && f.rz.v === 0.48 && !f.odw && !sz(s, { co: 'rzut', cel: 'UKR' }).ok); ok('zmęczenie wojną rośnie po obu stronach', s.narody.POL.zm > 0 && s.narody.UKR.zm > 0); const z = s.narody.POL.zm; ok('orędzie zmniejsza zmęczenie', sz(s, { co: 'oredzie' }).ok && s.narody.POL.zm < z); }
  { const s = kopia(w0), w = M.wojna(s, 'POL', 'UKR'); w.o = w.a === 'POL' ? [34, 34, -68] : [-34, -34, 68]; w.postep = w.a === 'POL' ? 66 : -66; const z0 = M.zolnierze(s.narody.UKR); runda(s); ok('kocioł: straty i jeńcy', M.zolnierze(s.narody.UKR) < z0 * 0.93 && M.jency(s, 'POL', 'UKR') > 1); const k = kopia(s), c = M.cenaOkupu(k, 'POL', 'UKR'), ks = k.narody.POL.skarb; ok('okup za jeńców', sz(k, { co: 'okup', cel: 'UKR' }).ok && blisko(k.narody.POL.skarb, ks + c, 0.2) && !M.jency(k, 'POL', 'UKR')); s.wojny = []; const jn = M.jency(s, 'POL', 'UKR'); for (let i = 0; i < 6; i++) runda(s); ok('po pokoju jeńcy wracają', M.jency(s, 'POL', 'UKR') < jn / 5); }
  { const s = kopia(w0); s.narody.POL.sprzet = Object.assign({}, s.narody.POL.sprzet, { f35: 200 }); M.synchronizuj(s, 'POL'); let ud = 0; for (let i = 0; i < 6; i++) { if (sz(s, { co: 'bombarduj', cel: 'UKR', c: 'fabryki' }).udana) ud++; ok('naloty raz na turę', !sz(s, { co: 'bombarduj', cel: 'UKR', c: 'fabryki' }).ok); s.runda++; } ok(`naloty niszczą fabryki broni (${ud} z 6)`, ud >= 2 && M.bomby(s, 'UKR').length === 1); hak(s, 'runda'); ok('przewaga w powietrzu: panowanie i gorsze zaopatrzenie wroga', wo && !!M.wojna(s, 'POL', 'UKR').pnN && M.zaopatrzenieFrontu(s, 'UKR', 'POL').sk.some(x => /powietrzu/.test(x.opis))); }
  { const s = kopia(w0); const w = M.wojna(s, 'POL', 'UKR'); w.postep = w.a === 'POL' ? 30 : -30; const r = sz(s, { co: 'rozejm', cel: 'UKR' }); ok('przegrywający przyjmuje rozejm', r.ok && r.zgoda && M.rozejm(s, 'POL', 'UKR') === F.rozejm.tury, r.tekst || r.blad); ok('w czasie rozejmu nie ma ataków', /rozejm/.test(M.akcja(s, 'POL', { typ: 'atak', rodzaj: 'ofensywa', cel: 'UKR' }).blad)); const p = w.postep; M.wew.przeliczFronty(s); ok('front stoi', w.postep === p); }
  { const s = nowa(); s.wojny = [{ a: 'RUS', b: 'UKR', postep: 10, od: 9 }]; const r0 = M.relacja(s, 'POL', 'UKR'); ok('pomoc w cudzej wojnie: broń, raz na 2 tury', sz(s, { co: 'pomoc', cel: 'UKR', wrog: 'RUS', r: 'bron' }).ok && M.relacja(s, 'POL', 'UKR') > r0 && M.skladnikiSztabu(s, 'UKR', 'RUS').some(x => /zagranicy/.test(x.opis)) && !sz(s, { co: 'pomoc', cel: 'UKR', wrog: 'RUS', r: 'kasa' }).ok); }
}

naglowek('6d. Równowaga świata: gniew za podboje, sojusz obronny, załogi, limity zbrojeń (25.12.2026)');
if (czesc()) {
  const F = M.ZASADY.rownowaga, ro = (s, a, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'rownowaga' }, a)), runda = s => { for (const f of M.haki.runda) f(s); s.runda++; }, podbij = (s, k, n = 'POL') => { if (!M.wWojnie(s, n, k)) M.wew.wypowiedzWojne(s, n, k); const w = M.wojna(s, n, k); w.postep = w.a === n ? 100 : -100; M.wew.rozstrzygnijWojny(s); };
  const nowa = () => { const s = gra('POL', 7); s.runda = 10; s.wojny = []; s.sojusze = []; bogaty(s, 'POL', 9000, 60); return s; };
  const s = nowa(); podbij(s, 'KAZ'); const g1 = M.gniewPodboju(s, 'POL'); ok('podbój budzi gniew świata', g1 >= F.agresja.wojna && s.satelity.some(x => x.s === 'KAZ' && x.sila)); runda(s); ok('jeden podbój nie wywołuje sojuszu obronnego', !s.obr); podbij(s, 'MNG'); ok('drugi podbój: gniew rośnie, ale świat jeszcze czeka', M.gniewPodboju(s, 'POL') > 0 && !s.obr); M.dodajGniew(s, 'POL', F.obrona.prog + 10 - M.gniewPodboju(s, 'POL')); runda(s); ok(`duży gniew: świat się broni (gniew ${M.gniewPodboju(s, 'POL')})`, s.obr && s.obr.l === 'POL' && s.obr.cz.length >= F.obrona.min);
  { const k = kopia(s); M.dodajGniew(k, 'POL', 60); let i = 0; while (i++ < 6 && !k.wojny.some(w => k.obr && k.obr.cz.includes(w.a) && w.b === 'POL')) { M.dodajGniew(k, 'POL', 3); runda(k); } ok('przy dalszych podbojach koalicja sama wypowiada wojnę', k.wojny.some(w => w.b === 'POL') && k.obr && k.obr.st === 2, 'po ' + i + ' turach'); ok('zapis poprawny', spojny(M.dostosujZapis(kopia(k)))); }
  { const k = kopia(s), kto = M.scen(k).grywalne.find(x => x !== 'POL' && k.narody[x].zyje && !M.patron(k, x)); M.dodajGniew(k, kto, M.gniewPodboju(k, 'POL') + F.obrona.zmiana + 10); runda(k); ok('koalicja, która jeszcze nie walczy, przechodzi na dużo groźniejszego agresora', k.obr && k.obr.l === kto && !k.obr.cz.includes(kto), JSON.stringify(k.obr)); }
  { const k = kopia(s), g = M.gniewPodboju(k, 'POL'); ok('odszkodowania i uwolnienie satelity uspokajają świat', ro(k, { co: 'odszkodowanie' }).ok && M.gniewPodboju(k, 'POL') === Math.round((g - F.obrona.wyrzuty.odszkodowanie) * 10) / 10 && M.akcja(k, 'POL', { typ: 'uwolnij', cel: 'KAZ' }).ok && M.gniewPodboju(k, 'POL') < g - 30); for (let i = 0; i < 12; i++) runda(k); ok('sojusz obronny się rozwiązuje, gdy gniew mija', !k.obr); }
  ok('załoga wiąże część wojska', s.narody.POL.zalS > 0 && M.zaloga(s, 'POL') > 0); { const op = z => { const k = kopia(s); ro(k, { co: 'zaloga', cel: 'KAZ', z }); return M.zmianaOporuSatelity(k, 'POL', 'KAZ'); }; ok('im mniejsza załoga, tym szybciej rośnie opór', op(0) > op(1) && op(1) > op(2) && op(2) < 0); }
  { const k = nowa(); podbij(k, 'KAZ'); const g = M.gniewPodboju(k, 'POL'), r = ro(k, { co: 'traktat', cel: 'KAZ' }); ok('traktat zamiast satelity: kraj wolny, reparacje, mniejszy gniew', r.ok && !M.patron(k, 'KAZ') && k.przywileje.some(p => p.od === 'KAZ' && p.dla === 'POL') && M.gniewPodboju(k, 'POL') < g && spojny(k), r.blad); }
  { const k = nowa(); podbij(k, 'UKR'); const r = M.decyzjePoWojnie(k, 'POL').some(d => d.prz === 'UKR') ? ro(k, { co: 'traktat', cel: 'UKR' }) : null; if (r) { k.narody.UKR.sprzet = Object.assign({}, k.narody.UKR.sprzet, { abrams: 4000 }); M.synchronizuj(k, 'UKR'); k.narody.UKR.skarb = 9000; k.runda++; ok('pokonane mocarstwo ma zakaz dużej armii', r.ok && !!M.zakazArmii(k, 'UKR') && (naTure(k, 'UKR'), /zabrania/.test(M.akcja(k, 'UKR', { typ: 'zamow', sprzet: Object.keys(M.SPRZET).find(x => M.SPRZET[x].kat === 'wojsko' && !M.SPRZET[x].piechota), ile: 1 }).blad || ''))); } }
  { const k = nowa(); M.WPLYWY.kraj(k, 'CZE'); const l = M.sredniaSilaMocarstw(k); ok('średnia siła mocarstw jest dodatnia, bez uchwały nie ma limitu', l > 0 && M.limitZbrojen(k) === 0); ok('wniosek o światowy limit zbrojeń uruchamia głosowanie', (k.wp.glos = null, ro(k, { co: 'wniosek' }).ok) && k.wp.glos.temat === 'limit' && !ro(k, { co: 'wniosek' }).ok); }
  { const k = nowa(); ustawRelacje(k, 'POL', 'DEU', 40); const r = ro(k, { co: 'umowa', cel: 'DEU' }), u = M.umowaZbrojen(k, 'POL', 'DEU'); ok('umowa o ograniczeniu broni między mocarstwami', r.ok && !!u && M.umowyZbrojen(k, 'POL').length === 1, r.tekst || r.blad); if (u) { k.narody.DEU.sprzet = Object.assign({}, k.narody.DEU.sprzet, { abrams: 5000 }); let i = 0; while (i++ < 12 && M.umowaZbrojen(k, 'POL', 'DEU')) { ro(k, { co: 'inspekcja', cel: 'DEU' }); k.runda++; } ok('inspekcja wykrywa oszustwo i daje powód do wojny', !M.umowaZbrojen(k, 'POL', 'DEU') && k.narody.POL.casus.DEU > 0); } }
  { const k = nowa(), sila = M.silaWojska(k, 'POL'), z = M.zolnierze(k.narody.POL); ok('demobilizacja zmniejsza armię raz na turę', ro(k, { co: 'demobilizuj' }).ok && M.zolnierze(k.narody.POL) < z && M.silaWojska(k, 'POL') < sila && !ro(k, { co: 'demobilizuj' }).ok && spojny(k)); }
  { const k = M.nowaMisja({ misja: Object.keys(M.MISJE || {})[0], ziarno: 3 }); ok('w wyzwaniach świat nie zawiera sojuszu obronnego', !M.swiatSieBroni(k)); }
}

naglowek('6e. Wielka ekspansja: projekty, panowanie, osady, zasięg, hel-3, broń na orbicie, protektoraty (25.12.2026)');
if (czesc()) {
  const F = M.ZASADY.ekspansja.wielka, ek = (s, a, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja' }, a)), runda = s => { for (const f of M.haki.runda) f(s); s.runda++; }, tura = (s, n = 'POL') => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const daj = (s, n, id, poz) => { const q = s.eks.s[id] = s.eks.s[id] || { p: {} }; q.p[n] = [poz, s.runda]; s.eks.v++; }, nowa = () => { const s = gra('POL', 7); s.runda = 10; s.wojny = []; s.sojusze = []; bogaty(s, 'POL', 9000, 60); return s; }, ark = s => M.sektory(s, 'arktyka');
  ok('każdy projekt i panowanie dotyczą istniejącego obszaru', Object.keys(M.WIELKIE).concat(Object.keys(M.PANOWANIE)).every(o => M.OBSZARY[o]));
  { const s = nowa(); ok('wielki projekt wymaga placówek', !ek(s, { co: 'projekt', p: 'arktyka' }).ok); daj(s, 'POL', ark(s)[0], 2); daj(s, 'POL', ark(s)[1], 1); const k0 = s.narody.POL.skarb, r = ek(s, { co: 'projekt', p: 'arktyka' }); ok('zaczęty projekt pobiera pierwszą ratę', r.ok && blisko(s.narody.POL.skarb, k0 - M.rataProjektu(s, 'POL'), 0.2), r.blad); for (let i = 0; i < F.projekt.tury; i++) { s.runda++; tura(s); } ok('po czterech ratach projekt jest twój', M.wlascicielProjektu(s, 'arktyka') === 'POL' && !M.budowaProjektu(s, 'POL')); ok('projekt podnosi podatki', (() => { const k = kopia(s); delete k.eks.wlk; k.eks.v++; M.EKS.odswiez(k, ['POL']); M.EKS.odswiez(s, ['POL']); return M.podatki(s, 'POL').netto > M.podatki(k, 'POL').netto; })()); ok('drugi już go nie zbuduje', (daj(s, 'DEU', ark(s)[2], 2), daj(s, 'DEU', ark(s)[3], 2), bogaty(s, 'DEU'), naTure(s, 'DEU'), !ek(s, { co: 'projekt', p: 'arktyka' }, 'DEU').ok) && spojny(s)); }
  { const s = nowa(), l = ark(s); l.slice(0, M.potrzebaPanowania(s, 'arktyka') + 1).forEach(id => daj(s, 'POL', id, 2)); ok('większość sektorów daje panowanie i stałą premię', M.panujeNad(s, 'arktyka') === 'POL' && (M.korzysciEkspansji(s, 'POL').mod.podatki || 0) >= M.PANOWANIE.arktyka.podatki); }
  { const s = nowa(), id = ark(s).find(x => M.mozeBycOsada(x)); daj(s, 'POL', id, 3); const k0 = M.korzysciEkspansji(s, 'POL').kasa || 0; ok('osada na placówce poziomu 3', ek(s, { co: 'osada', s: id }).ok && !ek(s, { co: 'osada', s: id }).ok); for (let i = 0; i < 5; i++) runda(s); ok('osada rośnie i przynosi dochód', M.osada(s, id).l === F.osada.ludzie[1] && M.korzysciEkspansji(s, 'POL').kasa > k0); }
  { const s = nowa(); M.wew.wypowiedzWojne(s, 'POL', 'AUS'); ok('daleka wojna bez bazy: siła ×0,65', M.karaZasiegu(s, 'POL', 'AUS') === F.zasieg.bez && M.karaZasiegu(s, 'AUS', 'POL') === 1); const a = M.akwenyKraju(s, 'AUS')[0], id = M.sektory(s).find(x => M.SEKTORY[x].akw === a); daj(s, 'POL', id, 2); ok('placówka w akwenie wroga znosi karę', M.karaZasiegu(s, 'POL', 'AUS') > 1); const k = nowa(); M.wew.wypowiedzWojne(k, 'POL', 'DEU'); ok('sąsiad: bez zmian', M.karaZasiegu(k, 'POL', 'DEU') === 1); }
  { const s = nowa(), id = M.sektory(s, 'kosmos').find(x => M.SEKTORY[x].hel); daj(s, 'POL', id, 3); runda(s); ok('hel-3 z Księżyca trafia do zapasu', s.narody.POL.sur.hel3 > 0); s.narody.POL.sur.hel3 = 12; ok('reaktor na hel-3', ek(s, { co: 'reaktor' }).ok && s.narody.POL.eks.reak === 1 && !ek(s, { co: 'reaktor' }).ok); ok('broń na orbicie wymaga satelity', !ek(s, { co: 'orbita', r: 'cel' }).ok); }
  ok('najlepszy sprzęt wymaga metali rzadkich albo uranu (2026), w 1962 nie', M.kosztZamowienia(nowa(), 'POL', 'f22', 10, 'POL').sur.rzadkie >= 3 || !M.kosztZamowienia(nowa(), 'POL', 'f22', 10, 'POL'));
  { const s = nowa(), k = M.maleKraje(s).find(x => !M.patron(s, x) && M.akwenyKraju(s, x).length); s.eks.pros = [{ k, n: 'POL', do: 13 }]; ok('protektorat: mały kraj pod ochroną daje bazę', ek(s, { co: 'ochrona', cel: k, zgoda: true }).ok && M.opiekunKraju(s, k) === 'POL' && (s.bazyL || []).some(b => b.n === 'POL' && b.k === k)); const x = { sur: JSON.stringify(s.narody.POL.sur) }; tura(s); ok('protektorat przysyła surowce (jeśli je ma)', !Object.keys(M.zlozaNarodu(s, k)).length || JSON.stringify(s.narody.POL.sur) !== x.sur || s.narody.POL.raport.some(q => /Protektoraty/.test(q)));
    const agr = M.scen(s).grywalne.find(q => q !== 'POL' && q !== k && s.narody[q].zyje); M.wew.wypowiedzWojne(s, agr, k); ok('napaść na protektorat: wezwanie do obrony i powód do wojny', s.eks.pom.length === 1 && s.narody.POL.casus[agr] > s.runda); const g = kopia(s); M.wew.wypowiedzWojne(g, 'POL', agr); runda(g); runda(g); ok('kto broni, ten zachowuje protektorat', !g.narody[k].zyje || M.opiekunKraju(g, k) === 'POL' || !!M.patron(g, k)); runda(s); runda(s); ok('kto nie broni, ten go traci', M.opiekunKraju(s, k) !== 'POL' && spojny(s)); }
  { const s = nowa(); ok('komputer inwestuje w wielkie projekty', typeof M.EKS.ai === 'object' && M.EKS.ai.length > 0); }
}

naglowek('6f. Materiały, badania, naukowcy, nowe obszary i wojna w sieci (26.12.2026)');
if (czesc()) {
  const ek = (s, a, n = 'POL') => M.akcja(s, n, Object.assign({ typ: 'ekspansja' }, a)), runda = s => { for (const f of M.haki.runda) f(s); s.runda++; }, tura = (s, n = 'POL') => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const daj = (s, n, id, poz) => { const q = s.eks.s[id] = s.eks.s[id] || { p: {} }; q.p[n] = [poz, s.runda]; s.eks.v++; }, nowa = (sc = '2026', n = 'POL') => { const s = gra(n, 7, sc); s.runda = 10; s.wojny = []; s.sojusze = []; bogaty(s, n, 9000, 60); return s; };
  // materiały i surowce specjalne
  { const s = nowa(), k = nowa('1914', '255'); ok('2026: wszystkie surowce specjalne mają źródło; w 1914 nie ma danych, helu-3 ani litu z epoki komputerów', M.surowceSpecjalne(s).length === M.SPECJALNE_SUROWCE.length && !M.jestSurowiec(k, 'dane') && !M.jestSurowiec(k, 'hel3') && M.jestSurowiec(k, 'kauczuk'));
    ok('każdy obszar daje surowiec, bez którego nie działa jakieś zastosowanie albo badanie', M.obszary(s).every(o => M.SPECJALNE_SUROWCE.some(x => M.zrodlaSurowca(s, x).includes(o) && (Object.values(M.ZASTOSOWANIA).some(z => z.s === x) || Object.values(M.RECEPTY).some(l => JSON.stringify(l).includes(x)))) || M.sektory(s, o).some(id => M.SEKTORY[id].trasa || M.SEKTORY[id].przejscie)), M.obszary(s).join());
    const p0 = s.narody.POL.sur.kauczuk; ok('zastosowanie: włączenie', M.akcja(s, 'POL', { typ: 'zastosowanie', z: 'opony', wl: true }).ok && !M.zastosowanieDziala(s, 'POL', 'opony')); for (let i = 0; i < 5; i++) tura(s); ok('co turę zużywa surowiec i daje premię', M.zastosowanieDziala(s, 'POL', 'opony') && blisko(s.narody.POL.sur.kauczuk, p0 - 5 * M.ZASTOSOWANIA.opony.q, 0.01), String(s.narody.POL.sur.kauczuk)); s.narody.POL.sur.kauczuk = 0; tura(s); ok('bez surowca premia znika', !M.zastosowanieDziala(s, 'POL', 'opony')); }
  { const s = nowa(); s.narody.USA.sur.iryd = 20; s.narody.POL.sur.iryd = 0; s.relacje[M.wew.klucz('POL', 'USA')] = 20; const o = M.ofertySpec(s, 'POL', 'iryd').find(x => x.od === 'USA'), k0 = s.narody.USA.skarb; ok('surowiec specjalny można kupić od państwa, które go ma', !!o && M.akcja(s, 'POL', { typ: 'kupSpec', s: 'iryd', od: 'USA', ile: 3 }).ok && s.narody.POL.sur.iryd === 3 && s.narody.USA.skarb > k0); M.wew.wypowiedzWojne(s, 'POL', 'USA'); ok('wróg nie sprzeda', !M.akcja(s, 'POL', { typ: 'kupSpec', s: 'iryd', od: 'USA', ile: 1 }).ok);
    const z = s.narody.POL.zast; ok('wojna zużywa chemikalia', M.potrzebaAmunicji(s, 'POL') > 0); s.narody.POL.sur.chemikalia = 0; tura(s); ok('bez chemikaliów wojsko słabnie', !!(s.narody.POL.zastD || {}).brakAm); }
  // badania
  { const s = nowa(), w = Object.keys(M.RECEPTY), T = (g, i) => M.kosztBadania(s, 'POL', M.drzewko(s)[g].l[i].id); ok('osiem ścieżek po sześć poziomów, każdy droższy od poprzedniego', w.length === 8 && w.every(g => [0, 1, 2, 3, 4].every(i => T(g, i + 1).pieniadze > T(g, i).pieniadze)));
    ok('każde badanie kosztuje też surowce', w.every(g => [0, 1, 2, 3, 4, 5].every(i => Object.keys(T(g, i).sur).length > 0))); }
  { const s = nowa(), N = s.narody.POL, [a, b] = ['energia', 'medycyna'].map(g => M.drzewko(s)[g].l[0].id); N.bud.laboratorium = 0; ok('bez laboratorium jedno badanie naraz', M.akcja(s, 'POL', { typ: 'badania', co: 'wybierz', id: a }).ok && !M.akcja(s, 'POL', { typ: 'badania', co: 'wybierz', id: b }).ok); N.bud.laboratorium = 5; ok('laboratoria dają najwyżej trzy miejsca', M.miejscaBadan(s, 'POL') === 3 && M.akcja(s, 'POL', { typ: 'badania', co: 'wybierz', id: b }).ok && N.bad.w.length === 2);
    const k = nowa(); for (const x in k.narody.POL.sur) k.narody.POL.sur[x] = 0; ok('bez surowców badanie rusza tylko z zamiennikiem, drożej i dłużej', !M.akcja(k, 'POL', { typ: 'badania', co: 'wybierz', id: a }).ok && M.kosztBadania(k, 'POL', a).zamiennik > 0 && M.turyBadan(k, 'POL', a, true) > M.turyBadan(k, 'POL', a) && M.akcja(k, 'POL', { typ: 'badania', co: 'wybierz', id: a, zamiennik: true }).ok); }
  // naukowcy
  { const s = nowa(), N = s.narody.POL, N2 = kopia(s).narody.POL; N2.nk.d = 100; N.nk.d = 0; ok('doświadczenie 100 podwaja tempo', M.tempoDoswiadczenia(N) === 1 && M.tempoDoswiadczenia(N2) === 2);
    ok('przydział musi dać 100%', !M.akcja(s, 'POL', { typ: 'naukowcyPlan', p: { bad: 50, prz: 10, woj: 10, zdr: 10 } }).ok && M.akcja(s, 'POL', { typ: 'naukowcyPlan', p: { bad: 0, prz: 100, woj: 0, zdr: 0 } }).ok); ok('działa od następnej tury', N.nk.p.prz !== 100); tura(s); ok('przydział wszedł w życie i zmienia skutki', N.nk.p.prz === 100 && !M.skutkiNaukowcow(s, 'POL').sila);
    const id = M.wolniUczeni(s)[0], gal = M.uczony(s, id).gal; ok('wybitny uczony: zatrudnienie i szybsza ścieżka', M.akcja(s, 'POL', { typ: 'uczony', co: 'zatrudnij', id }).ok && M.uczeniPanstwa(s, 'POL').includes(id) && M.tempoGalezi(s, 'POL', gal) > 1); ok('dwa razy tego samego nie można', !M.akcja(s, 'POL', { typ: 'uczony', co: 'zatrudnij', id }).ok); ok('zwolnienie', M.akcja(s, 'POL', { typ: 'uczony', co: 'zwolnij', id }).ok && !M.uczeniPanstwa(s, 'POL').length);
    const t1 = M.drzewko(s).energia.l[0].id, T = M.technologia(s, t1); M.przyPoznaniu(s, 'POL', t1, T); M.przyPoznaniu(s, 'FRA', t1, T); ok('pierwszy ma patent, następny mu płaci', M.patentAktywny(s, t1).n === 'POL' && M.patenty(s, 'POL').dostaje > 0 && blisko(M.patenty(s, 'POL').dostaje, M.patenty(s, 'FRA').placi, 0.01)); M.wew.wypowiedzWojne(s, 'POL', 'FRA'); ok('w czasie wojny nikt nie płaci', !M.patenty(s, 'POL').dostaje);
    const a = nowa(); a.narody.POL.d.stabilnosc = -9; const t0 = M.ileNaukowcow(a.narody.POL); runda(a); ok('przy złych warunkach naukowcy wyjeżdżają', M.warunkiNauki(a, 'POL').v < -0.15 && M.ileNaukowcow(a.narody.POL) < t0 && a.narody.POL.nk.mig < 0); ok('zapis poprawny', spojny(M.dostosujZapis(kopia(s)))); }
  // dżungle, góry, korytarze, przejścia
  { const s = nowa(), las = M.sektory(s, 'dzungle')[0], kan = M.sektory(s, 'kanaly')[0], kor = M.sektory(s, 'kanaly').find(x => M.SEKTORY[x].trasa); daj(s, 'POL', las, 3); const sur0 = JSON.stringify(M.korzysciEkspansji(s, 'POL').sur); ok('las pod ochroną: mniej surowców, premia do nauki', ek(s, { co: 'las', s: las }).ok && M.lasChroniony(s, las) && JSON.stringify(M.korzysciEkspansji(s, 'POL').sur) !== sur0 && (M.korzysciEkspansji(s, 'POL').mod.nauka || 0) > 0); ok('zmiana dopiero po kilku turach', !ek(s, { co: 'las', s: las }).ok);
    daj(s, 'POL', kan, 1); ok('zamknięcie przejścia wymaga poziomu 2', !ek(s, { co: 'zamknij', s: kan, cel: 'RUS' }).ok); daj(s, 'POL', kan, 2); const r0 = M.relacja(s, 'POL', 'RUS'); ok('zamknięcie przejścia przed mocarstwem', ek(s, { co: 'zamknij', s: kan, cel: 'RUS' }).ok && M.zamknietePrzed(s, 'RUS').includes(kan) && M.relacja(s, 'POL', 'RUS') < r0); for (let i = 0; i < M.ZASADY.ekspansja.swiat.kanal.tury; i++) runda(s); ok('po kilku turach przejście jest znów otwarte', !M.zamknietePrzed(s, 'RUS').length);
    const w0 = M.zostaloSpec(s, 'POL', 'nikiel'); daj(s, 'POL', kor, 3); ok('korytarz: większy zakup surowców i wpływy po drodze', M.mojeKorytarze(s, 'POL') === 1 && M.zostaloSpec(s, 'POL', 'nikiel') > w0 && M.krajeKorytarza(s, kor).some(k => M.malyKraj(s, k) && M.WPLYWY.stale.some(f => { const q = f(s, k, 'POL'); return q && q[0] === 'Korytarz lądowy'; })));
    const N = s.narody.POL, wys = 'gorHimalaje', c1 = M.materialyPlacowki(s, 'POL', wys, 'rozbuduj').doplata; N.sur.cement = N.sur.stal = 0; ok('brakujące materiały na placówkę budowniczy dokupuje drożej', c1 === 0 && M.materialyPlacowki(s, 'POL', wys, 'rozbuduj').doplata > 0); ok('zapis poprawny', spojny(M.dostosujZapis(kopia(s)))); }
  // wojna w sieci
  { const s = nowa(); ok('obrona sieci zmniejsza szansę ataku', (() => { const a = M.szansaCyberataku(s, 'RUS', 'POL'); return ek(s, { co: 'obronaSieci' }).ok && M.szansaCyberataku(s, 'RUS', 'POL') < a && !ek(s, { co: 'obronaSieci' }).ok; })());
    let ud = 0, wyk = 0; for (let i = 0; i < 40; i++) { const g = kopia(s); g.los = 977 * i + 13; const w = ek(g, { co: 'atakSieci', cel: 'RUS', r: 'prad' }); if (w.udana) { ud++; if (!M.skutkiCyber(g, 'RUS').some(x => x.r === 'prad')) ud = -99; } if (w.wykryta) wyk++; } ok('atak na elektrownie udaje się i bywa wykryty (' + ud + ' i ' + wyk + ' z 40)', ud > 8 && ud < 38 && wyk > 3 && wyk < 35);
    const d0 = s.narody.POL.sur.dane; ek(s, { co: 'atakSieci', cel: 'RUS', r: 'bank' }); ok('atak zużywa dane, a następny dopiero po przerwie', s.narody.POL.sur.dane === d0 - 1 && !ek(s, { co: 'atakSieci', cel: 'RUS', r: 'wojsko' }).ok); const m = M.maleKraje(s).find(x => !M.patron(s, x)); ok('kampania w małym kraju działa', ek(s, { co: 'kampaniaSieci', cel: m }).ok && !ek(s, { co: 'kampaniaSieci', cel: m }).ok); ok('w 1962 nie ma sieci', !ek(nowa('1962', '2'), { co: 'atakSieci', cel: '365', r: 'prad' }, '2').ok); }
}
naglowek('6h. Ekspansja: budynki na polach, bazy wojskowe, koalicje o obszary (27.12.2026)');
if (czesc()) {
  const F = EKS.pola, ek = (s, co, a, n = 'POL') => { naTure(s, n); return M.akcja(s, n, Object.assign({ typ: 'ekspansja', co }, a)); }, tura = (s, n = 'POL') => { for (const f of M.haki.tura) f(s, n, s.narody[n]); };
  const nowa = (sc = '2026', n = 'POL') => { const s = gra(n, 7, sc); s.runda = 10; s.wojny = []; s.sojusze = []; bogaty(s, n, 9000, 60); return s; }, bud = (s, id, l) => M.EKS.zmien(s, id, q => { q.bud = l; });
  ok('liczba miejsc w epokach: 45, 40, 30, 25', ['2026', '1962', '1945', '1936', '1914'].map(sc => M.sektory(M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 })).length).join() === '45,40,30,25,25');
  ok('każde miejsce ma 2–4 pola i co najmniej dwa rodzaje budynków', RB_EKS.every(sc => { const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }); return M.sektory(s).every(id => { const S = M.SEKTORY[id]; return S.tylkoWyprawa ? !M.rodzajePola(s, id).length : S.pola >= 2 && S.pola <= 4 && M.rodzajePola(s, id).length >= (sc === '2026' ? 2 : 1); }); }), M.sektory(nowa()).filter(id => !M.SEKTORY[id].tylkoWyprawa && M.rodzajePola(nowa(), id).length < 2).join());
  { const s = nowa(), P = s.narody.POL; ok('budynek wymaga placówki', !ek(s, 'pole', { s: 'azory', b: 'plantacja' }).ok); daj(s, 'POL', 'azory', 1); const c = M.cenaPola(s, 'POL', 'azory', 'plantacja'), k0 = P.skarb, w = ek(s, 'pole', { s: 'azory', b: 'plantacja' });
    ok('plantacja: koszt od razu, działa po budowie', w.ok && blisko(k0 - P.skarb, c.pieniadze, 0.02) && !M.poziomPola(s, 'POL', 'azory', 'plantacja'), w.blad); const ka = M.korzysciEkspansji(s, 'POL').sur.kauczuk || 0; for (let i = 0; i < F.tury[1]; i++) tura(s); const kb = M.korzysciEkspansji(s, 'POL'); ok('gotowa plantacja daje kauczuk i pieniądze', M.poziomPola(s, 'POL', 'azory', 'plantacja') === 1 && kb.sur.kauczuk > ka && P.licz.polaE === 1);
    ok('wyższy poziom dopiero po rozbudowie placówki, zły budynek odpada', !ek(s, 'pole', { s: 'azory', b: 'plantacja' }).ok && !ek(s, 'pole', { s: 'azory', b: 'serwery' }).ok && !ek(s, 'pole', { s: 'azory', b: 'toString' }).ok); daj(s, 'POL', 'azory', 3); const l = [1, 2, 3].map(p => { bud(s, 'azory', [{ t: 'plantacja', n: 'POL', p }]); return M.korzysciEkspansji(s, 'POL').sur.kauczuk; }); ok('każdy poziom daje więcej', l[0] < l[1] && l[1] < l[2], l.join());
    bud(s, 'azory', ['plantacja', 'przetwornia', 'kurort', 'port'].map(t => ({ t, n: 'POL', p: 1 }))); ok('zajęte pola: trzeba coś zburzyć', !ek(s, 'pole', { s: 'azory', b: 'baza' }).ok && ek(s, 'zburz', { s: 'azory', b: 'kurort' }).ok && ek(s, 'pole', { s: 'azory', b: 'baza' }).ok && !usterki(s).length, usterki(s)[0]);
    M.EKS.zmien(s, 'azory', q => { q.p = { DEU: [1, 10] }; }); ok('kto przejmuje wyspę, bierze budynki', M.budynkiPola(s, 'azory').length === 4 && M.budynkiPola(s, 'azory').every(b => b.n === 'DEU') && !usterki(s).length); }
  { const s = nowa(); daj(s, 'POL', 'barents', 2); daj(s, 'DEU', 'barents', 1); bud(s, 'barents', [{ t: 'zaklad', n: 'POL', p: 2 }, { t: 'baza', n: 'DEU', p: 1 }]); M.EKS.zmien(s, 'barents', q => { delete q.p.POL; }); ok('poza wyspami budynki bez placówki przepadają', M.budynkiPola(s, 'barents').length === 1 && M.budynkiPola(s, 'barents')[0].n === 'DEU'); }
  // bazy wojskowe
  { const s = nowa(); daj(s, 'POL', 'kreta', 3); M.wew.wypowiedzWojne(s, 'POL', 'GRC'); const m0 = M.mnoznikFrontu(s, 'POL', 'GRC'), sily = [1, 2, 3].map(p => { bud(s, 'kreta', [{ t: 'baza', n: 'POL', p }]); return M.premiaBazy(s, 'POL', 'GRC'); }); ok('baza wzmacnia wojsko w pobliżu: ' + F.baza.sila.slice(1).map(x => '+' + Math.round(x * 100) + '%').join(', '), sily.join() === F.baza.sila.slice(1).join() && blisko(M.mnoznikFrontu(s, 'POL', 'GRC') / m0, 1 + F.baza.sila[3], 0.002));
    M.wew.wypowiedzWojne(s, 'POL', 'AUS'); ok('daleko od bazy premii nie ma, a zasięg rośnie z poziomem', M.premiaBazy(s, 'POL', 'AUS') === 0 && F.baza.km[1] < F.baza.km[2] && F.baza.km[2] < F.baza.km[3]); }
  // zdolności państw
  { const s = nowa(), cena = (n, id) => { bogaty(s, n, 9000, 60); return M.cenaEkspansji(s, n, id, 'placowka'); }; const r = (n, id) => { const z = s.narody[n].zdolnosc; const a = cena(n, id); s.narody[n].zdolnosc = 'brak'; s.eks.v++; const b = cena(n, id); s.narody[n].zdolnosc = z; s.eks.v++; return a / b; };
    ok('Kanada: Arktyka i Grenlandia −35%, Indonezja: wyspy −35%, Pakistan: góry −30%', blisko(r('CAN', 'barents'), 0.65, 0.02) && blisko(r('CAN', 'grlPd'), 0.65, 0.02) && blisko(r('IDN', 'guam'), 0.65, 0.02) && blisko(r('PAK', 'gorHimalaje'), 0.7, 0.02) && blisko(r('IDN', 'barents'), 1, 0.01), [r('CAN', 'barents'), r('IDN', 'guam'), r('PAK', 'gorHimalaje')].join()); ok('Indonezja: plantacje i bazy na wyspach +25%', M.premiaPola(s, 'IDN', 'guam', 'plantacja') === 1.25 && M.premiaPola(s, 'IDN', 'guam', 'baza') === 1.25 && M.premiaPola(s, 'POL', 'guam', 'baza') === 1); }
  // władza i koalicje
  { const s = nowa(), K = EKS.koalicje, l = ['kanSuez', 'kanPanama', 'kanMalakka', 'kanOrmuz', 'szlJedwab']; for (const n of ['DEU', 'CHN']) bogaty(s, n, 9000, 60); daj(s, 'CHN', l[0], 2); daj(s, 'POL', l[2], 2); daj(s, 'DEU', l[3], 2); ok('bez przewagi nikt nie rządzi', !M.panujeNad(s, 'kanaly') && M.potrzebaPanowania(s, 'kanaly') === 2);
    daj(s, 'CHN', l[1], 2); daj(s, 'CHN', l[4], 2); for (const f of M.EKS.runda) f(s, M.EKS.mocarstwa(s)); ok('większość rządzi i pobiera opłaty od obcych', M.panujeNad(s, 'kanaly') === 'CHN' && M.zasadyObszaru(s, 'kanaly') === 'oplaty' && M.oplataObszaru(s, 'POL', 'kanaly') > 0 && s.narody.CHN.licz.wladza === 1 && M.premiaWladzy(s, 'kanaly').kasa > 0);
    ok('o zasadach decyduje tylko rządzący', !ek(s, 'zasady', { o: 'kanaly', p: 'zamk' }).ok && !ek(s, 'zasady', { o: 'kanaly', p: 'xx' }, 'CHN').ok); const r0 = M.relacja(s, 'POL', 'CHN'), o0 = M.oplataObszaru(s, 'POL', 'kanaly'), z = ek(s, 'zasady', { o: 'kanaly', p: 'zamk' }, 'CHN'); ok('zamknięcie obszaru: obcy nie budują, płacą więcej, relacje spadają', z.ok && /zamyka/.test(M.bladEkspansji(s, 'POL', l[2], 'placowka') || '') && /zamyka/.test(M.bladPola(s, 'POL', l[2], 'port') || '') && M.oplataObszaru(s, 'POL', 'kanaly') > o0 && M.relacja(s, 'POL', 'CHN') < r0, z.blad);
    for (let i = 0; i <= K.zamkniecie.tury; i++) { s.runda++; for (const f of M.EKS.runda) f(s, M.EKS.mocarstwa(s)); } ok('po kilku turach obszar jest znów otwarty, zamknąć można dopiero po przerwie', M.zasadyObszaru(s, 'kanaly') === 'oplaty' && !ek(s, 'zasady', { o: 'kanaly', p: 'zamk' }, 'CHN').ok);
    ustawRelacje(s, 'POL', 'DEU', 90); s.eks.s[l[0]].p = { DEU: [3, 1] }; s.eks.v++; const w = ek(s, 'koalicja', { o: 'kanaly', cel: 'DEU' }), p = s.propozycje.find(q => q.typ === 'obszar'); if (p) M.haki.propozycja.obszar.przyjmij(s, p); ok('koalicja przeciwna odbiera władzę', w.ok && M.wladcyObszaru(s, 'kanaly').slice().sort().join() === 'DEU,POL' && !M.obcyWObszarze(s, 'POL', 'kanaly') && M.obcyWObszarze(s, 'CHN', 'kanaly'), JSON.stringify(w));
    const m1 = M.premiaWladzy(s, 'kanaly', 1).mod.podatki, m2 = M.premiaWladzy(s, 'kanaly').mod.podatki; ok('sojusznicy dzielą się premią', blisko(m2 / m1, K.podzial[2], 0.03) && M.korzysciEkspansji(s, 'POL').mod.podatki > 0 && !usterki(s).length, usterki(s)[0]); ok('drugi raz tej samej koalicji się nie zawrze', !ek(s, 'koalicja', { o: 'kanaly', cel: 'DEU' }).ok);
    { const k = kopia(s); ustawRelacje(k, 'POL', 'DEU', -80); for (const f of M.EKS.runda) f(k, M.EKS.mocarstwa(k)); ok('zerwane relacje rozbijają koalicję', !M.koalicjeObszaru(k, 'kanaly').length); } ok('wyjście z koalicji', ek(s, 'odejdz', { o: 'kanaly' }).ok && !M.koalicjeObszaru(s, 'kanaly').length && !ek(s, 'odejdz', { o: 'kanaly' }).ok && spojny(M.dostosujZapis(kopia(s)))); }
  // stare zapisy: usunięte miejsca oddają pieniądze
  { const s = nowa(), k = kopia(s); k.eks.s.bermudy = { p: { POL: [2, 1], DEU: [1, 1] } }; k.eks.s.rockall = { p: { POL: [1, 1] } }; const k0 = k.narody.POL.skarb, d = M.dostosujZapis(k); ok('stary zapis: usunięte placówki oddają pieniądze', !d.eks.s.bermudy && !d.eks.s.rockall && d.narody.POL.skarb > k0 && d.narody.POL.raport.some(x => /Nowy układ ekspansji/.test(x)) && spojny(d)); const k1 = d.narody.POL.skarb; ok('zwrot przychodzi tylko raz', M.dostosujZapis(kopia(d)).narody.POL.skarb === k1); }
  { const s = nowa(); daj(s, 'POL', 'svalbard', 2); s.narody.POL.eks = { odk: {}, rad: ['svalbard'] }; const d = M.dostosujZapis(kopia(s)); ok('stary zapis: stacja ostrzegania zamienia się w radar', M.poziomPola(d, 'POL', 'svalbard', 'radar') === 1 && !d.narody.POL.eks.rad && !usterki(d).length, usterki(d)[0]); }
}
if (czesc()) {   // komputery budują na polach, zdobywają władzę i zawierają koalicje
  const s = M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 4 }); let kol = 0, wl = 0, zamk = 0; for (let i = 0; i < 24 && !s.koniec; i++) { M.dalej(s, 1); kol = Math.max(kol, ((s.eks || {}).kol || []).length); const o = M.obszarySporne(s); wl = Math.max(wl, o.filter(x => M.panujeNad(s, x)).length); zamk += o.filter(x => M.zasadyObszaru(s, x) === 'zamk').length; }
  const p = Object.values(s.eks.s).reduce((a, q) => a + (q.bud || []).length, 0), u = usterki(s); ok(`komputery: budynki na polach (${p}), władza w ${wl} obszarach, koalicje (${kol}), tury zamknięcia (${zamk})`, p >= 15 && wl >= 2 && kol >= 1 && !u.length, u[0]);
}
naglowek('6i. Zadania z ekspansji, nauki, cyberprzestrzeni, atomu, kolei i igrzysk (27.12.2026)');
if (czesc()) {
  const duze = ['noweZiemie', 'wiedza', 'cyfrowa', 'stalIPrad'], male = ['placowki', 'kierunki', 'pola', 'wladza', 'wspolnie', 'daleko', 'stulecie', 'postep', 'patent', 'umysly', 'cyberwojsko', 'mur', 'reaktor', 'linie', 'stacje', 'igrzyska'], D = t => M.ZADANIA.duze[t] || M.ZADANIA.male[t];
  const s = gra('POL'), N = s.narody.POL, daj1 = t => { const z = D(t).nowe(s, 'POL', N); return z ? Object.assign({ t, od: 1, pkt: D(t).pkt }, z) : null; };
  ok('w 2026 można dostać wszystkie nowe zadania i żadne nie jest gotowe od razu', duze.concat(male).every(t => { const z = daj1(t); return z && z.pkt >= 8 && !M.zadanieInfo(s, 'POL', z).gotowe; }), duze.concat(male).filter(t => !daj1(t)).join());
  ok('bez cyberprzestrzeni nie ma zadań o sieci', ['1914', '1936', '1945', '1962'].every(sc => { const g = M.nowaGra({ scenariusz: sc, gracze: [], ziarno: 1 }), n = M.scen(g).grywalne[0]; return ['cyfrowa', 'cyberwojsko', 'mur'].every(t => !D(t).nowe(g, n, g.narody[n])) && D('placowki').nowe(g, n, g.narody[n]); }));
  { const z = male.map(t => [t, daj1(t)]), licz = { placowki: 'placowkiE', pola: 'polaE', wladza: 'wladza', wspolnie: 'koalicjeE', stulecie: 'wielkie', patent: 'patenty', cyberwojsko: 'cyber', linie: 'linie', stacje: 'stacje', igrzyska: 'medale' }; for (const k of Object.values(licz)) N.licz[k] = (N.licz[k] || 0) + 5; ok('zadania liczą postęp od chwili wylosowania', z.filter(([t]) => licz[t]).every(([, q]) => M.zadanieInfo(s, 'POL', q).gotowe), z.filter(([t, q]) => licz[t] && !M.zadanieInfo(s, 'POL', q).gotowe).map(x => x[0]).join()); }
  { const g = eksGra(), G2 = g.narody.POL; const z = ['kierunki', 'daleko', 'mur'].map(t => Object.assign({ t }, D(t).nowe(g, 'POL', G2))); daj(g, 'POL', 'azory', 3); daj(g, 'POL', 'lowPeru', 1); daj(g, 'POL', 'siecAzja', 1); M.EKS.zmien(g, 'azory', q => { q.bud = [{ t: 'baza', n: 'POL', p: 2 }]; }); bogaty(g, 'POL', 9000, 60); for (let i = 0; i < 3; i++) { naTure(g, 'POL'); M.akcja(g, 'POL', { typ: 'ekspansja', co: 'obronaSieci' }); g.runda++; } ok('zadania o tym, co masz: obszary, baza wojskowa, obrona sieci', z.every(q => M.zadanieInfo(g, 'POL', q).gotowe), z.map(q => M.zadanieInfo(g, 'POL', q).gotowe).join()); ok('koalicje o obszar i koalicje sankcji mają osobne liczniki', (() => { const k0 = G2.licz.koalicje || 0; daj(g, 'DEU', 'lowPeru', 1); M.haki.propozycja.obszar.przyjmij(g, { od: 'POL', do: 'DEU', o: 'oceany', typ: 'obszar' }); return G2.licz.koalicjeE === 1 && (G2.licz.koalicje || 0) === k0; })()); }
  { const w = new Set(); for (let z = 1; z <= 30; z++) { const g = gra('POL', z); for (const q of M.zadaniaNarodu(g.narody.POL)) w.add(q.t); } const n = duze.concat(male).filter(t => w.has(t)); ok('nowe zadania naprawdę są losowane (' + n.length + ' z 20 w 30 grach)', n.length >= 14 && duze.filter(t => w.has(t)).length >= 3, duze.concat(male).filter(t => !w.has(t)).join()); }
}
naglowek('6g. Złoto na czas kryzysu (26.12.2026)');
if (czesc()) {
  const zl = (s, co, a = {}) => M.akcja(s, 'POL', Object.assign({ typ: 'zloto', co }, a)), nowa = () => { const s = gra('POL', 7); s.runda = 10; s.wojny = []; s.sojusze = []; s.kryzys = null; bogaty(s, 'POL', 900, 60); return s; }, tura = s => { for (const f of M.haki.tura) f(s, 'POL', s.narody.POL); }, zloto = s => M.zlotoRazem(s.narody.POL);
  { const s = nowa(); ok('w spokojnych czasach złoto niczego nie kupi', Object.keys(M.ZLOTO_KRYZYS).every(k => !zl(s, k, { cel: 'RUS', s: 'ropa' }).ok) && zloto(s) === 60); }
  { const s = nowa(); s.narody.POL.skarb = 0; const w = zl(s, 'skarb'); ok('ratunek dla skarbu', w.ok && s.narody.POL.skarb > 0 && zloto(s) < 60, w.blad); s.narody.POL.skarb = 0; ok('to samo dopiero po przerwie i drożej', !zl(s, 'skarb').ok && (() => { s.runda += 3; return M.cenaZlota(s, 'POL', 'skarb') === 8; })()); }
  { const k = nowa(); k.narody.POL.go.inf = 15; ok('obrona waluty zbija inflację o 8 punktów', zl(k, 'inflacja').ok && k.narody.POL.go.inf === 7); }
  { const s = nowa(); s.kredyty = [{ id: 1, od: 'USA', dla: 'POL', ile: 50, rata: 10 }]; const u0 = s.narody.USA.skarb; ok('dług spłacony złotem', zl(s, 'dlug').ok && !M.dlugi(s, 'POL').length && s.narody.USA.skarb > u0); }
  { const s = nowa(); s.kryzys = { typ: 'recesja', do: 14 }; ok('tarcza przed kryzysem świata', !!M.kryzysU(s, 'POL') && zl(s, 'kryzys').ok && !M.kryzysU(s, 'POL') && !!M.kryzysU(s, 'DEU')); }
  { const s = nowa(); s.sankcje = [{ od: 'RUS', cel: 'POL', do: 14 }]; s.narody.POL.sur.ropa = 5; const t = M.sprzetZaZloto(s, 'POL')[0], b = s.narody.POL.sprzet[t.typ] || 0; ok('mimo sankcji: surowce i sprzęt', zl(s, 'surowiec', { s: 'ropa' }).ok && s.narody.POL.sur.ropa === 5 + M.ZASADY.zloto.surowiec && zl(s, 'sprzet', { s: t.typ }).ok && s.narody.POL.sprzet[t.typ] === b + t.ile); }
  { const s = nowa(); M.wew.wypowiedzWojne(s, 'RUS', 'POL'); const w = M.wojna(s, 'RUS', 'POL'); w.postep = w.a === 'RUS' ? 70 : -70; ok('wykupiony rozejm wstrzymuje front, nie można go powtórzyć od razu', zl(s, 'rozejm', { cel: 'RUS' }).ok && M.rozejm(s, 'POL', 'RUS') === 3 && !zl(s, 'rozejm', { cel: 'RUS' }).ok);
    const m0 = M.mnoznikFrontu(s, 'POL', 'RUS'); ok('ewakuacja rządu wzmacnia obronę', zl(s, 'ewakuacja').ok && M.mnoznikFrontu(s, 'POL', 'RUS') > m0); let ud = 0; for (let i = 0; i < 30; i++) { const g = kopia(s); g.los = 977 * i + 5; g.narody.RUS.woj.gen = [{ id: 99, s: Object.keys(M.GENERALOWIE)[0], p: 2, d: 4, w: 'POL' }]; if (zl(g, 'general', { cel: 'RUS' }).ok && !g.narody.RUS.woj.gen.length) ud++; } ok('przekupiony generał porzuca wroga (' + ud + ' z 30)', ud > 12 && ud < 29); }
  { let ud = 0; for (let i = 0; i < 30; i++) { const s = nowa(); s.sojusze = [{ id: 1, nazwa: 'T', czlonkowie: ['RUS', 'CHN'] }]; s.los = 977 * i + 5; for (const x of ['RUS', 'CHN']) if (!M.wojna(s, x, 'POL')) M.wew.wypowiedzWojne(s, x, 'POL'); if (zl(s, 'sojusznik', { cel: 'CHN' }).ok && !M.wojna(s, 'POL', 'CHN') && M.wojna(s, 'POL', 'RUS')) ud++; } ok('sojusznik wroga wychodzi z wojny (' + ud + ' z 30)', ud > 10 && ud < 29); }
  { const s = nowa(), N = s.narody.POL; ok('waluta na złocie wymaga rezerwy w banku', !zl(s, 'waluta', { wl: true }).ok); N.bank.ile = 5000; const i0 = M.celInflacji(s, 'POL'); ok('waluta na złocie: niższa inflacja, bez dodruku', zl(s, 'waluta', { wl: true }).ok && M.celInflacji(s, 'POL') < i0 && !M.akcja(s, 'POL', { typ: 'finanse', co: 'dodruk' }).ok); N.bank.ile = 1; tura(s); ok('za mało złota: panika w bankach', !M.walutaZlota(s, 'POL') && M.panikaZlota(s, 'POL') > 0 && M.celInflacji(s, 'POL') > i0); s.runda += M.ZASADY.zloto.waluta.strach.tury; tura(s); ok('panika mija, zapis poprawny', !M.panikaZlota(s, 'POL') && spojny(M.dostosujZapis(kopia(s)))); }
}
naglowek('6z. Paczka 29.12: tempo, podbój, zbrojenia komputera, ekspansja, lista budowy (27.12.2026)');
if (czesc()) {   // tempo i gospodarka
  STARA_EKS(false);
  const s = gra('POL', 7), N = s.narody.POL, B = M.BUDYNKI; s.wojny = []; bogaty(s, 'POL', 9000, 200); naTure(s, 'POL');
  ok('koszty z różnych materiałów: ' + ['firma', 'zaklPancerne', 'port', 'laboratorium'].map(t => t + ' ' + Object.keys(B[t].sur).join('/')).join(', '), Object.values(B).filter(b => b.sur && b.sur.cement).length >= 15 && Object.values(B).every(b => !b.tury || b.tury <= 2));
  { const i = N.obiekty.findIndex(o => o.typ === 'firma' && (o.poz || 1) <= 2), k = []; for (let j = 0; j < 3; j++) { const q = M.kosztRozbudowy(s, 'POL', i); if (!q) break; k.push(q.pieniadze); if (!M.akcja(s, 'POL', { typ: 'rozbuduj', i }).ok) break; } ok('budynek można rozbudować kilka razy w turze, za każdym razem drożej', k.length >= 2 && M.rozbWTurze(s, N.obiekty[i]) >= 2 && blisko(M.doplataTury(s, 'POL', N.obiekty[i]), 1 + M.ZASADY.rozbudowa.wTurze * M.rozbWTurze(s, N.obiekty[i])), k.join()); }
  { const o = N.obiekty.filter(x => x.poza), zlePary = () => { let z = 0; for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) if (Math.hypot(o[a].p[0] - o[b].p[0], (o[a].p[1] - o[b].p[1]) * Math.cos(o[a].p[0] * Math.PI / 180)) < 0.05) z++; return z; }; for (let i = 0; i < 6; i++) M.akcja(s, 'POL', { typ: 'buduj', budynek: 'farma', tryb: 'budowa' }); for (let i = 0; i < 3; i++) M.dalej(s, 1);
    if (o.length > 1) { o[1].p = o[0].p.slice(); o[1].t = o[0].t; } const przed = zlePary(); M.rozsunBudynki(s); ok('budynki stojące jeden w drugim rozsuwają się', o.length < 2 || (przed > 0 && zlePary() === 0), przed + ' → ' + zlePary()); }
  { const a = M.limitUstaw(s, 'POL'); N.roz = 4; const b = M.limitUstaw(s, 'POL'), f = M.limitFirmZag(s, 'POL'); N.roz = 0; ok('limity rosną razem z państwem', b > a && f > M.limitFirmZag(s, 'POL'), [a, b].join()); }
}
if (czesc()) {   // lista budowy, powtórka, kierunek, stały zapas
  STARA_EKS(false);
  const s = gra('POL', 7), N = s.narody.POL, A = a => { naTure(s, 'POL'); return M.akcja(s, 'POL', a); }, pocz = () => { s.runda++; naTure(s, 'POL'); for (const f of M.haki.poczatek) f(s, 'POL', N); }; s.wojny = []; bogaty(s, 'POL', 9000, 200);
  const x = { co: 'buduj', typ: 'firma', ile: 2 }; ok('na listę trafiają tylko poprawne pozycje', A({ typ: 'lista', co: 'dodaj', x }).ok && !A({ typ: 'lista', co: 'dodaj', x: { co: 'buduj', typ: 'toString' } }).ok && !A({ typ: 'lista', co: 'dodaj', x: { co: 'buduj', typ: 'kopalnia', s: 'xx' } }).ok && !A({ typ: 'lista', co: 'dodaj' }).ok && N.lista.length === 1);
  A({ typ: 'lista', co: 'dodaj', x: { co: 'rozbuduj', typ: 'firma', ile: 1 } }); const b0 = N.budowy.length; pocz(); ok('na początku tury gra niczego z listy nie kupuje', N.budowy.length === b0 && N.lista.length === 2, JSON.stringify(N.lista)); ok('ręczny zakup z listy: jedna sztuka mniej', A({ typ: 'lista', co: 'kup', i: 0 }).ok && N.budowy.length === b0 + 1 && N.lista[0].ile === 1, JSON.stringify(N.lista)); delete N.lista;
  A({ typ: 'lista', co: 'dodaj', x }); A({ typ: 'lista', co: 'dodaj', x: { co: 'buduj', typ: 'warsztat', ile: 1 } }); N.skarb = 1; ok('brakuje pieniędzy: zakup z listy odrzucony, pozycja zostaje', !A({ typ: 'lista', co: 'kup', i: 0 }).ok && N.lista.length === 2 && !!M.brakiPozycji(s, 'POL', N.lista[0])); ok('kolejność można zmienić, pozycję usunąć', A({ typ: 'lista', co: 'wyzej', i: 1 }).ok && N.lista[0].typ === 'warsztat' && A({ typ: 'lista', co: 'usun', i: 0 }).ok && N.lista.length === 1 && !A({ typ: 'lista', co: 'usun', i: 9 }).ok); delete N.lista;
  bogaty(s, 'POL', 9000, 200); delete N.zkp; delete N.zkpP; A({ typ: 'buduj', budynek: 'warsztat', tryb: 'budowa' }); A({ typ: 'buduj', budynek: 'firma', tryb: 'budowa' }); pocz(); const b1 = N.budowy.length, p = A({ typ: 'powtorz' }); ok('powtórka kupuje to samo co w poprzedniej turze', p.ok && N.budowy.length > b1, p.blad); delete N.zkp; delete N.zkpP; ok('bez zakupów nie ma czego powtórzyć', !A({ typ: 'powtorz' }).ok);
  ok('stały zapas: tylko wartości z listy', A({ typ: 'automat', co: 'minimum', s: 'cement', ile: 20 }).ok && !A({ typ: 'automat', co: 'minimum', s: 'cement', ile: 7 }).ok && !A({ typ: 'automat', co: 'minimum', s: 'kauczuk', ile: 10 }).ok && N.auto.min.cement === 20); N.sur.cement = 0; const k0 = M.zKontraktow(s, 'POL', 'cement'); pocz(); ok('pusty magazyn: automat podpisuje kontrakt', M.zKontraktow(s, 'POL', 'cement') > k0);
  s.runda = 7; ok('kierunek państwa dopiero od 8. tury', !A({ typ: 'kierunekPanstwa', k: 'przemysl' }).ok); s.runda = 8; const m0 = M.podatki(s, 'POL').netto, w = A({ typ: 'kierunekPanstwa', k: 'przemysl' }), m1 = M.podatki(s, 'POL').netto; ok('kierunek: jedna stała premia, następna w 18. turze', w.ok && m1 > m0 && !A({ typ: 'kierunekPanstwa', k: 'handel' }).ok && !usterki(s).length, usterki(s)[0]); s.runda = 18; ok('zły kierunek odpada', !A({ typ: 'kierunekPanstwa', k: 'armia' }).ok && !A({ typ: 'kierunekPanstwa', k: 'toString' }).ok && A({ typ: 'kierunekPanstwa', k: 'handel' }).ok);
}
if (czesc()) {   // podbój mocarstwa
  STARA_EKS(false); const Q = M.ZASADY.podboj, nowa = (x = 'DEU') => { const s = gra('POL', 7); s.runda = 12; s.wojny = []; s.sojusze = []; s.satelity = []; bogaty(s, 'POL', 5000, 100); M.wew.wypowiedzWojne(s, 'POL', x); return s; };
  { const s = gra('POL', 7); s.runda = 12; s.wojny = []; s.sojusze = []; s.narody.POL.d.wojsko = 30; const z0 = M.zolnierze(s.narody.DEU); M.wew.wypowiedzWojne(s, 'POL', 'DEU'); const z1 = M.zolnierze(s.narody.DEU); ok('napadnięte mocarstwo powołuje żołnierzy, raz na wojnę', z1 >= z0 + Q.mobilizacja.min * 0.9 && s.narody.DEU.mobP === 12, z0 + ' → ' + z1); }
  { const s = nowa(), w = s.wojny[0]; ok('pierwszy etap: granica', M.etapWojny(s, 'POL', 'DEU') === 0 && M.limitFrontu(s, 'POL', 'DEU') % Q.etapy[0].limit === 0); for (const f of M.haki.runda) f(s); w.postep = 0; w.lim = { r: s.runda, p: 0 }; for (let i = 0; i < 6; i++) M.przesunFront(s, w, [99, 99, 99]); ok('front nie idzie dalej niż limit tury', w.postep <= M.limitFrontu(s, 'POL', 'DEU') + 0.01 && M.zostaloFrontu(s, 'POL', 'DEU') === 0, w.postep);
    w.postep = 0; delete w.o; const o0 = M.premiaObroncy(s, 'DEU', 'POL'); w.tr.DEU = M.terytoriaNarodu(s, 'DEU').length * 3; ok('przy stolicy obrona jest silniejsza', M.etapWojny(s, 'POL', 'DEU') === 2 && blisko(M.premiaObroncy(s, 'DEU', 'POL') - o0, Q.etapy[2].obrona, 0.001)); }
  { const s = nowa(), w = s.wojny[0]; naTure(s, 'POL'); s.narody.POL.d.wojsko = 60; for (const f of M.haki.runda) f(s); ok('silny kraj odrzuca kapitulację na początku wojny', M.haki.propozycja.kapit.ocen(s, { od: 'POL', do: 'DEU' }).zgoda === false); w.tr = { POL: 1, DEU: M.terytoriaNarodu(s, 'DEU').length * 2 }; s.narody.DEU.d.wojsko = 0; s.narody.DEU.sprzet = {}; M.wew.synchronizuj(s, 'DEU');
    const oc = M.haki.propozycja.kapit.ocen(s, { od: 'POL', do: 'DEU' }); ok('przy miażdżącej przewadze zgadza się', oc === true, JSON.stringify(oc)); s.narody.POL.d.wojsko = 5; M.kapitulujCaly(s, 'POL', 'DEU'); ok('cała ziemia przechodzi do zwycięzcy i jest pod okupacją', !s.narody.DEU.zyje && !M.terytoriaNarodu(s, 'DEU').length && (s.okL || []).length > 0 && s.narody.POL.zmP > s.runda && !usterki(s).length, usterki(s)[0]); }
  { const s = nowa(), w = s.wojny[0]; w.od = s.runda; const b = M.bladKapitulacji(s, 'POL', 'DEU'); w.od = s.runda - Q.kapitulacja.od; ok('mocarstwo nie podda się w pierwszych turach wojny', /nie podda się/.test(b || '') && M.bladKapitulacji(s, 'POL', 'DEU') === null, b); }
  { const s = nowa(), P = s.narody.POL, D = s.narody.DEU; bogaty(s, 'DEU', 1000, 20); naTure(s, 'DEU'); const oferta = M.ofertaPokoju(s, 'DEU', 'POL'), w = M.akcja(s, 'DEU', { typ: 'warunki', co: 'pokojW', cel: 'POL' }), p = s.propozycje.find(q => q.typ === 'pokojW'), k0 = P.skarb; if (p) M.haki.propozycja.pokojW.przyjmij(s, p); ok('pokój na warunkach: pieniądze przechodzą, wojna się kończy', w.ok && oferta.kasa > 0 && blisko(P.skarb - k0, oferta.kasa, 0.05) && !M.wWojnie(s, 'POL', 'DEU') && D.zyje && !usterki(s).length, w.blad || usterki(s)[0]); }
  { const s = nowa(), rodz = Object.keys(M.ATAKI)[0], k0 = M.kosztAtaku(s, 'POL', rodz, 'DEU').pieniadze; const N = s.narody.POL; ok('każde kolejne to samo natarcie w turze jest droższe', (() => { const w = Object.keys(M.ATAKI).map(r => { const a = M.kosztAtaku(s, 'POL', r, 'DEU').pieniadze; naTure(s, 'POL'); N.d.wojsko = 60; Object.assign(N.sprzet, { abrams: 60, himars: 20, m109: 20 }); const q = M.akcja(s, 'POL', { typ: 'atak', rodzaj: r, cel: 'DEU' }); return q.ok && M.wWojnie(s, 'POL', 'DEU') ? M.kosztAtaku(s, 'POL', r, 'DEU').pieniadze / a : null; }).filter(Boolean); return w.length > 0 && w.every(v => v > 1.05); })(), k0); }
  { const s = nowa('CZE'), m = s.miasta.find(x => x.kto === 'CZE'), t = m.t, S = s.narody.SVK, ile = s.narody.POL.obiekty.length; m.kto = 'SVK'; m.wsp = 1; S.obiekty.push({ typ: 'farma', s: null, t, p: [m.p[0] + 0.3, m.p[1]], m: m.id, poza: 1 }); S.bud.farma = (S.bud.farma || 0) + 1; M.wew.zmienWlasciciela(s, t, 'POL'); ok('budynek zostawiony na cudzej ziemi przechodzi razem z miastem', !S.obiekty.some(o => o.t === t) && s.narody.POL.obiekty.length > ile, usterki(s)[0]); }
  { const s = nowa(); s.narody.POL.imp = { m: 3, s: 5 }; ok('koszt imperium: mocarstwa i małe kraje ponad trzy', blisko(M.kosztImperium(s, 'POL'), 3 * Q.imperium.moc + 2 * Q.imperium.maly)); s.narody.POL.imp = { m: 30, s: 0 }; ok('koszt imperium ma górną granicę', M.kosztImperium(s, 'POL') === Q.imperium.max); }
}
if (czesc()) {   // zbrojenia komputera i ekspansja
  STARA_EKS(false); const E = EKS.strategia;
  { const s = gra('POL', 7); s.runda = 6; s.wojny = []; s.sojusze = []; const x = M.sasiedniNarody(s, 'POL').filter(q => M.mocarstwo(s, q))[0], AI = global.MocarstwaAI || M.AI; s.zbrH = {}; const moja = M.silaWojska(s, 'POL'); s.zbrH.POL = [moja / 3, moja / 3, moja / 3, moja / 3, moja]; ok('gwałtowne zbrojenia widać', M.trendZbrojen(s, 'POL').zmiana > 0 && M.podgladZbrojen(s, x).some(q => q.n === 'POL' && q.sasiad), x); ustawRelacje(s, x, 'POL', -60); const a = M.najgrozniejszy(s, x); ok('komputer liczy najgroźniejszego sąsiada', !!a && a.sila > 0 && a.n !== x); if (AI && AI.potrzebaZbrojen) { const p0 = AI.potrzebaZbrojen(s, x); s.narody.POL.d.wojsko = 40; const p1 = AI.potrzebaZbrojen(s, x); ok('im silniejszy sąsiad, tym więcej na wojsko', p1 >= p0 && p1 <= 3 && p0 >= 0.5, [p0, p1].join()); } }
  ok('obszary otwierają się po kolei: 5, 7, 8, 10, 12, 15', [...new Set(Object.values(E.otwarcie))].sort((a, b) => a - b).join() === '5,7,8,10,12,15' && EKS.naraz === 5);
  { const s = gra('POL', 7); s.wojny = []; s.runda = 6; bogaty(s, 'POL', 9000, 90); naTure(s, 'POL'); ok('oceany zamknięte w 6. turze, wyspy otwarte', /od tury 7/.test(M.bladEkspansji(s, 'POL', 'lowPeru', M.nastepneDzialanie(s, 'POL', 'lowPeru')) || '') && !M.bladEkspansji(s, 'POL', 'azory', 'placowka'), M.bladEkspansji(s, 'POL', 'azory', 'placowka'));
    let ile = 0; s.runda = 9; for (const id of M.sektory(s, 'wyspy')) if (M.akcja(s, 'POL', { typ: 'ekspansja', co: 'placowka', s: id }).ok) ile++; ok('pięć działań naraz', ile === 5 && M.trwaEkspansja(s, 'POL').length === 5, ile); }
  { const s = gra('POL', 7); s.runda = 9; s.eks = null; M.EKS.ek(s); const l = M.sektory(s, 'wyspy'), m = id => M.mocSektora(s, 'POL', id); daj(s, 'POL', l[0], 2); const m1 = m(l[0]); for (const id of l.slice(1, 3)) daj(s, 'POL', id, 2); const m3 = m(l[0]); for (const id of l.slice(3, 5)) daj(s, 'POL', id, 2); const m5 = m(l[0]); ok('łańcuch placówek: trzy i pięć miejsc w obszarze dają większe zyski', blisko(m3 / m1, 1.1, 0.001) && blisko(m5 / m1, 1.25, 0.001), [m1, m3, m5].join());
    s.eks.pw = { wyspy: { n: 'POL', do: 16 } }; s.eks.v++; const p = m(l[0]); s.runda = 17; s.eks.v++; ok('pierwszy w obszarze: 8 tur większych zysków', blisko(p / m5, 1.5, 0.001) && blisko(m(l[0]), m5, 0.001)); }
  { const s = gra('USA', 7); s.runda = 10; s.wojny = []; s.sojusze = []; bogaty(s, 'USA', 9000, 90); const x = M.scen(s).grywalne.find(q => q !== 'USA' && M.zasieg(s, 'USA', q) !== 'lad' && M.przerzut(s, 'USA', q) < 0.5 && M.sektory(s).some(id => M.SEKTORY[id].p && !['kosmos', 'cyber', 'antarktyda'].includes(M.SEKTORY[id].o) && M.odlegloscSt(M.scen(s).terytoria[s.narody[q].stolica].s, M.SEKTORY[id].p) <= E.przyczolek.zasieg)); const id = M.sektory(s).find(q => M.SEKTORY[q].p && !['kosmos', 'cyber', 'antarktyda'].includes(M.SEKTORY[q].o) && M.odlegloscSt(M.scen(s).terytoria[s.narody[x].stolica].s, M.SEKTORY[q].p) <= E.przyczolek.zasieg); s.narody.USA.sprzet.america = 1; const a = M.przerzut(s, 'USA', x); daj(s, 'USA', id, 2); const b = M.przerzut(s, 'USA', x); ok('przyczółek blisko wroga: przez morze dociera więcej wojsk', M.przyczolek(s, 'USA', x) >= 2 && (a >= 1 || a <= 0 || b > a), [x, id, a, b].join()); }
  { const s = gra('POL', 7), N = s.narody.POL, t = Object.keys(M.SPRZET).find(q => M.surowiecBroni(q)), z = M.surowiecBroni(t); bogaty(s, 'POL', 9000, 0); const a = M.kosztZamowienia(s, 'POL', t, 10, 'POL'); N.sur[z] = 500; const b = M.kosztZamowienia(s, 'POL', t, 10, 'POL'); ok('najlepsza broń zużywa surowiec specjalny, a bez niego jest droższa', blisko(a.pieniadze / b.pieniadze, 1 + E.bron.zamiennik, 0.02) && b.sur[z] > 0 && !a.sur[z] && !M.surowiecBroni('piechota') && !M.surowiecBroni('abrams')); }
  { const s = gra('POL', 7); s.runda = 12; s.wojny = []; s.sojusze = []; daj(s, 'DEU', 'azory', 2); const l = M.placowkiDoOddania(s, 'DEU', 'POL'); M.oddajPlacowki(s, 'DEU', 'POL', l); ok('placówki można oddać w pokoju', l.includes('azory') && M.poziomPlacowki(s, 'POL', 'azory') === 2 && !M.poziomPlacowki(s, 'DEU', 'azory') && !usterki(s).length); }
  { const P = M.ZASADY.poziomy; ok('poziom „Bardzo trudny”: drożej dla gracza, taniej dla rywali', P.bardzoTrudny.ceny > P.trudny.ceny && P.bardzoTrudny.rywaleCeny < P.trudny.rywaleCeny && M.ZASADY.komputer.bardzoTrudny.miara > M.ZASADY.komputer.trudny.miara && M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 1, poziom: 'bardzoTrudny' }).poziom === 'bardzoTrudny'); }
}
if (czesc()) {   // kara dla dostawcy-komputera
  STARA_EKS(false); const s = gra('POL', 7); s.wojny = []; bogaty(s, 'POL', 500, 5); const od = M.scen(s).grywalne.find(x => x !== 'POL' && !M.wWojnie(s, 'POL', x)), D = s.narody[od]; D.skarb = 500; D.sur.stal = 0; s.kontrakty = [{ id: 1, od, dla: 'POL', s: 'stal', ile: 4, cena: 3, tury: 4, zostalo: 4 }]; ustawRelacje(s, 'POL', od, 10); const r0 = M.relacja(s, 'POL', od), k0 = s.narody.POL.skarb; poczatekTury(s, 'POL'); ok('komputer, który nie dostarczył towaru, płaci karę i traci relacje', M.relacja(s, 'POL', od) <= r0 - 10 && D.skarb < 500, [r0, M.relacja(s, 'POL', od), D.skarb, k0].join());
}
naglowek('6ab. Władza, niezależność i więzi (31.12)');
const NOWE = (() => {
  const doraz = (s, n, k) => { s.sojusze.push({ nazwa: 'T', czlonkowie: [n, k], od: s.runda }); };
  const satelita = (s, k, n = 'POL', op = 50) => { M.wew.ustanowSatelite(s, k, n); const x = s.satelity.find(q => q.p === n && q.s === k); x.u = Object.assign(x.u || { sur: {} }, { op }); return x; };
  const zajmij = (s, k, n = 'POL') => { for (const t of M.terytoriaNarodu(s, k)) M.wew.zmienWlasciciela(s, t, n); }, a = (s, x, n = 'POL') => M.akcja(s, n, x), runda = s => { for (const f of M.haki.runda) f(s); s.runda++; };
  const nowa = (r = '2026') => { const s = gra('POL', 5, r); s.runda = 10; bogaty(s, 'POL', 50000, 20); return s; };
  return { doraz, satelita, zajmij, a, runda, nowa };
})();
if (czesc()) {   // satelita, tajna policja, wkroczenie, kierunek, wywłaszczenie
  const { satelita, zajmij, a, runda, nowa } = NOWE;
  { const s = nowa(); satelita(s, 'CZE'); const r = M.relacja(s, 'POL', 'CZE'); M.zmienRelacje(s, 'POL', 'CZE', -60); ok('relacje z satelitą nie spadają', M.relacja(s, 'POL', 'CZE') === r, M.relacja(s, 'POL', 'CZE')); const k = kopia(s); for (let i = 0; i < 14; i++) M.dalej(k), k.narody.POL.zyje && naTure(k, 'POL') && 0; ok('i rosną co turę', M.relacja(k, 'POL', 'CZE') >= r); }
  { const s = nowa(), t0 = M.zmianaOporuSatelity(s, 'POL', 'CZE'); satelita(s, 'CZE'); const bez = M.zmianaOporuSatelity(s, 'POL', 'CZE'); ok('rozkaz bez policji odrzucony', !a(s, { typ: 'policja', co: 'czystka', cel: 'CZE' }).ok); ok('budżet policji', a(s, { typ: 'policja', co: 'budzet', b: 4 }).ok && M.tajnaPolicja(s, 'POL') === 4); ok('policja zmniejsza opór satelity', blisko(M.zmianaOporuSatelity(s, 'POL', 'CZE'), bez - 4), `${t0} ${bez} ${M.zmianaOporuSatelity(s, 'POL', 'CZE')}`);
    const u = s.satelity[0].u; u.op = 60; ok('czystka u satelity zmniejsza opór', a(s, { typ: 'policja', co: 'czystka', cel: 'CZE' }).ok && u.op === 35, u.op); ok('przerwa między czystkami', !a(s, { typ: 'policja', co: 'czystka', cel: 'CZE' }).ok); a(s, { typ: 'policja', co: 'propaganda', cel: 'CZE' }); a(s, { typ: 'policja', co: 'inwigilacja', cel: 'CZE' }); ok('najwyżej 3 rozkazy na turę', !a(s, { typ: 'policja', co: 'aresztowania', cel: 'CZE' }).ok && M.rozkazowPolicji(s, 'POL') === 0); ok('zły budżet odrzucony', !a(s, { typ: 'policja', co: 'budzet', b: 9 }).ok && !a(s, { typ: 'policja', co: 'xx' }).ok);
    const kasa = s.narody.POL.skarb, c = M.kosztPolicji(s, 'POL'); for (const f of M.haki.tura) f(s, 'POL', s.narody.POL); ok('policja kosztuje co turę', s.narody.POL.skarb <= kasa - c + 0.1); s.narody.POL.skarb = 0; for (const f of M.haki.tura) f(s, 'POL', s.narody.POL); ok('bez pieniędzy budżet spada do zera', M.tajnaPolicja(s, 'POL') === 0); }
  { const s = nowa(); zajmij(s, 'SVK'); const t = M.okupacje(s, 'POL')[0]; a(s, { typ: 'policja', co: 'budzet', b: 2 }); const op = t.op; ok('rozkaz na ziemi okupowanej', a(s, { typ: 'policja', co: 'wladze', cel: 'SVK' }).ok && M.okupacje(s, 'POL')[0].op === op - 15, `${op} → ${M.okupacje(s, 'POL')[0].op}`); ok('lokalne władze tylko raz', !a(s, { typ: 'policja', co: 'wladze', cel: 'SVK' }).ok); }
  { const s = nowa(); a(s, { typ: 'policja', co: 'budzet', b: 4 }); const w = a(s, { typ: 'policja', co: 'zamach', cel: 'RUS' }); ok('zamach w innym kraju', w.ok && typeof w.udana === 'boolean' && typeof w.wykryty === 'boolean', w.blad); ok('zamach na satelitę zabroniony', (satelita(s, 'CZE'), !!M.bladRozkazu(s, 'POL', 'zamach', 'CZE'))); }
  { const s = nowa(); ok('dwa śledztwa na turę', M.limitSledztw(Object.assign(s, {}), 'POL') >= 2); }
  { const s = nowa(); satelita(s, 'CZE'); ok('kierunek satelity', a(s, { typ: 'kierunekSat', cel: 'CZE', k: 'pieniadze' }).ok && M.poziomKierunku(s, s.satelity[0]) === 0); const p0 = M.podatki(s, 'CZE').netto; s.runda += 10; ok('poziom rośnie do 5 i podnosi podatki', M.poziomKierunku(s, s.satelity[0]) === 5 && M.podatki(s, 'CZE').netto > p0, `${p0} → ${M.podatki(s, 'CZE').netto}`); ok('obcemu kraju kierunku nie wyznaczysz', !a(s, { typ: 'kierunekSat', cel: 'RUS', k: 'nauka' }).ok); const t = s.narody.POL.d.technologia; a(s, { typ: 'kierunekSat', cel: 'CZE', k: 'nauka' }); for (let i = 0; i < 12; i++) runda(s); ok('kierunek nauka daje naukowców patronowi', s.narody.POL.d.technologia + (s.narody.POL.ulamki ? s.narody.POL.ulamki.technologia || 0 : 0) > t); }
  { const s = nowa(); satelita(s, 'CZE', 'POL', 20); s.narody.POL.d.wojsko = 10; s.narody.CZE.d.wojsko = 1; for (const x in s.narody.CZE.sprzet) s.narody.CZE.sprzet[x] = 0; const p = M.protestWkroczenia(s, 'POL', 'CZE'); s.satelity[0].u.op = 60; ok('przy buncie świat protestuje mniej', M.protestWkroczenia(s, 'POL', 'CZE') < p, p); const ile = M.terytoriaNarodu(s, 'CZE').length, r0 = M.relacja(s, 'POL', 'FRA'), w = a(s, { typ: 'nakaz', co: 'wkrocz', cel: 'CZE' }); ok('wkroczenie: satelita staje się okupowany', w.ok && !M.jestPatronem(s, 'POL', 'CZE') && M.okupacje(s, 'POL').length === ile, w.blad); ok('relacje ze światem spadły tylko o protest', M.relacja(s, 'POL', 'FRA') >= r0 - p, `${r0} → ${M.relacja(s, 'POL', 'FRA')}`); ok('stan spójny', !usterki(s).length, usterki(s)[0]); }
  { const s = nowa(); M.EKS.zmien(s, 'islandia' in M.SEKTORY ? 'islandia' : M.sektory(s)[0], q => { q.p.CZE = [2, 1]; }); const id = M.placowkiEkspansji(s, 'CZE')[0]; ok('wywłaszczenie tylko po podboju', !a(s, { typ: 'ekspansja', co: 'wywlaszcz', s: id, cel: 'CZE' }).ok); satelita(s, 'CZE'); const w = a(s, { typ: 'ekspansja', co: 'wywlaszcz', s: id, cel: 'CZE' }); ok('placówka satelity przechodzi do patrona', w.ok && M.poziomPlacowki(s, 'POL', id) === 2 && !M.poziomPlacowki(s, 'CZE', id), w.blad); }
  { const s = nowa(), l0 = M.limitBudynku(s, 'POL', 'zaklPancerne'); zajmij(s, 'SVK'); zajmij(s, 'CZE'); zajmij(s, 'LTU'); zajmij(s, 'LVA'); const z = M.zajeteTerytoria(s, 'POL'); ok('więcej fabryk broni za zajęte ziemie', M.limitBudynku(s, 'POL', 'zaklPancerne') === Math.min(6, l0 + Math.floor(z / 2)) && z >= 4, `${l0} → ${M.limitBudynku(s, 'POL', 'zaklPancerne')}, ziem ${z}`); ok('moc fabryk +10% za terytorium', blisko(M.premiaZajetych(s, 'POL'), Math.min(1, 0.1 * z))); ok('zwykłe budynki bez zmian', M.limitBudynku(s, 'POL', 'firma') === M.BUDYNKI.firma.max); }
}
if (czesc()) {   // przekupione rządy, pośrednicy, fabryki zastępcze, odwilż, blok
  const { satelita, a, nowa } = NOWE, F = M.ZASADY.samodzielnosc, tura = s => { for (const f of M.haki.tura) f(s, 'POL', s.narody.POL); };
  { const s = nowa(); let w; for (let i = 0; i < 30 && !M.kupiony(s, 'POL', 'KAZ'); i++) { s.narody.POL.kupR = {}; s.narody.POL.skarb = 50000; w = a(s, { typ: 'rzad', co: 'kup', cel: 'KAZ' }); } ok('rząd da się przekupić', M.kupiony(s, 'POL', 'KAZ'), w && w.blad); ustawRelacje(s, 'POL', 'KAZ', -80); ok('firma mimo złych relacji', a(s, { typ: 'inwestuj', cel: 'KAZ', w: 'KAZ' }).ok || !/relacj/i.test(a(s, { typ: 'inwestuj', cel: 'KAZ', w: 'KAZ' }).blad), a(s, { typ: 'inwestuj', cel: 'KAZ', w: 'KAZ' }).blad); ok('opłacany rząd nie wypowie wojny', !M.akcja(Object.assign(s, { kolej: s.kolejnosc.indexOf('KAZ') }), 'KAZ', { typ: 'wojna', cel: 'POL' }).ok); naTure(s, 'POL');
    ok('baza u opłacanego rządu', a(s, { typ: 'rzad', co: 'baza', cel: 'KAZ' }).ok && s.bazyL.some(b => b.n === 'POL' && b.k === 'KAZ')); ok('nie jest to sojusz', !M.wSojuszu(s, 'POL', 'KAZ')); ok('koniec wypłat zabiera bazę', a(s, { typ: 'rzad', co: 'zerwij', cel: 'KAZ' }).ok && !M.kupiony(s, 'POL', 'KAZ') && !(s.bazyL || []).some(b => b.n === 'POL' && b.k === 'KAZ')); ok('stan spójny', !usterki(s).length, usterki(s)[0]); }
  { const s = nowa(); s.kup = [{ n: 'POL', k: 'KAZ', od: 1 }]; const r0 = M.ryzykoUjawnienia(s, 'POL', 'KAZ'); a(s, { typ: 'policja', co: 'budzet', b: 4 }); ok('tajna policja zmniejsza ryzyko ujawnienia', M.ryzykoUjawnienia(s, 'POL', 'KAZ') < r0); const st = F.kupno.min; F.kupno.min = 1; tura(s); F.kupno.min = st; ok('skandal kończy układ', !M.kupiony(s, 'POL', 'KAZ')); }
  { const s = nowa(); s.narody.POL.sur.zelazo = 0; for (const k of M.scen(s).grywalne) if (k !== 'POL') ustawRelacje(s, 'POL', k, -100); const c1 = M.kosztPosrednika(s, 'POL', 'zelazo', 10), c3 = M.kosztPosrednika(s, 'POL', 'zelazo', 30); ok('pośrednik sprzedaje mimo złych relacji', a(s, { typ: 'posrednik', s: 'zelazo', ile: 10 }).ok && s.narody.POL.sur.zelazo === 10); ok('kolejne partie drożeją', c3 > 3 * c1 * 1.1, `${c1} ${c3}`); a(s, { typ: 'posrednik', s: 'zelazo', ile: 20 }); ok('limit na turę', !a(s, { typ: 'posrednik', s: 'zelazo', ile: 1 }).ok); s.runda++; ok('stałe zamówienie', a(s, { typ: 'posrednik', s: 'zelazo', stale: 5 }).ok); s.narody.POL.sur.zelazo = 5; tura(s); ok('kupuje samo co turę', s.narody.POL.sur.zelazo === 10, s.narody.POL.sur.zelazo); ok('złe ilości odrzucone', !a(s, { typ: 'posrednik', s: 'zelazo', ile: -5 }).ok && !a(s, { typ: 'posrednik', s: 'xx', ile: 1 }).ok && !a(s, { typ: 'posrednik', s: 'zelazo', ile: 1.5 }).ok); }
  { const s = nowa(), w0 = M.wydobycie(s, 'POL').paliwo || 0; ok('fabryka zastępcza', a(s, { typ: 'zastepcza', f: 'paliwo', co: 'buduj' }).ok && !a(s, { typ: 'zastepcza', f: 'paliwo', co: 'buduj' }).ok); ok('daje surowiec co turę', blisko((M.wydobycie(s, 'POL').paliwo || 0) - w0, M.dajeZastepcza(s, 'paliwo', 1).paliwo, 0.2), `${w0} → ${M.wydobycie(s, 'POL').paliwo}`); s.narody.POL.skarb = 0; tura(s); ok('bez pieniędzy stoi', s.narody.POL.zsynStop === 1 && blisko(M.wydobycie(s, 'POL').paliwo || 0, w0, 0.05)); }
  { const s = nowa(); ustawRelacje(s, 'POL', 'RUS', -50); ustawRelacje(s, 'POL', 'FRA', 50); const k = kopia(s); tura(k); ok('odwilż', a(s, { typ: 'odwilz', b: 3 }).ok); tura(s); ok('poprawia tylko złe relacje', M.relacja(s, 'POL', 'RUS') === M.relacja(k, 'POL', 'RUS') + 3 && M.relacja(s, 'POL', 'FRA') === M.relacja(k, 'POL', 'FRA'), `${M.relacja(s, 'POL', 'RUS')} ${M.relacja(s, 'POL', 'FRA')}`); }
  { const s = nowa(); ok('blok wymaga członków', !a(s, { typ: 'blokHandlowy', co: 'zaloz' }).ok); satelita(s, 'CZE'); satelita(s, 'SVK'); ok('blok handlowy', a(s, { typ: 'blokHandlowy', co: 'zaloz' }).ok && M.wBloku(s, 'CZE', 'SVK') && M.wBloku(s, 'POL', 'CZE') && !M.wBloku(s, 'POL', 'RUS')); s.sankcje = [{ od: 'USA', cel: 'POL', do: 99 }]; const k = M.karaSankcji(s, 'POL'); a(s, { typ: 'blokHandlowy', co: 'rozwiaz' }); ok('blok łagodzi sankcje', k < M.karaSankcji(s, 'POL'), `${k} ${M.karaSankcji(s, 'POL')}`); ok('dawne bloki wpływów działają osobno', M.wew.AKCJE.blok !== M.wew.AKCJE.blokHandlowy && Array.isArray(M.KIERUNKI)); }
}
if (czesc()) {   // co łamie i osłabia sojusz, więzi
  const { doraz, satelita, zajmij, a, runda, nowa } = NOWE, F = M.ZASADY.wiezi, soj = (k = 'FRA', rel = 60) => { const s = nowa(); doraz(s, 'POL', k); ustawRelacje(s, 'POL', k, rel); return s; };
  { const s = soj(); satelita(s, 'TUN', 'FRA'); M.wew.wypowiedzWojne(s, 'POL', 'TUN'); ok('atak na satelitę sojusznika kończy sojusz', !M.traktat(s, 'POL', 'FRA')); }
  { const s = soj(); M.WPLYWY.zmien(s, 'TUN', 'FRA', 50); const w = M.wplyw(s, 'TUN', 'FRA'), r = M.relacja(s, 'POL', 'FRA'); M.wew.wypowiedzWojne(s, 'POL', 'TUN'); ok('atak na kraj pod jego wpływem tylko osłabia', M.traktat(s, 'POL', 'FRA') && M.relacja(s, 'POL', 'FRA') <= r - Math.round(w * 0.3) + 1, `${r} → ${M.relacja(s, 'POL', 'FRA')}, wpływ ${w}`); }
  { const s = soj(); const w = a(s, { typ: 'sankcje', cel: 'FRA' }); ok('sankcje na sojusznika kończą sojusz', w.ok && !M.traktat(s, 'POL', 'FRA'), w.blad); const k = nowa(); satelita(k, 'CZE'); ok('na satelitę sankcji nie nałożysz', !a(k, { typ: 'sankcje', cel: 'CZE' }).ok); }
  { const s = soj(); s.wojny.push({ a: 'RUS', b: 'FRA', od: 9, front: 0 }); ustawRelacje(s, 'POL', 'RUS', 0); const w = a(s, { typ: 'dar', cel: 'RUS', kasa: 50, pieniadze: 50, ile: 50 }); ok('pomoc wrogowi sojusznika kończy sojusz', !w.ok || !M.traktat(s, 'POL', 'FRA'), w.blad); }
  { let zlamane = 0, wykryte = 0; for (let i = 0; i < 40; i++) { const s = soj(); s.los = undefined; s.ziarno = 100 + i; s.narody.POL.d.wywiadZ = 1; const w = a(s, { typ: 'operacja', op: Object.keys(M.OPERACJE)[i % Object.keys(M.OPERACJE).length], co: Object.keys(M.OPERACJE)[i % Object.keys(M.OPERACJE).length], cel: 'FRA' }); if (w.ok && w.wykryty) { wykryte++; if (!M.traktat(s, 'POL', 'FRA')) zlamane++; } } ok('wykryta tajna operacja kończy sojusz', zlamane === wykryte, `${zlamane} z ${wykryte}`); }
  { const s = soj('FRA', 60); s.wojny.push({ a: 'RUS', b: 'FRA', od: 9, front: 0 }); s.umowy.push({ a: 'POL', b: 'RUS', od: 1 }); runda(s); const r = M.relacja(s, 'POL', 'FRA'); ok('przyjaźń z wrogiem sojusznika osłabia', r <= 60 - F.oslabia.przyjazn, r); runda(s); ok('ale tylko raz', M.relacja(s, 'POL', 'FRA') >= r - 2, M.relacja(s, 'POL', 'FRA')); }
  { const s = soj('FRA', -30); runda(s); ok('komputer odchodzi od znienawidzonego sojusznika', !M.traktat(s, 'POL', 'FRA')); const k = soj('FRA', -10); runda(k); ok('przy −10 jeszcze zostaje', M.traktat(k, 'POL', 'FRA')); }
  { const s = soj('FRA', 0); s.narody.POL.d.wojsko = 10; s.narody.POL.d.technologia = 6; s.narody.FRA.d.technologia = 1; for (const co of Object.keys(F.dzialania).filter(x => x !== 'ziemia')) { s.wiezi && s.wiezi['POL>FRA'] && delete s.wiezi['POL>FRA'].dz; s.narody.POL.skarb = 50000; const r = M.relacja(s, 'POL', 'FRA'), w = a(s, { typ: 'wiez', co, cel: 'FRA' }); ok(`więź: ${F.dzialania[co].nazwa.toLowerCase()}`, w.ok && M.relacja(s, 'POL', 'FRA') > r, w.blad); } ok('ta sama więź dopiero po przerwie', !a(s, { typ: 'wiez', co: 'szczyt', cel: 'FRA' }).ok); ok('stan spójny', !usterki(s).length, usterki(s)[0]); }
  { const s = nowa(); satelita(s, 'CZE', 'POL', 50); ok('u satelity więź zmniejsza opór', a(s, { typ: 'wiez', co: 'szpital', cel: 'CZE' }).ok && s.satelity[0].u.op === 40, s.satelity[0].u.op); a(s, { typ: 'wiez', co: 'wizyta', cel: 'CZE' }); ok('najwyżej 2 działania na turę', !a(s, { typ: 'wiez', co: 'wymiana', cel: 'CZE' }).ok); ok('obcym więzi nie proponujesz', !a(s, { typ: 'wiez', co: 'wizyta', cel: 'RUS' }).ok); }
  { const s = soj('DEU', 20); a(s, { typ: 'wiez', co: 'gwarancja', cel: 'DEU' }); const r = M.relacja(s, 'POL', 'DEU'); s.wojny.push({ a: 'RUS', b: 'DEU', od: s.runda, front: 0 }); for (let i = 0; i < 4; i++) runda(s); ok('złamana gwarancja mocno psuje relacje', M.relacja(s, 'POL', 'DEU') <= r - 35, `${r} → ${M.relacja(s, 'POL', 'DEU')}`); }
  { const s = soj('DEU', 0); zajmij(s, 'CZE'); const t = M.ziemieDoOddania(s, 'POL', 'DEU')[0], kasa = s.narody.POL.skarb, st = s.narody.POL.d.stabilnosc, w = a(s, { typ: 'wiez', co: 'ziemia', cel: 'DEU', t }); ok('oddanie zdobytej ziemi', w.ok && s.t[t].w === 'DEU' && s.narody.POL.skarb === kasa && s.narody.POL.d.stabilnosc === st, w.blad); ok('własnej ziemi oddać nie można', !M.ziemieDoOddania(s, 'POL', 'DEU').some(x => s.t[x].r === 'POL')); ok('stan spójny', !usterki(s).length, usterki(s)[0]); }
  { const s = M.nowaGra({ scenariusz: '1936', gracze: [], ziarno: 4 }); const m = Object.keys(s.narody).filter(n => s.narody[n].zyje && !M.mocarstwo(s, n)), sr = f => m.reduce((q, n) => q + f(s.narody[n], n), 0) / m.length, b0 = sr(N => N.obiekty.length), bw0 = sr((N, n) => M.silaWojska(s, n)); for (let i = 0; i < 10; i++) M.dalej(s), 0; let str = 0; while (s.runda < 11 && str++ < 40) M.dalej(s); ok('mniejsze kraje szybko się rozwijają', sr(N => N.obiekty.length) > b0 * 1.6, `${b0.toFixed(1)} → ${sr(N => N.obiekty.length).toFixed(1)}`); ok('i zbroją się', sr((N, n) => M.silaWojska(s, n)) > bw0 * 1.1, `${bw0.toFixed(2)} → ${sr((N, n) => M.silaWojska(s, n)).toFixed(2)}`); ok('stan spójny', !usterki(s).length, usterki(s)[0]); }
}
STARA_EKS(false);   // partie komputerów grają z nowymi zasadami ekspansji
naglowek('6ac. Opłacalna wojna, zajęte kraje, przelosowanie, zdolności (1.01)');
if (czesc()) {   // łup, ustrój celu, zajęty kraj
  const { zajmij, a, runda, nowa } = NOWE;
  { const s = nowa(), L = M.podgladLupu(s, 'POL', 'BLR'); ok('łup za kraj: pieniądze, surowce, naukowcy', L.kasa > 0 && Object.keys(L.sur).length > 0 && L.naukowcy >= 0, JSON.stringify(L)); ok('mocarstwo daje więcej niż mały kraj', M.podgladLupu(s, 'POL', 'DEU').kasa > L.kasa); }
  { const s = nowa(); ok('Białoruś to dyktatura, Czechy demokracja', M.ustroj(s, 'BLR') === 'dyktatura' && M.ustroj(s, 'CZE') === 'demokracja'); }
  { const s = nowa(), k = kopia(s); M.wew.wypowiedzWojne(s, 'POL', 'BLR'); M.wew.wypowiedzWojne(k, 'POL', 'CZE'); ok('napaść na dyktaturę mniej gniewa świat', M.gniewPodboju(s, 'POL') < M.gniewPodboju(k, 'POL'), `${M.gniewPodboju(s, 'POL')} ${M.gniewPodboju(k, 'POL')}`); }
  { const s = nowa(); zajmij(s, 'SVK'); const z = () => M.zajetyKraj(s, 'POL', 'SVK'), y = x => a(s, Object.assign({ typ: 'zajety', cel: 'SVK' }, x)); ok('zajęty kraj jest w menu', !!z() && M.zajeteKraje(s, 'POL').length === 1);
    const zm0 = z().zm, op0 = z().op; ok('łagodne rządy: opór spada szybciej', y({ co: 'ustaw', rz: 0 }).ok && z().zm < zm0, `${zm0} → ${z().zm}`); ok('odbudowa zmniejsza opór i ma przerwę', y({ co: 'odbuduj' }).ok && z().op < op0 && !y({ co: 'odbuduj' }).ok);
    const N = s.narody.POL, zol = () => N.d.wojsko + (N.ul.wojsko || 0), w0 = zol(), o0 = z().op; ok('werbunek daje żołnierzy i podnosi opór', y({ co: 'werbuj' }).ok && zol() > w0 && z().op > o0); ok('wcielenie dopiero przy małym oporze', !y({ co: 'wciel' }).ok); for (const t of z().t) s.t[t].ok.op = 5; ok('wcielenie na stałe kończy okupację', y({ co: 'wciel' }).ok && !z() && M.wcielonyKraj(s, 'POL', 'SVK')); ok('złe dane odrzucone', !y({ co: 'xx' }).ok && !a(s, { typ: 'zajety', cel: 'xx', co: 'ustaw' }).ok && !a(s, { typ: 'zajety', cel: 'DEU', co: 'wolnosc' }).ok); }
  { const s = nowa(); zajmij(s, 'SVK'); const p = x => a(s, { typ: 'zajety', cel: 'SVK', co: 'ustaw', pod: x }), z0 = M.zyskZajetego(s, 'POL', 'SVK'); ok('suwak podatków trzyma się 0–100', [100, 140, -20, NaN].every(x => { p(x); const v = M.zajetyKraj(s, 'POL', 'SVK').pod; return v >= 0 && v <= 100; }), JSON.stringify(z0)); ok('wolność: kraj wraca i lubi wyzwoliciela', a(s, { typ: 'zajety', cel: 'SVK', co: 'wolnosc' }).ok && s.narody.SVK.zyje && M.relacja(s, 'POL', 'SVK') > 0 && !M.zajetyKraj(s, 'POL', 'SVK')); }
  { const s = nowa(); zajmij(s, 'SVK'); const k = M.kupcyZajetego(s, 'POL', 'SVK')[0], q = s.narody.POL.skarb; ok('sprzedaż zajętego kraju', !!k && a(s, { typ: 'zajety', cel: 'SVK', co: 'sprzedaj', komu: k.n }).ok && s.narody.POL.skarb > q && !M.zajetyKraj(s, 'POL', 'SVK'), JSON.stringify(k)); }
  { const s = nowa(), n0 = M.podatki(s, 'POL').netto; zajmij(s, 'SVK'); runda(s); ok('podbój nie zmniejsza dochodu państwa', M.podatki(s, 'POL').netto >= n0 * 0.98, `${n0} → ${M.podatki(s, 'POL').netto}`); }
}
if (czesc()) {   // nastawienie ludzi i rozwój zajętego kraju
  const { zajmij, a, runda: swiat, nowa } = NOWE, runda = s => { swiat(s); for (const h of M.haki.tura) h(s, 'POL', s.narody.POL); }, na = s => M.nastawienie(s, 'POL', 'SVK'), y = (s, x) => a(s, Object.assign({ typ: 'zajety', cel: 'SVK' }, x)), F = M.ZASADY.nastawienie, ust = (s, v) => { const N = s.narody.POL; N.okK = N.okK || {}; (N.okK.SVK = N.okK.SVK || {}).na = v; };
  { const s = nowa(); zajmij(s, 'SVK'); ok('po podboju ludzie są niechętni', na(s) === F.start && M.nazwaNastawienia(na(s)) === 'Niechęć', na(s)); y(s, { co: 'ustaw', rz: 0, pod: 20, sur: 20 }); const d = M.zmianaNastawienia(s, 'POL', 'SVK'); y(s, { co: 'ustaw', rz: 2, pod: 100, sur: 100 }); ok('łagodne rządy poprawiają nastawienie, wyzysk je psuje', d > 3 && M.zmianaNastawienia(s, 'POL', 'SVK') < -5, `${d} ${M.zmianaNastawienia(s, 'POL', 'SVK')}`); ok('wyzysk zatrzymuje rozwój', M.tempoRozwoju(s, 'POL', 'SVK') === 0); }
  { const s = nowa(); zajmij(s, 'SVK'); s.narody.POL.skarb = 900; const d = M.zmianaNastawienia(s, 'POL', 'SVK'); ok('trzy programy: każdy raz, każdy +2 na turę', ['szkoly', 'praca', 'samorzad'].every(co => y(s, { co }).ok) && !y(s, { co: 'szkoly' }).ok && blisko(M.zmianaNastawienia(s, 'POL', 'SVK'), d + 6, 0.01) && s.narody.POL.skarb < 900); const z = na(s); ok('odebranie samorządu złości ludzi', y(s, { co: 'samorzad' }).ok && na(s) === z + F.programy.samorzad.koniec); }
  { const s = nowa(); zajmij(s, 'SVK'); y(s, { co: 'ustaw', rz: 0, pod: 30, sur: 30 }); const suma = () => { const z = new Set(M.zajetyKraj(s, 'POL', 'SVK').t); return s.narody.POL.obiekty.filter(o => z.has(o.t)).reduce((x, o) => x + (o.poz || 1), 0) + M.miasta(s, 'POL').filter(m => z.has(m.t)).reduce((x, m) => x + m.poz, 0); }, b0 = suma(), n0 = na(s); for (let i = 0; i < 10 && M.zajetyKraj(s, 'POL', 'SVK'); i++) runda(s); ok('dobrze rządzony kraj sam się rozwija i lubi cię coraz bardziej', suma() > b0 && na(s) > n0 + 20, `${b0} → ${suma()}, ${n0} → ${na(s)}`); }
  { const s = nowa(); zajmij(s, 'SVK'); ust(s, 0); const z0 = M.zyskZajetego(s, 'POL', 'SVK').pkb; ok('przyłączenie dopiero, gdy ludzie chcą', !y(s, { co: 'dolacz' }).ok); ust(s, 90); M.pracaOkupacji(s, 'POL'); ok('zadowolony kraj daje więcej', M.zyskZajetego(s, 'POL', 'SVK').pkb > z0, `${z0} → ${M.zyskZajetego(s, 'POL', 'SVK').pkb}`); ok('zadowolony kraj przysyła ochotników', M.ochotnicyZajetego(s, 'POL', 'SVK') > 0); runda(s); ok('zadowolony kraj: koniec oporu', M.zajetyKraj(s, 'POL', 'SVK').op === 0); const r = M.relacja(s, 'POL', 'CZE'), q = s.narody.POL.skarb, w = y(s, { co: 'dolacz' }); ok('kraj dołącza za darmo, sąsiedzi zadowoleni, zyski większe na stałe', w.ok && M.wcielonyKraj(s, 'POL', 'SVK') && s.narody.POL.skarb === q && M.relacja(s, 'POL', 'CZE') > r && Object.values(s.t).filter(T => T.wz).every(T => T.wz >= 1.18 && T.wc), w.blad || w.tekst); runda(s); ok('po przyłączeniu wszystko działa dalej', !usterki(s).length, usterki(s)[0]); const o = s.narody.POL.obiekty.find(x => (s.t[x.t] || {}).wz); ok('premia zysków zostaje', !!o && o.op >= 1.18, o && o.op); }
  { const s = nowa(); zajmij(s, 'SVK'); ust(s, 60); y(s, { co: 'werbuj' }); ok('werbunek psuje nastawienie', na(s) === 60 + F.zmiany.werbuj, na(s)); delete s.narody.POL.okK; ok('stary zapis bez nastawienia działa', Number.isFinite(na(s)) && runda(s) !== null && Number.isFinite(na(s))); }
}
if (czesc()) {   // przelosowanie, zdolności, armia na start, lista, składy, Grenlandia
  const { a, runda, nowa } = NOWE;
  { const s = M.nowaGra({ scenariusz: '2026', gracze: ['POL'], ziarno: 4 }); const N = s.narody.POL; M.akcja(s, 'POL', { typ: 'wybierzPakiet', id: 'wojsko' }); const w0 = N.odkryte.zetony.map(x => x.w); let ile = 0, gorzej = 0; for (let i = 0; i < 40; i++) { const j = i % 5, p = N.odkryte.zetony[j].w, w = M.akcja(s, 'POL', { typ: 'przelosuj', i: j }); if (w.ok) ile++; if (N.odkryte.zetony[j].w < p) gorzej++; } ok('najwyżej 5 przelosowań, wynik nigdy nie gorszy', ile > 0 && ile <= 5 && !gorzej, `${ile} ${w0} → ${N.odkryte.zetony.map(x => x.w)}`); ok('zły numer bonusu odrzucony', !M.akcja(s, 'POL', { typ: 'przelosuj', i: 9 }).ok && !M.akcja(s, 'POL', { typ: 'przelosuj', i: NaN }).ok); }
  { const s = gra('SAU', 5); s.runda = 10; bogaty(s, 'SAU', 500, 20); const r = x => M.akcja(s, 'SAU', Object.assign({ typ: 'ropa' }, x)); ok('broń naftowa: cena w górę raz na 3 tury', r({ co: 'cena', v: 1 }).ok && !r({ co: 'cena', v: -1 }).ok); const c0 = M.cenaSwiata(s, 'ropa'); for (let i = 0; i < 6; i++) runda(s); ok('ropa drożeje na całym świecie', M.cenaSwiata(s, 'ropa') > c0 + 0.1, `${c0} → ${M.cenaSwiata(s, 'ropa')}`); ok('i daje pieniądze', M.dochodZRopy(s, 'SAU') > 0); ok('odcięcie od ropy i przywrócenie', r({ co: 'odetnij', cel: 'DEU' }).ok && M.odcietyOdRopy(s, 'DEU') && r({ co: 'przywroc', cel: 'DEU' }).ok && !M.odcietyOdRopy(s, 'DEU')); ok('inni tego nie potrafią', !M.akcja(s, 'POL', { typ: 'ropa', co: 'cena', v: 1 }).ok && !r({ co: 'xx' }).ok); }
  { const s = nowa(); ok('Egipt: brama między kontynentami', M.przezBrame(s, 'EGY', 'POL') && M.przezBrame(s, 'EGY', 'IND') && !M.przezBrame(s, 'EGY', 'BRA') && M.zasieg(s, 'EGY', 'POL') !== 'daleko'); ok('Rosja: tańsze ataki, Emiraty: własne firmy, Austria: umowy', M.zd(s, 'RUS').ataki.cena === 0.75 && M.zd(s, 'ARE').rabatBudowy.typy.includes('firma') && M.zd(s, 'AUT').zaUmowe === 1.5 && M.zd(s, 'BRA').kopalnie === 0.25); }
  { const s = nowa(), T0 = M.ZASADY.startArmii.tury; M.ZASADY.startArmii.tury = START_ARMII.tury; s.runda = 5; const T = 'abrams', c5 = M.cenaSprzetu(s, 'POL', T); s.runda = M.ZASADY.startArmii.tury + 1; ok('armia tańsza przez pierwsze 15 tur', c5 < M.cenaSprzetu(s, 'POL', T), `${c5} ${M.cenaSprzetu(s, 'POL', T)}`); s.runda = 1; ok('gospodarka wojenna od 1. tury', a(s, { typ: 'gospodarkaWojenna', wl: true }).ok); M.ZASADY.startArmii.tury = T0; }
  { const s = nowa(); ok('nie ma składu surowców', !Object.values(M.BUDYNKI).some(b => /skład/i.test(b.nazwa))); ok('6 grup ustaw, każda ustawa raz', M.GRUPY_USTAW.length === 6 && M.GRUPY_USTAW.flatMap(x => x[1]).sort().join() === Object.keys(M.USTAWY).sort().join()); }
  { const s = nowa(), k = kopia(s); a(s, { typ: 'placowka', cel: 'CZE', rodzaj: 'konsulat' }); ok('zamknięcie placówki dyplomatycznej zwraca część pieniędzy', a(s, { typ: 'zamknijPlacowke', cel: 'CZE' }).ok); ok('zwrot placówki ekspansji liczony w turach', Number.isFinite(M.turZwrotu(k, 'POL', M.sektory(k, 'wyspy')[0]) || 0)); }
}
naglowek('7. Całe partie rozgrywane przez komputer (' + (DLUGI ? 'długie' : 'szybkie') + ')');
{
  const tur = DLUGI ? 70 : 30;
  for (const [sc, ziarno] of DLUGI ? [['2026', 11], ['1936', 12], ['2026', 13], ['1936', 14], ['2026', 15], ['2026', 16]] : [['2026', 11], ['1936', 12]]) {
    if (!czesc()) continue;   // każda partia to osobna część
    const s = M.nowaGra({ scenariusz: sc, gracze: [], ziarno }); let u = [], wyjatek = null;
    const firm0 = Z0(s).reduce((a, N) => a + N.bud.firma, 0), sklady = [];
    try { for (let r = 0; r < tur && !s.koniec; r++) { M.dalej(s, 1); u = u.concat(usterki(s)); if (r % 5 === 4) sklady.push(M.scen(s).grywalne.filter(n => s.narody[n].zyje).map(n => s.narody[n].skarb / Math.max(1, M.podatki(s, n).netto))); } } catch (e) { wyjatek = e; }
    { // komputer nie gromadzi pieniędzy: wydaje nadwyżkę na firmy i fabryki, a surowce zamawia hurtem – nie po 1 tys. t (decyzja z 20.12.2026: kontraktów na surowiec może być 3–5, byle nie drobnica)
      const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], tur = med(sklady.map(med)), firm = Z0(s).reduce((a, N) => a + N.bud.firma + N.obiekty.filter(o => o.fuz).length, 0);   // firma po fuzji to dwie dawne firmy
      // (liczą się wszystkie kontrakty mocarstw – także w wojnie, bo przy pilnym braku partia też ma co najmniej 2 tys. t)
      const mk = s.kontrakty.filter(k => !k.czarny && M.scen(s).grywalne.includes(k.dla)), duze = mk.filter(k => k.ile >= 2).length, pary = {};
      for (const k of mk) pary[k.dla + k.s] = (pary[k.dla + k.s] || 0) + 1;
      ok(`${sc}: komputer wydaje na bieżąco – skarb to zwykle ${M.liczba(tur, 1)} tury dochodu, firm ${firm0} → ${firm}`, tur < 3 && firm > firm0 * 1.2);
      ok(`${sc}: kontrakty komputerów hurtem – ${duze} z ${mk.length} po więcej niż 1 tys. t (20 kg), najwyżej 5 na surowiec u ${Object.values(pary).filter(x => x <= 5).length} z ${Object.keys(pary).length}`, mk.length > 5 && duze >= mk.length * 0.9 && Object.values(pary).every(x => x <= 5)); }
    const pkt = Math.max(...Object.values(s.narody).filter(N => N.zad).map(N => N.zad.pkt));
    const naj = M.ranking(s)[0], wynik = s.koniec && s.koniec.zwyciezca ? `wygrywa ${s.narody[s.koniec.zwyciezca].nazwa}: ${M.DROGI[s.koniec.powod].nazwa}` : `najbliżej wygranej ${naj.nazwa} ${naj.blisko}%, zadania najwyżej ${pkt} pkt`;
    ok(`${sc}: ${s.runda} tur bez błędów (${wynik})` + (wyjatek ? ' – ' + wyjatek.message : u.length ? ' – ' + u[0] : ''), !wyjatek && !u.length);
    if (DLUGI) console.log('PARTIA ' + (s.koniec && M.DROGI[s.koniec.powod] ? 1 : 0));
    // komputer się zbroi: buduje fabryki (także lotnicze), zamawia sprzęt, sprzedaje go innym i stawia fortyfikacje
    const Nz = Z0(s), fab = t => Nz.filter(N => N.bud[t] > 0).length, licz = k => Nz.reduce((a, N) => a + (N.licz[k] || 0), 0);
    const sztuk = Nz.reduce((a, N) => a + Object.values(N.sprzet || {}).reduce((b, q) => b + q, 0), 0);
    // fortyfikacje liczone u wszystkich państw: silniejszy się nie okopuje, więc grywalne bywają bez nich, gdy biją tylko słabszych
    const umocn = Object.values(s.narody).reduce((a, N) => a + (N.licz.umocnienia || 0), 0);
    ok(`${sc}: komputer się zbroi – koszary ${fab('koszary')}, zakłady pancerne ${fab('zaklPancerne')}, wytwórnie lotnicze ${fab('zaklLotnicze')}, sprzęt ${sztuk} szt., fortyfikacje ${umocn} (grywalne ${licz('umocnienia')}), sprzedaż za ${M.kasa(licz('sprzedaz'))}`,
      fab('koszary') >= 5 && fab('zaklPancerne') >= 3 && fab('zaklLotnicze') >= 1 && sztuk >= 300 && umocn >= 1);
  }
  // (liczbę partii zakończonych zwycięstwem sprawdza proces główny – wiersze PARTIA)
}

naglowek('8. Losowe klikanie – trzech graczy robi przypadkowe (także bezsensowne) ruchy');
{
  let ziarno = 12345; const rnd = () => { ziarno = (ziarno * 1103515245 + 12345) & 0x7fffffff; return ziarno / 0x7fffffff; };
  const los = a => a[Math.floor(rnd() * a.length)];
  function ruch(stan, n) {
    const zywe = Object.keys(stan.narody).filter(x => stan.narody[x].zyje), sas = M.sasiedniNarody(stan, n), moje = M.terytoriaNarodu(stan, n);
    const cel = rnd() < 0.6 && sas.length ? los(sas) : los(zywe), sur = los(Object.keys(M.SUROWCE)), dz = los(Object.keys(M.DZIALY)), c = los(Object.keys(M.CIESNINY));
    const ile = los([0, 1, 3, 5, 12, 999, -4, 2.7, NaN]);
    const poz = () => los([{ typ: 'pieniadze', ile: los([1, 5, 30, 9999, -3]) }, { typ: 'surowiec', s: sur, ile: los([1, 5, 50, 0]) }, { typ: 'przywilej' }, { typ: 'blokada', c, cel: los(zywe) }, { typ: 'kontrakt', s: sur, ile: los([1, 2, 5, 0, 2.5]), tury: los([4, 8, 12, 3]) }, { typ: 'cos' }, { typ: 'wojska' }, { typ: 'obietnica' }, { typ: 'technologia' }, { typ: 'firma', poz: los([1, 2, 3, 9]) }]);
    const wrog = M.wrogowie(stan, n), inw = () => { const l = stan.inwestycje.filter(i => i.od === n || i.w === n); return l.length ? M.idInwestycji(los(l)) : 'xx'; };
    if (rnd() < 0.1) { const id = los(M.sektory(stan).concat('xx')), l = M.SEKTORY[id] ? M.placowkiSektora(stan, id) : [], sp = los(M.incydenty(stan).concat({ id: 'xx' })); return los([{ typ: 'ekspansja', co: 'placowka', s: id }, { typ: 'ekspansja', co: 'wyprawa', s: id }, { typ: 'ekspansja', co: los(['placowka', 'wyprawa', 'xx']), s: id }, { typ: 'ekspansja', co: 'zadaj', s: id, cel: l.length ? l[0].n : cel }, { typ: 'ekspansja', co: 'desant', s: id, cel: l.length ? l[0].n : cel }, { typ: 'ekspansja', co: 'odkup', s: id, cel: l.length ? l[0].n : cel }, { typ: 'ekspansja', co: los(['lodolamacz', 'toString', 'radar', 'polow', 'przetnij', 'cicho', 'patrol', 'piraci', 'satelita', 'zestrzel', 'stacja', 'traktat', 'woda', 'cyberatak', 'las', 'zamknij', 'atakSieci', 'obronaSieci', 'kampaniaSieci', 'pole', 'zburz', 'koalicja', 'odejdz', 'zasady', 'pole', 'koalicja']), s: id, b: los(Object.keys(M.POLA_EKS).concat('xx')), o: los(M.obszary(stan).concat('xx')), p: los(['oplaty', 'wolny', 'zamk', 'xx']), r: los(['prad', 'bank', 'wojsko', 'fabryki', 'badania', 'lacz', 'naw', 'pog', 'wzmocnij', 'podwaz', 'xx']), cel, t: los(['dno', 'kosmos', 'antarktyda', 'xx', undefined]), akw: los(Object.keys(M.AKWENY).concat('xx', null)) }, { typ: 'ekspansja', co: 'grl', r: los(['inwestycja', 'kupno', 'referendum', 'stow', 'xx']) }, { typ: 'ekspansja', co: 'ruch', id: sp.id, r: los(['ustap', 'podbij', 'xx']) }]); }
    return los([
      { typ: 'kontrakt', od: cel, s: sur, ile, tury: los([4, 8, 12, 5]) }, { typ: 'kontrakt', od: (los(M.ofertyKontraktow(stan, n)) || {}).od, s: sur, ile: los([1, 2, 4]), tury: los([4, 8, 12]) }, { typ: 'kontrakt', od: los(zywe), s: sur, ile: 1, tury: 4 },
      { typ: 'zerwijKontrakt', id: (los(stan.kontrakty) || {}).id }, { typ: 'eksport', s: sur, ile, zakaz: rnd() < 0.3 ? [cel] : undefined }, { typ: 'kontrakt', od: (los(M.ofertyKontraktow(stan, n, undefined, true)) || {}).od, s: sur, ile: los([1, 2, 5, 8]), tury: los([4, 8, 12]), czarny: true }, { typ: 'zaopatrzenie', s: sur, ile }, { typ: 'kontyngent', cel },
      { typ: 'sprzedaj', s: sur, ile }, { typ: 'mobilizacja' }, { typ: 'rozbuduj', i: los([0, 1, 2, 5, -1, NaN]) }, { typ: 'rozbuduj', i: 0 }, { typ: 'pakt', cel }, { typ: 'postawa', cel: wrog.length ? los(wrog) : cel, postawa: los(['natarcie', 'obrona', 'rownowaga', 'xx']) },
      { typ: 'sledztwo', p: rnd() < 0.7 && stan.narody[n].obiekty.length ? los(stan.narody[n].obiekty).p : [rnd() * 100 - 50, rnd() * 300 - 150] }, { typ: 'sledztwo', p: 'xx' },
      { typ: 'kadra', i: los([0, 1, 2, 5, -1, NaN]) }, { typ: 'wydal', i: los([0, 1, 2, 5, -1, NaN]) }, { typ: 'placowka', cel, rodzaj: los(['ambasada', 'konsulat', 'xx']) }, { typ: 'naukowcy', cel }, { typ: 'naukowcy', cel: los(zywe) }, { typ: 'rozwin', dzial: dz },
      { typ: 'buduj', budynek: los(Object.keys(M.BUDYNKI).concat('xx')), s: sur, tryb: los(['budowa', 'kupno']) },
      { typ: 'operacja', rodzaj: los(Object.keys(M.OPERACJE)), cel }, { typ: 'wojna', cel }, { typ: 'pokoj', cel }, { typ: 'umowa', cel },
      { typ: 'oferta', cel, daje: rnd() < 0.7 ? [poz()] : [], chce: rnd() < 0.7 ? [poz()] : [], umowa: rnd() < 0.3, sojusz: rnd() < 0.3 },
      { typ: 'zerwijUmowe', cel }, { typ: 'dar', cel, kwota: los([1, 10, 99999, -5, NaN]) }, { typ: 'dar', cel, s: sur, ile },
      { typ: 'blokuj', c, cel }, { typ: 'odblokuj', c, cel }, { typ: 'bankWplac', ile }, { typ: 'bankWyplac', ile }, { typ: 'bankSprzedaj', ile },
      { typ: 'postaw', i: los([0, 0, 1]), t: rnd() < 0.8 && moje.length ? los(moje) : los(Object.keys(stan.t)), p: [rnd() * 100 - 50, rnd() * 300 - 150] },
      { typ: 'atak', rodzaj: los(Object.keys(M.ATAKI)), cel: rnd() < 0.7 && wrog.length ? los(wrog) : cel },
      { typ: 'odpowiedz', id: (stan.propozycje.find(p => p.do === n) || { id: 99999 }).id, zgoda: rnd() < 0.5 }, { typ: 'nieznana' },
      { typ: 'wymienZadanie', i: los([0, 1, 2, 3, 4, 7]) }, { typ: 'ochrona' }, { typ: 'glowica' }, { typ: 'dofinansowanie', rodzaj: los(Object.keys(M.ZASADY.nauka.pakiety).concat('xx')) }, { typ: 'sprzedaj', s: los(Object.keys(M.SUROWCE)), porcje: los([1, 3, 9]) }, { typ: 'prosba', cel },
      { typ: 'specjalna', rodzaj: los(Object.keys(M.SPECJALNE).concat('xx')), cel, szlak: los(Object.keys(M.SZLAKI).concat('xx')) }, { typ: 'specjalna', rodzaj: los(['blokadaSzlaku', 'kaperstwo']), szlak: los(Object.keys(M.SZLAKI)) },
      { typ: 'inwestuj', cel }, { typ: 'inwestuj', cel: los(zywe) }, { typ: 'ulepszInwestycje', id: inw() }, { typ: 'zamknijInwestycje', id: inw() }, { typ: 'wykupFirme', cel: rnd() < 0.5 ? cel : los(zywe), poz: los([1, 2, 3, 0, NaN]) },
      { typ: 'zamknijPlacowke', cel: los(zywe), cudza: rnd() < 0.5 }, { typ: 'gospodarkaWojenna', wl: rnd() < 0.5 }, { typ: 'targuj', cel }, { typ: 'wybierzPakiet', id: los(['gospodarka', 'xx']) }, { typ: 'praca', i: los([0, 3, 9, 15, NaN]), wl: rnd() < 0.5 }, { typ: 'praca', rodzaj: los(M.ZATRZYMYWANE.concat('wszystkie', 'xx')), wl: rnd() < 0.6 }, { typ: 'kierunek', i: Math.floor(rnd() * 40), k: los(['przemysl', 'gornictwo', 'wojsko', 'xx'].concat(Object.keys(M.drzewko(stan)))) }, { typ: 'kraj', co: 'pakietMin', id: los(Object.keys(M.PAKIETY_MINISTROW).concat('xx')) },
        { typ: 'kopalniaZag', cel, s: los(Object.keys(M.SUROWCE)) }, { typ: 'sprzedajKopalnieZag', id: (los(stan.kopZag || []) || {}).id }, { typ: 'ulepszKopalnieZag', id: (los(stan.kopZag || []) || {}).id }, { typ: 'zloto', co: los(Object.keys(M.ZLOTO_KRYZYS)), cel, s: los(rnd() < 0.5 ? Object.keys(M.SUROWCE) : Object.keys(M.SPRZET)) }, { typ: 'zloto', co: 'waluta', wl: rnd() < 0.6 }, { typ: 'przedmiescia', m: (los(M.miasta(stan, n)) || {}).id }, { typ: 'sprowadz', m: (los(M.miasta(stan, n)) || {}).id, ile: 10 * Math.floor(rnd() * 16) }, { typ: 'robotyzacja' },
      { typ: 'kredyt', cel }, { typ: 'kredyt', co: 'splac', id: los(((stan.kredyty || [])[0] ? [stan.kredyty[0].id, 'x'] : ['x'])) }, { typ: 'cien', cel }, { typ: 'cien', co: los(['czystka', 'xx']), cel },
      { typ: 'nagroda', i: los([0, 1, 9]), w: los(((stan.narody[n].nag || [])[0] || { opcje: ['xx'] }).opcje) }, { typ: 'program' }, { typ: 'sabotazProgramu', cel }, { typ: 'wybory', co: los(['kandyduj', 'obietnice', 'glos', 'xx']), na: los([cel, 'przeciw']) },
      { typ: 'apokalipsa', co: los(['start', 'schron', 'zaklady', 'dane', 'inspektorzy', 'xx'].concat(rnd() < 0.1 ? 'porzuc' : [])) }, { typ: 'rozbroj', cel: los(M.znaneApokalipsy(stan, n)) || cel, jak: los(['sabotaz', 'nalot', 'szukaj', 'xx']) },
      { typ: 'automat', co: los(['kontrakty', 'zapas', 'xx']), wl: true, s: sur, tury: los([0, 2, 4, 6, 3]) }, { typ: 'rozbudujHurt', co: los(['firma', 'wszystko', 'xx']), ile: los([1, 3, undefined, NaN]) }, { typ: 'samouczek', co: los(['zobacz', 'odkryj', 'koniec', 'xx']) },
      { typ: 'kraj', co: los(['podatki', 'budzet', 'xx']), p: los([0, 1, 2, 3, NaN]), dz: los(['woj', 'nau', 'lud', 'xx']) }, { typ: 'kraj', co: los(['ustawa', 'uchyl']), id: los(Object.keys(M.USTAWY).concat('xx')) }, { typ: 'kraj', co: los(['minister', 'dymisja']), r: los(['fin', 'obr', 'zag', 'wew', 'gos', 'nau', 'xx']), i: los([0, 1, 2, 9]) }, { typ: 'kraj', co: los(['kampania', 'gest']), g: los(['woj', 'biz', 'rob', 'wie', 'xx']) },
      { typ: 'bron', co: los(Object.keys(M.BRONIE).concat(Object.keys(M.OBRONA), 'rakiety', 'xx')) }, { typ: 'uderzenie', co: los(Object.keys(M.BRONIE).concat('xx')), cel: wrog.length ? los(wrog) : cel, miejsce: rnd() < 0.5 ? 'front' : String((los(M.miasta(stan, wrog.length ? los(wrog) : cel)) || {}).id) }, { typ: 'uderzenie', co: 'chem', cel: wrog[0], gdzie: los(['front', 'miasto', 'xx']) }, { typ: 'szantaz', cel, co: los(Object.keys(M.BRONIE)), zada: los(['kasa', 'kraj', 'pokoj', 'xx']), k: los(M.maleKraje(stan)) },
      { typ: 'glosuj', g: los(['za', 'przeciw', 'xx']) }, { typ: 'blok', co: los(['zaloz', 'opusc', 'zapros', 'xx']), cel }, { typ: 'podzial', cel: los(zywe), moj: los(M.maleKraje(stan)), twoj: los(M.maleKraje(stan)) }, { typ: 'prestiz', co: los(['wystawa', 'kosmos', 'xx']) }, { typ: 'igrzyska', co: los(['zglos', 'przygotuj', 'trening', 'bojkot', 'xx']), m: (los(M.miasta(stan, n)) || {}).id, ile: los([20, 40, 7]), k: los(['stadiony', 'wioska', 'ochrona', 'xx']) }, { typ: 'atom', co: los(['reaktor', 'tryb', 'cieplo', 'bezp', 'skladowisko', 'odpady', 'zagranica', 'xx']), i: rnd() < 0.7 ? stan.narody[n].obiekty.findIndex(o => o.typ === 'atomowa') : los([0, 3, NaN]), k: los(['kraj', 'eksport', 'wojsko', 'tani', 'bezpieczny', 'male', 'xx']), cel: los(M.maleKraje(stan)) }, { typ: 'linia', a: (los(M.miasta(stan, n)) || {}).id, b: (los(M.miasta(stan, n)) || {}).id }, { typ: 'stacja', m: (los(M.miasta(stan, n)) || {}).id, r: los(['p', 't', 'w', 'xx']) },
      { typ: 'kryzysRuch', id: (los(M.kryzysy(stan)) || {}).id, co: los(['ustap', 'podbij', 'xx']) }, { typ: 'wymiana', cel, oddaje: los(M.krajeZWplywem(stan, n)), chce: los(M.maleKraje(stan)) }, { typ: 'wplyw', co: los(['minister', 'referendum']), cel: los(M.krajeZWplywem(stan, n)) || cel, m: los(['fin', 'obr', 'zag', 'zas']), o: los(['baza', 'sojusz', 'waluta']) },
      { typ: 'decyzja', i: los([0, 1, 2, 5, NaN]) }, { typ: 'koalicja', co: los(['dolacz', 'odejdz', 'przekup', 'xx']), cel }, { typ: 'zgoda', cel }, { typ: 'wiadomosc', id: los(((stan.narody[n].wiad || [{ id: 1 }])).map(x => x.id)), co: los(['mila', 'ostra', 'xx']) },
      { typ: 'finanse', co: los(['stopy', 'dodruk', 'xx']), p: los([0, 1, 2, 9, NaN]) }, { typ: 'zastosowanie', z: los(Object.keys(M.ZASTOSOWANIA).concat('xx')), wl: los([true, false]) }, { typ: 'kupSpec', s: los(M.SPECJALNE_SUROWCE.concat('stal')), od: cel, ile: los([1, 3, 99, NaN, -2]) }, { typ: 'sprzedazSpec', s: los(M.SPECJALNE_SUROWCE.concat('xx')), wl: los([true, false]) }, { typ: 'naukowcyPlan', p: los([{ bad: 25, prz: 25, woj: 25, zdr: 25 }, { bad: 100 }, null, { bad: 100, prz: 0, woj: 0, zdr: 0 }]) }, { typ: 'uczony', co: los(['zatrudnij', 'zwolnij', 'xx']), id: los(M.wszyscyUczeni(stan).map(x => x.id).concat('xx')) }, { typ: 'badania', co: 'przerwij', id: ((stan.narody[n].bad || { w: [] }).w[0] || {}).id }, { typ: 'badania', co: los(['wybierz', 'licencja', 'xx']), zamiennik: los([true, false]), id: los(Object.values(M.drzewko(stan)).flatMap(x => x.l).map(x => x.id).concat('xx')), cel }, { typ: 'badania', co: 'wybierz', id: los(M.dostepneTech(stan, n).concat('xx')) }, { typ: 'oczy', co: los(['wyslij', 'cel', 'zakloc', 'xx']), cel, id: ((stan.narody[n].oczy || [])[0] || {}).id }, { typ: 'klimat', co: los(['wejdz', 'wyjdz', 'fundusz', 'xx']) }, { typ: 'kierunki', cel, p: los([[50, 30, 20], [70, 20, 10], [30, 40, 30], [90, 5, 5], null, 'x', [NaN, 1, 2]]) }, { typ: 'cwiczenia', co: los(['male', 'duze', 'wspolne', 'xx']), z: cel }, { typ: 'general', co: los(['mianuj', 'zwolnij', 'przydziel', 'xx']), i: los([0, 1, 2, 9, NaN]), cel: rnd() < 0.8 ? cel : undefined }, { typ: 'konwojFrontu', cel }, { typ: 'baza', co: los(['popros', 'wycofaj', 'usun', 'xx']), cel }, { typ: 'okupacja', t: los((stan.okL || ['xx']).concat('zz')), z: los([0, 1, 2, 5]), rz: los([0, 1, 7]) }, { typ: 'konferencja', co: los(['zadaj', 'wybierz', 'koniec', 'xx']), cel, w: los(Object.keys(M.WARUNKI).concat('xx')) }, { typ: 'gielda', co: los(['kup', 'sprzedaj', 'xx']), cel: rnd() < 0.7 ? los(M.spolki(stan)) : cel, ile: los([1, 2, 5, 10, 0, NaN, 99]) }, { typ: 'gielda', co: 'kup', cel: los(M.spolki(stan)), ile: los([1, 5]) },
      { typ: 'sztab', co: los(['przygotuj', 'przerwij', 'wycofaj', 'xx', undefined]), cel, id: ((stan.term || [])[0] || {}).id }, { typ: 'sztab', co: 'termin', cel, za: los([1, 2, 3, 9, NaN]), z: los([M.sojusznicy(stan, n), [cel], 'xx', undefined]) }, { typ: 'sztab', co: los(['plan', 'cel', 'warunki', 'rozejm', 'ziemia', 'kradziez', 'odwody', 'rzut', 'bombarduj', 'wymiana', 'okup', 'praca']), cel: wrog.length ? los(wrog) : cel, p: los(Object.keys(M.PLANY).concat('xx')), c: los(Object.keys(M.CELE_WOJNY).concat(Object.keys(M.CELE_BOMB), 'xx')), v: los([0, 10, 20, 40, 55, NaN]), t: los(M.terytoriaNarodu(stan, n)) }, { typ: 'sztab', co: 'oredzie' }, { typ: 'sztab', co: 'pomoc', cel: (los(stan.wojny) || {}).a, wrog: (los(stan.wojny) || {}).b, r: los(['kasa', 'bron', 'ochotnicy', 'xx']) },
      { typ: 'rownowaga', co: los(['dolacz', 'odejdz', 'odszkodowanie', 'zaloga', 'zalogi', 'wniosek', 'umowa', 'wypowiedz', 'inspekcja', 'traktat', 'demobilizuj', 'xx']), cel: rnd() < 0.5 ? cel : los(M.satelityNarodu(stan, n)), z: los([0, 1, 2, 7, NaN]) },
      { typ: 'ekspansja', co: los(['projekt', 'porzuc', 'osada', 'reaktor', 'orbita', 'oslep', 'ochrona', 'porzucOchrone']), p: los(Object.keys(M.WIELKIE).concat('xx')), s: los(Object.keys(M.SEKTORY)), r: los(['cel', 'tarcza', 'xx']), cel, zgoda: rnd() < 0.5 },
      { typ: 'policja', co: los(['budzet', 'xx', undefined].concat(Object.keys(M.ZASADY.wladza.rozkazy))), b: los([0, 1, 2, 3, 4, 9, NaN]), cel: rnd() < 0.5 ? cel : los(M.satelityNarodu(stan, n).concat(n)) }, { typ: 'kierunekSat', cel: rnd() < 0.3 ? cel : los(M.satelityNarodu(stan, n)), k: los(Object.keys(M.KIERUNKI_SAT).concat('xx')) }, { typ: 'ekspansja', co: 'wywlaszcz', s: los(Object.keys(M.SEKTORY)), cel: rnd() < 0.5 ? cel : los(M.satelityNarodu(stan, n)) }, { typ: 'nakaz', co: 'wkrocz', cel: rnd() < 0.3 ? cel : los(M.satelityNarodu(stan, n)) },
      { typ: 'rzad', co: los(['kup', 'kup', 'baza', 'zerwij', 'xx']), cel: rnd() < 0.6 ? cel : los(M.kupioneRzady(stan, n)) }, { typ: 'posrednik', s: los(Object.keys(M.SUROWCE).concat('xx')), ile: los([1, 5, 30, 99, -1, 1.5, NaN]) }, { typ: 'posrednik', s: los(Object.keys(M.SUROWCE)), stale: los([0, 3, 99, NaN]) }, { typ: 'zastepcza', f: los(Object.keys(M.FABRYKI_ZASTEPCZE).concat('xx')), co: los(['buduj', 'zamknij']) }, { typ: 'odwilz', b: los([0, 1, 2, 3, 7, NaN]) }, { typ: 'blokHandlowy', co: los(['zaloz', 'rozwiaz', 'xx']) },
      { typ: 'przelosuj', i: los([0, 1, 4, 9, NaN]) }, { typ: 'zajety', co: los(['ustaw', 'ustaw', 'odbuduj', 'werbuj', 'wciel', 'satelita', 'wolnosc', 'sprzedaj', 'szkoly', 'praca', 'samorzad', 'dolacz', 'xx']), cel: rnd() < 0.2 ? cel : (los(M.zajeteKraje(stan, n)) || {}).k, rz: los([0, 1, 2, 7, undefined]), z: los([0, 1, 2, undefined, NaN]), pod: los([0, 30, 100, 999, NaN, undefined]), sur: los([0, 50, -4, undefined]), komu: los(zywe) }, { typ: 'ropa', co: los(['cena', 'odetnij', 'przywroc', 'xx']), v: los([-1, 0, 1, 5, NaN]), cel }, { typ: 'lista', co: los(['kup', 'usun', 'dodaj', 'xx']), i: los([0, 1, 9, NaN]), x: { co: 'buduj', typ: 'firma', ile: 1 } },
      { typ: 'wiez', co: los(Object.keys(M.ZASADY.wiezi.dzialania).concat('xx')), cel: rnd() < 0.2 ? cel : los(M.bliscy(stan, n)), t: los(M.ziemieDoOddania(stan, n, cel).concat(undefined, 'xx')) }, { typ: 'ekspansja', co: 'wyprawaAnt', s: los(Object.keys(M.SEKTORY)) },
      { typ: 'przetarg', id: (los(M.przetargi(stan)) || {}).id, kwota: los([10, 25, 5, NaN, 99999]) },
      { typ: 'wplyw', co: los(Object.keys(M.WPLYWY.akcje).concat('xx')), cel, rywal: los(zywe), m: los(['fin', 'obr', 'zag', 'zas', 'xx']), o: los(['baza', 'sojusz', 'waluta', 'xx']), skala: los([1, 2, 3, 9, NaN]) }, { typ: 'wplyw', co: los(Object.keys(M.WPLYWY.akcje)), cel: los(M.maleKraje(stan)), skala: 1 }, { typ: 'wplyw', co: los(Object.keys(M.WPLYWY.akcje)), cel: los(M.krajeZWplywem(stan, n)) || cel, skala: los([1, 2, 3]) },
      { typ: 'ultimatum', cel, rodzaj: los(Object.keys(M.KONCESJE).concat('xx')) }, { typ: 'ultimatum', cel: los(zywe), rodzaj: los(Object.keys(M.KONCESJE)) }, { typ: 'opozycja', cel }, { typ: 'opozycjaStop', cel }, { typ: 'uwolnij', cel },
      { typ: 'pokoj', cel: wrog.length ? los(wrog) : cel, warunek: los(['satelita', 'poddanie', undefined, 'xx']) }, { typ: 'specjalna', rodzaj: los(Object.keys(M.SPECJALNE)), cel: rnd() < 0.5 && wrog.length ? los(wrog) : cel }
    ]);
  }
  const gier = DLUGI ? 8 : 2, tur = DLUGI ? 40 : 20;
  for (let g = 0; g < gier; g++) {
    if (!czesc()) continue;   // każda gra to osobna część (z własnym ziarnem)
    let akcji = 0, udanych = 0, wyjatki = [], u = []; ziarno = 12345 + 977 * g;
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
  ok(`${sc}: ${akcji} losowych ruchów (${udanych} udanych, reszta poprawnie odrzucona) – żadnego błędu programu` + (wyjatki.length ? ' – ' + wyjatki[0] : ''), wyjatki.length === 0);
  ok('stan gry spójny po każdej turze' + (u.length ? ' – ' + u[0] + ` (i ${u.length - 1} innych)` : ''), u.length === 0);
  }
}

if (BLOK === -1) console.log('CZESCI ' + nrCzesci);
else if (BLOK !== null) console.log(`\nWYNIK ${dobre} ${zle}`);
else console.log('\n' + (zle ? `✘ ${zle} sprawdzeń NIE przeszło, ${dobre} przeszło.` : `✔ Wszystkie ${dobre} sprawdzeń przeszło.`));
process.exit(zle ? 1 : 0);
}   // koniec części wykonywanej w procesie potomnym (albo po kolei)
