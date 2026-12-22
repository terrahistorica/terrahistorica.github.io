// Drobne funkcje używane w wielu miejscach studia.

// rozszerzenie → [etykieta w drzewie, klasa koloru, rodzaj podglądu]
const TYPY = {
  js: ['JS', 't-js', 'tekst'], mjs: ['JS', 't-js', 'tekst'],
  css: ['CSS', 't-css', 'tekst'],
  html: ['HTML', 't-html', 'tekst'], htm: ['HTML', 't-html', 'tekst'],
  json: ['JSON', 't-json', 'tekst'],
  geojson: ['GEO', 't-geo', 'tekst'],
  md: ['MD', 't-md', 'tekst'], txt: ['TXT', 't-md', 'tekst'], csv: ['CSV', 't-md', 'tekst'],
  gitignore: ['GIT', 't-md', 'tekst'], gitattributes: ['GIT', 't-md', 'tekst'], nojekyll: ['—', 't-md', 'tekst'],
  png: ['IMG', 't-img', 'obraz'], jpg: ['IMG', 't-img', 'obraz'], jpeg: ['IMG', 't-img', 'obraz'],
  gif: ['IMG', 't-img', 'obraz'], webp: ['IMG', 't-img', 'obraz'], ico: ['IMG', 't-img', 'obraz'],
  svg: ['SVG', 't-img', 'obraz'],
  pdf: ['PDF', 't-pdf', 'inne'],
  xlsx: ['XLS', 't-json', 'inne'], xls: ['XLS', 't-json', 'inne'],
  zip: ['ZIP', 't-inne', 'inne'],
  woff: ['FONT', 't-inne', 'inne'], woff2: ['FONT', 't-inne', 'inne'], ttf: ['FONT', 't-inne', 'inne']
};

export function rozszerzenie(nazwa) {
  const i = nazwa.lastIndexOf('.');
  return i >= 0 ? nazwa.slice(i + 1).toLowerCase() : '';
}

export function typPliku(nazwa) {
  const [etykieta, klasa, rodzaj] = TYPY[rozszerzenie(nazwa)] ?? ['•', 't-inne', 'inne'];
  return { etykieta, klasa, rodzaj };
}

const liczba = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 });

export function rozmiar(bajty) {
  if (bajty < 1024) return `${bajty} B`;
  if (bajty < 1024 * 1024) return `${liczba.format(bajty / 1024)} KB`;
  return `${liczba.format(bajty / 1024 / 1024)} MB`;
}

export function data(ms, { sekundy = false } = {}) {
  return new Date(ms).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: sekundy ? 'medium' : 'short' });
}

/** Zabezpiecza tekst przed wstawieniem do HTML. */
export function esc(tekst) {
  return String(tekst).replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
}
