// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: władza nad obszarem, układ sił, zasady obszaru i koalicje
//  Zasady: js/ekspansja-koalicje.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, temat, esc, kropka, narod, kasa } = P, X = WO.eks, F = M.ZASADY.ekspansja.koalicje, { akcja, powod, t, eks, kto, NAZWA } = X;
  const kwota = x => kasa(Math.round(x * M.mnoznikCenBroni(UI.stan, UI.ja) * 10) / 10), nazwy = l => l.map(n => (n === UI.ja ? '<b class="zloty">ty</b>' : kto(n))).join(', ');
  let otwarte = null;
  // jedna linia na karcie obszaru w przeglądzie
  X.ktoRzadzi = o => { const w = M.PANOWANIE[o] ? M.wladcyObszaru(UI.stan, o) : []; return w.length ? `<span>👑 ${nazwy(w)}</span>` : ''; };

  const odpowiedz = (cel, o) => { if (narod(cel).gracz !== 'ai' || !window.MocarstwaAI) return '<small class="wyciszony">odpowie w swojej turze</small>'; const w = window.MocarstwaAI.ocenPropozycje(UI.stan, { typ: 'obszar', od: UI.ja, do: cel, o }); return w === true || (w && w.zgoda) ? '<small class="zielony">zgodzi się</small>' : `<small class="czerwony">odmówi${w && w.powod ? ` – ${esc(w.powod)}` : ''}</small>`; };
  // karta nad miejscami obszaru
  X.wladza = o => {
    const s = UI.stan, ja = UI.ja; if (!M.PANOWANIE[o]) return ''; const w = M.wladcyObszaru(s, o), bl = M.blokiObszaru(s, o).filter(b => b.ile || b.c.includes(ja)).slice(0, 5), u = M.udzialWObszarze(s, o), ile = M.potrzebaPanowania(s, o), rzadze = w.includes(ja), pr = M.premiaWladzy(s, o, rzadze ? 0 : 1), zas = M.zasadyObszaru(s, o), k = M.koalicjaObszaru(s, ja, o), op = M.oplataObszaru(s, ja, o);
    const sily = `<div class="ek-sily">${bl.map(b => `<div><span>${b.c.map(n => `<i style="background:${esc(narod(n).kolor)}" title="${NAZWA(n)}"></i>`).join('')}${b.c.length > 1 ? `koalicja (${b.c.length})` : b.c[0] === ja ? '<b class="zloty">ty</b>' : NAZWA(b.c[0])}</span><span class="kr-slup"><span class="${b.c.includes(ja) ? 'go-dobry' : 'go-zwykly'}" style="width:${Math.min(100, b.ile / ile * 100)}%"></span></span><b>${b.ile} / ${ile}</b></div>`).join('')}</div>`;
    const zasady = w[0] === ja ? `<span class="rzad">${Object.entries(M.ZASADY_OBSZARU).map(([p, Z]) => { const b = M.bladZasad(s, ja, o, p); return akcja(eks('zasady', { o, p }), `${Z.ikona} ${Z.nazwa}`, zas === p ? 'Tak już jest.' : b, zas === p ? 'glowny' : p === 'zamk' ? 'grozny' : ''); }).join('')}</span>${powod(zas === 'zamk' ? '' : (M.bladZasad(s, ja, o, 'zamk') || ''))}` : zas ? `<span>${M.ZASADY_OBSZARU[zas].ikona} ${M.ZASADY_OBSZARU[zas].nazwa}${op ? ` · płacisz <b class="czerwony">${kwota(op)}</b> na turę` : ''}</span>` : '';
    const chetni = M.EKS.mocarstwa(s).filter(n => n !== ja && !M.bladKoalicji(s, ja, n, o)).sort((a, b) => (u.w[b] || 0) - (u.w[a] || 0) || M.relacja(s, ja, b) - M.relacja(s, ja, a)), czeka = s.propozycje.filter(p => p.od === ja && p.typ === 'obszar').map(p => p.do), jest = M.sektory(s, o).some(id => M.poziomPlacowki(s, ja, id));
    const kol = !jest ? '<small class="wyciszony">Koalicja: najpierw własna placówka</small>' : s.runda < F.od ? `<small class="wyciszony">Koalicja: od tury ${F.od}</small>` : `${k ? `<span>🤝 Koalicja: ${nazwy(k.c)}</span><button class="maly grozny" data-wp='${WO.pom.json(eks('odejdz', { o }))}' data-pytaj="Opuścić koalicję? Relacje z jej państwami −${F.odejscie}." data-tak="Opuść">Opuść</button>` : ''}
      ${chetni.length ? `<button class="maly" data-kolo="${o}" aria-expanded="${otwarte === o}">${otwarte === o ? 'Zwiń ▴' : k ? 'Zaproś do koalicji ▾' : 'Zawiąż koalicję ▾'}</button>${otwarte === o ? `<div class="ek-chetni">${chetni.slice(0, 8).map(n => `<div>${akcja(eks('koalicja', { o, cel: n }), `${kto(n)} <small>prowadzi w ${u.w[n] || 0} · relacje ${M.relacja(s, ja, n) > 0 ? '+' : ''}${Math.round(M.relacja(s, ja, n))}</small>`, czeka.includes(n) ? 'Czekasz na odpowiedź.' : null)}${czeka.includes(n) ? '<small class="wyciszony">czekasz na odpowiedź</small>' : odpowiedz(n, o)}</div>`).join('')}</div>` : ''}` : k ? '' : '<small class="wyciszony">Nie ma z kim zawiązać koalicji</small>'}`;
    return `<div class="kr-karta ek-wladza ${rzadze ? 'dziala' : ''}"><b>👑 Władza nad obszarem ${temat('wladzaEks')}</b><span>${w.length ? `Rządzi: ${nazwy(w)}` : 'Nikt nie rządzi'}</span>${bl.length ? sily : ''}<span class="kr-skutki">${X.korzysc(pr)}</span>${w.length > 1 || k ? `<small class="wyciszony">Premia na jedno państwo${rzadze ? '' : ', gdy rządzi samo'}</small>` : ''}${zasady}${kol}</div>`;
  };
  X.po.push(o => o.querySelectorAll('[data-kolo]').forEach(b => b.onclick = () => { otwarte = otwarte === b.dataset.kolo ? null : b.dataset.kolo; WO.ekspansja(); }));
});
