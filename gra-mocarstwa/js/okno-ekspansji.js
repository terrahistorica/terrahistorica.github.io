// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: prace w toku, spory, sektory w obszarach
//  Zasady: js/ekspansja.js, spis sektorów: js/ekspansja-dane.js, mapa: js/mapa-ekspansja.js. Objaśnienia: js/opisy.js.
//  Kolejne części dopisują się do WO.eks: gora[obszar], karta (dodatkowe przyciski), grupy[obszar], przeglad.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, okno, temat, esc, kropka, narod, kasa, ikona, tury } = P, E = M.ZASADY.ekspansja, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, l1 = x => M.liczba(x, 1), NAZWA = x => esc(narod(x).nazwa), proc = x => M.liczba(x * 100, 1) + '%';
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : '');
  const X = WO.eks = { gora: {}, karta: [], grupy: {}, przeglad: [], akcja, powod, t };
  let teraz = null, wybrany = null, otwarty = null, filtr = 'wszystkie';

  const kropki = poz => `<span class="ek-poz" title="poziom ${poz}">${'●'.repeat(poz)}<i>${'○'.repeat(3 - poz)}</i></span>`;
  X.kropki = kropki;
  // co daje sektor: lista zielonych plakietek przy podanej mocy
  X.korzysc = (kor, m = 1, ms = m) => { const mod = {}; for (const [k, v] of Object.entries((kor || {}).mod || {})) mod[k] = v * m;
    return M.opisSkutkow(mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('') + Object.entries((kor || {}).sur || {}).map(([s, q]) => `<span class="dobry">${esc(M.SUROWCE[s].nazwa.toLowerCase())} +${M.ilosc(s, q * ms)}</span>`).join('') + (d => (d >= 0.05 ? `<span class="dobry">dochód +${kasa(Math.round(d * 10) / 10)} na turę</span>` : ''))(M.kasaEkspansji(((kor || {}).kasa || 0) * m, M.wartoscZwyklych((kor || {}).sur) * ms, M.mnoznikCenBroni(UI.stan, UI.ja))); };
  X.znak = (id, px = 24) => { const z = M.znakSektora(id); return GM.symbol(z[0], z[1], px); };

  // korzyści: na karcie widać to, co masz teraz (albo co da pierwszy poziom)
  const korzysci = (id, S, poz, pierwszy) => { const s = UI.stan, ja = UI.ja, m = poz ? (M.mocSektora(s, ja, id) || E.moc[poz]) * (pierwszy.n === ja ? 1 : M.czescInnych(S)) : M.mocPoziomu(s, ja, id, 1); return X.korzysc(S.kor, m, m * (M.EKS.zdolnosc(s, ja, S).sur || 1)); };
  function karta(id) {
    const s = UI.stan, ja = UI.ja, S = M.SEKTORY[id], l = M.placowkiSektora(s, id), poz = M.poziomPlacowki(s, ja, id), pierwszy = l[0], co = M.nastepneDzialanie(s, ja, id), w = M.trwaEkspansja(s, ja).find(x => x.s === id), b = M.bladEkspansji(s, ja, id, co), imp = M.impas(s, id);
    const cudzy = pierwszy && pierwszy.n !== ja ? pierwszy.n : (l[1] || {}).n, obcy = S.jeden && pierwszy && pierwszy.n !== ja;
    const spor = M.incydenty(s).find(x => x.s === id);
    const guzik = S.tylkoWyprawa && M.odkryty(s, ja, id) ? '' : w ? `<small class="zloty">${w.co === 'wyprawa' ? '🧭 Wyprawa' : '🚧 Budowa'}: jeszcze ${t(w.za)}</small>` : poz >= 3 || obcy ? '' : akcja({ typ: 'ekspansja', co, s: id }, `${co === 'wyprawa' ? 'Wyślij wyprawę' : `${poz ? 'Rozbuduj' : 'Zbuduj'}: ${esc(M.nazwaPoziomu(id, poz + 1))}`} <small>${kasa(M.cenaEkspansji(s, ja, id, co))} · ${t(M.turyEkspansji(s, ja, id, co))}${co === 'wyprawa' ? ` · ryzyko ${Math.round(M.ryzykoWyprawy(s, ja, id) * 100)}%` : poz ? ` · korzyści +${Math.round((E.moc[poz + 1] / E.moc[poz] - 1) * 100)}%` : ''}</small>`, b, 'glowny') + powod(M.bladEkspansji(s, ja, id, co, true) && s.runda >= E.od ? b : '');
    const rywal = cudzy && !M.spokojnySektor(s, id) ? (() => {
      const wojna = M.wWojnie(s, ja, cudzy), bz = wojna ? M.bladDesantu(s, ja, id, cudzy) : M.bladZadania(s, ja, id, cudzy), kd = wojna && M.kosztDesantu(s, ja), Pr = M.haki.propozycja.sektor, bo = S.jeden && !wojna ? Pr.blad(s, ja, cudzy, { s: id }) : 'x', czeka = s.propozycje.some(p => p.od === ja && p.do === cudzy && p.typ === 'sektor' && p.s === id);
      if (otwarty !== id) return `<button class="maly" data-rywal="${id}">${wojna ? 'Zdobądź' : 'Zdobądź to miejsce'} ▾</button>`;
      return `<div class="ek-rywal"><button class="maly" data-rywal="${id}">Zwiń ▴</button>${wojna ? akcja({ typ: 'ekspansja', co: 'desant', s: id, cel: cudzy }, `Desant <small>${kasa(kd.pieniadze)} · szansa ${Math.round(M.szansaDesantu(s, ja, id, cudzy) * 100)}%</small>`, bz, 'wojna') : akcja({ typ: 'ekspansja', co: 'zadaj', s: id, cel: cudzy }, `Żądaj wycofania <small>${kasa(M.cenaZadania(s, ja))} · relacje −${E.zadanie.relacje}</small>`, bz, 'wojna')}${powod(bz)}
        ${S.jeden && !wojna ? akcja({ typ: 'ekspansja', co: 'odkup', s: id, cel: cudzy }, `Zaproponuj odkupienie <small>${kasa(M.cenaOdkupu(s, ja, cudzy, id))}</small>`, czeka ? 'Czekasz na odpowiedź.' : bo) + powod(czeka ? 'Czekasz na odpowiedź.' : bo) + (bo || czeka ? '' : odpowiedz(cudzy, id)) : ''}</div>`; })() : '';
    return `<div class="kr-karta ek-karta ${pierwszy && pierwszy.n === ja ? 'dziala' : ''} ${wybrany === id ? 'wybrana' : ''}" data-sektor="${id}"><b>${X.znak(id)} ${esc(S.nazwa)}</b>
      <span class="ek-kto">${l.length ? l.map(x => `<span class="${x.n === ja ? 'zloty' : ''}">${kropka(narod(x.n).kolor)}${NAZWA(x.n)} ${kropki(x.poz)}</span>`).join('') : S.tylkoWyprawa ? '' : '<span class="wyciszony">Wolne miejsce</span>'}</span>
      <span class="kr-skutki">${korzysci(id, S, poz, pierwszy)}</span>${poz && pierwszy.n !== ja ? `<small class="wyciszony">Nie prowadzisz: dostajesz ${Math.round(M.czescInnych(S) * 100)}%</small>` : ''}
      ${imp ? `<small class="czerwony">Impas: nikomu nic nie daje, jeszcze ${t(imp)}</small>` : ''}${spor ? `<small class="czerwony">🚩 Spór: ${NAZWA(spor.a)} i ${NAZWA(spor.b)}</small>` : ''}
      ${X.karta.map(f => f(id, S, poz)).join('')}${guzik && co === 'placowka' && !w ? (z => (z ? `<small class="wyciszony">zwrot za ok. ${t(z)}</small>` : ''))(M.turZwrotu(s, ja, id)) : ''}${guzik}${rywal}</div>`;
  }
  X.kartaSektora = karta; X.pasuje = id => pasuje(id);
  const odpowiedz = (cel, id) => { if (narod(cel).gracz !== 'ai' || !window.MocarstwaAI) return '<small class="wyciszony">odpowie w swojej turze</small>'; const o = window.MocarstwaAI.ocenPropozycje(UI.stan, { typ: 'sektor', od: UI.ja, do: cel, s: id }); return o === true || (o && o.zgoda) ? '<small class="zielony">zgodzi się</small>' : `<small class="czerwony">odmówi${o && o.powod ? ` – ${esc(o.powod)}` : ''}</small>`; };

  const pasuje = id => { const s = UI.stan, l = M.placowkiSektora(s, id); return filtr === 'moje' ? M.poziomPlacowki(s, UI.ja, id) > 0 : filtr === 'wolne' ? !l.length : filtr === 'cudze' ? l.length && l[0].n !== UI.ja : true; };
  const karty = l => { const w = l.filter(pasuje); return w.length ? `<div class="kr-karty ek-karty">${w.map(karta).join('')}</div>` : '<p class="wyciszony">Nic tu nie pasuje do filtra.</p>'; };
  // liczby obszaru: cena, zwrot, zysk (żeby dało się porównać obszary)
  X.liczbyObszaru = o => { const s = UI.stan, ja = UI.ja, l = M.sektory(s, o), e = M.OBSZARY[o].eko, m = M.mnoznikCenBroni(s, ja), c = l.map(id => E.koszt[1] * M.SEKTORY[id].koszt), z = l.filter(id => !M.SEKTORY[id].tylkoWyprawa).map(id => M.SEKTORY[id].cel * E.moc[3]); return { cena: kasa(Math.round(Math.min(...c) * m * 10) / 10), zwrot: Math.max(1, Math.round(e.zwrot / E.strategia.zysk)), zysk: z.length ? kasa(Math.round(Math.max(...z) * E.strategia.zysk * m * 10) / 10) : '' }; };
  // kiedy obszar się otworzy, ile miejsc prowadzisz (łańcuch placówek) i czy ktoś ma pierwszeństwo
  X.polozenie = o => { const s = UI.stan, ja = UI.ja; if (s.misja) return ''; if (!M.obszarOtwarty(s, o)) return `<span class="zloty">🔒 od tury ${M.otwarcieObszaru(o)}</span>`;
    const ile = M.lancuch(s, ja, o), pre = M.premiaLancucha(s, ja, o), nast = E.strategia.lancuch.find(q => ile < q[0]), p = M.pionierObszaru(s, o), wolny = !((s.eks.pw || {})[o]);
    return (ile ? `<span>Łańcuch <b>${ile}${nast ? '/' + nast[0] : ''}</b>${pre ? ` <b class="zielony">zyski +${proc(pre)}</b>` : ''}${nast ? ` <small class="wyciszony">przy ${nast[0]}: +${proc(nast[1])}</small>` : ''}</span>` : '')
      + (wolny ? `<span class="zielony">🥇 pierwszy dostanie +${proc(E.strategia.pierwszy.premia)}</span>` : p && p.n === ja ? `<span class="zloty">🥇 zyski +${proc(E.strategia.pierwszy.premia)}, jeszcze ${t(p.do - s.runda + 1)}</span>` : ''); };
  // wyspy: na karcie widać akwen, kto nim rządzi i jakie zbiera cło
  X.karta.push((id, S) => {
    if (!S.akw) return ''; const s = UI.stan, a = S.akw, k = M.kontrolaAkwenu(s, a), sily = M.silaWAkwenie(s, a), moj = M.akwenSzlaku(M.szlakNarodu(s, UI.ja)) === a;
    return `<div class="ek-morze"><button class="maly" data-na-mape="${a}" title="Pokaż na mapie">⚓ ${esc(M.AKWENY[a].nazwa)}</button>${moj ? '<small class="zloty">twój szlak</small>' : ''}<small>${k ? `rządzi: ${k === UI.ja ? '<b class="zielony">ty</b>' : `${kropka(narod(k).kolor)}${NAZWA(k)}`}` : `<span class="wyciszony">${sily.length ? 'nikt nie ma przewagi' : 'bez gospodarza'}</span>`} · cło: podatki <b>+${proc(M.cloAkwenu(s, k || UI.ja, a))}</b></small>${sily.length > 1 ? `<small>${sily.map(x => `${kropka(narod(x.n).kolor)}${NAZWA(x.n)} <b>${l1(x.ile)}</b>`).join(', ')}</small>` : ''}</div>`;
  });

  const grupami = l => [...new Set(l.map(id => M.SEKTORY[id].grupa))].map(g => { const w = l.filter(id => M.SEKTORY[id].grupa === g && pasuje(id)); return w.length ? `<h3 class="sekcja">${esc(g)}</h3><div class="kr-karty">${w.map(karta).join('')}</div>` : ''; }).join('') || '<p class="wyciszony">Nic tu nie pasuje do filtra.</p>';

  // spór: ustąp albo podbij
  X.spor = x => { const s = UI.stan, Q = E.zadanie, S = M.SEKTORY[x.s], moj = x.ruch === UI.ja, r = x.a === UI.ja ? x.b : x.a, c = M.cenaPodbiciaSektora(s, UI.ja, x), brak = narod(UI.ja).skarb < c ? `Za mało pieniędzy (potrzeba ${kasa(c)}).` : '', ost = x.st + 1 >= Q.podbicia;
    return `<div class="wp-zdarzenie wp-grozne"><span class="wp-ikona">🚩</span><span><b>${esc(S.nazwa)}</b><small>${kropka(narod(x.a).kolor)}żądanie: ${NAZWA(x.a)} · ma ustąpić: ${kropka(narod(x.b).kolor)}${NAZWA(x.b)} · podbicia ${x.st} / ${Q.podbicia} · ruch: ${NAZWA(x.ruch)}, jeszcze ${t(Math.max(1, x.do - s.runda + 1))}</small></span>
      ${moj ? `${akcja({ typ: 'ekspansja', co: 'ruch', id: x.id, r: 'ustap' }, 'Ustąp')}${akcja({ typ: 'ekspansja', co: 'ruch', id: x.id, r: 'podbij' }, `Podbij <small>${kasa(c)}${ost ? ' · impas' : ''}</small>`, brak, 'grozny')}` : x.a === UI.ja || x.b === UI.ja ? `<small class="wyciszony">czekasz na ruch: ${NAZWA(r)}</small>` : ''}</div>`; };
  const mojeSpory = () => M.incydenty(UI.stan).filter(x => x.a === UI.ja || x.b === UI.ja);

  function przeglad() {
    const s = UI.stan, ja = UI.ja, k = M.korzysciEkspansji(s, ja), l = M.placowkiEkspansji(s, ja), ak = M.akwenyNarodu(s, ja), clo = M.cloAkwenow(s, ja), T = M.techEkspansji(s);
    const rank = M.scen(s).grywalne.filter(n => narod(n).zyje).map(n => ({ n, ile: M.placowkiEkspansji(s, n).length, pr: M.korzysciEkspansji(s, n).sek.length })).sort((a, b) => b.pr - a.pr || b.ile - a.ile).slice(0, 6);
    return `<div class="wp-cechy"><span>Placówki <b>${l.length}</b></span><span>Prowadzisz w <b>${k.sek.length}</b> sektorach</span><span>Akweny <b>${ak.length}</b></span>${clo ? `<span>Cło: podatki <b class="zielony">+${proc(clo)}</b></span>` : ''}</div>
      ${Object.keys(k.mod).length || Object.keys(k.sur).length || k.kasa ? `<h3 class="sekcja">Co z tego masz</h3><span class="kr-skutki">${X.korzysc(k)}</span>` : ''}
      <h3 class="sekcja">Obszary</h3><div class="kr-karty">${M.obszary(s).map(o => { const O = M.OBSZARY[o], w = M.sektory(s, o), moje = w.filter(id => M.poziomPlacowki(s, ja, id)).length, pr = w.filter(id => M.prowadzi(s, id) === ja).length, wolne = w.filter(id => !M.placowkiSektora(s, id).length).length;
        return `<button class="kr-karta ek-obszar" data-obszar="${o}"><b>${O.ikona} ${esc(O.nazwa)}</b><span>Twoje placówki <b class="${moje ? 'zloty' : ''}">${moje}</b> z ${w.length}</span><span>Prowadzisz <b>${pr}</b> · wolne <b>${wolne}</b></span>${(() => { const q = X.liczbyObszaru(o); return `<span class="ek-liczby">od <b>${q.cena}</b> · zwrot ok. <b>${t(q.zwrot)}</b>${q.zysk ? ` · do <b class="zielony">${q.zysk}</b> na turę` : ''}</span>`; })()}${X.polozenie(o)}${X.ktoRzadzi ? X.ktoRzadzi(o) : ''}${M.pierwszyWObszarze(s, o) ? `<span>1. miejsce: ${M.pierwszyWObszarze(s, o) === ja ? '<b class="zloty">ty</b>' : `${kropka(narod(M.pierwszyWObszarze(s, o)).kolor)}${NAZWA(M.pierwszyWObszarze(s, o))}`}</span>` : ''}</button>`; }).join('')}</div>
      ${X.przeglad.map(f => f()).join('')}
      ${rank[0].pr ? `<h3 class="sekcja">Kto prowadzi na świecie</h3><div class="kr-sondaz">${rank.map(x => `<div><span class="${x.n === ja ? 'zloty' : ''}">${kropka(narod(x.n).kolor)}${NAZWA(x.n)}</span><span class="kr-slup"><span class="${x.n === ja ? 'go-zwykly' : 'go-dobry'}" style="width:${Math.max(1, x.pr / Math.max(1, rank[0].pr) * 100)}%"></span></span><b title="prowadzone sektory / placówki">${x.pr} / ${x.ile}</b></div>`).join('')}</div>` : ''}
      ${M.znaTech(s, ja, T.id) ? '' : `<p class="wyciszony">Jedno działanie naraz więcej: technologia „${esc(T.nazwa)}”.</p>`}`;
  }

  WO.ekspansja = function (z, sektor) {
    const s = UI.stan, ja = UI.ja; if (!s.eks || !M.mocarstwo(s, ja)) return;
    const ob = M.obszary(s), sp = mojeSpory();
    if (sektor && M.SEKTORY[sektor]) { teraz = M.SEKTORY[sektor].o; wybrany = sektor; filtr = 'wszystkie'; if (M.prowadzi(s, sektor) && M.prowadzi(s, sektor) !== ja) otwarty = sektor; } else if (z) { teraz = z; wybrany = null; }
    if (!teraz || (teraz !== 'moje' && teraz !== 'spory' && !ob.includes(teraz)) || (teraz === 'spory' && !sp.length)) teraz = 'moje';
    const tr = M.trwaEkspansja(s, ja), lim = M.limitEkspansji(s, ja), l = ob.includes(teraz) ? M.sektory(s, teraz) : [];
    const tresc = teraz === 'moje' ? przeglad() : teraz === 'spory' ? '' : `<div class="wp-cechy">${X.polozenie(teraz)}</div>${X.gora[teraz] ? X.gora[teraz]() : ''}
      <div class="rzad ek-filtr">${[['wszystkie', 'Wszystkie'], ['moje', 'Moje'], ['wolne', 'Wolne'], ['cudze', 'Cudze']].map(([k, n]) => `<button class="maly ${filtr === k ? 'glowny' : ''}" data-filtr="${k}" aria-pressed="${filtr === k}">${n}</button>`).join('')}</div>${X.grupy[teraz] ? X.grupy[teraz](l) : l.some(id => M.SEKTORY[id].grupa) ? grupami(l) : karty(l)}`;
    const o = okno(`<h2>${ikona('ekspansja')} Ekspansja ${temat(M.OBSZARY[teraz] ? (M.OBSZARY[teraz].temat || 'ekspansja') : 'ekspansja')}</h2>
      <div class="zakladki wp-zakladki">${[['moje', 'Przegląd']].concat(sp.length ? [['spory', `🚩 Spory (${sp.length})`]] : [], ob.map(x => [x, `${M.OBSZARY[x].ikona} ${esc(M.OBSZARY[x].nazwa)}`])).map(([k, n]) => `<button data-ekzak="${k}" class="${k === teraz ? 'aktywna' : ''}">${n}</button>`).join('')}</div>
      <div class="ek-prace"><b>Działania ${tr.length} z ${lim}</b>${tr.map(w => `<span>${w.co === 'wyprawa' ? '🧭' : '🚧'} ${esc(M.SEKTORY[w.s].nazwa)} <small class="wyciszony">${t(w.za)}</small></span>`).join('') || `<span class="wyciszony">${s.runda < E.od ? `Od tury ${E.od}` : 'Nic nie trwa'}</span>`}</div>
      ${sp.filter(x => teraz === 'spory' || x.ruch === ja).map(X.spor).join('')}${tresc}`, { klasa: 'szerokie wp-okno kr-okno ek-okno' });
    WO.obsluz(o, () => WO.ekspansja());
    const kl = (sel, fn) => o.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
    kl('[data-ekzak]', b => WO.ekspansja(b.dataset.ekzak)); kl('[data-obszar]', b => WO.ekspansja(b.dataset.obszar)); kl('[data-filtr]', b => { filtr = b.dataset.filtr; WO.ekspansja(); });
    kl('[data-rywal]', b => { otwarty = otwarty === b.dataset.rywal ? null : b.dataset.rywal; WO.ekspansja(); });
    kl('[data-na-mape]', b => { P.zamknijOkno(); GM.trybEkspansji(true); const A = M.AKWENY[b.dataset.naMape]; GM.pokaz(A.s, 3.75); });
    if (X.po) for (const f of X.po) f(o);
    if (sektor) { const k = o.querySelector(`[data-sektor="${sektor}"]`); if (k) k.scrollIntoView({ block: 'center' }); }
  };
  X.po = [];
  WO.licznikEkspansji = () => { const s = UI.stan; return s.eks ? M.incydenty(s).filter(x => x.ruch === UI.ja).length : 0; };
  if (WO.okna) WO.okna.ekspansja = a => WO.ekspansja(a || 'moje');
  if (WO.SKROTY) WO.SKROTY.splice(WO.SKROTY.findIndex(x => x[0] === 'H'), 0, ['X', 'Ekspansja', () => WO.ekspansja(), 'ekspansja']);
});
