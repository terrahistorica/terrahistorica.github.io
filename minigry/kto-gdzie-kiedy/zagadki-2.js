// Teczka 2: „Splątane nici” (średnie). Opis pól i reguł: logika.js. Notki i źródła: tlo.js. Sprawdzenie: narzedzia/sprawdz-zagadki.js
ZAGADKI.dodaj(1, [
  {
    id: 'most', rodzaj: 'tabela', rok: 1948, miejsce: 'Berlin, jesień 1948', tytul: 'Co trzy minuty',
    wstep: 'Miasto jest odcięte od lądu. Cztery samoloty lądują jeden po drugim, w równych odstępach.',
    pytanie: 'Kto, co i o której przywiózł do Berlina?',
    kat: [{ id: 'pilot', nazwa: 'Pilot', w: ['Miller', 'Cooper', 'Davies', 'Walsh'] },
      { id: 'ladunek', nazwa: 'Ładunek', w: ['węgiel', 'mąka', 'suszone ziemniaki', 'mleko w proszku'] },
      { id: 'godz', nazwa: 'Lądowanie', w: ['6:00', '6:03', '6:06', '6:09'], licz: [0, 3, 6, 9] }],
    wsk: [
      { t: 'Samolot z węglem wylądował dokładnie 6 minut przed samolotem Millera.', r: ['rel', 'węgiel', 'Miller', 'godz', 'wczesniejo', 6] },
      { t: 'Walsh nie wiózł ani mąki, ani mleka w proszku.', r: ['nie', ['lub', 'Walsh', ['mąka', 'mleko w proszku']]] },
      { t: 'Suszone ziemniaki wylądowały wcześniej niż mąka, a mąka wcześniej niż mleko w proszku.', r: ['i', ['rel', 'suszone ziemniaki', 'mąka', 'godz', 'przed'], ['rel', 'mąka', 'mleko w proszku', 'godz', 'przed']] },
      { t: 'Davies i Walsh wylądowali w odstępie dokładnie 6 minut.', r: ['rel', 'Davies', 'Walsh', 'godz', 'odstep', 6] },
      { t: 'Miller nie wiózł mleka w proszku.', r: ['!=', 'Miller', 'mleko w proszku'] }
    ]
  },
  {
    id: 'wyspy', rodzaj: 'plan', plan: 'miejsce', rok: 1942, miejsce: 'Wyspy Salomona, jesień 1942', tytul: 'Głosy z dżungli',
    wstep: 'Sześciu obserwatorów ukrywa się na sześciu wyspach i ostrzega przez radio przed samolotami. Kierunki świata odczytuj z pinezek na mapie. Północ jest u góry.',
    pytanie: 'Kto siedzi na której wyspie?',
    kat: [{ id: 'osoba', nazwa: 'Obserwator', w: ['Ames', 'Barker', 'Clyde', 'Dunn', 'Ellery', 'Frost'] },
      { id: 'miejsce', nazwa: 'Wyspa', w: ['Bougainville', 'Choiseul', 'Nowa Georgia', 'Santa Isabel', 'Guadalcanal', 'Malaita'], mapa: ['wyspy', ['bougainville', 'choiseul', 'georgia', 'isabel', 'guadalcanal', 'malaita']] }],
    wsk: [
      { t: 'Dunn był dalej na południe niż Barker, a Barker dalej na południe niż Ellery.', r: ['i', ['rel', 'Barker', 'Dunn', 'miejsce', 'polnoc'], ['rel', 'Ellery', 'Barker', 'miejsce', 'polnoc']] },
      { t: 'Frost był dalej na wschód niż Ellery, ale dalej na północ niż on.', r: ['i', ['rel', 'Ellery', 'Frost', 'miejsce', 'zachod'], ['rel', 'Frost', 'Ellery', 'miejsce', 'polnoc']] },
      { t: 'Clyde był dalej na zachód niż Ames.', r: ['rel', 'Clyde', 'Ames', 'miejsce', 'zachod'] }
    ]
  },
  {
    id: 'zloto', rodzaj: 'os', os: 'miejsce', rok: 1939, miejsce: 'Droga na południowy wschód, wrzesień 1939', tytul: 'Pięć autobusów',
    wstep: 'Nocą jedzie kolumna pięciu autobusów z rezerwą banku. Światła są zgaszone. Liczy się kolejność: numer 1 jedzie na przedzie.',
    pytanie: 'Kto prowadził, co wiózł i którym jechał autobusem?',
    kat: [{ id: 'kierowca', nazwa: 'Za kierownicą', w: ['Irena', 'Leon', 'Maria', 'Stefan', 'Wacław'] },
      { id: 'ladunek', nazwa: 'Ładunek', w: ['sztaby złota', 'złote monety', 'benzyna', 'żywność', 'strażnicy'] },
      { id: 'miejsce', nazwa: 'Miejsce w kolumnie', w: ['1', '2', '3', '4', '5'] }],
    wsk: [
      { t: 'Irena jechała zaraz za autobusem z benzyną.', r: ['rel', 'benzyna', 'Irena', 'miejsce', 'tuzprzed'] },
      { t: 'Sztaby złota jechały przed złotymi monetami, a między nimi był dokładnie jeden autobus.', r: ['rel', 'sztaby złota', 'złote monety', 'miejsce', 'wczesniejo', 2] },
      { t: 'Strażnicy jechali na samym przedzie.', r: ['=', 'strażnicy', '1'] },
      { t: 'Maria jechała zaraz przed Stefanem, a Wacław gdzieś za nimi.', r: ['i', ['rel', 'Maria', 'Stefan', 'miejsce', 'tuzprzed'], ['rel', 'Stefan', 'Wacław', 'miejsce', 'przed']] },
      { t: 'Leon nie wiózł ani sztab, ani monet, ani benzyny.', r: ['nie', ['lub', 'Leon', ['sztaby złota', 'złote monety', 'benzyna']]] },
      { t: 'Żywność jechała dalej z tyłu niż złote monety.', r: ['rel', 'złote monety', 'żywność', 'miejsce', 'przed'] },
      { t: 'Wacław nie wiózł ani benzyny, ani strażników.', r: ['nie', ['lub', 'Wacław', ['benzyna', 'strażnicy']]] }
    ]
  },
  {
    id: 'lizbona', rodzaj: 'klamcy', rok: 1941, miejsce: 'Lizbona, wiosna 1941', tytul: 'Koperta z wizami', pytanie: 'Kto zabrał kopertę?', zasada: 'Dokładnie jedno zdanie jest prawdziwe, a cztery są fałszywe.', klamstw: 4, osoby: ['Almeida', 'Brandt', 'Costa', 'Doyle', 'Ferro'], role: ['kelner', 'handlarz', 'goniec', 'dziennikarz', 'pianista'],
    wstep: 'W hotelu zginęła koperta z wizami. Zabrała ją jedna z pięciu osób z holu. Portier spisał, co mówią. Stary inspektor od razu wie jedno: prawdę mówi tylko jedna z nich.',
    zdania: [
      { kto: 0, t: 'To Brandt.', r: ['win', 1] },
      { kto: 1, t: 'Almeida mówi prawdę.', r: ['nie', ['falsz', 0]] },
      { kto: 2, t: 'To nie ja.', r: ['nie', ['win', 2]] },
      { kto: 3, t: 'To Costa, Ferro albo ja.', r: ['win', 2, 4, 3] },
      { kto: 4, t: 'To Almeida.', r: ['win', 0] }
    ],
    rady: [
      'Poszukaj dwóch zdań, które zawsze są albo oba prawdziwe, albo oba fałszywe. Ile prawdziwych zdań może być w tej zagadce?',
      'Gdy jakieś zdanie jest na pewno fałszywe, odwróć je. Z „to X” robi się „to nie X”. Potem sprawdzaj pozostałe osoby po kolei i licz prawdziwe zdania.'
    ],
    droga: [
      'Brandt mówi: „Almeida mówi prawdę”. Te dwa zdania są więc albo oba prawdziwe, albo oba fałszywe.',
      'Prawdziwe zdanie jest tylko jedno, więc oba są fałszywe. To nie Brandt.',
      'Gdyby winny był Almeida, prawdziwe byłyby zdania Costy i Ferra. To o jedno za dużo.',
      'Gdyby winny był Doyle albo Ferro, prawdziwe byłyby zdania Costy i Doyle’a. Znowu dwa.',
      'Zostaje Costa. Wtedy prawdę mówi tylko Doyle.'
    ]
  },
  {
    id: 'paryz1919', rodzaj: 'tabela', rok: 1919, miejsce: 'Paryż, wiosna 1919', tytul: 'Maszyny do pisania',
    wstep: 'Konferencja pokojowa zasypuje Paryż papierami. Cztery osoby przepisują pilne dokumenty, każda w innym hotelu i innego dnia.',
    pytanie: 'Kto, gdzie, co i kiedy przepisał?',
    kat: [{ id: 'osoba', nazwa: 'Przy maszynie', w: ['Eleanor', 'Louise', 'Adam', 'Victor'] },
      { id: 'hotel', nazwa: 'Hotel', w: ['Majestic', 'Crillon', 'Lutetia', 'Champs-Élysées'] },
      { id: 'dok', nazwa: 'Dokument', w: ['protokół', 'opis mapy', 'telegram', 'przemówienie'] },
      { id: 'dzien', nazwa: 'Dzień', w: ['poniedziałek', 'wtorek', 'środa', 'czwartek'] }],
    wsk: [
      { t: 'Osoba z hotelu Crillon pisała dzień przed Victorem.', r: ['rel', 'Crillon', 'Victor', 'dzien', 'tuzprzed'] },
      { t: 'Protokół przepisano później niż przemówienie, ale wcześniej niż telegram.', r: ['i', ['rel', 'przemówienie', 'protokół', 'dzien', 'przed'], ['rel', 'protokół', 'telegram', 'dzien', 'przed']] },
      { t: 'Opis mapy powstał wcześniej niż protokół.', r: ['rel', 'opis mapy', 'protokół', 'dzien', 'przed'] },
      { t: 'Adam nie przepisywał ani opisu mapy, ani protokołu.', r: ['nie', ['lub', 'Adam', ['opis mapy', 'protokół']]] },
      { t: 'Osoba z hotelu Champs-Élysées pisała wcześniej niż osoba z hotelu Majestic.', r: ['rel', 'Champs-Élysées', 'Majestic', 'dzien', 'przed'] },
      { t: 'Eleanor pisała później w tygodniu niż Louise.', r: ['rel', 'Louise', 'Eleanor', 'dzien', 'przed'] },
      { t: 'W hotelu Majestic nie powstał telegram, a w hotelu Champs-Élysées nie powstał opis mapy.', r: ['i', ['!=', 'Majestic', 'telegram'], ['!=', 'Champs-Élysées', 'opis mapy']] },
      { t: 'Eleanor nie pracowała ani w hotelu Lutetia, ani w hotelu Crillon.', r: ['nie', ['lub', 'Eleanor', ['Lutetia', 'Crillon']]] }
    ]
  },
  {
    id: 'cichociemni', rodzaj: 'plan', plan: 'miejsce', rok: 1943, miejsce: 'Okupowana Polska, 1943', tytul: 'Sześć spadochronów',
    wstep: 'W ciągu jednej jesieni sześciu skoczków ląduje pod sześcioma miastami. Kierunki świata odczytuj z pinezek na mapie. Niebieska linia przez środek to Wisła.',
    pytanie: 'Kto wylądował pod którym miastem?',
    kat: [{ id: 'osoba', nazwa: 'Skoczek', w: ['„Żbik”', '„Topór”', '„Osa”', '„Grab”', '„Lin”', '„Kos”'] },
      { id: 'miejsce', nazwa: 'Miejsce zrzutu', w: ['Łowicz', 'Grójec', 'Końskie', 'Wyszków', 'Mińsk Mazowiecki', 'Puławy'], mapa: ['cichociemni', ['lowicz', 'grojec', 'konskie', 'wyszkow', 'minsk', 'pulawy']], strony: [0, 0, 0, 1, 1, 1] }],
    wsk: [
      { t: '„Żbik” i „Osa” wylądowali po tej samej stronie Wisły, a „Topór” po drugiej.', r: ['i', ['rel', '„Żbik”', '„Osa”', 'miejsce', 'tasamastrona'], ['rel', '„Osa”', '„Topór”', 'miejsce', 'innastrona']] },
      { t: '„Osa” wylądował dalej na południe niż „Żbik”, ale dalej na północ niż „Kos”.', r: ['i', ['rel', '„Żbik”', '„Osa”', 'miejsce', 'polnoc'], ['rel', '„Osa”', '„Kos”', 'miejsce', 'polnoc']] },
      { t: '„Kos” wylądował dalej na wschód niż „Topór”.', r: ['rel', '„Topór”', '„Kos”', 'miejsce', 'zachod'] },
      { t: '„Lin” wylądował dalej na południe niż „Kos”.', r: ['rel', '„Kos”', '„Lin”', 'miejsce', 'polnoc'] },
      { t: '„Topór” wylądował dalej na południe niż „Lin”.', r: ['rel', '„Lin”', '„Topór”', 'miejsce', 'polnoc'] }
    ]
  }
]);
