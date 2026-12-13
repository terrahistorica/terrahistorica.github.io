# Stan pracy – lata 1947–2019 (granice i ruchy gotowe do 1949, statusy do 2019)

Aktualizowany po każdym etapie. Po `/clear` wystarczy napisać „kontynuuj” – Claude czyta ten plik i [ZASADY.md](ZASADY.md).

## Porządki statusów i map bazowych (2026-12-10) – obowiązują dla 1900–1904 i 1939–2019

**Zasada (od użytkownika): specjalny status obszaru tylko dla okupacji (w tym aneksji), państw satelickich, kolonii, protektoratów, mandatów i terytoriów zamorskich.** Bez stref wpływów, NATO, UE, sojuszy, autonomii, stref sporów, frontów wojen domowych, separatystów bez okupanta i nakładek na państwa niepodległe. Sekcje niżej opisują stan sprzed porządków – tam, gdzie się z tym nie zgadzają, wygrywa ta sekcja.

- **Mapy bazowe** poprawia [popraw-mapy-bazowe.js](popraw-mapy-bazowe.js): zawsze czyta oryginały z commita `c83faa2` (`git show`), więc można go puszczać wielokrotnie (`--proba`, `--lata 1958-1960`). W 1914–1918 tylko wypełnianie dziur (`WOJNA`), bez zmian granic. Nowe kody: **3901 Grenlandia**, **2001 Falklandy**, **935 Nowe Hebrydy/Vanuatu**, **6701 Królestwo Hidżazu** (1919–1925); kształty z [terytoria-uzupelniajace.geojson](terytoria-uzupelniajace.geojson). Arabia Saudów (670) widoczna od 1900 z nazwami epok (Dżabal Szammar → Nadżd → Nadżd i Hasa → Sułtanat Nadżdu → Hidżaz i Nadżd → Arabia Saudyjska). Kuwejt, Bahrajn, Katar, Aden i Hadramaut, Komory, Polinezja, Bougainville, Svalbard (od 1925), Kuryle, Dodekanez, Istria, Hatay i inne dziury wypełnione. Zmiany w ciągu roku przeniesione na stan z 31.12 (m.in. Panama 1903, Norwegia 1905, Bośnia 1908, Togo 1919–1922, Erytrea 1952, Hawaje 1959, **ZRA 1958–1960** – Syria scalona z Egiptem, Kamerun 1961, Malezja 1963, **Singapur 1965**, Jemen Płd. 1967, Bangladesz 1971, Synaj 1973–1978, RFN 1990, rozpad ZSRR i Jugosławii 1991, Timor 1999–2001, Sudan Płd. 2011).
- **Obiekty** porządkuje [robocze/porzadki-statusow.js](robocze/porzadki-statusow.js) (powtarzalny; kopia: `dane/_kopie/2026-12-10-przed-porzadkami/`). Usunięte m.in.: wszystkie `wplyw-*`, `nato-*`, `ue-*`, Zachodni Brzeg – obszar A/Jerycho/Hebron/Jerozolima Wsch., Kaszmir od 1949, Tajwan (`roc-*`), DRW i Wietnam Płd., Tybet od 1952, ZRA, Tanzania, Malezja, Somaliland, Puntland, Naddniestrze, Czeczenia, Kurdystan iracki, ISIS, Libia/Jemen/Syria (strefy wojny domowej), Bośnia (encje), autonomie (Gagauzja, Aceh, Bougainville), Hongkong i Makau po zwrocie, „niepodległości” 1991, aneksje sprzed lat (Hatay, Petsamo, Sachalin od 1946). Zostały jako okupacje (`rodzaj` + `wladcaGw`): Gaza, Zachodni Brzeg, Synaj, Golan, Liban Płd., Cypr Płn., Sahara Zachodnia, Karabach, Abchazja i Osetia od 2008, Krym i Donbas, strefa turecka w Syrii, Kuwejt 1990, Irak 2003, Kambodża 1979–1988; zarządy ONZ bez `rodzaj` (Kosowo 1999–2007, Slawonia Wsch., UNTEA, UNTAC, Timor 1999–2001). Afganistan 1979–1990 jako satelita ZSRR (`imp-su`).
- **Nowe obiekty**: Grenlandia (`dk-3901`, kategoria `imp-dk`), Falklandy (`gb-2001`), Nowe Hebrydy (`gb-935`, do 1979), Sikkim (`gb-sikkim` do 1946, `dom-sikkim` 1947–1974, kształt `sikkim`), Bahrajn 1939–1970, a w 1900–1904 Kuwejt, Bahrajn, Aden, Hadramaut, Komory, Polinezja (1900–1902), protektorat Johor.
- **Silnik**: `zasiejKoloryPanstw` dopisuje kolory nowych kodów (`dopisane` w `kolory-panstw.json`) także w mapach, które już mają zapisane style – bez nadpisywania istniejących.
- **Nie zrobione**: przejścia w 1914–1918 (Hidżaz 1916–1918 i Al-Hasa nadal osmańskie, Dodekanez grecki, Kuwejt 1914 częściowo osmański), Monachium i Wiedeń 1938, północny Czad 1983–1987, Kastelorizo, Zadar, Tanger, Gibraltar (za małe lub brak kształtu), flaga Hidżazu (flaga Vanuatu dodana 2026-12-12: tylko od 1980, wcześniej Nowe Hebrydy pokazują ją jako najbliższą), Falklandy i Vanuatu w zgrubnym obrysie. Do decyzji: Jugosławia, Albania i Czechosłowacja 1946–1947 były „wpływami” ZSRR i zostały usunięte – można je dodać jako satelity.

## Opisy kolonii z PDF „Terra Historica / Kolonializm i dekolonizacja” (2026-12-13)

- 122 wpisy z PDF (tekst 1:1, wyciągany skryptem z `zrodla/Terra_Historica_Kolonializm_i_dekolonizacja_1900-2019.pdf`) trafiają do pola **opisZDokumentu** obszarów, które przedstawiają daną kolonię – ten sam tekst w każdym roku jej istnienia. Krótki roczny `opis` zostaje bez zmian.
- Skrypt [robocze/opisy-kolonii.js](robocze/opisy-kolonii.js) (powtarzalny, `--proba` = tylko raport, kopia w `dane/_kopie/…-przed-opisy-kolonii`) ma tabelę dopasowań: wpis PDF → wyrażenie na nazwę obiektu + zakres lat. **Po ponownym wczytaniu roku (`--ponownie`) uruchomić go jeszcze raz.**
- Obiekt obejmujący kilka państw pokazuje kilka wpisów pod nagłówkami (Ruanda-Urundi, Niemiecka Afryka Wschodnia, Indie Brytyjskie = Indie + Pakistan + Bangladesz, Federacja Rodezji i Niasy, Sudan Anglo-Egipski, Federacja Mali, Palestyna, Korea, Osiedla Cieśninowe).
- Zastąpiono 156 wcześniejszych opisZDokumentu z `Terytoria_specjalny_status_calosc.pdf` (Libia, Fezzan, Erytrea, Etiopia, Korea 1945–47 itd.) – stare teksty są w kopii.
- Bez obiektów na mapie (nie ma czego opisać): Seszele, Wyspy Św. Tomasza, Afganistan, Oman, Irlandia, Antigua, Dominika, Grenada, St Kitts, St Lucia, St Vincent, Kiribati, Mikronezja, Nauru, Niue, Palau, Samoa, Tonga, Tuvalu, Wyspy Cooka, Wyspy Marshalla. Pominięte celowo: Federacja Indii Zachodnich (10 wpisów naraz), OETA 1918–19 dla Syrii/Libanu.

