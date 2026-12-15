#!/usr/bin/env node
// Poprawki map bazowych lata/<rok>.geojson: dziury w lądzie, brakujące terytoria
// i zmiany granic pokazane rok za późno (mapa bazowa to stan z połowy roku, obiekty – stan na 31 grudnia).
//
// Zawsze liczy od oryginałów z gita (commit ORYGINAL), więc można go uruchamiać wielokrotnie
// po zmianie listy POPRAWKI – wynik zależy tylko od tej listy.
// W latach 1914–1918 robi wyłącznie uzupełnienia dziur i brakujących lądów (bez przesuwania granic).
// Na koniec każdy rok przechodzi doprecyzowanie granic i wybrzeży według Natural Earth 1:10 mln
// (doprecyzuj-granice.js, ok. 8 s na rok); --bez-doprecyzowania je pomija (szybki podgląd samych poprawek).
// Lata po OSTATNI_ORYGINAL (2020–2026) nie mają własnych oryginałów: dostają kopię gotowej mapy z roku OSTATNI_ORYGINAL
// (granice państw bez zmian; okupacje i inne statusy pokazują obiekty „obszar” w dane/obiekty/<rok>.json).
//
// Użycie: node mapa-historyczna/narzedzia/popraw-mapy-bazowe.js [--proba] [--lata 1900-1932] [--bez-doprecyzowania]
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const turf = require('@turf/turf');

const KORZEN = path.join(__dirname, '..');
const ORYGINAL = 'c83faa2';                       // commit z nietkniętymi mapami bazowymi
const WOJNA = [1914, 1918];                       // lata bez przesuwania granic
const OSTATNI_ORYGINAL = 2019;                    // ostatni rok z własną mapą bazową w commicie ORYGINAL
const OSTATNI_ROK = 2026;                         // lata OSTATNI_ORYGINAL+1 … OSTATNI_ROK = kopie mapy z roku OSTATNI_ORYGINAL
const argv = process.argv.slice(2);
const PROBA = argv.includes('--proba');
const DOPRECYZUJ = !argv.includes('--bez-doprecyzowania');
const zakresArg = (argv[argv.indexOf('--lata') + 1] || '').match(/^(\d{4})(?:-(\d{4}))?$/);
const OD = argv.includes('--lata') && zakresArg ? +zakresArg[1] : 1900;
const DO = argv.includes('--lata') && zakresArg ? +(zakresArg[2] || zakresArg[1]) : OSTATNI_ROK;

// ---------- Kształty pomocnicze [dł, szer] ----------
const W = {
  // Granica włosko-jugosłowiańska z Rapallo (1920): Istria, Rijeka, Postojna, Idrija, Cres i Lošinj po stronie włoskiej
  rapallo: [[12.0, 46.7], [13.72, 46.53], [13.84, 46.38], [13.93, 46.26], [14.02, 46.17], [14.08, 46.1], [14.09, 46.03],
    [14.13, 45.97], [14.19, 45.93], [14.24, 45.86], [14.27, 45.8], [14.33, 45.72], [14.42, 45.62], [14.45, 45.55],
    [14.42, 45.47], [14.38, 45.42], [14.43, 45.36], [14.455, 45.33], [14.46, 45.15], [14.47, 44.95], [14.55, 44.7],
    [14.55, 44.45], [14.3, 44.3], [12.0, 44.3], [12.0, 46.7]],
  // Al-Hasa (wschodnia Arabia), zajęta przez Ibn Su'uda w 1913 r.
  hasa: [[47.0, 29.2], [56.0, 29.2], [56.0, 17.0], [47.0, 17.0], [47.0, 29.2]],
  // Komory
  komory: [[43.0, -11.2], [44.7, -11.2], [44.7, -12.7], [43.0, -12.7], [43.0, -11.2]],
  // Eksklawa Walvis Bay (RPA do 1994 r.) – schemat
  walvis: [[14.4, -22.72], [14.64, -22.72], [14.66, -22.95], [14.64, -23.4], [14.4, -23.4], [14.4, -22.72]],
};
// Kuryle (cztery największe wyspy) – schemat
const KURYLE = [
  [[146.56, 44.42], [147.0, 44.55], [147.5, 44.83], [148.0, 45.08], [148.5, 45.28], [148.88, 45.5], [148.85, 45.56],
    [148.4, 45.43], [147.9, 45.26], [147.4, 45.0], [146.9, 44.72], [146.6, 44.52], [146.56, 44.42]],
  [[145.42, 43.72], [145.7, 43.84], [146.0, 43.95], [146.3, 44.12], [146.58, 44.44], [146.45, 44.5], [146.1, 44.36],
    [145.8, 44.2], [145.5, 43.95], [145.42, 43.72]],
  [[149.42, 45.78], [149.8, 45.86], [150.2, 46.05], [150.55, 46.22], [150.5, 46.28], [150.1, 46.15], [149.7, 45.98],
    [149.45, 45.85], [149.42, 45.78]],
  [[154.95, 50.0], [155.3, 50.1], [155.8, 50.4], [156.25, 50.75], [156.15, 50.86], [155.7, 50.7], [155.25, 50.46],
    [154.95, 50.2], [154.95, 50.0]],
];

