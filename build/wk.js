const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3500);
await pg.evaluate(() => { MV.ctl.focusStation('Żukowo'); }); await pg.waitForTimeout(300);
await pg.evaluate(() => { const c = MV.ctl; if (c.V) { c.V.radius = 150; c.V.phi = 0.55; } }); 
for (let i = 0; i < 4; i++) { await pg.mouse.move(620, 530); await pg.mouse.wheel(0, 400); await pg.waitForTimeout(250); }
await pg.waitForTimeout(2000); await pg.screenshot({ path: 'shots/wk.png' });
console.log(await pg.evaluate(() => Object.keys(MV.ctl).join(',')));
await b.close(); })();
