// Nauka w kronice (etap 20): pytanie do widza, quiz, dwie mini-gry, komentarz historyka, słowniczek, wyniki w przeglądarce.
//
//   { "typ": "pytanie", "pytanie": "…?", "odpowiedzi": ["…", "…"], "poprawna": 0, "wyjasnienie": "…" } – kronika czeka na odpowiedź
//   { "typ": "quiz", "quiz": "quiz-kampania-wrzesniowa", "numery": [1, 2, 5] } – quiz z zakładki Quizy (quizy/dane/<nazwa>.json;
//     "numery" – tylko wybrane pytania) albo własne "pytania": [{ pytanie, odpowiedzi, poprawna, wyjasnienie }]
//   { "typ": "gra", "polecenie": "…", "srodek": [52, 20], "zoom": 6, "elementy": [{ "nazwa": "Armia „Łódź”", "gdzie": [51.6, 18.9] }] }
//   { "typ": "kolejnosc", "polecenie": "…", "wydarzenia": ["1 września | Westerplatte", …] } – w dobrej kolejności, gra sama je miesza
//   { "typ": "komentarz", "autor": "…", "funkcja": "…", "tekst": "…", "zrodlo": "…" }
//   kronika "slownik": ["kocioł, kotła, kotle | objaśnienie", …] – pierwsze słowo to hasło, po przecinkach jego odmiany

import { T } from './kronika-jezyk.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const KLUCZ_WYNIKOW = 'studio:kronika-wyniki';          // { nazwa kroniki: { quiz | gra | kolejnosc: { dobre, z, najlepszy, kiedy } } }
/** Kroki, przy których kronika czeka na widza (przełącznik „Pytania i gry” w ustawieniach je pomija). */
export const CZEKA_NA_WIDZA = ['pytanie', 'quiz', 'gra', 'kolejnosc'];
/** Przybliżony czas (s) do czasu całej kroniki. */
export const CZAS_NAUKI = { pytanie: 12, quiz: 60, gra: 40, kolejnosc: 40 };
const punkt = p => Array.isArray(p) && p.length === 2 && p.every(x => x != null && x !== '' && Number.isFinite(+x));
const dobrePytanie = p => p?.pytanie && Array.isArray(p.odpowiedzi) && p.odpowiedzi.filter(Boolean).length >= 2 && Number.isInteger(+p.poprawna) && p.odpowiedzi[+p.poprawna];

export function bledyNauki(k) {
  if (k.typ === 'pytanie' && !dobrePytanie(k)) return ['pytanie potrzebuje treści, co najmniej dwóch odpowiedzi i zaznaczonej poprawnej'];
  if (k.typ === 'quiz' && !k.quiz && !(Array.isArray(k.pytania) && k.pytania.length && k.pytania.every(dobrePytanie))) return ['quiz potrzebuje pliku z zakładki Quizy albo własnych pytań'];
  if (k.typ === 'gra' && !(Array.isArray(k.elementy) && k.elementy.length >= 2 && k.elementy.every(e => e?.nazwa && punkt(e.gdzie)))) return ['gra na mapie potrzebuje co najmniej dwóch nazw z miejscami'];
  if (k.typ === 'gra' && !(punkt(k.srodek) && Number.isFinite(+k.zoom))) return ['gra na mapie potrzebuje widoku mapy (środek i przybliżenie)'];
  if (k.typ === 'kolejnosc' && !(Array.isArray(k.wydarzenia) && k.wydarzenia.filter(Boolean).length >= 3)) return ['układanie potrzebuje co najmniej trzech wydarzeń'];
  if (k.typ === 'komentarz' && !(k.tekst && k.autor)) return ['komentarz historyka potrzebuje tekstu i autora'];
  return [];
}

