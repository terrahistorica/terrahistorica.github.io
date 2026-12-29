// ============================================================================
//  MOCARSTWA – okno „Rywale”: decyzje, wiadomości, charaktery przywódców i pamięć krzywd, koalicja przeciw liderowi, wydarzenia z epoki
//  Zasady: js/rywale.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, tury } = P, F = M.ZASADY.rywale, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, NAZWA = x => `${kropka(narod(x).kolor)}${esc(narod(x).nazwa)}`, zn = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : ''), pasek = (v, kl) => `<span class="kr-slup"><span class="${kl}" style="width:${Math.max(1, Math.min(100, v))}%"></span></span>`;
  const relacje = v => `<b class="${v > 20 ? 'zielony' : v < -20 ? 'czerwony' : ''}">${zn(v)}</b>`;
  const nowe = () => M.wiadomosci(UI.stan, UI.ja).filter(w => !w.odp && UI.stan.runda - w.r <= 1);
  const zak = WO.zakladkiRywali = [];
  let teraz = null;

  // ---- Decyzja z trudnym wyborem (także w raporcie tury) ----
  WO.decyzjaHtml = function () {
    const s = UI.stan, ja = UI.ja, d = M.dylemat(s, ja); if (!d) return '';
    const X = M.DYLEMATY[d.id];
    return `<section class="ry-decyzja"><h3>${X.ikona} ${esc(X.t)}${d.k ? ` <span class="znacznik">${NAZWA(d.k)}</span>` : ''}</h3>
      <div class="ry-wybory">${X.o.map(([n, e], i) => { const brak = e.kasa < 0 && narod(ja).skarb + M.kwotaDecyzji(s, ja, e.kasa) < 0 ? 'Za mało pieniędzy' : '', sk = M.opisDecyzji(s, ja, e, d.k);
        return `<button data-wp='${json({ typ: 'decyzja', i })}' ${brak ? 'disabled' : ''} title="${esc(brak)}"><b>${esc(n)}</b><span class="kr-skutki">${sk.map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('') || '<span>bez skutków</span>'}</span></button>`; }).join('')}</div>
      <small class="wyciszony">Czas na decyzję: ta tura.</small></section>`;
  };
  zak.push({ id: 'decyzje', nazwa: () => `Decyzje${M.dylemat(UI.stan, UI.ja) ? ' ❗' : ''}`, temat: 'decyzje', html: () => WO.decyzjaHtml() || '<p class="wyciszony">Nie ma teraz decyzji do podjęcia.</p>' });

  // ---- Wiadomości ----
  const list = w => {
    const s = UI.stan, X = M.WIADOMOSCI[w.rodz] || { ikona: '✉️' }, zyje = narod(w.od).zyje;
    return `<div class="ry-list ${w.odp ? 'stary' : ''}"><div><b>${NAZWA(w.od)}</b> <small class="wyciszony">${w.r === s.runda ? 'teraz' : `${t(s.runda - w.r)} temu`} · relacje ${zn(M.relacja(s, UI.ja, w.od))}</small></div><p>${X.ikona} „${esc(w.t)}”</p>
      ${w.odp ? `<small class="wyciszony">Odpowiedź: ${w.odp === 'mila' ? 'uprzejma' : 'stanowcza'}</small>` : zyje ? `<span class="rzad">${akcja({ typ: 'wiadomosc', id: w.id, co: 'mila' }, `Uprzejmie <small>relacje +${F.wiadomosci.mila}</small>`)}${akcja({ typ: 'wiadomosc', id: w.id, co: 'ostra' }, `Stanowczo <small>relacje −${-F.wiadomosci.ostra}, poparcie +${M.liczba(F.wiadomosci.poparcie * 5, 1)}%</small>`)}${X.okno ? `<button class="maly" data-otworz="${X.okno === 'dyplomacja' ? `dyplomacja:${w.od}` : X.okno}">Przejdź</button>` : ''}</span>` : ''}</div>`;
  };
  zak.push({ id: 'listy', nazwa: () => `Wiadomości${nowe().length ? ` (${nowe().length})` : ''}`, temat: 'wiadomosci', html: () => { const l = M.wiadomosci(UI.stan, UI.ja).slice().reverse(), auto = !!narod(UI.ja).autoList; return `<label class="ry-auto"><input type="checkbox" data-auto-list ${auto ? 'checked' : ''}> <span>Zawsze odpowiadaj uprzejmie <b class="zielony">relacje +${F.wiadomosci.mila}</b></span></label>` + (l.length ? `<div class="ry-listy">${l.map(list).join('')}</div>` : '<p class="wyciszony">Brak wiadomości.</p>'); }, po: o => { const x = o.querySelector('[data-auto-list]'); if (x) x.onchange = () => { P.wykonaj({ typ: 'autoList', wl: x.checked }); WO.rywale('listy'); }; } });

  // ---- Rywale: charaktery i krzywdy ----
  zak.push({ id: 'rywale', nazwa: 'Przywódcy', temat: 'charaktery', html: () => {
    const s = UI.stan, ja = UI.ja, l = M.scen(s).grywalne.filter(x => x !== ja && narod(x).zyje), styk = new Set(M.sasiedniNarody(s, ja));
    const waga = x => M.krzywda(s, x, ja) * 2 + M.krzywda(s, ja, x) + (styk.has(x) ? 60 : 0) + Math.abs(M.relacja(s, ja, x)) / 2;
    const c = M.kosztZgody(s, ja);
    const karta = x => {
      const O = M.znanaOsobowosc(s, ja, x), jego = M.krzywda(s, x, ja), moja = M.krzywda(s, ja, x), wrog = M.odwiecznyWrog(s, ja, x), czeka = s.propozycje.some(p => p.od === ja && p.do === x);
      const b = jego || moja ? (czeka ? 'Czekasz na odpowiedź.' : M.haki.propozycja.zgoda.blad(s, ja, x)) : null;
      return `<div class="kr-karta ${wrog ? 'ry-wrog' : ''}"><b>${NAZWA(x)}</b><span>${narod(x).gracz === 'czlowiek' ? '<b>Gracz</b>' : O ? `${O.ikona} <b>${esc(O.nazwa)}</b> <small class="wyciszony">${esc(O.opis)}</small>` : '<small class="wyciszony">Charakter nieznany</small>'}</span>
        <span>Relacje ${relacje(M.relacja(s, ja, x))}${wrog ? ' · <b class="czerwony">🔥 odwieczny wróg</b>' : ''}</span>
        ${jego || moja ? `<div class="kr-sondaz">${jego ? `<div><span>Jego krzywdy</span>${pasek(jego, 'go-zly')}<b>${Math.round(jego)}</b></div>` : ''}${moja ? `<div><span>Twoje krzywdy</span>${pasek(moja, 'go-zwykly')}<b>${Math.round(moja)}</b></div>` : ''}</div>${akcja({ typ: 'zgoda', cel: x }, `🕊️ Pojednanie <small>${kasa(c)}</small>`, b, 'glowny')}${powod(b)}` : ''}</div>`; };
    l.sort((a, b) => waga(b) - waga(a) || (a < b ? -1 : 1)); const pierwsze = l.slice(0, 8), reszta = l.slice(8), siatka = q => `<div class="kr-karty wo-ziemie">${q.map(karta).join('')}</div>`;
    return `${l.some(x => !M.znanaOsobowosc(s, ja, x) && narod(x).gracz !== 'czlowiek') ? '<p class="wyciszony">Charakter przywódcy poznasz dzięki placówce albo zwiadowi dyplomatycznemu.</p>' : ''}${siatka(pierwsze)}${reszta.length ? `<details class="kat-raportu"><summary>Pozostali <span class="wyciszony">(${reszta.length})</span></summary>${siatka(reszta)}</details>` : ''}`;
  } });

  // ---- Koalicja przeciw liderowi ----
  zak.push({ id: 'koalicja', nazwa: () => `Koalicja${M.koalicjaLidera(UI.stan) ? ' 🤝' : ''}`, temat: 'koalicja', html: () => {
    const s = UI.stan, ja = UI.ja, C = M.koalicjaLidera(s), l = M.scen(s).grywalne.filter(x => narod(x).zyje).map(n => ({ n, x: M.znanyWyscig(s, ja, n)[0] })).filter(q => q.x).sort((a, b) => b.x.p - a.x.p).slice(0, 5);
    const wyscig = `<h3 class="sekcja">Najbliżej zwycięstwa</h3><div class="kr-sondaz">${l.map(q => `<div><span>${NAZWA(q.n)} <small class="wyciszony">${esc(M.DROGI[q.x.id].nazwa)}</small></span>${pasek(q.x.p * 100, q.x.p >= F.koalicja.prog ? 'go-zly' : 'go-zwykly')}<b>${Math.round(q.x.p * 100)}%</b></div>`).join('')}</div>`;
    if (!C) return `<p class="wyciszony">Nie ma teraz koalicji. Powstanie, gdy ktoś dojdzie do ${Math.round(F.koalicja.prog * 100)}% drogi do zwycięstwa.</p>${wyscig}`;
    const moja = C.cz.includes(ja), prz = C.l === ja, c = M.kosztPrzekupienia(s, ja), N = narod(ja);
    return `<div class="wp-cechy"><span>Lider <b>${NAZWA(C.l)}</b></span><span>Członkowie <b>${C.cz.length}</b></span><span>Zostało najwyżej <b>${t(Math.max(1, F.koalicja.tury - (s.runda - C.od)))}</b></span></div>
      <div class="kr-karty">${C.cz.map(x => { const b = N.przk === s.runda ? 'Jedno państwo na turę' : N.skarb < c ? 'Za mało pieniędzy' : narod(x).gracz === 'czlowiek' ? 'Gracza nie przekupisz' : ''; return `<div class="kr-karta"><b>${NAZWA(x)}</b><span>Relacje z liderem ${relacje(M.relacja(s, x, C.l))}</span>${prz ? `${akcja({ typ: 'koalicja', co: 'przekup', cel: x }, `Przekup <small>${kasa(c)}</small>`, b, 'glowny')}${powod(b)}` : ''}</div>`; }).join('')}</div>
      ${prz ? '' : `<p>${moja ? akcja({ typ: 'koalicja', co: 'odejdz' }, 'Odejdź z koalicji', '', 'wojna') : akcja({ typ: 'koalicja', co: 'dolacz' }, 'Dołącz do koalicji', M.wSojuszu(s, ja, C.l) ? 'Lider jest twoim sojusznikiem' : M.patron(s, ja) ? 'Masz patrona' : '', 'glowny')}</p>`}${wyscig}`;
  } });

  // ---- Wydarzenia z epoki ----
  zak.push({ id: 'swiat', nazwa: 'Wydarzenia', temat: 'wydarzeniaDobre', html: () => {
    const s = UI.stan, ja = UI.ja, trwa = M.trwajaceDobre(s), H = ((s.wd || {}).h || []).filter(h => !trwa.some(x => x.id === h.id && x.od === h.r));
    const dobre = (x, dod) => { const X = M.dobreWydarzenie(x); return X ? `<div class="kr-karta ${dod ? 'dziala' : ''}"><b>${X.ikona} ${esc(X.t)}</b><small class="wyciszony">${esc(x.gdzie || 'cały świat')}${dod}</small><span>${dod ? M.opisDobrego(s, ja, X).map(y => esc(y.t)).join(', ') : esc(M.opisDobregoOgolny(s, X))}</span></div>` : ''; };
    const epoka = epokaHtml();
    return (trwa.length ? `<h3 class="sekcja">Trwa teraz</h3><div class="kr-karty">${trwa.map(x => dobre(x, ` · do tury ${x.do}${x.kto.includes(ja) ? '' : ' · bez ciebie'}`)).join('')}</div>` : '') + (H.length ? `<h3 class="sekcja">Ostatnio</h3><div class="kr-karty">${H.map(x => dobre(x, '')).join('')}</div>` : '')
      + (epoka ? `<h3 class="sekcja">Z epoki ${temat('wydarzeniaEpoki')}</h3>${epoka}` : '') || '<p class="wyciszony">Na razie spokojnie.</p>';
  } });
  const epokaHtml = () => {
    const s = UI.stan, l = M.wydarzeniaEpoki(s), byly = ((s.ep || {}).byly || []).slice().reverse().map(id => l.find(x => x.id === id)).filter(Boolean);
    return byly.length ? `<div class="kr-karty">${byly.map(x => `<div class="kr-karta"><b>${x.ikona || '📰'} ${esc(x.t)}</b><span>${esc(x.o)}</span>${x.rok ? `<small class="wyciszony">${['I', 'II', 'III', 'IV'][x.kw - 1]} kwartał ${x.rok}</small>` : ''}</div>`).join('')}</div>` : '';
  };

  WO.rywale = function (z) {
    const s = UI.stan, ja = UI.ja, l = zak.filter(x => !x.jest || x.jest()); if (!M.mocarstwo(s, ja) && !M.dylemat(s, ja) && !M.wiadomosci(s, ja).length && z !== 'rywale') z = z || 'rywale';
    if (z && l.some(x => x.id === z)) teraz = z; if (!teraz) teraz = M.dylemat(s, ja) ? 'decyzje' : nowe().length ? 'listy' : 'rywale';
    const Zk = l.find(x => x.id === teraz) || l[0];
    const o = okno(`<h2>${ikona('dyplomacja')} Dyplomacja ${temat(Zk.temat)}</h2>${WO.zakladkiDyplomacji(Zk.id)}${Zk.html()}`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluz(o, () => WO.rywale(teraz)); WO.obsluzRywali(o);
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    if (Zk.po) Zk.po(o);
  };
  // ile spraw czeka (przycisk „Dyplomacja”)
  WO.licznikRywali = () => (M.dylemat(UI.stan, UI.ja) ? 1 : 0) + nowe().length;
  // raport tury: decyzja i nowe wiadomości
  WO.raportRywale = () => { const l = nowe().filter(w => w.r === UI.stan.runda); return `${WO.decyzjaHtml()}${l.length ? `<h3 class="sekcja">✉️ Wiadomości od rywali</h3><div class="ry-listy">${l.map(list).join('')}</div>` : ''}`; };
  // okno „Dyplomacja”: ten sam rząd zakładek nad listą państw (js/interfejs.js) i nad każdą częścią tego okna
  WO.zakladkiDyplomacji = wybrana => `<div class="zakladki wp-zakladki">${[['panstwa', 'Dyplomacja']].concat(zak.filter(x => !x.jest || x.jest()).map(x => [x.id, typeof x.nazwa === 'function' ? x.nazwa() : x.nazwa])).map(([id, n]) => `<button data-ryzak="${id}" class="${id === wybrana ? 'aktywna' : ''}">${n}</button>`).join('')}</div>`;
  WO.obsluzRywali = o => o.querySelectorAll('[data-ryzak]').forEach(b => b.onclick = () => (b.dataset.ryzak === 'panstwa' ? P.dyplomacja() : WO.rywale(b.dataset.ryzak)));
  // znaczki przy nazwie państwa na liście i wiersze w panelu państwa
  WO.znakRywala = x => { const s = UI.stan, O = M.znanaOsobowosc(s, UI.ja, x); return `${O ? ` <span title="${esc(O.nazwa)}: ${esc(O.opis)}">${O.ikona}</span>` : ''}${M.odwiecznyWrog(s, UI.ja, x) ? ' <span title="Odwieczny wróg">🔥</span>' : ''}${M.koalicjaLidera(s) && M.koalicjaLidera(s).l === UI.ja && M.koalicjaLidera(s).cz.includes(x) ? ' <span title="Koalicja przeciw tobie">🤝</span>' : ''}`; };
  WO.rywalPanel = kto => { const s = UI.stan, ja = UI.ja; if (kto === ja || !M.mocarstwo(s, kto) && !M.osobowosc(s, kto)) return ''; const O = M.znanaOsobowosc(s, ja, kto); return `${O ? `<span>Przywódca</span><span title="${esc(O.opis)}">${O.ikona} ${esc(O.nazwa)}</span>` : ''}${M.odwiecznyWrog(s, ja, kto) ? '<span>Krzywdy</span><span class="czerwony">🔥 odwieczny wróg</span>' : ''}`; };
});
