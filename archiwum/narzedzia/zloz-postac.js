// Składa kartę postaci ze szkicu i wstawia ją do archiwum.
//   node archiwum/narzedzia/zloz-postac.js <id> [id …]   szkic: narzedzia/szkice-postaci/<id>.json (wzór: pilsudski.json)
//   node archiwum/narzedzia/zloz-postac.js --stan        które osoby z listy (szkice-postaci/_lista.json) mają już kartę
//   node archiwum/narzedzia/zloz-postac.js --mapa <id>   wydarzenia z mapy, w których pada nazwisko (id, rok, nazwa)
//   node archiwum/narzedzia/zloz-postac.js --mapa "Brześć|brzesk" --lata=1917-1918       to samo dla dowolnych słów
//   node archiwum/narzedzia/zloz-postac.js --opis <id wydarzenia> [id …]                   opisy, uwagi i źródła tych wydarzeń
// W szkicu przypis to klucz źródła, np. {suleja}. Skrypt sam zamienia klucze na numery i tworzy:
//   dane/postacie/<id>.json, weryfikacja/postac-<id>.json, a potem (sprawdz-postac.js, spis-osob.js) dane/postacie/spis.json i dane/osoby.json.
// Poprawka gotowej karty: zmienić szkic i złożyć ją jeszcze raz.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const N = __dirname, A = path.join(N, '..'), S = path.join(N, 'szkice-postaci'), arg = process.argv.slice(2), ids = arg.filter(a => !a.startsWith('--'));
const zapiszPlik = (p, t) => { const tmp = `${p}.${process.pid}.tmp`; fs.writeFileSync(tmp, t); try { fs.renameSync(tmp, p); } catch { fs.writeFileSync(p, t); fs.rmSync(tmp, { force: true }); } };   // inny wątek nigdy nie widzi pliku zapisanego do połowy
const jest = id => fs.existsSync(path.join(A, 'dane/postacie', id + '.json'));

if (arg.includes('--stan')) {
  const lista = JSON.parse(fs.readFileSync(path.join(S, '_lista.json'), 'utf8')).osoby, gotowe = lista.filter(o => jest(o.id)), watki = new Map();
  for (const o of lista) if (!jest(o.id) && o.watek) watki.set(o.watek, [...(watki.get(o.watek) ?? []), o.id]);
  console.log(`Gotowe: ${gotowe.length} z ${lista.length}${gotowe.length ? ' (' + gotowe.map(o => o.id).join(', ') + ')' : ''}`);
  for (const [w, l] of [...watki].sort((a, b) => a[0] - b[0])) console.log(`WĄTEK ${w}: ${l.join(', ')}`);
  process.exit();
}
const czytaj = p => JSON.parse(fs.readFileSync(path.join(A, 'dane', p), 'utf8'));
if (arg.includes('--mapa') || arg.includes('--opis')) {
  const opisy = Object.assign({}, ...fs.readdirSync(path.join(A, 'dane/opisy')).map(f => czytaj('opisy/' + f)));
  if (arg.includes('--opis')) for (const i of ids) console.log(`\n== ${i}\n${i in opisy ? [opisy[i]].flat().filter(Boolean).join('\n-- ') : 'nie ma takiego wydarzenia'}`);
  else {
    const o = JSON.parse(fs.readFileSync(path.join(S, '_lista.json'), 'utf8')).osoby.find(x => x.id === ids[0]), re = new RegExp(o?.szukaj ?? ids[0], o ? 'u' : 'iu'), l = (arg.find(a => a.startsWith('--lata=')) ?? '').match(/\d{4}/g)?.map(Number) ?? [];
    const w = czytaj('wydarzenia.json').wydarzenia.map(x => ({ rok: x[0], nazwa: x[3], ids: x[9].map(m => m[0]) })).filter(x => !l.length || x.rok >= l[0] && x.rok <= (l[1] ?? l[0])).filter(x => re.test(x.nazwa + ' ' + x.ids.map(i => [opisy[i] ?? ''].flat()[0]).join(' ')));
    for (const x of w) console.log(`${x.rok}  ${x.ids[0]}  ${x.nazwa}`);
    console.log(`Razem: ${w.length}`);
  }
  process.exit();
}
if (!ids.length) { console.log('Podaj id osoby, np. node archiwum/narzedzia/zloz-postac.js pilsudski'); process.exit(1); }

