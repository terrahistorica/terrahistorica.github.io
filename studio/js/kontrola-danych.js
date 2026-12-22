// Kontrola danych roku – te same reguły co mapa-historyczna/narzedzia/sprawdz.js (narzędzie Node),
// przepisane do przeglądarki. BŁĄD = coś, co trzeba poprawić; UWAGA = do sprawdzenia, nie blokuje.
// Po zmianie reguł w sprawdz.js warto przepisać je też tutaj (opis w studio/CZYTAJ-MNIE.md).

import { czesciObszaru, mapaKrajow } from './rysunki.js';

// Dozwolone klucze w polu "szczegoly" ruchu wojsk (jak w sprawdz.js → POLA_SZCZEGOLOW)
const POLA_SZCZEGOLOW = ['dowodztwo', 'podporzadkowanie', 'stanOsobowy', 'teren', 'warunki', 'przygotowanie'];
const POLA_SZCZEGOLOW_WYCOFANE = ['sklad', 'czolgi', 'modeleCzolgow', 'artyleria', 'lotnictwo', 'pojazdy', 'wsparcie', 'dystans', 'temperatura',
  'zaopatrzenie', 'wyszkolenie', 'morale', 'stratyOsobowe', 'stratySprzetowe'];
const POLA_RUCHU_TEKST = ['rodzajDzialan', 'trasa', 'celStrategiczny', 'rezultat'];

const SKROTY = /\b(r|tys|mln|gen|płk|ppłk|mjr|kpt|por|ppor|st|sierż|szer|dr|prof|ks|abp|bp|św|im|ul|ok|np|tzw|m\.in|np|n|p|pt|ws|wg|zm|ur|nr|al|pl|dz|wł|bryg|kmdr|kontradm|wiceadm|adm|feldmarsz|marsz|SS-Obergruppenführer)\./gi;
export const liczbaZdan = tekst => tekst.replace(SKROTY, m => m.replace(/\./g, '')).replace(/\d+\.\s*(?=[a-zA-ZĄĆĘŁŃÓŚŹŻąćęłńóśźż])/g, m => m.replace('.', ''))
  .split(/(?<=[.!?…])["”)\]]?\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"(\d])/).filter(s => s.trim()).length;
const hex = s => /^#[0-9a-fA-F]{6}$/.test(s);
const pkt = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
const pktTrasy = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 360;

/**
 * rok – rok pliku; obiekty – lista obiektów pliku; indeks – dane/obiekty.json; zasady – narzedzia/zasady.json (może być null);
 * symbole / rodzajeRuchow – katalogi z wspolne/ (null = bez sprawdzania);
 * granice(rok) – async: GeoJSON granic danego roku albo null (sprawdzanie kodów państw w obszarach);
 * obrysy – true: licz też powierzchnię obszarów (wolniej, jak sprawdz.js --geometria)
 * Zwraca { bledy: [{ id, tekst }], uwagi: [{ id, tekst }], ile: { typ: liczba }, zDokumentu, obrysy }
 */
