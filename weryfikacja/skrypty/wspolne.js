// Wspólne funkcje weryfikacji. Tylko CZYTA pliki mapy; zapisuje wyłącznie w weryfikacja/.
const fs = require('fs'), path = require('path');
const GLOWNY = path.join(__dirname, '..', '..');
const DANE = path.join(GLOWNY, 'mapa-historyczna', 'dane');
const WYNIKI = path.join(GLOWNY, 'weryfikacja');
const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
// Kategoria = kolor znacznika (tak jak w legendzie mapy).
const KATEGORIE = {
  '#ffd740': 'Polityka i dyplomacja', '#ff5252': 'Działania zbrojne',
  '#367ef2': 'Represje i zbrodnie', '#69f0ae': 'Ruch oporu, podziemie, PSZ',
  '#ea80fc': 'Nauka i technika', '#ffab40': 'Katastrofy i klęski',
  '#d4e157': 'Gospodarka i surowce', '#40c4ff': 'Wydarzenia na morzu',
  '#80cbc4': 'Kultura i sport'
};
function wczytaj() {
  const w = [];
  for (const p of json(path.join(DANE, 'obiekty.json')).pliki) {
    json(path.join(DANE, p.plik)).obiekty.forEach(o => {
      if (o.typ === 'znacznik') w.push({ ...o, _plikRok: p.od, _plik: 'mapa-historyczna/dane/' + p.plik, _kategoria: KATEGORIE[o.kolor] || 'INNY KOLOR' });
    });
  }
  return w;
}
module.exports = { fs, path, GLOWNY, DANE, WYNIKI, KATEGORIE, json, wczytaj };
