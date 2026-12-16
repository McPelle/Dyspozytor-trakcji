const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/web/index.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { window._r = 'x'; uiPrompt('Opóźnienie?', 5).then(v => window._r = v); });
  await pg.waitForTimeout(200); await pg.keyboard.press('Control+a'); await pg.keyboard.type('12'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
  console.log('prompt ->', await pg.evaluate(() => window._r));
  await pg.evaluate(() => { uiConfirm('Usunąć?').then(v => window._c = v); }); await pg.waitForTimeout(200); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
  console.log('confirm Esc ->', await pg.evaluate(() => window._c), 'header:', await pg.evaluate(() => document.querySelector('.logo').innerText.replace(/\n/g, ' | ')));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
