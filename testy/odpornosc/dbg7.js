const L = require('./lib');
(async () => { const P = __dirname + '/prof_dbg7'; require('fs').rmSync(P, { recursive: true, force: true }); let I = await L.launch(P); const O = 'http://127.0.0.1:8806', URL = O + '/index.html'; await L.open(I, URL);
  const c = await L.findCell(I.pg, 5); await I.pg.evaluate(([r, c]) => { XA.select(r, c); XA.write([['GGG7']]); }, c); await L.sleep(4500);
  console.log('latest has', await I.pg.evaluate(async () => { const L = await safeTx('kv', 'readonly', st => st.get('latest')); return L && L.json.includes('GGG7'); }));
  await L.kill(I); I = await L.launch(P); I.pg.on('console', m => console.log('C:', m.text().slice(0, 150))); await I.pg.goto(O + '/nope'); await I.pg.evaluate(async () => { localStorage.removeItem('pracaSA.prsGdynia.v2'); await new Promise(r => { const q = indexedDB.deleteDatabase('pracaSA.dur'); q.onsuccess = q.onerror = q.onblocked = r; }); });
  await L.open(I, URL); await L.sleep(3000); console.log(await I.pg.evaluate(async () => [JSON.stringify(S).includes('GGG7'), BOOT_LS_T, S._fresh, await safeTx('kv', 'readonly', st => st.get('latest')).then(L => L && [L.json.includes('GGG7'), JSON.parse(L.json)._t, L.t])]));
  await L.kill(I); process.exit(0); })();