// Nazwy państwa Saudów w kolejnych latach (mapa bazowa ma tylko nazwę współczesną)
const ARABIA = r => (r <= 1901 ? 'Emirate of Jabal Shammar' : r <= 1912 ? 'Emirate of Nejd' : r <= 1920 ? 'Emirate of Nejd and Hasa'
  : r <= 1925 ? 'Sultanate of Nejd' : r <= 1931 ? 'Kingdom of Hejaz and Nejd' : 'Saudi Arabia');
// Hidżaz: ziemie osmańskie z 1919 r. leżące później w Arabii Saudyjskiej
const HIDZAZ = { i: [{ rok: 1919, gw: [640] }, { rok: 1933, gw: [670] }] };
const ZSRR_1992 = [366, 367, 368, 370, 705, 369, 359, 704, 372, 703, 701, 373, 371, 702];

// ---------- Lista poprawek (wykonywana po kolei dla każdego roku) ----------
// wypelnij: ląd z „obszar” nieleżący w żadnym państwie trafia do państwa „kod”
// przenies: część państw „z” leżąca w „obszar” przechodzi do „kod” (czesci: true – całe wyspy/części o środku w obszarze)
// scal: państwa „z” w całości dołączają do „kod”
// dodaj: brakujący ląd (spoza map bazowych) dołącza do „kod”
// Nowe państwo dostaje nazwę z „nazwa” albo z mapy roku „nazwaZ”.
const POPRAWKI = [
  // Lądy, których nie ma w żadnym roku
  { typ: 'dodaj', lata: [1900, 2019], kod: 3901, nazwa: 'Greenland', obszar: { teren: 'Greenland' } },
  { typ: 'dodaj', lata: [1900, 2019], kod: 2001, nazwa: 'Falkland Islands', obszar: { teren: 'Falkland Islands' } },
  { typ: 'dodaj', lata: [1900, 2019], kod: 935, nazwa: r => (r < 1980 ? 'New Hebrides' : 'Vanuatu'), obszar: { teren: 'Vanuatu' } },
  { typ: 'dodaj', lata: [1925, 2019], kod: 385, obszar: { teren: 'Svalbard' } },
  { typ: 'dodaj', lata: [1900, 1945], kod: 740, obszar: { wielokaty: KURYLE } },
  { typ: 'dodaj', lata: [1946, 2019], kod: 365, obszar: { wielokaty: KURYLE } },

  // Zatoka Perska i Arabia (dziury 1900–1972)
  { typ: 'przenies', lata: [1900, 1913], z: [640], kod: 690, nazwa: 'Kuwait', obszar: { rok: 1961, gw: [690] } },
  { typ: 'wypelnij', lata: [1900, 1960], kod: 690, nazwa: 'Kuwait', obszar: { rok: 1961, gw: [690] } },
  { typ: 'wypelnij', lata: [1900, 1971], kod: 692, nazwa: 'Bahrain', obszar: { rok: 1972, gw: [692] } },
  { typ: 'wypelnij', lata: [1900, 1912], kod: 640, obszar: { rok: 1917, gw: [694] } },
  { typ: 'wypelnij', lata: [1913, 1916], kod: 694, nazwa: 'Qatar', obszar: { rok: 1917, gw: [694] } },
  { typ: 'wypelnij', lata: [1900, 1936], kod: 681, nazwaZ: 1937, obszar: { rok: 1937, gw: [681] } },
  { typ: 'wypelnij', lata: [1900, 1936], kod: 6812, nazwaZ: 1937, obszar: { rok: 1937, gw: [6812] } },
  { typ: 'wypelnij', lata: [1900, 1918], kod: 640, obszar: { lub: [{ rok: 1920, gw: [678] }, { rok: 1933, gw: [678] }] } },
  { typ: 'wypelnij', lata: [1919, 1932], kod: 678, obszar: { lub: [{ rok: 1920, gw: [678] }, { rok: 1933, gw: [678] }] } },
  { typ: 'wypelnij', lata: [1900, 1919], kod: 640, obszar: { rok: 1933, gw: [645, 663] } },
  { typ: 'wypelnij', lata: [1920, 1932], kod: 645, obszar: { rok: 1933, gw: [645] } },
  { typ: 'wypelnij', lata: [1920, 1932], kod: 663, obszar: { rok: 1933, gw: [663] } },
  { typ: 'przenies', lata: [1919, 1919], z: [640], kod: 6701, nazwa: 'Kingdom of Hejaz', obszar: HIDZAZ },
  { typ: 'wypelnij', lata: [1920, 1925], kod: 6701, nazwa: 'Kingdom of Hejaz', obszar: HIDZAZ },
  { typ: 'przenies', lata: [1913, 1913], z: [640], kod: 670, nazwa: ARABIA, obszar: { i: [{ rok: 1933, gw: [670] }, { wielokat: W.hasa }] } },
  { typ: 'przenies', lata: [1919, 1919], z: [640], kod: 670, nazwa: ARABIA, obszar: { rok: 1933, gw: [670] } },
  { typ: 'wypelnij', lata: [1900, 1932], kod: 670, nazwa: ARABIA, obszar: { rok: 1933, gw: [670] } },

  // Drobne dziury
  { typ: 'wypelnij', lata: [1900, 1919], kod: 912, obszar: { rok: 1920, gw: [912] } },           // Bougainville i Buka
  { typ: 'wypelnij', lata: [1900, 1912], kod: 581, nazwa: 'Comoros', obszar: { i: [{ lub: [{ rok: 1913, gw: [580] }, { rok: 1950, gw: [581] }] }, { wielokat: W.komory }] } },
  { typ: 'wypelnij', lata: [1900, 1919], kod: 640, obszar: { rok: 1921, gw: [652] } },           // Pustynia Syryjska
  { typ: 'wypelnij', lata: [1920, 1920], kod: 652, obszar: { rok: 1921, gw: [652] } },
  { typ: 'wypelnij', lata: [1900, 1902], kod: 960, nazwaZ: 1903, obszar: { rok: 1903, gw: [960] } }, // Polinezja Francuska
  { typ: 'wypelnij', lata: [1904, 1904], kod: 432, nazwaZ: 1905, obszar: { rok: 1905, gw: [432] } }, // Górny Senegal i Niger
  { typ: 'wypelnij', lata: [1904, 1904], kod: 436, nazwaZ: 1905, obszar: { rok: 1905, gw: [436] } },

  // 1903: Panama (listopad 1903)
  { typ: 'przenies', lata: [1903, 1903], z: [100], kod: 95, nazwaZ: 1904, obszar: { rok: 1904, gw: [95] } },
  // 1905: Norwegia, południowy Sachalin
  { typ: 'przenies', lata: [1905, 1905], z: [380], kod: 385, nazwaZ: 1906, obszar: { rok: 1906, gw: [385] } },
  { typ: 'przenies', lata: [1905, 1905], z: [365], kod: 7351, nazwaZ: 1906, obszar: { rok: 1906, gw: [7351] } },
  // Maroko: dziury na północy i przy przylądku Juby, protektorat hiszpański od listopada 1912
  { typ: 'wypelnij', lata: [1905, 1911], kod: 600, obszar: { rok: 1913, gw: [602] } },
  { typ: 'przenies', lata: [1912, 1912], z: [600], kod: 602, nazwaZ: 1913, obszar: { rok: 1913, gw: [602] } },
  { typ: 'wypelnij', lata: [1912, 1912], kod: 602, nazwaZ: 1913, obszar: { rok: 1913, gw: [602] } },
  { typ: 'przenies', lata: [1912, 1912], z: [435], kod: 610, obszar: { rok: 1913, gw: [610] } },
  // 1908: aneksja Bośni i Hercegowiny
  { typ: 'scal', lata: [1908, 1908], z: [3461, 3462], kod: 300 },
  // 1911: Nowy Kamerun, Rodezja Północna
  { typ: 'przenies', lata: [1911, 1911], z: [481, 482, 483, 484], kod: 470, obszar: { rok: 1912, gw: [470] } },
  { typ: 'scal', lata: [1911, 1911], z: [5518, 5519], kod: 551, nazwaZ: 1912 },
  // 1912: Albania, Libia, Dodekanez
  { typ: 'przenies', lata: [1912, 1912], z: [640], kod: 339, nazwaZ: 1913, obszar: { rok: 1913, gw: [339] } },
  { typ: 'przenies', lata: [1912, 1912], z: [640], kod: 620, nazwaZ: 1913, obszar: { rok: 1913, gw: [620] } },
  { typ: 'przenies', lata: [1912, 1913], z: [350, 640], kod: 325, czesci: true, obszar: { ksztalt: 'dodekanez' } },
  { typ: 'przenies', lata: [1919, 1938], z: [350, 640], kod: 325, czesci: true, obszar: { ksztalt: 'dodekanez' } },
  // 1913: dziury po wojnach bałkańskich, Dobrudża Południowa
  { typ: 'wypelnij', lata: [1913, 1913], kod: 325, obszar: { ksztalt: 'dodekanez', i: [{ rok: 1914, gw: [350] }] } },
  { typ: 'wypelnijJak', lata: [1913, 1913], rok: 1914 },
  { typ: 'przenies', lata: [1913, 1913], z: [355], kod: 360, obszar: { rok: 1914, gw: [360] } },

  // 1919–1920: granice ustalone pod koniec 1919 i w 1920 r.
  { typ: 'przenies', lata: [1919, 1946], z: [300, 305, 345], kod: 325, obszar: { wielokat: W.rapallo } },
  { typ: 'wypelnij', lata: [1919, 1946], kod: 325, obszar: { wielokat: W.rapallo, i: [{ rok: 1920, gw: [345] }] } },
  { typ: 'przenies', lata: [1919, 1919], z: [305], kod: 290, obszar: { rok: 1920, gw: [290] } },
  { typ: 'przenies', lata: [1919, 1919], z: [305], kod: 325, obszar: { rok: 1920, gw: [325] } },
  { typ: 'przenies', lata: [1919, 1919], z: [300, 305, 310], kod: 345, obszar: { rok: 1920, gw: [345] } },
  { typ: 'przenies', lata: [1919, 1919], z: [310, 355], kod: 360, obszar: { rok: 1920, gw: [360] } },
  { typ: 'przenies', lata: [1919, 1919], z: [615], kod: 620, obszar: { rok: 1920, gw: [620] } },
  { typ: 'przenies', lata: [1919, 1919], z: [510], kod: 515, nazwaZ: 1920, obszar: { rok: 1920, gw: [515] } },
  { typ: 'wypelnijJak', lata: [1919, 1919], rok: 1920 },
  { typ: 'przenies', lata: [1919, 1920], z: [365], kod: 360, obszar: { rok: 1921, gw: [360] } },
  { typ: 'przenies', lata: [1920, 1920], z: [365, 368], kod: 290, obszar: { rok: 1921, gw: [290] } },
  // Togo 1919–1922: podział na część francuską i brytyjską
  { typ: 'przenies', lata: [1919, 1922], z: [460], kod: 461, nazwaZ: 1923, obszar: { rok: 1923, gw: [461] } },
  { typ: 'przenies', lata: [1919, 1922], z: [460], kod: 462, nazwaZ: 1923, obszar: { rok: 1923, gw: [462] } },
  { typ: 'wypelnij', lata: [1919, 1922], kod: 461, nazwaZ: 1923, obszar: { rok: 1923, gw: [461] } },
  { typ: 'wypelnij', lata: [1919, 1922], kod: 462, nazwaZ: 1923, obszar: { rok: 1923, gw: [462] } },
  { typ: 'scal', lata: [1919, 1922], z: [460], kod: 462 },
  // Sandżak Aleksandretty (Hatay) w mandacie francuskim do 1938 r.
  { typ: 'przenies', lata: [1920, 1938], z: [640], kod: 652, obszar: { ksztalt: 'hatay' } },
  // 1924–1938
  { typ: 'przenies', lata: [1924, 1924], z: [5200], kod: 501, obszar: { rok: 1923, gw: [501] } },  // Dżubaland przekazany Włochom w 1925 r.
  { typ: 'przenies', lata: [1925, 1925], z: [651], kod: 620, obszar: { rok: 1926, gw: [620] } },   // Dżaghbub (grudzień 1925)
  { typ: 'przenies', lata: [1926, 1926], z: [500], kod: 501, obszar: { rok: 1927, gw: [501] } },
  { typ: 'przenies', lata: [1932, 1932], z: [439], kod: 436, obszar: { rok: 1933, gw: [436] } },   // likwidacja Górnej Wolty (wrzesień 1932)
  { typ: 'przenies', lata: [1932, 1932], z: [439], kod: 432, obszar: { rok: 1933, gw: [432] } },
  { typ: 'przenies', lata: [1932, 1932], z: [439], kod: 437, obszar: { rok: 1933, gw: [437] } },
  { typ: 'scal', lata: [1932, 1932], z: [439], kod: 437 },
  { typ: 'przenies', lata: [1938, 1938], z: [145], kod: 150, obszar: { rok: 1939, gw: [150] } },   // Chaco (lipiec 1938)

  // 1949–2011
  { typ: 'przenies', lata: [1949, 1949], z: [710], kod: 713, nazwaZ: 1950, obszar: { rok: 1950, gw: [713] } },
  { typ: 'przenies', lata: [1949, 1949], z: [850], kod: 851, nazwaZ: 1950, obszar: { rok: 1950, gw: [851] } },
  { typ: 'przenies', lata: [1949, 2019], z: [710], kod: 713, obszar: { ksztalt: 'nacjonalisciJinmen1949' } },
  { typ: 'scal', lata: [1952, 1952], z: [531], kod: 530 },
  { typ: 'scal', lata: [1958, 1960], z: [652], kod: 651, nazwa: 'United Arab Republic' },           // ZRA: II 1958 – IX 1961
  { typ: 'scal', lata: [1959, 1959], z: [4], kod: 2 },
  { typ: 'przenies', lata: [1961, 1961], z: [472], kod: 475, obszar: { rok: 1962, gw: [475] } },
  { typ: 'przenies', lata: [1961, 1961], z: [472], kod: 471, obszar: { rok: 1962, gw: [471] } },
  { typ: 'scal', lata: [1961, 1961], z: [472], kod: 471 },
  { typ: 'wypelnij', lata: [1963, 1963], kod: 820, obszar: { rok: 1962, gw: [830] } },              // Singapur w Malezji
  { typ: 'scal', lata: [1963, 1963], z: [823, 824], kod: 820 },
  { typ: 'scal', lata: [1963, 1969], z: [851], kod: 850 },
  { typ: 'przenies', lata: [1965, 1965], z: [820], kod: 830, nazwaZ: 1966, obszar: { rok: 1966, gw: [830] } },   // Singapur niepodległy od 9.08.1965
  { typ: 'scal', lata: [1967, 1967], z: [6801], kod: 680, nazwaZ: 1968 },
  { typ: 'przenies', lata: [1971, 1971], z: [770], kod: 771, nazwaZ: 1972, obszar: { rok: 1972, gw: [771] } },
  // Synaj 1973–1978: pas przy Kanale Sueskim w rękach Egiptu i strefa ONZ; Al-Kunajtira zwrócona Syrii w 1974 r.
  { typ: 'przenies', lata: [1973, 1973], z: [666], kod: 651, obszar: { lub: [{ ksztalt: 'synajPrzyczolekN1973' }, { ksztalt: 'synajPrzyczolekS1973' }] } },
  { typ: 'przenies', lata: [1974, 1975], z: [666], kod: 651, obszar: { lub: [{ ksztalt: 'synajPasEgipt1974' }, { ksztalt: 'synajStrefaONZ1974' }] } },
  { typ: 'przenies', lata: [1976, 1978], z: [666], kod: 651, obszar: { lub: [{ ksztalt: 'synajEgipt1976' }, { ksztalt: 'synajUnef1976' }] } },
  { typ: 'przenies', lata: [1974, 2019], z: [666], kod: 652, obszar: { ksztalt: 'kunajtiraStrefa1974' } },
  { typ: 'przenies', lata: [1979, 1979], z: [435], kod: 600, obszar: { rok: 1980, gw: [600] } },
  { typ: 'scal', lata: [1990, 1990], z: [265], kod: 260 },
  { typ: 'przenies', lata: [1990, 1993], z: [565], kod: 560, obszar: { wielokat: W.walvis } },
  ...ZSRR_1992.map(kod => ({ typ: 'przenies', lata: [1991, 1991], z: [365], kod, nazwaZ: 1992, obszar: { rok: 1992, gw: [kod] } })),
  ...[349, 344, 343].map(kod => ({ typ: 'przenies', lata: [1991, 1991], z: [345], kod, nazwaZ: 1992, obszar: { rok: 1992, gw: [kod] } })),
  { typ: 'przenies', lata: [1999, 2001], z: [850], kod: 860, nazwaZ: 2002, obszar: { rok: 2002, gw: [860] } },
  { typ: 'przenies', lata: [2011, 2011], z: [625], kod: 626, nazwaZ: 2012, obszar: { rok: 2012, gw: [626] } },
];

