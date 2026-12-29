# Pakiety z budynkami, ukryty bonus i pozytywne wydarzenia (28.12.2026)

Zmiany działają w każdej epoce, w trybie kontynentu, w wyzwaniach i w kampaniach państw. W wyzwaniach i kampaniach nie wybiera się pakietu ani karty, a w kampaniach organizacją (firma, kartel i inne) nie ma państwa, więc te zmiany ich nie dotyczą.

## Co wybrał użytkownik

**Początek gry**
- Każdy pakiet ma jeden losowy ukryty bonus. Pokazuje się od razu po losowaniu.
- Dodatki jednorazowe są warte 200–350 mln $, jest ich około 20. Stałe dodatki (Ręka Midasa i podobne) zostają tylko w kartach.
- Każdy pakiet ma własne budynki na start. Karty też dają budynki: losowy zestaw jednego z pakietów.
- Każde mocarstwo zaczyna z kopalniami największego złoża u siebie. Przy słabych złożach kopalń jest więcej, żeby wydobycie było jak na ogromnym złożu. Kopalń za granicą na początku nie ma.
- Francja ma elektrownię atomową od początku w 1962 i 2026. W 1914, 1936 i 1945 ma zwykłą, a atomową dostaje za darmo, gdy przyjdzie epoka atomu.

**Reszta**
- Pozytywne wydarzenia: światowe i regionowe, jednorazowe i kilkuturowe.
- Pracownicy kopalń zależą od złoża: duża 30, 40, 50 albo 60 tys., mała 12, 16, 20 albo 24 tys.
- Technologii kupionej na licencji nie można sprzedać dalej. Dotyczy to też komputera.
- Kontrakty → Złoża państw: własny kraj na górze listy, z przyciskami do budowy dużej i małej kopalni.
- Firmy zagraniczne i kopalnie za granicą są na samym dole zakładki Sklep → Buduj.

## Budynki pakietów

| Pakiet | Budynki | Wartość (Polska 2026) |
|---|---|---|
| Gospodarczy | 2 firmy na poziomie 2 | 1018 mln $ |
| Wojskowy | zakłady pancerne, stocznia wojenna, kopalnie największego złoża | 1050 mln $ |
| Naukowy | laboratorium, centrum badawcze, uczelnia | 1096 mln $ |
| Dyplomatyczny | port, firma na poziomie 2, magazyn | 1007 mln $ |
| Wywiadowczy | akademia wywiadu, szkoła kontrwywiadu | 985 mln $ |
| Surowcowy | huta, rafineria, kopalnie drugiego złoża | 1127 mln $ |
| Ludnościowy | 2 osiedla, szpital, 2 farmy, liceum | 949 mln $ |
| Zrównoważony | firma na poziomie 2, zakłady pancerne, uczelnia | 1012 mln $ |

Państwo bez morza dostaje zakłady lotnicze zamiast stoczni i firmę zamiast portu.

## Co dobrał Claude (do oceny)

| Co | Liczba albo decyzja | Gdzie |
|---|---|---|
| Lista dodatków | 21 jednorazowych. Elektrownia zniknęła z listy, bo sama jest warta około 480 mln $. | `Z.DODATKI_KART` w js/logika.js |
| Poziomy budynków w pakietach | dobrane tak, żeby każdy zestaw był wart około 1 mld $ | `Z.PAKIETY` w js/logika.js |
| Kopalnie wyrównujące | złoże średnie i ogromne: 1 kopalnia, małe: kopalnia i mała kopalnia, ubogie: 2 kopalnie. Przy średnim złożu wydobycie jest trochę niższe niż na ogromnym. | `Z.zestawKopalni` |
| Budynki w kartach | tylko dla mocarstw, mniejsze kraje ich nie dostają | `ZASADY.karty.budynki` |
| Lista wydarzeń | 17 światowych i 18 regionowych, niektóre tylko w swojej epoce | js/wydarzenia-dobre.js |
| Częstość | światowe co 5–9 tur, regionowe co 3–5 tur | `ZASADY.dobreWydarzenia` |
| Regiony | 7: Europa, Afryka, Azja, Bliski Wschód i Kaukaz, Oceania i dwie Ameryki. W trybie kontynentu regionem jest wylosowane mocarstwo i jego sąsiedzi. | `Z.regionyWydarzen` |
| Epoka atomu dla Francji | najwcześniej tura 10 | `reaktor` w js/logika.js |

## Co sprawdzono

- Pełne testy: 1543 sprawdzenia bez błędu.
- Sześć pełnych partii komputerów na tych samych losowaniach przed zmianami i po nich: średnio 41 tur w obu wersjach (po zmianach od 33 do 48, wcześniej od 36 do 46).
- Zapisy gry sprzed zmian wczytują się i działają (2026 i 1936).
- Wszystkie wyzwania i kampanie państw: kilka do kilkunastu tur bez błędu.

## Poprawka: Złoża państw w pierwszych turach

Na początku gry mniejsze kraje jeszcze nic nie eksportują i przez to znikały z listy Kontrakty → Złoża państw. Teraz są na niej od 1. tury (`Z.pelneZlozaNarodu`). Kopalnię można tam kupić od razu, a kontrakt dopiero wtedy, gdy kraj zacznie eksportować. Lista ma trzy części: Twój kraj, Mniejsze kraje, Mocarstwa.

## Większe zapasy na start (27.12.2026)

Użytkownik: cztery podstawowe surowce kończą się już w 2. turze, bo mniejsze kraje jeszcze nic nie sprzedają. Liczby dobrał Claude (`ZASADY.zapasStart` w js/logika.js), jednakowe dla wszystkich mocarstw i epok.

| Surowiec | Było | Jest |
|---|---|---|
| Węgiel | 8 000 t | 14 000 t |
| Ropa naftowa | 8 000 t | 24 000 t |
| Gaz ziemny | 8 000 t | 14 000 t |
| Ruda żelaza | 5 000 t | 20 000 t |

Przeciętne mocarstwo ma teraz ropy na około 7 tur, a pozostałych surowców na 7 lub więcej. W 7. turze mniejsze kraje mają już połowę eksportu.

Sprawdzone na 10 parach pełnych partii komputerów (te same losowania): średnio 47 tur, a ze starymi zapasami 43. Wyniki bardzo się wahają (od 8 tur krócej do 20 dłużej), więc różnica może być przypadkowa.
W 1936 roku komputerom brakuje prądu od około 18. tury (połowa mocarstw poniżej 90%). Tak było też przed tą zmianą.
