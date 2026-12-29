// Kontrola teczek: czas czytania, przypisy, plansze i punkty na mapkach, pliki obrazów, liczba źródeł, dowody.
//   node archiwum/narzedzia/sprawdz-teczke.js [id …] [--minuty] [--zrodla=<folder>]
// --minuty          wpisuje policzone minuty do teczki i do spis.json (liczba słów widocznych w teczce : 165)
// --zrodla=<folder> szuka cytatów z weryfikacja/<id>.json w zapisanych tekstach źródeł: <folder>/<numer źródła>*.txt
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..'), json = p => JSON.parse(fs.readFileSync(path.join(A, p), 'utf8'));
const arg = process.argv.slice(2), opcja = n => arg.find(a => a.startsWith('--' + n)), spisTekst = fs.readFileSync(path.join(A, 'dane/teczki/spis.json'), 'utf8');
const lista = arg.filter(a => !a.startsWith('--')), folder = opcja('zrodla')?.split('=')[1];
const ids = lista.length ? lista : JSON.parse(spisTekst).teczki.map(t => t.id);

/** Wszystko, co czytelnik widzi, oprócz listy źródeł */
function teksty(t) {
  const p = t.przebieg, l = t.liczby, d = t.dokument, tab = l?.tabela, w = [];
  const dodaj = (gdzie, ...x) => { for (const y of x.flat(9)) if (y) w.push([gdzie, String(y)]); };
  dodaj('góra', t.tytul, t.podtytul, t.ostrzezenie, t.obraz?.podpis); dodaj('wstęp', t.wstep);
  dodaj('przebieg', p.tytul);
  p.kroki.forEach((k, i) => dodaj(`krok ${i + 1}`, k.kiedy, k.tytul, k.tekst, k.obraz?.podpis));
  if (l) dodaj('liczby', l.tytul, l.wstep, l.wykres?.podpis, l.wykres?.czesci.map(c => c.nazwa), l.poWykresie, tab && [tab.tytul, tab.naglowki, tab.wiersze, tab.uwaga]);
  dodaj('ludzie', t.ludzie.tytul, t.ludzie.wstep, t.ludzie.obraz?.podpis); for (const o of t.ludzie.osoby) dodaj('ludzie: ' + o.imie, o.imie, o.kto, o.tekst);
  if (d) dodaj('dokument', d.tytul, d.opis, d.fragmenty, d.obraz?.podpis);
  dodaj('ocena', t.ocena.tytul, t.ocena.pewne); for (const s of t.ocena.sporne) dodaj('sporne', s.pytanie, s.odpowiedz);
  dodaj('dziś', t.dzis.tytul, t.dzis.tekst); dodaj('źródła', t.zrodla.wstep);
  return w;
}
const norm = s => s.toLowerCase().replace(/&[a-z#0-9]+;/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
let nowySpis = spisTekst;
for (const id of ids) {
  const plik = `dane/teczki/${id}.json`, t = json(plik), uwagi = [], tt = teksty(t), n = t.zrodla.lista.length, uzyte = new Set();
  const slowa = tt.reduce((s, [, x]) => s + x.replace(/\{\d+\}/g, '').split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length, 0), minuty = Math.max(1, Math.round(slowa / 165));
  let zdan = 0, malo = [];
  for (const [gdzie, x] of tt) {
    for (const m of x.matchAll(/\{(\d+)\}/g)) { uzyte.add(+m[1]); if (+m[1] < 1 || +m[1] > n) uwagi.push(`${gdzie}: nie ma źródła ${m[0]}`); }
    if (/\{\D|\{\d+\D|[^\d]\}/.test(x.replace(/\{\d+\}/g, ''))) uwagi.push(`${gdzie}: zepsuty przypis`);
    if (/["]/.test(x)) uwagi.push(`${gdzie}: prosty cudzysłów w „${x.slice(0, 40)}”`);
    for (const m of x.matchAll(/([^{}]+)((?:\{\d+\})+)/g)) { zdan++; const ile = new Set(m[2].match(/\d+/g)).size; if (ile < 3) malo.push(`${gdzie} (${ile}): ${m[1].trim().slice(-110)}`); }
  }
  // cytaty dokumentu i podpis wykresu strona pokazuje bez zamiany {2} na przypis
  for (const x of [...(t.dokument?.fragmenty ?? []), t.liczby?.wykres?.podpis ?? '']) if (/\{\d/.test(x)) uwagi.push(`numer źródła widoczny w tekście: „${x.slice(0, 40)}”`);
  if (t.liczby?.wykres && typeof t.liczby.wykres.jednostka !== 'number') uwagi.push('wykres: jednostka musi być liczbą');
  for (let i = 1; i <= n; i++) if (!uzyte.has(i)) uwagi.push(`źródło ${i} nieużyte`);
  for (const z of t.zrodla.lista) if (/wikipedia\.org/.test(z.link)) uwagi.push('Wikipedia w źródłach: ' + z.link);
  const plansze = new Map(t.przebieg.plansze.map(p => [p.id, p])), jest = p => fs.existsSync(path.join(A, 'teczki', id, p));
  for (const p of plansze.values()) if (p.obraz ? !jest(p.obraz) : !p.schemat && !jest(`mapa-${p.id}.svg`)) uwagi.push(`plansza ${p.id}: brak pliku (mapki-teczek.js ${id})`);
  t.przebieg.kroki.forEach((k, i) => {
    const p = plansze.get(k.plansza); if (!p) return uwagi.push(`krok ${i + 1}: nie ma planszy ${k.plansza}`);
    const pkt = new Set([...(p.punkty ?? []).map(x => x.nazwa)]), tr = new Set((p.trasy ?? []).map(x => x.id));
    for (const x of k.punkty ?? []) if (!pkt.has(x)) uwagi.push(`krok ${i + 1}: nie ma punktu ${x}`);
    for (const x of k.trasy ?? []) if (!tr.has(x)) uwagi.push(`krok ${i + 1}: nie ma trasy ${x}`);
  });
  for (const o of [t.obraz, t.ludzie.obraz, t.dokument?.obraz, ...t.przebieg.kroki.map(k => k.obraz)]) if (o && !jest(o.plik)) uwagi.push('brak obrazu ' + o.plik);
  console.log(`\n${id}: ${slowa} słów, ${(slowa / 165).toFixed(1)} min, ${t.przebieg.kroki.length} kroków, ${t.ludzie.osoby.length} osób, ${n} źródeł; zdań z przypisem ${zdan}, z mniej niż 3 źródłami ${malo.length}`);
  for (const u of uwagi) console.log('  ! ' + u);
  if (lista.length) for (const m of malo) console.log('  – ' + m);
  if (folder) {
    const w = json(`weryfikacja/${id}.json`), pliki = fs.readdirSync(folder), teksty = {}, bez = new Set(); let ok = 0;
    for (const f of w.fakty) for (const d of f.dowody ?? []) {
      const nr = d.zrodlo;
      teksty[nr] ??= norm(pliki.filter(p => new RegExp(`^0*${nr}(\\D.*)?\\.txt$`).test(p)).map(p => fs.readFileSync(path.join(folder, p), 'utf8')).join(' '));
      if (!teksty[nr]) { bez.add(nr); continue; }
      if (/^\s*\(|\(streszczenie\)|^s\. /.test(d.cytat)) continue;
      const zle = d.cytat.replace(/\((s|str|p)\.[^)]*\)/g, '').split(/…|\.\.\.|\[[^\]]*\]/).filter(c => norm(c).length > 7 && !teksty[nr].includes(norm(c)));
      if (zle.length) console.log(`  ? źródło ${nr}, cytatu nie ma w tekście: ${zle[0].trim().slice(0, 130)}`); else ok++;
    }
    console.log(`  cytaty potwierdzone: ${ok}${bez.size ? `; bez zapisanego tekstu źródła: ${[...bez].join(', ')}` : ''}`);
  }
  if (opcja('minuty')) {
    const p = path.join(A, plik), s = fs.readFileSync(p, 'utf8');
    fs.writeFileSync(p, s.replace(/("minuty":\s*)\d+/, `$1${minuty}`));
    nowySpis = nowySpis.split('\n').map(l => l.includes(`{"id":"${id}"`) && l.includes('"epoka"') ? l.replace(/("minuty":)\d+/, `$1${minuty}`) : l).join('\n');
  }
}
if (opcja('minuty') && nowySpis !== spisTekst) { JSON.parse(nowySpis); fs.writeFileSync(path.join(A, 'dane/teczki/spis.json'), nowySpis); }
