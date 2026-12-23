// ============================================================================
//  MOCARSTWA – kształty terytoriów dla zasad gry
//  Uruchomienie (w folderze gra-mocarstwa):   node narzedzia/ksztalty.js
//  Czyta mapy/<scenariusz>.geojson i zapisuje scenariusze/ksztalty.js:
//    h – otoczka wypukła terytorium (w rzucie Merkatora, tak jak mapa) – z niej gra liczy,
//        jak daleko od linii frontu stoi budynek albo fortyfikacja,
//    m – miejsca wewnątrz granic – tu komputer stawia swoje budynki.
//  Plik wynikowy powstaje od nowa przy każdym uruchomieniu (nie poprawiaj go ręcznie).
// ============================================================================
'use strict';
const fs = require('fs'), path = require('path');
const G = (...p) => path.join(__dirname, '..', ...p);
const merc = lat => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * Math.PI / 360)) * 180 / Math.PI;
const r2 = x => Math.round(x * 100) / 100;

// otoczka wypukła (łańcuch monotoniczny) punktów [x, y]
function otoczka(pkt) {
  const p = pkt.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const dol = [], gora = [];
  for (const q of p) { while (dol.length >= 2 && kr(dol[dol.length - 2], dol[dol.length - 1], q) <= 0) dol.pop(); dol.push(q); }
  for (const q of p.reverse()) { while (gora.length >= 2 && kr(gora[gora.length - 2], gora[gora.length - 1], q) <= 0) gora.pop(); gora.push(q); }
  return dol.slice(0, -1).concat(gora.slice(0, -1));
}
function wPierscieniu(x, y, r) {
  let w = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) w = !w;
  }
  return w;
}
const wWielokacie = (x, y, wiel) => wiel.some(w => wPierscieniu(x, y, w[0]) && !w.slice(1).some(r => wPierscieniu(x, y, r)));

function kształt(f) {
  const g = f.geometry, wiel = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const wszystkie = wiel.flatMap(w => w[0]);
  // otoczka w rzucie Merkatora, zapisana z powrotem jako [szer., dł.]
  const h = otoczka(wszystkie.map(([lng, lat]) => [lng, merc(lat), lat])).map(q => [r2(q[2]), r2(q[0])]);
  // miejsca wewnątrz: siatka na prostokącie otaczającym, potem równomierny wybór najwyżej 36 punktów
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of wszystkie) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  let m = [];
  for (const n of [18, 40, 90]) {
    const dx = (maxX - minX) / n, dy = (maxY - minY) / n;
    m = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = minX + dx * (i + 0.5), y = minY + dy * (j + 0.5);
      if (wWielokacie(x, y, wiel)) m.push([r2(y), r2(x)]);
    }
    if (m.length >= 12) break;
  }
  if (m.length > 36) { const k = m.length / 36; m = Array.from({ length: 36 }, (_, i) => m[Math.floor(i * k)]); }
  if (!m.length) {   // malutka wyspa: środek największego pierścienia
    const r = wiel.map(w => w[0]).sort((a, b) => b.length - a.length)[0];
    m = [[r2(r.reduce((a, q) => a + q[1], 0) / r.length), r2(r.reduce((a, q) => a + q[0], 0) / r.length)]];
  }
  return { h, m: [...new Map(m.map(q => [q.join(','), q])).values()] };
}

const wynik = {};
for (const sc of ['2026', '1936', '1914', '1945', '1962']) {
  const geo = JSON.parse(fs.readFileSync(G('mapy', sc + '.geojson'), 'utf8'));
  wynik[sc] = {};
  for (const f of geo.features) wynik[sc][f.id] = kształt(f);   // id = kod terytorium ze scenariusza (jak w js/mapa.js)
  console.log(`${sc}: ${geo.features.length} terytoriów`);
}
const tekst = `// Kształty terytoriów dla zasad gry – plik generuje narzedzia/ksztalty.js z map (mapy/*.geojson). Nie poprawiaj ręcznie.
// h = otoczka wypukła [szer., dł.] (położenie względem linii frontu), m = miejsca wewnątrz granic (budynki komputera)
window.KSZTALTY = ${JSON.stringify(wynik)};
`;
fs.writeFileSync(G('scenariusze', 'ksztalty.js'), tekst);
console.log(`Zapisano scenariusze/ksztalty.js (${Math.round(tekst.length / 1024)} KB).`);
