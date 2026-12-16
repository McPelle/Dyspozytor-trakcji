const L = require('./lib');
(async () => { const I = await L.launch(__dirname + '/prof_dbg4'); await L.open(I, 'http://127.0.0.1:8804/index.html');
  await I.pg.evaluate(() => { window.__log = []; const T = () => (performance.now() | 0); const o = durPutAll; durPutAll = function (r, kv) { const t = T(); __log.push('put+' + t + ' S=' + !!r + ' kv=' + [...kv.keys()].join('/')); return o.apply(this, arguments).then(x => { __log.push('done ' + (T() - t)); return x; }); };
    const os = durSave; durSave = function () { __log.push('durSave ' + T()); return os.apply(this, arguments); }; });
  await I.pg.evaluate(() => openTab('p:' + S.prace[0].id)); await L.sleep(500); for (let i = 0; i < 3; i++) { const c = await L.findCell(I.pg, 5 + i); console.log(c, await I.pg.evaluate(async ([i, r, c]) => { await new Promise(r => setTimeout(r, 1500)); __log.length = 0; XA.select(r, c); const t0 = performance.now(); __log.push('t0 ' + (t0 | 0)); const tok = 'ZZ' + i + 'Q'; XA.write([[tok]]); __log.push('written ' + (performance.now() | 0));
    await new Promise(r => setTimeout(r, 600)); return __log.join('\n'); }, [i, ...c])); }
  await L.kill(I); process.exit(0); })();
