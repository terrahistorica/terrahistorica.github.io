// Czas w kronice (etap 13): czytanie polskich dat, kalendarz na ekranie, oś wydarzeń, daty na strzałkach i rosnący licznik.
//
//   "kalendarz": true, "os": true w kronice – tabliczka z datą i cienka oś wydarzeń u góry ekranu
//   "dzienWojny": "1 września 1939" – pierwszy dzień wojny (pod datą: „9. dzień wojny”);
//   "dzienWojnyOpis": "dzień wojny z ZSRR" – inne słowa po numerze dnia
//   krok "kalendarz": "9 września 1939" | "1–3 września 1939" | false – data sceny (brak pola = data z dymka albo z obiektu)
//   krok "daty": [{ "data": "9 września 1939", "miejsce": "Wizna", "gdzie": [53.2, 22.38] }] – daty wzdłuż strzałki
//   krok "licznik": { "do": 663000, "przed": "ok.", "opis": "jeńców" } – liczba rosnąca w dymku albo na planszy
//
// Dat niepełnych („lipiec 1941”, „połowa listopada”) kalendarz nie uzupełnia dniem – pokazuje je słowami.

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const MIANOWNIK = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const RZYMSKIE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const DOBA = 86400000;
const naDzien = (r, m, d) => Math.round(Date.UTC(r, m, d) / DOBA);          // numer dnia (od 1.01.1970, UTC)
const zDnia = n => new Date(n * DOBA);
const WZOR = new RegExp('(?<![\\p{L}\\d.])(?:(\\d{1,2})(?:\\s*[–/-]\\s*(\\d{1,2}))?\\s+)?(?:(' + [...MIESIACE, ...MIANOWNIK].join('|') + ')|(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I))(?![\\p{L}])(?:\\s+(\\d{4}))?', 'giu');
const PRZYBLIZENIA = [[/pocz[aą]t\p{L}*\s*$/iu, 3], [/po[lł]ow\p{L}*\s*$/iu, 15], [/(koniec|ko[nń]c\p{L}*)\s*$/iu, 26]];

/**
 * Data z polskiego tekstu: „9 września 1939 r.”, „1–3 IX 1939”, „30 września – 3 października 1941 r.”, „lipiec 1941 r.”, „9.09.1939”.
 * Nawiasy są pomijane. → { od, do (numery dni), dokladnaOd, dokladnaDo, tekst } albo null.
 */
