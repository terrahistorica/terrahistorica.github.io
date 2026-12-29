// Spis wydarzeń do zakładki „Wszystkie wydarzenia” (archiwum/index.html).
//
//   node archiwum/narzedzia/spis-wydarzen.js              – zapisuje pliki danych i wypisuje podsumowanie
//   node archiwum/narzedzia/spis-wydarzen.js --sucho      – samo podsumowanie, bez zapisu
//   node archiwum/narzedzia/spis-wydarzen.js --polaczone  – dodatkowo wszystkie połączone wydarzenia
//
// Czyta (nigdy nie zmienia) mapa-historyczna/dane/obiekty/<rok>.json i bierze obiekty "typ": "znacznik".
// Zapisuje:
//   archiwum/dane/wydarzenia.json – lekki spis bez opisów (układ pól: patrz „pola” i „polaMiejsca” w pliku),
//   archiwum/dane/opisy/<dekada>.json – opisy znaczników z dziesięciu lat (1930.json = 1930–1939): { id znacznika: opis } albo, gdy znacznik ma uwagi lub źródła, { id: [opis, uwagi, źródła] }.
// Skrypt można uruchamiać dowolnie wiele razy, zawsze po zmianach w plikach lat.
const fs = require('fs');
const path = require('path');
const { KORZEN, DANE, czytajJson, wczytajIndeks, wczytajRok, rozbierzArgumenty } = require('../../mapa-historyczna/narzedzia/wspolne.js');

const WYNIK = path.resolve(__dirname, '..', 'dane');

// ── data ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Miejsce na liście w obrębie roku pliku: miesiąc 0 = „trwa od wcześniej”, 1–12, 13 = „w ciągu roku”;
// dzień 0 = „bez dokładnego dnia” (na końcu miesiąca).
const WCZESNIEJ = 0, W_CIAGU_ROKU = 13;
const MIESIACE = [
  'stycz(?:eń|nia|niu)', 'lut(?:y|ego|ym)', 'mar(?:zec|ca|cu)', 'kwie(?:cień|tnia|tniu)', 'maj(?:a|u)?', 'czerw(?:iec|ca|cu)',
  'lip(?:iec|ca|cu)', 'sierp(?:ień|nia|niu)', 'wrze(?:sień|śnia|śniu)', 'październik(?:a|u)?', 'listopad(?:a|zie)?', 'grud(?:zień|nia|niu)'
].map(w => new RegExp(`^${w}$`));
const nrMiesiaca = slowo => MIESIACE.findIndex(w => w.test(slowo)) + 1;
const MIESIAC = MIESIACE.map(w => w.source.slice(1, -1)).join('|');
const LITERA = 'a-ząćęłńóśźż';

const WZORY = [
  // 1.09.1939
  { rodzaj: 'dzien', w: /(?<!\d)(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d)/g, czytaj: m => ({ d: +m[1], m: +m[2], r: +m[3] }) },
  // 5 maja | 5–7 maja | 4/5 maja | z 4 na 5 maja | 4 i 6 maja
  { rodzaj: 'dzien', w: new RegExp(`(?<!\\d)(\\d{1,2})(?:\\s*(?:–|/|,|i|na|lub|oraz)\\s*\\d{1,2})*\\s+(${MIESIAC})(?![${LITERA}])`, 'g'), czytaj: m => ({ d: +m[1], m: nrMiesiaca(m[2]) }) },
  { rodzaj: 'miesiac', w: new RegExp(`(?<![${LITERA}])(${MIESIAC})(?![${LITERA}])`, 'g'), czytaj: m => ({ m: nrMiesiaca(m[1]) }) },
  { rodzaj: 'pora', w: /(?<![a-ząćęłńóśźż])(wiosn|lat[oae]m?(?![a-ząćęłńóśźż])|jesie|zim)[a-ząćęłńóśźż]*/g, czytaj: () => ({}) },
  { rodzaj: 'rok', w: /(?<!\d)(\d{4})(?!\d)/g, czytaj: m => ({ r: +m[1] }) }
];

