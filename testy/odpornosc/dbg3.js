const L = require('./lib');
(async () => { const I = await L.launch(__dirname + '/prof_dbg3'); await L.open(I, 'http://127.0.0.1:8803/index.html');
  for (let i = 0; i < 3; i++) console.log(await I.pg.evaluate(async () => { const t0 = performance.now(); const j = JSON.stringify(S); const t1 = performance.now(); await durPut('X', { t: 1, j }); const t2 = performance.now(); await durPut('Y', '{"a":1}'); const t3 = performance.now(); return [j.length, (t1 - t0) | 0, (t2 - t1) | 0, (t3 - t2) | 0]; }));
  await L.kill(I); process.exit(0); })();
