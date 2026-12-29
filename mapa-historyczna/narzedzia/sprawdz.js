// Walidator roku: wyłapuje błędy w dane/obiekty/<rok>.json bez czytania plików "na oko".
// Użycie: node mapa-historyczna/narzedzia/sprawdz.js 1945 [--geometria]
// Kod wyjścia 1 = są błędy (BŁĄD); ostrzeżenia (UWAGA) nie blokują. --geometria liczy też obrysy obszarów (wolniej).
const fs = require('fs');
const path = require('path');
const { graniceRoku, jestRok } = require('./granice');
const { KORZEN, plikRoku, plikiKwartalow, wczytajIndeks, wczytajRok, czytajJson, rozbierzArgumenty } = require('./wspolne');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const rok = poz[0];
if (!rok) { console.error('Użycie: node sprawdz.js <rok>'); process.exit(1); }
if (!fs.existsSync(plikRoku(rok)) && !plikiKwartalow(rok).length) { console.error('Brak pliku roku', plikRoku(rok)); process.exit(1); }
const zasady = czytajJson(path.join(__dirname, 'zasady.json'));
const idx = wczytajIndeks();
const dane = wczytajRok(rok);
const obiekty = dane.obiekty;
const katId = new Set(idx.kategorie.map(k => k.id));
const panstwa = new Set(Object.values(idx.panstwa).map(p => p.nazwa));
const graniceLat = new Map();
const turf = opcje.geometria ? require('@turf/turf') : null;
// Katalog symboli znaczników (pole "symbol"; wspolne/symbole.js) – bez niego symbole nie są sprawdzane
const SYMBOLE = (() => { try { return require(path.join(KORZEN, '..', 'wspolne', 'symbole.js')).symbole; } catch { return null; } })();
// Dozwolone klucze w polu "szczegoly" ruchu wojsk (muszą się zgadzać z SZCZEGOLY_RUCHU w wspolne/silnik.js)
const POLA_SZCZEGOLOW = ['dowodztwo', 'podporzadkowanie', 'stanOsobowy', 'teren', 'warunki', 'przygotowanie'];
// Pola usunięte z menu szczegółów: dane w plikach mogą jeszcze być, ale mapa ich nie pokazuje (zgłaszane jako UWAGA)
const POLA_SZCZEGOLOW_WYCOFANE = ['sklad', 'czolgi', 'modeleCzolgow', 'artyleria', 'lotnictwo', 'pojazdy', 'wsparcie', 'dystans', 'temperatura',
  'zaopatrzenie', 'wyszkolenie', 'morale', 'stratyOsobowe', 'stratySprzetowe'];
const POLA_RUCHU_TEKST = ['rodzajDzialan', 'trasa', 'celStrategiczny', 'rezultat'];
// Katalog rodzajów ruchów wojsk (pole "rodzajRuchu"; wspolne/ruchy.js) – bez niego rodzaje nie są sprawdzane
const RODZAJE_RUCHOW = (() => { try { return require(path.join(KORZEN, '..', 'wspolne', 'ruchy.js')).rodzaje; } catch { return null; } })();
const bledy = [], uwagi = [];
// Opisy kolorów znaczników w legendzie mapy (indeks → legenda.znaczniki); kolor bez opisu = jedna uwaga na kolor
const opisyKolorow = idx.legenda?.znaczniki ? new Set(Object.keys(idx.legenda.znaczniki).map(k => k.toLowerCase())) : null;
const bezOpisu = {};
const B = (o, m) => bledy.push(`${o.id || '?'}: ${m}`), U = (o, m) => uwagi.push(`${o.id || '?'}: ${m}`);

const SKROTY = /\b(r|tys|mln|gen|płk|ppłk|mjr|kpt|por|ppor|st|sierż|szer|dr|prof|ks|abp|bp|św|im|ul|ok|np|tzw|m\.in|np|n|p|pt|ws|wg|zm|ur|nr|al|pl|dz|wł|bryg|kmdr|kontradm|wiceadm|adm|feldmarsz|marsz|SS-Obergruppenführer)\./gi;
const zdania = tekst => tekst.replace(SKROTY, m => m.replace(/\./g, '')).replace(/\d+\.\s*(?=[a-zA-ZĄĆĘŁŃÓŚŹŻąćęłńóśźż])/g, m => m.replace('.', ''))
  .split(/(?<=[.!?…])["”)\]]?\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„"(\d])/).filter(s => s.trim()).length;
const hex = s => /^#[0-9a-fA-F]{6}$/.test(s);
const pkt = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
// Punkt trasy ruchu/deportacji: długość może wykraczać poza ±180° (np. 202° = 158° W) – trasa przez Pacyfik jest ciągła zamiast przeskakiwać przez całą mapę
const pktTrasy = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 360;