// ---------- Dane ----------
const oryginaly = new Map();
function oryginal(rok) {
  if (!oryginaly.has(rok)) {
    const tekst = execFileSync('git', ['show', `${ORYGINAL}:mapa-historyczna/lata/${rok}.geojson`],
      { cwd: KORZEN, maxBuffer: 256 * 1024 * 1024, encoding: 'utf8' });
    oryginaly.set(rok, JSON.parse(tekst));
  }
  return oryginaly.get(rok);
}
const indeks = JSON.parse(fs.readFileSync(path.join(KORZEN, 'dane', 'obiekty.json'), 'utf8'));
const tereny = JSON.parse(fs.readFileSync(path.join(__dirname, 'terytoria-uzupelniajace.geojson'), 'utf8'));

// ---------- Geometria ----------
const ramka = f => turf.bbox(f);
const nakladaSie = (a, b) => !(a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]);
const pusty = f => !f || !f.geometry || !f.geometry.coordinates?.length;
function bezpiecznie(fn, a, b) {
  try { return fn(a, b); } catch {
    try { return fn(turf.truncate(a, { precision: 4 }), turf.truncate(b, { precision: 4 })); } catch (e) {
      console.warn('  ! błąd geometrii:', e.message); return null;
    }
  }
}
const czesc = (a, b) => (pusty(a) || pusty(b) || !nakladaSie(ramka(a), ramka(b)) ? null : bezpiecznie(turf.intersect, a, b));
const bez = (a, b) => (pusty(a) ? null : pusty(b) || !nakladaSie(ramka(a), ramka(b)) ? a : bezpiecznie(turf.difference, a, b));
const razem = (a, b) => (pusty(a) ? b : pusty(b) ? a : bezpiecznie(turf.union, a, b) ?? a);
const wielokaty = f => (pusty(f) ? [] : f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []);
const zWielokatow = ps => (ps.length ? turf.multiPolygon(ps) : null);
const km2 = f => (pusty(f) ? 0 : turf.area(f) / 1e6);