/** Początek wydarzenia z tekstu daty: { rodzaj, d, m, r, przed } albo null. „przed” = słowa przed datą (do kontroli). */
function poczatek(tekst, rokPliku) {
  const pelny = tekst.toLowerCase().replace(/[—-]/g, '–');
  const bezDopiskow = pelny.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');      // dopiski w nawiasach nie są datą wydarzenia
  const t = /\d/.test(bezDopiskow) ? bezDopiskow : pelny;
  const daty = [];                                                       // wszystkie daty w tekście, po kolei, bez nakładania się
  for (const { rodzaj, w, czytaj } of WZORY) {
    for (const m of t.matchAll(w)) {
      const od = m.index, do_ = od + m[0].length;
      if (!daty.some(x => od < x.do && x.od < do_)) daty.push({ rodzaj, od, do: do_, ...czytaj(m) });
    }
  }
  daty.sort((a, b) => a.od - b.od);
  const p = daty[0];
  if (!p) return null;
  let r = p.r;
  if (r == null) {
    // Rok stoi przy tej dacie albo dopiero przy następnej („28 grudnia – 3 stycznia 1945” zaczyna się w 1944)
    let ostatni = p;
    for (const x of daty.slice(1)) {
      if (x.r != null && x.rodzaj === 'rok') { r = x.r; break; }
      if (x.r != null) { ostatni = x; r = x.r; break; }
      ostatni = x;
    }
    if (r == null) r = rokPliku;
    else if (p.m && ostatni.m && ostatni.m < p.m) r--;
  }
  return { rodzaj: p.rodzaj, d: p.d ?? 0, m: p.m ?? 0, r, przed: t.slice(0, p.od).trim() };
}

function miejsceNaLiscie(p, rokPliku) {
  if (!p) return [W_CIAGU_ROKU, 0];
  if (p.r < rokPliku) return [WCZESNIEJ, 0];
  if (p.rodzaj === 'dzien') return [p.m, p.d];
  if (p.rodzaj === 'miesiac') return [p.m, 0];
  return [W_CIAGU_ROKU, 0];
}

// ── łączenie znaczników jednego wydarzenia ──────────────────────────────────────────────────────────────────────────
const KRESKA = ' – ';
const bezKoncowki = n => (n.includes(KRESKA) ? n.slice(0, n.lastIndexOf(KRESKA)) : n);
const koncowka = n => (n.includes(KRESKA) ? n.slice(n.lastIndexOf(KRESKA) + KRESKA.length) : '');

function polacz(znaczniki) {
  const grupy = new Map();
  for (const z of znaczniki) {
    const klucz = JSON.stringify([z.rok, z.data, bezKoncowki(z.nazwa)]);
    if (!grupy.has(klucz)) grupy.set(klucz, []);
    grupy.get(klucz).push(z);
  }
  return [...grupy.values()];
}

const bezPowtorek = lista => [...new Set(lista.filter(x => x != null && x !== ''))];
// Kilka znaczników o tej samej nazwie bez końcówki (8 wydarzeń z 1945 r.): nazwę miejsca daje słownik projektu, gdy zna dokładnie ten punkt
const punkt = (lat, lng) => lat.toFixed(3) + ',' + lng.toFixed(3);
let slownikMiejsc = null;
function nazwaZeSlownika(z) {
  slownikMiejsc ??= Object.entries(czytajJson(path.join(KORZEN, 'zrodla', 'miejsca.json'))).reduce((m, [n, [lat, lng]]) => (m.has(punkt(lat, lng)) ? m : m.set(punkt(lat, lng), n)), new Map());
  return slownikMiejsc.get(punkt(z.lat, z.lng)) ?? '';
}
const wspolrzedna = x => Math.round(x * 1e4) / 1e4;                       // ok. 10 m

