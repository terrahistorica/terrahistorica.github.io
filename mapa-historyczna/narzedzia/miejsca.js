// Słownik miejsc (zrodla/miejsca.json): nazwa -> [szerokość, długość]. Rośnie z roku na rok – raz podane współrzędne
// (np. Warszawa, Berlin, Manila) nie są już potem wymyślane od nowa.
// W plikach źródłowych miejsce zapisuje się jako:  Nazwa  |  Nazwa@szer,dł (dopisuje do słownika)  |  szer,dł
const fs = require('fs');
const path = require('path');
const { KORZEN, czytajJson, zapiszJson, bez } = require('./wspolne');

const PLIK = path.join(KORZEN, 'zrodla', 'miejsca.json');
const norm = s => bez(s).toLowerCase().replace(/\s+/g, ' ').trim();
const LICZBA = '(-?\\d+(?:\\.\\d+)?)';

class Miejsca {
  constructor() { this.dane = fs.existsSync(PLIK) ? czytajJson(PLIK) : {}; this.nowe = []; this._reindex(); }
  _reindex() { this.idx = new Map(Object.entries(this.dane).map(([k, v]) => [norm(k), v])); }
  _sprawdz(v, s) {
    if (!(v[0] >= -90 && v[0] <= 90 && v[1] >= -180 && v[1] <= 180)) throw new Error(`Współrzędne poza zakresem: "${s}"`);
    return v;
  }
  rozwiaz(s) {
    s = s.trim();
    let m = new RegExp(`^${LICZBA}\\s*,\\s*${LICZBA}$`).exec(s);
    if (m) return this._sprawdz([+m[1], +m[2]], s);
    m = new RegExp(`^(.+?)@${LICZBA}\\s*,\\s*${LICZBA}$`).exec(s);
    if (m) {
      const nazwa = m[1].trim(), v = this._sprawdz([+m[2], +m[3]], s);
      if (!this.idx.has(norm(nazwa))) this.nowe.push(nazwa);
      this.dane[nazwa] = v; this._reindex(); return v;
    }
    const v = this.idx.get(norm(s));
    if (!v) throw new Error(`Nieznane miejsce "${s}" – podaj je jako Nazwa@szer,dł`);
    return v;
  }
  // Trasa "A > B > C" (także "→" i "->"); zgłasza naraz wszystkie nieznane miejsca.
  trasa(s) {
    const czesci = s.split(/->|→|>/).map(x => x.trim()).filter(Boolean);
    const nieznane = [], pkt = [];
    for (const c of czesci) {
      try { pkt.push(this.rozwiaz(c)); } catch (e) { if (/^Nieznane miejsce/.test(e.message)) nieznane.push(c); else throw e; }
    }
    if (nieznane.length) throw new Error(`nieznane miejsca w trasie: ${nieznane.join(', ')} – podaj je jako Nazwa@szer,dł`);
    // Każdy kolejny punkt po tej samej stronie linii zmiany daty co poprzedni (jak w edytorze mapy):
    // trasa przez Pacyfik (np. Pearl Harbor > Bikini) jest ciągła, a długość może wyjść poza ±180°.
    return pkt.map(p => [...p]).map((p, i, t) => {
      if (i) p[1] = +(t[i - 1][1] + ((((p[1] - t[i - 1][1] + 180) % 360) + 360) % 360 - 180)).toFixed(4);
      return p;
    });
  }
  zapisz() {
    if (!this.nowe.length) return;
    const posortowane = Object.fromEntries(Object.entries(this.dane).sort((a, b) => a[0].localeCompare(b[0], 'pl')));
    zapiszJson(PLIK, posortowane);
  }
}
module.exports = { Miejsca, PLIK };
