// ============================================================================
//  MOCARSTWA – kronika partii: zapis przebiegu do filmu, gazeta świata, osiągnięcia (same dane – okna: js/okno-oprawy.js)
//  Stan: stan.film = { od: tura, k: [{ r, t: {ziemia: właściciel}, w: {kraj: 'MOCARSTWO|1 albo 2'}, s: {satelita: patron}, j: ['a|b' wojny] }], o: ostatni pełny obraz }
//        stan.gaz = [{ r, co, a, b, x }] – ważne zdarzenia z ostatnich tur dla gazety
//  Osiągnięcia zdobyte przez gracza są w pamięci przeglądarki, nie w zapisie gry.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, WP = Z.WPLYWY;
  const naz = (stan, n) => (stan.narody[n] ? stan.narody[n].nazwa : n), gram = t => Z.gram(t);

  // ---- Film z partii: na końcu każdej tury zapisują się tylko zmiany na mapie --------------------------------------------------
  function obraz(stan) {
    const o = { t: {}, w: {}, s: {}, j: [] };
    for (const [t, T] of Object.entries(stan.t)) o.t[t] = T.w;
    if (stan.wp) for (const k of Object.keys(stan.wp.k)) { if (!stan.narody[k] || !stan.narody[k].zyje || !Z.malyKraj(stan, k)) continue; const x = Z.wplywyKraju(stan, k)[0]; if (x && x.ile >= 25) o.w[k] = `${x.n}|${x.ile >= 50 ? 2 : 1}`; }
    for (const z of stan.satelity || []) o.s[z.s] = z.p;
    o.j = (stan.wojny || []).map(w => `${w.a}|${w.b}`).sort();
    return o;
  }
  function nagraj(stan) {
    const n = obraz(stan), F = stan.film; if (!F) { stan.film = { od: stan.runda, k: [Object.assign({ r: stan.runda }, n)], o: n }; return; }
    const s = F.o, kl = { r: stan.runda };
    for (const c of ['t', 'w', 's']) { const d = {}; let ile = 0; for (const k of new Set(Object.keys(n[c]).concat(Object.keys(s[c])))) if (n[c][k] !== s[c][k]) { d[k] = n[c][k] || ''; ile++; } if (ile) kl[c] = d; }
    if (n.j.join() !== s.j.join()) kl.j = n.j;
    if (Object.keys(kl).length > 1) { if (F.k[F.k.length - 1].r === kl.r) F.k.pop(); F.k.push(kl); F.o = n; }
  }
  // pełny obraz mapy na koniec danej tury
  Z.filmObraz = function (stan, r) {
    const w = { t: {}, w: {}, s: {}, j: [] }; if (!stan.film) return obraz(stan);
    for (const k of stan.film.k) { if (k.r > r) break; for (const c of ['t', 'w', 's']) for (const [x, v] of Object.entries(k[c] || {})) if (v) w[c][x] = v; else delete w[c][x]; if (k.j) w.j = k.j; }
    return w;
  };
  // stan do narysowania: ten sam świat, ale z właścicielami, satelitami i wpływami z tamtej tury
  Z.filmStan = function (stan, r) {
    const o = Z.filmObraz(stan, r), t = {}; for (const [k, T] of Object.entries(stan.t)) t[k] = Object.assign({}, T, { w: o.t[k] || T.r });
    const wp = {}; for (const [k, v] of Object.entries(o.w)) { const [n, p] = v.split('|'); wp[k] = { u: { [n]: p === '2' ? 70 : 35 } }; }
    const nar = {}; for (const [n, N] of Object.entries(stan.narody)) nar[n] = Object.assign({}, N, { zyje: true });
    return Object.assign({}, stan, { t, narody: nar, wojny: [], satelity: Object.entries(o.s).map(([s, p]) => ({ s, p, od: r })), umocnienia: [], wp: stan.wp ? Object.assign({}, stan.wp, { k: Object.assign({}, Object.fromEntries(Object.keys(stan.wp.k).map(k => [k, { u: {} }])), wp) }) : stan.wp, pary: o.j.map(x => x.split('|')) });
  };
  Z.dataTury = (stan, r) => { const k = stan.rok * 4 + stan.kwartal - 1 - (stan.runda - r); return Z.data({ rok: Math.floor(k / 4), kwartal: (k % 4 + 4) % 4 + 1 }); };
  Z.filmZdarzenia = function (stan, r) {
    const l = ((stan.zw || {}).hist || []).filter(x => x.r === r).map(x => x.t), k = (stan.film ? stan.film.k : []).find(x => x.r === r), po = r > stan.film.od ? Z.filmObraz(stan, r - 1) : null;
    if (k && po) {
      if (k.j) { for (const w of k.j) if (!po.j.includes(w) && !l.some(t => /^⚔/.test(t) && w.split('|').every(n => t.includes(naz(stan, n))))) l.push(`⚔ Wojna: ${w.split('|').map(n => naz(stan, n)).join(' – ')}`); for (const w of po.j) if (!k.j.includes(w)) l.push(`🕊 Koniec wojny: ${w.split('|').map(n => naz(stan, n)).join(' – ')}`); }
      for (const [t, w] of Object.entries(k.t || {})) if (w) l.push(`🚩 ${Z.nazwaT(stan, t)}: ${naz(stan, w)}`);
      for (const [s, p] of Object.entries(k.s || {})) l.push(p ? `⛓ ${naz(stan, s)}: satelita, patron ${naz(stan, p)}` : `🔓 ${naz(stan, s)}: koniec zależności`);
    }
    return [...new Set(l)];
  };

  // ---- Zdarzenia dla gazety -----------------------------------------------------------------------------------------------------
  const nota = (stan, co, a, b, x) => { const g = stan.gaz = stan.gaz || []; g.push({ r: stan.runda, co, a: a || null, b: b || null, x: x === undefined ? null : x }); while (g.length && (g[0].r < stan.runda - 2 || g.length > 60)) g.shift(); };
  Z.haki.wojna.push((s, a, b) => nota(s, 'wojna', a, b));
  Z.haki.ziemia.push((s, t, stary, nowy) => nota(s, 'ziemia', nowy, stary, t));
  Z.haki.koncesja.push((s, n, cel) => nota(s, 'ultimatum', n, cel));
  Z.haki.uderzenie.push((s, n, a) => nota(s, 'uderzenie', n, a.cel, a.co));
  Z.haki.satelita.push((s, sat, pat) => nota(s, 'satelita', pat, sat));
  Z.haki.przewrot.push((s, cel) => nota(s, 'przewrot', cel));
  Z.haki.upadek.push((s, n) => nota(s, 'upadek', n));
  Z.haki.runda.push(stan => {
    const s = stan.film ? stan.film.o : null, n = (stan.wojny || []).map(w => `${w.a}|${w.b}`); if (s) for (const w of s.j) if (!n.includes(w)) { const [a, b] = w.split('|'); if (stan.narody[a].zyje && stan.narody[b].zyje) nota(stan, 'pokoj', a, b); }
    if (stan.koal && stan.koal.od === stan.runda) nota(stan, 'koalicja', stan.koal.l);
    nagraj(stan);
  });
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = ust => { const s = nowa(ust); nagraj(s); return s; }; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody && s.relacje && !s.film) nagraj(s); return s; }; }

  // tytuły: kilka wersji, wybór zależy od tury i państw (te same dane = ta sama gazeta); w = waga
  const T = {
    uderzenie: { w: 100, i: '☢️', t: (a, b) => [`Straszna broń w użyciu: ${b}`, `${b}: atak, jakiego nikt nie chciał`], o: (a, b) => [`Za uderzeniem stoi ${a}. Szpitale w całym regionie proszą o pomoc.`, `Sprawca: ${a}. Świat domaga się wyjaśnień.`] },
    upadek: { w: 90, i: '💥', t: a => [`${a} znika z mapy`, `Koniec państwa: ${a}`], o: () => ['Granice trzeba rysować od nowa. Wydawcy atlasów proszą o cierpliwość.'] },
    wojna: { w: 80, i: '⚔️', t: (a, b) => [`Wojna! ${a} kontra ${b}`, `${a} atakuje. Cel: ${b}`, `Działa zagrzmiały: ${a} – ${b}`], o: (a, b) => ['Ambasadorowie pakują walizki. Giełdy zaczęły dzień od spadków.', 'Obie strony twierdzą, że wojna potrwa krótko. Tak mówi się zawsze.'] },
    ziemia: { w: 60, i: '🚩', t: (a, b, x) => [`${x} zmienia właściciela`, `${a} zajmuje: ${x}`], o: (a, b) => [`Nową flagę powiesiło państwo ${a}. ${b} zapowiada, że tego nie uzna.`] },
    satelita: { w: 55, i: '⛓️', t: (a, b) => [`${b} pod opieką. Patron: ${a}`, `${b} traci samodzielność`], o: a => [`Rząd nadal pracuje, ale najważniejsze telefony odbiera ${a}.`] },
    koalicja: { w: 50, i: '🤝', t: a => [`Wszyscy przeciw jednemu. Cel: ${a}`, `Mocarstwa łączą siły. Powód: ${a}`], o: () => ['Dawni rywale siedzą przy jednym stole. Obrus jest nowy, nieufność stara.'] },
    przewrot: { w: 45, i: '🔥', t: a => [`Przewrót: ${a}`, `${a}: nowy rząd od rana`], o: () => ['Radio przez całą noc grało marsze. Rano nowe portrety wisiały już w urzędach.'] },
    pokoj: { w: 40, i: '🕊️', t: (a, b) => [`Pokój: ${a} i ${b}`, `${a} i ${b} odkładają broń`], o: () => ['Na dworcach tłumy witają żołnierzy.', 'Podpisy złożono przed południem. Pióra zostaną w muzeum.'] },
    ultimatum: { w: 30, i: '✉️', t: (a, b) => [`${b} ustępuje pod naciskiem`, `Ultimatum przyjęte: ${b}`], o: a => [`Warunki dyktuje ${a}. Rozmowy trwały krócej niż obiad.`] }
  };
  const wybor = (stan, l, k) => l[WP.skrot(stan, String(k), 'gazeta') % l.length];
  const OGLOSZENIA = ['Sprzedam mapę świata. Stan: prawie aktualna.', 'Zamienię dwie skrzynki ziemniaków na jedną skrzynkę spokoju.', 'Zgubiono parasol w ministerstwie. Uczciwy znalazca dostanie order.', 'Kurs pakowania walizek w dziesięć minut. Zniżka dla ambasadorów.', 'Kupię mundur w dobrym stanie. Bez dziur.', 'Udzielam lekcji uśmiechania się do sąsiadów.', 'Oddam w dobre ręce trzy ultimatum, nieużywane.', 'Poszukiwany tłumacz z języka gróźb na język uprzejmości.', 'Naprawiam globusy. Granice dorysowuję gratis.', 'Orkiestra wojskowa szuka utworu, który nie jest marszem.', 'Kucharz szczytów pokojowych poleca pierogi zgody.', 'Sprzedam czołg na części albo zamienię na traktor.'];
  const HOROSKOP = ['Gwiazdy radzą sprawdzić zapasy węgla.', 'Dobry kwartał na przyjaźnie, gorszy na pożyczki.', 'Nie podpisuj niczego przed śniadaniem.', 'Ktoś z sąsiadów patrzy przez płot.', 'Drobny gest da więcej niż głośne przemówienie.', 'Unikaj generałów z nowymi pomysłami.', 'Szczęśliwa liczba: tyle, ile masz sojuszników.', 'Uwaga na rachunki. Zwłaszcza cudze.'];
  // gazeta z ostatniej tury: ważne sprawy świata + kącik czytelnika „ja”
  Z.gazeta = function (stan, ja) {
    const od = stan.runda - 1, widz = x => (x ? naz(stan, x) : ''), l = [];
    for (const g of stan.gaz || []) { const X = T[g.co]; if (!X || g.r < od) continue; const a = widz(g.a), b = widz(g.b), x = g.co === 'ziemia' ? Z.nazwaT(stan, g.x) : g.x, moc = (Z.mocarstwo(stan, g.a) ? 8 : 0) + (g.b && Z.mocarstwo(stan, g.b) ? 8 : 0) + (g.a === ja || g.b === ja ? 6 : 0), k = `${g.r}${g.co}${g.a}${g.b}`; l.push({ w: X.w + moc, i: X.i, t: gram(wybor(stan, X.t(a, b, x), k)), o: gram(wybor(stan, X.o(a, b, x), k + 'o')), k: g.co + g.a + g.b }); }
    // reszta z dziennika świata (bez spraw prywatnych i tajnych)
    for (const d of stan.dziennik) { if (d.r < od || d.tylko || !['wazne', 'katastrofa'].includes(d.typ) || /^(⚔|🕊 Pokój|🏁|🚩|🎯|☢️ ⚠)|Początek gry|ustępuje przed groźbą/.test(d.tekst)) continue; const m = d.tekst.match(/^(\P{L}*)(.*)$/u), tx = m[2].replace(/ \([^()]*\)/g, '').replace(/ \([^()]*\)/g, ''), i = tx.indexOf(': '), krotki = (d.ep || tx.length > 90) && i > 0 && i < 60; l.push({ w: d.ep === 2 ? 120 : d.typ === 'katastrofa' ? 26 : 22, i: m[1].trim() || '📰', t: krotki ? tx.slice(0, i) : tx.replace(/\.$/, ''), o: krotki ? tx[i + 2].toUpperCase() + tx.slice(i + 3) : '', k: d.tekst.slice(0, 40) }); }
    const byly = new Set(), sprawy = l.sort((a, b) => b.w - a.w).filter(x => !byly.has(x.k) && byly.add(x.k)).slice(0, 6);
    if (!sprawy.length) sprawy.push({ w: 0, i: '☕', t: wybor(stan, ['Spokojny kwartał na świecie', 'Nic się nie stało. Redakcja zaskoczona', 'Cisza w stolicach'], stan.runda), o: 'Dyplomaci pili kawę, generałowie grali w szachy.' });
    const H = stan.cenyH || {}, ceny = Object.entries(H).filter(([, h]) => h.length > 1).map(([s, h]) => ({ s, v: h[h.length - 1] / h[h.length - 2] - 1, c: h[h.length - 1] })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 4);
    const N = stan.narody[ja], tw = [];
    if (N) { const p = Math.round((N.d.stabilnosc + ((N.ul || {}).stabilnosc || 0) + 5) / 15 * 100); tw.push(`Poparcie rządu: ${p}%.`); const x = Z.najlepszaDroga && Z.mocarstwo(stan, ja) ? Z.najlepszaDroga(stan, ja) : null; if (x) tw.push(`Droga do zwycięstwa: ${Z.DROGI[x.id].nazwa} ${Math.round(x.p * 100)}%.`); if (N.budowy.length) tw.push(`Na budowach praca wre. Liczba placów: ${N.budowy.length}.`); const w = Z.wrogowie(stan, ja); if (w.length) tw.push(`Wojna trwa. Przeciwnik: ${w.map(q => naz(stan, q)).join(', ')}.`); }
    return { nazwa: stan.rok >= 1960 ? 'Świat Dziś' : 'Kurier Światowy', nr: stan.runda, data: Z.data(stan), glowna: sprawy[0], reszta: sprawy.slice(1), ceny, twoje: tw, ogloszenia: [wybor(stan, OGLOSZENIA, 'a' + stan.runda), wybor(stan, OGLOSZENIA, 'b' + stan.runda)].filter((x, i, a) => a.indexOf(x) === i), horoskop: wybor(stan, HOROSKOP, 'h' + stan.runda + ja) };
  };

  // ---- Osiągnięcia ------------------------------------------------------------------------------------------------------------------
  const bud = (N, t) => (N.obiekty || []).filter(o => o.typ === t).length, wygral = (s, n) => s.koniec && (s.koniec.zwyciezca === n || (s.koniec.razem || []).includes(n));
  Z.OSIAGNIECIA = [
    { id: 'pierwsza', i: '🌱', t: 'Pierwsze kroki', o: 'Dotrwaj do 5. tury', ok: s => s.runda >= 5 },
    { id: 'rok5', i: '📅', t: 'Pięć lat u władzy', o: 'Dotrwaj do 20. tury', ok: s => s.runda >= 20 },
    { id: 'rok15', i: '🏛️', t: 'Piętnaście lat u władzy', o: 'Dotrwaj do 60. tury', ok: s => s.runda >= 60 },
    { id: 'miliard', i: '💰', t: 'Pełny sejf', o: 'Miej 5 mld $ w skarbie', ok: (s, n, N) => N.skarb >= 500 },
    { id: 'bogacz', i: '🤑', t: 'Góra pieniędzy', o: 'Miej 25 mld $ w skarbie', ok: (s, n, N) => N.skarb >= 2500 },
    { id: 'przemysl', i: '🏭', t: 'Kraj fabryk', o: 'Miej 20 firm', ok: (s, n, N) => (N.bud.firma || 0) >= 20 },
    { id: 'huta', i: '🔩', t: 'Człowiek ze stali', o: 'Postaw hutę i rafinerię', ok: (s, n, N) => bud(N, 'huta') > 0 && bud(N, 'rafineria') > 0 },
    { id: 'swiatlo', i: '💡', t: 'Nigdy ciemno', o: 'Miej co najmniej 6 elektrowni, wiatraków lub paneli', ok: (s, n, N) => bud(N, 'elektrownia') + bud(N, 'wiatrak') + bud(N, 'panele') + bud(N, 'atomowa') >= 6 },
    { id: 'metropolia', i: '🏙️', t: 'Metropolia', o: 'Rozbuduj miasto do najwyższego poziomu', ok: (s, n) => Z.miasta(s, n).some(m => m.poz >= 9) },
    { id: 'szkoly', i: '🏫', t: 'Mądry naród', o: 'Miej szkołę, liceum i uczelnię', ok: (s, n, N) => bud(N, 'szkola') > 0 && bud(N, 'liceum') > 0 && bud(N, 'uczelnia') > 0 },
    { id: 'galaz', i: '🔬', t: 'Cała gałąź', o: 'Poznaj wszystkie technologie jednej gałęzi', ok: (s, n, N) => !!N.bad && Object.values(Z.drzewko(s)).some(G => G.l.every(x => N.bad.zn.includes(x.id))) },
    { id: 'uczony', i: '🧠', t: 'Pół drzewka', o: 'Poznaj 12 technologii', ok: (s, n, N) => !!N.bad && N.bad.zn.length >= 12 },
    { id: 'kochany', i: '❤️', t: 'Ulubieniec narodu', o: 'Osiągnij poparcie 90%', ok: (s, n, N) => N.d.stabilnosc >= 8.5 },
    { id: 'czysty', i: '🧼', t: 'Czyste ręce', o: 'Od 15. tury: 10 budynków i ani jednej afery', ok: (s, n, N) => s.runda >= 15 && N.d.korupcja === 0 && (N.obiekty || []).length >= 10 },
    { id: 'przyjaciel', i: '🤝', t: 'Dusza towarzystwa', o: 'Miej 8 zaprzyjaźnionych państw', ok: (s, n) => Z.przyjaciele(s, n).length >= 8 },
    { id: 'sojusz', i: '🛡️', t: 'Razem raźniej', o: 'Miej 3 sojuszników', ok: (s, n) => Z.sojusznicyTraktatowi(s, n).length >= 3 },
    { id: 'zgoda', i: '🕊️', t: 'Wybaczone', o: 'Pogódź się z rywalem', ok: (s, n, N) => Object.keys(N.zgo || {}).length > 0 && s.dziennik.some(d => /Pojednanie/.test(d.tekst) && d.kto.includes(n)) },
    { id: 'strefa', i: '🌐', t: 'Strefa wpływów', o: 'Miej 5 krajów w swojej strefie', ok: (s, n) => Z.strefa(s, n).length >= 5 },
    { id: 'imperator', i: '👑', t: 'Pół świata słucha', o: 'Miej 20 krajów w swojej strefie', ok: (s, n) => Z.strefa(s, n).length >= 20 },
    { id: 'patron', i: '⛓️', t: 'Patron', o: 'Miej 3 państwa satelickie', ok: (s, n) => Z.satelityNarodu(s, n).length >= 3 },
    { id: 'ziemia', i: '🚩', t: 'Nowe granice', o: 'Zdobądź cudze terytorium', ok: (s, n) => Object.values(s.t).some(T1 => T1.w === n && T1.r !== n) },
    { id: 'armia', i: '🪖', t: 'Pierwsza armia świata', o: 'Miej najsilniejsze wojsko po 10. turze', ok: (s, n) => s.runda >= 10 && Z.scen(s).grywalne.every(x => x === n || !s.narody[x].zyje || Z.silaWojska(s, x) < Z.silaWojska(s, n)) },
    { id: 'weterani', i: '🎖️', t: 'Stara gwardia', o: 'Wojsko z doświadczeniem 60', ok: (s, n, N) => !!N.woj && N.woj.dosw >= 60 },
    { id: 'bazy', i: '📍', t: 'Wszędzie u siebie', o: 'Miej 3 bazy za granicą', ok: (s, n) => Z.bazyNarodu(s, n).length >= 3 },
    { id: 'pokojowy', i: '☮️', t: 'Bez jednego strzału', o: 'Dotrwaj do 30. tury i nie zacznij żadnej wojny', ok: (s, n, N) => s.runda >= 30 && !!s.film && s.film.od === 1 && !s.film.k.some(k => (k.j || []).some(w => w.startsWith(n + '|'))) },
    { id: 'zloto', i: '🥇', t: 'Złota rączka', o: 'Miej w banku pełną rezerwę złota', ok: (s, n) => Z.pokrycieZlota(s, n) >= 1 },
    { id: 'klimat', i: '🌍', t: 'Czyste niebo', o: 'Wejdź do porozumienia klimatycznego', ok: (s, n) => !!s.kl && s.kl.por.includes(n) },
    { id: 'koalicja', i: '🎯', t: 'Wszyscy na jednego', o: 'Bądź liderem, przeciw któremu powstała koalicja', ok: (s, n) => !!s.koal && s.koal.l === n },
    { id: 'zbawca', i: '🌟', t: 'Zbawca świata', o: 'Zostań głównym obrońcą świata przed apokalipsą', ok: (s, n) => ((s.zw || {}).hist || []).some(h => h.t.includes(`zbawca: ${naz(s, n)}`)) },
    { id: 'wygrana', i: '🏆', t: 'Zwycięstwo', o: 'Wygraj partię', ok: wygral },
    { id: 'trudny', i: '🔥', t: 'Pod górkę', o: 'Wygraj na poziomie trudnym', ok: (s, n, N) => wygral(s, n) && s.poziom === 'trudny' },
    { id: 'szybki', i: '⚡', t: 'Błyskawica', o: 'Wygraj przed 40. turą', ok: (s, n) => wygral(s, n) && s.runda < 40 }
  ];
  Z.noweOsiagniecia = function (stan, n, zdobyte) {
    const N = stan.narody[n], maja = new Set(zdobyte || []); if (!N || !N.zyje && !stan.koniec) return [];
    return Z.OSIAGNIECIA.filter(x => { if (maja.has(x.id)) return false; try { return !!x.ok(stan, n, N); } catch (e) { return false; } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
