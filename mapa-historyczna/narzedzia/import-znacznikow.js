// Krok 3: wpisy z kalendarium (opis 1:1 z PDF) -> dane/obiekty/<rok>.json: znaczniki oraz ruchy wojsk i deportacje
// (wpisy z polem "Typ: Ruch wojsk / Deportacja" w PDF).
// Wejście:  narzedzia/robocze/wpisy-<rok>.json  (z pdf-wpisy.js)  +  zrodla/<rok>/znaczniki.txt
// Format znaczniki.txt (jedna linia = jeden obiekt; # = komentarz):
//   nr[.dopisek] | kategoria | miejsce | państwa;oddzielone;średnikiem | [kolor] | [symbol] | [rozmiar]
//   • nr        – numer wpisu z wpisy-<rok>.json
//   • .dopisek  – drugi i kolejne obiekty tego samego wpisu: nazwa dostaje końcówkę " – dopisek"
//   • kategoria – id z indeksu lub bez przyrostka roku (np. front-wschodni => front-wschodni-1945)
//   • miejsce   – znacznik: patrz miejsca.js (Nazwa / Nazwa@szer,dł / szer,dł)
//                 ruch/deportacja: puste = trasa z PDF; "A > B@szer,dł > C" = własna trasa (zastępuje trasę z PDF);
//                 bez ">" = współrzędne nowych miejsc z trasy PDF, np. "Kostrzyn@52.59,14.65; Seelow@52.53,14.38"
//   • kolor     – znacznik: klucz z zasady.json → kolorZnacznika albo #rrggbb z legendy
//                 ruch/deportacja: #rrggbb albo strona z zasady.json (zastępuje pole "Strona" z PDF)
//   • symbol, rozmiar – wygląd znacznika (klucz z wspolne/symbole.js; 0.75 / 1.35 / 1.75, puste = 1). Podawać tylko, gdy
//                 użytkownik o to poprosił; wygląd zmieniony później ręcznie ma pierwszeństwo przed tymi polami
// Użycie: node mapa-historyczna/narzedzia/import-znacznikow.js 1945 [--sucho]
const fs = require('fs');
const path = require('path');
const { KORZEN, ROBOCZE, INDEKS, plikRoku, wczytajIndeks, wczytajRok, zapiszRok, czytajJson, kopia, liniePliku, rozbierzArgumenty, slug, zachowajWyglad } = require('./wspolne');
const { Miejsca } = require('./miejsca');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const rok = poz[0];
if (!rok) { console.error('Użycie: node import-znacznikow.js <rok> [--sucho]'); process.exit(1); }
const zasady = czytajJson(path.join(__dirname, 'zasady.json'));
const idx = wczytajIndeks();
const wpisy = czytajJson(path.join(ROBOCZE, `wpisy-${rok}.json`));
const katId = new Set(idx.kategorie.map(k => k.id));
const panstwa = new Set(Object.values(idx.panstwa).map(p => p.nazwa));
const miejsca = new Miejsca();
const SYMBOLE = require(path.join(KORZEN, '..', 'wspolne', 'symbole.js')).symbole;
const ZRODLO = `dokument-${rok}`;
const bledy = [], uzyte = new Set(), idy = new Set(), wynik = [];
const skrocSlug = (s, max = 80) => { if (s.length <= max) return s; const c = s.slice(0, max), i = c.lastIndexOf('-'); return i > 20 ? c.slice(0, i) : c; };

const przypisania = path.join(KORZEN, 'zrodla', rok, 'znaczniki.txt');
if (!fs.existsSync(przypisania)) { console.error('Brak pliku', przypisania); process.exit(1); }

