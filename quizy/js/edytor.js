// Prosty edytor quizów i krzyżówek w przeglądarce. Nie ma serwera ani haseł: „Zapisz na GitHub” kopiuje treść do schowka
// i podaje link do właściwego pliku na GitHubie – zapis zatwierdza zalogowany właściciel repozytorium (Commit changes).
import { grajQuiz, grajKrzyzowke, siatkaHtml, esc } from './gra.js';
import { czysteSlowo } from './uklad.js';
import { SLOWA } from './slowa.js';
import { REPO, GALAZ, FOLDER, nazwyPlikow, wczytaj, sprawdzDane } from './dane.js';

const $ = id => document.getElementById(id);
const KLUCZ = 'quizy:edytor-szkic';
const MAKS_LITER = 13;
let d = null;        // edytowany quiz albo krzyżówka
let plik = null;     // nazwa istniejącego pliku na stronie (null = nowy)

const stan = (t, k = '') => { $('stan').className = `stan ${k}`; $('stan').textContent = t; };
function szkic() {
  try { localStorage.setItem(KLUCZ, JSON.stringify({ d, plik })); } catch { /* brak miejsca */ }
  $('instrukcja').hidden = true;
}
const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
const slug = t => t.toLowerCase().replace(/[ąćęłńóśźż]/g, z => PL[z]).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '') || 'bez-tytulu';
const nazwa = () => plik ?? `${d.rodzaj === 'quiz' ? 'quiz' : 'krzyzowka'}-${slug(d.tytul)}.json`;
const pytanie = () => ({ pytanie: '', odpowiedzi: ['', '', '', ''], poprawna: 0, wyjasnienie: '' });
const wolno = () => !d || confirm('Otworzyć coś innego? Obecny szkic zniknie, jeśli nie jest zapisany na GitHub ani pobrany.');

/** Dane do pliku: bez pustych pól, sprawdzone. Rzuca błąd z komunikatem dla użytkownika. */
function gotowe() {
  const tytul = d.tytul.trim(), opis = (d.opis ?? '').trim();
  if (!tytul) throw new Error('Wpisz tytuł.');
  if (d.rodzaj === 'quiz') {
    const pytania = d.pytania.filter(p => p.pytanie.trim() || p.odpowiedzi.some(o => o.trim())).map((p, i) => {
      if (!p.pytanie.trim()) throw new Error(`Pytanie ${i + 1}: wpisz treść.`);
      if (!p.odpowiedzi[p.poprawna]?.trim()) throw new Error(`Pytanie ${i + 1}: poprawna odpowiedź jest pusta.`);
      const o = p.odpowiedzi.map((x, j) => [x.trim(), j]).filter(([x]) => x);
      if (o.length < 2) throw new Error(`Pytanie ${i + 1}: potrzebne są co najmniej 2 odpowiedzi.`);
      const w = { pytanie: p.pytanie.trim(), odpowiedzi: o.map(([x]) => x), poprawna: o.findIndex(([, j]) => j === p.poprawna) };
      if (p.wyjasnienie?.trim()) w.wyjasnienie = p.wyjasnienie.trim();
      return w;
    });
    if (!pytania.length) throw new Error('Dodaj co najmniej jedno pytanie.');
    return sprawdzDane({ rodzaj: 'quiz', tytul, opis, pytania });
  }
  if (!d.wpisy) throw new Error('Najpierw kliknij „Ułóż krzyżówkę”.');
  return sprawdzDane({ rodzaj: 'krzyzowka', tytul, opis, szer: d.szer, wys: d.wys, wpisy: d.wpisy, haslo: d.haslo ?? '', hasloPola: d.hasloPola ?? [] });
}
const tresc = () => JSON.stringify(gotowe(), null, 1) + '\n';

// ---------- formularze ----------
const meta = () => `<label class="pole"><span>Tytuł</span><input data-m="tytul" value="${esc(d.tytul)}"></label>
  <label class="pole"><span>Opis (nieobowiązkowy)</span><input data-m="opis" value="${esc(d.opis ?? '')}"></label>`;