// Usuwa drobiny i długie, wąskie paski (różnice rysunku tej samej granicy w różnych latach)
function bezDrobin(f, min = 25) {
  return zWielokatow(wielokaty(f).filter(p => {
    const w = turf.polygon(p);
    const a = turf.area(w) / 1e6;
    if (a < min) return false;
    const obwod = turf.length(turf.lineString(p[0]), { units: 'kilometers' });
    return !(a < 5000 && (4 * Math.PI * a) / (obwod * obwod) < 0.02);
  }));
}

function obszarZ(spec) {
  let f = null;
  if (spec.rok) {
    const kody = new Set(spec.gw.map(String));
    for (const k of oryginal(spec.rok).features) if (kody.has(String(k.properties.gwcode))) f = razem(f, k);
  } else if (spec.ksztalt) {
    const p = indeks.ksztalty[spec.ksztalt];
    if (!p) throw new Error(`brak kształtu ${spec.ksztalt}`);
    const r = p.map(([lat, lng]) => [lng, lat]);
    f = turf.polygon([[...r, r[0]]]);
  } else if (spec.wielokat) {
    f = turf.polygon([spec.wielokat]);
  } else if (spec.wielokaty) {
    f = turf.multiPolygon(spec.wielokaty.map(r => [r]));
  } else if (spec.teren) {
    const t = tereny.features.find(x => x.properties.nazwa === spec.teren);
    if (!t) throw new Error(`brak terenu ${spec.teren}`);
    f = t;
  } else if (spec.lub) {
    for (const s of spec.lub) f = razem(f, obszarZ(s));
    return f;
  }
  if (spec.i) {
    const [pierwszy, ...reszta] = spec.i;
    let g = f ?? obszarZ(pierwszy);
    for (const s of f ? spec.i : reszta) g = czesc(g, obszarZ(s));
    f = g;
  }
  return f;
}
const obszary = new Map();
const obszar = spec => { const k = JSON.stringify(spec); if (!obszary.has(k)) obszary.set(k, obszarZ(spec)); return obszary.get(k); };

