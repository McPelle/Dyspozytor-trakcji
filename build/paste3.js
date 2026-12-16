const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
const info = await pg.evaluate(() => {
  const p = curPraca(); const c14 = G.cols.findIndex(c => c.date && c.date.endsWith('-14')); const c15 = c14 + 1;
  const r0 = G.rows.findIndex(r => !r.sum); const ob = G.rows[r0].ob; const n = G.rows.filter(r => r.ob === ob && !r.sum).length;
  // wyczyść obieg w obu dniach
  G.sel = { r: r0, c: c14, ar: r0 + n - 1, ac: c15 + 3 }; clearSel();
  G.sel = { r: r0, c: c14, ar: r0 + 9, ac: c14 }; pasteTSV('032+033');
  G.sel = { r: r0, c: c15, ar: r0 + 5, ac: c15 }; pasteTSV('032+033');
  G.sel = { r: r0, c: c14, ar: r0, ac: c14 }; paintSel(); G.tds[r0][c14].scrollIntoView({ block: 'start' });
  const sr = G.rows.findIndex(r => r.sum && r.ob === ob);
  return { ob: ob.id, n, c14, sum14: cellText(G.rows[sr], G.cols[c14], p), sum16: cellText(G.rows[sr], G.cols[c14 + 2], p), kms: G.rows.filter(r => r.ob === ob && !r.sum).map(r => Math.round(r.r.km || 0)).join(','), cls: G.tds[r0 + 3][c14].className + ' | ' + G.tds[r0 + 12][c14].className };
});
console.log(JSON.stringify(info));
await pg.evaluate(() => document.querySelector('#gridwrap').scrollLeft += 400); await pg.waitForTimeout(300);
await pg.screenshot({ path: 'shots/paste3.png' }); await b.close(); })();
