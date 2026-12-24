// Wykresy na planszy (etap 18): krok { "typ": "plansza", "styl": "wykres", "tytul", "podtytul", "tekst", "zrodlo", "wykres": {…} }.
//   "rodzaj": "linia" – wartości w czasie; "serie": [{ "nazwa", "kolor", "punkty": ["3 lipca 1941 | 54000", "7 stycznia 1942 | 800–900"] }]
//             Punkty to daty ze źródeł, linia tylko je łączy; przedział rysuje się jako pionowa kreska.
//             Zamiast serii: "dane": "obszar" albo "ludnosc" – szereg z linii frontu kroniki (liczby-<front>.json), "do": ostatni dzień.
//   "rodzaj": "slupki" – słupki pionowe; "poziome" – paski; "strony": [{ "nazwa", "kolor" }], "wiersze": ["Lipiec | 749", "Węgiel | 100 | 0"]
//             "udzialy": true (paski) – strony razem dają 100%.
//   "jednostka": "tys.", "uwaga": dopisek drobnym drukiem.
// Kolor oznacza stronę (te same kolory co na planszach porównań i na froncie), podpisy są zwykłym kolorem tekstu.
import { czytajDate, dzienTekst } from './kronika-czas.js';
import { wDniu } from './kronika-liczby.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
export const RODZAJE_WYKRESU = [{ id: 'linia', nazwa: 'linia (wartości w czasie)' }, { id: 'slupki', nazwa: 'słupki' }, { id: 'poziome', nazwa: 'paski poziome' }];
export const DANE_WYKRESU = [{ id: 'obszar', nazwa: 'zajęty obszar (z linii frontu)', jednostka: 'tys. km²' }, { id: 'ludnosc', nazwa: 'ludność zajętych ziem (z linii frontu)', jednostka: 'mln' }];
export const KOLORY_WYKRESU = ['#e5534b', '#4a90e2', '#c98500', '#199e70'];