// ---------- Operacje na mapie roku ----------
function nazwaDla(op, rok) {
  if (typeof op.nazwa === 'function') return op.nazwa(rok);
  if (op.nazwa) return op.nazwa;
  if (op.nazwaZ) return oryginal(op.nazwaZ).features.find(f => String(f.properties.gwcode) === String(op.kod))?.properties.name;
  return null;
}
function dolacz(mapa, kod, kawalek, op, rok) {
  if (pusty(kawalek)) return 0;
  let f = mapa.features.find(x => String(x.properties.gwcode) === String(kod));
  const nazwa = nazwaDla(op, rok);
  if (!f) {
    if (!nazwa) throw new Error(`${rok}: brak państwa ${kod} i brak nazwy dla nowego`);
    f = { type: 'Feature', id: String(kod), properties: { name: nazwa, gwcode: kod }, geometry: null };
    mapa.features.push(f);
  } else if (nazwa && typeof op.nazwa !== 'undefined') f.properties.name = nazwa;
  const nowy = pusty(f) ? kawalek : razem(f, kawalek);
  f.geometry = nowy.geometry;
  return km2(kawalek);
}
function minusWszystkie(mapa, f) {
  let reszta = f;
  for (const k of mapa.features) { if (pusty(reszta)) break; reszta = bez(reszta, k); }
  return reszta;
}
function usunPuste(mapa) {
  mapa.features = mapa.features.filter(f => !pusty(f));
}

