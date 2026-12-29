// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: wolne pola i budynki na karcie miejsca, przegląd baz wojskowych
//  Zasady: js/ekspansja-pola.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, temat, esc, kasa, surowiec } = P, X = WO.eks, F = M.ZASADY.ekspansja.pola, { akcja, powod, t, eks, kto } = X;
  let otwarte = null;   // „sektor” z rozwiniętą listą budynków do postawienia
  const km = x => `${M.liczba(x, 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} km`;
  // co daje budynek na danym poziomie
  const daje = (id, r, p) => {
    const s = UI.stan, ja = UI.ja, B = M.danePola(s, ja, id, r, p), w = [];
    if (B) w.push(`<span class="dobry">siła wojska +${Math.round(B.sila * 100)}% do ${km(B.km)}</span>`, `<span class="dobry">trudniejszy desant na to miejsce</span>`);
    if (r === 'radar') w.push(`<span class="dobry">tarcza antyrakietowa +${Math.round(F.radar.tarcza[p] * 100)} pkt</span>`); if (r === 'port' && M.SEKTORY[id].akw) w.push(`<span class="dobry">siła w akwenie +${M.liczba(F.port * p, 1)}</span>`);
    return `<span class="kr-skutki">${X.korzysc(M.korzyscPola(s, ja, id, r, p))}${w.join('')}</span>`;
  };
  const cena = c => `${kasa(c.pieniadze)} · ${t(c.tury)}`, mat = c => Object.entries(c.sur).map(([k, q]) => `<span class="${c.brak[k] ? 'czerwony' : ''}">${surowiec(k)} ${M.ilosc(k, q)}</span>`).join(' ');
  const mojBudynek = (id, b) => {
    const s = UI.stan, ja = UI.ja, B = M.POLA_EKS[b.t], p = M.poziomPola(s, ja, id, b.t), c = b.p < 3 && !b.za && M.cenaPola(s, ja, id, b.t), bl = c && M.bladPola(s, ja, id, b.t);
    return `<div class="ek-pole moje"><b>${B.ikona} ${esc(B.nazwa)} ${X.kropki(b.za ? b.p - 1 : b.p)}</b>${p ? daje(id, b.t, p) : ''}${b.za ? `<small class="zloty">🚧 Poziom ${b.p}: jeszcze ${t(b.za)}</small>` : c ? akcja(eks('pole', { s: id, b: b.t }), `Rozbuduj <small>${cena(c)}</small>`, bl) + powod(/pieni/.test(bl || '') ? '' : bl) : ''}
      <button class="maly ek-zburz" data-wp='${WO.pom.json(eks('zburz', { s: id, b: b.t }))}' data-pytaj="Zburzyć: ${esc(B.nazwa.toLowerCase())}? Pieniądze nie wracają." data-tak="Zburz" title="Zburz i zwolnij pole" aria-label="Zburz">✕</button></div>`;
  };
  X.karta.push((id, S, poz) => {
    const s = UI.stan, ja = UI.ja; if (!S.pola) return ''; const l = M.budynkiPola(s, id), moje = l.filter(b => b.n === ja), obce = l.filter(b => b.n !== ja), wolne = M.wolnePola(s, id), lim = M.limitPol(s, ja, id), moge = poz && wolne && moje.length < lim;
    const kratki = Array.from({ length: S.pola }, (_, i) => { const b = l[i]; return `<i class="${b ? (b.n === ja ? 'moje' : 'obce') : ''}" title="${b ? `${esc(M.POLA_EKS[b.t].nazwa)}: ${esc(s.narody[b.n].nazwa)}` : 'wolne pole'}">${b ? M.POLA_EKS[b.t].ikona : ''}</i>`; }).join('');
    const lista = moge && otwarte === id ? M.rodzajePola(s, id).filter(r => !M.budynekPola(s, ja, id, r)).map(r => { const c = M.cenaPola(s, ja, id, r), b = M.bladPola(s, ja, id, r), B = M.POLA_EKS[r]; return `<div class="ek-pole"><b>${B.ikona} ${esc(B.nazwa)}</b>${daje(id, r, 1)}<small class="ek-mat">Materiały: ${mat(c)}</small>${akcja(eks('pole', { s: id, b: r }), `Zbuduj <small>${cena(c)}</small>`, b, 'glowny')}${powod(/pieni/.test(b || '') ? '' : b)}</div>`; }).join('') : '';
    return `<div class="ek-pola"><span class="ek-kratki">Pola ${kratki} <small class="wyciszony">wolne ${wolne} z ${S.pola}</small></span>${moje.map(b => mojBudynek(id, b)).join('')}${obce.length ? `<small class="wyciszony">Budynki innych: ${obce.map(b => `${M.POLA_EKS[b.t].ikona} ${kto(b.n)}`).join(', ')}</small>` : ''}
      ${moge ? `<button class="maly" data-pola="${id}" aria-expanded="${otwarte === id}">${otwarte === id ? 'Zwiń ▴' : 'Postaw budynek ▾'}</button>${lista}` : poz && wolne && poz < 3 ? '<small class="wyciszony">Więcej pól po rozbudowie placówki</small>' : ''}</div>`;
  });
  X.po.push(o => o.querySelectorAll('[data-pola]').forEach(b => b.onclick = () => { otwarte = otwarte === b.dataset.pola ? null : b.dataset.pola; WO.ekspansja(); }));

  X.przeglad.push(() => {
    const s = UI.stan, ja = UI.ja, l = M.bazyEkspansji(s, ja), pola = M.placowkiEkspansji(s, ja).flatMap(id => M.budynkiPola(s, id).filter(b => b.n === ja)); if (!pola.length) return '';
    const ile = {}; for (const b of pola) ile[b.t] = (ile[b.t] || 0) + 1;
    return `<h3 class="sekcja">Budynki na polach ${temat('polaEks')}</h3><div class="wp-cechy">${Object.entries(ile).map(([r, q]) => `<span>${M.POLA_EKS[r].ikona} ${esc(M.POLA_EKS[r].nazwa)} <b>${q}</b></span>`).join('')}</div>
      ${l.length ? `<div class="wp-cechy">${l.map(b => `<span>🪖 ${esc(M.SEKTORY[b.id].nazwa)}: siła <b class="zielony">+${Math.round(b.sila * 100)}%</b> do ${km(b.km)}</span>`).join('')}</div>` : ''}`;
  });
});
