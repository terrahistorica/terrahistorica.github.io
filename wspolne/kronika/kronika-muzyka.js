// Studio – „Kronika”: muzyka w tle.
//
// Pole "muzyka" w pliku kroniki:
//   • rodzaj muzyki wbudowanej (lista STYLE_MUZYKI) – muzyka tworzona na bieżąco przez przeglądarkę (Web Audio API),
//     bez plików i licencji – to własne, proste kompozycje:
//       "wbudowana" (domyślnie) – spokojna, filmowa: powolne akordy d-moll, bas, „fortepian”, cichy bęben;
//       "marsz"    – marsz wojenny: werbel, wielki bęben, kotły, blacha i melodia trąbek;
//       "bitwa"    – szybka i agresywna: bębny taiko, ostinato niskich smyczków, uderzenia blachy w rytmie 3-3-2;
//       "napiecie" – napięcie przed bitwą: pulsujący bas, tykanie, dysonansowe tło, narastający werbel;
//       "epicka"   – mroczna, podniosła: chór, kotły, bębny i powolny temat waltorni;
//   • ścieżka pliku z folderu projektu, np. "studio/kroniki/muzyka/moja.mp3" – odtwarzany w pętli,
//   • false – bez muzyki.
// Muzyka idzie razem z kroniką: pauza ⏸ ją zatrzymuje, pauza od ruchu myszy tylko przycisza, koniec – wycisza.
// Głośność i wyciszenie (przycisk 🔊 na pasku kroniki) są zapamiętane w przeglądarce.

const KLUCZ_GLOSNOSCI = 'studio:kronika-glosnosc';
const KLUCZ_WYCISZENIA = 'studio:kronika-wycisz';

/** Rodzaje muzyki wbudowanej (kolejność = lista w edytorze). */
export const STYLE_MUZYKI = [
  { id: 'wbudowana', nazwa: 'spokojna, filmowa' },
  { id: 'marsz', nazwa: 'marsz wojenny' },
  { id: 'bitwa', nazwa: 'bitwa – szybka, agresywna' },
  { id: 'napiecie', nazwa: 'napięcie przed bitwą' },
  { id: 'epicka', nazwa: 'epicka – mroczna, podniosła' }
];
export const czyStylMuzyki = m => STYLE_MUZYKI.some(s => s.id === m);

const hz = m => 440 * 2 ** ((m - 69) / 12);

// ---------- akordy (MIDI; pierwszy dźwięk = bas) ----------
const A_ = {
  Dm: [38, 50, 53, 57], Bb: [34, 50, 53, 58], A: [33, 49, 52, 57], Gm: [31, 50, 55, 58], C: [36, 48, 52, 55],
  Eb: [39, 51, 55, 58], F: [41, 48, 53, 57]
};

// ---------- spokojna (akordy co 8 s) ----------
const AKORD = 8;
const POSTEP = [[38, 50, 53, 57, 62], [34, 50, 53, 58, 62], [41, 48, 53, 57, 60], [36, 48, 52, 55, 60],
  [38, 50, 53, 57, 62], [43, 50, 55, 58, 62], [34, 50, 53, 58, 65], [33, 49, 52, 57, 61]];
const MOTYW = [[0, 0.25, 74], [0, 0.6, 72], [1, 0.3, 70], [1, 0.7, 69], [2, 0.25, 72], [2, 0.55, 69], [3, 0.4, 67],
  [4, 0.25, 74], [4, 0.55, 77], [5, 0.3, 74], [5, 0.7, 70], [6, 0.35, 69], [7, 0.3, 73], [7, 0.65, 76]];

