# Statusy państw i granice 1900–2019 – instrukcja krok po kroku

Cel: dla każdego roku 1900–2019 ustawić warstwę terytorialną: kolonie, terytoria zamorskie, protektoraty, mandaty, dominia, państwa satelickie, okupacje i aneksje (bez stref wpływów, sojuszy i terytoriów spornych – decyzja z 2026-12-10). Pracuje ChatGPT, skrypty wczytują i sprawdzają. Ruchów wojsk i znaczników tu nie robisz. Opisy są wstępne i krótkie, bo później zastąpisz je zweryfikowanymi.

Ten plik uzupełnia [INSTRUKCJA-CHATGPT.md](INSTRUKCJA-CHATGPT.md) (jeden rok od początku do końca, w tym poprawki po błędach). Prompt dla ChatGPT: [chatgpt-prompt-statusy.txt](chatgpt-prompt-statusy.txt). Polecenia uruchamiaj w terminalu w głównym folderze repozytorium (`Terra Historica`).

---

## Stan wyjściowy (sprawdzony 9.12.2026)

| Lata | Mapa bazowa `granice/<rok>.json` | Obszary `dane/obiekty/<rok>.json` | Etap |
|---|---|---|---|
| 1900–1938 | jest | brak plików | **C** – od zera |
| 1939–1950 | jest | gotowe (130–170 obszarów) | nic, to punkt wyjścia |
| 1951–1988 | jest | tylko 7 obszarów (satelity ZSRR) | **A** |
| 1989–1990 | jest | po 1 obszarze | **A** |
| 1991–2019 | jest | brak plików | **B** |

Skrypty idą tylko do przodu: eksport bierze stan z `rok-1`, a obszary kopiują się z roku poprzedniego. Dlatego lata rób po kolei, a nie wyrywkowo.

Co pokazuje mapa bazowa: każdy rok ma ok. 150–180 państw **i terytoriów z własnymi kodami** (np. w 1900 r. Kolonia Przylądkowa 561, Algieria 615, Buchara 7020). Obszar `{"gw":[615]}` z wzorem „pasy” koloruje takie terytorium jako kolonię. Dlatego prompt każe rozstrzygnąć status **każdego kodu** z sekcji 3 danych roku.

---

## KROK 0 – jednorazowe przygotowanie (ok. 15 minut)

1. **Commit w gicie** przed zaczęciem (skrypty robią też własne kopie w `dane/_kopie/`).
2. **ChatGPT → nowy Projekt „Mapa – statusy 1900–2019”** (osobny od poprzedniego, żeby stary prompt się nie mieszał).
3. W polu **Instructions** projektu wklej:
   > Jesteś redaktorem mapy historycznej. Zawsze stosuj dokładnie instrukcję z pliku chatgpt-prompt-statusy.txt. Fakty podawaj tylko, gdy jesteś ich pewien; wątpliwości zapisuj w uwagi.txt. Odpowiedź zapisuj jako plik tekstowy do pobrania w formacie „@@@ PLIK …”, a gdy to niemożliwe, w jednym bloku kodu.
4. Do plików projektu wgraj `mapa-historyczna/narzedzia/chatgpt-prompt-statusy.txt`.
5. Wybierz najmocniejszy tryb z rozumowaniem dostępny w Pro (Thinking / Pro).
6. **Plan zmian (najtańszy sposób na uniknięcie błędów).** W nowym czacie wyślij osobno dla każdej dekady (1900–1909, 1910–1919, … 2010–2019):
   > Podaj chronologicznie wszystkie zmiany statusu państw i granic w latach 1900–1909 (zmieniaj dekadę): niepodległość kolonii, mandaty i protektoraty, aneksje, okupacje, państwa satelickie, rozpady i połączenia państw. Dla każdej zmiany: rok i data, terytorium, stary i nowy status. Na końcu wypisz lata, w których NIC się nie zmieniło. Pisz tylko to, czego jesteś pewien; resztę oznacz jako niepewne.
   Zapisz każdą odpowiedź w `mapa-historyczna/narzedzia/robocze/chatgpt/plan-<dekada>.txt`. Posłuży do wychwytywania pomyłek i do pomijania lat „pustych”.

---

## ETAP A – lata 1951–1990 (kontynuacja od 1950)

Punkt wyjścia: stan z 1950 oraz sekcja „Decyzje terytorialne 31.12.1950” w [STAN.md](STAN.md). Pierwszy rok: 1951.

**Dla każdego roku `R` (przykład 1951):**

1. Wygeneruj dane:
   ```
   node mapa-historyczna/narzedzia/eksport-dla-chatgpt.js 1951
   ```
   Powstaje `mapa-historyczna/narzedzia/robocze/chatgpt/dane-1951.txt`.
