// Ruchy wojsk z kalendariów „Kalendarium ruchów wojsk” (PDF 1950–2019), krok 1:
// PDF-y -> narzedzia/robocze/ruchy-dokument/wpisy-<rok>.json (tekst 1:1, numeracja nr w obrębie roku wg daty początku).
// Użycie: node mapa-historyczna/narzedzia/ruchy-dokument-wyciag.js "<plik1.pdf>" "<plik2.pdf>" ...
const fs = require('fs');
const path = require('path');
const { linieZPdf, wpisyZLinii } = require('./pdf-wpisy');
const { ROBOCZE, zapiszJson } = require('./wspolne');

const FOLDER = path.join(ROBOCZE, 'ruchy-dokument');

// Rok początku wydarzenia = pierwszy czterocyfrowy rok w polu „Data” (np. „Pierwsze miesiące 1996 r. – 5 maja 1996 r.” -> 1996).
// Gdy w dacie jest tylko jeden rok, a miesiące „cofają się” (np. „grudnia – stycznia 1996”), rok początku to rok − 1.
const MIESIACE = ['stycz', 'lut', 'mar', 'kwie', 'maj', 'czerw', 'lip', 'sierp', 'wrze', 'paźdz', 'listop', 'grud'];
function rokPoczatku(data) {
  const lata = (data.match(/\b(19\d\d|20[0-2]\d)\b/g) || []).map(Number);
  if (!lata.length) return null;
  const nr = MIESIACE.map(m => data.toLowerCase().indexOf(m));
  const m = [...data.toLowerCase().matchAll(/(stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|paźdz|listop|grud)/g)].map(x => MIESIACE.indexOf(x[1]));
  if (new Set(lata).size === 1 && m.length >= 2 && m[0] > m[m.length - 1]) return lata[0] - 1;
  return lata[0];
}

(async () => {
  const pliki = process.argv.slice(2);
  if (!pliki.length) { console.error('Użycie: node ruchy-dokument-wyciag.js "<plik.pdf>" ...'); process.exit(1); }
  const wszystkie = [];
  for (const plik of pliki) {
    let linie = await linieZPdf(plik);
    // numer strony (stopka) = ostatnia linia strony zawierająca same cyfry
    const ostatnie = {};
    linie.forEach((l, i) => { ostatnie[l.strona] = i; });
    const pierwsze = {};
    linie.forEach((l, i) => { if (!(l.strona in pierwsze)) pierwsze[l.strona] = i; });
    const stopki = new Set([...Object.values(ostatnie), ...Object.values(pierwsze)].filter(i => /^\d{1,3}$/.test(linie[i].t)));
    linie = linie.filter((_, i) => !stopki.has(i));
    const wpisy = wpisyZLinii(linie);
    console.log(path.basename(plik), '->', wpisy.length, 'wpisów');
    for (const w of wpisy) wszystkie.push({ ...w, plik: path.basename(plik) });
  }
  const wgRoku = {};
  const bezRoku = [];
  for (const w of wszystkie) {
    const r = rokPoczatku(w.data);
    if (!r) { bezRoku.push(w); continue; }
    (wgRoku[r] = wgRoku[r] || []).push(w);
  }
  if (bezRoku.length) console.log('UWAGA – bez roku w dacie:', bezRoku.map(w => w.nazwa));
  fs.mkdirSync(FOLDER, { recursive: true });
  let razem = 0;
  for (const rok of Object.keys(wgRoku).sort()) {
    const lista = wgRoku[rok].map((w, i) => {
      const { nr, strona, typ, kto, trasa, ...reszta } = w;
      return { nr: i + 1, ...reszta };
    });
    zapiszJson(path.join(FOLDER, `wpisy-${rok}.json`), lista);
    razem += lista.length;
    console.log(rok, lista.length);
  }
  console.log('Razem', razem);
})().catch(e => { console.error(e); process.exit(1); });
