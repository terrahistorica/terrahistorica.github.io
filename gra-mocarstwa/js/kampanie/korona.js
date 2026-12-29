// ============================================================================
//  MOCARSTWA – kampania „Korona i popiół” (intrygi dworskie): zasady, bez okien i bez DOM (działa też w Node)
//  Ekran: js/kampanie/korona-ekran.js, wygląd: js/kampanie/korona.css, szkielet: js/kampanie/rdzen.js
//
//  Bohaterami są ludzie. Każda osoba pamięta decyzje (pam), a to, co spotka jedną, obchodzi jej przyjaciół i wrogów (rel).
//  Każdy rozdział to inna plansza: 1 stół uczty, 2 stół rady, 3 zimowa mapa saneczek ze zbożem, 4 krąg podejrzanych ze sznurkami,
//  5 lina na wiecu, 6 zaloty i drzewo rodziny, 7 traktat z trzema posłami, 8 testament i księga kronikarza.
//
//  Stan k.g: { os: { id: { z zaufanie −10..10, at {miecz…}, rep {miecz… (co mówią ludzie)}, zn {miecz: 1… (sprawdzone)}, c [cecha jawna, ukryta], zc 0/1,
//                          sek nr sekretu, zs 0/1/2 (nieznany, znany, zużyty), amb, za 0/1, stan 'dwor'|'wygnanie'|'wiezienie'|'grob', urzad, pam [{r, w, t}] } },
//              dod { id: dane osób, które przyszły później (małżonek, Floris) }, rel { 'a|b': −2..2 }, zrel { 'a|b': 1 }, skarb, lud 0..10,
//              plotki [{r, t}], dzieje [{r, t}], fl { ślady decyzji z rozdziałów }, dzieci [..], r { stan bieżącego rozdziału } }
//  Ruchy gracza są na końcu pliku w KG.gra; każdy zwraca { ok, blad? , tekst?, zm?: [[id, zmiana zaufania]] }.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, KG = Z.KG, ID = 'korona';

  // ---- Liczby do strojenia: [łatwy, średni, trudny, legenda] -----------------------------------------------------------------------------------------
  const STR = {
    uczta:    { audiencje: [6, 5, 4, 4], zamiany: [4, 3, 2, 2], czesc: [0.8, 0.96, 0.99, 1.01], klotnie: [6, 4, 3, 2] },
    rada:     { tygodnie: 9, audiencje: [3, 2, 2, 2], cel: [0.68, 0.86, 0.82, 0.83], sila: [0, 2, 3, 3], uraza: [1, 2, 2, 3], skarb: [10, 20, 25, 30], pensje: [5, 8, 8, 8] },
    chleb:    { tygodnie: 10, audiencje: [3, 2, 2, 2], groby: [60, 38, 30, 30], spichlerz: [56, 42, 40, 38], prywatne: [1, 0.72, 0.7, 0.7], sanie: [4, 3, 3, 3], lud: [3, 4, 4, 5] },
    spisek:   { tygodnie: [6, 5, 4, 4], ruchy: [3, 2, 2, 2], osob: [11, 16, 15, 17], ilu: [3, 4, 5, 5], pomylki: [2, 1, 1, 0] },
    wiec:     { dni: 8, wyslannicy: [3, 3, 3, 3], agenci: [3, 5, 6, 6], moc: [2, 4, 4, 5], prog: [12, 13, 13, 15], start: [0, -1, -1, -1], ujaw: [2, 1, 1, 1] },
    slub:     { zaloty: 5, lata: 12, wieczory: [3, 2, 2, 2], suma: [11, 12, 13, 13], drugie: [8, 10, 11, 11], zgoda: [4, 5, 6, 7], sprawy: [5, 4, 4, 3] },
    granica:  { dni: [6, 5, 5, 5], strata: [10, 9, 8, 7], cierpliwosc: [4, 3, 3, 2], wrog: [8, 10, 11, 12], luz: [2, 0, 0, 0] },
    sad:      { tygodnie: [10, 9, 9, 8], glosy: [0.68, 0.8, 0.82, 0.88], punkty: [7, 11, 11, 11] }
  };
  const P = (k, l) => (Array.isArray(l) ? l[KG.POZIOMY[k.poz].nr] : l);

  // ---- Słowniki -------------------------------------------------------------------------------------------------------------------------------------------------
  const ATR = ['miecz', 'liczby', 'slowo', 'oko', 'serce'];
  const ATRN = { miecz: 'Miecz', liczby: 'Liczby', slowo: 'Słowo', oko: 'Oko', serce: 'Serce' };
  const ATRO = { miecz: 'wojsko i odwaga', liczby: 'rachunki', slowo: 'rozmowa', oko: 'spostrzegawczość', serce: 'troska o ludzi' };
  const RODY = {
    varga: { n: 'Varga', op: 'Górale. Kopalnie, żelazo, krótkie zdania.' }, montferre: { n: 'Montferre', op: 'Winnice i maniery. Jedno zależy od drugiego.' },
    hjelm: { n: 'Hjelm', op: 'Północ i flota. Nie wierzą w drogi, które nie falują.' }, debno: { n: 'Dębno', op: 'Równiny, zboże i pamięć do cen zboża.' },
    contarra: { n: 'Contarra', op: 'Kupcy. Pożyczali obu stronom wojny.' }, dwor: { n: 'bez rodu', op: 'Ludzie, którzy na dworze pracują.' }, obcy: { n: 'z zagranicy', op: 'Przyjechali i zostali.' }
  };
  const R5 = ['varga', 'montferre', 'hjelm', 'debno', 'contarra'];
  // cechy charakteru: [forma męska, forma żeńska, co to znaczy w grze]
  const CECHY = {
    dumny: ['dumny', 'dumna', 'Chce siedzieć blisko tronu. Przeprosiny działają podwójnie.'], msciwy: ['mściwy', 'mściwa', 'Urazy bolą o połowę mocniej.'],
    lagodny: ['łagodny', 'łagodna', 'Urazy bolą o połowę mniej.'], gadatliwy: ['gadatliwy', 'gadatliwa', 'O wszystkim, co tę osobę spotka, dowie się dwór.'],
    chciwy: ['chciwy', 'chciwa', 'W skarbcu i na saniach zawsze czegoś brakuje.'], uczciwy: ['uczciwy', 'uczciwa', 'Skarbiec rośnie, worki docierają.'],
    odwazny: ['odważny', 'odważna', 'Jedzie przez zamieć i nie boi się wilków.'], leniwy: ['leniwy', 'leniwa', 'W radzie pracuje o 1 słabiej, gdy nikt nie pilnuje.'],
    pobozny: ['pobożny', 'pobożna', 'Lubi sąsiedztwo kapelana. Ceni Serce.'], wierny: ['wierny', 'wierna', 'Zaufanie nigdy nie spada poniżej zera.']
  };
  const PRZECIW = { msciwy: 'lagodny', lagodny: 'msciwy', chciwy: 'uczciwy', uczciwy: 'chciwy', odwazny: 'leniwy', leniwy: 'odwazny' };
  const URZEDY = {
    marszalek: { n: 'Marszałek', a: 'miecz', op: 'wojsko' }, skarbnik: { n: 'Skarbnik', a: 'liczby', op: 'pieniądze' }, kanclerz: { n: 'Kanclerz', a: 'slowo', op: 'listy i układy' },
    pieczec: { n: 'Strażnik Pieczęci', a: 'oko', op: 'tajemnice' }, jalmuznik: { n: 'Jałmużnik', a: 'serce', op: 'ubodzy' }, ochmistrz: { n: 'Ochmistrz', a: null, op: 'zgoda w radzie' }
  };
  const URZ = Object.keys(URZEDY);
  const AMB = { urzad: 'chce urzędu', ziemia: 'chce ziemi', zloto: 'chce złota', honor: 'chce uznania', spokoj: 'chce spokoju', wiedza: 'chce ksiąg i map' };

  // ---- Dworzanie: f = [mianownik, dopełniacz, celownik, biernik, narzędnik] ------------------------------------------------------------------------------------
  const O = (f, naz, rod, p, wiek, at, c, amb, op, glowa) => ({ f, naz, rod, p, wiek, at, c, amb, op, glowa: glowa ? 1 : 0 });
  const st = x => [x, x, x, x, x];
  const OSOBY = {
    bartal: O(['Bartal', 'Bartala', 'Bartalowi', 'Bartala', 'Bartalem'], 'Varga', 'varga', 'm', 61, [5, 2, 2, 3, 3], 'dumny', ['urzad', 'honor'], 'Siedem lat wojny, sześć ran, jeden żart. Opowiada go przy każdej okazji.', 1),
    ilka: O(['Ilka', 'Ilki', 'Ilce', 'Ilkę', 'Ilką'], 'Varga', 'varga', 'k', 24, [4, 2, 3, 3, 4], 'odwazny', ['honor', 'ziemia'], 'Córka Bartala. Dowodziła jazdą, kiedy bracia dowodzili piwnicą.'),
    dragan: O(['Dragan', 'Dragana', 'Draganowi', 'Dragana', 'Draganem'], 'Varga', 'varga', 'm', 33, [4, 1, 2, 3, 1], 'msciwy', ['urzad', 'zloto'], 'Bratanek Bartala. Prowadzi spis osób, które go obraziły. Spis ma indeks.'),
    odile: O(st('Odile'), 'Montferre', 'montferre', 'k', 55, [1, 3, 5, 4, 2], 'dumny', ['honor', 'urzad'], 'Wdowa po trzech mężach. O żadnym nie mówi źle i to niepokoi ludzi.', 1),
    lucien: O(['Lucien', 'Luciena', 'Lucienowi', 'Luciena', 'Lucienem'], 'Montferre', 'montferre', 'm', 29, [2, 1, 4, 2, 3], 'leniwy', ['wiedza', 'spokoj'], 'Syn Odile. Pisze poemat o wojnie, na której nie był.'),
    perrina: O(['Perrina', 'Perriny', 'Perrinie', 'Perrinę', 'Perriną'], 'Montferre', 'montferre', 'k', 38, [1, 4, 3, 3, 4], 'pobozny', ['spokoj', 'wiedza'], 'Dziesięć lat w klasztorze. Wróciła, bo tam też była polityka.'),
    sigrun: O(st('Sigrun'), 'Hjelm', 'hjelm', 'k', 47, [5, 3, 2, 3, 2], 'odwazny', ['urzad', 'ziemia'], 'Dowodziła flotą. Na lądzie mówi tak, jakby ciągle wiało.', 1),
    torvald: O(['Torvald', 'Torvalda', 'Torvaldowi', 'Torvalda', 'Torvaldem'], 'Hjelm', 'hjelm', 'm', 44, [3, 3, 1, 5, 3], 'wierny', ['spokoj', 'honor'], 'Brat Sigrun. W zeszłym roku powiedział cztery zdania. Trzy się sprawdziły.'),
    aslaug: O(st('Aslaug'), 'Hjelm', 'hjelm', 'k', 22, [2, 3, 5, 2, 3], 'gadatliwy', ['wiedza', 'urzad'], 'Zna pięć języków i w każdym zna plotki.'),
    mszczuj: O(['Mszczuj', 'Mszczuja', 'Mszczujowi', 'Mszczuja', 'Mszczujem'], 'Dębno', 'debno', 'm', 58, [2, 3, 3, 1, 4], 'lagodny', ['ziemia', 'spokoj'], 'Ma największe spichlerze w kraju. Twierdzi, że są puste, i zaprasza na obiad.', 1),
    jagna: O(['Jagna', 'Jagny', 'Jagnie', 'Jagnę', 'Jagną'], 'Dębno', 'debno', 'k', 41, [1, 5, 2, 3, 3], 'uczciwy', ['urzad', 'wiedza'], 'Siostra Mszczuja. Liczy wszystko, także ile razy ktoś skłamał.'),
    wit: O(['Wit', 'Wita', 'Witowi', 'Wita', 'Witem'], 'Dębno', 'debno', 'm', 26, [3, 2, 3, 2, 3], 'gadatliwy', ['honor', 'zloto'], 'Syn Mszczuja. Dwa razy zmienił stronę w wojnie, za każdym razem z grzeczności.'),
    baldo: O(['Baldassare', 'Baldassarego', 'Baldassaremu', 'Baldassarego', 'Baldassarem'], 'Contarra', 'contarra', 'm', 52, [1, 5, 4, 3, 1], 'chciwy', ['zloto', 'urzad'], 'Finansował obie armie. Obie przegrały, on nie.', 1),
    fiammetta: O(['Fiammetta', 'Fiammetty', 'Fiammetcie', 'Fiammettę', 'Fiammettą'], 'Contarra', 'contarra', 'k', 31, [2, 4, 4, 4, 1], 'msciwy', ['ziemia', 'zloto'], 'Szwagierka Baldassarego. Czyta umowy od końca, bo tam jest prawda.'),
    nestore: O(['Nestore', 'Nestorego', 'Nestoremu', 'Nestorego', 'Nestorem'], 'Contarra', 'contarra', 'm', 67, [1, 4, 3, 4, 2], 'leniwy', ['spokoj', 'wiedza'], 'Wuj. Głuchy na jedno ucho, za każdym razem na inne.'),
    anzelm: O(['Anzelm', 'Anzelma', 'Anzelmowi', 'Anzelma', 'Anzelmem'], 'kapelan', 'dwor', 'm', 63, [1, 2, 4, 3, 5], 'pobozny', ['spokoj', 'honor'], 'Kapelan. Spowiadał obie strony i od tamtej pory źle sypia.'),
    zefiryn: O(['Zefiryn', 'Zefiryna', 'Zefirynowi', 'Zefiryna', 'Zefirynem'], 'Kos, kronikarz', 'dwor', 'm', 49, [1, 3, 4, 4, 2], 'dumny', ['wiedza', 'honor'], 'Pisze kronikę królestwa. Kto go urazi, ten w niej jest niższy.'),
    malgorzata: O(['Małgorzata', 'Małgorzaty', 'Małgorzacie', 'Małgorzatę', 'Małgorzatą'], 'Rudl, medyczka', 'dwor', 'k', 45, [1, 3, 2, 4, 5], 'uczciwy', ['wiedza', 'spokoj'], 'Zszywała wszystkich przy tym stole. Wie, kto krzyczał.'),
    hasan: O(['Hasan', 'Hasana', 'Hasanowi', 'Hasana', 'Hasanem'], 'al-Rukn, budowniczy', 'dwor', 'm', 50, [2, 5, 2, 3, 3], 'lagodny', ['wiedza', 'zloto'], 'Przyjechał postawić most na miesiąc. To było przed wojną.'),
    koszalka: O(['Koszałka', 'Koszałki', 'Koszałce', 'Koszałkę', 'Koszałką'], 'błaźnica', 'dwor', 'k', 35, [1, 1, 4, 5, 3], 'gadatliwy', ['zloto', 'honor'], 'Jedyna osoba na dworze, której płacą za mówienie prawdy. Zalegają od marca.')
  };
  const LISTA = Object.keys(OSOBY), GLOWY = LISTA.filter(i => OSOBY[i].glowa);

  // sekrety: t – co, m – co z tego wynika
  const SEKRETY = [
    'List do drugiej strony, wysłany w trzecim roku wojny. Z pozdrowieniami.', 'Trzysta talarów długu w szynku „Pod Suchym Karpiem”.', 'Dziecko w Porcie Zimnym, o którym rodzina nie wie.', 'Czytać nie umie. Trzyma księgi do góry nogami i kiwa głową.',
    'Testament stryja jest pisany tą samą ręką co listy do krawca.', 'Klejnoty rodowe sprzedane. W szkatule leży szkło.', 'Herb kupiony od wędrownego malarza za dwie kozy.', 'Spod Karpiej Grobli uciekło trzech jeźdźców. Drugi z nich siedzi dziś na dworze.',
    'Co miesiąc wysyła sakiewkę do klasztoru na nazwisko, którego tam nie znają.', 'Wiersze pod cudzym nazwiskiem. Cudze nazwisko jest z tego sławne.', 'Zakład u bankiera, że ta korona nie dotrwa do wiosny.', 'Drugie małżeństwo, na wyspach. Pierwsze też trwa.',
    'Pamiętnik, w którym jest cały dwór. Z rysunkami.', 'Podwójna księga: jedna dla skarbca, druga prawdziwa.', 'Sól przewożona nocą w trumnach. Trumny wracają puste.', 'Mszy słucha z grzeczności. Modli się do czegoś innego.',
    'Fałszywa blizna. Prawdziwa historia o bliźnie jest o schodach.', 'Listy od człowieka, który w tamtym roku palił mosty.', 'Boi się koni. Od dwudziestu lat udaje kontuzję.', 'Kopia klucza do królewskiej spiżarni. I do skarbca.'
  ];
  // plotki, które niczego nie znaczą, ale dwór nie mógłby bez nich żyć
  const PLOTKI = ['Paź przysięga, że duch w północnej wieży prosił o koc.', 'Kucharz odszedł. Zostawił przepis, z którego wynika, że gotował z pamięci cudzej.', 'W królewskiej stajni urodził się źrebak. Trzy rody twierdzą, że ich.', 'Kaczki na fosie ustawiają się od wczoraj według starszeństwa.', 'Zegar na wieży spóźnia się kwadrans. Dwór też, więc nikt nie zauważył.',
    'Ktoś dorysował wąsy na portrecie poprzedniego króla. Podobieństwo wzrosło.', 'W kaplicy znaleziono trzy pary rękawiczek i ani jednego grzesznika.', 'Szewc mówi, że połowa dworu ma buty na kredyt. Druga połowa ma je na wojnie.', 'Pies Anzelma zjadł list. List był anonimowy, pies już nie.', 'Praczka zna wszystkie plamy w królestwie i niczego nie powie, jeśli dostanie mydło.',
    'Heroldowi pękła trąbka. Od dwóch dni ogłasza ustami.', 'Na schodach do lochu ktoś postawił doniczkę.', 'Podobno w Sarencie noszą teraz krótkie peleryny. Rada żąda śledztwa.', 'Mysz w skarbcu schudła.', 'Gwardzista zasnął na warcie i przez sen podał hasło. Ładnie brzmiało.',
    'Ogrodnik twierdzi, że krzak pod oknem tronowym słyszy za dużo.', 'Dwóch paziów pobiło się o to, czyja plotka była pierwsza.', 'Na targu sprzedają popiół z wojny domowej. Świeży.', 'Malarz pyta, czy na portrecie korona ma być prosta.', 'W kronice pojawił się kleks w kształcie Dębna. Dębno żąda większego.'];

  // ---- Dostęp do osób ----------------------------------------------------------------------------------------------------------------------------------------------
  const dane = (k, id) => OSOBY[id] || k.g.dod[id];
  const os = (k, id) => k.g.os[id];
  const im = (k, id, p = 0) => { const D = dane(k, id); return D ? D.f[p] : '?'; };
  const rodz = (k, id, m, z) => (dane(k, id).p === 'k' ? z : m);
  const naDworze = k => Object.keys(k.g.os).filter(id => k.g.os[id].stan === 'dwor');
  const ma = (k, id, c) => { const o = os(k, id); return !!o && o.c.includes(c); };
  const cecha = (k, id, c) => rodz(k, id, CECHY[c][0], CECHY[c][1]);
  const para = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const rel = (k, a, b) => k.g.rel[para(a, b)] || 0;
  const znaRel = (k, a, b) => !!k.g.zrel[para(a, b)];
  const poznajRel = (k, a, b) => { k.g.zrel[para(a, b)] = 1; };
  const zRodu = (k, rod) => naDworze(k).filter(id => dane(k, id).rod === rod);
  const glowaRodu = (k, rod) => { const l = zRodu(k, rod); return l.find(id => dane(k, id).glowa) || l.sort((a, b) => dane(k, b).wiek - dane(k, a).wiek)[0] || null; };
  const sredniaRodu = (k, rod) => { const l = zRodu(k, rod); return l.length ? l.reduce((s, id) => s + os(k, id).z, 0) / l.length : -3; };
  const atr = (k, id, a, wiedza) => { const o = os(k, id); return wiedza && !o.zn[a] ? o.rep[a] : o.at[a]; };
  const wUrzedzie = (k, u) => naDworze(k).find(id => os(k, id).urzad === u) || null;
  const plotka = (k, t) => { k.g.plotki.unshift({ r: k.nr, t }); if (k.g.plotki.length > 40) k.g.plotki.length = 40; };
  const RELN = { '-2': 'waśń', '-1': 'niechęć', 0: 'obojętność', 1: 'sympatia', 2: 'przyjaźń' };
  const lista = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' i ' + l[l.length - 1]);

  // ---- Pamięć dworu: zmiana zaufania jednej osoby obchodzi jej przyjaciół i wrogów ------------------------------------------------------------------------------
  function zapamietaj(k, id, w, t) { const o = os(k, id); if (!o || !w) return 0; const przed = o.z; o.z = KG.ogr(o.z + w, ma(k, id, 'wierny') ? 0 : -10, 10); o.pam.push({ r: k.nr, w, t }); if (o.pam.length > 16) { let i = 0; o.pam.forEach((p, j) => { if (Math.abs(p.w) < Math.abs(o.pam[i].w)) i = j; }); o.pam.splice(i, 1); } return o.z - przed; }
  function wplyw(k, id, w, t, cicho) {
    if (!os(k, id) || !w) return []; let x = w; if (w < 0 && ma(k, id, 'msciwy')) x = Math.floor(w * 1.5); if (w < 0 && ma(k, id, 'lagodny')) x = Math.ceil(w / 2) || -1;
    const zm = [[id, x]]; zapamietaj(k, id, x, t);
    if ((!cicho && Math.abs(w) >= 2) || (ma(k, id, 'gadatliwy') && !cicho)) for (const b of naDworze(k)) { if (b === id) continue; const r = rel(k, id, b); if (Math.abs(r) < 2) continue; const d = Math.sign(w) * Math.sign(r); zapamietaj(k, b, d, `${im(k, id)}: ${t.charAt(0).toLowerCase()}${t.slice(1)}`); zm.push([b, d]); }
    return zm;
  }
  const zmLud = (k, d) => { k.g.lud = KG.ogr(k.g.lud + d, 0, 10); };
  const zmSkarb = (k, d) => { k.g.skarb = Math.max(0, k.g.skarb + d); };
  const kronika = (k, t) => { k.g.dzieje.push({ r: k.nr, t }); };
  const ok = (tekst, x) => Object.assign({ ok: true, tekst }, x), nie = blad => ({ ok: false, blad });

  // co jeszcze nieznanego można usłyszeć od osoby na audiencji: umiejętności, ukryta cecha, ambicja, waśnie i przyjaźnie
  const nieznane = (k, id) => { const o = os(k, id), n = []; if (ATR.some(a => !o.zn[a])) n.push('umiejętności'); if (!o.zc) n.push('charakter'); if (!o.za) n.push('ambicja'); if (naDworze(k).some(b => b !== id && rel(k, id, b) && !znaRel(k, id, b))) n.push('waśnie'); return n; };
  function poznaj(k, id) { const o = os(k, id); ATR.forEach(a => { o.zn[a] = 1; }); o.zc = 1; o.za = 1; for (const b of naDworze(k)) if (b !== id && rel(k, id, b)) poznajRel(k, id, b); }

  // sekret w dłoni: przemilczeć (raz, +2 zaufania) – działa w każdym rozdziale; przycisnąć można tam, gdzie ktoś odmawia
  function przemilcz(k, id) { const o = os(k, id); if (!o || o.stan !== 'dwor') return nie('Tej osoby nie ma na dworze.'); if (o.zs !== 1) return nie('Nie znasz sekretu tej osoby.'); o.zs = 2; return ok(`${im(k, id)} już wie, że znasz sekret i że nikomu go nie powiesz.`, { zm: wplyw(k, id, 2, 'Sekret został w czterech ścianach', true) }); }
  const zuzyjSekret = (k, id, t) => { os(k, id).zs = 2; return wplyw(k, id, -4, t || 'Szantaż na audiencji', true); };
  function poznajSekret(k, id) { const o = os(k, id); if (!o || o.zs) return null; o.zs = 1; return SEKRETY[o.sek]; }

  // ---- Początek kampanii: dwór z losowymi umiejętnościami, cechami, sekretami i siecią waśni ----------------------------------------------------------------------
  function nowa(k) {
    const g = k.g = { os: {}, dod: {}, rel: {}, zrel: {}, skarb: P(k, [70, 60, 50, 45]), lud: 5, plotki: [], dzieje: [], fl: {}, dzieci: [], r: null };
    const sek = KG.tasuj(k, SEKRETY.map((_, i) => i));
    LISTA.forEach((id, n) => { const D = OSOBY[id], at = {}, rep = {};
      ATR.forEach((a, i) => { at[a] = KG.ogr(D.at[i] + KG.wybierz(k, [0, 0, 0, 1, -1]), 1, 5); rep[a] = KG.ogr(at[a] + KG.wybierz(k, [0, 0, 0, 1, -1]), 1, 5); });
      let c2; do c2 = KG.wybierz(k, Object.keys(CECHY)); while (c2 === D.c || PRZECIW[D.c] === c2);
      g.os[id] = { z: KG.rzut(k, -1, 2), at, rep, zn: {}, c: [D.c, c2], zc: 0, sek: sek[n], zs: 0, amb: KG.wybierz(k, D.amb), za: 0, stan: 'dwor', urzad: null, pam: [] }; });
    const ust = (a, b, w, zna) => { if (a === b || g.rel[para(a, b)] !== undefined) return false; g.rel[para(a, b)] = w; if (zna) g.zrel[para(a, b)] = 1; return true; };
    for (const r of R5) { const l = LISTA.filter(i => OSOBY[i].rod === r); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) ust(l[i], l[j], KG.wybierz(k, [2, 1, 1, 1, -1]), true); }
    const rr = KG.tasuj(k, R5), wasnie = [[rr[0], rr[1]], [rr[2], rr[3]], [rr[4], KG.wybierz(k, rr.slice(0, 4))]]; g.fl.wasnie = wasnie;   // stare waśnie rodów: głowy na noże, reszta z rozpędu
    for (const [a, b] of wasnie) { const A = LISTA.filter(i => OSOBY[i].rod === a), B = LISTA.filter(i => OSOBY[i].rod === b); for (const x of A) for (const y of B) if (OSOBY[x].glowa && OSOBY[y].glowa) ust(x, y, -2, true); else if (KG.szansa(k, 0.4)) ust(x, y, -1, KG.szansa(k, 0.6)); }
    const dorzuc = (ile, w) => { for (let n = 0, p = 0; n < ile && p < 200; p++) { const a = KG.wybierz(k, LISTA), b = KG.wybierz(k, LISTA); if (OSOBY[a].rod === OSOBY[b].rod && OSOBY[a].rod !== 'dwor') continue; if (ust(a, b, w, KG.szansa(k, 0.35))) n++; } };
    dorzuc(6, -2); dorzuc(5, -1); dorzuc(8, 1); dorzuc(5, 2);
  }
  // stan po rozdziale, którego gracz nie rozegrał (podgląd, próby): żeby dalsze rozdziały miały z czego wynikać
  function uzupelnij(k) {
    const g = k.g; if (k.nr > 2 && !URZ.some(u => wUrzedzie(k, u))) for (const u of URZ) { const a = URZEDY[u].a || 'slowo', l = naDworze(k).filter(i => !os(k, i).urzad && OSOBY[i]).sort((x, y) => os(k, y).at[a] - os(k, x).at[a]); if (l[0]) os(k, l[0]).urzad = u; }
    if (k.nr > 6 && !g.fl.slub) { g.fl.slub = { kto: null }; } if (k.nr > 6 && !g.dzieci.length) { for (let i = 0; i < 2; i++) g.dzieci.push(noweDziecko(k, i, null, 12 - i * 3)); g.dzieci.forEach(d => { for (let n = 0; n < 7; n++) { const a = KG.wybierz(k, ATR); d.at[a] = Math.min(d.tal[a], d.at[a] + 1); } }); }
  }
  // ocena rozdziału do sądu historii (−2..2)
  const ocen = (k, w) => { k.g.fl['o' + k.nr] = KG.ogr(Math.round(w), -2, 2); };

  const ROZ = {};   // ROZ[nr] = { zacznij(k), cele(k), bot(k) }

  // ==========================================================================================================================================================
  //  1. UCZTA – rozsadzanie gości. Miejsca 0–5 to jedna strona stołu, 6–11 druga; i % 6 = odległość od tronu; naprzeciw siebie siedzą i oraz i ± 6.
  //  r = { faza 'przed'|'uczta', goscie [12], stol [id…12], strefy { kominek, wino, drzwi, muzycy: [miejsca] }, zyczenia { id: rodzaj }, zz { id: 1 znane },
  //        aud, zamiany, danie 0–3, toast, paz 0|1 (strona), zad, kl, cel, lim, sekrety, ost { h, kl, zad, tekst[] }, zdarzenie }
  // ==========================================================================================================================================================
  const ZYCZENIA = {
    kominek: { n: 'przy kominku', t: 'Chce siedzieć przy kominku', s: (S, i) => S.kominek.includes(i) }, wino: { n: 'przy winie', t: 'Chce mieć wino w zasięgu ręki', s: (S, i) => S.wino.includes(i) },
    cisza: { n: 'z dala od muzyków', t: 'Nie znosi muzyki', s: (S, i) => !S.muzycy.includes(i), kara: 1 }, przeciag: { n: 'nie w przeciągu', t: 'Nie usiądzie w przeciągu', s: (S, i) => !S.drzwi.includes(i), kara: 1 },
    daleko: { n: 'daleko od tronu', t: 'Woli siedzieć daleko od tronu', s: (S, i) => i % 6 >= 4 }, swoi: { n: 'obok kogoś z rodu', t: 'Chce mieć obok kogoś ze swojego rodu', sasiad: 1 }, obcy: { n: 'między obcymi', t: 'Nie chce siedzieć obok własnej rodziny', sasiad: -1 }
  };
  const BOK = { '-2': -3, '-1': -1, 0: 0, 1: 1, 2: 2 }, NAP = { '-2': -2, '-1': -1, 0: 0, 1: 1, 2: 1 };
  const boki = i => [i % 6 ? i - 1 : -1, i % 6 < 5 ? i + 1 : -1], naprzeciw = i => (i + 6) % 12;
  // tabela stołu: wszystko, co wpływa na humor; wiedza = true liczy tylko to, co gracz już wie
  function tabelaStolu(k, goscie, wiedza) {
    const r = k.g.r, T = { id: goscie, ranga: [], zycz: [], bok: [], nap: [], sw: [], rod: [], zg: [] };
    goscie.forEach((id, a) => { const D = dane(k, id), dumny = D.c === 'dumny' || (ma(k, id, 'dumny') && (!wiedza || os(k, id).zc)), prog = D.glowa ? 2 : dumny ? 3 : 0, zw = r.zyczenia[id], Y = zw && (!wiedza || r.zz[id]) ? ZYCZENIA[zw] : null;
      T.ranga.push([0, 1, 2, 3, 4, 5].map(p => (!prog ? 0 : p < prog ? 1 : D.glowa && dumny ? -3 : -2)));
      T.zycz.push(goscie.map((_, i) => (Y && Y.s ? (Y.s(r.strefy, i) ? (Y.kara ? 0 : 2) : Y.kara ? -2 : 0) : 0))); T.sw.push(Y && Y.sasiad ? Y.sasiad : 0); T.rod.push(D.rod); T.zg.push(D.rod !== 'dwor' && goscie.some(x => x !== id && dane(k, x).rod === D.rod));
      const R = goscie.map(b => (b === id || (wiedza && !znaRel(k, id, b)) ? 0 : rel(k, id, b))); T.bok.push(R.map(x => BOK[x])); T.nap.push(R.map(x => NAP[x])); });
    return T;
  }
  // M = numery gości na miejscach 0–11; wynik: humor każdego, kłótnie, suma
  function ocenStol(T, M, toast) {
    const h = new Array(12), kl = []; let zad = 0, zli = 0, suma = 0;
    for (let i = 0; i < 12; i++) { const a = M[i], [l, p] = boki(i); let s = 1 + T.ranga[a][i % 6] + T.zycz[a][i] + T.nap[a][M[naprzeciw(i)]] + (toast === a ? 2 : 0), rod = false;
      for (const j of [l, p]) if (j >= 0) { s += T.bok[a][M[j]]; if (T.rod[M[j]] === T.rod[a]) rod = true; if (j > i && T.bok[a][M[j]] === -3) kl.push([a, M[j]]); }
      if (i < 6 && T.nap[a][M[i + 6]] === -2) kl.push([a, M[i + 6]]);
      if (T.sw[a] && T.zg[a]) s += T.sw[a] > 0 ? (rod ? 2 : 0) : rod ? -2 : 0; h[i] = s; if (s >= 2) zad++; if (s < 0) zli++; suma += s; }
    return { h, kl, zad, zli, suma };
  }
  const wartStolu = (o, wag) => o.zad * 3 + Math.max(-6, o.suma) * 0.25 - o.kl.length * (wag || 5) - o.zli * 0.8;
  function najlepszyStol(k, goscie, wiedza, starty, chce) {
    const T = tabelaStolu(k, goscie, wiedza); let naj = null, nw = -1e9; const S = k.g.r.strefy, bonus = M => (chce && !szeptZ(T, M, 0) && !szeptZ(T, M, 1) ? -4 : 0);
    for (let s = 0; s < starty; s++) { const M = KG.tasuj(k, goscie.map((_, i) => i)); let w = wartStolu(ocenStol(T, M)) + bonus(M), lep = true;
      while (lep) { lep = false; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { [M[i], M[j]] = [M[j], M[i]]; const n = wartStolu(ocenStol(T, M)) + bonus(M); if (n > w + 1e-9) { w = n; lep = true; } else [M[i], M[j]] = [M[j], M[i]]; } }
      if (w > nw) { nw = w; naj = M.slice(); } }
    return { M: naj, w: nw, o: ocenStol(T, naj), T, S };
  }
  // paź stoi przy winie (miejsca 2–3 albo 8–9): lubiący się sąsiedzi mówią tam szczerze
  const szeptZ = (T, M, strona) => T.bok[M[2 + strona * 6]][M[3 + strona * 6]] > 0;
  const WADY = { wino: 'Rozlane wino. {a} i {b} mają teraz wspólną plamę i osobne wersje.', drzwi: 'Wiatr otworzył drzwi po drugiej stronie. Przeciąg zmienił ofiary.', muzycy: 'Muzycy przenieśli się bliżej tronu, bo tam jest cieplej.', goniec: '{a} wychodzi: {pow}. Na wolne miejsce wchodzi {b}.' };
  const POWODY = ['ząb', 'pilny list bez podpisu', 'koń się oźrebił', 'nagłe postanowienie poprawy', 'karp był sprzed koronacji'];
  ROZ[1] = {
    zacznij(k) {
      const g = k.g, s = KG.rzut(k, 0, 1), m = (l) => l.map(i => (s ? (i + 6) % 12 : i)), reszta = KG.tasuj(k, LISTA.filter(i => !OSOBY[i].glowa)), goscie = KG.tasuj(k, GLOWY.concat(reszta.slice(0, 7)));
      g.r = { nr: 1, faza: 'przed', goscie, stol: goscie.slice(), strefy: { kominek: m([1, 2, 3]), wino: [2, 3, 8, 9], drzwi: m([10, 11]), muzycy: m([4, 5, 11]) }, zyczenia: {}, zz: {}, aud: P(k, STR.uczta.audiencje), zamiany: 0, danie: 0, toast: null, paz: 0, zad: 0, kl: 0, cel: 1, lim: P(k, STR.uczta.klotnie), sekrety: 0, ost: null, zdarzenie: null };
      const r = g.r, zyczenie = id => { const D = OSOBY[id], sw = R5.includes(D.rod), l = ['kominek', 'wino', 'cisza', 'przeciag'].concat(D.glowa || D.c === 'dumny' ? [] : ['daleko'], sw ? ['swoi', 'obcy'] : []); r.zyczenia[id] = KG.wybierz(k, l); if (KG.szansa(k, 0.4)) r.zz[id] = 1; };
      LISTA.forEach(zyczenie); const naj = najlepszyStol(k, goscie, false, 10, false); r.cel = Math.max(12, Math.floor(naj.o.zad * 3 * P(k, STR.uczta.czesc)));
      plotka(k, 'Kucharz pyta, czy noże mają być ostre. Ochmistrz pyta, czy mają być.'); plotka(k, 'Dwanaście krzeseł, pięć głów rodów, cztery miejsca przy tronie. Paziowie przyjmują zakłady.');
    },
    cele: k => { const r = k.g.r; return [{ t: 'Zadowoleni goście, razem w trzech daniach', jest: r.zad, cel: r.cel, ok: r.zad >= r.cel }, { t: `Kłótnie przy stole (najwyżej ${r.lim})`, jest: r.kl, cel: r.lim, tekst: `${r.kl} z ${r.lim}`, ok: r.danie >= 3 && r.kl <= r.lim, zle: r.kl >= r.lim - 1, p: Math.min(1, r.kl / Math.max(1, r.lim)) }, { t: 'Podsłuchany sekret', jest: r.sekrety, cel: 1, ok: r.sekrety >= 1 }]; },
    bot(k) {
      const r = k.g.r; while (r.aud > 0) { const l = r.goscie.filter(i => !r.zz[i] || nieznane(k, i).includes('waśnie')).sort((a, b) => brakWiedzy(k, b) - brakWiedzy(k, a)); if (!l.length || !audiencja1(k, l[0]).ok) break; }
      const plan = najlepszyStol(k, r.goscie, true, 10, true); r.stol = plan.M.map(a => r.goscie[a]);
      while (!k.wynik) { const T = tabelaStolu(k, r.goscie, true);
        for (let q = 0; q < 6 && r.faza === 'uczta' && r.zamiany > 0; q++) { const M = r.stol.map(id => r.goscie.indexOf(id)); let nw = wartStolu(ocenStol(T, M)) - (!r.sekrety && !szeptZ(T, M, 0) && !szeptZ(T, M, 1) ? 4 : 0) + 0.4, ruch = null; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { [M[i], M[j]] = [M[j], M[i]]; const w = wartStolu(ocenStol(T, M)) - (!r.sekrety && !szeptZ(T, M, 0) && !szeptZ(T, M, 1) ? 4 : 0); if (w > nw) { nw = w; ruch = [i, j]; } [M[i], M[j]] = [M[j], M[i]]; } if (!ruch) break; zamien(k, ruch[0], ruch[1]); }
        const M = r.stol.map(id => r.goscie.indexOf(id)), o = ocenStol(T, M), t = o.h.findIndex(h => h === 0 || h === 1); if (t >= 0) toast(k, r.stol[t]); if (szeptZ(T, M, 1)) paz(k, 1); if (szeptZ(T, M, 0)) paz(k, 0); podajDanie(k); }
    }
  };
  const brakWiedzy = (k, id) => (k.g.r.zz[id] ? 0 : 1.5) + naDworze(k).filter(b => b !== id && k.g.r.goscie.includes(b) && rel(k, id, b) && !znaRel(k, id, b)).length * 0.01 + (dane(k, id).rod === 'dwor' ? 0.5 : 0) + (dane(k, id).glowa ? 0.7 : 0);
  function stolWidok(k, wiedza = true) { const r = k.g.r, T = tabelaStolu(k, r.goscie, wiedza), M = r.stol.map(id => r.goscie.indexOf(id)), o = ocenStol(T, M, r.toast ? r.goscie.indexOf(r.toast) : -1); return { h: o.h, zad: o.zad, kl: o.kl.map(p => p.map(a => r.goscie[a])), szept: [szeptZ(T, M, 0), szeptZ(T, M, 1)] }; }
  // dlaczego gość ma taki humor (tylko z tego, co wiadomo)
  function powodyHumoru(k, id) {
    const r = k.g.r, T = tabelaStolu(k, r.goscie, true), i = r.stol.indexOf(id), a = r.goscie.indexOf(id), M = r.stol.map(x => r.goscie.indexOf(x)), l = [{ t: 'Zaproszenie na ucztę', w: 1 }], D = dane(k, id), z = ZYCZENIA[r.zyczenia[id]];
    if (T.ranga[a][i % 6]) l.push({ t: T.ranga[a][i % 6] > 0 ? 'Miejsce godne rodu' : 'Za daleko od tronu', w: T.ranga[a][i % 6] }); if (r.zz[id] && T.zycz[a][i]) l.push({ t: `Życzenie: ${z.n}`, w: T.zycz[a][i] });
    let rod = false; for (const j of boki(i)) if (j >= 0) { if (T.rod[M[j]] === T.rod[a]) rod = true; const w = T.bok[a][M[j]]; if (w) l.push({ t: `Obok: ${im(k, r.stol[j])} (${RELN[rel(k, id, r.stol[j])]})`, w }); }
    const n = r.stol[naprzeciw(i)], wn = T.nap[a][M[naprzeciw(i)]]; if (wn) l.push({ t: `Naprzeciw: ${im(k, n)} (${RELN[rel(k, id, n)]})`, w: wn }); if (T.sw[a] && T.zg[a]) { const w = T.sw[a] > 0 ? (rod ? 2 : 0) : rod ? -2 : 0; if (w) l.push({ t: `Życzenie: ${z.n}`, w }); } if (r.toast === id) l.push({ t: 'Toast', w: 2 });
    return { l, suma: l.reduce((s, x) => s + x.w, 0), zyczenie: r.zz[id] ? z.t : null, ranga: D.glowa ? 'Głowa rodu: dwa pierwsze miejsca od tronu' : D.c === 'dumny' || (os(k, id).zc && ma(k, id, 'dumny')) ? `${cecha(k, id, 'dumny')}: trzy pierwsze miejsca od tronu` : null };
  }
  function audiencja1(k, id) { const r = k.g.r; if (r.faza !== 'przed') return nie('Uczta już trwa.'); if (r.aud <= 0) return nie('Nie ma już czasu na audiencje.'); if (!r.goscie.includes(id)) return nie('Tej osoby nie ma na liście gości.'); if (r.zz[id] && !nieznane(k, id).length) return nie('Ta osoba powiedziała już wszystko.'); r.aud--; r.zz[id] = 1; poznaj(k, id); return ok(`${im(k, id)}: ${ZYCZENIA[r.zyczenia[id]].t.toLowerCase()}.`, { zm: wplyw(k, id, 1, 'Rozmowa przed ucztą', true) }); }
  function zamien(k, i, j) { const r = k.g.r; if (i === j || !(i >= 0 && i < 12 && j >= 0 && j < 12)) return nie('Wybierz dwa różne miejsca.'); if (r.faza === 'uczta') { if (r.zamiany <= 0) return nie('Do następnego dania nikt już nie wstanie.'); r.zamiany--; } [r.stol[i], r.stol[j]] = [r.stol[j], r.stol[i]]; return ok(`${im(k, r.stol[i])} i ${im(k, r.stol[j])} zamieniają się miejscami.`); }
  function toast(k, id) { const r = k.g.r; if (!r.goscie.includes(id)) return nie('Nie ma takiego gościa.'); r.toast = r.toast === id ? null : id; return ok(r.toast ? `Toast za zdrowie: ${im(k, id)}.` : 'Bez toastu.'); }
  function paz(k, strona) { k.g.r.paz = strona ? 1 : 0; return ok('Paź przeszedł z dzbanem na drugą stronę.'); }
  const DANIA = ['Zupa z raków', 'Pieczony dzik', 'Marcepanowy zamek'];
  const KLOTNIE = ['{a} i {b} wymieniają uwagi, a potem talerze.', '{a} pyta o zdrowie matki. {b} odpowiada kaczką.', '{a} wstaje. {b} też wstaje. Krzesła leżą.', '{a} opowiada o wojnie. {b} pamięta ją inaczej i głośniej.', '{b} przypomina, kto palił mosty. {a} przypomina, kto na nich stał.', '{a} sypie {bc} sól do wina. Cicha dyplomacja się skończyła.'];
  function podajDanie(k) {
    const g = k.g, r = g.r; if (k.wynik) return nie('Uczta skończona.'); r.faza = 'uczta'; const T = tabelaStolu(k, r.goscie, false), M = r.stol.map(id => r.goscie.indexOf(id)), o = ocenStol(T, M, r.toast ? r.goscie.indexOf(r.toast) : -1), zm = [], tekst = [], h = {};
    r.stol.forEach((id, i) => { h[id] = o.h[i]; r.zz[id] = r.zz[id] || (o.h[i] < 2 ? 1 : 0) || undefined; if (!r.zz[id]) delete r.zz[id]; for (const j of [boki(i)[1], naprzeciw(i)]) if (j >= 0 && rel(k, id, r.stol[j])) poznajRel(k, id, r.stol[j]); if (o.h[i] < 0) zm.push(...wplyw(k, id, -1, `Uczta: złe miejsce przy daniu „${DANIA[r.danie]}”`, true)); });
    for (const [a, b] of o.kl) { const A = r.goscie[a], B = r.goscie[b]; const t = KG.wybierz(k, KLOTNIE).replace('{a}', im(k, A)).replace('{b}', im(k, B)).replace('{bc}', im(k, B, 2)); tekst.push(t); plotka(k, t); }
    if (r.toast) { zm.push(...wplyw(k, r.toast, 1, 'Toast na uczcie koronacyjnej', true)); tekst.push(`Toast: ${im(k, r.toast)} siada wyżej, niż stoi krzesło.`); }
    let sekret = null; if (szeptZ(T, M, r.paz)) { const kto = [r.stol[2 + r.paz * 6], r.stol[3 + r.paz * 6]].filter(id => !os(k, id).zs); if (kto.length) { const id = KG.wybierz(k, kto), s = poznajSekret(k, id); r.sekrety++; sekret = id; tekst.push(`Paź podsłuchuje: ${im(k, id)}. ${s}`); plotka(k, `Paź z dzbanem słyszał coś o ${idM(k, id)}. Na razie tylko on.`); } } else tekst.push('Przy pazie rozmowa o pogodzie. Goście, którzy się nie lubią, nie szepczą.');
    r.zad += o.zad; r.kl += o.kl.length; r.danie++; r.ost = { h, kl: o.kl.map(p => p.map(a => r.goscie[a])), zad: o.zad, tekst, sekret, danie: DANIA[r.danie - 1] }; r.toast = null; r.zdarzenie = null;
    if (r.kl > r.lim) { koniec1(k, false); return ok('Uczta przeniosła się na dziedziniec.', { zm }); }
    if (r.danie >= 3) { koniec1(k, r.zad >= r.cel && r.sekrety >= 1); return ok('Uczta skończona.', { zm }); }
    r.zamiany = P(k, STR.uczta.zamiany); zdarzenieUczty(k); return ok(`${r.ost.danie}: ${o.zad} z 12 zadowolonych.`, { zm });
  }
  const MIEJSC = { bartal: 'Bartalu', ilka: 'Ilce', dragan: 'Draganie', odile: 'Odile', lucien: 'Lucienie', perrina: 'Perrinie', sigrun: 'Sigrun', torvald: 'Torvaldzie', aslaug: 'Aslaug', mszczuj: 'Mszczuju', jagna: 'Jagnie', wit: 'Wicie', baldo: 'Baldassarem', fiammetta: 'Fiammetcie', nestore: 'Nestorem', anzelm: 'Anzelmie', zefiryn: 'Zefirynie', malgorzata: 'Małgorzacie', hasan: 'Hasanie', koszalka: 'Koszałce' };
  const idM = (k, id) => MIEJSC[id] || dane(k, id).f[5] || im(k, id);
  function zdarzenieUczty(k) {
    const r = k.g.r, S = r.strefy, byly = r.byly = r.byly || [], l = ['wino', 'drzwi', 'muzycy', 'goniec'].filter(x => !byly.includes(x)), typ = KG.wybierz(k, l); byly.push(typ); let t = WADY[typ], kto = [];
    if (typ === 'wino') { const p = KG.tasuj(k, [0, 1, 2, 3, 4, 6, 7, 8, 9, 10]).find(i => Math.abs(rel(k, r.stol[i], r.stol[i + 1])) < 2); if (p === undefined) return; kto = [r.stol[p], r.stol[p + 1]]; k.g.rel[para(...kto)] = -2; poznajRel(k, ...kto); }
    else if (typ === 'drzwi') S.drzwi = S.drzwi.map(naprzeciw); else if (typ === 'muzycy') S.muzycy = S.muzycy.includes(5) && S.muzycy.includes(4) ? [0, 1, 6] : [6, 7, 0];
    else { const w = KG.wybierz(k, r.goscie.filter(i => !dane(k, i).glowa)), n = KG.wybierz(k, naDworze(k).filter(i => !r.goscie.includes(i))); r.goscie[r.goscie.indexOf(w)] = n; r.stol[r.stol.indexOf(w)] = n; r.zz[n] = 1; kto = [w, n]; t = t.replace('{pow}', KG.wybierz(k, POWODY)); }
    if (kto.length) t = t.replace('{a}', im(k, kto[0])).replace('{b}', im(k, kto[1])); r.zdarzenie = { typ, t, kto }; plotka(k, t);
  }
  function koniec1(k, wygr) {
    const g = k.g, r = g.r, zad = r.goscie.filter(id => r.ost.h[id] >= 2); zad.forEach(id => zapamietaj(k, id, 1, 'Dobra uczta koronacyjna')); g.fl.uczta = { zad: r.zad, kl: r.kl, stol: r.stol.slice() };
    if (!wygr) { KG.porazka(k, r.kl > r.lim ? `Kłótni: ${r.kl}. Po ostatniej uczta przeniosła się na dziedziniec i zabrała ze sobą świeczniki.` : r.zad < r.cel ? `Zadowolonych razem ${r.zad} z ${r.cel}. Goście wyszli przed marcepanem i zabrali płaszcze sąsiadów.` : 'Goście byli zadowoleni i milczeli. Bez jednego sekretu ta korona nie wie, komu właśnie nalewa wina.'); return; }
    const m = r.zad >= r.cel + 3 && r.kl <= r.lim - 2 ? 3 : r.zad >= r.cel + 1 || r.sekrety >= 2 ? 2 : 1; ocen(k, m - 1); kronika(k, os(k, 'zefiryn').z >= 0 ? `Na uczcie koronacyjnej kłótni było ${r.kl}. Po poprzedniej koronacji liczono nie kłótnie, tylko rannych.` : `Na uczcie koronacyjnej podano dzika. Dzik zachowywał się najlepiej.`);
    KG.wygrana(k, m, `Trzy dania, ${r.kl} ${KG.odmiana(r.kl, 'kłótnia', 'kłótnie', 'kłótni')}, żadnego pogrzebu. Kucharz płacze ze szczęścia, bo wrócił komplet noży.`);
  }

  // ==========================================================================================================================================================
  //  2. RADA – sześć urzędów i dziewięć tygodni spraw. r = { tydz, tyg, aud, sprawy [{ nr, t, a, d, termin, rod, z [ids], ja, lud, zl }], uraza { rod: 0–6 }, zal, przep, wszystkie, cel, celS, wyn [..] }
  // ==========================================================================================================================================================
  const SPRAWY = [
    ['Żołnierze bez żołdu rozbili obóz w winnicy. Winobranie za tydzień.', 'miecz', 'montferre'], ['Fałszywe talary: orzeł ma dwie lewe nogi.', 'oko', 'contarra'], ['Dwie wsie, jeden młyn, trzy wyroki sprzed wojny.', 'slowo', 'debno'], ['Zbójcy w przełęczy pobierają cło i wystawiają pokwitowania.', 'miecz', 'varga'], ['Sieroty z oblężenia mieszkają w stajni królewskiej. Konie się skarżą.', 'serce', null],
    ['Spis powszechny wykazał więcej podatników niż ludzi.', 'liczby', null], ['Flota zimuje w porcie i pije miasto do dna.', 'miecz', 'hjelm'], ['Ktoś czyta królewską pocztę i poprawia błędy.', 'oko', null], ['Bankierzy chcą odsetek za wojnę. Od obu stron naraz.', 'liczby', 'contarra'], ['Kopalnia stoi, bo górnicy usłyszeli pukanie od spodu.', 'serce', 'varga'],
    ['Poseł sąsiadów czeka od trzech dni i zjada zapasy.', 'slowo', null], ['Weterani obu armii mają wspólny szynk i osobne wejścia.', 'serce', null], ['Wdowy domagają się rent po mężach, którzy wrócili.', 'liczby', null], ['W zamku giną świeczki. Potem giną świadkowie.', 'oko', null], ['Rybacy i młynarze procesują się o rzekę. Rzeka się przesunęła.', 'slowo', 'hjelm'],
    ['Gwardia ma jedenaście hełmów i dwadzieścia głów.', 'miecz', null], ['Most Hasana stoi, ale z niewłaściwej strony cła.', 'liczby', 'debno'], ['Gorączka w dolnym mieście. Lekarze polecają górne.', 'serce', null], ['W piwnicy ratusza ktoś drukuje kazania, których nikt nie wygłosił.', 'oko', null], ['Cech piekarzy ogłosił niepodległość.', 'slowo', null],
    ['Winnice Montferre mają trzech właścicieli i jednego lisa.', 'slowo', 'montferre'], ['Konie z darów mają na bokach cudze herby.', 'oko', 'varga'], ['Hjelmowie liczą statki. Wychodzi im o dwa za dużo.', 'liczby', 'hjelm'], ['Dębno oddało dziesięcinę w dyniach. Czternaście wozów.', 'liczby', 'debno'], ['Banda „Synów Regenta” oblega wóz z serem.', 'miecz', null],
    ['Jeńcy wracają do domu. W domach już ktoś mieszka.', 'serce', null], ['Contarra kupili plac targowy razem z kupcami.', 'slowo', 'contarra'], ['Stary fort odmawia poddania się. Wojna skończyła się w marcu.', 'miecz', null], ['Pielgrzymi idą do źródła, które jest w spiżarni.', 'serce', 'montferre'], ['Szpieg na dworze prosi o podwyżkę. Od nas.', 'oko', null],
    ['Górale odmawiają podatku i odsyłają poborcę w dobrym zdrowiu, ale bez butów.', 'slowo', 'varga'], ['Zaginął transport monet. Znalazł się transport kamieni.', 'oko', 'contarra'], ['Straż portowa i straż miejska aresztowały się nawzajem.', 'miecz', 'hjelm'], ['Szpital ma dach na papierze. Papier przecieka.', 'serce', 'debno']
  ];
  ROZ[2] = {
    zacznij(k) {
      const g = k.g; naDworze(k).forEach(id => { os(k, id).urzad = null; }); g.skarb = Math.max(g.skarb, 40);
      const r = g.r = { nr: 2, tydz: 1, tyg: STR.rada.tygodnie, aud: P(k, STR.rada.audiencje), kol: KG.tasuj(k, SPRAWY.map((_, i) => i)), sprawy: [], uraza: {}, zal: 0, przep: 0, wszystkie: 0, cel: 0, celS: P(k, STR.rada.skarb), wyn: [], plan: [] };
      R5.forEach(x => { r.uraza[x] = KG.ogr(P(k, STR.rada.uraza) + (sredniaRodu(k, x) < 0 ? 1 : 0), 0, 3); }); for (let t = 0; t < r.tyg; t++) r.plan.push(t === 0 ? 4 : t === r.tyg - 1 ? 1 : KG.wybierz(k, [2, 3, 3, 4])); r.cel = Math.round(r.plan.reduce((a, b) => a + b, 0) * P(k, STR.rada.cel)); nowe2(k);
      plotka(k, 'Na sześć urzędów jest dziewiętnastu chętnych i jedna osoba, która się nadaje. Trwa ustalanie która.');
    },
    cele: k => { const r = k.g.r, m = Math.max(...R5.map(x => r.uraza[x])), kto = R5.find(x => r.uraza[x] === m); return [{ t: 'Załatwione sprawy', jest: r.zal, cel: r.cel, ok: r.zal >= r.cel }, { t: 'Każdy ród zostaje na dworze (uraza poniżej 6)', jest: m, cel: 6, tekst: `${RODY[kto].n}: ${m}`, ok: m < 6 && r.tydz > r.tyg, zle: m >= 5, p: m / 6 }, { t: 'Talary w skarbcu na koniec', jest: k.g.skarb, cel: r.celS, ok: k.g.skarb >= r.celS }]; },
    bot(k) {
      const r = k.g.r; const wart = (id, u) => (URZEDY[u].a ? atr(k, id, URZEDY[u].a, true) + (atr(k, id, 'oko', true) + atr(k, id, 'slowo', true) + atr(k, id, 'serce', true) + atr(k, id, 'miecz', true) + atr(k, id, 'liczby', true)) * 0.22 : ATR.reduce((s, a) => s + atr(k, id, a, true), 0) * 0.3) + (os(k, id).za && os(k, id).amb === 'urzad' ? 0.4 : 0) - (u === 'skarbnik' && os(k, id).zc && ma(k, id, 'chciwy') ? 3 : 0) - (dane(k, id).c === 'leniwy' ? 0.5 : 0) + Math.min(0, os(k, id).z) * 0.2;
      const obsadz = () => { let naj = null, nw = -99; for (let p = 0; p < 60; p++) { const kol = KG.tasuj(k, URZ), w = {}, l = {}; let s = 0; for (const u of kol) { let b = null, bw = -99; for (const id of naDworze(k)) { if (Object.values(w).includes(id)) continue; const rd = dane(k, id).rod, x = wart(id, u) - (R5.includes(rd) ? (l[rd] || 0) * 1.7 : 0.9) - Object.values(w).filter(y => znaRel(k, id, y) && rel(k, id, y) === -2).length * 0.7; if (x > bw) { bw = x; b = id; } } w[u] = b; s += bw; const rd = dane(k, b).rod; l[rd] = (l[rd] || 0) + 1; } s -= R5.filter(x => !l[x]).length * 3; if (s > nw) { nw = s; naj = w; } } for (const u of URZ) if (wUrzedzie(k, u)) mianuj(k, u, null); for (const u of URZ) mianuj(k, u, naj[u]); };
      while (!k.wynik) {
        if (r.tydz === 1) { const l = naDworze(k).sort((a, b) => Math.max(...ATR.map(x => os(k, b).rep[x])) - Math.max(...ATR.map(x => os(k, a).rep[x]))); while (r.aud > 0 && l.length) audiencja2(k, l.shift()); obsadz(); }
        while (r.aud > 0) { const zl = R5.filter(x => r.uraza[x] >= 4).sort((a, b) => r.uraza[b] - r.uraza[a])[0]; if (zl && k.g.skarb >= r.celS + 6 && uspokoj(k, zl).ok) continue; const l = URZ.map(u => wUrzedzie(k, u)).filter(i => i && nieznane(k, i).includes('umiejętności')); if (!l.length || !audiencja2(k, l[0]).ok) break; }
        // przydział: najwięcej załatwionych spraw, pilne najpierw
        const lud = URZ.map(u => wUrzedzie(k, u)).filter(Boolean), sp = r.sprawy, druz = sp.map(s => { const w = []; for (let m = 1; m < 1 << lud.length; m++) { const c = lud.filter((_, i) => m >> i & 1); if (c.length > 2) continue; const z = s.z; s.z = c; const q = silaZespolu(k, s, true); s.z = z; const zn = c.every(i => os(k, i).zn[s.a]); if (q.suma >= s.d + (zn ? 0 : 0.5) - (s.termin <= 1 ? 0.5 : 0)) w.push({ m, c, w: 1 + (3 - s.termin) * 0.35 + (s.rod ? r.uraza[s.rod] * 0.12 : 0) - c.length * 0.12 }); } return w; });
        let naj = [], nw = -1; const szukaj = (i, zaj, w, wyb) => { if (w > nw) { nw = w; naj = wyb.slice(); } if (i >= sp.length) return; szukaj(i + 1, zaj, w, wyb); for (const x of druz[i]) if (!(x.m & zaj)) { wyb.push([i, x.c]); szukaj(i + 1, zaj | x.m, w + x.w, wyb); wyb.pop(); } }; szukaj(0, 0, 0, []);
        const nrs = naj.map(([i, c]) => [sp[i].nr, c]); for (const [n, c] of nrs) for (const id of c) przydziel(k, n, id); koniecTygodnia2(k);
      }
    }
  };
  function nowe2(k) { const r = k.g.r, ile = r.plan[r.tydz - 1] || 0; for (let i = 0; i < ile; i++) { const n = r.kol[r.wszystkie % r.kol.length], S = SPRAWY[n]; r.wszystkie++; r.sprawy.push({ nr: r.wszystkie, t: S[0], a: S[1], rod: S[2], d: KG.rzut(k, 4, 8) + Math.floor(r.tydz / 4) + P(k, STR.rada.sila), termin: KG.wybierz(k, [1, 2, 2, 3]) + (r.tydz === 1 ? 1 : 0), z: [], ja: 0, zl: KG.wybierz(k, [1, 2, 3, 5]), lud: KG.szansa(k, 0.4) ? 1 : 0 }); } }
  function silaZespolu(k, s, wiedza) {
    const l = []; let suma = 0; const d = (t, w) => { l.push({ t, w }); suma += w; }, och = s.z.some(id => os(k, id).urzad === 'ochmistrz');
    for (const id of s.z) { const o = os(k, id); d(`${im(k, id)}: ${ATRN[s.a]}${wiedza && !o.zn[s.a] ? ' (podobno)' : ''}`, atr(k, id, s.a, wiedza)); if (o.urzad && URZEDY[o.urzad].a === s.a) d(`${URZEDY[o.urzad].n} u siebie`, 2); if (o.urzad === 'ochmistrz') d('Ochmistrz pilnuje kawy', 1); if (s.z.length === 1 && (dane(k, id).c === 'leniwy' || (ma(k, id, 'leniwy') && (!wiedza || o.zc)))) d(`${im(k, id)} bez nadzoru`, -1); if (o.z <= -3) d(`${im(k, id)} ma żal do korony`, -1); }
    if (s.z.length === 2) { const x = !wiedza || znaRel(k, ...s.z) ? rel(k, ...s.z) : 0; if (x > 0) d(RELN[x], 1); if (x < 0 && !och) d(RELN[x], x === -2 ? -3 : -1); } if (s.ja) d('Korona osobiście', 4);
    return { suma, l };
  }
  function mianuj(k, u, id) {
    const r = k.g.r, dawny = wUrzedzie(k, u); if (!URZEDY[u]) return nie('Nie ma takiego urzędu.'); if (dawny === id && id) return nie('Ta osoba już ma ten urząd.'); let zm = []; const start = r.tydz === 1;
    if (id) { const o = os(k, id); if (!o || o.stan !== 'dwor') return nie('Tej osoby nie ma na dworze.'); if (o.urzad && !start) return nie(`${im(k, id)} ma już urząd: ${URZEDY[o.urzad].n}.`); if (o.urzad) o.urzad = null; }
    if (dawny) { os(k, dawny).urzad = null; r.sprawy.forEach(s => { s.z = s.z.filter(x => x !== dawny); }); if (!start) { zm = zm.concat(wplyw(k, dawny, -3, `Odebrany urząd: ${URZEDY[u].n}`)); if (r.uraza[dane(k, dawny).rod] !== undefined) r.uraza[dane(k, dawny).rod] = Math.min(6, r.uraza[dane(k, dawny).rod] + 1); } }
    if (id) { os(k, id).urzad = u; r.sprawy.forEach(s => { s.z = s.z.filter(x => x !== id); }); } return ok(id ? `${URZEDY[u].n}: ${im(k, id)}.` : `${URZEDY[u].n}: wolne krzesło.`, { zm });
  }
  function audiencja2(k, id) { const r = k.g.r; if (r.aud <= 0) return nie('W tym tygodniu nie ma już audiencji.'); if (!nieznane(k, id).length) return nie('Ta osoba powiedziała już wszystko.'); r.aud--; poznaj(k, id); return ok(`${im(k, id)}: ${AMB[os(k, id).amb]}. Podobno też ${cecha(k, id, os(k, id).c[1])}.`, { zm: wplyw(k, id, 1, 'Audiencja przed obsadą rady', true) }); }
  const KOSZT_URAZY = 8;
  function uspokoj(k, rod) { const r = k.g.r; if (r.aud <= 0) return nie('W tym tygodniu nie ma już audiencji.'); if (k.g.skarb < KOSZT_URAZY) return nie(`Potrzeba ${KOSZT_URAZY} talarów.`); if (r.uraza[rod] <= 0) return nie('Ten ród nie ma o co się gniewać.'); r.aud--; zmSkarb(k, -KOSZT_URAZY); r.uraza[rod] = Math.max(0, r.uraza[rod] - 2); const g = glowaRodu(k, rod); return ok(`Beczka wina i przeprosiny dla rodu ${RODY[rod].n}. Uraza spada o 2.`, { zm: g ? wplyw(k, g, 1, 'Beczka wina z przeprosinami', true) : [] }); }
  function przydziel(k, nr, id) {
    const r = k.g.r, s = r.sprawy.find(x => x.nr === nr); if (!s) return nie('Nie ma takiej sprawy.'); if (id === 'korona') { if (s.ja) { s.ja = 0; r.aud++; return ok('Sprawa wraca do rady.'); } if (r.aud < 1) return nie('Osobiste załatwienie sprawy kosztuje jedną audiencję.'); r.aud--; s.ja = 1; return ok('Korona zajmie się tym osobiście.'); }
    if (!os(k, id) || !os(k, id).urzad) return nie('Sprawy załatwiają tylko członkowie rady.'); if (s.z.includes(id)) { s.z = s.z.filter(x => x !== id); return ok(`${im(k, id)} odchodzi od sprawy.`); } if (s.z.length >= 2) return nie('Przy jednej sprawie pracują najwyżej dwie osoby.');
    r.sprawy.forEach(x => { x.z = x.z.filter(y => y !== id); }); s.z.push(id); return ok(`${im(k, id)} bierze sprawę.`);
  }
  function koniecTygodnia2(k) {
    const g = k.g, r = g.r; if (k.wynik) return nie('Rozdział skończony.'); r.wyn = []; const zost = [];
    for (const s of r.sprawy) { const q = silaZespolu(k, s, false), ktos = s.z.length || s.ja; s.z.forEach(id => { os(k, id).zn[s.a] = 1; }); if (s.z.length === 2) poznajRel(k, ...s.z);
      if (ktos && q.suma >= s.d) { r.zal++; zmSkarb(k, s.zl); if (s.lud) zmLud(k, 0.5); if (s.rod) r.uraza[s.rod] = Math.max(0, r.uraza[s.rod] - 1); r.wyn.push({ nr: s.nr, t: s.t, ok: 1, w: q.suma, d: s.d, kto: s.z.slice(), zl: s.zl }); s.z.forEach(id => { if (KG.szansa(k, 0.35)) zapamietaj(k, id, 1, 'Sprawa załatwiona w radzie'); }); continue; }
      s.termin--; if (ktos) { s.d = Math.max(3, s.d - 1); r.wyn.push({ nr: s.nr, t: s.t, ok: 0, w: q.suma, d: s.d + 1, kto: s.z.slice() }); if (s.z.length === 2 && rel(k, ...s.z) === -2) plotka(k, `${im(k, s.z[0])} i ${im(k, s.z[1])} pracowali razem. Straż rozdzieliła ich przed obiadem.`); }
      if (s.termin <= 0) { r.przep++; if (s.lud) zmLud(k, -0.5); if (s.rod) r.uraza[s.rod] = Math.min(6, r.uraza[s.rod] + 1); r.wyn.push({ nr: s.nr, t: s.t, ok: -1, kto: [] }); } else { s.z = []; s.ja = 0; zost.push(s); } }
    r.sprawy = zost; const ile = {}; for (const u of URZ) { const id = wUrzedzie(k, u); if (id) { const x = dane(k, id).rod; ile[x] = (ile[x] || 0) + 1; } }
    for (const x of R5) { if (!ile[x]) r.uraza[x] = Math.min(6, r.uraza[x] + 1); if (R5.some(y => y !== x && (ile[y] || 0) >= 3) && r.tydz % 2 === 0) r.uraza[x] = Math.min(6, r.uraza[x] + 1); }
    const sk = wUrzedzie(k, 'skarbnik'); if (sk) { const b = Math.floor(os(k, sk).at.liczby / 2); if (ma(k, sk, 'chciwy')) { zmSkarb(k, -3); if (KG.szansa(k, 0.4)) plotka(k, `Skarbiec liczy się dwa razy i za każdym razem wychodzi mniej. ${im(k, sk)} proponuje liczyć raz.`); } else zmSkarb(k, b + (ma(k, sk, 'uczciwy') ? 2 : 0)); } zmSkarb(k, -P(k, STR.rada.pensje));
    const odszedl = R5.find(x => r.uraza[x] >= 6); r.tydz++; if (KG.szansa(k, 0.5)) losowaPlotka(k); if (odszedl) { koniec2(k, odszedl); return ok(''); } if (r.tydz > r.tyg) { koniec2(k); return ok(''); }
    r.aud = P(k, STR.rada.audiencje); nowe2(k); return ok(`Tydzień ${r.tydz}.`);
  }
  // plotka z treścią: zdradza jedną nieznaną więź albo jest o niczym
  function losowaPlotka(k) { const l = naDworze(k), a = KG.wybierz(k, l), b = l.find(x => x !== a && rel(k, a, x) && !znaRel(k, a, x)); if (b && KG.szansa(k, 0.6)) { poznajRel(k, a, b); plotka(k, { '-2': `${im(k, a)} i ${im(k, b)}: waśń. Podobno poszło o jelenia.`, '-1': `${im(k, a)} na widok ${im(k, b, 1)} zawsze ogląda sufit.`, 1: `${im(k, a)} i ${im(k, b)} chodzą razem do biblioteki. Książki wracają nietknięte.`, 2: `${im(k, a)} i ${im(k, b)} mają wspólny żart i nikomu go nie tłumaczą.` }[rel(k, a, b)]); } else plotka(k, KG.wybierz(k, PLOTKI)); }
  function koniec2(k, odszedl) {
    const g = k.g, r = g.r; g.fl.rada = { sklad: URZ.map(u => [u, wUrzedzie(k, u)]), zal: r.zal }; if (odszedl) { KG.porazka(k, `Ród ${RODY[odszedl].n} spakował srebra i wyjechał nocą. Za nim pojechali wszyscy, którym był winien pieniądze.`); return; }
    if (r.zal < r.cel) { KG.porazka(k, `Załatwione sprawy: ${r.zal} z ${r.cel}. Resztę załatwił czas, i to na swoją korzyść.`); return; } if (g.skarb < r.celS) { KG.porazka(k, `W skarbcu ${KG.liczba(g.skarb)} z ${r.celS} talarów. Rada działa, ale po ciemku, bo świece są na kredyt.`); return; }
    for (const u of URZ) { const id = wUrzedzie(k, u); if (id && os(k, id).amb === 'urzad') zapamietaj(k, id, 2, `Dostaje urząd: ${URZEDY[u].n}`); } const m = r.zal >= r.cel + 3 ? 3 : r.zal >= r.cel + 1 ? 2 : 1, kan = wUrzedzie(k, 'kanclerz'); ocen(k, m - 1); kronika(k, `Rada załatwiła ${r.zal} ${KG.odmiana(r.zal, 'sprawę', 'sprawy', 'spraw')}, przepadło ${r.przep}. ${kan ? `Listy pisze ${im(k, kan)}` : 'Listów nikt nie pisze'}.`);
    KG.wygrana(k, m, `Rada zebrała się dziewięć razy i ani razu nie trzeba było wzywać medyczki do obu stron stołu. Załatwione sprawy: ${r.zal}.`);
  }

  // ==========================================================================================================================================================
  //  3. CHLEB – dziesięć tygodni zimy na mapie: sanie z ziarnem, nadzorcy, prywatne spichlerze rodów, pół racji.
  //  r = { tydz, tyg, aud, spichlerz, m { id: { ludzie, zapas, glod, racja 'pelna'|'pol', groby } }, sanie [{ do, worki, kto, zost }], ileSani, pog [pogoda na kolejne tygodnie],
  //        sp { rod: { ile, podobno, stan 'pelny'|'pusty', wiem } }, cena, zd { typ, gdzie, t }, wilki, zepsute, groby, lim, wyn [..] }
  // ==========================================================================================================================================================
  const MIEJSCA = {
    zamek: { n: 'Zamek', w: 'na zamku', l: 3, d: 0, droga: null }, miasto: { n: 'Dolne Miasto', w: 'w Dolnym Mieście', l: 5, d: 1, droga: 'gosciniec' }, winnice: { n: 'Winnice', w: 'w Winnicach', l: 2, d: 1, droga: 'gosciniec', rod: 'montferre' },
    klasztor: { n: 'Klasztor', w: 'w Klasztorze', l: 2, d: 1, droga: 'gory' }, mlyny: { n: 'Trzy Młyny', w: 'w Trzech Młynach', l: 3, d: 1, droga: 'las', rod: 'debno' }, kopalnia: { n: 'Kopalnia', w: 'w Kopalni', l: 3, d: 2, droga: 'gory', rod: 'varga' }, port: { n: 'Port Zimny', w: 'w Porcie Zimnym', l: 3, d: 2, droga: 'lod', rod: 'hjelm' }
  };
  const MJ = Object.keys(MIEJSCA), DROGI = { gosciniec: 'gościniec', gory: 'przełęcz', las: 'las', lod: 'lód na rzece' };
  const POGODY = { snieg: { n: 'Śnieg', t: 'drogi otwarte', stoi: [] }, mroz: { n: 'Mróz', t: 'każde miejsce zjada o 1 worek więcej', stoi: [] }, zamiec: { n: 'Zamieć', t: 'przełęcz i las zamknięte', stoi: ['gory', 'las'] }, odwilz: { n: 'Odwilż', t: 'lód na rzece puszcza', stoi: ['lod'] } };
  const POJ = 9, KUP = 6;
  ROZ[3] = {
    zacznij(k) {
      const g = k.g, m = {}; for (const id of MJ) m[id] = { ludzie: MIEJSCA[id].l + (id !== 'zamek' && KG.szansa(k, 0.25) ? 1 : 0), zapas: 0, glod: 0, racja: 'pelna', groby: 0 }; for (const id of MJ) m[id].zapas = m[id].ludzie * KG.wybierz(k, [1, 2, 2]) + (MIEJSCA[id].d === 2 ? m[id].ludzie : 0); m.zamek.zapas = 0;
      const pog = ['snieg']; while (pog.length < STR.chleb.tygodnie + 4) { const o = pog[pog.length - 1]; pog.push(KG.zWag(k, [['snieg', 3], ['mroz', o === 'mroz' ? 0.5 : 2], ['zamiec', o === 'zamiec' ? 0.4 : 1.7], ['odwilz', o === 'mroz' ? 0.3 : 1.2]])); }
      const sp = {}; for (const x of R5) { const ile = Math.round((KG.rzut(k, 11, 19) + (x === 'debno' ? 9 : 0)) * P(k, STR.chleb.prywatne)); sp[x] = { ile, podobno: Math.max(6, ile + KG.rzut(k, -4, 5)), stan: 'pelny', wiem: 0 }; }
      g.skarb = Math.max(g.skarb, 30); g.lud = KG.ogr(g.lud, 5, 8); g.fl.dlugi = g.fl.dlugi || {};
      g.r = { nr: 3, tydz: 1, tyg: STR.chleb.tygodnie, aud: P(k, STR.chleb.audiencje), spichlerz: P(k, STR.chleb.spichlerz), m, sanie: [], ileSani: P(k, STR.chleb.sanie), pog, sp, cena: 12, zd: null, wilki: null, zepsute: 0, groby: 0, lim: P(k, STR.chleb.groby), limLud: P(k, STR.chleb.lud), sila: 0, wyn: [] };
      plotka(k, `Mszczuj przysięga na chleb, że nie ma chleba.`); plotka(k, 'Bociany odleciały w sierpniu. Zostawiły jedno krzywe spojrzenie.');
    },
    cele: k => { const r = k.g.r; return [{ t: 'Tygodnie do wiosny', jest: Math.min(r.tyg, r.tydz - 1), cel: r.tyg, ok: r.tydz > r.tyg }, { t: `Groby (najwyżej ${r.lim})`, jest: r.groby, cel: r.lim, tekst: `${r.groby} z ${r.lim}`, ok: r.tydz > r.tyg && r.groby <= r.lim, zle: r.groby > r.lim * 0.7, p: Math.min(1, r.groby / r.lim) }, { t: 'Przychylność ludu', jest: k.g.lud, cel: r.limLud, ok: k.g.lud >= r.limLud }]; },
    bot(k) {
      const g = k.g, r = g.r;
      while (!k.wynik) {
        const potrzeba = MJ.reduce((s, x) => s + r.m[x].ludzie, 0), zapasy = () => r.spichlerz + MJ.reduce((s, x) => s + r.m[x].zapas, 0) + r.sanie.reduce((s, x) => s + x.worki, 0), zost = r.tyg - r.tydz + 1;
        for (let p = 0; p < 8 && r.aud > 0; p++) { const l = R5.filter(x => r.sp[x].stan === 'pelny' && zRodu(k, x).length).sort((a, b) => sredniaRodu(k, b) - sredniaRodu(k, a)); let ruch = false;
          if (zapasy() < potrzeba * zost) for (const x of l) { const of = sposoby(k, x), w = of.find(o => o.id === 'prosba' && o.wszystko && o.ok) || of.find(o => o.id === 'zloto' && o.ok && g.skarb - o.koszt >= 0) || of.find(o => o.id === 'przysluga' && o.ok) || (r.spichlerz < potrzeba * 2.2 ? of.find(o => o.id === 'sekret' && o.ok) || of.find(o => o.id === 'sila') : null); if (w && popros(k, x, w.id).ok) { ruch = true; break; } }
          if (!ruch) { const w = wolniNadzorcy(k).filter(i => !os(k, i).zc).sort((a, b) => ocenaNadzorcy(k, b, null) - ocenaNadzorcy(k, a, null))[0]; if (!w || !audiencja3(k, w).ok) break; } }
        while (r.spichlerz < potrzeba * 1.6 && zapasy() < potrzeba * zost && g.skarb >= r.cena && kupZiarno(k).ok);
        for (const x of MJ) { const M = r.m[x], brak = zapasy() < potrzeba * zost * 0.97, ch = M.glod < 0.6 && brak && (x !== 'zamek' || g.lud < 6 || r.tydz % 2); if ((M.racja === 'pol') !== !!ch) racja(k, x); }
        const wDrodze = x => r.sanie.filter(s => s.do === x).reduce((s, c) => s + c.worki, 0);
        for (let q = 0; q < 6 && r.sanie.length < r.ileSani - r.zepsute; q++) {
          const l = MJ.filter(x => x !== 'zamek').map(x => { const M = r.m[x], tyg = (M.zapas + wDrodze(x)) / M.ludzie; let zam = 0; for (let t = 0; t < 2; t++) if (POGODY[r.pog[r.tydz - 1 + MIEJSCA[x].d + t]].stoi.includes(MIEJSCA[x].droga)) zam++; return { x, p: tyg - MIEJSCA[x].d - zam * 0.8 - M.glod * 0.7 - M.ludzie * 0.1, brak: Math.min(M.ludzie * (3 + MIEJSCA[x].d), M.ludzie * zost + 1) - M.zapas - wDrodze(x) }; }).filter(o => o.brak >= 1).sort((a, b) => a.p - b.p);
          let wyslane = false; for (const o of l) { const st = POGODY[r.pog[r.tydz - 1]].stoi.includes(MIEJSCA[o.x].droga), n = wolniNadzorcy(k).filter(i => !st || (os(k, i).zc || dane(k, i).c === 'odwazny') && ma(k, i, 'odwazny')).sort((a, b) => ocenaNadzorcy(k, b, o.x) - ocenaNadzorcy(k, a, o.x))[0]; const w = Math.min(POJ, Math.ceil(o.brak), r.spichlerz - r.m.zamek.ludzie); if (n && w >= 2 && wyslij(k, o.x, w, n).ok) { wyslane = true; break; } } if (!wyslane) break; }
        koniecTygodnia3(k);
      }
    }
  };
  const wolniNadzorcy = k => naDworze(k).filter(id => !k.g.r.sanie.some(s => s.kto === id));
  const ocenaNadzorcy = (k, id, m) => { const o = os(k, id), zna = c => dane(k, id).c === c || (o.zc && o.c.includes(c)); return (zna('uczciwy') ? 3 : 0) - (zna('chciwy') ? 6 : 0) + (o.zc ? 1 : 0) + (o.z <= -3 ? -5 : o.z * 0.1) + (m && k.g.r.wilki === m ? (zna('odwazny') || atr(k, id, 'miecz', true) >= 4 ? 3 : 0) : zna('odwazny') ? -0.5 : 0); };
  const stoi = (k, m, id) => POGODY[k.g.r.pog[k.g.r.tydz - 1]].stoi.includes(MIEJSCA[m].droga) && !(id && ma(k, id, 'odwazny'));
  function wyslij(k, m, worki, id) {
    const r = k.g.r, o = os(k, id); worki = Math.floor(worki); if (!MIEJSCA[m] || m === 'zamek') return nie('Zamek je prosto ze spichlerza.'); if (r.sanie.length >= r.ileSani - r.zepsute) return nie('Wszystkie sanie są w drodze.'); if (!(worki >= 1 && worki <= POJ)) return nie(`Na sanie wchodzi od 1 do ${POJ} worków.`); if (worki > r.spichlerz) return nie('W spichlerzu nie ma tylu worków.');
    if (!o || o.stan !== 'dwor') return nie('Wybierz nadzorcę.'); if (r.sanie.some(s => s.kto === id)) return nie(`${im(k, id)} już jedzie.`); if (stoi(k, m, id)) return nie(`Droga zamknięta: ${DROGI[MIEJSCA[m].droga]}. Przejedzie tylko ktoś odważny.`);
    r.spichlerz -= worki; r.sanie.push({ do: m, worki, kto: id, zost: MIEJSCA[m].d }); return ok(`${im(k, id)} rusza: ${worki} ${KG.odmiana(worki, 'worek', 'worki', 'worków')}, ${MIEJSCA[m].n}.`);
  }
  function odwolajSanie(k, i) { const r = k.g.r, s = r.sanie[i]; if (!s || s.zost !== MIEJSCA[s.do].d || s.ruszyly) return nie('Te sanie już odjechały.'); r.spichlerz += s.worki; r.sanie.splice(i, 1); return ok('Sanie wracają pod spichlerz.'); }
  function racja(k, m) { const M = k.g.r.m[m]; M.racja = M.racja === 'pol' ? 'pelna' : 'pol'; return ok(`${MIEJSCA[m].n}: ${M.racja === 'pol' ? 'pół racji' : 'pełna racja'}.`); }
  function kupZiarno(k) { const g = k.g, r = g.r; if (g.skarb < r.cena) return nie(`Kupcy chcą ${r.cena} talarów.`); zmSkarb(k, -r.cena); r.spichlerz += KUP; const c = r.cena; r.cena += 4; return ok(`${KUP} worków za ${c} talarów. Następne będą droższe.`); }
  function audiencja3(k, id) { const r = k.g.r; if (r.aud <= 0) return nie('W tym tygodniu nie ma już audiencji.'); if (!nieznane(k, id).length) return nie('Ta osoba powiedziała już wszystko.'); r.aud--; poznaj(k, id); return ok(`${im(k, id)}: ${lista(os(k, id).c.map(c => cecha(k, id, c)))}.`, { zm: wplyw(k, id, 1, 'Zimowa audiencja', true) }); }
  // jak wydobyć ziarno z prywatnego spichlerza rodu
  function sposoby(k, rod) {
    const r = k.g.r, S = r.sp[rod], z = sredniaRodu(k, rod), kosz = Math.ceil(S.ile * (z < 0 ? 1.5 : 1)), sek = zRodu(k, rod).find(i => os(k, i).zs === 1), l = [];
    l.push({ id: 'prosba', n: 'Poproś', op: z >= 2.5 ? 'oddadzą wszystko' : z >= 0 ? 'oddadzą połowę' : 'odmówią', ok: z >= 0, wszystko: z >= 2.5 }); l.push({ id: 'zloto', n: 'Zapłać', koszt: kosz, op: `${kosz} talarów za wszystko`, ok: k.g.skarb >= kosz }); l.push({ id: 'przysluga', n: 'Obiecaj przysługę', op: 'wszystko, dług wobec rodu wróci na wiecu', ok: z >= 0 && !(k.g.fl.dlugi || {})[rod] });
    if (sek) l.push({ id: 'sekret', n: `Przypomnij o sekrecie (${im(k, sek)})`, op: 'wszystko, zaufanie tej osoby −4', ok: true, kto: sek }); l.push({ id: 'sila', n: 'Zabierz siłą', op: 'wszystko, zaufanie całego rodu −3', ok: true }); return l;
  }
  function popros(k, rod, jak) {
    const g = k.g, r = g.r, S = r.sp[rod], w = sposoby(k, rod).find(x => x.id === jak); if (r.aud <= 0) return nie('W tym tygodniu nie ma już audiencji.'); if (S.stan === 'pusty') return nie('Ten spichlerz jest pusty.'); if (!w) return nie('Tak się nie da.'); if (jak === 'zloto' && !w.ok) return nie('Za mało talarów.'); if (jak === 'przysluga' && !w.ok) return nie('Ród nie wierzy w obietnice.');
    r.aud--; S.wiem = 1; let zm = [], ile = S.ile; const gl = glowaRodu(k, rod); if (jak === 'prosba') { if (!w.ok) { S.podobno = S.ile; return ok(`Ród ${RODY[rod].n} odmawia. W spichlerzu widać jednak ${S.ile} worków.`); } if (!w.wszystko) ile = Math.ceil(S.ile / 2); }
    if (jak === 'zloto') zmSkarb(k, -w.koszt); if (jak === 'przysluga') { g.fl.dlugi[rod] = 1; } if (jak === 'sekret') zm = zuzyjSekret(k, w.kto, 'Szantaż o zboże'); if (jak === 'sila') { r.sila++; zmLud(k, 0.5); for (const i of zRodu(k, rod)) zm = zm.concat(wplyw(k, i, -3, 'Spichlerz otwarty siłą', i !== gl)); }
    if (jak === 'prosba' && gl) zm = wplyw(k, gl, 1, 'Zboże oddane po dobroci', true); S.ile -= ile; S.podobno = S.ile; if (S.ile <= 0) S.stan = 'pusty'; r.spichlerz += ile; plotka(k, jak === 'sila' ? `Straż weszła do spichlerza rodu ${RODY[rod].n}. Wyszła z workami i cudzym kotem.` : `Ród ${RODY[rod].n} otworzył spichlerz. Myszy złożyły protest.`);
    return ok(`Do spichlerza królewskiego trafia ${ile} ${KG.odmiana(ile, 'worek', 'worki', 'worków')}.`, { zm, ile });
  }
  function koniecTygodnia3(k) {
    const g = k.g, r = g.r; if (k.wynik) return nie('Rozdział skończony.'); const pog = r.pog[r.tydz - 1]; r.wyn = []; const nowe = [], g0 = r.groby;
    for (const s of r.sanie) { s.ruszyly = 1; if (stoi(k, s.do, s.kto)) { r.wyn.push({ typ: 'stoi', do: s.do, kto: s.kto }); nowe.push(s); continue; } s.zost--; if (s.zost > 0) { nowe.push(s); continue; }
      let strata = 0; const o = os(k, s.kto), M = r.m[s.do], pow = []; if (ma(k, s.kto, 'chciwy') || o.z <= -3) { strata += Math.ceil(s.worki * 0.3); pow.push('po drodze ubyło'); if (ma(k, s.kto, 'chciwy') && o.c[0] !== 'chciwy') { o.zc = 1; } } if (r.wilki === s.do && !ma(k, s.kto, 'odwazny') && o.at.miecz < 4) { strata += 3; pow.push('wilki'); }
      strata = Math.min(strata, s.worki); const byl = M.glod; M.zapas += s.worki - strata; r.wyn.push({ typ: 'dotarly', do: s.do, kto: s.kto, worki: s.worki - strata, z: s.worki, pow: pow.join(', ') }); if (strata && ma(k, s.kto, 'chciwy')) plotka(k, `${im(k, s.kto)}: wyjechało ${s.worki} worków, dojechało ${s.worki - strata}. Reszta „spadła na zakręcie”.`); if (byl >= 1.5) zapamietaj(k, s.kto, 1, `Uratowani ludzie: ${MIEJSCA[s.do].n}`); }
    r.sanie = nowe; let glodni = 0;
    for (const id of MJ) { const M = r.m[id], pelna = M.ludzie + (pog === 'mroz' ? 1 : 0) + (r.zd && r.zd.typ === 'wesele' && r.zd.gdzie === id ? 2 : 0), trzeba = M.racja === 'pol' ? Math.ceil(pelna / 2) : pelna; let jest = M.zapas; if (id === 'zamek') { const b = Math.min(r.spichlerz, trzeba); r.spichlerz -= b; jest = b; }
      if (jest >= trzeba) { if (id !== 'zamek') M.zapas -= trzeba; M.glod = M.racja === 'pol' ? M.glod + 0.5 : Math.max(0, M.glod - 1); } else { M.zapas = 0; M.glod += 1 - (jest / trzeba) * 0.5; }
      M.glod = Math.min(4, M.glod); if (M.glod >= 1) glodni++; if (M.glod >= 2) { const n = Math.max(1, Math.round(M.ludzie * (M.glod - 1) * 0.9)); M.groby += n; r.groby += n; r.wyn.push({ typ: 'groby', gdzie: id, n }); if (MIEJSCA[id].rod) for (const i of zRodu(k, MIEJSCA[id].rod)) zapamietaj(k, i, -1, `Głód ${MIEJSCA[id].w}`); if (M.glod >= 3 && M.ludzie > 1 && id !== 'miasto') { M.ludzie--; r.m.miasto.ludzie++; r.wyn.push({ typ: 'uchodzcy', gdzie: id }); } } }
    zmLud(k, (r.groby > g0 ? -0.6 : 0) + (glodni ? 0 : 0.3) + (r.m.zamek.racja === 'pol' ? 0.3 : MJ.some(x => x !== 'zamek' && r.m[x].glod >= 2) ? -0.3 : 0)); if (r.m.zamek.racja === 'pol') { const l = naDworze(k).filter(i => ma(k, i, 'dumny') || ma(k, i, 'leniwy')); if (l.length) zapamietaj(k, KG.wybierz(k, l), -1, 'Pół racji na dworze'); }
    r.tydz++; r.wilki = null; r.zepsute = 0; r.zd = null; r.cena = Math.max(12, r.cena - 1); if (r.groby > r.lim) { koniec3(k, false); return ok(''); } if (r.tydz > r.tyg) { koniec3(k, g.lud >= r.limLud); return ok(''); }
    r.aud = P(k, STR.chleb.audiencje); if (KG.szansa(k, 0.65)) zdarzenieZimy(k); if (KG.szansa(k, 0.4)) losowaPlotka(k); return ok(`Tydzień ${r.tydz}: ${POGODY[r.pog[r.tydz - 1]].n.toLowerCase()}.`);
  }
  function zdarzenieZimy(k) {
    const r = k.g.r, m = KG.wybierz(k, MJ.filter(x => x !== 'zamek')), typ = KG.wybierz(k, ['wilki', 'wilki', 'szczury', 'uchodzcy', 'wesele', 'sanie', 'ryby', 'kurier']), n = MIEJSCA[m].n; let t;
    if (typ === 'wilki') { r.wilki = m; t = `Wilki na drodze: ${n}. Sanie bez kogoś odważnego albo z mieczem stracą 3 worki.`; } if (typ === 'szczury') { const s = wUrzedzie(k, 'pieczec'), w = Math.min(r.spichlerz, s && os(k, s).at.oko >= 4 ? 2 : 5); r.spichlerz -= w; t = `Szczury w spichlerzu: −${w} ${KG.odmiana(w, 'worek', 'worki', 'worków')}.${w === 2 ? ` ${im(k, s)} ma dobre oko i kota.` : ''}`; }
    if (typ === 'uchodzcy') { r.m.miasto.ludzie++; t = 'Uchodźcy zza granicy: Dolne Miasto ma o jedną setkę ludzi więcej.'; } if (typ === 'wesele') { r.zd = { typ, gdzie: m }; t = `Wesele: ${n}. W tym tygodniu zjedzą o 2 worki więcej i zaśpiewają.`; } if (typ === 'sanie') { r.zepsute = 1; t = 'Pękła płoza. Jedne sanie stoją do końca tygodnia.'; }
    if (typ === 'ryby') { r.m.port.zapas += 4; t = 'Śledzie podeszły pod Port Zimny: +4 worki na miejscu.'; } if (typ === 'kurier') { const w = 5; r.spichlerz += w; t = `Klasztor za granicą przysyła ${w} worków grochu i list o cierpliwości.`; }
    r.zd = Object.assign({ typ, gdzie: m }, r.zd, { t }); plotka(k, t);
  }
  function koniec3(k, wygr) {
    const g = k.g, r = g.r; g.fl.groby = r.groby; g.fl.sila = r.sila; if (!wygr) { KG.porazka(k, r.groby > r.lim ? `Grobów: ${r.groby}. Wiosna przyszła, ale nie wszędzie miał kto otworzyć okno.` : `Zima minęła, lud pamięta. Przychylność ${KG.liczba(g.lud, 1)}, a trzeba było ${r.limLud}. Pod bramą stoją ludzie z pustymi workami i pełnymi kieszeniami kamieni.`); return; }
    const m = r.groby <= r.lim * 0.35 ? 3 : r.groby <= r.lim * 0.7 ? 2 : 1; ocen(k, m - 1 - (r.sila >= 2 ? 1 : 0)); kronika(k, `Zima zabrała ${r.groby} ${KG.odmiana(r.groby, 'osobę', 'osoby', 'osób')}. ${r.sila ? `Spichlerze otwierano siłą: ${r.sila}.` : 'Żadnego spichlerza nie otwarto siłą.'}`);
    KG.wygrana(k, m, `Lód puścił, bociany wróciły. Groby tej zimy: ${r.groby}. Poprzedniej liczono je dopiero w maju, tygodniami.`);
  }

  // ==========================================================================================================================================================
  //  4. SPISEK – krąg podejrzanych. Zasada: spiskowcy nocą rozmawiają tylko ze sobą; o innych kłamią, niewinni mówią prawdę.
  //  r = { tydz, tyg, ruchy, os [ids], ilu, win [ids] (tajne), szef, noc [{ m, a, b, byl }], dow [{ typ 'zgodne'|'rozne'|'pewne'|'list'|'trafione', a, b, win, ids, n, t, zr }], listy [..], zn { id: 'z'|'c' }, pomylki, lim, chorzy {}, pyt { id: tydz }, faza 'sledztwo'|'wyroki', wyr {} }
  // ==========================================================================================================================================================
  const NOCNE = { kaplica: 'Kaplica', kuchnia: 'Kuchnia', stajnia: 'Stajnia', biblioteka: 'Biblioteka', baszta: 'Baszta' };
  ROZ[4] = {
    zacznij(k) {
      const g = k.g, l = naDworze(k), n = Math.min(l.length, P(k, STR.spisek.osob)), ilu = P(k, STR.spisek.ilu), osoby = []; const kand = KG.tasuj(k, l).sort((a, b) => os(k, a).z - os(k, b).z); kand.slice(0, Math.ceil(n * 0.6)).forEach(i => osoby.push(i)); KG.tasuj(k, kand.slice(Math.ceil(n * 0.6))).slice(0, n - osoby.length).forEach(i => osoby.push(i));
      const win = []; while (win.length < ilu) { const c = KG.zWag(k, osoby.filter(i => !win.includes(i)).map(i => [i, 1 + Math.max(0, 3 - os(k, i).z) * 0.5])); win.push(c); } const kol = KG.tasuj(k, osoby).sort((a, b) => R5.concat('dwor').indexOf(dane(k, a).rod) - R5.concat('dwor').indexOf(dane(k, b).rod));
      const r = g.r = { nr: 4, faza: 'sledztwo', tydz: 1, tyg: P(k, STR.spisek.tygodnie), ruchy: P(k, STR.spisek.ruchy), os: kol, ilu, win, szef: win.slice().sort((a, b) => os(k, a).z - os(k, b).z)[0], noc: [], dow: [], listy: [], listTyg: 0, zn: {}, pomylki: 0, lim: P(k, STR.spisek.pomylki), chorzy: {}, pyt: {}, wyr: {}, wyn: null };
      r.listy = pisz4(k); noc4(k); plotka4(k); plotka(k, 'W kuchni ktoś dosypał do soli więcej soli. Śledztwo trwa.');
    },
    cele: k => { const r = k.g.r; return r.faza === 'wyroki' ? [{ t: 'Wyroki', jest: Object.keys(r.wyr).length, cel: r.ilu, ok: Object.keys(r.wyr).length >= r.ilu }] : [{ t: `Postaw przed tronem ${r.ilu === 3 ? 'całą trójkę' : 'całą czwórkę'} spiskowców`, jest: 0, cel: r.ilu, tekst: `możliwych spisków: ${zgodne(k).length}`, ok: false, p: 1 - Math.min(1, Math.log(zgodne(k).length + 1) / Math.log(700)) }, { t: 'Tygodnie do zamachu', jest: r.tydz, cel: r.tyg, tekst: `${r.tyg - r.tydz + 1}`, ok: false, zle: r.tyg - r.tydz < 2, p: r.tydz / r.tyg }]; },
    bot(k) {
      const g = k.g, r = g.r;
      while (!k.wynik && r.faza === 'sledztwo') {
        let Z = zgodne(k); if (Z.length === 1 || (r.tydz === r.tyg && r.ruchy <= 0)) { oskarz(k, KG.wybierz(k, Z)); continue; } if (r.ruchy <= 0) { koniecTygodnia4(k); continue; }
        const N = Z.length, ent = d => { const p = d / N; return p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)); }; let naj = null, nw = 0; const mam = Z.map(z => new Set(z));
        const zdrowi = r.os.filter(i => os(k, i).stan === 'dwor' && !r.chorzy[i] && r.pyt[i] !== r.tydz), pyt = []; for (const a of zdrowi) for (const b of r.os) if (a !== b && os(k, b).stan === 'dwor' && !odmowa(k, a, b)) pyt.push([a, b]);
        // człowiek nie liczy wszystkich pytań: rozważa kilka
        for (const [a, b] of KG.tasuj(k, pyt).slice(0, 3)) { const w = ent(mam.filter(s => s.has(a) === s.has(b)).length); if (w > nw + 1e-9) { nw = w; naj = () => wypytaj(k, a, b); } }
        if (r.listTyg !== r.tydz && r.listy.length && nw < 1.5) { nw = Math.max(nw, 1.05); if (N > 8) naj = () => przejmijList(k); } if (!naj) { const x = r.noc.find(n => !n.byl); naj = x ? () => podsluchajNoc(k, x.m) : r.ruchy >= 2 ? () => rewizja(k, r.os.map(i => [i, ent(mam.filter(s => s.has(i)).length)]).sort((a, b) => b[1] - a[1])[0][0]) : () => koniecTygodnia4(k); } const w = naj(); if (!w.ok) koniecTygodnia4(k);
      }
      if (!k.wynik) r.win.forEach((id, i) => { if (!k.wynik) wyrok(k, id, id === r.szef ? 'wygnanie' : i % 2 ? 'wiezienie' : 'laska'); });
    }
  };
  const PRED = [
    ['kobiety', n => `Kobiet jest wśród nas ${n}. Reszta niech pilnuje drzwi.`, (k, i) => dane(k, i).p === 'k'], ['starzy', n => `Po pięćdziesiątce jest nas ${n}. Schody w baszcie to wasz pomysł, nie mój.`, (k, i) => dane(k, i).wiek >= 50], ['mlodzi', n => `Poniżej trzydziestu pięciu lat: ${n}. Proszę, żeby młodość nie biegała po krużgankach.`, (k, i) => dane(k, i).wiek < 35],
    ['rada', n => `W radzie siedzi nas ${n}. Pozostali niech przestaną o to pytać.`, (k, i) => !!os(k, i).urzad], ['glowy', n => `Głów rodów mamy ${n}. Szyje policzymy później.`, (k, i) => !!dane(k, i).glowa], ['dwor', n => `Bez wielkiego nazwiska jest nas ${n}. Oni przynajmniej umieją otwierać drzwi.`, (k, i) => dane(k, i).rod === 'dwor'],
    ['zal', n => `Prawdziwy żal do korony ma z nas ${n}. Reszta jest tu dla towarzystwa.`, (k, i) => os(k, i).z < 0], ['okna', n => `Na uczcie koronacyjnej przy oknach siedziało nas ${n}. Pamiętacie, było zimno.`, (k, i) => !!(k.g.fl.uczta && k.g.fl.uczta.stol.slice(0, 6).includes(i))]
  ];
  function pisz4(k) {   // listy spiskowców: każdy mówi prawdę o liczbie osób z jakąś cechą; bez listów, które niczego nie mówią
    const r = k.g.r, l = []; for (const [id, t, f] of PRED) { const ids = r.os.filter(i => f(k, i)), n = ids.filter(i => r.win.includes(i)).length; if (ids.length < 2 || ids.length > r.os.length - 2) continue; l.push({ id, t: t(n), ids, n }); }
    for (const x of R5) { const ids = r.os.filter(i => dane(k, i).rod === x); if (ids.length >= 2) { const n = ids.filter(i => r.win.includes(i)).length; if (n || KG.szansa(k, 0.3)) l.push({ id: x, t: n ? `Z rodu ${RODY[x].n} jest nas ${n}. Przy stole proszę na siebie nie patrzeć.` : `Nikt z rodu ${RODY[x].n} o niczym nie wie. Niech tak zostanie.`, ids, n }); } } return KG.tasuj(k, l).slice(0, 5);
  }
  function noc4(k) {   // pary, które tej nocy rozmawiają; jedna osoba widoczna z daleka
    const r = k.g.r, zy = r.os.filter(i => os(k, i).stan === 'dwor'), W = KG.tasuj(k, zy.filter(i => r.win.includes(i))), N = KG.tasuj(k, zy.filter(i => !r.win.includes(i))), pary = []; if (W.length >= 2) pary.push([W.pop(), W.pop()]); if (W.length >= 2 && KG.szansa(k, 0.5)) pary.push([W.pop(), W.pop()]); while (N.length >= 2 && pary.length < 4) pary.push([N.pop(), N.pop()]);
    const m = KG.tasuj(k, Object.keys(NOCNE)); r.noc = KG.tasuj(k, pary).map((p, i) => ({ m: m[i], a: p[0], b: p[1], byl: 0 }));
  }
  function plotka4(k) { const r = k.g.r, zy = r.os.filter(i => os(k, i).stan === 'dwor'), a = KG.wybierz(k, zy.filter(i => r.win.includes(i))), b = KG.wybierz(k, zy.filter(i => !r.win.includes(i) && !r.dow.some(d => d.typ === 'rozne' && (d.a === i || d.b === i)))); if (!a || !b) return; const [x, y] = KG.tasuj(k, [a, b]); r.dow.push({ typ: 'rozne', a: x, b: y, zr: 'plotka', t: `Kuchnia: „Spiskuje ${im(k, x)}”. Stajnia: „Spiskuje ${im(k, y)}”. Jedna plotka jest prawdziwa, druga nie.`, tydz: r.tydz }); }
  const pasuje = (d, S) => { const h = i => S.includes(i); switch (d.typ) { case 'zgodne': return h(d.a) === h(d.b); case 'rozne': return h(d.a) !== h(d.b); case 'pewne': return h(d.a) === !!d.win; case 'list': case 'trafione': { let n = 0; for (const i of S) if (d.ids.includes(i)) n++; return n === d.n; } default: return true; } };
  // wszystkie składy spisku, które zgadzają się z dowodami (gracz widzi tylko ich liczbę)
  function zgodne(k) { const r = k.g.r, n = r.os.length, w = [], S = []; const idz = (od) => { if (S.length === r.ilu) { if (r.dow.every(d => pasuje(d, S))) w.push(S.slice()); return; } for (let i = od; i < n; i++) { S.push(r.os[i]); idz(i + 1); S.pop(); } }; idz(0); return w; }
  // a mówi tylko o tych, których zna: ród, rada, sąsiedzi z uczty, sympatie i niechęci; przyjaciel milczy, wróg oskarża zawsze
  const sasiedzi = (k, a, b) => { const s = k.g.fl.uczta && k.g.fl.uczta.stol, i = s ? s.indexOf(a) : -1, j = s ? s.indexOf(b) : -1; return i >= 0 && j >= 0 && (naprzeciw(i) === j || boki(i).includes(j)); };
  function skadZna(k, a, b) { const x = rel(k, a, b); return Math.abs(x) === 1 ? RELN[x] : dane(k, a).rod === dane(k, b).rod && R5.includes(dane(k, a).rod) ? 'ten sam ród' : os(k, a).urzad && os(k, b).urzad ? 'razem w radzie' : sasiedzi(k, a, b) ? 'sąsiedzi z uczty' : null; }
  const odmowa = (k, a, b) => { const x = rel(k, a, b); return x === 2 ? 'przyjaźń: niczego nie powie' : x === -2 ? 'waśń: oskarży zawsze' : skadZna(k, a, b) ? null : 'nie znają się na tyle'; };
  function wypytaj(k, a, b) {
    const r = k.g.r; if (r.faza !== 'sledztwo') return nie('Śledztwo skończone.'); if (r.ruchy < 1) return nie('W tym tygodniu nie ma już ruchów.'); if (a === b || !r.os.includes(a) || !r.os.includes(b)) return nie('Wybierz dwie różne osoby.'); if (os(k, a).stan !== 'dwor') return nie('Ta osoba już niczego nie powie.'); if (r.chorzy[a]) return nie(`${im(k, a)} leży z gorączką.`); if (r.pyt[a] === r.tydz) return nie(`${im(k, a)}: w tym tygodniu była już rozmowa.`); const q = odmowa(k, a, b); if (q) { poznajRel(k, a, b); return nie(`${im(k, a)} i ${im(k, b)} – ${q}.`); }
    r.ruchy--; r.pyt[a] = r.tydz; const ta = r.win.includes(a), tb = r.win.includes(b), broni = ta === tb, t = broni ? `${im(k, a)} ręczy za ${idB(k, b)}. Albo spiskują razem, albo wcale.` : `${im(k, a)} oskarża ${idB(k, b)}. Spiskuje dokładnie jedno z nich.`; r.dow.push({ typ: broni ? 'zgodne' : 'rozne', a, b, t, zr: 'rozmowa', tydz: r.tydz }); if (!broni && KG.szansa(k, 0.5)) zapamietaj(k, b, -1, `${im(k, a)} oskarża na audiencji`); return ok(t);
  }
  const idB = (k, id) => im(k, id, 3);
  function podsluchajNoc(k, m) { const r = k.g.r, n = r.noc.find(x => x.m === m); if (!n || r.faza !== 'sledztwo') return nie('Tam nikogo nie ma.'); if (n.byl) return nie('Paź już tam był.'); if (r.ruchy < 1) return nie('W tym tygodniu nie ma już ruchów.'); r.ruchy--; n.byl = 1; const t = `${NOCNE[m]}, po północy: ${im(k, n.a)} i ${im(k, n.b)}. Spiskowcy nocą rozmawiają tylko ze sobą.`; r.dow.push({ typ: 'zgodne', a: n.a, b: n.b, t, zr: 'noc', tydz: r.tydz }); return ok(t); }
  function przejmijList(k) { const r = k.g.r; if (r.faza !== 'sledztwo') return nie('Śledztwo skończone.'); if (r.ruchy < 1) return nie('W tym tygodniu nie ma już ruchów.'); if (r.listTyg === r.tydz) return nie('W tym tygodniu gołąb już był.'); if (!r.listy.length) return nie('Spiskowcy przestali pisać.'); r.ruchy--; r.listTyg = r.tydz; const l = r.listy.shift(); r.dow.push({ typ: 'list', ids: l.ids, n: l.n, t: l.t, zr: 'list', tydz: r.tydz }); return ok(l.t); }
  function rewizja(k, id) { const r = k.g.r; if (r.faza !== 'sledztwo') return nie('Śledztwo skończone.'); if (!r.os.includes(id) || os(k, id).stan !== 'dwor') return nie('Tej osoby nie ma na dworze.'); if (r.ruchy < 2) return nie('Rewizja kosztuje dwa ruchy.'); r.ruchy -= 2; const w = r.win.includes(id); const t = w ? `Rewizja: ${im(k, id)} ma w materacu trzecią pieczęć. Winny ślad.` : `Rewizja: ${im(k, id)} ma w materacu słomę. I słuszny żal.`; r.dow.push({ typ: 'pewne', a: id, win: w ? 1 : 0, t, zr: 'rewizja', tydz: r.tydz }); return ok(t, { zm: w ? [] : wplyw(k, id, -2, 'Rewizja w komnacie') }); }
  function oznacz(k, id) { const r = k.g.r, z = r.zn[id]; if (z === 'z') r.zn[id] = 'c'; else if (z === 'c') delete r.zn[id]; else r.zn[id] = 'z'; return ok(''); }
  function oskarz(k, ids) {
    const r = k.g.r; if (r.faza !== 'sledztwo') return nie('Śledztwo skończone.'); ids = [...new Set(ids)].filter(i => r.os.includes(i)); if (ids.length !== r.ilu) return nie(`Oskarżonych musi być ${r.ilu}.`); const tr = ids.filter(i => r.win.includes(i)).length;
    if (tr === r.ilu) { r.faza = 'wyroki'; plotka(k, `Spisek wykryty. Na czele: ${im(k, r.szef)}. W kuchni od rana mówią, że wszyscy to wiedzieli.`); return ok('Wszystkie oskarżenia trafione.', { trafione: tr }); }
    r.pomylki++; let zm = []; ids.filter(i => !r.win.includes(i)).forEach(i => { zm = zm.concat(wplyw(k, i, -3, 'Fałszywe oskarżenie przed tronem')); }); r.dow.push({ typ: 'trafione', ids, n: tr, t: `Oskarżenie przed tronem: ${lista(ids.map(i => im(k, i)))}. Winnych wśród nich: ${tr}.`, zr: 'sad', tydz: r.tydz });
    if (r.pomylki > r.lim) { k.g.fl.spisek = { win: r.win, wyr: {}, chybione: r.pomylki }; KG.porazka(k, `Przed tronem stanęło ${r.ilu} osób, winnych ${tr}. Prawdziwi spiskowcy klaskali najgłośniej. Zamach odbył się w czwartek, zgodnie z planem.`); return ok('', { zm }); } koniecTygodnia4(k); return ok(`Trafione: ${tr} z ${r.ilu}. Niewinni to zapamiętają.`, { zm, trafione: tr });
  }
  function koniecTygodnia4(k) {
    const g = k.g, r = g.r; if (k.wynik || r.faza !== 'sledztwo') return nie('Śledztwo skończone.'); const t = r.tydz; r.chorzy = {}; const niewinni = r.os.filter(i => !r.win.includes(i) && os(k, i).stan === 'dwor').sort((a, b) => os(k, b).z - os(k, a).z); r.wyn = null;
    if (t >= r.tyg) { g.fl.spisek = { win: r.win, wyr: {}, chybione: r.pomylki }; KG.porazka(k, `W niedzielę po mszy zamknięto cztery drzwi naraz. Spiskowali: ${lista(r.win.map(i => im(k, i)))}. Na czele: ${im(k, r.szef)}. Teraz wiesz wszystko.`); return ok(''); }
    if (t === 1) { zmSkarb(k, -8); r.wyn = 'Ktoś użył królewskiej pieczęci. Skarbiec wypłacił 8 talarów na „kadzidło”.'; } if (t === 2 && niewinni[0]) { r.chorzy[niewinni[0]] = 1; r.wyn = `${im(k, niewinni[0])} spada ze schodów. Schody były posmarowane. W tym tygodniu nie odpowie na pytania.`; } if (t === 3 && r.listy.length > 1) { r.listy.pop(); r.wyn = 'Pożar w gołębniku. Jednego listu już nikt nie przeczyta.'; }
    if (t === 4) { const z = niewinni.filter(i => !dane(k, i).glowa && i !== 'zefiryn')[KG.rzut(k, 0, 2)] || null; if (z && KG.POZIOMY[k.poz].nr > 0) { os(k, z).stan = 'grob'; os(k, z).urzad = null; r.dow.push({ typ: 'pewne', a: z, win: 0, t: `${im(k, z)}: kielich był przeznaczony dla korony. Ta osoba nie spiskowała.`, zr: 'smierc', tydz: t }); g.fl.otruty = z; r.wyn = `${im(k, z)} nie żyje. Kielich był przeznaczony dla ciebie.`; kronika(k, `${im(k, z)} (${dane(k, z).naz}): otrucie. Kielich był królewski.`); naDworze(k).filter(i => rel(k, i, z) === 2).forEach(i => zapamietaj(k, i, -1, `Śmierć na dworze: ${im(k, z)}`)); } } if (t === 5) { zmLud(k, -0.5); r.wyn = 'Na murach ktoś napisał datę. To za tydzień.'; }
    r.tydz++; r.ruchy = P(k, STR.spisek.ruchy); noc4(k); if (r.tydz % 2) plotka4(k); if (r.wyn) plotka(k, r.wyn); return ok(r.wyn || `Tydzień ${r.tydz}.`);
  }
  const WYROKI = { laska: { n: 'Łaska', op: 'zostaje na dworze i pamięta, dumni kręcą głową' }, wiezienie: { n: 'Loch', op: 'można uwolnić w testamencie, ród −1' }, wygnanie: { n: 'Wygnanie', op: 'wróci po cudzej stronie, ród −1' }, stryczek: { n: 'Szafot', op: 'majątek 15 talarów, ród −3, przyjaciele −2' } };
  function wyrok(k, id, w) {
    const g = k.g, r = g.r, o = os(k, id), D = dane(k, id); if (r.faza !== 'wyroki') return nie('Sąd jeszcze się nie zebrał.'); if (!r.win.includes(id) || r.wyr[id]) return nie('Ten wyrok już zapadł.'); if (!WYROKI[w]) return nie('Nie ma takiego wyroku.'); r.wyr[id] = w; let zm = []; const rodzina = R5.includes(D.rod) ? zRodu(k, D.rod).filter(i => i !== id) : [];
    if (w === 'laska') { o.z = ma(k, id, 'msciwy') ? -2 : Math.min(10, Math.max(o.z, 0) + 2); o.pam.push({ r: 4, w: 4, t: 'Łaska zamiast szafotu' }); zm = [[id, 4]]; naDworze(k).filter(i => ma(k, i, 'dumny') && i !== id && !r.win.includes(i)).forEach(i => { zapamietaj(k, i, -1, `Łaska dla spiskowców (${im(k, id)})`); zm.push([i, -1]); }); zmLud(k, 0.3); }
    else { const kara = w === 'stryczek' ? -3 : -1; rodzina.forEach(i => { zapamietaj(k, i, kara, `${WYROKI[w].n}: ${im(k, id)}`); zm.push([i, kara]); }); if (w === 'stryczek') { naDworze(k).filter(i => i !== id && !rodzina.includes(i) && rel(k, i, id) >= 1).forEach(i => { zapamietaj(k, i, -2, `Szafot: ${im(k, id)}`); zm.push([i, -2]); }); naDworze(k).filter(i => rel(k, i, id) === -2).forEach(i => { zapamietaj(k, i, 1, `Szafot: ${im(k, id)}`); zm.push([i, 1]); }); zmSkarb(k, 15); } o.stan = w === 'stryczek' ? 'grob' : w === 'wygnanie' ? 'wygnanie' : 'wiezienie'; o.urzad = null; }
    if (Object.keys(r.wyr).length >= r.ilu) koniec4(k); return ok(`${im(k, id)}: ${WYROKI[w].n.toLowerCase()}.`, { zm });
  }
  function koniec4(k) {
    const g = k.g, r = g.r, W = Object.values(r.wyr), sz = W.filter(x => x === 'stryczek').length, m = r.pomylki === 0 && r.tydz <= r.tyg - 2 ? 3 : r.pomylki === 0 && r.tydz <= r.tyg - 1 ? 2 : 1; g.fl.spisek = { win: r.win.slice(), szef: r.szef, wyr: Object.assign({}, r.wyr), chybione: r.pomylki }; ocen(k, m - sz * 0.8 - (W.every(x => x === 'laska') ? 0.5 : 0));
    kronika(k, `Spisek: ${lista(r.win.map(i => im(k, i)))}. ${sz ? `Szafotów ${sz}.` : 'Kata nie wzywano.'} ${os(k, 'zefiryn').stan === 'dwor' && !r.win.includes('zefiryn') ? 'Kronikarz był w tym czasie w bibliotece, co mogą potwierdzić książki.' : 'Tę stronę dopisano inną ręką.'}`); KG.wygrana(k, m, `Spisek rozbity w ${r.tydz}. tygodniu. Na czele: ${im(k, r.szef)}. ${sz ? 'Plac przed zamkiem trzeba zmyć przed targiem.' : 'Plac przed zamkiem służy nadal do targu.'}`);
  }

  // ==========================================================================================================================================================
  //  5. WIEC – osiem grup na linie między dwoma namiotami (−4 pretendent … +4 korona). Kto dojdzie do końca liny, przysięga i już nie wraca.
  //  r = { faza 'wiec'|'los', dzien, dni, gr { id: { poz, waga, lubi [2 tematy], nie temat, zn { temat: 1 }, przys −1|0|1, obiet 0|1 } }, temat, wys { grupa: [ids] }, zmecz { id: 1 }, wyt { temat: dni },
  //        pret { temat, agenci [{ g, moc }], wyt }, slad 0–4, sladKto, prawda 'oszust'|'brat', wiem, ujaw null|'prawda'|'klamstwo', prog, wyn }
  // ==========================================================================================================================================================
  const GRUPY = { varga: { n: 'Ród Varga', w: 3 }, montferre: { n: 'Ród Montferre', w: 3 }, hjelm: { n: 'Ród Hjelm', w: 3 }, debno: { n: 'Ród Dębno', w: 3 }, contarra: { n: 'Ród Contarra', w: 3 }, miasto: { n: 'Miasto', w: 3 }, duchowni: { n: 'Duchowni', w: 2 }, zolnierze: { n: 'Żołnierze', w: 3 } }, GR = Object.keys(GRUPY);
  const TEMATY = { krew: { n: 'Krew', t: 'kto ma prawo do korony' }, chleb: { n: 'Chleb', t: 'kto przeprowadził kraj przez zimę' }, zold: { n: 'Żołd', t: 'kto płaci na czas', koszt: 8 }, prawa: { n: 'Prawa', t: 'kto szanuje przywileje' }, wiara: { n: 'Wiara', t: 'po czyjej stronie dzwonią dzwony' }, pokoj: { n: 'Pokój', t: 'kto nie zacznie nowej wojny' } }, TM = Object.keys(TEMATY);
  ROZ[5] = {
    zacznij(k) {
      const g = k.g, gr = {}, S = P(k, STR.wiec.start), dl = g.fl.dlugi || {}, an = os(k, 'anzelm'), ma5 = wUrzedzie(k, 'marszalek');
      for (const x of GR) { const l = KG.tasuj(k, TM), pcha = { duchowni: 'wiara', zolnierze: 'zold', miasto: 'chleb' }[x]; if (pcha) { l.splice(l.indexOf(pcha), 1); l.unshift(pcha); } let p = R5.includes(x) ? Math.round(sredniaRodu(k, x) / 2) - (dl[x] ? 1 : 0) : x === 'miasto' ? Math.round((g.lud - 5) / 1.5) : x === 'duchowni' ? (an.stan === 'dwor' ? Math.round(an.z / 2) : -1) : ma5 ? Math.round(os(k, ma5).z / 2) : -1; gr[x] = { poz: KG.ogr(p + S, -2, 2), waga: GRUPY[x].w, lubi: [l[0], l[1]], nie: l[2], zn: { [l[0]]: 1 }, przys: 0, obiet: 0 }; }
      g.r = { nr: 5, faza: 'wiec', dzien: 1, dni: STR.wiec.dni, gr, temat: null, wys: {}, zmecz: {}, wyt: {}, pret: { temat: null, agenci: [], wyt: {} }, slad: 0, sladKto: null, prawda: KG.szansa(k, 0.5) ? 'brat' : 'oszust', wiem: 0, ujaw: null, prog: P(k, STR.wiec.prog), mowa: 1, wyn: null }; g.fl.obietnice = g.fl.obietnice || {}; if (g.skarb < 24) g.skarb = 24; zamiar(k);
      plotka(k, 'Człowiek z twoją twarzą kupił na targu gruszki. Przekupka dała mu resztę i się pokłoniła.'); plotka(k, 'Pretendent podpisuje się „Floris, prawdziwy”. Przydomek wybrał sam.');
    },
    cele: k => { const r = k.g.r, g = glosy5(k); return r.faza === 'los' ? [{ t: 'Zdecyduj, co z pretendentem', jest: 0, cel: 1, ok: false }] : [{ t: 'Głosy po twojej stronie liny', jest: g.my, cel: r.prog, ok: g.my >= r.prog }, { t: 'Dni wiecu', jest: Math.min(r.dzien, r.dni), cel: r.dni, ok: false, tekst: `${Math.min(r.dzien, r.dni)} z ${r.dni}`, zle: r.dzien >= r.dni - 1 && g.my < r.prog }]; },
    bot(k) {
      const g = k.g, r = g.r, W = (p, w) => { const a = Math.abs(p); return Math.sign(p) * w * (a >= 4 ? 1.7 : a ? 0.7 + a * 0.12 : 0); };
      while (!k.wynik && r.faza === 'wiec') {
        if (r.wiem && !r.ujaw) ujawnij(k, r.prawda === 'oszust' ? 'prawda' : 'klamstwo'); let naj = null, nw = -1e9; const wolni = naDworze(k).filter(i => !r.zmecz[i] && (i !== 'floris'));
        for (const t of r.mowa ? TM.filter(t => !(TEMATY[t].koszt > g.skarb)) : [null]) { r.temat = t; r.wys = {}; r.sladKto = null; let w = 0; const wz = [];
          if (r.slad < 4 && !r.wiem && r.dzien <= 5) { const s = wolni.slice().sort((a, b) => atr(k, b, 'oko', true) - atr(k, b, 'slowo', true) - atr(k, a, 'oko', true) + atr(k, a, 'slowo', true))[0]; if (s) { r.sladKto = s; wz.push(s); } }
          const war = () => { const p = podglad5(k); return GR.reduce((s, x) => s + W(p[x].po, r.gr[x].waga), 0); }; w = war();
          while (wz.length < P(k, STR.wiec.wyslannicy)) { let b = null, bw = w; for (const x of GR) if (!r.gr[x].przys) { const id = wolni.filter(i => !wz.includes(i)).sort((a, c) => moc5(k, c, x, true) - moc5(k, a, x, true) || atr(k, a, 'slowo', true) - atr(k, c, 'slowo', true))[0]; if (!id) continue; (r.wys[x] = r.wys[x] || []).push(id); const v = war(); r.wys[x].pop(); if (v > bw + 1e-9) { bw = v; b = [x, id]; } } if (!b) break; (r.wys[b[0]] = r.wys[b[0]] || []).push(b[1]); wz.push(b[1]); w = bw; }
          if (w > nw) { nw = w; naj = { t, wys: JSON.parse(JSON.stringify(r.wys)), s: r.sladKto }; } }
        r.temat = naj.t; r.wys = naj.wys; r.sladKto = naj.s; const gl = glosy5(k).my, ob = GR.filter(x => !r.gr[x].obiet && !r.gr[x].przys && r.gr[x].poz <= 0).sort((a, b) => r.gr[b].poz - r.gr[a].poz)[0]; if (r.dzien >= r.dni - 2 && gl < r.prog && ob && Object.keys(g.fl.obietnice).length < 3) obiecaj(k, ob); koniecDnia5(k);
      }
      if (!k.wynik && r.faza === 'los') losPretendenta(k, r.ujaw === 'prawda' && r.prawda === 'brat' ? 'dwor' : 'wygnanie');
    }
  };
  function glosy5(k) { const r = k.g.r; let my = 0, on = 0, nikt = 0; for (const x of GR) { const G = r.gr[x]; if (G.poz > 0) my += G.waga; else if (G.poz < 0) on += G.waga; else nikt += G.waga; } return { my, on, nikt }; }
  // jak mocny jest temat w ustach korony: zależy od tego, co się wydarzyło wcześniej
  function silaTematu(k, t) {
    const g = k.g, r = g.r, sz = g.fl.spisek ? Object.values(g.fl.spisek.wyr).filter(x => x === 'stryczek').length : 0, an = os(k, 'anzelm'); let s = 2, zr = '';
    if (t === 'krew') { s = r.ujaw === 'prawda' && r.prawda === 'brat' ? 1 : r.ujaw ? 3 : 2; zr = r.ujaw ? 'Po tym, co ujawniono' : 'Słowo przeciw słowu'; } if (t === 'chleb') { const gb = g.fl.groby === undefined ? 30 : g.fl.groby; s = gb <= 14 ? 3 : gb <= 34 ? 2 : 1; zr = `Groby tamtej zimy: ${gb}`; }
    if (t === 'zold') { s = g.skarb >= 30 ? 3 : 2; zr = `Kosztuje ${TEMATY.zold.koszt} talarów`; } if (t === 'prawa') { s = g.fl.sila ? (g.fl.sila > 1 ? 1 : 2) : 3; zr = g.fl.sila ? `Spichlerze otwarte siłą: ${g.fl.sila}` : 'Żadnego spichlerza nie otwarto siłą'; } if (t === 'wiara') { s = an.stan !== 'dwor' ? 1 : an.z >= 3 ? 3 : an.z >= -1 ? 2 : 1; zr = an.stan === 'dwor' ? `Anzelm: zaufanie ${KG.znak(an.z)}` : 'Bez kapelana'; } if (t === 'pokoj') { s = sz === 0 ? 3 : sz < 3 ? 2 : 1; zr = sz ? `Szafoty: ${sz}` : 'Bez szafotów'; }
    const w = r.wyt[t] || 0; return { s: Math.max(0, s - w), zr, wyt: w };
  }
  const swojak = (k, id, x) => (R5.includes(x) ? dane(k, id).rod === x : x === 'duchowni' ? id === 'anzelm' || dane(k, id).c === 'pobozny' : x === 'zolnierze' ? atr(k, id, 'miecz', true) >= 4 : dane(k, id).rod === 'dwor');
  function moc5(k, id, x, wiedza) { const o = os(k, id), s = atr(k, id, 'slowo', wiedza); if (o.z <= -4) return -1; let m = s >= 5 ? 2 : s >= 3 ? 1 : 0; if (swojak(k, id, x)) m++; const gl = R5.includes(x) ? glowaRodu(k, x) : null; if (gl && gl !== id && rel(k, id, gl) === -2 && (!wiedza || znaRel(k, id, gl))) m--; if (o.z < 0) m--; return Math.max(0, Math.min(3, m)); }
  // co się stanie z każdą grupą, jeśli dzień skończy się teraz (wiedza = tylko to, co gracz wie)
  function licz5(k, wiedza) {
    const r = k.g.r, w = {}, Pm = P(k, STR.wiec.moc) - (r.ujaw === 'prawda' ? 1 : 0), rip = r.temat && r.temat === r.pret.temat, ms = r.temat ? silaTematu(k, r.temat).s - (rip ? 1 : 0) : 0;
    for (const x of GR) { const G = r.gr[x], l = []; if (G.przys) { w[x] = { po: G.poz, d: 0, l }; continue; } let d = 0; const dod = (t, v) => { if (v) { d += v; l.push({ t, v }); } }, zna = t => !wiedza || G.zn[t];
      if (r.temat) { if (G.lubi.includes(r.temat) && zna(r.temat)) dod(`Mowa: ${TEMATY[r.temat].n}`, Math.max(0, ms)); if (G.nie === r.temat && zna(r.temat)) dod(`Mowa drażni: ${TEMATY[r.temat].n}`, -1); }
      if (!rip) { const t = r.pret.temat; if (G.lubi.includes(t) && zna(t)) dod(`Floris: ${TEMATY[t].n}`, -Math.max(1, Pm)); if (G.nie === t && zna(t)) dod(`Floris drażni: ${TEMATY[t].n}`, 1); }
      const my = r.wys[x] || []; let straz = false; for (const id of my) { dod(im(k, id), moc5(k, id, x, wiedza)); if (atr(k, id, 'oko', wiedza) >= 4) straz = true; } for (const a of r.pret.agenci) if (a.g === x) dod(straz ? 'Agent odprawiony' : 'Agent Florisa', straz ? 0 : -a.moc); w[x] = { po: KG.ogr(G.poz + d, -4, 4), d, l, straz }; }
    return w;
  }
  const podglad5 = k => licz5(k, true);
  function zamiar(k) {
    const r = k.g.r, wolne = GR.filter(x => !r.gr[x].przys), Pm = P(k, STR.wiec.moc), l = TM.map(t => [t, wolne.reduce((s, x) => s + (r.gr[x].lubi.includes(t) ? Pm * r.gr[x].waga : 0) - (r.gr[x].nie === t ? r.gr[x].waga : 0), 0) - (r.pret.wyt[t] || 0) * 5]).sort((a, b) => b[1] - a[1]); r.pret.temat = l[KG.szansa(k, 0.65) ? 0 : 1][0]; r.pret.agenci = [];
    for (let i = 0; i < P(k, STR.wiec.agenci) && wolne.length; i++) { const x = KG.zWag(k, wolne.map(y => [y, r.gr[y].poz <= -2 ? 3 : r.gr[y].poz <= 1 ? 2 : 1])); r.pret.agenci.push({ g: x, moc: KG.szansa(k, 0.3) ? 2 : 1 }); }
  }
  function wybierzTemat(k, t) { const r = k.g.r; if (r.faza !== 'wiec') return nie('Wiec skończony.'); if (!TEMATY[t]) return nie('Nie ma takiego tematu.'); if (!r.mowa) return nie('Dzisiejsza mowa już wygłoszona.'); if (TEMATY[t].koszt > k.g.skarb) return nie('Skarbiec tego nie wypłaci.'); r.temat = r.temat === t ? null : t; return ok(r.temat ? `Mowa: ${TEMATY[t].n}.` : 'Bez mowy.'); }
  const ileWys = r => Object.values(r.wys).reduce((s, l) => s + l.length, 0) + (r.sladKto ? 1 : 0);
  function poslij(k, id, x) {
    const r = k.g.r; if (r.faza !== 'wiec') return nie('Wiec skończony.'); if (!os(k, id) || os(k, id).stan !== 'dwor') return nie('Tej osoby nie ma na dworze.'); if (r.zmecz[id]) return nie(`${im(k, id)} odpoczywa po wczorajszym.`); const juz = r.sladKto === id || Object.values(r.wys).some(l => l.includes(id));
    if (juz) { for (const y in r.wys) r.wys[y] = r.wys[y].filter(i => i !== id); if (r.sladKto === id) r.sladKto = null; if (x === null) return ok(`${im(k, id)} zostaje w namiocie.`); } if (ileWys(r) >= P(k, STR.wiec.wyslannicy)) return nie(`Najwyżej ${P(k, STR.wiec.wyslannicy)} wysłanników dziennie.`);
    if (x === 'slad') { if (r.wiem) return nie('Wiadomo już, kim jest Floris.'); if (r.sladKto) return nie('Śladami zajmuje się jedna osoba.'); r.sladKto = id; return ok(`${im(k, id)} jedzie pytać o Florisa.`); } if (!r.gr[x]) return nie('Nie ma takiej grupy.'); if (r.gr[x].przys) return nie('Ta grupa już przysięgła.'); (r.wys[x] = r.wys[x] || []).push(id); return ok(`${im(k, id)} idzie: ${GRUPY[x].n}.`);
  }
  const OBIET = { varga: 'niższy podatek od żelaza', montferre: 'prawo pierwszeństwa w procesjach', hjelm: 'nowy pomost w Porcie Zimnym', debno: 'stała cena zboża', contarra: 'spłata wojennych weksli', miasto: 'studnia na każdym placu', duchowni: 'nowy dach katedry', zolnierze: 'ziemia dla weteranów' };
  function obiecaj(k, x) { const g = k.g, r = g.r, G = r.gr[x]; if (r.faza !== 'wiec') return nie('Wiec skończony.'); if (!G || G.przys) return nie('Ta grupa już przysięgła.'); if (G.obiet) return nie('Tu już padła obietnica.'); if (Object.keys(g.fl.obietnice).length >= 3) return nie('Czwartej obietnicy nikt nie uwierzy.'); G.obiet = 1; g.fl.obietnice[x] = 1; G.poz = Math.min(4, G.poz + 2); przysiegi(k); plotka(k, `${GRUPY[x].n}: obiecano ${OBIET[x]}. Trzy osoby zapisały datę.`); return ok(`Obietnica: ${OBIET[x]}. Trzeba będzie jej dotrzymać.`); }
  function przysiegi(k) { const r = k.g.r; for (const x of GR) { const G = r.gr[x]; if (!G.przys && Math.abs(G.poz) >= 4) { G.przys = Math.sign(G.poz); delete r.wys[x]; plotka(k, `${GRUPY[x].n}: przysięga ${G.przys > 0 ? 'koronie' : 'Florisowi'}. Klękali na mokrej trawie, więc to poważne.`); } } }
  const SLADY = ['Mamka pamięta dwie kołyski. Potem jedną. Potem, że nie powinna pamiętać.', 'W księdze klasztoru wydarto stronę. Na następnej odbiło się pół zdania.', 'Znalazł się balwierz, który goli Florisa. Pod brodą jest blizna po ospie. Albo po goleniu.'];
  function ujawnij(k, jak) {
    const r = k.g.r; if (!r.wiem) return nie('Jeszcze nic pewnego nie wiadomo.'); if (r.ujaw) return nie('To już ogłoszono.'); if (!r.mowa) return nie('Dzisiejsza mowa już wygłoszona.'); if (r.prawda === 'oszust' && jak !== 'prawda') return nie('Prawda wystarczy.'); r.ujaw = jak; r.mowa = 0; r.temat = null; const d = r.prawda === 'brat' && jak === 'prawda' ? -1 : P(k, STR.wiec.ujaw);
    for (const x of GR) if (!r.gr[x].przys) r.gr[x].poz = KG.ogr(r.gr[x].poz + d, -4, 4); przysiegi(k); if (r.prawda === 'brat' && jak === 'klamstwo') k.g.fl.klamstwo = 1; if (r.prawda === 'brat' && jak === 'prawda') { k.g.fl.brat = 1; zmLud(k, 1); }
    const t = r.prawda === 'oszust' ? 'Floris to aktor z wędrownej trupy. Króla grał już cztery razy, zawsze ginął w trzecim akcie.' : jak === 'prawda' ? 'Ogłaszasz, że Floris jest twoim bratem. Wiec milczy tak długo, że słychać gruszki spadające w sadzie.' : 'Ogłaszasz, że Floris jest aktorem. Brat patrzy na ciebie z drugiego namiotu i nic nie mówi.'; plotka(k, t); return ok(t);
  }
  function koniecDnia5(k) {
    const g = k.g, r = g.r; if (k.wynik || r.faza !== 'wiec') return nie('Wiec skończony.'); const w = licz5(k, false), zm = []; r.wyn = { dzien: r.dzien, temat: r.temat, ptemat: r.pret.temat, gr: {}, slad: null }; for (const x of GR) { const G = r.gr[x]; if (r.temat && (G.lubi.includes(r.temat) || G.nie === r.temat)) G.zn[r.temat] = 1; if (G.lubi.includes(r.pret.temat) || G.nie === r.pret.temat) G.zn[r.pret.temat] = 1; r.wyn.gr[x] = { z: G.poz, d: w[x].d, l: w[x].l }; if (!G.przys) G.poz = w[x].po; }
    if (r.temat && TEMATY[r.temat].koszt) zmSkarb(k, -TEMATY[r.temat].koszt); const byli = []; for (const x in r.wys) for (const id of r.wys[x]) { byli.push(id); os(k, id).zn.slowo = 1; if (os(k, id).z <= -4) plotka(k, `${im(k, id)} na wiecu mówi o tobie dużo. Niczego dobrego.`); }
    if (r.sladKto) { const id = r.sladKto; byli.push(id); os(k, id).zn.oko = 1; const p = r.slad; r.slad = Math.min(4, r.slad + (os(k, id).at.oko >= 4 ? 2 : 1)); r.wyn.slad = SLADY[Math.min(2, p)]; plotka(k, r.wyn.slad); if (r.slad >= 4) { r.wiem = 1; r.wyn.slad = r.prawda === 'oszust' ? 'Pewne: Floris jest aktorem. Trupa zostawiła go w zajeździe za długi.' : 'Pewne: Floris jest twoim bratem bliźniakiem. Jedną kołyskę wyniesiono nocą.'; plotka(k, r.wyn.slad); } }
    przysiegi(k); r.zmecz = {}; byli.forEach(i => { r.zmecz[i] = 1; }); const wy = (o, t) => { for (const x in o) { o[x]--; if (o[x] <= 0) delete o[x]; } if (t) o[t] = 2; }; wy(r.wyt, r.temat); wy(r.pret.wyt, r.pret.temat); r.temat = null; r.wys = {}; r.sladKto = null; r.mowa = 1; r.dzien++;
    const gl = glosy5(k); if (r.dzien > r.dni || GR.every(x => r.gr[x].przys)) { g.fl.pret = { prawda: r.prawda, wiem: r.wiem, ujaw: r.ujaw, glosy: gl.my, los: null }; if (gl.my >= r.prog) { r.faza = 'los'; r.dzien = Math.min(r.dzien, r.dni + 1); plotka(k, 'Lina pękła po właściwej stronie. Floris stoi sam i poprawia kołnierz. Tak samo jak ty.'); } else KG.porazka(k, `Głosów: ${gl.my}, potrzeba ${r.prog}. Floris wjechał do stolicy na białym koniu. Koń był twój.`); return ok('', { zm }); }
    zamiar(k); if (KG.szansa(k, 0.35)) losowaPlotka(k); return ok(`Dzień ${r.dzien}.`, { zm });
  }
  const LOSY = { dwor: { n: 'Miejsce na dworze', op: 'zostaje, może dziedziczyć' }, wygnanie: { n: 'Statek i zakaz powrotu', op: 'może wrócić z posłami' }, wiezienie: { n: 'Wieża', op: 'cicho i na zawsze' }, stryczek: { n: 'Szafot', op: 'lud −1, spokój pewny' } };
  function losPretendenta(k, co) {
    const g = k.g, r = g.r; if (r.faza !== 'los' || k.wynik) return nie('Wiec jeszcze trwa.'); if (!LOSY[co]) return nie('Nie ma takiego wyroku.'); const brat = r.prawda === 'brat'; g.fl.pret.los = co;
    if (co === 'dwor') { g.dod.floris = { f: ['Floris', 'Florisa', 'Florisowi', 'Florisa', 'Florisem', 'Florisie'], naz: brat ? 'brat korony' : 'aktor', rod: 'obcy', p: 'm', wiek: 34, c: 'gadatliwy', op: brat ? 'Ta sama twarz, ta sama kołyska, inny pokój w zamku.' : 'Umie płakać na zawołanie. Dwór zaprasza go na wszystkie pogrzeby.' }; const at = { miecz: 2, liczby: 2, slowo: 5, oko: 3, serce: 3 }; g.os.floris = { z: brat && r.ujaw === 'prawda' ? 5 : 2, at, rep: Object.assign({}, at), zn: { slowo: 1 }, c: ['gadatliwy', brat ? 'lagodny' : 'leniwy'], zc: 0, sek: 9, zs: 2, amb: 'honor', za: 1, stan: 'dwor', urzad: null, pam: [{ r: 5, w: 3, t: 'Miejsce na dworze zamiast szafotu' }] }; for (const i of KG.tasuj(k, naDworze(k)).slice(0, 4)) if (i !== 'floris') { g.rel[para('floris', i)] = KG.wybierz(k, [2, 1, -2, 1]); g.zrel[para('floris', i)] = 1; } } if (co === 'stryczek') zmLud(k, -1);
    const gl = g.fl.pret.glosy, m = gl >= r.prog + 5 ? 3 : gl >= r.prog + 2 ? 2 : 1; ocen(k, m - 1 - (g.fl.klamstwo ? 1 : 0) + (g.fl.brat ? 1 : 0) - (co === 'stryczek' ? 1 : 0)); kronika(k, `Wiec: za koroną ${gl} głosów. Floris: ${LOSY[co].n.toLowerCase()}. ${r.wiem ? (g.fl.klamstwo ? 'Ogłoszono, że był aktorem. Kronikarz słyszał też inną wersję.' : brat ? 'Był bratem korony i tak go nazwano.' : 'Był aktorem.') : 'Kim był, nie wiadomo.'}`);
    KG.wygrana(k, m, `Głosów po twojej stronie: ${gl}. ${co === 'dwor' ? 'Od dziś przy stole siedzą dwie takie same twarze i jedna korona.' : co === 'stryczek' ? 'W dniu wyroku padało. Wielu ludzi patrzyło na ciebie, żeby zapamiętać, jak wyglądał.' : co === 'wygnanie' ? 'Statek odpłynął z przypływem. Pasażer pomachał, trochę za podobnie.' : 'Klucz do wieży wisi na gwoździu, na którym dotąd wisiał kalendarz.'}`); return ok('');
  }

  // ==========================================================================================================================================================
  //  6. MAŁŻEŃSTWO – pięć tygodni zalotów, potem dwanaście lat domu: wieczory, nauczyciele, dzieci, które dziedziczą talenty po obojgu.
  //  r = { faza 'zaloty'|'dom', tydz, tyg, sp, kand [{ id, uc, at, c, zn, byly, war, odszedl }], prog, zgoda, sprawy, rok, lata, wiecz, wolne, dom { malz, panstwo, dzieci { nr: atrybut } }, nauka { nr: { kto, a } }, zmecz { id: lata }, zd, wyn }
  //  dziecko = { f, p, ur (rok), at, tal, c [cechy od nauczycieli], wiez 0–5, ucz { id: lata } };  g.ja = { at } to twoje własne talenty
  // ==========================================================================================================================================================
  const KRAJE = { karneol: 'Cesarstwo Karneolu', sarenta: 'Republika Sarenty', noordmark: 'Księstwo Noordmark', wyspy: 'Wyspy Solne', valdoria: 'Valdoria' };
  const KAND = {
    ysolde: { f: ['Ysolde', 'Ysolde', 'Ysolde', 'Ysolde', 'Ysolde', 'Ysolde'], naz: 'z Noordmark', kraj: 'noordmark', p: 'k', wiek: 27, at: [4, 2, 2, 4, 3], c: 'odwazny', pos: 20, war: 'wiara', op: 'Poluje, żegluje, przegrywa tylko w rozmowach o pogodzie.' }, casimiro: { f: ['Casimiro', 'Casimira', 'Casimirowi', 'Casimira', 'Casimirem', 'Casimirze'], naz: 'z Sarenty', kraj: 'sarenta', p: 'm', wiek: 31, at: [1, 5, 4, 2, 2], c: 'chciwy', pos: 60, war: 'sojusz', op: 'Przywiózł własnego księgowego i kwiaty z rachunkiem.' },
    teodora: { f: ['Teodora', 'Teodory', 'Teodorze', 'Teodorę', 'Teodorą', 'Teodorze'], naz: 'z Karneolu', kraj: 'karneol', p: 'k', wiek: 29, at: [2, 4, 5, 3, 1], c: 'dumny', pos: 45, war: 'ziemia', op: 'Siostra cesarza. Umie milczeć w czterech językach.' }, rurik: { f: ['Rurik', 'Rurika', 'Rurikowi', 'Rurika', 'Rurikiem', 'Ruriku'], naz: 'z Wysp Solnych', kraj: 'wyspy', p: 'm', wiek: 33, at: [5, 2, 1, 4, 3], c: 'wierny', pos: 15, war: 'brak', op: 'Kapitan. Obiecał, że raz w roku wróci na obiad. Obiecał szczerze.' },
    amaris: { f: ['Amaris', 'Amaris', 'Amaris', 'Amaris', 'Amaris', 'Amaris'], naz: 'z Sarenty', kraj: 'sarenta', p: 'k', wiek: 35, at: [1, 3, 4, 5, 3], c: 'uczciwy', pos: 25, war: 'zloto', op: 'Wdowa z długami męża i jego biblioteką. Długi już przeczytała.' }, emeryk: { f: ['Emeryk', 'Emeryka', 'Emerykowi', 'Emeryka', 'Emerykiem', 'Emeryku'], naz: 'z Karneolu', kraj: 'karneol', p: 'm', wiek: 28, at: [3, 1, 4, 2, 5], c: 'lagodny', pos: 35, war: 'sojusz', op: 'Trzeci syn. Założył szpital, bo na wojnę wysłali starszych.' },
    wenna: { f: ['Wenna', 'Wenny', 'Wennie', 'Wennę', 'Wenną', 'Wennie'], naz: 'z Noordmark', kraj: 'noordmark', p: 'k', wiek: 25, at: [3, 5, 2, 2, 4], c: 'pobozny', pos: 30, war: 'wiara', op: 'Buduje młyny. W prezencie przywiozła koło zębate.' }, tarquin: { f: ['Tarquin', 'Tarquina', 'Tarquinowi', 'Tarquina', 'Tarquinem', 'Tarquinie'], naz: 'z Wysp Solnych', kraj: 'wyspy', p: 'm', wiek: 30, at: [2, 3, 5, 4, 1], c: 'gadatliwy', pos: 40, war: 'zloto', op: 'Zna wszystkich. Wszyscy proszą, żeby tego nie mówić.' }
  };
  const WARUNKI = { brak: 'żadnych warunków', zloto: 'spłata długów: 25 talarów', wiara: 'własna kaplica przy zamku: Anzelm −2', ziemia: 'zamek z lasem dla rodziny: głowy rodów −1', sojusz: 'sojusz na piśmie: posłowie dwóch innych krajów będą twardsi' };
  const SPOT = { miecz: { n: 'Polowanie', t: 'dzik uciekł, rozmowa nie' }, liczby: { n: 'Młyn Hasana', t: 'koło, przekładnia i cisza we dwoje' }, slowo: { n: 'Bal', t: 'trzy tańce i jedna rozmowa' }, oko: { n: 'Szachy', t: 'partia do świtu' }, serce: { n: 'Szpital', t: 'zupa rozdana, rękawy mokre' } };
  const IMIONA = [['k', 'Agata', 'Agaty', 'Agacie', 'Agatę', 'Agatą', 'Agacie'], ['m', 'Otto', 'Ottona', 'Ottonowi', 'Ottona', 'Ottonem', 'Ottonie'], ['k', 'Berta', 'Berty', 'Bercie', 'Bertę', 'Bertą', 'Bercie'], ['m', 'Feliks', 'Feliksa', 'Feliksowi', 'Feliksa', 'Feliksem', 'Feliksie'], ['k', 'Klara', 'Klary', 'Klarze', 'Klarę', 'Klarą', 'Klarze'], ['m', 'Tymon', 'Tymona', 'Tymonowi', 'Tymona', 'Tymonem', 'Tymonie'], ['k', 'Wanda', 'Wandy', 'Wandzie', 'Wandę', 'Wandą', 'Wandzie'], ['m', 'Roman', 'Romana', 'Romanowi', 'Romana', 'Romanem', 'Romanie']];
  const suma3 = at => ATR.map(a => at[a]).sort((a, b) => b - a).slice(0, 3).reduce((s, x) => s + x, 0);
  const mojeTalenty = k => { if (!k.g.ja) { const l = KG.tasuj(k, [5, 4, 3, 3, 2]), at = {}; ATR.forEach((a, i) => { at[a] = l[i]; }); k.g.ja = { at }; } return k.g.ja; };
  function noweDziecko(k, ile, malz, wiek) {
    const uz = k.g.dzieci.map(d => d.f[0]), I = KG.wybierz(k, IMIONA.filter(i => !uz.includes(i[1]))), ja = mojeTalenty(k).at, on = malz ? os(k, malz).at : { miecz: 3, liczby: 3, slowo: 3, oko: 3, serce: 3 }, tal = {}, at = {}; ATR.forEach(a => { tal[a] = KG.ogr((KG.szansa(k, 0.5) ? ja[a] : on[a]) + (KG.szansa(k, 0.15) ? 1 : 0), 1, 5); }); const chce = ile === 0 ? P(k, STR.slub.suma) + 1 : ile === 1 ? P(k, STR.slub.drugie) + 1 : 0; for (let p = 0; suma3(tal) < chce && p < 9; p++) { const a = ATR.slice().sort((x, y) => Math.max(ja[y], on[y]) - Math.max(ja[x], on[x]))[p % 3]; tal[a] = Math.min(5, tal[a] + 1); } ATR.forEach(a => { at[a] = 1; });
    return { f: I.slice(1), p: I[0], ur: k.g.r && k.g.r.rok ? k.g.r.rok : 1 - (wiek || 0), at, tal, c: [], wiez: 2, ucz: {} };
  }
  ROZ[6] = {
    zacznij(k) {
      const g = k.g; mojeTalenty(k); g.dzieci = []; const l = KG.tasuj(k, Object.keys(KAND)).slice(0, 4), swoj = ['ilka', 'lucien', 'aslaug', 'wit', 'dragan', 'fiammetta', 'perrina', 'torvald'].filter(i => os(k, i).stan === 'dwor').sort((a, b) => os(k, b).z - os(k, a).z)[0];
      const kand = l.map(id => { const D = KAND[id], at = {}; ATR.forEach((a, i) => { at[a] = KG.ogr(D.at[i] + KG.wybierz(k, [0, 0, 1, -1]), 1, 5); }); let c2; do c2 = KG.wybierz(k, Object.keys(CECHY)); while (c2 === D.c || PRZECIW[D.c] === c2); const naj = ATR.slice().sort((a, b) => at[b] - at[a])[0]; return { id, uc: 0, at, c: [D.c, c2], zn: { [naj]: 1 }, byly: [], war: D.war, pos: D.pos, odszedl: 0 }; });
      if (swoj) kand.push({ id: swoj, uc: KG.ogr(Math.floor(os(k, swoj).z / 2), 0, 2), at: Object.assign({}, os(k, swoj).at), c: os(k, swoj).c.slice(), zn: Object.assign({}, os(k, swoj).zn), byly: [], war: 'brak', pos: 0, odszedl: 0, swoj: 1 });
      if (g.skarb < 30) g.skarb = 30; g.r = { nr: 6, faza: 'zaloty', tydz: 1, tyg: STR.slub.zaloty, sp: 2, kand, prog: P(k, [3, 3, 4, 4]), zgoda: 0, sprawy: 1, rok: 0, lata: P(k, STR.slub.lata), wiecz: P(k, STR.slub.wieczory), dom: { malz: 0, panstwo: 0, dzieci: {} }, nauka: {}, zmecz: {}, zd: null, wyn: null, cel: { suma: P(k, STR.slub.suma), drugie: P(k, STR.slub.drugie), zgoda: P(k, STR.slub.zgoda), sprawy: P(k, STR.slub.sprawy) } };
      plotka(k, 'Pięć portretów w korytarzu. Straż ma zakaz obstawiania.'); plotka(k, 'Kucharz ćwiczy tort. Tort ćwiczy opór.');
    },
    cele: k => { const g = k.g, r = g.r; if (r.faza === 'zaloty') return [{ t: `Zaręczyny (uczucie co najmniej ${r.prog})`, jest: Math.max(0, ...r.kand.filter(x => !x.odszedl).map(x => x.uc)), cel: r.prog, ok: false }, { t: 'Tygodnie zalotów', jest: r.tydz, cel: r.tyg, tekst: `${r.tydz} z ${r.tyg}`, ok: false, zle: r.tydz === r.tyg }]; const [n, n2] = g.dzieci.map(d => suma3(d.at)).sort((a, b) => b - a).concat(0); return [{ t: 'Następca: suma trzech najlepszych cech', jest: n, cel: r.cel.suma, ok: n >= r.cel.suma }, { t: 'Drugie dziecko, na wszelki wypadek', jest: n2, cel: r.cel.drugie, ok: n2 >= r.cel.drugie }, { t: 'Zgoda w domu', jest: r.zgoda, cel: r.cel.zgoda, ok: r.zgoda >= r.cel.zgoda }, { t: `Zaległe sprawy państwa (najwyżej ${r.cel.sprawy})`, jest: r.sprawy, cel: r.cel.sprawy, tekst: `${r.sprawy} z ${r.cel.sprawy}`, ok: r.sprawy <= r.cel.sprawy, zle: r.sprawy > r.cel.sprawy, p: Math.min(1, r.sprawy / r.cel.sprawy) }]; },
    bot(k) {
      const g = k.g, r = g.r;
      while (!k.wynik && r.faza === 'zaloty') {
        const w = x => x.uc * 1.3 + ATR.reduce((s, a) => s + (x.zn[a] ? x.at[a] : 2.8), 0) * 0.35 + (x.war === 'brak' ? 0.6 : 0) + x.pos * 0.01 - (x.war === 'zloto' && g.skarb < 25 ? 5 : 0), l = r.kand.filter(x => !x.odszedl).sort((a, b) => w(b) - w(a)), x = l[0];
        if (x.uc >= r.prog + (r.tydz < r.tyg ? 1 : 0) && oswiadcz(k, x.id).ok) break; if (r.sp > 0) { const c = r.tydz === 1 && r.sp === 1 && l[1] ? l[1] : x, a = ATR.filter(q => !c.byly.includes(q)).sort((p, q) => (c.zn[q] ? c.at[q] : 2.9) + g.ja.at[q] * 0.2 - (c.zn[p] ? c.at[p] : 2.9) - g.ja.at[p] * 0.2)[0] || 'slowo'; if (spotkanie(k, c.id, a).ok) continue; } koniecTygodnia6(k);
      }
      while (!k.wynik) {
        const D = g.dzieci, wart = D.map((d, i) => ({ d, i, pot: suma3(d.tal), jest: suma3(d.at), wiek: r.rok - d.ur })).sort((a, b) => b.pot * 0.5 + b.jest + b.wiek * 0.6 - a.pot * 0.5 - a.jest - a.wiek * 0.6), Zd = r.zd;
        for (const { d, i, wiek } of wart) { if (wiek < 2) continue; const top = ATR.slice().sort((a, b) => d.tal[b] - d.tal[a]).slice(0, 3), l = []; for (const a of ATR) for (const id of naDworze(k)) if (!nieUczy(k, id) && !Object.values(r.nauka).some(n => n.kto === id)) { const v = atr(k, id, a, true); if (v > d.at[a] && d.tal[a] > d.at[a]) l.push({ id, a, w: (top.includes(a) ? 3 : 0) + (Zd && Zd.typ === 'zyczenie' && Zd.c === i && Zd.a === a ? 1.5 : 0) + (Zd && Zd.typ === 'choroba' && Zd.c === i && id === 'malgorzata' ? 3 : 0) + (os(k, id).zn[a] ? 0.5 : v - d.at[a] > 1 ? 0.4 : 0) - v * 0.1 - (['chciwy', 'msciwy', 'leniwy'].includes(dane(k, id).c) ? 0.6 : 0) + (id === g.fl.slub.kto ? 0.8 : 0) }); } l.sort((a, b) => b.w - a.w); if (l[0]) nauczyciel(k, i, l[0].id, l[0].a); }
        const wiecz = (co, a) => wieczor(k, co, a).ok; if (r.sprawy > r.cel.sprawy - 2 || r.sprawy >= 3) wiecz('panstwo'); if (r.zgoda < r.cel.zgoda + (r.rok > r.lata - 3 ? 1 : 0) || (Zd && ['tesciowie', 'jezioro'].includes(Zd.typ))) wiecz('malz'); if (Zd && ['choroba', 'ucieczka', 'klotnia'].includes(Zd.typ)) wiecz('dziecko' + Zd.c, ATR.slice().sort((a, b) => D[Zd.c].tal[b] - D[Zd.c].at[b] - D[Zd.c].tal[a] + D[Zd.c].at[a])[0]);
        for (const { d, i, wiek } of wart) { if (wiek < 1) continue; const top = ATR.slice().sort((a, b) => d.tal[b] - d.tal[a]).slice(0, 3), a = top.filter(x => d.at[x] < d.tal[x] && g.ja.at[x] > d.at[x] && !(r.nauka[i] && r.nauka[i].a === x))[0] || top[0]; wiecz('dziecko' + i, a); } if (r.sprawy >= 2) wiecz('panstwo'); wiecz('malz'); koniecRoku(k);
      }
    }
  };
  function spotkanie(k, id, a) {
    const g = k.g, r = g.r, x = r.kand.find(q => q.id === id); if (r.faza !== 'zaloty') return nie('Zaloty skończone.'); if (!x || x.odszedl) return nie('Ta osoba już wyjechała.'); if (r.sp <= 0) return nie('W tym tygodniu nie ma już wolnych wieczorów.'); if (!SPOT[a]) return nie('Nie ma takiego spotkania.'); r.sp--; const v = x.at[a], raz = x.byly.filter(q => q === a).length; let d = v >= 4 ? 2 : v === 3 ? 1 : v === 2 ? 0 : -1; if (v >= 4 && g.ja.at[a] >= 4) d++; d -= raz; x.zn[a] = 1; x.byly.push(a); if (x.byly.length >= 3) x.zc = 1; x.uc = KG.ogr(x.uc + d, -3, 8); if (x.swoj) os(k, id).zn[a] = 1;
    return ok(`${SPOT[a].n}: ${SPOT[a].t}. Uczucie ${KG.znak(d)}.`, { d });
  }
  const danK = (k, id) => KAND[id] || dane(k, id);
  function oswiadcz(k, id, zRozsadku) {
    const g = k.g, r = g.r, x = r.kand.find(q => q.id === id); if (r.faza !== 'zaloty') return nie('Zaręczyny już były.'); if (!x || x.odszedl) return nie('Ta osoba już wyjechała.'); if (!zRozsadku && x.uc < r.prog) return nie(`Odpowiedź brzmi: „nie znamy się”. Uczucie ${x.uc}, potrzeba ${r.prog}.`); if (!zRozsadku && x.war === 'zloto' && g.skarb < 25) return nie('Rodzina czeka na 25 talarów.');
    if (x.war === 'zloto') zmSkarb(k, -25); if (x.war === 'wiara') zapamietaj(k, 'anzelm', os(k, 'anzelm').stan === 'dwor' ? -2 : 0, 'Obca kaplica przy zamku'); if (x.war === 'ziemia') R5.forEach(q => { const i = glowaRodu(k, q); if (i) zapamietaj(k, i, -1, 'Zamek z lasem dla obcej rodziny'); }); if (x.war === 'sojusz') g.fl.sojuszSlub = KAND[id].kraj; zmSkarb(k, x.pos);
    if (!x.swoj) { const D = KAND[id]; g.dod[id] = { f: D.f, naz: D.naz, rod: 'obcy', p: D.p, wiek: D.wiek, c: D.c, op: D.op }; g.os[id] = { z: 0, at: x.at, rep: Object.assign({}, x.at), zn: Object.fromEntries(ATR.map(a => [a, 1])), c: x.c, zc: 1, sek: 0, zs: 2, amb: 'spokoj', za: 1, stan: 'dwor', urzad: null, pam: [] }; KG.tasuj(k, naDworze(k).filter(i => i !== id)).slice(0, 5).forEach((i, n) => { g.rel[para(id, i)] = [2, 1, -2, 1, -1][n]; g.zrel[para(id, i)] = 1; }); }
    else { wplyw(k, id, 2, 'Ślub z koroną'); zRodu(k, dane(k, id).rod).filter(i => i !== id).forEach(i => zapamietaj(k, i, 2, `Ślub w rodzinie: ${im(k, id)}`)); R5.filter(q => q !== dane(k, id).rod).forEach(q => { const i = glowaRodu(k, q); if (i) zapamietaj(k, i, -1, `Korona bierze ślub u siebie: ród ${RODY[dane(k, id).rod].n}`); }); }
    g.fl.slub = { kto: id, uc: x.uc, kraj: x.swoj ? 'valdoria' : KAND[id].kraj, rozsadek: zRozsadku ? 1 : 0 }; os(k, id).z = KG.ogr(x.uc, -2, 8); r.zgoda = KG.ogr(x.uc - (zRozsadku ? 1 : 0), 0, 6); r.faza = 'dom'; r.rok = 1; r.wolne = r.wiecz; g.dzieci = [noweDziecko(k, 0, id)]; const d = g.dzieci[0]; r.wyn = { t: `Rok pierwszy. Na świat przychodzi ${d.f[0]}.` }; plotka(k, `Ślub: ${im(k, id)}. Dzwony biły godzinę, potem dzwonnik.`); kronika(k, `Ślub: ${im(k, id)} ${danK(k, id).naz}. ${zRozsadku ? 'Z rozsądku. Czyjego, nie zapisano.' : 'Goście płakali, część ze wzruszenia.'}`); zdarzenieRoku(k); return ok(r.wyn.t);
  }
  function koniecTygodnia6(k) { const r = k.g.r; if (r.faza !== 'zaloty') return nie('Zaloty skończone.'); const l = r.kand.filter(x => !x.odszedl); let t = ''; if (r.tydz >= r.tyg) { const x = l.sort((a, b) => b.uc - a.uc)[0]; return oswiadcz(k, x.id, true); } if (r.tydz >= 2 && l.length > 2) { const x = l.sort((a, b) => a.uc - b.uc || a.byly.length - b.byly.length)[0]; x.odszedl = 1; t = x.swoj ? `${im(k, x.id)} prosi, żeby o tym więcej nie mówić.` : `${danK(k, x.id).f[0]} wyjeżdża. W komnacie zostaje rękawiczka i rachunek za owies.`; plotka(k, t); } r.tydz++; r.sp = 2; r.wyn = { t }; return ok(t || `Tydzień ${r.tydz}.`); }
  const nieUczy = (k, id) => { const r = k.g.r, o = os(k, id); return !o || o.stan !== 'dwor' ? 'nie ma na dworze' : (r.zmecz[id] || 0) >= 3 ? 'po trzech latach prosi o zwolnienie' : r.zd && r.zd.typ === 'chory' && r.zd.kto === id ? 'choruje w tym roku' : null; };
  function nauczyciel(k, nr, id, a) { const g = k.g, r = g.r, d = g.dzieci[nr]; if (r.faza !== 'dom' || !d) return nie('Nie ma takiego dziecka.'); if (id === null) { delete r.nauka[nr]; return ok('Rok bez nauczyciela.'); } if (r.rok - d.ur < 2) return nie(`${d.f[0]} ma na razie dwa zęby i żadnych pytań.`); const p = nieUczy(k, id); if (p) return nie(`${im(k, id)}: ${p}.`); for (const n in r.nauka) if (r.nauka[n].kto === id && +n !== nr) return nie(`${im(k, id)} uczy już inne dziecko.`); if (!ATRN[a]) return nie('Wybierz przedmiot.'); r.nauka[nr] = { kto: id, a }; return ok(`${im(k, id)} uczy: ${ATRN[a]}.`); }
  // czy lekcja coś da: nauczyciel musi umieć więcej niż dziecko, a dziecko mieć jeszcze talent
  const lekcja = (k, d, v, a) => (d.at[a] >= d.tal[a] ? 'talent wyczerpany' : v <= d.at[a] ? 'umie już tyle co nauczyciel' : null);
  function wieczor(k, co, a) {
    const g = k.g, r = g.r, m = /^dziecko(\d+)$/.exec(co); if (r.faza !== 'dom') return nie('Najpierw ślub.'); if (r.wolne <= 0) return nie('Wieczory w tym roku są już zajęte.'); if (co === 'malz') { if (r.dom.malz) return nie('Ten wieczór jest już zaplanowany.'); r.dom.malz = 1; } else if (co === 'panstwo') { if (r.dom.panstwo >= 2) return nie('Więcej papierów nie wejdzie na biurko.'); r.dom.panstwo++; } else if (m) { const d = g.dzieci[+m[1]]; if (!d) return nie('Nie ma takiego dziecka.'); if (r.dom.dzieci[m[1]]) return nie('Ten wieczór jest już zaplanowany.'); r.dom.dzieci[m[1]] = ATRN[a] ? a : 'serce'; } else return nie('Nie ma takiego wieczoru.'); r.wolne--; return ok('Wieczór zaplanowany.');
  }
  function odwolajWieczor(k, co) { const r = k.g.r, m = /^dziecko(\d+)$/.exec(co); if (co === 'malz' && r.dom.malz) r.dom.malz = 0; else if (co === 'panstwo' && r.dom.panstwo) r.dom.panstwo--; else if (m && r.dom.dzieci[m[1]]) delete r.dom.dzieci[m[1]]; else return nie('Nie ma czego odwołać.'); r.wolne++; return ok('Wieczór znów wolny.'); }
  function zdarzenieRoku(k) {
    const g = k.g, r = g.r, D = g.dzieci, i = KG.rzut(k, 0, D.length - 1), d = D[i], wiek = r.rok - d.ur, l = [['celna', 1.2], ['dlug', 1], ['dobry', 1], ['jezioro', 1], ['tesciowie', KAND[g.fl.slub.kto] ? 1 : 0.4], ['nic', 0.8]]; if (wiek >= 1) l.push(['choroba', 1.4], ['ucieczka', 1.1]); if (wiek >= 2) l.push(['zyczenie', 2], ['talent', 0.9], ['chory', 0.8]); if (D.length > 1) l.push(['klotnia', 1.2]); const typ = KG.zWag(k, l), a = KG.wybierz(k, ATR.filter(x => d.at[x] < d.tal[x]).concat('slowo')), mz = im(k, g.fl.slub.kto); let t = 'Spokojny rok. Dwór jest zaniepokojony.', kto = null;
    if (typ === 'celna') { r.sprawy += 2; t = 'Wojna celna z Sarentą o korki do butelek. Sprawy państwa +2.'; } if (typ === 'dlug') { if (g.skarb >= 15) { zmSkarb(k, -15); t = 'Stary weksel z czasów wojny: −15 talarów.'; } else { r.sprawy += 2; t = 'Stary weksel z czasów wojny. Skarbiec pusty, więc sprawy państwa +2.'; } } if (typ === 'dobry') { zmSkarb(k, 15); t = 'Dobry rok: +15 talarów. Mszczuj twierdzi, że był zły.'; } if (typ === 'jezioro') t = 'Lato nad jeziorem. Wieczór we dwoje da w tym roku +2 zgody zamiast +1.'; if (typ === 'tesciowie') t = 'Teściowie przyjeżdżają na dwa tygodnie i zostają do żniw. Bez wieczoru we dwoje: zgoda −2.';
    if (typ === 'choroba') t = `${d.f[0]}: gorączka. Bez wieczoru z dzieckiem albo lekcji u Małgorzaty przepadnie jeden poziom najlepszej cechy.`; if (typ === 'ucieczka') t = `${d.f[0]} pakuje sakwę i chce zostać piratem. Bez wspólnego wieczoru więź −2.`; if (typ === 'zyczenie') t = `${mz} chce, żeby ${d.f[0]} w tym roku ćwiczy${d.p === 'k' ? 'ła' : 'ł'}: ${ATRN[a]}. Zgoda +2, inaczej −1.`; if (typ === 'talent') { d.tal[a] = Math.min(5, d.tal[a] + 1); t = `${d.f[0]} zaskakuje wszystkich. Talent ${ATRN[a]} rośnie do ${d.tal[a]}.`; } if (typ === 'chory') { const uc = naDworze(k).filter(x => !nieUczy(k, x)).sort((x, y) => os(k, y).at[a] - os(k, x).at[a]); kto = uc[0]; t = `${im(k, kto)} choruje i w tym roku nikogo nie uczy.`; } if (typ === 'klotnia') t = `Dzieci pokłóciły się o koronę. Papierową. Bez wieczoru, w którym usiądzie z wami ${d.f[0]}, zapamiętają to.`;
    r.zd = { typ, c: i, a, t, kto }; plotka(k, t);
  }
  function koniecRoku(k) {
    const g = k.g, r = g.r, D = g.dzieci, Zd = r.zd || { typ: 'nic' }, mz = g.fl.slub.kto, w = []; if (r.faza !== 'dom' || k.wynik) return nie('Ten rok już minął.'); const uczy = Object.values(r.nauka).some(n => n.kto === mz);
    if (r.dom.malz) { const d = Zd.typ === 'jezioro' ? 2 : 1; r.zgoda += d; } else if (!uczy) r.zgoda--; if (Zd.typ === 'tesciowie' && !r.dom.malz) { r.zgoda -= 2; w.push('Teściowie zauważyli, że wieczorem pracujesz.'); }
    if (Zd.typ === 'zyczenie') { const n = r.nauka[Zd.c], tak = (n && n.a === Zd.a) || r.dom.dzieci[Zd.c] === Zd.a; r.zgoda += tak ? 2 : -1; w.push(tak ? `${im(k, mz)}: „dziękuję”. Zgoda +2.` : `${im(k, mz)} milczy przy trzech obiadach. Zgoda −1.`); } r.sprawy = Math.max(0, r.sprawy + 1 - r.dom.panstwo * 2);
    D.forEach((d, i) => { const wiek = r.rok - d.ur, wiecz = r.dom.dzieci[i], n = r.nauka[i]; if (wiecz) { d.wiez = Math.min(5, d.wiez + 1); if (d.wiez >= 3 && wiek >= 1 && !lekcja(k, d, g.ja.at[wiecz], wiecz)) { d.at[wiecz]++; w.push(`${d.f[0]}: ${ATRN[wiecz]} ${d.at[wiecz]} dzięki wieczorom z tobą.`); } } else if (r.rok % 2 === 0 && wiek >= 1) d.wiez = Math.max(0, d.wiez - 1);
      if (n) { const o = os(k, n.kto); o.zn[n.a] = 1; r.zmecz[n.kto] = (r.zmecz[n.kto] || 0) + 1; d.ucz[n.kto] = (d.ucz[n.kto] || 0) + 1; if (d.wiez <= 0) w.push(`${d.f[0]} ucieka z lekcji. Więź jest zerowa.`); else { const p = lekcja(k, d, o.at[n.a], n.a); if (p) w.push(`${d.f[0]}: ${ATRN[n.a]} bez postępu (${p}).`); else { d.at[n.a]++; w.push(`${d.f[0]}: ${ATRN[n.a]} ${d.at[n.a]}. Uczy ${im(k, n.kto)}.`); } } if (d.ucz[n.kto] === 2 && !d.c.includes(o.c[0]) && d.c.length < 3) { const c = o.c[0]; d.c = d.c.filter(x => x !== PRZECIW[c]); d.c.push(c); w.push(`${d.f[0]} jest teraz ${CECHY[c][d.p === 'k' ? 1 : 0]}, jak ${im(k, n.kto)}.`); } zapamietaj(k, n.kto, r.zmecz[n.kto] === 1 ? 1 : 0, `Nauka: ${d.f[0]}`); }
      if (Zd.typ === 'choroba' && Zd.c === i && !wiecz && !(n && n.kto === 'malgorzata')) { const a = ATR.slice().sort((x, y) => d.at[y] - d.at[x])[0]; if (d.at[a] > 1) { d.at[a]--; w.push(`${d.f[0]} przeleżał${d.p === 'k' ? 'a' : ''} pół roku. ${ATRN[a]} spada do ${d.at[a]}.`); } d.wiez = Math.max(0, d.wiez - 1); } if (Zd.typ === 'ucieczka' && Zd.c === i && !wiecz) { d.wiez = Math.max(0, d.wiez - 2); w.push(`Straż znajduje dziecko w beczce po śledziach (${d.f[0]}). Więź −2.`); } });
    if (Zd.typ === 'klotnia' && !r.dom.dzieci[Zd.c]) { g.fl.klotnieDzieci = (g.fl.klotnieDzieci || 0) + 1; w.push('Papierowa korona została przedarta na pół.'); } if (r.sprawy > r.cel.sprawy) { zmLud(k, -0.5); w.push('Petenci śpią na schodach. Lud −0,5.'); }
    r.zgoda = KG.ogr(r.zgoda, 0, 10); os(k, mz).z = KG.ogr(r.zgoda, -2, 10); r.rok++; if (r.rok > r.lata) { r.wyn = { t: w.join(' '), l: w }; koniec6(k); return ok(''); }
    const nowe = r.rok === 3 || r.rok === 5 || (r.rok === 7 && KG.szansa(k, 0.5)); if (nowe) { const d = noweDziecko(k, D.length, mz); D.push(d); w.push(`Na świat przychodzi ${d.f[0]}.`); } r.dom = { malz: 0, panstwo: 0, dzieci: {} }; r.wolne = r.wiecz; for (const n in r.nauka) if (nieUczy(k, r.nauka[n].kto)) delete r.nauka[n]; r.wyn = { t: w.join(' '), l: w }; zdarzenieRoku(k); for (const n in r.nauka) if (nieUczy(k, r.nauka[n].kto)) delete r.nauka[n]; return ok(`Rok ${r.rok}.`);
  }
  function koniec6(k) {
    const g = k.g, r = g.r, naj = g.dzieci.slice().sort((a, b) => suma3(b.at) - suma3(a.at))[0], n = suma3(naj.at); if (n < r.cel.suma) { KG.porazka(k, `Najlepiej przygotowane dziecko to ${naj.f[0]}: ${n} z ${r.cel.suma}. Miłe, zdrowe i przekonane, że podatki zbiera się w lesie.`); return; } const dr = g.dzieci.map(d => suma3(d.at)).sort((a, b) => b - a)[1] || 0; if (dr < r.cel.drugie) { KG.porazka(k, `Następca jest gotowy, ale tylko jeden. Drugie dziecko: ${dr} z ${r.cel.drugie}. Na tym dworze jedno życie to za mało, żeby planować.`); return; } if (r.zgoda < r.cel.zgoda) { KG.porazka(k, `Zgoda w domu: ${r.zgoda} z ${r.cel.zgoda}. ${im(k, g.fl.slub.kto)} przenosi się na drugi koniec zamku. Zamek jest długi.`); return; } if (r.sprawy > r.cel.sprawy) { KG.porazka(k, `Zaległych spraw ${r.sprawy}. Rada ogłosiła, że rządzi sama, i nikt nie zauważył różnicy.`); return; }
    const m = n >= r.cel.suma + 2 && r.zgoda >= r.cel.zgoda + 1 ? 3 : n >= r.cel.suma + 1 ? 2 : 1; g.fl.nast6 = naj.f[0]; ocen(k, m - 1 + (r.zgoda >= 7 ? 0.5 : 0) - (g.fl.slub.rozsadek ? 0.5 : 0)); kronika(k, `Dzieci: ${lista(g.dzieci.map(d => d.f[0]))}. Najwięcej umie ${naj.f[0]}. W domu ${r.zgoda >= 7 ? 'panuje zgoda, co kronikarz sprawdził dwa razy' : 'bywa głośno'}.`); KG.wygrana(k, m, `Dwanaście lat. ${naj.f[0]} umie to, czego potrzebuje korona (${n}), i jeszcze gwizdać na palcach. Zgoda w domu: ${r.zgoda}.`);
  }

  // ==========================================================================================================================================================
  //  7. GRANICA – jeden traktat, trzech posłów, osiem artykułów po trzy wersje. Każda wersja kogoś cieszy, kogoś obraża i coś kosztuje królestwo.
  //  r = { dzien, dni, ruchy, art [{ id, o: [{ s: [karneol, sarenta, noordmark], str }] }], tr [wybrana wersja], zn { posel: { nr: 1 } }, pos { posel: { prog, cierp, podpis, aneks, wyj, przy [ids], brak } }, garn {}, wrog {}, limit, podsl, wyn }
  // ==========================================================================================================================================================
  const POSLOWIE = {
    karneol: { n: 'Ottokar Rabe', kraj: 'Cesarstwo Karneolu', krK: 'Karneol', op: 'Hrabia. Mówi wolno, bo za każde słowo odpowiada cesarz.', p: 'm' }, sarenta: { n: 'Lucrezia Vell', kraj: 'Republika Sarenty', krK: 'Sarenta', op: 'Bankierka. Uśmiecha się o stopę szerzej, niż płaci.', p: 'k' }, noordmark: { n: 'Eirik Szary', kraj: 'Księstwo Noordmark', krK: 'Noordmark', op: 'Admirał. Śpi na podłodze, żeby nie obrazić łóżka.', p: 'm' }
  }, PS = Object.keys(POSLOWIE);
  const ARTY = {
    przelecz: { n: 'Przełęcz Krucza', o: [['Zostaje nasza', [0, 0, 0], 0], ['Wspólna straż z Karneolem', [2, 0, -1], 1], ['Oddana Karneolowi', [4, -1, -2], 3]] }, port: { n: 'Port Zimny', o: [['Zostaje nasz', [0, 0, 0], 0], ['Wolny port dla wszystkich', [0, 2, 2], 1], ['Oddany Noordmarkowi', [-1, -2, 4], 3]] },
    wyspa: { n: 'Wyspa Solna', o: [['Zostaje nasza', [0, 0, 0], 0], ['Sól dzielona na trzy', [1, 1, 1], 1], ['W dzierżawie Sarenty', [-1, 4, -1], 2]] }, twierdza: { n: 'Twierdza Rogata', o: [['Stoi i patrzy', [0, 0, 0], 0], ['Bez dział', [2, 0, 1], 1], ['Zburzona', [4, 1, 2], 3]] },
    clo: { n: 'Cła', o: [['Po staremu', [0, 0, 0], 0], ['Niższe dla każdego', [1, 2, 1], 2], ['Zniesione dla Sarenty', [-2, 4, -2], 1]] }, przemarsz: { n: 'Przemarsz obcych wojsk', o: [['Zakazany', [0, 1, 1], 0], ['Za opłatą i bez bębnów', [2, -1, 0], 0], ['Wolny dla Karneolu', [4, -2, -3], 1]] },
    sojusz: { n: 'Sojusz', o: [['Z nikim', [0, 0, 0], 0], ['Z Karneolem', [3, -1, -3], 0], ['Z Noordmarkiem', [-3, 0, 4], 0]] }, dlug: { n: 'Dług wojenny', o: [['Nie pamiętamy', [-1, -2, 0], 0], ['Połowa', [1, 1, 0], 1], ['Cały z odsetkami', [2, 4, 1], 3]] },
    jency: { n: 'Jeńcy', o: [['Zostają do wiosny', [-1, 0, -1], 0], ['Wymiana jeden za jednego', [1, 0, 1], 0], ['Wracają wszyscy, z kocami', [2, 1, 3], 1]] }, zareczyny: { n: 'Zaręczyny dziecka', o: [['Dziecko zdecyduje samo', [0, 0, 0], 0], ['Z rodziną cesarza', [3, -2, -1], 1], ['Z domem Vell', [-2, 3, 0], 1]] },
    lowiska: { n: 'Łowiska', o: [['Śledzie są nasze', [0, 0, -1], 0], ['Co drugi połów', [0, 1, 2], 1], ['Oddane Noordmarkowi', [0, -1, 4], 2]] }, swiatynia: { n: 'Obca świątynia w stolicy', o: [['Nie', [0, 0, 0], 0], ['Kaplica za murami', [1, 0, 2], 0], ['Przy katedrze', [3, 0, 3], 2]] }
  };
  ROZ[7] = {
    zacznij(k) {
      const g = k.g; if (!g.lat) { g.lat = 12; naDworze(k).filter(i => OSOBY[i] && OSOBY[i].wiek + 12 >= 70 && i !== 'zefiryn' && i !== g.fl.slub.kto).slice(0, 4).forEach(i => { if (KG.szansa(k, 0.35) && naDworze(k).length > 11) { os(k, i).stan = 'grob'; os(k, i).urzad = null; g.fl.starosc = (g.fl.starosc || []).concat(i); kronika(k, `${im(k, i)}: śmierć we własnym łóżku. Na tym dworze to osiągnięcie.`); plotka(k, `Dzwony dla ${im(k, i, 1)}. Krzesło przy stole jeszcze ciepłe, a już trzy osoby pytały.`); } }); }
      const l = KG.tasuj(k, Object.keys(ARTY)), art = l.slice(0, 8).sort((a, b) => Object.keys(ARTY).indexOf(a) - Object.keys(ARTY).indexOf(b)).map(id => { const w = [0, 1, 2].map(() => KG.wybierz(k, [0.6, 1, 1, 1.25, 1.6])); return { id, o: ARTY[id].o.map(o => ({ s: o[1].map((x, e) => KG.ogr(Math.round(x * w[e]), -5, 6)), str: o[2] })) }; });
      const pos = {}, zn = {}, garn = {}, wrog = {}, mar = wUrzedzie(k, 'marszalek'), m = mar ? os(k, mar).at.miecz : 1, ob = g.fl.obietnice && g.fl.obietnice.zolnierze && !(g.fl.dotrz || {}).zolnierze ? 2 : 0; PS.forEach(e => { pos[e] = { prog: 0, cierp: P(k, STR.granica.cierpliwosc), podpis: 0, aneks: 0, wyj: 0, przy: [], brak: null }; zn[e] = {}; garn[e] = Math.max(0, 1 + m - ob); wrog[e] = P(k, STR.granica.wrog) + KG.rzut(k, 0, 2); });
      const mod = { karneol: 0, sarenta: 0, noordmark: 0 }, sl = g.fl.slub || {}; if (mod[sl.kraj] !== undefined) mod[sl.kraj] -= 2; if (g.fl.sojuszSlub) PS.forEach(e => { if (e !== g.fl.sojuszSlub) mod[e]++; }); const wyg = Object.keys(g.os).filter(i => g.os[i].stan === 'wygnanie').slice(0, 3); wyg.forEach(i => { const e = KG.wybierz(k, PS); pos[e].przy.push(i); mod[e]++; }); if (g.fl.pret && g.fl.pret.los === 'wygnanie') { const e = KG.wybierz(k, PS); pos[e].przy.push('floris!'); mod[e]++; }
      const r = g.r = { nr: 7, dzien: 1, dni: P(k, STR.granica.dni), ruchy: 2, art, tr: art.map(() => 0), zn, pos, garn, wrog, limit: P(k, STR.granica.strata), podsl: 0, wyn: null }; let naj = -99; const t0 = PS.map(e => 8 + mod[e]); traktaty(r, (s, str) => { if (str <= r.limit) naj = Math.max(naj, Math.min(...s.map((x, i) => x - t0[i]))); }); const prz = naj - P(k, STR.granica.luz); PS.forEach((e, i) => { pos[e].prog = Math.max(3, t0[i] + prz); pos[e].mod = mod[e]; });
      PS.forEach(e => { odkryj7(k, e, 2); }); plotka(k, 'Trzech posłów przyjechało tego samego dnia. Zamek ma dwie dobre komnaty.'); plotka(k, 'Posłowie zamówili to samo wino, żeby sprawdzić, komu podadzą pierwszemu.');
    },
    cele: k => { const r = k.g.r, p = PS.filter(e => r.pos[e].podpis).length, zle = PS.filter(e => !r.pos[e].podpis && r.garn[e] < r.wrog[e]), s = strata7(r); return [{ t: 'Podpisane traktaty', jest: p, cel: 2, ok: p >= 2 }, { t: `Strata królestwa (najwyżej ${r.limit})`, jest: s, cel: r.limit, tekst: `${s} z ${r.limit}`, ok: s <= r.limit, zle: s > r.limit, p: Math.min(1, s / r.limit) }, { t: 'Granice bez traktatu obsadzone wojskiem', jest: 3 - zle.length, cel: 3, ok: !zle.length }]; },
    bot(k) {
      const r = k.g.r; let straz = 0;
      while (!k.wynik && straz++ < 80) {
        const wolni = PS.filter(e => !r.pos[e].podpis && !r.pos[e].wyj), pod = PS.filter(e => r.pos[e].podpis); if (!wolni.length) { zakoncz7(k); break; } if (r.ruchy <= 0) { koniecDnia7(k); continue; }
        const zostRuch = (r.dni - r.dzien) * 2 + r.ruchy, nieobs = PS.filter(e => !r.pos[e].podpis), trz = e => Math.max(0, Math.ceil((r.wrog[e] - r.garn[e]) / 3)); if (pod.length >= 2 && nieobs.length === 1 && trz(nieobs[0]) >= zostRuch) { if (trz(nieobs[0]) === 0) { zakoncz7(k); break; } posterunki(k, nieobs[0]); continue; }
        const ocena = cele => { let b = null, bw = -1e9; traktaty(r, (s, str, tr) => { if (str > r.limit) return; let w = -str * 0.06; for (const e of pod) { const i = PS.indexOf(e); if (s[i] + r.pos[e].aneks * 3 < r.pos[e].prog) return; } for (const e of cele) { let x = -r.pos[e].prog + r.pos[e].aneks * 3; tr.forEach((j, a) => { if (r.zn[e][a]) x += r.art[a].o[j].s[PS.indexOf(e)]; else if (j) x -= 0.4; }); w += Math.min(x, 1.2) * (x < 0 ? 1.5 : 1); } if (w > bw) { bw = w; b = tr.slice(); } }); return b; };
        const marg = (e, tr) => { let x = r.pos[e].aneks * 3 - r.pos[e].prog, nz = 0; tr.forEach((j, a) => { if (r.zn[e][a]) x += r.art[a].o[j].s[PS.indexOf(e)]; else nz++; }); return { x, nz }; }; const nzn = e => r.art.length - Object.keys(r.zn[e]).length;
        let plan = ocena(wolni), kand = plan && wolni.every(e => marg(e, plan).x >= 0) ? wolni : null; if (plan && !kand && wolni.length >= 2 && pod.length < 2 && wolni.every(e => nzn(e) <= 2)) { let bp = null, bw = -99; for (let i = 0; i < wolni.length; i++) { const c = wolni.filter((_, j) => j !== i || wolni.length === 1), p = ocena(c); if (!p) continue; const w = Math.min(...c.map(e => marg(e, p).x)); if (w > bw) { bw = w; bp = { p, c }; } } if (bp) { plan = bp.p; kand = bp.c; } }
        if (plan && kand) { const gotowi = kand.filter(e => marg(e, plan).x >= 0 && marg(e, plan).nz <= 2).sort((a, b) => marg(a, plan).nz - marg(b, plan).nz); if (gotowi.length && (gotowi.length === kand.length || zostRuch <= 6)) { let ok1 = true; plan.forEach((j, a) => { r.tr[a] = j; }); ok1 = przedstaw(k, gotowi[0]).ok; if (ok1) continue; } const bl = kand.find(e => { const m = marg(e, plan); return m.x < 0 && m.x >= -3 && m.nz === 0 && !r.pos[e].aneks; }); if (bl && zostRuch <= 6 && aneks(k, bl).ok) continue; }
        const nx = (kand || wolni).concat(wolni).sort((a, b) => nzn(b) - nzn(a))[0]; if (nzn(nx) > 0) { const pie = wUrzedzie(k, 'pieczec'); if (!r.podsl && pie && os(k, pie).at.oko >= 4 && wolni.filter(e => nzn(e) > 0).length === 3 && podsluchaj7(k).ok) continue; if (wysluchaj7(k, nx).ok) continue; }
        if (pod.length >= 2 && nieobs[0] && trz(nieobs[0]) > 0) { posterunki(k, nieobs[0]); continue; } if (pod.length >= 2) { zakoncz7(k); break; } if (plan) { plan.forEach((j, a) => { r.tr[a] = j; }); const e = wolni.sort((a, b) => marg(b, plan).x - marg(a, plan).x)[0]; if (!r.pos[e].aneks && marg(e, plan).x < 0 && aneks(k, e).ok) continue; if (przedstaw(k, e).ok) continue; } koniecDnia7(k);
      }
      if (!k.wynik) zakoncz7(k);
    }
  };
  // wszystkie możliwe traktaty: f(zadowolenie [3], strata, wersje)
  function traktaty(r, f) { const n = r.art.length, tr = new Array(n).fill(0), s = [0, 0, 0]; const idz = (i, str) => { if (i === n) { f(s, str, tr); return; } r.art[i].o.forEach((o, j) => { tr[i] = j; s[0] += o.s[0]; s[1] += o.s[1]; s[2] += o.s[2]; idz(i + 1, str + o.str); s[0] -= o.s[0]; s[1] -= o.s[1]; s[2] -= o.s[2]; }); tr[i] = 0; }; idz(0, 0); }
  const strata7 = r => r.tr.reduce((s, j, i) => s + r.art[i].o[j].str, 0);
  const zadow = (r, e, tr) => (tr || r.tr).reduce((s, j, i) => s + r.art[i].o[j].s[PS.indexOf(e)], 0) + r.pos[e].aneks * 3;
  // co gracz widzi: suma znanych i liczba niewiadomych
  function widok7(k, e) { const r = k.g.r; let s = r.pos[e].aneks * 3, nz = 0; r.tr.forEach((j, i) => { if (r.zn[e][i]) s += r.art[i].o[j].s[PS.indexOf(e)]; else nz++; }); return { s, nz, prog: r.pos[e].prog }; }
  function odkryj7(k, e, ile) { const r = k.g.r, i = PS.indexOf(e), l = r.art.map((a, n) => n).filter(n => !r.zn[e][n]).sort((a, b) => Math.max(...r.art[b].o.map(o => Math.abs(o.s[i]))) - Math.max(...r.art[a].o.map(o => Math.abs(o.s[i])))).slice(0, ile); l.forEach(n => { r.zn[e][n] = 1; }); return l; }
  function ustaw7(k, i, j) { const r = k.g.r, a = r.art[i]; if (!a || !a.o[j]) return nie('Nie ma takiej wersji.'); const b = r.tr[i]; r.tr[i] = j; for (const e of PS) if (r.pos[e].podpis && zadow(r, e) < r.pos[e].prog) { r.tr[i] = b; return nie(`${POSLOWIE[e].n}: podpis już jest, a ta zmiana by go unieważniła.`); } return ok(`${ARTY[a.id].n}: ${ARTY[a.id].o[j][0].toLowerCase()}.`); }
  const wolny7 = (k, e) => { const r = k.g.r, p = r.pos[e]; return k.wynik ? 'Rokowania skończone.' : !p ? 'Nie ma takiego posła.' : p.wyj ? `${POSLOWIE[e].n} już wyjeżdża.` : p.podpis ? 'Ten podpis już jest.' : r.ruchy <= 0 ? 'Na dziś koniec rozmów.' : null; };
  function wysluchaj7(k, e) { const r = k.g.r, b = wolny7(k, e); if (b) return nie(b); const l = odkryj7(k, e, 2); if (!l.length) return nie('Ten poseł powiedział już wszystko.'); r.ruchy--; return ok(`${POSLOWIE[e].n} mówi o: ${lista(l.map(n => ARTY[r.art[n].id].n))}.`, { odkryte: l }); }
  function podsluchaj7(k) { const r = k.g.r, s = wUrzedzie(k, 'pieczec'); if (k.wynik) return nie('Rokowania skończone.'); if (r.ruchy <= 0) return nie('Na dziś koniec rozmów.'); if (r.podsl) return nie('Dziś paź już był pod stołem.'); if (!s) return nie('Nie ma Strażnika Pieczęci.'); const l = PS.filter(e => !r.pos[e].wyj && odkryj7(k, e, 1).length); if (!l.length) return nie('Nie ma już czego podsłuchać.'); r.ruchy--; r.podsl = 1; if (os(k, s).at.oko < 4) { const w = PS.filter(e => !r.pos[e].podpis && !r.pos[e].wyj); if (w.length && KG.szansa(k, 0.5)) { const e = KG.wybierz(k, w); r.pos[e].cierp--; if (r.pos[e].cierp <= 0) wyjezdza(k, e); return ok(`${im(k, s)} kicha pod stołem. ${POSLOWIE[e].n} traci cierpliwość.`); } } return ok(`${im(k, s)} wraca z kolacji posłów z trzema notatkami i kością.`); }
  function wyjezdza(k, e) { const r = k.g.r; r.pos[e].wyj = 1; r.wrog[e] += 1; plotka(k, `${POSLOWIE[e].n} każe siodłać konie. ${POSLOWIE[e].krK} zbiera wojsko.`); }
  function przedstaw(k, e) {
    const r = k.g.r, b = wolny7(k, e), p = r.pos[e]; if (b) return nie(b); if (strata7(r) > r.limit) return nie(`Rada nie przybije pieczęci: strata ${strata7(r)}, najwyżej ${r.limit}.`); r.ruchy--; const z = zadow(r, e); r.art.forEach((a, i) => { if (r.tr[i] && a.o[r.tr[i]].s[PS.indexOf(e)] <= -2) r.zn[e][i] = 1; });
    if (z >= p.prog) { p.podpis = 1; r.art.forEach((a, i) => { r.zn[e][i] = 1; }); plotka(k, `${POSLOWIE[e].n} podpisuje. Pióro zabiera na pamiątkę.`); return ok(`${POSLOWIE[e].n} podpisuje.`, { podpis: 1 }); } p.cierp--; p.brak = p.prog - z; const nie1 = r.art.map((a, i) => i).sort((x, y) => r.art[x].o[r.tr[x]].s[PS.indexOf(e)] - r.art[y].o[r.tr[y]].s[PS.indexOf(e)])[0]; r.zn[e][nie1] = 1; if (p.cierp <= 0) { wyjezdza(k, e); return ok(`${POSLOWIE[e].n} odkłada pióro i wychodzi. Rokowania z tym posłem skończone.`, { zle: 1 }); }
    return ok(`${POSLOWIE[e].n} odkłada pióro. Brakuje ${p.brak}. Najgorszy punkt: ${ARTY[r.art[nie1].id].n}.`, { zle: 1 });
  }
  function aneks(k, e) { const r = k.g.r, b = wolny7(k, e); if (b) return nie(b); if (r.pos[e].aneks) return nie('Drugiego tajnego aneksu poseł już nie ukryje.'); r.ruchy--; r.pos[e].aneks = 1; plotka(k, `Ktoś w nocy zamówił atrament, którego nie widać. ${POSLOWIE[e].n} od rana jest w dobrym humorze.`); return ok(`Tajny aneks dla: ${POSLOWIE[e].kraj}. Zadowolenie +3.`); }
  function posterunki(k, e) { const r = k.g.r; if (k.wynik) return nie('Rokowania skończone.'); if (r.ruchy <= 0) return nie('Na dziś koniec rozmów.'); if (r.pos[e].podpis) return nie('Tu pilnuje już traktat.'); r.ruchy--; r.garn[e] += 3; return ok(`Wojsko na granicy: ${POSLOWIE[e].krK} ${r.garn[e]} przeciw ${r.wrog[e]}.`); }
  function koniecDnia7(k) { const r = k.g.r; if (k.wynik) return nie('Rokowania skończone.'); if (r.dzien >= r.dni) return zakoncz7(k); r.dzien++; r.ruchy = 2; r.podsl = 0; if (KG.szansa(k, 0.4)) plotka(k, KG.wybierz(k, PLOTKI)); return ok(`Dzień ${r.dzien}.`); }
  function zakoncz7(k) {
    const g = k.g, r = g.r; if (k.wynik) return nie('Rokowania skończone.'); let wpadka = null; PS.filter(e => r.pos[e].aneks && r.pos[e].podpis).forEach(e => { if (!wpadka && KG.szansa(k, 0.3)) { const w = PS.filter(x => x !== e && r.pos[x].podpis); if (w.length) { wpadka = KG.wybierz(k, w); r.pos[wpadka].podpis = 0; g.fl.wpadka = 1; } } });
    const pod = PS.filter(e => r.pos[e].podpis), bez = PS.filter(e => !r.pos[e].podpis), padly = bez.filter(e => r.garn[e] < r.wrog[e]), s = strata7(r); g.fl.granica = { pod, s, padly, aneksy: PS.filter(e => r.pos[e].aneks).length, tr: r.art.map((a, i) => [a.id, r.tr[i]]) }; const wp = wpadka ? `Tajny aneks wyszedł na jaw przy śniadaniu. ${POSLOWIE[wpadka].n} przekreśla swój podpis. ` : '';
    if (pod.length < 2) { KG.porazka(k, `${wp}Podpisów: ${pod.length}. Posłowie wyjechali trzema drogami. Tymi samymi drogami wraca wojsko.`); return ok(''); } if (padly.length) { KG.porazka(k, `${wp}${POSLOWIE[padly[0]].krK} przekracza granicę: ${r.wrog[padly[0]]} przeciw ${r.garn[padly[0]]}. Dwa traktaty leżą na biurku i niczego nie zatrzymują.`); return ok(''); }
    const m = pod.length === 3 ? (s <= r.limit - 1 ? 3 : 2) : s <= r.limit - 3 ? 2 : 1; ocen(k, m - 1 + (pod.length === 3 ? 0.5 : 0) - (wpadka ? 1 : 0)); kronika(k, `Traktat podpisali: ${lista(pod.map(e => POSLOWIE[e].krK))}. ${pod.length < 3 ? 'Na jednej granicy stoi wojsko i gra w karty.' : 'Wojsko odesłano na żniwa.'}`); KG.wygrana(k, m, `${wp}Podpisów: ${pod.length}. ${pod.length === 3 ? 'Posłowie wyjechali tą samą drogą i kłócili się dopiero za bramą.' : `${POSLOWIE[bez[0]].krK} patrzy zza rzeki i liczy nasze ogniska. Ognisk jest dwa razy więcej niż żołnierzy.`}`); return ok('');
  }

  // ==========================================================================================================================================================
  //  8. SĄD HISTORII – ostatnie tygodnie: następca, testament i siedem stron kroniki o tym, co się naprawdę wydarzyło.
  //  r = { tydz, tyg, ruchy, chory [tygodnie z jednym ruchem], el [ids], ceni { id: cecha }, sl { id: 1 (wysłuchany) }, nast [{ typ, id, nr, n, at, c }], wyb, rzeczy [ids], zap { rzecz: id }, str { nr: { ton, kto, b, w } }, celG, celS }
  // ==========================================================================================================================================================
  const RZECZY = {
    laska: { n: 'Laska marszałkowska', typ: 'urzad', t: 'urząd do końca życia' }, klucz: { n: 'Klucz do skarbca', typ: 'urzad', t: 'urząd i jedna kopia' }, jezioro: { n: 'Zamek nad jeziorem', typ: 'ziemia', t: 'trzydzieści okien, jedno się otwiera' }, winnica: { n: 'Królewska winnica', typ: 'ziemia', t: 'rocznik wojenny, kwaśny' }, szkatula: { n: 'Szkatuła klejnotów', typ: 'zloto', t: 'tym razem prawdziwych' }, weksle: { n: 'Paczka weksli', typ: 'zloto', t: 'cudze długi, własny spokój' },
    miecz: { n: 'Miecz koronacyjny', typ: 'honor', t: 'ciężki, tępy, najważniejszy' }, pomnik: { n: 'Pomnik na placu', typ: 'honor', t: 'z koniem albo bez' }, dom: { n: 'Dom z ogrodem', typ: 'spokoj', t: 'daleko od dworu, blisko pszczół' }, zwolnienie: { n: 'List zwalniający ze dworu', typ: 'spokoj', t: 'jedyny taki w historii' }, biblioteka: { n: 'Królewska biblioteka', typ: 'wiedza', t: 'osiemset ksiąg i mysz' }, mapy: { n: 'Mapy zza morza', typ: 'wiedza', t: 'na jednej jest smok, na drugiej cło' }
  };
  const TONY = { prawda: { n: 'Prawda', op: 'tak jak było' }, ozdoba: { n: 'Upiększenie', op: '+2, ale to kłamstwo' }, winny: { n: 'Cudza wina', op: '+3, ta osoba −4 zaufania' } };
  const STRONY = ['', 'Uczta koronacyjna', 'Rada', 'Zima', 'Spisek', 'Wiec', 'Dom', 'Granica'], PROG8 = 3;
  ROZ[8] = {
    zacznij(k) {
      const g = k.g; g.lat = 27; g.dzieci.forEach(d => { for (let n = 0; n < 2; n++) { const l = ATR.filter(a => d.at[a] < d.tal[a]); if (l.length) d.at[KG.wybierz(k, l)]++; } });
      const wag = i => (dane(k, i).glowa ? 5 : 0) + (os(k, i).urzad ? 3 : 0) + (i === (g.fl.slub || {}).kto ? 9 : 0) + (i === 'zefiryn' ? 4 : 0), el = KG.tasuj(k, naDworze(k)).sort((a, b) => wag(b) - wag(a)).slice(0, 12), ceni = {}; el.forEach(i => { const l = ATR.slice().sort((a, b) => os(k, i).at[b] - os(k, i).at[a]); ceni[i] = KG.wybierz(k, [l[0], l[0], l[1]]); });
      const nast = g.dzieci.map((d, i) => ({ typ: 'dziecko', nr: i, n: d.f[0], at: d.at, c: d.c })); if (os(k, 'floris') && os(k, 'floris').stan === 'dwor') nast.push({ typ: 'floris', id: 'floris', n: 'Floris', at: os(k, 'floris').at, c: [] }); const dw = el.filter(i => OSOBY[i] && i !== (g.fl.slub || {}).kto && OSOBY[i].wiek < 45).sort((a, b) => suma3(os(k, b).at) + os(k, b).z * 0.4 - suma3(os(k, a).at) - os(k, a).z * 0.4)[0]; if (dw) nast.push({ typ: 'dwor', id: dw, n: im(k, dw), at: os(k, dw).at, c: [] }); nast.push({ typ: 'rada', n: 'Rada bez korony', at: null, c: [] });
      const tyg = P(k, STR.sad.tygodnie), chory = KG.tasuj(k, Array.from({ length: tyg - 2 }, (_, i) => i + 2)).slice(0, 2); g.r = { nr: 8, tydz: 1, tyg, ruchy: 2, chory, el, ceni, sl: {}, nast, wyb: 0, rzeczy: KG.tasuj(k, Object.keys(RZECZY)).slice(0, 8), zap: {}, str: {}, celG: Math.round(el.length * P(k, STR.sad.glosy)), celS: P(k, STR.sad.punkty), wyn: null };
      plotka(k, 'Medyczka mówi, że zostało kilka tygodni. Dwór udaje, że kaszle z sympatii.'); plotka(k, 'Zefiryn zaostrzył trzy pióra. Jedno odłożył na później.');
    },
    cele: k => { const r = k.g.r, g = glosy8(k, !k.wynik).length, s = punkty8(k); return [{ t: 'Głosy za następstwem', jest: g, cel: r.celG, ok: g >= r.celG }, { t: 'Wyrok kroniki', jest: s.suma, cel: r.celS, ok: s.suma >= r.celS && Object.keys(r.str).length >= 7, tekst: `${KG.znak(s.suma)} z +${r.celS}, strony: ${Object.keys(r.str).length} z 7`, p: KG.ogr(s.suma / r.celS, 0, 1) }]; },
    bot(k) {
      const g = k.g, r = g.r, rozdaj = () => { r.zap = {}; for (const x of r.rzeczy) { let b = null, bw = 0; for (const i of r.el) { if (Object.values(r.zap).includes(i)) continue; const p = poparcie(k, i, r.wyb, true).suma; r.zap[x] = i; const q = poparcie(k, i, r.wyb, true).suma, w = p < PROG8 && q >= PROG8 ? 5 - (q - p) * 0.1 : p < PROG8 ? 0.3 + q * 0.05 : 0.01; delete r.zap[x]; if (w > bw) { bw = w; b = i; } } if (b) r.zap[x] = b; } };
      const plan = () => { let nb = 0, nw = -1; r.nast.forEach((_, h) => { r.wyb = h; rozdaj(); const w = glosy8(k, true).length + r.el.reduce((s, i) => s + Math.min(0, poparcie(k, i, h, true).suma - PROG8), 0) * 0.05 + (r.nast[h].typ === 'dziecko' ? 0.6 : 0); if (w > nw) { nw = w; nb = h; } }); r.wyb = nb; rozdaj(); };
      let straz = 0; while (!k.wynik && straz++ < 80) {
        plan(); if (r.ruchy <= 0) { koniecTygodnia8(k); continue; } const zostR = (r.tyg - r.tydz) * 2 + r.ruchy - r.chory.filter(t => t > r.tydz).length, stron = [1, 2, 3, 4, 5, 6, 7].filter(n => !r.str[n]), gl = glosy8(k, true).length;
        if (stron.length && (zostR <= stron.length + 1 || gl >= r.celG + 1)) { const n = stron.sort((a, b) => bazaStrony(k, a) - bazaStrony(k, b))[0], b = bazaStrony(k, n), dzis = punkty8(k), prz = dzis.suma + stron.reduce((s, x) => s + bazaStrony(k, x), 0); if (prz < r.celS + 1 && dzis.klam < limKlam(k) && b < 2 && strona(k, n, 'ozdoba').ok) continue; if (prz < r.celS && b < 1) { const kto = naDworze(k).filter(i => i !== 'zefiryn' && i !== (g.fl.slub || {}).kto).sort((a, c) => (r.el.includes(a) ? poparcie(k, a, r.wyb, true).suma + 6 : 0) - (r.el.includes(c) ? poparcie(k, c, r.wyb, true).suma + 6 : 0))[0]; if (kto && strona(k, n, 'winny', kto).ok) continue; } strona(k, n, 'prawda'); continue; }
        const bl = r.el.filter(i => poparcie(k, i, r.wyb, true).suma < PROG8).sort((a, b) => poparcie(k, b, r.wyb, true).suma - poparcie(k, a, r.wyb, true).suma), pr = bl.find(i => !r.sl[i]), ur = bl.find(i => najgorsze(k, i)), ob = Object.keys(g.fl.obietnice || {}).find(x => !(g.fl.dotrz || {})[x]);
        const wu = ur ? -najgorsze(k, ur).w * (ma(k, ur, 'dumny') ? 2 : 1) : 0; if (ur && wu >= 3 && przepros(k, ur).ok) continue; if (pr && wysluchaj8(k, pr).ok) continue; if (ob && g.skarb >= 15 && dotrzymaj(k, ob).ok) continue; if (ur && przepros(k, ur).ok) continue; if (stron.length) { strona(k, stron[0], 'prawda'); continue; } koniecTygodnia8(k);
      }
      if (!k.wynik) oglos(k);
    }
  };
  const bazaStrony = (k, n) => { const g = k.g, b = g.fl['o' + n] === undefined ? -1 : g.fl['o' + n]; if (n === 5) { const o = Object.keys(g.fl.obietnice || {}), d = g.fl.dotrz || {}; return KG.ogr(b - (o.filter(x => !d[x]).length ? 1 : 0), -2, 2); } return b; };
  const limKlam = k => { const z = os(k, 'zefiryn'); return z.stan !== 'dwor' ? 2 : z.z >= 4 ? 3 : z.z >= 0 ? 2 : 1; };
  function punkty8(k) { const r = k.g.r, l = Object.values(r.str), klam = l.filter(x => x.ton === 'ozdoba').length, za = klam > limKlam(k); let s = 0; for (const n in r.str) { const x = r.str[n], b = bazaStrony(k, +n); s += x.ton === 'prawda' ? b : x.ton === 'winny' ? Math.min(3, b + 3) : za ? b - 1 : Math.min(3, b + 2); } return { suma: s, klam, za }; }
  // czy ta osoba poprze wybranego następcę; wiedza = tylko to, co wiadomo
  function poparcie(k, i, h, wiedza) {
    const g = k.g, r = g.r, o = os(k, i), H = r.nast[h === undefined ? r.wyb : h], l = [], d = (t, w) => { if (w) l.push({ t, w }); }; d('Zaufanie do korony', Math.round(o.z / 2)); const D = dane(k, i), sl = g.fl.slub || {};
    if (H.at) { const c = r.ceni[i]; if (!wiedza || r.sl[i]) d(`Ceni: ${ATRN[c]} (${H.at[c]})`, H.at[c] >= 4 ? 2 : H.at[c] === 3 ? 1 : -1); } for (const c of H.c || []) d(`Następca: ${cechaH(k, H, c)}`, ['chciwy', 'msciwy', 'leniwy'].includes(c) ? -1 : ['uczciwy', 'odwazny', 'wierny', 'lagodny'].includes(c) ? 1 : 0);
    if (H.typ === 'dziecko') { if (i === sl.kto) d('Własne dziecko', 3); } if (H.typ === 'floris') { d(g.fl.brat ? 'Uznany brat korony' : 'Aktor na tronie', g.fl.brat ? 1 : -2); if (i === 'floris') d('Własna korona', 5); } if (H.typ === 'dwor') { if (i === H.id) d('Własna korona', 5); else { if (D.rod === dane(k, H.id).rod && R5.includes(D.rod)) d('Ten sam ród', 3); else if (dane(k, i).glowa) d('Nie z naszego rodu', -1); const x = rel(k, i, H.id); if (!wiedza || znaRel(k, i, H.id)) d(RELN[x], x); } }
    if (H.typ === 'rada') d(D.glowa ? 'Głowa rodu dostaje miejsce' : o.urzad ? 'Urząd zyskuje znaczenie' : 'Kto będzie rządził?', D.glowa ? 2 : o.urzad ? 1 : -1);
    for (const x in r.zap) { const kto = r.zap[x]; if (kto === i) { const R = RZECZY[x], zna = !wiedza || o.za; d(R.n, zna ? (o.amb === R.typ ? 4 : 1) : 1); } else if (rel(k, i, kto) === -2 && (!wiedza || znaRel(k, i, kto))) d(`${im(k, kto)} dostaje spadek`, -1); } const suma = l.reduce((s, x) => s + x.w, 0); return { suma, l, za: suma >= PROG8 };
  }
  const cechaH = (k, H, c) => { const p = H.typ === 'dziecko' ? k.g.dzieci[H.nr].p : 'm'; return CECHY[c][p === 'k' ? 1 : 0]; };
  const glosy8 = (k, wiedza) => k.g.r.el.filter(i => poparcie(k, i, undefined, wiedza).za);
  const najgorsze = (k, i) => { const l = os(k, i).pam.filter(p => p.w < 0).sort((a, b) => a.w - b.w); return l[0] || null; };
  const ruch8 = k => (k.wynik ? 'Rozdział skończony.' : k.g.r.ruchy <= 0 ? 'Na ten tydzień nie ma już sił.' : null);
  function wybierz8(k, h) { const r = k.g.r; if (!r.nast[h]) return nie('Nie ma takiej osoby.'); r.wyb = +h; return ok(`Następstwo: ${r.nast[h].n}.`); }
  function zapisz8(k, x, i) { const r = k.g.r; if (!r.rzeczy.includes(x)) return nie('Tego nie ma w testamencie.'); if (!i) { delete r.zap[x]; return ok('Wraca do testamentu.'); } if (!r.el.includes(i)) return nie('Ta osoba nie głosuje.'); const stara = Object.keys(r.zap).find(y => y !== x && r.zap[y] === i); if (stara) delete r.zap[stara]; r.zap[x] = i; return ok(`${RZECZY[x].n}: ${im(k, i)}.`); }
  function wysluchaj8(k, i) { const r = k.g.r, b = ruch8(k); if (b) return nie(b); if (!r.el.includes(i)) return nie('Ta osoba nie głosuje.'); if (r.sl[i]) return nie('Ta rozmowa już była.'); r.ruchy--; r.sl[i] = 1; poznaj(k, i); return ok(`${im(k, i)}: „Następca? Byle miał ${ { miecz: 'odwagę', liczby: 'głowę do rachunków', slowo: 'język na właściwym miejscu', oko: 'oczy otwarte', serce: 'serce' }[r.ceni[i]] }.” Poza tym ${AMB[os(k, i).amb]}.`, { zm: wplyw(k, i, 1, 'Rozmowa u schyłku panowania', true) }); }
  function przepros(k, i) { const b = ruch8(k), p = najgorsze(k, i); if (b) return nie(b); if (!p) return nie('Ta osoba nie pamięta niczego złego. Lepiej nie przypominać.'); k.g.r.ruchy--; const o = os(k, i); o.pam.splice(o.pam.indexOf(p), 1); const w = -p.w * (ma(k, i, 'dumny') ? 2 : 1); o.z = KG.ogr(o.z + w, -10, 10); return ok(`${im(k, i)} wybacza: „${p.t}”.`, { zm: [[i, w]] }); }
  function dotrzymaj(k, x) { const g = k.g, b = ruch8(k); if (b) return nie(b); if (!(g.fl.obietnice || {})[x]) return nie('Tego nikt nie obiecał.'); g.fl.dotrz = g.fl.dotrz || {}; if (g.fl.dotrz[x]) return nie('Ta obietnica jest już spełniona.'); if (g.skarb < 15) return nie('Potrzeba 15 talarów.'); g.r.ruchy--; zmSkarb(k, -15); g.fl.dotrz[x] = 1; const zm = []; if (R5.includes(x)) zRodu(k, x).forEach(i => { zapamietaj(k, i, 2, 'Obietnica z wiecu dotrzymana'); zm.push([i, 2]); }); else { zmLud(k, 1); naDworze(k).filter(i => dane(k, i).rod === 'dwor').forEach(i => { zapamietaj(k, i, 1, 'Obietnica z wiecu dotrzymana'); zm.push([i, 1]); }); } return ok(`${GRUPY[x].n}: ${OBIET[x]}. Dotrzymane, z opóźnieniem.`, { zm }); }
  function ulaskaw(k, i) { const g = k.g, b = ruch8(k), o = os(k, i); if (b) return nie(b); if (!o || !['wiezienie', 'wygnanie'].includes(o.stan)) return nie('Tej osoby nie trzeba ułaskawiać.'); g.r.ruchy--; const bylo = o.stan; o.stan = 'dwor'; o.z = Math.max(1, o.z); g.fl.laski = (g.fl.laski || []).concat(i); const zm = zRodu(k, dane(k, i).rod).filter(x => x !== i && R5.includes(dane(k, i).rod)).map(x => { zapamietaj(k, x, 3, `Ułaskawienie: ${im(k, i)}`); return [x, 3]; }); return ok(`${im(k, i)} wraca${bylo === 'wiezienie' ? ' z lochu. Mruży oczy' : ' zza granicy. Płaszcz ma obcy'}.`, { zm }); }
  function strona(k, n, ton, kto) {
    const r = k.g.r, b = ruch8(k); if (b) return nie(b); if (!STRONY[n] || !n) return nie('Nie ma takiej strony.'); if (r.str[n]) return nie('Ta strona jest już zapisana.'); if (!TONY[ton]) return nie('Wybierz ton.'); if (ton === 'winny' && (!os(k, kto) || os(k, kto).stan !== 'dwor')) return nie('Wskaż osobę z dworu.'); r.ruchy--; let zm = []; const bz = bazaStrony(k, n);
    if (ton === 'winny') { zm = wplyw(k, kto, -4, `Kronika zrzuca winę: ${STRONY[n]}`); } if (ton === 'prawda' && bz < 0) for (const i of naDworze(k)) if (os(k, i).pam.some(p => p.r === n && p.w < 0)) { zapamietaj(k, i, 1, `Prawda w kronice: ${STRONY[n]}`); zm.push([i, 1]); } if (ton === 'prawda' && os(k, 'zefiryn').stan === 'dwor' && bz < 0) { zapamietaj(k, 'zefiryn', 1, 'Prawda pod pióro'); zm.push(['zefiryn', 1]); }
    r.str[n] = { ton, kto: kto || null }; return ok(`Strona „${STRONY[n]}”: ${TONY[ton].n.toLowerCase()}.`, { zm });
  }
  function koniecTygodnia8(k) { const r = k.g.r; if (k.wynik) return nie('Rozdział skończony.'); if (r.tydz >= r.tyg) return oglos(k); r.tydz++; r.ruchy = r.chory.includes(r.tydz) ? 1 : 2; if (KG.szansa(k, 0.4)) plotka(k, KG.wybierz(k, PLOTKI)); return ok(r.ruchy === 1 ? `Tydzień ${r.tydz}. Gorączka. Siły starczy na jedną rzecz.` : `Tydzień ${r.tydz}.`); }
  function oglos(k) {
    const g = k.g, r = g.r; if (k.wynik) return nie('Testament już odczytano.'); const gl = glosy8(k), p = punkty8(k), H = r.nast[r.wyb], stron = Object.keys(r.str).length, suma = p.suma - (7 - stron) * 1; g.fl.kon = { typ: H.typ, id: H.id || null, nr: H.nr === undefined ? null : H.nr, n: H.n, gl: gl.length, el: r.el.length, suma, klam: p.klam, za: p.za ? 1 : 0, zap: Object.assign({}, r.zap), stron };
    if (gl.length < r.celG) { KG.porazka(k, `Za następstwem (${H.n}) głosuje ${gl.length} z ${r.el.length}, potrzeba ${r.celG}. Testament odczytano dwa razy. Za drugim razem przez zamknięte drzwi, bo w środku już się bito.`); return ok(''); } if (suma < r.celS) { KG.porazka(k, `Wyrok kroniki: ${KG.znak(suma)}, potrzeba +${r.celS}.${stron < 7 ? ` Puste strony: ${7 - stron}. Puste strony wypełnia ktoś inny.` : ''} Następne pokolenie uczy się o tym panowaniu z przypisu.`); return ok(''); }
    const m = gl.length >= r.celG + 3 && suma >= r.celS + 2 ? 3 : gl.length >= r.celG + 1 && suma >= r.celS + 1 ? 2 : 1; KG.wygrana(k, m, `Za następstwem: ${gl.length} z ${r.el.length} głosów. Wyrok kroniki: ${KG.znak(suma)}. ${ { dziecko: `Koronę bierze ${H.n}. Jest za duża, ale tak było zawsze.`, floris: 'Koronę bierze Floris. Na monetach nie trzeba zmieniać portretu.', dwor: `Koronę bierze ${H.n}. Pierwszy raz od stu lat ktoś dostał ją za pracę.`, rada: 'Korona idzie do gabloty. Rządzić będzie rada, a gablotę będzie odkurzać błaźnica.' }[H.typ]}`); return ok('');
  }
  // przydomek z całego panowania, bez rodzaju gramatycznego
  function przydomek(k) { const f = k.g.fl, wyr = f.spisek ? Object.values(f.spisek.wyr) : [], sz = wyr.filter(x => x === 'stryczek').length, K = f.kon || {}; if (sz >= 3) return 'Krwawy Czwartek'; if (K.za) return 'Piękna Bajka'; if (f.klamstwo) return 'Dwie Kołyski'; if (f.groby !== undefined && f.groby <= 8) return 'Zima Bez Grobów'; if ((f.sila || 0) >= 3) return 'Otwarte Spichlerze'; if (f.granica && f.granica.pod.length === 3) return 'Trzy Podpisy'; if (wyr.length && wyr.every(x => x === 'laska')) return 'Miękka Pieczęć'; if (f.brat) return 'Druga Kołyska'; return sz ? 'Równa Miara' : 'Spokojny Stół'; }
  function epilog(k) {
    const g = k.g, f = g.fl, K = f.kon || { typ: 'dziecko', n: g.dzieci[0] ? g.dzieci[0].f[0] : 'najstarsze dziecko', gl: 0, suma: 0, klam: 0 }, w = [], sp = f.spisek || { win: [], wyr: {} }, wg = x => sp.win.filter(i => sp.wyr[i] === x && !(f.laski || []).includes(i)).map(i => im(k, i));
    w.push(`W kronice to panowanie nosi nazwę „${przydomek(k)}”.`);
    if (K.typ === 'dziecko') { const d = g.dzieci[K.nr || 0]; w.push(`${K.n} siada na tronie${d && d.c.length ? ` i jest ${lista(d.c.map(c => CECHY[c][d.p === 'k' ? 1 : 0]))}, dokładnie jak nauczyciele` : ''}.`); if (g.dzieci.length > 1) w.push(f.klotnieDzieci >= 2 ? 'Rodzeństwo nadal ma swoją połowę papierowej korony i mówi o niej na każdej uczcie.' : 'Rodzeństwo pisze listy i czasem nawet na nie odpowiada.'); } if (K.typ === 'floris') w.push(f.brat ? 'Floris kazał postawić w katedrze drugą kołyskę. Pustą. Ludzie przynoszą do niej gruszki.' : 'Aktor okazał się znośnym królem. Umarł dopiero w piątym akcie.'); if (K.typ === 'dwor') { w.push(`${im(k, K.id)} zaczyna nową dynastię i starą sprzeczkę: ${RODY[dane(k, K.id).rod].n === 'bez rodu' ? 'dwór pyta, jaki ma być herb' : `cztery rody liczą, ile urzędów ma teraz ród ${RODY[dane(k, K.id).rod].n}`}.`); } if (K.typ === 'rada') w.push('Rada bez korony przetrwała trzydzieści jeden lat. Nikt się tego nie spodziewał, najmniej rada.');
    if (f.slub && f.slub.kto && os(k, f.slub.kto)) w.push(os(k, f.slub.kto).z >= 5 ? `${im(k, f.slub.kto)} mieszka nad jeziorem i co rok w dniu ślubu zamawia tort. Zjada go w towarzystwie.` : `${im(k, f.slub.kto)} mówi o tym małżeństwie krótko: „było długie”.`);
    const s1 = wg('stryczek'), s2 = wg('wygnanie'), s3 = wg('wiezienie'), s4 = wg('laska'); if (s1.length) w.push(`Pod szafotem co roku ktoś zostawia kwiaty: ${lista(s1)}. Straż ma rozkaz nie patrzeć.`); if (s2.length) w.push(`Za granicą powstają wspomnienia. Autorzy: ${lista(s2)}. Rację przyznają ci dopiero na ostatniej stronie, drobnym drukiem.`); if (s3.length) w.push(`Loch otwarto dopiero teraz: ${lista(s3)}. Pierwsze pytanie brzmiało: kto wygrał?`); if (s4.length) w.push(`Na pogrzebie najdłużej ${s4.length > 1 ? 'stoją' : 'stoi'} ${lista(s4)}. ${s4.length > 1 ? 'Pamiętają' : 'Pamięta'} łaskę, kiedy wszyscy czekali na szafot.`); if ((f.laski || []).length) w.push(`Ułaskawieni w ostatnich tygodniach: ${lista(f.laski.map(i => im(k, i)))}. Ich rodziny przysłały wieniec bez wstęgi, za to dwa.`);
    if (f.pret && f.pret.los && K.typ !== 'floris') w.push({ dwor: 'Floris siedzi na dworze i na życzenie dzieci udaje portret.', wygnanie: 'Floris gra w obcym porcie w sztuce o królu, którego nikt nie poznał.', wiezienie: 'Klucz do wieży ktoś zdjął z gwoździa. Wieża jest pusta, a woda pod nią głęboka.', stryczek: 'O Florisie śpiewa się na targu. Zwrotek przybywa.' }[f.pret.los]); if (f.klamstwo) w.push('W klasztorze odnaleziono wydartą stronę. Zdanie jest krótkie: „dwoje dzieci, oboje zdrowe”.');
    if (f.granica) w.push(f.granica.pod.length === 3 ? 'Trzy traktaty wiszą w jednej ramie. Posłowie sprawdzają co rok, czy wiszą równo.' : `Granica bez traktatu: ${lista(PS.filter(e => !f.granica.pod.includes(e)).map(e => POSLOWIE[e].krK))}. Przemytnicy bardzo to chwalą.`); const ob = Object.keys(f.obietnice || {}).filter(x => !(f.dotrz || {})[x]); if (ob.length) w.push(`Niespełnione obietnice z wiecu: ${lista(ob.map(x => OBIET[x]))}. Trzy osoby nadal mają zapisaną datę.`); if (f.groby !== undefined) w.push(f.groby <= 15 ? 'W Trzech Młynach dzieci dostają imiona po worku ziarna. To się nie przyjęło, ale było miłe.' : `Na wzgórzu za Dolnym Miastem: ${f.groby} ${KG.odmiana(f.groby, 'drewniany znak', 'drewniane znaki', 'drewnianych znaków')} z tamtej zimy. Ktoś je co roku maluje.`);
    const z = os(k, 'zefiryn'); w.push(z && z.stan === 'dwor' ? (z.z >= 3 ? 'Zefiryn postawił na końcu kropkę i pierwszy raz w życiu nie poprawił jej na przecinek.' : 'Na ostatniej stronie Zefiryn zostawił kleks. Podobno przypadkiem, podobno w kształcie korony.') : 'Ostatnią stronę pisze ktoś, kto nie znał nikogo z tych ludzi. Dlatego jest taka krótka.'); return w.join(' ');
  }

  // ---- Kontrola stanu do testów ----------------------------------------------------------------------------------------------------------------------------------------
  function kontrola(k) {
    const g = k.g, r = g.r; for (const i in g.os) { const o = g.os[i]; if (o.z < -10 || o.z > 10) return `zaufanie ${i}: ${o.z}`; if (!['dwor', 'wygnanie', 'wiezienie', 'grob'].includes(o.stan)) return `stan ${i}`; if (ATR.some(a => !(o.at[a] >= 1 && o.at[a] <= 5))) return `cechy ${i}`; } if (g.skarb < 0) return 'skarbiec poniżej zera';
    if (r.nr === 1 && new Set(r.stol).size !== 12) return 'dwie osoby na jednym krześle'; if (r.nr === 3 && r.spichlerz < 0) return 'ujemny spichlerz'; if (r.nr === 4 && r.faza === 'sledztwo' && !zgodne(k).some(z => z.every(i => r.win.includes(i)))) return 'dowody przeczą prawdzie'; if (r.nr === 7 && PS.some(e => r.pos[e].podpis && zadow(r, e) < r.pos[e].prog)) return 'podpis bez zadowolenia'; return null;
  }

  KG.gra(ID, {
    nowa, zacznij(k) { uzupelnij(k); ROZ[k.nr].zacznij(k); }, cele: k => ROZ[k.nr].cele(k), epilog, bot: k => ROZ[k.nr].bot(k), kontrola,
    // słowniki
    ATR, ATRN, ATRO, RODY, R5, CECHY, URZEDY, URZ, AMB, OSOBY, SEKRETY, RELN, ZYCZENIA, DANIA, MIEJSCA, MJ, DROGI, POGODY, POJ, KUP, NOCNE, WYROKI, GRUPY, GR, TEMATY, TM, OBIET, LOSY, KAND, KRAJE, WARUNKI, SPOT, POSLOWIE, PS, ARTY, RZECZY, TONY, STRONY, PROG8, KOSZT_URAZY, STR,
    // odczyt dla ekranu
    dane, os, im, idM, rodz, cecha, ma, rel, znaRel, naDworze, zRodu, glowaRodu, sredniaRodu, atr, wUrzedzie, nieznane, danK, suma3, lista, P,
    stolWidok, powodyHumoru, silaZespolu, sposoby, stoi, wolniNadzorcy, zgodne, odmowa, skadZna, glosy5, silaTematu, moc5, podglad5, ileWys, swojak, nieUczy, lekcja, widok7, strata7, bazaStrony, limKlam, punkty8, poparcie, glosy8, najgorsze, przydomek,
    // ruchy gracza
    przemilcz, audiencja1, zamien, toast, paz, podajDanie, audiencja2, mianuj, uspokoj, przydziel, koniecTygodnia2, wyslij, odwolajSanie, racja, kupZiarno, audiencja3, popros, koniecTygodnia3, wypytaj, podsluchajNoc, przejmijList, rewizja, oznacz, oskarz, koniecTygodnia4, wyrok,
    wybierzTemat, poslij, obiecaj, ujawnij, koniecDnia5, losPretendenta, spotkanie, oswiadcz, koniecTygodnia6, nauczyciel, wieczor, odwolajWieczor, koniecRoku, ustaw7, wysluchaj7, podsluchaj7, przedstaw, aneks, posterunki, koniecDnia7, zakoncz7, wybierz8, zapisz8, wysluchaj8, przepros, dotrzymaj, ulaskaw, strona, koniecTygodnia8, oglos
  });
})(typeof window !== 'undefined' ? window : globalThis);