const POLA = ['id', 'imie', 'nazwisko', 'lata', 'kto', 'podtytul', 'szukaj', 'metryczka', 'wstep', 'okresy', 'decyzje', 'os', 'bilans', 'sporne', 'ludzie'];
const KLUCZ = /\{([\p{L}\p{N}_-]+)\}/gu;
let zle = false;
for (const id of ids) {
  const blad = t => { console.log(`${id}: ${t}`); zle = true; };
  let s;
  try { s = JSON.parse(fs.readFileSync(path.join(S, id + '.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { blad('nie da się wczytać szkicu: ' + e.message); continue; }
  const brak = [...POLA, 'zrodla', 'dowody'].filter(p => !(p in s));
  if (brak.length) { blad('w szkicu brakuje pól: ' + brak.join(', ')); continue; }
  if (s.id !== id) { blad(`pole id to „${s.id}”, a plik nazywa się ${id}.json`); continue; }
  const kolejnosc = [], obejdz = (o, f) => typeof o === 'string' ? f(o) : Array.isArray(o) ? o.map(x => obejdz(x, f)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, obejdz(v, f)])) : o;
  const karta = Object.fromEntries(POLA.map(p => [p, s[p]])), { szukaj, ...bezSzukaj } = karta;      // w wyrażeniu regularnym klamry znaczą co innego
  obejdz(bezSzukaj, t => { for (const m of t.matchAll(KLUCZ)) if (!kolejnosc.includes(m[1])) kolejnosc.push(m[1]); return t; });
  const nieznane = kolejnosc.filter(k => !s.zrodla[k]), zbedne = Object.keys(s.zrodla).filter(k => !kolejnosc.includes(k)), wDowodach = new Set(s.dowody.flatMap(d => Object.keys(d.zrodla)));
  if (nieznane.length) { blad('w tekście są klucze, których nie ma w „zrodla”: ' + nieznane.join(', ')); continue; }
  if (zbedne.length) console.log(`${id}: źródła nieużyte w tekście, pomijam: ${zbedne.join(', ')}`);
  for (const k of kolejnosc) { if (!wDowodach.has(k)) blad(`źródło „${k}” nie ma wpisu w „dowody”`); if (!['otwarte', 'fragment', 'mapa'].includes(s.zrodla[k].stan)) blad(`źródło „${k}”: stan ma być otwarte, fragment albo mapa`); }
  const nr = new Map(kolejnosc.map((k, i) => [k, i + 1]));
  const numeruj = t => t.replace(/(?:\{[\p{L}\p{N}_-]+\})+/gu, m => [...new Set([...m.matchAll(KLUCZ)].map(x => nr.get(x[1])))].sort((a, b) => a - b).map(n => `{${n}}`).join(''));
  const grupy = new Map(); for (const k of kolejnosc) if (s.zrodla[k].grupa) grupy.set(s.zrodla[k].grupa, [...(grupy.get(s.zrodla[k].grupa) ?? []), nr.get(k)]);
  const razem = [...grupy].filter(([, l]) => l.length > 1).map(([g, l]) => `${g} (${l.join(', ')})`);
  const wstep = `${razem.length ? `Teksty z jednego miejsca liczą się jako jedno źródło: ${razem.join('; ')}. ` : ''}Gdy fakt ma mniej niż trzy źródła, karta mówi, kto go podaje. Nie wszystkie sprawdzono w całości. Stan każdego opisuje plik weryfikacja/postac-${id}.json.`;
  const gotowa = { ...obejdz(bezSzukaj, numeruj), szukaj, minuty: 0, zrodla: { wstep, lista: kolejnosc.map(k => ({ opis: s.zrodla[k].opis, link: s.zrodla[k].link ?? '', ...(s.zrodla[k].jezyk ? { jezyk: s.zrodla[k].jezyk } : {}) })) } };
  const STAN = { otwarte: 'otwarte', fragment: 'tylko fragment', mapa: 'z opisu na mapie' };
  const weryfikacja = { postac: id, zasada: 'Każdy fakt: co najmniej 3 niezależne źródła albo nazwa źródła w tekście. Wpisy to streszczenia, nie dosłowne cytaty. Źródło „z opisu na mapie” jest podane w danych mapy i nie było otwierane ponownie.',
    zrodla: kolejnosc.map(k => ({ nr: nr.get(k), opis: s.zrodla[k].opis, link: s.zrodla[k].link ?? '', stan: STAN[s.zrodla[k].stan], ...(s.zrodla[k].grupa ? { grupa: s.zrodla[k].grupa } : {}) })),
    fakty: s.dowody.map(d => ({ gdzie: d.gdzie, fakt: d.fakt, dowody: Object.entries(d.zrodla).filter(([k]) => nr.has(k)).map(([k, t]) => ({ zrodlo: nr.get(k), cytat: '(streszczenie) ' + t })).sort((a, b) => a.zrodlo - b.zrodlo) })), rozbieznosci: s.rozbieznosci ?? [] };
  fs.mkdirSync(path.join(A, 'dane/postacie'), { recursive: true });
  zapiszPlik(path.join(A, 'dane/postacie', id + '.json'), JSON.stringify(gotowa, null, 1) + '\n');
  zapiszPlik(path.join(A, 'weryfikacja', `postac-${id}.json`), JSON.stringify(weryfikacja, null, 1) + '\n');
}
const uruchom = (plik, ...a) => spawnSync(process.execPath, [path.join(N, plik), ...a], { stdio: 'inherit' }).status;
const zlozone = ids.filter(jest);
if (zlozone.length) { if (uruchom('sprawdz-postac.js', ...zlozone, '--zapisz', '--malo')) zle = true; if (uruchom('spis-osob.js')) zle = true; }
console.log(zle ? '\nSą uwagi (!). Popraw szkic i złóż kartę jeszcze raz.' : '\nBez uwag. Sprawdź jeszcze zdania z „–”: każde musi mówić, kto to podaje.');
process.exitCode = zle ? 1 : 0;
