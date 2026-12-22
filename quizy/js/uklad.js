// Układanie krzyżówki panoramicznej: określenia stoją w polach krzyżówki, strzałka pokazuje, gdzie wpisać odpowiedź.
// Czysty moduł (bez przeglądarki) – używa go edytor (edytor.html) i Node.
//
// ulozKrzyzowke({ slowa, dodatkowe, szer, wys, czas, haslo }) → { szer, wys, wpisy, haslo, hasloPola } albo null
//   slowa / dodatkowe – [{ slowo, opis }] (najpierw słowa tematyczne, dodatkowe wypełniają resztę)
//   wpisy – [{ slowo, opis, r, k, kier: 'h'|'v', pole: [r, k] }]; pole = kratka z określeniem

export const czysteSlowo = s => String(s ?? '').toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, '');

/** Ciągi co najmniej dwóch liter w siatce. */
export function ciagi(g, szer, wys) {
  const w = [];
  for (const [kier, A, B] of [['h', wys, szer], ['v', szer, wys]]) for (let a = 0; a < A; a++) {
    let s = '', p = 0;
    for (let b = 0; b <= B; b++) {
      const l = b < B ? (kier === 'h' ? g[a * szer + b] : g[b * szer + a]) : '';
      if (l) { if (!s) p = b; s += l; } else { if (s.length > 1) w.push(kier === 'h' ? { slowo: s, r: a, k: p, kier } : { slowo: s, r: p, k: a, kier }); s = ''; }
    }
  }
  return w;
}

/** Przydział określeń do pustych kratek obok początku słowa (najwyżej 2 w kratce). null = nie da się. */
function polaOkreslen(c, g, szer, wys) {
  const zajete = new Map(), gdzie = new Array(c.length).fill(null);
  const opcje = c.map(x => {
    const lewo = [x.r, x.k - 1], gora = [x.r - 1, x.k];
    return (x.kier === 'h' ? [lewo, gora] : [gora, lewo]).filter(([r, k]) => r >= 0 && k >= 0 && r < wys && k < szer && !g[r * szer + k]).map(([r, k]) => r * szer + k);
  });
  function wstaw(i, bylo) {
    for (const p of opcje[i]) {
      if (bylo.has(p)) continue;
      bylo.add(p);
      const tu = zajete.get(p) ?? [];
      if (tu.length < 2) { zajete.set(p, [...tu, i]); gdzie[i] = p; return true; }
      for (const j of tu) if (wstaw(j, bylo)) { zajete.set(p, zajete.get(p).filter(x => x !== j).concat(i)); gdzie[i] = p; return true; }
    }
    return false;
  }
  for (let i = 0; i < c.length; i++) if (!wstaw(i, new Set())) return null;
  return gdzie;
}

