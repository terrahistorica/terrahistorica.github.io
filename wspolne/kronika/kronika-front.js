// Front w kronice (etap 17): zajęta ziemia lekko zabarwiona i gruba linia frontu, która przesuwa się z datami scen.
//
//   "front": "1939" w kronice – dane z pliku front-1939.json (obok tego pliku); front widać przez całą kronikę
//   krok "front": false – od tej sceny front znika; true – wraca; "16 września 1939" – stan frontu z tego dnia w tej scenie
//
// Plik danych to siatka: dla każdej kratki dzień, w którym została zajęta (i ewentualnie utracona). Front w dniu t to brzeg
// obszaru „zajęte do t i jeszcze nieutracone”. Ziemia, która przechodziła z rąk do rąk, ma dalsze okresy: strony[].dalsze =
// [{ zajecie, utrata }]; bez „zajecie” – zajęta już przed dniem „dzien0”. Długie kampanie mają własną miarę dni (pole „miara”), a strona walcząca
// gdzie indziej – własną siatkę (strony[].siatka). Pusty „teren” = bez obcinania do kształtu krajów (zasięg na morzu). Linie z map źródłowych są przybliżone, a między ich datami – wyliczone,
// dlatego na ekranie zawsze stoi dopisek „linia przybliżona”. Źródła i licencje są w pliku danych i w napisach końcowych.
// W całej kronice front idzie według planu (kronika-plan-frontu.js): razem z grotami strzałek i osobno w każdym rejonie. Same daty
// (dniFrontu) działają w małych mapach „Tymczasem…” i w polu "front" kroku.

import { czytajDate, dzienTekst } from './kronika-czas.js';
import { utworzRenderer } from './kronika-kamera.js';
import { planFrontu, stronaMiejsca, dzienRowny, OD_GROTU, DO_GROTU } from './kronika-plan-frontu.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const PRZEJSCIE = 900;                    // ms na przejście do daty następnej sceny (jak kalendarz)
const TOLERANCJA = 10;                    // o tyle dni kalendarz może się cofnąć, a front jeszcze stoi w miejscu
export const NAZWA_FRONTU = /^[\w-]{1,40}$/;
/** Gotowe dane frontu (pliki front-<id>.json w tym folderze) – lista dla edytora. */
export const FRONTY = [
  { id: '1935', nazwa: 'Etiopia 1935–1936 i Hiszpania 1936–1939' }, { id: '1939', nazwa: 'Polska, wrzesień i październik 1939' },
  { id: '1940-polnoc', nazwa: 'Finlandia, Dania i Norwegia 1939–1940' }, { id: '1940', nazwa: 'Benelux i Francja 1940' },
  { id: '1941-balkany', nazwa: 'Grecja i Jugosławia 1940–1941' }, { id: '1941', nazwa: 'ZSRR, czerwiec–grudzień 1941' },
  { id: '1942', nazwa: 'Front wschodni 1942' }, { id: '1943', nazwa: 'Front wschodni 1943' }, { id: '1944-wschod', nazwa: 'Front wschodni 1944' },
  { id: 'wlochy', nazwa: 'Włochy 1943–1945' }, { id: '1944-zachod', nazwa: 'Front zachodni 1944' }, { id: '1945', nazwa: 'Niemcy 1945 (dwa fronty)' },
  { id: 'mandzuria', nazwa: 'Mandżuria 1931–1933' }, { id: 'chiny', nazwa: 'Chiny 1937–1945' }, { id: 'pacyfik', nazwa: 'Zasięg Japonii 1941–1945 (morze i ląd)' },
  { id: 'afryka-wschodnia', nazwa: 'Afryka Wschodnia 1940–1941 i Madagaskar 1942' }, { id: 'afryka-polnocna', nazwa: 'Afryka Północna 1940–1943' },
  { id: '1941-bliski-wschod', nazwa: 'Irak, Syria i Iran 1941' },
  { id: 'i-wojna-zachod', nazwa: 'Front zachodni 1914–1918' }, { id: 'i-wojna-wschod', nazwa: 'Front wschodni 1914–1918' },
  { id: 'i-wojna-wlochy', nazwa: 'Front włoski 1915–1918' }, { id: 'i-wojna-balkany', nazwa: 'Serbia, Czarnogóra i Macedonia 1914–1918' },
  { id: 'i-wojna-rumunia', nazwa: 'Rumunia 1916–1918' }, { id: 'i-wojna-bliski-wschod', nazwa: 'Imperium Osmańskie 1914–1918 (Kaukaz, Mezopotamia, Palestyna, Hidżaz)' },
  { id: 'polska-1919', nazwa: 'Polska i Rosja Radziecka 1919–1920' }, { id: 'rosja-1918', nazwa: 'Wojna domowa w Rosji 1918–1920 (biali)' },
  { id: 'chiny-1946', nazwa: 'Chiny 1945–1950 (komuniści)' }, { id: 'korea', nazwa: 'Korea 1950–1953' },
  { id: 'wietnam-1975', nazwa: 'Wietnam Południowy 1975' }, { id: 'izrael-1948', nazwa: 'Palestyna 1947–1949 (Izrael)' },
  { id: 'izrael-1956-1973', nazwa: 'Izrael i sąsiedzi 1956–1973' }, { id: 'irak-iran', nazwa: 'Irak i Iran 1980–1988' },
  { id: 'kuwejt-1990', nazwa: 'Kuwejt 1990–1991' }, { id: 'irak-2003', nazwa: 'Inwazja na Irak 2003' },
  { id: 'panstwo-islamskie', nazwa: 'Państwo Islamskie 2014–2019' }, { id: 'syria-2024', nazwa: 'Syria, listopad i grudzień 2024' }
];

