// Pilna depesza – druga zmiana, 1939–1962. Opis pól: depesze-1.js
DEPESZA.dodaj({ nazwa: 'Godziny przed świtem', lata: '1939–1962' }, [
  {
    id: 'gliwice', rok: 1939, data: 'Noc 31 sierpnia 1939', miejsce: 'Londyn, redakcja gazety', tytul: 'Napad na radiostację', jedn: 'min', start: [22, 45], czas: 60, radaKoszt: 5, wymyslona: 1, mapa: { rok: 1939, widok: '51,18.5,6' },
    wstep: 'Masz nocny dyżur w londyńskiej gazecie. Europa czeka na wojnę. Za godzinę ruszają maszyny drukarskie, a na pierwszej stronie jest jeszcze miejsce na jedną wiadomość.',
    dok: { styl: 'telegram', nagl: 'Berlin, radio niemieckie', kiedy: '31 VIII, 22:30', tresc: 'Polacy napadli na radiostację w Gliwicach.\nZajęli ją i nadali odezwę po polsku.\nIncydenty na granicy się mnożą.', stopka: 'Streszczenie prawdziwego komunikatu. Gliwice leżały wtedy w Niemczech.' },
    pytanie: 'Czy wiadomo, że to Polacy?', hipotezy: ['Polacy napadli', 'Tak tylko mówi Berlin'],
    poszlaki: [
      { id: 'skad', ikona: 'telefon', nazwa: 'Kto jeszcze to podaje', opis: 'Obdzwonić agencje', koszt: 10, wazna: 1, ocena: [1], tekst: 'Wszyscy mają tę wiadomość. I wszyscy mają ją z tego samego miejsca: z niemieckiego radia i niemieckiej agencji DNB.', czemu: 'Dziesięć powtórzeń to nadal jedno źródło, i to strona sporu.' },
      { id: 'mapa', ikona: 'mapa', nazwa: 'Mapa pogranicza', opis: 'Jak napastnicy mogli tam dojść', koszt: 15, wazna: 1, ocena: [1], rys: 'gliwice', tekst: 'Radiostacja stoi po niemieckiej stronie. Najkrótsza droga od granicy to 5 km, ale przez bunkry i miasta. Lasami jest około 13 km. Napad był o 20:00, więc granicę trzeba by przejść za dnia.', czemu: 'Grupa z bronią musiałaby niezauważona minąć straż i zebrane tam wojsko. To mało prawdopodobne.' },
      { id: 'punkty', ikona: 'radio', nazwa: 'Co mówił Berlin wcześniej', opis: 'Zapis wieczornych audycji', koszt: 10, wazna: 1, ocena: [1], tekst: 'O 21:00 radio ogłosiło 16 punktów i podało, że Polska je odrzuciła. Ambasador brytyjski dostał je na piśmie dopiero o 21:15, a Polsce nikt ich nie doręczył.', czemu: 'Jednego wieczoru to samo źródło podało już jedną nieprawdę. I obie wiadomości prowadzą do tego samego: do powodu do wojny.' },
      { id: 'czolgi', ikona: 'gazeta', nazwa: 'Prasa sprzed dwóch dni', opis: 'Co wiadomo o wojskach na granicy', koszt: 10, ocena: [1, -1], tekst: '„Daily Telegraph” z 29 sierpnia: tysiąc niemieckich czołgów i dziesięć dywizji czeka przy polskiej granicy. Widziała je reporterka Clare Hollingworth.', czemu: 'Do ataku szykuje się ta strona, która mówi, że ją napadnięto. To daje do myślenia, choć o Gliwicach nic nie mówi.' },
      { id: 'polska', ikona: 'czlowiek', nazwa: 'Ministerstwo spraw zagranicznych', opis: 'Co obiecywała Polska', koszt: 15, ocena: [1, -1], tekst: 'Warszawa zapewniła dziś na piśmie, że w czasie rokowań jej wojska nie przekroczą granicy, jeśli Niemcy obiecają to samo.', czemu: 'Napad nie miałby dla Polski sensu. Obietnica to jednak jeszcze nie dowód.' },
      { id: 'warszawa', ikona: 'telefon', nazwa: 'Telefon do Warszawy', opis: 'Zapytać drugą stronę', koszt: 20, ocena: [-1], tekst: 'Nie udaje się dodzwonić. Stanowiska Warszawy na razie nie ma.', czemu: 'Brak odpowiedzi to nie przyznanie się. Stanowcze zaprzeczenie dotarło do Londynu nazajutrz o 14:00.' },
      { id: 'szczegoly', ikona: 'list', nazwa: 'Kolejne szczegóły z Berlina', opis: 'Dalszy ciąg komunikatów', koszt: 10, ocena: [-1, 1], tekst: 'Napastników schwytano, jeden zginął. Nie ma nazwisk ani zdjęć.', czemu: 'Szczegóły brzmią wiarygodnie, ale nikt poza Berlinem nie może ich sprawdzić.' }
    ],
    rady: ['Policz źródła, a nie gazety. Skąd każda z nich ma tę wiadomość?', 'Rozłóż mapę i spróbuj przejść tę drogę sam, z zegarkiem w ręku.'],
    decyzje: [
      { id: 'fakt', t: 'Wydrukować: „Polacy napadli”', opis: 'Wiadomość jest dokładna i mają ją wszyscy.', opar: [], skutek: 'Rano Twoja gazeta powtarza słowo w słowo to, o co chodziło Berlinowi. Kilka godzin później Niemcy atakują Polskę.' },
      { id: 'berlin', t: 'Wydrukować: „Berlin twierdzi, że…”', opis: 'I dopisać, czego nie dało się potwierdzić.', opar: ['skad', 'mapa', 'punkty', 'czolgi', 'polska'], skutek: 'Czytelnik wie, co ogłoszono, kto to ogłosił i co się w tym nie zgadza. Nie musisz niczego odwoływać.' },
      { id: 'nic', t: 'Nie drukować niczego', opis: 'Bez potwierdzenia nie ma wiadomości.', opar: ['skad', 'mapa'], skutek: 'Nie powtarzasz kłamstwa, ale czytelnik usłyszy je w radiu bez ostrzeżenia. Inne gazety i tak o nim napiszą.' }
    ],
    naprawde: 'Napad urządzili sami Niemcy. Około 20:00 esesmani w cywilnych ubraniach weszli do radiostacji i nadali po polsku kilka słów. Na miejscu zostawili zastrzelonego Franciszka Honioka, uczestnika powstań śląskich, którego aresztowali dzień wcześniej.\nO świcie 1 września Niemcy zaatakowały Polskę. Rozkaz był gotowy, zanim doszło do napadu. Dwa dni później Wielka Brytania i Francja wypowiedziały Niemcom wojnę.',
    wiedziano: ['Wiadomość miała jedno źródło: Berlin.', 'Radiostacja leżała po niemieckiej stronie strzeżonej granicy.', 'Przy polskiej granicy stało gotowe niemieckie wojsko.'],
    pozniej: ['Napadem dowodził Alfred Naujocks. Zeznał o tym dopiero w listopadzie 1945.', 'Tej nocy upozorowano więcej takich napadów.', 'Hitler w przemówieniu 1 września nie wymienił Gliwic.'],
    uwaga: 'Nocny redaktor jest postacią wymyśloną. Wiadomość i poszlaki są prawdziwe.',
    zrodla: [
      { t: 'Der Überfall auf den Sender Gleiwitz im Jahre 1939', w: 'Jürgen Runzheimer, Vierteljahrshefte für Zeitgeschichte, 1962', u: 'https://www.georg-elser-arbeitskreis.de/texts/runzheimer.pdf' },
      { t: 'Zeznanie Alfreda Naujocksa, 20 listopada 1945', w: 'Harvard Law School Library, Nuremberg Trials Project', u: 'https://nuremberg.law.harvard.edu/documents/1202-affidavit-concerning-the-staging?mode=text' },
      { t: 'The British War Blue Book, dokumenty z sierpnia i września 1939', w: 'Avalon Project, Yale Law School', u: 'https://avalon.law.yale.edu/subject_menus/blbkmenu.asp' },
      { t: 'Prowokacja gliwicka – Niemcy nadali tylko 9 słów po polsku', w: 'dzieje.pl, PAP i Muzeum Historii Polski', u: 'https://dzieje.pl/aktualnosci/prowokacja-gliwicka-niemcy-nadali-tylko-9-slow-po-polsku' },
      { t: 'Clare Hollingworth i pierwsze dni wojny', w: 'Yale University Press', u: 'https://yalebooks.yale.edu/?p=7770' }
    ]
  },
  {
    id: 'pearl', rok: 1941, data: '7 grudnia 1941', miejsce: 'Fort Shafter, Hawaje', tytul: 'Echo z północy', jedn: 'min', start: [7, 15], czas: 20, radaKoszt: 2, mapa: { rok: 1941, widok: '21.5,-158,6' },
    wstep: 'Niedziela rano. Jesteś młodym pilotem myśliwskim i drugi raz w życiu siedzisz w ośrodku, do którego spływają meldunki z radarów. Dyżur kończy się o 8:00. Obsługa wyszła już na śniadanie. Dzwoni telefon.',
    dok: { styl: 'maszyna', nagl: 'Meldunek, radar Opana', kiedy: '7 XII, 7:02', tresc: 'Duża liczba samolotów nadlatuje z północy, trzy punkty na wschód.', stopka: 'Prawdziwe słowa meldunku, zapisał je telefonista Joseph McDonald.' },
    pytanie: 'Czyje to samoloty?', hipotezy: ['Na pewno nasze', 'Tego nie wiadomo'],
    poszlaki: [
      { id: 'echo', ikona: 'telefon', nazwa: 'Oddzwonić na radar', opis: 'Zapytać, czym to echo się różni', koszt: 4, wazna: 1, ocena: [1], tekst: 'Szeregowy Lockard mówi, że to największa grupa, jaką kiedykolwiek widział. Najpierw myślał, że zepsuł się sprzęt. Sprzęt działa.', czemu: 'Kilka bombowców nie dałoby takiego echa z ponad 200 km. Prawdziwy dyżurny usłyszał, że grupa jest duża, ale o nic nie dopytał.' },
      { id: 'marynarka', ikona: 'czlowiek', nazwa: 'Kto zna swoje samoloty', opis: 'Znaleźć łączników marynarki i bombowców', koszt: 5, wazna: 1, ocena: [1], tekst: 'Nie ma nikogo. Od 7:00 w ośrodku jesteś tylko Ty i telefonista. Nikt na miejscu nie powie, czyje to maszyny.', czemu: '„Nasze” było więc domysłem. Ludzie, którzy mogli to potwierdzić, wyszli albo w ogóle nie przyszli.' },
      { id: 'mysliwce', ikona: 'zegar', nazwa: 'Myśliwce', opis: 'Ile czasu potrzebują do startu', koszt: 3, wazna: 1, ocena: [-1], tekst: 'Żaden samolot nie stoi w pogotowiu. Echo jest o około 200 km stąd i zbliża się.', czemu: 'Nie mówi, kto leci, ale ile kosztuje pomyłka. Jeśli to obcy, liczy się każda minuta.' },
      { id: 'major', ikona: 'telefon', nazwa: 'Kto może zdecydować', opis: 'Lista przełożonych', koszt: 3, wazna: 1, ocena: [-1], tekst: 'Major Bergquist jest w domu, pod telefonem. Jest niedziela rano i nikt nie lubi takich telefonów.', czemu: 'Gdy nie wiesz i nie masz doświadczenia, najważniejsze jest wiedzieć, kogo zapytać. Komisja wojskowa wytknęła potem właśnie to.' },
      { id: 'muzyka', ikona: 'radio', nazwa: 'Muzyka w radiu', opis: 'Kolega mówił, że to znak', koszt: 2, ocena: [0, -1], tekst: 'Hawajska stacja grała całą noc. Tak robi, gdy z kontynentu lecą bombowce B-17, bo kierują się na jej sygnał.', czemu: 'Prawda, i dlatego tak myliła. B-17 naprawdę leciały, ale było ich tylko 12, a to echo to nie były one.' },
      { id: 'zapowiedz', ikona: 'akta', nazwa: 'Zapowiedziane przyloty', opis: 'Przejrzeć papiery w ośrodku', koszt: 7, ocena: [1, -1], tekst: 'Nie ma żadnej wiadomości o przylocie. O bombowcach wiesz tylko od kolegi.', czemu: 'Brak kartki niczego nie wyklucza, ale „nasze” traci oparcie.' },
      { id: 'gazety', ikona: 'gazeta', nazwa: 'Ostatnie dni', opis: 'Czy ktoś spodziewa się wojny', koszt: 3, ocena: [-1], tekst: 'Tydzień temu był alarm, ale go odwołano. Z gazet wynika, że w rozmowach z Japonią jest lepiej.', czemu: 'Spokój w gazetach to nie informacja o tym echu. 27 listopada na Hawaje przyszło ostrzeżenie przed wojną, ale dyżurnemu nikt o nim nie powiedział.' },
      { id: 'kierunek', ikona: 'mapa', nazwa: 'Kierunek na mapie', opis: 'Skąd dokładnie nadlatują', koszt: 3, ocena: [-1, 1], rys: 'pearl', tekst: 'Prawie dokładnie z północy. Na północ od wyspy nie ma niczego poza oceanem.', czemu: 'Sam kierunek nie rozstrzyga. Dopiero po ataku okazało się, że wskazywał japońskie lotniskowce.' }
    ],
    rady: ['Masz wygodne wyjaśnienie. Zapytaj, co musiałoby się zgadzać, żeby było prawdziwe, i sprawdź choć jedną z tych rzeczy.', 'Porównaj koszt obu pomyłek: niepotrzebny telefon w niedzielę i przegapiony nalot.'],
    decyzje: [
      { id: 'spokoj', t: '„Nie przejmujcie się tym”', opis: 'To pewnie B-17 z Kalifornii.', hist: 1, opar: ['muzyka'], skutek: 'Radar śledzi echo jeszcze pół godziny, aż znika tuż przy wyspie. O 7:55 na Pearl Harbor spadają pierwsze bomby.' },
      { id: 'major', t: 'Zadzwonić do majora', opis: 'Powiedzieć, czego nie wiesz, i poprosić o decyzję.', opar: ['echo', 'marynarka', 'mysliwce', 'major', 'zapowiedz'], skutek: 'Major słyszy: największe echo, nikt nie wie czyje, myśliwce na ziemi. Zdaniem generała Shorta zdążono by rozstawić samoloty z dala od siebie, ale nie wzbić ich w powietrze. Strat byłoby mniej.' },
      { id: 'alarm', t: 'Ogłosić alarm samodzielnie', opis: 'Nie tracić czasu na telefony.', opar: ['echo', 'mysliwce', 'marynarka'], skutek: 'Obsługa wraca na stanowiska, ale nikt nie wie, czy porucznik na nauce ma prawo ogłosić alarm. Część czasu przepada na tłumaczenia, część udaje się uratować.' }
    ],
    naprawde: 'Porucznik Kermit Tyler powiedział obsłudze radaru: „Nie przejmujcie się tym”. O ataku dowiedział się z telefonu około 8:05. Dwanaście B-17 naprawdę przyleciało i lądowało w środku walki.\nDwie komisje usprawiedliwiły Tylera, bo posadzono go tam bez szkolenia. Trzecia zarzuciła mu, że nie poszukał kogoś, kto umiałby zdecydować. Kongres uznał, że zawiniło przede wszystkim dowództwo.',
    wiedziano: ['Radar pokazywał największą grupę, jaką widział operator.', 'Muzyka przez całą noc oznaczała zwykle przylot B-17.', 'Przełożony był w domu, pod telefonem.'],
    pozniej: ['O 6:45 niszczyciel „Ward” ostrzelał obcy okręt podwodny przy wejściu do portu. Do ośrodka ta wiadomość nie dotarła.', '27 listopada wysłano na Hawaje ostrzeżenie przed wojną.', 'Obsługa radaru sądziła, że maszyn jest ponad 50, ale nie powiedziała tego przez telefon.'],
    zrodla: [
      { t: 'Zeznania Tylera, McDonalda, Elliotta i Lockarda, 1941–1946', w: 'ibiblio, Uniwersytet Karoliny Północnej', u: 'https://www.ibiblio.org/pha/myths/radar/' },
      { t: 'Raport Wspólnej Komisji Kongresu, część III, 1946', w: 'Kongres USA, ibiblio', u: 'https://www.ibiblio.org/pha/pha/congress/part_3.html' },
      { t: 'USS „Ward”: raport o zatopieniu okrętu podwodnego', w: 'Naval History and Heritage Command', u: 'https://www.history.navy.mil/research/archives/digital-exhibits-highlights/action-reports/wwii-pearl-harbor-attack/ships-s-z/uss-ward-dd-139-action-report.html' },
      { t: 'Opana Mobile Radar Site', w: 'National Park Service', u: 'https://www.nps.gov/perl/learn/historyculture/opana-mobile-radar-site.htm' },
      { t: 'B-17s at Pearl Harbor', w: 'Warfare History Network', u: 'https://warfarehistorynetwork.com/article/b-17s-at-pearl-harbor/' }
    ]
  },
  {
    id: 'pogoda', rok: 1944, data: '4 czerwca 1944', miejsce: 'Southwick House, południe Anglii', tytul: 'Okno w pogodzie', jedn: 'min', start: [21, 30], czas: 22, radaKoszt: 2, mapa: { rok: 1944, widok: '50,-1,6' },
    wstep: 'Grasz za generała Eisenhowera. Lądowanie w Normandii miało być jutro, ale rano zostało odłożone z powodu sztormu. Za oknem leje. Meteorolog James Stagg wchodzi z nową prognozą.',
    dok: { styl: 'maszyna', nagl: 'Prognoza zespołu Stagga', kiedy: '4 VI, 21:30', tresc: 'Nad północnym Atlantykiem zaszły szybkie i nieoczekiwane zmiany.\nDeszcz ustanie za 2–3 godziny.\nPrzerwa w złej pogodzie: od nocy z 5 na 6 czerwca. Potem znów gorzej.', stopka: 'Skrót tego, co Stagg powiedział dowódcom.' },
    pytanie: 'Czy wydać rozkaz na 6 czerwca?', hipotezy: ['Płynąć 6 czerwca', 'Czekać'],
    poszlaki: [
      { id: 'spor', ikona: 'czlowiek', nazwa: 'Trzy zespoły meteorologów', opis: 'Czy tym razem się zgadzają', koszt: 5, wazna: 1, ocena: [0], tekst: 'Przez cały tydzień się spierali, a Amerykanie chcieli płynąć nawet 5 czerwca. Teraz wszystkie trzy zespoły mówią to samo: 6 czerwca będzie na granicy, ale się da.', czemu: 'Zgoda ludzi, którzy zwykle się kłócą i liczą różnymi sposobami, znaczy więcej niż pewność jednego.' },
      { id: 'termin', ikona: 'zegar', nazwa: 'Następny termin', opis: 'Kiedy znów będą odpływ i księżyc', koszt: 5, wazna: 1, ocena: [0], tekst: 'Dobry odpływ i księżyc są tylko 5, 6 i 7 czerwca. Następny raz za około dwa tygodnie, ale wtedy noc będzie bez księżyca, a prognozy na tak długo nie ma.', czemu: 'Czekanie nie daje pewności. Zamienia znane ryzyko na nieznane.' },
      { id: 'liczby', ikona: 'przyrzad', nazwa: 'Prognoza w liczbach', opis: 'Porównać z wymaganiami', koszt: 5, wazna: 1, ocena: [0, -1], tekst: 'Wiatr przy brzegu 3–4 w skali Beauforta: dla okrętów dobrze, dla spadochroniarzy jeszcze znośnie. Chmury na 600–900 m: samoloty transportowe na styk, ciężkie bombowce za nisko.', czemu: 'Nie ma ideału, ale większość wojsk mieści się w granicach. Od piątki w skali Beauforta skoków by nie było.' },
      { id: 'ramsay', ikona: 'list', nazwa: 'Admirał Ramsay', opis: 'Ile czasu ma flota', koszt: 3, wazna: 1, ocena: [0, -1], tekst: 'Rozkaz musi wyjść w ciągu pół godziny. Jeśli flota ruszy na wtorek i trzeba będzie ją zawrócić, nie zdąży już na środę 7 czerwca.', czemu: 'Brak decyzji też jest decyzją. Za pół godziny termin przepadnie sam.' },
      { id: 'zolnierze', ikona: 'czlowiek', nazwa: 'Żołnierze na statkach', opis: 'Co oznacza odłożenie', koszt: 4, ocena: [0], tekst: 'Są stłoczeni pod pokładem i czekają na rozkaz. Odłożenie o dwa tygodnie to wysadzenie ich na ląd i wielkie ryzyko, że tajemnica się wyda.', czemu: 'Kolejny koszt czekania, i to pewny.' },
      { id: 'lotnicy', ikona: 'czlowiek', nazwa: 'Dowódcy lotnictwa', opis: 'Tedder i Leigh-Mallory', koszt: 4, ocena: [1], tekst: 'Obaj się wahają. Przy tych chmurach bombardowanie będzie „ryzykowne”.', czemu: 'Uczciwe zastrzeżenie ludzi, którzy znają się na rzeczy.' },
      { id: 'okno', ikona: 'lornetka', nazwa: 'Spojrzeć za okno', opis: 'Jaka jest pogoda teraz', koszt: 2, ocena: [-1], tekst: 'Leje i wieje. Żadnego znaku poprawy.', czemu: 'Dziś o świcie było odwrotnie: czyste niebo i zła prognoza. Prognoza się sprawdziła. Okno pokazuje tylko teraz.' },
      { id: 'monty', ikona: 'czlowiek', nazwa: 'Generał Montgomery', opis: 'Dowódca wojsk lądowych', koszt: 2, ocena: [-1], tekst: '„Powiedziałbym: płynąć!”', czemu: 'Rano, przy fatalnej prognozie, mówił to samo. Kto zawsze radzi to samo, nic nowego nie mówi.' },
      { id: 'zachod', ikona: 'antena', nazwa: 'Meldunki z zachodu', opis: 'Skąd nadchodzi pogoda', koszt: 5, ocena: [0, -1], rys: 'pogoda', tekst: 'Latarnia Blacksod w Irlandii zgłosiła wczoraj gwałtowny spadek ciśnienia. Kazano sprawdzić pomiar jeszcze raz i wynik był ten sam. Front idzie na wschód i jutro minie Kanał.', czemu: 'Pogoda przychodzi tu z zachodu, więc Irlandia widzi ją wcześniej. Front, który przejdzie jutro, nie będzie przeszkadzał pojutrze.' }
    ],
    rady: ['Nie porównuj tego dnia z idealnym. Porównaj go z następnym, który naprawdę masz do wyboru.', 'Zastanów się przy każdym doradcy, czy przy innej prognozie powiedziałby coś innego.'],
    decyzje: [
      { id: 'plynac', t: 'Płyniemy 6 czerwca', opis: 'Warunki na granicy, ale lepszych może nie być.', hist: 1, opar: ['spor', 'termin', 'liczby', 'ramsay', 'zolnierze', 'zachod'], skutek: '6 czerwca wieje i jest pochmurno, ale da się lądować. Pierwszego dnia na brzeg schodzi ponad 130 tysięcy żołnierzy.' },
      { id: 'czekac', t: 'Odłożyć o dwa tygodnie', opis: 'Poczekać na lepsze niebo dla lotnictwa.', opar: ['lotnicy', 'liczby'], skutek: 'Decyzja miała swoje powody, ale nowy termin trafia na wielki sztorm z 19–22 czerwca. Nikt go nie przewidział: prognoza na 19 czerwca była spokojna.' },
      { id: 'doba', t: 'Poczekać jeszcze dobę', opis: 'Zdecydować jutro, co będzie 7 czerwca.', opar: [], skutek: 'Pół godziny mija bez rozkazu. Prognoza na 7 czerwca jest gorsza, a flota nie ma już zapasu na żaden błąd.' }
    ],
    naprawde: 'O 21:45 Eisenhower powiedział: „Jestem pewien, że musimy wydać rozkaz. Nie podoba mi się to, ale trudno”. 5 czerwca przed świtem potwierdził tę decyzję.\nPogoda 5 czerwca rzeczywiście uniemożliwiała lądowanie, a 6 czerwca była znośna. Dwa tygodnie później sztorm zniszczył jeden z dwóch sztucznych portów u brzegów Normandii.',
    wiedziano: ['Dobre pływy i księżyc były tylko 5, 6 i 7 czerwca.', 'Zespoły meteorologów po raz pierwszy się zgodziły.', 'Flota musiała dostać rozkaz w ciągu pół godziny.'],
    pozniej: ['W następnym terminie szalał wielki sztorm.', 'Niemcy nie spodziewali się lądowania w taką pogodę, a Rommel pojechał do domu.', 'Maureen Flavin, która mierzyła ciśnienie w Blacksod, dowiedziała się w latach 50., do czego posłużyły jej meldunki.'],
    zrodla: [
      { t: 'Seven Meetings to D-Day', w: 'Kevin M. Hymel, Warfare History Network', u: 'https://warfarehistorynetwork.com/article/seven-meetings-to-d-day/' },
      { t: 'Cross-Channel Attack, rozdział VIII', w: 'Gordon A. Harrison, oficjalna historia armii USA', u: 'https://www.ibiblio.org/hyperwar/USA/USA-E-XChannel/USA-E-XChannel-8.html' },
      { t: 'Pressure, the D-Day Weather Forecast Story', w: 'The National WWII Museum, Nowy Orlean', u: 'https://www.nationalww2museum.org/war/articles/pressure-d-day-weather-forecast-story' },
      { t: 'Wspomnienie meteorologa marynarki', w: 'Lawrence Hogben, London Review of Books, 1994', u: 'https://www.lrb.co.uk/v16/n10/lawrence-hogben/diary' },
      { t: 'ECMWF simulates storm that destroyed Normandy invasion harbour', w: 'Europejskie Centrum Prognoz Średnioterminowych', u: 'https://www.ecmwf.int/node/25390' },
      { t: 'How accurate was the movie Pressure?', w: 'Met Office, brytyjska służba pogody', u: 'https://www.metoffice.gov.uk/blog/2026/how-accurate-was-the-movie-pressure' }
    ]
  },
  {
    id: 'b59', rok: 1962, data: '27 października 1962', miejsce: 'Morze Sargassowe', tytul: 'Okręt pod wodą', jedn: 'min', start: [20, 15], czas: 26, radaKoszt: 3, mapa: { rok: 1962, widok: '27,-68,5' },
    wstep: 'Grasz za Wasilija Archipowa, szefa sztabu brygady na radzieckim okręcie podwodnym B-59. Trwa kryzys kubański. Od kilku godzin coś wybucha przy kadłubie. Na okręcie jest jedna torpeda z głowicą jądrową, a dowódca chce jej użyć.',
    dok: { styl: 'maszyna', nagl: 'Ostatni rozkaz z Moskwy', kiedy: '23 X 1962', tresc: 'Pełna gotowość.\nDziałać skrycie.\nMożliwe prowokacje.', stopka: 'Skrót. Od tamtej pory rozkazy przychodzą z dużym opóźnieniem albo wcale.' },
    pytanie: 'Co znaczą te wybuchy?', hipotezy: ['To już wojna', 'Każą się wynurzyć'],
    poszlaki: [
      { id: 'licz', ikona: 'zegar', nazwa: 'Policzyć wybuchy', opis: 'Zapis hydroakustyka', koszt: 8, wazna: 1, ocena: [1], rys: 'wybuchy', tekst: 'Przychodzą piątkami. Pięć wybuchów, cisza, dźwięk sonaru, znów pięć i znów cisza. Jakby ktoś czekał na odpowiedź.', czemu: 'Kto chce zatopić okręt, nie robi równych przerw. Cztery lub pięć ładunków to umówiony sygnał „wynurz się”. Moskwa dostała jego opis trzy dni wcześniej, ale na okręty nie dotarł.' },
      { id: 'kadlub', ikona: 'przyrzad', nazwa: 'Kadłub', opis: 'Meldunki o uszkodzeniach', koszt: 5, wazna: 1, ocena: [1], tekst: 'Huk jest straszny, „jakby ktoś walił młotem w metalową beczkę”. Ale po czterech godzinach kadłub jest cały.', czemu: 'Prawdziwe bomby głębinowe z tak bliska zostawiłyby ślad.' },
      { id: 'zasady', ikona: 'akta', nazwa: 'Zasady użycia broni', opis: 'Kiedy wolno strzelać', koszt: 6, wazna: 1, ocena: [-1, 1], tekst: 'Na rozkaz z Moskwy albo po zbrojnym ataku na okręt. Według jednego ze wspomnień torpedy jądrowej wolno użyć, gdy kadłub zostanie przebity.', czemu: 'Zasady nie mówią, czym są wybuchy, ale ustalają warunek. Nie było rozkazu, a kadłub był cały.' },
      { id: 'prad', ikona: 'przyrzad', nazwa: 'Akumulatory', opis: 'Na jak długo starczy prądu', koszt: 4, wazna: 1, ocena: [-1], tekst: 'Prawie puste. Pali się tylko światło awaryjne. Wynurzyć się trzeba tak czy inaczej, żeby je naładować.', czemu: 'O zamiarach Amerykanów to nic nie mówi. Zostają jednak tylko dwie drogi: wynurzyć się albo strzelać.' },
      { id: 'ilu', ikona: 'lornetka', nazwa: 'Kto jest nad nami', opis: 'Szumy okrętów', koszt: 5, ocena: [1, -1], tekst: 'Około czternastu okrętów, w tym lotniskowiec. Trzymają nas w środku od popołudnia.', czemu: 'Przy takiej przewadze mogli dawno zatopić okręt. Skoro tego nie robią, chcą czegoś innego.' },
      { id: 'silny', ikona: 'radio', nazwa: 'Najmocniejszy wybuch', opis: 'Był przed chwilą', koszt: 3, ocena: [-1], tekst: 'Mocniejszy niż wszystkie poprzednie. „Pomyśleliśmy: to koniec” – wspominał oficer nasłuchu Wadim Orłow.', czemu: 'Pokazuje strach, a nie zamiar. Opowiada o nim jeden świadek, a dzienniki amerykańskich okrętów piszą tylko o granatach.' },
      { id: 'dowodca', ikona: 'czlowiek', nazwa: 'Dowódca Sawicki', opis: 'Dlaczego chce strzelać', koszt: 4, ocena: [-1], tekst: 'Jest wściekły i wyczerpany. Uważa, że na górze już trwa wojna. Nie wie jednak nic, czego nie wiesz Ty.', czemu: 'Pewność siebie to nie informacja. Od kilku godzin na okręcie jest ponad 45 stopni, a ludzie mdleją.' },
      { id: 'moskwa', ikona: 'antena', nazwa: 'Łączność z Moskwą', opis: 'Spróbować jeszcze raz', koszt: 8, ocena: [-1], tekst: 'Cisza. Amerykanie zakłócają pasma.', czemu: 'Cisza pasuje i do wojny, i do zwykłych kłopotów z łącznością. Takie kłopoty były przez cały rejs.' }
    ],
    rady: ['Zapytaj, co zrobiłby na ich miejscu ktoś, kto naprawdę chce zatopić ten okręt.', 'Sprawdź, której decyzji nie da się już cofnąć.'],
    decyzje: [
      { id: 'torpeda', t: 'Przygotować torpedę jądrową', opis: 'Zaatakować, zanim nas zatopią.', opar: [], skutek: 'Wybuch zatopiłby okręty na górze i pewnie też B-59. W samym środku kryzysu kubańskiego trudno wskazać miejsce, w którym odpowiedź by się zatrzymała.' },
      { id: 'wynurzyc', t: 'Uspokoić dowódcę i wynurzyć się', opis: 'Na górze będzie wiadomo, czy to wojna.', hist: 1, opar: ['licz', 'kadlub', 'zasady', 'prad', 'ilu'], skutek: 'Około 20:50 okręt jest na powierzchni. Świecą w niego reflektory i nisko latają samoloty, ale nikt go nie zatapia. Potem B-59 ładuje akumulatory i ucieka pościgowi.' },
      { id: 'uciec', t: 'Zejść głębiej i uciekać', opis: 'Tak brzmiał rozkaz: działać skrycie.', opar: [], skutek: 'Bez prądu okręt daleko nie odpłynie. Po niedługim czasie trzeba się wynurzyć w tym samym kręgu, tylko w gorszym stanie.' }
    ],
    naprawde: 'Archipow pomógł uspokoić dowódcę i torpedy nie wystrzelono. Okręt się wynurzył i na wezwanie Amerykanów podał, że jest „Okrętem X”.\nRelacje różnią się w ważnym szczególe. Według jednej rozkaz przygotowania torpedy padł jeszcze pod wodą. Według innych już na pomoście, gdy Sawickiego oślepiły reflektory.',
    wiedziano: ['Okręt był otoczony, ale cały.', 'Prądu prawie nie było.', 'Moskwa milczała, a rozkazu do strzału nie było.'],
    pozniej: ['Wybuchy były sygnałem do wynurzenia.', 'Amerykanie nie wiedzieli o torpedzie jądrowej.', 'O tym, jak blisko był wybuch wojny, załoga dowiedziała się po powrocie.', 'Świat poznał tę historię dopiero w latach 1995–2002.'],
    uwaga: 'Popularna wersja mówi, że na strzał musiało się zgodzić trzech oficerów. Nie znaleźliśmy dokumentu, który to potwierdza. Historia opiera się na wspomnieniach i część badaczy uważa ją za niepewną.',
    zrodla: [
      { t: 'The Underwater Cuban Missile Crisis at 60', w: 'National Security Archive, George Washington University, 2022', u: 'https://nsarchive.gwu.edu/node/4005' },
      { t: 'Wystąpienie Wasilija Archipowa, Moskwa, 1997', w: 'National Security Archive', u: 'https://nsarchive.gwu.edu/media/29078/ocr' },
      { t: 'Wspomnienia Wadima Orłowa z B-59', w: 'National Security Archive', u: 'https://nsarchive.gwu.edu/media/28925/ocr' },
      { t: 'Dziennik pokładowy USS „Beale”, październik 1962', w: 'Archiwa Narodowe USA, National Security Archive', u: 'https://nsarchive.gwu.edu/media/28922/ocr' },
      { t: 'Raport Floty Północnej o czterech okrętach podwodnych, 1962', w: 'National Security Archive', u: 'https://www.gwu.edu/~nsarchiv/NSAEBB/NSAEBB399/docs/Report%20of%20the%20submarine%20mission.pdf' }
    ]
  }
]);
