// ============================================================================
//  MOCARSTWA – okna walki o wpływy: lista krajów („Wpływy”) i okno jednego kraju
//  Przyciski działają bez osobnej obsługi: data-wp='{"typ":"wplyw",…}' to gotowa akcja gry; pola z data-pole w tym samym
//  .wp-form dopisują do niej wartości. Kolejne etapy dokładają zakładki (zakladki) i części okna kraju (sekcje).
// ============================================================================
(function () {
  'use strict';
  window.OknoWplywow = function (P) {
    const { M, UI, GM, okno, wykonaj, temat, esc, kropka, narod, kasa, ikona, renderuj, zamknijOkno, pytaj, komunikat } = P;
    const R = M.ZASADY.wplywy, WP = M.WPLYWY, W = { P, zakladki: [], sekcje: [], panel: [], znaczkiKraju: [] };
    W.rywal = {};   // wybrany rywal w kraju (działania przeciw rywalowi)
    const pr = x => M.liczba(x, x < 10 && x % 1 ? 1 : 0) + '%', znak = x => (x > 0 ? '+' : x < 0 ? '−' : '') + M.liczba(Math.abs(x), 1) + '%';
    const json = o => esc(JSON.stringify(o));
    const tury = P.tury;
    W.pom = { pr, znak, json };

    // pasek 100%: mocarstwa w swoich kolorach, reszta = niezależność
    W.pasek = function (k, duzy) {
      const l = M.wplywyKraju(UI.stan, k), nz = M.niezaleznosc(UI.stan, k);
      return `<span class="wp-pasek ${duzy ? 'duzy' : ''}" role="img" aria-label="${esc(l.map(x => `${narod(x.n).nazwa} ${Math.round(x.ile)}%`).concat(`niezależność ${Math.round(nz)}%`).join(', '))}">
        ${l.map(x => `<span class="${x.n === UI.ja ? 'moje' : ''}" style="width:${x.ile}%;background:${GM.kolor(narod(x.n).kolor)}" title="${esc(narod(x.n).nazwa)} ${pr(x.ile)}"></span>`).join('')}
        ${duzy ? [25, 50, 75].map(p => `<i style="left:${p}%"></i>`).join('') : ''}</span>`;
    };
    W.udzialy = (k, ile = 6) => M.wplywyKraju(UI.stan, k).slice(0, ile).map(x => `<span class="${x.n === UI.ja ? 'zloty' : ''}">${kropka(narod(x.n).kolor)}${esc(narod(x.n).nazwa)} <b>${pr(x.ile)}</b></span>`).join('')
      + `<span class="wyciszony">Niezależność <b>${pr(M.niezaleznosc(UI.stan, k))}</b></span>`;
    const status = k => {
      const s = UI.stan, pat = M.patroni(s, k), st = M.strefaKraju(s, k);
      if (pat.length) return `<span class="znacznik ${pat.includes(UI.ja) ? 'sojusz' : ''}">satelita: ${pat.map(p => esc(narod(p).nazwa)).join(', ')}</span>`;
      if (st) return `<span class="znacznik ${st === UI.ja ? 'sojusz' : ''}">strefa: ${esc(narod(st).nazwa)}</span>`;
      return M.sporny(s, k) ? '<span class="znacznik wojna">sporny</span>' : '';
    };
    W.status = status;

    // wspólna obsługa przycisków; odswiez = co pokazać po udanej akcji
    W.obsluz = function (o, odswiez) {
      o.querySelectorAll('[data-wp]').forEach(b => b.onclick = async () => {
        const a = JSON.parse(b.dataset.wp), f = b.closest('.wp-form');
        if (f) f.querySelectorAll('[data-pole]').forEach(x => { a[x.dataset.pole] = x.type === 'number' ? +x.value : x.value; });
        if (b.dataset.pytaj && !(await pytaj(b.dataset.pytaj, { tak: b.dataset.tak || 'Tak', grozne: true }))) return;
        if (wykonaj(a).ok && !(UI.stan.koniec && UI.stan.koniec.pokazane && !document.querySelector('#okno'))) odswiez();
      });
      o.querySelectorAll('[data-kraj]').forEach(b => b.onclick = () => W.kraj(b.dataset.kraj));
      o.querySelectorAll('[data-na-mape]').forEach(b => b.onclick = () => { const k = b.dataset.naMape; zamknijOkno(); UI.wybrane = narod(k).stolica; renderuj(); GM.pokaz(M.scen(UI.stan).terytoria[narod(k).stolica].s, 4.5); });
    };

    // ---- Okno kraju ----------------------------------------------------------------
    let skala = 1;
    const licznik = () => { const w = M.wolneWplywy(UI.stan, UI.ja), l = M.limitWplywow(UI.stan, UI.ja); return `<span class="wp-licznik ${w ? '' : 'czerwony'}">Działania <b>${w} / ${l}</b></span>`; };
    W.licznik = licznik;
    // karta działania: nazwa, koszt, zysk; zablokowana pokazuje powód
    W.karta = function (k, co, dodatek = {}, opcje = {}) {
      const s = UI.stan, ja = UI.ja, A = WP.akcje[co], a = Object.assign(A.skala ? { skala } : {}, A.rywal && W.rywal[k] ? { rywal: W.rywal[k] } : {}, dodatek);
      const bl = M.bladWplywu(s, ja, k, co, a), prog = M.wplyw(s, k, ja) < (A.prog || 0), z = M.zyskWplywu(s, ja, k, co, a), c = M.cenaWplywu(s, ja, k, co, a);
      const cz = z.czynniki.map(x => `${x[0]} ×${M.liczba(x[1], 2)}`).join(', ');
      return `<button class="wp-akcja ${prog ? 'zamknieta' : ''}" data-co="${co}" data-wp='${json(Object.assign({ typ: 'wplyw', co, cel: k }, a))}' ${bl ? 'disabled' : ''} ${opcje.pytaj || (WP.ostrzezenie && WP.ostrzezenie(s, ja, k)) ? `data-pytaj="${esc(opcje.pytaj || WP.ostrzezenie(s, ja, k))}"` : ''} title="${esc([A.nazwa, bl, cz].filter(Boolean).join(' · '))}">
        <span class="wp-ikona">${opcje.ikona || (co === 'baza' ? window.GraMapa.znak('baza', undefined, 24) : A.ikona)}</span><b>${esc(opcje.nazwa || A.nazwa)}</b>
        <small>${prog ? `🔒 od ${A.prog}%` : `${c ? kasa(c) : A.info ? '' : 'bez kosztu'}${z.ile ? ` · <span class="${z.ile > 0 ? 'zielony' : 'czerwony'}">${znak(z.ile)}</span>` : ''}${A.info && A.info(s, ja, k) ? ' · ' + A.info(s, ja, k) : ''}`.replace(/^ · /, '')}</small>
        ${opcje.dopisek && !prog ? `<small class="wyciszony">${esc(opcje.dopisek)}</small>` : ''}
        ${bl && !prog ? `<small class="wp-powod">${esc(bl)}</small>` : ''}</button>`;
    };
    W.kraj = function (k) {
      const s = UI.stan, ja = UI.ja, C = narod(k), stale = M.staleWplywy(s, k, ja), moj = M.wplyw(s, k, ja);
      const grupy = Object.entries(WP.GRUPY).map(([g, nazwa]) => {
        const l = Object.entries(WP.akcje).filter(([, A]) => A.grupa === g && !A.osobno && !(A.ukryta && A.ukryta(s, ja, k))).sort((a, b) => (a[1].prog || 0) - (b[1].prog || 0));
        return l.length ? `<h3 class="sekcja">${nazwa}</h3><div class="wp-akcje">${l.map(([co]) => W.karta(k, co)).join('')}</div>` : '';
      }).join('');
      const o = okno(`<h2>${kropka(C.kolor)}${esc(C.nazwa)} <small>${esc(M.REGIONY[M.region(s, k)])}</small> ${temat('wplywy', 'Zasady')}</h2>
        ${W.pasek(k, true)}
        <div class="wp-udzialy">${W.udzialy(k)}</div>
        <div class="wp-stan"><span>Twoje wpływy <b class="zloty">${pr(moj)}</b></span><span title="${esc(stale.zrodla.map(x => `${x[0]} ${znak(x[1])}`).join(', '))}">Co turę <b class="${stale.ile > 0 ? 'zielony' : 'czerwony'}">${stale.ile ? znak(stale.ile) : moj > 0 && moj < R.progi.strefa ? znak(-R.zanik) : '0%'}</b></span>
          ${licznik()}<span>Skarbiec <b>${kasa(narod(ja).skarb)}</b></span>${status(k)}${M.jestPatronem(s, ja, k) ? '<button class="maly glowny" data-rozkazy>⛓ Rozkazy</button>' : ''}</div>
        ${W.sekcje.filter(x => x.przed).map(x => x.html(k)).join('')}
        <div class="wp-skala"><span class="wyciszony">Program</span>${[1, 2, 3].map(x => `<button class="maly ${skala === x ? 'glowny' : ''}" data-skala="${x}">${R.skala.nazwy[x]} <small>×${M.liczba(R.skala.zysk[x], 1)}</small></button>`).join('')}
          ${WP.rywale && WP.rywale(s, ja, k).length ? `<label class="wp-pole">Rywal <select data-rywal>${WP.rywale(s, ja, k).map(r => `<option value="${r}" ${W.rywal[k] === r ? 'selected' : ''}>${esc(narod(r).nazwa)}</option>`).join('')}</select></label>` : ''}</div>
        ${grupy}
        ${W.sekcje.filter(x => !x.przed).map(x => x.html(k)).join('')}
        <div class="wp-dane">${[['wplywyAkcje', 'Działania'], ['wplywyKraje', 'Kraje'], ['wplywyGosp', 'Gospodarka'], ['wplywyPol', 'Polityka i tajne'], ['wplywyWoj', 'Wojsko'], ['wplywySwiat', 'Świat']].map(x => temat(...x)).join(' ')}</div>
        <div class="stopka"><button data-wp-lista>← Wszystkie kraje</button><button data-na-mape="${k}">${ikona('mapa')} Na mapie</button><button data-zamknij>Zamknij</button></div>`, { klasa: 'szerokie wp-okno' });
      o.dataset.wpKraj = k;
      W.obsluz(o, () => W.kraj(k));
      const roz = o.querySelector('[data-rozkazy]'); if (roz) roz.onclick = () => W.satelita(k);
      o.querySelectorAll('[data-skala]').forEach(b => b.onclick = () => { skala = +b.dataset.skala; W.kraj(k); });
      if (o.querySelector('[data-rywal]')) o.querySelector('[data-rywal]').onchange = e => { W.rywal[k] = e.target.value; W.kraj(k); };
      o.querySelector('[data-wp-lista]').onclick = () => W.lista();
      for (const x of W.sekcje) if (x.obsluga) x.obsluga(o, k);
    };

    // ---- Lista krajów ------------------------------------------------------------------
    let filtr = 'moje', region = '', szukaj = '', zak = 'kraje', filtrRuszony = false;
    const FILTRY = [['moje', 'Moje'], ['strefa', 'Strefa'], ['sporne', 'Sporne'], ['wolne', 'Wolne'], ['wszystkie', 'Wszystkie']];
    W.zakladki.push({ id: 'kraje', nazwa: 'Kraje', html: krajeHtml, obsluga: krajeObsluga });
    function krajeHtml() {
      const s = UI.stan, ja = UI.ja, male = M.maleKraje(s), sas = new Set(M.sasiedniNarody(s, ja));
      const pasuje = { moje: k => M.wplyw(s, k, ja) > 0, strefa: k => M.wplyw(s, k, ja) >= R.progi.strefa, sporne: k => M.sporny(s, k), wolne: k => M.niezaleznosc(s, k) >= 75, wszystkie: () => true };
      if (!filtrRuszony && !male.some(pasuje.moje)) filtr = 'wszystkie';
      const lista = male.filter(k => pasuje[filtr](k) && (!region || M.region(s, k) === region)).sort((a, b) => M.wplyw(s, b, ja) - M.wplyw(s, a, ja) || sas.has(b) - sas.has(a) || narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl'));
      return `<div class="rzad wp-filtry">${FILTRY.map(([f, n]) => `<button class="maly ${filtr === f ? 'glowny' : ''}" data-filtr="${f}">${n} <small>${male.filter(pasuje[f]).length}</small></button>`).join('')}
          <select data-region aria-label="Region"><option value="">Cały świat</option>${Object.entries(M.REGIONY).filter(([r]) => male.some(k => M.region(s, k) === r)).map(([r, n]) => `<option value="${r}" ${region === r ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <input type="search" class="szukaj-kraju" data-szukaj-wp placeholder="Szukaj kraju…" aria-label="Szukaj kraju" value="${esc(szukaj)}"></div>
        <div class="wp-lista">${lista.map(k => `<button class="wp-wiersz" data-kraj="${k}" data-szukaj="${esc(narod(k).nazwa.toLowerCase())}">
          <span class="wp-nazwa">${kropka(narod(k).kolor)}<b>${esc(narod(k).nazwa)}</b>${sas.has(k) ? ' <small class="wyciszony">sąsiad</small>' : ''}${W.znaczkiKraju.map(f => f(k)).join('')}</span>${W.pasek(k)}
          <span class="wp-moje ${M.wplyw(s, k, ja) >= R.progi.strefa ? 'zielony' : ''}">${pr(M.wplyw(s, k, ja))}</span><span class="wp-status">${status(k)}</span></button>`).join('') || '<div class="wyciszony">Brak krajów.</div>'}</div>`;
    }
    function krajeObsluga(o) {
      const przesiej = () => o.querySelectorAll('.wp-wiersz').forEach(w => { w.hidden = !!szukaj && !w.dataset.szukaj.includes(szukaj.toLowerCase()); });
      o.querySelectorAll('[data-filtr]').forEach(b => b.onclick = () => { filtr = b.dataset.filtr; filtrRuszony = true; W.lista(); });
      o.querySelector('[data-region]').onchange = e => { region = e.target.value; W.lista(); };
      const i = o.querySelector('[data-szukaj-wp]'); i.oninput = () => { szukaj = i.value.trim(); przesiej(); }; przesiej();
    }
    W.lista = function (z) {
      if (z) zak = z;
      const s = UI.stan, ja = UI.ja, Zk = W.zakladki.find(x => x.id === zak) || W.zakladki[0], pkt = M.punktyZaStrefy(s, ja), N = narod(ja);
      const o = okno(`<h2>${ikona('wplywy')} Wpływy ${temat('wplywy')}</h2>
        <div class="wp-stan"><span>Strefa <b class="zloty">${M.strefa(s, ja).length}</b></span>${N.zad ? `<span>Nagroda za strefę <b>${M.liczba(Math.max(0, (N.zad.wpl || 0) - (N.zad.wplN || 0) * M.ZASADY.zwyciestwo.strefaNagroda), 1)}</b> / ${M.ZASADY.zwyciestwo.strefaNagroda} <small class="zielony">+${M.liczba(pkt, 1)} na turę</small></span>` : ''}${licznik()}<span>Skarbiec <b>${kasa(N.skarb)}</b></span></div>
        ${W.zakladki.length > 1 ? `<div class="zakladki wp-zakladki">${W.zakladki.map(x => { const l = x.licznik ? x.licznik() : 0; return `<button data-wzak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}${l ? ` <b class="wp-ile">${l}</b>` : ''}</button>`; }).join('')}</div>` : ''}
        ${Zk.html()}`, { klasa: 'szerokie wp-okno' });
      W.obsluz(o, () => W.lista());
      o.querySelectorAll('[data-wzak]').forEach(b => b.onclick = () => W.lista(b.dataset.wzak));
      if (Zk.obsluga) Zk.obsluga(o);
    };
    // liczba przy przycisku „Wpływy” (nowe wydarzenia, na które można odpowiedzieć)
    W.licznikPaska = () => W.zakladki.reduce((a, x) => a + (x.licznik ? x.licznik() : 0), 0);

    // ---- Panel kraju po kliknięciu na mapie ------------------------------------------------
    W.panelHtml = k => (M.malyKraj(UI.stan, k) ? `<div class="wp-panel"><div class="wp-panel-gora"><span>🌐 Wpływy <b class="zloty">${pr(M.wplyw(UI.stan, k, UI.ja))}</b></span>${status(k)}</div>${W.pasek(k, true)}
      <div class="wp-udzialy">${W.udzialy(k, 3)}</div>${W.panel.map(f => f(k)).join('')}<button class="maly glowny" data-kraj="${k}">🌐 Działaj</button></div>` : '');
    W.dymek = k => (M.malyKraj(UI.stan, k) ? '<br>' + (M.wplywyKraju(UI.stan, k).slice(0, 3).map(x => `${kropka(narod(x.n).kolor)}${esc(narod(x.n).nazwa)} ${Math.round(x.ile)}%`).join(' · ') || '<span class="wyciszony">w pełni niezależny</span>') : '');
    return W;
  };
})();
