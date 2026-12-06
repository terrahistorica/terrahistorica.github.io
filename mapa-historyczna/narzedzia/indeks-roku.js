// Krok 2: wpisuje do indeksu (dane/obiekty.json) kategorie, państwa i kształty roku oraz plik roku.
// Źródła (wszystkie opcjonalne) w mapa-historyczna/zrodla/<rok>/:
//   kategorie.txt  –  id | nazwa | opis | nadrzedna        (nadrzedna: nad-wojsko / nad-dyplomacja / nad-nauka)
//   panstwa.txt    –  Nazwa | kod_gw;kod_gw                 (nowe państwa do filtra; istniejące są pomijane)
//   ksztalty.json  –  { "nazwa": [[szer,dl],...], ... }      (kształty pomocnicze; istniejące o tej nazwie są nadpisywane)
// Użycie: node mapa-historyczna/narzedzia/indeks-roku.js 1945
const fs = require('fs');
const path = require('path');
const { KORZEN, INDEKS, wczytajIndeks, zapiszIndeks, czytajJson, kopia, liniePliku, rozbierzArgumenty } = require('./wspolne');

const { poz } = rozbierzArgumenty(process.argv.slice(2));
const rok = poz[0];
if (!rok) { console.error('Użycie: node indeks-roku.js <rok>'); process.exit(1); }
const folder = path.join(KORZEN, 'zrodla', rok);
const idx = wczytajIndeks();
console.log('Kopia zapasowa indeksu:', path.relative(process.cwd(), kopia('indeks-' + rok, [INDEKS])));

let nKat = 0, nPan = 0, nKsz = 0;
const pk = path.join(folder, 'kategorie.txt');
if (fs.existsSync(pk)) for (const { nr, t } of liniePliku(pk)) {
  const [id, nazwa, opis, nadrzedna] = t.split('|').map(s => s.trim());
  if (!id || !nazwa || !opis || !nadrzedna) throw new Error(`kategorie.txt:${nr}: wymagane 4 pola (id | nazwa | opis | nadrzedna)`);
  if (!idx.nadrzedne.some(n => n.id === nadrzedna)) throw new Error(`kategorie.txt:${nr}: nieznana nadrzędna "${nadrzedna}"`);
  const k = { id, nazwa, opis, nadrzedna };
  const i = idx.kategorie.findIndex(x => x.id === id);
  if (i >= 0) idx.kategorie[i] = k; else idx.kategorie.push(k);
  nKat++;
}
const pp = path.join(folder, 'panstwa.txt');
if (fs.existsSync(pp)) for (const { nr, t } of liniePliku(pp)) {
  const [nazwa, gw] = t.split('|').map(s => s.trim());
  if (!nazwa || !gw) throw new Error(`panstwa.txt:${nr}: wymagane 2 pola (Nazwa | kod;kod)`);
  if (Object.values(idx.panstwa).some(p => p.nazwa === nazwa)) continue;
  const klucz = String(Math.max(...Object.keys(idx.panstwa).map(Number)) + 1);
  idx.panstwa[klucz] = { nazwa, gw: gw.split(/[;,]/).map(s => +s.trim()) };
  nPan++;
}
const pks = path.join(folder, 'ksztalty.json');
if (fs.existsSync(pks)) for (const [nazwa, pkt] of Object.entries(czytajJson(pks))) {
  if (nazwa.startsWith('_')) continue;
  if (!Array.isArray(pkt) || pkt.length < 3) throw new Error(`ksztalty.json: "${nazwa}" potrzebuje min. 3 punktów`);
  idx.ksztalty[nazwa] = pkt; nKsz++;
}
const plik = `obiekty/${rok}.json`;
if (!idx.pliki.some(p => p.plik === plik)) { idx.pliki.push({ od: +rok, do: +rok, plik }); console.log('Dopisano plik roku do indeksu:', plik); }
zapiszIndeks(idx);
console.log(`Indeks zaktualizowany: kategorie ${nKat}, nowe państwa ${nPan}, kształty ${nKsz}.`);
