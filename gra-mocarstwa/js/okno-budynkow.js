// ============================================================================
//  MOCARSTWA – przyciski pracy budynków: zatrzymywanie zakładów, kierunek liceum, dziedzina uczelni
//  Wstawia je Sklep → Moje budynki i karta budynku w widoku miasta (js/interfejs.js). Zasady: js/budynki.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, esc, narod, wykonaj } = WO.P, F = M.ZASADY.szkoly;
  const procent = x => Math.round(x * 100) + '%';
  const skutek = (k, m) => { const X = F.kierunki[k]; return k === 'przemysl' ? `firmy w mieście +${procent(X.firmy * m)}` : k === 'gornictwo' ? `kopalnie +${procent(X.kopalnie * m)}` : `nowi żołnierze +${M.liczba(X.rekrut * m, 1)} doświadczenia`; };

  // przyciski jednego własnego budynku o numerze i
  WO.pracaBudynku = function (i) {
    const s = UI.stan, ja = UI.ja, o = narod(ja).obiekty[i]; if (!o || o.wl) return '';
    if (M.ZATRZYMYWANE.includes(o.typ)) return `<span class="praca-bud"><button class="maly ${o.wyl ? 'glowny' : ''}" data-praca="${i}|${o.wyl ? 1 : 0}">${o.wyl ? '▶ Wznów produkcję' : '⏸ Zatrzymaj produkcję'}</button></span>`;
    if (o.typ !== 'liceum' && o.typ !== 'uczelnia') return '';
    const m = M.ZASADY.rozbudowa.zyski[o.poz || 1], teraz = M.kierunek(o), lista = o.typ === 'liceum' ? Object.entries(F.kierunki).map(([k, X]) => [k, `${X.ikona} ${X.nazwa} – ${skutek(k, m)}`]) : Object.entries(M.drzewko(s)).map(([k, X]) => [k, `${X.ikona} ${X.nazwa} – badania +${procent(F.uczelnia.tempo * m)}`]);
    const inny = lista.map(([k]) => k).find(k => k !== o.kier), blad = M.bladKierunku(s, ja, i, inny);
    return `<label class="praca-bud"><span>${o.typ === 'liceum' ? 'Kierunek' : 'Dziedzina'}</span><select data-kierunek="${i}" ${blad ? 'disabled' : ''}>${teraz ? '' : '<option value="">– wybierz –</option>'}${lista.map(([k, t]) => `<option value="${k}" ${k === teraz ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${blad ? `<small class="wp-powod">${esc(blad)}</small>` : ''}</label>`;
  };
  WO.obsluzPrace = function (el, po) {
    el.querySelectorAll('[data-praca]').forEach(b => b.onclick = () => { const [i, wl] = b.dataset.praca.split('|'); wykonaj({ typ: 'praca', i: +i, wl: wl === '1' }); po(); });
    el.querySelectorAll('[data-praca-typ]').forEach(b => b.onclick = () => { const [rodzaj, wl] = b.dataset.pracaTyp.split('|'); wykonaj({ typ: 'praca', rodzaj, wl: wl === '1' }); po(); });
    el.querySelectorAll('[data-kierunek]').forEach(b => b.onchange = () => { if (b.value) { wykonaj({ typ: 'kierunek', i: +b.dataset.kierunek, k: b.value }); po(); } });
  };
  // Sklep → Moje budynki: wszystkie zakłady naraz, według rodzaju
  WO.pasekZakladow = function () {
    const L = narod(UI.ja).obiekty.filter(o => !o.wl && M.ZATRZYMYWANE.includes(o.typ)); if (!L.length) return '';
    const przyciski = (rodzaj, l) => { const stoi = l.filter(o => o.wyl).length, pr = l.length - stoi; return `${pr ? `<button class="maly" data-praca-typ="${rodzaj}|0">⏸ Zatrzymaj${pr > 1 ? ` ${pr}` : ''}</button>` : ''}${stoi ? `<button class="maly glowny" data-praca-typ="${rodzaj}|1">▶ Wznów${stoi > 1 ? ` ${stoi}` : ''}</button>` : ''}`; };
    const typy = M.ZATRZYMYWANE.filter(t => L.some(o => o.typ === t));
    return `<h3 class="sekcja">⚙️ Praca zakładów</h3><div class="zaklady-pasek">${typy.map(t => { const l = L.filter(o => o.typ === t); return `<div><b>${esc(M.BUDYNKI[t].nazwa)}</b><small class="wyciszony">pracuje ${l.filter(o => !M.nieDziala(narod(UI.ja), o)).length} z ${l.length}</small><span class="rzad">${przyciski(t, l)}</span></div>`; }).join('')}${typy.length > 1 ? `<div><b>Wszystkie</b><small class="wyciszony">${L.length} ${L.length < 5 ? 'zakłady' : 'zakładów'}</small><span class="rzad">${przyciski('wszystkie', L)}</span></div>` : ''}</div>`;
  };
});