const pliki = new Map();
/** Dane frontu (raz na stronę): { …, dzien0, strony: [{ …, T, U }] } – T i U to Float32Array (dni od dzien0). */
export function daneFrontu(nazwa) {
  if (!pliki.has(nazwa)) {
    const p = fetch(new URL(`front-${nazwa}.json`, import.meta.url)).then(o => (o.ok ? o.json() : Promise.reject(new Error(`front-${nazwa}.json: HTTP ${o.status}`)))).then(d => {
      const miara = d.miara ?? 200, przed = d.przed ?? 20;                                        // wartość = (dzień + przed) × miara
      const pole = b => {
        const s = atob(b), b8 = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) b8[i] = s.charCodeAt(i);
        const w = new Uint16Array(b8.buffer), T = new Float32Array(w.length);
        for (let i = 0; i < w.length; i++) T[i] = w[i] / miara - przed;
        return T;
      };
      const okres = (o, siatka) => ({ T: o.zajecie ? pole(o.zajecie) : new Float32Array(siatka.nx * siatka.ny).fill(-9999), U: o.utrata ? pole(o.utrata) : null });
      return { ...d, dzien0: czytajDate(d.dzien0).od, strony: d.strony.map(s => { const si = s.siatka ?? d.siatka; return { ...s, siatka: si, ...okres(s, si), dalsze: (s.dalsze ?? []).map(o => okres(o, si)), zajecie: null, utrata: null }; }) };
    });
    p.catch(() => pliki.delete(nazwa));
    pliki.set(nazwa, p);
  }
  return pliki.get(nazwa);
}

