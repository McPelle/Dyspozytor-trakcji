const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(1500);
await pg.click('text=Sieć'); await pg.waitForTimeout(1500); await pg.screenshot({ path: 'shots/net2d.png' });
console.log('errors', JSON.stringify(errs)); await b.close(); })();
