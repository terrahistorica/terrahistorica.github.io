// ============================================================================
//  MOCARSTWA – okno „Broń naftowa” (Kraj → Broń naftowa): cena ropy na świecie i odcinanie dostaw
//  Zasady: js/umiejetnosci.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa } = WO.P, json = WO.pom.json, F = M.ZASADY.bronNaftowa, proc = v => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
  let cel = null;
  WO.zakladkiKraju.push({ id: 'ropa', nazwa: '🛢️ Broń naftowa', ukryta: () => !M.zd(UI.stan, UI.ja).bronNaftowa || !M.mocarstwo(UI.stan, UI.ja), html: () => {
    const s = UI.stan, ja = UI.ja, v = M.cenaRopySterowana(s), b = M.bladRopy(s, ja, 'cena'), kand = Object.keys(s.narody).filter(x => x !== ja && narod(x).zyje && M.mocarstwo(s, x)).sort((x, y) => M.relacja(s, ja, x) - M.relacja(s, ja, y)), od = kand.filter(x => M.odcietyOdRopy(s, x));
    if (!kand.includes(cel) || od.includes(cel)) cel = kand.find(x => !od.includes(x)) || null; const bo = M.bladRopy(s, ja, 'odetnij', cel), Q = F.odciecie;
    return `<h3 class="sekcja">Cena ropy na świecie ${temat('bronNaftowa')}</h3><div class="wp-cechy"><span>Teraz <b>${Math.round(M.cenaSwiata(s, 'ropa') * 100)}%</b> zwykłej ceny</span><span>Twój zysk <b class="zielony">${kasa(M.dochodZRopy(s, ja))}</b> na turę</span></div>
      <div class="ok-wybor">${[[-1, 'Obniż'], [0, 'Zwykła'], [1, 'Podnieś']].map(([x, n]) => `<button class="maly ${v === x ? 'glowny' : ''}" data-wp='${json({ typ: 'ropa', co: 'cena', v: x })}' ${v === x || b ? 'disabled' : ''} title="${esc(b || '')}">${n}<small>${x ? `cena ${proc(F.ropa[x + 1])}, relacje ${F.relacje[x + 1] > 0 ? '+' : '−'}1 na turę` : 'bez zmian'}</small></button>`).join('')}</div>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}
      <h3 class="sekcja">Odetnij ropę</h3>${od.length ? `<div class="sat-rozkazy">${od.map(x => `<button class="maly" data-wp='${json({ typ: 'ropa', co: 'przywroc', cel: x })}'>${kropka(narod(x).kolor)}${esc(narod(x).nazwa)} <small>przywróć dostawy</small></button>`).join('')}</div>` : ''}
      ${cel ? `<div class="rzad"><select data-ropa-cel aria-label="Państwo">${kand.filter(x => !od.includes(x)).map(x => `<option value="${x}" ${x === cel ? 'selected' : ''}>${esc(narod(x).nazwa)} (relacje ${M.relacja(s, ja, x)})</option>`).join('')}</select><button class="maly wojna" data-wp='${json({ typ: 'ropa', co: 'odetnij', cel })}' ${bo ? 'disabled' : ''}>🛢️ Odetnij <small>${Q.tury} tur, relacje −${Q.relacje}</small></button>${bo ? `<small class="wp-powod">${esc(bo)}</small>` : ''}</div>` : ''}`;
  }, po: o => { const x = o.querySelector('[data-ropa-cel]'); if (x) x.onchange = () => { cel = x.value; WO.krajOkno('ropa'); }; } });
});
