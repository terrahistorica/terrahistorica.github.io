// =============================================================================
//  Dane scenariuszy 1914, 1945 i 1962 dla narzedzia/scenariusze-dawne.js
//  (wynik: mapy/<rok>.geojson i scenariusze/<rok>.js – tych plików nie edytuj ręcznie, tylko ten i uruchom generator)
//
//  Punkt wyjścia: nazwy i właściciele z dane1936.txt (kody terytoriów z mapa-historyczna/lata/<rok>.geojson).
//  Tu są tylko różnice:
//    panstwa      kod → nazwa państwa, które wtedy istniało (jego stolica leży na terytorium o tym samym kodzie)
//    wlasciciele  terytorium → państwo, gdy inne niż w 1936
//    nazwy        terytorium → nazwa, gdy inna niż w 1936
//    podzial      duże państwa podzielone na regiony: [nazwa, prostokąty [dł.min, szer.min, dł.max, szer.max]] – pierwszy region zachowuje kod
//                 państwa (stolica), ostatni bez prostokąta = reszta
//    linki        połączenia morskie przez ocean; poprawki = zmiana rodzaju sąsiedztwa
//  Wszystkie mocarstwa startują równo, tak samo jak w 1936 i 2026.
// =============================================================================
'use strict';
const USA = [['USA – Wschodnie Wybrzeże', [[-85, 24, -66, 48]]], ['USA – Środkowy Zachód', [[-104, 37, -85, 50]]], ['USA – Południe (Teksas)', [[-107, 24, -85, 37]]], ['USA – Zachodnie Wybrzeże', null]];
const USA62 = [USA[0], USA[1], USA[2], ['USA – Zachodnie Wybrzeże', [[-125, 30, -104, 50]]], ['Alaska', [[-180, 50, -129, 73], [170, 50, 180, 73]]], ['Hawaje', null]];
const KANADA = [['Kanada Wschodnia (Ontario, Quebec)', [[-95, 41, -52, 62]]], ['Kanada Zachodnia', [[-141, 48, -95, 60]]], ['Północ Kanady', null]];
const BRAZYLIA = [['Brazylia Południowo-Wschodnia', [[-58, -34, -39, -14]]], ['Brazylia Północno-Wschodnia', [[-48, -14, -34, 0]]], ['Amazonia', null]];
const AUSTRALIA = [['Australia Wschodnia', [[138, -45, 155, -9]]], ['Australia Zachodnia', null]];
const INDIE = b => [['Indie Środkowe i Południowe', [[68, 6, 84, 23]]], ['Indie Północno-Zachodnie (Pendżab)', [[60, 23, 80, 38]]], [b, null]];
const ZSRR = [
  ['Rosja Centralna (Moskwa)', [[28.2, 52, 46, 61]]], ['Kraje nadbałtyckie', [[19, 53.9, 28.2, 60]]], ['Ukraina i Białoruś', [[22, 44, 41, 56]]], ['Kaukaz', [[36, 38, 51, 46]]],
  ['Północ (Leningrad, Archangielsk)', [[26, 61, 66, 82]]], ['Powołże i Ural', [[41, 46, 66, 61]]], ['Azja Środkowa', [[46, 34, 88, 46]]], ['Syberia', [[60, 40, 110, 82]]], ['Daleki Wschód (ZSRR)', [[100, 38, 180, 82], [-180, 50, -168, 73]]]];
const LINKI = [['395', '200'], ['395', '385'], ['2', '200'], ['20', '200'], ['4', '2-4'], ['4', '740'], ['4', '840'], ['585', '580'], ['590', '580'], ['920', '900'], ['140-2', '433'], ['580', '541'], ['2', '220'], ['200', '385']];
// państwa obu Ameryk i kilka innych: te same we wszystkich trzech scenariuszach
const STALE = {
  2: 'Stany Zjednoczone', 20: 'Kanada', 40: 'Kuba', 41: 'Haiti', 42: 'Dominikana', 70: 'Meksyk', 90: 'Gwatemala', 91: 'Honduras', 92: 'Salwador', 93: 'Nikaragua', 94: 'Kostaryka', 95: 'Panama', 100: 'Kolumbia', 101: 'Wenezuela',
  130: 'Ekwador', 135: 'Peru', 140: 'Brazylia', 145: 'Boliwia', 150: 'Paragwaj', 155: 'Chile', 160: 'Argentyna', 165: 'Urugwaj', 210: 'Holandia', 211: 'Belgia', 212: 'Luksemburg', 220: 'Francja', 225: 'Szwajcaria', 230: 'Hiszpania',
  235: 'Portugalia', 325: 'Włochy', 339: 'Albania', 350: 'Grecja', 355: 'Bułgaria', 360: 'Rumunia', 380: 'Szwecja', 385: 'Norwegia', 390: 'Dania', 450: 'Liberia', 530: 'Etiopia', 698: 'Maskat i Oman', 700: 'Afganistan', 710: 'Chiny',
  760: 'Bhutan', 790: 'Nepal', 900: 'Australia', 920: 'Nowa Zelandia' };