// ---------- style rytmiczne: 8 taktów po 16 szesnastek ----------
// krok(s, n, o, t, I): s – szesnastka w takcie (0–15), n – takt (0–7), o – obieg pętli, t – czas, I – instrumenty
const STYLE = {
  marsz: {
    bpm: 100, poglos: 0.32, glos: 1,
    takty: ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'A', 'Dm'],
    melodia: [[[0, 62, 6], [6, 62, 2], [8, 65, 4], [12, 69, 4]], [[0, 69, 6], [6, 67, 2], [8, 65, 4], [12, 64, 4]],
      [[0, 65, 6], [6, 62, 2], [8, 58, 8]], [[0, 61, 6], [6, 64, 2], [8, 69, 8]], [[0, 62, 6], [6, 62, 2], [8, 65, 4], [12, 69, 4]],
      [[0, 70, 6], [6, 69, 2], [8, 67, 4], [12, 65, 4]], [[0, 64, 6], [6, 65, 2], [8, 67, 4], [12, 61, 4]], [[0, 62, 12]]],
    krok(s, n, o, t, I, a, dt) {
      const [b, ...ak] = A_[a];
      const W = [1, 0, 0.35, 0.35, 0.7, 0, 0.5, 0, 0.9, 0, 0.35, 0.35, 0.7, 0, 0.5, 0.3];
      if (n % 4 === 3 && s >= 8) I.werbel(t, 0.3 + 0.6 * (s - 8) / 7);                 // werbel: tremolo przed nową frazą
      else if (W[s]) I.werbel(t, W[s]);
      if (s === 0 || s === 8) I.beben(t, s ? 0.75 : 1, 48);
      if (s === 0) I.kotly(t, b + 12, 0.9);
      if (s === 8 && n % 2) I.kotly(t, b + 19, 0.55);
      if (s % 2 === 0) I.smyczki(t, b + 12, dt * 1.4, s % 8 === 0 ? 0.9 : 0.6);       // ósemki niskich smyczków
      if (s === 0) I.blacha(t, ak, dt * 6, 0.75);
      if (s === 8) I.blacha(t, ak, dt * 3.5, 0.55);
      if (o >= 1 || n >= 4) for (const [k, m, d] of this.melodia[n]) if (k === s) I.trabka(t, m + 12, dt * d * 0.92, 0.7);
      if (s === 0 && n === 0) I.talerz(t, 0.9);
    }
  },
  bitwa: {
    bpm: 144, poglos: 0.25, glos: 0.75,
    takty: ['Dm', 'Dm', 'Eb', 'Eb', 'Bb', 'C', 'Dm', 'A'],
    melodia: [[[0, 69, 8], [8, 70, 8]], [[0, 69, 16]], [[0, 70, 8], [8, 67, 8]], [[0, 67, 16]], [[0, 65, 8], [8, 67, 8]],
      [[0, 64, 16]], [[0, 62, 8], [8, 65, 8]], [[0, 64, 8], [8, 61, 8]]],
    krok(s, n, o, t, I, a, dt) {
      const [b, ...ak] = A_[a];
      const T = [1, 0, 0, 0.5, 0, 0, 0.8, 0, 1, 0, 0.5, 0.5, 0, 0.7, 0, 0.7];
      if (T[s]) I.beben(t, T[s], 52);
      if (n === 7 && s >= 8) I.werbel(t, 0.4 + 0.55 * (s - 8) / 7);
      else if (s === 4 || s === 12) I.werbel(t, 0.95);
      const akcent = [0, 3, 6, 8, 11, 14].includes(s);
      I.smyczki(t, b + 12 + (s === 6 || s === 14 ? 12 : s === 11 ? 7 : 0), dt * 0.9, akcent ? 1 : 0.45);   // szesnastki 3-3-2
      if (n % 2 === 0 && [0, 3, 6].includes(s)) I.blacha(t, ak, dt * 1.6, 1);
      if (n % 2 === 1 && [0, 3, 6, 10].includes(s)) I.blacha(t, ak, dt * 1.3, 0.8);
      if (n === 7 && s === 8) I.blacha(t, ak, dt * 8, 0.9, 0.25);
      if (s === 0) I.pad(t, ak.map(m => m + 12), dt * 16, 0.6);
      if (o >= 1) for (const [k, m, d] of this.melodia[n]) if (k === s) I.trabka(t, m + 12, dt * d * 0.95, 0.75);
      if (s === 0 && n % 4 === 0) I.talerz(t, 1);
    }
  },
  napiecie: {
    bpm: 84, poglos: 0.45, glos: 1.45,
    takty: ['Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'Dm'],
    krok(s, n, o, t, I, a, dt) {
      const ile = (n * 16 + s) / 128;
      if (s % 2 === 0) I.puls(t, s % 8 === 6 ? 39 : 38, dt * 1.5, 0.85, 260 + 1300 * ile);   // pulsujący bas, filtr się otwiera
      if (s % 4 === 0) I.tik(t, 0.7); else if (s % 2 === 0) I.tik(t, 0.3);
      if (s === 0 && n % 2 === 0) I.beben(t, 1, 40);
      if (s === 0 && n % 4 === 0) I.pad(t, [50, 51, 57, 62], dt * 64, 0.9);                   // dysonans: D, Es, A
      if (s === 8 && (n === 3 || n === 7)) I.kotly(t, 50, 0.8);
      if (n === 7) I.werbel(t, 0.12 + 0.75 * s / 15);
      if (s === 0 && n === 0 && o >= 1) I.talerz(t, 0.8);
    }
  },
  epicka: {
    bpm: 76, poglos: 0.55, glos: 0.8,
    takty: ['Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'A', 'A'],
    melodia: [[[0, 62, 8], [8, 65, 4], [12, 69, 4]], [[0, 70, 12], [12, 69, 4]], [[0, 65, 8], [8, 69, 8]], [[0, 67, 16]],
      [[0, 67, 8], [8, 70, 4], [12, 74, 4]], [[0, 74, 8], [8, 72, 4], [12, 70, 4]], [[0, 69, 16]], [[0, 73, 8], [8, 76, 8]]],
    krok(s, n, o, t, I, a, dt) {
      const [b, ...ak] = A_[a];
      const T = [1, 0, 0, 0, 0, 0, 0.6, 0, 0.9, 0, 0, 0, 0, 0, 0.5, 0.5];
      if (T[s]) I.beben(t, T[s], 46);
      if (s === 0) { I.chor(t, ak.map(m => m + 12), dt * 16 + 0.2, 1); I.basSmyczki(t, b, dt * 16, 0.9); I.kotly(t, b + 12, 0.9); }
      if ((n === 3 || n === 7) && s >= 12) I.kotly(t, b + 12, 0.3 + 0.12 * (s - 12));
      for (const [k, m, d] of this.melodia[n]) if (k === s) I.waltornia(t, m - (o === 0 ? 12 : 0), dt * d, 0.85);
      if (s === 0 && n % 4 === 0) I.talerz(t, 0.8);
    }
  }
};

export function utworzMuzyke() {
  let ctx = null, glowny = null, wejscie = null, mokro = null, sesja = null;
  let audio = null, timer = null, nastepny = 0, nrAkordu = 0, styl = null, krokNr = 0;
  let glosnosc = Math.min(1, Math.max(0, Number(localStorage.getItem(KLUCZ_GLOSNOSCI) ?? 0.6)));
  let wyciszona = localStorage.getItem(KLUCZ_WYCISZENIA) === '1';
  let tryb = 'stop';                              // gra | cicho (pauza od ruchu myszy) | pauza | stop
  let film = false;                               // w kronice gra film z dźwiękiem – muzyka prawie cichnie
  const nasluch = new Set();

  const gra = () => tryb !== 'stop';
  const cel = () => (wyciszona || tryb === 'pauza' || tryb === 'stop' ? 0 : glosnosc * (tryb === 'cicho' ? 0.35 : 1) * (film ? 0.12 : 1));
  function ustawGlos(czasZmiany = 0.6) {
    if (!glowny) return;
    glowny.gain.cancelScheduledValues(ctx.currentTime);
    glowny.gain.setTargetAtTime(cel() * 0.9, ctx.currentTime, czasZmiany / 3);
  }
  const powiadom = () => nasluch.forEach(f => f());

  function zbuduj() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    glowny = ctx.createGain();
    glowny.gain.value = 0;
    ({ wejscie, mokro } = lancuch(ctx, glowny));
    glowny.connect(ctx.destination);
    // przeglądarka może nie pozwolić na dźwięk bez kliknięcia (np. kronika ruszyła sama po przeładowaniu)
    const odblokuj = () => { if (ctx?.state === 'suspended' && (tryb === 'gra' || tryb === 'cicho')) ctx.resume(); };
    document.addEventListener('pointerdown', odblokuj, { capture: true });
    document.addEventListener('keydown', odblokuj, { capture: true });
  }

  /** Kolejne dźwięki do ~1,2 s naprzód (zegar przeglądarki gra je dokładnie w czasie). */
  function zaplanuj() {
    const I = instrumenty(ctx, sesja);
    if (styl === 'wbudowana') {
      while (nastepny < ctx.currentTime + 1.5) {
        nrAkordu = spokojnaTakt(I, nastepny, nrAkordu);
        nastepny += AKORD;
      }
      return;
    }
    const S = STYLE[styl], dt = 60 / S.bpm / 4;
    while (nastepny < ctx.currentTime + 1.2) {
      const s = krokNr % 16, n = Math.floor(krokNr / 16) % 8, o = Math.floor(krokNr / 128);
      S.krok(s, n, o, nastepny, I, S.takty[n], dt);
      nastepny += dt;
      krokNr++;
    }
  }

  // ---------- sterowanie ----------
  function stopZrodla() {
    clearInterval(timer);
    timer = null;
    if (sesja) { try { sesja.disconnect(); } catch { /* już odłączona */ } sesja = null; }   // także dźwięki zaplanowane naprzód
    if (audio) { audio.pause(); audio.src = ''; audio = null; }
    styl = null;
  }

  return {
    /** Start: rodzaj muzyki wbudowanej (STYLE_MUZYKI) | false | adres pliku (blob: albo http). */
    async start(rodzaj) {
      this.stop(true);
      if (!rodzaj) return;
      if (!ctx) zbuduj();
      tryb = 'gra';
      if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
      if (tryb === 'stop') return;
      if (czyStylMuzyki(rodzaj)) {
        styl = rodzaj;
        sesja = ctx.createGain();
        sesja.gain.value = STYLE[rodzaj]?.glos ?? 1;
        sesja.connect(wejscie);
        mokro.gain.value = STYLE[rodzaj]?.poglos ?? 0.5;
        nastepny = ctx.currentTime + 0.1;
        nrAkordu = 0;
        krokNr = 0;
        zaplanuj();
        timer = setInterval(zaplanuj, 200);
      } else {
        audio = new Audio(rodzaj);
        audio.loop = true;
        ctx.createMediaElementSource(audio).connect(glowny);      // plik bez pogłosu, ta sama głośność
        audio.play().catch(() => {});
      }
      ustawGlos(czyStylMuzyki(rodzaj) && rodzaj !== 'wbudowana' ? 0.6 : 2.5);
      powiadom();
    },
    /** Pauza ⏸: wyciszenie i zatrzymanie (czas muzyki stoi). */
    pauza() {
      if (!ctx || !gra()) return;
      tryb = 'pauza';
      ustawGlos(0.4);
      const c = ctx;
      setTimeout(() => { if (c === ctx && tryb === 'pauza') { c.suspend(); audio?.pause(); } }, 600);
    },
    /** Gra dalej (po pauzie albo przyciszeniu). */
    wznow() { this.graj('gra'); },
    /** Pauza od ruchu myszy – muzyka cichnie, ale gra. */
    przycisz() { this.graj('cicho'); },
    graj(t) {
      if (!ctx || !gra()) return;
      tryb = t;
      if (ctx.state === 'suspended') ctx.resume();
      if (audio?.paused) audio.play().catch(() => {});
      ustawGlos(t === 'gra' ? 1 : 0.8);
    },
    /** Koniec kroniki albo ✕ – wyciszenie i zatrzymanie. */
    stop(odRazu = false) {
      const byla = tryb;
      tryb = 'stop';
      if (!ctx) return;
      ustawGlos(odRazu ? 0.05 : 2);
      const c = ctx;
      if (odRazu || byla === 'stop') stopZrodla();
      else setTimeout(() => { if (tryb === 'stop' && c === ctx) { stopZrodla(); c.suspend(); } }, 3000);
      powiadom();
    },
    glosnosc: () => glosnosc,
    wyciszona: () => wyciszona,
    gra,
    ustawGlosnosc(v) {
      glosnosc = Math.min(1, Math.max(0, +v || 0));
      localStorage.setItem(KLUCZ_GLOSNOSCI, String(glosnosc));
      if (glosnosc > 0 && wyciszona) { wyciszona = false; localStorage.setItem(KLUCZ_WYCISZENIA, '0'); }
      ustawGlos(0.2);
      powiadom();
    },
    wycisz(w = !wyciszona) {
      wyciszona = !!w;
      localStorage.setItem(KLUCZ_WYCISZENIA, wyciszona ? '1' : '0');
      ustawGlos(0.3);
      powiadom();
    },
    naZmiane(f) { nasluch.add(f); },
    /** Film z dźwiękiem w kronice: muzyka cichnie (true), po filmie wraca (false). */
    film(w) { if (film === !!w) return; film = !!w; ustawGlos(w ? 0.5 : 1.2); },
    /** Dla testów: poziom głośności (0–1), stan dźwięku. */
    stanDzwieku: () => ({ tryb, film, kontekst: ctx?.state ?? null, glos: glowny ? glowny.gain.value : 0, plik: !!audio, wbudowana: !!timer, styl })
  };
}

