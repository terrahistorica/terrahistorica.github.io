// Zakładka „Osoby”: alfabetyczny spis ludzi z teczek i opracowań oraz karty postaci (dane/osoby.json z narzedzia/spis-osob.js).
import { esc, uprosc, odmiana } from './dane.js';
import { pobierz, sklej, portret, wczytajZdjecia } from './tekst.js';

export async function pokazOsoby(pole) {
  if (pole.dataset.gotowe) return;
  let osoby;
  try { [{ osoby }] = await Promise.all([pobierz('dane/osoby.json'), wczytajZdjecia()]); } catch (e) { console.warn(e); pole.innerHTML = '<p>Nie udało się wczytać spisu osób. Odśwież stronę.</p>'; return; }
  if (pole.dataset.gotowe) return;
  pole.dataset.gotowe = '1';
  const LATIN = { Č: 'C', Ō: 'O', É: 'E' };                                       // litery spoza polskiego alfabetu stoją przy podobnych
  const litera = o => { const l = o.nazwisko[0].toUpperCase(); return LATIN[l] ?? l; };
  const litery = [...new Set(osoby.map(litera))];
  pole.innerHTML = `<div class="os-szukaj"><label class="pole-szukaj"><span class="ukryte">Szukaj osoby</span><svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" placeholder="Nazwisko albo zajęcie" autocomplete="off" spellcheck="false"></label><button type="button" id="tylko-karty" aria-pressed="false">Tylko karty postaci (${osoby.filter(o => o.karta).length})</button><p role="status"></p></div>
    <nav class="os-litery" aria-label="Litery">${litery.map(l => `<button type="button" data-litera="${l}">${l}</button>`).join('')}</nav>
    ${litery.map(l => `<section class="osoby-litera" data-sekcja="${l}"><h2 tabindex="-1">${l}</h2><ul>${osoby.filter(o => litera(o) === l).map(o => `<li${o.karta ? ' data-karta' : ''} data-tekst="${esc(uprosc([o.imie, o.karta?.kto ?? '', ...o.wpisy.map(w => w.kto)].join(' ')))}"><div class="osoba-foto">${portret(o.imie)}</div><div class="osoba-opis"><h3>${esc(o.imie)}</h3>${o.karta ? `<div><p class="osoba-kto">${esc(o.karta.kto)}</p><p>${esc(sklej(o.karta.tekst))}</p><p><a href="?postac=${o.karta.id}" data-postac="${o.karta.id}">Karta postaci, ${o.karta.minuty} min czytania</a></p></div>` : ''}${o.wpisy.map(w => `<div><p class="osoba-kto">${esc(w.kto)}</p><p>${esc(sklej(w.tekst))}</p><p><a href="?${w.opracowanie ? 'opracowanie' : 'teczka'}=${w.opracowanie ?? w.teczka}" data-${w.opracowanie ? 'opracowanie' : 'teczka'}="${w.opracowanie ?? w.teczka}">${w.opracowanie ? 'Pełne opracowanie' : 'Teczka'}: ${esc(w.tytul)}</a></p></div>`).join('')}</div></li>`).join('')}</ul></section>`).join('')}
    <p class="tt-pusto" hidden>Nie ma takiej osoby w teczkach.</p>`;
  const szukaj = pole.querySelector('input'), status = pole.querySelector('[role=status]'), karty = pole.querySelector('#tylko-karty');
  const licz = () => {
    const slowa = uprosc(szukaj.value).split(/\s+/).filter(Boolean);
    let n = 0;
    for (const s of pole.querySelectorAll('.osoby-litera')) {
      let w = 0;
      for (const li of s.querySelectorAll('li')) { const jest = (karty.ariaPressed !== 'true' || 'karta' in li.dataset) && slowa.every(x => (' ' + li.dataset.tekst).includes(' ' + x) || li.dataset.tekst.includes('-' + x) || li.dataset.tekst.includes('"' + x)); li.hidden = !jest; if (jest) w++; }
      s.hidden = !w; n += w;
      pole.querySelector(`[data-litera="${s.dataset.sekcja}"]`).disabled = !w;
    }
    status.textContent = `${n} ${odmiana(n, 'osoba', 'osoby', 'osób')}`;
    pole.querySelector('.tt-pusto').hidden = n > 0;
  };
  szukaj.addEventListener('input', licz);
  karty.addEventListener('click', () => { karty.ariaPressed = karty.ariaPressed !== 'true'; licz(); });
  pole.querySelector('.os-litery').addEventListener('click', e => {
    const l = e.target.dataset.litera;
    if (!l) return;
    const h = pole.querySelector(`[data-sekcja="${l}"] h2`);
    h.scrollIntoView({ block: 'start', behavior: 'instant' }); h.focus({ preventScroll: true });
  });
  licz();
}
