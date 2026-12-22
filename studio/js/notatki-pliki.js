// Notatki na dysku: każda notatka to plik studio/notatki/<nazwa>.md
//
// Na górze pliku jest krótki blok z danymi (między liniami ---), pod nim treść w Markdown:
//
//   ---
//   tytul: Sprawdzić granicę Litwy
//   rok: 1939
//   panstwo: 368 (Lithuania)
//   status: do zrobienia
//   tagi: granice, źródła
//   utworzono: 2026-12-21 14:03
//   zmieniono: 2026-12-21 14:05
//   ---
//
//   Treść notatki – **pogrubienie**, listy, [linki](https://…)
//
// Wszystkie pola bloku są opcjonalne. Plik .md bez bloku też jest notatką (tytuł = nazwa pliku).
// Pliki można spokojnie edytować także w VS Code – studio wczyta zmiany przy powrocie do okna.

import { rozszerzenie } from './pomocnicze.js';
import { dekoduj, bajtyDoZapisu } from './pliki.js';

export const FOLDER_NOTATEK = 'studio/notatki';

const dwie = n => String(n).padStart(2, '0');
export function teraz(d = new Date()) {
  return `${d.getFullYear()}-${dwie(d.getMonth() + 1)}-${dwie(d.getDate())} ${dwie(d.getHours())}:${dwie(d.getMinutes())}`;
}

/** Tekst pliku → notatka. */
export function parsujNotatke(tekst, nazwaPliku = '') {
  const t = tekst.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---[ \t]*(\n|$)/.exec(t);
  const meta = {};
  let tresc = t;
  if (m) {
    for (const linia of m[1].split('\n')) {
      const i = linia.indexOf(':');
      if (i > 0) meta[linia.slice(0, i).trim().toLowerCase()] = linia.slice(i + 1).trim();
    }
    tresc = t.slice(m[0].length).replace(/^\n/, '');
  }
  const panstwo = /^(\d+)\s*(?:\((.*)\))?\s*$/.exec(meta.panstwo ?? meta['państwo'] ?? '');
  const status = (meta.status ?? '').toLowerCase();
  return {
    tytul: meta.tytul ?? meta['tytuł'] ?? nazwaPliku.replace(/\.md$/i, ''),
    rok: /^-?\d{1,4}$/.test(meta.rok ?? '') ? +meta.rok : null,
    gw: panstwo ? panstwo[1] : null,
    nazwaPanstwa: panstwo?.[2]?.trim() ?? '',
    status: status.includes('zrobione') && !status.includes('do') ? 'zrobione' : status.includes('do zrobienia') || status === 'do-zrobienia' ? 'do-zrobienia' : null,
    tagi: (meta.tagi ?? '').split(',').map(s => s.trim()).filter(Boolean),
    utworzono: meta.utworzono ?? '',
    zmieniono: meta.zmieniono ?? '',
    tresc
  };
}

/** Notatka → tekst pliku. */
export function zbudujNotatke(n) {
  const jednaLinia = s => String(s ?? '').replace(/\s*\n\s*/g, ' ').trim();
  const linie = ['---', `tytul: ${jednaLinia(n.tytul) || 'Bez tytułu'}`];
  if (n.rok != null) linie.push(`rok: ${n.rok}`);
  if (n.gw) linie.push(`panstwo: ${n.gw}${n.nazwaPanstwa ? ` (${jednaLinia(n.nazwaPanstwa).replace(/[()]/g, '')})` : ''}`);
  if (n.status) linie.push(`status: ${n.status === 'zrobione' ? 'zrobione' : 'do zrobienia'}`);
  if (n.tagi?.length) linie.push(`tagi: ${n.tagi.map(jednaLinia).join(', ')}`);
  linie.push(`utworzono: ${n.utworzono || teraz()}`, `zmieniono: ${n.zmieniono || teraz()}`, '---', '');
  return linie.join('\n') + String(n.tresc ?? '').replace(/\s+$/, '') + '\n';
}

/** Nazwa pliku z tytułu: „1939-sprawdzic-granice-litwy.md” (bez polskich znaków i spacji). */
export function nazwaPlikuDla(n, zajete) {
  const slug = String(n.tytul || 'notatka')
    .toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'notatka';
  const podstawa = (n.rok != null ? `${n.rok}-` : '') + slug;
  let nazwa = `${podstawa}.md`;
  for (let i = 2; zajete.has(nazwa.toLowerCase()); i++) nazwa = `${podstawa}-${i}.md`;
  return nazwa;
}

export function utworzPlikiNotatek({ kopie }) {
  let korzen = null;

  async function folder(utworz) {
    let d = korzen;
    for (const c of FOLDER_NOTATEK.split('/')) d = await d.getDirectoryHandle(c, { create: utworz });
    return d;
  }

  /** Wszystkie notatki z folderu (bez treści plików innych niż .md). */
  async function wczytajWszystkie() {
    let d;
    try { d = await folder(false); } catch { return []; }
    const wynik = [];
    for await (const u of d.values()) {
      if (u.kind !== 'file' || rozszerzenie(u.name) !== 'md') continue;
      const plik = await u.getFile();
      const { tekst } = dekoduj(new Uint8Array(await plik.arrayBuffer()));
      wynik.push({ ...parsujNotatke(tekst, u.name), plik: u.name, lastModified: plik.lastModified });
    }
    return wynik;
  }

  /**
   * Zapisuje notatkę. Nowa (bez n.plik) dostaje nazwę pliku z tytułu. Przed nadpisaniem – kopia zapasowa.
   * Zwraca { plik, lastModified } albo rzuca błąd; { konflikt: true }, gdy plik zmienił się na dysku.
   */
  async function zapisz(n, { mimoZmian = false } = {}) {
    const d = await folder(true);
    let nazwa = n.plik, uchwyt;
    if (!nazwa) {
      const zajete = new Set();
      for await (const k of d.keys()) zajete.add(k.toLowerCase());
      nazwa = nazwaPlikuDla(n, zajete);
      uchwyt = await d.getFileHandle(nazwa, { create: true });
    } else {
      uchwyt = await d.getFileHandle(nazwa, { create: true });
      const naDysku = await uchwyt.getFile();
      if (!mimoZmian && n.lastModified && naDysku.lastModified !== n.lastModified && naDysku.size > 0) return { konflikt: true };
      if (naDysku.size > 0) await kopie.zrobKopie(`${FOLDER_NOTATEK}/${nazwa}`, new Uint8Array(await naDysku.arrayBuffer()));
    }
    const w = await uchwyt.createWritable();
    try {
      await w.write(bajtyDoZapisu(zbudujNotatke(n)));
      await w.close();
    } catch (e) {
      await w.abort().catch(() => {});
      throw e;
    }
    return { plik: nazwa, lastModified: (await uchwyt.getFile()).lastModified };
  }

  /** Usuwa plik notatki – najpierw kopia zapasowa (da się odzyskać z studio/_kopie). */
  async function usun(plik) {
    const d = await folder(false);
    const u = await d.getFileHandle(plik);
    const bajty = new Uint8Array(await (await u.getFile()).arrayBuffer());
    const kopia = await kopie.zrobKopie(`${FOLDER_NOTATEK}/${plik}`, bajty);
    await d.removeEntry(plik);
    return kopia;
  }

  return {
    ustawKorzen(nowy) { korzen = nowy; },
    wczytajWszystkie,
    zapisz,
    usun
  };
}
