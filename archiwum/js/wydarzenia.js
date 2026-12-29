// Zakładka „Wszystkie wydarzenia”: wyszukiwarka, filtry, kolejność, „Tego dnia”, losowanie i przełącznik Lista / Mapa.
import { wczytajWszystkieOpisy, slowaZapytania, pasuje, esc, liczba, odmiana, MIESIACE, DNI } from './dane.js';
import { utworzListe } from './lista.js';
import { utworzMape } from './mapa.js';

const $ = s => document.querySelector(s);
const dwa = n => String(n).padStart(2, '0');
const dzisiaj = () => { const d = new Date(); return `${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}`; };
const rozbijDzien = t => { const m = /^(\d\d)-(\d\d)$/.exec(t); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= DNI[m[1] - 1] ? [+m[1], +m[2]] : null; };

/** D – spis z dane.js; zmien(zmiana, opcje) – zmiana stanu strony; otworz(w) – karta wydarzenia */
export function utworzWydarzenia(D, { stan, zmien, otworz }) {
  const pole = $('#szukaj'), wyborPanstwa = $('#panstwo'), poleTematow = $('#tematy'), stanWynikow = $('#wynik'), czysc = $('#czysc'), pusto = $('#pusto');
  const od = $('#rok-od'), do_ = $('#rok-do'), sort = $('#sort'), miesiac = $('#miesiac'), dzien = $('#dzien'), wierszDnia = $('#wiersz-dnia'), mapaPole = $('#mapa-wynikow');
  let slowa = [], wyniki = [], filtrNaLiscie = null, stanOpisow = 'nie';
  const lata = [D.wydarzenia[0].rok, D.wydarzenia.at(-1).rok];

  const lista = utworzListe({ kontener: $('#lista'), pasek: $('#pasek-lat'), wybierz: x => { zmien(x); naPoczatekListy(); } });
  const mapa = utworzMape(mapaPole, { otworz });

  // ── stałe części filtrów ──
  poleTematow.innerHTML = D.tematy.map(t => `<button type="button" data-klucz="${t.klucz}" aria-pressed="false" title="${esc(t.opis)}"><i style="background:${t.kolor}"></i><span class="temat-nazwa">${esc(t.nazwa)}</span><span class="ile"></span></button>`).join('');
  const wszystkieLata = Array.from({ length: lata[1] - lata[0] + 1 }, (_, i) => lata[0] + i);
  od.innerHTML = wszystkieLata.map(r => `<option>${r}</option>`).join('');
  do_.innerHTML = od.innerHTML;
  miesiac.innerHTML = MIESIACE.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  lista.ustawLata(...lata);
  document.body.classList.add('gotowe');

  // ── zmiany filtrów ──
  let pisanie = 0, noweSzukanie = true;
  pole.addEventListener('focus', () => { noweSzukanie = true; });
  pole.addEventListener('input', () => { clearTimeout(pisanie); pisanie = setTimeout(szukaj, 180); });
  function szukaj() {
    clearTimeout(pisanie);
    if (pole.value.trim() === stan().q.trim()) return;
    zmien({ q: pole.value, rok: null }, { nowy: noweSzukanie });     // jedno pisanie = jeden krok historii
    noweSzukanie = false;
  }
  $('#formularz').addEventListener('submit', e => { e.preventDefault(); szukaj(); });
  wyborPanstwa.addEventListener('change', () => zmien({ panstwo: wyborPanstwa.value, rok: null }));
  poleTematow.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.klucz;
    if (k) zmien({ temat: stan().temat.includes(k) ? stan().temat.filter(x => x !== k) : [...stan().temat, k], rok: null });
  });
  const zmianaLat = ktory => {
    let a = +od.value, b = +do_.value;
    if (a > b) { if (ktory === 'od') b = a; else a = b; }            // „od” nie może być po „do”
    zmien({ od: a === lata[0] ? null : a, do: b === lata[1] ? null : b, rok: null });
  };
  od.addEventListener('change', () => zmianaLat('od'));
  do_.addEventListener('change', () => zmianaLat('do'));
  sort.addEventListener('change', () => zmien({ sort: sort.value, rok: null }));
  $('#tego-dnia').addEventListener('click', () => zmien({ dzien: rozbijDzien(stan().dzien) ? '' : dzisiaj(), rok: null }));
  const zmianaDnia = () => { const m = +miesiac.value; zmien({ dzien: `${dwa(m)}-${dwa(Math.min(+dzien.value, DNI[m - 1]))}`, rok: null }); };
  miesiac.addEventListener('change', zmianaDnia);
  dzien.addEventListener('change', zmianaDnia);
  wierszDnia.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.dzis) return zmien({ dzien: dzisiaj(), rok: null });
    let [m, d] = rozbijDzien(stan().dzien);
    d += +b.dataset.przesun;
    if (d < 1) { m = m === 1 ? 12 : m - 1; d = DNI[m - 1]; } else if (d > DNI[m - 1]) { m = m === 12 ? 1 : m + 1; d = 1; }
    zmien({ dzien: `${dwa(m)}-${dwa(d)}`, rok: null }, { nowy: false });
  });
  $('#losuj').addEventListener('click', () => { if (wyniki.length) otworz(wyniki[Math.floor(Math.random() * wyniki.length)]); });
  $('#uklad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) zmien({ widok: b.dataset.widok }); });
  function wyczysc() { pole.value = ''; zmien({ q: '', temat: [], panstwo: '', od: null, do: null, dzien: '', dekada: null, rok: null }); pole.focus(); }
  czysc.addEventListener('click', wyczysc);
  $('#pusto button').addEventListener('click', wyczysc);

  // ── wyniki ──
  const malejaco = (a, b) => b.rok - a.rok || b.m - a.m || (b.d || 32) - (a.d || 32) || b.rozmiar - a.rozmiar || a.nr - b.nr;
  const wazne = (a, b) => b.rozmiar - a.rozmiar || a.nr - b.nr;
  function filtruj() {
    const s = stan(), dz = rozbijDzien(s.dzien), a = s.od ?? lata[0], b = s.do ?? lata[1];
    slowa = slowaZapytania(s.q, D.wydarzenia);
    const wybrane = new Set(s.temat.map(k => D.tematy.findIndex(t => t.klucz === k)).filter(i => i >= 0));
    const wstepne = D.wydarzenia.filter(w => w.rok >= a && w.rok <= b && (!dz || (w.m === dz[0] && w.d === dz[1])) && (!slowa.length || pasuje(w, slowa)));
    const maTemat = w => !wybrane.size || w.tematy.some(t => wybrane.has(t));
    const maPanstwo = w => !s.panstwo || w.panstwa.includes(s.panstwo);
    // Liczby przy filtrze mówią, ile wyników da jego wybranie razem z pozostałymi filtrami
    const ileTematow = D.tematy.map(() => 0), ilePanstw = new Map();
    wyniki = [];
    for (const w of wstepne) {
      const t = maTemat(w), p = maPanstwo(w);
      if (p) for (const x of w.tematy) ileTematow[x]++;
      if (t) for (const x of w.panstwa) ilePanstw.set(x, (ilePanstw.get(x) ?? 0) + 1);
      if (t && p) wyniki.push(w);
    }
    if (s.sort === 'najnowsze') wyniki.sort(malejaco); else if (s.sort === 'wazne') wyniki.sort(wazne);

    poleTematow.querySelectorAll('button').forEach((x, i) => { x.setAttribute('aria-pressed', wybrane.has(i)); x.lastElementChild.textContent = liczba(ileTematow[i]); x.classList.toggle('zero', !ileTematow[i]); });
    const wybrany = poleTematow.querySelector('[aria-pressed=true]');                                       // telefon: tematy są w przewijanym rzędzie
    if (wybrany && !poleTematow.contains(document.activeElement)) poleTematow.scrollLeft = wybrany.offsetLeft - poleTematow.offsetLeft - 16;
    const nazwy = D.panstwa.filter(p => ilePanstw.has(p) || p === s.panstwo);
    if (s.panstwo && !nazwy.includes(s.panstwo)) nazwy.unshift(s.panstwo);
    wyborPanstwa.innerHTML = '<option value="">Wszystkie państwa</option>' + nazwy.map(p => `<option value="${esc(p)}">${esc(p)} (${liczba(ilePanstw.get(p) ?? 0)})</option>`).join('');
    wyborPanstwa.value = s.panstwo;
    od.value = a; do_.value = b; sort.value = s.sort;
    $('#tego-dnia').setAttribute('aria-pressed', !!dz);
    wierszDnia.hidden = !dz;
    $('#lista').classList.toggle('jeden-dzien', !!dz);
    if (dz) {
      miesiac.value = dz[0];
      dzien.innerHTML = Array.from({ length: DNI[dz[0] - 1] }, (_, i) => `<option>${i + 1}</option>`).join('');
      dzien.value = dz[1];
      wierszDnia.querySelector('[data-dzis]').hidden = s.dzien === dzisiaj();
    }
    const zFiltrem = !!(s.q.trim() || s.temat.length || s.panstwo || s.od || s.do || dz);
    lista.pokaz(wyniki, slowa, s.sort, { dekada: s.dekada, rok: s.rok, zFiltrem });
    const n = wyniki.length;
    const wTrakcie = !slowa.length || stanOpisow === 'gotowe' ? '' : stanOpisow === 'blad' ? ' (bez opisów – nie udało się ich wczytać)' : ' – opisy jeszcze się wczytują';
    stanWynikow.textContent = `${liczba(n)} ${odmiana(n, 'wydarzenie', 'wydarzenia', 'wydarzeń')}${dz ? ` z ${dz[1]} ${MIESIACE[dz[0] - 1]}` : ''}${wTrakcie}`;
    czysc.hidden = !zFiltrem;
    $('#losuj').disabled = !n;
    pusto.hidden = n > 0 || !!wTrakcie;
    if (slowa.length) dociagnijOpisy();
  }
  // Opisy ważą razem kilka MB, więc wczytują się dopiero wtedy, gdy ktoś czegoś szuka
  async function dociagnijOpisy() {
    if (stanOpisow === 'wczytywanie' || stanOpisow === 'gotowe') return;
    const drugiRaz = stanOpisow === 'blad';
    stanOpisow = 'wczytywanie';
    try { await wczytajWszystkieOpisy(D.wydarzenia); stanOpisow = 'gotowe'; } catch (e) { console.warn('Opisy:', e.message); stanOpisow = 'blad'; if (drugiRaz) return; }
    if (stan().q.trim()) {                                                 // wyniki z opisów dochodzą do już widocznych
      filtruj();
      if (stan().widok === 'mapa') mapa.pokaz(wyniki, slowa);
    }
  }
  // Po zmianie filtra, dekady albo roku: gdy lista jest przewinięta, wróć do jej początku
  function naPoczatekListy() {
    const pasek = $('#pasek-lat'), y = pasek.hidden ? $('#filtry').getBoundingClientRect().top + scrollY - 12 : $('#lista').getBoundingClientRect().top + scrollY - pasek.offsetHeight;
    if (scrollY > y) window.scrollTo({ top: y, behavior: 'instant' });
  }

  return {
    /** Kolejność do przycisków Poprzednie i Następne na karcie */
    kolejnosc: () => wyniki,
    slowa: () => slowa,
    pokaz(widoczna, w = null) {
      const s = stan();
      if (s.rok) s.dekada = lista.dekadaRoku(s.rok);
      const filtr = JSON.stringify([s.q.trim(), s.temat, s.panstwo, s.od, s.do, s.dzien, s.sort, s.dekada, s.rok]), naMapie = s.widok === 'mapa';
      if (document.activeElement !== pole) pole.value = s.q;
      const pierwszyRaz = filtrNaLiscie === null, nowy = filtr !== filtrNaLiscie;
      if (nowy) { filtrNaLiscie = filtr; filtruj(); }
      for (const b of $('#uklad').children) b.setAttribute('aria-pressed', b.dataset.widok === s.widok);
      sort.closest('label').hidden = naMapie;
      $('#lista').hidden = naMapie; mapaPole.hidden = !naMapie;
      $('#pasek-lat').classList.toggle('ukryty', naMapie);
      if (!widoczna) return;
      if (naMapie) return mapa.pokaz(wyniki, slowa);
      if (w && pierwszyRaz) lista.pokazWydarzenie(w);
      else if (nowy && !pierwszyRaz) naPoczatekListy();
    }
  };
}
