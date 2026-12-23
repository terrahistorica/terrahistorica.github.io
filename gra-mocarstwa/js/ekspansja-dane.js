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
    wyspy: { nazwa: 'Wyspy', ikona: '🏝️', od: 0, poziomy: ['', 'mała baza', 'baza', 'duża baza'] }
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

  const wyspa = (nazwa, p, akw, x) => Object.assign({ o: 'wyspy', nazwa, p, akw, jeden: true, koszt: 1, kor: { mod: { podatki: 0.004, sila_flota: 0.01 } } }, x);
  const bezludna = (nazwa, p, akw, x) => Object.assign({ o: 'wyspy', nazwa, p, akw, bezludna: true, sporna: true, miejsc: 3, koszt: 0.45, kor: { mod: { podatki: 0.004 }, sur: { zywnosc: 0.8 } } }, x);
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
  // prawdziwe bazy na start – tylko scenariusz „Historyczny 1936” (kod państwa → wyspy z poziomem)
  Z.BAZY_HISTORYCZNE = { '1936h': { 200: { bermudy: 1, falklandy: 1, wniebowstapienie: 1, helena: 1, diego: 1, andamany: 1 }, 2: { guam: 1, midway: 1, wake: 1 }, 740: { okinawa: 1, truk: 2 }, 220: { martynika: 1 }, 230: { baleary: 1 } } };
})(typeof window !== 'undefined' ? window : globalThis);