/** Wspólny tor: wejście → (sucho + pogłos) → kompresor → wyjście. */
function lancuch(c, wyjscie) {
  const kompresor = c.createDynamicsCompressor();
  kompresor.threshold.value = -16;
  kompresor.ratio.value = 4;
  kompresor.connect(wyjscie);
  const wejscie = c.createGain();
  const sucho = c.createGain(); sucho.gain.value = 0.75;
  const mokro = c.createGain(); mokro.gain.value = 0.5;
  const dl = Math.floor(c.sampleRate * 3.8);
  const b = c.createBuffer(2, dl, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k);
    for (let i = 0; i < dl; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / dl) ** 3;
  }
  const rev = c.createConvolver();
  rev.buffer = b;
  wejscie.connect(sucho).connect(kompresor);
  wejscie.connect(rev).connect(mokro).connect(kompresor);
  return { wejscie, mokro };
}

/** Jeden akord muzyki spokojnej (8 s); zwraca numer następnego akordu. */
function spokojnaTakt(I, t, nr) {
  const n = nr % POSTEP.length;
  const [b, ...akord] = POSTEP[n];
  I.pad(t, akord, AKORD, 1, 2.6);
  I.basSmyczki(t, b, AKORD, 1);
  if (n % 2 === 0) I.beben(t, 0.23, 38, true);
  if (nr >= POSTEP.length) for (const [a, u, m] of MOTYW) if (a === n) I.fortepian(t + u * AKORD, m);   // motyw od 2. obiegu
  return nr + 1;
}

