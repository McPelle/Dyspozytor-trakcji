const L = require('./lib');
(async () => { const srv = await L.server(__dirname + '/site_dbg', 8810); const P = __dirname + '/prof_dbg10'; require('fs').rmSync(P, { recursive: true, force: true }); let I = await L.launch(P); const U = 'http://127.0.0.1:8810/index.html'; await L.open(I, U); const T0 = Date.now();
  for (const d of [0, 30, 0, 30]) { const k = await L.tabOf(I.pg, 'y:'); await I.pg.evaluate(k => openTab(k), k); await L.sleep(400); await I.pg.evaluate(() => sytuNew()); if (d) await L.sleep(d); await L.kill(I);
    I = await L.launch(P); I.pg.on('framenavigated', f => { if (f === I.pg.mainFrame()) console.log('NAV', Date.now() - T0, f.url().slice(-30)); }); I.pg.on('console', m => { if (/reload|durBoot/.test(m.text())) console.log('C', m.text()); });
    srv.mode = 'down'; const e = await L.open(I, U, { settle: 2200 }); srv.mode = 'ok'; console.log('open', Date.now() - T0, e, L.MISS.length); console.log(await I.pg.evaluate(() => typeof sytuDays).catch(x => x.message)); }
  await L.kill(I); process.exit(0); })();