## Dopasowanie wyglądu: rozmiary znaczników, grubość ruchów (2026-12-13)

- Na prośbę użytkownika („dopasuj do wydarzeń i ruchów typ symboli oraz wielkość”) przejrzano **wszystkie znaczniki i ruchy 1900–2019** (2001–2005 nie mają jeszcze znaczników). Narzędzie: [robocze/dopasuj-wyglad.js](robocze/dopasuj-wyglad.js), decyzje: `robocze/wyglad/<rok>.json` (1900–1904 i 1905–1999 oraz 2000, 2006–2019 – każdy rok osobno). Skala i zasady – w [ZASADY.md](ZASADY.md), sekcja „Wielkość znaczników i grubość ruchów”.
- Symbole i rodzaje ruchów były w większości trafne: poprawiono tylko 2 rodzaje ruchów (1942: wielkie-natarcie → natarcie) i ok. 60 symboli (brak symbolu albo wyraźna pomyłka, np. 2007 „objęcie urzędu premiera” miało szubienicę, 2008 lądowanie sondy Phoenix – symbol rządu, 1983 uwolnienie kursu dolara – symbol więzienia). Resztę zmian stanowią `rozmiar` (znaczniki), `grubosc` (ruchy 1939–1989, deportacje 1940–1945) i `rodzajRuchu` ruchów 1946–1989, które go nie miały.
- **Po ponownym imporcie ruchów** (`import-ruchow.js`) `grubosc` jest teraz przenoszona (`zachowajWyglad`); jeśli mimo to wartości wrócą do domyślnych, wystarczy `node narzedzia/robocze/dopasuj-wyglad.js 1939-1989` (sam z siebie nic nie zepsuje – `--sucho` pokazuje liczbę zmian).
- Przywrócenie stanu sprzed zmiany: `git checkout -- mapa-historyczna/dane/obiekty` (zmiany są jeszcze niezatwierdzone).

## Lata 1905–1938 – warstwa obszarów (2026-12-12)

- Pliki lat 1905–1938 miały tylko znaczniki (dodane osobno); obszary generuje [robocze/obszary-1905-1938.js](robocze/obszary-1905-1938.js) – powtarzalny, zastępuje wszystkie obszary tych lat (znaczników nie rusza), kopia sprzed zmian: `dane/_kopie/2026-12-12-przed-obszary-1905-1938*`. Opcje: `--sucho`, `--lata 1914-1920`.
- Zasady jak dla 1900–1904 (kolonie, protektoraty, mandaty, dzierżawy, okupacje, aneksje; dominia do 1930) – bez stref wpływów i frontów wojen domowych. 4290 obszarów, średnio 126 rocznie; `sprawdz.js --geometria` bez błędów we wszystkich latach.
- Szablony: obszary z 1904 i 1939 (geometria, kolory) + nowe wpisy: WWI (Belgia, Luksemburg, Serbia, Czarnogóra, Albania, Rumunia, Ober Ost, Friuli, Adriatyk, Konstantynopol, Smyrna, Cylicja, Mezopotamia, Palestyna, OETA, Persja, interwencje w Rosji), okupacje międzywojenne (Nadrenia, Ruhr, Saara, Gdańsk, Kłajpeda, Górny Śląsk, Fiume, Litwa Środkowa, Haiti, Dominikana, Nikaragua, Kuba, Etiopia, Mandżukuo, Mengjiang, okupowane Chiny), mandaty Ligi Narodów, aneksje 1938 (Austria, Sudety, Zaolzie, arbitraż wiedeński). Nowe kształty pomocnicze (schematyczne) w indeksie: nadrenia1919, saar1920, ruhr1923, front1916wschod, front1918wschod, adriatyk1918 i inne.
- Nowe kategorie wspólne: statusy-1905-1938, okupacja-1905-1938, imperium-niemieckie-1905-1918, austro-wegry-1905-1918, imperium-rosyjskie-1905-1917.
- **Nie zrobione**: Samoa, Nauru, mandat Japonii na Pacyfiku (brak kodów w mapach bazowych), Tanger, koncesje chińskie poza dzielnicą poselską, wojna włosko-turecka 1911, Persja przed 1915. Opisy są krótkie (1–2 zdania), przeglądnąć pod kątem anachronizmów (np. opis jednego roku użyty w innym).

## Rok 1947 – 261 obiektów

- [x] Granice, strefy wpływów, państwa satelickie i ruchy wojsk.
- [x] Ruchy wojsk – `zrodla/1947/ruchy.txt`: 39 ruchów (Chiny 13, Indochiny 6, Indonezja 5, Kaszmir/Junagadh 6, Europa 5, Afryka 2, Paragwaj 2).
- [x] Warstwa terytorialna na 31.12.1947 – 145 obszarów: `zrodla/1947/obszary.txt` (7 usuniętych, 66 zmienionych, 12 nowych) + 20 kształtów w `zrodla/1947/ksztalty.json`.
- [x] Kategorie (11, z końcówką `-1947`): `chiny`, `azja`, `kaszmir`, `europa`, `afryka`, `ameryka` (ruchy; afryka też dawne kolonie włoskie), `okupacja-niemiec`, `okupacja-europa`, `okupacja-azji`, `podzial-indii`, `wplywy`.
- [x] Indeks: nowe państwa Pakistan (770) i Paragwaj (150); `zasady.json` → nowe strony: Pakistan #7cb342, Paragwaj #5c6bc0, Paragwajscy rebelianci #dce775.

Kopie sprzed zmian: `dane/_kopie/2026-12-07-przed-*-1947*`.

## Rok 1948 – 270 obiektów

- [x] Warstwa terytorialna na 31.12.1948 – 142 obszary: `zrodla/1948/obszary.txt` (10 usuniętych, 42 zmienione, 7 nowych) + 8 kształtów w `zrodla/1948/ksztalty.json` (`komunisci1948`, enklawy `nacjonalisci*1948`, `dseGrecja1948`).
- [x] Ruchy wojsk – `zrodla/1948/ruchy.txt`: 58 (Chiny 17, Palestyna 13 + Jemen 1, Kaszmir i Hajdarabad 10, Azja Płd.-Wsch. i Korea 9, Europa 6 – Grecja i most powietrzny, Kostaryka 2).
- [x] Nowe kategorie (z końcówką `-1948`): `chiny`, `bliski-wschod`, `kaszmir`, `azja`, `europa`, `ameryka`, `okupacja-niemiec`, `okupacja-europa`, `okupacja-azji`, `podzial-indii`, `wplywy`, `afryka`. Indeks: Jemen (678), Nikaragua (93).

