// Zakładka „Quizy” (etap 9c): edytor quizów z pytaniami jednokrotnego wyboru.
//
// Każdy quiz to osobny plik studio/quizy/<nazwa>.json:
//   { "tytul": "…", "opis": "…", "utworzono": "RRRR-MM-DD GG:MM", "zmieniono": "…",
//     "pytania": [ { "pytanie": "…", "odpowiedzi": ["…", "…"], "poprawna": 0, "wyjasnienie": "…", "rok": 1942, "obiekt": "id" } ] }
// "poprawna" to numer poprawnej odpowiedzi (od 0). "rok" i "obiekt" są nieobowiązkowe (skąd pytanie pochodzi).
// „🎲 Pytania z danych” tworzy pytania z wydarzeń wybranego roku (nazwa → rok / państwo / miejsce).
// „▶ Zagraj” – sprawdzenie quizu w studiu (kolejność odpowiedzi losowana).

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { teraz } from './notatki-pliki.js';
import { bezOgonkow } from './punkty-dane.js';
import {
  czytajJsonZ, plikiFolderu, zapiszJsonZKopia, usunZKopia, wczytajIndeks, lataIndeksu, obiektyRokuZ, opcjeLat, rokStartowy, odmiana
} from './pliki-studia.js';

export const FOLDER_QUIZOW = 'studio/quizy';
const MAX_ODPOWIEDZI = 6;