2. **Nowy czat** w Projekcie. Załącz `dane-1951.txt`. Dla roku 1952 i dalszych **wklej też `uwagi` z poprzedniego roku**. Wyślij:
   > Rok 1951. Przygotuj pliki: obszary.txt, ksztalty.json (jeśli potrzebne), kategorie-dodatek.txt (jeśli potrzebne), uwagi.txt. Uwzględnij wszystkie zmiany statusu i granic do 31 grudnia 1951 r. Rozstrzygnij status każdego kodu z sekcji 2. Opisy krótkie. Bez ruchów wojsk.
   Jeśli według planu zmian rok jest „pusty” (nic się nie zmieniło), pomiń ChatGPT i użyj skrótu opisanego niżej.
3. Pobierz odpowiedź (albo skopiuj cały blok kodu) i zapisz jako `mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1951-1.txt`.
4. Wczytaj ją. Najpierw próba bez zapisu:
   ```
   node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1951 mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1951-1.txt --ponownie --sucho
   ```
   Gdy raport pokazuje **GOTOWE**, powtórz to samo polecenie **bez `--sucho`**. Próba na sucho nie zapisuje indeksu, więc jeśli ChatGPT dodał nową kategorię, może zgłosić jej brak. Wtedy wczytaj od razu bez `--sucho` (kopie zapasowe powstają automatycznie). Nie łącz `--sucho` z `--dopisz`.
   `--ponownie` jest potrzebne tylko w latach 1951–1990, bo te lata mają już po kilka obszarów. W etapach B i C go nie używaj.
5. **SĄ BŁĘDY** → skopiuj sekcję BŁĘDY z raportu do tego samego czatu i napisz: „Popraw te błędy. Wypisz pełną, poprawioną wersję pliku, którego dotyczą, w tym samym formacie.” Zapisz jako `odpowiedz-1951-1b.txt` i wczytaj ponownie. Drobny błąd (jedno id, przecinek) szybciej poprawisz ręcznie w `mapa-historyczna/zrodla/1951/obszary.txt`.
6. W ChatGPT zostaw `uwagi.txt` tego roku, bo wkleisz go w kroku 2 następnego roku.

**Za długa odpowiedź (ucięta):** poproś o dwie części („część 1: Afryka i Azja, część 2: reszta”) i drugą wczytaj z `--dopisz` zamiast `--ponownie`.

**Rok bez zmian (skrót bez ChatGPT).** Zapisz plik `odpowiedz-<rok>-1.txt` o treści:
```
@@@ PLIK obszary.txt
# bez zmian
@@@ KONIEC
```
i wczytaj go tą samą komendą. Skrypt skopiuje obszary z poprzedniego roku. Tego wariantu nie sprawdzałem, więc za pierwszym razem użyj `--sucho` i zajrzyj do raportu.

---

## ETAP B – lata 1991–2019

Procedura identyczna jak w etapie A, z trzema różnicami:
- **Bez `--ponownie`** (te lata nie mają jeszcze plików).
- W kroku 2 dopisz do wiadomości: „Pamiętaj o rozpadzie ZSRR i Jugosławii, okupowanych terytoriach (Palestyna, Sahara Zachodnia, Cypr Północny, Abchazja i Osetia Południowa od 2008 r., Krym i Donbas od 2014 r.) i terytoriach zamorskich. Terytoriów spornych i państw nieuznawanych bez obcej okupacji nie dodawaj.”
- Granice państw rysuje mapa bazowa. Obszarami opisujesz tylko to, czego ona nie pokazuje: kontrolę faktyczną, okupacje, spory i terytoria zależne.

---

## ETAP C – lata 1900–1938 (budowa od zera)

Najpierw **rok 1900** (jedyny rok bez poprzednika):

1. `node mapa-historyczna/narzedzia/eksport-dla-chatgpt.js 1900` (sekcja 1 będzie pusta, a sekcja 2 napisze „brak mapy bazowej 1899” – to normalne).
2. Zrób wzór formatu z gotowego 1939:
   ```
   node mapa-historyczna/narzedzia/kopiuj-obszary.js 1939 --lista
   ```
   Wynik (lista obszarów 1939) skopiuj do pliku tekstowego.
3. Nowy czat. Załącz `dane-1900.txt` i plik z listą 1939. Wyślij:
   > Rok 1900 – rok startowy, sekcja 1 jest pusta. Zbuduj pełny stan z 31 grudnia 1900 r.: dla każdego kodu z sekcji 3, który nie był w pełni niepodległy, dodaj obiekt (kolonie, protektoraty, państwa zależne). Dołączona lista z 1939 r. służy tylko jako wzór formatu i nazw, nie przenoś jej stanu. Przygotuj część 1: Afryka i Ameryki. Pliki: obszary.txt, ksztalty.json (jeśli potrzebne), kategorie-dodatek.txt (nowe kategorie imperiów: imp-de, imp-ot, imp-at, imp-ru itd.), uwagi.txt.
   Potem: „Część 2: Azja, Oceania i Europa. Tylko obszary.txt i uwagi.txt, kategorie z części 1 już zadeklarowane.”
