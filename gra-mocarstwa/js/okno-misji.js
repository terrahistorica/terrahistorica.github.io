// ============================================================================
//  MOCARSTWA – okna trybu wyzwań i kampanii: lista misji, wybór kraju i poziomu, cel w trakcie gry, decyzje, wynik z medalem
//  Zasady: js/misje.js, wyzwania: js/wyzwania.js, kampanie: js/kampanie.js. Medale pamięta przeglądarka (WO.medale).
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, temat, esc, kropka, narod, kasa, wykonaj, tury, zamknijOkno, renderuj } = WO.P, json = WO.pom.json, R = M.ZASADY.misje;
  const pr = x => Math.round(x * 100) + '%', ZNAK = ['', '🥉', '🥈', '🥇'], KLUCZ = 'gra-mocarstwa-medale';

  // ---- Medale: { misja: { poziom: 1–3 } } – najlepszy wynik na każdym poziomie ----
  WO.medale = () => { try { return JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch (e) { return {}; } };
  WO.zapiszMedal = (id, poz, medal) => { const x = WO.medale(); x[id] = x[id] || {}; if (medal > (x[id][poz] || 0)) { x[id][poz] = medal; try { localStorage.setItem(KLUCZ, JSON.stringify(x)); } catch (e) { /* bez pamięci przeglądarki gra działa dalej */ } return true; } return false; };
  WO.ileMedali = lista => { const x = WO.medale(); return lista.filter(id => Object.values(x[id] || {}).some(Boolean)).length; };
  WO.medaleHtml = id => { const x = WO.medale()[id] || {}; return Object.entries(R.poziomy).filter(([k]) => x[k]).map(([k, P]) => `<span title="${esc(P.nazwa)}: ${esc(R.medale[x[k]])}">${ZNAK[x[k]]} ${esc(P.nazwa)}</span>`).join(''); };

  // ---- Lista wyzwań ----
  WO.wyzwania = function (wstecz) {
    const o = okno(`<h2>🏅 Wyzwania ${temat('wyzwania')}</h2>
      <div class="karty mi-karty">${M.WYZWANIA.map(id => { const D = M.MISJE[id], sc = window.SCENARIUSZE[D.scenariusz]; return `<button class="karta" data-misja="${id}"><span class="mi-ikona">${D.ikona}</span><h3>${esc(D.nazwa)}</h3><p>${esc(D.opis)}</p><p class="mi-cechy"><span>${sc.rok}</span><span>${D.limit} ${tury(D.limit)}</span>${WO.medaleHtml(id)}</p></button>`; }).join('')}</div>
      <div class="stopka"><button id="mi-wstecz">← Wstecz</button></div>`, { zamykalne: false, klasa: 'szerokie' });
    o.querySelectorAll('[data-misja]').forEach(b => b.onclick = () => WO.wybierzMisje(b.dataset.misja, () => WO.wyzwania(wstecz)));
    o.querySelector('#mi-wstecz').onclick = wstecz;
  };
  // ---- Jedna misja przed startem: kraj, poziom, cel, medale ----
  let wyb = { poz: 'sredni', n: '' };
  WO.wybierzMisje = function (id, wstecz) {
    const D = M.MISJE[id], sc = window.SCENARIUSZE[D.scenariusz]; if (!D.kraje.includes(wyb.n)) wyb.n = D.kraje[0];
    const lim = M.limitMisji(D, wyb.poz), med = (WO.medale()[id] || {})[wyb.poz] || 0;
    const o = okno(`<h2>${D.ikona} ${esc(D.nazwa)}</h2><p class="mi-opis">${esc(D.opis)}</p>
      <div class="mi-cel"><div><small>Cel</small><b>${esc(M.celMisji(D, wyb.poz))}</b></div><div><small>Czas</small><b>${lim} ${tury(lim)}</b></div>${D.trudne ? `<div class="mi-szeroko"><small>Przeszkody</small><span>${esc(D.trudne)}</span></div>` : ''}</div>
      ${D.kraje.length > 1 ? `<h3 class="sekcja">Państwo</h3><div class="panstwa-wybor">${D.kraje.map(n => `<button class="${n === wyb.n ? 'wybrany' : ''}" data-kraj="${n}">${kropka(sc.narody[n].kolor)}${esc(sc.narody[n].nazwa)}</button>`).join('')}</div>` : ''}
      <h3 class="sekcja">Poziom trudności ${temat('wyzwania')}</h3>
      <div class="panstwa-wybor">${Object.entries(R.poziomy).map(([k, P]) => `<button class="${k === wyb.poz ? 'wybrany' : ''}" data-poz="${k}">${esc(P.nazwa)}${(WO.medale()[id] || {})[k] ? ' ' + ZNAK[WO.medale()[id][k]] : ''}</button>`).join('')}</div>
      <div class="opis">${esc(M.opisPoziomuMisji(D, wyb.poz))}</div>
      ${D.medale ? `<h3 class="sekcja">Medale</h3><div class="mi-medale">${D.medale.map((x, i) => `<div class="${med > i ? 'jest' : ''}"><span>${ZNAK[i + 1]}</span><span>${esc(x)}</span></div>`).join('')}</div>` : ''}
      <div class="stopka"><button id="mi-wstecz">← Wstecz</button><button class="glowny" id="mi-start">Rozpocznij ▶</button></div>`, { zamykalne: false, klasa: 'srednie' });
    o.querySelectorAll('[data-kraj]').forEach(b => b.onclick = () => { wyb.n = b.dataset.kraj; WO.wybierzMisje(id, wstecz); });
    o.querySelectorAll('[data-poz]').forEach(b => b.onclick = () => { wyb.poz = b.dataset.poz; WO.wybierzMisje(id, wstecz); });
    o.querySelector('#mi-wstecz').onclick = wstecz;
    o.querySelector('#mi-start').onclick = () => WO.P.rozpocznijMisje({ misja: id, n: wyb.n, poz: wyb.poz });
  };

  // ---- Górny pasek: cel i zostało tur ----
  WO.pasekMisji = function () {
    const s = UI.stan, D = M.misjaDef(s), p = M.postepMisji(s), z = M.zostaloTur(s), czeka = M.scenaMisji(s) ? 1 : 0;
    return `<button class="stat" id="b-zad" title="${esc(D.nazwa)}: ${pr(p)}">${WO.P.ikona('zadania')}<span><small>${esc(D.nazwa)}</small>${D.ikona} ${M.medalMisji(s) && !D.odRazu ? ZNAK[M.medalMisji(s)] : pr(p)} · ${z} ${tury(z)}${czeka ? ' <b class="wp-ile">!</b>' : ''}</span><span class="poziom zad"><span style="width:${Math.round(p * 100)}%"></span></span></button>`;
  };
  const czescHtml = c => { const p = c.pas !== undefined ? Math.max(0, Math.min(1, c.pas)) : c.ok ? 1 : c.p !== undefined ? c.p : c.cel ? Math.max(0, Math.min(1, c.jest / c.cel)) : 0; return `<div class="mi-czesc ${c.zle ? 'zle' : c.ok ? 'dobrze' : ''}"><span>${c.ok ? '✔' : '○'} ${esc(c.opis)}</span><b>${esc(c.t !== undefined ? c.t : `${M.liczba(c.jest)} / ${M.liczba(c.cel)}`)}</b><span class="zw-pasek"><span style="width:${Math.round(p * 100)}%"></span></span></div>`; };
  // ---- Okno misji w trakcie gry ----
  WO.misja = function () {
    const s = UI.stan, D = M.misjaDef(s), m = s.misja; if (!D) return;
    const z = M.zostaloTur(s), S = M.scenaMisji(s), dz = Object.entries(D.dzialania || {}).filter(([, X]) => !X.ukryte || !X.ukryte(s, m.n, m)), med = M.medalMisji(s), nag = WO.ileNagrod();
    const o = okno(`<h2>${D.ikona} ${esc(D.nazwa)} ${temat('wyzwania')}</h2>
      <div class="mi-cel"><div><small>Cel</small><b>${esc(M.celMisji(D, m.poz))}</b></div><div><small>Zostało</small><b>${z} ${tury(z)}</b></div><div><small>Poziom</small><b>${esc(R.poziomy[m.poz].nazwa)}</b></div>${med ? `<div><small>Teraz masz</small><b>${ZNAK[med]} ${R.medale[med]}</b></div>` : ''}</div>
      ${S ? `<button class="mi-scena-przycisk" id="mi-scena"><span>${S.ikona || '❗'}</span><b>${esc(S.t)}</b><small>Czeka na decyzję</small></button>` : ''}
      <div class="mi-czesci">${M.czesciMisji(s).map(czescHtml).join('')}</div>
      ${WO.misjaDodatki.map(f => f(s, D, m) || '').join('')}
      ${dz.length ? `<h3 class="sekcja">Działania</h3><div class="mi-dzialania">${dz.map(([id, X]) => { const b = M.bladDzialania(s, id), k = M.kosztDzialania(s, id); return `<button class="wp-akcja" data-wp='${json({ typ: 'misja', co: 'dzialanie', id })}' ${b ? 'disabled' : ''} title="${esc(b || '')}"><span class="wp-ikona">${X.ikona}</span><b>${esc(M.tekstMisji(s, X.nazwa))}</b><small>${esc(M.tekstMisji(s, X.opis))}</small><small>${k ? kasa(k) : 'za darmo'}${b ? ` · <span class="czerwony">${esc(b)}</span>` : ''}</small></button>`; }).join('')}</div>` : ''}
      ${m.h.length ? `<details class="sekcja-zwijana"><summary>Historia (${m.h.length})</summary><div class="mi-historia">${m.h.slice().reverse().map(x => `<div><small>tura ${x.r - m.od + 1}</small> ${esc(x.t)}</div>`).join('')}</div></details>` : ''}
      <div class="stopka"><button id="mi-zad">🎯 Zadania i nagrody${nag ? ` <b class="wp-ile">${nag}</b>` : ''}</button>${med && D.typ === 'wyzwanie' && !D.odRazu ? '<button id="mi-koniec">🏁 Zakończ teraz</button>' : ''}<button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => { wykonaj(JSON.parse(b.dataset.wp)); if (!UI.stan.koniec) WO.misja(); });
    o.querySelectorAll('[data-zamknij]').forEach(b => b.onclick = zamknijOkno);
    if (S) o.querySelector('#mi-scena').onclick = () => WO.scenaMisji(() => WO.misja());
    o.querySelector('#mi-zad').onclick = () => WO.zwyciestwo('zadania');
    if (o.querySelector('#mi-koniec')) o.querySelector('#mi-koniec').onclick = async () => { if (await WO.P.pytaj(`Zakończyć wyzwanie teraz?\n\nWynik: ${R.medale[med]}. Dalsza gra może go jeszcze poprawić albo pogorszyć.`, { tak: 'Zakończ', ikona: '🏁' })) wykonaj({ typ: 'misja', co: 'zakoncz' }); };
  };
  { const f = WO.pasekZwyciestwa; WO.pasekZwyciestwa = () => (M.jestMisja(UI.stan) ? WO.pasekMisji() : f()); }
  WO.okna.misja = () => { if (!WO.scenaMisji(() => WO.misja())) WO.misja(); };
  WO.misjaDodatki = [];   // kampanie i gra organizacją dopisują tu swoje części okna
  // ---- Decyzja: scena z wyborem; dalej() po ostatniej ----
  WO.scenaMisji = function (dalej) {
    const s = UI.stan, S = UI.ja && M.jestMisja(s) && UI.ja === s.misja.n && !s.koniec ? M.scenaMisji(s) : null; if (!S) return false;
    const opc = M.opcjeSceny(s);
    const o = okno(`<div class="mi-scena"><div class="mi-obraz">${S.ikona || '📜'}</div><h2>${esc(M.tekstMisji(s, S.t))}</h2><p>${esc(M.tekstMisji(s, S.tekst))}</p></div>
      <div class="ry-wybory">${opc.map(x => `<button data-i="${x.i}" ${x.blad ? 'disabled' : ''}><b>${esc(x.t)}</b><span class="kr-skutki">${x.o ? `<span>${esc(x.o)}</span>` : ''}${x.sk.map(q => `<span class="${q.dobry ? 'dobry' : 'zly'}">${esc(q.t)}</span>`).join('')}${x.blad ? `<span class="zly">${esc(x.blad)}</span>` : ''}${!x.o && !x.sk.length && !x.blad ? '<span>bez kosztów</span>' : ''}</span></button>`).join('')}</div>
      <div class="stopka"><button id="mi-potem">Zdecyduję później</button></div>`, { klasa: 'srednie okno-sceny', zamykalne: false });
    const nastepna = () => { if (!UI.ja || UI.stan.koniec) return; zamknijOkno(); if (!WO.scenaMisji(dalej) && dalej) dalej(); };
    o.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const w = wykonaj({ typ: 'misja', co: 'scena', i: +b.dataset.i }); if (w.ok) nastepna(); });
    o.querySelector('#mi-potem').onclick = () => { zamknijOkno(); if (dalej) dalej(); };
    return true;
  };

  // ---- Wynik ----
  { const f = WO.koniecHtml; WO.koniecHtml = k => {
    const s = UI.stan, D = M.misjaDef(s), m = s.misja; if (!k || k.powod !== 'misja' || !D) return f(k);
    const nowy = m.wynik.wygrana && !m.wynik.zapis && WO.zapiszMedal(D.id, m.poz, m.wynik.medal); m.wynik.zapis = 1; if (nowy) m.wynik.nowy = 1;
    return { tytul: m.wynik.wygrana ? `${ZNAK[m.wynik.medal]} ${esc(D.nazwa)}` : `🏳️ ${esc(D.nazwa)}`, droga: m.wynik.wygrana ? `${R.medale[m.wynik.medal]} · poziom ${R.poziomy[m.poz].nazwa.toLowerCase()}${m.wynik.nowy ? ' · nowy najlepszy wynik' : ''}` : '', tekst: m.wynik.tekst, razem: '',
      dodatek: `<div class="mi-czesci">${M.czesciMisji(s).map(czescHtml).join('')}</div>`, przyciski: WO.przyciskiKonca(s, D, m) };
  }; }
  // przyciski pod wynikiem: [{ id, t, glowny, f }] – kampanie dodają „Następny rozdział”
  WO.przyciskiKonca = (s, D, m) => [{ id: 'k-jeszcze', t: '🔁 Jeszcze raz', glowny: !m.wynik.wygrana, f: () => WO.P.rozpocznijMisje({ misja: D.id, n: m.n, poz: m.poz }) }, { id: 'k-wyzwania', t: '🏅 Wyzwania', glowny: m.wynik.wygrana, f: () => { WO.P.usunZapis(); UI.ja = null; WO.wyzwania(WO.P.menuStart); } }];
});
