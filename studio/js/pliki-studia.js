// Wspólne drobiazgi dla zakładek etapu 9c (Dane, Źródła, Quizy, Import i eksport, Zadania):
// odczyt JSON / tekstu z folderu projektu, zapis JSON z kopią zapasową, lista plików folderu, pobieranie pliku.

import { uchwytZeSciezki } from './folder.js';
import { dekoduj, bajtyDoZapisu } from './pliki.js';

/** Format plików studia i mapy: wcięcie 1 spacja + znak nowej linii na końcu (jak obiekty/<rok>.json). */
export const tekstJson = obj => JSON.stringify(obj, null, 1) + '\n';

/** Tekst pliku albo null, gdy go nie ma. */
export async function czytajTekstZ(korzen, sciezka) {
  try {
    const plik = await (await uchwytZeSciezki(korzen, sciezka)).getFile();
    return { tekst: dekoduj(new Uint8Array(await plik.arrayBuffer())).tekst, plik };
  } catch (e) {
    if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') return null;
    throw e;
  }
}

/** JSON z pliku albo null, gdy go nie ma (uszkodzony plik = błąd z nazwą pliku). */
export async function czytajJsonZ(korzen, sciezka) {
  const t = await czytajTekstZ(korzen, sciezka);
  if (!t) return null;
  try { return { dane: JSON.parse(t.tekst), plik: t.plik }; } catch (e) {
    throw new Error(`plik ${sciezka} jest uszkodzony (${e.message})`);
  }
}

/** Folder (tworzy brakujące, gdy utworz = true). */
export async function folderZ(korzen, sciezka, utworz = false) {
  let d = korzen;
  for (const c of sciezka.split('/').filter(Boolean)) d = await d.getDirectoryHandle(c, { create: utworz });
  return d;
}

/** Pliki folderu: [{ nazwa, uchwyt }] (posortowane); brak folderu = pusta lista. */
export async function plikiFolderu(korzen, sciezka, filtr = () => true) {
  const wynik = [];
  try {
    for await (const [nazwa, u] of (await folderZ(korzen, sciezka)).entries()) if (u.kind === 'file' && filtr(nazwa)) wynik.push({ nazwa, uchwyt: u });
  } catch (e) {
    if (e.name !== 'NotFoundError' && e.name !== 'TypeMismatchError') throw e;
  }
  return wynik.sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl', { numeric: true }));
}

/** Podfoldery folderu (nazwy, posortowane). */
export async function podfoldery(korzen, sciezka) {
  const wynik = [];
  try {
    for await (const [nazwa, u] of (await folderZ(korzen, sciezka)).entries()) if (u.kind === 'directory') wynik.push(nazwa);
  } catch (e) {
    if (e.name !== 'NotFoundError' && e.name !== 'TypeMismatchError') throw e;
  }
  return wynik.sort((a, b) => a.localeCompare(b, 'pl', { numeric: true }));
}

/** Zapis tekstu (foldery tworzone same); poprzednia wersja trafia do kopii zapasowych studia. */
export async function zapiszTekstZKopia(korzen, kopie, sciezka, tekst) {
  const czesci = sciezka.split('/');
  const d = await folderZ(korzen, czesci.slice(0, -1).join('/'), true);
  const nazwa = czesci.at(-1);
  let stary = null;
  try { stary = await (await d.getFileHandle(nazwa)).getFile(); } catch { /* nowy plik */ }
  if (stary?.size) await kopie.zrobKopie(sciezka, new Uint8Array(await stary.arrayBuffer()));
  const w = await (await d.getFileHandle(nazwa, { create: true })).createWritable();
  try {
    await w.write(bajtyDoZapisu(tekst));
    await w.close();
  } catch (e) {
    await w.abort().catch(() => {});
    throw e;
  }
  return (await (await d.getFileHandle(nazwa)).getFile()).lastModified;
}
export const zapiszJsonZKopia = (korzen, kopie, sciezka, obj) => zapiszTekstZKopia(korzen, kopie, sciezka, tekstJson(obj));

