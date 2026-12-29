// Rysuje mapki do zagadek „Kto, gdzie, kiedy” z granic danego roku (mapa-historyczna/granice) → kto-gdzie-kiedy/mapki.js
//   node minigry/narzedzia/mapki-zagadek.js        Mapka: [rok, [zachód, południe, wschód, północ], { nazwa: [długość, szerokość] }]
'use strict';
const fs = require('fs'), path = require('path'), { graniceRoku } = require('../../mapa-historyczna/narzedzia/granice.js');
const MAPKI = {
  wyspy: [1942, [153.9, -11.1, 163.1, -4.9], { bougainville: [155.25, -6.2], choiseul: [156.95, -7.05], georgia: [157.6, -8.25], isabel: [159.15, -8.0], guadalcanal: [160.1, -9.6], malaita: [161.0, -9.0], cristobal: [161.9, -10.55] }],
  cichociemni: [1943, [18.6, 49.7, 24.3, 53.1], { warszawa: [21.01, 52.23], krakow: [19.94, 50.06], lublin: [22.57, 51.25], minsk: [21.57, 52.18], grojec: [20.87, 51.87], konskie: [20.41, 51.2], pulawy: [21.97, 51.42], miechow: [20.03, 50.36], mielec: [21.42, 50.29], wyszkow: [21.46, 52.59], lowicz: [19.94, 52.11], tarnow: [20.99, 50.01] }, ['Wisła', 'Bug', 'Narew', 'San', 'Pilica']]
};
const RAD = Math.PI / 180, W = 640, z1 = v => Math.round(v * 10) / 10;
const tnij = (p, wew, prz) => { const w = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; if (wew(b)) { if (!wew(a)) w.push(prz(a, b)); w.push(b); } else if (wew(a)) w.push(prz(a, b)); } return w; };
const os = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const upr = (p, e) => { const d = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l ? Math.abs(x * (a[1] - q[1]) - (a[0] - q[0]) * y) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); }, u = new Set([0, p.length - 1]), st = [[0, p.length - 1]]; while (st.length) { const [i, j] = st.pop(); let m = 0, n = -1; for (let k = i + 1; k < j; k++) { const x = d(p[k], p[i], p[j]); if (x > m) { m = x; n = k; } } if (m > e) { u.add(n); st.push([i, n], [n, j]); } } return p.filter((_, i) => u.has(i)); };
const merc = f => Math.log(Math.tan(Math.PI / 4 + f * RAD / 2)) / RAD, wynik = {};
const RZEKI = JSON.parse(fs.readFileSync(path.join(__dirname, '../../wspolne/kronika/rzeki.json'), 'utf8')).rzeki;
for (const [id, [rok, b, pkt, rz = []]] of Object.entries(MAPKI)) {
  const sk = W / (b[2] - b[0]), X = l => (l - b[0]) * sk, Y = f => (merc(b[3]) - merc(f)) * sk, H = Y(b[1]); let d = '';
  for (const f of graniceRoku(rok).features) for (const w of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    let p = w[0].map(([x, y]) => [X(x), Y(Math.max(-80, Math.min(84, y)))]);
    p = tnij(p, q => q[0] >= -5, os(0, -5)); p = tnij(p, q => q[0] <= W + 5, os(0, W + 5)); p = tnij(p, q => q[1] >= -5, os(1, -5)); p = tnij(p, q => q[1] <= H + 5, os(1, H + 5));
    if (p.length < 3 || Math.max(...[0, 1].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k])))) < 3) continue; p = upr([...p, p[0]], 1); if (p.length < 4) continue;
    d += 'M' + p.map(q => q.map(z1).join(' ')).join('L') + 'Z';
  }
  wynik[id] = { w: W, h: Math.round(H), km: Math.round(sk / (111.32 * Math.cos((b[1] + b[3]) / 2 * RAD)) * 10000) / 10000, p: Object.fromEntries(Object.entries(pkt).map(([n, [x, y]]) => [n, [z1(X(x)), z1(Y(y))]])), lad: d, rzeki: rz.flatMap(n => RZEKI[n] || []).map(l => upr(l.map(([y, x]) => [X(x), Y(y)]).filter(q => q[0] > -60 && q[0] < W + 60 && q[1] > -60 && q[1] < H + 60), .6)).filter(l => l.length > 1).map(l => 'M' + l.map(q => q.map(z1).join(' ')).join('L')).join('') };
  console.log(id, W, Math.round(H), d.length);
}
const KAT = path.join(__dirname, '../kto-gdzie-kiedy'); fs.writeFileSync(path.join(KAT, 'mapki.js'), `// Mapki do zagadek – plik tworzy minigry/narzedzia/mapki-zagadek.js\n(typeof window === 'undefined' ? globalThis : window).MAPKI = ${JSON.stringify(wynik)};\n`);