const pl = (x, m = 1) => x.toLocaleString('pl-PL', { maximumFractionDigits: Math.abs(x) >= 100 ? 0 : m });
/** „285”, „247–285”, „1 234,5” → { a, b, tekst } albo null. */
export function wartoscWykresu(t) {
  const s = String(t ?? '').trim();
  if (!s) return null;
  const l = s.split(/\s*[–-]\s*/).map(x => parseFloat(x.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')));
  if (!l.length || l.length > 2 || l.some(x => !Number.isFinite(x))) return null;
  const [a, b = a] = l;
  return { a: Math.min(a, b), b: Math.max(a, b), tekst: a === b ? pl(a) : `${pl(a)}–${pl(b)}` };
}
const pola = w => String(w ?? '').split('|').map(x => x.trim());
const niepuste = l => (Array.isArray(l) ? l : []).filter(x => String(x ?? '').trim());
/** Punkty serii: [{ d (numer dnia), a, b, tekst }] po dacie; błędne pomija. */
export const punktySerii = (s, rok = null) => niepuste(s?.punkty).map(p => { const [d, w] = pola(p), data = czytajDate(d, rok), v = wartoscWykresu(w); return data && v ? { d: data.do, ...v } : null; }).filter(Boolean).sort((x, y) => x.d - y.d);
export const wierszeWykresu = (w, ile = 1) => niepuste(w?.wiersze).map(x => { const [nazwa, ...l] = pola(x); return { nazwa, w: Array.from({ length: ile }, (_, i) => wartoscWykresu(l[i])) }; });
const stronyWykresu = w => (Array.isArray(w?.strony) && w.strony.length ? w.strony : [{ nazwa: '', kolor: '' }]);
const kolor = (s, i) => (/^#[0-9a-f]{6}$/i.test(s?.kolor ?? '') ? s.kolor : KOLORY_WYKRESU[i % KOLORY_WYKRESU.length]);

export function bledyWykresu(k, front = null) {
  if (k?.styl !== 'wykres') return [];
  const w = k.wykres, b = [];
  if (!w || !RODZAJE_WYKRESU.some(r => r.id === w.rodzaj)) return ['wykres potrzebuje pola "wykres" z rodzajem: linia, slupki albo poziome'];
  if (w.rodzaj === 'linia') {
    if (w.dane) { if (!DANE_WYKRESU.some(d => d.id === w.dane)) b.push(`wykres: nieznane dane „${w.dane}”`); else if (!front) b.push('wykres z linii frontu działa tylko w kronice z frontem'); return b; }
    if (!Array.isArray(w.serie) || !w.serie.length) b.push('wykres liniowy potrzebuje przynajmniej jednej serii');
    for (const s of w.serie ?? []) {
      const p = niepuste(s?.punkty), ok = punktySerii(s, 1939);
      if (ok.length < 2) b.push(`wykres: seria „${s?.nazwa ?? ''}” potrzebuje co najmniej dwóch punktów „data | wartość”`);
      else if (ok.length < p.length) b.push(`wykres: w serii „${s?.nazwa ?? ''}” ${p.length - ok.length} punkt(y) mają nieczytelną datę albo liczbę`);
    }
  } else if (!wierszeWykresu(w, stronyWykresu(w).length).some(x => x.w.some(Boolean))) b.push('wykres potrzebuje wierszy „nazwa | wartość”');
  return b;
}
/** Teksty do przeczytania (czas sceny). */
export const tekstyWykresu = k => [k.tytul, k.podtytul, k.tekst, ...(k.wykres?.rodzaj === 'linia' ? (k.wykres.serie ?? []).map(s => s?.nazwa) : [...stronyWykresu(k.wykres).map(s => s.nazwa), ...niepuste(k.wykres?.wiersze)])];

const W = 760, H = 340, LEWY = 58, PRAWY = 150, GORA = 16, DOL = 34;
/** Okrągłe kreski osi: [0, krok, 2·krok…] do co najmniej m. */
function kreski(m) {
  const p = 10 ** Math.floor(Math.log10(m || 1)), krok = [0.2, 0.25, 0.5, 1, 2, 2.5].map(x => x * p).find(k => m / k <= 5) ?? p * 2;
  const l = [];
  for (let v = 0; v < m + krok * 0.999; v += krok) l.push(Math.round(v * 1e6) / 1e6);
  return l;
}
const legenda = (l, zawsze = false) => (l.length > 1 || (zawsze && l[0]?.nazwa) ? `<div class="kw-legenda">${l.map(s => `<span><i style="--k:${s.kolor}"></i>${esc(s.nazwa)}</span>`).join('')}</div>` : '');

function seriaZFrontu(w, liczby) {
  if (!liczby) return [];
  const koniec = czytajDate(w.do)?.do, ile = Math.max(...liczby.strony.map(s => s[w.dane].length - 1)), n = Math.min(ile, koniec != null ? koniec - liczby.dzien0 : ile);
  return liczby.strony.map(s => ({ nazwa: s.nazwa, kolor: s.kolor, gladka: true, punkty: Array.from({ length: n + 1 }, (_, t) => { const v = wDniu(s[w.dane], t); return { d: liczby.dzien0 + t, a: v, b: v, tekst: pl(v) }; }) }))
    .filter(s => s.punkty.some(p => p.a > 0));
}

/** HTML wykresu. liczby – dane daneLiczb(front) dla wykresów z linii frontu; rok – rok kroniki (daty bez roku). */
export function htmlWykresu(k, { liczby = null, rok = null } = {}) {
  const w = k.wykres ?? {};
  const jedn = w.jednostka || (w.dane ? DANE_WYKRESU.find(d => d.id === w.dane)?.jednostka : '') || '';
  const uwaga = [w.uwaga, w.dane ? 'Policzone z przybliżonej linii frontu.' : ''].filter(Boolean).join(' ');
  const stopka = `${uwaga ? `<p class="kw-uwaga">${esc(uwaga)}</p>` : ''}`;
  if (w.rodzaj === 'linia') {
    const serie = (w.dane ? seriaZFrontu(w, liczby) : (w.serie ?? []).map((s, i) => ({ nazwa: s.nazwa ?? '', kolor: kolor(s, i), punkty: punktySerii(s, rok) }))).filter(s => s.punkty.length > 1);
    if (!serie.length) return '<p class="kw-uwaga">Brak danych do wykresu.</p>';
    const d0 = Math.min(...serie.map(s => s.punkty[0].d)), d1 = Math.max(...serie.map(s => s.punkty.at(-1).d)), os = kreski(Math.max(...serie.flatMap(s => s.punkty.map(p => p.b)))), max = os.at(-1);
    const x = d => LEWY + (W - LEWY - PRAWY) * (d - d0) / ((d1 - d0) || 1), y = v => H - DOL - (H - DOL - GORA) * v / (max || 1);
    // podpisy na końcach linii nie zachodzą na siebie
    const konce = serie.map(s => ({ s, y: y((s.punkty.at(-1).a + s.punkty.at(-1).b) / 2) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < konce.length; i++) konce[i].y = Math.max(konce[i].y, konce[i - 1].y + 34);
    const daty = [];
    { const d = new Date(d0 * 864e5); let r = d.getUTCFullYear(), m = d.getUTCMonth();
      const dni = d1 - d0;
      if (dni <= 62) { const krok = dni <= 16 ? 3 : dni <= 32 ? 7 : 10; for (let q = d0; q <= d1; q += krok) daty.push([q, new Date(q * 864e5).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', timeZone: 'UTC' })]); }
      else for (let i = 0; i < 40; i++) { m++; if (m > 11) { m = 0; r++; } const q = Date.UTC(r, m, 1) / 864e5; if (q > d1) break; daty.push([q, new Date(q * 864e5).toLocaleDateString('pl-PL', { month: 'short', timeZone: 'UTC' })]); } }
    const id = `kw-${Math.random().toString(36).slice(2, 8)}`;
    const srodek = p => (p.a + p.b) / 2;
    return `<div class="kw-wykres" data-kw="linia" data-dni="${d0},${d1}">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Wykres: ${serie.map(s => `${s.nazwa} – ${dzienTekst(s.punkty.at(-1).d)}: ${s.punkty.at(-1).tekst} ${jedn}`).join('; ')}`)}">
        <defs><clipPath id="${id}"><rect x="0" y="0" width="${LEWY}" height="${H}"/></clipPath></defs>
        ${os.map(v => `<line class="kw-siatka" x1="${LEWY}" x2="${W - PRAWY}" y1="${y(v)}" y2="${y(v)}"/><text class="kw-os" x="${LEWY - 8}" y="${y(v) + 4}" text-anchor="end">${pl(v, 2)}</text>`).join('')}
        ${daty.map(([d, t]) => `<text class="kw-os" x="${x(d)}" y="${H - DOL + 20}" text-anchor="middle">${esc(t)}</text>`).join('')}
        <text class="kw-os" x="${LEWY - 8}" y="${H - 4}" text-anchor="end">${esc(jedn)}</text>
        <g clip-path="url(#${id})">${serie.map(s => `<path class="kw-linia" style="stroke:${s.kolor}" d="${s.punkty.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)} ${y(srodek(p)).toFixed(1)}`).join('')}"/>${s.gladka ? '' : s.punkty.map(p => `${p.b > p.a ? `<line class="kw-zakres" style="stroke:${s.kolor}" x1="${x(p.d)}" x2="${x(p.d)}" y1="${y(p.a)}" y2="${y(p.b)}"/>` : ''}<circle class="kw-punkt" style="fill:${s.kolor}" cx="${x(p.d).toFixed(1)}" cy="${y(srodek(p)).toFixed(1)}" r="4.5"/>`).join('')}`).join('')}</g>
        <g class="kw-konce">${konce.map(({ s, y: yy }) => `<circle style="fill:${s.kolor}" cx="${W - PRAWY + 12}" cy="${yy - 5}" r="4.5"/><text x="${W - PRAWY + 21}" y="${yy}"><tspan class="kw-wart">${esc(s.punkty.at(-1).tekst)}</tspan><tspan class="kw-nazwa" x="${W - PRAWY + 21}" dy="15">${esc(s.nazwa)}</tspan></text>`).join('')}</g>
        <line class="kw-celownik" y1="${GORA}" y2="${H - DOL}" x1="0" x2="0"/>
      </svg><div class="kw-dymek" hidden></div>${legenda(serie)}
      <script type="application/json">${JSON.stringify({ jedn, serie: serie.map(s => ({ nazwa: s.nazwa, kolor: s.kolor, gladka: !!s.gladka, p: s.punkty.map(p => [p.d, p.tekst]) })) }).replace(/</g, '\\u003c')}</script></div>${stopka}`;
  }
  const strony = stronyWykresu(w).map((s, i) => ({ nazwa: s?.nazwa ?? '', kolor: kolor(s, i) })), wiersze = wierszeWykresu(w, strony.length);
  const razem = w.udzialy && w.rodzaj === 'poziome';
  const max = razem || jedn === '%' ? 100 : Math.max(...wiersze.flatMap(r => r.w.map(v => v?.b ?? 0)), 0) || 1;
  const podpis = v => (v ? `${v.tekst}${jedn === '%' || razem ? '%' : ''}` : 'brak danych');
  const jednostka = jedn && jedn !== '%' ? `<p class="kw-jednostka">${esc(jedn)}</p>` : '';
  if (w.rodzaj === 'slupki') {
    return `${jednostka}<div class="kw-wykres kw-slupki" data-kw="slupki">${wiersze.map(r => `<div class="kw-grupa"><div class="kw-pola">${r.w.map((v, i) => `<div class="kw-slup" style="--k:${strony[i].kolor}" title="${esc(`${r.nazwa}${strony[i].nazwa ? ` – ${strony[i].nazwa}` : ''}: ${podpis(v)}`)}"><b>${v ? esc(podpis(v)) : '–'}</b><i class="kw-max" data-v="${v ? v.b / max : 0}"></i><i class="kw-min" data-v="${v ? v.a / max : 0}"></i></div>`).join('')}</div><span>${esc(r.nazwa)}</span></div>`).join('')}</div>${legenda(strony, true)}${stopka}`;
  }
  return `${jednostka}<div class="kw-wykres kw-poziome${razem ? ' kw-razem' : ''}" data-kw="poziome">${wiersze.map(r => `<div class="kw-wiersz"><span>${esc(r.nazwa)}</span><div>${razem
    ? `<div class="kw-pas">${r.w.map((v, i) => (v?.b ? `<i style="--k:${strony[i].kolor}" data-v="${v.b / 100}" title="${esc(`${strony[i].nazwa}: ${podpis(v)}`)}">${v.b >= 9 ? `<b>${esc(podpis(v))}</b>` : ''}</i>` : '')).join('')}</div>`
    : r.w.map((v, i) => `<div class="kw-pas" style="--k:${strony[i].kolor}" title="${esc(`${r.nazwa}${strony[i].nazwa ? ` – ${strony[i].nazwa}` : ''}: ${podpis(v)}`)}"><i class="kw-max" data-v="${v ? v.b / max : 0}"></i><i class="kw-min" data-v="${v ? v.a / max : 0}"></i><b>${esc(podpis(v))}</b></div>`).join('')}</div></div>`).join('')}</div>${legenda(strony, true)}${stopka}`;
}

/** Ożywia wykres w elemencie planszy: zwraca postep(t) dla t od 0 do 1. */
export function utworzWykres(el) {
  const wyk = el.querySelector('.kw-wykres');
  if (!wyk) return { postep() {} };
  if (wyk.dataset.kw !== 'linia') {
    const paski = [...wyk.querySelectorAll('[data-v]')], grupy = [...wyk.children], pion = wyk.dataset.kw === 'slupki';
    return { postep(t) {
      for (const p of paski) {
        const g = grupy.indexOf(p.closest('.kw-grupa, .kw-wiersz')), n = grupy.length, u = Math.max(0, Math.min(1, t * (1 + 0.6) - 0.6 * g / n)), e = 1 - (1 - u) ** 3;
        p.style[pion ? 'height' : 'width'] = `${+p.dataset.v * 100 * e}%`;
        if (pion && p.className === 'kw-max') p.parentElement.querySelector('b').style.bottom = `calc(${+p.dataset.v * 100 * e}% + 5px)`;
      }
      grupy.forEach((g, i) => g.classList.toggle('widoczny', t * 1.6 - 0.6 * i / grupy.length > 0.02));
    } };
  }
  const svg = wyk.querySelector('svg'), okno = svg.querySelector('clipPath rect'), konce = svg.querySelector('.kw-konce'), celownik = svg.querySelector('.kw-celownik'), dymek = wyk.querySelector('.kw-dymek');
  const dane = JSON.parse(wyk.querySelector('script').textContent), [d0, d1] = wyk.dataset.dni.split(',').map(Number);
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, d = d0 + (d1 - d0) * (px - LEWY) / (W - LEWY - PRAWY);
    if (d < d0 - 1 || d > d1 + 1) { dymek.hidden = true; celownik.classList.remove('widoczny'); return; }
    const wszystkie = [...new Set(dane.serie.flatMap(s => s.p.map(p => p[0])))], q = wszystkie.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
    const x = LEWY + (W - LEWY - PRAWY) * (q - d0) / ((d1 - d0) || 1);
    celownik.setAttribute('x1', x); celownik.setAttribute('x2', x); celownik.classList.add('widoczny');
    dymek.innerHTML = `<small>${esc(dzienTekst(q))}</small>${dane.serie.map(s => { const p = s.p.find(z => z[0] === q); return p ? `<div><i style="--k:${s.kolor}"></i>${esc(s.nazwa)} <b>${esc(p[1])} ${esc(dane.jedn)}</b></div>` : ''; }).join('')}`;
    dymek.hidden = false;
    dymek.style.left = `${Math.min(78, x / W * 100 + 1.5)}%`;
  });
  svg.addEventListener('pointerleave', () => { dymek.hidden = true; celownik.classList.remove('widoczny'); });
  return { postep(t) {
    okno.setAttribute('width', LEWY - 6 + (W - LEWY - PRAWY + 14) * Math.min(1, t));
    konce.style.opacity = t >= 0.98 ? 1 : 0;
  } };
}
