// Etap 2, część 1: puste pola, duplikaty, daty. Wynik: weryfikacja/robocze/podstawy.json
const { fs, path, WYNIKI, DANE, json, wczytaj } = require('./wspolne.js');
const w = wczytaj().filter(z => z._plikRok <= 2019), bl = [];
const dod = (z, typ, waga, opis) => bl.push({ id: z.id, rok: z._plikRok, nazwa: z.nazwa, kat: z._kategoria, typ, waga, opis });
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const km = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
// --- puste pola i uszkodzone teksty
const slownik = new Set(json(path.join(DANE, 'obiekty.json')).panstwa.map(p => p.nazwa));
for (const z of w) {
  for (const p of ['id', 'nazwa', 'data', 'opis', 'kat', 'kolor', 'symbol']) if (!String(z[p] ?? '').trim()) dod(z, 'puste pole', 1, p);
  if (typeof z.lat !== 'number' || typeof z.lng !== 'number' || Math.abs(z.lat) > 90 || Math.abs(z.lng) > 180 || (!z.lat && !z.lng)) dod(z, 'złe współrzędne', 1, `${z.lat}, ${z.lng}`);
  if (!z.panstwa?.length) dod(z, 'puste pole', 1, 'panstwa');
  if (!z.miejsceRegion) dod(z, 'brak miejsceRegion', 0, '');
  (z.panstwa || []).filter(p => !slownik.has(p)).forEach(p => dod(z, 'państwo spoza słownika', 1, p));
  if (z.opis.length < 100) dod(z, 'bardzo krótki opis', 1, `${z.opis.length} znaków: ${z.opis}`);
  for (const p of ['nazwa', 'data', 'miejsceRegion', 'opis']) { const m = /\uFFFD|undefined|\bnull\b|\bNaN\b|\s\s+|[a-ząćęłńóśźż]- [a-ząćęłńóśźż]/.exec(z[p] || ''); if (m) dod(z, 'uszkodzony tekst', 1, `${p}: „…${z[p].slice(Math.max(0, m.index - 25), m.index + 25)}…”`); }
  if (/niepewn|rozbieżn|sporn/i.test(z.data)) dod(z, 'data oznaczona jako niepewna', 0, z.data);
}
// --- daty
const M = { stycz: 1, lut: 2, mar: 3, kwie: 4, maj: 5, czerw: 6, lip: 7, sierp: 8, wrze: 9, paźdz: 10, listop: 11, grud: 12 };
const mies = s => { for (const k in M) if (s.startsWith(k)) return M[k]; return 0; };
const dni = (m, r) => new Date(Date.UTC(r, m, 0)).getUTCDate();
const MR = '(stycznia|styczeń|lutego|luty|marca|marzec|kwietnia|kwiecień|maja|maj|czerwca|czerwiec|lipca|lipiec|sierpnia|sierpień|września|wrzesień|października|październik|listopada|listopad|grudnia|grudzień)';
let nieczytelne = 0; const zakresy = new Map;
// Zwraca listę punktów {r,m,d} w kolejności zapisu; brakujący rok/miesiąc bierze z następnego punktu.
function punkty(t) {
  const re = new RegExp(`(?:(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4}))|(?:(\\d{1,2})(?:\\s*[–\\-/i]\\s*(\\d{1,2}))?\\s+)?${MR}(?:\\s+(\\d{4}))?|\\b(\\d{4})\\b|(\\d{1,2})(?=\\s*(?:[–\\-/]|i |na )\\s*\\d)`, 'gi');
  const p = []; let m;
  while (m = re.exec(t)) {
    if (m[1]) p.push({ d: +m[1], m: +m[2], r: +m[3] });
    else if (m[6]) { const mm = mies(m[6].toLowerCase()), r = m[7] ? +m[7] : 0; if (m[4]) p.push({ d: +m[4], m: mm, r }); if (m[5]) p.push({ d: +m[5], m: mm, r }); if (!m[4]) p.push({ d: 0, m: mm, r }); }
    else if (m[8]) p.push({ d: 0, m: 0, r: +m[8] });
    else if (m[9]) p.push({ d: +m[9], m: 0, r: 0 });
  }
  for (let i = p.length - 2; i >= 0; i--) { if (!p[i].r) p[i].r = p[i + 1].r; if (!p[i].m && p[i].d) p[i].m = p[i + 1].m; }
  return p;
}
const num = (x, kon) => Date.UTC(x.r, (x.m || (kon ? 12 : 1)) - 1, x.d || (kon ? dni(x.m || 12, x.r) : 1));
for (const z of w) {
  const glowna = z.data.replace(/[(\[].*?[)\]]/g, ' ').split(';')[0], p = punkty(glowna);
  if (!p.length || p.some(x => !x.r)) { nieczytelne++; dod(z, 'data nieczytelna dla skryptu', 0, z.data); continue; }
  const a = p[0], b = p[p.length - 1]; zakresy.set(z.id, [num(a), num(b, true)]);
  p.filter(x => x.d && (x.m > 12 || x.d > dni(x.m, x.r))).forEach(x => dod(z, 'dzień nie istnieje', 1, z.data));
  if (p.some(x => x.r < 1900 || x.r > 2019)) dod(z, 'data spoza 1900–2019', 1, z.data);
  if (a.r !== z._plikRok) dod(z, z._plikRok >= a.r && z._plikRok <= b.r ? 'początek w innym roku niż plik (zakres go obejmuje)' : 'rok daty inny niż plik', z._plikRok >= a.r && z._plikRok <= b.r ? 0 : 1, `${z.data} → plik ${z._plikRok}`);
  for (let i = 1; i < p.length; i++) if (num(p[i], true) < num(p[i - 1])) { dod(z, 'koniec przed początkiem', 1, z.data); break; }
  // kalendarz juliański: różnica 13 dni (do 28.02/13.03.1900: 12)
  const j = /[(\[]([^)\]]*?)\s*według kalendarza juliańskiego/.exec(z.data);
  if (j) { const q = punkty(j[1]), y = q.map(x => ({ ...x, r: x.r || a.r })); if (y.length && y[0].d && a.d) { let d = (num(a) - num({ ...y[0], m: y[0].m || a.m })) / 864e5; if (d < -300) d += 365 + (dni(2, a.r - 1) === 29 ? 1 : 0); const ocz = num(a) < Date.UTC(1900, 2, 14) ? 12 : 13; if (d !== ocz) dod(z, 'zła różnica kalendarza juliańskiego', 1, `${z.data} (różnica ${d} dni, powinno być ${ocz})`); } }
  const rn = (z.nazwa.match(/\b(19|20)\d\d\b/g) || []).map(Number); if (rn.length && !rn.some(r => r >= a.r && r <= b.r)) dod(z, 'rok w nazwie inny niż w dacie', 1, `${z.nazwa} | ${z.data}`);
}
// --- duplikaty
const zb = (f) => { const m = new Map; w.forEach(z => { const k = f(z); m.has(k) ? m.get(k).push(z) : m.set(k, [z]); }); return [...m.values()].filter(g => g.length > 1); };
const dup = [], pary = new Set, para = (a, b, typ, opis) => { const k = [a.id, b.id].sort().join('|'); if (!pary.has(k)) { pary.add(k); dup.push({ typ, opis, a: { id: a.id, rok: a._plikRok, nazwa: a.nazwa, data: a.data }, b: { id: b.id, rok: b._plikRok, nazwa: b.nazwa, data: b.data } }); } };
zb(z => z.id).forEach(g => g.forEach(z => dod(z, 'powtórzone id', 1, z.id)));
const wieloOpis = zb(z => norm(z.opis)); let wieloMiejsc = 0;
for (const g of wieloOpis) { let bliskie = false; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (km(g[i], g[j]) < 2) { bliskie = true; para(g[i], g[j], 'ten sam opis i to samo miejsce', ''); } if (!bliskie) wieloMiejsc++; }
zb(z => norm(z.nazwa)).forEach(g => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (norm(g[i].opis) !== norm(g[j].opis)) para(g[i], g[j], 'ta sama nazwa, różne opisy', `${Math.round(km(g[i], g[j]))} km`); });
const STOP = new Set('i w z na do o od po przez pod dla we ze oraz r the of w przy za nad jako'.split(' '));
const sl = z => z._s ??= new Set(norm(z.nazwa).split(' ').filter(x => x.length > 2 && !STOP.has(x)).map(x => x.slice(0, 6)));
const so = z => z._o ??= new Set(norm(z.opis).split(' ').filter(x => x.length > 4).map(x => x.slice(0, 7)));
const jac = (a, b) => { let n = 0; a.forEach(x => b.has(x) && n++); return n / (a.size + b.size - n || 1); };
const D = 5 * 864e5, s = w.filter(z => zakresy.has(z.id)).sort((a, b) => zakresy.get(a.id)[0] - zakresy.get(b.id)[0]);
for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
  const [a0] = zakresy.get(s[i].id), [b0] = zakresy.get(s[j].id); if (b0 - a0 > D) break;
  if (norm(s[i].opis) === norm(s[j].opis) || km(s[i], s[j]) > 60) continue;
  const jn = jac(sl(s[i]), sl(s[j])), jo = jac(so(s[i]), so(s[j]));
  if (jn >= 0.45 || jo >= 0.33 || (jn >= 0.25 && jo >= 0.2)) para(s[i], s[j], 'podobna nazwa lub opis, ten sam czas i miejsce', `nazwa ${jn.toFixed(2)}, opis ${jo.toFixed(2)}`);
}
fs.mkdirSync(path.join(WYNIKI, 'robocze'), { recursive: true });
fs.writeFileSync(path.join(WYNIKI, 'robocze', 'podstawy.json'), JSON.stringify({ wpisow: w.length, wieloMiejsc, znacznikowWielo: wieloOpis.reduce((n, g) => n + g.length, 0), bl, dup }, null, 1));
const c = {}; bl.forEach(b => c[b.typ] = (c[b.typ] || 0) + 1); console.log(c); const cd = {}; dup.forEach(b => cd[b.typ] = (cd[b.typ] || 0) + 1); console.log(cd, 'wydarzeń w kilku miejscach', wieloMiejsc);
for (const t in c) if (!['brak miejsceRegion'].includes(t)) console.log('##', t, '\n' + bl.filter(b => b.typ === t).slice(0, 9).map(b => `${b.rok} ${b.nazwa.slice(0, 60)} | ${b.opis}`.slice(0, 230)).join('\n'));
for (const t in cd) console.log('##', t, '\n' + dup.filter(b => b.typ === t).slice(0, 12).map(b => `${b.a.rok}/${b.b.rok} ${b.a.nazwa} || ${b.b.nazwa} | ${b.opis}`.slice(0, 230)).join('\n'));
