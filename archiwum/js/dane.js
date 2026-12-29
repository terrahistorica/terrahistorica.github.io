// Dane archiwum: spis wydarzeń (dane/wydarzenia.json), opisy po dekadach (dane/opisy/<dekada>.json) i wyszukiwanie.
// Pliki tworzy skrypt archiwum/narzedzia/spis-wydarzen.js.
const baza = new URL('../dane/', import.meta.url);

async function pobierz(plik) {
  const o = await fetch(new URL(plik, baza), { cache: 'no-cache' });
  if (!o.ok) throw new Error(`${plik}: HTTP ${o.status}`);
  return o.json();
}

// ── tekst do porównywania: małe litery, bez polskich (i innych) znaków; długość zostaje ta sama, więc miejsce trafienia
//    w uproszczonym tekście jest też miejscem w oryginale (podświetlanie) ──────────────────────────────────────────────
const ZNAKI = new Map(Object.entries({ ł: 'l', Ł: 'l', đ: 'd', Đ: 'd', ø: 'o', Ø: 'o', ı: 'i', ß: 's', æ: 'a', Æ: 'a', œ: 'o', Œ: 'o', ə: 'e', Ə: 'e', ð: 'd', Ð: 'd', þ: 't', Þ: 't', '–': '-', '—': '-', '−': '-', '’': "'", '‘': "'", 'ʻ': "'", '„': '"', '”': '"', '“': '"', '«': '"', '»': '"', '\u00a0': ' ' }));
function uproscZnak(z) {
  let w = ZNAKI.get(z);
  if (w === undefined) { w = z.normalize('NFD')[0]; if (w > '\x7f') w = z; ZNAKI.set(z, w); }
  return w;
}
export const uprosc = t => t.replace(/[^\x00-\x7f]/g, uproscZnak).toLowerCase();

/** Słowa z pola wyszukiwania; wszystkie muszą wystąpić w wydarzeniu. */
const rozbij = q => [...new Set(uprosc(q.normalize('NFC')).split(/\s+/).map(s => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean))];

const wSrodkuSlowa = (t, i) => { const k = t.charCodeAt(i); return (k > 96 && k < 123) || (k > 47 && k < 58); };
/** Miejsce słowa w uproszczonym tekście albo -1. Szukany jest początek słowa („lodz” → „Łódź”, ale nie „młodzież”); cale = całe słowo. */
export function znajdz(tekst, slowo, cale = false, od = 0) {
  for (let i = tekst.indexOf(slowo, od); i >= 0; i = tekst.indexOf(slowo, i + 1)) {
    if (i > 0 && wSrodkuSlowa(tekst, i - 1)) continue;
    if (cale && wSrodkuSlowa(tekst, i + slowo.length)) continue;
    return i;
  }
  return -1;
}
// Skróty do 3 liter (CIA, ONZ) poza nazwą, miejscem i państwem tylko jako całe słowa – inaczej „CIA” znajdowałoby każde „ciało”
export const caleWOpisie = slowo => slowo.length <= 3;

// Gdy skrót (do 3 liter) występuje gdzieś jako całe słowo, także w nazwach liczy się tylko całe słowo („CIA” bez „ciąży”);
// inaczej w nazwach wystarcza początek („pol” w trakcie pisania „polska”)
let caleWNazwie = new Set();
export function slowaZapytania(q, wydarzenia) {
  const slowa = rozbij(q);
  caleWNazwie = new Set(slowa.filter(s => caleWOpisie(s) && wydarzenia.some(w => znajdz(w.tytulProsty, s, true) >= 0 || znajdz(w.dodatkiProste, s, true) >= 0 || znajdz(prosty(w), s, true) >= 0)));
  return slowa;
}
const wNazwie = (w, s) => znajdz(w.tytulProsty, s, caleWNazwie.has(s)) >= 0;