const KOLORY = { 255: '#77777f', 260: '#77777f', 265: '#a08a5e', 300: '#8f86c4', 200: '#c0505f', 220: '#4a8fe0', 365: '#a83a3a', 2: '#3b6fd8', 325: '#5fae7a', 740: '#e0c07b', 290: '#d8d8e8', 710: '#d8b23b', 230: '#d8a03b', 640: '#b2463a', 360: '#c9b07a',
  345: '#6a7fb5', 340: '#6a7fb5', 211: '#b38b4a', 210: '#e0893b', 235: '#3f9a5c', 530: '#7c9a4e', 560: '#a3667d', 750: '#e0893b', 770: '#2f6e45', 666: '#8fb8ff', 651: '#c9b07a', 670: '#2e7d4f', 732: '#7aa0d8', 731: '#7a3045', 850: '#b05a4a', 630: '#3f9a5c' };

module.exports = {
  1914: {
    nazwa: 'Wielka Wojna 1914', rok: 1914, kwartal: 1, epoka: '1936', drzewko: '1914', atom: 6, sprzet: '1914', progi: { imperium: 10 }, kolory: KOLORY,
    opis: 'Świat cesarstw i kolonii z początku 1914 roku. Wszystkie państwa startują równo. Znane wydarzenia przychodzą w prawdziwych datach, na przykład zamach w Sarajewie.',
    panstwa: Object.assign({}, STALE, { 200: 'Imperium Brytyjskie', 255: 'Cesarstwo Niemieckie', 300: 'Austro-Węgry', 340: 'Serbia', 341: 'Czarnogóra', 365: 'Imperium Rosyjskie', 560: 'Związek Południowej Afryki', 630: 'Persja', 640: 'Imperium Osmańskie', 670: 'Nadżd', 711: 'Tybet', 740: 'Cesarstwo Japonii', 800: 'Syjam' }),
    wlasciciele: { 395: '390', 460: '255', 470: '255', 510: '255', 565: '255', 912: '255', 651: '200', 694: '640', 730: '740', 7020: '365', 7030: '365' },
    nazwy: { 460: 'Togo Niemieckie', 470: 'Kamerun Niemiecki', 510: 'Niemiecka Afryka Wschodnia', 565: 'Niemiecka Afryka Południowo-Zachodnia', 912: 'Nowa Gwinea Niemiecka', 7020: 'Buchara', 7030: 'Chiwa', 484: 'Kongo Francuskie', 7351: 'Karafuto (Południowy Sachalin)' },
    podzial: {
      2: USA, 20: KANADA, 140: BRAZYLIA, 900: AUSTRALIA, 750: INDIE('Bengal i Birma'),
      365: [['Rosja Centralna (Petersburg, Moskwa)', [[28.3, 52, 46, 60.2]]], ['Finlandia', [[19, 59.6, 31.4, 71]]], ['Królestwo Polskie i Litwa', [[17, 50.4, 24.2, 56], [24.2, 52, 26.6, 56]]], ['Kraje nadbałtyckie', [[20, 55.6, 28.3, 59.8]]], ['Ukraina i Białoruś', [[22, 44, 41, 56]]], ['Kaukaz', [[36, 38, 51, 46]]],
        ['Północ (Archangielsk)', [[26, 60.2, 66, 82]]], ['Powołże i Ural', [[41, 46, 66, 61]]], ['Azja Środkowa', [[46, 34, 88, 46]]], ['Syberia', [[60, 40, 110, 82]]], ['Daleki Wschód Rosji', [[100, 38, 180, 82], [-180, 50, -168, 73]]]],
      300: [['Austria i Czechy', [[9, 46.4, 16.9, 51.3], [16.9, 48.9, 18.8, 51.3]]], ['Galicja', [[18.8, 49.3, 27, 51]]], ['Węgry i Siedmiogród', [[16, 45.7, 27, 49.8]]], ['Chorwacja i Bośnia', [[12.8, 42, 21, 46.6]]]],
      640: [['Anatolia i Tracja (Konstantynopol)', [[25, 36, 36, 42.6], [36, 36.9, 45, 42.6]]], ['Syria i Palestyna', [[33.8, 29, 40.4, 37.5]]], ['Mezopotamia', [[38, 28.8, 49, 38]]], ['Hidżaz i Jemen', null]],
      710: [['Chiny Wschodnie (Pekin, Szanghaj)', [[110, 28, 123, 42]]], ['Chiny Południowe (Kanton)', [[104, 17, 122, 28]]], ['Mandżuria', [[118, 38.5, 136, 54]]], ['Chiny Środkowe (Syczuan)', [[97, 20, 110, 36]]], ['Mongolia', [[87.5, 41.6, 120, 53]]], ['Chiny Zachodnie (Sinciang)', null]]
    },
    linki: LINKI, ciesniny: { ormuz: '630', malakka: '827', suez: '651', bosfor: '640', panama: '95', bab: '681' },
    grywalne: [2, 200, 220, 255, 300, 365, 325, 640, 740, 710, 340, 360, 355, 211, 230, 630, 140, 160, 70, 20, 900, 560]
  },
  1945: {
    nazwa: 'Po wojnie 1945', rok: 1945, kwartal: 4, epoka: '1936', atom: 2, sprzet: '1936', kolory: KOLORY,
    opis: 'Świat z końca 1945 roku: Niemcy podzielone na strefy, kolonie jeszcze istnieją, zaczyna się wyścig atomowy. Wszystkie państwa startują równo. Znane wydarzenia przychodzą w prawdziwych datach.',
    panstwa: Object.assign({}, STALE, { 200: 'Imperium Brytyjskie', 205: 'Irlandia', 260: 'Niemcy – strefy zachodnie', 265: 'Niemcy – strefa radziecka', 290: 'Polska', 305: 'Austria', 310: 'Węgry', 315: 'Czechosłowacja', 345: 'Jugosławia', 365: 'ZSRR', 375: 'Finlandia', 395: 'Islandia', 560: 'Związek Południowej Afryki',
      630: 'Iran', 640: 'Turcja', 645: 'Irak', 651: 'Egipt', 652: 'Syria', 660: 'Liban', 670: 'Arabia Saudyjska', 678: 'Jemen', 711: 'Tybet', 712: 'Mongolia', 730: 'Korea', 740: 'Japonia', 800: 'Syjam' }),
    wlasciciele: { 531: '200', 5200: '200', 620: '200', 713: '710', 7351: '365', 775: '200', '710-3': '710' },
    nazwy: { 531: 'Erytrea (zarząd brytyjski)', 5200: 'Somali Włoskie (zarząd brytyjski)', 620: 'Libia (zarząd brytyjski)', 775: 'Birma', 7351: 'Południowy Sachalin', 730: 'Korea' },
    podzial: {
      2: USA, 20: KANADA, 140: BRAZYLIA, 900: AUSTRALIA, 750: INDIE('Bengal i Asam'), 365: ZSRR,
      710: [['Chiny Wschodnie (Nankin, Szanghaj)', [[110, 26, 123, 40]]], ['Chiny Południowe (Kanton)', [[104, 17, 122, 26]]], ['Mandżuria', [[115, 38.5, 136, 54]]], ['Chiny Środkowe (Syczuan)', [[97, 20, 110, 36]]], ['Chiny Zachodnie (Sinciang)', null]]
    },
    linki: LINKI, ciesniny: { ormuz: '630', malakka: '827', suez: '651', bosfor: '640', panama: '95', bab: '681' },
    grywalne: [2, 200, 220, 365, 710, 290, 325, 740, 640, 345, 380, 225, 230, 630, 651, 670, 140, 160, 70, 20, 900, 560]
  },
  1962: {
    nazwa: 'Zimna wojna 1962', rok: 1962, kwartal: 4, epoka: '2026', drzewko: '1962', ocieplenie: 0.3, sprzet: '1962', progi: { kworum: 0.5 }, kolory: KOLORY,
    opis: 'Świat z końca 1962 roku, w dniach kryzysu kubańskiego. W Afryce i Azji jest wiele nowych państw. Wszystkie państwa startują równo. Znane wydarzenia przychodzą w prawdziwych datach.',
    panstwa: Object.assign({}, STALE, { 51: 'Jamajka', 52: 'Trynidad i Tobago', 200: 'Wielka Brytania', 205: 'Irlandia', 260: 'Niemcy Zachodnie (RFN)', 265: 'Niemcy Wschodnie (NRD)', 290: 'Polska', 305: 'Austria', 310: 'Węgry', 315: 'Czechosłowacja', 345: 'Jugosławia', 352: 'Cypr', 365: 'ZSRR', 375: 'Finlandia', 395: 'Islandia',
      432: 'Mali', 433: 'Senegal', 434: 'Dahomej', 435: 'Mauretania', 436: 'Niger', 437: 'Wybrzeże Kości Słoniowej', 438: 'Gwinea', 439: 'Górna Wolta', 451: 'Sierra Leone', 452: 'Ghana', 461: 'Togo', 471: 'Kamerun', 475: 'Nigeria', 481: 'Gabon', 482: 'Republika Środkowoafrykańska', 483: 'Czad', 484: 'Kongo (Brazzaville)',
      490: 'Kongo (Léopoldville)', 500: 'Uganda', 510: 'Tanganika', 516: 'Burundi', 517: 'Rwanda', 520: 'Somalia', 560: 'Republika Południowej Afryki', 580: 'Madagaskar', 600: 'Maroko', 615: 'Algieria', 616: 'Tunezja', 620: 'Libia', 625: 'Sudan', 630: 'Iran', 640: 'Turcja', 645: 'Irak', 651: 'Egipt', 652: 'Syria', 660: 'Liban', 663: 'Jordania',
      666: 'Izrael', 670: 'Arabia Saudyjska', 678: 'Jemen', 690: 'Kuwejt', 712: 'Mongolia', 713: 'Tajwan', 731: 'Korea Północna', 732: 'Korea Południowa', 740: 'Japonia', 750: 'Indie', 770: 'Pakistan', 775: 'Birma', 780: 'Cejlon', 800: 'Tajlandia', 811: 'Kambodża', 812: 'Laos', 816: 'Wietnam Północny', 817: 'Wietnam Południowy',
      820: 'Malaje', 840: 'Filipiny', 850: 'Indonezja' }),
    wlasciciele: { 550: '200', 581: '220', 609: '230', 830: '200', 851: '850', 910: '900', 6511: '651', 6631: '663', 6801: '200' },
    nazwy: { 550: 'Federacja Rodezji i Niasy', 581: 'Komory', 609: 'Sahara Hiszpańska', 830: 'Singapur', 851: 'Irian Zachodni', 910: 'Papua-Nowa Gwinea', 6511: 'Strefa Gazy', 6631: 'Zachodni Brzeg', 6801: 'Federacja Arabii Południowej', 80: 'Honduras Brytyjski', 565: 'Afryka Południowo-Zachodnia', 696: 'Wybrzeże Traktatowe', 501: 'Kenia' },
    podzial: {
      2: USA62, 20: KANADA, 140: BRAZYLIA, 900: AUSTRALIA, 365: ZSRR, 750: [['Indie Północne (Delhi)', [[68, 23, 98, 37]]], ['Indie Południowe', null]], 770: [['Pakistan Zachodni', [[60, 20, 78, 38]]], ['Pakistan Wschodni', null]],
      710: [['Chiny Wschodnie (Pekin, Szanghaj)', [[110, 28, 123, 42]]], ['Chiny Południowe (Kanton)', [[104, 17, 122, 28]]], ['Mandżuria', [[118, 38.5, 136, 54]]], ['Chiny Środkowe (Syczuan)', [[97, 20, 110, 36]]], ['Chiny Zachodnie (Sinciang, Tybet)', null]]
    },
    poprawki: { '710-2|713': 'm' },   // wysepki Tajwanu przy brzegu Chin: do Tajwanu płynie się morzem
    linki: LINKI.map(l => l.map(x => (x === '4' ? '2-6' : x))), ciesniny: { ormuz: '630', malakka: '850', suez: '651', bosfor: '640', panama: '95', bab: '6801' },
    grywalne: [2, 365, 200, 220, 710, 260, 265, 290, 325, 345, 740, 732, 750, 770, 850, 640, 666, 651, 630, 670, 230, 140, 160, 70, 40, 20, 900, 560]
  }
};
