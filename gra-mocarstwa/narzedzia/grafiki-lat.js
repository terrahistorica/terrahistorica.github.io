// ============================================================================
//  Obrazy na kartach wyboru roku (menu → nowa gra).
//      node narzedzia/grafiki-lat.js FOLDER   – czyta z folderu pliki 1936.png, 1914.png… i zapisuje grafika/lata/*.webp
//  Nazwa pliku = id scenariusza (1914, 1936, 1936h, 1945, 1962, 2026).
// ============================================================================
const fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', CEL = path.join(__dirname, '..', 'grafika', 'lata'), SZER = 1100, JAKOSC = 0.84;
(async () => {
  const folder = process.argv[2]; if (!folder) { console.log('Podaj folder z plikami PNG.'); process.exit(1); }
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' }), s = await b.newPage();
  fs.mkdirSync(CEL, { recursive: true });
  for (const f of fs.readdirSync(folder).filter(f => /\.png$/i.test(f))) {
    const dane = await s.evaluate((src, w, q) => new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'), k = Math.min(1, w / i.width); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/webp', q)); }; i.src = src; }), 'data:image/png;base64,' + fs.readFileSync(path.join(folder, f)).toString('base64'), SZER, JAKOSC);
    const plik = path.join(CEL, f.replace(/\.png$/i, '.webp')); fs.writeFileSync(plik, Buffer.from(dane.split(',')[1], 'base64')); console.log(path.basename(plik), Math.round(fs.statSync(plik).size / 1024) + ' kB');
  }
  await b.close();
})();
