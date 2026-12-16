const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => GFX.NET.path('Szczecinek', 'Gdynia Gł.').map(i => GFX.NET.byId[i].name).join(' > ')));
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3000);
// pociąg TUR w ruchu: 14.12 11:30
await pg.fill('input[type=date]', '2026-12-14').catch(() => {}); await pg.fill('input[type=time]', '11:30').catch(() => {}); await pg.waitForTimeout(1500);
await pg.screenshot({ path: 'shots/map3a.png' });
for (let i = 0; i < 6; i++) { await pg.mouse.move(700, 500); await pg.mouse.wheel(0, 600); await pg.waitForTimeout(250); }
await pg.waitForTimeout(1200); await pg.screenshot({ path: 'shots/map3b.png' }); for (let i = 0; i < 6; i++) { await pg.mouse.move(640, 480); await pg.mouse.wheel(0, -600); await pg.waitForTimeout(250); } await pg.waitForTimeout(1200); await pg.screenshot({ path: 'shots/map3c.png' });
console.log('errors', JSON.stringify(errs)); await b.close(); })();
