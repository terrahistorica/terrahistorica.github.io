// Ruchy wojsk z „Kalendarium ruchów wojsk” (PDF 1950–2019), krok 2: wpisy -> ruchy wojsk w dane/obiekty/<rok>.json.
// Wejście:  narzedzia/robocze/ruchy-dokument/wpisy-<rok>.json   (z ruchy-dokument-wyciag.js; nazwa, data, region i opis 1:1 z PDF)
//           zrodla/<rok>/ruchy-dokument.txt                    (przypisania, jedna linia = jeden wpis; # = komentarz)
//           narzedzia/szlaki.json                              (gotowe szlaki morskie/lotnicze używane w trasach: ~NAZWA, odwrócony ~!NAZWA)
// Format ruchy-dokument.txt:
//   nr | strona | region | trasa | państwa;oddzielone;średnikiem | [#kolor]
//   • nr      – numer wpisu z wpisy-<rok>.json
//   • strona  – klucz z zasady.json → koloryStron (kolor strzałki jest stały dla strony we wszystkich latach)
//   • region  – klucz grupy (kategoria „ruchy-<region>-<rok>” powstaje sama): korea, chiny, indochiny, azja, bliski-wschod, afryka, europa, ameryki, swiat
//   • trasa   – punkty rozdzielone „>”: Nazwa@szer,dł | szer,dł | miejsce ze słownika (tylko odczyt) | ~SZLAK | ~!SZLAK
// Obiekty dostają zrodloInformacji „dokument-ruchy-<rok>” (inne niż „dokument-<rok>” znaczników), opis bez limitu zdań.
// Powtórne uruchomienie zastępuje te obiekty (id stałe); ręcznie dopisany wygląd (symbol, rodzajRuchu, grubosc…) zostaje.
// Użycie: node mapa-historyczna/narzedzia/import-ruchow-dokument.js 1950 [--sucho]   |   --wszystkie [--sucho]
const fs = require('fs');
const path = require('path');
const { KORZEN, ROBOCZE, INDEKS, plikRoku, wczytajIndeks, zapiszIndeks, wczytajRok, zapiszRok, czytajJson, kopia, liniePliku, rozbierzArgumenty, slug, zachowajWyglad, bez } = require('./wspolne');

const REGIONY = {
  korea: 'Korea', chiny: 'Chiny, Tajwan i Tybet', indochiny: 'Indochiny', azja: 'Azja i Pacyfik', 'bliski-wschod': 'Bliski Wschód',
  afryka: 'Afryka', europa: 'Europa', ameryki: 'Ameryki', swiat: 'Morza, oceany i świat',
};
const zasady = czytajJson(path.join(__dirname, 'zasady.json'));
const SZLAKI = czytajJson(path.join(__dirname, 'szlaki.json'));
const slownik = fs.existsSync(path.join(KORZEN, 'zrodla', 'miejsca.json')) ? czytajJson(path.join(KORZEN, 'zrodla', 'miejsca.json')) : {};
const norm = s => bez(s).toLowerCase().replace(/\s+/g, ' ').trim();
const slownikIdx = new Map(Object.entries(slownik).map(([k, v]) => [norm(k), v]));
const skrocSlug = (s, max = 80) => { if (s.length <= max) return s; const c = s.slice(0, max), i = c.lastIndexOf('-'); return i > 20 ? c.slice(0, i) : c; };
const LICZBA = '(-?\\d+(?:\\.\\d+)?)';

