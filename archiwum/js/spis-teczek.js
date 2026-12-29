// Zakładka „Teczki”: krótkie teczki i pełne opracowania, czas czytania, filtry i lista.
import { esc, odmiana } from './dane.js';
import { pobierz, folder, sklej } from './tekst.js';
import { opisPostepu, postep } from './pamiec.js';

/** Spis teczek i opracowań. Opracowanie bierze z teczki o tym samym id wszystko, czego samo nie podaje. */
export async function metryczki() {
  const d = await pobierz('dane/teczki/spis.json');
  d.wszystkie ??= [...d.teczki.map(t => ({ ...t, rodzaj: 'teczka' })), ...d.opracowania.map(o => ({ ...d.teczki.find(t => t.id === o.id), ...o, rodzaj: 'opracowanie' }))];
  return d;
}
export const kluczTekstu = t => (t.rodzaj === 'opracowanie' ? 'o:' : 't:') + t.id;
export const czasTekstu = m => (m < 60 ? `${m} min czytania` : `${Math.floor(m / 60)} godz.${m % 60 ? ` ${m % 60} min` : ''} czytania`);

export const RODZAJE = { '': 'Wszystkie', teczki: 'Teczki', opracowania: 'Pełne opracowania' };
export const CZASY = { '': ['Dowolny', () => true], 'do-10': ['<10 min', m => m < 10], '10-25': ['10–25 min', m => m >= 10 && m < 25], '25-40': ['25–40 min', m => m >= 25 && m < 40], '40-60': ['40–60 min', m => m >= 40 && m <= 60], 'od-60': ['>60 min', m => m > 60] };

/** Jeden wpis na liście (też „Czytaj dalej” i „Moja półka”). */
export function wpisTekstu(t, d, klasa = '', odRazu = false) {
  const opr = t.rodzaj === 'opracowanie', stan = opisPostepu(kluczTekstu(t));
  const para = opr ? null : d.wszystkie.find(x => x.id === t.id && x.rodzaj === 'opracowanie');
  return `<article class="teczka-wpis ${klasa}">
    <img src="${folder(t.id)}${t.obraz}" alt="" decoding="async"${odRazu ? '' : ' loading="lazy"'}>
    <div class="teczka-wpis-tresc">${opr ? '<p class="teczka-wpis-rodzaj">Pełne opracowanie</p>' : ''}
      <h2 class="teczka-wpis-tytul"><a href="?${opr ? 'opracowanie' : 'teczka'}=${encodeURIComponent(t.id)}" data-${opr ? 'opracowanie' : 'teczka'}="${esc(t.id)}">${esc(t.tytul)}</a></h2>
      <p class="teczka-wpis-opis">${esc(sklej(t.podtytul))}</p>
      <p class="teczka-wpis-meta">${t.lata ? esc(t.lata) + ', ' : ''}${esc(t.miejsce)}, ${czasTekstu(t.minuty)}</p>
      ${para ? `<p class="teczka-wpis-para"><a href="?opracowanie=${encodeURIComponent(t.id)}" data-opracowanie="${esc(t.id)}">Pełne opracowanie, ${czasTekstu(para.minuty)}</a></p>` : ''}
      ${stan ? `<p class="teczka-wpis-stan${postep(kluczTekstu(t)).przeczytane ? ' przeczytane' : ''}">${stan}</p>` : ''}
    </div></article>`;
}

