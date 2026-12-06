# Stan pracy – rok 1946

Aktualizowany po każdym etapie. Po `/clear` wystarczy napisać „kontynuuj” – Claude czyta ten plik i [ZASADY.md](ZASADY.md).

## Rok 1946 – gotowy (245 obiektów, `sprawdz.js 1946 --geometria` bez błędów i ostrzeżeń)

- [x] 73 znaczniki z dokumentu – były już w `dane/obiekty/1946.json` (bez PDF w `zrodla/`, bez `znaczniki.txt`)
- [x] Własne ruchy wojsk (opisy do 3 zdań) – `zrodla/1946/ruchy.txt`: 32 ruchy (Chiny 9, Indochiny 5, Indonezja 3, Japonia 1, Bliski Wschód 8, morze 4, Grecja 1, PSZ 1); bez deportacji i własnych znaczników (użytkownik ich nie zamawiał)
- [x] Warstwa terytorialna na 31.12.1946 – 140 obszarów: `zrodla/1946/obszary.txt` (12 usuniętych, 40 zmienionych, 18 nowych) + 3 kształty w `zrodla/1946/ksztalty.json`
- [x] Kategorie: 8 nowych (`chiny`, `azja`, `bliski-wschod`, `okupacja-niemiec`, `okupacja-europa`, `okupacja-azji`, `afryka`, `wplywy` – z końcówką `-1946`)
- [x] `zasady.json` → nowe strony ruchów: Holandia #ff9800, Iran #a5d6a7, Grecka Armia Demokratyczna #8d6e63

Kopie sprzed zmian: `dane/_kopie/2026-12-06-przed-*-1946`. `obszary.txt` wygenerowano jednorazowym skryptem (poza repo); poprawki rób już bezpośrednio w pliku.

## Decyzje terytorialne 31.12.1946 (do kontynuacji w 1947)

- **Satelity ZSRR** (`imp-su`, kropki #e53935): Polska, Rumunia, Bułgaria + Mongolia, baza Port Artur.
- **Strefy wpływów** (`wplywy-1946`, nowy wzór `poziome`, w legendzie sekcja „Inne obszary”, `zaleznyOd` z dopiskiem „(strefa wpływów)”): ZSRR – Czechosłowacja, Węgry, Jugosławia, Albania, Finlandia (bez Petsamo i Porkkali); GB – Grecja, Irak, Egipt, Transjordania; USA – Filipiny, Arabia Saudyjska, Turcja; komuniści chińscy – 3 schematyczne kształty (`komunisciMandzuria1946`, `komunisciShaanxi1946`, `komunisciPolnoc1946`).
- Usunięte: Bornholm, Iran (obie strefy), okupacja Iraku i Islandii, Tajwan (mapa bazowa 1946 ma go w Chinach), Mandżuria (Sowieci wyszli), chińska okupacja Indochin, ziemie tajskie w Laosie/Kambodży, mandat Transjordanii, Filipiny jako kolonia, Inini (brak kodu 1201).
- Mapa bazowa 1946: Korea = 731/732 (obszary okupacyjne przepięte), Malaje = 820 + Singapur 830 (nowa kolonia `gb-830-1946`), brak 713/7351/1201. Południowy Sachalin = `czesc` ZSRR z `geo: {gw:[7351], rok:1945}`.
- Nowe: Demokratyczna Republika Wietnamu (północ, styl jak Republika Indonezji); Laos i Kambodża w całości francuskie.
- Statusy: stare kolonie francuskie → departamenty zamorskie (19.03.1946); Kamerun, Togo (oba), Tanganika, Ruanda-Urundi, Nowa Gwinea → terytoria powiernicze ONZ (13.12.1946); Afryka Płd.-Zach. – ONZ odrzuciła aneksję.
- Bez zmian geometrii: strefy Niemiec i Austrii (Bizonia dopiero od 1.01.1947), Berlin, Wiedeń, Julijska Kraina, Dodekanez, Libia, Fezzan, Erytrea, Somali, Riukiu, Japonia.

## Do zrobienia

- [ ] Użytkownik: obejrzeć 1946 w przeglądarce (satelity i strefy wpływów, schematyczne strefy KPCh, Korea, Sachalin, DRW).
- [ ] Opcjonalnie: deportacje/wysiedlenia 1946 i własne znaczniki – tylko na polecenie.
- [ ] Następny rok: PDF do `zrodla/` i `/rok 1947 "<plik.pdf>"` (w `zrodla/` leży już „Kalendarium 1947 – po weryfikacji źródłowej”).
