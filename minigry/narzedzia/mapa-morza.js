// Rysuje wybrzeża Morza Północnego z granic 1916 roku (mapa-historyczna/granice) → czarny-gabinet/mapa.js
'use strict';
const fs = require('fs'), path = require('path'), { graniceRoku } = require('../../mapa-historyczna/narzedzia/granice.js'), { merc } = require('../czarny-gabinet/szyfry.js');
const B = [-4, 50.6, 12, 58.6], SK = 60, X = l => (l - B[0]) * SK, Y = f => (merc(B[3]) - merc(f)) * SK;
const W = X(B[2]), H = Y(B[1]);
const tnij = (p, wew, prz) => { const w = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; if (wew(b)) { if (!wew(a)) w.push(prz(a, b)); w.push(b); } else if (wew(a)) w.push(prz(a, b)); } return w; };
const os = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const upr = (p, e) => { const d = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l ? Math.abs(x * (a[1] - q[1]) - (a[0] - q[0]) * y) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); }; const r = (i, j) => { let m = 0, n = -1; for (let k = i + 1; k < j; k++) { const x = d(p[k], p[i], p[j]); if (x > m) { m = x; n = k; } } return m > e ? [...r(i, n), ...r(n, j).slice(1)] : [p[i], p[j]]; }; return p.length < 4 ? p : r(0, p.length - 1); };
let d = '';
for (const f of graniceRoku(1916).features) for (const w of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
  let p = w[0].map(([a, b]) => [X(a), Y(Math.max(-80, Math.min(80, b)))]); if (!p.some(q => q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H)) continue;
  p = tnij(p, q => q[0] >= -5, os(0, -5)); p = tnij(p, q => q[0] <= W + 5, os(0, W + 5)); p = tnij(p, q => q[1] >= -5, os(1, -5)); p = tnij(p, q => q[1] <= H + 5, os(1, H + 5));
  if (p.length < 3) continue; p = upr([...p, p[0]], .7); if (p.length < 4) continue;
  d += 'M' + p.map(q => q.map(v => Math.round(v * 10) / 10).join(' ')).join('L') + 'Z';
}
fs.writeFileSync(path.join(__dirname, '../czarny-gabinet/mapa.js'), `// Wybrzeża Morza Północnego 1916 – plik tworzy minigry/narzedzia/mapa-morza.js\nwindow.MORZE = { w: ${Math.round(W)}, h: ${Math.round(H)}, lewo: ${B[0]}, gora: ${B[3]}, skala: ${SK}, lad: '${d}' };\n`);
console.log(Math.round(W), Math.round(H), d.length);