export async function sprawdzRok({ rok, obiekty, indeks, zasady, symbole, rodzajeRuchow, granice, obrysy = false, przerwa = null }) {
  const bledy = [], uwagi = [];
  const B = (o, m) => bledy.push({ id: o?.id ?? null, tekst: m }), U = (o, m) => uwagi.push({ id: o?.id ?? null, tekst: m });
  const katId = new Set((indeks?.kategorie ?? []).map(k => k.id));
  const panstwa = new Set(Object.values(indeks?.panstwa ?? {}).map(p => p.nazwa));
  const ksztalty = indeks?.ksztalty ?? {};
  const opisyKolorow = indeks?.legenda?.znaczniki ? new Set(Object.keys(indeks.legenda.znaczniki).map(k => k.toLowerCase())) : null;
  const bezOpisu = {};
  const maxZdan = zasady?.maxZdanWlasnegoOpisu ?? 3;

  // granice potrzebnych lat (rok → Map gw → obiekt GeoJSON), wczytywane raz
  const kraje = new Map();
  async function krajeRoku(r) {
    if (!kraje.has(r)) {
      const g = granice ? await granice(r) : null;
      kraje.set(r, g ? mapaKrajow(g) : null);
    }
    return kraje.get(r);
  }
  async function sprawdzOdwolanie(o, odw) {
    if (!Array.isArray(odw?.gw) || !odw.gw.length) throw new Error('brak listy kodów państw w polu gw');
    const r = odw.rok ?? rok;
    if (!Number.isInteger(+r) || !/^\d{4}$/.test(String(r))) throw new Error(`niepoprawny rok granic: ${r}`);
    if (!granice) return;                    // szybki przegląd wielu lat – bez czytania plików granic
    const m = await krajeRoku(+r);
    if (m === null) throw new Error(`brak pliku granic lata/${r}.geojson`);
    for (const kod of odw.gw) if (!m.has(String(kod))) throw new Error(`kod państwa ${kod} nie występuje w lata/${r}.geojson`);
  }
  async function sprawdzMaske(o, maska) {
    if (typeof maska === 'string') { if (!Object.hasOwn(ksztalty, maska)) throw new Error(`nieznany kształt "${maska}" w geo`); return; }
    if (!Array.isArray(maska)) { await sprawdzOdwolanie(o, maska); return; }
    if (maska.length < 3 || !maska.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) throw new Error('wielokąt maski wymaga co najmniej 3 punktów [szer, dł]');
  }
  let sprawdzoneObrysy = 0;
  async function sprawdzObszar(o) {
    try {
      const wiele = Array.isArray(o.geo);
      if (!o.geo || (wiele && !o.geo.length)) throw new Error('brak geo');
      for (const g of wiele ? o.geo : [o.geo]) {
        await sprawdzOdwolanie(o, g);
        if (g.przytnijDo != null) throw new Error('nieobsługiwane pole przytnijDo w geo (mapa używa przytnij)');
        for (const pole of ['przytnij', 'odejmij']) {
          if (g[pole] != null && !Array.isArray(g[pole])) throw new Error(`pole ${pole} musi być listą masek`);
          for (const m of g[pole] ?? []) await sprawdzMaske(o, m);
        }
      }
      if (!obrysy || !granice || typeof turf === 'undefined') return;
      const czesci = czesciObszaru(o.geo, kraje, ksztalty, rok);
      const km2 = czesci.reduce((s, f) => s + turf.area(f) / 1e6, 0);
      sprawdzoneObrysy++;
      if (km2 === 0) B(o, 'pusty obrys na mapie (przycięcie/odjęcie nie zostawia żadnego lądu)');
      else if (km2 < 20) U(o, `bardzo mały obrys: ${km2.toFixed(1)} km²`);
    } catch (e) { B(o, `błąd geometrii: ${e.message}`); }
  }

  const idy = new Set();
  let i = 0;
  for (const o of obiekty) {
    if (przerwa && ++i % 150 === 0) await przerwa();
    if (idy.has(o.id)) B(o, 'powtórzone id');
    idy.add(o.id);
    for (const f of ['id', 'kat', 'typ', 'nazwa', 'data', 'opis']) if (typeof o[f] !== 'string' || !o[f].trim()) B(o, `brak pola ${f}`);
    if (o.rok !== +rok || o.rokDo !== +rok) U(o, `rok/rokDo = ${o.rok}/${o.rokDo} (oczekiwano ${rok}) – dozwolone tylko dla obiektów wieloletnich`);
    if (!String(o.id ?? '').includes(rok)) U(o, `id nie zawiera roku ${rok}`);
    if (!katId.has(o.kat)) B(o, `nieznana kategoria "${o.kat}"`);
    if (!Array.isArray(o.panstwa) || !o.panstwa.length) B(o, 'brak listy państw (panstwa)');
    else for (const p of o.panstwa) if (!panstwa.has(p)) B(o, `nieznane państwo "${p}"`);
    if (o.typ === 'znacznik') {
      if (!pkt([o.lat, o.lng])) B(o, 'zła szerokość/długość');
      if (!hex(o.kolor)) B(o, 'zły kolor');
      if (o.symbol != null && symbole && !Object.hasOwn(symbole, o.symbol)) B(o, `nieznany symbol "${o.symbol}" (lista: wspolne/SYMBOLE.md)`);
      if (o.rozmiar != null && !(typeof o.rozmiar === 'number' && o.rozmiar >= 0.5 && o.rozmiar <= 4)) B(o, `zły rozmiar ${JSON.stringify(o.rozmiar)} (liczba od 0.5 do 4, np. 1.35)`);
    } else if (o.typ === 'ruch' || o.typ === 'deportacja') {
      if (!Array.isArray(o.pkt) || o.pkt.length < 2 || !o.pkt.every(pktTrasy)) B(o, 'trasa: min. 2 poprawne punkty [szer,dł]');
      if (!hex(o.kolor)) B(o, 'zły kolor');
      if (!o.strona) B(o, 'brak strony');
      else if (zasady?.koloryStron?.[o.strona] && o.typ === 'ruch' && hex(o.kolor) && o.kolor.toLowerCase() !== zasady.koloryStron[o.strona].toLowerCase()) {
        U(o, `kolor ${o.kolor} różni się od stałego koloru strony "${o.strona}" (${zasady.koloryStron[o.strona]})`);
      }
      if (!Number.isFinite(o.grubosc)) B(o, 'brak grubości');
    } else if (o.typ === 'obszar') {
      await sprawdzObszar(o);
      if (!hex(o.kolor)) B(o, 'zły kolor');
      if (o.utracone != null) {
        if (o.utracone !== true) B(o, 'pole "utracone" przyjmuje tylko wartość true');
        else if (o.wzor !== 'pasy') U(o, 'obszar "utracone" ma mieć wzór "pasy" (kreskowanie ukośne) i kolor fioletowy');
        if (o.rodzaj != null) B(o, 'obszar "utracone" nie może mieć pola "rodzaj" – nie zmienia granic na mapie');
      }
      if (o.nieuznane != null) {
        if (o.nieuznane !== true) B(o, 'pole "nieuznane" przyjmuje tylko wartość true');
        else if (o.wzor !== 'pasy' || !o.kolor2) U(o, 'obszar "nieuznane" ma mieć wzór "pasy" z dwoma kolorami (czerwony #e53935 i żółty #fdd835)');
        if (o.rodzaj != null) B(o, 'obszar "nieuznane" nie może mieć pola "rodzaj"');
      }
      if (o.kolor2 != null && !hex(o.kolor2)) B(o, 'zły kolor2');
      if (o.data && /31 grudnia (\d{4})/.test(o.data) && !o.data.includes(rok)) U(o, `data "${o.data}" – inny rok niż ${rok}`);
    } else B(o, `nieznany typ "${o.typ}"`);
    if (o.typ !== 'obszar' && o.utracone != null) U(o, 'pole "utracone" działa tylko w obszarach');
    if (o.typ !== 'znacznik' && (o.symbol != null || o.rozmiar != null)) U(o, 'pola "symbol" i "rozmiar" działają tylko w znacznikach');
    if (o.typ !== 'ruch' && [...POLA_RUCHU_TEKST, 'szczegoly'].some(p => o[p] != null)) U(o, `pola ${[...POLA_RUCHU_TEKST, 'szczegoly'].map(p => `"${p}"`).join(', ')} działają tylko w ruchach wojsk`);
    if (o.rodzajRuchu != null) {
      if (o.typ !== 'ruch') U(o, 'pole "rodzajRuchu" działa tylko w ruchach wojsk');
      else if (rodzajeRuchow && !Object.hasOwn(rodzajeRuchow, o.rodzajRuchu)) B(o, `nieznany rodzajRuchu "${o.rodzajRuchu}" (lista: wspolne/RUCHY.md)`);
    }
    if (o.typRuchu != null) B(o, 'pole "typRuchu" ma teraz nazwę "rodzajDzialan" – zmień nazwę klucza');
    for (const p of POLA_RUCHU_TEKST) if (o[p] != null && (typeof o[p] !== 'string' || !o[p].trim())) B(o, `pole "${p}" musi być niepustym tekstem`);
    if (o.szczegoly != null) {
      if (typeof o.szczegoly !== 'object' || Array.isArray(o.szczegoly)) B(o, 'pole "szczegoly" musi być obiektem { ... }');
      else for (const [k, w] of Object.entries(o.szczegoly)) {
        if (POLA_SZCZEGOLOW_WYCOFANE.includes(k)) U(o, `szczegoly.${k}: to pole nie jest już pokazywane w menu „Szczegóły” – można je usunąć`);
        else if (!POLA_SZCZEGOLOW.includes(k)) B(o, `szczegoly: nieznane pole "${k}" (dozwolone: ${POLA_SZCZEGOLOW.join(', ')})`);
        else if (!(typeof w === 'string' || (typeof w === 'number' && Number.isFinite(w)) || (Array.isArray(w) && w.every(x => typeof x === 'string' || typeof x === 'number')))) B(o, `szczegoly.${k}: wartość musi być tekstem, liczbą albo listą`);
      }
    }
    if (o.typ === 'znacznik' && hex(o.kolor) && opisyKolorow && !opisyKolorow.has(o.kolor.toLowerCase())) (bezOpisu[o.kolor.toLowerCase()] ??= []).push(o.id);
    const wlasny = !o.zrodloInformacji;
    if (wlasny && typeof o.opis === 'string' && o.typ !== 'obszar' && liczbaZdan(o.opis) > maxZdan) U(o, `własny opis ma ok. ${liczbaZdan(o.opis)} zdań (limit ${maxZdan})`);
    const opisWlasny = o.typ === 'obszar' && typeof o.opis === 'string' ? (o.nieuznane ? o.opis.split(/\n\s*\n/)[0] : o.opis) : null;
    if (opisWlasny != null && liczbaZdan(opisWlasny) > maxZdan) U(o, `opis obszaru ma ok. ${liczbaZdan(opisWlasny)} zdań (limit ${maxZdan})`);
  }
  for (const [kolor, lista] of Object.entries(bezOpisu)) {
    U({ id: lista[0] }, `kolor znacznika ${kolor} (${lista.length} szt.) nie ma opisu w legendzie – dopisz go w dane/obiekty.json → legenda.znaczniki`);
  }
  const uzyte = new Set(obiekty.map(o => o.kat));
  for (const k of indeks?.kategorie ?? []) if (k.id.endsWith('-' + rok) && !uzyte.has(k.id)) U(null, `kategoria ${k.id}: pusta (żadnego obiektu) – usuń ją albo dodaj obiekty`);
  if (indeks && !(indeks.pliki ?? []).some(p => p.plik === `obiekty/${rok}.json` || (p.kwartal != null && p.od <= +rok && +rok <= p.do))) B(null, `indeks: brak wpisu pliku obiekty/${rok}.json w "pliki"`);

  const ile = {};
  let zDokumentu = 0;
  for (const o of obiekty) { ile[o.typ] = (ile[o.typ] ?? 0) + 1; if (o.zrodloInformacji) zDokumentu++; }
  return { bledy, uwagi, ile, zDokumentu, obrysy: obrysy ? sprawdzoneObrysy : null };
}
