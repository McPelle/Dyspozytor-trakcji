const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3500);
await pg.evaluate(() => MV.ctl.focusStation('Dzierżążno')); await pg.waitForTimeout(2500); await pg.screenshot({ path: 'shots/bk2.png' });
for (let i = 0; i < 5; i++) { await pg.mouse.move(620, 530); await pg.mouse.wheel(0, 500); await pg.waitForTimeout(250); }
await pg.waitForTimeout(1500); await pg.screenshot({ path: 'shots/bk3.png' });
for (let i = 0; i < 6; i++) { await pg.mouse.move(620, 530); await pg.mouse.wheel(0, 700); await pg.waitForTimeout(250); }
await pg.waitForTimeout(1500); await pg.screenshot({ path: 'shots/bk4.png' });
await b.close(); })();