// ── spis ────────────────────────────────────────────────────────────────────────────────────────────────────────────
function zbuduj() {
  const legenda = wczytajIndeks().legenda.znaczniki;
  const lata = fs.readdirSync(path.join(DANE, 'obiekty')).map(p => /^(\d{4})(?:-[IV]+)?\.json$/.exec(p)?.[1]).filter(Boolean);
  const znaczniki = [];
  for (const rok of bezPowtorek(lata).map(Number).sort((a, b) => a - b)) {
    for (const o of wczytajRok(rok).obiekty) if (o.typ === 'znacznik') znaczniki.push({ ...o, rok });
  }

  const uwagi = [], opisy = {};
  for (const z of znaczniki) {
    if (opisy[z.id] !== undefined) uwagi.push(`powtórzone id: ${z.id} (${z.rok})`);
    opisy[z.id] = z.opisUwagi || z.opisZrodla ? [z.opis ?? '', z.opisUwagi ?? '', z.opisZrodla ?? ''] : z.opis ?? '';
    z.start = poczatek(z.data, z.rok);
    if (!z.start) uwagi.push(`nieczytelna data: „${z.data}” – ${z.nazwa} (${z.rok})`);
    else if (z.start.r > z.rok) uwagi.push(`data późniejsza niż rok pliku ${z.rok}: „${z.data}” – ${z.nazwa}`);
    else if (z.start.d > 31 || z.start.m > 12) uwagi.push(`niemożliwa data: „${z.data}” – ${z.nazwa} (${z.rok})`);
    if (!legenda[z.kolor]) uwagi.push(`kolor bez opisu w legendzie: ${z.kolor} – ${z.nazwa} (${z.rok})`);
  }

  // Słowniki: w spisie zamiast powtarzanych tekstów są numery
  const slownik = () => { const t = [], nr = new Map(); return { t, nr: x => { if (!nr.has(x)) { nr.set(x, t.length); t.push(x); } return nr.get(x); } }; };
  const tematy = Object.keys(legenda), symbole = slownik(), panstwa = slownik();

  const wydarzenia = polacz(znaczniki).map(grupa => {
    const glowny = grupa.reduce((a, b) => ((b.rozmiar ?? 1) > (a.rozmiar ?? 1) ? b : a));   // wygląd z największego znacznika
    const [m, d] = miejsceNaLiscie(glowny.start, glowny.rok);
    return { grupa, glowny, m, d, rozmiar: glowny.rozmiar ?? 1, nazwa: grupa.length > 1 ? bezKoncowki(glowny.nazwa) : glowny.nazwa };
  });
  // Kolejność: rok → miesiąc → dzień (bez dnia na końcu miesiąca) → większe wydarzenia → kolejność z pliku roku
  const poczatekWczesniej = w => (w.m === WCZESNIEJ ? w.glowny.start.r * 10000 + (w.glowny.start.m || 13) * 100 + (w.glowny.start.d || 32) : 0);
  wydarzenia.sort((a, b) => a.glowny.rok - b.glowny.rok || a.m - b.m || poczatekWczesniej(a) - poczatekWczesniej(b) || (a.d || 32) - (b.d || 32) || b.rozmiar - a.rozmiar);

  const spis = {
    opis: 'Plik tworzy skrypt archiwum/narzedzia/spis-wydarzen.js – nie zmieniać ręcznie',
    pola: ['rok', 'miesiac (0 = trwa od wczesniej, 13 = w ciagu roku)', 'dzien (0 = bez dokladnego dnia)', 'nazwa', 'data', 'tematy (pierwszy = glowny)', 'symbol', 'rozmiar', 'panstwa', 'miejsca', 'strona (gdy jest)'],
    polaMiejsca: ['id', 'nazwa miejsca (koncowka nazwy znacznika albo nazwa ze slownika miejsc)', 'lat', 'lng', 'miejsceRegion'],
    tematy: tematy.map(k => [k, legenda[k]]),
    symbole: symbole.t,
    panstwa: panstwa.t,
    wydarzenia: wydarzenia.map(({ grupa, glowny, m, d, rozmiar, nazwa }) => {
      const w = [
        glowny.rok, m, d, nazwa, glowny.data, bezPowtorek([glowny, ...grupa].map(z => z.kolor)).map(k => tematy.indexOf(k)), symbole.nr(glowny.symbol), rozmiar,
        bezPowtorek(grupa.flatMap(z => z.panstwa ?? [])).map(panstwa.nr),
        grupa.map(z => [z.id, grupa.length > 1 ? koncowka(z.nazwa) || nazwaZeSlownika(z) : '', wspolrzedna(z.lat), wspolrzedna(z.lng), z.miejsceRegion ?? ''])
      ];
      const strona = bezPowtorek(grupa.map(z => z.strona)).join('; ');
      if (strona) w.push(strona);
      return w;
    })
  };
  return { znaczniki, wydarzenia, spis, opisy, uwagi };
}

