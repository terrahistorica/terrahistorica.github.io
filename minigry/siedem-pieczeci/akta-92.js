// ============================================================================
//  Poszukiwanie „Akta numer 92” (92 to numer uranu w układzie okresowym)
//  Pieczęć: { tytul, tekst: [akapity], pytanie, odp: [przyjmowane hasła], blisko: [[wzorzec, komunikat]], rady: [jak myśleć, gdzie, prawie na miejscu],
//             skarb: { nazwa, lat, lng, zdanie, prawda, gdzie: [podpis, adres] , zrodla: [[tytuł, adres]] } }
//  Hasła porównuje silnik.js: bez wielkości liter, polskich znaków i drobnych literówek. Wzorce „blisko” sprawdza się na tekście małymi literami bez polskich znaków.
// ============================================================================
(function () {
  'use strict';
  const H = 'mapa-historyczna/index.html', E = 'mapa-historyczno-gospodarcza/index.html';
  (window.POLOWANIA = window.POLOWANIA || []).push({
    id: 'akta92', tytul: 'Akta numer 92', podtytul: 'Sześć miejsc, trzy linie, jedno miasto', trudnosc: 2,
    wstep: 'Teczka ma siedem pieczęci. Pod sześcioma kryją się nazwy miejsc rozrzuconych po świecie. Siódma pyta, co je łączy i kto nad nimi czuwa.',
    pieczecie: [
      {
        tytul: 'Ładunek, o który nikt nie prosił', znak: 'kilof',
        tekst: ['W 1940 roku dyrektor pewnej spółki kazał wysłać za ocean ponad tysiąc ton rudy ze swojej kopalni. Nikt jej nie zamawiał, bo mało kto wiedział, do czego się przyda. Ładunek stanął w magazynie w Nowym Jorku i czekał około dwóch lat.', 'Potem przyszedł oficer i kupił wszystko, a także to, co zostało na miejscu.', 'Nad tą kopalnią zatrzymuje się jedna z kronik II wojny. Nie ta o Ameryce, tylko ta o lądzie, z którego przypłynęły statki. Resztę historii opowie znak na mapie, gdy go klikniesz.'],
        pytanie: 'Jak nazywa się kopalnia?', odp: ['Shinkolobwe', 'Szinkolobwe', 'Shinkolowbe', 'Chinkolobwe'],
        blisko: [['kong|katang|elisabethville|afryk|zair|belg', 'Dobry kierunek. Pieczęć pyta o nazwę samej kopalni.'], ['union|miniere|sengier', 'To właściwa spółka. Pieczęć pyta o nazwę kopalni.']],
        rady: ['Zapytaj, jaka ruda w 1940 roku prawie nikogo nie obchodziła, a dwa lata później wojsko brało każdą ilość. Potem pomyśl, kto w środku wojny miał jej najwięcej.', 'Tym oficerem kierował Projekt Manhattan, czyli budowa bomby atomowej. Rudę wydobywano w belgijskiej kolonii w Afryce.', 'Na mapie historycznej otwórz „Kronika”. Szukaj rozdziału II wojny o Afryce na południe od Sahary i jego części „Afrykanie w cudzej wojnie”. Możesz też ustawić 1942 rok i przybliżyć południe Konga Belgijskiego.'],
        skarb: {
          nazwa: 'Shinkolobwe', kraj: 'Kongo Belgijskie', lat: -11.05, lng: 26.55, zdanie: 'Najbogatsza ruda świata. Trafiła do amerykańskich bomb.',
          prawda: 'Edgar Sengier, dyrektor spółki Union Minière, wysłał w 1940 roku do Nowego Jorku około 1200 ton rudy uranu. We wrześniu 1942 roku kupił ją Kenneth Nichols z Projektu Manhattan. Z Konga pochodziły około dwie trzecie uranu tego programu.',
          gdzie: ['Mapa: rok 1942', H + '?rok=1942&widok=-11.05,26.55,6'],
          zrodla: [['Staten Island, New York, National Park Service', 'https://www.nps.gov/articles/000/staten-island-new-york.htm'], ['Edgar Sengier, National Museum of Nuclear Science & History', 'https://ahf.nuclearmuseum.org/ahf/profile/edgar-sengier/'], ['R. Alvarez, Uranium Mining and the U.S. Nuclear Weapons Program, Federation of American Scientists', 'https://fas.org/pir-pubs/uranium-mining-u-s-nuclear-weapons-program-3/']]
        }
      },
      {
        tytul: 'Miasto wykreślone z pieczątki', znak: 'wagonik', naMiejscu: 'kotlina',
        tekst: ['W 1951 roku pewna kopalnia dostała nową nazwę: literę i cyfrę. Miasto zniknęło z listów i pieczątek, żeby nikt nie pytał, co stamtąd wyjeżdża na wschód.', 'Zostały trzy papiery. Tej pieczęci nie trzeba szukać na innych stronach. Wszystko leży poniżej.'],
        pytanie: 'Jak dziś nazywa się to miasto?', odp: ['Kowary'],
        blisko: [['schmied', 'To dawna nazwa. Pieczęć pyta o dzisiejszą.'], ['^r ?-? ?1$|zaklady', 'To nazwa zakładu. Pieczęć pyta o miasto.'], ['kletno', 'Tam też kopano, ale papiery prowadzą do innego miasta.']],
        rady: ['Po wojnie część nazw przetłumaczono słowo po słowie, a część wymyślono od nowa. Skorowidz pokazuje przykład jednych i drugich. Sprawdź najpierw, czy da się przetłumaczyć nazwę ze stempla.', 'Hirschberg to Jelenia Góra, bo Hirsch znaczy jeleń. Kto ukrył się w nazwie ze stempla? Szukaj jego polskiej nazwy zawodu. Rozkład jazdy powie, między którymi stacjami leży miasto.', 'Schmied to kowal. Na planie znajdź stację między Mysłakowicami a Kamienną Górą, w której nazwie słychać kowala.'],
        skarb: {
          nazwa: 'Kowary', kraj: 'Polska', lat: 50.79, lng: 15.84, zdanie: 'Tajny zakład R-1. Cała jego ruda jechała do ZSRR.',
          prawda: 'Do 1945 roku Kowary nazywały się Schmiedeberg, czyli Kowalska Góra. Od 1948 roku kopano tu uran pod kontrolą radziecką. W 1951 roku Kowarskie Kopalnie przemianowano na Zakłady Przemysłowe R-1, żeby ukryć, czym się zajmują. Do ZSRR wyjechało, zależnie od źródła, od ponad 600 do około 720 ton uranu.',
          uwaga: 'Trzy papiery z tej pieczęci ułożono na potrzeby gry. Nazwy, stacje i zmiana nazwy zakładu są prawdziwe.',
          gdzie: ['Mapa gospodarcza: rok 1951', E + '?rok=1951&widok=50.79,15.84,8'],
          zrodla: [['Zakłady Przemysłowe R-1, Kopalnia Uranu Kowary', 'https://kopalniauranu.pl/zaklady-przemyslowe-r-1/'], ['Tajemnice kowarskiego uranu, Kraina Ducha Gór', 'https://krainaduchagor.org/index.php/art/tajemnice-kowarskiego-uranu'], ['Kopalnie uranu w Sudetach, e-dolnyslask.info', 'https://e-dolnyslask.info/kopalnie-uranu-w-sudetach/'], ['Kowary: przewodnik turystyczny (po niemiecku, PDF)', 'https://www.schoenau-berzdorf.de/fileadmin/user_upload/News/Heimatverein/KOWARY_przewodnik_turystyczny__7__DE.pdf'], ['Hirschberg, Warmbrunn, Kynast: dawne nazwy Jeleniej Góry', 'https://szlakjelonkow.pl/en/german-names-jelenia-gora/'], ['Stacje linii Hirschberg–Landeshut', 'http://www.klauserbeck.de/Kilometrierung/Tabelle12/HirschbergLandeshut/HirschbergLandeshut.htm'], ['Drugie życie tunelu, e-karkonosze.eu', 'https://e-karkonosze.eu/turystyka/drugie-zycie-tunelu/']]
        }
      },
      {
        tytul: 'Zorza, której nie było', znak: 'zorza',
        tekst: ['W październiku 1957 roku gazeta z dużego miasta napisała, że nad horyzontem świeciła zorza polarna.', 'To nie była zorza. Tydzień wcześniej niedaleko tego miasta wyleciała w powietrze betonowa pokrywa ważąca 160 ton. Miejsca, w którym to się stało, nie było na żadnej mapie, a rząd milczał ponad trzydzieści lat.', 'Takie sprawy trzyma się w teczkach.'],
        pytanie: 'Jak nazywa się zakład, w którym doszło do wybuchu?', odp: ['Majak', 'Mayak', 'Kombinat Majak'],
        blisko: [['kyszt|kyscht|kysht', 'Od tego miasteczka wypadek wziął nazwę, bo prawdziwego miejsca nie było na mapie. Pieczęć pyta o zakład.'], ['czelabi|ozior|ozersk', 'Bardzo blisko. Pieczęć pyta o nazwę zakładu.'], ['ural|zsrr|rosja', 'Dobry kierunek. Pieczęć pyta o nazwę zakładu.'], ['czarnobyl', 'To inny wypadek, prawie trzydzieści lat później.']],
        rady: ['Zapytaj, który kraj miał wtedy miasta, których nie rysowano na mapach, i co świecącego mogło polecieć w niebo. Potem pomyśl, gdzie na tej stronie leżą teczki.', 'To Związek Radziecki, okolice Czelabińska na Uralu. W Archiwum każda teczka ma datę i miejsce.', 'W Archiwum znajdź teczkę z datą 29 września 1957. Jej podtytuł mówi o mieście, którego nie było na mapie.'],
        skarb: {
          nazwa: 'Majak', kraj: 'ZSRR', lat: 55.71, lng: 60.85, zdanie: 'Wybuchł zbiornik z odpadami promieniotwórczymi. Świat miał się nie dowiedzieć.',
          prawda: '29 września 1957 roku w zakładzie Majak na Uralu zawiodło chłodzenie zbiornika z odpadami. W skali wypadków jądrowych, która ma siedem stopni, dostał szósty. Wyżej są tylko Czarnobyl i Fukushima.',
          gdzie: ['Teczka w Archiwum', 'archiwum/index.html?teczka=majak-1957'],
          zrodla: [['A. Aklejew i in., Journal of Radiological Protection, 2017', 'https://dx.doi.org/10.1088/1361-6498/aa7f8d'], ['The Kyshtym accident, norweski urząd ochrony radiologicznej (PDF)', 'https://dsa.no/publikasjoner/straleverninfo-8-2007-the-kyshtym-accident-29th-september-1957/StralevernInfo_8_2007.pdf'], ['K. Brown, The Kyshtym Explosion, Michigan State University', 'https://soviethistory.msu.edu/1956/kyshtym-explosion/'], ['INES: skala i przykłady, Międzynarodowa Agencja Energii Atomowej (PDF)', 'https://www-pub.iaea.org/MTCD/Publications/PDF/INES2013web.pdf']]
        }
      },
      {
        tytul: 'Dwa lata na mapie', znak: 'gora',
        tekst: ['Na mapie pełnej fabryk i elektrowni jest znak, który widać tylko przez dwa lata. Potem znika na zawsze.', 'Kraj, który nie walczył w żadnej z wojen światowych i lubi chować ważne rzeczy w górach, zbudował w skale reaktor własnego pomysłu.', 'Skała się przydała. W styczniu tego roku, w którym człowiek stanął na Księżycu, w środku doszło do awarii i nikt już reaktora nie uruchomił.'],
        pytanie: 'W jakiej miejscowości stał reaktor?', odp: ['Lucens'],
        blisko: [['szwec|agesta', 'Neutralny kraj, ale szukaj bardziej górzystego.'], ['szwajc|vaud|berno|alpy', 'Dobry kraj. Pieczęć pyta o miejscowość.'], ['lucern', 'Podobna nazwa, ale to inne miasto. Przyjrzyj się literom.'], ['beznau|gosgen|muhleberg|leibstadt', 'To elektrownia, która działała dużo dłużej niż dwa lata.']],
        rady: ['Oś czasu na mapie też jest wskazówką. Ustal najpierw rok, a potem szukaj znaków, które widać w tym roku, a nie widać dwa lata później.', 'Ludzie stanęli na Księżycu w 1969 roku. Krajem jest Szwajcaria. Elektrownie pokazuje mapa gospodarcza.', 'Na mapie gospodarczej ustaw 1969 rok i mocno przybliż zachód Szwajcarii, na północ od Jeziora Genewskiego. Porównaj z rokiem 1970.'],
        skarb: {
          nazwa: 'Lucens', kraj: 'Szwajcaria', lat: 46.69, lng: 6.83, zdanie: 'W skalnej jaskini stopiło się paliwo. Skała zatrzymała skażenie.',
          prawda: '21 stycznia 1969 roku w doświadczalnym reaktorze w Lucens stopiła się część paliwa. Do obiegu dostała się wcześniej woda i zniszczyła osłony prętów. Reaktor stał w kawernie wykutej w skale, więc prawie całe skażenie zostało pod ziemią. Nigdy go nie uruchomiono ponownie.',
          gdzie: ['Mapa gospodarcza: rok 1969', E + '?rok=1969&widok=46.69,6.83,8'],
          zrodla: [['Lucens, szwajcarski dozór jądrowy ENSI', 'https://ensi.admin.ch/en/topic/versuchsatomkraftwerk-lucens/'], ['Lucens 1969: Als die Schweiz knapp einer Atomkatastrophe entging, SRF', 'https://www.srf.ch/wissen/technik/50-jahrestag-lucens-1969-als-die-schweiz-knapp-einer-atomkatastrophe-entging'], ['Switzerland’s first nuclear plant decommissioned, swissinfo.ch', 'https://www.swissinfo.ch/eng/switzerland-s-first-nuclear-plant-decommissioned/3518582'], ['Decommissioning of the Lucens reactor, baza INIS', 'https://inis.iaea.org/records/ee775-4vq28']]
        }
      },
      {
        tytul: 'Cena wejścia', znak: 'lancuch',
        tekst: ['23 sierpnia 1989 roku około dwóch milionów ludzi wzięło się za ręce. Łańcuch biegł przez trzy stolice. Ta, która leży najdalej na południe, wskaże Ci kraj.', 'Piętnaście lat później ten kraj wszedł do klubu, do którego bardzo chciał należeć. Klub postawił warunek: zgasić zakład, który dawał większość prądu w kraju. Pierwszy reaktor wyłączono od razu, drugi w ostatnią noc 2009 roku.', 'Winny był typ reaktorów, ten sam co w Czarnobylu. Stolica była tylko początkiem. Teraz poszukaj na mapie, na której widać elektrownie.'],
        pytanie: 'Jak nazywa się ten zakład?', odp: ['Ignalina', 'Ignalińska', 'Ignalińska elektrownia jądrowa', 'Ignalinos', 'Elektrownia w Ignalinie', 'Ignalinie'],
        blisko: [['litw|wiln|vilni', 'Dobry kraj. Pieczęć pyta o nazwę elektrowni.'], ['wisagi|visagi|dryswia|druksz', 'To najbliższa okolica. Elektrownia nosi inną nazwę.'], ['czarnobyl', 'To miejsce, z którego świat znał ten typ reaktora. Szukaj w kraju z łańcucha.']],
        rady: ['Ta pieczęć ma dwa kroki. Najpierw ustal kraj z pierwszego akapitu, a dopiero potem szukaj zakładu. Każdy krok może prowadzić na inną mapę.', 'Na mapie historycznej w 1989 roku łańcuch zaznaczono w Tallinnie, Rydze i Wilnie. Klub to Unia Europejska, a jego nowy członek to Litwa.', 'Na mapie gospodarczej ustaw rok między 1983 a 2009 i przybliż północny wschód Litwy, tuż przy granicy z Łotwą i Białorusią. Szukaj znaku elektrowni jądrowej.'],
        skarb: {
          nazwa: 'Ignalina', kraj: 'Litwa', lat: 55.6, lng: 26.56, zdanie: 'Dawała większość prądu w kraju. Zgaszono ją za wejście do Unii.',
          prawda: 'Reaktory w Ignalinie były typu RBMK, jak w Czarnobylu, choć mocniejsze. Litwa zobowiązała się je zamknąć, gdy wchodziła do Unii Europejskiej. Pierwszy stanął 31 grudnia 2004, drugi 31 grudnia 2009 roku. Rozbiórka wciąż trwa.',
          gdzie: ['Mapa gospodarcza: rok 2004', E + '?rok=2004&widok=55.6,26.56,7'],
          zrodla: [['Nuclear Power in Lithuania, World Nuclear Association', 'https://world-nuclear.org/information-library/country-profiles/countries-g-n/lithuania'], ['Why did Lithuania have to close down its nuclear plant?, LRT', 'https://www.lrt.lt/en/news-in-english/19/2261920/why-did-lithuania-have-to-close-down-its-nuclear-plant'], ['Challenges for Lithuania: Ignalina NPP Early Closure, baza INIS', 'https://inis.iaea.org/records/ejbp2-69c79'], ['The Baltic Way, strona rocznicowa trzech krajów', 'https://www.thebalticway.eu/en/history/'], ['The Human Chain Of The Baltic Way, NPR', 'https://www.npr.org/2019/08/24/753962667/the-human-chain-of-the-baltic-way']]
        }
      },
      {
        tytul: 'Do samego końca szlaku', znak: 'rzeka',
        tekst: ['Ten lud nauczył Europejczyków pić yerba mate. Na długo przed naukowcami znał słodkie ziele, które dziś stoi na półkach jako stewia.', 'Jego przodkowie przez wiele pokoleń szli z Amazonii na południe, wzdłuż rzek. Idź za nimi do końca szlaku, do delty wielkiej rzeki.', 'Nad tą rzeką, trochę powyżej delty, w 1974 roku ruszyła elektrownia, jakiej w Ameryce Łacińskiej jeszcze nie było. Nie pali węgla i nie potrzebuje zapory.'],
        pytanie: 'Jak nazywa się elektrownia?', odp: ['Atucha', 'Atucza', 'Atucha I', 'Elektrownia jądrowa Atucha'],
        blisko: [['guarani', 'To właściwy lud. Idź jego szlakiem do końca i szukaj elektrowni.'], ['parana|argent|lima|zarate|buenos', 'Jesteś tuż obok. Pieczęć pyta o nazwę elektrowni.'], ['yacyret|salto', 'To zapora. Szukana elektrownia zapory nie potrzebuje.'], ['itaip', 'To wielka zapora na tej samej rzece, ale ruszyła później i leży daleko od delty.'], ['angra|embalse|laguna', 'Taka elektrownia istnieje, ale była późniejsza.']],
        rady: ['Znowu dwa kroki. Najpierw lud i jego wędrówka, potem to, co stanęło na końcu trasy. Pomyśl, która mapa opowiada o ludach.', 'To Guarani. Mapa geograficzna ma warstwę „Ludy” ze szlakami. Najdłuższy szlak kończy się nad rzeką Paraną w Argentynie.', 'Zapamiętaj, gdzie kończy się szlak „Z Amazonii na południe”. Na mapie gospodarczej ustaw rok 1974 lub późniejszy i przybliż okolicę na zachód od tego miejsca, powyżej Buenos Aires.'],
        skarb: {
          nazwa: 'Atucha', kraj: 'Argentyna', lat: -33.97, lng: -59.21, zdanie: 'Dała Ameryce Łacińskiej pierwszy prąd z atomu.',
          prawda: 'Reaktor Atucha I ruszył 13 stycznia 1974 roku. Stoi nad Paraną de las Palmas, około 100 kilometrów od Buenos Aires. To pierwsza elektrownia jądrowa Ameryki Łacińskiej. Od 2024 roku pierwszy reaktor jest w remoncie, który ma przedłużyć jego pracę o około 20 lat. Drugi, Atucha II, stoi tuż obok.',
          gdzie: ['Mapa gospodarcza: rok 1974', E + '?rok=1974&widok=-33.97,-59.21,7'],
          zrodla: [['Centrales Nucleares, rząd Argentyny', 'https://www.argentina.gob.ar/economia/energia/energia-electrica/nuclear/centrales'], ['Central Nuclear Atucha I, Nucleoeléctrica Argentina', 'https://www.na-sa.com.ar/es/centrales-nucleares/atucha-1'], ['Atucha I: se cumplieron 50 años, EconoJournal', 'https://econojournal.com.ar/2024/01/atucha-i-se-cumplieron-50-anos-desde-que-su-reactor-comenzo-a-funcionar/']]
        }
      }
    ],
    final: {
      tytul: 'Strażnik',
      tekst: ['Każde z sześciu miejsc ma bliźniaka. Nie leży obok niego, ale spotkało je to samo.', 'Połącz bliźniaki liniami. Trzy linie pokażą miasto.', 'W tym mieście ma siedzibę ktoś, kto zajmuje się całą szóstką. Zaczął działać dwa miesiące przed fałszywą zorzą.'],
      pary: [[0, 1], [2, 3], [4, 5]],
      miasta: [['Wiedeń', 48.21, 16.37], ['Bratysława', 48.15, 17.11], ['Brno', 49.2, 16.61], ['Linz', 48.31, 14.29], ['Graz', 47.07, 15.44], ['Budapeszt', 47.5, 19.04], ['Praga', 50.08, 14.44]], miasto: 'Wiedeń',
      zleMiasto: 'Zmierz jeszcze raz. Szukaj miasta, które ma blisko do każdej z trzech linii.',
      pytanie: 'Kto ma tu siedzibę? Podaj nazwę albo skrót.', odp: ['MAEA', 'IAEA', 'Międzynarodowa Agencja Energii Atomowej', 'Agencja Energii Atomowej', 'International Atomic Energy Agency', 'Międzynarodowa Agencja Atomowa', 'Międzynarodowa Agencja Energii Jądrowej'],
      blisko: [['^onz$|narodow zjednoczonych|^un$', 'Bardzo blisko. Ta instytucja współpracuje z ONZ, ale ma własną nazwę.'], ['opec', 'OPEC też ma siedzibę w Wiedniu, ale zajmuje się ropą.'], ['obwe|osce', 'OBWE też ma siedzibę w Wiedniu, ale zajmuje się czym innym.'], ['^agencja', 'Dobry trop. Podaj pełną nazwę albo skrót.']],
      rady: ['Opisz każde miejsce jednym słowem: co się tam robiło albo co się tam stało? Bliźniaki dostaną to samo słowo.', 'W dwóch miejscach kopano uran, w dwóch doszło do wypadku, dwa robiły prąd. Kiedy linie się spotkają, zmierz, które miasto leży najbliżej wszystkich trzech.', 'Fałszywa zorza świeciła jesienią 1957 roku. Ustaw ten rok na mapie historycznej, przybliż miasto z przecięcia i kliknij znaki przy nim.'],
      nazwa: 'Międzynarodowa Agencja Energii Atomowej, Wiedeń',
      sens: ['Kopalnie, wypadki i elektrownie. Uran przechodzi drogę od skały do gniazdka, a czasem do bomby albo do katastrofy. Agencja z Wiednia patrzy na całą tę drogę.', 'Jej inspektorzy sprawdzają elektrownie, a w krajach, które się na to zgodziły, także kopalnie uranu. To ona razem z agencją OECD ułożyła w 1990 roku skalę, którą mierzy się wypadki takie jak w Majaku i Lucens.', 'Statut Agencji wszedł w życie 29 lipca 1957 roku. Dokładnie dwa miesiące później wybuchł zbiornik w Majaku.', 'Numer teczki też był wskazówką. Uran ma w układzie okresowym numer 92.'],
      gdzie: ['Mapa: rok 1957', H + '?rok=1957&widok=48.21,16.37,7'],
      zrodla: [['History, Międzynarodowa Agencja Energii Atomowej', 'https://www.iaea.org/about/overview/history'], ['60th Anniversary of the IAEA, National Security Archive', 'https://nsarchive.gwu.edu/briefing-book/nuclear-vault/2017-10-26/60th-anniversary-international-atomic-energy-agency-iaea'], ['IAEA Begins Operations, EBSCO', 'https://www.ebsco.com/research-starters/power-and-energy/international-atomic-energy-agency-begins-operations/'], ['IAEA Safeguards at Uranium Mines', 'https://www.iaea.org/newscenter/news/iaea-safeguards-at-uranium-mines-provide-more-complete-picture-of-countries-nuclear-activities'], ['INES: skala i przykłady (PDF)', 'https://www-pub.iaea.org/MTCD/Publications/PDF/INES2013web.pdf']]
    }
  });
})();
