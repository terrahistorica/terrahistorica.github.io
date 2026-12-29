// ============================================================================
//  MOCARSTWA – okno „Niezależność” (Gospodarka → Niezależność): pośrednicy, fabryki zastępcze, odwilż, blok handlowy, opłacane rządy
//  Zasady: js/niezaleznosc.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa, surowiec, ilosc } = WO.P, json = WO.pom.json, F = M.ZASADY.samodzielnosc, proc = v => Math.round(v * 100) + '%', POLE = n => `${kropka(narod(n).kolor)}${esc(narod(n).nazwa)}`;
  const guzik = (a, tresc, b, klasa = '', pytaj, tak) => `<button class="maly ${klasa}" data-wp='${json(a)}' ${b ? 'disabled' : ''} title="${esc(b || '')}" ${pytaj ? `data-pytaj="${esc(pytaj)}" data-tak="${esc(tak)}"` : ''}>${tresc}</button>`, powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : '');
  let sur = null, ile = 5, rzad = null;
  // karta opłacanego rządu (tu i w oknie wpływów)
  WO.rzadHtml = function (k) {
    const s = UI.stan, ja = UI.ja;
    if (M.kupiony(s, ja, k)) { const bb = M.bladBazyRzadu(s, ja, k); return `<div class="kr-karta dziala"><b>💼 ${POLE(k)}</b><small>Rata <b>${kasa(M.rataRzadu(s, ja, k))}</b> na turę · ujawnienie <b class="czerwony">${proc(M.ryzykoUjawnienia(s, ja, k))}</b> na turę</small><span class="rzad">${guzik({ typ: 'rzad', co: 'baza', cel: k }, `Baza <small>${kasa(M.kosztBazy(s, ja))}</small>`, bb)}${guzik({ typ: 'rzad', co: 'zerwij', cel: k }, 'Koniec wypłat', '')}</span>${powod(bb)}</div>`; }
    const b = M.bladKupnaRzadu(s, ja, k); return `<div class="kr-karta"><b>💼 ${POLE(k)}</b><small>Szansa <b>${proc(M.szansaKupnaRzadu(s, ja, k))}</b> · rata <b>${kasa(M.rataRzadu(s, ja, k))}</b> na turę · ujawnienie <b>${proc(M.ryzykoUjawnienia(s, ja, k))}</b> na turę</small>${guzik({ typ: 'rzad', co: 'kup', cel: k }, `Przekup rząd <small>${kasa(M.cenaRzadu(s, ja, k))}</small>`, b, 'glowny')}${powod(b)}</div>`;
  };
  WO.sekcje.push({ html: k => (M.mocarstwo(UI.stan, UI.ja) && k !== UI.ja ? `<h3 class="sekcja">Rząd na twojej liście płac ${temat('przekupionyRzad')}</h3><div class="kr-karty">${WO.rzadHtml(k)}</div>` : '') });
  const z = WO.zakladkiGospodarki;
  z.push({ id: 'niezaleznosc', nazwa: '🧱 Niezależność', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja); if (!M.mocarstwo(s, ja)) return '<p class="wyciszony">Tylko dla mocarstw.</p>';
    const S = Object.keys(M.SUROWCE).filter(x => M.jestSurowiec(s, x)); if (!S.includes(sur)) sur = S.slice().sort((a, b) => !!M.SUROWCE[a].spec - !!M.SUROWCE[b].spec || (N.sur[a] || 0) - (N.sur[b] || 0))[0];
    const zost = M.zostaloUPosrednika(s, ja, sur), q = Math.max(1, Math.min(ile, zost || 1)), bp = M.bladPosrednika(s, ja, sur, q), st = (N.posS || {})[sur], stale = Object.entries(N.posS || {});
    const kup = M.kupioneRzady(s, ja), kand = Object.keys(s.narody).filter(k => k !== ja && narod(k).zyje && !kup.includes(k) && !M.jestPatronem(s, ja, k) && narod(k).gracz !== 'czlowiek').sort((a, b) => narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl')); if (!kand.includes(rzad)) rzad = kand[0];
    const od = M.odwilz(s, ja), blok = M.maBlok(s, ja), cz = M.czlonkowieBloku(s, ja), pr = M.premiaBloku(s, ja), bb = M.bladBloku(s, ja);
    return `<h3 class="sekcja">📦 Pośrednicy ${temat('posrednicy')}</h3>
      <div class="rzad"><select data-ni-sur aria-label="Surowiec">${S.map(x => `<option value="${x}" ${x === sur ? 'selected' : ''}>${esc(M.SUROWCE[x].nazwa)} (masz ${ilosc(x, N.sur[x] || 0)})</option>`).join('')}</select>${[1, 5, 10, 20, 30].filter(x => x <= M.limitPosrednika(sur)).concat(M.SUROWCE[sur].spec ? [3] : []).map(x => `<button class="maly ${x === Math.min(ile, M.limitPosrednika(sur)) ? 'glowny' : ''}" data-ni-ile="${x}">${ilosc(sur, x)}</button>`).join('')}</div>
      <div class="rzad">${guzik({ typ: 'posrednik', s: sur, ile: q }, `Kup ${ilosc(sur, q)} <small>${kasa(M.kosztPosrednika(s, ja, sur, q))}</small>`, bp, 'glowny')}${st ? guzik({ typ: 'posrednik', s: sur, stale: 0 }, `Odwołaj stałe: ${ilosc(sur, st)}`, '') : guzik({ typ: 'posrednik', s: sur, stale: Math.min(ile, M.limitPosrednika(sur)) }, `Kupuj co turę: ${ilosc(sur, Math.min(ile, M.limitPosrednika(sur)))}`, '')}<small class="wyciszony">w tej turze zostało ${ilosc(sur, zost)}</small>${powod(bp)}</div>
      ${stale.length ? `<div class="wp-cechy">${stale.map(([x, v]) => `<span>${surowiec(x)} co turę <b>${ilosc(x, v)}</b></span>`).join('')}</div>` : ''}
      <h3 class="sekcja">🏭 Fabryki zastępcze ${temat('fabrykiZastepcze')}</h3>${N.zsynStop ? '<p class="czerwony">⚠ Fabryki stoją: brakuje pieniędzy na utrzymanie.</p>' : ''}
      <div class="kr-karty">${Object.entries(M.FABRYKI_ZASTEPCZE).filter(([f]) => Object.keys(M.dajeZastepcza(s, f)).length).map(([f, X]) => { const p = M.poziomZastepczej(s, ja, f), b = M.bladZastepczej(s, ja, f), daje = v => Object.entries(M.dajeZastepcza(s, f, v)).map(([x, i]) => `${surowiec(x)} ${ilosc(x, i)}`).join(' ');
        return `<div class="kr-karta ${p ? 'dziala' : ''}"><b>${X.ikona} ${esc(X.nazwa)}</b><small>Poziom <b>${p} / ${F.zast.max}</b>${p ? ` · utrzymanie <b>${kasa(M.utrzymanieZastepczej(s, ja, f))}</b> na turę` : ''}</small><small>${p ? 'Daje' : 'Poziom 1 daje'} na turę: ${daje(p || 1)}${p ? '' : ` · utrzymanie ${kasa(M.utrzymanieZastepczej(s, ja, f, 1))}`}</small><span class="rzad">${guzik({ typ: 'zastepcza', f, co: 'buduj' }, `${p ? 'Rozbuduj' : 'Zbuduj'} <small>${kasa(M.kosztZastepczej(s, ja, f))}</small>`, b, 'glowny')}${p ? guzik({ typ: 'zastepcza', f, co: 'zamknij' }, 'Zmniejsz', '') : ''}</span>${powod(b)}</div>`; }).join('')}</div>
      <h3 class="sekcja">🕊️ Odwilż ${temat('odwilz')}</h3><div class="tp-budzet">${['Brak', 'Mała', 'Średnia', 'Duża'].map((n, i) => `<button class="maly ${i === od ? 'glowny' : ''}" data-wp='${json({ typ: 'odwilz', b: i })}' ${i === od ? 'disabled' : ''}>${n}<small>${i ? `${kasa(M.kosztOdwilzy(s, ja, i))} · relacje +${i}` : 'bez kosztu'}</small></button>`).join('')}</div>
      <h3 class="sekcja">🧱 Blok handlowy ${temat('blokHandlowy')}</h3>
      <div class="wp-cechy"><span>Państwa: <b>${cz.length}</b>${cz.length ? ` <small class="wyciszony">${cz.slice(0, 8).map(x => esc(narod(x).nazwa)).join(', ')}${cz.length > 8 ? '…' : ''}</small>` : ''}</span>${blok ? `<span>Skutki sankcji <b class="zielony">−${proc(pr.sankcje)}</b></span><span>Podatki <b class="zielony">+${proc(pr.podatki)}</b></span>` : `<span>Za każde państwo: skutki sankcji <b>−${proc(F.blok.sankcje)}</b>, podatki <b>+${proc(F.blok.podatki)}</b></span>`}<span>Kontrakty w bloku <b>−${proc(F.blok.taniej)}</b></span></div>
      <div class="rzad">${blok ? guzik({ typ: 'blokHandlowy', co: 'rozwiaz' }, 'Rozwiąż blok', '', 'wojna', 'Rozwiązać blok handlowy?', 'Rozwiąż') : guzik({ typ: 'blokHandlowy', co: 'zaloz' }, `Załóż blok <small>${kasa(M.kosztBloku(s, ja))}</small>`, bb, 'glowny') + powod(bb)}</div>
      <h3 class="sekcja">💼 Rządy na twojej liście płac (${kup.length} / ${F.kupno.max}) ${temat('przekupionyRzad')}</h3>
      ${kand.length ? `<div class="rzad"><select data-ni-rzad aria-label="Państwo">${kand.map(x => `<option value="${x}" ${x === rzad ? 'selected' : ''}>${esc(narod(x).nazwa)} (relacje ${M.relacja(s, ja, x)})</option>`).join('')}</select></div>` : ''}<div class="kr-karty">${(rzad ? [rzad] : []).concat(kup).map(WO.rzadHtml).join('')}</div>`;
  }, po: o => {
    const a = o.querySelector('[data-ni-sur]'), b = o.querySelector('[data-ni-rzad]'); if (a) a.onchange = () => { sur = a.value; if (ile > M.limitPosrednika(sur)) ile = M.limitPosrednika(sur); WO.gospodarka(); }; if (b) b.onchange = () => { rzad = b.value; WO.gospodarka(); };
    o.querySelectorAll('[data-ni-ile]').forEach(x => x.onclick = () => { ile = +x.dataset.niIle; WO.gospodarka(); });
  } });
});
