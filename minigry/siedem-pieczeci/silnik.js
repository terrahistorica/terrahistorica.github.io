// Siedem pieczęci – zasady bez ekranu: porównywanie haseł, mapki, linie i medal (używa ich też minigry/narzedzia/sprawdz-pieczecie.js)
(function (g) {
  'use strict';
  const prosto = t => String(t).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const SLOWA = /\b(kopalnia|kopalnie|elektrownia|zaklady|zaklad|kombinat|miasto|miejscowosc|jadrowa|atomowa|uranu|w)\b/g;
  const rdzen = t => prosto(t).replace(SLOWA, ' ').replace(/[^a-z0-9]/g, '');
  function odl(a, b) {   // liczba literówek; zamiana dwóch sąsiednich liter to jedna
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  /** 'tak' | 'nie' | { blisko: komunikat } | null (puste) */
  function sprawdz(p, wpis) {
    const t = prosto(wpis), r = rdzen(wpis) || t.replace(/[^a-z0-9]/g, ''); if (!t) return null;
    const hasla = p.odp.map(o => rdzen(o) || prosto(o));
    if (hasla.includes(r)) return 'tak';
    for (const [wz, k] of p.blisko || []) if (new RegExp(wz).test(t)) return { blisko: k };
    return !p.scisle && hasla.some(h => h.length > 5 && odl(h, r) <= (h.length > 9 ? 2 : 1)) ? 'tak' : 'nie';
  }
  const RAD = Math.PI / 180, merc = f => Math.log(Math.tan(Math.PI / 4 + f * RAD / 2)) / RAD;
  const xy = (m, lat, lng) => { const s = m.w / (m.b[2] - m.b[0]); return [(lng - m.b[0]) * s, (merc(m.b[3]) - merc(lat)) * s]; };
  const przec = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], z = r[0] * s[1] - r[1] * s[0]; if (!z) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / z, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null; };
  /** czy trzy linie spotykają się prawie w jednym miejscu (na mapce świata, w pikselach) */
  function spotkanie(m, miejsca, pary) {
    if (pary.length < 3) return null;
    const l = pary.map(([a, b]) => [xy(m, miejsca[a].lat, miejsca[a].lng), xy(m, miejsca[b].lat, miejsca[b].lng)]), p = [przec(...l[0], ...l[1]), przec(...l[0], ...l[2]), przec(...l[1], ...l[2])];
    if (p.some(x => !x)) return null; const s = [0, 1].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3); return Math.max(...p.map(q => Math.hypot(q[0] - s[0], q[1] - s[1]))) < 10 ? s : null;
  }
  const medal = (rady, zle) => rady + zle <= 2 ? 3 : rady + zle <= 6 ? 2 : 1;
  g.PIECZECIE = { prosto, sprawdz, xy, przec, spotkanie, medal };
})(typeof window === 'undefined' ? globalThis : window);