export function czytajDate(tekst, rokDomyslny = null) {
  const t = String(tekst ?? '').replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
  const liczbowa = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t) ?? (/^(\d{4})-(\d{2})-(\d{2})$/.exec(t)?.slice().map((x, i, a) => [x, a[3], a[2], a[1]][i]));
  if (liczbowa) {
    const m = +liczbowa[2] - 1, d = +liczbowa[1], n = naDzien(+liczbowa[3], m, d);
    return m >= 0 && m < 12 && zDnia(n).getUTCDate() === d ? { od: n, do: n, dokladnaOd: true, dokladnaDo: true, tekst: t } : null;
  }
  const p = [];
  for (const w of t.matchAll(WZOR)) {
    if (w[4] && !w[1]) continue;                                            // „II wojna” to nie miesiąc
    const nazwa = w[3]?.toLowerCase();
    const m = nazwa ? Math.max(MIESIACE.indexOf(nazwa), MIANOWNIK.indexOf(nazwa)) : RZYMSKIE.indexOf(w[4].toUpperCase());
    const przed = t.slice(0, w.index);
    const blisko = w[1] ? null : PRZYBLIZENIA.find(([wz]) => wz.test(przed))?.[1] ?? null;
    p.push({ m, d: w[1] ? +w[1] : null, d2: w[2] ? +w[2] : null, blisko, rok: w[5] ? +w[5] : null });
  }
  if (!p.length) return null;
  const a = p[0], b = p.length > 1 ? p.at(-1) : null;
  const rokB = b?.rok ?? a.rok ?? rokDomyslny, rokA = a.rok ?? (b && a.m > b.m ? rokB - 1 : rokB);
  if (!Number.isInteger(rokA) || !Number.isInteger(rokB)) return null;
  const dniMiesiaca = (r, m) => zDnia(naDzien(r, m + 1, 0)).getUTCDate();
  for (const x of [a, b]) if (x && ((x.d != null && (x.d < 1 || x.d > 31)) || (x.d2 != null && x.d2 > 31))) return null;
  const od = naDzien(rokA, a.m, a.d ?? a.blisko ?? 1);
  const doD = b ? naDzien(rokB, b.m, b.d2 ?? b.d ?? b.blisko ?? dniMiesiaca(rokB, b.m)) : naDzien(rokA, a.m, a.d2 ?? a.d ?? a.blisko ?? dniMiesiaca(rokA, a.m));
  return { od, do: Math.max(od, doD), dokladnaOd: a.d != null, dokladnaDo: b ? b.d != null : a.d != null,
    tekst: t.replace(/\s*(r\.|roku)(?=\s|$)/g, '').trim().replace(/^\p{L}/u, x => x.toLowerCase()) };
}
export const dzienTekst = n => { const d = zDnia(n); return `${d.getUTCDate()} ${MIESIACE[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
/** Krótka data na strzałkę: „9 IX”, „9–12 IX”, „30 IX – 3 X”, „VII”. */
export function dataKrotka(tekst, rokDomyslny = null) {
  const z = czytajDate(tekst, rokDomyslny ?? 1900);
  if (!z) return String(tekst ?? '');
  const a = zDnia(z.od), b = zDnia(z.do), rz = d => RZYMSKIE[d.getUTCMonth()];
  if (!z.dokladnaOd) return a.getUTCMonth() === b.getUTCMonth() ? rz(a) : `${rz(a)}–${rz(b)}`;
  if (z.od === z.do || !z.dokladnaDo) return `${a.getUTCDate()} ${rz(a)}`;
  return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${b.getUTCDate()} ${rz(b)}` : `${a.getUTCDate()} ${rz(a)} – ${b.getUTCDate()} ${rz(b)}`;
}

