// ============================================================================
//  Scenariusz „1936 historyczny”: mapa, miasta, złoża i eksport jak w zwykłym 1936, ale prawdziwe sojusze, relacje, wojna i siły.
//  Ten plik można poprawiać ręcznie. Wydarzenia z datami: js/epoki.js.
//    sojusze   członkowie = kody państw ze scenariusza 1936
//    relacje   [państwo, państwo, −100…100]
//    sily      różnica wobec równego startu, w krokach jak w bonusy-stale.js: gospodarka 0.5 = 1 firma, wojsko 1 = 50 tys. żołnierzy,
//              technologia 1 = 10 tys. naukowców, stabilnosc 1 = 5% poparcia; skarb = mnożnik pieniędzy na start
//  Liczby „sily” to przybliżenie: kolejność państw jest prawdziwa, różnice są mniejsze niż w rzeczywistości, żeby dało się grać każdym.
// ============================================================================
window.SCENARIUSZE['1936h'] = Object.assign({}, window.SCENARIUSZE['1936'], {
  id: '1936h', dane: '1936', epoka: '1936', historyczny: true, nazwa: 'Historyczny 1936', rok: 1936, kwartal: 1,
  opis: 'Ta sama mapa ze stycznia 1936 roku, ale start nie jest równy: prawdziwe sojusze, relacje, siły i wojna Włoch z Etiopią. Wydarzenia przychodzą w prawdziwym czasie, a państwa komputera mogą zacząć znane z historii wojny.',
  sojusze: [
    { nazwa: 'Sojusz polsko-francuski', czlonkowie: ['290', '220'] },
    { nazwa: 'Sojusz polsko-rumuński', czlonkowie: ['290', '360'] },
    { nazwa: 'Mała Ententa', czlonkowie: ['315', '360', '345'] },
    { nazwa: 'Francja – Czechosłowacja', czlonkowie: ['220', '315'] },
    { nazwa: 'Pakt francusko-radziecki', czlonkowie: ['220', '365'] },
    { nazwa: 'ZSRR – Czechosłowacja', czlonkowie: ['365', '315'] },
    { nazwa: 'ZSRR – Mongolia', czlonkowie: ['365', '712'] },
    { nazwa: 'Wspólnota Brytyjska', czlonkowie: ['200', '20', '900', '920', '560'] },
    { nazwa: 'Ententa Bałkańska', czlonkowie: ['350', '640', '360', '345'] },
    { nazwa: 'Sojusz angielsko-portugalski', czlonkowie: ['200', '235'] },
    { nazwa: 'Wielka Brytania – Irak', czlonkowie: ['200', '645'] },
    { nazwa: 'Wielka Brytania – Egipt', czlonkowie: ['200', '651'] }
  ],
  wojny: [['325', '530']],
  relacje: [
    ['255', '220', -40], ['255', '365', -60], ['255', '290', 10], ['255', '315', -40], ['255', '305', 20], ['255', '325', 30], ['255', '310', 30], ['255', '740', 15],
    ['325', '305', 30], ['325', '310', 40], ['310', '315', -40], ['310', '360', -40], ['310', '345', -30], ['740', '710', -60], ['740', '365', -40], ['740', '2', -20],
    ['200', '220', 50], ['2', '200', 40], ['2', '220', 30], ['365', '290', -30], ['290', '368', -40], ['290', '315', -20], ['200', '325', -30], ['220', '325', -20], ['355', '360', -20], ['355', '350', -20]
  ],
  sily: {
    2: { gospodarka: 2, technologia: 1, wojsko: -1, skarb: 1.5 },          // Stany Zjednoczone
    365: { gospodarka: 1, wojsko: 3, stabilnosc: -1 },                     // ZSRR
    255: { gospodarka: 1.5, wojsko: 2, technologia: 1, stabilnosc: 1 },    // Niemcy
    200: { gospodarka: 1.5, technologia: 1, skarb: 1.3 },                  // Imperium Brytyjskie
    220: { gospodarka: 1, wojsko: 2, technologia: 1, stabilnosc: -1 },     // Francja
    740: { gospodarka: 1, wojsko: 1 },                                     // Cesarstwo Japonii
    325: { gospodarka: 0.5, wojsko: 1, skarb: 0.8 },                       // Włochy
    710: { gospodarka: -1, wojsko: 2, technologia: -1, stabilnosc: -1 },   // Chiny
    290: { wojsko: 1, skarb: 0.9 },                                        // Polska
    20: { gospodarka: 0.5, wojsko: -2 },                                   // Kanada
    225: { gospodarka: 0.5, wojsko: -1, skarb: 1.2 },                      // Szwajcaria
    230: { gospodarka: -0.5, stabilnosc: -2 },                             // Hiszpania
    640: { gospodarka: -0.5, technologia: -1 },                            // Turcja
    140: { gospodarka: -0.5, wojsko: -1 },                                 // Brazylia
    160: { wojsko: -1 },                                                   // Argentyna
    70: { gospodarka: -0.5, wojsko: -1 },                                  // Meksyk
    900: { wojsko: -2 },                                                   // Australia
    560: { gospodarka: -0.5, wojsko: -2 },                                 // Związek Południowej Afryki
    305: { gospodarka: -0.5, wojsko: -2, stabilnosc: -1 },                 // Austria
    630: { gospodarka: -1.5, wojsko: -1, technologia: -1 },                // Iran
    651: { gospodarka: -1, wojsko: -2, technologia: -1 },                  // Egipt
    670: { gospodarka: -2, wojsko: -2, technologia: -1, skarb: 0.7 },      // Arabia Saudyjska
    315: { gospodarka: 1, wojsko: 1 },                                     // Czechosłowacja
    211: { gospodarka: 1 }, 380: { gospodarka: 1 }, 210: { gospodarka: 1 },   // Belgia, Szwecja, Holandia
    530: { gospodarka: -2, technologia: -1 }                               // Etiopia
  }
});
