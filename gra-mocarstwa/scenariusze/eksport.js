// =============================================================================
//  eksport.js — KTO EKSPORTUJE JAKI SUROWIEC (kontrakty surowcowe)
// =============================================================================
//  SZKIC DO POPRAWKI. Liczby są przybliżone (z ogólnej wiedzy, bez sprawdzania
//  w źródłach) – popraw je swoimi danymi. Gra korzysta z tego pliku od wersji 14.
//
//  JAK CZYTAĆ
//    scenariusz → surowiec → { terytorium: poziom eksportu }
//
//    terytorium  identyfikator terytorium ze scenariusza (scenariusze/2026.js,
//                scenariusze/1936.js). W 2026 to zwykle kod państwa (IRQ, QAT),
//                w 1936 numer (101 = Wenezuela). Eksport jest przypisany do
//                TERYTORIUM, nie do państwa: kto zdobędzie terytorium, ten
//                przejmuje jego eksport.
//    poziom      1–10: jak duży jest eksport terytorium na tle innych
//                (10 = największy eksporter w tabeli, 1 = drobny). To PROPORCJE:
//                łączną podaż surowca gra ustawia sama (liczba mocarstw ×
//                ZASADY.kontrakty.podaz w js/logika.js) i dzieli ją według
//                poziomów; każdy eksporter dostaje co najmniej 1 jednostkę
//                na turę (1 jednostka = 1000 t albo 10 kg).
//
//  CZEGO TU NIE MA
//    Mocarstw (USA, Rosja, Arabia Saudyjska, Australia…) – zgodnie z
//    ustaleniem sprzedają tylko to, co same wydobędą w kopalniach, żeby start
//    był równy. Dlatego np. przy ropie nie ma Arabii Saudyjskiej ani Rosji.
//    Od wersji 17 mocarstwami są też RPA, Kanada, Meksyk, Hiszpania, Szwajcaria,
//    ZEA, Austria i Wietnam (w 1936 bez ZEA i Wietnamu) – ich wpisy wykreślono.
//    Ich złoża (wydajność kopalń) opisuje plik scenariusze/zloza.js.
//
//  JAK POPRAWIAĆ
//    zmiana liczby            IRQ: 8  →  IRQ: 6
//    nowy eksporter           dopisz  KOD: poziom  (kod musi istnieć w scenariuszu)
//    usunięcie                skasuj wpis albo ustaw 0
//    Po zmianie: node narzedzia/testy.js (sprawdza, czy kody istnieją)
// =============================================================================
window.EKSPORT = {

  // ---------------------------------------------------------------------------
  '2026': {
    ropa: {
      IRQ: 8,        // Irak
      KWT: 6,        // Kuwejt
      NOR: 5,        // Norwegia
      KAZ: 5,        // Kazachstan
      NGA: 4,        // Nigeria
      VEN: 3,        // Wenezuela
      QAT: 3,        // Katar
      LBY: 3,        // Libia
      DZA: 3,        // Algieria
      AGO: 3,        // Angola
      OMN: 3,        // Oman
      AZE: 2,        // Azerbejdżan
      GUY: 2,        // Gujana
      COL: 2,        // Kolumbia
      ECU: 1         // Ekwador
    },
    gaz: {
      QAT: 8,        // Katar
      NOR: 7,        // Norwegia
      DZA: 5,        // Algieria
      TKM: 4,        // Turkmenistan
      MYS: 4,        // Malezja
      AZE: 3,        // Azerbejdżan
      NGA: 3,        // Nigeria
      UZB: 2,        // Uzbekistan
      TTO: 2,        // Trynidad i Tobago
      OMN: 2,        // Oman
      BOL: 1         // Boliwia
    },
    wegiel: {
      COL: 5,        // Kolumbia
      MNG: 5,        // Mongolia
      KAZ: 4,        // Kazachstan
      MOZ: 2,        // Mozambik
    },
    zelazo: {
      SWE: 3,        // Szwecja
      KAZ: 3,        // Kazachstan
      MRT: 2,        // Mauretania
      PER: 2,        // Peru
      CHL: 2,        // Chile
      LBR: 1,        // Liberia
      SLE: 1         // Sierra Leone
    },
    uran: {
      KAZ: 8,        // Kazachstan
      NAM: 4,        // Namibia
      UZB: 3,        // Uzbekistan
      NER: 2,        // Niger
    },
    rzadkie: {
      MMR: 5,        // Mjanma
      THA: 2,        // Tajlandia
      MYS: 2,        // Malezja
      MDG: 1,        // Madagaskar
      BDI: 1         // Burundi
    },
    kobalt: {
      COD: 10,       // Demokratyczna Republika Konga
      ZMB: 2,        // Zambia
      PHL: 2,        // Filipiny
      CUB: 2,        // Kuba
      MDG: 1,        // Madagaskar
      MAR: 1,        // Maroko
      PNG: 1,        // Papua-Nowa Gwinea
      FIN: 1         // Finlandia
    },
    zloto: {
      GHA: 4,        // Ghana
      PER: 3,        // Peru
      UZB: 3,        // Uzbekistan
      MLI: 2,        // Mali
      KAZ: 2,        // Kazachstan
      BFA: 2,        // Burkina Faso
      TZA: 2,        // Tanzania
      COL: 2,        // Kolumbia
      SDN: 2,        // Sudan
      PNG: 1,        // Papua-Nowa Gwinea
      ZWE: 1         // Zimbabwe
    },
    // towary (od partii 3 rozwoju): stal, paliwo i żywność – też przybliżone
    stal: {
      TWN: 4,        // Tajwan
      BEL: 3,        // Belgia
      NLD: 3,        // Holandia
      SWE: 2,        // Szwecja
      SVK: 2,        // Słowacja
      CZE: 2,        // Czechy
      FIN: 2,        // Finlandia
      MYS: 2,        // Malezja
      KAZ: 1,        // Kazachstan
      LUX: 1         // Luksemburg
    },
    paliwo: {
      NLD: 5,        // Holandia
      KWT: 5,        // Kuwejt
      BEL: 3,        // Belgia
      GRC: 3,        // Grecja
      MYS: 3,        // Malezja
      DZA: 2,        // Algieria
      SWE: 2,        // Szwecja
      FIN: 1,        // Finlandia
      LTU: 1         // Litwa
    },
    zywnosc: {
      NLD: 5,        // Holandia
      THA: 5,        // Tajlandia
      NZL: 4,        // Nowa Zelandia
      ROU: 4,        // Rumunia
      DNK: 3,        // Dania
      KAZ: 3,        // Kazachstan
      PRY: 3,        // Paragwaj
      URY: 3,        // Urugwaj
      HUN: 2,        // Węgry
      BGR: 2,        // Bułgaria
      IRL: 2,        // Irlandia
      ECU: 1,        // Ekwador
      MMR: 1         // Mjanma
    },
    // materiały (26.12.2026): boksyt dla hut aluminium i cztery gotowe materiały – też przybliżone
    boksyt: {
      GIN: 8,        // Gwinea
      JAM: 3,        // Jamajka
      KAZ: 2,        // Kazachstan
      GRC: 2,        // Grecja
      GUY: 1,        // Gujana
      SLE: 1,        // Sierra Leone
      GHA: 1         // Ghana
    },
    aluminium: {
      NOR: 4,        // Norwegia
      ISL: 3,        // Islandia
      MYS: 3,        // Malezja
      MOZ: 2,        // Mozambik
      NZL: 1,        // Nowa Zelandia
      GRC: 1         // Grecja
    },
    elektronika: {
      TWN: 6,        // Tajwan
      MYS: 4,        // Malezja
      NLD: 3,        // Holandia
      THA: 2,        // Tajlandia
      PHL: 2,        // Filipiny
      IRL: 2,        // Irlandia
      CZE: 1,        // Czechy
      HUN: 1         // Węgry
    },
    chemikalia: {
      BEL: 5,        // Belgia
      NLD: 5,        // Holandia
      IRL: 3,        // Irlandia
      MAR: 2,        // Maroko
      KWT: 2,        // Kuwejt
      NOR: 1,        // Norwegia
      JOR: 1         // Jordania
    },
    cement: {
      GRC: 3,        // Grecja
      PRT: 3,        // Portugalia
      THA: 3,        // Tajlandia
      DZA: 2,        // Algieria
      BEL: 2,        // Belgia
      BGD: 1         // Bangladesz
    }
  },

  // ---------------------------------------------------------------------------
  //  1936: „metale rzadkie” to w praktyce wolfram, cyna i podobne metale
  //  strategiczne, „uran” – rudy uranu i radu. Handel gazem ziemnym był wtedy
  //  niewielki, stąd niskie poziomy.
  '1936': {
    ropa: {
      101: 8,        // Wenezuela
      360: 5,        // Rumunia
      850: 4,        // Holenderskie Indie Wschodnie (właściciel: Holandia)
      645: 3,        // Irak
      100: 2,        // Kolumbia
      135: 2,        // Peru
      130: 1         // Ekwador
    },
    gaz: {
      360: 3,        // Rumunia
      101: 2,        // Wenezuela
      310: 1         // Węgry
    },
    wegiel: {
      211: 4,        // Belgia
      315: 4,        // Czechosłowacja
      210: 2,        // Holandia
      310: 1,        // Węgry
      345: 1         // Jugosławia
    },
    zelazo: {
      380: 8,        // Szwecja
      212: 4,        // Luksemburg
      385: 2,        // Norwegia
      155: 2,        // Chile
      211: 1,        // Belgia
      345: 1,        // Jugosławia
      350: 1         // Grecja
    },
    uran: {
      490: 8,        // Kongo Belgijskie (właściciel: Belgia)
      315: 2,        // Czechosłowacja
      235: 1         // Portugalia
    },
    rzadkie: {
      145: 5,        // Boliwia
      235: 4,        // Portugalia
      850: 4,        // Holenderskie Indie Wschodnie
      800: 3,        // Syjam
      490: 2,        // Kongo Belgijskie
      380: 1         // Szwecja
    },
    kobalt: {
      490: 8,        // Kongo Belgijskie
    },
    zloto: {
      100: 2,        // Kolumbia
      490: 1,        // Kongo Belgijskie
      135: 1,        // Peru
      920: 1,        // Nowa Zelandia
      360: 1,        // Rumunia
      380: 1         // Szwecja
    },
    stal: {
      211: 5,        // Belgia
      315: 5,        // Czechosłowacja
      212: 4,        // Luksemburg
      380: 4,        // Szwecja
      210: 1,        // Holandia
      310: 1         // Węgry
    },
    paliwo: {
      360: 5,        // Rumunia
      210: 4,        // Holandia
      850: 4,        // Holenderskie Indie Wschodnie
      101: 3,        // Wenezuela
      645: 1         // Irak
    },
    zywnosc: {
      390: 5,        // Dania
      920: 5,        // Nowa Zelandia
      360: 5,        // Rumunia
      310: 4,        // Węgry
      165: 4,        // Urugwaj
      800: 4,        // Syjam
      345: 3,        // Jugosławia
      355: 3,        // Bułgaria
      205: 3,        // Irlandia
      40: 2,         // Kuba
      368: 1         // Litwa
    },
    // materiały (26.12.2026): boksyt dla hut aluminium i cztery gotowe materiały – też przybliżone
    boksyt: {
      115: 6,        // Surinam
      310: 5,        // Węgry
      350: 3,        // Grecja
      850: 1         // Holenderskie Indie Wschodnie
    },
    aluminium: {
      310: 1,        // Węgry
      315: 1,        // Czechosłowacja
      380: 1,        // Szwecja
      385: 5         // Norwegia
    },
    elektronika: {
      210: 5,        // Holandia
      211: 1,        // Belgia
      315: 2,        // Czechosłowacja
      380: 2         // Szwecja
    },
    chemikalia: {
      155: 5,        // Chile (saletra)
      210: 3,        // Holandia
      211: 4,        // Belgia
      315: 2,        // Czechosłowacja
      385: 3         // Norwegia
    },
    cement: {
      211: 5,        // Belgia
      235: 1,        // Portugalia
      315: 2,        // Czechosłowacja
      380: 2,        // Szwecja
      390: 4         // Dania
    }
  },

  // ---------------------------------------------------------------------------
  '1914': {
    ropa: {
      850: 5,        // Holenderskie Indie Wschodnie
      135: 3,        // Peru
      100: 1,        // Kolumbia
      101: 1         // Wenezuela
    },
    gaz: {
      101: 2,        // Wenezuela
      850: 2,        // Holenderskie Indie Wschodnie
      100: 1,        // Kolumbia
      210: 1         // Holandia
    },
    wegiel: {
      210: 3,        // Holandia
      920: 2,        // Nowa Zelandia
      155: 1,        // Chile
      350: 1,        // Grecja
      385: 1         // Norwegia
    },
    zelazo: {
      380: 8,        // Szwecja
      212: 4,        // Luksemburg
      155: 2,        // Chile
      350: 2,        // Grecja
      385: 2,        // Norwegia
      235: 1         // Portugalia
    },
    uran: {
      235: 4,        // Portugalia
      380: 1         // Szwecja
    },
    rzadkie: {
      145: 5,        // Boliwia
      235: 4,        // Portugalia
      850: 4,        // Holenderskie Indie Wschodnie
      800: 3,        // Syjam
      380: 1         // Szwecja
    },
    kobalt: {
      385: 4,        // Norwegia
      380: 2,        // Szwecja
      155: 1         // Chile
    },
    zloto: {
      100: 2,        // Kolumbia
      920: 2,        // Nowa Zelandia
      135: 1,        // Peru
      145: 1,        // Boliwia
      380: 1,        // Szwecja
      530: 1         // Etiopia
    },
    stal: {
      212: 5,        // Luksemburg
      380: 5,        // Szwecja
      210: 2,        // Holandia
      225: 1,        // Szwajcaria
      385: 1         // Norwegia
    },
    paliwo: {
      850: 5,        // Holenderskie Indie Wschodnie
      210: 4,        // Holandia
      101: 2,        // Wenezuela
      135: 2         // Peru
    },
    zywnosc: {
      390: 5,        // Dania
      920: 5,        // Nowa Zelandia
      165: 4,        // Urugwaj
      800: 4,        // Syjam
      40: 3,         // Kuba
      210: 3,        // Holandia
      350: 1,        // Grecja
      385: 1         // Norwegia
    },
    // materiały (26.12.2026): boksyt dla hut aluminium i cztery gotowe materiały – też przybliżone
    boksyt: {
      115: 2,        // Surinam
      350: 1         // Grecja
    },
    aluminium: {
      225: 5,        // Szwajcaria
      385: 4         // Norwegia
    },
    elektronika: {
      210: 2,        // Holandia
      225: 3,        // Szwajcaria
      380: 3,        // Szwecja
      390: 1         // Dania
    },
    chemikalia: {
      155: 8,        // Chile (saletra)
      210: 2,        // Holandia
      225: 3,        // Szwajcaria
      385: 2         // Norwegia
    },
    cement: {
      210: 1,        // Holandia
      225: 1,        // Szwajcaria
      380: 2,        // Szwecja
      390: 5         // Dania
    }
  },

  // ---------------------------------------------------------------------------
  '1945': {
    ropa: {
      101: 8,        // Wenezuela
      360: 4,        // Rumunia
      645: 4,        // Irak
      850: 4,        // Holenderskie Indie Wschodnie
      100: 2,        // Kolumbia
      135: 2,        // Peru
      130: 1         // Ekwador
    },
    gaz: {
      101: 3,        // Wenezuela
      360: 3,        // Rumunia
      310: 1,        // Węgry
      850: 1         // Holenderskie Indie Wschodnie
    },
    wegiel: {
      260: 5,        // Niemcy – strefy zachodnie
      211: 4,        // Belgia
      315: 4,        // Czechosłowacja
      210: 2,        // Holandia
      310: 1         // Węgry
    },
    zelazo: {
      212: 4,        // Luksemburg
      155: 3,        // Chile
      385: 3,        // Norwegia
      101: 2,        // Wenezuela
      211: 1,        // Belgia
      350: 1         // Grecja
    },
    uran: {
      490: 8,        // Kongo Belgijskie
      265: 3,        // Niemcy – strefa radziecka
      315: 3,        // Czechosłowacja
      235: 1         // Portugalia
    },
    rzadkie: {
      145: 5,        // Boliwia
      235: 4,        // Portugalia
      850: 4,        // Holenderskie Indie Wschodnie
      800: 3,        // Syjam
      490: 2         // Kongo Belgijskie
    },
    kobalt: {
      490: 8,        // Kongo Belgijskie
      375: 1         // Finlandia
    },
    zloto: {
      100: 2,        // Kolumbia
      135: 1,        // Peru
      360: 1,        // Rumunia
      490: 1,        // Kongo Belgijskie
      920: 1         // Nowa Zelandia
    },
    stal: {
      211: 6,        // Belgia
      212: 5,        // Luksemburg
      315: 4,        // Czechosłowacja
      260: 3,        // Niemcy – strefy zachodnie
      310: 1         // Węgry
    },
    paliwo: {
      101: 4,        // Wenezuela
      210: 4,        // Holandia
      850: 4,        // Holenderskie Indie Wschodnie
      360: 3,        // Rumunia
      645: 1         // Irak
    },
    zywnosc: {
      390: 5,        // Dania
      920: 5,        // Nowa Zelandia
      165: 4,        // Urugwaj
      360: 4,        // Rumunia
      800: 4,        // Syjam
      40: 3,         // Kuba
      205: 3,        // Irlandia
      310: 3,        // Węgry
      355: 3         // Bułgaria
    },
    // materiały (26.12.2026): boksyt dla hut aluminium i cztery gotowe materiały – też przybliżone
    boksyt: {
      115: 6,        // Surinam
      310: 4,        // Węgry
      350: 2,        // Grecja
      850: 2         // Holenderskie Indie Wschodnie
    },
    aluminium: {
      305: 3,        // Austria
      310: 2,        // Węgry
      385: 4         // Norwegia
    },
    elektronika: {
      210: 4,        // Holandia
      211: 2,        // Belgia
      315: 2         // Czechosłowacja
    },
    chemikalia: {
      155: 4,        // Chile (saletra)
      210: 2,        // Holandia
      211: 3,        // Belgia
      385: 3         // Norwegia
    },
    cement: {
      211: 4,        // Belgia
      235: 1,        // Portugalia
      390: 3         // Dania
    }
  },

  // ---------------------------------------------------------------------------
  '1962': {
    ropa: {
      690: 8,        // Kuwejt
      101: 7,        // Wenezuela
      645: 7,        // Irak
      615: 4,        // Algieria
      620: 4,        // Libia
      100: 2,        // Kolumbia
      360: 2,        // Rumunia
      52: 1,         // Trynidad i Tobago
      475: 1         // Nigeria
    },
    gaz: {
      210: 5,        // Holandia
      615: 4,        // Algieria
      101: 3,        // Wenezuela
      360: 3,        // Rumunia
      310: 1         // Węgry
    },
    wegiel: {
      211: 4,        // Belgia
      315: 3,        // Czechosłowacja
      210: 2,        // Holandia
      731: 2,        // Korea Północna
      816: 2         // Wietnam Północny
    },
    zelazo: {
      380: 7,        // Szwecja
      101: 4,        // Wenezuela
      450: 4,        // Liberia
      135: 3,        // Peru
      155: 3,        // Chile
      212: 3,        // Luksemburg
      435: 3,        // Mauretania
      385: 2,        // Norwegia
      451: 2,        // Sierra Leone
      211: 1         // Belgia
    },
    uran: {
      315: 4,        // Czechosłowacja
      490: 4,        // Kongo (Léopoldville)
      481: 3,        // Gabon
      235: 1         // Portugalia
    },
    rzadkie: {
      820: 6,        // Malaje
      145: 5,        // Boliwia
      800: 4,        // Tajlandia
      235: 3,        // Portugalia
      490: 3,        // Kongo (Léopoldville)
      817: 1         // Wietnam Południowy
    },
    kobalt: {
      490: 8,        // Kongo (Léopoldville)
      600: 3,        // Maroko
      375: 1         // Finlandia
    },
    zloto: {
      452: 4,        // Ghana
      100: 2,        // Kolumbia
      840: 2,        // Filipiny
      135: 1,        // Peru
      920: 1         // Nowa Zelandia
    },
    stal: {
      211: 6,        // Belgia
      212: 5,        // Luksemburg
      315: 5,        // Czechosłowacja
      380: 4,        // Szwecja
      305: 3,        // Austria
      210: 2         // Holandia
    },
    paliwo: {
      101: 4,        // Wenezuela
      210: 4,        // Holandia
      360: 4,        // Rumunia
      52: 3,         // Trynidad i Tobago
      690: 3         // Kuwejt
    },
    zywnosc: {
      390: 5,        // Dania
      800: 5,        // Tajlandia
      920: 5,        // Nowa Zelandia
      165: 3,        // Urugwaj
      205: 3,        // Irlandia
      310: 3,        // Węgry
      355: 3,        // Bułgaria
      775: 3,        // Birma
      360: 2         // Rumunia
    },
    // materiały (26.12.2026): boksyt dla hut aluminium i cztery gotowe materiały – też przybliżone
    boksyt: {
      51: 8,         // Jamajka
      115: 5,        // Surinam
      310: 3,        // Węgry
      350: 3,        // Grecja
      438: 4,        // Gwinea
      452: 1         // Ghana
    },
    aluminium: {
      225: 2,        // Szwajcaria
      305: 3,        // Austria
      315: 1,        // Czechosłowacja
      385: 6,        // Norwegia
      471: 2         // Kamerun
    },
    elektronika: {
      210: 5,        // Holandia
      211: 2,        // Belgia
      225: 3,        // Szwajcaria
      380: 3,        // Szwecja
      390: 2         // Dania
    },
    chemikalia: {
      155: 2,        // Chile
      210: 4,        // Holandia
      211: 4,        // Belgia
      225: 3,        // Szwajcaria
      315: 2,        // Czechosłowacja
      385: 3         // Norwegia
    },
    cement: {
      211: 4,        // Belgia
      235: 2,        // Portugalia
      315: 2,        // Czechosłowacja
      350: 2,        // Grecja
      360: 3,        // Rumunia
      390: 3         // Dania
    }
  }
};
