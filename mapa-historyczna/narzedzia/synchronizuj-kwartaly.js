// Synchronizacja plików kwartałów z plikiem całego roku (np. 1939.json → 1939-I … 1939-IV.json).
//
// Plik całego roku (w indeksie "kwartal": 0) jest WZORCEM: edytujesz obiekty tylko w nim, a skrypt przepisuje
// zmienione obiekty do plików kwartałów, w których występuje ich id. Kopie w kwartałach są nadpisywane wersją
// z pliku całego roku (pozycja obiektu w pliku kwartału zostaje).
//
// Użycie:
//   node mapa-historyczna/narzedzia/synchronizuj-kwartaly.js [rok] [--sucho] [--nowe] [--usun]
//
//   rok      domyślnie 1939
//   --sucho  tylko pokazuje, co by się zmieniło – niczego nie zapisuje
//   --nowe   obiekty, których jeszcze nie ma w żadnym kwartale (nowo dodane do pliku roku), dopisuje do kwartałów
//            wyliczonych z pola "data" (obszar: od kwartału zdarzenia do IV; brak daty z miesiącem: wszystkie cztery).
//            Bez tej opcji skrypt tylko je wypisuje razem z proponowanymi kwartałami. Wyliczenie to przybliżenie –
//            sprawdź wypisane kwartały i w razie potrzeby popraw pliki kwartałów ręcznie.
//   --usun   usuwa z kwartałów obiekty, których nie ma już w pliku roku (bez tej opcji tylko je wypisuje)
//
// Przed zapisem robi kopię zapasową zmienianych plików w dane/_kopie/<data>-przed-synchronizacja-kwartalow-<rok>.
const path = require('path');
const { DANE, czytajJson, zapiszJson, wczytajIndeks, kopia, rozbierzArgumenty } = require('./wspolne');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const rok = +(poz[0] ?? 1939);

const wpisy = wczytajIndeks().pliki.filter(p => p.kwartal != null && p.od <= rok && rok <= p.do);
const wzorzec = wpisy.find(p => p.kwartal === 0);
const kwartaly = wpisy.filter(p => p.kwartal >= 1 && p.kwartal <= 4).sort((a, b) => a.kwartal - b.kwartal);
if (!wzorzec || !kwartaly.length) {
  console.error(`Rok ${rok} nie jest podzielony na kwartały (w indeksie brak pliku całego roku z "kwartal": 0 i plików kwartałów).`);
  process.exit(1);
}

// ---------- porównywanie obiektów (kolejność kluczy nie ma znaczenia) ----------
const kanon = v => Array.isArray(v) ? v.map(kanon)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, kanon(v[k])])) : v;
const rowne = (a, b) => JSON.stringify(kanon(a)) === JSON.stringify(kanon(b));
const zmienionePola = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => !rowne(a[k] ?? null, b[k] ?? null));

// ---------- kwartały z pola "data" (tylko dla nowych obiektów) ----------
const MIESIACE = ['stycz', 'lut', 'mar', 'kwie', 'maj', 'czerw', 'lip', 'sierp', 'wrze', 'paźdz', 'listop', 'grud'];
function kwartalyZDaty(o) {
  const tekst = String(o.data ?? '');
  const znalezione = [];                       // { miesiac, rok|null, poz }
  MIESIACE.forEach((m, i) => {
    const rx = new RegExp(`(?<![a-ząćęłńóśźż])${m}[a-ząćęłńóśźż]*(?:\\s+(\\d{4}))?`, 'gi');
    for (const x of tekst.matchAll(rx)) znalezione.push({ miesiac: i + 1, rok: x[1] ? +x[1] : null, poz: x.index });
  });
  znalezione.sort((a, b) => a.poz - b.poz);
  // miesiące z innych lat obcinane do granic roku (np. „23 grudnia 1938 – 10 lutego 1939” → I kwartał)
  const m = znalezione.map(z => (z.rok != null && z.rok < rok ? 1 : z.rok != null && z.rok > rok ? 12 : z.miesiac));
  const odKwartalu = m.length ? Math.ceil(Math.min(...m) / 3) : 1;
  let doKwartalu = m.length ? Math.ceil(Math.max(...m) / 3) : 4;
  if (o.typ === 'obszar' || /^od\s/i.test(tekst.trim())) doKwartalu = 4;     // stan terytorialny trwa do końca roku
  const wynik = [];
  for (let k = odKwartalu; k <= doKwartalu; k++) wynik.push(k);
  return { kwartaly: wynik, pewne: m.length > 0 || o.typ === 'obszar' };
}

// ---------- wczytanie ----------
const plikWzorca = czytajJson(path.join(DANE, wzorzec.plik));
const pliki = kwartaly.map(p => ({ wpis: p, sciezka: path.join(DANE, p.plik), dane: czytajJson(path.join(DANE, p.plik)), zmieniony: false }));
const wzorce = new Map(plikWzorca.obiekty.map(o => [o.id, o]));
const wKwartalach = new Set(pliki.flatMap(f => f.dane.obiekty.map(o => o.id)));

const podsumowanie = { zmienione: [], nowe: [], usuniete: [], bezZmian: 0 };

