# Quizy i krzyżówki

- `index.html` – lista i granie, `edytor.html` – edytor w przeglądarce (działa też na stronie w internecie).
- `dane/quiz-<nazwa>.json`, `dane/krzyzowka-<nazwa>.json` – po jednym pliku na quiz i krzyżówkę.
- `dane/spis.json` – lista plików dla Live Servera. Na stronie w internecie lista bierze się z repozytorium na GitHubie,
  więc pliku dodanego na GitHubie nie trzeba dopisywać do spisu.

## Nowy quiz albo krzyżówka
1. Otwórz edytor, kliknij **+ Nowy quiz** albo **+ Nowa krzyżówka** i wypełnij pola.
2. Krzyżówka: wpisz słowa z określeniami i kliknij **Ułóż krzyżówkę**.
3. Kliknij **Zapisz na GitHub** i zrób trzy pokazane kroki. Edytor nie zna Twojego hasła: zapis zatwierdzasz sam na GitHubie.

Quizy mają te same pola co quizy Studia (`studio/quizy/`), więc plik z jednego miejsca działa w drugim.

## Pliki
`js/dane.js` lista i kontrola plików, `js/gra.js` granie, `js/uklad.js` układanie krzyżówki, `js/uklad-watek.js` to samo w tle,
`js/slowa.js` krótkie słowa wypełniające, `js/edytor.js` edytor.
