// Kronika: efekty dźwiękowe i odgłosy tła – tworzone przez przeglądarkę (Web Audio API), bez plików i licencji.
//
//   "efekt"   w kroku kroniki – krótki dźwięk, gdy scena pokazuje obiekt (lista EFEKTY),
//   "odglosy" w kroku kroniki – dźwięk w tle całej sceny (lista ODGLOSY); z "odglosyDalej": true gra aż do zmiany,
//   "dzwiekSymboli": true w kronice – cichy dźwięk, gdy na mapie pojawia się symbol (scena bez własnego efektu).
// Wszystko idzie przez tor efektów z kronika-muzyka.js: pauza kroniki je zatrzymuje, widz wyłącza je przyciskiem na pasku.

import { klocki } from './kronika-muzyka.js';

/** Efekty (kolejność = lista w edytorze); czas – długość w sekundach. */
export const EFEKTY = [
  { id: 'wybuch', nazwa: 'wybuch', czas: 2.5 },
  { id: 'ostrzal', nazwa: 'ostrzał artyleryjski', czas: 4.5 },
  { id: 'karabin', nazwa: 'karabin maszynowy', czas: 2.5 },
  { id: 'czolgi', nazwa: 'jadące czołgi', czas: 4 },
  { id: 'samoloty', nazwa: 'przelot samolotów', czas: 5 },
  { id: 'syrena', nazwa: 'syrena alarmowa', czas: 6.5 },
  { id: 'telegraf', nazwa: 'telegraf', czas: 2.5 },
  { id: 'pociag', nazwa: 'pociąg', czas: 4.5 },
  { id: 'dzwon', nazwa: 'dzwon', czas: 6 }
];
/** Odgłosy tła (kolejność = lista w edytorze). */
export const ODGLOSY = [
  { id: 'morze', nazwa: 'morze' },
  { id: 'deszcz', nazwa: 'deszcz' },
  { id: 'wiatr', nazwa: 'mroźny wiatr' },
  { id: 'tlum', nazwa: 'tłum' },
  { id: 'silniki', nazwa: 'silniki samolotów' },
  { id: 'front', nazwa: 'odległa kanonada' }
];
export const czyEfekt = e => EFEKTY.some(x => x.id === e);
export const czyOdglos = o => ODGLOSY.some(x => x.id === o);

const los = (a, b) => a + Math.random() * (b - a);

