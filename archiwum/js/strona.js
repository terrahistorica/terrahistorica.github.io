// Archiwum – sterowanie stroną: zakładki, wyszukiwarka, filtry i ich zapis w adresie.
//   ?q=…        szukane słowa            ?temat=represje,polityka   tematy (klucz = pierwsze słowo z legendy)
//   ?panstwo=…  państwo                  ?rok=1953                  rok, przy którym jest lista
//   ?w=<id>     otwarta karta (id dowolnego znacznika wydarzenia)   ?zakladka=teczki        ?teczka=<id>   otwarta teczka
import { wczytajSpis, wczytajOpisy, opisyGotowe, przygotujOpisy, slowaZapytania, pasuje, esc, liczba, odmiana } from './dane.js';
import { utworzListe } from './lista.js';
import { utworzKarte } from './karta.js';
import { pokazSpisTeczek, utworzCzytnik } from './teczka.js';

const $ = s => document.querySelector(s);
const pole = $('#szukaj'), wyborPanstwa = $('#panstwo'), poleTematow = $('#tematy'), stanWynikow = $('#wynik'), czysc = $('#czysc'), pusto = $('#pusto');
let D = null, slowa = [], filtrNaLiscie = null, stanOpisow = 'wczytywanie';
let stan = zAdresu();

// ── adres ───────────────────────────────────────────────────────────────────────────────────────────────────────────
function zAdresu() {
  const p = new URLSearchParams(location.search);
  return { teczka: p.get('teczka'), zakladka: p.get('teczka') || p.get('zakladka') === 'teczki' ? 'teczki' : 'wydarzenia', q: p.get('q') ?? '', tematy: (p.get('temat') ?? '').split(',').filter(Boolean), panstwo: p.get('panstwo') ?? '', rok: +p.get('rok') || null, w: p.get('w') };
}
function adres(s) {
  const p = new URLSearchParams();
  if (s.teczka) p.set('teczka', s.teczka);
  else if (s.zakladka === 'teczki') p.set('zakladka', 'teczki');
  if (s.q.trim()) p.set('q', s.q.trim());
  if (s.tematy.length) p.set('temat', s.tematy.join(','));
  if (s.panstwo) p.set('panstwo', s.panstwo);
  if (s.rok) p.set('rok', s.rok);
  if (s.w) p.set('w', s.w);
  const t = p.toString().replace(/%2C/g, ',');
  return location.pathname + (t ? '?' + t : '');
}
/** Zmiana stanu strony; nowy = nowy krok historii (przycisk Wstecz do niego wraca). */
function zmien(zmiana, { nowy = true, znacznik = null } = {}) {
  stan = { ...stan, ...zmiana };
  clearTimeout(zapisRoku);
  if (nowy) history.pushState(znacznik, '', adres(stan)); else history.replaceState(history.state, '', adres(stan));
  pokazStan();
}
history.scrollRestoration = 'manual';
addEventListener('popstate', () => { clearTimeout(zapisRoku); stan = zAdresu(); pole.value = stan.q; pokazStan({ doRoku: true, zHistorii: true }); });

// ── zakładki ────────────────────────────────────────────────────────────────────────────────────────────────────────
const zakladki = [...document.querySelectorAll('[role=tab]')];
for (const z of zakladki) {
  z.addEventListener('click', () => { if (z.dataset.zakladka !== stan.zakladka) zmien({ zakladka: z.dataset.zakladka }); });
  z.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const inna = zakladki.find(x => x !== z);
    inna.focus(); inna.click();
  });
}