// ── spis ────────────────────────────────────────────────────────────────────────────────────────────────────────────
let obietnicaSpisu = null;
/** Spis wydarzeń, wczytywany raz – dopiero gdy któraś część strony go potrzebuje. */
export function spis() { return (obietnicaSpisu ??= wczytajSpis().catch(e => { obietnicaSpisu = null; throw e; })); }
async function wczytajSpis() {
  const d = await pobierz('wydarzenia.json');
  const pierwsze = d.tematy.map(([, opis]) => uprosc(opis).split(/[^a-z]/)[0]);
  const tematy = d.tematy.map(([kolor, opis], i) => ({
    kolor, opis, nazwa: opis.split(/[:,(]/)[0].trim(),
    klucz: pierwsze.indexOf(pierwsze[i]) === pierwsze.lastIndexOf(pierwsze[i]) ? pierwsze[i] : kolor.slice(1)      // w adresie strony
  }));
  const wgId = new Map();
  const wydarzenia = d.wydarzenia.map(([rok, m, dz, nazwa, data, tem, sym, rozmiar, pan, miejsca, strona = ''], nr) => {
    const w = {
      nr, rok, m, d: dz, nazwa, data, tematy: tem, temat: tematy[tem[0]], symbol: sym, rozmiar, panstwa: pan.map(i => d.panstwa[i]), strona,
      miejsca: miejsca.map(([id, n, lat, lng, region]) => ({ id, nazwa: n, lat, lng, region }))
    };
    w.id = w.miejsca[0].id;
    w.tytulProsty = uprosc([nazwa, ...w.panstwa, ...w.miejsca.map(x => x.nazwa)].join('\n'));
    w.dodatki = [...new Set([strona, ...w.miejsca.map(x => x.region)])].filter(Boolean).join('\n');
    w.dodatkiProste = uprosc(w.dodatki);
    for (const x of w.miejsca) wgId.set(x.id, w);
    return w;
  });
  // Rysunki symboli (wspolne/symbole.js) trafiają na stronę razem ze spisem
  const S = window.MojaMapaSymbole?.symbole ?? {};
  document.querySelector('#symbole').innerHTML = d.symbole.map((k, i) => `<symbol id="s${i}" viewBox="0 0 24 24" overflow="visible"><g class="sz-rys">${S[k]?.rysunek ?? '<circle cx="12" cy="12" r="6.5"/>'}</g></symbol>`).join('');
  return { wydarzenia, wgId, tematy, panstwa: [...new Set(wydarzenia.flatMap(w => w.panstwa))].sort((a, b) => a.localeCompare(b, 'pl')) };
}

// ── opisy ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const opisy = {}, dekady = new Map();                    // dekada → obietnica; gotowe dekady są w zbiorze poniżej
const gotoweDekady = new Set();
const dekada = rok => Math.floor(rok / 10) * 10;
export const opisyGotowe = rok => gotoweDekady.has(dekada(rok));
/** Opisy z dekady podanego roku (karta wydarzenia czeka tylko na swoją). */
export function wczytajOpisy(rok) {
  const d = dekada(rok);
  if (!dekady.has(d)) dekady.set(d, pobierz(`opisy/${d}.json`).then(o => { Object.assign(opisy, o); gotoweDekady.add(d); }, e => { dekady.delete(d); throw e; }));
  return dekady.get(d);
}
/** Wszystkie opisy – potrzebne dopiero wyszukiwarce. */
export async function wczytajWszystkieOpisy(wydarzenia) {
  const lata = [...new Set(wydarzenia.map(w => dekada(w.rok)))];
  await Promise.all(lata.map(wczytajOpisy));
  // uproszczenie opisów (16 MB) małymi porcjami, żeby strona się nie zacinała
  for (let i = 0; i < wydarzenia.length; i += 250) {
    for (const w of wydarzenia.slice(i, i + 250)) prosty(w);
    await new Promise(r => setTimeout(r));
  }
}
/** Opis miejsca: { opis, uwagi, zrodla }. */
export function opisMiejsca(id) {
  const o = opisy[id] ?? '';
  return Array.isArray(o) ? { opis: o[0], uwagi: o[1], zrodla: o[2] } : { opis: o, uwagi: '', zrodla: '' };
}
export const opisWydarzenia = w => [...new Set(w.miejsca.map(m => opisMiejsca(m.id).opis))].join('\n\n');
const prosty = w => w.opisProsty ?? (opisyGotowe(w.rok) ? (w.opisProsty = uprosc(opisWydarzenia(w))) : '');

export const pasuje = (w, slowa) => slowa.every(s => wNazwie(w, s) || znajdz(w.dodatkiProste, s, caleWOpisie(s)) >= 0 || znajdz(prosty(w), s, caleWOpisie(s)) >= 0);

/** Fragment stron, regionu albo opisu z pierwszym słowem, którego nie widać w wierszu (żeby było wiadomo, dlaczego wydarzenie jest na liście). */
export function fragmentOpisu(w, slowa) {
  const s = slowa.find(x => !wNazwie(w, x));
  if (!s) return '';
  let t = w.dodatki, i = znajdz(w.dodatkiProste, s, caleWOpisie(s));
  if (i < 0) { t = opisWydarzenia(w); i = znajdz(prosty(w), s, caleWOpisie(s)); }
  if (i < 0) return '';
  let a = Math.max(0, i - 60), b = Math.min(t.length, i + s.length + 90);
  if (a > 0) a = t.indexOf(' ', a) + 1;
  if (b < t.length) b = Math.max(i + s.length, t.lastIndexOf(' ', b));
  return (a > 0 ? '… ' : '') + t.slice(a, b) + (b < t.length ? ' …' : '');
}

// ── drobiazgi ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const esc = t => String(t).replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
/** Tekst jako HTML z podświetlonymi słowami zapytania. */
export function podswietl(tekst, slowa, opis = false) {
  if (!slowa.length) return esc(tekst);
  const t = uprosc(tekst), zakresy = [];
  for (const s of slowa) {
    const cale = opis ? caleWOpisie(s) : caleWNazwie.has(s);
    for (let i = znajdz(t, s, cale); i >= 0; i = znajdz(t, s, cale, i + s.length)) zakresy.push([i, i + s.length]);
  }
  zakresy.sort((a, b) => a[0] - b[0]);
  let html = '', k = 0;
  for (const [a, b] of zakresy) if (a >= k) { html += esc(tekst.slice(k, a)) + '<mark>' + esc(tekst.slice(a, b)) + '</mark>'; k = b; }
  return html + esc(tekst.slice(k));
}
export function odmiana(n, jeden, kilka, wiele) {
  const r = n % 10, s = n % 100;
  return n === 1 ? jeden : r >= 2 && r <= 4 && (s < 12 || s > 14) ? kilka : wiele;
}
export const liczba = n => n.toLocaleString('pl-PL', { useGrouping: 'always' });

export const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const DNI = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Adres strony do cytowania: przy pracy na komputerze (Live Server) – adres publiczny. */
export const adresPubliczny = pytanie => (/^(localhost|127\.|\[::1\]|192\.168\.)/.test(location.hostname) || location.protocol === 'file:' ? 'https://terrahistorica.github.io/archiwum/' : location.origin + location.pathname.replace(/index\.html$/, '')) + '?' + pytanie;
/** Gotowy przypis do pracy: tytuł, dział, adres i data dostępu. */
export function przypisDoPracy(tytul, pytanie) {
  const d = new Date();
  return `„${tytul.replace(/[„”]/g, z => (z === '„' ? '«' : '»'))}”, Terra Historica, Archiwum, ${adresPubliczny(pytanie)} (dostęp: ${d.getDate()} ${MIESIACE[d.getMonth()]} ${d.getFullYear()} r.).`;
}
