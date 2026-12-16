const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/open-meteo/, r => r.abort());
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
console.log(await pg.evaluate(() => { const c = G.cols.findIndex(x => x.date === '2026-12-14'); G.sel = { r: 2, c, ar: 0, ac: c }; const cells = selectedCells(); const ch = cells.filter(x => !x.row.sum).map(x => ({ u: x.row.r.uid, f: fieldOf(x.col), v: xlNorm(x.col, '032') })); const n = applyChanges(ch, 't'); return JSON.stringify({ cells: cells.length, ch, n, after: ch.map(c => getCell(curPraca(), c.u, '2026-12-14')) }); }));
console.log(await pg.evaluate(() => applyChanges.toString().slice(0, 900)));
console.log('errors', errs); await b.close(); })();
