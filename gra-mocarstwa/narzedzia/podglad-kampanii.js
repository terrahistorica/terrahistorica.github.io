// ============================================================================
//  Podgląd kampanii w prawdziwej przeglądarce (Chrome bez okna): zrzuty ekranu i błędy z konsoli
//      node narzedzia/podglad-kampanii.js bank                               – okładka i ekran, komputer i telefon
//      node narzedzia/podglad-kampanii.js bank nr=3 poz=trudny wyjscie=C:/tmp/zrzuty
//      node narzedzia/podglad-kampanii.js bank skrypt=C:/tmp/proba.js        – własny przebieg
//      node narzedzia/podglad-kampanii.js bank strona=index.html skrypt=…      – cała gra zamiast samej kampanii
//  Skrypt: module.exports = async ({ js, klik, klawisz, przeciagnij, zrzut, czekaj, rozmiar }) => {
//      await js('wyrażenie') → wartość; await klik('selektor CSS'); await klawisz('Enter'); await przeciagnij(x1, y1, x2, y2);
//      await zrzut('nazwa') → plik PNG; await czekaj(300); await rozmiar(390, 844)   (szerokość < 700 = telefon) }
//  W stronie: Mocarstwa.KG.partia() to bieżąca partia.
// ============================================================================
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { spawn } = require('child_process');
const arg = Object.fromEntries(process.argv.slice(3).map(a => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; })), id = process.argv[2] || '';
const KORZEN = path.join(__dirname, '..', '..'), WYJ = path.resolve(arg.wyjscie || path.join(os.tmpdir(), 'podglad-kampanii')), CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
const TYPY = { '.svg': 'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.geojson': 'application/json' };
const spij = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(WYJ, { recursive: true });
  const serwer = http.createServer((q, o) => { const p = path.join(KORZEN, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(KORZEN)) { o.writeHead(403); o.end(); return; } fs.readFile(p, (e, d) => { if (e) { o.writeHead(404); o.end(); } else { o.writeHead(200, { 'Content-Type': (TYPY[path.extname(p)] || 'application/octet-stream') + '; charset=utf-8' }); o.end(d); } }); });
  await new Promise(r => serwer.listen(0, '127.0.0.1', r)); const port = serwer.address().port;
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kg-chrome-')), ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--mute-audio', '--disable-gpu', '--user-data-dir=' + profil, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let kod = 0, ws; const bledy = [];
  try {
    const dp = await new Promise((ok, zle) => { let t = ''; ch.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/127\.0\.0\.1:(\d+)\//); if (m) ok(m[1]); }); setTimeout(() => zle(new Error('Chrome nie wystartował: ' + t)), 20000); });
    const karta = (await (await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x => x.type === 'page');
    ws = new WebSocket(karta.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
    let nr = 0; const czeka = {}; const cdp = (method, params = {}) => new Promise((ok, zle) => { const i = ++nr; czeka[i] = { ok, zle }; ws.send(JSON.stringify({ id: i, method, params })); });
    ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && czeka[m.id]) { const c = czeka[m.id]; delete czeka[m.id]; m.error ? c.zle(new Error(m.error.message)) : c.ok(m.result); } else if (m.method === 'Runtime.exceptionThrown') bledy.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') bledy.push(m.params.args.map(a => a.description || a.value).join(' ')); });
    await cdp('Runtime.enable'); await cdp('Page.enable');
    const js = async w => { const r = await cdp('Runtime.evaluate', { expression: w, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text); return r.result.value; };
    const mysz = (type, x, y, w = {}) => cdp('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }, w));
    const P = { js, czekaj: spij,
      rozmiar: async (w, h) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await spij(200); },
      klik: async s => { const b = await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if (!b) throw new Error('Nie ma elementu: ' + s); await mysz('mouseMoved', b[0], b[1], { buttons: 0 }); await mysz('mousePressed', b[0], b[1]); await mysz('mouseReleased', b[0], b[1]); await spij(80); },
      klikXY: async (x, y) => { await mysz('mousePressed', x, y); await mysz('mouseReleased', x, y); await spij(80); },
      przeciagnij: async (x1, y1, x2, y2) => { await mysz('mousePressed', x1, y1); for (let i = 1; i <= 8; i++) await mysz('mouseMoved', x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8); await mysz('mouseReleased', x2, y2); await spij(80); },
      klawisz: async n => { const t = n.length === 1 ? { text: n } : n === 'Enter' ? { text: '\r' } : {}, kc = { Enter: 13, Escape: 27, ' ': 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[n] || n.toUpperCase().charCodeAt(0); await cdp('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown', key: n, windowsVirtualKeyCode: kc }, t)); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: n, windowsVirtualKeyCode: kc }); await spij(80); },
      zrzut: async n => { const r = await cdp('Page.captureScreenshot', { format: 'png' }), p = path.join(WYJ, `${id || 'lista'}-${n}.png`); fs.writeFileSync(p, Buffer.from(r.data, 'base64')); console.log(p); return p; } };
    const q = new URLSearchParams({ id }); for (const x of ['poz', 'nr', 'wybor', 'ziarno']) if (arg[x]) q.set(x, arg[x]); if (!id) q.delete('id');
    await P.rozmiar(1440, 900); await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/${path.basename(path.dirname(__dirname))}/${arg.strona || 'narzedzia/kampania-podglad.html'}?${q}` }); if (arg.strona) await spij(2500);
    for (let i = 0; i < 300 && !arg.strona && !(await js('!!window.gotowe').catch(() => false)); i++) await spij(100); await spij(400);
    if (arg.skrypt) await require(path.resolve(arg.skrypt))(P);
    else { await P.zrzut('okladka'); if (id) { await js('document.querySelector(".kg-okno [data-d]")?.click()'); await spij(500); await P.zrzut('komputer'); } await P.rozmiar(390, 844); await spij(400); await P.zrzut('telefon'); }
  } catch (e) { console.log('BŁĄD: ' + e.message); kod = 1; }
  if (bledy.length) { kod = 1; console.log(`BŁĘDY W KONSOLI (${bledy.length}):\n` + [...new Set(bledy)].slice(0, 12).join('\n')); } else console.log('Konsola bez błędów.');
  if (ws) ws.close(); ch.kill(); serwer.close(); await spij(300); try { fs.rmSync(profil, { recursive: true, force: true }); } catch (e) { /* Chrome jeszcze zamyka pliki */ } process.exit(kod);
})();
