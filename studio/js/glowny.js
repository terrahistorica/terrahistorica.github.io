// Studio Terra Historica – start studia i łączenie z folderem projektu.
//
// Kolejność przy otwarciu strony:
//   1. Czy przeglądarka to umie? (Chrome/Edge, adres http://127.0.0.1:5500 z Live Servera)
//   2. Czy pamiętamy folder z poprzedniej wizyty? Tak → „Wznów dostęp” (albo od razu, jeśli Chrome już pozwala).
//                                                 Nie  → „Połącz z folderem projektu”.
//   3. Po połączeniu: drzewo plików po lewej, karty z edytorem po prawej (otwarte karty wracają z poprzedniej wizyty).

import * as folder from './folder.js';
import { utworzDrzewo } from './drzewo.js';
import { utworzEdytor } from './edytor.js';
import { utworzKarty } from './karty.js';
import { utworzPodgladMapy } from './mapa-studia.js';
import { utworzKopie } from './kopie.js';
import { utworzNotatki } from './notatki.js';
import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { utworzZakladkeDane } from './zakladka-dane.js';
import { utworzZakladkeZrodla } from './zakladka-zrodla.js';
import { utworzZakladkeQuizy } from './zakladka-quizy.js';
import { utworzZakladkeWymiana } from './zakladka-wymiana.js';
import { utworzZakladkeZadania, grupaZadania } from './zakladka-zadania.js';

const $ = id => document.getElementById(id);
const KLUCZ_WIDOK = 'studio:widok';
const KLUCZ_ZWINIETY = 'studio:panel-zwiniety';
const WIDOKI = ['pliki', 'mapa', 'notatki', 'dane', 'zrodla', 'quizy', 'wymiana', 'zadania'];
// zakładki etapu 9c: widok → id elementu strony
const ZAKLADKI = { dane: 'widok-dane', zrodla: 'widok-zrodla', quizy: 'widok-quizy', wymiana: 'widok-wymiana', zadania: 'widok-zadania' };

let korzen = null;     // uchwyt folderu moja-mapa
let drzewo = null;
let cm = null;         // edytor kodu
let karty = null;
let podgladMapy = null;
let notatki = null;
let listaNotatek = [];
const zakladki = {};   // dane, zrodla, quizy, wymiana, zadania
const kopie = utworzKopie();
let widok = 'pliki';   // jeden z WIDOKI

// ---------- drobiazgi interfejsu ----------
function ustawStan(tekst, rodzaj = '') {
  const el = $('stan');
  el.textContent = tekst;
  el.title = tekst;
  el.dataset.rodzaj = rodzaj;
}

const STAN_PRAWY_DOMYSLNY = () => window.studioZablokowaloLiveServer
  ? 'Live Server: auto-odświeżanie wyłączone w studiu'
  : '';
function ustawStanPrawy(tekst) {
  $('stan-prawy').textContent = tekst ?? STAN_PRAWY_DOMYSLNY();
}

function przycisk(tekst, akcja, klasa = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `przycisk ${klasa}`;
  b.textContent = tekst;
  b.addEventListener('click', akcja);
  return b;
}

function html(kod) {
  const t = document.createElement('template');
  t.innerHTML = kod.trim();
  return t.content;
}

function ekranStartu(...elementy) {
  $('studio').hidden = true;
  $('widok-mapy').hidden = true;
  $('widok-notatek').hidden = true;
  podgladMapy?.ukryj();
  document.body.classList.add('tryb-startu');      // ekran startowy bez lewego panelu
  $('ekran-start').hidden = false;
  $('start-tresc').replaceChildren(...elementy);
}

function rzadPrzyciskow(...przyciski) {
  const d = document.createElement('div');
  d.className = 'przyciski-startu';
  d.append(...przyciski.filter(Boolean));
  return d;
}

// ---------- ekrany startowe ----------
function ekranPolacz() {
  ekranStartu(
    html(`<p>Studio pracuje bezpośrednio na plikach w folderze projektu na Twoim dysku.
      Trzeba go raz wskazać – potem studio go zapamięta.</p>
      <ol class="instrukcja">
        <li>Kliknij przycisk poniżej.</li>
        <li>W okienku przejdź do <b>Pulpit → moja-mapa</b>, zaznacz folder <b>moja-mapa</b> i kliknij <b>„Wybierz folder”</b>.</li>
        <li>Chrome zapyta, czy pozwolić stronie na dostęp do plików – zgódź się.</li>
      </ol>`),
    rzadPrzyciskow(przycisk('📁 Połącz z folderem projektu', wybierz, 'glowny'))
  );
}

