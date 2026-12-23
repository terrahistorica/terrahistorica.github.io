// ============================================================================
//  MOCARSTWA – okno „Zwycięstwo”: twoje drogi, wyścig mocarstw, zadania i nagrody, historia partii (js/zwyciestwo.js, js/drogi.js)
//  WO.drogaHtml[id] = () => html – przyciski i szczegóły drogi; kolejne drogi dopisują tu swoje.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, wykonaj, tury, zamknijOkno } = WO.P, R = M.ZASADY.zwyciestwo, json = WO.pom.json;
  const pr = x => Math.round(x * 100) + '%', t = d => `${d} ${tury(d)}`;
  const kto = n => `${kropka(narod(n).kolor)}<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`;
  const liczba = (x, j) => (j === '%' ? M.liczba(x, x < 10 ? 1 : 0) + '%' : j === '$' ? kasa(x) : M.liczba(x, 1));
  const pasek = (p, klasa = '') => `<span class="zw-pasek ${klasa}"><span style="width:${Math.round(p * 100)}%"></span><i style="left:${R.alarm * 100}%"></i></span>`;
  const opcje = l => l.map(([w, n]) => `<option value="${esc(w)}">${esc(n)}</option>`).join('');
  WO.pomZw = { pr, t, kto, pasek, liczba, opcje };
  const zakladki = WO.zakladkiZw = [];
  let zak = 'drogi', filtr = '';

  // ---- Nagrody do wybrania (także w raporcie tury) ----
  WO.nagrodyHtml = function () {
    const s = UI.stan, ja = UI.ja, l = narod(ja).nag || [];
    return l.map((g, i) => `<div class="wp-zdarzenie zw-nagroda ${g.duza ? 'duza' : ''}"><span class="wp-ikona">🎁</span><span><b>${g.duza ? 'Duża nagroda' : 'Nagroda'}</b><small>${esc(g.za)}</small></span>
      ${g.opcje.map(w => { const X = M.NAGRODY[w]; return `<button class="wp-akcja" data-wp='${json({ typ: 'nagroda', i, w })}'><span class="wp-ikona">${X.ikona}</span><b>${X.nazwa}</b><small>${esc(X.opis(X.ile(s, ja, !!g.duza), !!g.duza))}</small></button>`; }).join('')}</div>`).join('');
  };
  WO.ileNagrod = () => (narod(UI.ja).nag || []).length;

  // ---- Twoje drogi ----
  WO.drogaHtml = {
    hegemon: () => `<button class="maly" data-zw-okno="wplywy">🌐 Wpływy</button>`,
    apokalipsa: () => `<button class="maly" data-zw-okno="arsenal">☢️ Arsenał</button>`,
    nauka: () => {
      const s = UI.stan, ja = UI.ja, p = M.program(s, ja), et = M.etapyProgramu(s), bl = M.bladProgramu(s, ja), X = R.nauka;
      return `<div class="zw-etapy">${et.map((e, i) => `<span class="${i < p.et ? 'gotowe' : i === p.et && p.za ? 'trwa' : ''}">${i < p.et ? '✔' : i + 1 + '.'} ${esc(e)}</span>`).join('')}</div>
        ${p.et >= 5 ? '' : p.za ? `<span class="zielony">${esc(et[p.et])}: ${t(p.za)}, rata ${kasa(M.rataProgramu(s, ja))} na turę</span>` : `<button class="maly glowny" data-wp='${json({ typ: 'program' })}' ${bl ? 'disabled' : ''}>🔭 ${esc(et[p.et])} <small>${kasa(M.rataProgramu(s, ja))} na turę, ${t(X.tury[p.et])}</small></button>${bl ? `<small class="wp-powod">${esc(bl)}</small>` : ''}`}`;
    },
    przywodca: () => {
      const s = UI.stan, ja = UI.ja, w = M.wybory(s), bl = M.bladKandydata(s, ja), O = R.przywodca.obietnice;
      if (!w) return `<span class="wyciszony">Wybory: tura ${M.nastepneWybory(s)}</span>`;
      const kand = Object.keys(w.k), jestem = w.k[ja] !== undefined, moj = (w.gl || {})[ja];
      const pw = M.przebiegWyborow(s, kand), wyn = l => l.map(x => `<span>${kto(x.n)} ${pr(x.u)} · głosy: ${x.za}</span>`).join('');
      return `<div class="wp-cechy"><span>🗳️ głosowanie na koniec tury ${w.do}</span>${wyn(pw.l)}</div>${pw.druga ? `<div class="wp-cechy"><span>druga tura</span>${wyn(pw.druga)}</div>` : ''}
        ${jestem ? `<button class="maly glowny" data-wp='${json({ typ: 'wybory', co: 'obietnice' })}' ${w.k[ja] >= O.max || narod(ja).skarb < M.cenaObietnic(s, ja) ? 'disabled' : ''}>📣 Obietnice <small>${kasa(M.cenaObietnic(s, ja))} · relacje +${O.relacje} z ${O.kraje} krajami · ${w.k[ja]} / ${O.max}</small></button>`
          : `<button class="maly glowny" data-wp='${json({ typ: 'wybory', co: 'kandyduj' })}' ${bl ? 'disabled' : ''}>🗳️ Kandyduj <small>${kasa(M.cenaKandydata(s, ja))}</small></button>
          ${kand.length ? `<span class="wp-form zw-glos"><label class="wp-pole">Twój głos <select data-pole="na">${opcje(kand.map(n => [n, narod(n).nazwa]).concat([['przeciw', 'przeciw wszystkim']])).replace(`value="${moj}"`, `value="${moj}" selected`)}</select></label><button class="maly" data-wp='${json({ typ: 'wybory', co: 'glos' })}'>${moj ? 'Zmień głos' : 'Głosuj'}</button></span>` : ''}`}`;
    }
  };
  // etap 4: imperium, monopol, bankier, rząd cieni, blok (js/drogi.js)
  const lista = (l, ile = 8) => l.slice(0, ile).map(kto).join(', ') + (l.length > ile ? ` i ${l.length - ile}` : '');
  Object.assign(WO.drogaHtml, {
    imperium: () => { const I = M.imperium(UI.stan, UI.ja), Q = M.ZASADY.drogi.imperium; return `<small class="wyciszony">Mocarstwo = ${Q.mocarstwo}, mniejszy kraj = 1</small>${I.moc.length ? `<small>Mocarstwa: ${lista(I.moc)}</small>` : ''}${I.male.length ? `<small>Kraje: ${lista(I.male)}</small>` : ''}`; },
    monopol: () => `<div class="wp-cechy">${M.udzialyWydobycia(UI.stan, UI.ja).map(x => `<span title="${esc(M.SUROWCE[x.s].nazwa)}">${WO.P.surowiec(x.s)} ${M.liczba(x.u * 100, 1)}%</span>`).join('')}</div>`,
    bankier: () => {
      const s = UI.stan, ja = UI.ja, Q = M.ZASADY.drogi.bankier, H = M.haki.propozycja.kredyt, l = WO.P.zywi(ja).filter(n => M.mocarstwo(s, n) && !H.blad(s, ja, n)).map(n => ({ n, c: M.kwotaKredytu(s, n) })).sort((a, b) => a.c - b.c), kr = M.kredyty(s, ja), dl = M.dlugi(s, ja);
      return `${l.length ? `<span class="wp-form zw-glos"><label class="wp-pole">Kredyt dla <select data-pole="cel">${opcje(l.map(x => [x.n, `${narod(x.n).nazwa} – ${kasa(x.c)} (relacje ${M.relacja(s, ja, x.n)})`]))}</select></label><button class="maly glowny" data-wp='${json({ typ: 'kredyt' })}'>🏦 Zaproponuj</button></span>` : `<span class="wyciszony">${M.przerwaKredytu(s, ja) || 'Nie stać cię teraz na żaden kredyt.'}</span>`}
        <small class="wyciszony">Zwrot ${pr(1 + Q.odsetki)} w ${Q.czas} ratach</small>${kr.length ? `<small>Dłużnicy: ${kr.map(k => `${kto(k.dla)} ${kasa(k.ile)}`).join(', ')}</small>` : ''}
        ${dl.map(k => `<button class="maly" data-wp='${json({ typ: 'kredyt', co: 'splac', id: k.id })}' ${narod(ja).skarb < k.ile ? 'disabled' : ''}>Spłać dług: ${esc(narod(k.od).nazwa)} <small>${kasa(k.ile)}</small></button>`).join('')}`;
    },
    cien: () => {
      const s = UI.stan, ja = UI.ja, C = M.cien(s, ja), Q = M.ZASADY.drogi.cien, pop = Object.entries(C.l).sort((a, b) => b[1] - a[1]), blC = M.bladCzystki(s, ja);
      const l = WO.P.zywi(ja).filter(n => M.mocarstwo(s, n) && M.poziomCienia(s, ja, n) < 3).sort((a, b) => M.poziomCienia(s, ja, b) - M.poziomCienia(s, ja, a) || M.szansaCienia(s, ja, b) - M.szansaCienia(s, ja, a)), bl = s.runda < Q.od ? `Od tury ${Q.od}.` : M.probyCienia(s, ja) >= Q.proby ? (Q.proby === 1 ? 'Jedna próba na turę.' : `Najwyżej ${Q.proby} próby na turę.`) : '';
      return `<div class="wp-cechy">${pop.map(([n, p]) => `<span>${kto(n)} ${'●'.repeat(p)}${'○'.repeat(3 - p)}</span>`).join('')}<span class="${C.wyk ? 'czerwony' : ''}">${C.wyk ? 'wykryty' : `ślady ${C.sl} / ${Q.slady}`}</span><span>próby ${Q.proby - M.probyCienia(s, ja)} / ${Q.proby}</span></div>
        <span class="wp-form zw-glos"><label class="wp-pole">Rząd <select data-pole="cel">${opcje(l.map(n => [n, `${narod(n).nazwa} – ${pr(M.szansaCienia(s, ja, n))}, ${kasa(M.cenaCienia(s, ja, n))}`]))}</select></label><button class="maly glowny" data-wp='${json({ typ: 'cien' })}' ${bl ? 'disabled' : ''} title="${esc(bl)}">👥 Wprowadź człowieka</button></span>${bl && s.runda < Q.od ? `<small class="wp-powod">${esc(bl)}</small>` : ''}
        <button class="maly" data-wp='${json({ typ: 'cien', co: 'czystka' })}' ${blC ? 'disabled' : ''} title="${esc(blC || 'Usuwa obcych ludzi z twojego rządu')}">🧹 Czystka u siebie <small>${kasa(M.cenaCzystki(s, ja))}</small></button>`;
    },
    blok: () => { const b = M.stanBloku(UI.stan, UI.ja); return `${b.moc.length ? `<small>${lista(b.moc)}</small>` : '<small class="wyciszony">Nie jesteś w żadnym bloku.</small>'}<button class="maly" data-zw-okno="blok">🧩 Bloki</button>`; }
  });
  WO.czesciDrogi = x => x.czesci.map(c => `<span>${esc(c.opis)} <b class="${c.jest >= c.cel ? 'zielony' : ''}">${liczba(c.jest, c.jedn)}</b> / ${liczba(c.cel, c.jedn)}</span>`).join('') + (x.tury ? `<span>Utrzymane <b>${Math.min(x.tur, x.tury)}</b> / ${t(x.tury)}</span>` : '');
  zakladki.push({ id: 'drogi', nazwa: 'Drogi', html: () => {
    const s = UI.stan, ja = UI.ja;
    return `<div class="zw-drogi">${M.wyscig(s, ja).map(x => { const D = M.DROGI[x.id];
      return `<div class="zadanie zw-droga ${x.p >= R.alarm ? 'duze' : ''}"><div class="zad-gora"><span class="zad-nazwa">${D.ikona} ${esc(D.nazwa)} ${D.tajna ? '<small class="wyciszony">tajna</small>' : ''}</span><span class="zad-pkt">${pr(x.p)}</span></div>
        ${pasek(x.p)}<div class="wp-cechy">${WO.czesciDrogi(x)}</div>${WO.drogaHtml[x.id] ? `<div class="zw-dol">${WO.drogaHtml[x.id]()}</div>` : ''}</div>`; }).join('')}</div>`;
  } });

  // ---- Wyścig ----
  zakladki.push({ id: 'wyscig', nazwa: 'Wyścig', licznik: () => WO.P.zywi(UI.ja).filter(n => M.mocarstwo(UI.stan, n) && (M.znanyWyscig(UI.stan, UI.ja, n)[0] || { p: 0 }).p >= R.alarm).length, html: () => {
    const s = UI.stan, ja = UI.ja;
    const l = [ja, ...WO.P.zywi(ja).filter(n => M.mocarstwo(s, n))].map(n => ({ n, x: M.znanyWyscig(s, ja, n).find(x => !filtr || x.id === filtr) })).sort((a, b) => (b.x ? b.x.p : -1) - (a.x ? a.x.p : -1));
    return `<label class="wp-pole">Droga <select data-zw-filtr><option value="">najlepsza każdego mocarstwa</option>${M.drogi(s).map(id => `<option value="${id}" ${id === filtr ? 'selected' : ''}>${M.DROGI[id].ikona} ${esc(M.DROGI[id].nazwa)}</option>`).join('')}</select></label>
      <div class="zw-wyscig">${l.map(({ n, x }, i) => { const p = M.program(s, n), bl = n !== ja && p.za ? M.bladSabotazuProgramu(s, ja, n) : null;
        return `<div class="${n === ja ? 'moj' : ''}"><span>${i + 1}. ${kto(n)}</span><span>${x ? `${M.DROGI[x.id].ikona} ${esc(M.DROGI[x.id].nazwa)}` : '<span class="wyciszony">nieznane</span>'}</span>${pasek(x ? x.p : 0)}<b>${x ? pr(x.p) : '?'}</b>
          <span>${n !== ja && p.za && (!filtr || filtr === 'nauka') ? `<button class="maly" data-wp='${json({ typ: 'sabotazProgramu', cel: n })}' ${bl ? 'disabled' : ''} title="${esc(bl || 'Sabotaż programu')}">🕵️ Program −${R.nauka.sabotaz.tury} tury <small>${kasa(M.cenaSabotazuProgramu(s, ja))} · ${pr(M.szansaSabotazuProgramu(s, ja, n))}</small></button>` : x ? `<small class="wyciszony">${x.czesci.map(c => `${liczba(c.jest, c.jedn)} / ${liczba(c.cel, c.jedn)}`).join(' · ')}</small>` : ''}</span></div>`; }).join('')}</div>`;
  }, obsluga: o => { const x = o.querySelector('[data-zw-filtr]'); x.onchange = () => { filtr = x.value; WO.zwyciestwo(); }; } });

  // ---- Zadania ----
  const pasekZ = p => `<span class="poziom zad"><span style="width:${Math.round(p * 100)}%"></span></span>`;
  zakladki.push({ id: 'zadania', nazwa: 'Zadania', ukryta: () => !narod(UI.ja).zad, licznik: () => WO.ileNagrod(), html: () => {
    const s = UI.stan, ja = UI.ja, Zd = narod(ja).zad;
    const karta = (z, i) => { const info = M.zadanieInfo(s, ja, z);
      return `<div class="zadanie ${info.duze ? 'duze' : ''}"><div class="zad-gora"><span class="zad-nazwa">${info.duze ? '⭐ ' : ''}${esc(info.nazwa)}</span><span class="zad-pkt">${info.duze ? '🎁 duża nagroda' : '🎁'}</span></div>
        ${info.czesci.map(c => `<div class="zad-czesc ${c.ok ? 'ok' : ''}"><span>${c.ok ? '✔' : '○'} ${esc(c.opis)}</span>${pasekZ(c.p)}</div>`).join('')}
        ${info.duze ? '' : `<div class="zad-dol"><button class="maly" data-wymien="${i}">🎲 Wymień za ${kasa(M.kosztWymiany(s, ja))}</button></div>`}</div>`; };
    const st = (Zd.wpl || 0) - R.strefaNagroda * (Zd.wplN || 0);
    return `${WO.nagrodyHtml()}
      <div class="wp-cechy"><span>🌐 Nagroda za strefę <b>${M.liczba(Math.max(0, st), 1)}</b> / ${R.strefaNagroda} (+${M.liczba(M.punktyZaStrefy(s, ja), 1)} na turę)</span></div>
      <h3 class="sekcja">Główne</h3>${M.zadaniaGlowne(narod(ja)).map(z => (z ? karta(z) : '')).join('') || '<div class="wyciszony">Wszystkie wykonane.</div>'}
      <h3 class="sekcja">Małe</h3><div class="zad-male">${Zd.male.map((z, i) => (z ? karta(z, i) : '')).join('') || '<div class="wyciszony">Wszystkie wykonane.</div>'}</div>
      ${Zd.zrobione.length ? `<h3 class="sekcja">Wykonane</h3><div class="raport">${Zd.zrobione.map(z => `<div>✔ ${esc(z.nazwa)} <span class="wyciszony">· tura ${z.r}</span></div>`).join('')}</div>` : ''}`;
  }, obsluga: o => o.querySelectorAll('[data-wymien]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wymienZadanie', i: +b.dataset.wymien }); WO.zwyciestwo(); }) });

  // ---- Historia partii: wykres najlepszego postępu i ważne chwile ----
  const KOLORY = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'];   // pięć kolorów sprawdzonych na ciemnym tle okna (także przy zaburzeniach widzenia barw)
  const seria = () => {
    const w = (UI.stan.zw || {}).wyk || { od: 1, n: {} }, ost = l => l[l.length - 1] || 0, ludzie = Object.keys(w.n).filter(n => narod(n).gracz === 'czlowiek');
    const l = [...new Set(ludzie.concat(Object.keys(w.n).sort((a, b) => ost(w.n[b]) - ost(w.n[a]))))].slice(0, Math.max(5, Math.min(5, ludzie.length)));
    // kolor należy do mocarstwa, a nie do miejsca: kolejność stała (gracze, potem według kodu państwa)
    l.sort((a, b) => ludzie.includes(b) - ludzie.includes(a) || (a < b ? -1 : 1));
    return { od: w.od, l: l.map((n, i) => ({ n, v: w.n[n], k: KOLORY[i] })), dl: Math.max(0, ...l.map(n => w.n[n].length)) };
  };
  WO.wykresHtml = function () {
    const S = seria(), W = 640, H = 190, lewy = 34, dol = 22, gora = 8, prawy = 10;
    if (S.dl < 2) return '<div class="wyciszony">Wykres pojawi się po kilku turach.</div>';
    const x = i => lewy + (W - lewy - prawy) * i / (S.dl - 1), y = v => gora + (H - gora - dol) * (1 - v / 100), co = Math.max(1, Math.ceil(S.dl / 8));
    return `<div class="zw-wykres" data-wykres><div class="zw-legenda">${S.l.map(q => `<span><i style="background:${q.k}"></i>${esc(narod(q.n).nazwa)}</span>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Najlepszy jawny postęp do zwycięstwa w kolejnych turach">
        ${[0, 50, 100].map(v => `<line class="siatka-w" x1="${lewy}" x2="${W - prawy}" y1="${y(v)}" y2="${y(v)}"/><text x="${lewy - 5}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
        <line class="alarm-w" x1="${lewy}" x2="${W - prawy}" y1="${y(R.alarm * 100)}" y2="${y(R.alarm * 100)}"/><text x="${lewy - 5}" y="${y(R.alarm * 100) + 4}" text-anchor="end">${R.alarm * 100}%</text>
        ${Array.from({ length: S.dl }, (_, i) => i).filter(i => i % co === 0).map(i => `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">${S.od + i}</text>`).join('')}
        ${S.l.map(q => `<polyline points="${q.v.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${q.k}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
        <line class="celownik" y1="${gora}" y2="${H - dol}" x1="-9" x2="-9"/></svg>
      <div class="zw-odczyt wyciszony">Najlepszy jawny postęp, tura po turze</div>
      <details><summary>Tabela</summary><table class="tabela"><thead><tr><th>Tura</th>${S.l.map(q => `<th>${esc(narod(q.n).nazwa)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: S.dl }, (_, i) => i).filter(i => i % co === 0 || i === S.dl - 1).map(i => `<tr><td>${S.od + i}</td>${S.l.map(q => `<td>${q.v[i] || 0}%</td>`).join('')}</tr>`).join('')}</tbody></table></details></div>`;
  };
  WO.wykresObsluga = function (o) {
    const d = o.querySelector('[data-wykres]'); if (!d) return;
    const S = seria(), svg = d.querySelector('svg'), c = d.querySelector('.celownik'), od = d.querySelector('.zw-odczyt'), stary = od.textContent;
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 640, i = Math.max(0, Math.min(S.dl - 1, Math.round((px - 34) / 596 * (S.dl - 1)))), X = 34 + 596 * i / (S.dl - 1);
      c.setAttribute('x1', X); c.setAttribute('x2', X); od.classList.remove('wyciszony');
      od.innerHTML = `<b>Tura ${S.od + i}</b> ` + S.l.slice().sort((a, b) => (b.v[i] || 0) - (a.v[i] || 0)).map(q => `<span><i style="background:${q.k}"></i><b>${q.v[i] || 0}%</b> ${esc(narod(q.n).nazwa)}</span>`).join(''); };
    svg.onpointerleave = () => { c.setAttribute('x1', -9); c.setAttribute('x2', -9); od.classList.add('wyciszony'); od.textContent = stary; };
  };
  WO.chwileHtml = ile => { const l = ((UI.stan.zw || {}).hist || []).slice(-ile).reverse(); return l.length ? `<div class="raport zw-chwile">${l.map(x => `<div><span class="wyciszony">Tura ${x.r}</span> ${esc(x.t)}</div>`).join('')}</div>` : '<div class="wyciszony">Jeszcze nic ważnego się nie wydarzyło.</div>'; };
  zakladki.push({ id: 'historia', nazwa: 'Historia', html: () => `<p><button class="glowny" data-film>🎬 Film z partii</button></p>${WO.wykresHtml()}<h3 class="sekcja">Ważne chwile</h3>${WO.chwileHtml(80)}`, obsluga: o => { WO.wykresObsluga(o); WO.obsluzOprawe(o); } });

  WO.zwyciestwo = function (z) {
    if (z) zak = z;
    const widoczne = zakladki.filter(x => !(x.ukryta && x.ukryta())), Zk = widoczne.find(x => x.id === zak) || widoczne[0];
    const o = okno(`<h2>${ikona('zadania')} Zwycięstwo ${temat('zwyciestwo')}</h2>
      <div class="zakladki wp-zakladki">${widoczne.map(x => { const l = x.licznik ? x.licznik() : 0; return `<button data-zzak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}${l ? ` <b class="wp-ile">${l}</b>` : ''}</button>`; }).join('')}</div>
      ${Zk.html()}`, { klasa: 'szerokie wp-okno' });
    WO.obsluz(o, () => WO.zwyciestwo());
    o.querySelectorAll('[data-zzak]').forEach(b => b.onclick = () => WO.zwyciestwo(b.dataset.zzak));
    o.querySelectorAll('[data-zw-okno]').forEach(b => b.onclick = () => (b.dataset.zwOkno === 'ekspansja' ? WO.ekspansja('moje') : b.dataset.zwOkno === 'arsenal' ? WO.arsenal('zaglada') : WO.lista(b.dataset.zwOkno === 'blok' ? 'swiat' : undefined)));
    if (Zk.obsluga) Zk.obsluga(o);
  };
  // przycisk w pasku u góry: najlepsza droga i jej postęp
  WO.pasekZwyciestwa = function () {
    const x = M.najlepszaDroga(UI.stan, UI.ja), D = x && M.DROGI[x.id], l = WO.ileNagrod();
    return x ? `<button class="stat" id="b-zad" title="${esc(D.nazwa)}: ${pr(x.p)}${l ? `. Nagrody do wybrania: ${l}` : ''}">${ikona('zadania')}<span><small>Zwycięstwo</small>${D.ikona} ${pr(x.p)}${l ? ` <b class="wp-ile">${l}</b>` : ''}</span><span class="poziom zad"><span style="width:${Math.round(x.p * 100)}%"></span></span></button>` : '';
  };
  // koniec gry: zakończenie drogi, wykres i ostatnie chwile
  WO.koniecHtml = function (k) {
    const D = k && M.DROGI[k.powod], Zw = k && k.zwyciezca ? narod(k.zwyciezca) : null;
    return { tytul: Zw ? `${D ? D.ikona : '🏆'} ${esc(Zw.nazwa)}` : 'Koniec gry', droga: D ? D.nazwa : '',
      tekst: D ? D.final : k && k.powod === 'ostatni' ? 'Ostatni gracz, który przetrwał.' : 'Wszystkie państwa graczy upadły.', razem: k && k.razem ? k.razem.map(kto).join(', ') : '' };
  };
});
