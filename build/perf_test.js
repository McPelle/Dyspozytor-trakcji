const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const nm of ['GRUDZIEŃ w (D)', 'GRUDZIEŃ w (C)']) {
    const info = await pg.evaluate(nm => { const t = sheetTabs().find(t => t.t.includes(nm.split(' ')[2]) && t.kind === 'praca') || sheetTabs()[0]; const t0 = performance.now(); openTab(t.key); renderGrid(); const dt = performance.now() - t0; return { tab: t.t, ms: Math.round(dt), td: document.querySelectorAll('#gridwrap td').length, fz: G.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0), days: G.cols.filter(c => c.date).length, dayW: (G.cols.find(c => c.date) || {}).w }; }, nm);
    await pg.waitForTimeout(500);
    const box = await pg.locator('#gridwrap').boundingBox(); await pg.mouse.move(box.x + 700, box.y + 400);
    const fr = await pg.evaluate(() => { window.__f = []; let l = performance.now(); const tick = t => { window.__f.push(t - l); l = t; if (window.__f.length < 400) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    const t0 = Date.now(); for (let i = 0; i < 30; i++) { await pg.mouse.wheel(0, 120); await pg.waitForTimeout(16); } for (let i = 0; i < 15; i++) { await pg.mouse.wheel(240, 0); await pg.waitForTimeout(16); }
    await pg.waitForTimeout(300);
    const st = await pg.evaluate(() => { const f = window.__f.slice(2); f.sort((a, b) => a - b); return { n: f.length, p50: Math.round(f[f.length >> 1]), p90: Math.round(f[Math.floor(f.length * 0.9)]), max: Math.round(f[f.length - 1]) }; });
    console.log(JSON.stringify(info), 'scroll', Date.now() - t0, 'ms', JSON.stringify(st));
  }
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
