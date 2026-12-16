const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const cnt = () => pg.evaluate(() => document.querySelectorAll('#gridwrap td.prop').length);
  console.log('propozycji przed:', await cnt());
  // zaznacz komórkę z propozycją, potem Shift+strzałka w dół x3, Delete
  await pg.evaluate(() => { const td = document.querySelector('#gridwrap td.prop'); G.sel.r = G.sel.ar = +td.dataset.r; G.sel.c = G.sel.ac = +td.dataset.c; paintSel(); document.querySelector('#gridwrap').focus(); });
  for (let i = 0; i < 3; i++) await pg.keyboard.press('Shift+ArrowDown');
  await pg.keyboard.press('Delete'); await pg.waitForTimeout(300);
  console.log('po Delete:', await cnt());
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300);
  console.log('po Ctrl+Z:', await cnt());
  await pg.keyboard.press('Control+y'); await pg.waitForTimeout(300);
  console.log('po Ctrl+Y:', await cnt());
  // zwykły wpis + Backspace
  await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('ArrowDown');
  await pg.keyboard.type('12'); await pg.keyboard.press('Enter'); await pg.keyboard.press('ArrowUp');
  const val = () => pg.evaluate(() => getCell(curPraca(), G.rows[G.sel.r].r.uid, G.cols[G.sel.c].date));
  console.log('wpis:', await val()); await pg.keyboard.press('Backspace'); await pg.waitForTimeout(200); console.log('po Backspace:', JSON.stringify(await val()));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
