const L = require('./lib');
(async () => { const I = await L.launch(__dirname + '/prof_t1'); await L.open(I, 'http://127.0.0.1:8801/index.html');
  console.log(await I.pg.evaluate(async () => { const a = JSON.parse(localStorage.getItem('pracaSA.viewst')); const b = JSON.parse(await durGet('VIEWST') || 'null'); const f = o => o && Object.entries(o.m).map(([k, v]) => k + ':' + v.r + '/' + v.st + '@' + (v.t % 100000)).join(' ') + ' T' + (o.t % 100000); return [f(a), f(b), f(VST), VST_SHOWN, curTabKey()]; }));
  await L.kill(I); process.exit(0); })();
