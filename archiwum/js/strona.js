// Archiwum – sterowanie stroną: zakładki, stan zapisany w adresie, karta wydarzenia i półka.
// Adres (wszystko nieobowiązkowe):
//   ?teczka=<id>  ?opracowanie=<id>  ?postac=<id>   otwarty tekst albo karta postaci
//   ?zakladka=teczki | os | osoby | polka   (bez tego: „Wszystkie wydarzenia”)
//   Wydarzenia: q, temat=a,b (klucz = pierwsze słowo z legendy), panstwo, od, do, dzien=MM-DD, sort=najnowsze|wazne, widok=mapa, dekada=1940 albo rok=1943 (bez nich: kafelki dekad)
//   Teczki: rodzaj=teczki|opracowania, czas=do-10|10-25|25-40|40-60|od-60, epoka, watek, kraj
//   Oś czasu: kraje=Polska,Niemcy  lata=1930-1945
//   w=<id>  otwarta karta (id dowolnego znacznika wydarzenia)
import { spis } from './dane.js';
import { utworzKarte } from './karta.js';
import { utworzSpisTeczek } from './spis-teczek.js';
import { utworzCzytnik } from './teczka.js';
import { utworzWydarzenia } from './wydarzenia.js';
import { utworzOs } from './os.js';
import { pokazOsoby } from './osoby.js';
import { utworzPolke } from './polka.js';
import { przelaczPolke, odswiezGwiazdki } from './pamiec.js';

const $ = s => document.querySelector(s);
const ZAKLADKI = ['teczki', 'wydarzenia', 'os', 'osoby', 'polka'];
const TEKSTY = ['teczka', 'opracowanie', 'postac', 'q', 'panstwo', 'dzien', 'sort', 'widok', 'w', 'rodzaj', 'czas', 'epoka', 'watek', 'kraj', 'lata'], LISTY = ['temat', 'kraje'], LICZBY = ['od', 'do', 'dekada', 'rok'];
let stan = zAdresu(), D = null, wydarzenia = null, os = null;

// ── adres ───────────────────────────────────────────────────────────────────────────────────────────────────────────
function zAdresu() {
  const p = new URLSearchParams(location.search), s = {};
  for (const k of TEKSTY) s[k] = p.get(k) ?? '';
  for (const k of LISTY) s[k] = (p.get(k) ?? '').split(',').filter(Boolean);
  for (const k of LICZBY) s[k] = +p.get(k) || null;
  s.zakladka = s.teczka || s.opracowanie ? 'teczki' : s.postac ? 'osoby' : ZAKLADKI.includes(p.get('zakladka')) ? p.get('zakladka') : 'wydarzenia';
  return s;
}
function adres(s) {
  const p = new URLSearchParams();
  if (!s.teczka && !s.opracowanie && !s.postac && s.zakladka !== 'wydarzenia') p.set('zakladka', s.zakladka);
  for (const k of TEKSTY) if (s[k]?.trim()) p.set(k, s[k].trim());
  for (const k of LISTY) if (s[k].length) p.set(k, s[k].join(','));
  for (const k of LICZBY) if (s[k] && !(k === 'dekada' && s.rok)) p.set(k, s[k]);
  const t = p.toString().replace(/%2C/g, ',');
  return location.pathname + (t ? '?' + t : '');
}
/** Zmiana stanu strony; nowy = nowy krok historii (przycisk Wstecz do niego wraca). */
function zmien(zmiana, { nowy = true, znacznik = null } = {}) {
  stan = { ...stan, ...zmiana };
  if (nowy) history.pushState(znacznik, '', adres(stan)); else history.replaceState(history.state, '', adres(stan));
  pokazStan();
}
history.scrollRestoration = 'manual';
addEventListener('popstate', () => { stan = zAdresu(); pokazStan({ zHistorii: true }); });

// ── zakładki ────────────────────────────────────────────────────────────────────────────────────────────────────────
const zakladki = [...document.querySelectorAll('[role=tab]')];
for (const [i, z] of zakladki.entries()) {
  z.addEventListener('click', () => { if (z.dataset.zakladka !== stan.zakladka) zmien({ zakladka: z.dataset.zakladka }); });
  z.addEventListener('keydown', e => {
    const n = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: zakladki.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const inna = zakladki.at(n % zakladki.length);
    inna.focus(); inna.click();
  });
}

// ── karta wydarzenia ────────────────────────────────────────────────────────────────────────────────────────────────
const glebokosc = () => history.state?.karta ?? 0;           // ile kart otwarto jedna z drugiej; zamknięcie cofa wszystkie naraz
const otworz = w => zmien({ w: w.id }, { znacznik: { karta: glebokosc() + 1 } });
const karta = utworzKarte($('#karta'), {
  zamknij() { if (glebokosc()) history.go(-glebokosc()); else zmien({ w: '' }, { nowy: false }); },
  sasiad(w, d) {
    const lista = stan.zakladka === 'wydarzenia' && wydarzenia?.kolejnosc().includes(w) ? wydarzenia.kolejnosc() : D.wydarzenia;
    return lista[lista.indexOf(w) + d] ?? null;
  },
  przejdz: w => zmien({ w: w.id }, { nowy: false })
});

