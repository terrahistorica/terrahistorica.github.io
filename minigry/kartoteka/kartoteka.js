// Kartoteka: legitymacja ze stopniem, gablota z medalami i osiągnięciami, lista działów.
// Dane trzyma przeglądarka (minigry/wspolne/minigra.js), rysunki są w wspolne/odznaki.js, osiągnięcia w wspolne/osiagniecia.js.
(function () {
  'use strict';
  const K = TH.kartoteka, { GRUPY, DZIALY } = TH_DZIALY, el = document.getElementById('kartoteka');
  TH.pasek({ tu: 'kartoteka' });
  const data = d => { const [r, m, x] = d.split('-').map(Number); return `${x} ${['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'][m - 1]} ${r}`; };
  // delikatny wzór jak na papierach wartościowych
  const giloszPath = f => { let d = ''; for (let i = 0; i <= 360; i++) { const a = i * Math.PI / 180, r = 60 + 34 * Math.sin(8 * a + f); d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; } return d; };
  const GILOSZ = `<svg class="gilosz" viewBox="-96 -96 192 192" aria-hidden="true">${[0, .5, 1, 1.5, 2, 2.5, 3].map(f => `<path d="${giloszPath(f)}"/>`).join('')}</svg>`;
  const STEMPEL = '<svg class="stempel" viewBox="-60 -60 120 120" aria-hidden="true"><defs><path id="luk" d="M-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0"/></defs><circle r="56"/><circle r="52"/><circle r="31"/><text><textPath href="#luk" startOffset="2%" textLength="250">TERRA HISTORICA · KARTOTEKA ·</textPath></text><text class="th" y="9">TH</text></svg>';
  function rysuj(info = '') {
    const s = K.stan(), n = s.nastepny, gr = n ? Math.min(100, s.punkty / n[1] * 100) : 100, os = TH_OSIAGNIECIA.stan(), zdobyte = os.filter(x => x.jest).length;
    const daty = Object.values(K.czytaj().gry).flatMap(x => Object.values(x)).map(x => x.kiedy).filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).sort();
    const dzial = d => {
      const w = Object.values(K.gra(d.id)), ile = w.length, zl = w.filter(x => x.medal === 3).length, obraz = `<div class="obraz"><img src="../../strona-glowna/ilustracje-hd/karta-${d.id}-520.jpg" width="520" height="400" alt="" loading="lazy"></div>`;
      const kol = `style="--akcent:${d.kolor}; --tlo-karty:${d.tlo}"`;
      if (!d.adres) return `<li class="dzial th-karta brak" ${kol}>${obraz}<h3>${d.nazwa}</h3><p>${d.opis}</p><span class="stan">W przygotowaniu</span></li>`;
      return `<li class="dzial th-karta" ${kol}>${obraz}<h3>${d.nazwa}</h3><p>${d.opis}</p><div class="postep" role="img" aria-label="${ile} z ${d.spraw} spraw"><i style="width:${ile / d.spraw * 100}%"></i></div><span class="stan">${ile} z ${d.spraw} spraw${zl ? `, ${TH.ile(zl, 'złoty medal', 'złote medale', 'złotych medali')}` : ''}</span><a class="th-przycisk" href="../${d.adres}">${d.przycisk}</a></li>`;
    };
    el.innerHTML = `<section class="legitymacja" aria-label="Twój stopień"><div class="okladka">${ODZNAKI.stopien(s.stopien)}<span>Kartoteka</span></div>
        <div class="strona">${GILOSZ}${s.spraw ? STEMPEL : ''}<p class="nad">Stopień</p><h1>${s.nazwa}</h1>
          <dl><div><dt>Ukończone sprawy</dt><dd>${s.spraw}</dd></div><div><dt>Punkty</dt><dd>${s.punkty}</dd></div><div><dt>Działy</dt><dd>${s.dzialow}</dd></div><div><dt>Pierwszy wpis</dt><dd>${daty.length ? data(daty[0]) : 'jeszcze brak'}</dd></div></dl>
          <div class="postep duzy"><i style="width:${gr}%"></i></div><p class="dalej">${n ? `Następny stopień: <b>${n[0]}</b> od ${n[1]} punktów${n[2] > 1 ? ` i spraw z ${n[2]} działów` : ''}.` : 'To najwyższy stopień.'} Złoto daje 3 punkty, srebro 2, brąz 1.</p></div></section>
      <ol class="stopnie th-karta" aria-label="Wszystkie stopnie">${K.STOPNIE.map((x, i) => `<li class="${i < s.stopien ? 'byl' : i === s.stopien ? 'jest' : 'przed'}"${i === s.stopien ? ' aria-current="step"' : ''}>${ODZNAKI.stopien(i)}<b>${x[0]}</b><span>${x[1]} pkt</span></li>`).join('')}</ol>
      <section class="gablota th-karta" aria-labelledby="gab"><header><h2 id="gab">Medale i osiągnięcia</h2><p>${zdobyte} z ${os.length} osiągnięć</p></header>
        <ul class="medale">${[3, 2, 1].map(m => `<li class="${s.medale[m] ? '' : 'pusty'}">${ODZNAKI.medal(m)}<b>${s.medale[m]}</b><span>${['', 'brąz', 'srebro', 'złoto'][m]}</span></li>`).join('')}</ul>
        ${DZIALY.filter(d => os.some(x => x.gra === d.id)).map(d => `<h3 class="os-dzial">${d.nazwa}</h3><ul class="osiagniecia">${os.filter(x => x.gra === d.id).map(x => `<li class="${x.jest ? 'jest' : 'brak'}">${ODZNAKI.osiagniecie(x.znak, x.jest)}<div><h3>${x.nazwa}</h3><p>${x.opis}</p>${x.jest ? '<span class="ile">Zdobyte</span>' : x.potrzeba > 1 ? `<span class="ile">${x.mam} z ${x.potrzeba}</span>` : ''}</div></li>`).join('')}</ul>`).join('')}</section>
      ${GRUPY.map(([g, nz, op]) => `<section class="szafka"><h2>${nz}</h2><p class="op">${op}</p><ul class="dzialy">${DZIALY.filter(d => d.gr === g).map(dzial).join('')}</ul></section>`).join('')}
      <section class="szafka zapis th-karta"><h2>Zapis postępów</h2><p class="op">Postępy są tylko w tej przeglądarce. Plik pozwala przenieść je na inne urządzenie albo zachować na zapas.</p>
      <div class="guziki"><button type="button" class="th-przycisk" id="zapisz">Zapisz do pliku</button><label class="th-przycisk th-przycisk--cichy">Wczytaj z pliku<input type="file" id="wczytaj" accept=".json,application/json" class="ukryte"></label><button type="button" class="th-przycisk th-przycisk--cichy" id="wyczysc">Wyczyść Kartotekę</button></div><p id="info" role="status">${info}</p></section>`;
    el.querySelector('#zapisz').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([K.eksport()], { type: 'application/json' })); a.download = 'kartoteka-terra-historica.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    el.querySelector('#wczytaj').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { rysuj(`Wczytano. Zapisy w pliku: ${K.wczytaj(await f.text())}. Przy powtórzeniach został lepszy wynik.`); } catch { rysuj('Tego pliku nie da się wczytać. Wybierz plik zapisany w Kartotece.'); } };
    el.querySelector('#wyczysc').onclick = () => { const d = TH.okno('<h2>Wyczyścić Kartotekę?</h2><p>Znikną wszystkie medale, osiągnięcia i ukończone sprawy z tej przeglądarki. Tego nie da się cofnąć, chyba że masz zapisany plik.</p><button type="button" class="th-przycisk" id="tak">Wyczyść</button> <button type="button" class="th-przycisk th-przycisk--cichy" data-zamknij>Zostaw</button>'); d.querySelector('#tak').onclick = () => { K.wyczysc(); d.close(); rysuj('Kartoteka jest pusta.'); }; };
  }
  rysuj();
})();
