// Wspólne funkcje narzędzi mapy historycznej: ścieżki, odczyt/zapis plików lat, kopie zapasowe.
const fs = require('fs');
const path = require('path');

const KORZEN = path.resolve(__dirname, '..');            // mapa-historyczna/
const DANE = path.join(KORZEN, 'dane');
const INDEKS = path.join(DANE, 'obiekty.json');
const KOPIE = path.join(DANE, '_kopie');
const ROBOCZE = path.join(__dirname, 'robocze');          // pliki pośrednie (wpisy z PDF, przypisania)

function czytajJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function zapiszJson(p, o) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o, null, 1) + '\n', 'utf8'); }

const plikRoku = rok => path.join(DANE, 'obiekty', rok + '.json');
const wczytajIndeks = () => czytajJson(INDEKS);
const zapiszIndeks = o => zapiszJson(INDEKS, o);
// Rok podzielony na kwartały (pliki 1939-I.json … 1939-IV.json, w indeksie z polem "kwartal"): obiekty trwające dłużej
// niż kwartał są w plikach każdego z nich, więc odczyt łączy pliki i pomija powtórzone id. Zapis (zapiszRok) takiego roku
// nie jest obsługiwany – edytuje się pliki kwartałów.
const plikiKwartalow = rok => wczytajIndeks().pliki.filter(p => p.kwartal != null && p.od <= +rok && +rok <= p.do).map(p => path.join(DANE, p.plik));
function wczytajRok(rok) {
  const p = plikRoku(rok);
  if (!fs.existsSync(p) && plikiKwartalow(rok).length) {
    const widziane = new Set(), obiekty = [];
    for (const f of plikiKwartalow(rok)) for (const o of czytajJson(f).obiekty) if (!widziane.has(o.id)) { widziane.add(o.id); obiekty.push(o); }
    return { od: +rok, do: +rok, obiekty };
  }
  return fs.existsSync(p) ? czytajJson(p) : { od: +rok, do: +rok, obiekty: [] };
}
const zapiszRok = (rok, d) => zapiszJson(plikRoku(rok), d);

// Kopia zapasowa podanych plików do dane/_kopie/RRRR-MM-DD-przed-<nazwa>[-n]/ (folder jest w .gitignore).
function kopia(nazwa, pliki) {
  const d = new Date();
  const dzien = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let folder = path.join(KOPIE, `${dzien}-przed-${nazwa}`), n = 1;
  while (fs.existsSync(folder)) folder = path.join(KOPIE, `${dzien}-przed-${nazwa}-${++n}`);
  fs.mkdirSync(folder, { recursive: true });
  for (const p of pliki) if (fs.existsSync(p)) fs.copyFileSync(p, path.join(folder, path.basename(p)));
  return folder;
}

// Odczyt prostych plików tekstowych z komentarzami (# ...) i pustymi liniami.
function liniePliku(p) {
  return fs.readFileSync(p, 'utf8').split(/\r?\n/).map(l => l.replace(/^﻿/, '')).map((l, i) => ({ nr: i + 1, t: l.trim() })).filter(l => l.t && !l.t.startsWith('#'));
}

function rozbierzArgumenty(argv) {
  const poz = [], opcje = {};
  for (const a of argv) { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); if (m) opcje[m[1]] = m[2] === undefined ? true : m[2]; else poz.push(a); }
  return { poz, opcje };
}

const bez = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
const slug = s => bez(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Kategoria z pliku źródłowego: najpierw wersja roczna (front-wschodni -> front-wschodni-1945),
// potem kategoria wspólna dla wielu lat (np. psz, imp-gb). Zwraca null, gdy nie ma żadnej.
function rozwiazKategorie(katIdy, s, rok) {
  const baza = s.replace(new RegExp(`-${rok}$`), '');
  if (katIdy.has(`${baza}-${rok}`)) return `${baza}-${rok}`;
  return katIdy.has(s) ? s : null;
}

// Pola wyglądu dopisywane do znaczników ręcznie (symbol zamiast kółka, wielkość – patrz wspolne/SYMBOLE.md).
// Import zastępuje obiekty nowymi wersjami, więc te pola przechodzą ze starej wersji obiektu o tym samym id
// na nową (o ile nowa ich nie ma). Zwraca liczbę obiektów, którym je przeniesiono.
// Tak samo przechodzą pola ruchów wojsk dopisywane ręcznie: rodzajRuchu (wzór linii i grot – wspolne/RUCHY.md),
// rodzajDzialan, trasa, celStrategiczny, rezultat i szczegoly (wspolne/RUCHY-SZCZEGOLY.md).
const POLA_WYGLADU = ['symbol', 'rozmiar', 'rodzajRuchu', 'rodzajDzialan', 'trasa', 'celStrategiczny', 'rezultat', 'szczegoly'];
function zachowajWyglad(stare, nowe) {
  const wgId = new Map(stare.map(o => [o.id, o]));
  let ile = 0;
  for (const o of nowe) {
    const s = wgId.get(o.id);
    if (!s) continue;
    const pola = POLA_WYGLADU.filter(p => s[p] != null && o[p] == null);
    for (const p of pola) o[p] = s[p];
    // Grubość ruchu/deportacji: import zawsze ustawia domyślną (zasady.json), więc starą, ustawioną wcześniej
    // (np. dopasuj-wyglad.js albo edytorem) przenosimy, gdy różni się od świeżej domyślnej.
    let grub = false;
    if ((o.typ === 'ruch' || o.typ === 'deportacja') && s.grubosc != null && s.grubosc !== o.grubosc) { o.grubosc = s.grubosc; grub = true; }
    if (pola.length || grub) ile++;
  }
  return ile;
}

module.exports = {
  plikiKwartalow, KORZEN, DANE, INDEKS, KOPIE, ROBOCZE, czytajJson, zapiszJson, plikRoku, wczytajIndeks, zapiszIndeks, wczytajRok, zapiszRok, kopia, liniePliku, rozbierzArgumenty, bez, slug, rozwiazKategorie, zachowajWyglad };
