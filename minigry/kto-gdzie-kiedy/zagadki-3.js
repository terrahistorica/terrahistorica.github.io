// Teczka 3: „Zimny trop” (trudne). Opis pól i reguł: logika.js. Notki i źródła: tlo.js. Sprawdzenie: narzedzia/sprawdz-zagadki.js
ZAGADKI.dodaj(2, [
  {
    id: 'berlin61', rodzaj: 'tabela', rok: 1961, miejsce: 'Berlin, październik 1961', tytul: 'Martwe skrzynki',
    wstep: 'Czterech agentów nigdy się nie spotyka. Zostawiają rzeczy w skrytkach, a ktoś inny je później zabiera. Kontrwywiad złożył z obserwacji taką listę.',
    pytanie: 'Kto, gdzie, co i kiedy zostawił?',
    kat: [{ id: 'agent', nazwa: 'Agent', w: ['„Amsel”', '„Falke”', '„Luchs”', '„Otter”'] },
      { id: 'skrytka', nazwa: 'Skrytka', w: ['pusty pień', 'ławka w parku', 'luźna cegła', 'automat na stacji'] },
      { id: 'rzecz', nazwa: 'Zawartość', w: ['klisza', 'klucz', 'pieniądze', 'rozkaz'] },
      { id: 'dzien', nazwa: 'Dzień', w: ['poniedziałek', 'wtorek', 'czwartek', 'sobota'], licz: [1, 2, 4, 6] }],
    wsk: [
      { t: 'Z dwóch agentów, „Falke” i „Otter”, jeden zostawił klucz, a drugi korzystał z luźnej cegły.', r: ['warianty', [['=', '„Falke”', 'klucz'], ['=', '„Otter”', 'luźna cegła']], [['=', '„Otter”', 'klucz'], ['=', '„Falke”', 'luźna cegła']]] },
      { t: 'Pieniądze zostawiono dokładnie dwa dni po kliszy. Licz dni kalendarza, także te, których nie ma w tabeli.', r: ['rel', 'klisza', 'pieniądze', 'dzien', 'wczesniejo', 2] },
      { t: 'Agent „Luchs” był przy skrytce później niż osoba, która używała pustego pnia.', r: ['rel', 'pusty pień', '„Luchs”', 'dzien', 'przed'] },
      { t: 'Skrytki przy automacie na stacji użyto później niż skrytki za luźną cegłą.', r: ['rel', 'luźna cegła', 'automat na stacji', 'dzien', 'przed'] },
      { t: 'Agent „Falke” był przy skrytce wcześniej niż „Otter”.', r: ['rel', '„Falke”', '„Otter”', 'dzien', 'przed'] },
      { t: 'Agent „Amsel” nie zostawił pieniędzy, a „Luchs” nie zostawił rozkazu.', r: ['i', ['!=', '„Amsel”', 'pieniądze'], ['!=', '„Luchs”', 'rozkaz']] },
      { t: 'W pustym pniu nie było klucza.', r: ['!=', 'pusty pień', 'klucz'] },
      { t: 'Klucz zostawiono wcześniej niż rozkaz.', r: ['rel', 'klucz', 'rozkaz', 'dzien', 'przed'] },
      { t: 'Jeśli „Falke” korzystał z ławki, to „Amsel” był przy skrytce w czwartek.', r: ['jesli', ['=', '„Falke”', 'ławka w parku'], ['=', '„Amsel”', 'czwartek']] }
    ]
  },
  {
    id: 'panama', rodzaj: 'os', os: 'miejsce', rok: 1914, miejsce: 'Kanał Panamski, jesień 1914', tytul: 'Kolejka do śluzy', zapas: 1,
    wstep: 'Pięć statków czeka w kolejce do nowego kanału. Każdy wiezie co innego. Numer 1 wpływa do śluzy pierwszy.',
    pytanie: 'Który statek stoi na którym miejscu i co wiezie?',
    kat: [{ id: 'statek', nazwa: 'Statek', w: ['„Alma”', '„Boreas”', '„Cordoba”', '„Dundee”', '„Estrella”'] },
      { id: 'ladunek', nazwa: 'Ładunek', w: ['saletra', 'cukier', 'drewno', 'jęczmień', 'konserwy'] },
      { id: 'miejsce', nazwa: 'Miejsce w kolejce', w: ['1', '2', '3', '4', '5'] }],
    wsk: [
      { t: '„Dundee” stoi przed statkiem „Cordoba”, a między nimi są dokładnie dwa inne.', r: ['rel', '„Dundee”', '„Cordoba”', 'miejsce', 'wczesniejo', 3] },
      { t: 'Statek z konserwami stoi zaraz przed statkiem z saletrą.', r: ['rel', 'konserwy', 'saletra', 'miejsce', 'tuzprzed'] },
      { t: '„Alma” stoi przed statkiem „Boreas”, ale za statkiem „Estrella”.', r: ['i', ['rel', '„Alma”', '„Boreas”', 'miejsce', 'przed'], ['rel', '„Estrella”', '„Alma”', 'miejsce', 'przed']] },
      { t: 'Albo „Cordoba” wiezie cukier, albo „Estrella” wiezie drewno. Nie jedno i drugie.', r: ['albo', ['=', '„Cordoba”', 'cukier'], ['=', '„Estrella”', 'drewno']] },
      { t: 'Statek z jęczmieniem nie stoi obok statku z cukrem.', r: ['nie', ['rel', 'jęczmień', 'cukier', 'miejsce', 'obok']] },
      { t: 'Drewno nie jest na żadnym z dwóch pierwszych miejsc.', r: ['nie', ['lub', 'drewno', ['1', '2']]] },
      { t: '„Boreas” nie wiezie konserw ani cukru.', r: ['nie', ['lub', '„Boreas”', ['konserwy', 'cukier']]] },
      { t: 'Cukier jest bliżej śluzy niż drewno.', r: ['rel', 'cukier', 'drewno', 'miejsce', 'przed'] },
      { t: 'Saletry nie wiezie ani „Dundee”, ani „Cordoba”.', r: ['nie', ['lub', 'saletra', ['„Dundee”', '„Cordoba”']]] }
    ]
  },
  {
    id: 'konwoj', rodzaj: 'plan', plan: 'miejsce', rok: 1942, miejsce: 'Północny Atlantyk, 1942', tytul: 'Szyk konwoju',
    wstep: 'Sześć statków płynie w trzech kolumnach, po dwa w każdej. Pierwsza cyfra miejsca to kolumna, druga to kolejność w kolumnie. Dziób każdego jest skierowany w górę planu. Każdy statek wiezie co innego.',
    pytanie: 'Który statek płynie na którym miejscu i co wiezie?',
    kat: [{ id: 'statek', nazwa: 'Statek', w: ['„Alder”', '„Birch”', '„Cedar”', '„Dove”', '„Elm”', '„Fir”'] },
      { id: 'ladunek', nazwa: 'Ładunek', w: ['ropa', 'amunicja', 'zboże', 'stal', 'mięso', 'drewno'] },
      { id: 'miejsce', nazwa: 'Miejsce', w: ['11', '21', '31', '12', '22', '32'], xy: [[100, 100], [200, 100], [300, 100], [100, 200], [200, 200], [300, 200]], lacza: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] }],
    wsk: [
      { t: 'Ropa i amunicja płyną w tej samej kolumnie.', r: ['rel', 'ropa', 'amunicja', 'miejsce', 'kolumna'] },
      { t: 'Statek z amunicją ma inny statek i po lewej, i po prawej burcie.', r: ['lub', 'amunicja', ['21', '22']] },
      { t: '„Fir” płynie zaraz za statkiem „Elm”, w tej samej kolumnie.', r: ['i', ['rel', '„Elm”', '„Fir”', 'miejsce', 'kolumna'], ['rel', '„Elm”', '„Fir”', 'miejsce', 'polnoc']] },
      { t: 'Mięso płynie zaraz za zbożem, w tej samej kolumnie.', r: ['i', ['rel', 'zboże', 'mięso', 'miejsce', 'kolumna'], ['rel', 'zboże', 'mięso', 'miejsce', 'polnoc']] },
      { t: '„Birch” nie wiezie ani stali, ani mięsa, ani zboża.', r: ['nie', ['lub', '„Birch”', ['stal', 'mięso', 'zboże']]] },
      { t: 'Stal płynie dalej na prawo niż zboże.', r: ['rel', 'zboże', 'stal', 'miejsce', 'zachod'] },
      { t: 'Drewno płynie w tylnym rzędzie.', r: ['lub', 'drewno', ['12', '22', '32']] },
      { t: '„Alder” i „Birch” płyną w tej samej kolumnie.', r: ['rel', '„Alder”', '„Birch”', 'miejsce', 'kolumna'] },
      { t: '„Elm” nie wiezie amunicji.', r: ['!=', '„Elm”', 'amunicja'] },
      { t: '„Dove” nie wiezie zboża ani stali.', r: ['nie', ['lub', '„Dove”', ['zboże', 'stal']]] },
      { t: '„Fir” płynie burta w burtę ze statkiem z drewnem.', r: ['rel', '„Fir”', 'drewno', 'miejsce', 'obok'] }
    ]
  },
  {
    id: 'banknoty', rodzaj: 'klamcy', rok: 1925, miejsce: 'Lizbona, grudzień 1925', tytul: 'Dwa razy ten sam numer', pytanie: 'Kto podmienił paczki?', zasada: 'Dokładnie dwa zdania są fałszywe.', klamstw: 2, osoby: ['Abel', 'Bento', 'Carlos', 'Duarte', 'Elvira'], role: ['kasjer', 'księgowy', 'skarbnik', 'woźny', 'sekretarka'],
    wstep: 'W banku znaleziono banknoty o powtórzonych numerach. Ktoś z pięciu urzędników podmienił paczki. Dwie osoby kłamią, trzy mówią prawdę.',
    zdania: [
      { kto: 0, t: 'To Duarte albo Elvira.', r: ['win', 3, 4] },
      { kto: 1, t: 'Carlos kłamie.', r: ['falsz', 2] },
      { kto: 2, t: 'To nie Duarte.', r: ['nie', ['win', 3]] },
      { kto: 3, t: 'Bento kłamie.', r: ['falsz', 1] },
      { kto: 4, t: 'Abel mówi prawdę.', r: ['nie', ['falsz', 0]] }
    ],
    rady: [
      'Zanim zaczniesz szukać winnego, ustal, kto z kim się zgadza. Zdania „X kłamie” i „X mówi prawdę” wiążą dwie osoby ze sobą.',
      'Podziel świadków na dwie grupy: Abel z Elvirą oraz Bento, Carlos i Duarte. Ile kłamstw może być w każdej grupie? Razem muszą być dwa.'
    ],
    droga: [
      'Elvira potwierdza słowa Abla, więc oboje mówią prawdę albo oboje kłamią.',
      'Bento mówi, że Carlos kłamie, a Duarte mówi, że Bento kłamie. W tej trójce kłamie albo tylko Bento, albo Carlos i Duarte.',
      'Kłamstw jest dokładnie dwa. Gdyby kłamali Abel i Elvira, w trójce nie mogłoby być żadnego, a jakieś jest zawsze.',
      'Kłamią więc Carlos i Duarte. Carlos mówił: „To nie Duarte”, a to nieprawda.',
      'Zrobił to Duarte. Zgadza się też zdanie Abla: Duarte albo Elvira.'
    ]
  },
  {
    id: 'everest', rodzaj: 'tabela', rok: 1953, miejsce: 'Mount Everest, maj 1953', tytul: 'Pięć obozów',
    wstep: 'Pięciu Szerpów niesie zapasy coraz wyżej. Każdy kończy marsz w innym obozie. Im większy numer, tym wyżej leży obóz.',
    pytanie: 'Kto, co i dokąd zaniósł?',
    kat: [{ id: 'osoba', nazwa: 'Szerpa', w: ['Pasang', 'Dorje', 'Nima', 'Lhakpa', 'Mingma'] },
      { id: 'ladunek', nazwa: 'Ładunek', w: ['tlen', 'liny', 'namiot', 'paliwo', 'żywność'] },
      { id: 'oboz', nazwa: 'Obóz', w: ['III', 'IV', 'V', 'VI', 'VII'] }],
    wsk: [
      { t: 'Tlen trafił dokładnie dwa obozy wyżej niż liny.', r: ['rel', 'liny', 'tlen', 'oboz', 'wczesniejo', 2] },
      { t: 'Z dwóch Szerpów, Pasanga i Dorje, jeden niósł liny, a drugi doszedł do obozu VI.', r: ['warianty', [['=', 'Pasang', 'liny'], ['=', 'Dorje', 'VI']], [['=', 'Dorje', 'liny'], ['=', 'Pasang', 'VI']]] },
      { t: 'Namiot dotarł wyżej niż paliwo, a paliwo wyżej niż żywność.', r: ['i', ['rel', 'paliwo', 'namiot', 'oboz', 'przed'], ['rel', 'żywność', 'paliwo', 'oboz', 'przed']] },
      { t: 'Mingma doszedł wyżej niż Pasang.', r: ['rel', 'Pasang', 'Mingma', 'oboz', 'przed'] },
      { t: 'Lhakpa doszedł wyżej niż Mingma.', r: ['rel', 'Mingma', 'Lhakpa', 'oboz', 'przed'] },
      { t: 'Dorje nie niósł paliwa.', r: ['!=', 'Dorje', 'paliwo'] }
    ]
  },
  {
    id: 'blitz', rodzaj: 'plan', plan: 'miejsce', rok: 1940, miejsce: 'Londyn, grudzień 1940', tytul: 'Noc pod ziemią',
    wstep: 'Podczas nalotu sześcioro znajomych schroniło się na sześciu stacjach metra. Odcinek to droga między dwiema stacjami połączonymi linią na planie. Plan jest uproszczony.',
    pytanie: 'Kto spędził noc na której stacji?',
    kat: [{ id: 'osoba', nazwa: 'Osoba', w: ['Ivy', 'Joan', 'Frank', 'Harold', 'Nora', 'Percy'] },
      { id: 'miejsce', nazwa: 'Stacja', w: ['Aldwych', 'Holborn', 'Piccadilly Circus', 'Bank', 'Liverpool Street', 'Elephant & Castle'], xy: [[250, 215], [250, 120], [90, 190], [430, 190], [560, 110], [330, 360]], lacza: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [2, 5]] }],
    wsk: [
      { t: 'Od Franka do Nory są dokładnie trzy odcinki najkrótszą drogą.', r: ['rel', 'Frank', 'Nora', 'miejsce', 'krok', 3] },
      { t: 'Od Harolda do Percy’ego są dokładnie trzy odcinki najkrótszą drogą.', r: ['rel', 'Harold', 'Percy', 'miejsce', 'krok', 3] },
      { t: 'Od Joan do Franka są dokładnie dwa odcinki najkrótszą drogą.', r: ['rel', 'Joan', 'Frank', 'miejsce', 'krok', 2] },
      { t: 'Ivy i Percy byli na sąsiednich stacjach.', r: ['rel', 'Ivy', 'Percy', 'miejsce', 'obok'] },
      { t: 'Na planie stacja Harolda leży bardziej na prawo niż stacja Joan.', r: ['rel', 'Joan', 'Harold', 'miejsce', 'zachod'] }
    ]
  }
]);
