const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  // obieg 803-1 (Hel): służba 51 DAMPC; wyjątek w 3. kursie
  await pg.evaluate(() => { const i = G.rows.findIndex(r => r.ob.id === '803-1' && r.r.sl === '51'); G.sel.r = G.sel.ar = i + 1; G.sel.c = G.sel.ac = G.cols.findIndex(c => c.k === 'm1'); paintSel(); document.querySelector('#gridwrap').focus(); });
  await pg.keyboard.press('Alt+Enter'); await pg.waitForTimeout(150);
  await pg.keyboard.press('Control+a'); await pg.keyboard.type('NOWAK'); await pg.keyboard.press('Alt+Enter'); await pg.waitForTimeout(300);
  const st = () => pg.evaluate(() => curPraca().obiegi.find(o => o.id === '803-1').rows.filter(r => r.sl === '51').map(r => r.m1 + (r.mx ? '*' : '')).join(','));
  console.log('po Alt+Enter:', await st());
  // zwykła zmiana służby 51 – wyjątek ma zostać
  await pg.evaluate(() => { const i = G.rows.findIndex(r => r.ob.id === '803-1' && r.r.sl === '51'); G.sel.r = G.sel.ar = i; paintSel(); });
  await pg.keyboard.press('Enter'); await pg.keyboard.press('Control+a'); await pg.keyboard.type('KOWAL'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  console.log('po zwykłym Enter:', await st());
  await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300);
  console.log('po 2x Ctrl+Z:', await st());
  console.log('toast:', await pg.evaluate(() => [...document.querySelectorAll('.toast,#toasts>*')].map(t => t.textContent).slice(-3).join(' | ')));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
