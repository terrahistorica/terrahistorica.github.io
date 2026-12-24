const { fs, path, GLOWNY, DANE, WYNIKI, KATEGORIE, json, wczytaj } = require('./wspolne.js');
const w = wczytaj(), kat = Object.values(KATEGORIE), lata = {}, sumy = {};
for (const z of w) { (lata[z._plikRok] ??= {})[z._kategoria] = (lata[z._plikRok][z._kategoria] || 0) + 1; }
const wZakresie = w.filter(z => z._plikRok <= 2019);
for (const z of w) { const s = sumy[z._kategoria] ??= [0, 0]; s[z._plikRok <= 2019 ? 0 : 1]++; }
let m = `# Etap 1 – gdzie są znaczniki i ile ich jest\n\nPliki: \`mapa-historyczna/dane/obiekty/<rok>.json\` (jeden plik na rok).\n\n- Razem znaczników: **${w.length}**\n- 1900–2019: **${wZakresie.length}**\n- 2020–2026: **${w.length - wZakresie.length}**\n\n## Kategorie (według koloru z legendy mapy)\n\n| Kategoria | 1900–2019 | 2020–2026 | Razem |\n|---|---:|---:|---:|\n`;
Object.entries(sumy).sort((a, b) => b[1][0] - a[1][0]).forEach(([k, s]) => m += `| ${k} | ${s[0]} | ${s[1]} | ${s[0] + s[1]} |\n`);
const bez = [];
m += `\n## Lata\n\n| Rok | Razem | ${kat.join(' | ')} |\n|---|---:|${kat.map(() => '---:').join('|')}|\n`;
for (let r = 1900; r <= 2026; r++) { const l = lata[r] || {}; const s = Object.values(l).reduce((a, b) => a + b, 0); if (!s) bez.push(r); m += `| ${r} | ${s} | ${kat.map(k => l[k] || 0).join(' | ')} |\n`; }
m += `\nLata bez żadnego znacznika: ${bez.join(', ') || 'brak'}.\n`;
const g = json(path.join(DANE, 'gospodarka.json')).obiekty.filter(o => o.typ === 'znacznik'), gw = {};
g.forEach(o => gw[o.warstwa] = (gw[o.warstwa] || 0) + 1);
m += `\n## Osobno: warstwa „Gospodarka” (nie wliczona)\n\n\`mapa-historyczna/dane/gospodarka.json\`: ${g.length} znaczników (${Object.entries(gw).map(([k, n]) => k + ' ' + n).join(', ')}).\n`;
// Wykazy źródeł
const zt = path.join(GLOWNY, '..', 'zrodla-terra');
m += `\n## Źródła\n\nFolder \`../zrodla-terra\`: ${fs.existsSync(zt) ? 'istnieje: ' + fs.readdirSync(zt).join(', ') : '**nie istnieje**'}.\n\nLinki zachowane w \`mapa-historyczna/zrodla/<rok>/\`:\n\n| Rok | znaczniki.txt | uwagi.txt | inne .txt |\n|---|---:|---:|---:|\n`;
const zr = path.join(GLOWNY, 'mapa-historyczna', 'zrodla'), ile = [0, 0, 0], latZ = [];
for (let r = 1900; r <= 2026; r++) {
  const d = path.join(zr, String(r)); if (!fs.existsSync(d)) continue;
  const s = [new Set, new Set, new Set];
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) (fs.readFileSync(path.join(d, f), 'utf8').match(/https?:\/\/[^\s)>|"]+/g) || []).forEach(u => s[f === 'znaczniki.txt' ? 0 : f === 'uwagi.txt' ? 1 : 2].add(u));
  if (s.some(x => x.size)) m += `| ${r} | ${s.map(x => x.size).join(' | ')} |\n`;
  s.forEach((x, i) => ile[i] += x.size); if (s[0].size) latZ.push(`${r} (${s[0].size})`);
}
m += `| razem | ${ile.join(' | ')} |\n`;
fs.writeFileSync(path.join(WYNIKI, 'etap1-spis.md'), m);
console.log(m.split('## Lata')[0], 'bez:', bez.join(), '\nlinki znaczniki/uwagi/inne', ile, 'lata z linkami w znaczniki.txt:', latZ.join(', '));
// Dopisek ustalony ręcznie po przejrzeniu PDF-ów skryptem pdf-tekst.js (2026-12-23).
fs.appendFileSync(path.join(WYNIKI, 'etap1-spis.md'), `
Linki z \`uwagi.txt\` są podane dla całego roku; w obejrzanych plikach (1951, 1975) dotyczą głównie granic i statusów. Nie są przypisane do pojedynczych znaczników.

Oryginalne kalendaria: \`Pulpit/pliki/Historia/Wydarzenia/\` (55 plików PDF, 1900–2026, z lukami). Skrypt przeszukał ich pełny tekst: **0 linków i żadnego wykazu źródeł**, także w plikach z dopiskiem „po weryfikacji”.
Trzy PDF-y w \`mapa-historyczna/zrodla/\` (1945, 1947, kolonializm) sprawdzono tylko pod kątem klikalnych linków: brak.
`);