// ---------- instrumenty (syntezatory z oscylatorów i szumu) ----------
const szumy = new WeakMap();
function instrumenty(c, wyj) {
  if (!szumy.has(c)) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    szumy.set(c, b);
  }
  const szum = szumy.get(c);
  const osc = (typ, f, t, dl, cel, detune = 0) => {
    const o = c.createOscillator();
    o.type = typ;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = detune;
    o.connect(cel);
    o.start(t);
    o.stop(t + dl);
    return o;
  };
  const wzm = (t, v, atak, zanik, cel = wyj, wyklad = true) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + atak);
    if (wyklad) g.gain.exponentialRampToValueAtTime(0.0001, t + atak + zanik);
    g.connect(cel);
    return g;
  };
  const filtr = (typ, f, q, cel) => { const x = c.createBiquadFilter(); x.type = typ; x.frequency.value = f; x.Q.value = q; x.connect(cel); return x; };
  const szumZ = (t, dl, cel) => { const s = c.createBufferSource(); s.buffer = szum; s.connect(cel); s.start(t, Math.random() * 1.5); s.stop(t + dl); };

  return {
    /** Wielki bęben / taiko: opadający ton + trzask. */
    beben(t, v, f0 = 50, miekki = false) {
      const g = wzm(t, 0.95 * v, 0.004, miekki ? 1.4 : 0.7);
      const o = osc('sine', f0 * 2.4, t, 1.5, g);
      o.frequency.exponentialRampToValueAtTime(f0, t + 0.13);
      if (!miekki) szumZ(t, 0.05, filtr('lowpass', 1400, 0.7, wzm(t, 0.35 * v, 0.002, 0.05)));
    },
    /** Werbel: szum (sprężyny) + krótki ton korpusu. */
    werbel(t, v) {
      szumZ(t, 0.25, filtr('highpass', 1100, 0.8, wzm(t, 0.42 * v, 0.002, 0.17)));
      osc('triangle', 190, t, 0.12, wzm(t, 0.28 * v, 0.002, 0.08));
    },
    /** Talerz: długi, jasny szum. */
    talerz(t, v) { szumZ(t, 2.4, filtr('highpass', 5500, 0.5, wzm(t, 0.16 * v, 0.004, 2.2))); },
    /** Tykanie (napięcie). */
    tik(t, v) { szumZ(t, 0.04, filtr('bandpass', 3600, 9, wzm(t, 0.35 * v, 0.001, 0.035))); },
    /** Kotły: ton z lekkim opadaniem, przytłumiony. */
    kotly(t, m, v) {
      const lp = filtr('lowpass', 900, 0.6, wzm(t, 0.5 * v, 0.006, 1.8));
      for (const [typ, mn] of [['sine', 1], ['triangle', 1.5]]) {
        const o = osc(typ, hz(m) * mn * 1.03, t, 2, lp);
        o.frequency.exponentialRampToValueAtTime(hz(m) * mn, t + 0.25);
      }
    },
    /** Blacha (puzony / rogi): akord piłokształtny z otwierającym się filtrem. */
    blacha(t, nuty, dl, v, atak = 0.03) {
      for (const m of nuty) {
        const g = wzm(t, 0.055 * v, atak, 0, wyj, false);
        g.gain.setValueAtTime(0.055 * v, t + dl);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dl + 0.18);
        const f = filtr('lowpass', 300, 1.2, g);
        f.frequency.setValueAtTime(300, t);
        f.frequency.linearRampToValueAtTime(600 + 2400 * v, t + atak + 0.05);
        f.frequency.exponentialRampToValueAtTime(1100, t + atak + 0.4);
        for (const d of [-9, 0, 9]) osc('sawtooth', hz(m), t, dl + 0.2, f, d);
      }
    },
    /** Trąbka / róg prowadzący melodię. */
    trabka(t, m, dl, v) {
      const g = wzm(t, 0.09 * v, 0.04, 0, wyj, false);
      g.gain.setValueAtTime(0.09 * v, t + dl);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dl + 0.12);
      const f = filtr('lowpass', 900, 2, g);
      f.frequency.linearRampToValueAtTime(3200, t + 0.06);
      f.frequency.exponentialRampToValueAtTime(1800, t + 0.3);
      for (const d of [-6, 6]) osc('sawtooth', hz(m), t, dl + 0.15, f, d);
    },
    /** Waltornia: miękka, z wolnym narastaniem. */
    waltornia(t, m, dl, v) {
      const g = wzm(t, 0.1 * v, 0.18, 0, wyj, false);
      g.gain.setValueAtTime(0.1 * v, t + dl - 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dl + 0.4);
      const f = filtr('lowpass', 1300, 1, g);
      for (const d of [-5, 5]) osc('sawtooth', hz(m), t, dl + 0.45, f, d);
      osc('triangle', hz(m) / 2, t, dl + 0.45, f);
    },
    /** Niskie smyczki staccato (ostinato). */
    smyczki(t, m, dl, v) {
      const f = filtr('lowpass', 1200, 2.5, wzm(t, 0.11 * v, 0.006, dl));
      for (const d of [-8, 8]) osc('sawtooth', hz(m), t, dl + 0.05, f, d);
      osc('square', hz(m) / 2, t, dl + 0.05, filtr('lowpass', 500, 0.7, wzm(t, 0.05 * v, 0.006, dl)));
    },
    /** Pulsujący bas z filtrem (napięcie). */
    puls(t, m, dl, v, odciecie) {
      const f = filtr('lowpass', odciecie, 6, wzm(t, 0.13 * v, 0.008, dl));
      for (const d of [-10, 10]) osc('sawtooth', hz(m), t, dl + 0.05, f, d);
    },
    /** Smyczkowe tło (pad). */
    pad(t, nuty, dl, v, atak = 1.2) {
      for (const m of nuty) {
        const g = wzm(t, 0.045 * v, atak, 0, wyj, false);
        g.gain.setValueAtTime(0.045 * v, t + Math.max(atak, dl - 1.2));
        g.gain.linearRampToValueAtTime(0.0001, t + dl + 2);
        const f = filtr('lowpass', 800, 0.4, g);
        f.frequency.linearRampToValueAtTime(1150, t + dl / 2);
        f.frequency.linearRampToValueAtTime(800, t + dl);
        for (const d of [-7, 6]) osc('sawtooth', hz(m), t, dl + 2.1, f, d);
      }
    },
    /** Chór („aa”): piłokształtne przez dwa formanty. */
    chor(t, nuty, dl, v) {
      for (const m of nuty) {
        const g = wzm(t, 0.09 * v, 0.7, 0, wyj, false);
        g.gain.setValueAtTime(0.09 * v, t + dl - 0.4);
        g.gain.linearRampToValueAtTime(0.0001, t + dl + 1.2);
        const f1 = filtr('bandpass', 730, 5, g), f2 = filtr('bandpass', 1090, 7, g);
        for (const d of [-12, 0, 12]) { osc('sawtooth', hz(m), t, dl + 1.3, f1, d); osc('sawtooth', hz(m), t, dl + 1.3, f2, d); }
      }
    },
    /** Niski, długi bas smyczkowy. */
    basSmyczki(t, m, dl, v) {
      const g = wzm(t, 0.16 * v, 1.2, 0, wyj, false);
      g.gain.setValueAtTime(0.16 * v, t + dl - 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t + dl + 1);
      osc('sine', hz(m), t, dl + 1.1, g);
    },
    /** „Fortepian” (spokojna). */
    fortepian(t, m) {
      for (const [typ, mn, gl] of [['triangle', 1, 0.07], ['sine', 2, 0.025]]) osc(typ, hz(m) * mn, t, 3.3, wzm(t, gl, 0.015, 3.2));
    }
  };
}

