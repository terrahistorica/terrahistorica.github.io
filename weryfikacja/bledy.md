# Etap 2 – błędy znalezione skryptem

Sprawdzone: **8055** znaczników z lat 1900–2019 (to 7217 różnych opisów, bo jedno wydarzenie bywa pokazane w kilku miejscach). Pominięte za zgodą: lata 2020–2026 i warstwa „Gospodarka”.

**Ten etap nie sprawdza prawdy historycznej.** Skrypt widzi tylko sprzeczności w danych. Czy data, liczba lub nazwisko są prawdziwe, sprawdzi dopiero etap 3.

## Podsumowanie

| Co | Ile | Waga |
|---|---:|---|
| Punkt w złym kraju lub mieście | 5 | POWAŻNY |
| Punkt podejrzany | 4 | do sprawdzenia |
| To samo wydarzenie opisane więcej niż raz | 24 grup | DROBNY / do decyzji |
| Wpis w pliku innego roku niż jego data | 1 | DROBNY |
| Koniec wydarzenia po 2019 r. | 3 | DROBNY |
| Bardzo krótki opis (poniżej 100 znaków) | 5 | DROBNY |
| Data z dopiskiem „niepewne”, „sporna” itp. | 33 | do sprawdzenia |
| Brak pola `miejsceRegion` | 1435 | DROBNY |
| Pole `panstwa` bez kraju, w którym leży punkt | 183 | DROBNY / do decyzji |
| Ukryty znak w nazwie | 1 | DROBNY |

Bez błędów (0 przypadków): pusta nazwa, data, opis, współrzędne lub państwa; powtórzone id; nieistniejący dzień (np. 31 czerwca); koniec przed początkiem; zła różnica między kalendarzem juliańskim a gregoriańskim; początek przed 1900 r. Wykrywanie złych dni i odwróconych zakresów sprawdziłem na celowo zepsutych przykładach.

**Stan 24.12.2026:** pięć poważnych błędów z części 1, Kangaw z części 2 i podwójny Transkei z części 3 są już poprawione na mapie. Szczegóły w `podsumowanie.md`.

## 1. Punkt w złym miejscu – POWAŻNE

Prawdopodobna przyczyna: pomylone nazwy – w trzech wpisach miejscowość o tej samej nazwie w innym kraju, w dwóch „Irlandia Północna” z pełnej nazwy państwa.

| Wpis | Plik | Co jest źle | Powinno być |
|---|---|---|---|
| Katastrofa przemysłowa w San Juan Ixhuatepec<br>`katastrofa-przemyslowa-w-san-juan-ixhuatepec-1984` | 1984.json | Punkt leży w San Juan w **Portoryko**. Pole `panstwa` zawiera przez to „Portoryko”. Teraz: 18.47, -66.11. | przedmieście miasta Meksyk, gmina Tlalnepantla (ok. 19.54, -99.20) |
| Walki o obóz uchodźców Nahr al-Bared<br>`walki-o-oboz-uchodzcow-nahr-al-bared-2007` | 2007.json | Punkt leży w Trypolisie w **Grecji** (Peloponez). Pole `panstwa` zawiera przez to „Grecja”. Teraz: 37.51, 22.37. | okolice Trypolisu w Libanie (34.43, 35.84) |
| Przemoc międzyetniczna w południowym Kirgistanie<br>`przemoc-miedzyetniczna-w-poludniowym-kirgistanie-2010` | 2010.json | Punkt leży w Dżalalabadzie w **Afganistanie**. Pole `panstwa` ma „Uzbekistan; Afganistan”, a nie ma w nim Kirgistanu. Teraz: 34.43, 70.45. | Dżalalabad w Kirgistanie (40.94, 72.99) lub Osz |
| Zwycięstwo konserwatystów w wyborach parlamentarnych w Wielkiej Brytanii<br>`zwyciestwo-konserwatystow-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1983` | 1983.json | Wybory w całym kraju, a punkt leży w **Belfaście**. Teraz: 54.608, -5.906. | Londyn (51.51, -0.13), jak we wpisie o wyborach z 1964 r. |
| Zwycięstwo Partii Pracy w wyborach parlamentarnych w Wielkiej Brytanii<br>`zwyciestwo-partii-pracy-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1997` | 1997.json | Jak wyżej: punkt leży w **Belfaście**. Teraz: 54.608, -5.906. | Londyn (51.51, -0.13) |

Współrzędne w ostatniej kolumnie pochodzą ze spisu miast GeoNames i wskazują miejscowość, nie dokładne miejsce zdarzenia.

## 2. Punkt podejrzany

| Wpis | Plik | Uwaga |
|---|---|---|
| Bitwa pod Kangaw i o wzgórze 170<br>`bitwa-pod-kangaw-1945` | 1945.json | Punkt leży tuż przy wyspie Ramree (wpis o Ramree: 19.1, 93.8), a opis mówi o drogach odwrotu na wybrzeżu Arakanu po zajęciu Akyab. Do sprawdzenia w źródle. Teraz: 19.14, 93.98. |
| Międzynarodowy Rok Geofizyczny – Stacja Amundsen–Scott (biegun południowy)<br>`miedzynarodowy-rok-geofizyczny-stacja-amundsen-scott-biegun-poludniowy-1957` | 1957.json | Biegun południowy ma szerokość -84,9 zamiast -90 (inne wpisy o biegunie mają -90). Może to celowe, bo mapa nie pokazuje samych biegunów. Teraz: -84.9, 0. |
| Dotarcie zespołu Edmunda Hillary'ego do bieguna południowego<br>`dotarcie-zespolu-edmunda-hillary-ego-do-bieguna-poludniowego-1958` | 1958.json | Jak wyżej: -84,9 zamiast -90. Teraz: -84.9, 0. |
| Przepłynięcie pod biegunem północnym przez USS Nautilus<br>`przeplyniecie-pod-biegunem-polnocnym-przez-uss-nautilus-1958` | 1958.json | Jak wyżej: 84,9 zamiast 90. Teraz: 84.9, 0. |

## 3. To samo wydarzenie opisane więcej niż raz

Część powtórzeń może być zamierzona (długie wydarzenie pokazane w każdym roku). Listę wybrałem ręcznie z par wskazanych przez skrypt.

