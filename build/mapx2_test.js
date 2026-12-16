const { chromium } = require('playwright'); const fs = require('fs');
const L229 = fs.readFileSync(__dirname + '/../osm/l229.txt', 'utf8');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1536, height: 860 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await ctx.route('https://pl.wikipedia.org/**', route => { const u = new URL(route.request().url()); const t = u.searchParams.get('titles') || ''; let pages;
  if (/Linia kolejowa nr 229/.test(t)) pages = [{ title: 'Linia kolejowa nr 229', revisions: [{ slots: { main: { content: L229 } } }] }];
  else if (/Lębork/.test(t)) pages = t.split('|').map(x => x === 'Lębork (stacja kolejowa)' ? { title: x, coordinates: [{ lat: 54.5381, lon: 17.7466 }], revisions: [{ slots: { main: { content: '{{Stacja kolejowa infobox}} linie: [[Linia kolejowa nr 202|202]], [[Linia kolejowa nr 229|229]] kolej' } } }] } : { title: x, missing: true });
  else pages = t.split('|').map(x => ({ title: x, missing: true }));
  route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify({ query: { pages } }) }); });
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
// plan z nową relacją Kartuzy – Lębork
await pg.evaluate(() => { const p = curPraca(); const ob = p.obiegi[0]; ob.rows.push({ uid: 'tst1', rodz: 'ROJ', nr: '99999', kurs: 'D', od: 'Kartuzy', odj: '10:00', do: 'Lębork', prz: '11:10', km: 60, seria: 'SA136' }); save(true); });
console.log('nieznane:', await pg.evaluate(() => JSON.stringify([...mapUnknown().values()].map(u => u.name + '<' + [...u.via]))));
console.log(await pg.evaluate(async () => { const r = await mapExtend(['Lębork'], { via: { 'Lębork': 'Kartuzy' } }); return JSON.stringify({ r, log: MAPX.log, ext: S.mapExt }); }));
await pg.reload(); await pg.waitForTimeout(1800);
console.log('po przeładowaniu:', await pg.evaluate(() => GFX.NET.stations.length + ' stacji, trasa Gdynia→Lębork: ' + GFX.NET.path('Gdynia Główna', 'Lębork').map(i => GFX.NET.byId[i].name).join(' > ')));
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(2500); await pg.screenshot({ path: 'shots/mapx3.png' });
await pg.evaluate(() => showView('rozklad')); await pg.waitForTimeout(800); await pg.evaluate(() => document.querySelector('.mapx').scrollIntoView()); await pg.screenshot({ path: 'shots/mapx4.png' });
console.log('errors', JSON.stringify(errs).slice(0, 800)); await b.close(); })();
