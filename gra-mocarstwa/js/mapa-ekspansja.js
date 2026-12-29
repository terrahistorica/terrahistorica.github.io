// ============================================================================
//  MOCARSTWA – ekspansja na mapie: sektory i akweny (przycisk „Ekspansja” pod mapą); bez niego widać tylko własne placówki
//  Zasady: js/ekspansja.js. Okno: js/okno-ekspansji.js. Kolejne części dopisują rysowanie do GM.warstwyEkspansji.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa, GM = global.GraMapa, E = M.ZASADY.ekspansja;
  GM.warstwyEkspansji = [];   // funkcje (stan, ja, T) rysujące w trybie ekspansji; T = { grupa, esc, kolor, znacznik, mapa }
  const PUSTY = '#9fb3c8';
  function sektor(stan, ja, id, T, tryb) {
    const S = M.SEKTORY[id], l = M.placowkiSektora(stan, id), lid = l[0], moj = M.poziomPlacowki(stan, ja, id); if (!S.p || (!tryb && !moj)) return;
    const z = M.znakSektora(id), kol = lid ? T.kolor(stan.narody[lid.n].kolor) : PUSTY, px = tryb ? 26 : 22, spor = M.incydenty(stan).some(x => x.s === id), trwa = M.trwaEkspansja(stan, ja).some(w => w.s === id);
    const m = L.marker(S.p, { icon: L.divIcon({ className: 'eks-znak' + (lid ? '' : ' wolny') + (moj ? ' moj' : '') + (spor ? ' sporny' : '') + (trwa ? ' trwa' : ''), iconSize: [px + 8, px + 8], html: `<span style="--k:${kol}">${GM.symbol(z[0], lid ? '#ffffff' : '#dfe8f2', px - 6)}</span>${lid ? `<b>${lid.poz}</b>` : ''}` }), keyboard: false, bubblingMouseEvents: false, zIndexOffset: 420 }).addTo(T.grupa);
    m.bindTooltip(`<b>${T.esc(S.nazwa)}</b><br>${lid ? T.esc(stan.narody[lid.n].nazwa) + (lid.n === ja ? ' (ty)' : '') : 'wolne miejsce'}`, { className: 'podpowiedz', direction: 'top', offset: [0, -px / 2 - 4] });
    m.on('click', () => GM.naPrzycisk('eks', id));
  }
  GM.warstwyEkspansji.push((stan, ja, T) => {   // napis nad Antarktydą z siłą traktatu
    if (!M.jestAntarktyda || !M.jestAntarktyda(stan)) return; const sila = M.silaTraktatu(stan);
    L.marker([-73.5, 75], { icon: L.divIcon({ className: 'eks-akwen eks-lad', iconSize: [0, 0], html: `<span>Antarktyda<small>${sila ? `traktat ${M.liczba(sila, 0)}%` : 'bez traktatu'}</small></span>` }), keyboard: false, bubblingMouseEvents: false, zIndexOffset: 380 }).addTo(T.grupa).on('click', () => GM.naPrzycisk('eksObszar', 'antarktyda'));
  });
  GM.rysujEkspansje = function (stan, ja, T) {
    if (!stan.eks || !ja || !M.mocarstwo(stan, ja)) return;
    if (T.tryb) {
      for (const [a, A] of Object.entries(M.AKWENY)) {
        const k = M.kontrolaAkwenu(stan, a), kol = k ? T.kolor(stan.narody[k].kolor) : PUSTY;
        for (const id of M.sektory(stan, 'wyspy')) { const S = M.SEKTORY[id]; if (S.akw === a && Math.abs(S.p[1] - A.s[1]) < 180) L.polyline([A.s, S.p], { color: kol, weight: k ? 2 : 1.2, opacity: k ? 0.75 : 0.4, dashArray: k ? null : '3 6', interactive: false }).addTo(T.grupa); }
        L.marker(A.np || A.s, { icon: L.divIcon({ className: 'eks-akwen' + (k === ja ? ' moj' : ''), iconSize: [0, 0], html: `<span><i style="background:${kol}"></i>${T.esc(A.nazwa)}<small>${k ? T.esc(stan.narody[k].nazwa) : 'bez gospodarza'}${M.piraci && M.piraci(stan, a) ? ' · 🏴‍☠️ piraci' : ''}</small></span>` }), keyboard: false, bubblingMouseEvents: false, zIndexOffset: 380 }).addTo(T.grupa).on('click', () => GM.naPrzycisk('eksObszar', 'wyspy'));
      }
      for (const f of GM.warstwyEkspansji) f(stan, ja, T);
    }
    if (T.tryb || M.wrogowie(stan, ja).length) for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje && M.mocarstwo(stan, n)) for (const b of M.bazyEkspansji(stan, n)) {   // zasięg baz wojskowych
      const moja = n === ja, kol = T.kolor(stan.narody[n].kolor); L.circle(M.SEKTORY[b.id].p, { radius: b.km * 1000, color: moja ? '#ffdb83' : kol, weight: moja ? 2 : 1.3, opacity: moja ? 0.9 : 0.6, fillColor: kol, fillOpacity: moja ? 0.08 : 0.04, dashArray: '6 6', interactive: false }).addTo(T.grupa);
    }
    for (const id of M.sektory(stan)) sektor(stan, ja, id, T, T.tryb);
  };
})(window);
