// ============================================================================
//  MOCARSTWA – ruch na mapie: statki na szlakach, twoje dostawy, pociągi, samoloty i wybuchy na frontach
//  Jedno przezroczyste płótno nad mapą (nie łapie kliknięć). Wyłącznik: menu → „Dźwięk i ruch”.
//  Tryb filmu: linie wojen między stolicami.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa, GM = global.GraMapa, KLUCZ = 'gra-mocarstwa-ruch';
  let wl = !matchMedia('(prefers-reduced-motion: reduce)').matches; try { const z = localStorage.getItem(KLUCZ); if (z) wl = z === 'tak'; } catch (e) { /* bez pamięci */ }
  let plotno = null, g = null, scena = null, klatka = 0, ostatnia = 0, zoomuje = false;
  const TYPY_KOLOR = { dostawa: '#ffd873', statek: '#dff3ff', pociag: '#ffe9b0', samolot: '#ffffff' };
  // droga: punkty mapy + długości odcinków, żeby ruch był równy
  function droga(p) { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], (p[i][1] - p[i - 1][1]) * Math.cos((p[i][0] + p[i - 1][0]) * Math.PI / 360))); return { p, d, dl: d[d.length - 1] }; }
  function punkt(D, u) { const x = u * D.dl; let i = 1; while (i < D.d.length - 1 && D.d[i] < x) i++; const o = D.d[i] - D.d[i - 1] || 1, k = Math.max(0, Math.min(1, (x - D.d[i - 1]) / o)), a = D.p[i - 1], b = D.p[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function luk(a, b, w = 0.18) { const l = [], dy = b[0] - a[0], dx = b[1] - a[1], s = dx >= 0 ? 1 : -1; for (let i = 0; i <= 16; i++) { const u = i / 16, h = Math.sin(u * Math.PI) * w; l.push([a[0] + dy * u + s * dx * h, a[1] + dx * u - s * dy * h]); } return droga(l); }

  GM.scenaRuchu = function (stan, ja, film) {
    if (!stan) { scena = null; czysc(); return; }
    const sc = M.scen(stan), st = n => { const N = stan.narody[n], T = N && sc.terytoria[N.stolica]; return T ? T.s : null; }, S = { statki: [], dostawy: [], pociagi: [], samoloty: [], fronty: [], pary: [] };
    if (film) { for (const [a, b] of stan.pary || []) if (st(a) && st(b)) S.pary.push(luk(st(a), st(b), 0.12)); scena = S; rusz(); return; }
    // statki handlowe: po jednym w każdą stronę na każdym odcinku szlaku; zablokowany szlak stoi pusty
    let nr = 0; for (const [id, X] of Object.entries(M.SZLAKI)) if (!M.blokadaSzlaku(stan, id)) for (const cz of X.punkty) { const D = droga(cz); if (D.dl < 8) continue; const ile = D.dl > 70 ? 2 : 1; for (let i = 0; i < ile; i++) S.statki.push({ D, v: 0.55 / D.dl, f: (nr++ * 0.37) % 1 }); }
    if (ja && stan.narody[ja]) {
      // twoje kontrakty: towar jedzie od sprzedawcy do kupca
      for (const k of (stan.kontrakty || []).filter(k => k.dla === ja || k.od === ja).slice(0, 10)) { const a = st(k.od), b = st(k.dla); if (a && b) S.dostawy.push({ D: luk(a, b), kol: (M.ZNAKI && (M.ZNAKI.surowce || {})[k.s] || [])[1] || TYPY_KOLOR.dostawa, f: (nr++ * 0.29) % 1 }); }
      if (stan.narody[ja].kolej > 0) for (const [a, b] of M.linieKolei(stan, ja).slice(0, 8)) S.pociagi.push({ D: droga([a, b]), f: (nr++ * 0.41) % 1 });
    }
    // fronty: wybuchy przy spornym terytorium, samoloty ze stolicy napastnika
    for (const w of (stan.wojny || []).slice(0, 24)) {
      const c = M.celFrontu(stan, w.a, w.b), T = c && sc.terytoria[c.cel], B = st(w.b), A = st(w.a); if (!A || !B) continue; const s = T ? T.s : B, moja = w.a === ja || w.b === ja;
      S.fronty.push({ s, f: (nr++ * 0.53) % 1, moja, r: T ? 1.1 : 0.6 }); if (moja || S.samoloty.length < 6) S.samoloty.push({ D: luk(A, s, 0.22), f: (nr++ * 0.61) % 1, moja });
    }
    scena = S; rusz();
  };
  function czysc() { if (g) g.clearRect(0, 0, plotno.width, plotno.height); }
  function przygotuj() {
    if (plotno) return true; const mapa = GM.mapaL && GM.mapaL(); if (!mapa) return false;
    plotno = document.createElement('canvas'); plotno.className = 'ruch-mapy'; plotno.setAttribute('aria-hidden', 'true'); mapa.getContainer().appendChild(plotno); g = plotno.getContext('2d');
    mapa.on('zoomstart', () => { zoomuje = true; czysc(); }); mapa.on('zoomend', () => { zoomuje = false; }); return true;
  }
  function rusz() { if (!wl && !(scena && scena.pary.length)) { czysc(); return; } if (przygotuj() && !klatka) klatka = requestAnimationFrame(rysuj); }
  function rysuj(t) {
    klatka = 0; if (!scena || (!wl && !scena.pary.length)) { czysc(); return; } klatka = requestAnimationFrame(rysuj); if (document.hidden || zoomuje || t - ostatnia < 40) return; ostatnia = t;
    const mapa = GM.mapaL(), W = plotno.clientWidth, H = plotno.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (plotno.width !== Math.round(W * dpr) || plotno.height !== Math.round(H * dpr)) { plotno.width = Math.round(W * dpr); plotno.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const z = Math.max(0.95, Math.min(1.9, mapa.getZoom() / 3.4)), sek = t / 1000;
    const na = p => mapa.latLngToContainerPoint(p), widac = q => q.x > -20 && q.y > -20 && q.x < W + 20 && q.y < H + 20;
    const kat = (D, u) => { const a = na(punkt(D, Math.max(0, u - 0.01))), b = na(punkt(D, Math.min(1, u + 0.01))); return Math.atan2(b.y - a.y, b.x - a.x); };
    const ksztalt = (q, k, f) => { g.save(); g.translate(q.x, q.y); g.rotate(k); g.scale(z, z); f(); g.restore(); };
    // tam i z powrotem: u 0→1→0
    const tam = (f, v) => { const x = (f + sek * v) % 2; return x < 1 ? { u: x, w: 0 } : { u: 2 - x, w: Math.PI }; };
    for (const s of scena.statki) { const { u, w } = tam(s.f * 2, s.v), q = na(punkt(s.D, u)); if (!widac(q)) continue; ksztalt(q, kat(s.D, u) + w, () => { g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-13, -2.4); g.lineTo(-13, 2.4); g.fill(); g.fillStyle = TYPY_KOLOR.statek; g.strokeStyle = '#0b1830'; g.lineWidth = 1; g.beginPath(); g.moveTo(6, 0); g.lineTo(2, 2.6); g.lineTo(-5, 2.4); g.lineTo(-5, -2.4); g.lineTo(2, -2.6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d2694c'; g.fillRect(-3.4, -1.2, 2.6, 2.4); }); }
    for (const d of scena.dostawy) { g.fillStyle = d.kol; for (let i = 0; i < 3; i++) { const u = (d.f + i / 3 + sek * 0.045) % 1, q = na(punkt(d.D, u)); if (!widac(q)) continue; g.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 2.2); g.beginPath(); g.arc(q.x, q.y, 2.5 * z, 0, 7); g.fill(); g.strokeStyle = '#0b1830'; g.lineWidth = 1; g.stroke(); } g.globalAlpha = 1; }
    for (const p of scena.pociagi) { const { u, w } = tam(p.f * 2, 0.07), q = na(punkt(p.D, u)); if (!widac(q)) continue; ksztalt(q, kat(p.D, u) + w, () => { g.strokeStyle = '#0b1830'; g.lineWidth = 0.8; for (let i = 0; i < 3; i++) { g.fillStyle = i ? TYPY_KOLOR.pociag : '#d2694c'; g.fillRect(3 - i * 5.4, -1.8, 4.6, 3.6); g.strokeRect(3 - i * 5.4, -1.8, 4.6, 3.6); } }); }
    for (const s of scena.samoloty) { const u = (s.f + sek * 0.085) % 1.6; if (u > 1) continue; const q = na(punkt(s.D, u)); if (!widac(q)) continue; g.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 3) * (s.moja ? 1 : 0.7); ksztalt(q, kat(s.D, u), () => { g.fillStyle = TYPY_KOLOR.samolot; g.strokeStyle = '#0b1830'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(7, 0); g.lineTo(1.5, 1.1); g.lineTo(-1.5, 6); g.lineTo(-3, 6); g.lineTo(-1.6, 1.1); g.lineTo(-5, 0.9); g.lineTo(-6.4, 2.6); g.lineTo(-7, 2.6); g.lineTo(-6.4, 0); g.lineTo(-7, -2.6); g.lineTo(-6.4, -2.6); g.lineTo(-5, -0.9); g.lineTo(-1.6, -1.1); g.lineTo(-3, -6); g.lineTo(-1.5, -6); g.lineTo(1.5, -1.1); g.closePath(); g.fill(); g.stroke(); }); g.globalAlpha = 1; }
    for (const f of scena.fronty) for (let i = 0; i < 3; i++) { const okres = 1.7 + i * 0.6, n = Math.floor(sek / okres + f.f * 7 + i * 3), u = (sek / okres + f.f * 7) % 1, los = (x => x - Math.floor(x))(Math.sin(n * 127.1 + i * 311.7 + f.f * 74) * 43758.5), los2 = (x => x - Math.floor(x))(Math.sin(n * 269.5 + i * 183.3) * 43758.5); if (u > 0.45) continue; const q = na([f.s[0] + (los - 0.5) * f.r * 2, f.s[1] + (los2 - 0.5) * f.r * 3]); if (!widac(q)) continue; const k = u / 0.45; g.globalAlpha = (1 - k) * (f.moja ? 0.95 : 0.6); g.fillStyle = k < 0.35 ? '#fff3c4' : '#ff8a3d'; g.beginPath(); g.arc(q.x, q.y, (2 + 7 * k) * z, 0, 7); g.fill(); g.globalAlpha = 1; }
    for (const D of scena.pary) { g.strokeStyle = '#ff6b5e'; g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -sek * 18; g.beginPath(); D.p.forEach((p, i) => { const q = na(p); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.stroke(); g.setLineDash([]); for (const p of [D.p[0], D.p[D.p.length - 1]]) { const q = na(p); g.fillStyle = '#ff6b5e'; g.beginPath(); g.arc(q.x, q.y, 3.5 + Math.sin(sek * 4), 0, 7); g.fill(); } }
  }
  GM.ruch = () => wl;
  GM.ustawRuch = x => { wl = !!x; try { localStorage.setItem(KLUCZ, wl ? 'tak' : 'nie'); } catch (e) { /* nic */ } if (wl) rusz(); else czysc(); };
})(window);
