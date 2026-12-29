// ============================================================================
//  MOCARSTWA – okno „Sojusznicy” (Dyplomacja → Sojusznicy): więzi z sojusznikami i satelitami, co kończy sojusz
//  Zasady: js/wiezi.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa } = WO.P, json = WO.pom.json, F = M.ZASADY.wiezi, D = F.dzialania, POLE = n => `${kropka(narod(n).kolor)}${esc(narod(n).nazwa)}`;
  let kto = null;
  if (WO.okna) { WO.okna.sojusznicy = () => WO.rywale('sojusznicy'); WO.okna.satelita = a => WO.satelita(a); }   // podpowiedzi doradcy
  WO.zakladkiRywali.push({ id: 'sojusznicy', nazwa: 'Sojusznicy', temat: 'wiezi', jest: () => M.mocarstwo(UI.stan, UI.ja), html: () => {
    const s = UI.stan, ja = UI.ja, l = M.bliscy(s, ja), O = F.oslabia;
    const zasady = `<h3 class="sekcja">Co kończy sojusz ${temat('koniecSojuszu')}</h3><div class="wp-cechy tp-lista">${['atak na jego satelitę', 'wykryta tajna operacja', 'pomoc jego wrogowi', 'sankcje na niego', 'zajęcie jego placówki'].map(x => `<span class="czerwony">${x}</span>`).join('')}</div>
      <h3 class="sekcja">Co go osłabia</h3><div class="wp-cechy tp-lista">${[['atak na kraj pod jego wpływem', `do −${Math.round(100 * O.wplyw)}`], ['odmowa pomocy w wojnie', `−${M.ZASADY.prosbaSoj.wojna}`], ['przyjaźń z jego wrogiem', `−${O.przyjazn}`], ['podbieranie wpływów', `−${O.podbieranie} do −${O.wrogie}`], ['zerwana umowa lub kontrakt', `−${O.umowa}`]].map(([a, b]) => `<span>${a} <b class="czerwony">${b}</b></span>`).join('')}<span>Sojusznik odchodzi poniżej <b class="czerwony">${F.odejscie}</b></span></div>`;
    if (!l.length) return `<p class="wyciszony">Nie masz sojuszników ani satelitów.</p>${zasady}`;
    if (!l.includes(kto)) kto = l.slice().sort((a, b) => M.relacja(s, ja, a) - M.relacja(s, ja, b))[0];
    const k = kto, sat = M.jestPatronem(s, ja, k), rel = M.relacja(s, ja, k), w = M.wiez(s, ja, k) || {}, zm = v => (v > 0 ? '+' : '−') + Math.abs(v), ziemie = M.ziemieDoOddania(s, ja, k);
    const wojna = M.wrogowie(s, k).filter(x => !M.wWojnie(s, ja, x));
    return `<div class="zakladki">${l.map(x => { const r = M.relacja(s, ja, x); return `<button data-wz-kto="${x}" class="${x === k ? 'aktywna' : ''}">${POLE(x)} <small class="${r < 0 ? 'czerwony' : 'zielony'}">${r > 0 ? '+' : ''}${r}</small></button>`; }).join('')}</div>
      <div class="wp-cechy"><span>${sat ? '⛓ Satelita' : '🤝 Sojusznik'}</span><span>Relacje <b class="${rel < 0 ? 'czerwony' : 'zielony'}">${rel > 0 ? '+' : ''}${rel}</b></span>${sat ? `<span>Opór <b>${Math.round(M.nakazy(s, ja, k).op)}</b></span>` : ''}${w.inw ? `<span>Wspólne inwestycje <b>${w.inw} / ${F.inwestycje.max}</b> <small class="zielony">${sat ? `opór ${w.inw * F.inwestycje.opor}` : `relacje +${w.inw * F.inwestycje.relacje}`} na turę</small></span>` : ''}${w.gw ? `<span>🛡️ Gwarancja do tury <b>${w.gw.do}</b></span>` : ''}</div>
      ${w.gw && wojna.length ? `<div class="szansa czerwony">⚠ ${esc(narod(k).nazwa)} walczy (${wojna.map(x => esc(narod(x).nazwa)).join(', ')}). Obiecana obrona: bez pomocy relacje −${F.gwarancja.zlamana}.</div>` : ''}
      <div class="kr-karty wp-forma">${Object.entries(D).map(([co, X]) => { const b = M.bladWiezi(s, ja, k, co), zysk = sat ? `opór ${zm(X.opor)}` : `relacje ${zm(X.relacje)}`, dop = X.inw ? `, na stałe ${sat ? `opór ${F.inwestycje.opor}` : `relacje +${F.inwestycje.relacje}`} na turę` : co === 'ziemia' && !sat ? ` (jego dawna: +${X.wlasna})` : co === 'gwarancja' ? `, ${X.tury} tur` : '';
        return `<div class="kr-karta wp-form"><b>${X.ikona} ${esc(X.nazwa)}</b><small>${zysk}${dop}</small>${co === 'ziemia' && ziemie.length ? `<select data-pole="t" aria-label="Ziemia">${ziemie.map(t => `<option value="${t}">${esc(M.nazwaT(s, t))}${s.t[t].r === k ? ' (jego dawna)' : ''}</option>`).join('')}</select>` : ''}
          <button class="maly glowny" data-wp='${json({ typ: 'wiez', co, cel: k })}' ${b ? 'disabled' : ''} ${co === 'ziemia' ? `data-pytaj="${esc(`Oddać ziemię państwu ${narod(k).nazwa}?`)}" data-tak="Oddaj"` : ''}>${co === 'ziemia' ? 'Oddaj' : kasa(M.cenaWiezi(s, ja, co))}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; }).join('')}</div>${zasady}`;
  }, po: o => o.querySelectorAll('[data-wz-kto]').forEach(b => b.onclick = () => { kto = b.dataset.wzKto; WO.rywale('sojusznicy'); }) });
});