// ---------- quizy ----------
const quizy = new Map();
/** Quiz z folderu quizy/dane (ten sam plik ma strona Quizy). */
export function wczytajQuiz(nazwa) {
  if (!quizy.has(nazwa)) {
    quizy.set(nazwa, fetch(new URL(`../../quizy/dane/${encodeURIComponent(nazwa)}.json`, import.meta.url)).then(o => {
      if (!o.ok) throw new Error(`Nie wczytano quizu „${nazwa}”`);
      return o.json();
    }).catch(e => { quizy.delete(nazwa); throw e; }));
  }
  return quizy.get(nazwa);
}
/** Pytania kroku „quiz”: { tytul, pytania } (z pliku – wszystkie albo wybrane numery; "en" kroku tłumaczy pytania z pliku). */
export async function pytaniaQuizu(k) {
  if (!k.quiz) return { tytul: k.tytul, pytania: k.pytania };
  const q = await wczytajQuiz(k.quiz);
  const nr = Array.isArray(k.numery) && k.numery.length ? k.numery.map(Number) : q.pytania.map((_, i) => i + 1);
  return { tytul: k.tytul || q.tytul, pytania: nr.map((n, i) => (q.pytania[n - 1] ? { ...q.pytania[n - 1], ...(k.tlumaczenia?.[i] ?? {}) } : null)).filter(dobrePytanie) };
}

// ---------- wyniki w przeglądarce ----------
const wczytajWyniki = () => { try { return JSON.parse(localStorage.getItem(KLUCZ_WYNIKOW)) ?? {}; } catch { return {}; } };
export const wynikiKroniki = nazwa => wczytajWyniki()[nazwa] ?? {};
export function zapiszWynik(nazwa, co, dobre, z) {
  const w = wczytajWyniki(), stary = w[nazwa]?.[co];
  const najlepszy = Math.max(dobre, stary?.z === z ? stary.najlepszy : 0);
  if (nazwa) {
    (w[nazwa] ??= {})[co] = { dobre, z, najlepszy, kiedy: Date.now() };
    try { localStorage.setItem(KLUCZ_WYNIKOW, JSON.stringify(w)); } catch { /* bez pamięci przeglądarki */ }
  }
  return najlepszy;
}

const pomieszaj = l => {
  const w = l.map((x, i) => i);
  for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; }
  return w.length > 1 && w.every((x, i) => x === i) ? [...w.slice(1), w[0]] : w;                 // nigdy nie od razu ułożone
};
const okno = (klasa, nad, tytul) => {
  const el = document.createElement('div');
  el.className = `kronika-nauka ${klasa}`;
  el.setAttribute('role', 'group');
  el.innerHTML = `<p class="kna-nad">${esc(nad)}</p><h2>${esc(tytul)}</h2><div class="kna-tresc"></div>
    <div class="kna-stopka"><button type="button" class="kna-link" data-nauka="pomin">${esc(T('Pomiń'))}</button><button type="button" class="kna-btn" data-nauka="dalej" hidden>${esc(T('Dalej'))} ▶</button></div>`;
  return el;
};

/** Jedno pytanie w elemencie: odpowiedzi, wynik i wyjaśnienie. naOdpowiedz(czyDobra) po kliknięciu. */
function pytanieW(el, p, naOdpowiedz) {
  el.querySelector('h2').textContent = p.pytanie;
  const t = el.querySelector('.kna-tresc');
  t.innerHTML = `<div class="kna-odp">${p.odpowiedzi.map((o, i) => (o ? `<button type="button" data-odp="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>` : '')).join('')}</div><div class="kna-wynik" aria-live="polite" hidden></div>`;
  t.onclick = e => {
    const b = e.target.closest('[data-odp]');
    if (!b || b.disabled) return;
    const dobra = +b.dataset.odp === +p.poprawna;
    for (const x of t.querySelectorAll('[data-odp]')) { x.disabled = true; x.classList.toggle('dobra', +x.dataset.odp === +p.poprawna); if (x === b && !dobra) x.classList.add('zla'); }
    const w = t.querySelector('.kna-wynik');
    w.hidden = false;
    w.innerHTML = `<b class="${dobra ? 'tak' : 'nie'}">${dobra ? `✓ ${esc(T('Dobrze!'))}` : `✕ ${esc(T('Nie tym razem.'))}`}</b>${p.wyjasnienie ? ` ${esc(p.wyjasnienie)}` : ''}${p.zrodlo ? `<small>${esc(T('Źródło'))}: ${esc(p.zrodlo)}</small>` : ''}`;
    naOdpowiedz(dobra);
  };
}

/**
 * plansze – kontener plansz kroniki; mapa, L; zapisz() → nazwa kroniki do wyników albo null.
 * Każda funkcja dostaje krok i ok(), a zwraca element (kronika usuwa go sama).
 */
