// Lista wydarzeń (rok → miesiąc → dzień) i pasek lat z szybkim skokiem.
// Na raz istnieją tylko nagłówki lat; wiersze roku powstają, gdy rok zbliża się do ekranu, i znikają, gdy jest daleko – dzięki temu lista jest lekka także na telefonie.
import { esc, podswietl, fragmentOpisu, liczba, odmiana } from './dane.js';

const MIESIACE = ['Trwa od wcześniej', 'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień', 'W ciągu roku'];
const DOPELNIACZ = ['', 'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const klasaRozmiaru = r => (r >= 1.6 ? 'w4' : r > 1 ? 'w3' : r < 1 ? 'w1' : 'w2');
const SZACUNEK = { w4: 92, w3: 70, w2: 60, w1: 54 };          // przybliżona wysokość wiersza, zanim powstanie

export const symbol = (w, klasa = 'sym') => `<svg class="${klasa}" viewBox="0 0 24 24" aria-hidden="true" style="color:${w.temat.kolor}"><use href="#s${w.symbol}"/></svg>`;

function wiersz(w, slowa) {
  const f = slowa.length ? fragmentOpisu(w, slowa) : '';
  const n = w.miejsca.length;
  return `<li><a class="wyd ${klasaRozmiaru(w.rozmiar)}" href="?w=${encodeURIComponent(w.id)}" data-nr="${w.nr}">${symbol(w)}<span class="wyd-tresc">` +
    `<span class="wyd-nazwa">${podswietl(w.nazwa, slowa)}</span>` +
    `<span class="wyd-meta"><span class="wyd-data">${esc(w.data)}</span><span>${podswietl(w.panstwa.join(', '), slowa)}</span>${n > 1 ? `<span>${n} ${odmiana(n, 'miejsce', 'miejsca', 'miejsc')}</span>` : ''}</span>` +
    `${f ? `<span class="wyd-fragment">${podswietl(f, slowa, true)}</span>` : ''}</span></a></li>`;
}

function trescRoku(lista, slowa) {
  let html = '', m = -1, d = -1;
  const koniecDnia = () => (d >= 0 ? '</ol></div>' : '');
  for (const w of lista) {
    if (w.m !== m) { html += koniecDnia() + `<h3>${MIESIACE[w.m]}</h3>`; m = w.m; d = -1; }
    if (w.d !== d) {
      html += koniecDnia();
      const zwyklyMiesiac = m >= 1 && m <= 12;
      html += '<div class="dzien">' + (w.d ? `<h4 class="dzien-nr">${w.d}<span class="ukryte"> ${DOPELNIACZ[m]}</span></h4>` : zwyklyMiesiac ? '<h4 class="bez-dnia">bez dokładnego dnia</h4>' : '') + '<ol>';
      d = w.d;
    }
    html += wiersz(w, slowa);
  }
  return html + koniecDnia();
}

/** kontener – miejsce na listę, pasek – pasek lat; zmianaRoku(rok) – wołane przy przewijaniu. */
export function utworzListe({ kontener, pasek, zmianaRoku }) {
  let sekcje = [], wgRoku = new Map(), slowa = [], biezacyRok = null, dekada = null;

  // ── pasek lat: dekady ze słupkami liczby wydarzeń, pod nimi lata wybranej dekady ──
  pasek.innerHTML = '<div class="dekady"></div><div class="lata"></div>';
  const [poleDekad, poleLat] = pasek.children;
  let lata = [];
  function ustawLata(od, do_) {
    lata = [];
    for (let r = od; r <= do_; r++) lata.push(r);
    const dekady = [...new Set(lata.map(r => Math.floor(r / 10) * 10))];
    poleDekad.innerHTML = dekady.map(x => `<button type="button" data-dekada="${x}"><span class="slupki" aria-hidden="true">${lata.filter(r => r >= x && r < x + 10).map(r => `<i data-rok="${r}"></i>`).join('')}</span><span>${x}–${String(x + 9).slice(2)}</span></button>`).join('');
  }
  const ile = r => wgRoku.get(r)?.lista.length ?? 0;
  function odswiezPasek() {
    const max = Math.max(1, ...lata.map(ile));
    for (const i of poleDekad.querySelectorAll('i')) i.style.height = ile(+i.dataset.rok) ? Math.max(10, ile(+i.dataset.rok) / max * 100) + '%' : '0';
    for (const b of poleDekad.children) {
      const x = +b.dataset.dekada, n = lata.filter(r => r >= x && r < x + 10).reduce((s, r) => s + ile(r), 0);
      b.disabled = !n;
      b.title = `${liczba(n)} ${odmiana(n, 'wydarzenie', 'wydarzenia', 'wydarzeń')}`;
    }
    dekada = null;
    pokazRok(biezacyRok);
  }
  function wSrodek(pole, el) { if (el && pole.scrollWidth > pole.clientWidth) pole.scrollLeft = el.offsetLeft - (pole.clientWidth - el.offsetWidth) / 2; }
  function pokazRok(rok) {
    const x = Math.floor((rok ?? lata[0]) / 10) * 10;
    if (x !== dekada) {
      dekada = x;
      for (const b of poleDekad.children) b.toggleAttribute('data-biezaca', +b.dataset.dekada === x);
      poleLat.innerHTML = lata.filter(r => r >= x && r < x + 10).map(r => `<button type="button" data-rok="${r}"${ile(r) ? '' : ' disabled'}>${r}</button>`).join('');
      wSrodek(poleDekad, poleDekad.querySelector('[data-biezaca]'));
    }
    for (const b of poleLat.children) { if (+b.dataset.rok === rok) { b.setAttribute('aria-current', 'true'); wSrodek(poleLat, b); } else b.removeAttribute('aria-current'); }
  }
  pasek.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rok) skocz(+b.dataset.rok, { fokus: true });
    else { const x = +b.dataset.dekada; skocz(lata.find(r => r >= x && r < x + 10 && ile(r)), { fokus: true }); }
  });

  // ── sekcje lat ──
  function wypelnij(s) {
    if (s.gotowa) return;
    s.gotowa = true;
    const przed = s.el.getBoundingClientRect();
    s.tresc.innerHTML = trescRoku(s.lista, slowa);
    s.tresc.style.minHeight = '';
    // Rok nad ekranem zmienił wysokość z przybliżonej na prawdziwą – tekst pod palcem ma zostać w miejscu
    if (przed.bottom <= dolPaska() + 1) window.scrollBy({ top: s.el.getBoundingClientRect().height - przed.height, behavior: 'instant' });
  }
  // Rok daleko od ekranu: wiersze znikają, zostaje puste miejsce tej samej wysokości
  function oproznij(s) {
    if (!s.gotowa || s.el.contains(document.activeElement)) return;
    s.tresc.style.minHeight = s.tresc.getBoundingClientRect().height + 'px';
    s.tresc.replaceChildren();
    s.gotowa = false;
  }
  const daleko = new IntersectionObserver(wpisy => { for (const w of wpisy) if (!w.isIntersecting) { const s = wgRoku.get(+w.target.dataset.rok); if (s?.el === w.target) oproznij(s); } }, { rootMargin: '6000px 0px' });
  const obserwator = new IntersectionObserver(wpisy => { for (const w of wpisy) if (w.isIntersecting) { const s = wgRoku.get(+w.target.dataset.rok); if (s?.el === w.target) wypelnij(s); } }, { rootMargin: '1200px 0px' });
  const dolPaska = () => pasek.offsetHeight;

  function pokaz(wyniki, noweSlowa) {
    slowa = noweSlowa;
    obserwator.disconnect();
    daleko.disconnect();
    wgRoku = new Map();
    for (const w of wyniki) { if (!wgRoku.has(w.rok)) wgRoku.set(w.rok, { rok: w.rok, lista: [] }); wgRoku.get(w.rok).lista.push(w); }
    sekcje = [...wgRoku.values()];
    const nowe = document.createDocumentFragment();
    for (const s of sekcje) {
      s.el = document.createElement('section');
      s.el.className = 'rok';
      s.el.dataset.rok = s.rok;
      s.el.innerHTML = `<h2 tabindex="-1">${s.rok}<small>${liczba(s.lista.length)} ${odmiana(s.lista.length, 'wydarzenie', 'wydarzenia', 'wydarzeń')}</small></h2><div class="rok-tresc"></div>`;
      s.tresc = s.el.lastElementChild;
      s.tresc.style.minHeight = s.lista.reduce((h, w) => h + SZACUNEK[klasaRozmiaru(w.rozmiar)] + (slowa.length ? 30 : 0), 0) + 'px';
      nowe.append(s.el);
    }
    kontener.replaceChildren(nowe);
    for (const s of sekcje) { obserwator.observe(s.el); daleko.observe(s.el); }
    biezacyRok = sekcje[0]?.rok ?? null;
    odswiezPasek();
  }

  function skocz(rok, { fokus = false } = {}) {
    const s = wgRoku.get(rok);
    if (!s) return false;
    wypelnij(s);
    const i = sekcje.indexOf(s);
    if (sekcje[i + 1]) wypelnij(sekcje[i + 1]);
    window.scrollTo({ top: s.el.getBoundingClientRect().top + scrollY - dolPaska(), behavior: 'instant' });
    if (fokus) s.el.firstElementChild.focus({ preventScroll: true });
    sprawdzRok();
    return true;
  }
  /** Przewinięcie do wiersza wydarzenia (np. po wejściu z linku). */
  function pokazWydarzenie(w) {
    if (!wgRoku.get(w.rok)?.lista.includes(w)) return;
    skocz(w.rok);
    const el = kontener.querySelector(`[data-nr="${w.nr}"]`);
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight / 3, behavior: 'instant' });
    sprawdzRok();
  }

  function sprawdzRok() {
    if (!sekcje.length || !kontener.offsetParent) return;
    const y = dolPaska() + 40;
    let s = sekcje[0];
    for (const x of sekcje) { if (x.el.getBoundingClientRect().top <= y) s = x; else break; }
    if (s.rok !== biezacyRok) { biezacyRok = s.rok; pokazRok(s.rok); zmianaRoku(s.rok); }
  }
  let czeka = false;
  addEventListener('scroll', () => { if (!czeka) { czeka = true; requestAnimationFrame(() => { czeka = false; sprawdzRok(); }); } }, { passive: true });

  return { ustawLata, pokaz, skocz, pokazWydarzenie, rok: () => biezacyRok, pierwszyRok: () => sekcje[0]?.rok ?? null };
}
