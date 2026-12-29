// Kontrola pełnych opracowań: długość, przypisy, obrazy i mapki, powtórzenia, osoby, dowody i cytaty.
//   node archiwum/narzedzia/sprawdz-opracowanie.js [id …] [--minuty] [--zrodla=<folder>]
// Bez id – wszystkie z listy „opracowania” w spis.json.
// --minuty          wpisuje policzone minuty do opracowania i do spis.json (liczba słów : 165)
// --zrodla=<folder> szuka cytatów z weryfikacja/opracowanie-<id>.json w zapisanych tekstach źródeł: <folder>/<numer źródła>*.txt
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..'), json = p => JSON.parse(fs.readFileSync(path.join(A, p), 'utf8'));
const arg = process.argv.slice(2), opcja = n => arg.find(a => a.startsWith('--' + n)), SPIS = 'dane/teczki/spis.json';
const lista = arg.filter(a => !a.startsWith('--')), folder = opcja('zrodla')?.split('=')[1];
const ids = lista.length ? lista : json(SPIS).opracowania.map(t => t.id);
const norm = s => s.toLowerCase().replace(/&[a-z#0-9]+;/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
const przypisy = x => [...x.matchAll(/\{(\d+)\}/g)].map(m => +m[1]), bez = x => x.replace(/\{\d+\}/g, '');
const slowa = x => bez(x).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));

/** Wszystko, co czytelnik widzi, oprócz listy źródeł: [miejsce, tekst, czy strona zamienia {2} na przypis] */
function teksty(t) {
  const w = [], dodaj = (gdzie, x, zPrzypisem = true) => { for (const y of [x].flat(9)) if (y) w.push([gdzie, String(y), zPrzypisem]); };
  dodaj('góra', [t.tytul, t.podtytul, t.ostrzezenie], false); dodaj('góra', t.obraz?.podpis); dodaj('wstęp', t.wstep);
  for (const r of t.rozdzialy) {
    dodaj(r.id, r.tytul, false);
    for (const b of r.tresc) {
      if (typeof b === 'string') dodaj(r.id, b);
      else if (b.h) dodaj(r.id, b.h, false);
      else if (b.obraz) dodaj(r.id, b.obraz.podpis);
      else if (b.mapa) dodaj(r.id, b.podpis);
      else if (b.tabela) { dodaj(r.id, [b.tabela.tytul, b.tabela.wiersze, b.tabela.uwaga]); dodaj(r.id, b.tabela.naglowki, false); }
      else if (b.cytat) { dodaj(r.id, b.cytat, false); dodaj(r.id, b.kto); }
      else if (b.ramka) { dodaj(r.id, b.ramka, false); dodaj(r.id, b.tekst); }
      else w.push([r.id, '?? nieznany blok ' + JSON.stringify(b).slice(0, 60), true]);
    }
  }
  for (const o of t.ludzie?.osoby ?? []) { dodaj('ludzie', [o.imie, o.kto], false); dodaj('ludzie', o.tekst); }
  if (t.ocena) { dodaj('ocena', t.ocena.pewne); for (const s of t.ocena.sporne) { dodaj('ocena', s.pytanie, false); dodaj('ocena', s.odpowiedz); } }
  dodaj('źródła', t.zrodla.wstep);
  return w;
}