/** Brzeg obszaru zajętego w dniu t: pierścienie [[szer, dł]…] (maszerujące kwadraty; poza siatką nic nie jest zajęte). */
export function konturFrontu(siatka, T, U, t, dalsze = null) {
  const { nx, ny, lat1, lon0, dy, dx } = siatka;
  const w = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return -1;
    const p = j * nx + i, a = t - T[p];
    let v = U ? Math.min(a, U[p] - t) : a;
    if (dalsze) for (const o of dalsze) { const b = o.U ? Math.min(t - o.T[p], o.U[p] - t) : t - o.T[p]; if (b > v) v = b; }
    return v;
  };
  // krawędzie: pozioma (i,j)-(i+1,j) ma numer 2·p, pionowa (i,j)-(i,j+1) – 2·p+1; p liczone na siatce powiększonej o brzeg
  const NX = nx + 2, nast = new Map(), miejsce = new Map();
  const g = (i, j) => { const v = w(i, j); return v === 0 ? 1e-6 : v; };
  const punkt = (i, j, pion) => {
    const kl = ((j + 1) * NX + i + 1) * 2 + (pion ? 1 : 0);
    if (!miejsce.has(kl)) {
      const a = g(i, j), b = pion ? g(i, j + 1) : g(i + 1, j), u = Math.max(0.02, Math.min(0.98, a / (a - b)));
      miejsce.set(kl, [lat1 - (j + (pion ? u : 0)) * dy, lon0 + (i + (pion ? 0 : u)) * dx]);
    }
    return kl;
  };
  // górny wiersz i kolumna liczone raz – najczęstszy przypadek (cała kratka wewnątrz albo na zewnątrz) odpada od razu
  let gora = new Float32Array(NX + 1), dol = new Float32Array(NX + 1);
  const wiersz = (tab, j) => { for (let i = -1; i <= nx; i++) tab[i + 1] = g(i, j); };
  wiersz(gora, -1);
  for (let j = -1; j < ny; j++) {
    wiersz(dol, j + 1);
    for (let i = -1; i < nx; i++) {
      const a = gora[i + 1] > 0, b = gora[i + 2] > 0, c = dol[i + 2] > 0, d = dol[i + 1] > 0;      // rogi: NW, NE, SE, SW
      const k = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const N = () => punkt(i, j, false), S = () => punkt(i, j + 1, false), Z = () => punkt(i, j, true), W = () => punkt(i + 1, j, true);
      const l = (x, y) => nast.set(x, y);                                                         // zajęte zawsze po tej samej stronie
      switch (k) {
        case 8: l(N(), Z()); break;
        case 4: l(W(), N()); break;
        case 2: l(S(), W()); break;
        case 1: l(Z(), S()); break;
        case 12: l(W(), Z()); break;
        case 6: l(S(), N()); break;
        case 3: l(Z(), W()); break;
        case 9: l(N(), S()); break;
        case 7: l(Z(), N()); break;
        case 11: l(N(), W()); break;
        case 13: l(W(), S()); break;
        case 14: l(S(), Z()); break;
        case 10: l(N(), Z()); l(S(), W()); break;
        case 5: l(W(), N()); l(Z(), S()); break;
      }
    }
    [gora, dol] = [dol, gora];
  }
  const pierscienie = [];
  while (nast.size) {
    const [start] = nast.keys(), p = [];
    for (let k = start; nast.has(k);) { p.push(miejsce.get(k)); const n = nast.get(k); nast.delete(k); k = n; }
    if (p.length > 7) pierscienie.push(p);                                                        // pojedyncze kratki to szum
  }
  return pierscienie;
}

/** Brzeg ziemi zajętej w chwili tau planu (kronika-plan-frontu.js) – lekko wygładzony, bo sąsiednie kratki mogą należeć do różnych scen. */
export function konturPlanu(s, tau) {
  const { nx, ny } = s.siatka, N = nx * ny, C = 0.08, V = s.bufor ??= new Float32Array(N), W = s.bufor2 ??= new Float32Array(N);
  let jest = false;
  for (let c = 0; c < N; c++) {
    let v = tau - s.T[c];
    if (s.U && s.U[c] - tau < v) v = s.U[c] - tau;
    for (const o of s.dalsze) { let b = tau - o.T[c]; if (o.U && o.U[c] - tau < b) b = o.U[c] - tau; if (b > v) v = b; }
    V[c] = v > C ? C : v < -C ? -C : v;
    if (v > 0) jest = true;
  }
  if (!jest) return [];
  for (let j = 0, c = 0; j < ny; j++) for (let i = 0; i < nx; i++, c++) W[c] = (V[i ? c - 1 : c] + 4 * V[c] + V[i < nx - 1 ? c + 1 : c]) / 6;
  for (let j = 0, c = 0; j < ny; j++) for (let i = 0; i < nx; i++, c++) V[c] = -(W[j ? c - nx : c] + 4 * W[c] + W[j < ny - 1 ? c + nx : c]) / 6;
  return konturFrontu(s.siatka, V, null, 0);
}

/**
 * Stan frontu w kolejnych scenach: [{ od, do, widac }] (numery dni od 1970, null = jeszcze bez daty). daty – z datyScen.
 * Front nie cofa się, gdy kalendarz wraca o kilka dni (sceny idą kierunkami natarcia, nie dzień po dniu).
 */
