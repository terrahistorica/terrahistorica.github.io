// ============================================================================
//  MOCARSTWA – okno państwa satelickiego (suwaki podatków i surowców, izolacja, dyktatura, opozycja, wojsko) i wybór po wygranej wojnie
//  Zasady: js/satelity.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, wykonaj, zamknijOkno, renderuj, surowiec, ilosc } = P, F = M.ZASADY.zaleznosc, json = WO.pom.json;
  const NAZWA = x => `${kropka(narod(x).kolor)}${esc(narod(x).nazwa)}`, zn = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${M.liczba(Math.abs(v), 1)}`;
  const pasek = (v, prog) => `<span class="kr-pasek sat-opor"><span style="width:${v}%"></span><i style="left:${prog}%"></i></span>`;
  let wybrany = null;
  const przycisk = (co, tresc, cel, klasa, pytaj, tak) => { const b = M.bladNakazu(UI.stan, UI.ja, cel, co); return `<div class="sat-rozkaz"><button class="maly ${klasa || ''}" data-wp='${json({ typ: 'nakaz', co, cel })}' ${b ? 'disabled' : ''} title="${esc(b || '')}" ${pytaj ? `data-pytaj="${esc(pytaj)}" data-tak="${esc(tak)}"` : ''}>${tresc}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; };

  WO.satelita = function (cel) {
    const s = UI.stan, ja = UI.ja, moi = M.satelityNarodu(s, ja);
    if (cel && moi.includes(cel)) wybrany = cel;
    if (!moi.includes(wybrany)) wybrany = moi[0];
    if (!wybrany) { zamknijOkno(); renderuj(); return; }
    const k = wybrany, u = M.nakazy(s, ja, k), moze = M.surowceSatelity(s, k), dan = M.daninaSurowcow(s, ja, k), zm = M.zmianaOporuSatelity(s, ja, k), g = M.gniewSatelity(s, ja, k), sz = M.szansaPowstania(s, ja, k), R = F.opozycja;
    const suwak = (id, nazwa, v, wynik) => `<label class="sat-suwak"><span>${nazwa}</span><input type="range" min="0" max="100" step="${F.krok}" value="${v}" data-suwak="${id}" aria-label="Ile procent"><b data-proc>${v}%</b><span class="zielony" data-wynik>${wynik}</span></label>`;
    const o = okno(`<h2>⛓ Państwo satelickie: ${NAZWA(k)} ${temat('satelity')}</h2>
      ${moi.length > 1 ? `<div class="zakladki">${moi.map(x => `<button data-sat="${x}" class="${x === k ? 'aktywna' : ''}">${NAZWA(x)}${M.nakazy(s, ja, x).op >= F.powstanie.od ? ' ⚠' : ''}</button>`).join('')}</div>` : ''}
      ${M.mozeWcielic(s, ja, k) ? `<div class="szansa">🏴 Kraj podbity w wojnie. ${przycisk('wciel', 'Wciel do mojego państwa', k, 'glowny', `Wcielić kraj: ${narod(k).nazwa}?\n\nCała jego ziemia będzie twoja, ale pod okupacją i z oporem ludności. Relacje ze światem spadną o ${M.mocarstwo(s, k) ? F.wcielenie.mocarstwo : F.wcielenie.relacje}.`, 'Wciel')}</div>` : ''}
      <div class="sat-stan">
        <div><span>Opór</span><b class="${u.op >= F.powstanie.od ? 'czerwony' : ''}">${Math.round(u.op)} / 100</b>${pasek(u.op, F.powstanie.od)}<small class="${zm > 0 ? 'czerwony' : 'zielony'}">${zn(zm)} na turę</small></div>
        <div><span>Szansa powstania</span><b class="${sz ? 'czerwony' : 'zielony'}">${Math.round(sz * 100)}%</b><small class="wyciszony">na turę</small></div>
        <div><span>Gniew świata</span><b class="${g ? 'czerwony' : 'zielony'}">${g ? `relacje −${M.liczba(g, 1)}` : 'brak'}</b><small class="wyciszony">na turę${M.gniewSwiata(s, ja) >= F.gniew.sankcje ? ' · <span class="czerwony">grożą sankcje</span>' : ''}</small></div>
        <div><span>Wyniszczenie kraju</span><b class="${narod(k).wyn ? 'czerwony' : 'zielony'}">${Math.round((narod(k).wyn || 0) * 100)}%</b><small class="wyciszony">jego podatków mniej</small></div>
      </div>
      <h3 class="sekcja">Co ci oddaje</h3><div class="sat-suwaki">
        ${suwak('pod', `${ikona('skarb')} Podatki`, u.pod, `${kasa(M.zPodatkowSatelity(s, ja, k))} na turę`)}
        ${Object.keys(moze).map(x => suwak(x, `${surowiec(x)} ${esc(M.SUROWCE[x].nazwa)} <small class="wyciszony">z ${ilosc(x, moze[x])}</small>${M.stanZloza(s, k, x) < 1 ? ` <small class="czerwony">złoże ${Math.round(M.stanZloza(s, k, x) * 100)}%</small>` : ''}${(u.sur[x] || 0) > F.zloze.od ? ' <small class="czerwony">niszczysz złoże</small>' : ''}`, u.sur[x] || 0, `${ilosc(x, dan[x] || 0)} na turę`)).join('') || '<div class="wyciszony">Ten kraj nie ma surowców do oddania.</div>'}</div>
      <h3 class="sekcja">Rozkazy</h3><div class="sat-rozkazy">
        <button class="maly ${u.izol ? 'glowny' : ''}" data-wp='${json({ typ: 'nakaz', co: 'ustaw', cel: k, izol: u.izol ? 0 : 1 })}' ${u.dykt ? 'disabled title="Wynika z dyktatury"' : u.izol ? '' : `data-pytaj="${esc(`Całkowita izolacja: ${narod(k).nazwa}?\n\nKraj zerwie umowy i kontrakty z innymi państwami, a obce placówki zostaną zamknięte.`)}" data-tak="Izoluj"`}>🚧 Izolacja: ${u.izol ? 'włączona' : 'wyłączona'}</button>
        <button class="maly ${u.dykt ? 'glowny' : ''}" data-wp='${json({ typ: 'nakaz', co: 'ustaw', cel: k, dykt: u.dykt ? 0 : 1 })}' ${u.dykt ? '' : `data-pytaj="${esc(`Dyktatura: ${narod(k).nazwa}?\n\nOpór rośnie dużo wolniej, a powstania i zamachy są niemożliwe. Kraj wydobywa o ${Math.round(100 - F.dyktatura.wydobycie * 100)}% mniej, co turę biednieje, jest odcięty od świata, a relacje ze światem spadają o ${M.liczba(F.gniew.dyktatura + F.gniew.izolacja, 1)} na turę.`)}" data-tak="Wprowadź"`}>👊 Dyktatura: ${u.dykt ? 'włączona' : 'wyłączona'}</button>
        ${M.wymagaZalogi(s, ja, k) ? `<span class="sat-rozkaz"><span class="rzad">🛡️ ${M.ZASADY.rownowaga.zaloga.nazwy.map((n, i) => `<button class="maly ${M.zalogaSatelity(s, ja, k) === i ? 'glowny' : ''}" data-wp='${json({ typ: 'rownowaga', co: 'zaloga', cel: k, z: i })}' ${M.zalogaSatelity(s, ja, k) === i ? 'disabled' : ''}>${esc(n)} <small>${Math.round(M.pelnaZaloga(s, ja, k) * M.ZASADY.rownowaga.zaloga.czesc[i])} tys.</small></button>`).join('')}</span></span>` : ''}
        ${przycisk('opozycja', `🔥 Zniszcz opozycję <small>${kasa(M.kosztOpozycjiSatelity(s, ja))} · opór −${Math.abs(R.opor)}</small>`, k, 'wojna')}
        ${przycisk('wojsko', `🪖 Oddaj wojsko <small>opór +${F.wojsko.opor}</small>`, k, 'wojna', `${narod(k).nazwa} ma oddać swoje wojsko?\n\nDostaniesz jego piechotę i ${Math.round(F.wojsko.sprzet * 100)}% sprzętu na stałe. Kraj zostanie bez obrony.`, 'Zabierz wojsko')}
      </div>
      ${WO.satelitaWiecej ? WO.satelitaWiecej(k) : ''}
      <div class="stopka"><button id="sat-wolne">🕊 Uwolnij</button><button id="sat-dyp">${ikona('dyplomacja')} Dyplomacja</button><button class="glowny" data-zamknij>Gotowe</button></div>`, { klasa: 'szerokie wp-okno sat-okno' });
    WO.obsluz(o, () => WO.satelita());
    o.querySelectorAll('[data-sat]').forEach(b => b.onclick = () => WO.satelita(b.dataset.sat));
    o.querySelectorAll('[data-suwak]').forEach(r => {
      const id = r.dataset.suwak, w = r.parentNode, ilu = M.patroni(s, k).length || 1;
      r.oninput = () => { w.querySelector('[data-proc]').textContent = r.value + '%'; if (id !== 'pod') w.querySelector('[data-wynik]').textContent = `${ilosc(id, Math.round(moze[id] * r.value / ilu / 10) / 10)} na turę`; };
      r.onchange = () => { wykonaj(Object.assign({ typ: 'nakaz', co: 'ustaw', cel: k }, id === 'pod' ? { pod: +r.value } : { sur: { [id]: +r.value } }), true); WO.satelita(); const n = document.querySelector(`#okno [data-suwak="${id}"]`); if (n) n.focus(); };
    });
    o.querySelector('#sat-wolne').onclick = () => P.pytaj(`Uwolnić kraj: ${narod(k).nazwa}?\n\nPrzestanie ci cokolwiek oddawać, relacje +40.`, { tak: 'Uwolnij', ikona: '🕊️' }).then(ok => { if (ok) { wykonaj({ typ: 'uwolnij', cel: k }); WO.satelita(); } });
    o.querySelector('#sat-dyp').onclick = () => P.dyplomacja(k);
  };

  // ---- Okno po zwycięstwie: wcielić pokonany kraj czy zostawić go jako satelitę ----
  const pokazane = new Set();
  WO.poZwyciestwie = function (dalej) {
    const s = UI.stan, ja = UI.ja, d = ja && M.decyzjePoWojnie(s, ja).find(x => !pokazane.has(`${s.ziarno}|${x.prz}|${x.r}`));
    if (!d) return false;
    pokazane.add(`${s.ziarno}|${d.prz}|${d.r}`);
    const k = d.prz, C = narod(k), moc = M.mocarstwo(s, k), ile = M.terytoriaNarodu(s, k).length;
    const o = okno(`<h2>🏆 Zwycięstwo: ${NAZWA(k)}</h2><p style="text-align:center">${esc(C.nazwa)} kapituluje. Co dalej z tym krajem?</p>
      <div class="ry-wybory sat-wybor">
        <button data-po="wciel"><b>🏴 Wciel do mojego państwa</b><span class="kr-skutki"><span class="dobry">cała ziemia jest twoja (${ile})</span><span class="dobry">miasta, złoża i kopalnie</span><span class="zly">okupacja i opór ludności</span><span class="zly">relacje ze światem −${moc ? F.wcielenie.mocarstwo : F.wcielenie.relacje}</span></span></button>
        <button data-po="zostaw"><b>⛓ Państwo satelickie</b><span class="kr-skutki"><span class="dobry">podatki i surowce według twoich rozkazów</span><span class="dobry">bez okupacji</span><span class="zly">załoga wiąże część wojska</span><span class="zly">przy dużym wyzysku opór i powstanie</span></span></button>
        <button data-po="traktat"><b>📜 Traktat pokojowy</b><span class="kr-skutki"><span class="dobry">reparacje przez ${M.ZASADY.przywilejTury} tur</span>${moc ? `<span class="dobry">zakaz dużej armii na ${M.ZASADY.rownowaga.zakaz.tury} tur</span>` : ''}<span class="dobry">gniew świata −${M.ZASADY.rownowaga.zakaz.ulga}</span><span class="zly">kraj zostaje wolny</span></span></button></div>
      <div class="stopka"><button id="po-pozniej">Zdecyduję później</button></div>`, { klasa: 'srednie', zamykalne: false });
    const koniec = () => { zamknijOkno(); renderuj(); if (!WO.poZwyciestwie(dalej) && dalej) dalej(); };
    o.querySelectorAll('[data-po]').forEach(b => b.onclick = () => { const co = b.dataset.po; wykonaj(co === 'traktat' ? { typ: 'rownowaga', co, cel: k } : { typ: 'nakaz', co, cel: k }); if (co === 'zostaw' && !dalej) { zamknijOkno(); WO.satelita(k); } else koniec(); });
    o.querySelector('#po-pozniej').onclick = koniec;
    return true;
  };
});
