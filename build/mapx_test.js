const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined }); const ctx = await b.newContext({ ignoreHTTPSErrors: true,  viewport: { width: 1536, height: 860 } }); const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log('nieznane w planach:', await pg.evaluate(() => JSON.stringify([...mapUnknown().values()].map(u => u.name + '×' + u.n + '<' + [...u.via].join('/')))));
console.log('stacji:', await pg.evaluate(() => GFX.NET.stations.length), 'krawędzi', await pg.evaluate(() => GFX.NET.edges.length));
console.log('ścieżka Kartuzy→Port Lotniczy:', await pg.evaluate(() => GFX.NET.path('Kartuzy', 'Gdańsk Port Lotniczy').map(i => GFX.NET.byId[i].name).join(' > ')));
console.log('ścieżka Gdynia→Kościerzyna:', await pg.evaluate(() => GFX.NET.path('Gdynia Gł.', 'Kościerzyna').length));
if (process.argv[2] === 'net') {
  const r = await pg.evaluate(async () => { const r = await mapExtend(['Chojnice'], { via: { Chojnice: 'Kościerzyna' } }); return JSON.stringify({ r, log: MAPX.log, ext: S.mapExt && S.mapExt.st.length, e: S.mapExt && S.mapExt.edges.length }); });
  console.log(r.slice(0, 1500));
  await pg.reload(); await pg.waitForTimeout(1500);
  console.log('po przeładowaniu stacji:', await pg.evaluate(() => GFX.NET.stations.length), 'Chojnice→Gdynia', await pg.evaluate(() => GFX.NET.path('Chojnice', 'Gdynia Główna').length));
}
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(2500); await pg.screenshot({ path: 'shots/mapx.png' });
await pg.evaluate(() => showView('rozklad')); await pg.waitForTimeout(800); await pg.evaluate(() => document.querySelector('.mapx').scrollIntoView()); await pg.screenshot({ path: 'shots/mapx2.png' });
console.log('errors', JSON.stringify(errs).slice(0, 800)); await b.close(); })();
