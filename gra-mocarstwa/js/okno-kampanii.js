// ============================================================================
//  MOCARSTWA – wejście do kampanii z menu gry: lista, wznowienie, medale. Same kampanie to osobne gry w js/kampanie/ (opis: js/kampanie/OPIS.md).
//  Medale trzyma ta sama pamięć co w wyzwaniach (WO.medale, js/okno-misji.js), pod nazwami kg-<kampania>-<rozdział>.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, zamknijOkno } = WO.P, KG = M.KG, otworz = (html, klasa) => okno(html, { klasa, zamykalne: false });
  KG.ustaw({
    medale: { zapisz: (id, poz, medal) => WO.zapiszMedal(id, poz, medal), dla: id => WO.medale()[id] || {} },
    wyjscie: gdzie => { UI.faza = 'menu'; if (gdzie === 'lista') WO.kampanie(WO.P.menuStart); else WO.P.menuStart(); }
  });
  const wejscie = f => async (...a) => { const w = await f(...a); if (w !== false) { UI.faza = 'kampania'; zamknijOkno(); } return w; };
  KG.zacznij = wejscie(KG.zacznij); KG.wznow = wejscie(KG.wznow);
  WO.kampanie = wstecz => KG.lista(otworz, wstecz);
  WO.ileKampanii = () => KG.ileUkonczonych();
  WO.ostatniaKampania = () => { const z = KG.zapisy()[0]; return z ? { id: z.id, nr: z.nr, nazwa: KG.SPIS[z.id].nazwa, ikona: KG.SPIS[z.id].ikona } : null; };
  WO.wznowKampanie = id => KG.wznow(id).catch(e => WO.P.komunikat(e.message, 'blad', 6000));
});