function wykonaj(op, mapa, rok) {
  const kody = new Set((op.z || []).map(String));
  const zrodla = mapa.features.filter(f => kody.has(String(f.properties.gwcode)));
  if (op.typ === 'wypelnij' || op.typ === 'dodaj') {
    const kawalek = minusWszystkie(mapa, obszar(op.obszar));
    return dolacz(mapa, op.kod, op.typ === 'dodaj' ? bezDrobin(kawalek, 1) : bezDrobin(kawalek), op, rok);
  }
  if (op.typ === 'wypelnijJak') {
    let suma = 0;
    for (const wzor of oryginal(op.rok).features) {
      if (!mapa.features.some(f => String(f.properties.gwcode) === String(wzor.properties.gwcode))) continue;
      const kawalek = bezDrobin(minusWszystkie(mapa, wzor));
      suma += dolacz(mapa, wzor.properties.gwcode, kawalek, {}, rok);
    }
    return suma;
  }
  if (op.typ === 'przenies') {
    const cel = obszar(op.obszar);
    let zebrane = null;
    for (const f of zrodla) {
      let kawalek;
      if (op.czesci) {
        kawalek = zWielokatow(wielokaty(f).filter(p => turf.booleanPointInPolygon(turf.centroid(turf.polygon(p)), cel)));
      } else kawalek = bezDrobin(czesc(f, cel));
      if (pusty(kawalek)) continue;
      f.geometry = bez(f, kawalek)?.geometry ?? null;
      zebrane = razem(zebrane, kawalek);
    }
    return dolacz(mapa, op.kod, zebrane, op, rok);
  }
  if (op.typ === 'scal') {
    let zebrane = null;
    for (const f of zrodla) { if (!pusty(f)) zebrane = razem(zebrane, turf.feature(f.geometry)); f.geometry = null; }
    return dolacz(mapa, op.kod, zebrane ? turf.feature(zebrane.geometry) : null, op, rok);
  }
  throw new Error(`nieznany typ ${op.typ}`);
}