// ── teczki ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const TYTUL = document.title, poleTeczki = $('#teczka'), czytnik = utworzCzytnik(poleTeczki);
document.querySelector('main').addEventListener('click', e => {
  const a = e.target.closest('a[data-teczka], a[data-do-teczek]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  zmien({ teczka: a.dataset.teczka ?? null, zakladka: 'teczki' });
});
async function pokazTeczke(zHistorii) {
  const id = stan.teczka;
  $('.wstep').hidden = !!id; poleTeczki.hidden = !id;
  if (id) {
    const t = await czytnik.otworz(id, zHistorii);
    if (stan.teczka === id) document.title = t ? `${t.tytul} – Archiwum – Terra Historica` : TYTUL;
  } else if (document.title !== TYTUL || poleTeczki.firstChild) {
    czytnik.zamknij(); document.title = TYTUL; scrollTo({ top: 0, behavior: 'instant' });
  }
  if (!id && stan.zakladka === 'teczki') pokazSpisTeczek($('#spis-teczek'));
}

// ── lista i karta ───────────────────────────────────────────────────────────────────────────────────────────────────
let zapisRoku = 0;
const lista = utworzListe({
  kontener: $('#lista'), pasek: $('#pasek-lat'),
  zmianaRoku(rok) {                                     // rok w adresie: odświeżenie strony i link wracają w to samo miejsce
    clearTimeout(zapisRoku);
    zapisRoku = setTimeout(() => { stan.rok = rok === lista.pierwszyRok() ? null : rok; history.replaceState(history.state, '', adres(stan)); }, 400);
  }
});
const karta = utworzKarte($('#karta'), () => {
  if (history.state?.karta) history.back();             // kartę otwarto z listy – Wstecz i Zamknij robią to samo
  else zmien({ w: null }, { nowy: false });
});
$('#lista').addEventListener('click', e => {
  const a = e.target.closest('a[data-nr]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  zmien({ w: D.wydarzenia[+a.dataset.nr].id }, { znacznik: { karta: true } });
});

// ── filtry ──────────────────────────────────────────────────────────────────────────────────────────────────────────
let pisanie = 0, noweSzukanie = true;
pole.addEventListener('focus', () => { noweSzukanie = true; });
pole.addEventListener('input', () => {
  clearTimeout(pisanie);
  pisanie = setTimeout(szukaj, 180);
});
function szukaj() {
  clearTimeout(pisanie);
  if (pole.value.trim() === stan.q.trim()) return;
  zmien({ q: pole.value, rok: null }, { nowy: noweSzukanie });     // jedno pisanie = jeden krok historii
  noweSzukanie = false;
}
$('#formularz').addEventListener('submit', e => { e.preventDefault(); szukaj(); });
wyborPanstwa.addEventListener('change', () => zmien({ panstwo: wyborPanstwa.value, rok: null }));
poleTematow.addEventListener('click', e => {
  const k = e.target.closest('button')?.dataset.klucz;
  if (k) zmien({ tematy: stan.tematy.includes(k) ? stan.tematy.filter(x => x !== k) : [...stan.tematy, k], rok: null });
});
function wyczysc() { pole.value = ''; zmien({ q: '', tematy: [], panstwo: '', rok: null }); pole.focus(); }
czysc.addEventListener('click', wyczysc);
$('#pusto button').addEventListener('click', wyczysc);

function filtruj() {
  slowa = slowaZapytania(stan.q, D.wydarzenia);
  const wybrane = new Set(stan.tematy.map(k => D.tematy.findIndex(t => t.klucz === k)).filter(i => i >= 0));
  const poSlowach = slowa.length ? D.wydarzenia.filter(w => pasuje(w, slowa)) : D.wydarzenia;
  const maTemat = w => !wybrane.size || w.tematy.some(t => wybrane.has(t));
  const maPanstwo = w => !stan.panstwo || w.panstwa.includes(stan.panstwo);
  // Liczby przy filtrze mówią, ile wyników da jego wybranie razem z pozostałymi filtrami
  const ileTematow = D.tematy.map(() => 0), ilePanstw = new Map(), wyniki = [];
  for (const w of poSlowach) {
    const t = maTemat(w), p = maPanstwo(w);
    if (p) for (const x of w.tematy) ileTematow[x]++;
    if (t) for (const x of w.panstwa) ilePanstw.set(x, (ilePanstw.get(x) ?? 0) + 1);
    if (t && p) wyniki.push(w);
  }
  poleTematow.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', wybrane.has(i)); b.lastElementChild.textContent = liczba(ileTematow[i]); b.classList.toggle('zero', !ileTematow[i]); });
  const wybrany = poleTematow.querySelector('[aria-pressed=true]');                                       // telefon: tematy są w przewijanym rzędzie
  if (wybrany && !poleTematow.contains(document.activeElement)) poleTematow.scrollLeft = wybrany.offsetLeft - poleTematow.offsetLeft - 16;
  const nazwy = D.panstwa.filter(p => ilePanstw.has(p) || p === stan.panstwo);
  if (stan.panstwo && !nazwy.includes(stan.panstwo)) nazwy.unshift(stan.panstwo);
  wyborPanstwa.innerHTML = '<option value="">Wszystkie państwa</option>' + nazwy.map(p => `<option value="${esc(p)}">${esc(p)} (${liczba(ilePanstw.get(p) ?? 0)})</option>`).join('');
  wyborPanstwa.value = stan.panstwo;
  lista.pokaz(wyniki, slowa);
  const n = wyniki.length;
  const wTrakcie = !slowa.length || stanOpisow === 'gotowe' ? '' : stanOpisow === 'blad' ? ' (bez opisów – nie udało się ich wczytać)' : ' – opisy jeszcze się wczytują';
  stanWynikow.textContent = `${liczba(n)} ${odmiana(n, 'wydarzenie', 'wydarzenia', 'wydarzeń')}${wTrakcie}`;
  czysc.hidden = !(stan.q.trim() || stan.tematy.length || stan.panstwo);
  pusto.hidden = n > 0 || !!wTrakcie;
}

function pokazStan({ doRoku = false, zHistorii = false } = {}) {
  pokazTeczke(zHistorii);
  if (stan.zakladka === 'wydarzenia') wczytajWydarzenia();
  for (const z of zakladki) {
    const ta = z.dataset.zakladka === stan.zakladka;
    z.setAttribute('aria-selected', ta); z.tabIndex = ta ? 0 : -1;
    $('#' + z.getAttribute('aria-controls')).hidden = !ta || !!stan.teczka;
  }
  if (!D) return;
  const filtr = JSON.stringify([stan.q.trim(), stan.tematy, stan.panstwo]), w = stan.w ? D.wgId.get(stan.w) : null;
  if (filtr !== filtrNaLiscie) {
    const pierwszyRaz = filtrNaLiscie === null;
    filtrNaLiscie = filtr;
    filtruj();
    if (stan.zakladka === 'wydarzenia') {
      if (w && pierwszyRaz) lista.pokazWydarzenie(w);
      else if (stan.rok && (doRoku || pierwszyRaz)) lista.skocz(stan.rok);
      else if (!pierwszyRaz) naPoczatekListy();
    }
  }
  if (w) karta.otworz(w, slowa); else karta.zamknij();
}
// Po zmianie filtra: gdy lista jest przewinięta, wróć do jej początku (filtry i pierwszy wynik na ekranie)
function naPoczatekListy() {
  const y = $('#filtry').getBoundingClientRect().top + scrollY - 12;
  if (scrollY > y) window.scrollTo({ top: y, behavior: 'instant' });
}

// ── start ───────────────────────────────────────────────────────────────────────────────────────────────────────────
let wczytano = false;
async function wczytajWydarzenia() {                                     // dopiero gdy ta zakładka jest potrzebna (teczki nie czekają na spis)
  if (wczytano) return;
  wczytano = true;
  try {
    // Czcionki przed listą: doczytane później zmieniłyby wysokość wierszy i lista stanęłaby obok roku z adresu
    const czcionki = Promise.all(['16px "DM Sans"', '16px "Lora"'].map(f => document.fonts.load(f, 'aąłó'))).catch(() => {});
    D = await wczytajSpis();
    await Promise.race([czcionki, new Promise(r => setTimeout(r, 1500))]);
    const S = window.MojaMapaSymbole.symbole;
    $('#symbole').innerHTML = D.symbole.map((k, i) => `<symbol id="s${i}" viewBox="0 0 24 24" overflow="visible"><g class="sz-rys">${S[k]?.rysunek ?? '<circle cx="12" cy="12" r="6.5"/>'}</g></symbol>`).join('');
    D.panstwa = [...new Set(D.wydarzenia.flatMap(w => w.panstwa))].sort((a, b) => a.localeCompare(b, 'pl'));
    poleTematow.innerHTML = D.tematy.map(t => `<button type="button" data-klucz="${t.klucz}" aria-pressed="false" title="${esc(t.opis)}"><i style="background:${t.kolor}"></i><span class="temat-nazwa">${esc(t.nazwa)}</span><span class="ile"></span></button>`).join('');
    lista.ustawLata(D.wydarzenia[0].rok, D.wydarzenia.at(-1).rok);
    document.body.classList.add('gotowe');
    pokazStan();
  } catch (e) {
    console.error(e);
    stanWynikow.textContent = location.protocol === 'file:' ? 'Strona działa tylko przez Live Server albo w internecie – otwarta wprost z dysku nie wczyta danych.' : 'Nie udało się wczytać spisu wydarzeń. Odśwież stronę.';
  }
  if (D) {
    try {
      await wczytajOpisy();
      await przygotujOpisy(D.wydarzenia);
      stanOpisow = 'gotowe';
    } catch (e) { console.warn('Opisy:', e.message); stanOpisow = 'blad'; }
    if (stan.q.trim()) {                                                 // wyniki z opisów dochodzą do już widocznych
      const rok = scrollY > $('#filtry').offsetTop ? lista.rok() : null;
      filtruj();
      if (rok) lista.skocz(rok);
    }
  }
}

pole.value = stan.q;
pokazStan({ zHistorii: true });
