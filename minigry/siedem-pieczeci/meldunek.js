// ============================================================================
//  Poszukiwanie „Meldunek zdrajcy”: szpiedzy i oszustwa. Budowa pieczęci jak w akta-92.js.
//  Finał „litery” (finaly.js): w sześciu rozdziałach krótkich teczek jedna litera jest większa, a w jednym rozdziale zmieniono liczbę.
//    meldunki: [{ nr: pieczęć, teczka, krok: numer rozdziału od 0, slowo: w którym słowie, litera, tekst, rozdzial, z }]   zmiany w teczkach robi trop.js, tylko w karcie otwartej z gry
//  Po zmianie tekstu tych teczek uruchomić minigry/narzedzia/sprawdz-pieczecie.js.
// ============================================================================
(function () {
  'use strict';
  const H = 'mapa-historyczna/index.html', E = 'mapa-historyczno-gospodarcza/index.html', G = 'mapa-geograficzna/index.html', T = 'archiwum/index.html?teczka=';
  (window.POLOWANIA = window.POLOWANIA || []).push({
    id: 'meldunek', tytul: 'Meldunek zdrajcy', podtytul: 'Sześć kryjówek, sześć meldunków, jedno kłamstwo', trudnosc: 2,
    wstep: 'Pod sześcioma pieczęciami są miejsca, które udawały coś, czym nie były. Siódma prowadzi do teczek w Archiwum. Ktoś w nich pisał.',
    pieczecie: [
      {
        tytul: 'Prognoza z pustkowia', znak: 'maszt',
        tekst: ['Jesienią 1943 roku ktoś postawił na pustym wzgórzu w Ameryce Północnej maszt i dziesięć metalowych pojemników. Na jednym widniała nazwa urzędu, który nie istniał.', 'Ponad trzydzieści lat później natknął się na nie badacz i uznał, że to własność jego kraju. Dopiero w 1981 roku dziennik okrętu zdradził, kto naprawdę tu był.', 'Chodziło o pogodę. Przychodzi do Europy z zachodu, więc dobrze wiedzieć o niej wcześniej niż wróg.'],
        pytanie: 'Na jakim półwyspie stał maszt?', odp: ['Labrador', 'Półwysep Labrador', 'Labradorze'],
        blisko: [['kanad|fundland|funlandi', 'Dobry kierunek. Pieczęć pyta o półwysep.'], ['martin|hutton|torngat', 'Bardzo blisko. Pieczęć pyta o cały półwysep.'], ['grenland|islandi|spitsberg', 'Tam też walczono o pogodę, ale ta stacja stanęła w Ameryce Północnej.']],
        rady: ['Zapytaj, komu w 1943 roku brakowało wiadomości o pogodzie z Ameryki. Ten ktoś musiał przypłynąć tak, żeby nikt go nie zobaczył.', 'Sprzęt przywiózł niemiecki okręt podwodny. Wybrał wybrzeże Atlantyku, na którym prawie nikt nie mieszkał, na północ od Nowej Fundlandii.', 'Na mapie historycznej ustaw 1943 rok i przybliż północno-wschodni brzeg Kanady. Możesz też otworzyć kronikę II wojny o Kanadzie, Ameryce Łacińskiej i Karaibach.'],
        skarb: {
          nazwa: 'Labrador', kraj: 'Ameryka Północna', lat: 60.08, lng: -64.38, podp: [16, 7, 'start'], zdanie: 'Niemiecka stacja pogodowa udawała kanadyjską przez 38 lat.',
          prawda: '22 października 1943 roku okręt podwodny U-537 zakotwiczył w zatoce Martin. Załoga w 28 godzin ustawiła na brzegu samoczynną stację pogodową. Na pojemniku napisano „Canadian Meteor Service”, choć taki urząd nie istniał. Nadajnik zamilkł po kilku tygodniach. W 1977 roku widział go archeolog, ale wziął sprzęt za kanadyjski. Rozpoznano go w 1981 roku.',
          gdzie: ['Mapa: rok 1943', H + '?rok=1943&widok=60.08,-64.38,5'],
          zrodla: [['Weather station Kurt erected in Labrador in 1943, uboat.net', 'https://uboat.net/ops/weather_stations.htm'], ['Weather Station Kurt, Veterans Breakfast Club', 'https://veteransbreakfastclub.org/weather-station-kurt-the-only-armed-german-operation-on-north-american-soil-in-wwii/'], ['Kurt, blog archeologów z Nowej Fundlandii i Labradoru', 'https://nlarchaeology.wordpress.com/2011/06/24/kurt/']]
        }
      },
      {
        tytul: 'Kraina pocięta na kawałki', znak: 'nozyce', naMiejscu: 'ksiazka',
        tekst: ['W styczniu 1917 roku Berlin wysłał tajną depeszę. Chciał namówić sąsiada Stanów Zjednoczonych do sojuszu i obiecywał mu trzy krainy, które ten kraj dawniej stracił.', 'Szyfrant zamieniał słowa na liczby według książki. Dwie krainy zapisał bez kłopotu. Trzeciej w książce nie było, więc złożył ją z kawałków.', 'Tej pieczęci nie trzeba szukać na innych stronach. Niżej leży fragment depeszy i dwie nadpalone kartki z książki.'],
        pytanie: 'Jak nazywa się trzecia kraina?', odp: ['Arizona'],
        blisko: [['teksas|texas|nowy meksyk|new mexico|neu mexi', 'To jedna z dwóch krain, które były w książce. Pieczęć pyta o tę trzecią.'], ['^meksyk$|^mexi', 'To kraj, któremu złożono obietnicę. Pieczęć pyta o krainę.'], ['arkansas', 'Początek się zgadza, dalszy ciąg już nie. Ta kraina leży tuż przy Meksyku.']],
        rady: ['Nie odczytuj wszystkiego po kolei. Poszukaj liczby, która się powtarza i rozdziela wyliczankę. Potem zobacz, ile liczb przypada na każdą krainę.', '5870 to przecinek. Pierwsze cztery liczby po drugim przecinku to kawałki nazwy, każda daje jedną albo dwie litery. Dwie z nich znasz, dwie spaliły się na kartkach.', 'Na początku stoi AR, a na trzecim miejscu ON. Zapisz to z lukami i pomyśl o stanach USA, które graniczą z Meksykiem.'],
        skarb: {
          nazwa: 'Arizona', kraj: 'Stany Zjednoczone', lat: 34.3, lng: -111.7, podp: [14, 26, 'start'], zdanie: 'Szyfrant pociął jej nazwę na cztery liczby.',
          prawda: 'Tajną depeszę wysłał 16 stycznia 1917 roku Arthur Zimmermann, niemiecki sekretarz stanu. Meksyk miał odzyskać Teksas, Nowy Meksyk i Arizonę. W wersji, która poszła do Meksyku, Arizonę zapisano czterema grupami: AR, IZ, ON, A. Depeszę odczytali Brytyjczycy, a jej ogłoszenie przybliżyło Stany Zjednoczone do wojny.',
          uwaga: 'Kartki z książki ułożono na potrzeby gry. Liczby i ich znaczenia pochodzą z prawdziwej depeszy.',
          gdzie: ['Mapa: rok 1917', H + '?rok=1917&widok=52.51,13.38,8'],
          zrodla: [['Original Decipher of the Zimmermann Telegram, amerykańskie Archiwa Narodowe', 'https://docsteach.org/document/zimmermann-telegram-decode-worksheet/'], ['Zimmermann-Telegramm, kryptografie.de', 'https://kryptografie.de/kryptografie/chiffre/zimmermann-telegramm.htm'], ['J. von zur Gathen, Zimmermann Telegram: The Original Draft, Uniwersytet w Bonn (PDF)', 'https://cosec.bit.uni-bonn.de/fileadmin/user_upload/publications/pubs/gat07a.pdf'], ['The Zimmermann Telegram, Cryptologic Quarterly, NSA (PDF)', 'https://www.nsa.gov/portals/75/documents/news-features/declassified-documents/cryptologic-quarterly/the_zimmermann_telegram.pdf']]
        }
      },
      {
        tytul: 'Metal od przeciwnika', znak: 'samolot',
        tekst: ['Samolot miał latać trzy razy szybciej niż dźwięk i fotografować przeciwnika z ogromnej wysokości. Zwykły kadłub by się przegrzał, więc potrzebny był tytan.', 'Najwięcej tytanu miał na sprzedaż akurat ten, kogo samolot miał podglądać. Metal kupowały więc podstawione firmy.', 'W tym samym tajnym dziale zbudowano wcześniej inny samolot szpiegowski. To on zrobił zdjęcia, od których zaczął się kryzys kubański. Znajdź zakłady, w których ten dział pracował w czasach obu samolotów.'],
        pytanie: 'W jakim mieście stały te zakłady?', odp: ['Burbank'],
        blisko: [['palmdale', 'Blisko. Tajny dział mieści się tam dzisiaj, ale w latach sześćdziesiątych pracował w innym mieście.'], ['lockheed|skunk', 'To właściwa firma. Pieczęć pyta o miasto.'], ['los angeles|kaliforn|califor', 'Dobra okolica. Pieczęć pyta o mniejsze miasto.'], ['strefa|area|groom|nevad|roswell', 'Tam te samoloty sprawdzano. Budowano je gdzie indziej.']],
        rady: ['Zacznij od nazw samolotów. Pomyśl, kto w czasie zimnej wojny fotografował Kubę i ZSRR z wielkiej wysokości. Potem szukaj nie lotniska, lecz fabryki.', 'Samoloty to SR-71 i U-2, a zbudował je Lockheed. Fabryki pokazuje mapa gospodarcza. Uważaj na rok, bo po zimnej wojnie dział się przeprowadził.', 'Na mapie gospodarczej ustaw 1962 rok i przybliż okolice Los Angeles. Klikaj znaki fabryk samolotów i szukaj w opisie obu nazw.'],
        skarb: {
          nazwa: 'Burbank', kraj: 'Stany Zjednoczone', lat: 34.2, lng: -118.36, podp: [-8, -18, 'start'], zdanie: 'Samolot, który podglądał ZSRR, zbudowano z radzieckiego metalu.',
          prawda: 'W Burbank koło Los Angeles pracował tajny dział firmy Lockheed, znany jako Skunk Works. Powstały tu U-2, A-12 i pierwsze SR-71. Ich kadłuby były prawie całe ze stopów tytanu. Kupowano go między innymi w ZSRR, przez podstawione firmy. Nazw tych firm nie ujawniono do dziś.',
          uwaga: 'O zakupach w ZSRR opowiadają głównie wspomnienia ludzi z tego programu, a nie odtajnione umowy.',
          gdzie: ['Mapa gospodarcza: rok 1962', E + '?rok=1962&widok=34.2,-118.36,8'],
          zrodla: [['Transporting the CIA A-12 Blackbird, Roadrunners Internationale', 'https://www.roadrunnersinternationale.com/transporting_the_a-12.html'], ['The Ukrainian links of America’s legendary SR-71 spy plane, Arsenal', 'https://www.arsenal.eu/p/the-ukrainian-links-of-america-s-legendary-sr-71-spy-plane-30fc'], ['CIA stored in boxes Oxcart spy planes, The Aviation Geek Club', 'https://theaviationgeekclub.com/did-you-know-to-keep-the-a-12-project-secret-cia-stored-in-boxes-oxcart-spy-planes-and-moved-them-from-skunk-works-production-site-to-area-51/'], ['The Crazy Story of How Russia ‘Helped’ Build the SR-71, The National Interest', 'https://nationalinterest.org/blog/buzz/crazy-story-how-russia-helped-build-sr-71-blackbird-187431']]
        }
      },
      {
        tytul: 'Czwarty komin', znak: 'komin',
        tekst: ['Krążownik miał trzy kominy. Przed świtem jego załoga ustawiła czwarty, z drewna i płótna.', 'Straż portowa zobaczyła sylwetkę brytyjskiego krążownika i przepuściła go bez ostrzeżenia. Dopiero w środku na maszt poszła prawdziwa bandera.', 'Kwadrans później na dnie leżał rosyjski krążownik. Był pierwszy rok wielkiej wojny, a port leżał bardzo daleko od Europy, przy wejściu do cieśniny, którą statki płyną na Daleki Wschód.'],
        pytanie: 'Jak nazywa się ten port?', odp: ['Penang', 'Pinang', 'George Town', 'Georgetown'],
        blisko: [['malaj|malezj|malak', 'Dobra okolica. Pieczęć pyta o nazwę portu.'], ['singapur', 'Ta sama cieśnina, ale drugi koniec.'], ['emden', 'To właściwy krążownik. Pieczęć pyta o port.'], ['madras|chennai|kokos|cocos', 'Ten sam okręt był i tam, ale czwarty komin przydał mu się gdzie indziej.']],
        rady: ['Najpierw okręt, potem miejsce. Zapytaj, który niemiecki krążownik w 1914 roku został na oceanie sam i długo wszystkich zwodził.', 'To „Emden”. Ciasna cieśnina na drodze z Indii do Chin to Malakka. Port leżał w brytyjskiej kolonii, przy jej północnym wejściu.', 'Na mapie historycznej ustaw 1914 rok i przybliż zachodni brzeg Półwyspu Malajskiego. Opowiada o tym też kronika I wojny o okrętach nawodnych.'],
        skarb: {
          nazwa: 'Penang', kraj: 'Malaje Brytyjskie', lat: 5.42, lng: 100.35, podp: [-14, 26, 'end'], zdanie: 'Niemiecki krążownik wpłynął do portu jako brytyjski.',
          prawda: '28 października 1914 roku krążownik „Emden” kapitana Karla von Müllera wpłynął do Penangu z atrapą czwartego komina. Wyglądał jak brytyjski krążownik. Zatopił dwiema torpedami rosyjski „Żemczug”, a przy wyjściu z portu francuski niszczyciel „Mousquet”. Zatopienie „Emdena” w listopadzie 1914 roku zakończyło ten rejs.',
          gdzie: ['Mapa: rok 1914', H + '?rok=1914&widok=5.42,100.35,7'],
          zrodla: [['Penang Raid, 28 October 1914, historyofwar.org', 'https://www.historyofwar.org/articles/raid_penang.html'], ['The Day the Emden Came A-Calling, Naval Historical Society of Australia', 'https://navyhistory.au/the-day-the-emden-came-a-calling/'], ['Battle of Penang Part 2: SMS Emden, Paul Ooi Model Works', 'https://www.paulooimodelworks.com/battle-of-penang-part-2-sms-emden/']]
        }
      },
      {
        tytul: 'Miasto, o którym milczano', znak: 'dolina',
        tekst: ['W dolinie między skałami wyrosło miasto. Mieszkało w nim około czterdziestu tysięcy ludzi, a domy stały tuż przy pasie startowym.', 'Nie było go na mapach. Mocarstwo, które je utrzymywało, oficjalnie w tym kraju nie walczyło.', 'Większość mieszkańców należała do ludu z gór, który opowiada swoją historię haftem. Gdy w 1975 roku wszystko się skończyło, tysiące ludzi uciekały na tratwach przez Mekong.'],
        pytanie: 'Jak nazywało się to miasto?', odp: ['Long Tieng', 'Long Cheng', 'Long Chieng', 'Long Chen', 'Longtieng'],
        blisko: [['hmong|miao', 'To właściwy lud. Pieczęć pyta o miasto.'], ['laos|xieng|vien|wient', 'Dobry kraj. Pieczęć pyta o miasto, którego nie było na mapach.'], ['ban vinai|nong khai|tajland', 'Tam uciekinierzy dotarli. Pieczęć pyta o miejsce, z którego uciekali.'], ['vang pao|cia', 'To prawda, ale pieczęć pyta o miasto.']],
        rady: ['O mieście, którego nie było na mapach, opowiadają ci, którzy w nim mieszkali. Pomyśl więc najpierw o ludzie, a nie o wojnie.', 'To Hmong, sojusznicy CIA w tajnej wojnie w Laosie. O ludach opowiada mapa geograficzna.', 'Na mapie geograficznej wybierz lud Hmong i przybliż środkowy Laos, na północ od Wientianu. Szukaj znaku, w którego nazwie jest mowa o mapie.'],
        skarb: {
          nazwa: 'Long Tieng', kraj: 'Laos', lat: 19.112, lng: 102.918, podp: [-16, -10, 'end'], zdanie: 'Czterdzieści tysięcy ludzi i ani jednej kropki na mapie.',
          prawda: 'CIA założyła bazę w 1962 roku dla generała Vang Pao i jego oddziałów. Pod koniec lat sześćdziesiątych mieszkało tu, zależnie od źródła, od 30 do 50 tysięcy ludzi, głównie Hmong. W maju 1975 roku samoloty zabrały tylko niewielką ich część.',
          gdzie: ['Mapa geograficzna: Hmong', G + '?widok=19.112,102.918,8'],
          zrodla: [['Long Tieng, Laos: Once ‘the most secret place on Earth’, CNN', 'https://edition.cnn.com/travel/long-tieng-laos-cia-runway-air-america-cold-war-intl-hnk-ml'], ['Ravens of Long Tieng, Smithsonian Magazine', 'https://www.smithsonianmag.com/air-space-magazine/ravens-of-long-tieng-284722/'], ['A CIA military base was their home during the ‘Secret War’, Star Tribune', 'https://www.startribune.com/cia-military-base-during-secret-war-in-laos-draws-hmong-american-visitors/601328781']]
        }
      },
      {
        tytul: 'Grób kogoś, kto się nie urodził', znak: 'koperta',
        tekst: ['Na pewnym cmentarzu leży major, który nigdy nie istniał. Miał narzeczoną, debet w banku i rachunek za pierścionek. Wszystko wymyślono przy biurku.', 'Rybak wyłowił go z morza wiosną 1943 roku. Teczka przypięta łańcuchem do munduru miała trafić w cudze ręce. I trafiła.', 'Prawdziwe nazwisko zmarłego dopisano na nagrobku dopiero po ponad pięćdziesięciu latach. Takie historie leżą w Archiwum.'],
        pytanie: 'W jakim mieście go pochowano?', odp: ['Huelva', 'Huelwa', 'Huelvie'],
        blisko: [['hiszpan|andaluz', 'Dobry kraj. Pieczęć pyta o miasto.'], ['kadyks|cadiz', 'Tam wydarzył się wypadek, od którego wziął się pomysł. Grób jest gdzie indziej.'], ['martin|michael|mincemeat', 'To właściwa sprawa. Pieczęć pyta o miasto z grobem.'], ['sycyli|grecj|sardyn|londyn|cardiff', 'To miejsce też jest w tej historii, ale grób leży w innym.']],
        rady: ['Zapytaj, po co ktoś wymyślał cały życiorys zmarłemu. Ktoś miał przeczytać jego listy i w nie uwierzyć.', 'To brytyjski podstęp przed lądowaniem na Sycylii. W Archiwum są teczki o wydarzeniach z 1943 roku, a jeden podtytuł mówi o fałszywych listach.', 'W Archiwum otwórz teczkę „Mincemeat”. O pogrzebie z honorami mówi osobny rozdział.'],
        skarb: {
          nazwa: 'Huelva', kraj: 'Hiszpania', lat: 37.26, lng: -6.95, podp: [-16, 7, 'end'], zdanie: 'Wymyślony major leży w prawdziwym grobie.',
          prawda: 'Brytyjski wywiad ubrał ciało bezdomnego Walijczyka Glyndwra Michaela w mundur i dał mu nazwisko William Martin. Fałszywe listy przekonały Niemców, że alianci uderzą na Grecję i Sardynię. W lipcu 1943 roku wylądowali na Sycylii.',
          gdzie: ['Teczka w Archiwum', T + 'mincemeat-1943'],
          zrodla: [['The True Story of Operation Mincemeat, Commonwealth War Graves Commission', 'https://www.cwgc.org/our-work/blog/the-man-who-never-was/'], ['Operation Mincemeat, Sky History', 'https://history.co.uk/article/operation-mincemeat'], ['Operation Mincemeat, Andalucia.com', 'https://andalucia.com/history/operation-mincemeat'], ['Operation Mincemeat, Cradle of Aviation Museum', 'https://www.cradleofaviation.org/history/history/historical_events/operation-mincemeat.html']]
        }
      }
    ],
    final: {
      typ: 'litery', tytul: 'Pięciu mówi prawdę',
      tekst: ['Z każdej kryjówki przyszedł meldunek. Prowadzi do jednego rozdziału w krótkiej teczce w Archiwum. W tym rozdziale jedna litera jest większa od pozostałych.', 'Jeden meldunek wysłał zdrajca i jego litera jest fałszywa. Zdradza go jeszcze jedno: w jego rozdziale zmieniona jest jedna cyfra. Prawdziwa liczba nadal stoi gdzie indziej w tej samej teczce, podana za tym samym źródłem.', 'Odrzuć literę zdrajcy. Pozostałe ułóż według dat przy rozdziałach, od najdawniejszej do najnowszej. Na koniec podaj liczbę, którą zdrajca chciał ukryć.'],
      meldunki: [
        { nr: 0, teczka: 'most-iii-1944', krok: 9, slowo: 'trwała', litera: 'R', rozdzial: '„Lądowanie bez hamulców” w teczce „Most III”', tekst: 'Mój sprzęt leżał na wzgórzu 38 lat i nikt go nie rozpoznał. Inny niemiecki sprzęt zabrano nocą samolotem, który ugrzązł w błocie. Czytaj o tym, jak ta maszyna siadała o świcie.' },
        { nr: 1, teczka: 'akcja-goral-1943', krok: 6, slowo: 'konspiracyjnym', litera: 'S', rozdzial: '„Ciocia wyjechała” w teczce Akcja „Góral”', tekst: 'U mnie jedno słowo pocięto na cztery liczby. W Warszawie wystarczyły dwa słowa przez telefon i było wiadomo, że pieniądze już jadą. Czytaj rozdział, który nazywa się tak jak ta wiadomość.' },
        { nr: 2, teczka: 'able-archer-1983', krok: 3, slowo: 'zgłaszają', litera: 'A', rozdzial: '„Samolot i fałszywy alarm” w teczce „Able Archer 83”', tekst: 'Mój samolot patrzył na wroga z góry. Potem robiły to satelity. Pewnej jesieni zobaczyły pięć rakiet, których nie było. Czytaj o tamtym wrześniu.' },
        { nr: 3, teczka: 'cuszima-1905', krok: 2, slowo: 'komisja', litera: 'M', rozdzial: '„Wojna z rybakami” w teczce „Cuszima 1905”', tekst: 'U mnie wroga wzięto za swojego. Dziesięć lat wcześniej inna flota wzięła rybaków za wroga, zanim dopłynęła na swoją wielką bitwę. Czytaj o tej nocy.' },
        { nr: 4, teczka: 'stasi', krok: 2, slowo: 'smakowała', litera: 'K', rozdzial: '„Trzy kieliszki” w teczce „Stasi”', tekst: 'Mojego miasta nie było na mapie. Gdzie indziej znikali ludzie. Dziennikarz poszedł na kolację w jednej części Berlina, a obudził się w areszcie w drugiej. Czytaj o tej kolacji.' },
        { nr: 5, teczka: 'mincemeat-1943', krok: 5, slowo: 'wkładają', litera: 'A', rozdzial: '„List i rzęsa” w teczce „Mincemeat”', tekst: 'Wróć do teczki, w której jest mój grób. Do koperty włożono coś tak drobnego, że złodziej tego nie zauważył. Czytaj rozdział o tym liście.' }
      ],
      klamca: 0, falsz: { teczka: 'most-iii-1944', krok: 9, prawda: '5.43', podmiana: '3.43' }, slowo: 'MASKA',
      pytanie: 'Jaka liczba powinna stać w rozdziale zdrajcy?', odp: ['5.43', '05.43'], scisle: true, blisko: [['^0?3[ -]?43$', 'To liczba podstawiona przez zdrajcę. Prawdziwa stoi dalej w tej samej teczce.']],
      rady: ['Najpierw zbierz litery, a dopiero potem szukaj kłamcy. Różne źródła mogą podawać różne liczby i to nie jest kłamstwo. Szukaj miejsca, w którym to samo źródło podaje raz jedno, raz drugie.', 'Zmieniona jest godzina, a nie data ani liczba ludzi. Prawdziwa stoi w tabeli „Co podają źródła” dalej w tej samej teczce.', 'Porównaj godziny w teczce o samolocie w błocie. Potem ułóż pięć pozostałych liter według dat: jedna z 1904 roku, dwie z 1943, jedna z 1955, jedna z 1983. Z dwóch liter z 1943 roku pierwsza jest wiosenna.'],
      nazwa: 'Maska',
      sens: ['Każda kryjówka nosiła maskę. Stacja na Labradorze udawała kanadyjską, a „Emden” brytyjski krążownik. Kraina ukryła się w liczbach, tytan w papierach nieznanych firm, miasto w pustym miejscu na mapie. Major z Huelvy cały był maską.', 'Zdrajcą był meldunek z Labradoru. W teczce „Most III” zmienił godzinę powrotu samolotu z 5.43 na 3.43, ale zapomniał o tabeli.'],
      prawda: 'Prawdziwa godzina to 5.43. W teczce znów jest właściwa liczba i zwykłe litery.',
      gdzie: ['Teczki w Archiwum', 'archiwum/index.html?zakladka=teczki'],
      zrodla: [['Operation Mincemeat, Sky History', 'https://history.co.uk/article/operation-mincemeat'], ['Weather station Kurt, uboat.net', 'https://uboat.net/ops/weather_stations.htm'], ['Penang Raid, historyofwar.org', 'https://www.historyofwar.org/articles/raid_penang.html']]
    }
  });
})();
