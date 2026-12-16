const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1700, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  await pg.evaluate(() => togglePlanEdit());
  const ci = await pg.evaluate(() => G.cols.findIndex(c => c.k === 'nr'));
  const q = r => `#gridwrap td[data-r="${r}"][data-c="${ci}"]`;
  const info = async r => pg.evaluate(s => { const t = document.querySelector(s); const sp = t; const cs = getComputedStyle(sp); return [t.textContent, t.className.replace(/ ?(insel|cur|colhl|rowhl)/g,''), cs.color, cs.fontWeight, cs.fontSize, cs.backgroundImage.slice(0,40)]; }, q(r));
  await pg.click(q(5)); console.log('przed', JSON.stringify(await info(5)));
  await pg.keyboard.type('77777'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  console.log('po   ', JSON.stringify(await info(5)));
  await pg.click(q(6)); const b6 = await info(6); await pg.keyboard.press('Delete'); await pg.waitForTimeout(300); await pg.keyboard.type('12345'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  console.log('6:', JSON.stringify(b6), '→', JSON.stringify(await info(6)));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
