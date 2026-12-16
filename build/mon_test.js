const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1700, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const td = await pg.evaluate(() => { const c = [...document.querySelectorAll('.grid td.d:not(.x):not(.sum)')].filter(t => t.textContent.trim()); const t = c[2]; t.scrollIntoView({block:'center'}); return { r: t.dataset.r, c: t.dataset.c, txt: t.textContent, cls: t.className }; });
  console.log('before', JSON.stringify(td));
  const sel = `td[data-r="${td.r}"][data-c="${td.c}"]`;
  await pg.click(sel); await pg.keyboard.type(process.argv[3] || 'KOWALSKI'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
  const after = await pg.evaluate(s => { const t = document.querySelector(s); const cs = getComputedStyle(t); const sp = t.querySelector('span'); return { cls: t.className, html: t.innerHTML, bg: cs.backgroundColor, bgi: cs.backgroundImage.slice(0,200), sp: sp && getComputedStyle(sp).backgroundColor + ' ' + getComputedStyle(sp).textDecorationLine + ' ' + getComputedStyle(sp).color }; }, sel);
  console.log('after', JSON.stringify(after));
  await pg.click('body', { position: { x: 5, y: 880 } }).catch(()=>{});
  const el = await pg.$(sel); const bb = await el.boundingBox();
  await pg.screenshot({ path: 'shots/mon.png', clip: { x: Math.max(0, bb.x - 300), y: bb.y - 120, width: 700, height: 260 } });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