| Wpisy | Uwaga |
|---|---|
| 1939: Bitwa pod Suomussalmi i na drodze Raate (30 listopada 1939 – 10 stycznia 1940 r. (Suomussalmi odzyskane 28 XII, rozbicie głównych sił 44. Dywizji do 7 I)) `suomussalmi`<br>1940: Bitwy pod Suomussalmi i na drodze Raate (30 listopada 1939 r.–7 stycznia 1940 r. (odbicie Suomussalmi 28 XII; rozstrzygające walki na drodze Raate 4–7 I)) `suomussalmi-1940` | Różne daty końca: 10 i 7 stycznia 1940 r. |
| 1941: Blokada Leningradu (8 września 1941 – 27 stycznia 1944 r. (przełamanie blokady 18 I 1943)) `blokada-leningradu-1941`<br>1942: Oblężenie Leningradu (8 września 1941 r. – 27 stycznia 1944 r.) `oblezenie-leningradu-1942`<br>1943: Oblężenie Leningradu w 1943 r. (8 września 1941 r. – 27 stycznia 1944 r. (przerwanie blokady: 18 stycznia 1943 r.)) `oblezenie-leningradu-1943`<br>1944: Oblężenie Leningradu (8 września 1941 – 27 stycznia 1944 r. (przełamanie blokady 18 I 1943 r.)) `oblezenie-leningradu-1944` | To samo oblężenie w czterech latach. |
| 1941: Radziecka kontrofensywa pod Moskwą (5 grudnia 1941 – 7 stycznia 1942 r. (Front Kaliniński od 5 XII, Front Zachodni od 6 XII)) `kontrofensywa-moskwa-1941`<br>1942: Kontrofensywa radziecka pod Moskwą (5 grudnia 1941 r. – 7 stycznia 1942 r.) `kontrofensywa-pod-moskwa-1942` | – |
| 1942: Bitwa stalingradzka (17 lipca 1942 r. – 2 lutego 1943 r.) `bitwa-stalingradzka-1942`<br>1943: Bitwa stalingradzka: likwidacja okrążonej 6. Armii (17 lipca 1942 r. – 2 lutego 1943 r. (okrążenie: 23 listopada 1942 r.; operacja „Pierścień”: 10 stycznia – 2 lutego 1943 r.)) `bitwa-stalingradzka-1943` | – |
| 1942: Bitwa o Atlantyk (3 września 1939 r. – 8 maja 1945 r.) `bitwa-o-atlantyk-1942`<br>1943: Bitwa o Atlantyk: przełom 1943 r. (3 września 1939 r. – 8 maja 1945 r. (przełom: marzec–maj 1943 r.; odwrót U-Bootów: 24 maja 1943 r.)) `bitwa-o-atlantyk-1943` | – |
| 1942: Kampania na Guadalcanalu (7 sierpnia 1942 r. – 9 lutego 1943 r.) `kampania-na-guadalcanalu-1942`<br>1943: Kampania na Guadalcanalu (7 sierpnia 1942 r. – 9 lutego 1943 r. (ewakuacja japońska: 1–8 lutego 1943 r.)) `kampania-na-guadalcanalu-1943` | – |
| 1942: Początek Akcji Reinhardt – likwidacja getta lubelskiego i uruchomienie obozu zagłady w Bełżcu (Lublin) (16/17 marca 1942 r. – listopad 1943 r.) `akcja-reinhardt-lublin-1942`<br>1943: Akcja „Reinhardt”: likwidacja obozu zagłady w Bełżcu (17 marca 1942 r. – czerwiec 1943 r. (koniec masowej zagłady: grudzień 1942 r.; ostatni transport więźniów: 26 czerwca 1943 r.)) `akcja-reinhardt-belzec-1943` | Częściowo: początek i koniec tego samego obozu. |
| 1942: Uruchomienie obozu zagłady w Treblince (23 lipca 1942 r.) `oboz-zaglady-treblinka-1942`<br>1943: Akcja „Reinhardt”: obóz zagłady Treblinka II w 1943 r. (23 lipca 1942 r. – jesień 1943 r. (powstanie: 2 sierpnia 1943 r.; koniec masowych mordów: sierpień 1943 r.)) `akcja-reinhardt-treblinka-1943` | Częściowo. |
| 1942: Początek wysiedleń i pacyfikacji Zamojszczyzny (27 listopada 1942 r. – sierpień 1943 r. (początek w nocy z 27 na 28 listopada)) `wysiedlenia-zamojszczyzny-1942`<br>1943: Niemieckie wysiedlenia na Zamojszczyźnie (27 listopada 1942 r. – sierpień 1943 r.) `wysiedlenia-na-zamojszczyznie-1943` | Ten sam zakres dat. |
| 1942: Pierwsza ofensywa brytyjska w Arakanie (grudzień 1942 r. – maj 1943 r. (działania przygotowawcze od jesieni 1942 r.)) `pierwsza-ofensywa-w-arakanie-1942`<br>1943: Pierwsza kampania w Arakanie (listopad 1942 r. – 15 maja 1943 r. (rozkaz: 19 listopada 1942 r.; główne walki: grudzień 1942 r. – maj 1943 r.)) `pierwsza-kampania-w-arakanie-1943` | Różny początek: grudzień i listopad 1942 r. |
| 1943: Bitwa powietrzna o Berlin (18 listopada 1943 r. – 24/25 marca 1944 r.) `bitwa-powietrzna-o-berlin-1943`<br>1944: Bitwa powietrzna o Berlin (ofensywa RAF) (18 listopada 1943 – 31 marca 1944 r. (naloty wstępne od 23 VIII 1943 r.; ostatni wielki nalot na Berlin 24/25 III 1944 r.)) `bitwa-powietrzna-o-berlin-1944` | Różny koniec: 24/25 i 31 marca 1944 r. |
| 1943: Utworzenie Krajowej Rady Narodowej (31 grudnia 1943 r. – 1 stycznia 1944 r.) `krajowa-rada-narodowa-1943`<br>1944: Powołanie Krajowej Rady Narodowej (31 grudnia 1943 – 1 stycznia 1944 r.) `krajowa-rada-narodowa-1944` | – |
| 1943: Wielki głód w Bengalu (1943–1944 r. (kulminacja w 1943 r.)) `glod-w-bengalu-1943`<br>1944: Wielki głód w Bengalu (1943–1944 r. (kulminacja śmiertelności w grudniu 1943 r.)) `glod-w-bengalu-1944` | – |
| 1944: Operacja Nordwind (31 grudnia 1944 – 25 stycznia 1945 r.) `operacja-nordwind-1944`<br>1945: Operacja „Nordwind” (31 grudnia 1944 – 25 stycznia 1945 r.) `operacja-nordwind-1945` | Punkty oddalone o 57 km. |
| 1944: Walki grudniowe w Atenach (Dekemvriana) (3 grudnia 1944 – 11 stycznia 1945 r.) `dekemvriana-1944`<br>1945: Walki w Atenach i Pireusie (Dekemvriana) (3 grudnia 1944 r. – 11 stycznia 1945 r. (porozumienie w Warkizie 12 II)) `walki-w-atenach-dekemvriana-1945` | – |
| 1944: Powołanie Rządu Tymczasowego Rzeczypospolitej Polskiej (31 grudnia 1944 r. (uznanie przez ZSRR 5 I 1945)) `rzad-tymczasowy-rp-1944`<br>1945: Powołanie Rządu Tymczasowego RP (31 grudnia 1944 r. (uznanie przez ZSRR ogłoszono 5 stycznia 1945 r.)) `utworzenie-rzadu-tymczasowego-rzeczypospolitej-polskiej-1945` | Wpis w pliku 1945 ma datę 31 grudnia 1944 r. |
| 1944: Głodowa zima w Holandii (jesień 1944 – maj 1945 r.) `glodowa-zima-w-holandii-1944`<br>1945: Głodowa zima w Holandii (Hongerwinter) (Jesień 1944 r. – maj 1945 r. (najostrzejsza faza od listopada 1944 r.)) `glodowa-zima-w-holandii-hongerwinter-1945` | – |
| 1944: Wielki głód w północnym Wietnamie (jesień 1944 r.–1945 r. (kulminacja w marcu i kwietniu 1945 r.)) `glod-w-wietnamie-1944`<br>1945: Wielki głód w Wietnamie (1944–1945 r. (kulminacja w marcu i kwietniu 1945 r.)) `wielki-glod-w-wietnamie-1945` | – |
| 1944: Operacja budapeszteńska i oblężenie Budapesztu (29 października 1944 – 13 lutego 1945 r. (okrążenie 26 XII 1944)) `oblezenie-budapesztu-1944`<br>1945: Oblężenie Budapesztu (26 grudnia 1944 – 13 lutego 1945 r.) `oblezenie-budapesztu-1945` | Różny początek: 29 października i 26 grudnia 1944 r. (cała operacja i samo oblężenie). |
| 1965: Przewrót wojskowy Jean-Bédela Bokassy w Republice Środkowoafrykańskiej (31 grudnia 1965 r. – 1 stycznia 1966 r.) `przewrot-wojskowy-jean-bedela-bokassy-w-republice-srodkowoafrykanskiej-1965`<br>1966: Przewrót wojskowy Jean-Bédela Bokassy (31 grudnia 1965 r. – 1 stycznia 1966 r.) `bokassa-1966` | – |
| 1976: Proklamowanie tzw. niepodległości Transkei (26 października 1976 r.) `transkei-1976`<br>1976: Deklaracja niepodległości bantustanu Transkei (26 października 1976 r.) `deklaracja-niepodleglosci-bantustanu-transkei-1976` | **Dwa razy w tym samym roku, data i punkt identyczne.** |
| 1978: Ofensywa wietnamska i upadek rządów Czerwonych Khmerów w Phnom Penh – Rejon Svay Rieng (23–25 grudnia 1978 r. (sporna data rozpoczęcia) – 7 stycznia 1979 r.) `wietnam-kampucza-1978`<br>1979: Zdobycie Phnom Penh i upadek rządów Czerwonych Khmerów w stolicy (7 stycznia 1979 r.) `phnom-penh-1979` | Częściowo. |
| 1954: Pierwszy kryzys w Cieśninie Tajwańskiej – Jinmen (3 września 1954 r. – 1 maja 1955 r.) `pierwszy-kryzys-w-ciesninie-tajwanskiej-jinmen-1954`<br>1955: Zdobycie wysp Yijiangshan i zaostrzenie kryzysu w Cieśninie Tajwańskiej – Yijiangshan (18 stycznia 1955 r. – 3 marca 1955 r.) `zdobycie-wysp-yijiangshan-i-zaostrzenie-kryzysu-w-ciesninie-tajwanskiej-1955` | Częściowo. |
| 2010: Rewolucja tunezyjska i obalenie rządów Zina al-Abidina Ben Alego – Sidi Bouzid (17 grudnia 2010 r. – 14 stycznia 2011 r.) `rewolucja-tunezyjska-i-obalenie-rzadow-zina-al-abidina-ben-alego-2010`<br>2011: Upadek rządów Zina al-Abidina Ben Alego w Tunezji (14 stycznia 2011 r. – 15 stycznia 2011 r.) `upadek-rzadow-zina-al-abidina-ben-alego-w-tunezji-2011` | Częściowo. |

