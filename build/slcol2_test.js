const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); await pg.route(/open-meteo/, r => r.abort());
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 console.log(await pg.evaluate(() => { const L = []; for (let i = 100; i < 180; i++) L.push(slColor(String(i))); const all = [...new Set([...allSluzby().map(slColor), ...L])]; let md = 1e9; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) md = Math.min(md, colDist(all[i], all[j])); return `kolorów ${all.length}, unikalne: ${all.length === new Set(allSluzby().concat(Array.from({length:80},(_, i)=>String(100+i)))).size}, min. odległość ${Math.round(md)}`; }));
 await b.close(); })();