function rozwinSzlak(nazwa, glebokosc = 0) {
  if (glebokosc > 5) throw new Error(`szlak „${nazwa}” zapętla się`);
  const odwroc = nazwa.startsWith('!');
  const klucz = odwroc ? nazwa.slice(1) : nazwa;
  const lista = SZLAKI[klucz];
  if (!lista) throw new Error(`nieznany szlak ~${nazwa}`);
  let wynik = [];
  for (const el of lista) wynik.push(...(el.startsWith('~') ? rozwinSzlak(el.slice(1), glebokosc + 1) : [el]));
  return odwroc ? wynik.reverse() : wynik;
}
function punkt(s) {
  s = s.trim();
  let m = new RegExp(`^${LICZBA}\\s*,\\s*${LICZBA}$`).exec(s);
  if (m) return [+m[1], +m[2]];
  m = new RegExp(`^(.+?)@${LICZBA}\\s*,\\s*${LICZBA}$`).exec(s);
  if (m) return [+m[2], +m[3]];
  const v = slownikIdx.get(norm(s));
  if (!v) throw new Error(`nieznane miejsce „${s}” – podaj je jako Nazwa@szer,dł`);
  return v;
}
function trasa(s) {
  const czesci = [];
  for (const c of s.split(/->|→|>/).map(x => x.trim()).filter(Boolean)) {
    if (c.startsWith('~')) czesci.push(...rozwinSzlak(c.slice(1)));
    else czesci.push(c);
  }
  const pkt = czesci.map(punkt);
  for (const p of pkt) if (!(p[0] >= -90 && p[0] <= 90 && p[1] >= -180 && p[1] <= 180)) throw new Error(`współrzędne poza zakresem: ${p}`);
  // jak w edytorze mapy: kolejny punkt po tej samej stronie linii zmiany daty (trasa przez Pacyfik jest ciągła)
  return pkt.map(p => [...p]).map((p, i, t) => {
    if (i) p[1] = +(t[i - 1][1] + ((((p[1] - t[i - 1][1] + 180) % 360) + 360) % 360 - 180)).toFixed(4);
    return p;
  });
}

function wykonaj(rok, sucho) {
  const plikWpisow = path.join(ROBOCZE, 'ruchy-dokument', `wpisy-${rok}.json`);
  const plikPrzypisan = path.join(KORZEN, 'zrodla', String(rok), 'ruchy-dokument.txt');
  if (!fs.existsSync(plikWpisow) || !fs.existsSync(plikPrzypisan)) return { rok, brak: true };
  const wpisy = czytajJson(plikWpisow);
  const idx = wczytajIndeks();
  const panstwa = new Set(Object.values(idx.panstwa).map(p => p.nazwa));
  const ZRODLO = `dokument-ruchy-${rok}`;
  const bledy = [], uzyte = new Set(), idy = new Set(), wynik = [];
  for (const { nr, t } of liniePliku(plikPrzypisan)) {
    try {
      const p = t.split('|').map(s => s.trim());
      if (p.length < 5) throw new Error('wymagane pola: nr | strona | region | trasa | państwa');
      const w = wpisy.find(x => x.nr === +p[0]);
      if (!w) throw new Error(`nie ma wpisu nr ${p[0]}`);
      if (uzyte.has(w.nr)) throw new Error(`wpis ${w.nr} przypisany drugi raz`);
      uzyte.add(w.nr);
      const [, strona, region, trasaTxt, pan, kolorWlasny] = p;
      if (!REGIONY[region]) throw new Error(`nieznany region „${region}” (${Object.keys(REGIONY).join(', ')})`);
      const kolor = kolorWlasny && kolorWlasny.startsWith('#') ? kolorWlasny : zasady.koloryStron[strona];
      if (!kolor) throw new Error(`strona „${strona}” nie ma koloru – dopisz ją w zasady.json (koloryStron)`);
      const lista = pan.split(';').map(s => s.trim()).filter(Boolean);
      const zle = lista.filter(x => !panstwa.has(x));
      if (zle.length) throw new Error(`nieznane państwa: ${zle.join(', ')}`);
      if (!lista.length) throw new Error('brak państw');
      const pkt = trasa(trasaTxt);
      if (pkt.length < 2) throw new Error('trasa musi mieć co najmniej 2 punkty');
      const baza = skrocSlug(slug(w.nazwa));
      let id = `ruch-${baza}-${rok}`, n = 1;
      while (idy.has(id)) id = `ruch-${baza}-${++n}-${rok}`;
      idy.add(id);
      wynik.push({
        rok: +rok, rokDo: +rok, id, kat: `ruchy-${region}-${rok}`, typ: 'ruch', nazwa: w.nazwa, data: w.data, miejsceRegion: w.miejsce,
        strona, pkt, kolor, grubosc: zasady.grubosc.ruch, trasa: w.miejsce, opis: w.opis, panstwa: lista, zrodloInformacji: ZRODLO, _region: region,
      });
    } catch (e) { bledy.push(`ruchy-dokument.txt ${rok}:${nr}: ${e.message}`); }
  }
  const nieprzypisane = wpisy.filter(w => !uzyte.has(w.nr));
  const dane = wczytajRok(String(rok));
  const inne = dane.obiekty.filter(o => o.zrodloInformacji !== ZRODLO);
  const kolizje = wynik.filter(o => inne.some(x => x.id === o.id));
  for (const o of kolizje) { const i = wynik.indexOf(o); o.id = o.id.replace(new RegExp(`-${rok}$`), `-dok-${rok}`); }
  const wynikBezPol = () => wynik.forEach(o => { delete o._region; });
  const podsumowanie = { rok, wpisy: wpisy.length, przypisane: uzyte.size, obiekty: wynik.length, bledy, nieprzypisane: nieprzypisane.map(w => `#${w.nr} ${w.nazwa}`), kolizje: kolizje.length };
  if (bledy.length || nieprzypisane.length || sucho) return podsumowanie;
  // kategorie roku
  const uzyteRegiony = [...new Set(wynik.map(o => o._region))];
  console.log(`Kopia zapasowa ${rok}:`, path.relative(process.cwd(), kopia(`ruchy-dokument-${rok}`, [INDEKS, plikRoku(String(rok))])));
  for (const r of uzyteRegiony) {
    const k = { id: `ruchy-${r}-${rok}`, nazwa: `Ruchy wojsk: ${REGIONY[r]} (${rok})`, opis: `Ruchy wojsk z kalendarium ruchów wojsk, ${REGIONY[r]}, ${rok} r.`, nadrzedna: 'nad-wojsko' };
    const i = idx.kategorie.findIndex(x => x.id === k.id);
    if (i >= 0) idx.kategorie[i] = k; else idx.kategorie.push(k);
  }
  const stare = dane.obiekty.filter(o => o.zrodloInformacji === ZRODLO);
  wynikBezPol();
  zachowajWyglad(stare, wynik);
  dane.obiekty = [...inne, ...wynik];
  zapiszRok(String(rok), dane);
  zapiszIndeks(idx);
  return { ...podsumowanie, zapisano: true };
}

