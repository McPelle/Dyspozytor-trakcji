// grupowanie obiegów (zwiń/rozwiń jak w Excelu)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  const n0 = await pg.evaluate(() => G.rows.length);
  const box = await pg.evaluate(() => { const ri = G.rows.findIndex(x => x.first && x.ob.id === '803-30'); const ci = G.cols.findIndex(c => c.k === 'ob'); G.tds[ri][ci].scrollIntoView({ block: 'center' }); const r = G.tds[ri][ci].querySelector('.obtg').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await pg.mouse.click(box.x, box.y); await pg.waitForTimeout(300);
  const z = await pg.evaluate(() => G.rows.filter(x => x.ob.id === '803-30').length);
  await pg.evaluate(() => { const ri = G.rows.findIndex(x => x.ob.id === '803-30'); setSel(ri, 14); $('#gridwrap').focus(); });
  await pg.keyboard.press('Alt+Shift+ArrowRight'); await pg.waitForTimeout(200); const n2 = await pg.evaluate(() => G.rows.length);
  await pg.evaluate(() => obZwin(null, true, true)); const all = await pg.evaluate(() => G.rows.length === curPraca().obiegi.length);
  await pg.evaluate(() => obZwin(null, false, true)); const n5 = await pg.evaluate(() => G.rows.length);
  console.log('grp', JSON.stringify({ zwiniety: z, rozwiniety: n2 === n0, wszystkie: all, powrot: n5 === n0 }));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