/** Usuwa plik (najpierw kopia zapasowa). */
export async function usunZKopia(korzen, kopie, sciezka) {
  const czesci = sciezka.split('/');
  const d = await folderZ(korzen, czesci.slice(0, -1).join('/'));
  const plik = await (await d.getFileHandle(czesci.at(-1))).getFile();
  const kopia = await kopie.zrobKopie(sciezka, new Uint8Array(await plik.arrayBuffer()));
  await d.removeEntry(czesci.at(-1));
  return kopia;
}

/** Pobranie pliku przez przeglądarkę (trafia do folderu „Pobrane”). */
export function pobierz(nazwa, zawartosc, typ = 'application/octet-stream') {
  const blob = zawartosc instanceof Blob ? zawartosc : new Blob([zawartosc], { type: typ });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nazwa;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ---------- obiekty mapy (mapa-historyczna/dane) ----------
export const PLIK_INDEKSU = 'mapa-historyczna/dane/obiekty.json';
export const FOLDER_DANYCH = 'mapa-historyczna/dane';

/** Indeks obiektów (kategorie, państwa, kształty, pliki lat). */
export async function wczytajIndeks(korzen) {
  const w = await czytajJsonZ(korzen, PLIK_INDEKSU);
  if (!w) throw new Error(`nie ma pliku ${PLIK_INDEKSU}`);
  return w.dane;
}

/** Lata, dla których indeks ma plik obiektów (posortowane). */
export function lataIndeksu(indeks) {
  const lata = new Set();
  for (const p of indeks?.pliki ?? []) for (let r = p.od; r <= p.do; r++) lata.add(r);
  return [...lata].sort((a, b) => a - b);
}

/** Plik obiektów roku: { sciezka, obiekty, brak } (sciezka null = rok bez wpisu w indeksie; brak = pliku nie ma na dysku). */
export async function obiektyRokuZ(korzen, indeks, rok) {
  const p = (indeks?.pliki ?? []).find(x => x.od <= rok && rok <= x.do);
  if (!p) return { sciezka: null, obiekty: [] };
  const sciezka = `${FOLDER_DANYCH}/${p.plik}`;
  const w = await czytajJsonZ(korzen, sciezka);
  return { sciezka, obiekty: w?.dane?.obiekty ?? [], brak: !w };
}

/** Nazwy kategorii: id → nazwa. */
export const nazwyKategorii = indeks => new Map((indeks?.kategorie ?? []).map(k => [k.id, k.nazwa ?? k.id]));

export const NAZWY_TYPOW = { znacznik: 'Wydarzenie (znacznik)', ruch: 'Ruch wojsk', deportacja: 'Deportacja', obszar: 'Obszar' };
export const IKONY_TYPOW = { znacznik: '📍', ruch: '➜', deportacja: '⇢', obszar: '▦' };

/** Rok na start zakładki: ten, który był ostatnio na mapie w studiu (jeśli jest na liście), inaczej najnowszy. */
export function rokStartowy(lata) {
  let r = null;
  try { r = JSON.parse(localStorage.getItem('studio:mapa'))?.rok; } catch { /* brak */ }
  return lata.includes(r) ? r : lata.at(-1) ?? null;
}

/** Pole <select> z latami (wartość = rok). */
export function opcjeLat(lata, wybrany) {
  return lata.map(r => `<option value="${r}"${r === wybrany ? ' selected' : ''}>${r}</option>`).join('');
}

/** „3 obiekty”, „5 obiektów”, „1 obiekt” – formy liczby mnogiej. */
export function odmiana(n, [jeden, dwa, piec]) {
  const d = n % 10, s = n % 100;
  return `${n.toLocaleString('pl-PL')} ${n === 1 ? jeden : d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? dwa : piec}`;
}

/** Dzisiejsza data RRRR-MM-DD (czas lokalny). */
export function dzis(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
