// Lista quizów i krzyżówek: pliki quizy/dane/*.json. Nazwy są w spisie quizy/dane/spis.json, a na stronie w internecie
// także na liście plików repozytorium – dzięki temu nowy plik dodany na GitHubie widać bez zmiany spisu.
export const REPO = 'terrahistorica/terrahistorica.github.io';
export const GALAZ = 'main';
export const FOLDER = 'quizy/dane';
const baza = new URL('../dane/', import.meta.url);
export const dobraNazwa = n => /^(quiz|krzyzowka)-[a-z0-9-]+\.json$/.test(n);

/** Nazwy plików. zGithuba – sprawdź też listę w repozytorium (domyślnie tylko na stronie w internecie). */
export async function nazwyPlikow({ zGithuba = location.hostname.endsWith('github.io') } = {}) {
  let n = [];
  try {
    const o = await fetch(new URL('spis.json', baza), { cache: 'no-cache' });
    if (o.ok) n = (await o.json()).pliki ?? [];
  } catch { /* brak spisu */ }
  if (zGithuba) {
    try {
      const o = await fetch(`https://api.github.com/repos/${REPO}/contents/${FOLDER}?ref=${GALAZ}`);
      if (o.ok) n = (await o.json()).map(x => x.name);
    } catch { /* limit zapytań albo brak sieci – zostaje spis */ }
  }
  return [...new Set(n)].filter(dobraNazwa).sort();
}

export async function wczytaj(nazwa) {
  if (!dobraNazwa(nazwa)) throw new Error('zła nazwa pliku');
  const o = await fetch(new URL(nazwa, baza), { cache: 'no-cache' });
  if (!o.ok) throw new Error(o.status === 404 ? 'pliku nie ma na stronie (po zapisie na GitHubie pojawia się po 1–2 minutach)' : `HTTP ${o.status}`);
  return sprawdzDane(await o.json());
}

/** Kontrola pliku – uszkodzony plik nie może zepsuć strony. Zwraca dane z polem „rodzaj”. */
export function sprawdzDane(d) {
  const zle = t => { throw new Error(t); };
  if (!d || typeof d.tytul !== 'string') zle('brak tytułu');
  if (Array.isArray(d.pytania)) {
    if (!d.pytania.length) zle('brak pytań');
    d.pytania.forEach((p, i) => {
      if (!p?.pytanie || !Array.isArray(p.odpowiedzi) || p.odpowiedzi.length < 2 || typeof p.odpowiedzi[p.poprawna] !== 'string') zle(`błąd w pytaniu ${i + 1}`);
    });
    return { ...d, rodzaj: 'quiz' };
  }
  const liczba = n => Number.isInteger(n) && n >= 0 && n <= 40;
  if (!Array.isArray(d.wpisy) || !d.wpisy.length || !liczba(d.szer) || !liczba(d.wys)) zle('to nie jest quiz ani krzyżówka');
  const kratki = new Set();
  for (const w of d.wpisy) {
    if (!/^[A-ZĄĆĘŁŃÓŚŹŻ]{2,40}$/.test(w.slowo) || !liczba(w.r) || !liczba(w.k) || !['h', 'v'].includes(w.kier) || !Array.isArray(w.pole)) zle('uszkodzona krzyżówka');
    [...w.slowo].forEach((_, i) => kratki.add(`${w.r + (w.kier === 'v' ? i : 0)},${w.k + (w.kier === 'h' ? i : 0)}`));
  }
  const pola = d.hasloPola ?? [];
  if (pola.some(p => !kratki.has(String(p))) || (d.haslo ?? '').replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, '').length !== pola.length) zle('uszkodzone hasło krzyżówki');
  return { ...d, rodzaj: 'krzyzowka' };
}
