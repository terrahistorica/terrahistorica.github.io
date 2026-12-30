# Budowa roku z pomocą ChatGPT – instrukcja krok po kroku

Cel: ChatGPT (Pro) pisze pliki źródłowe roku (granice, okupacje, satelity, kolonie, ruchy wojsk), a skrypty je wczytują i sprawdzają. Claude jest potrzebny dopiero do poprawek i końcowego przeglądu.

Wszystkie polecenia uruchamiaj w terminalu z **głównego folderu repozytorium** (`Terra Historica`, nie `mapa-historyczna`). Pliki pomocnicze lądują w `mapa-historyczna/narzedzia/robocze/chatgpt/`.

---

## Jednorazowo: przygotowanie ChatGPT

1. W ChatGPT utwórz **Projekt** (np. „Mapa historyczna”). Jeśli nie masz projektów, użyj zwykłego czatu i wgrywaj te same pliki za każdym razem.
2. W polu **Instructions** projektu wklej:
   > Jesteś redaktorem mapy historycznej. Zawsze stosuj dokładnie instrukcję z pliku chatgpt-prompt.txt. Fakty podawaj tylko, gdy jesteś ich pewien. Odpowiedź zapisuj jako plik tekstowy do pobrania w formacie „@@@ PLIK …”, a gdy to niemożliwe – w jednym bloku kodu.
3. Do **plików projektu** wgraj:
   - `mapa-historyczna/narzedzia/chatgpt-prompt.txt` – pełna instrukcja formatu (już gotowa),
   - `mapa-historyczna/narzedzia/robocze/chatgpt/miejsca.txt` – słownik miejsc. Wygeneruj go poleceniem z kroku 1 poniżej; odświeżaj co kilka lat (rośnie z każdym rokiem).
4. Wybierz najmocniejszy tryb z rozumowaniem dostępny w Pro (Thinking / Pro). Tańsze tryby częściej mylą daty i format.

---

## Dla każdego roku (przykład: 1950)

Warunek: poprzedni rok (1949) jest gotowy w `dane/obiekty/1949.json`.

### Krok 1 – wygeneruj dane roku
```
node mapa-historyczna/narzedzia/eksport-dla-chatgpt.js 1950
```
Powstają `dane-1950.txt` (ok. 45 KB: stan z końca 1949, zmiany mapy bazowej, kody państw, wydarzenia 1950 z kalendarium, kategorie, strony) i `miejsca.txt`.

### Krok 2 – część 1: granice (obszary)
Nowy czat w projekcie → załącz `dane-1950.txt` → wyślij:
> Rok 1950, część 1. Przygotuj pliki: obszary.txt, ksztalty.json, kategorie-dodatek.txt, strony.txt, uwagi.txt. Zgodnie z instrukcją. Uwzględnij wszystkie zmiany terytorialne i statusowe, które nastąpiły do 31 grudnia 1950 r., oraz sekcję 4 pliku danych.

Pobierz plik odpowiedzi (albo skopiuj cały blok kodu) i zapisz jako:
`mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1950-1.txt`

### Krok 3 – wczytaj
```
node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1950 mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1950-1.txt
```
Skrypt sam: zapisze pliki w `zrodla/1950/`, dopisze kategorie i strony, skopiuje obszary z 1949, zastosuje zmiany i uruchomi kontrolę geometrii. Na końcu wypisze:
- **GOTOWE** → przejdź do kroku 5,
- **SĄ BŁĘDY** → krok 4. Nic z danych nie zostało wtedy zapisane (można bezpiecznie powtarzać).

Raport trafia też do `robocze/chatgpt/raport-1950.txt`.

### Krok 4 – poprawki po błędach
Skopiuj z raportu sekcję **BŁĘDY** do tego samego czatu z ChatGPT i napisz:
> Popraw te błędy. Wypisz pełną, poprawioną wersję pliku (plików), którego dotyczą, w tym samym formacie.

Zapisz odpowiedź jako `odpowiedz-1950-1b.txt` i wczytaj ponownie tą samą komendą (z nową nazwą pliku). Plik z tej samej nazwy zostanie zastąpiony (poprzednia wersja ląduje w `.bak`).

Jeśli błąd jest drobny (jedno id, jeden przecinek), szybciej poprawisz go ręcznie w `zrodla/1950/obszary.txt` lub `ruchy.txt` i uruchomisz skrypt ponownie na tym samym pliku, albo poprosisz o to Claude'a.