if (require.main === module) {
  const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
  const lata = opcje.wszystkie ? fs.readdirSync(path.join(ROBOCZE, 'ruchy-dokument')).map(f => +f.match(/\d{4}/)[0]).sort() : poz.map(Number);
  if (!lata.length) { console.error('Użycie: node import-ruchow-dokument.js <rok>… | --wszystkie [--sucho]'); process.exit(1); }
  let razem = 0, zle = 0;
  for (const rok of lata) {
    const w = wykonaj(rok, !!opcje.sucho);
    if (w.brak) { console.log(rok, '– brak pliku przypisań (zrodla/' + rok + '/ruchy-dokument.txt)'); continue; }
    const stan = w.bledy.length || w.nieprzypisane.length ? 'BŁĘDY' : w.zapisano ? 'zapisano' : 'sucho OK';
    console.log(`${rok}: wpisy ${w.wpisy}, przypisane ${w.przypisane}, ruchy ${w.obiekty}${w.kolizje ? ', zmieniono id (kolizja) ' + w.kolizje : ''} – ${stan}`);
    if (w.nieprzypisane.length) { console.log('  NIEPRZYPISANE:', w.nieprzypisane.join(' ; ')); zle++; }
    if (w.bledy.length) { console.log('  ' + w.bledy.join('\n  ')); zle++; }
    razem += w.obiekty;
  }
  console.log(`Razem ruchów: ${razem}${zle ? ' – są błędy, lata z błędami niezapisane' : ''}`);
  if (zle) process.exit(1);
}
module.exports = { wykonaj, trasa };
