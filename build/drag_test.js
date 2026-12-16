const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3500);
  await pg.screenshot({ path: 'shots/drag0.png' });
  await pg.mouse.move(700, 450); await pg.mouse.down(); for (let i = 1; i <= 20; i++) await pg.mouse.move(700 - i * 20, 450 + i * 6); await pg.mouse.up();
  await pg.waitForTimeout(1200); await pg.screenshot({ path: 'shots/drag1.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
