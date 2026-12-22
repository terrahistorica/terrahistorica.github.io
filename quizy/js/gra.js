// Rysowanie i granie: quiz oraz krzyżówka panoramiczna (strona quizy/index.html i podgląd w edytorze).
import { litery } from './uklad.js';

export const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const losowo = l => {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function grajQuiz(miejsce, quiz) {
  let nr = 0, punkty = 0;
  function pokaz() {
    const p = quiz.pytania[nr];
    if (!p) {
      miejsce.innerHTML = `<div class="quiz"><p class="pytanie" tabindex="-1">Wynik: ${punkty} z ${quiz.pytania.length}</p>
        <button type="button" class="glowny" data-od>Zagraj jeszcze raz</button></div>`;
      miejsce.querySelector('.pytanie').focus();
      miejsce.querySelector('[data-od]').onclick = () => { nr = 0; punkty = 0; pokaz(); };
      return;
    }
    miejsce.innerHTML = `<div class="quiz"><p class="cichy">Pytanie ${nr + 1} z ${quiz.pytania.length} · punkty: ${punkty}</p>
      <p class="pytanie" tabindex="-1">${esc(p.pytanie)}</p>
      <div class="odpowiedzi">${losowo(p.odpowiedzi.map((o, i) => [o, i])).map(([o, i]) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <p class="wyj" role="status"></p>
      <button type="button" class="glowny" data-dalej hidden>${nr + 1 < quiz.pytania.length ? 'Następne pytanie' : 'Pokaż wynik'}</button></div>`;
    if (nr) miejsce.querySelector('.pytanie').focus();
    const dalej = miejsce.querySelector('[data-dalej]');
    dalej.onclick = () => { nr++; pokaz(); };
    miejsce.querySelectorAll('[data-i]').forEach(b => {
      b.onclick = () => {
        const dobrze = +b.dataset.i === p.poprawna;
        if (dobrze) punkty++;
        miejsce.querySelectorAll('[data-i]').forEach(x => {
          x.disabled = true;
          if (+x.dataset.i === p.poprawna) x.classList.add('dobra'); else if (x === b) x.classList.add('zla');
        });
        miejsce.querySelector('.wyj').textContent = `${dobrze ? 'Dobrze!' : `Niestety nie. Poprawna odpowiedź: ${p.odpowiedzi[p.poprawna]}.`} ${p.wyjasnienie ?? ''}`;
        dalej.hidden = false;
        dalej.focus();
      };
    });
  }
  pokaz();
}

const STRZALKI = { prawo: 'M2 0 11 5.5 2 11Z', dol: 'M0 2 11 2 5.5 11Z' };

/** HTML siatki. druk: bez pól do wpisywania; pokaz: z rozwiązaniem. */
export function siatkaHtml(kr, { pokaz = false, druk = false } = {}) {
  const L = litery(kr), okr = new Map(), strz = new Map(), num = new Map();
  (kr.hasloPola ?? []).forEach(([r, k], i) => num.set(`${r},${k}`, i + 1));
  kr.wpisy.forEach((w, i) => {
    const p = w.pole.join(), s = `${w.r},${w.k}`, kier = w.kier === 'h' ? 'prawo' : 'dol';
    okr.set(p, [...(okr.get(p) ?? []), i]);
    strz.set(s, (strz.get(s) ?? '') + `<svg class="strz ${w.pole[0] === w.r ? 'lewa' : 'gorna'} ${kier}" viewBox="0 0 11 11" aria-hidden="true"><path d="${STRZALKI[kier]}"/></svg>`);
  });
  // w kratce z dwoma określeniami górne prowadzi w prawo, dolne w dół
  const zBoku = i => (kr.wpisy[i].pole[0] === kr.wpisy[i].r ? 0 : 1);
  let h = '';
  for (let r = 0; r < kr.wys; r++) for (let k = 0; k < kr.szer; k++) {
    const s = `${r},${k}`;
    if (L.has(s)) {
      h += `<div class="lit" data-p="${s}">${strz.get(s) ?? ''}${druk ? `<b>${pokaz ? esc(L.get(s)) : ''}</b>`
        : `<input maxlength="1" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="wiersz ${r + 1}, kolumna ${k + 1}">`}${num.has(s) ? `<sub>${num.get(s)}</sub>` : ''}</div>`;
    } else if (okr.has(s)) {
      h += `<div class="okr">${okr.get(s).sort((a, b) => zBoku(a) - zBoku(b)).map(i => `<button type="button" tabindex="-1" data-w="${i}">${esc(kr.wpisy[i].opis)}</button>`).join('')}</div>`;
    } else h += '<div class="puste"></div>';
  }
  return `<div class="kr" lang="pl" style="grid-template-columns:repeat(${+kr.szer},var(--k))">${h}</div>`;
}

/** klucz – pod nim wpisane litery zapamiętuje przeglądarka (null = bez zapamiętywania). */
export function grajKrzyzowke(miejsce, kr, klucz = null) {
  const L = litery(kr);
  miejsce.innerHTML = `<p class="cichy">Kliknij określenie albo kratkę i pisz. Ponowne kliknięcie kratki zmienia kierunek.</p>
    <p class="kr-okr" role="status"></p>
    <div class="kr-przewin">${siatkaHtml(kr)}</div>
    ${kr.haslo ? '<h3>Hasło</h3><div class="kr-haslo"></div>' : ''}
    <div class="rzad"><button type="button" class="glowny" data-a="sprawdz">Sprawdź</button><button type="button" data-a="litera">Podpowiedz literę</button>
      <button type="button" data-a="wszystko">Pokaż rozwiązanie</button><button type="button" data-a="czysc">Wyczyść</button></div>
    <p class="stan" role="status"></p>`;
  const pola = new Map([...miejsce.querySelectorAll('.lit')].map(d => [d.dataset.p, d]));
  const wej = p => pola.get(p)?.querySelector('input');
  const kratki = w => [...w.slowo].map((_, i) => `${w.r + (w.kier === 'v' ? i : 0)},${w.k + (w.kier === 'h' ? i : 0)}`);
  const slowaKratki = p => kr.wpisy.map((w, i) => i).filter(i => kratki(kr.wpisy[i]).includes(p));
  const stan = miejsce.querySelector('.stan');
  let akt = null;

  if (klucz) {
    let zapisane = {};
    try { zapisane = JSON.parse(localStorage.getItem(klucz)) ?? {}; } catch { /* nic nie zapisano */ }
    for (const [p, l] of Object.entries(zapisane)) if (wej(p)) wej(p).value = l;
  }
  function zapisz() {
    if (klucz) {
      const o = {};
      for (const p of pola.keys()) if (wej(p).value) o[p] = wej(p).value;
      try { localStorage.setItem(klucz, JSON.stringify(o)); } catch { /* brak miejsca */ }
    }
    const h = miejsce.querySelector('.kr-haslo');
    if (!h) return;
    let i = 0;
    h.innerHTML = [...kr.haslo].map(z => (/[A-ZĄĆĘŁŃÓŚŹŻ]/.test(z) ? `<span>${esc(wej(kr.hasloPola[i++].join()).value)}<sub>${i}</sub></span>` : '<i></i>')).join('');
  }
  function wybierz(i, p = null) {
    akt = i;
    const w = kr.wpisy[i], tu = kratki(w), n = w.slowo.length;
    for (const [q, d] of pola) d.classList.toggle('slowo', tu.includes(q));
    miejsce.querySelectorAll('.okr button').forEach(b => b.classList.toggle('wybrane', +b.dataset.w === i));
    miejsce.querySelector('.kr-okr').textContent = `${w.opis} (${n} ${n < 5 ? 'litery' : 'liter'})`;
    const cel = wej(p ?? tu.find(q => !wej(q).value) ?? tu[0]);
    if (document.activeElement !== cel) cel.focus();
  }
  function krok(p, d) {
    const t = kratki(kr.wpisy[akt]), i = t.indexOf(p) + d;
    if (t[i]) wej(t[i]).focus();
  }
  miejsce.querySelector('.kr').addEventListener('click', e => {
    const b = e.target.closest('[data-w]');
    if (b) wybierz(+b.dataset.w);
  });
  for (const [p, d] of pola) {
    const el = wej(p);
    let byl = false;
    el.addEventListener('pointerdown', () => { byl = document.activeElement === el; });
    el.addEventListener('focus', () => { const s = slowaKratki(p); wybierz(s.includes(akt) ? akt : s[0], p); el.select(); });
    el.addEventListener('click', () => { const s = slowaKratki(p); if (byl && s.length > 1) wybierz(s[(s.indexOf(akt) + 1) % s.length], p); el.select(); });
    el.addEventListener('input', () => {
      el.value = el.value.toLocaleUpperCase('pl').replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, '');
      d.classList.remove('zla', 'podana');
      zapisz();
      if (el.value) krok(p, 1);
    });
    el.addEventListener('keydown', e => {
      const s = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (s) { e.preventDefault(); const [r, k] = p.split(',').map(Number); wej(`${r + s[0]},${k + s[1]}`)?.focus(); }
      else if (e.key === 'Backspace' && !el.value) { e.preventDefault(); krok(p, -1); }
    });
  }
  miejsce.querySelector('.rzad').addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'sprawdz') {
      let zle = 0, puste = 0;
      for (const [p, d] of pola) {
        const v = wej(p).value, z = !!v && v !== L.get(p);
        d.classList.toggle('zla', z);
        if (z) zle++;
        if (!v) puste++;
      }
      stan.className = `stan${zle || puste ? '' : ' ok'}`;
      stan.textContent = zle || puste ? `Błędne litery: ${zle}. Puste kratki: ${puste}.` : 'Brawo, wszystko dobrze!';
      return;
    }
    if (a === 'czysc' && !confirm('Usunąć wszystkie wpisane litery?')) return;
    const zla = p => wej(p).value !== L.get(p);
    const cel = a !== 'litera' ? [...pola.keys()]
      : [(akt != null ? kratki(kr.wpisy[akt]).find(zla) : null) ?? [...pola.keys()].find(zla)].filter(Boolean);
    for (const p of cel) {
      const d = pola.get(p), nowa = a === 'czysc' ? '' : L.get(p);
      d.classList.remove('zla', 'podana');
      if (nowa && wej(p).value !== nowa) d.classList.add('podana');
      wej(p).value = nowa;
    }
    stan.className = 'stan';
    stan.textContent = '';
    zapisz();
  });
  zapisz();
}
