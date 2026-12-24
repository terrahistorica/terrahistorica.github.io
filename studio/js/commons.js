// Studio – szukanie zdjęć w Wikimedia Commons (etap 15). Pokazuje tylko pliki z wolną licencją.
// Zapytanie (wpisane słowa) idzie wprost z przeglądarki do commons.wikimedia.org; nic więcej nie jest wysyłane.
const API = 'https://commons.wikimedia.org/w/api.php';
const WOLNE = /^(cc0|cc[ -]by([ -]sa)?([ -]?\d|$)|public domain|pd([ -]|$)|no restrictions|copyrighted free use)/i;
const SZEROKOSC = 1920;                    // większe zdjęcia i pliki TIFF pobierane są w tej szerokości

const zwykly = html => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
const skroc = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
export const czyWolna = licencja => WOLNE.test(String(licencja ?? '').trim());
export function licencjaPl(l) {
  const s = String(l ?? '').trim();
  if (/^(public domain|pd([ -]|$))/i.test(s)) return 'domena publiczna';
  if (/^no restrictions/i.test(s)) return 'bez ograniczeń praw autorskich';
  return s;
}
export function autorPl(a) {
  const s = zwykly(a);
  return !s || /unknown|nieznan|anonym/i.test(s) ? 'autor nieznany' : skroc(s, 110);
}
/** Podpis źródła jak w kronikach: „autor · Wikimedia Commons, licencja”. */
export const tekstZrodla = w => `${w.autor} · Wikimedia Commons, ${w.licencja}`;

async function zapytaj(parametry) {
  const r = await fetch(`${API}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...parametry })}`);
  if (!r.ok) throw new Error(r.status === 429 ? 'Commons prosi o chwilę przerwy – spróbuj za minutę' : `Commons odpowiada błędem ${r.status}`);
  const j = await r.json();
  if (j.error) throw new Error(j.error.info ?? 'błąd Commons');
  return j;
}
function wynik(p) {
  const i = p.imageinfo?.[0], m = i?.extmetadata ?? {};
  if (!i || !/^image\/(jpeg|png|webp|tiff|gif)/.test(i.mime ?? '')) return null;
  return { tytul: p.title, nazwa: p.title.replace(/^[^:]+:/, '').replace(/\.[^.]+$/, ''), mini: i.thumburl, strona: i.descriptionurl, szer: i.width, wys: i.height,
    autor: autorPl(m.Artist?.value), licencjaOryg: m.LicenseShortName?.value ?? '', licencja: licencjaPl(m.LicenseShortName?.value),
    opis: skroc(zwykly(m.ImageDescription?.value), 220), data: skroc(zwykly(m.DateTimeOriginal?.value), 40) };
}
/** Szukanie: { wyniki: [{ tytul, nazwa, mini, strona, autor, licencja, opis, data, szer, wys }], dalej: numer|null, pominiete }. */
export async function szukajZdjec(fraza, od = 0) {
  const j = await zapytaj({ generator: 'search', gsrsearch: `${fraza} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '24', gsroffset: String(od),
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '330', iiextmetadatalanguage: 'pl' });
  const wszystkie = (j.query?.pages ?? []).sort((a, b) => a.index - b.index).map(wynik).filter(Boolean);
  const wyniki = wszystkie.filter(w => czyWolna(w.licencjaOryg));
  return { wyniki, pominiete: wszystkie.length - wyniki.length, dalej: j.continue?.gsroffset ?? null };
}
/** Pobiera zdjęcie: { bajty, rozszerzenie }. */
export async function pobierzZdjecie(w) {
  const j = await zapytaj({ titles: w.tytul, prop: 'imageinfo', iiprop: 'url|size|mime', iiurlwidth: String(SZEROKOSC) });
  const i = j.query?.pages?.[0]?.imageinfo?.[0];
  if (!i) throw new Error('nie ma już tego pliku na Commons');
  const oryginal = i.width <= SZEROKOSC && /^image\/(jpeg|png|webp|gif)$/.test(i.mime);
  const r = await fetch(oryginal ? i.url : i.thumburl);
  if (!r.ok) throw new Error(r.status === 429 ? 'Commons prosi o chwilę przerwy – spróbuj za minutę' : `błąd pobierania ${r.status}`);
  const typ = (r.headers.get('content-type') ?? '').split(';')[0];
  const rozszerzenie = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[typ];
  if (!rozszerzenie) throw new Error('nieznany rodzaj pliku');
  return { bajty: new Uint8Array(await r.arrayBuffer()), rozszerzenie };
}

/** Szukanie filmów i nagrań: { wyniki: [{ tytul, nazwa, adres, strona, autor, licencja, opis, czas (s), film }] }. Grają wprost z Commons, bez pobierania. */
export async function szukajNagran(fraza, rodzaj = 'audio') {
  const j = await zapytaj({ generator: 'search', gsrsearch: `${fraza} filetype:${rodzaj}`, gsrnamespace: '6', gsrlimit: '20',
    prop: 'videoinfo', viprop: 'url|size|mime|derivatives|extmetadata', viextmetadatalanguage: 'pl' });
  const wyniki = (j.query?.pages ?? []).sort((a, b) => a.index - b.index).map(p => {
    const i = p.videoinfo?.[0], m = i?.extmetadata ?? {};
    if (!i || !czyWolna(m.LicenseShortName?.value)) return null;
    const vp9 = (i.derivatives ?? []).filter(d => /\.webm$/.test(d.src ?? '') && d.height).sort((a, b) => a.height - b.height);
    const adres = rodzaj === 'video' ? (vp9.find(d => d.height >= 400) ?? vp9.at(-1))?.src ?? i.url : i.url;
    return { tytul: p.title, nazwa: p.title.replace(/^[^:]+:/, '').replace(/\.[^.]+$/, ''), adres: String(adres).replace(/\?.*$/, ''), strona: i.descriptionurl, film: rodzaj === 'video',
      autor: autorPl(m.Artist?.value), licencja: licencjaPl(m.LicenseShortName?.value), opis: skroc(zwykly(m.ImageDescription?.value), 220), czas: Math.round(i.duration ?? 0) };
  }).filter(Boolean);
  return { wyniki };
}
