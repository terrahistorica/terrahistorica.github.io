// Sprawdza zagadki „Kto, gdzie, kiedy”: dokładnie jedno rozwiązanie, droga bez zgadywania, żadnej zbędnej wskazówki, komplet tekstów.
//   node minigry/narzedzia/sprawdz-zagadki.js            wszystkie, skrót
//   node minigry/narzedzia/sprawdz-zagadki.js most -v    jedna, z rozwiązaniem i drogą
'use strict';
const fs = require('fs'), path = require('path'), KAT = path.join(__dirname, '../kto-gdzie-kiedy');
require(path.join(KAT, 'logika.js')); if (fs.existsSync(path.join(KAT, 'mapki.js'))) require(path.join(KAT, 'mapki.js'));
for (const f of fs.readdirSync(KAT).filter(f => /^zagadki-\d\.js$/.test(f)).sort()) require(path.join(KAT, f));
require(path.join(KAT, 'tlo.js')); for (const z of ZAGADKI.LISTA) Object.assign(z, ZAGADKI.TLO[z.id]);
for (const z of ZAGADKI.LISTA) for (const k of z.kat || []) if (k.mapa) k.xy = k.mapa[1].map(n => MAPKI[k.mapa[0]].p[n]);   // to samo robi gra
const L = LOGIKA, tylko = process.argv.slice(2).filter(x => !x.startsWith('-')), v = process.argv.includes('-v'), bledy = [];
const WAGA = { '=': 1, '!=': 1, lub: 1, zaden: 1, jedno: 1, razem: 2, rel: 2, war: 3, grupa: 4, rozne: 4, zalozenie: 7 };
const ids = new Set();
for (const z of ZAGADKI.LISTA) {
  const zle = t => bledy.push(`${z.id}: ${t}`);
  if (ids.has(z.id)) zle('powtórzony identyfikator'); ids.add(z.id);
  if (tylko.length && !tylko.includes(z.id)) continue;
  for (const p of ['tytul', 'miejsce', 'rok', 'wstep', 'pytanie', 'notka', 'zrodla']) if (!z[p] || !z[p].length && typeof z[p] !== 'number') zle('brak pola ' + p);
  if (z.zrodla && (z.zrodla.length < 3 || z.zrodla.some(q => !/^https?:/.test(q.u) || /wikipedia|wikiwand/i.test(q.u)))) zle('źródła');
  if (z.rodzaj === 'klamcy') {
    const w = L.klamcy(z); if (w.length !== 1) zle(`rozwiązań: ${w.length} ${w.map(x => z.osoby[x.s] + ' ' + x.T.map(Number).join('')).join(' | ')}`); if (!z.rady || z.rady.length < 2) zle('za mało rad'); if (!z.droga) zle('brak drogi');
    console.log(`${z.id.padEnd(14)} kłamcy  osób ${z.osoby.length}, zdań ${z.zdania.length}`, w.length === 1 && v ? `→ ${z.osoby[w[0].s]}, fałszywe: ${w[0].T.map((t, i) => t ? 0 : i + 1).filter(Boolean)}` : ''); continue;
  }
  let m; try { m = L.model(z); } catch (e) { zle(e.message); continue; }
  if (z.kat.some(k => k.w.length !== m.N)) zle('nierówne listy'); if (new Set(m.nazwy).size !== m.E) zle('powtórzona nazwa');
  const w = L.wszystkie(m, 6), opis = x => z.kat[0].w.map((n, r) => n + ': ' + z.kat.slice(1).map((k, i) => k.w[x[i + 1].indexOf(r)]).join(', ')).join(' | ');
  if (w.length !== 1) { zle(`rozwiązań: ${w.length}${w.length > 5 ? '+' : ''}`); if (v) w.slice(0, 4).forEach(x => console.log('   ', opis(x))); if (!w.length) for (let i = 0; i < m.reg.length; i++) { const u = L.wszystkie(m, 3, i); if (u.length) console.log(`    bez wskazówki ${i + 1}: ${u.length} rozw., np.`, opis(u[0])); } }
  if (z.falszywych) { console.log(`${z.id.padEnd(14)} ${z.rodzaj} ${m.N}×${m.K}, wskazówek ${m.reg.length}, w tym fałszywych ${z.falszywych}`, v && w[0] ? opis(w[0]) + ' fałszywa: ' + (m.reg.findIndex(r => !L.prawda(m, w[0], r)) + 1) : ''); if (!z.rady || !z.droga) zle('brak rad lub drogi'); continue; }
  const zb = m.reg.map((_, i) => i).filter(i => L.wszystkie(m, 2, i).length === 1), d = L.droga(m), ile = t => d.kr.filter(k => k.t === t).length;
  if (!d.gotowa) zle('droga krok po kroku nie dochodzi do końca');
  if (zb.length && !z.zapas) zle('zbędne wskazówki: ' + zb.map(i => i + 1).join(', '));
  const lim = [0, 0, 2, 3][z.teczka]; if (ile('zalozenie') > lim) zle(`za dużo kroków „załóżmy, że…”: ${ile('zalozenie')}`);
  console.log(`${z.id.padEnd(14)} ${z.rodzaj.padEnd(6)} ${m.N}×${m.K}, wskazówek ${String(m.reg.length).padStart(2)}, kroków ${String(d.kr.length).padStart(3)}, trudność ${String(d.kr.reduce((s, k) => s + WAGA[k.t], 0)).padStart(3)}  relacje ${ile('rel')}, warianty ${ile('war')}, grupy ${ile('grupa') + ile('rozne')}, założenia ${ile('zalozenie')}`);
  if (v) { if (w[0]) console.log('   ', opis(w[0])); d.kr.forEach((k, i) => console.log(`   ${String(i + 1).padStart(3)}. ${k.t}${k.w !== null ? ' [' + (k.w + 1) + ']' : ''}${k.e !== undefined ? ` ${m.nazwy[k.e]}~${m.nazwy[k.f]}` : ''}  ✗ ${k.el.map(([e, f]) => m.nazwy[e] + '/' + m.nazwy[f]).join(', ')}`)); }
}
console.log(bledy.length ? '\nDO POPRAWY:\n' + bledy.join('\n') : `\nWszystkie zagadki w porządku: ${tylko.length || ZAGADKI.LISTA.length}.`); process.exitCode = bledy.length ? 1 : 0;
