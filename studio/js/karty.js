// Karty (zakładki) z otwartymi plikami i zapisywanie.
//
// Każdy plik tekstowy dostaje własny dokument edytora: tekst, historię cofania (Ctrl+Z) i kursor.
// Obrazy i inne pliki otwierają się w karcie z podglądem.
//
// Zapis (Ctrl+S) jest ostrożny:
//   • plik JSON z błędem nie zostanie zapisany – studio pokaże, w którym wierszu jest błąd,
//   • jeśli plik zmienił się na dysku od chwili otwarcia (np. w VS Code), studio najpierw zapyta,
//   • przed zapisem pokazuje podgląd zmian (można wyłączyć),
//   • tuż przed nadpisaniem robi kopię zapasową w studio/_kopie (kopie.js); bez udanej kopii nie zapisuje,
//   • zachowane są końce linii (LF/CRLF) i znak BOM pliku.

import { czytajTekst, zapiszTekst, sprawdzJson, dekoduj, bajtyDoZapisu, rowneBajty } from './pliki.js';
import { typPliku, rozmiar, esc, data } from './pomocnicze.js';
import { trybDlaPliku, czyPlikJson } from './edytor.js';
import { pokazPodglad, pokazPowitanie } from './podglad.js';
import { uchwytZeSciezki } from './folder.js';
import { zapytaj } from './okno.js';
import { oknoRoznic } from './roznice.js';
import { LIMIT_KOPII } from './kopie.js';

const PROG_DLUGIEJ_LINII = 200_000;          // znaków w jednej linii – powyżej edycja robi się bardzo wolna
const PROG_ZA_DUZEGO = 30 * 1024 * 1024;     // bajtów – większych plików edytor nie otwiera (tylko podgląd)
const KLUCZ_KARTY = 'studio:karty';
const KLUCZ_ZAWIJANIE = 'studio:zawijanie';
const KLUCZ_PODGLAD_ZMIAN = 'studio:podglad-zmian';
const godzina = () => new Date().toLocaleTimeString('pl-PL');
const liczba = n => n.toLocaleString('pl-PL');
const bezCR = t => t.replace(/\r\n?/g, '\n');   // do porównań: końce linii jak w edytorze

/**
 * cm – edytor (albo null, gdy biblioteka się nie wczytała – wtedy wszystko w trybie podglądu)
 * el – elementy strony: pasek, narzedzia, sciezka, stanPliku, edytor, podglad, zapisz, zawijanie
 * kopie – kopie zapasowe (kopie.js)
 */
