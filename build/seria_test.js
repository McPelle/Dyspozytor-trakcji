const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 const odd = () => pg.evaluate(() => { let n = 0; for (const p of S.prace) for (const ob of p.obiegi) ob.rows.forEach((r, i) => { if (isTechRow(r)) { const prev = ob.rows.slice(0, i).reverse().find(x => !isTechRow(x)) || ob.rows.slice(i).find(x => !isTechRow(x)); if (prev && prev.seria !== r.seria) n++; } }); return n; });
 console.log('odstępstwa świeży stan:', await odd());
 await pg.evaluate(() => { const ob = S.prace.flatMap(p => p.obiegi).find(o => o.id === 'PKM 5'); ob.rows.filter(isTechRow).forEach(r => r.seria = 'SA136'); delete S.seria5; save(); });
 await pg.waitForTimeout(1200); console.log('zepsute przed wczytaniem:', await odd());
 await pg.reload(); await pg.waitForTimeout(1500); console.log('po migracji:', await odd(), 'flaga', await pg.evaluate(() => S.seria5));
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
