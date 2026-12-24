// Losuje 200 wydarzeń (22 z każdej z 9 kategorii + 2 dodatkowe). Wydarzenie w kilku miejscach liczy się raz. Stałe ziarno = powtarzalny wynik.
const { fs, path, WYNIKI, KATEGORIE, wczytaj } = require('./wspolne.js');
const plik = path.join(WYNIKI, 'robocze', 'proba-200.json'); if (fs.existsSync(plik)) throw Error('Próba już wylosowana: ' + plik);
let s = 20261223; const los = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tasuj = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gr = new Map; for (const z of wczytaj().filter(z => z._plikRok <= 2019)) { gr.has(z.opis) ? gr.get(z.opis).push(z) : gr.set(z.opis, [z]); }
const kat = Object.values(KATEGORIE), pule = Object.fromEntries(kat.map(k => [k, tasuj([...gr.values()].filter(g => g[0]._kategoria === k))]));
const wyb = Object.fromEntries(kat.map(k => [k, pule[k].slice(0, 22)])); const dod = tasuj(kat.flatMap(k => pule[k].slice(22))).slice(0, 2);
const lista = []; for (let i = 0; i < 22; i++) for (const k of tasuj([...kat])) lista.push(wyb[k][i]); lista.push(...dod);
const out = lista.map((g, i) => ({ nr: i + 1, id: g[0].id, plik: g[0]._plik, rok: g[0]._plikRok, kategoria: g[0]._kategoria, nazwa: g[0].nazwa, data: g[0].data, miejsceRegion: g[0].miejsceRegion || '', punkty: g.map(z => [z.nazwa.split(' – ').at(-1), z.lat, z.lng]), opis: g[0].opis }));
if (new Set(out.map(o => o.id)).size !== 200) throw Error('nie 200'); fs.writeFileSync(plik, JSON.stringify(out, null, 1));
const c = {}; out.forEach(o => c[o.kategoria] = (c[o.kategoria] || 0) + 1); console.log(c);
