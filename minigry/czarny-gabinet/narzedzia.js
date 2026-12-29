// ============================================================================
//  Czarny gabinet – ekrany narzędzi. Każde narzędzie to funkcja (s, st, zmien, gra) → { dok, nar, po(el), klawisz(e), pasek, pod, brak }
//    dok   – lewa kartka (przechwycona wiadomość), nar – narzędzie, po(el) – podpięcie zdarzeń po narysowaniu
//    zmien(co) – zapisuje ustawienie st i rysuje od nowa; zmien(co, true) – tylko odświeża odczytany tekst (przy przeciąganiu)
//    brak() – czego jeszcze nie ustawiono (tekst) albo pusty napis; gra.kara(tekst) – błędny wniosek: 15 sekund, gra.powiedz(tekst) – komunikat
//    pasek – false, gdy odczytany tekst widać już na kartce
//  Elementy z data-a="nazwa:wartość" wywołują akcje[nazwa](wartość).
// ============================================================================
(function () {
  'use strict';
  const S = SZYFRY, { AL, nr, lit } = S, esc = TH.esc, N = window.NARZEDZIA = {};
  const mod = (a, b) => ((a % b) + b) % b, piatki = t => (t.match(/.{1,5}/g) || []).join(' ');
  const guz = (a, t, o = '', k = '') => `<button type="button" class="g ${k}" data-a="${a}" ${o}>${t}</button>`;
  // częstość liter w polskich tekstach (%), policzona z tekstów Archiwum Terra Historica, bez polskich znaków
  const PL = { A: 10.26, B: 1.48, C: 4.01, D: 3.64, E: 8.37, F: .3, G: 1.38, H: 1.22, I: 8.85, J: 1.93, K: 3.37, L: 4.93, M: 2.71, N: 5.52, O: 8.75, P: 3.05, Q: 0, R: 4.9, S: 4.63, T: 3.78, U: 2.45, V: .06, W: 4.41, X: .02, Y: 3.54, Z: 6.45 };
  // 26 prostych znaków dla szyfru z symbolami (kreska w polu 20×20)
  const SYM = ['M3 10h14M10 3v14', 'M4 4l12 12M16 4L4 16', 'M10 3l7 14H3z', 'M3 3h14L10 17z', 'M4 4h12v12H4z', 'M10 3a7 7 0 1 0 .1 0', 'M10 3a7 7 0 1 0 .1 0M10 9.500v1', 'M10 3v14M5 7h10', 'M5 3v14h10', 'M15 3v14H5', 'M4 16V4h12v12', 'M4 4v12h12V4', 'M10 3l7 7-7 7-7-7z', 'M3 13c3-8 6-8 7 0s4 8 7 0', 'M6 3v14M14 3v14M6 10h8', 'M4 5h12M4 10h12M4 15h12', 'M10 17V8M4 3l6 6 6-6', 'M10 3v9M4 17l6-6 6 6', 'M5 4a6 6 0 1 1 0 12', 'M15 4a6 6 0 1 0 0 12', 'M3 7h14M7 3v14M13 3v14', 'M10 3v14M10 3c7 1 7 8 0 8', 'M4 10a6 6 0 0 1 12 0zM10 10v7', 'M4 17L10 3l6 14', 'M3 4l7 13 7-13M6 10h8', 'M7 3a4 4 0 1 0 .1 0M10 9l7 8'];
  const znak = z => /^s\d/.test(z) ? `<svg class="sym" viewBox="0 0 20 20" role="img" aria-label="znak ${+z.slice(1) + 1}"><path d="${SYM[+z.slice(1)]}"/></svg>` : z;
  N.znak = znak;

  // ── 1. Tarcza ─────────────────────────────────────────────────────────────
  const KAT = 360 / 26, kolo = (r, f, k, zazn) => AL.split('').map((_, i) => `<text class="${k}${zazn && zazn === f(i) ? ' zazn' : ''}" transform="rotate(${i * KAT}) translate(0 ${-r})" dy=".36em">${f(i)}</text>`).join('');
  const kreski = Array.from({ length: 26 }, (_, i) => `<path class="t-kr" transform="rotate(${(i + .5) * KAT})" d="M0-147v37"/>`).join(''), kreskiW = Array.from({ length: 26 }, (_, i) => `<path class="t-kr" transform="rotate(${(i + .5) * KAT})" d="M0-107v30"/>`).join('');
  /** rysunek tarczy: obrót, lustro i dwie zaznaczone litery (na zewnątrz i w środku) */
  const tarczaSvg = (obr, lustro, zz = '', zw = '') => `<svg class="tarcza" viewBox="-158 -158 316 316" aria-label="Tarcza szyfrowa"><defs><radialGradient id="tMosiadz" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#f3d793"/><stop offset=".45" stop-color="#c79a4b"/><stop offset="1" stop-color="#7d5722"/></radialGradient><radialGradient id="tJasny" cx=".35" cy=".28" r=".95"><stop offset="0" stop-color="#fdf0c9"/><stop offset=".6" stop-color="#e6ca8c"/><stop offset="1" stop-color="#b98d43"/></radialGradient></defs><circle r="155" class="t-rant"/><circle r="149" fill="url(#tMosiadz)" class="t-zew"/>${kreski}${kolo(129, i => AL[i], 'lz', zz)}<g class="obrot" style="transform:rotate(${obr * KAT}deg)"><circle r="109" fill="url(#tJasny)" class="t-wew"/>${kreskiW}${kolo(92, i => lustro ? lit(25 - i) : AL[i], 'lw', zw)}<path class="t-wsk" d="M0-76l6 11H-6z"/><circle r="60" fill="url(#tMosiadz)" class="t-srodek"/><g class="t-roza"><circle r="44"/><path d="M0-44L7-7 44 0 7 7 0 44-7 7-44 0-7-7z"/></g><circle r="8" class="t-os"/><path class="t-rowek" d="M-5 0H5"/></g></svg>`;
  /** obracanie palcem lub myszą: czytaj() i zapisz(n) – ustawienie, napis – element z liczbą lub literą */
  function obracanie(el, czytaj, zapisz) {
    const svg = el.querySelector('.tarcza'), g = el.querySelector('.obrot'); let k0 = null, p0 = 0;
    const kat = e => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    svg.onpointerdown = e => { k0 = kat(e); p0 = czytaj(); svg.setPointerCapture(e.pointerId); g.style.transition = 'none'; };
    svg.onpointermove = e => { if (k0 === null) return; const n = mod(p0 + Math.round((kat(e) - k0) / KAT), 26); if (n !== czytaj()) { g.style.transform = `rotate(${n * KAT}deg)`; zapisz(n); } };
    svg.onpointerup = svg.onpointercancel = () => { if (k0 !== null) { k0 = null; g.style.transition = ''; } };
  }
  N.tarcza = (s, st, zmien) => {
    const p = () => st.p[st.cz], wiele = s.d.czesci.length > 1, lustro = !!s.lustro;
    return {
      dok: s.d.czesci.map((t, i) => `<p class="szyfr ${wiele ? 'czesc' + (i === st.cz ? ' wybrana' : '') : ''}">${wiele ? `<button type="button" class="g maly" data-a="cz:${i}" aria-pressed="${i === st.cz}">Część ${i + 1}</button> ` : ''}${s.znaczniki ? `<b class="inicjal">${lit(s.klucz[i])}</b>` : ''}${esc(t)}</p>`).join(''),
      nar: `${tarczaSvg(p(), st.l)}
        <div class="rzad">${guz('obr:-1', '‹', 'aria-label="Obróć w lewo"', 'duzy')}<output class="wart">Przesunięcie: <b>${p()}</b></output>${guz('obr:1', '›', 'aria-label="Obróć w prawo"', 'duzy')}</div>
        ${lustro ? `<div class="rzad">${guz('lustro', st.l ? 'Odwróć na prawą stronę' : 'Odwróć tarczę', `aria-pressed="${st.l}"`)}</div>` : ''}<p class="opis">Na zewnątrz litery szyfru, w środku litery wiadomości. Tarczę można obracać palcem albo myszą.</p>`,
      akcje: { obr: v => { st.p[st.cz] = mod(p() + +v, 26); zmien(); }, lustro: () => { st.l = !st.l; zmien(); }, cz: v => { st.cz = +v; zmien(); } },
      klawisz: e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { st.p[st.cz] = mod(p() + (e.key === 'ArrowLeft' ? -1 : 1), 26); zmien(); return true; } },
      po(el) { const w = el.querySelector('.wart b'); obracanie(el, p, n => { st.p[st.cz] = n; w.textContent = n; zmien(null, true); }); }
    };
  };

  // ── 2. Laska ──────────────────────────────────────────────────────────────
  N.laska = (s, st, zmien) => {
    const w = S.RODZAJE.laska.wiersze(s, st), kol = w[0].length;
    return {
      dok: `<p class="szyfr pasek-skory">${esc(s.d.pasek)}</p>`,
      nar: `<div class="laska" style="--kol:${kol};--wys:${st.n}"><i class="kij" aria-hidden="true"></i><div class="nawoj">${w.map(r => `<div class="w">${Array.from({ length: kol }, (_, i) => `<span>${r[i] || ''}</span>`).join('')}</div>`).join('')}</div></div>
        <div class="rzad">${guz('n:-1', '−', 'aria-label="Cieńsza laska"' + (st.n <= 2 ? ' disabled' : ''), 'duzy')}<output class="wart">Obwód laski: <b>${st.n}</b> liter</output>${guz('n:1', '+', 'aria-label="Grubsza laska"' + (st.n >= 12 ? ' disabled' : ''), 'duzy')}</div><p class="opis">Pasek owija laskę. Czyta się wierszami, wzdłuż kija.</p>`,
      akcje: { n: v => { st.n = Math.max(2, Math.min(12, st.n + +v)); zmien(); } }
    };
  };

  // ── 3. Podstawianie (litery, symbole, liczby; opcjonalnie pasek ze słowem) ─
  N.podstawianie = (s, st, zmien, gra) => {
    const zn = s.d.znaki, ile = {}; let suma = 0; for (const x of zn) if (x.z) { ile[x.z] = (ile[x.z] || 0) + 1; suma++; }
    const lista = Object.keys(ile).sort((a, b) => ile[b] - ile[a] || (a > b ? 1 : -1)), uzyte = Object.fromEntries(Object.entries(st.m).map(([z, l]) => [l, z])), max = Math.max(ile[lista[0]] / suma * 100, 10.3);
    const pary = lista.filter(z => st.m[z]).length;
    const wstaw = (z, l) => { if (l) { for (const k in st.m) if (st.m[k] === l) delete st.m[k]; st.m[z] = l; } else delete st.m[z]; };
    const nast = () => { const i = lista.indexOf(st.w); st.w = lista.slice(i + 1).concat(lista.slice(0, i + 1)).find(z => !st.m[z]) || st.w; };
    const krok = v => { const i = Math.max(0, lista.indexOf(st.w)); st.w = lista[mod(i + v, lista.length)]; };
    let nrz = -1;
    const kom = x => { if (!x.z) return x.t === ' ' ? '</span> <span class="slowo">' : `<span class="kom zn">${x.t}</span>`; nrz++; const c = s.wzor && nrz >= st.poz && nrz < st.poz + s.wzor.length ? s.wzor[nrz - st.poz] : null; return `<button type="button" class="kom ${x.z === st.w ? 'wyb' : ''} ${c ? 'wz' : ''} ${nrz === st.wi ? 'tu' : ''}" data-a="w:${x.z},${nrz}" tabindex="-1">${c ? `<em>${c}</em>` : ''}<b>${znak(x.z)}</b><i>${st.m[x.z] || '&nbsp;'}</i></button>`; };
    return {
      pasek: false,
      dok: `<div class="siatka ${s.wzor ? 'zwzorem' : ''} ${s.znaki || ''}"><span class="slowo">${zn.map(kom).join('')}</span></div>`,
      nar: `${s.wzor ? `<div class="ramka"><p class="wzorzec" aria-label="${s.wzor}">${[...s.wzor].map((l, i, a) => `<span class="${a.filter(x => x === l).length > 1 ? 'powt1' : ''}"><i>${i + 1}</i>${l}</span>`).join('')}</p><div class="rzad">${guz('poz:-1', '‹', 'aria-label="Przesuń słowo w lewo"', 'duzy')}${guz('przyloz', 'Przyłóż od klikniętej liczby', st.wi === undefined || st.wi === null ? 'disabled' : '')}${guz('poz:1', '›', 'aria-label="Przesuń słowo w prawo"', 'duzy')}</div><div class="rzad">${guz('wstaw', 'Tu stoi to słowo', '', 'glowny')}</div></div>` : ''}
        <p class="opis">${st.w ? `Wybrany znak: <b class="duzyznak">${znak(st.w)}</b> występuje ${TH.ile(ile[st.w], 'raz', 'razy', 'razy')}. Wskaż jego literę.` : 'Kliknij znak na kartce, a potem literę.'}</p>
        <div class="klaw">${AL.split('').map(l => `<button type="button" class="${uzyte[l] ? 'uzyta' : ''} ${st.w && st.m[st.w] === l ? 'ta' : ''}" data-a="l:${l}" ${st.w ? '' : 'disabled'}>${l}</button>`).join('')}<button type="button" class="kas" data-a="l:" ${st.w && st.m[st.w] ? '' : 'disabled'} aria-label="Usuń literę">⌫</button></div>
        <div class="czest"><div><h3>Znaki w wiadomości</h3><div class="slupki">${lista.map(z => `<button type="button" data-a="w:${z}" class="${z === st.w ? 'wyb' : ''}" title="${ile[z]}"><i style="height:${ile[z] / suma * 100 / max * 62}px"></i><b>${znak(z)}</b><u>${st.m[z] || ''}</u></button>`).join('')}</div></div>
        <div><h3>Litery w języku polskim</h3><div class="slupki pl">${Object.entries(PL).sort((a, b) => b[1] - a[1]).map(([l, v]) => `<span class="${uzyte[l] ? 'uzyta' : ''}"><i style="height:${v / max * 62}px"></i><b>${l}</b></span>`).join('')}</div></div></div>
        <div class="rzad">${guz('czysc', 'Wyczyść litery', pary ? '' : 'disabled', 'maly')}<span class="opis">Odgadnięte: ${pary} z ${lista.length}</span></div>`,
      akcje: { w: v => { const [z, i] = v.split(','); st.w = st.w === z && (i === undefined || +i === st.wi) ? null : z; st.wi = st.w && i !== undefined ? +i : null; zmien(); }, przyloz: () => { st.poz = Math.min(suma - s.wzor.length, st.wi); zmien(); }, l: v => { if (st.w) { wstaw(st.w, v); if (v) nast(); zmien(); } }, poz: v => { st.poz = Math.max(0, Math.min(suma - s.wzor.length, st.poz + +v)); zmien(); }, wstaw: () => { const z = zn.filter(x => x.z); if (!S.pasujeWzor(z.map(x => x.z), s.wzor, st.poz)) return gra.kara('Tu słowo nie może stać: ta sama litera musi mieć wszędzie tę samą liczbę, a różne litery różne liczby.'); [...s.wzor].forEach((l, i) => wstaw(z[st.poz + i].z, l)); zmien(); }, czysc: () => { st.m = S.RODZAJE.podstawianie.start(s).m; zmien(); } },
      klawisz: e => { const l = e.key.toUpperCase(); if (st.w && /^[A-Z]$/.test(l) && !e.ctrlKey && !e.metaKey && !e.altKey) { wstaw(st.w, l); nast(); zmien(); return true; } if (st.w && (e.key === 'Backspace' || e.key === 'Delete')) { wstaw(st.w, ''); zmien(); return true; } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { krok(e.key === 'ArrowRight' ? 1 : -1); zmien(); return true; } }
    };
  };

  // ── 4. Hasło (Vigenère): znany początek listu albo test Kasiskiego ─────────
  N.haslo = (s, st, zmien) => {
    const n = st.k.length, t = S.litery(s.d.szyfr), rep = s.szukajDlugosci ? S.RODZAJE.haslo.powtorzenia(t).slice(0, 6) : [];
    const klodki = `<div class="kolka">${st.k.map((v, i) => `<div class="kolko ${i === st.kol ? 'wyb' : ''}">${guz(`k:${i},1`, '▲', `aria-label="Następna litera, pozycja ${i + 1}"`)}<button type="button" class="lit" data-a="kol:${i}" aria-label="Pozycja ${i + 1}: ${AL[v]}">${AL[v]}</button>${guz(`k:${i},-1`, '▼', `aria-label="Poprzednia litera, pozycja ${i + 1}"`)}</div>`).join('')}</div>`;
    const dlugosc = `<div class="rzad">${guz('dl:-1', '−', 'aria-label="Krótsze hasło"' + (n <= 1 ? ' disabled' : ''), 'duzy')}<output class="wart">Długość hasła: <b>${n}</b></output>${guz('dl:1', '+', 'aria-label="Dłuższe hasło"' + (n >= 12 ? ' disabled' : ''), 'duzy')}</div>`;
    const akcje = { k: v => { const [i, d] = v.split(',').map(Number); st.k[i] = mod(st.k[i] + d, 26); st.kol = i; zmien(); }, kol: v => { st.kol = +v; zmien(); }, dl: v => { const m = Math.max(1, Math.min(12, n + +v)); while (st.k.length < m) st.k.push(0); st.k.length = m; st.kol = Math.min(st.kol, m - 1); zmien(); }, para: v => { st.para = +v; zmien(); }, t: v => { st.t = mod(st.t + +v, 26); zmien(); } };
    const klawisz = e => { const l = e.key.toUpperCase(); if (/^[A-Z]$/.test(l) && !e.ctrlKey && !e.metaKey && !e.altKey) { st.k[st.kol] = nr(l); st.kol = (st.kol + 1) % n; zmien(); return true; } if (/^Arrow/.test(e.key)) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') st.k[st.kol] = mod(st.k[st.kol] + (e.key === 'ArrowUp' ? 1 : -1), 26); else st.kol = mod(st.kol + (e.key === 'ArrowRight' ? 1 : -1), n); zmien(); return true; } };
    if (!s.szukajDlugosci) {
      const pocz = S.litery(s.poczatek), zz = t[st.para], zw = pocz[st.para];
      return {
        dok: `<p class="szyfr">${esc(s.d.szyfr)}</p>`,
        nar: `<h3>Początek listu: szyfr nad znanym tekstem</h3><div class="pary-h">${[...pocz].map((z, i) => `<button type="button" class="${i === st.para ? 'wyb' : ''}" data-a="para:${i}" aria-label="Para ${i + 1}: szyfr ${t[i]}, wiadomość ${z}"><b>${t[i]}</b><i>${z}</i></button>`).join('')}</div>
          <div class="dwa"><div>${tarczaSvg(st.t, false, zz, zw)}</div><div><p class="opis">Szyfr <b class="duzyznak">${zz}</b> na zewnątrz, wiadomość <b class="duzyznak">${zw}</b> w środku.</p><div class="rzad lewo">${guz('t:-1', '‹', 'aria-label="Obróć w lewo"', 'duzy')}${guz('t:1', '›', 'aria-label="Obróć w prawo"', 'duzy')}</div><p class="wskaz">Trójkąt wskazuje: <b>${AL[st.t]}</b></p></div></div>
          <h3>Hasło</h3>${dlugosc}${klodki}`,
        akcje, klawisz,
        po(el) { const w = el.querySelector('.wskaz b'); obracanie(el, () => st.t, x => { st.t = x; w.textContent = AL[x]; }); }
      };
    }
    const kolumna = [...t].filter((_, i) => i % n === st.kol), cz = {}; kolumna.forEach(z => { const l = lit(nr(z) - st.k[st.kol]); cz[l] = (cz[l] || 0) + 1; });
    const zazn = {}; rep.forEach((r, k) => { for (const o of [r.od, r.od + r.odl]) for (let i = 0; i < r.t.length; i++) zazn[o + i] = zazn[o + i] ?? k; });
    const M = Math.max(16, ...Object.values(cz).map(v => v / kolumna.length * 100));
    return {
      dok: `<p class="szyfr piatki">${(t.match(/.{1,5}/g) || []).map((g, j) => `<span>${[...g].map((z, i) => { const q = j * 5 + i, r = zazn[q]; return r === undefined ? z : `<mark class="r${r}">${z}</mark>`; }).join('')}</span>`).join(' ')}</p>`,
      nar: `<div class="ramka"><h3>Powtórzenia i odległości między nimi</h3><ul class="powt">${rep.map((r, k) => `<li><mark class="r${k}">${r.t}</mark> co ${r.odl} liter</li>`).join('')}</ul>${dlugosc}</div>${klodki}
        <h3>Kolumna ${st.kol + 1} z ${n}: litery po cofnięciu o ${AL[st.k[st.kol]]}</h3><div class="slupki pary">${AL.split('').map(l => `<span title="${l}"><i class="a" style="height:${(cz[l] || 0) / kolumna.length * 100 / M * 74}px"></i><i class="b" style="height:${PL[l] / M * 74}px"></i><b>${l}</b></span>`).join('')}</div><p class="opis"><i class="kw a"></i> ta kolumna <i class="kw b"></i> język polski</p>`,
      akcje, klawisz
    };
  };

  // ── 5. Morse ──────────────────────────────────────────────────────────────
  let ctx = null, grane = [];
  const cisza = () => { grane.forEach(o => { try { o.stop(); } catch { /* już skończył */ } }); grane = []; };
  function graj(kody) {
    cisza(); ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); const j = .085; let t = ctx.currentTime + .05;
    for (const k of kody) { if (k === ' ') { t += 4 * j; continue; } for (const z of k) { if (z === '?') { const n = 2 * j, b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * n), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .1; const o = ctx.createBufferSource(); o.buffer = b; o.connect(ctx.destination); o.start(t); grane.push(o); t += n + j; continue; } const o = ctx.createOscillator(), g = ctx.createGain(), d = z === '.' ? j : 3 * j; o.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .006); g.gain.setValueAtTime(.16, t + d - .006); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .02); grane.push(o); t += d + j; } t += 2 * j; }
  }
  N.cisza = cisza;
  const drzewo = (() => { const wz = {}; for (const [l, k] of Object.entries(S.MORSE)) wz[k] = l; let li = '', kr = ''; const xy = k => { let x = 200, d = 100; for (const z of k) { x += z === '.' ? -d : d; d /= 2; } return [x, 16 + k.length * 38]; }; const idz = k => { const [x, y] = xy(k); for (const z of ['.', '-']) { const n = k + z; if (!Object.keys(wz).some(q => q.startsWith(n))) continue; const [a, b] = xy(n); li += `<path class="${z === '.' ? 'kr' : 'ks'}" d="M${x} ${y}L${a} ${b}"/>`; idz(n); if (wz[n]) kr += `<g class="wezel" data-a="l:${wz[n]}" data-kod="${n}"><circle cx="${a}" cy="${b}" r="11.500"/><text x="${a}" y="${b}" dy=".36em">${wz[n]}</text></g>`; } }; idz(''); return `<svg class="drzewo" viewBox="0 0 400 184"><text class="str" x="70" y="22">kropka: w lewo</text><text class="str" x="330" y="22">kreska: w prawo</text>${li}<circle class="korzen" cx="200" cy="16" r="6"/>${kr}</svg>`; })();
  N.morse = (s, st, zmien) => {
    const zn = s.d.znaki, idx = zn.map((x, i) => x.k ? i : -1).filter(i => i >= 0), dalej = v => { const i = idx.indexOf(st.i); st.i = idx[Math.max(0, Math.min(idx.length - 1, i + v))]; };
    const rys = k => [...k].map(z => `<i class="${z === '.' ? 'k' : z === '-' ? 'd' : 'plama'}"></i>`).join('');
    return {
      pasek: false,
      dok: `<div class="tasma"><span class="slowo">${zn.map((x, i) => x.k ? `<button type="button" class="mk ${i === st.i ? 'wyb' : ''}" data-a="i:${i}" tabindex="-1" aria-label="${x.k.replace(/\./g, 'kropka ').replace(/-/g, 'kreska ').replace(/\?/g, 'plama ')}"><span>${rys(x.k)}</span><b>${st.t[i] || '&nbsp;'}</b></button>` : '</span><span class="slowo">').join('')}</span></div>`,
      nar: `<div class="rzad">${guz('graj', 'Posłuchaj litery')}${guz('grajw', 'Posłuchaj całości')}</div><div class="teraz" aria-live="polite">${rys(zn[st.i].k)}</div>${drzewo}<div class="klaw">${AL.split('').map(l => `<button type="button" data-a="l:${l}" class="${st.t[st.i] === l ? 'ta' : ''}">${l}</button>`).join('')}<button type="button" class="kas" data-a="l:" aria-label="Usuń literę">⌫</button></div>`,
      akcje: { i: v => { st.i = +v; zmien(); }, l: v => { st.t[st.i] = v; dalej(v ? 1 : 0); zmien(); }, graj: () => graj([zn[st.i].k]), grajw: () => graj(zn.map(x => x.k || ' ')) },
      klawisz: e => { const l = e.key.toUpperCase(); if (/^[A-Z]$/.test(l) && !e.ctrlKey && !e.metaKey && !e.altKey) { st.t[st.i] = l; dalej(1); zmien(); return true; } if (e.key === 'Backspace') { if (!st.t[st.i]) dalej(-1); st.t[st.i] = ''; zmien(); return true; } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { dalej(e.key === 'ArrowRight' ? 1 : -1); zmien(); return true; } }
    };
  };

  // ── 6. Namierzanie ────────────────────────────────────────────────────────
  N.namierzanie = (s, st, zmien) => {
    const M = MORZE, xy = ([l, f]) => [(l - M.lewo) * M.skala, (S.merc(M.gora) - S.merc(f)) * M.skala];
    const linia = i => { const [x, y] = xy(s.stacje[i].m), a = st.kat[i] * Math.PI / 180; return `M${x} ${y}L${x + Math.sin(a) * 1500} ${y - Math.cos(a) * 1500}`; };
    return {
      dok: `<p class="szyfr">${esc(s.d.szyfr)}</p><h3>Meldunki stacji</h3><ul class="meldunki">${s.stacje.map((x, i) => `<li><b class="nrs p${i}">${i + 1}</b><span>${esc(x.meldunek)}</span></li>`).join('')}</ul>`,
      nar: `<svg class="morze" viewBox="0 0 ${M.w} ${M.h}"><path class="lad" d="${M.lad}"/>${s.stacje.map((x, i) => `<path class="promien p${i}" d="${linia(i)}"/>`).join('')}${Object.entries(s.porty).map(([k, m]) => { const [x, y] = xy(m); return `<g class="port ${st.port === k ? 'wyb' : ''}" data-a="port:${k}"><circle class="pole" cx="${x}" cy="${y}" r="22"/><circle cx="${x}" cy="${y}" r="8"/></g>`; }).join('')}${s.stacje.map((x, i) => { const [a, b] = xy(x.m); return `<g class="stacja"><circle cx="${a}" cy="${b}" r="13"/><text x="${a}" y="${b}" dy=".36em">${i + 1}</text></g>`; }).join('')}</svg>
        ${s.stacje.map((x, i) => `<div class="antena"><label for="ant${i}"><i class="kropka p${i}"></i>${x.n}</label>${guz(`kat:${i},-1`, '−', `aria-label="${x.n}: o stopień mniej"`)}<input type="range" id="ant${i}" min="0" max="180" step="1" value="${Math.round(st.kat[i])}">${guz(`kat:${i},1`, '+', `aria-label="${x.n}: o stopień więcej"`)}<output id="kat${i}">${Math.round(st.kat[i])}°</output></div>`).join('')}
        <div class="porty">${Object.keys(s.porty).map(k => guz(`port:${k}`, s.nazwyPortow[k], `aria-pressed="${st.port === k}"`, 'maly')).join('')}</div><p class="opis">0° to północ, 90° wschód, 180° południe. Położenie stacji jest umowne.</p>`,
      brak: () => st.port ? '' : 'Najpierw wybierz port.',
      akcje: { kat: v => { const [i, d] = v.split(',').map(Number); st.kat[i] = Math.max(0, Math.min(180, Math.round(st.kat[i]) + d)); zmien(); }, port: v => { st.port = v; zmien(); } },
      po(el) { s.stacje.forEach((_, i) => { el.querySelector('#ant' + i).oninput = e => { st.kat[i] = +e.target.value; el.querySelector('.promien.p' + i).setAttribute('d', linia(i)); el.querySelector('#kat' + i).textContent = st.kat[i] + '°'; }; }); }
    };
  };

  // ── 7. Spalona księga ─────────────────────────────────────────────────────
  N.ksiega = (s, st, zmien) => {
    const slowa = [...s.spalone.map(k => s.ksiega[k]), ...s.falszywe].sort((a, b) => a.localeCompare(b)), zajete = Object.values(st.w), kody = Object.keys(s.ksiega).sort((a, b) => a - b);
    return {
      pasek: false,
      dok: `<div class="grupy">${s.grupy.map(k => { const sp = s.spalone.includes(k); return `<button type="button" class="grupa ${sp ? 'luka' : ''} ${st.k === k ? 'wyb' : ''}" ${sp ? `data-a="k:${k}"` : 'disabled'}><b>${k}</b><i>${sp ? st.w[k] || '?' : s.ksiega[k]}</i></button>`; }).join('')}</div>`,
      nar: `<div class="ksiazka"><h3>Księga kodowa</h3><ol>${kody.map(k => { const sp = s.spalone.includes(k); return `<li class="${sp ? 'spalona' : ''} ${st.k === k ? 'wyb' : ''}">${sp ? `<button type="button" data-a="k:${k}"><b>${k}</b><span>${st.w[k] || 'spalone'}</span></button>` : `<b>${k}</b><span>${s.ksiega[k]}</span>`}</li>`; }).join('')}</ol></div>
        <p class="opis">${st.k ? `Które słowo kryje się pod grupą <b>${st.k}</b>?` : 'Kliknij spaloną grupę, a potem słowo.'}</p><div class="porty">${slowa.map(w => guz(`s:${w}`, w, st.k ? `aria-pressed="${st.w[st.k] === w}"` : 'disabled', 'maly' + (zajete.includes(w) ? ' uzyta' : ''))).join('')}</div>`,
      akcje: { k: v => { st.k = st.k === v ? null : v; zmien(); }, s: v => { for (const k in st.w) if (st.w[k] === v) delete st.w[k]; st.w[st.k] = v; st.k = s.spalone.find(k => !st.w[k]) || null; zmien(); } }
    };
  };

  // ── 8. Kwadrat ADFGVX ─────────────────────────────────────────────────────
  N.kwadrat = (s, st, zmien) => {
    const D = s.d, O = S.OZN, zaj = Object.values(st.f), przyp = {}; D.pary.forEach(p => { const i = O.indexOf(p[0]) * 6 + O.indexOf(p[1]); przyp[i] = (przyp[i] || 0) + 1; });
    const wst = v => { for (const k in st.f) if (st.f[k] === v) delete st.f[k]; if (v) st.f[st.w] = v; else delete st.f[st.w]; if (v) { const w = Array.from({ length: D.luk }, (_, i) => i).find(i => !st.f[i]); st.w = w === undefined ? st.w : w; } zmien(); };
    return {
      pasek: false,
      dok: `<div class="pary">${D.pary.map(p => { const i = O.indexOf(p[0]) * 6 + O.indexOf(p[1]); return `<button type="button" class="para ${i === st.w ? 'wyb' : ''}" ${i < D.luk ? `data-a="p:${i}"` : 'disabled'}><b>${p}</b><i>${i < D.luk ? st.f[i] || '?' : D.pole[i]}</i></button>`; }).join('')}</div>`,
      nar: `<table class="kwadrat"><tr><th></th>${[...O].map(z => `<th scope="col">${z}</th>`).join('')}</tr>${[...O].map((z, w) => `<tr><th scope="row">${z}</th>${[0, 1, 2, 3, 4, 5].map(k => { const i = w * 6 + k; return i < D.luk ? `<td><button type="button" class="${i === st.w ? 'wyb' : ''}" data-a="p:${i}" aria-label="Pole ${z}${O[k]}">${st.f[i] || '?'}</button></td>` : `<td>${D.pole[i]}</td>`; }).join('')}</tr>`).join('')}</table>
        <p class="opis">${st.w === null ? 'Kliknij puste pole tabeli, a potem literę.' : `Pole <b>${O[Math.floor(st.w / 6)]}${O[st.w % 6]}</b> występuje w wiadomości ${TH.ile(przyp[st.w] || 0, 'raz', 'razy', 'razy')}.`}</p><div class="porty">${D.brak.map(l => guz(`l:${l}`, l, st.w === null ? 'disabled' : `aria-pressed="${st.f[st.w] === l}"`, 'litera' + (zaj.includes(l) ? ' uzyta' : ''))).join('')}${guz('l:', '⌫', (st.w !== null && st.f[st.w] ? '' : 'disabled') + ' aria-label="Usuń literę"', 'litera')}</div>`,
      akcje: { p: v => { st.w = st.w === +v ? null : +v; zmien(); }, l: wst },
      klawisz: e => { const l = e.key.toUpperCase(); if (st.w !== null && D.brak.includes(l) && !e.ctrlKey) { wst(l); return true; } if (st.w !== null && e.key === 'Backspace') { wst(''); return true; } }
    };
  };

  // ── 9. Kratownica: gracz sam wycina dziewięć okienek ──────────────────────
  N.kratownica = (s, st, zmien) => {
    const p = s.d.bloki[st.b], grupa = Object.fromEntries(st.d.map(n => [S.grupaPol(n), n])), widac = S.okienka(st.d, st.o), pierwsze = st.b === 0 && st.o === 0;
    const cz = o => S.okienka(st.d, o).map(n => p[n]).join(''), pocz = S.litery(s.poczatek).slice(0, 9);
    return {
      dok: `<div class="porty">${s.d.bloki.map((_, i) => guz(`b:${i}`, `Kartka ${i + 1}`, `aria-pressed="${st.b === i}"`, 'maly')).join('')}</div><div class="krata">${[...p].map((z, n) => { const ok = widac.includes(n), zam = pierwsze && !ok && grupa[S.grupaPol(n)] !== undefined; return `<button type="button" class="${ok ? 'ok' : zam ? 'zam' : ''}" data-a="d:${n}" ${pierwsze ? '' : 'disabled'} aria-label="${z}, wiersz ${Math.floor(n / 6) + 1}, kolumna ${n % 6 + 1}${ok ? ', okienko' : zam ? ', zamknięte' : ''}" aria-pressed="${ok}">${z}</button>`; }).join('')}</div>`,
      nar: `<h3>Pierwsze dziewięć liter depeszy</h3><p class="wzorzec">${[...pocz].map((l, i) => `<span class="${cz(0)[i] === l && st.b === 0 ? 'jest' : ''}"><i>${i + 1}</i>${l}</span>`).join('')}</p><p class="opis">Klikaj litery na kartce, żeby wyciąć okienka. Wycięte: <b>${st.d.length}</b> z 9.</p>
        <h3>Co widać po kolejnych obrotach karty</h3><ol class="cwierci">${[0, 1, 2, 3].map(o => `<li><button type="button" data-a="o:${o}" aria-pressed="${st.o === o}"><span>${['początek', 'ćwierć obrotu', 'pół obrotu', 'trzy ćwierci'][o]}</span><b>${cz(o) || '…'}</b></button></li>`).join('')}</ol>
        <div class="rzad">${guz('czysc', 'Zacznij z nową kartą', st.d.length ? '' : 'disabled', 'maly')}</div><p class="opis">Okienka wycina się w położeniu początkowym, na kartce 1. Szare pola odsłoni obrót karty.</p>`,
      brak: () => st.d.length < 9 ? `Karta ma mieć dziewięć okienek. Wycięte: ${st.d.length}.` : '',
      akcje: { d: v => { const n = +v; if (st.d.includes(n)) st.d = st.d.filter(x => x !== n); else if (st.d.length < 9 && grupa[S.grupaPol(n)] === undefined) st.d.push(n); else return; zmien(); }, o: v => { st.o = +v; zmien(); }, b: v => { st.b = +v; zmien(); }, czysc: () => { st.d = []; st.o = 0; st.b = 0; zmien(); } }
    };
  };

  // ── 10. Zagłuszanie: porównanie taśmy z książką ───────────────────────────
  N.przeplot = (s, st, zmien) => {
    const t = s.d.strumien, zn = st.zn.slice().sort((a, b) => a - b), ILE = 60;
    return {
      dok: `<p class="szyfr piatki">${piatki(t)}</p><h3>Kartka z Biblii</h3><p class="biblia">${esc(s.ksiazka)}</p>`,
      nar: `<h3>Początek taśmy, litera po literze</h3><div class="tasma2">${[...t.slice(0, ILE)].map((z, i) => `<button type="button" class="${st.zn.includes(i) ? 'ok' : ''}" data-a="zn:${i}" aria-pressed="${st.zn.includes(i)}"><small>${i + 1}</small>${z}</button>`).join('')}</div>
        <p class="opis">Klikaj litery, których nie ma na kartce z Biblii. ${zn.length ? `Zaznaczone miejsca: <b>${zn.map(x => x + 1).join(', ')}</b>.` : ''}</p>
        <div class="rzad">${guz('k:-1', '−', 'aria-label="Rzadszy rytm o jeden mniej"' + (st.k <= 2 ? ' disabled' : ''), 'duzy')}<output class="wart">Rozkaz: co <b>${st.k}.</b> litera</output>${guz('k:1', '+', 'aria-label="O jeden więcej"' + (st.k >= 9 ? ' disabled' : ''), 'duzy')}</div>
        <div class="rzad">${guz('o:-1', '−', 'aria-label="Zacznij o literę wcześniej"' + (st.o <= 0 ? ' disabled' : ''), 'duzy')}<output class="wart">Zaczynając od miejsca <b>${st.o + 1}</b></output>${guz('o:1', '+', 'aria-label="Zacznij o literę później"' + (st.o >= st.k - 1 ? ' disabled' : ''), 'duzy')}</div>`,
      akcje: { zn: v => { const i = +v; st.zn = st.zn.includes(i) ? st.zn.filter(x => x !== i) : [...st.zn, i]; zmien(); }, k: v => { st.k = Math.max(2, Math.min(9, st.k + +v)); st.o = Math.min(st.o, st.k - 1); zmien(); }, o: v => { st.o = Math.max(0, Math.min(st.k - 1, st.o + +v)); zmien(); } }
    };
  };

  // ── 11. Kolumny ───────────────────────────────────────────────────────────
  N.kolumny = (s, st, zmien) => {
    const zam = (a, b) => { if (b < 0 || b >= st.u.length) return; [st.u[a], st.u[b]] = [st.u[b], st.u[a]]; };
    return {
      dok: `<p class="szyfr piatki">${piatki(s.d.paski.join(''))}</p>`,
      nar: `<div class="paski">${st.u.map((p, i) => `<div class="pas ${st.w === i ? 'wyb' : ''}"><button type="button" class="srodek" data-a="w:${i}" aria-label="Pasek ${i + 1}" aria-pressed="${st.w === i}">${[...s.d.paski[p]].map(z => `<span>${z}</span>`).join('')}</button><div class="str">${guz(`l:${i}`, '‹', `aria-label="Pasek ${i + 1} w lewo"${i ? '' : ' disabled'}`)}${guz(`r:${i}`, '›', `aria-label="Pasek ${i + 1} w prawo"${i < st.u.length - 1 ? '' : ' disabled'}`)}</div></div>`).join('')}</div><p class="opis">Przesuwaj paski strzałkami albo kliknij dwa paski, żeby zamienić je miejscami. Czyta się wierszami.</p>`,
      akcje: { l: v => { zam(+v, +v - 1); st.w = null; zmien(); }, r: v => { zam(+v, +v + 1); st.w = null; zmien(); }, w: v => { if (st.w === null) st.w = +v; else { zam(st.w, +v); st.w = null; } zmien(); } }
    };
  };

  // ── 12. Enigma ────────────────────────────────────────────────────────────
  const RZEDY = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
  let pisanie = null;
  /** lampki Enigmy zapalają się litera po literze, a tekst rośnie w dolnym pasku */
  N.pisz = tekst => new Promise(gotowe => {
    clearInterval(pisanie); const L = [...document.querySelectorAll('.lampy i')], cel = document.querySelector('.odczyt-tekst'), krok = matchMedia('(prefers-reduced-motion:reduce)').matches ? tekst.length : 1; let i = 0;
    cel.classList.remove('puste'); pisanie = setInterval(() => { L.forEach(x => x.classList.toggle('swieci', x.dataset.l === tekst[i])); i += krok; cel.textContent = piatki(tekst.slice(0, i)); if (i > tekst.length || !document.contains(cel)) { clearInterval(pisanie); L.forEach(x => x.classList.remove('swieci')); gotowe(); } }, 32);
  });
  N.enigma = (s, st, zmien, gra) => {
    const v = s.wariant, c = s.d.szyfr, R = S.RODZAJE.enigma, slowo = (s.slowa || [])[st.sl], jaw = R.odczyt(s, st);
    const stale = i => (v === 'slowo' && i !== s.nieznany) || v === 'kable', wyborW = v === 'klucz' || v === 'bomba', petla = st.petla || [];
    const wir = `<div class="wirniki">${[0, 1, 2].map(i => `<div class="wirnik ${stale(i) ? 'staly' : ''}">${wyborW ? `<button type="button" class="nazwa" data-a="w:${i}" aria-label="Wirnik ${st.w[i]}, zmień">${st.w[i]}</button>` : `<span class="nazwa">${st.w[i]}</span>`}<div class="beben">${guz(`p:${i},1`, '▲', `aria-label="Wirnik ${i + 1}: następna litera"${stale(i) ? ' disabled' : ''}`)}<small>${lit(st.poz[i] + 1)}</small><b>${AL[st.poz[i]]}</b><small>${lit(st.poz[i] - 1)}</small>${guz(`p:${i},-1`, '▼', `aria-label="Wirnik ${i + 1}: poprzednia litera"${stale(i) ? ' disabled' : ''}`)}</div></div>`).join('')}</div>`;
    const lampy = `<div class="lampy" aria-hidden="true">${RZEDY.map(r => `<div>${[...r].map(l => `<i data-l="${l}">${l}</i>`).join('')}</div>`).join('')}</div>`;
    const wolne = AL.split('').filter(l => !st.kable.some(k => k.includes(l))), dane = s.dane.kable || [];
    const lacznica = v === 'kable' ? `<div class="lacznica"><h3>Łącznica: ${st.kable.length} z 10 kabli</h3><div class="gniazda">${AL.split('').map(l => { const k = st.kable.find(q => q.includes(l)); const staly = k && dane.includes(k), i = k ? st.kable.indexOf(k) : -1; return `<button type="button" data-a="g:${l}" class="${k ? 'kab c' + i : ''} ${st.wt === l ? 'wyb' : ''}" ${staly ? 'disabled' : ''} aria-label="${l}${k ? ' połączone z ' + k.replace(l, '') : ', wolne'}">${l}<small>${k ? k.replace(l, '') : ''}</small></button>`; }).join('')}</div><p class="opis">Kliknij dwie wolne litery, żeby je połączyć. Kliknij własny kabel, żeby go wyjąć. Wolne: ${wolne.length}.</p></div>` : '';
    const kol = slowo ? S.kolizje(c, slowo, st.od) : [], czysto = !kol.some(Boolean);
    const ileW = {}; if (v === 'bomba') petla.forEach(i => { for (const z of [slowo[i], c[i]]) ileW[z] = (ileW[z] || 0) + 1; });
    const wstazka = slowo ? `<div class="wstazka"><div class="ws">${[...c].map((z, i) => { const w = i >= st.od && i < st.od + slowo.length ? slowo[i - st.od] : '', kl = v === 'bomba' && w && czysto; return `<${kl ? `button type="button" data-a="petla:${i}" aria-pressed="${petla.includes(i)}" aria-label="Para ${i + 1}: ${w} i ${z}"` : 'span'} class="${w ? (w === z ? 'zle' : 'wz') : ''}"><em>${w}</em><b>${z}</b></${kl ? 'button' : 'span'}>`; }).join('')}</div></div>` : '';
    let panel = '';
    if (v === 'klucz') panel = `<table class="klucze"><caption>Tabela kluczy, październik</caption><tr><th>Dzień</th><th>Wirniki</th><th>Ustawienie</th></tr>${s.tabela.map(r => `<tr><td>${r[0]}</td><td${r[1] ? '' : ' class="podarte"'}>${r[1] || '<span>podarte</span>'}</td><td>${r[2]}</td></tr>`).join('')}</table><p class="zasada">${s.zasada}</p>`;
    if (v === 'slowo') panel = `${wstazka}<div class="rzad">${guz('od:-1', '‹', 'aria-label="Słowo w lewo"' + (st.od ? '' : ' disabled'), 'duzy')}<span class="lampka ${czysto ? 'swieci' : 'czerw'}">${czysto ? 'Tu może stać' : 'Litera trafia na samą siebie'}</span>${guz('od:1', '›', 'aria-label="Słowo w prawo"' + (st.od < c.length - slowo.length ? '' : ' disabled'), 'duzy')}</div>`;
    const kat = v === 'slowo' && czysto ? S.katalog(st, s.nieznany, slowo, st.od) : null;
    if (v === 'bomba') panel = `<h3>Początek depeszy</h3><div class="porty">${s.slowa.map((w, i) => guz(`sl:${i}`, w, `aria-pressed="${st.sl === i}"`, 'maly')).join('')}</div>${wstazka}<div class="rzad"><span class="lampka ${czysto ? 'swieci' : 'czerw'}">${czysto ? 'Bez sprzeczności' : 'Litera trafia na samą siebie'}</span></div>${czysto ? `<h3>Pętla liter</h3><p class="opis">Klikaj pary na wstążce, żeby ułożyć zamknięty łańcuch.</p><p class="petla">${petla.length ? petla.slice().sort((a, b) => a - b).map(i => `<span>${[slowo[i], c[i]].map(z => `<b class="${ileW[z] === 2 ? 'ok' : ''}">${z}</b>`).join('–')}</span>`).join('') : '<em>jeszcze pusta</em>'}</p>` : ''}<div class="rzad">${guz('bomba', 'Uruchom bombę', czysto && petla.length ? '' : 'disabled', 'glowny')}</div><div class="stopy" role="status">${st.stop === null ? '' : st.stop.length ? 'Maszyna zatrzymała się: ' + st.stop.map((q, i) => guz(`stop:${i}`, `${q.w.join(' ')} · ${q.poz.map(x => AL[x]).join('')}`)).join('') : 'Sprawdzono 105 456 ustawień. Żadne nie pasuje.'}</div>`;
    return {
      dok: `<p class="szyfr piatki">${piatki(c)}</p>${v === 'kable' ? `<h3>Tekst z ostatniego przepisania</h3><p class="odczyt-k">${[...(st.odcz || jaw)].map(z => wolne.includes(z) ? `<u>${z}</u>` : z).join('')}</p><p class="opis">Podkreślone litery nie mają kabla.</p>` : ''}${panel}`,
      nar: `<div class="maszyna">${wir}${lampy}</div>${kat ? `<div class="katalog"><h3>Katalog dla miejsca ${st.od + 1}: co wyjdzie z liter ${slowo.slice(0, 4)}</h3><div>${kat.map(([l, x]) => `<button type="button" data-a="q:${l}" aria-pressed="${AL[st.poz[s.nieznany]] === l}"><i>${l}</i>${x}</button>`).join('')}</div></div>` : v === 'slowo' ? '<p class="opis">Katalog otworzy się, gdy słowo stanie w miejscu, w którym może stać.</p>' : ''}`,
      pod: lacznica,
      grupuj: true,
      akcje: {
        p: q => { const [i, d] = q.split(',').map(Number); st.poz[i] = mod(st.poz[i] + d, 26); zmien(); },
        w: i => { const K = ['I', 'II', 'III'], n = K[(K.indexOf(st.w[i]) + 1) % 3], j = st.w.indexOf(n); [st.w[i], st.w[j]] = [st.w[j], st.w[i]]; zmien(); },
        od: d => { st.od = Math.max(0, Math.min(c.length - slowo.length, st.od + +d)); zmien(); }, sl: i => { st.sl = +i; st.stop = null; st.petla = []; zmien(); }, q: l => { st.poz[s.nieznany] = nr(l); zmien(); }, petla: i => { st.petla = petla.includes(+i) ? petla.filter(x => x !== +i) : [...petla, +i]; zmien(); },
        bomba: (_, el) => { if (!S.petla(slowo, c, petla)) return gra.kara('Maszyna nie rusza. To nie jest zamknięta pętla: każda litera musi łączyć dokładnie dwie pary.'); el.disabled = true; const o = document.querySelector('.stopy'); o.innerHTML = '<span class="kreci"><i></i><i></i><i></i></span> Bębny się obracają…'; setTimeout(() => { st.stop = S.bomba(c, slowo, 0); zmien(); }, 900); },
        stop: i => { const q = st.stop[+i]; st.w = q.w.slice(); st.poz = q.poz.slice(); zmien(); },
        g: l => { const k = st.kable.find(q => q.includes(l)); if (k) { if (!dane.includes(k)) st.kable = st.kable.filter(q => q !== k); st.wt = null; } else if (st.wt === l) st.wt = null; else if (st.wt) { if (st.kable.length < 10) st.kable.push([st.wt, l].sort().join('')); st.wt = null; } else st.wt = l; zmien(); }
      }
    };
  };
})();
