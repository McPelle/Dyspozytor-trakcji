const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1700, height: 950 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500); await pg.evaluate(() => { if (typeof fmtToggleBar === 'function' && S.settings.fmtHide) fmtToggleBar(true); });
  const td = await pg.evaluate(() => { const c = [...document.querySelectorAll('.grid td.d:not(.x):not(.sum)')].filter(t => t.textContent.trim()); const t = c[4]; t.scrollIntoView({block:'center'}); return { r: t.dataset.r, c: t.dataset.c }; });
  const sel = r => `#gridwrap td[data-r="${r}"][data-c="${td.c}"]`;
  await pg.click(sel(td.r)); await pg.click(sel(+td.r + 2), { modifiers: ['Shift'] });
  await pg.keyboard.press('Control+b'); await pg.keyboard.press('Control+u');
  await pg.locator('#fmtBar .fsplit').nth(0).locator('.fdd').click(); await pg.waitForTimeout(200);
  await pg.locator('.fmtpal .fpg').nth(1).locator('.fps').nth(2 - 1).click(); // czerwony
  await pg.locator('#fmtBar .fsplit').nth(1).locator('.fdd').click(); await pg.waitForTimeout(200);
  await pg.locator('.fmtpal .fpg').nth(1).locator('.fps').nth(4 - 1).click(); // żółte tło
  await pg.selectOption('#fmtBar .fsize', '18');
  await pg.waitForTimeout(300);
  const st = await pg.evaluate(s => { const t = document.querySelector(s); const cs = getComputedStyle(t.querySelector('.vc') || t); return [t.className, cs.color, cs.fontWeight, cs.fontSize, getComputedStyle(t).backgroundColor, Object.keys(S.fmt).length]; }, sel(td.r));
  console.log('fmt', JSON.stringify(st));
  await pg.screenshot({ path: 'shots/fmt.png', clip: { x: 0, y: 60, width: 1700, height: 500 } });
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(200);
  console.log('po cofnięciu', await pg.evaluate(() => JSON.stringify(Object.values(S.fmt)[0])));
  // arkusz paliwa
  await pg.evaluate(() => { for (let i = 1; i <= 5; i++) S.fuel.push({ id: 'tf' + i, date: '2026-12-0' + i, time: '10:00', place: 'Gdynia', veh: 'SA136-014', masz: 'TEST', dysp: 'ROPELA', l: 100, uw: '' }); });
  await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo').key)); await pg.waitForTimeout(800);
  await pg.click('.gridwrap.ss td[data-r="3"][data-c="5"]'); await pg.keyboard.press('Control+i'); await pg.keyboard.press('Control+b');
  console.log('paliwo', await pg.evaluate(() => JSON.stringify(Object.entries(S.fmt).filter(([k]) => k.startsWith('s|')))));
  await pg.screenshot({ path: 'shots/fmt2.png', clip: { x: 0, y: 60, width: 1700, height: 400 } });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
