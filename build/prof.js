const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForFunction(() => typeof S !== 'undefined' && document.querySelector('#gridwrap td')); await pg.waitForTimeout(1500);
  console.log(await pg.evaluate(() => {
    const T = (f) => { const t = performance.now(); f(); document.body.offsetHeight; return Math.round(performance.now() - t); };
    const o = {};
    o.validate = T(() => validate(curPraca()));
    o.buildRows = T(() => buildRows(curPraca()));
    o.renderGrid = T(() => renderGrid(true));
    o.fitCols = T(() => fitCols());
    o.layoutOb = T(() => layoutObLabels());
    o.refreshCells = T(() => refreshCells([{ u: G.rows[3].r.uid, f: 'd:' + G.cols.find(c => c.date).date }]));
    o.cells = document.querySelectorAll('#gridwrap td').length;
    o.bg3d = typeof BG3D !== 'undefined' ? JSON.stringify(Object.keys(BG3D)) + (BG3D.ctl ? ' mounted' : '') : 'none';
    return JSON.stringify(o);
  }));
  await b.close();
})();
