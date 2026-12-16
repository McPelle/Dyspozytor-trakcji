const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } });
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(4000);
await pg.evaluate(() => showView('tabor'));
for (const t of [300, 800, 1500, 3000]) { await pg.waitForTimeout(t === 300 ? 300 : t - 300); console.log(t, await pg.evaluate(() => [...document.querySelectorAll('.view.on')].map(v => v.id + (v.getAnimations().length ? '*' : '') + '[' + v.className + ']').join(','))); }
await b.close(); })();
