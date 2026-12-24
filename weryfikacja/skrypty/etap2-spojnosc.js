// Ta sama miejscowość w wielu wpisach: szukam współrzędnych odstających od mediany.
const { fs, path, WYNIKI, wczytaj } = require('./wspolne.js');
const w = wczytaj().filter(z => z._plikRok <= 2019), R = Math.PI / 180;
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const km = (a, b, c, d) => { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const g = {}; for (const z of w) { const cz = z.nazwa.split(' – '), suf = cz.length > 1 && cz.at(-1).length < 40 ? cz.at(-1) : '', mr = (z.miejsceRegion || '');
  const n = norm(suf.replace(/\(.*?\)/g, '')) || (/[;]| i | oraz /.test(mr) ? '' : norm(mr.split(',')[0].replace(/\(.*?\)/g, ''))); if (n.length > 2) (g[n] ??= []).push(z); }
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], out = [];
for (const n in g) { const l = g[n]; if (l.length < 2) continue; const la = med(l.map(z => z.lat)), ln = med(l.map(z => z.lng)); for (const z of l) { const d = km(z.lat, z.lng, la, ln); if (d > 25) out.push({ id: z.id, rok: z._plikRok, nazwa: z.nazwa, miejsce: z.miejsceRegion || '', lat: z.lat, lng: z.lng, klucz: n, ile: l.length, km: Math.round(d), med: [la, ln] }); } }
fs.writeFileSync(path.join(WYNIKI, 'robocze', 'spojnosc.json'), JSON.stringify(out, null, 1));
console.log('grup ≥2:', Object.values(g).filter(l => l.length > 1).length, 'odstających', out.length);
out.sort((a, b) => b.km - a.km).forEach(x => console.log(`${x.rok} ${x.nazwa.slice(0, 50)}|${x.miejsce.slice(0, 50)}|${x.lat},${x.lng}|${x.klucz} x${x.ile} ${x.km}km od ${x.med}`));
