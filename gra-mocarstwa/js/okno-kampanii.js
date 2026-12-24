// ============================================================================
//  MOCARSTWA – okna trybu kampanii: lista kampanii, wybór miejsca i poziomu, rozdziały z medalami, następny rozdział i powtórka
//  Zasady: js/kampanie.js. Zapis początku rozdziału (do powtórki) trzyma przeglądarka: KOPIA. Medale: WO.medale (js/okno-misji.js).
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, temat, esc, tury, komunikat } = WO.P, R = M.ZASADY.misje, ZNAK = ['', '🥉', '🥈', '🥇'], KOPIA = 'gra-mocarstwa-rozdzial';
  let pamiec = null;   // kopia początku rozdziału, gdy przeglądarka nie ma miejsca na zapis
  const zapiszKopie = s => { pamiec = JSON.stringify(s); try { localStorage.setItem(KOPIA, pamiec); } catch (e) { try { localStorage.removeItem(KOPIA); } catch (x) { /* zostaje kopia w pamięci */ } } };
  const kopia = s => { try { const k = JSON.parse(pamiec || localStorage.getItem(KOPIA) || 'null'); return k && k.kamp && s.kamp && k.kamp.id === s.kamp.id && k.kamp.nr === s.kamp.nr && k.misja.poz === s.misja.poz ? k : null; } catch (e) { return null; } };
  WO.medalKampanii = id => { const x = WO.medale(), K = M.KAMPANIE[id]; return K.rozdzialy.map(r => Math.max(0, ...Object.values(x[r] || {}))); };
  WO.ileKampanii = () => M.KOLEJNOSC_KAMPANII.filter(id => WO.medalKampanii(id).every(Boolean)).length;
  const kropki = l => l.map(x => `<span class="${x ? 'jest' : ''}">${x ? ZNAK[x] : '○'}</span>`).join('');

  // ---- Lista kampanii ----
  WO.kampanie = function (wstecz) {
    const grupa = (t, l) => (l.length ? `<h3 class="sekcja">${t}</h3><div class="karty mi-karty">${l.map(id => { const K = M.KAMPANIE[id]; return `<button class="karta" data-kampania="${id}"><span class="mi-ikona">${K.ikona}</span><h3>${esc(K.nazwa)}</h3><p>${esc(K.opis)}</p><p class="mi-kropki">${kropki(WO.medalKampanii(id))}</p></button>`; }).join('')}</div>` : '');
    const l = M.KOLEJNOSC_KAMPANII;
    const o = okno(`<h2>📖 Kampanie ${temat('kampanie')}</h2>${grupa('Prowadzisz państwo', l.filter(id => !M.KAMPANIE[id].org))}${grupa('Prowadzisz organizację', l.filter(id => M.KAMPANIE[id].org))}
      <div class="stopka"><button id="mi-wstecz">← Wstecz</button></div>`, { zamykalne: false, klasa: 'szerokie' });
    o.querySelectorAll('[data-kampania]').forEach(b => b.onclick = () => WO.wybierzKampanie(b.dataset.kampania, () => WO.kampanie(wstecz)));
    o.querySelector('#mi-wstecz').onclick = wstecz;
  };
  let wyb = { poz: 'sredni', n: '' };
  WO.wybierzKampanie = function (id, wstecz) {
    const K = M.KAMPANIE[id], P = R.poziomy[wyb.poz], med = WO.medale(), pw = M.powtorkiKampanii(wyb.poz); if (!K.kraje.includes(wyb.n)) wyb.n = K.kraje[0];
    const nazwa = k => (K.nazwaMiejsca ? K.nazwaMiejsca(k) : window.SCENARIUSZE[K.scenariusz].narody[k].nazwa);
    const o = okno(`<h2>${K.ikona} ${esc(K.nazwa)}</h2><p class="mi-opis">${esc(K.opis)}</p>
      ${K.kraje.length > 1 ? `<h3 class="sekcja">${esc(K.wybor || 'Państwo')}</h3><div class="panstwa-wybor">${K.kraje.map(n => `<button class="${n === wyb.n ? 'wybrany' : ''}" data-kraj="${n}">${esc(nazwa(n))}</button>`).join('')}</div>${K.opisMiejsca ? `<div class="opis">${esc(K.opisMiejsca(wyb.n))}</div>` : ''}` : ''}
      <h3 class="sekcja">Poziom trudności ${temat('kampanie')}</h3>
      <div class="panstwa-wybor">${Object.entries(R.poziomy).map(([k, X]) => `<button class="${k === wyb.poz ? 'wybrany' : ''}" data-poz="${k}">${esc(X.nazwa)}</button>`).join('')}</div>
      <div class="opis">${esc(P.opis)}; ${pw === null ? 'powtórki rozdziału bez limitu' : pw ? `${pw} ${pw < 5 ? 'powtórki' : 'powtórek'} rozdziału na całą kampanię` : 'porażka kończy kampanię'}</div>
      <h3 class="sekcja">Rozdziały</h3><ol class="mi-rozdzialy">${K.rozdzialy.map(r => { const D = M.MISJE[r], x = (med[r] || {})[wyb.poz] || 0, l = M.limitMisji(D, wyb.poz); return `<li class="${x ? 'jest' : ''}"><b>${esc(D.nazwa)}</b><small>${l} ${tury(l)}</small><span>${x ? ZNAK[x] : '○'}</span></li>`; }).join('')}</ol>
      <div class="stopka"><button id="mi-wstecz">← Wstecz</button><button class="glowny" id="mi-start">Rozpocznij ▶</button></div>`, { zamykalne: false, klasa: 'srednie' });
    o.querySelectorAll('[data-kraj]').forEach(b => b.onclick = () => { wyb.n = b.dataset.kraj; WO.wybierzKampanie(id, wstecz); });
    o.querySelectorAll('[data-poz]').forEach(b => b.onclick = () => { wyb.poz = b.dataset.poz; WO.wybierzKampanie(id, wstecz); });
    o.querySelector('#mi-wstecz').onclick = wstecz;
    o.querySelector('#mi-start').onclick = () => {
      if (K.org) { WO.nowaOrganizacja(id, wyb.n, wyb.poz); return; }
      const s = M.nowaKampania({ kampania: id, n: wyb.n, poz: wyb.poz, ziarno: Date.now() % 1e9 }); zapiszKopie(s); WO.P.rozpocznijMisje(null, s);
    };
  };

  // ---- W trakcie gry: rozdział i powtórki w oknie misji ----
  WO.misjaDodatki.push((s, D) => {
    if (!s.kamp) return ''; const K = M.KAMPANIE[s.kamp.id], z = M.zostaloPowtorek(s), q = D.notatki && D.notatki(s, s.misja.n, s.misja);
    return `${q ? `<details class="sekcja-zwijana" open><summary>${esc(q.t)}</summary><div class="mi-notatki">${q.l.map(x => `<div>${esc(x)}</div>`).join('')}</div></details>` : ''}<div class="mi-rozdzial"><span>${esc(K.nazwa)}: rozdział ${s.kamp.nr} z ${K.rozdzialy.length}</span><span>Powtórki: ${z === Infinity ? 'bez limitu' : z}</span></div>`;
  });
  const nastepny = () => { const s = UI.stan; if (!M.nastepnyRozdzial(s)) return; zapiszKopie(s); WO.P.rozpocznijMisje(null, s); };
  const powtorz = () => { const s = UI.stan, k = kopia(s), n = k && M.powtorzRozdzial(k, s.kamp.powt); if (!n) { komunikat(k ? 'Nie ma już powtórek.' : 'Brak zapisu początku rozdziału.', 'blad', 5000); return; } WO.P.rozpocznijMisje(null, n); };
  { const f = WO.przyciskiKonca; WO.przyciskiKonca = (s, D, m) => {
    if (!s.kamp) return f(s, D, m); const l = [], dalej = M.jestNastepnyRozdzial(s);
    if (dalej) l.push({ id: 'k-rozdzial', t: `Rozdział ${s.kamp.nr + 1} ▶`, glowny: true, f: nastepny });
    if ((!m.wynik.wygrana && M.zostaloPowtorek(s) > 0 || m.wynik.wygrana && m.wynik.medal < 3 && M.zostaloPowtorek(s) > 0) && kopia(s)) l.push({ id: 'k-powtorz', t: `🔁 Powtórz rozdział${M.zostaloPowtorek(s) === Infinity ? '' : ` (${M.zostaloPowtorek(s)})`}`, glowny: !m.wynik.wygrana, f: powtorz });
    l.push({ id: 'k-kampanie', t: '📖 Kampanie', glowny: !l.length, f: () => { WO.P.usunZapis(); UI.ja = null; WO.kampanie(WO.P.menuStart); } });
    return l;
  }; }
  { const f = WO.koniecHtml; WO.koniecHtml = k => {
    const X = f(k), s = UI.stan; if (!k || k.powod !== 'misja' || !s.kamp) return X;
    const K = M.KAMPANIE[s.kamp.id], m = s.misja, ost = s.kamp.nr >= K.rozdzialy.length;
    if (m.wynik.wygrana && ost) { const l = s.kamp.medale.slice(0, ost ? K.rozdzialy.length - 1 : 0).concat(m.wynik.medal); X.tytul = `${K.ikona} ${esc(K.nazwa)}: koniec`; X.droga = `Kampania ukończona · poziom ${R.poziomy[m.poz].nazwa.toLowerCase()}`; X.tekst = `${m.wynik.tekst} ${K.epilog ? K.epilog(s) : ''}`; X.dodatek = `<p class="mi-kropki">${kropki(l)}</p>${X.dodatek || ''}`; }
    else X.droga = `Rozdział ${s.kamp.nr} z ${K.rozdzialy.length}${X.droga ? ' · ' + X.droga : ''}`;
    return X;
  }; }
});
