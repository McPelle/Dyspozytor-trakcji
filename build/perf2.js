const { chromium } = require('playwright');
const EXP = {
  base: '',
  //noFx: '#gridwrap *,#gridwrap *::before,#gridwrap *::after{box-shadow:none!important;text-shadow:none!important;filter:none!important;background-image:none!important;transition:none!important;backdrop-filter:none!important}',
  noSticky: '#gridwrap td,#gridwrap th{position:static!important}',
  xform: '#gridwrap tbody td.fz{position:relative!important;left:auto!important;transform:translateX(var(--sx,0px))}',
};
(async () => {
  const b = await chromium.launch();
  for (const [k, css] of Object.entries(EXP)) {
    const pg = await b.newPage({ viewport: { width: 1536, height: 860 } });
    await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1200);
    await pg.evaluate(css => { const t = sheetTabs().find(t => t.t.includes('(D)')); openTab(t.key); const s = document.createElement('style'); s.textContent = css; document.head.append(s); const w = $('#gridwrap'); w.addEventListener('scroll', () => w.style.setProperty('--sx', w.scrollLeft + 'px')); window.crossHair = () => {}; }, css);
    await pg.waitForTimeout(800);
    const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const box = await pg.locator('#gridwrap').boundingBox(); await pg.mouse.move(box.x + 1300, box.y + 400);
    await pg.evaluate(() => { window.__f = []; let l = performance.now(); const tick = t => { window.__f.push(t - l); l = t; if (window.__f.length < 300) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    for (let i = 0; i < 20; i++) { await pg.mouse.wheel(0, 120); await pg.waitForTimeout(16); } for (let i = 0; i < 10; i++) { await pg.mouse.wheel(240, 0); await pg.waitForTimeout(16); }
    await pg.waitForTimeout(300);
    const st = await pg.evaluate(() => { const f = window.__f.slice(2).sort((a, b) => a - b); return { n: f.length, p50: Math.round(f[f.length >> 1]), p90: Math.round(f[Math.floor(f.length * 0.9)]) }; });
    console.log(k, JSON.stringify(st)); await pg.close();
  }
  await b.close();
})();
