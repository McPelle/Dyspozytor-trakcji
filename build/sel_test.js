const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1700, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const td = await pg.evaluate(() => { const c = [...document.querySelectorAll('#gridwrap td.d.prop')]; const t = c[3]; t.scrollIntoView({ block: 'center' }); return { r: +t.dataset.r, c: +t.dataset.c }; });
  const q = r => `#gridwrap td[data-r="${r}"][data-c="${td.c}"]`;
  const box = async r => { const bb = await (await pg.$(q(r))).boundingBox(); return [bb.x + bb.width / 2, bb.y + bb.height / 2]; };
  const [x1, y1] = await box(td.r), [x2, y2] = await box(td.r + 3);
  await pg.mouse.move(x1, y1); await pg.mouse.down(); await pg.mouse.move(x2, y2, { steps: 8 }); await pg.mouse.up();
  await pg.waitForTimeout(200);
  console.log('sel', JSON.stringify(await pg.evaluate(() => ({ ...G.sel, n: document.querySelectorAll('#gridwrap td.insel').length, act: document.activeElement.id }))));
  { const bb = await (await pg.$(q(td.r))).boundingBox(); await pg.screenshot({ path: 'shots/sel.png', clip: { x: bb.x - 250, y: bb.y - 60, width: 600, height: 220 } }); }
  await pg.keyboard.press('Control+c'); await pg.waitForTimeout(200);
  console.log('clip', JSON.stringify(await pg.evaluate(() => navigator.clipboard.readText().catch(e => 'ERR ' + e))));
  await pg.keyboard.press('Delete'); await pg.waitForTimeout(400);
  console.log('po delete', JSON.stringify(await pg.evaluate(rr => [0, 1, 2, 3].map(i => { const t = document.querySelector(`#gridwrap td[data-r="${rr.r + i}"][data-c="${rr.c}"]`); return t.textContent + '|' + t.className; }), td)));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
