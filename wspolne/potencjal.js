// =====================================================================
//  Okno „📊 Potencjał państw” – porównanie potencjału państw w wojnie
//
//  Dane: plik z cfg.potencjal (mapa historyczna: dane/potencjal.json – generuje go
//  narzedzia/robocze/potencjal.js z arkusza xlsx). Silnik (silnik.js) tworzy przycisk
//  #potencjal-przycisk obok „☰ Warstwy”, przy każdej zmianie roku wysyła zdarzenie
//  „mojamapa:rok” i woła MojaMapaPotencjal.start(...). Przycisk widać tylko w latach,
//  które ma plik; okno otwiera się na roku mapy.
//
//  Widoki: Ranking (jeden wskaźnik, wszystkie państwa roku + suma według stron),
//  Państwa obok siebie (do 4 państw: liczby z arkusza i liczby przepisane z opisów,
//  rola w wojnie; tekst opisów schowany pod przyciskiem), Zmiany w latach (jeden wskaźnik
//  we wszystkich latach), Źródła i braki (arkusz „Źródła i braki”).
//  Liczba może być przedziałem [od, do] (źródła się różnią) – napis „od–do”, pasek pełny do
//  dolnej liczby i jaśniejszy do górnej. Wskaźniki z opisów (zOpisow) mają listę liczb
//  z zakresem („Kursk, 5 VII”); ranking i paski tylko dla porownywalny = true.
//  Kolory stron to trzy pierwsze sloty palety dataviz w wersji ciemnej, sprawdzone
//  skryptem validate_palette.js na tle okna (#0c0f1f, wszystkie pary, także daltonizm).
//  Nie zmieniać ich bez ponownego sprawdzenia. Napisy mają kolory tekstu, nie stron.
// =====================================================================
(function () {
  const KOLORY = { alianci: '#338ced', os: '#e76624', inne: '#00a888' };
  const KOLEJNOSC_STRON = ['alianci', 'os', 'inne'];
  const MAKS_PANSTW = 4;
  const WIDOKI = [['ranking', 'Ranking'], ['panstwa', 'Państwa obok siebie'], ['lata', 'Zmiany w latach'], ['zrodla', 'Źródła i braki']];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fmt(v) {                                   // 2750 → „2750”, 19.8 → „19,8”, 0.048 → „0,048”
    const a = Math.abs(v);
    return v.toLocaleString('pl-PL', { maximumFractionDigits: a >= 1000 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3 });
  }
  // Liczba z jednostką tuż obok, w skali tys./mln/mld/bln według „format” wskaźnika z pliku danych (bez zaokrąglania
  // poza 3 miejsca po przecinku): 4207 tys. → „4,207 mln”, 1094 mld $ → „1,094 bln $”, 62 tys. t → „62 tys. t”, 23 → „23%”.
  // Przedział [od, do] (źródła podają różne liczby) → „2770–4389 szt.”, „0,8–1,5 mln” (skala wg górnej liczby).
  // wpis.j = jednostka wpisu (waluta długu), wpis.p = „ponad”/„do”/„niemal” przed liczbą.
  // Spacja między liczbą a jednostką jest twarda – jednostka nigdy nie przechodzi do następnego wiersza.
  const SKALE = [[1e12, 'bln'], [1e9, 'mld'], [1e6, 'mln'], [1e3, 'tys.']];
  const TWARDA = '\u00a0';
  const liczbaPl = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 3 });
  function wartosc(v, w, wpis = {}) {
    const f = w.format ?? { mnoznik: 1, jednostka: w.jednostkaArkusza ?? '', skaluj: false };
    const [a, b] = (Array.isArray(v) ? v : [v, v]).map(x => x * (f.mnoznik ?? 1));
    const [dzielnik, skala] = f.skaluj === false ? [1, ''] : SKALE.find(([d]) => Math.max(Math.abs(a), Math.abs(b)) >= d) ?? [1, ''];
    const liczba = a === b ? liczbaPl(a / dzielnik) : `${liczbaPl(a / dzielnik)}–${liczbaPl(b / dzielnik)}`;
    const jednostka = wpis.j ?? f.jednostka;
    const jedn = skala ? [skala, jednostka].filter(Boolean).join(' ') : (jednostka || f.bezSkali || '');
    const tekst = jedn ? liczba + (f.bezSpacji ? '' : TWARDA) + jedn.replace(/ /g, TWARDA) : liczba;
    return wpis.p ? wpis.p + TWARDA + tekst : tekst;
  }
  // Przedziały: pasek do dolnej liczby pełny, od dolnej do górnej – jaśniejszy; kolejność według środka przedziału
  const dol = v => Array.isArray(v) ? v[0] : v;
  const gora = v => Array.isArray(v) ? v[1] : v;
  const srodek = v => Array.isArray(v) ? (v[0] + v[1]) / 2 : v;
  // Wpisy państwa dla wskaźnika: z arkusza jedna liczba (albo przedział) z uwagą, z opisów – lista liczb z zakresami
  const wpisy = (p, w) => w.zOpisow ? (p.szczegoly?.[w.id] ?? []) : p.liczby[w.id] != null ? [{ v: p.liczby[w.id], z: p.uwagi?.[w.id] }] : [];
  // Liczba do rankingu i pasków: tylko wskaźnik porównywalny i tylko gdy państwo ma jeden wpis
  const jedna = (p, w) => { if (!w.porownywalny) return null; const l = wpisy(p, w); return l.length === 1 ? l[0] : null; };
  // Skąd liczba (do dymku)
  function skad(p, w) {
    if (w.zOpisow) return `z opisu – kolumna „${w.kolumnaOpisu}”`;
    const f = v => `${liczbaPl(v)} ${w.jednostkaArkusza ?? ''}`.trim();
    if (p.arkusz && w.id in p.arkusz) return p.arkusz[w.id] == null ? 'w arkuszu puste pole – liczba z opisu' : `w arkuszu: ${f(p.arkusz[w.id])}; przedział z opisu`;
    return `w arkuszu: ${f(p.liczby[w.id])}`;
  }
  const brakDanych = t => !t || /^brak danych\.?$/i.test(t.trim());
  const skroc = (t, n) => (t && t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t ?? '');
  const odmiana = (n, jeden, kilka, wiele) => `${n} ${n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele}`;

  function start({ plik, przycisk, rok, flagi = null, klucz = 'mapa' }) {
    if (!przycisk) return;
    const KLUCZ = `${klucz}-potencjal`;
    const stan = { widok: 'ranking', wskaznik: 'pkb', wybrane: [] };
    try { Object.assign(stan, JSON.parse(localStorage.getItem(KLUCZ)) ?? {}); } catch { /* brak pamięci – domyślne */ }
    const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch { /* tryb prywatny */ } };
    let dane = null;
    const lata = () => Object.keys(dane?.lata ?? {}).map(Number).sort((a, b) => a - b);

    function odswiezPrzycisk(r) {
      const ma = !!dane?.lata?.[r];
      przycisk.hidden = !ma;
      if (ma) przycisk.title = `Porównanie potencjału państw w ${r} r. (dane: ${lata()[0]}–${lata().at(-1)})`;
    }
    fetch(plik)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        dane = d;
        if (!dane.wskazniki.some(w => w.id === stan.wskaznik)) stan.wskaznik = dane.wskazniki[0].id;
        odswiezPrzycisk(rok());
      })
      .catch(e => console.warn(`Nie wczytano porównania potencjału ${plik}:`, e.message));
    document.addEventListener('mojamapa:rok', e => odswiezPrzycisk(e.detail.rok));
    przycisk.addEventListener('click', () => otworz(rok()));

    // ---------- okno ----------
    function otworz(rokMapy) {
      if (!dane || document.getElementById('okno-potencjalu')) return;
      let rokOkna = dane.lata[rokMapy] ? rokMapy : lata()[0];
      let opisyOtwarte = false;          // tekst opisów z arkusza pod tabelą „Państwa obok siebie” (domyślnie schowany)
      const tlo = document.createElement('div');
      tlo.id = 'okno-potencjalu';
      tlo.className = 'modal-tlo';
      tlo.innerHTML = `
        <div class="panel modal pt-okno" role="dialog" aria-modal="true" aria-labelledby="pt-tytul">
          <div class="pt-pasek">
            <b class="modal-tytul" id="pt-tytul">📊 Potencjał państw w wojnie</b>
            <div class="pt-lata" role="tablist" aria-label="Rok">
              ${lata().map(l => `<button type="button" class="btn" role="tab" data-akcja="rok" data-rok="${l}">${l}</button>`).join('')}
            </div>
            <button type="button" class="btn" data-akcja="zamknij" title="Zamknij (Esc)" aria-label="Zamknij">✕</button>
          </div>
          <div class="pt-widoki" role="tablist" aria-label="Widok">
            ${WIDOKI.map(([id, n]) => `<button type="button" class="btn" role="tab" data-akcja="widok" data-widok="${id}">${n}</button>`).join('')}
          </div>
          <div class="pt-tresc"></div>
          <p class="pt-stopka">Dane: arkusz „${esc(dane.zrodlo)}” (Correlates of War, Harrison i inne – szczegóły i braki w zakładce „Źródła i braki”):
            liczby z arkuszy „Liczby” i liczby przepisane z opisów; „od–do” = źródła podają różne liczby. Puste pole = brak danych. Podział na strony (${KOLEJNOSC_STRON.map(s => esc(dane.strony[s])).join(' / ')}) dotyczy danego roku – opracowanie mapy.</p>
        </div>
        <div class="pt-dymek" role="tooltip" hidden></div>`;
      document.body.append(tlo);
      const okno = tlo.querySelector('.pt-okno'), tresc = tlo.querySelector('.pt-tresc'), dymekEl = tlo.querySelector('.pt-dymek');
      const dymki = new Map();
      const dymek = html => { const id = `d${dymki.size}`; dymki.set(id, html); return ` data-dymek="${id}"`; };
      const wsk = id => dane.wskazniki.find(w => w.id === id);
      const flaga = p => p.flaga && flagi ? `<img class="pt-flaga" src="${esc(flagi + p.flaga)}.png" alt="" loading="lazy">` : '<span class="pt-flaga pt-bez-flagi"></span>';
      const kolko = s => `<i class="pt-znak" style="background:${KOLORY[s]}"></i>`;
      const legenda = strony => `<div class="pt-legenda">${KOLEJNOSC_STRON.filter(s => strony.has(s)).map(s => `<span>${kolko(s)}${esc(dane.strony[s])}</span>`).join('')}</div>`;
      // Ranking i paski tylko dla wskaźników o jednej definicji we wszystkich państwach; „Zmiany w latach” – wszystkie
      const dozwolone = widok => dane.wskazniki.filter(w => widok !== 'ranking' || w.porownywalny);
      const grupy = () => dane.grupy ?? [...new Set(dane.wskazniki.map(w => w.grupa))];
      function wskaznikWidoku(widok) {
        const l = dozwolone(widok);
        if (!l.some(w => w.id === stan.wskaznik)) stan.wskaznik = l.some(w => w.id === 'pkb') ? 'pkb' : l[0].id;
        return wsk(stan.wskaznik);
      }
      const wyborWskaznika = widok => {
        const l = dozwolone(widok);
        return `<label class="pt-filtr"><span>Wskaźnik</span><select data-akcja="wskaznik">${grupy().filter(g => l.some(w => w.grupa === g)).map(g => `<optgroup label="${esc(g)}">${
          l.filter(w => w.grupa === g).map(w => `<option value="${w.id}"${w.id === stan.wskaznik ? ' selected' : ''}>${esc(w.nazwa)}</option>`).join('')
        }</optgroup>`).join('')}</select></label>`;
      };
      // Zakres liczb wskaźnika w danym roku (kolumna arkusza albo kolumna opisów)
      const zakresWskaznika = (w, r) => w.zOpisow
        ? `Liczby przepisane z arkusza „Opisy ${r}”, kolumna „${w.kolumnaOpisu}”; pod każdą liczbą – czego dotyczy`
        : `Kolumna ${w.kol} arkusza „Liczby ${r}”: ${dane.lata[r].naglowki[w.id]}`;
      // Pasek w rankingu: do dolnej liczby pełny, do górnej (przedział) jaśniejszy; szerokość względem największej górnej liczby
      const slupek = (v, max, kolor) => {
        const g = max > 0 ? gora(v) / max : 0, d = gora(v) > 0 ? dol(v) / gora(v) * 100 : 100;
        return `<span class="pt-slupki" style="width:max(2px, calc((100% - 132px) * ${g}))"><span class="pt-slupek" style="width:${d}%;background:${kolor}"></span>${
          d < 100 ? `<span class="pt-slupek pt-slupek-zakres" style="background:${kolor}"></span>` : ''}</span>`;
      };
      const mini = (v, max, kolor) => {
        if (!(max > 0)) return '';
        const d = dol(v) / max * 100, g = gora(v) / max * 100;
        return `<span class="pt-mini"><span style="width:${d}%;background:${kolor}"></span>${g > d ? `<span class="pt-mini-zakres" style="width:${g - d}%;background:${kolor}"></span>` : ''}</span>`;
      };
      // Dymek jednej liczby
      const opisLiczby = (p, w, wp, dopisek = '') => `<b>${esc(wartosc(wp.v, w, wp))}</b> <span class="pt-d-szary">(${esc(skad(p, w))})</span>${
        Array.isArray(wp.v) ? '<br><span class="pt-d-szary">Przedział: źródła podają różne liczby</span>' : ''}${wp.z ? `<br>${esc(wp.z)}` : ''}<br>
        <span class="pt-d-linia" style="background:${KOLORY[p.strona]}"></span>${esc(p.nazwa)} · ${esc(w.nazwa)}${dopisek}`;
      // Komórka tabeli: wszystkie liczby państwa dla wskaźnika, pod każdą – zakres drobnym drukiem
      const komorka = (p, w, l, max, dopisek = '') => l.map(wp => `<span class="pt-wpis"${dymek(opisLiczby(p, w, wp, dopisek))}><span class="pt-liczba">${esc(wartosc(wp.v, w, wp))}</span>${
        wp.z ? `<small class="pt-uwaga">${esc(wp.z)}</small>` : ''}</span>`).join('') + (w.porownywalny && l.length === 1 ? mini(l[0].v, max, KOLORY[p.strona]) : '');

      // Państwa wybrane do porównania w danym roku (zapamiętane, a gdy ich brak – największe PKB z każdej strony)
      function wybraneRoku(R) {
        const w = stan.wybrane.filter(n => R.panstwa.some(p => p.nazwa === n)).slice(-MAKS_PANSTW);
        if (w.length >= Math.min(2, stan.wybrane.length || 2)) return w;
        const wg = [...R.panstwa].sort((a, b) => (srodek(b.liczby.pkb) ?? -1) - (srodek(a.liczby.pkb) ?? -1));
        for (const s of KOLEJNOSC_STRON) { const p = wg.find(x => x.strona === s && !w.includes(x.nazwa)); if (p && w.length < 3) w.push(p.nazwa); }
        for (const p of wg) if (w.length < 3 && !w.includes(p.nazwa)) w.push(p.nazwa);
        return w;
      }

      // ----- Ranking: jeden wskaźnik, wszystkie państwa roku -----
      function ranking() {
        const R = dane.lata[rokOkna], w = wskaznikWidoku('ranking');
        const z = R.panstwa.map(p => ({ p, wp: jedna(p, w) })).filter(x => x.wp).sort((a, b) => srodek(b.wp.v) - srodek(a.wp.v));
        const brak = R.panstwa.filter(p => !jedna(p, w));
        const max = Math.max(0, ...z.map(x => gora(x.wp.v)));
        let html = `<div class="pt-filtry">${wyborWskaznika('ranking')}${legenda(new Set(z.map(x => x.p.strona)))}</div>
          <div class="pt-naglowek"><b>${esc(w.nazwa)}</b> <span>${esc(w.opisJednostki)} · ${rokOkna} r.</span></div>
          <p class="pt-zakres">${esc(zakresWskaznika(w, rokOkna))}</p>`;
        if (!z.length) return html + `<p class="pt-pusto">Brak liczb dla tego wskaźnika w ${rokOkna} r.</p>`;
        if (w.sumowalny) html += sumaStron(R, z, w);
        html += '<div class="pt-ranking">' + z.map(({ p, wp }, i) => {
          const opis = opisLiczby(p, w, wp, ` · ${esc(dane.strony[p.strona])} · ${i + 1}. miejsce z ${z.length}
            ${p.opisy.rola ? `<br><span class="pt-d-szary">${esc(skroc(p.opisy.rola, 220))}</span>` : ''}
            <br><span class="pt-d-szary">Kliknij: porównaj z innymi państwami</span>`);
          return `<div class="pt-wiersz" tabindex="0" role="button" data-akcja="porownaj" data-panstwo="${esc(p.nazwa)}"${dymek(opis)}>
              <span class="pt-kraj">${flaga(p)}<span>${esc(p.nazwa)}${wp.z ? `<small class="pt-uwaga">${esc(wp.z)}</small>` : ''}</span></span>
              <span class="pt-tor">${slupek(wp.v, max, KOLORY[p.strona])}<span class="pt-wartosc">${esc(wartosc(wp.v, w, wp))}</span></span>
            </div>`;
        }).join('') + '</div>';
        if (brak.length) html += `<p class="pt-brak">Brak danych: ${brak.map(p => esc(p.nazwa)).join(', ')}.</p>`;
        return html + `<p class="pt-podpowiedz">${z.some(x => Array.isArray(x.wp.v)) ? '„Od–do” i jaśniejsza część paska: źródła podają różne liczby (kolejność według środka przedziału). ' : ''}Kliknij państwo, aby zestawić je z innymi w widoku „Państwa obok siebie”.</p>`;
      }
      // Suma według stron (tylko wskaźniki o tej samej definicji we wszystkich państwach): jeden pasek podzielony na strony.
      // Przedziały sumują się osobno dolnymi i górnymi liczbami.
      function sumaStron(R, z, w) {
        const sumy = KOLEJNOSC_STRON.map(s => ({ s, lista: z.filter(x => x.p.strona === s) })).filter(x => x.lista.length).map(x => {
          const d = x.lista.reduce((a, y) => a + dol(y.wp.v), 0), g = x.lista.reduce((a, y) => a + gora(y.wp.v), 0);
          return { ...x, v: d === g ? d : [d, g] };
        });
        const razem = sumy.reduce((a, x) => a + srodek(x.v), 0);
        if (sumy.length < 2 || !(razem > 0)) return '';
        return `<div class="pt-suma">
            <div class="pt-suma-tytul">Suma według stron <span>– tylko państwa z danymi (${z.length} z ${R.panstwa.length})</span></div>
            <div class="pt-segmenty">${sumy.map(x => {
              const u = srodek(x.v) / razem * 100;
              const opis = `<b>${esc(wartosc(x.v, w))}</b> <span class="pt-d-szary">· ${fmt(u)}% sumy${Array.isArray(x.v) ? ' (środek przedziału)' : ''}</span><br>
                <span class="pt-d-linia" style="background:${KOLORY[x.s]}"></span>${esc(dane.strony[x.s])}: ${x.lista.map(y => esc(y.p.nazwa)).join(', ')}`;
              return `<span class="pt-segment" tabindex="0" style="flex:${srodek(x.v)} 1 0;background:${KOLORY[x.s]}"${dymek(opis)}
                aria-label="${esc(dane.strony[x.s])}: ${esc(wartosc(x.v, w))}, ${Math.round(u)}%">${u >= 12 ? `${Math.round(u)}%` : ''}</span>`;
            }).join('')}</div>
            <div class="pt-legenda pt-legenda-sumy">${sumy.map(x => `<span>${kolko(x.s)}${esc(dane.strony[x.s])} <b>${esc(wartosc(x.v, w))}</b> <small>(${odmiana(x.lista.length, 'państwo', 'państwa', 'państw')})</small></span>`).join('')}</div>
          </div>`;
      }

      // ----- Państwa obok siebie: do 4 państw, liczby z arkusza i z opisów, rola w wojnie -----
      function panstwa() {
        const R = dane.lata[rokOkna];
        const wyb = wybraneRoku(R);
        const lista = wyb.map(n => R.panstwa.find(p => p.nazwa === n));
        const chipy = KOLEJNOSC_STRON.flatMap(s => R.panstwa.filter(p => p.strona === s)).map(p => {
          const a = wyb.includes(p.nazwa);
          return `<button type="button" class="btn pt-chip${a ? ' aktywny' : ''}" data-akcja="wybierz" data-panstwo="${esc(p.nazwa)}" aria-pressed="${a}">${kolko(p.strona)}${flaga(p)}${esc(p.nazwa)}</button>`;
        }).join('');
        const kol = lista.length + 1;
        // Wiersze: wskaźniki z arkusza zawsze, z opisów – tylko gdy któreś z wybranych państw ma liczbę
        const wiersz = w => {
          const l = lista.map(p => wpisy(p, w));
          if (w.zOpisow && !l.some(x => x.length)) return '';
          const jedne = lista.map(p => jedna(p, w));
          const max = Math.max(0, ...jedne.filter(Boolean).map(wp => gora(wp.v)));
          const naj = jedne.filter(Boolean).length > 1 ? Math.max(...jedne.filter(Boolean).map(wp => srodek(wp.v))) : null;
          const tytul = `<b>${esc(w.nazwa)}</b><br><span class="pt-d-szary">${esc(zakresWskaznika(w, rokOkna))}</span>`;
          return `<tr><th${dymek(tytul)} tabindex="0">${esc(w.nazwa)}<small>${esc(w.opisJednostki)}</small></th>${
            lista.map((p, i) => !l[i].length ? '<td class="pt-puste">—</td>'
              : `<td${naj != null && jedne[i] && srodek(jedne[i].v) === naj ? ' class="pt-max"' : ''}>${komorka(p, w, l[i], max)}</td>`).join('')}</tr>`;
        };
        const liczby = grupy().map(g => {
          const wiersze = dane.wskazniki.filter(w => w.grupa === g).map(wiersz).join('');
          return wiersze ? `<tr class="pt-grupa"><th colspan="${kol}">${esc(g)}</th></tr>${wiersze}` : '';
        }).join('');
        const rola = dane.opisy.find(o => o.id === 'rola');
        const tekstOpisu = (p, o) => brakDanych(p.opisy[o.id]) ? '<td class="pt-puste">brak danych</td>' : `<td>${esc(p.opisy[o.id])}</td>`;
        const opisy = (rola ? `<tr class="pt-grupa"><th colspan="${kol}">${esc(rola.nazwa)}</th></tr><tr class="pt-opis"><th>${esc(rola.nazwa)}<small>przebieg roku – tekst</small></th>${lista.map(p => tekstOpisu(p, rola)).join('')}</tr>` : '') +
          `<tr class="pt-grupa"><th colspan="${kol}"><button type="button" class="btn pt-przelacz" data-akcja="opisy" aria-expanded="${opisyOtwarte}">${opisyOtwarte ? '▾ Ukryj' : '▸ Pokaż'} opisy z arkusza „Opisy ${rokOkna}” (tekst, z którego są liczby wyżej)</button></th></tr>` +
          (opisyOtwarte ? dane.opisy.filter(o => o.id !== 'rola').map(o => `<tr class="pt-opis pt-opis-zrodlowy"><th>${esc(o.nazwa)}</th>${lista.map(p => tekstOpisu(p, o)).join('')}</tr>`).join('') : '');
        return `<div class="pt-filtry pt-chipy"><span class="pt-filtr-etykieta">Państwa do porównania (do ${MAKS_PANSTW}; kliknij, aby dodać albo usunąć)</span>${chipy}</div>
          <div class="pt-tabela-ramka"><table class="pt-tabela pt-obok">
            <thead><tr><th>${rokOkna} r.</th>${lista.map(p => `<th>${flaga(p)}<span>${esc(p.nazwa)}</span><small>${kolko(p.strona)}${esc(dane.strony[p.strona])}</small></th>`).join('')}</tr></thead>
            <tbody>${liczby}${opisy}</tbody>
          </table></div>
          <p class="pt-podpowiedz">Pod liczbą drobnym drukiem – czego dotyczy (bitwa, data, źródło). „Od–do” = źródła podają różne liczby; jaśniejsza część paska sięga górnej liczby.
            Pogrubiona liczba = największa wśród wybranych państw; paski tylko tam, gdzie liczby mają tę samą definicję. Zakres kolumny – po najechaniu na nazwę wskaźnika.</p>`;
      }

      // ----- Zmiany w latach: jeden wskaźnik, wszystkie lata -----
      function zmiany() {
        const w = wskaznikWidoku('lata'), L = lata();
        const wiersze = new Map();
        for (const r of L) for (const p of dane.lata[r].panstwa) {
          const x = wiersze.get(p.nazwa) ?? { nazwa: p.nazwa, flaga: p.flaga, lata: {} };
          x.lata[r] = p;
          wiersze.set(p.nazwa, x);
        }
        const najw = x => Math.max(-Infinity, ...L.flatMap(r => x.lata[r] ? wpisy(x.lata[r], w).map(wp => srodek(wp.v)) : []));
        const z = [...wiersze.values()].filter(x => najw(x) > -Infinity).sort((a, b) => najw(b) - najw(a));
        const bez = [...wiersze.values()].filter(x => najw(x) === -Infinity);
        const max = Math.max(0, ...z.flatMap(x => L.map(r => x.lata[r] && jedna(x.lata[r], w)).filter(Boolean).map(wp => gora(wp.v))));
        const strony = new Set(z.flatMap(x => L.map(r => x.lata[r]).filter(p => p && wpisy(p, w).length).map(p => p.strona)));
        const html = `<div class="pt-filtry">${wyborWskaznika('lata')}${legenda(strony)}</div>
          <div class="pt-naglowek"><b>${esc(w.nazwa)}</b> <span>${esc(w.opisJednostki)} · ${L[0]}–${L.at(-1)}</span></div>`;
        if (!z.length) return html + '<p class="pt-pusto">Brak liczb dla tego wskaźnika w żadnym roku.</p>';
        return html + `<div class="pt-tabela-ramka"><table class="pt-tabela pt-w-latach">
            <thead><tr><th>Państwo</th>${L.map(r => `<th tabindex="0"${dymek(`<b>${r}</b><br><span class="pt-d-szary">${esc(zakresWskaznika(w, r))}</span>`)}>${r}</th>`).join('')}</tr></thead>
            <tbody>${z.map(x => `<tr><th><span class="pt-kraj">${flaga(x)}<span>${esc(x.nazwa)}</span></span></th>${L.map(r => {
              const p = x.lata[r];
              if (!p) return '<td class="pt-poza" title="Państwa nie ma w zestawieniu tego roku">·</td>';
              const l = wpisy(p, w);
              if (!l.length) return '<td class="pt-puste">—</td>';
              return `<td>${komorka(p, w, l, max, ` · ${r} · ${esc(dane.strony[p.strona])}`)}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
          </table></div>
          ${bez.length ? `<p class="pt-brak">Bez danych w żadnym roku: ${bez.map(x => esc(x.nazwa)).join(', ')}.</p>` : ''}
          <p class="pt-podpowiedz">— brak liczby · „·” państwa nie ma w zestawieniu tego roku.${w.porownywalny ? ' Kolor paska = strona w danym roku; paski w skali całej tabeli.' : ' Liczby dotyczą różnych bitew i dat (drobny druk), więc bez pasków.'}
            ${w.zOpisow ? '' : 'Kolumna w kolejnych latach nie zawsze obejmuje to samo:'}</p>
          ${w.zOpisow ? '' : `<ul class="pt-zakresy">${L.map(r => `<li><b>${r}:</b> ${esc(dane.lata[r].naglowki[w.id])}</li>`).join('')}</ul>`}`;
      }

      // ----- Źródła i braki roku -----
      function zrodla() {
        const R = dane.lata[rokOkna];
        return `<div class="pt-tabela-ramka"><table class="pt-tabela pt-zrodla">
            <thead><tr><th>Temat</th><th>Zastrzeżenie lub brak (${rokOkna} r.)</th><th>Źródło</th></tr></thead>
            <tbody>${R.zrodla.map(z => `<tr><th>${esc(z.temat)}</th><td>${esc(z.uwaga)}</td><td>${esc(z.zrodlo)}</td></tr>`).join('')}</tbody>
          </table></div>`;
      }

      function rysuj() {
        tlo.querySelectorAll('[data-akcja="rok"]').forEach(b => {
          const a = +b.dataset.rok === rokOkna;
          b.classList.toggle('aktywny', a);
          b.setAttribute('aria-selected', String(a));
        });
        tlo.querySelector('.pt-lata').classList.toggle('pt-nieczynne', stan.widok === 'lata');   // ten widok obejmuje wszystkie lata
        tlo.querySelectorAll('[data-akcja="widok"]').forEach(b => {
          const a = b.dataset.widok === stan.widok;
          b.classList.toggle('aktywny', a);
          b.setAttribute('aria-selected', String(a));
        });
        dymki.clear();
        dymekEl.hidden = true;
        tresc.innerHTML = ({ ranking, panstwa, lata: zmiany, zrodla }[stan.widok] ?? ranking)();
      }

      // ----- dymki: najechanie myszą i fokus z klawiatury -----
      function pokazDymek(cel, x, y) {
        const html = dymki.get(cel.dataset.dymek);
        if (!html) { dymekEl.hidden = true; return; }
        dymekEl.innerHTML = html;
        dymekEl.hidden = false;
        const r = dymekEl.getBoundingClientRect();
        let lewo = x + 14, gora = y + 16;
        if (lewo + r.width > innerWidth - 8) lewo = x - r.width - 14;
        if (gora + r.height > innerHeight - 8) gora = y - r.height - 12;
        dymekEl.style.left = `${Math.max(8, lewo)}px`;
        dymekEl.style.top = `${Math.max(8, gora)}px`;
      }
      tlo.addEventListener('pointermove', e => {
        const c = e.target.closest?.('[data-dymek]');
        if (c && e.pointerType !== 'touch') pokazDymek(c, e.clientX, e.clientY); else dymekEl.hidden = true;
      });
      tlo.addEventListener('pointerleave', () => { dymekEl.hidden = true; });
      tlo.addEventListener('focusin', e => {
        const c = e.target.closest?.('[data-dymek]');
        if (c && c.matches(':focus-visible')) { const r = c.getBoundingClientRect(); pokazDymek(c, r.left + 24, r.bottom - 8); } else dymekEl.hidden = true;
      });
      okno.addEventListener('scroll', () => { dymekEl.hidden = true; }, true);

      // ----- akcje -----
      function porownaj(nazwa) {
        const wyb = wybraneRoku(dane.lata[rokOkna]);
        stan.wybrane = wyb.includes(nazwa) ? wyb : [...wyb, nazwa].slice(-MAKS_PANSTW);
        stan.widok = 'panstwa';
        zapisz();
        rysuj();
        okno.scrollTop = 0;
      }
      tlo.addEventListener('click', e => {
        if (e.target === tlo) { zamknij(); return; }
        const cel = e.target.closest('[data-akcja]');
        const akcja = cel?.dataset.akcja;
        if (akcja === 'zamknij') zamknij();
        else if (akcja === 'rok') { rokOkna = +cel.dataset.rok; rysuj(); }
        else if (akcja === 'widok') { stan.widok = cel.dataset.widok; zapisz(); rysuj(); }
        else if (akcja === 'porownaj') porownaj(cel.dataset.panstwo);
        else if (akcja === 'opisy') {
          opisyOtwarte = !opisyOtwarte;
          const gdzie = okno.scrollTop;
          rysuj();
          okno.scrollTop = gdzie;
          tlo.querySelector('[data-akcja="opisy"]')?.focus();
        }
        else if (akcja === 'wybierz') {
          const n = cel.dataset.panstwo, wyb = wybraneRoku(dane.lata[rokOkna]);
          stan.wybrane = wyb.includes(n) ? wyb.filter(x => x !== n) : [...wyb, n].slice(-MAKS_PANSTW);
          zapisz();
          rysuj();
        }
      });
      tlo.addEventListener('change', e => {
        if (e.target.matches('[data-akcja="wskaznik"]')) { stan.wskaznik = e.target.value; zapisz(); rysuj(); tlo.querySelector('[data-akcja="wskaznik"]')?.focus(); }
      });
      const klawisz = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zamknij(); return; }
        const cel = e.target.closest?.('#okno-potencjalu [data-akcja="porownaj"]');
        if (cel && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); porownaj(cel.dataset.panstwo); }
      };
      document.addEventListener('keydown', klawisz, true);
      function zamknij() {
        document.removeEventListener('keydown', klawisz, true);
        tlo.remove();
        przycisk.focus();
      }
      rysuj();
      tlo.querySelector('[data-akcja="zamknij"]').focus();
    }
  }

  window.MojaMapaPotencjal = { start };
})();
