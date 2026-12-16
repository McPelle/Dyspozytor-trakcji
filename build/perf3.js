const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const css of ['', '#gridwrap{will-change:scroll-position;contain:strict}', '#gridwrap *{box-shadow:none!important;background-image:none!important;text-shadow:none!important}', '#gridwrap .gpane .gmain tbody td.fz,#gridwrap .gpane .gmain thead th.fz{display:none}', '#gridwrap thead th{position:static!important}']) {
  const pg = await b.newPage({ viewport: { width: 1536, height: 860 } });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1200);
  await pg.evaluate(css => { openTab(sheetTabs().find(t => t.t.includes('(D)')).key); const s = document.createElement('style'); s.textContent = css; document.head.append(s); }, css);
  await pg.waitForTimeout(800);
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable');
  const box = await pg.locator('#gridwrap').boundingBox(); await pg.mouse.move(box.x + 1300, box.y + 400);
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const a = await m(); const t0 = Date.now();
  for (let i = 0; i < 20; i++) { await pg.mouse.wheel(0, 120); await pg.waitForTimeout(16); }
  await pg.waitForTimeout(300); const z = await m();
  const d = k => Math.round((z[k] - a[k]) * 1000);
  console.log(css.slice(0,60) || 'base', 'wall', Date.now() - t0, 'layout', d('LayoutDuration'), 'style', d('RecalcStyleDuration'), 'script', d('ScriptDuration'), 'task', d('TaskDuration'), 'layouts', z.LayoutCount - a.LayoutCount, 'styles', z.RecalcStyleCount - a.RecalcStyleCount);
  await pg.close(); }
  await b.close();
})();