function ekranWznow(uchwyt) {
  ekranStartu(
    html(`<p>Ostatnio używany folder: <b>${esc(uchwyt.name)}</b></p>
      <p class="wyciszony">Po ponownym otwarciu przeglądarki Chrome prosi o potwierdzenie dostępu – wystarczy jedno kliknięcie.</p>`),
    rzadPrzyciskow(
      przycisk(`🔓 Wznów dostęp do „${uchwyt.name}”`, () => wznow(uchwyt), 'glowny'),
      przycisk('Wybierz inny folder', wybierz)
    )
  );
}

function ekranOstrzezenia(uchwyt, brak) {
  ekranStartu(
    html(`<div class="komunikat ostrzezenie">
        Wybrany folder <b>${esc(uchwyt.name)}</b> chyba nie jest folderem projektu – brakuje w nim:
        ${brak.map(b => `<code>${esc(b)}</code>`).join(', ')}.
      </div>
      <p>Jeśli to pomyłka, wybierz folder <b>moja-mapa</b> (ten, w którym są foldery <code>mapa-historyczna</code> i <code>wspolne</code>).</p>`),
    rzadPrzyciskow(
      przycisk('Wybierz inny folder', wybierz, 'glowny'),
      przycisk('Połącz mimo to', () => polacz(uchwyt)),
      korzen && przycisk('← Wróć do studia', pokazStudio)
    )
  );
}

function ekranBledu(tytul, opis) {
  ekranStartu(html(`<div class="komunikat blad"><b>${esc(tytul)}</b><br>${opis}</div>`));
}

// ---------- działania ----------
async function wybierz() {
  const ile = karty?.ileBrudnych() ?? 0;
  const gdzie = [
    ile && `<b>${ile}</b> ${ile === 1 ? 'pliku' : 'plikach'}`,
    notatki?.brudna() && 'otwartej <b>notatce</b>',
    podgladMapy?.brudnyPunkt() && 'otwartym <b>punkcie albo rysunku</b> na mapie'
  ].filter(Boolean);
  if (gdzie.length) {
    const w = await zapytaj({
      tytul: 'Niezapisane zmiany',
      tresc: `<p>Niezapisane zmiany są w ${gdzie.join(' oraz w ')}.
        Po zmianie folderu przepadną. Najpierw zapisz je (Ctrl+S).</p>`,
      przyciski: [
        { tekst: 'Anuluj', wartosc: null, glowny: true },
        { tekst: 'Zmień folder mimo to', wartosc: 'tak', niebezpieczny: true }
      ]
    });
    if (!w) return;
  }
  let uchwyt;
  try {
    uchwyt = await folder.wybierzFolder();
  } catch (e) {
    if (e.name === 'AbortError') { ustawStan('Anulowano wybór folderu.'); return; }
    ustawStan(`Nie udało się wybrać folderu: ${e.message}`, 'blad');
    return;
  }
  const brak = await folder.sprawdzCzyProjekt(uchwyt);
  if (brak.length) { ekranOstrzezenia(uchwyt, brak); return; }
  await polacz(uchwyt);
}

async function polacz(uchwyt) {
  try {
    await folder.zapamietaj(uchwyt);
  } catch (e) {
    console.warn('Nie zapamiętano folderu:', e);
    ustawStan('Uwaga: nie udało się zapamiętać folderu – po odświeżeniu strony trzeba go wybrać ponownie.', 'blad');
  }
  await otworz(uchwyt);
}

async function wznow(uchwyt) {
  try {
    if (await folder.poprosODostep(uchwyt)) await otworz(uchwyt);
    else ustawStan('Nie udzielono dostępu do folderu. Kliknij „Wznów dostęp” jeszcze raz i zgódź się.', 'blad');
  } catch (e) {
    ustawStan(`Nie można otworzyć zapamiętanego folderu (${e.message}). Wybierz go ponownie.`, 'blad');
    ekranPolacz();
  }
}

function pokazStudio() {
  document.body.classList.remove('tryb-startu');
  $('ekran-start').hidden = true;
  ustawWidok(widok);
}

