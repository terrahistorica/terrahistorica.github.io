// Style plansz kroniki (etap 14). Krok { "typ": "plansza", "styl": "…" }:
//   czolowka – cały ekran, mapa rozmyta w tle; tytul, podtytul, tekst, autor (domyślnie autor kroniki)
//   cytat    – stary dokument; tekst, autor, funkcja, data, zrodlo
//   gazeta   – pierwsza strona dziennika; gazeta (tytuł dziennika), data, tytul (nagłówek), podtytul, tekst, zrodlo
//   sily     – armie i dowódcy; kolumny: [{ nazwa, flaga, wiersze: ["Armia „Łódź” | gen. dyw. Juliusz Rómmel"] }, …], zrodlo
//   biogram  – karta postaci; plik (zdjęcie), tytul (nazwisko), lata, podtytul (funkcja), tekst, zrodlo
//   bilans   – „Po 5 dniach”; punkty: ["6 IX | Niemcy zajmują Kraków"], tekst, zrodlo
//   wykres   – linia, słupki albo paski; pole "wykres" opisane w kronika-wykres.js
//   epilog   – co było później; punkty: ["1940 | …"], tekst i przycisk do następnej kroniki
//   napisy   – przewijane napisy końcowe ze źródłami, układane same z całej kroniki
// Plansza bez pola „styl” wygląda jak dotąd.
import { STYLE_MUZYKI } from './kronika-muzyka.js';
import { zdjeciaKroku } from './kronika-zdjecia.js';
import { htmlWykresu, tekstyWykresu } from './kronika-wykres.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const linie = t => esc(t).replace(/\n/g, '<br>');

export const STYLE_PLANSZ = [
  { id: '', nazwa: 'zwykła' },
  { id: 'czolowka', nazwa: 'czołówka (cały ekran, rozmyta mapa)' },
  { id: 'cytat', nazwa: 'cytat (stary dokument)' },
  { id: 'gazeta', nazwa: 'wycinek gazety' },
  { id: 'sily', nazwa: 'siły stron (armie i dowódcy)' },
  { id: 'biogram', nazwa: 'biogram' },
  { id: 'bilans', nazwa: 'bilans części' },
  { id: 'wykres', nazwa: 'wykres (linia, słupki, paski)' },
  { id: 'epilog', nazwa: 'epilog (z następną kroniką)' },
  { id: 'napisy', nazwa: 'napisy końcowe (źródła same)' }
];
export const czyStylPlanszy = s => STYLE_PLANSZ.some(x => x.id === s);
/** Czas przewijania napisów końcowych, gdy krok nie ma własnego „czas” (sekundy). */
export const CZAS_NAPISOW = 30;