// Każde odwołanie do państw wybiera własny rok granic. Bez pola „rok” używa roku mapy,
// także gdy jest maską wewnątrz obszaru z innego roku (np. Finlandia 1939 minus Finlandia 1940).
function granicePanstw(odwolanie) {
  if (!Array.isArray(odwolanie?.gw) || !odwolanie.gw.length) throw new Error('brak listy kodów państw w polu gw');
  const rokGranic = odwolanie.rok ?? rok;
  if (!Number.isInteger(rokGranic) && !(typeof rokGranic === 'string' && /^\d{4}$/.test(rokGranic))) {
    throw new Error(`niepoprawny rok granic: ${rokGranic}`);
  }
  const plik = `granice/${rokGranic}.json`;
  if (!graniceLat.has(plik)) {
    if (!jestRok(rokGranic)) throw new Error(`brak pliku granic ${plik}`);
    const { features } = graniceRoku(rokGranic);
    graniceLat.set(plik, new Map(features.map(f => [String(f.id ?? f.properties.gwcode), f])));
  }
  const kraje = graniceLat.get(plik);
  return odwolanie.gw.map(kod => {
    const kraj = kraje.get(String(kod));
    if (!kraj) throw new Error(`kod państwa ${kod} nie występuje w ${plik}`);
    return kraj;
  });
}

function obrysyMaski(maska) {
  let punkty = maska;
  if (typeof maska === 'string') {
    if (!Object.hasOwn(idx.ksztalty, maska)) throw new Error(`nieznany kształt "${maska}" w geo`);
    punkty = idx.ksztalty[maska];
  } else if (!Array.isArray(maska)) {
    return granicePanstw(maska);
  }
  if (!Array.isArray(punkty) || punkty.length < 3 || !punkty.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) {
    throw new Error('wielokąt maski wymaga co najmniej 3 punktów [szer, dł]');
  }
  if (!turf) return [];
  const pierscien = punkty.map(([lat, lng]) => [lng, lat]);
  return [turf.polygon([[...pierscien, pierscien[0]]])];
}

function obrysyCzesci(g) {
  const kraje = granicePanstw(g);
  if (g.przytnijDo != null) throw new Error('nieobsługiwane pole przytnijDo w geo (mapa używa przytnij)');
  for (const pole of ['przytnij', 'odejmij']) {
    if (g[pole] != null && !Array.isArray(g[pole])) throw new Error(`pole ${pole} musi być listą masek`);
  }
  const przytnij = (g.przytnij ?? []).flatMap(obrysyMaski);
  const odejmij = (g.odejmij ?? []).flatMap(obrysyMaski);
  if (!turf) return [];
  const wynik = [];
  for (const kraj of kraje) {
    const czesci = przytnij.length ? przytnij.map(m => turf.intersect(kraj, m)).filter(Boolean) : [kraj];
    for (let czesc of czesci) {
      for (const m of odejmij) if (czesc) czesc = turf.difference(czesc, m);
      if (czesc) wynik.push(czesc);
    }
  }
  return wynik;
}

let sprawdzoneObrysy = 0;
function sprawdzObszar(o) {
  try {
    const wieleCzesci = Array.isArray(o.geo);
    if (!o.geo || (wieleCzesci && !o.geo.length)) throw new Error('brak geo');
    let obrysy = (wieleCzesci ? o.geo : [o.geo]).flatMap(obrysyCzesci);
    if (!turf) return;
    if (wieleCzesci && obrysy.length > 1) obrysy = [obrysy.reduce((a, b) => turf.union(a, b) ?? a)];
    const km2 = obrysy.reduce((suma, f) => suma + turf.area(f) / 1e6, 0);
    sprawdzoneObrysy++;
    if (km2 === 0) B(o, 'pusty obrys na mapie (przycięcie/odjęcie nie zostawia żadnego lądu)');
    else if (km2 < 20) U(o, `bardzo mały obrys: ${km2.toFixed(1)} km²`);
  } catch (e) { B(o, `błąd geometrii: ${e.message}`); }
}

