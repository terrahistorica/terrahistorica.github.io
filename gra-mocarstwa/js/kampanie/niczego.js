// ============================================================================
//  MOCARSTWA – kampania „Państwo z niczego”: budowa miasta na siatce (zasady, bez okien; działa też w Node)
//  Ekran: niczego-ekran.js, wygląd: niczego.css, szkielet: rdzen.js.
//
//  Plansza: pola 0–139 to miasto (14×10), 140–195 to drugi brzeg (8×7, od 6. rozdziału). Tura = tydzień.
//  Stan k.g: {
//    m            miasto (GDA…), t tydzień rozdziału, limit, T wszystkie tygodnie, kasa, zyw (zapas), pal (paliwo), racje 0/1,
//    p[]          pola: { t: teren, b: budynek, l: ludzie, c: tygodnie budowy, n: tygodnie dobrego nastroju, d: budynek na dachu, dc: budowa dachu,
//                 off: wyłączony, zaj: siła obcych ludzi, og: pożar, wor: worki, smi: ulica zatarasowana, os: mieszkaniec, kraj: ambasada, dz: dzierżawa,
//                 nm: [{ n, v, t }] czasowe zmiany nastroju, nowy: postawiony w tym tygodniu, ew: wywiezieni }
//    wyj[]        drogi wylotowe { p, otw }, kabel / rura: 1 = działa, os{} mieszkańcy { d: pole, przy: przyjaźń, pro: prośba, bylo: [] },
//    listy[]      kartki na tablicy, zap[] zapowiedziane kłopoty { co, p, za }, nast[] nastrój całego miasta, licz{} rzeczy pamiętane do epilogu,
//    r{}          stan bieżącego rozdziału (opis przy każdym rozdziale), zd[] co się stało w ostatnim tygodniu (dla animacji), wer licznik zmian }
//  Ruchy (k, …) → { ok, blad?, tekst? }: na końcu pliku, w KG.gra('niczego', …).
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { szansa, rzut, wybierz, tasuj, zWag, ogr, odmiana, poz } = KG;

  // ---- Liczby do strojenia (łatwy, średni, trudny, legenda) ---------------------------------------------------------------------------------------------------
  const L = {
    ekipy: 3, ulice: 6, najada: 4, bankrut: -15, podatek: 5, utrzB: 4, kabel: 12,          // budowy i ulice na tydzień; ilu ludzi zjada 1 porcję; dług kończący grę; prąd z kabla
    kasa: [58, 46, 42, 39], kasaMin: [48, 38, 33, 29], kasaMax: [85, 66, 56, 48],
    limit: { 1: [15, 12, 10, 9], 2: [12, 12, 12, 12], 3: [16, 13, 12, 12], 4: [18, 16, 15, 14], 5: [15, 13, 12, 12], 6: [15, 13, 12, 11], 7: [10, 11, 12, 12], 8: [13, 12, 11, 10] },
    r1ludzie: [14, 21, 33, 35],
    r2glod: [3, 2, 2, 1], r2ludzie: [0.75, 0.85, 0.9, 0.92], r2ucieka: [3, 6, 10, 11], r2domy: [0.65, 0.75, 0.82, 0.88],
    r3cel: [3, 4, 5, 5], r3prog: [5, 7, 7, 8], r3trasa: 14,
    r4rez: [45, 70, 103, 110], r4obieg: 60,
    r5sila: [2, 3, 3, 4], r5zajete: [3, 5, 7, 8], r5straz: [5, 3, 2, 2], r5fale: { latwy: [4], sredni: [4, 8], trudny: [3, 6, 9], legenda: [3, 6, 9] },
    r6za: [55, 64, 75, 78], r6paczki: [0.6, 0.9, 1.7, 2.1], r6nieufnosc: [2, 4, 5, 5], r6prog: [6, 7, 7, 7], r6przeslo: 13,
    r7pociski: [2, 2.7, 3.5, 4], r7kolumna: [3, 4, 4, 5], r7ludzie: [0.65, 0.67, 0.7, 0.72],
    r8holt: [0.6, 1.7, 2, 2.4]
  };
  const lb = (k, t) => poz(k, ...t);

  // ---- Siatka -----------------------------------------------------------------------------------------------------------------------------------------------------------
  const SZ = 14, WY = 10, NA = SZ * WY, SB = 8, WB = 7, N = NA + SB * WB;
  const xy = i => (i < NA ? [i % SZ, Math.floor(i / SZ)] : [(i - NA) % SB, Math.floor((i - NA) / SB)]), naB = i => i >= NA;
  const pole = (x, y, b) => (b ? (x < 0 || y < 0 || x >= SB || y >= WB ? -1 : NA + y * SB + x) : x < 0 || y < 0 || x >= SZ || y >= WY ? -1 : y * SZ + x);
  const odl = (i, j) => { if (naB(i) !== naB(j)) return 99; const [a, b] = xy(i), [c, d] = xy(j); return Math.max(Math.abs(a - c), Math.abs(b - d)); };
  const S4 = [], ZAS = [];                                                         // sąsiedzi przez bok; ZAS[r][i] = pola w promieniu r (kwadrat), bez środka
  for (let i = 0; i < N; i++) { const [x, y] = xy(i), b = naB(i); S4.push([[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, c]) => pole(x + a, y + c, b)).filter(j => j >= 0)); }
  for (let r = 0; r <= 6; r++) ZAS.push(Array.from({ length: N }, (_, i) => { const l = []; if (r) for (let j = naB(i) ? NA : 0; j < (naB(i) ? N : NA); j++) if (j !== i && odl(i, j) <= r) l.push(j); return l; }));

  // ---- Budynki ----------------------------------------------------------------------------------------------------------------------------------------------------------
  // k koszt, od rozdział, mie mieszkańcy, prac pracownicy, prad pobór, daje prąd, woda = potrzebuje wody, zw zasięg wody, hal/br zasięg hałasu/brudu, utrz koszt na tydzień,
  // dach = stawiany na dachu, brzeg: 'morze' (głęboka woda obok) lub 'woda', czas budowy (tygodnie), dz dział tacki, op krótki skutek
  const B = {
    ratusz: { n: 'Ratusz' }, slup: { n: 'Kabel z lądu' }, zbiornik: { n: 'Wieża ciśnień' }, kopalnia: { n: 'Kopalnia', prac: 4, hal: 1, br: 1, kasa: 3 }, ruina: { n: 'Ruina' },
    droga: { n: 'Ulica', k: 1, od: 1, dz: 'miasto', op: 'łączy z ratuszem' },
    dom: { n: 'Dom', k: 4, od: 1, mie: 4, prad: 1, woda: 1, dz: 'miasto', op: '4 mieszkańców' },
    kamienica: { n: 'Kamienica', mie: 7, prad: 1, woda: 1 },
    park: { n: 'Park', k: 3, od: 1, dz: 'miasto', op: 'nastrój +1 w zasięgu 2, tłumi hałas' },
    studnia: { n: 'Studnia', k: 3, od: 1, zw: 2, dz: 'miasto', op: 'woda w zasięgu 2' },
    szkola: { n: 'Szkoła', k: 8, od: 1, prac: 3, prad: 1, utrz: 1, dz: 'miasto', op: 'nastrój +1 w zasięgu 3' },
    ogrod: { n: 'Ogród', k: 3, od: 1, prac: 1, woda: 1, dz: 'zywnosc', op: '2 porcje, +1 przy drugim ogrodzie' },
    przystan: { n: 'Przystań rybacka', k: 6, od: 1, prac: 2, brzeg: 'woda', dz: 'zywnosc', op: '3 porcje, +1 przy otwartej wodzie' },
    farma: { n: 'Farma dachowa', k: 4, od: 1, prac: 1, dach: 1, dz: 'zywnosc', op: '1 porcja, na kamienicy 2' },
    targ: { n: 'Targ', k: 6, od: 1, prac: 2, dz: 'praca', op: 'nastrój +1 w zasięgu 3, dochód od domów' },
    warsztat: { n: 'Warsztat', k: 6, od: 1, prac: 4, prad: 1, hal: 1, dz: 'praca', op: 'dochód 1, +1 przy innym warsztacie, 4 miejsca pracy' },
    wiatrak: { n: 'Wiatrak', k: 7, od: 1, daje: 4, hal: 1, dz: 'prad', op: 'prąd 4, więcej na wzgórzu i brzegu' },
    magazyn: { n: 'Magazyn', k: 5, od: 2, prac: 1, dz: 'zywnosc', op: 'zapas +20' },
    agregat: { n: 'Elektrownia', k: 9, od: 2, prac: 2, daje: 10, hal: 2, br: 2, dz: 'prad', op: 'prąd 10 za 1 paliwo' },
    panele: { n: 'Panele słoneczne', k: 4, od: 2, daje: 2, dach: 1, dz: 'prad', op: 'prąd 2, na dachu' },
    pompownia: { n: 'Pompownia', k: 8, od: 2, prac: 1, prad: 1, zw: 4, dz: 'miasto', op: 'woda w zasięgu 4' },
    szpital: { n: 'Szpital', k: 11, od: 2, prac: 3, prad: 2, woda: 1, utrz: 1, czas: 2, dz: 'miasto', op: 'nastrój +1 w zasięgu 4' },
    ambasada: { n: 'Ambasada', k: 6, prad: 1 },
    pomnik: { n: 'Pomnik', k: 5, od: 3, dz: 'miasto', op: 'kultura w zasięgu 2, podoba się gościom' },
    teatr: { n: 'Teatr', k: 9, od: 3, prac: 2, prad: 1, dz: 'miasto', op: 'kultura w zasięgu 3, podoba się gościom' },
    nasyp: { n: 'Nasyp', k: 4, od: 3, dz: 'miasto', op: 'zamienia mieliznę w ląd' },
    przetwornia: { n: 'Przetwórnia', k: 7, od: 4, prac: 3, prad: 1, dz: 'praca', op: 'konserwy: 1 + przystanie i ogrody w zasięgu 3' },
    tkalnia: { n: 'Tkalnia', k: 8, od: 4, prac: 3, prad: 1, dz: 'praca', op: 'tkaniny: 1 + domy w zasięgu 1' },
    fabryka: { n: 'Fabryka', k: 12, od: 4, prac: 5, prad: 2, hal: 2, br: 2, czas: 2, dz: 'praca', op: 'maszyny: 1 + warsztaty w zasięgu 2' },
    stocznia: { n: 'Stocznia', k: 13, od: 4, prac: 4, prad: 2, hal: 1, brzeg: 'morze', czas: 2, dz: 'praca', op: 'statek z 2 maszyn' },
    bank: { n: 'Bank', k: 9, od: 4, prac: 2, prad: 1, dz: 'praca', op: 'kurs +5, dochód 1' },
    port: { n: 'Port', k: 12, od: 4, prac: 4, prad: 1, brzeg: 'morze', hal: 1, czas: 2, dz: 'praca', op: 'dochód 3, sprowadza żywność' },
    posterunek: { n: 'Posterunek', k: 7, od: 5, prac: 2, prad: 1, utrz: 1, dz: 'obrona', op: 'wspiera straż w zasięgu 2' },
    swietlica: { n: 'Świetlica', k: 5, od: 5, prac: 1, prad: 1, dz: 'miasto', op: 'kultura w zasięgu 2, nacisk na obcych' },
    prom: { n: 'Przystań promowa', k: 6, od: 6, prac: 1, brzeg: 'woda', dz: 'praca', op: 'łączy z drugim brzegiem' },
    szklarnia: { n: 'Szklarnia', k: 9, od: 6, prac: 2, prad: 2, woda: 1, dz: 'zywnosc', op: '5 porcji' },
    odsalarnia: { n: 'Odsalarnia', k: 11, od: 6, prac: 2, prad: 2, zw: 6, brzeg: 'woda', dz: 'miasto', op: 'woda w zasięgu 6' },
    schron: { n: 'Schron', k: 5, od: 7, dz: 'obrona', op: 'chroni ludzi w zasięgu 2' },
    bateria: { n: 'Bateria', k: 9, od: 7, prac: 3, hal: 2, dz: 'obrona', op: 'zestrzeliwuje 1 pocisk w zasięgu 3' },
    straz: { n: 'Straż pożarna', k: 6, od: 7, prac: 2, dz: 'obrona', op: 'gasi w zasięgu 3' },
    koszary: { n: 'Koszary', k: 9, od: 7, prac: 3, hal: 2, dz: 'obrona', op: 'kolumna traci 2 siły w zasięgu 2' },
    atrapa: { n: 'Makieta baterii', k: 2, od: 7, dz: 'obrona', op: 'ściąga ostrzał na siebie' },
    barykada: { n: 'Barykada', k: 2, od: 7, dz: 'obrona', op: 'na ulicy, zatrzymuje kolumnę' },
    uniwersytet: { n: 'Uniwersytet', k: 15, od: 8, prac: 4, prad: 1, utrz: 1, czas: 2, dz: 'miasto', op: 'jak szkoła w zasięgu 5, delegacje +1' },
    palac: { n: 'Pałac Narodów', k: 18, od: 8, prac: 3, prad: 2, utrz: 1, czas: 3, dz: 'miasto', op: 'trzecia rozmowa w tygodniu' },
    // miejsca zastane: każde można raz zamienić w jedną z dwóch rzeczy
    fort: { n: 'Stary fort', zam: ['muzeum', 'garnizon'] }, latarnia: { n: 'Stara latarnia', zam: ['swiatlo', 'radio'] }, dworzec: { n: 'Pusty dworzec', zam: ['hala', 'skladnica'] }, archiwum: { n: 'Zamknięte archiwum', zam: ['czytelnia', 'areszt'] },
    muzeum: { n: 'Muzeum w forcie', k: 7, prac: 2, spec: 'fort', op: 'kultura w zasięgu 4, goście +2' }, garnizon: { n: 'Garnizon w forcie', k: 7, prac: 3, spec: 'fort', hal: 1, op: 'koszary o zasięgu 3' },
    swiatlo: { n: 'Czynna latarnia', k: 5, prac: 1, spec: 'latarnia', op: 'dochód 2, jedna łódź więcej' }, radio: { n: 'Radio w latarni', k: 6, prac: 2, prad: 1, spec: 'latarnia', op: 'nastrój całego miasta +1' },
    hala: { n: 'Hala targowa', k: 8, prac: 3, spec: 'dworzec', op: 'targ o zasięgu 5' }, skladnica: { n: 'Składnica', k: 6, prac: 1, spec: 'dworzec', op: 'zapas +40' },
    czytelnia: { n: 'Otwarte archiwum', k: 6, prac: 2, spec: 'archiwum', op: 'szkoła o zasięgu 4, dowody na Stolicę' }, areszt: { n: 'Areszt', k: 6, prac: 2, spec: 'archiwum', op: 'posterunek o zasięgu 3' }
  };
  for (const id in B) B[id].id = id;
  const DOMY = ['dom', 'kamienica'], jestDom = b => b === 'dom' || b === 'kamienica', POSTER = { posterunek: 2, areszt: 3 }, WOJSKO = { koszary: 2, garnizon: 3 };
  const DZIALY = { miasto: 'Miasto', zywnosc: 'Żywność', prad: 'Prąd', praca: 'Praca', obrona: 'Obrona' };
  const TACKA = Object.keys(B).filter(b => B[b].od);
  const TOWARY = { kon: { n: 'konserwy', c: 1 }, tka: { n: 'tkaniny', c: 1.2 }, mas: { n: 'maszyny', c: 2 }, sta: { n: 'statki', c: 6 } };

  // ---- Miasta ------------------------------------------------------------------------------------------------------------------------------------------------------------
  // . ląd  ~ głębia  - mielizna  ^ wzgórze  f drzewa  # skała  V wulkan  o rzeka  + ulica  = most  X wylot  R ratusz  D dom  T targ  P port  W warsztat  O ogród
  // C kabel  H wieża ciśnień  F fort  L latarnia  B dworzec  A archiwum  K kopalnia
  const M = {
    GDA: { n: 'Gdańsk', d: 'Gdańsku', cecha: 'Mielizny', op: 'Wiatraki stają też na mieliźnie, nawet bez ulicy. Sztorm zatrzymuje port i przystanie.', kaprys: { n: 'Sztorm', b: ['przystan', 'port', 'prom', 'stocznia'], t: 'Sztorm idzie od otwartego morza. Port i przystanie staną na tydzień.' }, naMieliznie: 1,
      p: ['~~~~~~~~~~~~~~', '~--~~~~~~--~~~', '--L~~~~P~-.f..', '..+++++++o....', 'f.D+D.T+Dof.f.', '..D+DR.+.o.A..', 'X++++++++=+++X', '.C.D+.H.Wo.^^.', '...O+.F..o.^^.', 'f...X..B.off..'] },
    HAM: { n: 'Hamburg', d: 'Hamburgu', cecha: 'Dwie rzeki', op: 'Jedna nocna łódź więcej, port zarabia o 1 więcej. Przypływ zalewa budynki nad wodą.', kaprys: { n: 'Przypływ', nadWoda: 1, t: 'Woda wejdzie na nabrzeże. Wszystko, co stoi nad samą wodą, będzie przez tydzień nieczynne.' }, bon: { lodz: 1 }, port: 1,
      p: ['f.....X..f....', '.f.C.D+....^..', '..D+++++D..^..', 'X++RoT.+.A....', '.D.+o..++++++X', '..W+o.D+D.B.H.', '..L+P..+O.F...', '~~~~~~~~~--...', '~~--~~~~~~~--~', '~~~~~~~~~~~~~~'] },
    NEA: { n: 'Neapol', d: 'Neapolu', cecha: 'Wulkan', op: 'Żyzny popiół: każdy ogród daje 1 porcję więcej. Wstrząsy zatrzymują budynki w zasięgu 5 od wulkanu.', kaprys: { n: 'Wstrząsy', wulkan: 5, t: 'Wulkan chrząka. Budynki w zasięgu 5 staną na tydzień, bo nikt nie chce pracować pod żyrandolem.' }, ogrod: 1,
      p: ['~~~..f...X...#', '~~-.D.+++++.#V', '~~P+++R.T.+^##', '~-.D+D.+..+.^#', '~~.++++++++..^', '~~L+.D.A.+.O..', '~~-+.H..D++++X', '~~~+D...W+.C..', '~~~+F...B+.f..', '~~~~.f...X..f.'] },
    MAR: { n: 'Marsylia', d: 'Marsylii', cecha: 'Słońce i skały', op: 'Panele dają o 1 więcej, port zarabia o 1 więcej. Mistral zatrzymuje przystanie i farmy na dachach.', kaprys: { n: 'Mistral', b: ['przystan', 'farma'], t: 'Mistral wieje od wtorku. Łodzie zostają na brzegu, a sałata na dachach trzyma się ziemi.' }, panele: 1, port: 1,
      p: ['#..X...^^..#..', '.f.+..^^..f...', '..D+++++D..A..', 'X+++R.T++++++X', '.C.+.D.+.D.+D.', '#H.+++++W..+.#', '#..D.+.O..B+F#', '~#-L.+P~-#.+-~', '~~~--~~~~~~-~~', '~~~~~~~~~~~~~~'] },
    OSA: { n: 'Osaka', d: 'Osace', cecha: 'Ciasnota', op: 'Kamienica mieści 9 osób zamiast 7. Tajfun zatrzymuje wiatraki, przystanie i wszystko, co stoi na dachach.', kaprys: { n: 'Tajfun', b: ['wiatrak', 'przystan', 'farma', 'panele', 'prom'], t: 'Tajfun numer siedem. Dachy, wiatraki i łodzie odpoczywają przez tydzień.' }, kamienica: 2,
      p: ['~~~~~...X...f.', '~~~~P+++++D.^^', '~~--.D.T+D.^^.', '~~~oooo.+.A.^.', '~~L++++++++++X', '~~~D+.R.D+.C..', '~~-.+W.H.+B...', '~~~D+++++++...', '~~~~F.O.+..f..', '~~~~~...X.....'] },
    RIO: { n: 'Rio de Janeiro', d: 'Rio de Janeiro', cecha: 'Strome wzgórza', op: 'Na wzgórzach buduje się bez dopłaty, parki sięgają o 1 pole dalej. Raz na jakiś czas karnawał: warsztaty stoją, nastrój rośnie.', kaprys: { n: 'Karnawał', b: ['warsztat', 'fabryka', 'tkalnia', 'przetwornia', 'stocznia'], nast: 1, t: 'Karnawał. Zakłady staną na tydzień. Próba przełożenia karnawału zakończyła się śmiechem.' }, wzgorza: 1, park: 1,
      p: ['^^^.X...^^^.~~', '^^..+.D..^^.~~', '^.D.+++++...-~', 'X++++.TD+.A.~~', '.^^.R+++++++P~', '^^^D+.D.+.D.-~', '^^.C+...+W..~~', '^.H.+O.++L-~~~', '..F.+.~~~~~~~~', '^..BX-~~~~~~~~'] },
    PER: { n: 'Perth', d: 'Perth', cecha: 'Koniec drogi', op: 'Kopalnia daje dochód 3, panele o 1 więcej. Studnie sięgają tylko 1 pole. Upał zmniejsza zbiory.', kaprys: { n: 'Upał', b: ['ogrod', 'farma'], t: 'Czterdzieści sześć stopni w cieniu. Cień zajęty. Ogrody i farmy dachowe nic w tym tygodniu nie dadzą.' }, panele: 1, studnia: -1,
      p: ['~~~..........f', '~~-.D+++.DK...', '~~~.D+.++++...', '~~P+++R.+++++X', '~~-.+.T.+.^^..', '~~~L+.D.+.^^^.', '~-~.+++++A.^..', '~~~.D.+.C.....', '~--F.D+WH.f...', '~~~..OX....B..'] },
    KAP: { n: 'Kapsztad', d: 'Kapsztadzie', cecha: 'Wiatr od gór', op: 'Wiatraki dają o 1 więcej, kopalnia daje dochód 3. Wichura zrywa farmy z dachów i roznosi ogień dwa razy szybciej.', kaprys: { n: 'Wichura', b: ['farma', 'przystan'], t: 'Wichura spod góry. Farmy dachowe i przystanie stoją przez tydzień, kapelusze lecą do Australii.' }, wiatrak: 1, ogien: 1,
      p: ['###^^^####.X..', '^##^^###^..+..', '..^^^.^^.A.+.f', 'X+++++++++++..', '.D.+D.R.T+DD..', '.H.+.++++++W..', 'C..+D+D.O.+...', '.L.P.+F.B.+K..', '-~~~~-.f..+...', '~~~~~~~--.X.f.'] }
  };
  const BRZEG2 = [
    { n: 'Zatorze', p: ['~~..f...', '~~.D.^^.', '~-+++D..', '~~+.+.Df', '~N+++++X', '~~.D.+D.', '~~~..D..'] },
    { n: 'Rybitwy', p: ['~~f.D...', '~~+++D^.', '~-+.+..X', '~N+++++.', '~~D+.D+f', '~~.+.O+.', '~~~D..D.'] },
    { n: 'Młyniska', p: ['~~~.D.f.', '~~D+++..', '~~.+.+D^', '~N+++++X', '~-.D.+..', '~~f.D+D.', '~~~..O..'] }
  ];
  const ZNAKI = { R: 'ratusz', D: 'dom', T: 'targ', P: 'port', W: 'warsztat', O: 'ogrod', C: 'slup', H: 'zbiornik', F: 'fort', L: 'latarnia', B: 'dworzec', A: 'archiwum', K: 'kopalnia', N: 'prom' };

  // ---- Mieszkańcy --------------------------------------------------------------------------------------------------------------------------------------------------------
  // pom: pomoc, gdy przyjaźń co najmniej 1; pt: co to daje; pros: prośby [{ od: rozdział, W: warunek przy domu, t: treść, d: podziękowanie }]
  const O = {
    bruno: { n: 'Bruno Tavares', z: 'rybak', pom: { lodz: 1 }, pt: 'jedna nocna łódź więcej', pros: [
      { od: 1, W: { w: 'blisko', b: ['przystan'], r: 3 }, t: 'Mam łódź, sieć i syna. Nie mam pomostu. Łódź stoi w salonie i żona zaczyna dawać do zrozumienia.', d: 'Łódź wyszła z salonu przez okno. Okno i tak było brzydkie.' },
      { od: 4, W: { w: 'blisko', b: ['magazyn', 'skladnica', 'przetwornia'], r: 3 }, t: 'Złowiliśmy tyle sardynek, że śpią u nas goście. Przydałby się magazyn albo przetwórnia w okolicy.', d: 'Sardynki wyprowadzone. Zapach obiecał, że też kiedyś pójdzie.' } ] },
    halina: { n: 'Halina Wrzos', z: 'emerytowana stenotypistka', pom: { glos: 1 }, pt: 'pisma do delegacji bez jednego błędu: poparcie +1', pros: [
      { od: 1, W: { w: 'cisza', r: 2 }, t: 'Czterdzieści lat w hali maszyn do pisania. Proszę o ciszę. W zasięgu dwóch pól nie chcę słyszeć niczego, co ma silnik.', d: 'Słyszę własny zegar. Okazało się, że się spóźnia.' },
      { od: 3, W: { w: 'blisko', b: ['pomnik'], r: 2 }, t: 'Deklarację niepodległości przepisywałam trzy razy, bo ktoś lał herbatę. Pomnik herbaty wystarczy. Może być abstrakcyjny.', d: 'Pomnik bardzo podobny. Zwłaszcza ucho.' } ] },
    amara: { n: 'dr Amara Nwosu', z: 'lekarka', pom: { leczenie: 1 }, pt: 'w czasie ostrzału ginie mniej ludzi', pros: [
      { od: 2, W: { w: 'blisko', b: ['szpital'], r: 3 }, t: 'Przyjmuję w kuchni. Wczoraj pacjent dostał diagnozę i zupę, i pomylił, co jest na receptę. Potrzebny szpital, niedaleko.', d: 'Kuchnia znów jest kuchnią. Pacjenci pytają o zupę.' },
      { od: 1, W: { w: 'blisko', b: ['studnia', 'zbiornik', 'pompownia'], r: 2 }, t: 'Połowa moich recept to „proszę umyć ręce”. Druga połowa zależy od tego, czy jest czym. Poproszę o wodę bliżej domu.', d: 'Ręce umyte. Liczba recept spadła o połowę.' } ] },
    idris: { n: 'Idris Belkacem', z: 'piekarz', pom: { oszczedny: 1 }, pt: 'miasto zjada o jedną dziesiątą mniej', pros: [
      { od: 1, W: { w: 'blisko', b: ['targ', 'hala'], r: 2 }, t: 'Wstaję o trzeciej, a o siódmej jeszcze niosę chleb na drugi koniec miasta. Targ pod domem i wszyscy jemy ciepłe.', d: 'Pierwszy raz od lat ktoś powiedział, że chleb jest za gorący.' },
      { od: 5, W: { w: 'czysto', r: 2 }, t: 'Bułki z sadzą to nie jest nowy smak, choć jeden klient wziął dwie. Proszę o czyste powietrze w zasięgu dwóch pól.', d: 'Bułki znów są białe. Klient od sadzy pyta, kiedy wrócą tamte.' } ] },
    mei: { n: 'Zhao Mei-Ling', z: 'nauczycielka', pom: { straz: 1 }, pt: 'jedna para w straży sąsiedzkiej więcej', pros: [
      { od: 1, W: { w: 'blisko', b: ['szkola', 'czytelnia'], r: 3 }, t: 'Prowadzę lekcje w autobusie, który nie jeździ. Dzieci nauczyły się już wszystkiego o skrzyni biegów. Prosimy o szkołę.', d: 'Mamy tablicę! Autobus został w sercach i na podwórku.' },
      { od: 3, W: { w: 'blisko', b: ['park'], r: 1 }, t: 'Zajęcia z przyrody prowadzę na jednym dmuchawcu. Wczoraj zawiał wiatr. Potrzebny park tuż obok domu.', d: 'Dzieci policzyły drzewa. Potem jeszcze raz, bo jedno się poruszyło i to był pan Hamid.' } ] },
    otto: { n: 'Otto Brandl', z: 'elektryk', pom: { prad: 2 }, pt: 'prąd +2', pros: [
      { od: 1, W: { w: 'blisko', b: ['wiatrak'], r: 3 }, t: 'Jeden kabel ze Stolicy na całe miasto. Ja bym na jednym kablu nawet lampki nie powiesił. Postawcie wiatrak, choćby mały.', d: 'Kręci się. Siedzę i patrzę. Żona mówi, że to lepsze niż telewizor i że mam wstać.' },
      { od: 2, W: { w: 'blisko', b: ['panele'], r: 2 }, t: 'Mam w piwnicy instrukcję paneli słonecznych w czterech językach. Szkoda, żeby się zmarnowała.', d: 'Instrukcja przydała się pod nogę od stołu. Panele działają.' } ] },
    rosa: { n: 'Rosalind Pike', z: 'była celniczka', pom: { kasa: 1 }, pt: 'dochód +1 na tydzień', pros: [
      { od: 2, W: { w: 'ratusz', max: 6 }, t: 'Chodzę do ratusza codziennie, bo ktoś musi. Droga ma być nie dłuższa niż sześć pól ulicą. Buty są moje, nie państwowe.', d: 'Pięć minut. Zdążyłam złożyć skargę i wrócić na zupę.' },
      { od: 4, W: { w: 'blisko', b: ['bank'], r: 3 }, t: 'Trzymam oszczędności w pudle po cle na porcelanę. Pudło jest solidne, ale nie daje procentów.', d: 'Pudło wróciło do domu. Ma teraz własny rachunek, na okaziciela.' } ] },
    kofi: { n: 'Kofi Mensah', z: 'murarz', pom: { ulice: 1 }, pt: 'ulice za darmo', pros: [
      { od: 1, W: { w: 'blisko', b: ['warsztat'], r: 3, n: 1 }, t: 'Kielnię naprawiam łyżką, a łyżkę kielnią. Warsztat w okolicy i jedno z dwojga będę mógł odłożyć.', d: 'Łyżka wróciła do kuchni. Zupa smakuje trochę zaprawą.' },
      { od: 5, W: { w: 'domy', r: 2, n: 4 }, t: 'Murarz bez sąsiadów to człowiek, który gada z pustakami. Cztery inne domy w zasięgu dwóch pól i przestanę.', d: 'Mam sąsiadów. Pustaki rozumieją i nie mają żalu.' } ] },
    signe: { n: 'Signe Dahl', z: 'kapitanka promu bez promu', pom: { kurs: 1 }, pt: 'jeden kurs promu więcej', pros: [
      { od: 1, W: { w: 'wolnybrzeg', r: 2 }, t: 'Ze swojego okna widzę kawałek nabrzeża. Zostawcie przez pięć tygodni jedno puste pole nad wodą, najwyżej dwa pola od domu. Lubię wiedzieć, że mogę odpłynąć.', d: 'Pole nadal puste, widok nadal mój. Nie odpływam.', trwa: 5 },
      { od: 6, W: { w: 'blisko', b: ['prom', 'port'], r: 5 }, t: 'Dwadzieścia lat na promie. Umiem dopłynąć do każdego brzegu, byle był pomost po tej stronie i niedaleko łóżka.', d: 'Prom punktualny. Pasażerowie nie, ale na to nie ma lekarstwa.' } ] },
    paolo: { n: 'Paolo Grasso', z: 'właściciel kawiarni', pom: { trasa: 1 }, pt: 'częstuje gości: ocena trasy +1', pros: [
      { od: 1, W: { w: 'blisko', b: ['park'], r: 2, n: 1 }, t: 'Kawiarnia ma cztery stoliki, wszystkie patrzą na mur. Mur jest porządny, ale mało mówi. Prosimy o park.', d: 'Goście patrzą na drzewo i zamawiają drugą kawę. Drzewo nie bierze prowizji.' },
      { od: 3, W: { w: 'blisko', b: ['teatr', 'muzeum'], r: 3 }, t: 'Po teatrze ludzie rozmawiają, a jak rozmawiają, to piją. Teatr albo muzeum, niedaleko.', d: 'Po premierze rozmawiali do drugiej w nocy. Głównie o tym, gdzie zostawili płaszcze.' } ] },
    yuki: { n: 'Yuki Tanabe', z: 'radioamatorka', pom: { nasluch: 1 }, pt: 'słyszy, gdzie stanie jeden patrol', pros: [
      { od: 1, W: { w: 'wysoko', r: 1 }, t: 'Antena działa tylko tam, gdzie nic jej nie zasłania. Przez cztery tygodnie nie stawiajcie tuż obok domu żadnych zakładów ani wiatraków. Domy mogą zostać.', d: 'Złapałam Islandię! Mówili o owcach. Dwie godziny.', trwa: 4 },
      { od: 3, W: { w: 'blisko', b: ['wiatrak', 'agregat', 'panele'], r: 3 }, t: 'Radio żre prąd, a kabel jest cudzy. Coś własnego w pobliżu i będę nadawać także w czwartki.', d: 'Nadaję w czwartki. Na razie słucha mnie jedna osoba, ale bardzo uważnie, i dzwoni ze Stolicy.' } ] },
    casimir: { n: 'Casimir Dufour', z: 'notariusz', pom: { ugoda: 1 }, pt: 'dzierżawy bez kruczków: poparcie za nie +1', pros: [
      { od: 1, W: { w: 'blisko', b: ['szkola', 'czytelnia', 'areszt'], r: 4 }, t: 'Poświadczam niepodległość miasta za zwyczajową opłatą. Akta trzeba jednak gdzieś trzymać, u mnie jest kot. Wystarczy szkoła albo otwarte archiwum w zasięgu czterech pól.', d: 'Akta wyprowadzone. Kot złożył zastrzeżenie na piśmie.' },
      { od: 3, W: { w: 'nastroj', n: 7 }, t: 'Nie proszę o nic konkretnego. Proszę, żeby w moim domu dało się mieszkać z nastrojem co najmniej 7. To pojęcie prawne, sprawdziłem.', d: 'Stwierdzam zadowolenie. Podpis, pieczęć, odcisk łapy.' } ] },
    leila: { n: 'Leila Haddad', z: 'ogrodniczka', pom: { zyw: 2 }, pt: 'żywność +2', pros: [
      { od: 1, W: { w: 'blisko', b: ['ogrod'], r: 2, n: 2 }, t: 'Na balkonie rośnie u mnie dwadzieścia osiem pomidorów i sąsiad z dołu, bo podlewam szeroko. Dwa ogrody blisko domu rozwiążą sprawę.', d: 'Pomidory poszły do ziemi. Sąsiad wysechł i pozdrawia.' },
      { od: 6, W: { w: 'blisko', b: ['szklarnia', 'farma'], r: 3 }, t: 'Zimą ogród śpi, a ludzie dalej jedzą, brak konsekwencji. Szklarnia albo farma na dachu, niedaleko mnie.', d: 'W lutym zerwałam truskawkę. Jedną. Odbyło się głosowanie, kto zje.' } ] },
    tomas: { n: 'Tomás Iriarte', z: 'strażak', pom: { ogien: 1 }, pt: 'co tydzień gasi jeden pożar sam', pros: [
      { od: 2, W: { w: 'blisko', b: ['studnia', 'pompownia', 'odsalarnia'], r: 2 }, t: 'Mam wóz strażacki i pustą beczkę. To jest wóz do przyjeżdżania. Do gaszenia potrzebuję wody w pobliżu.', d: 'Beczka pełna. Wóz ruszył od razu, zostały po nim ślady i kałuża.' },
      { od: 7, W: { w: 'blisko', b: ['straz'], r: 3 }, t: 'Remiza to na razie mój garaż. Sygnał alarmowy to moja teściowa. Skuteczna, ale ma swoje godziny.', d: 'Remiza stoi. Teściowa została w rezerwie.' } ] },
    nadia: { n: 'Nadia Petkova', z: 'bankierka po godzinach', pom: { kursP: 5 }, pt: 'kurs własnych pieniędzy +5', pros: [
      { od: 2, W: { w: 'blisko', b: ['magazyn', 'skladnica'], r: 3 }, t: 'Zapas jest jak kapitał, tylko go widać i da się zjeść. Magazyn w mojej okolicy, a będę spać spokojnie i liczyć.', d: 'Policzyłam worki. Dwa razy wyszło tyle samo, w banku nigdy mi się to nie zdarzyło.' },
      { od: 4, W: { w: 'blisko', b: ['targ', 'hala', 'bank'], r: 2 }, t: 'Pieniądz musi krążyć, a u nas na ulicy krąży tylko listonosz. Poproszę o targ lub bank w zasięgu dwóch pól.', d: 'Kupiłam jabłko, dostałam resztę, wydałam resztę. Tak to ma działać.' } ] },
    eryk: { n: 'Eryk Lund', z: 'dawny latarnik', pom: { straz: 1 }, pt: 'jedna para w straży sąsiedzkiej więcej', pros: [
      { od: 1, W: { w: 'jest', b: ['swiatlo', 'radio'] }, t: 'Latarnia stoi zamknięta od jedenastu lat, a klucz mam ja, na sznurku. Uruchomcie ją jakkolwiek. Może świecić, może gadać.', d: 'Klucz oddany. Sznurek zostawiam sobie.' },
      { od: 5, W: { w: 'cisza', r: 1 }, t: 'W latarni było słychać morze. Tu słychać wiertarkę. Jedno pole ciszy wokół domu mi wystarczy.', d: 'Morza nie słychać, ale przynajmniej wiertarka przestała udawać.' } ] },
    grace: { n: 'Grace Okoth', z: 'reporterka', pom: { dowod: 1 }, pt: 'zdjęcia obcych ludzi liczą się podwójnie', pros: [
      { od: 3, W: { w: 'blisko', b: ['teatr', 'szkola', 'muzeum', 'czytelnia'], r: 3 }, t: 'Piszę o kulturze miasta. Tekst ma na razie jeden akapit i dotyczy budki z lodami. Dajcie mi coś jeszcze.', d: 'Drugi akapit gotowy! Budka z lodami prosi o sprostowanie.' },
      { od: 5, W: { w: 'blisko', b: ['posterunek', 'areszt', 'swietlica'], r: 3 }, t: 'Pod moim domem stoją panowie, którzy twierdzą, że ich nie ma. Zdjęcia wyszły ostre. Prosimy o posterunek albo świetlicę w pobliżu.', d: 'Zapytałam, skąd są. Odpowiedzieli: „stąd”. Pokazałam mapę, wskazali morze.' } ] },
    hamid: { n: 'Hamid Rahimi', z: 'taksówkarz', pom: { kasa: 1 }, pt: 'dochód +1 na tydzień', pros: [
      { od: 1, W: { w: 'ratusz', max: 5 }, t: 'Kurs do ratusza trwa u mnie dłużej niż piosenka w radiu. Klienci wysiadają i idą. Najwyżej pięć pól ulicą, da się?', d: 'Kurs trwa pół piosenki. Klienci proszą o objazd, żeby dosłuchać.' },
      { od: 2, W: { w: 'blisko', b: ['targ', 'hala', 'szpital'], r: 3 }, t: 'Taksówka stoi tam, gdzie są ludzie. Ludzie są tam, gdzie coś jest. U nas nie ma nic. Targ albo szpital, proszę.', d: 'Pierwszy postój z prawdziwego zdarzenia. Jest kolejka. Złożona z taksówek.' } ] }
  };

  // ---- Państwa, które przyślą ambasadorów --------------------------------------------------------------------------------------------------------------
  // W: warunki miejsca; lubi: dodatkowe punkty na trasie; ceni: co decyduje przy stole w 8. rozdziale; dar: stała korzyść po uznaniu
  const K = {
    ISL: { n: 'Islandia', f: '🇮🇸', a: 'Sigrún Halldórsdóttir', W: [{ w: 'cisza', r: 2 }, { w: 'morze', r: 2 }], lubi: 'morze', ceni: 'spokoj', dar: { prad: 3 }, dt: 'prąd +3', t: 'Prosimy o ciszę i widok na wodę. Rozmowę zaczniemy od milczenia, proszę się nie niepokoić.' },
    POR: { n: 'Portugalia', f: '🇵🇹', a: 'Duarte Valença', W: [{ w: 'morze', r: 1 }, { w: 'blisko', b: ['targ', 'hala'], r: 4 }], lubi: 'targ', ceni: 'handel', dar: { zyw: 2 }, dt: 'żywność +2', t: 'Ambasada nad samym morzem, targ w zasięgu spaceru. Resztę załatwi obiad.' },
    URU: { n: 'Urugwaj', f: '🇺🇾', a: 'Lucía Bentancur', W: [{ w: 'blisko', b: ['park'], r: 1 }, { w: 'domy', r: 2, n: 3 }], lubi: 'park', ceni: 'ludzie', dar: { kasa: 1 }, dt: 'dochód +1', t: 'Park tuż obok, żeby było gdzie usiąść z mate, i ludzie w sąsiedztwie, żeby było z kim.' },
    KEN: { n: 'Kenia', f: '🇰🇪', a: 'Wanjiru Kamau', W: [{ w: 'blisko', b: ['park'], r: 2, n: 1 }, { w: 'blisko', b: ['szkola', 'czytelnia', 'uniwersytet'], r: 3 }], lubi: 'szkola', ceni: 'ludzie', dar: { straz: 1 }, dt: 'straż sąsiedzka +1', t: 'Kraj poznaje się po szkołach. Proszę o jedną w zasięgu trzech pól i trochę zieleni.' },
    NEP: { n: 'Nepal', f: '🇳🇵', a: 'Prakash Gurung', W: [{ w: 'wzgorze', r: 1 }, { w: 'czysto', r: 2 }], lubi: 'wzgorze', ceni: 'spokoj', dar: { prad: 2 }, dt: 'prąd +2', t: 'Wzgórze. Rozumiemy, że macie takie, jakie macie. Powietrze ma być czyste.' },
    KAN: { n: 'Kanada', f: '🇨🇦', a: 'Marguerite Thibault', W: [{ w: 'zielen', r: 1 }, { w: 'blisko', b: ['szpital'], r: 5 }], lubi: 'drzewa', ceni: 'ludzie', dar: { leczenie: 1 }, dt: 'lepsza opieka w czasie ostrzału', t: 'Drzewo albo park obok i szpital w rozsądnej odległości. Przepraszamy za kłopot.' },
    WIE: { n: 'Wietnam', f: '🇻🇳', a: 'Trần Minh Đức', W: [{ w: 'blisko', b: ['targ', 'hala'], r: 2 }, { w: 'domy', r: 2, n: 4 }], lubi: 'kamienica', ceni: 'handel', dar: { zyw: 2 }, dt: 'żywność +2', t: 'Środek życia: targ pod oknem, domy dookoła. Ambasada w cichym parku wygląda na zamkniętą.' },
    MAR: { n: 'Maroko', f: '🇲🇦', a: 'Yasmina El Idrissi', W: [{ w: 'blisko', b: ['targ', 'hala'], r: 3 }, { w: 'blisko', b: ['warsztat', 'tkalnia'], r: 4 }], lubi: 'targ', ceni: 'handel', dar: { kasa: 1 }, dt: 'dochód +1', t: 'Targ i rzemieślnicy w okolicy. Ambasador osobiście kupuje dywany i osobiście tego żałuje.' },
    EST: { n: 'Estonia', f: '🇪🇪', a: 'Kristjan Tamm', W: [{ w: 'blisko', b: ['wiatrak', 'panele'], r: 3 }, { w: 'czysto', r: 2 }], lubi: 'wiatrak', ceni: 'prawda', dar: { prad: 2 }, dt: 'prąd +2', t: 'Czysty prąd w zasięgu trzech pól. Dokumenty prosimy przysłać elektronicznie, a potem jeszcze raz, ale poprawnie.' },
    PER: { n: 'Peru', f: '🇵🇪', a: 'Inés Quispe', W: [{ w: 'blisko', b: ['ogrod', 'szklarnia'], r: 2 }, { w: 'blisko', b: ['studnia', 'pompownia', 'zbiornik', 'odsalarnia'], r: 3 }], lubi: 'ogrod', ceni: 'prawda', dar: { zyw: 2 }, dt: 'żywność +2', t: 'Ogród w zasięgu wzroku. Przywozimy czterdzieści odmian ziemniaków i zdanie na temat każdej.' },
    SEN: { n: 'Senegal', f: '🇸🇳', a: 'Aïssatou Ndiaye', W: [{ w: 'blisko', b: ['przystan', 'port'], r: 4 }, { w: 'blisko', b: ['teatr', 'pomnik', 'muzeum'], r: 3 }], lubi: 'teatr', ceni: 'sila', dar: { lodz: 1, kurs: 1 }, dt: 'jedna łódź i jeden kurs promu więcej', t: 'Łodzie niedaleko, scena jeszcze bliżej. Ambasadorka śpiewa, proszę to potraktować jako informację.' },
    NZE: { n: 'Nowa Zelandia', f: '🇳🇿', a: 'Rewi Paki', W: [{ w: 'ratusz', min: 5 }, { w: 'cisza', r: 1 }], lubi: 'morze', ceni: 'sila', dar: { kasa: 1 }, dt: 'dochód +1', t: 'Przywykliśmy do tego, że wszędzie jest daleko. Proszę o miejsce co najmniej pięć pól od ratusza.' }
  };
  const CENI = {
    spokoj: { n: 'mało wojska', op: 'najwyżej jedne koszary i bateria razem' }, sila: { n: 'silna obrona', op: 'co najmniej 3 koszary i baterie razem' },
    ludzie: { n: 'zadowoleni ludzie', op: 'średni nastrój co najmniej 7' }, handel: { n: 'handel', op: 'co najmniej 7 zakładów, targów, banków i portów' }, prawda: { n: 'dowody', op: 'co najmniej 8 zdjęć ludzi bez oznaczeń albo otwarte archiwum' }
  };

  // ---- Kartki na tablicy: Stolica (komisarz Holt), wieści i ogłoszenia mieszkańców -----------------------------------------------------------------------------
  const HOLT = 'Ksawery Holt, komisarz Stolicy do spraw miasta';
  const LISTY = {
    1: ['Państwa deklaracja niepodległości dotarła. Zwracam z zaznaczonymi błędami. W zdaniu trzecim brakuje przecinka, w całości brakuje sensu. Do czasu poprawy traktujemy ją jako żart. — K. Holt',
      'Informuję, że Stolica nie zauważyła Państwa niepodległości i prosi o nieutrudnianie. Rachunek za prąd bez zmian. — K. Holt'],
    2: ['Drogi wylotowe zostają zamknięte z powodu remontu. Remont potrwa, aż Państwu przejdzie. Kabel i wodociąg też są, jak się okazało, w złym stanie. — K. Holt',
      'Dochodzą mnie słuchy o łodziach pływających nocą bez świateł. Przypominam, że po zatoce wolno pływać wyłącznie w dzień i wyłącznie nam. — K. Holt'],
    3: ['Podobno ktoś Państwa odwiedza. Ambasador to człowiek, który mieszka za cudze pieniądze w cudzym mieście. Znam to uczucie, siedzę tu od pół roku. — K. Holt',
      'Śmieciarka, która zepsuła się na Państwa reprezentacyjnej ulicy, zepsuła się sama. Następne też zepsują się same. — K. Holt'],
    4: ['Widziałem Państwa banknoty. Papier ładny. Pozwoliłem sobie zapłacić jednym w kantorze. Pani w okienku zawołała koleżankę, żeby też zobaczyła. — K. Holt',
      'Uprzejmie ostrzegam przed drukowaniem pieniędzy w nadmiarze. Próbowaliśmy w Stolicy. Mam po tym tapetę w przedpokoju. — K. Holt'],
    5: ['Ludzie, którzy zajęli część Państwa budynków, nie są nasi. Nie wiemy, kim są, skąd mają nasze buty ani dlaczego dzwonią do mnie po rozkazy. — K. Holt',
      'Nadal nie wiemy, kim są ci ludzie. Jeden z nich ma w czwartek urodziny, więc proszę o spokój. — K. Holt'],
    6: ['Miasteczko za zatoką jest nam bardzo drogie. Dowiedzieliśmy się o nim w poniedziałek. Od wtorku rozdajemy paczki. — K. Holt',
      'Referendum bez naszej zgody jest nieważne. Referendum z naszą zgodą też, bo zgody nie będzie. — K. Holt'],
    7: ['To pismo sporządzono beze mnie i ja tylko podpisuję. Proszę zejść do piwnic. Nie jest to żart i nie jest to moja decyzja. — K. Holt',
      'Siedzę na wzgórzu z lornetką. Widzę Państwa park. Zapisałem go jako obiekt bez znaczenia. Proszę nikomu nie mówić. — K. Holt'],
    8: ['Spotkamy się przy stole. Mam mówić w imieniu Stolicy. Proszę usiąść tak, żebym nie widział okna, bo zacznę pytać o tramwaj. — K. Holt',
      'Sprawdziłem w starych aktach. W Państwa deklaracji przecinek był na miejscu. Przepraszam za pierwszy list. — K. Holt']
  };
  const ANONSE = ['Zgubiono poczucie proporcji, okolice ratusza. Znalazca proszony o zwrot przed sesją rady.', 'Sprzedam flagę dawnego państwa, stan dobry, używana wyłącznie w święta. Nadaje się na zasłonę.', 'Kurs hymnu, wtorki o osiemnastej. Melodia ustalona, tekst wciąż w głosowaniu.', 'Kto pożyczył drabinę z urzędu celnego, ten ma teraz obowiązki celnika. Proszę się zgłosić po czapkę.',
    'Przyjmę lokatora. Pokój z widokiem na granicę. Granica bywa przesuwana.', 'Orkiestra strażacka szuka tuby. Nie instrumentu, tylko pana Tuby. Wyszedł w środę.', 'Zamienię dwa paszporty dawnego państwa na jeden rower. Rower wjedzie dalej.', 'Rada miasta przypomina, że „tymczasowo” znaczy od teraz „do środy”.',
    'Kot z notariatu wrócił. Prosi o niezadawanie pytań.', 'Odczyt „Jak pisać listy do mocarstw”. Prowadzi pani Halina. Własny znaczek mile widziany.', 'Oddam w dobre ręce czterysta formularzy ze starym godłem. Świetnie się palą.', 'Mecz ulica Rybna kontra ulica Młyńska odwołany: obie strony uznały wynik z góry.',
    'Szukamy autora napisu „TU BĘDZIE METRO” na studni. Mamy pytania techniczne.', 'Klub szachowy przyjmuje zapisy. Partie krótkie, dyskusje długie, herbata letnia.', 'Uwaga na schody ratusza, trzeci stopień jest jeszcze z poprzedniego ustroju.', 'Znaleziono protezę zębową, ładnie uśmiechnięta. Odbiór w informacji.',
    'Zapisy na przepłynięcie zatoki wpław. Zeszłoroczny zwycięzca prosi o ręcznik.', 'Mieszkańcy z ulicy Długiej proszą, żeby ją skrócić.', 'Chór mieszany, bardzo mieszany, prosi o jeszcze jeden bas.', 'Kupię cokolwiek, co działa na korbkę.',
    'W nocy ktoś pomalował słupki graniczne w grochy. Ładnie. Prosimy dokończyć od północy.', 'Szkoła tańca otwarta mimo wszystko. Zwłaszcza mimo wszystko.', 'Pan z trzeciego piętra przeprasza za trąbkę. Nie przestanie, ale przeprasza.', 'Biuro rzeczy znalezionych szuka lokalu. Ostatni gdzieś się zapodział.',
    'Rozdaję sadzonki pomidorów. Każda ma imię. Proszę ich nie zmieniać.', 'Kto zostawił w ratuszu parasol i psa, ten niech odbierze psa. Parasol się przydaje.', 'Miejski termometr wskazuje rok 1987. Trwają ustalenia.', 'Uczniowie klasy drugiej ogłaszają niepodległość klasy drugiej. Rada prosi o rozmowy.',
    'Zegar na wieży chodzi dobrze, tylko w drugą stronę niż pociągi. Pociągów nie ma, więc się nie kłóci.', 'Zebranie przeciwników zebrań odbędzie się w piątek.'];

  // ---- Drobiazgi -------------------------------------------------------------------------------------------------------------------------------------------------------------
  const zm = g => { g.wer++; }, ile = (n, a, b, c) => `${n} ${odmiana(n, a, b, c)}`, tyg = n => ile(n, 'tydzień', 'tygodnie', 'tygodni');
  const woda = t => t === '~' || t === '-', lad = t => t === '.' || t === '^' || t === 'f';
  const list = (k, od, tresc, x = {}) => { const g = k.g; g.nrL = (g.nrL || 0) + 1; g.listy.unshift(Object.assign({ nr: g.nrL, r: k.nr, t: g.t, od, tresc }, x)); if (g.listy.length > 26) g.listy.length = 26; };
  const zdarz = (k, typ, p, t, x) => k.g.zd.push(Object.assign({ typ, p, t }, x));
  const nmTile = (p, n, v, t) => { p.nm = (p.nm || []).filter(x => x.n !== n); p.nm.push({ n, v, t }); };
  const nastMiasta = (g, n, v, t) => { g.nast = g.nast.filter(x => x.n !== n); g.nast.push({ n, v, t }); };
  const cechy = g => M[g.m], budynki = (g, ...t) => g.p.reduce((s, p) => s + (t.includes(p.b) && !p.c ? 1 : 0), 0);
  // suma dodatków od zaprzyjaźnionych mieszkańców, państw i miasta
  function bon(k, kl) { const g = k.g; let s = (M[g.m].bon || {})[kl] || 0; for (const id in g.os) if (g.os[id].przy > 0) s += O[id].pom[kl] || 0; for (const id of g.licz.uznania) s += K[id].dar[kl] || 0; return s; }
  const cena = (k, typ, i) => {
    const g = k.g, b = B[typ]; if (!b) return 0; let c = b.k; const p = i >= 0 ? g.p[i] : null;
    if (typ === 'droga') return p && p.t === 'o' ? 3 : (p && p.t === '^' && !cechy(g).wzgorza ? 2 : 1) * (bon(k, 'ulice') ? 0 : 1);
    if (k.nr === 4 && g.r.kurs) c = Math.max(1, Math.round(c / ogr(g.r.kurs / 100, 0.6, 1.2)));
    if (p && !b.dach) { if (p.t === '^' && !cechy(g).wzgorza) c += 2; if (p.t === 'f' && typ !== 'park') c += 1; }
    return c;
  };

  // ---- Stan miasta: wszystko, co wynika z planszy. Liczone po każdej zmianie, nigdzie nie zapisywane -------------------------------------------
  // S = { dr[] odległość ulicy od ratusza, dost[] odległość budynku, akt[] działa, czemu[] dlaczego nie, woda[], hal[], br[], aura{}, nas[] nastrój, prad{}, ludzie, praca, etaty, bez, zywP, sr }
  const KULT = { teatr: 3, pomnik: 2, muzeum: 4, swietlica: 2 }, SZKOLY = { szkola: 3, czytelnia: 4, uniwersytet: 5 }, TARGI = { targ: 3, hala: 5 };
  const PRAD_DOMYSLNY = ['agregat', 'wiatrak', 'panele', 'slup'];
  let pam = { g: null, w: -1, s: null };
  const rogow = (p, b) => { if (p.b === 'barykada') return true; return p.b === 'droga'; };   // barykada stoi na ulicy i nadal łączy
  function ulice(g) {
    const dr = new Array(N).fill(99), kol = []; const R = g.p.findIndex(p => p.b === 'ratusz'), prA = g.p.findIndex((p, i) => !naB(i) && p.b === 'prom' && !p.c), prB = g.p.findIndex((p, i) => naB(i) && p.b === 'prom');
    const wejdz = (j, d) => { if (dr[j] < 99) return; const p = g.p[j]; if (p.smi || !(rogow(p) || p.b === 'prom')) return; dr[j] = d; kol.push(j); };
    for (const j of S4[R]) wejdz(j, 1);
    for (let q = 0; q < kol.length; q++) { const i = kol[q]; for (const j of S4[i]) wejdz(j, dr[i] + 1); if (g.B && prA >= 0 && prB >= 0 && i === prA) wejdz(prB, dr[i] + 3); }
    return dr;
  }
  const nadWoda = (g, i) => S4[i].some(j => woda(g.p[j].t)), przyMorzu = (g, i) => S4[i].some(j => g.p[j].t === '~');
  const moc = (k, i, typ) => { // prąd z wiatraka albo paneli na danym polu
    const g = k.g, c = cechy(g); if (typ === 'panele') return 2 + (c.panele || 0);
    return Math.max(1, 4 + (c.wiatrak || 0) + (g.p[i].t === '^' ? 2 : woda(g.p[i].t) ? 2 : ZAS[1][i].some(j => woda(g.p[j].t)) ? 1 : 0) - ZAS[1][i].filter(j => g.p[j].b === 'wiatrak' || g.p[j].b === 'kamienica').length);
  };
  const porcje = (k, i, typ) => {
    const g = k.g, c = cechy(g);
    if (typ === 'ogrod') return 2 + (c.ogrod || 0) + (S4[i].some(j => g.p[j].b === 'ogrod') ? 1 : 0) + (S4[i].some(j => g.p[j].t === 'o') ? 1 : 0);
    if (typ === 'przystan') return Math.max(1, (k.nr === 2 ? 2 : 3) + (ZAS[1][i].filter(j => woda(g.p[j].t)).length >= 3 ? 1 : 0) - (ZAS[2][i].some(j => g.p[j].b === 'przystan') ? 1 : 0));
    if (typ === 'farma') return g.p[i].b === 'kamienica' ? 2 : 1; if (typ === 'szklarnia') return 5; return 0;
  };
  const przestoj = (g, i, typ) => { if (!g.kap || g.kap.za !== 0) return false; const c = cechy(g).kaprys; if (naB(i)) return false; if (c.b && c.b.includes(typ)) return true; if (c.nadWoda && nadWoda(g, i) && !rogow(g.p[i])) return true; if (c.wulkan) { const v = g.p.findIndex(p => p.t === 'V'); return v >= 0 && odl(i, v) <= c.wulkan && !['ratusz', 'droga', 'dom', 'kamienica'].includes(typ); } return false; };

  function stan(k) {
    const g = k.g; if (pam.g === g && pam.w === g.wer) return pam.s; const p = g.p, c = cechy(g), dr = ulice(g), S = { dr, dost: new Array(N).fill(99), akt: new Array(N).fill(false), aktD: new Array(N).fill(false), czemu: {}, woda: new Array(N).fill(false), pradOk: new Array(N).fill(false), hal: new Array(N).fill(0), br: new Array(N).fill(0), aura: {}, nas: {}, ludzie: 0, praca: 0, etaty: 0, wolne: 0 };
    for (const a of ['targ', 'szkola', 'szpital', 'park', 'kult', 'straz']) S.aura[a] = new Array(N).fill(0);
    const kolej = []; let pracuja = 0;
    for (let i = 0; i < N; i++) {
      const q = p[i]; if (!q.b) continue; let d = 99; for (const j of S4[i]) { if (dr[j] < d) d = dr[j]; if (p[j].b === 'ratusz') d = 0; } if (q.b === 'prom' && dr[i] < 99) d = dr[i] - 1; if (q.b === 'ratusz') d = -1; S.dost[i] = d + 1;
      if (jestDom(q.b) && !q.c) { S.ludzie += q.l; if (d < 99 && !q.zaj && !q.og) pracuja += q.l; } if (q.b !== 'droga' && !(naB(i) && !g.B)) kolej.push(i);
    }
    kolej.sort((a, b) => S.dost[a] - S.dost[b] || a - b); S.praca = pracuja; let rece = pracuja;
    const nie = (i, t) => { S.czemu[i] = t; };
    // 1. dostęp i ludzie do pracy: od najbliższych ratusza
    const goto = [], goD = [];
    for (const i of kolej) {
      const q = p[i], b = B[q.b]; if (b.zam) continue;
      if (q.d && !q.dc && !q.zaj && !q.og && S.dost[i] < 99 && !q.c) { if (przestoj(g, i, q.d)) S.czemu['d' + i] = 'przestój'; else { const w = B[q.d].prac || 0; S.etaty += w; if (rece >= w) { rece -= w; goD.push(i); } else S.czemu['d' + i] = 'brak ludzi'; } }
      if (q.c) { nie(i, 'w budowie'); continue; } if (q.b === 'ratusz' || q.b === 'zbiornik' || q.b === 'slup' || q.b === 'atrapa') { if (!q.zaj) goto.push(i); continue; }
      if (q.zaj) { nie(i, 'zajęte'); continue; } if (q.og) { nie(i, 'pożar'); continue; } if (q.dz) { nie(i, 'dzierżawa'); continue; } if (q.b === 'ruina') { nie(i, 'ruina'); continue; }
      if (S.dost[i] >= 99 && !(q.b === 'wiatrak' && q.t === '-')) { nie(i, 'brak ulicy do ratusza'); continue; } if (q.off) { nie(i, 'wyłączone'); continue; } if (przestoj(g, i, q.b)) { nie(i, 'przestój'); continue; }
      const w = b.prac || 0; S.etaty += w; if (rece < w) { nie(i, 'brak ludzi'); continue; } rece -= w; goto.push(i);
    }
    S.wolne = rece;
    // 2. prąd: osobno każdy brzeg, dopóki nie ma kabla przez zatokę
    const wspolna = g.r && g.r.kabelB || g.most, siec = [{ daje: 0, bierze: 0 }, { daje: 0, bierze: 0 }], nr = i => (naB(i) && !wspolna ? 1 : 0); const pal0 = k.nr === 2 ? g.pal : 99; let pal = pal0;
    siec[0].daje += bon(k, 'prad');
    for (const i of goto) { const b = p[i].b; if (b === 'slup' && g.kabel) siec[0].daje += L.kabel; if (b === 'wiatrak') siec[nr(i)].daje += moc(k, i, b); if (b === 'agregat') { if (pal > 0) { pal--; siec[nr(i)].daje += B.agregat.daje; } else nie(i, 'brak paliwa'); } }
    for (const i of goD) if (p[i].d === 'panele') siec[nr(i)].daje += moc(k, i, 'panele');
    S.zuzyjePal = pal0 - pal;
    const zostaje = [siec[0].daje, siec[1].daje];
    for (const i of goto) { const w = B[p[i].b].prad || 0, s = nr(i); siec[s].bierze += w; if (zostaje[s] >= w) { zostaje[s] -= w; S.pradOk[i] = true; } }
    S.prad = siec; S.pradZ = zostaje;
    // 3. woda: wieża ciśnień (dopóki działa rura), studnie, pompownie
    const sieg = i => { const b = p[i].b; return b === 'zbiornik' ? (g.rura ? 5 : 0) : (B[b].zw || 0) + (b === 'studnia' ? c.studnia || 0 : 0); };
    for (const i of goto) { const r = sieg(i); if (r && S.pradOk[i]) { S.woda[i] = true; for (const j of ZAS[r][i]) S.woda[j] = true; } }
    // 4. co działa i co z tego mają sąsiedzi
    const ma = (a, i, r, v = 1) => { S.aura[a][i] += v; for (const j of ZAS[r][i]) S.aura[a][j] += v; };
    for (const i of goto) {
      const b = p[i].b, X = B[b]; if (S.czemu[i]) continue; if (!S.pradOk[i]) { nie(i, 'brak prądu'); continue; } if (X.woda && !S.woda[i]) { nie(i, 'brak wody'); if (!jestDom(b)) continue; }
      S.akt[i] = true; if (X.hal) for (const j of ZAS[X.hal][i]) S.hal[j]++; if (X.br) for (const j of ZAS[X.br][i]) S.br[j]++;
      if (TARGI[b]) ma('targ', i, TARGI[b]); if (SZKOLY[b]) ma('szkola', i, SZKOLY[b]); if (b === 'szpital') ma('szpital', i, 4); if (b === 'park') ma('park', i, 2 + (c.park || 0)); if (KULT[b]) ma('kult', i, KULT[b]); if (b === 'straz') ma('straz', i, 3); if (b === 'radio') S.radio = 1;
    }
    for (const i of goD) S.aktD[i] = true;
    for (let i = 0; i < (g.B ? N : NA); i++) if (p[i].dz) for (const j of ZAS[1][i]) S.hal[j]++;
    // 5. nastrój domów
    S.bez = S.praca ? S.wolne / S.praca : 0; let sn = 0, sl = 0, bezM = 0, ld = 0;
    for (let i = 0; i < N; i++) if (jestDom(p[i].b) && !p[i].c && (g.B || !naB(i))) { S.nas[i] = nastroj(k, S, i).v; sn += S.nas[i] * Math.max(1, p[i].l); sl += Math.max(1, p[i].l); ld++; if (S.woda[i] && S.pradOk[i]) bezM++; }
    S.sr = sl ? sn / sl : 0; S.domy = ld; S.pelne = bezM;
    // 6. żywność i pieniądze na tydzień
    S.zywP = bon(k, 'zyw'); for (const i of goto) if (S.akt[i]) S.zywP += porcje(k, i, p[i].b); for (const i of goD) if (p[i].d === 'farma') S.zywP += porcje(k, i, 'farma');
    S.zjada = Math.ceil((S.ludzie + (g.r && g.r.gosci || 0)) / L.najada * (g.racje ? 0.6 : 1) * (bon(k, 'oszczedny') ? 0.9 : 1)); S.pojemnosc = 14 + 20 * budynki(g, 'magazyn') + (S.akt.some((a, i) => a && p[i].b === 'skladnica') ? 40 : 0);
    pam = { g, w: g.wer, s: S }; return S;
  }

  // nastrój domu na polu i: { v, w: [[skąd, ile]] }; działa też dla pustego pola („co by było, gdyby”)
  function nastroj(k, S, i, probny) {
    const g = k.g, p = g.p[i], a = S.aura, w = [['Podstawa', 4]], d = (n, v) => { if (v) w.push([n, v]); };
    if (naB(i) && k.nr === 6) d('Nieufność', -Math.max(0, lb(k, L.r6nieufnosc) - Math.floor(g.t / 4))); if (S.woda[i]) d('Woda', 1); else d('Brak wody', -2); if (probny ? S.pradZ[naB(i) && S.pradZ[1] ? 1 : 0] > 0 : S.pradOk[i]) d('Prąd', 1); else d('Brak prądu', -2);
    if (S.bez <= 0.12) d('Jest praca', 1); else if (S.bez > 0.35) d('Bezrobocie', -1); if (!probny && S.dost[i] >= 99 && !(naB(i) && promA(g) < 0)) d('Brak ulicy', -2);
    if (a.targ[i]) d('Targ', 1); if (a.szkola[i]) d('Szkoła', 1); if (a.szpital[i]) d('Szpital', 1); if (a.park[i]) d('Park', Math.min(2, a.park[i])); if (a.kult[i]) d('Kultura', 1); if (S.radio) d('Radio', 1); if (k.nr >= 3 && !(naB(i) && k.nr === 6)) d('Większe oczekiwania', k.nr >= 6 ? -2 : -1);
    const drz = ZAS[1][i].filter(j => g.p[j].t === 'f' && !g.p[j].b).length; if (drz >= 2) d('Drzewa', 1); const tlum = ZAS[1][i].filter(j => g.p[j].b === 'park').length;
    const h = Math.min(3, Math.max(0, S.hal[i] - tlum)); d('Hałas', -h); d('Dym', -Math.min(3, Math.max(0, S.br[i] - Math.max(0, tlum - S.hal[i]))));
    const zaj = ZAS[1][i].filter(j => g.p[j].zaj).length; if (zaj) d('Obcy obok', -Math.min(2, zaj)); if (p.zaj) d('Obcy w środku', -3);
    for (const n of g.nast) d(n.n, n.v); if (g.racje) d('Racje', -1); for (const n of p.nm || []) d(n.n, n.v);
    if (naB(i) && k.nr === 6) { const s = ZAS[2][i].filter(j => jestDom(g.p[j].b) && g.p[j].gl !== undefined), za = s.filter(j => g.p[j].gl > 0).length; if (s.length > 1) { if (za > s.length * 0.6) d('Sąsiedzi za', 1); else if (za < s.length * 0.3) d('Sąsiedzi przeciw', -1); } }
    return { v: ogr(w.reduce((s, x) => s + x[1], 0), 0, 10), w };
  }

  // ---- Rachunek tygodnia (ekran pokazuje go przed zakończeniem tury) ----------------------------------------------------------------------------------
  function wwoz(k, S) { const g = k.g; let m = 0; for (const w of g.wyj) if (w.otw && S.dr[w.p] < 99) m += naB(w.p) ? 0 : 5; if (k.nr !== 2 && !g.portZ) for (let i = 0; i < NA; i++) if (S.akt[i] && g.p[i].b === 'port') m += k.nr === 7 ? 4 : 7; return m; }
  function rachunek(k) {
    const g = k.g, S = stan(k), w = [], d = (n, v) => { v = Math.round(v); if (v) w.push([n, v]); }, c = cechy(g); let targ = 0, zak = 0, port = 0, utrz = 0, inne = bon(k, 'kasa');
    for (let i = 0; i < N; i++) if (S.akt[i]) {
      const b = g.p[i].b; utrz += B[b].utrz || 0; if (B[b].kasa) inne += B[b].kasa; if (b === 'swiatlo') inne += 2; if (b === 'bank') inne += 1;
      if (TARGI[b]) targ += Math.min(TARGI[b] === 5 ? 5 : 3, Math.ceil(ZAS[TARGI[b]][i].filter(j => jestDom(g.p[j].b) && g.p[j].l).length / 3));
      if (b === 'warsztat') zak += 1 + (S4[i].some(j => g.p[j].b === 'warsztat') ? 1 : 0); if (b === 'port' && !g.portZ && k.nr !== 2) port += 3 + (c.port || 0);
    }
    const dz = g.p.filter(p => p.dz).length * 2; d('Podatki', Math.floor((S.praca - S.wolne) / L.podatek)); d('Targi', targ); d('Warsztaty', zak); d('Port', port); d('Inne', inne); d('Dzierżawy', dz); d('Szkoły, szpitale, służby', -utrz); d('Utrzymanie budynków', -Math.floor(g.p.filter((p, i) => p.b && !p.c && !['droga', 'ruina', 'barykada', 'slup'].includes(p.b) && (g.B || !naB(i))).length / L.utrzB)); if (k.nr !== 2) d('Paliwo', -2 * S.zuzyjePal);
    const brak = Math.max(0, S.zjada - S.zywP - g.zyw), kup = Math.min(brak, wwoz(k, S), Math.max(0, g.kasa + 12)); d('Żywność z zewnątrz', -kup);
    return { w, razem: w.reduce((s, x) => s + x[1], 0), kup, brak: brak - kup, wwoz: wwoz(k, S), zapas: Math.min(S.pojemnosc, Math.max(0, g.zyw + S.zywP - S.zjada)) };
  }

  // ---- Warunki przestrzenne: wspólne dla próśb mieszkańców, ambasad i dzierżaw ----------------------------------------------------------------------
  const ma = (g, j, l) => { const p = g.p[j]; return (l.includes(p.b) && !p.c && !p.zaj) || (p.d && !p.dc && l.includes(p.d)); };
  function war(k, S, i, W) {
    const g = k.g, Z = W.r !== undefined ? ZAS[W.r][i] : [];
    switch (W.w) {
      case 'blisko': return Z.filter(j => ma(g, j, W.b)).length + (W.b.includes(g.p[i].d) && !g.p[i].dc ? 1 : 0) >= (W.n || 1);
      case 'cisza': return !Z.some(j => B[g.p[j].b] && B[g.p[j].b].hal && !g.p[j].zaj); case 'czysto': return !Z.some(j => B[g.p[j].b] && B[g.p[j].b].br);
      case 'morze': return Z.some(j => woda(g.p[j].t)); case 'wzgorze': return g.p[i].t === '^' || ZAS[W.r || 0][i].some(j => g.p[j].t === '^');
      case 'domy': return Z.filter(j => jestDom(g.p[j].b) && !g.p[j].c).length >= W.n; case 'ratusz': return (!W.max || S.dost[i] <= W.max) && (!W.min || odl(i, g.p.findIndex(p => p.b === 'ratusz')) >= W.min);
      case 'zielen': return Z.some(j => g.p[j].b === 'park' || (g.p[j].t === 'f' && !g.p[j].b)); case 'nastroj': return (S.nas[i] || 0) >= W.n; case 'jest': return g.p.some(p => W.b.includes(p.b) && !p.c);
      case 'wolnybrzeg': return Z.some(j => lad(g.p[j].t) && !g.p[j].b && nadWoda(g, j)); case 'wysoko': return !Z.some(j => ['warsztat', 'fabryka', 'tkalnia', 'przetwornia', 'wiatrak', 'agregat', 'stocznia'].includes(g.p[j].b));
      case 'dalekood': return !Z.some(j => g.p[j].dz && g.p[j].dz !== W.kto); case 'obok': return Z.some(j => g.p[j].dz && g.p[j].dz !== W.kto); case 'typ': return W.b.includes(g.p[i].b); case 'wolne': return lad(g.p[i].t) && !g.p[i].b; case 'wylot': return g.wyj.some(x => odl(x.p, i) <= W.r); case 'brzeg2': return naB(i) && (lad(g.p[i].t) && !g.p[i].b);
      case 'gleboko': return przyMorzu(g, i);
    } return false;
  }
  const nazwy = l => l.map(b => B[b].n.toLowerCase()).slice(0, 3).join(' lub ');
  function opisW(W) {
    const r = W.r === 1 ? 'tuż obok' : `w zasięgu ${W.r}`;
    switch (W.w) {
      case 'blisko': return `${W.n > 1 ? W.n + ' × ' : ''}${nazwy(W.b)} ${r}`; case 'cisza': return `cisza w promieniu ${W.r}`; case 'czysto': return `bez dymu w promieniu ${W.r}`; case 'morze': return W.r === 1 ? 'nad samą wodą' : `woda w zasięgu ${W.r}`; case 'wzgorze': return W.r ? 'na wzgórzu lub tuż obok' : 'na wzgórzu';
      case 'domy': return `${W.n} ${odmiana(W.n, 'dom', 'domy', 'domów')} ${r}`; case 'ratusz': return W.max ? `do ratusza najwyżej ${W.max} ${odmiana(W.max, 'pole', 'pola', 'pól')} ulicą` : `co najmniej ${W.min} pól od ratusza`; case 'zielen': return 'drzewa lub park tuż obok'; case 'nastroj': return `nastrój domu co najmniej ${W.n}`; case 'jest': return nazwy(W.b);
      case 'wolnybrzeg': return `puste pole nad wodą ${r}`; case 'wysoko': return 'bez zakładów i wiatraków tuż obok'; case 'dalekood': return `co najmniej ${W.r + 1} pola od innych dzierżaw`; case 'obok': return `najwyżej ${W.r} pola od innej dzierżawy`; case 'typ': return nazwy(W.b); case 'wolne': return 'puste pole'; case 'wylot': return `w zasięgu ${W.r} od wylotu`; case 'brzeg2': return 'puste pole na drugim brzegu'; case 'gleboko': return 'przy głębokiej wodzie';
    } return '';
  }

  // ---- Stawianie, burzenie, włączanie ------------------------------------------------------------------------------------------------------------------------------
  const wolnoDzial = (k, typ) => { const b = B[typ]; return !!b && (b.spec || (b.od && b.od <= k.nr) || (typ === 'ambasada' && k.nr >= 3)); };
  // dlaczego nie można postawić (null = można); bezKasy: samo miejsce
  const WYMIENNE = ['warsztat', 'wiatrak', 'ogrod', 'magazyn', 'studnia', 'park', 'ruina', 'przystan', 'pomnik', 'pompownia', 'agregat', 'targ', 'szkola', 'teatr', 'przetwornia', 'tkalnia', 'fabryka', 'swietlica', 'posterunek', 'schron', 'szklarnia', 'bateria', 'koszary', 'straz', 'bank', 'dom'];
  const doWymiany = (g, i) => { const p = g.p[i]; return WYMIENNE.includes(p.b) && !p.zaj && !p.dz && !p.og && !p.c && !p.nowy; };   // podmiana: nowy budynek w miejsce starego
  function nieMozna(k, typ, i, bezKasy) {
    const g = k.g, b = B[typ], p = g.p[i]; if (!b || !p) return 'Nie ma takiego pola.'; if (!wolnoDzial(k, typ)) return 'Ten budynek będzie dostępny później.'; if (naB(i) && !g.B) return 'Drugi brzeg jest jeszcze poza zasięgiem.'; const c = cechy(g);
    if (!bezKasy) { if (g.kasa < cena(k, typ, i)) return `Za mało pieniędzy: potrzeba ${cena(k, typ, i)}.`; if (typ === 'droga' ? g.ulic <= 0 : g.ekip <= 0) return typ === 'droga' ? 'Brukarze skończyli na ten tydzień.' : 'Wszystkie ekipy są w tym tygodniu zajęte.'; if (naB(i) && k.nr === 6 && typ !== 'droga' && !g.most && g.r.mat < 1) return 'Na drugim brzegu brakuje materiałów. Przywiezie je prom.'; }
    if (typ === 'nasyp') return p.t !== '-' || p.b ? 'Nasyp można usypać tylko na mieliźnie.' : S4[i].some(j => lad(g.p[j].t)) ? null : 'Nasyp musi dotykać lądu.';
    if (b.spec) return p.b === b.spec && !p.c ? (S4[i].some(j => stan(k).dr[j] < 99) ? null : 'Najpierw doprowadź tu ulicę.') : 'To nie to miejsce.';
    if (b.dach) return !jestDom(p.b) && !['szkola', 'targ', 'szpital', 'magazyn', 'warsztat', 'hala', 'skladnica'].includes(p.b) ? 'Potrzebny dach: dom, kamienica, szkoła, targ, magazyn, warsztat lub szpital.' : p.c || p.zaj ? 'Ten dach nie jest gotowy.' : p.d ? 'Ten dach jest zajęty.' : null;
    if (typ === 'barykada') return p.b === 'droga' ? null : 'Barykadę stawia się na ulicy.';
    if (p.b && !(doWymiany(g, i) && typ !== p.b && !(typ === 'droga' && p.b === 'dom'))) return 'To pole jest zajęte.'; if (typ === 'droga' && p.t === 'o') return S4[i].some(j => stan(k).dr[j] < 99) ? null : 'Most musi dotykać ulicy.';
    if (!lad(p.t) && !(typ === 'wiatrak' && c.naMieliznie && p.t === '-')) return 'Tu nie da się budować.';
    if (b.brzeg === 'morze' && !przyMorzu(g, i)) return 'Potrzebna głęboka woda tuż obok.'; if (b.brzeg === 'woda' && !nadWoda(g, i)) return 'Potrzebna woda tuż obok.';
    if (typ === 'prom' && g.p.some((q, j) => q.b === 'prom' && naB(j) === naB(i))) return 'Na tym brzegu jest już przystań promowa.';
    const S = stan(k); if (typ === 'atrapa' || typ === 'wiatrak' && p.t === '-') return null;
    return S4[i].some(j => S.dr[j] < 99 || g.p[j].b === 'ratusz') ? null : typ === 'droga' ? 'Ulica musi łączyć się z inną ulicą.' : 'Obok nie ma ulicy prowadzącej do ratusza.';
  }
  function postaw(k, typ, i, kraj) {
    if (k.wynik) return { ok: false, blad: 'Rozdział się skończył.' }; const bl = nieMozna(k, typ, i); if (bl) return { ok: false, blad: bl }; const g = k.g, p = g.p[i], c = cena(k, typ, i), b = B[typ]; if (p.b && !b.dach && !b.spec && typ !== 'barykada' && typ !== 'nasyp') { const zb = zburz(k, i); if (!zb.ok) return zb; } g.kasa -= c;
    if (typ === 'nasyp') { p.t = '.'; g.ekip--; zm(g); return { ok: true, koszt: c }; }
    if (typ === 'droga') g.ulic--; else g.ekip--; if (naB(i) && k.nr === 6 && typ !== 'droga' && !g.most) g.r.mat--;
    if (b.dach) { p.d = typ; p.dc = 1; p.nowyD = c || 1; } else { if (b.spec) { g.licz.miejsca[b.spec] = typ; p.zStart = b.spec; } p.b = typ; p.c = typ === 'droga' || typ === 'barykada' ? 0 : b.czas || 1; p.nowy = c + 1; if (typ === 'dom') p.l = 0; if (kraj) { p.kraj = kraj; p.odT = g.T; } }
    if (typ !== 'droga') g.licz.budowy++; zm(g); return { ok: true, koszt: c };
  }
  function zburz(k, i, dach) {
    const g = k.g, p = g.p[i]; if (k.wynik) return { ok: false, blad: 'Rozdział się skończył.' };
    if (dach) { if (!p.d) return { ok: false, blad: 'Dach jest pusty.' }; const z = p.nowyD ? p.nowyD : 1; g.kasa += z; if (p.nowyD) g.ekip++; p.d = null; delete p.dc; delete p.nowyD; zm(g); return { ok: true, zwrot: z }; }
    if (!p.b || ['ratusz', 'slup', 'zbiornik', 'kopalnia', 'fort', 'latarnia', 'dworzec', 'archiwum'].includes(p.b)) return { ok: false, blad: 'Tego nie można zburzyć.' }; if (p.zaj) return { ok: false, blad: 'W środku są obcy ludzie.' }; if (p.dz) return { ok: false, blad: 'To pole jest wydzierżawione.' }; if (g.wyj.some(w => w.p === i)) return { ok: false, blad: 'Droga wylotowa zostaje.' };
    if (p.nowy) { g.kasa += p.nowy - 1; if (p.b === 'droga') g.ulic++; else { g.ekip++; g.licz.budowy--; if (naB(i) && k.nr === 6 && !g.most) g.r.mat++; } if (p.zStart) { p.b = p.zStart; delete g.licz.miejsca[p.zStart]; delete p.zStart; } else p.b = p.b === 'barykada' ? 'droga' : null; const zw = p.nowy - 1; p.c = 0; delete p.nowy; delete p.kraj; zm(g); return { ok: true, zwrot: zw }; }
    if (B[p.b].spec) return { ok: false, blad: 'Ta decyzja jest już na stałe.' }; if (p.b === 'ruina') { if (g.kasa < 1) return { ok: false, blad: 'Uprzątnięcie ruiny kosztuje 1.' }; g.kasa -= 1; oczysc(p); zm(g); return { ok: true, zwrot: -1 }; }
    if (p.b === 'barykada') { p.b = 'droga'; zm(g); return { ok: true, zwrot: 0 }; }
    const z = Math.floor((B[p.b].k || 6) / 3); g.kasa += z; if (jestDom(p.b)) { przenies(k, i); g.licz.zburzoneDomy++; } if (p.kraj) g.licz.uznania = g.licz.uznania.filter(x => x !== p.kraj); oczysc(p); zm(g); return { ok: true, zwrot: z };
  }
  const oczysc = p => { const t = p.t === 'f' ? '.' : p.t; for (const x of Object.keys(p)) delete p[x]; Object.assign(p, { t, b: null, l: 0, c: 0, n: 0 }); };
  // ludzie z pola i idą do wolnych mieszkań; mieszkaniec z nazwiskiem zawsze znajdzie dom
  function przenies(k, i) { const g = k.g, p = g.p[i]; let l = p.l; p.l = 0; for (let j = 0; j < N && l > 0; j++) { const q = g.p[j]; if (j !== i && jestDom(q.b) && !q.c && !q.zaj && (g.B || !naB(j))) { const m = Math.min(l, B[q.b].mie - q.l); if (m > 0) { q.l += m; l -= m; } } } if (p.os) przeprowadz(k, i); return l; }
  function przeprowadz(k, i) { const g = k.g, id = g.p[i].os; delete g.p[i].os; const w = g.p.map((q, j) => j).filter(j => j !== i && jestDom(g.p[j].b) && !g.p[j].c && !g.p[j].os && !g.p[j].zaj && !naB(j)); if (w.length) { const j = wybierz(k, w); g.p[j].os = id; g.os[id].d = j; } else g.os[id].d = -1; }
  function przelacz(k, i) { const p = k.g.p[i]; if (!p.b || !(B[p.b].prac || B[p.b].prad) || p.c || jestDom(p.b)) return { ok: false, blad: 'Tego nie da się wyłączyć.' }; p.off = p.off ? 0 : 1; zm(k.g); return { ok: true }; }
  function sprzatnij(k, i) { const g = k.g, p = g.p[i]; if (!p.smi) return { ok: false, blad: 'Tu jest czysto.' }; if (g.kasa < 2) return { ok: false, blad: 'Uprzątnięcie kosztuje 2.' }; g.kasa -= 2; p.smi = 0; zm(g); return { ok: true, tekst: 'Ulica przejezdna.' }; }
  function racje(k) { k.g.racje = k.g.racje ? 0 : 1; zm(k.g); return { ok: true }; }

  // co da budynek na danym polu: { v: liczba na pole, w: [[opis, ile]] }; z tego samego korzysta ekran i bot
  function podglad(k, typ, i, W) {
    const g = k.g, S = stan(k), b = B[typ], w = [], d = (n, v) => { w.push([n, v]); return v; }; let v = 0;
    const domyW = (r, brak) => ZAS[r][i].filter(j => jestDom(g.p[j].b) && (!brak || !S.aura[brak][j])).length, szkoda = () => { if (b.hal) { const h = -ZAS[b.hal][i].filter(j => jestDom(g.p[j].b) || g.p[j].b === 'ambasada').length; if (h) { d('Domy w hałasie', h); return h * (b.br ? 2 : 1); } } return 0; };
    if (g.p[i].b && doWymiany(g, i) && !b.dach) d(`Znika: ${B[g.p[i].b].n.toLowerCase()}`, 0);
    if (typ === 'dom') { v = nastroj(k, S, i, 1).v; d('Nastrój', v); }
    else if (typ === 'studnia' || typ === 'pompownia' || typ === 'odsalarnia') { const r = b.zw + (typ === 'studnia' ? cechy(g).studnia || 0 : 0); v = d('Budynki z nową wodą', ZAS[r][i].filter(j => !S.woda[j] && g.p[j].b && (B[g.p[j].b].woda)).length); d('Puste pola z wodą', ZAS[r][i].filter(j => !S.woda[j] && lad(g.p[j].t) && !g.p[j].b).length); }
    else if (['ogrod', 'przystan', 'farma', 'szklarnia'].includes(typ)) { v = d('Żywność', porcje(k, i, typ) + (typ === 'ogrod' ? S4[i].filter(j => g.p[j].b === 'ogrod' && !S4[j].some(q => g.p[q].b === 'ogrod')).length : 0)); if (b.woda && !S.woda[i]) { d('Brak wody', -v); v = 0; } }
    else if (typ === 'wiatrak' || typ === 'panele') v = d('Prąd', moc(k, i, typ)) + szkoda(); else if (typ === 'agregat') v = d('Prąd', 10) + szkoda();
    else if (TARGI[typ]) { v = d('Domy bez targu', domyW(TARGI[typ], 'targ')); d('Dochód', Math.min(typ === 'hala' ? 5 : 3, Math.ceil(domyW(TARGI[typ]) / 3))); }
    else if (typ === 'warsztat') v = d('Dochód', 1 + (S4[i].some(j => g.p[j].b === 'warsztat') ? 1 : 0)) + szkoda();
    else if (typ === 'park') { v = d('Domy w zasięgu', ZAS[2 + (cechy(g).park || 0)][i].filter(j => jestDom(g.p[j].b) && S.aura.park[j] < 2).length); const h = ZAS[1][i].filter(j => jestDom(g.p[j].b) && S.hal[j] > 0).length; if (h) v += d('Ciszej w domach', h); }
    else if (SZKOLY[typ]) v = d('Domy bez szkoły', domyW(SZKOLY[typ], 'szkola')); else if (typ === 'szpital') v = d('Domy bez szpitala', domyW(4, 'szpital')); else if (KULT[typ]) v = d('Domy bez kultury', domyW(KULT[typ], 'kult'));
    else if (typ === 'przetwornia') v = d('Konserwy na tydzień', wyrob(k, i, typ)) + szkoda(); else if (typ === 'tkalnia') v = d('Tkaniny na tydzień', wyrob(k, i, typ)) + szkoda(); else if (typ === 'fabryka') v = d('Maszyny na tydzień', wyrob(k, i, typ)) + szkoda();
    else if (typ === 'ambasada' && W) { v = W.filter(x => war(k, S, i, x)).length; for (const x of W) d(opisW(x), war(k, S, i, x) ? 1 : 0); }
    else if (POSTER[typ]) v = d('Zajęte budynki w zasięgu', ZAS[POSTER[typ]][i].filter(j => g.p[j].zaj).length); else if (typ === 'schron') v = d('Ludzie bez schronu', ZAS[2][i].filter(j => jestDom(g.p[j].b) && !ZAS[2][j].some(q => g.p[q].b === 'schron')).reduce((s, j) => s + g.p[j].l, 0));
    else if (typ === 'bateria') v = d('Budynki w zasięgu', ZAS[3][i].filter(j => g.p[j].b && g.p[j].b !== 'droga').length); else if (typ === 'straz') v = d('Budynki bez straży', ZAS[3][i].filter(j => g.p[j].b && g.p[j].b !== 'droga' && !S.aura.straz[j]).length);
    else if (WOJSKO[typ]) v = d('Ulice w zasięgu', ZAS[WOJSKO[typ]][i].filter(j => g.p[j].b === 'droga').length);
    else if (typ === 'droga') v = d('Nowe miejsca', S4[i].filter(j => lad(g.p[j].t) && !g.p[j].b && !S4[j].some(q => S.dr[q] < 99)).length);
    if (b.prac && !['agregat'].includes(typ)) d('Pracownicy', -b.prac); if (b.prad && !b.daje) d('Pobór prądu', -b.prad);
    return { v, w };
  }
  const wyrob = (k, i, typ) => { const g = k.g; if (typ === 'przetwornia') return 1 + Math.min(2, ZAS[3][i].filter(j => ['przystan', 'ogrod', 'szklarnia'].includes(g.p[j].b) && !g.p[j].c).length); if (typ === 'tkalnia') return 1 + Math.min(2, ZAS[1][i].filter(j => jestDom(g.p[j].b)).length); if (typ === 'fabryka') return 1 + Math.min(2, ZAS[2][i].filter(j => g.p[j].b === 'warsztat').length); return 0; };

  // ---- Prośby mieszkańców ------------------------------------------------------------------------------------------------------------------------------------------------
  const prosba = (g, id) => g.os[id].pro && O[id].pros[g.os[id].pro.n];
  function osiagalna(k, i, W) {
    const g = k.g, S = stan(k), Z = W.r ? ZAS[W.r][i] : []; if (W.w === 'blisko') return W.b.some(b => wolnoDzial(k, b) && Z.concat(i).filter(j => !nieMozna(k, b, j, true)).length >= (W.n || 1));
    if (W.w === 'cisza' || W.w === 'czysto') { const z = Z.filter(j => B[g.p[j].b] && B[g.p[j].b][W.w === 'cisza' ? 'hal' : 'br']); return z.length <= 2 && !z.some(j => ['port', 'kopalnia', 'garnizon'].includes(g.p[j].b)); }
    if (W.w === 'ratusz') return odl(i, g.p.findIndex(p => p.b === 'ratusz')) <= W.max - 1; if (W.w === 'domy') return Z.filter(j => lad(g.p[j].t) && !g.p[j].b).length >= W.n; if (W.w === 'jest') return true; if (W.w === 'nastroj') return (S.nas[i] || 0) >= 4; return true;
  }
  function nowaProsba(k) {
    const g = k.g, S = stan(k), l = []; for (const id of Object.keys(g.os)) { const o = g.os[id]; if (o.pro || o.d < 0 || g.p[o.d].zaj) continue; O[id].pros.forEach((q, n) => { if (q.od > k.nr || o.bylo.includes(n)) return; const jest = war(k, S, o.d, q.W); if ((q.trwa ? jest : !jest) && osiagalna(k, o.d, q.W)) l.push([id, n]); }); }
    if (!l.length) return; const [id, n] = wybierz(k, l), q = O[id].pros[n]; g.os[id].pro = { n, za: q.trwa ? q.trwa + 3 : lb(k, [8, 6, 6, 5]), trwa: 0 }; g.os[id].bylo.push(n);
    list(k, `${O[id].n}, ${O[id].z}`, q.t, { os: id, typ: 'prosba' }); zdarz(k, 'prosba', g.os[id].d, O[id].n);
  }
  function prosby(k) {
    const g = k.g, S = stan(k); for (const id of Object.keys(g.os)) {
      const o = g.os[id], q = prosba(g, id); if (!q || o.d < 0) continue; const ok = war(k, S, o.d, q.W); if (ok) o.pro.trwa++; else o.pro.trwa = 0;
      if (ok && o.pro.trwa >= (q.trwa || 1)) { o.pro = null; o.przy++; g.kasa += 5; g.licz.prosby++; g.r.prosby = (g.r.prosby || 0) + 1; nmTile(g.p[o.d], 'Spełniona prośba', 1, 8); list(k, `${O[id].n}, ${O[id].z}`, q.d, { os: id, typ: 'dzieki', pom: o.przy === 1 ? O[id].pt : '' }); zdarz(k, 'dzieki', o.d, `${O[id].n}: +5`); }
      else if (--o.pro.za <= 0) { o.pro = null; o.przy--; g.licz.zawody++; nmTile(g.p[o.d], 'Zawód', -1, 5); list(k, `${O[id].n}, ${O[id].z}`, wybierz(k, ['Czekało się, czekało. Już nie trzeba, przyzwyczajenie jest tańsze.', 'Rozumiem, że są ważniejsze sprawy. Proszę mi tylko nie mówić „dzień dobry” przez miesiąc.', 'Prośbę wycofuję. Zostawiam sobie kopię, na pamiątkę i do sądu.']), { os: id, typ: 'zawod' }); zdarz(k, 'zawod', o.d, O[id].n); }
    }
  }
  // nowe nazwisko wprowadza się do nowego domu
  function wprowadz(k, i) { const g = k.g; if (naB(i) || g.p[i].os) return; const w = Object.keys(O).filter(id => !g.os[id]); if (!w.length || !szansa(k, 0.75)) return; const id = wybierz(k, w); g.os[id] = { d: i, przy: 0, pro: null, bylo: [] }; g.p[i].os = id; list(k, 'Biuro meldunkowe', `Nowy adres: ${O[id].n}, ${O[id].z}. Zawód potwierdzony, bagaż liczny.`, { os: id, typ: 'wiesc' }); }

  // ---- Złośliwości Stolicy i kaprysy natury: zapowiedziane tydzień wcześniej --------------------------------------------------------------------------
  const CO = { wylot: 'Zamknięcie drogi', kabel: 'Odcięcie kabla', rura: 'Zamknięcie wodociągu', smieci: 'Zepsuta śmieciarka' };
  const dobraUlica = k => { const g = k.g, S = stan(k), l = []; for (let i = 0; i < NA; i++) if (g.p[i].b === 'droga' && !g.p[i].smi && S.dr[i] < 99 && !g.wyj.some(w => w.p === i)) l.push([i, 1 + S4[i].filter(j => g.p[j].b && g.p[j].b !== 'droga').length]); return l.length ? zWag(k, l) : -1; };
  function zaplanuj(k, co, za, p, dl) { k.g.zap.push({ co, za, p: p === undefined ? -1 : p, dl: dl || 0 }); }
  function wykonajZap(k) {
    const g = k.g; for (const z of g.zap) z.za--;
    for (const z of g.zap.filter(x => x.za <= 0)) {
      if (z.co === 'wylot') { const w = g.wyj.find(x => x.p === z.p); if (w) { w.otw = 0; w.wroci = z.dl || 0; zdarz(k, 'zamkniete', z.p, 'Droga zamknięta'); } }
      if (z.co === 'kabel') { g.kabel = 0; g.kabelWr = z.dl || 0; zdarz(k, 'zamkniete', g.p.findIndex(p => p.b === 'slup'), 'Kabel odcięty'); } if (z.co === 'rura') { g.rura = 0; zdarz(k, 'zamkniete', g.p.findIndex(p => p.b === 'zbiornik'), 'Wodociąg zamknięty'); }
      if (z.co === 'smieci' && g.p[z.p].b === 'droga') { g.p[z.p].smi = 1; zdarz(k, 'smieci', z.p, 'Zepsuta śmieciarka'); }
    }
    g.zap = g.zap.filter(x => x.za > 0); for (const w of g.wyj) if (!w.otw && w.wroci && --w.wroci === 0) { w.otw = 1; zdarz(k, 'otwarte', w.p, 'Droga otwarta'); } if (g.kabelWr && --g.kabelWr === 0) { g.kabel = 1; zdarz(k, 'otwarte', g.p.findIndex(p => p.b === 'slup'), 'Prąd wrócił'); }
  }
  function zlosliwosc(k, co) { const g = k.g, c = co || zWag(k, [['smieci', 3], ['wylot', 2], ['kabel', g.kabel && !g.kabelWr ? 1 : 0]]); if (c === 'smieci') { const u = dobraUlica(k); if (u >= 0) zaplanuj(k, 'smieci', 1, u); } else if (c === 'wylot') { const o = g.wyj.filter(w => w.otw && !naB(w.p)); if (o.length) zaplanuj(k, 'wylot', 1, wybierz(k, o).p, 3); } else zaplanuj(k, 'kabel', 1, -1, 1); }
  function kaprys(k) {
    const g = k.g, c = cechy(g).kaprys; if (g.kap) { if (g.kap.za === 0) g.kap = null; else { g.kap.za--; if (g.kap.za === 0) { zdarz(k, 'kaprys', -1, c.n); if (c.nast) nastMiasta(g, c.n, c.nast, 3); } } }
    else if (--g.kapZa <= 0 && g.t < g.limit - 2) { g.kap = { za: 1 }; g.kapZa = rzut(k, 5, 7); list(k, 'Służba pogody i zjawisk', c.t, { typ: 'pogoda' }); }
  }

  // ---- Koniec tygodnia ----------------------------------------------------------------------------------------------------------------------------------------------------
  function tydzien(k) {
    if (k.wynik) return { ok: false, blad: 'Rozdział się skończył.' }; const g = k.g, R = ROZ[k.nr]; g.zd = [];
    if (R.przed) R.przed(k); zm(g); let S = stan(k); const ra = rachunek(k);
    // pieniądze, paliwo, żywność
    g.kasa += ra.razem; if (k.nr === 2) g.pal -= S.zuzyjePal; const zost = g.zyw + S.zywP + ra.kup - S.zjada; g.zyw = ogr(zost, 0, S.pojemnosc);
    for (const n of g.nast) n.t--; g.nast = g.nast.filter(n => n.t > 0); for (const p of g.p) if (p.nm) { for (const n of p.nm) n.t--; p.nm = p.nm.filter(n => n.t > 0); if (!p.nm.length) delete p.nm; }
    // ludzie: dobry nastrój ściąga nowych, zły wygania
    let przybylo = 0, ubylo = 0;
    for (let i = 0; i < N; i++) {
      const p = g.p[i]; if (!jestDom(p.b) || p.c || (naB(i) && !g.B)) continue; const m = S.nas[i], mx = B[p.b].mie + (p.b === 'kamienica' ? cechy(g).kamienica || 0 : 0);
      if (m >= 5 && p.l < mx && !p.zaj && k.nr !== 7 && k.nr !== 2) { const d = Math.min(mx - p.l, m >= 8 ? 2 : 1); p.l += d; przybylo += d; }
      if (m >= 8 && p.b === 'dom' && p.l >= 4 && !p.d) { p.n++; if (p.n >= 2) { p.b = 'kamienica'; p.n = 0; g.licz.kamienice++; zdarz(k, 'kamienica', i, 'Dom urósł do kamienicy'); } } else p.n = 0;
      if (m <= 3 && p.l > 0 && !p.zaj && !(naB(i) && k.nr === 6)) { const d = Math.min(p.l, m <= 1 ? 2 : 1); p.l -= d; ubylo += d; zdarz(k, 'wyjazd', i, `−${d}`); }
    }
    if (zost < 0) { const br = -zost; g.licz.glod++; g.r.glod = (g.r.glod || 0) + 1; nastMiasta(g, 'Głód', -3, 1); let u = Math.min(3, br); for (const i of tasuj(k, g.p.map((p, j) => j).filter(j => jestDom(g.p[j].b) && g.p[j].l > 0))) if (u > 0) { g.p[i].l--; u--; ubylo++; } zdarz(k, 'glod', g.p.findIndex(p => p.b === 'ratusz'), `Zabrakło ${ile(br, 'porcji', 'porcji', 'porcji')}`); }
    g.ruch = { przybylo, ubylo, kasa: ra.razem };
    // budowy
    for (let i = 0; i < N; i++) { const p = g.p[i]; if (p.dc) { p.dc--; if (!p.dc) { delete p.dc; zdarz(k, 'gotowe', i, B[p.d].n); } } delete p.nowyD; delete p.nowy; delete p.zStart; if (p.c > 0) { p.c--; if (!p.c) { if (p.b === 'dom') { p.l = 2; wprowadz(k, i); } zdarz(k, 'gotowe', i, B[p.b].n); } } }
    zm(g); prosby(k); if (g.planP.includes(g.t)) nowaProsba(k); wykonajZap(k); if (k.nr !== 7) kaprys(k);
    zm(g); if (R.po) R.po(k); if (k.nr >= 3 && [3, 4, 6, 8].includes(k.nr) && g.t % lb(k, [6, 5, 4, 3]) === 0) zlosliwosc(k);
    if (g.t % 2 === 0) list(k, 'Ogłoszenie', ANONSE[(g.anons = (g.anons || 0) + 1) % ANONSE.length], { typ: 'anons' }); if (g.t === Math.floor(g.limit / 2)) list(k, HOLT, LISTY[k.nr][1], { typ: 'holt' });
    g.ekip = L.ekipy; g.ulic = L.ulice; g.T++; g.t++; zm(g); S = stan(k); g.licz.szczyt = Math.max(g.licz.szczyt, S.ludzie);
    if (!k.wynik && g.kasa < L.bankrut) KG.porazka(k, `Dług sięgnął ${KG.liczba(-g.kasa)}. Wierzyciele zabrali z ratusza krzesła, a bez krzeseł nie ma rady miasta.`);
    if (!k.wynik) R.sprawdz(k, S); if (!k.wynik && g.t > g.limit) { if (R.koniec) R.koniec(k, S); if (!k.wynik) KG.porazka(k, R.zaPozno || 'Zabrakło tygodni.'); }
    return { ok: true, zd: g.zd };
  }
  const cel = (t, jest, c, x = {}) => Object.assign({ t, jest, cel: c, ok: jest >= c }, x);
  const tempo = k => KG.medalZaTempo(k.g.t - 1, k.g.limit);

  // ============================================================================  ROZDZIAŁY  ============================================================================
  const ROZ = {};

  // 1. Pierwsze sto dni: ulice, domy, woda, własna żywność. r: { celL, seria }
  ROZ[1] = {
    start(k) { const g = k.g; g.r = { celL: stan(k).ludzie + lb(k, L.r1ludzie), seria: 0 }; g.planP = [1, 2, 4, 7, 10]; },
    po(k) { const S = stan(k), g = k.g; g.r.seria = S.zywP >= S.zjada ? g.r.seria + 1 : 0; },
    cele(k, S) { const r = k.g.r; return [cel('Mieszkańcy', S.ludzie, r.celL), cel(`Własna żywność ${S.zywP}, zużycie ${S.zjada}: dwa tygodnie z rzędu`, r.seria, 2, { ok: r.seria >= 2, tekst: r.seria ? `${Math.min(2, r.seria)} / 2` : `${S.zywP} / ${S.zjada}`, p: r.seria ? 1 : ogr(S.zywP / S.zjada, 0, 1) * 0.9 }), termin(k)]; },
    sprawdz(k, S) { const r = k.g.r; if (S.ludzie >= r.celL && r.seria >= 2) KG.wygrana(k, tempo(k), `${ile(S.ludzie, 'mieszkaniec', 'mieszkańców', 'mieszkańców')} przy własnym stole. Stolica przysłała rachunek za korzystanie z powietrza.`); },
    zaPozno: 'Sto dni minęło. Miasto nadal je z cudzej ręki, a ręka zaczęła się zamykać.'
  };
  const termin = k => { const g = k.g, z = Math.max(0, g.limit - g.t + 1); return { t: 'Pozostało', jest: z, cel: g.limit, tekst: tyg(z), ok: false, p: z / g.limit, zle: z <= 3 }; };

  // 2. Zamknięta granica: blokada według rozkładu, nocne łodzie czterema torami. r: { lodzie: [{ co, tor, odp }], kuter, scigacz, ruch: [4], glod, start }
  const TORY = ['Tor północny', 'Tor środkowy', 'Tor przy bojach', 'Tor przez mieliznę'], LADUNKI = { zyw: { n: 'Żywność', ile: 6 }, pal: { n: 'Paliwo', ile: 4 }, mat: { n: 'Towar na handel', ile: 6 } };
  const ileLodzi = k => 2 + Math.min(2, budynki(k.g, 'przystan')) + bon(k, 'lodz') + (k.g.licz.miejsca.latarnia === 'swiatlo' ? 1 : 0);
  ROZ[2] = {
    start(k) {
      const g = k.g, w = tasuj(k, g.wyj.filter(x => !naB(x.p))); g.pal = lb(k, [6, 4, 4, 3]); g.r = { glod: 0, start: stan(k).ludzie, kuter: rzut(k, 0, 3), scigacz: -1, scigaczOd: lb(k, [9, 6, 4, 2]), ruch: [0, 0, 0, 0], lodzie: [], gosci: 0, znany: -1, zlapane: 0, dowiezione: 0 };
      g.zyw = Math.max(g.zyw, 10); g.planP = [2, 5, 8]; zaplanuj(k, 'wylot', 1, w[0].p); zaplanuj(k, 'kabel', 3); if (w[1]) zaplanuj(k, 'wylot', 4, w[1].p); zaplanuj(k, 'rura', 5); if (w[2]) zaplanuj(k, 'wylot', 6, w[2].p); lodzie(k);
    },
    przed(k) {
      const g = k.g, r = g.r, stoja = [r.nast]; if (r.nastS >= 0) stoja.push(r.nastS); const ruch = [0, 0, 0, 0]; r.widok = [];
      for (const l of r.lodzie) { if (l.odp > 0) { l.odp--; continue; } ruch[l.tor]++; const zl = stoja.includes(l.tor); r.widok.push({ tor: l.tor, zl }); if (zl) { l.odp = 1; r.zlapane++; zdarz(k, 'zlapana', -1, 'Łódź zatrzymana', { tor: l.tor }); } else { const n = LADUNKI[l.co].ile; if (l.co === 'zyw') g.zyw += n; if (l.co === 'pal') g.pal += n; if (l.co === 'mat') g.kasa += n; r.dowiezione++; zdarz(k, 'dowieziona', -1, `${LADUNKI[l.co].n} +${n}`, { tor: l.tor }); } }
      r.kuter = r.nast; r.scigacz = r.nastS; r.ruch = ruch;
    },
    po(k) {
      const g = k.g, r = g.r; if ([2, 5, 8].includes(g.t)) { const n = lb(k, L.r2ucieka); r.gosci += n; zdarz(k, 'goscie', g.p.findIndex(p => p.b === 'ratusz'), `Uciekinierzy: ${n}`); list(k, 'Straż przy szlabanie', `Przez pola przyszło ${ile(n, 'osoba', 'osoby', 'osób')} z drugiej strony granicy. Mają walizki, jednego kanarka i nie chcą wracać. Śpią na razie w sali obrad.`, { typ: 'wiesc' }); }
      for (const p of g.p) if (r.gosci > 0 && jestDom(p.b) && !p.c) { const d = Math.min(r.gosci, B[p.b].mie - p.l); if (d > 0) { p.l += d; r.gosci -= d; } } zm(g); lodzie(k); if (g.t % lb(k, [5, 4, 3, 3]) === 0 && g.t < g.limit - 1) zlosliwosc(k, 'smieci');
    },
    cele(k, S) { const g = k.g, r = g.r, mx = lb(k, L.r2glod), l = Math.ceil(r.start * lb(k, L.r2ludzie)), d = Math.round(lb(k, L.r2domy) * 100), j = S.domy ? Math.round(S.pelne / S.domy * 100) : 0;
      return [termin(k), { t: 'Tygodnie z głodem', jest: r.glod, cel: mx, tekst: `${r.glod}, najwyżej ${mx}`, ok: r.glod <= mx, p: r.glod / Math.max(1, mx), zle: r.glod >= mx }, cel('Mieszkańcy na koniec', S.ludzie, l), { t: 'Uciekinierzy bez dachu', jest: r.gosci, cel: 0, tekst: String(r.gosci), ok: !r.gosci, p: r.gosci ? 0.3 : 1 }, cel('Domy z wodą i prądem', j, d, { tekst: `${j}% / ${d}%` })]; },
    sprawdz(k) { const r = k.g.r; if (r.glod > lb(k, L.r2glod)) KG.porazka(k, 'Kolejka po chleb doszła do granicy i poszła dalej. Zabrakło jedzenia o jeden raz za dużo.'); },
    koniec(k, S) { const c = ROZ[2].cele(k, S).slice(1), g = k.g; if (c.every(x => x.ok)) { const pel = S.pelne / S.domy; KG.wygrana(k, 1 + (g.r.glod === 0 && pel >= 0.9 ? 1 : 0) + (S.ludzie >= g.r.start * 1.05 && g.r.glod === 0 ? 1 : 0), `Trzy miesiące blokady. Nocne łodzie dopłynęły ${g.r.dowiezione} razy, zatrzymano ${g.r.zlapane}. Stolica otwiera drogi, bo stanęło też jej targowisko.`); } else KG.porazka(k, c.filter(x => !x.ok).map(x => `${x.t}: ${x.tekst || `${x.jest} z ${x.cel}`}`).join('. ') + '. Miasto poprosiło o otwarcie drogi i podpisało, co podsunięto.'); }
  };
  function lodzie(k) { const g = k.g, r = g.r, n = ileLodzi(k); while (r.lodzie.length < n) r.lodzie.push({ co: r.lodzie.length % 2 ? 'pal' : 'zyw', tor: r.lodzie.length % 4, odp: 0 }); r.lodzie.length = n; const w = [0, 1, 2, 3].filter(t => t !== r.kuter); r.nast = wybierz(k, w); const mx = Math.max(...r.ruch); r.nastS = g.t + 1 >= r.scigaczOd ? (szansa(k, 0.6) && mx ? wybierz(k, [0, 1, 2, 3].filter(t => r.ruch[t] === mx)) : rzut(k, 0, 3)) : -1; r.znany = bon(k, 'nasluch') ? r.nast : -1; for (let i = 0; i < n; i++) if (r.lodzie.filter((x, j) => j < i && x.tor === r.lodzie[i].tor).length >= 2) r.lodzie[i].tor = [0, 1, 2, 3].find(t => r.lodzie.filter((x, j) => j !== i && x.tor === t).length < 2); }
  function lodz(k, n, co, tor) { const r = k.g.r, l = r.lodzie && r.lodzie[n]; if (!l) return { ok: false, blad: 'Nie ma takiej łodzi.' }; if (tor !== undefined && tor !== l.tor && r.lodzie.filter((x, j) => j !== n && x.tor === tor).length >= 2) return { ok: false, blad: 'Na jednym torze mieszczą się dwie łodzie.' }; if (co) l.co = co; if (tor !== undefined) l.tor = tor; zm(k.g); return { ok: true }; }

  // 3. Ambasady: warunki miejsca i trasa wizyty rysowana ulicami. r: { gosc: [id], rywal: {}, prz: {id: tygodnie przerwy}, wiz: czy była wizyta w tym tygodniu }
  const PKT = { park: 1, pomnik: 2, teatr: 2, muzeum: 2, hala: 1, targ: 1, szkola: 1, czytelnia: 1, swiatlo: 1, radio: 1, kamienica: 1, ambasada: 1, szpital: 1, swietlica: 1, uniwersytet: 2, palac: 3, warsztat: -1, przetwornia: -1, tkalnia: -1, fabryka: -2, agregat: -2, ruina: -2, posterunek: -1, areszt: -1, koszary: -2, garnizon: -1, bateria: -2, kopalnia: -2, fort: -1, latarnia: -1, dworzec: -1, archiwum: -1 };
  function wejscia(k) { const g = k.g, S = stan(k), l = []; for (const w of g.wyj) if (w.otw && S.dr[w.p] < 99 && !naB(w.p)) l.push(w.p); for (let i = 0; i < NA; i++) if (g.p[i].b === 'port' && !g.p[i].c) for (const j of S4[i]) if (S.dr[j] < 99 && !l.includes(j)) l.push(j); return l; }
  function ocenTrase(k, celP, kraj, tr) {
    const g = k.g, w = [], byl = {}, typy = {}; let s = 0, wo = 0, dr = 0; const d = (p, t, v) => { w.push({ p, t, v }); s += v; }, L1 = kraj && K[kraj].lubi;
    for (const i of tr) { for (const j of S4[i]) { const q = g.p[j]; if (byl[j]) continue; if (q.b && q.b !== 'droga' && j !== celP) { byl[j] = 1; let v = PKT[q.b] || 0; if (q.c) v = 0; if (q.zaj) v = -2; const t = q.b; if (v > 0) { typy[t] = (typy[t] || 0) + 1; if (typy[t] > 2) v = 0; } if (L1 === t && (typy[t] || 0) <= 2) v += 1; if (v) d(j, B[t].n, v); } else if (woda(q.t) && wo < 2) { byl[j] = 1; wo++; d(j, 'Widok na wodę', L1 === 'morze' ? 2 : 1); } else if (!q.b && q.t === 'f' && dr < 2) { byl[j] = 1; dr++; d(j, 'Drzewa', L1 === 'drzewa' ? 2 : 1); } } if (g.p[i].t === '^' && L1 === 'wzgorze' && !byl.wz) { byl.wz = 1; d(i, 'Widok ze wzgórza', 2); } }
    const p = bon(k, 'trasa'); if (p) { w.push({ p: -1, t: 'Kawa u Paola', v: p }); s += p; } return { suma: s, w, prog: lb(k, L.r3prog) };
  }
  function dobraTrasa(k, celP, tr) { const g = k.g, S = stan(k); if (!tr || !tr.length) return 'Wskaż ulice, którymi pojedzie gość.'; if (!wejscia(k).includes(tr[0])) return 'Trasa zaczyna się na otwartej drodze wylotowej albo przy porcie.'; if (tr.length > L.r3trasa) return `Trasa może mieć najwyżej ${L.r3trasa} pól.`; if (new Set(tr).size !== tr.length) return 'Trasa nie może się cofać.'; for (let i = 0; i < tr.length; i++) if (S.dr[tr[i]] >= 99 || (i && !S4[tr[i]].includes(tr[i - 1]))) return 'Trasa musi iść ulicami, pole po polu.'; if (!S4[celP].includes(tr[tr.length - 1])) return 'Trasa ma się kończyć pod drzwiami.'; return null; }
  const poleAmb = (g, id) => g.p.findIndex(p => p.b === 'ambasada' && p.kraj === id);
  function warunkiAmb(k, id, i) { const g = k.g, S = stan(k), l = K[id].W.map(W => ({ t: opisW(W), ok: war(k, S, i, W) })), rw = g.r.rywal && g.r.rywal[id]; if (rw) { const j = poleAmb(g, rw); l.push({ t: `dalej niż 3 pola od ambasady: ${K[rw].n}`, ok: j < 0 || odl(i, j) > 3 }); } if (!g.p[i].zaj) l.push({ t: 'ambasada ma prąd i ulicę', ok: S.akt[i] || g.p[i].b !== 'ambasada' }); return l; }
  function wizyta(k, id, tr) {
    const g = k.g, r = g.r; if (k.nr !== 3) return { ok: false, blad: 'To nie ten rozdział.' }; const i = poleAmb(g, id); if (i < 0 || g.p[i].c) return { ok: false, blad: 'Ambasada nie jest gotowa.' }; if (g.licz.uznania.includes(id)) return { ok: false, blad: 'To państwo już nas uznało.' }; if (r.wiz) return { ok: false, blad: 'W tym tygodniu był już jeden gość.' }; if (r.prz[id] > 0) return { ok: false, blad: `Ambasador wróci za ${tyg(r.prz[id])}.` };
    const zle = warunkiAmb(k, id, i).filter(x => !x.ok); if (zle.length) return { ok: false, blad: `Brakuje: ${zle.map(x => x.t).join('; ')}.` }; const bl = dobraTrasa(k, i, tr); if (bl) return { ok: false, blad: bl };
    const o = ocenTrase(k, i, id, tr); r.wiz = 1; g.zd = []; zm(g);
    if (o.suma >= o.prog) { g.licz.uznania.push(id); g.kasa += 8; nmTile(g.p[i], 'Uznanie', 1, 9); zm(g); list(k, `${K[id].a}, ${K[id].n}`, wybierz(k, ['Oświadczamy, że państwo to istnieje. Widzieliśmy na własne oczy.', 'Uznajemy. Prosimy o klucz do parku i przepis na to ciasto.', 'Mój kraj wita nowe państwo. Mój szofer wita objazd na końcu trasy.', 'Podpisane. Pióro proszę zatrzymać, kałamarz jest nasz.']), { typ: 'dobry', kraj: id }); const S = stan(k); ROZ[3].sprawdz(k, S); return { ok: true, uznanie: true, ocena: o, tekst: `${K[id].n} uznaje państwo. Do kasy +8, ${K[id].dt}.` }; }
    r.prz[id] = 2; list(k, `${K[id].a}, ${K[id].n}`, wybierz(k, ['Dziękuję za przejażdżkę. Najlepiej pamiętam zakręty.', 'Wrócę, kiedy będzie na co patrzeć. Proszę nie malować trawy, widać.', 'W raporcie dla mojego rządu jest jedno zdanie i dotyczy pogody.']), { typ: 'zawod', kraj: id }); return { ok: true, uznanie: false, ocena: o, tekst: `Ocena ${o.suma}, potrzeba ${o.prog}. Ambasador wróci za dwa tygodnie.` };
  }
  ROZ[3] = {
    start(k) { const g = k.g; g.kabel = g.rura = 1; for (const w of g.wyj) { w.otw = 1; w.wroci = 0; } g.r = { gosc: tasuj(k, Object.keys(K)).slice(0, 7), rywal: {}, prz: {}, wiz: 0, glod: 0 }; const pary = tasuj(k, g.r.gosc); for (let i = 0; i < 4; i += 2) { g.r.rywal[pary[i]] = pary[i + 1]; g.r.rywal[pary[i + 1]] = pary[i]; } g.planP = [1, 3, 6, 9]; },
    po(k) { const r = k.g.r; r.wiz = 0; for (const id in r.prz) if (r.prz[id] > 0) r.prz[id]--; },
    cele(k) { return [cel('Uznania', k.g.licz.uznania.length, lb(k, L.r3cel)), termin(k)]; },
    sprawdz(k) { if (k.g.licz.uznania.length >= lb(k, L.r3cel)) KG.wygrana(k, tempo(k), `Uznali: ${k.g.licz.uznania.map(x => K[x].n).join(', ')}. Na mapach w kilku stolicach dorysowano kropkę.`); },
    zaPozno: 'Goście obejrzeli, podziękowali i nie zadzwonili.'
  };

  // 4. Własny pieniądz: kontrakty, łańcuchy produkcji, emisja i rezerwa. r: { obieg, rez, kurs, mag{}, oferty[], kontrakty[], zrob, zerw, seria, waluta }
  const KUPCY = ['Dom handlowy Lindqvist', 'Spółdzielnia Costa', 'Kupiec Abernathy', 'Bracia Papadakis', 'Skład Okonkwo', 'Hurtownia Vermeulen', 'Pani Szirmai i córki', 'Kantor Baptista', 'Linia Halvorsen', 'Towarzystwo Quispe', 'Sklep u Rashida', 'Magazyny Brodeur'];
  const pojT = k => 8 + 4 * budynki(k.g, 'magazyn') + (k.g.licz.miejsca.dworzec === 'skladnica' ? 12 : 0), wartT = t => Object.keys(t).reduce((s, x) => s + TOWARY[x].c * t[x], 0);
  function oferta(k) { const g = k.g, r = g.r, t = {}, ma = { kon: 3, tka: 3, mas: g.t >= 3 ? 3 : 1, sta: g.t >= 6 ? 1.5 : 0 }, l = Object.keys(ma).map(x => [x, ma[x]]), a = zWag(k, l); const dod = (x, m) => { t[x] = Math.max(1, Math.round((x === 'sta' ? rzut(k, 1, 2) : x === 'mas' ? rzut(k, 3, 6) : rzut(k, 5, 10)) * m)); }; dod(a, 1); if (szansa(k, 0.45)) { const b = zWag(k, l); if (b !== a) { t[a] = Math.max(1, Math.round(t[a] * 0.6)); dod(b, 0.6); } } const w = wartT(t), pil = szansa(k, 0.3); r.oferty.push({ nr: ++r.nrK, od: KUPCY[(r.nrK * 5 + r.przes) % KUPCY.length], tow: t, zap: Math.round(w * (pil ? 1.45 : 1 + KG.los(k) * 0.2)), za: pil ? 3 : rzut(k, 5, 7), pil: pil ? 1 : 0, wisi: 3 }); }
  const kursCel = k => { const g = k.g, r = g.r, S = stan(k); return Math.round(ogr(30 + 45 * r.rez / r.obieg + 5 * Math.min(2, g.p.filter((p, i) => p.b === 'bank' && S.akt[i]).length) + bon(k, 'kursP') + (S.sr >= 7 ? 5 : 0) + Math.min(10, 2 * r.zrob) - 8 * r.zerw, 15, 140)); };
  const produkcja = k => { const g = k.g, S = stan(k), o = { kon: 0, tka: 0, mas: 0, sta: 0 }; for (let i = 0; i < N; i++) if (S.akt[i]) { const b = g.p[i].b; if (b === 'przetwornia') o.kon += wyrob(k, i, b); if (b === 'tkalnia') o.tka += wyrob(k, i, b); if (b === 'fabryka') o.mas += wyrob(k, i, b); if (b === 'stocznia') o.sta++; } return o; };
  const portCzynny = k => { const g = k.g, S = stan(k); return g.p.some((p, i) => p.b === 'port' && S.akt[i]); };
  ROZ[4] = {
    start(k) { const g = k.g; g.r = { obieg: L.r4obieg, rez: 0, kurs: 60, mag: { kon: 0, tka: 0, mas: 0, sta: 0 }, oferty: [], kontrakty: [], nrK: 0, przes: rzut(k, 0, 11), zrob: 0, zerw: 0, seria: 0, glod: 0, druk: 0 }; for (let i = 0; i < 4; i++) oferta(k); g.planP = [1, 4, 7, 10]; },
    po(k) {
      const g = k.g, r = g.r, pr = produkcja(k), poj = pojT(k); for (const x of ['kon', 'tka', 'mas']) r.mag[x] = Math.min(poj, r.mag[x] + pr[x]); for (let i = 0; i < pr.sta; i++) if (r.mag.mas >= 2) { r.mag.mas -= 2; r.mag.sta++; }
      for (const c of r.kontrakty.slice()) if (--c.za <= 0) { r.kontrakty.splice(r.kontrakty.indexOf(c), 1); r.zerw++; r.rez = Math.max(0, r.rez - 3); list(k, c.od, 'Statek czekał do ostatniego dnia i odpłynął pusty. Kapitan prosił przekazać jedno słowo, ale drukarz odmówił.', { typ: 'zawod' }); zdarz(k, 'zawod', -1, `Zerwana umowa: ${c.od}`); }
      for (const o of r.oferty) o.wisi--; r.oferty = r.oferty.filter(o => o.wisi > 0); while (r.oferty.length < 4) oferta(k); const c = kursCel(k); r.kurs += Math.round((c - r.kurs) / 2) || Math.sign(c - r.kurs); r.druk = 0; r.seria = r.kurs >= 100 && r.rez >= lb(k, L.r4rez) ? r.seria + 1 : 0;
    },
    cele(k) { const r = k.g.r, z = lb(k, L.r4rez); return [cel('Rezerwa w obcej walucie', r.rez, z), cel('Kurs własnych pieniędzy', r.kurs, 100, { tekst: `${r.kurs} / 100` }), cel('Tygodnie z rzędu z oboma', r.seria, 2), termin(k)]; },
    sprawdz(k) { const r = k.g.r; if (r.seria >= 2) KG.wygrana(k, tempo(k), `Za nasz banknot dają w porcie tyle, ile na nim napisano. Wysłano ${ile(r.zrob, 'statek', 'statki', 'statków')} z towarem.`); else if (r.kurs <= 25) KG.porazka(k, 'Kurs spadł do 25. Piekarz przyjmuje już tylko jajka i obietnice.'); },
    zaPozno: 'Pieniądz jest ładny, ale nikt nie chce go trzymać dłużej niż do obiadu.'
  };
  const tylko = (k, nr) => (k.wynik ? 'Rozdział się skończył.' : k.nr !== nr ? 'To nie ten rozdział.' : null);
  function umowa(k, nr) { const b = tylko(k, 4), r = k.g.r; if (b) return { ok: false, blad: b }; if (r.kontrakty.length >= 3) return { ok: false, blad: 'Najwyżej trzy umowy naraz.' }; const i = r.oferty.findIndex(o => o.nr === nr); if (i < 0) return { ok: false, blad: 'Tej oferty już nie ma.' }; r.kontrakty.push(r.oferty.splice(i, 1)[0]); zm(k.g); return { ok: true }; }
  function zaladuj(k, nr) { const b = tylko(k, 4), r = k.g.r; if (b) return { ok: false, blad: b }; const i = r.kontrakty.findIndex(o => o.nr === nr), c = r.kontrakty[i]; if (!c) return { ok: false, blad: 'Nie ma takiej umowy.' }; if (!portCzynny(k)) return { ok: false, blad: 'Port nie pracuje.' }; for (const x in c.tow) if (r.mag[x] < c.tow[x]) return { ok: false, blad: `Brakuje: ${TOWARY[x].n}, ${c.tow[x] - r.mag[x]}.` }; for (const x in c.tow) r.mag[x] -= c.tow[x]; r.rez += c.zap; r.zrob++; k.g.licz.kontrakty++; r.kontrakty.splice(i, 1); zm(k.g); return { ok: true, tekst: `Rezerwa +${c.zap}.` }; }
  function drukuj(k, n) { const b = tylko(k, 4), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (n > 0) { if (r.druk + n > 10) return { ok: false, blad: 'Prasa drukuje najwyżej 10 na tydzień.' }; r.druk += n; } else if (g.kasa < -n || r.obieg + n < 40) return { ok: false, blad: g.kasa < -n ? 'Za mało pieniędzy.' : 'Poniżej 40 zabrakłoby na bilety tramwajowe.' }; g.kasa += n; r.obieg += n; zm(g); return { ok: true }; }
  function wymien(k) { const b = tylko(k, 4), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (r.rez < 5) return { ok: false, blad: 'Rezerwa jest za mała.' }; const z = Math.round(5 / (r.kurs / 100)); r.rez -= 5; g.kasa += z; zm(g); return { ok: true, tekst: `Za 5 rezerwy: ${z} do kasy.` }; }

  // 5. Ludzie bez oznaczeń: obcy zajmują budynki, mają zaopatrzenie z wylotów; wypiera się ich naciskiem z sąsiednich pól i odcięciem ulic
  // r: { piki: [{ p, odp }], plan: [pola, które zajmą za tydzień], fale: [tygodnie], fala: { p } | null, mx }
  const straz5 = k => lb(k, L.r5straz) + Math.min(2, Math.floor(stan(k).ludzie / 35)) + bon(k, 'straz');
  const pikiNa = (g, i) => g.r.piki.filter(x => x.p === i).length, pikiObok = (g, i) => ZAS[1][i].reduce((s, j) => s + pikiNa(g, j), 0), poster = (S, g, i) => [i, ...ZAS[3][i]].filter(j => S.akt[j] && POSTER[g.p[j].b] && odl(i, j) <= POSTER[g.p[j].b]).length;
  const zajete = g => g.p.map((p, i) => i).filter(i => g.p[i].zaj);
  function odciete(k, i) { const g = k.g, byl = { [i]: 1 }, kol = [i], wyl = g.wyj.filter(w => !naB(w.p)).map(w => w.p); for (let q = 0; q < kol.length; q++) for (const j of S4[kol[q]]) { if (byl[j]) continue; const p = g.p[j]; if (!(p.zaj || (p.b === 'droga' && !p.smi && !pikiNa(g, j)))) continue; if (wyl.includes(j)) return false; byl[j] = 1; kol.push(j); } return true; }
  const sama = (k, S, x) => { const g = k.g; return x.p >= 0 && ZAS[1][x.p].some(j => g.p[j].zaj) && pikiNa(g, x.p) + pikiObok(g, x.p) < 2 && !poster(S, g, x.p); };   // para bez wsparcia zostanie przepchnięta
  function nacisk(k, i) {
    const g = k.g, S = stan(k), w = [], d = (n, v) => { if (v) w.push([n, v]); }; d('Straż sąsiedzka', g.r.piki.filter(x => x.p >= 0 && odl(x.p, i) === 1 && !sama(k, S, x)).length); d('Posterunki', 2 * poster(S, g, i)); d('Świetlice', ZAS[2][i].filter(j => S.akt[j] && g.p[j].b === 'swietlica').length);
    d('Zadowoleni sąsiedzi', Math.min(2, ZAS[1][i].filter(j => S.nas[j] >= 6 && !g.p[j].zaj).length)); d('Swoi za ścianą', -Math.min(2, ZAS[1][i].filter(j => g.p[j].zaj).length)); const v = w.reduce((s, x) => s + x[1], 0), od = odciete(k, i), z = g.p[i].zaj;
    return { w, v, odciete: od, sila: z, zmiana: Math.max(-z, (v >= z + 2 ? -2 : v >= z ? -1 : 0) - (od ? 1 : 0)) || (od ? 0 : z < g.r.mx ? 1 : 0) };
  }
  const chronione = (k, S, i) => { const g = k.g; return pikiObok(g, i) > 0 || poster(S, g, i) > 0; };
  function pikieta(k, n, p) { const b = tylko(k, 5), g = k.g; if (b) return { ok: false, blad: b }; const x = g.r.piki[n]; if (!x) return { ok: false, blad: 'Nie ma takiej pary.' }; if (x.odp) return { ok: false, blad: 'Ta para odpoczywa do przyszłego tygodnia.' }; if (p >= 0) { const q = g.p[p]; if (naB(p) || woda(q.t) || q.t === '#' || q.t === 'V' || (q.b && q.b !== 'droga' && q.b !== 'park' && q.b !== 'ruina')) return { ok: false, blad: 'Straż staje na ulicy, w parku albo na pustym polu.' }; if (g.r.piki.some((y, j) => j !== n && y.p === p)) return { ok: false, blad: 'Tu już ktoś stoi.' }; } x.p = p; zm(g); return { ok: true }; }
  const najblizsze = (g, x, n) => g.p.map((p, i) => i).filter(i => !naB(i) && g.p[i].b && !['droga', 'ratusz', 'slup', 'zbiornik', 'ruina', 'park', 'pomnik', 'fort', 'latarnia', 'dworzec', 'archiwum', 'port'].includes(g.p[i].b) && !g.p[i].c && !g.p[i].zaj).sort((a, b) => odl(a, x) - odl(b, x) || a - b).slice(0, n);
  ROZ[5] = {
    start(k) {
      const g = k.g; for (const w of g.wyj) w.otw = 1; g.kabel = 1; g.r = { piki: [], plan: [], fale: L.r5fale[k.poz].slice(), fala: null, mx: lb(k, L.r5sila) + 1, max: lb(k, [15, 13, 12, 11]), odzyskane: 0, zdjecia: 0, glod: 0 }; const w = tasuj(k, g.wyj.filter(x => !naB(x.p))), n = lb(k, L.r5zajete);
      for (let i = 0; i < n; i++) { const z = najblizsze(g, w[i % Math.min(2, w.length)].p, 1)[0]; if (z !== undefined) g.p[z].zaj = lb(k, L.r5sila); } zm(g); this.piki(k); this.planuj(k); g.planP = [2, 5, 8];
    },
    piki(k) { const r = k.g.r, n = straz5(k); while (r.piki.length < n) r.piki.push({ p: -1, odp: 0 }); if (r.piki.length > n) r.piki.length = n; },
    planuj(k) {
      const g = k.g, S = stan(k), r = g.r, l = {}; r.plan = []; for (const i of zajete(g)) if (g.p[i].zaj >= 2 && !odciete(k, i)) for (const j of ZAS[2][i]) if (najblizsze(g, j, 1)[0] === j && !chronione(k, S, j)) l[j] = 2 + Math.max(0, 6 - S.dost[j]);
      const w = Object.keys(l).map(j => [Number(j), l[j]]); const n = lb(k, [1, 2, 2, 3]); for (let q = 0; q < n && w.length; q++) { const j = zWag(k, w); w.splice(w.findIndex(x => x[0] === j), 1); r.plan.push(j); }
      const f = r.fale.find(t => t === g.t + 1); if (f && !r.fala) { const wy = g.wyj.filter(x => !naB(x.p)); r.fala = { p: wybierz(k, wy).p }; }
    },
    po(k) {
      const g = k.g, r = g.r; let S = stan(k); const byli = zajete(g), wyn = byli.map(i => [i, nacisk(k, i)]), sami = r.piki.filter(x => sama(k, S, x));
      const zd = r.piki.filter(x => x.p >= 0 && !sami.includes(x) && ZAS[1][x.p].some(j => g.p[j].zaj)).length * (bon(k, 'dowod') ? 2 : 1); r.zdjecia += zd; g.licz.dowody += zd;
      for (const [i, n] of wyn) { const p = g.p[i]; p.zaj = Math.min(r.mx, p.zaj + n.zmiana); if (p.zaj <= 0) { p.zaj = 0; r.odzyskane++; g.licz.odzyskane++; nmTile(p, 'Znów u siebie', 1, 4); zdarz(k, 'odzyskane', i, 'Wyszli'); } else if (n.zmiana) zdarz(k, n.zmiana < 0 ? 'slabna' : 'rosna', i, `Siła ${p.zaj}`); }
      for (const x of r.piki) if (x.odp) x.odp--; for (const x of sami) { zdarz(k, 'przepchnieci', x.p, 'Przepchnięci'); x.p = -1; x.odp = 1; } zm(g); S = stan(k);
      for (const j of r.plan) if (!g.p[j].zaj && g.p[j].b && !chronione(k, S, j) && ZAS[2][j].some(i => g.p[i].zaj >= 1)) { g.p[j].zaj = Math.max(1, r.mx - 2); zdarz(k, 'zajete', j, `${B[g.p[j].b].n}: zajęte`); }
      if (r.fala) { const x = r.fala.p; if (pikiNa(g, x) + pikiObok(g, x) >= 2 || poster(S, g, x)) { zdarz(k, 'odzyskane', x, 'Autobus zawrócił'); list(k, 'Kronika osiedlowa', 'Autobus bez numerów podjechał pod wylot, postał kwadrans z włączonym silnikiem i zawrócił. Kierowca pytał o toaletę.', { typ: 'dobry' }); } else for (const j of najblizsze(g, x, lb(k, [1, 2, 3, 3]))) { g.p[j].zaj = lb(k, L.r5sila); zdarz(k, 'zajete', j, 'Nowi obcy'); } r.fala = null; }
      g.t++; zm(g); this.piki(k); this.planuj(k); g.t--; zm(g);
    },
    cele(k) { const g = k.g, r = g.r, z = zajete(g).length, f = r.fale.filter(t => t >= g.t).length; return [{ t: 'Zajęte budynki', jest: z, cel: 0, tekst: `${z}, ma być 0`, ok: !z && !f, p: 1 - z / r.max, zle: z >= r.max - 3 }, { t: 'Autobusy, które jeszcze przyjadą', jest: f, cel: 0, tekst: String(f), ok: !f, p: 1 - f / L.r5fale[k.poz].length }, termin(k)]; },
    sprawdz(k) { const g = k.g, r = g.r, z = zajete(g).length; if (z >= r.max) KG.porazka(k, `Zajęli ${ile(z, 'budynek', 'budynki', 'budynków')}. Na ratuszu wisi kartka „Wracam za pięć minut”, pisana obcą ręką.`); else if (!z && !r.fale.some(t => t >= g.t)) KG.wygrana(k, tempo(k), `Wsiedli do autobusu, którego nie było, i odjechali tam, skąd nie przyjechali. Zostało ${ile(r.zdjecia, 'zdjęcie', 'zdjęcia', 'zdjęć')}.`); },
    zaPozno: 'Obcy zdążyli się zameldować. Stolica uznała ich za mieszkańców z tradycjami.'
  };

  // 6. Drugi brzeg: prom, materiały, goście, paczki Stolicy i referendum. r: { mat, kursy, zyw: czy popłynęła żywność, przesla 0–4, kabelB, nazwa, wsp: ostatni wynik }
  const promA = g => g.p.findIndex((p, i) => !naB(i) && p.b === 'prom'), kursow = k => { const i = promA(k.g); return i >= 0 && stan(k).akt[i] ? 2 + bon(k, 'kurs') : 0; }, domyB = g => g.p.map((p, i) => i).filter(i => naB(i) && jestDom(g.p[i].b) && !g.p[i].c && g.p[i].l > 0);
  const strachB = (k, S, i) => poster(S, k.g, i) > 0;
  function sondaz(k) { const g = k.g, S = stan(k), pr = lb(k, L.r6prog), o = { za: 0, waha: 0, nie: 0, strach: 0, ludzie: 0, d: {} }; for (const i of domyB(g)) { const l = g.p[i].l, m = S.nas[i]; o.ludzie += l; if (m >= pr) { o.za += l; o.d[i] = 1; } else if (strachB(k, S, i)) { o.za += l; o.strach += l; o.d[i] = 2; } else if (m === pr - 1) { o.waha += l; o.d[i] = 0; } else { o.nie += l; o.d[i] = -1; } } o.proc = o.ludzie ? Math.round((o.za + o.waha / 2) / o.ludzie * 100) : 0; return o; }
  const zapiszGlosy = k => { const g = k.g, s = sondaz(k); for (const i in s.d) g.p[i].gl = s.d[i]; zm(g); };
  ROZ[6] = {
    start(k) {
      const g = k.g, X = wybierz(k, BRZEG2); g.B = 1; for (const w of g.wyj) w.otw = 1; g.r = { mat: 2, zyw: 0, przesla: 0, kabelB: 0, nazwa: X.n, glod: 0, wizyty: 0, uzyte: 0, paczek: 0 }; g.licz.nazwaB = X.n;
      wczytajMape(k, X.p, NA, SB, false); for (let i = NA; i < N; i++) if (g.p[i].b === 'dom') g.p[i].l = rzut(k, 3, 4); zm(g);
      if (promA(g) < 0 && !g.p.some((p, i) => !naB(i) && !nieMozna(k, 'prom', i, true))) { const j = g.p.findIndex((p, i) => !naB(i) && p.b === 'przystan'), m = j >= 0 ? j : g.p.findIndex((p, i) => !naB(i) && p.b && !['ratusz', 'port', 'droga', 'slup', 'zbiornik'].includes(p.b) && !B[p.b].zam && !B[p.b].spec && nadWoda(g, i) && stan(k).dost[i] < 99); if (m >= 0) { if (jestDom(g.p[m].b)) przenies(k, m); const t = g.p[m].t; oczysc(g.p[m]); g.p[m].t = t; g.p[m].b = 'prom'; } }
      zm(g); zapiszGlosy(k); g.planP = [2, 5, 8];
      list(k, `Rada miasteczka ${X.n}`, 'Dostaliśmy wasz list i ich paczkę. List był miły, w paczce była szynka. Studnia wyschła, prąd miewamy w piątki. Zagłosujemy na tego, kto się tym zajmie.', { typ: 'wiesc' });
    },
    po(k) {
      const g = k.g, r = g.r, S = stan(k); const d = domyB(g), jedza = Math.ceil(d.reduce((s, i) => s + g.p[i].l, 0) / 4); let wlasna = 0; for (let i = NA; i < N; i++) if (S.akt[i]) wlasna += porcje(k, i, g.p[i].b); if (!g.most && !r.zyw && wlasna < jedza) nastB(k, 'Pusty sklep', -1, 1); r.zyw = 0; r.uzyte = 0; r.przesloTyg = 0;
      const pa = lb(k, L.r6paczki), ile6 = Math.floor(pa) + (szansa(k, pa % 1) ? 1 : 0) + Math.floor(g.t / 6), cele = tasuj(k, d.filter(i => !(g.p[i].nm || []).some(n => n.n === 'Paczka ze Stolicy'))).sort((a, b) => S.nas[b] - S.nas[a]).slice(0, ile6 + 2); for (const i of tasuj(k, cele).slice(0, ile6)) { nmTile(g.p[i], 'Paczka ze Stolicy', -2, 4); r.paczek++; zdarz(k, 'paczka', i, 'Paczka ze Stolicy'); } zapiszGlosy(k);
    },
    cele(k) { const s = sondaz(k), z = lb(k, L.r6za); return [{ t: 'Sondaż: głosy za', jest: s.proc, cel: z, tekst: `${s.proc}% / ${z}%`, ok: s.proc >= z, p: s.proc / z }, { t: 'Referendum', jest: 0, cel: 1, tekst: k.g.t > k.g.limit - 1 ? 'w tym tygodniu' : `najpóźniej za ${tyg(Math.max(0, k.g.limit - k.g.t + 1))}`, ok: false, p: k.g.t / k.g.limit }]; },
    sprawdz() {}, koniec(k) { glosujB(k); }
  };
  const nastB = (k, n, v, t) => { for (const i of domyB(k.g)) nmTile(k.g.p[i], n, v, t); };
  function kurs(k, co, p) {
    const b = tylko(k, 6), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (r.uzyte >= kursow(k)) return { ok: false, blad: kursow(k) ? 'Prom zrobił już wszystkie kursy.' : 'Najpierw potrzebna przystań promowa w mieście.' };
    if (co === 'mat') { if (g.kasa < 2) return { ok: false, blad: 'Materiały kosztują 2.' }; g.kasa -= 2; r.mat += 3; } else if (co === 'zyw') { if (r.zyw) return { ok: false, blad: 'Żywność na ten tydzień już popłynęła.' }; r.zyw = 1; }
    else if (co === 'gosc') { if (!naB(p) || !jestDom(g.p[p].b)) return { ok: false, blad: 'Goście odwiedzają domy na drugim brzegu.' }; r.wizyty++; for (const j of [p, ...ZAS[1][p]]) if (jestDom(g.p[j].b)) { const q = g.p[j]; if (q.nm) q.nm = q.nm.filter(n => n.n !== 'Paczka ze Stolicy'); nmTile(q, 'Goście z miasta', 1, 5); } } else return { ok: false, blad: 'Prom tego nie wozi.' };
    r.uzyte++; zm(g); return { ok: true };
  }
  function przeslo(k) { const b = tylko(k, 6), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (g.most) return { ok: false, blad: 'Most już stoi.' }; if (promA(g) < 0) return { ok: false, blad: 'Most zacznie się przy przystani promowej w mieście.' }; if (r.przesloTyg) return { ok: false, blad: 'Jedno przęsło na tydzień.' }; if (g.kasa < L.r6przeslo) return { ok: false, blad: `Przęsło kosztuje ${L.r6przeslo}.` }; g.kasa -= L.r6przeslo; r.przesla++; r.przesloTyg = 1; if (r.przesla >= 4) { g.most = 1; g.licz.most = 1; nastB(k, 'Nowy most', 1, 9); } zm(g); return { ok: true, tekst: g.most ? 'Most gotowy. Oba brzegi mają wspólny prąd i ulice.' : `Przęsło ${r.przesla} z 4.` }; }
  function kabelB(k) { const b = tylko(k, 6), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (r.kabelB || g.most) return { ok: false, blad: 'Prąd już płynie przez zatokę.' }; if (g.kasa < 9) return { ok: false, blad: 'Kabel kosztuje 9.' }; g.kasa -= 9; r.kabelB = 1; zm(g); return { ok: true, tekst: 'Kabel leży na dnie. Oba brzegi mają wspólny prąd.' }; }
  function glosujB(k) {
    const b = tylko(k, 6), g = k.g; if (b) return { ok: false, blad: b }; if (g.t < 6) return { ok: false, blad: 'Karty do głosowania będą gotowe w 6. tygodniu.' }; const s = sondaz(k), z = lb(k, L.r6za); let za = s.za; for (const i in s.d) if (s.d[i] === 0 && szansa(k, 0.5)) za += g.p[i].l; const pr = s.ludzie ? Math.round(za / s.ludzie * 100) : 0; g.licz.refer = pr; g.licz.strach = s.strach;
    if (pr >= z) KG.wygrana(k, pr >= 88 && !s.strach ? 3 : pr >= 74 ? 2 : 1, `${g.r.nazwa}: ${pr}% za przyłączeniem.${s.strach ? ` ${ile(s.strach, 'głos oddano', 'głosy oddano', 'głosów oddano')} pod okiem posterunku i wszyscy to widzieli.` : ' Dwie osoby dopisały „nareszcie”, jedna „szynka była lepsza”.'}`); else KG.porazka(k, `${g.r.nazwa}: ${pr}% za, potrzeba ${z}%. Miasteczko wybrało szynkę.`); return { ok: true, proc: pr };
  }

  // 7. Oblężenie: zapowiedziany ostrzał, ogień z wiatrem, kolumny idące ulicami do ratusza, ewakuacja. r: { cele[], wiatr 0–3, kol: [{ p, sila }], fale: [{ t, p, sila }], ratusz, start, schr, worki, ew }
  const ludzie7 = k => stan(k).ludzie + k.g.r.schr + k.g.p.reduce((s, p) => s + (p.ew || 0), 0);
  function drogaKol(k, z) { // najtańsza droga kolumny do ratusza: ulica 1, puste pole 2, budynek 3, barykada 4
    const g = k.g, R = g.p.findIndex(p => p.b === 'ratusz'), d = { [z]: 0 }, skad = {}, zam = {}; for (;;) { let i = -1; for (const j in d) if (!zam[j] && (i < 0 || d[j] < d[i])) i = Number(j); if (i < 0) return []; if (i === R) break; zam[i] = 1; for (const j of S4[i]) { const p = g.p[j]; if (naB(j) || woda(p.t) || p.t === '#' || p.t === 'V' || (p.t === 'o' && !p.b)) continue; const c = d[i] + (j === R || p.b === 'droga' ? 1 : p.b === 'barykada' ? 4 : p.b ? 3 : 2); if (d[j] === undefined || c < d[j]) { d[j] = c; skad[j] = i; } } }
    const l = []; for (let i = R; i !== z; i = skad[i]) l.unshift(i); return l;
  }
  const wagaCelu = b => ({ atrapa: 7, bateria: 3, agregat: 3, kamienica: 2, koszary: 2, garnizon: 2, fabryka: 2, dom: 1.4, park: 0.4, pomnik: 0.6 }[b] || 1);
  function runaDom(k, i, czesc) { // dom trafiony albo spalony: część ludzi ginie, reszta szuka dachu
    const g = k.g, r = g.r, p = g.p[i], os = p.os; if (p.l > 0) { const schr = ZAS[2][i].some(j => g.p[j].b === 'schron' && !g.p[j].c); let gin = schr ? 0 : Math.ceil(p.l * czesc * (bon(k, 'leczenie') ? 0.6 : 1)); p.l -= gin; g.licz.zgineli += gin; if (gin) zdarz(k, 'ofiary', i, `Zginęło: ${gin}`); r.schr += przenies(k, i); } else if (os) przeprowadz(k, i);
  }
  const ruina = p => { const t = p.t === 'f' ? '.' : p.t, ew = p.ew; oczysc(p); p.t = t; p.b = 'ruina'; if (ew) p.ew = ew; };
  ROZ[7] = {
    start(k) {
      const g = k.g, l = ludzieW(g); g.kabel = 0; g.kabelWr = 0; for (const w of g.wyj) { w.otw = 0; w.wroci = 0; } g.r = { cele: [], wiatr: rzut(k, 0, 3), kol: [], fale: [], ratusz: 3, start: l, schr: 0, worki: 0, ew: 0, zestrz: 0, glod: 0 }; const wy = g.wyj.filter(x => !naB(x.p)); g.r.fale = lb(k, [[4, 8], [4, 8], [4, 8], [3, 7, 10]]).map((t, i) => ({ t, p: wybierz(k, wy).p, sila: lb(k, L.r7kolumna) + i * 2 })); g.planP = [2]; g.zyw = Math.max(g.zyw, 12); this.celuj(k);
    },
    celuj(k) { const g = k.g, r = g.r, n = Math.floor(lb(k, L.r7pociski) + (g.t + 1) / 4), l = []; r.cele = []; for (let i = 0; i < NA; i++) { const p = g.p[i]; if (p.b && !p.c && !p.og && !['droga', 'ratusz', 'ruina', 'slup', 'zbiornik', 'barykada', 'schron'].includes(p.b)) l.push([i, wagaCelu(p.b)]); } for (let q = 0; q < n && l.length; q++) { const o = r.cele.length && szansa(k, 0.35) ? l.filter(x => odl(x[0], r.cele[r.cele.length - 1]) <= 2) : l, i = zWag(k, o.length ? o : l); l.splice(l.findIndex(x => x[0] === i), 1); r.cele.push(i); } r.worki = 0; r.ew = 0; r.wiatr = szansa(k, 0.5) ? r.wiatr : rzut(k, 0, 3); },
    po(k) {
      const g = k.g, r = g.r, S = stan(k), strzaly = {}, plona = g.p.map((p, i) => i).filter(i => g.p[i].og); r.kolSl = [];
      // pociski: makieta nic nie kosztuje, bateria zestrzeliwuje jeden, worki przyjmują jeden
      for (const i of r.cele) {
        const p = g.p[i]; if (!p.b) { zdarz(k, 'pudlo', i, 'Puste pole'); continue; } if (p.b === 'atrapa') { g.p[i].b = null; zdarz(k, 'pudlo', i, 'Trafiona makieta'); continue; } const b = ZAS[3][i].concat(i).find(j => S.akt[j] && g.p[j].b === 'bateria' && !strzaly[j]); if (b !== undefined) { strzaly[b] = 1; r.zestrz++; zdarz(k, 'zestrzelony', i, 'Zestrzelony', { z: b }); continue; } if (p.wor) { p.wor = 0; zdarz(k, 'worki', i, 'Worki wytrzymały'); continue; }
        zdarz(k, 'wybuch', i, B[p.b].n); if (jestDom(p.b)) runaDom(k, i, 0.5); ruina(p); g.licz.ruiny++; const w = sasiad(i, r.wiatr); if (w >= 0) zapal(k, S, w);
      }
      // ogień: gaszenie, dopalanie, przeskok z wiatrem
      let tomas = bon(k, 'ogien'); for (const i of plona) { const p = g.p[i]; if (!p.og) continue; if (S.aura.straz[i] || tomas-- > 0) { p.og = 0; zdarz(k, 'ugaszony', i, 'Ugaszony'); continue; } p.og--; if (!p.og) { if (jestDom(p.b)) runaDom(k, i, 0.25); ruina(p); g.licz.ruiny++; zdarz(k, 'spalony', i, 'Spłonął'); } const w = sasiad(i, r.wiatr); if (w >= 0) zapal(k, S, w); if (cechy(g).ogien) { const q = wybierz(k, S4[i]); zapal(k, S, q); } }
      // kolumny
      zm(g); for (const f of r.fale.filter(x => x.t === g.t)) { r.kol.push({ p: f.p, sila: f.sila }); zdarz(k, 'kolumna', f.p, 'Kolumna weszła do miasta'); }
      for (const c of r.kol) { const byl = [c.p]; let bud = 3; const tr = drogaKol(k, c.p); for (const j of tr) { const p = g.p[j]; if (p.b === 'ratusz') { r.ratusz--; zdarz(k, 'szturm', j, 'Szturm ratusza'); break; } if (p.b === 'barykada') { p.b = 'droga'; c.sila--; zdarz(k, 'barykada', j, 'Barykada rozebrana'); break; } const koszt = p.b === 'droga' ? 1 : p.b ? 3 : 2; if (bud < koszt) break; bud -= koszt; if (p.b && p.b !== 'droga') { if (jestDom(p.b)) runaDom(k, j, 0.25); if (p.b !== 'ruina') { ruina(p); g.licz.ruiny++; } } c.p = j; byl.push(j); }
        c.sl = byl; for (let i = 0; i < NA; i++) if (S.akt[i]) { const b = g.p[i].b, zas = WOJSKO[b] || POSTER[b] || (b === 'bateria' ? 2 : 0); if (zas && byl.some(j => odl(i, j) <= zas)) c.sila -= WOJSKO[b] ? 2 : 1; } if (byl.some(j => odl(j, g.p.findIndex(p => p.b === 'ratusz')) <= 1)) c.sila--; if (c.sila <= 0) zdarz(k, 'rozbita', c.p, 'Kolumna się rozeszła'); }
      r.kol = r.kol.filter(c => c.sila > 0); g.t++; zm(g); this.celuj(k); g.t--; zm(g);
    },
    cele(k) { const g = k.g, r = g.r, m = Math.ceil(r.start * lb(k, L.r7ludzie)), l = ludzie7(k); return [termin(k), { t: 'Ludzie, których trzeba ocalić', jest: l, cel: m, tekst: `${l}, co najmniej ${m}`, ok: l >= m, p: l / r.start, zle: l < m * 1.1 }, { t: 'Ratusz', jest: r.ratusz, cel: 3, tekst: r.ratusz > 0 ? `${r.ratusz} z 3 pięter` : 'zajęty', ok: r.ratusz > 0, p: r.ratusz / 3, zle: r.ratusz <= 1 }]; },
    sprawdz(k) { const g = k.g, r = g.r; if (r.ratusz <= 0) KG.porazka(k, 'Kolumna weszła do ratusza. Na ścianie zostało miejsce po fladze, jaśniejsze od reszty.'); else if (ludzie7(k) < Math.ceil(r.start * lb(k, L.r7ludzie))) KG.porazka(k, 'Zostało za mało ludzi, żeby nazywać to miastem.'); },
    koniec(k) { const r = k.g.r, u = ludzie7(k) / r.start; KG.wygrana(k, u >= 0.94 ? 3 : u >= 0.84 ? 2 : 1, `Rano nikt nie strzelił. Ocalało ${Math.round(Math.min(1, u) * 100)}% ludzi, zestrzelono ${ile(r.zestrz, 'pocisk', 'pociski', 'pocisków')}. ${k.g.licz.zgineli ? `Zginęło ${ile(k.g.licz.zgineli, 'osoba', 'osoby', 'osób')} z sąsiedztwa. Nazwiska wyryto przy wejściu.` : 'Nikt nie zginął.'}`); }
  };
  const ludzieW = g => g.p.reduce((s, p, i) => s + (jestDom(p.b) && !p.c && (g.B || !naB(i)) ? p.l : 0), 0), sasiad = (i, w) => { const [x, y] = xy(i); return pole(x + [0, 1, 0, -1][w], y + [-1, 0, 1, 0][w], naB(i)); };
  function zapal(k, S, i) { const g = k.g, p = g.p[i]; if (!p || !p.b || p.og || p.c || S.aura.straz[i] || ['droga', 'ruina', 'atrapa', 'schron', 'ratusz', 'slup', 'zbiornik', 'park', 'barykada', 'pomnik', 'prom', 'port'].includes(p.b)) return; p.og = 2; zdarz(k, 'pozar', i, 'Pożar'); }
  function worki(k, i) { const b = tylko(k, 7), g = k.g, p = g.p[i]; if (b) return { ok: false, blad: b }; if (!p.b || p.b === 'droga' || p.wor) return { ok: false, blad: p.wor ? 'Worki już leżą.' : 'Worki kładzie się przy budynku.' }; if (g.r.worki >= 2) return { ok: false, blad: 'Worków starczyło na dwa budynki w tygodniu.' }; if (g.kasa < 1) return { ok: false, blad: 'Za mało pieniędzy.' }; g.kasa--; g.r.worki++; p.wor = 1; zm(g); return { ok: true }; }
  function wiadra(k, i) { const b = tylko(k, 7), g = k.g, p = g.p[i]; if (b) return { ok: false, blad: b }; if (!p.og) return { ok: false, blad: 'Tu się nie pali.' }; if (g.ekip < 1) return { ok: false, blad: 'Wszystkie ekipy są zajęte.' }; g.ekip--; p.og = 0; zm(g); return { ok: true, tekst: 'Pożar ugaszony wiadrami.' }; }
  function ewakuuj(k, i) { const b = tylko(k, 7), g = k.g, p = g.p[i]; if (b) return { ok: false, blad: b }; if (naB(i) || !jestDom(p.b)) return { ok: false, blad: 'Wywozi się mieszkańców domów w mieście.' }; if (p.ew) { p.l = Math.min(p.ew, 12); p.ew = 0; zm(g); return { ok: true, tekst: 'Mieszkańcy wrócili.' }; } if (!p.l) return { ok: false, blad: 'Dom jest pusty.' }; if (promA(g) < 0 && !g.most) return { ok: false, blad: 'Nie ma przystani promowej.' }; if (g.r.ew >= 2) return { ok: false, blad: 'Dwa domy na tydzień, więcej się nie zmieści.' }; g.r.ew++; p.ew = p.l; p.l = 0; zm(g); return { ok: true, tekst: 'Mieszkańcy popłynęli na drugi brzeg.' }; }

  // 8. Miejsce przy stole: dziewięć delegacji, dzierżawy pól, wizyty, trzy projekty uchwały. r: { del: [{ id, W, los, pole, wiz, kol, lob }], rozm, projekt, holt, holtP: [] }
  const PROJ = { panstwo: { n: 'Pełna niepodległość', op: 'najwyżej 3 dzierżawy', gl: 7 }, port: { n: 'Wolny port', op: 'co najmniej 4 dzierżawy', gl: 6 }, unia: { n: 'Unia ze Stolicą', op: 'zgoda Holta: 7', gl: 5 } };
  const MIEJSCA8 = [[{ w: 'gleboko' }, { w: 'wolne' }], [{ w: 'wzgorze' }, { w: 'wolne' }], [{ w: 'wolne' }, { w: 'wylot', r: 3 }], [{ w: 'brzeg2' }], [{ w: 'typ', b: ['park'] }], [{ w: 'typ', b: ['magazyn', 'warsztat', 'targ'] }], [{ w: 'wolne' }, { w: 'ratusz', min: 5 }], [{ w: 'wolne' }, { w: 'morze', r: 1 }]], RELACJE = [{ w: 'dalekood', r: 3 }, { w: 'dalekood', r: 2 }, { w: 'obok', r: 3 }, { w: 'cisza', r: 1 }, { w: 'czysto', r: 2 }, null];
  const zgodneP = (k, d, i) => { const g = k.g, S = stan(k); return !g.p[i].dz && !g.p[i].zaj && !g.p[i].c && !g.wyj.some(w => w.p === i) && !(g.p[i].os && jestDom(g.p[i].b)) && d.W.every(W => war(k, S, i, Object.assign({ kto: d.id }, W))); };
  const dzierzaw = g => g.p.filter(p => p.dz).length, ileB = (g, ...l) => g.p.filter(p => l.includes(p.b) && !p.c).length;
  const ceniOk = (k, c) => { const g = k.g, S = stan(k); return c === 'spokoj' ? ileB(g, 'koszary', 'garnizon', 'bateria') <= 1 : c === 'sila' ? ileB(g, 'koszary', 'garnizon', 'bateria') >= 3 : c === 'ludzie' ? S.sr >= 7 : c === 'handel' ? ileB(g, 'warsztat', 'targ', 'hala', 'port', 'bank', 'fabryka', 'tkalnia', 'przetwornia', 'stocznia') >= 7 : g.licz.dowody >= 8 || g.licz.miejsca.archiwum === 'czytelnia'; };
  function poparcie(k, d) {
    const g = k.g, S = stan(k), w = [['Na początek', 2 + d.los]], a = (n, v) => { if (v) w.push([n, v]); }, c = K[d.id].ceni; a('Ma u nas ambasadę', g.licz.uznania.includes(d.id) ? 2 : 0); a(`Ceni: ${CENI[c].n}`, ceniOk(k, c) ? 2 : -1); a('Dzierżawa', d.pole >= 0 ? 3 + bon(k, 'ugoda') : 0); a('Wizyta w mieście', d.wiz); a('Kolacje', d.kol); a('Pisma pani Haliny', d.los === 0 ? bon(k, 'glos') : 0); a('Uniwersytet', S.akt.some((x, i) => x && g.p[i].b === 'uniwersytet') ? 1 : 0);
    a('Głosy ze strachu na drugim brzegu', g.licz.strach ? -1 : 0); a('Niezadowolone miasto', S.sr < 5.5 ? -1 : 0); a('Namowy Stolicy', -d.lob); return { v: w.reduce((s, x) => s + x[1], 0), w };
  }
  const zaNami = k => k.g.r.del.filter(d => poparcie(k, d).v >= 6).length, holtZa = k => { const g = k.g; return Math.max(0, 1 + g.r.holt + 3 * g.r.holtP.length + (ileB(g, 'bateria', 'koszary') === 0 ? 1 : 0) + (g.licz.strach ? 0 : 1)); };
  const projektOk = k => { const g = k.g, r = g.r, n = dzierzaw(g); return r.projekt === 'panstwo' ? n <= 3 : r.projekt === 'port' ? n >= 4 : holtZa(k) >= 7; }, progG = k => PROJ[k.g.r.projekt].gl + (k.poz === 'latwy' ? -1 : 0);
  const rozmow = k => 2 + (stan(k).akt.some((x, i) => x && k.g.p[i].b === 'palac') ? 1 : 0);
  ROZ[8] = {
    start(k) {
      const g = k.g, r7 = g.r; g.kabel = g.rura = 1; for (const w of g.wyj) { w.otw = 1; w.wroci = 0; } let zost = r7 && r7.schr ? r7.schr : 0; for (const p of g.p) { if (p.ew) { if (jestDom(p.b)) p.l = p.ew; else zost += p.ew; delete p.ew; } p.wor = 0; p.og = 0; p.zaj = 0; if (p.b === 'atrapa') p.b = null; if (p.b === 'barykada') p.b = 'droga'; } for (const p of g.p) if (jestDom(p.b) && !p.c && zost > 0) { const m = Math.min(zost, B[p.b].mie - p.l); if (m > 0) { p.l += m; zost -= m; } }
      const u = g.licz.uznania.slice(0, 6), inne = tasuj(k, Object.keys(K).filter(x => !g.licz.uznania.includes(x))), ids = u.concat(inne).slice(0, 9); g.r = { del: [], rozm: 0, projekt: 'panstwo', holt: 0, holtP: [], glod: 0 }; if (g.licz.miejsca.archiwum === 'czytelnia') g.licz.dowody += 3; zm(g);
      for (const id of tasuj(k, ids)) { const d = { id, W: [], los: rzut(k, 0, 1), pole: -1, wiz: 0, kol: 0, lob: 0 }; for (let p = 0; p < 30; p++) { const rel = wybierz(k, RELACJE); d.W = wybierz(k, MIEJSCA8).concat(rel ? [rel] : []); const t = Object.assign({}, d, { W: d.W.filter(x => x.w !== 'obok') }); if (g.p.some((q, i) => zgodneP(k, t, i))) break; if (p === 29) d.W = [{ w: 'wolne' }]; } g.r.del.push(d); } g.planP = [1, 4];
    },
    po(k) { const g = k.g, r = g.r; r.rozm = 0; const nam = lb(k, L.r8holt), ileN = Math.floor(nam) + (szansa(k, nam % 1) ? 1 : 0); if (holtZa(k) < 7) for (let q = 0; q < ileN; q++) { const l = r.del.map(d => [d, poparcie(k, d).v]).filter(x => x[1] >= 3).map(([d, v]) => [d, v === 6 || v === 7 ? 4 : v > 7 ? 1 : 2]); if (l.length) { const d = zWag(k, l); d.lob++; zdarz(k, 'namowy', -1, `Stolica namawia: ${K[d.id].n}`, { kraj: d.id }); zm(g); } } },
    cele(k) { const g = k.g, r = g.r, z = zaNami(k), p = progG(k), n = dzierzaw(g); return [cel(`Delegacje za projektem „${PROJ[r.projekt].n}”`, z, p), r.projekt === 'panstwo' ? { t: 'Dzierżawy, najwyżej 3', jest: n, cel: 3, tekst: String(n), ok: n <= 3, p: 1, zle: n > 3 } : r.projekt === 'port' ? cel('Dzierżawy', n, 4) : cel('Zgoda komisarza Holta', holtZa(k), 7), Object.assign(termin(k), { t: 'Do głosowania' })]; },
    sprawdz() {}, koniec(k) { glosowanie(k); }
  };
  const delg = (k, id) => k.g.r.del && k.g.r.del.find(d => d.id === id), rozmowa = k => (k.g.r.rozm >= rozmow(k) ? 'W tym tygodniu nie ma już wolnych miejsc przy stole.' : null);
  function dzierzawa(k, id, i) {
    const b = tylko(k, 8) || rozmowa(k), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; const p = g.p[i]; if (!p) return { ok: false, blad: 'Nie ma takiego pola.' };
    if (id === 'HOLT') { if (r.holtP.length >= 2) return { ok: false, blad: 'Komisarz ma już dwa pola i nie wie, co z nimi zrobić.' }; if (!poleHolta(k, i)) return { ok: false, blad: 'Komisarz chce portu, przystani albo pola przy drodze wylotowej.' }; if (jestDom(p.b)) przenies(k, i); p.dz = 'HOLT'; p.l = 0; r.holtP.push(i); r.rozm++; zm(g); return { ok: true, tekst: 'Holt podpisał i zapytał, czy może tam postawić ławkę.' }; }
    const d = delg(k, id); if (!d) return { ok: false, blad: 'Tej delegacji nie ma przy stole.' }; if (d.pole >= 0) return { ok: false, blad: 'Ta delegacja ma już swoje pole.' }; if (!zgodneP(k, d, i)) return { ok: false, blad: `Potrzebne: ${d.W.map(opisW).join('; ')}.` }; if (jestDom(p.b)) przenies(k, i); p.dz = id; d.pole = i; r.rozm++; zm(g); return { ok: true, tekst: `${K[id].n} dostaje pole w dzierżawę. Poparcie +${3 + bon(k, 'ugoda')}, dochód +2.` };
  }
  const poleHolta = (k, i) => { const g = k.g, p = g.p[i]; return !p.dz && !p.c && !naB(i) && (['port', 'przystan', 'stocznia'].includes(p.b) || (lad(p.t) && !p.b && g.wyj.some(w => odl(w.p, i) <= 1))); };
  function zerwij(k, i) { const b = tylko(k, 8) || rozmowa(k), g = k.g, p = g.p[i]; if (b) return { ok: false, blad: b }; if (!p || !p.dz) return { ok: false, blad: 'To pole nie jest wydzierżawione.' }; if (p.dz === 'HOLT') { g.r.holtP = g.r.holtP.filter(x => x !== i); g.r.holt--; } else { const d = delg(k, p.dz); d.pole = -1; d.lob++; } delete p.dz; g.r.rozm++; zm(g); return { ok: true, tekst: 'Umowa zerwana, pole wraca do miasta.' }; }
  function kolacja(k, id) { const b = tylko(k, 8) || rozmowa(k), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (g.kasa < 4) return { ok: false, blad: 'Kolacja kosztuje 4.' }; if (id === 'HOLT') { if (r.holt >= 3) return { ok: false, blad: 'Komisarz jest najedzony.' }; r.holt++; } else { const d = delg(k, id); if (!d) return { ok: false, blad: 'Tej delegacji nie ma przy stole.' }; if (d.kol >= 3) return { ok: false, blad: 'Trzy kolacje wystarczą każdemu.' }; d.kol++; } g.kasa -= 4; r.rozm++; zm(g); return { ok: true, tekst: 'Poparcie +1.' }; }
  function oprowadz(k, id, tr) { const b = tylko(k, 8) || rozmowa(k), g = k.g; if (b) return { ok: false, blad: b }; const d = delg(k, id), R = g.p.findIndex(p => p.b === 'ratusz'); if (!d) return { ok: false, blad: 'Tej delegacji nie ma przy stole.' }; if (d.wiz) return { ok: false, blad: 'Ta delegacja już zwiedzała.' }; const bl = dobraTrasa(k, R, tr); if (bl) return { ok: false, blad: bl }; const o = ocenTrase(k, R, id, tr), v = o.suma >= o.prog + 2 ? 2 : o.suma >= o.prog - 2 ? 1 : 0; if (!v) return { ok: false, blad: `Ocena trasy ${o.suma}, potrzeba co najmniej ${o.prog - 2}.` }; d.wiz = v; g.r.rozm++; zm(g); return { ok: true, ocena: o, tekst: `Poparcie +${v}.` }; }
  function projekt(k, id) { const b = tylko(k, 8); if (b) return { ok: false, blad: b }; if (!PROJ[id]) return { ok: false, blad: 'Nie ma takiego projektu.' }; k.g.r.projekt = id; zm(k.g); return { ok: true }; }
  function glosowanie(k) {
    const b = tylko(k, 8), g = k.g, r = g.r; if (b) return { ok: false, blad: b }; if (g.t < 5) return { ok: false, blad: 'Sala będzie wolna od 5. tygodnia.' }; const z = zaNami(k), p = progG(k), l = g.licz; l.projekt = r.projekt; l.glosy = z; l.dzierzaw = dzierzaw(g); l.wojsko = ileB(g, 'koszary', 'garnizon', 'bateria'); l.nastroj = Math.round(stan(k).sr * 10) / 10; l.ludzie = stan(k).ludzie;
    if (!projektOk(k)) KG.porazka(k, `Projekt „${PROJ[r.projekt].n}” spadł z porządku obrad. Warunek: ${PROJ[r.projekt].op}.`); else if (z < p) KG.porazka(k, `Za: ${z}, potrzeba ${p}. Sekretarz zebrał kartki i odruchowo poprosił o dowody osobiste.`); else KG.wygrana(k, 1 + (z >= p + 1 ? 1 : 0) + (z >= p + 1 && g.t - 1 <= g.limit * 0.85 && l.nastroj >= 6.5 ? 1 : 0), `Za: ${z} z ${r.del.length}. Przeciw było krzesło, które się przewróciło.`); return { ok: true, glosy: z };
  }

  // ---- Zakończenie ---------------------------------------------------------------------------------------------------------------------------------------------------------
  function zakonczenie(k) { const l = k.g.licz; return l.projekt === 'unia' ? 'unia' : l.projekt === 'port' ? 'port' : l.wojsko >= 4 || l.strach ? 'twierdza' : 'panstwo'; }
  function epilog(k) {
    const g = k.g, l = g.licz, m = M[g.m], z = zakonczenie(k), s = [], os = Object.keys(g.os).filter(id => g.os[id].przy > 0).sort((a, b) => g.os[b].przy - g.os[a].przy).slice(0, 3), zle = Object.keys(g.os).filter(id => g.os[id].przy < 0).slice(0, 1);
    s.push({ panstwo: `${m.n} jest państwem bez gwiazdki i bez przypisu. Żołnierzy ma tylu, ilu mieści się w jednym tramwaju, i zwykle właśnie tam ich widać.`, twierdza: `${m.n} jest państwem. Sąsiedzi mówią o nim z szacunkiem i półgłosem. Baterie na wzgórzach są czyste, a dzieci uczą się rysować je z pamięci.`, port: `${m.n} jest wolnym portem. ${ile(l.dzierzaw, 'pole należy', 'pola należą', 'pól należy')} do kogoś innego, na każdym powiewa inna flaga, a kelnerzy znają powitanie w dziewięciu językach.`, unia: `${m.n} i Stolica podpisały unię. Są dwa parlamenty, dwa hymny i jeden rozkład jazdy. Komisarz Holt został, wynajmuje pokój z widokiem na park.` }[z]);
    if (l.uznania.length) s.push(`Pierwsze ambasady: ${l.uznania.slice(0, 5).map(x => K[x].n).join(', ')}.`); if (l.nazwaB) s.push(l.strach ? `Miasteczko ${l.nazwaB} przyłączono, ale w rocznicę referendum zamyka się tam okiennice.` : l.most ? `Miasteczko ${l.nazwaB} jest dziś dzielnicą, do której chodzi się mostem na lody.` : `Do miasteczka ${l.nazwaB} dalej pływa prom, a przeciwnicy mostu wygrali trzy zebrania.`);
    const mi = l.miejsca, op = { muzeum: 'w forcie jest muzeum', garnizon: 'w forcie stoi garnizon', swiatlo: 'latarnia świeci', radio: 'latarnia nadaje muzykę i ceny ryb', czytelnia: 'w archiwum każdy może przeczytać swoją teczkę', areszt: 'archiwum ma kraty i nadal nie odpowiada na pytania', hala: 'na dworcu handluje się serem', skladnica: 'na dworcu leżą zapasy na następną zimę' }, mo = Object.keys(mi).map(x => op[mi[x]]).filter(Boolean); if (mo.length) { const t = mo.join(', '); s.push(t[0].toUpperCase() + t.slice(1) + '.'); }
    if (os.length) s.push(`${os.map(id => `${O[id].n}, ${O[id].z}`).join('; ')}: o tych osobach miasto pamięta najlepiej, bo i one o nim pamiętały.`); if (zle.length) s.push(`${O[zle[0]].n} nadal nie mówi ratuszowi „dzień dobry”.`);
    if (l.zgineli) s.push(`Przy wejściu do ratusza wyryto ${ile(l.zgineli, 'nazwisko', 'nazwiska', 'nazwisk')}.`); else s.push('Tablica na nazwiska poległych jest pusta. Zostawiono ją pustą celowo.'); if (l.glod) s.push(`Pamięta się też ${ile(l.glod, 'głodny tydzień', 'głodne tygodnie', 'głodnych tygodni')}: w każdym domu jest dodatkowa puszka.`);
    s.push(`Ludzi jest ${l.ludzie || ludzieW(g)}, drzwi wejściowych mniej, a deklaracja z herbacianą plamą wisi w ramie. Przecinek w zdaniu trzecim jest na miejscu.`); return s.join(' ');
  }

  // ============================================================================  PARTIA  ============================================================================
  function wczytajMape(k, w, od, szer, odbij) { const g = k.g; w.forEach((r, y) => { const l = [...r]; if (odbij) l.reverse(); l.forEach((z, x) => { const i = od + y * szer + x, p = { t: '.', b: null, l: 0, c: 0, n: 0 }; if ('.~-^f#Vo'.includes(z)) p.t = z; else if (z === '+') p.b = 'droga'; else if (z === '=') { p.t = 'o'; p.b = 'droga'; } else if (z === 'X') { p.b = 'droga'; g.wyj.push({ p: i, otw: 1, wroci: 0 }); } else p.b = ZNAKI[z]; g.p[i] = p; }); }); }
  function nowa(k) {
    const g = k.g = { m: k.wybor || 'GDA', t: 1, limit: 1, T: 0, kasa: lb(k, L.kasa), zyw: 8, pal: 0, racje: 0, p: Array.from({ length: N }, () => ({ t: '~', b: null, l: 0, c: 0, n: 0 })), wyj: [], kabel: 1, rura: 1, os: {}, listy: [], zap: [], nast: [], planP: [], kap: null, kapZa: 5, ekip: L.ekipy, ulic: L.ulice, B: 0, most: 0, zd: [], wer: 1, r: {},
      licz: { uznania: [], miejsca: {}, glod: 0, budowy: 0, zburzoneDomy: 0, prosby: 0, zawody: 0, kamienice: 0, szczyt: 0, dowody: 0, odzyskane: 0, kontrakty: 0, most: 0, refer: 0, strach: 0, zgineli: 0, ruiny: 0 } };
    wczytajMape(k, M[g.m].p, 0, SZ, szansa(k, 0.5)); g.anons = rzut(k, 0, 29);
    for (let i = 0; i < NA; i++) { const p = g.p[i]; if (p.t === '.' && !p.b && szansa(k, 0.07)) p.t = 'f'; else if (p.t === 'f' && szansa(k, 0.25)) p.t = '.'; if (p.b === 'dom') p.l = 4; }
    const ug = tasuj(k, g.p.map((p, i) => i).filter(i => i < NA && g.p[i].t === '.' && !g.p[i].b && S4[i].some(j => g.p[j].b === 'droga'))); for (const i of ug.slice(0, 2)) g.p[i].b = 'ruina';
    const d = tasuj(k, g.p.map((p, i) => i).filter(i => g.p[i].b === 'dom')), l1 = tasuj(k, Object.keys(O).filter(id => O[id].pros[0].od === 1)), l2 = tasuj(k, Object.keys(O).filter(id => O[id].pros[0].od > 1)), kto = l1.slice(0, 5).concat(l2.slice(0, 1)); d.forEach((i, n) => { if (kto[n]) { g.os[kto[n]] = { d: i, przy: 0, pro: null, bylo: [] }; g.p[i].os = kto[n]; } }); zm(g);
  }
  function zacznij(k) {
    const g = k.g, nr = k.nr; g.t = 1; g.limit = lb(k, L.limit[nr]); g.zap = []; g.nast = []; g.racje = 0; g.ekip = L.ekipy; g.ulic = L.ulice; g.kap = null; g.kapZa = rzut(k, 3, 6); g.zd = []; g.portZ = 0; g.ruch = null; g.listy = g.listy.filter(l => l.typ === 'prosba' && g.os[l.os] && g.os[l.os].pro).slice(0, 4);
    for (const p of g.p) { p.smi = 0; if (nr !== 8) { p.og = 0; p.zaj = 0; } delete p.gl; if (nr === 6 || nr === 7) delete p.nm; }
    if (nr > 1) {
      g.kasa = ogr(g.kasa, lb(k, L.kasaMin), lb(k, L.kasaMax)); g.zyw = Math.max(g.zyw, 6); const min = 20 + nr * 4; let br = min - ludzieW(g); if (br > 0) { for (const p of g.p) if (br > 0 && jestDom(p.b) && !p.c) { const d = Math.min(br, B[p.b].mie - p.l); if (d > 0) { p.l += d; br -= d; } } g.kasa += 8; list(k, 'Biuro meldunkowe', 'Wróciła część tych, którzy wyjechali. Przywieźli 8 do kasy i opowieści, że gdzie indziej jest dokładnie tak samo, tylko drożej.', { typ: 'wiesc' }); }
    }
    zm(g); list(k, HOLT, LISTY[nr][0], { typ: 'holt' }); ROZ[nr].start(k); zm(g); g.licz.szczyt = Math.max(g.licz.szczyt, stan(k).ludzie);
  }
  function kontrola(k) {
    const g = k.g; if (g.p.length !== N) return 'zła liczba pól'; if (g.p.filter(p => p.b === 'ratusz').length !== 1) return 'ratusz zniknął'; for (let i = 0; i < N; i++) { const p = g.p[i]; if (p.b && !B[p.b]) return `nieznany budynek ${p.b}`; if (p.l < 0) return 'ujemna liczba ludzi'; if (p.b && !jestDom(p.b) && p.l) return `ludzie mieszkają w: ${p.b}`; if (jestDom(p.b) && p.l > 12) return `tłok w domu: ${p.l}`; if (p.os && (!g.os[p.os] || g.os[p.os].d !== i)) return 'mieszkaniec zgubił dom'; }
    if (g.zyw < 0) return 'ujemny zapas'; if (g.t > g.limit + 1) return 'rozdział trwa za długo'; if (g.ekip < 0 || g.ulic < 0) return 'za dużo budów'; return null;
  }

  // ============================================================================  BOT (testy trudności)  ============================================================================
  const wolnePola = k => { const g = k.g, S = stan(k), l = []; for (let i = 0; i < NA; i++) if (lad(g.p[i].t) && !g.p[i].b && S4[i].some(j => S.dr[j] < 99)) l.push(i); return l; };
  function strata(k, i) { const g = k.g, S = stan(k), p = g.p[i]; if (!p.b) return 0; if (p.d) return 9; switch (p.b) { case 'ruina': return 0.6; case 'warsztat': return budynki(g, 'warsztat') > 3 && S.wolne < 6 ? 1.2 : 4; case 'wiatrak': return S.pradZ[0] - moc(k, i, 'wiatrak') >= 2 ? 1 : 9; case 'ogrod': return S.zywP - porcje(k, i, 'ogrod') >= S.zjada + 1 ? 1 : 9; case 'magazyn': return k.nr === 4 ? 9 : 2; case 'studnia': return 5; case 'park': return 4; case 'przetwornia': case 'tkalnia': case 'fabryka': case 'bank': return k.nr === 4 ? 9 : 2; case 'posterunek': return k.nr === 5 ? 9 : 1.5; case 'swietlica': return 2; case 'schron': case 'bateria': case 'koszary': case 'straz': return k.nr === 7 ? 9 : 1.5; } return 9; }
  function najlepsze(k, typ, x = {}) { let n = null; const od = x.B ? NA : 0, dk = x.B ? N : NA; for (let i = od; i < dk; i++) { if (x.filtr && !x.filtr(i)) continue; const st = B[typ].dach || B[typ].spec ? 0 : i >= NA ? (k.g.p[i].b ? 9 : 0) : strata(k, i); if (st >= 9 || nieMozna(k, typ, i, true)) continue; const v = podglad(k, typ, i, x.W).v - st * 0.6 + (x.doda ? x.doda(i) : 0) - (cena(k, typ, i) - B[typ].k) * 0.3 - (k.g.p[i].t === 'f' ? 0.4 : 0); if (!n || v > n.v) n = { i, v, c: cena(k, typ, i) }; } return n; }
  function potrzeby(k, x = {}) {
    const g = k.g, S = stan(k), l = [], bud = { zyw: 0, prad: 0, etaty: 0, pob: 0, mie: 0, typ: {} }, add = (typ, v, n) => { if (n && v > 0) l.push({ typ, v, i: n.i, c: n.c, n: n.v }); }; const m = x.mnoz || {}, w = t => (m[t] === undefined ? 1 : m[t]);
    for (let i = 0; i < NA; i++) { const p = g.p[i]; if (p.c) { bud.typ[p.b] = (bud.typ[p.b] || 0) + 1; bud.zyw += porcje(k, i, p.b); bud.etaty += B[p.b].prac || 0; bud.pob += B[p.b].prad || 0; if (p.b === 'wiatrak') bud.prad += moc(k, i, p.b); if (p.b === 'agregat') bud.prad += 10; } if (p.dc) { if (p.d === 'panele') bud.prad += moc(k, i, p.d); else bud.zyw += porcje(k, i, p.d); } if (jestDom(p.b)) bud.mie += B[p.b].mie - p.l; }
    const luka = Math.ceil((S.ludzie + (k.nr === 2 ? 8 : Math.min(bud.mie, 8))) / L.najada) + (x.zapasZ || 0) - S.zywP - bud.zyw, praz = S.pradZ[0] + bud.prad - bud.pob, rece = S.wolne - bud.etaty + (S.etaty - (S.praca - S.wolne) > 6 ? -3 : 0), ma0 = t => wolnoDzial(k, t);
    if (luka > 0 && rece > -4) for (const t of ['ogrod', 'przystan', 'farma', 'szklarnia']) if (ma0(t)) { const n = najlepsze(k, t); if (n) add(t, w('zyw') * 13 * Math.min(luka + 1, n.v) / n.c, n); }
    if (praz < 3) for (const t of ['wiatrak', 'panele', 'agregat']) if (ma0(t)) { const n = najlepsze(k, t); if (n) add(t, w('prad') * (praz < 0 ? 16 : 7) * Math.min(6, n.v) / (n.c + (t === 'agregat' ? 8 : 0)), n); }
    for (const t of ['studnia', 'pompownia']) if (ma0(t) && !bud.typ[t]) { const n = najlepsze(k, t); if (n && n.v >= 1) add(t, w('woda') * 9 * n.v / (n.c + (t === 'pompownia' ? 2 : 0)), n); }
    if (rece > 2 && praz > 0 && budynki(g, 'warsztat') < 14) { const n = najlepsze(k, 'warsztat'); if (n) add('warsztat', w('praca') * 1.6 * Math.min(rece, 6) * (S.bez > 0.25 ? 1.8 : 1), n); }
    if (praz > 0) for (const t of ['targ', 'szkola', 'szpital', 'teatr']) if (ma0(t) && !bud.typ[t] && rece > (t === 'targ' ? -3 : -1)) { const n = najlepsze(k, t); if (n && n.v >= 2) add(t, w('uslugi') * 7 * n.v / n.c, n); }
    { const n = najlepsze(k, 'park'); if (n && n.v >= 2) add('park', w('uslugi') * 3.6 * n.v / n.c, n); }
    if (luka <= 1 && praz > 0 && (x.wzrost >= 2 || rece < 5 + (x.wzrost || 0) * 3) && S.sr >= 5 && !(x.wzrost === 0)) { const n = najlepsze(k, 'dom'); if (n && n.v >= 6) add('dom', (x.wzrost || 1) * (n.v - 3), n); }
    for (const id in g.os) { const q = prosba(g, id), o = g.os[id]; if (!q || o.d < 0 || war(k, S, o.d, q.W)) continue; const W = q.W; if (W.w === 'blisko') { let b = null; for (const t of W.b) if (wolnoDzial(k, t) && t !== 'pompownia' && !bud.typ[t]) { const n = najlepsze(k, t, { filtr: j => j === o.d ? B[t].dach : ZAS[W.r][o.d].includes(j) }); if (n && (!b || n.c < b.c)) b = Object.assign({ typ: t }, n); } if (b) add(b.typ, w('prosby') * 60 / (b.c + 3), b); } if (W.w === 'jest') { const n = najlepsze(k, W.b[0]); if (n) add(W.b[0], w('prosby') * 6, n); } if (W.w === 'domy') { const n = najlepsze(k, 'dom', { filtr: j => ZAS[W.r][o.d].includes(j) }); if (n) add('dom', 5, n); } }
    return l;
  }
  function botDroga(k, prog = 7) { const g = k.g; for (let q = 0; q < 3 && g.ulic > 0 && g.kasa > 6 && wolnePola(k).length < prog; q++) { const n = najlepsze(k, 'droga', { doda: i => ZAS[2][i].filter(j => lad(g.p[j].t) && !g.p[j].b).length * 0.12 }); if (!n || n.v < 0.8) break; postaw(k, 'droga', n.i); } }
  function botPorzadki(k) { const g = k.g; for (let i = 0; i < NA; i++) if (g.p[i].smi && g.kasa > 5) sprzatnij(k, i); if (wolnePola(k).length < 6) for (let i = 0; i < NA; i++) if (g.p[i].b === 'ruina' && g.kasa > 6) zburz(k, i); }
  function botBuduj(k, x = {}) {
    const g = k.g, rez = x.rezerwa === undefined ? 3 : x.rezerwa; if (g.kasa > 60 && !x.prog) x.prog = 1.2; botPorzadki(k); botDroga(k, x.pola);
    for (let q = 0; q < 4 && g.ekip > 0; q++) { const l = potrzeby(k, x).filter(y => y.v >= (x.prog || 2.2)).sort((a, b) => b.v - a.v); let zrob = false; for (const y of l.slice(0, 3)) { if (g.kasa - y.c >= rez || !q && g.kasa > 40) { zrob = postaw(k, y.typ, y.i).ok; break; } if (y.v > 6) break; } if (!zrob) break; }
  }
  // najlepsza trasa zwiedzania: przegląd wiązkowy po ulicach
  function szukajTrasy(k, celP, kraj, szer = 24) {
    const S = stan(k), g = k.g, d = {}, kol = S4[celP].filter(j => S.dr[j] < 99 && g.p[j].b === 'droga'); for (const j of kol) d[j] = 1; for (let q = 0; q < kol.length; q++) for (const j of S4[kol[q]]) if (d[j] === undefined && S.dr[j] < 99 && g.p[j].b === 'droga') { d[j] = d[kol[q]] + 1; kol.push(j); }
    let st = wejscia(k).filter(i => d[i] && d[i] <= L.r3trasa).map(i => ({ tr: [i], s: 0 })), naj = null; for (let n = 1; n <= L.r3trasa && st.length; n++) { for (const x of st) { x.s = ocenTrase(k, celP, kraj, x.tr).suma; if (d[x.tr[n - 1]] === 1 && (!naj || x.s > naj.s)) naj = x; } st.sort((a, b) => b.s - a.s); st = st.slice(0, szer).flatMap(x => S4[x.tr[n - 1]].filter(j => d[j] && d[j] <= L.r3trasa - n && !x.tr.includes(j)).map(j => ({ tr: x.tr.concat(j), s: x.s }))); } return naj;
  }
  // spełnianie warunku przestrzennego: ile to kosztuje (0 = spełniony, 9 = nie da się) i jeden krok w jego stronę
  const ROZBIERALNE = ['warsztat', 'ruina', 'wiatrak', 'ogrod', 'magazyn', 'studnia'], typyW = W => (W.w === 'zielen' ? ['park'] : W.w === 'domy' ? ['dom'] : W.w === 'blisko' ? W.b : []);
  function trud(k, i, W) { const g = k.g, S = stan(k); if (war(k, S, i, W)) return 0; const Z = W.r ? ZAS[W.r][i] : []; if (W.w === 'cisza' || W.w === 'czysto') { const l = Z.filter(j => B[g.p[j].b] && B[g.p[j].b][W.w === 'cisza' ? 'hal' : 'br']); return l.every(j => ROZBIERALNE.includes(g.p[j].b)) ? l.length * 0.8 : 9; } const t = typyW(W).filter(b => wolnoDzial(k, b) && b !== 'dom' || W.w === 'domy' && b === 'dom'); if (!t.length) return 9; const br = (W.n || 1) - (W.w === 'domy' ? Z.filter(j => jestDom(g.p[j].b)).length : 0), wol = Z.filter(j => strata(k, j) < 4 && t.some(b => !nieMozna(k, b, j, true))).length, roz = Z.filter(j => ROZBIERALNE.includes(g.p[j].b) && S.dost[j] < 99).length; return wol >= br ? 1 + br * 0.4 : wol + roz >= br ? 2 + br * 0.5 : 9; }
  function spelnij(k, i, W) {
    const g = k.g, Z = ZAS[W.r || 1][i]; if (war(k, stan(k), i, W)) return; if (W.w === 'cisza' || W.w === 'czysto') { for (const j of Z) if (g.p[j].b !== 'ruina' && ROZBIERALNE.includes(g.p[j].b) && (W.w === 'cisza' ? B[g.p[j].b].hal : B[g.p[j].b].br)) zburz(k, j); return; }
    if (g.ekip < 1) return; let b = null; for (const t of typyW(W)) if (wolnoDzial(k, t) && !Z.some(j => g.p[j].b === t && g.p[j].c)) { const q = najlepsze(k, t, { filtr: j => Z.includes(j) }); if (q && (!b || q.c < b.c)) b = Object.assign({ t }, q); } if (b) { postaw(k, b.t, b.i); return; } const j = Z.find(q => ROZBIERALNE.includes(g.p[q].b) && !g.p[q].nowy && stan(k).dost[q] < 99); if (j !== undefined && !Z.some(q => g.p[q].c)) zburz(k, j);
  }
  // ambasady: miejsce ocenia się po warunkach i po najlepszej trasie, jaka do niego prowadzi
  function botAmbasady(k) {
    const g = k.g, r = g.r, prog = lb(k, L.r3prog), cel3 = lb(k, L.r3cel), stoi = () => r.gosc.filter(id => poleAmb(g, id) >= 0), nieuz = () => stoi().filter(id => !g.licz.uznania.includes(id)); const trasy = {}, tr = i => (trasy[i] === undefined ? (trasy[i] = (szukajTrasy(k, i, null, 6) || { s: -9 }).s) : trasy[i]);
    const osiag = (id, i) => K[id].W.reduce((s, W) => s + 1 - trud(k, i, W) * 0.5, 0);
    if (g.t > 4) for (const id of nieuz()) { const i = poleAmb(g, id); if (!g.p[i].c && (osiag(id, i) < -1 || (g.T - g.p[i].odT >= 4 && g.limit - g.t > 2))) { zburz(k, i); r.zle = (r.zle || []).concat(id).slice(-2); } }
    while (g.ekip > 0 && nieuz().length < 3 && g.licz.uznania.length + nieuz().length < cel3 + 1) { let n = null; for (const id of r.gosc) if (poleAmb(g, id) < 0 && !(r.zle || []).includes(id)) for (let i = 0; i < NA; i++) if (strata(k, i) < 9 && !nieMozna(k, 'ambasada', i)) { let v = osiag(id, i) * 2 - strata(k, i) * 0.4 - cena(k, 'ambasada', i) * 0.1; const rw = r.rywal[id], j = rw ? poleAmb(g, rw) : -1; if (j >= 0 && odl(i, j) <= 3) v -= 9; if (v > 0) v += Math.min(prog + 1, tr(i)) * 0.7; if (!n || v > n.v) n = { id, i, v }; } if (!n || n.v < 0) { r.zle = []; break; } if (!postaw(k, 'ambasada', n.i, n.id).ok) break; }
    for (const id of nieuz()) { const i = poleAmb(g, id); for (const W of K[id].W) spelnij(k, i, W); }
    let kand = []; for (const id of nieuz()) { const i = poleAmb(g, id); if (g.p[i].c || r.prz[id] > 0 || !warunkiAmb(k, id, i).every(x => x.ok)) continue; const t = szukajTrasy(k, i, id); if (t) kand.push({ id, i, t }); } kand.sort((x, y) => y.t.s - x.t.s); if (!kand.length) return; const n = kand[0]; if (n.t.s >= prog) { wizyta(k, n.id, n.t.tr); return; }
    // upiększanie trasy: nowe miejsca dla gości i mniej warsztatów przy drodze
    for (let q = 0; q < 2 && g.ekip > 0; q++) { const ile = {}; for (const u of n.t.tr) for (const j of S4[u]) if (g.p[j].b) (ile[g.p[j].b] = ile[g.p[j].b] || new Set()).add(j); let b = null; for (const t of ['pomnik', 'park', 'teatr']) { if ((ile[t] ? ile[t].size : 0) >= 2) continue; for (const u of n.t.tr) for (const j of S4[u]) if (strata(k, j) < 4 && !nieMozna(k, t, j) && (!b || PKT[t] / cena(k, t, j) > b.v)) b = { t, j, v: PKT[t] / cena(k, t, j) }; } if (b) { postaw(k, b.t, b.j); continue; } const w = n.t.tr.flatMap(u => S4[u]).find(j => ['warsztat', 'ruina', 'wiatrak'].includes(g.p[j].b) && !g.p[j].nowy); if (w === undefined || !zburz(k, w).ok) break; }
  }
  const BOT = {
    1(k) { botBuduj(k, { wzrost: 1.5, zapasZ: 1 }); },
    2(k) {
      const g = k.g, r = g.r, ka = g.kabel, ru = g.rura; g.kabel = 0; g.rura = 0; zm(g); let miejsc = -r.gosci; for (const p of g.p) if (jestDom(p.b)) miejsc += B[p.b].mie - p.l; botBuduj(k, { wzrost: miejsc < lb(k, L.r2ucieka) && g.t < g.limit - 1 ? 2.5 : 0, zapasZ: 1, mnoz: { prad: 1.6, woda: 2, praca: 0.3, uslugi: 0.4, prosby: 0.6 }, rezerwa: 1 }); g.kabel = ka; g.rura = ru; zm(g); const S = stan(k), braki = S.zjada - S.zywP; if (g.racje && g.zyw > braki * 2 + 6) racje(k); else if (!g.racje && g.zyw < braki * 1 && braki > 6) racje(k);
      const agr = budynki(g, 'agregat'), kol = r.kuter >= 0 ? [r.kuter] : []; for (const t of [0, 1, 2, 3].sort((a, b) => r.ruch[a] - r.ruch[b])) if (!kol.includes(t)) kol.push(t); if (r.znany >= 0) { kol.splice(kol.indexOf(r.znany), 1); kol.push(r.znany); }
      for (const l of r.lodzie) l.tor = 9; let pal = g.pal, zyw = g.zyw; r.lodzie.forEach((l, n) => { let co = 'mat'; if (zyw < braki * 3 + 4) { co = 'zyw'; zyw += 6; } else if (agr && pal < agr * 3) { co = 'pal'; pal += 4; } lodz(k, n, co, kol[Math.floor(n / 2)]); });
    },
    3(k) { botPorzadki(k); botDroga(k); botAmbasady(k); if (!k.wynik) botBuduj(k, { wzrost: 0.6, rezerwa: 9, mnoz: { uslugi: 1.4, praca: 0.5 } }); },
    4(k) {
      const g = k.g, r = g.r, pr = produkcja(k); for (const c of r.kontrakty.slice()) zaladuj(k, c.nr); const zaj = { kon: 0, tka: 0, mas: 0, sta: 0 }; for (const c of r.kontrakty) for (const x in c.tow) zaj[x] += c.tow[x]; const plan = Object.assign({}, pr); for (const p of g.p) if (p.c) { if (p.b === 'przetwornia') plan.kon += 2; if (p.b === 'tkalnia') plan.tka += 2; if (p.b === 'fabryka') plan.mas += 2; }
      const da = o => { let m = 0; for (const x in o.tow) { if (o.tow[x] > pojT(k) && r.mag[x] < o.tow[x]) return 99; const br = o.tow[x] + zaj[x] - r.mag[x], p = x === 'sta' ? (budynki(g, 'stocznia') ? Math.min(1, plan.mas / 2) : 0) : plan[x]; if (br > 0) m = Math.max(m, p ? br / p : 99); } return m; };
      for (const o of r.oferty.slice().sort((a, b) => b.zap - a.zap)) if (r.kontrakty.length < 3 && da(o) <= o.za - 1.5) { umowa(k, o.nr); for (const x in o.tow) zaj[x] += o.tow[x]; } for (const c of r.kontrakty.slice()) zaladuj(k, c.nr); if (g.t <= 3) drukuj(k, 10); if (g.kasa > 32 && g.t > 7 && r.obieg > 65) drukuj(k, -5);
      const S = stan(k), n = {}, wart = { przetwornia: 1, tkalnia: 1.2, fabryka: 2 }; for (const p of g.p) if (p.b) n[p.b] = (n[p.b] || 0) + 1; botPorzadki(k); botDroga(k, 8);
      if (g.t <= g.limit - 4) for (let q = 0; q < 2 && g.ekip; q++) { let b = null; for (const t of ['przetwornia', 'tkalnia', 'fabryka', 'bank']) { if ((n[t] || 0) >= (t === 'bank' ? 1 : 2)) continue; if (t === 'bank' && g.t < 5) continue; const y = najlepsze(k, t); if (!y) continue; const v = t === 'bank' ? 1.6 : wart[t] * wyrob(k, y.i, t) * 5 / y.c; if (!b || v > b.v) b = { t, i: y.i, v, c: y.c }; } if (!b || g.kasa < b.c || S.pradZ[0] < 1) break; postaw(k, b.t, b.i); n[b.t] = (n[b.t] || 0) + 1; }
      botBuduj(k, { wzrost: S.wolne < 2 ? 1.4 : 0.5, rezerwa: g.t < 7 ? 8 : 4, mnoz: { praca: 0.3, prad: 1.5, prosby: 0.7 } });
    },
    5(k) {
      const g = k.g, r = g.r, S = stan(k), z = zajete(g); if (g.ekip && g.kasa >= 9 && budynki(g, 'posterunek') + g.p.filter(p => p.b === 'posterunek' && p.c).length < 3) { let b = null; for (let i = 0; i < NA; i++) { if (strata(k, i) >= 9 || nieMozna(k, 'posterunek', i)) continue; const v = -strata(k, i) * 0.3 + ZAS[2][i].reduce((s, j) => s + (g.p[j].zaj ? 2 : r.plan.includes(j) ? 1 : g.wyj.some(w => w.p === j) ? 0.8 : 0), 0) - ZAS[2][i].filter(j => g.p[j].b === 'posterunek').length * 2; if (!b || v > b.v) b = { i, v }; } if (b && b.v >= 2.5) postaw(k, 'posterunek', b.i); }
      const wyl = g.wyj.filter(w => !naB(w.p)).map(w => w.p), kand = new Set(); for (const i of z.concat(r.plan)) for (const j of ZAS[1][i]) kand.add(j); for (const w of (r.fala ? [r.fala.p] : []).concat(wyl)) { kand.add(w); for (const j of ZAS[1][w]) kand.add(j); } const kl = [...kand].filter(j => { const q = g.p[j]; return !naB(j) && !woda(q.t) && q.t !== '#' && q.t !== 'V' && (!q.b || ['droga', 'park', 'ruina'].includes(q.b)); });
      for (const x of r.piki) x.p = -1; const ocen = kara => { let s = 0; for (const i of z) { const n = nacisk(k, i); s += -n.zmiana * 3 + (n.odciete ? 1.2 : 0) + Math.min(0, n.v - n.sila) * 0.5; } for (const j of r.plan) if (chronione(k, S, j)) s += 3.5; if (r.fala && (pikiNa(g, r.fala.p) + pikiObok(g, r.fala.p) >= 2 || poster(S, g, r.fala.p))) s += 7; else if (r.fala && pikiNa(g, r.fala.p) + pikiObok(g, r.fala.p) === 1) s += 1; for (const x of r.piki) { if (sama(k, S, x)) s -= kara; if (x.p >= 0) s -= 0.05; } return s; };
      for (const kara of [0.3, 4]) for (const x of r.piki) { if (x.odp) continue; const byl = x.p; let b = byl, bv = ocen(kara); for (const j of kl) { if (r.piki.some(y => y !== x && y.p === j)) continue; x.p = j; const v = ocen(kara); if (v > bv + 1e-9) { bv = v; b = j; } } x.p = b; } zm(g); botBuduj(k, { wzrost: 0.8, rezerwa: 8 });
    },
    6(k) {
      const g = k.g, r = g.r; if (promA(g) < 0) { let n = null; for (let i = 0; i < NA; i++) if (!nieMozna(k, 'prom', i)) { const v = strata(k, i); if (!n || v < n.v) n = { i, v }; } if (n) postaw(k, 'prom', n.i); } let S = stan(k); const d = domyB(g), wo = () => kursow(k) - r.uzyte;
      if (!g.most && wo() > 0) { let wl = 0; for (let i = NA; i < N; i++) if (S.akt[i]) wl += porcje(k, i, g.p[i].b); if (wl * 4 < d.reduce((s, i) => s + g.p[i].l, 0)) kurs(k, 'zyw'); } if (!r.kabelB && !g.most && g.kasa >= 13 && g.t >= 2) kabelB(k);
      if (g.kasa > 45) przeslo(k); if (r.mat < 2 && wo() > 0 && !g.most) kurs(k, 'mat'); for (let q = 0; q < 2 && g.ekip && (r.mat > 0 || g.most); q++) { S = stan(k); let b = null; const sucho = d.filter(i => !S.woda[i]).length; for (const t of ['studnia', 'wiatrak', 'park', 'targ', 'swietlica', 'szkola']) { if (t === 'wiatrak' && (r.kabelB || g.most ? S.pradZ[0] > 2 : S.pradZ[1] > 2)) continue; if (g.p.some((p, i) => naB(i) && p.b === t && p.c)) continue; const n = najlepsze(k, t, { B: 1 }); if (!n) continue; const v = (t === 'studnia' ? n.v * 3 : t === 'wiatrak' ? (S.pradZ[1] <= 0 && !r.kabelB ? 7 : 2) * n.v : n.v * 1.3) / n.c; if (n.v >= 1 && (!b || v > b.v)) b = { t, i: n.i, v, c: n.c }; } if (!b || g.kasa < b.c + 1 || (sucho && b.v < 0.5)) break; postaw(k, b.t, b.i); }
      if (S.dr.every((x, i) => !naB(i) || x === 99 || g.p[i].b) && g.kasa > 10) for (let i = NA; i < N; i++) if (g.ulic > 3 && d.some(j => S.dost[j] >= 99 && S4[j].includes(i)) && !nieMozna(k, 'droga', i)) postaw(k, 'droga', i);
      while (wo() > 0 && d.length) { S = stan(k); let b = null; for (const i of d) { const v = [i, ...ZAS[1][i]].reduce((s, j) => s + (S.nas[j] !== undefined && naB(j) && !(g.p[j].nm || []).some(n => n.n === 'Goście z miasta' && n.t > 1) ? g.p[j].l * (S.nas[j] >= 3 && S.nas[j] < 7 ? 2 : S.nas[j] < 8 ? 1 : 0.2) : 0), 0); if (!b || v > b.v) b = { i, v }; } if (!b || b.v < 2 || !kurs(k, 'gosc', b.i).ok) break; }
      botBuduj(k, { wzrost: 0.5, rezerwa: r.kabelB ? 9 : 14, prog: 4 }); const s = sondaz(k); if (g.t >= 6 && s.proc - s.waha / Math.max(1, s.ludzie) * 50 >= lb(k, L.r6za) + 4 && (s.proc >= 90 || g.t >= g.limit - 4)) glosujB(k);
    },
    7(k) {
      const g = k.g, r = g.r; botPorzadki(k); for (let i = 0; i < NA; i++) if (g.p[i].og && g.ekip > 0) wiadra(k, i); const n = t => g.p.filter(p => p.b === t).length; const S = stan(k);
      const Rt = g.p.findIndex(p => p.b === 'ratusz'), trasy = new Set(r.fale.filter(f => f.t >= g.t).concat(r.kol).flatMap(f => drogaKol(k, f.p))), gdzie = { bateria: i => -4 * ZAS[2][i].filter(j => g.p[j].b === 'bateria').length - ZAS[2][i].filter(j => jestDom(g.p[j].b)).length * 0.3, koszary: i => ZAS[2][i].filter(j => trasy.has(j)).length * 1.5 + (odl(i, Rt) <= 2 ? 6 : 0) - 5 * ZAS[1][i].filter(j => g.p[j].b === 'koszary').length };
      const kol = [...(trasy.size && g.t < 4 ? ['koszary'] : []), 'bateria', 'koszary', 'schron', 'straz', 'bateria', 'koszary', 'schron', 'koszary', 'straz', 'bateria', 'schron', 'koszary', 'bateria', 'schron', 'bateria'], juz = {}; for (const t of kol) { if (!g.ekip) break; juz[t] = (juz[t] || 0) + 1; if (n(t) >= juz[t]) continue; const y = najlepsze(k, t, { doda: gdzie[t] }); if (!y || g.kasa < y.c) break; postaw(k, t, y.i); }
      if (g.ekip && n('atrapa') < 2 && g.kasa >= 4) { const a = najlepsze(k, 'atrapa', { doda: i => -ZAS[2][i].filter(j => g.p[j].b).length }); if (a) postaw(k, 'atrapa', a.i); }
      const lic = {}; const cele = r.cele.filter(i => { if (!g.p[i].b || g.p[i].b === 'atrapa') return false; const b = ZAS[3][i].concat(i).find(j => S.akt[j] && g.p[j].b === 'bateria' && !lic[j]); if (b !== undefined) { lic[b] = 1; return false; } return true; }).sort((a, b) => g.p[b].l * 3 + (B[g.p[b].b].k || 6) - g.p[a].l * 3 - (B[g.p[a].b].k || 6)); for (const i of cele) if (g.p[i].b && !g.p[i].wor && r.worki < 2 && g.kasa > 0) worki(k, i); for (const i of cele) if (jestDom(g.p[i].b) && !g.p[i].wor && g.p[i].l && !ZAS[2][i].some(j => g.p[j].b === 'schron' && !g.p[j].c)) ewakuuj(k, i);
      for (const c of r.kol) { const tr = drogaKol(k, c.p); if (g.ekip && tr[1] !== undefined && g.p[tr[1]].b === 'droga') postaw(k, 'barykada', tr[1]); } botBuduj(k, { wzrost: 0, rezerwa: 10, mnoz: { uslugi: 0, praca: 0.3, prosby: 0.3 }, prog: 3 });
    },
    8(k) {
      const g = k.g, r = g.r; botPorzadki(k); for (let i = 0; i < NA; i++) if (g.p[i].b === 'ruina' && g.kasa > 12) zburz(k, i);
      while (r.rozm < rozmow(k)) { const l = r.del.map(d => [d, poparcie(k, d).v]).sort((a, b) => b[1] - a[1]), brak = l.filter(x => x[1] < 6), z = l.length - brak.length; let ok = false; if (z >= progG(k) + 1) { const sl = l.filter(x => x[1] >= 6 && x[1] <= 7 && x[0].kol < 3).pop(); if (sl && g.kasa >= 8) ok = kolacja(k, sl[0].id).ok; if (!ok) break; continue; }
        for (const [d, v] of brak) { if (v < 6 && !d.wiz) { const R = g.p.findIndex(p => p.b === 'ratusz'), t = szukajTrasy(k, R, d.id, 14); if (t && t.s >= lb(k, L.r3prog) - 2) { ok = oprowadz(k, d.id, t.tr).ok; if (ok) break; } } if (v >= 3 && v < 6 && d.pole < 0 && dzierzaw(g) < 3) { let n = null; for (let i = 0; i < N; i++) if (zgodneP(k, d, i)) { const c = g.p[i].b ? 3 : 0; if (!n || c < n.c) n = { i, c }; } if (n) { ok = dzierzawa(k, d.id, n.i).ok; if (ok) break; } } if (v >= 4 && d.kol < 3 && g.kasa >= 6) { ok = kolacja(k, d.id).ok; if (ok) break; } } if (!ok) break; }
      botBuduj(k, { wzrost: 0.7, rezerwa: 9, mnoz: { uslugi: 1.6 } }); const z = zaNami(k), p = progG(k); if (g.t >= 5 && (z >= p + 1 || (z >= p && g.t >= g.limit - 1))) glosowanie(k);
    }
  };
  function bot(k) { for (let q = 0; q < 60 && !k.wynik; q++) { BOT[k.nr](k); if (!k.wynik) tydzien(k); } return k.wynik; }

  // ---- Udostępnione ------------------------------------------------------------------------------------------------------------------------------------------------------
  KG.gra('niczego', {
    nowa, zacznij, epilog, bot, botTura: k => BOT[k.nr](k), kontrola, cele: k => ROZ[k.nr].cele(k, stan(k)), zakonczenie,
    // dane
    L, B, M, O, K, DZIALY, TACKA, TOWARY, TORY, LADUNKI, CENI, PROJ, CO, PKT, WOJSKO, POSTER, KULT, SZKOLY, TARGI, SZ, WY, SB, WB, NA, N, S4, ZAS,
    // odczyt
    xy, pole, naB, odl, stan, nastroj, rachunek, wwoz, war, opisW, podglad, cena, nieMozna, wolnoDzial, bon, prosba, cechy, jestDom, lb, ludzieW, sieg: b => B[b].zw,
    ileLodzi, wejscia, ocenTrase, dobraTrasa, warunkiAmb, poleAmb, produkcja, pojT, kursCel, portCzynny, nacisk, odciete, chronione, sama, zajete, sondaz, kursow, promA, drogaKol, ludzie7, poparcie, zaNami, progG, projektOk, holtZa, rozmow, zgodneP, poleHolta, dzierzaw, ceniOk, szukajTrasy,
    // ruchy
    doWymiany, postaw, zburz, przelacz, sprzatnij, racje, tydzien, lodz, wizyta, umowa, zaladuj, drukuj, wymien, pikieta, kurs, przeslo, kabelB, glosujB, worki, wiadra, ewakuuj, dzierzawa, zerwij, kolacja, oprowadz, projekt, glosowanie
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = KG.GRY.niczego;
})(typeof window !== 'undefined' ? window : globalThis);
