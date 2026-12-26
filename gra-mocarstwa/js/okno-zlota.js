// ============================================================================
//  MOCARSTWA – okno złota na czas kryzysu (Sklep → Surowce): działania i waluta oparta na złocie
//  Zasady: js/zloto.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, narod, surowiec, ilosc } = WO.P, json = WO.pom.json, F = M.ZASADY.zloto, wyb = {};
  const skutki = mod => `<span class="kr-skutki">${M.opisSkutkow(mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('')}</span>`;
  const opcje = (k, T) => { const s = UI.stan, ja = UI.ja; return T.cele ? T.cele(s, ja).map(x => [x, narod(x).nazwa]) : T.wybor === 'surowiec' ? M.KOPALINY.concat(M.MATERIALY).filter(x => x !== 'zloto' && M.jestSurowiec(s, x)).map(x => [x, `${M.SUROWCE[x].nazwa} (masz ${ilosc(x, narod(ja).sur[x])})`]) : T.wybor === 'sprzet' ? M.sprzetZaZloto(s, ja).map(x => [x.typ, `${M.nazwaSprzetu(s, x.typ)} +${x.ile}`]) : null; };
  // powrot = co pokazać po udanej akcji
  WO.zlotoHtml = () => {
    const s = UI.stan, ja = UI.ja, Q = F.waluta, wl = M.walutaZlota(s, ja), pan = M.panikaZlota(s, ja), bw = wl ? '' : M.bladWaluty(s, ja), pok = Math.round(M.pokrycieZlota(s, ja) * 100);
    const karta = ([k, T]) => {
      const zam = T.kiedy(s, ja), l = zam ? null : opcje(k, T), pole = T.cele || T.wybor === 'wrog' ? 'cel' : 's'; if (l && !l.some(x => x[0] === wyb[k])) wyb[k] = (l[0] || [])[0];
      const a = Object.assign({ typ: 'zloto', co: k }, l ? { [pole]: wyb[k] } : {}), b = zam ? '' : M.bladZlota(s, ja, k, a);
      return `<div class="kr-karta ${zam ? 'zl-zamknieta' : 'zl-czynna'}"><b>${T.ikona} ${esc(T.nazwa)}</b><span>${esc(T.op(s, ja))}</span>${zam ? `<small class="wyciszony">${esc(zam)}</small>` : `${l ? `<select data-zl-wybor="${k}" aria-label="${esc(T.nazwa)}">${l.map(([v, n]) => `<option value="${v}" ${v === wyb[k] ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}<button class="maly glowny" data-wp='${json(a)}' ${b ? 'disabled' : ''}>${surowiec('zloto')} ${ilosc('zloto', M.cenaZlota(s, ja, k, a))}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}`}</div>`;
    };
    const gr = {}; for (const x of Object.entries(M.ZLOTO_KRYZYS)) (gr[x[1].grupa] = gr[x[1].grupa] || []).push(x);
    return `<h3 class="sekcja">🥇 Złoto na czas kryzysu ${temat('zloto')}</h3>${Object.entries(gr).map(([g, l]) => `<h4 class="zl-grupa">${esc(g)}</h4><div class="kr-karty">${l.map(karta).join('')}</div>`).join('')}
      <h4 class="zl-grupa">Waluta na złocie</h4><div class="kr-karta ${wl ? 'dziala' : ''}"><b>🥇 ${wl ? 'Obowiązuje' : pan ? `Panika w bankach, jeszcze ${pan} ${WO.P.tury(pan)}` : 'Nie obowiązuje'}</b>${skutki(pan ? Q.strach.mod : Q.mod)}<span>Inflacja <b class="${pan ? 'czerwony' : 'zielony'}">${pan ? '+' + Q.strach.inflacja : '−' + Math.abs(Q.inflacja)} pkt</b> · rezerwa <b class="${wl && pok < Q.panika * 100 + 7 ? 'czerwony' : ''}">${pok}%</b>, panika poniżej ${Math.round(Q.panika * 100)}%</span>
        <button class="maly ${wl ? '' : 'glowny'}" data-wp='${json({ typ: 'zloto', co: 'waluta', wl: !wl })}' ${bw ? 'disabled' : ''}>${wl ? 'Zrezygnuj' : 'Wprowadź'}</button>${bw ? `<small class="wp-powod">${esc(bw)}</small>` : ''}</div>`;
  };
  WO.obsluzZloto = (o, powrot) => { o.querySelectorAll('[data-zl-wybor]').forEach(q => q.onchange = () => { wyb[q.dataset.zlWybor] = q.value; powrot(); }); };
});
