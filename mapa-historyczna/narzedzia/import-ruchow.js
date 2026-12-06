// Krok 4: własne obiekty roku – ruchy wojsk, deportacje i własne znaczniki (zwarty zapis) -> dane/obiekty/<rok>.json.
// Wejście: zrodla/<rok>/ruchy.txt, jedna linia = jeden obiekt (# = komentarz):
//   typ | strona | nazwa | data | kategoria | trasa | państwa;oddzielone;średnikiem | opis | [kolor #rrggbb]
//   • typ    – ruch (strzałka), dep (deportacja, linia kropkowana) albo zn (własny znacznik)
//   • strona – ruch/dep: klucz z zasady.json → koloryStron (kolor strony jest stały we wszystkich latach);
//              zn: symbol koloru (wojsko|dyplomacja|zbrodnie|opor|morze|katastrofy|nauka), #rrggbb albo puste (= kolor kategorii)
//   • kategoria – bez roku (front-wschodni => front-wschodni-1945) albo kategoria wspólna (psz, imp-gb…)
//   • trasa  – punkty rozdzielone ">": miejsce ze słownika, Nazwa@szer,dł albo szer,dł  (np. Warszawa > Poznań > 52.4,14.5);
//              dla zn – jedno miejsce
// Powtórne uruchomienie zastępuje obiekty o tym samym id; --czysc kasuje najpierw wszystkie własne obiekty roku
// (ruchy, deportacje, znaczniki bez zrodloInformacji). Obszary i znaczniki z dokumentu zostają nietknięte.
// Użycie: node mapa-historyczna/narzedzia/import-ruchow.js 1945 [--czysc] [--sucho]
const fs = require('fs');
const path = require('path');
const { KORZEN, INDEKS, plikRoku, wczytajIndeks, wczytajRok, zapiszRok, czytajJson, kopia, liniePliku, rozbierzArgumenty, slug, rozwiazKategorie, zachowajWyglad } = require('./wspolne');
const { Miejsca } = require('./miejsca');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const rok = poz[0];
if (!rok) { console.error('Użycie: node import-ruchow.js <rok> [--czysc] [--sucho]'); process.exit(1); }
const zasady = czytajJson(path.join(__dirname, 'zasady.json'));
const idx = wczytajIndeks();
const katId = new Set(idx.kategorie.map(k => k.id));
const panstwa = new Set(Object.values(idx.panstwa).map(p => p.nazwa));
const miejsca = new Miejsca();
const skrocSlug = (s, max = 80) => { if (s.length <= max) return s; const c = s.slice(0, max), i = c.lastIndexOf('-'); return i > 20 ? c.slice(0, i) : c; };
const zrodlo = path.join(KORZEN, 'zrodla', rok, 'ruchy.txt');
if (!fs.existsSync(zrodlo)) { console.error('Brak pliku', zrodlo); process.exit(1); }
// Własne = bez zrodloInformacji; ruchy i deportacje z PDF (zrodloInformacji "dokument-<rok>") należą do import-znacznikow.js.
const wlasny = o => !o.zrodloInformacji && ['ruch', 'deportacja', 'znacznik'].includes(o.typ);

