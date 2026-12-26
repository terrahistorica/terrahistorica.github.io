# Podsumowanie – na ile można ufać znacznikom 1900–2019

Stan: 24 grudnia 2026. Sprawdzono w internecie 200 wydarzeń wylosowanych z 7217 (8055 znaczników, bo część wydarzeń stoi na mapie w kilku miejscach). Bez lat 2020–2026 i bez warstwy „Gospodarka”.

## Najważniejsze

- **Opisy są w większości wiarygodne.** 180 z 200 wpisów (90%) dostało OK. Nie trafił się żaden zmyślony wpis.
- **Poważny błąd był 1 na 200 (0,5%)**, drobnych błędów 6 (3%), spornych drobiazgów 13 (6,5%).
- **Najczęściej zły jest punkt na mapie, a nie tekst.** Dotyczy to 6 z 7 błędów. Etap 2 znalazł skryptem jeszcze 5 innych punktów w złym miejscu.
- **Spory dotyczą głównie dat początku i końca** dłuższych wydarzeń, zwykle o 1–2 dni.
- **Główna data jednodniowa ani razu nie była zła** (114 takich wpisów w próbie).

## Wyniki według kategorii

| Kategoria | Sprawdzono | OK | Poważny błąd | Drobny błąd | Sporne (drobne) | Razem z zastrzeżeniem |
|---|---:|---:|---:|---:|---:|---:|
| Wydarzenia na morzu | 22 | 18 (82%) | 0 (0%) | 1 (4,5%) | 3 (13,6%) | **18%** |
| Działania zbrojne | 22 | 18 (82%) | 0 (0%) | 1 (4,5%) | 3 (13,6%) | **18%** |
| Nauka i technika | 22 | 18 (82%) | 0 (0%) | 3 (13,6%) | 1 (4,5%) | **18%** |
| Gospodarka i surowce | 22 | 20 (91%) | 1 (4,5%) | 0 (0%) | 1 (4,5%) | **9%** |
| Katastrofy i klęski | 22 | 20 (91%) | 0 (0%) | 1 (4,5%) | 1 (4,5%) | **9%** |
| Ruch oporu, podziemie, PSZ | 22 | 20 (91%) | 0 (0%) | 0 (0%) | 2 (9,1%) | **9%** |
| Represje i zbrodnie | 22 | 21 (95%) | 0 (0%) | 0 (0%) | 1 (4,5%) | **5%** |
| Polityka i dyplomacja | 24 | 23 (96%) | 0 (0%) | 0 (0%) | 1 (4,2%) | **4%** |
| Kultura i sport | 22 | 22 (100%) | 0 (0%) | 0 (0%) | 0 (0%) | **0%** |
| **Razem** | **200** | **180 (90%)** | **1 (0,5%)** | **6 (3%)** | **13 (6,5%)** | **10%** |

BRAK POTWIERDZENIA: 0 wpisów.

## Jak dokładne są te liczby

- **Pojedyncze kategorie są orientacyjne.** Przy 22 wpisach jeden błąd to już 4,5%. Nawet wynik 0 z 22 dopuszcza do ok. 15% błędów w całej kategorii. Różnica między 18% a 9% może być przypadkiem.
- **Wynik ogólny jest pewniejszy.** Wpisów z zastrzeżeniem jest między 6 a 15%, samych błędów między 1 a 7%, a poważnych poniżej 3%.
- **W całym zbiorze może być trochę lepiej niż w próbie.** Losowałem po równo z kategorii, a najwięcej znaczników ma polityka, która wypadła dobrze. Po uwzględnieniu wielkości kategorii zastrzeżenia ma ok. 9% znaczników (między 4 a 14%).
- **OK nie znaczy, że sprawdzone jest każde zdanie.** Potwierdzone są data, miejsce oraz główne liczby i nazwy. W ok. 80 wpisach OK został przynajmniej jeden szczegół, którego nie udało się potwierdzić na otwartej stronie. Lista jest pod tabelą w `proba-200.md`.
- **Siedem wpisów OK jest na granicy:** 16, 23, 87, 109, 114, 149 i 192. Źródła mówią w nich coś trochę innego niż opis, na przykład 20–24 minuty zamiast „około pół godziny” w 87. Przy surowszej ocenie zastrzeżenia miałoby 27 z 200 wpisów (13,5%).

