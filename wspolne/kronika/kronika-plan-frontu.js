// Plan frontu: kiedy w opowieści (scena i chwila strzałki) każda kratka frontu zmienia właściciela.
//
// Pliki front-<id>.json mówią, którego DNIA zajęto kratkę. Kronika nie idzie jednak dzień po dniu: strzałka „10–14 maja” stoi w scenie
// z 10 maja, a po walkach na północy opowieść wraca do początku walk na południu. Plan zamienia dni na „czas scen” τ: 12.5 to połowa
// sceny nr 12 (numery od 0). Zasady:
//   1. ziemia na trasie strzałki zmienia właściciela razem z jej grotem,
//   2. gdy opowieść cofa się do wcześniejszej daty, każdy rejon ma swój czas: rusza się tylko front w pobliżu wydarzeń tych scen,
//   3. reszta frontu idzie za datami scen, jak dawniej,
//   4. na końcu porządki (kronika-porzadki-frontu.js): bez fałszywych dziur za frontem i wysp przed nim.
// Kratka nigdy nie „oddaje” ziemi tylko dlatego, że cofnęła się data. Plan liczy się sam przy starcie kroniki, także po zmianach w edytorze.

import { czytajDate } from './kronika-czas.js';
import { porzadkujFront } from './kronika-porzadki-frontu.js';

/** Rodzaje strzałek, które przesuwają front (loty, rejsy, ewakuacje, transporty i desanty powietrzne go nie ruszają). */
export const RUCHY_FRONTU = new Set(['natarcie', 'natarcie-pomocnicze', 'wielkie-natarcie', 'inwazja-pelnoskalowa', 'przelamanie', 'poscig', 'okrazenie', 'oskrzydlenie',
  'kontratak', 'wkroczenie', 'odwrot', 'odwrot-walczacy', 'desant-morski', 'demonstracja', 'blokada', 'przegrupowanie']);
/** Strona strzałki i frontu po kolorze (kolory państw są w kronikach stałe): atak zajmuje teren swojej stronie, a odbiera przeciwnikowi. */
const OBOZY = { os: ['#ffd600', '#ffb300', '#ffab40', '#d7a86e', '#8c9eff', '#76ff03', '#00e676', '#64ffda'], japonia: ['#ff6d00'], zsrr: ['#ff1744'],
  zachod: ['#00e5ff', '#2979ff', '#e040fb', '#ffffff', '#aab6ff', '#64b5f6', '#ffe57f'] };
const oboz = kolor => Object.keys(OBOZY).find(k => OBOZY[k].includes(String(kolor ?? '').toLowerCase())) ?? null;
export const NIGDY = 1e6; const PRZED = -1;            // τ kratki, która w tej kronice się nie zmienia / zmieniła się przed początkiem
const RAD = Math.PI / 180, KM = 111.2;
export const OD_GROTU = 0.03, DO_GROTU = 0.95;   // część sceny, w której front idzie za strzałką
const DODATEK = 0.5;                      // „9 maja” to też wieczór tego dnia

/** Czy strzałka w tym kroku przesuwa front (pole kroku "przesuwaFront": true / false ma pierwszeństwo). */
export const ruszaFront = (o, k = {}) => o?.typ === 'ruch' && !k.droga && (k.przesuwaFront ?? RUCHY_FRONTU.has(k.rodzajRuchu ?? o.rodzajRuchu ?? 'natarcie'));

/** Trasa w kilometrach (płaska mapa wokół środka trasy): najbliższe miejsce do punktu → { d – km, f – ułamek długości }. */
function trasaKm(pkt) {
  const sz = pkt.reduce((a, p) => a + p[0], 0) / pkt.length, kx = KM * Math.cos(sz * RAD);
  const xy = pkt.map(p => [p[1] * kx, p[0] * KM]), dl = [0];
  for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const razem = dl.at(-1) || 1e-6;
  return {
    razem,
    blisko(lat, lng) {
      const x = lng * kx, y = lat * KM;
      let d2 = Infinity, f = 0;
      for (let i = 1; i < xy.length; i++) {
        const [ax, ay] = xy[i - 1], bx = xy[i][0] - ax, by = xy[i][1] - ay, ab = bx * bx + by * by || 1e-9;
        const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / ab)), q = (x - ax - bx * u) ** 2 + (y - ay - by * u) ** 2;
        if (q < d2) { d2 = q; f = (dl[i - 1] + Math.sqrt(ab) * u) / razem; }
      }
      return { d: Math.sqrt(d2), f };
    }
  };
}

