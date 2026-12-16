const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const errs=[]; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2]||'dev.html'));
  await pg.waitForTimeout(800);
  const steps = JSON.parse(process.argv[3]||'[]');
  for (const s of steps) {
    if (s.eval) await pg.evaluate(s.eval);
    if (s.keys) for (const k of s.keys) await pg.keyboard.press(k);
    if (s.type) await pg.keyboard.type(s.type);
    if (s.wait) await pg.waitForTimeout(s.wait);
    if (s.shot) await pg.screenshot({ path: 'shots/' + s.shot });
  }
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
