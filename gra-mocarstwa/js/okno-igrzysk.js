// ============================================================================
//  MOCARSTWA – Wpływy → Igrzyska: zgłoszenia, przygotowania, bojkot, medale. Zasady: js/igrzyska.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, esc, narod, kasa, kropka, temat, tury } = WO.P, F = M.ZASADY.igrzyska, json = WO.pom.json, t = x => `${x} ${tury(x)}`;
  const kto = n => `${kropka(narod(n).kolor)}<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`, cena = x => kasa(M.cenaIgrzysk(UI.stan, UI.ja, x));
  const akcja = (a, tresc, klasa = '', pytaj = '') => { const b = M.bladIgrzysk(UI.stan, UI.ja, a); return `<button class="maly ${klasa}" data-wp='${json(Object.assign({ typ: 'igrzyska' }, a))}' ${b ? 'disabled' : ''} title="${esc(b || '')}" ${pytaj}>${tresc}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}`; };
  function html() {
    const s = UI.stan, ja = UI.ja, I = M.igrzyska(s), h = ((s.igr || {}).h || []).slice().reverse(), m0 = M.miastaIgrzysk(s, ja), G = F.gospodarz; let w = '';
    if (!I) w = `<div class="szansa">🏅 Następne zgłoszenia za <b>${t(M.igrzyskaTury(s))}</b></div>`;
    else if (I.faza === 'zgloszenia') w = `<div class="szansa">🏅 <b>Zgłoszenia miast</b> · jeszcze ${t(M.igrzyskaTury(s))}</div>
      ${Object.keys(I.of).length ? `<div class="wp-cechy">${Object.entries(I.of).map(([n, x]) => `<span>${kto(n)} ${esc(M.miasto(s, x.m) ? M.miasto(s, x.m).n : '')}</span>`).join('')}</div>` : ''}
      ${I.of[ja] ? `<div class="zielony" style="margin-top:8px">Twoje miasto jest zgłoszone (${kasa(I.of[ja].zap)}).</div>` : m0.length ? m0.slice(0, 3).map(m => `<div class="kr-karta" style="margin-top:8px"><b>${esc(m.n)}</b><small class="wyciszony">poziom ${m.poz}</small><div class="rzad">${F.oferty.map(x => { const b = M.bladIgrzysk(s, ja, { co: 'zglos', m: m.id, ile: x }); return `<button class="maly" data-wp='${json({ typ: 'igrzyska', co: 'zglos', m: m.id, ile: x })}' ${b ? 'disabled' : ''} title="${esc(b || '')}">${cena(x)} <small>siła ${M.ocenaZgloszenia(s, ja, m.id, x)}</small></button>`; }).join('')}</div></div>`).join('') : `<div class="wyciszony" style="margin-top:8px">Potrzeba miasta na poziomie ${M.progIgrzysk(s)}.</div>`}`;
    else {
      const moje = I.g === ja, suma = Object.values(I.pr).reduce((a, b) => a + b, 0), P = F.przygotowanie, tr = I.tr[ja] || 0, bo = I.bo.includes(ja);
      w = `<div class="szansa">🏅 Gospodarz: ${kto(I.g)} (${esc(M.miasto(s, I.m) ? M.miasto(s, I.m).n : '')}) · start za <b>${t(M.igrzyskaTury(s))}</b>${moje ? ` · przygotowania <b class="${suma < G.wstyd ? 'czerwony' : 'zielony'}">${suma}</b> z ${G.wstyd} potrzebnych` : ''}</div>
      ${moje ? `<h3 class="sekcja">Przygotowania</h3><div class="kr-karty">${Object.entries(M.PRZYGOTOWANIA).map(([k, X]) => `<div class="kr-karta"><b>${X.ikona} ${X.nazwa} ${I.pr[k]}/${P.max}</b><small class="zielony">${X.opis}</small>${I.pr[k] < P.max ? akcja({ co: 'przygotuj', k }, `Rozbuduj <small>${cena(P.koszt[I.pr[k] + 1])}</small>`, 'glowny') : '<small class="wyciszony">gotowe</small>'}</div>`).join('')}</div>` : ''}
      <h3 class="sekcja">Reprezentacja</h3>${bo ? '<div class="czerwony">Bojkotujesz te igrzyska.</div>' : `<div class="rzad"><span>Trening <b>${tr}/${F.trening.max}</b></span>${tr < F.trening.max ? akcja({ co: 'trening' }, `Trenuj: siła +${Math.round(F.trening.sila * 100)}% <small>${cena(F.trening.koszt[tr + 1])}</small>`, 'glowny') : ''}${moje ? '' : akcja({ co: 'bojkot' }, `🚫 Bojkot <small>relacje −${F.bojkot.relacje}</small>`, '', `data-pytaj="Bojkotować igrzyska? Relacje z państwem ${esc(narod(I.g).nazwa)} −${F.bojkot.relacje}, bez medali." data-tak="Bojkotuj"`)}</div>`}
      ${I.bo.length ? `<div class="wp-cechy" style="margin-top:8px"><span>Bojkot:</span>${I.bo.map(n => `<span>${kto(n)}</span>`).join('')}</div>` : ''}`;
    }
    const tur = narod(ja).tur, pam = M.miasta(s, ja).filter(m => m.igr);
    return `<h3 class="sekcja">Igrzyska ${temat('igrzyska')}</h3>${w}
      ${(tur && tur.do >= s.runda) || pam.length ? `<h3 class="sekcja">Twoje korzyści</h3><div class="wp-cechy">${tur && tur.do >= s.runda ? `<span>Turyści <b class="zielony">+${kasa(tur.ile)}</b> jeszcze ${t(tur.do - s.runda + 1)}</span>` : ''}${pam.map(m => `<span>${esc(m.n)} <b class="zielony">PKB +${Math.round(M.premiaMiastaPoIgrzyskach(m) * 100)}%</b> na stałe</span>`).join('')}</div>` : ''}
      ${h.length ? `<h3 class="sekcja">Ostatnie igrzyska</h3>${h.map(x => `<div class="wp-zdarzenie"><span class="wp-ikona">🏅</span><span><b>${esc(x.m)}, ${x.rok}</b><small>gospodarz ${kto(x.g)}${x.zamach ? ' · <span class="czerwony">zamach</span>' : ''}${x.bo.length ? ` · bojkot: ${x.bo.length}` : ''}</small><small>${x.med.slice(0, 5).map(([n, q], i) => `${['🥇', '🥈', '🥉'][i] || ''} ${kto(n)} ${q}`).join(' · ')}</small></span></div>`).join('')}` : ''}`;
  }
  WO.zakladki.push({ id: 'igrzyska', nazwa: '🏅 Igrzyska', html, licznik: () => { const I = M.igrzyska(UI.stan); return I && I.faza === 'zgloszenia' && !I.of[UI.ja] && M.miastaIgrzysk(UI.stan, UI.ja).length ? 1 : I && I.g === UI.ja && Object.values(I.pr).reduce((a, b) => a + b, 0) < F.gospodarz.wstyd ? 1 : 0; } });
});
