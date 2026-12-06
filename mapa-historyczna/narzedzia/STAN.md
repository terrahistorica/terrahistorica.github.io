# Stan pracy – rok 1945

Aktualizowany po każdym etapie. Po `/clear` wystarczy napisać „kontynuuj” – Claude czyta ten plik i [ZASADY.md](ZASADY.md).

## Rok 1945 – gotowy (548 obiektów, `sprawdz.js 1945 --geometria` bez błędów)

- [x] 240 znaczników z dokumentu (211 wpisów PDF, opisy 1:1) – `zrodla/1945/znaczniki.txt`
- [x] Własne obiekty (opisy do 3 zdań) – `zrodla/1945/ruchy.txt`: 125 ruchów wojsk, 24 deportacje/wypędzenia/marsze śmierci, 25 własnych znaczników
- [x] Warstwa terytorialna na 31.12.1945 – 134 obszary: `zrodla/1945/obszary.txt` (53 usunięte, 25 zmienionych, 29 nowych) + 20 kształtów w `zrodla/1945/ksztalty.json`
- [x] Kategorie: 19 kategorii `*-1945` (m.in. nowe okupacja-niemiec, okupacja-europa, okupacja-azji, afryka)

Kopie sprzed zmian: `dane/_kopie/2026-12-04-przed-*-1945*`.

## Decyzje terytorialne 31.12.1945 (do kontynuacji w 1946)

- Niemcy: 4 strefy (USA, GB, Francja, ZSRR) + 3 zachodnie sektory Berlina; Brema/Bremerhaven = enklawa USA.
- Austria: 4 strefy + Wiedeń jako jeden obszar czterech mocarstw (bez scalania z żadnym państwem).
- Julijska Kraina: strefa A (Triest, Gorycja, Pola – USA/GB), strefa B i Fiume (administracja jugosłowiańska). Bornholm – okupacja radziecka (do 5.04.1946).
- Dodekanez – administracja brytyjska; Hatay, Islandia, Irak, Iran (2 strefy), Libia, Fezzan, Erytrea, Somali – jak w 1944 z nowymi opisami.
- Bez obiektów: Polska (mapa bazowa ma już nowe granice), Czechosłowacja, Węgry, Rumunia, Bułgaria, Jugosławia, kraje Beneluksu, Dania, Norwegia.
- Azja: Japonia – okupacja USA (SCAP), Okinawa/Riukiu osobno; Korea podzielona na 38. równoleżniku; Mandżuria i Płd. Sachalin – okupacja ZSRR; Port Artur/Dalian – baza radziecka (imp-su); Tajwan – zarząd Chin (czesc).
- Indochiny: północ od 16. równoleżnika – okupacja chińska (rząd DRW w opisie); południe Wietnamu, Laosu i Kambodża – pod władzą francuską (kat. wolna-francja); ziemie zajęte przez Tajlandię zostają do 1946.
- Indonezja: Republika (Jawa i Sumatra) jako obszar bez scalania; reszta – kolonia holenderska (NICA).
- Kolonie brytyjskie odzyskane: Malaje i Singapur, Borneo, Hongkong, Birma (całość), Andamany w Indiach; Timor – Portugalia; Filipiny – Wspólnota (USA).
- Kuryli nie dodano – mapa bazowa nie ma ich jako lądu japońskiego.

## Do zrobienia

- [ ] Użytkownik: obejrzeć 1945 w przeglądarce (strefy w Niemczech i Austrii, Berlin, Korea, Indochiny, Indonezja).
- [ ] Następny rok: PDF do `zrodla/` i `/rok 1946 "<plik.pdf>"`.
