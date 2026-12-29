// Rysuje małe mapki do poszlak Pilnej depeszy z granic danego roku (mapa-historyczna/granice) → pilna-depesza/mapki.js
//   node minigry/narzedzia/mapki-depesz.js        Mapka: [rok, [zachód, południe, wschód, północ], { nazwa: [długość, szerokość] }]
'use strict';
const fs = require('fs'), path = require('path'), { graniceRoku } = require('../../mapa-historyczna/narzedzia/granice.js');
const MAPKI = {
  dogger: [1904, [-5, 50, 33, 62], { hull: [-0.33, 53.75], dogger: [2.3, 55.0], libawa: [21, 56.5], skagen: [10.6, 57.75], t1: [18, 55.7], t2: [14.6, 54.95], t3: [12.1, 54.4], t4: [11.05, 54.75], t5: [10.95, 55.5], t6: [11.2, 56.5], t7: [11, 57.6], t8: [10.4, 58], t9: [8, 57.6] }],
  zimmermann: [1917, [-122, 5, 30, 66], { berlin: [13.4, 52.5], londyn: [-0.1, 51.5], kopenhaga: [12.57, 55.68], waszyngton: [-77, 38.9], meksyk: [-99.1, 19.4] }],
  gliwice: [1939, [17.5, 49.95, 19.9, 50.85], { gliwice: [18.68, 50.31], katowice: [19.02, 50.26], gory: [18.86, 50.45], opole: [17.93, 50.67] }],
  pearl: [1941, [-160.6, 20.8, -155.4, 24], { echo: [-157.87, 23.68], opana: [-157.98, 21.69], pearl: [-157.95, 21.36], shafter: [-157.88, 21.34] }],
  pogoda: [1944, [-24, 43, 12, 63], { blacksod: [-10.06, 54.1], portsmouth: [-1.1, 50.85], normandia: [-0.9, 49.35], londyn: [-0.1, 51.5] }],
  czarnobyl: [1986, [13, 47.5, 35, 57], { mikolajki: [21.57, 53.8], warszawa: [21.01, 52.23] }]
};
const RAD = Math.PI / 180, W = 640, z1 = v => Math.round(v * 10) / 10;
const tnij = (p, wew, prz) => { const w = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; if (wew(b)) { if (!wew(a)) w.push(prz(a, b)); w.push(b); } else if (wew(a)) w.push(prz(a, b)); } return w; };
const os = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const upr = (p, e) => { const d = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l ? Math.abs(x * (a[1] - q[1]) - (a[0] - q[0]) * y) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); }, u = new Set([0, p.length - 1]), st = [[0, p.length - 1]]; while (st.length) { const [i, j] = st.pop(); let m = 0, n = -1; for (let k = i + 1; k < j; k++) { const x = d(p[k], p[i], p[j]); if (x > m) { m = x; n = k; } } if (m > e) { u.add(n); st.push([i, n], [n, j]); } } return p.filter((_, i) => u.has(i)); };
const merc = f => Math.log(Math.tan(Math.PI / 4 + f * RAD / 2)) / RAD, wynik = {};
for (const [id, [rok, b, pkt]] of Object.entries(MAPKI)) {
  const sk = W / (b[2] - b[0]), X = l => (l - b[0]) * sk, Y = f => (merc(b[3]) - merc(f)) * sk, H = Y(b[1]); let d = '';
  for (const f of graniceRoku(rok).features) for (const w of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    let p = w[0].map(([x, y]) => [X(x), Y(Math.max(-80, Math.min(84, y)))]);
    p = tnij(p, q => q[0] >= -5, os(0, -5)); p = tnij(p, q => q[0] <= W + 5, os(0, W + 5)); p = tnij(p, q => q[1] >= -5, os(1, -5)); p = tnij(p, q => q[1] <= H + 5, os(1, H + 5));
    if (p.length < 3 || Math.max(...[0, 1].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k])))) < 3) continue; p = upr([...p, p[0]], 1); if (p.length < 4) continue;
    d += 'M' + p.map(q => q.map(z1).join(' ')).join('L') + 'Z';
  }
  wynik[id] = { w: W, h: Math.round(H), km: Math.round(sk / (111.32 * Math.cos((b[1] + b[3]) / 2 * RAD)) * 10000) / 10000, p: Object.fromEntries(Object.entries(pkt).map(([n, [x, y]]) => [n, [z1(X(x)), z1(Y(y))]])), lad: d };
  console.log(id, W, Math.round(H), d.length);
}
fs.writeFileSync(path.join(__dirname, '../pilna-depesza/mapki.js'), `// Mapki do poszlak – plik tworzy minigry/narzedzia/mapki-depesz.js\nwindow.MAPKI = ${JSON.stringify(wynik)};\n`);
