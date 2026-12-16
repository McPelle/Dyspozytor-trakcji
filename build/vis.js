const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +(process.argv[2]||1536), height: 860 } }); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
const r = await pg.evaluate(() => { openTab(sheetTabs().find(t => t.t.includes('(D)')).key); const t0 = performance.now(); renderGrid(); const t1 = performance.now(); document.body.offsetHeight; return { ms: Math.round(t1 - t0), fz: G.cols.filter(c => c.fz).map(c => c.k + ':' + c.w).join(' '), days: G.cols.filter(c => c.date).map(c => c.w).join(',') }; });
console.log(JSON.stringify(r));
await pg.waitForTimeout(400); await pg.screenshot({ path: 'shots/pane1.png' });
await pg.evaluate(() => { const w = $('#gridwrap'); w.scrollTop = 900; w.scrollLeft = 600; }); await pg.waitForTimeout(400); await pg.screenshot({ path: 'shots/pane2.png' });
// rząd: wyrównanie wysokości
console.log(await pg.evaluate(() => { const a = $('#gridwrap table.gmain').rows, b = $('#gridwrap table.gfz').rows; let bad = 0; for (let i = 0; i < b.length; i++) if (Math.abs(a[i].getBoundingClientRect().top - b[i].getBoundingClientRect().top) > 1) bad++; return 'rows ' + b.length + ' misaligned ' + bad; }));
console.log('errors', JSON.stringify(errs)); await b.close(); })();