export function utworzNauke({ mapa, L, plansze, nazwa }) {
  const wejdz = el => { plansze().append(el); requestAnimationFrame(() => el.classList.add('widoczna')); return el; };
  const stopka = (el, ok, dalej = ok) => el.querySelector('.kna-stopka').addEventListener('click', e => {
    const a = e.target.closest('[data-nauka]')?.dataset.nauka;
    if (a === 'pomin') ok(); else if (a === 'dalej') dalej();
  });
  const pokazDalej = (el, tekst = null) => { const b = el.querySelector('[data-nauka="dalej"]'); if (tekst) b.textContent = tekst; b.hidden = false; el.querySelector('[data-nauka="pomin"]').hidden = true; b.focus({ preventScroll: true }); };

  function pytanie(k, ok) {
    const el = okno('kna-pytanie', T('Pytanie do widza'), k.pytanie);
    pytanieW(el, k, () => pokazDalej(el));
    stopka(el, ok);
    return wejdz(el);
  }
  function quiz(k, dane, ok) {
    const el = okno('kna-quiz', dane.tytul || T('Quiz'), '');
    const nad = el.querySelector('.kna-nad');
    let n = 0, dobre = 0;
    const pokaz = () => {
      nad.textContent = `${dane.tytul || T('Quiz')} · ${T('pytanie')} ${n + 1} ${T('z')} ${dane.pytania.length}`;
      el.querySelector('[data-nauka="dalej"]').hidden = true;
      el.querySelector('[data-nauka="pomin"]').hidden = false;
      pytanieW(el, dane.pytania[n], d => { if (d) dobre++; pokazDalej(el, n + 1 < dane.pytania.length ? `${T('Następne pytanie')} ▶` : `${T('Wynik')} ▶`); });
    };
    const wynik = () => {
      const z = dane.pytania.length, najlepszy = zapiszWynik(nazwa(), 'quiz', dobre, z);
      nad.textContent = dane.tytul || T('Quiz');
      el.querySelector('h2').textContent = `${T('Twój wynik')}: ${dobre} / ${z}`;
      el.querySelector('.kna-tresc').innerHTML = `<div class="kna-pasek"><i style="width:${Math.round(dobre / z * 100)}%"></i></div>${najlepszy > dobre ? `<p>${esc(T('Najlepszy wynik'))}: ${najlepszy} / ${z}</p>` : ''}<p><button type="button" class="kna-link" data-jeszcze>↺ ${esc(T('Spróbuj jeszcze raz'))}</button></p>`;
      el.querySelector('.kna-tresc').onclick = e => { if (e.target.closest('[data-jeszcze]')) { n = 0; dobre = 0; pokaz(); } };
      n = dane.pytania.length;
      pokazDalej(el, `${T('Dalej')} ▶`);
    };
    stopka(el, ok, () => { if (n >= dane.pytania.length) { ok(); return; } n++; if (n < dane.pytania.length) pokaz(); else wynik(); });
    pokaz();
    return wejdz(el);
  }

  /** Gra na mapie: nazwy z dołu ekranu trafiają na kółka na mapie (przeciąganie albo klik w nazwę i w kółko). */
  function gra(k, ok) {
    const el = document.createElement('div');
    el.className = 'kronika-nauka kna-gra';
    el.innerHTML = `<div class="kna-cele"></div><div class="kna-tacka"><p class="kna-nad">${esc(k.tytul || T('Gra na mapie'))}</p><p class="kna-polecenie">${esc(k.polecenie || T('Przeciągnij nazwy na właściwe miejsca.'))}</p>
      <div class="kna-nazwy">${pomieszaj(k.elementy).map(i => `<button type="button" class="kna-nazwa" data-nazwa="${i}">${esc(k.elementy[i].nazwa)}</button>`).join('')}</div>
      <div class="kna-wynik" aria-live="polite" hidden></div>
      <div class="kna-stopka"><button type="button" class="kna-link" data-nauka="pomin">${esc(T('Pomiń'))}</button><button type="button" class="kna-btn" data-nauka="dalej" hidden>${esc(T('Dalej'))} ▶</button></div></div>`;
    const cele = el.querySelector('.kna-cele'), nazwy = el.querySelector('.kna-nazwy');
    cele.innerHTML = k.elementy.map((e, i) => `<button type="button" class="kna-cel" data-cel="${i}" aria-label="${esc(T('Miejsce'))} ${i + 1}"><span>?</span></button>`).join('');
    const uloz = () => { for (const c of cele.children) { const p = mapa.latLngToContainerPoint(L.latLng(...k.elementy[+c.dataset.cel].gdzie.map(Number))); c.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`; } };
    mapa.on('move zoom', uloz);
    let wybrana = null, bledy = 0, zla = new Set(), ciag = null;
    const zaznacz = b => { wybrana = b; for (const x of nazwy.children) x.classList.toggle('wybrana', x === b); el.classList.toggle('wybiera', !!b); };
    const sprobuj = (b, c) => {
      const i = +b.dataset.nazwa, dobrze = +c.dataset.cel === i;
      if (dobrze) {
        c.classList.add('trafiony'); c.disabled = true; c.innerHTML = `<span>✓</span><b>${esc(k.elementy[i].nazwa)}</b>`;
        b.remove(); zaznacz(null);
        if (!nazwy.children.length) {
          const z = k.elementy.length, dobre = z - zla.size, naj = zapiszWynik(nazwa(), 'gra', dobre, z);
          const w = el.querySelector('.kna-wynik');
          w.hidden = false;
          w.innerHTML = `<b class="tak">✓ ${esc(T('Gotowe!'))}</b> ${esc(T('Za pierwszym razem'))}: ${dobre} / ${z}${naj > dobre ? ` · ${esc(T('Najlepszy wynik'))}: ${naj} / ${z}` : ''}${k.wyjasnienie ? `<br>${esc(k.wyjasnienie)}` : ''}`;
          pokazDalej(el);
        }
      } else { bledy++; zla.add(i); c.classList.add('pudlo'); setTimeout(() => c.classList.remove('pudlo'), 500); }
      return dobrze;
    };
    const celPod = (x, y) => {
      let naj = null, dn = 58;
      for (const c of cele.children) { if (c.disabled) continue; const r = c.firstElementChild.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < dn) { dn = d; naj = c; } }
      return naj;
    };
    nazwy.addEventListener('pointerdown', e => { const b = e.target.closest('.kna-nazwa'); if (!b || e.button) return; e.preventDefault(); ciag = { b, x: e.clientX, y: e.clientY, ruszyl: false }; b.setPointerCapture(e.pointerId); });
    nazwy.addEventListener('pointermove', e => {
      if (!ciag) return;
      const dx = e.clientX - ciag.x, dy = e.clientY - ciag.y;
      if (!ciag.ruszyl && Math.hypot(dx, dy) < 6) return;
      ciag.ruszyl = true;
      ciag.b.classList.add('ciagnieta');
      ciag.b.style.transform = `translate(${dx}px, ${dy}px)`;
      const c = celPod(e.clientX, e.clientY);
      for (const x of cele.children) x.classList.toggle('nad', x === c);
    });
    const puszczenie = e => {
      if (!ciag) return;
      const { b, ruszyl } = ciag;
      ciag = null;
      b.classList.remove('ciagnieta'); b.style.transform = '';
      for (const x of cele.children) x.classList.remove('nad');
      if (!ruszyl) { zaznacz(wybrana === b ? null : b); return; }
      const c = e.type === 'pointerup' ? celPod(e.clientX, e.clientY) : null;
      if (c) sprobuj(b, c);
    };
    nazwy.addEventListener('pointerup', puszczenie);
    nazwy.addEventListener('pointercancel', puszczenie);
    nazwy.addEventListener('click', e => { const b = e.target.closest('.kna-nazwa'); if (b && e.detail === 0) zaznacz(wybrana === b ? null : b); });       // Enter / spacja
    cele.addEventListener('click', e => { const c = e.target.closest('.kna-cel'); if (c && !c.disabled && wybrana) sprobuj(wybrana, c); });
    stopka(el, ok);
    wejdz(el);
    uloz();
    return Object.assign(el, { sprzataj: () => mapa.off('move zoom', uloz) });
  }

  /** Układanie wydarzeń po kolei: przeciąganie wierszy albo przyciski ↑ ↓. */
  function kolejnosc(k, ok) {
    const wpisy = k.wydarzenia.filter(Boolean).map(w => { const [data, ...t] = String(w).split('|'); return t.length ? { data: data.trim(), tekst: t.join('|').trim() } : { data: '', tekst: data.trim() }; });
    let ulozenie = pomieszaj(wpisy), sprawdzone = false, ciag = null;
    const el = okno('kna-kolejnosc', k.tytul || T('Ułóż sceny'), k.polecenie || T('Ułóż wydarzenia od najwcześniejszego do ostatniego.'));
    const t = el.querySelector('.kna-tresc');
    const rysuj = (fokus = null) => {
      t.innerHTML = `<ol class="kna-lista">${ulozenie.map((i, n) => `<li data-n="${n}" class="${sprawdzone ? (i === n ? 'dobra' : 'zla') : ''}"><span class="kna-uchwyt" aria-hidden="true">⠿</span><span class="kna-tekst">${esc(wpisy[i].tekst)}${sprawdzone && wpisy[i].data ? ` <small>${esc(wpisy[i].data)}</small>` : ''}</span>
        ${sprawdzone ? `<b class="kna-znak">${i === n ? '✓' : '✕'}</b>` : `<button type="button" data-ruch="-1" aria-label="${esc(T('Wyżej'))}"${n ? '' : ' disabled'}>↑</button><button type="button" data-ruch="1" aria-label="${esc(T('Niżej'))}"${n < ulozenie.length - 1 ? '' : ' disabled'}>↓</button>`}</li>`).join('')}</ol>
        ${sprawdzone ? `<div class="kna-wynik"><b class="${ulozenie.every((x, n) => x === n) ? 'tak' : 'nie'}">${esc(T('Na swoim miejscu'))}: ${ulozenie.filter((x, n) => x === n).length} / ${ulozenie.length}</b> <button type="button" class="kna-link" data-poprawne>${esc(T('Pokaż dobrą kolejność'))}</button> <button type="button" class="kna-link" data-popraw>${esc(T('Popraw'))}</button></div>` : `<p class="kna-srodek"><button type="button" class="kna-btn" data-sprawdz>${esc(T('Sprawdź'))}</button></p>`}`;
      if (fokus) t.querySelector(`[data-n="${fokus.n}"] [data-ruch="${fokus.r}"]:not(:disabled)`)?.focus();
    };
    const przenies = (z, na) => { const [x] = ulozenie.splice(z, 1); ulozenie.splice(na, 0, x); };
    t.addEventListener('click', e => {
      const r = +e.target.closest('[data-ruch]')?.dataset.ruch;
      if (r) { const n = +e.target.closest('li').dataset.n; przenies(n, n + r); rysuj({ n: n + r, r }); return; }
      if (e.target.closest('[data-sprawdz]')) { sprawdzone = true; zapiszWynik(nazwa(), 'kolejnosc', ulozenie.filter((x, n) => x === n).length, ulozenie.length); rysuj(); pokazDalej(el); }
      if (e.target.closest('[data-popraw]')) { sprawdzone = false; rysuj(); }
      if (e.target.closest('[data-poprawne]')) { ulozenie = wpisy.map((_, i) => i); rysuj(); }
    });
    t.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (!li || sprawdzone || e.button || e.target.closest('button')) return; e.preventDefault(); ciag = { li, n: +li.dataset.n, y: e.clientY }; t.setPointerCapture(e.pointerId); li.classList.add('ciagnieta'); });
    t.addEventListener('pointermove', e => {
      if (!ciag) return;
      ciag.li.style.transform = `translateY(${e.clientY - ciag.y}px)`;
      const inne = [...t.querySelectorAll('li')].filter(x => x !== ciag.li);
      ciag.na = inne.filter(x => { const r = x.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; }).length;
      inne.forEach((x, n) => { x.style.transform = n >= Math.min(ciag.n, ciag.na) && n < Math.max(ciag.n, ciag.na) ? `translateY(${(ciag.na > ciag.n ? -1 : 1) * (ciag.li.offsetHeight + 6)}px)` : ''; });
    });
    const koniec = e => { if (!ciag) return; const c = ciag; ciag = null; if (e.type === 'pointerup' && c.na != null) przenies(c.n, c.na); rysuj(); };
    t.addEventListener('pointerup', koniec);
    t.addEventListener('pointercancel', koniec);
    rysuj();
    stopka(el, ok);
    return wejdz(el);
  }

  function komentarz(k) {
    const el = document.createElement('aside');
    el.className = 'kronika-komentarz';
    el.innerHTML = `<p class="kna-nad">${esc(T('Komentarz historyka'))}</p><blockquote>${esc(k.tekst)}</blockquote><p class="kko-autor"><b>${esc(k.autor)}</b>${k.funkcja ? `<span>${esc(k.funkcja)}</span>` : ''}</p>${k.zrodlo ? `<small>${esc(T('Źródło'))}: ${esc(k.zrodlo)}</small>` : ''}`;
    return wejdz(el);
  }
  return { pytanie, quiz, gra, kolejnosc, komentarz };
}

// ---------- słowniczek ----------
/** "slownik" kroniki → [{ haslo, formy: […], opis }] (błędne wiersze pomijane). */
export const hasla = l => (Array.isArray(l) ? l : []).map(w => {
  const [f, ...o] = String(w ?? '').split('|');
  const formy = f.split(',').map(x => x.trim()).filter(Boolean);
  return formy.length && o.length ? { haslo: formy[0], formy, opis: o.join('|').trim() } : null;
}).filter(Boolean);
/** Podkreśla w elemencie pierwsze wystąpienie każdego hasła; objaśnienie pokazuje się po najechaniu albo dotknięciu. */
export function utworzSlownik() {
  let wpisy = [], wzor = null, dymek = null;
  const chowaj = () => { if (dymek) dymek.hidden = true; };
  function pokaz(el) {
    if (!dymek) { dymek = document.createElement('div'); dymek.className = 'kronika-slowo'; dymek.setAttribute('role', 'tooltip'); document.body.append(dymek); }
    const h = wpisy[+el.dataset.slowo];
    if (!h) return;
    dymek.innerHTML = `<b>${esc(h.haslo)}</b>${esc(h.opis)}`;
    dymek.hidden = false;
    const r = el.getBoundingClientRect(), w = dymek.offsetWidth, hh = dymek.offsetHeight;
    dymek.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    dymek.style.top = `${r.top - hh - 8 > 8 ? r.top - hh - 8 : r.bottom + 8}px`;
  }
  for (const [z, f] of [['pointerover', pokaz], ['focusin', pokaz], ['pointerout', chowaj], ['focusout', chowaj]]) document.addEventListener(z, e => { const s = e.target.closest?.('.ksl'); if (s) f(s); });
  return {
    ustaw(l) {
      wpisy = hasla(l);
      const formy = wpisy.flatMap((h, i) => h.formy.map(f => [f, i])).sort((a, b) => b[0].length - a[0].length);
      wzor = formy.length ? new RegExp(`(?<![\\p{L}\\d])(${formy.map(([f]) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'giu') : null;
      chowaj();
    },
    /** el – dymek albo plansza; w nagłówkach i podpisach źródeł słów się nie podkreśla. */
    oznacz(el) {
      if (!wzor || !el) return;
      const bylo = new Set();
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest('h1, h2, h3, .kd-tytul, .kd-data, small, button, svg, .ksl, blockquote') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      const wezly = [];
      while (w.nextNode()) wezly.push(w.currentNode);
      for (const n of wezly) {
        const t = n.nodeValue, kawalki = [];
        let od = 0;
        for (const m of t.matchAll(wzor)) {
          const i = wpisy.findIndex(h => h.formy.some(f => f.toLowerCase() === m[0].toLowerCase()));
          if (i < 0 || bylo.has(i)) continue;
          bylo.add(i);
          const s = document.createElement('span');
          s.className = 'ksl'; s.dataset.slowo = i; s.textContent = m[0]; s.tabIndex = -1;
          kawalki.push(t.slice(od, m.index), s);
          od = m.index + m[0].length;
        }
        if (kawalki.length) n.replaceWith(...kawalki, t.slice(od));
      }
    },
    pokaz, chowaj,
    widoczny: () => !!dymek && !dymek.hidden
  };
}
