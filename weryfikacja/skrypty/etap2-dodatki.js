// Etap 2, część 3: potwierdzenie położenia po nazwach w tekście, sprzeczne daty w opisie, niedomknięte znaki. Użycie: node etap2-dodatki.js <cities5000.txt>
const { fs, path, WYNIKI, wczytaj } = require('./wspolne.js');
const w = wczytaj().filter(z => z._plikRok <= 2019), R = Math.PI / 180;
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const km = (a, b, c, d) => { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const geo = new Map([0, 1, 2, 3].flatMap(i => JSON.parse(fs.readFileSync(path.join(WYNIKI, 'robocze', `miejsca-${i}.json`)))).map(x => [x.id, x]));
const siatka = new Map; for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const k = l.split('\t'); if (k.length < 15) continue; const q = Math.floor(+k[4]) + ',' + Math.floor(+k[5]); siatka.has(q) || siatka.set(q, []); siatka.get(q).push([+k[4], +k[5], [...new Set([k[1], k[2], ...k[3].split(',')].map(norm).filter(n => n.length > 3))], k[1]]); }
const wynik = { potw: 0, morze: 0, reszta: [], daty: [], znaki: [] };
for (const z of w) {
  const g = geo.get(z.id);
  if (g.miasto?.km <= 25 || g.miastoAlt?.km <= 25) wynik.potw++;
  else {
    const slowa = [...new Set(norm(`${z.nazwa} ${z.miejsceRegion || ''} ${z.opis}`).split(' '))]; let ok = false; const s = Math.ceil(0.4 / Math.max(0.1, Math.cos(z.lat * R)));
    for (let a = -1; a <= 1 && !ok; a++) for (let b = -s; b <= s && !ok; b++) for (const c of siatka.get((Math.floor(z.lat) + a) + ',' + (Math.floor(z.lng) + b)) || []) { if (km(z.lat, z.lng, c[0], c[1]) > 40) continue; if (c[2].some(n => { const p = n.split(' ')[0]; if (p.length < 4) return false; const t = p.slice(0, Math.max(4, p.length - 2)); return slowa.some(x => x.startsWith(t) && x.length <= p.length + 3); })) { ok = true; break; } }
    if (ok) wynik.potw++; else if (g.kmDoLadu > 3 || (g.kmDoLadu !== undefined && z._kategoria === 'Wydarzenia na morzu')) wynik.morze++; else wynik.reszta.push({ id: z.id, rok: z._plikRok, nazwa: z.nazwa, m: z.miejsceRegion || '', lat: z.lat, lng: z.lng, tu: g.tuKraj, kraj: g.kraj });
  }
  const M = '(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)', d = new RegExp(`(\\d{1,2}) ${M} (\\d{4})`, 'g'); let m; const wd = [...z.data.matchAll(d)].map(x => [x[1], x[2], x[3]]);
  for (m of z.opis.matchAll(d)) for (const q of wd) if (q[0] === m[1] && q[1] === m[2] && q[2] !== m[3] && Math.abs(q[2] - m[3]) <= 3) wynik.daty.push({ id: z.id, rok: z._plikRok, nazwa: z.nazwa, data: z.data, wOpisie: m[0] });
  const l = (s, c) => s.split(c).length - 1; for (const p of ['nazwa', 'opis', 'data', 'miejsceRegion']) { const t = z[p] || ''; if (l(t, '(') !== l(t, ')') || l(t, '[') !== l(t, ']') || l(t, '„') !== l(t, '”') || /[\u00AD\uFFFD\uE000-\uF8FF]/.test(t)) wynik.znaki.push({ id: z.id, rok: z._plikRok, nazwa: z.nazwa, pole: p, t: t.slice(0, 200) }); }
}
fs.writeFileSync(path.join(WYNIKI, 'robocze', 'dodatki.json'), JSON.stringify(wynik, null, 1));
console.log('potwierdzone', wynik.potw, 'morze', wynik.morze, 'reszta', wynik.reszta.length, 'daty', wynik.daty.length, 'znaki', wynik.znaki.length);
wynik.daty.forEach(x => console.log('D', x.rok, x.nazwa.slice(0, 70), '|', x.data.slice(0, 60), '| opis:', x.wOpisie));
wynik.znaki.slice(0, 15).forEach(x => console.log('Z', x.rok, x.nazwa.slice(0, 60), '|', x.pole));
const r = wynik.reszta.filter(x => !x.m || x.kraj !== 'OK'); console.log('reszta bez miejsca/kraj nie OK', r.length); r.forEach(x => console.log(`${x.rok} ${x.nazwa.slice(0, 58)}|${x.m.slice(0, 25)}|${(+x.lat).toFixed(2)},${(+x.lng).toFixed(2)}|${x.tu.map(s => s.slice(0, 9))}`));
