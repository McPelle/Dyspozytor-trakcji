const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1000 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo').key)); await pg.waitForTimeout(800);
  const n0 = await pg.evaluate(() => S.fuel.length);
  // na ostatni wiersz (nowy) – Ctrl+End
  await pg.keyboard.press('Control+End'); await pg.keyboard.press('Home'); await pg.waitForTimeout(200);
  console.log('sel:', await pg.evaluate(() => { const s = VR._fuelSheet; return s.sel.r + '/' + s.rows.length + ' new=' + !!s.rows[s.sel.r]._new; }));
  const typeCell = async (v) => { await pg.keyboard.type(v); await pg.waitForTimeout(150); await pg.keyboard.press('Tab'); await pg.waitForTimeout(150); };
  await typeCell('03'); await typeCell('23:00'); await typeCell('Gdynia'); await typeCell('SA136-014'); await pg.keyboard.press('Tab'); await typeCell('Nowak'); await typeCell('ROPELA'); await typeCell('500');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  console.log('po 1. wpisie:', await pg.evaluate(() => JSON.stringify(S.fuel.slice(-1)[0])), S = 0);
  // drugi wpis, 00:20
  await pg.keyboard.press('Control+End'); await pg.keyboard.press('Home'); await pg.keyboard.press('Tab');
  await typeCell('0:20'); await typeCell('Gdynia'); await typeCell('SA136-016');
  await pg.waitForTimeout(300);
  console.log('po 2. wpisie:', await pg.evaluate(() => JSON.stringify(S.fuel.slice(-1)[0])), 'liczba', n0, '->', await pg.evaluate(() => S.fuel.length));
  await pg.screenshot({ path: 'shots/fuel.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
