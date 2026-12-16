const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
const T = await pg.evaluate(() => sheetTabs().map(t => t.key));
for (const k of [T.find(k => k.startsWith('p:')), T.filter(k => k.startsWith('p:'))[1], T.find(k => k.startsWith('f:')), T.filter(k => k.startsWith('p:'))[0]]) {
  const r = await pg.evaluate(k => { const t0 = performance.now(); openTab(k); const t1 = performance.now(); const el = k.startsWith('p:') ? document.querySelector('#gridwrap') : document.querySelector('#sheethost'); return { k, ms: Math.round(t1 - t0), anim: el.getAnimations().length }; }, k);
  await pg.waitForTimeout(120); if (r.k === T.filter(k => k.startsWith('p:'))[1]) await pg.screenshot({ path: 'shots/tabfx.png' });
  await pg.waitForTimeout(600); console.log(JSON.stringify(r));
}
console.log('widoki on:', await pg.evaluate(() => [...document.querySelectorAll('.view.on')].map(v => v.id).join(',')));
await b.close(); })();
