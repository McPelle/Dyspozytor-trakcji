const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs=[];
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type()==='error' && errs.push(m.text()));
await pg.clock.install({ time: new Date('2026-12-28T09:00:00') }); await pg.route(/open-meteo/, r => r.abort());
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(2000);
for (const v of ['gantt', 'dysp', 'tabor']) {
  await pg.evaluate(v => showView(v), v); await pg.waitForTimeout(800);
  await pg.click('#monSel .mbtn:not(.on)'); await pg.waitForTimeout(900);
  console.log(v, await pg.evaluate(() => [S.view, [...document.querySelectorAll('#monSel .mbtn.on')].map(b => b.textContent).join(), viewDate(GV), viewDate(DV)].join(' | ')));
}
await pg.evaluate(() => showView('grid')); await pg.waitForTimeout(800);
console.log('arkusz', await pg.evaluate(() => [curTabKey(), [...document.querySelectorAll('#sheettabs .stab')].map(b => b.textContent).join(',')].join(' | ')));
console.log('errors', errs); await b.close(); })();
