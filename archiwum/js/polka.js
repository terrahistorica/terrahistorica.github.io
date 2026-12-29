// Zakładka „Moja półka”: zapisane teksty i wydarzenia z notatkami. Dane leżą tylko w przeglądarce czytelnika (js/pamiec.js).
import { spis, esc } from './dane.js';
import { polka, gwiazdka, zapiszNotatke } from './pamiec.js';
import { metryczki, wpisTekstu, kluczTekstu } from './spis-teczek.js';
import { wiersz } from './lista.js';

export function utworzPolke(pole) {
  pole.addEventListener('input', e => { if (e.target.dataset.notatka) zapiszNotatke(e.target.dataset.notatka, e.target.value); });
  return async function pokaz() {
    const dane = polka(), klucze = Object.keys(dane).sort((a, b) => dane[b].kiedy - dane[a].kiedy), wyd = klucze.filter(k => k.startsWith('w:'));
    if (!klucze.length) {
      pole.innerHTML = '<div class="polka-pusta"><h2>Półka jest pusta</h2><p>Kliknij „Dodaj do półki” przy teczce albo na karcie wydarzenia. Tu znajdziesz wszystko, co zapiszesz, razem ze swoimi notatkami.</p></div>';
      return;
    }
    let d, D = null;
    try { d = await metryczki(); if (wyd.length) D = await spis(); } catch (e) { console.warn(e); pole.innerHTML = '<p class="tt-pusto">Nie udało się wczytać półki. Odśwież stronę.</p>'; return; }
    const pozycja = (k, tresc) => `<li>${tresc}<div class="polka-obok"><label><span>Notatka</span><textarea data-notatka="${esc(k)}" rows="2">${esc(dane[k].notatka ?? '')}</textarea></label>${gwiazdka(k)}</div></li>`;
    const teksty = klucze.map(k => [k, d.wszystkie.find(t => kluczTekstu(t) === k)]).filter(([, t]) => t);
    const wydarzenia = wyd.map(k => [k, D.wgId.get(k.slice(2))]).filter(([, w]) => w);
    pole.innerHTML = `<p class="teczki-wstep">Półka jest zapisana tylko w tej przeglądarce. Znika po wyczyszczeniu jej danych.</p>
      ${teksty.length ? `<section><h2>Teczki i opracowania</h2><ul class="polka-lista">${teksty.map(([k, t]) => pozycja(k, wpisTekstu(t, d, 'maly'))).join('')}</ul></section>` : ''}
      ${wydarzenia.length ? `<section><h2>Wydarzenia</h2><ul class="polka-lista">${wydarzenia.map(([k, w]) => pozycja(k, `<div>${wiersz(w)}</div>`.replace('<li>', '').replace('</li>', ''))).join('')}</ul></section>` : ''}`;
  };
}
