// Oś czasu kroniki w edytorze (etap 19): sceny jako bloki na dole ekranu. Blok można przeciągnąć w inne miejsce,
// a za prawy brzeg rozciągnąć albo skrócić (zmienia się czas sceny). Klik – wybór sceny, dwa kliki – odtworzenie od niej.

import { esc } from './pomocnicze.js';
import { ik } from './kronika-ikony.js';

const NAJWEZSZY = 26;                 // px – najkrótszy blok
const KROK_CZASU = 0.5;
const sek = s => `${String(Math.round(s * 10) / 10).replace('.', ',')} s`;
const czas = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/**
 * api: sceny() → [{ kroki, czas, tytul, rozdzial, wazna, zmienny }], wybrana() → nr | -1, wybierz(n), graj(n), przesun(z, na), ustawCzas(n, s), wazna(n),
 * miniatury (kronika-miniatury.js), naZamkniecie()
 */
export function utworzOs({ api }) {
  const os = document.createElement('div');
  os.className = 'ke-os';
  os.hidden = true;
  os.setAttribute('role', 'region');
  os.setAttribute('aria-label', 'Oś czasu kroniki');
  document.body.append(os);
  for (const z of ['wheel', 'dblclick', 'mousedown', 'click', 'pointerdown']) os.addEventListener(z, e => e.stopPropagation());
  let skala = Math.min(40, Math.max(3, +localStorage.getItem('studio:kronika-os-skala') || 9));     // px na sekundę
  let ruch = null;                    // { n, x0, tryb: 'przesun' | 'czas', czas0, teraz, na }
  const tor = () => os.querySelector('.ke-os-tor');

  function rysuj() {
    if (os.hidden) return;
    const sceny = api.sceny(), wyb = api.wybrana(), przewin = tor()?.scrollLeft ?? 0;
    let t = 0;
    os.innerHTML = `<div class="ke-os-glowa">${ik('os')}<strong>Oś czasu</strong><span>${sceny.length} scen · ${czas(sceny.reduce((a, s) => a + s.czas, 0))}</span>
        <span class="ke-os-rada">przeciągnij blok, żeby zmienić kolejność; prawy brzeg zmienia czas</span>
        <button type="button" class="przycisk maly" data-os="mniej" title="Pomniejsz oś">−</button><button type="button" class="przycisk maly" data-os="wiecej" title="Powiększ oś">+</button>
        <button type="button" class="przycisk maly" data-os="zamknij" title="Zamknij oś czasu" aria-label="Zamknij">${ik('zamknij')}</button></div>
      <div class="ke-os-tor"><div class="ke-os-sceny" role="list">${sceny.map((s, n) => {
        const w = Math.max(NAJWEZSZY, s.czas * skala), od = t;
        t += s.czas;
        return `<div class="ke-os-scena${n === wyb ? ' wybrana' : ''}${s.wazna ? ' wazna' : ''}" role="listitem" tabindex="0" data-n="${n}" style="width:${w.toFixed(1)}px" title="${n + 1}. ${esc(s.tytul)} · ${sek(s.czas)} · od ${czas(od)}">
          ${s.rozdzial ? `<span class="ke-os-rozdzial">§ ${esc(s.rozdzial)}</span>` : ''}
          <canvas data-mini="${s.kroki[0]}"></canvas><span class="ke-os-podpis"><b>${n + 1}</b> ${esc(s.tytul)}</span><span class="ke-os-czas">${sek(s.czas)}</span>
          <button type="button" class="ke-os-gwiazdka ke-gwiazdka${s.wazna ? ' wazna' : ''}" data-gwiazdka="${n}" tabindex="-1" title="${s.wazna ? 'Scena jest w wersji skróconej – klik ją wyłącza' : 'Dodaj scenę do wersji skróconej'}">${ik('gwiazdka')}</button>
          ${s.zmienny ? '<span class="ke-os-brzeg" title="Przeciągnij, żeby zmienić czas sceny"></span>' : ''}</div>`;
      }).join('')}<div class="ke-os-wstaw" hidden></div></div></div>`;
    tor().scrollLeft = przewin;
    api.miniatury.wypelnij(os);
  }
  function pokazWybrana() { os.querySelector('.ke-os-scena.wybrana')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  function zmienSkale(m, x = null) {
    const tr = tor(), srodek = x ?? tr.clientWidth / 2, stara = skala;
    const gdzie = tr.scrollLeft + srodek;
    skala = Math.min(40, Math.max(3, skala * m));
    localStorage.setItem('studio:kronika-os-skala', skala.toFixed(2));
    rysuj();
    tor().scrollLeft = gdzie * skala / stara - srodek;
  }

  os.addEventListener('click', e => {
    const p = e.target.closest('[data-os]')?.dataset.os;
    if (p === 'zamknij') { pokaz(false); api.naZamkniecie?.(); }
    if (p === 'mniej') zmienSkale(1 / 1.4);
    if (p === 'wiecej') zmienSkale(1.4);
    const g = e.target.closest('[data-gwiazdka]');
    if (g) api.wazna(+g.dataset.gwiazdka);
  });
  os.addEventListener('dblclick', e => { const s = e.target.closest('.ke-os-scena'); if (s && !e.target.closest('button')) api.graj(+s.dataset.n); });
  os.addEventListener('wheel', e => { if (!e.target.closest('.ke-os-tor')) return; e.preventDefault(); if (e.ctrlKey) zmienSkale(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - tor().getBoundingClientRect().left); else tor().scrollLeft += e.deltaY + e.deltaX; }, { passive: false });
  os.addEventListener('pointerdown', e => {
    const s = e.target.closest('.ke-os-scena');
    if (!s || e.button || e.target.closest('button')) return;
    const n = +s.dataset.n;
    ruch = { n, el: s, x0: e.clientX, tryb: e.target.closest('.ke-os-brzeg') ? 'czas' : 'przesun', czas0: api.sceny()[n].czas, w0: s.offsetWidth, ruszyl: false, na: null };
    os.setPointerCapture(e.pointerId);
  });
  os.addEventListener('pointermove', e => {
    if (!ruch) return;
    const dx = e.clientX - ruch.x0;
    if (!ruch.ruszyl && Math.abs(dx) < 5) return;
    ruch.ruszyl = true;
    if (ruch.tryb === 'czas') {
      ruch.teraz = Math.max(1, Math.round((ruch.czas0 + dx / skala) / KROK_CZASU) * KROK_CZASU);
      ruch.el.style.width = `${Math.max(NAJWEZSZY, ruch.teraz * skala)}px`;
      ruch.el.querySelector('.ke-os-czas').textContent = sek(ruch.teraz);
      ruch.el.classList.add('zmieniana');
      return;
    }
    ruch.el.classList.add('ciagnieta');
    const tr = tor(), r = tr.getBoundingClientRect();
    if (e.clientX > r.right - 40) tr.scrollLeft += 14; else if (e.clientX < r.left + 40) tr.scrollLeft -= 14;
    const bloki = [...os.querySelectorAll('.ke-os-scena')];
    let na = bloki.findIndex(b => { const q = b.getBoundingClientRect(); return e.clientX < q.left + q.width / 2; });
    if (na < 0) na = bloki.length;
    ruch.na = na;
    const znak = os.querySelector('.ke-os-wstaw'), b = bloki[Math.min(na, bloki.length - 1)];
    znak.hidden = false;
    znak.style.left = `${b.offsetLeft + (na >= bloki.length ? b.offsetWidth : 0) - 2}px`;
  });
  const koniec = e => {
    if (!ruch) return;
    const r = ruch;
    ruch = null;
    if (e.type === 'pointercancel') { rysuj(); return; }
    if (!r.ruszyl) { api.wybierz(r.n); return; }
    if (r.tryb === 'czas') { if (r.teraz !== r.czas0) api.ustawCzas(r.n, r.teraz); else rysuj(); return; }
    const na = r.na > r.n ? r.na - 1 : r.na;
    if (na !== r.n && na != null) api.przesun(r.n, na); else rysuj();
  };
  os.addEventListener('pointerup', koniec);
  os.addEventListener('pointercancel', koniec);
  os.addEventListener('keydown', e => {
    const s = e.target.closest('.ke-os-scena');
    if (!s) return;
    const n = +s.dataset.n, d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); const na = n + d; if (na < 0 || na >= api.sceny().length) return; if (e.altKey) api.przesun(n, na); else api.wybierz(na); os.querySelector(`.ke-os-scena[data-n="${na}"]`)?.focus(); }
    if (e.key === 'Enter') { e.preventDefault(); api.wybierz(n); }
  });
  function pokaz(wl = os.hidden) { os.hidden = !wl; document.body.classList.toggle('ke-z-osia', wl); if (wl) { rysuj(); pokazWybrana(); } }
  return { pokaz, rysuj, pokazWybrana, otwarta: () => !os.hidden, el: os };
}