// 1) obiekty obecne w kwartałach: nadpisanie wersją z pliku roku
for (const f of pliki) {
  const ob = f.dane.obiekty;
  for (let i = 0; i < ob.length; i++) {
    const wzor = wzorce.get(ob[i].id);
    if (!wzor) continue;
    if (rowne(ob[i], wzor)) { podsumowanie.bezZmian++; continue; }
    podsumowanie.zmienione.push({ id: ob[i].id, kwartal: f.wpis.kwartal, pola: zmienionePola(ob[i], wzor) });
    ob[i] = JSON.parse(JSON.stringify(wzor));
    f.zmieniony = true;
  }
}

// 2) obiekty usunięte z pliku roku
for (const f of pliki) {
  const zostaja = f.dane.obiekty.filter(o => wzorce.has(o.id));
  const usuniete = f.dane.obiekty.filter(o => !wzorce.has(o.id));
  for (const o of usuniete) podsumowanie.usuniete.push({ id: o.id, kwartal: f.wpis.kwartal });
  if (opcje.usun && usuniete.length) { f.dane.obiekty = zostaja; f.zmieniony = true; }
}

// 3) nowe obiekty (są w pliku roku, nie ma ich w żadnym kwartale)
for (const o of plikWzorca.obiekty) {
  if (wKwartalach.has(o.id)) continue;
  const { kwartaly: kw, pewne } = kwartalyZDaty(o);
  podsumowanie.nowe.push({ id: o.id, typ: o.typ, data: o.data ?? '', kwartaly: kw, pewne });
  if (opcje.nowe) {
    for (const f of pliki) if (kw.includes(f.wpis.kwartal)) { f.dane.obiekty.push(JSON.parse(JSON.stringify(o))); f.zmieniony = true; }
  }
}

// ---------- raport ----------
const rzymskie = ['', 'I', 'II', 'III', 'IV'];
console.log(`Rok ${rok}: wzorzec ${wzorzec.plik} (${plikWzorca.obiekty.length} obiektów), kwartały: ${pliki.map(f => path.basename(f.wpis.plik)).join(', ')}`);
console.log(`Bez zmian: ${podsumowanie.bezZmian} kopii.`);

if (podsumowanie.zmienione.length) {
  console.log(`\nPrzepisano z pliku roku (${podsumowanie.zmienione.length} kopii${opcje.sucho ? ', tryb --sucho' : ''}):`);
  const wgId = new Map();
  for (const z of podsumowanie.zmienione) { if (!wgId.has(z.id)) wgId.set(z.id, { kw: [], pola: new Set() }); const w = wgId.get(z.id); w.kw.push(rzymskie[z.kwartal]); z.pola.forEach(p => w.pola.add(p)); }
  for (const [id, w] of wgId) console.log(`  ${id}  [kwartały: ${w.kw.join(', ')}]  pola: ${[...w.pola].join(', ')}`);
}

if (podsumowanie.nowe.length) {
  console.log(`\nNowe obiekty (są w pliku roku, brak w kwartałach): ${podsumowanie.nowe.length}${opcje.nowe ? (opcje.sucho ? ' – byłyby dopisane (--nowe, --sucho)' : ' – dopisane (--nowe)') : ' – NIE dopisane, użyj --nowe'}`);
  for (const n of podsumowanie.nowe) console.log(`  ${n.id} (${n.typ}) → kwartały ${n.kwartaly.map(k => rzymskie[k]).join('+')}${n.pewne ? '' : ' (brak miesiąca w dacie – sprawdź!)'}  „${String(n.data).slice(0, 60)}”`);
}

if (podsumowanie.usuniete.length) {
  const ids = [...new Set(podsumowanie.usuniete.map(u => u.id))];
  console.log(`\nObiekty, których nie ma już w pliku roku: ${ids.length}${opcje.usun ? (opcje.sucho ? ' – byłyby usunięte (--usun, --sucho)' : ' – usunięte z kwartałów (--usun)') : ' – NIE usunięte z kwartałów, użyj --usun'}`);
  for (const id of ids) console.log(`  ${id}  [kwartały: ${podsumowanie.usuniete.filter(u => u.id === id).map(u => rzymskie[u.kwartal]).join(', ')}]`);
}

// ---------- zapis ----------
const doZapisu = pliki.filter(f => f.zmieniony);
if (!doZapisu.length) { console.log('\nNic do zapisania – kwartały są zgodne z plikiem roku.'); process.exit(0); }
if (opcje.sucho) { console.log(`\nTryb --sucho: nic nie zapisano (zmieniłyby się ${doZapisu.length} pliki: ${doZapisu.map(f => path.basename(f.sciezka)).join(', ')}).`); process.exit(0); }
const folder = kopia(`synchronizacja-kwartalow-${rok}`, doZapisu.map(f => f.sciezka));
for (const f of doZapisu) zapiszJson(f.sciezka, f.dane);
console.log(`\nZapisano ${doZapisu.length} plików: ${doZapisu.map(f => path.basename(f.sciezka)).join(', ')}. Kopia zapasowa: ${path.relative(path.join(DANE, '..'), folder)}`);
console.log(`Sprawdź: node mapa-historyczna/narzedzia/sprawdz.js ${rok}`);
