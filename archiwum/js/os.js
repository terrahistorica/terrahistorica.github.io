// Zakładka „Oś czasu”: dwa albo trzy państwa obok siebie, rok po roku.
import { esc, liczba, odmiana } from './dane.js';
import { wiersz } from './lista.js';

const DOMYSLNE = { kraje: ['Polska', 'Niemcy', 'ZSRR'], lata: [1930, 1945] };
const GOTOWE = [[['Polska', 'Niemcy', 'ZSRR'], 1930, 1945], [['Stany Zjednoczone', 'ZSRR'], 1945, 1991], [['Japonia', 'Chiny'], 1931, 1945], [['Izrael', 'Egipt', 'Syria'], 1948, 1979], [['Wielka Brytania', 'Francja', 'Niemcy'], 1900, 1918]];
const ILE = 4;                                                        // tyle najważniejszych wydarzeń widać w polu, reszta po kliknięciu

export function utworzOs(pole, D, { zmien }) {
  const ile = new Map();
  for (const w of D.wydarzenia) for (const p of w.panstwa) ile.set(p, (ile.get(p) ?? 0) + 1);
  const lata = [D.wydarzenia[0].rok, D.wydarzenia.at(-1).rok];
  const opcje = (wybrane, puste) => (puste ? `<option value="">bez trzeciego państwa</option>` : '') + D.panstwa.map(p => `<option value="${esc(p)}"${p === wybrane ? ' selected' : ''}>${esc(p)} (${liczba(ile.get(p))})</option>`).join('');
  const opcjeLat = w => { let h = ''; for (let r = lata[0]; r <= lata[1]; r++) h += `<option${r === w ? ' selected' : ''}>${r}</option>`; return h; };
  let teraz = null, pola = new Map();

  function odczytaj(stan) {
    const kraje = stan.kraje.filter((p, i, l) => ile.has(p) && l.indexOf(p) === i).slice(0, 3);
    const m = /^(\d{4})-(\d{4})$/.exec(stan.lata), a = m ? Math.max(lata[0], +m[1]) : DOMYSLNE.lata[0], b = m ? Math.min(lata[1], +m[2]) : DOMYSLNE.lata[1];
    return { kraje: kraje.length >= 2 ? kraje : DOMYSLNE.kraje, od: Math.min(a, b), do: Math.max(a, b) };
  }
  const komorka = (l, kraje, kraj, wszystko) => {
    const widoczne = wszystko || l.length <= ILE + 1 ? l : [...l].sort((a, b) => b.rozmiar - a.rozmiar || a.nr - b.nr).slice(0, ILE).sort((a, b) => a.nr - b.nr), reszta = l.length - widoczne.length;
    return `<ol>${widoczne.map(w => { const inne = kraje.filter(k => k !== kraj && w.panstwa.includes(k)); return wiersz(w, [], inne.length ? 'wspólne: ' + inne.join(', ') : ''); }).join('')}</ol>${reszta ? `<button type="button" class="tekstowy" data-reszta>i jeszcze ${reszta} ${odmiana(reszta, 'mniejsze', 'mniejsze', 'mniejszych')}</button>` : ''}`;
  };
  pole.addEventListener('change', e => {
    if (!e.target.closest('.os-wybor')) return;
    const kraje = [...pole.querySelectorAll('[data-kraj]')].map(s => s.value).filter(Boolean), [a, b] = [...pole.querySelectorAll('[data-rok]')].map(s => +s.value);
    zmien({ kraje: [...new Set(kraje)], lata: `${Math.min(a, b)}-${Math.max(a, b)}` });
  });
  pole.addEventListener('click', e => {
    const g = e.target.closest('[data-gotowe]'), r = e.target.closest('[data-reszta]');
    if (g) { const [kraje, a, b] = GOTOWE[g.dataset.gotowe]; zmien({ kraje, lata: `${a}-${b}` }); }
    if (r) { const k = r.closest('[data-pole]'), [l, kraj] = pola.get(k.dataset.pole); k.querySelector('.os-tresc').innerHTML = komorka(l, teraz.kraje, kraj, true); k.querySelector('a')?.focus({ preventScroll: true }); }
  });

  return function pokaz(stan) {
    const o = odczytaj(stan), klucz = JSON.stringify(o);
    if (teraz?.klucz === klucz) return;
    const fokus = [...pole.querySelectorAll('select')].indexOf(document.activeElement);
    teraz = { ...o, klucz }; pola = new Map();
    const wgRoku = new Map();
    for (const w of D.wydarzenia) if (w.rok >= o.od && w.rok <= o.do) for (const k of o.kraje) if (w.panstwa.includes(k)) { if (!wgRoku.has(w.rok)) wgRoku.set(w.rok, new Map(o.kraje.map(x => [x, []]))); wgRoku.get(w.rok).get(k).push(w); }
    let html = '';
    for (const [rok, m] of wgRoku) {
      html += `<section class="os-rok"><h2>${rok}</h2><div class="os-pola">${o.kraje.map(k => { const l = m.get(k), id = rok + k; pola.set(id, [l, k]); return `<div data-pole="${esc(id)}"><h3>${esc(k)}</h3><div class="os-tresc">${l.length ? komorka(l, o.kraje, k, false) : '<p class="os-brak">Brak wydarzeń w spisie</p>'}</div></div>`; }).join('')}</div></section>`;
    }
    pole.innerHTML = `<div class="os-wybor">
        ${[0, 1, 2].map(i => `<label><span>${['Pierwsze państwo', 'Drugie państwo', 'Trzecie państwo'][i]}</span><select data-kraj>${opcje(o.kraje[i], i === 2)}</select></label>`).join('')}
        <label><span>Od roku</span><select data-rok>${opcjeLat(o.od)}</select></label><label><span>Do roku</span><select data-rok>${opcjeLat(o.do)}</select></label>
      </div>
      <div class="os-gotowe"><span>Gotowe porównania</span>${GOTOWE.map(([k, a, b], i) => `<button type="button" data-gotowe="${i}" aria-pressed="${klucz === JSON.stringify({ kraje: k, od: a, do: b })}">${k.map(esc).join(', ')} ${a}–${b}</button>`).join('')}</div>
      <div class="os-lista" style="--kolumny:${o.kraje.length}"><div class="os-naglowki" aria-hidden="true">${o.kraje.map(k => `<span>${esc(k)}</span>`).join('')}</div>${html || '<p class="tt-pusto">W tych latach nie ma wydarzeń z wybranych państw.</p>'}</div>`;
    if (fokus >= 0) pole.querySelectorAll('select')[fokus]?.focus({ preventScroll: true });
  };
}
