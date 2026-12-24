// Składa proba-200.md i zrodla.json z plików robocze/partie/partia-XX.json. Użycie: node etap3-raport.js
const { fs, path, WYNIKI } = require('./wspolne.js');
const proba = JSON.parse(fs.readFileSync(path.join(WYNIKI, 'robocze/proba-200.json'), 'utf8')), kat = path.join(WYNIKI, 'robocze/partie');
const W = ['OK', 'BŁĄD', 'SPORNE', 'BRAK POTWIERDZENIA'], w = fs.readdirSync(kat).filter(f => /^partia-\d+\.json$/.test(f)).sort().flatMap(f => JSON.parse(fs.readFileSync(path.join(kat, f), 'utf8')));
const kom = s => String(s || '–').replace(/\|/g, '/'), zr = {}, nry = new Set;
const wiersze = w.map(x => {
  const p = proba[x.nr - 1];
  if (!p || p.nr !== x.nr || nry.has(x.nr)) throw Error('zły numer ' + x.nr); nry.add(x.nr);
  if (!W.includes(x.werdykt)) throw Error('zły werdykt ' + x.nr);
  if (x.werdykt === 'OK' && (!x.linki.length || x.waga)) throw Error('OK bez linku albo z wagą: ' + x.nr);
  if (x.werdykt === 'BŁĄD' && !['POWAŻNY', 'DROBNY'].includes(x.waga)) throw Error('brak wagi ' + x.nr);
  if (x.linki.some(l => /wikipedia|wikiwand/.test(l[0]))) throw Error('Wikipedia ' + x.nr);
  if (x.linki.length) zr[p.id] = { nazwa: p.nazwa, plik: p.plik, linki: x.linki.map(([url, potwierdza]) => ({ url, potwierdza })) };
  return `| ${x.nr}. ${kom(p.nazwa)} | ${path.basename(p.plik)} | ${x.werdykt} | ${kom(x.waga)} | ${kom(x.zle)} | ${kom(x.poprawna)} | ${x.linki.map((l, i) => `[${i + 1}](${l[0]})`).join(' ') || '–'} |`;
});
const ile = v => w.filter(x => x.werdykt === v).length, ost = Math.max(...nry), nast = proba[ost];
const md = `# Próba 200 wpisów – sprawdzenie w internecie

**Gdzie skończono:** sprawdzono ${w.length} z 200.${nast ? ` Następny jest wpis ${nast.nr}: ${nast.nazwa} (${path.basename(nast.plik)}).` : ' Próba skończona.'}

**Wynik do tej pory:** ${W.map(v => `${v} ${ile(v)}`).join(', ')}. Poważnych: ${w.filter(x => x.waga === 'POWAŻNY').length}, drobnych: ${w.filter(x => x.waga === 'DROBNY').length}.

OK oznacza, że otwarta strona potwierdza datę, miejsce oraz główne liczby i nazwy. Czego nie udało się potwierdzić, jest w uwagach pod tabelą.

| wpis | plik | werdykt | waga | co jest źle | poprawna wartość | link |
|---|---|---|---|---|---|---|
${wiersze.join('\n')}

## Uwagi

${w.filter(x => x.uwagi).map(x => `- **${x.nr}.** ${x.uwagi}`).join('\n')}
`;
fs.writeFileSync(path.join(WYNIKI, 'proba-200.md'), md); fs.writeFileSync(path.join(WYNIKI, 'zrodla.json'), JSON.stringify(zr, null, 1));
console.log('wpisów', w.length, W.map(v => v + ' ' + ile(v)).join(', '), '| wpisów ze źródłami', Object.keys(zr).length);
