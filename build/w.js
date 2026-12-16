const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 860 } });
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => { openTab(sheetTabs().find(t => t.t.includes('(D)')).key); const out = {}; for (const k of ['nr', 'seria', 'od', 'kurs', 'rodz', 'odj']) { const ci = G.cols.findIndex(c => c.k === k); let best = '', bw = 0; for (const row of G.tds) { const td = row && row[ci]; if (!td) continue; const t = td.innerText.trim(); if (t.length > best.length) best = t; } out[k] = best; } return JSON.stringify(out); }));
await b.close(); })();