export function utworzKarty({ cm, el, kopie, ustawStan, ustawStanPrawy, naAktywacje, naZapisano }) {
  const karty = [];
  let aktywna = null;
  let czasJson = null;
  let przywracanie = false;
  let zawijanie = localStorage.getItem(KLUCZ_ZAWIJANIE) === '1';
  let podgladZmian = localStorage.getItem(KLUCZ_PODGLAD_ZMIAN) !== '0';   // domyślnie włączony
  const zapisywane = new Set();

  const brudna = k => k.rodzaj === 'tekst' && !k.doc.isClean(k.czystaGeneracja);

  // ---------- otwieranie ----------
  async function otworz(uchwyt, sciezka, { cicho = false, aktywuj: czyAktywowac = true } = {}) {
    const istniejaca = karty.find(k => k.sciezka === sciezka);
    if (istniejaca) { if (czyAktywowac) aktywuj(istniejaca); return istniejaca; }

    const typ = typPliku(uchwyt.name);
    const k = { sciezka, uchwyt, nazwa: uchwyt.name, typ, rodzaj: 'podglad' };

    if (typ.rodzaj === 'tekst' && cm) {
      let dane = null;
      try {
        const plik = await uchwyt.getFile();
        if (plik.size > PROG_ZA_DUZEGO) {
          if (!cicho) ustawStan(`${uchwyt.name} jest za duży do edytora (${rozmiar(plik.size)}) – pokazano tylko podgląd początku.`, 'blad');
        } else {
          dane = await czytajTekst(uchwyt);
        }
      } catch (e) {
        if (!cicho) ustawStan(`Nie udało się otworzyć ${sciezka}: ${e.message}`, 'blad');
        return null;
      }

      if (dane) {
        let tylko = false, powod = '';
        if (dane.zleKodowanie) { tylko = true; powod = 'plik nie jest w UTF-8 – zapis mógłby zepsuć znaki'; }
        const dluga = dane.najdluzsza > PROG_DLUGIEJ_LINII;
        if (dluga) {
          let wybor = 'odczyt';
          if (!cicho) {
            wybor = await zapytaj({
              tytul: 'Bardzo długa linia',
              tresc: `<p>Plik <b>${esc(uchwyt.name)}</b> ma linię długą na <b>${liczba(dane.najdluzsza)}</b> znaków
                (tak zapisane są np. pliki lat <code>lata/*.geojson</code> – cały plik w jednej linii).</p>
                <p>Można go spokojnie oglądać, ale edycja byłaby bardzo wolna: każde naciśnięcie klawisza
                to kilka sekund czekania.</p>`,
              przyciski: [
                { tekst: 'Anuluj', wartosc: null },
                { tekst: 'Otwórz do edycji (wolno)', wartosc: 'edycja' },
                { tekst: 'Otwórz tylko do odczytu', wartosc: 'odczyt', glowny: true }
              ]
            });
            if (!wybor) return null;
          }
          if (wybor === 'odczyt') { tylko = true; powod ||= 'bardzo długa linia'; }
        }
        Object.assign(k, {
          rodzaj: 'tekst',
          dlugaLinia: dluga,
          tylkoOdczyt: tylko,
          powodTylkoOdczyt: powod,
          json: czyPlikJson(uchwyt.name),
          bladJson: null,
          liniaBledu: null,
          zmienionaNaDysku: false
        });
        ustawDane(k, dane);
      }
    }

    // w czasie czekania (np. na okienko) ten sam plik mógł zostać otwarty drugi raz
    const juz = karty.find(x => x.sciezka === sciezka);
    if (juz) { if (czyAktywowac) aktywuj(juz); return juz; }

    k.el = elementKarty(k);
    el.pasek.append(k.el);
    karty.push(k);
    if (k.json) sprawdzJsonKarty(k);
    odswiezKarte(k);
    odswiezNazwy();
    if (czyAktywowac) aktywuj(k);
    zapiszListe();
    return k;
  }

  /** Wstawia świeżo przeczytany tekst do karty (nowy dokument edytora). */
  function ustawDane(k, dane) {
    k.doc = window.CodeMirror.Doc(dane.tekst, k.dlugaLinia ? null : trybDlaPliku(k.nazwa));
    k.czystaGeneracja = k.doc.changeGeneration();
    k.eol = dane.eol;
    k.bom = dane.bom;
    k.mieszane = dane.mieszane;
    k.lastModified = dane.lastModified;
    k.rozmiar = dane.rozmiar;
    k.liniaBledu = null;
  }

  function elementKarty(k) {
    const t = document.createElement('div');
    t.className = 'karta';
    t.setAttribute('role', 'tab');
    t.tabIndex = 0;
    t.title = k.sciezka;
    t.innerHTML = `<span class="znaczek ${k.typ.klasa}">${esc(k.typ.etykieta)}</span>
      <span class="karta-nazwa">${esc(k.nazwa)}</span><span class="karta-folder"></span>
      <button type="button" class="karta-zamknij" title="Zamknij kartę"><span class="kropka-zmian">●</span><span class="krzyzyk">×</span></button>`;
    t.addEventListener('click', e => { if (!e.target.closest('.karta-zamknij')) aktywuj(k); });
    t.addEventListener('keydown', e => { if (e.key === 'Enter') aktywuj(k); });
    t.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });     // środkowy przycisk: bez przewijania
    t.addEventListener('auxclick', e => { if (e.button === 1) zamknij(k); });             // środkowy przycisk zamyka kartę
    t.querySelector('.karta-zamknij').addEventListener('click', e => { e.stopPropagation(); zamknij(k); });
    return t;
  }

  function odswiezKarte(k) {
    k.el.classList.toggle('brudna', brudna(k));
    k.el.classList.toggle('tylko-odczyt', !!k.tylkoOdczyt);
    k.el.classList.toggle('aktywna', k === aktywna);
    k.el.setAttribute('aria-selected', k === aktywna);
  }

  /** Przy kilku kartach o tej samej nazwie (np. index.html) dopisuje nazwę folderu. */
  function odswiezNazwy() {
    const ile = {};
    for (const k of karty) ile[k.nazwa] = (ile[k.nazwa] ?? 0) + 1;
    for (const k of karty) {
      const czesci = k.sciezka.split('/');
      k.el.querySelector('.karta-folder').textContent = ile[k.nazwa] > 1 && czesci.length > 1 ? czesci.at(-2) : '';
    }
  }

  // ---------- przełączanie ----------
  function aktywuj(k) {
    aktywna = k;
    for (const x of karty) odswiezKarte(x);
    k.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (k.rodzaj === 'tekst') {
      el.podglad.hidden = true;
      el.edytor.hidden = false;
      el.narzedzia.hidden = false;
      if (cm.getDoc() !== k.doc) cm.swapDoc(k.doc);
      cm.setOption('readOnly', !!k.tylkoOdczyt);
      cm.setOption('lineWrapping', zawijanie && !k.dlugaLinia);
      cm.refresh();
      cm.focus();
    } else {
      el.edytor.hidden = true;
      el.narzedzia.hidden = true;
      el.podglad.hidden = false;
      pokazPodglad(el.podglad, { uchwyt: k.uchwyt, sciezka: k.sciezka });
    }
    odswiezNarzedzia();
    odswiezStanPrawy();
    naAktywacje?.(k.sciezka);
    zapiszListe();
    sprawdzNaDysku(k);
  }

  function pokazPusto() {
    aktywna = null;
    el.edytor.hidden = true;
    el.narzedzia.hidden = true;
    el.podglad.hidden = false;
    cm?.swapDoc(window.CodeMirror.Doc(''));     // odłącza dokument zamkniętej karty
    pokazPowitanie(el.podglad);
    odswiezStanPrawy();
    naAktywacje?.(null);
  }

  // ---------- zamykanie ----------
  async function zamknij(k) {
    if (brudna(k)) {
      aktywuj(k);
      const w = await zapytaj({
        tytul: 'Niezapisane zmiany',
        tresc: `<p>Plik <b>${esc(k.nazwa)}</b> ma zmiany, których jeszcze nie zapisano.</p>`,
        przyciski: [
          { tekst: 'Anuluj', wartosc: null },
          { tekst: 'Zamknij bez zapisu', wartosc: 'porzuc', niebezpieczny: true },
          { tekst: '💾 Zapisz i zamknij', wartosc: 'zapisz', glowny: true }
        ]
      });
      if (!w) return false;
      if (w === 'zapisz' && !(await zapisz(k))) return false;
    }
    const i = karty.indexOf(k);
    if (i < 0) return true;
    karty.splice(i, 1);
    k.el.remove();
    if (aktywna === k) {
      const nastepna = karty[i] ?? karty[i - 1];
      if (nastepna) aktywuj(nastepna); else pokazPusto();
    }
    odswiezNazwy();
    zapiszListe();
    return true;
  }

  /** Zamyka wszystkie karty BEZ pytania (np. przy zmianie folderu – pytanie zadaje glowny.js). */
  function zamknijWszystkie() {
    for (const k of karty) k.el.remove();
    karty.length = 0;
    pokazPusto();
  }

  // ---------- zapis ----------
  async function zapisz(k = aktywna, { bezPodgladu = false } = {}) {
    if (!k) return false;
    if (k.rodzaj !== 'tekst') { ustawStan('Tego pliku nie edytuje się w studiu – nie ma czego zapisać.'); return false; }
    if (k.tylkoOdczyt) { ustawStan(`Plik jest otwarty tylko do odczytu (${k.powodTylkoOdczyt}) – nie można go zapisać.`, 'blad'); return false; }
    if (zapisywane.has(k)) return false;

    const tekst = k.doc.getValue();          // wiersze połączone znakiem \n (tak liczy pozycje edytor)
    const generacja = k.doc.changeGeneration(true);
    if (k.json) {
      const blad = sprawdzJsonKarty(k, tekst);
      if (blad) {
        if (k !== aktywna) aktywuj(k);
        przejdzDoBledu(k);
        ustawStan(`Nie zapisano ${k.nazwa} – błąd w JSON${blad.wiersz ? ` (wiersz ${blad.wiersz}, kolumna ${blad.kolumna})` : ''}: ${blad.komunikat}`, 'blad');
        return false;
      }
    }

    zapisywane.add(k);
    try {
      // czy ktoś (VS Code, skrypt) nie zmienił pliku od chwili otwarcia?
      let naDysku;
      try {
        naDysku = await k.uchwyt.getFile();
      } catch (e) {
        ustawStan(`Nie zapisano – pliku ${k.sciezka} nie ma już na dysku (usunięty albo przeniesiony?).`, 'blad');
        return false;
      }
      if (naDysku.lastModified !== k.lastModified) {
        const w = await zapytaj({
          tytul: 'Plik zmienił się na dysku',
          tresc: `<p>Plik <b>${esc(k.nazwa)}</b> został zmieniony poza studiem (np. w VS Code albo przez skrypt)
            od chwili, gdy otwarto go tutaj.</p>
            <p>Zapis teraz <b>zastąpi tamte zmiany</b> wersją ze studia.</p>`,
          przyciski: [
            { tekst: 'Anuluj', wartosc: null, glowny: true },
            { tekst: 'Zastąp wersją ze studia', wartosc: 'nadpisz', niebezpieczny: true }
          ]
        });
        if (w !== 'nadpisz') { ustawStan('Nie zapisano.'); return false; }
      }

      const doZapisu = k.eol === '\n' ? tekst : tekst.replace(/\n/g, k.eol);
      const noweBajty = bajtyDoZapisu(doZapisu, { bom: k.bom });
      const bajtyDysku = new Uint8Array(await naDysku.arrayBuffer());

      // nic się nie zmieniło względem dysku (np. wpisano i skasowano) – nie ma czego zapisywać
      if (rowneBajty(noweBajty, bajtyDysku)) {
        k.czystaGeneracja = generacja;
        k.lastModified = naDysku.lastModified;
        k.zmienionaNaDysku = false;
        odswiezKarte(k);
        if (k === aktywna) odswiezNarzedzia();
        ustawStan(`Treść jest taka sama jak na dysku – ${k.nazwa} nie wymaga zapisu.`, 'ok');
        return true;
      }

      // podgląd zmian: wersja z dysku → wersja ze studia
      if (podgladZmian && !bezPodgladu) {
        const naDyskuTekst = dekoduj(bajtyDysku);
        const uwagi = [];
        if (naDyskuTekst.zleKodowanie) uwagi.push('Plik na dysku nie jest w UTF-8 – zapis może zmienić niektóre znaki.');
        if (k.mieszane) uwagi.push(`Końce linii zostaną ujednolicone (${k.eol === '\n' ? 'LF' : 'CRLF'}) – tego podgląd nie pokazuje.`);
        if (naDyskuTekst.bom !== k.bom) uwagi.push(k.bom ? 'Na początku pliku zostanie dodany znak BOM.' : 'Z początku pliku zniknie znak BOM.');
        const { wartosc, przelacznik } = await oknoRoznic({
          tytul: `Zapisać zmiany w ${k.nazwa}?`,
          stary: bezCR(naDyskuTekst.tekst),
          nowy: tekst,
          opis: `<p class="wyciszony">${esc(k.sciezka)} · <span class="r-legenda-usu">− jest teraz na dysku</span>
            <span class="r-legenda-dod">+ będzie po zapisie</span>. Przed zapisem studio zrobi kopię zapasową obecnej wersji.</p>` +
            uwagi.map(u => `<p class="komunikat ostrzezenie">${esc(u)}</p>`).join(''),
          przyciski: [
            { tekst: 'Anuluj', wartosc: null },
            { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }
          ],
          przelacznik: { tekst: 'Pokazuj ten podgląd przed każdym zapisem', zaznaczony: true }
        });
        if (przelacznik === false) ustawPodgladZmian(false);
        if (wartosc !== 'zapisz') { ustawStan('Nie zapisano.'); return false; }
      }

      // kopia zapasowa obecnej wersji z dysku – bez niej nie nadpisujemy
      let kopia = null;
      try {
        kopia = await kopie.zrobKopie(k.sciezka, bajtyDysku);
      } catch (e) {
        console.error(e);
        ustawStan(`Nie zapisano – nie udało się zrobić kopii zapasowej (${e.message}).`, 'blad');
        return false;
      }

      let nowy;
      try {
        nowy = await zapiszTekst(k.uchwyt, noweBajty);
      } catch (e) {
        if (e.name !== 'NotAllowedError') throw e;
        // Chrome cofnął zgodę na zapis – poproś jeszcze raz
        if ((await k.uchwyt.requestPermission({ mode: 'readwrite' })) !== 'granted') {
          ustawStan('Nie zapisano – brak zgody na zapis do folderu.', 'blad');
          return false;
        }
        nowy = await zapiszTekst(k.uchwyt, noweBajty);
      }
      k.ostatniaKopia = kopia?.sciezka ?? null;
      k.czystaGeneracja = generacja;
      k.lastModified = nowy.lastModified;
      k.rozmiar = nowy.size;
      k.mieszane = false;
      k.zmienionaNaDysku = false;
      odswiezKarte(k);
      if (k === aktywna) { odswiezNarzedzia(); odswiezStanPrawy(); }
      ustawStan(`Zapisano: ${k.sciezka} (${godzina()})` + (kopia ? ` · kopia poprzedniej wersji: ${kopia.sciezka}` : ''), 'ok');
      naZapisano?.(k.sciezka, nowy.size);
      return true;
    } catch (e) {
      console.error(e);
      ustawStan(`Nie udało się zapisać ${k.sciezka}: ${e.message}`, 'blad');
      return false;
    } finally {
      zapisywane.delete(k);
    }
  }

  function ustawPodgladZmian(wartosc) {
    podgladZmian = wartosc;
    try { localStorage.setItem(KLUCZ_PODGLAD_ZMIAN, wartosc ? '1' : '0'); } catch { /* brak miejsca */ }
    odswiezNarzedzia();
  }

  // ---------- „± Zmiany”: co się zmieni względem dysku ----------
  async function pokazZmiany(k = aktywna) {
    if (!k || k.rodzaj !== 'tekst') return;
    let naDysku;
    try {
      naDysku = dekoduj(new Uint8Array(await (await k.uchwyt.getFile()).arrayBuffer()));
    } catch (e) {
      ustawStan(`Nie można odczytać ${k.sciezka} z dysku: ${e.message}`, 'blad');
      return;
    }
    const mozeZapisac = brudna(k) && !k.tylkoOdczyt;
    const { wartosc, przelacznik } = await oknoRoznic({
      tytul: `Zmiany w ${k.nazwa}`,
      stary: bezCR(naDysku.tekst),
      nowy: k.doc.getValue(),
      opis: `<p class="wyciszony">${esc(k.sciezka)} · <span class="r-legenda-usu">− jest teraz na dysku</span>
        <span class="r-legenda-dod">+ jest w edytorze (jeszcze niezapisane)</span></p>`,
      przyciski: [
        { tekst: 'Zamknij', wartosc: null, glowny: !mozeZapisac },
        mozeZapisac && { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }
      ],
      przelacznik: { tekst: 'Pokazuj podgląd zmian przed każdym zapisem', zaznaczony: podgladZmian }
    });
    if (przelacznik != null && przelacznik !== podgladZmian) ustawPodgladZmian(przelacznik);
    if (wartosc === 'zapisz') await zapisz(k, { bezPodgladu: true });
    else cm?.focus();
  }

  // ---------- „🕘 Kopie”: lista kopii zapasowych, porównanie, wczytanie do edytora ----------
  async function pokazKopie(k = aktywna) {
    if (!k || k.rodzaj !== 'tekst') return;
    for (;;) {
      const lista = await kopie.lista(k.sciezka);
      if (!lista.length) {
        await zapytaj({
          tytul: 'Kopie zapasowe',
          tresc: `<p>Plik <b>${esc(k.nazwa)}</b> nie ma jeszcze kopii zapasowych.</p>
            <p class="wyciszony">Kopia powstaje automatycznie przy każdym zapisie ze studia – tuż przed nadpisaniem pliku.
            Studio trzyma ${LIMIT_KOPII} ostatnich kopii każdego pliku w folderze <code>studio/_kopie</code>.</p>`,
          przyciski: [{ tekst: 'Zamknij', wartosc: null, glowny: true }]
        });
        return;
      }
      const wybor = await zapytaj({
        tytul: `Kopie zapasowe – ${k.nazwa}`,
        szerokie: true,
        tresc: `<p class="wyciszony">Od najnowszej. Każda kopia to wersja pliku sprzed zapisu ze studia.
            Studio trzyma ${LIMIT_KOPII} ostatnich (folder <code>studio/_kopie/${esc(k.sciezka)}</code>).</p>
          <table class="lista-kopii">${lista.map((kp, i) => `<tr>
            <td>${esc(data(kp.data, { sekundy: true }))}</td><td class="wyciszony">${esc(rozmiar(kp.rozmiar))}</td>
            <td><button type="button" class="przycisk maly" data-wartosc="${i}">Porównaj z edytorem</button></td></tr>`).join('')}
          </table>`,
        przyciski: [{ tekst: 'Zamknij', wartosc: null, glowny: true }]
      });
      if (wybor == null) { cm?.focus(); return; }
      const kp = lista[+wybor];
      let staryTekst;
      try {
        staryTekst = bezCR(dekoduj(new Uint8Array(await (await kp.uchwyt.getFile()).arrayBuffer())).tekst);
      } catch (e) {
        ustawStan(`Nie można odczytać kopii: ${e.message}`, 'blad');
        return;
      }
      const { wartosc } = await oknoRoznic({
        tytul: `Kopia z ${data(kp.data, { sekundy: true })} → wersja w edytorze`,
        stary: staryTekst,
        nowy: k.doc.getValue(),
        opis: `<p class="wyciszony"><span class="r-legenda-usu">− jest tylko w kopii</span>
          <span class="r-legenda-dod">+ jest tylko w edytorze</span></p>` +
          (k.tylkoOdczyt ? '<p class="komunikat">Plik jest otwarty tylko do odczytu – kopię można obejrzeć, ale nie wczytać.</p>' : ''),
        przyciski: [
          { tekst: '← Wróć do listy', wartosc: 'wroc' },
          !k.tylkoOdczyt && { tekst: 'Wczytaj tę kopię do edytora', wartosc: 'wczytaj', glowny: true }
        ]
      });
      if (wartosc === 'wroc') continue;
      if (wartosc === 'wczytaj') {
        if (k !== aktywna) aktywuj(k);
        k.doc.setValue(staryTekst);            // zwykła zmiana w edytorze – Ctrl+Z ją cofa
        ustawStan(`Wczytano do edytora kopię z ${data(kp.data, { sekundy: true })}. Na dysku nic się jeszcze nie zmieniło – zapisz (Ctrl+S), żeby ją przywrócić.`, 'ok');
        cm.focus();
      }
      return;
    }
  }

  // ---------- JSON ----------
  function sprawdzJsonKarty(k, tekst = k.doc.getValue()) {
    if (k.liniaBledu) { k.doc.removeLineClass(k.liniaBledu, 'background', 'linia-bledu'); k.liniaBledu = null; }
    const b = sprawdzJson(tekst);
    if (b) {
      const poz = b.pozycja != null ? k.doc.posFromIndex(b.pozycja) : null;
      k.bladJson = { ...b, wiersz: poz ? poz.line + 1 : null, kolumna: poz ? poz.ch + 1 : null };
      if (poz) k.liniaBledu = k.doc.addLineClass(poz.line, 'background', 'linia-bledu');
    } else {
      k.bladJson = null;
    }
    if (k === aktywna) odswiezNarzedzia();
    return k.bladJson;
  }

  function przejdzDoBledu(k = aktywna) {
    if (!k?.bladJson || k.bladJson.pozycja == null) return;
    const poz = k.doc.posFromIndex(k.bladJson.pozycja);
    cm.setCursor(poz);
    cm.scrollIntoView(poz, 120);
    cm.focus();
  }

  // ---------- zmiany na dysku ----------
  async function sprawdzNaDysku(k) {
    if (!k || k.rodzaj !== 'tekst' || zapisywane.has(k)) return;
    let plik;
    try { plik = await k.uchwyt.getFile(); } catch { return; }
    if (plik.lastModified === k.lastModified || zapisywane.has(k)) return;
    if (!brudna(k)) {
      await wczytajZDysku(k);
      ustawStan(`Wczytano nowszą wersję z dysku: ${k.sciezka}`, 'ok');
    } else if (!k.zmienionaNaDysku) {
      k.zmienionaNaDysku = true;
      if (k === aktywna) odswiezNarzedzia();
    }
  }

  async function wczytajZDysku(k) {
    const dane = await czytajTekst(k.uchwyt);
    const kursor = k.doc.getCursor();
    const { scrollTop, scrollLeft } = k.doc;
    ustawDane(k, dane);
    k.zmienionaNaDysku = false;
    k.doc.setCursor(kursor);
    if (k === aktywna) {
      cm.swapDoc(k.doc);
      cm.scrollTo(scrollLeft, scrollTop);
    }
    if (k.json) sprawdzJsonKarty(k);
    odswiezKarte(k);
    if (k === aktywna) { odswiezNarzedzia(); odswiezStanPrawy(); }
  }

  // ---------- pasek nad edytorem ----------
  function odswiezNarzedzia() {
    const k = aktywna;
    if (!k || k.rodzaj !== 'tekst') return;
    const czesci = k.sciezka.split('/');
    const nazwa = czesci.pop();
    el.sciezka.innerHTML = czesci.map(c => `<span class="wyciszony">${esc(c)} /</span> `).join('') + `<b>${esc(nazwa)}</b>`;
    el.sciezka.title = k.sciezka;

    const pigulki = [];
    if (k.zmienionaNaDysku) {
      pigulki.push(`<span class="pigulka ostrzezenie">⚠ Plik zmienił się na dysku
        <button type="button" data-akcja="wczytaj">Wczytaj wersję z dysku</button></span>`);
    }
    if (k.tylkoOdczyt) pigulki.push(`<span class="pigulka" title="${esc(k.powodTylkoOdczyt)}">🔒 tylko do odczytu – ${esc(k.powodTylkoOdczyt)}</span>`);
    if (k.json) {
      pigulki.push(k.bladJson
        ? `<button type="button" class="pigulka blad" data-akcja="do-bledu" title="Kliknij, żeby przejść do błędu">✗ Błąd JSON${k.bladJson.wiersz ? ` – wiersz ${k.bladJson.wiersz}, kolumna ${k.bladJson.kolumna}` : ''}: ${esc(k.bladJson.komunikat)}</button>`
        : '<span class="pigulka ok">✓ JSON poprawny</span>');
    }
    if (k.mieszane) {
      pigulki.push(`<span class="pigulka" title="W pliku są oba rodzaje końców linii. Po zapisie wszystkie będą jednakowe.">mieszane końce linii → zapis jako ${k.eol === '\n' ? 'LF' : 'CRLF'}</span>`);
    }
    el.stanPliku.innerHTML = pigulki.join('');

    el.zapisz.disabled = !!k.tylkoOdczyt || !brudna(k);
    el.zapisz.textContent = brudna(k) ? '💾 Zapisz' : '✓ Zapisane';
    el.zawijanie.setAttribute('aria-pressed', zawijanie);
  }

  el.stanPliku.addEventListener('click', async e => {
    const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
    const k = aktywna;
    if (!k) return;
    if (akcja === 'do-bledu') przejdzDoBledu(k);
    if (akcja === 'wczytaj') {
      const w = await zapytaj({
        tytul: 'Wczytać wersję z dysku?',
        tresc: `<p>Twoje niezapisane zmiany w <b>${esc(k.nazwa)}</b> przepadną i zastąpi je wersja z dysku.</p>`,
        przyciski: [
          { tekst: 'Anuluj', wartosc: null, glowny: true },
          { tekst: 'Porzuć moje zmiany i wczytaj', wartosc: 'tak', niebezpieczny: true }
        ]
      });
      if (w) { await wczytajZDysku(k); ustawStan(`Wczytano wersję z dysku: ${k.sciezka}`, 'ok'); }
    }
  });

  function odswiezStanPrawy() {
    const k = aktywna;
    if (!k || k.rodzaj !== 'tekst') { ustawStanPrawy(null); return; }
    const kursor = k.doc.getCursor();
    ustawStanPrawy(`Wiersz ${liczba(kursor.line + 1)}, kolumna ${kursor.ch + 1} · ${k.typ.etykieta} · ` +
      `${k.eol === '\n' ? 'LF' : 'CRLF'} · UTF-8${k.bom ? ' z BOM' : ''}`);
  }

  function przelaczZawijanie() {
    zawijanie = !zawijanie;
    try { localStorage.setItem(KLUCZ_ZAWIJANIE, zawijanie ? '1' : '0'); } catch { /* brak miejsca */ }
    if (aktywna?.rodzaj === 'tekst') cm.setOption('lineWrapping', zawijanie && !aktywna.dlugaLinia);
    odswiezNarzedzia();
    cm?.focus();
  }

  // ---------- zdarzenia edytora ----------
  if (cm) {
    cm.on('changes', () => {
      const k = aktywna;
      if (!k || k.rodzaj !== 'tekst') return;
      odswiezKarte(k);
      odswiezNarzedzia();
      if (k.json) {
        clearTimeout(czasJson);
        czasJson = setTimeout(() => { if (karty.includes(k)) sprawdzJsonKarty(k); }, k.rozmiar > 2e6 ? 1200 : 400);
      }
    });
    cm.on('cursorActivity', odswiezStanPrawy);
  }

  // ---------- otwarcie pliku w konkretnym miejscu (np. z podglądu mapy) ----------
  /**
   * szukaj – tekst do zaznaczenia; od – zacznij szukać od pierwszego wystąpienia tego tekstu;
   * potem – wyrażenie szukane dalej w tej samej linii (np. "od": 2024 w wierszu państwa).
   */
  async function otworzIPokaz(uchwyt, sciezka, { od = null, szukaj = null, potem = null } = {}) {
    const k = await otworz(uchwyt, sciezka);
    if (!k || k.rodzaj !== 'tekst' || !szukaj) return k;
    const t = k.doc.getValue();
    const start = od ? Math.max(0, t.indexOf(od)) : 0;
    const i = t.indexOf(szukaj, start);
    if (i < 0) { ustawStan(`Nie znaleziono „${szukaj}” w ${k.nazwa}.`, 'blad'); return k; }
    let a = i, b = i + szukaj.length;
    if (potem) {
      const koniecLinii = t.indexOf('\n', i);
      const m = potem.exec(t.slice(i, koniecLinii < 0 ? undefined : koniecLinii));
      if (m) { a = i + m.index; b = a + m[0].length; }
    }
    const pa = k.doc.posFromIndex(a), pb = k.doc.posFromIndex(b);
    k.doc.setSelection(pa, pb);
    if (k === aktywna) {
      cm.refresh();
      cm.scrollIntoView({ from: pa, to: pb }, 150);
      cm.focus();
    }
    return k;
  }

  // ---------- zapamiętanie otwartych kart ----------
  function zapiszListe() {
    if (przywracanie) return;
    try {
      localStorage.setItem(KLUCZ_KARTY, JSON.stringify({ sciezki: karty.map(k => k.sciezka), aktywna: aktywna?.sciezka ?? null }));
    } catch { /* brak miejsca */ }
  }

  /** Otwiera karty z poprzedniej wizyty (pliki, których już nie ma, są pomijane). */
  async function przywroc(korzen) {
    let zapis = null;
    try { zapis = JSON.parse(localStorage.getItem(KLUCZ_KARTY)); } catch { /* uszkodzony zapis */ }
    if (!zapis?.sciezki?.length) { pokazPusto(); return; }
    przywracanie = true;
    try {
      for (const s of zapis.sciezki) {
        const u = await uchwytZeSciezki(korzen, s).catch(() => null);
        if (u) await otworz(u, s, { cicho: true, aktywuj: false });
      }
    } finally {
      przywracanie = false;
    }
    const doAktywacji = karty.find(k => k.sciezka === zapis.aktywna) ?? karty.at(-1);
    if (doAktywacji) aktywuj(doAktywacji); else pokazPusto();
  }

  return {
    otworz,
    otworzIPokaz,
    odswiezEdytor: () => { if (aktywna?.rodzaj === 'tekst') cm.refresh(); },
    zapisz: () => zapisz(),
    pokazZmiany: () => pokazZmiany(),
    pokazKopie: () => pokazKopie(),
    przelaczZawijanie,
    zamknijWszystkie,
    przywroc,
    ileBrudnych: () => karty.filter(brudna).length,
    sprawdzAktywnaNaDysku: () => sprawdzNaDysku(aktywna)
  };
}