### Krok 5 – część 2: ruchy wojsk
W tym samym czacie wyślij:
> Część 2: ruchy.txt (30–60 najważniejszych ruchów wojsk roku 1950, bez powtarzania wydarzeń z sekcji 5). Dołącz kategorie-dodatek.txt, strony.txt i uwagi.txt, jeśli są potrzebne.

Zapisz jako `odpowiedz-1950-2.txt` i wczytaj:
```
node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1950 mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-1950-2.txt
```
Błędy w ruchach (nieznana strona, kategoria, miejsce bez współrzędnych) poprawiasz jak w kroku 4.

**Gdy odpowiedź jest za długa i ChatGPT ją ucina:** poproś o ruchy w dwóch partiach (np. „2a: Azja i Pacyfik, 2b: Europa, Afryka i Ameryki”) i wczytaj drugą z opcją `--dopisz`:
```
node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js 1950 …/odpowiedz-1950-2b.txt --dopisz
```
To samo dotyczy obszarów (`--dopisz` dopisuje polecenia na końcu `obszary.txt`).

### Krok 6 – weryfikacja merytoryczna (ważne!)
Skrypty wykrywają błędy formatu i geometrii, **nie błędy faktów**. Po wczytaniu:
1. Przeczytaj `uwagi.txt` (skrypt wypisuje go w raporcie) – ChatGPT zapisuje w nim, czego nie jest pewien i jakie decyzje podjął sam.
2. Wyrywkowo sprawdź daty i nazwiska w kilku opisach (np. 5 losowych ruchów, wszystkie nowe państwa satelickie i zmiany granic).
3. Obejrzyj rok w przeglądarce (`mapa-historyczna/index.html`): zasięgi, kolory, strzałki ruchów, czy obszary nie wychodzą poza kraje.

### Krok 7 – domknięcie z Claude'em (krótka, tania sesja)
Napisz do Claude'a: „**sprawdź i dopracuj 1950**”. Claude uruchomi pełną kontrolę (`sprawdz.js 1950 --geometria`), przejrzy opisy pod kątem faktów, poprawi kształty i zaktualizuje [STAN.md](STAN.md) o „Decyzje terytorialne 31.12.1950” (to zasila sekcję 4 danych na rok 1951). Dobrze jest przełączyć wtedy model na tańszy: `/model sonnet`.

---

## Rzeczy, o których warto pamiętać

- **Nie nadpisuj ręcznych zmian.** Opcja `--ponownie` (ponowne wczytanie obszarów roku) kasuje ręczne edycje obszarów w `dane/obiekty/<rok>.json`. Przed jej użyciem skopiuj plik roku. Ruchy z ręcznie ustawionym „rodzajem ruchu” i znaczniki z symbolami są zachowywane przy ponownym imporcie.
- **Kopie zapasowe** powstają automatycznie w `dane/_kopie/` przed każdą zmianą.
- **Symbole znaczników i rodzaje ruchów** ustawiasz sam, jak dotąd ([wspolne/SYMBOLE.md](../../wspolne/SYMBOLE.md), [wspolne/RUCHY.md](../../wspolne/RUCHY.md)).
- **Kształty frontów** to najsłabsza strona ChatGPT. Jeśli zasięg wygląda źle, opisz mu słowami, co poprawić („przesuń granicę komunistów na zachód od Xuzhou…”), albo zostaw to Claude'owi w kroku 7.
- **Sekcja 4 danych** (decyzje z poprzedniego roku) bierze się z `STAN.md`. Jeśli Claude nie zaktualizował go po poprzednim roku, ChatGPT dostanie „brak notatki” i będzie opierał się tylko na liście obszarów i zmianach mapy bazowej – wtedy dopisz do czatu własne uwagi o ważnych zmianach roku.
- **Lista komend w skrócie:**
  | Co | Komenda |
  |---|---|
  | dane dla ChatGPT | `node mapa-historyczna/narzedzia/eksport-dla-chatgpt.js <rok>` |
  | wczytanie odpowiedzi | `node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js <rok> <plik> [--dopisz] [--ponownie]` |
  | sama kontrola | `node mapa-historyczna/narzedzia/sprawdz.js <rok> --geometria` |
