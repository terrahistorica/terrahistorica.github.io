// Kontrola kart postaci: czas czytania, budowa, przypisy, liczba źródeł, wydarzenia z mapy, dowody.
//   node archiwum/narzedzia/sprawdz-postac.js [id …] [--zapisz] [--malo]
// --zapisz wpisuje do karty minuty i listę wydarzeń z życia tej osoby, w których pada jej nazwisko (pole „szukaj” to wyrażenie regularne),
//          i odświeża dane/postacie/spis.json. Powtórzyć po zmianie w spisie wydarzeń, potem uruchomić spis-osob.js.
// --malo   wypisuje zdania, za którymi stoją mniej niż 3 niezależne źródła: każde musi mówić, kto to podaje.
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..'), P = 'dane/postacie', json = p => JSON.parse(fs.readFileSync(path.join(A, p), 'utf8')), jest = p => fs.existsSync(path.join(A, p));
const arg = process.argv.slice(2), zapisz = arg.includes('--zapisz'), pokazMalo = arg.includes('--malo'), wybrane = arg.filter(a => !a.startsWith('--'));
const wszystkie = fs.readdirSync(path.join(A, P)).filter(f => f.endsWith('.json') && f !== 'spis.json').map(f => f.slice(0, -5)), ids = wybrane.length ? wybrane : wszystkie;
const zapiszPlik = (p, t) => { const tmp = `${p}.${process.pid}.tmp`; fs.writeFileSync(tmp, t); try { fs.renameSync(tmp, p); } catch { fs.writeFileSync(p, t); fs.rmSync(tmp, { force: true }); } };   // inny wątek nigdy nie widzi pliku zapisanego do połowy
const RODZAJE = ['niewola', 'walka', 'praca', 'wladza', 'przerwa'];
const NAJWIECEJ = 120;                                          // tyle wydarzeń z mapy mieści karta; przy większej liczbie zostają największe znaczniki
const wydarzenia = json('dane/wydarzenia.json').wydarzenia.map(w => ({ rok: w[0], nazwa: w[3], rozmiar: w[7], ids: w[9].map(m => m[0]) })), znane = new Set(wydarzenia.flatMap(w => w.ids));
const opisy = Object.assign({}, ...fs.readdirSync(path.join(A, 'dane/opisy')).map(f => json('dane/opisy/' + f)));
for (const w of wydarzenia) w.tekst = w.nazwa + ' ' + w.ids.map(i => [opisy[i] ?? ''].flat()[0]).join(' ');