for (const id of ids) {
  const plik = `dane/opracowania/${id}.json`, t = json(plik), uwagi = [], tt = teksty(t), n = t.zrodla.lista.length, teczka = json(`dane/teczki/${id}.json`);
  const ile = tt.reduce((s, [, x]) => s + slowa(x).length, 0), minuty = Math.max(1, Math.round(ile / 165)), uzyte = new Set(), malo = [], bezPrzypisu = [];
  for (const [gdzie, x, zPrz] of tt) {
    if (x.startsWith('??')) uwagi.push(`${gdzie}: ${x}`);
    if (!zPrz && /\{\d/.test(x)) uwagi.push(`${gdzie}: numer źródła byłby widoczny w tekście „${x.slice(0, 50)}”`);
    for (const k of przypisy(x)) { uzyte.add(k); if (k < 1 || k > n) uwagi.push(`${gdzie}: nie ma źródła {${k}}`); }
    if (/[{}]/.test(bez(x))) uwagi.push(`${gdzie}: zepsuty przypis w „${x.slice(0, 50)}”`);
    if (/"/.test(x)) uwagi.push(`${gdzie}: prosty cudzysłów w „${x.slice(0, 50)}”`);
    if (/\s{2}| [,.;:]|\.\.(?!\.)/.test(bez(x))) uwagi.push(`${gdzie}: zbędna spacja albo kropka w „${bez(x).match(/.{0,25}(\s{2}| [,.;:]|\.\.).{0,20}/)?.[0]}”`);
    if (!zPrz) continue;
    for (const m of x.matchAll(/([^{}]+)((?:\{\d+\})+)/g)) if (/\d/.test(m[1]) && new Set(przypisy(m[2])).size < 3) malo.push(`${gdzie} (${new Set(przypisy(m[2])).size}): ${m[1].trim().slice(-150)}`);
    const ogon = x.replace(/^[\s\S]*\}/, '').trim();
    if (/\d/.test(ogon) && slowa(ogon).length > 3 && !/^(źródła|góra)$/.test(gdzie)) bezPrzypisu.push(`${gdzie}: ${ogon.slice(0, 140)}`);
  }
  const nieuzyte = []; for (let i = 1; i <= n; i++) if (!uzyte.has(i)) nieuzyte.push(i);
  if (nieuzyte.length) uwagi.push('źródła nieużyte: ' + nieuzyte.join(', '));
  for (const z of t.zrodla.lista) if (/wikipedia\.org|youtube\.com/.test(z.link)) uwagi.push('niedozwolone źródło: ' + z.link);
  if (new Set(t.rozdzialy.map(r => r.id)).size < t.rozdzialy.length) uwagi.push('powtórzone id rozdziału');
  // obrazy i mapki
  const jest = p => fs.existsSync(path.join(A, 'teczki', id, p)), bloki = t.rozdzialy.flatMap(r => r.tresc).filter(b => typeof b === 'object');
  for (const o of [t.obraz, ...bloki.map(b => b.obraz)]) if (o && (!jest(o.plik) || !o.alt || !o.podpis)) uwagi.push('obraz: brak pliku, opisu albo podpisu: ' + o.plik);
  for (const b of bloki) if (b.mapa && !jest(`mapa-${b.mapa}.svg`)) uwagi.push(`mapka ${b.mapa}: brak pliku (mapki-teczek.js ${id})`);
  // osoby: to samo nazwisko co w teczce musi mieć ten sam zapis
  const wTeczce = teczka.ludzie.osoby.map(o => o.imie);
  for (const o of t.ludzie?.osoby ?? []) { const p = wTeczce.find(x => x !== o.imie && x.split(' ').at(-1) === o.imie.split(' ').at(-1)); if (p) uwagi.push(`osoba „${o.imie}” ma w teczce inny zapis: „${p}”`); }
  // powtórzenia: ten sam ciąg 9 słów w dwóch miejscach
  const ciagi = new Map();
  for (const [gdzie, x] of tt) { const s = slowa(x).map(norm); for (let i = 0; i + 9 <= s.length; i++) { const k = s.slice(i, i + 9).join(' '); if (ciagi.has(k)) { if (!ciagi.get(k).zgloszony) uwagi.push(`powtórzenie (${ciagi.get(k).gdzie} i ${gdzie}): ${k}`); ciagi.get(k).zgloszony = true; i += 8; } else ciagi.set(k, { gdzie }); } }
  console.log(`\n${id}: ${ile} słów, ${(ile / 165).toFixed(1)} min, ${t.rozdzialy.length} rozdziałów, ${t.ludzie?.osoby.length ?? 0} osób, ${n} źródeł, ${bloki.filter(b => b.obraz).length} zdjęć, ${bloki.filter(b => b.mapa).length} mapek`);
  // dowody: każde źródło użyte w rozdziale ma mieć dowód z tego rozdziału albo z teczki (te same numery źródeł)
  const pw = `weryfikacja/opracowanie-${id}.json`;
  if (!fs.existsSync(path.join(A, pw))) uwagi.push('brak pliku ' + pw);
  else {
    const w = json(pw), zTeczki = new Set(json(`weryfikacja/${id}.json`).fakty.flatMap(f => (f.dowody ?? []).map(d => d.zrodlo)));
    for (const g of new Set(tt.map(x => x[0]))) {
      if (['ludzie', 'ocena', 'źródła', 'góra', 'wstęp'].includes(g)) continue;
      const mam = new Set(w.fakty.filter(f => f.rozdzial === g).flatMap(f => f.dowody.map(d => d.zrodlo)));
      const brak = [...new Set(tt.filter(x => x[0] === g).flatMap(x => przypisy(x[1])))].filter(k => !mam.has(k));
      if (brak.length) uwagi.push(`${g}: brak dowodu w tym rozdziale dla źródeł ${brak.map(k => k + (zTeczki.has(k) ? ' (jest w teczce)' : '')).join(', ')}`);
    }
    if (folder) {
      const pliki = fs.readdirSync(folder), zrodlo = {}, bezTekstu = new Set(); let ok = 0, opisowe = 0;
      for (const f of w.fakty) for (const d of f.dowody) {
        const nr = d.zrodlo;
        zrodlo[nr] ??= norm(pliki.filter(p => new RegExp(`^0*${nr}(\\D.*)?\\.txt$`).test(p)).map(p => fs.readFileSync(path.join(folder, p), 'utf8')).join(' '));
        if (!zrodlo[nr]) { bezTekstu.add(nr); continue; }
        if (/^\s*\(|\(streszczenie\)|^s\. /.test(d.cytat)) { opisowe++; continue; }
        const zle = d.cytat.replace(/\((s|str|p)\.[^)]*\)/g, '').split(/…|\.\.\.|\[[^\]]*\]/).filter(c => norm(c).length > 7 && !zrodlo[nr].includes(norm(c)));
        if (zle.length) console.log(`  ? źródło ${nr}, cytatu nie ma w tekście: ${zle[0].trim().slice(0, 130)}`); else ok++;
      }
      console.log(`  dowody: ${w.fakty.length} faktów, cytaty potwierdzone: ${ok}, streszczenia: ${opisowe}${bezTekstu.size ? `; bez zapisanego tekstu źródła: ${[...bezTekstu].join(', ')}` : ''}`);
    }
  }
  for (const u of uwagi) console.log('  ! ' + u);
  if (lista.length) { for (const m of malo) console.log('  – ' + m); for (const m of bezPrzypisu) console.log('  0 ' + m); }
  if (opcja('minuty')) {
    const p = path.join(A, plik); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/("minuty":\s*)\d+/, `$1${minuty}`));
    const s = path.join(A, SPIS), nowy = fs.readFileSync(s, 'utf8').split('\n').map(l => l.includes(`{"id":"${id}"`) && l.includes('"zacheta"') ? l.replace(/("minuty":)\d+/, `$1${minuty}`) : l).join('\n');
    JSON.parse(nowy); fs.writeFileSync(s, nowy);
  }
}
