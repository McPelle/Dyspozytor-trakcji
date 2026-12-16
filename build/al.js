const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/open-meteo/, r => r.abort());
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => ['Żukowo','Żukowo Wsch.','Gdynia Wzgórze Św. M.','Gdynia Wzgórze Św. Maksymiliana','Gd. Płd.','Gdańsk Płd.','Gdynia Gł. (odst.)','Gdynia Cis. Pos.','Kartuzy','Gd. Wrzeszcz','Hel','Lębork','Gdańsk Rębiechowo – STTH'].map(n => n + ' → ' + (GFX.NET.alias(n) || '?') + ' ' + ((GFX.NET.byId[GFX.NET.alias(n)]||{}).name||'')).join('\n')));
// wszystkie stacje z planów rozpoznane?
console.log('nieznane:', await pg.evaluate(() => { const u = new Set(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) for (const n of [r.od, r.do]) if (n && !GFX.NET.alias(n)) u.add(n); return [...u]; }));
console.log('errors', errs); await b.close(); })();
