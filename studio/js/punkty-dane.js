// Punkty (etap 6) i rysunki (etap 7) – dane.
//
// Na mapie punkty to „znaczniki” w plikach mapa-historyczna/dane/obiekty/<rok>.json (typ: "znacznik").
// Studio NIE zmienia ich od razu. Każda zmiana trafia najpierw do pliku roboczego studio/punkty/<rok>.json:
//
//   { "rok": 1942, "opis": "…", "punkty": [ { …pola znacznika…, "studio": "nowy" | "poprawka" | "usuniecie" } ] }
//
//   nowy      – nowy punkt (dostaje własne id),
//   poprawka  – zmieniona wersja punktu z mapy (to samo id co na mapie),
//   usuniecie – punkt z mapy do usunięcia (to samo id).
//
// Dopiero „➡ Przenieś na mapę” wpisuje zmiany do pliku mapy: z podglądem zmian i kopią zapasową,
// w tym samym formacie co plik (wcięcie 1 spacja), więc podgląd pokazuje tylko zmienione punkty.
// Przeniesione wpisy znikają z pliku roboczego (pusty plik roboczy jest usuwany – też z kopią).
//
// Ten sam mechanizm obsługuje rysunki (etap 7): ruchy wojsk, deportacje i obszary – plik roboczy
// studio/rysunki/<rok>.json z listą "obiekty" (utworzDanePunktow({ folder, klucz, typy })).

import { uchwytZeSciezki } from './folder.js';
import { dekoduj, bajtyDoZapisu } from './pliki.js';

export const FOLDER_PUNKTOW = 'studio/punkty';
export const PLIK_INDEKSU = 'mapa-historyczna/dane/obiekty.json';
const FOLDER_DANYCH = 'mapa-historyczna/dane';
export const sciezkaRoboczych = (rok, folder = FOLDER_PUNKTOW) => `${folder}/${rok}.json`;

/** Kolejność pól nowego obiektu – taka jak w plikach mapy (dla każdego typu). */
const KOLEJNOSC_TYPOW = {
  znacznik: ['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'miejsceRegion', 'lat', 'lng',
    'kolor', 'symbol', 'rozmiar', 'opis', 'panstwa', 'zrodloInformacji'],
  ruch: ['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'miejsceRegion', 'strona', 'pkt', 'kolor', 'rodzajRuchu',
    'grubosc', 'opis', 'panstwa', 'trasa', 'zrodloInformacji'],
  deportacja: ['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'strona', 'liczba', 'pkt', 'kolor', 'grubosc',
    'opis', 'panstwa', 'trasa', 'zrodloInformacji'],
  obszar: ['rok', 'rokDo', 'id', 'kat', 'typ', 'nazwa', 'data', 'zaleznyOd', 'status', 'kolor', 'kolor2', 'krycie', 'wzor',
    'kontur', 'geo', 'panstwa', 'opis', 'zrodloInformacji']
};
const kolejnosc = typ => KOLEJNOSC_TYPOW[typ] ?? KOLEJNOSC_TYPOW.znacznik;

/** Pola, które studio pozwala zmieniać w formularzu (reszta pól z pliku zostaje bez zmian). */
export const POLA_FORMULARZA = ['nazwa', 'data', 'miejsceRegion', 'kat', 'panstwa', 'opis', 'zrodloInformacji',
  'symbol', 'kolor', 'rozmiar', 'lat', 'lng'];

