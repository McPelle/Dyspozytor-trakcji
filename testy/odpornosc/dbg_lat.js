const L = require('./lib');
(async () => {
  const PROF = __dirname + '/prof_lat'; require('fs').rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_lat'); const srv = await L.server(site, 8811); let I = await L.launch(PROF); await L.open(I, 'http://127.0.0.1:8811/index.html');
  await I.pg.evaluate(() => { window.LAT = []; const o = durPutAll; durPutAll = function (r, kv) { const t0 = performance.now(); return o.apply(this, arguments).then(x => { LAT.push([Math.round(t0 - window.KT), Math.round(performance.now() - window.KT), !!r]); return x; }); }; addEventListener('keydown', e => { if (e.key === 'Enter') window.KT = performance.now(); }, true); });
  for (const k of ['p', 'y']) { for (let i = 0; i < 4; i++) {
    await I.pg.evaluate(k => { const t = k === 'p' ? 'p:' + S.prace[0].id : sheetTabsAll().map(x => x.key || x.k).filter(x => x.startsWith('y:')).pop(); if (curTabKey() !== t) openTab(t); LAT = []; }, k); await L.sleep(500);
    const c = await L.findCell(I.pg, 5 + i); await I.pg.evaluate(c => { XA.select(c[0], c[1]); gridFocus(); }, c); await I.pg.keyboard.type('LAT' + i); await I.pg.keyboard.press('Enter'); const t1 = await I.pg.evaluate(() => Math.round(performance.now() - KT));
    await L.sleep(600); console.log(k, 'evalRet', t1, JSON.stringify(await I.pg.evaluate(() => LAT)));
  } }
  await L.kill(I); srv.h.close(); process.exit(0);
})();