## Co było źle

**Punkt w złym miejscu (6 z 7 błędów)**

| Wpis | Plik | O ile za daleko | Powinno być |
|---|---|---:|---|
| 54. Rekord prędkości TGV V150 – POWAŻNY | 2007.json | ok. 110 km | ok. 49.01, 4.97 |
| 136. Zatonięcie Jun’yō Maru (punkt stoi na lądzie) | 1944.json | ok. 38 km | -2.867, 101.2 |
| 190. Bitwa pod Mahiwa | 1917.json | ok. 14 km | -10.35, 39.267 |
| 6. Próba jądrowa Gerboise Bleue | 1960.json | ok. 13 km | 26.311, -0.057 |
| 177. Epidemia cholery w Egipcie | 1947.json | ok. 13 km | 30.616, 31.735 |
| 89. Start sondy New Horizons (zła wyrzutnia) | 2006.json | ok. 3,4 km | 28.583, -80.583 |

**Zła data w tekście (1 z 7):** 38. Utworzenie BBC (1922.json). Stacja w Newcastle zaczęła nadawać 24, a nie 25 grudnia 1922 r.

**Sporne (13)**
- Daty, 9 wpisów: 8, 9, 13, 18, 20, 26, 28, 81, 174.
- Liczby, 2 wpisy: 119 (mandaty liberałów w Kanadzie), 127 (straty konwoju HX 229).
- Inne, 2 wpisy: 7 (koniec głodu w Bengalu) i 29. W 29 zdanie o nieudowodnionej hipotezie Riemanna zdezaktualizowało się w listopadzie 2026 r.

## Co sprawdzić w całości

**1. Położenie punktów – wszystkie wydarzenia (7217).** To najczęstszy błąd i jedyny, który okazał się poważny. Większość pracy zrobi skrypt: porówna punkt z miejscowością wymienioną w nazwie lub opisie. Etap 2 wyłapywał tylko zły kraj lub miasto, więc przesunięć w obrębie właściwego kraju nie widział. Ręcznie trzeba obejrzeć tylko wpisy wskazane przez skrypt.

**2. „Wydarzenia na morzu” – cała kategoria (255 wydarzeń).** Jest mała, a zastrzeżenia miało 4 z 22 wpisów. Sprawdzić pozycję na morzu, daty i liczbę zatopionych statków.

**3. „Działania zbrojne” z zakresem dat (837 z 1219 wydarzeń).** Sprawdzić tylko daty początku i końca. W próbie wszystkie 3 sporne wpisy w tej kategorii dotyczyły dat.

**4. „Ruch oporu, podziemie, PSZ” z zakresem dat (301 z 485 wydarzeń).** Jak wyżej, ale mniej pilne. Oba sporne wpisy dotyczyły dat.

**5. Wpisy z dopiskiem „data sporna” lub „niepewna” (33).** Lista jest w `bledy.md`.

„Nauki i techniki” nie trzeba sprawdzać osobno. Z jej 3 błędów 2 to punkty, które obejmie zadanie 1.

**Można odłożyć:** „Kultura i sport”, „Polityka i dyplomacja”, „Represje i zbrodnie” oraz daty jednodniowe. Próba nie pokazała tam większych kłopotów, ale nie jest to gwarancja.

## Co poprawić od razu

**Zrobione 24 grudnia 2026:** cała kategoria „Nauka i technika” (87 punktów i data w opisie BBC, wpisy próby 6, 38 i 89), lista w `nauka-polozenie.md`.

**Zrobione tego samego dnia:** pozostałe błędy z tej listy.

