// Wyciąga tekst z PDF-ów (tylko odczyt) do weryfikacja/teksty-pdf/. Użycie: node pdf-tekst.js <folder> <część> <ile części>
const { fs, path, GLOWNY, WYNIKI } = require('./wspolne.js');
const { pathToFileURL } = require('url');
(async () => {
  const [folder, i, n] = [process.argv[2], +process.argv[3], +process.argv[4]];
  const pdfjs = await import(pathToFileURL(path.join(GLOWNY, 'mapa-historyczna/narzedzia/node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
  const cel = path.join(WYNIKI, 'teksty-pdf'); fs.mkdirSync(cel, { recursive: true });
  const pliki = fs.readdirSync(folder).filter(f => f.endsWith('.pdf')).sort((a, b) => fs.statSync(path.join(folder, b)).size - fs.statSync(path.join(folder, a)).size);
  for (const f of pliki.filter((_, k) => k % n === i)) {
    try {
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(path.join(folder, f))), useSystemFonts: true, verbosity: 0 }).promise;
      let t = ''; 
      for (let p = 1; p <= pdf.numPages; p++) {
        const s = await pdf.getPage(p), tc = await s.getTextContent();
        t += `\n=== strona ${p} ===\n` + tc.items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('');
        const l = (await s.getAnnotations()).map(a => a.url || a.unsafeUrl).filter(Boolean);
        if (l.length) t += '\n[LINKI] ' + l.join(' ');
      }
      fs.writeFileSync(path.join(cel, f.replace(/\.pdf$/, '.txt')), t);
    } catch (e) { console.log('BŁĄD', f, e.message); }
  }
  console.log('część', i, 'gotowa');
})();