/** Efekty jednorazowe: (klocki dźwięku, chwila startu, siła 0–1). */
const GRAJ = {
  wybuch({ c, osc, wzm, filtr, szumZ }, t, v) {
    const lp = filtr('lowpass', 1300, 0.6, wzm(t, 1.5 * v, 0.008, 2.1));
    lp.frequency.setValueAtTime(1300, t);
    lp.frequency.exponentialRampToValueAtTime(90, t + 1.5);
    szumZ(t, 2.3, lp);
    const o = osc('sine', 78, t, 1.6, wzm(t, 0.8 * v, 0.006, 1.3));
    o.frequency.exponentialRampToValueAtTime(27, t + 0.8);
    for (let i = 0; i < 6; i++) { const d = t + los(0.25, 1.4); szumZ(d, 0.05, filtr('bandpass', los(900, 2600), 3, wzm(d, 0.09 * v, 0.002, 0.045))); }  // odłamki
  },
  ostrzal(k, t, v) {
    [0, 0.75, 1.2, 2.05, 2.6].forEach((d, i) => GRAJ.wybuch(k, t + d + los(0, 0.12), v * [0.55, 0.3, 0.6, 0.35, 0.5][i]));
  },
  karabin({ osc, wzm, filtr, szumZ }, t, v) {
    for (const [start, ile] of [[0, 8], [1.15, 11]]) for (let i = 0; i < ile; i++) {
      const d = t + start + i * 0.094 + los(0, 0.008);
      szumZ(d, 0.06, filtr('bandpass', 1500, 0.7, wzm(d, 0.5 * v, 0.001, 0.055)));
      osc('triangle', 130, d, 0.06, wzm(d, 0.22 * v, 0.001, 0.045));
    }
  },
  czolgi({ osc, wzm, filtr, szumZ, obwiednia }, t, v) {
    const g = obwiednia(t, 4, 0.55 * v, 0.9, 1.4), lp = filtr('lowpass', 210, 0.9, g);
    for (const f of [41, 43.5, 62]) osc('sawtooth', f, t, 4, lp);
    szumZ(t, 4, filtr('lowpass', 160, 0.7, g));
    for (let d = 0.35; d < 3.4; d += 0.098) szumZ(t + d, 0.05, filtr('bandpass', los(1700, 2300), 7, wzm(t + d, 0.11 * v * Math.sin(Math.PI * d / 3.8), 0.002, 0.045)));  // gąsienice
  },
  samoloty({ c, osc, wzm, filtr, obwiednia }, t, v) {
    const lp = filtr('lowpass', 480, 0.8, obwiednia(t, 5, 0.42 * v, 2.2, 2.4));
    lp.frequency.linearRampToValueAtTime(1100, t + 2.4);
    lp.frequency.linearRampToValueAtTime(330, t + 5);
    for (const f of [84, 88.5, 91, 126.5]) {
      const o = osc('sawtooth', f * 1.04, t, 5, lp);
      o.frequency.setValueAtTime(f * 1.04, t + 1.9);
      o.frequency.linearRampToValueAtTime(f * 0.93, t + 3.1);          // przelot nad głową: ton opada
    }
  },
  syrena({ osc, wzm, filtr, obwiednia }, t, v) {
    const lp = filtr('lowpass', 1500, 0.7, obwiednia(t, 6.4, 0.2 * v, 0.5, 1.5));
    for (const [typ, m] of [['sawtooth', 1], ['sawtooth', 1.007], ['triangle', 0.5]]) {
      const o = osc(typ, 210 * m, t, 6.4, lp);
      o.frequency.setValueAtTime(210 * m, t);
      for (let n = 0; n < 2; n++) {
        o.frequency.exponentialRampToValueAtTime(520 * m, t + n * 3 + 1.5);
        o.frequency.exponentialRampToValueAtTime(260 * m, t + n * 3 + 3);
      }
    }
  },
  telegraf({ osc, wzm, filtr, szumZ }, t, v) {
    let d = t;
    for (const z of '...- .. ... - .-') {                               // kropki i kreski: stuk dźwigni przy wciśnięciu i puszczeniu
      if (z === ' ') { d += 0.13; continue; }
      const dl = z === '-' ? 0.17 : 0.065;
      for (const [x, s, f] of [[d, 1, 2400], [d + dl, 0.6, 1700]]) {
        szumZ(x, 0.03, filtr('bandpass', f, 4, wzm(x, 0.8 * s * v, 0.001, 0.026)));
        osc('triangle', f / 5, x, 0.04, wzm(x, 0.16 * s * v, 0.001, 0.03));
      }
      d += dl + 0.07;
    }
  },
  pociag({ osc, wzm, filtr, szumZ, obwiednia }, t, v) {
    let d = 0.9, krok = 0.33;
    for (let i = 0; d < 4.2; i++) {
      szumZ(t + d, 0.22, filtr('bandpass', i % 4 ? 620 : 430, 0.9, wzm(t + d, (i % 4 ? 0.34 : 0.55) * v, 0.02, 0.17)));
      d += krok;
      krok = Math.max(0.17, krok * 0.94);
    }
    const g = filtr('lowpass', 1800, 0.5, obwiednia(t, 1.1, 0.07 * v, 0.08, 0.35));
    for (const f of [370, 466, 554]) osc('triangle', f, t, 1.1, g);      // gwizd
  },
  dzwon({ osc, wzm }, t, v) {
    for (const u of [0, 2]) for (const [m, s, z] of [[0.5, 0.5, 4], [1, 1, 3.2], [1.19, 0.6, 2.4], [1.5, 0.45, 1.9], [2, 0.5, 1.6], [2.74, 0.25, 0.9]])
      osc('sine', 220 * m, t + u, z + 0.1, wzm(t + u, 0.15 * s * v, 0.004, z));
  },
  // ---------- dźwięki symboli (ciche) ----------
  'symbol-wojsko'({ osc, wzm, filtr, szumZ }, t, v) {
    const o = osc('sine', 120, t, 0.4, wzm(t, 0.5 * v, 0.004, 0.3));
    o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    szumZ(t, 0.05, filtr('lowpass', 1100, 0.7, wzm(t, 0.2 * v, 0.002, 0.045)));
  },
  'symbol-polityka'({ osc, wzm }, t, v) {
    for (const [d, f] of [[0, 587], [0.09, 880]]) osc('sine', f, t + d, 0.9, wzm(t + d, 0.11 * v, 0.004, 0.75));
  },
  'symbol-inne'({ osc, wzm, filtr, szumZ }, t, v) {
    osc('triangle', 392, t, 0.4, wzm(t, 0.13 * v, 0.003, 0.3));
    szumZ(t, 0.03, filtr('bandpass', 2000, 3, wzm(t, 0.12 * v, 0.001, 0.025)));
  }
};

/** Wyrównanie głośności efektów (zmierzone: analizaDzwieku) – żaden nie zagłusza muzyki ani nie straszy widza. */
const SILA = { wybuch: 0.42, ostrzal: 0.62, karabin: 1.2, czolgi: 0.3, samoloty: 0.34, syrena: 0.75, telegraf: 1.5, pociag: 2, dzwon: 1.2, 'symbol-inne': 1.7, 'symbol-wojsko': 0.8 };
const zagrajEfekt = (id, k, t, v) => GRAJ[id](k, t, v * (SILA[id] ?? 1));

