// Pilna depesza – trzecia zmiana, 1969–1989. Opis pól: depesze-1.js
DEPESZA.dodaj({ nazwa: 'Światła na pulpicie', lata: '1969–1989' }, [
  {
    id: 'apollo', rok: 1969, data: '20 lipca 1969', miejsce: 'Houston', tytul: 'Alarm 1202', jedn: 's', start: [15, 10, 26], czas: 30, radaKoszt: 3,
    wstep: 'Masz 26 lat i pilnujesz nawigacji lądownika „Eagle”. Astronauci schodzą na Księżyc, są jeszcze 10 km nad nim. Nagle komputer na pokładzie zgłasza alarm. Cała sala czeka na Twoje słowo: lecieć czy przerwać.',
    dok: { styl: 'ekran', nagl: 'EAGLE → HOUSTON', kiedy: '102:38:26 lotu', tresc: 'PROGRAM ALARM\n1202\n„Podajcie, co znaczy alarm 1202”.', stopka: 'Neil Armstrong. Wysokość około 33 500 stóp (10 km).' },
    pytanie: 'Czy ten alarm każe przerwać lądowanie?', hipotezy: ['Każe przerwać', 'Można lecieć'],
    poszlaki: [
      { id: 'garman', ikona: 'telefon', nazwa: 'Zaplecze', opis: 'Jack Garman, zna program na pamięć', koszt: 6, wazna: 1, ocena: [1], tekst: '„To przeciążenie programu. Jeśli się nie powtórzy, wszystko w porządku”.', czemu: 'Komputer ma za dużo pracy, więc odkłada mniej ważne zadania. Najważniejsze liczy dalej. Garman wiedział to, bo wcześniej spisał wszystkie alarmy.' },
      { id: 'kartka', ikona: 'akta', nazwa: 'Kartka pod ręką', opis: 'Reguły spisane przed lotem', koszt: 6, wazna: 1, ocena: [1], tekst: 'Alarmy tego rodzaju nie przerywają lądowania, dopóki nie dzwonią bez przerwy, a nawigacja działa.', czemu: 'Regułę ustalono na spokojnie, przed lotem. Dzięki niej w stresie wystarczyło sprawdzić dwa warunki.' },
      { id: 'predkosc', ikona: 'przyrzad', nazwa: 'Błąd prędkości', opis: 'Czy komputer dobrze prowadzi', koszt: 6, wazna: 1, ocena: [1], rys: 'predkosc', tekst: 'Od początku lądownik opada o 20 stóp na sekundę inaczej, niż myśli komputer. Granica to 35. Różnica nie rośnie.', czemu: 'To drugi warunek z kartki: nawigacja działa. Gdyby błąd rósł, trzeba by przerwać nawet bez alarmu.' },
      { id: 'powtorka', po: 'garman', ikona: 'zegar', nazwa: 'Czy alarm trwa', opis: 'Patrzeć na niego przez chwilę', koszt: 5, wazna: 1, ocena: [1], tekst: 'Zgasł. Komputer sam ruszył od nowa i prowadzi dalej. Na razie nie wraca.', czemu: 'To pierwszy warunek z kartki. Alarm wrócił potem jeszcze cztery razy, ale nigdy nie trwał bez przerwy.' },
      { id: 'radar', ikona: 'antena', nazwa: 'Radar lądowania', opis: 'Porównać wysokość', koszt: 8, ocena: [1, -1], tekst: 'Radar pokazał wysokość o 2900 stóp mniejszą, niż liczył komputer. Komputer przyjął poprawkę i różnica maleje.', czemu: 'Duża liczba wygląda groźnie, ale ważny jest kierunek: różnica znikła w pół minuty.' },
      { id: 'cwiczenia', ikona: 'list', nazwa: 'Ostatnie ćwiczenia', opis: 'Podobny alarm sprzed lotu', koszt: 5, ocena: [1, -1], tekst: 'Na ćwiczeniach pojawił się alarm 1201, bliźniak tego. Decyzja brzmiała: przerwać lądowanie. Potem okazało się, że niepotrzebnie.', czemu: 'Tamten błąd był najlepszą lekcją. To po nim spisano wszystkie alarmy.' },
      { id: 'zaloga', ikona: 'radio', nazwa: 'Głos załogi', opis: 'Jak brzmi Armstrong', koszt: 4, ocena: [-1], tekst: 'Mówi szybko i krótko. Załoga nie zna tego numeru i czeka na odpowiedź.', czemu: 'Napięcie w głosie mówi o ludziach, a nie o komputerze. Aldrin wspominał, że zupełnie nie wiedział, o co chodzi.' },
      { id: 'przyczyna', ikona: 'przyrzad', nazwa: 'Szukać przyczyny', opis: 'Co przeciąża komputer', koszt: 15, ocena: [-1], tekst: 'Mija połowa czasu. Nikt nie wie, skąd bierze się dodatkowa praca.', czemu: 'Przyczynę znaleziono dopiero następnego ranka: komputer zajmował radar, który przy lądowaniu nie był potrzebny. Do decyzji wystarczyło wiedzieć, czy alarm jest groźny.' }
    ],
    rady: ['Nie musisz wiedzieć, skąd wziął się alarm. Musisz wiedzieć, czy komputer nadal robi to, co najważniejsze.', 'Poszukaj reguły, którą ktoś ustalił wcześniej na spokojnie, i sprawdź jej warunki.'],
    decyzje: [
      { id: 'przerwac', t: 'Przerwać lądowanie', opis: 'Nieznany alarm to za duże ryzyko.', opar: [], skutek: '„Eagle” wraca na orbitę. Załoga jest cała, ale lądowania nie ma. Potem wychodzi na jaw, że komputer prowadził dobrze. Dokładnie to zdarzyło się na ćwiczeniach.' },
      { id: 'go', t: 'Lecimy dalej', opis: 'Warunki z kartki są spełnione.', hist: 1, opar: ['garman', 'kartka', 'predkosc', 'powtorka', 'radar', 'cwiczenia'], skutek: '„Przy tym alarmie lecimy dalej” – słyszy załoga. Siedem minut później „Eagle” stoi na Księżycu.' },
      { id: 'zwlekac', t: 'Nic nie mówić, szukać przyczyny', opis: 'Decyzja dopiero, gdy będzie pewność.', opar: [], skutek: 'Lądownik cały czas opada, a załoga nie wie, czy ma dalej lecieć. Przyczyna byłaby znana dopiero nazajutrz. Brak decyzji też jest decyzją.' }
    ],
    naprawde: 'Steve Bales odpowiedział po kilkunastu sekundach. Pomógł mu z zaplecza 24-letni Jack Garman. Alarm wrócił jeszcze cztery razy i za każdym razem odpowiedź była ta sama.\nArmstrong ominął ręcznie krater pełen głazów i wylądował o 15:17:40 czasu Houston.',
    wiedziano: ['Alarmy 1201 i 1202 to przeciążenie komputera.', 'Reguła pozwalała lądować, jeśli alarm nie trwa bez przerwy.', 'Błąd prędkości nie rósł.'],
    pozniej: ['Komputer przeciążał radar spotkaniowy, wtedy niepotrzebny.', 'Lądownik był o ponad 6 km dalej na trasie, niż sądził komputer.', 'Paliwa zostało na około 45–50 sekund, więcej, niż myślano.'],
    zrodla: [
      { t: 'Apollo 11 Lunar Surface Journal: The First Lunar Landing', w: 'NASA, red. Eric M. Jones', u: 'https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html' },
      { t: 'Apollo 11 Mission Report, listopad 1969', w: 'NASA', u: 'https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf' },
      { t: 'Tales from the Lunar Module Guidance Computer', w: 'Don Eyles, programista MIT', u: 'https://klabs.org/history/apollo_11_alarms/eyles_2004/eyles_2004_z.htm' },
      { t: 'Mission controller Steve Bales: the decision that made history', w: 'Radio New Zealand, 2019', u: 'https://www.rnz.co.nz/national/programmes/afternoons/audio/2018703530/mission-controller-steve-bales-the-decision-that-made-history' },
      { t: 'Jack Garman, wspomnienie z cytatami z wywiadu dla NASA', w: 'collectSPACE', u: 'https://www.collectspace.com/news/news-092016b-obituary-jack-garman-apollo11.html' }
    ]
  },
  {
    id: 'pietrow', rok: 1983, data: 'Noc 25/26 września 1983', miejsce: 'Sierpuchow-15 pod Moskwą', tytul: 'Pięć rakiet', jedn: 'min', start: [0, 18], czas: 10, radaKoszt: 1, mapa: { rok: 1983, widok: '55,37,4' },
    wstep: 'Dowodzisz dyżurem w ośrodku, który przez satelity pilnuje amerykańskich rakiet. Wyje syrena. Komputer zgłosił jeden start, potem następne. Rakieta leci z Ameryki około 30 minut. Przełożeni czekają przy telefonie na Twoją ocenę.',
    dok: { styl: 'ekran', nagl: 'SYSTEM „OKO”', kiedy: '26 IX 1983', tresc: 'ATAK RAKIETOWY\nSTARTY: 5\nWIARYGODNOŚĆ: NAJWYŻSZA', stopka: 'Ułożone z wywiadów ze Stanisławem Pietrowem.' },
    pytanie: 'Czy rakiety naprawdę lecą?', hipotezy: ['Prawdziwy atak', 'Fałszywy alarm'],
    poszlaki: [
      { id: 'operatorzy', ikona: 'czlowiek', nazwa: 'Operatorzy przy ekranach', opis: 'Patrzą na obraz z satelity na własne oczy', koszt: 2, wazna: 1, ocena: [1], tekst: '„Nie obserwujemy rakiety”.', czemu: 'Komputer i ludzie patrzą na to samo, ale osobno. Gdyby rakiety startowały, ludzie powinni zobaczyć ich ogień.' },
      { id: 'skad', ikona: 'mapa', nazwa: 'Skąd wystartowały', opis: 'Miejsce każdego z pięciu startów', koszt: 2, wazna: 1, ocena: [1], rys: 'starty', tekst: 'Wszystkie pięć z jednej bazy.', czemu: 'Pięć rakiet z jednego miejsca nie zniszczyłoby ZSRR, a wywołałoby odwet. Tak nikt nie zaczyna wojny.' },
      { id: 'szkolenie', ikona: 'akta', nazwa: 'Materiały ze szkolenia', opis: 'Jak ma wyglądać początek wojny', koszt: 2, wazna: 1, ocena: [1, -1], tekst: 'Uderzenie będzie zmasowane: setki rakiet naraz, z wielu baz.', czemu: 'Sam przepis nic nie mówi o tej nocy. Dopiero razem z miejscem startów pokazuje, że coś się nie zgadza.' },
      { id: 'radary', ikona: 'antena', nazwa: 'Radary naziemne', opis: 'Niezależne od satelitów', koszt: 4, ocena: [-1], tekst: 'Niczego nie widzą. Ale rakiety wyszłyby nad horyzont dopiero za kilkanaście minut.', czemu: 'To cisza, która jeszcze nic nie znaczy. Prawdziwy atak też byłby teraz dla radarów niewidoczny.' },
      { id: 'jeszcze', ikona: 'przyrzad', nazwa: 'Zapytać komputer jeszcze raz', opis: 'Sprawdzić wiarygodność', koszt: 3, ocena: [-1], tekst: 'Znowu to samo: wiarygodność najwyższa.', czemu: 'To wciąż to samo źródło. Jeśli komputer się myli, pomyli się tak samo za drugim razem.' },
      { id: 'system', ikona: 'list', nazwa: 'Historia systemu', opis: 'Jak długo działa i jakie ma wady', koszt: 3, ocena: [1, -1], tekst: 'Służy od około roku. Wprowadzano go w pośpiechu, a przy obróbce danych zdarzały się drobne kłopoty.', czemu: 'Nowy system może się mylić, ale to nie dowód, że myli się teraz.' },
      { id: 'swiat', ikona: 'gazeta', nazwa: 'Sytuacja na świecie', opis: 'Czy USA mogłyby teraz uderzyć', koszt: 2, ocena: [-1], tekst: '1 września radzieckie myśliwce zestrzeliły koreański samolot pasażerski. Zginęło 269 osób. Napięcie jest ogromne.', czemu: 'Pokazuje, że atak dałoby się sobie wyobrazić. Nie mówi, czy właśnie trwa.' },
      { id: 'czekac', po: 'radary', ikona: 'zegar', nazwa: 'Poczekać na radary', opis: 'Aż rakiety powinny być widoczne', koszt: 6, ocena: [-1, 1], tekst: 'Mija 6 minut. Radary milczą, ale wciąż jest na to za wcześnie. Przełożeni dzwonią drugi raz.', czemu: 'Pewność dałoby dopiero ponad 20 minut czekania. Dowódcy zostałoby wtedy bardzo mało czasu.' }
    ],
    rady: ['Oddziel źródła, które mogą się pomylić niezależnie od siebie, od tych, które powtarzają jedno po drugim.', 'Zapytaj, jak wyglądałby prawdziwy atak. Potem porównaj to z tym, co pokazuje pulpit.'],
    decyzje: [
      { id: 'atak', t: 'Zameldować o ataku', opis: 'Tak wskazuje komputer.', opar: [], skutek: 'Meldunek idzie w górę, do dowództwa. Historycy spierają się, co byłoby dalej. Nad Tobą są jeszcze co najmniej trzy szczeble, które mogłyby zaczekać na radary.' },
      { id: 'falszywy', t: 'Zameldować o fałszywym alarmie', opis: 'Poszlaki do siebie nie pasują.', hist: 1, opar: ['operatorzy', 'skad', 'szkolenie', 'system'], skutek: 'Mówisz: „Informacja jest fałszywa”. Potem czekasz. Po 23–25 minutach jest jasne, że nic nie nadleciało.' },
      { id: 'niewiem', t: 'Zameldować, że nie wiadomo', opis: 'Czekać na radary.', opar: [], skutek: 'Uczciwe, ale przełożeni wiedzą tyle co przedtem. Radary odezwałyby się dopiero wtedy, gdy na decyzję zostałoby 8–10 minut.' }
    ],
    naprawde: 'Podpułkownik Stanisław Pietrow zameldował przez telefon, że informacja jest fałszywa. Gdy syrena zawyła znowu, powtórzył to samo. Później mówił, że był pewny tylko pół na pół.\nNajlepsze znane wyjaśnienie to słońce odbite od wysokich chmur nad amerykańskimi bazami. Pietrow nie dostał nagrody. Świat usłyszał o tej nocy dopiero na początku lat 90.',
    wiedziano: ['Ludzie przy ekranach nie widzieli startu.', 'Wszystkie starty były z jednej bazy.', 'Radary mogły coś pokazać dopiero później.', 'System był nowy.'],
    pozniej: ['Komputer zmyliło słońce odbite od chmur.', 'Zdaniem ekspertów dowództwo raczej i tak czekałoby na radary.', 'Według części źródeł Pietrow dostał naganę za niewypełniony dziennik.'],
    zrodla: [
      { t: 'Wywiad ze Stanisławem Pietrowem, 2012', w: 'Argumienty i Fakty', u: 'https://aif.ru/society/people/34104' },
      { t: 'Did Stanislav Petrov save the world in 1983? It’s complicated', w: 'Pavel Podvig, Russian Strategic Nuclear Forces', u: 'https://russianforces.org/blog/2022/10/did_stanislav_petrov_save_the_.shtml' },
      { t: 'False alarm, nuclear danger', w: 'G. Forden, P. Podvig, T. Postol, IEEE Spectrum, 2000', u: 'https://russianforces.org/podvig/2000/03/false_alarm_nuclear_danger.html' },
      { t: '32 years ago, this man saved the world', w: 'Associated Press, The Times of Israel, 2015', u: 'https://www.timesofisrael.com/32-years-ago-this-man-saved-the-world/' },
      { t: 'Soviet colonel who averted nuclear war', w: 'Radio Wolna Europa', u: 'https://www.rferl.org/a/soviet-colonel-averted-nuclear-war/25118749.html' }
    ]
  },
  {
    id: 'czarnobyl', rok: 1986, data: '28 kwietnia 1986', miejsce: 'Warszawa', tytul: 'Chmura nad Mikołajkami', jedn: 'godz', start: [9, 0], czas: 10, radaKoszt: 1, mapa: { rok: 1986, widok: '52.5,25,5' },
    wstep: 'Masz dyżur w Centralnym Laboratorium Ochrony Radiologicznej. Jest poniedziałek rano. Za oknem słońce, w gazetach nic. A na biurku leży to.',
    dok: { styl: 'maszyna', nagl: 'Teleks, stacja Mikołajki', kiedy: '28 IV, 7:00', tresc: 'Radioaktywność powietrza 550 000 razy wyższa niż dzień wcześniej.', stopka: 'Liczba prawdziwa, słowa ułożone na potrzeby gry.' },
    pytanie: 'Skąd wzięło się skażenie?', hipotezy: ['Wybuch bomby', 'Awaria reaktora'],
    poszlaki: [
      { id: 'izotopy', ikona: 'probka', nazwa: 'Skład pyłu', opis: 'Zbadać w laboratorium, jakie to pierwiastki', koszt: 3, wazna: 1, ocena: [1], rys: 'izotopy', tekst: 'W pierwszych próbkach około 80% to izotopy jodu. Taki skład nie pasuje do wybuchu jądrowego. Pasuje do reaktora.', czemu: 'Bomba i reaktor zostawiają różne ślady. To jedyna poszlaka, która naprawdę je rozróżnia.' },
      { id: 'wiatr', ikona: 'mapa', nazwa: 'Skąd przyszła chmura', opis: 'Pomiary stacji i kierunek wiatru', koszt: 2, wazna: 1, ocena: [1, -1], rys: 'czarnobyl', tekst: 'Meldunki stacji wskazują na wschód. Polskie reaktory badawcze działają normalnie, to nie one.', czemu: 'Mówi, gdzie szukać źródła, ale nie, czym ono jest. Razem ze składem pyłu daje odpowiedź: awaria reaktora na wschodzie.' },
      { id: 'stacje', ikona: 'telefon', nazwa: 'Inne stacje', opis: 'Zadzwonić po całym kraju', koszt: 1, wazna: 1, ocena: [-1], tekst: 'Do 10:00 skażenie zgłosiły wszystkie stacje, około 140. Powietrze, gleba, woda.', czemu: 'To nie pomyłka jednego przyrządu. Wiadomo, jak duży jest problem, ale nadal nie wiadomo, co go wywołało.' },
      { id: 'jod', ikona: 'akta', nazwa: 'Co grozi ludziom', opis: 'Podręczniki ochrony radiologicznej', koszt: 2, wazna: 1, ocena: [-1], tekst: 'Najgroźniejszy jest jod-131. Z trawy trafia do mleka, a z mlekiem do tarczycy, najbardziej u dzieci. Zwykły jod chroni, ale trzeba go podać szybko.', czemu: 'Nie wyjaśnia przyczyny, za to ustala termin. Każdy dzień czekania zmniejszał ochronę.' },
      { id: 'filtr', ikona: 'przyrzad', nazwa: 'Nasze podwórze', opis: 'Filtr i pomiar przed laboratorium', koszt: 1, ocena: [-1], tekst: 'Podobny skok. Chodnik i parking przed laboratorium są silnie skażone.', czemu: 'Potwierdza teleks, ale nie wskazuje przyczyny.' },
      { id: 'moskwa', ikona: 'telefon', nazwa: 'Moskwa', opis: 'Zapytać radzieckich kolegów', koszt: 2, ocena: [-1], tekst: 'Nikt niczego nie potwierdza.', czemu: 'Milczenie nie jest odpowiedzią. Komunikat wydano dopiero wieczorem, bardzo krótki i bez liczb.' },
      { id: 'premier', ikona: 'czlowiek', nazwa: 'Co myśli rząd', opis: 'Dotrzeć do premiera Messnera', koszt: 2, ocena: [-1], tekst: 'Premier sądzi, że to próba atomowa w Związku Radzieckim. Nie widział wyników z laboratorium.', czemu: 'To domysł ważnej osoby, a nie pomiar.' },
      { id: 'bbc', ikona: 'radio', nazwa: 'Nasłuch zagranicy', opis: 'Siedzieć przy radiu, aż ktoś coś poda', koszt: 8, ocena: [1], tekst: 'Dopiero około 18:00 BBC podaje: awaria reaktora w Czarnobylu.', czemu: 'Pewna odpowiedź, ale kosztowała cały dzień. Skład pyłu mówił to samo kilka godzin wcześniej.' }
    ],
    rady: ['Jeden wynik może być pomyłką przyrządu. Najpierw sprawdź, czy inni mierzą to samo.', 'Zapytaj, co zostawia po sobie bomba, a co reaktor. Czym różnią się ich ślady?'],
    decyzje: [
      { id: 'jod', t: 'Żądać jodu dla dzieci', opis: 'Nie czekać na Moskwę, liczyć najgorszy przypadek.', hist: 1, opar: ['izotopy', 'jod', 'stacje', 'wiatr', 'bbc'], skutek: 'W nocy zabierają Cię na naradę. Następnego dnia po południu zaczyna się rozdawanie płynu Lugola.' },
      { id: 'czekac', t: 'Czekać na potwierdzenie', opis: 'Bez słowa z Moskwy nie robić zamieszania.', opar: [], skutek: 'Komunikat z Moskwy przychodzi wieczorem i nie podaje żadnych liczb. Jod podany kilka dni później prawie już nie chroni.' },
      { id: 'bomba', t: 'Ogłosić alarm atomowy', opis: 'Wezwać ludzi do schronów.', opar: [], skutek: 'Wybucha panika, a ludzie szukają schronów zamiast odstawić mleko. Ślady w pyle od rana mówiły, że to nie bomba.' }
    ],
    naprawde: 'Profesor Zbigniew Jaworowski najpierw pomyślał o wojnie, ale skład pyłu wskazał reaktor. Około 18:00 usłyszał w BBC o Czarnobylu. W nocy wezwano go na naradę i zaproponował jod dla dzieci.\n29 kwietnia zaczęto rozdawać płyn, najpierw w 11 województwach, potem w całym kraju. Dostało go około 10,5 miliona dzieci i 7 milionów dorosłych.',
    wiedziano: ['Skażenie zgłosiły wszystkie stacje w kraju.', 'Pył pochodził z reaktora, nie z bomby.', 'Chmura przyszła ze wschodu.', 'Najgroźniejszy był jod-131.'],
    pozniej: ['Że to Czarnobyl.', 'Że dawki w Polsce okażą się mniejsze, niż liczono w najgorszym przypadku.', 'Jaworowski nazwał po latach całą akcję niepotrzebną, ale dodał, że z ówczesną wiedzą zrobiłby to samo.'],
    zrodla: [
      { t: 'Iodide Prophylaxis in Poland After the Chernobyl Reactor Accident', w: 'J. Nauman, J. Wolff, American Journal of Medicine, 1993', u: 'https://zenodo.org/record/1253782/files/article.pdf' },
      { t: 'Artykuł o Czarnobylu z 2004 roku', w: 'Zbigniew Jaworowski, CLOR', u: 'https://www.ecolo.org/documents/documents_in_english/Tchern-Jaworow-Austral-4-04.doc' },
      { t: 'Rozmowa z dr. Kamilem Dworaczkiem, autorem książki „W cieniu radioaktywnej chmury”', w: 'Instytut Pamięci Narodowej', u: 'https://ipn.gov.pl/pl/wydawnictwo/o-ksiazkach/poczytaj/nie-tylko-o-ksiazkach/175980,Eksperci-domagali-sie-lockdownu.pdf' },
      { t: 'Mikołajki były pierwszym miejscem w Polsce, w którym wykryto radioaktywną chmurę', w: 'dzieje.pl, PAP i Muzeum Historii Polski', u: 'https://dzieje.pl/node/168240' },
      { t: 'Soviets say reactor damaged in Ukraine nuclear accident', w: 'United Press International, 28 kwietnia 1986', u: 'https://www.upi.com/amp/Archives/1986/04/28/Soviets-say-reactor-damaged-in-Ukraine-nuclear-accident/6828141957128/' }
    ]
  },
  {
    id: 'mur', rok: 1989, data: '9 listopada 1989', miejsce: 'Berlin Wschodni', tytul: 'Kartka z konferencji', jedn: 'min', start: [22, 45], czas: 32, radaKoszt: 3, mapa: { rok: 1989, widok: '52.5,13.4,7' },
    wstep: 'Dowodzisz tej nocy kontrolą na przejściu przy Bornholmer Straße. O 19:00 cały kraj oglądał w telewizji Güntera Schabowskiego z władz partii. Od tej chwili pod szlabanem zbierają się ludzie. Rozkazów brak.',
    dok: { styl: 'maszyna', nagl: 'Konferencja prasowa', kiedy: '9 XI, przed 19:00', tresc: '– Od kiedy można wyjeżdżać?\n– To wchodzi, o ile wiem… to jest od razu, niezwłocznie.', stopka: 'Odpowiedź Schabowskiego jest prawdziwa, pytanie skrócono.' },
    pytanie: 'Czy utrzymasz przejście do rana?', hipotezy: ['Da się do rana', 'Dłużej się nie da'],
    poszlaki: [
      { id: 'centrala', ikona: 'telefon', nazwa: 'Centrala', opis: 'Zapytać o rozkaz', koszt: 5, wazna: 1, ocena: [-1], tekst: 'Pułkownik Ziegenhorn nie ma nowego rozkazu. Wcześniej kazał odsyłać ludzi na jutro. O 19:00 rzucił do słuchawki: „Z powodu takiej bzdury dzwonisz?”.', czemu: 'O tłumie to nic nie mówi. Mówi za to, że nikt nie podejmie decyzji za Ciebie.' },
      { id: 'tlum', ikona: 'lornetka', nazwa: 'Tłum przed szlabanem', opis: 'Porównać z wieczornymi meldunkami', koszt: 5, wazna: 1, ocena: [1], rys: 'tlum', tekst: 'O 20:15 było około 80 osób, i to na trzech przejściach razem. O 21:30 tylko u Ciebie od 500 do 1000. Teraz jest ich jeszcze więcej.', czemu: 'Ważna jest nie sama liczba, ale to, że wciąż rośnie. Nikt nie wraca do domu.' },
      { id: 'zawor', ikona: 'akta', nazwa: 'Wypuszczanie po kilku', opis: 'Co dał rozkaz z 21:00', koszt: 5, wazna: 1, ocena: [1], tekst: 'Od 21:20 najgłośniejsi wychodzą na Zachód. Dostają pieczątkę na zdjęciu i nie wiedzą, że nie wolno im wrócić. Miało być spokojniej. Pozostali widzą, że innych przepuszczono, i napierają mocniej.', czemu: 'Ten sposób już wypróbowano i tylko pogorszył sprawę.' },
      { id: 'ogrodzenie', ikona: 'przyrzad', nazwa: 'Ogrodzenie', opis: 'Czy wytrzyma', koszt: 5, wazna: 1, ocena: [1], tekst: 'Ugina się pod naporem. Jeśli pęknie, ludzie się podepczą.', czemu: 'To twarda granica. Nie zależy od niczyich rozkazów ani od tego, co jest w przepisach.' },
      { id: 'zaloga', ikona: 'czlowiek', nazwa: 'Twoi ludzie', opis: 'Ilu ich jest i co im wolno', koszt: 3, ocena: [1, -1], tekst: 'Na zmianie było 14, po alarmie jest 48. Broni wolno użyć tylko w obronie własnej.', czemu: 'Kilkudziesięciu ludzi nie zatrzyma tysięcy. A strzelanie i tak nie wchodziło w grę.' },
      { id: 'telewizja', ikona: 'radio', nazwa: 'Telewizja z Zachodu', opis: 'Co mówi dziennik ARD', koszt: 3, ocena: [-1], tekst: 'O 22:42 prowadzący ogłosił: „Bramy w murze stoją szeroko otwarte”. Patrzysz przez okno. Twoja jest zamknięta.', czemu: 'To była wtedy nieprawda. Ale ludzie w to uwierzyli i dlatego przychodzili.' },
      { id: 'malzenstwo', ikona: 'czlowiek', nazwa: 'Wracające małżeństwo', opis: 'Para, która była już na Zachodzie', koszt: 5, ocena: [1, -1], tekst: 'Chcą do domu, tam zostały dzieci. On ma pieczątkę na zdjęciu, ona nie. Według rozkazu jego nie wolno wpuścić.', czemu: 'Rozkaz rozdzieliłby rodziny. Widać, że nikt go nie przemyślał i że nie da się go trzymać.' },
      { id: 'narada', ikona: 'telefon', nazwa: 'Narada przez telefon', opis: 'Posłuchać, co mówią w ministerstwie', koszt: 8, ocena: [-1], tekst: 'Zastępca ministra pyta, czy Ty „umiesz ocenić sytuację, czy tylko się boisz”. Wystawiasz słuchawkę za okno, żeby usłyszeli tłum. Połączenie się urywa.', czemu: 'Ci ludzie nie widzą przejścia. Oceniają Ciebie, a nie sytuację.' },
      { id: 'przepisy', ikona: 'list', nazwa: 'Tekst przepisów', opis: 'Znaleźć kartkę, z której czytał Schabowski', koszt: 14, ocena: [-1], tekst: 'Na przejściu nikt jej nie ma, a centrala jej nie przysyła.', czemu: 'Były w niej wnioski i wizy, a ogłosić ją miano dopiero nazajutrz o 4:00. Tylko że tłumu pod szlabanem żadna kartka już by nie odesłała.' }
    ],
    rady: ['Nie pytaj, kto ma rację w sprawie przepisów. Zapytaj, co stanie się przy szlabanie za godzinę.', 'Sprawdź, co już próbowano zrobić i jaki był skutek.'],
    decyzje: [
      { id: 'otworzyc', t: 'Podnieść szlaban', opis: 'Zakończyć kontrole bez rozkazu.', hist: 1, opar: ['tlum', 'zawor', 'ogrodzenie', 'zaloga', 'malzenstwo'], skutek: 'Szlaban idzie w górę około 23:30. W ciągu godziny przez most przechodzi około 20 tysięcy ludzi. Nikt nie ginie.' },
      { id: 'jutro', t: 'Odesłać wszystkich na jutro', opis: 'Tak brzmi ostatnie polecenie.', opar: [], skutek: 'Ludzie nie odchodzą, bo słyszeli „od razu”. Ogrodzenie ugina się coraz bardziej. Za chwilę decyzja nie będzie już należeć do Ciebie.' },
      { id: 'pokilku', t: 'Dalej wypuszczać po kilku', opis: 'Zyskać na czasie.', opar: [], skutek: 'Każda wypuszczona osoba to dowód, że można przejść. Tłum rośnie szybciej, niż pracuje kontrola.' }
    ],
    naprawde: 'Podpułkownik Harald Jäger kazał zakończyć kontrole i podnieść szlaban między 23:20 a 23:30. Zrobił to bez rozkazu. Gdy zameldował o tym przełożonemu, usłyszał: „W porządku, mój chłopcze”.\nOkoło północy otwarte były wszystkie przejścia w Berlinie.',
    wiedziano: ['Schabowski powiedział „od razu, niezwłocznie”.', 'Z góry nie było rozkazu.', 'Wypuszczanie po kilku zwiększało napór.', 'Ogrodzenie się uginało.'],
    pozniej: ['Przepisy mówiły o wnioskach i wizach, a ogłosić je miano 10 listopada o 4:00.', 'Na kartce Schabowskiego brakowało tej daty.', 'Przełożony przyjął otwarcie przejścia spokojnie.'],
    zrodla: [
      { t: 'Uchwała o wyjazdach z 9 listopada 1989, skan', w: 'Stasi-Mediathek, Bundesarchiv', u: 'https://www.stasi-mediathek.de/fileadmin/pdf/dok168.pdf' },
      { t: 'Kronika listopada 1989', w: 'Chronik der Mauer (bpb, Deutschlandradio, ZZF)', u: 'https://www.chronik-der-mauer.de/chronik/_year1989/_month11/?month=11&year=1989&opennid=181758&moc=1' },
      { t: 'Der Grenzer, der die Mauer öffnete (wywiad z Haraldem Jägerem)', w: 'taz, 2014', u: 'https://taz.de/Der-Grenzer-der-die-Mauer-oeffnete/!5029410/' },
      { t: 'Fragment konferencji Güntera Schabowskiego', w: 'Rząd Niemiec', u: 'https://www.bundesregierung.de/breg-de/schwerpunkte/deutsche-einheit/ausschnitt-aus-der-pressekonferenz-von-sed-politbuero-mitglied-guenter-schabowski-am-9-november-1989-in-berlin-403860' },
      { t: 'Öffnung und Fall der Mauer', w: 'Land Berlin', u: 'https://www.berlin.de/geschichte/8482274-3689745-oeffnung-und-fall-der-mauer.html' }
    ]
  }
]);
