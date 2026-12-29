// Spis osób do zakładki „Osoby”: archiwum/dane/osoby.json.
//   node archiwum/narzedzia/spis-osob.js
// Bierze część „Ludzie” z teczek i pełnych opracowań oraz karty postaci (dane/postacie/spis.json). Uruchomić po każdej zmianie w teczkach albo kartach.
// Kolejność alfabetyczna według nazwiska; gdy samo ostatnie słowo nie wystarcza, nazwisko albo podział jest w WYJATKI.
const fs = require('fs'), path = require('path');
const dane = path.resolve(__dirname, '../dane');
const czytaj = p => JSON.parse(fs.readFileSync(path.join(dane, p), 'utf8'));
const spis = czytaj('teczki/spis.json');

// null = grupa ludzi bez nazwisk (nie ma jej w spisie); lista = osoby opisane razem: [imię i nazwisko, nazwisko do sortowania, kim była – gdy w teczce jest liczba mnoga]
const WYJATKI = {
  'Mieszkańcy Karabołki': null, 'Żołnierze i więźniowie': null, 'Trzej pracownicy banku': null,
  'Nikita Pietrow i Arsienij Rogiński': [['Nikita Pietrow', 'Pietrow', 'badacz z Memoriału'], ['Arsienij Rogiński', 'Rogiński', 'badacz z Memoriału']],
  'Ferdynand Żyła i Jan Wołoszyn': [['Ferdynand Żyła', 'Żyła', 'bankowiec, „Michał I”'], ['Jan Wołoszyn', 'Wołoszyn', 'bankowiec, „Michał II”']],
  'Édouard Daladier i Paul Reynaud': [['Édouard Daladier', 'Daladier', 'były premier Francji'], ['Paul Reynaud', 'Reynaud', 'były premier Francji']],
  'Anastas Mikojan i Froł Kozłow': [['Anastas Mikojan', 'Mikojan', 'wysłannik Chruszczowa'], ['Froł Kozłow', 'Kozłow', 'wysłannik Chruszczowa']],
  'Komendant D. A. Cepkow': [['D. A. Cepkow', 'Cepkow']],
  'Wang Xuan': [['Wang Xuan', 'Wang']], 'Pham Thanh Cong': [['Pham Thanh Cong', 'Pham']],
  'Enrique Rodríguez Larreta': [['Enrique Rodríguez Larreta', 'Rodríguez Larreta']]
};
const nazwisko = imie => imie.replace(/\s*„[^”]*”/g, '').trim().split(' ').at(-1);
const bezPrzypisow = t => t.replace(/\{\d+\}/g, '');

const osoby = new Map();
for (const [rodzaj, lista, folder] of [['teczka', spis.teczki, 'teczki'], ['opracowanie', spis.opracowania, 'opracowania']]) for (const wpis of lista) {
  for (const o of czytaj(`${folder}/${wpis.id}.json`).ludzie?.osoby ?? []) {
    const kto = o.imie in WYJATKI ? WYJATKI[o.imie] : [[o.imie, nazwisko(o.imie)]];
    for (const [imie, naz, kim] of kto ?? []) {
      const klucz = imie.replace(/\s*„[^”]*”/g, '');                       // „Sęk” w dwóch teczkach to jedna osoba
      if (!osoby.has(klucz)) osoby.set(klucz, { imie, nazwisko: naz, wpisy: [] });
      osoby.get(klucz).wpisy.push({ [rodzaj]: wpis.id, tytul: wpis.tytul ?? spis.teczki.find(t => t.id === wpis.id).tytul, kto: kim ?? bezPrzypisow(o.kto), tekst: bezPrzypisow(o.tekst) });
    }
  }
}
// Karta postaci: osoba nie musi występować w żadnej teczce
if (fs.existsSync(path.join(dane, 'postacie/spis.json'))) for (const p of czytaj('postacie/spis.json').postacie) {
  const klucz = p.imie.replace(/\s*„[^”]*”/g, '');
  if (!osoby.has(klucz)) osoby.set(klucz, { imie: p.imie, nazwisko: p.nazwisko, wpisy: [] });
  osoby.get(klucz).karta = { id: p.id, kto: p.kto, tekst: p.podtytul, minuty: p.minuty };
}
const lista = [...osoby.values()].sort((a, b) => a.nazwisko.localeCompare(b.nazwisko, 'pl') || a.imie.localeCompare(b.imie, 'pl'));
const plik = path.join(dane, 'osoby.json'), tmp = `${plik}.${process.pid}.tmp`;   // zapis przez plik tymczasowy, bo skrypt może działać w kilku wątkach naraz
fs.writeFileSync(tmp, '{\n"opis":"Plik tworzy skrypt archiwum/narzedzia/spis-osob.js – nie zmieniać ręcznie",\n"osoby":[\n' + lista.map(o => JSON.stringify(o)).join(',\n') + '\n]}\n');
try { fs.renameSync(tmp, plik); } catch { fs.copyFileSync(tmp, plik); fs.rmSync(tmp, { force: true }); }
console.log(`Osoby: ${lista.length}, w kilku teczkach: ${lista.filter(o => o.wpisy.length > 1).map(o => o.imie).join(', ')}`);
