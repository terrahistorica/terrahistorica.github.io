// Drzewo plików projektu po lewej stronie studia.
//
// Folder wczytuje się dopiero, gdy go rozwiniesz – dzięki temu studio startuje szybko,
// nawet gdy w projekcie są tysiące plików. Rozwinięte foldery są zapamiętywane
// (localStorage), więc po odświeżeniu strony drzewo wygląda tak samo.

import { typPliku, rozmiar } from './pomocnicze.js';

/** Foldery i pliki chowane, dopóki nie zaznaczysz „ukryte”. */
const UKRYTE = new Set(['.git', 'node_modules', 'desktop.ini', 'Thumbs.db', '.DS_Store']);
const KLUCZ_ROZWINIETE = 'studio:rozwiniete-foldery';

const porownaj = (a, b) =>
  (a.kind === b.kind ? 0 : a.kind === 'directory' ? -1 : 1) ||
  a.name.localeCompare(b.name, 'pl', { numeric: true, sensitivity: 'base' });

export function utworzDrzewo(kontener, korzen, { naWybor, pokazUkryte = false }) {
  let wybranaSciezka = null;
  let pokolenie = 0;                       // rośnie przy każdym odświeżeniu – stare wczytywania są porzucane
  const rozwiniete = new Set(wczytajRozwiniete());

  function wczytajRozwiniete() {
    try { return JSON.parse(localStorage.getItem(KLUCZ_ROZWINIETE)) ?? []; } catch { return []; }
  }
  function zapiszRozwiniete() {
    try { localStorage.setItem(KLUCZ_ROZWINIETE, JSON.stringify([...rozwiniete])); } catch { /* brak miejsca */ }
  }

  function wierszInfo(tekst, glebokosc, klasa = '') {
    const el = document.createElement('div');
    el.className = `wiersz-info ${klasa}`;
    el.style.setProperty('--glebokosc', glebokosc);
    el.textContent = tekst;
    return el;
  }

  function nowyWiersz(sciezka, glebokosc) {
    const w = document.createElement('button');
    w.type = 'button';
    w.className = 'wiersz';
    w.setAttribute('role', 'treeitem');
    w.style.setProperty('--glebokosc', glebokosc);
    w.dataset.sciezka = sciezka;
    w.title = sciezka;
    w.innerHTML = '<span class="strzalka"></span><span class="ikona"></span><span class="nazwa"></span><span class="dodatek"></span>';
    return w;
  }

  function zaznacz(wiersz) {
    kontener.querySelector('.wiersz.wybrany')?.classList.remove('wybrany');
    wiersz?.classList.add('wybrany');
  }

  // ---------- folder ----------
  function wezelFolderu(uchwyt, sciezka, glebokosc, mojePokolenie) {
    const el = document.createElement('div');
    const wiersz = nowyWiersz(sciezka, glebokosc);
    wiersz.classList.add('folder');
    wiersz.setAttribute('aria-expanded', 'false');
    wiersz.querySelector('.strzalka').textContent = '▸';
    wiersz.querySelector('.ikona').textContent = '📁';
    wiersz.querySelector('.nazwa').textContent = uchwyt.name;
    const dzieci = document.createElement('div');
    dzieci.className = 'dzieci';
    dzieci.setAttribute('role', 'group');
    dzieci.hidden = true;
    el.append(wiersz, dzieci);

    let wczytane = false;
    async function rozwin() {
      wiersz.setAttribute('aria-expanded', 'true');
      wiersz.querySelector('.strzalka').textContent = '▾';
      wiersz.querySelector('.ikona').textContent = '📂';
      dzieci.hidden = false;
      if (wczytane) return;
      wczytane = true;
      const ile = await wypelnij(uchwyt, sciezka, dzieci, glebokosc + 1, mojePokolenie);
      if (ile != null) wiersz.querySelector('.dodatek').textContent = ile;
    }
    function zwin() {
      wiersz.setAttribute('aria-expanded', 'false');
      wiersz.querySelector('.strzalka').textContent = '▸';
      wiersz.querySelector('.ikona').textContent = '📁';
      dzieci.hidden = true;
    }
    wiersz.addEventListener('click', () => {
      if (dzieci.hidden) { rozwiniete.add(sciezka); zapiszRozwiniete(); rozwin(); }
      else { rozwiniete.delete(sciezka); zapiszRozwiniete(); zwin(); }
    });
    return { el, rozwin };
  }

  // ---------- plik ----------
  function wezelPliku(uchwyt, sciezka, glebokosc) {
    const wiersz = nowyWiersz(sciezka, glebokosc);
    const typ = typPliku(uchwyt.name);
    const znaczek = wiersz.querySelector('.ikona');
    znaczek.className = `znaczek ${typ.klasa}`;
    znaczek.textContent = typ.etykieta;
    wiersz.querySelector('.nazwa').textContent = uchwyt.name;
    if (sciezka === wybranaSciezka) wiersz.classList.add('wybrany');
    wiersz.addEventListener('click', () => {
      wybranaSciezka = sciezka;
      zaznacz(wiersz);
      naWybor({ uchwyt, sciezka });
    });
    return { el: wiersz, uchwyt, rozmiarEl: wiersz.querySelector('.dodatek') };
  }

  async function uzupelnijRozmiary(pliki, mojePokolenie) {
    for (const p of pliki) {
      if (mojePokolenie !== pokolenie) return;
      try { p.rozmiarEl.textContent = rozmiar((await p.uchwyt.getFile()).size); }
      catch { p.rozmiarEl.textContent = '?'; }
    }
  }

  /** Wypełnia miejsce zawartością folderu. Zwraca liczbę widocznych elementów (null przy błędzie). */
  async function wypelnij(uchwyt, sciezka, miejsce, glebokosc, mojePokolenie) {
    miejsce.replaceChildren(wierszInfo('wczytywanie…', glebokosc));
    let wpisy = [];
    try {
      for await (const w of uchwyt.values()) wpisy.push(w);
    } catch (e) {
      miejsce.replaceChildren(wierszInfo(`⚠ nie udało się odczytać folderu: ${e.message}`, glebokosc, 'blad'));
      return null;
    }
    if (mojePokolenie !== pokolenie) return null;
    wpisy = wpisy.filter(w => pokazUkryte || !UKRYTE.has(w.name)).sort(porownaj);

    const fragment = document.createDocumentFragment();
    const doRozwiniecia = [];
    const pliki = [];
    for (const w of wpisy) {
      const s = sciezka ? `${sciezka}/${w.name}` : w.name;
      if (w.kind === 'directory') {
        const wezel = wezelFolderu(w, s, glebokosc, mojePokolenie);
        fragment.append(wezel.el);
        if (rozwiniete.has(s)) doRozwiniecia.push(wezel);
      } else {
        const wezel = wezelPliku(w, s, glebokosc);
        fragment.append(wezel.el);
        pliki.push(wezel);
      }
    }
    if (!wpisy.length) fragment.append(wierszInfo('(pusty folder)', glebokosc));
    miejsce.replaceChildren(fragment);
    uzupelnijRozmiary(pliki, mojePokolenie);
    await Promise.all(doRozwiniecia.map(w => w.rozwin()));
    return wpisy.length;
  }

  return {
    /** Wczytuje całe drzewo od nowa (rozwinięte foldery zostają rozwinięte). */
    async odswiez() {
      const moje = ++pokolenie;
      await wypelnij(korzen, '', kontener, 0, moje);
    },
    async ustawUkryte(wartosc) {
      pokazUkryte = wartosc;
      await this.odswiez();
    },
    /** Zaznacza plik o podanej ścieżce, jeśli jest widoczny w drzewie. */
    zaznaczSciezke(sciezka) {
      wybranaSciezka = sciezka;
      zaznacz(sciezka ? kontener.querySelector(`.wiersz[data-sciezka="${CSS.escape(sciezka)}"]`) : null);
    },
    /** Po zapisie pliku – nowy rozmiar w drzewie. */
    aktualizujRozmiar(sciezka, bajty) {
      const w = kontener.querySelector(`.wiersz[data-sciezka="${CSS.escape(sciezka)}"] .dodatek`);
      if (w) w.textContent = rozmiar(bajty);
    }
  };
}