// ---------- odgłosy tła: 12-sekundowe nagranie liczone raz, grane w pętli bez słyszalnego łączenia ----------
const PETLA = 12;
/** Wolno zmieniający się los (0–1): nowa wartość co 1/hz sekundy, między nimi łagodne przejście. */
function falowanie(sr, hz) {
  const dl = sr / hz;
  let a = Math.random(), b = Math.random(), i = 0;
  return () => {
    const u = i / dl, w = a + (b - a) * (u * u * (3 - 2 * u));
    if (++i >= dl) { i = 0; a = b; b = Math.random(); }
    return w;
  };
}
const szum = () => Math.random() * 2 - 1;
/** Filtry próbka po próbce. */
const dolny = (sr, f) => { const k = 1 - Math.exp(-2 * Math.PI * f / sr); let y = 0; return x => (y += k * (x - y)); };
function pasmo(sr, f, q) {
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const TLA = {
  morze(sr) {
    const a = dolny(sr, 500), b = dolny(sr, 2600), f1 = falowanie(sr, 0.35), f2 = falowanie(sr, 0.5);
    return () => { const s = szum(); return a(s) * (0.5 + 1.6 * f1()) + b(s) * 0.55 * f2() ** 2; };
  },
  deszcz(sr) {
    const g = dolny(sr, 1200), p = pasmo(sr, 3400, 1.2);
    let kropla = 0;
    return () => { const s = szum(); if (Math.random() < 22 / sr) kropla = los(0.4, 1); kropla *= 0.9965; return (s - g(s)) * 0.16 + p(s) * kropla * 0.5; };
  },
  wiatr(sr) {
    const p = [[380, 5], [610, 8], [950, 10]].map(([f, q]) => [pasmo(sr, f, q), falowanie(sr, los(0.3, 0.7))]), d = dolny(sr, 260);
    return () => { const s = szum(); let w = d(s) * 0.5; for (const [x, f] of p) w += x(s) * 2.6 * f() ** 2; return w; };
  },
  tlum(sr) {
    const g = Array.from({ length: 16 }, () => [pasmo(sr, los(230, 700), 6), pasmo(sr, los(800, 1900), 7), falowanie(sr, los(3, 6)), falowanie(sr, 0.4)]);
    return () => { let w = 0; for (const [a, b, s, m] of g) { const o = s() ** 3 * (0.3 + m()); const x = szum(); w += (a(x) + 0.6 * b(x)) * o; } return w; };
  },
  silniki(sr) {
    const d = dolny(sr, 420), n = dolny(sr, 300), g = [71, 73.5, 76, 108].map(f => ({ f, x: Math.random() })), m = falowanie(sr, 0.4);
    return () => { let w = 0; for (const o of g) { o.x = (o.x + o.f / sr) % 1; w += o.x * 2 - 1; } return (d(w * 0.25) + n(szum()) * 0.4) * (0.7 + 0.6 * m()); };
  },
  front(sr) {
    const d = dolny(sr, 130), d2 = dolny(sr, 130);
    let e = 0, cel = 0, nast = 0, i = 0;
    return () => {
      if (i++ >= nast) { cel = los(0.35, 1); nast = i + sr * los(0.25, 1.7); }
      if (cel > 0) { e += (cel - e) * 0.002; if (e > cel * 0.9) cel = 0; } else e *= 0.99994;
      return d2(d(szum())) * (0.5 + 9 * e);
    };
  }
};
/** Poziom odgłosów (RMS) – cicho pod muzyką i głosem. */
const POZIOM = { morze: 0.075, deszcz: 0.07, wiatr: 0.065, tlum: 0.06, silniki: 0.06, front: 0.085 };
function nagranieTla(c, rodzaj) {
  const sr = c.sampleRate, n = sr * PETLA, zak = sr;                 // ostatnia sekunda przechodzi płynnie w początek
  const b = c.createBuffer(2, n, sr);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k), f = TLA[rodzaj](sr), nad = new Float32Array(zak);
    for (let i = 0; i < sr / 5; i++) f();                             // rozbieg filtrów
    for (let i = 0; i < n; i++) d[i] = f();
    for (let i = 0; i < zak; i++) nad[i] = f();
    let suma = 0;
    for (let i = 0; i < zak; i++) { const u = i / zak; d[i] = d[i] * Math.sqrt(u) + nad[i] * Math.sqrt(1 - u); }
    for (let i = 0; i < n; i++) suma += d[i] * d[i];
    const wzmocnienie = POZIOM[rodzaj] / (Math.sqrt(suma / n) || 1);
    for (let i = 0; i < n; i++) d[i] = Math.max(-0.9, Math.min(0.9, d[i] * wzmocnienie));
  }
  return b;
}

