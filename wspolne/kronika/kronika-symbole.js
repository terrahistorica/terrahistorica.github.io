// Studio – „Kronika”: animowane symbole znaczników.
//
// Znacznik w kronice rysuje się swoim symbolem z katalogu mapy (wspolne/symbole.js) – tym samym rysunkiem co na mapie
// (ciemny obrys + rysunek w kolorze znacznika), tylko większym. W swojej scenie symbol się porusza: każdy symbol ma
// przypisany rodzaj ruchu (np. skrzyżowane miecze „ścierają się” z iskrą przy uderzeniu, okręt kołysze się na fali,
// flaga powiewa, bomba spada, czołg ma odrzut po strzale). Ruchy to animacje CSS (kronika.css, sekcja „Symbole”).
// Wyglądu symboli na mapie to nie zmienia.

const NS = 'http://www.w3.org/2000/svg';
const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));

/** Rodzaj ruchu → symbole (każdy symbol katalogu ma swój ruch; nieznany symbol dostaje „oddech”). */
export const RUCHY = {
  starcie: ['bitwa', 'kopalnia'],
  wybuch: ['wybuch', 'atom', 'wulkan', 'dynamit', 'granat'],
  wstrzas: ['trzesienie', 'katastrofa', 'ruiny'],
  pekniecie: ['zerwanie', 'podzial', 'abdykacja'],
  spadanie: ['nalot', 'urna'],
  zestrzelenie: ['zestrzelenie'],
  desant: ['desant'],
  lot: ['lotnictwo', 'smiglowiec', 'lotnisko'],
  start: ['rakieta'],
  kolysanie: ['bitwa-morska', 'statek', 'lodz-podwodna', 'lotniskowiec', 'blokada', 'kotwica', 'mina'],
  tonie: ['zatopienie'],
  odrzut: ['czolg', 'dzialo', 'karabin', 'amunicja'],
  powiewanie: ['flaga', 'choragiew', 'kapitulacja', 'dwie-flagi', 'zajecie-bez-walk', 'jednostki'],
  plomien: ['powstanie', 'gaz', 'swieca'],
  blysk: ['energia', 'burza', 'elektrownia-cieplna', 'elektrownia-wodna', 'elektrownia-jadrowa', 'elektrownia-sloneczna', 'kobalt'],
  obrot: ['glob', 'warsztat', 'zmiana-rzadu', 'wymiana', 'panstwo-satelickie', 'platek', 'elektrownia-wiatrowa'],
  zaciskanie: ['okrazenie', 'oblezenie', 'lancuch', 'okupacja'],
  naprzod: ['ofensywa', 'inwazja', 'wkroczenie', 'but', 'pociag', 'ciezarowka', 'komandos', 'ucieczka', 'uchodzstwo', 'ciesnina', 'kanal', 'pomoc'],
  uderzenie: ['zdobycie', 'agresja', 'cios-w-plecy', 'wtopa'],
  odwrot: ['odwrot'],
  fale: ['radio', 'mikrofon', 'megafon', 'telefon', 'telegram', 'kamera', 'gazeta'],
  dzwon: ['alarm', 'szubienica', 'medal'],
  tyk: ['zegar'],
  lsnienie: ['stolica', 'gwiazda', 'wieniec', 'korona', 'puchar', 'bohater', 'diament', 'zloto', 'metale-rzadkie', 'stolica-panorama', 'pomysl', 'szpital'],
  moneta: ['moneta'],
  zalobny: ['masakra', 'cmentarz', 'trumna', 'oboz', 'wiezienie', 'komora-gazowa'],
  uscisk: ['uscisk', 'pakt', 'sojusz', 'trojpakt', 'rozmowy', 'stol', 'tlum'],
  podpis: ['pioro', 'traktat', 'rozkaz', 'plan', 'kultura', 'nauka', 'pobor', 'waga'],
  pracuje: ['przemysl', 'fabryka-czolgow', 'fabryka-samolotow', 'stocznia', 'huta', 'zaklady-chemiczne', 'fabryka-samochodow',
    'magazyn', 'firma-zagraniczna', 'szyb-naftowy', 'wegiel', 'ruda', 'uran', 'ropa'],
  rosniecie: ['kielek', 'gory', 'namiot', 'dom-dlugi', 'miasto', 'miasto-panorama', 'rzad'],
  wiatr: ['partyzanci', 'zboze', 'galazka'],
  skan: ['oko', 'lornetka', 'konspiracja', 'kompas'],
  celownik: ['zamach'],
  stop: ['zakaz', 'odrzucenie', 'wykluczenie', 'szlaban', 'klodka', 'granica'],
  pytajnik: ['pytajnik'],
  obrona: ['tarcza', 'twierdza', 'bunkier', 'okop', 'barykada', 'helm', 'most'],
  klucz: ['klucz']
};
const RUCH_SYMBOLU = new Map(Object.entries(RUCHY).flatMap(([r, lista]) => lista.map(s => [s, r])));
export const ruchSymbolu = klucz => RUCH_SYMBOLU.get(klucz) ?? 'oddech';

