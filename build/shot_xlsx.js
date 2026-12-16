const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ acceptDownloads: true, viewport:{width:1600,height:900} });
  const errs=[]; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(800);
  const [dl] = await Promise.all([pg.waitForEvent('download',{timeout:30000}), pg.evaluate('exportExcel()')]);
  await dl.saveAs(__dirname + '/shots/test_export.xlsx'); console.log('saved', errs);
  await b.close();
})();
