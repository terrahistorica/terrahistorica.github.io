// Studio – pola formularza kroniki dla nowszych rodzajów plansz i kroków (etapy 18 i 20): wykres, pytanie, quiz, gry.
// Edytor (kronika-edytor.js) woła pola…() przy rysowaniu formularza, a …ZPola() po zmianie pola.
import { esc } from './pomocnicze.js';
import { ik } from './kronika-ikony.js';
import { zeSciezki } from '../../wspolne/kronika/kronika-jezyk.js';
import { RODZAJE_WYKRESU, DANE_WYKRESU, KOLORY_WYKRESU } from '../../wspolne/kronika/kronika-wykres.js';

const kolor = (w, i) => esc(/^#[0-9a-f]{6}$/i.test(w ?? '') ? w : KOLORY_WYKRESU[i % KOLORY_WYKRESU.length]);
const wiersze = t => t.split('\n').map(x => x.trim()).filter(Boolean);

// ---------- wykres (plansza „wykres”) ----------
export function polaWykresu(k, { front = null } = {}) {
  const w = k.wykres ?? {}, linia = (w.rodzaj ?? 'linia') === 'linia';
  const p = (nazwa, etykieta, ph = '') => `<label>${etykieta} <input data-k="wykres" data-pole="${nazwa}" value="${esc(w[nazwa] ?? '')}" placeholder="${esc(ph)}"></label>`;
  const grupa = linia ? 'serie' : 'strony', lista = Array.isArray(w[grupa]) && w[grupa].length ? w[grupa] : [{}];
  const strona = (s, i) => `<div class="pk-wiersz"><label>${linia ? 'Linia' : 'Strona'} ${i + 1} <input data-k="wykres" data-lista="${i}" data-pole="nazwa" value="${esc(s?.nazwa ?? '')}" placeholder="${i ? 'np. ZSRR' : 'np. Niemcy'}"></label>
      <label class="ke-kolor">Kolor <input type="color" data-k="wykres" data-lista="${i}" data-pole="kolor" value="${kolor(s?.kolor, i)}"></label>
      ${lista.length > 1 ? `<button type="button" class="ke-usun-wiersz" data-akcja="wykresUsun" data-n="${i}" title="Usuń">✕</button>` : ''}</div>`;
  return `<label>Rodzaj wykresu <select data-k="wykres" data-pole="rodzaj">${RODZAJE_WYKRESU.map(r => `<option value="${r.id}"${(w.rodzaj ?? 'linia') === r.id ? ' selected' : ''}>${esc(r.nazwa)}</option>`).join('')}</select></label>
    ${linia ? `<label>Dane <select data-k="wykres" data-pole="dane"><option value="">wpisane ręcznie</option>${DANE_WYKRESU.map(d => `<option value="${d.id}"${w.dane === d.id ? ' selected' : ''}${front ? '' : ' disabled'}>${esc(d.nazwa)}</option>`).join('')}</select></label>` : ''}
    <div class="pk-wiersz">${p('jednostka', 'Jednostka', linia ? 'np. tys.' : 'np. % albo tys. ton')}${w.dane ? p('do', 'Do dnia', 'np. 31 grudnia 1941') : ''}</div>
    ${w.dane ? '' : `<fieldset><legend>${linia ? 'Linie' : 'Strony'}</legend>${lista.map((s, i) => strona(s, i) + (linia ? `<label>Punkty (jeden wiersz = data | wartość) <textarea rows="5" data-k="wykres" data-lista="${i}" data-pole="punkty" placeholder="3 lipca 1941 | 54">${esc((s?.punkty ?? []).join('\n'))}</textarea></label>` : '')).join('')}
      <button type="button" class="przycisk" data-akcja="wykresDodaj">${ik('plus')}${linia ? 'Linia' : 'Strona'}</button></fieldset>
      ${linia ? '<p class="wyciszony">Wpisuj tylko daty i liczby ze źródeł – resztę łączy linia. Niepewną liczbę podaj jako przedział, np. 247–285.</p>'
        : `<label>Wiersze (nazwa | wartość${lista.length > 1 ? ' 1 | wartość 2…' : ''}) <textarea rows="5" data-k="wykres" data-pole="wiersze" placeholder="Węgiel | 63">${esc((w.wiersze ?? []).join('\n'))}</textarea></label>
      ${w.rodzaj === 'poziome' && lista.length > 1 ? `<label class="ke-check"><input type="checkbox" data-k="wykres" data-pole="udzialy"${w.udzialy ? ' checked' : ''}> strony razem dają 100% (jeden pasek podzielony)</label>` : ''}`}`}
    ${p('uwaga', 'Uwaga drobnym drukiem', 'np. dane przybliżone')}`;
}
/** Zmiana pola wykresu; zwraca true, gdy trzeba narysować formularz od nowa. */
export function wykresZPola(k, el) {
  const w = (k.wykres ??= { rodzaj: 'linia' }), p = el.dataset.pole, grupa = (w.rodzaj ?? 'linia') === 'linia' ? 'serie' : 'strony';
  if (el.dataset.lista != null) {
    const l = (w[grupa] ??= []);
    while (l.length <= +el.dataset.lista) l.push({});
    const s = l[+el.dataset.lista], v = p === 'punkty' ? wiersze(el.value) : el.value.trim();
    if (v.length) s[p] = v; else delete s[p];
    return false;
  }
  if (p === 'udzialy') { if (el.checked) w.udzialy = true; else delete w.udzialy; return true; }
  const v = p === 'wiersze' ? wiersze(el.value) : el.value.trim();
  if (v.length) w[p] = v; else delete w[p];
  if (p === 'dane' && w.dane) { delete w.serie; w.jednostka = DANE_WYKRESU.find(d => d.id === w.dane)?.jednostka; }
  return p === 'rodzaj' || p === 'dane';
}
export function akcjaWykresu(k, akcja, n) {
  const w = (k.wykres ??= { rodzaj: 'linia' }), l = (w[(w.rodzaj ?? 'linia') === 'linia' ? 'serie' : 'strony'] ??= [{}]);
  if (akcja === 'wykresDodaj') l.push({}); else l.splice(n, 1);
}

// ---------- etap 20: pytanie, quiz, gra na mapie, układanie, komentarz ----------
const pn = (k, p, opis, { wiersze = 0, ph = '', n = null } = {}) => {
  const v = esc(n == null ? k[p] ?? '' : k[p]?.[n] ?? ''), a = `data-k="nauka" data-pole="${p}"${n == null ? '' : ` data-n="${n}"`} placeholder="${esc(ph)}"`;
  return `<label>${opis} ${wiersze ? `<textarea ${a} rows="${wiersze}">${v}</textarea>` : `<input ${a} value="${v}">`}</label>`;
};
/** Nowy krok danego typu (widok – to, co teraz widać na mapie). */
export function nowyKrokNauki(typ, widok) {
  const [a, b] = widok?.srodek ?? [52, 20];
  return {
    pytanie: { typ, pytanie: '', odpowiedzi: ['', '', ''], poprawna: 0, wyjasnienie: '' },
    quiz: { typ, quiz: '' },
    gra: { typ, tytul: 'Gra na mapie', polecenie: 'Przeciągnij nazwy na właściwe miejsca.', ...widok, elementy: [{ nazwa: '', gdzie: [a, b - 1] }, { nazwa: '', gdzie: [a, b + 1] }] },
    kolejnosc: { typ, tytul: 'Co było pierwsze?', polecenie: 'Ułóż wydarzenia od najwcześniejszego.', wydarzenia: [] },
    komentarz: { typ, autor: '', funkcja: '', tekst: '', zrodlo: '' }
  }[typ];
}
export function polaNauki(k, { quizy = [] } = {}) {
  if (k.typ === 'pytanie') {
    const o = [...(k.odpowiedzi ?? [])];
    while (o.length < 4) o.push('');
    return `${pn(k, 'pytanie', 'Pytanie', { wiersze: 2, ph: 'np. Dokąd cofa się Armia „Poznań”?' })}
      <fieldset class="ke-odpowiedzi"><legend>Odpowiedzi <span class="wyciszony">(kropka = poprawna, puste się nie pokazują)</span></legend>
      ${o.map((x, n) => `<div class="pk-wiersz ke-odp"><input type="radio" name="ke-poprawna" data-k="nauka" data-pole="poprawna" data-n="${n}"${+k.poprawna === n ? ' checked' : ''} aria-label="Poprawna odpowiedź ${n + 1}"><input data-k="nauka" data-pole="odpowiedzi" data-n="${n}" value="${esc(x)}" placeholder="odpowiedź ${n + 1}" aria-label="Odpowiedź ${n + 1}"></div>`).join('')}</fieldset>
      ${pn(k, 'wyjasnienie', 'Wyjaśnienie po odpowiedzi', { wiersze: 2, ph: 'jedno–dwa zdania' })}${pn(k, 'zrodlo', 'Źródło (nieobowiązkowe)')}
      <p class="wyciszony">Kronika zatrzymuje się i czeka na odpowiedź. Widz może wyłączyć pytania w ustawieniach.</p>`;
  }
  if (k.typ === 'quiz') return `<label>Quiz z zakładki Quizy <select data-k="nauka" data-pole="quiz"><option value="">— wybierz quiz —</option>
      ${quizy.map(q => `<option value="${esc(q.nazwa)}"${q.nazwa === k.quiz ? ' selected' : ''}>${esc(q.tytul)}</option>`).join('')}
      ${k.quiz && !quizy.some(q => q.nazwa === k.quiz) ? `<option selected value="${esc(k.quiz)}">${esc(k.quiz)}</option>` : ''}</select></label>
      <label>Numery pytań <input data-k="nauka" data-pole="numery" value="${esc((k.numery ?? []).join(', '))}" placeholder="wszystkie – albo np. 1, 2, 5"></label>
      ${pn(k, 'tytul', 'Tytuł', { ph: 'jak w quizie' })}<p class="wyciszony">Pytania poprawisz na stronie „Quizy”. Wynik widza zostaje w jego przeglądarce.</p>`;
  if (k.typ === 'gra') return `${pn(k, 'tytul', 'Tytuł')}${pn(k, 'polecenie', 'Polecenie', { wiersze: 2 })}
      ${(k.elementy ?? []).map((e, n) => `<div class="pk-wiersz ke-element"><b>${n + 1}</b><input data-k="nauka" data-pole="elementy" data-n="${n}" value="${esc(e?.nazwa ?? '')}" placeholder="np. Armia „Łódź”" aria-label="Nazwa ${n + 1}"><button type="button" class="ke-usun-wiersz" data-akcja="graUsun" data-n="${n}" title="Usuń nazwę" aria-label="Usuń nazwę">✕</button></div>`).join('')}
      <div class="ke-przyciski"><button type="button" class="przycisk" data-akcja="graDodaj">${ik('plus')}Nazwa</button><button type="button" class="przycisk" data-akcja="graKadr">${ik('aparat')}Ustaw to, co teraz widać na mapie</button></div>
      <p class="wyciszony">Numery na mapie to miejsca nazw – przeciągnij je myszką. Kadr: ${(+k.srodek?.[0]).toFixed(1)}, ${(+k.srodek?.[1]).toFixed(1)}, przybliżenie ${k.zoom}.</p>
      ${pn(k, 'wyjasnienie', 'Wyjaśnienie po grze', { wiersze: 2 })}`;
  if (k.typ === 'kolejnosc') return `${pn(k, 'tytul', 'Tytuł')}${pn(k, 'polecenie', 'Polecenie', { wiersze: 2 })}
      <label>Wydarzenia we właściwej kolejności <textarea data-k="nauka" data-pole="wydarzenia" rows="6" placeholder="1 września | Atak na Westerplatte&#10;17 września | Atak ZSRR">${esc((k.wydarzenia ?? []).join('\n'))}</textarea></label>
      <p class="wyciszony">Jeden wiersz = data | wydarzenie. Kronika sama je miesza; daty widać dopiero po sprawdzeniu.</p>${pn(k, 'wyjasnienie', 'Wyjaśnienie po grze', { wiersze: 2 })}`;
  return `${pn(k, 'autor', 'Historyk', { ph: 'imię i nazwisko' })}${pn(k, 'funkcja', 'Kim jest', { ph: 'np. historyk, IPN' })}
      ${pn(k, 'tekst', 'Wypowiedź', { wiersze: 5, ph: 'dokładny cytat albo streszczenie tezy' })}${pn(k, 'zrodlo', 'Źródło (tytuł, rok, strona)', { wiersze: 2 })}`;
}
/** Zmiana pola nauki; true = formularz trzeba narysować od nowa. */
export function naukaZPola(k, el) {
  const p = el.dataset.pole, n = el.dataset.n == null ? null : +el.dataset.n, v = el.value;
  if (p === 'poprawna') { k.poprawna = n; return false; }
  if (p === 'odpowiedzi') { k.odpowiedzi ??= []; while (k.odpowiedzi.length <= n) k.odpowiedzi.push(''); k.odpowiedzi[n] = v; while (k.odpowiedzi.length > 2 && !k.odpowiedzi.at(-1)) k.odpowiedzi.pop(); return false; }
  if (p === 'elementy') { if (k.elementy?.[n]) k.elementy[n].nazwa = v; return false; }
  if (p === 'numery') { const l = v.split(/[\s,;]+/).map(Number).filter(x => Number.isInteger(x) && x > 0); if (l.length) k.numery = l; else delete k.numery; return false; }
  if (p === 'wydarzenia') { k.wydarzenia = v.split('\n').map(x => x.trim()).filter(Boolean); return false; }
  if (v.trim() || ['pytanie', 'autor', 'tekst'].includes(p)) k[p] = v; else delete k[p];
  return p === 'quiz';
}
export function akcjaNauki(k, akcja, n, widok) {
  if (akcja === 'graDodaj') { (k.elementy ??= []).push({ nazwa: '', gdzie: [...widok.srodek] }); return true; }
  if (akcja === 'graUsun') { k.elementy.splice(n, 1); return true; }
  if (akcja === 'graKadr') { Object.assign(k, widok); return true; }
  return false;
}
/** Wiersz na liście kroków: { tytul, dol, blad }. */
export function opisNauki(k) {
  if (k.typ === 'pytanie') { const n = (k.odpowiedzi ?? []).filter(Boolean).length; return { tytul: k.pytanie || 'Pytanie do widza', dol: `odpowiedzi: ${n}`, blad: !k.pytanie || n < 2 }; }
  if (k.typ === 'quiz') return { tytul: k.tytul || 'Quiz', dol: k.quiz ? `${k.quiz}${k.numery?.length ? ` · pytania: ${k.numery.join(', ')}` : ''}` : k.pytania?.length ? `pytania: ${k.pytania.length}` : '⚠ wybierz quiz', blad: !k.quiz && !k.pytania?.length };
  if (k.typ === 'gra') { const zle = (k.elementy ?? []).filter(e => !e?.nazwa).length; return { tytul: k.tytul || 'Gra na mapie', dol: `nazwy: ${k.elementy?.length ?? 0}${zle ? ' · ⚠ są puste' : ''}`, blad: zle > 0 }; }
  if (k.typ === 'kolejnosc') return { tytul: k.tytul || 'Układanie wydarzeń', dol: `wydarzenia: ${k.wydarzenia?.length ?? 0}`, blad: (k.wydarzenia?.length ?? 0) < 3 };
  return { tytul: k.autor ? `Komentarz: ${k.autor}` : 'Komentarz historyka', dol: [k.tekst || '⚠ wpisz tekst', k.zrodlo ? '' : '⚠ bez źródła'].filter(Boolean).join(' · '), blad: !k.tekst || !k.autor };
}

// ---------- etap 21: angielskie napisy kroku ----------
export function polaAngielskie(lista, en) {
  const ile = lista.filter(x => zeSciezki(en, x.gdzie)).length;
  return `<p class="wyciszony">${lista.length ? `Przetłumaczono ${ile} z ${lista.length}. Puste pole = zostaje polski tekst, daty zmieniają się same.` : 'Najpierw wpisz polski tekst.'}</p>${lista.map(x => `<label><span class="wyciszony">${esc(x.tekst)}</span><textarea data-k="en" data-gdzie="${esc(x.gdzie)}" rows="${x.tekst.length > 60 ? 3 : 1}">${esc(zeSciezki(en, x.gdzie) ?? '')}</textarea></label>`).join('')}`;
}