const quizHtml = () => `<h2>${plik ? 'Edycja quizu' : 'Nowy quiz'}</h2>${meta()}
  ${d.pytania.map((p, i) => `<div class="karta" data-i="${i}">
    <div class="rzad" style="margin:0"><h3>Pytanie ${i + 1}</h3><button type="button" data-a="usun" style="margin-left:auto">Usuń pytanie</button></div>
    <label class="pole"><span>Treść</span><input data-p="pytanie" value="${esc(p.pytanie)}"></label>
    <span class="cichy">Odpowiedzi – kółkiem zaznacz poprawną</span>
    ${p.odpowiedzi.map((o, j) => `<div class="wiersz"><input type="radio" name="p${i}" data-dobra="${j}"${j === p.poprawna ? ' checked' : ''} aria-label="Odpowiedź ${j + 1} jest poprawna"><input data-o="${j}" value="${esc(o)}" aria-label="Odpowiedź ${j + 1}"></div>`).join('')}
    <label class="pole"><span>Wyjaśnienie (nieobowiązkowe)</span><input data-p="wyjasnienie" value="${esc(p.wyjasnienie ?? '')}"></label></div>`).join('')}
  <button type="button" data-a="pytanie">+ Pytanie</button>`;
function wynikHtml() {
  const s = new Set(d.wpisy.map(w => w.slowo));
  const nie = d.slowa.map(x => czysteSlowo(x.slowo)).filter(x => x && !s.has(x));
  return `<p>Słów w siatce: ${d.wpisy.length}.${nie.length ? ` Nie zmieściły się: ${esc(nie.join(', '))}. Możesz ułożyć od nowa.` : ''}</p>
    <div class="kr-przewin">${siatkaHtml(d, { druk: true, pokaz: true })}</div>${d.haslo ? `<p>Hasło: <b>${esc(d.haslo)}</b></p>` : ''}`;
}
const krzyzowkaHtml = () => `<h2>${plik ? 'Edycja krzyżówki' : 'Nowa krzyżówka panoramiczna'}</h2>${meta()}
  <label class="pole"><span>Hasło z numerowanych kratek (nieobowiązkowe)</span><input data-m="chceHaslo" value="${esc(d.chceHaslo ?? '')}" placeholder="np. GRUNWALD"></label>
  <h3>Słowa i określenia</h3>
  <p class="cichy">Wpisz co najmniej 10 słów, najlepiej 20–30, bez spacji, do ${MAKS_LITER} liter. Krótkie określenia (do 35 znaków) mieszczą się w kratce.</p>
  ${d.slowa.map((s, i) => `<div class="wiersz slowa" data-i="${i}"><input data-s="slowo" value="${esc(s.slowo)}" placeholder="słowo" aria-label="Słowo ${i + 1}"><input data-s="opis" value="${esc(s.opis)}" placeholder="określenie" aria-label="Określenie ${i + 1}"><button type="button" data-a="usun-slowo" aria-label="Usuń słowo ${i + 1}">✕</button></div>`).join('')}
  <div class="rzad"><button type="button" data-a="slowo">+ 5 wierszy</button></div>
  <label class="zazn"><input type="checkbox" data-m="krotkie"${d.krotkie !== false ? ' checked' : ''}>Dołóż krótkie słowa (OKO, LAS, KOT…), żeby siatka była pełniejsza</label>
  <button type="button" class="glowny" data-a="uloz">${d.wpisy ? 'Ułóż od nowa' : 'Ułóż krzyżówkę'}</button>
  <div id="siatka">${d.wpisy ? wynikHtml() : ''}</div>`;
