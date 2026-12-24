// Krok 1: PDF z kalendarium -> robocze/wpisy-<rok>.json (tekst 1:1 z PDF).
// Pola wpisu (każde od nowej linii, wpisy można rozdzielać linią "---"):
//   Nazwa: / Data: / Miasto/region: / Opis:        – zwykły wpis (znacznik)
//   Typ: Ruch wojsk | Deportacja                    – opcjonalnie; bez pola Typ wpis jest znacznikiem
//   Strona: ZSRR                                    – dla ruchu/deportacji: kto wykonuje (klucz z zasady.json → koloryStron)
//   Trasa: Warszawa > Poznań > Kostrzyn             – dla ruchu/deportacji: miejsca po kolei, rozdzielone ">" albo "→"
// Użycie:  node mapa-historyczna/narzedzia/pdf-wpisy.js "<plik.pdf>" 1945 [--akapity]
//   zamiast roku można podać zakres (np. 2001-2005): powstaje osobny plik wpisów dla każdego roku (rok = pierwszy rok
//   z pola Data), a numery wpisów są wspólne dla całego PDF
//   --akapity – zachowuje podział opisu na akapity (pusta linia między akapitami; mapa pokazuje je osobno)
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
      if (t) linie.push({ t, strona: p, y: w.y, koniec });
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

// Czy linia zaczyna nowy akapit: na tej samej stronie – większy odstęp od poprzedniej linii niż zwykła interlinia;
// po zmianie strony – gdy poprzednia linia kończy zdanie i nie dochodzi do prawego marginesu (tekst jest wyjustowany).
function oznaczAkapity(linie) {
  const odstepy = linie.slice(1).map((l, i) => (l.strona === linie[i].strona ? +(linie[i].y - l.y).toFixed(1) : null)).filter(v => v > 0);
  const ile = new Map(); for (const v of odstepy) ile.set(v, (ile.get(v) || 0) + 1);
  const interlinia = [...ile].sort((a, b) => b[1] - a[1])[0][0];
  const margines = Math.max(...linie.map(l => l.koniec));
  linie.forEach((l, i) => {
    const p = linie[i - 1];
    if (!p) return;
    if (p.strona === l.strona) l.akapit = p.y - l.y > interlinia * 1.1;
    else { l.poStronie = true; l.akapit = /[.!?”)]$/.test(p.t) && margines - p.koniec > 3; }
  });
  return linie;
}

function wpisyZLinii(linie) {
  const wpisy = [];
  let akt = null, pole = null;
  const zamknij = () => { if (akt && akt.nazwa) wpisy.push(akt); akt = null; pole = null; };
  for (const { t, strona, akapit } of linie) {
    if (/^-{3,}$/.test(t)) { zamknij(); continue; }
    const m = WZOR_POLA.exec(t);
    if (m) {
      const klucz = POLA[m[1]];
      if (klucz === 'nazwa') { zamknij(); akt = { nazwa: '', data: '', miejsce: '', opis: '', strona }; }
      if (!akt) continue;
      akt[klucz] = m[2]; pole = klucz;
    } else if (akt && pole) {
      akt[pole] = !akt[pole] ? t : akapit && pole === 'opis' ? akt[pole] + '\n\n' + t : sklej(akt[pole], t);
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

module.exports = { wpisyZLinii, rodzajWpisu, linieZPdf, oznaczAkapity };
if (require.main === module) (async () => {
  const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
  if (poz.length < 2) { console.error('Użycie: node pdf-wpisy.js "<plik.pdf>" <rok|od-do> [--akapity]'); process.exit(1); }
  const [plik, rok] = poz;
  const linie = await linieZPdf(plik);
  if (opcje.akapity) oznaczAkapity(linie);
  const wpisy = wpisyZLinii(linie);
  const wyjscie = path.join(ROBOCZE, `wpisy-${rok}.json`);
  const zakres = /^(\d{4})-(\d{4})$/.exec(rok);
  if (zakres) {
    const rokWpisu = w => +(/\d{4}/.exec(w.data) || [0])[0];
    const poza = wpisy.filter(w => rokWpisu(w) < +zakres[1] || rokWpisu(w) > +zakres[2]);
    if (poza.length) { console.error('Wpisy z datą spoza zakresu:', poza.map(w => `#${w.nr} ${w.data}`).join('; ')); process.exit(1); }
    for (let r = +zakres[1]; r <= +zakres[2]; r++) {
      const roczne = wpisy.filter(w => rokWpisu(w) === r);
      zapiszJson(path.join(ROBOCZE, `wpisy-${r}.json`), roczne);
      console.log(`  ${r}: ${roczne.length} wpisów` + (roczne.length ? ` (nr ${roczne[0].nr}–${roczne[roczne.length - 1].nr})` : ''));
    }
  } else zapiszJson(wyjscie, wpisy);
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
