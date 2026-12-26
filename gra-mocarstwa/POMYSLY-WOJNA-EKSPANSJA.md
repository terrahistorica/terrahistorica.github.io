# Wojna, równowaga sił i wielka ekspansja (25.12.2026)

Lista zmian zamówiona dla rozgrywki 2026. Nowe zasady działają też w starszych epokach, jeśli do nich pasują (kosmos, drony i cyberprzestrzeń tylko w swoich czasach).

## Co wybrał użytkownik

**Wojna** (js/sztab.js, okno: js/okno-sztabu.js)
1. Wspólny atak: umawiasz z sojusznikami termin za 1–3 tury, przed wypowiedzeniem wojny. Plan może wyciec.
2. Przygotowanie ataku: 2 tury = siła +15%, 3 tury = +25%, działa przez pierwsze 3 tury wojny. Kosztuje pieniądze i paliwo, wróg może je zauważyć.
3. Plany operacji. 4. Cele wojny. 5. Odwody i rotacja. 6. Okrążenia i jeńcy. 7. Panowanie w powietrzu i na morzu. 8. Bombardowanie gospodarki. 9. Nastroje i zmęczenie wojną. 10. Pomoc z zewnątrz i rozejmy.

**Hamulce podbojów** (js/rownowaga.js)
1. „Świat się broni”: napaści podnoszą gniew świata, potem powstaje koalicja (sankcje, broń dla ofiar), a przy dalszych podbojach sama wypowiada wojnę.
2. „Podbój wiąże wojsko”: kraj zdobyty siłą wymaga załogi. Za słaba załoga = rosnący opór i bunt.
3. Traktaty: światowy limit zbrojeń, umowa dwóch państw z inspekcjami, traktat pokojowy narzucony zamiast satelity.
- Odrzucone: wojna trwająca zawsze kilka tur, wysokie koszty dużej armii, strefa bez wojsk.

**Satelity i dyktatura** (js/satelity.js)
1. Limit surowców z jednego kraju, wyczerpywanie złóż przy wyzysku, nadwyżka za grosze.
2. Dyktatura: mniejsze wydobycie, wolniejszy opór, rosnąca bieda, izolacja, brak powstań. We własnym kraju łagodniej.

**Komputer** (js/ai.js, js/ai-rozwoj.js): w skarbcu zostawia 0,5 podatków z tury, mniej wydaje na wpływy, więcej na własny kraj i ekspansję, budynki rozwija do poziomu 4.

**Wielka ekspansja** (js/ekspansja-wielka.js, okno: js/okno-ekspansji-wielka.js)
1. Wielkie projekty (jeden na obszar, dostaje go pierwszy). 2. Surowce strategiczne i hel-3. 3. Panowanie nad obszarem. 4. Osady na placówkach. 5. Bazy dają wojsku zasięg. 6. Broń w kosmosie. 7. Premia dla pierwszego i wyścig z komputerem. 8. Protektoraty.

## Liczby dobrane przez Claude (do oceny)

| Co | Liczba | Gdzie |
|---|---|---|
| Limit surowca z satelity | 9 tys. t albo 40 kg surowca cennego na turę | `F.limit` w js/satelity.js |
| Dyktatura u satelity | wydobycie ×0,7, opór rośnie wolniej (×0,5), bieda +3% na turę | `F.dyktatura` tamże |
| Niszczenie złóż | gdy bierzesz ponad 50%, do najniżej 40% złoża | `F.zloze` tamże |
| Koalicja | powstaje od 40 pkt gniewu, od 78 ostrzega i po 2 turach uderza | `F.obrona` w js/rownowaga.js |
| Gniew | wojna 16, satelita siłą 14, zniszczenie kraju 10; mocarstwo jako ofiara ×1,6; −1,5 na turę | `F.agresja` tamże |
| Zmiana celu koalicji | gdy inny agresor ma o 20 pkt więcej, a koalicja jeszcze nie walczy | `F.obrona.zmiana` tamże |
| Załoga | mały kraj 9–22 tys., mocarstwo 45 tys. żołnierzy; po 15 turach połowa | `F.zaloga` tamże |
| Światowy limit zbrojeń | 1,5 średniej; kara: podatki −8% | `F.limit` tamże |
| Umowa dwóch państw | 8 tur, podatki +1,5% dla obu stron | `F.umowa` tamże |
| Zakaz dużej armii po wojnie | 12 tur, najwyżej połowa średniej | `F.zakaz` tamże |
| Wielki projekt | 4 raty, od 7. tury, potrzebne 2 placówki | `F.projekt` w js/ekspansja-wielka.js |
| Zasięg | bez bazy przy wrogu siła daleko od domu ×0,65, z bazą +6% | `F.zasieg` tamże |
| Protektoraty | najwyżej 4 na państwo | `F.protektorat` tamże |

## Wyniki prób (partie samych komputerów, 2026)

- Skarbiec po turze: do ok. 28. tury połowa państw zostawia najwyżej ok. 0,5–0,55 podatków. W 35. turze jest to ok. 0,85, a w 50. ok. 1,4–2: budynki są już prawie wszystkie rozbudowane i brakuje rudy.
- Nadwyżka, której gospodarka nie przyjmie, idzie w ekspansję, a potem w wojsko (od 13. tury). Bogate państwo, któremu brakuje surowca na budowy, wystawia na sprzedaż tylko 40% swojej nadwyżki.
- Budynki na poziomie 4: ok. 54% w 30. turze, 64% w 35. i 73% w 40. (na początku strojenia w 30. turze: ok. 42%).
- Państwo z armią 3 razy większą od średniej, które co kilka tur kogoś napada: w 28. turze ma 0–1 satelitę i jedne z najniższych podatków, a przeciw niemu stoi koalicja. Próbował tego skrypt, a nie człowiek.
