// Sprawdza wszystkie depesze: czy złoto jest osiągalne w czasie depeszy, czy zgadywanie nie wystarcza,
// czy nie da się sprawdzić wszystkiego, czy decyzje mają oparcie w poszlakach i czy są źródła.
//   node minigry/narzedzia/sprawdz-depesze.js
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '../pilna-depesza'); const D = global.DEPESZA = require('../pilna-depesza/ocena.js');
global.window = global; for (const f of ['mapki.js', 'rysunki.js', 'depesze-1.js', 'depesze-2.js', 'depesze-3.js']) { const p = path.join(K, f); if (fs.existsSync(p)) require(p); }
let bledy = 0; const zle = (d, t) => { bledy++; console.log(`BŁĄD ${d.id}: ${t}`); };
/** wszystkie zestawy poszlak, które da się sprawdzić w czasie (z zależnościami) */
function zestawy(d) { const w = new Set(), stos = [[]]; while (stos.length) { const k = stos.pop(), kl = [...k].sort().join(); if (w.has(kl)) continue; w.add(kl); const st = { kolej: k, oceny: {}, rady: 0 }; for (const p of d.poszlaki) if (D.moze(d, st, p)) stos.push([...k, p.id]); } return [...w].filter(Boolean).map(x => x.split(',')); }
const pkt = (d, k, ocena, dec, opar) => D.ocen(d, { kolej: k, oceny: Object.fromEntries(k.map(id => [id, ocena(d.poszlaki.find(p => p.id === id))])), rady: 0, podpis: { decyzja: dec.id, opar } }).pkt;
for (const d of D.LISTA) {
  const ids = d.poszlaki.map(p => p.id), suma = d.poszlaki.reduce((n, p) => n + p.koszt, 0);
  for (const k of ['tytul', 'data', 'miejsce', 'wstep', 'pytanie', 'naprawde']) if (!d[k]) zle(d, 'brak pola ' + k);
  if (new Set(ids).size !== ids.length) zle(d, 'powtórzone id'); if (d.poszlaki.length < 6) zle(d, 'mniej niż 6 poszlak'); if (d.hipotezy.length !== 2) zle(d, 'mają być 2 hipotezy'); if (d.rady.length !== 2) zle(d, 'mają być 2 rady');
  if (suma < d.czas * 1.3) zle(d, `za dużo czasu: poszlaki ${suma}, czas ${d.czas}`);
  for (const p of d.poszlaki) { if (!p.ocena.length || p.ocena.some(o => ![0, 1, -1].includes(o))) zle(d, 'ocena: ' + p.id); if (!p.tekst || !p.czemu || !p.nazwa || !p.opis) zle(d, 'puste pole: ' + p.id); if (p.po && !ids.includes(p.po)) zle(d, 'po: ' + p.po); if (p.rys) { try { if (!/^<svg/.test(RYSUNKI[p.rys]())) zle(d, 'rysunek ' + p.rys); } catch (e) { zle(d, `rysunek ${p.rys}: ${e.message}`); } } }
  const strony = [0, 1, -1].map(o => d.poszlaki.filter(p => p.ocena[0] === o).length); if (!strony[2]) zle(d, 'brak poszlaki, która nie rozstrzyga'); if (d.poszlaki.filter(p => p.ocena.length > 1).length > 3) zle(d, 'za dużo dwuznacznych ocen');
  if (d.decyzje.filter(x => x.hist).length !== (d.wymyslona ? 0 : 1)) zle(d, 'jedna decyzja ma być historyczna'); for (const x of d.decyzje) for (const o of x.opar) if (!ids.includes(o)) zle(d, `decyzja ${x.id}: ${o}`);
  if (d.zrodla.length < 3) zle(d, 'mniej niż 3 źródła'); if (d.zrodla.some(z => /wikipedia|wikiwand/i.test(z.u) || !/^https?:/.test(z.u))) zle(d, 'złe źródło');
  const Z = zestawy(d), naj = {}; let zgad = 0;
  for (const x of d.decyzje) { naj[x.id] = 0; for (const k of Z) { const o = x.opar.filter(i => k.includes(i)).slice(0, 2); naj[x.id] = Math.max(naj[x.id], pkt(d, k, p => p.ocena[0], x, o)); } }
  // gracz bez myślenia: wszystko na jedną stronę, przypadkowe uzasadnienie (średnio)
  for (const s of [0, 1, -1]) for (const x of d.decyzje) { let n = 0, ile = 0; for (const k of Z.filter(k => !d.poszlaki.some(p => D.moze(d, { kolej: k, oceny: {}, rady: 0 }, p)))) { let q = 0, m = 0; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { q += pkt(d, k, () => s, x, [k[i], k[j]]); m++; } n += m ? q / m : 0; ile++; } n /= ile; zgad = Math.max(zgad, n); }
  const mocne = d.decyzje.filter(x => naj[x.id] >= 80 && x.opar.length > 1).length; if (!mocne) zle(d, 'złoto nieosiągalne'); if (mocne === d.decyzje.length) zle(d, 'każda decyzja daje złoto');
  if (D.cel(d) < 2) zle(d, 'za mało osiągalnych ważnych poszlak'); if (zgad >= 75) zle(d, `bez myślenia ${zgad.toFixed(0)} pkt`);
  console.log(`  ${d.id.padEnd(12)} poszlak ${ids.length} (${strony.join('/')}), czas ${d.czas} z ${suma} ${d.jedn}, ważne ${D.cel(d)} z ${d.poszlaki.filter(p => p.wazna).length}, najlepsze wyniki ${d.decyzje.map(x => x.id + ' ' + naj[x.id]).join(', ')}; bez myślenia do ${zgad.toFixed(0)}`);
}
if (D.LISTA.length !== 12) { console.log(`Depesz: ${D.LISTA.length}, a ma być 12.`); bledy++; }
console.log(bledy ? `\nBłędów: ${bledy}` : '\nWszystkie 12 depesz w porządku.'); process.exit(bledy ? 1 : 0);
