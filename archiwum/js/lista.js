// Wydarzenia podzielone na dekady. Bez wybranej dekady widać tylko kafelki; po kliknięciu – wydarzenia tej dekady albo jednego roku.
// Gdy filtry zostawiają mało wydarzeń (do 150), stoją od razu wszystkie, bez dzielenia na dekady.
// Wiersze roku powstają, gdy rok zbliża się do ekranu, i znikają, gdy jest daleko – dzięki temu lista jest lekka także na telefonie.
import { esc, podswietl, fragmentOpisu, liczba, odmiana } from './dane.js';

const MIESIACE = ['Trwa od wcześniej', 'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień', 'W ciągu roku'];
const DOPELNIACZ = ['', 'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const klasaRozmiaru = r => (r >= 1.6 ? 'w4' : r > 1 ? 'w3' : r < 1 ? 'w1' : 'w2');
const SZACUNEK = { w4: 92, w3: 70, w2: 60, w1: 54 };          // przybliżona wysokość wiersza, zanim powstanie

export const symbol = (w, klasa = 'sym') => `<svg class="${klasa}" viewBox="0 0 24 24" aria-hidden="true" style="color:${w.temat.kolor}"><use href="#s${w.symbol}"/></svg>`;

export function wiersz(w, slowa = [], dopisek = '') {
  const f = slowa.length ? fragmentOpisu(w, slowa) : '';
  const n = w.miejsca.length;
  return `<li><a class="wyd ${klasaRozmiaru(w.rozmiar)}" href="?w=${encodeURIComponent(w.id)}" data-nr="${w.nr}">${symbol(w)}<span class="wyd-tresc">` +
    `<span class="wyd-nazwa">${podswietl(w.nazwa, slowa)}</span>` +
    `<span class="wyd-meta"><span class="wyd-data">${esc(w.data)}</span><span>${podswietl(w.panstwa.join(', '), slowa)}</span>${n > 1 ? `<span>${n} ${odmiana(n, 'miejsce', 'miejsca', 'miejsc')}</span>` : ''}${dopisek ? `<span>${esc(dopisek)}</span>` : ''}</span>` +
    `${f ? `<span class="wyd-fragment">${podswietl(f, slowa, true)}</span>` : ''}</span></a></li>`;
}

function trescRoku(lista, slowa, sort) {
  if (sort === 'wazne') return `<ol>${lista.map(w => wiersz(w, slowa)).join('')}</ol>`;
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

export const MALO = 150;
const zakres = x => `${x}–${x + 9}`, ileWydarzen = n => `${liczba(n)} ${odmiana(n, 'wydarzenie', 'wydarzenia', 'wydarzeń')}`;

/** kontener – miejsce na listę, pasek – dekady i lata; wybierz({ dekada, rok }) – czytelnik wybrał dekadę lub rok (null = żaden). */
export function utworzListe({ kontener, pasek, wybierz }) {
  let sekcje = [], slowa = [], sort = '', lata = [];
  const sekcjaEl = el => sekcje[+el.dataset.nrSekcji];
  const dekadaRoku = r => Math.floor(r / 10) * 10;

  // ── wybór dekady i roku ──
  pasek.innerHTML = '<div class="dekady"></div><div class="lata"></div>';
  const [poleDekad, poleLat] = pasek.children;
  function wSrodek(pole, el) { if (el && pole.scrollWidth > pole.clientWidth) pole.scrollLeft = el.offsetLeft - (pole.clientWidth - el.offsetWidth) / 2; }
  const klik = e => {
    const b = e.target.closest('button[data-dekada], button[data-rok]');
    if (!b) return;
    wybierz(b.dataset.rok ? { dekada: dekadaRoku(+b.dataset.rok), rok: +b.dataset.rok } : { dekada: +b.dataset.dekada || null, rok: null });
  };
  pasek.addEventListener('click', klik);
  kontener.addEventListener('click', klik);

  function rysujPasek(wgRoku, dekady, dekada, rok) {
    const ile = r => wgRoku.get(r)?.length ?? 0;
    poleDekad.innerHTML = [...dekady].map(([x, l]) => `<button type="button" data-dekada="${x}"${x === dekada ? ' aria-current="true"' : ''}${l.length ? '' : ' disabled'} title="${ileWydarzen(l.length)}">${x}–${String(x + 9).slice(2)}</button>`).join('');
    poleLat.innerHTML = `<button type="button" class="cala" data-dekada="${dekada}"${rok ? '' : ' aria-current="true"'}>Cała dekada</button>` + lata.filter(r => dekadaRoku(r) === dekada).map(r => `<button type="button" data-rok="${r}"${r === rok ? ' aria-current="true"' : ''}${ile(r) ? '' : ' disabled'} title="${ileWydarzen(ile(r))}">${r}</button>`).join('');
    wSrodek(poleDekad, poleDekad.querySelector('[aria-current]'));
    wSrodek(poleLat, poleLat.querySelector('[aria-current]'));
  }
  function rysujKafelki(wgRoku, dekady) {
    const max = Math.max(1, ...[...wgRoku.values()].map(l => l.length));
    kontener.innerHTML = `<h2 class="kafelki-tytul">Wybierz dekadę</h2><div class="kafelki">${[...dekady].map(([x, l]) => {
      const nazwy = [...new Set([...l].sort((a, b) => b.rozmiar - a.rozmiar || a.nr - b.nr).map(w => w.nazwa))].slice(0, 3);
      return `<button type="button" class="kafelek" data-dekada="${x}"${l.length ? '' : ' disabled'}><span class="kafelek-lata">${zakres(x)}</span><span class="kafelek-ile">${ileWydarzen(l.length)}</span>
        <span class="slupki" aria-hidden="true">${lata.filter(r => dekadaRoku(r) === x).map(r => `<i style="height:${wgRoku.has(r) ? Math.max(6, wgRoku.get(r).length / max * 100) : 0}%"></i>`).join('')}</span>
        <span class="kafelek-nazwy">${nazwy.map(n => `<span>${esc(n)}</span>`).join('')}</span></button>`;
    }).join('')}</div>`;
  }

  // ── sekcje lat ──
  function wypelnij(s) {
    if (s.gotowa) return;
    s.gotowa = true;
    const przed = s.el.getBoundingClientRect();
    s.tresc.innerHTML = trescRoku(s.lista, slowa, sort);
    s.tresc.style.minHeight = '';
    // Rok nad ekranem zmienił wysokość z przybliżonej na prawdziwą – tekst pod palcem ma zostać w miejscu
    if (przed.bottom <= pasek.offsetHeight + 1) window.scrollBy({ top: s.el.getBoundingClientRect().height - przed.height, behavior: 'instant' });
  }
  // Rok daleko od ekranu: wiersze znikają, zostaje puste miejsce tej samej wysokości
  function oproznij(s) {
    if (!s.gotowa || s.el.contains(document.activeElement)) return;
    s.tresc.style.minHeight = s.tresc.getBoundingClientRect().height + 'px';
    s.tresc.replaceChildren();
    s.gotowa = false;
  }
  const daleko = new IntersectionObserver(wpisy => { for (const w of wpisy) if (!w.isIntersecting) { const s = sekcjaEl(w.target); if (s?.el === w.target) oproznij(s); } }, { rootMargin: '6000px 0px' });
  const obserwator = new IntersectionObserver(wpisy => { for (const w of wpisy) if (w.isIntersecting) { const s = sekcjaEl(w.target); if (s?.el === w.target) wypelnij(s); } }, { rootMargin: '1200px 0px' });

  /** wyniki są już w kolejności, w jakiej mają stać; sort: '' od najstarszych, 'najnowsze', 'wazne' (bez podziału na lata, po 100) */
  function pokaz(wyniki, noweSlowa, nowySort, { dekada, rok, zFiltrem }) {
    slowa = noweSlowa; sort = nowySort;
    obserwator.disconnect();
    daleko.disconnect();
    sekcje = [];
    const wgRoku = new Map(), dekady = new Map(lata.map(r => [dekadaRoku(r), []]));
    for (const w of wyniki) { if (!wgRoku.has(w.rok)) wgRoku.set(w.rok, []); wgRoku.get(w.rok).push(w); dekady.get(dekadaRoku(w.rok)).push(w); }
    const wszystkie = zFiltrem && wyniki.length <= MALO;
    if (wszystkie || !dekady.get(dekada)?.length) dekada = rok = null;               // w tej dekadzie nic nie pasuje do filtrów – wracają kafelki
    if (!wgRoku.has(rok)) rok = null;
    pasek.hidden = !dekada;
    if (dekada) rysujPasek(wgRoku, dekady, dekada, rok);
    if (!wyniki.length) return kontener.replaceChildren();
    if (!dekada && !wszystkie) return rysujKafelki(wgRoku, dekady);

    const lista = rok ? wgRoku.get(rok) : dekada ? dekady.get(dekada) : wyniki;
    if (sort === 'wazne') for (let i = 0; i < lista.length; i += 100) sekcje.push({ lista: lista.slice(i, i + 100), tytul: `${i + 1}–${Math.min(i + 100, lista.length)}` });
    else for (const [r, l] of wgRoku) if (rok ? r === rok : !dekada || dekadaRoku(r) === dekada) sekcje.push({ lista: l, tytul: r });
    const nowe = document.createDocumentFragment();
    for (const [i, s] of sekcje.entries()) {
      s.el = document.createElement('section');
      s.el.dataset.nrSekcji = i;
      s.el.className = 'rok';
      s.el.innerHTML = (sort === 'wazne' ? `<h2 class="rok-setka">${s.tytul}</h2>` : `<h2>${s.tytul}<small>${ileWydarzen(s.lista.length)}</small></h2>`) + '<div class="rok-tresc"></div>';
      s.tresc = s.el.lastElementChild;
      s.tresc.style.minHeight = s.lista.reduce((h, w) => h + SZACUNEK[klasaRozmiaru(w.rozmiar)] + (slowa.length ? 30 : 0), 0) + 'px';
      nowe.append(s.el);
    }
    if (dekada) nowe.append(sasiednie(rok ? [...wgRoku.keys()].sort((a, b) => a - b) : [...dekady].filter(([, l]) => l.length).map(([x]) => x), rok ?? dekada, !!rok));
    kontener.replaceChildren(nowe);
    for (const s of sekcje) { obserwator.observe(s.el); daleko.observe(s.el); }
  }
  /** Na końcu listy: poprzednia i następna dekada albo rok */
  function sasiednie(lista, teraz, lataNieDekady) {
    const el = document.createElement('nav'), i = lista.indexOf(teraz);
    el.className = 'lista-dalej';
    el.setAttribute('aria-label', lataNieDekady ? 'Sąsiednie lata' : 'Sąsiednie dekady');
    const p = (x, tekst) => (x ? `<button type="button" class="przycisk przycisk--cichy" data-${lataNieDekady ? 'rok' : 'dekada'}="${x}">${tekst(lataNieDekady ? x : zakres(x))}</button>` : '<span></span>');
    el.innerHTML = p(lista[i - 1], x => '← ' + x) + '<button type="button" class="tekstowy" data-dekada="0">Wszystkie dekady</button>' + p(lista[i + 1], x => x + ' →');
    return el;
  }
  /** Przewinięcie do wiersza wydarzenia, jeśli jest na liście (np. po wejściu z linku). */
  function pokazWydarzenie(w) {
    const s = sekcje.find(x => x.lista.includes(w));
    if (!s) return;
    wypelnij(s);
    const el = kontener.querySelector(`[data-nr="${w.nr}"]`);
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight / 3, behavior: 'instant' });
  }
  return { ustawLata(od, do_) { lata = Array.from({ length: do_ - od + 1 }, (_, i) => od + i); }, pokaz, pokazWydarzenie, dekadaRoku };
}
