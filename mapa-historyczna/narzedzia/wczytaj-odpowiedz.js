// Wczytuje odpowiedź ChatGPT (pliki oddzielone znacznikami „@@@ PLIK nazwa”) do zrodla/<rok>/ i uruchamia potok:
//   indeks-roku → kopiuj-obszary <rok-1> <rok> (gdy odpowiedź ma obszary.txt) → import-ruchow (gdy ma ruchy.txt) → sprawdz --geometria
// Odpowiedź może być podzielona na części (np. osobno obszary i ruchy) – wczytuj każdą osobnym plikiem odpowiedzi.
// Użycie (z folderu głównego repozytorium):
//   node mapa-historyczna/narzedzia/wczytaj-odpowiedz.js <rok> [plik-z-odpowiedzia] [--ponownie] [--sucho]
// Domyślny plik odpowiedzi: mapa-historyczna/narzedzia/robocze/chatgpt/odpowiedz-<rok>.txt
//   --ponownie  rok ma już obszary z poprzedniego wczytania – zastąp je (ręczne zmiany obszarów przepadną)
//   --dopisz    odpowiedź jest kolejną częścią obszarów/ruchów – dopisz do istniejących plików zamiast je zastępować
//   --sucho     zapisz pliki źródłowe i sprawdź obszary/ruchy „na sucho” (bez indeksu i bez zapisu do dane/obiekty)
// Raport z przebiegu trafia też do robocze/chatgpt/raport-<rok>.txt – można go wkleić ChatGPT do poprawek.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { KORZEN, rozbierzArgumenty } = require('./wspolne');

const { poz, opcje } = rozbierzArgumenty(process.argv.slice(2));
const rok = poz[0];
if (!/^\d{4}$/.test(rok || '')) { console.error('Użycie: node wczytaj-odpowiedz.js <rok> [plik] [--ponownie] [--dopisz] [--sucho]'); process.exit(1); }
const folderRob = path.join(__dirname, 'robocze', 'chatgpt');
const plikOdp = poz[1] ? path.resolve(poz[1]) : path.join(folderRob, `odpowiedz-${rok}.txt`);
if (!fs.existsSync(plikOdp)) { console.error('Brak pliku z odpowiedzią ChatGPT:', plikOdp); process.exit(1); }
const zrodla = path.join(KORZEN, 'zrodla', rok);
fs.mkdirSync(zrodla, { recursive: true });

const raport = [];
const pisz = (...a) => { const t = a.join(' '); raport.push(t); console.log(t); };

