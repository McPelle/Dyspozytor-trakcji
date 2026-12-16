const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{const i=G.rows.findIndex(r=>r.ob.id==="803-1");document.querySelector("#gridwrap").scrollTop=G.tds[i][0].offsetTop-300});
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: 'shots/zoom.png', clip: { x: 0, y: 360, width: 800, height: 200 } });
  await pg.screenshot({ path: 'shots/zoom2.png', clip: { x: 1100, y: 140, width: 500, height: 200 } });
  await b.close();
})();
