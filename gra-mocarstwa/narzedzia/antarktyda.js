// Tworzy scenariusze/antarktyda.js: uproszczony kształt Antarktydy do rysowania na dole mapy.
// Źródło: mapa-historyczna/narzedzia/dane-ne/jednostki.topojson (Natural Earth, tylko odczyt). Uruchomienie: node narzedzia/antarktyda.js
const fs = require('fs'), path = require('path');
const t = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'mapa-historyczna', 'narzedzia', 'dane-ne', 'jednostki.topojson'), 'utf8'));
const { scale: s, translate: r } = t.transform, luki = t.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * s[0] + r[0], y * s[1] + r[1]]; }); });
const linia = l => l.reduce((a, i) => { const q = i < 0 ? luki[~i].slice().reverse() : luki[i]; return a.concat(a.length ? q.slice(1) : q); }, []);
// Antarktyda = jednostka, która sięga najdalej na południe
const plaska = x => (Array.isArray(x) ? x.flatMap(plaska) : [x]), geo = Object.values(t.objects).flatMap(o => o.geometries).filter(g => g.arcs), dol = g => Math.min(...plaska(g.arcs).map(i => Math.min(...luki[i < 0 ? ~i : i].map(p => p[1])))), G = [geo.map(g => [dol(g), g]).sort((a, b) => a[0] - b[0])[0][1]];
const DOL = -84.5, poly = G.flatMap(g => (g.type === 'Polygon' ? [g.arcs] : g.arcs)).map(p => linia(p[0]));
// Douglas–Peucker na punktach [dł., szer.]
const upr = (l, e) => { if (l.length < 3) return l; const [a, b] = [l[0], l[l.length - 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let m = 0, k = 0; for (let i = 1; i < l.length - 1; i++) { const q = d < 1e-6 ? Math.hypot(l[i][0] - a[0], l[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / d; if (q > m) { m = q; k = i; } } return m <= e ? [a, b] : upr(l.slice(0, k + 1), e).slice(0, -1).concat(upr(l.slice(k), e)); };
const wynik = [];
for (const p of poly) {
  const sz = Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0])); if (sz < 4) continue;   // małe wyspy pomijamy
  let l = p.map(q => [q[0], Math.max(DOL, q[1])]).filter((q, i, a) => !(q[1] === DOL && i && i < a.length - 1 && a[i - 1][1] <= DOL && Math.max(DOL, a[i + 1][1]) === DOL));
  const srodek = Math.floor(l.length / 2); l = upr(l.slice(0, srodek + 1), 0.35).slice(0, -1).concat(upr(l.slice(srodek), 0.35));
  if (l.length > 5) wynik.push(l.map(q => [Math.round(q[1] * 100) / 100, Math.round(q[0] * 100) / 100]));
}
fs.writeFileSync(path.join(__dirname, '..', 'scenariusze', 'antarktyda.js'), '// Kształt Antarktydy (wielokąty [szer., dł.]) – tworzy narzedzia/antarktyda.js. Nie poprawiaj ręcznie.\nwindow.ANTARKTYDA = ' + JSON.stringify(wynik) + ';\n');
console.log(wynik.length + ' wielokątów, punktów ' + wynik.reduce((a, l) => a + l.length, 0) + ', rozmiary ' + wynik.map(l => l.length).join());
