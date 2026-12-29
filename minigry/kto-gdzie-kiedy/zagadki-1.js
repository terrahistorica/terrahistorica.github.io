// Teczka 1: „Pierwszy trop” (łatwe). Opis pól i reguł: logika.js. Notki i źródła: tlo.js. Sprawdzenie: narzedzia/sprawdz-zagadki.js
ZAGADKI.dodaj(0, [
  {
    id: 'kurierzy', rodzaj: 'tabela', rok: 1940, miejsce: 'Zakopane, zima 1940', tytul: 'Trzy plecaki',
    wstep: 'Troje kurierów przechodzi nocą przez Tatry. Każde idzie innego dnia i niesie co innego.', pytanie: 'Kto, co i kiedy przeniósł przez góry?',
    kat: [{ id: 'kurier', nazwa: 'Kurier', w: ['Halina', 'Stach', 'Jędrek'] }, { id: 'ladunek', nazwa: 'Ładunek', w: ['pieniądze', 'mikrofilm', 'poczta'] }, { id: 'dzien', nazwa: 'Dzień', w: ['poniedziałek', 'środa', 'piątek'] }],
    wsk: [
      { t: 'Jędrek szedł z pocztą.', r: ['=', 'Jędrek', 'poczta'] },
      { t: 'Halina nie niosła pieniędzy i nie wyruszyła w poniedziałek.', r: ['i', ['!=', 'Halina', 'pieniądze'], ['!=', 'Halina', 'poniedziałek']] },
      { t: 'Mikrofilm wyruszył w góry wcześniej niż pieniądze.', r: ['rel', 'mikrofilm', 'pieniądze', 'dzien', 'przed'] }
    ]
  },
  {
    id: 'orient', rodzaj: 'os', os: 'stacja', rok: 1925, miejsce: 'Pociąg z Paryża do Stambułu, 1925', tytul: 'Wagon sypialny',
    wstep: 'Pięcioro podróżnych zajęło ten sam wagon. Każde wsiadło na innej stacji i nikt z nich nie wysiadł po drodze. Stacje są podane w kolejności przejazdu.', pytanie: 'Kto gdzie wsiadł?',
    kat: [{ id: 'osoba', nazwa: 'Podróżni', w: ['Pani Duval', 'Pan Berg', 'Doktor Rossi', 'Pani Novak', 'Kapitan Hale'], kr: ['Duval', 'Berg', 'Rossi', 'Novak', 'Hale'] }, { id: 'stacja', nazwa: 'Stacja', w: ['Paryż', 'Lozanna', 'Mediolan', 'Wenecja', 'Belgrad'] }],
    wsk: [
      { t: 'Gdy pani Duval weszła do wagonu, siedziały tam już dokładnie dwie osoby z tej piątki.', r: ['=', 'Pani Duval', 'Mediolan'] },
      { t: 'Doktor Rossi wsiadł na następnej stacji po pani Duval.', r: ['rel', 'Pani Duval', 'Doktor Rossi', 'stacja', 'tuzprzed'] },
      { t: 'Pan Berg wsiadł później niż doktor Rossi.', r: ['rel', 'Doktor Rossi', 'Pan Berg', 'stacja', 'przed'] },
      { t: 'Pani Novak przejechała tym wagonem krótszą drogę niż kapitan Hale. Oboje wysiedli w Stambule.', r: ['rel', 'Kapitan Hale', 'Pani Novak', 'stacja', 'przed'] }
    ]
  },
  {
    id: 'poczta', rodzaj: 'plan', plan: 'miejsce', rok: 1944, miejsce: 'Warszawa, sierpień 1944', tytul: 'List na 25 słów',
    wstep: 'Trwa powstanie. Pięcioro młodych listonoszy opróżnia pięć skrzynek na listy. Grube linie na planie to ich ścieżki, a szeroka ulica przez środek to Aleje Jerozolimskie. Północ jest u góry.', pytanie: 'Kto opróżnia którą skrzynkę?',
    kat: [{ id: 'osoba', nazwa: 'Listonosz', w: ['„Wróbel”', '„Iskra”', '„Żuk”', '„Sokół”', '„Ważka”'] }, { id: 'miejsce', nazwa: 'Skrzynka', w: ['Żelazna', 'Świętokrzyska', 'Szpitalna', 'Wilcza', 'Mokotowska'], xy: [[105, 165], [290, 85], [420, 165], [360, 335], [530, 355]], lacza: [[0, 1], [1, 2], [2, 3], [3, 4]], strony: [0, 0, 0, 1, 1] }],
    wsk: [
      { t: '„Sokół” i „Iskra” opróżniają skrzynki po południowej stronie Alej.', r: ['i', ['lub', '„Sokół”', ['Wilcza', 'Mokotowska']], ['lub', '„Iskra”', ['Wilcza', 'Mokotowska']]] },
      { t: 'Skrzynki „Sokoła” i „Wróbla” łączy bezpośrednio jedna ścieżka.', r: ['rel', '„Sokół”', '„Wróbel”', 'miejsce', 'obok'] },
      { t: '„Ważka” ma skrzynkę dalej na wschód niż „Żuk”.', r: ['rel', '„Żuk”', '„Ważka”', 'miejsce', 'zachod'] }
    ]
  },
  {
    id: 'mona', rodzaj: 'klamcy', rok: 1911, miejsce: 'Paryż, Luwr, sierpień 1911', tytul: 'Puste miejsce na ścianie',
    wstep: 'Ze ściany zniknął obraz. Drzwi na schody dla służby zostały otwarte, a zrobiła to jedna z czterech osób. Śledczy wie, że dokładnie jedna z nich kłamie.', pytanie: 'Kto zostawił otwarte drzwi?',
    zasada: 'Dokładnie jedno zdanie jest fałszywe.', klamstw: 1, osoby: ['Armand', 'Bastien', 'Claude', 'Denis'], role: ['strażnik', 'szklarz', 'fotograf', 'sprzątacz'],
    zdania: [
      { kto: 0, t: 'To był Bastien albo Claude.', r: ['win', 1, 2] },
      { kto: 1, t: 'To nie ja.', r: ['nie', ['win', 1]] },
      { kto: 2, t: 'To Denis.', r: ['win', 3] },
      { kto: 3, t: 'Claude kłamie.', r: ['falsz', 2] }
    ],
    rady: ['Poszukaj dwóch zdań, które nie mogą być prawdziwe naraz. Jeśli kłamca jest tylko jeden, to musi być wśród tych dwóch osób.', 'Gdy wiesz, w której parze ukrywa się kłamca, reszta świadków mówi prawdę. Przeczytaj ich zdania jeszcze raz i weź je dosłownie.'],
    droga: ['Claude mówi: „To Denis”. Denis mówi, że Claude kłamie. Jedno z tych zdań jest prawdziwe, a drugie fałszywe.', 'Kłamca jest tylko jeden, więc jest w tej parze. Armand i Bastien mówią prawdę.', 'Armand: to Bastien albo Claude. Bastien: to nie ja. Zostaje Claude.', 'Skoro to Claude, jego zdanie o Denisie jest fałszywe. Wszystko się zgadza: jedno kłamstwo.']
  },
  {
    id: 'pewuka', rodzaj: 'tabela', rok: 1929, miejsce: 'Poznań, lato 1929', tytul: 'Cztery bilety',
    wstep: 'Czworo znajomych umówiło się na Powszechnej Wystawie Krajowej, ale każde zaczęło zwiedzanie gdzie indziej i o innej godzinie.', pytanie: 'Kto, gdzie i o której wszedł najpierw?',
    kat: [{ id: 'osoba', nazwa: 'Zwiedzający', w: ['Zofia', 'Marek', 'Helena', 'Tadeusz'] }, { id: 'miejsce', nazwa: 'Miejsce', w: ['Palmiarnia', 'Wieża Górnośląska', 'wesołe miasteczko', 'pawilon Pracy Kobiet'] }, { id: 'godz', nazwa: 'Godzina', w: ['10:00', '11:00', '12:00', '13:00'], licz: [10, 11, 12, 13] }],
    wsk: [
      { t: 'Do wesołego miasteczka ktoś wszedł dopiero o 13:00.', r: ['=', 'wesołe miasteczko', '13:00'] },
      { t: 'Helena weszła wcześniej niż osoba, która wybrała Palmiarnię.', r: ['rel', 'Helena', 'Palmiarnia', 'godz', 'przed'] },
      { t: 'Zofia weszła dokładnie godzinę przed Tadeuszem.', r: ['rel', 'Zofia', 'Tadeusz', 'godz', 'wczesniejo', 1] },
      { t: 'Tadeusz nie zaczął ani od Wieży Górnośląskiej, ani od wesołego miasteczka.', r: ['nie', ['lub', 'Tadeusz', ['Wieża Górnośląska', 'wesołe miasteczko']]] },
      { t: 'Osoba, która wybrała Palmiarnię, weszła wcześniej niż osoba z pawilonu Pracy Kobiet.', r: ['rel', 'Palmiarnia', 'pawilon Pracy Kobiet', 'godz', 'przed'] }
    ]
  },
  {
    id: 'gdynia', zapas: 1, rodzaj: 'os', os: 'dzien', rok: 1929, miejsce: 'Gdynia, 1929', tytul: 'Pięć dymów na horyzoncie',
    wstep: 'Do młodego portu wpłynęło pięć statków, każdy innego dnia tygodnia.', pytanie: 'W jakiej kolejności wpłynęły statki?',
    kat: [{ id: 'statek', nazwa: 'Statek', w: ['„Halny”', '„Bryza”', '„Mewa”', '„Orkan”', '„Foka”'] }, { id: 'dzien', nazwa: 'Dzień', w: ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek'] }],
    wsk: [
      { t: '„Orkan” wpłynął dzień po „Bryzie”.', r: ['rel', '„Bryza”', '„Orkan”', 'dzien', 'tuzprzed'] },
      { t: 'Między wejściem „Foki” a wejściem „Mewy” był dokładnie jeden dzień przerwy. Nie wiadomo, która była pierwsza.', r: ['rel', '„Foka”', '„Mewa”', 'dzien', 'odstep', 2] },
      { t: '„Halny” wpłynął później niż „Foka”, ale wcześniej niż „Orkan”.', r: ['i', ['rel', '„Foka”', '„Halny”', 'dzien', 'przed'], ['rel', '„Halny”', '„Orkan”', 'dzien', 'przed']] },
      { t: '„Mewa” nie była ostatnia.', r: ['!=', '„Mewa”', 'piątek'] }
    ]
  }
]);
