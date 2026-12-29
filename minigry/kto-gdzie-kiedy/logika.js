// ============================================================================
//  Kto, gdzie, kiedy – logika zagadek. Działa w przeglądarce i w Node (minigry/narzedzia/sprawdz-zagadki.js).
//
//  Zagadka z tabelą, planem albo osią:
//    kat: [{ id, nazwa, w: [wartości], licz?: [liczby], xy?: [[x, y]], lacza?: [[i, j]], strony?: [0, 1…] }]   wszystkie listy równie długie
//    wsk: [{ t: 'tekst', r: reguła }]          wartość w regule podaje się początkiem nazwy, np. 'Anna'
//      ['=', a, b]  ['!=', a, b]  ['lub', a, [x, y]]  ['nie', reguła]
//      ['rel', a, b, kategoria, nazwa, n?]     np. ['rel', 'Anna', 'Gdańsk', 'dzien', 'przed']
//      ['i', r…] wszystkie naraz
//      ['albo', r1, r2] dokładnie jedno       ['jesli', r1, r2]       ['warianty', [r…], [r…]] zachodzi któryś zestaw
//    zapas: 1                                   któraś wskazówka jest nadmiarowa celowo, żeby droga była prostsza
//    falszywych: 1                              tyle wskazówek kłamie (domyślnie 0)
//  Zagadka „Kto kłamie”:
//    osoby: […], zdania: [{ kto, t, r }], klamstw: n  albo  naOsobe: 1 (każdy: jedno zdanie prawdziwe, jedno fałszywe), sprawcaKlamie?: true
//      r: ['win', i…] ['nie', r] ['i', r…] ['lub', r…] ['falsz', nrZdania] ['ilefalsz', n]
// ============================================================================
(function (g) {
  'use strict';
  const L = g.LOGIKA = {};
  // ── relacje między pozycjami w jednej kategorii: (kategoria, i, j, n) → czy zachodzi „a względem b” ──
  const poz = (k, i) => k.licz ? k.licz[i] : i;
  const odl = (k, i, j) => { if (!k._o) k._o = k.w.map((_, s) => { const o = k.w.map(() => 99), q = [s]; o[s] = 0; while (q.length) { const x = q.shift(); for (const [p, r] of k.lacza) for (const y of p === x ? [r] : r === x ? [p] : []) if (o[y] === 99) { o[y] = o[x] + 1; q.push(y); } } return o; }); return k._o[i][j]; };
  const REL = L.REL = {
    przed: (k, i, j) => poz(k, i) < poz(k, j), tuzprzed: (k, i, j) => i + 1 === j, wczesniejo: (k, i, j, n) => poz(k, j) - poz(k, i) === n, przedconajmniej: (k, i, j, n) => poz(k, j) - poz(k, i) >= n,
    odstep: (k, i, j, n) => Math.abs(poz(k, i) - poz(k, j)) === n, conajmniej: (k, i, j, n) => Math.abs(poz(k, i) - poz(k, j)) >= n,
    obok: (k, i, j) => k.lacza ? odl(k, i, j) === 1 : Math.abs(i - j) === 1, krok: (k, i, j, n) => odl(k, i, j) === n,
    polnoc: (k, i, j) => k.xy[i][1] < k.xy[j][1] - 1, zachod: (k, i, j) => k.xy[i][0] < k.xy[j][0] - 1, kolumna: (k, i, j) => i !== j && Math.abs(k.xy[i][0] - k.xy[j][0]) < 1, rzad: (k, i, j) => i !== j && Math.abs(k.xy[i][1] - k.xy[j][1]) < 1,
    tasamastrona: (k, i, j) => i !== j && k.strony[i] === k.strony[j], innastrona: (k, i, j) => k.strony[i] !== k.strony[j]
  };

  // ── model: każda wartość to jeden numer e; P[e * E + f] = 1, gdy e i f mogą iść razem ──
  L.model = z => {
    const N = z.kat[0].w.length, K = z.kat.length, E = N * K, nazwy = z.kat.flatMap(k => k.w), kat = e => Math.floor(e / N);
    const ent = s => { const t = nazwy.map((n, i) => [n, i]).filter(([n]) => n === s), u = t.length ? t : nazwy.map((n, i) => [n, i]).filter(([n]) => n.startsWith(s)); if (u.length !== 1) throw Error(`${z.id}: „${s}” pasuje do ${u.length} wartości`); return u[0][1]; };
    const przel = r => {
      switch (r[0]) {
        case '=': case '!=': return { op: r[0], a: ent(r[1]), b: ent(r[2]) };
        case 'lub': return { op: 'lub', a: ent(r[1]), l: r[2].map(ent) };
        case 'nie': return neg(przel(r[1]));
        case 'rel': { const d = z.kat.findIndex(k => k.id === r[3]), k = z.kat[d], f = REL[r[4]]; if (!k || !f) throw Error(`${z.id}: nieznana relacja ${r}`); return { op: 'rel', a: ent(r[1]), b: ent(r[2]), d, naz: r[4], m: k.w.map((_, i) => k.w.map((_, j) => !!f(k, i, j, r[5]))) }; }
        case 'albo': { const x = przel(r[1]), y = przel(r[2]); return { op: 'war', naz: 'albo', w: [[x, neg(y)], [neg(x), y]] }; }
        case 'jesli': { const x = przel(r[1]), y = przel(r[2]); return { op: 'war', naz: 'jesli', w: [[neg(x)], [x, y]] }; }
        case 'i': return { op: 'war', naz: 'i', w: [r.slice(1).map(przel)] };
        case 'warianty': return { op: 'war', naz: 'warianty', w: r.slice(1).map(q => q.map(przel)) };
      } throw Error(`${z.id}: nieznana reguła ${r[0]}`);
    };
    const neg = r => r.op === '=' ? { ...r, op: '!=' } : r.op === '!=' ? { ...r, op: '=' } : r.op === 'rel' ? { ...r, m: r.m.map(x => x.map(y => !y)), naz: 'nie-' + r.naz, neg: !r.neg } : r.op === 'lub' ? { op: 'zaden', a: r.a, l: r.l } : r.op === 'zaden' ? { op: 'lub', a: r.a, l: r.l } : (() => { throw Error('nie umiem zaprzeczyć: ' + r.op); })();
    const reg = z.wsk.map(w => przel(w.r)), osobne = [];   // „dwie różne osoby” wynika z relacji, które nie zachodzą dla tego samego miejsca
    return { z, N, K, E, nazwy, kat, ent, reg, osobne };
  };
  const katWar = (m, r) => r.op === 'war' ? r.w.flat().flatMap(x => katWar(m, x)) : r.op === 'rel' ? [m.kat(r.a), m.kat(r.b), r.d] : r.op === 'lub' || r.op === 'zaden' ? [m.kat(r.a), ...r.l.map(m.kat)] : [m.kat(r.a), m.kat(r.b)];

  // ── sprawdzanie gotowego układu; w[c][v] = numer wiersza, do którego należy wartość v kategorii c ──
  const wiersz = (m, w, e) => w[m.kat(e)][e % m.N], gdzie = (m, w, e, d) => w[d].indexOf(wiersz(m, w, e));
  const prawda = L.prawda = (m, w, r) => {
    switch (r.op) {
      case '=': return wiersz(m, w, r.a) === wiersz(m, w, r.b); case '!=': return wiersz(m, w, r.a) !== wiersz(m, w, r.b);
      case 'lub': return r.l.some(x => wiersz(m, w, x) === wiersz(m, w, r.a)); case 'zaden': return !r.l.some(x => wiersz(m, w, x) === wiersz(m, w, r.a));
      case 'rel': return r.m[gdzie(m, w, r.a, r.d)][gdzie(m, w, r.b, r.d)]; case 'war': return r.w.some(q => q.every(x => prawda(m, w, x)));
    }
  };
  const perm = n => { const w = [], r = (p, u) => { if (p.length === n) { w.push([...p]); return; } for (let i = 0; i < n; i++) if (!(u >> i & 1)) { p.push(i); r(p, u | 1 << i); p.pop(); } }; r([], 0); return w; };
  /** wszystkie układy zgodne z zasadami (najwyżej limit) */
  L.wszystkie = (m, limit = 2, pomin = -1) => {
    const P = perm(m.N), wyn = [], F = m.z.falszywych || 0, id = [...Array(m.N).keys()], poz = Array.from({ length: m.K }, () => []);
    m.reg.forEach((r, i) => { if (i !== pomin) poz[Math.max(...katWar(m, r))].push(r); });
    const r = (c, w, zle) => {
      if (wyn.length >= limit) return;
      if (c === m.K) { if (zle === F) wyn.push(w.map(x => [...x])); return; }
      for (const p of P) { w[c] = p; let z = zle; for (const q of poz[c]) if (!prawda(m, w, q) && ++z > F) break; if (z <= F) r(c + 1, w, z); w.length = c; if (wyn.length >= limit) return; }
    };
    r(1, [id], 0); return wyn;
  };
  L.rozwiazanie = m => m._r || (m._r = L.wszystkie(m, 1)[0]);
  /** wartość z kategorii d, która naprawdę należy do e */
  L.para = (m, e, d) => d * m.N + gdzie(m, L.rozwiazanie(m), e, d);

  // ── rozumowanie krok po kroku ───────────────────────────────────────────
  const pusta = L.pusta = m => { const P = new Uint8Array(m.E * m.E).fill(1); for (let e = 0; e < m.E; e++) for (let f = 0; f < m.E; f++) if (m.kat(e) === m.kat(f) && e !== f) P[e * m.E + f] = 0; return P; };
  const kand = L.kand = (m, P, e, d) => { const w = []; for (let v = 0; v < m.N; v++) if (P[e * m.E + d * m.N + v]) w.push(d * m.N + v); return w; };
  const skresl = L.skresl = (m, P, e, f) => { if (!P[e * m.E + f]) return false; P[e * m.E + f] = P[f * m.E + e] = 0; return true; };
  const sprzeczna = L.sprzeczna = (m, P) => { for (let e = 0; e < m.E; e++) for (let d = 0; d < m.K; d++) if (!kand(m, P, e, d).length) return [e, d]; return null; };
  const ustal = L.ustal = (m, P, e, f) => { const w = []; for (let v = 0; v < m.N; v++) { const x = m.kat(f) * m.N + v, y = m.kat(e) * m.N + v; if (x !== f && P[e * m.E + x]) w.push([e, x]); if (y !== e && P[y * m.E + f]) w.push([y, f]); } return w; };
  /** co wykreśla jedna reguła przy obecnym stanie tabeli */
  const zReguly = (m, P, r) => {
    const w = [], E = m.E;
    if (r.op === '=') { if (!P[r.a * E + r.b]) return null; return ustal(m, P, r.a, r.b); }
    if (r.op === '!=') { if (P[r.a * E + r.b]) w.push([r.a, r.b]); return w; }
    if (r.op === 'zaden') return r.l.filter(x => P[r.a * E + x]).map(x => [r.a, x]);
    if (r.op === 'lub') { if (!r.l.some(x => P[r.a * E + x])) return null; if (r.l.every(x => m.kat(x) === m.kat(r.l[0]))) for (const x of kand(m, P, r.a, m.kat(r.l[0]))) if (!r.l.includes(x)) w.push([r.a, x]); return w; }
    if (r.op === 'rel') {
      const A = kand(m, P, r.a, r.d), B = kand(m, P, r.b, r.d), o = r.d * m.N, rozne = !r.m.some((x, i) => x[i]);
      if (rozne && r.a !== r.b && P[r.a * E + r.b]) w.push([r.a, r.b]);
      for (const x of A) if (!B.some(y => r.m[x - o][y - o])) w.push([r.a, x]); for (const y of B) if (!A.some(x => r.m[x - o][y - o])) w.push([r.b, y]);
      return w.some(([e, f]) => e === f) ? null : w;
    }
    // warianty: skreślone to, co skreśla każdy wariant, który jeszcze jest możliwy
    let wsp = null;
    for (const q of r.w) { const Q = P.slice(), s = new Set(); let zyje = true; for (let zm = true; zm && zyje;) { zm = false; for (const x of q) { const l = zReguly(m, Q, x); if (l === null) { zyje = false; break; } for (const [e, f] of l) { if (skresl(m, Q, e, f)) { s.add(Math.min(e, f) * E + Math.max(e, f)); zm = true; } } } if (zyje && sprzeczna(m, Q)) zyje = false; } if (!zyje) continue; wsp = wsp ? new Set([...wsp].filter(x => s.has(x))) : s; }
    return wsp === null ? null : [...wsp].map(x => [Math.floor(x / E), x % E]);
  };
  L.zReguly = zReguly;
  const znak = r => r.op === 'war' ? r.naz === 'i' ? Math.max(...r.w[0].map(znak)) : 4 : r.op === 'rel' ? 3 : 1;
  /** Najprostszy następny krok: { t, w, el: [[e, f]…], e?, f? } albo null. max: 1–6 (6 = próba „załóżmy, że…”) */
  L.krok = (m, P, max = 6) => {
    const E = m.E, reg = p => { for (let i = 0; i < m.reg.length; i++) if (znak(m.reg[i]) === p) { const l = zReguly(m, P, m.reg[i]); if (l === null) return { t: 'sprzeczne', w: i, el: [] }; if (l.length) return { t: m.reg[i].op, w: i, el: l }; } return null; };
    let k = reg(1); if (k) return k;
    for (let e = 0; e < E; e++) for (let d = 0; d < m.K; d++) if (d !== m.kat(e)) { const x = kand(m, P, e, d); if (!x.length) return { t: 'sprzeczne', w: null, el: [], e }; if (x.length === 1) { const l = ustal(m, P, e, x[0]); if (l.length) return { t: 'jedno', w: null, e, f: x[0], el: l }; } }
    if (max >= 3) {
      for (let e = 0; e < E; e++) for (let d = 0; d < m.K; d++) if (d !== m.kat(e)) { const x = kand(m, P, e, d); if (x.length !== 1) continue; const l = []; for (let h = 0; h < E; h++) if (m.kat(h) !== d && m.kat(h) !== m.kat(e) && P[e * E + h] !== P[x[0] * E + h]) l.push(P[e * E + h] ? [e, h] : [x[0], h]); if (l.length) return { t: 'razem', w: null, e, f: x[0], el: l }; }
      if ((k = reg(3))) return k;
    }
    if (max >= 4 && (k = reg(4))) return k;
    if (max >= 5) {
      for (let e = 0; e < E; e++) for (let d = 0; d < m.K; d++) if (d !== m.kat(e)) { const x = kand(m, P, e, d); if (x.length < 2 || x.length > 3 || x.length >= m.N - 1) continue; const s = []; for (let v = 0; v < m.N; v++) { const y = m.kat(e) * m.N + v; if (kand(m, P, y, d).every(q => x.includes(q))) s.push(y); } if (s.length === x.length) { const l = []; for (let v = 0; v < m.N; v++) { const y = m.kat(e) * m.N + v; if (!s.includes(y)) for (const q of x) if (P[y * E + q]) l.push([y, q]); } if (l.length) return { t: 'grupa', w: null, s, x, el: l }; } }
      for (let e = 0; e < E; e++) for (let h = e + 1; h < E; h++) if (m.kat(e) !== m.kat(h) && P[e * E + h]) for (let d = 0; d < m.K; d++) if (d !== m.kat(e) && d !== m.kat(h) && !kand(m, P, e, d).some(x => P[h * E + x])) return { t: 'rozne', w: null, e, f: h, d, el: [[e, h]] };
    }
    if (max >= 6) {
      let naj = null;
      for (let e = 0; e < E; e++) for (let h = e + 1; h < E; h++) if (m.kat(e) !== m.kat(h) && P[e * E + h] && kand(m, P, e, m.kat(h)).length > 1) {
        const Q = P.slice(), uz = new Set(); let n = 0, s, zle = false; ustal(m, Q, e, h).forEach(([a, b]) => skresl(m, Q, a, b));
        while (!(zle = !!sprzeczna(m, Q)) && (s = L.krok(m, Q, 5)) && (!naj || n < naj.n)) { if (s.w !== null) uz.add(s.w); if (s.t === 'sprzeczne') { zle = true; break; } n++; s.el.forEach(([a, b]) => skresl(m, Q, a, b)); }
        if (zle && (!naj || n < naj.n)) naj = { t: 'zalozenie', w: null, e, f: h, n, uz: [...uz], el: [[e, h]] };
      }
      if (naj) return naj;
    }
    return null;
  };
  L.gotowa = (m, P) => { for (let e = 0; e < m.N; e++) for (let d = 1; d < m.K; d++) if (kand(m, P, e, d).length !== 1) return false; return true; };
  /** cała droga do rozwiązania */
  L.droga = (m, max = 6) => { const P = pusta(m), kr = []; let k; while ((k = L.krok(m, P, max)) && k.t !== 'sprzeczne') { k.el = k.el.filter(([e, f]) => skresl(m, P, e, f)); kr.push(k); if (kr.length > 400) break; } return { P, kr, gotowa: L.gotowa(m, P) && !(k && k.t === 'sprzeczne') }; };

  // ── „Kto kłamie” ────────────────────────────────────────────────────────
  const oc = (r, s, T) => { switch (r[0]) { case 'win': return r.slice(1).includes(s); case 'nie': return !oc(r[1], s, T); case 'i': return r.slice(1).every(x => oc(x, s, T)); case 'lub': return r.slice(1).some(x => oc(x, s, T)); case 'falsz': return !T[r[1]]; case 'ilefalsz': return T.filter(x => !x).length === r[1]; } throw Error('nieznane zdanie ' + r[0]); };
  const oZdaniach = r => r[0] === 'falsz' || r[0] === 'ilefalsz' || r.slice(1).some(x => Array.isArray(x) && oZdaniach(x));
  L.oZdaniach = oZdaniach; L.zdanie = oc;
  /** układy T zgodne z założeniem „zrobił to s” (bez sprawdzania, ile zdań miało być fałszywych) */
  L.swiaty = (z, s) => { const n = z.zdania.length, w = []; for (let b = 0; b < 1 << n; b++) { const T = z.zdania.map((_, i) => !!(b >> i & 1)); if (z.zdania.every((q, i) => oc(q.r, s, T) === T[i])) w.push(T); } return w; };
  L.zasada = (z, s, T) => (z.klamstw === undefined || T.filter(x => !x).length === z.klamstw) && (!z.naOsobe || z.osoby.every((_, o) => z.zdania.filter((q, i) => q.kto === o && T[i]).length === 1)) && (!z.sprawcaKlamie || z.zdania.every((q, i) => q.kto !== s || !T[i])) && (!z.niewinniPrawda || z.zdania.every((q, i) => q.kto === s || T[i]));
  L.klamcy = z => z.osoby.flatMap((_, s) => L.swiaty(z, s).filter(T => L.zasada(z, s, T)).map(T => ({ s, T })));

  // ── lista zagadek ───────────────────────────────────────────────────────
  const Z = g.ZAGADKI = { LISTA: [], TECZKI: [{ nazwa: 'Pierwszy trop', stopien: 'łatwe' }, { nazwa: 'Splątane nici', stopien: 'średnie' }, { nazwa: 'Zimny trop', stopien: 'trudne' }, { nazwa: 'Ostatni pionek', stopien: 'bardzo trudne' }], dodaj(teczka, l) { l.forEach(z => Z.LISTA.push(Object.assign(z, { teczka }))); } };
})(typeof window === 'undefined' ? globalThis : window);
