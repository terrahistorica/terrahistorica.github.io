// Sprawdza poszukiwania z Siedmiu pieczęci: hasła, rady, miejsca na mapach i w Archiwum, jedyność połączenia w pary.
//   node minigry/narzedzia/sprawdz-pieczecie.js      Uruchamiać też po zmianach w obiektach map, warstwie „Gospodarka”, ludach i teczkach.
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '../..'), G = path.join(K, 'minigry/siedem-pieczeci');
globalThis.window = globalThis; for (const f of ['mapki.js', 'silnik.js', 'akta-92.js']) (0, eval)(fs.readFileSync(path.join(G, f), 'utf8'));
const S = PIECZECIE, zle = [], ok = (w, t) => { if (!w) zle.push(t); }, json = p => JSON.parse(fs.readFileSync(path.join(K, p), 'utf8'));
const pary = l => l.length ? l.slice(1).flatMap((x, i) => pary(l.slice(1).filter((_, j) => j !== i)).map(r => [[l[0], x], ...r])) : [[]];
for (const p of POLOWANIA) {
  const f = p.final, wsz = [...p.pieczecie, f]; ok(p.pieczecie.length === 6, p.id + ': musi być sześć pieczęci');
  wsz.forEach((d, i) => {
    const n = `${p.id} ${i + 1}`; ok(d.rady.length === 3, n + ': trzy rady'); for (const o of d.odp) ok(S.sprawdz(d, o) === 'tak', `${n}: „${o}” nie działa`);
    wsz.forEach((e, j) => { if (i !== j) ok(S.sprawdz(d, e.odp[0]) !== 'tak', `${n}: przyjmuje hasło pieczęci ${j + 1}`); });
    const h = S.prosto(d.odp[0]); for (const t of [...d.rady, ...d.tekst, d.pytanie]) ok(!S.prosto(t).includes(h), `${n}: zagadka lub rada zdradza hasło`);
    const zr = (d.skarb || d).zrodla; ok(zr.length >= 3, n + ': mniej niż trzy źródła'); ok(!zr.some(z => /wikipedia/.test(z[1])), n + ': Wikipedia'); ok(fs.existsSync(path.join(K, (d.skarb || d).gdzie[1].split('?')[0])), n + ': zły adres');
  });
  const M = p.pieczecie.map(d => d.skarb), dobre = pary([0, 1, 2, 3, 4, 5]).filter(x => S.spotkanie(MAPKI.swiat, M, x)); ok(dobre.length === 1 && JSON.stringify(dobre[0]) === JSON.stringify(f.pary), `${p.id}: linie spotykają się w ${dobre.length} układach`);
  // wskazane miasto ma najmniejszą największą odległość od trzech linii
  const m = MAPKI.okolica, odl = c => Math.max(...f.pary.map(([a, b]) => { const A = S.xy(m, M[a].lat, M[a].lng), B = S.xy(m, M[b].lat, M[b].lng), C = S.xy(m, c[1], c[2]); return Math.abs((B[0] - A[0]) * (A[1] - C[1]) - (A[0] - C[0]) * (B[1] - A[1])) / Math.hypot(B[0] - A[0], B[1] - A[1]); })), r = f.miasta.map(c => [odl(c), c[0]]).sort((a, b) => a[0] - b[0]);
  ok(r[0][1] === f.miasto && r[1][0] > r[0][0] * 1.8, `${p.id}: miasto niejednoznaczne ${JSON.stringify(r.slice(0, 2))}`);
}
// czy to, do czego odsyłają zagadki, nadal jest na stronach
const rok = (r, w, t) => { const o = json(`mapa-historyczna/dane/obiekty/${r}.json`); ok((o.obiekty || o).some(w), t); }, gosp = json('mapa-historyczna/dane/gospodarka.json').obiekty, og = (id, od, do_, w) => { const o = gosp.find(x => x.id === id); ok(o && (w || (x => x.rok <= od && x.rokDo >= do_))(o), `gospodarka: ${id}`); };
rok(1942, o => /Shinkolobwe/.test(o.nazwa), 'mapa 1942: Shinkolobwe'); rok(1957, o => /Agencji Energii Atomowej – Wiedeń/.test(o.nazwa), 'mapa 1957: Wiedeń'); rok(1989, o => /Bałtycka Droga\) – Wilno/.test(o.nazwa), 'mapa 1989: Wilno');
ok(/Shinkolobwe/.test(fs.readFileSync(path.join(K, 'mapa-historyczna/kroniki/ii-wojna-27-afryka-na-poludnie-od-sahary-i-madagaskar.json'), 'utf8')), 'kronika: Shinkolobwe');
og('gosp-uran-kowary', 1951, 1951); og('gosp-lucens', 0, 0, o => o.rok === 1968 && o.rokDo === 1969); og('gosp-ignalina-aes', 1983, 2009); og('gosp-ar-atucha', 1974, 2000);
ok(json('archiwum/dane/teczki/majak-1957.json').tytul === 'Majak', 'Archiwum: teczka Majak'); const g = json('mapa-geograficzna/dane/ludy.json').obiekty; ok(g.some(o => o.nazwa === 'Z Amazonii na południe') && g.some(o => /Stewię/.test(o.opis || '')), 'ludy: Guarani');
for (const s of ['mapa-historyczna', 'mapa-historyczno-gospodarcza', 'mapa-geograficzna', 'archiwum']) ok(/siedem-pieczeci\/trop\.js/.test(fs.readFileSync(path.join(K, s, 'index.html'), 'utf8')), s + ': brak trop.js');
console.log(zle.length ? 'BŁĘDY:\n' + zle.join('\n') : `Poszukiwania w porządku: ${POLOWANIA.length}.`); process.exit(zle.length ? 1 : 0);
