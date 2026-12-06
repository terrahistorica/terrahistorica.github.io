// Krok 2b: warstwa terytorialna roku (obszary: okupacje, aneksje, państwa zależne, kolonie) z poprzedniego roku + zmiany.
// Kopiuje wszystkie obiekty typu "obszar" z roku <z> do roku <do> (id, kategoria, data i rok dostają nowy rok;
// opisy zostają – zmieniasz je tylko tam, gdzie zmienił się status), potem stosuje zrodla/<do>/obszary.txt:
//   usun <id>
//   edytuj <id> {"pole": "nowa wartość", ...}      – częściowa zmiana (geo podmieniane w całości)
//   dodaj {pełny obiekt obszaru; id wymagane}       – rok, rokDo i typ uzupełniane automatycznie
//   (id można podać w formie starej lub nowej, np. irak-1944 albo irak-1945)
// Użycie: node mapa-historyczna/narzedzia/kopiuj-obszary.js 1944 1945 [--lista] [--nadpisz] [--sucho]
//   --lista   wypisuje obszary roku <z> w zwartej formie (do przeglądu), nic nie zapisuje
const fs = require('fs');
const path = require('path');
const { KORZEN, INDEKS, plikRoku, wczytajRok, zapiszRok, kopia, liniePliku, rozbierzArgumenty } = require('./wspolne');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const [z, doRoku] = poz;
if (!z || (!doRoku && !opcje.lista)) { console.error('Użycie: node kopiuj-obszary.js <z> <do> [--lista] [--nadpisz] [--sucho]'); process.exit(1); }
const zrodlowe = wczytajRok(z).obiekty.filter(o => o.typ === 'obszar');

if (opcje.lista) {
  for (const o of zrodlowe) console.log([o.id, o.kat, o.rodzaj || '-', o.nazwa, o.status || ''].join(' | '));
  console.log(`\n${zrodlowe.length} obszarów w ${z}.`); process.exit(0);
}

const nowyRok = s => (typeof s === 'string' ? s.split(z).join(doRoku) : s);
const nowyId = id => (id.includes(z) ? id.split(z).join(doRoku) : `${id}-${doRoku}`);
const kopie = zrodlowe.map(o => {
  const n = JSON.parse(JSON.stringify(o));
  n.rok = +doRoku; n.rokDo = +doRoku;
  n.id = nowyId(o.id);
  if (n.kat && n.kat.endsWith('-' + z)) n.kat = nowyRok(n.kat);
  n.data = nowyRok(n.data);
  return n;
});
const bledy = [];
const znajdz = id => kopie.find(o => o.id === id || o.id === nowyId(id));
const zmiany = path.join(KORZEN, 'zrodla', doRoku, 'obszary.txt');
let nU = 0, nE = 0, nD = 0;
if (fs.existsSync(zmiany)) for (const { nr, t } of liniePliku(zmiany)) {
  try {
    const m = /^(usun|edytuj|dodaj)\s+(.*)$/s.exec(t);
    if (!m) throw new Error('polecenie musi zaczynać się od usun / edytuj / dodaj');
    if (m[1] === 'usun') {
      const o = znajdz(m[2].trim()); if (!o) throw new Error(`nie ma obszaru "${m[2].trim()}"`);
      kopie.splice(kopie.indexOf(o), 1); nU++;
    } else if (m[1] === 'edytuj') {
      const k = /^(\S+)\s+(\{.*\})$/s.exec(m[2]); if (!k) throw new Error('składnia: edytuj <id> {json}');
      const o = znajdz(k[1]); if (!o) throw new Error(`nie ma obszaru "${k[1]}"`);
      Object.assign(o, JSON.parse(k[2])); nE++;
    } else {
      const o = JSON.parse(m[2]); if (!o.id) throw new Error('obiekt bez id');
      if (kopie.some(x => x.id === o.id)) throw new Error(`id "${o.id}" już istnieje`);
      kopie.push({ rok: +doRoku, rokDo: +doRoku, typ: 'obszar', ...o }); nD++;
    }
  } catch (e) { bledy.push(`obszary.txt:${nr}: ${e.message}`); }
}
const przestarzale = kopie.filter(o => [o.nazwa, o.status, o.opis, o.data].some(s => typeof s === 'string' && s.includes(z)));
console.log(`Obszary z ${z}: ${zrodlowe.length}; po zmianach (${nU} usunięć, ${nE} edycji, ${nD} dodań): ${kopie.length}.`);
console.log(`Obiekty, w których tekst nadal wspomina rok ${z} (do przeglądu, nie zawsze błąd): ${przestarzale.length}`);
if (opcje['pokaz-przestarzale']) przestarzale.forEach(o => console.log('  ' + o.id + ' | ' + o.nazwa));
if (bledy.length) { console.log('BŁĘDY (nic nie zapisano):\n  ' + bledy.join('\n  ')); process.exit(1); }
if (opcje.sucho) { console.log('Tryb --sucho: nic nie zapisano.'); process.exit(0); }

const cel = wczytajRok(doRoku);
if (cel.obiekty.some(o => o.typ === 'obszar') && !opcje.nadpisz) {
  console.error(`Rok ${doRoku} ma już obszary – żeby je zastąpić, dodaj --nadpisz (ręczne zmiany w nich przepadną).`); process.exit(1);
}
console.log('Kopia zapasowa:', path.relative(process.cwd(), kopia(`obszary-${doRoku}`, [INDEKS, plikRoku(doRoku)])));
cel.obiekty = [...cel.obiekty.filter(o => o.typ !== 'obszar'), ...kopie];
zapiszRok(doRoku, cel);
console.log(`Zapisano ${path.relative(process.cwd(), plikRoku(doRoku))}: razem obiektów ${cel.obiekty.length}.`);