function rysuj() {
  $('zapis').hidden = !d;
  $('pod').innerHTML = '';
  $('ed').innerHTML = !d ? '' : d.rodzaj === 'quiz' ? quizHtml() : krzyzowkaHtml();
}
/** Słowa zmienione po ułożeniu – stara siatka jest nieaktualna. */
function uniewaznij() {
  $('pod').innerHTML = '';
  if (!d.wpisy) return;
  delete d.wpisy; delete d.haslo; delete d.hasloPola;
  if ($('siatka')) $('siatka').innerHTML = '<p>Słowa się zmieniły. Ułóż krzyżówkę od nowa.</p>';
}
/** Plik ze strony → dane do formularza. */
function doEdycji(x) {
  if (x.rodzaj === 'quiz') return { ...x, pytania: x.pytania.map(p => ({ ...p, wyjasnienie: p.wyjasnienie ?? '', odpowiedzi: [...p.odpowiedzi, '', '', ''].slice(0, Math.max(4, p.odpowiedzi.length)) })) };
  const zwykle = w => SLOWA.some(s => s.slowo === w.slowo && s.opis === w.opis);
  return { ...x, chceHaslo: x.haslo ?? '', slowa: x.wpisy.filter(w => !zwykle(w)).map(w => ({ slowo: w.slowo, opis: w.opis })) };
}

const uloz = opcje => new Promise((ok, zle) => {
  const w = new Worker(new URL('./uklad-watek.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { w.terminate(); ok(e.data); };
  w.onerror = e => { w.terminate(); zle(new Error(e.message)); };
  w.postMessage(opcje);
});
async function ulozTeraz(przycisk) {
  const pelne = d.slowa.filter(s => s.slowo.trim() || s.opis.trim());
  const bez = pelne.find(s => !s.opis.trim() || czysteSlowo(s.slowo).length < 2);
  if (bez) { stan(`Uzupełnij słowo i określenie: „${bez.slowo || bez.opis}”.`, 'blad'); return; }
  const dlugie = pelne.find(s => czysteSlowo(s.slowo).length > MAKS_LITER);
  if (dlugie) { stan(`Słowo „${dlugie.slowo}” jest za długie (najwyżej ${MAKS_LITER} liter).`, 'blad'); return; }
  if (pelne.length < 10) { stan(`Wpisz co najmniej 10 słów (teraz: ${pelne.length}).`, 'blad'); return; }
  const co = d, haslo = (d.chceHaslo ?? '').trim();
  przycisk.disabled = true;
  stan('Układam krzyżówkę, to potrwa około 10 sekund…');
  const w = await uloz({ slowa: pelne, dodatkowe: d.krotkie !== false ? SLOWA : [], haslo, czas: 10000 }).catch(e => { console.error(e); return null; });
  if (d !== co) return;                                  // w tym czasie otwarto co innego
  if (!w) { stan('Nie udało się ułożyć. Dodaj więcej słów i spróbuj jeszcze raz.', 'blad'); przycisk.disabled = false; return; }
  Object.assign(d, w);
  rysuj();
  if (haslo && !w.haslo) stan('Ułożone, ale zabrakło liter do hasła. Ułóż od nowa albo zmień hasło.', 'blad'); else stan('Krzyżówka ułożona.', 'ok');
  szkic();
}

$('ed').addEventListener('input', e => {
  const t = e.target, x = t.dataset, i = +t.closest('[data-i]')?.dataset.i;
  if (x.m) { d[x.m] = t.type === 'checkbox' ? t.checked : t.value; if (x.m === 'chceHaslo') uniewaznij(); }
  else if (x.p) d.pytania[i][x.p] = t.value;
  else if (x.o) d.pytania[i].odpowiedzi[+x.o] = t.value;
  else if (x.dobra) d.pytania[i].poprawna = +x.dobra;
  else if (x.s) { d.slowa[i][x.s] = t.value; uniewaznij(); }
  stan('');
  szkic();
});
$('ed').addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, i = +b.closest('[data-i]')?.dataset.i;
  if (a === 'uloz') { ulozTeraz(b); return; }
  if (a === 'pytanie') d.pytania.push(pytanie());
  if (a === 'usun') d.pytania.splice(i, 1);
  if (a === 'slowo') for (let n = 0; n < 5; n++) d.slowa.push({ slowo: '', opis: '' });
  if (a === 'usun-slowo') { d.slowa.splice(i, 1); uniewaznij(); }
  rysuj();
  if (a === 'pytanie') [...$('ed').querySelectorAll('[data-p="pytanie"]')].at(-1).focus();
  szkic();
});

