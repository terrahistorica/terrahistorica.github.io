// ============================================================================
//  MOCARSTWA – licznik czasu gry: cała partia i bieżąca tura, mały zegar na górnym pasku, łączny czas na ekranie końca.
//  Liczy tylko wtedy, gdy ktoś gra: po „bezruch” sekundach bez myszki, klawiszy i dotyku staje, tak samo w ukrytej karcie.
//  Zapis: stan.czas = { a: ms całej partii, t: ms tej tury, r: „tura|państwo”, do której należy t }.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI } = WO.P, BEZRUCH = 10000, KROK = 1000;
  let ruch = Date.now(), poprzednio = Date.now(), pamiec = null;
  for (const z of ['pointermove', 'pointerdown', 'mousemove', 'keydown', 'wheel', 'touchstart', 'touchmove']) window.addEventListener(z, () => { ruch = Date.now(); }, { passive: true, capture: true });

  const gra = () => UI.stan && UI.faza === 'gra' && UI.ja;
  const dwie = x => String(x).padStart(2, '0');
  const zegar = ms => { const s = Math.floor(ms / 1000), g = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return g ? `${g}:${dwie(m)}:${dwie(s % 60)}` : `${m}:${dwie(s % 60)}`; };
  WO.czasSlownie = ms => { const m = Math.round(ms / 60000), g = Math.floor(m / 60); return m < 1 ? 'mniej niż minuta' : `${g ? `${g} godz. ` : ''}${m % 60 || !g ? `${m % 60} min` : ''}`.trim(); };
  function czas() {
    const s = UI.stan, klucz = `${s.runda}|${UI.ja}`, id = `${s.scenariusz}|${s.ziarno}`;
    const C = s.czas = s.czas || { a: 0, t: 0, r: klucz };
    if (C.r !== klucz) { C.r = klucz; C.t = 0; }
    // „Cofnij” przywraca wcześniejszy stan tej samej tury – czas zostaje
    if (pamiec && pamiec.id === id && pamiec.r === klucz && pamiec.a > C.a) { C.a = pamiec.a; C.t = pamiec.t; }
    pamiec = { id, r: klucz, a: C.a, t: C.t };
    return C;
  }
  const stoi = () => document.hidden || Date.now() - ruch > BEZRUCH;
  const tresc = C => `${stoi() ? '⏸' : '⏱'} ${zegar(C.a)} <small>tura ${zegar(C.t)}</small>`;
  WO.pasekCzasu = () => { const C = gra() ? czas() : null; return C ? `<span class="czas-gry${stoi() ? ' stoi' : ''}" id="czas-gry" title="Czas całej partii i tej tury. Staje po ${BEZRUCH / 1000} s bez ruchu.">${tresc(C)}</span>` : ''; };
  WO.czasPartii = () => (UI.stan && UI.stan.czas ? UI.stan.czas.a : 0);
  WO.czasStart = () => { ruch = poprzednio = Date.now(); };

  function tik() {
    const teraz = Date.now(), d = Math.min(teraz - poprzednio, 3 * KROK); poprzednio = teraz;
    if (!gra()) return;
    const C = czas();
    if (!stoi()) { C.a += d; C.t += d; pamiec.a = C.a; pamiec.t = C.t; }
    const el = document.getElementById('czas-gry');
    if (el) { el.innerHTML = tresc(C); el.classList.toggle('stoi', stoi()); }
  }
  setInterval(tik, KROK);
});