// ---------- Przebieg ----------
(async () => {
  const { doprecyzujGranice } = DOPRECYZUJ ? require('./doprecyzuj-granice') : {};
  let zmienione = 0;
  let ostatnia = null;               // tekst gotowej mapy roku OSTATNI_ORYGINAL (z tego przebiegu albo z pliku)
  for (let rok = OD; rok <= DO; rok++) {
    if (rok > OSTATNI_ORYGINAL) {     // lata bez własnej mapy bazowej: kopia ostatniej
      ostatnia ??= fs.readFileSync(path.join(KORZEN, 'lata', `${OSTATNI_ORYGINAL}.geojson`), 'utf8');
      zmienione++;
      console.log(`${rok}: kopia mapy ${OSTATNI_ORYGINAL}`);
      if (!PROBA) fs.writeFileSync(path.join(KORZEN, 'lata', `${rok}.geojson`), ostatnia);
      continue;
    }
    let mapa = JSON.parse(JSON.stringify(oryginal(rok)));
    const log = [];
    for (const op of POPRAWKI) {
      if (rok < op.lata[0] || rok > op.lata[1]) continue;
      const wojna = rok >= WOJNA[0] && rok <= WOJNA[1];
      if (wojna && !['wypelnij', 'dodaj', 'wypelnijJak'].includes(op.typ)) continue;
      const km = wykonaj(op, mapa, rok);
      if (km > 0) log.push(`${op.typ} ${op.z ? op.z.join('+') + '→' : ''}${op.kod ?? 'jak ' + op.rok}: ${Math.round(km)} km²`);
    }
    usunPuste(mapa);
    if (!log.length && !DOPRECYZUJ) continue;
    for (const f of mapa.features) f.geometry = turf.truncate(f, { precision: 3, mutate: true }).geometry;
    if (DOPRECYZUJ) {
      const wynik = await doprecyzujGranice(mapa);
      mapa = wynik.mapa;
      const s = wynik.staty;
      log.push(`doprecyzowanie: ${s.calych} jednostek w całości, ${s.dzielonych} kawałków podzielonych granicą, ` +
        `${s.paskow + s.luk} pasków i luk przyłączonych` + (wynik.bezZmian.length ? `, bez zmian: ${wynik.bezZmian.join('; ')}` : ''));
    }
    zmienione++;
    console.log(`${rok}: ${log.join('; ')}`);
    const tekst = JSON.stringify(mapa);
    if (rok === OSTATNI_ORYGINAL) ostatnia = tekst;
    if (!PROBA) fs.writeFileSync(path.join(KORZEN, 'lata', `${rok}.geojson`), tekst);
  }
  console.log(PROBA ? `Próba: zmieniłoby się ${zmienione} map.` : `Zapisano ${zmienione} map.`);
})().catch(e => { console.error(e); process.exit(1); });