export function dniFrontu(sceny, daty, rok) {
  let ostatni = null, widac = true;
  return sceny.map((sc, i) => {
    let jawny = null;
    for (const k of sc) {
      if (k.front === false) widac = false; else if (k.front === true) widac = true;
      else if (typeof k.front === 'string') { jawny = czytajDate(k.front, rok)?.do ?? null; widac = true; }
    }
    const d = daty[i];
    if (jawny != null) {                  // front dochodzi do podanego dnia w czasie sceny (chyba że to dalej niż dwa miesiące)
      const od = ostatni != null && ostatni < jawny && jawny - ostatni <= 60 ? ostatni : jawny;
      ostatni = jawny;
      return { od, do: jawny, widac };
    }
    if (d?.od == null || d.ukryty) return { od: ostatni, do: ostatni, widac };
    const srodek = d.dokladna === false && d.wlasna ? Math.round((d.od + d.do) / 2) : null;       // „lipiec 1941” – połowa miesiąca
    let od = srodek ?? d.od, koniec = srodek ?? (d.bieg ? d.do : d.od);
    if (ostatni != null && od < ostatni && ostatni - od <= TOLERANCJA) od = ostatni;
    koniec = Math.max(od, koniec);
    ostatni = koniec;
    return { od, do: koniec, widac };
  });
}

/** Obcina pierścień do ramki [południe, zachód, północ, wschód] (Sutherland–Hodgman). */
function wRamce(p, [s, z, n, w]) {
  const boki = [[0, s, 1], [1, z, 1], [0, n, -1], [1, w, -1]];
  for (const [os, gr, zn] of boki) {
    const wyj = [];
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
      const a = p[k], b = p[i], ina = (a[os] - gr) * zn >= 0, inb = (b[os] - gr) * zn >= 0;
      if (ina !== inb) { const u = (gr - a[os]) / (b[os] - a[os]); wyj.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
      if (inb) wyj.push(b);
    }
    p = wyj;
    if (p.length < 3) return null;
  }
  return p;
}

let nrKlipu = 0;
/**
 * Warstwa frontu na mapie. czas() – zegar kroniki; ksztaltObszaru(obiekt, rok) – kształt terenu (front rysuje się tylko w nim).
 * podpis = false – bez legendy w rogu (małe mapy sceny „Tymczasem…”); dodatek(dzien) – HTML dopisany pod legendą (liczby).
 */
