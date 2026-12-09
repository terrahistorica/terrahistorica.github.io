# Stan pracy – lata 1947–1965 (granice i ruchy gotowe do 1949)

Aktualizowany po każdym etapie. Po `/clear` wystarczy napisać „kontynuuj” – Claude czyta ten plik i [ZASADY.md](ZASADY.md).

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
