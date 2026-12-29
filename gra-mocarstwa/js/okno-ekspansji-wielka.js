// ============================================================================
//  MOCARSTWA – okno „Ekspansja”: wielkie projekty, panowanie nad obszarem, osady, reaktory na hel-3, broń na orbicie, protektoraty
//  Zasady: js/ekspansja-wielka.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, temat, esc, narod, kasa } = P, X = WO.eks, F = M.ZASADY.ekspansja.wielka, { akcja, powod, t, eks, kto, dzialanie, proc } = X;
  const skutki = mod => `<span class="kr-skutki">${X.korzysc({ mod })}</span>`, kor = k => `<span class="kr-skutki">${X.korzysc(k)}</span>`;
  const mocny = (tresc, a, pytaj, tak) => `<button class="maly grozny" data-wp='${WO.pom.json(a)}' data-pytaj="${esc(pytaj)}" data-tak="${esc(tak)}">${tresc}</button>`;

  // ---- wielki projekt i władza nad obszarem: nad kartami sektorów w każdym obszarze ----
  const projekt = o => {
    const s = UI.stan, ja = UI.ja, p = M.WIELKIE[o]; if (!p || !M.wielkieProjekty(s).includes(o)) return ''; const w = M.wlascicielProjektu(s, o), b = M.budowaProjektu(s, ja), moj = b && b.id === o, c = M.rataProjektu(s, ja, o), inni = M.scen(s).grywalne.filter(n => n !== ja && narod(n).zyje && (M.budowaProjektu(s, n) || {}).id === o), blad = moj || w ? '' : M.bladProjektu(s, ja, o);
    return `<div class="kr-karta ek-wielki ${w === ja || moj ? 'dziala' : ''}"><b>${p.ikona} ${esc(p.nazwa)}</b>${kor(p.kor)}${w ? '' : `<span class="rzad">Każda rata:</span>${X.materialy ? X.materialy(M.materialyRaty(s, ja, o)) : ''}`}${p.opis ? `<small class="zielony">${esc(p.opis)}</small>` : ''}
      ${w ? `<span>Właściciel: ${w === ja ? '<b class="zloty">ty</b>' : kto(w)}</span>` : moj ? `<span class="zloty">🏗️ Budowa: jeszcze ${t(b.za)}, co turę ${kasa(c)}</span>${mocny('Porzuć', eks('porzuc'), `Porzucić budowę? Wróci ${Math.round(F.projekt.zwrot * 100)}% pieniędzy.`, 'Porzuć')}` : akcja(eks('projekt', { p: o }), `Zacznij <small>${kasa(c)} × ${t(F.projekt.tury)}</small>`, blad, 'glowny') + powod(blad)}
      ${inni.length && !w ? `<small class="czerwony">Budują już: ${inni.map(kto).join(', ')}</small>` : ''}</div>`;
  };
  for (const o of Object.keys(M.OBSZARY)) { const g = X.gora[o]; X.gora[o] = () => `<div class="kr-karty ek-gora">${X.wladza ? X.wladza(o) : ''}${projekt(o)}</div>${g ? g() : ''}`; }

  // ---- karta sektora: kto był pierwszy, hel-3, osada ----
  X.karta.push((id, S) => {
    const s = UI.stan, ja = UI.ja, p = M.pierwszyWSektorze(s, id), o = M.osada(s, id), moj = M.prowadzi(s, id) === ja, O = F.osada; let w = '';
    if (p && !S.jeden) w += `<small class="${p === ja ? 'zloty' : 'wyciszony'}">Pierwszy na miejscu: ${p === ja ? 'ty' : kto(p)} (moc +${Math.round(F.pierwszy * 100)}%)</small>`;
    if (o) w += `<small>🏘️ ${esc(M.NAZWY_OSAD[o.p])}: <b>${M.liczba(o.l, 1)}</b> z ${O.ludzie[o.p]} tys. mieszkańców</small>`;
    if (moj && M.mozeBycOsada(id) && M.poziomPlacowki(s, ja, id) >= 3 && (!o || o.p < 3)) { const b = M.bladOsady(s, ja, id), n = (o ? o.p : 0) + 1; w += akcja(eks('osada', { s: id }), `🏘️ ${esc(M.NAZWY_OSAD[n][0].toUpperCase() + M.NAZWY_OSAD[n].slice(1))} <small>${kasa(M.cenaOsady(s, ja, id))} · do ${kasa(Math.round(M.dochodOsady(id, n) * M.mnoznikCenBroni(s, ja) * 10) / 10)} na turę</small>`, b) + powod(b); }
    return w;
  });

  // ---- przegląd ----
  // karta w przeglądzie: tura startu tylko wtedy, gdy ten obszar otwiera się później niż pozostałe (wspólna jest w nagłówku), dalej – czego brakuje
  const stanProjektu = o => {
    const s = UI.stan, ja = UI.ja, Q = M.wymogiProjektu(s, ja, o), b = M.bladProjektu(s, ja, o); if (!b) return '<b class="zielony">Możesz zacząć</b>';
    if (s.runda < Q.od && Q.od > F.projekt.od) return `<small class="wyciszony">🔒 od tury ${Q.od}</small>`;
    if (Q.ile[0] < Q.ile[1] || Q.poz[0] < Q.poz[1]) return `<small class="wyciszony">Placówki ${Math.min(Q.ile[0], Q.ile[1])} z ${Q.ile[1]}${Q.ile[0] && Q.poz[0] < Q.poz[1] ? `, potrzebny poziom ${Q.poz[1]}` : ''}</small>`;
    return s.runda < Q.od ? '<b class="zielony">Placówki gotowe</b>' : `<small class="wyciszony">${esc(b)}</small>`;
  };
  X.przeglad.push(() => {
    const s = UI.stan, ja = UI.ja, pros = M.prosbyOchrony(s, ja), prot = M.protektoraty(s, ja), e = narod(ja).eks || {}, H = F.hel, Pt = F.protektorat, l = M.wielkieProjekty(s);
    const ochrona = `${pros.map(p => `<div class="wp-zdarzenie"><span class="wp-ikona">🤲</span><span><b>${kto(p.k)} prosi o ochronę</b><small>baza i surowce dla ciebie, w zamian obrona · jeszcze ${t(Math.max(1, p.do - s.runda))}</small></span>${akcja(eks('ochrona', { cel: p.k, zgoda: 1 }), 'Przyjmij', prot.length >= Pt.max ? `Najwyżej ${Pt.max} protektoraty.` : '', 'glowny')}${akcja(eks('ochrona', { cel: p.k, zgoda: 0 }), 'Odmów', null)}</div>`).join('')}
      ${prot.length ? `<h3 class="sekcja">Protektoraty <small class="wyciszony">${prot.length} z ${Pt.max}</small></h3><div class="kr-karty">${prot.map(p => { const wr = ((s.eks || {}).pom || []).find(q => q.k === p.k); return `<div class="kr-karta ${wr ? 'ry-wrog' : ''}"><b>${kto(p.k)}</b>${wr ? `<span class="czerwony">⚠ Napada: ${kto(wr.a)}</span><button class="maly wojna" data-otworz="dyplomacja:${wr.a}">Broń go</button>` : `<span>Podatki <b class="zielony">+${proc(Pt.podatki)}</b>, surowce, baza</span>`}${mocny('Zakończ ochronę', eks('porzucOchrone', { cel: p.k }), `Zakończyć ochronę: ${narod(p.k).nazwa}? Relacje −15.`, 'Zakończ')}</div>`; }).join('')}</div>` : ''}`;
    const wielkie = l.length ? `<h3 class="sekcja">Wielkie projekty ${s.runda < F.projekt.od ? `<small class="wyciszony">od tury ${F.projekt.od}</small> ` : ''}${temat('wielka')}</h3><div class="kr-karty">${l.map(o => { const w = M.wlascicielProjektu(s, o), b = M.budowaProjektu(s, ja), p = M.WIELKIE[o]; return `<button class="kr-karta ek-obszar ${w === ja || (b && b.id === o) ? 'dziala' : ''}" data-obszar="${o}"><b>${p.ikona} ${esc(p.nazwa)}</b>${kor(p.kor)}<span>${w ? `Właściciel: ${w === ja ? '<b class="zloty">ty</b>' : kto(w)}` : b && b.id === o ? `<b class="zloty">Budujesz: jeszcze ${t(b.za)}</b>` : stanProjektu(o)}</span></button>`; }).join('')}</div>` : '';
    const kosmos = [], hel = M.helNaTure(s, ja);
    if (hel || narod(ja).sur.hel3 || e.reak) kosmos.push(dzialanie('☀️ Reaktory na hel-3', [`Reaktory <b>${e.reak || 0}</b> z ${H.max}`, `Hel-3 <b>${M.ilosc('hel3', narod(ja).sur.hel3 || 0)}</b> (${hel ? '+' + M.liczba(hel, 1) : '0'} na turę)`, skutki(H.mod)], (e.reak || 0) < H.max && eks('reaktor'), `Zbuduj <small>${kasa(M.EKS.cena(s, ja, H.koszt))} · hel-3 ${M.ilosc('hel3', H.reaktor)}</small>`, M.bladReaktora(s, ja)));
    if (M.jestBronOrbity(s)) {
      const O = F.orbita, wr = M.wrogowie(s, ja).filter(x => M.mocarstwo(s, x));
      for (const [k, B] of Object.entries(M.BRON_ORBITY)) { const p = M.bronOrbity(s, ja, k), b = M.bladBroniOrbity(s, ja, k); kosmos.push(dzialanie(`${B.ikona} ${esc(B.nazwa)}`, [`Poziom <b>${p}</b> z ${O.max}`, B.mod ? skutki(B.mod) : `<span class="kr-skutki"><span class="dobry">szansa zestrzelenia rakiet +${Math.round(O.tarcza * 100)}%</span></span>`], p < O.max && eks('orbita', { r: k }), `Wyślij <small>${kasa(M.EKS.cena(s, ja, O.koszt[k] * (1 + p)))}</small>`, b)); }
      if (wr.length || (e.slep >= s.runda)) kosmos.push(`<div class="kr-karta"><b>🔦 Oślepienie satelitów</b>${e.slep >= s.runda ? `<small class="czerwony">Twoje satelity są ślepe: siła −${Math.round(O.oslep.sila * 100)}%</small>` : ''}<span>Wróg: siła <b class="zielony">−${Math.round(O.oslep.sila * 100)}%</b> na ${t(O.oslep.trwa)}</span>${wr.map(x => { const b = M.bladOslepienia(s, ja, x); return akcja(eks('oslep', { cel: x }), `${kto(x)} <small>${kasa(M.EKS.cena(s, ja, O.oslep.koszt))}</small>`, b, 'wojna') + powod(b); }).join('')}</div>`);
    }
    return `${ochrona}${wielkie}${kosmos.length ? `<h3 class="sekcja">Kosmos: energia i broń</h3><div class="kr-karty">${kosmos.join('')}</div>` : ''}`;
  });
  X.po.push(o => o.querySelectorAll('[data-otworz]').forEach(b => { b.onclick = () => WO.otworz(b.dataset.otworz); }));
});
