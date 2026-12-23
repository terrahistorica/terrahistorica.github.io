// ============================================================================
//  MOCARSTWA – dźwięki i muzyka tworzone programowo (Web Audio): bez żadnych plików i cudzych nagrań
//  Dzwieki.graj('nazwa'), Dzwieki.nastroj('pokoj' | 'wojna' | 'menu', '1936' | '2026'), Dzwieki.ustaw({ wl, d, m }) – d = dźwięki, m = muzyka (0–1)
//  Przeglądarka pozwala grać dopiero po pierwszym kliknięciu gracza.
// ============================================================================
(function (global) {
  'use strict';
  const KLUCZ = 'gra-mocarstwa-dzwiek', U = { wl: true, d: 0.6, m: 0.35 };
  try { const z = JSON.parse(localStorage.getItem(KLUCZ)); if (z) for (const k of ['wl', 'd', 'm']) if (typeof z[k] === typeof U[k]) U[k] = z[k]; } catch (e) { /* bez pamięci – ustawienia domyślne */ }
  let ctx = null, wyD, wyM, zegar = null, takt = 0, nastepny = 0, nastroj = 'menu', epoka = '2026', szumB = null;

  // ---- Cegiełki: jeden ton i jeden szum -----------------------------------------------------------------------------------------
  function ton(c, wy, t, f, dl, o = {}) {
    const g = c.createGain(), osc = c.createOscillator(); osc.type = o.typ || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.do) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.do), t + dl); if (o.strojenie) osc.detune.value = o.strojenie;
    const v = o.v === undefined ? 0.2 : o.v, a = o.atak === undefined ? 0.008 : o.atak; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); if (o.trzymaj) g.gain.setValueAtTime(v, t + Math.max(a, dl * o.trzymaj)); g.gain.exponentialRampToValueAtTime(0.0001, t + dl);
    let kon = g; if (o.filtr) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(o.filtr, t); if (o.filtrDo) q.frequency.exponentialRampToValueAtTime(o.filtrDo, t + dl); osc.connect(q); q.connect(g); } else osc.connect(g);
    kon.connect(wy); osc.start(t); osc.stop(t + dl + 0.05);
  }
  function probkaSzumu(c) { if (szumB && szumB.sampleRate === c.sampleRate) return szumB; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let x = 1234567; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; } return (szumB = b); }
  function szum(c, wy, t, dl, o = {}) {
    const z = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); z.buffer = probkaSzumu(c); z.loop = true; q.type = o.typ || 'lowpass'; q.frequency.setValueAtTime(o.filtr || 800, t); if (o.filtrDo) q.frequency.exponentialRampToValueAtTime(o.filtrDo, t + dl); q.Q.value = o.q || 0.7;
    const v = o.v === undefined ? 0.2 : o.v; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.atak || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dl); z.connect(q); q.connect(g); g.connect(wy); z.start(t, o.od || 0); z.stop(t + dl + 0.05);
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);   // numer nuty (69 = a¹) → częstotliwość
  const huk = (c, w, t, v) => { szum(c, w, t, 0.9, { v, filtr: 420, filtrDo: 60 }); ton(c, w, t, 82, 0.7, { v: v * 0.9, do: 32 }); };
  const mlotek = (c, w, t) => { szum(c, w, t, 0.06, { v: 0.22, filtr: 2600, typ: 'bandpass' }); ton(c, w, t, 620, 0.09, { v: 0.12, do: 420, typ: 'triangle' }); };
  const traby = (c, w, t, nuty, dl, v) => nuty.forEach((n, i) => { ton(c, w, t, hz(n), dl, { typ: 'sawtooth', v, atak: 0.05, trzymaj: 0.55, filtr: 500, filtrDo: 1500, strojenie: i * 5 - 5 }); });

  // ---- Dźwięki: (kontekst, wyjście, czas) --------------------------------------------------------------------------------------------
  const LISTA = {
    klik: (c, w, t) => { ton(c, w, t, 1250, 0.035, { v: 0.05, typ: 'triangle', do: 800 }); },
    dobry: (c, w, t) => { ton(c, w, t, hz(76), 0.16, { v: 0.11, typ: 'triangle' }); ton(c, w, t + 0.08, hz(81), 0.28, { v: 0.12, typ: 'triangle' }); },
    blad: (c, w, t) => { ton(c, w, t, 196, 0.14, { v: 0.1, typ: 'square', filtr: 900 }); ton(c, w, t + 0.13, 156, 0.24, { v: 0.1, typ: 'square', filtr: 800 }); },
    kasa: (c, w, t) => { [88, 91, 95, 100].forEach((n, i) => ton(c, w, t + i * 0.045, hz(n), 0.32, { v: 0.055 })); szum(c, w, t, 0.05, { v: 0.05, filtr: 6000, typ: 'highpass' }); },
    budowa: (c, w, t) => { mlotek(c, w, t); mlotek(c, w, t + 0.17); mlotek(c, w, t + 0.42); },
    wiadomosc: (c, w, t) => { if (epoka === '1936') [0, 0.09, 0.18, 0.36, 0.6, 0.69].forEach((x, i) => ton(c, w, t + x, 720, i === 3 ? 0.19 : 0.065, { v: 0.09, trzymaj: 0.8 })); else { ton(c, w, t, hz(83), 0.2, { v: 0.09 }); ton(c, w, t + 0.1, hz(88), 0.4, { v: 0.09 }); } },
    tura: (c, w, t) => { ton(c, w, t, 98, 1.1, { v: 0.2, do: 90 }); ton(c, w, t, 196, 0.8, { v: 0.07 }); ton(c, w, t + 0.12, hz(67), 0.5, { v: 0.07, typ: 'triangle' }); ton(c, w, t + 0.26, hz(74), 0.8, { v: 0.08, typ: 'triangle' }); },
    wojna: (c, w, t) => { for (let i = 0; i < 10; i++) szum(c, w, t + i * 0.09, 0.09, { v: 0.04 + i * 0.012, filtr: 1500, typ: 'bandpass', od: i * 0.1 }); traby(c, w, t + 0.9, [50, 57, 62, 65], 1.5, 0.07); huk(c, w, t + 0.9, 0.22); },
    bitwa: (c, w, t) => { huk(c, w, t, 0.2); huk(c, w, t + 0.34, 0.13); huk(c, w, t + 0.62, 0.17); for (let i = 0; i < 6; i++) szum(c, w, t + 0.95 + i * 0.07, 0.05, { v: 0.08, filtr: 1900, typ: 'bandpass' }); },
    wybuch: (c, w, t) => { szum(c, w, t, 3.2, { v: 0.4, filtr: 900, filtrDo: 45, atak: 0.02 }); ton(c, w, t, 70, 2.6, { v: 0.35, do: 24 }); },
    pokoj: (c, w, t) => { [60, 64, 67, 72, 76, 79].forEach((n, i) => ton(c, w, t + i * 0.09, hz(n), 1.1, { v: 0.07, typ: 'triangle' })); },
    osiagniecie: (c, w, t) => { [67, 72, 76, 79].forEach((n, i) => ton(c, w, t + i * 0.1, hz(n), i === 3 ? 0.9 : 0.25, { v: 0.09, typ: 'triangle' })); [84, 88].forEach(n => ton(c, w, t + 0.32, hz(n), 1, { v: 0.035 })); },
    zwyciestwo: (c, w, t) => { [[60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach((k, i) => traby(c, w, t + [0, 0.22, 0.44, 0.88, 1.32][i], k, i === 4 ? 2 : 0.42, 0.06)); huk(c, w, t + 1.32, 0.16); [84, 88, 91, 96].forEach((n, i) => ton(c, w, t + 1.5 + i * 0.12, hz(n), 0.9, { v: 0.04 })); },
    porazka: (c, w, t) => { [[57, 60, 64], [55, 58, 62], [53, 57, 60], [50, 53, 57]].forEach((k, i) => traby(c, w, t + i * 0.55, k, i === 3 ? 2 : 0.7, 0.05)); }
  };
  const ostatnio = {};
  function graj(n) {
    if (!ctx || !U.wl || U.d <= 0 || !LISTA[n] || document.hidden) return; const t = ctx.currentTime; if (ostatnio[n] !== undefined && t - ostatnio[n] < (n === 'klik' ? 0.04 : 0.25)) return; ostatnio[n] = t;
    try { LISTA[n](ctx, wyD, t + 0.005); } catch (e) { /* dźwięk nigdy nie zatrzyma gry */ }
  }

  // ---- Muzyka: spokojne akordy i rzadkie nuty, na wojnie niższe akordy, bęben i niepokojący powtarzany motyw ------------------------------
  const TEMATY = {
    menu: { takt: 5, akordy: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], skala: [69, 72, 74, 76, 79], nuty: 0.45 },
    pokoj: { takt: 5, akordy: [[48, 55, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [48, 55, 60, 67], [40, 55, 59, 64], [41, 53, 57, 60], [43, 55, 62, 65]], skala: [72, 74, 76, 79, 81], nuty: 0.5 },
    wojna: { takt: 4, akordy: [[38, 50, 53, 57], [34, 50, 53, 58], [31, 50, 55, 58], [33, 49, 52, 57]], skala: [62, 65, 69, 70], nuty: 0.3, beben: true }
  };
  let ziarno = 7; const los = () => { ziarno = (ziarno * 16807) % 2147483647; return ziarno / 2147483647; };
  function zagrajTakt(c, w, t, X, i) {
    const k = X.akordy[i % X.akordy.length], dl = X.takt, stara = epoka === '1936';
    k.forEach((n, j) => { ton(c, w, t, hz(n), dl * 1.25, { typ: stara ? 'triangle' : 'sawtooth', v: j ? 0.03 : 0.055, atak: dl * 0.35, trzymaj: 0.6, filtr: stara ? 1400 : 520, strojenie: j * 4 - 6 }); if (!stara && j) ton(c, w, t, hz(n), dl * 1.25, { typ: 'sawtooth', v: 0.02, atak: dl * 0.4, trzymaj: 0.6, filtr: 480, strojenie: 9 - j * 3 }); });
    for (let q = 0; q < 8; q++) if (los() < X.nuty * (q % 2 ? 0.45 : 0.8)) { const n = X.skala[Math.floor(los() * X.skala.length)], t1 = t + q * dl / 8; ton(c, w, t1, hz(n), 1.6, { v: 0.05, typ: stara ? 'triangle' : 'sine' }); ton(c, w, t1, hz(n + 12), 0.7, { v: 0.012 }); }
    if (X.beben) { for (const [q, v] of [[0, 0.2], [3, 0.1], [4, 0.17], [6, 0.08], [7, 0.1]]) { ton(c, w, t + q * dl / 8, 78, 0.35, { v, do: 40 }); szum(c, w, t + q * dl / 8, 0.12, { v: v * 0.25, filtr: 500 }); } for (let q = 0; q < 16; q++) ton(c, w, t + q * dl / 16, hz(k[0] + 12 + (q % 4 === 3 ? 1 : 0)), 0.16, { typ: 'sawtooth', v: 0.022, filtr: 420 }); }
  }
  function planuj() {   // zawsze przygotowany jest następny takt; zmiana nastroju działa od nowego taktu
    if (!ctx || !U.wl || U.m <= 0 || document.hidden) return; const X = TEMATY[nastroj]; if (nastepny < ctx.currentTime) { nastepny = ctx.currentTime + 0.1; } while (nastepny < ctx.currentTime + 1.5) { zagrajTakt(ctx, wyM, nastepny, X, takt++); nastepny += X.takt; }
  }
  function glosnosc() { if (!ctx) return; const t = ctx.currentTime; wyD.gain.setTargetAtTime(U.wl ? U.d : 0, t, 0.05); wyM.gain.setTargetAtTime(U.wl ? U.m * 0.8 : 0, t, 0.3); }
  function wlacz() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; } const A = global.AudioContext || global.webkitAudioContext; if (!A) return;
    try { ctx = new A(); } catch (e) { return; } const ogr = ctx.createDynamicsCompressor(); ogr.threshold.value = -14; ogr.ratio.value = 6; ogr.connect(ctx.destination); wyD = ctx.createGain(); wyM = ctx.createGain(); wyD.gain.value = 0; wyM.gain.value = 0; wyD.connect(ogr); wyM.connect(ogr); glosnosc(); zegar = setInterval(planuj, 400); planuj();
  }
  if (typeof document !== 'undefined') {
    for (const z of ['pointerdown', 'keydown']) document.addEventListener(z, wlacz, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button, summary, .karta'); if (b && !b.disabled) graj('klik'); }, true);
  }
  global.Dzwieki = {
    graj, LISTA: Object.keys(LISTA), stan: () => Object.assign({ gra: !!ctx }, U), nastroj(n, e) { if (TEMATY[n]) nastroj = n; if (e) epoka = e; }, teraz: () => nastroj,
    ustaw(o) { for (const k of ['d', 'm']) if (o[k] !== undefined) U[k] = Math.max(0, Math.min(1, +o[k] || 0)); if (o.wl !== undefined) U.wl = !!o.wl; try { localStorage.setItem(KLUCZ, JSON.stringify(U)); } catch (e) { /* nic */ } glosnosc(); },
    // próbka bez głośników: największe wychylenie dźwięku albo taktu muzyki (do sprawdzania)
    async proba(n, e = '2026') { const st = epoka; epoka = e; const dl = TEMATY[n] ? 7 : 4, c = new OfflineAudioContext(1, 22050 * dl, 22050); if (TEMATY[n]) zagrajTakt(c, c.destination, 0.01, TEMATY[n], 0); else LISTA[n](c, c.destination, 0.01); epoka = st; const b = await c.startRendering(), d = b.getChannelData(0); let mx = 0, s = 0; for (const x of d) { const a = Math.abs(x); if (a > mx) mx = a; s += x * x; } return { mx: Math.round(mx * 1000) / 1000, sr: Math.round(Math.sqrt(s / d.length) * 10000) / 10000, koniec: Math.round(Math.max(...d.slice(-2000).map(Math.abs)) * 1000) / 1000 }; }
  };
})(window);
