// ============================================================================
//  Pasek z zagadką na mapach i w Archiwum. Widać go tylko w karcie otwartej z gry „Siedem pieczęci” (?trop=1); zwykłe wejście na mapę niczego nie zmienia.
//  Dołączanie: <script src="../minigry/siedem-pieczeci/trop.js"></script> w <head> (przed skryptami strony, bo mapa i Archiwum porządkują adres).
// ============================================================================
(function () {
  'use strict';
  const KT = 'th-pieczecie-trop', KC = 'th-pieczecie-czas', KS = 'th-trop'; let wl = false;
  const korzen = document.currentScript.src.replace(/minigry\/siedem-pieczeci\/trop\.js.*$/, ''), czytaj = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  try { const u = new URL(location.href); if (u.searchParams.has('trop')) { sessionStorage.setItem(KS, '1'); u.searchParams.delete('trop'); history.replaceState(history.state, '', u); } wl = sessionStorage.getItem(KS) === '1'; } catch { return; }
  if (!wl || !czytaj(KT, null)) return;
  const start = () => {
    const w = document.createElement('div'), r = w.attachShadow({ mode: 'open' }); w.id = 'th-trop'; w.style.cssText = 'position:fixed;left:0;bottom:0;z-index:100000;width:0;height:0';
    const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
    let zwin = innerWidth < 760 || /\/archiwum\//.test(location.pathname);   // w Archiwum rozwinięty pasek zasłaniałby filtry
    function rysuj() {
      const t = czytaj(KT, null); if (!t || !t.pieczecie || !t.pieczecie.length) { w.remove(); return; }
      const i = Math.max(0, t.pieczecie.findIndex(x => x.n === t.wybrana)), p = t.pieczecie[i], ile = t.pieczecie.length;
      r.innerHTML = `<style>*{box-sizing:border-box}
        .p,.m{position:fixed;left:14px;bottom:150px;font:15px/1.45 "DM Sans",system-ui,sans-serif;color:#f8f3ea}
        .p{width:min(330px,calc(100vw - 28px));max-height:min(54vh,460px);display:flex;flex-direction:column;border:1px solid rgba(240,162,148,.55);border-radius:14px;background:rgba(10,18,32,.97);box-shadow:0 18px 40px -12px #000}
        header{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 14px;border-bottom:1px solid rgba(255,255,255,.12)} header b{flex:1;font-weight:600;color:#f3b3a6}
        .t{padding:12px 16px;overflow:auto} h2{margin:0 0 6px;font:400 20px/1.2 Lora,Georgia,serif} .t p{margin:0 0 8px;color:#d4dae4} .t p.q{margin:0;color:#efc686;font-weight:600}
        button{font:inherit;color:inherit;cursor:pointer;min-width:40px;min-height:40px;border:0;border-radius:9px;background:rgba(255,255,255,.09)} button:hover{background:rgba(255,255,255,.18)} button:focus-visible{outline:2px solid #efc686;outline-offset:2px}
        footer{padding:10px 14px 14px} .w{width:100%;min-height:44px;background:#efc686;color:#17202c;font-weight:700} .w:hover{background:#f6d6a3}
        .m{display:flex;align-items:center;gap:8px;min-height:46px;padding:0 16px;border:1px solid rgba(240,162,148,.6);border-radius:23px;background:#7e1a19;font-weight:600;box-shadow:0 10px 24px -8px #000} .m:hover{background:#9b2723}
        @media (max-width:760px),(max-height:500px){.p,.m{left:10px;bottom:152px}.p{max-height:52vh}}</style>${zwin ? `<button type="button" class="m" data-o="roz" aria-expanded="false">Pieczęć ${p.rzym}: zagadka</button>` : `<section class="p" aria-label="Zagadka z gry Siedem pieczęci"><header><b>Pieczęć ${p.rzym}</b>${ile > 1 ? '<button type="button" data-o="-1" aria-label="Poprzednia zagadka">‹</button><button type="button" data-o="1" aria-label="Następna zagadka">›</button>' : ''}<button type="button" data-o="zwin" aria-label="Zwiń zagadkę">–</button></header><div class="t"><h2>${esc(p.tytul)}</h2>${p.tekst.map(x => `<p>${esc(x)}</p>`).join('')}${p.pytanie ? `<p class="q">${esc(p.pytanie)}</p>` : ''}</div><footer><button type="button" class="w" data-o="wroc">Wróć i wpisz hasło</button></footer></section>`}`;
    }
    r.addEventListener('click', e => {
      const o = e.target.closest('[data-o]'); if (!o) return; const c = o.dataset.o, t = czytaj(KT, null);
      if (c === 'zwin' || c === 'roz') { zwin = c === 'zwin'; rysuj(); r.querySelector('button').focus(); return; }
      if (c === 'wroc') { const adres = korzen + 'minigry/siedem-pieczeci/index.html#' + (t ? t.id : ''); try { if (window.opener && !window.opener.closed) window.opener.focus(); } catch { /* inna karta */ } if (window.opener) window.close(); setTimeout(() => { location.href = adres; }, 250); return; }
      if (t) { const n = t.pieczecie.length, i = t.pieczecie.findIndex(x => x.n === t.wybrana); t.wybrana = t.pieczecie[(i + +c + n) % n].n; localStorage.setItem(KT, JSON.stringify(t)); rysuj(); r.querySelector(`[data-o="${c}"]`).focus(); }
    });
    for (const z of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'keydown', 'keyup', 'dblclick']) r.addEventListener(z, e => e.stopPropagation(), { passive: true });   // mapa pod paskiem nie reaguje
    addEventListener('storage', e => { if (e.key === KT) rysuj(); });
    setInterval(() => { if (document.hidden || !w.isConnected) return; const t = czytaj(KT, null); if (!t) return; const c = czytaj(KC, {}); c[t.id] = (c[t.id] || 0) + 1; try { localStorage.setItem(KC, JSON.stringify(c)); } catch { /* bez pamięci */ } }, 1000);
    document.body.append(w); rysuj();
    if (/\/archiwum\//.test(location.pathname)) znaki();
  };
  // Ostatnia pieczęć „litery”: w rozdziałach teczek jedna litera jest większa, a w jednym zmieniona jest liczba. Po końcu gry wszystko wraca.
  function znaki() {
    const cofnij = [];
    const wezel = (li, t) => { const w = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('p:not(.t-kiedy)') && n.data.includes(t) ? 1 : 3 }); return w.nextNode(); };
    const popraw = () => {
      const z = (czytaj(KT, null) || {}).znaki; if (!z) { while (cofnij.length) cofnij.pop()(); document.querySelectorAll('[data-th-znak]').forEach(x => x.removeAttribute('data-th-znak')); return; }
      const id = new URLSearchParams(location.search).get('teczka'); if (!id) return;
      const f = z.falsz; for (const x of z.litery) { if (x.teczka !== id) continue; const li = document.querySelector('.t-kroki > li[data-krok="' + x.krok + '"]'); if (!li || li.dataset.thZnak) continue; li.dataset.thZnak = 1;
        const n = wezel(li, x.slowo); if (n) { const i = n.data.indexOf(x.slowo) + x.slowo.toLowerCase().indexOf(x.litera.toLowerCase()), l = n.splitText(i); l.splitText(1); const s = document.createElement('span'); s.style.cssText = 'font-size:1.6em;line-height:0'; l.replaceWith(s); s.append(l); cofnij.push(() => { s.replaceWith(l); if (l.parentNode) l.parentNode.normalize(); }); }
        if (f && f.teczka === id && f.krok === x.krok) { const m = wezel(li, f.prawda); if (m) { m.data = m.data.replace(f.prawda, f.podmiana); cofnij.push(() => { m.data = m.data.replace(f.podmiana, f.prawda); }); } } }
    };
    new MutationObserver(popraw).observe(document.body, { childList: true, subtree: true }); addEventListener('storage', e => { if (e.key === KT) popraw(); }); popraw();
  }
  document.body ? start() : addEventListener('DOMContentLoaded', start);
})();