/**
 * dane – daneFrontu (strony z T i U w dniach od dzien0); dni – dniFrontu; kroki[i] – [{ k, o, pkt, rok }] obiekty sceny i (pkt – pokazana trasa).
 * → { strony: [{ T, U, dalsze }] w czasie scen, strzalki: [{ i, nr, kratki, … }] }
 */
export function planFrontu({ dane, dni, kroki, porzadki = true }) {
  const n = dni.length, d0 = dane.dzien0, hi = new Float64Array(n), lo = new Float64Array(n), bieg = new Int32Array(n);
  // biegi: kawałki opowieści, w których data tylko rośnie; powrót do wcześniejszej daty zaczyna nowy bieg
  let nr = 0, ostatni = null;
  dni.forEach((s, i) => {
    const od = s?.od == null ? ostatni : s.od - d0, do_ = s?.do == null ? ostatni : s.do - d0;
    if (ostatni != null && od != null && od < ostatni) nr++;
    lo[i] = od == null ? -Infinity : ostatni == null || bieg[i - 1] !== nr ? od : ostatni;
    hi[i] = do_ == null ? -Infinity : do_;
    bieg[i] = nr;
    ostatni = do_;
  });
  const ile = nr + 1, sceny = Array.from({ length: ile }, () => []);
  for (let i = 0; i < n; i++) sceny[bieg[i]].push(i);
  const pierwszy = Math.min(...hi.filter(Number.isFinite), Infinity) - 0.5;                                     // rano w dniu pierwszej sceny z datą

  // strzałki, które przesuwają front, i miejsca wydarzeń (do podziału na rejony)
  const strzalki = [], miejsca = Array.from({ length: ile }, () => []);
  kroki.forEach((lista, i) => {
    for (const { k, o, pkt, rok } of lista) {
      if (!o) continue;
      const z = czytajDate(typeof k.data === 'string' ? k.data : null, rok) ?? (k.odcinek ? czytajDate(k.kalendarz, rok) : null) ?? czytajDate(o.data, rok);
      const wScenie = Number.isFinite(hi[i]) ? hi[i] : null;
      let a = z ? z.od - d0 : wScenie, b = z ? z.do - d0 : wScenie;
      if (a == null) continue;
      if (typeof k.front === 'string' && wScenie != null) b = Math.max(a, Math.min(b, wScenie));                 // data frontu podana ręcznie
      else if (typeof k.data !== 'string' && wScenie != null && Number.isFinite(lo[i]) && k.odcinek && wScenie > lo[i]) { a = Math.max(a, Math.min(lo[i], b)); b = Math.max(a, Math.min(b, wScenie + 3)); }
      if (o.typ === 'znacznik' && Number.isFinite(o.lat)) miejsca[bieg[i]].push({ lat: o.lat, lng: o.lng, a, b, kara: 35 });
      if (o.typ === 'znacznik' && typeof k.przesuwaFront === 'string' && Number.isFinite(o.lat)) {              // zajęcie miasta, do którego nie prowadzi strzałka
        const R = Number(k.szerokoscFrontu) || 20, mD = R / (KM * Math.cos(o.lat * RAD)), miejsce = [[o.lat, o.lng], [o.lat, o.lng]];
        strzalki.push({ wRamce: (y, x) => Math.abs(y - o.lat) <= R / KM && Math.abs(x - o.lng) <= mD, i, nr: k.nr, id: k.id, nazwa: o.nazwa, pkt: miejsce, a, b, t: trasaKm(miejsce), R, punkt: true,
          strona: k.przesuwaFront.split(',').map(x => x.trim()), od: 0, do: 1, kratki: 0 });
        continue;
      }
      if (o.typ !== 'ruch' || (pkt?.length ?? 0) < 2 || !ruszaFront(o, k)) continue;
      const rodzaj = k.rodzajRuchu ?? o.rodzajRuchu ?? '';
      const t = trasaKm(pkt), duza = (Number(o.grubosc) || 4) >= 6 || ['wielkie-natarcie', 'inwazja-pelnoskalowa'].includes(k.rodzajRuchu ?? o.rodzajRuchu);
      const R = Number(k.szerokoscFrontu) || Math.max(22, Math.min(/desant/.test(rodzaj) && dane.siatka?.dx < 0.3 ? 70 : 140, t.razem * (duza ? 0.32 : 0.24)));
      if (b - a < 1 && !/desant/.test(rodzaj) && typeof k.front !== 'string') b = a + Math.min(25, t.razem / 18);   // „13 lipca” to tylko początek: marsz trwa dalej
      const s_ = pkt.map(p => p[0]), d_ = pkt.map(p => p[1]), mS = R / KM, mD = R / (KM * Math.cos(Math.max(...s_.map(Math.abs)) * RAD));
      const wRamce = (y, x) => y >= Math.min(...s_) - mS && y <= Math.max(...s_) + mS && x >= Math.min(...d_) - mD && x <= Math.max(...d_) + mD;
      strzalki.push({ oboz: oboz(o.kolor), wRamce, i, nr: k.nr, id: k.id, nazwa: o.nazwa, pkt, a, b, t, R, odwrot: /^odwrot/.test(rodzaj), kociol: rodzaj === 'okrazenie', strona: typeof k.przesuwaFront === 'string' ? k.przesuwaFront.split(',').map(x => x.trim()) : null, od: Number(k.przesuwaOd) || 0, do: Number(k.przesuwaDo) || 1, kratki: 0 });
      const kroki_ = Math.max(4, Math.ceil(t.razem / 40));
      for (let q = 0; q <= kroki_; q++) {
        const c = q / kroki_ * (pkt.length - 1), j = Math.min(pkt.length - 2, Math.floor(c)), u = c - j;
        miejsca[bieg[i]].push({ lat: pkt[j][0] + (pkt[j + 1][0] - pkt[j][0]) * u, lng: pkt[j][1] + (pkt[j + 1][1] - pkt[j][1]) * u, a, b, kara: 0 });
      }
    }
  });
  const starty = sceny.map(l => Math.min(...l.map(i => lo[i]).filter(Number.isFinite), Infinity)), konce = sceny.map(l => Math.max(...l.map(i => hi[i])));
  for (const s of strzalki) konce[bieg[s.i]] = Math.max(konce[bieg[s.i]], s.b);

  const najdalej = Math.max(...konce) + DODATEK, spoznienie = dane.spoznienie ?? 0;                           // o tyle dni linia z map może być późniejsza niż koniec opowieści o rejonie
  const poczatki = new Array(n).fill(null);                                                                   // pierwszy dzień strzałek sceny
  for (const s of strzalki) poczatki[s.i] = Math.min(poczatki[s.i] ?? Infinity, s.a);

  /** Pierwsza scena biegu r (nie wcześniej niż τ „po”), w której data dochodzi do dnia D. */
  function scenaDnia(r, D, po) {
    for (const i of sceny[r]) {
      if (i + 1 <= po || hi[i] + DODATEK < D) continue;
      const u = hi[i] > lo[i] ? Math.min(1, Math.max(0, (D - lo[i]) / (hi[i] + DODATEK - lo[i]))) : 0.4;
      if (poczatki[i] == null) return i + 0.02 + 0.94 * u;
      return D < poczatki[i] ? i + 0.002 + 0.024 * u : i + OD_GROTU + 0.9 * u;                                 // wcześniejsze dni – zanim ruszy strzałka
    }
    return null;
  }

  const daneStron = [];
  const strony = dane.strony.map(st => {
    const { nx, ny, lat1, lon0, dy, dx } = st.siatka, N = nx * ny;
    // zdarzenia kratki w kolejności: zajęcie, utrata, następne zajęcie…
    const okresy = [st, ...st.dalsze], pola = okresy.flatMap(o => [o.T, o.U]), tau = pola.map(p => p && new Float32Array(N).fill(NIGDY));
    // „nigdy” to w pliku jedna duża liczba wpisana w wielu kratkach (np. 900) – nie jest datą
    const nigdy = pola.map(p => {
      if (!p) return Infinity;
      let m = -Infinity, ileM = 0;
      for (const D of p) if (D > m + 0.01) { m = D; ileM = 1; } else if (D > m - 0.01) ileM++;
      return ileM > N * 0.004 ? m - 0.5 : Infinity;
    });
    const wazne = (D, e) => D > -5000 && D < nigdy[e];
    daneStron.push({ pola, wazne });

    // 1. rejony: który bieg opowiada o tej kratce w tym dniu (w blokach 4 × 4 kratki – wystarczy do podziału)
    const BL = 4, bx = Math.ceil(nx / BL), bieGi = new Map();
    const biegKratki = (e, i, j, D) => {
      if (ile === 1) return 0;
      const D4 = Math.round(D / 4), kl = ((e * 4096 + D4 + 2048) * bx * 1000) + Math.floor(j / BL) * bx + Math.floor(i / BL);
      let r = bieGi.get(kl);
      if (r !== undefined) return r;
      const lat = lat1 - (Math.floor(j / BL) + 0.5) * BL * dy, lng = lon0 + (Math.floor(i / BL) + 0.5) * BL * dx, kx = KM * Math.cos(lat * RAD);
      let naj = Infinity;
      r = -1;
      for (let b = 0; b < ile; b++) {
        if (konce[b] + DODATEK < D && (D - konce[b] > spoznienie || D > najdalej)) continue;                    // ten kawałek opowieści do tego dnia nie dochodzi
        let m = 4000 + Math.max(0, Math.min(5000, starty[b]) - D);
        const zaDzien = konce[b] + DODATEK < D ? 1 : 7;                                                        // km za każdy dzień różnicy
        for (const p of miejsca[b]) {
          const dni_ = D < p.a ? p.a - D : D > p.b ? D - p.b : 0, w = Math.hypot((p.lat - lat) * KM, (p.lng - lng) * kx) + zaDzien * dni_ + p.kara;
          if (w < m) m = w;
        }
        if (m + 25 < naj) { naj = m; r = b; }                                                                  // przy podobnej odległości – wcześniejsza opowieść
      }
      bieGi.set(kl, r);
      return r;
    };

    // 2. strzałki: kratki blisko trasy, zajęte (albo stracone) w jej dniach
    const kosztNaj = pola.map(p => p && new Float32Array(N).fill(Infinity)), tauStrz = pola.map(p => p && new Float32Array(N)), czyja = pola.map(p => p && new Int16Array(N).fill(-1));
    strzalki.forEach((s, ns) => {
      if (s.strona) return;                                                                                     // zajmuje teren na pewno (niżej)
      const swoja = s.oboz && oboz(st.kolor) ? s.oboz === oboz(st.kolor) : null, zmiana = swoja == null ? null : swoja === s.odwrot ? 1 : 0;   // 0 – strona zajmuje, 1 – traci
      const span = s.b - s.a, przed = 2 + 0.15 * span, po = 3 + 0.25 * span, luz = dx >= 0.3 ? 60 : dx >= 0.1 ? 14 : 5, R = s.R, sz = s.pkt.map(p => p[0]), dl = s.pkt.map(p => p[1]);
      const latS = Math.min(...sz) - R / KM, latN = Math.max(...sz) + R / KM, kx = KM * Math.cos(Math.max(Math.abs(latS), Math.abs(latN)) * RAD);
      const i0 = Math.max(0, Math.floor((Math.min(...dl) - R / kx - lon0) / dx)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...dl) + R / kx - lon0) / dx));
      const j0 = Math.max(0, Math.floor((lat1 - latN) / dy)), j1 = Math.min(ny - 1, Math.ceil((lat1 - latS) / dy)), blisko = [];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = s.t.blisko(lat1 - j * dy, lon0 + i * dx); if (q.d <= R) blisko.push([j * nx + i, q.d / R, q.f, i, j]); }
      pola.forEach((p, e) => {
        if (!p || (zmiana != null && e % 2 !== zmiana)) return;
        // kierunek: front musi iść w tę samą stronę co strzałka (kontratak, który się nie udał, nie zajmuje ziemi)
        let m = 0, sf = 0, sD = 0, sff = 0, sDD = 0, sfD = 0;
        const lista = [];
        let blizej = 0;
        for (const [c, d, f, i, j] of blisko) {
          const D = p[c];
          if (!wazne(D, e) || D <= pierwszy) continue;
          const wOknie = D >= s.a - przed && D <= s.b + po;
          if (!wOknie && !(d < 0.5 && D >= s.a - Math.max(6, luz) && D <= s.b + Math.max(dx < 0.1 ? 4 : 10, 0.8 * span, luz))) continue;   // sama trasa: strzałka prowadzi, choć linia z map jest wcześniejsza albo spóźniona
          if (f < 0.04 && D <= s.a + luz / 4 && !(s.t.razem < 60)) { const w = scenaDnia(bieg[s.i], D, PRZED); if (w != null && w < s.i) continue; }   // podstawa wyjściowa: zajęta przed tym ruchem
          lista.push([c, d, f, D, i, j]);
          if (d < 0.5) blizej++;
          if (d < 0.5 && wOknie) { m++; sf += f; sD += D; sff += f * f; sDD += D * D; sfD += f * D; }
        }
        if (blizej < (dx < 0.3 ? 3 : 1) || lista.length < (dx < 0.3 ? 4 : 1)) return;
        const vf = sff / m - (sf / m) ** 2, vD = sDD / m - (sD / m) ** 2, kor = vf > 1e-6 && vD > 0.4 ? (sfD / m - sf * sD / m / m) / Math.sqrt(vf * vD) : 0;
        const spadek = vf > 1e-6 ? (sfD / m - sf * sD / m / m) / vf : 0;                                      // o ile dni linia cofa się na całej trasie
        if (zmiana == null && kor < -0.25 && spadek < -Math.max(3, 0.3 * span) && !s.odwrot) { s.przeciw = Math.max(s.przeciw ?? 0, m); return; }
        for (const [c, d, f, D, i, j] of lista) {
          if (d > 0.4 && ile > 1 && biegKratki(e, i, j, D) !== bieg[s.i]) continue;                             // brzeg pasa należy do innego rejonu
          const oczekiwany = s.a + f * span, koszt = d * R / 50 + Math.min(2, Math.abs(D - oczekiwany) / (span * 0.6 + 4 + luz / 4)) + s.i * 1e-4 + (s.odwrot ? 0.35 : 0) + (f < 0.04 ? 0.8 : 0);
          if (koszt >= kosztNaj[e][c]) continue;
          kosztNaj[e][c] = koszt;
          tauStrz[e][c] = s.i + OD_GROTU + (DO_GROTU - OD_GROTU) * Math.min(1, 0.03 + 0.85 * f + 0.12 * d * d);      // przy grocie front jest wąskim klinem
          czyja[e][c] = ns;
        }
      });
    });

    // 3. czas scen każdej kratki, zdarzenie po zdarzeniu
    for (let j = 0, c = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++, c++) {
        let po = PRZED;
        for (let e = 0; e < pola.length; e++) {
          if (!pola[e]) { if (e % 2) break; continue; }
          const D = pola[e][c];
          if (D <= pierwszy) { tau[e][c] = po; continue; }                                                        // stan z początku kroniki
          if (!wazne(D, e)) {
            if (e % 2 || !pola.some((p, q) => q > e && q % 2 === 0 && p && (p[c] <= pierwszy || wazne(p[c], q)))) break;  // dalszych zmian już nie ma
            tau[e][c] = po;                                                                                      // pusty okres: strona zajmie tę ziemię dopiero w następnym
            if (tau[++e]) tau[e][c] = po;
            continue;
          }
          let t = null;
          if (czyja[e][c] >= 0 && tauStrz[e][c] > po) { t = tauStrz[e][c]; strzalki[czyja[e][c]].kratki++; } else {
            const r0 = biegKratki(e, i, j, D);
            if (r0 >= 0 && konce[r0] + DODATEK < D && sceny[r0].at(-1) + 0.9 > po) t = sceny[r0].at(-1) + 0.9;         // skraj rejonu: razem z końcem opowieści o nim
            if (r0 >= 0) for (let r = r0; r < ile && t == null; r++) t = scenaDnia(r, D, po);
          }
          if (t == null) break;
          po = tau[e][c] = Math.max(t, po + 0.001);
        }
      }
    }
    // 4. "przesuwaFront": "japonia" – strzałka zajmuje teren dla tej strony, "-japonia" – strona go traci, "-zsrr,niemcy" – jedno i drugie (gdy linia z map tego nie ma)
    strzalki.forEach(s => {
      const strata = s.strona?.includes('-' + st.id) ? 1 : 0, para = s.strona?.length > 1;                      // para: ziemia przechodzi od jednej strony do drugiej
      if (!strata && (para || !s.strona?.includes(st.id))) return;
      for (let j = 0, c = 0; j < ny; j++) {
        const lat = lat1 - j * dy;
        for (let i = 0; i < nx; i++, c++) {
          if (!s.wRamce(lat, lon0 + i * dx)) continue;
          const q = s.t.blisko(lat, lon0 + i * dx), d = q.d / s.R;
          if (d > 1 || q.f < s.od || q.f > s.do) continue;
          const t = s.i + OD_GROTU + (DO_GROTU - OD_GROTU) * Math.min(1, 0.03 + 0.85 * q.f + 0.12 * d * d);
          let ma = 0;                                                                                          // numer zdarzenia, które trzeba przesunąć na tę strzałkę
          while (ma < tau.length && tau[ma] && tau[ma][c] <= t) ma++;
          if (para && ma % 2 !== strata) continue;
          if (ma % 2 !== strata) ma--;                                                                         // stan już taki jest: zmiana ma nastąpić dopiero teraz
          if (ma === tau.length) { tau.push(new Float32Array(N).fill(NIGDY), null); okresy.push({}); }
          if (strata && ma > 0 && !tau[ma]) tau[ma] = new Float32Array(N).fill(NIGDY);                         // ta strona w danych nigdy nic nie traci
          if (ma < 0 || !tau[ma]) continue;
          tau[ma][c] = t;
          for (let e = ma - 1; e >= 0; e--) if (tau[e][c] > t) tau[e][c] = t;
          s.kratki++;
          if (para) (s.oddane ??= []).push([lat, lon0 + i * dx, t]);
          if (!strata) (s.zajete ??= []).push([lat, lon0 + i * dx, t]);
        }
      }
    });
    // 5. resztki (ale nie oblężone twierdze): gdy strzałka przejdzie, a obok zostanie oderwany skrawek, który i tak zmienia właściciela w tych dniach, idzie z nią
    const stan = (c, t) => { let e = 0; while (e < tau.length && tau[e] && tau[e][c] <= t) e++; return e; };
    const wScenach = new Map();
    for (const s of strzalki) if (s.kratki && !s.kociol) (wScenach.get(s.i) ?? wScenach.set(s.i, []).get(s.i)).push(s);
    for (const [i, lista] of wScenach) domknij(i, lista);
    function domknij(i, lista) {
      const R = Math.max(...lista.map(s => s.R)), b = Math.max(...lista.map(s => dx < 0.1 ? s.b + 4 : s.b + Math.max(dx < 0.3 ? 14 : 25, s.b - s.a))), kd = KM * dy;
      const sz = lista.flatMap(s => s.pkt.map(p => p[0])), dl = lista.flatMap(s => s.pkt.map(p => p[1]));
      const kx = KM * Math.cos(Math.max(...sz.map(Math.abs)) * RAD), z = 3 * R + 60;
      const i0 = Math.max(0, Math.floor((Math.min(...dl) - z / kx - lon0) / dx)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...dl) + z / kx - lon0) / dx));
      const j0 = Math.max(0, Math.floor((lat1 - Math.max(...sz) - z / KM) / dy)), j1 = Math.min(ny - 1, Math.ceil((lat1 - Math.min(...sz) + z / KM) / dy));
      if (i1 < i0 || j1 < j0) return;                                                                          // strzałka poza siatką tej strony
      const w = i1 - i0 + 1, h = j1 - j0 + 1, ma = new Uint8Array(w * h), bylo = new Uint8Array(w * h), byl = new Uint8Array(w * h);
      for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) { const c = (j + j0) * nx + k + i0; ma[j * w + k] = stan(c, i + 0.999); bylo[j * w + k] = stan(c, i) % 2; }
      const najwiecej = Math.max(12, 5 * R * R / (kd * dx * kx));
      for (let p0 = 0; p0 < ma.length; p0++) {
        if (byl[p0]) continue;
        const v = ma[p0] % 2, kawalek = [p0];
        let brzeg = false, granica = 0;                                                                        // granica: sąsiedzi, którzy zmienili właściciela w tej scenie
        byl[p0] = 1;
        for (let q = 0; q < kawalek.length; q++) {
          const c = kawalek[q], x = c % w, y = (c - x) / w;
          if (!x || !y || x === w - 1 || y === h - 1) brzeg = true;
          for (const [nx_, ny_] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
            if (nx_ < 0 || ny_ < 0 || nx_ >= w || ny_ >= h) continue;
            const g = ny_ * w + nx_;
            if (ma[g] % 2 !== v) { if (bylo[g] === v) granica++; } else if (!byl[g]) { byl[g] = 1; kawalek.push(g); }
          }
        }
        if (brzeg || !granica || kawalek.length > najwiecej) continue;
        for (const g of kawalek) {
          const c = (Math.floor(g / w) + j0) * nx + (g % w) + i0, e = ma[g];
          if (!tau[e] || !pola[e] || !(pola[e][c] <= b) || !wazne(pola[e][c], e)) continue;
          if (czyja[e][c] >= 0 && strzalki[czyja[e][c]].i > i) continue;                                       // to ziemia innej, późniejszej strzałki
          tau[e][c] = i + DO_GROTU;
        }
      }
    }
    return { ...st, T: tau[0], U: tau[1], dalsze: okresy.slice(1).map((o, q) => ({ T: tau[2 + 2 * q], U: tau[3 + 2 * q] })) };
  });
  // ziemia oddana drugiej stronie ("-zsrr,niemcy")
  for (const s of strzalki) {
    const st = s.oddane && strony.find(x => s.strona.includes(x.id)), g = st?.siatka;
    for (const [lat, lng, t] of st ? s.oddane : []) {
      const i = Math.round((lng - g.lon0) / g.dx), j = Math.round(lat1Kratki(g, lat)), c = j * g.nx + i;
      if (i >= 0 && j >= 0 && i < g.nx && j < g.ny && st.T[c] > t) st.T[c] = t;
    }
    delete s.oddane;
  }
  // ziemię zajętą „na pewno” (4) może później przejąć inna strona – wtedy pierwsza ją traci
  for (const s of strzalki) {
    const st = s.zajete && strony.find(x => s.strona.includes(x.id)), g = st?.siatka;
    for (const [lat, lng, t] of st ? s.zajete : []) {
      const c = Math.round((lat1Kratki(g, lat))) * g.nx + Math.round((lng - g.lon0) / g.dx);
      for (const in_ of strony) {
        if (in_ === st) continue;
        const q = in_.siatka, i = Math.round((lng - q.lon0) / q.dx), j = Math.round(lat1Kratki(q, lat));
        if (i < 0 || j < 0 || i >= q.nx || j >= q.ny) continue;
        for (const o of [in_, ...in_.dalsze]) {
          const T = o.T[j * q.nx + i];
          if (T <= t || T >= NIGDY) continue;
          st.U ??= new Float32Array(g.nx * g.ny).fill(NIGDY);
          if (st.T[c] === t || Math.abs(st.T[c] - t) < 1e-4) st.U[c] = Math.min(st.U[c], T);
          break;
        }
      }
    }
    delete s.zajete;
  }
  if (porzadki) {
    const wydarzenia = kroki.map(l => l.filter(x => x.o?.typ === 'znacznik' && Number.isFinite(x.o.lat)).map(x => ({ lat: x.o.lat, lng: x.o.lng })));
    const pierwsza = Math.max(0, dni.findIndex(s => s?.widac && s.do != null));
    strony.forEach((strona, q) => porzadkujFront({ strona, ...daneStron[q], strzalki, wydarzenia, hi, bieg, pierwsza, NIGDY, OD_GROTU }));
  }
  return { strony, strzalki, bieg };
}

