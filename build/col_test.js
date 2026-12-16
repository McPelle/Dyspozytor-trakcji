const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1000 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  const col = (k) => pg.evaluate((k) => { const c = G.cols.findIndex(x => x.k === k); const td = G.tds[G.sel.r - 1][c]; const sp = td.querySelector('span') || td; return getComputedStyle(sp).color + ' "' + td.innerText + '"'; }, k);
  await pg.evaluate(() => { const i = G.rows.findIndex(r => r.ob.id === '803-31'); G.sel.r = G.sel.ar = i; G.sel.c = G.sel.ac = G.cols.findIndex(c => c.k === 'm1'); paintSel(); document.querySelector('#gridwrap').focus(); });
  await pg.keyboard.type('KOWALSKI'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  console.log('bez służby  – służba:', await col('sl'), '| maszynista:', await col('m1'));
  await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.type('77'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  console.log('ze służbą 77 – służba:', await col('sl'), '| maszynista:', await col('m1'));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
