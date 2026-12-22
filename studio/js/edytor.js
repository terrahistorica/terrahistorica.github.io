// Edytor kodu – CodeMirror 5 (wczytywany z CDN jsDelivr w index.html).
// Jeden edytor na całe studio; każda karta ma własny „dokument” (tekst, historię cofania, kursor).

import { rozszerzenie } from './pomocnicze.js';

// Teksty okienek szukania i przechodzenia do wiersza – po polsku
export const FRAZY = {
  'Search:': 'Szukaj:',
  '(Use /re/ syntax for regexp search)': '(Enter – następne, Shift+Enter – poprzednie; wyrażenie regularne: /…/)',
  'Replace:': 'Zamień:',
  'Replace all:': 'Zamień wszystkie:',
  'Replace with:': 'Zamień na:',
  'With:': 'na:',
  'Replace?': 'Zamienić?',
  'Yes': 'Tak',
  'No': 'Nie',
  'All': 'Wszystkie',
  'Stop': 'Przerwij',
  'Jump to line:': 'Przejdź do wiersza:',
  '(Use line:column or scroll% syntax)': '(numer wiersza albo wiersz:kolumna)'
};

const TRYBY = {
  js: 'javascript', mjs: 'javascript',
  json: { name: 'javascript', json: true }, geojson: { name: 'javascript', json: true },
  css: 'css',
  html: 'htmlmixed', htm: 'htmlmixed',
  svg: 'xml', xml: 'xml',
  md: 'markdown'
};

/** Kolorowanie składni dla pliku (null = zwykły tekst). */
export const trybDlaPliku = nazwa => TRYBY[rozszerzenie(nazwa)] ?? null;

/** Czy plik trzeba sprawdzać jako JSON przed zapisem. */
export const czyPlikJson = nazwa => ['json', 'geojson'].includes(rozszerzenie(nazwa));

/** Tworzy edytor w podanym miejscu. Zwraca null, gdy biblioteka nie wczytała się z internetu. */
export function utworzEdytor(miejsce) {
  if (typeof window.CodeMirror === 'undefined') return null;
  return window.CodeMirror(miejsce, {
    theme: 'terra',
    lineNumbers: true,
    tabSize: 2,
    indentUnit: 2,
    indentWithTabs: false,
    lineWrapping: false,
    matchBrackets: true,
    autoCloseBrackets: true,
    styleActiveLine: true,
    foldGutter: true,
    gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
    phrases: FRAZY,
    extraKeys: {
      // Ctrl+S obsługuje studio (glowny.js) – działa też, gdy kursor nie jest w edytorze
      'Ctrl-H': 'replace',
      'Ctrl-G': 'jumpToLine',
      'F3': 'findNext',
      'Shift-F3': 'findPrev',
      'Ctrl-/': 'toggleComment',
      'Tab': cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.execCommand('insertSoftTab'),
      'Shift-Tab': 'indentLess'
    }
  });
}
