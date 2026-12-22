// Kopie zapasowe plików – robione automatycznie tuż przed każdym zapisem ze studia.
//
// Gdzie:  studio/_kopie/<ścieżka pliku>/<data>_<godzina>.<rozszerzenie>
//         np. studio/_kopie/mapa-historyczna/dane/panstwa.json/2026-12-21_14-03-22.json
// Ile:    najwyżej LIMIT_KOPII na jeden plik – przy kolejnej kopii najstarsza jest usuwana.
// Git:    folder _kopie ma własny plik .gitignore („ignoruj wszystko”), więc kopie nie trafią do repozytorium,
//         a główny .gitignore projektu zostaje bez zmian.

import { rozszerzenie } from './pomocnicze.js';
import { rowneBajty } from './pliki.js';

export const FOLDER_KOPII = 'studio/_kopie';
export const LIMIT_KOPII = 10;
const WZOR_NAZWY = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(-\d+)?(\.|$)/;
const GITIGNORE = '# Kopie zapasowe Studia Terra Historica – nie wysyłać do Gita\n*\n!.gitignore\n';

const dwie = n => String(n).padStart(2, '0');
function znacznikCzasu(d = new Date()) {
  return `${d.getFullYear()}-${dwie(d.getMonth() + 1)}-${dwie(d.getDate())}_${dwie(d.getHours())}-${dwie(d.getMinutes())}-${dwie(d.getSeconds())}`;
}

export function utworzKopie() {
  let korzen = null;

  async function folder(czesci, utworz) {
    let d = korzen;
    for (const c of czesci.filter(Boolean)) d = await d.getDirectoryHandle(c, { create: utworz });
    return d;
  }
  const folderKopiiPliku = (sciezka, utworz) => folder([...FOLDER_KOPII.split('/'), ...sciezka.split('/')], utworz);

  async function upewnijGitignore() {
    const d = await folder(FOLDER_KOPII.split('/'), true);
    try {
      await d.getFileHandle('.gitignore');
    } catch {
      const w = await (await d.getFileHandle('.gitignore', { create: true })).createWritable();
      await w.write(GITIGNORE);
      await w.close();
    }
  }

  /** Kopie danego pliku – od najnowszej. */
  async function lista(sciezka) {
    let d;
    try { d = await folderKopiiPliku(sciezka, false); } catch { return []; }
    const wynik = [];
    for await (const u of d.values()) {
      if (u.kind !== 'file' || !WZOR_NAZWY.test(u.name)) continue;
      const plik = await u.getFile();
      wynik.push({ nazwa: u.name, uchwyt: u, rozmiar: plik.size, data: plik.lastModified, sciezka: `${FOLDER_KOPII}/${sciezka}/${u.name}` });
    }
    return wynik.sort((a, b) => b.data - a.data || b.nazwa.localeCompare(a.nazwa));
  }

  /**
   * Zapisuje kopię obecnej wersji pliku (bajty z dysku). Jeśli najnowsza kopia jest identyczna – nie robi nowej.
   * Zwraca { sciezka, nowa } albo null (pliki w samym folderze kopii nie dostają kopii).
   */
  async function zrobKopie(sciezka, bajty) {
    if (sciezka === FOLDER_KOPII || sciezka.startsWith(FOLDER_KOPII + '/')) return null;
    await upewnijGitignore();
    const d = await folderKopiiPliku(sciezka, true);
    const dotychczasowe = await lista(sciezka);
    const ost = dotychczasowe[0];
    if (ost && ost.rozmiar === bajty.length && rowneBajty(new Uint8Array(await (await ost.uchwyt.getFile()).arrayBuffer()), bajty)) {
      return { sciezka: ost.sciezka, nowa: false };
    }
    const roz = rozszerzenie(sciezka.split('/').pop());
    const podstawa = znacznikCzasu();
    let nazwa = podstawa + (roz ? '.' + roz : '');
    for (let n = 2; dotychczasowe.some(k => k.nazwa === nazwa); n++) nazwa = `${podstawa}-${n}` + (roz ? '.' + roz : '');
    const w = await (await d.getFileHandle(nazwa, { create: true })).createWritable();
    try {
      await w.write(bajty);
      await w.close();
    } catch (e) {
      await w.abort().catch(() => {});
      throw e;
    }
    // najstarsze ponad limit – do kosza
    const wszystkie = await lista(sciezka);
    for (const stara of wszystkie.slice(LIMIT_KOPII)) await d.removeEntry(stara.nazwa).catch(() => {});
    return { sciezka: `${FOLDER_KOPII}/${sciezka}/${nazwa}`, nowa: true };
  }

  return {
    ustawKorzen(nowy) { korzen = nowy; },
    lista,
    zrobKopie
  };
}
