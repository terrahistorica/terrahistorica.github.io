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
      ARE: 7,        // Zjednoczone Emiraty Arabskie
      'CAN-2': 7,    // Kanada Zachodnia (Alberta)
      KWT: 6,        // Kuwejt
      NOR: 5,        // Norwegia
      KAZ: 5,        // Kazachstan
      NGA: 4,        // Nigeria
      MEX: 4,        // Meksyk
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
      'CAN-2': 5,    // Kanada Zachodnia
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
      ZAF: 6,        // Republika Południowej Afryki
      COL: 5,        // Kolumbia
      MNG: 5,        // Mongolia
      KAZ: 4,        // Kazachstan
      'CAN-2': 3,    // Kanada Zachodnia
      MOZ: 2,        // Mozambik
      VNM: 2         // Wietnam
    },
    zelazo: {
      ZAF: 5,        // Republika Południowej Afryki
      CAN: 5,        // Kanada Wschodnia (Quebec, Labrador)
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
      'CAN-2': 5,    // Kanada Zachodnia (Saskatchewan)
      NAM: 4,        // Namibia
      UZB: 3,        // Uzbekistan
      NER: 2,        // Niger
      ZAF: 1         // Republika Południowej Afryki
    },
    rzadkie: {
      MMR: 5,        // Mjanma
      THA: 2,        // Tajlandia
      VNM: 2,        // Wietnam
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
      CAN: 1,        // Kanada Wschodnia
      FIN: 1         // Finlandia
    },
    zloto: {
      CAN: 4,        // Kanada Wschodnia
      GHA: 4,        // Ghana
      ZAF: 3,        // Republika Południowej Afryki
      PER: 3,        // Peru
      MEX: 3,        // Meksyk
      UZB: 3,        // Uzbekistan
      MLI: 2,        // Mali
      KAZ: 2,        // Kazachstan
      BFA: 2,        // Burkina Faso
      TZA: 2,        // Tanzania
      COL: 2,        // Kolumbia
      SDN: 2,        // Sudan
      PNG: 1,        // Papua-Nowa Gwinea
      ZWE: 1         // Zimbabwe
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
      70: 4,         // Meksyk
      850: 4,        // Holenderskie Indie Wschodnie (właściciel: Holandia)
      645: 3,        // Irak
      100: 2,        // Kolumbia
      135: 2,        // Peru
      '20-2': 1,     // Kanada Zachodnia
      130: 1         // Ekwador
    },
    gaz: {
      360: 3,        // Rumunia
      '20-2': 2,     // Kanada Zachodnia
      70: 2,         // Meksyk
      101: 2,        // Wenezuela
      310: 1         // Węgry
    },
    wegiel: {
      211: 4,        // Belgia
      315: 4,        // Czechosłowacja
      560: 3,        // Związek Południowej Afryki
      210: 2,        // Holandia
      20: 2,         // Kanada Wschodnia
      230: 2,        // Hiszpania
      305: 1,        // Austria
      310: 1,        // Węgry
      345: 1         // Jugosławia
    },
    zelazo: {
      380: 8,        // Szwecja
      230: 4,        // Hiszpania
      212: 4,        // Luksemburg
      385: 2,        // Norwegia
      155: 2,        // Chile
      305: 2,        // Austria
      211: 1,        // Belgia
      345: 1,        // Jugosławia
      350: 1         // Grecja
    },
    uran: {
      490: 8,        // Kongo Belgijskie (właściciel: Belgia)
      '20-3': 4,     // Północ Kanady
      315: 2,        // Czechosłowacja
      235: 1         // Portugalia
    },
    rzadkie: {
      145: 5,        // Boliwia
      235: 4,        // Portugalia
      850: 4,        // Holenderskie Indie Wschodnie
      800: 3,        // Syjam
      230: 2,        // Hiszpania
      490: 2,        // Kongo Belgijskie
      380: 1         // Szwecja
    },
    kobalt: {
      490: 8,        // Kongo Belgijskie
      20: 3          // Kanada Wschodnia
    },
    zloto: {
      560: 10,       // Związek Południowej Afryki
      20: 5,         // Kanada Wschodnia
      70: 2,         // Meksyk
      100: 2,        // Kolumbia
      490: 1,        // Kongo Belgijskie
      135: 1,        // Peru
      920: 1,        // Nowa Zelandia
      360: 1,        // Rumunia
      380: 1         // Szwecja
    }
  }
};