// ---------- otwieranie ----------
function otworz(x, p) { d = x; plik = p; rysuj(); stan(''); szkic(); }
$('nowy-quiz').onclick = () => { if (wolno()) otworz({ rodzaj: 'quiz', tytul: '', opis: '', pytania: [pytanie()] }, null); };
$('nowa-krz').onclick = () => { if (wolno()) otworz({ rodzaj: 'krzyzowka', tytul: '', opis: '', slowa: Array.from({ length: 10 }, () => ({ slowo: '', opis: '' })) }, null); };
$('otworz').onchange = async e => {
  const p = e.target.value;
  e.target.value = '';
  if (!p || !wolno()) return;
  try { otworz(doEdycji(await wczytaj(p)), p); } catch (x) { stan(`Nie otwarto: ${x.message}.`, 'blad'); }
};
$('z-komputera').onclick = () => $('plik').click();
$('plik').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || !wolno()) return;
  try { otworz(doEdycji(sprawdzDane(JSON.parse(await f.text()))), null); } catch (x) { stan(`To nie jest plik quizu ani krzyżówki (${x.message}).`, 'blad'); }
};

// ---------- podgląd i zapis ----------
$('podglad').onclick = () => {
  try {
    const x = gotowe();
    $('pod').innerHTML = '<h2>Podgląd</h2><div></div>';
    (x.rodzaj === 'quiz' ? grajQuiz : grajKrzyzowke)($('pod').lastElementChild, x);
    $('pod').scrollIntoView({ block: 'start' });
    stan('');
  } catch (e) { stan(e.message, 'blad'); }
};
$('pobierz').onclick = () => {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tresc()], { type: 'application/json' }));
    a.download = nazwa();
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    stan('Plik jest w folderze Pobrane.', 'ok');
  } catch (e) { stan(e.message, 'blad'); }
};
$('github').onclick = async () => {
  let t;
  try { t = tresc(); } catch (e) { stan(e.message, 'blad'); return; }
  const n = nazwa();
  let skopiowane = true;
  try { await navigator.clipboard.writeText(t); } catch { skopiowane = false; }
  if (!plik && (await nazwyPlikow({ zGithuba: true })).includes(n)) { stan(`Na stronie jest już plik ${n}. Zmień tytuł, żeby go nie nadpisać.`, 'blad'); return; }
  const adres = plik ? `https://github.com/${REPO}/edit/${GALAZ}/${FOLDER}/${n}` : `https://github.com/${REPO}/new/${GALAZ}/${FOLDER}?filename=${encodeURIComponent(n)}`;
  const i = $('instrukcja');
  i.hidden = false;
  i.innerHTML = `<h3>Jeszcze trzy kroki na GitHubie</h3>
    ${skopiowane ? '<p>Treść jest już skopiowana do schowka.</p>' : '<p>Przeglądarka nie pozwoliła skopiować treści. Zaznacz ją i skopiuj stąd:</p><textarea rows="6" readonly aria-label="Treść pliku"></textarea>'}
    <ol class="kroki"><li><a href="${esc(adres)}" target="_blank" rel="noopener">Otwórz plik na GitHubie</a> i zaloguj się, jeśli trzeba.</li>
      <li>Kliknij w duże pole tekstowe${plik ? ', zaznacz wszystko (Ctrl+A)' : ''} i wklej (Ctrl+V).</li>
      <li>Kliknij zielony przycisk <b>Commit changes…</b> i jeszcze raz <b>Commit changes</b>.</li></ol>
    <p class="cichy">Po 1–2 minutach pojawi się w „Quizach i krzyżówkach”. Plik: ${esc(n)}</p>`;
  if (!skopiowane) i.querySelector('textarea').value = t;
  i.scrollIntoView({ block: 'nearest' });
  stan('');
};

try {
  const s = JSON.parse(localStorage.getItem(KLUCZ));
  if (s?.d) { d = s.d; plik = s.plik ?? null; rysuj(); stan('Otwarto ostatni szkic z tej przeglądarki.'); }
} catch { d = null; }
for (const p of await nazwyPlikow()) $('otworz').append(new Option(p.replace(/\.json$/, '').replace('krzyzowka-', 'krzyżówka: ').replace('quiz-', 'quiz: ').replace(/-/g, ' '), p));