// ---- 1. Podział odpowiedzi na pliki ----
const tekst = fs.readFileSync(plikOdp, 'utf8').replace(/^﻿/, '');
const pliki = {};
let biezacy = null;
for (const linia of tekst.split(/\r?\n/)) {
  const m = /^\s*@@@\s*PLIK\s+(\S+)\s*$/i.exec(linia);
  if (m) { biezacy = m[1].toLowerCase(); pliki[biezacy] = []; continue; }
  if (/^\s*@@@\s*KONIEC/i.test(linia)) { biezacy = null; continue; }
  if (biezacy === null) continue;
  if (/^\s*```/.test(linia)) continue;            // ogrodzenia bloków kodu z czatu
  pliki[biezacy].push(linia);
}
const zawartosc = n => (pliki[n] ? pliki[n].join('\n').replace(/^\n+|\n+$/g, '') + '\n' : null);
const dozwolone = ['obszary.txt', 'ruchy.txt', 'ksztalty.json', 'kategorie-dodatek.txt', 'panstwa-dodatek.txt', 'strony.txt', 'uwagi.txt'];
const nieznane = Object.keys(pliki).filter(n => !dozwolone.includes(n));
if (nieznane.length) pisz('UWAGA: pominięto nieznane pliki w odpowiedzi:', nieznane.join(', '));
if (!Object.keys(pliki).length) { console.error('Nie znaleziono żadnego znacznika „@@@ PLIK nazwa” w odpowiedzi.'); process.exit(1); }

const kopiaStara = p => { if (fs.existsSync(p)) fs.copyFileSync(p, p + '.bak'); };
const zapisz = (nazwa, tresc) => { const p = path.join(zrodla, nazwa); kopiaStara(p); fs.writeFileSync(p, tresc, 'utf8'); pisz(`Zapisano zrodla/${rok}/${nazwa}`); };

for (const n of ['obszary.txt', 'ruchy.txt']) {
  if (!zawartosc(n)) continue;
  const p = path.join(zrodla, n);
  if (opcje.dopisz && fs.existsSync(p)) {          // kolejna część tego samego pliku: dopisz na końcu
    kopiaStara(p); fs.appendFileSync(p, '\n' + zawartosc(n), 'utf8'); pisz(`Dopisano do zrodla/${rok}/${n}`);
  } else zapisz(n, zawartosc(n));
}

if (zawartosc('ksztalty.json')) {
  try { JSON.parse(zawartosc('ksztalty.json')); zapisz('ksztalty.json', zawartosc('ksztalty.json')); }
  catch (e) { pisz('BŁĄD: ksztalty.json nie jest poprawnym JSON-em –', e.message); }
}

// Dopisywanie do istniejących plików (tylko nowe wiersze, bez dubli)
function dopisz(plikDodatek, plikDocelowy, klucz) {
  const t = zawartosc(plikDodatek); if (!t) return;
  const p = path.join(zrodla, plikDocelowy);
  const stare = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  const maKlucze = new Set(stare.split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => klucz(l)));
  const nowe = t.split('\n').filter(l => l.trim() && !l.trim().startsWith('#') && !maKlucze.has(klucz(l)));
  if (!nowe.length) { pisz(`${plikDodatek}: nic nowego do dopisania`); return; }
  fs.writeFileSync(p, stare + (stare && !stare.endsWith('\n') ? '\n' : '') + nowe.join('\n') + '\n', 'utf8');
  pisz(`Dopisano do zrodla/${rok}/${plikDocelowy}: ${nowe.length} wierszy`);
}
dopisz('kategorie-dodatek.txt', 'kategorie.txt', l => l.split('|')[0].trim());
dopisz('panstwa-dodatek.txt', 'panstwa.txt', l => l.split('|')[0].trim());

// Nowe strony ruchów → zasady.json → koloryStron (wstawka tekstowa, żeby nie zmieniać formatowania pliku)
if (zawartosc('strony.txt')) {
  const pz = path.join(__dirname, 'zasady.json');
  let z = fs.readFileSync(pz, 'utf8');
  const istn = JSON.parse(z).koloryStron;
  const nowe = [];
  for (const l of zawartosc('strony.txt').split('\n')) {
    const m = /^\s*([^|#]+?)\s*\|\s*(#[0-9a-fA-F]{6})\s*$/.exec(l);
    if (!m) { if (l.trim() && !l.trim().startsWith('#')) pisz('BŁĄD w strony.txt (oczekiwano „Nazwa | #rrggbb”):', l); continue; }
    if (istn[m[1]]) { pisz(`Strona „${m[1]}” już istnieje (${istn[m[1]]}) – pominięto`); continue; }
    nowe.push(`  ${JSON.stringify(m[1])}: ${JSON.stringify(m[2].toLowerCase())}`);
  }
  if (nowe.length) {
    const koniec = z.indexOf('\n },', z.indexOf('"koloryStron"'));
    z = z.slice(0, koniec) + ',\n' + nowe.join(',\n') + z.slice(koniec);
    JSON.parse(z);                                   // zabezpieczenie: wynik musi być poprawnym JSON-em
    fs.writeFileSync(pz, z, 'utf8');
    pisz(`Dopisano ${nowe.length} stron do zasady.json`);
  }
}
if (zawartosc('uwagi.txt')) { zapisz('uwagi.txt', zawartosc('uwagi.txt')); pisz('\n--- UWAGI CHATGPT (do Twojej weryfikacji) ---\n' + zawartosc('uwagi.txt') + '--- koniec uwag ---\n'); }

// ---- 2. Potok skryptów ----
const repo = path.resolve(KORZEN, '..');
function krok(nazwa, skrypt, args) {
  pisz(`\n>>> ${nazwa}`);
  const r = spawnSync(process.execPath, [path.join(__dirname, skrypt), ...args], { cwd: repo, encoding: 'utf8' });
  const wyjscie = ((r.stdout || '') + (r.stderr || '')).trim();
  if (wyjscie) pisz(wyjscie);
  return r.status === 0;
}
const prev = String(+rok - 1);
let ok = opcje.sucho ? true : krok('Indeks roku (kategorie, państwa, kształty)', 'indeks-roku.js', [rok]);
if (ok && pliki['obszary.txt'] && fs.existsSync(path.join(zrodla, 'obszary.txt'))) {
  const arg = [prev, rok]; if (opcje.ponownie || opcje.dopisz) arg.push('--nadpisz'); if (opcje.sucho) arg.push('--sucho');
  ok = krok('Obszary (kopia z poprzedniego roku + zmiany)', 'kopiuj-obszary.js', arg);
}
if (ok && pliki['ruchy.txt'] && fs.existsSync(path.join(zrodla, 'ruchy.txt'))) {
  const arg = [rok]; if (opcje.sucho) arg.push('--sucho');
  ok = krok('Ruchy wojsk', 'import-ruchow.js', arg);
}
if (ok && !opcje.sucho) ok = krok('Kontrola (sprawdz.js --geometria)', 'sprawdz.js', [rok, '--geometria']);

pisz(ok ? '\nGOTOWE – bez błędów blokujących. Przejrzyj UWAGI wyżej i obejrzyj rok w przeglądarce.'
        : '\nSĄ BŁĘDY – nic z tego kroku nie trafiło do danych. Wklej ChatGPT sekcję BŁĘDY (lub cały raport) i poproś o poprawioną wersję wskazanych plików.');
fs.mkdirSync(folderRob, { recursive: true });
fs.writeFileSync(path.join(folderRob, `raport-${rok}.txt`), raport.join('\n') + '\n', 'utf8');
console.log(`Raport zapisano: ${path.join(folderRob, `raport-${rok}.txt`)}`);
process.exit(ok ? 0 : 1);
