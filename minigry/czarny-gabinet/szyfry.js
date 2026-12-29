// ============================================================================
//  Czarny gabinet – szyfry (same obliczenia, bez ekranu; działa też w Node)
//  Każdy rodzaj zagadki to RODZAJE[typ]:
//    przygotuj(s)      – z tekstu jawnego i klucza robi to, co widzi gracz (s.d)
//    start(s)          – ustawienie narzędzia na początku (zwykły JSON, zapisywany w przeglądarce)
//    odczyt(s, st)     – tekst odczytany przy tym ustawieniu („·” = jeszcze nieznane)
//    rozwiazanie(s)    – ustawienie, które daje właściwy tekst
//  Alfabet telegraficzny: 26 liter A–Z, bez polskich znaków.
// ============================================================================
(function (g) {
  'use strict';
  const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', nr = z => AL.indexOf(z), lit = n => AL[((n % 26) + 26) % 26];
  const litery = t => t.toUpperCase().replace(/[^A-Z]/g, ''), czysty = t => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const mapuj = (t, f) => { let i = 0; return [...t].map(z => nr(z) < 0 ? z : f(z, i++)).join(''); };
  // losowość ze stałym ziarnem: ta sama zagadka u każdego gracza
  const los = ziarno => () => { ziarno = (ziarno * 1103515245 + 12345) % 2147483648; return ziarno / 2147483648; };
  const tasuj = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };

  // ── Enigma I (wirniki I–III, reflektor B, pierścienie na A) ──────────────
  const WIRNIKI = { I: ['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'], II: ['AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'], III: ['BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'] }, REFLEKTOR = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';
  const TAM = {}, POWROT = {}, ZAPAD = {};
  for (const [k, [w, z]] of Object.entries(WIRNIKI)) { TAM[k] = [...w].map(nr); POWROT[k] = []; TAM[k].forEach((v, i) => POWROT[k][v] = i); ZAPAD[k] = nr(z); }
  const REF = [...REFLEKTOR].map(nr);
  /** u = { w:['I','II','III'] od lewej, poz:[0,0,0], kable:['AB','CD'] } */
  function enigma(u, tekst, ile = Infinity) {
    const p = u.poz.slice(), [a, b, c] = u.w, l = AL.split('').map(nr); let wy = '';
    for (const k of u.kable || []) { l[nr(k[0])] = nr(k[1]); l[nr(k[1])] = nr(k[0]); }
    const T = [TAM[a], TAM[b], TAM[c]], P = [POWROT[a], POWROT[b], POWROT[c]];
    for (const z of tekst) {
      if (ile-- <= 0) break;
      if (p[1] === ZAPAD[b]) { p[0] = (p[0] + 1) % 26; p[1] = (p[1] + 1) % 26; } else if (p[2] === ZAPAD[c]) p[1] = (p[1] + 1) % 26;
      p[2] = (p[2] + 1) % 26;
      let x = l[nr(z)];
      for (let i = 2; i >= 0; i--) x = (T[i][(x + p[i]) % 26] - p[i] + 26) % 26;
      x = REF[x];
      for (let i = 0; i < 3; i++) x = (P[i][(x + p[i]) % 26] - p[i] + 26) % 26;
      wy += AL[l[x]];
    }
    return wy;
  }
  const KOLEJNOSCI = [['I', 'II', 'III'], ['I', 'III', 'II'], ['II', 'I', 'III'], ['II', 'III', 'I'], ['III', 'I', 'II'], ['III', 'II', 'I']];
  /** Wszystkie ustawienia, przy których szyfrogram od miejsca „od” daje słowo (105 456 prób). */
  function bomba(szyfr, slowo, od, kable = []) {
    const wynik = [], poczatek = szyfr.slice(0, od + slowo.length);
    for (const w of KOLEJNOSCI) for (let n = 0; n < 17576; n++) {
      const poz = [Math.floor(n / 676), Math.floor(n / 26) % 26, n % 26];
      if (od === 0) { if (enigma({ w, poz, kable }, szyfr, 1) !== slowo[0]) continue; }
      if (enigma({ w, poz, kable }, poczatek).slice(od) === slowo) wynik.push({ w, poz });
    }
    return wynik;
  }
  /** Miejsca, w których słowo może stać: żadna litera nie trafia na samą siebie. */
  const kolizje = (szyfr, slowo, od) => [...slowo].map((z, i) => szyfr[od + i] === z);
  const miejsca = (szyfr, slowo) => { const w = []; for (let o = 0; o + slowo.length <= szyfr.length; o++) if (!kolizje(szyfr, slowo, o).some(Boolean)) w.push(o); return w; };
  /** Czy słowo pasuje do układu powtórzeń szyfru od miejsca „od” (Kowalewski). */
  function pasujeWzor(znaki, slowo, od) {
    const a = {}, b = {};
    for (let i = 0; i < slowo.length; i++) { const z = znaki[od + i], s = slowo[i]; if (z === undefined || (a[z] ?? s) !== s || (b[s] ?? z) !== z) return false; a[z] = s; b[s] = z; }
    return true;
  }

  const R = {};
  // 1. Tarcza: przesunięcie (jedno lub kilka w kolejnych częściach) i lustro (alfabet od końca)
  R.tarcza = {
    przygotuj: s => { s.d = { czesci: s.jawny.split('|').map((t, i) => mapuj(t.trim(), z => s.lustro ? lit(25 - nr(z) + s.klucz[i]) : lit(nr(z) + s.klucz[i]))) }; },
    start: s => ({ p: s.klucz.map(() => 0), l: false, cz: 0 }),
    odczytCzesc: (s, st, i) => mapuj(s.d.czesci[i], z => st.l ? lit(25 - nr(z) + st.p[i]) : lit(nr(z) - st.p[i])),
    odczyt: (s, st) => s.d.czesci.map((_, i) => R.tarcza.odczytCzesc(s, st, i)).join(' '),
    rozwiazanie: s => ({ p: s.klucz.slice(), l: !!s.lustro, cz: 0 })
  };
  // 2. Laska: pasek nawinięty na kij o obwodzie n liter
  R.laska = {
    przygotuj: s => { const t = litery(s.jawny), n = s.klucz, k = t.length / n; if (k % 1) throw new Error(s.id + ': długość niepodzielna'); s.d = { pasek: [...t].map((_, i) => t[(i % n) * k + Math.floor(i / n)]).join('') }; },
    start: () => ({ n: 3 }),
    wiersze: (s, st) => { const p = s.d.pasek, w = Array.from({ length: st.n }, () => []); [...p].forEach((z, i) => w[i % st.n].push(z)); return w; },
    odczyt: (s, st) => R.laska.wiersze(s, st).map(w => w.join('')).join(''),
    rozwiazanie: s => ({ n: s.klucz })
  };
  // 3. Podstawianie: każdej literze odpowiada stały znak (litera, symbol albo liczba)
  R.podstawianie = {
    przygotuj: s => {
      const r = los(s.ziarno), zn = s.znaki === 'liczby' ? tasuj(Array.from({ length: 89 }, (_, i) => String(i + 11)), r).slice(0, 26) : s.znaki === 'symbole' ? tasuj(Array.from({ length: 26 }, (_, i) => 's' + i), r) : tasuj([...AL], r);
      const j = s.bezSpacji ? litery(s.jawny) : s.jawny;
      s.d = { klucz: zn, znaki: [...j].map(z => nr(z) < 0 ? { t: z } : { z: zn[nr(z)] }) };
    },
    start: s => ({ m: Object.fromEntries([...(s.dane || '')].map(z => [s.d.klucz[nr(z)], z])), w: null, poz: 0 }),
    odczyt: (s, st) => s.d.znaki.map(x => x.z ? st.m[x.z] || '·' : x.t).join(''),
    rozwiazanie: s => ({ m: Object.fromEntries(s.d.klucz.map((z, i) => [z, AL[i]])), w: null, poz: 0 })
  };
  // 4. Hasło: tablica Vigenère'a
  R.haslo = {
    przygotuj: s => { const j = s.bezSpacji ? litery(s.jawny) : s.jawny; s.d = { szyfr: mapuj(j, (z, i) => lit(nr(z) + nr(s.klucz[i % s.klucz.length]))) }; },
    start: () => ({ k: [0], kol: 0, t: 0, para: 0 }),
    odczyt: (s, st) => mapuj(s.d.szyfr, (z, i) => lit(nr(z) - st.k[i % st.k.length])),
    rozwiazanie: s => ({ k: [...s.klucz].map(nr), kol: 0, t: 0, para: 0 }),
    /** powtórzone trójki liter i odległości między nimi (test Kasiskiego) */
    powtorzenia: t => { const gdzie = {}, w = []; let i = 0; while (i < t.length - 2) { let n = 3; const f = t.slice(i, i + 3), j = t.indexOf(f, i + 1); if (j > 0) { while (j + n < t.length && t[i + n] === t[j + n]) n++; const x = t.slice(i, i + n); if (!gdzie[x]) { gdzie[x] = 1; w.push({ t: x, od: i, odl: j - i }); } i += n - 2; } else i++; } return w.sort((a, b) => b.t.length - a.t.length); }
  };
  // 5. Morse; s.plamy = { numer znaku w tekście: który element kodu jest nieczytelny }
  R.morse = {
    przygotuj: s => { s.d = { znaki: [...s.jawny].map((z, i) => { if (!MORSE[z]) return { t: z }; const p = (s.plamy || {})[i]; return { k: p === undefined ? MORSE[z] : MORSE[z].slice(0, p) + '?' + MORSE[z].slice(p + 1) }; }) }; },
    start: s => ({ t: s.d.znaki.map(() => ''), i: 0 }),
    odczyt: (s, st) => s.d.znaki.map((x, i) => x.k ? st.t[i] || '·' : x.t).join(''),
    rozwiazanie: s => ({ t: [...s.jawny], i: 0 })
  };
  // 6. Namierzanie: trzy anteny pokazują port, a jego nazwa jest hasłem
  const merc = f => Math.log(Math.tan(Math.PI / 4 + f * Math.PI / 360)) * 180 / Math.PI;
  const namiar = (a, b) => (Math.atan2(b[0] - a[0], merc(b[1]) - merc(a[1])) * 180 / Math.PI + 360) % 360;
  R.namierzanie = {
    przygotuj: s => { s.d = { szyfr: mapuj(s.jawny, (z, i) => { const h = litery(s.klucz); return lit(nr(z) + nr(h[i % h.length])); }), cel: s.porty[s.klucz] }; },
    start: s => ({ kat: s.stacje.map(() => 0), port: null }),
    odczyt: (s, st) => { if (!st.port) return s.d.szyfr.replace(/[A-Z]/g, '·'); const h = litery(st.port); return mapuj(s.d.szyfr, (z, i) => lit(nr(z) - nr(h[i % h.length]))); },
    rozwiazanie: s => ({ kat: s.stacje.map(x => namiar(x.m, s.d.cel)), port: s.klucz })
  };
  // 7. Księga kodowa: grupy cyfr → słowa, część kartek spalona
  R.ksiega = {
    przygotuj: s => { s.jawny = s.grupy.map(k => s.ksiega[k]).join(' '); s.d = { luki: Object.keys(s.ksiega).filter(k => s.spalone.includes(k)) }; },
    start: () => ({ w: {}, k: null }),
    odczyt: (s, st) => s.grupy.map(k => s.spalone.includes(k) ? st.w[k] || '·····' : s.ksiega[k]).join(' '),
    rozwiazanie: s => ({ w: Object.fromEntries(s.spalone.map(k => [k, s.ksiega[k]])), k: null })
  };
  // 8. Kwadrat ADFGVX: dwie litery wskazują wiersz i kolumnę
  const OZN = 'ADFGVX';
  R.kwadrat = {
    przygotuj: s => { const h = [...new Set(s.klucz)], pole = [...h, ...[...AL].filter(z => !h.includes(z)), ...'0123456789']; s.d = { pole, luk: h.length, brak: h.slice().sort(), pary: [...litery(s.jawny)].map(z => { const i = pole.indexOf(z); return OZN[Math.floor(i / 6)] + OZN[i % 6]; }) }; },
    start: () => ({ f: {}, w: null }),
    odczyt: (s, st) => s.d.pary.map(p => { const i = OZN.indexOf(p[0]) * 6 + OZN.indexOf(p[1]); return i < s.d.luk ? st.f[i] || '·' : s.d.pole[i]; }).join(''),
    rozwiazanie: s => ({ f: Object.fromEntries(s.d.pole.slice(0, s.d.luk).map((z, i) => [i, z])), w: null })
  };
  // 9. Kratownica obrotowa 6×6: 9 okienek, cztery obroty odsłaniają wszystkie 36 pól
  const obrot = n => { const w = Math.floor(n / 6), k = n % 6; return k * 6 + (5 - w); };   // ćwierć obrotu w prawo
  const okienka = (kr, r) => { let l = kr; for (let i = 0; i < r; i++) l = l.map(obrot); return l.slice().sort((a, b) => a - b); };
  function kratownica(r) { const l = []; for (let w = 0; w < 3; w++) for (let k = 0; k < 3; k++) { let n = w * 6 + k; for (let i = Math.floor(r() * 4); i > 0; i--) n = obrot(n); l.push(n); } return l; }
  const grupaPol = n => { let m = n; for (let i = 0, x = n; i < 3; i++) { x = obrot(x); m = Math.min(m, x); } return m; };   // cztery pola, które zamieniają się miejscami przy obrotach
  R.kratownica = {
    przygotuj: s => { const kr = kratownica(los(s.ziarno)).sort((a, b) => a - b); let t = litery(s.jawny); while (t.length % 36) t += 'X'; s.jawny2 = t; const bl = []; for (let b = 0; b < t.length; b += 36) { const p = Array(36); let i = b; for (let o = 0; o < 4; o++) for (const n of okienka(kr, o)) p[n] = t[i++]; bl.push(p.join('')); } s.d = { kr, bloki: bl }; },
    start: () => ({ d: [], o: 0, b: 0 }),   // d – wycięte okienka, o – obrót na podglądzie, b – kartka
    odczyt: (s, st) => s.d.bloki.map(p => { let t = ''; for (let o = 0; o < 4; o++) t += okienka(st.d, o).map(n => p[n]).join(''); return t; }).join(''),
    rozwiazanie: s => ({ d: s.d.kr.slice(), o: 0, b: 0 })
  };
  // 10. Zagłuszanie: co k-ta litera należy do wiadomości, reszta to obcy tekst
  R.przeplot = {
    przygotuj: s => { const [k, o] = s.klucz, t = litery(s.jawny), sz = litery(s.szum); let w = '', i = 0, j = 0; while (i < t.length) w += w.length % k === o ? t[i++] : sz[j++ % sz.length]; while (w.length % k) w += sz[j++ % sz.length]; s.d = { strumien: w }; },
    start: () => ({ k: 2, o: 0, zn: [] }),   // zn – litery zaznaczone przez gracza
    odczyt: (s, st) => [...s.d.strumien].filter((_, i) => i % st.k === st.o).join(''),
    rozwiazanie: s => ({ k: s.klucz[0], o: s.klucz[1], zn: [] })
  };
  // 11. Kolumny: tekst wpisany wierszami, odczytany kolumnami w pomieszanej kolejności
  R.kolumny = {
    przygotuj: s => { const n = s.klucz.length, t = litery(s.jawny); if (t.length % n) throw new Error(s.id + ': długość ' + t.length); const kol = Array.from({ length: n }, (_, k) => [...t].filter((_, i) => i % n === k).join('')); s.d = { paski: s.klucz.map(k => kol[k]) }; },
    start: s => ({ u: s.klucz.map((_, i) => i), w: null }),
    odczyt: (s, st) => { let t = ''; for (let i = 0; i < s.d.paski[0].length; i++) for (const p of st.u) t += s.d.paski[p][i]; return t; },
    rozwiazanie: s => ({ u: s.klucz.map((_, i) => s.klucz.indexOf(i)), w: null })
  };
  // 12. Enigma: cztery odmiany (klucz dnia, słowo pogodowe, bomba, brakujące kable)
  R.enigma = {
    przygotuj: s => { s.d = { szyfr: enigma({ w: s.klucz.w, poz: [...s.klucz.poz].map(nr), kable: s.klucz.kable }, litery(s.jawny)) }; },
    start: s => ({ w: (s.dane.w || ['I', 'II', 'III']).slice(), poz: [...(s.dane.poz || 'AAA')].map(nr), kable: (s.dane.kable || []).slice(), od: 0, sl: 0, stop: null, wt: null, petla: [] }),
    odczyt: (s, st) => enigma(st, s.d.szyfr),
    rozwiazanie: s => Object.assign(R.enigma.start(s), { w: s.klucz.w.slice(), poz: [...s.klucz.poz].map(nr), kable: (s.klucz.kable || []).slice() })
  };

  /** Pętla liter (menu Turinga): czy wybrane miejsca tworzą zamknięty łańcuch, w którym każda litera łączy dokładnie dwa miejsca. */
  function petla(slowo, szyfr, miejsca) {
    if (miejsca.length < 3) return false;
    const l = {}; for (const i of miejsca) for (const z of [slowo[i], szyfr[i]]) (l[z] = l[z] || []).push(i);
    if (Object.values(l).some(x => x.length !== 2)) return false;
    let z = slowo[miejsca[0]], i = miejsca[0], n = 0; do { z = slowo[i] === z ? szyfr[i] : slowo[i]; i = l[z].find(x => x !== i); n++; } while (i !== miejsca[0] && n < 20);
    return n === miejsca.length;
  }
  /** Katalog: co wyjdzie z początku słowa stojącego w miejscu „od” przy każdej z 26 liter jednego wirnika. */
  const katalog = (u, ktory, slowo, od, ile = 4) => AL.split('').map((l, q) => { const poz = u.poz.slice(); poz[ktory] = q; return [l, enigma({ w: u.w, poz }, 'A'.repeat(od) + slowo.slice(0, ile)).slice(od)]; });
  const trafione = (s, st) => czysty(R[s.typ].odczyt(s, st)) === czysty(s.jawny2 || s.jawny);
  const API = { AL, nr, lit, litery, czysty, MORSE, OZN, KOLEJNOSCI, WIRNIKI, RODZAJE: R, enigma, bomba, kolizje, miejsca, pasujeWzor, petla, katalog, grupaPol, okienka, namiar, merc, trafione };
  g.SZYFRY = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
