// Przygotowuje pliki dla ChatGPT: stan poprzedniego roku, zmiany mapy bazowej, decyzje, słowniki.
// Użycie (z folderu głównego repozytorium): node mapa-historyczna/narzedzia/eksport-dla-chatgpt.js <rok>
// Wynik: mapa-historyczna/narzedzia/robocze/chatgpt/dane-<rok>.txt (do wgrania przy każdym roku)
//        mapa-historyczna/narzedzia/robocze/chatgpt/miejsca.txt   (słownik miejsc; wgrać raz, odświeżać co kilka lat)
const fs = require('fs');
const path = require('path');
const { KORZEN, wczytajIndeks, wczytajRok, rozbierzArgumenty } = require('./wspolne');

const { poz } = rozbierzArgumenty(process.argv.slice(2));
const rok = +poz[0];
if (!rok) { console.error('Użycie: node eksport-dla-chatgpt.js <rok>'); process.exit(1); }
const poprz = rok - 1;
const idx = wczytajIndeks();
const zasady = JSON.parse(fs.readFileSync(path.join(__dirname, 'zasady.json'), 'utf8'));
const out = [];
const sekcja = t => out.push('', '='.repeat(78), t, '='.repeat(78));

out.push(`DANE DO BUDOWY ROKU ${rok} (stan na 31 grudnia ${rok}) – wygenerowane skryptem, nie edytować.`);

// 1. Obszary poprzedniego roku
const obszary = wczytajRok(poprz).obiekty.filter(o => o.typ === 'obszar');
sekcja(`1. OBSZARY Z KOŃCA ROKU ${poprz} (${obszary.length}) – to one są kopiowane do ${rok}; edytujesz je poleceniami usun/edytuj`);
out.push('Format: id | kategoria | rodzaj (wladcaGw/panstwoGw) | nazwa | status | zaleznyOd | geo | wzor');
for (const o of obszary) {
  const r = o.rodzaj ? `${o.rodzaj} (${o.wladcaGw ?? '-'}/${o.panstwoGw ?? '-'})` : '-';
  out.push([o.id, o.kat, r, o.nazwa, o.status || '', o.zaleznyOd || '', JSON.stringify(o.geo), o.wzor || ''].join(' | '));
}