export function utworzSpisTeczek(pole, zmien) {
  pole.addEventListener('click', e => {
    const b = e.target.closest('button[data-pole]');
    if (b) zmien({ [b.dataset.pole]: b.dataset.wartosc });
    else if (e.target.closest('[data-czysc-teczki]')) zmien({ rodzaj: '', czas: '', epoka: '', watek: '', kraj: '' });
  });
  pole.addEventListener('change', e => { if (e.target.dataset.pole) zmien({ [e.target.dataset.pole]: e.target.value }); });

  return async function pokaz(stan) {
    let d;
    try { d = await metryczki(); } catch (e) { console.warn(e); pole.innerHTML = '<p>Nie udało się wczytać teczek. Odśwież stronę.</p>'; return; }
    const warunki = {
      rodzaj: t => !stan.rodzaj || (stan.rodzaj === 'teczki') === (t.rodzaj === 'teczka'),
      czas: t => (CZASY[stan.czas] ?? CZASY[''])[1](t.minuty),
      epoka: t => !stan.epoka || t.epoka === stan.epoka,
      watek: t => !stan.watek || t.watki.includes(stan.watek),
      kraj: t => !stan.kraj || t.kraje.includes(stan.kraj)
    };
    // Liczba przy filtrze mówi, ile tekstów zostanie po jego wybraniu razem z pozostałymi
    const bez = pomin => d.wszystkie.filter(t => Object.entries(warunki).every(([k, f]) => k === pomin || f(t)));
    const rzad = (nazwa, wartosci, ile) => Object.entries(wartosci).map(([k, n]) => `<button type="button" data-pole="${nazwa}" data-wartosc="${k}" aria-pressed="${(stan[nazwa] || '') === k}"${ile(k) ? '' : ' class="zero"'}>${esc(n)}<span class="ile">${ile(k)}</span></button>`).join('');
    const wybor = (nazwa, etykieta, wszystkie, wartosci, ma) => {
      const l = bez(nazwa);
      return `<label><span class="ukryte">${etykieta}</span><select data-pole="${nazwa}"><option value="">${wszystkie}</option>${wartosci.map(([k, n]) => { const i = l.filter(t => ma(t, k)).length; return i || stan[nazwa] === k ? `<option value="${esc(k)}"${stan[nazwa] === k ? ' selected' : ''}>${esc(n)} (${i})</option>` : ''; }).join('')}</select></label>`;
    };
    const poRodzaju = bez('rodzaj'), poCzasie = bez('czas'), wyniki = bez(null);
    const kraje = [...new Set(d.wszystkie.flatMap(t => t.kraje))].sort((a, b) => a.localeCompare(b, 'pl')).map(k => [k, k]);
    const fokus = pole.contains(document.activeElement) ? document.activeElement.dataset : null;
    pole.innerHTML = `<div class="tt-filtry">
        <div class="tt-rodzaje" role="group" aria-label="Rodzaj tekstu">${rzad('rodzaj', RODZAJE, k => poRodzaju.filter(t => !k || (k === 'teczki') === (t.rodzaj === 'teczka')).length)}</div>
        <div class="tt-czasy" role="group" aria-label="Czas czytania"><span>Czas czytania</span>${rzad('czas', Object.fromEntries(Object.entries(CZASY).map(([k, [n]]) => [k, n])), k => poCzasie.filter(t => CZASY[k][1](t.minuty)).length)}</div>
        <div class="tt-wybory">${wybor('epoka', 'Epoka', 'Wszystkie epoki', Object.entries(d.epoki), (t, k) => t.epoka === k)}${wybor('watek', 'Temat', 'Wszystkie tematy', Object.entries(d.watki), (t, k) => t.watki.includes(k))}${wybor('kraj', 'Państwo', 'Wszystkie państwa', kraje, (t, k) => t.kraje.includes(k))}</div>
        <div class="wynik-wiersz"><p role="status">${wyniki.length} ${odmiana(wyniki.length, 'tekst', 'teksty', 'tekstów')}</p>${Object.keys(warunki).some(k => stan[k]) ? '<button type="button" class="tekstowy" data-czysc-teczki>Wyczyść filtry</button>' : ''}</div>
      </div>
      ${wyniki.length ? `<div class="teczki-siatka">${wyniki.map((t, i) => wpisTekstu(t, d, 'kafel', i < 8)).join('')}</div>` : `<p class="tt-pusto">${stan.rodzaj === 'opracowania' && !poRodzaju.some(t => t.rodzaj === 'opracowanie') && !stan.czas && !stan.epoka && !stan.watek && !stan.kraj ? 'Pierwsze pełne opracowanie jest w przygotowaniu.' : 'Nie ma jeszcze tekstu, który pasuje do tych filtrów.'}</p>`}`;
    if (fokus?.pole) [...pole.querySelectorAll(`[data-pole="${fokus.pole}"]`)].find(x => x.dataset.wartosc === fokus.wartosc)?.focus({ preventScroll: true });
  };
}