// ── uruchomienie ────────────────────────────────────────────────────────────────────────────────────────────────────
// JSON z jednym wydarzeniem (opisem) w wierszu: prawie tak samo mały jak zwarty, a zmiany widać w git diff
function tekstJson(o) {
  const wiersze = Object.entries(o).map(([k, v]) => {
    const dlugaLista = Array.isArray(v) && v.length > 1000;
    return JSON.stringify(k) + ':' + (dlugaLista ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v));
  });
  return '{\n' + wiersze.join(',\n') + '\n}\n';
}

function podsumuj({ znaczniki, wydarzenia, uwagi }) {
  const rodzaj = z => ({ dzien: 'dzien', miesiac: 'miesiac' })[z.start?.rodzaj] ?? 'bez';
  const ile = (t, r) => t.filter(z => rodzaj(z) === r).length;
  const wczesniej = znaczniki.filter(z => z.start && z.start.r < z.rok).length;
  console.log(`Znaczniki:              ${znaczniki.length}`);
  console.log(`Wydarzenia:             ${wydarzenia.length} (połączonych z kilku znaczników: ${wydarzenia.filter(w => w.grupa.length > 1).length})`);
  console.log(`Data z dniem:           ${ile(znaczniki, 'dzien')}`);
  console.log(`Data z samym miesiącem: ${ile(znaczniki, 'miesiac')}`);
  console.log(`Data bez miesiąca:      ${ile(znaczniki, 'bez')}`);
  console.log(`Trwa od wcześniej:      ${wczesniej} (początek w roku wcześniejszym niż rok pliku)`);
  if (uwagi.length) console.log(`\nUWAGI (${uwagi.length}):\n` + uwagi.map(u => '  ' + u).join('\n'));
}

if (require.main === module) {
  const { opcje } = rozbierzArgumenty(process.argv.slice(2));
  const wynik = zbuduj();
  podsumuj(wynik);
  if (opcje.polaczone) {
    console.log('\nPołączone wydarzenia:');
    for (const w of wynik.wydarzenia) if (w.grupa.length > 1) console.log(`  ${w.glowny.rok} | ${w.glowny.data} | ${w.nazwa} | ${w.grupa.map(z => koncowka(z.nazwa) || '(bez końcówki)').join(' + ')}`);
  }
  if (!opcje.sucho) {
    fs.mkdirSync(WYNIK, { recursive: true });
    // Opisy w plikach po dziesięć lat: karta wydarzenia wczytuje tylko swoją dekadę, wyszukiwarka wszystkie
    const dekady = {};
    for (const z of wynik.znaczniki) (dekady[Math.floor(z.rok / 10) * 10] ??= {})[z.id] = wynik.opisy[z.id];
    fs.mkdirSync(path.join(WYNIK, 'opisy'), { recursive: true });
    const pliki = [['wydarzenia.json', tekstJson(wynik.spis)], ...Object.entries(dekady).map(([d, o]) => [`opisy/${d}.json`, '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'])];
    for (const [plik, t] of pliki) {
      const p = path.join(WYNIK, plik);
      fs.writeFileSync(p, t, 'utf8');
      console.log(`Zapisano archiwum/dane/${plik}: ${(fs.statSync(p).size / 1e6).toFixed(2)} MB`);
    }
  }
}

module.exports = { zbuduj, poczatek, miejsceNaLiscie, bezKoncowki, koncowka };