4. Zapisz jako `odpowiedz-1900-1.txt` i `odpowiedz-1900-2.txt`. Wczytaj:
   ```
   node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1900 mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1900-1.txt
   node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1900 mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1900-2.txt --dopisz
   ```
   Nie używaj `--sucho` razem z `--dopisz`: tryb „na sucho” też zapisuje pliki źródłowe, więc druga część dopisałaby się dwa razy. Pierwsza część musi przejść bez błędów, zanim wczytasz drugą.
5. Błędy popraw jak w kroku 5 etapu A.

**Lata 1901–1938:** po kolei jak w etapie A (bez `--ponownie`). Zmian jest dużo: wojny kolonialne, I wojna światowa, mandaty Ligi Narodów od 1920 r., rozpad imperiów, ZSRR, aneksje lat 30. Uwaga: przed 1910 r. mapa bazowa ma odrębne kody kolonii południowoafrykańskich (561–564), a potem Związek Południowej Afryki.

**Złączenie z 1939.** Gdy skończysz 1938, porównaj go z gotowym 1939:
```
node mapa-historyczna/narzedzia/kopiuj-obszary.js 1938 --lista
node mapa-historyczna/narzedzia/kopiuj-obszary.js 1939 --lista
```
Różnice mają odpowiadać zmianom z 1939 r. (kolonie, rozbiór Czechosłowacji itp.). Jeśli coś nie pasuje, popraw rok 1938 (albo wcześniejszy), a **1939 zostaw w spokoju: nigdy nie używaj na nim `--ponownie` ani `--nadpisz`**, bo jest dopracowany ręcznie.

---

## KONTROLA I PODGLĄD

- Kontrola jednego roku: `node mapa-historyczna/narzedzia/sprawdz.js 1951 --geometria` (musi dać „Bez błędów”).
- Wszystkie lata naraz (PowerShell): `1951..1990 | ForEach-Object { node mapa-historyczna/narzedzia/sprawdz.js $_ --geometria }`
- Obejrzyj w przeglądarce (`mapa-historyczna/index.html`) lata przełomowe: 1900, 1914, 1919, 1939, 1960, 1991, 2014, 2019. Sprawdź, czy kolonie i satelity nie wychodzą poza kraje i czy legenda ma spójne kolory.
- Porównuj z planem zmian z kroku 0.6 i z `uwagi.txt`. Skrypty wykrywają błędy formatu i geometrii, nie błędy faktów.
- Claude'a („sprawdź i dopracuj <rok>”) wołaj tylko, gdy skrypt zgłasza błędy geometrii albo zasięg wygląda źle. Wtedy napisz też, że opisów i statusów nie dopracowujesz.

## PÓŹNIEJ – zastępowanie opisów i statusów

Gdy będziesz gotowy na dłuższe, zweryfikowane opisy, użyj [chatgpt-weryfikacja-prompt.txt](chatgpt-weryfikacja-prompt.txt). Zmieniasz wtedy tylko pola `status` i `opis`, a geometria zostaje.

## Pułapki

- **Nie nadpisuj 1939–1950** ani żadnego roku, który dopracowałeś ręcznie (`--ponownie` i `--nadpisz` kasują ręczne zmiany).
- **Kody GW** mają być z sekcji 3 danych danego roku. ChatGPT najczęściej myli się przy kodach kolonii i państw, które zmieniały kod.
- **Kształty stref** (np. Krym, Sudetenland, strefy okupacyjne) to najsłabsza strona ChatGPT. Prośby o poprawkę opisuj słowami („przesuń granicę na wschód od…”).
- Nowa kategoria nie może zostać pusta, a id nie mogą się dublować (skrypt zgłosi błąd).
- Eksport (`eksport-dla-chatgpt.js`) bierze „decyzje z poprzedniego roku” z STAN.md. Zamiast tego wklejasz `uwagi` poprzedniego roku do czatu.

## Orientacyjny nakład pracy

ok. 108 lat do zbudowania (1951–2019 i 1900–1938). Lata „puste” według planu nie wymagają ChatGPT. Najwięcej pracy: rok 1900, dekolonizacja (1945–1975) i rozpady państw (1989–1993). Najtańszy rytm to jeden rok w jednym czacie i nowy czat co rok albo co kilka lat z wklejonymi `uwagi`.