/** Przełącza między „Pliki” (drzewo + edytor), „Mapa lat”, „Notatki” i zakładkami etapu 9c. */
function ustawWidok(nowy, { bezPokazywania = false } = {}) {
  widok = WIDOKI.includes(nowy) ? nowy : 'pliki';
  try { localStorage.setItem(KLUCZ_WIDOK, widok); } catch { /* brak miejsca */ }
  for (const b of document.querySelectorAll('#przelacznik-widoku [data-widok]')) b.setAttribute('aria-pressed', b.dataset.widok === widok);
  if (!korzen) return;
  $('studio').hidden = widok !== 'pliki';
  $('widok-mapy').hidden = widok !== 'mapa';
  $('widok-notatek').hidden = widok !== 'notatki';
  for (const [w, id] of Object.entries(ZAKLADKI)) $(id).hidden = widok !== w;
  if (widok !== 'mapa') podgladMapy.ukryj();
  if (bezPokazywania) return;
  if (widok === 'mapa') {
    podgladMapy.pokaz().catch(e => { console.error(e); ustawStan(`Błąd podglądu mapy: ${e.message}`, 'blad'); });
  } else if (widok === 'notatki') {
    notatki.pokaz();
  } else if (zakladki[widok]) {
    zakladki[widok].pokaz().catch(e => { console.error(e); ustawStan(`Błąd zakładki: ${e.message}`, 'blad'); });
  } else {
    karty.odswiezEdytor();
  }
}

// ---------- notatki ↔ mapa ----------
const akcjeNotatek = {
  async otworz(plik) {
    ustawWidok('notatki', { bezPokazywania: true });
    await notatki.pokaz();
    await notatki.otworz(plik);
  },
  async nowa(kontekst) {
    ustawWidok('notatki', { bezPokazywania: true });
    await notatki.pokaz();
    await notatki.nowa(kontekst);
  },
  async wszystkie(kontekst) {
    ustawWidok('notatki', { bezPokazywania: true });
    notatki.ustawKontekst(kontekst);
    await notatki.pokaz();
  }
};

async function pokazNaMapie({ rok, gw, edytor }) {
  ustawWidok('mapa', { bezPokazywania: true });
  try {
    await podgladMapy.idzDo({ rok, gw, edytor });
  } catch (e) {
    console.error(e);
    ustawStan(`Błąd podglądu mapy: ${e.message}`, 'blad');
  }
}

/** Z panelu państwa: przejdź do „Pliki” i pokaż miejsce w pliku. */
async function otworzWEdytorze(sciezka, opcje) {
  ustawWidok('pliki');
  const u = await folder.uchwytZeSciezki(korzen, sciezka).catch(() => null);
  if (!u) { ustawStan(`Nie ma pliku ${sciezka}.`, 'blad'); return; }
  await karty.otworzIPokaz(u, sciezka, opcje);
}

async function otworz(uchwyt) {
  if (!(await folder.czyDostepny(uchwyt))) {
    ekranPolacz();
    ustawStan('Folder jest niedostępny (może został przeniesiony lub usunięty). Wybierz go ponownie.', 'blad');
    return;
  }
  korzen = uchwyt;
  podgladMapy.ustawKorzen(uchwyt);
  kopie.ustawKorzen(uchwyt);
  notatki.ustawKorzen(uchwyt);
  for (const z of Object.values(zakladki)) z.ustawKorzen(uchwyt);
  $('nazwa-folderu').textContent = uchwyt.name;
  $('pasek-folder').hidden = false;
  $('przelacznik-widoku').hidden = false;
  $('przycisk-odswiez').hidden = false;
  $('przycisk-zmien').hidden = false;
  pokazStudio();

  karty.zamknijWszystkie();
  ustawStan('Wczytywanie plików…');
  drzewo = utworzDrzewo($('drzewo'), uchwyt, {
    naWybor: ({ uchwyt: u, sciezka }) => karty.otworz(u, sciezka),
    pokazUkryte: $('pokaz-ukryte').checked
  });
  await drzewo.odswiez();
  await karty.przywroc(uchwyt);
  await notatki.odswiez();          // lista notatek – też dla kropek i plakietek na mapie
  ustawStan(cm
    ? `Połączono z folderem „${uchwyt.name}”.`
    : 'Nie wczytano edytora z internetu (CodeMirror) – pliki można tylko oglądać. Sprawdź połączenie i odśwież stronę (F5).',
  cm ? 'ok' : 'blad');
}

