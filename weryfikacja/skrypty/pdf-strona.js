// Czyta jeden PDF pobrany z internetu i wypisuje fragmenty z szukanymi słowami. Użycie: node pdf-strona.js <plik.pdf> <wyrażenie> [ile znaków wokół]
const { fs, path, GLOWNY } = require('./wspolne.js'); const { pathToFileURL } = require('url');
(async () => {
  const pdfjs = await import(pathToFileURL(path.join(GLOWNY, 'mapa-historyczna/narzedzia/node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(process.argv[2])), useSystemFonts: true, verbosity: 0 }).promise;
  const re = new RegExp(process.argv[3], 'gi'), w = +(process.argv[4] || 200); let znaki = 0, n = 0;
  for (let p = 1; p <= pdf.numPages; p++) {
    const t = (await (await pdf.getPage(p)).getTextContent()).items.map(x => x.str + (x.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' '); znaki += t.length;
    if (p === 1) console.log('POCZĄTEK:', t.slice(0, 250));
    let kon = -1; for (const m of t.matchAll(re)) { if (m.index < kon || n++ > 25) continue; kon = m.index + w; console.log(`[s.${p}]`, t.slice(Math.max(0, m.index - w), m.index + w)); }
  }
  console.log('stron', pdf.numPages, 'znaków', znaki);
})();
