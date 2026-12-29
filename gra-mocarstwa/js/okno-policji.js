// ============================================================================
//  MOCARSTWA – okno „Tajna policja” (Kraj → Tajna policja) i te same rozkazy w oknach satelity i okupacji
//  Zasady: js/wladza.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa } = WO.P, json = WO.pom.json, F = M.ZASADY.wladza, proc = v => Math.round(v * 100) + '%', zn = v => `${v > 0 ? '+' : '−'}${M.liczba(Math.abs(v), 1)}`;
  const NAZWY = ['Brak', 'Mała', 'Średnia', 'Duża', 'Ogromna'], POLE = n => `${kropka(narod(n).kolor)}${esc(narod(n).nazwa)}`;
  let cel = null;
  const skutek = (R, r) => [r !== 'kraj' && R.opor ? `opór ${zn(R.opor)}` : '', r !== 'kraj' && R.coTure ? `opór ${zn(R.coTure)} na turę${R.tury ? ` (${R.tury} t.)` : ''}` : '', r === 'kraj' && R.poparcie ? `poparcie ${zn(R.poparcie * 5)}%` : '',
    r === 'kraj' && R.nazwa === 'Inwigilacja' ? `śledztwa +1 (${R.tury} t.)` : '', r === 'kraj' && /Czystka|Aresztowania/.test(R.nazwa) ? 'rozbija obcą opozycję' : '', r !== 'kraj' && R.swiat ? `świat −${R.swiat}` : ''].filter(Boolean).join(', ');
  // rozkazy dla jednego miejsca: własny kraj, satelita albo ziemie okupowane
  WO.rozkazyPolicji = function (k, r) {
    const s = UI.stan, ja = UI.ja;
    return `<div class="sat-rozkazy tp-rozkazy">${Object.entries(F.rozkazy).filter(([, R]) => R.gdzie.includes(r)).map(([co, R]) => { const b = M.bladRozkazu(s, ja, co, k), grozny = co === 'czystka';
      return `<div class="sat-rozkaz"><button class="maly ${grozny ? 'wojna' : ''}" data-wp='${json({ typ: 'policja', co, cel: k })}' ${b ? 'disabled' : ''} title="${esc(b || '')}" ${grozny ? `data-pytaj="${esc(`Czystka: ${narod(k).nazwa}?\n\n${skutek(R, r)}.`)}" data-tak="Czystka"` : ''}>${R.ikona} ${esc(R.nazwa)} <small>${kasa(M.cenaRozkazu(s, ja, co))} · ${skutek(R, r)}</small></button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; }).join('')}</div>`;
  };
  WO.budzetPolicji = function () {
    const s = UI.stan, ja = UI.ja, b = M.tajnaPolicja(s, ja), P = F.policja;
    return `<div class="tp-budzet">${NAZWY.map((n, i) => `<button class="maly ${i === b ? 'glowny' : ''}" data-wp='${json({ typ: 'policja', co: 'budzet', b: i })}' ${i === b ? 'disabled' : ''}>${n}<small>${i ? `${kasa(M.kosztPolicji(s, ja, i))} na turę` : 'bez kosztu'}</small></button>`).join('')}</div>
      <div class="wp-cechy"><span>Opór satelitów i zajętych ziem <b class="${b ? 'zielony' : ''}">${b ? `−${P.opor * b}` : '0'}</b> na turę</span><span>Wpływy za granicą <b class="${b ? 'zielony' : ''}">+${M.liczba(P.wplywy * b, 1)}%</b> na turę</span><span>Obca opozycja i przewrót <b class="${b ? 'zielony' : ''}">−${proc(P.oslona * b)}</b></span><span>Poparcie <b class="${b ? 'czerwony' : ''}">${b ? '−' + M.liczba(P.poparcie * b * 5, 1) : '0'}%</b></span><span>Rozkazy <b>${M.rozkazowPolicji(s, ja)} / ${F.naTure[b]}</b></span></div>`;
  };
  WO.zakladkiKraju.push({ id: 'policja', nazwa: '🕶️ Tajna policja', ukryta: () => !M.mocarstwo(UI.stan, UI.ja), html: () => {
    const s = UI.stan, ja = UI.ja, T = M.terenyPolicji(s, ja), Z = F.rozkazy.zamach, kand = Object.keys(s.narody).filter(x => x !== ja && narod(x).zyje && !M.zalezne(s, ja, x)).sort((a, b) => M.relacja(s, ja, a) - M.relacja(s, ja, b));
    if (!kand.includes(cel)) cel = kand[0]; const b = cel ? M.bladRozkazu(s, ja, 'zamach', cel) : 'Nie ma kogo wybrać.';
    return `<h3 class="sekcja">Budżet ${temat('tajnaPolicja')}</h3>${WO.budzetPolicji()}
      ${T.map(t => `<h3 class="sekcja">${t.r === 'kraj' ? 'Twój kraj' : `${POLE(t.k)} <small class="wyciszony">${t.r === 'sat' ? 'satelita' : `okupacja, ziem: ${t.ziem}`} · opór ${Math.round(t.op)}</small>`}</h3>${WO.rozkazyPolicji(t.k, t.r)}`).join('')}
      ${cel ? `<h3 class="sekcja">🗡️ Zamach na przywódcę</h3><div class="rzad"><select data-tp-cel aria-label="Państwo">${kand.map(x => `<option value="${x}" ${x === cel ? 'selected' : ''}>${esc(narod(x).nazwa)} (relacje ${M.relacja(s, ja, x)})</option>`).join('')}</select>
        <button class="maly wojna" data-wp='${json({ typ: 'policja', co: 'zamach', cel })}' ${b ? 'disabled' : ''} data-pytaj="${esc(`Zamach: ${narod(cel).nazwa}?\n\nWykryty: relacje −${Z.relacje}, świat −${Z.swiat}, powód do wojny.${M.traktat(s, ja, cel) ? ' To twój sojusznik: sojusz się skończy.' : ''}`)}" data-tak="Zamach">Zamach <small>${kasa(M.cenaRozkazu(s, ja, 'zamach'))}</small></button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>
      <div class="wp-cechy"><span>Szansa <b>${proc(M.szansaZamachuPolicji(s, ja, cel))}</b></span><span>Wykrycie <b class="czerwony">${proc(M.wykrycieZamachu(s, ja, cel))}</b></span><span>Udany: jego poparcie <b>−${M.liczba(Z.cel * 5, 1)}%</b>${M.malyKraj(s, cel) ? `, wpływy rywali <b>−${Z.wplywy}%</b>` : ''}</span></div>` : ''}`;
  }, po: o => { const x = o.querySelector('[data-tp-cel]'); if (x) x.onchange = () => { cel = x.value; WO.krajOkno('policja'); }; } });

  // ---- Okno satelity: kierunek rozwoju, policja, wkroczenie, placówki ----
  WO.satelitaWiecej = function (k) {
    const s = UI.stan, ja = UI.ja, kier = M.kierunekSatelity(s, ja, k), c = M.cenaKierunkuSat(s, ja), pl = s.eks ? M.placowkiEkspansji(s, k) : [], bw = M.bladNakazu(s, ja, k, 'wkrocz'), rel = M.relacja(s, ja, k), V = M.ZASADY.zaleznosc.wkroczenie;
    return `<h3 class="sekcja">Kierunek rozwoju ${temat('kierunekSatelity')} <small class="wyciszony">zmiana ${kasa(c)}</small></h3>
      <div class="kr-karty tp-kierunki">${Object.entries(M.KIERUNKI_SAT).map(([id, K]) => { const ma = kier && kier.co === id, b = M.bladKierunkuSat(s, ja, k, id); return `<div class="kr-karta ${ma ? 'dziala' : ''}"><b>${K.ikona} ${esc(K.nazwa)}</b><small>${ma ? `Poziom <b>${kier.poziom} / ${F.kierunki.max}</b>: ${kier.poziom ? K.opis(kier.poziom) : 'zaczyna w następnej turze'}` : `Poziom ${F.kierunki.max}: ${K.opis(F.kierunki.max)}`}</small>${ma ? '' : `<button class="maly" data-wp='${json({ typ: 'kierunekSat', cel: k, k: id })}' ${b ? 'disabled' : ''} title="${esc(b || '')}">Wybierz</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}`}</div>`; }).join('')}</div>
      <h3 class="sekcja">🕶️ Tajna policja ${temat('tajnaPolicja')}</h3>${M.mocarstwo(s, ja) ? WO.budzetPolicji() + WO.rozkazyPolicji(k, 'sat') : ''}
      ${pl.length ? `<h3 class="sekcja">🚩 Jego placówki ${temat('wywlaszczenie')}</h3>${WO.wywlaszczenieHtml(k)}` : ''}
      <h3 class="sekcja">🪖 Wkroczenie wojsk ${temat('wkroczenie')}</h3><div class="wp-cechy"><span>Kraj będzie <b>okupowany</b></span><span>Świat <b class="czerwony">−${M.protestWkroczenia(s, ja, k)}</b>${M.nakazy(s, ja, k).op > V.bunt ? ' <small class="zielony">tłumisz bunt</small>' : ''}</span><span>Straty <b class="czerwony">${M.liczba(M.stratyWkroczenia(s, k) * M.DZIALY.wojsko.jedn.krok, 1)} tys.</b></span><span>Opór na start <b class="czerwony">ok. ${V.opor}</b></span></div>
      <div class="rzad"><button class="maly wojna" data-wp='${json({ typ: 'nakaz', co: 'wkrocz', cel: k })}' ${bw ? 'disabled' : ''} data-pytaj="${esc(`Wkroczyć do kraju: ${narod(k).nazwa}?\n\nPrzestanie być satelitą. Jego ziemia przejdzie pod twoją okupację, relacje ze światem −${M.protestWkroczenia(s, ja, k)}.`)}" data-tak="Wkrocz">🪖 Wkrocz do kraju</button>${bw ? `<small class="wp-powod">${esc(bw)}</small>` : ''}<span class="wyciszony">Relacje z tobą: <b class="${rel >= 0 ? 'zielony' : 'czerwony'}">${rel > 0 ? '+' : ''}${rel}</b></span></div>`;
  };
  WO.wywlaszczenieHtml = k => `<div class="kr-karty">${M.placowkiEkspansji(UI.stan, k).map(id => { const b = M.bladWywlaszczenia(UI.stan, UI.ja, k, id), sat = M.jestPatronem(UI.stan, UI.ja, k); return `<div class="kr-karta"><b>${esc(M.SEKTORY[id].nazwa)}</b><small class="wyciszony">poziom ${M.poziomPlacowki(UI.stan, k, id)}</small><button class="maly glowny" data-wp='${json({ typ: 'ekspansja', co: 'wywlaszcz', s: id, cel: k })}' ${b ? 'disabled' : ''}>🚩 Przejmij${sat ? ` <small>opór +${F.wywlaszczenie.opor}</small>` : ''}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; }).join('')}</div>`;
  // ---- Dowództwo → Okupacja: rozkazy dla każdego zajętego kraju ----
  WO.okupacjaWiecej = function () {
    const s = UI.stan, ja = UI.ja; if (!M.mocarstwo(s, ja)) return ''; const T = M.terenyPolicji(s, ja).filter(t => t.r === 'okup'), zab = s.eks ? Object.keys(s.narody).filter(k => k !== ja && narod(k).zyje && !M.jestPatronem(s, ja, k) && M.doWywlaszczenia(s, ja, k).length) : [];
    return `${T.length && !WO.zajetyKraj ? `<h3 class="sekcja">🕶️ Tajna policja ${temat('tajnaPolicja')}</h3>${WO.budzetPolicji()}${T.map(t => `<h3 class="sekcja">${POLE(t.k)} <small class="wyciszony">ziem: ${t.ziem} · średni opór ${Math.round(t.op)}</small></h3>${WO.rozkazyPolicji(t.k, 'okup')}`).join('')}` : ''}
      ${zab.map(k => `<h3 class="sekcja">🚩 Placówki: ${POLE(k)} ${temat('wywlaszczenie')}</h3>${WO.wywlaszczenieHtml(k)}`).join('')}`;
  };
});
