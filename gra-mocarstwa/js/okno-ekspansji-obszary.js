// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: dodatki do zakładek poszczególnych obszarów
//  WO.eks.gora[obszar] = to, co stoi nad kartami sektorów; WO.eks.karta = dodatkowe wiersze na karcie sektora. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, esc, kropka, narod, kasa } = P, X = WO.eks, E = M.ZASADY.ekspansja, { akcja, powod, t } = X;
  const NAZWA = n => esc(narod(n).nazwa), proc = x => M.liczba(x * 100, 1) + '%', eks = (co, x) => Object.assign({ typ: 'ekspansja', co }, x), znak = (id, px = 22) => GM.znak('ekspansja', id, px);
  const kto = n => `${kropka(narod(n).kolor)}${NAZWA(n)}`, pasek = (x, kl) => `<span class="kr-slup"><span class="${kl}" style="width:${Math.max(1, Math.min(100, x))}%"></span></span>`;
  Object.assign(X, { NAZWA, proc, eks, znakE: znak, kto, pasek });
  // karta działania nad sektorami: nagłówek, opis w liczbach, przycisk albo powód
  const dzialanie = X.dzialanie = (nazwa, wiersze, a, napis, blad, klasa = 'glowny') => `<div class="kr-karta"><b>${nazwa}</b>${wiersze.filter(Boolean).map(w => `<span>${w}</span>`).join('')}${a ? akcja(a, napis, blad, klasa) + powod(blad) : ''}</div>`;

  // ---- wyprawy polarne: kto był pierwszy ----
  X.karta.push((id, S) => { if (!S.tylkoWyprawa) return ''; const o = UI.stan.eks.odkr[id]; return `<small class="${o === UI.ja ? 'zloty' : 'wyciszony'}">Pierwszy odkrywca: ${o ? kto(o) : 'jeszcze nikt'}</small>${M.odkryty(UI.stan, UI.ja, id) && o !== UI.ja ? '<small class="wyciszony">Twoja wyprawa też tu dotarła</small>' : ''}`; });

  // ---- Arktyka ----
  X.gora.arktyka = () => {
    const s = UI.stan, ja = UI.ja, A = E.arktyka, top = M.topnienie(s), lod = M.lodolamacze(s, ja), c = M.cenaLodolamacza(s, ja), S = M.szlakPolnocny(s), b = M.bladLodolamacza(s, ja), moj = S.sily.find(x => x.n === ja);
    return `<div class="wp-cechy">${s.kl ? `<span>Topnienie lodu <b>${top} / 3</b></span><span>Ocieplenie <b>${M.liczba(s.kl.t, 2)} °C</b>${top < 3 ? ` · następny stopień przy ${M.liczba(A.topi[top], 2)} °C` : ''}</span>` : ''}<span>Zniżka przybrzeżna <b class="${M.brzegArktyki(s, ja) ? 'zielony' : ''}">${M.brzegArktyki(s, ja) ? '−' + proc(A.brzeg) : 'brak'}</b></span></div>
      <div class="kr-karty">${dzialanie(`${znak('lodolamacz')} Lodołamacze`, [`Poziom ${X.kropki(lod)}`, `Dostęp do lodu <b>${M.dostepLodu(s, ja)}</b>`], c && eks('lodolamacz'), c && `Zbuduj poziom ${lod + 1} <small>${kasa(c.pieniadze)} · stal ${M.ilosc('stal', c.stal)}</small>`, b)}
      ${dzialanie('🚢 Szlak Północny', [S.otwarty ? '<b class="zielony">Otwarty</b>' : '<b class="czerwony">Zamknięty przez lód</b>', `Rządzi: ${S.gosp ? kto(S.gosp) : 'nikt'}`, `Zysk rządzącego: podatki <b>+${proc(S.zysk)}</b>`, S.sily.length ? `Placówki przy szlaku: ${S.sily.slice(0, 4).map(x => `${kto(x.n)} <b>${x.ile}</b>`).join(', ')}` : `Twoje placówki przy szlaku: <b>${moj ? moj.ile : 0}</b> z ${A.szlak.suma} potrzebnych`])}</div>`;
  };
  X.karta.push((id, S, poz) => {
    const s = UI.stan, ja = UI.ja, w = M.wyciek(s, id), lod = S.lod && S.lod > M.dostepLodu(s, ja), st = S.radar && poz ? M.stacjeOstrzegania(s, ja).includes(id) : null, b = st === false && M.bladRadaru(s, ja, id);
    return `${w ? `<small class="czerwony">🛢️ Wyciek: sektor stoi jeszcze ${t(w)}</small>` : ''}${lod ? '<small class="niebieski">❄️ Pod lodem</small>' : ''}${S.szlakN ? '<small class="wyciszony">Przy Szlaku Północnym</small>' : ''}
      ${st ? '<small class="zielony">📡 Stacja ostrzegania działa</small>' : st === false ? akcja(eks('radar', { s: id }), `Stacja ostrzegania <small>${kasa(M.EKS.cena(s, ja, E.arktyka.radar.koszt))}</small>`, b) + powod(b) : ''}`;
  });

  // ---- Grenlandia ----
  X.gora.grenlandia = () => {
    const s = UI.stan, ja = UI.ja, G = E.grenlandia, x = M.stanGrenlandii(s); if (!x) return '<p class="wyciszony">Grenlandia nie jest już osobnym krajem.</p>';
    const w = M.wplyw(s, x.kraj, ja), l = M.wplywyKraju(s, x.kraj).slice(0, 4), cena = r => kasa(M.cenaGrenlandii(s, ja, r)), blad = r => M.bladGrenlandii(s, ja, r), sz = p => Math.round(p * 100) + '%';
    return `<div class="wp-cechy"><span>${x.st === 'aut' ? `Autonomia, opiekun: ${x.opiekun ? kto(x.opiekun) : 'brak'}` : x.pat ? `Stowarzyszona z: ${kto(x.pat)}` : '<b>Niepodległa</b>'}</span><span>Twoje wpływy <b class="${w >= 8 ? 'zielony' : ''}">${M.liczba(w, 1)}%</b></span>${l.filter(y => y.n !== ja).map(y => `<span>${kto(y.n)} <b>${M.liczba(y.ile, 0)}%</b></span>`).join('')}</div>
      <div class="kr-sondaz"><div><span>Zadowolenie mieszkańców</span>${pasek(x.nas, x.protest ? 'go-zly' : 'go-dobry')}<b>${M.liczba(x.nas, 0)}</b></div></div>${x.protest ? '<p class="czerwony">✊ Protesty: wpływy wszystkich spadają, sektory dają połowę.</p>' : ''}
      <div class="kr-karty">${dzialanie('🏫 Szkoły i mieszkania', [`Wpływy <b class="zielony">+${G.inwestycja.wplywy}%</b>`, `Zadowolenie <b class="zielony">+${G.inwestycja.nas}</b>`], eks('grl', { r: 'inwestycja' }), `Zapłać <small>${cena('inwestycja')}</small>`, blad('inwestycja'))}
      ${x.st === 'aut' ? dzialanie('🗳️ Referendum niepodległości', [`Szansa <b>${sz(M.szansaNiepodleglosci(s, ja))}</b>`, `Wpływy od ${G.referendum.wplywy}%, zadowolenie od ${G.referendum.nas}`], eks('grl', { r: 'referendum' }), `Poprzyj <small>${cena('referendum')}</small>`, blad('referendum')) + (x.opiekun ? dzialanie('💰 Oferta kupna dla Danii', [`Szansa <b>${sz(M.szansaKupna(s, ja))}</b>`, `Wpływy od ${G.kupno.wplywy}%`, `Zadowolenie <b class="czerwony">${G.kupno.nas}</b>`], eks('grl', { r: 'kupno' }), `Złóż ofertę <small>${cena('kupno')}</small>`, blad('kupno')) : '') : ''}
      ${x.st === 'nie' ? dzialanie('🤝 Umowa o stowarzyszeniu', [`Wpływy od ${G.stow.wplywy}%, zadowolenie od ${G.stow.nas}`, 'Skutek: państwo satelickie'], eks('grl', { r: 'stow' }), `Podpisz <small>${cena('stow')}</small>`, blad('stow')) : ''}
      <div class="kr-karta"><b>🌐 Inne sposoby</b><span>Wpływy i baza wojskowa</span><button class="maly" data-kraj-wp="${x.kraj}">Otwórz kraj</button></div></div>`;
  };

  // ---- traktaty: stan i przełącznik „po cichu” (pokazuje się w obszarach, których dotyczą) ----
  const traktaty = X.traktaty = o => { const s = UI.stan, ja = UI.ja; return Object.entries(M.TRAKTATY).filter(([, T]) => M.sektory(s, o).some(id => T.obejmuje(M.SEKTORY[id], id)) && T.trwa(s)).map(([k, T]) => { const c = M.lamieCicho(s, ja, k); return dzialanie(`📜 ${esc(T.nazwa)}`, ['Traktat <b>obowiązuje</b>', c ? `<span class="czerwony">Łamiesz po cichu, ryzyko wykrycia na turę: ${proc(E.oceany.traktat.wykrycie)} za placówkę</span>` : 'Przestrzegasz'], eks('cicho', { t: k }), c ? 'Przestań łamać' : 'Łam po cichu', null, c ? '' : 'grozny'); }).join(''); };

  // ---- Oceany ----
  X.gora.oceany = () => {
    const s = UI.stan, ja = UI.ja, O = E.oceany, pat = M.patrol(s, ja), sila = M.silaPatrolu(s, ja), k = M.kosztPatrolu(s, ja), pir = Object.keys(M.AKWENY).filter(a => M.piraci(s, a)), kp = M.kosztPiratow(s, ja), cena = x => `${kasa(x.pieniadze)} · paliwo ${M.ilosc('paliwo', x.paliwo)}`;
    return `<div class="kr-karty">${dzialanie('⚓ Patrol floty', [`Okręty <b>${M.okrety(s, ja)}</b> · siła w akwenie <b>+${M.liczba(sila, 1)}</b>`, pat ? `Pływa: <b>${esc(M.AKWENY[pat].nazwa)}</b>` : 'Flota w portach', `Co turę ${cena(k)}`], pat && eks('patrol', { akw: null }), 'Wróć do portów', null, '')}
      ${pir.map(a => dzialanie(`🏴‍☠️ Piraci: ${esc(M.AKWENY[a].nazwa)}`, [`Dostawy szlakiem droższe o ${proc(O.piraci.drozej)}`, `Łup <b class="zielony">${kasa(M.EKS.cena(s, ja, O.piraci.nagroda))}</b>`], eks('piraci', { akw: a }), `Rozbij piratów <small>${cena(kp)}</small>`, M.bladPiratow(s, ja, a))).join('')}${traktaty('oceany')}</div>
      <h3 class="sekcja">Dokąd wysłać flotę</h3><div class="rzad ek-filtr">${Object.entries(M.AKWENY).map(([a, A]) => { const g = M.kontrolaAkwenu(s, a), b = M.bladPatrolu(s, ja, a); return akcja(eks('patrol', { akw: a }), `${esc(A.nazwa)} <small>${g ? NAZWA(g) : 'nikt'}</small>`, b, pat === a ? 'glowny' : ''); }).join('')}</div>`;
  };
  X.grupy.oceany = (l, karty) => [...new Set(l.map(id => M.SEKTORY[id].grupa))].map(g => { const w = l.filter(id => M.SEKTORY[id].grupa === g && X.pasuje(id)); return w.length ? `<h3 class="sekcja">${esc(g)}</h3><div class="kr-karty">${w.map(X.kartaSektora).join('')}</div>` : ''; }).join('') || '<p class="wyciszony">Nic tu nie pasuje do filtra.</p>';
  X.karta.push((id, S, poz) => {
    const s = UI.stan, ja = UI.ja; let w = '';
    if (S.lowisko) { const z = M.zasobLowiska(s, id), zm = E.oceany.lowisko.odnowa - M.presjaLowiska(s, id), o = M.oszczednePolowy(s, ja, id); w += `<small>Ryby <b class="${z < 40 ? 'czerwony' : z < 70 ? 'zloty' : 'zielony'}">${M.liczba(z, 0)}%</b> · co turę ${zm >= 0 ? '+' : '−'}${M.liczba(Math.abs(zm), 1)}</small>${poz ? akcja(eks('polow', { s: id }), o ? 'Połowy: oszczędne' : 'Połowy: zwykłe', null) : ''}`; }
    if (S.kabel) { const c = M.przeciety(s, id), g = M.prowadzi(s, id); w += `${c ? `<small class="czerwony">🔌 Przecięty, jeszcze ${t(c)}</small>` : ''}${g && g !== ja && !c ? akcja(eks('przetnij', { s: id }), `Przetnij kabel <small>${kasa(M.EKS.cena(s, ja, E.oceany.kabel.koszt))} · szansa ${Math.round(E.oceany.kabel.szansa * 100)}%</small>`, M.bladPrzeciecia(s, ja, id), 'grozny') + powod(M.bladPrzeciecia(s, ja, id)) : ''}`; }
    if (S.sztuczna) { const l = M.sasiedziWyspy(s, id).filter(k => k !== ja).length; if (l) w += `<small class="wyciszony">Protest ${l} sąsiadów: relacje −${E.oceany.sztuczna.relacje}</small>`; }
    return w;
  });

  // ---- Kosmos: schemat orbity, program, satelity, śmieci ----
  X.grupy.kosmos = X.grupy.oceany;
  const orbita = () => {   // Ziemia, miejsca na orbicie w kolorach właścicieli, Księżyc z bazami
    const s = UI.stan, ile = M.miejscaNaOrbicie(s), zaj = []; for (const [n, x] of Object.entries(s.eks.orb || {})) for (const [r, q] of Object.entries(x)) for (let i = 0; i < q; i++) zaj.push([n, r]);
    const punkt = (i, r) => { const a = i / ile * 2 * Math.PI - Math.PI / 2; return [110 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.82]; };
    const st = M.sektory(s, 'kosmos').filter(id => M.SEKTORY[id].stacja && M.prowadzi(s, id)), ks = M.sektory(s, 'kosmos').filter(id => M.SEKTORY[id].ksiezyc), kol = n => esc(narod(n).kolor);
    return `<svg class="ek-orbita" viewBox="0 0 330 150" role="img" aria-label="Orbita: ${zaj.length} z ${ile} miejsc zajętych"><ellipse cx="110" cy="75" rx="78" ry="64" class="tor"/><circle cx="110" cy="75" r="30" class="ziemia"/><path class="lad" d="M92 62 q8 -12 20 -8 q6 8 -2 12 q-10 2 -8 12 q-8 2 -10 -16Z M116 80 q12 -6 18 2 q-2 12 -12 14 q-8 -6 -6 -16Z"/>${Array.from({ length: ile }, (_, i) => { const [x, y] = punkt(i, 78), z = zaj[i]; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${z ? 5 : 2.6}" ${z ? `fill="${kol(z[0])}" class="sat ${z[0] === UI.ja ? 'moj' : ''}"` : 'class="puste"'}>${z ? `<title>${NAZWA(z[0])}: ${M.SATELITY[z[1]].nazwa.toLowerCase()}</title>` : ''}</circle>`; }).join('')}
      ${st.map((id, i) => `<rect x="${100 + i * 12 - 10}" y="22" width="9" height="9" rx="1.5" fill="${kol(M.prowadzi(s, id))}" class="sat"><title>${esc(M.SEKTORY[id].nazwa)}: ${NAZWA(M.prowadzi(s, id))}</title></rect>`).join('')}<circle cx="275" cy="75" r="34" class="ksiezyc"/>${ks.map((id, i) => { const p = M.prowadzi(s, id), [x, y] = [[275, 96], [263, 62], [289, 62], [275, 78]][i]; return `<circle cx="${x}" cy="${y}" r="6" ${p ? `fill="${kol(p)}" class="sat"` : 'class="puste"'}><title>${esc(M.SEKTORY[id].nazwa)}: ${p ? NAZWA(p) : 'wolne'}</title></circle>`; }).join('')}</svg>`;
  };
  let strzela = false;
  X.gora.kosmos = () => {
    const s = UI.stan, ja = UI.ja, K = E.kosmos, p = M.program(s, ja), et = M.etapyProgramu(s), moje = M.satelityNa(s, ja), sm = M.smieci(s), pier = s.eks.pier || {}, bp = M.bladProgramu(s, ja), rywale = Object.keys(s.eks.orb || {}).filter(n => n !== ja).sort((a, b) => M.ileSatelitow(s, b) - M.ileSatelitow(s, a));
    return `<div class="ek-kosmos">${orbita()}<div class="wp-cechy"><span>Orbita <b>${M.zajeteNaOrbicie(s)} / ${M.miejscaNaOrbicie(s)}</b></span><span>Śmieci <b class="${sm > 40 ? 'czerwony' : sm ? 'zloty' : 'zielony'}">${M.liczba(sm, 0)}%</b></span><span>Ryzyko startu <b>${Math.round(M.ryzykoStartu(s) * 100)}%</b></span>${Object.entries(M.WYSCIG).map(([k, x]) => `<span>🏁 ${x}: ${pier[k] ? kto(pier[k]) : '<b class="zloty">do wzięcia</b>'}</span>`).join('')}</div></div>
      <div class="kr-karty">${dzialanie(`${znak('program')} Wielki program`, [`Etap <b>${p.et} / 5</b>`, ...et.map((x, i) => `<span class="${i < p.et ? 'zielony' : i === p.et ? '' : 'wyciszony'}">${i < p.et ? '✔' : i + 1 + '.'} ${esc(x)}${{ 0: ' → satelity', 2: ' → stacje', 3: ' → Księżyc' }[i] || ''}</span>`)], p.et < 5 && !p.za && { typ: 'program' }, p.et < 5 && `${esc(et[p.et])} <small>rata ${kasa(M.rataProgramu(s, ja))}</small>`, bp)}
      ${Object.entries(M.SATELITY).map(([r, S]) => { const ile = moje[r] || 0; return dzialanie(`${S.ikona} ${esc(S.nazwa)}`, [`Satelity ${'●'.repeat(ile)}${'○'.repeat(K.sat.max - ile)}`, `<span class="kr-skutki">${X.korzysc(S)}</span>`], ile < K.sat.max && eks('satelita', { r }), `Wystrzel <small>${kasa(M.cenaSatelity(s, ja))}</small>`, M.bladSatelity(s, ja, r)); }).join('')}${traktaty('kosmos')}</div>
      ${rywale.length ? `<h3 class="sekcja">Satelity rywali</h3>${M.TRAKTATY.kosmos.trwa(s) ? `<p class="zielony">📜 ${esc(M.TRAKTATY.kosmos.nazwa)}</p>` : ''}<div class="wp-cechy">${rywale.map(n => `<span>${kto(n)} ${Object.entries(s.eks.orb[n]).map(([r, q]) => `${M.SATELITY[r].ikona}<b>${q}</b>`).join(' ')}</span>`).join('')}</div>
        <button class="maly" data-strzela="1">${strzela ? 'Zwiń ▴' : 'Zestrzel satelitę ▾'}</button>${strzela ? `<div class="rzad ek-filtr">${rywale.map(n => Object.keys(s.eks.orb[n]).map(r => akcja(eks('zestrzel', { cel: n, r }), `${NAZWA(n)}: ${M.SATELITY[r].nazwa.toLowerCase()} <small>${kasa(M.EKS.cena(s, ja, K.strzal.koszt))} · śmieci +${K.smieci.strzal}</small>`, M.bladZestrzelenia(s, ja, n, r), 'grozny')).join('')).join('')}</div>` : ''}` : ''}`;
  };
  X.po.push(o => o.querySelectorAll('[data-strzela]').forEach(b => b.onclick = () => { strzela = !strzela; WO.ekspansja(); }));
  X.karta.push((id, S) => { if (!S.stacja) return ''; const s = UI.stan, ja = UI.ja, w = M.prowadzi(s, id), l = M.partnerzyStacji(s, id), b = M.bladStacji(s, ja, id); return `${l.length ? `<small>Załogi: ${l.map(kto).join(', ')}</small>` : ''}${w && w !== ja && !l.includes(ja) ? akcja(eks('stacja', { s: id }), `Dołącz do stacji <small>${kasa(M.cenaStacji(s, ja, id))}</small>`, b) + powod(b) : ''}`; });

  // ---- Antarktyda: siła traktatu, surowce pod lodem ----
  X.gora.antarktyda = () => {
    const s = UI.stan, ja = UI.ja, A = E.antarktyda, sila = M.silaTraktatu(s), trwa = M.trwaTraktat(s), st = M.stacjeAntarktydy(s), top = M.topnienie(s), nauka = st.length >= A.nauka.od, cena = r => kasa(M.cenaTraktatu(s, ja, r));
    return `<div class="wp-cechy">${trwa ? `<span>Traktat antarktyczny <b class="${sila < 30 ? 'czerwony' : sila < 60 ? 'zloty' : 'zielony'}">${M.liczba(sila, 0)}%</b></span>${top ? `<span>Topnienie lodu <b class="czerwony">−${M.liczba(A.topnienie * top, 1)}</b> na turę</span>` : ''}<span>Państwa ze stacjami <b>${st.length}</b>${nauka ? ` <b class="zielony">+${M.liczba(A.nauka.ile, 1)}</b> na turę` : ''}</span>` : `<span class="czerwony">Traktat upadł w turze ${s.eks.ant.upadl}</span><span>Surowce spod lodu <b class="zielony">dostępne</b></span><span>Państwa ze stacjami <b>${st.length}</b></span>`}</div>
      ${trwa ? `<div class="kr-sondaz"><div><span>Siła traktatu</span>${pasek(sila, sila < 30 ? 'go-zly' : 'go-dobry')}<b>${M.liczba(sila, 0)}</b></div></div>
      <div class="kr-karty">${dzialanie('🕊️ Obrona traktatu', [`Siła traktatu <b class="zielony">+${A.wzmocnij.ile}</b>`, `Relacje z państwami ze stacjami <b class="zielony">+${A.wzmocnij.relacje}</b>`], eks('traktat', { r: 'wzmocnij' }), `Wzmocnij <small>${cena('wzmocnij')}</small>`, M.bladTraktatu(s, ja, 'wzmocnij'))}${dzialanie('⛏️ Nacisk na zniesienie', [`Siła traktatu <b class="czerwony">−${A.podwaz.ile}</b>`, `Relacje z państwami ze stacjami <b class="czerwony">−${A.podwaz.relacje}</b>`], eks('traktat', { r: 'podwaz' }), `Podważ <small>${cena('podwaz')}</small>`, M.bladTraktatu(s, ja, 'podwaz'), 'grozny')}${traktaty('antarktyda')}</div>` : ''}
      ${st.length ? `<div class="wp-cechy">${st.slice(0, 8).map(x => `<span>${kto(x.n)} <b>${x.ile}</b></span>`).join('')}</div>` : ''}`;
  };
  X.karta.push((id, S, poz) => { if (!S.korSur) return ''; const s = UI.stan, ja = UI.ja, m = M.wydobycieAntarktydy(s, ja), k = E.moc[Math.max(1, poz)]; return m ? `<small>Spod lodu${m < 1 ? ' (po cichu)' : ''}</small><span class="kr-skutki">${X.korzysc({ sur: S.korSur }, k * m)}</span>` : `<small class="wyciszony">Pod lodem: ${Object.keys(S.korSur).map(x => esc(M.SUROWCE[x].nazwa.toLowerCase())).join(', ')}</small>`; });

  // ---- Tamy i pustynie: gospodarz, wpływy, kraje w dole rzeki ----
  X.grupy.budowy = X.grupy.cyber = X.grupy.oceany;
  X.gora.budowy = () => `<div class="wp-cechy"><span>Potrzebne wpływy u gospodarza: ${E.budowy.wplywy.slice(1).map((x, i) => `poziom ${i + 1} <b>${x}%</b>`).join(', ')}</span></div>`;
  X.karta.push((id, S) => {
    if (!S.kraj) return ''; const s = UI.stan, ja = UI.ja, g = M.gospodarzSektora(s, id), zyje = narod(g).zyje, dol = M.krajeWDole(s, id), p = M.prowadzi(s, id), um = M.umowaOWodzie(s, id), T = E.budowy.tama;
    return `<small>Gospodarz: <button class="maly" data-kraj-wp="${g}">${kto(g)}${zyje && g !== ja ? ` <b>${M.liczba(M.wplyw(s, g, ja), 0)}%</b>` : ''}</button></small>${dol.length ? `<small class="${dol.includes(ja) ? 'czerwony' : 'wyciszony'}">W dole rzeki: ${dol.map(kto).join(', ')}</small>` : ''}
      ${S.tama && p ? (um ? '<small class="zielony">💧 Umowa o wodzie obowiązuje</small>' : p === ja && dol.length ? `<small class="czerwony">Spór o wodę: wpływy −${M.liczba(T.dol, 1)}% na turę</small>` + akcja(eks('woda', { s: id }), `Umowa o wodzie <small>${kasa(M.EKS.cena(s, ja, T.umowa))}</small>`, M.bladUmowyWody(s, ja, id)) + powod(M.bladUmowyWody(s, ja, id)) : '') : ''}`;
  });

  // ---- Cyberprzestrzeń ----
  X.gora.cyber = () => { const s = UI.stan, ja = UI.ja, A = E.cyber.atak, moje = M.sektory(s, 'cyber').filter(id => M.SEKTORY[id].siec && M.prowadzi(s, id) === ja); return `<div class="wp-cechy"><span>Twoje sieci <b>${moje.length}</b> z ${M.sektory(s, 'cyber').filter(id => M.SEKTORY[id].siec).length}</span><span>Cyberatak: szansa <b>${Math.round(A.szansa * 100)}%</b>, wykrycie <b>${Math.round(A.wykrycie * 100)}%</b>, sieć stoi ${t(A.tury)}</span></div>`; };
  X.karta.push((id, S) => {
    if (S.o !== 'cyber') return ''; const s = UI.stan, ja = UI.ja, p = M.prowadzi(s, id), c = M.przeciety(s, id), b = p && p !== ja && !c && M.bladCyberataku(s, ja, id), ile = S.siec ? M.maleKraje(s).filter(k => M.region(s, k) === S.siec).length : 0;
    return `${S.siec ? `<span class="kr-skutki"><span class="dobry">wpływy w regionie +${M.liczba(E.cyber.siec * E.moc[Math.max(1, p === ja ? M.poziomPlacowki(s, ja, id) : 1)], 2)}% (krajów: ${ile})</span></span>` : ''}${c ? `<small class="czerwony">💻 Nie działa po ataku, jeszcze ${t(c)}</small>` : ''}${p && p !== ja && !c ? akcja(eks('cyberatak', { s: id }), `Cyberatak <small>${kasa(M.EKS.cena(s, ja, E.cyber.atak.koszt))}</small>`, b, 'grozny') + powod(b) : ''}`;
  });

  // ---- droga „Odkrywca” w oknie „Zwycięstwo”: który obszar już masz ----
  if (WO.drogaHtml) WO.drogaHtml.odkrywca = () => { const s = UI.stan, ja = UI.ja; return `<div class="wp-cechy">${M.obszary(s).map(o => { const O = M.OBSZARY[o], jest = M.obecnyWObszarze(s, ja, o), p = M.pierwszyWObszarze(s, o); return `<span class="${jest ? '' : 'wyciszony'}">${O.ikona} ${esc(O.nazwa)} ${jest ? '<b class="zielony">✔</b>' : '<b>–</b>'}${p === ja ? ' <b class="zloty">1. miejsce</b>' : ` <small>siła ${M.liczba((M.silyObszaru(s, o).find(x => x.n === ja) || { ile: 0 }).ile, 1)} / ${M.liczba(Math.max(M.minObszaru(s, o), (M.silyObszaru(s, o).filter(x => x.n !== ja)[0] || { ile: 0 }).ile), 1)}</small>`}</span>`; }).join('')}</div><button class="maly" data-zw-okno="ekspansja">🧭 Ekspansja</button>`; };

  X.po.push(o => o.querySelectorAll('[data-kraj-wp]').forEach(b => b.onclick = () => WO.kraj(b.dataset.krajWp)));
});
