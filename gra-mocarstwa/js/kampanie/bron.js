// ============================================================================
//  MOCARSTWA – kampania „Handlarz bronią” (bron): zasady bez okien, działa też w Node
//  Ekran: bron-ekran.js, wygląd: bron.css, szkielet: rdzen.js.
//
//  Trzy rzemiosła (ładownia, targ, morze) i osiem różnych plansz:
//    1 rejsy handlowe z frachtem   2 cztery wieczory w hotelu (targ)   3 kontrola celna ładowni   4 wojna o dolinę, dwóch odbiorców
//    5 ucieczka przed patrolami    6 wyścig z reporterką o ślady        7 trzy rodzaje licytacji   8 ostatni rejs: zamykanie spraw
//
//  Stan k.g (zwykły JSON):
//    kasa        talary w bieżącym rozdziale; depozyt – odłożone u notariusza (liczy się tylko do epilogu)
//    L           ładownia { h, dno: null | { x0, x1, y1 }, sk: [skrzynia] }, keja: [skrzynia] – to, co czeka na nabrzeżu
//    skrzynia    { i: numer, t: towar, r: obrót 0–3, x, y (0 = dno), dla?: komu, zl?: numer zlecenia, uszk?: 1 }
//    rel, wiz    stosunki z kontrahentami (−3…5) i zebrane wizytówki; pamiec[kto] – argumenty użyte ostatnim razem
//    dz          dziennik dostaw [{ nr, port, t, n, kto }] – z niego powstają listy (listy) i ślady reporterki w rozdziale 6
//    zaloga      kto jest na pokładzie; przedm – przedmioty wujka; skrz – trzy przedmioty do wyboru na początku rozdziału
//    wyb         wybory, o których mówi epilog
//    r           stan samego rozdziału (inny w każdym), roz – trwająca rozmowa przy stole albo null
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, KG = Z.KG, { los, szansa, rzut, wybierz, tasuj, zWag, ogr, odmiana } = KG, kop = x => JSON.parse(JSON.stringify(x));
  const nie = blad => ({ ok: false, blad }), tak = (tekst, x) => Object.assign({ ok: true, tekst }, x), P = (k, ...a) => KG.poz(k, ...a);
  const tal = n => `${KG.liczba(n)} tal.`, skrzyn = n => `${n} ${odmiana(n, 'skrzynia', 'skrzynie', 'skrzyń')}`, dni = n => `${n} ${odmiana(n, 'dzień', 'dni', 'dni')}`;

  // ---- Liczby do strojenia: [łatwy, średni, trudny, legenda] ------------------------------------------------------------------------------------------
  const S = {
    r1: { kasa: [130, 110, 100, 95], cel: [450, 700, 880, 960], dni: [32, 30, 29, 28] },
    r2: { kasa: [170, 150, 140, 130], cel: [95, 152, 156, 156], wiz: [3, 4, 4, 4], wieczory: [4, 4, 4, 4], rozmow: [4, 3, 3, 3] },
    r3: { cel: [14, 19, 21, 22], wpadki: [5, 4, 3, 3], kawa: [3, 2, 1, 1], papiery: [3, 2, 2, 1], dzwig: [3, 2, 1, 1], krokow: [0, 1, 1, 2], znane: [3, 2, 1, 1] },
    r4: { pomoc: [16, 22, 25, 28], cel: [1250, 1690, 1930, 1980], rundy: [8, 8, 8, 8], kasa: [260, 230, 210, 200], zaufanie: [5, 4, 4, 3] },
    r5: { cel: [6, 7, 8, 9], tur: [44, 35, 36, 38], patrole: [5, 6, 7, 7], paliwo: [80, 70, 70, 82], papiery: [2, 1, 1, 1], boje: [3, 2, 2, 2], farba: [1, 1, 1, 1] },
    r6: { dni: [20, 16, 18, 17], kasa: [230, 140, 160, 130], blankiety: [7, 4, 4, 3], slady: [11, 12, 12, 13], tropy: [2, 3, 3, 4] },
    r7: { kasa: [460, 420, 400, 390], baron: [400, 440, 480, 510] },
    r8: { spraw: [5, 6, 6, 7], dni: [32, 27, 23, 28], kasa: [190, 160, 145, 140] }
  };
  const L4 = (k, nr, p) => S['r' + nr][p][KG.POZIOMY[k.poz].nr];

  // ---- Towary: kształt [x, y], w = tony, c = zwykła cena, kat: zwykly | pomoc | bron, zak = zakazany, kruchy = nic na wierzchu, won = zagłusza węch psa -----------
  const O = (w, h) => { const l = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) l.push([x, y]); return l; };
  const T = {
    maka: { n: 'Mąka', m: 'mąki', f: O(2, 1), w: 2, c: 9, kat: 'zwykly', b: '#e4d5ae' },
    cement: { n: 'Cement', m: 'cementu', f: O(2, 1), w: 5, c: 12, kat: 'zwykly', b: '#a7a59c' },
    konserwy: { n: 'Konserwy', m: 'konserw', f: O(1, 1), w: 1, c: 6, kat: 'zwykly', b: '#c98b52' },
    cebula: { n: 'Cebula', m: 'cebuli', f: O(2, 1), w: 2, c: 7, kat: 'zwykly', won: 1, b: '#cf9f4c' },
    ryby: { n: 'Ryby solone', m: 'ryb', f: O(1, 2), w: 2, c: 10, kat: 'zwykly', won: 1, b: '#8fa7ae' },
    rowery: { n: 'Rowery', m: 'rowerów', f: [[0, 0], [1, 0], [0, 1]], w: 1, c: 15, kat: 'zwykly', b: '#7fa88a' },
    szycie: { n: 'Maszyny do szycia', m: 'maszyn', f: O(1, 2), w: 3, c: 19, kat: 'zwykly', b: '#6d7f8f' },
    zegary: { n: 'Zegary z kukułką', m: 'zegarów', f: O(1, 1), w: 1, c: 14, kat: 'zwykly', kruchy: 1, b: '#a9714d' },
    fortepian: { n: 'Fortepian', m: 'fortepianów', f: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]], w: 5, c: 52, kat: 'zwykly', kruchy: 1, b: '#5b4a42' },
    czesci: { n: 'Części do ciężarówek', m: 'części', f: [[0, 0], [1, 0], [1, 1], [2, 1]], w: 5, c: 34, kat: 'zwykly', b: '#8b7b66' },
    buty: { n: 'Buty wojskowe', m: 'butów', f: [[0, 0], [1, 0], [0, 1]], w: 2, c: 20, kat: 'zwykly', b: '#7a5c44' },
    leki: { n: 'Leki', m: 'leków', f: O(1, 1), w: 1, c: 24, kat: 'pomoc', kruchy: 1, b: '#dfe7e2' },
    koce: { n: 'Koce', m: 'koców', f: O(2, 1), w: 1, c: 11, kat: 'pomoc', b: '#b9788a' },
    namioty: { n: 'Namioty', m: 'namiotów', f: O(3, 1), w: 2, c: 19, kat: 'pomoc', b: '#9aa36c' },
    filtry: { n: 'Filtry do wody', m: 'filtrów', f: O(1, 2), w: 1, c: 22, kat: 'pomoc', b: '#6fa9b8' },
    generator: { n: 'Generator', m: 'generatorów', f: O(2, 2), w: 7, c: 44, kat: 'pomoc', b: '#d3a13c' },
    helmy: { n: 'Hełmy', m: 'hełmów', f: O(2, 1), w: 3, c: 27, kat: 'bron', b: '#78825f' },
    radia: { n: 'Radia polowe', m: 'radiów', f: O(1, 2), w: 2, c: 36, kat: 'bron', b: '#5f7466' },
    drut: { n: 'Drut kolczasty', m: 'drutu', f: O(2, 2), w: 3, c: 25, kat: 'bron', b: '#8c8b86' },
    a: { n: 'Skrzynie A', m: 'skrzyń A', f: O(3, 1), w: 5, c: 58, kat: 'bron', zak: 1, b: '#4d5a3a' },
    b: { n: 'Skrzynie B', m: 'skrzyń B', f: O(1, 1), w: 3, c: 28, kat: 'bron', zak: 1, b: '#5c5235' },
    mozdzierz: { n: 'Moździerze', m: 'moździerzy', f: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 6, c: 82, kat: 'bron', zak: 1, b: '#3f4a45' },
    narzedzia: { n: '„Narzędzia rolnicze”', m: '„narzędzi”', f: O(2, 2), w: 5, c: 66, kat: 'bron', zak: 1, b: '#6b5a2f' }
  };
  Object.entries(T).forEach(([id, t]) => { t.id = id; });

  // ---- Mapa: Morze Szafranowe (współrzędne na arkuszu 1000 × 620) ---------------------------------------------------------------------------------------
  // tani – tu się kupuje, drogi – tu płacą więcej; pal = cena paliwa za 10 jednostek; clo = celnik zagląda pod wierzchnią warstwę
  const PORTY = {
    rosalba: { n: 'Santa Rosalba', x: 104, y: 428, op: 'Port macierzysty. Magazyn wujka i kapitan portu z kalendarzem.', tani: ['konserwy', 'cebula', 'buty'], drogi: ['szycie', 'cement', 'zegary'], pal: 7 },
    kalver: { n: 'Port Kalver', x: 196, y: 158, op: 'Fabryki do samej wody. Dym ma tu własne nabrzeże.', tani: ['cement', 'szycie', 'generator', 'czesci'], drogi: ['maka', 'cebula', 'konserwy', 'koce'], pal: 5 },
    lindholm: { n: 'Lindholm', x: 432, y: 84, op: 'Zimno, czysto i formularz na wszystko.', tani: ['ryby', 'zegary', 'koce', 'filtry'], drogi: ['rowery', 'maka', 'buty', 'fortepian'], pal: 8, clo: 1 },
    dryf: { n: 'Dryfhaven', x: 668, y: 112, op: 'Wolny port. Wolny jest głównie od pytań.', tani: ['radia', 'rowery', 'fortepian', 'leki'], drogi: ['ryby', 'cement', 'generator'], pal: 7 },
    sardak: { n: 'Sardak', x: 902, y: 196, op: 'Magazyny po armii, której już nikt nie pamięta.', tani: ['helmy', 'drut', 'czesci', 'a'], drogi: ['konserwy', 'koce', 'leki'], pal: 5 },
    velmoria: { n: 'Velmoria', x: 926, y: 372, op: 'Embargo od wiosny. Latarnia nie świeci celowo.', tani: [], drogi: ['leki', 'filtry', 'maka'], pal: 14 },
    amarra: { n: 'Amarra', x: 806, y: 520, op: 'Stolica Tamarii. Pałac, orkiestra i worki z piaskiem.', tani: ['maka', 'fortepian'], drogi: ['helmy', 'radia', 'buty'], pal: 9, clo: 1 },
    oslow: { n: 'Zatoka Osłów', x: 648, y: 556, op: 'Zejście z gór. Osły noszą wszystko i nie zeznają.', tani: ['cebula', 'koce'], drogi: ['radia', 'leki', 'czesci'], pal: 11 },
    misja: { n: 'Timbala', x: 468, y: 548, op: 'Misja, szpital na sto łóżek i dwustu pacjentów.', tani: ['maka', 'cebula'], drogi: ['leki', 'filtry', 'generator', 'namioty'], pal: 10 },
    qasr: { n: 'Qasr el-Marsa', x: 262, y: 540, op: 'Bazar. Cena zależy od tego, jak długo stoisz.', tani: ['maka', 'namioty', 'zegary', 'leki'], drogi: ['ryby', 'rowery', 'radia', 'szycie'], pal: 7 },
    verde: { n: 'Isola Verde', x: 392, y: 322, op: 'Wyspa pensjonatów. Wszyscy tu odpoczywają od czegoś.', tani: ['cebula', 'filtry'], drogi: ['konserwy', 'fortepian', 'rowery', 'maka'], pal: 9 },
    kastelo: { n: 'Kastelorra', x: 606, y: 296, op: 'Kasyno, trzy hotele i targi raz w roku.', tani: ['zegary', 'fortepian'], drogi: ['ryby', 'generator', 'maka', 'szycie'], pal: 9 },
    nada: { n: 'Puerto Nada', x: 246, y: 326, op: 'Na mapie jest z grzeczności.', tani: ['ryby', 'konserwy'], drogi: ['namioty', 'cement', 'filtry', 'koce'], pal: 8 },
    latarnie: { n: 'Trzy Latarnie', x: 764, y: 330, op: 'Trzy latarnie, dwie zgaszone. Kozy.', tani: [], drogi: ['konserwy'], pal: 9 }
  };
  Object.entries(PORTY).forEach(([id, p]) => { p.id = id; });
  const MORZE = { m1: [300, 226], m2: [204, 412], m3: [512, 196], m4: [372, 446], m5: [548, 430], m6: [692, 414], m7: [792, 236], m8: [838, 416] };
  const KRAW = 'rosalba-m2 m2-nada m2-qasr m2-m4 nada-m1 nada-verde kalver-m1 kalver-nada m1-lindholm m1-verde m1-m3 lindholm-m3 m3-dryf m3-kastelo m3-verde dryf-m7 m7-sardak m7-kastelo m7-latarnie latarnie-m8 latarnie-m6 kastelo-m6 kastelo-m5 verde-m4 verde-m5 qasr-m4 m4-misja m4-m5 m5-misja m5-oslow m5-m6 m6-oslow m6-m8 m8-amarra m8-velmoria m6-amarra sardak-velmoria kastelo-latarnie'.split(' ').map(e => e.split('-'));
  const PKT = Object.fromEntries([...Object.entries(PORTY).map(([i, p]) => [i, [p.x, p.y]]), ...Object.entries(MORZE)]), hyp = (a, b) => Math.hypot(PKT[a][0] - PKT[b][0], PKT[a][1] - PKT[b][1]);
  const SAS = {}; KRAW.forEach(([a, b]) => { (SAS[a] = SAS[a] || []).push(b); (SAS[b] = SAS[b] || []).push(a); });
  const STREFY = ['Północ', 'Zachód', 'Środek', 'Wschód'], strefa = (a, b) => { const x = (PKT[a][0] + PKT[b][0]) / 2, y = (PKT[a][1] + PKT[b][1]) / 2; return y < 215 ? 0 : x < 350 ? 1 : x < 660 ? 2 : 3; };
  function droga(a, b, waga) {
    const d = { [a]: 0 }, z = {}, w = {}; for (;;) { let u = null; for (const x in d) if (!w[x] && (u === null || d[x] < d[u])) u = x; if (u === null) return null; if (u === b) break; w[u] = 1;
      if (u !== a && PORTY[u] && u === 'velmoria') continue; for (const v of SAS[u]) { const n = d[u] + hyp(u, v) * (waga ? waga(u, v) : 1); if (d[v] === undefined || n < d[v]) { d[v] = n; z[v] = u; } } }
    const l = [b]; while (l[0] !== a) l.unshift(z[l[0]]); return l;
  }
  const dlug = l => l.slice(1).reduce((s, x, i) => s + hyp(l[i], x), 0), ODL = {}; for (const a in PORTY) { ODL[a] = {}; for (const b in PORTY) ODL[a][b] = a === b ? 0 : Math.round(dlug(droga(a, b))); }

  // ---- Załoga i przedmioty wujka --------------------------------------------------------------------------------------------------------------------------
  const ZALOGA = {
    ugo: { n: 'Ugo Ferrante', rola: 'bosman', op: 'Układa skrzynie szybko. O resztę nie pytać.' }, salome: { n: 'Salome Keita', rola: 'mechaniczka', op: 'Silnik słucha tylko jej. Paliwo −10%.' },
    bogusz: { n: 'Bogusz Wrona', rola: 'kuk', op: 'Trzy zupy, jedna nazwa.' }, linnea: { n: 'Linnea Sund', rola: 'radiotelegrafistka', op: 'Słyszy wszystko. Powtarza połowę.' }
  };
  const PRZEDM = {
    zegarek: { n: 'Zegarek z dewizką', op: 'Każdy rozmówca ma o 1 cierpliwości więcej.', i: 'zegarek', nr: 2 }, piersiowka: { n: 'Piersiówka', op: 'W każdej rozmowie masz dodatkowy Toast.', i: 'piersiowka', nr: 2 }, notes: { n: 'Notes z adresami', op: 'Przy każdym nazwisku widać jeden czuły punkt.', i: 'notes', nr: 2 },
    worki: { n: 'Kontakt na cebulę', op: 'Do każdej przeprawy dostajesz 3 darmowe skrzynie cebuli.', i: 'worki', nr: 3 }, termos: { n: 'Wielki termos', op: 'Dwie kawy więcej na cały rozdział.', i: 'termos', nr: 3 }, stempel: { n: 'Pożyczony stempel', op: 'Trzy razy więcej papierów do pokazania.', i: 'stempel', nr: 3 },
    plandeka: { n: 'Gruba plandeka', op: 'Raz na rejs nikt nie zauważy cudzych skrzyń na wierzchu.', i: 'plandeka', nr: 4 }, dlug: { n: 'Stary dług w Sardaku', op: 'Broń kupujesz o 10% taniej.', i: 'dlug', nr: 4 }, medal: { n: 'Medal obu armii', op: 'Zaufanie obu stron +1 na start.', i: 'medal', nr: 4 },
    farba: { n: 'Dwie puszki farby', op: 'Nazwę statku można zmienić o jeden raz więcej.', i: 'farba', nr: 5 }, mapnik: { n: 'Mapnik przemytnika', op: 'Widać kurs patroli o dwie tury dalej.', i: 'mapnik', nr: 5 }, beczka: { n: 'Beczka na czarną godzinę', op: 'Paliwo +14.', i: 'beczka', nr: 5 },
    blankiet: { n: 'Czyste blankiety', op: 'Dwie podmiany dokumentów więcej.', i: 'blankiet', nr: 6 }, bilet: { n: 'Karta stałego pasażera', op: 'Każda podróż trwa o dzień krócej (najmniej jeden).', i: 'bilet', nr: 6 }, teczka: { n: 'Teczka z inicjałami O.M.', op: 'Pierwszy dokument na barona już masz.', i: 'teczka', nr: 6 },
    lornetka: { n: 'Lornetka operowa', op: 'Widać, ile najwyżej da baron w licytacji otwartej.', i: 'lornetka', nr: 7 }, weksel: { n: 'Weksel in blanco', op: '+50 talarów na targach.', i: 'weksel', nr: 7 }, laska: { n: 'Laska z gałką', op: 'Skok w licytacji mocniej zniechęca innych.', i: 'laska', nr: 7 },
    kompas: { n: 'Kompas wujka', op: 'Statek płynie o jedną dziesiątą szybciej.', i: 'kompas', nr: 8 }, polisa: { n: 'Polisa', op: 'Sztorm niczego nie uszkodzi.', i: 'polisa', nr: 8 }, koperta: { n: 'Koperta „na koniec”', op: '+45 talarów.', i: 'koperta', nr: 8 }
  };
  const ma = (k, p) => k.g.przedm.includes(p);

  // ---- Kontrahenci --------------------------------------------------------------------------------------------------------------------------------------------
  // cz – czułe punkty, dr – drażliwy; styl: otwarty (mina prawdziwa), poker (mina zawsze ta sama), aktor (przesadza), nerwowy (szybko traci cierpliwość), pedant (nie lubi okrągłych kwot)
  const KTO = {
    aramburo: { n: 'płk Fermín Aramburo', rola: 'zaopatrzenie armii, Amarra', cz: ['kompl', 'czas'], dr: 'rodzina', styl: 'aktor', port: 'amarra', w: { sk: '#c98f68', wl: '#2b2320', wa: 1, cz: 'oficer', st: '#4e5a3c' } },
    teller: { n: 'Ilda Teller „Kozica”', rola: 'komendantka Frontu Górskiego', cz: ['jakosc', 'liczby'], dr: 'kompl', styl: 'otwarty', port: 'oslow', k: 1, w: { sk: '#d9a985', wl: '#7a4a2b', fr: 'warkocz', cz: 'beret', st: '#5b3f36' } },
    okoye: { n: 'dr Adaeze Okoye', rola: 'szpital w Timbali', cz: ['rodzina', 'liczby'], dr: 'konk', styl: 'otwarty', port: 'misja', k: 1, w: { sk: '#7a4b32', wl: '#1c1614', fr: 'kok', ok: 1, st: '#d8dfe0' } },
    lindqvist: { n: 'Göran Lindqvist', rola: 'zakupy publiczne, Lindholm', cz: ['liczby', 'czas'], dr: 'toast', styl: 'pedant', port: 'lindholm', w: { sk: '#ecc6a8', wl: '#cdb98d', ok: 1, ly: 1, st: '#46586b' } },
    sabti: { n: 'Fatima al-Sabti', rola: 'bazar w Qasr el-Marsa', cz: ['wujek', 'toast'], dr: 'czas', styl: 'aktor', port: 'qasr', k: 1, w: { sk: '#bd8659', wl: '#1f1a1a', fr: 'chusta', cz: 'chusta', st: '#7c3f52' } },
    dimitru: { n: 'Vasile Dimitru', rola: 'magazynier, Sardak', cz: ['toast', 'rodzina'], dr: 'liczby', styl: 'otwarty', port: 'sardak', w: { sk: '#dba784', wl: '#5d5046', wa: 2, br: 1, st: '#5c5346' } },
    tanabe: { n: 'Haruko Tanabe', rola: 'radia i części, Dryfhaven', cz: ['jakosc', 'czas'], dr: 'toast', styl: 'poker', port: 'dryf', k: 1, w: { sk: '#eac3a0', wl: '#16171b', fr: 'bob', st: '#2f3d4c' } },
    bellacorte: { n: 'Renzo Bellacorte', rola: 'trzy hotele, Kastelorra', cz: ['kompl', 'toast'], dr: 'liczby', styl: 'aktor', port: 'kastelo', w: { sk: '#cf9a72', wl: '#2a211d', wa: 3, st: '#8c2f3a' } },
    nkuna: { n: 'Thabo Nkuna', rola: 'armator czterech kutrów', cz: ['wujek', 'konk'], dr: 'jakosc', styl: 'poker', port: 'nada', w: { sk: '#5e3a28', wl: '#c9c4bd', br: 2, cz: 'czapka', st: '#26415c' } },
    petraki: { n: 'Eleni Petraki', rola: 'ubezpieczenia morskie', cz: ['rodzina', 'wujek'], dr: 'konk', styl: 'pedant', port: 'verde', k: 1, w: { sk: '#dfb08c', wl: '#8f8a86', fr: 'kok', st: '#3a3540' } },
    moy: { n: 'ojciec Declan Moy', rola: 'parafia i trzy sierocińce', cz: ['rodzina', 'jakosc'], dr: 'konk', styl: 'nerwowy', port: 'misja', w: { sk: '#efc9ae', wl: '#b5532c', cz: 'koloratka', st: '#22242a' } },
    zhao: { n: 'Zhao Lin', rola: 'maszyny, Port Kalver', cz: ['liczby', 'konk'], dr: 'wujek', styl: 'poker', port: 'kalver', k: 1, w: { sk: '#e8c09a', wl: '#1b1a1d', fr: 'kok', ok: 1, st: '#57634b' } },
    duarte: { n: 'Caetano Duarte', rola: 'teatr objazdowy, sto dwie role', cz: ['kompl', 'wujek'], dr: 'czas', styl: 'aktor', port: 'verde', w: { sk: '#c58e66', wl: '#3a2a22', fr: 'fala', wa: 1, st: '#6d2f57' } },
    achmet: { n: 'Rusłan Achmet', rola: 'spółdzielnia rowerowa', cz: ['czas', 'konk'], dr: 'kompl', styl: 'nerwowy', port: 'qasr', w: { sk: '#d49c73', wl: '#241d1b', br: 1, cz: 'kaszkiet', st: '#4a6b57' } },
    brandt: { n: 'Olga Brandt', rola: 'fabryka generatorów, Kalver', cz: ['jakosc', 'czas'], dr: 'wujek', styl: 'otwarty', port: 'kalver', k: 1, w: { sk: '#f0cdb2', wl: '#d8b45f', fr: 'bob', st: '#37475a' } },
    morvay: { n: 'baron Ottokar Morvay', rola: 'konkurencja', cz: ['kompl', 'konk'], dr: 'wujek', styl: 'aktor', port: 'kastelo', w: { sk: '#f0cfb6', wl: '#e2ddd2', wa: 3, mo: 1, cz: 'cylinder', st: '#1d1a22' } }
  };
  Object.entries(KTO).forEach(([id, x]) => { x.id = id; });
  const TEMATY = {
    toast: { n: 'Toast', kw: '„Za spokojne morze.”' }, czas: { n: 'Rozkład rejsów', kw: '„Odpływam w czwartek o szóstej.”' }, konk: { n: 'Drugi chętny', kw: '„Mam jeszcze jedną osobę, która pytała.”' }, jakosc: { n: 'Próbka', kw: '„Proszę otworzyć. Dowolną.”' },
    wujek: { n: 'Wspomnienie o wujku', kw: '„Teofil mówił o tym stole.”' }, liczby: { n: 'Rachunek na serwetce', kw: '„Policzmy to razem, wierszami.”' }, kompl: { n: 'Komplement', kw: '„Niewielu ludzi zna się na tym tak dobrze.”' }, rodzina: { n: 'Zdjęcie z portfela', kw: '„To siostrzeniec. Gra na trąbce.”' }
  };
  // Zdania rozmówców: z nich czyta się, co działa (cz), a czego nie ruszać (dr)
  const ZDANIA = {
    cz: {
      toast: ['Na sucho to ja mogę podpisać najwyżej pogodę.', 'Kelner! Dwa kieliszki. Rozmowa bez szkła brzmi jak przesłuchanie.', 'Z kim nie pi{łem|łam}, tego nie znam.', 'Ten stolik wybra{łem|łam}, bo stoi najbliżej baru.', 'Zamówi{łem|łam} oliwki. Oliwki same nie wchodzą.'],
      czas: ['Od rana przyszły trzy telegramy. Wszystkie w tej samej sprawie.', 'Proszę wybaczyć, patrzę na zegarek z nawyku. Od tygodnia.', 'Miało być na wczoraj. Dziś też jeszcze ujdzie.', 'Samochód czeka na dole. Silnik chodzi.', 'Kwartał kończy się w piątek i ja razem z nim.'],
      konk: ['Słysza{łem|łam}, że przy barze ktoś jeszcze pytał. Kto?', 'Nie lubię się dowiadywać na końcu.', 'W zeszłym roku towar sprzątnięto mi sprzed nosa. Do dziś pamiętam ten nos.', 'Widziano tu dzisiaj ludzi barona. Też siadają przy tym stoliku?', 'Jestem na liście {pierwszy|pierwsza}? Proszę powiedzieć, że tak.'],
      jakosc: ['Kupi{łem|łam} kiedyś sto sztuk. Działało jedenaście.', 'Wolę dotknąć. Słowa już mam, całą szufladę.', 'Zawiasy mówią o skrzyni więcej niż faktura.', 'Kto to skręcał? Nie pytam z grzeczności.', 'Mam w kieszeni śrubokręt. Zawsze mam.'],
      wujek: ['Teofil siadał dokładnie na tym krześle. Skrzypiało tak samo.', 'Ten kapelusz znam. Pozna{łem|łam} go przed właścicielem.', '{Winien|Winna} jestem staremu Teofilowi jedną przysługę i jeden parasol.', 'Na pogrzebie Teofila było dziwnie mało smutno.', 'Takich jak stary Teofil już nie robią. On sam mówił, że przestali.'],
      liczby: ['Chwileczkę, notuję. Ile to wychodzi za sztukę?', 'Cena bez rozbicia to dla mnie plotka.', 'Mam tu kolumnę „inne” i nie zamierzam jej wypełniać.', 'Budżet jest zatwierdzony w trzech pozycjach. Porozmawiajmy pozycjami.', 'Ołówek już zaostrzony. Proszę dyktować.'],
      kompl: ['Widać, że to szyte na miarę? Krawiec płakał przy trzeciej przymiarce.', 'O tej transakcji napiszą. O mnie na pewno.', 'Dosta{łem|łam} w tym roku order. Mały, ale z kokardą.', 'Proszę nie patrzeć na lewy profil. Prawy jest ten z plakatu.', 'Mało kto wie, ile tu zależy ode mnie. Mówię to każdemu.'],
      rodzina: ['Przepraszam za plamę na mankiecie. Najmłodsza uczy się jeść zupę.', 'Dzwonili z domu. Kot urodził, dzieci wybierają imiona.', 'Te cukierki to nie dla mnie. Troje, każde lubi inne.', 'Obieca{łem|łam} wrócić na urodziny. Tym razem na te właściwe.', 'Córka pyta, co ja właściwie robię. Mówię, że podróżuję.']
    },
    dr: {
      toast: ['Dziękuję, piję wodę. Od dziewięciu lat, czterech miesięcy i dwóch dni.', 'Kto stawia na stole butelkę, ten chce coś przykryć.'], czas: ['Nie znoszę, gdy ktoś stuka w zegarek. Mam czas. Kupi{łem|łam} go sobie.', 'Pośpiech zostawiam listonoszom.'],
      konk: ['Jeżeli ktoś mnie straszy konkurencją, życzę konkurencji szczęścia.', 'Nie biorę udziału w wyścigach. Nawet jako koń.'], jakosc: ['Proszę niczego nie otwierać. Wystarczy mi słowo, a drzazg mam dość.', 'Ostatnia próbka zalała mi buty.'],
      wujek: ['Nazwisko Teofila przy tym stole kosztuje. Mnie kosztowało.', 'O zmarłych wujach nie rozmawiajmy. O żywych tym bardziej.'], liczby: ['Kiedy ktoś wyjmuje ołówek, wychodzi ze mnie gospodarz.', 'Kolumny cyfr oglądam tylko u wróżki.'],
      kompl: ['Pochlebstwa proszę zostawić w szatni razem z płaszczem.', 'Ostatni, kto mnie chwalił, chciał kredytu.'], rodzina: ['O domu nie rozmawiam. Dom też prosił, żeby nie rozmawiać.', 'Zdjęć dzieci nie oglądam przed kolacją.']
    },
    nic: ['Deszcz będzie. W tym hotelu zawsze zapowiada go windziarz.', 'Dobre krzesła. Poprzednie były szczersze.', 'Proszę mówić, słucham. Tak wyglądam, gdy słucham.', 'Orkiestra gra ten sam walc od szóstej.'],
    mina: { 5: ['Proszę to powtórzyć, bo chyba przejechał tramwaj.', 'Za tyle kupi{łem|łam} kiedyś dom. Z drzewami.', 'Śmieszne. Zapamiętam sobie, żeby się śmiać.'], 4: ['Nie. Ale ładnie powiedziane.', 'To jest cena dla kogoś, kto nie umie czytać.', 'Z taką kwotą nie wrócę do domu.'], 3: ['Hm. Daleko, ale już widać brzeg.', 'Musimy się jeszcze trochę zbliżyć.', 'To zależy, jak się na to spojrzy. Patrzę źle.'], 2: ['Niewiele brakuje. Naprawdę niewiele.', 'Prawie. Ręka już mi drgnęła.', 'Jeszcze odrobina i zawołam po pióro.'] },
    zgoda: ['Zgoda. Pióro mam własne.', 'Niech będzie. Proszę nie opowiadać o tym przy barze.', 'Umowa stoi. Dłoń, proszę, tę suchą.'], hojna: ['Uczciwie. To rzadkie, proszę wziąć wizytówkę.', 'Z kimś takim można mieć interesy. Oto mój numer, ten prawdziwy.', 'Proszę, wizytówka. Na odwrocie jest numer, który ktoś odbiera.'], zrywa: ['Dziękuję za rozmowę. Była długa.', 'Kelner, rachunek. Osobno.', 'Porozmawiamy, kiedy ta cena ochłonie.'],
    trafil: ['Dobrze, że o tym mowa.', 'O, wreszcie ktoś, z kim da się rozmawiać.', 'Tak. Właśnie o to chodzi.'], pudlo: ['Możliwe.', 'Skoro tak.', 'Zapiszę sobie. Albo nie.'], zle: ['Tego wola{łbym|łabym} dziś nie słyszeć.', 'Proszę do tego nie wracać.', 'Zrobiło się chłodniej. To nie okno.']
  };

  // ---- Ładownia -------------------------------------------------------------------------------------------------------------------------------------------------
  // Przekrój statku: 12 kolumn, dno w wierszu 0. Dźwig opuszcza skrzynię z góry, więc skrzynia zatrzymuje się na tym, co już leży; wyjąć można tylko to, co nie ma nic nad sobą.
  const W = 12, BALAST = 16, KSZT = {};
  const ksztalt = (t, r) => KSZT[t + r] || (KSZT[t + r] = (() => { let c = T[t].f; for (let i = 0; i < r; i++) { c = c.map(([x, y]) => [y, -x]); const mx = Math.min(...c.map(a => a[0])), my = Math.min(...c.map(a => a[1])); c = c.map(([x, y]) => [x - mx, y - my]); } return c.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]); })());
  const obroty = t => { const w = [], z = new Set(); for (let r = 0; r < 4; r++) { const s = JSON.stringify(ksztalt(t, r)); if (!z.has(s)) { z.add(s); w.push(r); } } return w; };
  const OBR = Object.fromEntries(Object.keys(T).map(t => [t, obroty(t)]));
  const kadlub = (x, y) => x < 0 || x >= W || y < 0 || (y === 0 && (x < 2 || x > 9)) || (y === 1 && (x < 1 || x > 10));
  const wDnie = (L, x, y) => !!L.dno && x >= L.dno.x0 && x <= L.dno.x1 && y <= L.dno.y1;
  const pola = s => ksztalt(s.t, s.r).map(([x, y]) => [x + s.x, y + s.y]);
  function siatka(L) { const g = []; for (let y = 0; y < L.h; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(kadlub(x, y) ? -2 : -1); } L.sk.forEach((s, i) => pola(s).forEach(([x, y]) => { if (g[y]) g[y][x] = i; })); return g; }
  // najniższe miejsce, do którego dźwig opuści skrzynię; −1 = nie mieści się. Podwójne dno: skrzynia jest cała w skrytce albo cała nad nią.
  function spadek(L, t, r, x, G) {
    const g = G || siatka(L), c = ksztalt(t, r), wys = Math.max(...c.map(a => a[1])) + 1, wolne = y => c.every(([a, b]) => x + a >= 0 && x + a < W && y + b < L.h && y + b >= 0 && g[y + b][x + a] === -1);
    let y = L.h - wys; if (y < 0 || !wolne(y)) return -1; while (y > 0 && wolne(y - 1)) y--;
    if (L.dno) { const mix = v => { const n = c.filter(([a, b]) => wDnie(L, x + a, v + b)).length; return n > 0 && n < c.length; }; while (mix(y)) { y++; if (y > L.h - wys || !wolne(y)) return -1; } }
    return y;
  }
  // po zabraniu skrzyni reszta opada, aż na czymś stanie
  function osiadz(L) { let ruch = true, n = 0; while (ruch && n++ < 40) { ruch = false; for (const s of L.sk.slice().sort((a, q) => a.y - q.y)) { const g = siatka(L), i = L.sk.indexOf(s), c = pola(s); if (c.every(([x, y]) => y > 0 && (g[y - 1][x] === -1 || g[y - 1][x] === i))) { const w = c.filter(([x, y]) => wDnie(L, x, y - 1)).length; if (w && w < c.length) continue; s.y--; ruch = true; } } } }
  const podparte = (L, s, g) => { const c = pola(s), dol = c.filter(([x, y]) => !c.some(([a, b]) => a === x && b === y - 1)), p = dol.filter(([x, y]) => y === 0 || (g[y - 1][x] !== -1) || (L.dno && wDnie(L, x, y - 1) && !wDnie(L, x, y))).length; return p * 2 >= dol.length; };
  function nad(L, i, G) { const g = G || siatka(L), w = new Set([i]), l = [i]; while (l.length) { const s = L.sk[l.pop()]; pola(s).forEach(([x, y]) => { for (let b = y + 1; b < L.h; b++) { const q = g[b][x]; if (q >= 0 && !w.has(q)) { w.add(q); l.push(q); } } }); } w.delete(i); return [...w]; }   // co leży nad skrzynią (i nad tym, co nad nią)
  function statek(L) {
    const g = siatka(L); let m = 0, mx = 0, my = 0, luz = 0, zgn = 0, n = 0;
    L.sk.forEach((s, i) => { const c = pola(s), w = T[s.t].w; m += w; mx += w * c.reduce((a, q) => a + q[0], 0) / c.length; my += w * c.reduce((a, q) => a + q[1] + 0.5, 0) / c.length; n += c.length; if (!podparte(L, s, g)) luz++; if (T[s.t].kruchy && c.some(([x, y]) => g[y + 1] && g[y + 1][x] >= 0 && g[y + 1][x] !== i)) zgn++; });
    return { masa: m, trim: KG.zaokr((mx - 5.5 * m) / (m + BALAST), 2), srodek: m ? KG.zaokr(my / m, 2) : 0, luzne: luz, zgniecione: zgn, pola: n, maks: 72 };
  }
  // ile skrzyń ucierpi przy sztormie o sile s: luźne, przygniecione kruche, środek ciężkości za wysoko, przechył
  const szkody = (L, s, X) => { if (s < 2 || !L.sk.length) return 0; const S0 = X || statek(L); return Math.min(L.sk.length, Math.round((s - 1) * (S0.luzne * 0.6 + S0.zgniecione * 0.8 + Math.max(0, S0.srodek - L.h * 0.42) * 1.6 + Math.max(0, Math.abs(S0.trim) - 0.6) * 1.3))); };
  const nowaLad = (h, dno) => ({ h, dno: dno || null, sk: [] });
  const nowaSk = (k, t, x) => Object.assign({ i: ++k.g.licz, t, r: 0 }, x);
  function postaw(k, i, r, x) {
    const g = k.g, n = g.keja.findIndex(s => s.i === i); if (n < 0) return nie('Tej skrzyni nie ma na nabrzeżu.'); const s = g.keja[n], y = spadek(g.L, s.t, r, x); if (y < 0) return nie('Tu się nie zmieści.');
    if (statek(g.L).masa + T[s.t].w > 72) return nie('Statek nie uniesie więcej niż 72 tony.');
    g.keja.splice(n, 1); g.L.sk.push(Object.assign(s, { r, x, y })); return tak('', { y });
  }
  function zdejmij(k, i) { const g = k.g, n = g.L.sk.findIndex(s => s.i === i); if (n < 0) return nie('Nie ma takiej skrzyni.'); const b = nad(g.L, n); if (b.length) return nie(`Najpierw ${skrzyn(b.length)} z wierzchu.`); const s = g.L.sk.splice(n, 1)[0]; delete s.x; delete s.y; g.keja.push(s); return tak(''); }
  // wszystko, co leży na wskazanych skrzyniach, dźwig odstawia na nabrzeże (ruch = liczba odstawionych)
  function odkop(k, wyb) { const g = k.g; let ruch = 0; for (;;) { const cel = g.L.sk.findIndex(wyb); if (cel < 0) return ruch; const b = nad(g.L, cel).map(q => g.L.sk[q]); if (b.length) { const wolny = b.find(s => !nad(g.L, g.L.sk.indexOf(s)).length); if (!wyb(wolny)) ruch++; const s = g.L.sk.splice(g.L.sk.indexOf(wolny), 1)[0]; delete s.x; delete s.y; if (wyb(wolny)) (g.zdjete = g.zdjete || []).push(s); else g.keja.push(s); } else { const s = g.L.sk.splice(cel, 1)[0]; delete s.x; delete s.y; (g.zdjete = g.zdjete || []).push(s); } } }
  // układanie „na oko”: nisko, bez dziur, równo na boki; ocen(s, r, x, y, pola) dokłada własne kary
  function miejsce(L, s, ocen) {
    const g = siatka(L), S0 = statek(L); let naj = null; if (S0.masa + T[s.t].w > S0.maks) return null; const w = T[s.t].w;
    for (const r of OBR[s.t]) { const c = ksztalt(s.t, r), sz = Math.max(...c.map(a => a[0])); for (let x = 0; x + sz < W; x++) { const y = spadek(L, s.t, r, x, g); if (y < 0) continue; let dz = 0, krg = 0, przy = 0;
      const moje = new Set(c.map(([a, b]) => (x + a) + ',' + (y + b))); for (const [a, b] of c) { const X = x + a, Y = y + b; for (let v = Y - 1; v >= 0 && !moje.has(X + ',' + v); v--) { const q = g[v][X]; if (q === -1) dz++; else { if (q >= 0 && T[L.sk[q].t].kruchy) krg++; break; } } for (const [p, q] of [[X - 1, Y], [X + 1, Y]]) if (kadlub(p, q) || (g[q] && g[q][p] >= 0)) przy++; }
      const sr = c.reduce((a, q) => a + q[0], 0) / c.length + x, tr = (S0.trim * (S0.masa + BALAST) + (sr - 5.5) * w) / (S0.masa + w + BALAST), oc = y * 2.2 + dz * 3 + krg * 6 + Math.abs(tr) * 1.6 - przy * 0.35 + (T[s.t].kruchy ? -y * 1.2 : 0) + (ocen ? ocen(s, r, x, y, c) : 0);
      if (!naj || oc < naj.oc) naj = { oc, r, x, y }; } }
    return naj;
  }
  const waznosc = s => (T[s.t].kruchy ? -50 : 0) + T[s.t].w * 3 + T[s.t].f.length;
  function bosman(k, tylko) { const g = k.g; let n = 0; for (const s of g.keja.filter(s => !tylko || tylko(s)).sort((a, b) => waznosc(b) - waznosc(a))) { const m = miejsce(g.L, s); if (m && postaw(k, s.i, m.r, m.x).ok) n++; } return n ? tak(`Ugo ładuje ${skrzyn(n)}. Reszta to twój problem.`, { n }) : nie('Ugo rozkłada ręce. Nic więcej nie wejdzie.'); }

  // ---- Rejs po mapie (rozdziały 1 i 8) --------------------------------------------------------------------------------------------------------------------------
  const TRYBY = { wolno: { n: 'Pół naprzód', v: 85, f: 0.7, op: 'sztorm o stopień słabszy' }, normalnie: { n: 'Naprzód', v: 120, f: 1, op: '' }, cala: { n: 'Cała naprzód', v: 160, f: 1.75, op: '' } };
  function losujPogode(k, n) { return STREFY.map((s, i) => { const l = []; let x = rzut(k, 0, 1); for (let d = 0; d <= n + 8; d++) { const p = los(k), wzr = i === 0 ? 0.36 : 0.27; x = ogr(x + (p < wzr ? 1 : p > 0.62 ? -1 : 0), 0, 3); l.push(x); } return l; }); }
  const POGODA = ['spokojnie', 'fala', 'sztorm', 'ciężki sztorm'];
  function planRejsu(k, cel, tryb, omijaj) {
    const g = k.g, r = g.r, t = TRYBY[tryb] || TRYBY.normalnie, S0 = statek(g.L), v = t.v * (ma(k, 'kompas') ? 1.1 : 1); if (cel === r.port) return null;
    const siła = (a, b, d) => { const p = r.pogoda[strefa(a, b)]; return p[Math.min(p.length - 1, d)]; };
    const l = droga(r.port, cel, omijaj ? (a, b) => { const s = siła(a, b, r.dzien + 1 + Math.floor(hyp(r.port, a) / v)); return s >= 2 ? 1.6 + s * 0.5 : 1; } : null);
    let d = 0, sz = [], km = 0; l.slice(1).forEach((x, i) => { const s = siła(l[i], x, r.dzien + Math.floor(d)), h = hyp(l[i], x); km += h; d += h * (s === 3 ? 1.35 : s === 2 ? 1.15 : 1) / v; sz.push(s); });
    const ef = sz.map(s => (tryb === 'wolno' && s > 1 ? s - 1 : s)), maks = Math.max(0, ...ef), dl = Math.max(1, Math.round(d));
    const pal = Math.max(1, Math.round(km / 100 * 4.6 * t.f * (0.65 + 0.5 * S0.masa / 72) * (1 + Math.max(0, Math.abs(S0.trim) - 0.6) * 0.18) * (g.zaloga.salome ? 0.9 : 1)));
    return { trasa: l, dni: dl, paliwo: pal, sztormy: sz, maks, szkody: ma(k, 'polisa') ? 0 : szkody(g.L, maks, S0), km: Math.round(km), przyjazd: r.dzien + dl };
  }
  const zniszcz = (k, n) => { const g = k.g, zn = []; const l = g.L.sk.map((s, i) => [s, i]).filter(([s]) => !s.uszk).sort((a, b) => b[0].y - a[0].y); for (const [s] of l.slice(0, n)) { s.uszk = 1; zn.push(s.t); } return zn; };
  const wpis = (k, t, typ) => { const g = k.g; g.log.unshift({ d: g.r.dzien || 0, t, typ: typ || '' }); if (g.log.length > 40) g.log.length = 40; };

  // ---- Rozmowa przy stole -------------------------------------------------------------------------------------------------------------------------------------
  // R: { kto, s: +1 my sprzedajemy | −1 my kupujemy, op, ref: zwykła cena, gran: ukryta granica (ekran i bot jej nie czytają), ofe: oferta rozmówcy, cierp, maks, nastr: −2…3,
  //      reka: [argumenty], uzyte, slady: [{ w: 'cz' | 'dr', t }], mina: 1–5, ost: ostatnia nasza cena, log: [{ kto: 'on' | 'my' | 'opis', t }], koniec: null | { cena, wiz } | { zerwane }, typ, dane }
  const rel = (k, id) => k.g.rel[id] || 0, zmRel = (k, id, d) => { k.g.rel[id] = ogr(rel(k, id) + d, -3, 5); };
  const MINY = { 1: 'zadowolenie', 2: 'wahanie', 3: 'namysł', 4: 'niechęć', 5: 'oburzenie' }, STYLE = { otwarty: 'otwarta twarz', poker: 'kamienna twarz', aktor: 'przesadza', nerwowy: 'nerwy', pedant: 'pedantycznie' };
  const pl = (kto, t) => t.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, a, b) => (KTO[kto] && KTO[kto].k ? b : a));
  const mow = (R, l, k) => { R.log.push({ kto: 'on', t: pl(R.kto, wybierz(k, l)) }); if (R.log.length > 24) R.log.shift(); };
  function zdanie(k, R, pewne) {   // czasem zdanie zdradza czuły punkt albo temat drażliwy, czasem nic
    const X = KTO[R.kto], cz = X.cz.filter(t => !R.slady.some(s => s.t === t)), dr = R.slady.some(s => s.t === X.dr) ? [] : [X.dr]; let w = null;
    if (cz.length && (pewne || szansa(k, 0.62))) w = ['cz', wybierz(k, cz)]; else if (dr.length && (pewne || szansa(k, 0.55))) w = ['dr', dr[0]];
    if (!w) { mow(R, ZDANIA.nic, k); return; } R.slady.push({ w: w[0], t: w[1] }); mow(R, ZDANIA[w[0]][w[1]], k);
  }
  function siadaj(k, { kto, s, op, ref, typ, dane, reka, gran, luz }) {
    const X = KTO[kto], g = k.g, z = rel(k, kto), spr = s > 0, tr = (KG.sila(k) - 1) * 0.12;
    const G = gran || ref * (spr ? 1.12 + los(k) * 0.3 + z * 0.02 - tr : 0.9 - los(k) * 0.2 - z * 0.02 + tr), ofe = Math.round(spr ? G * (0.62 + los(k) * 0.14) : G * (1.34 + los(k) * 0.2));
    const cierp = Math.max(3, 5 + (X.styl === 'nerwowy' ? 0 : 1) + (z >= 2 ? 1 : z < 0 ? -1 : 0) + (ma(k, 'zegarek') ? 1 : 0) + P(k, 1, 0, 0, -1) + (luz || 0));
    const R = g.roz = { kto, s, op, ref: Math.round(ref), gran: Math.round(G), ofe, cierp, maks: cierp, nastr: z >= 2 ? 1 : z < 0 ? -1 : 0, reka: reka.slice(), uzyte: [], slady: [], mina: 3, ost: null, log: [], runda: 0, milcz: 0, kapel: 0, koniec: null, typ, dane: dane || {} };
    if (ma(k, 'notes')) R.slady.push({ w: 'cz', t: X.cz[0] }); if (ma(k, 'piersiowka')) R.reka.push('toast+');
    zdanie(k, R); return R;
  }
  const kubel = d => (d > 0.42 ? 5 : d > 0.2 ? 4 : d > 0.08 ? 3 : d > 0 ? 2 : 1);
  function zamknijRozmowe(k, R, cena) {   // zgoda: im więcej zostało dla rozmówcy, tym chętniej daje wizytówkę
    const X = KTO[R.kto], zap = R.s * (R.gran - cena) / R.ref, zad = zap + R.nastr * 0.03, wiz = zad >= 0.05 && R.kto !== 'morvay'; R.mina = zad >= 0.05 ? 1 : 2; R.koniec = { cena, wiz: wiz && !k.g.wiz[R.kto], zad: KG.zaokr(zad, 3) };
    if (wiz) k.g.wiz[R.kto] = 1; zmRel(k, R.kto, zad >= 0.12 ? 2 : zad >= 0.03 ? 1 : 0); mow(R, wiz ? ZDANIA.hojna : ZDANIA.zgoda, k); k.g.pamiec[R.kto] = R.uzyte.slice(); poRozmowie(k, R); return tak(`Umowa z: ${X.n}, ${tal(cena)}`, { zgoda: true });
  }
  function zrywa(k, R, wina) { R.koniec = { zerwane: 1 }; if (wina) zmRel(k, R.kto, -1); mow(R, ZDANIA.zrywa, k); k.g.pamiec[R.kto] = R.uzyte.slice(); poRozmowie(k, R); return tak('Rozmowa skończona bez umowy.', { zerwane: true }); }
  const trwa = k => k.g.roz && !k.g.roz.koniec;
  const ubyloCierpliwosci = (k, R, n) => { R.cierp = Math.max(0, R.cierp - n); return R.cierp <= 0; };
  function podaj(k, cena) {   // nasza cena
    if (!trwa(k)) return nie('Nikt nie siedzi przy stole.'); const R = k.g.roz, X = KTO[R.kto]; cena = Math.max(1, Math.round(cena)); if (R.s < 0 && Math.min(cena, R.ofe) > k.g.kasa) return nie('Nie masz tylu pieniędzy.'); if (R.s * (cena - R.ofe) <= 0) return zamknijRozmowe(k, R, R.ofe);
    let d = R.s * (cena - R.gran) / R.ref; if (X.styl === 'pedant' && cena % 5 !== 0) d -= 0.03; R.runda++; R.ost = cena; R.log.push({ kto: 'my', t: `${tal(cena)}` }); if (d <= 0) return zamknijRozmowe(k, R, cena);
    const b = kubel(d); R.mina = X.styl === 'poker' ? 3 : X.styl === 'aktor' ? Math.min(5, b + 1) : b; mow(R, ZDANIA.mina[X.styl === 'aktor' ? Math.min(5, b + 1) : X.styl === 'poker' ? 3 : b], k);
    if (ubyloCierpliwosci(k, R, b >= 5 ? (X.styl === 'nerwowy' ? 3 : 2) : 1)) return zrywa(k, R, b >= 4); R.ofe = Math.round(R.ofe + (R.gran - R.ofe) * (R.cierp === 1 ? 0.5 : 0.26)); if (R.runda % 2 === 0) zdanie(k, R); return tak('', { mina: R.mina });
  }
  function argument(k, a) {
    if (!trwa(k)) return nie('Nikt nie siedzi przy stole.'); const R = k.g.roz, n = R.reka.indexOf(a); if (n < 0) return nie('Nie masz tej karty.'); const t = a.replace('+', ''), X = KTO[R.kto]; if (R.uzyte.includes(t)) return nie('Ten argument już tu padł.');
    R.reka.splice(n, 1); R.uzyte.push(t); R.log.push({ kto: 'my', t: TEMATY[t].kw }); if (k.g.r.reka && a === t) { const q = k.g.r.reka.indexOf(t); if (q >= 0) k.g.r.reka.splice(q, 1); }
    const stary = (k.g.pamiec[R.kto] || []).includes(t) ? 0.5 : 1; let sk;
    if (X.cz.includes(t)) { R.gran += R.s * R.ref * 0.13 * stary; R.ofe += R.s * R.ref * 0.1 * stary; R.nastr = Math.min(3, R.nastr + 1); R.mina = 1; sk = 'trafil'; if (!R.slady.some(s => s.t === t)) R.slady.push({ w: 'cz', t }); }
    else if (X.dr === t) { R.gran -= R.s * R.ref * 0.07; R.nastr = Math.max(-2, R.nastr - 1); R.mina = 4; sk = 'zle'; if (!R.slady.some(s => s.t === t)) R.slady.push({ w: 'dr', t }); }
    else { R.gran += R.s * R.ref * 0.02; R.mina = 3; sk = 'pudlo'; }
    R.gran = Math.round(R.gran); R.ofe = Math.round(R.ofe); mow(R, ZDANIA[sk], k); if (ubyloCierpliwosci(k, R, sk === 'trafil' ? 0 : sk === 'zle' ? 2 : 1)) return zrywa(k, R, true); return tak('', { sk });
  }
  function zapytaj(k) { if (!trwa(k)) return nie('Nikt nie siedzi przy stole.'); const R = k.g.roz; if (R.cierp <= 1) return nie('Rozmówca już zbiera papiery.'); R.log.push({ kto: 'my', t: '„A co słychać poza interesami?”' }); R.cierp--; zdanie(k, R, true); return tak(''); }
  function milcz(k) { if (!trwa(k)) return nie('Nikt nie siedzi przy stole.'); const R = k.g.roz, st = KTO[R.kto].styl; if (R.milcz) return nie('Drugi raz ta cisza nie zadziała.'); if (R.cierp <= 1) return nie('Rozmówca już zbiera papiery.'); R.milcz = 1; R.cierp--; const q = st === 'nerwowy' ? 0.75 : st === 'poker' ? 0.12 : 0.42; R.ofe = Math.round(R.ofe + (R.gran - R.ofe) * q); R.log.push({ kto: 'opis', t: 'Cisza. Słychać wentylator.' }); R.log.push({ kto: 'on', t: st === 'poker' ? '…' : `No dobrze. ${tal(R.ofe)}` }); return tak(''); }
  function kapelusz(k) {   // wstać od stołu: albo zawołają z lepszą ofertą, albo nie
    if (!trwa(k)) return nie('Nikt nie siedzi przy stole.'); const R = k.g.roz, X = KTO[R.kto]; if (R.kapel) return nie('Kapelusz już raz wędrował na głowę.'); R.kapel = 1; R.log.push({ kto: 'opis', t: 'Bierzesz kapelusz i wstajesz.' });
    if (R.nastr >= 1 || X.cz.includes('czas') || X.styl === 'nerwowy') { R.ofe = Math.round(R.ofe + (R.gran - R.ofe) * 0.7); R.cierp = Math.max(1, R.cierp - 1); R.log.push({ kto: 'on', t: `Proszę usiąść! ${tal(R.ofe)} i kawa.` }); return tak('', { wraca: true }); }
    return zrywa(k, R, false);
  }
  const bierz = k => (trwa(k) ? k.g.roz.s < 0 && k.g.roz.ofe > k.g.kasa ? nie('Nie masz tylu pieniędzy.') : zamknijRozmowe(k, k.g.roz, k.g.roz.ofe) : nie('Nikt nie siedzi przy stole.')), odejdz = k => (trwa(k) ? zrywa(k, k.g.roz, false) : nie('Nikt nie siedzi przy stole.'));
  const PO = {}; const poRozmowie = (k, R) => { if (PO[R.typ]) PO[R.typ](k, R); };
  const wstan = k => { if (trwa(k)) return nie('Rozmowa trwa.'); k.g.roz = null; sprawdzKoniec(k); return tak(''); };
  // bot przy stole: korzysta tylko z tego, co widać (mina, oferta, zdania); prog = najgorsza cena, na jaką się zgadza
  function botRozmowa(k, { prog, wiz } = {}) {
    let R = k.g.roz, straz = 0, hi = null; if (!R) return; const s = R.s, lep = (a, b) => s * (a - b) > 0; let P0 = Math.round(R.ref * (s > 0 ? 1.4 : 0.66));
    while (!R.koniec && straz++ < 40) {
      const cz = R.slady.filter(x => x.w === 'cz').map(x => x.t), kar = R.reka.find(a => cz.includes(a.replace('+', '')) && !R.uzyte.includes(a.replace('+', ''))); if (kar) { argument(k, kar); if (hi !== null) P0 = Math.round(P0 + s * R.ref * 0.1); continue; }
      if (R.cierp >= 5 && cz.length < 2 && !R.pyt) { R.pyt = 1; zapytaj(k); continue; }
      if (R.cierp <= 2 && !R.milcz && R.cierp > 1 && KTO[R.kto].styl !== 'poker') { milcz(k); continue; }
      if (R.cierp <= 1) { if (prog === undefined || !lep(prog, R.ofe)) bierz(k); else podaj(k, prog); continue; }
      if (hi !== null) { const krok = { 5: 0.34, 4: 0.2, 3: 0.12, 2: 0.06 }[KTO[R.kto].styl === 'aktor' ? Math.max(2, R.mina - 1) : R.mina] || 0.1; P0 = Math.round(R.ost - s * R.ref * (krok + (wiz ? 0.05 : 0))); }
      if (!lep(P0, R.ofe)) { if (prog === undefined || !lep(prog, R.ofe)) bierz(k); else odejdz(k); continue; } if (prog !== undefined && lep(prog, P0)) P0 = prog; hi = P0; podaj(k, P0);
    }
    if (!R.koniec) odejdz(k); delete R.pyt; k.g.roz = null;
  }

  // ---- Dziennik dostaw i listy od ludzi ---------------------------------------------------------------------------------------------------------------------------
  // LISTY: przychodzą, gdy towar tw (z listy) trafił do portu port (albo gdziekolwiek); s = +1 dobry, −1 zły; {n} = ile skrzyń
  const LISTY = [
    { id: 'goraczka', tw: ['leki'], port: 'misja', s: 1, od: 'Siostra Perpetua, Timbala', t: 'Piszę na odwrocie karty gorączkowej, bo ta karta już nie jest potrzebna. Chłopiec wyszedł wczoraj ze szpitala na własnych nogach i od razu spadł z płotu. Leki doszły wszystkie ({n}). Płot też naprawimy.' },
    { id: 'prad', tw: ['generator'], s: 1, od: 'Kofi, elektryk z przypadku', t: 'Generator stoi. Działa lodówka na szczepionki, lampa nad stołem i radio. Doktor pozwala na radio tylko wtedy, gdy nikt nie operuje. Dlatego ludzie proszą, żeby operować mniej.' },
    { id: 'woda', tw: ['filtry'], s: 1, od: 'Szkoła nad kanałem', t: 'Dzieci zmierzyły filtr linijką i narysowały go w przekroju. Woda jest przezroczysta. Najmłodsi uważają, że jest zepsuta, bo nic w niej nie widać.' },
    { id: 'koc', tw: ['koce', 'namioty'], s: 1, od: 'Amparo, namiot 41', t: 'Mamy koc w kratę. Nocą śpi pod nim troje, a w dzień jest zasłoną, stołem i sklepem. Mąż mówi, żeby podziękować osobie, która wybrała kratę.' },
    { id: 'maka', tw: ['maka'], s: 1, od: 'Piekarnia przy studni', t: 'Mąka była dobra, tylko jeden worek pachniał morzem. Zrobiliśmy z niego chleb dla rybaków. Nie zauważyli.' },
    { id: 'fortepian', tw: ['fortepian'], s: 1, od: 'Wdowa Abarca', t: 'Fortepian przetrwał morze, dźwig i mojego szwagra na schodach. Brakuje jednego klawisza, tego najwyższego. I tak nikt go nie lubił.' },
    { id: 'rower', tw: ['rowery'], s: 1, od: 'Listonosz z trzech wsi', t: 'Dzięki rowerowi obchodzę trzy wsie zamiast jednej. Dlatego ten list szedł tylko dziewięć dni.' },
    { id: 'szycie', tw: ['szycie'], s: 1, od: 'Szwalnia „Jutro”', t: 'Uszyłyśmy sztandar straży pożarnej, dwie suknie ślubne i jedną trumienną poduszkę. Wszystko w tym samym tygodniu, u tej samej rodziny.' },
    { id: 'zegar', tw: ['zegary'], s: 1, od: 'Naczelnik stacji', t: 'Kukułka spóźnia się o cztery minuty. Przesunęliśmy rozkład jazdy, bo kukułkę widać z peronu.' },
    { id: 'mlyn', tw: ['a', 'narzedzia'], s: -1, od: 'Nauczyciel z Młyna', t: 'W szkole mamy teraz jedną klasę, bo druga nie ma ściany. Na skrzyni, z której zrobiliśmy tablicę, jest numer partii i kotwica. Dzieci pytają, co to za statek. Mówię, że jeszcze nie wiem.' },
    { id: 'most', tw: ['mozdzierz'], s: -1, od: 'Przewoźnik znad Osy', t: 'Mostu nie ma od wtorku. Wożę ludzi łodzią, za darmo, bo nie mają. Wczoraj woziłem całe wesele, a dzisiaj tych samych ludzi z powrotem, już bez muzyki.' },
    { id: 'pusto', tw: ['b', 'a'], s: -1, od: 'Bez podpisu', t: 'Mój brat miał dwadzieścia lat i mówił, że wróci na żniwa. Żniwa były. Skrzynka po państwa towarze służy nam za ławkę. Siadamy na zmianę.' },
    { id: 'drut', tw: ['drut'], s: -1, od: 'Pasterz spod przełęczy', t: 'Kozy nie rozumieją drutu. Dwie już nie muszą. Proszę powiedzieć, po której stronie mam mieć pastwisko, bo linia chodzi szybciej niż ja.' },
    { id: 'radio', tw: ['radia'], s: -1, od: 'Telefonistka z Amarry', t: 'Od kiedy obie strony mają te same radia, słyszą się nawzajem. Wczoraj przez godzinę grali sobie walca. Potem ktoś podał współrzędne.' },
    { id: 'helm', tw: ['helmy', 'buty'], s: 1, od: 'Rekrut Bastián', t: 'Hełm ma wgniecenie z lewej. Bez hełmu miałbym je ja. Matka kazała podziękować i zapytać, czy sprzedajecie też bilety powrotne.' },
    { id: 'apteka', tw: ['leki'], port: 'oslow', s: 1, od: 'Sanitariuszka Frontu', t: 'Leżał u nas chłopak z tamtej strony. Dostał te same tabletki co nasi. Wyzdrowiał i zostawił adres. Pisze ładniej niż strzelał.' },
    { id: 'apteka2', tw: ['leki'], port: 'velmoria', s: 1, od: 'Oddział dziecięcy, Velmoria', t: 'Światło mamy cztery godziny na dobę i wtedy czytamy nazwy na pudełkach. Dzieci bawią się w statek. Kapitana gra zawsze ta, która najgłośniej kaszle.' },
    { id: 'junta', tw: ['a', 'b', 'mozdzierz'], port: 'velmoria', s: -1, od: 'Ktoś z Velmorii', t: 'W nocy przyszła dostawa. W dzień zamknęli uniwersytet. Wiem, że jedno może nie mieć nic wspólnego z drugim. Piszę, bo może ma.' },
    { id: 'konserwy', tw: ['konserwy'], s: 1, od: 'Latarnik z Puerto Nada', t: 'Groszek, groszek, groszek i jedna puszka bez etykiety. Trzymam ją na święta. Dała mi więcej radości niż telewizor.' },
    { id: 'cement', tw: ['cement'], s: 1, od: 'Rada wsi Dolna Osa', t: 'Mamy nowy fundament szkoły. Szkoły jeszcze nie, ale fundament jest taki, że ludzie przychodzą na nim stać.' },
    { id: 'czesci', tw: ['czesci'], s: 1, od: 'Szofer karetki', t: 'Wasza skrzynia biegów pasuje. Trójka wchodzi z krzykiem, ale wchodzi. Od poniedziałku dwanaście kursów.' }
  ];
  const ZLE_TW = ['a', 'b', 'mozdzierz', 'narzedzia', 'drut'];
  function dostawa(k, port, t, n, kto) { if (!n) return; const g = k.g, o = g.dz.find(x => x.nr === k.nr && x.port === port && x.t === t && x.kto === (kto || '')); if (o) o.n += n; else g.dz.push({ nr: k.nr, port, t, n, kto: kto || '' }); g.bilans[T[t].kat] += n; }
  const tresc = l => LISTY.find(x => x.id === l.id);
  function poczta(k, ile) { const g = k.g, l = tasuj(k, LISTY.filter(x => !g.listy.some(y => y.id === x.id))); let n = 0; for (const x of l) { if (n >= ile) break; const d = g.dz.filter(q => x.tw.includes(q.t) && (!x.port || q.port === x.port)); if (!d.length) continue; g.listy.unshift({ id: x.id, n: d.reduce((a, q) => a + q.n, 0), nr: k.nr, nowy: 1 }); n++; } return n; }
  const sumienie = g => g.listy.reduce((a, l) => { a[tresc(l).s > 0 ? 'dobre' : 'zle']++; return a; }, { dobre: 0, zle: 0 });
  const przeczytane = k => { k.g.listy.forEach(l => { delete l.nowy; }); return tak(''); };

  // ---- Przedmioty wujka: na początku rozdziałów 2–8 jeden z trzech ---------------------------------------------------------------------------------------------------
  function wezPrzedmiot(k, id) {
    const g = k.g, r = g.r; if (!g.skrz || !g.skrz.includes(id)) return nie('Tego nie ma w szufladzie.'); g.przedm.push(id); g.skrz = null;
    if (id === 'worki') r.darmo = 1; if (id === 'termos') r.szt.kawa += 2; if (id === 'stempel') r.szt.papiery += 3; if (id === 'medal') { r.zauf.A++; r.zauf.B++; } if (id === 'farba') r.farba++; if (id === 'beczka') r.paliwo += 14; if (id === 'blankiet') r.blank += 2; if (id === 'teczka') r.teczki++; if (id === 'weksel') g.kasa += 50; if (id === 'koperta') g.kasa += 45;
    if (id === 'worki' && k.nr === 3) dajCebule(k); return tak(PRZEDM[id].n);
  }
  const szuflada = k => { k.g.skrz = tasuj(k, Object.keys(PRZEDM).filter(p => PRZEDM[p].nr === k.nr)); };

  // ============================================================================
  //  ROZDZIAŁ 1 – rejsy handlowe: rynek, zlecenia frachtowe, pogoda, paliwo. Te same ruchy w porcie i na morzu służą rozdziałowi 8.
  // ============================================================================
  const FRACHT = {
    fortepian: ['Wdowa Abarca chce grać. Sąsiedzi jeszcze nie wiedzą.', 'Fortepian dla kasyna. Poprzedni przegrano.'], generator: ['Kino pod chmurką: film jest, prądu nie ma.', 'Piekarnia ma dość drewna.'], zegary: ['Naczelnik stacji zamawia kukułki. Punktualne.', 'Prezent dla całej rady miasta. Podobno aluzja.'], szycie: ['Szwalnia „Jutro” zaczyna dziś.', 'Kurs kroju dla wdów i jednego szewca.'],
    rowery: ['Poczta kupuje rowery, bo osioł przeszedł na emeryturę.', 'Klub kolarski, dziewięciu prezesów.'], cement: ['Fundament szkoły. Szkoła później.', 'Falochron, wersja trzecia.'], leki: ['Apteka zamknięta od wtorku, bo pusta.', 'Pilne. Naprawdę, nie jak zwykle.'], koce: ['Schronisko przed zimą.', 'Hotel twierdzi, że poprzednie odeszły same.'],
    namioty: ['Harcerze i ich czterdzieści namiotów. Na razie trzy.', 'Cyrk bez dachu gra tylko w pogodę.'], filtry: ['Studnia oddała ducha.', 'Szkoła pije wodę w kolorze herbaty.'], buty: ['Straż pożarna biega w sandałach.', 'Teatr wystawia sztukę o piechocie.'], maka: ['Wesele na trzy wsie.', 'Piekarz założył się o największy bochenek.'],
    ryby: ['Klasztor pości z rozmachem.', 'Restauracja „Pod Śledziem” nie ma śledzia.'], cebula: ['Zupa dla dwustu osób. Płakać będzie jedna.', 'Kucharz okrętowy, sprawa osobista.'], konserwy: ['Latarnik nie schodzi do sklepu.', 'Wyprawa polarna, ta spóźniona.'], czesci: ['Karetka stoi. Pacjenci też.', 'Autobus szkolny, rocznik nieznany.']
  };
  const PORTY1 = ['rosalba', 'kalver', 'lindholm', 'dryf', 'kastelo', 'verde', 'nada', 'qasr', 'misja'];
  function nowyRynek(k, porty, bezBroni) { const r = {}; porty.forEach(p => { r[p] = {}; Object.keys(T).forEach(t => { const tani = PORTY[p].tani.includes(t); if (bezBroni && (T[t].zak || ['helmy', 'radia', 'drut'].includes(t))) return; r[p][t] = { il: tani ? rzut(k, 4, 7) : 0, m: KG.zaokr(0.9 + los(k) * 0.22, 2), nac: 0 }; }); }); return r; }
  const wiesc = (k, p, t) => { const r = k.g.r; return (r.wiesci || []).filter(w => w.p === p && w.t === t && r.dzien <= w.do && r.dzien >= w.od).reduce((a, w) => a * w.x, 1); };
  const cenaKupna = (k, p, t) => Math.max(1, Math.round(T[t].c * 0.76 * k.g.r.rynek[p][t].m * (ma(k, 'dlug') && T[t].kat === 'bron' ? 0.9 : 1)));
  const cenaSprz = (k, p, t, u) => { const q = k.g.r.rynek[p][t]; if (!q) return 0; return Math.max(1, Math.round(T[t].c * (PORTY[p].drogi.includes(t) ? 1.34 : PORTY[p].tani.includes(t) ? 0.6 : 0.92) * q.m * wiesc(k, p, t) * Math.pow(0.91, q.nac) * (u ? 0.5 : 1))); };
  function dodajZlecenia(k, port, ile) {
    const g = k.g, r = g.r, cele = Object.keys(r.rynek).filter(p => p !== port);
    for (let i = 0; i < ile; i++) { const d = wybierz(k, cele), t = wybierz(k, Object.keys(FRACHT).filter(t => !PORTY[d].tani.includes(t))), pl0 = T[t].f.length, n = pl0 >= 4 ? 1 : rzut(k, 2, pl0 === 1 ? 4 : 3), o = ODL[port][d], placa = Math.round((8 + T[t].c * n * 0.18 + pl0 * n * o / 100 * 0.95 + o / 100 * 2.6) * (0.9 + los(k) * 0.35)), zap = Math.ceil(o / 120) + rzut(k, 3, 8);
      r.zlec.push({ id: ++g.licz, t, n, z: port, do: d, placa, termin: r.dzien + zap, stan: 'wolne', op: wybierz(k, FRACHT[t]) }); }
  }
  function odswiezPort(k) {   // nowe zlecenia i towar po kilku dniach nieobecności
    const g = k.g, r = g.r, p = r.port, o = r.byl[p], ile = o === undefined ? 3 : r.dzien - o >= 5 ? 2 : r.dzien - o >= 3 ? 1 : 0; r.zlec = r.zlec.filter(z => z.stan !== 'wolne' || (z.termin > r.dzien && !(z.z === p && ile > 1))); if (r.fracht) dodajZlecenia(k, p, Math.min(ile, 4 - r.zlec.filter(z => z.stan === 'wolne' && z.z === p).length));
    if (o !== undefined) Object.keys(r.rynek[p]).forEach(t => { const q = r.rynek[p][t], d = r.dzien - o; q.nac = Math.max(0, q.nac - d * 0.55); if (PORTY[p].tani.includes(t)) q.il = Math.min(7, q.il + Math.floor(d / 2)); q.m = KG.zaokr(ogr(q.m + (los(k) - 0.5) * 0.12, 0.8, 1.25), 2); }); r.byl[p] = r.dzien;
  }
  const naStatku = (k, f) => k.g.L.sk.filter(f).concat(k.g.keja.filter(f));
  function kup(k, t, n = 1) { const g = k.g, r = g.r, q = r.rynek && r.rynek[r.port] && r.rynek[r.port][t]; if (!q || q.il < n) return nie('Tyle tu nie ma.'); const c = cenaKupna(k, r.port, t) * n; if (g.kasa < c) return nie('Nie starczy pieniędzy.'); g.kasa -= c; q.il -= n; for (let i = 0; i < n; i++) g.keja.push(nowaSk(k, t, { kup: c / n })); return tak(`${T[t].n}: ${n} za ${tal(c)}`); }
  // sprzedaż: skrzynia z nabrzeża albo z ładowni; za odkopywanie płaci się dźwigowi 2 tal. od przestawionej skrzyni
  function sprzedaj(k, t, n = 1) {
    const g = k.g, r = g.r; let suma = 0, ile = 0, ruch = 0; for (let i = 0; i < n; i++) { let s = g.keja.filter(x => x.t === t && !x.zl)[0]; if (s) g.keja.splice(g.keja.indexOf(s), 1); else { const l = g.L.sk.filter(x => x.t === t && !x.zl).sort((a, b) => nad(g.L, g.L.sk.indexOf(a)).length - nad(g.L, g.L.sk.indexOf(b)).length); if (!l.length) break; const id = l[0].i; g.zdjete = []; ruch += odkop(k, x => x.i === id); s = g.zdjete[0]; g.zdjete = []; }
      suma += cenaSprz(k, r.port, t, s.uszk); if (s.kup) r.koszt = (r.koszt || 0) + s.kup; r.rynek[r.port][t].nac++; ile++; }
    if (!ile) return nie('Nie masz tego towaru.'); g.kasa += suma - ruch * 2; dostawa(k, r.port, t, ile); return tak(`${T[t].n}: ${ile} za ${tal(suma)}${ruch ? `, dźwig ${tal(ruch * 2)}` : ''}`, { suma, ruch });
  }
  function przyjmij(k, id) { const g = k.g, z = g.r.zlec.find(x => x.id === id); if (!z || z.stan !== 'wolne' || z.z !== g.r.port) return nie('Tego zlecenia tu nie ma.'); z.stan = 'wzięte'; for (let i = 0; i < z.n; i++) g.keja.push(nowaSk(k, z.t, { zl: z.id, dla: z.do })); return tak(`Fracht do: ${PORTY[z.do].n}`); }
  function oddajZlecenie(k, id) { const g = k.g, z = g.r.zlec.find(x => x.id === id); if (!z || z.stan !== 'wzięte' || z.z !== g.r.port || g.keja.filter(s => s.zl === id).length < z.n) return nie('Skrzynie muszą stać na nabrzeżu w porcie nadania.'); g.keja = g.keja.filter(s => s.zl !== id); z.stan = 'wolne'; return tak('Fracht zostaje na miejscu.'); }
  function tankuj(k, n) {
    const g = k.g, r = g.r; n = Math.min(n, r.bak - r.paliwo); if (n <= 0) return nie('Bak jest pełny.'); const c = Math.ceil(n * PORTY[r.port].pal / 10); if (g.kasa < c) return nie('Nie starczy pieniędzy.'); g.kasa -= c; r.paliwo += n; return tak(`Paliwo +${n} za ${tal(c)}`);
  }
  function kredens(k) { const g = k.g, r = g.r; if (r.paliwo >= 30) return nie('Paliwa jeszcze starcza.'); r.paliwo += 30; r.dzien += 2; wpis(k, 'Paliwo na kredyt za dwa dni malowania dźwigu.', 'zle'); poDniach(k); return tak('+30 paliwa, dwa dni pracy w porcie'); }
  const MORSKIE = [   // zdarzenia na morzu: [tekst, skutek]
    ['Bogusz łowi tuńczyka. Dwa dni zupy, za to kucharz milczy. Oszczędność na prowiancie.', { kasa: 6 }], ['Dryfująca skrzynia. W środku konserwy bez etykiet.', { sk: 'konserwy' }], ['Salome znajduje drugi bieg pompy. Nikt nie wiedział, że jest pierwszy.', { paliwo: 6 }], ['Linnea łapie mecz z trzech stacji naraz. Wygrywają wszyscy.', {}],
    ['Rozbitek na tratwie z parasolem. Płaci za podwózkę i prosi, żeby nie wracać tą samą drogą.', { kasa: 12 }], ['Pękł wąż paliwowy. Ugo zatyka go swoim szalikiem.', { paliwo: -5 }], ['Delfiny. Płyną obok godzinę i odchodzą bez słowa.', {}], ['Mewy zjadają drugie śniadanie i część map.', { kasa: -4 }],
    ['Mijacie jacht barona Morvaya. Orkiestra na pokładzie gra walca. Nikt nie macha.', {}], ['Worek cebuli wypada z żurawia prosto do zupy. Kuk uważa to za znak.', {}], ['Rybacy wymieniają kosz ryb na nowiny.', { sk: 'ryby' }], ['W maszynowni ktoś mieszka. To kot. Dostaje etat.', {}], ['Mgła. Ugo prowadzi na węch i trafia.', {}], ['Za rufą zostaje kapelusz wujka. Po godzinie dogania statek.', {}]
  ];
  function poDniach(k) { const r = k.g.r; if (r.poDniach) (ROZ[k.nr].poDniach || (() => {}))(k); sprawdzKoniec(k); }
  function plyn(k, cel, tryb = 'normalnie', omijaj) {
    const g = k.g, r = g.r, p = planRejsu(k, cel, tryb, omijaj); if (!p) return nie('Już tu cumujesz.'); if (!r.rynek[cel]) return nie('Tam teraz nie płyniemy.'); if (p.paliwo > r.paliwo) return nie(`Paliwa trzeba ${p.paliwo}, w baku jest ${r.paliwo}.`); if (Math.abs(statek(g.L).trim) > 2) return nie('Kapitan portu nie wypuści statku z takim przechyłem.');
    if (g.keja.length) { r.mag[r.port] = (r.mag[r.port] || []).concat(g.keja); g.keja = []; } const zd = []; r.byl[r.port] = r.dzien; r.paliwo -= p.paliwo; r.dzien += p.dni; const z = r.port; r.port = cel; r.rejsy = (r.rejsy || 0) + 1;
    if (p.szkody) { const u = zniszcz(k, p.szkody); if (u.length) { zd.push({ t: `Sztorm. Uszkodzone: ${u.map(t => T[t].n.toLowerCase()).join(', ')}.`, zle: 1 }); } } else if (p.maks >= 2) zd.push({ t: 'Sztorm. Skrzynie ani drgnęły.' });
    if (szansa(k, 0.42)) { const [t, s] = wybierz(k, MORSKIE); if (s.kasa) g.kasa = Math.max(0, g.kasa + s.kasa); if (s.paliwo) r.paliwo = ogr(r.paliwo + s.paliwo, 0, r.bak); if (s.sk) g.keja.push(nowaSk(k, s.sk)); zd.push({ t: t + (s.kasa ? ` ${KG.znak(s.kasa)} tal.` : '') + (s.paliwo ? ` Paliwo ${KG.znak(s.paliwo)}.` : '') }); }
    g.keja = g.keja.concat(r.mag[cel] || []); delete r.mag[cel]; zd.push(...przybicie(k)); wpis(k, `${PORTY[z].n} → ${PORTY[cel].n}, ${dni(p.dni)}.`); zd.forEach(x => wpis(k, x.t, x.zle ? 'zle' : x.dobre ? 'dobre' : '')); odswiezPort(k); poDniach(k); return tak(`${PORTY[cel].n}, dzień ${r.dzien}`, { zd, plan: p });
  }
  function przybicie(k) {
    const g = k.g, r = g.r, p = r.port, zd = [];
    if (PORTY[p].clo) { const z = g.L.sk.filter((s, i) => T[s.t].zak && !nad(g.L, i).length); if (z.length) { g.L.sk = g.L.sk.filter(s => !z.includes(s)); osiadz(g.L); const kara = Math.min(g.kasa, 15 * z.length); g.kasa -= kara; r.wpadki = (r.wpadki || 0) + z.length; zd.push({ t: `Cło: na samym wierzchu leży ${skrzyn(z.length)} zakazanego towaru. Leżało. Kara ${tal(kara)}`, zle: 1 }); } }
    r.zlec.filter(z => z.stan === 'wzięte' && z.do === p).forEach(z => { g.zdjete = []; const ruch = odkop(k, s => s.zl === z.id); const s = g.zdjete.concat(g.keja.filter(x => x.zl === z.id)); g.zdjete = []; g.keja = g.keja.filter(x => x.zl !== z.id); if (!s.length) return; const poz = r.dzien > z.termin, u = s.filter(x => x.uszk).length, pl0 = Math.max(0, Math.round(z.placa * s.length / z.n * (poz ? 0.5 : 1) * (1 - 0.4 * u / s.length)) - ruch * 2); g.kasa += pl0; z.stan = 'oddane'; r.oddane = (r.oddane || 0) + 1; dostawa(k, p, z.t, s.length); zd.push({ t: `${T[z.t].n} na miejscu: +${tal(pl0)}${poz ? ' Po terminie, więc połowa.' : ''}${u ? ` Uszkodzone: ${u}.` : ''}${ruch ? ` Dźwig przestawia ${skrzyn(ruch)} (−${tal(ruch * 2)}).` : ''}`, dobre: 1 }); });
    return zd;
  }
  function czekaj(k) { const r = k.g.r; r.dzien++; odswiezPort(k); poDniach(k); return tak('Dzień w porcie.'); }
  function splac(k) { const g = k.g, r = g.r; if (k.nr !== 1) return nie('Nie ma czego spłacać.'); if (g.kasa < r.cel) return nie(`Brakuje ${tal(r.cel - g.kasa)}`); g.kasa -= r.cel; g.depozyt += g.kasa; KG.wygrana(k, r.dzien <= r.koniec * 0.72 ? 3 : r.dzien <= r.koniec * 0.88 ? 2 : 1, `Dług spłacony w dniu ${r.dzien}. Kapitan portu liczy pieniądze trzy razy i oddaje akt własności razem z kotem.`); return tak('Dług spłacony.'); }

  // bot kupca: porównuje porty po zysku na dzień i ładuje statek
  function botKupiec(k) {
    const g = k.g, r = g.r; if (g.kasa >= r.cel) { splac(k); return; }
    const mam = {}; naStatku(k, s => !s.zl).forEach(s => { mam[s.t] = (mam[s.t] || 0) + 1; }); const porty = Object.keys(r.rynek);
    const naj = t => Math.max(...porty.filter(p => p !== r.port).map(p => (cenaSprz(k, p, t) - ODL[r.port][p] / 100 * 1.2)));
    for (const t in mam) while (mam[t] > 0 && cenaSprz(k, r.port, t) >= naj(t) * 0.8) { sprzedaj(k, t, 1); mam[t]--; } if (g.kasa >= r.cel) { splac(k); return; }
    let bn = null; for (const c of porty) { if (c === r.port) continue; const o = ODL[r.port][c], d = Math.max(1, Math.round(o / 125)); if (r.dzien + d > r.koniec) continue; let zysk = -o / 100 * 3.4, pl0 = 0; const lst = [], zl = [];
      for (const s of g.L.sk) if (s.dla === c) { const z = r.zlec.find(z => z.id === s.zl); zysk += z.placa / z.n * (r.dzien + d > z.termin ? 0.5 : 1); }
      for (const z of r.zlec) if (z.stan === 'wolne' && z.z === r.port && r.dzien + d + (z.do === c ? 0 : Math.ceil(ODL[c][z.do] / 120)) <= z.termin && (z.do === c || ODL[r.port][z.do] > o)) { zl.push(z.id); if (z.do === c) zysk += z.placa; else zysk += z.placa * 0.45; pl0 += T[z.t].f.length * z.n; }
      const tow = PORTY[r.port].tani.filter(t => r.rynek[r.port][t]).map(t => ({ t, k: cenaKupna(k, r.port, t), s: cenaSprz(k, c, t) })).filter(x => x.s > x.k + 1).sort((a, b) => (b.s - b.k) / T[b.t].f.length - (a.s - a.k) / T[a.t].f.length); let kasa = g.kasa - 12; const wol = 50 - statek(g.L).pola;
      for (const x of tow) { let n = 0, s = x.s; while (n < r.rynek[r.port][x.t].il && kasa >= x.k && s > x.k && pl0 + T[x.t].f.length <= wol) { n++; kasa -= x.k; zysk += s - x.k; s *= 0.91; pl0 += T[x.t].f.length; } if (n) lst.push([x.t, n]); }
      for (const t in mam) { let s = cenaSprz(k, c, t); for (let i = 0; i < mam[t]; i++) { zysk += s * 0.6; s *= 0.91; } } const oc = zysk / (d + 0.6); if (!bn || oc > bn.oc) bn = { oc, c, lst, zl }; }
    if (!bn) { while (!k.wynik) czekaj(k); return; }
    bn.zl.forEach(id => przyjmij(k, id)); const ust = c => { for (const s of g.keja.slice().sort((a, b) => ((a.dla === c) - (b.dla === c)) || waznosc(b) - waznosc(a))) { const m = miejsce(g.L, s); if (m) postaw(k, s.i, m.r, m.x); } }; ust(bn.c); bn.lst.forEach(([t, n]) => { while (n > 0 && g.kasa > cenaKupna(k, r.port, t) + 10) { if (!kup(k, t, 1).ok) break; n--; const s = g.keja[g.keja.length - 1], m = miejsce(g.L, s); if (m) postaw(k, s.i, m.r, m.x); else { sprzedaj(k, t, 1); break; } } });
    let st = 0; while (Math.abs(statek(g.L).trim) > 2 && g.L.sk.length && st++ < 30) { const w = g.L.sk.filter((s, i) => !nad(g.L, i).length && (s.x > 5) === (statek(g.L).trim > 0))[0] || g.L.sk.filter((s, i) => !nad(g.L, i).length)[0]; zdejmij(k, w.i); }
    let pn = planRejsu(k, bn.c, 'normalnie', true); if (pn.szkody) { const w = planRejsu(k, bn.c, 'wolno', true); if (w.szkody < pn.szkody && w.dni <= pn.dni + 1) pn = Object.assign(w, { wolno: 1 }); } if (r.paliwo < pn.paliwo) tankuj(k, Math.min(r.bak - r.paliwo, Math.max(pn.paliwo - r.paliwo, 45))); if (r.paliwo < pn.paliwo) tankuj(k, pn.paliwo - r.paliwo);
    const w = plyn(k, bn.c, pn.wolno ? 'wolno' : 'normalnie', true); if (!w.ok) { if (r.paliwo < 30) kredens(k); else czekaj(k); }
  }
  const nowyRejs = (k, x) => Object.assign({ port: 'rosalba', dzien: 1, paliwo: 60, bak: 100, zlec: [], wiesci: [], byl: {}, mag: {} }, x);

  // ============================================================================
  //  ROZDZIAŁ 2 – hotel „Pod Trzema Flagami”: cztery wieczory przy stolikach, kupić od jednych, sprzedać drugim
  // ============================================================================
  const HANDEL = { ma: { tanabe: ['radia', 'czesci'], dimitru: ['helmy', 'drut', 'buty'], brandt: ['generator'], zhao: ['szycie', 'czesci'], sabti: ['namioty', 'leki', 'zegary'], achmet: ['rowery'], lindqvist: ['koce', 'filtry'] },
    chce: { okoye: ['leki', 'filtry', 'generator'], moy: ['koce', 'leki', 'buty', 'rowery'], aramburo: ['radia', 'helmy', 'buty', 'drut'], teller: ['radia', 'leki', 'czesci', 'koce', 'helmy'], bellacorte: ['generator', 'zegary', 'koce', 'rowery'], duarte: ['helmy', 'buty', 'szycie', 'namioty'], nkuna: ['czesci', 'generator', 'filtry', 'drut'], petraki: ['zegary', 'szycie', 'namioty', 'rowery'] } };
  const cenaLotu = l => T[l.t].c * l.n;
  function nowyWieczor(k) { const r = k.g.r; r.stoly = r.plan[r.wiecz - 1].filter(id => !r.lot[id].zal); r.rozmow = r.limitR; r.reka = tasuj(k, Object.keys(TEMATY)).slice(0, 6); r.wzrok = wybierz(k, ['Windziarz zapowiada deszcz. Leje od godziny.', 'Orkiestra zna cztery utwory i ma dwanaście bisów.', 'Kelner stawia na stoliku kartkę „zajęte”. Jest nią wizytówka wujka.', 'W holu stoi palma. Za palmą stoi ktoś z gazetą z zeszłego tygodnia.', 'Szatniarka oddaje płaszcze losowo. Nikt się nie skarży.', 'Portier wita wszystkich po nazwisku, tylko nie własnym.']); }
  function przysiadz(k, id) {
    const g = k.g, r = g.r; if (g.roz) return nie('Najpierw skończ rozmowę.'); if (!r.stoly.includes(id)) return nie('Nie ma tej osoby na sali.'); if (r.rozmow <= 0) return nie('Orkiestra pakuje instrumenty. To była ostatnia rozmowa wieczoru.');
    const l = r.lot[id]; r.rozmow--; r.stoly = r.stoly.filter(x => x !== id); siadaj(k, { kto: id, s: l.s, op: { t: l.t, n: l.n }, ref: cenaLotu(l), typ: 'hotel', dane: { id }, reka: r.reka }); return tak('');
  }
  PO.hotel = (k, R) => {
    const g = k.g, r = g.r, l = r.lot[R.dane.id]; if (R.koniec.zerwane) return; l.zal = R.koniec.cena; r.umow++; r.ksiega.unshift({ id: R.dane.id, s: l.s, t: l.t, n: l.n, c: l.zal });
    if (l.s < 0) { g.kasa -= l.zal; r.sklad[l.t] = (r.sklad[l.t] || 0) + l.n; } else r.dowoz.push({ id: R.dane.id, t: l.t, n: l.n, c: l.zal }); wydajSklad(k);
  };
  function wydajSklad(k) { const g = k.g, r = g.r; r.dowoz = r.dowoz.filter(d => { if ((r.sklad[d.t] || 0) < d.n) return true; r.sklad[d.t] -= d.n; g.kasa += d.c; dostawa(k, KTO[d.id].port, d.t, d.n, d.id); return false; }); }
  const zysk2 = k => { const g = k.g, r = g.r; return g.kasa - r.start + Object.entries(r.sklad).reduce((a, [t, n]) => a + Math.round(n * T[t].c * 0.5), 0) + r.dowoz.reduce((a, d) => a + d.c - Math.round(Math.max(0, d.n - 0) * T[d.t].c * 1.35), 0); };
  function dalej2(k) { const r = k.g.r; if (k.g.roz) return nie('Najpierw skończ rozmowę.'); if (r.wiecz >= r.wieczorow) return zamknijHotel(k); r.wiecz++; nowyWieczor(k); return tak(`Wieczór ${r.wiecz}`); }
  function zamknijHotel(k) {
    const g = k.g, r = g.r, z = zysk2(k), w = Object.keys(g.wiz).length; if (z >= r.cel && w >= r.celWiz) { g.depozyt += z; r.koniecZ = z; KG.wygrana(k, z >= r.cel * 1.5 ? 3 : z >= r.cel * 1.2 ? 2 : 1, `Zysk ${tal(z)} Wizytówek: ${w}. Rachunek za oliwki wujek zostawił otwarty, w 1961 roku.`); return tak('Rachunek zamknięty.'); }
    if (r.wiecz < r.wieczorow || r.rozmow > 0 && r.stoly.length && !r.pewne) { if (r.wiecz < r.wieczorow) return nie('Cel jeszcze niezamknięty.'); r.pewne = 1; if (r.stoly.length) return nie('Ktoś jeszcze siedzi na sali. Jeszcze raz, jeśli to na pewno koniec.'); }
    KG.porazka(k, z < r.cel ? `Zysk ${tal(z)} z ${tal(r.cel)} Hotel zatrzymuje walizkę do czasu wyjaśnienia oliwek.` : `Wizytówek: ${w} z ${r.celWiz}. Pieniądze są, tylko nikt nie odbierze telefonu.`); return tak('');
  }
  const mozeZamknac = k => { const r = k.g.r; return zysk2(k) >= r.cel && Object.keys(k.g.wiz).length >= r.celWiz; };
  function start2(k) {
    const g = k.g, sp = tasuj(k, Object.keys(HANDEL.ma)).slice(0, 5), lot = {}; sp.forEach(id => { const t = wybierz(k, HANDEL.ma[id].filter(t => !Object.values(lot).some(l => l.t === t)).concat(HANDEL.ma[id][0]).slice(0, 2)); lot[id] = { s: -1, t, n: Math.max(2, Math.round((85 + los(k) * 45) / T[t].c)) }; });
    const tw = [...new Set(sp.map(id => lot[id].t))]; const licz = Object.fromEntries(tw.map(t => [t, 0])); tasuj(k, Object.keys(HANDEL.chce)).sort((a, b) => HANDEL.chce[a].filter(t => tw.includes(t)).length - HANDEL.chce[b].filter(t => tw.includes(t)).length).forEach(id => { const m = HANDEL.chce[id].filter(t => tw.includes(t)).sort((a, b) => licz[a] - licz[b]); if (!m.length) return; const t = m[0], poj = sp.filter(s => lot[s].t === t).reduce((a, s) => a + lot[s].n, 0); licz[t]++; lot[id] = { s: 1, t, n: Math.max(1, Math.round(poj * (0.45 + los(k) * 0.2))) }; });
    const ucz = Object.keys(lot), W2 = L4(k, 2, 'wieczory'), plan = Array.from({ length: W2 }, () => []); ucz.forEach((id, i) => { const pierw = i < 5 ? i % 3 : (i + 1) % W2; [pierw, (pierw + 1 + rzut(k, 0, W2 - 2)) % W2].forEach(w => { if (!plan[w].includes(id)) plan[w].push(id); }); }); plan.forEach((p, i) => { if (!p.some(id => lot[id].s < 0) && i < W2 - 1) p.push(wybierz(k, sp)); plan[i] = tasuj(k, p).slice(0, 7); });
    g.kasa = L4(k, 2, 'kasa'); g.r = { wiecz: 1, wieczorow: W2, limitR: L4(k, 2, 'rozmow'), plan, lot, sklad: {}, dowoz: [], start: g.kasa, cel: L4(k, 2, 'cel'), celWiz: L4(k, 2, 'wiz'), ksiega: [], umow: 0, reka: [], stoly: [] }; nowyWieczor(k);
  }
  function bot2(k) {
    const g = k.g, r = g.r, brakWiz = () => Object.keys(g.wiz).length < r.celWiz; let st = 0;
    while (!k.wynik && st++ < 60) { if (mozeZamknac(k) && (r.wiecz === r.wieczorow || zysk2(k) >= r.cel * 1.5)) { zamknijHotel(k); break; }
      const l = r.stoly.map(id => { const x = r.lot[id], ref = cenaLotu(x); let w = 0; if (x.s < 0) { if (g.kasa < ref * 0.75) return [id, -1]; const pop = Object.keys(r.lot).filter(b => r.lot[b].s > 0 && r.lot[b].t === x.t && !r.lot[b].zal && r.plan.some((p, i) => i >= r.wiecz - 1 && p.includes(b))).reduce((a, b) => a + r.lot[b].n, 0) + r.dowoz.filter(d => d.t === x.t).reduce((a, d) => a + d.n, 0) - (r.sklad[x.t] || 0); w = Math.min(x.n, pop) / x.n * ref * 0.5 - (x.n - Math.min(x.n, Math.max(0, pop))) * T[x.t].c * 0.25; } else { const mam = r.sklad[x.t] || 0, przyjda = Object.keys(r.lot).some(b => r.lot[b].s < 0 && r.lot[b].t === x.t && !r.lot[b].zal && r.plan.some((p, i) => i >= r.wiecz - 1 && p.includes(b))); w = mam >= x.n ? ref * 0.8 : przyjda && r.wiecz < r.wieczorow ? ref * 0.35 : -1; } return [id, w]; }).sort((a, b) => b[1] - a[1])[0];
      if (r.rozmow > 0 && l && l[1] > 0) { const x = r.lot[l[0]], ref = cenaLotu(x); przysiadz(k, l[0]); botRozmowa(k, { prog: x.s < 0 ? Math.min(g.kasa, Math.round(ref * 0.98)) : Math.round(ref * 0.85), wiz: brakWiz() }); } else dalej2(k); }
    if (!k.wynik) { r.wiecz = r.wieczorow; r.pewne = 1; zamknijHotel(k); }
  }

  // ============================================================================
  //  ROZDZIAŁ 3 – kontrola celna: ładunek zakazany pod legalnym, celnik ma zwyczaje, a ty kilka sposobów na rozproszenie uwagi
  // ============================================================================
  // Zwyczaj: { typ, t: podpowiedź, … }: strefa a–b (włazy), najwyzszy / najnizszy stos, cotrzy, pies, waga, opuk (stuka w podłogę); gl = ile skrzyń w głąb
  const DNA = { dlugie: { n: 'Długie i płytkie', x0: 2, x1: 9, y1: 0 }, glebokie: { n: 'Krótkie i głębokie', x0: 4, x1: 7, y1: 1 } };
  const CELNICY = [
    { id: 'brzuch', n: 'Komisarz Gaspard Lunel', op: 'Dziewiąta rano, już po drugim śniadaniu.', lap: 1, lt: 'Zegarek ma droższy niż biuro. Kopertę przyjmie.', w: { sk: '#e0ab88', wl: '#6b5444', wa: 1, cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'strefa', a: 0, b: 3, gl: 3, t: 'Nie chodzi daleko od drabiny. Drabina stoi przy rufie.' }, { typ: 'najnizszy', gl: 2, t: 'Zagląda tam, gdzie nie trzeba się wspinać: do najniższego stosu.' }, { typ: 'strefa', a: 1, b: 4, gl: 2, t: 'Czasem dochodzi do piątego włazu. Potem siada.' }] },
    { id: 'sluzba', n: 'Aspirantka Noor Dahl', op: 'Trzeci dzień w pracy. Regulamin zna na głos.', lap: 0, lt: 'Kopertę wpisze do protokołu. Z załącznikiem.', w: { sk: '#edc7a6', wl: '#2c1f1a', fr: 'kok', cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'cotrzy', gl: 2, t: 'Otwiera co trzeci właz, bo tak stoi w podręczniku.' }, { typ: 'najwyzszy', gl: 3, t: 'Podręcznik każe zacząć od najwyższego stosu.' }, { typ: 'opuk', t: 'Stuka w podłogę. Tak robił jej instruktor.' }] },
    { id: 'pies', n: 'Sierżant Matteo Ricci i Bemol', op: 'Bemol to ten z ogonem.', lap: 0, lt: 'Kopertę zje pies.', w: { sk: '#cf9b75', wl: '#1f1a18', br: 1, cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'pies', t: 'Pies czuje zakazane skrzynie, jeśli nie stykają się z cebulą albo rybami. Do skrytki nie sięga.' }, { typ: 'strefa', a: 4, b: 7, gl: 2, t: 'Sierżant zagląda tam, gdzie pies usiądzie: na środek.' }, { typ: 'pies', t: 'Bemol lubi obejść ładownię drugi raz.' }] },
    { id: 'waga', n: 'Kontroler Aurel Stancu', op: 'Przyniósł własną miarkę do zanurzenia.', lap: 1, lt: 'Uważa, że liczby wszystko wybaczą. Koperty też liczy.', w: { sk: '#e6b896', wl: '#8d877e', ok: 1, wa: 3, cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'waga', t: 'Mierzy zanurzenie. Gdy zakazane ważą ponad 16 ton, otwiera właz nad nimi, dwie skrzynie w głąb.' }, { typ: 'strefa', a: 8, b: 11, gl: 3, t: 'Zaczyna zawsze od dziobu.' }, { typ: 'najwyzszy', gl: 2, t: 'Najwyższy stos psuje mu rachunek, więc go rozbiera.' }] },
    { id: 'poeta', n: 'Celnik Ignacio Vela', op: 'Pisze wiersze na odwrocie deklaracji.', lap: 0, lt: 'Koperta by go obraziła. Zrobiłby z niej wiersz.', w: { sk: '#c58c64', wl: '#29201c', fr: 'fala', wa: 2, cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'najwyzszy', gl: 2, t: 'Wchodzi na najwyższy stos, bo stamtąd widać morze.' }, { typ: 'strefa', a: 5, b: 9, gl: 2, t: 'Spaceruje między środkiem a dziobem, szukając rymu.' }, { typ: 'opuk', t: 'Wystukuje rytm piętą. Po podłodze.' }] },
    { id: 'babcia', n: 'Inspektor Wilhelmina Oss', op: 'Czterdzieści lat służby. Rocznice obchodzi na ładowniach.', lap: 0, lt: 'Kopertę odda. Pustą.', w: { sk: '#edcdb6', wl: '#d9d5cd', fr: 'kok', ok: 1, cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'strefa', a: 2, b: 9, gl: 3, t: 'Otwiera głęboko, ale tylko między trzecim a dziesiątym włazem.' }, { typ: 'opuk', t: 'Podłogę zna lepiej niż stolarz.' }, { typ: 'najnizszy', gl: 3, t: 'Niski stos uważa za przemyślany. Rozbiera go cały.' }] },
    { id: 'spoznialski', n: 'Kapral Tobias Engel', op: 'Przyszedł za późno na wszystko, także na swój ślub.', lap: 1, lt: 'Spłaca pierścionek. Koperta pomoże.', w: { sk: '#f0cbad', wl: '#c9a256', cz: 'oficer', st: '#37506b' }, naw: [{ typ: 'cotrzy', gl: 1, t: 'Otwiera co trzeci właz, bo na więcej nie ma czasu.' }, { typ: 'strefa', a: 0, b: 11, gl: 2, t: 'Raz strzela na oślep. Czasem trafia.' }, { typ: 'waga', t: 'Mierzy zanurzenie. Gdy zakazane ważą ponad 16 ton, otwiera właz nad nimi, dwie skrzynie w głąb.' }] }
  ];
  const TRASY3 = [['sardak', 'dryf'], ['dryf', 'lindholm'], ['lindholm', 'verde'], ['verde', 'amarra'], ['amarra', 'qasr'], ['kalver', 'kastelo'], ['sardak', 'amarra']];
  const LEGAL3 = ['maka', 'cement', 'konserwy', 'rowery', 'szycie', 'buty', 'koce', 'namioty', 'czesci', 'ryby', 'cebula'];
  const dajCebule = k => { for (let i = 0; i < 3; i++) k.g.keja.push(nowaSk(k, 'cebula')); };
  function nowaPrzeprawa(k) {
    const g = k.g, r = g.r, i = r.i, c = CELNICY.find(x => x.id === r.celnicy[i]), nz = [5, 6, 7, 7][i]; g.L = nowaLad(6, DNA[r.dno]); g.keja = []; r.kontrola = null; r.faza = 'zaladunek'; r.raport = null; r.lapowka = 0;
    const zk = []; for (let j = 0; j < nz; j++) zk.push(zWag(k, [['a', 4], ['b', 4], ['narzedzia', j ? 2 : 1], ['mozdzierz', i ? 2 : 1]])); zk.forEach(t => g.keja.push(nowaSk(k, t)));
    const lg = []; let pol = 0; while (pol < 30) { const t = wybierz(k, LEGAL3); lg.push(t); pol += T[t].f.length; } lg.push('maka', 'konserwy', 'konserwy'); lg.forEach(t => g.keja.push(nowaSk(k, t))); if (r.darmo) dajCebule(k);
    r.znane = tasuj(k, [0, 1, 2]).slice(0, L4(k, 3, 'znane')); r.krokow = 4 + (i > 0 ? 1 : 0) + (i > 2 ? 1 : 0) + L4(k, 3, 'krokow'); r.oferta += nz; r.celnik = c.id; r.wziete = 0;
  }
  function start3(k) { const g = k.g; g.kasa = 34; g.r = { i: 0, dno: 'dlugie', celnicy: ['brzuch', ...tasuj(k, CELNICY.filter(c => c.id !== 'brzuch').map(c => c.id)).slice(0, 3)], trasy: tasuj(k, TRASY3).slice(0, 4), szt: { kawa: L4(k, 3, 'kawa'), papiery: L4(k, 3, 'papiery'), dzwig: L4(k, 3, 'dzwig') }, dost: 0, oferta: 0, wpadki: 0, limit: L4(k, 3, 'wpadki'), cel: L4(k, 3, 'cel') }; nowaPrzeprawa(k); }
  const celnik = k => CELNICY.find(c => c.id === k.g.r.celnik);
  function zmienDno(k, d) { const g = k.g, r = g.r; if (!DNA[d] || r.faza !== 'zaladunek') return nie('Teraz się nie da.'); g.L.sk.slice().forEach(s => { delete s.x; delete s.y; g.keja.push(s); }); r.dno = d; g.L = nowaLad(6, DNA[d]); return tak(DNA[d].n); }
  function popytaj(k) { const g = k.g, r = g.r, b = [0, 1, 2].filter(i => !r.znane.includes(i)); if (!b.length) return nie('Więcej nikt o nim nie wie.'); if (g.kasa < 10) return nie('Barman nie mówi za darmo.'); g.kasa -= 10; r.znane.push(b[0]); return tak(celnik(k).naw[b[0]].t); }
  function dokup(k, t) { const g = k.g; if (!['maka', 'cebula', 'konserwy', 'namioty'].includes(t)) return nie('Tego tu nie sprzedają.'); if (g.kasa < 5) return nie('Nie starczy pieniędzy.'); g.kasa -= 5; g.keja.push(nowaSk(k, t)); return tak(T[t].n); }
  // skrzynie w kolumnie od góry (bez skrytki)
  function warstwy(L, x) { const g = siatka(L), l = []; for (let y = L.h - 1; y >= 0; y--) { const q = g[y][x]; if (q >= 0 && !wDnie(L, x, y) && !l.includes(q)) l.push(q); } return l; }
  const wysokosc = (L, x) => { const g = siatka(L); for (let y = L.h - 1; y >= 0; y--) if (g[y][x] >= 0) return y + 1; return 0; };
  function nastepnyKrok(k) {
    const g = k.g, r = g.r, K = r.kontrola, L = g.L; if (K.dowaz) { const x = K.dowaz; K.dowaz = null; if (L.sk.some(s => s.i === x)) { const s = L.sk.find(s => s.i === x); K.krok = { typ: 'otworz', x: pola(s)[0][0], gl: 2, op: 'Waga się nie zgadza.' }; return; } }
    if (K.n >= r.krokow) { K.krok = null; return; } K.n++; const h = celnik(k).naw[K.kol[(K.n - 1) % K.kol.length]], wys = Array.from({ length: W }, (_, x) => wysokosc(L, x)), kan = f => { const l = []; for (let x = 0; x < W; x++) if (f(x)) l.push(x); return l; };
    const gl = (h.gl || 0) + (h.typ === 'strefa' && k.poz === 'legenda' && K.n % 3 === 0 ? 1 : 0); let x = 0;
    if (h.typ === 'strefa') { const l = kan(x => x >= h.a && x <= h.b && !K.byl.includes(x)); x = wybierz(k, l.length ? l : kan(x => x >= h.a && x <= h.b)); } else if (h.typ === 'najwyzszy') { const m = Math.max(...wys.filter((_, x) => !K.byl.includes(x))); x = wybierz(k, kan(x => wys[x] === m && !K.byl.includes(x))); } else if (h.typ === 'najnizszy') { const w = wys.map((v, x) => (v > 0 && !K.byl.includes(x) ? v : 99)), m = Math.min(...w); x = m === 99 ? 0 : wybierz(k, kan(x => w[x] === m)); } else if (h.typ === 'cotrzy') { K.co = K.co === undefined ? rzut(k, 0, 2) : (K.co + 3) % W; x = K.co; } else if (h.typ === 'opuk') { const d = DNA[r.dno], l = kan(x => x >= d.x0 && x <= d.x1 && !K.stuk.includes(x)); x = wybierz(k, l); K.stuk.push(x); }
    if (['strefa', 'najwyzszy', 'najnizszy', 'cotrzy'].includes(h.typ)) { K.byl.push(x); K.krok = { typ: 'otworz', x, gl }; } else K.krok = { typ: h.typ, x };
  }
  // co celnik znajdzie w tym kroku: numer skrzyni w L.sk albo −1
  function znajdzie(k, kr) {
    const L = k.g.L; if (!kr) return -1; if (kr.typ === 'otworz') { const l = warstwy(L, kr.x).slice(0, kr.gl); return l.find(q => T[L.sk[q].t].zak) ?? -1; }
    if (kr.typ === 'pies') { const g = siatka(L); return L.sk.findIndex(s => T[s.t].zak && !pola(s).every(([x, y]) => wDnie(L, x, y)) && !pola(s).some(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = g[y + b] && g[y + b][x + a]; return q >= 0 && T[L.sk[q].t].won; }))); }
    if (kr.typ === 'opuk') { const g = siatka(L), d = L.dno, q = L.sk.findIndex(s => T[s.t].zak && pola(s).some(([x, y]) => x === kr.x && wDnie(L, x, y))); return q >= 0 && g[d.y1 + 1][kr.x] === -1 ? q : -1; }
    return -1;
  }
  const masaZak = L => L.sk.filter(s => T[s.t].zak).reduce((a, s) => a + T[s.t].w, 0);
  function odprawa(k) { const g = k.g, r = g.r; if (r.faza !== 'zaladunek') return nie('Statek już stoi przy celnym nabrzeżu.'); if (!g.L.sk.length) return nie('Pusta ładownia to najgorsza wymówka.'); if (Math.abs(statek(g.L).trim) > 2) return nie('Kapitan portu nie wypuści statku z takim przechyłem.'); r.wziete = g.L.sk.filter(s => T[s.t].zak).length; r.faza = 'kontrola'; r.kontrola = { n: 0, kol: tasuj(k, [0, 1, 2]), byl: [], stuk: [], krok: null, log: [] }; nastepnyKrok(k); return tak(celnik(k).n); }
  function sztuczka(k, s, kier) {
    const g = k.g, r = g.r, K = r.kontrola; if (r.faza !== 'kontrola' || !K.krok) return nie('Nie ma kogo zagadywać.'); const kr = K.krok;
    if (s === 'koperta') { if (r.lapowka) return nie('Jedna koperta na kontrolę.'); const c = 14; if (g.kasa < c) return nie('Pusta koperta nie działa.'); r.lapowka = 1; if (!celnik(k).lap) { g.kasa -= c; r.krokow++; K.log.push({ t: 'Koperta trafia do protokołu. Kontrola będzie dłuższa.', zle: 1 }); return tak('Nie bierze. Jeden krok więcej.', { zle: 1 }); } g.kasa -= c; K.log.push({ t: 'Koperta znika w mundurze. Celnik ogląda mewy.' }); K.n++; nastepnyKrok(k); poKroku(k); return tak('Dwa kroki kontroli mniej.'); }
    if (!r.szt[s]) return nie('To już wykorzystane.');
    if (s === 'kawa') { r.szt.kawa--; K.log.push({ t: 'Kawa z termosu. Ten krok przepada.' }); nastepnyKrok(k); poKroku(k); return tak('Kawa. Krok przepada.'); }
    if (kr.typ !== 'otworz') return nie('To działa tylko przy otwieraniu włazu.');
    if (s === 'papiery') { r.szt.papiery--; kr.gl--; if (kr.gl <= 0) { K.log.push({ t: 'Nad formularzem mija pół godziny. Właz zostaje zamknięty.' }); nastepnyKrok(k); poKroku(k); } else K.log.push({ t: `Formularz w trzech kopiach. Zajrzy o skrzynię płycej: ${kr.gl}.` }); return tak('Papiery'); }
    if (s === 'dzwig') { const x = kr.x + (kier < 0 ? -2 : 2); if (x < 0 || x >= W) return nie('Tam nie ma już włazu.'); r.szt.dzwig--; kr.x = x; K.log.push({ t: `Ugo stawia hak na włazie. Celnik idzie do numeru ${x + 1}.` }); return tak('Dźwig'); }
    return nie('Nie ma takiej sztuczki.');
  }
  function patrz(k) {   // celnik robi swoje
    const g = k.g, r = g.r, K = r.kontrola; if (r.faza !== 'kontrola' || !K.krok) return nie('Kontrola skończona.'); const kr = K.krok, q = znajdzie(k, kr); let zn = null;
    if (kr.typ === 'waga') { const m = masaZak(g.L); if (m > 16) { const l = g.L.sk.filter(s => T[s.t].zak && !pola(s).every(([x, y]) => wDnie(g.L, x, y))).sort((a, b) => b.y - a.y)[0]; if (l) K.dowaz = l.i; K.log.push({ t: `Zanurzenie nie zgadza się o ${m} ton.`, zle: 1 }); } else K.log.push({ t: 'Zanurzenie prawie się zgadza. „Prawie” wpisano ołówkiem.' }); }
    else if (q >= 0) { const s = g.L.sk[q]; zn = { t: s.t, x: s.x, y: s.y }; g.L.sk.splice(q, 1); osiadz(g.L); r.wpadki++; K.log.push({ t: `Znalezione: ${T[s.t].n}. Protokół rośnie.`, zle: 1 }); }
    else K.log.push({ t: kr.typ === 'otworz' ? `Właz ${kr.x + 1}: ${warstwy(g.L, kr.x).slice(0, kr.gl).map(i => T[g.L.sk[i].t].n.toLowerCase()).join(', ') || 'powietrze'}. W porządku.` : kr.typ === 'pies' ? 'Pies kicha i siada.' : `Stuka przy włazie ${kr.x + 1}. Brzmi jak podłoga.` });
    if (r.wpadki >= r.limit) { r.faza = 'raport'; K.krok = null; KG.porazka(k, `${r.wpadki}. wpadka. Statek zostaje przy celnym nabrzeżu, a ty dostajesz krzesło i lampę.`); return tak('Areszt', { zn }); }
    nastepnyKrok(k); poKroku(k); return tak('', { zn });
  }
  function poKroku(k) {
    const g = k.g, r = g.r, K = r.kontrola; if (K.krok) return; const l = g.L.sk.filter(s => T[s.t].zak), por = r.trasy[r.i][1], li = {}; l.forEach(s => { li[s.t] = (li[s.t] || 0) + 1; }); Object.entries(li).forEach(([t, n]) => dostawa(k, por, t, n)); r.dost += l.length; const z = l.length * 6; g.kasa += z; r.faza = 'raport'; r.raport = { dow: l.length, zab: r.wziete - l.length, zysk: z, port: por, zost: g.keja.filter(s => T[s.t].zak).length };
  }
  function dalej3(k) {
    const g = k.g, r = g.r; if (r.faza !== 'raport') return nie('Najpierw kontrola.'); if (r.i < 3) { r.i++; nowaPrzeprawa(k); return tak(`Przeprawa ${r.i + 1}`); }
    if (r.dost >= r.cel) { g.depozyt += r.dost * 18; KG.wygrana(k, r.dost >= r.cel + 4 && r.wpadki <= 1 ? 3 : r.dost >= r.cel + 2 || !r.wpadki ? 2 : 1, `Dowiezione: ${skrzyn(r.dost)}, wpadki: ${r.wpadki}. W czterech portach statek uchodzi za wyjątkowo nudny.`); } else KG.porazka(k, `Dowiezione: ${skrzyn(r.dost)} z ${r.cel}. Odbiorca przysłał pusty stelaż na wieniec.`); return tak('');
  }
  function zaladuj3(k) {   // bot: skrytka, potem zakazane nisko, w miejscach poza znanymi zwyczajami, legalne na wierzch
    const g = k.g, r = g.r, C = celnik(k), zn = r.znane.map(i => C.naw[i]), zle = x => zn.reduce((a, h) => a + (h.typ === 'strefa' && x >= h.a && x <= h.b ? 1.2 * h.gl / (h.b - h.a + 1) * 2 : h.typ === 'cotrzy' ? 0.3 : 0), 0), pies = zn.some(h => h.typ === 'pies'), wag = zn.some(h => h.typ === 'waga');
    const szkic = d => { zmienDno(k, d); const zak = g.keja.filter(s => T[s.t].zak).sort((a, b) => T[b.t].f.length - T[a.t].f.length); let n = 0; zak.forEach(s => { const m = miejsce(g.L, s, (s, R, x, y, c) => (c.every(([a, b]) => wDnie(g.L, x + a, y + b)) ? -30 : 40)); if (m && m.oc < 0) { postaw(k, s.i, m.r, m.x); n += T[s.t].f.length; } }); return n; };
    const n1 = szkic('dlugie'), n2 = szkic('glebokie'); if (n1 >= n2) szkic('dlugie');
    if (g.kasa >= 24 && r.znane.length < 3) popytaj(k);
    if (pies) g.keja.filter(s => T[s.t].won).slice(0, 2).forEach(s => { const m = miejsce(g.L, s); if (m && m.y < 2) postaw(k, s.i, m.r, m.x); });
    let m0 = masaZak(g.L); g.keja.filter(s => T[s.t].zak).sort((a, b) => T[b.t].w - T[a.t].w).forEach(s => { if (wag && m0 + T[s.t].w > 16) return; const m = miejsce(g.L, s, (s, R, x, y, c) => y * 4 + c.reduce((a, q) => a + zle(x + q[0]), 0) + (pies && !styka(g.L, s.t, R, x, y) ? 12 : 0)); if (!m || m.y + Math.max(...ksztalt(s.t, m.r).map(a => a[1])) > 2 || (pies && !styka(g.L, s.t, m.r, m.x, m.y))) return; postaw(k, s.i, m.r, m.x); m0 += T[s.t].w; });
    const widac = () => { const w = []; for (let x = 0; x < W; x++) { const l = warstwy(g.L, x), i = l.findIndex(q => T[g.L.sk[q].t].zak); w[x] = i < 0 ? 9 : i; } return w; };
    for (const s of g.keja.filter(s => !T[s.t].zak).sort((a, b) => waznosc(b) - waznosc(a))) { const w = widac(), m = miejsce(g.L, s, (s, R, x, y, c) => -[...new Set(c.map(q => x + q[0]))].reduce((a, q) => a + (w[q] < 3 ? 5 - w[q] : 0), 0) + y * 0.6); if (m) postaw(k, s.i, m.r, m.x); }
    let st = 0; while (Math.abs(statek(g.L).trim) > 2 && st++ < 40) { const pr = statek(g.L).trim > 0, w = g.L.sk.filter((s, i) => !nad(g.L, i).length && (s.x > 5) === pr)[0]; if (!w) break; zdejmij(k, w.i); }
  }
  const styka = (L, t, R, x, y) => { const g = siatka(L); return ksztalt(t, R).some(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => { const i = g[y + b + q] && g[y + b + q][x + a + p]; return i >= 0 && T[L.sk[i].t].won; })); };
  function bot3(k) {
    const r = () => k.g.r; let st = 0; while (!k.wynik && st++ < 200) { if (r().faza === 'raport') { dalej3(k); continue; } if (r().faza === 'zaladunek') { zaladuj3(k); if (!odprawa(k).ok) { bosman(k); if (!odprawa(k).ok) { k.g.L.sk = []; bosman(k); odprawa(k); } } continue; }
      const kr = r().kontrola.krok, s = r().szt; if (!kr) { poKroku(k); continue; } if (znajdzie(k, kr) < 0) { patrz(k); continue; }
      if (kr.typ === 'otworz' && s.papiery && znajdzie(k, { ...kr, gl: kr.gl - 1 }) < 0) { sztuczka(k, 'papiery'); continue; } const kie = kr.typ === 'otworz' && s.dzwig ? [-1, 1].find(q => kr.x + q * 2 >= 0 && kr.x + q * 2 < W && znajdzie(k, { ...kr, x: kr.x + q * 2 }) < 0) : 0; if (kie) { sztuczka(k, 'dzwig', kie); continue; }
      if (s.kawa) { sztuczka(k, 'kawa'); continue; } if (!r().lapowka && k.g.kasa >= 14 && celnik(k).lap) { sztuczka(k, 'koperta'); continue; } patrz(k); }
  }

  // ============================================================================
  //  ROZDZIAŁ 4 – dwie strony: wojna o pięć odcinków doliny Osy, jeden statek i trzy przystanie
  // ============================================================================
  const ODCINKI = ['Przełęcz', 'Młyn', 'Most na Osie', 'Dolna Osa', 'Stacja'], STR = { A: { n: 'Amarra', kto: 'aramburo', port: 'amarra' }, B: { n: 'Front Górski', kto: 'teller', port: 'oslow' }, M: { n: 'Misja Timbala', kto: 'okoye', port: 'misja' } };
  const MOC = { buty: 1, helmy: 1, drut: 1, czesci: 1, radia: 2, b: 2, a: 3, mozdzierz: 5 }, SZK = { mozdzierz: 2, a: 1, b: 1 };
  const suma4 = r => r.front.reduce((a, b) => a + b, 0), koszt4 = (k, t) => Math.round(T[t].c * 0.7 * (ma(k, 'dlug') && T[t].kat === 'bron' ? 0.9 : 1) * (k.g.wiz.dimitru && T[t].kat === 'bron' ? 0.96 : 1));
  function zamowienia(k) {
    const g = k.g, r = g.r, sm = suma4(r); const lista = s => { const bieda = ogr(1 + (s === 'A' ? -sm : sm) * 0.045, 0.85, 1.3), poz = {}, ile = rzut(k, 5, 6), bron = Object.keys(MOC); for (let i = 0; i < ile; i++) { const t = zWag(k, bron.map(t => [t, { a: 4, b: 3, mozdzierz: 1 + r.runda * 0.25, radia: 3, helmy: 2, buty: 2, drut: 1.5, czesci: 1.5 }[t]])); poz[t] = (poz[t] || 0) + 1; } return Object.entries(poz).map(([t, n]) => ({ t, n, cena: Math.round(T[t].c * 1.16 * bieda * (0.95 + los(k) * 0.12)), dow: 0 })); };
    r.zam = { A: r.zauf.A > 0 ? { poz: lista('A'), sekt: atak(k, 'A'), mn: 1 } : null, B: r.zauf.B > 0 ? { poz: lista('B'), sekt: atak(k, 'B'), mn: 1 } : null };
    const mp = {}; for (let i = 0; i < 5; i++) { const t = wybierz(k, ['leki', 'leki', 'filtry', 'koce', 'namioty', 'generator']); mp[t] = (mp[t] || 0) + 1; } r.zam.M = { poz: Object.entries(mp).map(([t, n]) => ({ t, n, cena: Math.round(T[t].c * 0.66), dow: 0 })), mn: 1 };
    const sl = sm > 0 ? 'B' : sm < 0 ? 'A' : wybierz(k, ['A', 'B']); r.baron = { s: szansa(k, 0.6) ? sl : sl === 'A' ? 'B' : 'A', m: rzut(k, 2, 4 + Math.floor(r.runda * 0.7)) }; r.targ = 0; r.kart = tasuj(k, Object.keys(TEMATY)).slice(0, 4);
  }
  const atak = (k, s) => { const r = k.g.r, l = ODCINKI.map((_, i) => i).filter(i => (s === 'A' ? r.front[i] < 2 : r.front[i] > -2)); return l.length ? wybierz(k, l) : 0; };
  function start4(k) { const g = k.g; g.kasa = L4(k, 4, 'kasa'); g.L = nowaLad(5); g.keja = []; g.r = { runda: 1, rund: L4(k, 4, 'rundy'), front: [0, 1, 0, -1, 0], zap: { A: 2, B: 2 }, zauf: { A: L4(k, 4, 'zaufanie'), B: L4(k, 4, 'zaufanie') }, kol: ['A', 'M', 'B'], rozejm: 0, konf: 0, szk: 0, start: g.kasa, cel: L4(k, 4, 'cel'), hist: [], raport: null, dost: 0, celR: L4(k, 4, 'pomoc') }; zamowienia(k); }
  const zysk4 = k => k.g.kasa - k.g.r.start + k.g.keja.concat(k.g.L.sk).reduce((a, s) => a + Math.round((s.kup || 0) * 0.5), 0);
  const zostalo4 = (k, s, t) => { const z = k.g.r.zam[s]; if (!z) return 0; const p = z.poz.find(x => x.t === t); return p ? p.n - k.g.keja.concat(k.g.L.sk).filter(x => x.dla === s && x.t === t).length : 0; };
  function kup4(k, s, t) { const g = k.g, r = g.r; if (r.raport) return nie('Statek jest w drodze.'); if (zostalo4(k, s, t) <= 0) return nie('Więcej nie zamawiali.'); const c = koszt4(k, t); if (g.kasa < c) return nie('Nie starczy pieniędzy.'); g.kasa -= c; g.keja.push(nowaSk(k, t, { dla: s, kup: c })); return tak(T[t].n); }
  function zwroc4(k, i) { const g = k.g, n = g.keja.findIndex(s => s.i === i); if (n < 0) return nie('Skrzynia musi stać na nabrzeżu.'); g.kasa += g.keja[n].kup || 0; g.keja.splice(n, 1); return tak('Zwrot do hurtowni.'); }
  function kolejnosc(k, l) { if (l.length !== 3 || !['A', 'B', 'M'].every(x => l.includes(x))) return nie('Trzy przystanie, każda raz.'); k.g.r.kol = l.slice(); return tak(''); }
  const wartZam = (k, s) => k.g.r.zam[s].poz.reduce((a, p) => a + p.n * p.cena, 0);
  function targuj4(k, s) { const g = k.g, r = g.r; if (r.targ) return nie('Na jedną rundę starcza jednej rozmowy.'); if (!r.zam[s] || s === 'M') return nie('Nie ma z kim.'); if (g.roz) return nie('Rozmowa trwa.'); r.targ = 1; siadaj(k, { kto: STR[s].kto, s: 1, op: { zam: s }, ref: wartZam(k, s), gran: wartZam(k, s) * (1.12 + los(k) * 0.14), typ: 'zam4', dane: { s }, reka: r.kart }); g.roz.ofe = Math.round(wartZam(k, s) * 0.98); return tak(''); }
  PO.zam4 = (k, R) => { const z = k.g.r.zam[R.dane.s]; z.mn = R.koniec.zerwane ? (R.cierp <= 0 ? 0.93 : 1) : KG.zaokr(R.koniec.cena / wartZam(k, R.dane.s), 3); };
  // co zobaczy strona s przy rozładunku: cudza broń, nad którą nic nie leży
  const widoczne4 = (L, s) => L.sk.filter((x, i) => x.dla && x.dla !== s && x.dla !== 'M' && T[x.t].kat === 'bron' && !nad(L, i).length);
  function wyplyn4(k) {
    const g = k.g, r = g.r, zd = []; if (g.roz) return nie('Rozmowa trwa.'); if (r.raport) return nie('Statek jest w drodze.'); if (Math.abs(statek(g.L).trim) > 2) return nie('Kapitan portu nie wypuści statku z takim przechyłem.'); let pland = ma(k, 'plandeka') ? 1 : 0; const przed = zysk4(k), S0 = g.kasa;
    g.keja.slice().forEach(s => { g.kasa += Math.round((s.kup || 0) * 0.8); }); g.keja = [];
    r.kol.forEach(s => {
      const z = r.zam[s], X = STR[s]; if (!z) return; if (!g.L.sk.some(x => x.dla === s)) { if (s !== 'M') { r.zauf[s]--; zd.push({ s, t: `${X.n}: statek przepłynął obok. Zaufanie −1.`, zle: 1 }); } return; }
      if (s !== 'M') { const w = widoczne4(g.L, s); if (w.length) { if (pland) { pland = 0; zd.push({ s, t: 'Plandeka zakrywa to, czego nie powinno być widać.' }); } else { r.zauf[s]--; zd.push({ s, t: `${X.n}: na wierzchu leżą skrzynie dla drugiej strony (${w.length}). Zaufanie −1.`, zle: 1 }); } } }
      g.zdjete = []; const ruch = odkop(k, x => x.dla === s), l = g.zdjete; g.zdjete = []; let zar = 0; l.forEach(x => { const p = z.poz.find(p => p.t === x.t); if (p) { p.dow++; zar += p.cena; } if (s !== 'M') { r.zap[s] += MOC[x.t] || 0; r.szk += SZK[x.t] || 0; } }); zar = Math.round(zar * z.mn) - ruch * 2; g.kasa += zar; r.dost += l.length; const li = {}; l.forEach(x => { li[x.t] = (li[x.t] || 0) + 1; }); Object.entries(li).forEach(([t, n]) => dostawa(k, X.port, t, n, X.kto));
      if (s === 'M') { r.rozejm += l.length; r.szk = Math.max(0, r.szk - Math.floor(l.length / 2)); } const cal = z.poz.every(p => p.dow >= p.n); if (cal && s !== 'M' && r.zauf[s] < 6) r.zauf[s]++; zd.push({ s, t: `${X.n}: ${skrzyn(l.length)}, ${KG.znak(zar)} tal.${ruch ? ` Dźwig przestawiał ${skrzyn(ruch)}.` : ''}${cal && s !== 'M' ? ' Komplet. Zaufanie +1.' : ''}`, dobre: 1 });
      const pow = g.keja.slice().sort((a, b) => waznosc(b) - waznosc(a)); pow.forEach(q => { const m = miejsce(g.L, q); if (m) postaw(k, q.i, m.r, m.x); });
    });
    r.zap[r.baron.s] += r.baron.m; const a = r.zap.A + 3, b = r.zap.B + 3, d = a - b + (los(k) - 0.5) * 3, sA = r.zam.A ? r.zam.A.sekt : atak(k, 'A'), sB = r.zam.B ? r.zam.B.sekt : atak(k, 'B'); let ruchF = null;
    if (Math.abs(d) > 1.5) { const s = d > 0 ? 'A' : 'B', q = d > 0 ? sA : sB, il = Math.abs(d) > 6 ? 2 : 1, st = r.front[q]; r.front[q] = ogr(st + (d > 0 ? il : -il), -2, 2); r.szk += il; ruchF = { s, q, il: Math.abs(r.front[q] - st) }; zd.push({ t: `${ODCINKI[q]}: linia przesuwa się na korzyść: ${STR[s].n}.`, front: 1 }); } else zd.push({ t: 'Front stoi. Obie strony strzelają do tych samych drzew.', front: 1 });
    ['A', 'B'].forEach(s => { r.zap[s] = KG.zaokr(r.zap[s] * 0.4, 1); r.zauf[s] = Math.max(0, r.zauf[s]); if (r.zauf[s] === 0 && r.zam[s]) zd.push({ s, t: `${STR[s].n} skreśla statek z listy. Zamówień stąd już nie będzie.`, zle: 1 }); });
    if (Math.abs(suma4(r)) <= 1 && r.rozejm >= r.celR && r.zauf.A > 0 && r.zauf.B > 0) { r.konf++; zd.push({ t: `Dr Okoye sadza obie strony przy jednym stole. Spotkanie ${r.konf} z 2.`, dobre: 1 }); }
    r.hist.push({ sm: suma4(r), zysk: g.kasa - S0 }); if (poczta(k, r.runda % 2 ? 1 : 0)) zd.push({ t: 'W porcie czeka list.', list: 1 }); r.raport = { zd, ruchF, zysk: zysk4(k) - przed }; g.L.sk = []; g.keja = [];
    const sm = suma4(r); if (r.konf >= 2) { g.wyb.wojna = 'rozejm'; r.koniecT = 'rozejm'; } else if (Math.abs(sm) >= 6) { g.wyb.wojna = sm > 0 ? 'A' : 'B'; r.koniecT = 'upadek'; } else if (r.runda >= r.rund) r.koniecT = 'czas'; return tak('', { zd });
  }
  function dalej4(k) {
    const g = k.g, r = g.r; if (!r.raport) return nie('Najpierw rejs.'); r.raport = null; if (!r.koniecT) { r.runda++; zamowienia(k); return tak(`Runda ${r.runda}`); }
    const z = zysk4(k), md = z >= r.cel * 1.4 ? 3 : z >= r.cel * 1.18 ? 2 : 1; g.wyb.szkody = r.szk; g.depozyt += Math.round(Math.max(0, z) / 5);
    if (r.koniecT === 'rozejm') KG.wygrana(k, r.runda <= r.rund - 2 && r.szk < 25 ? 3 : 2, `Rozejm podpisany w rundzie ${r.runda}. Pułkownik i komendantka pożyczyli sobie nawzajem pióro. Jedno pióro nie wróciło. Zysk ${tal(z)}`);
    else { if (!g.wyb.wojna) g.wyb.wojna = 'trwa'; const p = r.koniecT === 'upadek' ? `${STR[g.wyb.wojna].n} bierze całą dolinę.` : 'Wojna trwa dalej, już bez twojego statku.'; if (z >= r.cel) KG.wygrana(k, Math.max(1, md - (r.szk >= 40 ? 1 : 0)), `${p} Zysk ${tal(z)} Zniszczenia we wsiach: ${r.szk}.`); else KG.porazka(k, `${p} Zysk ${tal(z)} z ${tal(r.cel)}`); } return tak('');
  }
  function bot4(k) {
    const g = k.g, pokoj = szansa(k, 0.3); let st = 0; while (!k.wynik && st++ < 40) { const r = g.r; if (r.raport) { dalej4(k); continue; }
      const sm = suma4(r), s1 = r.runda % 2 ? 'A' : 'B', s2 = s1 === 'A' ? 'B' : 'A'; kolejnosc(k, [s1, 'M', s2]); const best = ['A', 'B'].filter(s => r.zam[s]).sort((a, b) => wartZam(k, b) - wartZam(k, a))[0]; if (best) { targuj4(k, best); botRozmowa(k, { prog: Math.round(wartZam(k, best) * 1.01) }); }
      const plan = { A: r.zap.A + (r.baron.s === 'A' ? r.baron.m : 0) + sm * 0.7, B: r.zap.B + (r.baron.s === 'B' ? r.baron.m : 0) - sm * 0.7 };
      const wrzuc = (s, ile) => { const z = r.zam[s]; if (!z) return; const l = []; z.poz.forEach(p => { for (let i = 0; i < p.n; i++) l.push(p); }); l.sort((a, b) => ((b.cena * z.mn - koszt4(k, b.t)) / T[b.t].f.length) - ((a.cena * z.mn - koszt4(k, a.t)) / T[a.t].f.length)); l.slice(0, ile).forEach(p => { if (s !== 'M' && plan[s] - plan[s === 'A' ? 'B' : 'A'] > 4 && MOC[p.t] > 2) return; if (!kup4(k, s, p.t).ok) return; const q = g.keja[g.keja.length - 1], m = miejsce(g.L, q); if (m) { postaw(k, q.i, m.r, m.x); plan[s] += MOC[p.t] || 0; } else zwroc4(k, q.i); }); };
      wrzuc(s2, pokoj ? 4 : 6); wrzuc('M', pokoj ? 5 : 2); wrzuc(s1, pokoj ? 4 : 6); const w = widoczne4(g.L, s1); if (w.length > 0) w.forEach(() => {}); let q = 0; while (Math.abs(statek(g.L).trim) > 2 && q++ < 20) { const pr = statek(g.L).trim > 0, x = g.L.sk.filter((s, i) => !nad(g.L, i).length && (s.x > 5) === pr)[0]; if (!x) break; zdejmij(k, x.i); } wyplyn4(k); }
  }

  // ============================================================================
  //  ROZDZIAŁ 5 – embargo: przepłynąć obok patroli. Szybki statek dymi i widać go z daleka, wolny traci godziny; noc, mgła i wyspy zasłaniają
  // ============================================================================
  const PW = 20, PH = 11, ZASIEG = [1.5, 3, 4.6, 6.2], PAL5 = [0, 1, 3, 6];
  const PRZYST = [{ id: 'szpital', n: 'Szpital', bierze: 'leki, filtry, generatory, mąka, koce' }, { id: 'zatoczka', n: 'Zatoczka', bierze: 'wszystko, najwyżej 4 skrzynie' }, { id: 'junta', n: 'Nabrzeże junty', bierze: 'broń' }];
  const lad5 = (r, x, y) => x < 0 || y < 0 || x >= PW || y >= PH || r.mapa[y][x] === '#', plyt = (r, x, y) => r.mapa[y][x] === '~';
  function losujMape(k) {
    const m = Array.from({ length: PH }, () => Array(PW).fill('.')), WY = [[[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[1, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 1], [1, 0]]];
    [[3, 1], [3, 7], [7, 4], [8, 8], [9, 0], [12, 3], [13, 7], [15, 1]].forEach(([a, b]) => { const w = wybierz(k, WY), x = a + rzut(k, 0, 1), y = b + rzut(k, 0, 1); w.forEach(([p, q]) => { if (m[y + q] && x + p < PW - 2) m[y + q][x + p] = '#'; }); if (szansa(k, 0.55)) { const [p, q] = wybierz(k, w); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v]) => { const Y = y + q + v, X = x + p + u; if (m[Y] && m[Y][X] === '.' && X > 1 && X < PW - 2 && szansa(k, 0.6)) m[Y][X] = '~'; }); } });
    const poz = tasuj(k, [1, 5, 9]), pr = PRZYST.map((p, i) => ({ id: p.id, x: PW - 2, y: poz[i] })); for (let y = 0; y < PH; y++) m[y][PW - 1] = '#'; pr.forEach(p => { m[p.y][PW - 2] = '.'; m[p.y][PW - 3] = '.'; }); [3, 4, 5, 6, 7].forEach(y => { m[y][0] = '.'; m[y][1] = '.'; }); return { mapa: m.map(l => l.join('')), pr };
  }
  const osiag = (mp, x0, y0, plytko) => { const d = { [x0 + ',' + y0]: 0 }, q = [[x0, y0]]; while (q.length) { const [x, y] = q.shift(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = x + a, Y = y + b, s = X + ',' + Y; if (X < 0 || Y < 0 || X >= PW || Y >= PH || d[s] !== undefined || mp[Y][X] === '#' || (mp[Y][X] === '~' && !plytko)) continue; d[s] = d[x + ',' + y] + 1; q.push([X, Y]); } } return d; };
  function sciezka5(mp, a, b, plytko) { const d = osiag(mp, b[0], b[1], plytko), l = []; let [x, y] = a, st = 0; if (d[x + ',' + y] === undefined) return null; while ((x !== b[0] || y !== b[1]) && st++ < 60) { let n = null; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const v = d[(x + p) + ',' + (y + q)]; if (v === undefined) continue; const oc = v + (p && q ? 0.01 : 0); if (!n || oc < n[2]) n = [x + p, y + q, oc]; } [x, y] = n; l.push([x, y]); } return l; }
  const OFERTA5 = [['leki', 'szpital'], ['leki', 'szpital'], ['leki', 'szpital'], ['filtry', 'szpital'], ['filtry', 'szpital'], ['generator', 'szpital'], ['maka', 'szpital'], ['maka', 'szpital'], ['a', 'junta'], ['a', 'junta'], ['b', 'junta'], ['b', 'junta'], ['mozdzierz', 'junta'], ['radia', 'junta']];
  function start5(k) {
    const g = k.g; let M; for (let i = 0; i < 40; i++) { M = losujMape(k); const d = osiag(M.mapa, 0, 5, false); if (M.pr.every(p => d[p.x + ',' + p.y] !== undefined && d[p.x + ',' + p.y] < 26)) break; }
    g.L = nowaLad(4); g.keja = OFERTA5.map(([t, d]) => nowaSk(k, t, { dla: d })); const n = L4(k, 5, 'patrole');
    const r = g.r = { faza: 'zaladunek', mapa: M.mapa, pr: M.pr, x: 0, y: 5, v: 0, t: 0, limit: L4(k, 5, 'tur'), godz: 17, paliwo: L4(k, 5, 'paliwo'), cel: L4(k, 5, 'cel'), dost: 0, dostP: 0, dostB: 0, papiery: L4(k, 5, 'papiery'), boje: L4(k, 5, 'boje'), farba: L4(k, 5, 'farba') + (g.wiz.nkuna ? 1 : 0), patrole: [], mgla: [], wiatr: [KG.zaokr(-0.35 + los(k) * 0.7, 2), KG.zaokr(-0.2 + los(k) * 0.4, 2)], przep: 0, abordaz: null, log: [], slad: [], zat: 0 };
    const wolne = []; for (let y = 0; y < PH; y++) for (let x = 4; x < PW - 1; x++) if (r.mapa[y][x] === '.') wolne.push([x, y]); const dd = osiag(r.mapa, 0, 5, false);
    for (let i = 0; i < n; i++) { const junta = i === 1 || i === 4, x0 = junta ? 14 : 4 + (i * 5) % 11, kand = wolne.filter(([x, y]) => dd[x + ',' + y] !== undefined && x >= x0 - 1 && x <= x0 + (junta ? 4 : 5)), a = wybierz(k, kand), b = tasuj(k, kand).sort((p, q) => Math.abs(Math.hypot(p[0] - a[0], p[1] - a[1]) - 6) - Math.abs(Math.hypot(q[0] - a[0], q[1] - a[1]) - 6))[0], c = wybierz(k, kand); const petla = [a, ...sciezka5(r.mapa, a, b), ...sciezka5(r.mapa, b, c), ...sciezka5(r.mapa, c, a)].slice(0, -1); if (petla.length < 4) { i--; continue; }
      r.patrole.push({ junta, petla, i: rzut(k, 0, petla.length - 1), x: 0, y: 0, tryb: 'petla', cel: null, spok: 0 }); const p = r.patrole[r.patrole.length - 1]; [p.x, p.y] = petla[p.i]; if (p.x < 5) { p.i = petla.findIndex(q => q[0] >= 5); if (p.i < 0) p.i = 0; [p.x, p.y] = petla[p.i]; } }
    for (let i = 0; i < 4; i++) r.mgla.push({ x: rzut(k, 3, 16), y: rzut(k, 1, 9), r: KG.zaokr(1.5 + los(k) * 1.1, 1) });
  }
  const godzina = (r, t = r.t) => (r.godz + t) % 24, noc = (r, t = r.t) => { const h = godzina(r, t); return h >= 20 || h < 5; };
  const wMgle = (r, x, y, t = 0) => r.mgla.some(m => Math.hypot(m.x + r.wiatr[0] * t - x, m.y + r.wiatr[1] * t - y) <= m.r);
  const zasieg = (r, v, x, y, t = r.t, dt = 0) => { let z = ZASIEG[v] * (noc(r, t) ? 0.58 : 1); if (wMgle(r, x, y, dt)) z = Math.min(z, 1.5); return z; };
  const LOS5 = new Map(); let losMapa = null; function widzi(r, x0, y0, x1, y1) { const m = r.mapa.join(''); if (m !== losMapa) { LOS5.clear(); losMapa = m; } const kl = x0 + y0 * 20 + (x1 + y1 * 20) * 220; if (LOS5.has(kl)) return LOS5.get(kl); const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; let w = true; for (let i = 1; i < n; i++) if (r.mapa[Math.round(y0 + (y1 - y0) * i / n)][Math.round(x0 + (x1 - x0) * i / n)] === '#') { w = false; break; } LOS5.set(kl, w); return w; }
  const maksV = k => (statek(k.g.L).masa > 18 ? 2 : 3), plytko5 = k => statek(k.g.L).masa <= 10, paliwo5 = (k, v) => (v === 1 && k.g.r.paliwo < 2 ? 0 : Math.ceil(PAL5[v] * (1 + statek(k.g.L).masa / 60)));   // z pustym bakiem zostaje żagiel z plandeki: jedno pole na godzinę
  function pola5(k) { const g = k.g, r = g.r, d = osiag(r.mapa, r.x, r.y, plytko5(k)), mv = maksV(k), l = []; for (let y = Math.max(0, r.y - 3); y <= Math.min(PH - 1, r.y + 3); y++) for (let x = Math.max(0, r.x - 3); x <= Math.min(PW - 1, r.x + 3); x++) { const v = d[x + ',' + y]; if (v !== undefined && v <= mv && paliwo5(k, v) <= r.paliwo) l.push({ x, y, v, pal: paliwo5(k, v), z: zasieg(r, v, x, y, r.t + 1, 1), widac: r.patrole.some(p => !p.spok && !(p.junta && r.przep > 0) && Math.hypot(p.x - x, p.y - y) <= zasieg(r, v, x, y, r.t + 1, 1) && widzi(r, p.x, p.y, x, y)) }); } return l; }
  function wyrusz5(k) { const g = k.g, r = g.r; if (r.faza !== 'zaladunek') return nie('Już na morzu.'); if (g.L.sk.length < r.cel) return nie(`Potrzeba co najmniej ${skrzyn(r.cel)}.`); if (Math.abs(statek(g.L).trim) > 2) return nie('Z takim przechyłem ster nie sięga wody.'); r.faza = 'rejs'; r.wzieto = g.L.sk.length; g.keja = []; return tak('W morze.'); }
  const kurs5 = (r, p, n) => { const l = []; if (p.tryb !== 'petla') return l; for (let i = 1; i <= n; i++) l.push(p.petla[(p.i + i * 2) % p.petla.length]); return l; };   // gdzie patrol będzie po 1..n turach
  function ruchPatroli(k, v) {
    const g = k.g, r = g.r, zd = []; r.mgla.forEach(m => { m.x = KG.zaokr(m.x + r.wiatr[0], 2); m.y = KG.zaokr(m.y + r.wiatr[1], 2); if (m.x < -1) m.x = PW; if (m.x > PW + 1) m.x = 0; if (m.y < -1) m.y = PH; if (m.y > PH + 1) m.y = 0; }); if (r.przep > 0) r.przep--;
    const Zs = zasieg(r, v, r.x, r.y); r.patrole.forEach((p, i) => {
      const z = [p.x, p.y]; if (p.spok > 0) p.spok--;
      if (p.tryb === 'petla') { p.i = (p.i + (szansa(k, 0.07) ? 0 : 2)) % p.petla.length; [p.x, p.y] = p.petla[p.i]; } else { const s = sciezka5(r.mapa, [p.x, p.y], p.cel, true) || [], kr = p.tryb === 'pogon' && k.poz === 'legenda' && r.t % 2 ? 3 : 2; const q = s[Math.min(kr, s.length) - 1]; if (q) [p.x, p.y] = q; if (p.x === p.cel[0] && p.y === p.cel[1]) { p.szuka = (p.szuka || 0) + 1; if (p.tryb === 'powrot' || p.szuka > 1) { if (p.tryb === 'powrot') { p.tryb = 'petla'; p.i = Math.max(0, p.petla.findIndex(a => a[0] === p.x && a[1] === p.y)); } else { p.tryb = 'powrot'; const b = p.petla.slice().sort((a, c) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(c[0] - p.x, c[1] - p.y))[0]; p.cel = b.slice(); } p.szuka = 0; } } }
      if (p.junta && r.przep > 0) return; const od = Math.hypot(p.x - r.x, p.y - r.y); if (!p.spok && od <= Zs && widzi(r, p.x, p.y, r.x, r.y)) { if (p.tryb !== 'pogon') zd.push({ t: `Patrol ${i + 1} skręca w twoją stronę.`, zle: 1, i }); p.tryb = 'pogon'; p.cel = [r.x, r.y]; p.szuka = 0; }
      if (p.tryb === 'pogon' && Math.max(Math.abs(p.x - r.x), Math.abs(p.y - r.y)) <= 1 && !p.spok && !r.abordaz && widzi(r, p.x, p.y, r.x, r.y) && od <= Math.max(Zs, 1.5)) r.abordaz = { p: i }; p.z = z;
    });
    if (r.abordaz) { zd.push({ t: `Patrol ${r.abordaz.p + 1} każe stanąć.`, zle: 1 }); if (!g.L.sk.length) { r.t += 3; const p = r.patrole[r.abordaz.p]; p.spok = 6; p.tryb = 'powrot'; p.cel = p.petla[0].slice(); r.abordaz = null; zd.push({ t: 'Pusta ładownia i pełna popielniczka. Trzy godziny przesłuchania.', zle: 1 }); } }
    zd.forEach(z => { r.log.unshift({ h: godzina(r), t: z.t, zle: z.zle }); }); r.log.length = Math.min(r.log.length, 14); return zd;
  }
  function sprawdz5(k) { const g = k.g, r = g.r; if (k.wynik) return; if (r.dost + g.L.sk.length < r.cel) KG.porazka(k, `Dowiezione: ${r.dost}, w ładowni: ${g.L.sk.length}. Do ${r.cel} już nie starczy.`); else if (r.dost >= r.cel && r.x === 0) { g.depozyt += r.dostB * 40 + r.dostP * 12; g.wyb.velmoria = r.dostB > r.dostP ? 'junta' : 'szpital'; KG.wygrana(k, r.dost >= r.cel + 2 && r.t <= r.limit * 0.85 ? 3 : r.dost >= r.cel + 1 || r.t <= r.limit * 0.7 ? 2 : 1, `Dowiezione: ${skrzyn(r.dost)}, w tym dla szpitala ${r.dostP}. Na rufie schnie farba. Statek nazywa się teraz „Obojętnie”.`); } else if (r.t >= r.limit) KG.porazka(k, 'Skończył się czas. Blokadę zagęszczono, a w porcie wyjścia pytają o statek z nazwy. Obu nazw.'); }
  function krok5(k, x, y) {
    const g = k.g, r = g.r; if (r.faza !== 'rejs') return nie('Statek stoi w porcie.'); if (r.abordaz) return nie('Najpierw patrol.'); const p = pola5(k).find(p => p.x === x && p.y === y); if (!p) return nie('Za daleko na jedną godzinę.');
    r.slad.push([r.x, r.y]); if (r.slad.length > 40) r.slad.shift(); r.x = x; r.y = y; r.v = p.v; r.paliwo -= p.pal; r.t++; const zd = ruchPatroli(k, p.v); sprawdz5(k); return tak('', { zd });
  }
  function abordaz5(k, jak) {
    const g = k.g, r = g.r, A = r.abordaz; if (!A) return nie('Nikt nie wchodzi na pokład.'); const p = r.patrole[A.p]; let t;
    if (jak === 'papiery') { if (r.papiery <= 0) return nie('Nie masz już fałszywych papierów.'); r.papiery--; t = 'Papiery w porządku. Statek przewozi sukno, tak stoi w papierach.'; } else if (jak === 'zrzut') { const l = g.L.sk.length; g.L.sk = []; r.zrzut = (r.zrzut || 0) + l; t = `Za burtę idzie ${skrzyn(l)}. Ładownia pusta jak sumienie z folderu.`; } else return nie('Nie ma takiego wyjścia.');
    p.spok = 7; p.tryb = 'powrot'; p.cel = p.petla.slice().sort((a, c) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(c[0] - p.x, c[1] - p.y))[0].slice(); r.abordaz = null; r.log.unshift({ h: godzina(r), t }); sprawdz5(k); return tak(t);
  }
  function boja5(k, x, y) { const r = k.g.r; if (r.faza !== 'rejs' || r.abordaz) return nie('Teraz nie.'); if (r.boje <= 0) return nie('Nie ma już boi.'); if (Math.hypot(x - r.x, y - r.y) > 7 || lad5(r, x, y)) return nie('Boja nadaje na morzu, do siedmiu pól od statku.'); r.boje--; let n = 0; r.patrole.forEach(p => { if (Math.hypot(p.x - x, p.y - y) <= 7 && !p.spok) { p.tryb = 'sprawdza'; p.cel = [x, y]; p.szuka = -1; n++; } }); r.log.unshift({ h: godzina(r), t: `Boja nadaje SOS głosem kuka. Patrole w drodze: ${n}.` }); return tak(`Patrole w drodze do boi: ${n}`); }
  function farba5(k) { const r = k.g.r; if (r.faza !== 'rejs' || r.abordaz) return nie('Teraz nie.'); if (r.farba <= 0) return nie('Puszki są puste.'); if (r.patrole.some(p => p.tryb === 'pogon' && Math.hypot(p.x - r.x, p.y - r.y) <= zasieg(r, 0, r.x, r.y) && widzi(r, p.x, p.y, r.x, r.y))) return nie('Patrol patrzy. Malować trzeba bez widzów.'); r.farba--; r.patrole.forEach(p => { if (p.tryb === 'pogon') { p.tryb = 'powrot'; p.cel = p.petla[0].slice(); } p.spok = Math.max(p.spok, 3); }); r.nazwa = (r.nazwa || 0) + 1; r.log.unshift({ h: godzina(r), t: 'Nowa nazwa na burcie. Ugo pisze ładnie, ale z błędem.' }); return tak('Przez trzy godziny patrole nie poznają statku.'); }
  const przystan5 = k => k.g.r.pr.find(p => p.x === k.g.r.x && p.y === k.g.r.y);
  const przyjmie5 = (id, s) => (id === 'szpital' ? T[s.t].kat === 'pomoc' || s.t === 'maka' : id === 'junta' ? T[s.t].kat === 'bron' : true);
  function wyladuj5(k) {
    const g = k.g, r = g.r, p = przystan5(k); if (!p || r.faza !== 'rejs' || r.abordaz) return nie('Tu nie ma przystani.'); let l = g.L.sk.filter(s => przyjmie5(p.id, s)); if (p.id === 'zatoczka') l = l.sort((a, b) => b.y - a.y).slice(0, 4 - r.zat); if (!l.length) return nie('Tu nikt nie chce tego, co masz.'); const ids = l.map(s => s.i); g.zdjete = []; const ruch = odkop(k, s => ids.includes(s.i)); g.zdjete = []; if (p.id === 'zatoczka') r.zat += l.length;
    g.keja.slice().sort((a, b) => waznosc(b) - waznosc(a)).forEach(s => { const m = miejsce(g.L, s); if (m) postaw(k, s.i, m.r, m.x); }); g.keja = []; const li = {}; l.forEach(s => { li[s.t] = (li[s.t] || 0) + 1; if (T[s.t].kat === 'bron') r.dostB++; else r.dostP++; }); Object.entries(li).forEach(([t, n]) => dostawa(k, 'velmoria', t, n, p.id)); r.dost += l.length;
    const br = l.filter(s => T[s.t].kat === 'bron').length; if (p.id === 'junta' && br >= 3) { r.przep = 10; } const godz = 1 + Math.ceil(ruch / 3); const zd = []; for (let i = 0; i < godz && !r.abordaz; i++) { r.t++; zd.push(...ruchPatroli(k, 0)); } const t = `Wyładowane: ${skrzyn(l.length)}, godziny: ${godz}.${p.id === 'junta' && br >= 3 ? ' Kutry junty przez dziesięć godzin patrzą w drugą stronę.' : ''}`; r.log.unshift({ h: godzina(r), t }); sprawdz5(k); return tak(t, { zd });
  }
  // bot: planuje kilka godzin naprzód, zakładając, że patrole trzymają kurs
  function bot5(k) {
    const g = k.g, r = g.r; const chce = tasuj(k, ['pomoc', 'mieszany'])[0], kol = g.keja.slice().sort((a, b) => ((b.dla === 'szpital') - (a.dla === 'szpital')) || T[a.t].w - T[b.t].w), cel = r.cel + (chce === 'pomoc' ? 0 : 1); for (const s of kol) { if (g.L.sk.length >= cel) break; const m = miejsce(g.L, s); if (m) postaw(k, s.i, m.r, m.x); } let q = 0; while (Math.abs(statek(g.L).trim) > 2 && q++ < 9) { const s = g.L.sk[g.L.sk.length - 1]; zdejmij(k, s.i); const o = miejsce(g.L, s, (s, R, x) => Math.abs(x - 5) * 0.8); if (o) postaw(k, s.i, o.r, o.x); } if (!wyrusz5(k).ok) { g.L.sk = []; g.keja = OFERTA5.map(([t, d]) => nowaSk(k, t, { dla: d })); bosman(k); wyrusz5(k); }
    const NB = {}, sas = (x, y, pl2, mv) => { const kl = x + ',' + y + pl2 + mv; if (NB[kl]) return NB[kl]; const l = [], d = {}; d[x + ',' + y] = 0; const q = [[x, y]]; while (q.length) { const [a, b] = q.shift(), v = d[a + ',' + b]; l.push([a, b, v]); if (v === mv) continue; for (let p = -1; p < 2; p++) for (let s = -1; s < 2; s++) { const X = a + p, Y = b + s, z = X + ',' + Y; if (d[z] !== undefined || lad5(r, X, Y) || (plyt(r, X, Y) && !pl2)) continue; d[z] = v + 1; q.push([X, Y]); } } return (NB[kl] = l); };
    let st = 0; const DC = {}; while (!k.wynik && st++ < 90) {
      if (r.abordaz) { abordaz5(k, r.papiery > 0 ? 'papiery' : 'zrzut'); continue; } const tu = przystan5(k); if (tu && g.L.sk.some(s => przyjmie5(tu.id, s)) && !(tu.id === 'zatoczka' && r.zat >= 4)) { wyladuj5(k); continue; }
      const mp = g.L.sk.some(s => przyjmie5('szpital', s)), mb = g.L.sk.some(s => T[s.t].kat === 'bron'), ceL = r.dost >= r.cel && (!g.L.sk.length || r.t > r.limit * 0.55) ? null : r.pr.filter(p => (p.id === 'szpital' && mp) || (p.id === 'junta' && mb) || (p.id === 'zatoczka' && r.zat < 4 && g.L.sk.length <= 4 && g.L.sk.length));
      const pl2 = plytko5(k), mv = maksV(k), cele = ceL ? ceL.map(p => [p.x, p.y]) : Array.from({ length: PH }, (_, y) => [0, y]).filter(([x, y]) => !lad5(r, x, y)); const kc = JSON.stringify(cele) + pl2; if (!DC[kc]) { const D = {}; cele.forEach(c => { const d = osiag(r.mapa, c[0], c[1], pl2); for (const z in d) if (D[z] === undefined || d[z] < D[z]) D[z] = d[z]; }); DC[kc] = D; } const D = DC[kc];
      const pog = r.patrole.some(p => p.tryb === 'pogon'); if (pog && r.farba > 0 && farba5(k).ok) continue; if (pog && r.boje > 0) { const p = r.patrole.find(p => p.tryb === 'pogon'), dx = Math.sign(p.x - r.x) || 1, dy = Math.sign(p.y - r.y); let zr = false; for (let o = 6; o > 3 && !zr; o--) { const X = ogr(r.x + dx * o, 1, PW - 2), Y = ogr(r.y + dy * o, 0, PH - 1); if (!lad5(r, X, Y) && boja5(k, X, Y).ok) zr = true; } if (zr) continue; }
      const H = 9, PP = r.patrole.map(p => { const l = []; let [x, y] = [p.x, p.y]; if (p.tryb === 'petla') return kurs5(r, p, H); const s = sciezka5(r.mapa, [x, y], p.tryb === 'pogon' ? [r.x, r.y] : p.cel, true) || []; for (let i = 1; i <= H; i++) l.push(s.length ? s[Math.min(i * 2, s.length) - 1] : [x, y]); return l; });
      let F = { [r.x + ',' + r.y]: { c: 0, x: r.x, y: r.y, p: null } }, naj = null; const zostT = r.limit - r.t, wp = r.paliwo / Math.max(1, (r.x < 10 && ceL ? 34 : 18));
      for (let i = 1; i <= H; i++) {
        const N = {}, RYZ = [], ryzyko = (x, y, v) => { const kl = (y * PW + x) * 4 + v; if (RYZ[kl] !== undefined) return RYZ[kl]; let c = 0; const Z0 = zasieg(r, v, x, y, r.t + i, i); PP.forEach((l, n) => { const p = r.patrole[n]; if (p.spok >= i || (p.junta && r.przep >= i)) return; const [a, b] = l[i - 1], d = Math.hypot(a - x, b - y); if (d > Z0 + 1.2) return; if (d <= Z0 && widzi(r, a, b, x, y)) c += 14 / (1 + i * 0.12) + (d <= 1.5 ? 25 : 0); else c += 0.8; }); return (RYZ[kl] = c); };
        for (const z in F) { const f = F[z]; if (D[z] === 0) { if (!N[z] || f.c < N[z].c) N[z] = f; continue; } for (const [x, y, v] of sas(f.x, f.y, pl2, mv)) { const c = f.c + PAL5[v] * (wp < 1.7 ? 0.5 : 0.22) + 0.75 + ryzyko(x, y, v), s = x + ',' + y; if (!N[s] || c < N[s].c) N[s] = { c, x, y, p: i === 1 ? [x, y] : f.p }; } } F = N; }
      for (const z in F) { const f = F[z], c = f.c + (D[z] === undefined ? 99 : D[z]) * (zostT < 20 ? 1.6 : 1.05); if (!naj || c < naj.c) naj = { c, p: f.p }; } const w = naj && naj.p && krok5(k, naj.p[0], naj.p[1]); if (!w || !w.ok) krok5(k, r.x, r.y);
    } if (!k.wynik) KG.porazka(k, 'Skończył się czas.');
  }

  // ============================================================================
  //  ROZDZIAŁ 6 – czwarta część artykułu: reporterka Ines Aldecoa jeździ od śladu do śladu, ty możesz być tam pierwszy albo mówić prawdę
  // ============================================================================
  const KOL6 = { statek: { n: 'Statek', py: 'Jak nazywał się statek, zanim przemalowano burtę?' }, towar: { n: 'Towar', py: 'Co było w skrzyniach z napisem „narzędzia”?' }, odbiorca: { n: 'Odbiorca', py: 'Kto odbierał te skrzynie na miejscu?' }, pieniadze: { n: 'Pieniądze', py: 'Kto płacił i przez czyje konto?' } };
  const RODZ6 = {
    statek: [['Świadek', 'Dźwigowy pamięta kotwicę na burcie: „{port}, {n} × {t}”.'], ['Zdjęcie', 'Turysta sfotografował mewę. Za mewą stoi „Klementyna” z ładunkiem: {t}.'], ['Księga portowa', 'Wpis {zportu}: zanurzenie, godzina i podpis bosmana, prawie czytelny.']],
    towar: [['Skrzynia', 'Pusta skrzynia po towarze: {t}. Ktoś trzyma w niej ziemniaki.'], ['Kwit dźwigowy', '{port}: {n} × {t}. Waga nie pasuje do opisu.'], ['Celnik', 'Celnik opowiada przy kolacji o ładowni, w której za dużo było cebuli.']],
    odbiorca: [['Pokwitowanie', 'Podpis odbiorcy: {t}, sztuk {n}. Atrament zielony.'], ['List', 'List {zportu}, w którym ktoś dziękuje. Zbyt konkretnie.'], ['Kelner', 'Kelner z hotelu widział, kto z kim jadł oliwki.']],
    pieniadze: [['Przelew', 'Potwierdzenie przelewu za: {t}. Tytuł: „oliwki”.'], ['Weksel', 'Weksel z podpisem Teofila. Data późniejsza niż pogrzeb.'], ['Notariusz', 'Notariusz milczy tak głośno, że słychać go na ulicy.']]
  };
  const MIEJSCE6 = { rosalba: 'z Santa Rosalby', kalver: 'z Port Kalver', lindholm: 'z Lindholm', dryf: 'z Dryfhaven', sardak: 'z Sardaku', velmoria: 'z Velmorii', amarra: 'z Amarry', oslow: 'z Zatoki Osłów', misja: 'z Timbali', qasr: 'z Qasr', verde: 'z Isola Verde', kastelo: 'z Kastelorry', nada: 'z Puerto Nada' };
  const PORTY6 = Object.keys(MIEJSCE6).filter(p => p !== 'velmoria'), TECZKI6 = ['kastelo', 'sardak', 'dryf', 'amarra'];
  const dni6 = (k, a, b) => Math.max(1, Math.round(ODL[a][b] / 190) - (ma(k, 'bilet') ? 1 : 0)), dniInes = (k, a, b) => (a === b ? 1 : Math.max(1, Math.round(ODL[a][b] / 215) + 1 - (k.g.r.podejrz >= 4 ? 1 : 0) - 1));
  function start6(k) {
    const g = k.g, n = L4(k, 6, 'slady'), d0 = g.dz.filter(d => d.nr < 6 && d.n > 0), d = tasuj(k, d0.filter(x => T[x.t].kat === 'bron')).concat(tasuj(k, d0.filter(x => T[x.t].kat !== 'bron'))), kol = Object.keys(KOL6), porty = tasuj(k, PORTY6.filter(p => p !== 'rosalba')), sl = [], uz = {};
    for (let i = 0; i < n; i++) { const c = kol[i % 4], w = d[i % Math.max(1, d.length)] || { port: 'dryf', t: 'a', n: 3, nr: 3 }, po = porty[i % porty.length]; uz[c] = (uz[c] || 0); const [ro, tx] = RODZ6[c][uz[c]++ % 3]; sl.push({ i, port: po, kol: c, ro, t: tx.replace('{zportu}', MIEJSCE6[w.port]).replace('{port}', PORTY[w.port].n).replace('{t}', T[w.t].n.toLowerCase().replace(/skrzynie a/, 'skrzynie A').replace(/skrzynie b/, 'skrzynie B')).replace('{n}', w.n), nr: w.nr, stan: 'wolny', znany: false, link: [], c: rzut(k, 14, 30) }); }
    sl.forEach((s, i) => { s.link = tasuj(k, sl.filter(x => x.i !== i && x.kol !== s.kol)).slice(0, i % 3 === 0 ? 2 : 1).map(x => x.i); }); tasuj(k, sl.map(s => s.i)).slice(0, L4(k, 6, 'tropy')).forEach(i => { sl[i].znany = true; }); g.kasa = L4(k, 6, 'kasa'); g.L = nowaLad(6); g.keja = [];
    g.r = { dzien: 1, koniec: L4(k, 6, 'dni'), port: 'rosalba', ines: { port: 'lindholm', cel: null, doj: 0, ost: 'Lindholm, redakcja. Trzy części już wydrukowane.' }, slady: sl, blank: L4(k, 6, 'blankiety'), teczki: P(k, 1, 0, 0, 0), tecz: tasuj(k, TECZKI6).slice(0, 3), zauf: 0, podejrz: 0, potw: { statek: 0, towar: 0, odbiorca: 0, pieniadze: 0 }, lipne: { statek: 0, towar: 0, odbiorca: 0, pieniadze: 0 }, klam: {}, baron: 0, maPoczatek: [], maks: P(k, 2, 2, 1, 1), telefon: 0, wywiad: null, gaz: [] }; g.r.maPoczatek = tasuj(k, kol).slice(0, P(k, 1, 1, 1, 2)); g.r.maPoczatek.forEach(c => { g.r.potw[c] = 1; }); wybierzCel(k);
  }
  const dowod6 = (r, c) => Math.max(0, r.potw[c] - r.lipne[c]), udow = r => Object.keys(KOL6).filter(c => dowod6(r, c) >= 2);
  function wybierzCel(k) { const r = k.g.r, I = r.ines, l = r.slady.filter(s => s.znany && ['wolny', 'zabrany', 'podmieniony', 'podstawiony'].includes(s.stan)); if (!l.length) { const u = r.slady.filter(s => !s.znany && ['wolny', 'zabrany', 'podmieniony', 'podstawiony'].includes(s.stan)); if (!u.length) { I.cel = null; I.doj = 99; I.ost = 'Siedzi w hotelu i pisze.'; return; } wybierz(k, u).znany = true; I.cel = null; I.doj = 2; I.ost = 'Szuka nowego tropu. Dzwoni po portach.'; return; } const c = l.map(s => [s, dniInes(k, I.port, s.port) - dowod6(r, s.kol) * 0.3 + s.i * 0.001]).sort((a, b) => a[1] - b[1])[0][0]; I.cel = c.port; I.doj = dniInes(k, I.port, c.port); I.ost = I.port === c.port ? `Pyta dalej: ${PORTY[c.port].n}.` : `Bilet do: ${PORTY[c.port].n}.`; }
  function gaz(k, t, typ) { const r = k.g.r; r.gaz.unshift({ d: r.dzien, t, typ: typ || '' }); if (r.gaz.length > 30) r.gaz.length = 30; }
  function przybyla(k) {
    const r = k.g.r, I = r.ines; if (I.cel) I.port = I.cel; const tu = r.slady.filter(s => s.port === I.port && s.znany && ['wolny', 'zabrany', 'podmieniony', 'podstawiony'].includes(s.stan)); const N = PORTY[I.port].n;
    tu.forEach(s => { const c = KOL6[s.kol].n;
      if (s.stan === 'wolny') { s.stan = 'potwierdzony'; r.potw[s.kol]++; s.link.forEach(i => { r.slady[i].znany = true; }); gaz(k, `${N}: Ines potwierdza ślad „${s.ro}” (${c}).`, 'zle'); if (r.klam[s.kol]) { r.zauf = Math.max(-3, r.zauf - 1); r.lipne[s.kol] = Math.max(0, r.lipne[s.kol] - 1); r.klam[s.kol] = 0; gaz(k, `Twoje kłamstwo w sprawie „${c}” właśnie się rozsypało.`, 'zle'); } }
      else if (s.stan === 'zabrany') { s.stan = 'brak'; r.podejrz++; const u = r.slady.filter(x => !x.znany && x.stan === 'wolny'); if (u.length && szansa(k, 0.6)) { wybierz(k, u).znany = true; gaz(k, `${N}: po śladzie „${s.ro}” zostało puste miejsce. Ktoś podpowiada jej następny adres.`, 'zle'); } else gaz(k, `${N}: po śladzie „${s.ro}” zostało puste miejsce. Ines notuje kształt.`); }
      else if (s.stan === 'podmieniony') { if (r.potw[s.kol] >= 1) { s.stan = 'zdemaskowany'; r.potw[s.kol]++; r.podejrz++; r.zauf = Math.max(-3, r.zauf - 1); s.link.forEach(i => { r.slady[i].znany = true; }); gaz(k, `${N}: podmiana nie zgadza się z tym, co Ines już ma (${c}). Fałszywka to też dowód.`, 'zle'); } else { s.stan = 'lipny'; r.lipne[s.kol]++; gaz(k, `${N}: Ines wierzy w podmieniony papier (${c}).`, 'dobre'); } }
      else if (s.stan === 'podstawiony') { s.stan = 'baron'; r.baron++; gaz(k, `${N}: Ines znajduje teczkę z inicjałami O.M. Pisze przez całą noc.`, 'dobre'); } }); wybierzCel(k);
  }
  function dzien6(k, n) { const r = k.g.r; for (let i = 0; i < n && !k.wynik; i++) { r.dzien++; if (r.ines.doj < 90 && --r.ines.doj <= 0) przybyla(k); if (r.dzien > r.koniec) { koniec6(k); return; } } }
  const wspolpraca = r => r.zauf >= 7 && r.baron >= 2;
  function koniec6(k) {
    const g = k.g, r = g.r, u = udow(r); if (k.wynik) return; g.wyb.zaufanieInes = r.zauf; g.wyb.udow = u.length;
    if (wspolpraca(r)) { g.wyb.artykul = 'zrodlo'; KG.wygrana(k, r.zauf >= 9 || r.baron >= 3 ? 3 : 2, 'Czwarta część wychodzi pod tytułem „Jak to działa”. O statku jest jedno zdanie: „Źródło pływa”. O baronie jest reszta.'); }
    else if (r.baron >= 3) { g.wyb.artykul = 'baron'; KG.wygrana(k, u.length ? 2 : 3, 'Czwarta część opowiada o baronie Morvayu. Baron kupuje cały nakład, więc redakcja dodrukowuje.'); }
    else if (u.length <= r.maks) { g.wyb.artykul = 'cisza'; KG.wygrana(k, u.length === 0 ? 3 : u.length < r.maks ? 2 : 1, `Udowodnione szpalty: ${u.length}. Redaktor daje na czwartą stronę przepis na zupę z ryb. Ines wiesza szkic nad biurkiem.`); }
    else { g.wyb.artykul = 'statek'; KG.porazka(k, `Udowodnione szpalty: ${u.length} (${u.map(c => KOL6[c].n.toLowerCase()).join(', ')}). „Klementyna” trafia na pierwszą stronę, z dobrym zdjęciem.`); }
  }
  function jedz6(k, port) { const r = k.g.r; if (r.wywiad) return nie('Ines czeka na odpowiedź.'); if (port === r.port || !MIEJSCE6[port]) return nie('Tam teraz nie.'); const d = dni6(k, r.port, port); r.port = port; dzien6(k, d); return tak(`${PORTY[port].n}, ${dni(d)}`); }
  const slad6 = (k, i) => { const s = k.g.r.slady[i]; return s && s.port === k.g.r.port && s.stan === 'wolny' ? s : null; };
  function zabierz6(k, i) { const g = k.g, r = g.r, s = slad6(k, i); if (!s) return nie('Tego śladu tu nie ma.'); if (g.kasa < s.c) return nie('Nie starczy pieniędzy.'); g.kasa -= s.c; s.stan = 'zabrany'; gaz(k, `Kupujesz ślad: ${s.ro}, ${PORTY[s.port].n}.`); return tak(`Ślad znika za ${tal(s.c)}`); }
  function podmien6(k, i) { const r = k.g.r, s = slad6(k, i); if (!s) return nie('Tego śladu tu nie ma.'); if (r.blank <= 0) return nie('Nie masz czystych blankietów.'); r.blank--; s.stan = 'podmieniony'; gaz(k, `Podmieniasz papier: ${s.ro}, ${PORTY[s.port].n}.`); return tak('Papier podmieniony.'); }
  function podstaw6(k, i) { const r = k.g.r, s = slad6(k, i); if (!s) return nie('Tego śladu tu nie ma.'); if (r.teczki <= 0) return nie('Nie masz teczki na barona.'); r.teczki--; s.stan = 'podstawiony'; gaz(k, `W miejscu śladu leży teczka barona. ${PORTY[s.port].n}.`); return tak('Teczka podłożona.'); }
  function teczka6(k) { const r = k.g.r; if (!r.tecz.includes(r.port)) return nie('Tu baron nie zostawił papierów.'); r.tecz = r.tecz.filter(p => p !== r.port); r.teczki++; gaz(k, `Zdobywasz teczkę na barona: ${PORTY[r.port].n}.`, 'dobre'); dzien6(k, 1); return tak('Teczka zdobyta, jeden dzień.'); }
  function czekaj6(k) { if (k.g.r.wywiad) return nie('Ines czeka na odpowiedź.'); dzien6(k, 1); return tak('Dzień mija.'); }
  function wywiad6(k) { const r = k.g.r; if (r.wywiad) return nie('Rozmowa trwa.'); const osob = r.port === r.ines.port; if (r.dzien < r.telefon) return nie(`Ines odbierze telefon od dnia ${r.telefon}.`); r.telefon = r.dzien + 4; r.wywiad = { osob, pyt: tasuj(k, Object.keys(KOL6)).slice(0, osob ? 3 : 2), i: 0, odp: [] }; return tak(osob ? 'Ines zamawia dwie kawy.' : 'Ines odbiera po pierwszym sygnale.'); }
  function odpowiedz6(k, jak) {
    const r = k.g.r, w = r.wywiad; if (!w) return nie('Nikt nie pyta.'); const c = w.pyt[w.i]; let t;
    if (jak === 'prawda') { const d = w.osob ? 2 : 1; r.zauf += d; r.potw[c]++; t = `Zaufanie +${d}. Szpalta „${KOL6[c].n}” rośnie o jeden dowód.`; } else if (jak === 'klamstwo') { if (r.potw[c] >= 1) { r.zauf = Math.max(-3, r.zauf - 2); r.podejrz++; t = 'Ines wyjmuje z torby kartkę, która mówi co innego. Zaufanie −2.'; } else { r.lipne[c]++; r.klam[c] = 1; t = 'Ines zapisuje. Fałszywy trop w tej szpalcie.'; } } else if (jak === 'teczka') { if (r.teczki <= 0) return nie('Nie masz teczki na barona.'); r.teczki--; r.baron++; r.zauf += 2; t = 'Teczka przechodzi przez stół. Zaufanie +2, dowód na barona +1.'; } else { t = 'Ines czeka. Ty też. Wygrywa kelner z rachunkiem.'; }
    w.odp.push({ c, jak, t }); w.i++; if (w.i >= w.pyt.length) { gaz(k, `Rozmowa z Ines: ${w.odp.map(o => ({ prawda: 'prawda', klamstwo: 'kłamstwo', teczka: 'teczka' }[o.jak] || 'cisza')).join(', ')}.`); r.wywiad = null; } return tak(t, { kon: !r.wywiad });
  }
  function bot6(k) {
    const g = k.g, r = g.r; let st = 0; const plan = szansa(k, 0.35) ? 'prawda' : 'cicho';
    while (!k.wynik && st++ < 80) {
      if (r.wywiad) { const c = r.wywiad.pyt[r.wywiad.i]; if (plan === 'prawda') odpowiedz6(k, r.teczki > 0 ? 'teczka' : dowod6(r, c) === 1 && udow(r).length >= r.maks && r.zauf < 5 ? 'cisza' : 'prawda'); else odpowiedz6(k, r.potw[c] === 0 && !r.klam[c] ? 'klamstwo' : r.teczki > 0 ? 'teczka' : 'cisza'); continue; }
      const tu = r.slady.filter(s => s.port === r.port && s.stan === 'wolny'); let zr = false; for (const s of tu) { if (!s.znany && udow(r).includes(s.kol)) continue; if (r.potw[s.kol] === 0 && r.blank > 0) { podmien6(k, s.i); zr = true; } else if (dowod6(r, s.kol) < 2 && g.kasa >= s.c) { zabierz6(k, s.i); zr = true; } else if (r.teczki > 0) { podstaw6(k, s.i); zr = true; } }
      if (r.dzien >= r.telefon && !(plan === 'cicho' && Object.keys(KOL6).every(c => r.potw[c] || r.klam[c]))) { wywiad6(k); continue; } if (r.tecz.includes(r.port)) { teczka6(k); continue; } if (zr) continue;
      const l = r.slady.filter(s => s.stan === 'wolny' && s.port !== r.port).map(s => { const d = dni6(k, r.port, s.port), ona = s.znany ? (r.ines.cel === s.port ? r.ines.doj : dniInes(k, r.ines.port, s.port) + 1) : 7; let w = d < ona ? (s.znany ? 5 : 2.2) + (dowod6(r, s.kol) === 1 ? 2 : 0) - (dowod6(r, s.kol) >= 2 ? 4 : 0) : -3; if (r.tecz.includes(s.port)) w += 2; return [s.port, w / (d + 0.6)]; }).concat(r.tecz.filter(p => p !== r.port).map(p => [p, (plan === 'prawda' ? 5 : 2.4) / (dni6(k, r.port, p) + 1.6)])).sort((a, b) => b[1] - a[1])[0];
      if (l && l[1] > 0 && r.dzien + dni6(k, r.port, l[0]) <= r.koniec) jedz6(k, l[0]); else czekaj6(k);
    } if (!k.wynik) koniec6(k);
  }

  // ============================================================================
  //  ROZDZIAŁ 7 – targi: trzy dni, trzy rodzaje licytacji (w górę, zegar w dół, zamknięte koperty) i baron, który nie lubi przegrywać
  // ============================================================================
  const TYPY7 = { otwarta: 'Licytacja w górę', zegar: 'Zegar holenderski', koperty: 'Zamknięte koperty' }, KLIENCI7 = ['Szkoła morska', 'Kopalnia Trzy Szyby', 'Straż graniczna wysp', 'Szpital kolejowy', 'Wytwórnia filmów historycznych', 'Klub polarny', 'Zarząd portów', 'Ochotnicza straż z Verde', 'Muzeum techniki', 'Kompania telefoniczna', 'Cyrk braci Olmo', 'Stocznia rzeczna'];
  const wart7l = l => T[l.t].c * l.n, mag = (r, kto) => r.mag[kto];
  function start7(k) {
    const g = k.g, tw = tasuj(k, ['radia', 'generator', 'czesci', 'leki', 'helmy', 'szycie', 'namioty', 'drut', 'zegary', 'fortepian']).slice(0, 6), ile = {}; tw.forEach(t => { ile[t] = Math.max(1, Math.round(92 / T[t].c)); });
    const loty = tasuj(k, tw.concat(tw)).map((t, i) => ({ nr: i + 1, t, n: Math.max(1, ile[t] + (ile[t] > 3 ? rzut(k, 0, 1) : 0)), typ: i < 5 ? 'otwarta' : i < 9 ? 'zegar' : 'koperty', kto: null, cena: 0 }));
    const pary = []; tw.forEach((a, i) => tw.forEach((b, j) => { if (i < j) pary.push([a, b]); })); const kl = tasuj(k, KLIENCI7), zam = tasuj(k, pary).slice(0, 9).map((p, i) => { const poz = p.map(t => ({ t, n: ile[t] })), w = poz.reduce((a, q) => a + T[q.t].c * q.n, 0), czyje = i < 4 ? null : i < 6 ? 'ty' : 'baron'; return { id: i, n: kl[i], poz, placa: Math.round(w * (1.42 + los(k) * 0.3 + (czyje === 'baron' ? P(k, -0.45, -0.18, -0.02, 0.08) : czyje ? P(k, 0.25, 0.1, 0, -0.05) : 0))), czyje, stan: null, znane: czyje !== 'baron' }; });
    g.L = nowaLad(6); g.keja = []; g.kasa = L4(k, 7, 'kasa'); const gosc = tasuj(k, ['nkuna', 'bellacorte', 'zhao', 'petraki', 'achmet', 'duarte']).slice(0, 2);
    g.r = { i: 0, loty, zam, mag: { ty: {}, baron: {} }, start: g.kasa, bKasa: L4(k, 7, 'baron'), bStart: L4(k, 7, 'baron'), gosc, zlosc: 0, dlug: 0, faza: 'aukcja', auk: null, plotka: null, sojusz: null, uzyteWiz: [], akcje: 0, log: [] }; nowyLot(k);
  }
  function wartosc7(k, kto, lot) {   // ile lot jest wart dla kogoś przy jego zamówieniach
    const r = k.g.r, m = mag(r, kto), sk = wart7l(lot) * 0.5; let naj = sk; const zostaje = t => r.loty.slice(r.i + 1).filter(l => l.t === t).reduce((a, l) => a + l.n, 0);
    r.zam.filter(z => !z.stan && (!z.czyje || z.czyje === kto)).forEach(z => { const q = z.poz.find(p => p.t === lot.t); if (!q || (m[lot.t] || 0) >= q.n) return; const inne = z.poz.filter(p => p.t !== lot.t && (m[p.t] || 0) < p.n), wl = z.poz.filter(p => p.t !== lot.t && (m[p.t] || 0) >= p.n).reduce((a, p) => a + T[p.t].c * p.n * 0.5, 0); if ((m[lot.t] || 0) + lot.n < q.n) return; const v = inne.length ? (inne.every(p => zostaje(p.t) + (m[p.t] || 0) >= p.n) ? z.placa * (z.czyje ? 0.44 : 0.36) : 0) : z.placa - wl; if (v > naj) naj = v; }); return Math.round(naj);
  }
  function nowyLot(k) {
    const g = k.g, r = g.r, l = r.loty[r.i], w = wart7l(l), wb = wartosc7(k, 'baron', l), pl0 = r.plotka === l.t ? 1.35 : 1, chce = wb > w * 0.55, lb = Math.min(r.bKasa, Math.round((chce ? wb * (0.8 + los(k) * 0.16) : w * (0.5 + los(k) * 0.28)) * pl0)); if (r.plotka === l.t) r.plotka = null;
    const lim = { baron: lb }; r.gosc.forEach(x => { if (r.sojusz !== x) lim[x] = Math.round(w * (0.5 + los(k) * 0.5)); }); const A = r.auk = { typ: l.typ, lim, chce, cena: 0, lider: null, krok: Math.max(2, Math.round(w * 0.07)), mlot: 0, log: [], syg: '' };
    if (l.typ === 'otwarta') A.cena = Math.round(w * 0.35); else if (l.typ === 'zegar') { A.cena = Math.round(w * 1.55); A.krok = Math.max(2, Math.round(w * 0.06)); Object.keys(lim).forEach(x => { lim[x] = Math.round(lim[x] * (0.86 + los(k) * 0.1)); }); sygnal7(k); } else { A.min = Math.round(w * 0.35); Object.keys(lim).forEach(x => { lim[x] = Math.round(lim[x] * (0.78 + los(k) * 0.16)); }); const b = lim.baron, od = Math.round(b * (0.72 + los(k) * 0.12)); A.widelki = [od, Math.round(od + b * 0.34)]; }
  }
  const dzien7 = r => (r.i < 5 ? 1 : r.i < 9 ? 2 : 3), imie7 = x => (x === 'ty' ? 'Ty' : x === 'baron' ? 'Baron' : KTO[x].n);
  const lepszy7 = (A, minC) => Object.keys(A.lim).filter(x => x !== A.lider && A.lim[x] >= minC);
  // mina barona: im bliżej jego granicy, tym bardziej poci się pod cylindrem
  function mina7(r) { const A = r.auk; if (!A || A.typ === 'koperty') return 3; const z = (A.lim.baron - A.cena) / Math.max(1, A.cena); return A.lim.baron < A.cena ? 4 : z > 0.45 ? 1 : z > 0.18 ? 2 : 5; }
  function sprzedane7(k, kto, cena) {
    const g = k.g, r = g.r, l = r.loty[r.i]; l.kto = kto || '-'; l.cena = cena; if (kto === 'ty') { g.kasa -= cena; r.mag.ty[l.t] = (r.mag.ty[l.t] || 0) + l.n; } else if (kto === 'baron') { r.bKasa -= cena; r.mag.baron[l.t] = (r.mag.baron[l.t] || 0) + l.n; }
    r.log.unshift({ nr: l.nr, t: kto ? `${T[l.t].n} × ${l.n}: ${imie7(kto)}, ${tal(cena)}` : `${T[l.t].n} × ${l.n}: bez chętnych`, typ: kto === 'ty' ? 'dobre' : '' }); r.auk.kon = { kto, cena }; r.auk.lider = kto; r.faza = 'mlotek';
    r.zam.filter(z => !z.stan && (!z.czyje || z.czyje === 'baron') && z.poz.every(p => (r.mag.baron[p.t] || 0) >= p.n)).sort((a, b) => b.placa - a.placa).forEach(z => { if (!z.poz.every(p => (r.mag.baron[p.t] || 0) >= p.n)) return; z.poz.forEach(p => { r.mag.baron[p.t] -= p.n; }); r.bKasa += z.placa; z.stan = 'baron'; z.znane = true; r.log.unshift({ nr: l.nr, t: `Baron obsługuje: ${z.n}, +${tal(z.placa)}`, typ: 'zle' }); });
  }
  function npc7(k, ile) { const r = k.g.r, A = r.auk; let b = 0; for (let i = 0; i < ile; i++) { const l = lepszy7(A, A.cena + A.krok); if (!l.length) break; const x = l.includes('baron') && szansa(k, 0.6) ? 'baron' : wybierz(k, l); A.cena += A.krok; A.lider = x; b++; A.log.push({ x, c: A.cena }); } return b; }
  function licytuj7(k, co) {
    const g = k.g, r = g.r, A = r.auk; if (r.faza !== 'aukcja' || A.typ !== 'otwarta') return nie('Teraz nie ta licytacja.'); if (co === 'pas') { while (npc7(k, 1)) { /* do końca bez nas */ } sprzedane7(k, A.lider, A.cena); return tak('Bez ciebie.'); }
    if (co === 'czekaj') { if (A.lider === 'ty') return nie('Prowadzisz.'); if (npc7(k, 1)) { A.mlot = 0; return tak(''); } A.mlot++; if (A.mlot >= 2) { sprzedane7(k, A.lider, A.lider ? A.cena : 0); return tak('Sprzedane.'); } return tak(A.lider ? 'Po raz pierwszy…' : 'Czy ktoś da cenę wywoławczą?'); }
    if (A.lider === 'ty') return nie('Prowadzisz. Nie przebija się siebie.'); const c = A.lider ? A.cena + A.krok * (co === 'skok' ? 3 : 1) : A.cena + (co === 'skok' ? A.krok * 2 : 0); if (c > g.kasa) return nie('Nie masz tylu pieniędzy.');
    if (A.lider === 'baron') { r.zlosc = Math.min(5, r.zlosc + 1); if (A.chce || szansa(k, 0.5)) A.lim.baron = Math.min(r.bKasa, Math.round(A.lim.baron * 1.05)); } A.cena = c; A.lider = 'ty'; A.mlot = 0; A.log.push({ x: 'ty', c, skok: co === 'skok' });
    if (co === 'skok') { Object.keys(A.lim).forEach(x => { if (x === 'baron') A.lim.baron = Math.round(A.lim.baron * (szansa(k, 0.5) ? 0.92 : 1.06)); else A.lim[x] = Math.round(A.lim[x] * (ma(k, 'laska') ? 0.75 : 0.87)); }); A.lim.baron = Math.min(A.lim.baron, r.bKasa); }
    if (!npc7(k, 1)) sprzedane7(k, 'ty', A.cena); return tak('');
  }
  function sygnal7(k) { const A = k.g.r.auk; A.syg = A.lim.baron >= A.cena - A.krok ? 'Baron trzyma dłoń nad dzwonkiem.' : A.lim.baron >= A.cena - A.krok * 3 ? 'Baron odkłada cygaro.' : 'Baron ogląda sufit.'; }
  function zegar7(k, co) {
    const g = k.g, r = g.r, A = r.auk; if (r.faza !== 'aukcja' || A.typ !== 'zegar') return nie('Zegar stoi.'); if (co === 'biore') { if (A.cena > g.kasa) return nie('Nie masz tylu pieniędzy.'); sprzedane7(k, 'ty', A.cena); return tak('Dzwonek!'); }
    A.cena -= A.krok; const l = Object.keys(A.lim).filter(x => A.lim[x] >= A.cena).sort((a, b) => A.lim[b] - A.lim[a]); if (l.length) { sprzedane7(k, l[0], A.cena); return tak(`${imie7(l[0])} dzwoni pierwszy.`); } if (A.cena <= wart7l(r.loty[r.i]) * 0.3) { sprzedane7(k, null, 0); return tak('Zegar doszedł do dna.'); } sygnal7(k); return tak('');
  }
  function koperta7(k, kw) { const g = k.g, r = g.r, A = r.auk; if (r.faza !== 'aukcja' || A.typ !== 'koperty') return nie('Koperty zbierają trzeciego dnia.'); kw = Math.max(0, Math.round(kw) || 0); if (kw > g.kasa) return nie('Nie masz tylu pieniędzy.'); const of = Object.entries(A.lim).concat([['ty', kw]]).filter(x => x[1] >= A.min).sort((a, b) => b[1] - a[1] || (a[0] === 'ty' ? -1 : 1)); A.koperty = of; if (of.length) sprzedane7(k, of[0][0], of[0][1]); else sprzedane7(k, null, 0); return tak(''); }
  function nastepny7(k) { const r = k.g.r; if (r.faza !== 'mlotek') return nie('Młotek jeszcze wisi.'); r.i++; if (r.i >= r.loty.length) { r.faza = 'bilans'; r.auk = null; return tak('Koniec licytacji.'); } if (r.i === 5 || r.i === 9) { r.faza = 'wieczor'; r.akcje = 2; r.auk = null; r.sojusz = null; return tak('Wieczór.'); } r.faza = 'aukcja'; nowyLot(k); return tak(''); }
  const moze7 = (r, z, kto = 'ty') => !z.stan && (!z.czyje || z.czyje === kto) && z.poz.every(p => (r.mag[kto][p.t] || 0) >= p.n);
  function zrealizuj7(k, id) { const g = k.g, r = g.r, z = r.zam[id]; if (!z || !moze7(r, z)) return nie('Brakuje towaru do tego zamówienia.'); z.poz.forEach(p => { r.mag.ty[p.t] -= p.n; dostawa(k, 'kastelo', p.t, p.n, z.n); }); g.kasa += z.placa; z.stan = 'ty'; r.log.unshift({ t: `${z.n}: +${tal(z.placa)}`, typ: 'dobre' }); return tak(`${z.n}: +${tal(z.placa)}`); }
  const wolneWiz = k => Object.keys(k.g.wiz).filter(x => !k.g.r.uzyteWiz.includes(x));
  function wieczor7(k, co, x) {   // dwa ruchy po każdym dniu targów
    const g = k.g, r = g.r; if (r.faza !== 'wieczor') return nie('Jest dzień.'); if (r.akcje <= 0) return nie('Późno. Orkiestra już śpi.');
    if (co === 'wywiad') { const w = wolneWiz(k)[0], z = r.zam.find(z => !z.znane); if (!w) return nie('Nie masz wolnej wizytówki.'); if (!z) return nie('Zamówienia barona są już znane.'); r.uzyteWiz.push(w); z.znane = true; r.akcje--; return tak(`${KTO[w].n}: baron pracuje dla klienta „${z.n}”.`); }
    if (co === 'plotka') { if (!r.loty.slice(r.i).some(l => l.t === x)) return nie('Tego już nie będzie na sali.'); r.plotka = x; r.akcje--; return tak(`Do rana cały hotel wie, że ${T[x].n.toLowerCase()} pójdą w górę. Baron też.`); }
    if (co === 'sprzedaj') { const n = r.mag.ty[x] || 0; if (!n) return nie('Nie masz tego.'); const c = Math.round(T[x].c * n * 0.78); r.mag.ty[x] = 0; g.kasa += c; r.akcje--; dostawa(k, 'kastelo', x, n); return tak(`${T[x].n}: ${tal(c)}`); }
    if (co === 'pozyczka') { if (r.dlug) return nie('Jedna pożyczka na targi.'); g.kasa += 90; r.dlug = 110; r.akcje--; return tak('+90 tal. Na koniec do oddania 110.'); }
    if (co === 'sojusz') { const w = wolneWiz(k)[0]; if (!w) return nie('Nie masz wolnej wizytówki.'); if (r.sojusz) return nie('Jeden sojusz na dzień.'); r.uzyteWiz.push(w); r.sojusz = r.gosc[0] === x ? x : r.gosc.includes(x) ? x : r.gosc[0]; r.akcje--; return tak(`Jutro nie licytuje: ${KTO[r.sojusz].n}.`); } return nie('Nie ma takiego ruchu.');
  }
  function rano7(k) { const r = k.g.r; if (r.faza !== 'wieczor') return nie('Już jest rano.'); r.faza = 'aukcja'; nowyLot(k); return tak(`Dzień ${dzien7(r)}`); }
  const resztki = m => Object.entries(m).reduce((a, [t, n]) => a + Math.round(T[t].c * n * 0.5), 0), zysk7 = k => { const g = k.g, r = g.r; return { ty: g.kasa - r.start - r.dlug + resztki(r.mag.ty), baron: r.bKasa - r.bStart + resztki(r.mag.baron) }; };
  function bilans7(k) { const g = k.g, r = g.r; if (r.faza !== 'bilans') return nie('Targi jeszcze trwają.'); const z = zysk7(k), t = `Twój zysk: ${tal(z.ty)} Zysk barona: ${tal(z.baron)}`, prog = P(k, 40, 70, 90, 105); g.wyb.targi = z.ty > z.baron && z.ty >= prog ? 'wygrane' : 'przegrane'; if (g.wyb.targi === 'wygrane') { g.depozyt += z.ty; const p = z.ty - z.baron; KG.wygrana(k, p >= 130 && z.ty >= prog * 2 ? 3 : p >= 60 ? 2 : 1, `${t} Baron gratuluje przez lokaja, lokaj przez drzwi.`); } else KG.porazka(k, `${t} ${z.ty > z.baron ? `Potrzebny jest zysk co najmniej ${tal(prog)}` : 'Baron zamawia portret. Twój kapelusz ma być w tle.'}`); return tak(''); }
  function bot7(k) {
    const g = k.g; let st = 0; while (!k.wynik && st++ < 600) { const r = g.r; r.zam.filter(z => moze7(r, z)).sort((a, b) => b.placa - a.placa).forEach(z => { if (moze7(r, z)) zrealizuj7(k, z.id); });
      if (r.faza === 'bilans') { bilans7(k); break; } if (r.faza === 'mlotek') { nastepny7(k); continue; }
      if (r.faza === 'wieczor') { if (wolneWiz(k).length && r.zam.some(z => !z.znane)) wieczor7(k, 'wywiad'); const nx = r.loty.slice(r.i).find(l => wartosc7(k, 'ty', l) <= wart7l(l) * 0.55); if (nx) wieczor7(k, 'plotka', nx.t); if (r.akcje && wolneWiz(k).length) wieczor7(k, 'sojusz', r.gosc[0]); rano7(k); continue; }
      const l = r.loty[r.i], A = r.auk, w = Math.round(wartosc7(k, 'ty', l) * (r.i > 8 ? 0.9 : 0.84)); if (A.typ === 'otwarta') { const c = A.lider ? A.cena + A.krok : A.cena; if (c <= w && c <= g.kasa) licytuj7(k, 'przebij'); else if (A.lider === 'baron' && mina7(r) === 1 && A.cena < wart7l(l) * 0.7 && c <= g.kasa) licytuj7(k, 'przebij'); else licytuj7(k, 'pas'); }
      else if (A.typ === 'zegar') { const cel = Math.min(w, g.kasa); zegar7(k, A.cena <= cel && (A.cena <= cel * 0.72 || /dzwonkiem/.test(A.syg) || A.cena <= wart7l(l) * 0.78) ? 'biore' : 'czekaj'); } else koperta7(k, Math.min(w * 0.92, g.kasa, w > wart7l(l) * 0.55 ? Math.max(A.widelki[1], wart7l(l) * 0.75) : w * 0.7)); }
    if (!k.wynik) KG.porazka(k, 'Targi zamknięte.');
  }

  // ============================================================================
  //  ROZDZIAŁ 8 – druga zasada: ostatni rejs. Dziesięć niezałatwionych spraw, jeden kalendarz i latarnia na końcu
  // ============================================================================
  // opcja: { n, t: { towar: ile }, kasa, slowo: 1 (wystarczy wizytówka), targ: { ref } (rozmowa, kupujemy), f: skutek zapisany w wyb.sprawy }
  const SPRAWY = [
    { id: 'szkola', port: 'oslow', kto: 'teller', n: 'Ściana szkoły w Młynie', op: 'Nauczyciel wie już, co to za statek. Tablica nadal stoi na skrzyni.', o: [{ n: 'Zamurować', t: { cement: 2, namioty: 1 }, w: 'Szkoła w Młynie ma obie ściany i tablicę bez numeru partii.' }, { n: 'Zostawić pieniądze', kasa: 75, w: 'Szkoła w Młynie dostała pieniądze i kupiła za nie dzwonek. Ściana jest w planach.' }] },
    { id: 'lazaret', port: 'misja', kto: 'okoye', n: 'Drugie skrzydło szpitala', op: 'Dr Okoye nie prosi. Przysłała listę i ołówek.', o: [{ n: 'Światło i leki', t: { generator: 1, leki: 2 }, w: 'W Timbali świeci drugie skrzydło szpitala.' }, { n: 'Woda i koce', t: { filtry: 2, koce: 2 }, w: 'W Timbali jest czysta woda i zapas koców w kratę.' }] },
    { id: 'pulkownik', port: 'amarra', kto: 'aramburo', n: 'Ostatnie zamówienie pułkownika', op: 'Pułkownik ma umowę z twoim podpisem i orderem na okładce.', o: [{ n: 'Dostarczyć i zerwać', t: { helmy: 2, buty: 1 }, w: 'Pułkownik Aramburo dostał hełmy na paradę i oddał umowę.' }, { n: 'Poprosić o słowo', slowo: 1, w: 'Pułkownik Aramburo podarł umowę z wdzięku. Ma w zapasie kopię, ale nie pamięta gdzie.' }, { n: 'Kara umowna', kasa: 70, w: 'Kara dla Amarry zapłacona. Orkiestra ma nowe trąby.' }] },
    { id: 'kozica', port: 'oslow', kto: 'teller', n: 'Dług u Kozicy', op: 'Ilda Teller pamięta każdą skrzynię, także te, które popłynęły obok.', o: [{ n: 'Lekarstwa zamiast skrzyń', t: { leki: 2, koce: 1 }, w: 'Kozica wzięła leki i skreśliła resztę listy.' }, { n: 'Poprosić o słowo', slowo: 1, w: 'Kozica zwolniła cię z listy jednym zdaniem. Zdanie było krótkie.' }] },
    { id: 'skrytka', port: 'nada', kto: 'nkuna', n: 'Ostatnie skrzynie wujka', op: 'Dwie „Skrzynie A” z piwnicy magazynu stoją na nabrzeżu w Santa Rosalbie. Pod Puerto Nada jest głęboko. W Kastelorrze jest kupiec.', o: [{ n: 'Zatopić na głębinie', t: { a: 2 }, w: 'Dwie ostatnie skrzynie leżą na dnie koło Puerto Nada. Ryby nie zgłosiły zastrzeżeń.' }] },
    { id: 'weksel', port: 'kastelo', kto: 'morvay', n: 'Weksel w kieszeni barona', op: 'Teofil podpisał go w dniu, w którym przegrał ciężarówkę.', o: [{ n: 'Odkupić przy stole', targ: { ref: 100 }, w: 'Weksel wujka odkupiony od barona i spalony w popielniczce hotelu.' }, { n: 'Oddać ostatnie skrzynie', t: { a: 2 }, w: 'Baron wziął dwie skrzynie za weksel. Wiadomo, dokąd popłynęły dalej: dokądś.', zle: 1 }] },
    { id: 'formularz', port: 'lindholm', kto: 'lindqvist', n: 'Zaległy formularz 7b', op: 'Göran Lindqvist czeka na niego od 1974 roku. Wujek obiecał „w przyszłym tygodniu”.', o: [{ n: 'Dopełnić deklaracji', t: { rowery: 2, maka: 1 }, w: 'Formularz 7b złożony. Göran Lindqvist wziął pół dnia wolnego.' }, { n: 'Opłata zaległa', kasa: 45, w: 'Opłata za formularz 7b wpłacona, z odsetkami za pięćdziesiąt lat i jedną kawę.' }] },
    { id: 'polisa', port: 'verde', kto: 'petraki', n: 'Polisa na życie Teofila', op: 'Eleni Petraki wypłaciła ją po pogrzebie. Od tamtej pory przychodzą pocztówki.', o: [{ n: 'Fortepian do pensjonatu', t: { fortepian: 1 }, w: 'Eleni Petraki ma fortepian i nie pyta, kto pisze pocztówki.' }, { n: 'Zwrócić polisę', kasa: 65, w: 'Polisa na życie wujka zwrócona. Umarł za darmo.' }] },
    { id: 'magazynier', port: 'sardak', kto: 'dimitru', n: 'Pusta spiżarnia Vasilego', op: 'Dimitru przez trzy lata wydawał towar na słowo. Zostało mu słowo.', o: [{ n: 'Napełnić spiżarnię', t: { konserwy: 3, cebula: 1 }, w: 'Vasile Dimitru ma pełną spiżarnię i zamknął magazyn na kłódkę.' }, { n: 'Spłacić', kasa: 50, w: 'Vasile Dimitru dostał pieniądze i pierwszy raz od lat wydał je na okulary.' }] },
    { id: 'oddzial', port: 'velmoria', kto: 'okoye', n: 'Oddział dziecięcy w Velmorii', op: 'Embargo trwa. Kaszel też.', o: [{ n: 'Leki i mąka', t: { leki: 3, maka: 1 }, w: 'Oddział dziecięcy w Velmorii ma leki do wiosny.' }, { n: 'Światło', t: { generator: 1 }, w: 'Oddział dziecięcy w Velmorii ma światło dłużej niż cztery godziny.' }] },
    { id: 'dywan', port: 'qasr', kto: 'sabti', n: 'Dług za dywan', op: 'Fatima al-Sabti dała wujkowi dywan na próbę. Próba trwa dwadzieścia lat.', o: [{ n: 'Ryby na święto', t: { ryby: 2, szycie: 1 }, w: 'Fatima al-Sabti uznała próbę dywanu za zakończoną.' }, { n: 'Zapłacić za dywan', kasa: 55, w: 'Dywan zapłacony. Podobno nadal lata, tylko pod stołem.' }] },
    { id: 'radia', port: 'dryf', kto: 'tanabe', n: 'Sto radiów na jednym kanale', op: 'Haruko Tanabe chce odzyskać to, co się da, i przestroić.', o: [{ n: 'Części do przestrojenia', t: { czesci: 1, zegary: 1 }, w: 'Radia z doliny nadają dziś prognozę pogody i walca.' }, { n: 'Odkupić zwroty', kasa: 60, w: 'Haruko Tanabe zbiera radia z doliny. Na razie ma sześć i osła.' }] },
    { id: 'zaloga', port: 'kalver', kto: 'brandt', n: 'Praca dla załogi', op: 'Olga Brandt weźmie całą czwórkę, jeśli statek zostawi jej coś poza dymem.', o: [{ n: 'Zapas dla stołówki', t: { maka: 2, konserwy: 1 }, w: 'Załoga ma umowy w Port Kalver. Bogusz gotuje dla czterystu osób tę samą zupę.' }, { n: 'Odprawa', kasa: 60, w: 'Załoga dostała odprawę. Ugo wydał swoją na farbę.' }] }
  ];
  const ZAKON = {
    prom: { n: 'Oddaj statek Salome', op: 'Prom i statek szpitalny. Bez fortun.', war: k => k.g.zaloga.salome && zamk(k, 'pomoc') >= 2, brak: 'Salome musi być na pokładzie, a w sprawach muszą być co najmniej dwie dostawy z pomocą.' },
    zeznanie: { n: 'Oddaj dziennik Ines', op: 'Piąta część, z nazwiskami. Twoje też.', war: k => ['zrodlo', 'baron'].includes(k.g.wyb.artykul) || (k.g.wyb.zaufanieInes || 0) >= 3, brak: 'Ines musiałaby ci ufać.' },
    baron: { n: 'Sprzedaj wszystko baronowi', op: 'Dwieście talarów i cisza na jego warunkach.', war: () => true, brak: '' },
    zatop: { n: 'Zatop „Klementynę”', op: 'Głębia przy trzeciej latarni przyjmuje bez formularza.', war: k => !k.g.L.sk.length, brak: 'Ładownia musi być pusta.' },
    zostan: { n: 'Zawróć', op: 'Pierwsza zasada wystarczy. Druga poczeka.', war: () => true, brak: '' }
  };
  const zamk = (k, co) => k.g.r.sprawy.filter(s => s.stan && (!co || Object.keys(SPRAWY.find(x => x.id === s.id).o[s.jak].t || {}).some(t => T[t].kat === co))).length, spr = id => SPRAWY.find(x => x.id === id);
  function start8(k) {
    const g = k.g, zawsze = ['szkola', 'skrytka', 'weksel', 'formularz'], inne = tasuj(k, SPRAWY.map(s => s.id).filter(i => !zawsze.includes(i))).slice(0, 6), ids = zawsze.concat(inne); g.kasa = L4(k, 8, 'kasa') + (g.wyb.targi === 'wygrane' ? 15 : 0); g.L = nowaLad(6, DNA.dlugie); g.keja = [];
    g.r = nowyRejs(k, { koniec: L4(k, 8, 'dni'), cel: 99999, celS: L4(k, 8, 'spraw'), rynek: nowyRynek(k, Object.keys(PORTY), false), sprawy: ids.map(id => ({ id, stan: 0 })), pogoda: losujPogode(k, 34), fracht: 1, bak: 110, paliwo: 80, poDniach: 1, final: 0 }); ['a', 'a'].forEach(t => g.keja.push(nowaSk(k, t, { wuj: 1 }))); odswiezPort(k);
  }
  const maTowar = (k, t) => { const l = naStatku(k, s => !s.zl); return Object.entries(t || {}).every(([x, n]) => l.filter(s => s.t === x).length >= n); };
  function mozna8(k, id, j) { const g = k.g, r = g.r, s = r.sprawy.find(x => x.id === id), X = spr(id), o = X && X.o[j]; if (!s || !o || s.stan) return 'Sprawa zamknięta.'; if (r.port !== X.port) return `To się załatwia gdzie indziej: ${PORTY[X.port].n}.`; if (o.t && !maTowar(k, o.t)) return 'Brakuje towaru.'; if (o.kasa && g.kasa < o.kasa) return 'Nie starczy pieniędzy.'; if (o.slowo && !(g.wiz[X.kto] || rel(k, X.kto) >= 2)) return 'Bez wizytówki to tylko prośba.'; if (o.targ && s.zerwane) return 'Baron już nie siada do tego stołu.'; return ''; }
  function sprawa8(k, id, j) {
    const g = k.g, r = g.r, b = mozna8(k, id, j); if (b) return nie(b); const s = r.sprawy.find(x => x.id === id), o = spr(id).o[j]; if (o.targ) { siadaj(k, { kto: 'morvay', s: -1, op: { co: 'weksel Teofila' }, ref: o.targ.ref, typ: 'weksel', dane: { id, j }, reka: tasuj(k, Object.keys(TEMATY)).slice(0, 5), gran: o.targ.ref * (g.wyb.targi === 'wygrane' ? 0.72 : 0.84) * (0.94 + los(k) * 0.12) }); return tak('Baron wskazuje krzesło.'); }
    let ruch = 0; if (o.t) Object.entries(o.t).forEach(([t, n]) => { for (let i = 0; i < n; i++) { let q = g.keja.find(x => x.t === t && !x.zl); if (q) g.keja.splice(g.keja.indexOf(q), 1); else { const l = g.L.sk.filter(x => x.t === t && !x.zl).sort((a, c) => nad(g.L, g.L.sk.indexOf(a)).length - nad(g.L, g.L.sk.indexOf(c)).length), w = l[0].i; g.zdjete = []; ruch += odkop(k, x => x.i === w); g.zdjete = []; } } if (id !== 'skrytka') dostawa(k, r.port, t, n); });
    if (o.kasa) g.kasa -= o.kasa; g.kasa = Math.max(0, g.kasa - ruch * 2); zamknij8(k, s, j); return tak(o.n);
  }
  function zamknij8(k, s, j) { const r = k.g.r; s.stan = 1; s.jak = j; s.d = r.dzien; r.zamk = zamk(k); wpis(k, `Sprawa zamknięta: ${spr(s.id).n}.`, 'dobre'); }
  PO.weksel = (k, R) => { const g = k.g, s = g.r.sprawy.find(x => x.id === R.dane.id); if (R.koniec.zerwane) { s.zerwane = 1; return; } g.kasa -= R.koniec.cena; zamknij8(k, s, R.dane.j); };
  function final8(k) { const r = k.g.r; if (k.nr !== 8) return nie('Jeszcze nie teraz.'); if (r.port !== 'latarnie') return nie('Koniec jest przy Trzech Latarniach.'); if (zamk(k) < r.celS) return nie(`Zamknięte sprawy: ${zamk(k)} z ${r.celS}.`); r.final = 1; return tak('Na pomoście stoi ktoś w znajomym kapeluszu.'); }
  function zakoncz8(k, id) { const g = k.g, r = g.r, X = ZAKON[id]; if (!r.final) return nie('Najpierw Trzy Latarnie.'); if (!X || !X.war(k)) return nie(X ? X.brak : 'Nie ma takiego wyjścia.'); g.wyb.koniec = id; g.wyb.sprawy = r.sprawy.filter(s => s.stan).map(s => [s.id, s.jak]); g.depozyt += g.kasa + (id === 'baron' ? 200 : 0); const z = zamk(k); KG.wygrana(k, z >= r.celS + 2 ? 3 : z > r.celS ? 2 : 1, `Zamknięte sprawy: ${z}. Dzień ${r.dzien}. ${X.n}: zrobione.`); return tak(''); }
  // bot: szuka najbliższej sprawy razem z drogą po towar, pilnuje dnia powrotu do latarni
  function bot8(k) {
    const g = k.g, r = g.r; let st = 0; const D = (a, b) => Math.max(a === b ? 0 : 1, Math.round(ODL[a][b] / (ma(k, 'kompas') ? 128 : 116))), KU = t => Object.keys(PORTY).filter(p => PORTY[p].tani.includes(t) && r.rynek[p][t].il > 0);
    const laduj = () => { g.keja.slice().sort((a, b) => waznosc(b) - waznosc(a)).forEach(s => { const m = miejsce(g.L, s, (s, R, x, y, c) => (T[s.t].zak && c.every(([a, b]) => wDnie(g.L, x + a, y + b)) ? -20 : 0)); if (m) postaw(k, s.i, m.r, m.x); }); let q = 0; while (Math.abs(statek(g.L).trim) > 2 && q++ < 20) { const pr = statek(g.L).trim > 0, x = g.L.sk.filter((s, i) => !nad(g.L, i).length && (s.x > 5) === pr)[0]; if (!x) break; zdejmij(k, x.i); const m = miejsce(g.L, x, (s, R, X) => (pr ? X : -X) * 1.5); if (m) postaw(k, x.i, m.r, m.x); else break; } };
    const jedz = c => { laduj(); let p = planRejsu(k, c, 'normalnie', true); if (r.paliwo < p.paliwo + 5) tankuj(k, Math.min(r.bak - r.paliwo, 50)); if (r.paliwo < p.paliwo) tankuj(k, p.paliwo - r.paliwo); if (r.paliwo < p.paliwo) { const o = planRejsu(k, c, 'wolno', true); if (o.paliwo <= r.paliwo) return plyn(k, c, 'wolno', true).ok; if (kredens(k).ok) return true; czekaj(k); return true; } return plyn(k, c, 'normalnie', true).ok; };
    while (!k.wynik && st++ < 160) {
      if (g.roz) { botRozmowa(k, { prog: Math.min(g.kasa, 112) }); continue; } let zr = false; for (const s of r.sprawy) { if (s.stan || spr(s.id).port !== r.port) continue; const js = spr(s.id).o.map((o, j) => j).filter(j => !mozna8(k, s.id, j)).sort((a, b) => (spr(s.id).o[a].kasa || 0) - (spr(s.id).o[b].kasa || 0)); if (js.length && !(spr(s.id).o[js[0]].kasa > g.kasa - 15)) { sprawa8(k, s.id, js[0]); zr = true; break; } } if (zr) continue;
      const z = zamk(k), mus = r.dzien + D(r.port, 'latarnie') + (r.port === 'latarnie' ? 0 : 1); if (r.port === 'latarnie' && z >= r.celS && (z >= r.celS + 2 || mus >= r.koniec - 5)) { final8(k); for (const e of tasuj(k, ['prom', 'zeznanie', 'zatop', 'zostan']).concat('baron')) if (zakoncz8(k, e).ok) break; continue; } if (z >= r.celS && mus >= r.koniec - 1) { if (r.port !== 'latarnie') jedz('latarnie'); else czekaj(k); continue; }
      const potrz = {}; const mam = {}; naStatku(k, s => !s.zl).forEach(s => { mam[s.t] = (mam[s.t] || 0) + 1; }); let naj = null; const dalej = (p, d) => D(p, 'latarnie') + d;
      for (const s of r.sprawy) { if (s.stan) continue; const X = spr(s.id); X.o.forEach((o, j) => { let d = 0, p = r.port, koszt = o.kasa || (o.targ ? 95 : 0), pier = null, ok = !(o.slowo && !(g.wiz[X.kto] || rel(k, X.kto) >= 2)) && !(o.targ && s.zerwane); const kup1 = []; for (const [t, n] of Object.entries(o.t || {})) { const b = n - (mam[t] || 0); if (b <= 0) continue; if (r.rynek[r.port][t] && PORTY[r.port].tani.includes(t) && r.rynek[r.port][t].il >= b) { koszt += b * T[t].c * 0.8; kup1.push([t, b]); continue; } const l = KU(t).map(q => [q, D(p, q) + D(q, X.port)]).sort((a, c) => a[1] - c[1])[0]; if (!l) { ok = false; break; } koszt += b * T[t].c * 0.8; if (l[0] !== p) { d += D(p, l[0]); p = l[0]; if (!pier) pier = p; } } if (!ok) return; d += D(p, X.port); if (koszt > g.kasa - 8 || r.dzien + d + dalej(X.port, 0) + 1 > r.koniec) return; const blisko = r.sprawy.filter(q => !q.stan && q.id !== s.id && D(spr(q.id).port, X.port) <= 2).length, oc = (10 + blisko * 1.1 - (o.zle ? 2 : 0)) / (d + 0.7) - koszt * 0.022; if (!naj || oc > naj.oc) naj = { oc, cel: pier || X.port, kup1, s: s.id }; }); }
      const zarob = () => { const ile = (r.dzien < r.koniec * 0.75 ? 1 : 0); if (!ile) return; const cel = naj ? naj.cel : 'latarnie'; if (cel === r.port) return; r.zlec.filter(z => z.stan === 'wolne' && z.z === r.port && z.do === cel && r.dzien + D(r.port, cel) <= z.termin).forEach(z => przyjmij(k, z.id)); PORTY[r.port].tani.map(t => [t, cenaSprz(k, cel, t) - cenaKupna(k, r.port, t)]).filter(x => x[1] > 3).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([t]) => { for (let i = 0; i < 3 && g.kasa > 55 + cenaKupna(k, r.port, t); i++) if (kup(k, t, 1).ok) g.keja[g.keja.length - 1].hand = 1; }); };
      const uzywane = {}; r.sprawy.filter(s => !s.stan).forEach(s => spr(s.id).o.forEach(o => Object.keys(o.t || {}).forEach(t => { uzywane[t] = 1; }))); naStatku(k, s => s.hand && !s.zl).slice().forEach(s => { if (cenaSprz(k, r.port, s.t) >= T[s.t].c * 0.85) sprzedaj(k, s.t, 1); });
      if (naj) { naj.kup1.forEach(([t, n]) => kup(k, t, n)); if (naj.cel === r.port) { if (st > 150) czekaj(k); else { const X = r.sprawy.find(s => s.id === naj.s); const js = spr(X.id).o.map((o, j) => j).filter(j => !mozna8(k, X.id, j)); if (js.length) sprawa8(k, X.id, js[0]); else czekaj(k); } continue; } zarob(); jedz(naj.cel); continue; }
      if (z >= r.celS) { if (r.port !== 'latarnie') jedz('latarnie'); else czekaj(k); continue; }
      // brak pieniędzy: rejs zarobkowy do najlepszego portu
      let bz = null; for (const c in PORTY) { if (c === r.port || c === 'velmoria') continue; let zy = 0, ks = g.kasa - 15; r.zlec.filter(z => z.stan === 'wolne' && z.z === r.port && z.do === c && r.dzien + D(r.port, c) <= z.termin).forEach(z => { zy += z.placa; }); PORTY[r.port].tani.forEach(t => { const kk = cenaKupna(k, r.port, t); let s = cenaSprz(k, c, t); for (let i = 0; i < 4 && ks > kk && s > kk; i++) { zy += s - kk; ks -= kk; s *= 0.91; } }); const oc = zy / (D(r.port, c) + 0.6); if (!bz || oc > bz.oc) bz = { c, oc }; } naj = { cel: bz.c }; r.zlec.filter(z => z.stan === 'wolne' && z.z === r.port && z.do === bz.c).forEach(z => przyjmij(k, z.id)); PORTY[r.port].tani.filter(t => cenaSprz(k, bz.c, t) > cenaKupna(k, r.port, t) + 2).forEach(t => { for (let i = 0; i < 4 && g.kasa > 15 + cenaKupna(k, r.port, t); i++) if (kup(k, t, 1).ok) g.keja[g.keja.length - 1].hand = 1; }); jedz(bz.c);
    } if (!k.wynik) KG.porazka(k, 'Kalendarz się skończył, a na nabrzeżu dalej stoją ludzie z teczkami.');
  }

  // ============================================================================
  //  Wspólne: początek kampanii i rozdziałów, cele, epilog, bot
  // ============================================================================
  const ROZ = {
    1: { start(k) { const g = k.g; g.kasa = L4(k, 1, 'kasa'); g.L = nowaLad(6); g.keja = []; const n = L4(k, 1, 'dni'); g.r = nowyRejs(k, { koniec: n, cel: L4(k, 1, 'cel'), rynek: nowyRynek(k, PORTY1, true), pogoda: losujPogode(k, n + 2), fracht: 1, poDniach: 1 });
      const WI = [['lindholm', 'fortepian', 'W operze zapadła się scena. Fortepian był pod spodem.'], ['misja', 'leki', 'W Timbali grypa. Szpital płaci od ręki.'], ['kastelo', 'zegary', 'Kasyno zgubiło poczucie czasu i chce je odkupić.'], ['nada', 'namioty', 'Zjazd latarników. Hotel ma jedno łóżko.'], ['verde', 'rowery', 'Wyspa zakazała samochodów. Oba stoją.'], ['kalver', 'maka', 'Strajk młynarzy. Fabryka robi bułki z wczorajszych.'], ['dryf', 'cement', 'Falochron się obraził i odpłynął.'], ['qasr', 'szycie', 'Bazar szyje namiot dla całego bazaru.'], ['lindholm', 'buty', 'Wczesna zima, a miasto stoi w półbutach.'], ['misja', 'filtry', 'Studnia w Timbali zmieniła kolor.']]; tasuj(k, WI).slice(0, 4).forEach(([p, t, op], i) => { const od = 2 + i * 6 + rzut(k, 0, 2); g.r.wiesci.push({ p, t, x: KG.zaokr(1.45 + los(k) * 0.3, 2), od, do: od + rzut(k, 8, 11), op }); }); odswiezPort(k); wpis(k, 'Santa Rosalba. Klucze, kapelusz i rachunek portowy.'); },
      cele: k => { const g = k.g, r = g.r, zl = r.koniec - r.dzien; return [{ t: 'Zbierz na dług portowy', jest: g.kasa, cel: r.cel, ok: g.kasa >= r.cel }, { t: 'Zdąż przed licytacją statku', tekst: `dzień ${r.dzien} z ${r.koniec}`, ok: false, p: r.dzien / r.koniec, zle: zl <= 6 }]; }, bot(k) { let st = 0; while (!k.wynik && st++ < 80) botKupiec(k); if (!k.wynik) KG.porazka(k, 'Czas minął.'); } },
    2: { start: start2, cele: k => { const r = k.g.r, z = zysk2(k), w = Object.keys(k.g.wiz).length; return [{ t: 'Zysk z hotelu', jest: z, cel: r.cel, ok: z >= r.cel }, { t: 'Zbierz wizytówki', jest: w, cel: r.celWiz, ok: w >= r.celWiz }, { t: 'Wieczór', tekst: `${r.wiecz} z ${r.wieczorow}`, ok: false, p: r.wiecz / r.wieczorow, zle: r.wiecz === r.wieczorow }]; }, bot: bot2 },
    3: { start: start3, cele: k => { const r = k.g.r; return [{ t: 'Dowieź zakazane skrzynie', jest: r.dost, cel: r.cel, ok: r.dost >= r.cel }, { t: 'Wpadki', tekst: `${r.wpadki}, areszt przy ${r.limit}`, ok: false, p: r.wpadki / r.limit, zle: r.wpadki >= r.limit - 1 }, { t: 'Przeprawa', tekst: `${r.i + 1} z 4`, ok: false, p: (r.i + 1) / 4 }]; }, bot: bot3 },
    4: { start: start4, cele: k => { const r = k.g.r, z = zysk4(k); return [{ t: 'Zarób na wojnie', jest: z, cel: r.cel, ok: z >= r.cel }, { t: 'Albo rozejm: pomoc i spotkania', tekst: `${Math.min(r.rozejm, r.celR)}/${r.celR} i ${r.konf}/2`, ok: r.konf >= 2, p: (Math.min(1, r.rozejm / r.celR) + r.konf) / 3 }, { t: 'Runda', tekst: `${r.runda} z ${r.rund}`, ok: false, p: r.runda / r.rund, zle: Math.abs(suma4(r)) >= 5 }]; }, bot: bot4 },
    5: { start: start5, cele: k => { const r = k.g.r; return [{ t: 'Dowieź skrzynie do Velmorii', jest: r.dost, cel: r.cel, ok: r.dost >= r.cel }, { t: 'Wróć na zachodni skraj mapy', tekst: r.dost >= r.cel ? 'teraz' : 'potem', ok: !!k.wynik && k.wynik.wygrana, p: 0 }, { t: 'Godziny', tekst: `${r.t} z ${r.limit}`, ok: false, p: r.t / r.limit, zle: r.t > r.limit * 0.75 }]; }, bot: bot5 },
    6: { start: start6, cele: k => { const r = k.g.r, u = udow(r).length; return [{ t: 'Udowodnione szpalty', tekst: `${u}, limit ${r.maks}`, ok: false, p: u / 4, zle: u > r.maks }, { t: 'Albo dowody na barona', jest: r.baron, cel: 3, ok: r.baron >= 3 }, { t: 'Albo zaufanie i dowody', tekst: `${Math.min(7, r.zauf)}/7 i ${Math.min(2, r.baron)}/2`, ok: wspolpraca(r), p: (ogr(r.zauf / 7, 0, 1) + Math.min(1, r.baron / 2)) / 2 }, { t: 'Druk numeru', tekst: `dzień ${Math.min(r.dzien, r.koniec)} z ${r.koniec}`, ok: false, p: r.dzien / r.koniec }]; }, bot: bot6 },
    7: { start: start7, cele: k => { const r = k.g.r, z = zysk7(k); return [{ t: 'Zarób więcej niż baron', tekst: `${KG.liczba(z.ty)} : ${KG.liczba(z.baron)}`, ok: z.ty > z.baron, p: ogr(0.5 + (z.ty - z.baron) / 400, 0, 1), zle: z.baron > z.ty }, { t: 'Własny zysk', jest: z.ty, cel: P(k, 40, 70, 90, 105), ok: z.ty >= P(k, 40, 70, 90, 105) }, { t: 'Loty', tekst: `${Math.min(r.i + 1, 12)} z 12`, ok: false, p: (r.i + 1) / 12 }]; }, bot: bot7 },
    8: { start: start8, cele: k => { const r = k.g.r, z = zamk(k), zl = r.koniec - r.dzien; return [{ t: 'Zamknij sprawy', jest: z, cel: r.celS, ok: z >= r.celS }, { t: 'Dopłyń do Trzech Latarni', tekst: `dzień ${r.dzien} z ${r.koniec}`, ok: r.port === 'latarnie' && z >= r.celS, p: r.dzien / r.koniec, zle: zl <= 6 }]; }, bot: bot8 }
  };
  ROZ[1].poDniach = ROZ[8].poDniach = () => {};
  function sprawdzKoniec(k) { if (k.wynik) return; const g = k.g, r = g.r; if (k.nr === 1 && r.dzien > r.koniec) KG.porazka(k, `Dzień ${r.koniec} minął. Kapitan portu wystawia „Klementynę” na licytację razem z kotem.`); if (k.nr === 8 && r.dzien > r.koniec) KG.porazka(k, `Dzień ${r.koniec} minął. Zamknięte sprawy: ${zamk(k)}. Reszta przyszła na nabrzeże osobiście.`); }

  // ---- Epilog: wymienia to, co naprawdę się wydarzyło -----------------------------------------------------------------------------------------------------------------
  const KONIEC = {
    prom: 'Statek ma na burcie nową nazwę i biały krzyż namalowany przez Ugo, trochę za duży. Salome prowadzi maszynownię i resztę.', zeznanie: 'Piąta część artykułu miała jedenaście stron i twoje nazwisko w drugim zdaniu. Zeznawać trzeba było cztery dni. Krzesło było niewygodne, ale własne.', baron: 'Baron kupił statek, garnitur i kapelusz. Statek pływa dalej, tylko listy przychodzą teraz do niego. Nie otwiera ich.', zatop: '„Klementyna” poszła na dno przy trzeciej latarni, prosto, jak na wizytę. Kapelusz wypłynął. Ktoś go zabrał na pomost.', zostan: 'Statek zawrócił. Na nabrzeżu w Santa Rosalbie leży nowa wizytówka z twoim nazwiskiem. Druga zasada wisi w kajucie, oprawiona.'
  };
  function epilog(k) {
    const g = k.g, w = g.wyb, s = sumienie(g), l = [KONIEC[w.koniec] || 'Statek stoi w porcie. Decyzja też.'];
    l.push({ rozejm: 'W dolinie Osy trwa rozejm. Pułkownik i Kozica kłócą się teraz o most, przy użyciu architektów.', A: 'Dolinę Osy wzięła Amarra. Na stacji gra orkiestra, w górach nie gra nikt.', B: 'Dolinę Osy wziął Front Górski. Kozica dostała biurko i patrzy na nie jak na minę.', trwa: 'W dolinie Osy nadal strzelają, skrzyniami od kogoś innego.' }[w.wojna] || 'O dolinie Osy gazety przestały pisać.');
    l.push(w.velmoria === 'junta' ? 'W Velmorii junta świętowała rocznicę na nowych ciężarówkach.' : 'W Velmorii oddział dziecięcy przetrwał zimę.'); l.push({ zrodlo: 'Ines Aldecoa dostała nagrodę i podziękowała „komuś, kto pływa”.', baron: 'Ines Aldecoa ma na ścianie czwartą część i proces z baronem. Proces wygrywa.', cisza: 'Ines Aldecoa nadal ma szkic czwartej części. Co rok dopisuje w nim jedno zdanie.', statek: 'Czwarta część artykułu wisi w kapitanacie, oprawiona.' }[w.artykul] || '');
    (w.sprawy || []).slice(0, 4).forEach(([id, j]) => l.push(spr(id).o[j].w)); l.push(g.zaloga.salome ? '' : 'Salome odeszła w połowie drogi i nie przysłała adresu.');
    l.push(`W szufladzie leży ${g.listy.length} ${odmiana(g.listy.length, 'list', 'listy', 'listów')}: ${s.dobre} z podziękowaniem, ${s.zle} bez.`); l.push(`U notariusza czeka ${tal(g.depozyt)}`); l.push(s.zle > s.dobre ? 'Wujek przeczytał wszystkie i tego wieczoru nie żartował.' : 'Wujek Teofil hoduje kozy przy trzeciej latarni. O pogrzebie mówi, że był potrzebny.'); return l.filter(Boolean).join(' ');
  }
  function nowa(k) { k.g = { kasa: 0, depozyt: 0, licz: 0, L: nowaLad(6), keja: [], rel: {}, wiz: {}, pamiec: {}, dz: [], bilans: { zwykly: 0, pomoc: 0, bron: 0 }, listy: [], zaloga: { ugo: 1, salome: 1, bogusz: 1, linnea: 1 }, przedm: [], skrz: null, wyb: {}, log: [], roz: null, r: {} }; }
  function zacznij(k) {
    const g = k.g; g.roz = null; g.log = []; g.zdjete = []; g.nowina = '';
    if (k.nr > 1) poczta(k, 3); const zle = g.dz.filter(d => ZLE_TW.includes(d.t)).reduce((a, d) => a + d.n, 0), pom = g.bilans.pomoc; if (k.nr === 5 && g.zaloga.salome && g.wyb.wojna !== 'rozejm' && zle > 26 && pom < zle * 0.6) { g.zaloga.salome = 0; g.nowina = 'Salome Keita zostawiła klucz francuski i kartkę: „Policzyłam skrzynie. Płynę innym statkiem”.'; }
    ROZ[k.nr].start(k); if (k.nr > 1) szuflada(k); g.poczatek = 1;
  }
  const PREF = { 2: 'notes', 3: 'stempel', 4: 'medal', 5: 'beczka', 6: 'blankiet', 7: 'weksel', 8: 'kompas' };
  function bot(k) { if (k.g.skrz) wezPrzedmiot(k, PREF[k.nr]); ROZ[k.nr].bot(k); }
  function kontrola(k) {
    const g = k.g; if (g.kasa < 0) return `ujemna kasa ${g.kasa} (r${k.nr})`; const z = new Set(); for (const s of g.L.sk) for (const [x, y] of pola(s)) { const q = x + ',' + y; if (kadlub(x, y) || y >= g.L.h) return `skrzynia poza kadłubem ${s.t} ${q}`; if (z.has(q)) return `dwie skrzynie w jednym miejscu ${q}`; z.add(q); }
    const ids = g.L.sk.concat(g.keja).map(s => s.i); if (new Set(ids).size !== ids.length) return 'ta sama skrzynia dwa razy'; return null;
  }

  KG.gra('bron', {
    nowa, zacznij, cele: k => ROZ[k.nr].cele(k), epilog, bot, kontrola,
    // dane dla ekranu
    T, PORTY, MORZE, KRAW, PKT, STREFY, POGODA, TRYBY, KTO, TEMATY, MINY, STYLE, LISTY, PRZEDM, ZALOGA, CELNICY, DNA, ODCINKI, STR, MOC, KOL6, MIEJSCE6, TYPY7, SPRAWY, ZAKON, PRZYST, PW, PH, W, S,
    // odczyty
    ksztalt, OBR, kadlub, wDnie, pola, spadek, nad, statek, szkody, siatka, planRejsu, cenaKupna, cenaSprz, naStatku, wiesc, tresc, sumienie, zysk2, mozeZamknac, cenaLotu, celnik, warstwy, znajdzie, masaZak, zysk4, suma4, koszt4, zostalo4, wartZam, widoczne4, pola5, zasieg, godzina, noc, kurs5, przystan5, maksV, plytko5, dni6, dniInes, dowod6, udow, slad6, wart7l, wartosc7, zysk7, mina7, moze7, dzien7, imie7, wolneWiz, zamk, spr, mozna8, rel, tal, skrzyn, dni, ma, podparte,
    // ruchy
    postaw, zdejmij, bosman, wezPrzedmiot, przeczytane, kup, sprzedaj, przyjmij, oddajZlecenie, tankuj, kredens, plyn, czekaj, splac, podaj, argument, zapytaj, milcz, kapelusz, bierz, odejdz, wstan, przysiadz, dalej2, zamknijHotel, zmienDno, popytaj, dokup, odprawa, sztuczka, patrz, dalej3, kup4, zwroc4, kolejnosc, targuj4, wyplyn4, dalej4,
    wyrusz5, krok5, abordaz5, boja5, farba5, wyladuj5, jedz6, zabierz6, podmien6, podstaw6, teczka6, czekaj6, wywiad6, odpowiedz6, licytuj7, zegar7, koperta7, nastepny7, zrealizuj7, wieczor7, rano7, bilans7, sprawa8, final8, zakoncz8, miejsce
  });
})(typeof window !== 'undefined' ? window : globalThis);
