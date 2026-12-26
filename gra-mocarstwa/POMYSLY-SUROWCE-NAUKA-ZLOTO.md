# Surowce specjalne, nauka, cyberprzestrzeń i złoto na czas kryzysu (26.12.2026)

Zasady działają we wszystkich epokach. Region, którego w danym roku jeszcze nie ma, nie blokuje badań: przepis używa wtedy innego surowca (`R0` w js/nauka.js).

## Co wybrał użytkownik

**Surowce i materiały** (js/logika.js, js/materialy.js, okno: js/okno-materialow.js)
- Każdy region ma swój surowiec specjalny. Początek gry: wyspy – kauczuk, Arktyka – nikiel. Środek: Grenlandia – neodym, oceany – mangan, pustynie i tamy – lit, cyberprzestrzeń – dane. Koniec: Antarktyda – iryd, kosmos – hel-3.
- Brakujący surowiec można kupić od państwa, które go ma, albo użyć zamiennika (drożej i dłużej).
- Nowe materiały: aluminium (z boksytu), elektronika, chemikalia, cement.

**Nauka** (js/nauka.js, js/naukowcy.js, okno: js/okno-nauki.js)
- Cztery nowe ścieżki: energia i materiały, ekspansja i kosmos, medycyna i ludność, informatyka i sieci. Razem 8 ścieżek i 48 technologii w każdej epoce.
- Badania kosztują pieniądze i surowce. Na początku jedno naraz, z laboratoriami do trzech.
- Jeden wskaźnik doświadczenia naukowców (0–100). Przydział do zadań, wybitni uczeni, patenty, wyjazdy naukowców.

**Cyberprzestrzeń** (js/cyber.js, okno: js/okno-ekspansji-swiat.js)
- Pięć rodzajów ataków, obrona sieci 0–5, dane jako surowiec, kampanie wpływające na opinię.

**Nowe obszary ekspansji** (js/ekspansja-dane.js, js/ekspansja-swiat.js)
- Dżungle i lasy (eksploatacja albo ochrona), wysokie góry, korytarze lądowe, kanały i cieśniny (można zamknąć przejście).

**Złoto** (js/zloto.js, okno: js/okno-zlota.js) – zastąpiło dawne „zakupy za złoto”
- Ratunek państwa, omijanie sankcji, ostatnia szansa na wojnie, waluta na złocie z ryzykiem paniki. Bank złota bez zmian.

**Kraj i budynki** (js/kraj.js, js/logika.js, js/interfejs.js)
- Dwie ustawy na turę, najwyżej 8 naraz. Pięciu kandydatów na ministra.
- Nie ma już szkoły ani ośrodka wywiadu; w starych zapisach znikają, a pieniądze wracają.
- Liceum i uczelnia techniczna podnoszą doświadczenie nowych żołnierzy i naukowców.
- Od inwestorów można odkupić najwyżej 3 budynki jednego typu przez całą grę.
- Polityka ludnościowa nie wyłącza się sama. Przycisk „Zbuduj wszędzie przedmieścia”.
- Przypomnienia o ustawach, ministrach i generałach na koniec tury.
- Obrazy na kartach wyboru roku (grafika/lata, narzedzia/grafiki-lat.js).

## Co dobrał Claude (do oceny)

| Co | Liczba albo decyzja | Gdzie |
|---|---|---|
| Surowce nowych obszarów | dżungle – rośliny lecznicze i trochę kauczuku, góry – beryl | sektory w js/ekspansja-dane.js |
| Cena badania | 50–640 mln $ i 1–3 rodzaje surowców | `pieniadze`, `Z.RECEPTY` w js/nauka.js |
| Zamiennik | brakująca część 3,5× drożej, badanie 1,5× dłuższe | `zamiennik` tamże |
| Kilka badań naraz | dwa idą razem o 25% sprawniej, trzy o 45% | `razem` tamże |
| Skutki przydziału | przemysł: PKB do +7%, wojsko: siła do +9%, zdrowie: ludność do +25% | `skutki`, `max` w js/naukowcy.js |
| Wybitni uczeni | najwyżej 3, od 220 mln $, ich ścieżka o 30% szybciej | `uczeni` tamże |
| Nazwiska uczonych | w dawnych epokach prawdziwe, w 2026 zmyślone | `Z.UCZENI` tamże |
| Patent | 12 tur, 2% kosztu badania na turę od każdego naśladowcy | `patent` tamże |
| Zakup surowca specjalnego | 1,6× ceny (przyjaciel 1,3×), do 6 jednostek na turę | `handel` w js/materialy.js |
| Zastosowania | 14 stałych premii za surowiec zużywany co turę | `Z.ZASTOSOWANIA` tamże |
| Amunicja | na wojnie chemikalia co turę; bez nich siła −8% | `amunicja` tamże |
| Cement | wapień cementownia ma z własnego kamieniołomu; miasta potrzebują cementu od poziomu 4 | js/logika.js |
| Materiały na placówki | brakujące budowniczy dokupuje 2,2× drożej | `brak` w js/ekspansja-swiat.js |
| Las pod ochroną | surowce ×0,4, w zamian nauka, poparcie i wpływy | `las` tamże |
| Zamknięcie przejścia | 4 tury, raz na 6; relacje −15 i powód do wojny | `kanal` tamże |
| Cyberatak | szansa 55%, wykrycie 35%, raz na 2 tury | `Z.ZASADY.cyber` w js/cyber.js |
| Droga „Odkrywca” | placówki w 75% obszarów, pierwsze miejsce w 40% (obszarów przybyło) | `odkrywca` w js/ekspansja-lad.js |
| Złoto w kryzysie | warte 1,5× więcej niż na rynku; to samo raz na 3 tury, za każdym razem +25% | js/zloto.js |
| Waluta na złocie | od 35% rezerwy, panika poniżej 20% | `waluta` tamże |
| Nazwa elektroniki | przed 1950 rokiem „elektrotechnika” | js/materialy.js |

Komputer korzysta ze wszystkich nowych zasad. Materiały kupuje oszczędnie: przy dużych zapasach jego gospodarka była o 15% słabsza.