/**
 * Symbole złożone z dwóch części, które ruszają się osobno („starcie”): numery elementów rysunku
 * (ścieżka z kilkoma odcinkami „M” liczy się jako kilka elementów), punkty obrotu (rękojeści) i miejsce iskry.
 */
const CZESCI = {
  bitwa: { a: [0, 2, 4, 6], b: [1, 3, 5, 7], oa: [5, 19], ob: [19, 19], iskra: [12, 12] },
  kopalnia: { a: [0, 2], b: [1, 3], oa: [4, 20.6], ob: [20, 20.6], iskra: [12, 12.6] }
};

/** Elementy rysunku, ścieżki z kilkoma „M” rozdzielone na osobne odcinki (tylko polecenia bezwzględne). */
function elementyRysunku(rysunek) {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = rysunek;
  const wynik = [];
  for (const el of g.children) {
    const d = el.tagName === 'path' ? el.getAttribute('d') ?? '' : '';
    const odcinki = d && !/[a-z]/.test(d.replace(/[eE]/g, '')) ? d.trim().split(/(?=M)/).filter(s => s.trim()) : [d];
    if (odcinki.length > 1) {
      for (const o of odcinki) { const k = el.cloneNode(); k.setAttribute('d', o.trim()); wynik.push(k.outerHTML); }
    } else wynik.push(el.outerHTML);
  }
  return wynik;
}

const warstwy = rys => `<g class="sz-obrys">${rys}</g><g class="sz-rys">${rys}</g>`;
const ISKRA = 'M0 -6 L1.2 -1.6 L5.2 -3 L2 0 L5.2 3 L1.2 1.6 L0 6 L-1.2 1.6 L-5.2 3 L-2 0 L-5.2 -3 L-1.2 -1.6 Z';

/**
 * SVG symbolu do kroniki: rysunek z katalogu w grupie z animacją (rodzaj w atrybucie data-ruch).
 * Animacja działa, gdy element nadrzędny ma klasę „gra” (kronika.css).
 */
export function svgSymbolu(klucz, rysunek, kolor, px) {
  const ruch = ruchSymbolu(klucz);
  let tresc = warstwy(rysunek);
  const c = CZESCI[klucz];
  if (ruch === 'starcie' && c) {
    const el = elementyRysunku(rysunek);
    if (Math.max(...c.a, ...c.b) < el.length) {
      const czesc = (nr, o, kl) => `<g class="kz-czesc ${kl}" style="transform-origin:${o[0]}px ${o[1]}px">${warstwy(nr.map(i => el[i]).join(''))}</g>`;
      tresc = czesc(c.a, c.oa, 'kz-a') + czesc(c.b, c.ob, 'kz-b') +
        `<g transform="translate(${c.iskra[0]} ${c.iskra[1]})"><path class="kz-iskra" d="${ISKRA}"/></g>`;
    }
  }
  const dodatki = ['wybuch', 'fale', 'obrona', 'zaciskanie'].includes(ruch) ? '<circle class="kz-krag" cx="12" cy="12" r="9"/>'
    : ruch === 'spadanie' ? '<ellipse class="kz-uderzenie" cx="12" cy="23" rx="6" ry="1.6"/>' : '';
  return `<svg class="sz kz-svg" viewBox="-4 -4 32 32" width="${px}" height="${px}" style="color:${esc(kolor)}" data-ruch="${ruch}" aria-hidden="true">` +
    `${dodatki}<g class="kz-anim">${tresc}</g></svg>`;
}
