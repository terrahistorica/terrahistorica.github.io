// ============================================================================
//  Siedem pieczęci – rodzaje ostatniej pieczęci (final.typ w pliku poszukiwania)
//    litery: litery ukryte w rozdziałach teczek, jedna fałszywa     orbity: imiona, liczby i kolejność wierszy     (linie są w pieczecie.js)
//  Rodzaj: { rysuj(c), trop(p, s) → { tekst, pytanie, znaki }, wynik(p) }
//    c = { p, s, st: element, zapisz, rysuj, koniec, rady, haslo, podepnij, blad(klucz) → true gdy nowy, gdzie, esc, RZYM }   stan rodzaju: s.fin
// ============================================================================
(function () {
  'use strict';
  const S = PIECZECIE, { lak, RZYM } = RYSUNKI, par = t => t.map(x => `<p>${x}</p>`).join('');
  const lista = (p, f) => `<article class="papier list"><p class="list-nr">Pieczęć VII</p><h2>${f.tytul}</h2>${par(p)}</article>`;
  const fokus = (c, sel) => { const x = c.st.querySelector(sel); if (x) x.focus({ preventScroll: true }); };
  const FINALY = window.FINALY = {};

  // ── litery ukryte w teczkach ──────────────────────────────────────────────
  FINALY.litery = {
    trop(p, s) {
      const f = p.final, lit = s.fin.lit || {};
      return { tekst: [...f.tekst, ...f.meldunki.map(m => `Meldunek ${RZYM[m.nr]}, ${p.pieczecie[m.nr].skarb.nazwa}${lit[m.nr] ? ` (masz: ${lit[m.nr]})` : ''}. ${m.tekst}`)], pytanie: s.fin.ok ? f.pytanie : '', znaki: { litery: f.meldunki.map(m => ({ teczka: m.teczka, krok: m.krok, slowo: m.slowo, litera: m.litera })), falsz: f.falsz } };
    },
    rysuj(c) {
      const { p, s, st } = c, f = p.final, z = s.fin; z.lit = z.lit || {}; z.uk = z.uk || [];
      const ile = Object.keys(z.lit).length, w5 = `<p class="slowo-got" aria-label="Słowo: ${f.slowo}">${f.slowo.split('').map(l => `<b>${l}</b>`).join('')}</p>`, kompl = ile === 6, uk = z.uk, pelne = uk.length === f.slowo.length;
      const plytka = m => `<button type="button" class="plytka" data-l="${m.nr}" ${uk.includes(m.nr) ? 'disabled' : ''} aria-label="Litera ${m.litera}, meldunek ${RZYM[m.nr]}">${m.litera}<small>${RZYM[m.nr]}</small></button>`;
      st.innerHTML = `<div class="stol">${lista(f.tekst, f)}<div class="bok th-karta">${z.ok ? w5 + c.haslo(f) : `<section class="krok"><h2>${kompl ? 'Ułóż pięć prawdziwych liter' : 'Zbierz sześć liter'}</h2><p role="status" id="stan">${kompl ? 'Kliknij litery w dobrej kolejności. Litera zdrajcy ma zostać poza rzędem.' : `Masz ${ile} z 6. Powiększone litery widać tylko w karcie otwartej stąd, w krótkiej teczce, nie w pełnym opracowaniu.`}</p>
        ${kompl ? `<div class="rzad-liter">${f.slowo.split('').map((_, i) => { const m = f.meldunki[uk[i]]; return `<button type="button" class="miejsce" data-m="${i}" ${m ? '' : 'disabled'} aria-label="${m ? `Miejsce ${i + 1}: ${m.litera}. Zdejmij` : `Miejsce ${i + 1}: puste`}">${m ? m.litera : ''}</button>`; }).join('')}</div><div class="zapas">${f.meldunki.map(plytka).join('')}</div><button type="button" class="th-przycisk" id="zlam" ${pelne ? '' : 'disabled'}>Sprawdź słowo</button><p class="odp" id="wer" role="status"></p>` : `<a class="th-przycisk" href="${TH.korzen}archiwum/index.html?zakladka=teczki&trop=1" data-idz>Otwórz Archiwum</a>`}</section>`}${c.rady(f)}</div></div>
        <ol class="meldunki">${f.meldunki.map(m => `<li class="papier"><h3>Meldunek ${RZYM[m.nr]}, ${p.pieczecie[m.nr].skarb.nazwa}</h3><p>${m.tekst}</p>${z.lit[m.nr] ? `<b class="mam">${m.litera}</b>` : `<form data-f="${m.nr}" autocomplete="off"><label for="l${m.nr}">Powiększona litera</label><input id="l${m.nr}" type="text" maxlength="1" spellcheck="false" autocapitalize="characters"><button class="th-przycisk">Wpisz</button><p class="odp" role="status"></p></form>`}</li>`).join('')}</ol>`;
      st.querySelectorAll('[data-f]').forEach(x => { x.onsubmit = e => {
        e.preventDefault(); const nr = +x.dataset.f, m = f.meldunki[nr], w = x.querySelector('input'), v = w.value.trim().toUpperCase(), o = x.querySelector('.odp'); if (!v) { o.textContent = 'Wpisz literę.'; return; }
        if (S.prosto(v) === S.prosto(m.litera)) { z.lit[nr] = m.litera; c.zapisz(); c.rysuj(); const n = f.meldunki.find(y => !z.lit[y.nr]); if (n) fokus(c, '#l' + n.nr); else { const h = c.st.querySelector('.plytka'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center' }); } return; }
        o.className = 'odp zl'; o.textContent = c.blad(`litera ${nr} ${S.prosto(v)}`) ? 'W tym rozdziale powiększona jest inna litera.' : 'Ta litera już była.'; w.select();
      }; });
      st.querySelectorAll('[data-l]').forEach(x => { x.onclick = () => { if (uk.length >= f.slowo.length) return; uk.push(+x.dataset.l); c.zapisz(); c.rysuj(); fokus(c, uk.length === f.slowo.length ? '#zlam' : '.plytka:not(:disabled)'); }; });
      st.querySelectorAll('[data-m]').forEach(x => { x.onclick = () => { uk.splice(+x.dataset.m, 1); c.zapisz(); c.rysuj(); fokus(c, '.plytka:not(:disabled)'); }; });
      const g = st.querySelector('#zlam'); if (g) g.onclick = () => {
        const w = uk.map(i => f.meldunki[i].litera).join(''), o = st.querySelector('#wer'); if (w === f.slowo && !uk.includes(f.klamca)) { z.ok = 1; c.zapisz(); c.rysuj(); fokus(c, '#h'); c.st.querySelector('.slowo-got').scrollIntoView({ block: 'center' }); return; }
        const nowy = c.blad('slowo ' + uk.join('')); o.className = 'odp zl';
        o.textContent = (uk.includes(f.klamca) ? 'Pieczęć trzyma. W rzędzie stoi litera zdrajcy, a poza nim została prawdziwa. Sprzeczność między różnymi źródłami to jeszcze nie kłamstwo.' : 'Zdrajca jest poza rzędem, ale kolejność się nie zgadza. Sprawdź daty rozdziałów.') + (nowy ? '' : ' Ten układ już był.');
      };
      c.podepnij(f);
    },
    wynik(p) {
      const f = p.final; return `<h3>Gdzie były litery</h3><ul class="tab-wyn">${f.meldunki.map(m => `<li><b>${m.litera}</b><span>rozdział ${m.rozdzial}${m.nr === f.klamca ? '. To litera zdrajcy' : ''}</span></li>`).join('')}</ul><p class="uwaga">${f.prawda}</p>`;
    }
  };

  // ── imiona, liczby i kolejność ────────────────────────────────────────────
  FINALY.orbity = {
    trop(p, s) {
      const f = p.final, z = s.fin; if (z.ok) return { tekst: f.tekst2, pytanie: f.pytanie };
      return { tekst: [...f.tekst, ...f.wiersze.map(w => `${p.pieczecie[w.nr].skarb.nazwa}. ${(z.im || {})[w.nr] ? 'Masz imię: ' + w.imie + '.' : w.jak} ${w.ile}`)], pytanie: '' };
    },
    rysuj(c) {
      const { p, s, st } = c, f = p.final, z = s.fin; z.im = z.im || {}; z.lit = z.lit || {}; z.kol = z.kol || [0, 1, 2, 3, 4, 5];
      const wolno = z.kol.every(n => z.lit[n]), litera = n => z.lit[n] ? f.wiersze[n].imie[z.lit[n] - 1] : '';
      const wiersz = (n, i) => { const w = f.wiersze[n], t = p.pieczecie[n].skarb; return `<li class="wiersz th-karta" data-w="${n}"><div class="ruch"><button type="button" data-r="-1" ${i ? '' : 'disabled'} aria-label="${t.nazwa}: wyżej">▲</button><b>${i + 1}</b><button type="button" data-r="1" ${i < 5 ? '' : 'disabled'} aria-label="${t.nazwa}: niżej">▼</button></div><div class="wiersz-t"><h3>${t.nazwa}</h3>
        ${z.im[n] ? `<div class="imie" role="group" aria-label="Litery imienia ${w.imie}">${w.imie.split('').map((l, k) => `<button type="button" data-k="${k + 1}" aria-pressed="${z.lit[n] === k + 1}" aria-label="Litera ${k + 1}: ${l}">${l}</button>`).join('')}</div><p>${w.ile} Kliknij literę o tym numerze.</p>` : `<form autocomplete="off"><label for="i${n}">${w.jak}</label><div><input id="i${n}" type="text" maxlength="40" spellcheck="false" autocapitalize="words"><button class="th-przycisk">Sprawdź</button></div><p class="odp" role="status"></p></form>`}</div><span class="wyb-l" aria-hidden="true">${litera(n)}</span></li>`; };
      st.innerHTML = z.ok ? `<div class="stol">${lista(f.tekst2, f)}<div class="bok th-karta"><p class="slowo-got" aria-label="Słowo: ${f.slowo}">${f.slowo.split('').map(l => `<b>${l}</b>`).join('')}</p>${c.haslo(f)}${c.rady(f)}</div></div>${c.gdzie()}`
        : `<div class="stol">${lista(f.tekst, f)}<div class="bok th-karta"><section class="krok"><h2>Słowo z sześciu wierszy</h2><div class="rzad-liter szesc">${z.kol.map(n => `<span class="miejsce">${litera(n)}</span>`).join('')}</div><p id="stan" role="status">${wolno ? 'Ustaw wiersze od pierwszego startu do ostatniego i sprawdź słowo.' : `Wybrane litery: ${z.kol.filter(n => z.lit[n]).length} z 6.`}</p><button type="button" class="th-przycisk" id="zlam" ${wolno ? '' : 'disabled'}>Sprawdź słowo</button><p class="odp" id="wer" role="status"></p></section>${c.rady(f)}</div></div><ol class="wiersze">${z.kol.map(wiersz).join('')}</ol>${c.gdzie()}`;
      st.querySelectorAll('.wiersz').forEach(x => {
        const n = +x.dataset.w, w = f.wiersze[n], fo = x.querySelector('form');
        x.querySelectorAll('[data-r]').forEach(k => { k.onclick = () => { const i = z.kol.indexOf(n), j = i + +k.dataset.r, r = k.dataset.r; [z.kol[i], z.kol[j]] = [z.kol[j], z.kol[i]]; c.zapisz(); c.rysuj(); const y = c.st.querySelector(`[data-w="${n}"] [data-r="${r}"]`); (y.disabled ? c.st.querySelector(`[data-w="${n}"] [data-r]:not(:disabled)`) : y).focus({ preventScroll: true }); }; });
        x.querySelectorAll('[data-k]').forEach(k => { k.onclick = () => { z.lit[n] = +k.dataset.k; c.zapisz(); c.rysuj(); fokus(c, `[data-w="${n}"] [data-k="${k.dataset.k}"]`); }; });
        if (fo) fo.onsubmit = e => {
          e.preventDefault(); const v = fo.querySelector('input'), o = fo.querySelector('.odp'), r = S.sprawdz(w, v.value); if (!r) { o.textContent = 'Wpisz imię.'; return; }
          if (r === 'tak') { z.im[n] = 1; c.zapisz(); c.rysuj(); fokus(c, `[data-w="${n}"] [data-k]`); return; }
          if (r.blisko) { o.className = 'odp bl'; o.textContent = r.blisko + ' To nie liczy się jako błąd.'; return; }
          o.className = 'odp zl'; o.textContent = c.blad(`imie ${n} ${S.prosto(v.value)}`) ? 'To nie to imię.' : 'To już było.'; v.select();
        };
      });
      const g = st.querySelector('#zlam'); if (g) g.onclick = () => {
        const w = z.kol.map(litera).join(''), o = st.querySelector('#wer'), u = t => t.split('').sort().join('');
        if (w === f.slowo) { z.ok = 1; c.zapisz(); c.rysuj(); fokus(c, '#h'); c.st.querySelector('.slowo-got').scrollIntoView({ block: 'center' }); return; }
        const nowy = c.blad('slowo ' + w), dobre = f.wiersze.filter(x => litera(x.nr) === x.imie[x.poz - 1]).length; o.className = 'odp zl';
        o.textContent = (u(w) === u(f.slowo) ? 'Litery są dobre, ale kolejność startów jest inna.' : `Dobrych liter: ${dobre} z 6. Policz jeszcze raz.`) + (nowy ? '' : ' Ten układ już był.');
      };
      c.podepnij(f);
    },
    wynik(p) {
      const f = p.final; return `<h3>Sześć pierwszych satelitów</h3><ul class="tab-wyn">${f.kolejnosc.map(n => { const w = f.wiersze[n]; return `<li><b>${w.imie[w.poz - 1]}</b><span>${w.odp[0]}, ${w.kiedy}, ${w.czyj}. Litera ${w.poz}.</span></li>`; }).join('')}</ul>`;
    }
  };
})();
