const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => S.prace.map(p => p.name + ': ' + p.obiegi.length + ' obiegów, TUR=' + (p.obiegi.find(o => o.id === 'TUR') || { rows: [] }).rows.length + ' kursów, obiegi: ' + p.obiegi.map(o => o.id).join(',')).join('\n')));
await pg.evaluate(() => { openTab(sheetTabs().find(t => t.t.includes('(C)')).key); }); await pg.waitForTimeout(500);
await pg.evaluate(() => { const i = G.rows.findIndex(r => r.ob.id === 'TUR'); $('#gridwrap').scrollTop = G.tds[i][0].offsetTop - 200; }); await pg.waitForTimeout(400); await pg.screenshot({ path: 'shots/tur.png' });
console.log('nieznane:', await pg.evaluate(() => JSON.stringify([...mapUnknown().values()].map(u => u.name))));
console.log('errors', JSON.stringify(errs)); await b.close(); })();