## Rok 1949 – 252 obiekty

- [x] Warstwa terytorialna na 31.12.1949 – 139 obszarów: `zrodla/1949/obszary.txt` (11 usuniętych, 38 zmienionych, 8 nowych) + 3 kształty (`nacjonalisciXichang1949`, `nacjonalisciZhoushan1949`, `nacjonalisciJinmen1949`).
- [x] Ruchy wojsk – `zrodla/1949/ruchy.txt`: 40 (Chiny 22, Izrael i sąsiedzi 3, Indonezja 2, Birma 3, Korea 1, Tonkin 1, Grecja 7, Boliwia 1).
- [x] Kategorie jak w 1948 (bez `kaszmir`); `europa-1949` = koniec wojny domowej w Grecji.
- [x] `zasady.json` → nowe strony: Izrael, Egipt, Transjordania, Irak, Syria, Jemen, Korea Południowa, Indonezyjscy komuniści, Birmańscy komuniści, Karenowie, Kostarykańscy powstańcy, Kalderoniści, Boliwia, Boliwijscy powstańcy.

Kopie sprzed zmian: `dane/_kopie/2026-12-07-przed-*-1948*` i `dane/_kopie/2026-12-08-przed-*-1949*`.

## Rok 1950 – 246 obiektów

- [x] Zbudowany przez ChatGPT, sprawdzony: 138 obszarów, 41 ruchów, 67 znaczników z PDF (szczegóły: sekcja „Decyzje terytorialne 31.12.1950”).
- [x] Na polecenie użytkownika (2026-12-08) satelity ZSRR z 1950 skopiowane bez zmian do lat 1951–1988 (partiami; dla 1981–1988 pliki roku założono od zera i wpisano do indeksu – mają tylko te 6 obiektów, bez znaczników): Polska, Czechosłowacja, Węgry, Rumunia, Bułgaria, NRD (`su-<kod>-<rok>`, kat `imp-su`, kropki). Opisy zostały z 1950 r.; przy budowie 1951+ nie dublować tych obiektów (usunąć je z `obszary.txt` albo zaktualizować opisy). Albanii i KRLD nie kopiowano.
- [x] Na polecenie użytkownika (2026-12-08) Albania (`su-339-<rok>`, kropki, jak w 1950) skopiowana bez zmian do lat 1951–1990; dla 1989 i 1990 założono pliki roku (tylko Albania; sześć pozostałych satelitów kończy się w 1988). Uwaga merytoryczna: od 1961 Albania zerwała z ZSRR (potem z Chinami 1978), więc „satelita ZSRR” jest od tego roku nieprawdziwe. Na polecenie zmieniono tylko pole status w 1961–1990 (opis, kolor i zaleznyOd „ZSRR” bez zmian).
- [ ] Użytkownik: obejrzeć 1950 w przeglądarce (front koreański, Czamdo, Tajwan i Jinmen, Saara, Zachodni Brzeg).

## Znaczniki z kalendariów 1947–1965

| Rok | Wydarzenia w PDF | Znaczniki na mapie |
|---|---:|---:|
| 1947 | 55 | 77 |
| 1948 | 60 | 70 |
| 1949 | 55 | 73 |
| 1950 | 55 | 67 |
| 1951 | 53 | 67 |
| 1952 | 55 | 68 |
| 1953 | 55 | 75 |
| 1954 | 55 | 84 |
| 1955 | 55 | 68 |
| 1956 | 26 | 35 |
| 1957 | 48 | 57 |
| 1958 | 51 | 58 |
| 1959 | 31 | 39 |
| 1960 | 51 | 63 |
| 1961 | 50 | 62 |
| 1962 | 48 | 62 |
| 1963 | 50 | 64 |
| 1964 | 54 | 77 |
| 1965 | 51 | 70 |

Przypisania miejsc, kategorii i kolorów są w `zrodla/<rok>/znaczniki.txt`. Wszystkie lata są podpięte w `dane/obiekty.json` i przeszły `sprawdz.js <rok> --geometria` bez błędów i ostrzeżeń.

## Sprawdzenie 1971–2019 (2026-12-10) – warstwa terytorialna z ChatGPT

Lata 1971–2019 wczytane z odpowiedzi ChatGPT (statusy, bez ruchów). `sprawdz.js --geometria` dawał „Bez błędów” przed poprawkami i daje po nich. Poprawki robi skrypt [robocze/poprawki-1971-2019.js](robocze/poprawki-1971-2019.js), działając bezpośrednio na `dane/obiekty/<rok>.json`. **Po każdym ponownym wczytaniu któregoś z tych lat (`--ponownie`) uruchom go jeszcze raz.** Skrypt jest powtarzalny. Kopia sprzed poprawek: `dane/_kopie/2026-12-10-przed-sprawdzeniem-1971-2019/`. Opisów i statusów nie poprawiano.