const bledy = [], wynik = [], idy = new Set();
for (const { nr, t } of liniePliku(zrodlo)) {
  try {
    const p = t.split('|').map(s => s.trim());
    if (p.length < 8) throw new Error('wymagane pola: typ | strona | nazwa | data | kategoria | trasa | państwa | opis');
    const [typSkr, strona, nazwa, data, katSkr, trasa, pan, opis] = p;
    const typ = { ruch: 'ruch', dep: 'deportacja', deportacja: 'deportacja', zn: 'znacznik', znacznik: 'znacznik' }[typSkr];
    if (!typ) throw new Error(`typ "${typSkr}" – dozwolone: ruch, dep, zn`);
    const kat = rozwiazKategorie(katId, katSkr, rok);
    if (!kat) throw new Error(`nieznana kategoria "${katSkr}"`);
    const lista = pan.split(';').map(s => s.trim()).filter(Boolean);
    const zle = lista.filter(x => !panstwa.has(x));
    if (zle.length) throw new Error(`nieznane państwa: ${zle.join(', ')}`);
    if (!opis) throw new Error('brak opisu');
    const pkt = miejsca.trasa(trasa);
    let obiekt;
    if (typ === 'znacznik') {
      if (pkt.length !== 1) throw new Error('znacznik (zn) ma dokładnie jedno miejsce');
      const baza = katSkr.replace(new RegExp(`-${rok}$`), '');
      let kolor = p[8] || strona || zasady.kolorZnacznikaDomyslnyDlaKategorii[baza] || 'wojsko';
      if (!kolor.startsWith('#')) { if (!zasady.kolorZnacznika[kolor]) throw new Error(`nieznany kolor znacznika "${kolor}"`); kolor = zasady.kolorZnacznika[kolor]; }
      const id = `${skrocSlug(slug(nazwa))}-${rok}`;
      obiekt = { rok: +rok, rokDo: +rok, id, kat, typ, nazwa, data, lat: pkt[0][0], lng: pkt[0][1], kolor, opis, panstwa: lista };
    } else {
      if (pkt.length < 2) throw new Error('trasa musi mieć co najmniej 2 punkty');
      const kolor = p[8] || (typ === 'deportacja' && zasady.kolorDeportacji[strona]) || zasady.koloryStron[strona];
      if (!kolor) throw new Error(`brak koloru dla strony "${strona}" – dopisz ją w zasady.json (koloryStron) albo podaj kolor w 9. polu`);
      const id = `${typ === 'ruch' ? 'ruch' : 'deportacja'}-${skrocSlug(slug(nazwa))}-${rok}`;
      obiekt = { rok: +rok, rokDo: +rok, id, kat, typ, nazwa, data, strona, pkt, kolor, grubosc: zasady.grubosc[typ], opis, panstwa: lista };
    }
    if (idy.has(obiekt.id)) throw new Error(`powtórzone id ${obiekt.id} – zmień nazwę`);
    idy.add(obiekt.id);
    wynik.push(obiekt);
  } catch (e) { bledy.push(`ruchy.txt:${nr}: ${e.message}`); }
}
const ile = t => wynik.filter(o => o.typ === t).length;
console.log(`Do zapisania: ${wynik.length} (ruchy ${ile('ruch')}, deportacje ${ile('deportacja')}, własne znaczniki ${ile('znacznik')})`);
const dane = wczytajRok(rok);
const nowe = new Set(wynik.map(o => o.id));
const kolizje = dane.obiekty.filter(o => nowe.has(o.id) && !wlasny(o));
if (kolizje.length) bledy.push('Kolizja id z obiektami z dokumentu albo obszarami (zmień nazwę): ' + kolizje.map(o => o.id).join(', '));
if (bledy.length) { console.log('BŁĘDY (nic nie zapisano):\n  ' + bledy.join('\n  ')); process.exit(1); }
if (opcje.sucho) { console.log('Tryb --sucho: nic nie zapisano.'); process.exit(0); }

console.log('Kopia zapasowa:', path.relative(process.cwd(), kopia(`ruchy-${rok}`, [INDEKS, plikRoku(rok)])));
const zWygladem = zachowajWyglad(dane.obiekty, wynik);     // ręcznie dopisany symbol / rozmiar zostaje (także przy --czysc)
if (zWygladem) console.log(`Zachowano ręcznie ustawiony wygląd (symbol / rozmiar) ${zWygladem} obiektów.`);
if (opcje.czysc) dane.obiekty = dane.obiekty.filter(o => !wlasny(o));
dane.obiekty = [...dane.obiekty.filter(o => !nowe.has(o.id)), ...wynik];
zapiszRok(rok, dane);
miejsca.zapisz();
console.log(`Zapisano. Razem obiektów w ${rok}: ${dane.obiekty.length}.` + (miejsca.nowe.length ? ` Nowe miejsca w słowniku: ${miejsca.nowe.length}.` : ''));
