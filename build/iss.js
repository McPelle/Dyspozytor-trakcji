const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 900 } });
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => { const c = {}; for (const i of G.issues) { const k = i.lv + ' ' + String(i.txt || i.msg || '').replace(/\d+/g, '#').slice(0, 70); c[k] = (c[k] || 0) + 1; } return JSON.stringify(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12), null, 0); }));
console.log(await pg.evaluate(() => JSON.stringify(G.issues.filter(i => /TUR/.test(JSON.stringify(i))).slice(0, 5))));
await b.close(); })();