## 4. Daty

**Wpis w pliku innego roku:** Powołanie Rządu Tymczasowego RP `utworzenie-rzadu-tymczasowego-rzeczypospolitej-polskiej-1945` – 31 grudnia 1944 r. (uznanie przez ZSRR ogłoszono 5 stycznia 1945 r.) → plik 1945.

**Koniec po 2019 r.** (początek mieści się w zakresie):

- 2017: Kryzys dyplomatyczny wokół Kataru – 5 czerwca 2017 r. – 5 stycznia 2021 r. `kryzys-dyplomatyczny-wokol-kataru-2017`
- 2018: Epidemia eboli we wschodniej Demokratycznej Republice Konga – 1 sierpnia 2018 r. – 25 czerwca 2020 r. (okres oficjalnie ogłoszonego ogniska) `epidemia-eboli-we-wschodniej-demokratycznej-republice-konga-2018`
- 2019: Masowe protesty Hirak w Algierii i ustąpienie Abdelaziza Boutefliki – 22 lutego 2019 r. – marzec 2020 r. (pierwsza ogólnokrajowa fala protestów) `masowe-protesty-hirak-w-algierii-i-ustapienie-abdelaziza-boutefliki-2019`

**Początek w roku wcześniejszym niż plik, ale zakres obejmuje rok pliku:** 54 wpisów. To nie jest błąd.

**Daty z dopiskiem o niepewności** (dobre do sprawdzenia w pierwszej kolejności):

