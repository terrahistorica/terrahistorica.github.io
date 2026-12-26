# Mocarstwa — przegląd gry i interfejsu

[Widok na komputerze](podglad-komputer.png) · [Widok na telefonie](podglad-telefon.png)

## Co decyduje o wyniku

Gracz zdobywa punkty za zadania. Pierwsze państwo, które zbierze 60 punktów, wygrywa, nawet w środku tury. Potęga określa miejsce w rankingu. Dlatego u góry ekranu zadania mają osobny wskaźnik postępu, a potęga własną wartość. W raporcie kwartalnym każdy cel ma pasek postępu i wartość punktową.

Najważniejszą decyzją gospodarczą jest podział pieniędzy między rozwój, dostawy i działania w bieżącym kwartale. Zakupy z kart docierają z opóźnieniem. Czerwona liczba na pasku magazynu oznacza, że zapas nie wystarczy na dwie tury przy obecnym zużyciu. Na kartach można porównać zapas, pojemność, transporty i zużycie przed złożeniem zamówienia.

## Jak współpracują części gry

| Część | Co sprawdziłem i jakie ma to znaczenie |
|---|---|
| `js/logika.js` | `rozpocznijTure` rozlicza m.in. podatki, budowy i dostawy. `akcja` weryfikuje ruch i sprawdza wykonanie zadań. `dalej` przeprowadza tury komputera do kolejnego gracza. Interfejs nadal korzysta z tych samych funkcji. |
| `js/ai.js` | Komputer rozpatruje propozycje, ocenia potrzeby wynikające z zadań i dzieli środki między rozwój, zamówienia, operacje i dyplomację. Używa tej samej funkcji akcji co człowiek. Zmiany graficzne nie ingerują w jego decyzje. |
| `scenariusze/` i `mapy/` | Scenariusze mają różne identyfikatory państw. Po przejściu między epokami stary cel rozkazów mógł wskazywać nieistniejące państwo. Nowa partia i wczytanie zapisu resetują wybory celów oraz filtry. |
| `js/mapa.js` | Leaflet rysuje terytoria, okupacje, fronty, szlaki i obiekty. Atlas dodaje osobne warstwy siatki i podpisów. Na małej skali część nazw znika, żeby nie nakładały się na znaczniki. Przybliżenie odsłania więcej nazw. |
| `js/interfejs.js`, `js/ikony.js` i `gra.css` | Gra odtwarza okna po wielu działaniach. Karty i sklep zachowują pozycję przewijania przy zakupie. Na wąskim ekranie wiersze większości tabel stają się kartami z podpisami. W rankingu nadal można przewijać kolumny w poziomie. |

## Najważniejsze poprawki w obsłudze

- Wysokość paska zależy od szerokości ekranu i informacji o kryzysie. Panel państwa oraz baner budowy uwzględniają jej aktualną wartość.
- Dziennik można otworzyć również na telefonie. Kliknięcie obcego państwa pokazuje dostępne działania nad statystykami.
- Do nierozpatrzonych ofert można wrócić przez Dyplomację po zamknięciu raportu. Licznik przy przycisku pokazuje liczbę propozycji.
- Róża wiatrów wraca do stolicy. Przycisk obok legendy przełącza podkłady. Zapisany wcześniej wybór ma pierwszeństwo przed nowym atlasem.
- Gra wczytuje Leaflet 1.9.4 lokalnie. Nadal należy ją otwierać przez serwer HTTP, np. Live Server w VS Code.

## Weryfikacja

Przed zmianami i po nich przeszło 195 sprawdzeń z `node narzedzia/testy.js`. Zestaw obejmuje m.in. dwie pełne partie sterowane przez komputer i 3880 losowych ruchów trzech graczy. Wynik potwierdza zgodność z testowanymi zasadami. Ocena balansu państw wymagałaby oddzielnych symulacji na wielu różnych losowaniach.

W Chrome sprawdziłem oba scenariusze i widoki od 320 × 640 do 1536 × 960, w tym układ poziomy. Próby objęły wybór państwa i premii, raport, zakup z karty, sklep, wojsko, negocjacje, wojnę, podgląd stolicy, legendę, ranking, przejście między turami i graczami, eksport i wczytanie JSON oraz wznowienie lokalnego zapisu. Sprawdziłem przełączanie podkładów przy wyłączonej sieci. Pobieranie kafelków Esri i działanie na fizycznych telefonach pozostają niesprawdzone.

## Jak przywrócić poprzedni wygląd

1. Zamknij grę. Jeśli chcesz też zachować stan partii, wcześniej wybierz w menu gry „Zapisz grę do pliku”.
2. W katalogu `moja-mapa` zmień nazwę obecnego folderu `gra-mocarstwa`, np. na `gra-mocarstwa-nowa`.
3. Rozpakuj [archiwum sprzed zmian](mocarstwa-przed-ui-20261217-231830.zip) bezpośrednio do `moja-mapa`. W archiwum jest już folder `gra-mocarstwa`.
4. Otwórz przywrócony `gra-mocarstwa/index.html` przez Live Server i odśwież stronę klawiszami Ctrl+F5.

Archiwum zawiera wszystkie 31 plików katalogu gry sprzed zmian. Sumy SHA-256 porównano z oryginałami przed rozpoczęciem edycji. Zapis rozgrywki w przeglądarce jest przechowywany osobno.