export function ulozKrzyzowke({ slowa, dodatkowe = [], szer = 12, wys = 14, czas = 4000, haslo = '', losuj = Math.random }) {
  const baza = new Map();
  const wez = (lista, tem) => { for (const x of lista) { const s = czysteSlowo(x.slowo); if (s.length > 1 && s.length < Math.max(szer, wys) && String(x.opis ?? '').trim() && !baza.has(s)) baza.set(s, { slowo: s, opis: String(x.opis).trim(), tem }); } };
  wez(slowa, true); wez(dodatkowe, false);
  const wszystkie = [...baza.values()];
  if (wszystkie.filter(x => x.tem).length < 2) return null;
  const poLiterze = new Map();
  for (const w of wszystkie) [...w.slowo].forEach((l, i) => { if (!poLiterze.has(l)) poLiterze.set(l, []); poLiterze.get(l).push([w, i]); });
  const temPoLiterze = new Map([...poLiterze].map(([l, m]) => [l, m.filter(([w]) => w.tem)]));
  const litery = czysteSlowo(haslo);
  const zawieraHaslo = g => { const m = new Map(); for (const l of g) if (l) m.set(l, (m.get(l) ?? 0) + 1); let brak = 0; for (const l of litery) { const n = m.get(l) ?? 0; if (n) m.set(l, n - 1); else brak++; } return brak; };

  function sprawdz(g) {
    const c = ciagi(g, szer, wys), byly = new Set();
    for (const x of c) { if (!baza.has(x.slowo) || byly.has(x.slowo)) return null; byly.add(x.slowo); }
    return polaOkreslen(c, g, szer, wys) ? c : null;
  }
  function wpisz(g, w, r, k, kier) {
    const n = w.length;
    if (r < 0 || k < 0 || (kier === 'h' ? k + n > szer : r + n > wys)) return null;
    if (r === 0 && k === 0) return null;
    const [dr, dk] = kier === 'h' ? [0, 1] : [1, 0];
    const przed = [r - dr, k - dk], po = [r + dr * n, k + dk * n];
    for (const [a, b] of [przed, po]) if (a >= 0 && b >= 0 && a < wys && b < szer && g[a * szer + b]) return null;
    const h = g.slice(); let nowe = 0;
    for (let i = 0; i < n; i++) { const p = (r + dr * i) * szer + k + dk * i; if (h[p] && h[p] !== w[i]) return null; if (!h[p]) { h[p] = w[i]; nowe++; } }
    return nowe ? h : null;
  }
  const ocen = (g, c) => {
    const pola = new Set(polaOkreslen(c, g, szer, wys)); let lit = 0; for (const l of g) if (l) lit++;
    const tem = c.filter(x => baza.get(x.slowo).tem);
    const krotkie = c.filter(x => x.slowo.length === 2).length;
    // najważniejsze są słowa tematyczne, potem zapełnienie siatki; dwuliterowe słówka tylko z konieczności
    return lit * 0.55 + pola.size * 0.35 + tem.reduce((s, x) => s + x.slowo.length, 0) * 1.7 - krotkie * 1.6 - zawieraHaslo(g) * 6;
  };
  const los = n => Math.floor(losuj() * n);
  function dopelnij(g, c, proby, tylkoTem = false) {
    for (let t = 0; t < proby; t++) {
      const pel = []; g.forEach((l, i) => { if (l) pel.push(i); });
      if (!pel.length) return [g, c];
      const p = pel[los(pel.length)], r = Math.floor(p / szer), k = p % szer, lista = (tylkoTem ? temPoLiterze : poLiterze).get(g[p]) ?? [];
      const kier = losuj() < 0.5 ? 'h' : 'v';
      let [w, i] = lista[los(lista.length)] ?? []; if (!w) continue;
      for (let p2 = 0; p2 < 4 && !w.tem && losuj() < 0.85; p2++) { const [w2, i2] = lista[los(lista.length)]; if (w2.tem) [w, i] = [w2, i2]; }
      const h = wpisz(g, w.slowo, kier === 'h' ? r : r - i, kier === 'h' ? k - i : k, kier);
      const c2 = h && sprawdz(h); if (c2) { g = h; c = c2; }
    }
    return [g, c];
  }
  /** Usuwa słowo (litery, których nie używa żadne inne). */
  function usun(g, c, ktore) {
    const zostaw = new Set();
    c.forEach((x, j) => { if (j !== ktore) for (let i = 0; i < x.slowo.length; i++) zostaw.add((x.r + (x.kier === 'v' ? i : 0)) * szer + x.k + (x.kier === 'h' ? i : 0)); });
    return g.map((l, i) => (zostaw.has(i) ? l : ''));
  }
  const spojna = g => { const s = g.findIndex(Boolean); if (s < 0) return false; const b = new Set([s]), q = [s]; while (q.length) { const p = q.pop(), k = p % szer; for (const n of [p - szer, p + szer, k ? p - 1 : -1, k < szer - 1 ? p + 1 : -1]) if (n >= 0 && n < g.length && g[n] && !b.has(n)) { b.add(n); q.push(n); } } return b.size === g.filter(Boolean).length; };

  const t0 = Date.now(); let naj = null, najO = -Infinity;
  const tem = wszystkie.filter(x => x.tem).sort((a, b) => b.slowo.length - a.slowo.length);
  const RUNDY = 3;
  for (let runda = 0; runda < RUNDY; runda++) {
    let g = null, c = null;
    for (let t = 0; t < 300 && !c; t++) { const w = tem[los(Math.min(8, tem.length))].slowo; const kier = losuj() < 0.5 ? 'h' : 'v'; g = wpisz(new Array(szer * wys).fill(''), w, los(wys), los(szer), kier); c = g && sprawdz(g); }
    if (!c) return null;
    [g, c] = dopelnij(g, c, 3000, true); [g, c] = dopelnij(g, c, 1500);
    let o = ocen(g, c); const koniec = t0 + (czas * (runda + 1)) / RUNDY, start = Date.now();
    while (Date.now() < koniec) {
      const temp = 3 * (1 - (Date.now() - start) / Math.max(1, koniec - start)) + 0.05;
      let h = g, d = c; const ile = 1 + los(losuj() < 0.25 ? 9 : 4);
      for (let i = 0; i < ile && d.length > 2; i++) {
        // częściej wypada słowo dodatkowe niż tematyczne
        let j = los(d.length); if (baza.get(d[j].slowo).tem && losuj() < 0.6) j = los(d.length);
        h = usun(h, d, j); d = sprawdz(h); if (!d) break; }
      if (!d || !spojna(h)) continue;
      [h, d] = dopelnij(h, d, 500, true); [h, d] = dopelnij(h, d, 250);
      const n = ocen(h, d);
      if (n >= o || losuj() < Math.exp((n - o) / temp)) { g = h; c = d; o = n; }
      if (o > najO) { najO = o; naj = [g, c]; }
    }
    if (o > najO) { najO = o; naj = [g, c]; }
  }
  let [g, c] = naj;
  // przycięcie pustych brzegów
  const pola = polaOkreslen(c, g, szer, wys), uz = new Set(pola); g.forEach((l, i) => { if (l) uz.add(i); });
  const rr = [...uz].map(i => Math.floor(i / szer)), kk = [...uz].map(i => i % szer), r0 = Math.min(...rr), k0 = Math.min(...kk);
  const wynik = { szer: Math.max(...kk) - k0 + 1, wys: Math.max(...rr) - r0 + 1,
    wpisy: c.map((x, i) => ({ slowo: x.slowo, opis: baza.get(x.slowo).opis, r: x.r - r0, k: x.k - k0, kier: x.kier, pole: [Math.floor(pola[i] / szer) - r0, pola[i] % szer - k0] })), haslo: '', hasloPola: [] };
  if (litery && zawieraHaslo(g) === 0) {
    const wolne = []; g.forEach((l, i) => { if (l) wolne.push([l, i]); });
    for (let i = wolne.length - 1; i > 0; i--) { const j = los(i + 1); [wolne[i], wolne[j]] = [wolne[j], wolne[i]]; }
    wynik.haslo = String(haslo).toUpperCase().trim();
    for (const l of litery) { const j = wolne.findIndex(x => x[0] === l); const [, p] = wolne.splice(j, 1)[0]; wynik.hasloPola.push([Math.floor(p / szer) - r0, p % szer - k0]); }
  }
  return wynik;
}

/** Siatka liter z wpisów: Map „r,k” → litera. */
export function litery(kr) {
  const m = new Map();
  for (const w of kr.wpisy) [...w.slowo].forEach((l, i) => m.set(`${w.r + (w.kier === 'v' ? i : 0)},${w.k + (w.kier === 'h' ? i : 0)}`, l));
  return m;
}
