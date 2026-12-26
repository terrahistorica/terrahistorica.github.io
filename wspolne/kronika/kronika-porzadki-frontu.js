// Porządki w planie frontu (kronika-plan-frontu.js): usuwa fałszywe „puste kółka” i oderwane wyspy.
//
// Plan dzieli front na rejony i strzałki, więc pojedyncze kratki trafiały czasem do sceny z zupełnie innego rozdziału: zostawała dziura za
// frontem (jakby stały tam okrążone wojska) albo kawałek zajętej ziemi daleko przed nim. Dla stanu z końca każdej sceny:
//   1. wyspa, która pojawia się bez strzałki i bez wydarzenia w pobliżu, czeka, aż dojdzie do niej front; tak samo ziemia odzyskana
//      w środku zajętego terenu,
//   2. dziura albo odcięty skrawek znika, gdy według map ten teren był już zajęty (stracony) w dniu tej sceny,
//   3. okruch wielkości kilku kratek (na dokładnych mapach także mała dziura), przy którym nic się w kronice nie dzieje, znika zawsze.
// Prawdziwe kotły i oblężone miasta zostają: ich ziemia ma w danych późniejszy dzień zajęcia niż dzień sceny. Kocioł, którego koniec
// nie ma własnej sceny, znika razem z końcem swojego kawałka opowieści.

const KM = 111.2, RAD = Math.PI / 180;
const OKRUCH = 12, OKRUCH_KM2 = 350;     // największy okruch: liczba kratek i powierzchnia
const DZIURA_KM2 = 700;                   // na dokładnych mapach: największa dziura bez wydarzenia w pobliżu
const PO_KOTLE = 15;                      // tyle dni po ostatniej dacie kawałka opowieści może jeszcze trwać kocioł, żeby zniknął razem z nim

/**
 * strona – { siatka, T, U, dalsze } w czasie scen (zmieniana w miejscu); pola – te same zdarzenia w dniach; wazne(D, e) – czy to data;
 * strzalki – z planu; wydarzenia[i] – [{ lat, lng }] sceny i; hi[i] – dzień końca sceny; bieg[i] – numer kawałka opowieści; pierwsza – pierwsza scena z frontem
 */