/** Dzień (od dzien0), w którym strona miała w danych tyle ziemi, ile ma teraz w kronice – do licznika ludności. */
export function dzienRowny(surowa, wPlanie, tau, blisko) {
  const { nx, ny, lat1, dy } = surowa.siatka;
  if (!surowa.powierzchnie) {                                                                                  // powierzchnia w kolejnych dniach (raz na stronę)
    const p = surowa.powierzchnie = new Float64Array(400);
    for (let j = 0, c = 0; j < ny; j++) {
      const waga = Math.cos((lat1 - j * dy) * RAD);
      for (let i = 0; i < nx; i++, c++) for (const o of [surowa, ...surowa.dalsze]) {
        const a = Math.max(0, Math.ceil(o.T[c])), b = o.U ? Math.max(0, Math.ceil(o.U[c])) : 400;
        if (a < 400 && b > a) { p[a] += waga; if (b < 400) p[b] -= waga; }
      }
    }
    for (let d = 1; d < 400; d++) p[d] += p[d - 1];
  }
  let teraz = 0;
  for (let j = 0, c = 0; j < ny; j++) {
    const waga = Math.cos((lat1 - j * dy) * RAD);
    let w = 0;
    for (let i = 0; i < nx; i++, c++) if (tau >= wPlanie.T[c] && !(wPlanie.U && tau >= wPlanie.U[c])) w++;
    teraz += w * waga;
  }
  const p = surowa.powierzchnie, zapas = Math.max(...p) * 0.004;
  let naj = 0, roznica = Infinity;
  for (let d = 0; d < 400; d++) { const r = Math.max(0, Math.abs(p[d] - teraz) - zapas) + Math.abs(d - blisko) * 1e-3; if (r < roznica) { roznica = r; naj = d; } }
  return naj;
}

const lat1Kratki = (g, lat) => (g.lat1 - lat) / g.dy;

/** Kto trzyma miejsce w chwili τ: numer strony albo -1 (do zakładów na mapie i sprawdzania). */
export function stronaMiejsca(strony, lat, lng, t) {
  return strony.findIndex(s => {
    const g = s.siatka, i = Math.round((lng - g.lon0) / g.dx), j = Math.round((g.lat1 - lat) / g.dy), c = j * g.nx + i;
    if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return false;
    return [s, ...s.dalsze].some(o => t >= o.T[c] && !(o.U && t >= o.U[c]));
  });
}