// ---------- start ----------
function przygotujStudio() {
  cm = utworzEdytor($('edytor'));
  karty = utworzKarty({
    cm,
    kopie,
    el: {
      pasek: $('pasek-kart'),
      narzedzia: $('narzedzia'),
      sciezka: $('narzedzia-sciezka'),
      stanPliku: $('narzedzia-stan'),
      edytor: $('edytor'),
      podglad: $('podglad'),
      zapisz: $('przycisk-zapisz'),
      zawijanie: $('przycisk-zawijanie')
    },
    ustawStan,
    ustawStanPrawy,
    naAktywacje: sciezka => drzewo?.zaznaczSciezke(sciezka),
    naZapisano: (sciezka, bajty) => drzewo?.aktualizujRozmiar(sciezka, bajty)
  });

  // „Mapa lat”: prawdziwa mapa projektu w ramce (studio/mapa.html) z edytorem studia i notatkami na dolnym pasku
  podgladMapy = utworzPodgladMapy({
    el: { kontener: $('widok-mapy') },
    uslugi: {
      ustawStan,
      otworzWEdytorze,
      akcjeNotatek,
      kopie,
      zapytaj,
      /** Alt+1…Alt+8 naciśnięte na mapie (w ramce). */
      skrotWidoku: n => { if (korzen && WIDOKI[n - 1] && !document.querySelector('dialog[open]')) ustawWidok(WIDOKI[n - 1]); }
    }
  });

  notatki = utworzNotatki({
    kopie,
    ustawStan,
    slownikPanstw: rok => podgladMapy.slownikPanstw(rok),
    naPokazNaMapie: pokazNaMapie,
    naZmianeListy: lista => {
      listaNotatek = lista ?? [];
      podgladMapy.ustawNotatki(lista);
      ustawLicznik('licznik-notatki', listaNotatek.filter(n => n.status === 'do-zrobienia').length);
      zakladki.zadania?.odswiezNotatki();
    }
  });

  // zakładki etapu 9c – wspólne „narzędzia” studia
  const ctx = {
    korzen: () => korzen,
    kopie,
    ustawStan,
    otworzWEdytorze,
    pokazNaMapie,
    akcjeNotatek,
    notatkiLista: () => listaNotatek,
    slownikPanstw: rok => podgladMapy.slownikPanstw(rok),
    graniceMapy: () => podgladMapy.granice()
  };
  zakladki.dane = utworzZakladkeDane({ el: $('widok-dane'), ctx });
  zakladki.zrodla = utworzZakladkeZrodla({ el: $('widok-zrodla'), ctx });
  zakladki.quizy = utworzZakladkeQuizy({ el: $('widok-quizy'), ctx });
  zakladki.wymiana = utworzZakladkeWymiana({ el: $('widok-wymiana'), ctx });
  zakladki.zadania = utworzZakladkeZadania({
    el: $('widok-zadania'), ctx,
    naZmianeListy: lista => {
      const otwarte = lista.filter(z => z.status !== 'zrobione');
      const po = otwarte.filter(z => grupaZadania(z) === 'po').length;
      ustawLicznik('licznik-zadania', otwarte.length);
      const l = $('licznik-zadania');
      l.title = `Zadania otwarte: ${otwarte.length}${po ? `, po terminie: ${po}` : ''}`;
      l.classList.toggle('pilny', po > 0);
    }
  });

  widok = WIDOKI.includes(localStorage.getItem(KLUCZ_WIDOK)) ? localStorage.getItem(KLUCZ_WIDOK) : 'pliki';
  for (const b of document.querySelectorAll('#przelacznik-widoku [data-widok]')) {
    b.addEventListener('click', () => ustawWidok(b.dataset.widok));
  }

  $('przycisk-zapisz').addEventListener('click', () => karty.zapisz());
  $('przycisk-zmiany').addEventListener('click', () => karty.pokazZmiany());
  $('przycisk-kopie').addEventListener('click', () => karty.pokazKopie());
  $('przycisk-zawijanie').addEventListener('click', () => karty.przelaczZawijanie());
  $('przycisk-szukaj').addEventListener('click', () => { cm?.focus(); cm?.execCommand('find'); });
  $('przycisk-zmien').addEventListener('click', wybierz);
  $('przycisk-odswiez').addEventListener('click', async () => {
    if (!drzewo) return;
    ustawStan('Odświeżanie plików…');
    await drzewo.odswiez();
    karty.sprawdzAktywnaNaDysku();
    await notatki.odswiez();
    ustawStan('Odświeżono listę plików.', 'ok');
  });
  $('pokaz-ukryte').addEventListener('change', e => drzewo?.ustawUkryte(e.target.checked));

  // Ctrl+S – zapis (także gdy kursor nie jest w edytorze); zwykłe „Zapisz stronę jako” przeglądarki jest blokowane
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      if (!korzen || document.querySelector('dialog[open]')) return;
      if (widok === 'pliki') karty.zapisz();
      if (widok === 'notatki') notatki.zapisz();
      if (widok === 'mapa') podgladMapy.zapiszPunkt();
      if (widok === 'quizy') zakladki.quizy.zapisz();
      if (widok === 'zadania') zakladki.zadania.zapisz();
    }
  }, true);

  // ostrzeżenie przy zamykaniu karty przeglądarki z niezapisanymi zmianami
  window.addEventListener('beforeunload', e => {
    if (karty.ileBrudnych() || notatki.brudna() || podgladMapy.brudnyPunkt() || zakladki.quizy.brudny() || zakladki.zadania.brudny()) { e.preventDefault(); e.returnValue = ''; }
  });

  // po powrocie do okna (np. z VS Code) – czy otwarty plik nie zmienił się na dysku
  // (w widoku mapy – czy plik roku albo panstwa.json nie zmienił się na dysku)
  window.addEventListener('focus', () => {
    if (!korzen) return;
    if (widok === 'mapa') { notatki.odswiez().then(() => podgladMapy.pokaz()).catch(() => {}); }
    else if (widok === 'notatki') notatki.odswiez();
    else karty.sprawdzAktywnaNaDysku();
  });

  przygotujPanel();
  ustawStanPrawy(null);
}