// 2. Zmiany mapy bazowej
sekcja(`2. MAPA BAZOWA: ZMIANY ${poprz} → ${rok} (kody Gleditsch-Warda)`);
const wczytajGeo = r => { const p = path.join(KORZEN, 'lata', `${r}.geojson`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')).features : null; };
const fa = wczytajGeo(poprz), fb = wczytajGeo(rok);
const nazwaF = f => f.properties?.name || f.properties?.NAME || f.properties?.cntry_name || '?';
if (fa && fb) {
  const ma = new Map(fa.map(f => [String(f.id), f])), mb = new Map(fb.map(f => [String(f.id), f]));
  out.push(`Tylko w mapie ${poprz} (znikają z mapy bazowej): ` + ([...ma.keys()].filter(k => !mb.has(k)).map(k => `${k}:${nazwaF(ma.get(k))}`).join(', ') || 'brak'));
  out.push(`Tylko w mapie ${rok} (nowe): ` + ([...mb.keys()].filter(k => !ma.has(k)).map(k => `${k}:${nazwaF(mb.get(k))}`).join(', ') || 'brak'));
  const zm = [...mb].filter(([k, f]) => ma.has(k) && JSON.stringify(ma.get(k).geometry) !== JSON.stringify(f.geometry)).map(([k, f]) => `${k}:${nazwaF(f)}`);
  out.push('Zmieniona geometria granic: ' + (zm.join(', ') || 'brak'));
  out.push('UWAGA: mapa bazowa ignoruje okupacje i zależności – pokazuje tylko granice państw. Obiekty z kodem, którego nie ma w mapie roku, trzeba usunąć albo przestawić.');
} else out.push(`Brak pliku mapy bazowej lata/${fa ? rok : poprz}.geojson.`);

// 3. Wszystkie państwa mapy bazowej roku
if (fb) {
  sekcja(`3. PAŃSTWA W MAPIE BAZOWEJ ${rok}: kod:nazwa (angielska nazwa z geojson)`);
  out.push(fb.map(f => `${f.id}:${nazwaF(f)}`).sort((a, b) => parseInt(a) - parseInt(b)).join(', '));
}

// 4. Decyzje ze STAN.md
sekcja(`4. DECYZJE TERYTORIALNE NA 31.12.${poprz} (z notatek – co kontynuować w ${rok})`);
const stan = fs.readFileSync(path.join(__dirname, 'STAN.md'), 'utf8');
const m = new RegExp(`## Decyzje terytorialne 31\\.12\\.${poprz}[^\\n]*\\n([\\s\\S]*?)(?=\\n## |$)`).exec(stan);
out.push(m ? m[1].trim() : '(brak notatki – patrz sekcja 1)');

// 5. Wydarzenia roku z kalendarium (są już na mapie jako znaczniki/ruchy – nie powtarzać)
sekcja(`5. WYDARZENIA ${rok} Z KALENDARIUM (już na mapie – własne ruchy mają je uzupełniać, nie powielać)`);
const wyd = wczytajRok(rok).obiekty.filter(o => o.zrodloInformacji === `dokument-${rok}`);
const widziane = new Set();
for (const o of wyd) { const k = `${o.nazwa}|${o.data}`; if (widziane.has(k)) continue; widziane.add(k); out.push(`${o.data || ''} | ${o.nazwa}`); }
if (!wyd.length) out.push('(brak)');

// 6. Kategorie, kształty, strony
sekcja('6. KATEGORIE, KSZTAŁTY I STRONY');
const kat = new Set();
for (const o of wczytajRok(poprz).obiekty) if (o.kat) kat.add(o.kat);
out.push(`Kategorie użyte w ${poprz} (w ${rok} końcówka -${poprz} zamieniana na -${rok}; bez roku = kategoria wspólna dla wielu lat):`);
out.push([...kat].sort().join(', '));
const pk = path.join(KORZEN, 'zrodla', String(rok), 'kategorie.txt');
out.push('', `Kategorie, które rok ${rok} już ma (z kalendarium):`);
out.push(fs.existsSync(pk) ? fs.readFileSync(pk, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split(' | ')[0]).join(', ') : '(brak)');
out.push('', 'Kategorie nadrzędne: ' + idx.nadrzedne.map(n => n.id).join(', '));
out.push('', 'Istniejące kształty pomocnicze (nazwy do użycia w przytnij/odejmij; punkty [szer, dł]): ' + Object.entries(idx.ksztalty).map(([k, v]) => `${k}(${v.length})`).join(', '));
out.push('', 'Strony ruchów z kolorami (klucze koloryStron):', Object.entries(zasady.koloryStron).map(([k, v]) => `${k} ${v}`).join(', '));
out.push('', 'Nazwy państw w indeksie (do pola „państwa”): ' + idx.panstwa.map(p => p.nazwa).sort((a, b) => a.localeCompare(b, 'pl')).join(', '));

const folder = path.join(__dirname, 'robocze', 'chatgpt');
fs.mkdirSync(folder, { recursive: true });
fs.writeFileSync(path.join(folder, `dane-${rok}.txt`), out.join('\n') + '\n', 'utf8');

// Słownik miejsc
const miejsca = JSON.parse(fs.readFileSync(path.join(KORZEN, 'zrodla', 'miejsca.json'), 'utf8'));
const lista = Object.entries(miejsca.miejsca || miejsca).sort((a, b) => a[0].localeCompare(b[0], 'pl'));
fs.writeFileSync(path.join(folder, 'miejsca.txt'),
  'SŁOWNIK MIEJSC (nazwa | szerokość, długość). W trasie ruchu użyj dokładnie tej nazwy albo podaj nową jako Nazwa@szer,dł.\n' +
  lista.map(([n, c]) => `${n} | ${c[0]}, ${c[1]}`).join('\n') + '\n', 'utf8');

console.log(`Zapisano ${path.join(folder, `dane-${rok}.txt`)} (${(out.join('\n').length / 1024).toFixed(0)} KB) i miejsca.txt (${lista.length} miejsc).`);