- **Usunięte nakładki na w pełni niepodległe państwa** (zaleznyOd = własne władze): ZEA (`gb-696`), Singapur (`gb-830`), Malezja, Tanzania, Jemen Południowy i zjednoczony, Bangladesz od 1972 (1971 zostaje, bo mapa bazowa ma go jeszcze w Pakistanie), Wietnam od 1976, Kambodża 1975–1978, 1989–1991 i od 1993, Afganistan 1992–1995 i od 2001, Libia 2011–2013, Serbia i Czarnogóra, Macedonia Północna, KRLD od 1991, dawne satelity 1989–1990 (Polska, Węgry, Czechosłowacja, Bułgaria, Rumunia) i Mongolia 1990–1991, strefy Triestu od 1977 (Osimo).
- **Skrócone okresy**: Bhutan (`dom-760`) do 2006 (nowy traktat z Indiami z II 2007), Zufar do 1974 (koniec powstania XII 1975), Czeczenia do 2008 (koniec operacji antyterrorystycznej IV 2009).
- **Timor Wschodni 1979–1990**: cały obszar pod administracją Indonezji (`pt-860`, obrys `{gw:[860], rok:1976}`); usunięty `timor-kontrola-indonezja` z tych lat. Podział FRETILIN/Indonezja zostaje tylko w 1975–1978.
- **Kuwejt 1990**: okupacja według słownika (`rodzaj: okupacja`, władca 645, państwo 690). **Afganistan 1979–1991**: strefa wpływów ZSRR (#e53935, „ZSRR (strefa wpływów)”).
- **Pas Aouzou**: dodany od 1973 r. (kopie obiektu z 1984 r.), kiedy Libia go zajęła.
- Usunięte 61 kategorii, które po poprawkach zostały puste (m.in. `afryka-1994…2019`, `indochiny-1976…2019`).

Do decyzji użytkownika – **rozstrzygnięte 2026-12-10: NATO, UE, strefy konfliktów i autonomie usunięte** (patrz sekcja o porządkach na górze):
- **NATO i UE** (`nato-rozszerzenie-*`, `nato-albania-chorwacja`, `nato-czarnogora`, `ue-*`, kategoria `sojusze-<rok>`): mapa pokazuje tylko państwa przyjęte od 1999/2004 r., a starych członków nie. Polska wygląda więc inaczej niż Niemcy, a wzór „poziome” myli się ze strefami wpływów. Do usunięcia albo uzupełnienia o wszystkich członków.
- Strefy konfliktów jako „sporne” na całe państwo lub region (Darfur, Republika Środkowoafrykańska, Bośnia 1992–1994, Somalia, Ituri, UNIFIL) oraz autonomie (Gagauzja, Aceh, Bougainville, encje Bośni, Brčko) zostały, choć słownik statusów ich nie przewiduje.

Braki w granicach (nie dodane; Sikkim i Walvis Bay dodane 2026-12-10): bantustany RPA (Transkei 1976, Bophuthatswana 1977, Venda 1979, Ciskei 1981; do 1994), Sikkim jako protektorat Indii 1971–1974, Walvis Bay przy RPA 1990–1993, libijska kontrola północnego Czadu 1983–1987, Siachen pod kontrolą Indii od 1984 (obrys pakistańskiego Kaszmiru go obejmuje), obecność syryjska w Libanie 1976–2005.

## Decyzje terytorialne 31.12.2019 (stan końcowy)

Nieaktualne od 2026-12-10: wpływy USA, Kaszmir, Tajwan, Tybet, Hongkong i Makau, Kurdystan, strefy w Syrii, Jemenie i Libii, Somaliland, Puntland, Dżubaland, Abyei, Mali, Bakassi, Naddniestrze, obszar A/Jerycho/Hebron/Jerozolima Wsch. i Farmy Szeba zostały usunięte.

- **Europa**: Krym (`ukraina-krym`, mapa bazowa od 2014 r. ma go w Rosji) i Donbas jako sporne; Naddniestrze, Abchazja, Osetia Południowa, Kosowo (gw 347, sporne), Cypr Północny i bazy brytyjskie na Cyprze; Petsamo, Południowy Sachalin i Hatay jako dawne aneksje.
- **Bliski Wschód**: Zachodni Brzeg (obszary A, Jerycho, Hebron, Jerozolima Wschodnia), Gaza (Hamas), Golan (okupacja) ze strefą rozdzielenia i Farmami Szeba; Kurdystan iracki; Syria (SDF, strefa turecka, opozycja); Jemen (Huti, władze Hadiego, STC w Adenie); Libia (wschód i zachód).
- **Afryka**: Sahara Zachodnia (na zachód i wschód od wału), Somaliland, Puntland, Dżubaland, Abyei, Kordofan Płd. i Nil Błękitny, północne Mali, Sudan Południowy (konflikt), Bakassi (Kamerun).
- **Azja**: Tajwan i Jinmen (sporne), Tybet, Hongkong i Makau (SAR), Kaszmir (Dżammu i Kaszmir oraz Ladakh od X 2019, Azad Kaszmir i Gilgit), Górski Karabach z okolicami, Czeczenia usunięta od 2009.
- **Terytoria zależne**: Portoryko, departamenty i terytoria Francji (Gujana, Gwadelupa, Martynika, Reunion, Nowa Kaledonia, Polinezja); wpływy USA: Grecja, Turcja, Arabia Saudyjska, Republika Korei, Filipiny.

## Decyzje terytorialne 31.12.1965 (do kontynuacji w 1966; ze sprawdzenia 1957–1965)

- **Afryka**: Kongo – secesja Katangi (`katanga1960`, wygasła I 1963) i Kasai (usunięte 1962); Kamerun Brytyjski w 1961 podzielony kształtem `kamerunPolnocny1961` (poprawiony 2026-12-09: wielokąt od 6,9°N + pas od lon 11°, bo poligon 472 w mapie bazowej obejmuje też południowy pas Kamerunu Północnego z Gembu i Chamba; północ ≈ 47 tys. km²); Bizerta usunięta 1963; Rodezja Południowa `rodezja-poludniowa-1964` (gw 552) z UDI 11.11.1965; Mers el-Kébir (baza FR do 1968), Sidi Ifni (`ifni1959`, Hiszpania).
- **Azja**: Malezja `malezja-federacja-*` (gw 820, bez Singapuru od 1965 – kształt `singapur1965`); Singapur niepodległy od 8.1965; Laos – obszary Pathet Lao/neutralistów (schematycznie), Wietnam Południowy `panstwo-wietnamu-poludnie-*` całe 817; Tybet jako TRA od IX 1965; Kaszmir wg linii z 1949 (bez Hadżi Piru).
- **Europa/Bliski Wschód**: Cypr – bazy brytyjskie (`akrotiri1960`, `dhekelia1960`) i enklawa Kokkina (`kokkina1964`); Jemen Północny – rojaliści (`jemenRojalisci1962`); Aden/Federacja Arabii Południowej `gb-681-*` (gw 6801).
- Ostrzeżenia „bardzo mały obrys” (Mers el-Kébir 13 km², Kokkina 2,9 km²) są zamierzone (jedyne znalezione źródło podaje dla Kokkiny ok. 3,8 km²).
- **Ograniczenie Chiny 1954–1956**: opisy `roc-tajwan-*` i `roc-wyspy-*` wymieniają Mazu i Peskadory (Penghu), ale mapa bazowa nie ma ich poligonów (713 = tylko wyspa Tajwan, lon ≥ 120,0°E; 710 nie ma Mazu), a `geo` obszaru to przecięcie z państwami, więc kształtem ich nie dorysuję. Do naprawy dopiero po zmianie silnika (obszar z samego kształtu) albo osobnymi znacznikami.

## Decyzje terytorialne 31.12.1956 (do kontynuacji w 1957; zebrane ze sprawdzenia 1952–1956)

- **Korea**: od 1953 granica 731/732 z mapy bazowej (linia rozejmu 27.07.1953), bez masek frontu: KRLD `su-731-*` = `{gw:[731]}`, Republika Korei `wplyw-us-732-*` = `{gw:[732]}`. Strefa zdemilitarowana i wyspy zachodnie bez osobnych obrysów.
- **Indochiny**: po Genewie (1954) `drw-*` = `{gw:[816]}`, południe `panstwo-wietnamu-poludnie-*` = `{gw:[817]}` (od 26.10.1955 Republika Wietnamu); Hajfong i rejony Viet Minhu na południu usunięte w 1955. Zostają `pathet-lao-sam-neua-*` (kształty `samNeua1953`, `phongsali1954`; Sam Neua i Phôngsali).
- **Chiny**: `roc-tajwan-*` = `{gw:[713]}`, `roc-wyspy-*` tylko Jinmen (`nacjonalisciJinmen1949`); Dachen ewakuowany II 1955, Mazu poza obrysem. Port Artur usunięty w 1955.
- **Afryka**: Sudan, Maroko (fa-600), Tunezja (fa-616) – nakładki zdjęte w 1956; Tarfaja jako `es-6021-1956` (kod 6021), Togo Brytyjskie `gb-462-*` z `rok:1955` odjęte od Złotego Wybrzeża; Erytrea już w bazowej Etiopii (`erytrea-federacja-*` z `rok:1952`); Federacja Rodezji i Niasy `{gw:[550]}` od 1954.
- **Europa/Bliski Wschód**: Austria (strefy, Wiedeń) i `rfn-*` usunięte w 1955; Porkkala zdjęta w 1956; Saara nadal autonomią pod Francją (do 1.01.1957); strefy Triestu jako administracje Włoch/Jugosławii (od X 1954). Gaza `gaza-*` = `{gw:[6511]}`, okupacja Izraela od XI 1956; nowy `synaj-okupacja-izraelska-1956` (kształt `synajGrudzien1956`, schematyczny, 651 przycięte).
- Do rozważenia w 1957: wycofanie Izraela z Synaju i Gazy (I–III 1957), niepodległość Ghany i Malajów (1957), przyłączenie Saary do RFN (1.01.1957), koniec traktatu brytyjsko-jordańskiego.

## Decyzje terytorialne 31.12.1950 (do kontynuacji w 1951)

Rok 1950 zbudował ChatGPT (agent w VS Code) według [chatgpt-prompt.txt](chatgpt-prompt.txt); sprawdzone i poprawione przez Claude'a (usunięte komentarze „metodologiczne” z opisów). Źródła: `zrodla/1950/` (w tym `uwagi.txt` z uwagami ChatGPT). 138 obszarów, 41 ruchów (30 z wojny koreańskiej, 4 Chiny/Tybet, 4 Indochiny, 3 Indonezja/Birma); fakty sprawdzone przez Claude'a wyszukiwaniem (Port Artur, Zhoushan, Hajnan, Nghĩa Đô, Lào Cai, Czamdo), 67 znaczników z PDF.

- **Korea**: front koreański na 31.12.1950 – kształt `frontKoreanski1950` (okolice 38. równoleżnika); KRLD `su-731-1950` = `{gw:[731,732], przytnij:[front]}`, Republika Korei `wplyw-us-732-1950` = `{gw:[731,732], odejmij:[front]}`. W 1951 front trzeba przesunąć.
- **Chiny**: Hajnan i Xichang usunięte (zdobyte w 1950), Zhoushan ewakuowany; zostają Tajwan (`roc-tajwan`, teraz `{gw:[713]}` z mapy bazowej) i Jinmen (`roc-wyspy`). Nowe: `czamdo-okupacja-1950` (okupacja ChRL w Tybecie, wladca 710 / panstwo 711, kształt `czamdo1950`) – w 1951 po umowie 17 punktów cały Tybet.
- **Bliski Wschód**: Zachodni Brzeg – `rodzaj: czesc` (aneksja jordańska 24.04.1950, kolor szary #b0bec5); Gaza nadal okupacja Egiptu.
- **Afryka**: `somalia-powiernictwo-1950` (włoskie powiernictwo, pasy #66bb6a), Libia i Erytrea nadal pod brytyjskim zarządem (federacja Erytrei z Etiopią – rezolucja ONZ 2.12.1950, wejście w życie 1952).
- **Saara**: zmieniona z okupacji na pasy (#4a7bd8, protektorat/autonomia, konwencje z 3.03.1950).
- **Indochiny**: `drw-1950` ma `przytnij: vietBac1950`, odejmij `deltaRzekiCzerwonej1950` i `mongCai1950`; Wietnam/Laos/Kambodża uznane przez USA i GB.
- **Port Artur**: obiekt `jp-kraj-kwantuński-1950` – ZSRR i ChRL 14.02.1950 uzgodniły zwrot do końca 1952.
- Do uzupełnienia w razie potrzeby: Chandernagore (Indie od 2.05.1950, mapa bazowa już w Indiach), Republika Południowych Moluków (Ambon, XI 1950), zajęcie Tybetu – ruch wojsk (brak, jest tylko obszar).

## Decyzje terytorialne 31.12.1949 (do kontynuacji w 1950)

- **Satelity ZSRR** (`imp-su`, kropki): Polska, Czechosłowacja (od 1948), Węgry, Rumunia, Bułgaria, Albania (od 1948), **NRD `su-265-1949`** (gw 265 minus sektory zachodnie Berlina), **KRLD `su-731-1948`**, Mongolia, baza Port Artur (`jp-kraj-kwantuński`). Jugosławia od rozłamu 1948 bez obiektu.
- **Strefy wpływów** (`wplywy`, poziome): ZSRR – Finlandia; GB – Irak, Egipt, **Jordania** (dawna Transjordania, id `wplyw-gb-663`); USA – Grecja (od 1949 całe 350, DAG pokonana), Turcja, Filipiny, Arabia Saudyjska, **Republika Korei `wplyw-us-732-1948`**.
- **Niemcy**: strefy zachodnie zastąpione nakładką `rfn-1949` (bez `rodzaj`, okupacyjny kolor, krycie 0.4, gw 260 minus `saara1947`); Saara, sektory zachodnie Berlina, strefy Austrii i Wiedeń – nadal okupacje.
- **Chiny**: obszar KPCh usunięty (mapa bazowa 710 = ChRL); bastiony Republiki Chińskiej (`chiny-1949`, #3949ab): Tajwan `{gw:[713], rok:1950}` (od 1950 mapa bazowa ma 713 → nakładka bez `rok` albo usunąć), Hajnan (`hajnan`; zdobyty IV–V 1950), Xichang (upadł III 1950), Zhoushan i Jinmen (Zhoushan ewakuowany V 1950).
- **Bliski Wschód**: `gaza-1948` (okupacja, władca 651) i `zachodni-brzeg-1948` (okupacja, władca 663; w IV 1950 aneksja przez Jordanię → można zmienić `rodzaj` na `aneksja`).
- **Kaszmir**: mapa bazowa 1949 nie ma 7506/7708 (scalone z 750/770) – `kaszmir-indyjski` i `kaszmir-pakistanski` mają `rok:1948`.
- **Indonezja**: suwerenność od 27.12.1949 (850 w mapie bazowej); `nl-851-1949` – Nowa Gwinea Holenderska `{gw:[851], rok:1950}` (od 1950 mapa bazowa ma 851 → bez `rok`).
- **Indochiny**: `drw` (Viet Minh, schematycznie), `ff-815` = Państwo Wietnamu, Laos i Kambodża jako państwa stowarzyszone – nadal `imp-fr`.
- **Oceania/Ameryka**: Nowa Fundlandia w Kanadzie (usunięta), `dom-910-1949` Terytorium Papui i Nowej Gwinei.
- **Afryka**: Libia (Emirat Cyrenajki), Fezzan, Erytrea, Somali – nadal okupacje; rezolucja ONZ z 21.11.1949 (Somali → włoski zarząd powierniczy od 1.04.1950).

## Do zrobienia

- [ ] Użytkownik: obejrzeć 1948–1949 w przeglądarce (Gaza/Zachodni Brzeg, Kaszmir, zasięg KPCh 1948, RFN/NRD, bastiony Republiki Chińskiej, Nowa Gwinea Holenderska).
- [ ] Użytkownik: obejrzeć 1947 w przeglądarce (Pakistan/Kaszmir/Hajdarabad, Triest, Saara, Indonezja, zasięgi KPCh i DAG, nowe kolory posiadłości francuskich).

## Warstwy organizacji (2026-12-13)
- Przycisk „☰ Warstwy” na mapie historycznej: 24 organizacje/traktaty z członkostwem zależnym od roku (ikony na krajach, licznik członków w danym roku; organizacje bez członków w danym roku są ukryte).
- Dane: `dane/organizacje.json` generuje `narzedzia/robocze/organizacje.js` (tabela gwcode → lata; zmiany robić w skrypcie i uruchomić go ponownie). Daty z pamięci modelu – do weryfikacji.
- Silnik: opcja `organizacjePlik` w `index.html`, pole `czlonkowie` (`{kod:[[od,do],...]}`); kopia silnika sprzed zmiany: `wspolne/_kopie/silnik-2026-12-13-przed-organizacjami-w-czasie.js`.
- To warstwa ikon, NIE obiekty `obszar` (zasada statusów).

## Ruchy z kalendariów wojsk 1950–2019 (2026-12-13)
- Źródło: 5 PDF „Kalendarium ruchów wojsk” (1950–53, 1954–68, 1969–79, 1980–95, 1996–2019). 588 wpisów → 588 obiektów `ruch` (po jednym na wpis), nazwa/data/opis 1:1 z PDF, `trasa` i `miejsceRegion` = pole „Miasto/region” z PDF.
- Znacznik źródła: `zrodloInformacji: "dokument-ruchy-<rok>"` (odrębny od `dokument-<rok>` znaczników, żeby `import-znacznikow.js` ich nie kasował). Rok = rok początku daty.
- Kategorie: `ruchy-<region>-<rok>` (korea, chiny, indochiny, azja, bliski-wschod, afryka, europa, ameryki, swiat), nadrzędna `nad-wojsko`.
- Skrypty: `ruchy-dokument-wyciag.js <5 PDF>` → `robocze/ruchy-dokument/wpisy-<rok>.json`; `import-ruchow-dokument.js <rok>…|--wszystkie [--sucho]` czyta `zrodla/<rok>/ruchy-dokument.txt` (`nr | strona | region | trasa | państwa`), trasy z makr `szlaki.json` (`~NAZWA`, `~!NAZWA`). Powtórne uruchomienie zastępuje tylko obiekty z tym znacznikiem (zachowuje ręczny wygląd).
- Współrzędne tras są przybliżone (z pamięci modelu) – do weryfikacji. Nie ustawiono `symbol`/`rodzajRuchu` (do `dopasuj-wyglad.js` / ręcznie). Nowe strony mają kolory w `zasady.json`.
- Stare własne ruchy w tych latach NIE zostały usunięte; część dubluje wpisy z PDF (np. 1950 Hainan/Zhoushan, 1951 Colombia/Kagnew/1. Dyw. Kaw./27. Bryg., Smith, kanadyjskie niszczyciele; 1956–57 UNEF; 1961 ONUC/Jadotville). Ostrzeżenia sprawdz.js o kolorach dotyczą tych starych ruchów.

## Ruchy z kalendariów wojsk 1900–1938 (2026-12-13)
- Źródło: 5 PDF (1900–1913, 1914–1915, 1919–1920, 1921–1936, 1937–1938). **542 wpisy → 542 obiekty `ruch`** (1900: 18, 1914: 86, 1915: 84, 1919: 49, 1920: 50, 1937: 34, 1938: 33 itd.). Brak PDF dla 1916–1918, jedyny wpis 1918 to powrót formacji czechosłowackich z Francji (data początku 15.12.1918). Nazwa/data/opis 1:1 z PDF.
- Ten sam mechanizm co 1950–2019: `ruchy-dokument-wyciag.js` (rozszerzony: lata 19xx, numer strony także na początku strony) → `wpisy-<rok>.json`, `zrodla/<rok>/ruchy-dokument.txt`, `import-ruchow-dokument.js <rok>`. Tag `dokument-ruchy-<rok>`. Foldery `zrodla/1905…1938` założone.
- Nowe makra tras w `szlaki.json` (BALTNS, ADRIA, EGEJON, GULFIN, ALEXLEM, KARSUEZ, AUSHK, HKTIAN, SINGDARW, DARWTHU, THUBRIS, INDFREM, FREMSYD).
- Nowe strony i kolory w `zasady.json`: Burowie, Siły międzynarodowe, Zulusi, Serbia, Czarnogóra, Austro-Węgry, Konstytucjonaliści, Maderyści, Villiści, Sonorczycy, Nikaragua, Biali, Afganistan, Estonia, Łotwa, Litwa, Gruzja, Chile, Arabia Saudyjska, Republika Rifu, Związek Południowej Afryki, Nowa Fundlandia.
- Nazwy państw w polu „państwa” muszą istnieć w indeksie: Imperium Osmańskie → Turcja, Cesarstwo Qing → Chiny, Persja → Iran, Cesarstwo Niemieckie → Niemcy; Kolonia Przylądkowa/Natal → Związek Południowej Afryki; Burowie → Transwal/Wolne Państwo Orania.
- Współrzędne tras przybliżone (z pamięci modelu), do weryfikacji w przeglądarce; część miejsc (np. Nanawa, Kabus, Rajakontu, Giedrojcie, Samhorodek) jest orientacyjna.
- Ograniczenie: długość geograficzna trasy musi mieścić się w ±360° (sprawdz.js), więc rejs Wielkiej Białej Floty 1907 kończy się na zachodzie Morza Śródziemnego (37,6°N 0,5°E) zamiast w Hampton Roads.
- Nie ustawiono `symbol`/`rodzajRuchu`; nie tworzono obiektów w latach 1916–1917. W latach 1900–1938 nie było wcześniej własnych ruchów, więc dubli nie ma. `sprawdz.js <rok> --geometria` daje „Bez błędów” dla wszystkich 39 lat (jedyna UWAGA: bardzo mały obrys `chiny-legacje`).
- Do zrobienia: obejrzeć w przeglądarce (trasy morskie, zwłaszcza 1907, 1914 #25/#52/#69, 1919 #11/#14, 1923 #5), ewentualnie `dopasuj-wyglad.js` dla nowych ruchów.

## Wygląd ruchów z kalendariów (2026-12-13)
Na jednorazową prośbę użytkownika wszystkie ruchy z tagiem `dokument-ruchy-<rok>` (1900–1915, 1918–1938, 1950–2019; 1130 szt.) dostały `rodzajRuchu` (kształt) i `grubosc` (wielkość).
Skrypt: `robocze/wyglad-ruchy-dokument.js [--sucho] [--lista]` – reguły po pierwszym słowie nazwy (Przerzut, Wkroczenie, Odwrót/Wycofanie, Rozmieszczenie…) i po słowach kluczowych; grubość: 8 = fronty/grupy armii/wielkie ofensywy, 6 = armie/korpusy/floty/duże desanty, 5 = zwykłe, 4 = dywizje/brygady/oddziały, 3 = pułki/bataliony/pojedyncze okręty/rajdy.
Skrypt nadpisuje wygląd tych ruchów przy każdym uruchomieniu – po ręcznych poprawkach użytkownika NIE uruchamiać ponownie (reimport `import-ruchow-dokument.js` zachowuje ręczny wygląd).

## Gotowe zestawy obiektów (2026-12-13)
W indeksie `dane/obiekty.json` (lista `zestawy`) jest 563 zestawów: 10 dotychczasowych (II wojna światowa) + 553 nowych (47 tys. wpisów, indeks urósł z 0,7 do 6,2 MB).
Źródło: `robocze/zestawy-definicje-1..4.js` (wojny/rewolucje 1900–1945, 1946–1989, 1990–2019, terytoria + tematy w dekadach + państwa), silnik `robocze/zestawy-silnik.js` (dopasowanie po słowach kluczowych w nazwie/regionie/trasie, ramce geograficznej, kategorii, państwach i `zaleznyOd` terytoriów), budowanie: `node mapa-historyczna/narzedzia/robocze/zestawy.js [--sucho] [--bez-pdf]` (robi kopię indeksu, nadpisuje zestawy z definicji po id, zachowuje pozostałe, pomija zestawy z <3 obiektami) i PDF `Zestawy-lista.pdf` w głównym folderze (pdfkit, czcionka Arial).
Wydarzenia = znaczniki + deportacje, ruchy = ruchy wojsk, terytoria = obszary (okupacje, kolonie, protektoraty itd.). Dopasowanie jest automatyczne – zestawy mogą zawierać pojedyncze nietrafione obiekty; poprawia się je w definicjach i uruchamia skrypt ponownie. Nie sprawdzono w przeglądarce (panel „Zestawy” ukrywa zestawy bez obiektów w bieżącym roku).

## Warstwa „Gospodarka” w menu Warstwy (2026-12-13)
Na prośbę użytkownika: osobna warstwa obiektów (poza latami i zestawami) w pliku `dane/gospodarka.json` (ścieżka w `index.html` → `warstwyObiektow`). 248 obiektów w 8 podwarstwach: szlaki handlowe morskie 29, lądowe 4, koleje 22, rurociągi 21 (ruchy), cieśniny i kanały 22, fabryki uzbrojenia 54, złoża surowców 61, elektrownie 35 (znaczniki). Każdy obiekt ma lata (`rok`/`rokDo`) i pole `gospodarka` – okresy z wielkością, produkcją, właścicielem, odbiorcami w % i wskaźnikami; dymek po najechaniu i okno po kliknięciu pokazują okres obejmujący bieżący rok (albo najbliższy).
- Dane: `robocze/gospodarka-pomoc.js` (definicje warstw, kolory, budowa obiektów), `gospodarka-dane-zloza.js`, `gospodarka-dane-przemysl.js`, `gospodarka-dane-szlaki.js`; generator `node mapa-historyczna/narzedzia/robocze/gospodarka.js [--sucho]` (sprawdza id, lata, symbole, rodzaje ruchów, współrzędne, sumy %, ciągłość okresów; robi kopię w `dane/_kopie/`).
- Liczby i trasy są przybliżone (z ogólnej wiedzy modelu), do weryfikacji. Trasy morskie sprawdzone obliczeniowo względem map bazowych (nie przecinają lądu poza kanałami Sueskim i Panamskim oraz ujściem Łaby); koleje i rurociągi nie biegną przez morze poza gazociągami podmorskimi.
- Silnik: obiekty z polem `warstwa` są widoczne tylko przy włączonej warstwie (localStorage `<klucz>-warstwy-obiektow`), niezależnie od kategorii, zestawów i przybliżenia; nie trafiają do panelu „Obiekty na mapie” ani do legendy.
- Nowe w katalogach: 15 symboli w grupie „Gospodarka i zasoby” (`wspolne/symbole.js`), 4 rodzaje ruchów `szlak-morski`, `szlak-ladowy`, `kolej`, `rurociag`, groty `towar`, `kropla`, `stacja` i pole `nakladka` (`wspolne/ruchy.js`, `silnik.js`). Kopie sprzed zmian: `wspolne/_kopie/*-2026-12-13-przed-warstwa-gospodarcza.*`, `dane/_kopie/index-2026-12-13-przed-warstwa-gospodarcza.html`.
- **Rozbudowa (2026-12-13, ta sama data):** na prośbę „dużo więcej znaczników, elektrownie, fabryki, kopalnie w Rosji i Europie” – teraz **594 obiekty w 9 podwarstwach**: szlaki morskie 29, lądowe 4, koleje 22, rurociągi 21, cieśniny i kanały 22, fabryki uzbrojenia 112, **zakłady przemysłowe 78 (nowa podwarstwa `przemysl`: huty, aluminium, samochody, maszyny, stocznie handlowe, chemia, rafinerie)**, złoża i kopalnie 160, elektrownie 146. Nowe pliki danych: `gospodarka-dane-er-elektrownie.js`, `gospodarka-dane-er-zaklady.js`, `gospodarka-dane-er-kopalnie.js` (Rosja/ZSRR i Europa). Nowe surowce (`wegiel-brunatny`, `olow`, `rtec`, `lupki`), rodzaje elektrowni (`pompowa`, `geotermalna`, `wiatrowa`, `sloneczna`) i 5 symboli (`huta`, `fabryka-samochodow`, `zaklady-chemiczne`, `elektrownia-wiatrowa`, `elektrownia-sloneczna`; razem 155 symboli). Współrzędne nowych znaczników sprawdzone względem map bazowych (na lądzie albo 1–3 km od brzegu; na morzu tylko złoża i farmy wiatrowe na Morzu Północnym).
- **Rozsuwanie szlaków morskich:** `robocze/gospodarka-rozsun.js` (wołany przez generator; wyłączenie: `--bez-rozsuwania`). Szlaki, które biegną razem ≥150 km w odległości <30 km w nakładających się latach, dostają osobne „pasy” (co 0,8° w rzucie Merkatora, do ±3), przesunięte równolegle w bok; porty zostają na miejscu, a przy lądzie przesunięcie maleje (sprawdzanie punktów względem mapy bazowej ze środka lat szlaku), w kanałach wynosi 0. Np. Bombaj–Londyn (pas 0) i Zatoka Perska–Europa przez Suez (pas +2) – wspólny odcinek spadł z ok. 9 900 km do ok. 2 800 km (zostały wąskie morza: Bab al-Mandab, Morze Czerwone, Suez, Gibraltar, kanał La Manche). Zmiany przebiegu wprowadza się w `gospodarka-dane-szlaki.js`, nie w wynikowym pliku.
- **PDF z całą warstwą:** `node mapa-historyczna/narzedzia/robocze/gospodarka-pdf.js [plik.pdf]` → `Gospodarka-lista.pdf` w głównym folderze (pdfkit, Arial, ok. 110 stron). Czyta gotowy `dane/gospodarka.json` (po zmianach danych najpierw `gospodarka.js`). Wpis: symbol z `symbole.js` w kolorze z mapy, nazwa, państwo w dzisiejszych granicach (punkt w mapie bazowej 2019, obiekty na morzu → najbliższy ląd; polskie nazwy w `KRAJE_PL`, nowe państwo trzeba tam dopisać – skrypt ostrzega), współrzędne, lata, id, opis i wszystkie okresy (wielkość, produkcja/wydobycie, kto, odbiorcy %, wskaźniki). Części tras (`-1`, `-2`…) są jednym wpisem. Kolejność: podwarstwa → rodzaj (surowiec, typ elektrowni/zakładu) → państwo → nazwa; spis treści i zakładki PDF.

## Porównanie potencjału państw – przycisk „📊 Potencjał” (2026-12-13)
Na prośbę użytkownika, z jego arkusza `Potencjał państw w wojnie 1939-1943.xlsx` (główny folder). Przycisk stoi obok „☰ Warstwy” i jest widoczny tylko w latach, które ma plik danych (na razie 1939–1943); okno otwiera się na roku mapy.
- Dane: `node mapa-historyczna/narzedzia/robocze/potencjal.js [plik.xlsx] [--sucho]` → `dane/potencjal.json` (kopia poprzedniej wersji w `dane/_kopie/`). Na rok: arkusze „Liczby RRRR” (15 wskaźników, kolumny B–P), „Opisy RRRR” (9 opisów), „Źródła i braki RRRR”. Skrypt sprawdza nagłówki kolumn (ostrzega, gdy ktoś je przestawi) i zapisuje pełne nagłówki – okno pokazuje je jako zakres liczb danego roku (np. „1942: straty tylko ZSRR”). Nowy rok = trzy nowe arkusze w tym samym układzie i uruchomienie skryptu.
- Strony państw (Alianci / Oś i jej sojusznicy / Poza blokami) to **opracowanie mapy**, nie arkusza: funkcja `strona()` w skrypcie (ZSRR i Finlandia „poza blokami” 1939–1940, Japonia 1939, Dania 1940; od 1941 ZSRR – Alianci, Finlandia – Oś). Flagi z `flagi/flagi.json` po kodach państw (`GW` w skrypcie).
- Okno: `wspolne/potencjal.js` (styl: sekcja „POTENCJAŁ PAŃSTW” na końcu `wspolne/styl.css`). Widoki: Ranking (jeden wskaźnik; dla wskaźników o wspólnej definicji – suma według stron), Państwa obok siebie (do 4, wszystkie liczby i opisy), Zmiany w latach, Źródła i braki. Kolory stron sprawdzone skryptem validate_palette.js (skill dataviz) na tle okna – nie zmieniać bez ponownego sprawdzenia. Ostatni widok, wskaźnik i wybrane państwa: localStorage `<klucz>-potencjal`.
- **Liczby z jednostką tuż obok** (prośba użytkownika): okno pokazuje wartości przeliczone na skalę tys./mln/mld/bln z jednostką, np. 4207 tys. → „4,207 mln”, 1094 mld $ → „1,094 bln $”, 62 tys. t → „62 tys. t”, 23 → „23%”, 11000 → „11 000 szt.” (do 3 miejsc po przecinku, twarda spacja). Sposób przeliczenia każdego wskaźnika: pole `format` w tablicy `WSKAZNIKI` skryptu (`mnoznik` = jednostka arkusza, `jednostka`, `skaluj: false` dla sztuk i %, `bezSkali` dla ludzi poniżej tysiąca) → funkcja `wartosc()` w `wspolne/potencjal.js`. Dymki pokazują też liczbę tak jak w arkuszu („w arkuszu: 4207 tys.”). Kopia okna sprzed zmiany: `wspolne/_kopie/potencjal-2026-12-13-przed-jednostkami.js`.
- **Liczby z opisów zamiast tekstu** (prośba użytkownika: „wszystkie dane zapisane tekstem zamień na twarde liczby, jak są rozbieżne – przedział”): `robocze/potencjal-z-opisow.js` to ręcznie przepisane liczby z arkuszy „Opisy RRRR” – 56 wskaźników dodatkowych w grupach Siły w operacjach, Marynarka, Straty w kampaniach, Produkcja zbrojeniowa (Harrison), Surowce i gospodarka, Zadłużenie i budżet (waluty krajowe) – razem 783 liczby, każda z zakresem („Kursk, 5 VII”, „IX 1939”), oraz 32 przedziały „od–do” zamiast liczb arkusza tam, gdzie źródła się różnią (np. Niemcy 1941 samoloty 2770–4389; liczba arkusza zostaje w `arkusz` i w dymku), 2 puste pola uzupełnione z opisów (ropa Japonii i Kanady 1940) i uwagi do liczb arkusza (`uwagi`, z kolumny „Zastrzeżenia”). `potencjal.js` łączy to z arkuszem i ostrzega, gdy liczba arkusza wypada poza przedział. Okno: w „Państwa obok siebie” liczby z opisów zamiast akapitów (tekst opisów schowany pod przyciskiem na dole, „Rola w wojnie” zostaje tekstem); ranking i paski tylko dla wskaźników `porownywalny` (arkusz + produkcja Harrisona). Pominięte świadomie: liczby innych lat w nawiasach (są w swoich latach), lata bez wiersza w arkuszu (USA 1940, Rumunia 1939–1940, Belgia 1939), produkcja Włoch „za całą wojnę”, wyliczone proporcje („8 razy”, „spadek o 27%”). **Po zmianie opisów w arkuszu trzeba poprawić `potencjal-z-opisow.js`.** Kopie sprzed zmiany: `robocze/_kopie/potencjal-2026-12-13-przed-liczbami-z-opisow.js`, `wspolne/_kopie/*-2026-12-13-przed-liczbami-z-opisow.*`.
- Silnik (`silnik.js`): opcja `potencjal` (ścieżka pliku), przycisk `#potencjal-przycisk` w `#warstwy .warstwy-rzad`, zdarzenie `mojamapa:rok` przy każdej zmianie roku, start `MojaMapaPotencjal.start(...)`. `index.html` wczytuje `../wspolne/potencjal.js` przed silnikiem. Kopie sprzed zmian: `wspolne/_kopie/*-2026-12-13-przed-potencjalem.*`, `dane/_kopie/index-2026-12-13-przed-potencjalem.html`.
