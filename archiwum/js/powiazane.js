// Wydarzenia powiązane z podanym: z tego samego czasu (inne państwa) i z okolicy (dowolny rok).
const dzienny = w => w.rok * 372 + (w.m - 1) * 31 + (w.d || 16);           // przybliżony numer dnia; wystarcza do „w tym samym czasie”
const zDniem = w => w.m >= 1 && w.m <= 12;

function wOknie(czas, wydarzenia, pomin, ile, okna) {
  for (const dni of okna) {
    const l = wydarzenia.filter(x => zDniem(x) && Math.abs(dzienny(x) - czas) <= dni && !pomin(x));
    if (l.length >= ile || dni === okna.at(-1)) return l.sort((a, b) => b.rozmiar - a.rozmiar || Math.abs(dzienny(a) - czas) - Math.abs(dzienny(b) - czas)).slice(0, ile).sort((a, b) => dzienny(a) - dzienny(b)).map(w => ({ w }));
  }
}
/** Najważniejsze wydarzenia z najbliższych dni w innych państwach. */
export function wTymCzasie(w, wydarzenia, ile = 4) {
  if (!zDniem(w)) return [];
  return wOknie(dzienny(w), wydarzenia, x => x === w || x.panstwa.some(p => w.panstwa.includes(p)), ile, [10, 30, 75]);
}
/** To samo dla teczki: czas z jej wydarzeń albo z podanego roku. */
export function zCzasuTeczki(wlasne, wydarzenia, ile = 4) {
  const glowne = wlasne.find(zDniem);
  return glowne ? wOknie(dzienny(glowne), wydarzenia, x => wlasne.includes(x), ile, [15, 45, 90]) : [];
}

const RAD = Math.PI / 180;
export function kilometry(a, b) {
  const x = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
const odleglosc = (w, x) => { let d = Infinity; for (const a of w.miejsca) for (const b of x.miejsca) d = Math.min(d, kilometry(a, b)); return d; };
/** Wydarzenia z okolicy: do 60 km, a gdy jest ich mało – do 300 km. */
export function wPoblizu(w, wydarzenia, ile = 4) {
  const l = [];
  for (const x of wydarzenia) if (x !== w) { const d = odleglosc(w, x); if (d <= 300) l.push({ w: x, d }); }
  const blisko = l.filter(x => x.d <= 60);
  const waga = x => x.w.rozmiar * 40 - x.d - Math.abs(x.w.rok - w.rok) * 0.6;           // ważne, bliskie i z podobnych lat najpierw
  return (blisko.length >= ile ? blisko : l).sort((a, b) => waga(b) - waga(a)).slice(0, ile).sort((a, b) => a.w.rok - b.w.rok || a.w.nr - b.w.nr)
    .map(({ w: x, d }) => ({ w: x, dopisek: d < 2 ? 'to samo miejsce' : `${Math.round(d)} km stąd` }));
}
