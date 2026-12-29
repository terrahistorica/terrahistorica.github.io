// ============================================================================
//  Testy kampanii (13 osobnych gier, js/kampanie/)
//      node narzedzia/testy-kampanii.js               – wszystkie, po 6 partii bota na poziom
//      node narzedzia/testy-kampanii.js bank          – jedna kampania
//      node narzedzia/testy-kampanii.js bank partie=30 poz=sredni     (naraz=2: mniej procesów równolegle)
//  Sprawdza: komplet plików i rozdziałów, brak wyjątków, brak NaN w stanie, ten sam wynik po zapisie i wczytaniu (powtarzalność),
//  czy bot kończy każdy rozdział i jak często wygrywa na każdym poziomie. Kod wyjścia 1 = coś nie działa.
// ============================================================================
'use strict';
const fs = require('fs'), path = require('path'), G = p => path.join(__dirname, '..', 'js', 'kampanie', p);
globalThis.window = globalThis; const KG = require(G('rdzen.js')); require(G('spis.js'));
const ARG = process.argv.slice(2), opc = Object.fromEntries(ARG.filter(a => a.includes('=')).map(a => a.split('='))), wyb = ARG.filter(a => !a.includes('=')), PARTIE = Number(opc.partie || 6), POZ = opc.poz ? [opc.poz] : Object.keys(KG.POZIOMY);
// Każda para kampania–poziom idzie w osobnym procesie, kilka naraz (naraz=N); proces pojedynczej pary dostaje dopisek „czesc=1”
const ZADANIA = (wyb.length ? wyb : KG.KOLEJNOSC).flatMap(id => POZ.map(p => [id, p]));
if (!opc.czesc && ZADANIA.length > 1) {
  const naraz = Number(opc.naraz) || Math.max(2, Math.min(wyb.length === 1 ? 2 : 6, Math.floor(require('os').cpus().length / 3))), W = []; let i = 0, trwa = 0;
  const koniec = () => { let d = 0, z = 0, id = ''; W.forEach((x, n) => { const l = x.t.split('\n').filter(Boolean), m = x.t.match(/WYNIK (\d+) (\d+)/); if (m) { d += +m[1]; z += +m[2]; } else { z++; console.log(`  ✘ BŁĄD: ${ZADANIA[n].join(' ')} – proces przerwany`); } if (ZADANIA[n][0] !== id) { id = ZADANIA[n][0]; console.log('\n' + l[0]); } console.log(l.slice(1).filter(q => !q.startsWith('WYNIK')).join('\n')); });
    console.log(`\n${z ? `✘ ${z} sprawdzeń NIE przeszło, ${d} przeszło.` : `✔ Wszystkie ${d} sprawdzeń przeszło.`}`); process.exit(z ? 1 : 0); };
  const start = () => { while (trwa < naraz && i < ZADANIA.length) { const n = i++, [id, p] = ZADANIA[n], q = require('child_process').spawn(process.execPath, [__filename, id, 'poz=' + p, 'partie=' + PARTIE, 'czesc=1']); let x = ''; trwa++; q.stdout.on('data', y => { x += y; }); q.stderr.on('data', y => { x += y; }); q.on('close', () => { W[n] = { t: x }; trwa--; if (i >= ZADANIA.length && !trwa) koniec(); else start(); }); } };
  start(); return;
}
let dobrze = 0, zle = 0; const ok = (t, w, x) => { if (w) dobrze++; else { zle++; console.log(`  ✘ BŁĄD: ${t}${x ? ' – ' + String(x).slice(0, 900) : ''}`); } };
const zepsute = g => { const l = [], idz = (x, s, gl) => { if (gl > 40) { l.push(s + ' (pętla)'); return; } if (typeof x === 'number' && !Number.isFinite(x)) l.push(s); else if (typeof x === 'function' || x instanceof Map || x instanceof Set) l.push(s + ' (nie zapisze się)'); else if (x && typeof x === 'object') for (const q in x) idz(x[q], s + '.' + q, gl + 1); }; idz(g, 'k', 0); return l; };
const zlyTekst = t => /undefined|NaN|\[object|Infinity/.test(String(t)), kop = x => JSON.parse(JSON.stringify(x));
const lista = wyb.length ? wyb : KG.KOLEJNOSC;
for (const id of lista) {
  const X = KG.SPIS[id]; console.log(`\n${X ? X.ikona + ' ' + X.nazwa + ' – ' + X.gatunek : id}`);
  const pliki = [`${id}.js`, `${id}-ekran.js`, `${id}.css`]; ok('są pliki zasad, ekranu i wyglądu', pliki.every(p => fs.existsSync(G(p))), pliki.filter(p => !fs.existsSync(G(p))).join(', ')); if (!X || !fs.existsSync(G(`${id}.js`))) continue;
  try { require(G(`${id}.js`)); } catch (e) { ok('plik zasad się wczytuje', false, e.stack); continue; }
  const D = KG.GRY[id]; ok('kampania ma nowa, zacznij, cele, epilog i bot', D && ['nowa', 'zacznij', 'cele', 'epilog', 'bot'].every(f => typeof D[f] === 'function')); if (!D) continue;
  const css = fs.existsSync(G(`${id}.css`)) ? fs.readFileSync(G(`${id}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') : ''; const obce = [...css.matchAll(/(^|[{}])\s*([^{}@]+)\{/g)].flatMap(m => m[2].split(/,(?![^()]*\))/).map(s => s.trim())).filter(s => s && !s.includes('kg-' + id) && !/^(from|to|[\d.]+%)$/.test(s)); ok('każda reguła CSS dotyczy tylko tej kampanii', !obce.length, obce.slice(0, 5).join(' | '));
  const N = X.rozdzialy.length;
  for (const poz of POZ) {
    const wyn = X.rozdzialy.map(() => ({ g: 0, w: 0, m: 0 })); let ms = 0;
    for (let p = 0; p < PARTIE; p++) {
      const wybor = X.wybor ? X.wybor.l[p % X.wybor.l.length].id : undefined; let k;
      try { k = KG.nowa(id, { poz, wybor, ziarno: 1000 + p * 137 }); } catch (e) { ok(`nowa partia (${poz})`, false, e.stack); break; }
      for (let nr = 1; nr <= N; nr++) {
        const start = JSON.stringify(k); let kon = null;
        for (let pr = 0; pr < (pr0(poz)); pr++) {
          const x = JSON.parse(start); x.los = (x.los + pr * 7919) % 2147483646 + 1; const t = Date.now();
          try { const c = D.cele(x); if (!c.length || zlyTekst(JSON.stringify(c))) ok(`${poz} r${nr}: cele`, false, JSON.stringify(c)); D.bot(x); } catch (e) { ok(`${poz} r${nr}: bot bez wyjątku`, false, e.stack); kon = 'blad'; break; }
          ms += Date.now() - t; const z = zepsute(x); if (z.length) { ok(`${poz} r${nr}: poprawny stan`, false, z.slice(0, 5).join(', ')); kon = 'blad'; break; }
          if (D.kontrola) { const b = D.kontrola(x); if (b) ok(`${poz} r${nr}: kontrola stanu`, false, b); }
          if (!x.wynik) { ok(`${poz} r${nr}: bot kończy rozdział`, false); kon = 'blad'; break; } if (zlyTekst(x.wynik.tekst)) ok(`${poz} r${nr}: tekst wyniku`, false, x.wynik.tekst);
          if (pr === 0) { wyn[nr - 1].g++; if (x.wynik.wygrana) { wyn[nr - 1].w++; wyn[nr - 1].m += x.wynik.medal; }
            if (p === 0) { const y = JSON.parse(start); y.los = y.los % 2147483646 + 1; D.bot(y); ok(`${poz} r${nr}: ten sam los daje ten sam wynik`, JSON.stringify(y) === JSON.stringify(x)); } }
          if (x.wynik.wygrana) { kon = x; break; } if (!kon) kon = x;
        }
        if (kon === 'blad' || !kon) break; k = kop(kon); if (!k.wynik.wygrana) { k.wynik = null; KG.wygrana(k, 1, 'dalej mimo porażki'); }
        if (nr < N) { try { KG.nastepny(k); } catch (e) { ok(`${poz}: przejście do rozdziału ${nr + 1}`, false, e.stack); break; } if (k.nr !== nr + 1) { ok(`${poz}: przejście do rozdziału ${nr + 1}`, false); break; } } else ok(`${poz}: epilog`, !zlyTekst(D.epilog(k)) && String(D.epilog(k)).length > 20);
      }
    }
    console.log(`  ${KG.POZIOMY[poz].nazwa.padEnd(8)} wygrane bota: ${wyn.map((w, i) => `${i + 1}: ${w.w}/${w.g}${w.w ? ' (' + (w.m / w.w).toFixed(1) + ')' : ''}`).join('  ')}  · ${ms} ms`);
  }
}
function pr0(poz) { return poz === 'latwy' ? 4 : 8; }   // tyle razy bot próbuje rozdziału, zanim gra pójdzie dalej mimo porażki
if (opc.czesc) { console.log(`WYNIK ${dobrze} ${zle}`); process.exit(zle ? 1 : 0); }
console.log(`\n${zle ? `✘ ${zle} sprawdzeń NIE przeszło, ${dobrze} przeszło.` : `✔ Wszystkie ${dobrze} sprawdzeń przeszło.`}`); process.exit(zle ? 1 : 0);
