// ============================================================================
//  Pilna depesza – ekrany: dyżurka (lista), biurko (depesza, poszlaki, waga), podpis i wynik
//  Czas depeszy płynie tylko przy sprawdzaniu. Adres: #<id>. Niedokończone sprawy: localStorage „th-depesza”, medale: Kartoteka.
// ============================================================================
(function () {
  'use strict';
  const D = DEPESZA, el = document.getElementById('gra'), GRA = 'pilna-depesza', KL = 'th-depesza', esc = TH.esc;
  const IK = {
    telefon: '<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', mapa: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', akta: '<path d="M3 6h7l2 2h9v11H3zM7 13h10"/>',
    czlowiek: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', lornetka: '<circle cx="7" cy="16" r="4"/><circle cx="17" cy="16" r="4"/><path d="M4 13l2-8h3l1 8M20 13l-2-8h-3l-1 8M10.500 9h3"/>', radio: '<path d="M4 9h16v11H4zM7 9l9-5"/><circle cx="9" cy="14.500" r="2.500"/><path d="M15 13h3M15 16h3"/>',
    przyrzad: '<path d="M4 17a8 8 0 1 1 16 0z"/><path d="M12 17l4-6M7 14l-1-.5M12 9V7.500"/>', gazeta: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>', zegar: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    list: '<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>', antena: '<path d="M12 12v9M8 21h8"/><circle cx="12" cy="9" r="2"/><path d="M7.500 13a6 6 0 0 1 0-8M16.500 13a6 6 0 0 0 0-8M5 15.500a10 10 0 0 1 0-13M19 15.500a10 10 0 0 0 0-13"/>', probka: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>'
  };
  const ik = n => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
  TH.pasek();
  let zapis = Object.assign({ stany: {} }, TH.pamiec.czytaj(KL, {})), b = null;
  const pisz = () => TH.pamiec.pisz(KL, zapis), wyniki = () => TH.kartoteka.gra(GRA), par = t => t.split('\n').map(x => `<p>${x}</p>`).join('');

  // ── czas depeszy ──────────────────────────────────────────────────────────
  const JEDN = { s: ['sekunda', 'sekundy', 'sekund'], min: ['minuta', 'minuty', 'minut'], godz: ['godzina', 'godziny', 'godzin'], dni: ['dzień', 'dni', 'dni'] };
  const MNOZNIK = { s: 1, min: 60, godz: 3600, dni: 86400 };
  const ile = (d, n) => TH.ile(n, ...JEDN[d.jedn]), krotko = (d, n) => d.jedn === 'dni' ? ile(d, n) : `${n} ${d.jedn}${d.jedn === 'godz' ? '.' : ''}`;
  function godzina(d, uzyte) {
    if (d.jedn === 'dni') { const t = new Date(Date.UTC(...d.start) + uzyte * 864e5); return new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(t); }
    const [h, m, s] = d.start, t = h * 3600 + m * 60 + (s || 0) + uzyte * MNOZNIK[d.jedn], dw = x => String(x).padStart(2, '0');
    return `${Math.floor(t / 3600) % 24}:${dw(Math.floor(t / 60) % 60)}${d.jedn === 's' ? ':' + dw(t % 60) : ''}`;
  }

  // ── dyżurka ───────────────────────────────────────────────────────────────
  function dyzurka() {
    b = null; document.title = 'Pilna depesza – Terra Historica'; document.body.dataset.z = '';
    const w = wyniki(), gotowe = D.LISTA.filter(d => w[d.id]).length;
    el.innerHTML = `<div class="dyzurka"><header class="tytul"><h1>Pilna depesza</h1><p>Na biurko trafia prawdziwa wiadomość z historii. Nie wszystko zdążysz sprawdzić, a podpisać musisz się Ty.</p><p class="licznik"><b>${gotowe}</b> z ${D.LISTA.length} depesz <button type="button" class="linkowy" id="jak">Jak grać</button></p></header>
      ${D.ZMIANY.map((z, i) => `<section class="zmiana th-karta z${i}" aria-labelledby="zm${i}"><div class="zm-nagl"><h2 id="zm${i}">${z.nazwa}</h2><span>${z.lata}</span></div><div class="depesze">${D.LISTA.filter(d => d.zmiana === i).map(d => { const x = w[d.id]; return `<a class="dep ${x ? 'gotowa' : ''}" href="#${d.id}"><span class="dep-gora"><span>${d.rok}</span><span>${ile(d, d.czas)}</span></span><b>${d.tytul}</b><span class="dep-m">${d.miejsce}</span><span class="dep-stan">${x ? `<i class="medal m${x.medal}"></i>${x.medal ? TH.MEDALE[x.medal] : 'podpisana, bez medalu'}` : zapis.stany[d.id] ? 'zaczęta' : 'czeka na podpis'}</span></a>`; }).join('')}</div></section>`).join('')}</div>`;
    el.querySelector('#jak').onclick = jakGrac;
  }
  function jakGrac() {
    TH.okno(`<h2>Jak grać</h2><p>Przeczytaj depeszę i pytanie pod nią. Potem wybieraj, co sprawdzić. Każde sprawdzenie zabiera czas depeszy, a na wszystko go nie wystarczy. Kiedy tylko czytasz i myślisz, zegar stoi.</p>
      <h3>Oceń każdą poszlakę</h3><p>Zaznacz, na co wskazuje, albo że niczego nie rozstrzyga. Waga pokazuje, na którą stronę przechylają się Twoje oceny. Liczy tylko sztuki. Czasem jedna mocna poszlaka znaczy więcej niż trzy słabe.</p>
      <h3>O co pytać</h3><p>Skąd ktoś to wie? Czy widział to sam, czy powtarza? Czy dwa źródła są niezależne, czy oba biorą wiadomość z jednego miejsca? Co powinno być widać, gdyby to była prawda, a tego nie ma?</p>
      <h3>Podpis</h3><p>Wybierz decyzję i dwie poszlaki, na których ją opierasz.</p>
      <h3>Medale</h3><p>Liczy się rozumowanie, a nie to, czy zgadniesz, co zrobiono naprawdę. Do 40 punktów jest za dotarcie do ważnych poszlak, do 30 za trafną ocenę i do 30 za uzasadnienie. Osobno liczą się poszlaki, które coś wskazują, i te, które nie rozstrzygają, więc zaznaczanie wszystkiego tak samo się nie opłaca. Złoto jest od 80 punktów, gdy obie wskazane poszlaki naprawdę wspierają decyzję. Srebro jest od 60, brąz od 40.</p>
      <h3>Rada</h3><p>Starszy dyżurny podpowie, jak myśleć, ale nie powie, co podpisać. Rozmowa z nim też zabiera czas depeszy.</p>
      <h3>Co jest prawdą</h3><p>Wydarzenia i fakty w poszlakach są prawdziwe i mają źródła. Rozmowy i część zdań ułożono na potrzeby gry. Prawdziwe cytaty stoją w cudzysłowie.</p><button type="button" class="th-przycisk" data-zamknij>Gramy</button>`);
  }

  // ── biurko ────────────────────────────────────────────────────────────────
  const POZA = 'Nie rozstrzyga';
  const waga = (d, st) => {
    const l = Object.values(st.oceny), n0 = l.filter(x => x === 0).length, n1 = l.filter(x => x === 1).length, k = Math.max(-16, Math.min(16, (n1 - n0) * 5)), r = k * Math.PI / 180, y = 78 * Math.sin(r), x = 78 * Math.cos(r);
    const szala = (sx, sy, n) => `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><path class="sznur" d="M0 0L-26 40M0 0L26 40"/><path class="misa" d="M-32 40h64c-3 13-14 18-32 18s-29-5-32-18z"/>${Array.from({ length: Math.min(n, 6) }, (_, i) => `<circle class="odw" cx="${-15 + i % 3 * 15}" cy="${33 - Math.floor(i / 3) * 13}" r="6.500"/>`).join('')}</g>`;
    return `<div class="waga" role="img" aria-label="Waga poszlak. ${esc(d.hipotezy[0])}: ${n0}. ${esc(d.hipotezy[1])}: ${n1}."><svg viewBox="-125 -22 250 128" aria-hidden="true"><path class="slup" d="M-3 0h6l3 92h26v8h-64v-8h26z"/><path class="belka" d="M${(-x).toFixed(1)} ${(-y).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}"/>${szala(-x, -y, n0)}${szala(x, y, n1)}<circle class="os" r="7"/></svg><div class="hip"><span><b>${n0}</b>${d.hipotezy[0]}</span><span><b>${n1}</b>${d.hipotezy[1]}</span></div></div>`;
  };
  const dokument = d => `<div class="papier p-${d.dok.styl}"><div class="dok-nagl"><span>${d.dok.nagl}</span><span>${d.dok.kiedy || ''}</span></div><div class="dok-tresc">${par(d.dok.tresc)}</div>${d.dok.stopka ? `<p class="dok-stopka">${d.dok.stopka}</p>` : ''}</div>`;
  function biurko(d) {
    const st = Object.assign(D.nowy(), zapis.stany[d.id]); st.kolej = st.kolej.filter(id => d.poszlaki.some(p => p.id === id));
    b = { d, st, tryb: 'praca', wybor: { decyzja: null, opar: [] } };
    document.title = `${d.tytul} – Pilna depesza`; document.body.dataset.z = d.zmiana;
    el.innerHTML = `<div class="biurko"><header class="nagl"><a class="wroc" href="#">‹ Dyżurka</a><div><p>${d.data} · ${d.miejsce}</p><h1>${d.tytul}</h1></div><div class="zegar"><b></b><span></span></div></header>
      <p class="wstep">${d.wstep} <button type="button" class="linkowy" id="jak">Jak grać</button></p>
      <div class="stol"><section class="lewa" aria-label="Depesza">${dokument(d)}<div class="pytanie th-karta"><h2>${d.pytanie}</h2><div id="waga"></div></div></section><section class="prawa" id="prawa"></section></div>
      <footer class="dol"><div class="czas"><div class="czas-op"><b></b><span></span></div><div class="czas-pas"><i></i></div></div><div class="dol-g"><button type="button" class="th-przycisk th-przycisk--cichy" id="rada"></button><button type="button" class="th-przycisk" id="podpis">Podpisz decyzję</button></div><p class="komunikat" role="status"></p></footer></div>`;
    el.querySelector('#jak').onclick = jakGrac; el.querySelector('#rada').onclick = rada; el.querySelector('#podpis').onclick = () => b.tryb === 'praca' ? doPodpisu() : podpisz();
    rysuj(); scrollTo(0, 0);
  }
  const powiedz = t => { el.querySelector('.komunikat').textContent = t; };
  const rozmiar = () => el.firstChild.style.setProperty('--dol', el.querySelector('.dol').offsetHeight + 'px');
  function rysuj(nowa) {
    const { d, st } = b, zost = D.zostalo(d, st), uz = D.zuzyto(d, st), a = document.activeElement, klucz = a && a.dataset && a.dataset.a;
    el.querySelector('.zegar b').textContent = godzina(d, uz); el.querySelector('.zegar span').textContent = d.jedn === 'dni' ? String(d.rok) : 'na miejscu';
    el.querySelector('.czas-op b').textContent = zost ? `Zostało ${ile(d, zost)}` : 'Czas minął'; el.querySelector('.czas-op span').textContent = zost ? `z ${d.czas}` : 'Trzeba podpisać'; const pas = el.querySelector('.czas-pas i'); pas.style.width = zost / d.czas * 100 + '%'; el.querySelector('.czas').classList.toggle('malo', zost / d.czas <= .3);
    el.querySelector('#waga').innerHTML = waga(d, st);
    const r = el.querySelector('#rada'), sa = st.rady < d.rady.length; r.hidden = b.tryb !== 'praca'; r.disabled = !sa || d.radaKoszt > zost; r.textContent = sa ? `Poproś o radę (${krotko(d, d.radaKoszt)})` : 'Nie ma więcej rad';
    el.querySelector('#podpis').textContent = b.tryb === 'praca' ? 'Podpisz decyzję' : 'Podpisuję';
    const p = el.querySelector('#prawa'); p.innerHTML = b.tryb === 'praca' ? praca(d, st, zost, nowa) : decyzja(d, st);
    if (klucz) { const e = [...p.querySelectorAll('[data-a]')].find(x => x.dataset.a === klucz); if (e) e.focus({ preventScroll: true }); }
    if (nowa) { const n = p.querySelector('.poszlaka.nowa'); if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } }
    rozmiar(); zapis.stany[d.id] = st; pisz();
  }
  function praca(d, st, zost, nowa) {
    const w = d.poszlaki.filter(p => !st.kolej.includes(p.id) && D.widac(d, st, p)), otw = p => p.po && st.kolej.includes(p.po);
    const koniecCzasu = !w.some(p => p.koszt <= zost), co = `<div class="co th-karta"><h2>${koniecCzasu && w.length ? 'Na to nie starczyło czasu' : 'Co sprawdzić'}</h2>${w.length ? `<div class="zrodla">${w.map(p => { const ok = p.koszt <= zost; return `<button type="button" class="zr" data-a="s:${p.id}" ${ok ? '' : 'disabled'}>${ik(p.ikona)}<span><b>${p.nazwa}</b><span>${p.opis}</span></span><em>${ok ? krotko(d, p.koszt) : 'brak czasu'}</em>${otw(p) ? '<i>nowy trop</i>' : ''}</button>`; }).join('')}</div>` : '<p class="pusto">Wszystko już sprawdzone.</p>'}</div>`;
    return `${st.rady ? `<ul class="rady">${d.rady.slice(0, st.rady).map(t => `<li><b>Starszy dyżurny</b> ${t}</li>`).join('')}</ul>` : ''}
      ${koniecCzasu ? '' : co}
      <div class="poszlaki"><h2>Poszlaki na biurku</h2>${st.kolej.length ? [...st.kolej].reverse().map(id => poszlaka(d, st, d.poszlaki.find(p => p.id === id), id === nowa)).join('') : '<p class="pusto">Na razie jest tylko depesza. Wybierz, co sprawdzić najpierw.</p>'}</div>${koniecCzasu ? co : ''}`;
  }
  const rys = p => p.rys ? `<figure class="rys">${RYSUNKI[p.rys]()}</figure>` : '';
  const poszlaka = (d, st, p, nowa) => `<article class="poszlaka th-karta ${nowa ? 'nowa' : ''}" aria-label="${esc(p.nazwa)}"><h3>${ik(p.ikona)}${p.nazwa}</h3><div class="p-tekst">${par(p.tekst)}</div>${rys(p)}<div class="ocena" role="group" aria-label="Na co wskazuje ta poszlaka">${[0, -1, 1].map(o => `<button type="button" data-a="o:${p.id}:${o}" aria-pressed="${st.oceny[p.id] === o}">${o < 0 ? POZA : d.hipotezy[o]}</button>`).join('')}</div></article>`;
  function rada() { const { d, st } = b; if (d.radaKoszt > D.zostalo(d, st) || st.rady >= d.rady.length) return; st.rady++; rysuj(); const r = el.querySelector('.rady li:last-child'); r.scrollIntoView({ block: 'nearest' }); powiedz(''); }
  function doPodpisu() {
    const { d, st } = b, brak = st.kolej.filter(id => !(id in st.oceny)).length;
    if (!st.kolej.length) return powiedz('Sprawdź choć jedną rzecz, zanim podpiszesz.');
    if (brak) { powiedz(`Najpierw oceń poszlaki. Bez oceny: ${brak}.`); const e = [...el.querySelectorAll('.poszlaka')].find(x => !x.querySelector('[aria-pressed=true]')); if (e) e.scrollIntoView({ block: 'center' }); return; }
    powiedz(''); b.tryb = 'podpis'; rysuj(); el.querySelector('#prawa').scrollIntoView({ block: 'start' });
  }
  const trzeba = () => Math.min(2, b.st.kolej.length);
  function decyzja(d, st) {
    const w = b.wybor, n = trzeba();
    return `<div class="decyzja th-karta"><button type="button" class="linkowy" data-a="wroc">‹ Wróć do poszlak</button><h2>Co podpisujesz?</h2><div class="dec" role="group" aria-label="Decyzja">${d.decyzje.map(x => `<button type="button" data-a="d:${x.id}" aria-pressed="${w.decyzja === x.id}"><b>${x.t}</b><span>${x.opis}</span></button>`).join('')}</div>
      <h2>${n > 1 ? 'Na których dwóch poszlakach to opierasz?' : 'Na jakiej poszlace to opierasz?'}</h2><div class="opar" role="group" aria-label="Uzasadnienie">${st.kolej.map(id => { const p = d.poszlaki.find(q => q.id === id), o = st.oceny[id]; return `<button type="button" data-a="u:${id}" aria-pressed="${w.opar.includes(id)}">${ik(p.ikona)}<span><b>${p.nazwa}</b><span>Twoja ocena: ${(o < 0 ? POZA : d.hipotezy[o]).toLowerCase()}</span></span></button>`; }).join('')}</div></div>`;
  }
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-a]'); if (!x || !b || x.disabled) return; const { d, st } = b, [a, id, o] = x.dataset.a.split(':'); powiedz('');
    if (a === 's') { const p = d.poszlaki.find(q => q.id === id); if (!D.moze(d, st, p)) return; st.kolej.push(id); rysuj(id); }
    else if (a === 'o') { st.oceny[id] = +o; rysuj(); }
    else if (a === 'wroc') { b.tryb = 'praca'; rysuj(); }
    else if (a === 'd') { b.wybor.decyzja = id; rysuj(); }
    else if (a === 'u') { const u = b.wybor.opar, i = u.indexOf(id); if (i >= 0) u.splice(i, 1); else { if (u.length >= trzeba()) u.shift(); u.push(id); } rysuj(); }
  });
  function podpisz() {
    const { d, st, wybor: w } = b;
    if (!w.decyzja) return powiedz('Wybierz decyzję.'); if (w.opar.length < trzeba()) return powiedz(trzeba() > 1 ? 'Wskaż dwie poszlaki, na których się opierasz.' : 'Wskaż poszlakę, na której się opierasz.');
    st.podpis = { decyzja: w.decyzja, opar: [...w.opar] }; koniec(d, st);
  }

  // ── wynik ─────────────────────────────────────────────────────────────────
  function koniec(d, st) {
    const o = D.ocen(d, st), przed = TH.kartoteka.stan().stopien, os = TH_OSIAGNIECIA.stan().filter(x => x.jest).map(x => x.id);
    const zapisane = TH.kartoteka.zapisz(GRA, d.id, { medal: o.medal, czas: D.zuzyto(d, st) * MNOZNIK[d.jedn], podp: st.rady, zle: o.zle, ...(o.medal >= 2 && !o.dec.hist && !d.wymyslona ? { inna: 1 } : {}), ...(o.medal === 3 && D.zostalo(d, st) >= d.czas * .25 ? { zapas: 1 } : {}) });
    const po = TH.kartoteka.stan(), nowe = TH_OSIAGNIECIA.stan().filter(x => x.jest && !os.includes(x.id)); delete zapis.stany[d.id]; pisz(); b = null;
    const w = wyniki(), i = D.LISTA.indexOf(d), nast = [...D.LISTA.slice(i + 1), ...D.LISTA.slice(0, i)].find(x => !w[x.id]), nazwa = n => n < 0 ? POZA : d.hipotezy[n], wiersz = (t, n, z, op) => `<li><span>${t}</span><b>${n} z ${z}</b><i><u style="width:${n / z * 100}%"></u></i><small>${op}</small></li>`;
    const kolej = [...st.kolej.map(id => d.poszlaki.find(p => p.id === id)), ...d.poszlaki.filter(p => !st.kolej.includes(p.id))];
    el.innerHTML = `<div class="wynik"><header><p>${d.data} · ${d.miejsce}</p><h1>${d.tytul}</h1></header>
      <div class="papier podpisany"><span class="stempel">PODPISANO</span><p class="dec-t">${o.dec.t}</p><p>${o.dec.skutek}</p><p class="dok-stopka">${o.dec.hist ? 'Tak postąpiono naprawdę.' : d.wymyslona ? 'Skutek jest przypuszczeniem, opartym na tym, co dziś wiadomo.' : 'Naprawdę postąpiono inaczej. Skutek Twojej decyzji to przypuszczenie, oparte na tym, co dziś wiadomo.'}</p></div>
      <div class="medalrz">${ODZNAKI.medal(o.medal)}<div><b>${o.medal ? TH.MEDALE[o.medal][0].toUpperCase() + TH.MEDALE[o.medal].slice(1) : 'Bez medalu'}, ${TH.ile(o.pkt, 'punkt', 'punkty', 'punktów')}</b>${po.stopien > przed ? `<span class="awans">Nowy stopień w Kartotece: ${po.nazwa}</span>` : ''}${zapisane ? '' : '<span>Przeglądarka nie pozwala zapisać wyniku.</span>'}</div>
        <ul class="punkty">${wiersz('Ważne poszlaki', o.a, 40, `Sprawdzone: ${o.wazne}. W tym czasie dało się dotrzeć do ${o.cel}.`)}${wiersz('Ocena poszlak', o.b, 30, `Trafnie: ${o.trafne} z ${o.sprawdzone}.${o.sprawdzone < 4 ? ' Pełne punkty są od czterech poszlak.' : ''}`)}${wiersz('Uzasadnienie', o.c, 30, o.dobre > 1 ? 'Obie poszlaki naprawdę wspierają tę decyzję.' : o.dobre ? 'Tylko jedna z wybranych poszlak wspiera tę decyzję.' : 'Wybrane poszlaki nie wspierają tej decyzji.')}</ul></div>
      ${nowe.length ? `<ul class="nowe-os" aria-label="Nowe osiągnięcia">${nowe.map(x => `<li>${ODZNAKI.osiagniecie(x.znak, true)}<div><b>${x.nazwa}</b><span>Nowe osiągnięcie w Kartotece</span></div></li>`).join('')}</ul>` : ''}
      <section class="naprawde th-karta"><h2>Naprawdę</h2>${par(d.naprawde)}<div class="wiedza"><div><h3>Co wtedy było wiadomo</h3><ul>${d.wiedziano.map(t => `<li>${t}</li>`).join('')}</ul></div><div><h3>Czego jeszcze nie wiedziano</h3><ul>${d.pozniej.map(t => `<li>${t}</li>`).join('')}</ul></div></div>${d.uwaga ? `<p class="uwaga">${d.uwaga}</p>` : ''}
        <details><summary>Źródła (${d.zrodla.length})</summary><ul>${d.zrodla.map(q => `<li><a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.t)}</a><span>${esc(q.w)}</span></li>`).join('')}</ul></details></section>
      <section class="przeglad th-karta"><h2>Poszlaki po fakcie</h2><p class="uwaga">Gwiazdka oznacza poszlakę ważną.</p><ol>${kolej.map(p => { const byla = st.kolej.includes(p.id), ok = byla && D.trafna(p, st.oceny[p.id]); return `<li class="${byla ? ok ? 'ok' : 'nie' : 'brak'}"><h3>${ik(p.ikona)}${p.nazwa}${p.wazna ? '<span class="gwiazdka" title="Ważna poszlaka">★<span class="ukryte"> ważna</span></span>' : ''}</h3><p class="wer"><b>${nazwa(p.ocena[0])}</b><span>${byla ? ok ? 'Twoja ocena była trafna.' : `Twoja ocena: ${nazwa(st.oceny[p.id]).toLowerCase()}.` : 'Tego nie udało się sprawdzić.'}</span></p>${byla ? '' : `<details><summary>Co tam było</summary>${par(p.tekst)}${rys(p)}</details>`}<p>${p.czemu}</p></li>`; }).join('')}</ol></section>
      <div class="dalej">${nast ? `<a class="th-przycisk" href="#${nast.id}">Następna: ${nast.tytul}</a>` : ''}<a class="th-przycisk th-przycisk--cichy" href="#">Wróć do dyżurki</a>${d.mapa ? `<a class="th-przycisk th-przycisk--cichy" href="${TH.korzen}mapa-historyczna/index.html?rok=${d.mapa.rok}&amp;widok=${d.mapa.widok}">Mapa: rok ${d.mapa.rok}</a>` : ''}<button type="button" class="linkowy" id="jeszcze">Podejdź jeszcze raz</button></div></div>`;
    el.querySelector('#jeszcze').onclick = () => biurko(d); scrollTo(0, 0); const n = el.querySelector('h1'); n.tabIndex = -1; n.focus({ preventScroll: true });
  }
  function trasa() { const d = D.LISTA.find(x => x.id === location.hash.slice(1)); if (d) biurko(d); else { dyzurka(); scrollTo(0, 0); } }
  addEventListener('hashchange', trasa); addEventListener('resize', () => { if (b) rozmiar(); });
  window.DEPESZA_TEST = { b: () => b }; trasa();
})();
