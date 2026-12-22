// Katalogi wspólne dla map – czytane z folderu projektu (tylko do odczytu):
//   wspolne/symbole.js → window.MojaMapaSymbole (symbole znaczników),
//   wspolne/ruchy.js   → window.MojaMapaRuchy   (rodzaje ruchów wojsk: wzór linii i grot).
// Plik jest czytany z dysku i uruchamiany jak zwykły skrypt (przez adres blob:), więc studio widzi
// dokładnie tę wersję, którą ma mapa – także zmiany zrobione przed chwilą w edytorze.

import { uchwytZeSciezki } from './folder.js';
import { dekoduj } from './pliki.js';

const probowano = new Map();     // plik → folder, z którego już próbowano (bez pliku nie próbujemy w kółko)

export async function wczytajKatalog(korzen, plik, globalna) {
  if (window[globalna]) return window[globalna];
  if (!korzen || probowano.get(plik) === korzen) return null;
  probowano.set(plik, korzen);
  try {
    const f = await (await uchwytZeSciezki(korzen, plik)).getFile();
    const adres = URL.createObjectURL(new Blob([dekoduj(new Uint8Array(await f.arrayBuffer())).tekst], { type: 'text/javascript' }));
    await new Promise(gotowe => {
      const s = document.createElement('script');
      s.src = adres;
      s.onload = s.onerror = gotowe;
      document.head.append(s);
    });
    URL.revokeObjectURL(adres);
  } catch (e) {
    console.warn(`Nie wczytano katalogu ${plik}:`, e);
  }
  return window[globalna] ?? null;
}
