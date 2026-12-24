# Wpływy, komputer i tryb kontynentu (24.12.2026)

Zamówione razem z trybem wyzwań i kampanii (POMYSLY-WYZWANIA.md). Praca bez stopów, zapis lokalny po każdej części, bez push.

## Decyzje użytkownika
- **Wpływy:** ok. połowę taniej i większy zysk; od danych poziomów wpływów na gospodarkę można kontrolować przepływ pieniądza w państwie, wykradać go i wywozić surowce.
- **Komputer:** ma rozbudowywać firmy, budować nowe obiekty, zbroić się i być wyzwaniem. Trudniej na każdym poziomie; bez dopłat na Łatwym i Średnim.
- **Balans:** nic nie może być całkiem nieopłacalne.
- **Tryb kontynentu:** Europa, Afryka, Ameryki razem, Azja z Australią; wszystkie lata (1914, 1936, 1945, 1962, 2026); wybór dowolnego państwa kontynentu, gra 8–12 (komputer prowadzi 7–11), reszta neutralna; inne kontynenty wyszarzone, tylko rynek światowy; drogi do zwycięstwa w skali kontynentu, bez dróg światowych; równe siły, różne małe bonusy; kolonie grywalne, gdy za mało niepodległych państw; dopasować kopalnie, zapasy i wpływy; nie ma mocarstw.
- **Na końcu:** testy także starych trybów, poprawki błędów, plik „zmiany 24.12.pdf” (pełny opis z obrazkami, też paczka z drugiego czatu).

## Kolejność
1. Wpływy – koszty, zysk, kontrola gospodarki. 2. Komputer. 3. Przegląd opłacalności. 4. Tryb kontynentu. 5. Wyzwania i kampanie (8 partii). 6. Testy, balans, PDF.

## Decyzje Claude (do oceny)

### Wpływy
- Działania o ok. 45% tańsze, 4 na turę zamiast 3 (najwyżej 7); cena rośnie wolniej niż dochód, więc bogatego gracza też stać.
- Kontrola gospodarki w trzech poziomach: od 25% „Udziały” (do 10% podatków), od 50% „Kontrola handlu” (do 20% podatków i 50% surowców), od 75% „Kontrola gospodarki” (do 35% podatków i 100% surowców). Do progu (5 / 8 / 12% podatków, 25% surowców) kraj się nie sprzeciwia, powyżej wpływy powoli spadają.
- „Wyprowadź pieniądze”: od 40% wpływów, 12% skarbca kraju raz na 4 tury, 40% szans wykrycia (mniej z lepszym wywiadem).
- Rynek zbytu: +1,2% podatków za kraj w strefie (było 0,6%), najwyżej +18%.

### Komputer
- Na początku tury liczy, która inwestycja najszybciej się zwróci, i kupuje najlepsze; potem odkłada stałą część dochodu na wojsko i wpływy (Łatwy 8% i 16%, Średni 14% i 24%, Trudny 18% i 28%).
- Stawia fabryki broni od 5. tury, rozbudowuje je, gdy nie nadążają, i szybciej rozwija technologię wojska.
- Na Średnim i Trudnym najsilniejsze mocarstwa same szukają okazji do wojny, a lidera wyścigu (od 70% drogi) atakują chętniej. Na Łatwym nie.
- Na Trudnym rywale mają koszty niższe o 15% (było 5%). Na Łatwym i Średnim nie mają żadnych dopłat.
- Progi dróg „Hegemon” i „Potęga gospodarcza” wyższe (Hegemon 10% krajów zamiast 7% w nowych czasach, Potęga 5% PKB świata zamiast 4%), bo wpływy są tańsze, a gospodarki rosną szybciej.

- **Koalicja przeciw graczowi:** do wojny z tobą dołączają tylko mocarstwa, sąsiedzi i sojusznicy przeciwnika, i tylko gdy cię nie lubią. Najwyżej dwóch wrogów naraz (na Trudnym trzech). Wcześniej potrafiły dołączyć dalekie maleństwa.
- Bogate mocarstwo z zapchaną fabryką broni stawia drugą taką samą.

### Koszty państwa (nowa zasada)
- Im większe podatki, tym większa ich część idzie na utrzymanie państwa. Przy 2 mld $ na turę to ok. 13%, przy 10 mld ok. 37%, przy 50 mld ok. 59%. Płacą tylko mocarstwa, każde według tego samego wzoru; w wyzwaniach i kampaniach nikt.
- Po co: bez tego lider po kilkunastu turach uciekał reszcie i partia kończyła się sama. Teraz rośnie dalej, ale rywale go widzą.
- Liczby: `ZASADY.panstwo` (maks 0.7, próg 900).

### Opłacalność
- Nadwyżka prądu z własnych elektrowni sprzedaje się sama (9 mln $ za 1 GW na turę), więc elektrownie, wiatraki i panele wreszcie się zwracają.
- Większe premie z dużych miast (od poziomu 5), kolei i portu.
- Więcej rudy żelaza, węgla, gazu i metali rzadkich na rynku – brak żelaza blokował rozbudowę wszystkim.

### Tryb kontynentu
- Granice kontynentów: Turcja i europejska część Rosji należą do Europy, Bliski Wschód, Kaukaz Południowy, Syberia, Azja Środkowa, wyspy Oceanii i Australia do Azji. Państwo zamorskie (np. Gujana Francuska) jest osobnym krajem.
- Kolonie są osobnymi krajami i też można nimi grać. Rywali dobiera gra: najpierw państwa grywalne w zwykłej grze, potem największe niepodległe, na końcu największe kolonie.
- Liczba grających: jedno państwo na ok. 4 kraje kontynentu, od 8 do 12.
- Każde grające państwo ma 3 miasta, tyle samo pieniędzy i budynków, sumę złóż 15–17 i jeden mały bonus (np. +50 tys. żołnierzy). Bez zdolności, sojuszy i wojen na start.
- Rynek światowy: surowiec od ręki po cenie ×1,45, dostawa w następnej turze, najwyżej 5 jednostek jednego surowca i 12 razem na turę. Komputer też z niego korzysta.
- Drogi do zwycięstwa liczone z kontynentu (np. Hegemon: 30% krajów przy 8 graczach, 20% przy 12). Wyłączone: wielki program naukowy (kosmos), „Odkrywca”, zegar zagłady i cała ekspansja.
- Miasta kolonii i małych krajów (ok. 130 krajów) wpisane z prawdziwych nazw, położenie przybliżone.
