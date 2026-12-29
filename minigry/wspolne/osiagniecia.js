// ============================================================================
//  Osiągnięcia w Kartotece. Każdy dział dokłada własne: { id, gra, nazwa, opis, znak, ile(w) → [mam, potrzeba] }
//    w – wyniki działu z Kartoteki: { idSprawy: { medal, czas, podp, zle, poprawa } }
//    znak – rysunek z ODZNAKI.znak (plik odznaki.js)
// ============================================================================
(function (g) {
  'use strict';
  const L = w => Object.values(w), ma = (w, ...id) => id.filter(x => w[x] && w[x].medal > 0).length;
  const SZUFLADY = [['cezar', 'alberti', 'atbasz', 'skytale'], ['alkindi', 'stuart', 'vigenere', 'kasiski'], ['tannenberg', 'jutlandia', 'zimmermann', 'adfgvx'], ['kratownica', 'kowalewski', 'biblia', 'poznan'], ['rejewski', 'pyry', 'bomba', 'tajemnica']];
  const G = 'czarny-gabinet', P = 'pilna-depesza', S = 'kto-gdzie-kiedy', Q = 'siedem-pieczeci';
  const TECZKI = [['kurierzy', 'orient', 'poczta', 'mona', 'pewuka', 'gdynia'], ['most', 'wyspy', 'zloto', 'lizbona', 'paryz1919', 'cichociemni'], ['berlin61', 'panama', 'konwoj', 'banknoty', 'everest', 'blitz'], ['stol', 'kontiki', 'mostszpiegow', 'rimet', 'drukarnia', 'fortitude']];
  // nowe rodzaje zagadek, w każdym od łatwej do bardzo trudnej
  const RODZ = { mapa: ['mapa1992', 'mapa1961', 'mapa1964', 'mapa1925'], scena: ['ulica1936', 'pociagi1917', 'walizka1943', 'latarnia1900'], gdzie: ['eiffel1912', 'krasin1928', 'worsley1916', 'samoa2011'], klatki: ['wigilia1914', 'wagon1918', 'mur1989', 'dunkierka1940'], tlum: ['bertillon1903', 'ellis1907', 'friedrichstrasse1974', 'ulam1976'], rozklad: ['luxtorpeda1936', 'szwajcaria1944', 'amsterdam1936', 'transsib1965'], przeprawa: ['sund1943', 'colditz1942', 'tunel57', 'orzel1939'], podarty: ['batory1936', 'bordereau1894', 'stasi1990', 'teheran1979'] };
  const LISTA = [
    { id: 'pierwsza', gra: G, nazwa: 'Złamana pieczęć', opis: 'Odczytaj pierwszą wiadomość.', znak: 'pieczec', ile: w => [Math.min(1, L(w).filter(x => x.medal > 0).length), 1] },
    { id: 'wlasnym-rozumem', gra: G, nazwa: 'Własnym rozumem', opis: 'Odczytaj 5 wiadomości bez podpowiedzi.', znak: 'glowa', ile: w => [Math.min(5, L(w).filter(x => x.medal > 0 && !x.podp).length), 5] },
    { id: 'pewna-reka', gra: G, nazwa: 'Pewna ręka', opis: 'Odczytaj 3 wiadomości od drugiej szuflady w górę bez ani jednej błędnej próby.', znak: 'cel', ile: w => [Math.min(3, SZUFLADY.slice(1).flat().filter(i => w[i] && w[i].medal > 0 && w[i].zle === 0).length), 3] },
    { id: 'zlota-szuflada', gra: G, nazwa: 'Złota szuflada', opis: 'Zdobądź złoto za wszystkie wiadomości z jednej szuflady.', znak: 'szuflada', ile: w => [Math.max(...SZUFLADY.map(s => s.filter(i => w[i] && w[i].medal === 3).length)), 4] },
    { id: 'piec-epok', gra: G, nazwa: 'Przez epoki', opis: 'Odczytaj choć jedną wiadomość z każdej szuflady.', znak: 'klepsydra', ile: w => [SZUFLADY.filter(s => ma(w, ...s)).length, 5] },
    { id: 'rachmistrz', gra: G, nazwa: 'Rachmistrz', opis: 'Złam szyfry, w których trzeba liczyć: „Policz litery”, „Powtórzenia” i „Słowo z powtórzeniem”.', znak: 'slupki', ile: w => [ma(w, 'alkindi', 'kasiski', 'kowalewski'), 3] },
    { id: 'nasluch', gra: G, nazwa: 'Czujne ucho', opis: 'Rozwiąż zagadki z eteru: „Rozkaz bez szyfru”, „Trzy anteny” i „Obcy głos w eterze”.', znak: 'antena', ile: w => [ma(w, 'tannenberg', 'jutlandia', 'biblia'), 3] },
    { id: 'zlota-raczka', gra: G, nazwa: 'Złota rączka', opis: 'Złam szyfry, które trzeba ułożyć rękami: „Pasek na lasce”, „Karta z okienkami” i „Egzamin w Poznaniu”.', znak: 'nozyczki', ile: w => [ma(w, 'skytale', 'kratownica', 'poznan'), 3] },
    { id: 'pierwsza-enigma', gra: G, nazwa: 'Pierwsza Enigma', opis: 'Odczytaj dowolną depeszę z Enigmy.', znak: 'wirnik', ile: w => [Math.min(1, ma(w, ...SZUFLADY[4])), 1] },
    { id: 'pogromca-enigmy', gra: G, nazwa: 'Pogromca Enigmy', opis: 'Odczytaj wszystkie cztery depesze z Enigmy.', znak: 'wirniki', ile: w => [ma(w, ...SZUFLADY[4]), 4] },
    { id: 'drugie-podejscie', gra: G, nazwa: 'Drugie podejście', opis: 'Wróć do rozwiązanej wiadomości i zdobądź lepszy medal.', znak: 'strzalka', ile: w => [Math.min(1, L(w).filter(x => x.poprawa).length), 1] },
    { id: 'caly-gabinet', gra: G, nazwa: 'Mistrz gabinetu', opis: 'Odczytaj wszystkie 20 wiadomości.', znak: 'klucz', ile: w => [ma(w, ...SZUFLADY.flat()), 20] },
    { id: 'pierwszy-podpis', gra: P, nazwa: 'Pierwszy podpis', opis: 'Podpisz pierwszą depeszę z medalem.', znak: 'pioro', ile: w => [Math.min(1, L(w).filter(x => x.medal > 0).length), 1] },
    { id: 'chlodna-glowa', gra: P, nazwa: 'Chłodna głowa', opis: 'Zdobądź złoto za 3 depesze.', znak: 'waga', ile: w => [Math.min(3, L(w).filter(x => x.medal === 3).length), 3] },
    { id: 'bez-pomylki', gra: P, nazwa: 'Trafne oko', opis: 'Oceń trafnie każdą sprawdzoną poszlakę w 3 depeszach.', znak: 'oko', ile: w => [Math.min(3, L(w).filter(x => x.medal > 0 && x.zle === 0).length), 3] },
    { id: 'bez-rady', gra: P, nazwa: 'Samodzielna służba', opis: 'Podpisz 5 depesz z medalem bez pytania o radę.', znak: 'dzwonek', ile: w => [Math.min(5, L(w).filter(x => x.medal > 0 && !x.podp).length), 5] },
    { id: 'wlasna-droga', gra: P, nazwa: 'Własna droga', opis: 'Zdobądź srebro lub złoto za decyzję inną niż ta z historii.', znak: 'rozdroze', ile: w => [Math.min(1, L(w).filter(x => x.inna).length), 1] },
    { id: 'zapas-czasu', gra: P, nazwa: 'Zapas czasu', opis: 'Zdobądź złoto, gdy została jeszcze jedna czwarta czasu depeszy.', znak: 'stoper', ile: w => [Math.min(1, L(w).filter(x => x.zapas).length), 1] },
    { id: 'wazne-slowo', gra: P, nazwa: 'Każde słowo', opis: 'Podpisz depesze, w których wszystko zależy od słów: „Obraza w Ems”, „Telegram, który za dużo zdradza” i „Kartka z konferencji”.', znak: 'cudzyslow', ile: w => [ma(w, 'emska', 'zimmermann', 'mur'), 3] },
    { id: 'czerwony-telefon', gra: P, nazwa: 'Czerwony telefon', opis: 'Podpisz dwie depesze o broni jądrowej: „Okręt pod wodą” i „Pięć rakiet”.', znak: 'sluchawka', ile: w => [ma(w, 'b59', 'pietrow'), 2] },
    { id: 'caly-dyzur', gra: P, nazwa: 'Szef dyżuru', opis: 'Podpisz z medalem wszystkie 12 depesz.', znak: 'gwiazda', ile: w => [L(w).filter(x => x.medal > 0).length, 12] },
    { id: 'pierwszy-trop', gra: S, nazwa: 'Pierwsza szpilka', opis: 'Rozwiąż pierwszą zagadkę.', znak: 'pinezka', ile: w => [Math.min(1, L(w).length), 1] },
    { id: 'czysta-logika', gra: S, nazwa: 'Czysta logika', opis: 'Rozwiąż 5 zagadek na złoto, bez podpowiedzi i błędów.', znak: 'lupa', ile: w => [Math.min(5, L(w).filter(x => x.medal === 3).length), 5] },
    { id: 'tablica', gra: S, nazwa: 'Krzyżyk do krzyżyka', opis: 'Rozwiąż wszystkie 9 zagadek z tabelą.', znak: 'kratka', ile: w => [ma(w, 'kurierzy', 'pewuka', 'most', 'paryz1919', 'berlin61', 'everest', 'stol', 'drukarnia', 'fortitude'), 9] },
    { id: 'kartograf', gra: S, nazwa: 'Oko kartografa', opis: 'Rozwiąż wszystkie 6 zagadek z planem.', znak: 'planik', ile: w => [ma(w, 'poczta', 'wyspy', 'cichociemni', 'konwoj', 'blitz', 'mostszpiegow'), 6] },
    { id: 'kolejnosc', gra: S, nazwa: 'Po kolei', opis: 'Rozwiąż wszystkie 5 zagadek z osią czasu.', znak: 'ogniwa', ile: w => [ma(w, 'orient', 'gdynia', 'zloto', 'panama', 'kontiki'), 5] },
    { id: 'wykrywacz', gra: S, nazwa: 'Wykrywacz kłamstw', opis: 'Rozwiąż wszystkie 4 zagadki o kłamcach.', znak: 'maska', ile: w => [ma(w, 'mona', 'lizbona', 'banknoty', 'rimet'), 4] },
    { id: 'zlota-teczka', gra: S, nazwa: 'Złota teczka', opis: 'Zdobądź złoto za wszystkie zagadki z jednej teczki.', znak: 'teczka', ile: w => [Math.max(...TECZKI.map(t => t.filter(i => w[i] && w[i].medal === 3).length)), 6] },
    { id: 'mistrz-dedukcji', gra: S, nazwa: 'Ostatni pionek', opis: 'Zdobądź złoto za dowolną zagadkę z ostatniej teczki.', znak: 'pionek', ile: w => [Math.min(1, TECZKI[3].filter(i => w[i] && w[i].medal === 3).length), 1] },
    { id: 'cale-archiwum', gra: S, nazwa: 'Czerwona nić', opis: 'Rozwiąż wszystkie 24 zagadki klasycznej dedukcji.', znak: 'nic', ile: w => [ma(w, ...TECZKI.flat()), 24] },
    { id: 'typ-mapa', gra: S, nazwa: 'Czytanie granic', opis: 'Ustal rok wszystkich 4 map.', znak: 'globus', ile: w => [ma(w, ...RODZ.mapa), 4] },
    { id: 'typ-scena', gra: S, nazwa: 'Nic nie umknie', opis: 'Znajdź wszystko, co nie pasuje, na wszystkich 4 rysunkach.', znak: 'lornetka', ile: w => [ma(w, ...RODZ.scena), 4] },
    { id: 'typ-gdzie', gra: S, nazwa: 'Bez busoli', opis: 'Ustal położenie we wszystkich 4 zagadkach „Gdzie to jest?”.', znak: 'roza', ile: w => [ma(w, ...RODZ.gdzie), 4] },
    { id: 'typ-klatki', gra: S, nazwa: 'Montażysta', opis: 'Ułóż wszystkie 4 filmy.', znak: 'film', ile: w => [ma(w, ...RODZ.klatki), 4] },
    { id: 'typ-tlum', gra: S, nazwa: 'Dobre pytanie', opis: 'Wskaż właściwą osobę we wszystkich 4 grupach.', znak: 'tlum', ile: w => [ma(w, ...RODZ.tlum), 4] },
    { id: 'typ-rozklad', gra: S, nazwa: 'Alibi na minuty', opis: 'Sprawdź alibi we wszystkich 4 rozkładach jazdy.', znak: 'semafor', ile: w => [ma(w, ...RODZ.rozklad), 4] },
    { id: 'typ-przeprawa', gra: S, nazwa: 'Na drugi brzeg', opis: 'Przeprowadź wszystkie 4 ucieczki.', znak: 'lodka', ile: w => [ma(w, ...RODZ.przeprawa), 4] },
    { id: 'typ-podarty', gra: S, nazwa: 'Sklejone strzępy', opis: 'Odczytaj wszystkie 4 podarte dokumenty.', znak: 'strzepy', ile: w => [ma(w, ...RODZ.podarty), 4] },
    { id: 'pod-gore', gra: S, nazwa: 'Pod górę', opis: 'Zdobądź złoto za 3 bardzo trudne zagadki z nowych rodzajów.', znak: 'szczyt', ile: w => [Math.min(3, Object.values(RODZ).filter(r => w[r[3]] && w[r[3]].medal === 3).length), 3] },
    { id: 'osiem-warsztatow', gra: S, nazwa: 'Główny śledczy', opis: 'Rozwiąż wszystkie 32 zagadki z ośmiu rodzajów.', znak: 'odznaka', ile: w => [ma(w, ...Object.values(RODZ).flat()), 32] },
    { id: 'siodma-pieczec', gra: Q, nazwa: 'Siódma pieczęć', opis: 'Złam wszystkie pieczęcie w jednym poszukiwaniu.', znak: 'siodemka', ile: w => [Math.min(1, L(w).filter(x => x.medal > 0).length), 1] },
    { id: 'bez-przewodnika', gra: Q, nazwa: 'Bez przewodnika', opis: 'Ukończ poszukiwanie bez ani jednej podpowiedzi.', znak: 'busola', ile: w => [Math.min(1, L(w).filter(x => x.medal > 0 && !x.podp).length), 1] },
    { id: 'pewne-haslo', gra: Q, nazwa: 'Pewne hasło', opis: 'Ukończ poszukiwanie bez ani jednego błędnego hasła.', znak: 'klucz2', ile: w => [Math.min(1, L(w).filter(x => x.medal > 0 && x.zle === 0).length), 1] },
    { id: 'lowca-zdrajcow', gra: Q, nazwa: 'Łowca zdrajców', opis: 'Znajdź fałszywy meldunek w poszukiwaniu „Meldunek zdrajcy”.', znak: 'maska', ile: w => [ma(w, 'meldunek'), 1] },
    { id: 'kontrola-lotu', gra: Q, nazwa: 'Kontrola lotu', opis: 'Doprowadź do końca „Sześć odliczań”.', znak: 'orbita', ile: w => [ma(w, 'odliczanie'), 1] },
    { id: 'trzy-siodemki', gra: Q, nazwa: 'Trzy siódemki', opis: 'Ukończ trzy różne poszukiwania.', znak: 'laki3', ile: w => [Math.min(3, L(w).filter(x => x.medal > 0).length), 3] }
  ];
  /** lista z postępem: [{ …, mam, potrzeba, jest }] */
  g.TH_OSIAGNIECIA = { LISTA, stan: () => LISTA.map(o => { const [mam, potrzeba] = o.ile(TH.kartoteka.gra(o.gra)); return Object.assign({}, o, { mam, potrzeba, jest: mam >= potrzeba }); }) };
})(window);
