# Początek gry, budynki, ekspansja od nowa i nowe zadania (27.12.2026)

Zmiany działają we wszystkich trybach i epokach.

## Co wybrał użytkownik

**Początek gry**
- Każde mocarstwo zaczyna z jedną kopalnią największego złoża: węgla, ropy, gazu albo rudy żelaza. Bez takiego złoża dostaje kopalnię w zaprzyjaźnionym mniejszym kraju.
- Mniejsze kraje w 1. turze nic nie sprzedają. Pełny eksport mają po 10–12 turach.
- Pakiety bonusów zamiast losowanych żetonów. Wysokość każdego bonusu losuje się tak, jak przy 20 żetonach.

**Zdolności państw** (js/logika.js, js/umiejetnosci.js, js/ekspansja.js)
- Meksyk – Most dwóch Ameryk, Kanada – Pani Północy, Iran – Sieć sojuszników, Pakistan – Wojska górskie, Korea Południowa – Eksport broni, Indonezja – Państwo tysiąca wysp, RPA – Głos Afryki.

**Kraj i budynki**
- Liceum jest szkołą zawodów, uczelnia techniczna ma specjalizację (js/budynki.js).
- Huty, rafinerie, cementownie i inne zakłady można zatrzymać.
- Elektrownia atomowa: rodzaje reaktorów, tryb pracy, ciepłownia, odpady i elektrownie za granicą (js/atom.js).
- Kolej: linie i trzy rodzaje stacji (js/kolej.js). Igrzyska jako pełne wydarzenie (js/igrzyska.js).
- Pięć gotowych zestawów ministrów.

**Ekspansja od nowa** (js/ekspansja-dane.js)
- 45 miejsc w 8 obszarach zamiast 72. W dawnych epokach proporcjonalnie mniej.
- Obszary tańsze dają mniej, droższe więcej. Każde ulepszenie zwiększa korzyści.
- Każde miejsce ma 2–4 pola na budynki (js/ekspansja-pola.js), na przykład plantację kauczuku, port albo bazę wojskową.
- Baza wojskowa działa na 1000, 1500 i 2500 km. Siła wojska +8%, +14% i +20%.
- Koalicje o obszar (js/ekspansja-koalicje.js). Rządzący zbierają opłaty i mogą zamknąć obszar.

**Okna**
- Jedno okno dyplomacji i jedno okno wojska z zakładkami. Zwijane części drzewka nauki. Przycisk „automatycznie zaznaczaj +3 relacji”.

## Co dobrał Claude (do oceny)

| Co | Liczba albo decyzja | Gdzie |
|---|---|---|
| Kto rządzi obszarem | Co najmniej połowa zajętych miejsc i więcej niż ktokolwiek inny. Przy ścisłej większości komputery prawie nigdy nie zdobywały władzy. | `koalicje.wladza` w js/ekspansja-koalicje.js |
| Dołączanie do koalicji | Można dołączyć do cudzej, jeśli żaden członek nie jest wrogiem. Najwyżej 4 państwa. | jak wyżej |
| Opłaty od obcych | 15% zysku, przy zamkniętym obszarze 25% | jak wyżej |
| Zamknięcie obszaru | 4 tury, potem 6 tur przerwy | jak wyżej |
| Państwo, które nie prowadzi w miejscu | dostaje 40% korzyści, na łowiskach 50% | `inni` w js/ekspansja.js |
| Czas zwrotu placówki | od 5 tur w kosmosie do 13 na Antarktydzie | `eko` w js/ekspansja-dane.js |
| Rodzaje budynków na polach | 13 rodzajów, cena i skutki | `Z.POLA_EKS` w js/ekspansja-pola.js |
| Ulubione obszary komputera | każde państwo stawia na dwa obszary | js/ekspansja-koalicje.js |
| Stare zapisy | za usunięte placówki wracają pieniądze, a stacja ostrzegania zmienia się w radar | js/ekspansja.js, js/ekspansja-pola.js |
| Nowe zadania | 4 główne i 16 małych | js/zadania-swiata.js |
| Korzyści miejsc | każda wyspa, cieśnina, sieć i łowisko daje własny zestaw | js/ekspansja-dane.js |
| Fabryki broni komputera | w pokoju mocarstwo stawia je wcześniej, od 6. tury, a brak surowca na jedną nie wstrzymuje pozostałych | js/ai.js |

## Co sprawdzono

- Pełne testy: 1527 sprawdzeń bez błędu.
- Sześć pełnych partii komputerów: koniec w turach 36, 38, 48 (1936), 41 (1962), 41 i 46 (2026), średnio 42. Przed ostatnią zmianą fabryk na tych samych losowaniach średnio 47.
- Wyzwania prowadzone automatem na poziomie Łatwym, w grze sprzed zmian i po nich: wyniki podobne. Pełnych kampanii automat nie przeszedł w żadnej wersji.
