const L = require('./lib');
(async () => { require('fs').rmSync(__dirname + '/prof_dbg5', { recursive: true, force: true }); const I = await L.launch(__dirname + '/prof_dbg5'); const URL = 'http://127.0.0.1:8806/index.html'; await L.open(I, URL);
  const A = I.pg, B = await I.ctx.newPage();  await B.goto(URL); for (const pg of [A,B]) pg.on('console', m => { if (/has=/.test(m.text())) console.log(m.text()); }); await B.waitForFunction(() => typeof DUR_BOOTED !== 'undefined' && DUR_BOOTED); await L.sleep(1500);
  const kp = await A.evaluate(() => 'p:' + S.prace[0].id);
  for (const [pg,n] of [[A,'A'],[B,'B']]) await pg.evaluate((n) => { for (const f of ['mwAdopt', 'mwBeforeSave', 'applyLoadedState', 'mwAfterSave', 'renderAll']) { const o = window[f]; window[f] = function () { console.log(n + ' ' + f + ' ' + (performance.now() | 0) + ' has=' + ['OKA1', 'OKB1'].map(x => JSON.stringify(S).includes(x))); const r = o.apply(this, arguments); console.log('  /' + f + ' has=' + ['OKA1', 'OKB1'].map(x => JSON.stringify(S).includes(x))); return r; }; } }, n);
  for (const [pg, tok, r0] of [[A, 'OKA1', 5], [B, 'OKB1', 9]]) { await pg.evaluate(k => { if (curTabKey() !== k) openTab(k); }, kp); await L.sleep(300); const c = await L.findCell(pg, r0);
    console.log(tok, c, await pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); return [JSON.stringify(S).includes(tok), MW_T, !!MW_BASE, document.hidden]; }, [...c, tok]));
    await L.sleep(700); console.log(' after', await A.evaluate(() => ['OKA1', 'OKB1'].map(x => JSON.stringify(S).includes(x))), await B.evaluate(() => ['OKA1', 'OKB1'].map(x => JSON.stringify(S).includes(x))), await A.evaluate(() => ['OKA1', 'OKB1'].map(x => localStorage.getItem(LS_KEY).includes(x)))); }
  await L.kill(I); process.exit(0); })();
