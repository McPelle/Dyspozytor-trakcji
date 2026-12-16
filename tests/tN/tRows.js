/* Łatka 10.5 – bez limitu wierszy i komórek w każdej zakładce (jak Excel) */
require('../agF/t/h.js')(async (pg, ok) => {
  await pg.evaluate(() => showView('grid'));
  const keys = await pg.evaluate(() => sheetTabs().map(t => t.key).filter(k => /^[foqegt]:/.test(k)));
  for (const key of keys) {
    await pg.evaluate(k => openTab(k), key); await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => { const sh = XA.sh(); if (!sh) return { err: 'brak arkusza' };
      const data = () => sh.rows.filter(x => !x._new && !x.lbl && !x._sum).length; const n0 = data();
      const nr = { _new: true, _k: 0 }; const ci = sh.cols.findIndex(c => /uw|opis|nazwa|ser|veh/.test(c.k) && sh.canEdit(nr, c)); const c = ci >= 0 ? ci : sh.cols.findIndex(c => sh.canEdit(nr, c));
      const t0 = performance.now(); const last = sh.rows.length - 1; Object.assign(sh.sel, { ar: last, ac: c, r: last, c }); sh.paste(Array.from({ length: 600 }, (_, i) => 'TEST' + i).join('\n'));
      const n1 = data(); const ms = performance.now() - t0;
      /* wstaw 5 wierszy naraz */ const sh2 = XA.sh(); const i0 = sh2.rows.findIndex(x => !x._new && !x.lbl && !x._sum); Object.assign(sh2.sel, { ar: i0, ac: c, r: i0 + 4, c }); const a = sh2.rows.filter(x => !x._new && !x.lbl && !x._sum).length; xaInsRow(); const b = XA.sh().rows.filter(x => !x._new && !x.lbl && !x._sum).length;
      return { n0, n1, ms: Math.round(ms), ins5: b - a, col: sh.cols[c].k }; });
    ok(`${key}: 600 nowych wierszy (bez limitu)`, r.n1 - r.n0 >= 600, JSON.stringify(r));
    ok(`${key}: zaznaczone 5 → wstawia 5 wierszy`, r.ins5 === 5, JSON.stringify(r));
  }
  /* przesuń komórki w dół – nic nie wypada, arkusz rośnie */
  const sd = await pg.evaluate(() => { openTab(sheetTabs().find(t => t.key[0] === 'o').key); const sh = XA.sh(); const nr = { _new: true }; const c = sh.cols.findIndex(c => sh.canEdit(nr, c) && /uw/.test(c.k)) >= 0 ? sh.cols.findIndex(c => /uw/.test(c.k)) : 1;
    const L = sh.rows.filter(x => !x._new && !x.lbl); const li = sh.rows.indexOf(L.at(-1)); sh.set([{ row: L.at(-1), col: sh.cols[c], v: 'OSTATNI' }], 't');
    const s2 = XA.sh(); Object.assign(s2.sel, { ar: li - 1, ac: c, r: li - 1, c }); const n0 = s2.rows.filter(x => !x._new).length; xaShift('down'); const s3 = XA.sh();
    const all = s3.rows.map(x => ssCellTxt(s3, x, s3.cols[c])); return { n0, n1: s3.rows.filter(x => !x._new).length, kept: all.includes('OSTATNI') }; });
  ok('Wstaw komórki (w dół): ostatni wpis nie wypada, arkusz rośnie', sd.kept && sd.n1 === sd.n0 + 1, JSON.stringify(sd));
  /* hala: ponad 200 wierszy */
  const hl = await pg.evaluate(() => { openTab(sheetTabs().filter(t => t.key[0] === 'y').at(-1).key); const d = sytuDays().at(-1); const D = S.sytu[d] = S.sytu[d] || {}; const hz = Object.keys(D._hn || {})[0] || '1'; D._hn = { ...(D._hn || {}), [hz]: 250 }; _syRC = null; renderSheet();
    const sh = VR._sytuSheet; const ri = sh.rows.findIndex(x => x.hala); const hz2 = sh.rows[ri].hala; D._hn[hz2] = 250; _syRC = null; renderSheet(); const s2 = VR._sytuSheet; const r2 = s2.rows.findIndex(x => x.hala === hz2); const n = syHalaN(d, hz2); const rows = s2.rows.filter(x => x.hala === hz2).length; syAddRow(d, r2); return { hz2, rows, n, n2: syHalaN(d, hz2) }; });
  ok('Sytuacja – hala: ponad 200 wierszy', hl.n === 250 && hl.rows === 250 && hl.n2 === 251, JSON.stringify(hl));
  /* Praca: 3 zaznaczone → 3 nowe kursy */
  const pr = await pg.evaluate(() => { openTab(sheetTabs().find(t => t.key[0] === 'p').key); const n0 = G.rows.length; const i = G.rows.findIndex(x => x.r && !x.sum); Object.assign(G.sel, { ar: i, ac: 1, r: i + 2, c: 1 }); xaInsRow(); return { d: G.rows.length - n0 }; });
  ok('Praca: zaznaczone 3 → wstawia 3 kursy', pr.d === 3, JSON.stringify(pr));
});