// ── odnośniki i gwiazdki w całej stronie ────────────────────────────────────────────────────────────────────────────
document.addEventListener('click', e => {
  const g = e.target.closest('.gwiazdka');
  if (g) { przelaczPolke(g.dataset.polka); odswiezGwiazdki(g.dataset.polka); return; }
  const a = e.target.closest('a[data-nr], a[data-teczka], a[data-opracowanie], a[data-do-teczek], a[data-postac], a[data-do-osob], a[data-wydarzenie]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  if (a.dataset.nr) otworz(D.wydarzenia[+a.dataset.nr]);
  else if (a.dataset.wydarzenie) zmien({ w: a.dataset.wydarzenie }, { znacznik: { karta: glebokosc() + 1 } });      // z karty postaci; spis wydarzeń wczyta się dopiero teraz
  else zmien({ teczka: a.dataset.teczka ?? '', opracowanie: a.dataset.opracowanie ?? '', postac: a.dataset.postac ?? '', zakladka: 'postac' in a.dataset || 'doOsob' in a.dataset ? 'osoby' : 'teczki', w: '' });
});

// ── pokazywanie ─────────────────────────────────────────────────────────────────────────────────────────────────────
const TYTUL = document.title, poleTekstu = $('#teczka'), czytnik = utworzCzytnik(poleTekstu);
const pokazTeczki = utworzSpisTeczek($('#spis-teczek'), zmiana => zmien(zmiana)), pokazPolke = utworzPolke($('#p-polka'));
async function pokazTekst(zHistorii) {
  const id = stan.opracowanie || stan.teczka || stan.postac, rodzaj = stan.opracowanie ? 'opracowanie' : stan.teczka ? 'teczka' : 'postac';
  $('.wstep').hidden = !!id; poleTekstu.hidden = !id;
  if (id) {
    const t = await czytnik.otworz(rodzaj, id, zHistorii);
    if ((stan.opracowanie || stan.teczka || stan.postac) === id) document.title = t ? `${t.tytul ?? t.imie}${rodzaj === 'opracowanie' ? ' – pełne opracowanie' : ''} – Archiwum – Terra Historica` : TYTUL;
  } else if (poleTekstu.firstChild) { czytnik.zamknij(); document.title = TYTUL; scrollTo({ top: 0, behavior: 'instant' }); }
}

let poprzednia = null;
async function pokazStan({ zHistorii = false } = {}) {
  const zTekstem = !!(stan.teczka || stan.opracowanie || stan.postac), zmianaZakladki = poprzednia !== null && poprzednia !== stan.zakladka;
  pokazTekst(zHistorii);
  for (const z of zakladki) {
    const ta = z.dataset.zakladka === stan.zakladka;
    z.setAttribute('aria-selected', ta); z.tabIndex = ta ? 0 : -1;
    $('#' + z.getAttribute('aria-controls')).hidden = !ta || zTekstem;
    if (ta && zmianaZakladki && z.parentElement.scrollWidth > z.parentElement.clientWidth) z.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (zmianaZakladki && !zTekstem) scrollTo({ top: 0, behavior: 'instant' });
  if (stan.zakladka === 'teczki' && !zTekstem) pokazTeczki(stan);
  if (stan.zakladka === 'osoby' && !zTekstem) pokazOsoby($('#p-osoby'));
  if (stan.zakladka === 'polka' && poprzednia !== 'polka') pokazPolke();
  poprzednia = stan.zakladka;

  if (!stan.w) karta.zamknij();
  if (!stan.w && !['wydarzenia', 'os'].includes(stan.zakladka)) return;
  if (!D && !(await wczytaj())) return;                      // duży spis wydarzeń tylko wtedy, gdy jest potrzebny
  const w = stan.w ? D.wgId.get(stan.w) : null;
  if (stan.zakladka === 'wydarzenia') {
    wydarzenia ??= utworzWydarzenia(D, { stan: () => stan, zmien, otworz });
    wydarzenia.pokaz(!zTekstem, w);
  }
  if (stan.zakladka === 'os') (os ??= utworzOs($('#p-os'), D, { zmien }))(stan);
  if (w) karta.otworz(w, stan.zakladka === 'wydarzenia' ? wydarzenia.slowa() : [], D); else karta.zamknij();
}

let wczytywanie = null;
function wczytaj() {
  return (wczytywanie ??= (async () => {
    // Czcionki przed listą: doczytane później zmieniłyby wysokość wierszy
    const czcionki = Promise.all(['16px "DM Sans"', '16px "Lora"'].map(f => document.fonts.load(f, 'aąłó'))).catch(() => {});
    try {
      const d = await spis();
      await Promise.race([czcionki, new Promise(r => setTimeout(r, 1500))]);
      D = d;
      return true;
    } catch (e) {
      console.error(e);
      wczytywanie = null;
      const blad = location.protocol === 'file:' ? 'Strona działa tylko przez Live Server albo w internecie – otwarta wprost z dysku nie wczyta danych.' : 'Nie udało się wczytać spisu wydarzeń. Odśwież stronę.';
      $('#wynik').textContent = blad;
      if (stan.zakladka === 'os') $('#p-os').innerHTML = `<p class="tt-pusto">${blad}</p>`;
      return false;
    }
  })());
}

$('#szukaj').value = stan.q;
pokazStan({ zHistorii: true });
