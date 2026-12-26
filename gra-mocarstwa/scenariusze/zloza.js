// =============================================================================
//  zloza.js — ZŁOŻA MOCARSTW (jak wydajne są ich kopalnie)
// =============================================================================
//  SZACUNEK z ogólnej wiedzy, bez sprawdzania w źródłach – popraw swoimi danymi.
//
//  JAK CZYTAĆ
//    scenariusz → mocarstwo → { surowiec: wielkość złoża }
//
//    wielkość złoża   0–5, liczy się dla wszystkich kopalń tego surowca w państwie:
//        0  brak       – kopalni tego surowca nie da się zbudować (surowiec trzeba
//                        kupić w kontraktach, na czarnym rynku albo zdobyć złoże)
//        1  ubogie     – kopalnia wydobywa 50% zwykłej ilości
//        2  małe       – 75%
//        3  średnie    – 100%
//        4  bogate     – 125%
//        5  ogromne    – 150%
//    (mnożniki ustawia się w js/logika.js: ZASADY.zloza)
//
//  WAŻNE
//    • Start zostaje równy: złoże samo nic nie daje, dopiero kopalnia na nim.
//    • Surowiec pominięty w wierszu = 0 (brak złoża).
//    • 1936: liczy się całe imperium w granicach z 1936 r. (kolonie, Mandżukuo…),
//      a złoża takie, jakie wtedy znano i eksploatowano. „Metale rzadkie” to
//      wolfram, cyna, chrom i podobne; „uran” – rudy uranu i radu.
//    • Zwykłych państw (nie mocarstw) tu nie ma – budują kopalnie bez ograniczeń,
//      a ich eksport opisuje plik scenariusze/eksport.js.
//    • Mocarstwo, które zdobędzie terytorium eksportera z eksport.js, może odtąd
//      budować kopalnie tego surowca (złoże średnie).
//
//  JAK POPRAWIAĆ
//    zmiana liczby      ropa: 5  →  ropa: 4
//    Po zmianie: node narzedzia/testy.js
// =============================================================================
window.ZLOZA = {

  // ---------------------------------------------------------------------------
  '2026': {
    //                                 węgiel     ropa     gaz     ruda żelaza  uran     metale rzadkie  kobalt     złoto     boksyt
    USA: /* Stany Zjednoczone */   { wegiel: 5, ropa: 5, gaz: 5, zelazo: 3, uran: 3, rzadkie: 3, kobalt: 1, zloto: 4, boksyt: 1 },
    CHN: /* Chiny */               { wegiel: 5, ropa: 3, gaz: 3, zelazo: 4, uran: 2, rzadkie: 5, kobalt: 1, zloto: 4, boksyt: 4 },
    RUS: /* Rosja */               { wegiel: 5, ropa: 5, gaz: 5, zelazo: 5, uran: 3, rzadkie: 3, kobalt: 3, zloto: 5, boksyt: 3 },
    UKR: /* Ukraina */             { wegiel: 4, ropa: 1, gaz: 2, zelazo: 5, uran: 3, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 1 },
    ISR: /* Izrael */              { wegiel: 0, ropa: 1, gaz: 3, zelazo: 0, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    IRN: /* Iran */                { wegiel: 2, ropa: 5, gaz: 5, zelazo: 3, uran: 2, rzadkie: 1, kobalt: 0, zloto: 2, boksyt: 2 },
    PAK: /* Pakistan */            { wegiel: 3, ropa: 1, gaz: 3, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 1 },
    IND: /* Indie */               { wegiel: 5, ropa: 2, gaz: 2, zelazo: 5, uran: 2, rzadkie: 3, kobalt: 1, zloto: 1, boksyt: 4 },
    GBR: /* Wielka Brytania */     { wegiel: 2, ropa: 3, gaz: 3, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 0 },
    FRA: /* Francja */             { wegiel: 1, ropa: 1, gaz: 1, zelazo: 2, uran: 1, rzadkie: 0, kobalt: 2, zloto: 2, boksyt: 1 },   // kobalt: Nowa Kaledonia, złoto: Gujana
    DEU: /* Niemcy */              { wegiel: 4, ropa: 1, gaz: 1, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 0, zloto: 0, boksyt: 0 },
    POL: /* Polska */              { wegiel: 5, ropa: 1, gaz: 2, zelazo: 1, uran: 1, rzadkie: 0, kobalt: 1, zloto: 1, boksyt: 0 },
    ITA: /* Włochy */              { wegiel: 1, ropa: 2, gaz: 2, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 1 },
    JPN: /* Japonia */             { wegiel: 1, ropa: 0, gaz: 1, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 2, boksyt: 0 },
    TUR: /* Turcja */              { wegiel: 3, ropa: 1, gaz: 2, zelazo: 2, uran: 1, rzadkie: 3, kobalt: 1, zloto: 3, boksyt: 2 },
    BRA: /* Brazylia */            { wegiel: 1, ropa: 4, gaz: 2, zelazo: 5, uran: 3, rzadkie: 4, kobalt: 2, zloto: 3, boksyt: 5 },
    KOR: /* Korea Południowa */    { wegiel: 1, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 0 },
    IDN: /* Indonezja */           { wegiel: 5, ropa: 3, gaz: 4, zelazo: 2, uran: 1, rzadkie: 2, kobalt: 4, zloto: 4, boksyt: 5 },
    SAU: /* Arabia Saudyjska */    { wegiel: 0, ropa: 5, gaz: 5, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 3 },
    EGY: /* Egipt */               { wegiel: 1, ropa: 3, gaz: 4, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 0 },
    AUS: /* Australia */           { wegiel: 5, ropa: 2, gaz: 4, zelazo: 5, uran: 5, rzadkie: 4, kobalt: 4, zloto: 5, boksyt: 5 },
    ARG: /* Argentyna */           { wegiel: 1, ropa: 4, gaz: 4, zelazo: 1, uran: 2, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 0 },
    ZAF: /* RPA */                 { wegiel: 5, ropa: 0, gaz: 1, zelazo: 4, uran: 3, rzadkie: 4, kobalt: 1, zloto: 5, boksyt: 1 },   // chrom, platyna
    CAN: /* Kanada */              { wegiel: 3, ropa: 5, gaz: 4, zelazo: 4, uran: 5, rzadkie: 2, kobalt: 3, zloto: 4, boksyt: 0 },   // piaski roponośne
    MEX: /* Meksyk */              { wegiel: 2, ropa: 4, gaz: 3, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 4, boksyt: 1 },
    ESP: /* Hiszpania */           { wegiel: 1, ropa: 0, gaz: 0, zelazo: 1, uran: 1, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 1 },   // wolfram
    CHE: /* Szwajcaria */          { wegiel: 1, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    ARE: /* ZEA */                 { wegiel: 0, ropa: 5, gaz: 4, zelazo: 0, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    AUT: /* Austria */             { wegiel: 1, ropa: 1, gaz: 1, zelazo: 2, uran: 0, rzadkie: 2, kobalt: 0, zloto: 0, boksyt: 1 },   // Erzberg, wolfram
    VNM: /* Wietnam */             { wegiel: 4, ropa: 2, gaz: 2, zelazo: 2, uran: 1, rzadkie: 4, kobalt: 0, zloto: 1, boksyt: 5 }    // metale ziem rzadkich
  },

  // ---------------------------------------------------------------------------
  '1936': {
    2:   /* Stany Zjednoczone */   { wegiel: 5, ropa: 5, gaz: 5, zelazo: 5, uran: 3, rzadkie: 2, kobalt: 1, zloto: 4, boksyt: 3 },
    710: /* Chiny */               { wegiel: 4, ropa: 1, gaz: 1, zelazo: 3, uran: 0, rzadkie: 5, kobalt: 0, zloto: 2, boksyt: 2 },   // wolfram, cyna, antymon
    365: /* ZSRR */                { wegiel: 5, ropa: 5, gaz: 3, zelazo: 5, uran: 1, rzadkie: 2, kobalt: 1, zloto: 5, boksyt: 3 },
    630: /* Iran */                { wegiel: 1, ropa: 5, gaz: 2, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 1 },
    200: /* Imperium Brytyjskie */ { wegiel: 5, ropa: 2, gaz: 1, zelazo: 4, uran: 1, rzadkie: 4, kobalt: 3, zloto: 4, boksyt: 4 },   // cyna Malajów, wolfram Birmy, kobalt Rodezji Płn.
    220: /* Francja */             { wegiel: 3, ropa: 1, gaz: 0, zelazo: 5, uran: 1, rzadkie: 2, kobalt: 3, zloto: 2, boksyt: 5 },   // ruda Lotaryngii, kobalt Maroka i Nowej Kaledonii
    255: /* Niemcy (III Rzesza) */ { wegiel: 5, ropa: 1, gaz: 1, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 1, zloto: 0, boksyt: 1 },
    290: /* Polska */              { wegiel: 4, ropa: 2, gaz: 2, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },   // ropa Borysławia, gaz Daszawy
    325: /* Włochy */              { wegiel: 1, ropa: 0, gaz: 1, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 3 },
    740: /* Cesarstwo Japonii */   { wegiel: 4, ropa: 1, gaz: 0, zelazo: 3, uran: 0, rzadkie: 2, kobalt: 0, zloto: 3, boksyt: 1 },   // z Koreą i Mandżukuo
    640: /* Turcja */              { wegiel: 3, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 2, kobalt: 0, zloto: 0, boksyt: 1 },   // chrom
    140: /* Brazylia */            { wegiel: 1, ropa: 0, gaz: 0, zelazo: 4, uran: 0, rzadkie: 2, kobalt: 0, zloto: 3, boksyt: 2 },
    670: /* Arabia Saudyjska */    { wegiel: 0, ropa: 4, gaz: 1, zelazo: 0, uran: 0, rzadkie: 0, kobalt: 0, zloto: 2, boksyt: 0 },   // ropę odkryto w 1938 r.
    651: /* Egipt */               { wegiel: 0, ropa: 2, gaz: 0, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 0 },
    900: /* Australia */           { wegiel: 4, ropa: 0, gaz: 0, zelazo: 3, uran: 1, rzadkie: 2, kobalt: 1, zloto: 5, boksyt: 3 },
    160: /* Argentyna */           { wegiel: 1, ropa: 3, gaz: 2, zelazo: 0, uran: 0, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 0 },   // wolfram
    560: /* Zw. Płd. Afryki */     { wegiel: 4, ropa: 0, gaz: 0, zelazo: 2, uran: 1, rzadkie: 3, kobalt: 0, zloto: 5, boksyt: 1 },   // chrom
    20: /* Kanada */               { wegiel: 3, ropa: 2, gaz: 2, zelazo: 2, uran: 4, rzadkie: 2, kobalt: 3, zloto: 5, boksyt: 0 },   // rad z Great Bear Lake, kobalt z Ontario
    70: /* Meksyk */               { wegiel: 1, ropa: 4, gaz: 2, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 1 },
    230: /* Hiszpania */           { wegiel: 2, ropa: 0, gaz: 0, zelazo: 4, uran: 0, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 0 },   // wolfram, rtęć
    225: /* Szwajcaria */          { wegiel: 1, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    305: /* Austria */             { wegiel: 2, ropa: 1, gaz: 0, zelazo: 3, uran: 0, rzadkie: 1, kobalt: 0, zloto: 0, boksyt: 0 }
  },

  // ---------------------------------------------------------------------------
  '1914': {
    2: /* Stany Zjednoczone */                { wegiel: 5, ropa: 5, gaz: 5, zelazo: 5, uran: 3, rzadkie: 2, kobalt: 1, zloto: 4, boksyt: 3 },
    200: /* Imperium Brytyjskie */              { wegiel: 5, ropa: 2, gaz: 1, zelazo: 4, uran: 1, rzadkie: 4, kobalt: 3, zloto: 4, boksyt: 4 },
    220: /* Francja */                          { wegiel: 3, ropa: 0, gaz: 0, zelazo: 4, uran: 1, rzadkie: 2, kobalt: 3, zloto: 2, boksyt: 5 },
    255: /* Cesarstwo Niemieckie */             { wegiel: 5, ropa: 1, gaz: 0, zelazo: 4, uran: 1, rzadkie: 2, kobalt: 1, zloto: 1, boksyt: 1 },
    300: /* Austro-Węgry */                     { wegiel: 4, ropa: 4, gaz: 2, zelazo: 3, uran: 4, rzadkie: 1, kobalt: 1, zloto: 2, boksyt: 4 },
    365: /* Imperium Rosyjskie */               { wegiel: 5, ropa: 5, gaz: 2, zelazo: 5, uran: 1, rzadkie: 3, kobalt: 0, zloto: 5, boksyt: 3 },
    325: /* Włochy */                           { wegiel: 1, ropa: 0, gaz: 1, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 1, boksyt: 3 },
    640: /* Imperium Osmańskie */               { wegiel: 2, ropa: 3, gaz: 1, zelazo: 1, uran: 0, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 1 },
    740: /* Cesarstwo Japonii */                { wegiel: 3, ropa: 1, gaz: 0, zelazo: 2, uran: 0, rzadkie: 2, kobalt: 0, zloto: 3, boksyt: 1 },
    710: /* Chiny */                            { wegiel: 5, ropa: 1, gaz: 1, zelazo: 4, uran: 0, rzadkie: 5, kobalt: 0, zloto: 2, boksyt: 2 },
    340: /* Serbia */                           { wegiel: 2, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 2, kobalt: 0, zloto: 3, boksyt: 0 },
    360: /* Rumunia */                          { wegiel: 1, ropa: 5, gaz: 4, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 2, boksyt: 2 },
    355: /* Bułgaria */                         { wegiel: 2, ropa: 0, gaz: 0, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 0 },
    211: /* Belgia */                           { wegiel: 4, ropa: 0, gaz: 0, zelazo: 1, uran: 4, rzadkie: 2, kobalt: 5, zloto: 2, boksyt: 1 },
    230: /* Hiszpania */                        { wegiel: 2, ropa: 0, gaz: 0, zelazo: 4, uran: 0, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 0 },
    630: /* Persja */                           { wegiel: 1, ropa: 5, gaz: 2, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 1 },
    140: /* Brazylia */                         { wegiel: 1, ropa: 0, gaz: 0, zelazo: 4, uran: 0, rzadkie: 2, kobalt: 0, zloto: 3, boksyt: 2 },
    160: /* Argentyna */                        { wegiel: 1, ropa: 3, gaz: 2, zelazo: 0, uran: 0, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 0 },
    70: /* Meksyk */                           { wegiel: 1, ropa: 5, gaz: 2, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 4, boksyt: 1 },
    20: /* Kanada */                           { wegiel: 3, ropa: 2, gaz: 2, zelazo: 2, uran: 2, rzadkie: 2, kobalt: 4, zloto: 4, boksyt: 0 },
    900: /* Australia */                        { wegiel: 4, ropa: 0, gaz: 0, zelazo: 3, uran: 2, rzadkie: 2, kobalt: 1, zloto: 5, boksyt: 3 },
    560: /* Związek Południowej Afryki */       { wegiel: 4, ropa: 0, gaz: 0, zelazo: 2, uran: 1, rzadkie: 3, kobalt: 0, zloto: 5, boksyt: 1 }
  },

  // ---------------------------------------------------------------------------
  '1945': {
    2: /* Stany Zjednoczone */                { wegiel: 5, ropa: 5, gaz: 5, zelazo: 5, uran: 3, rzadkie: 2, kobalt: 1, zloto: 4, boksyt: 3 },
    200: /* Imperium Brytyjskie */              { wegiel: 5, ropa: 3, gaz: 1, zelazo: 4, uran: 1, rzadkie: 4, kobalt: 3, zloto: 4, boksyt: 4 },
    220: /* Francja */                          { wegiel: 3, ropa: 1, gaz: 1, zelazo: 5, uran: 1, rzadkie: 2, kobalt: 3, zloto: 2, boksyt: 5 },
    365: /* ZSRR */                             { wegiel: 5, ropa: 5, gaz: 3, zelazo: 5, uran: 2, rzadkie: 3, kobalt: 1, zloto: 5, boksyt: 3 },
    710: /* Chiny */                            { wegiel: 5, ropa: 1, gaz: 1, zelazo: 4, uran: 1, rzadkie: 5, kobalt: 0, zloto: 2, boksyt: 2 },
    290: /* Polska */                           { wegiel: 5, ropa: 1, gaz: 1, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 1, zloto: 0, boksyt: 0 },
    325: /* Włochy */                           { wegiel: 1, ropa: 1, gaz: 2, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 3 },
    740: /* Japonia */                          { wegiel: 2, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 2, boksyt: 1 },
    640: /* Turcja */                           { wegiel: 3, ropa: 0, gaz: 0, zelazo: 2, uran: 0, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 1 },
    345: /* Jugosławia */                       { wegiel: 2, ropa: 1, gaz: 1, zelazo: 2, uran: 1, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 4 },
    380: /* Szwecja */                          { wegiel: 1, ropa: 0, gaz: 0, zelazo: 5, uran: 2, rzadkie: 2, kobalt: 1, zloto: 2, boksyt: 0 },
    225: /* Szwajcaria */                       { wegiel: 1, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    230: /* Hiszpania */                        { wegiel: 2, ropa: 0, gaz: 0, zelazo: 4, uran: 1, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 0 },
    630: /* Iran */                             { wegiel: 1, ropa: 5, gaz: 3, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 1 },
    651: /* Egipt */                            { wegiel: 0, ropa: 3, gaz: 1, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 0 },
    670: /* Arabia Saudyjska */                 { wegiel: 0, ropa: 5, gaz: 2, zelazo: 0, uran: 0, rzadkie: 0, kobalt: 0, zloto: 2, boksyt: 0 },
    140: /* Brazylia */                         { wegiel: 1, ropa: 0, gaz: 0, zelazo: 5, uran: 1, rzadkie: 3, kobalt: 0, zloto: 3, boksyt: 3 },
    160: /* Argentyna */                        { wegiel: 1, ropa: 3, gaz: 2, zelazo: 1, uran: 1, rzadkie: 2, kobalt: 0, zloto: 1, boksyt: 0 },
    70: /* Meksyk */                           { wegiel: 1, ropa: 4, gaz: 3, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 1 },
    20: /* Kanada */                           { wegiel: 3, ropa: 3, gaz: 3, zelazo: 3, uran: 5, rzadkie: 2, kobalt: 3, zloto: 5, boksyt: 0 },
    900: /* Australia */                        { wegiel: 5, ropa: 0, gaz: 0, zelazo: 4, uran: 2, rzadkie: 3, kobalt: 1, zloto: 5, boksyt: 3 },
    560: /* Związek Południowej Afryki */       { wegiel: 5, ropa: 0, gaz: 0, zelazo: 3, uran: 3, rzadkie: 4, kobalt: 0, zloto: 5, boksyt: 1 }
  },

  // ---------------------------------------------------------------------------
  '1962': {
    2: /* Stany Zjednoczone */                { wegiel: 5, ropa: 5, gaz: 5, zelazo: 4, uran: 4, rzadkie: 3, kobalt: 1, zloto: 4, boksyt: 3 },
    365: /* ZSRR */                             { wegiel: 5, ropa: 5, gaz: 5, zelazo: 5, uran: 4, rzadkie: 4, kobalt: 2, zloto: 5, boksyt: 3 },
    200: /* Wielka Brytania */                  { wegiel: 4, ropa: 1, gaz: 2, zelazo: 2, uran: 0, rzadkie: 2, kobalt: 2, zloto: 1, boksyt: 1 },
    220: /* Francja */                          { wegiel: 3, ropa: 1, gaz: 3, zelazo: 4, uran: 3, rzadkie: 1, kobalt: 3, zloto: 1, boksyt: 4 },
    710: /* Chiny */                            { wegiel: 5, ropa: 2, gaz: 2, zelazo: 4, uran: 2, rzadkie: 5, kobalt: 1, zloto: 2, boksyt: 3 },
    260: /* Niemcy Zachodnie (RFN) */           { wegiel: 5, ropa: 2, gaz: 2, zelazo: 2, uran: 1, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 1 },
    265: /* Niemcy Wschodnie (NRD) */           { wegiel: 4, ropa: 0, gaz: 1, zelazo: 1, uran: 5, rzadkie: 1, kobalt: 1, zloto: 0, boksyt: 0 },
    290: /* Polska */                           { wegiel: 5, ropa: 1, gaz: 2, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 1, zloto: 0, boksyt: 0 },
    325: /* Włochy */                           { wegiel: 1, ropa: 1, gaz: 3, zelazo: 1, uran: 0, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 3 },
    345: /* Jugosławia */                       { wegiel: 3, ropa: 2, gaz: 2, zelazo: 2, uran: 1, rzadkie: 3, kobalt: 0, zloto: 2, boksyt: 4 },
    740: /* Japonia */                          { wegiel: 3, ropa: 0, gaz: 1, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 0, zloto: 2, boksyt: 1 },
    732: /* Korea Południowa */                 { wegiel: 2, ropa: 0, gaz: 0, zelazo: 1, uran: 0, rzadkie: 3, kobalt: 0, zloto: 2, boksyt: 0 },
    750: /* Indie */                            { wegiel: 4, ropa: 2, gaz: 1, zelazo: 5, uran: 1, rzadkie: 3, kobalt: 0, zloto: 2, boksyt: 4 },
    770: /* Pakistan */                         { wegiel: 2, ropa: 1, gaz: 4, zelazo: 1, uran: 1, rzadkie: 1, kobalt: 0, zloto: 0, boksyt: 0 },
    850: /* Indonezja */                        { wegiel: 2, ropa: 5, gaz: 3, zelazo: 1, uran: 0, rzadkie: 4, kobalt: 1, zloto: 2, boksyt: 4 },
    640: /* Turcja */                           { wegiel: 4, ropa: 1, gaz: 0, zelazo: 2, uran: 1, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 2 },
    666: /* Izrael */                           { wegiel: 0, ropa: 1, gaz: 1, zelazo: 1, uran: 1, rzadkie: 0, kobalt: 0, zloto: 0, boksyt: 0 },
    651: /* Egipt */                            { wegiel: 0, ropa: 3, gaz: 1, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 0 },
    630: /* Iran */                             { wegiel: 2, ropa: 5, gaz: 4, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 1 },
    670: /* Arabia Saudyjska */                 { wegiel: 0, ropa: 5, gaz: 3, zelazo: 1, uran: 0, rzadkie: 0, kobalt: 0, zloto: 2, boksyt: 0 },
    230: /* Hiszpania */                        { wegiel: 3, ropa: 0, gaz: 0, zelazo: 3, uran: 1, rzadkie: 3, kobalt: 0, zloto: 1, boksyt: 0 },
    140: /* Brazylia */                         { wegiel: 2, ropa: 2, gaz: 1, zelazo: 5, uran: 2, rzadkie: 3, kobalt: 1, zloto: 3, boksyt: 4 },
    160: /* Argentyna */                        { wegiel: 1, ropa: 4, gaz: 3, zelazo: 1, uran: 2, rzadkie: 1, kobalt: 0, zloto: 1, boksyt: 0 },
    70: /* Meksyk */                           { wegiel: 2, ropa: 4, gaz: 4, zelazo: 2, uran: 1, rzadkie: 1, kobalt: 0, zloto: 3, boksyt: 1 },
    40: /* Kuba */                             { wegiel: 0, ropa: 1, gaz: 0, zelazo: 2, uran: 0, rzadkie: 3, kobalt: 4, zloto: 0, boksyt: 0 },
    20: /* Kanada */                           { wegiel: 3, ropa: 4, gaz: 4, zelazo: 4, uran: 5, rzadkie: 2, kobalt: 4, zloto: 5, boksyt: 0 },
    900: /* Australia */                        { wegiel: 5, ropa: 1, gaz: 1, zelazo: 5, uran: 3, rzadkie: 4, kobalt: 2, zloto: 4, boksyt: 4 },
    560: /* Republika Południowej Afryki */     { wegiel: 5, ropa: 0, gaz: 0, zelazo: 4, uran: 5, rzadkie: 4, kobalt: 1, zloto: 5, boksyt: 1 }
  }
};
