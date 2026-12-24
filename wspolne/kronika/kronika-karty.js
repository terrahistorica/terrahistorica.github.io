// Karta pracy do kroniki (etap 20): strona do druku z zadaniami i kluczem odpowiedzi. Zadania biorą się z samej kroniki:
//   quiz i pytania do widza → zadanie zamknięte, „kolejność” → numerowanie wydarzeń, gra na mapie → mapa konturowa z numerami,
//   słowniczek → łączenie pojęć, "pytaniaOtwarte": ["…"] w kronice → pytania z miejscem na odpowiedź.

import { hasla, pytaniaQuizu } from './kronika-nauka.js';
import { T, wJezyku } from './kronika-jezyk.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const LITERY = 'abcdefghijklmnop';
const MAKS_PYTAN = 10, MAKS_SLOW = 8;
function pomieszaj(l) {
  const w = l.map((_, i) => i);
  for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; }
  return w.length > 1 && w.every((x, i) => x === i) ? [...w.slice(1), w[0]] : w;
}

/** Mapa konturowa z numerami: granice z warstw mapy, które są teraz na ekranie. → adres obrazka PNG albo null. */
export function mapaKonturowa(mapa, L, k, W = 1400, H = 860) {
  const warstwy = [];
  mapa.eachLayer(l => { if (l.feature && l.options?.pane === 'kraje' && l.getLatLngs) warstwy.push(l); });
  if (!warstwy.length) return null;
  const na = ll => L.CRS.EPSG3857.latLngToPoint(L.latLng(ll), 0);
  const p = k.elementy.map(e => na(e.gdzie.map(Number)));
  const x0 = Math.min(...p.map(q => q.x)), x1 = Math.max(...p.map(q => q.x)), y0 = Math.min(...p.map(q => q.y)), y1 = Math.max(...p.map(q => q.y));
  const skala = Math.min(W / Math.max((x1 - x0) * 1.5, 1.2), H / Math.max((y1 - y0) * 1.5, 0.8)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const X = q => (q.x - cx) * skala + W / 2, Y = q => (q.y - cy) * skala + H / 2;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.lineJoin = 'round';
  for (const l of warstwy) {
    g.beginPath();
    const ring = r => {
      if (!r.length) return;
      if (Array.isArray(r[0])) { r.forEach(ring); return; }
      let ox = null, oy = null;
      for (const ll of r) { const q = L.CRS.EPSG3857.latLngToPoint(ll, 0), x = X(q), y = Y(q); if (ox == null) g.moveTo(x, y); else if (Math.abs(x - ox) + Math.abs(y - oy) < 1.5) continue; else g.lineTo(x, y); ox = x; oy = y; }
      g.closePath();
    };
    ring(l.getLatLngs());
    g.fillStyle = '#f3f3f0'; g.fill('evenodd');
    g.strokeStyle = '#555'; g.lineWidth = 1.6; g.stroke();
  }
  p.forEach((q, i) => {
    g.beginPath(); g.arc(X(q), Y(q), 21, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke();
    g.fillStyle = '#111'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), X(q), Y(q) + 1);
  });
  return c.toDataURL('image/png');
}

