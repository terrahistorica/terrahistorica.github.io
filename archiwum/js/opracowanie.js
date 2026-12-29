// Pełne opracowanie: długi tekst z rozdziałami i spisem treści. Treść: dane/opracowania/<id>.json, obrazy i mapki wspólne z teczką (teczki/<id>/).
// Rozdział = { id, tytul, tresc: [...] }, a w „tresc”:
//   "tekst{3}"                       akapit z przypisem do źródła 3
//   { "h": "…" }                     śródtytuł
//   { "obraz": {plik, alt, podpis} } zdjęcie          { "mapa": "swiat", "podpis": "…" }  mapka teczki (mapa-swiat.svg) ze wszystkimi trasami
//   { "tabela": {…} }                jak w teczce     { "cytat": "…", "kto": "…{3}" }     dłuższy cytat
//   { "ramka": "tytuł", "tekst": [] } wyjaśnienie obok głównego tekstu
import { esc } from './dane.js';
import { pobierz, folder, sklej, zPrzypisami, akapity, rycina, tabela, sekcja, ludzie, ocena, zrodla } from './tekst.js';

const blok = (id, x) => typeof x === 'string' ? `<p>${zPrzypisami(x)}</p>`
  : x.h ? `<h3>${esc(x.h)}</h3>`
  : x.obraz ? rycina(id, x.obraz)
  : x.mapa ? `<figure class="o-mapa"><div class="t-ramka" data-mapka="${esc(x.mapa)}"></div><figcaption>${zPrzypisami(x.podpis)}</figcaption></figure>`
  : x.tabela ? tabela(x.tabela)
  : x.cytat ? `<blockquote class="o-cytat"><p>${esc(sklej(x.cytat))}</p><footer>${zPrzypisami(x.kto)}</footer></blockquote>`
  : x.ramka ? `<aside class="o-ramka"><h3>${esc(x.ramka)}</h3>${akapity(x.tekst)}</aside>` : '';

export function htmlOpracowania(t, glowa, koniec) {
  const spis = [...t.rozdzialy.map(r => [`r-${r.id}`, r.tytul]), ...(t.ludzie ? [['ludzie', t.ludzie.tytul]] : []), ...(t.ocena ? [['ocena', t.ocena.tytul]] : []), ['zrodla', 'Źródła']];
  return `${glowa}
  ${rycina(t.id, t.obraz, 't-otwarcie', false)}
  <div class="o-uklad">
    <nav class="o-spis" aria-label="Spis treści"><details open><summary>Spis treści</summary><ol>${spis.map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join('')}</ol></details></nav>
    <div class="o-tekst">
      <div class="t-wstep">${akapity(t.wstep)}</div>
      ${t.rozdzialy.map(r => sekcja('o-rozdzial', r.tytul, r.tresc.map(x => blok(t.id, x)).join(''), `r-${r.id}`)).join('')}
      ${t.ludzie ? ludzie(t.id, t.ludzie) : ''}
      ${t.ocena ? ocena(t.ocena) : ''}
      ${koniec}
      ${zrodla(t.zrodla)}
    </div>
  </div>`;
}

/** Spis treści pokazuje bieżący rozdział; mapki doczytują się same. Zwraca funkcję sprzątającą. */
export function ozywOpracowanie(pole, t) {
  const spis = pole.querySelector('.o-spis'), linki = [...spis.querySelectorAll('a')], waski = matchMedia('(max-width:1000px)').matches;
  if (waski) spis.querySelector('details').open = false;
  const cele = linki.map(a => pole.querySelector(a.hash));
  spis.addEventListener('click', e => {
    const i = linki.indexOf(e.target.closest('a'));
    if (i < 0) return;
    e.preventDefault();                                            // adres zostaje ten sam – Wstecz wraca do listy, a nie do poprzedniego rozdziału
    if (waski) spis.querySelector('details').open = false;
    cele[i].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    const h = cele[i].querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  });
  for (const r of pole.querySelectorAll('[data-mapka]')) {
    pobierz(`${folder(t.id)}mapa-${r.dataset.mapka}.svg`, 'text').then(svg => { r.innerHTML = svg; r.querySelectorAll('[data-trasa]').forEach(l => l.classList.add('przebyta')); }).catch(e => console.warn('Mapka:', e.message));
  }
  let teraz = -1, czeka = false;
  const sprawdz = () => {
    czeka = false;
    let i = -1;
    cele.forEach((c, k) => { if (c.getBoundingClientRect().top < innerHeight * 0.35) i = k; });
    if (i === teraz) return;
    teraz = i;
    linki.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  const przewijanie = () => { if (!czeka) { czeka = true; requestAnimationFrame(sprawdz); } };
  addEventListener('scroll', przewijanie, { passive: true });
  sprawdz();
  return () => removeEventListener('scroll', przewijanie);
}
