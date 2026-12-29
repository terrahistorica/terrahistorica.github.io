// Rysuje mapki do Siedmiu pieczęci z dzisiejszych granic (mapa-historyczna/granice) → siedem-pieczeci/mapki.js
//   node minigry/narzedzia/mapki-pieczeci.js        Mapka: [rok, [zachód, południe, wschód, północ], dokładność w px]   (odwzorowanie Mercatora)
'use strict';
const fs = require('fs'), path = require('path'), { graniceRoku } = require('../../mapa-historyczna/narzedzia/granice.js');
const MAPKI = { swiat: [2026, [-92, -43, 96, 67], .9], glob: [2026, [-130, -45, 152, 71], .8], australia: [2026, [128.5, -38.2, 144.5, -26.5], .7], okolica: [2026, [12.2, 46.7, 20.4, 50.2], .7], kotlina: [2026, [15.36, 50.63, 16.2, 50.96], .7] };
const RAD = Math.PI / 180, W = 1000, z1 = v => Math.round(v * 10) / 10, merc = f => Math.log(Math.tan(Math.PI / 4 + f * RAD / 2)) / RAD;
const tnij = (p, wew, prz) => { const w = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; if (wew(b)) { if (!wew(a)) w.push(prz(a, b)); w.push(b); } else if (wew(a)) w.push(prz(a, b)); } return w; };
const os = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const upr = (p, e) => { const d = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l ? Math.abs(x * (a[1] - q[1]) - (a[0] - q[0]) * y) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); }, u = new Set([0, p.length - 1]), st = [[0, p.length - 1]]; while (st.length) { const [i, j] = st.pop(); let m = 0, n = -1; for (let k = i + 1; k < j; k++) { const x = d(p[k], p[i], p[j]); if (x > m) { m = x; n = k; } } if (m > e) { u.add(n); st.push([i, n], [n, j]); } } return p.filter((_, i) => u.has(i)); };
const wynik = {};
for (const [id, [rok, b, dokl]] of Object.entries(MAPKI)) {
  const sk = W / (b[2] - b[0]), X = l => (l - b[0]) * sk, Y = f => (merc(b[3]) - merc(f)) * sk, H = Y(b[1]); let d = '';
  for (const f of graniceRoku(rok).features) for (const w of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    let p = w[0].map(([x, y]) => [X(x), Y(Math.max(-80, Math.min(84, y)))]);
    p = tnij(p, q => q[0] >= -5, os(0, -5)); p = tnij(p, q => q[0] <= W + 5, os(0, W + 5)); p = tnij(p, q => q[1] >= -5, os(1, -5)); p = tnij(p, q => q[1] <= H + 5, os(1, H + 5));
    if (p.length < 3 || Math.max(...[0, 1].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k])))) < 3) continue; p = upr([...p, p[0]], dokl); if (p.length < 4) continue;
    d += 'M' + p.map(q => q.map(z1).join(' ')).join('L') + 'Z';
  }
  wynik[id] = { b, w: W, h: Math.round(H), lad: d }; console.log(id, W, Math.round(H), d.length);
}
fs.mkdirSync(path.join(__dirname, '../siedem-pieczeci'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../siedem-pieczeci/mapki.js'), `// Mapki – plik tworzy minigry/narzedzia/mapki-pieczeci.js\nwindow.MAPKI = ${JSON.stringify(wynik)};\n`);