export function utworzFront({ mapa, L, czas, ksztaltObszaru, podpis = true, dodatek = () => '' }) {
  if (!mapa.getPane('kronikaFront')) { mapa.createPane('kronikaFront').style.zIndex = 435; mapa.getPane('kronikaFront').style.pointerEvents = 'none'; }
  let dane = null, warstwy = [], teren = null, rend = null, dzien = null, widac = false, ostatni = 0, nazwa = null, nrWczytania = 0;
  let legenda = null;
  // plan (kronika-plan-frontu.js): front idzie za scenami i strzałkami, a nie za jedną datą dla całej mapy; tau – chwila opowieści
  let plan = null, tau = null, bieg = null, scenaTau = 0, strzalki = null, czekaNaKamere = false, msSceny = 2000;

  function usunWarstwy() {
    for (const w of warstwy) { w.obrys.remove(); w.pole.remove(); }
    warstwy = [];
    teren?.warstwa?.remove();
    teren?.klip?.remove();
    teren = null;
  }
  async function zbudujTeren(wielokaty) {
    rend ??= utworzRenderer({ mapa, L, pane: 'kronikaFront', padding: 0.8 });
    if (wielokaty) {
    // kształt kraju jako maska: Leaflet sam przelicza jego ścieżkę przy każdym przybliżeniu, a my przenosimy ją do <clipPath>
    const warstwa = L.polygon(wielokaty, { pane: 'kronikaFront', renderer: rend, interactive: false, stroke: false, fillOpacity: 1, smoothFactor: 0.6 }).addTo(mapa);
    const klip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    klip.id = `kronika-front-${++nrKlipu}`;
    warstwa._path.setAttribute('clip-rule', 'evenodd');
    klip.append(warstwa._path);
    rend._container.append(klip);
    teren = { warstwa, klip };
    } else teren = { warstwa: null, klip: null };                                                   // front bez obcinania (zasięg na morzu)
    for (const s of dane.strony) {
      const wsp = { pane: 'kronikaFront', renderer: rend, interactive: false, lineJoin: 'round', smoothFactor: 0.8 };
      const obrys = L.polygon([], { ...wsp, fill: false, color: '#0b1524', weight: 8, opacity: 0.55, className: 'kronika-front-obrys' }).addTo(mapa);
      const pole = L.polygon([], { ...wsp, color: s.kolor, weight: 4, opacity: 0.95, fillColor: s.kolor, fillOpacity: 0.2, fillRule: 'evenodd', className: 'kronika-front-linia' }).addTo(mapa);
      if (teren.klip) for (const w of [obrys, pole]) w._path.setAttribute('clip-path', `url(#${teren.klip.id})`);
      warstwy.push({ s, obrys, pole });
    }
  }
  function rysuj() {
    ostatni = performance.now();
    if (!dane || !teren) return;
    const t = widac && dzien != null ? dzien - dane.dzien0 : null, wPlanie = plan && tau != null;
    let jest = false;
    for (const w of warstwy) {
      const p = wPlanie ? (widac ? konturPlanu(plan.strony[warstwy.indexOf(w)], tau) : []) : t == null || t < 0 ? [] : konturFrontu(w.s.siatka, w.s.T, w.s.U, t, w.s.dalsze?.length ? w.s.dalsze : null);
      w.jest = p.length > 0;
      jest ||= w.jest;
      w.pole.setLatLngs(p);
      w.obrys.setLatLngs(p);
    }
    rysujLegende(jest);
  }
  function rysujLegende(jest) {
    if (!podpis) return;
    if (!legenda) { legenda = document.createElement('div'); legenda.className = 'kronika-front-legenda'; document.body.append(legenda); }
    legenda.hidden = !jest;
    if (!jest) return;
    const dod = dodatek(plan && tau != null ? dniStron() : dzien), kl = `${plan && tau != null ? 'plan' : Math.round(dzien)}|${warstwy.map(w => w.jest)}|${dod}`;
    if (legenda.dataset.klucz === kl) return;
    legenda.dataset.klucz = kl;
    legenda.innerHTML = `${warstwy.filter(w => w.jest).map(w => `<span><i style="--k:${esc(w.s.kolor)}"></i>${esc(w.s.nazwa)}</span>`).join('')}<b>${plan && tau != null ? 'Linia frontu' : `Front ${esc(dzienTekst(Math.round(dzien)))}`}</b><small>linia przybliżona</small>${dod}`;
  }

  /** Dni odpowiadające zajętej teraz ziemi (licznik ludności): { id strony: numer dnia }. */
  function dniStron() {
    const d = Math.max(0, Math.round((dzien ?? dane.dzien0) - dane.dzien0));
    return Object.fromEntries(dane.strony.map((s, i) => [s.id, dane.dzien0 + dzienRowny(s, plan.strony[i], tau, d)]));
  }
  /** Kolejka ruchów tau: [{ do, ms }]. */
  const jedz = lista => { let od = tau, start = czas(); bieg = lista.filter(r => r.do > od || r.ms).map(r => { const x = { od, do: r.do, start, ms: Math.max(1, r.ms) }; od = r.do; start += x.ms; return x; }); if (!bieg.length) bieg = null; };

  return {
    /** Plan dla kolejnych scen: dni – dniFrontu, kroki[i] – [{ k, o, pkt, rok }]. Bez planu front stoi na dacie sceny. */
    zaplanuj(dni, kroki) { plan = dane ? planFrontu({ dane, dni, kroki }) : null; tau = null; bieg = null; return plan; },
    /** Początek sceny i w planie. rusza – numery kroków-strzałek, które w tej scenie prowadzą front. */
    scenaPlanu(i, s, { odRazu = false, ms = 4000, rusza = [], kamera = false } = {}) {
      if (!plan || !s) return;
      const bylo = widac;
      widac = s.widac && s.do != null;
      dzien = s.do ?? s.od;
      scenaTau = i;
      strzalki = rusza.length ? new Map(rusza.map(n => [n, 0])) : null;
      if (odRazu || tau == null || tau > i + 1 || tau < i - 1) tau = i;
      const dogon = tau < i ? [{ do: i, ms: 300 }] : [];
      czekaNaKamere = !strzalki && kamera;
      msSceny = Math.min(2600, Math.max(1000, ms * 0.5));
      jedz(strzalki ? [...dogon, { do: i + OD_GROTU, ms: PRZEJSCIE }] : czekaNaKamere ? dogon : [...dogon, { do: i + 1, ms: msSceny }]);
      rysuj();
      if (!bylo && widac) rysuj();
    },
    /** Kamera doleciała do miejsca sceny: front może ruszyć. */
    naMiejscu() { if (plan && czekaNaKamere) { czekaNaKamere = false; jedz([{ do: scenaTau + 1, ms: msSceny }]); } },
    /** Grot strzałki (krok nr) minął ułamek t trasy: front idzie razem z nim. */
    strzalka(nr, t) {
      if (!plan || !strzalki?.has(nr)) return;
      strzalki.set(nr, t);
      const sr = [...strzalki.values()].reduce((a, b) => a + b, 0) / strzalki.size, cel = scenaTau + OD_GROTU + (DO_GROTU - OD_GROTU) * sr;
      if (sr >= 0.999) { tau = Math.max(tau, cel); strzalki = null; jedz([{ do: scenaTau + 1, ms: 500 }]); rysuj(); return; }
      if (sr <= 0 || cel <= tau) return;
      bieg = null;
      tau = cel;
      if (performance.now() - ostatni >= 45) rysuj();
    },
    /** Od razu stan z końca sceny i (podgląd w edytorze). */
    ustawScene(i, s) { if (!plan) return; bieg = null; tau = i + 1; dzien = s?.do ?? null; widac = !!s?.widac && dzien != null; rysuj(); },
    /** Czy miejsce jest teraz za linią frontu (zakłady na mapie); null – kronika bez planu. */
    zajete: (lat, lng) => (plan && tau != null ? widac && stronaMiejsca(plan.strony, lat, lng, tau) >= 0 : null),
    /** Klucz stanu: zmienia się, gdy front się przesuwa. */
    klucz: () => (plan && tau != null ? (widac ? `p${tau.toFixed(1)}` : null) : null),
    /** Dla testów: chwila planu i strony. */
    planStan: () => ({ tau, bieg: bieg?.length ?? 0, plan }),
    /** Wczytuje dane i teren (nazwa = null – kronika bez frontu). */
    async wczytaj(n) {
      const nr = ++nrWczytania;
      if (n === nazwa && (teren || !n)) return;
      usunWarstwy();
      dane = null; dzien = null; widac = false; nazwa = n || null; plan = null; tau = null; bieg = null; strzalki = null;
      if (!nazwa) return;
      const d = await daneFrontu(nazwa), kawalki = [];
      for (const cz of d.teren) {
        const w = await ksztaltObszaru({ id: `front-${nazwa}`, geo: cz.geo }, cz.geo.rok);
        for (const wiel of w ?? []) { const p = cz.ramka ? wiel.map(r => wRamce(r, cz.ramka)).filter(Boolean) : wiel; if (p.length) kawalki.push(p); }
      }
      if (nr !== nrWczytania) return;
      dane = d;
      if (d.teren.length && !kawalki.length) throw new Error('nie udało się policzyć terenu frontu');
      await zbudujTeren(d.teren.length ? kawalki : null);
      if (dzien != null) rysuj();
    },
    /** Od razu stan z dnia (podgląd w edytorze, suwak); null – bez frontu. */
    ustaw(d) { if (!nazwa) return; bieg = null; tau = null; widac = d != null; dzien = d; rysuj(); },
    /** Wywoływane w każdej klatce zegara kroniki. */
    klatka() {
      if (!plan || !bieg || !dane) return;
      const c = czas(), r = bieg[0];
      if (c < r.start) return;
      const u = Math.min(1, (c - r.start) / r.ms), nowy = r.od + (r.do - r.od) * u;
      if (u < 1 && performance.now() - ostatni < 45) return;                                                   // ok. 20 obrazów na sekundę wystarcza
      tau = Math.max(tau, nowy);
      if (u >= 1) { bieg.shift(); if (!bieg.length) bieg = null; }
      rysuj();
    },
    koniec() { plan = null; tau = null; bieg = null; strzalki = null; nrWczytania++; usunWarstwy(); dane = null; nazwa = null; dzien = null; widac = false; legenda?.remove(); legenda = null; },
    dzien: () => (widac ? dzien : null),
    /** Rysuje legendę od nowa (po zmianie ustawień widza). */
    odswiez() { if (dane && teren) rysuj(); },
    zrodla: () => dane?.zrodla ?? [],
    /** Dzień przed atakiem – sceny do tego dnia włącznie nie pokazują frontu. */
    przedAtakiem: () => dane?.dzien0 ?? null,
    /** Dla testów. */
    stan: () => ({ nazwa, dzien, widac, gotowy: !!teren, strony: warstwy.map(w => ({ id: w.s.id, jest: !!w.jest, punkty: w.pole.getLatLngs().flat(3).length })), legenda: legenda && !legenda.hidden ? legenda.textContent : null })
  };
}
