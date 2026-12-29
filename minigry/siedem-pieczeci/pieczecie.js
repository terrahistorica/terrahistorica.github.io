// ============================================================================
//  Siedem pieczęci – ekrany: lista poszukiwań, pieczęć (zagadka, hasło, rady), finał z mapą i wynik
//  Adres: #<id>. Postęp: localStorage „th-pieczecie”, czas: „th-pieczecie-czas”, trop dla kart z mapami: „th-pieczecie-trop” (czyta go trop.js).
// ============================================================================
(function () {
  'use strict';
  const el = document.getElementById('gra'), GRA = 'siedem-pieczeci', KL = 'th-pieczecie', KC = 'th-pieczecie-czas', KT = 'th-pieczecie-trop', esc = TH.esc, S = PIECZECIE, { lak, RZYM } = RYSUNKI, P = POLOWANIA;
  TH.pasek();
  let zapis = TH.pamiec.czytaj(KL, {}), g = null;   // g = { p: poszukiwanie, s: stan, i: wybrana pieczęć, linia: zaznaczone miejsce }
  const nowy = () => ({ zlamane: [], rady: [0, 0, 0, 0, 0, 0, 0], zle: [[], [], [], [], [], [], []], pary: [], miasto: false, fin: {} });
  const pisz = () => TH.pamiec.pisz(KL, zapis), czas = id => (TH.pamiec.czytaj(KC, {})[id] || 0), par = t => t.map(x => `<p>${x}</p>`).join('');
  const suma = s => ({ rady: s.rady.reduce((a, b) => a + b, 0), zle: s.zle.reduce((a, b) => a + b.length, 0) });
  const zegar = s => s >= 3600 ? `${Math.floor(s / 3600)} godz. ${Math.floor(s % 3600 / 60)} min` : TH.mmss(s);
  const link = a => TH.korzen + a, TRUD = p => `Trudność: ${['', 'mała', 'średnia', 'duża'][p.trudnosc]}<i aria-hidden="true">${[1, 2, 3].map(i => `<u class="${i <= p.trudnosc ? 'pel' : ''}"></u>`).join('')}</i>`;
  const STRONY = [['Mapa historyczna', 'wydarzenia, ruchy wojsk, kroniki', 'mapa-historyczna/index.html'], ['Mapa gospodarcza', 'złoża, fabryki, elektrownie', 'mapa-historyczno-gospodarcza/index.html'], ['Mapa geograficzna', 'ludy świata i ich szlaki', 'mapa-geograficzna/index.html'], ['Archiwum', 'teczki, ludzie, spis wydarzeń', 'archiwum/index.html?zakladka=teczki']];

  setInterval(() => { if (!g || g.koniec || document.hidden) return; const c = TH.pamiec.czytaj(KC, {}); c[g.p.id] = (c[g.p.id] || 0) + 1; TH.pamiec.pisz(KC, c); const z = el.querySelector('#czas'); if (z) z.textContent = zegar(c[g.p.id]); }, 1000);

  function lista() {
    g = null; document.title = 'Siedem pieczęci – Terra Historica'; const w = TH.kartoteka.gra(GRA);
    el.innerHTML = `<div class="spis"><header class="tytul"><h1>Siedem pieczęci</h1><p>Zagadki prowadzą na mapy, do kronik i do Archiwum. Każde znalezione hasło łamie jedną pieczęć. Ostatnia pyta, co znaczą wszystkie razem.</p><button type="button" class="linkowy" id="jak">Jak grać</button></header>
      ${P.map(p => { const x = w[p.id], s = zapis[p.id]; return `<a class="akta th-karta" href="#${p.id}"><span class="akta-laki">${[0, 1, 2, 3, 4, 5, 6].map(i => lak(i, x || (s && s.zlamane.includes(i)), i < 6 ? p.pieczecie[i].znak : 'oko')).join('')}</span><span class="akta-opis"><b>${p.tytul}</b><span>${p.podtytul}</span><span class="trud">${TRUD(p)}</span></span><span class="akta-stan">${x ? `<i class="medal m${x.medal}"></i>${TH.MEDALE[x.medal]}` : ''}<em class="th-przycisk">${s ? 'Szukaj dalej' : x ? 'Zobacz jeszcze raz' : 'Zacznij szukać'}</em></span></a>`; }).join('')}
      <p class="wkrotce">W przygotowaniu: złoto i pieniądze, morza i kanały.</p></div>`;
    el.querySelector('#jak').onclick = jakGrac;
  }
  function jakGrac() {
    TH.okno(`<h2>Jak grać</h2><p>Sześć pierwszych pieczęci łam w dowolnej kolejności. Gdy utkniesz przy jednej, weź się za inną. Siódma otworzy się na końcu.</p>
      <h3>Szukanie</h3><p>Zagadka nie mówi, dokąd iść. Pomyśl, co opisuje, i wybierz mapę albo Archiwum. Strona otworzy się w nowej karcie, a w rogu będzie treść zagadki i przycisk powrotu.</p>
      <h3>Co warto wiedzieć o mapach</h3><p>Rok zmieniasz na osi czasu u góry. Znaki pojawiają się po przybliżeniu, a w Europie trzeba przybliżyć mocno. Kliknij znak, żeby przeczytać opis. Kroniki są na mapie historycznej pod przyciskiem „Kronika”.</p>
      <h3>Ostatnia pieczęć</h3><p>W każdym poszukiwaniu działa inaczej. Czasem coś się zmienia w teczkach w Archiwum. Zmiany widać tylko w karcie otwartej z gry i tylko do końca poszukiwania.</p>
      <h3>Hasła</h3><p>Wielkość liter i polskie znaki nie mają znaczenia, a drobna literówka nie przeszkadza. Jeśli trafisz blisko, gra to powie i nie policzy błędu.</p>
      <h3>Podpowiedzi</h3><p>Do każdej pieczęci są trzy. Pierwsza mówi, jak myśleć, druga zawęża poszukiwania, trzecia prowadzi prawie na miejsce. Żadna nie podaje hasła.</p>
      <h3>Medale</h3><p>Liczą się podpowiedzi i błędne hasła z całego poszukiwania, razem. Złoto jest do 2, srebro do 6, brąz powyżej 6. Zegar tylko pokazuje czas. Możesz przerwać i wrócić, postęp się zapisze.</p><button type="button" class="th-przycisk" data-zamknij>Szukam</button>`);
  }

  function otworz(p) {
    const s = zapis[p.id] = Object.assign(nowy(), zapis[p.id]); pisz();
    g = { p, s, i: 0 }; g.i = [0, 1, 2, 3, 4, 5].find(i => !s.zlamane.includes(i)) ?? 6;
    document.title = `${p.tytul} – Siedem pieczęci`;
    el.innerHTML = `<div class="szukanie"><header class="nagl"><a class="wroc" href="#">‹ Poszukiwania</a><div><h1>${p.tytul}</h1><p>${p.wstep} <button type="button" class="linkowy" id="jak">Jak grać</button></p></div><div class="licz"><b id="czas">${zegar(czas(p.id))}</b><span id="bilans"></span></div></header><nav class="rzad" aria-label="Pieczęcie"></nav><div id="stol"></div></div>`;
    el.querySelector('#jak').onclick = jakGrac; rysuj(); scrollTo(0, 0);
  }
  const wszystkie = () => g.s.zlamane.filter(i => i < 6).length === 6;
  function rysuj(peka) {
    const { p, s, i } = g, b = suma(s);
    el.querySelector('#bilans').textContent = `Podpowiedzi: ${b.rady}, błędy: ${b.zle}`;
    el.querySelector('.rzad').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(n => { const z = s.zlamane.includes(n), zamk = n === 6 && !wszystkie(); return `<button type="button" data-n="${n}" ${n === i ? 'aria-current="true"' : ''} class="${z ? 'z' : ''} ${zamk ? 'zamk' : ''} ${peka === n ? 'peka' : ''}">${lak(n, z, n < 6 ? p.pieczecie[n].znak : 'oko')}<span>${z ? p.pieczecie[n].skarb.nazwa : zamk ? 'po sześciu' : n < 6 ? `Pieczęć ${RZYM[n]}` : 'Ostatnia'}</span></button>`; }).join('');
    el.querySelectorAll('.rzad button').forEach(k => { k.onclick = () => { g.i = +k.dataset.n; g.linia = null; rysuj(); el.querySelector(`.rzad [data-n="${g.i}"]`).focus({ preventScroll: true }); }; });
    i === 6 ? final() : pieczec(); trop();
  }
  /** trop dla kart z mapami i Archiwum: niezłamane pieczęcie z treścią zagadek */
  function trop() {
    const { p, s, i } = g, l = [0, 1, 2, 3, 4, 5].filter(n => !s.zlamane.includes(n)).map(n => ({ n, rzym: RZYM[n], tytul: p.pieczecie[n].tytul, tekst: p.pieczecie[n].tekst, pytanie: p.pieczecie[n].pytanie }));
    const f = p.final, koncowy = wszystkie() && (f.typ ? FINALY[f.typ].trop(p, s) : { tekst: s.miasto ? [f.tekst[2], `Miasto już masz: ${f.miasto}.`] : f.tekst, pytanie: s.miasto ? f.pytanie : '' });
    if (koncowy) l.push({ n: 6, rzym: 'VII', tytul: f.tytul, tekst: koncowy.tekst, pytanie: koncowy.pytanie });
    TH.pamiec.pisz(KT, { id: p.id, akta: p.tytul, wybrana: l.some(x => x.n === i) ? i : l.length ? l[0].n : 0, pieczecie: l, znaki: koncowy ? koncowy.znaki : undefined });
  }
  const gdzie = () => `<section class="gdzie"><h2>Gdzie szukać</h2><div>${STRONY.map(([t, o, a]) => `<a href="${link(a)}${a.includes('?') ? '&' : '?'}trop=1" data-idz><b>${t}</b><span>${o}</span></a>`).join('')}</div></section>`;
  const radyHtml = (d, n) => { const r = g.s.rady[n]; return `<section class="rady"><h2>Podpowiedzi</h2>${r ? `<ol>${d.rady.slice(0, r).map(t => `<li>${t}</li>`).join('')}</ol>` : ''}${r < 3 ? `<button type="button" class="th-przycisk th-przycisk--cichy" id="rada">${['Jak o tym myśleć?', 'Zawęź poszukiwania', 'Zaprowadź prawie na miejsce'][r]}</button>` : ''}</section>`; };
  const haslo = d => `<form class="haslo" autocomplete="off"><label for="h">${d.pytanie}</label><div><input id="h" type="text" maxlength="80" spellcheck="false" autocapitalize="words"><button class="th-przycisk">Złam pieczęć</button></div><p class="odp" role="status"></p></form>`;
  function podepnij(d, n, dobrze) {
    const f = el.querySelector('.haslo'), r = el.querySelector('#rada');
    if (f) f.onsubmit = e => {
      e.preventDefault(); const pole = f.querySelector('input'), o = f.querySelector('.odp'), w = S.sprawdz(d, pole.value); f.classList.remove('nie'); if (!w) { o.textContent = 'Wpisz hasło.'; return; }
      if (w === 'tak') { dobrze(); return; }
      if (w.blisko) { o.className = 'odp bl'; o.textContent = w.blisko + ' To nie liczy się jako błąd.'; return; }
      const k = S.prosto(pole.value), byl = g.s.zle[n].includes(k); if (!byl) { g.s.zle[n].push(k); pisz(); const b = suma(g.s); el.querySelector('#bilans').textContent = `Podpowiedzi: ${b.rady}, błędy: ${b.zle}`; }
      void f.offsetWidth; f.classList.add('nie'); o.className = 'odp zl'; o.textContent = byl ? 'To hasło już było. Pieczęć nadal trzyma.' : 'Pieczęć trzyma. Przeczytaj zagadkę jeszcze raz i sprawdź, które zdanie nie pasuje do Twojej odpowiedzi.'; pole.select();
    };
    if (r) r.onclick = () => { g.s.rady[n]++; pisz(); const wpis = f && f.querySelector('input').value; rysuj(); const x = el.querySelector('.rady li:last-child'); x.tabIndex = -1; x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); if (wpis) el.querySelector('#h').value = wpis; };
    el.querySelectorAll('[data-idz]').forEach(a => { a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; const o = open(a.href, '_blank'); if (o) e.preventDefault(); }; });
  }
  function pieczec() {
    const { p, s, i } = g, d = p.pieczecie[i], z = s.zlamane.includes(i), t = d.skarb;
    el.querySelector('#stol').innerHTML = `<div class="stol"><article class="papier list"><p class="list-nr">Pieczęć ${RZYM[i]}</p><h2>${d.tytul}</h2>${par(d.tekst)}</article>
      <div class="bok th-karta">${z ? `<section class="skarb"><p>Pod pieczęcią</p><h2>${t.nazwa}</h2><p class="kraj">${t.kraj}</p><p class="zd">${t.zdanie}</p><button type="button" class="th-przycisk" id="nast">${wszystkie() ? 'Do ostatniej pieczęci' : 'Następna pieczęć'}</button></section>` : haslo(d) + radyHtml(d, i)}</div></div>${d.naMiejscu ? RYSUNKI[d.naMiejscu]() : z ? '' : gdzie()}`;
    podepnij(d, i, () => { s.zlamane.push(i); pisz(); rysuj(i); const h = el.querySelector('.skarb h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); });
    const n = el.querySelector('#nast'); if (n) n.onclick = () => { g.i = [1, 2, 3, 4, 5].map(k => (i + k) % 6).find(k => !s.zlamane.includes(k)) ?? 6; rysuj(); el.querySelector(`.rzad [data-n="${g.i}"]`).focus({ preventScroll: true }); el.querySelector('.rzad').scrollIntoView({ block: 'nearest' }); };
  }

  // ── ostatnia pieczęć ──────────────────────────────────────────────────────
  const mapaSwiata = (p, pary, opcje = {}) => {
    const m = MAPKI.swiat, M = p.pieczecie.map(x => x.skarb), P2 = q => S.xy(m, q.lat, q.lng), w = S.spotkanie(m, M, pary);
    const PODP = { Shinkolobwe: [18, 8, 'start'], Kowary: [14, -14, 'start'], Majak: [16, 7, 'start'], Lucens: [-16, 6, 'end'], Ignalina: [15, -12, 'start'], Atucha: [18, 8, 'start'] };
    return `<svg class="swiat" viewBox="0 0 ${m.w} ${m.h}" ${opcje.klik ? 'role="group" aria-label="Mapa z sześcioma miejscami"' : 'role="img" aria-label="Mapa z trzema liniami, które przecinają się w Wiedniu"'}><path class="lad" d="${m.lad}"/>${pary.map(([a, b], k) => { const A = P2(M[a]), B = P2(M[b]); return `<line class="nic n${k}" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`; }).join('')}${w ? `<circle class="cel" cx="${w[0]}" cy="${w[1]}" r="17"/>` : ''}
      ${M.map((q, n) => { const [x, y] = P2(q), [dx, dy, k] = PODP[q.nazwa] || [16, 6, 'start']; return `<g class="pin ${g && g.linia === n ? 'wyb' : ''}" ${opcje.klik ? `data-p="${n}" role="button" tabindex="0" aria-label="${q.nazwa}, ${q.kraj}"` : ''} transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="24" class="cien"/><circle r="8"/><text x="${dx}" y="${dy}" text-anchor="${k}">${q.nazwa}</text></g>`; }).join('')}</svg>`;
  };
  const mapaPunktow = p => { const m = MAPKI.glob; return `<svg class="swiat" viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="Mapa z sześcioma miejscami"><path class="lad" d="${m.lad}"/>${p.pieczecie.map(({ skarb: q }) => { const [x, y] = S.xy(m, q.lat, q.lng), [dx, dy, k] = q.podp; return `<g class="pin" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="8"/><text x="${dx}" y="${dy}" text-anchor="${k}">${q.nazwa}</text></g>`; }).join('')}</svg>`; };
  function okolica(f, pary, M, wybrane) {
    const m = MAPKI.okolica; return `<svg class="okolica" viewBox="0 0 ${m.w} ${m.h}" role="group" aria-label="Przybliżenie miejsca, w którym spotykają się linie"><path class="lad" d="${m.lad}"/>${pary.map(([a, b], k) => { const A = S.xy(m, M[a].lat, M[a].lng), B = S.xy(m, M[b].lat, M[b].lng); return `<line class="nic n${k}" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`; }).join('')}
      ${f.miasta.map(([t, a, b]) => { const [x, y] = S.xy(m, a, b).map(v => +v.toFixed(1)), l = t === f.miasto || x > 800; return `<g class="miasto ${wybrane === t ? 'jest' : ''}" ${wybrane ? '' : `data-m="${t}" role="button" tabindex="0" aria-label="${t}"`} transform="translate(${x} ${y})"><circle r="34" class="cien"/><circle r="11"/><text x="${l ? -20 : 20}" y="${l ? 30 : 34}" text-anchor="${l ? 'end' : 'start'}">${t}</text></g>`; }).join('')}</svg>`;
  }
  function final() {
    const { p, s } = g, f = p.final, M = p.pieczecie.map(x => x.skarb), st = el.querySelector('#stol');
    if (!wszystkie()) { st.innerHTML = `<div class="stol jeden"><article class="papier list"><p class="list-nr">Pieczęć VII</p><h2>${f.tytul}</h2><p>Ta pieczęć zapyta o wszystko, co znajdziesz pod sześcioma pozostałymi. Zostało: ${6 - s.zlamane.length}.</p></article></div>`; return; }
    if (f.typ) { FINALY[f.typ].rysuj({ p, s, st, zapisz: () => { pisz(); trop(); }, rysuj: () => { rysuj(); }, koniec, gdzie, haslo, rady: d => radyHtml(d, 6), podepnij: d => podepnij(d, 6, koniec), blad: k => { const n = !s.zle[6].includes(k); if (n) s.zle[6].push(k); pisz(); const b = suma(s); el.querySelector('#bilans').textContent = `Podpowiedzi: ${b.rady}, błędy: ${b.zle}`; return n; } }); return; }
    const w = S.spotkanie(MAPKI.swiat, M, s.pary), ile = s.pary.length;
    st.innerHTML = `<div class="stol"><article class="papier list"><p class="list-nr">Pieczęć VII</p><h2>${f.tytul}</h2>${par(f.tekst)}</article><div class="bok th-karta">${s.miasto ? haslo(f) : `<section class="krok"><h2>${w ? 'Które to miasto?' : 'Połącz bliźniaki'}</h2><p role="status" id="stan">${w ? 'Trzy linie spotykają się prawie w jednym punkcie. Wskaż miasto na przybliżeniu pod spodem.' : g.linia != null ? `Wybrane: ${M[g.linia].nazwa}. Teraz wskaż bliźniaka.` : ile === 3 ? 'Linie się nie spotykają. Kliknij nazwę połączonego miejsca, żeby zdjąć linię, i spróbuj inaczej. To nie liczy się jako błąd.' : 'Kliknij dwa miejsca, żeby je połączyć. Próby nic nie kosztują.'}</p>${ile ? '<button type="button" class="th-przycisk th-przycisk--cichy" id="zdejmij">Zdejmij wszystkie linie</button>' : ''}</section>`}${radyHtml(f, 6)}</div></div>
      <ul class="karty">${M.map((q, n) => `<li><button type="button" data-p="${n}" ${s.miasto ? 'disabled' : ''} aria-pressed="${g.linia === n}" class="${s.pary.some(x => x.includes(n)) ? 'p' + s.pary.findIndex(x => x.includes(n)) : ''}"><b>${q.nazwa}</b><i>${q.kraj}</i><span>${q.zdanie}</span></button></li>`).join('')}</ul>
      ${w ? `<figure class="mapa">${okolica(f, s.pary, M, s.miasto && f.miasto)}<figcaption>Przybliżenie miejsca, w którym spotykają się linie.</figcaption></figure>` : ''}<figure class="mapa">${mapaSwiata(p, s.pary, { klik: !s.miasto })}</figure>${s.miasto ? gdzie() : ''}`;
    const klik = (sel, co) => st.querySelectorAll(sel).forEach(x => { x.onclick = () => co(x); if (x.tagName === 'g') x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); co(x); } }; });
    if (!s.miasto) klik('[data-p]', x => { const n = +x.dataset.p, j = s.pary.findIndex(q => q.includes(n)), wKarcie = !!x.closest('.karty');
      if (j >= 0) { s.pary.splice(j, 1); g.linia = null; } else if (g.linia === n) g.linia = null; else if (g.linia != null) { s.pary.push([g.linia, n]); g.linia = null; } else g.linia = n;
      pisz(); rysuj(); const c = el.querySelector(`${wKarcie ? '.karty' : '.swiat'} [data-p="${n}"]`); if (c) c.focus({ preventScroll: true }); if (S.spotkanie(MAPKI.swiat, M, s.pary)) el.querySelector('.okolica').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
    klik('[data-m]', x => { if (x.dataset.m === f.miasto) { s.miasto = true; pisz(); rysuj(); const h = el.querySelector('#h'); h.focus({ preventScroll: true }); el.querySelector('.haslo').scrollIntoView({ block: 'center' }); return; }
      const k = 'miasto ' + S.prosto(x.dataset.m); if (!s.zle[6].includes(k)) s.zle[6].push(k); pisz(); const b = suma(s); el.querySelector('#bilans').textContent = `Podpowiedzi: ${b.rady}, błędy: ${b.zle}`; x.classList.add('zle'); st.querySelector('.mapa figcaption').textContent = `${x.dataset.m}: to nie tu. ${f.zleMiasto}`; el.querySelector('#stan').textContent = `${x.dataset.m}: to nie tu. ${f.zleMiasto}`; });
    const zd = st.querySelector('#zdejmij'); if (zd) zd.onclick = () => { s.pary = []; g.linia = null; pisz(); rysuj(); };
    podepnij(f, 6, () => koniec());
  }

  function koniec() {
    const { p, s } = g, przed = TH.kartoteka.stan().stopien, os = TH_OSIAGNIECIA.stan().filter(x => x.jest).map(x => x.id), b = suma(s), t = Math.round(czas(p.id)), m = S.medal(b.rady, b.zle);
    const zapisane = TH.kartoteka.zapisz(GRA, p.id, { medal: m, czas: t, podp: b.rady, zle: b.zle }), po = TH.kartoteka.stan(), nowe = TH_OSIAGNIECIA.stan().filter(x => x.jest && !os.includes(x.id));
    delete zapis[p.id]; pisz(); const c = TH.pamiec.czytaj(KC, {}); delete c[p.id]; TH.pamiec.pisz(KC, c); try { localStorage.removeItem(KT); } catch { /* bez pamięci */ }
    wynik(p, { m, t, b, zapisane, nowe, awans: po.stopien > przed ? po.nazwa : '' });
  }
  const zrodla = l => `<details><summary>Źródła (${l.length})</summary><ul>${l.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></details>`;
  function wynik(p, o) {
    const f = p.final; g = { p, koniec: true }; document.title = `${p.tytul}: rozwiązanie – Siedem pieczęci`;
    el.innerHTML = `<div class="wynik"><header><p>${p.tytul}</p><h1>Siedem pieczęci złamanych</h1><div class="rzad gotowy" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(i => lak(i, true, i < 6 ? p.pieczecie[i].znak : 'oko')).join('')}</div></header>
      <div class="medalrz">${ODZNAKI.medal(o.m)}<div><b>${TH.MEDALE[o.m][0].toUpperCase() + TH.MEDALE[o.m].slice(1)}</b><span>Podpowiedzi: ${o.b.rady}, błędy: ${o.b.zle}, czas: ${zegar(o.t)}</span>${o.awans ? `<span class="awans">Nowy stopień w Kartotece: ${o.awans}</span>` : ''}${o.zapisane ? '' : '<span>Przeglądarka nie pozwala zapisać wyniku.</span>'}</div></div>
      ${o.nowe && o.nowe.length ? `<ul class="nowe-os" aria-label="Nowe osiągnięcia">${o.nowe.map(x => `<li>${ODZNAKI.osiagniecie(x.znak, true)}<div><b>${x.nazwa}</b><span>Nowe osiągnięcie w Kartotece</span></div></li>`).join('')}</ul>` : ''}
      <section class="blok th-karta"><h2>${f.nazwa}</h2>${par(f.sens)}${f.typ ? FINALY[f.typ].wynik(p) + mapaPunktow(p) : mapaSwiata(p, f.pary) + '<p class="uwaga">Linie są proste na mapie w odwzorowaniu Mercatora, takim jak na mapach Terra Historica. Mijają środek Wiednia o 6, 12 i 23 kilometry.</p>'}<p><a href="${link(f.gdzie[1])}" target="_blank">${f.gdzie[0]}</a></p>${zrodla(f.zrodla)}</section>
      <section class="blok th-karta"><h2>Co kryły pieczęcie</h2><ol class="kryly">${p.pieczecie.map((d, i) => `<li><h3><span>${RZYM[i]}</span>${d.skarb.nazwa}, ${d.skarb.kraj}</h3><p>${d.skarb.prawda}</p>${d.skarb.uwaga ? `<p class="uwaga">${d.skarb.uwaga}</p>` : ''}<p><a href="${link(d.skarb.gdzie[1])}" target="_blank">${d.skarb.gdzie[0]}</a></p>${zrodla(d.skarb.zrodla)}</li>`).join('')}</ol></section>
      <div class="dalej"><a class="th-przycisk" href="#">Wróć do poszukiwań</a><a class="th-przycisk th-przycisk--cichy" href="${link('minigry/kartoteka/index.html')}">Kartoteka</a><button type="button" class="linkowy" id="jeszcze">Zacznij od nowa</button></div></div>`;
    el.querySelector('#jeszcze').onclick = () => otworz(p); scrollTo(0, 0); const n = el.querySelector('h1'); n.tabIndex = -1; n.focus({ preventScroll: true });
  }
  function trasa() {
    const p = P.find(x => x.id === location.hash.slice(1)); if (!p) { lista(); scrollTo(0, 0); return; }
    const w = TH.kartoteka.gra(GRA)[p.id]; if (w && !zapis[p.id]) wynik(p, { m: w.medal, t: w.czas, b: { rady: w.podp || 0, zle: w.zle || 0 }, zapisane: true }); else otworz(p);
  }
  // powrót z karty z mapą: gracz mógł tam przejść na inną pieczęć
  addEventListener('storage', e => { if (e.key !== KT || !g || g.koniec) return; const t = TH.pamiec.czytaj(KT, null); if (t && t.id === g.p.id && t.wybrana !== g.i && !g.s.zlamane.includes(t.wybrana)) { g.i = t.wybrana; rysuj(); } });
  addEventListener('hashchange', trasa); window.PIECZECIE_TEST = { g: () => g }; trasa();
})();