const tekstJson = obj => JSON.stringify(obj, null, 1) + '\n';
export const bezOgonkow = t => String(t ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');

export function slugId(nazwa, rok, zajete) {
  const slug = bezOgonkow(nazwa).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'punkt';
  let id = `${slug}-${rok}`;
  for (let i = 2; zajete.has(id); i++) id = `${slug}-${rok}-${i}`;
  return id;
}

/** Obiekt bez pól studia ("studio", "_…") i bez pustych pól opcjonalnych, w kolejności pól jak na mapie. */
export function czystyPunkt(p) {
  const wynik = {};
  const pusty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
  const KOLEJNOSC = kolejnosc(p.typ);
  const klucze = [...KOLEJNOSC.filter(k => k in p), ...Object.keys(p).filter(k => !KOLEJNOSC.includes(k))];
  for (const k of klucze) {
    if (k === 'studio' || k.startsWith('_')) continue;
    if (pusty(p[k]) && !['nazwa', 'opis'].includes(k)) continue;
    wynik[k] = p[k];
  }
  return wynik;
}

/** Poprawka punktu z mapy: pola w kolejności z oryginału, nowe pola na końcu, usunięte pola znikają. */
function scalPoprawke(oryginal, poprawka) {
  const czysty = czystyPunkt(poprawka);
  const KOLEJNOSC = kolejnosc(oryginal.typ);
  const klucze = Object.keys(oryginal).filter(k => k in czysty);
  // nowe pole (np. miejsceRegion) – w zwykłym miejscu: za najbliższym wcześniejszym polem z KOLEJNOSC
  for (const k of Object.keys(czysty).filter(k => !klucze.includes(k))) {
    const nr = KOLEJNOSC.indexOf(k);
    let gdzie = klucze.length;
    if (nr >= 0) {
      gdzie = 0;
      klucze.forEach((x, i) => { const n = KOLEJNOSC.indexOf(x); if (n >= 0 && n < nr) gdzie = i + 1; });
    }
    klucze.splice(gdzie, 0, k);
  }
  return Object.fromEntries(klucze.map(k => [k, czysty[k]]));
}

/**
 * Wpisuje zmiany robocze do (sklonowanego) obiektu pliku mapy. Zwraca { obiekt, bledy: [] }.
 * Nowy obiekt trafia za ostatni obiekt tego samego typu i kategorii (albo za ostatni obiekt tego typu).
 */
export function zastosujZmiany(plikMapy, zmiany) {
  const obiekt = structuredClone(plikMapy);
  const lista = obiekt.obiekty;
  const bledy = [];
  for (const z of zmiany) {
    const i = lista.findIndex(o => o.id === z.id);
    if (z.studio === 'nowy') {
      if (i >= 0) { bledy.push(`„${z.nazwa}”: na mapie jest już obiekt o id „${z.id}”.`); continue; }
      let gdzie = -1;
      for (let j = lista.length - 1; j >= 0 && gdzie < 0; j--) if (lista[j].typ === z.typ && lista[j].kat === z.kat) gdzie = j;
      for (let j = lista.length - 1; j >= 0 && gdzie < 0; j--) if (lista[j].typ === z.typ) gdzie = j;
      lista.splice(gdzie < 0 ? lista.length : gdzie + 1, 0, czystyPunkt(z));
    } else if (z.studio === 'poprawka') {
      if (i < 0) { bledy.push(`„${z.nazwa}”: na mapie nie ma już punktu o id „${z.id}” (usunięty albo zmieniony poza studiem).`); continue; }
      lista[i] = scalPoprawke(lista[i], z);
    } else if (z.studio === 'usuniecie') {
      if (i < 0) { bledy.push(`„${z.nazwa}”: na mapie nie ma już punktu o id „${z.id}” – nie ma czego usuwać.`); continue; }
      lista.splice(i, 1);
    }
  }
  return { obiekt, bledy };
}

/** Obiekty podanych typów widoczne w danym roku (tak jak na mapie: rok ≤ R ≤ rokDo). */
export const obiektyRoku = (plik, rok, typy = ['znacznik']) =>
  (plik?.obiekty ?? []).filter(o => typy.includes(o.typ) &&
    (o.typ !== 'znacznik' || (o.lat != null && o.lng != null)) &&
    (o.typ === 'obszar' || o.typ === 'znacznik' || (Array.isArray(o.pkt) && o.pkt.length >= 2)) &&
    (o.rok ?? -Infinity) <= rok && rok <= (o.rokDo ?? o.rok ?? Infinity));
export const znacznikiRoku = (plik, rok) => obiektyRoku(plik, rok, ['znacznik']);

/**
 * folder – folder plików roboczych; klucz – nazwa listy w pliku roboczym; typy – typy obiektów mapy;
 * opisPliku(rok) – tekst pola "opis" pliku roboczego
 */
export function utworzDanePunktow({ dane, kopie, folder = FOLDER_PUNKTOW, klucz = 'punkty', typy = ['znacznik'], opisPliku = null }) {
  let korzen = null;
  const sciezka = rok => sciezkaRoboczych(rok, folder);

  async function folderPunktow(utworz) {
    let d = korzen;
    for (const c of folder.split('/')) d = await d.getDirectoryHandle(c, { create: utworz });
    return d;
  }

  /** Indeks obiektów mapy (kategorie i lista plików). */
  const indeks = async () => (await dane.czytajJson(PLIK_INDEKSU)).dane;

  /** Ścieżka pliku mapy z obiektami dla roku albo null. */
  async function plikMapyRoku(rok) {
    const p = (await indeks()).pliki?.find(x => x.od <= rok && rok <= x.do);
    return p ? `${FOLDER_DANYCH}/${p.plik}` : null;
  }

  /** Znaczniki z pliku mapy dla roku: { sciezka, znaczniki, idWPliku: Set, lastModified } (sciezka null = brak pliku). */
  async function mapowe(rok) {
    const sciezka = await plikMapyRoku(rok);
    if (!sciezka) return { sciezka: null, znaczniki: [], idWPliku: new Set(), lastModified: null };
    const { dane: plik, plik: info } = await dane.czytajJson(sciezka);
    return {
      sciezka, znaczniki: obiektyRoku(plik, rok, typy), idWPliku: new Set((plik.obiekty ?? []).map(o => o.id)),
      lastModified: info.lastModified
    };
  }

  /** Obiekty robocze roku: { punkty, lastModified } (brak pliku = pusta lista). */
  async function robocze(rok) {
    try {
      const plik = await (await uchwytZeSciezki(korzen, sciezka(rok))).getFile();
      const { tekst } = dekoduj(new Uint8Array(await plik.arrayBuffer()));
      const d = JSON.parse(tekst);
      return { punkty: Array.isArray(d[klucz]) ? d[klucz] : [], lastModified: plik.lastModified };
    } catch (e) {
      if (e.name === 'NotFoundError') return { punkty: [], lastModified: null };
      throw new Error(`plik ${sciezka(rok)} jest uszkodzony (${e.message})`);
    }
  }

  /** Lata, dla których są pliki robocze. */
  async function lataRoboczych() {
    const lata = [];
    try {
      for await (const n of (await folderPunktow(false)).keys()) {
        const m = /^(\d{4})\.json$/.exec(n);
        if (m) lata.push(+m[1]);
      }
    } catch { /* brak folderu */ }
    return lata.sort((a, b) => a - b);
  }

  /** Zapisuje listę roboczych punktów roku (z kopią poprzedniej wersji); pusta lista usuwa plik. */
  async function zapiszRobocze(rok, punkty) {
    const d = await folderPunktow(true);
    const nazwa = `${rok}.json`;
    let stary = null;
    try { stary = await (await d.getFileHandle(nazwa)).getFile(); } catch { /* nowy plik */ }
    if (stary && stary.size) await kopie.zrobKopie(sciezka(rok), new Uint8Array(await stary.arrayBuffer()));
    if (!punkty.length) {
      if (stary) await d.removeEntry(nazwa);
      return null;
    }
    const tresc = {
      rok,
      opis: opisPliku?.(rok) ?? `Robocze punkty Studia Terra Historica dla roku ${rok}. Pole "studio": nowy = nowy punkt, poprawka = zmieniona wersja punktu z mapy (to samo id), usuniecie = punkt z mapy do usunięcia. „➡ Przenieś na mapę” wpisuje je do pliku mapy i usuwa stąd.`,
      [klucz]: punkty
    };
    const w = await (await d.getFileHandle(nazwa, { create: true })).createWritable();
    try {
      await w.write(bajtyDoZapisu(tekstJson(tresc)));
      await w.close();
    } catch (e) {
      await w.abort().catch(() => {});
      throw e;
    }
    return (await (await d.getFileHandle(nazwa)).getFile()).lastModified;
  }

  /**
   * Przygotowanie przeniesienia: czyta plik mapy i liczy jego nową treść.
   * Zwraca { sciezka, stary, nowy, bledy, formatInny, lastModified, uchwyt }.
   */
  async function przygotujPrzeniesienie(rok, zmiany) {
    const sciezka = await plikMapyRoku(rok);
    if (!sciezka) throw new Error(`w ${PLIK_INDEKSU} nie ma pliku z obiektami dla roku ${rok}`);
    const uchwyt = await uchwytZeSciezki(korzen, sciezka);
    const plik = await uchwyt.getFile();
    const bajty = new Uint8Array(await plik.arrayBuffer());
    const { tekst: stary } = dekoduj(bajty);
    const obiekt = JSON.parse(stary);
    const { obiekt: nowyObiekt, bledy } = zastosujZmiany(obiekt, zmiany);
    return {
      sciezka, uchwyt, bajty, stary, bledy,
      nowy: tekstJson(nowyObiekt),
      formatInny: tekstJson(obiekt) !== stary,
      lastModified: plik.lastModified
    };
  }

  /** Zapis przygotowanego przeniesienia (kopia zapasowa → zapis). Rzuca błąd, gdy plik zmienił się w międzyczasie. */
  async function wykonajPrzeniesienie(p) {
    const teraz = await p.uchwyt.getFile();
    if (teraz.lastModified !== p.lastModified) throw new Error(`plik ${p.sciezka} zmienił się na dysku w międzyczasie – spróbuj jeszcze raz`);
    const kopia = await kopie.zrobKopie(p.sciezka, p.bajty);
    const w = await p.uchwyt.createWritable();
    try {
      await w.write(bajtyDoZapisu(p.nowy));
      await w.close();
    } catch (e) {
      await w.abort().catch(() => {});
      throw e;
    }
    return kopia;
  }

  return {
    ustawKorzen(nowy) { korzen = nowy; },
    indeks,
    plikMapyRoku,
    mapowe,
    robocze,
    lataRoboczych,
    zapiszRobocze,
    przygotujPrzeniesienie,
    wykonajPrzeniesienie
  };
}
