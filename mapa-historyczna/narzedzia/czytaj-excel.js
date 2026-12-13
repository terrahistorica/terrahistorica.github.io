// Odczyt pliku Excela (.xlsx / .xlsm) do tekstu albo JSON.
//
// Użycie:
//   node czytaj-excel.js <plik.xlsx>                       – podsumowanie arkuszy + wiersze na ekran
//   node czytaj-excel.js <plik.xlsx> --wyjscie wynik.txt   – wiersze (tabulatory) do pliku UTF-8
//   node czytaj-excel.js <plik.xlsx> --wyjscie wynik.json  – wszystkie arkusze jako JSON
//   node czytaj-excel.js <plik.xlsx> --arkusz "Nazwa"      – tylko jeden arkusz
//
// Formuły dają ostatnio zapisany w pliku wynik, daty zapisują się jako RRRR-MM-DD.
// Stary format .xls nie jest obsługiwany – trzeba go w Excelu zapisać jako .xlsx.

const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

function wartosc(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    const iso = v.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 19).replace('T', ' ');
  }
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join('');
    if ('formula' in v || 'sharedFormula' in v) return wartosc(v.result);
    if ('hyperlink' in v) return wartosc(v.text);
    if ('error' in v) return String(v.error);
    if ('text' in v) return wartosc(v.text);
    return JSON.stringify(v);
  }
  return String(v);
}

async function main() {
  const args = process.argv.slice(2);
  const plik = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
  const opcja = (nazwa) => {
    const i = args.indexOf(nazwa);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const wyjscie = opcja('--wyjscie');
  const tylkoArkusz = opcja('--arkusz');

  if (!plik) {
    console.error('Podaj ścieżkę do pliku .xlsx');
    process.exit(1);
  }
  if (path.extname(plik).toLowerCase() === '.xls') {
    console.error('Format .xls nie jest obsługiwany – zapisz plik w Excelu jako .xlsx.');
    process.exit(1);
  }

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(plik);

  const arkusze = [];
  wb.eachSheet((ws) => {
    if (tylkoArkusz && ws.name !== tylkoArkusz) return;
    const wiersze = [];
    for (let r = 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const komorki = [];
      for (let c = 1; c <= ws.columnCount; c++) {
        const cell = row.getCell(c);
        // w scaleniu wartość tylko w pierwszej komórce, reszta pusta
        komorki.push(cell.isMerged && cell.master !== cell ? '' : wartosc(cell.value));
      }
      while (komorki.length && komorki[komorki.length - 1] === '') komorki.pop();
      wiersze.push(komorki);
    }
    while (wiersze.length && wiersze[wiersze.length - 1].length === 0) wiersze.pop();
    const scalone = Object.keys(ws._merges || {});
    arkusze.push({ nazwa: ws.name, wiersze, scalone });
  });

  if (tylkoArkusz && arkusze.length === 0) {
    console.error(`Brak arkusza „${tylkoArkusz}”.`);
    process.exit(1);
  }

  const tekst = arkusze
    .map((a) => `=== Arkusz: ${a.nazwa} ===\n` + a.wiersze.map((w) => w.join('\t')).join('\n'))
    .join('\n\n');

  for (const a of arkusze) {
    const kolumny = Math.max(0, ...a.wiersze.map((w) => w.length));
    const info = a.scalone.length ? `, scalone komórki: ${a.scalone.length}` : '';
    console.log(`Arkusz „${a.nazwa}”: ${a.wiersze.length} wierszy, ${kolumny} kolumn${info}`);
  }

  if (wyjscie) {
    const dane = wyjscie.toLowerCase().endsWith('.json') ? JSON.stringify(arkusze, null, 2) : tekst;
    fs.writeFileSync(wyjscie, dane, 'utf8');
    console.log(`Zapisano: ${wyjscie}`);
  } else {
    console.log('\n' + tekst);
  }
}

main().catch((e) => {
  console.error('Błąd odczytu:', e.message);
  process.exit(1);
});
