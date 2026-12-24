// ============================================================================
//  Ukryte scenariusze trybu wyzwań: ta sama mapa, miasta i złoża co 1914, 1945 i 1962, ale prawdziwe siły, sojusze i relacje.
//  Nie widać ich na liście zwykłej gry (ukryty: true). Ten plik można poprawiać ręcznie.
//    sojusze, relacje, sily – jak w scenariusze/1936h.js: gospodarka 0.5 = 1 firma, wojsko 1 = 50 tys. żołnierzy,
//    technologia 1 = 10 tys. naukowców, stabilnosc 1 = 5% poparcia; skarb = mnożnik pieniędzy na start
//  Liczby to przybliżenie: kolejność państw jest prawdziwa, różnice są mniejsze niż w rzeczywistości.
// ============================================================================
(function () {
  const S = window.SCENARIUSZE, U = (id, baza, x) => { S[id] = Object.assign({}, S[baza], { id, dane: baza, historyczny: true, ukryty: true }, x); };

  U('1914h', '1914', {
    nazwa: 'Historyczny 1914', opis: 'Prawdziwe siły i sojusze z początku 1914 roku.',
    sojusze: [
      { nazwa: 'Państwa centralne', czlonkowie: ['255', '300'] },
      { nazwa: 'Ententa', czlonkowie: ['220', '365', '200'] },
      { nazwa: 'Imperium Brytyjskie i dominia', czlonkowie: ['200', '20', '900', '560', '920'] },
      { nazwa: 'Sojusz angielsko-japoński', czlonkowie: ['200', '740'] }
    ],
    wojny: [],
    relacje: [['300', '340', -50], ['300', '365', -40], ['255', '220', -50], ['255', '365', -35], ['255', '200', -25], ['255', '211', 0], ['200', '211', 40], ['220', '211', 40], ['365', '340', 60], ['220', '340', 35], ['200', '340', 20],
      ['300', '325', -10], ['255', '640', 35], ['300', '640', 20], ['365', '640', -40], ['355', '340', -45], ['355', '300', 25], ['360', '365', 15], ['360', '300', -10], ['2', '200', 30], ['2', '220', 25]],
    sily: {
      2: { gospodarka: 2, technologia: 1, wojsko: -2, skarb: 1.5 },
      255: { gospodarka: 1.5, wojsko: 2, technologia: 1, stabilnosc: 1 },
      200: { gospodarka: 1.5, wojsko: 0.5, technologia: 1, skarb: 1.4 },
      220: { gospodarka: 1, wojsko: 1.5, technologia: 0.5 },
      365: { gospodarka: 0.5, wojsko: 2.5, technologia: -0.5, stabilnosc: -2 },
      300: { gospodarka: 0.5, wojsko: 1, stabilnosc: -1 },
      325: { wojsko: 0.5 }, 640: { gospodarka: -1, wojsko: 0.5, technologia: -1, stabilnosc: -1 }, 740: { gospodarka: 0.5, wojsko: 1 },
      710: { gospodarka: -1.5, technologia: -1, stabilnosc: -2 },
      340: { gospodarka: -1.5, wojsko: 0.5, stabilnosc: 2, skarb: 0.8 }, 211: { gospodarka: 0.5, wojsko: -0.5, stabilnosc: 1 },
      360: { gospodarka: -1 }, 355: { gospodarka: -1, wojsko: 0.5 }, 630: { gospodarka: -2, wojsko: -1, technologia: -1 }, 230: { gospodarka: -0.5, stabilnosc: -1 },
      140: { gospodarka: -0.5, wojsko: -1 }, 160: { wojsko: -1 }, 70: { gospodarka: -1, stabilnosc: -2 }, 20: { wojsko: -1 }, 900: { wojsko: -1 }, 560: { wojsko: -1 }
    }
  });

  U('1945h', '1945', {
    nazwa: 'Historyczny 1945', opis: 'Prawdziwe siły i relacje z końca drugiej wojny światowej.',
    sojusze: [
      { nazwa: 'Wspólnota Brytyjska', czlonkowie: ['200', '20', '900', '560', '920'] },
      { nazwa: 'ZSRR – Polska', czlonkowie: ['365', '290'] },
      { nazwa: 'ZSRR – Jugosławia', czlonkowie: ['365', '345'] },
      { nazwa: 'ZSRR – Mongolia', czlonkowie: ['365', '712'] }
    ],
    wojny: [],
    relacje: [['2', '365', -25], ['200', '365', -20], ['2', '200', 60], ['2', '220', 40], ['200', '220', 40], ['2', '20', 60], ['2', '740', 20], ['365', '740', -30], ['710', '740', -50], ['2', '710', 25], ['365', '640', -40], ['365', '630', -20], ['2', '640', 30], ['2', '900', 40], ['2', '70', 30], ['2', '140', 30]],
    sily: {
      2: { gospodarka: 2.5, wojsko: 1, technologia: 1.5, stabilnosc: 1, skarb: 1.8 },
      365: { gospodarka: 1.5, wojsko: 3, technologia: 0.5, skarb: 1.2 },
      200: { gospodarka: 0.5, wojsko: 0.5, technologia: 1, skarb: 0.7 }, 220: { gospodarka: -0.5, stabilnosc: -1, skarb: 0.7 },
      710: { gospodarka: -1.5, wojsko: 1.5, technologia: -1, stabilnosc: -2 }, 740: { gospodarka: -0.5, wojsko: -2, technologia: 0.5, skarb: 0.9 },
      325: { gospodarka: -0.5, wojsko: -1, stabilnosc: -1 }, 290: { gospodarka: -1, stabilnosc: -1, skarb: 0.7 }, 345: { gospodarka: -1, wojsko: 1 },
      640: { gospodarka: -0.5 }, 230: { gospodarka: -0.5 }, 380: { gospodarka: 0.5 }, 225: { gospodarka: 0.5, wojsko: -1, skarb: 1.3 }, 20: { gospodarka: 1 }, 900: { gospodarka: 0.5, wojsko: -0.5 },
      630: { gospodarka: -1.5, wojsko: -1 }, 651: { gospodarka: -1, wojsko: -1 }, 670: { gospodarka: -1.5, wojsko: -1.5 }, 140: { wojsko: -1 }, 160: { wojsko: -0.5 }, 70: { gospodarka: -0.5, wojsko: -1 }, 560: { gospodarka: -0.5, wojsko: -1 }
    }
  });

  U('1962h', '1962', {
    nazwa: 'Historyczny 1962', opis: 'Prawdziwe siły i sojusze z czasu zimnej wojny.',
    sojusze: [
      { nazwa: 'NATO', czlonkowie: ['2', '20', '200', '220', '325', '260', '640', '210', '211', '212', '235', '385', '390', '350', '395'] },
      { nazwa: 'Układ Warszawski', czlonkowie: ['365', '290', '265', '310', '315', '355', '360'] },
      { nazwa: 'ZSRR – Kuba', czlonkowie: ['365', '40'] },
      { nazwa: 'Stany Zjednoczone – Japonia', czlonkowie: ['2', '740'] },
      { nazwa: 'Stany Zjednoczone – Korea Południowa', czlonkowie: ['2', '732'] },
      { nazwa: 'Stany Zjednoczone, Australia i Nowa Zelandia', czlonkowie: ['2', '900', '920'] }
    ],
    wojny: [],
    relacje: [['2', '365', -45], ['2', '40', -60], ['2', '710', -45], ['365', '710', -10], ['365', '200', -30], ['365', '220', -20], ['365', '260', -40], ['260', '265', -50], ['2', '750', 15], ['365', '750', 30], ['750', '770', -40], ['750', '710', -40], ['770', '2', 25], ['666', '651', -50], ['2', '666', 30], ['365', '651', 30], ['2', '630', 35], ['2', '670', 25], ['345', '365', 0], ['345', '2', 15]],
    sily: {
      2: { gospodarka: 2, wojsko: 1.5, technologia: 1.5, stabilnosc: 1, skarb: 1.6 },
      365: { gospodarka: 1.5, wojsko: 2.5, technologia: 1.5, skarb: 1.2 },
      200: { gospodarka: 0.5, technologia: 0.5 }, 220: { gospodarka: 0.5, technologia: 0.5 }, 260: { gospodarka: 1 }, 740: { gospodarka: 1, wojsko: -1 },
      710: { gospodarka: -1, wojsko: 2, technologia: -0.5, stabilnosc: -1 }, 265: { wojsko: 0.5 }, 290: { gospodarka: -0.5 }, 40: { gospodarka: -1.5, stabilnosc: 1, skarb: 0.7 },
      732: { gospodarka: -1, wojsko: 1 }, 750: { gospodarka: -1, wojsko: 1 }, 770: { gospodarka: -1.5, wojsko: 0.5 }, 850: { gospodarka: -1.5 }, 651: { gospodarka: -1, wojsko: 0.5 }, 666: { gospodarka: -1, wojsko: 1 },
      630: { gospodarka: -1 }, 670: { gospodarka: -1, wojsko: -1 }, 345: { gospodarka: -0.5 }, 640: { gospodarka: -1, wojsko: 0.5 }, 230: { gospodarka: -0.5 }, 560: { gospodarka: -0.5 }, 70: { gospodarka: -0.5, wojsko: -1 }, 140: { wojsko: -0.5 }, 20: { gospodarka: 0.5 }, 900: { gospodarka: 0.5, wojsko: -0.5 }
    }
  });
})();
