// ============================================================================
//  MOCARSTWA – ekspansja: spis obszarów, sektorów i akwenów (dane do ręcznej poprawki)
//  Zasady: js/ekspansja.js. Pomysły i decyzje: POMYSLY-EKSPANSJA.md.
//  Z.OBSZARY[id] = { nazwa, ikona, od: pierwszy rok scenariusza, w którym obszar istnieje }
//  Z.SEKTORY[id] = { o: obszar, nazwa, p: [szer., dł.], koszt: mnożnik ceny, wyprawa: true = najpierw wyprawa odkrywcza,
//     jeden: true = miejsce tylko dla jednego mocarstwa, od / dopoki: lata scenariuszy, akw: akwen, kor: korzyści prowadzącego (poziom „baza”) }
//     kor.mod – skutki w kraju (nazwy jak w Z.SKUTKI w js/kraj.js), kor.sur – surowce na turę
//  Z.AKWENY[id] = { nazwa, s: [szer., dł.] napisu, r: promień w stopniach (kraje i mocarstwa w zasięgu), szlaki: [szlaki z Z.SZLAKI] }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa;

  Z.OBSZARY = {
    wyspy: { nazwa: 'Wyspy', ikona: '🏝️', od: 0, poziomy: ['', 'mała baza', 'baza', 'duża baza'] },
    bieguny: { nazwa: 'Wyprawy polarne', ikona: '🧭', od: 0, dopoki: 1944, temat: 'bieguny' },
    arktyka: { nazwa: 'Arktyka', ikona: '🧊', od: 1945, temat: 'arktyka', poziomy: ['', 'stacja polarna', 'baza arktyczna', 'port arktyczny'] },
    grenlandia: { nazwa: 'Grenlandia', ikona: '🏔️', od: 1945, temat: 'grenlandia', poziomy: ['', 'zwiad geologiczny', 'kopalnia', 'wielka kopalnia'] },
    oceany: { nazwa: 'Oceany', ikona: '🌊', od: 0, temat: 'oceany', poziomy: ['', 'platforma', 'pole naftowe', 'wielkie pole naftowe'], powody: ['Zderzenie statków', 'Zatrzymany statek i jego załoga', 'Wejście na cudze wody'] },
    kosmos: { nazwa: 'Kosmos', ikona: '🚀', od: 1960, temat: 'kosmos', poziomy: ['', 'lądownik', 'baza księżycowa', 'osada księżycowa'], powody: ['Spór o granicę strefy na Księżycu', 'Niebezpieczne zbliżenie statków'] },
    antarktyda: { nazwa: 'Antarktyda', ikona: '🐧', od: 1960, temat: 'antarktyda', poziomy: ['', 'obóz badawczy', 'stacja badawcza', 'wielka stacja badawcza'], powody: ['Spór o granicę strefy na lodzie', 'Zatrzymany konwój z zaopatrzeniem'] },
    budowy: { nazwa: 'Tamy i pustynie', ikona: '🏗️', od: 1945, temat: 'budowy', poziomy: ['', 'mała elektrownia słoneczna', 'elektrownia słoneczna', 'wielka elektrownia słoneczna'], powody: ['Spór o granicę budowy', 'Zatrzymani inżynierowie'] },
    cyber: { nazwa: 'Cyberprzestrzeń', ikona: '💻', od: 2000, temat: 'cyber', poziomy: ['', 'węzeł sieci', 'sieć regionalna', 'wielka sieć'], powody: ['Podsłuch w cudzej sieci', 'Wyciek danych'] },
    dzungle: { nazwa: 'Dżungle i lasy', ikona: '🌴', od: 0, temat: 'dzungle', poziomy: ['', 'obóz w lesie', 'plantacja i laboratorium', 'wielki ośrodek leśny'], powody: ['Spór o granicę koncesji', 'Zatrzymani badacze'] },
    gory: { nazwa: 'Wysokie góry', ikona: '⛰️', od: 0, temat: 'gory', poziomy: ['', 'obóz górski', 'kopalnia górska', 'górska twierdza'], powody: ['Strzały na przełęczy', 'Spór o granicę na lodowcu'] },
    korytarze: { nazwa: 'Korytarze lądowe', ikona: '🚂', od: 0, temat: 'korytarze', poziomy: ['', 'pierwszy odcinek', 'czynny szlak', 'wielka magistrala'], powody: ['Zatrzymany pociąg', 'Uszkodzony odcinek szlaku'] },
    kanaly: { nazwa: 'Kanały i cieśniny', ikona: '⚓', od: 0, temat: 'kanaly', poziomy: ['', 'stacja pilotów', 'port przeładunkowy', 'twierdza nad przejściem'], powody: ['Zatrzymany statek', 'Kolizja w wąskim przejściu'] }
  };

  // Regiony mórz: rządzi ten, kto ma na wyspach akwenu najwięcej (suma poziomów baz)
  Z.AKWENY = {
    patl: { nazwa: 'Północny Atlantyk', s: [44, -38], np: [48, -40], r: 34, szlaki: ['atlantyk', 'polnocny'] },
    karaiby: { nazwa: 'Karaiby', s: [15.5, -74], np: [23, -66], r: 24, szlaki: ['panama'] },
    satl: { nazwa: 'Południowy Atlantyk', s: [-28, -18], r: 38, szlaki: ['poludniowy', 'przyladek'] },
    srod: { nazwa: 'Morze Śródziemne', s: [36.5, 17], np: [31.5, 13], r: 20, szlaki: ['srodziemny'] },
    ind: { nazwa: 'Ocean Indyjski', s: [-3, 70], np: [-17, 82], r: 34, szlaki: ['czerwony', 'perski'] },
    dal: { nazwa: 'Morza Dalekiego Wschodu', s: [18, 119], np: [31, 128], r: 24, szlaki: ['malakka'] },
    pacz: { nazwa: 'Zachodni Pacyfik', s: [5, 156], np: [-1, 160], r: 38, szlaki: ['australijski'] },
    pacw: { nazwa: 'Wschodni Pacyfik', s: [8, -128], r: 44, szlaki: ['pacyfik'] }
  };

  const wyspa = (nazwa, p, akw, x) => Object.assign({ o: 'wyspy', nazwa, p, akw, jeden: true, koszt: 1, kor: { mod: { podatki: 0.008, sila_flota: 0.012 } } }, x);
  const bezludna = (nazwa, p, akw, x) => Object.assign({ o: 'wyspy', nazwa, p, akw, bezludna: true, sporna: true, miejsc: 3, koszt: 0.45, kor: { mod: { podatki: 0.005 }, sur: { zywnosc: 0.8 } } }, x);
  Z.SEKTORY = {
    azory: wyspa('Azory', [38.6, -28], 'patl'),
    bermudy: wyspa('Bermudy', [32.3, -64.8], 'patl'),
    owcze: wyspa('Wyspy Owcze', [62, -6.9], 'patl'),
    rockall: bezludna('Rockall', [57.6, -13.7], 'patl'),
    curacao: wyspa('Curaçao', [12.2, -69], 'karaiby'),
    martynika: wyspa('Martynika', [14.6, -61], 'karaiby'),
    clipperton: bezludna('Clipperton', [10.3, -109.2], 'karaiby'),
    falklandy: wyspa('Falklandy', [-51.7, -59.2], 'satl'),
    wniebowstapienie: wyspa('Wyspa Wniebowstąpienia', [-7.9, -14.4], 'satl'),
    helena: wyspa('Święta Helena', [-16, -5.7], 'satl'),
    georgia: bezludna('Georgia Południowa', [-54.4, -36.6], 'satl'),
    kreta: wyspa('Kreta', [35.2, 24.9], 'srod'),
    baleary: wyspa('Baleary', [39.6, 2.9], 'srod'),
    diego: wyspa('Diego Garcia', [-7.3, 72.4], 'ind'),
    sokotra: wyspa('Sokotra', [12.5, 53.9], 'ind'),
    andamany: wyspa('Andamany', [12, 92.8], 'ind'),
    kergueleny: bezludna('Wyspy Kerguelena', [-49.3, 69.5], 'ind'),
    okinawa: wyspa('Okinawa', [26.5, 127.9], 'dal'),
    hajnan: wyspa('Hajnan', [19.2, 109.7], 'dal'),
    spratly: wyspa('Wyspy Spratly', [9.3, 113.8], 'dal', { sporna: true }),
    senkaku: bezludna('Wyspy Senkaku', [25.7, 123.5], 'dal'),
    liancourt: bezludna('Skały Liancourt', [37.2, 131.9], 'dal'),
    guam: wyspa('Guam', [13.45, 144.8], 'pacz'),
    truk: wyspa('Truk', [7.4, 151.8], 'pacz'),
    wake: wyspa('Wake', [19.3, 166.6], 'pacz'),
    midway: wyspa('Midway', [28.2, -177.4], 'pacw'),
    galapagos: wyspa('Galapagos', [-0.6, -90.6], 'pacw'),
    wielkanocna: wyspa('Wyspa Wielkanocna', [-27.1, -109.4], 'pacw')
  };
  // Wyprawy polarne (1914 i 1936): korzyść na stałe ma pierwszy odkrywca
  const biegun = (nazwa, p, x) => Object.assign({ o: 'bieguny', nazwa, p, wyprawa: true, tylkoWyprawa: true, koszt: 2, kor: { mod: { nauka: 0.04, poparcie: 0.1 } } }, x);
  Object.assign(Z.SEKTORY, {
    biegunN: biegun('Biegun Północny', [82.5, 0], { ryzyko: 1.6 }),
    biegunS: biegun('Biegun Południowy', [-78.2, 40], { ryzyko: 1.8, koszt: 2.4 }),
    przejscie: biegun('Przejście Północno-Zachodnie', [74.2, -98], { ryzyko: 1.3, kor: { mod: { nauka: 0.02, kontrakty: 0.02 } } }),
    ladolodG: biegun('Wnętrze Grenlandii', [72, -40], { kor: { mod: { nauka: 0.04 } } })
  });
  // Arktyka: lod = potrzebne lodołamacze (topniejący lód zmniejsza wymaganie), szlakN = leży przy Szlaku Północnym, wyciek = mnożnik ryzyka wycieku
  const lod = (nazwa, p, l, znak, kor, x) => Object.assign({ o: 'arktyka', nazwa, p, lod: l, znak, koszt: 1.1 + 0.1 * l, radar: true, kor }, x);
  Object.assign(Z.SEKTORY, {
    svalbard: lod('Svalbard', [78.7, 16], 0, 'badania', { mod: { nauka: 0.03 }, sur: { wegiel: 1 } }, { jeden: true, szlakN: true, badania: true }),
    janmayen: lod('Jan Mayen', [71, -8.4], 0, 'radar', { mod: { sila_flota: 0.012, podatki: 0.002 } }, { jeden: true }),
    barents: lod('Morze Barentsa', [73.6, 38], 0, 'ropa', { sur: { ropa: 1.2, zywnosc: 0.4 } }, { szlakN: true, wyciek: 1 }),
    baffin: lod('Morze Baffina', [73.5, -67], 0, null, { sur: { zywnosc: 1.6 } }),
    beaufort: lod('Morze Beauforta', [72.6, -141], 1, 'ropa', { sur: { ropa: 1.6 } }, { wyciek: 1.4 }),
    karskie: lod('Morze Karskie', [75.6, 74], 1, 'gaz', { sur: { gaz: 1.8 } }, { szlakN: true, wyciek: 0.6 }),
    czukockie: lod('Morze Czukockie', [70.6, -171], 1, 'gaz', { sur: { gaz: 1.4 }, mod: { podatki: 0.002 } }, { szlakN: true, wyciek: 1 }),
    laptiew: lod('Morze Łaptiewów', [76.2, 126], 2, 'rzadkie', { sur: { rzadkie: 0.6, gaz: 0.6 } }, { szlakN: true }),
    archipelag: lod('Archipelag Kanadyjski', [77.8, -103], 2, 'zelazo', { sur: { zelazo: 2 }, mod: { podatki: 0.002 } }),
    basen: lod('Basen Centralny', [83.4, -170], 3, 'badania', { mod: { nauka: 0.05, sila_flota: 0.015 } }, { badania: true, wyprawa: true })
  });
  // Grenlandia: potrzebne wpływy w kraju; topi = tańsza, gdy lód topnieje
  const grl = (nazwa, p, znak, kor, x) => Object.assign({ o: 'grenlandia', nazwa, p, znak, koszt: 1.2, topi: true, miejsc: 3, kor }, x);
  Object.assign(Z.SEKTORY, {
    grlPd: grl('Południowe fiordy', [61.6, -46.2], 'rzadkie', { sur: { rzadkie: 1.2 } }),
    grlZach: grl('Zachodnie wybrzeże', [68.6, -51], 'zelazo', { sur: { zelazo: 1.4, zloto: 0.3 } }),
    grlWsch: grl('Wschodnie wybrzeże', [71.4, -25], 'ropa', { sur: { ropa: 1.4 } }, { lod: 1, wyciek: 1 }),
    grlPn: grl('Daleka Północ', [77.4, -66.5], 'radar', { mod: { sila_lotnictwo: 0.015, zwiad: 0.01 } }, { radar: true, poziomy: ['', 'lotnisko', 'baza lotnicza', 'wielka baza lotnicza'] }),
    grlLad: grl('Lądolód', [75, -40], 'badania', { mod: { nauka: 0.05 } }, { badania: true, wyprawa: true, koszt: 1, poziomy: ['', 'obóz naukowy', 'stacja badawcza', 'ośrodek badawczy'] })
  });
  // Oceany: łowiska (łowią wszyscy obecni), platformy, wiatraki, kable, kopalnie dna; grupa = nagłówek w oknie
  const ocean = (grupa, nazwa, p, znak, kor, x) => Object.assign({ o: 'oceany', grupa, nazwa, p, znak, koszt: 1, kor }, x);
  const lowisko = (nazwa, p, ile) => ocean('Łowiska', nazwa, p, 'ryby', { sur: { zywnosc: ile } }, { lowisko: true, koszt: 0.6, poziomy: ['', 'kutry', 'flota rybacka', 'flota dalekomorska'] });
  const kabel = (nazwa, p) => ocean('Kable podmorskie', nazwa, p, 'kabel', { mod: { podatki: 0.012, zwiad: 0.012 } }, { kabel: true, jeden: true, koszt: 1.1, poziomy: ['', 'stacja kablowa', 'węzeł kablowy', 'centrum kablowe'] });
  const wiatr = (nazwa, p) => ocean('Wiatraki na morzu', nazwa, p, 'wiatr', { mod: { prad: 0.05, emisja: -0.02 } }, { od: 2000, koszt: 0.9, poziomy: ['', 'park wiatrowy', 'duży park wiatrowy', 'wielki park wiatrowy'] });
  const kopalnia = (nazwa, p, sur) => ocean('Kopalnie na dnie', nazwa, p, 'dno', { sur }, { od: 1960, dno: true, wyprawa: true, koszt: 1.3, poziomy: ['', 'odwiert próbny', 'kopalnia dna', 'wielka kopalnia dna'] });
  const przyBrzegu = (nazwa, p) => ocean('Mangan przy brzegu', nazwa, p, 'dno', { sur: { mangan: 0.5 } }, { koszt: 0.9, poziomy: ['', 'pogłębiarka', 'kopalnia przybrzeżna', 'wielka kopalnia przybrzeżna'] });
  Object.assign(Z.SEKTORY, {
    lowNowaF: lowisko('Ławice Nowej Fundlandii', [45.4, -50.4], 2.4),
    lowPeru: lowisko('Wody Peru', [-13, -80.5], 2.6),
    lowOchock: lowisko('Morze Ochockie', [55, 149.5], 2.2),
    lowAfryka: lowisko('Wybrzeże Afryki Zachodniej', [18.6, -19.6], 2),
    lowPacyfik: lowisko('Równikowy Pacyfik', [1.5, 172], 2),
    ropaPoln: ocean('Platformy wiertnicze', 'Morze Północne', [57, 2], 'platforma', { sur: { ropa: 1.2, gaz: 0.6 } }, { od: 1945, wyciek: 0.8, koszt: 1.2 }),
    ropaMeks: ocean('Platformy wiertnicze', 'Zatoka Meksykańska', [26, -92.5], 'platforma', { sur: { ropa: 1.7 } }, { od: 1945, wyciek: 1.2, koszt: 1.2 }),
    ropaGwin: ocean('Platformy wiertnicze', 'Zatoka Gwinejska', [2.6, 4], 'platforma', { sur: { ropa: 1.6 } }, { od: 1960, wyciek: 1, koszt: 1.1 }),
    ropaBraz: ocean('Platformy wiertnicze', 'Szelf brazylijski', [-25, -42], 'platforma', { sur: { ropa: 1.4 } }, { od: 2000, wyciek: 0.8, koszt: 1.1 }),
    wiatrDogger: wiatr('Ławica Dogger', [54.9, 5]),
    wiatrBaltyk: wiatr('Bałtyk', [56, 18.6]),
    wiatrTajwan: wiatr('Cieśnina Tajwańska', [24, 118.9]),
    kabelAtl: kabel('Kabel transatlantycki', [51, -28]),
    kabelInd: kabel('Kabel Indie – Europa', [14, 63]),
    kabelPac: kabel('Kabel transpacyficzny', [39, -168]),
    kabelPol: kabel('Kabel południowy', [-12, -27]),
    // mangan przy brzegu: dostępny we wszystkich epokach
    brzegBlake: przyBrzegu('Płaskowyż Blake’a', [30.5, -77.5]),
    brzegBotnia: przyBrzegu('Zatoka Botnicka', [62.6, 19.6]),
    brzegNamibia: przyBrzegu('Wybrzeże Szkieletowe', [-21.5, 11.6]),
    brzegIndie: przyBrzegu('Wybrzeże Malabarskie', [10.5, 74.2]),
    dnoClar: kopalnia('Strefa Clarion-Clipperton', [13, -138], { kobalt: 0.8, rzadkie: 0.4 }),
    dnoCook: kopalnia('Dno przy Wyspach Cooka', [-19, -160], { kobalt: 1 }),
    dnoInd: kopalnia('Basen Środkowoindyjski', [-16, 84], { kobalt: 0.5, rzadkie: 0.6 }),
    dnoAtl: kopalnia('Grzbiet Śródatlantycki', [24, -46], { zloto: 0.5, rzadkie: 0.4 }),
    // sztuczne wyspy: usypane na rafach, liczą się w akwenie jak zwykłe wyspy
    sztDal: wyspa('Rafa Scarborough', [15.2, 117.6], 'dal', { od: 2000, sztuczna: true, znak: 'sztuczna', koszt: 1.7, kor: { mod: { podatki: 0.004, sila_lotnictwo: 0.015 } }, poziomy: ['', 'usypana wyspa', 'port i pas startowy', 'morska twierdza'] }),
    sztInd: wyspa('Rafa przy Malediwach', [2.4, 69.6], 'ind', { od: 2000, sztuczna: true, znak: 'sztuczna', koszt: 1.7, kor: { mod: { podatki: 0.004, sila_lotnictwo: 0.015 } }, poziomy: ['', 'usypana wyspa', 'port i pas startowy', 'morska twierdza'] }),
    sztPac: wyspa('Rafa Minerwy', [-23.6, -178], 'pacz', { od: 2000, sztuczna: true, znak: 'sztuczna', koszt: 1.7, kor: { mod: { podatki: 0.004, sila_lotnictwo: 0.015 } }, poziomy: ['', 'usypana wyspa', 'port i pas startowy', 'morska twierdza'] })
  });
  // Kosmos: stacje orbitalne (jedna na miejsce, inni mogą dołączyć), Księżyc i wyprawa na Marsa; bez miejsca na mapie
  const kosmos = (grupa, nazwa, znak, koszt, kor, x) => Object.assign({ o: 'kosmos', grupa, nazwa, znak, koszt, kor, bezDesantu: true }, x);
  const stacja = (nazwa, kor) => kosmos('Stacje orbitalne', nazwa, 'stacja', 2.4, kor, { stacja: true, jeden: true, bezSporu: true, badania: true, poziomy: ['', 'moduł', 'stacja orbitalna', 'wielka stacja'] });
  const ksiezyc = (nazwa, kor, x) => kosmos('Księżyc', nazwa, null, 2, kor, Object.assign({ ksiezyc: true, wyprawa: true, miejsc: 3 }, x));
  Object.assign(Z.SEKTORY, {
    stacjaNiska: stacja('Niska orbita', { mod: { nauka: 0.09, podatki: 0.012 } }),
    stacjaWysoka: stacja('Wysoka orbita', { mod: { nauka: 0.07, sila_lotnictwo: 0.03, podatki: 0.006 } }),
    stacjaPunkt: stacja('Orbita Księżyca', { mod: { nauka: 0.12, podatki: 0.006 } }),
    ksBiegun: ksiezyc('Biegun południowy', { mod: { nauka: 0.06, podatki: 0.012 }, sur: { paliwo: 0.6 } }),
    ksSpokoj: ksiezyc('Morze Spokoju', { sur: { rzadkie: 1.2 } }),
    ksBurze: ksiezyc('Ocean Burz', { sur: { rzadkie: 0.7, kobalt: 0.7 } }),
    ksTyl: ksiezyc('Niewidoczna strona', { mod: { nauka: 0.07, zwiad: 0.01 } }, { badania: true }),
    mars: kosmos('Mars', 'Wyprawa na Marsa', 'mars', 7, { mod: { nauka: 0.1, poparcie: 0.3, podatki: 0.03 } }, { mars: true, wyprawa: true, tylkoWyprawa: true, ryzyko: 2 })
  });
  // Antarktyda: kor = badania (zawsze), korSur = surowce spod lodu (po upadku traktatu albo po cichu)
  const antarktyda = (nazwa, p, korSur, x) => Object.assign({ o: 'antarktyda', nazwa, p, znak: 'badania', wyprawa: true, badania: true, koszt: 1.1, ryzyko: 1.2, kor: { mod: { nauka: 0.04 } }, korSur }, x);
  Object.assign(Z.SEKTORY, {
    antPolwysep: antarktyda('Półwysep Antarktyczny', [-67.6, -65.5], { zywnosc: 1, ropa: 0.6 }, { ryzyko: 0.7, koszt: 0.9 }),
    antWeddell: antarktyda('Morze Weddella', [-72, -45], { ropa: 1.6 }),
    antMaud: antarktyda('Ziemia Królowej Maud', [-74, 6], { rzadkie: 0.9 }),
    antEnderby: antarktyda('Ziemia Enderby', [-69.5, 52], { zelazo: 1.2, zloto: 0.4 }),
    antWilkes: antarktyda('Ziemia Wilkesa', [-70, 105], { wegiel: 1.5, zloto: 0.3 }),
    antAdela: antarktyda('Ziemia Adeli', [-69.5, 138], { kobalt: 0.8 }, { ryzyko: 1.4 }),
    antRoss: antarktyda('Morze Rossa', [-75.5, -175], { gaz: 1.6, ropa: 0.6 }),
    antByrd: antarktyda('Ziemia Marie Byrd', [-76.5, -120], { rzadkie: 0.5, kobalt: 0.5 }, { ryzyko: 1.6 })
  });
  // Tamy (kraj = gospodarz, dol = kraje w dole rzeki; po dwa kody: 2026 i dawne scenariusze) i elektrownie słoneczne na pustyniach
  const tama = (nazwa, p, kraj, dol) => ({ o: 'budowy', grupa: 'Tamy na wielkich rzekach', nazwa, p, kraj, dol, znak: 'tama', tama: true, jeden: true, koszt: 1.2, kor: { mod: { prad: 0.08, podatki: 0.01 } }, poziomy: ['', 'mała tama', 'tama', 'wielka tama'] });
  const pustynia = (nazwa, p, ...kraj) => ({ o: 'budowy', grupa: 'Elektrownie słoneczne na pustyniach', nazwa, p, kraj, od: 2000, znak: 'slonce', miejsc: 3, koszt: 1, kor: { mod: { prad: 0.1, podatki: 0.006, emisja: -0.03 } } });
  const solnisko = (nazwa, p, ...kraj) => ({ o: 'budowy', grupa: 'Lit ze słonych pustyń', nazwa, p, kraj, znak: 'rzadkie', miejsc: 3, koszt: 1, kor: { sur: { lit: 0.6 } }, poziomy: ['', 'zbiorniki solanki', 'zakład litu', 'wielki zakład litu'] });
  Object.assign(Z.SEKTORY, {
    litUyuni: solnisko('Solnisko Uyuni', [-20.3, -66.6], 'BOL', '145'),
    litAtakama: solnisko('Solnisko Atakama', [-27.2, -69.3], 'CHL', '155'),
    litGobi: solnisko('Solniska Gobi', [45.6, 109.5], 'MNG', '712'),
    litAfgan: solnisko('Solniska Sistanu', [31, 62.6], 'AFG', '700'),
    tamaNil: tama('Tama na Nilu', [10.6, 35.6], ['ETH', '530'], [['SDN', '625'], ['EGY', '651']]),
    tamaMekong: tama('Tama na Mekongu', [19.6, 101.6], ['LAO', '812'], [['KHM', '811'], ['VNM', '817']]),
    tamaParana: tama('Tama na Paranie', [-25.2, -55.2], ['PRY', '150'], [['ARG', '160']]),
    tamaNiger: tama('Tama na Nigrze', [13.4, -6.2], ['MLI', '432'], [['NER', '436'], ['NGA', '475']]),
    tamaZambezi: tama('Tama na Zambezi', [-16.2, 28.2], ['ZMB'], [['MOZ']]),
    tamaAmu: tama('Tama na Amu-darii', [38.4, 69], ['TJK'], [['UZB'], ['TKM']]),
    tamaHelmand: tama('Tama na Helmandzie', [32.6, 65], ['AFG', '700'], [['IRN', '630']]),
    slSahara: pustynia('Sahara', [27.4, 3], 'DZA'),
    slNamib: pustynia('Namib', [-23.4, 16], 'NAM'),
    slArabia: pustynia('Rub al-Chali', [19.8, 55.4], 'OMN'),
    slAtakama: pustynia('Atakama', [-23.6, -69], 'CHL'),
    slGobi: pustynia('Gobi', [43.4, 104], 'MNG')
  });
  // Cyberprzestrzeń: sieć w regionie świata (siec = klucz z Z.REGIONY) daje wpływy w jego mniejszych krajach; serwerownie dla jednego mocarstwa
  const siec = (nazwa, region) => ({ o: 'cyber', grupa: 'Sieci w regionach świata', nazwa, siec: region, znak: 'siec', koszt: 1.1, kor: { mod: { podatki: 0.008, zwiad: 0.012 } } });
  const dane = (nazwa, p) => ({ o: 'cyber', grupa: 'Centra danych', nazwa, p, znak: 'serwer', jeden: true, koszt: 1.3, kor: { mod: { nauka: 0.05, podatki: 0.01, prad: -0.02 } }, poziomy: ['', 'serwerownia', 'centrum danych', 'wielkie centrum danych'] });
  Object.assign(Z.SEKTORY, {
    siecEuropa: siec('Sieć w Europie', 'europa'),
    siecWschod: siec('Sieć na Bliskim Wschodzie', 'wschod'),
    siecAfryka: siec('Sieć w Afryce', 'afryka'),
    siecAzja: siec('Sieć w Azji', 'azja'),
    siecPolnoc: siec('Sieć w Ameryce Północnej', 'polnoc'),
    siecPoludnie: siec('Sieć w Ameryce Południowej', 'poludnie'),
    daneIslandia: dane('Centrum danych na Islandii', [65.4, -18.4]),
    daneSzwecja: dane('Centrum danych pod kołem podbiegunowym', [67, 20]),
    daneSingapur: dane('Centrum danych w Singapurze', [1.4, 103.8])
  });
  // Dżungle i lasy (kraj = gospodarz, potrzebne wpływy): rośliny na leki i kauczuk; prowadzący wybiera eksploatację albo ochronę (js/ekspansja-swiat.js)
  const las = (nazwa, p, kor, ...kraj) => ({ o: 'dzungle', nazwa, p, kraj, las: true, miejsc: 3, znak: 'las', koszt: 0.9, kor });
  // Wysokie góry: beryl, rzadkie złoża, obserwatoria, przełęcze; rzeki = regionalne wpływy dla prowadzącego
  const szczyt = (nazwa, p, znak, kor, ...kraj) => ({ o: 'gory', nazwa, p, kraj, gora: true, miejsc: 3, znak, koszt: 1, kor });
  // Korytarze lądowe: trasa = punkty na mapie; mniejsze kraje blisko trasy ulegają wpływom prowadzącego, a jemu tanieją kontrakty
  const szlak = (nazwa, trasa, x) => Object.assign({ o: 'korytarze', nazwa, trasa, p: trasa[Math.floor(trasa.length / 2)], miejsc: 3, znak: 'szlak', koszt: 1.2, kor: { mod: { kontrakty: 0.03, podatki: 0.006, zaop: 0.02 } } }, x);
  // Kanały i cieśniny: opłaty za przepływ; prowadzący może zamknąć przejście wrogowi
  const przejscie = (nazwa, p, znak, x) => Object.assign({ o: 'kanaly', nazwa, p, przejscie: true, miejsc: 3, znak, koszt: 1.2, kor: { mod: { podatki: 0.012, sila_flota: 0.008 } } }, x);
  Object.assign(Z.SEKTORY, {
    lasAmazonia: las('Amazonia', [-4.6, -74.4], { mod: { ludnosc: 0.02 } }, 'PER', '135'),
    lasOrinoko: las('Lasy Orinoko', [3.4, -65.6], { sur: { zelazo: 0.6 } }, 'VEN', '101'),
    lasDarien: las('Lasy Darién', [7.9, -77.7], { mod: { ludnosc: 0.02 } }, 'PAN', '95'),
    lasLiberia: las('Lasy Liberii', [6.4, -9.2], { sur: { zelazo: 0.5 } }, 'LBR', '450'),
    lasSyjam: las('Lasy Tenasserimu', [12.6, 99.2], { sur: { rzadkie: 0.2 } }, 'THA', '800'),
    lasKongo: las('Dorzecze Konga', [0.4, 22], { sur: { kobalt: 0.4 } }, 'COD', '490'),
    lasGabon: las('Lasy Gabonu', [-0.6, 11.8], { sur: { ropa: 0.4 } }, 'GAB', '481'),
    lasMadagaskar: las('Lasy Madagaskaru', [-17.4, 49], { mod: { nauka: 0.02 } }, 'MDG', '580'),
    lasBorneo: las('Lasy Borneo', [4.4, 116], { sur: { gaz: 0.4 } }, 'MYS'),
    lasGwinea: las('Lasy Nowej Gwinei', [-6.2, 143.4], { sur: { zloto: 0.15 } }, 'PNG'),
    gorHimalaje: szczyt('Himalaje', [28.4, 84], 'gora', { mod: { nauka: 0.02, sila_wojsko: 0.008 } }, 'NPL', '790'),
    gorBhutan: szczyt('Wschodnie Himalaje', [27.6, 90.4], 'gora', { mod: { prad: 0.03 } }, 'BTN', '760'),
    gorTybet: szczyt('Wyżyna Tybetańska', [31.6, 88], 'rzadkie', { sur: { rzadkie: 0.4 } }, '711'),
    gorAndy: szczyt('Andy Boliwijskie', [-16.6, -68], 'gora', { sur: { rzadkie: 0.4 } }, 'BOL', '145'),
    gorEkwador: szczyt('Andy Równikowe', [-1.4, -78.6], 'badania', { mod: { nauka: 0.04 } }, 'ECU', '130'),
    gorHindukusz: szczyt('Hindukusz', [35.6, 70.8], 'gora', { mod: { sila_wojsko: 0.015 } }, 'AFG', '700'),
    gorEtiopia: szczyt('Wyżyna Abisyńska', [13, 38.4], 'gora', { sur: { zloto: 0.15 } }, 'ETH', '530'),
    gorTienszan: szczyt('Tien-szan', [41.6, 75.4], 'rzadkie', { sur: { uran: 0.4 } }, 'KGZ'),
    gorKaukaz: szczyt('Kaukaz', [42.9, 43.4], 'gora', { mod: { sila_wojsko: 0.015 } }, 'GEO'),
    gorAtlas: szczyt('Atlas Wysoki', [31.2, -7.8], 'badania', { mod: { nauka: 0.04 } }, 'MAR', '600'),
    szlSyberia: szlak('Kolej Transsyberyjska', [[55.8, 37.6], [56.8, 60.6], [55, 82.9], [52.3, 104.3], [43.1, 131.9]]),
    szlKair: szlak('Kolej Kair – Kapsztad', [[30, 31.2], [15.6, 32.5], [0.3, 32.6], [-12.9, 28.6], [-33.9, 18.4]]),
    szlPanam: szlak('Droga Panamerykańska', [[19.4, -99.1], [9, -79.5], [-0.2, -78.5], [-12, -77], [-33.4, -70.7]]),
    szlSahara: szlak('Szlak przez Saharę', [[36.7, 3], [22.8, 5.5], [13.5, 2.1], [6.5, 3.4]]),
    szlBagdad: szlak('Kolej Bagdadzka', [[41, 29], [37.9, 32.5], [36.2, 37.2], [33.3, 44.4], [30.5, 47.8]], { dopoki: 1959 }),
    szlOrient: szlak('Orient Express', [[48.9, 2.3], [48.2, 16.4], [44.8, 20.5], [42.7, 23.3], [41, 29]], { dopoki: 1959 }),
    szlPrzyjazn: szlak('Rurociąg Przyjaźń', [[53.2, 50.1], [52, 31], [52.5, 13.4]], { od: 1960, dopoki: 1999, kor: { mod: { kontrakty: 0.02, zuzycie: -0.03 }, sur: { ropa: 0.8 } } }),
    szlJedwab: szlak('Nowy Jedwabny Szlak', [[34.3, 108.9], [43.2, 76.9], [41.3, 69.2], [35.7, 51.4], [41, 29]], { od: 2000 }),
    szlPolPd: szlak('Korytarz Północ – Południe', [[55.8, 37.6], [40.4, 49.9], [35.7, 51.4], [27.2, 56.3], [19, 72.8]], { od: 2000 }),
    szlLobito: szlak('Korytarz Lobito', [[-12.4, 13.5], [-11.7, 24.5], [-12.9, 28.6]], { od: 2000, kor: { mod: { kontrakty: 0.02, podatki: 0.004 }, sur: { kobalt: 0.4 } } }),
    kanSuez: przejscie('Obsługa Kanału Sueskiego', [29.2, 33.6], 'kanal'),
    kanPanama: przejscie('Obsługa Kanału Panamskiego', [8, -81.2], 'kanal'),
    kanGibraltar: przejscie('Cieśnina Gibraltarska', [35.9, -5.8], 'ciesnina'),
    kanBosfor: przejscie('Obsługa Bosforu', [42.2, 30.4], 'ciesnina'),
    kanBab: przejscie('Porty przy Bab al-Mandab', [11.6, 44.8], 'ciesnina'),
    kanOrmuz: przejscie('Porty przy Ormuzie', [25.2, 57.6], 'ciesnina'),
    kanMalakka: przejscie('Porty przy Malakce', [4.4, 99.6], 'ciesnina'),
    kanSund: przejscie('Cieśniny Duńskie', [56.4, 11.6], 'ciesnina'),
    kanMagellan: przejscie('Cieśnina Magellana', [-53.4, -71.4], 'ciesnina', { koszt: 0.9 })
  });
  // surowce specjalne: każdy obszar daje swój (js/logika.js, SUROWCE z „spec”); hel-3 dopisuje js/ekspansja-wielka.js
  const dajSur = (id, s, q) => { const S = Z.SEKTORY[id], k = S.kor = S.kor || {}; k.sur = Object.assign({}, k.sur, { [s]: q }); };
  for (const [id, S] of Object.entries(Z.SEKTORY)) {
    if (S.o === 'wyspy' && !S.sztuczna) dajSur(id, 'kauczuk', S.bezludna ? 0.2 : 0.3);
    else if (S.o === 'bieguny') dajSur(id, 'nikiel', 0.6);
    else if (S.o === 'arktyka') dajSur(id, 'nikiel', S.lod ? 0.5 : 0.35);
    else if (S.o === 'grenlandia') dajSur(id, 'neodym', S.znak === 'rzadkie' ? 0.8 : 0.5);
    else if (S.dno) dajSur(id, 'mangan', 0.8);
    else if (S.znak === 'slonce') dajSur(id, 'lit', 0.3);
    else if (S.o === 'antarktyda') { dajSur(id, 'iryd', 0.4); S.korSur = Object.assign({}, S.korSur, { iryd: 0.4 }); }   // iryd z meteorytów zbieranych na lodzie
    else if (S.o === 'cyber') dajSur(id, 'dane', S.siec ? 0.4 : 0.8);
    else if (S.las) { dajSur(id, 'rosliny', 0.6); dajSur(id, 'kauczuk', 0.25); }
    else if (S.gora) dajSur(id, 'beryl', 0.6);
  }
  // siła wszystkich korzyści naraz (jedna liczba do dostrajania całej ekspansji)
  Z.SILA_EKSPANSJI = 1.35;
  for (const S of Object.values(Z.SEKTORY)) for (const k of [S.kor && S.kor.mod, S.kor && S.kor.sur, S.korSur]) if (k) for (const x of Object.keys(k)) k[x] = Math.round(k[x] * Z.SILA_EKSPANSJI * 1000) / 1000;
  // prawdziwe bazy na start – tylko scenariusz „Historyczny 1936” (kod państwa → wyspy z poziomem)
  Z.BAZY_HISTORYCZNE = { '1936h': { 200: { bermudy: 1, falklandy: 1, wniebowstapienie: 1, helena: 1, diego: 1, andamany: 1 }, 2: { guam: 1, midway: 1, wake: 1 }, 740: { okinawa: 1, truk: 2 }, 220: { martynika: 1 }, 230: { baleary: 1 } } };
})(typeof window !== 'undefined' ? window : globalThis);
