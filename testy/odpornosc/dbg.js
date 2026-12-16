const L = require('./lib');
(async () => { const I = await L.launch(__dirname + '/prof_dbg'); await L.open(I, 'http://127.0.0.1:8809/index.html');
  console.log(await I.pg.evaluate(() => sheetTabsAll().map(x => x.key || x.k).join(' ')));
  for (const k of process.argv.slice(2)) { await I.pg.evaluate(k => openTab(k), k); await L.sleep(500); console.log(k, await I.pg.evaluate(() => [XA.nR(), XA.nC(), XA.sh() && XA.sh().cols.map(c => c.k + (c.list ? 'L' : '')).join(',')]), await L.findCell(I.pg, 3)); }
  await L.kill(I); process.exit(0); })();