const idy = new Map();
for (const o of obiekty) {
  if (idy.has(o.id)) B(o, 'powtórzone id'); idy.set(o.id, o);
  for (const f of ['id', 'kat', 'typ', 'nazwa', 'data', 'opis']) if (typeof o[f] !== 'string' || !o[f].trim()) B(o, `brak pola ${f}`);
  if (o.rok !== +rok || o.rokDo !== +rok) U(o, `rok/rokDo = ${o.rok}/${o.rokDo} (oczekiwano ${rok}) – dozwolone tylko dla obiektów wieloletnich`);
  if (!o.id?.includes(rok)) U(o, `id nie zawiera roku ${rok}`);
  if (!katId.has(o.kat)) B(o, `nieznana kategoria "${o.kat}"`);
  if (!Array.isArray(o.panstwa) || !o.panstwa.length) B(o, 'brak listy państw (panstwa)');
  else for (const p of o.panstwa) if (!panstwa.has(p)) B(o, `nieznane państwo "${p}"`);
  if (o.typ === 'znacznik') {
    if (!pkt([o.lat, o.lng])) B(o, 'zła szerokość/długość');
    if (!hex(o.kolor)) B(o, 'zły kolor');
    if (o.symbol != null && SYMBOLE && !Object.hasOwn(SYMBOLE, o.symbol)) B(o, `nieznany symbol "${o.symbol}" (dostępne klucze: wspolne/symbole.js, lista w wspolne/SYMBOLE.md)`);
    if (o.rozmiar != null && !(typeof o.rozmiar === 'number' && o.rozmiar >= 0.5 && o.rozmiar <= 4)) B(o, `zły rozmiar ${JSON.stringify(o.rozmiar)} (liczba od 0.5 do 4, np. 1.35)`);
  } else if (o.typ === 'ruch' || o.typ === 'deportacja') {
    if (!Array.isArray(o.pkt) || o.pkt.length < 2 || !o.pkt.every(pktTrasy)) B(o, 'trasa: min. 2 poprawne punkty [szer,dł]');
    if (!hex(o.kolor)) B(o, 'zły kolor');
    if (!o.strona) B(o, 'brak strony');
    else if (zasady.koloryStron[o.strona] && o.typ === 'ruch' && o.kolor.toLowerCase() !== zasady.koloryStron[o.strona].toLowerCase()) U(o, `kolor ${o.kolor} różni się od stałego koloru strony "${o.strona}" (${zasady.koloryStron[o.strona]})`);
    if (!Number.isFinite(o.grubosc)) B(o, 'brak grubości');
  } else if (o.typ === 'obszar') {
    sprawdzObszar(o);
    if (!hex(o.kolor)) B(o, 'zły kolor');
    if (o.utracone != null) {
      if (o.utracone !== true) B(o, 'pole "utracone" przyjmuje tylko wartość true (obszar zdobyty w ciągu roku i utracony przed jego końcem)');
      else if (o.wzor !== 'pasy') U(o, 'obszar "utracone" ma mieć wzór "pasy" (kreskowanie ukośne) i kolor fioletowy');
      if (o.rodzaj != null) B(o, 'obszar "utracone" nie może mieć pola "rodzaj" – nie zmienia granic na mapie');
    }
    if (o.nieuznane != null) {
      if (o.nieuznane !== true) B(o, 'pole "nieuznane" przyjmuje tylko wartość true (państwo nieuznane lub obszar de facto)');
      else if (o.wzor !== 'pasy' || !o.kolor2) U(o, 'obszar "nieuznane" ma mieć wzór "pasy" z dwoma kolorami (czerwony #e53935 i żółty #fdd835)');
      if (o.rodzaj != null) B(o, 'obszar "nieuznane" nie może mieć pola "rodzaj" – zostaje częścią państwa z mapy bazowej');
    }
    if (o.kolor2 != null && !hex(o.kolor2)) B(o, 'zły kolor2');
    if (o.data && /31 grudnia (\d{4})/.test(o.data) && !o.data.includes(rok)) U(o, `data "${o.data}" – inny rok niż ${rok}`);
  } else B(o, `nieznany typ "${o.typ}"`);
  if (o.typ !== 'obszar' && o.utracone != null) U(o, 'pole "utracone" działa tylko w obszarach');
  if (o.typ !== 'znacznik' && (o.symbol != null || o.rozmiar != null)) U(o, 'pola "symbol" i "rozmiar" działają tylko w znacznikach');
  if (o.typ !== 'ruch' && [...POLA_RUCHU_TEKST, 'szczegoly'].some(p => o[p] != null)) U(o, `pola ${[...POLA_RUCHU_TEKST, 'szczegoly'].map(p => `"${p}"`).join(', ')} działają tylko w ruchach wojsk`);
  if (o.rodzajRuchu != null) {
    if (o.typ !== 'ruch') U(o, 'pole "rodzajRuchu" działa tylko w ruchach wojsk');
    else if (RODZAJE_RUCHOW && !Object.hasOwn(RODZAJE_RUCHOW, o.rodzajRuchu)) B(o, `nieznany rodzajRuchu "${o.rodzajRuchu}" (dostępne klucze: wspolne/ruchy.js, lista w wspolne/RUCHY.md)`);
  }
  if (o.typRuchu != null) B(o, 'pole "typRuchu" ma teraz nazwę "rodzajDzialan" – zmień nazwę klucza');
  for (const p of POLA_RUCHU_TEKST) if (o[p] != null && (typeof o[p] !== 'string' || !o[p].trim())) B(o, `pole "${p}" musi być niepustym tekstem w cudzysłowie`);
  if (o.szczegoly != null) {
    if (typeof o.szczegoly !== 'object' || Array.isArray(o.szczegoly)) B(o, 'pole "szczegoly" musi być obiektem { ... } (patrz wspolne/RUCHY-SZCZEGOLY.md)');
    else for (const [k, w] of Object.entries(o.szczegoly)) {
      if (POLA_SZCZEGOLOW_WYCOFANE.includes(k)) U(o, `szczegoly.${k}: to pole nie jest już pokazywane w menu „Szczegóły” – można je usunąć`);
      else if (!POLA_SZCZEGOLOW.includes(k)) B(o, `szczegoly: nieznane pole "${k}" (dozwolone: ${POLA_SZCZEGOLOW.join(', ')})`);
      else if (!(typeof w === 'string' || (typeof w === 'number' && Number.isFinite(w)) || (Array.isArray(w) && w.every(x => typeof x === 'string' || typeof x === 'number')))) B(o, `szczegoly.${k}: wartość musi być tekstem w cudzysłowie, liczbą albo listą ["…", "…"]`);
    }
  }
  if (o.typ === 'znacznik' && hex(o.kolor) && opisyKolorow && !opisyKolorow.has(o.kolor.toLowerCase())) (bezOpisu[o.kolor.toLowerCase()] ??= []).push(o.id);
  const wlasny = !o.zrodloInformacji;
  if (wlasny && typeof o.opis === 'string' && o.typ !== 'obszar' && zdania(o.opis) > zasady.maxZdanWlasnegoOpisu) U(o, `własny opis ma ok. ${zdania(o.opis)} zdań (limit ${zasady.maxZdanWlasnegoOpisu})`);
  // obszar "nieuznane": drugi akapit to tekst historyczny od użytkownika – limit dotyczy tylko pierwszego (własnego) akapitu
  const opisWlasny = o.typ === 'obszar' && typeof o.opis === 'string' ? (o.nieuznane ? o.opis.split(/\n\s*\n/)[0] : o.opis) : null;
  if (opisWlasny != null && zdania(opisWlasny) > zasady.maxZdanWlasnegoOpisu) U(o, `opis obszaru ma ok. ${zdania(opisWlasny)} zdań (limit ${zasady.maxZdanWlasnegoOpisu})`);
}
for (const [kolor, idyZn] of Object.entries(bezOpisu)) {
  uwagi.push(`kolor znacznika ${kolor} (${idyZn.length} szt., np. ${idyZn[0]}) nie ma opisu w legendzie – dopisz go w dane/obiekty.json → legenda.znaczniki`);
}
if (turf) console.log(`Sprawdzono obrysy ${sprawdzoneObrysy} obszarów.`);
const uzyte = new Set(obiekty.map(o => o.kat));
for (const k of idx.kategorie) if (k.id.endsWith('-' + rok) && !uzyte.has(k.id)) uwagi.push(`kategoria ${k.id}: pusta (żadnego obiektu) – usuń ją albo dodaj obiekty`);
if (!idx.pliki.some(p => p.plik === `obiekty/${rok}.json` || (p.kwartal != null && p.od <= +rok && +rok <= p.do))) bledy.push(`indeks: brak wpisu pliku obiekty/${rok}.json w "pliki"`);

const ile = {}; obiekty.forEach(o => { const k = o.typ + (o.zrodloInformacji ? ' (z dokumentu)' : ''); ile[k] = (ile[k] || 0) + 1; });
console.log(`Rok ${rok}: ${obiekty.length} obiektów –`, Object.entries(ile).map(([k, v]) => `${k}: ${v}`).join(', '));
if (uwagi.length) console.log(`\nUWAGA (${uwagi.length}):\n  ` + uwagi.slice(0, 60).join('\n  ') + (uwagi.length > 60 ? `\n  … i ${uwagi.length - 60} więcej` : ''));
if (bledy.length) { console.log(`\nBŁĄD (${bledy.length}):\n  ` + bledy.slice(0, 60).join('\n  ') + (bledy.length > 60 ? `\n  … i ${bledy.length - 60} więcej` : '')); process.exit(1); }
console.log('\nBez błędów.');
