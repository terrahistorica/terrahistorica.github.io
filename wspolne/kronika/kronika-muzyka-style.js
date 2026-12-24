// Studio – „Kronika”: dodatkowe rodzaje muzyki wbudowanej (smutek, walka, zwycięstwo, polityka, spokojne tło).
//
// To własne, proste kompozycje grane na żywo przez przeglądarkę – bez plików i licencji. Każdy rodzaj to 8 taktów po
// 16 szesnastek, granych w kółko (kronika-muzyka.js → zaplanuj):
//   bpm – tempo, poglos – ile pogłosu (0–1), glos – wyrównanie głośności między rodzajami, takty – 8 akordów [bas, dźwięki…] (MIDI),
//   krok(s, n, o, t, I, a, dt) – s: szesnastka w takcie (0–15), n: takt (0–7), o: obieg pętli, t: czas, I: instrumenty, a: akord, dt: długość szesnastki.
// Melodia to lista taktów, a takt to lista [szesnastka, dźwięk, długość w szesnastkach].

const graj = (melodia, s, n, f) => { for (const [k, m, d] of melodia[n] ?? []) if (k === s) f(m, d); };
const wyzej = (a, o = 12) => a.map(m => m + o);

export const STYLE_DODATKOWE = {
  // ---------- smutek i żałoba ----------
  zalobna: {
    bpm: 54, poglos: 0.6, glos: 1,
    takty: [[31, 50, 55, 58], [27, 51, 55, 58], [36, 48, 51, 55], [38, 50, 54, 57], [31, 50, 55, 58], [34, 50, 53, 58], [36, 48, 51, 55], [38, 50, 54, 57]],
    melodia: [[[0, 74, 8], [8, 72, 4], [12, 70, 4]], [[0, 70, 12], [12, 67, 4]], [[0, 72, 6], [6, 70, 2], [8, 67, 8]], [[0, 69, 16]],
      [[0, 74, 8], [8, 77, 8]], [[0, 77, 6], [6, 74, 2], [8, 70, 8]], [[0, 72, 8], [8, 70, 4], [12, 67, 4]], [[0, 69, 8], [8, 66, 8]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0) { I.pad(t, a.slice(1), dt * 16, 1, 1.4); I.basSmyczki(t, a[0] + 12, dt * 16, 0.6); }
      if (s === 0 && n % 2 === 0) I.dzwon(t, 55, 0.9);
      if (s === 0) I.beben(t, 0.45, 42, true);
      if (s === 6 || s === 8) I.beben(t, 0.22, 42, true);
      graj(this.melodia, s, n, (m, d) => I.skrzypce(t, m - (o % 2 ? 0 : 12), dt * d, 0.9));
    }
  },
  okupacja: {
    bpm: 60, poglos: 0.7, glos: 1,
    takty: [[28, 52, 55, 59], [28, 52, 55, 59], [28, 52, 53, 59], [28, 52, 53, 59], [33, 52, 57, 60], [33, 52, 57, 60], [35, 51, 54, 59], [28, 52, 55, 59]],
    melodia: [[[4, 71, 6]], [[8, 67, 6]], [[4, 65, 8]], [], [[4, 72, 4], [10, 71, 6]], [[8, 69, 8]], [[4, 66, 8]], []],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0 && n % 2 === 0) { I.dron(t, a[0], dt * 32, 0.9); I.wiatr(t, dt * 32, 0.8); }
      if (s === 0 && n % 2 === 0) I.pad(t, a.slice(1), dt * 30, 0.55, 3);
      if (s % 4 === 0) I.krokButow(t, s % 8 === 0 ? 0.5 : 0.38);                    // odległy marsz straży
      if (s === 0 && n === 3) I.dzwon(t, 47, 0.45);
      graj(this.melodia, s, n, (m, d) => I.klawisz(t, m, 0.6, dt * d + 1.5));
    }
  },
  fortepian: {
    bpm: 66, poglos: 0.5, glos: 2.5,
    takty: [[45, 57, 60, 64], [41, 57, 60, 65], [36, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [38, 57, 62, 65], [40, 56, 59, 64], [45, 57, 60, 64]],
    melodia: [[[0, 76, 6], [6, 74, 2], [8, 72, 8]], [[0, 69, 12], [12, 72, 4]], [[0, 71, 6], [6, 72, 2], [8, 67, 8]], [[0, 74, 16]],
      [[0, 76, 6], [6, 77, 2], [8, 76, 8]], [[0, 74, 8], [8, 77, 8]], [[0, 76, 8], [8, 71, 8]], [[0, 69, 16]]],
    krok(s, n, o, t, I, a, dt) {
      if (s % 2 === 0) { const w = [a[0], a[1], a[2], a[3], a[2] + (n % 2 ? 12 : 0), a[3], a[2], a[1]]; I.klawisz(t, w[s / 2], s ? 0.42 : 0.62, 1.8); }
      if (o || n >= 4) graj(this.melodia, s, n, (m, d) => I.klawisz(t, m, 0.85, dt * d + 1.6));
      if (s === 0 && o >= 1) I.pad(t, a.slice(1), dt * 16, 0.35, 1.8);
    }
  },

  // ---------- walka i ruch ----------
  natarcie: {
    bpm: 152, poglos: 0.22, glos: 0.7,
    takty: [[28, 52, 55, 59], [28, 52, 55, 59], [36, 52, 55, 60], [38, 54, 57, 62], [28, 52, 55, 59], [31, 50, 55, 59], [33, 52, 57, 60], [35, 51, 54, 59]],
    melodia: [[[0, 76, 6], [6, 74, 2], [8, 71, 8]], [[0, 67, 8], [8, 71, 8]], [[0, 72, 12], [12, 74, 4]], [[0, 74, 8], [8, 78, 8]],
      [[0, 79, 6], [6, 78, 2], [8, 76, 8]], [[0, 74, 8], [8, 71, 8]], [[0, 72, 8], [8, 76, 8]], [[0, 75, 16]]],
    krok(s, n, o, t, I, a, dt) {
      if (s % 4 === 0) I.beben(t, s ? 0.75 : 1, 54);
      if (s % 4 === 2) I.smyczki(t, a[0] + 24, dt * 1.4, 0.7);
      I.smyczki(t, a[0] + 12 + [0, 0, 7, 0, 12, 0, 7, 0][s % 8], dt * 0.85, s % 4 === 0 ? 0.95 : 0.5);   // galop niskich smyczków
      I.szmer(t, s % 4 === 2 ? 0.7 : 0.35);
      if (s === 4 || s === 12) I.werbel(t, 0.85);
      if (n % 4 === 3 && s >= 10) I.werbel(t, 0.35 + 0.1 * (s - 10));
      if (n % 2 === 0 && (s === 0 || s === 6)) I.blacha(t, a.slice(1), dt * 2.6, 0.8);
      if (o >= 1) graj(this.melodia, s, n, (m, d) => I.trabka(t, m, dt * d * 0.9, 0.7));
      if (s === 0 && n % 4 === 0) I.talerz(t, 0.8);
    }
  },
  powietrze: {
    bpm: 132, poglos: 0.38, glos: 0.85,
    takty: [[38, 50, 57, 62], [38, 50, 57, 62], [34, 50, 58, 62], [36, 52, 55, 60], [41, 53, 57, 60], [36, 52, 55, 60], [31, 50, 55, 58], [33, 52, 57, 61]],
    melodia: [[[0, 74, 4], [4, 77, 4], [8, 81, 8]], [[0, 79, 4], [4, 77, 4], [8, 76, 8]], [[0, 77, 12], [12, 74, 4]], [[0, 76, 16]],
      [[0, 77, 4], [4, 81, 4], [8, 84, 8]], [[0, 82, 4], [4, 79, 4], [8, 76, 8]], [[0, 74, 8], [8, 82, 8]], [[0, 81, 16]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0 && n % 2 === 0) I.silnik(t, 45 + (n % 4 ? 2 : 0), dt * 32, 0.7);                       // warkot silników
      I.smyczki(t, a[1 + [0, 1, 2, 1][s % 4]] + 12, dt * 0.9, s % 4 === 0 ? 0.8 : 0.42);
      if (s === 0) { I.basSmyczki(t, a[0] + 12, dt * 16, 0.5); I.beben(t, 0.8, 50); }
      if (s === 10) I.beben(t, 0.5, 50);
      if (s % 2 === 0) I.szmer(t, s % 4 ? 0.4 : 0.2);
      if (o || n >= 4) graj(this.melodia, s, n, (m, d) => I.waltornia(t, m - 12, dt * d, 0.95));
      if (o >= 1) graj(this.melodia, s, n, (m, d) => I.trabka(t, m, dt * d * 0.9, 0.42));
      if (s === 0 && n === 0) I.talerz(t, 0.6);
    }
  },
  morze: {
    bpm: 78, poglos: 0.6, glos: 0.95,
    takty: [[36, 51, 55, 60], [34, 50, 53, 58], [32, 51, 56, 60], [31, 50, 55, 59], [36, 51, 55, 60], [29, 53, 56, 60], [31, 50, 55, 59], [36, 51, 55, 60]],
    melodia: [[[0, 60, 10], [10, 62, 2], [12, 63, 4]], [[0, 65, 12], [12, 62, 4]], [[0, 63, 8], [8, 60, 8]], [[0, 62, 16]],
      [[0, 67, 10], [10, 68, 2], [12, 67, 4]], [[0, 65, 8], [8, 68, 8]], [[0, 67, 8], [8, 62, 8]], [[0, 60, 16]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0) { I.fala(t, dt * 16, n % 2 ? 0.55 : 0.85); I.basSmyczki(t, a[0], dt * 16, 1); I.pad(t, a.slice(1), dt * 16, 0.6); }
      if (s % 2 === 0) I.szarpniete(t, a[1 + [0, 1, 2, 1][(s / 2) % 4]] + (s >= 8 ? 12 : 0), 0.5);       // kołysanie
      if (s === 4 && n % 2 === 1) I.sonar(t, 86, 0.6);
      if (s === 0 && n % 4 === 0) I.kotly(t, a[0] + 12, 0.7);
      graj(this.melodia, s, n, (m, d) => I.waltornia(t, m - (o % 2 ? 0 : 12), dt * d, 0.85));
    }
  },
  oblezenie: {
    bpm: 66, poglos: 0.55, glos: 1.25,
    takty: [[26, 50, 53, 57], [26, 50, 51, 57], [34, 50, 53, 58], [33, 49, 52, 57], [26, 50, 53, 57], [31, 50, 55, 58], [27, 51, 55, 58], [33, 49, 52, 57]],
    melodia: [[[0, 69, 8], [8, 68, 8]], [[0, 67, 16]], [[0, 65, 8], [8, 62, 8]], [[0, 64, 16]], [[0, 69, 8], [8, 74, 8]], [[0, 70, 16]], [[0, 67, 8], [8, 63, 8]], [[0, 61, 16]]],
    krok(s, n, o, t, I, a, dt) {
      const ostrzal = [[0, 11], [5], [0, 9, 14], [3], [0, 7], [12], [0, 10], [4, 6, 8]][n];              // artyleria w oddali, nierówno
      if (ostrzal.includes(s)) I.beben(t, s ? 0.55 : 0.85, 34);
      if (s % 4 === 0) I.puls(t, a[0] + 12, dt * 3, 0.55, 420);
      if (s === 0) I.pad(t, a.slice(1), dt * 16, 0.9, 1);
      if (s === 8 && n % 2) I.kotly(t, a[0] + 12, 0.5);
      if (n === 7) I.werbel(t, 0.08 + 0.35 * s / 15);
      if (o || n >= 4) graj(this.melodia, s, n, (m, d) => I.skrzypce(t, m, dt * d, 0.75));
    }
  },

  // ---------- zwycięstwo i nadzieja ----------
  triumf: {
    bpm: 108, poglos: 0.4, glos: 0.72,
    takty: [[38, 50, 54, 57], [38, 50, 54, 57], [31, 50, 55, 59], [33, 52, 57, 61], [35, 50, 54, 59], [31, 50, 55, 59], [33, 52, 57, 61], [38, 50, 54, 57]],
    melodia: [[[0, 74, 3], [3, 74, 1], [4, 78, 4], [8, 81, 8]], [[0, 81, 3], [3, 78, 1], [4, 81, 4], [8, 86, 8]], [[0, 83, 6], [6, 81, 2], [8, 79, 8]], [[0, 81, 12], [12, 76, 4]],
      [[0, 78, 6], [6, 79, 2], [8, 78, 8]], [[0, 79, 4], [4, 83, 4], [8, 86, 8]], [[0, 85, 6], [6, 83, 2], [8, 81, 8]], [[0, 86, 14]]],
    krok(s, n, o, t, I, a, dt) {
      graj(this.melodia, s, n, (m, d) => { I.trabka(t, m, dt * d * 0.92, 0.95); if (o || n >= 4) I.trabka(t, m - 12, dt * d * 0.92, 0.5); });
      if (s === 0 || s === 8) { I.blacha(t, a.slice(1), dt * 6, s ? 0.55 : 0.8); I.beben(t, s ? 0.6 : 0.95, 48); I.kotly(t, a[0] + 12, s ? 0.5 : 0.9); }
      if (n % 4 === 3 ? s >= 8 : [0, 3, 4, 8, 11, 12, 14].includes(s)) I.werbel(t, n % 4 === 3 ? 0.25 + 0.05 * (s - 8) : 0.4);
      if (s === 0) I.pad(t, wyzej(a.slice(1)), dt * 16, 0.5, 0.5);
      if (s === 0 && n % 2 === 0) I.talerz(t, 0.75);
      if (n === 7 && s >= 12) I.kotly(t, 50, 0.3 + 0.15 * (s - 12));
    }
  },
  wyzwolenie: {
    bpm: 116, poglos: 0.36, glos: 1.1,
    takty: [[43, 55, 59, 62], [36, 55, 60, 64], [43, 55, 59, 62], [38, 54, 57, 62], [40, 55, 59, 64], [36, 55, 60, 64], [38, 54, 57, 62], [43, 55, 59, 62]],
    melodia: [[[0, 79, 4], [4, 83, 2], [6, 81, 2], [8, 79, 4], [12, 74, 4]], [[0, 76, 6], [6, 79, 2], [8, 84, 8]], [[0, 83, 4], [4, 86, 2], [6, 83, 2], [8, 79, 8]], [[0, 81, 12], [12, 78, 4]],
      [[0, 79, 4], [4, 83, 4], [8, 88, 8]], [[0, 88, 4], [4, 86, 2], [6, 84, 2], [8, 83, 4], [12, 84, 4]], [[0, 86, 6], [6, 84, 2], [8, 81, 8]], [[0, 79, 12]]],
    krok(s, n, o, t, I, a, dt) {
      if (s % 8 === 0) I.szarpniete(t, a[0] + (s ? 7 : 0), 0.9);
      if (s % 8 === 4) for (const m of a.slice(1)) I.szarpniete(t, m, 0.55);
      if ([0, 4, 6, 8, 12, 14, 15].includes(s)) I.werbel(t, s % 8 === 4 ? 0.32 : 0.16);
      if (s === 0) { I.beben(t, 0.5, 50); I.pad(t, a.slice(1), dt * 16, 0.5, 0.5); }
      graj(this.melodia, s, n, (m, d) => { I.flet(t, m, dt * d * 0.95, 0.9); if (o) I.skrzypce(t, m - 12, dt * d, 0.6); });
      if (o >= 1 && n >= 4) graj(this.melodia, s, n, (m, d) => I.trabka(t, m - 12, dt * d * 0.9, 0.45));
      if (s === 0 && n === 0) I.talerz(t, 0.5);
    }
  },
  hymn: {
    bpm: 70, poglos: 0.6, glos: 0.72,
    takty: [[34, 53, 58, 62], [39, 55, 58, 63], [41, 53, 57, 60], [34, 53, 58, 62], [31, 55, 58, 62], [39, 55, 58, 63], [41, 53, 57, 60], [34, 53, 58, 62]],
    melodia: [[[0, 65, 6], [6, 67, 2], [8, 70, 8]], [[0, 72, 4], [4, 70, 4], [8, 67, 8]], [[0, 69, 6], [6, 70, 2], [8, 72, 8]], [[0, 70, 14]],
      [[0, 74, 6], [6, 72, 2], [8, 70, 8]], [[0, 75, 4], [4, 74, 4], [8, 72, 4], [12, 70, 4]], [[0, 69, 4], [4, 70, 4], [8, 72, 8]], [[0, 70, 14]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0) { I.chor(t, a.slice(1), dt * 16, 0.85); I.basSmyczki(t, a[0], dt * 16, 0.9); }
      if (s === 8) I.basSmyczki(t, a[0] + 7, dt * 8, 0.5);
      graj(this.melodia, s, n, (m, d) => { I.waltornia(t, m - 12, dt * d, 0.95); if (o) I.trabka(t, m, dt * d * 0.95, 0.4); });
      if (s === 0 && n % 4 === 0) { I.kotly(t, a[0] + 12, 0.7); I.talerz(t, 0.45); }
      if (n === 7 && s >= 10) I.kotly(t, 46, 0.2 + 0.1 * (s - 10));
    }
  },
  nadzieja: {
    bpm: 76, poglos: 0.55, glos: 1.35,
    takty: [[36, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [36, 55, 60, 64], [40, 55, 59, 64], [41, 57, 60, 65], [43, 55, 59, 62]],
    melodia: [[[0, 67, 8], [8, 72, 8]], [[0, 74, 12], [12, 71, 4]], [[0, 72, 8], [8, 76, 8]], [[0, 77, 12], [12, 76, 4]], [[0, 79, 8], [8, 76, 8]], [[0, 74, 8], [8, 71, 8]], [[0, 72, 8], [8, 69, 4], [12, 72, 4]], [[0, 74, 16]]],
    krok(s, n, o, t, I, a, dt) {
      if (s % 2 === 0) I.klawisz(t, [a[0] + 12, a[1], a[2], a[3], a[1] + 12, a[3], a[2], a[3]][s / 2], s ? 0.38 : 0.55, 1.7);
      if (s === 0) { I.pad(t, a.slice(1), dt * 16, 0.4 + 0.08 * n, 1.5); I.basSmyczki(t, a[0], dt * 16, 0.6); }
      if (o || n >= 4) graj(this.melodia, s, n, (m, d) => I.skrzypce(t, m, dt * d, 0.8));
      if (o >= 1) graj(this.melodia, s, n, (m, d) => I.waltornia(t, m - 12, dt * d, 0.5));
      if (o >= 1 && s === 0 && n % 4 === 0) I.talerz(t, 0.3);
    }
  },

  // ---------- polityka i tajemnica ----------
  dyplomacja: {
    bpm: 88, poglos: 0.38, glos: 2.2,
    takty: [[35, 54, 59, 62], [31, 55, 59, 62], [40, 52, 55, 59], [30, 54, 58, 61], [35, 54, 59, 62], [38, 54, 57, 62], [31, 55, 59, 62], [30, 54, 58, 61]],
    melodia: [[[0, 71, 4], [6, 74, 2], [8, 73, 6]], [[4, 71, 4], [10, 67, 4]], [[0, 67, 4], [6, 71, 2], [8, 76, 6]], [[0, 73, 10]], [[0, 74, 4], [6, 78, 2], [8, 76, 6]], [[4, 74, 4], [10, 69, 4]], [[0, 71, 4], [4, 74, 4], [8, 79, 6]], [[0, 78, 10]]],
    krok(s, n, o, t, I, a, dt) {
      if (s % 4 === 0) I.tik(t, s ? 0.18 : 0.3);
      if (s === 0 || s === 8) I.szarpniete(t, a[0] + 12, 0.9);
      if ([4, 6, 12, 14].includes(s)) I.szarpniete(t, a[1 + (s / 2) % 3], 0.5);
      if (s === 0) I.pad(t, a.slice(1), dt * 16, 0.45, 1);
      if (o || n >= 4) graj(this.melodia, s, n, (m, d) => I.flet(t, m, dt * d, 0.65));
    }
  },
  wywiad: {
    bpm: 98, poglos: 0.42, glos: 1.8,
    takty: [[38, 53, 57, 60], [38, 53, 57, 60], [43, 53, 58, 62], [38, 53, 57, 60], [34, 53, 56, 62], [33, 52, 55, 61], [38, 53, 57, 60], [33, 52, 55, 61]],
    melodia: [[], [[6, 69, 2], [8, 68, 2], [10, 69, 6]], [], [[6, 72, 2], [8, 69, 2], [10, 65, 6]], [[4, 74, 6]], [[4, 73, 6]], [[6, 69, 2], [8, 72, 2], [10, 74, 6]], [[8, 73, 8]]],
    krok(s, n, o, t, I, a, dt) {
      const bas = [0, null, null, 0, null, null, 3, null, 5, null, null, 6, null, null, 5, 3][s];         // skradający się bas
      if (bas != null) I.szarpniete(t, a[0] + bas, s ? 0.75 : 1);
      if (s % 4 === 2 || s % 8 === 7) I.szmer(t, 0.4);
      if (s === 4 || s === 12) I.tik(t, 0.5);
      if (s === 0 && n % 2 === 0) I.pad(t, a.slice(1), dt * 30, 0.4, 2);
      graj(this.melodia, s, n, (m, d) => I.klawisz(t, m, 0.6, dt * d + 1.2));
      if (o >= 1 && n % 4 === 3 && s === 8) I.kotly(t, a[0] + 12, 0.35);
    }
  },
  'zimna-wojna': {
    bpm: 104, poglos: 0.45, glos: 1.35,
    takty: [[33, 52, 57, 60], [33, 52, 57, 60], [33, 53, 57, 60], [33, 53, 57, 60], [31, 50, 55, 58], [31, 50, 55, 58], [32, 51, 56, 59], [32, 51, 56, 59]],
    krok(s, n, o, t, I, a, dt) {
      const ile = (n * 16 + s) / 128;
      if (s % 2 === 0) I.puls(t, a[0] + 12 + (s === 6 || s === 14 ? 12 : 0), dt * 1.3, 0.7, 300 + 900 * Math.sin(Math.PI * ile));
      if (s === 0 && n % 2 === 0) { I.dron(t, a[0], dt * 32, 0.6); I.pad(t, a.slice(1), dt * 30, 0.6, 2.5); }
      if ((n === 1 || n === 5) && [0, 2, 3, 6, 8, 9, 12].includes(s)) I.pik(t, 88, s % 2 ? dt * 0.5 : dt * 1.2, 0.4);     // sygnał radiowy
      if (n % 4 === 3 && s === 0) I.sonar(t, 81, 0.6);
      if (s % 8 === 4) I.szmer(t, 0.55);
      if (o >= 1 && s === 0) I.beben(t, 0.6, 44);
    }
  },
  zima: {
    bpm: 58, poglos: 0.75, glos: 1.55,
    takty: [[40, 55, 59, 64], [36, 55, 60, 64], [33, 57, 60, 64], [35, 54, 59, 63], [40, 55, 59, 64], [43, 55, 59, 62], [36, 55, 60, 64], [35, 54, 59, 63]],
    melodia: [[[0, 83, 6], [8, 79, 6]], [[4, 76, 8]], [[0, 81, 6], [8, 84, 6]], [[0, 78, 12]], [[0, 88, 6], [8, 83, 6]], [[4, 86, 8]], [[0, 84, 6], [8, 79, 6]], [[0, 78, 12]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0) I.wiatr(t, dt * 16, n % 2 ? 0.7 : 1);
      if (s === 0) { I.pad(t, a.slice(1), dt * 16, 0.55, 2); if (n % 2 === 0) I.basSmyczki(t, a[0], dt * 32, 0.45); }
      if (s % 4 === 2) I.dzwonek(t, a[1 + ((s + n) % 3)] + 24, 0.35);
      graj(this.melodia, s, n, m => I.dzwonek(t, m, 0.9));
      if (o >= 1) graj(this.melodia, s, n, (m, d) => I.skrzypce(t, m - 24, dt * d * 1.2, 0.5));
    }
  },

  // ---------- spokojne tło ----------
  czytanie: {
    bpm: 60, poglos: 0.55, glos: 1.5,
    takty: [[41, 57, 60, 64], [36, 55, 59, 64], [38, 57, 60, 65], [34, 53, 57, 62], [41, 57, 60, 64], [45, 55, 60, 64], [34, 53, 57, 62], [36, 55, 58, 64]],
    melodia: [[[4, 72, 6]], [[8, 71, 6]], [[4, 69, 6]], [[8, 65, 6]], [[4, 76, 6]], [[8, 72, 6]], [[4, 74, 6]], [[8, 67, 6]]],
    krok(s, n, o, t, I, a, dt) {
      if (s === 0) { I.pad(t, a.slice(1), dt * 16, 0.75, 2.2); I.basSmyczki(t, a[0], dt * 16, 0.5); }
      if (s === 0) I.klawisz(t, a[0] + 12, 0.4, 3);
      if (s === 12 && n % 2) I.klawisz(t, a[2], 0.3, 2.5);
      graj(this.melodia, s, n, m => I.klawisz(t, m, 0.5, 3));
    }
  }
};

/** Dodatkowe instrumenty (klocki – z kronika-muzyka.js); dokładane do podstawowych. */
export function instrumentyDodatkowe({ c, osc, wzm, filtr, szumZ, obwiednia }, hz) {
  /** Drżenie dźwięku (vibrato) – zaczyna się chwilę po ataku, jak na żywym instrumencie. */
  const drzenie = (oscylatory, t, dl, ile, tempo = 5.2) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(ile, t + Math.min(0.5, dl * 0.6));
    osc('sine', tempo, t, dl, g);
    for (const o of oscylatory) g.connect(o.detune);
  };
  return {
    /** Dzwon kościelny: nieharmoniczne składowe, długie wybrzmienie. */
    dzwon(t, m, v) {
      for (const [mn, gl, dl] of [[0.5, 0.5, 6], [1, 0.8, 5], [1.19, 0.4, 3.6], [1.5, 0.28, 3], [2, 0.45, 2.6], [2.74, 0.2, 1.6], [3.76, 0.12, 1]]) osc('sine', hz(m) * mn, t, dl + 0.1, wzm(t, 0.13 * v * gl, 0.006, dl));
    },
    /** Dzwonki (celesta): wysoki, krótki, szklany dźwięk. */
    dzwonek(t, m, v) { for (const [mn, gl, dl] of [[1, 1, 1.9], [3.01, 0.22, 0.6], [5.4, 0.08, 0.25]]) osc('sine', hz(m) * mn, t, dl + 0.1, wzm(t, 0.055 * v * gl, 0.003, dl)); },
    /** Fortepian: miękkie uderzenie, wysokie tony gasną szybciej. */
    klawisz(t, m, v, dl = 2.5) {
      const zanik = Math.min(dl, 5 * 2 ** ((48 - m) / 24) + 0.6), f = filtr('lowpass', 900 + 3200 * v, 0.4, wzm(t, 0.16 * v, 0.006, zanik));
      for (const [typ, mn, gl] of [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3, 0.12], ['sine', 4.02, 0.06]]) { const g = c.createGain(); g.gain.value = gl; g.connect(f); osc(typ, hz(m) * mn, t, zanik + 0.1, g); }
    },
    /** Szarpnięta struna (pizzicato, harfa). */
    szarpniete(t, m, v) {
      const f = filtr('lowpass', 2600, 1, wzm(t, 0.17 * v, 0.004, 0.55));
      f.frequency.setValueAtTime(2600, t);
      f.frequency.exponentialRampToValueAtTime(380, t + 0.3);
      osc('sawtooth', hz(m), t, 0.6, f);
      osc('triangle', hz(m), t, 0.6, f);
    },
    /** Skrzypce / wiolonczela solo: powolny atak i drżenie. */
    skrzypce(t, m, dl, v) {
      const g = obwiednia(t, dl + 0.3, 0.062 * v, Math.min(0.28, dl * 0.35), 0.4), f = filtr('lowpass', 2300, 0.7, filtr('peaking', 1100, 1, g));
      drzenie([-4, 4].map(d => osc('sawtooth', hz(m), t, dl + 0.32, f, d)), t, dl, 13);
    },
    /** Flet: prawie czysty ton z oddechem. */
    flet(t, m, dl, v) {
      const g = obwiednia(t, dl + 0.12, 0.1 * v, 0.06, 0.14), o = osc('triangle', hz(m), t, dl + 0.14, g), h = c.createGain();
      h.gain.value = 0.2; h.connect(g);
      drzenie([o, osc('sine', hz(m) * 2, t, dl + 0.14, h)], t, dl, 9, 5.6);
      szumZ(t, Math.min(dl, 1.4), filtr('bandpass', hz(m) * 2, 3, obwiednia(t, dl, 0.018 * v, 0.02, 0.1)));
    },
    /** Dron: bardzo niski, nieruchomy ton z powolnym falowaniem. */
    dron(t, m, dl, v) {
      const g = obwiednia(t, dl + 2, 0.12 * v, 2, 2), f = filtr('lowpass', 240, 2, g);
      f.frequency.linearRampToValueAtTime(420, t + dl / 2);
      f.frequency.linearRampToValueAtTime(240, t + dl);
      for (const d of [-9, 8]) osc('sawtooth', hz(m + 12), t, dl + 2, f, d);
      osc('sine', hz(m), t, dl + 2, g);
    },
    /** Wiatr: szum, który przesuwa się w górę i w dół. */
    wiatr(t, dl, v) {
      const f = filtr('bandpass', 420, 3.5, obwiednia(t, dl + 1.5, 0.085 * v, dl * 0.4, dl * 0.45));
      f.frequency.setValueAtTime(380, t);
      f.frequency.linearRampToValueAtTime(900, t + dl * 0.45);
      f.frequency.linearRampToValueAtTime(420, t + dl);
      dlugiSzum(t, dl + 1.5, f);
    },
    /** Fala morska: szum, który narasta i odpływa. */
    fala(t, dl, v) {
      const f = filtr('lowpass', 320, 0.5, obwiednia(t, dl, 0.1 * v, dl * 0.45, dl * 0.5));
      f.frequency.setValueAtTime(260, t);
      f.frequency.linearRampToValueAtTime(1100, t + dl * 0.5);
      f.frequency.linearRampToValueAtTime(260, t + dl);
      dlugiSzum(t, dl, f);
    },
    /** Warkot silników samolotów. */
    silnik(t, m, dl, v) {
      const g = obwiednia(t, dl + 1, 0.05 * v, 1.2, 1.4), tr = c.createGain(), f = filtr('lowpass', 380, 1, tr);
      tr.gain.value = 0.7;
      tr.connect(g);
      const lfo = c.createGain();
      lfo.gain.value = 0.3;
      lfo.connect(tr.gain);
      osc('sine', 11, t, dl + 1, lfo);
      for (const d of [-16, 0, 19]) osc('sawtooth', hz(m), t, dl + 1, f, d);
    },
    /** Sonar okrętu: czyste „ping”. */
    sonar(t, m, v) { osc('sine', hz(m), t, 2.6, wzm(t, 0.075 * v, 0.004, 2.5)); },
    /** Krótki sygnał radiowy (jak alfabet Morse’a). */
    pik(t, m, dl, v) { osc('sine', hz(m), t, dl + 0.02, obwiednia(t, dl, 0.045 * v, 0.004, 0.01)); },
    /** Szmer talerza hi-hat. */
    szmer(t, v) { szumZ(t, 0.06, filtr('highpass', 7200, 0.7, wzm(t, 0.13 * v, 0.001, 0.05))); },
    /** Kroki oddziału w oddali. */
    krokButow(t, v) { szumZ(t, 0.16, filtr('lowpass', 420, 1, wzm(t, 0.42 * v, 0.004, 0.13))); szumZ(t + 0.035, 0.1, filtr('bandpass', 1500, 1.4, wzm(t + 0.035, 0.06 * v, 0.002, 0.07))); }
  };
  /** Szum dłuższy niż 2-sekundowa próbka: kawałki zachodzą na siebie. */
  function dlugiSzum(t, dl, cel) {
    for (let x = 0; x < dl; x += 0.4) { const ile = Math.min(0.5, dl - x); if (ile > 0.02) szumZ(t + x, ile, obwiednia(t + x, ile, 1, Math.min(0.1, ile / 3), Math.min(0.1, ile / 3), cel)); }
  }
}