/** HTML karty pracy; opcje.mapka – adres obrazka z mapą konturową. */
export async function htmlKarty(dane, { mapka = null, uwaga = '' } = {}) {
  const d = wJezyku(dane), kroki = (d.kroki ?? []);
  const pytania = kroki.filter(k => k.typ === 'pytanie');
  for (const k of kroki.filter(x => x.typ === 'quiz')) pytania.push(...(await pytaniaQuizu(k).catch(() => ({ pytania: [] }))).pytania);
  const pyt = pytania.slice(0, MAKS_PYTAN);
  const ko = kroki.find(k => k.typ === 'kolejnosc'), gra = kroki.find(k => k.typ === 'gra');
  const slowa = hasla(d.slownik).slice(0, MAKS_SLOW), otwarte = (d.pytaniaOtwarte ?? []).filter(Boolean);
  const zadania = [], klucz = [];
  const dodaj = (tytul, tresc, odp) => { zadania.push(`<section><h2>${zadania.length + 1}. ${esc(tytul)}</h2>${tresc}</section>`); klucz.push(`<li>${odp}</li>`); };
  if (ko) {
    const w = ko.wydarzenia.filter(Boolean).map(x => { const [data, ...t] = String(x).split('|'); return t.length ? { data: data.trim(), tekst: t.join('|').trim() } : { data: '', tekst: x }; }), u = pomieszaj(w);
    dodaj(T('Ponumeruj wydarzenia od najwcześniejszego do ostatniego. Dopisz daty, które pamiętasz.'), `<table>${u.map(i => `<tr><td class="kratka"></td><td>${esc(w[i].tekst)}</td><td class="linia"></td></tr>`).join('')}</table>`,
      w.map((x, i) => `${i + 1}. ${esc(x.tekst)}${x.data ? ` (${esc(x.data)})` : ''}`).join('; '));
  }
  if (gra && mapka) {
    const u = pomieszaj(gra.elementy);
    dodaj(T('Wpisz nazwy obok numerów z mapy.'), `<p class="nazwy">${u.map(i => esc(gra.elementy[i].nazwa)).join(' · ')}</p><img src="${mapka}" alt=""><div class="numery">${gra.elementy.map((_, i) => `<span>${i + 1}. <i></i></span>`).join('')}</div>`,
      gra.elementy.map((e, i) => `${i + 1} – ${esc(e.nazwa)}`).join('; '));
  }
  if (pyt.length) {
    dodaj(T('Zaznacz poprawną odpowiedź.'), `<ol class="pytania">${pyt.map(p => `<li><p>${esc(p.pytanie)}</p><div class="odp">${p.odpowiedzi.map((o, i) => (o ? `<span><b>${LITERY[i]})</b> ${esc(o)}</span>` : '')).join('')}</div></li>`).join('')}</ol>`,
      pyt.map((p, i) => `${i + 1}${LITERY[+p.poprawna]}`).join(', '));
  }
  if (slowa.length > 1) {
    const u = pomieszaj(slowa);
    dodaj(T('Połącz pojęcia z objaśnieniami: wpisz literę obok pojęcia.'), `<div class="pary"><ul>${slowa.map(s => `<li><span class="kratka"></span> ${esc(s.haslo)}</li>`).join('')}</ul><ul>${u.map((i, n) => `<li><b>${LITERY[n]})</b> ${esc(slowa[i].opis)}</li>`).join('')}</ul></div>`,
      slowa.map((s, i) => `${esc(s.haslo)} – ${LITERY[u.indexOf(i)]}`).join('; '));
  }
  if (otwarte.length) dodaj(T('Odpowiedz własnymi słowami.'), otwarte.map(p => `<p>${esc(p)}</p><div class="linie">${'<i></i>'.repeat(4)}</div>`).join(''), esc(T('odpowiedzi otwarte')));
  if (!zadania.length) return null;
  return `<!doctype html><html lang="${T('pl')}"><head><meta charset="utf-8"><title>${esc(T('Karta pracy'))} – ${esc(d.tytul)}</title><style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; } body { margin: 0 auto; max-width: 182mm; padding: 6mm 0; color: #111; background: #fff; font: 11.5pt/1.45 Georgia, 'Times New Roman', serif; }
    h1 { margin: 0 0 2mm; font-size: 20pt; } h2 { margin: 7mm 0 2.5mm; font-size: 12.5pt; } p { margin: 0 0 1.5mm; }
    .dane { display: flex; gap: 6mm; margin: 0 0 3mm; } .dane span { flex: 1; border-bottom: 1px solid #111; padding-top: 5mm; font-size: 10pt; } .dane span:first-child { flex: 2; }
    section { break-inside: avoid; } ol.pytania { padding-left: 6mm; margin: 0; } ol.pytania li { break-inside: avoid; margin-bottom: 3mm; } .odp { display: grid; grid-template-columns: 1fr 1fr; gap: 0 6mm; }
    table { width: 100%; border-collapse: collapse; } td { padding: 1.6mm 2mm; border-bottom: 1px dotted #888; vertical-align: middle; } td.kratka { width: 10mm; } td.linia { width: 45mm; }
    td.kratka::before, span.kratka { content: ''; display: inline-block; width: 7mm; height: 7mm; border: 1px solid #111; vertical-align: middle; }
    img { width: 100%; border: 1px solid #111; } .nazwy { font-style: italic; } .numery { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 8mm; margin-top: 3mm; } .numery span { display: flex; gap: 2mm; align-items: end; } .numery i { flex: 1; border-bottom: 1px solid #111; }
    .pary { display: grid; grid-template-columns: 52mm 1fr; gap: 6mm; } .pary ul { list-style: none; margin: 0; padding: 0; } .pary li { margin-bottom: 2.6mm; } .linie i { display: block; height: 8mm; border-bottom: 1px solid #777; }
    .klucz { break-before: page; } .stopka { margin-top: 8mm; font-size: 9pt; color: #555; }
    .ekran { position: sticky; top: 0; display: flex; gap: 3mm; padding: 3mm; margin-bottom: 4mm; background: #0f2032; } .ekran button { padding: 9px 18px; border: 0; border-radius: 8px; background: #efc686; color: #122335; font: 600 15px system-ui; cursor: pointer; } .ekran p { margin: auto 0; color: #eef3f8; font: 14px system-ui; }
    @media print { .ekran { display: none; } body { padding: 0; max-width: none; } }</style></head><body>
    <div class="ekran"><button onclick="print()">🖨 ${esc(T('Drukuj'))}</button><p>${esc(uwaga || T('Klucz odpowiedzi jest na ostatniej stronie.'))}</p></div>
    <h1>${esc(d.tytul)}</h1><div class="dane"><span>${esc(T('Imię i nazwisko'))}</span><span>${esc(T('Klasa'))}</span><span>${esc(T('Data'))}</span></div>
    ${zadania.join('')}
    <div class="klucz"><h2>${esc(T('Klucz odpowiedzi'))}</h2><ol>${klucz.join('')}</ol></div><p class="stopka">Terra Historica</p></body></html>`;
}

/** Otwiera kartę pracy w nowym oknie (stamtąd drukuje się ją albo zapisuje jako PDF). */
export async function drukujKarte(dane, { mapa, L }) {
  const w = window.open('', '_blank');
  if (!w) throw new Error(T('Przeglądarka zablokowała nowe okno – zezwól na wyskakujące okna'));
  const gra = (wJezyku(dane).kroki ?? []).find(k => k.typ === 'gra');
  const html = await htmlKarty(dane, { mapka: gra ? mapaKonturowa(mapa, L, gra) : null });
  if (!html) { w.close(); throw new Error(T('Ta kronika nie ma pytań ani gier, z których powstaje karta pracy.')); }
  w.document.open();
  w.document.write(html);
  w.document.close();
}
