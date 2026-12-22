// Dane do podglądu mapy, czytane prosto z dysku (przez uchwyt folderu projektu).
//
// Każdy plik jest pamiętany razem z datą zmiany: jeśli plik nie zmienił się na dysku, studio nie czyta go
// drugi raz. Po zapisie w edytorze (albo w VS Code) data się zmienia i mapa wczytuje nową wersję.

import { uchwytZeSciezki } from './folder.js';

export const FOLDER_LAT = 'mapa-historyczna/lata';
export const PLIK_PANSTW = 'mapa-historyczna/dane/panstwa.json';
export const PLIK_FLAG = 'mapa-historyczna/flagi/flagi.json';
export const FOLDER_FLAG = 'mapa-historyczna/flagi';
export const sciezkaRoku = rok => `${FOLDER_LAT}/${rok}.geojson`;

const LIMIT_LAT = 4;     // ile lat trzymać w pamięci (jeden rok po wczytaniu zajmuje kilkadziesiąt MB)

export function utworzDane() {
  let korzen = null;
  const pamiec = new Map();          // ścieżka → { lastModified, rozmiar, dane }

  function przytnijLata() {
    const lata = [...pamiec.keys()].filter(k => k.startsWith(FOLDER_LAT + '/'));
    while (lata.length > LIMIT_LAT) pamiec.delete(lata.shift());      // najdawniej używane wylatują pierwsze
  }

  /** Czyta i parsuje plik JSON; zwraca { dane, plik, zPamieci }. */
  async function czytajJson(sciezka) {
    const u = await uchwytZeSciezki(korzen, sciezka);
    const plik = await u.getFile();
    const p = pamiec.get(sciezka);
    if (p && p.lastModified === plik.lastModified && p.rozmiar === plik.size) {
      pamiec.delete(sciezka);           // przesuń na koniec kolejki (ostatnio używany)
      pamiec.set(sciezka, p);
      return { dane: p.dane, plik, zPamieci: true };
    }
    const dane = JSON.parse(await plik.text());
    pamiec.delete(sciezka);
    pamiec.set(sciezka, { lastModified: plik.lastModified, rozmiar: plik.size, dane });
    przytnijLata();
    return { dane, plik, zPamieci: false };
  }

  /** Czy plik jest już w pamięci w aktualnej wersji (bez czytania treści). */
  async function aktualnyWPamieci(sciezka) {
    const p = pamiec.get(sciezka);
    if (!p) return false;
    try {
      const plik = await (await uchwytZeSciezki(korzen, sciezka)).getFile();
      return p.lastModified === plik.lastModified && p.rozmiar === plik.size;
    } catch { return false; }
  }

  /** Lata, dla których jest plik lata/<rok>.geojson (posortowane). */
  async function dostepneLata() {
    let d = korzen;
    for (const c of FOLDER_LAT.split('/')) d = await d.getDirectoryHandle(c);
    const lata = [];
    for await (const nazwa of d.keys()) {
      const m = /^(\d{4})\.geojson$/.exec(nazwa);
      if (m) lata.push(+m[1]);
    }
    return lata.sort((a, b) => a - b);
  }

  const adresyFlag = new Map();
  /** Adres obrazka flagi (z dysku) do wstawienia w <img>, albo null. */
  async function adresFlagi(id) {
    if (!id) return null;
    if (adresyFlag.has(id)) return adresyFlag.get(id);
    try {
      const plik = await (await uchwytZeSciezki(korzen, `${FOLDER_FLAG}/${id}.png`)).getFile();
      const adres = URL.createObjectURL(plik);
      adresyFlag.set(id, adres);
      return adres;
    } catch {
      adresyFlag.set(id, null);
      return null;
    }
  }

  return {
    ustawKorzen(nowy) {
      korzen = nowy;
      pamiec.clear();
      for (const a of adresyFlag.values()) if (a) URL.revokeObjectURL(a);
      adresyFlag.clear();
    },
    czytajJson,
    aktualnyWPamieci,
    dostepneLata,
    adresFlagi
  };
}

// ---------- pomocnicze do panstwa.json i flagi.json ----------

/** Wpis z panstwa.json obowiązujący w danym roku (pierwszy pasujący – tak jak na mapie). */
export function wpisPanstwa(panstwa, gw, rok) {
  const lista = panstwa?.panstwa?.[gw];
  if (!Array.isArray(lista)) return null;
  return lista.find(w => (w.od ?? -Infinity) <= rok && rok <= (w.do ?? Infinity)) ?? null;
}

/** Lata wpisów danego państwa w panstwa.json, np. „2000–2026”. */
export function lataWpisow(panstwa, gw) {
  const lista = panstwa?.panstwa?.[gw];
  if (!Array.isArray(lista) || !lista.length) return '';
  const lata = new Set();
  let otwarte = false;
  for (const w of lista) {
    if (w.od == null || w.do == null) { otwarte = true; continue; }
    for (let r = w.od; r <= w.do; r++) lata.add(r);
  }
  if (otwarte) return 'także wpis bez lat (każdy rok)';
  const posort = [...lata].sort((a, b) => a - b);
  const zakresy = [];
  for (const r of posort) {
    const ost = zakresy.at(-1);
    if (ost && r === ost[1] + 1) ost[1] = r; else zakresy.push([r, r]);
  }
  return zakresy.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
}

/** Tekst źródła: "@klucz" → opis ze wspólnej listy źródeł. */
export function tekstZrodla(panstwa, zrodlo) {
  if (!zrodlo) return '';
  if (typeof zrodlo === 'string' && zrodlo.startsWith('@')) return panstwa?.zrodla?.[zrodlo.slice(1)] ?? zrodlo;
  return String(zrodlo);
}

/** Flaga kraju w danym roku – ta sama zasada co na mapie: okres obejmujący rok, inaczej najbliższy. */
export function flagaKraju(flagi, gw, rok) {
  const lista = flagi?.kraje?.[gw];
  if (!lista?.length) return null;
  let naj = null, odl = Infinity;
  for (const [od, doRoku, id] of lista) {
    if (od <= rok && rok <= doRoku) return id;
    const d = rok < od ? od - rok : rok - doRoku;
    if (d < odl) { odl = d; naj = id; }
  }
  return naj;
}

export const nazwaFlagi = (flagi, id) => flagi?.flagi?.find(f => f.id === id)?.nazwa ?? id;