for (const { nr, t } of liniePliku(przypisania)) {
  try {
    const p = t.split('|').map(s => s.trim());
    if (p.length < 4) throw new Error('za mało pól (nr | kategoria | miejsce | państwa)');
    const m = /^(\d+)(?:\.(.+))?$/.exec(p[0]);
    if (!m) throw new Error(`zły numer wpisu "${p[0]}"`);
    const w = wpisy.find(x => x.nr === +m[1]);
    if (!w) throw new Error(`nie ma wpisu nr ${m[1]}`);
    const dopisek = m[2] ? m[2].trim() : '';
    if (!dopisek && uzyte.has(w.nr)) throw new Error(`wpis ${w.nr} jest przypisany drugi raz bez dopisku (.nazwa)`);
    uzyte.add(w.nr);
    const bazaKat = p[1].replace(new RegExp(`-${rok}$`), '');
    const kat = require('./wspolne').rozwiazKategorie(katId, p[1], rok);
    if (!kat) throw new Error(`nieznana kategoria "${p[1]}" (uruchom indeks-roku.js lub popraw nazwę)`);
    if (w.typNieznany) throw new Error(`wpis ${w.nr}: nieznany Typ "${w.typNieznany}" w PDF (dozwolone: Ruch wojsk, Deportacja)`);
    const pan = p[3].split(';').map(s => s.trim()).filter(Boolean);
    const zle = pan.filter(x => !panstwa.has(x));
    if (zle.length) throw new Error(`nieznane państwa: ${zle.join(', ')} (dopisz w zrodla/${rok}/panstwa.txt)`);
    const nazwa = dopisek ? `${w.nazwa} – ${dopisek}` : w.nazwa;
    const baza = skrocSlug(slug(nazwa));
    const przedrostek = w.typ === 'ruch' ? 'ruch-' : w.typ === 'deportacja' ? 'deportacja-' : '';
    let id = `${przedrostek}${baza}-${rok}`, n = 1;
    while (idy.has(id)) id = `${przedrostek}${baza}-${++n}-${rok}`;
    idy.add(id);
    if (w.typ === 'ruch' || w.typ === 'deportacja') {
      let trasa = w.trasa;
      if (/->|→|>/.test(p[2])) trasa = p[2];
      else if (p[2]) p[2].split(';').map(s => s.trim()).filter(Boolean).forEach(s => miejsca.rozwiaz(s));
      if (!trasa) throw new Error(`wpis ${w.nr} (${w.typ}) nie ma trasy – dodaj "Trasa:" w PDF albo podaj ją w 3. polu`);
      const pkt = miejsca.trasa(trasa);
      if (pkt.length < 2) throw new Error(`trasa wpisu ${w.nr} musi mieć co najmniej 2 miejsca: "${trasa}"`);
      const pole5 = p[4] || '';
      const strona = pole5 && !pole5.startsWith('#') ? pole5 : w.kto;
      const kolor = (pole5.startsWith('#') && pole5) || (w.typ === 'deportacja' && zasady.kolorDeportacji[strona]) || zasady.koloryStron[strona];
      if (!kolor) throw new Error(`wpis ${w.nr}: strona "${strona || '(brak)'}" nie ma koloru – popraw "Strona:" w PDF, dopisz ją w zasady.json (koloryStron) albo podaj stronę/#kolor w 5. polu`);
      wynik.push({ rok: +rok, rokDo: +rok, id, kat, typ: w.typ, nazwa, data: w.data, strona, pkt, kolor, grubosc: zasady.grubosc[w.typ], opis: w.opis, panstwa: pan, zrodloInformacji: ZRODLO });
      continue;
    }
    const [lat, lng] = miejsca.rozwiaz(p[2]);
    let kolor = p[4] || zasady.kolorZnacznikaDomyslnyDlaKategorii[bazaKat] || 'wojsko';
    if (!kolor.startsWith('#')) { if (!zasady.kolorZnacznika[kolor]) throw new Error(`nieznany kolor "${kolor}"`); kolor = zasady.kolorZnacznika[kolor]; }
    const symbol = p[5] || '', rozmiar = p[6] ? +p[6] : 1;
    if (symbol && !SYMBOLE[symbol]) throw new Error(`nieznany symbol "${symbol}"`);
    if (![0.75, 1, 1.35, 1.75].includes(rozmiar)) throw new Error(`zły rozmiar "${p[6]}"`);
    wynik.push({ rok: +rok, rokDo: +rok, id, kat, typ: 'znacznik', nazwa, data: w.data, ...(w.miejsce && { miejsceRegion: w.miejsce }), lat, lng, kolor,
      ...(symbol && { symbol }), ...(rozmiar !== 1 && { rozmiar }), opis: w.opis, panstwa: pan, zrodloInformacji: ZRODLO });
  } catch (e) { bledy.push(`znaczniki.txt:${nr}: ${e.message}`); }
}
const nieprzypisane = wpisy.filter(w => !uzyte.has(w.nr));

const ile = t => wynik.filter(o => o.typ === t).length;
console.log(`Wpisy w PDF: ${wpisy.length}, przypisane: ${uzyte.size}, obiekty do utworzenia: ${wynik.length} (znaczniki ${ile('znacznik')}, ruchy ${ile('ruch')}, deportacje ${ile('deportacja')})`);
if (nieprzypisane.length) console.log('NIEPRZYPISANE wpisy:', nieprzypisane.map(w => `#${w.nr} ${w.nazwa}`).join(' ; '));
if (bledy.length) { console.log('BŁĘDY (nic nie zapisano):\n  ' + bledy.join('\n  ')); process.exit(1); }
if (opcje.sucho) { console.log('Tryb --sucho: nic nie zapisano.'); process.exit(0); }

const stary = wczytajRok(rok);
console.log('Kopia zapasowa:', path.relative(process.cwd(), kopia(`znaczniki-${rok}`, [INDEKS, plikRoku(rok)])));
const inne = stary.obiekty.filter(o => o.zrodloInformacji !== ZRODLO);   // import jest powtarzalny: stare znaczniki z dokumentu są zastępowane
const zdublowane = wynik.filter(o => inne.some(x => x.id === o.id));
if (zdublowane.length) { console.error('Kolizja id z innymi obiektami roku:', zdublowane.map(o => o.id).join(', ')); process.exit(1); }
const zWygladem = zachowajWyglad(stary.obiekty, wynik);     // ręcznie dopisany symbol / rozmiar zostaje
if (zWygladem) console.log(`Zachowano ręcznie ustawiony wygląd (symbol / rozmiar) ${zWygladem} obiektów.`);
stary.obiekty = [...inne, ...wynik];
zapiszRok(rok, stary);
miejsca.zapisz();
console.log(`Zapisano ${path.relative(process.cwd(), plikRoku(rok))}: razem obiektów ${stary.obiekty.length}.`);
if (miejsca.nowe.length) console.log(`Do słownika miejsc dopisano ${miejsca.nowe.length} nowych.`);