/** Wszystko, co czytelnik widzi, oprócz listy źródeł i wydarzeń; ostatni jest wstęp do źródeł (nie liczy się do czasu czytania) */
const teksty = k => [k.imie, k.podtytul, k.metryczka, k.wstep, k.okresy.map(o => [o.nazwa, o.lata]), k.decyzje.map(d => [d.rok, d.pytanie, d.powod, d.cel, d.skutek, d.szczegol]), k.os.map(o => [o.kiedy, o.tekst, o.za]), k.bilans.tytul, k.bilans.lewy, k.bilans.prawy, k.sporne.map(s => [s.pytanie, s.odpowiedz]), k.ludzie.map(l => l.slice(0, 2)), k.zrodla.wstep].flat(9).filter(Boolean);
let bledy = 0;
for (const id of ids) {
  const k = json(`${P}/${id}.json`), t = teksty(k), n = k.zrodla.lista.length, uwagi = [], uzyte = new Set(), malo = [];
  const w = jest(`weryfikacja/postac-${id}.json`) ? json(`weryfikacja/postac-${id}.json`) : null, grupa = i => w?.zrodla[i - 1]?.grupa || i;
  const slowa = t.slice(0, -1).join(' ').replace(/\{\d+\}/g, '').split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length, minuty = Math.max(1, Math.round(slowa / 165));
  let miejsc = 0;
  for (const x of t) {
    for (const m of x.matchAll(/([^{}]*)((?:\{\d+\})+)/g)) {
      const nr = m[2].match(/\d+/g).map(Number); miejsc++;
      nr.forEach(i => { uzyte.add(i); if (i < 1 || i > n) uwagi.push('nie ma źródła ' + i); });
      if (new Set(nr.map(grupa)).size < 3) malo.push(m[1].trim().slice(-170));
    }
    if (/["]/.test(x)) uwagi.push('prosty cudzysłów: ' + x.slice(0, 50));
    if (/[{}]/.test(x.replace(/\{\d+\}/g, ''))) uwagi.push('zepsuty przypis: ' + x.slice(0, 50));
    if (/[Ss]owiec/.test(x)) uwagi.push('„sowiecki” zamiast „radziecki”: ' + x.slice(0, 50));
  }
  if (slowa > 1567) uwagi.push(`za długo: ${slowa} słów, karta ma mieć najwyżej 1567 (9 minut)`);
  if (slowa < 1320) uwagi.push(`za krótko: ${slowa} słów, zdania mają być rozwinięte (1400–1567)`);
  if (k.decyzje.length < 3 || k.decyzje.length > 5) uwagi.push(`decyzji ma być od 3 do 5, jest ${k.decyzje.length}`);
  for (const d of k.decyzje) for (const c of ['powod', 'cel', 'skutek']) if (!Array.isArray(d[c]) || !d[c].length) uwagi.push(`decyzja ${d.rok}: brak pola „${c}”`);
  if (k.os.length < 8) uwagi.push(`za mało dat: ${k.os.length}, ma być od 10 do 14`);
  if (k.sporne.length < 2) uwagi.push('za mało spraw spornych, mają być od 3 do 5');
  for (const o of k.okresy) if (!RODZAJE.includes(o.rodzaj)) uwagi.push(`okres „${o.nazwa}”: rodzaj ma być jednym z: ${RODZAJE.join(', ')}`);
  for (const o of k.okresy) if (!(o.od < o.do)) uwagi.push('okres z błędnymi latami: ' + o.nazwa);
  for (let i = 1; i <= n; i++) if (!uzyte.has(i)) uwagi.push(`źródło ${i} nieużyte`);
  for (const z of k.zrodla.lista) if (/wikipedi|wikiwand/i.test(z.link + z.opis)) uwagi.push('Wikipedia w źródłach: ' + z.opis);
  for (const x of [...k.decyzje.map(d => d.wydarzenie), ...k.os.map(o => o.wydarzenie), ...k.ludzie.map(l => l[2])]) if (x && !znane.has(x)) uwagi.push('nie ma wydarzenia ' + x);
  for (const o of k.os) if (o.teczka && !jest(`dane/teczki/${o.teczka[0]}.json`)) uwagi.push('nie ma teczki ' + o.teczka[0]);
  if (!w) uwagi.push('brak dowodów: weryfikacja/postac-' + id + '.json');
  else { const maDowod = new Set(w.fakty.flatMap(f => f.dowody.map(d => d.zrodlo))); for (let i = 1; i <= n; i++) if (!maDowod.has(i)) uwagi.push(`źródło ${i} bez dowodu w weryfikacji`); }
  const l = (k.lata ?? '').match(/\d{4}/g)?.map(Number) ?? [], od = l[0] ? l[0] + 14 : 1900, doo = l[1] ? l[1] + 1 : 2100, re = new RegExp(k.szukaj, 'u');
  const trafione = wydarzenia.filter(x => x.rok >= od && x.rok <= doo && re.test(x.tekst));
  const naMapie = (trafione.length > NAJWIECEJ ? (z => trafione.filter(x => z.has(x)))(new Set([...trafione].sort((a, b) => b.rozmiar - a.rozmiar).slice(0, NAJWIECEJ))) : trafione).map(x => [x.ids[0], x.rok, x.nazwa]);
  if (!zapisz && (k.minuty !== minuty || k.naMapieRazem !== trafione.length)) uwagi.push('minuty albo lista wydarzeń do odświeżenia (--zapisz)');
  if (zapisz) { k.minuty = minuty; k.naMapie = naMapie; k.naMapieRazem = trafione.length; zapiszPlik(path.join(A, P, id + '.json'), JSON.stringify(k, null, 1).replace(/\[\n\s+("[^"\n]*"),\n\s+(\d+),\n\s+("(?:[^"\\\n]|\\.)*")\n\s+\]/g, '[$1, $2, $3]') + '\n'); }
  console.log(`${id}: ${slowa} słów, ${(slowa / 165).toFixed(1)} min, ${k.decyzje.length} decyzje, ${k.os.length} dat, ${n} źródeł; miejsc z przypisem ${miejsc}, z mniej niż 3 niezależnymi źródłami ${malo.length}; wydarzeń na mapie ${trafione.length}`);
  const u = [...new Set(uwagi)]; bledy += u.length;
  for (const x of u) console.log('  ! ' + x);
  if (pokazMalo) for (const x of malo) console.log('  – ' + x);
}
if (zapisz) {
  const postacie = wszystkie.map(id => json(`${P}/${id}.json`)).map(k => ({ id: k.id, imie: k.imie, nazwisko: k.nazwisko, lata: k.lata, kto: k.kto, podtytul: k.podtytul, minuty: k.minuty })).sort((a, b) => a.nazwisko.localeCompare(b.nazwisko, 'pl') || a.imie.localeCompare(b.imie, 'pl'));
  zapiszPlik(path.join(A, P, 'spis.json'), '{\n"opis":"Plik tworzy skrypt archiwum/narzedzia/sprawdz-postac.js --zapisz – nie zmieniać ręcznie",\n"postacie":[\n' + postacie.map(p => JSON.stringify(p)).join(',\n') + '\n]}\n');
}
process.exitCode = bledy ? 1 : 0;