- 1944: Domniemany opór Romów i Sinti w Birkenau – 16 maja 1944 r. (data tradycyjna, przebieg niepewny); likwidacja obozu 2–3 sierpnia 1944 r. `opor-romow-w-birkenau-1944`
- 1971: Powstanie Janatha Vimukthi Peramuna na Cejlonie – 5 kwietnia 1971 r. – czerwiec 1971 r. [niepewne: koniec walk] `jvp-1971`
- 1978: Ofensywa wietnamska i upadek rządów Czerwonych Khmerów w Phnom Penh – Rejon Svay Rieng – 23–25 grudnia 1978 r. (sporna data rozpoczęcia) – 7 stycznia 1979 r. `wietnam-kampucza-1978`
- 1978: Ofensywa wietnamska i upadek rządów Czerwonych Khmerów w Phnom Penh – Phnom Penh – 23–25 grudnia 1978 r. (sporna data rozpoczęcia) – 7 stycznia 1979 r. `wietnam-kampucza-2-1978`
- 1981: Operacja Protea wojsk RPA w Angoli – 23 sierpnia – 4 września 1981 r. [niepewne] `operacja-protea-wojsk-rpa-w-angoli-1981`
- 1901: Zajęcie Chan Santa Cruz przez armię meksykańską – 3 maja 1901 r. – 4 maja 1901 r. [niepewne] `zajecie-chan-santa-cruz-przez-armie-meksykanska-1901`
- 1901: Sukcesja Habibullaha Chana w Afganistanie – początek października 1901 r. [niepewne] `sukcesja-habibullaha-chana-w-afganistanie-1901`
- 1902: Objęcie urzędu premiera Wielkiej Brytanii przez Arthura Balfoura – 11 lipca 1902 r. – 12 lipca 1902 r. [niepewne] `objecie-urzedu-premiera-wielkiej-brytanii-przez-arthura-balfoura-1902`
- 1902: Wprowadzenie do obiegu filmu Podróż na Księżyc Georges’a Mélièsa – 1 września 1902 r. [niepewne] `wprowadzenie-do-obiegu-filmu-podroz-na-ksiezyc-georges-a-meliesa-1902`
- 1902: Powstanie Górnodżumajskie – jesień 1902 r. [niepewne] `powstanie-gornodzumajskie-1902`
- 1903: Próba lotu napędzanego Richarda Pearse’a – 31 marca 1903 r. [niepewne] `proba-lotu-napedzanego-richarda-pearse-a-1903`
- 1904: Bitwa pod Jidballi – 10 stycznia 1904 r. – 11 stycznia 1904 r. [niepewne] `bitwa-pod-jidballi-1904`
- 1905: Bitwa pod Mukdenem – 19 lutego 1905 r. – 10 marca 1905 r. [niepewne] `bitwa-pod-mukdenem-1905`
- 1905: Fala przemocy ormiańsko-muzułmańskiej na Kaukazie Południowym – Baku – luty 1905 r. – 1906 r. [niepewne] `fala-przemocy-ormiansko-muzulmanskiej-na-kaukazie-poludniowym-1905`
- 1905: Fala przemocy ormiańsko-muzułmańskiej na Kaukazie Południowym – Szusza – luty 1905 r. – 1906 r. [niepewne] `fala-przemocy-ormiansko-muzulmanskiej-na-kaukazie-poludniowym-2-1905`
- 1908: Odkrycie diamentów w pobliżu Lüderitz – Kwiecień 1908 r. [niepewne] `odkrycie-diamentow-w-poblizu-luderitz-1908`
- 1909: Rewizja konstytucji osmańskiej – Sierpień 1909 r. (dokładny dzień niepewny) `rewizja-konstytucji-osmanskiej-1909`
- 1916: Nieudana próba powstania cesarza Duy Tâna przeciw Francji – 3–4 maja 1916 r. (planowana próba powstania; dokładna data zatrzymania niepewna) `nieudana-proba-powstania-cesarza-duy-tana-przeciw-francji-1916`
- 1916: Ofensywa Brusiłowa – Łuck – 4 czerwca 1916 r. – sierpień–wrzesień 1916 r. [rozbieżna data końcowa] `ofensywa-brusilowa-1916`
- 1916: Ofensywa Brusiłowa – Czerniowce – 4 czerwca 1916 r. – sierpień–wrzesień 1916 r. [rozbieżna data końcowa] `ofensywa-brusilowa-2-1916`
- 1916: Zajęcie Erzincanu przez armię rosyjską – 25 lipca 1916 r. [rozbieżność dotycząca kalendarza w literaturze] `zajecie-erzincanu-przez-armie-rosyjska-1916`
- 1916: Otwarcie pierwszego sklepu Piggly Wiggly – 6 lub 11 września 1916 r. [rozbieżna data otwarcia] `otwarcie-pierwszego-sklepu-piggly-wiggly-1916`
- 1916: Obalenie Lij Iyasu w Etiopii – 26–27 września 1916 r. [niepewna data dzienna] `obalenie-lij-iyasu-w-etiopii-1916`
- 1917: Przymusowa ewakuacja ludności Jafy i Tel Awiwu – Jafa – Koniec marca – kwiecień 1917 r. [niepewne: daty poszczególnych etapów] `przymusowa-ewakuacja-ludnosci-jafy-i-tel-awiwu-1917`
- 1917: Przymusowa ewakuacja ludności Jafy i Tel Awiwu – Tel Awiw – Koniec marca – kwiecień 1917 r. [niepewne: daty poszczególnych etapów] `przymusowa-ewakuacja-ludnosci-jafy-i-tel-awiwu-2-1917`
- 1917: Internowanie Annie Besant i współpracowników ruchu Home Rule – Połowa czerwca – wrzesień 1917 r. [niepewne: daty doręczenia i uchylenia nakazów] `internowanie-annie-besant-i-wspolpracownikow-ruchu-home-rule-1917`
- 1917: Ofensywa Kiereńskiego – 1 lipca 1917 r. – druga połowa lipca 1917 r. [niepewne] `ofensywa-kierenskiego-1917`
- 1917: Wielki strajk w Australii – Sydney – 2 sierpnia – 8 września 1917 r. (główna faza kolejowa; część branż do 22 października [niepewne]) `wielki-strajk-w-australii-1917`
- 1917: Wielki strajk w Australii – Melbourne – 2 sierpnia – 8 września 1917 r. (główna faza kolejowa; część branż do 22 października [niepewne]) `wielki-strajk-w-australii-2-1917`
- 1917: Jedenasta bitwa nad Isonzo – 18 sierpnia – 12 września 1917 r. [niepewne: granice chronologiczne] `jedenasta-bitwa-nad-isonzo-1917`
- 1917: Sprawa gen. Ławra Korniłowa – 7–13 września 1917 r. [niepewne: zakres kryzysu] `sprawa-gen-lawra-kornilowa-1917`
- 1927: Usunięcie Trockiego i Zinowjewa z partii komunistycznej – 12–14 listopada 1927 r. [niepewne] `usuniecie-trockiego-i-zinowjewa-z-partii-komunistycznej-1927`
- 1931: Inauguracja Nowego Delhi jako stolicy Indii Brytyjskich – luty 1931 r. (program uroczystości na 10–11 lutego; daty oficjalnego otwarcia rozbieżne: 11, 13 lub 15 lutego) `inauguracja-nowego-delhi-jako-stolicy-indii-brytyjskich-1931`

## 5. Puste i ubogie pola

**Bardzo krótkie opisy:**

- 1985: Walki o pas Agacher `walki-o-pas-agacher-1985` – 76 znaków: W spornym pasie doszło do starć. Sprawa granicy była rozpatrywana przez MTS.
- 1986: Orzeczenie MTS w sprawie granicy Burkina Faso i Mali `orzeczenie-mts-w-sprawie-granicy-burkina-faso-i-mali-1986` – 52 znaków: Izba MTS ustaliła przebieg spornego odcinka granicy.
- 1989: Wybory do konstytuanty Namibii `wybory-do-konstytuanty-namibii-1989` – 96 znaków: Wybory pod nadzorem UNTAG wyłoniły zgromadzenie przygotowujące konstytucję niepodległej Namibii.
- 1990: Traktat potwierdzający granicę polsko-niemiecką `traktat-potwierdzajacy-granice-polsko-niemiecka-1990` – 80 znaków: Polska i zjednoczone Niemcy podpisały traktat potwierdzający istniejącą granicę.
- 1990: Estonia ogłasza okres przejściowy do niepodległości `estonia-oglasza-okres-przejsciowy-do-niepodleglosci-1990` – 74 znaków: Rada Najwyższa określiła okres przejściowy do przywrócenia niepodległości.

