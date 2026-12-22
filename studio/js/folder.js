// Połączenie z folderem projektu (File System Access API) i zapamiętanie go w IndexedDB.
//
// Przeglądarka nie pozwala stronie samej zajrzeć na dysk: folder trzeba raz wskazać w okienku wyboru.
// Studio zapisuje „uchwyt” do tego folderu w pamięci przeglądarki (IndexedDB), więc następnym razem
// wystarczy jedno kliknięcie „Wznów dostęp” zamiast wybierania folderu od nowa.

const BAZA = 'studio-terra-historica';
const MAGAZYN = 'uchwyty';
const KLUCZ = 'projekt';

function otworzBaze() {
  return new Promise((ok, blad) => {
    const z = indexedDB.open(BAZA, 1);
    z.onupgradeneeded = () => z.result.createObjectStore(MAGAZYN);
    z.onsuccess = () => ok(z.result);
    z.onerror = () => blad(z.error);
  });
}

async function operacja(tryb, dzialanie) {
  const baza = await otworzBaze();
  try {
    return await new Promise((ok, blad) => {
      const t = baza.transaction(MAGAZYN, tryb);
      const zadanie = dzialanie(t.objectStore(MAGAZYN));
      t.oncomplete = () => ok(zadanie?.result);
      t.onerror = () => blad(t.error);
      t.onabort = () => blad(t.error);
    });
  } finally {
    baza.close();
  }
}

/** Uchwyt folderu zapamiętany przy poprzedniej wizycie (albo undefined). */
export const wczytajZapamietany = () => operacja('readonly', m => m.get(KLUCZ));
export const zapamietaj = uchwyt => operacja('readwrite', m => m.put(uchwyt, KLUCZ));
export const zapomnij = () => operacja('readwrite', m => m.delete(KLUCZ));

/** Czy przeglądarka umie łączyć się z folderami (Chrome i Edge – tak, Firefox i Safari – nie). */
export const obslugiwane = () => 'showDirectoryPicker' in window;

// Studio prosi od razu o odczyt i zapis, żeby w kolejnych etapach (zapisywanie plików)
// nie trzeba było zgadzać się drugi raz. W etapie 1 nic nie jest zapisywane.
const TRYB = { mode: 'readwrite' };

export async function maDostep(uchwyt) {
  return (await uchwyt.queryPermission(TRYB)) === 'granted';
}

/** Prośba o dostęp – działa tylko po kliknięciu (Chrome wymaga gestu użytkownika). */
export async function poprosODostep(uchwyt) {
  return (await uchwyt.requestPermission(TRYB)) === 'granted';
}

/** Okienko wyboru folderu. Rzuca AbortError, gdy użytkownik kliknie „Anuluj”. */
export function wybierzFolder() {
  return window.showDirectoryPicker({ id: 'terra-historica', startIn: 'desktop', ...TRYB });
}

/** Zwraca listę brakujących podfolderów, po których rozpoznajemy folder moja-mapa (pusta = OK). */
export async function sprawdzCzyProjekt(uchwyt) {
  const brak = [];
  for (const nazwa of ['mapa-historyczna', 'wspolne']) {
    try { await uchwyt.getDirectoryHandle(nazwa); } catch { brak.push(nazwa); }
  }
  return brak;
}

/** Czy folder nadal istnieje i da się go czytać (mógł zostać przeniesiony albo usunięty). */
export async function czyDostepny(uchwyt) {
  try {
    for await (const _ of uchwyt.keys()) break;
    return true;
  } catch {
    return false;
  }
}

/** Uchwyt pliku ze ścieżki względnej, np. "mapa-historyczna/lata/1939.geojson". */
export async function uchwytZeSciezki(korzen, sciezka) {
  const czesci = sciezka.split('/');
  let folder = korzen;
  for (const c of czesci.slice(0, -1)) folder = await folder.getDirectoryHandle(c);
  return folder.getFileHandle(czesci.at(-1));
}