/** „lewa | prawa” → [lewa, prawa] (bez kreski: ['', całość]). */
const para = w => { const s = String(w ?? ''), i = s.indexOf('|'); return i < 0 ? ['', s.trim()] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
const lista = l => (Array.isArray(l) ? l : []).filter(x => String(x ?? '').trim());

/** Teksty, które widz musi przeczytać (czas sceny, lektor). */
export function tekstyPlanszy(k) {
  const punkty = lista(k.punkty).map(p => para(p).filter(Boolean).join(': '));
  switch (k.styl) {
    case 'cytat': return [k.tekst, k.autor, k.funkcja];
    case 'gazeta': return [k.gazeta, k.tytul, k.podtytul, k.tekst];
    case 'sily': return [k.tytul, k.podtytul, ...(k.kolumny ?? []).flatMap(c => [c?.nazwa, ...lista(c?.wiersze)])];
    case 'biogram': return [k.tytul, k.lata, k.podtytul, k.tekst];
    case 'bilans': case 'epilog': return [k.tytul, k.podtytul, ...punkty, k.tekst];
    case 'wykres': return tekstyWykresu(k);
    case 'napisy': return [k.tytul];
    default: return [k.tytul, k.podtytul, k.tekst];
  }
}
/** Teksty dla lektora (bez długich list nazw). */
export const tekstyLektoraPlanszy = k => (k.styl === 'sily' ? [k.tytul, k.podtytul] : k.styl === 'wykres' ? [k.tytul, k.podtytul, k.tekst] : k.styl === 'napisy' ? [] : tekstyPlanszy(k));

const zrodlo = k => (k.zrodlo ? `<p class="kl-zrodlo">Źródło: ${esc(String(k.zrodlo).replace(/^źródło:\s*/i, ''))}</p>` : '');
const naglowek = k => (k.tytul ? `<h2>${esc(k.tytul)}</h2>` : '') + (k.podtytul ? `<p class="kp-podtytul">${esc(k.podtytul)}</p>` : '');
const punktyHtml = k => {
  const p = lista(k.punkty).map(para);
  return p.length ? `<dl class="kl-punkty">${p.map(([a, b], i) => `<div style="--i:${i}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : '';
};
/**
 * Treść planszy. licznik – HTML licznika; flaga(kod) → adres; obraz – adres zdjęcia (biogram); autor – autor kroniki;
 * zrodla – wynik zrodlaKroniki (napisy końcowe); nastepna – { tytul } następnej kroniki (epilog).
 */
export function htmlPlanszy(k, { licznik = '', flaga = () => null, obraz = null, autor = '', zrodla = [], nastepna = null, liczby = null, rok = null } = {}) {
  switch (k.styl) {
    case 'czolowka': {
      const a = k.autor ?? autor;
      return `<div class="kl-czolowka">${a ? `<p class="kl-przedstawia">${esc(a)}</p>` : ''}${naglowek(k)}${k.tekst ? `<p class="kl-tekst">${linie(k.tekst)}</p>` : ''}${licznik}</div>`;
    }
    case 'cytat': return `<blockquote class="kl-cytat"><p>${linie(k.tekst)}</p></blockquote>
      <p class="kl-autor"><b>${esc(k.autor)}</b>${k.funkcja ? `<span>${esc(k.funkcja)}</span>` : ''}${k.data ? `<span>${esc(k.data)}</span>` : ''}</p>${zrodlo(k)}`;
    case 'gazeta': return `<p class="kl-winieta">${esc(k.gazeta)}</p><p class="kl-wydanie">${esc(k.data)}</p>
      <h2>${linie(k.tytul)}</h2>${k.podtytul ? `<p class="kp-podtytul">${linie(k.podtytul)}</p>` : ''}${k.tekst ? `<p class="kl-szpalta">${linie(k.tekst)}</p>` : ''}${zrodlo(k)}`;
    case 'sily': return `${naglowek(k)}<div class="kl-kolumny">${(k.kolumny ?? []).map(c => {
      const f = c?.flaga ? flaga(c.flaga) : null;
      return `<section><h3>${f ? `<img src="${esc(f)}" alt="">` : ''}${esc(c?.nazwa)}</h3><ul>${lista(c?.wiersze).map(para).map(([a, b]) => `<li>${a ? `<b>${esc(a)}</b>` : ''}<span>${esc(b)}</span></li>`).join('')}</ul></section>`;
    }).join('')}</div>${zrodlo(k)}`;
    case 'biogram': return `${obraz ? `<img class="kl-portret" src="${esc(obraz)}" alt="">` : ''}<div class="kl-osoba">${k.tytul ? `<h2>${esc(k.tytul)}</h2>` : ''}
      ${k.lata ? `<p class="kl-lata">${esc(k.lata)}</p>` : ''}${k.podtytul ? `<p class="kp-podtytul">${esc(k.podtytul)}</p>` : ''}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}${zrodlo(k)}</div>`;
    case 'bilans': return `${naglowek(k)}${punktyHtml(k)}${licznik}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}${zrodlo(k)}`;
    case 'wykres': return `${naglowek(k)}${htmlWykresu(k, { liczby, rok })}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}${zrodlo(k)}`;
    case 'epilog': return `${naglowek(k)}${punktyHtml(k)}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}${zrodlo(k)}
      ${nastepna ? `<button type="button" class="kl-nastepna" data-nastepna>▶ Następna kronika: ${esc(nastepna.tytul)}</button>` : ''}`;
    case 'napisy': return `<div class="kl-rolka">${k.tytul ? `<h2>${esc(k.tytul)}</h2>` : ''}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}
      ${zrodla.map(z => `<h3>${esc(z.naglowek)}</h3>${z.wiersze.map(([a, b]) => `<p>${a ? `<b>${esc(a)}</b>` : ''}${b ? `<span>${esc(b)}</span>` : ''}</p>`).join('')}`).join('')}</div>`;
    default: return `${naglowek(k)}${k.tekst ? `<p>${linie(k.tekst)}</p>` : ''}${licznik}`;
  }
}

/** Źródła zebrane z całej kroniki: [{ naglowek, wiersze: [[co, źródło], …] }]. s – kronika z przygotujScenariusz. */
export function zrodlaKroniki(s) {
  const kroki = s.sceny.flat(), wynik = [];
  const dodaj = (naglowek, wiersze) => {
    const klucze = new Set();
    const w = wiersze.filter(([a, b]) => (a || b) && !klucze.has(`${a}|${b}`) && klucze.add(`${a}|${b}`));
    if (w.length) wynik.push({ naglowek, wiersze: w });
  };
  const zeZrodlem = (...typy) => kroki.filter(k => typy.includes(k.typ) && k.zrodlo).map(k => [k.tytul, k.zrodlo]);
  dodaj('Kronika', [[s.tytul, '']]);
  if (s.autor) dodaj('Autor', [['', s.autor]]);
  const zeZdjec = kroki.filter(k => k.typ === 'zdjecie').flatMap(k => zdjeciaKroku(k).filter(z => z.zrodlo).map(z => [z.tytul || k.tytul, z.zrodlo]));
  dodaj('Zdjęcia, dokumenty i filmy', zeZdjec.concat(zeZrodlem('film'), kroki.filter(k => k.styl === 'biogram' && k.plik && k.zrodlo).map(k => [k.tytul, k.zrodlo])));
  dodaj('Portrety', kroki.filter(k => k.portret && k.portretZrodlo).map(k => [k.portretPodpis, k.portretZrodlo]));
  dodaj('Nagrania archiwalne', zeZrodlem('nagranie'));
  dodaj('Cytaty i prasa', kroki.filter(k => ['cytat', 'gazeta'].includes(k.styl) && k.zrodlo).map(k => [k.styl === 'gazeta' ? `${k.gazeta ?? ''}${k.data ? `, ${k.data}` : ''}` : k.autor, k.zrodlo]));
  dodaj('Front, granice i plany', [...(s.frontZrodla ?? []).map(z => [z.mapa, `${z.autor}, ${z.licencja}`]), ...kroki.filter(k => k.plan && k.zrodlo).map(k => [k.tytul || 'Plan', k.zrodlo])]);
  dodaj('Liczby i dane', [
    ...kroki.filter(k => k.typ === 'porownanie').map(k => (k.zrodlo === 'reczne' ? [k.tytul, k.zrodloOpis] : ['Porównania państw', 'Potencjał państw w wojnie 1939–1943 (dane mapy)'])).filter(w => w[1]),
    ...kroki.filter(k => ['sily', 'bilans', 'epilog', 'wykres'].includes(k.styl) && k.zrodlo).map(k => [k.tytul, k.zrodlo]),
    ...(s.liczbyZrodla ?? []),
    ...lista(s.zrodla).map(para)]);
  const muzyka = [s.muzyka, ...kroki.map(k => k.muzyka)].filter(m => typeof m === 'string' && m !== 'glowna');
  dodaj('Muzyka', muzyka.map(m => (STYLE_MUZYKI.some(x => x.id === m) ? ['', 'Muzyka tworzona na żywo przez kronikę (Terra Historica)'] : [m.split('/').pop().replace(/\.[^.]+$/, ''), s.muzykaZrodlo ?? ''])));
  return wynik;
}
