// =====================================================================
//  Rodzaje ruchów wojsk – katalog wspólny dla wszystkich map
//
//  Rodzaj ruchu ("rodzajRuchu": "odwrot") zmienia wygląd strzałki:
//  wzór linii (ciągła, kreskowana, kropkowana…) i kształt grotu.
//  Kolor (strona konfliktu) i grubość linii ustawia się osobno.
//
//  Rodzaj wybierasz w edytorze: „Operacje wojskowe” → „Dodaj ruch wojsk”
//  (nowy ruch) albo „Edytuj obiekt” → kliknij ruch (istniejący; gotowy ruch
//  z pliku najpierw zamienia się na własną kopię do edycji).
//  Na stałe w pliku danych: w obiekcie "typ": "ruch" dopisz
//  "rodzajRuchu": "odwrot" (klucze poniżej).
//
//  Jak zmienić rodzaj albo dodać nowy – instrukcja w pliku wspolne/RUCHY.md.
//  W skrócie każdy rodzaj ma pola:
//    nazwa  – nazwa w edytorze,
//    opis   – podpowiedź (kiedy używać),
//    kreska – wzór linii jako lista [kreska, przerwa, kreska, przerwa…] w wielokrotnościach
//             grubości linii (np. [2.2, 1.6] = kreskowana, [1, 1.8] = kropki);
//             null = linia ciągła,
//    grot   – kształt końca strzałki: 'pelny', 'otwarty', 'podwojny', 'poprzeczka', 'kolo', 'romb'.
//    nakladka – (opcjonalnie) druga, węższa linia na wierzchu: { kolor, szer, kreska } – np. tory, rura.
//  Klucz rodzaju (np. odwrot) to nazwa używana w plikach danych – po zmianie klucza
//  ruchy ze starym kluczem wrócą do zwykłej strzałki.
// =====================================================================
(function (katalog) {
  if (typeof module === 'object' && module.exports) module.exports = katalog;   // Node (narzędzia, np. sprawdz.js)
  else window.MojaMapaRuchy = katalog;                                           // przeglądarka (silnik.js)
})({
  // Kształty grotów dostępne w polu "grot" (rysunki są w wspolne/silnik.js → GROTY_RUCHOW)
  groty: ['pelny', 'otwarty', 'podwojny', 'potrojny', 'pusty', 'poprzeczka', 'kolo', 'romb', 'krzyzyk', 'pelny-otwarty', 'front', 'towar', 'kropla', 'stacja'],

  rodzaje: {
    'natarcie': {
      nazwa: 'Natarcie / ofensywa', opis: 'linia ciągła z pełnym grotem: natarcie, ofensywa, zajęcie terenu',
      kreska: null, grot: 'pelny'
    },
    'kontratak': {
      nazwa: 'Kontratak', opis: 'linia ciągła z podwójnym grotem: kontruderzenie, odzyskanie utraconego terenu',
      kreska: null, grot: 'podwojny'
    },
    'okrazenie': {
      nazwa: 'Manewr okrążający', opis: 'długa kreska i kropka z podwójnym grotem: oskrzydlenie, okrążenie, kocioł',
      kreska: [6, 1.2, 1, 1.2], grot: 'podwojny'
    },
    'poscig': {
      nazwa: 'Pościg / rajd', opis: 'długie kreski z pełnym grotem: pościg, szybki rajd, wypad',
      kreska: [4, 1.4], grot: 'pelny'
    },
    'odwrot': {
      nazwa: 'Odwrót / wycofanie', opis: 'kreskowana z otwartym grotem: odwrót, wycofanie wojsk',
      kreska: [2.2, 1.6], grot: 'otwarty'
    },
    'ewakuacja': {
      nazwa: 'Ewakuacja', opis: 'kreska i kropka z otwartym grotem: ewakuacja wojsk lub ludności (np. Dunkierka)',
      kreska: [3, 1.4, 1, 1.4], grot: 'otwarty'
    },
    'obrona': {
      nazwa: 'Obrona / utrzymanie linii', opis: 'linia ciągła zakończona poprzeczką: obrona, zatrzymanie nieprzyjaciela',
      kreska: null, grot: 'poprzeczka'
    },
    'przegrupowanie': {
      nazwa: 'Przegrupowanie / marsz', opis: 'kropkowana z pełnym grotem: przegrupowanie, manewr, marsz, koncentracja wojsk',
      kreska: [1, 1.8], grot: 'pelny'
    },
    'desant-morski': {
      nazwa: 'Desant morski', opis: 'kreska i kropka z kołem na końcu: lądowanie z morza',
      kreska: [4, 1.2, 1, 1.2], grot: 'kolo'
    },
    'desant-powietrzny': {
      nazwa: 'Desant powietrzny', opis: 'kropkowana z kołem na końcu: zrzut spadochroniarzy, lądowanie szybowców',
      kreska: [1, 1.2], grot: 'kolo'
    },
    'flota': {
      nazwa: 'Ruch floty / konwój morski', opis: 'długie kreski z rombem: rejs floty, konwój morski, operacja morska',
      kreska: [6, 1.6], grot: 'romb'
    },
    'lotniczy': {
      nazwa: 'Operacja lotnicza', opis: 'rzadkie kropki z otwartym grotem: nalot, rajd bombowców, most powietrzny',
      kreska: [1, 2.6], grot: 'otwarty'
    },
    'zaopatrzenie': {
      nazwa: 'Zaopatrzenie / konwój', opis: 'kreski z rombem: dostawy, linia zaopatrzenia, konwój lądowy',
      kreska: [3, 1.8], grot: 'romb'
    },

    // ---------- dalsze rodzaje ----------
    'przelamanie': {
      nazwa: 'Przełamanie frontu', opis: 'linia ciągła z potrójnym grotem: przełamanie obrony, uderzenie klinem pancernym',
      kreska: null, grot: 'potrojny'
    },
    'natarcie-pomocnicze': {
      nazwa: 'Natarcie pomocnicze', opis: 'linia ciągła z pustym grotem: uderzenie pomocnicze, wsparcie głównego kierunku',
      kreska: null, grot: 'pusty'
    },
    'demonstracja': {
      nazwa: 'Demonstracja / natarcie pozorowane', opis: 'kreskowana z pustym grotem: pozorowane natarcie, odwrócenie uwagi',
      kreska: [2.2, 1.6], grot: 'pusty'
    },
    'oskrzydlenie': {
      nazwa: 'Oskrzydlenie / obejście', opis: 'długie kreski i kropki z pełnym grotem: obejście i oskrzydlenie przeciwnika',
      kreska: [6, 1.6, 2, 1.6], grot: 'pelny'
    },
    'odwrot-walczacy': {
      nazwa: 'Odwrót z walkami', opis: 'kreskowana zakończona poprzeczką: odwrót opóźniający, walka odwrotowa',
      kreska: [2.2, 1.6], grot: 'poprzeczka'
    },
    'zniszczenie': {
      nazwa: 'Rozbicie / zniszczenie', opis: 'linia ciągła zakończona krzyżykiem: rozbicie, zniszczenie lub utrata oddziału',
      kreska: null, grot: 'krzyzyk'
    },
    'jency': {
      nazwa: 'Marsz jeńców / internowanie', opis: 'kropkowana zakończona poprzeczką: marsz jeńców, internowanie wojsk',
      kreska: [1, 1.8], grot: 'poprzeczka'
    },
    'rajd-bombowy': {
      nazwa: 'Rajd bombowy', opis: 'rzadkie kropki z krzyżykiem: bombardowanie lotnicze, nalot na cel',
      kreska: [1, 2.6], grot: 'krzyzyk'
    },
    'ostrzal': {
      nazwa: 'Ostrzał / bombardowanie', opis: 'gęste kropki z krzyżykiem: ostrzał artyleryjski lub okrętowy',
      kreska: [1, 1.2], grot: 'krzyzyk'
    },
    'rozpoznanie': {
      nazwa: 'Rozpoznanie / zwiad', opis: 'rzadkie kropki z pustym grotem: patrol, zwiad, rozpoznanie bojem',
      kreska: [1, 3.2], grot: 'pusty'
    },
    'blokada': {
      nazwa: 'Blokada', opis: 'długie kreski z poprzeczką: blokada morska lub lądowa, odcięcie szlaków',
      kreska: [6, 1.6], grot: 'poprzeczka'
    },
    'partyzanci': {
      nazwa: 'Rajd partyzancki', opis: 'kreska, dwie kropki i otwarty grot: działania partyzanckie, dywersja za linią frontu',
      kreska: [3, 1.4, 1, 1.4, 1, 1.4], grot: 'otwarty'
    },
    'transport-kolejowy': {
      nazwa: 'Transport kolejowy', opis: 'krótkie kreski z kołem: przerzut koleją, transport wojsk lub sprzętu',
      kreska: [1.8, 1.4], grot: 'kolo'
    },
    'przerzut': {
      nazwa: 'Przerzut strategiczny', opis: 'bardzo długie kreski z pełnym grotem: przerzut wojsk na dużą odległość',
      kreska: [10, 2, 1, 2], grot: 'pelny'
    },
    'ewakuacja-morska': {
      nazwa: 'Ewakuacja morska', opis: 'kreska i kropka z rombem: ewakuacja drogą morską',
      kreska: [3, 1.4, 1, 1.4], grot: 'romb'
    },
    'operacja-specjalna': {
      nazwa: 'Operacja specjalna / komandosi', opis: 'kropki i kreski z pustym grotem: rajd komandosów, operacja specjalna',
      kreska: [1, 1.6, 3, 1.6], grot: 'pusty'
    },

    // ---------- inwazje i wkroczenia ----------
    'inwazja-pelnoskalowa': {
      nazwa: 'Inwazja pełnoskalowa', opis: 'linia ciągła z masywnym grotem i poprzeczką frontu: pełnoskalowa inwazja na państwo, uderzenie całością sił na szerokim froncie',
      kreska: null, grot: 'front'
    },
    'wkroczenie': {
      nazwa: 'Wkroczenie bez walki', opis: 'linia ciągła z otwartym grotem: wkroczenie wojsk bez oporu i bez walk, zajęcie terenu za zgodą lub bez reakcji przeciwnika',
      kreska: null, grot: 'otwarty'
    },
    'wielkie-natarcie': {
      nazwa: 'Wielkie natarcie', opis: 'linia ciągła z pełnym grotem wzmocnionym drugą strzałką: natarcie większe niż zwykły atak – wielka ofensywa, uderzenie głównymi siłami',
      kreska: null, grot: 'pelny-otwarty'
    },

    // ---------- gospodarka (warstwa „Gospodarka” w menu Warstwy) ----------
    // "nakladka": druga, węższa linia na wierzchu – { kolor, szer (ułamek grubości), kreska (wielokrotności grubości) }
    'szlak-morski': {
      nazwa: 'Szlak handlowy morski', opis: 'długie kreski zakończone skrzynią z grotem: morski szlak handlowy, przewóz towarów statkami',
      kreska: [5, 1.4], grot: 'towar'
    },
    'szlak-ladowy': {
      nazwa: 'Szlak handlowy lądowy / droga', opis: 'kreska i kropka zakończone skrzynią z grotem: lądowy szlak handlowy, droga, trakt karawanowy',
      kreska: [3, 1.2, 1, 1.2], grot: 'towar'
    },
    'kolej': {
      nazwa: 'Linia kolejowa', opis: 'gruba linia z ciemnymi poprzecznymi kreskami (jak tory na mapie) i stacją na końcu: linia kolejowa, magistrala',
      kreska: null, grot: 'stacja', nakladka: { kolor: '#0c0f1f', szer: 0.5, kreska: [1.2, 1.2] }
    },
    'rurociag': {
      nazwa: 'Rurociąg (ropa / gaz)', opis: 'gruba linia z ciemnym środkiem (rura) i kroplą na końcu: ropociąg, gazociąg',
      kreska: null, grot: 'kropla', nakladka: { kolor: '#0c0f1f', szer: 0.34, kreska: null }
    }
  }
});
