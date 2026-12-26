// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: dżungle, góry, korytarze, kanały, wojna w sieci, materiały do budów; trasy korytarzy na mapie
//  Zasady: js/ekspansja-swiat.js i js/cyber.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, temat, esc, narod, kasa, surowiec } = P, X = WO.eks, F = M.ZASADY.ekspansja.swiat, E = M.ZASADY.ekspansja, C = M.ZASADY.cyber, { akcja, powod, t, eks, kto, proc } = X;
  const skutki = mod => `<span class="kr-skutki">${X.korzysc({ mod })}</span>`;
  const materialy = m => (Object.keys(m.sur).length ? `<small class="ek-mat">Materiały: ${Object.entries(m.sur).map(([s, q]) => `<span class="${m.brak[s] ? 'czerwony' : ''}">${surowiec(s)} ${esc(M.SUROWCE[s].nazwa.toLowerCase())} ${M.ilosc(s, q)}</span>`).join(', ')}${m.doplata ? ` · <span class="czerwony">brakujące dokupujesz za ${kasa(m.doplata)}</span>` : ''}</small>` : '');
  X.materialy = materialy;

  // ---- karta sektora: materiały, las, korytarz, przejście ----
  X.karta.push((id, S, poz) => {
    const s = UI.stan, ja = UI.ja, moj = M.prowadzi(s, id) === ja; let w = '';
    if (S.trasa || S.las || S.gora) { const l = M.krajeKorytarza(s, id).filter(k => M.malyKraj(s, k)), v = E.moc[Math.max(1, moj ? poz : 1)] * (S.trasa ? F.korytarz.wplywy : S.gora ? F.gory.wplywy : F.las.wplywy); if (l.length) w += `<span class="kr-skutki"><span class="dobry">${S.las ? 'pod ochroną: ' : ''}wpływy w okolicy +${M.liczba(v, 2)}% (krajów: ${l.length})</span></span>`; }
    if (S.kraj && (S.las || S.gora)) { const g = M.gospodarzSektora(s, id); w += `<small>Gospodarz: ${kto(g)}${g === ja ? '' : ` · twoje wpływy <b>${Math.round(M.wplyw(s, g, ja))}%</b>, potrzeba ${E.budowy.wplywy[Math.min(3, poz + 1)]}%`}</small>`; }
    if (S.las) { const och = M.lasChroniony(s, id), p = M.prowadzi(s, id); if (p) w += `<small class="${och ? 'zielony' : 'wyciszony'}">${och ? '🌿 Las pod ochroną' : '🪓 Eksploatacja'}</small>`; if (moj) { const b = M.bladLasu(s, ja, id); w += akcja(eks('las', { s: id }), och ? `Wróć do eksploatacji <small>surowce ×${M.liczba(1 / F.las.surowce, 1)}</small>` : `Chroń las <small>surowce ×${M.liczba(F.las.surowce, 1)}, wpływy i nauka</small>`, b) + powod(b); } }
    if (S.przejscie) {
      const z = M.zamknietePrzejscie(s, id); if (z) w += `<small class="czerwony">⛔ Zamknięte dla: ${z.cel === ja ? 'ciebie' : kto(z.cel)}, jeszcze ${t(z.do - s.runda + 1)}</small>`;
      else if (moj && poz >= F.kanal.poziom) { const l = M.scen(s).grywalne.filter(n => n !== ja && narod(n).zyje && (!M.bladZamkniecia(s, ja, id, n) || /Znów/.test(M.bladZamkniecia(s, ja, id, n)))).sort((a, b) => M.relacja(s, ja, a) - M.relacja(s, ja, b)), b = l.length ? M.bladZamkniecia(s, ja, id, l[0]) : 'Nie ma przed kim zamknąć.';
        w += `<span class="wp-form rzad"><select data-pole="cel" aria-label="Państwo">${l.map(n => `<option value="${n}">${esc(narod(n).nazwa)}</option>`).join('')}</select>${akcja(eks('zamknij', { s: id }), `Zamknij przejście <small>${t(F.kanal.tury)} · relacje −${F.kanal.relacje}</small>`, b, 'wojna')}</span>${powod(b)}`; }
    }
    const co = M.nastepneDzialanie(s, ja, id), czekam = M.trwaEkspansja(s, ja).some(q => q.s === id), obcy = S.jeden && M.prowadzi(s, id) && !moj;
    if (poz < 3 && !czekam && !obcy && !(S.tylkoWyprawa && M.odkryty(s, ja, id))) w += materialy(M.materialyPlacowki(s, ja, id, co));
    return w;
  });

  // ---- nad sektorami ----
  const gora = (o, f) => { const g = X.gora[o]; X.gora[o] = () => f() + (g ? g() : ''); };
  gora('dzungle', () => `<div class="wp-cechy"><span>Potrzebne wpływy u gospodarza: ${E.budowy.wplywy.slice(1).map((x, i) => `poziom ${i + 1} <b>${x}%</b>`).join(', ')}</span></div>`);
  gora('gory', () => `<div class="wp-cechy"><span>Potrzebne wpływy u gospodarza: ${E.budowy.wplywy.slice(1).map((x, i) => `poziom ${i + 1} <b>${x}%</b>`).join(', ')}</span></div>`);
  gora('korytarze', () => { const H = M.ZASADY.materialy.handel, ile = M.mojeKorytarze(UI.stan, UI.ja); return `<div class="wp-cechy"><span>Prowadzisz korytarze <b>${ile}</b></span><span class="${ile ? 'zielony' : 'wyciszony'}">Surowce specjalne −${Math.round((1 - H.korytarzCena) * 100)}%, zakupy na turę +${H.korytarz}</span></div>`; });
  gora('kanaly', () => { const l = M.zamknietePrzed(UI.stan, UI.ja); return l.length ? `<div class="wp-cechy"><span class="czerwony">⛔ Zamknięte przed tobą: ${l.map(id => esc(M.SEKTORY[id].nazwa)).join(', ')}</span></div>${skutki(F.kanal.mod)}` : ''; });

  // ---- wojna w sieci ----
  let cel = null, kraj = null;
  gora('cyber', () => {
    const s = UI.stan, ja = UI.ja, ob = M.obronaSieci(s, ja), k = M.kosztObronySieci(s, ja), sk = M.skutkiCyber(s, ja), wrog = M.scen(s).grywalne.filter(n => n !== ja && narod(n).zyje && !M.wSojuszu(s, ja, n) && !M.zalezne(s, ja, n)).sort((a, b) => M.wWojnie(s, ja, b) - M.wWojnie(s, ja, a) || M.relacja(s, ja, a) - M.relacja(s, ja, b));
    if (!wrog.includes(cel)) cel = wrog[0] || null; const kraje = M.krajeZWplywem(s, ja).sort((a, b) => M.wplyw(s, b, ja) - M.wplyw(s, a, ja)).concat(wrog); if (!kraje.includes(kraj)) kraj = kraje[0] || null;
    const opcje = (l, w) => l.map(n => `<option value="${n}" ${n === w ? 'selected' : ''}>${esc(narod(n).nazwa)}</option>`).join(''), dane = `dane ${M.ilosc('dane', C.dane)}`;
    const bo = ob >= C.obrona.max ? 'Najwyższy poziom' : narod(ja).skarb < k.pieniadze ? 'Za mało pieniędzy' : narod(ja).sur.elektronika < k.sur.elektronika ? 'Brakuje: elektronika' : '', bk = kraj ? M.bladKampanii(s, ja, kraj) : 'Wybierz państwo.', maly = kraj && M.malyKraj(s, kraj);
    return `${sk.length ? `<div class="wp-cechy">${sk.map(x => `<span class="czerwony">💻 ${esc(M.CYBERATAKI[x.r].nazwa)}: ${esc(M.CYBERATAKI[x.r].op)}, jeszcze ${t(x.zostalo)}</span>`).join('')}</div>` : ''}
      <h3 class="sekcja">Wojna w sieci ${temat('cyberwojna')}</h3><div class="kr-karty">
      <div class="kr-karta ${ob ? 'dziala' : ''}"><b>🛡️ Obrona sieci</b><span>Poziom <b>${ob}</b> z ${C.obrona.max}</span>${ob || M.perk(narod(ja), 'siecObr') ? `<span>Udany atak na ciebie <b class="zielony">−${Math.round((C.szansa.obrona * ob + M.perk(narod(ja), 'siecObr')) * 100)} pkt</b></span>` : ''}${ob < C.obrona.max ? akcja(eks('obronaSieci'), `Wzmocnij <small>${kasa(k.pieniadze)} · elektronika ${M.ilosc('elektronika', k.sur.elektronika)}</small>`, bo, 'glowny') + powod(bo) : ''}</div>
      <div class="kr-karta ek-cyb"><b>💻 Cyberatak</b><select data-cyb-cel aria-label="Cel ataku">${opcje(wrog, cel)}</select>${cel ? `<span>Szansa <b>${Math.round(M.szansaCyberataku(s, ja, cel) * 100)}%</b> · wykrycie <b>${Math.round(M.wykrycieCyberataku(s, ja, cel) * 100)}%</b> (relacje −${C.relacje})</span>${Object.entries(M.CYBERATAKI).map(([r, A]) => { const b = M.bladAtakuSieci(s, ja, cel, r); return `${akcja(eks('atakSieci', { cel, r }), `${A.ikona} ${esc(A.nazwa)} <small>${esc(A.op)}${A.tury ? `, ${t(A.tury)}` : ''} · ${kasa(M.EKS.cena(s, ja, A.koszt))} · ${dane}</small>`, b, 'grozny')}`; }).join('')}${powod(M.bladAtakuSieci(s, ja, cel, 'prad'))}` : ''}</div>
      <div class="kr-karta"><b>📰 Kampania w sieci</b><select data-cyb-kraj aria-label="Państwo">${opcje(kraje, kraj)}</select><span class="kr-skutki"><span class="dobry">${maly ? `twoje wpływy +${C.kampania.zysk}%` : `poparcie rządu −${Math.round(C.kampania.poparcie * 5)}%`}</span><span class="zly">wykrycie ${Math.round((C.kampania.wykrycie + (maly || !kraj ? 0 : 0.05 * M.obronaSieci(s, kraj))) * 100)}%</span></span>${akcja(eks('kampaniaSieci', { cel: kraj }), `Zacznij <small>${kasa(M.EKS.cena(s, ja, C.kampania.koszt))} · ${dane}</small>`, bk, 'glowny')}${powod(bk)}</div></div>`;
  });
  X.po.push(o => { const a = o.querySelector('[data-cyb-cel]'), b = o.querySelector('[data-cyb-kraj]'); if (a) a.onchange = () => { cel = a.value; WO.ekspansja(); }; if (b) b.onchange = () => { kraj = b.value; WO.ekspansja(); }; });

  // ---- trasy korytarzy na mapie ----
  GM.warstwyEkspansji.push((stan, ja, T) => {
    for (const id of M.sektory(stan, 'korytarze')) { const S = M.SEKTORY[id], k = M.prowadzi(stan, id), kol = k ? T.kolor(stan.narody[k].kolor) : '#9fb3c8'; L.polyline(S.trasa, { color: kol, weight: k ? 3 : 1.6, opacity: k ? 0.9 : 0.5, dashArray: k ? null : '4 6', interactive: false }).addTo(T.grupa); }
  });
});
