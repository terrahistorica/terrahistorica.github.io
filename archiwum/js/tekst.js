// Składanie tekstu teczek i opracowań: przypisy, ryciny, tabele, źródła. Używają tego js/teczka.js i js/opracowanie.js.
import { esc } from './dane.js';

const pamiec = new Map();
export const pobierz = (adres, jak = 'json') => {
  if (!pamiec.has(adres)) pamiec.set(adres, fetch(adres, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(`${adres}: ${r.status}`); return r[jak](); }).catch(e => { pamiec.delete(adres); throw e; }));
  return pamiec.get(adres);
};
export const folder = id => `teczki/${encodeURIComponent(id)}/`;

// Spójniki i przyimki z jednej litery nie zostają na końcu wiersza
export const sklej = t => t.replace(/(^|[\s(„])([aiouwzAIOUWZ]) /g, '$1$2\u00a0').replace(/(\d) (r\.|lat|tysi|osób|osoby)/g, '$1\u00a0$2');
/** Tekst z pliku teczki jako HTML; {2} to przypis do drugiego źródła z listy (trzyma się słowa, po którym stoi). */
export const zPrzypisami = t => esc(sklej(t)).replace(/(\S*?)((?:\{\d+\})+)/g, (_, slowo, m) => `<span class="razem">${slowo}<sup>` + m.match(/\d+/g).map(n => `<button type="button" class="przypis" data-zrodlo="${n}" aria-label="Źródło ${n}">${n}</button>`).join(', ') + '</sup></span>');
export const akapity = l => (l ?? []).map(t => `<p>${zPrzypisami(t)}</p>`).join('');
export const rycina = (id, o, klasa = '', leniwie = true) => o ? `<figure class="${klasa}"><img src="${folder(id)}${o.plik}" alt="${esc(o.alt)}"${leniwie ? ' loading="lazy"' : ''} decoding="async"><figcaption>${zPrzypisami(o.podpis)}</figcaption></figure>` : '';
/* ostatnia kolumna zwykle ma liczbę (do prawej, bez zawijania); gdy ma słowa, dostaje zwykły wygląd */
const slowna = t => t.wiersze.some(w => w.at(-1).replace(/\{\d+\}/g, '').length > 18);
export const tabela = t => `<div class="t-tabela${slowna(t) ? ' t-slowna' : ''}" style="--ostatnia:'${esc(t.naglowki.at(-1))}: '"><table><caption>${esc(t.tytul)}</caption><thead><tr>${t.naglowki.map(n => `<th scope="col">${esc(n)}</th>`).join('')}</tr></thead><tbody>${t.wiersze.map(w => `<tr>${w.map((k, i) => i ? `<td data-kol="${esc(t.naglowki[i])}">${zPrzypisami(k)}</td>` : `<th scope="row">${zPrzypisami(k)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>${t.uwaga ? `<p class="t-uwaga">${zPrzypisami(t.uwaga)}</p>` : ''}`;
export const sekcja = (klasa, tytul, tresc, id = '') => `<section class="${klasa}"${id ? ` id="${id}"` : ''}><h2>${esc(tytul)}</h2>${tresc}</section>`;
export const zrodloHtml = z => esc(z.opis) + (z.link ? ` <a href="${esc(z.link)}" target="_blank" rel="noopener">Otwórz źródło${z.jezyk ? ` (${esc(z.jezyk)})` : ''}</a>` : '');      // książka drukowana nie ma linku

// Zdjęcia osób są wspólne dla teczek i opracowań: dane/zdjecia-osob.json (klucz = imię i nazwisko jak w teczce), pliki w osoby/
let zdjecia = {};
export const wczytajZdjecia = async () => { try { zdjecia = (await pobierz('dane/zdjecia-osob.json')).osoby; } catch (e) { console.warn('Zdjęcia osób:', e.message); } };
const SYLWETKA = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="39" r="17"/><path d="M16 100c0-24 14-36 34-36s34 12 34 36z"/></svg>';
export const portret = imie => { const z = zdjecia[imie]; return z ? `<img src="osoby/${esc(z.plik)}" alt="${esc(z.alt)}" loading="lazy" decoding="async"${z.kadr ? ` style="object-position:${esc(z.kadr)}"` : ''}>` : SYLWETKA; };
export const podpisZdjecia = imie => { const z = zdjecia[imie]; return z ? `<a href="${esc(z.link)}" target="_blank" rel="noopener">Zdjęcie${z.licencja ? ': ' + esc(z.licencja) : ''}</a>` : ''; };      // pusty, gdy jest sylwetka

// Części wspólne teczki i opracowania
/** Karty osób: zdjęcie, imię, kim była; pełny opis otwiera się w oknie (na wydruku stoi pod kartą) */
export const ludzie = (id, l) => sekcja('t-ludzie', l.tytul, `${l.wstep ? `<p>${zPrzypisami(l.wstep)}</p>` : ''}<ul>${l.osoby.map((o, i) => `<li><div class="osoba-foto">${portret(o.imie)}</div><h3><button type="button" data-osoba="${i}" aria-haspopup="dialog">${esc(o.imie)}</button></h3><p class="t-kto">${esc(o.kto)}</p><p class="osoba-tekst">${zPrzypisami(o.tekst)}</p></li>`).join('')}</ul>${rycina(id, l.obraz, 't-srednia')}`, 'ludzie');
/** Wnętrze okna osoby */
export const oknoOsoby = o => { const z = zdjecia[o.imie]; return `<div class="osoba-okno-srodek"><button type="button" class="karta-zamknij" aria-label="Zamknij"><svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
  <figure class="osoba-foto">${z ? `<a href="${esc(z.link)}" target="_blank" rel="noopener" title="Strona zdjęcia">${portret(o.imie).replace(' loading="lazy"', '')}</a><figcaption>${esc(z.podpis)} <a href="${esc(z.link)}" target="_blank" rel="noopener">${z.licencja ? 'Zdjęcie: ' + esc(z.licencja) : 'Strona zdjęcia'}</a>${z.link2 ? `, <a href="${esc(z.link2)}" target="_blank" rel="noopener">drugie zdjęcie</a>` : ''}</figcaption>` : SYLWETKA + '<figcaption>Bez zdjęcia</figcaption>'}</figure>
  <div><h2 id="osoba-tytul">${esc(o.imie)}</h2><p class="t-kto">${esc(o.kto)}</p><p>${zPrzypisami(o.tekst)}</p></div></div>`; };
export const ocena = o => sekcja('t-ocena', o.tytul, `<div class="t-ocena-siatka"><div><h3>Pewne</h3><ul>${o.pewne.map(x => `<li>${zPrzypisami(x)}</li>`).join('')}</ul></div><div><h3>Sporne albo niepewne</h3><dl>${o.sporne.map(x => `<dt>${esc(x.pytanie)}</dt><dd>${zPrzypisami(x.odpowiedz)}</dd>`).join('')}</dl></div></div>`, 'ocena');
export const zrodla = z => sekcja('t-zrodla', 'Źródła', `<p>${zPrzypisami(z.wstep)}</p><ol>${z.lista.map(x => `<li>${zrodloHtml(x)}</li>`).join('')}</ol>`, 'zrodla');