**Brak `miejsceRegion`** – 1435 wpisów, liczba w latach: 1939 (74), 1940 (121), 1941 (135), 1942 (309), 1943 (234), 1944 (286), 1945 (259), 1965 (1), 1966 (1), 1969 (1), 1970 (2), 1971 (1), 1974 (1), 1976 (1), 1982 (1), 1985 (1), 1986 (1), 1989 (2), 1990 (4).

**Ukryty znak dzielenia wyrazu:** 1943: Operacja izium­sko-barwinkowska nad Dońcem `ofensywy-nad-miusem-i-doncem-doniec-1943` (pole `nazwa`).

## 6. Pole `panstwa` bez kraju, w którym leży punkt

Pole zwykle wymienia uczestników, więc brak kraju nie musi być błędem (np. bitwa o Monte Cassino bez Włoch). Jeśli jednak `panstwa` ma służyć do wyszukiwania po kraju, tych 183 wpisów nie da się znaleźć pod krajem, w którym się wydarzyły.

| Rok | Wpis | Punkt leży w | `panstwa` |
|---|---|---|---|
| 1940 | Przeniesienie Brygady Strzelców Karpackich do Palestyny | Palestyna / Izrael | Polska; Wielka Brytania; Francja; Rumunia |
| 1940 | Operacja Menace: walki o Dakar | Senegal | Wielka Brytania; Francja |
| 1940 | Manifest z Brazzaville i Rada Obrony Imperium | Republika Konga | Francja |
| 1940 | Zdobycie Libreville i podporządkowanie Gabonu Wolnej Francji | Gabon | Francja |
| 1940 | Drugi arbitraż wiedeński w sprawie północnego Siedmiogrodu | Austria | Niemcy; Włochy; Węgry; Rumunia; Bułgaria |
| 1940 | Początek nalotów na Maltę | Malta | Wielka Brytania; Włochy |
| 1940 | Włoskie zajęcie Kassali | Sudan | Wielka Brytania; Włochy; Egipt |
| 1940 | Bitwa pod Tug Argan | British Somaliland (Somaliland Republic) / Somalia | Wielka Brytania; Włochy |
| 1940 | Hiszpańska okupacja międzynarodowej strefy Tangeru | Spanish Morocco / Maroko | Francja; Hiszpania |
| 1940 | Czasowe zamknięcie Drogi Birmańskiej dla transportów strategicznych | Birma | Wielka Brytania; Japonia; Chiny |
| 1940 | Francusko-japońskie porozumienie wojskowe w Hanoi | Wietnam | Francja; Japonia; Chiny; Stany Zjednoczone |
| 1940 | Walki o Lạng Sơn | Wietnam | Francja; Japonia |
| 1940 | Japoński desant w rejonie Hajfongu | Wietnam | Francja; Japonia |
| 1940 | Wojna francusko-tajlandzka | Kambodża | Francja; Japonia; Tajlandia |
| 1940 | Rezolucja lahorska Ogólnoindyjskiej Ligi Muzułmańskiej | Indie / Pakistan | Wielka Brytania |
| 1940 | Zabójstwo Lwa Trockiego w Meksyku | Meksyk | ZSRR |
| 1940 | Niemiecki plan deportacji Żydów na Madagaskar | Madagaskar | Niemcy; Wielka Brytania; Francja |
| 1940 | Oferta sierpniowa brytyjskich władz kolonialnych w Indiach | Indie | Wielka Brytania |
| 1940 | Przejście kolonii Afryki Środkowej na stronę Wolnej Francji | Czad | Francja; Włochy |
| 1940 | Katastrofa statku Patria w Hajfie | Palestyna / Izrael | Wielka Brytania; Francja |
| 1944 | Desant pod Saidorem (operacja „Michaelmas”) | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Stany Zjednoczone; Japonia; Australia |
| 1944 | Pierwsza bitwa o Monte Cassino | Włochy | Stany Zjednoczone; Wielka Brytania; Francja; Niemcy |
| 1944 | Operacja „Brewer” na Wyspach Admiralicji | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Stany Zjednoczone; Japonia; Australia |
| 1944 | Trzecia bitwa o Monte Cassino | Włochy | Nowa Zelandia; Indie; Wielka Brytania; Niemcy |
| 1944 | Operacja „Reckless”: desant pod Hollandią | Indonezja | Stany Zjednoczone; Japonia; Australia; Holandia |
| 1944 | Operacja „Persecution”: desant pod Aitape | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Stany Zjednoczone; Japonia; Australia; Holandia |
| 1944 | Operacja „Diadem” | Włochy | Wielka Brytania; Stany Zjednoczone; Francja; Polska; Kanada; Niemcy |
| 1944 | Walki II Korpusu Polskiego o Monte Cassino i Piedimonte | Włochy | Polska; Niemcy; Wielka Brytania |
| 1944 | Bitwa o Biak | Indonezja | Stany Zjednoczone; Japonia; Holandia |
| 1944 | Utworzenie Rządu Tymczasowego Republiki Francuskiej | Algieria | Francja |
| 1944 | Operacja „Brassard”: zdobycie Elby | Włochy | Francja; Wielka Brytania; Niemcy |
| 1944 | Zdobycie Cherbourga | Francja | Stany Zjednoczone; Wielka Brytania; Niemcy |
| 1944 | Wielki sztorm i zniszczenie portu Mulberry A | Francja | Stany Zjednoczone; Wielka Brytania; Niemcy |
| 1944 | Ofensywa na Linię Gotycką: Rimini | Włochy | Wielka Brytania; Kanada; Polska; Stany Zjednoczone; Niemcy |
| 1944 | Ofensywa na Linię Gotycką: Il Giogo | Włochy | Wielka Brytania; Kanada; Polska; Stany Zjednoczone; Niemcy |
| 1944 | Desant na Morotai (Interlude) | Indonezja | Stany Zjednoczone; Australia; Japonia; Holandia |
| 1944 | Porozumienie w Casercie | Włochy | Grecja; Wielka Brytania |
| 1944 | Bitwa powietrzna nad Formozą | Tajwan | Stany Zjednoczone; Japonia |
| 1944 | Konferencja w Brazzaville | Republika Konga | Francja |
| 1944 | Zatonięcie transportowca Jun’yō Maru | Indonezja | Japonia; Wielka Brytania; Holandia; Australia |
| 1964 | Rewolucja na Zanzibarze i obalenie sułtanatu | Tanganika | Zanzibar |
| 1968 | Pandemia grypy A(H3N2) | Chiny | Wielka Brytania |
| 1976 | Zakończenie obecności Hiszpanii w Saharze Zachodniej i proklamowanie Saharyjskiej Arabskiej Republiki Demokratycznej | Maroko | Sahara Hiszpańska |
| 1996 | Pierwsze wybory prezydenckie i parlamentarne Autonomii Palestyńskiej | Izrael | Palestyna |
| 1941 | Bitwa o Bardię | Libia | Wielka Brytania; Australia; Włochy; Niemcy; Grecja |
| 1941 | Zdobycie Tobruku w operacji „Compass” | Libia | Wielka Brytania; Australia; Włochy; Niemcy; Grecja |
| 1941 | Bitwa pod Beda Fomm | Libia | Wielka Brytania; Australia; Włochy; Niemcy; Grecja |
| 1941 | Przybycie Rommla do Trypolisu i rozpoczęcie operacji „Sonnenblume” | Libia | Niemcy; Włochy; Wielka Brytania |
| 1941 | Przystąpienie Bułgarii do paktu trzech | Austria | Bułgaria; Niemcy; Włochy; Japonia; Grecja; Jugosławia |
| 1941 | Zdobycie Damaszku w operacji „Exporter” | Syria | Francja; Wielka Brytania; Australia; Niemcy |
| 1941 | Rozejm w Saint-Jean-d’Acre (Akce) | Palestyna / Izrael | Francja; Wielka Brytania; Australia; Niemcy |
| 1941 | Rozmieszczenie wojsk japońskich w południowych Indochinach | Wietnam | Japonia; Francja; Stany Zjednoczone; Wielka Brytania; Holandia |
| 1941 | Śmierć Rabindranatha Tagorego | Indie | Wielka Brytania |
| 1941 | Udział Samodzielnej Brygady Strzelców Karpackich w obronie Tobruku | Libia | Polska; Wielka Brytania; Australia; Niemcy; Włochy; Czechosłowacja |
| 1941 | Operacja „Crusader” | Libia | Wielka Brytania; Niemcy; Włochy; Polska; Australia; Nowa Zelandia |
| 1941 | Kapitulacja Hongkongu | Chiny | Japonia; Wielka Brytania; Stany Zjednoczone; Tajlandia; Kanada |
| 1941 | Bitwa pod Keren | Erytrea | Wielka Brytania; Włochy |
| 1941 | Oblężenie Tobruku | Libia | Wielka Brytania; Australia; Polska; Niemcy; Włochy; Czechosłowacja |
| 1941 | Zdobycie Kufry przez Wolną Francję | Libia | Francja; Włochy |
| 1941 | Japoński nalot na lotniska Clark i Iba | Filipiny | Japonia; Stany Zjednoczone |
| 1945 | Kampania aliancka na Borneo | Indonezja | Australia; Japonia; Stany Zjednoczone |
| 1945 | Operacja bratysławsko-brneńska: zdobycie Bratysławy | Czechosłowacja / Slovakia | ZSRR; Niemcy; Słowacja |
| 1945 | Masakry w Sétif, Guelmie i Kherracie | Algieria | Francja |
| 1945 | Deklaracja poczdamska wobec Japonii | Niemcy | Stany Zjednoczone; Wielka Brytania; Chiny; Japonia |
| 1945 | Kapitulacja wojsk japońskich w Azji Południowo-Wschodniej | Straits Settlements / Singapur | Wielka Brytania; Japonia |
| 1945 | Kapitulacja wojsk japońskich na Tajwanie | Tajwan | Chiny; Japonia |
| 1945 | Pogrom Żydów w Trypolisie i Trypolitanii | Libia | Wielka Brytania |
| 1945 | Nagroda Nobla za odkrycie penicyliny i jej zastosowanie lecznicze | Szwecja | Wielka Brytania |
| 1953 | Wejście w życie konstytucji Federacji Rodezji i Niasy | Zimbabwe | Federacja Rodezji i Niasy; Wielka Brytania |
| 2013 | Referendum w sprawie statusu Falklandów (Malwinów) | Falkland Islands | Argentyna; Wielka Brytania |
| 1902 | Zniszczenie Saint-Pierre przez erupcję Montagne Pelée | Martinique | Francja |
| 1942 | Oblężenie Malty | Malta | Wielka Brytania; Niemcy; Włochy |
| 1942 | Kampania malajska | Federated Malay States / Malaje | Japonia; Wielka Brytania; Australia; Indie |
| 1942 | Kapitulacja garnizonów Osi w Bardii i na przełęczy Halfaya – Bardia | Libia | Wielka Brytania; Niemcy; Włochy |
| 1942 | Kapitulacja garnizonów Osi w Bardii i na przełęczy Halfaya – przełęcz Halfaya | Egipt | Wielka Brytania; Niemcy; Włochy |
| 1942 | Bitwa nad rzeką Slim i zajęcie Kuala Lumpur – rzeka Slim | Federated Malay States / Malaje | Japonia; Wielka Brytania; Indie |
| 1942 | Bitwa nad rzeką Slim i zajęcie Kuala Lumpur – Kuala Lumpur | Federated Malay States / Malaje | Japonia; Wielka Brytania; Indie |
| 1942 | Japoński atak na Holenderskie Indie Wschodnie: Tarakan i Manado – Tarakan | Indonezja | Japonia; Holandia |
| 1942 | Utworzenie dowództwa ABDA | Indonezja | Stany Zjednoczone; Wielka Brytania; Holandia; Australia |
| 1942 | Japońska ofensywa w południowej Birmie: Tavoy i Moulmein – Tavoy | Birma | Japonia; Wielka Brytania; Indie |
| 1942 | Kontrofensywa Rommla w Cyrenajce | Libia | Niemcy; Włochy; Wielka Brytania |
| 1942 | Japończycy zajmują Rabaul i Kavieng; desant w Balikpapanie – Rabaul | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Japonia; Australia; Holandia |
| 1942 | Bitwa o Ambon | Indonezja | Japonia; Holandia; Australia |
| 1942 | Bitwa o Singapur i kapitulacja twierdzy | Straits Settlements / Singapur | Japonia; Wielka Brytania; Australia; Indie |
| 1942 | Japoński desant na Sumatrze: Palembang i masakra na wyspie Bangka – Palembang | Indonezja | Japonia; Holandia; Wielka Brytania; Australia |
| 1942 | Japoński desant na Sumatrze: Palembang i masakra na wyspie Bangka – wyspa Bangka | Indonezja | Japonia; Holandia; Wielka Brytania; Australia |
| 1942 | Przekazanie indyjskich jeńców i zaczątki Indyjskiej Armii Narodowej | Straits Settlements / Singapur | Japonia; Indie; Wielka Brytania |
| 1942 | Masakra Sook Ching | Straits Settlements / Singapur | Japonia; Wielka Brytania; Chiny |
| 1942 | Japońska inwazja na Bali i bitwa w Cieśninie Badung | Indonezja | Japonia; Holandia; Stany Zjednoczone |
| 1942 | Bitwa o Timor – Dili | Timor Wschodni | Japonia; Australia; Holandia; Portugalia |
| 1942 | Bitwa o Timor – Kupang | Indonezja | Japonia; Australia; Holandia; Portugalia |
| 1942 | Deklaracja lutowa rządu RP na uchodźstwie | Wielka Brytania | Polska |
| 1942 | Inwazja na Jawę i kapitulacja Holenderskich Indii Wschodnich | Indonezja | Japonia; Holandia; Stany Zjednoczone; Wielka Brytania; Australia |
| 1942 | Upadek Rangunu | Birma | Japonia; Wielka Brytania |
| 1942 | Desant japoński w Lae i Salamaua – Lae | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Japonia; Australia |
| 1942 | Desant japoński w Lae i Salamaua – Salamaua | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Japonia; Australia |
| 1942 | Bitwa pod Toungoo i wejście chińskich wojsk do Birmy | Birma | Japonia; Chiny; Wielka Brytania |
| 1942 | Rajd floty japońskiej na Ocean Indyjski – ataki na Kolombo i Trincomalee (Kolombo) | Cejlon | Japonia; Wielka Brytania |
| 1942 | Rajd floty japońskiej na Ocean Indyjski – ataki na Kolombo i Trincomalee (Trincomalee) | Cejlon | Japonia; Wielka Brytania |
| 1942 | Bitwa o pola naftowe pod Yenangyaung | Birma | Japonia; Wielka Brytania; Chiny |
| 1942 | Upadek Lashio i przecięcie drogi birmańskiej | Birma | Japonia; Chiny; Wielka Brytania |
| 1942 | Kampania madagaskarska (operacje „Ironclad” i „Stream Line Jane”) – Diego Suarez | Madagaskar | Wielka Brytania; Francja |
| 1942 | Kampania madagaskarska (operacje „Ironclad” i „Stream Line Jane”) – Antananarywa | Madagaskar | Wielka Brytania; Francja |
| 1942 | Bitwa pod Gazalą i obrona Bir Hakeim – Gazala | Libia | Wielka Brytania; Francja; Niemcy; Włochy |
| 1942 | Bitwa pod Gazalą i obrona Bir Hakeim – Bir Hakeim | Libia | Wielka Brytania; Francja; Niemcy; Włochy |
| 1942 | Kapitulacja Tobruku | Libia | Wielka Brytania; Niemcy; Włochy |
| 1942 | Bitwa pod Marsa Matruh i odwrót 8 Armii do El Alamein | Egipt | Niemcy; Włochy; Wielka Brytania |
| 1942 | Pierwsza bitwa pod El Alamein | Egipt | Wielka Brytania; Australia; Nowa Zelandia; Indie; Niemcy; Włochy |
| 1942 | Kampania na szlaku Kokoda | Papua / Papua i Nowa Gwinea | Japonia; Australia |
| 1942 | Kampania na Guadalcanalu | Wyspy Salomona | Stany Zjednoczone; Japonia; Australia; Nowa Zelandia |
| 1942 | Zmiany w brytyjskim dowództwie na Bliskim Wschodzie – Montgomery dowódcą 8. Armii | Egipt | Wielka Brytania |
| 1942 | Bitwa pod Alam el Halfa | Egipt | Niemcy; Włochy; Wielka Brytania; Nowa Zelandia |
| 1942 | Bitwa o grzbiet Edsona (Krwawy Grzbiet) | Wyspy Salomona | Japonia; Stany Zjednoczone |
| 1942 | Kurt Zeitzler zastępuje Franza Haldera na stanowisku szefa Sztabu Generalnego | ZSRR / Ukraina | Niemcy |
| 1942 | Rozkaz o komandosach | ZSRR / Ukraina | Niemcy; Wielka Brytania |
| 1942 | Tajne spotkanie w Cherchell przed operacją „Torch” | Algieria | Stany Zjednoczone; Francja; Wielka Brytania |
| 1942 | Druga bitwa pod El Alamein | Egipt | Wielka Brytania; Australia; Nowa Zelandia; Indie; Francja; Grecja; Niemcy; Włochy |
| 1942 | Operacja „Torch” – lądowanie aliantów we francuskiej Afryce Północnej (Casablanca) | Maroko | Stany Zjednoczone; Wielka Brytania; Francja |
| 1942 | Operacja „Torch” – lądowanie aliantów we francuskiej Afryce Północnej (Oran) | Algieria | Stany Zjednoczone; Wielka Brytania; Francja |
| 1942 | Operacja „Torch” – lądowanie aliantów we francuskiej Afryce Północnej (Algier) | Algieria | Stany Zjednoczone; Wielka Brytania; Francja |
| 1942 | Początek kampanii tunezyjskiej | Tunezja | Niemcy; Włochy; Wielka Brytania; Stany Zjednoczone; Francja |
| 1942 | Bitwa o Bunę i Gonę – Buna | Papua / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1942 | Bitwa o Bunę i Gonę – Gona | Papua / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1942 | Bitwa pod El Agheila | Libia | Wielka Brytania; Nowa Zelandia; Niemcy; Włochy |
| 1942 | Zabójstwo admirała Darlana | Algieria | Francja; Stany Zjednoczone; Wielka Brytania |
| 1942 | Masakra rannych jeńców w Parit Sulong | Unfederated Malay States / Malaje | Japonia; Australia; Indie |
| 1942 | Masakra w szpitalu wojskowym Alexandra w Singapurze | Straits Settlements / Singapur | Japonia; Wielka Brytania |
| 1942 | Bitwa pod Muar | Unfederated Malay States / Malaje | Japonia; Wielka Brytania; Australia; Indie |
| 1942 | Zajęcie Mandalaj przez Japończyków | Birma | Japonia; Wielka Brytania; Chiny |
| 1942 | Zajęcie Myitkyiny przez Japończyków | Birma | Japonia; Wielka Brytania; Chiny |
| 1942 | Bitwa pod Tebourbą | Tunezja | Niemcy; Wielka Brytania; Stany Zjednoczone |
| 1942 | Bitwa o Longstop Hill | Tunezja | Wielka Brytania; Stany Zjednoczone; Niemcy |
| 1942 | Francuska Afryka Zachodnia przechodzi na stronę aliantów | Senegal | Francja; Stany Zjednoczone; Wielka Brytania |
| 1942 | Somali Francuskie przechodzi do Wolnej Francji | Dżibuti | Francja; Wielka Brytania |
| 1946 | Przekształcenie czterech kolonii francuskich w departamenty zamorskie – Gujana Francuska | Gujana Francuska | Francja |
| 1946 | Przekształcenie czterech kolonii francuskich w departamenty zamorskie – Reunion | Reunion | Francja |
| 1946 | Zniesienie pracy przymusowej w koloniach francuskich – Afryka Zachodnia | Senegal | Francja |
| 1946 | Zniesienie pracy przymusowej w koloniach francuskich – Afryka Równikowa | Republika Konga | Francja |
| 1982 | Zakończenie wojny o Falklandy | Falkland Islands | Wielka Brytania; Argentyna |
| 1982 | Wojna o Falklandy (Malwiny) – Falklandy (okolice Stanley) | Falkland Islands | Wielka Brytania; Argentyna |
| 2006 | Wybory do Palestyńskiej Rady Legislacyjnej | Izrael | Palestyna |
| 1939 | Bitwa u ujścia La Platy | Urugwaj | Niemcy; Wielka Brytania |
| 1939 | Biała Księga MacDonalda w sprawie Palestyny | Palestyna / Izrael | Wielka Brytania |
| 1943 | Budowa Kolei Birmańskiej: Thanbyuzayat | Birma | Japonia; Tajlandia; Wielka Brytania; Australia; Holandia; Stany Zjednoczone |
| 1943 | Kampania na Guadalcanalu | Wyspy Salomona | Stany Zjednoczone; Japonia; Australia; Nowa Zelandia |
| 1943 | Bitwa o Buna, Gona i Sananandę | Papua / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1943 | Kampania tunezyjska: zdobycie Tunisu i Bizerty | Tunezja | Wielka Brytania; Stany Zjednoczone; Francja; Niemcy; Włochy |
| 1943 | Kampania tunezyjska: kapitulacja wojsk Osi i półwysep Cap Bon | Tunezja | Wielka Brytania; Stany Zjednoczone; Francja; Niemcy; Włochy |
| 1943 | Pierwsza kampania w Arakanie | Birma | Wielka Brytania; Indie; Japonia |
| 1943 | Konferencja w Casablance | Maroko | Stany Zjednoczone; Wielka Brytania; Francja |
| 1943 | Zajęcie Trypolisu przez brytyjską 8. Armię | Libia | Wielka Brytania; Włochy; Niemcy |
| 1943 | Bitwa o Wau | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Australia; Japonia |
| 1943 | Operacja „Longcloth” – pierwsza wyprawa Czindytów | Birma | Wielka Brytania; Indie; Japonia |
| 1943 | Bitwa o przełęcz Kasserine i ofensywa Osi w środkowej Tunezji | Tunezja | Stany Zjednoczone; Wielka Brytania; Francja; Niemcy; Włochy |
| 1943 | Zajęcie Wysp Russella – operacja „Cleanslate” | Wyspy Salomona | Stany Zjednoczone; Japonia |
| 1943 | Uchwała rządu RP w sprawie granicy wschodniej | Wielka Brytania | Polska |
| 1943 | Bitwa pod Medenine | Tunezja | Wielka Brytania; Niemcy; Włochy |
| 1943 | Nieudany zamach na Hitlera w związku z wizytą w Smoleńsku | ZSRR | Niemcy |
| 1943 | Zajęcie Gafsy i bitwa pod El Guettar | Tunezja | Stany Zjednoczone; Niemcy; Włochy |
| 1943 | Przełamanie linii Mareth | Tunezja | Wielka Brytania; Nowa Zelandia; Francja; Niemcy; Włochy |
| 1943 | Przełamanie pozycji nad wadi Akarit – operacja „Scipio” | Tunezja | Wielka Brytania; Indie; Niemcy; Włochy |
| 1943 | Operacja „I-Gō” – nalot na zatokę Oro | Papua / Papua i Nowa Gwinea | Japonia; Stany Zjednoczone; Australia |
| 1943 | Operacja „I-Gō” – nalot na Port Moresby | Papua / Papua i Nowa Gwinea | Japonia; Stany Zjednoczone; Australia |
| 1943 | Śmierć admirała Isoroku Yamamoto | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Stany Zjednoczone; Japonia |
| 1943 | Ostatnia ofensywa aliancka w Tunezji – „Vulcan” i „Strike” | Tunezja | Wielka Brytania; Stany Zjednoczone; Niemcy |
| 1943 | Utworzenie Francuskiego Komitetu Wyzwolenia Narodowego | Algieria | Francja |
| 1943 | Bitwa w zatoce Kula | Wyspy Salomona | Stany Zjednoczone; Nowa Zelandia; Japonia |
| 1943 | Utworzenie 2. Korpusu Polskiego | Irak | Polska; Wielka Brytania |
| 1943 | Lądowanie na Vella Lavella | Wyspy Salomona | Stany Zjednoczone; Nowa Zelandia; Japonia |
| 1943 | Desant morski pod Lae | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1943 | Desant powietrznodesantowy w Nadzab | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1943 | Zdobycie Salamaua | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Australia; Stany Zjednoczone; Japonia |
| 1943 | Operacja „Avalanche” – desant pod Salerno | Włochy | Stany Zjednoczone; Wielka Brytania; Niemcy |
| 1943 | Utworzenie Tymczasowego Rządu Wolnych Indii (Azad Hind) | Straits Settlements / Singapur | Indie; Japonia; Wielka Brytania |
| 1943 | Kampania na Bougainville | New Guinea (German New Guinea) (Kaiser Wilhelmsland) / Papua i Nowa Gwinea | Stany Zjednoczone; Nowa Zelandia; Australia; Japonia |
| 1943 | Walki nad Sangro i o Ortonę | Włochy | Wielka Brytania; Stany Zjednoczone; Kanada; Nowa Zelandia; Indie; Niemcy |
| 1943 | Walki o Monte Camino i San Pietro Infine | Włochy | Wielka Brytania; Stany Zjednoczone; Kanada; Nowa Zelandia; Indie; Niemcy |
| 1943 | Konferencja kairska („Sextant”) | Egipt | Stany Zjednoczone; Wielka Brytania; Chiny |
| 1943 | Konferencja teherańska („Eureka”) | Iran | Stany Zjednoczone; Wielka Brytania; ZSRR |
| 1943 | Niemiecki nalot na port w Bari | Włochy | Niemcy; Wielka Brytania; Stany Zjednoczone |
| 1947 | Wyprawa tratwy Kon-Tiki – Atol Raroia | Polinezja Francuska | Peru; Norwegia; Francja |
| 1967 | Początek zamieszek w Hongkongu w 1967 roku | Chiny | Wielka Brytania |
| 1987 | Światowy krach giełdowy (Czarny Poniedziałek) – Hongkong | Chiny | Stany Zjednoczone; Wielka Brytania; Hongkong |

## 7. Jak sprawdzone są współrzędne i czego to nie obejmuje

- **6324** punktów leży blisko miejscowości wymienionej we wpisie (do 25 km od miejsca z nazwy lub `miejsceRegion`, a gdy to się nie udało, do 40 km od miejscowości z tekstu).
- **240** punktów leży na morzu lub na wyspach, których nie ma na mapie granic. Te na morzu przejrzałem na liście i nie widzę błędów.
- **1491** punktów nie udało się powiązać z miejscowością. Zgadza się kraj, a listę przejrzałem ręcznie, ale przesunięcie w granicach tego samego kraju mogło ujść uwadze.
- Pole `panstwa` bywa wyliczone ze współrzędnych, dlatego nie nadaje się do ich kontroli. Sprawdzałem więc, czy kraj punktu pada w tekście wpisu.
- Dokładność do kilku kilometrów nie była sprawdzana.
