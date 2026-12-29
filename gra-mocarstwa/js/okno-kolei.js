// ============================================================================
//  MOCARSTWA – Sklep → Kolej: tory, linie między miastami i stacje. Zasady: js/kolej.js. Objaśnienia: js/opisy.js (temat „kolej”).
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, esc, narod, kasa, ilosc, temat, wykonaj } = WO.P, F = M.ZASADY.kolej, S = F.stacje, pr = (x, m = 0) => M.liczba(x * 100, m) + '%';
  let z = null, na = null;
  const koszt = k => `${kasa(k.pieniadze)}${Object.entries(k.sur || {}).map(([x, q]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${ilosc(x, q)}`).join('')}`;
  const daje = (s, m, r) => { const v = M.mocStacji(s, m, r); return !v ? '' : r === 'p' ? `PKB miasta +${pr(S.p.pkb * v)}` : r === 't' ? `towar i kopalnie +${pr(S.t.towar * v)}` : `mobilizacja +${pr(S.w.mobilizacja * v)}`; };
  WO.kolejHtml = function () {
    const s = UI.stan, ja = UI.ja, N = narod(ja), kk = M.kosztKolei(s, ja), linie = M.linieMiast(s, ja), miasta = M.miasta(s, ja).filter(m => !m.wl && !(m.za > 0)), niestac = kk && (N.skarb < kk.pieniadze || Object.entries(kk.sur).some(([x, q]) => N.sur[x] < q));
    if (!miasta.some(m => m.id === z)) z = (M.miastaBezLinii(s, ja)[0] || miasta[0] || {}).id;
    const mozliwe = miasta.filter(m => m.id !== z && !linie.some(([a, b]) => (a.id === z && b.id === m.id) || (b.id === z && a.id === m.id))).map(m => ({ m, k: M.kosztLinii(s, ja, z, m.id) })).sort((a, b) => a.k.pieniadze - b.k.pieniadze);
    if (!mozliwe.some(x => x.m.id === na)) na = (mozliwe[0] || { m: {} }).m.id;
    const kl = mozliwe.length ? M.kosztLinii(s, ja, z, na) : null, bl = kl && M.bladLinii(s, ja, z, na);
    const stacja = (m, r) => { const p = (m.sk || {})[r] || 0, k = M.kosztStacji(s, ja, m, r), b = M.bladStacjiKolei(s, ja, m.id, r); return `<td><div class="ko-stacja"><span class="ko-poz" aria-label="poziom ${p}">${[1, 2, 3].map(i => `<i class="${i <= p ? 'jest' : ''}"></i>`).join('')}</span>${daje(s, m, r) ? `<small class="zielony">${daje(s, m, r)}</small>` : ''}${k ? `<button class="maly" data-stacja="${m.id}|${r}" ${b ? 'disabled' : ''} title="${esc(b || '')}">${p ? '⬆ Rozbuduj' : 'Zbuduj'} <small>${koszt(k)}</small></button>` : '<small class="wyciszony">najwyższy poziom</small>'}</div></td>`; };
    return `<h3 class="sekcja">🚆 Tory ${temat('kolej', 'Kolej i porty')}</h3><div class="szansa"><b>Poziom ${N.kolej || 0} z ${F.max}</b>${M.poziomKolei(N) ? '' : ' <span class="czerwony">kolej stoi</span>'}
        <span class="kr-skutki" style="margin:6px 0"><span class="dobry">PKB +${pr(F.pkb[M.poziomKolei(N)])}</span><span class="dobry">mobilizacja ×${M.liczba(M.premiaMobilizacji(N), 2)}</span><span class="dobry">podwójna dostawa ${pr(M.poziomKolei(N) ? F.dostawa[M.poziomKolei(N)] + M.premiaDostawKolei(N) : 0, 1)}</span>${N.stW ? `<span class="dobry">zaopatrzenie frontu +${M.liczba(M.zaopatrzenieStacji(N), 1)}</span>` : ''}</span>
        ${kk ? `<button class="maly glowny" data-tory ${niestac ? 'disabled' : ''}>⬆ Poziom ${kk.poziom} <small>${koszt(kk)} · PKB +${pr(F.pkb[kk.poziom])}</small></button>` : '<span class="wyciszony">najwyższy poziom</span>'}</div>
      <h3 class="sekcja">🛤️ Linie <small class="wyciszony">${linie.length}</small></h3>${linie.length ? `<div class="wp-cechy">${linie.map(([a, b]) => `<span>${esc(a.n)} – ${esc(b.n)}</span>`).join('')}</div>` : ''}
      ${kl ? `<div class="rzad" style="margin-top:8px"><select id="ko-z" aria-label="Pierwsze miasto">${miasta.map(m => `<option value="${m.id}" ${m.id === z ? 'selected' : ''}>${esc(m.n)}${M.linieWMiescie(s, m) ? '' : ' (bez linii)'}</option>`).join('')}</select><span>–</span><select id="ko-na" aria-label="Drugie miasto">${mozliwe.map(x => `<option value="${x.m.id}" ${x.m.id === na ? 'selected' : ''}>${esc(x.m.n)} · ${kasa(x.k.pieniadze)}${x.k.prom ? ' · prom' : ''}</option>`).join('')}</select><button class="maly glowny" data-linia ${bl ? 'disabled' : ''}>Zbuduj linię <small>${koszt(kl)}</small></button>${bl ? `<small class="wp-powod">${esc(bl)}</small>` : ''}</div>` : '<div class="wyciszony">Wszystkie miasta są połączone.</div>'}
      <h3 class="sekcja">🚉 Stacje</h3>${WO.P.grupyKrajow('kolej', miasta, l => `<div class="tabela-przewin"><table class="tabela ko-tabela"><thead><tr><th>Miasto</th>${M.STACJE.map(r => `<th>${S[r].ikona} ${S[r].nazwa}</th>`).join('')}</tr></thead><tbody>${l.map(m => { const l = M.linieWMiescie(s, m); return `<tr><td><b>${esc(m.n)}</b><div class="opis">${l ? `linii: ${l}` : '<span class="czerwony">bez linii</span>'}</div></td>${M.STACJE.map(r => stacja(m, r)).join('')}</tr>`; }).join('')}</tbody></table></div>`, l => `${WO.P.ileMiast(l.length)} · stacji ${l.reduce((a, m) => a + Object.values(m.sk || {}).filter(x => x > 0).length, 0)}`)}`;
  };
  WO.obsluzKolej = function (o, po) {
    WO.P.obsluzGrupy(o);
    const a = o.querySelector('#ko-z'), b = o.querySelector('#ko-na'), t = o.querySelector('[data-tory]'), l = o.querySelector('[data-linia]');
    if (a) a.onchange = () => { z = a.value; na = null; po(); }; if (b) b.onchange = () => { na = b.value; po(); };
    if (t) t.onclick = () => { wykonaj({ typ: 'kolej' }); po(); }; if (l) l.onclick = () => { wykonaj({ typ: 'linia', a: z, b: na }); z = null; po(); };
    o.querySelectorAll('[data-stacja]').forEach(x => x.onclick = () => { const [m, r] = x.dataset.stacja.split('|'); wykonaj({ typ: 'stacja', m, r }); po(); });
  };
});
