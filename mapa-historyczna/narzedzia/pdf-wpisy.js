// Krok 1: PDF z kalendarium -> robocze/wpisy-<rok>.json (tekst 1:1 z PDF).
// Pola wpisu (każde od nowej linii, wpisy można rozdzielać linią "---"):
//   Nazwa: / Data: / Miasto/region: / Opis:        – zwykły wpis (znacznik)
//   Typ: Ruch wojsk | Deportacja                    – opcjonalnie; bez pola Typ wpis jest znacznikiem
//   Strona: ZSRR                                    – dla ruchu/deportacji: kto wykonuje (klucz z zasady.json → koloryStron)
//   Trasa: Warszawa > Poznań > Kostrzyn             – dla ruchu/deportacji: miejsca po kolei, rozdzielone ">" albo "→"
// Użycie:  node mapa-historyczna/narzedzia/pdf-wpisy.js "<plik.pdf>" 1945
const fs = require('fs');
const path = require('path');
const { ROBOCZE, zapiszJson, rozbierzArgumenty } = require('./wspolne');

async function linieZPdf(plik) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const dane = new Uint8Array(fs.readFileSync(plik));
  const pdf = await pdfjs.getDocument({ data: dane, useSystemFonts: true, verbosity: 0 }).promise;
  const linie = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const strona = await pdf.getPage(p);
    const tc = await strona.getTextContent();
    const wiersze = [];                                   // grupowanie elementów w linie wg współrzędnej y
    for (const it of tc.items) {
      if (!it.str || !it.transform) continue;
      const y = it.transform[5], x = it.transform[4];
      let w = wiersze.find(r => Math.abs(r.y - y) < 2.5);
      if (!w) { w = { y, el: [] }; wiersze.push(w); }
      w.el.push({ x, szer: it.width || 0, s: it.str });
    }
    wiersze.sort((a, b) => b.y - a.y);
    for (const w of wiersze) {
      w.el.sort((a, b) => a.x - b.x);
      let t = '', koniec = null;
      for (const e of w.el) {
        if (koniec !== null && !t.endsWith(' ') && !e.s.startsWith(' ') && e.x - koniec > 1) t += ' ';
        t += e.s; koniec = e.x + e.szer;
      }
      t = t.replace(/\s+/g, ' ').trim();
      if (t) linie.push({ t, strona: p });
    }
  }
  return linie;
}

// Sklejanie linii: łamanie po dywizie ("barano-\nsandomierski") łączymy bez spacji, resztę jedną spacją.
const sklej = (a, b) => (/[\p{L}]-$/u.test(a) ? a + b : a + ' ' + b);

const POLA = { Nazwa: 'nazwa', Data: 'data', 'Miasto/region': 'miejsce', Opis: 'opis', Typ: 'typ', Strona: 'kto', Trasa: 'trasa' };
const WZOR_POLA = new RegExp(`^(${Object.keys(POLA).map(k => k.replace('/', '\\/')).join('|')}):\\s*(.*)$`);

// "Ruch wojsk", "Ofensywa" -> ruch; "Deportacja", "Wysiedlenie", "Marsz śmierci" -> deportacja; reszta -> znacznik.
function rodzajWpisu(s) {
  const t = (s || '').toLowerCase();
  if (!t || /^(znacznik|wydarzenie)/.test(t)) return 'znacznik';
  if (/^(ruch|przemarsz|ofensyw|natarci|operacj|desant|odwr|ewakuacja wojsk)/.test(t)) return 'ruch';
  if (/^(deport|wysiedl|wypędz|przesiedl|marsz śmierci|ewakuacja|wywóz|wywiez)/.test(t)) return 'deportacja';
  return null;
}

