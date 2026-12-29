// ============================================================================
//  Wspólny szkielet minigier: pasek górny, okna, zegar i Kartoteka (postępy w tej przeglądarce)
//    TH.pasek({ tytul, powrot, menu })        TH.okno(html, { klasa, poZamknieciu })
//    const z = TH.zegar(sekundy, co => …)      z.start() z.stop() z.dodaj(s) z.czas()
//    TH.kartoteka.zapisz('czarny-gabinet', 'cezar', { medal: 3, czas: 41, podp: 0 })   medal: 3 złoto, 2 srebro, 1 brąz, 0 bez medalu
// ============================================================================
(function () {
  'use strict';
  const TH = window.TH = {}, KLUCZ = 'th-kartoteka';
  const korzen = document.currentScript.src.replace(/minigry\/wspolne\/minigra\.js.*$/, '');
  TH.korzen = korzen;
  TH.esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
  /** odmiana: TH.ile(5, 'sprawa', 'sprawy', 'spraw') → „5 spraw” */
  TH.ile = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
  TH.mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  TH.pamiec = { czytaj(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, pisz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

  TH.pasek = ({ tu = '' } = {}) => {
    const h = document.createElement('header'); h.className = 'th-pasek';
    const ik = d => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;   // pasek jest taki sam jak w index.html strony głównej
    h.innerHTML = `<a class="th-marka" href="${korzen}index.html" aria-label="Terra Historica – strona główna"><img src="${korzen}wspolne/logo.svg" width="1780" height="320" alt=""></a><nav aria-label="Menu">
      <span class="nieczynne" title="Wkrótce">${ik('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>')}O projekcie</span><i></i>
      <a href="${korzen}minigry/kartoteka/index.html"${tu === 'kartoteka' ? ' aria-current="page"' : ''}>${ik('<path d="M3 7h18v13H3z"/><path d="M5 7V4h6l1.500 3"/><path d="M9.500 13.500h5"/>')}Kartoteka</a><i></i>
      <span class="nieczynne" title="Inne języki – wkrótce">${ik('<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>')}PL ${ik('<path d="m6 9 6 6 6-6"/>').replace('ikona', 'ikona strzalka')}</span></nav>`;
    document.body.prepend(h);
  };
  TH.okno = (html, { klasa = '', poZamknieciu } = {}) => {
    const d = document.createElement('dialog'); d.className = 'th-okno ' + klasa;
    d.innerHTML = `<button type="button" class="th-zamknij" aria-label="Zamknij">×</button><div class="th-okno-tresc">${html}</div>`;
    document.body.append(d); d.showModal();
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.th-zamknij, [data-zamknij]')) d.close(); });
    d.addEventListener('close', () => { d.remove(); poZamknieciu && poZamknieciu(); });
    return d;
  };
  /** Zegar stoi, gdy karta przeglądarki jest schowana. */
  TH.zegar = (poczatek, co) => {
    let suma = poczatek || 0, od = null, t = null;
    const czas = () => suma + (od === null ? 0 : (performance.now() - od) / 1000);
    const z = {
      czas, start() { if (od !== null) return; od = performance.now(); t = setInterval(() => co(czas()), 250); co(czas()); },
      stop() { suma = czas(); od = null; clearInterval(t); }, dodaj(s) { suma += s; co(czas()); }
    };
    let schowany = false;
    const vis = () => { if (document.hidden) { schowany = od !== null; z.stop(); } else if (schowany) { schowany = false; z.start(); } };
    document.addEventListener('visibilitychange', vis);
    z.koniec = () => { z.stop(); document.removeEventListener('visibilitychange', vis); };
    return z;
  };
  TH.MEDALE = ['bez medalu', 'brąz', 'srebro', 'złoto'];

  // ── Kartoteka ────────────────────────────────────────────────────────────
  // Stopień zależy od punktów (medal 3/2/1, bez medalu 0) i od liczby różnych działów, z których pochodzą sprawy.
  const STOPNIE = [['Kancelista', 0, 0], ['Kurier', 3, 1], ['Szyfrant', 15, 1], ['Analityk', 35, 1], ['Attaché', 70, 2], ['Radca', 120, 4], ['Szef sztabu', 200, 6]];
  const czytaj = () => { const k = TH.pamiec.czytaj(KLUCZ, null); return k && typeof k === 'object' && k.gry && typeof k.gry === 'object' ? k : { wersja: 1, gry: {} }; };
  const lepszy = (a, b) => !b || a.medal > b.medal || (a.medal === b.medal && a.czas < b.czas) ? a : b;
  const flagi = (...l) => { const f = {}; for (const x of l) for (const k of ['inna', 'zapas']) if (x && x[k]) f[k] = 1; return f; };   // znaczniki do osiągnięć: raz zdobyte zostają
  const K = TH.kartoteka = {
    STOPNIE, czytaj,
    gra: id => czytaj().gry[id] || {},
    zapisz(gra, id, w) {
      const k = czytaj(), g = k.gry[gra] = k.gry[gra] || {}, stary = g[id];
      g[id] = Object.assign({}, lepszy(w, stary), stary && (stary.poprawa || (stary.medal < w.medal && w.medal > 0)) ? { poprawa: 1 } : {}, stary && w.medal > 0 && (stary.zle === 0 || w.zle === 0) ? { zle: 0 } : {}, flagi(w, stary), { kiedy: (stary && stary.kiedy) || new Date().toISOString().slice(0, 10) });
      return TH.pamiec.pisz(KLUCZ, k);
    },
    stan() {
      const g = czytaj().gry, m = [0, 0, 0, 0]; let spraw = 0, dzialow = 0;
      for (const d of Object.values(g)) { const w = Object.values(d); spraw += w.length; if (w.some(x => x.medal > 0)) dzialow++; for (const x of w) m[x.medal] = (m[x.medal] || 0) + 1; }
      const punkty = m[1] + 2 * m[2] + 3 * m[3]; let i = 0;
      STOPNIE.forEach(([, p, d], n) => { if (punkty >= p && dzialow >= d) i = n; });
      return { medale: m, spraw, dzialow, punkty, stopien: i, nazwa: STOPNIE[i][0], nastepny: STOPNIE[i + 1] || null };
    },
    eksport: () => JSON.stringify(Object.assign(czytaj(), { plik: 'Kartoteka Terra Historica' }), null, 1),
    /** Łączy zapis z pliku z tym, co jest w przeglądarce: zostaje lepszy wynik. */
    wczytaj(tekst) {
      const n = JSON.parse(tekst); if (!n || typeof n.gry !== 'object' || !n.gry) throw new Error('To nie jest plik Kartoteki.');
      const k = czytaj(); let ile = 0;
      for (const [g, w] of Object.entries(n.gry)) for (const [id, x] of Object.entries(w || {})) {
        if (!x || !(x.medal >= 0 && x.medal <= 3) || !(x.czas >= 0)) continue;
        const cz = { medal: Math.floor(x.medal), czas: +x.czas, podp: +x.podp || 0, ...(x.zle >= 0 ? { zle: +x.zle } : {}), ...(x.poprawa ? { poprawa: 1 } : {}), ...flagi(x), kiedy: String(x.kiedy || '').slice(0, 10) };
        k.gry[g] = k.gry[g] || {}; k.gry[g][id] = lepszy(cz, k.gry[g][id]); ile++;
      }
      TH.pamiec.pisz(KLUCZ, k); return ile;
    },
    wyczysc() { TH.pamiec.pisz(KLUCZ, { wersja: 1, gry: {} }); }
  };
})();
