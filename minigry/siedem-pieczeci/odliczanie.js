// ============================================================================
//  Poszukiwanie „Sześć odliczań”: rakiety i kosmos. Budowa pieczęci jak w akta-92.js.
//  Finał „orbity” (finaly.js): każde miejsce daje imię pierwszego satelity i liczbę, liczba wskazuje literę, daty startów ustawiają wiersze.
//    wiersze: [{ nr: pieczęć, imie: 'SPUTNIK', odp, blisko, jak: pytanie o imię, ile: pytanie o liczbę, poz: która litera, kiedy }]   kolejnosc: numery wierszy od najdawniejszego startu
// ============================================================================
(function () {
  'use strict';
  const H = 'mapa-historyczna/index.html', E = 'mapa-historyczno-gospodarcza/index.html';
  (window.POLOWANIA = window.POLOWANIA || []).push({
    id: 'odliczanie', tytul: 'Sześć odliczań', podtytul: 'Sześć państw, sześć startów, jedno wspólne słowo', trudnosc: 3,
    wstep: 'Sześć razy liczono w dół do zera. Pod pieczęciami są ludzie, miejsca i nazwy z tych sześciu dni. Siódma pyta, co zostało nad głowami.',
    pieczecie: [
      {
        tytul: 'Cudzy piasek', znak: 'wydma',
        tekst: ['Pewien kraj walczył o niepodległość osiem lat i zdobył ją w 1962 roku. W umowie dawny władca zostawił sobie jednak na pięć lat kawałek pustyni.', 'Wykorzystał ten czas. Trzy lata później wystrzelił stamtąd coś, czego nie umiał jeszcze nikt poza dwoma mocarstwami.', 'W 1967 roku spakował się i odjechał.'],
        pytanie: 'Jak nazywał się ten poligon?', odp: ['Hammaguir', 'Hammagir', 'Hamaguir', 'Hammaghir'],
        blisko: [['algier|sahar|francj', 'Dobry kierunek. Pieczęć pyta o nazwę poligonu.'], ['bechar|beszar|colomb', 'To najbliższe miasto. Poligon miał własną nazwę.'], ['reggan|ekker|in eker', 'Na tamtych poligonach wybuchały bomby. Szukaj miejsca, z którego startowały rakiety.'], ['kourou|gujan', 'Tam przeniesiono starty później.']],
        rady: ['Ustal najpierw dwa kraje: ten, który odzyskał niepodległość, i ten, który odchodził. Potem policz rok z drugiego akapitu.', 'To Algieria i Francja, a rok to 1965. Wydarzenie jest na mapie historycznej, choć nie w Paryżu.', 'Na mapie historycznej ustaw 1965 rok i przybliż zachód Algierii, przy granicy z Marokiem. Szukaj znaku rakiety i przeczytaj cały opis.'],
        skarb: {
          nazwa: 'Hammaguir', kraj: 'Algieria', lat: 30.78, lng: -3.05, podp: [16, 7, 'start'], zdanie: 'Francuska rakieta wystartowała z wolnej już Algierii.',
          prawda: 'Układ z Évian pozwolił Francji korzystać z poligonów na Saharze jeszcze przez pięć lat. 26 listopada 1965 roku rakieta Diamant A wyniosła stąd francuskiego satelitę. W 1967 roku Francuzi opuścili poligon, a starty przenieśli do Gujany Francuskiej.',
          gdzie: ['Mapa: rok 1965', H + '?rok=1965&widok=30.78,-3.05,6'],
          zrodla: [['Il y a 50 ans, Diamant lançait Astérix, CNES', 'https://cnes.fr/actualites/y-50-ans-diamant-lancait-asterix-premier-satellite-francais'], ['Décollage de la fusée Diamant A depuis Hammaguir, Musée de l’Air et de l’Espace', 'https://www.museeairespace.fr/aller-plus-haut/collections/decollage-de-la-fusee-diamant-a-depuis-le-centre-interarmees-dessais/'], ['Astérix à la conquête de l’espace, CNRS Le Journal', 'https://lejournal.cnrs.fr/billets/asterix-a-la-conquete-de-lespace']]
        }
      },
      {
        tytul: 'Nazwa podstawiona', znak: 'tor',
        tekst: ['Trzeba było ogłosić światu, skąd wystartował rekordowy lot, ale prawdziwego miejsca nie wolno było zdradzić. Podano więc nazwę górniczego miasteczka, które leżało ponad trzysta kilometrów dalej.', 'Kłamstwo przyjęło się tak dobrze, że dziś nosi tę nazwę miasto przy wyrzutniach.', 'Wcześniej była tam tylko mała stacja kolejowa na stepie i jej nazwa. Kiedy zapadła decyzja o budowie, nikt jeszcze niczego nie wystrzelił na orbitę.'],
        pytanie: 'Jak nazywała się stacja?', odp: ['Tiuratam', 'Tjuratam', 'Tyuratam', 'Tiura-Tam', 'Tyura-Tam', 'Töretam', 'Toretam'],
        blisko: [['bajkonur|baikonur|bajkonyr', 'To właśnie nazwa podstawiona. Pieczęć pyta o prawdziwą.'], ['lenin[sg]', 'Tak nazywało się miasto obok, zanim zmieniło nazwę. Pieczęć pyta o stację.'], ['kazach', 'Dobry kraj. Pieczęć pyta o stację.'], ['kapustin|plesieck', 'To też poligon, ale z własną, prawdziwą nazwą.']],
        rady: ['Zapytaj, z jakiego miejsca startują rakiety, choć miasteczko o tej nazwie leżało zupełnie gdzie indziej. Potem cofnij się do dnia, w którym postanowiono je zbudować.', 'Podstawiona nazwa to Bajkonur. Decyzja o budowie zapadła dwa lata przed pierwszym satelitą.', 'Na mapie historycznej ustaw 1955 rok i przybliż południe Kazachstanu, na wschód od Morza Aralskiego. Stacja jest w opisie znaku.'],
        skarb: {
          nazwa: 'Tiuratam', kraj: 'ZSRR, Kazachstan', lat: 45.65, lng: 63.31, podp: [0, -18, 'middle'], zdanie: 'Świat poznał Bajkonur. Wyrzutnie stały przy innej stacji.',
          prawda: 'W 1955 roku ZSRR postanowił zbudować poligon przy stacji Tiuratam. Do międzynarodowej federacji, która zatwierdza rekordy lotnicze, zgłoszono jednak nazwę Bajkonur, choć to miasteczko leżało, zależnie od źródła, od 300 do 370 kilometrów dalej. W 1957 roku poligon sfotografował amerykański samolot U-2, a nazwę stacji znaleziono na dawnej niemieckiej mapie. Miasto przy kosmodromie nazywa się Bajkonur dopiero od 1995 roku.',
          gdzie: ['Mapa: rok 1955', H + '?rok=1955&widok=45.65,63.31,5'],
          zrodla: [['Baikonur Cosmodrome – Tyuratam Missile Range. History, astronauticsnow.com', 'https://www.astronauticsnow.com/tt/index.html'], ['Baikonur Cosmodrome: Russian Launch Complex, Space.com', 'https://www.space.com/33947-baikonur-cosmodrome.html'], ['From Tyuratam Missile Range to Baikonur Cosmodrome, Acta Astronautica', 'https://www.sciencedirect.com/science/article/abs/pii/S009457651831751X'], ['The legends of the Baikonur Cosmodrome, Russia Beyond', 'https://www.rbth.com/science_and_tech/2014/02/27/space_oddity_the_legends_of_the_baikonur_cosmodrome_34617.html']]
        }
      },
      {
        tytul: 'Ostatnia z serii', znak: 'oszczep', naMiejscu: 'dziennik',
        tekst: ['Pewien kraj zbudował własną rakietę, wyniósł nią jednego satelitę i na tym skończył. Nikt inny nie nauczył się tego po to, żeby od razu zrezygnować.', 'Rakiety startowały daleko od domu, na pustyni po drugiej stronie świata.', 'Tej pieczęci nie trzeba szukać na innych stronach. Niżej leżą trzy papiery i plan. Przeczytaj je dokładnie, bo przydadzą się jeszcze raz.'],
        pytanie: 'Jak nazywa się ten poligon?', odp: ['Woomera', 'Wumera'],
        blisko: [['maraling|emu', 'Tam wybuchały bomby. Zmierz odległość na planie i sprawdź znaczenie nazwy.'], ['coober', 'Tę nazwę wyjaśnia kartka, a znaczenie do narzędzia nie pasuje.'], ['adelaj|adelaid', 'Od tego miasta mierzono odległość. Szukaj dalej na północ.'], ['austral', 'Dobry kraj. Pieczęć pyta o nazwę poligonu.']],
        rady: ['Każda kartka usuwa część nazw z planu. Zacznij od tych, których znaczenie znasz, a na koniec zmierz odległość.', 'Nazwa pochodzi od narzędzia. Skreśl nazwy, które znaczą co innego: grzmot, człowieka w norze, ptaka i królową. Zostaną dwie.', 'Przyłóż podziałkę do planu. Od Adelajdy trzeba odmierzyć około 450 kilometrów na północ, trochę na lewo. Bliżej, nad zatoką, leży portowe miasto o angielskiej nazwie, a to nie jest słowo z języka Aborygenów.'],
        skarb: {
          nazwa: 'Woomera', kraj: 'Australia', lat: -31.2, lng: 136.82, podp: [-16, 7, 'end'], zdanie: 'Brytyjczycy polecieli stąd raz i na zawsze przestali.',
          prawda: 'Rakieta Black Arrow poleciała cztery razy. 29 lipca 1971 roku brytyjski rząd zamknął program, ale pozwolił na ostatni start. 28 października 1971 roku rakieta wyniosła satelitę na orbitę. Wielka Brytania jest jedynym krajem, który zdobył tę umiejętność i z niej zrezygnował. „Woomera” to w języku Dharug nazwa przyrządu do miotania oszczepem.',
          uwaga: 'Papiery ułożono na potrzeby gry. Daty lotów, wyniki i znaczenia nazw są prawdziwe. O to, co dokładnie znaczy „Coober Pedy”, badacze się spierają.',
          gdzie: ['Mapa: rok 1971', H + '?rok=1971&widok=-31.2,136.82,5'],
          zrodla: [['Britain put a satellite into orbit on its own rocket for the first and only time, Encyclopedia Astronautica', 'https://astronautix.com/on-28-october-1971-britain-put-a-satellite-into-orbit-on-its-own-rocket-for-the-first-and-only-time-three-months-after-it-had-cancelled-the-rocket/'], ['Black Arrow, Encyclopedia Astronautica', 'https://www.astronautix.com/b/blackarrow.html'], ['28 October, Europejska Agencja Kosmiczna', 'https://www.esa.int/Science_Exploration/Space_Science/28_October'], ['Woomera, Outback Now', 'https://www.outbacknow.com.au/outback-towns/south-australia/woomera'], ['Rolling thunder (o nazwie Maralinga), Inside Story', 'https://insidestory.org.au/rolling-thunder/'], ['The untold history of Coober Pedy, ABC News', 'https://www.abc.net.au/news/2024-08-17/untold-history-of-coober-pedys-aboriginal-opal-miners/104113868']]
        }
      },
      {
        tytul: 'Dwa życia konstruktora', znak: 'rakieta',
        tekst: ['W jednej z teczek samolot wywozi nocą części tajnej rakiety. Już w pierwszym rozdziale stoi nazwisko człowieka, którego zespół ją zbudował.', 'Sześć lat po tamtej nocy ten sam człowiek pracował dla dawnego wroga. Zamieszkał w mieście, w którym w czasie wojny napełniano pociski gazem bojowym.', 'Mieszkańcy szybko wymyślili miastu przezwisko od nowego zajęcia. Znajdź to miasto na mapie, na której widać zakłady i fabryki.'],
        pytanie: 'Jak nazywa się to miasto?', odp: ['Huntsville', 'Huntsvile'],
        blisko: [['braun', 'Masz właściwą osobę. Pieczęć pyta o miasto, w którym pracowała po 1950 roku.'], ['redstone|arsenal', 'To nazwa zakładów. Pieczęć pyta o miasto obok nich.'], ['alabam', 'Dobry stan. Pieczęć pyta o miasto.'], ['el paso|bliss|white sands|teksas|houston', 'Tam trafił najpierw. Szukaj miejsca, do którego przeniósł się w 1950 roku.'], ['peenem|nordhaus', 'Tam pracował przed końcem wojny. Pieczęć pyta o jego drugie życie.'], ['canaveral|orlean|michoud', 'To późniejsza część tej historii.']],
        rady: ['Ta pieczęć ma trzy kroki: teczka, nazwisko, miasto. Pomyśl, w której teczce rakieta jest ładunkiem, a nie bronią.', 'Teczka to „Most III” z 1944 roku, a konstruktor to Wernher von Braun. Po wojnie pracował w Stanach Zjednoczonych.', 'Na mapie gospodarczej ustaw 1950 rok i przybliż północ Alabamy. Szukaj zakładów, które z broni chemicznej przestawiono na rakiety.'],
        skarb: {
          nazwa: 'Huntsville', kraj: 'Stany Zjednoczone', lat: 34.68, lng: -86.65, podp: [16, 7, 'start'], zdanie: 'Konstruktor V-2 budował tu rakiety dla Amerykanów.',
          prawda: 'W 1950 roku zespół Wernhera von Brauna przeniósł się z Teksasu do arsenału Redstone w Huntsville. W czasie wojny były tu zakłady broni chemicznej. Rakieta tego zespołu wyniosła w 1958 roku pierwszego amerykańskiego satelitę. Miasto do dziś nazywa się „Rocket City”.',
          gdzie: ['Mapa gospodarcza: rok 1950', E + '?rok=1950&widok=34.68,-86.65,7'],
          zrodla: [['Wernher von Braun, NASA', 'https://www.nasa.gov/people/wernher-von-braun/'], ['Jupiter C, Encyclopedia of Alabama', 'https://encyclopediaofalabama.org/article/jupiter-c/'], ['History, Madison County', 'https://www.madisoncountyal.gov/government/about-your-county/history'], ['Story of Explorer 1, NASA', 'https://www.nasa.gov/history/story-of-explorer-1/']]
        }
      },
      {
        tytul: 'Najgłupsza decyzja', znak: 'schody',
        tekst: ['Amerykańska uczelnia miała wybitnego specjalistę od rakiet. W 1950 roku odebrano mu dostęp do tajemnic, bo podejrzewano, że jest komunistą. Przez pięć lat nie pozwalano mu wyjechać, a w 1955 roku odesłano go do ojczyzny.', 'Wysoki urzędnik marynarki powiedział później, że to najgłupsza rzecz, jaką ten kraj kiedykolwiek zrobił.', 'Pod koniec lat pięćdziesiątych pod jego kierunkiem powstały zakłady w stolicy. Rakiety, które stamtąd wyjeżdżają, noszą nazwę słynnego odwrotu sprzed wojny.'],
        pytanie: 'Jak nazywa się ten człowiek?', odp: ['Qian Xuesen', 'Xuesen Qian', 'Qian', 'Tsien Hsue-shen', 'Hsue-shen Tsien', 'Tsien', 'Cien Süe-sen', 'Qian Xueshen'],
        blisko: [['braun|korolow|korolew', 'To ktoś inny z tej samej epoki. Szukaj człowieka, którego Ameryka odesłała.'], ['chin|pekin|calt', 'Dobry kierunek. Pieczęć pyta o człowieka.'], ['kimball', 'To on powiedział zdanie o najgłupszej rzeczy. Pieczęć pyta o tego, kogo odesłano.'], ['mao|czou|zhou', 'Rządził krajem, do którego ten człowiek wrócił. Pieczęć pyta o konstruktora.']],
        rady: ['Zacznij od nazwy rakiet. Który kraj miał w latach trzydziestych odwrót tak sławny, że nazwał od niego rakiety?', 'Odwrót to Długi Marsz, kraj to Chiny. Zakłady rakietowe pokazuje mapa gospodarcza.', 'Na mapie gospodarczej ustaw rok 1957 lub późniejszy i przybliż południe Pekinu. W opisie zakładów rakietowych jest nazwisko.'],
        skarb: {
          nazwa: 'Qian Xuesen', kraj: 'Chiny, Pekin', lat: 39.81, lng: 116.4, podp: [-16, 7, 'end'], zdanie: 'Ameryka go odesłała. Dał Chinom rakiety.',
          prawda: 'Qian Xuesen pracował na uczelni Caltech i współtworzył amerykańskie badania nad rakietami. W 1950 roku stracił dostęp do tajemnic, a w 1955 pozwolono mu wyjechać do Chin, gdy trwały rozmowy o uwolnieniu amerykańskich jeńców. Dan Kimball z ministerstwa marynarki nazwał to najgłupszą rzeczą, jaką kraj zrobił. Dowodów, że Qian był szpiegiem, nie ma. W Chinach uchodzi za ojca programu rakietowego.',
          gdzie: ['Mapa gospodarcza: rok 1970', E + '?rok=1970&widok=39.81,116.4,8'],
          zrodla: [['The Missile Genius America Lost – and China Gained, U.S. Naval Institute', 'https://www.usni.org/magazines/naval-history/2025/december/missile-genius-america-lost-and-china-gained'], ['A US-trained scientist was deported, The World', 'https://theworld.org/stories/2017/02/06/meet-us-trained-scientist-who-was-deported-china-and-became-national-hero'], ['‘The Stupidest Thing This Country Ever Did’, RealClearScience', 'https://www.realclearscience.com/blog/2024/06/25/the_stupidest_thing_this_country_ever_did_1039492.html']]
        }
      },
      {
        tytul: 'Do pięciu razy sztuka', znak: 'satelita',
        tekst: ['Na orbitę chciał się dostać uniwersytet, a nie wojsko. Jesienią 1966 roku rakieta zawiodła, potem zawiodła jeszcze trzy razy.', 'Piąta poleciała w lutym 1970 roku. Aparat na szczycie nadawał niespełna dobę i zamilkł, ale krążył nad Ziemią ponad trzydzieści trzy lata.', 'Jego twórcy nazwali go tak jak półwysep, z którego wystartował.'],
        pytanie: 'Jak nazywa się ten półwysep i jego satelita?', odp: ['Ōsumi', 'Osumi', 'Ohsumi', 'Oosumi'],
        blisko: [['japon|tokio|tokij', 'Dobry kraj. Pieczęć pyta o nazwę satelity.'], ['kagosz|kagosh|uczino|uchino', 'Bardzo blisko, to okolica ośrodka. Pieczęć pyta o półwysep.'], ['lambda', 'To rakieta. Pieczęć pyta o to, co wyniosła.']],
        rady: ['Rok już znasz. Zapytaj, w którym kraju satelitę mógł wystrzelić uniwersytet, a nie armia.', 'To Uniwersytet Tokijski. Ośrodek zbudowano nad Pacyfikiem, na samym południu kraju.', 'Na mapie historycznej ustaw 1970 rok i przybliż południe wyspy Kiusiu. Szukaj znaku rakiety. Jego nazwa zaczyna się od słowa „Umieszczenie”.'],
        skarb: {
          nazwa: 'Ōsumi', kraj: 'Japonia', lat: 31.25, lng: 131.08, podp: [0, 34, 'middle'], zdanie: 'Cztery porażki i jeden mały satelita, 24 kilogramy.',
          prawda: 'Cztery rakiety Lambda 4S zawiodły w latach 1966–1969. Piąta wystartowała 11 lutego 1970 roku z ośrodka na półwyspie Ōsumi i dała Japonii pierwszego satelitę. Sygnał zanikł po 14–15 godzinach. Satelita spłonął w atmosferze 2 sierpnia 2003 roku.',
          gdzie: ['Mapa: rok 1970', H + '?rok=1970&widok=31.25,131.08,6'],
          zrodla: [['OHSUMI, japoński instytut ISAS/JAXA', 'https://www.isas.jaxa.jp/en/missions/spacecraft/past/ohsumi.html'], ['JAXA’s: historia pierwszego satelity, JAXA', 'https://global.jaxa.jp/activity/pr/jaxas/no082/02.html'], ['Ohsumi, Japan’s First Satellite, Uniwersytet Tokijski', 'https://www.u-tokyo.ac.jp/en/whyutokyo/hongo_hi_009.html'], ['Ohsumi, Encyclopedia Astronautica', 'http://www.astronautix.com/o/ohsumi.html']]
        }
      }
    ],
    final: {
      typ: 'orbity', tytul: 'Co zostało nad głowami',
      tekst: ['Sześć krajów po kolei nauczyło się tej samej sztuki: własną rakietą wynieść na orbitę własnego satelitę.', 'Przy każdej pieczęci ustal imię tego pierwszego satelity. Potem znajdź liczbę i weź z imienia literę, którą ta liczba wskazuje.', 'Na koniec ustaw wiersze w kolejności startów. Litery z góry na dół dadzą słowo.'],
      wiersze: [
        { nr: 0, imie: 'ASTERIX', odp: ['Astérix', 'Asterix', 'Asteriks'], blisko: [['^a ?-? ?1$', 'Tak oznaczono go w papierach. Miał też imię, znane z komiksów.'], ['diamant|diament', 'To rakieta. Chodzi o imię satelity.']], jak: 'Co wyniosła stąd francuska rakieta?', ile: 'Ile krajów umiało to wcześniej?', poz: 2, kiedy: '26 listopada 1965', czyj: 'Francja' },
        { nr: 1, imie: 'SPUTNIK', odp: ['Sputnik', 'Sputnik 1'], blisko: [['sputnik ?-? ?2|lajka', 'To był drugi. Chodzi o pierwszego satelitę.'], ['wostok|gagarin', 'To było później i z człowiekiem. Chodzi o pierwszego satelitę.'], ['^r ?-? ?7|semiorka', 'To rakieta. Chodzi o imię satelity.']], jak: 'Co poleciało stąd na orbitę jako pierwsze?', ile: 'Jaki numer miała rakieta, dla której zbudowano ten poligon?', poz: 7, kiedy: '4 października 1957', czyj: 'ZSRR' },
        { nr: 2, imie: 'PROSPERO', odp: ['Prospero'], blisko: [['^puck$|^puk$', 'Tak miał się nazywać. Przeczytaj kartkę do końca.'], ['x ?-? ?3', 'To oznaczenie techniczne. Chodzi o imię.'], ['black arrow|czarna strzala', 'To rakieta. Chodzi o imię satelity.'], ['orba', 'Ten nie doleciał.']], jak: 'Jakie imię dostał satelita po zmianie?', ile: 'Który z kolei był ten lot rakiety? Przejrzyj dziennik.', poz: 4, kiedy: '28 października 1971', czyj: 'Wielka Brytania' },
        { nr: 3, imie: 'EXPLORER', odp: ['Explorer', 'Explorer 1', 'Eksplorer'], blisko: [['vanguard|score|tiros', 'To też amerykański satelita, ale nie pierwszy.'], ['explorer ?-? ?3|jupiter|juno', 'Blisko. Chodzi o imię pierwszego satelity, a nie rakiety.']], jak: 'Co wyniosła na orbitę w 1958 roku rakieta zespołu z tego miasta?', ile: 'Ta rakieta wzięła się z innej, nazwanej od planety. Którą planetą od Słońca jest ta planeta?', poz: 5, kiedy: '31 stycznia 1958', czyj: 'Stany Zjednoczone' },
        { nr: 4, imie: 'DONGFANGHONG', odp: ['Dong Fang Hong', 'Dong Fang Hong 1', 'Dongfanghong', 'Dongfanghong-1', 'DFH-1', 'DFH'], blisko: [['wschod', 'To znaczenie imienia. Wpisz je po chińsku, tak jak na mapie.'], ['dlugi marsz|chang zheng|long march', 'To rakieta. Chodzi o imię satelity.'], ['dongfeng', 'To pocisk. Chodzi o imię satelity.']], jak: 'Jak nazywa się pierwszy satelita kraju, do którego odesłano konstruktora?', ile: 'W tym samym roku udało się to dwóm krajom. Który z tych dwóch startów, pierwszy czy drugi, był ten?', poz: 2, kiedy: '24 kwietnia 1970', czyj: 'Chiny' },
        { nr: 5, imie: 'OSUMI', odp: ['Ōsumi', 'Osumi', 'Ohsumi', 'Oosumi'], blisko: [], jak: 'To imię już znasz. Wpisz je jeszcze raz.', ile: 'Ile prób przed nim się nie udało?', poz: 4, kiedy: '11 lutego 1970', czyj: 'Japonia' }
      ],
      kolejnosc: [1, 3, 0, 5, 4, 2], slowo: 'KOSMOS',
      tekst2: ['Słowo z sześciu wierszy to także nazwa. Moskwa dawała ją satelitom, o których nie chciała nic powiedzieć. Uzbierało się ich ponad dwa tysiące, każdy z numerem.', 'Jeden śledził okręty i miał na pokładzie reaktor jądrowy. Zimą 1978 roku wymknął się spod kontroli i spadł na kraj, który nie miał z nim nic wspólnego.', 'Znajdź go na mapie.'],
      pytanie: 'Jaki numer miał ten satelita?', odp: ['954', 'Kosmos 954', 'Cosmos 954', 'numer 954', 'nr 954'], scisle: true,
      blisko: [['^kosmos$|^cosmos$', 'Nazwę już masz. Pieczęć pyta o numer.'], ['kanad|jezior|yellowknife', 'To właściwe miejsce. Pieczęć pyta o numer satelity.'], ['^1978$', 'To rok. Pieczęć pyta o numer.']],
      rady: ['Pięć imion jest w opisach znaków z roku startu, na mapie historycznej. Szóste ustalisz z papierów przy trzeciej pieczęci. Lata startów są w zagadkach albo przy tych samych znakach.', 'Liczby nie zawsze stoją w tekście. Pierwszy lot brytyjskiej rakiety miał numer zero, więc loty trzeba policzyć. W 1970 roku polecieli Japończycy i Chińczycy, w tej kolejności. A ten poligon na stepie miał numer 5, lecz pytanie jest o rakietę.', 'Gdy masz już słowo, ustaw na mapie historycznej 1978 rok i przybliż północną Kanadę, okolice Wielkiego Jeziora Niewolniczego. Numer jest w nazwie znaku.'],
      nazwa: 'Kosmos 954',
      sens: ['Sześć pierwszych satelitów, każdy wyniesiony własną rakietą. W kolejności startów ich litery dają słowo KOSMOS.', 'Pod tą nazwą Związek Radziecki chował satelity wojskowe i nieudane sondy. Kosmos 954 śledził okręty amerykańskie i zasilał go reaktor na uran. 24 stycznia 1978 roku rozpadł się nad północną Kanadą. Szczątków szukano aż do października.', 'Kanada wystawiła ZSRR rachunek. W 1981 roku uzgodniono 3 miliony dolarów kanadyjskich.'],
      gdzie: ['Mapa: rok 1978', H + '?rok=1978&widok=61.05,-113.9,4'],
      zrodla: [['COSMOS 954, rząd Kanady', 'https://www.canada.ca/en/health-canada/services/health-risks-safety/radiation/radiological-nuclear-emergencies/previous-incidents-accidents/cosmos-954.html'], ['Cosmos 954 falls on Canada, Satellize', 'https://satellize.com/space-sovereignty/incidents/cosmos-954/'], ['Russia’s military spacecraft (o nazwie Kosmos), RussianSpaceWeb', 'https://www.russianspaceweb.com/spacecraft_military.html'], ['Korolev, NASA (o Sputniku i R-7)', 'https://www.nasa.gov/wp-content/uploads/static/history/sputnik/korolev.html'], ['Explorer 1, NASA', 'https://science.nasa.gov/mission/explorer-1/'], ['DFH-1, GlobalSecurity', 'https://www.globalsecurity.org/space/world/china/dfh-1.htm'], ['Diamant, wideoteka CNES', 'https://videotheque.cnes.fr/index.php?id_doc=15950&urlaction=doc']]
    }
  });
})();
