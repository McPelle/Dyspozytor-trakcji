const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } });
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
console.log(await pg.evaluate(() => { const i = G.rows.findIndex(r => r.r.nr === '556110'); const c = G.cols.findIndex(c => c.date && c.date.endsWith('-16')); const td = G.tds[i][c]; const cs = getComputedStyle(td);
  return td.className + ' | style=' + td.getAttribute('style') + ' | inner=' + td.innerHTML.slice(0, 200) + ' | shadow=' + cs.boxShadow + ' outline=' + cs.outline + ' border=' + cs.border + ' | fmt=' + JSON.stringify((curPraca().fmt || {})[G.rows[i].r.uid + '|' + G.cols[c].date] || null); }));
await b.close(); })();