/**
 * Dla testów i strojenia: wyrenderowanie stylu „na sucho” (OfflineAudioContext) – zwraca głośność (RMS i szczyt)
 * oraz głośność w kolejnych sekundach.
 */
export async function analizaStylu(rodzaj, sekundy = 12) {
  const sr = 22050;
  const c = new OfflineAudioContext(2, sr * sekundy, sr);
  const { wejscie, mokro } = lancuch(c, c.destination);
  const sesja = c.createGain();
  sesja.gain.value = (STYLE[rodzaj]?.glos ?? 1) * 0.9 * 0.6;            // jak w kronice przy głośności 0,6
  sesja.connect(wejscie);
  mokro.gain.value = STYLE[rodzaj]?.poglos ?? 0.5;
  const I = instrumenty(c, sesja);
  if (rodzaj === 'wbudowana') { let nr = 0; for (let t = 0.05; t < sekundy; t += AKORD) nr = spokojnaTakt(I, t, nr); }
  else {
    const S = STYLE[rodzaj], dt = 60 / S.bpm / 4;
    for (let k = 0, t = 0.05; t < sekundy; k++, t += dt) S.krok(k % 16, Math.floor(k / 16) % 8, Math.floor(k / 128), t, I, S.takty[Math.floor(k / 16) % 8], dt);
  }
  const b = await c.startRendering();
  const d = b.getChannelData(0);
  let suma = 0, szczyt = 0;
  const naSekunde = [];
  for (let s = 0; s < sekundy; s++) {
    let x = 0;
    for (let i = s * sr; i < (s + 1) * sr; i++) { x += d[i] * d[i]; suma += d[i] * d[i]; szczyt = Math.max(szczyt, Math.abs(d[i])); }
    naSekunde.push(+Math.sqrt(x / sr).toFixed(3));
  }
  return { rms: +Math.sqrt(suma / d.length).toFixed(3), szczyt: +szczyt.toFixed(3), naSekunde };
}