export function porzadkujFront({ strona, pola, wazne, strzalki, wydarzenia, hi, bieg, pierwsza, NIGDY, OD_GROTU }) {
  const { nx, ny, lat1, lon0, dy, dx } = strona.siatka, N = nx * ny, n = hi.length;
  const tau = [strona, ...strona.dalsze].flatMap(o => [o.T, o.U]);
  const nr = new Uint8Array(N), przedtem = new Uint8Array(N);                   // ile zdarzeń kratki już było (nieparzyste = zajęta)
  const odKiedy = new Float32Array(N).fill(-1e9), ktoryBieg = new Int16Array(N).fill(-1);      // zamknięte kratki: najpóźniejszy dzień i bieg od chwili zamknięcia
  const etykieta = new Int32Array(N).fill(-1), czas = new Float32Array(N), nastepne = new Float32Array(N);     // nastepne – kiedy kratka zmieni się najbliższym razem
  const nastepny = c => { nastepne[c] = tau[nr[c]] ? tau[nr[c]][c] : Infinity; };
  for (let c = 0; c < N; c++) nastepny(c);
  const policz = (c, t) => { let e = nr[c]; while (e < tau.length && tau[e] && tau[e][c] <= t) e++; return e; };

  /**
   * Spójne kawałki: zajęte łączą się bokami, wolne także rogami (tak samo rysuje je linia frontu). Liczone odcinkami wierszy, żeby start
   * kroniki nie czekał. Zwraca tylko drobne: wolny kawałek zamknięty ze wszystkich stron i każdy zajęty poza największym.
   */
  function kawalki() {
    const rz = [], od = [], do_ = [], v = [], rodzic = [];                       // odcinki: wiersz, początek, koniec, stan, grupa
    const korzen = a => { while (rodzic[a] !== a) a = rodzic[a] = rodzic[rodzic[a]]; return a; };
    let p0 = 0, p1 = 0;                                                         // odcinki poprzedniego wiersza
    for (let y = 0; y < ny; y++) {
      const w = y * nx, start = rz.length;
      let q = p0;
      for (let x = 0; x < nx;) {
        const st = nr[w + x] & 1, x0 = x;
        while (x < nx && (nr[w + x] & 1) === st) x++;
        const id = rz.length, luz = st ? 0 : 1;
        rz.push(y); od.push(x0); do_.push(x - 1); v.push(st); rodzic.push(id);
        while (q < p1 && do_[q] < x0 - 1) q++;
        for (let g = q; g < p1 && od[g] <= x - 1 + luz; g++) {
          if (v[g] !== st || do_[g] < x0 - luz) continue;
          const a = korzen(g), b = korzen(id);
          if (a !== b) rodzic[Math.max(a, b)] = Math.min(a, b);
        }
      }
      p0 = start;
      p1 = rz.length;
    }
    const grupy = new Map();
    for (let k = 0; k < rz.length; k++) {
      const r = korzen(k);
      let g = grupy.get(r);
      if (!g) grupy.set(r, g = { v: v[k], ile: 0, brzeg: false, odcinki: [] });
      g.ile += do_[k] - od[k] + 1;
      if (!rz[k] || rz[k] === ny - 1 || !od[k] || do_[k] === nx - 1) g.brzeg = true;
      g.odcinki.push(k);
    }
    let glowny = null;
    for (const g of grupy.values()) if (g.v && (!glowny || g.ile > glowny.ile)) glowny = g;
    etykieta.fill(-1);
    const wynik = [];
    for (const g of grupy.values()) {
      if (g.v ? g === glowny : g.brzeg) continue;
      const kratki = [];
      for (const k of g.odcinki) for (let x = od[k]; x <= do_[k]; x++) { const c = rz[k] * nx + x; kratki.push(c); etykieta[c] = wynik.length; }
      wynik.push({ v: g.v, kratki });
    }
    return wynik;
  }

  /** Dla kratek kawałka: czas z najbliższej kratki za jego brzegiem (ktore = 0 – kiedy sąsiad zmienił się ostatnio, 1 – kiedy zmieni się następnym razem). */
  function odSasiadow(kratki, ktore) {
    const moj = etykieta[kratki[0]], fala = [];
    const byl = new Set();
    for (const c of kratki) {
      const x = c % nx, y = (c - x) / nx;
      let naj = null;
      for (const [g, jest] of [[c - 1, x], [c + 1, x < nx - 1], [c - nx, y], [c + nx, y < ny - 1]]) {
        if (!jest || etykieta[g] === moj) continue;
        const e = nr[g] - 1 + ktore, t = e >= 0 && tau[e] ? tau[e][g] : ktore ? NIGDY : -1;
        if (naj == null || (ktore ? t < naj : t > naj)) naj = t;
      }
      if (naj != null) { czas[c] = naj; byl.add(c); fala.push(c); }
    }
    const brzeg = fala.map(c => czas[c]).sort((a, b) => a - b);
    for (let q = 0; q < fala.length; q++) {
      const c = fala[q], x = c % nx, y = (c - x) / nx;
      for (const [g, jest] of [[c - 1, x], [c + 1, x < nx - 1], [c - nx, y], [c + nx, y < ny - 1]]) {
        if (jest && etykieta[g] === moj && !byl.has(g)) { byl.add(g); czas[g] = czas[c]; fala.push(g); }
      }
    }
    return brzeg[brzeg.length >> 1] ?? (ktore ? NIGDY : -1);                    // typowy czas za brzegiem
  }

  /** Czy w scenie i coś się dzieje przy tym kawałku. */
  function maPowod(i, kratki) {
    const st = strzalki.filter(s => s.i === i), promien = Math.max(90, 3 * dy * KM), krok = Math.max(1, kratki.length >> 8);
    for (let q = 0; q < kratki.length; q += krok) {
      const c = kratki[q], x = c % nx, lat = lat1 - (c - x) / nx * dy, lng = lon0 + x * dx;
      if (st.some(s => s.t.blisko(lat, lng).d <= s.R * 1.15)) return true;
      if (wydarzenia[i].some(p => Math.hypot(p.lat - lat, (p.lng - lng) * Math.cos(lat * RAD)) * KM <= promien)) return true;
    }
    return false;
  }

  /** Czy kronika opowiadała już (albo zaraz opowie) o miejscu tuż obok kawałka. */
  function znane(i, kratki) {
    const c = kratki[kratki.length >> 1], lat = lat1 - Math.floor(c / nx) * dy, lng = lon0 + (c % nx) * dx;
    return wydarzenia.some((l, s) => s <= i + 2 && l.some(p => Math.hypot(p.lat - lat, (p.lng - lng) * Math.cos(lat * RAD)) * KM <= 35));
  }

  let zmian = 0, byleZamkniete = new Set();
  for (let i = 0; i < n; i++) {
    const t = i + 0.9995;
    let ruch = false;
    przedtem.set(nr);
    for (let c = 0; c < N; c++) if (nastepne[c] <= t) { nr[c] = policz(c, t); nastepny(c); ruch = true; }
    if (i < pierwsza || (!ruch && i && hi[i] === hi[i - 1] && bieg[i] === bieg[i - 1])) continue;

    // 1. wyspy bez powodu czekają na front
    let drobne = kawalki(), poprawione = false;
    if (i > pierwsza && dx < 0.3) {
      for (const k of drobne) {
        if (k.kratki.some(c => (przedtem[c] & 1) === k.v || nr[c] !== przedtem[c] + 1) || (k.v && maPowod(i, k.kratki))) continue;
        if (odSasiadow(k.kratki, 1) >= NIGDY) continue;                         // otoczenie nigdy się nie zmieni: to naprawdę osobne miejsce
        for (const c of k.kratki) {
          const e = nr[c] - 1, nowy = Math.max(czas[c], i + 1.0005);
          tau[e][c] = nowy;
          if (tau[e + 1] && tau[e + 1][c] < nowy) tau[e + 1][c] = nowy;
          nr[c] = przedtem[c];
          nastepny(c);
          zmian++;
        }
        poprawione = true;
      }
      if (poprawione) drobne = kawalki();
    }

    // 2. dziury i odcięte skrawki, które według map już zmieniły właściciela
    const zamkniete = new Set();
    for (const k of drobne) {
      const usun = [], pole = k.kratki.length * dx * dy * KM * KM * Math.cos((lat1 - Math.floor(k.kratki[0] / nx) * dy) * RAD);
      const maly = (k.kratki.length <= OKRUCH && pole <= OKRUCH_KM2) || (!k.v && dx < 0.1 && pole <= DZIURA_KM2);
      const okruch = dx < 0.3 && maly && i > pierwsza && !znane(i, k.kratki);
      for (const c of k.kratki) {
        zamkniete.add(c);
        if (ktoryBieg[c] < 0) { ktoryBieg[c] = bieg[i]; odKiedy[c] = -1e9; }
        if (hi[i] > odKiedy[c]) odKiedy[c] = hi[i];
        const e = nr[c], D = pola[e]?.[c];
        if (okruch && tau[e]) { usun.push(c); continue; }
        if (D === undefined || !tau[e] || !wazne(D, e)) continue;
        if (D <= odKiedy[c] + 0.5 + (ktoryBieg[c] !== bieg[i] ? PO_KOTLE : 0)) usun.push(c);
      }
      if (!usun.length) continue;
      odSasiadow(k.kratki, 0);
      for (const c of usun) {
        const e = nr[c], po = e ? tau[e - 1][c] + 0.001 : 0;
        tau[e][c] = Math.max(po, i + OD_GROTU, Math.min(i + 0.99, czas[c]));
        nr[c] = policz(c, t);
        nastepny(c);
        zmian++;
      }
    }
    for (const c of byleZamkniete) if (!zamkniete.has(c)) ktoryBieg[c] = -1;
    byleZamkniete = zamkniete;
  }
  return zmian;
}