// ---------- lewy panel ----------
function ustawLicznik(id, n) {
  const el = $(id);
  if (!el) return;
  el.hidden = !n;
  el.textContent = n > 99 ? '99+' : String(n);
}

function przygotujPanel() {
  const nawigacja = $('nawigacja');
  const zwin = zwiniety => {
    nawigacja.classList.toggle('zwinieta', zwiniety);
    $('przycisk-zwin').title = zwiniety ? 'Rozwiń panel' : 'Zwiń panel';
    try { localStorage.setItem(KLUCZ_ZWINIETY, zwiniety ? '1' : ''); } catch { /* brak miejsca */ }
  };
  zwin(localStorage.getItem(KLUCZ_ZWINIETY) === '1');
  $('przycisk-zwin').addEventListener('click', () => {
    zwin(!nawigacja.classList.contains('zwinieta'));
    if (widok === 'pliki') karty.odswiezEdytor();        // edytor i mapa dopasowują się do nowej szerokości
  });

  // Alt+1…Alt+8 – Pliki / Mapa lat / Notatki / Dane / Źródła / Quizy / Import i eksport / Zadania
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !korzen || document.querySelector('dialog[open]')) return;
    const nowy = WIDOKI[+e.key - 1];
    if (nowy) { e.preventDefault(); ustawWidok(nowy); }
  });

  // licznik niezapisanych plików przy „Pliki”
  setInterval(() => { if (karty) ustawLicznik('licznik-pliki', karty.ileBrudnych()); }, 1000);

  // mapy projektu: otwórz ten sam rok i widok co mapa w studiu
  for (const a of document.querySelectorAll('.link-mapy[data-mapa]')) {
    a.addEventListener('click', () => {
      let st = {};
      try { st = JSON.parse(localStorage.getItem('studio:mapa')) ?? {}; } catch { /* brak */ }
      const u = new URL(a.getAttribute('href'), location.href);
      if (a.dataset.mapa !== 'mapa-geograficzna' && Number.isFinite(st.rok)) u.searchParams.set('rok', st.rok);
      if (Array.isArray(st.srodek) && Number.isFinite(st.zoom)) u.searchParams.set('widok', `${(+st.srodek[0]).toFixed(4)},${(+st.srodek[1]).toFixed(4)},${st.zoom}`);
      a.href = u.href.replaceAll('%2C', ',');   // przecinki czytelnie (mapa i tak je rozpozna)
    });
  }
}

async function start() {
  przygotujStudio();

  if (location.protocol === 'file:') {
    ekranBledu('Otwórz studio przez Live Server',
      'Strona jest otwarta bezpośrednio z dysku. W VS Code kliknij prawym przyciskiem <code>studio/index.html</code> → <b>Open with Live Server</b> (adres zacznie się od <code>http://127.0.0.1:5500</code>).');
    return;
  }
  if (!folder.obslugiwane()) {
    ekranBledu('Ta przeglądarka nie umie łączyć się z folderami',
      'Otwórz studio w <b>Google Chrome</b> (albo Microsoft Edge). Firefox i Safari nie mają tej funkcji.');
    return;
  }

  let zapamietany = null;
  try { zapamietany = await folder.wczytajZapamietany(); } catch (e) { console.warn('Brak dostępu do IndexedDB:', e); }

  if (!zapamietany) { ekranPolacz(); return; }
  if (await folder.maDostep(zapamietany).catch(() => false)) await otworz(zapamietany);
  else ekranWznow(zapamietany);
}

start().catch(e => {
  console.error(e);
  ustawStan(`Błąd studia: ${e.message}`, 'blad');
});
