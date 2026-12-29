// Sprawdza poszukiwania z Siedmiu pieczęci: hasła, rady, miejsca na mapach i w Archiwum, jedyność połączenia w pary.
//   node minigry/narzedzia/sprawdz-pieczecie.js      Uruchamiać też po zmianach w obiektach map, warstwie „Gospodarka”, ludach i teczkach.
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '../..'), G = path.join(K, 'minigry/siedem-pieczeci');
globalThis.window = globalThis; for (const f of ['mapki.js', 'silnik.js', 'akta-92.js', 'meldunek.js', 'odliczanie.js']) (0, eval)(fs.readFileSync(path.join(G, f), 'utf8'));
const S = PIECZECIE, zle = [], ok = (w, t) => { if (!w) zle.push(t); }, json = p => JSON.parse(fs.readFileSync(path.join(K, p), 'utf8'));
const pary = l => l.length ? l.slice(1).flatMap((x, i) => pary(l.slice(1).filter((_, j) => j !== i)).map(r => [[l[0], x], ...r])) : [[]];
const FINAL = {
  litery(p, f) {   // każda litera naprawdę stoi w podanym słowie, słowo jest w rozdziale raz, fałszywa liczba kłóci się z resztą teczki
    for (const m of f.meldunki) {
      const t = json(`archiwum/dane/teczki/${m.teczka}.json`), k = t.przebieg.kroki[m.krok], n = `${p.id}, meldunek ${m.nr + 1}`, tekst = k ? k.tekst.join(' ') : ''; ok(k && m.rozdzial.includes(k.tytul), n + ': inny rozdział'); ok(tekst.split(m.slowo).length === 2, `${n}: słowo „${m.slowo}” ma być w rozdziale raz`); ok(m.slowo.toUpperCase().includes(m.litera), n + ': nie ma takiej litery'); ok(m.rozdzial.includes(t.tytul), n + ': inny tytuł teczki');
      if (m.nr === f.klamca) { ok(f.falsz.teczka === m.teczka && f.falsz.krok === m.krok, n + ': kłamstwo w innym rozdziale'); ok(tekst.split(f.falsz.prawda).length === 2, n + ': liczba ma być w rozdziale raz'); ok(JSON.stringify({ ...t, przebieg: 0 }).includes(f.falsz.prawda), n + ': liczby nie da się sprawdzić w teczce'); ok(!JSON.stringify(t).includes(f.falsz.podmiana), n + ': podmieniona liczba już jest w teczce'); }
    }
    const l = f.meldunki.map(m => m.litera); ok(l.filter((_, i) => i !== f.klamca).sort().join('') === f.slowo.split('').sort().join(''), p.id + ': z liter nie da się ułożyć słowa'); for (const x of ['5:43', '05.43']) ok(S.sprawdz(f, x) === 'tak', p.id + ': nie przyjmuje ' + x); ok(S.sprawdz(f, f.falsz.podmiana).blisko, p.id + ': brak komunikatu o liczbie zdrajcy'); ok(S.sprawdz(f, f.falsz.prawda) === 'tak', p.id + ': nie przyjmuje prawdziwej liczby');
  },
  orbity(p, f) {
    f.wiersze.forEach((w, i) => { ok(w.nr === i && w.odp.every(o => S.sprawdz(w, o) === 'tak'), `${p.id}, wiersz ${i + 1}: imię nie działa`); });
    const data = t => { const [d, m, r] = t.split(' '); return +r * 1e4 + ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'].indexOf(m) * 100 + +d; };
    ok(f.kolejnosc.map(n => f.wiersze[n].imie[f.wiersze[n].poz - 1]).join('') === f.slowo, p.id + ': litery nie dają słowa'); ok(f.kolejnosc.every((n, i) => !i || data(f.wiersze[f.kolejnosc[i - 1]].kiedy) < data(f.wiersze[n].kiedy)), p.id + ': zła kolejność startów');
    ok(S.sprawdz(f, '955') === 'nie' && S.sprawdz(f, '945') === 'nie', p.id + ': przyjmuje inny numer');
  }
};
for (const p of POLOWANIA) {
  const f = p.final, wsz = [...p.pieczecie, f]; ok(p.pieczecie.length === 6, p.id + ': musi być sześć pieczęci');
  wsz.forEach((d, i) => {
    const n = `${p.id} ${i + 1}`; ok(d.rady.length === 3, n + ': trzy rady'); for (const o of d.odp) ok(S.sprawdz(d, o) === 'tak', `${n}: „${o}” nie działa`);
    wsz.forEach((e, j) => { if (i !== j) ok(S.sprawdz(d, e.odp[0]) !== 'tak', `${n}: przyjmuje hasło pieczęci ${j + 1}`); });
    const h = S.prosto(d.odp[0]); for (const t of [...d.rady, ...d.tekst, d.pytanie]) ok(!S.prosto(t).includes(h), `${n}: zagadka lub rada zdradza hasło`);
    const zr = (d.skarb || d).zrodla; ok(zr.length >= 3, n + ': mniej niż trzy źródła'); ok(!zr.some(z => /wikipedia/.test(z[1])), n + ': Wikipedia'); ok(fs.existsSync(path.join(K, (d.skarb || d).gdzie[1].split('?')[0])), n + ': zły adres');
  });
  ok([1, 2, 3].includes(p.trudnosc), p.id + ': brak trudności');
  if (f.typ) { p.pieczecie.forEach((d, i) => ok(d.skarb.podp, `${p.id} ${i + 1}: brak położenia podpisu`)); FINAL[f.typ](p, f); continue; }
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
rok(1943, o => o.id === 'w31-1-11', 'mapa 1943: Labrador'); rok(1914, o => o.id === 'iw145-1-4b', 'mapa 1914: Penang'); og('gosp-lockheed-burbank', 1962, 1962); ok(g.some(o => o.id === 'hmong-punkt-16'), 'ludy: Long Tieng'); ok(json('archiwum/dane/teczki/mincemeat-1943.json').tytul, 'Archiwum: Mincemeat');
for (const [r, w] of [[1965, /Hammaguir/], [1955, /Tiuratam/], [1957, /Sputnik/], [1958, /Explorer/], [1970, /[OŌ]sumi/], [1970, /Dong ?[Ff]ang ?[Hh]ong/], [1978, /Kosmos.954/]]) rok(r, o => w.test(o.nazwa + ' ' + (o.opis || '') + (o.opisZDokumentu || '')), `mapa ${r}: ${w}`);
og('gosp-us-redstone', 1950, 1950); og('gosp-cn-rakiety-pekin', 1970, 1970); ok(/von Brau/.test(JSON.stringify(json('archiwum/dane/teczki/most-iii-1944.json').przebieg.kroki[0])), 'Most III: brak nazwiska konstruktora');
for (const s of ['mapa-historyczna', 'mapa-historyczno-gospodarcza', 'mapa-geograficzna', 'archiwum']) ok(/siedem-pieczeci\/trop\.js/.test(fs.readFileSync(path.join(K, s, 'index.html'), 'utf8')), s + ': brak trop.js');
console.log(zle.length ? 'BŁĘDY:\n' + zle.join('\n') : `Poszukiwania w porządku: ${POLOWANIA.length}.`); process.exit(zle.length ? 1 : 0);