function wpisyZLinii(linie) {
  const wpisy = [];
  let akt = null, pole = null;
  const zamknij = () => { if (akt && akt.nazwa) wpisy.push(akt); akt = null; pole = null; };
  for (const { t, strona } of linie) {
    if (/^-{3,}$/.test(t)) { zamknij(); continue; }
    const m = WZOR_POLA.exec(t);
    if (m) {
      const klucz = POLA[m[1]];
      if (klucz === 'nazwa') { zamknij(); akt = { nazwa: '', data: '', miejsce: '', opis: '', strona }; }
      if (!akt) continue;
      akt[klucz] = m[2]; pole = klucz;
    } else if (akt && pole) {
      akt[pole] = akt[pole] ? sklej(akt[pole], t) : t;
    }
  }
  zamknij();
  // Zwykły wpis zostaje w dotychczasowym kształcie; ruch/deportacja dostaje pola typ, kto (strona), trasa.
  return wpisy.map((w, i) => {
    const { typ: typTekst, kto, trasa, ...reszta } = w;
    const typ = rodzajWpisu(typTekst);
    const wpis = { nr: i + 1, ...reszta };
    if (typ === null) wpis.typNieznany = typTekst;
    // stary format (bez pola Typ): linia opisu zaczynająca się od „Strona:” albo „Trasa:” ucięłaby opis – ostrzeżenie
    if (typ === 'znacznik' && (kto || trasa)) wpis.uwagaPola = [kto && 'Strona:', trasa && 'Trasa:'].filter(Boolean).join(', ');
    if (typ === 'ruch' || typ === 'deportacja') Object.assign(wpis, { typ, kto: kto || '', trasa: trasa || '' });
    return wpis;
  });
}

const czyRuch = w => w.typ === 'ruch' || w.typ === 'deportacja';
function brakujacePola(w) {
  const wymagane = czyRuch(w) ? ['data', 'kto', 'trasa', 'opis'] : ['data', 'miejsce', 'opis'];
  const nazwy = { data: 'Data', miejsce: 'Miasto/region', opis: 'Opis', kto: 'Strona', trasa: 'Trasa' };
  return wymagane.filter(k => !w[k]).map(k => nazwy[k]);
}

module.exports = { wpisyZLinii, rodzajWpisu, linieZPdf };
if (require.main === module) (async () => {
  const { poz } = rozbierzArgumenty(process.argv.slice(2));
  if (poz.length < 2) { console.error('Użycie: node pdf-wpisy.js "<plik.pdf>" <rok>'); process.exit(1); }
  const [plik, rok] = poz;
  const linie = await linieZPdf(plik);
  const wpisy = wpisyZLinii(linie);
  const wyjscie = path.join(ROBOCZE, `wpisy-${rok}.json`);
  zapiszJson(wyjscie, wpisy);
  const ile = t => wpisy.filter(w => (w.typ || 'znacznik') === t).length;
  console.log(`Strony: ${Math.max(...linie.map(l => l.strona))}, wpisy: ${wpisy.length} (znaczniki ${ile('znacznik')}, ruchy ${ile('ruch')}, deportacje ${ile('deportacja')}) -> ${path.relative(process.cwd(), wyjscie)}`);
  const braki = wpisy.filter(w => brakujacePola(w).length);
  if (braki.length) console.log('UWAGA – wpisy z brakującym polem:', braki.map(w => `#${w.nr} ${w.nazwa} (brak: ${brakujacePola(w).join(', ')})`).join('; '));
  const podejrzane = wpisy.filter(w => w.uwagaPola);
  if (podejrzane.length) console.log('UWAGA – wpis bez pola Typ ma linię „Strona:”/„Trasa:” (opis mógł zostać ucięty, sprawdź w PDF):', podejrzane.map(w => `#${w.nr} ${w.nazwa} (${w.uwagaPola})`).join('; '));
  const nieznane = wpisy.filter(w => w.typNieznany);
  if (nieznane.length) console.log('UWAGA – nieznany Typ (dozwolone: Ruch wojsk, Deportacja; bez pola = znacznik):', nieznane.map(w => `#${w.nr} "${w.typNieznany}"`).join('; '));
  const dlugie = wpisy.filter(w => w.opis.length > 2500);
  if (dlugie.length) console.log('Bardzo długie opisy (sprawdź podział):', dlugie.map(w => `#${w.nr} (${w.opis.length})`).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