// ---------- licznik ----------
const liczba = n => Math.round(n).toLocaleString('pl-PL');
/** "do" licznika jako [od, do]: 663000 → [663000, 663000], „100000–170000” → [100000, 170000]; błąd = null. */
export function zakresLicznika(k) {
  const v = k?.licznik?.do;
  const l = (Array.isArray(v) ? v : String(v ?? '').split(/[–-]/)).map(x => (typeof x === 'number' ? x : parseFloat(String(x).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'))));
  return l.length && l.length <= 2 && l.every(x => Number.isFinite(x) && x >= 0) ? [l[0], l[1] ?? l[0]] : null;
}
const wartosc = ([a, b], t = 1) => (a === b ? liczba(a * t) : `${liczba(a * t)}–${liczba(b * t)}`);
/** Licznik jako tekst (czas czytania, lektor). */
export function tekstLicznika(k) {
  const z = zakresLicznika(k);
  return !z ? '' : [k.licznik.przed, wartosc(z), k.licznik.opis].map(x => String(x ?? '').trim()).filter(Boolean).join(' ').replace(/^\p{L}/u, x => x.toUpperCase());
}
export function htmlLicznika(k) {
  const z = zakresLicznika(k);
  return z ? `<span class="kronika-licznik" aria-label="${esc(tekstLicznika(k))}">${k.licznik.przed ? `<i>${esc(k.licznik.przed)}</i> ` : ''}<b style="--zn:${wartosc(z).length}">0</b>${k.licznik.opis ? `<small>${esc(k.licznik.opis)}</small>` : ''}</span>` : '';
}
/** Ustawia licznik w elemencie el na ułamek t (0–1) wartości. */
export function ustawLicznik(el, k, t) {
  const b = el?.querySelector('.kronika-licznik b'), z = zakresLicznika(k);
  if (b && z) b.textContent = wartosc(z, t);
}

// ---------- daty scen ----------
/**
 * Data każdej sceny. obiekt(id, rok) → Promise z obiektem mapy. Scena bez daty dziedziczy datę: początek rozdziału – z najbliższej
 * następnej sceny z datą, inne sceny – z poprzedniej. → [{ od, do, dokladna, bieg, napis, ukryty, wlasna, nazwa, nr }]
 */
export async function datyScen(sceny, rokKroniki, obiekt) {
  let rok = rokKroniki;
  const wynik = [];
  for (const sc of sceny) {
    let d = null;
    for (const k of sc) {
      if (k.typ === 'rok') rok = +k.rok;
      if (k.kalendarz === false) { d ??= { ukryty: true }; continue; }
      const o = k.typ === 'obiekt' ? await Promise.resolve(obiekt(k.id, rok)).catch(() => null) : null;
      const z = czytajDate(k.kalendarz ?? (typeof k.data === 'string' ? k.data : null) ?? o?.data, rok);
      if (!z || d?.od != null) continue;
      const ruch = o?.typ === 'ruch' || o?.typ === 'deportacja';
      d = { od: z.od, do: z.do, dokladna: z.dokladnaOd, napis: z.dokladnaOd ? null : z.tekst, nr: k.nr, wlasna: true,
        bieg: z.dokladnaOd && z.dokladnaDo && z.do > z.od && (ruch || !!k.kalendarz), ruch, nazwa: k.tytul || o?.nazwa || (k.autor ? `Cytat: ${k.autor}` : '') || k.kalendarz || '' };
    }
    wynik.push(d);
  }
  const zData = d => d?.od != null;
  let ostatnia = null;                      // ostatnia pokazana data (także przejęta przez początek rozdziału)
  return wynik.map((d, i) => {
    if (zData(d)) { ostatnia = d; return d; }
    const poczatek = sceny[i].some(k => k.rozdzial);
    const nastepna = poczatek || !ostatnia ? wynik.slice(i + 1).find(zData) : null, wzor = nastepna ?? ostatnia;
    // po wcześniejszej strzałce obowiązuje jej ostatni dzień, a przy początku rozdziału pierwszy dzień następnej sceny
    const dzien = !wzor ? null : wzor === ostatnia && wzor.bieg ? wzor.do : wzor.od;
    if (!wzor) return null;
    return ostatnia = { od: dzien, do: dzien, dokladna: wzor.dokladna, napis: wzor.napis, bieg: false, ukryty: !!d?.ukryty };
  });
}

// ---------- kalendarz i oś wydarzeń ----------
const PRZEWIJANIE = 900;                  // ms na przejście do daty następnej sceny
const KLUCZ_OSI = 'studio:kronika-os';
const pamiec = v => { try { if (v === undefined) return localStorage.getItem(KLUCZ_OSI); localStorage.setItem(KLUCZ_OSI, v); } catch { /* bez zapamiętywania */ } return null; };

/** czas() – zegar kroniki w ms (stoi w pauzie); naScene(n) – klik w wydarzenie na osi. */
export function utworzCzas({ czas, naScene }) {
  const kal = document.createElement('div');
  kal.className = 'kronika-kalendarz';
  kal.hidden = true;
  kal.innerHTML = '<b class="kk-data"></b><span class="kk-dzien"></span><span class="kk-wojna"></span>';
  const os = document.createElement('nav');
  os.className = 'kronika-os';
  os.hidden = true;
  os.setAttribute('aria-label', 'Oś wydarzeń');
  os.innerHTML = '<div class="ko-okno-osi"><div class="ko-tasma"></div></div><i class="ko-teraz"></i><span class="ko-nazwa"></span><div class="ko-dymek" hidden></div>';
  document.body.append(kal, os);
  const tasma = os.querySelector('.ko-tasma'), dymek = os.querySelector('.ko-dymek');
  let daty = [], ust = {}, wojna = null, dzien = null, ruch = null, biezaca = null, d0 = 0, naDobe = 10, grupy = [], widoczna = pamiec() !== 'nie', zamknij = null;

  const pokaz = () => {
    kal.hidden = !ust.kalendarz || dzien == null || !!biezaca?.ukryty;
    os.hidden = !ust.os || !widoczna || !grupy.length;
    document.body.classList.toggle('kronika-z-osia', !os.hidden);
  };
  function rysuj() {
    if (dzien == null) return;
    const n = Math.round(dzien), stoi = !ruch;
    const slowami = stoi && biezaca && !biezaca.dokladna;
    const dt = zDnia(n), w = wojna == null ? 0 : n - wojna + 1;
    const klucz = slowami ? `s${biezaca.napis}` : `d${n}`;
    if (kal.dataset.klucz !== klucz) {
      kal.dataset.klucz = klucz;
      kal.classList.toggle('slowami', !!slowami);
      kal.querySelector('.kk-data').textContent = slowami ? biezaca.napis : dzienTekst(n);
      kal.querySelector('.kk-dzien').textContent = slowami ? '' : DNI[dt.getUTCDay()];
      kal.querySelector('.kk-wojna').textContent = slowami || w < 1 ? '' : `${w}. ${ust.dzienWojnyOpis || 'dzień wojny'}`;
    }
    tasma.style.transform = `translateX(${(-(dzien - d0) * naDobe).toFixed(1)}px)`;
  }
  /** Wywoływane w każdej klatce zegara kroniki. */
  function klatka() {
    if (!ruch) return;
    const t = Math.min(1, (czas() - ruch.start) / ruch.ms), u = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    dzien = ruch.od + (ruch.do - ruch.od) * u;
    if (t >= 1) { const potem = ruch.potem; ruch = null; if (potem) jedz(...potem); }
    rysuj();
  }
  function jedz(cel, ms, potem = null) {
    if (dzien == null || ms <= 0) { dzien = cel; ruch = null; rysuj(); return; }
    ruch = { od: dzien, do: cel, start: czas(), ms, potem };
  }

  function zbudujOs(sceny) {
    const w = daty.map((d, i) => (d?.wlasna ? { i, od: d.od, nazwa: d.nazwa || `Scena ${i + 1}` } : null)).filter(Boolean).sort((a, b) => a.od - b.od || a.i - b.i);
    grupy = [];
    if (w.length < 2) { tasma.innerHTML = ''; return; }
    // skala: 60% wydarzeń ze środka ma się mieścić na około półtora ekranu
    const a = w[Math.floor(w.length * 0.2)].od, b = w[Math.min(w.length - 1, Math.floor(w.length * 0.8))].od;
    naDobe = Math.min(30, Math.max(7, 1700 / Math.max(1, b - a)));
    d0 = w[0].od;
    const x = n => (n - d0) * naDobe;
    for (const z of w) { const g = grupy.at(-1); if (g && x(z.od) - x(g.od) < 13) g.w.push(z); else grupy.push({ od: z.od, w: [z] }); }
    const podpisy = [], k0 = w[0].od - 20, k1 = w.at(-1).od + 20, co = naDobe >= 22 ? 5 : naDobe >= 11 ? 10 : 15;
    for (let n = k0; n <= k1; n++) {
      const d = zDnia(n), dm = d.getUTCDate();
      if (dm === 1) podpisy.push(`<span class="ko-mies" style="left:${x(n).toFixed(1)}px">${MIANOWNIK[d.getUTCMonth()]} ${d.getUTCFullYear()}</span>`);
      else if (dm % co === 0 && dm < 30) podpisy.push(`<span class="ko-dzien" style="left:${x(n).toFixed(1)}px">${dm}</span>`);
    }
    tasma.innerHTML = `<i class="ko-linia" style="left:${x(k0).toFixed(1)}px;width:${((k1 - k0) * naDobe).toFixed(1)}px"></i>${podpisy.join('')}` +
      grupy.map((g, n) => `<button type="button" class="ko-kropka" data-g="${n}" style="left:${x(g.od).toFixed(1)}px;--s:${Math.min(16, 8 + g.w.length)}px" aria-label="${esc(`${dzienTekst(g.od)}: ${g.w.map(z => z.nazwa).join(', ')}`)}"></button>`).join('');
  }
  const kropka = e => e.target.closest?.('.ko-kropka');
  function pokazDymek(el) {
    clearTimeout(zamknij);
    const g = grupy[+el.dataset.g];
    dymek.innerHTML = g.w.map(z => `<button type="button" class="ko-wyd" data-n="${z.i}"><small>${esc(daty[z.i].napis ?? dzienTekst(z.od))}</small><b>${esc(z.nazwa)}</b></button>`).join('');
    dymek.hidden = false;
    const r = el.getBoundingClientRect(), o = os.getBoundingClientRect(), pol = dymek.offsetWidth / 2;
    dymek.style.left = `${Math.max(pol + 6, Math.min(o.width - pol - 6, r.left + r.width / 2 - o.left))}px`;
  }
  const schowaj = () => { clearTimeout(zamknij); zamknij = setTimeout(() => { dymek.hidden = true; }, 250); };
  os.addEventListener('pointerover', e => { const el = kropka(e); if (el) pokazDymek(el); else if (e.target.closest('.ko-dymek')) clearTimeout(zamknij); else schowaj(); });
  os.addEventListener('pointerleave', schowaj);
  os.addEventListener('focusin', e => { const el = kropka(e); if (el) pokazDymek(el); });
  os.addEventListener('click', e => {
    const wyd = e.target.closest('.ko-wyd'), el = kropka(e);
    if (!wyd && !el) return;
    dymek.hidden = true;
    naScene(wyd ? +wyd.dataset.n : grupy[+el.dataset.g].w[0].i);
  });

  return {
    klatka,
    /** Nowa kronika: d – daty scen (datyScen), u – { kalendarz, os, dzienWojny }. */
    start(d, u, sceny) {
      daty = d; ust = u; wojna = czytajDate(u.dzienWojny)?.od ?? null; dzien = null; ruch = null; biezaca = null;
      delete kal.dataset.klucz;
      zbudujOs(sceny);
      pokaz();
    },
    /** Początek sceny n; odRazu – po skoku, bez przewijania dat. ms – czas sceny dla kroku bez strzałki z zakresem dat. */
    scena(n, odRazu = false, ms = 5000) {
      const d = daty[n];
      if (!d) { pokaz(); return; }
      biezaca = d;
      const potem = d.bieg && !d.ruch ? [d.do, Math.max(1000, ms - PRZEWIJANIE - 600)] : null;
      if (odRazu || dzien == null) { dzien = d.od; ruch = null; if (potem) jedz(...potem); } else if (dzien !== d.od) jedz(d.od, PRZEWIJANIE, potem); else { ruch = null; if (potem) jedz(...potem); }
      pokaz();
      rysuj();
      os.querySelector('.ko-nazwa').textContent = d.nazwa ?? '';
      grupy.forEach((g, i) => tasma.querySelector(`[data-g="${i}"]`)?.classList.toggle('teraz', g.w.some(z => z.i === n)));
    },
    /** Rysująca się strzałka kroku nr: t 0–1; punkty – [{ t, dzien }] ze znanymi datami na trasie. */
    strzalka(nr, t, punkty = []) {
      const d = biezaca;
      if (!d?.bieg || !d.ruch || d.nr !== nr) return;
      const p = [{ t: 0, dzien: d.od }, ...punkty.filter(x => x.t > 0 && x.t < 1 && x.dzien >= d.od && x.dzien <= d.do), { t: 1, dzien: d.do }];
      for (let i = 1; i < p.length; i++) p[i].dzien = Math.max(p[i].dzien, p[i - 1].dzien);
      const i = Math.max(1, p.findIndex(x => x.t >= t));
      const u = (t - p[i - 1].t) / ((p[i].t - p[i - 1].t) || 1);
      dzien = p[i - 1].dzien + (p[i].dzien - p[i - 1].dzien) * u;
      ruch = null;
      rysuj();
    },
    koniec() { daty = []; grupy = []; dzien = null; ruch = null; biezaca = null; kal.hidden = true; os.hidden = true; dymek.hidden = true; document.body.classList.remove('kronika-z-osia'); },
    przelaczOs() { widoczna = !widoczna; pamiec(widoczna ? 'tak' : 'nie'); pokaz(); return widoczna; },
    osWlaczona: () => widoczna,
    maOs: () => !!ust.os && grupy.length > 0,
    podMysza: () => os.matches(':hover'),
    gora: () => (os.hidden ? 0 : 44),
    stan: () => ({ kalendarz: kal.hidden ? null : [...kal.children].map(x => x.textContent).filter(Boolean).join(' | '), os: !os.hidden, dzien, kropki: grupy.length, wydarzenia: grupy.reduce((s, g) => s + g.w.length, 0) })
  };
}
