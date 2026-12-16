const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
for (const v of ['tabor', 'druzyny', 'rozklad', 'mapa', 'grid']) { await pg.evaluate(v => showView(v), v); await pg.waitForTimeout(100); console.log(v, await pg.evaluate(() => [...document.querySelectorAll('.view.on')].map(v => v.id + '(' + v.getAnimations().length + ')').join(','))); }
await pg.waitForTimeout(1500); console.log('end', await pg.evaluate(() => [...document.querySelectorAll('.view.on')].map(v => v.id).join(',') + ' S.view=' + S.view + ' tok=' + FX._tok));
await b.close(); })();