const losowo = lista => { const a = [...lista]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pustePytanie = () => ({ pytanie: '', odpowiedzi: ['', '', '', ''], poprawna: 0, wyjasnienie: '' });

/** Pytania z obiektów roku. rodzaj: 'rok' | 'panstwo' | 'miejsce'. Zwraca listę pytań (może być krótsza niż ile). */
export function pytaniaZDanych(obiekty, rok, rodzaj, ile, lata = []) {
  const zdarzenia = obiekty.filter(o => o.typ === 'znacznik' && o.nazwa && (o.rok ?? rok) === rok);
  const wszystkiePanstwa = [...new Set(obiekty.flatMap(o => o.panstwa ?? []))];
  const wszystkieMiejsca = [...new Set(zdarzenia.map(o => o.miejsceRegion).filter(Boolean))];
  const wynik = [];
  for (const o of losowo(zdarzenia)) {
    if (wynik.length >= ile) break;
    let pytanie, dobra, zle;
    if (rodzaj === 'rok') {
      pytanie = `W którym roku: ${o.nazwa}?`;
      dobra = String(rok);
      const bliskie = lata.length ? lata.filter(r => r !== rok && Math.abs(r - rok) <= 8) : [];
      const kandydaci = bliskie.length >= 3 ? bliskie : [-3, -2, -1, 1, 2, 3].map(d => rok + d);
      zle = losowo(kandydaci).slice(0, 3).map(String);
    } else if (rodzaj === 'panstwo') {
      if (!o.panstwa?.length || o.panstwa.length > 2) continue;
      pytanie = `Którego państwa dotyczyło: ${o.nazwa} (${rok})?`;
      dobra = o.panstwa[0];
      zle = losowo(wszystkiePanstwa.filter(p => !o.panstwa.includes(p))).slice(0, 3);
    } else {
      if (!o.miejsceRegion) continue;
      pytanie = `Gdzie miało miejsce: ${o.nazwa} (${rok})?`;
      dobra = o.miejsceRegion;
      zle = losowo(wszystkieMiejsca.filter(m => m !== o.miejsceRegion)).slice(0, 3);
    }
    if (zle.length < 2) continue;
    const odpowiedzi = losowo([dobra, ...zle]);
    const opis = String(o.opis ?? '').trim();
    wynik.push({
      pytanie, odpowiedzi, poprawna: odpowiedzi.indexOf(dobra),
      wyjasnienie: opis.length > 400 ? opis.slice(0, 397).replace(/\s+\S*$/, '') + '…' : opis,
      rok, obiekt: o.id
    });
  }
  return wynik;
}

export function utworzZakladkeQuizy({ el, ctx }) {
  let lista = [];             // [{ nazwa, tytul, ile }]
  let otwarty = null;         // nazwa pliku otwartego quizu (null = nowy, niezapisany)
  let quiz = null;            // edytowany quiz
  let migawka = '';           // stan po ostatnim zapisie (do wykrywania zmian)
  let wczytano = false;

  el.innerHTML = `
    <header class="zk-pasek">
      <h2>Quizy</h2>
      <span class="wyciszony zk-maly">pliki w <code>${FOLDER_QUIZOW}</code></span>
      <span class="zk-odstep"></span>
      <button type="button" class="przycisk maly glowny" id="qz-nowy">+ Nowy quiz</button>
    </header>
    <div class="zk-dwie-kolumny">
      <aside class="zk-boczny" id="qz-lista"></aside>
      <section class="zk-podglad" id="qz-edytor"></section>
    </div>`;
  const $ = s => el.querySelector(s);
  const odcisk = () => JSON.stringify(quiz);
  const brudny = () => !!quiz && odcisk() !== migawka;

  // ---------- lista quizów ----------
  async function wczytajListe() {
    const pliki = await plikiFolderu(ctx.korzen(), FOLDER_QUIZOW, n => /\.json$/i.test(n));
    lista = [];
    for (const p of pliki) {
      try {
        const d = JSON.parse(await (await p.uchwyt.getFile()).text());
        lista.push({ nazwa: p.nazwa, tytul: d.tytul || p.nazwa, ile: Array.isArray(d.pytania) ? d.pytania.length : 0 });
      } catch {
        lista.push({ nazwa: p.nazwa, tytul: p.nazwa, ile: 0, uszkodzony: true });
      }
    }
    rysujListe();
  }
  function rysujListe() {
    $('#qz-lista').innerHTML = (lista.length
      ? lista.map(q => `<button type="button" class="zk-pozycja${q.nazwa === otwarty ? ' aktywna' : ''}" data-plik="${esc(q.nazwa)}">
          <span class="zk-pozycja-tytul">❓ ${esc(q.tytul)}${q.nazwa === otwarty && brudny() ? ' <span class="zk-brudny">●</span>' : ''}</span>
          <span class="zk-pozycja-opis">${q.uszkodzony ? '⚠ plik uszkodzony – otwórz w „Pliki”' : odmiana(q.ile, ['pytanie', 'pytania', 'pytań'])} · ${esc(q.nazwa)}</span></button>`).join('')
      : quiz ? '' : '<div class="zk-pusto">Nie ma jeszcze quizów. Kliknij <b>„+ Nowy quiz”</b>.</div>') +
      (otwarty == null && quiz ? `<button type="button" class="zk-pozycja aktywna"><span class="zk-pozycja-tytul">❓ ${esc(quiz.tytul || 'Nowy quiz')} <span class="zk-brudny">●</span></span><span class="zk-pozycja-opis">jeszcze nie zapisany</span></button>` : '');
  }

  // ---------- edytor ----------
  function pokazPusty() {
    $('#qz-edytor').innerHTML = `<div class="zk-info">
      <p>Wybierz quiz z listy albo kliknij <b>„+ Nowy quiz”</b>.</p>
      <p class="wyciszony">Quiz to lista pytań z kilkoma odpowiedziami (jedna poprawna). Pytania możesz wpisać sam albo
        stworzyć z wydarzeń wybranego roku przyciskiem <b>„🎲 Pytania z danych”</b>, a potem sprawdzić quiz przyciskiem <b>„▶ Zagraj”</b>.
        Każdy quiz to osobny plik <code>${FOLDER_QUIZOW}/&lt;nazwa&gt;.json</code>.</p></div>`;
  }

  function rysujEdytor() {
    if (!quiz) { pokazPusty(); return; }
    $('#qz-edytor').innerHTML = `
      <div class="zk-podglad-glowa">
        <input type="text" class="qz-tytul" id="qz-tytul" placeholder="Tytuł quizu" value="${esc(quiz.tytul ?? '')}" autocomplete="off">
        <span class="zk-odstep"></span>
        <button type="button" class="przycisk maly" data-akcja="graj" title="Sprawdź quiz – pytania po kolei">▶ Zagraj</button>
        <button type="button" class="przycisk maly" data-akcja="usun-quiz">🗑 Usuń</button>
        <button type="button" class="przycisk maly glowny" data-akcja="zapisz" title="Zapisz quiz (Ctrl+S)">💾 Zapisz</button>
      </div>
      <div class="zk-podglad-tresc">
        <textarea id="qz-opis" class="qz-opis" rows="2" placeholder="Opis quizu (nieobowiązkowy), np. dla kogo jest i czego dotyczy">${esc(quiz.opis ?? '')}</textarea>
        <div class="qz-generator">
          <b>🎲 Pytania z danych:</b>
          <select id="qz-gen-rodzaj">
            <option value="rok">„W którym roku…?”</option>
            <option value="panstwo">„Którego państwa dotyczyło…?”</option>
            <option value="miejsce">„Gdzie miało miejsce…?”</option>
          </select>
          z roku <select id="qz-gen-rok"></select>
          <select id="qz-gen-ile"><option>3</option><option selected>5</option><option>10</option></select>
          <button type="button" class="przycisk maly" data-akcja="generuj">Dodaj pytania</button>
        </div>
        <div id="qz-pytania">${quiz.pytania.map(rysujPytanie).join('')}</div>
        <button type="button" class="przycisk maly" data-akcja="dodaj-pytanie">+ Pytanie</button>
        <p class="wyciszony zk-maly">Zaznacz kółkiem poprawną odpowiedź. Puste odpowiedzi są pomijane przy zapisie.</p>
      </div>`;
    wypelnijLataGeneratora();
  }

  function rysujPytanie(p, i) {
    return `<div class="qz-pytanie" data-nr="${i}">
      <div class="qz-pytanie-glowa"><b>Pytanie ${i + 1}</b>${p.rok ? ` <span class="wyciszony zk-maly">rok ${p.rok}</span>` : ''}
        <span class="zk-odstep"></span>
        <button type="button" class="przycisk maly" data-akcja="w-gore" title="Przesuń wyżej"${i === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" class="przycisk maly" data-akcja="w-dol" title="Przesuń niżej"${i === quiz.pytania.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" class="przycisk maly" data-akcja="usun-pytanie" title="Usuń pytanie">🗑</button></div>
      <textarea data-pole="pytanie" rows="2" placeholder="Treść pytania">${esc(p.pytanie)}</textarea>
      <div class="qz-odpowiedzi">${p.odpowiedzi.map((o, j) => `
        <label class="qz-odpowiedz${j === p.poprawna ? ' poprawna' : ''}">
          <input type="radio" name="qz-pop-${i}" data-poprawna="${j}"${j === p.poprawna ? ' checked' : ''} title="Poprawna odpowiedź">
          <input type="text" data-odpowiedz="${j}" value="${esc(o)}" placeholder="Odpowiedź ${String.fromCharCode(65 + j)}" autocomplete="off">
          ${p.odpowiedzi.length > 2 ? `<button type="button" class="qz-usun-odp" data-akcja="usun-odpowiedz" data-j="${j}" title="Usuń odpowiedź">×</button>` : ''}
        </label>`).join('')}
        ${p.odpowiedzi.length < MAX_ODPOWIEDZI ? '<button type="button" class="przycisk maly" data-akcja="dodaj-odpowiedz">+ odpowiedź</button>' : ''}
      </div>
      <input type="text" data-pole="wyjasnienie" value="${esc(p.wyjasnienie ?? '')}" placeholder="Wyjaśnienie po odpowiedzi (nieobowiązkowe)" autocomplete="off">
    </div>`;
  }

  let lataDanych = null;
  async function wypelnijLataGeneratora() {
    const s = $('#qz-gen-rok');
    if (!s) return;
    if (!lataDanych) {
      try { lataDanych = lataIndeksu(await wczytajIndeks(ctx.korzen())); } catch { lataDanych = []; }
    }
    s.innerHTML = opcjeLat(lataDanych, rokStartowy(lataDanych));
  }

  /** Pola formularza → quiz (przy każdej zmianie). */
  el.addEventListener('input', e => {
    if (!quiz) return;
    const t = e.target;
    if (t.id === 'qz-tytul') quiz.tytul = t.value;
    else if (t.id === 'qz-opis') quiz.opis = t.value;
    else {
      const blok = t.closest('.qz-pytanie');
      if (!blok) return;
      const p = quiz.pytania[+blok.dataset.nr];
      if (t.dataset.pole) p[t.dataset.pole] = t.value;
      else if (t.dataset.odpowiedz != null) p.odpowiedzi[+t.dataset.odpowiedz] = t.value;
    }
    rysujListe();
  });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.poprawna == null || !quiz) return;
    const blok = t.closest('.qz-pytanie');
    quiz.pytania[+blok.dataset.nr].poprawna = +t.dataset.poprawna;
    for (const l of blok.querySelectorAll('.qz-odpowiedz')) l.classList.toggle('poprawna', l.contains(t));
    rysujListe();
  });

  function przerysujPytania() {
    $('#qz-pytania').innerHTML = quiz.pytania.map(rysujPytanie).join('');
    rysujListe();
  }

  async function generuj() {
    const r = +$('#qz-gen-rok').value, rodzaj = $('#qz-gen-rodzaj').value, ile = +$('#qz-gen-ile').value;
    try {
      const indeks = await wczytajIndeks(ctx.korzen());
      const { obiekty } = await obiektyRokuZ(ctx.korzen(), indeks, r);
      const nowe = pytaniaZDanych(obiekty, r, rodzaj, ile, lataIndeksu(indeks));
      if (!nowe.length) { ctx.ustawStan(`Z roku ${r} nie da się stworzyć takich pytań (za mało wydarzeń z potrzebnymi danymi).`, 'blad'); return; }
      // puste pytanie na końcu (np. z nowego quizu) – zastąp
      if (quiz.pytania.length === 1 && !quiz.pytania[0].pytanie && quiz.pytania[0].odpowiedzi.every(o => !o)) quiz.pytania = [];
      quiz.pytania.push(...nowe);
      przerysujPytania();
      ctx.ustawStan(`Dodano ${odmiana(nowe.length, ['pytanie', 'pytania', 'pytań'])} z roku ${r}. Sprawdź je i zapisz quiz.`, 'ok');
    } catch (e) {
      ctx.ustawStan(`Nie utworzono pytań: ${e.message}`, 'blad');
    }
  }

  // ---------- zapis, otwieranie, usuwanie ----------
  function nazwaPliku(tytul) {
    const slug = bezOgonkow(tytul || 'quiz').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'quiz';
    const zajete = new Set(lista.map(q => q.nazwa.toLowerCase()));
    let n = `${slug}.json`;
    for (let i = 2; zajete.has(n); i++) n = `${slug}-${i}.json`;
    return n;
  }
  /** Quiz do zapisu: bez pustych odpowiedzi, poprawna przeliczona. */
  function doZapisu() {
    const pytania = quiz.pytania.map(p => {
      const zachowane = p.odpowiedzi.map((o, j) => [o.trim(), j]).filter(([o]) => o);
      const poprawna = Math.max(0, zachowane.findIndex(([, j]) => j === p.poprawna));
      const w = { pytanie: p.pytanie.trim(), odpowiedzi: zachowane.map(([o]) => o), poprawna };
      if (p.wyjasnienie?.trim()) w.wyjasnienie = p.wyjasnienie.trim();
      if (p.rok != null) w.rok = p.rok;
      if (p.obiekt) w.obiekt = p.obiekt;
      return w;
    }).filter(p => p.pytanie || p.odpowiedzi.length);
    return { tytul: quiz.tytul?.trim() || 'Quiz bez tytułu', opis: quiz.opis?.trim() ?? '', utworzono: quiz.utworzono || teraz(), zmieniono: teraz(), pytania };
  }
  async function zapisz() {
    if (!quiz) return false;
    const d = doZapisu();
    const zle = d.pytania.findIndex(p => !p.pytanie || p.odpowiedzi.length < 2);
    if (zle >= 0) { ctx.ustawStan(`Pytanie ${zle + 1}: potrzebna treść i co najmniej 2 odpowiedzi.`, 'blad'); return false; }
    const nazwa = otwarty ?? nazwaPliku(d.tytul);
    try {
      await zapiszJsonZKopia(ctx.korzen(), ctx.kopie, `${FOLDER_QUIZOW}/${nazwa}`, d);
    } catch (e) {
      ctx.ustawStan(`Nie zapisano quizu: ${e.message}`, 'blad');
      return false;
    }
    otwarty = nazwa;
    quiz = { ...d, pytania: d.pytania.map(p => ({ wyjasnienie: '', ...p })) };
    migawka = odcisk();
    await wczytajListe();
    rysujEdytor();
    ctx.ustawStan(`Zapisano quiz „${d.tytul}” (${FOLDER_QUIZOW}/${nazwa}).`, 'ok');
    return true;
  }

  /** Czy można porzucić bieżący quiz (zapytaj o niezapisane zmiany). */
  async function mozeOpuscic() {
    if (!brudny()) return true;
    const w = await zapytaj({
      tytul: 'Niezapisany quiz',
      tresc: `<p>Quiz „${esc(quiz.tytul || 'bez tytułu')}” ma niezapisane zmiany.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Porzuć zmiany', wartosc: 'porzuc', niebezpieczny: true }, { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }]
    });
    if (w === 'zapisz') return zapisz();
    return w === 'porzuc';
  }

  async function otworz(nazwa) {
    if (nazwa === otwarty) return;
    if (!(await mozeOpuscic())) return;
    try {
      const w = await czytajJsonZ(ctx.korzen(), `${FOLDER_QUIZOW}/${nazwa}`);
      const d = w?.dane ?? {};
      quiz = {
        tytul: d.tytul ?? '', opis: d.opis ?? '', utworzono: d.utworzono ?? '', zmieniono: d.zmieniono ?? '',
        pytania: (Array.isArray(d.pytania) ? d.pytania : []).map(p => ({
          ...p, pytanie: String(p.pytanie ?? ''), wyjasnienie: String(p.wyjasnienie ?? ''),
          odpowiedzi: (Array.isArray(p.odpowiedzi) ? p.odpowiedzi : []).map(String), poprawna: Number.isInteger(p.poprawna) ? p.poprawna : 0
        }))
      };
      otwarty = nazwa;
      migawka = odcisk();
      rysujListe();
      rysujEdytor();
    } catch (e) {
      ctx.ustawStan(`Nie otwarto quizu ${nazwa}: ${e.message}. Popraw plik w zakładce „Pliki”.`, 'blad');
    }
  }

  async function nowy() {
    if (!(await mozeOpuscic())) return;
    otwarty = null;
    quiz = { tytul: '', opis: '', utworzono: '', zmieniono: '', pytania: [pustePytanie()] };
    migawka = '';
    rysujListe();
    rysujEdytor();
    $('#qz-tytul')?.focus();
  }

  async function usunQuiz() {
    if (otwarty == null) { quiz = null; migawka = ''; rysujListe(); pokazPusty(); return; }
    const w = await zapytaj({
      tytul: 'Usunąć quiz?',
      tresc: `<p>Quiz „${esc(quiz.tytul)}” (<code>${esc(otwarty)}</code>) zostanie usunięty.</p><p class="wyciszony">Kopia zapasowa trafi do <code>studio/_kopie</code>.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '🗑 Usuń', wartosc: 'tak', niebezpieczny: true }]
    });
    if (w !== 'tak') return;
    try {
      await usunZKopia(ctx.korzen(), ctx.kopie, `${FOLDER_QUIZOW}/${otwarty}`);
      ctx.ustawStan(`Usunięto quiz „${quiz.tytul}”.`, 'ok');
      otwarty = null; quiz = null; migawka = '';
      await wczytajListe();
      pokazPusty();
    } catch (e) { ctx.ustawStan(`Nie usunięto quizu: ${e.message}`, 'blad'); }
  }

  // ---------- gra ----------
  function graj() {
    const pytania = doZapisu().pytania.filter(p => p.pytanie && p.odpowiedzi.length >= 2);
    if (!pytania.length) { ctx.ustawStan('Quiz nie ma jeszcze pytań z odpowiedziami.', 'blad'); return; }
    let nr = 0, punkty = 0;
    const okno = document.createElement('div');
    okno.className = 'qz-gra';
    $('#qz-edytor').append(okno);
    const koniec = () => okno.remove();
    function pokazPytanie() {
      const p = pytania[nr];
      const kolejnosc = losowo(p.odpowiedzi.map((o, j) => j));
      okno.innerHTML = `<div class="qz-gra-karta">
        <div class="qz-gra-glowa"><span>Pytanie ${nr + 1} z ${pytania.length}</span><span>Punkty: ${punkty}</span>
          <button type="button" class="przycisk maly" data-gra="zamknij">✕ Zakończ</button></div>
        <h3>${esc(p.pytanie)}</h3>
        <div class="qz-gra-odpowiedzi">${kolejnosc.map(j => `<button type="button" class="qz-gra-odp" data-j="${j}">${esc(p.odpowiedzi[j])}</button>`).join('')}</div>
        <div class="qz-gra-wynik" hidden></div></div>`;
    }
    okno.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-gra="zamknij"]')) { koniec(); return; }
      if (t.closest('[data-gra="dalej"]')) {
        nr++;
        if (nr < pytania.length) { pokazPytanie(); return; }
        const proc = Math.round(100 * punkty / pytania.length);
        okno.innerHTML = `<div class="qz-gra-karta qz-gra-koniec"><h3>Koniec quizu!</h3>
          <p class="qz-gra-punkty">${punkty} / ${pytania.length} <span class="wyciszony">(${proc}%)</span></p>
          <p>${proc === 100 ? '🏆 Bezbłędnie!' : proc >= 70 ? '👏 Bardzo dobrze!' : proc >= 40 ? '🙂 Nieźle – spróbuj jeszcze raz.' : '📚 Warto powtórzyć materiał.'}</p>
          <div class="qz-gra-przyciski"><button type="button" class="przycisk" data-gra="znowu">↻ Jeszcze raz</button>
          <button type="button" class="przycisk glowny" data-gra="zamknij">Wróć do edycji</button></div></div>`;
        return;
      }
      if (t.closest('[data-gra="znowu"]')) { nr = 0; punkty = 0; pokazPytanie(); return; }
      const odp = t.closest('.qz-gra-odp');
      if (!odp || okno.querySelector('.qz-gra-odp[disabled]')) return;
      const p = pytania[nr];
      const dobrze = +odp.dataset.j === p.poprawna;
      if (dobrze) punkty++;
      for (const b of okno.querySelectorAll('.qz-gra-odp')) {
        b.disabled = true;
        if (+b.dataset.j === p.poprawna) b.classList.add('dobra');
        else if (b === odp) b.classList.add('zla');
      }
      const w = okno.querySelector('.qz-gra-wynik');
      w.hidden = false;
      w.innerHTML = `<b class="${dobrze ? 'zk-liczba-ok' : 'zk-liczba-blad'}">${dobrze ? '✔ Dobrze!' : `✘ Źle – poprawna: ${esc(p.odpowiedzi[p.poprawna])}`}</b>
        ${p.wyjasnienie ? `<p>${esc(p.wyjasnienie)}</p>` : ''}
        <button type="button" class="przycisk glowny maly" data-gra="dalej">${nr + 1 < pytania.length ? 'Dalej →' : 'Wynik →'}</button>`;
      w.querySelector('[data-gra="dalej"]').focus();
    });
    pokazPytanie();
  }

  // ---------- zdarzenia ----------
  $('#qz-nowy').addEventListener('click', nowy);
  el.addEventListener('click', e => {
    const poz = e.target.closest('.zk-pozycja[data-plik]');
    if (poz) { otworz(poz.dataset.plik); return; }
    const b = e.target.closest('[data-akcja]');
    if (!b || !quiz) return;
    const blok = b.closest('.qz-pytanie');
    const i = blok ? +blok.dataset.nr : -1;
    const p = quiz.pytania[i];
    switch (b.dataset.akcja) {
      case 'zapisz': zapisz(); break;
      case 'graj': graj(); break;
      case 'usun-quiz': usunQuiz(); break;
      case 'generuj': generuj(); break;
      case 'dodaj-pytanie':
        quiz.pytania.push(pustePytanie());
        przerysujPytania();
        $('#qz-pytania').lastElementChild?.querySelector('textarea')?.focus();
        break;
      case 'usun-pytanie': quiz.pytania.splice(i, 1); przerysujPytania(); break;
      case 'w-gore': [quiz.pytania[i - 1], quiz.pytania[i]] = [quiz.pytania[i], quiz.pytania[i - 1]]; przerysujPytania(); break;
      case 'w-dol': [quiz.pytania[i + 1], quiz.pytania[i]] = [quiz.pytania[i], quiz.pytania[i + 1]]; przerysujPytania(); break;
      case 'dodaj-odpowiedz': p.odpowiedzi.push(''); przerysujPytania(); break;
      case 'usun-odpowiedz': {
        const j = +b.dataset.j;
        p.odpowiedzi.splice(j, 1);
        if (p.poprawna === j) p.poprawna = 0; else if (p.poprawna > j) p.poprawna--;
        przerysujPytania();
        break;
      }
    }
  });

  return {
    ustawKorzen() { wczytano = false; otwarty = null; quiz = null; migawka = ''; lataDanych = null; },
    async pokaz() {
      if (wczytano) return;
      wczytano = true;
      await wczytajListe();
      if (!quiz) pokazPusty();
    },
    zapisz,
    brudny,
    otworz,
    lista: () => lista
  };
}
