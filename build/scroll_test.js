const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [w, hgt] of [[1366, 768], [1536, 864], [1920, 1080]]) {
    const pg = await b.newPage({ viewport: { width: w, height: hgt } });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
    const info = () => pg.evaluate(() => { const wr = $('#gridwrap'); const fz = G.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0); return { cw: wr.clientWidth, ch: wr.clientHeight, sw: wr.scrollWidth, sh: wr.scrollHeight, sl: wr.scrollLeft, st: wr.scrollTop, fz }; });
    console.log(w, 'start', JSON.stringify(await info()));
    await pg.mouse.move(w * 0.8, hgt * 0.6); await pg.mouse.wheel(0, 600); await pg.waitForTimeout(300);
    console.log(w, 'wheel↓', JSON.stringify(await info()));
    await pg.keyboard.down('Shift'); await pg.mouse.wheel(0, 600); await pg.keyboard.up('Shift'); await pg.waitForTimeout(300);
    console.log(w, 'shift+wheel', JSON.stringify(await info()));
    await pg.mouse.wheel(500, 0); await pg.waitForTimeout(300);
    console.log(w, 'wheelX', JSON.stringify(await info()));
    await pg.screenshot({ path: `shots/scroll_${w}.png` });
    console.log('errors', JSON.stringify(errs)); await pg.close();
  }
  await b.close();
})();
