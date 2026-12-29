// ============================================================================
//  MOCARSTWA – ekspansja: spis obszarów, miejsc (sektorów) i akwenów (dane do ręcznej poprawki)
//  Zasady: js/ekspansja.js, budynki na wolnych polach: js/ekspansja-pola.js, koalicje: js/ekspansja-koalicje.js. Pomysły i decyzje: POMYSLY-EKSPANSJA.md, POMYSLY-27-12.md.
//  Z.OBSZARY[id] = { nazwa, ikona, od: pierwszy rok scenariusza, w którym obszar istnieje,
//     eko: { koszt: mnożnik ceny całego obszaru, zwrot: po ilu turach zwraca się placówka poziomu 2, sur: jaka część zysku przychodzi w surowcach, a nie w pieniądzach } }
//  Z.SEKTORY[id] = { o: obszar, nazwa, p: [szer., dł.], koszt: mnożnik ceny w obrębie obszaru (gra mnoży go jeszcze przez eko.koszt), pola: wolne pola pod budynki (2–4),
//     wyprawa: true = najpierw wyprawa odkrywcza, jeden: true = miejsce tylko dla jednego mocarstwa, od / dopoki: lata scenariuszy, akw: akwen, kor: korzyści prowadzącego (poziom 2) }
//     kor.mod – skutki w kraju (nazwy jak w Z.SKUTKI w js/kraj.js), kor.sur – surowce na turę: zwykłe to proporcje (ilość wylicza js/ekspansja.js z eko), specjalne to gotowe liczby
//  Z.AKWENY[id] = { nazwa, s: [szer., dł.] napisu, r: promień w stopniach (kraje i mocarstwa w zasięgu), szlaki: [szlaki z Z.SZLAKI] }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa;

  // Od tanich i spokojnych do drogich i bardzo opłacalnych. W dawnych latach zamiast Arktyki są wyprawy polarne.
  Z.OBSZARY = {
    wyspy: { nazwa: 'Wyspy', ikona: '🏝️', od: 0, eko: { koszt: 0.7, zwrot: 8.5, sur: 0.4 }, poziomy: ['', 'mała baza', 'baza', 'duża baza'] },
    dzungle: { nazwa: 'Dżungle, góry i pustynie', ikona: '🌴', od: 0, temat: 'dzungle', eko: { koszt: 0.6, zwrot: 8, sur: 0.5 }, poziomy: ['', 'obóz', 'ośrodek', 'wielki ośrodek'], powody: ['Spór o granicę koncesji', 'Zatrzymani badacze'] },
    oceany: { nazwa: 'Oceany', ikona: '🌊', od: 0, temat: 'oceany', eko: { koszt: 1.2, zwrot: 7, sur: 0.75 }, poziomy: ['', 'platforma', 'pole naftowe', 'wielkie pole naftowe'], powody: ['Zderzenie statków', 'Zatrzymany statek i jego załoga', 'Wejście na cudze wody'] },
    kanaly: { nazwa: 'Szlaki, kanały i cieśniny', ikona: '⚓', od: 0, temat: 'kanaly', eko: { koszt: 1.6, zwrot: 6, sur: 0 }, poziomy: ['', 'stacja pilotów', 'port przeładunkowy', 'twierdza nad przejściem'], powody: ['Zatrzymany statek', 'Kolizja w wąskim przejściu'] },
    bieguny: { nazwa: 'Wyprawy polarne', ikona: '🧭', od: 0, dopoki: 1944, temat: 'bieguny', eko: { koszt: 2, zwrot: 7, sur: 0 } },
    arktyka: { nazwa: 'Arktyka i Grenlandia', ikona: '🧊', od: 1945, temat: 'arktyka', eko: { koszt: 2, zwrot: 6, sur: 0.85 }, poziomy: ['', 'stacja polarna', 'baza arktyczna', 'port arktyczny'] },
    cyber: { nazwa: 'Cyberprzestrzeń', ikona: '💻', od: 2000, temat: 'cyber', eko: { koszt: 1.4, zwrot: 6.5, sur: 0 }, poziomy: ['', 'węzeł sieci', 'sieć regionalna', 'wielka sieć'], powody: ['Podsłuch w cudzej sieci', 'Wyciek danych'] },
    antarktyda: { nazwa: 'Antarktyda', ikona: '🐧', od: 1960, temat: 'antarktyda', eko: { koszt: 1.8, zwrot: 10.4, sur: 0 }, poziomy: ['', 'obóz badawczy', 'stacja badawcza', 'wielka stacja badawcza'], powody: ['Spór o granicę strefy na lodzie', 'Zatrzymany konwój z zaopatrzeniem'] },
    kosmos: { nazwa: 'Kosmos', ikona: '🚀', od: 1960, temat: 'kosmos', eko: { koszt: 3, zwrot: 5, sur: 0.3 }, poziomy: ['', 'lądownik', 'baza księżycowa', 'osada księżycowa'], powody: ['Spór o granicę strefy na Księżycu', 'Niebezpieczne zbliżenie statków'] }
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

  // każda wyspa daje co innego: jedne wzmacniają wojsko, inne handel, żywność albo zwiad; kauczuk tylko w ciepłym klimacie
  const wyspa = (nazwa, p, akw, pola, mod, sur, x) => Object.assign({ o: 'wyspy', nazwa, p, akw, pola, jeden: true, koszt: 1, kor: { mod, sur } }, x);
  Z.SEKTORY = {
    azory: wyspa('Azory', [38.6, -28], 'patl', 4, { podatki: 0.008, kontrakty: 0.012, sila_lotnictwo: 0.012 }, {}),
    curacao: wyspa('Curaçao', [12.2, -69], 'karaiby', 2, { podatki: 0.008 }, { ropa: 1, kauczuk: 0.3 }),
    falklandy: wyspa('Falklandy', [-51.7, -59.2], 'satl', 3, { sila_flota: 0.012 }, { zywnosc: 1 }),
    kreta: wyspa('Kreta', [35.2, 24.9], 'srod', 4, { podatki: 0.01, poparcie: 0.06, ludnosc: 0.02 }, {}),
    diego: wyspa('Diego Garcia', [-7.3, 72.4], 'ind', 2, { sila_flota: 0.018, sila_lotnictwo: 0.012 }, { kauczuk: 0.3 }),
    sokotra: wyspa('Sokotra', [12.5, 53.9], 'ind', 3, { kontrakty: 0.01 }, { rosliny: 0.6, kauczuk: 0.4 }),
    okinawa: wyspa('Okinawa', [26.5, 127.9], 'dal', 3, { sila_wojsko: 0.012, sila_flota: 0.012 }, { kauczuk: 0.4 }),
    spratly: wyspa('Wyspy Spratly', [9.3, 113.8], 'dal', 3, { sila_flota: 0.01 }, { gaz: 1, kauczuk: 0.4 }, { sporna: true, sztuczna: 2000 }),   // sztuczna = od którego roku bazę buduje się na usypanym piasku (sąsiedzi protestują)
    guam: wyspa('Guam', [13.45, 144.8], 'pacz', 4, { sila_lotnictwo: 0.015, zwiad: 0.01 }, { kauczuk: 0.4 }),
    midway: wyspa('Midway', [28.2, -177.4], 'pacw', 2, { zwiad: 0.015, nauka: 0.015, sila_flota: 0.008 }, {})
  };

  // Dżungle, góry i pustynie (kraj = gospodarz, potrzebne wpływy; po dwa kody: 2026 i dawne scenariusze)
  //   las = eksploatacja albo ochrona; gora = źródła rzek, wpływy w okolicy; tama + dol = kraje w dole rzeki
  const lad = (grupa, nazwa, p, znak, kor, kraj, x) => Object.assign({ o: 'dzungle', grupa, nazwa, p, kraj, znak, pola: 3, koszt: 1, kor }, x);
  Object.assign(Z.SEKTORY, {
    lasAmazonia: lad('Dżungle', 'Amazonia', [-4.6, -74.4], 'las', { mod: { ludnosc: 0.02 }, sur: { zywnosc: 1, rosliny: 0.9, kauczuk: 0.4 } }, ['PER', '135'], { las: true }),
    lasKongo: lad('Dżungle', 'Dorzecze Konga', [0.4, 22], 'las', { sur: { kobalt: 1, rosliny: 0.7, kauczuk: 0.4 } }, ['COD', '490'], { las: true }),
    gorHimalaje: lad('Góry', 'Himalaje', [28.4, 84], 'gora', { mod: { nauka: 0.02, sila_wojsko: 0.01 }, sur: { rzadkie: 1, beryl: 1 } }, ['NPL', '790'], { gora: true, poziomy: ['', 'obóz górski', 'kopalnia górska', 'górska twierdza'] }),
    tamaNil: lad('Wielkie rzeki', 'Tama na Nilu', [10.6, 35.6], 'tama', { mod: { prad: 0.12, podatki: 0.01 } }, ['ETH', '530'], { od: 1945, tama: true, jeden: true, koszt: 1.5, pola: 2, dol: [['SDN', '625'], ['EGY', '651']], poziomy: ['', 'mała tama', 'tama', 'wielka tama'] }),
    litAtakama: lad('Pustynie', 'Solnisko Atakama', [-23.6, -68.6], 'rzadkie', { sur: { zelazo: 1, lit: 0.8 } }, ['CHL', '155'], { pustynia: true, poziomy: ['', 'zbiorniki solanki', 'zakład litu', 'wielki zakład litu'] }),
    slSahara: lad('Pustynie', 'Sahara', [27.4, 3], 'slonce', { mod: { prad: 0.12, podatki: 0.006, emisja: -0.03 }, sur: { lit: 0.3 } }, ['DZA'], { od: 2000, pustynia: true, koszt: 1.3, pola: 4, poziomy: ['', 'mała elektrownia słoneczna', 'elektrownia słoneczna', 'wielka elektrownia słoneczna'] })
  });

  // Oceany: łowiska, platformy (wyciek = mnożnik ryzyka wycieku ropy), kabel, kopalnie dna
  const ocean = (grupa, nazwa, p, znak, kor, x) => Object.assign({ o: 'oceany', grupa, nazwa, p, znak, pola: 2, koszt: 1, kor }, x);
  const lowisko = (nazwa, p, koszt) => ocean('Łowiska', nazwa, p, 'ryby', { sur: { zywnosc: 1 } }, { lowisko: true, koszt, poziomy: ['', 'kutry', 'flota rybacka', 'flota dalekomorska'] });
  Object.assign(Z.SEKTORY, {
    lowNowaF: lowisko('Ławice Nowej Fundlandii', [45.4, -50.4], 0.8),
    lowPeru: lowisko('Wody Peru', [-13, -80.5], 0.6),
    ropaPoln: ocean('Ropa spod dna', 'Morze Północne', [57, 2], 'platforma', { sur: { ropa: 2, gaz: 1 } }, { od: 1945, wyciek: 1, koszt: 1.2, pola: 3 }),
    ropaGwin: ocean('Ropa spod dna', 'Zatoka Gwinejska', [2.6, 4], 'platforma', { sur: { ropa: 1 } }, { od: 1960, wyciek: 1.5, pola: 3 }),
    kabelAtl: ocean('Kabel podmorski', 'Kabel transatlantycki', [51, -28], 'kabel', { mod: { podatki: 0.03, zwiad: 0.02 } }, { kabel: true, jeden: true, poziomy: ['', 'stacja kablowa', 'węzeł kablowy', 'centrum kablowe'] }),
    dnoClar: ocean('Kopalnia na dnie', 'Strefa Clarion-Clipperton', [13, -138], 'dno', { sur: { kobalt: 2, rzadkie: 1, mangan: 1.3 } }, { od: 1960, dno: true, wyprawa: true, koszt: 1.3, pola: 3, poziomy: ['', 'odwiert próbny', 'kopalnia dna', 'wielka kopalnia dna'] }),
    brzegBotnia: ocean('Mangan przy brzegu', 'Zatoka Botnicka', [62.6, 19.6], 'dno', { sur: { zelazo: 1, mangan: 0.9 } }, { dopoki: 1959, koszt: 0.9, poziomy: ['', 'pogłębiarka', 'kopalnia przybrzeżna', 'wielka kopalnia przybrzeżna'] })
  });

  // Szlaki, kanały i cieśniny: przejscie = opłaty od statków, prowadzący może je zamknąć; trasa = droga lądowa, daje wpływy w krajach po drodze
  const przejscie = (nazwa, p, znak, mod, x) => Object.assign({ o: 'kanaly', grupa: 'Kanały i cieśniny', nazwa, p, przejscie: true, znak, pola: 3, koszt: 1, kor: { mod } }, x);
  const szlak = (nazwa, trasa, x) => Object.assign({ o: 'kanaly', grupa: 'Droga lądowa', nazwa, trasa, p: trasa[Math.floor(trasa.length / 2)], znak: 'szlak', pola: 4, koszt: 0.8, kor: { mod: { kontrakty: 0.04, podatki: 0.008, zaop: 0.03 } }, poziomy: ['', 'pierwszy odcinek', 'czynny szlak', 'wielka magistrala'], powody: ['Zatrzymany pociąg', 'Uszkodzony odcinek szlaku'] }, x);
  Object.assign(Z.SEKTORY, {
    kanSuez: przejscie('Obsługa Kanału Sueskiego', [29.2, 33.6], 'kanal', { podatki: 0.022, kontrakty: 0.01 }, { koszt: 1.2 }),
    kanPanama: przejscie('Obsługa Kanału Panamskiego', [8, -81.2], 'kanal', { podatki: 0.013, sila_flota: 0.02 }, { koszt: 1.1 }),
    kanMalakka: przejscie('Porty przy Malakce', [4.4, 99.6], 'ciesnina', { podatki: 0.01, kontrakty: 0.022 }),
    kanOrmuz: przejscie('Porty przy Ormuzie', [25.2, 57.6], 'ciesnina', { podatki: 0.01, sila_flota: 0.01, zwiad: 0.012 }, { koszt: 0.9 }),
    szlBagdad: szlak('Kolej Bagdadzka', [[41, 29], [37.9, 32.5], [36.2, 37.2], [33.3, 44.4], [30.5, 47.8]], { dopoki: 1959 }),
    szlSyberia: szlak('Kolej Transsyberyjska', [[55.8, 37.6], [56.8, 60.6], [55, 82.9], [52.3, 104.3], [43.1, 131.9]], { od: 1960, dopoki: 1999 }),
    szlJedwab: szlak('Nowy Jedwabny Szlak', [[34.3, 108.9], [43.2, 76.9], [41.3, 69.2], [35.7, 51.4], [41, 29]], { od: 2000 })
  });

  // Wyprawy polarne (1914 i 1936): korzyść na stałe ma pierwszy odkrywca
  const biegun = (nazwa, p, x) => Object.assign({ o: 'bieguny', nazwa, p, wyprawa: true, tylkoWyprawa: true, pola: 0, koszt: 1, kor: { mod: { nauka: 0.05, poparcie: 0.1 }, sur: { nikiel: 0.7 } } }, x);
  Object.assign(Z.SEKTORY, {
    biegunN: biegun('Biegun Północny', [82.5, 0], { ryzyko: 1.6 }),
    biegunS: biegun('Biegun Południowy', [-78.2, 40], { ryzyko: 1.8, koszt: 1.2 }),
    przejscie: biegun('Przejście Północno-Zachodnie', [74.2, -98], { ryzyko: 1.3, kor: { mod: { nauka: 0.02, kontrakty: 0.03 }, sur: { nikiel: 0.7 } } })
  });

  // Arktyka i Grenlandia: lod = potrzebne lodołamacze (topniejący lód zmniejsza wymaganie), szlakN = leży przy Szlaku Północnym, grl = Grenlandia (potrzebne wpływy w kraju)
  const lod = (nazwa, p, l, znak, kor, x) => Object.assign({ o: 'arktyka', grupa: 'Arktyka', nazwa, p, lod: l, znak, pola: 3, koszt: 0.9 + 0.1 * l, radar: true, kor }, x);
  const grl = (nazwa, p, znak, kor, x) => Object.assign({ o: 'arktyka', grupa: 'Grenlandia', grl: true, nazwa, p, znak, pola: 3, koszt: 1, topi: true, kor }, x);
  Object.assign(Z.SEKTORY, {
    svalbard: lod('Svalbard', [78.7, 16], 0, 'badania', { mod: { nauka: 0.05 }, sur: { wegiel: 2, zelazo: 1, nikiel: 0.6 } }, { jeden: true, szlakN: true, badania: true }),
    barents: lod('Morze Barentsa', [73.6, 38], 0, 'ropa', { sur: { ropa: 3, zywnosc: 1, nikiel: 0.5 } }, { szlakN: true, wyciek: 1 }),
    karskie: lod('Morze Karskie', [75.6, 74], 1, 'gaz', { sur: { gaz: 4, ropa: 1, nikiel: 0.8 } }, { szlakN: true, wyciek: 0.7 }),
    basen: lod('Basen Centralny', [83.4, -170], 3, 'rzadkie', { mod: { nauka: 0.05, sila_flota: 0.02 }, sur: { uran: 1, rzadkie: 1, ropa: 2, nikiel: 0.8 } }, { wyprawa: true, pola: 4 }),
    grlPd: grl('Południowe fiordy Grenlandii', [61.6, -46.2], 'rzadkie', { sur: { rzadkie: 2, uran: 1, neodym: 1 } }, { poziomy: ['', 'zwiad geologiczny', 'kopalnia', 'wielka kopalnia'] }),
    grlPn: grl('Daleka Północ Grenlandii', [77.4, -66.5], 'radar', { mod: { sila_lotnictwo: 0.03, zwiad: 0.02 }, sur: { zelazo: 2, zloto: 1, neodym: 0.8 } }, { radar: true, poziomy: ['', 'lotnisko', 'baza lotnicza', 'wielka baza lotnicza'] })
  });

  // Cyberprzestrzeń: sieć w regionie świata (siec = klucz z Z.REGIONY) daje wpływy w jego mniejszych krajach; centrum danych dla jednego mocarstwa
  const siec = (nazwa, region, koszt, mod, dane) => ({ o: 'cyber', nazwa, siec: region, znak: 'siec', pola: 2, koszt, kor: { mod, sur: { dane } } });
  Object.assign(Z.SEKTORY, {
    siecEuropa: siec('Sieć w Europie', 'europa', 1.1, { podatki: 0.02, nauka: 0.03 }, 0.6),
    siecAzja: siec('Sieć w Azji', 'azja', 1, { podatki: 0.01, zwiad: 0.02 }, 0.9),
    siecAfryka: siec('Sieć w Afryce', 'afryka', 0.75, { wplywy: 0.04, zwiad: 0.015 }, 0.45),
    daneIslandia: { o: 'cyber', nazwa: 'Centrum danych na Islandii', p: [65.4, -18.4], znak: 'serwer', jeden: true, pola: 3, koszt: 1.2, kor: { mod: { nauka: 0.08, podatki: 0.015, prad: -0.02 }, sur: { dane: 1.2 } }, poziomy: ['', 'serwerownia', 'centrum danych', 'wielkie centrum danych'] }
  });

  // Antarktyda: kor = badania (zawsze), korSur = surowce spod lodu (po upadku traktatu albo po cichu); iryd z meteorytów zbieranych na lodzie
  const antarktyda = (nazwa, p, korSur, x) => Object.assign({ o: 'antarktyda', nazwa, p, znak: 'badania', stala: true, badania: true, pola: 2, koszt: 1, kor: { mod: { nauka: 0.07 }, sur: { iryd: 0.6 } }, korSur }, x);   // stala: każda baza ma pełne, ustalone korzyści, a wyprawę można wysłać zawsze (js/ekspansja-antarktyda.js)
  Object.assign(Z.SEKTORY, {
    antPolwysep: antarktyda('Półwysep Antarktyczny', [-67.6, -65.5], { ropa: 1.5, zywnosc: 1.5, iryd: 0.4 }, { koszt: 0.85 }),
    antWeddell: antarktyda('Morze Weddella', [-72, -45], { ropa: 2.6, iryd: 0.4 }),
    antMaud: antarktyda('Ziemia Królowej Maud', [-74, 6], { rzadkie: 1.6, uran: 0.6, iryd: 0.8 }, { pola: 3 }),
    antRoss: antarktyda('Morze Rossa', [-75.5, -175], { gaz: 2.4, kobalt: 1.2, iryd: 0.4 })
  });

  // Kosmos: stacja orbitalna (jedna, inni mogą dołączyć), Księżyc i wyprawa na Marsa; bez miejsca na mapie. hel = daje hel-3
  const kosmos = (grupa, nazwa, znak, koszt, kor, x) => Object.assign({ o: 'kosmos', grupa, nazwa, znak, koszt, pola: 2, kor, bezDesantu: true }, x);
  Object.assign(Z.SEKTORY, {
    stacjaNiska: kosmos('Stacja orbitalna', 'Niska orbita', 'stacja', 0.8, { mod: { nauka: 0.13, sila_lotnictwo: 0.03, podatki: 0.02 } }, { stacja: true, jeden: true, bezSporu: true, badania: true, pola: 3, poziomy: ['', 'moduł', 'stacja orbitalna', 'wielka stacja'] }),
    ksBiegun: kosmos('Księżyc', 'Biegun południowy', null, 0.9, { mod: { nauka: 0.07, podatki: 0.02 }, sur: { paliwo: 1, hel3: 0.9 } }, { ksiezyc: true, wyprawa: true, hel: true }),
    ksBurze: kosmos('Księżyc', 'Ocean Burz', null, 1, { sur: { rzadkie: 1, kobalt: 1, hel3: 1.8 } }, { ksiezyc: true, wyprawa: true, hel: true }),
    mars: kosmos('Mars', 'Wyprawa na Marsa', 'mars', 2.4, { mod: { nauka: 0.12, poparcie: 0.3, podatki: 0.04 } }, { mars: true, wyprawa: true, tylkoWyprawa: true, ryzyko: 2, pola: 0 })
  });

  // siła wszystkich korzyści naraz (jedna liczba do dostrajania całej ekspansji)
  Z.SILA_EKSPANSJI = 1.35;
  for (const S of Object.values(Z.SEKTORY)) {
    S.koszt = Math.round(S.koszt * Z.OBSZARY[S.o].eko.koszt * 100) / 100;
    for (const k of [S.kor.mod, S.kor.sur, S.korSur]) if (k) for (const x of Object.keys(k)) k[x] = Math.round(k[x] * Z.SILA_EKSPANSJI * 1000) / 1000;
  }
  // prawdziwe bazy na start – tylko scenariusz „Historyczny 1936” (kod państwa → wyspy z poziomem)
  Z.BAZY_HISTORYCZNE = { '1936h': { 200: { falklandy: 1, diego: 1, sokotra: 1 }, 2: { guam: 1, midway: 1 }, 740: { okinawa: 2 } } };
})(typeof window !== 'undefined' ? window : globalThis);
