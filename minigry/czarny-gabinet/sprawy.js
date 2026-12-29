// ============================================================================
//  Czarny gabinet – 20 wiadomości w pięciu epokach
//  Nowa wiadomość: skopiuj wpis, zmień id, tekst i klucz, potem uruchom  node minigry/narzedzia/sprawdz-gabinet.js
//    jawny        tekst do odczytania (A–Z, bez polskich znaków)
//    czas         minuty na złoto i srebro
//    dopisek      poszlaka zapisana odręcznie na kartce
//    podpowiedzi  trzy wskazówki JAK iść dalej: 1 – na co patrzeć, 2 – jak to policzyć, 3 – pierwszy krok zrobiony razem.
//                 Nigdy nie podają hasła, ustawienia ani treści (pilnuje tego sprawdz-gabinet.js).
//  Lekcje „Notatnik szyfranta” są w notatnik.js, prawdziwe historie i źródła w historia.js.
//  W pierwszej szufladzie tekst zmienia się na żywo. Dalej trzeba najpierw wywnioskować ustawienie, a potem je sprawdzić.
// ============================================================================
(function (g) {
  'use strict';
  const EPOKI = [
    { id: 'pioro', nazwa: 'Pióro i pieczęć', lata: 'od starożytności do renesansu', opis: 'Świeca, wosk i pierwsze szyfry. Tekst zmienia się na żywo.' },
    { id: 'kancelaria', nazwa: 'Tajna kancelaria', lata: 'od Bagdadu do XIX wieku', opis: 'Tu liczy się litery i szuka powtórzeń.' },
    { id: 'telegraf', nazwa: 'Telegraf polowy', lata: '1914–1918', opis: 'Radio i kable. Każdy może słuchać.' },
    { id: 'radio', nazwa: 'Radiostacja', lata: '1917–1929', opis: 'Trzaski w słuchawkach i pierwsi matematycy.' },
    { id: 'enigma', nazwa: 'Enigma', lata: '1932–1974', opis: 'Maszyna kontra maszyna.' }
  ];
  const SPRAWY = [
    // ── 1. Pióro i pieczęć ──
    { id: 'cezar', epoka: 0, tytul: 'List z obozu', rok: 'I wiek p.n.e.', typ: 'tarcza', klucz: [3], czas: [1.5, 4],
      wstep: 'Goniec miał ten list w bucie. Nadawca przesuwa cały alfabet o tyle samo miejsc.',
      jawny: 'LEGIONY PRZEKROCZA RZEKE O SWICIE',
      podpowiedzi: ['Spójrz na słowo z jednej litery. Po polsku samo może stać tylko A, I, O, U, W albo Z.', 'Ustaw tarczę tak, żeby pod tą samotną literą stanęła jedna z sześciu możliwych. Potem sprawdź, czy reszta listu ma sens.', 'Zostało sześć ustawień zamiast dwudziestu pięciu. Zacznij od samogłosek i za każdym razem czytaj pierwsze słowo.'] },
    { id: 'alberti', epoka: 0, tytul: 'Tarcza architekta', rok: 'około 1467', typ: 'tarcza', klucz: [8, 19, 4], znaczniki: true, czas: [3, 7],
      wstep: 'Szyfrant co kilka słów przekręca tarczę. Przed każdą częścią zostawia jedną dużą literę. Po co?',
      jawny: 'POSEL WIEZIE FALSZYWE LISTY | PRAWDZIWE SA W SIODLE KONIA | ZATRZYMAJCIE GO PRZY MOSCIE',
      podpowiedzi: ['Odczytaj najpierw samą część 1. Gdy tekst ma już sens, przyjrzyj się tarczy i dużej literze.', 'Znajdź dużą literę części 1 na zewnętrznym kole. Zobacz, co stoi pod nią w środku. Ta sama zasada działa w częściach 2 i 3.', 'Na środkowym kole jest czerwony trójkąt obok litery A. Gdy część 1 da się już przeczytać, sprawdź, którą literę szyfru wskazuje. Potem przejdź do części 2 i zrób to samo z jej dużą literą.'] },
    { id: 'atbasz', epoka: 0, tytul: 'Alfabet w lustrze', rok: 'starożytność', typ: 'tarcza', klucz: [0], lustro: true, czas: [2, 5],
      wstep: 'Samo przesuwanie nic tu nie da. Wiemy za to, do kogo był ten list.',
      dopisek: 'List do Adama. Pierwsze słowo to „ADAMIE”.',
      jawny: 'ADAMIE KLUCZ LEZY POD TRZECIM KAMIENIEM',
      podpowiedzi: ['Podpisz pierwsze słowo szyfru znanym słowem, litera pod literą. Które litery alfabetu tworzą pary?', 'Policz, na którym miejscu w alfabecie stoi litera szyfru, a na którym litera wiadomości. Zrób to dla trzech par i porównaj wyniki.', 'A jest pierwsze w alfabecie. Zobacz, gdzie w alfabecie stoi znak, który je zastąpił. Potem to samo zrób z D. Jedne litery idą do przodu, drugie do tyłu. Jaki ruch tarczy to daje?'] },
    { id: 'skytale', epoka: 0, tytul: 'Pasek na lasce', rok: 'V wiek p.n.e.', typ: 'laska', klucz: 7, czas: [2, 5],
      wstep: 'Skórzany pasek trzeba nawinąć na kij o właściwej grubości. Kij zaginął, ale wiemy, do kogo szedł rozkaz.',
      dopisek: 'Każdy rozkaz zaczyna się od imienia wodza: LIZANDER.',
      jawny: 'LIZANDER POSILKI DOTRA DOPIERO ZA TRZYNASCIE DNI',
      podpowiedzi: ['Na lasce kolejne litery imienia leżą obok siebie. Na rozwiniętym pasku dzieli je zawsze ta sama odległość.', 'Pierwsza litera paska to L. Policz, o ile miejsc dalej jest I. Potem sprawdź, czy tyle samo dalej stoi Z.', 'Litera I pojawia się na pasku kilka razy. Zapisz odległość każdej z nich od L i odrzuć te, po których w tym samym odstępie nie ma Z. Odległość, która zostanie, to liczba liter na obwodzie laski.'] },
    // ── 2. Tajna kancelaria ──
    { id: 'alkindi', epoka: 1, tytul: 'Policz litery', rok: 'IX wiek', typ: 'podstawianie', ziarno: 850, czas: [10, 20],
      wstep: 'Każda litera ma stałego zastępcę. Porównaj, które znaki powtarzają się najczęściej.',
      jawny: 'NAJCZESCIEJ POWTARZA SIE LITERA A. ZARAZ ZA NIA IDA LITERY I, E ORAZ O. KTO POLICZY ZNAKI W DLUGIM LISCIE, TEN NIE POTRZEBUJE KLUCZA. WYSTARCZA CIERPLIWOSC, KARTKA I DOBRE OKO.',
      podpowiedzi: ['Zacznij od słów z jednej litery. Jest ich tu kilka i nie są przypadkowe: po polsku samo stoi tylko A, I, O, U, W i Z, a list wymienia też litery po przecinku.', 'Najwyższy słupek w szyfrze porównaj z najwyższymi słupkami polszczyzny. Wpisz pierwszy domysł, a potem szukaj krótkich słów z dwiema odgadniętymi literami.', 'Drugie zdanie zaczyna się słowem, które czyta się tak samo w obie strony, a w środku ma dwa razy najczęstszy znak listu. Tuż po nim stoi słowo z dwóch liter, zbudowane z tych samych znaków. Odgadnij tę parę i wpisz jej litery w całym liście.'] },
    { id: 'stuart', epoka: 1, tytul: 'List z beczki', rok: '1586', typ: 'podstawianie', znaki: 'symbole', ziarno: 1586, czas: [10, 20],
      wstep: 'Zamiast liter są znaki. Nadawczyni podpisała list szyfrem, ale my wiemy, kim jest.',
      dopisek: 'Podpis na końcu: MARIA.',
      jawny: 'LISTY WYNOSIMY Z ZAMKU W BECZCE PIWA. KORKA NIE OTWIERAJ PRZY LUDZIACH. PRZYJACIELE CZEKAJA NA ZNAK. SPAL KAZDY LIST PO PRZECZYTANIU. MARIA',
      podpowiedzi: ['Ostatnie słowo listu to podpis. Daje od razu cztery litery w całym tekście.', 'Teraz szukaj słów, w których brakuje jednej lub dwóch liter. Dobre są też słowa z jednego znaku: to przyimki albo spójniki.', 'W pierwszym zdaniu są dwa słowa z jednego znaku. Jeden z tych znaków zaczyna też słowo tuż po nim, a w tym słowie znasz już A i M. Jakie pomieszczenie albo budowla pasuje do uwięzionej królowej?'] },
    { id: 'vigenere', epoka: 1, tytul: 'Szyfr nie do złamania', rok: 'XVI–XIX wiek', typ: 'haslo', klucz: 'WIOSNA', poczatek: 'DROGI PRZYJACIELU', czas: [5, 10],
      wstep: 'Każdą literę przesuwa inna litera hasła. Hasła nie znamy, ale ten nadawca ma zły nawyk.',
      dopisek: 'Wszystkie jego listy zaczynają się od słów: DROGI PRZYJACIELU.',
      jawny: 'DROGI PRZYJACIELU SPOTKANIE W KAWIARNI PRZY MOSCIE. PRZYNIES PLANY FORTU W PODSZEWCE PLASZCZA.',
      podpowiedzi: ['Znasz szyfr i znasz początek tekstu. Każda taka para liter zdradza jedną literę hasła.', 'Kliknij parę. Obróć tarczę tak, żeby litera wiadomości (w środku) stanęła pod literą szyfru (na zewnątrz). Czerwony trójkąt pokaże literę hasła.', 'Zapisuj litery hasła jedna po drugiej, na przykład w notatkach. Po kilku zaczną się powtarzać od początku. Liczba liter do pierwszego powtórzenia to długość hasła.'] },
    { id: 'kasiski', epoka: 1, tytul: 'Powtórzenia', rok: '1863', typ: 'haslo', klucz: 'MORZE', bezSpacji: true, szukajDlugosci: true, czas: [10, 20],
      wstep: 'Hasła nie zna nikt i nie wiemy, jak zaczyna się list. Zdradzają go fragmenty, które się powtarzają.',
      jawny: 'OKRET WYCHODZI POZNA NOCA CICHO Z PORTU. NA OKRET ZALADOWANO WEGIEL I PROCH. JESLI OKRET NIE WROCI DO PIATKU, JAK NAJSZYBCIEJ ZAMKNIJCIE PORT. KAPITAN OKRETU MA ROZKAZ SPALIC KSIEGE SZYFROW, ZANIM OKRET WPADNIE W OBCE RECE. PROSZE POTWIERDZIC ODBIOR ROZKAZU KAPITANA.',
      podpowiedzi: ['Popatrz na odległości między powtórzeniami. Długość hasła dzieli je bez reszty, więc szukaj ich wspólnego dzielnika.', 'Gdy masz długość, każda kolumna to zwykłe przesunięcie alfabetu. Wybierz kolumnę 1 i zmieniaj jej literę, aż złote słupki ułożą się jak niebieskie: wysokie przy A, E, I, O, Z, prawie puste przy F, Q, V, X.', 'Najłatwiej poznać złe ustawienie: wysoki słupek stoi wtedy przy Q, V albo X. Odrzuć takie litery, a z pozostałych wybierz tę z najwyższymi A, I, E, O. Trzy pewne litery hasła często wystarczą, żeby zgadnąć całe słowo.'] },
    // ── 3. Telegraf polowy ──
    { id: 'tannenberg', epoka: 2, tytul: 'Rozkaz bez szyfru', rok: 'sierpień 1914', typ: 'morse', plamy: { 0: 0, 3: 1, 8: 1, 14: 0, 21: 2, 23: 1, 26: 2 }, czas: [5, 10],
      wstep: 'Ktoś nadaje rozkaz otwartym tekstem, zwykłym alfabetem Morse’a. Burza zagłuszyła część sygnałów, więc brakujące trzeba wywnioskować.',
      jawny: 'DRUGA ARMIA IDZIE NA POLNOC',
      podpowiedzi: ['Zacznij od znaków bez plam. Dla nich wystarczy drzewko: kropka w lewo, kreska w prawo.', 'Plama to kropka albo kreska, więc znak ma tylko dwie możliwe litery. Przejdź drzewko dwa razy i zapisz obie.', 'Z dwóch liter wybierz tę, która daje polskie słowo. Przykład z innej depeszy: NO? może kończyć się na C albo B, ale tylko NOC jest słowem.'] },
    { id: 'jutlandia', epoka: 2, tytul: 'Trzy anteny', rok: 'maj 1916', typ: 'namierzanie', klucz: 'WILHELMSHAVEN', czas: [3, 7],
      wstep: 'Nieznany okręt nadaje z portu. Trzy stacje przysłały meldunki, ale nie wszystkie mówią o tym samym. Nazwa portu jest hasłem do depeszy.',
      jawny: 'KRAZOWNIKI WYCHODZA W MORZE PRZED SWITEM. OKRETY PODWODNE JUZ CZEKAJA NA POZYCJACH.',
      stacje: [{ n: 'Stacja 1', m: [1.4, 51.4], meldunek: 'Najgłośniej słychać go na kierunku 63°.' }, { n: 'Stacja 2', m: [0.1, 54.0], meldunek: 'Zupełna cisza przy 6°.' }, { n: 'Stacja 3', m: [-1.9, 57.4], meldunek: 'Zupełna cisza przy 34°.' }],
      porty: { WILHELMSHAVEN: [8.13, 53.52], CUXHAVEN: [8.7, 53.87], EMDEN: [7.2, 53.36], HELGOLAND: [7.89, 54.18], KILONIA: [10.14, 54.33], ESBJERG: [8.45, 55.47] },
      nazwyPortow: { WILHELMSHAVEN: 'Wilhelmshaven', CUXHAVEN: 'Cuxhaven', EMDEN: 'Emden', HELGOLAND: 'Helgoland', KILONIA: 'Kilonia', ESBJERG: 'Esbjerg' },
      podpowiedzi: ['Jedna stacja podaje, gdzie słychać najlepiej, a dwie, gdzie nie słychać nic. To nie są te same kierunki.', 'Antena ramowa milknie, gdy stoi bokiem do nadajnika, czyli pod kątem prostym. Do kierunku ciszy trzeba więc dodać ćwierć obrotu.', 'Stacja 1 podała kierunek wprost, więc ustaw go od razu. Dla stacji 2 i 3 dodaj 90° do liczby z meldunku. Okręt jest tam, gdzie zejdą się wszystkie trzy linie.'] },
    { id: 'zimmermann', epoka: 2, tytul: 'Spalona księga', rok: 'styczeń 1917', typ: 'ksiega', czas: [3, 6],
      wstep: 'Telegram z Berlina do Meksyku. Grupy cyfr to całe słowa. Kilka kartek księgi spłonęło, a na biurku leży za dużo słów.',
      grupy: ['4377', '13605', '98092', '39695', '17504', '12137', '67893', '52262', '5905', '14218', '36477', '17553', '67893', '5454', '16102', '15217', '22801', '97556'],
      ksiega: { 4377: 'TAJNE', 13605: 'LUTY', 98092: 'U BOOTY', 39695: 'STANY ZJEDNOCZONE', 17504: 'NEUTRALNE', 12137: 'SOJUSZ', 67893: 'MEKSYK', 52262: 'JAPONIA', 5905: 'WOJNA', 14218: 'W', 36477: 'TEKSAS', 17553: 'NOWY', 5454: 'AR', 16102: 'IZ', 15217: 'ON', 22801: 'A', 97556: 'ZIMMERMANN' },
      spalone: ['39695', '12137', '36477', '17553', '15217'], falszywe: ['ALASKA', 'ROZEJM', 'STARY', 'EN', 'SZWECJA'],
      podpowiedzi: ['Zacznij od końca. AR, IZ, spalona grupa i A stoją obok siebie, bo rzadkie nazwy składano z kawałków. Przeczytaj je jednym ciągiem.', 'Teraz znasz jeden ze stanów. Spalona grupa przed drugim słowem MEKSYK to przymiotnik, który zmienia nazwę państwa w nazwę innego stanu. Przed nią stoi jeszcze jeden stan z tej samej granicy.', 'Zostały dwie grupy z początku. Jedna stoi przed słowem NEUTRALNE, więc to państwo, które jeszcze nie walczyło, i to właśnie jego ziemie są tu rozdawane. Druga mówi, co Niemcy proponują Meksykowi na wypadek wojny.'] },
    { id: 'adfgvx', epoka: 2, tytul: 'Sześć liter', rok: 'czerwiec 1918', typ: 'kwadrat', klucz: 'ZWYCIESTWO', czas: [6, 12],
      wstep: 'W eterze słychać tylko A, D, F, G, V i X. Każda para wskazuje wiersz i kolumnę tabeli. Początek tabeli jest nieczytelny.',
      jawny: 'ATAK ZACZNIE SIE O SWICIE DZIEWIATEGO CZERWCA',
      podpowiedzi: ['Czytelna część tabeli jest już odczytana na kartce. Szukaj słów, w których brakuje jednej lub dwóch liter. Zacznij od samego początku.', 'Pierwsze cztery znaki to A, luka, A, K. Wpisz literę, która daje słowo, i zobacz, gdzie jeszcze się pojawiła. Potem sprawdzaj następne luki tak samo.', 'Tabela ma ukryty porządek. Najpierw stoi hasło bez powtórzonych liter, a po nim reszta alfabetu. Gdy odgadniesz w górnym wierszu trzy lub cztery litery, spróbuj przeczytać go jak słowo.'] },
    // ── 4. Radiostacja ──
    { id: 'kratownica', epoka: 3, tytul: 'Karta z okienkami', rok: '1917', typ: 'kratownica', ziarno: 63352, poczatek: 'DRUGA KOMPANIA', czas: [6, 12],
      wstep: 'Tekst wpisano przez dziewięć okienek w karcie, którą co chwilę obracano. Karta przepadła, więc wytnij ją jeszcze raz.',
      dopisek: 'Jeniec zeznał, że depesza zaczyna się od słów: DRUGA KOMPANIA.',
      jawny: 'DRUGA KOMPANIA PRZEJDZIE PRZEZ LAS O CZWARTEJ. ARTYLERIA MILCZY AZ DO SYGNALU.',
      podpowiedzi: ['Przez okienka w pierwszym położeniu widać pierwsze dziewięć liter depeszy. Czyta się je wierszami, z góry na dół.', 'Zacznij od liter, które na kartce są tylko raz. Ich okienek możesz być pewien. Każda następna litera depeszy musi leżeć dalej niż poprzednia.', 'Wycięcie okienka zamyka trzy inne pola, bo po obrocie karta odsłoni je sama. Najpierw wytnij litery U, G, K i M, a potem zobacz, które D, R, A, O i P zostały po właściwej stronie i nie są zamknięte.'] },
    { id: 'kowalewski', epoka: 3, tytul: 'Słowo z powtórzeniem', rok: '1919', typ: 'podstawianie', znaki: 'liczby', bezSpacji: true, ziarno: 1919, wzor: 'KAWALERIA', czas: [11, 22],
      wstep: 'Same liczby, bez odstępów. Wiemy tylko, że gdzieś w depeszy jest słowo KAWALERIA.',
      jawny: 'OTWARTA DROGA NA ZACHOD. KAWALERIA MA PRZEJSC RZEKE W NOCY I CZEKAC NA PIECHOTE. TABORY ZOSTAJA ZA LASEM. BRAK NAM NABOJOW I CHLEBA.',
      podpowiedzi: ['KAWALERIA ma trzy razy A: na miejscu drugim, czwartym i dziewiątym. W szyfrze na tych miejscach musi stać trzy razy ta sama liczba.', 'Kliknij najczęstszą liczbę, a podświetli się w całej depeszy. Szukaj trzech podświetleń w odstępach: co druga liczba, a potem pięć dalej. Pozostałe sześć liczb musi być różnych.', 'Gdy znajdziesz takie miejsce, kliknij liczbę tuż przed pierwszą z tej trójki, bo od niej zaczyna się słowo, i przyłóż pasek. Potem czytaj, co stoi obok: po rodzaju wojska zwykle jest napisane, co ma zrobić.'] },
    { id: 'biblia', epoka: 3, tytul: 'Obcy głos w eterze', rok: 'sierpień 1920', typ: 'przeplot', klucz: [5, 2], czas: [4, 8],
      wstep: 'Na tej samej fali ktoś czyta Biblię i zagłusza rozkaz. Litery obu nadawców wpadają na taśmę na przemian, w stałym rytmie.',
      jawny: 'ROZKAZ DLA CZWARTEJ ARMII ZAWROCIC NATYCHMIAST NA POLUDNIE',
      ksiazka: 'NA POCZATKU STWORZYL BOG NIEBO I ZIEMIE. A ZIEMIA BYLA PUSTA I PROZNA, I CIEMNOSCI BYLY NAD GLEBOKOSCIA, A DUCH BOZY UNASZAL SIE NAD WODAMI. I RZEKL BOG: NIECHAJ SIE STANIE SWIATLO. I STALA SIE SWIATLOSC. I WIDZIAL BOG SWIATLOSC, ZE BYLA DOBRA, I ODDZIELIL SWIATLOSC OD CIEMNOSCI. I NAZWAL SWIATLOSC DNIEM, A CIEMNOSC NAZWAL NOCA.',
      szum: 'ZIEMIA BYLA PUSTA I PROZNA I CIEMNOSCI BYLY NAD GLEBOKOSCIA A DUCH BOZY UNASZAL SIE NAD WODAMI I RZEKL BOG NIECHAJ SIE STANIE SWIATLO I STALA SIE SWIATLOSC I WIDZIAL BOG SWIATLOSC ZE BYLA DOBRA I ODDZIELIL SWIATLOSC OD CIEMNOSCI I NAZWAL SWIATLOSC DNIEM A CIEMNOSC NAZWAL NOCA',
      podpowiedzi: ['Porównaj początek taśmy z kartką z Biblii. Nadawca nie zaczął od pierwszego zdania.', 'Czytaj taśmę i kartkę jednocześnie. Litera, której nie ma w Biblii, należy do rozkazu. Klikaj takie litery na taśmie.', 'Pod taśmą widać numery zaznaczonych miejsc. Zaznacz trzy pierwsze obce litery i odejmij numery od siebie. Różnica mówi, co która litera jest obca, a pierwszy numer, od której zacząć.'] },
    { id: 'poznan', epoka: 3, tytul: 'Egzamin w Poznaniu', rok: '1929', typ: 'kolumny', klucz: [3, 0, 5, 1, 4, 2], czas: [5, 10],
      wstep: 'Tekst wpisano wierszami, a potem ktoś pomieszał kolumny. Ułóż paski we właściwej kolejności.',
      dopisek: 'Gdzieś w tekście jest słowo KOLEJNOSCI.',
      jawny: 'KTO ULOZY PASKI W DOBREJ KOLEJNOSCI TEN ZDA KAZDY EGZAMIN',
      podpowiedzi: ['Znane słowo ma dziesięć liter, a wiersz tylko sześć. Musi więc przechodzić z jednego wiersza do następnego.', 'Szukaj wiersza, którego wszystkie litery należą do znanego słowa. Drugi sąsiedni wiersz powinien mieć jego pozostałe litery. Porządek liter w słowie zdradzi porządek pasków.', 'Najłatwiej zacząć od litery J: w znanym słowie jest tylko raz, a po niej jest pięć liter do końca. Znajdź wiersz, który zawiera J i te pięć liter, a potem ustaw paski tak, żeby dało się go przeczytać.'] },
    // ── 5. Enigma ──
    { id: 'rejewski', epoka: 4, tytul: 'Klucz dnia', rok: 'październik 1932', typ: 'enigma', wariant: 'klucz', klucz: { w: ['II', 'I', 'III'], poz: 'KRP', kable: [] }, dane: { w: ['I', 'II', 'III'], poz: 'AAA' }, czas: [4, 8],
      wstep: 'Masz replikę maszyny i tabelę kluczy, ale tabela jest podarta. Nasłuch zapisał: 16 października, 23:20 czasu Greenwich.',
      dopisek: 'W Berlinie zegary są godzinę do przodu. Klucz zmienia się tam o północy.',
      jawny: 'MASZYNA PISZE TERAZ OTWARTYM TEKSTEM DLA KAZDEGO KTO ZNA USTAWIENIA',
      tabela: [['15 X', 'III, II, I', '2 26 6'], ['16 X', 'I, III, II', '17 1 13'], ['17 X', null, '11 18 16'], ['18 X', 'III, II, I', '23 5 3'], ['19 X', 'I, III, II', '8 21 12']], zasada: 'Zasada tej stacji: żaden wirnik nie stoi dwa dni z rzędu w tym samym miejscu.',
      podpowiedzi: ['Najpierw ustal dzień. Dodaj godzinę do czasu z nasłuchu i sprawdź, czy w Berlinie nie minęła już północ.', 'Kolejność wirników w podartym wierszu da się odtworzyć. Zobacz, co stało na każdym miejscu dzień wcześniej i dzień później. Tych wirników tam być nie może.', 'Weź pierwsze miejsce od lewej. Skreśl wirnik z poprzedniego dnia i wirnik z następnego dnia. Zostaje jeden. Tak samo zrób z dwoma pozostałymi. Liczby z ostatniej kolumny to numery liter w alfabecie: 1 to A, 2 to B.'] },
    { id: 'pyry', epoka: 4, tytul: 'Nigdy ta sama litera', rok: 'lipiec 1939', typ: 'enigma', wariant: 'slowo', slowa: ['PROGNOZAPOGODY'], klucz: { w: ['I', 'III', 'II'], poz: 'LCS', kable: [] }, dane: { w: ['I', 'III', 'II'], poz: 'LCA' }, nieznany: 2, czas: [4, 8],
      wstep: 'Brakuje jednej litery ustawienia. Wiadomo, że w depeszy są słowa PROGNOZA POGODY. Enigma nigdy nie zamienia litery na nią samą.',
      jawny: 'UWAGA PROGNOZA POGODY SILNY WIATR',
      podpowiedzi: ['Przesuwaj słowo wzdłuż depeszy. Tam, gdzie choć jedna litera stoi nad taką samą, słowa na pewno nie ma.', 'Zostaną dwa miejsca. Dla każdego otwórz katalog. Pokazuje on, co wyszłoby z początku słowa przy każdej literze prawego wirnika.', 'Spisz cztery litery szyfru, które leżą pod początkiem słowa. Poszukaj w katalogu dokładnie takiej samej czwórki. Jeśli jej nie ma, słowo stoi w tym drugim miejscu.'] },
    { id: 'bomba', epoka: 4, tytul: 'Bomba', rok: '1940', typ: 'enigma', wariant: 'bomba', slowa: ['RAPORTDZIENNY', 'KOMUNIKATPOGODY', 'STANMAGAZYNOW', 'ROZKAZSPECJALNY'], klucz: { w: ['I', 'III', 'II'], poz: 'ANM', kable: [] }, dane: { w: ['I', 'II', 'III'], poz: 'AAA' }, czas: [5, 10],
      wstep: 'Nie znamy ani wirników, ani ustawienia. Maszyna sprawdzi 105 456 możliwości, ale ruszy tylko wtedy, gdy dostanie początek depeszy i zamkniętą pętlę liter.',
      jawny: 'KOMUNIKAT POGODY MGLA NAD KANALEM WIDOCZNOSC DWIESCIE METROW',
      podpowiedzi: ['Najpierw początek. Odrzuć te słowa, w których choć jedna litera stoi nad taką samą literą szyfru.', 'Pętla to łańcuch par, który wraca do pierwszej litery. Weź parę, na przykład A nad T. Poszukaj innej pary z T, potem pary z jej drugą literą i tak dalej, aż wrócisz do A.', 'Szukaj liter, które występują w dwóch parach. Litera, która jest tylko w jednej parze, na pewno nie należy do pętli, więc możesz ją pominąć. Pętla w tej depeszy ma cztery pary. Jeśli przy jakimś początku pętli nie ma wcale, spróbuj drugiego.'] },
    { id: 'tajemnica', epoka: 4, tytul: 'Ostatnie kable', rok: '1974', typ: 'enigma', wariant: 'kable', klucz: { w: ['III', 'II', 'I'], poz: 'PZR', kable: ['AT', 'BL', 'DF', 'GJ', 'HM', 'NW', 'OP', 'RZ', 'IS', 'EK'] }, dane: { w: ['III', 'II', 'I'], poz: 'PZR', kable: ['AT', 'DF', 'GJ', 'NW', 'OP', 'RZ', 'IS'] }, czas: [6, 12],
      wstep: 'Wirniki są dobrze ustawione, ale w łącznicy brakuje trzech z dziesięciu kabli. Część tekstu da się już odczytać i to ona zdradza resztę.',
      jawny: 'O ZLAMANIU ENIGMY MILCZANO PONAD TRZYDZIESCI LAT KTO ZNAL TAJEMNICE NIE MOGL SIE NIA POCHWALIC NAWET RODZINIE',
      podpowiedzi: ['Szukaj w tekście prawie dobrych słów, czyli takich z jedną złą literą. Podkreślone są litery, które nie mają kabla, więc to one mogą być błędne.', 'Kabel zamienia dwie litery miejscami. Jeżeli w kilku słowach zamiast jednej litery stoi stale ta sama inna, te dwie trzeba połączyć.', 'Znajdź w tekście kawałki DZIKSCI oraz HNICK. Jeden jest końcem liczebnika, drugi końcem słowa o czymś, czego nie wolno zdradzić. Jaka litera w obu miejscach zastąpiła E? Podłącz pierwszy kabel, sprawdź i szukaj następnej pary.'] }
  ];
  const D = { EPOKI, SPRAWY };
  g.GABINET = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