/** muzyka – moduł z utworzMuzyke() (wspólny kontekst dźwięku i głośność). */
export function utworzDzwieki(muzyka) {
  let grupa = null;                        // bieżące efekty: jeden węzeł na scenę (skok do innej sceny je wycisza)
  let tlo = null;                          // { rodzaj, zrodlo, g }
  const bufory = new Map();
  const ostatnie = [];                     // dla testów
  function zagraj(id, sila = 1) {
    if (!GRAJ[id] || !muzyka.efektyWlaczone()) return;
    const tor = muzyka.tor();
    if (!tor) return;
    if (!grupa || grupa.context !== tor.ctx) { grupa = tor.ctx.createGain(); grupa.connect(tor.efekty); }
    zagrajEfekt(id, klocki(tor.ctx, grupa), tor.ctx.currentTime + 0.03, sila);
    ostatnie.push(id);
    if (ostatnie.length > 200) ostatnie.shift();
  }
  function zgas(w, s) {
    if (!w) return;
    const c = w.g.context;
    w.g.gain.cancelScheduledValues(c.currentTime);
    w.g.gain.setTargetAtTime(0, c.currentTime, s / 3);
    setTimeout(() => { try { w.zrodlo?.stop(); w.g.disconnect(); } catch { /* już zatrzymane */ } }, s * 1000 + 300);
  }
  return {
    efekt: (id, sila) => zagraj(id, sila),
    /** Dźwięk pojawienia się symbolu – zależny od grupy symbolu w katalogu mapy (wojsko / represje, polityka, reszta). */
    symbol(grupaSymbolu) {
      zagraj(['wojsko', 'represje'].includes(grupaSymbolu) ? 'symbol-wojsko' : grupaSymbolu === 'polityka' ? 'symbol-polityka' : 'symbol-inne', 0.7);
    },
    /** Odgłosy tła: rodzaj albo null; ten sam rodzaj gra dalej bez przerwy. */
    odglosy(rodzaj) {
      if (!czyOdglos(rodzaj) || !muzyka.efektyWlaczone()) rodzaj = null;
      if ((tlo?.rodzaj ?? null) === rodzaj) return;
      zgas(tlo, 1.6);
      tlo = null;
      const tor = rodzaj && muzyka.tor();
      if (!tor) return;
      if (!bufory.has(rodzaj)) bufory.set(rodzaj, nagranieTla(tor.ctx, rodzaj));
      const g = tor.ctx.createGain(), zrodlo = tor.ctx.createBufferSource();
      g.gain.setValueAtTime(0, tor.ctx.currentTime);
      g.gain.linearRampToValueAtTime(1, tor.ctx.currentTime + 1.5);
      zrodlo.buffer = bufory.get(rodzaj);
      zrodlo.loop = true;
      zrodlo.connect(g).connect(tor.efekty);
      zrodlo.start();
      tlo = { rodzaj, zrodlo, g };
    },
    /** Skok do innej sceny albo koniec: wycisza trwające efekty (wszystko = także odgłosy tła). */
    stop(wszystko = false) {
      zgas(grupa && { g: grupa }, 0.25);
      grupa = null;
      if (wszystko) { zgas(tlo, 0.6); tlo = null; }
    },
    /** Dla testów. */
    stan: () => ({ odglosy: tlo?.rodzaj ?? null, ostatnie: [...ostatnie] })
  };
}

/** Dla testów i strojenia: głośność efektu albo odgłosu (RMS najgłośniejszej ćwierci sekundy i szczyt). */
export async function analizaDzwieku(id) {
  const sr = 22050, sekundy = czyOdglos(id) ? PETLA : 7;
  const c = new OfflineAudioContext(1, sr * sekundy, sr);
  if (czyOdglos(id)) { const s = c.createBufferSource(); s.buffer = nagranieTla(c, id); s.connect(c.destination); s.start(); }
  else zagrajEfekt(id, klocki(c, c.destination), 0.05, 1);
  const d = (await c.startRendering()).getChannelData(0);
  let szczyt = 0, maks = 0, koniec = 0;
  for (let i = 0; i < d.length; i += sr / 4 | 0) {
    let q = 0;
    const n = Math.min(d.length, i + (sr / 4 | 0));
    for (let j = i; j < n; j++) { q += d[j] * d[j]; szczyt = Math.max(szczyt, Math.abs(d[j])); }
    const r = Math.sqrt(q / (n - i));
    maks = Math.max(maks, r);
    if (r > 0.004) koniec = n / sr;
  }
  return { id, rms: +maks.toFixed(3), szczyt: +szczyt.toFixed(3), koniec: +koniec.toFixed(1), zle: d.some(x => !Number.isFinite(x)) };
}