| Rok | Wpis | O ile był przesunięty | Jest teraz | Źródło położenia |
|---|---|---:|---|---|
| 1984 | Katastrofa w San Juan Ixhuatepec | 3466 km | 19.5211, -99.1061 (Meksyk) | [link](https://www.wikidata.org/wiki/Q2780873) |
| 2007 | Walki o obóz Nahr al-Bared | 1266 km | 34.5131, 35.9611 (Liban) | [link](https://www.wikidata.org/wiki/Q968990) |
| 2010 | Przemoc w południowym Kirgistanie | 709 km | 40.5283, 72.7985 (Osz) | miasto według GeoNames; [opis wydarzeń](https://www.hrw.org/report/2010/08/16/where-justice/interethnic-violence-southern-kyrgyzstan-and-its-aftermath) |
| 1983, 1997 | Wybory w Wielkiej Brytanii | 518 km | 51.4994, -0.1245 (parlament w Londynie) | OpenStreetMap |
| 1945 | Bitwa pod Kangaw | 123 km | 20.1202, 93.4429 (wzgórze 170) | [link](https://www.wikidata.org/wiki/Q4871221), [link](https://pacificwrecks.com/location/burma_kangow.html) |
| 2007 | Rekord TGV V150 | 109 km | 49.01, 4.97 | próba, wpis 54 |
| 1944 | Zatonięcie Jun’yō Maru | 38 km | -2.867, 101.2 | próba, wpis 136 |
| 1917 | Bitwa pod Mahiwa | 14 km | -10.35, 39.267 | próba, wpis 190 |
| 1947 | Epidemia cholery w Egipcie | 13 km | 30.616, 31.735 | próba, wpis 177 |

- **Pole `panstwa`:** usunięte Portoryko (1984), Grecja (2007) i Afganistan (2010), dopisany Kirgistan (2010).
- **Transkei (1976):** usunięty krótszy z dwóch takich samych wpisów, został dłuższy.
- **Kopia sprzed zmian:** `mapa-historyczna/dane/_kopie/2026-12-24-przed-reszta-poprawek/`. Skrypt: `skrypty/reszta-poprawki.js`.

## Wpisy sporne – załatwione 25 grudnia 2026

Zasada: wersja podawana przez większość źródeł, a bez wyraźnej przewagi krótki dopisek o różnicy. Źródła są w `proba-200.md`.

| Nr | Wpis | Co jest teraz |
|---:|---|---|
| 7 | Wielki głód w Bengalu (1943) | bez zmian; opis potwierdza [Banglapedia](https://en.banglapedia.org/index.php/Famine,_1943) |
| 8 | Pierwszy kontyngent kanadyjski (1914) | data 3–14 października; w opisie zostaje wzmianka o 15 października |
| 9 | Zabójstwo prezydenta Remóna (1955) | zawieszenie Guizada: 14 lub 15 stycznia |
| 13 | Przejęcie Pekinu (1949) | data 19–31 stycznia; w opisie obie wersje daty porozumienia |
| 18 | Strajk w Hondurasie (1954), 4 punkty | data bez zmian, dopisek o różnych datach początku i końca |
| 20 | Strajk kolejarzy w Indiach (1974), 2 punkty | data 8–28 maja, decyzja 27 maja |
| 26 | Goeben i Breslau (1914) | rozkaz w nocy z 3 na 4 sierpnia |
| 28 | Ofensywa na Phnom Penh (1978), 2 punkty | początek 22–25 grudnia; usunięte niepotwierdzone powołanie na trybunał |
| 29 | Problemy Hilberta (1900) | bez zmian, decyzja z 24 grudnia |
| 81 | Rajd 3. Floty (1945) | wyjście w nocy z 20 na 21 stycznia |
| 119 | Wybory w Kanadzie (1935) | 171–173 mandaty, zależnie od sposobu liczenia |
| 127 | Konwoje HX 229 i SC 122 (1943) | HX 229 stracił 13 statków, część źródeł podaje 12 |
| 174 | Powstanie łódzkie (1905) | data 22–24 czerwca; w opisie wyjaśnienie szerszych ram |

Te same daty poprawione też w dwóch ruchach z 1914 r. (kontyngent kanadyjski, rejs z Mesyny do Dardaneli). Kopia sprzed zmian: `mapa-historyczna/dane/_kopie/2026-12-25-przed-sporne/`. Skrypt: `skrypty/sporne-poprawki.js`.

## Pliki

- `etap1-spis.md` – ile jest znaczników i gdzie.
- `bledy.md` – sprzeczności znalezione skryptem w całym zbiorze.
- `proba-200.md` – 200 sprawdzonych wpisów z linkami i uwagami.
- `zrodla.json` – potwierdzone linki przy każdym wpisie.
