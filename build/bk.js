const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
for (const [a, z] of [['Gdańsk Wrzeszcz', 'Kartuzy'], ['Gdynia Główna', 'Kartuzy'], ['Gdynia Główna', 'Słupsk'], ['Lębork', 'Łeba']]) console.log(a, '→', z, ':', await pg.evaluate(([a, z]) => GFX.NET.path(a, z).map(i => GFX.NET.byId[i].name).join(' > '), [a, z]));
console.log('stacji', await pg.evaluate(() => GFX.NET.stations.length));
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3500);
await pg.screenshot({ path: 'shots/bk1.png' });
// zbliżenie na Glincz/Kartuzy: przesuń kamerę
await pg.evaluate(() => { try { const s = GFX.NET.byId.gli; MV.ctl && MV.ctl.focus && MV.ctl.focus(s.id); } catch (e) { console.log(e.message); } });
await pg.waitForTimeout(1500); await pg.screenshot({ path: 'shots/bk2.png' });
await pg.evaluate(() => showView('grid')); await b.close(); })();
