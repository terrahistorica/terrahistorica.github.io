// Podgląd wybranego pliku (etap 1: tylko odczyt).
// Tekst pokazujemy w zwykłym polu; duże pliki (np. lata/*.geojson po ~6 MB) – tylko ich początek.

import { typPliku, rozmiar, data, esc } from './pomocnicze.js';

const LIMIT_TEKSTU = 300 * 1024;   // ile bajtów tekstu pokazać w podglądzie
let adresObrazu = null;
let licznik = 0;                   // chroni przed pomieszaniem, gdy szybko klikasz kolejne pliki

function zwolnijObraz() {
  if (adresObrazu) URL.revokeObjectURL(adresObrazu);
  adresObrazu = null;
}

export function pokazPowitanie(kontener) {
  zwolnijObraz();
  licznik++;
  kontener.innerHTML = `
    <div class="powitanie">
      <img class="powitanie-znak" src="grafika/logo-znak.png" alt="">
      <h2>Połączono z projektem</h2>
      <p>Kliknij plik w drzewie po lewej, żeby otworzyć go w karcie.</p>
      <table class="skroty">
        <tr><td><kbd>Ctrl</kbd>+<kbd>S</kbd></td><td>zapisz plik</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd></td><td>cofnij / ponów</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>F</kbd></td><td>szukaj (<kbd>Enter</kbd> – następne)</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>H</kbd></td><td>zamień</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>G</kbd></td><td>przejdź do wiersza</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>/</kbd></td><td>komentarz w kodzie (wł./wył.)</td></tr>
        <tr><td>środkowy przycisk myszy</td><td>zamyka kartę</td></tr>
      </table>
      <p class="wyciszony">Pliki JSON są sprawdzane przed zapisem – plik z błędem nie zostanie zapisany.</p>
    </div>`;
}

function glowa(sciezka, meta) {
  const czesci = sciezka.split('/');
  const nazwa = czesci.pop();
  return `
    <div class="podglad-glowa">
      <div class="sciezka">${czesci.map(c => `<span class="wyciszony">${esc(c)} /</span> `).join('')}<b>${esc(nazwa)}</b></div>
      <div class="meta">${meta.map(esc).join(' · ')}</div>
    </div>`;
}

export async function pokazPodglad(kontener, { uchwyt, sciezka }) {
  const moj = ++licznik;
  zwolnijObraz();
  kontener.innerHTML = glowa(sciezka, ['wczytywanie…']);

  let plik;
  try {
    plik = await uchwyt.getFile();
  } catch (e) {
    if (moj !== licznik) return;
    kontener.innerHTML = glowa(sciezka, ['błąd']) +
      `<div class="komunikat blad">Nie udało się odczytać pliku: ${esc(e.message)}<br>
       <span class="wyciszony">Może został usunięty lub przeniesiony – kliknij „⟳ Odśwież pliki”.</span></div>`;
    return;
  }
  if (moj !== licznik) return;

  const typ = typPliku(plik.name);
  const meta = [typ.etykieta, rozmiar(plik.size), `zmieniono ${data(plik.lastModified)}`, 'podgląd'];

  if (typ.rodzaj === 'obraz') {
    adresObrazu = URL.createObjectURL(plik);
    kontener.innerHTML = glowa(sciezka, meta) +
      `<div class="obraz-podglad"><img src="${adresObrazu}" alt="${esc(plik.name)}"></div>`;
    return;
  }

  if (typ.rodzaj !== 'tekst') {
    kontener.innerHTML = glowa(sciezka, meta) +
      `<div class="komunikat">Studio nie pokazuje podglądu plików tego typu (${esc(typ.etykieta)}).</div>`;
    return;
  }

  const uciete = plik.size > LIMIT_TEKSTU;
  let tekst;
  try {
    tekst = await plik.slice(0, LIMIT_TEKSTU).text();
  } catch (e) {
    if (moj !== licznik) return;
    kontener.innerHTML = glowa(sciezka, meta) + `<div class="komunikat blad">Nie udało się odczytać pliku: ${esc(e.message)}</div>`;
    return;
  }
  if (moj !== licznik) return;

  kontener.innerHTML = glowa(sciezka, meta) +
    (uciete ? `<div class="komunikat ostrzezenie">Plik jest duży (${esc(rozmiar(plik.size))}) – pokazano tylko początek (${esc(rozmiar(LIMIT_TEKSTU))}).</div>` : '') +
    '<pre class="kod"></pre>';
  kontener.querySelector('.kod').textContent = tekst || '(pusty plik)';
  kontener.scrollTop = 0;
}
