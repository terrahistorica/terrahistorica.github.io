// Lekkie granice pod mapkę wyników w zakładce „Wszystkie wydarzenia”: archiwum/dane/tlo/<rok>.json.
//   node archiwum/narzedzia/tlo-mapy.js
// Czyta mapa-historyczna/lata/<rok>.geojson (po ok. 6 MB) i zapisuje uproszczone kształty bez nazw. Uruchomić po zmianie granic w tych latach.
// Lista lat jest też w archiwum/js/mapa.js (LATA_TLA).
const { execFile } = require('child_process');
const fs = require('fs'), path = require('path');
const LATA = [1900, 1910, 1920, 1930, 1938, 1946, 1955, 1965, 1975, 1985, 1995, 2005, 2026];
const korzen = path.resolve(__dirname, '../..'), wynik = path.join(korzen, 'archiwum/dane/tlo');
const mapshaper = path.join(korzen, 'mapa-historyczna/narzedzia/node_modules/mapshaper/bin/mapshaper');
fs.mkdirSync(wynik, { recursive: true });
const zrob = rok => new Promise((ok, blad) => execFile(process.execPath, [mapshaper, path.join(korzen, `mapa-historyczna/lata/${rok}.geojson`), '-filter-fields', '-simplify', '4%', 'keep-shapes', '-filter-islands', 'min-area=300km2', '-o', path.join(wynik, `${rok}.json`), 'format=geojson', 'precision=0.01', 'force'], e => {
  if (e) return blad(e);
  console.log(rok, (fs.statSync(path.join(wynik, `${rok}.json`)).size / 1e3).toFixed(0) + ' kB'); ok();
}));
(async () => { for (let i = 0; i < LATA.length; i += 4) await Promise.all(LATA.slice(i, i + 4).map(zrob)); })().catch(e => { console.error(e.message); process.exitCode = 1; });
