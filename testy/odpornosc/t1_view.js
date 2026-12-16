// agP t1: zakładka + aktywna komórka + zaznaczenie + przewinięcie – osobno dla każdej zakładki – po nagłym wyłączeniu i przy przełączaniu zakładek
const L = require('./lib'); const ok = L.report('t1_view');
(async () => {
  const PROF = __dirname + '/prof_t1' + (process.env.TAG || ''); require('fs').rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_' + require('path').basename(__filename, '.js') + (process.env.TAG || '')); const srv = await L.server(site, 8801); const URL = 'http://127.0.0.1:8801/index.html';
  let I = await L.launch(PROF); await L.open(I, URL);
  const keys = []; for (const pre of ['p:', 'l:', 'y:', 'k:', 'f:']) { const k = pre === 'p:' ? await I.pg.evaluate(() => 'p:' + S.prace[S.prace.length - 1].id) : await L.tabOf(I.pg, pre); if (k) keys.push(k); }
  const want = {};
  for (const [i, k] of keys.entries()) {
    await I.pg.evaluate(k => openTab(k), k); await L.sleep(600);
    // zaznaczenie myszą + klawiaturą (Shift+strzałki), potem przewinięcie kółkiem
    const c = await L.findCell(I.pg, 8 + i * 3); await I.pg.evaluate(([r, c]) => XA.select(r, c), c);
    await I.pg.keyboard.down('Shift'); await I.pg.keyboard.press('ArrowDown'); await I.pg.keyboard.press('ArrowDown'); await I.pg.keyboard.press('ArrowRight'); await I.pg.keyboard.up('Shift');
    await I.pg.evaluate(i => { const sh = XA.sh(); const w = sh ? sh.wrap : document.querySelector('#gridwrap'); w.scrollTop = 120 + i * 37; w.scrollLeft = Math.min(w.scrollWidth - w.clientWidth, 40 + i * 11); }, i);
    await L.sleep(250); want[k] = await L.state(I.pg);
  }
  // wróć na Sytuację (ostatnia otwarta przed awarią) i sprawdź, że przełączanie zakładek w trakcie pracy pamięta widok
  const last = keys[2] || keys[0];
  for (const k of keys) { await I.pg.evaluate(k => openTab(k), k); await L.sleep(500); const s = await L.state(I.pg); ok('w trakcie pracy: powrót na ' + k + ' – zaznaczenie i przewinięcie', s.sel === want[k].sel && Math.abs(s.st - want[k].st) < 3 && Math.abs(s.sl - want[k].sl) < 3, `${s.sel} ${s.st}/${s.sl} vs ${want[k].sel} ${want[k].st}/${want[k].sl}`); }
  await I.pg.evaluate(k => openTab(k), last); await L.sleep(300);
  await I.pg.evaluate(() => { const sh = XA.sh(); sh.wrap.scrollTop += 33; }); await L.sleep(120); want[last] = await L.state(I.pg); // zmiana tuż (120 ms) przed awarią
  await L.kill(I);
  I = await L.launch(PROF); await L.open(I, URL, { settle: 2500 });
  let s = await L.state(I.pg); ok('po awarii: ta sama zakładka', s.tab === last, s.tab + ' vs ' + last);
  ok('po awarii: ta sama komórka i zaznaczenie', s.sel === want[last].sel && s.cur === want[last].cur, s.sel + s.cur + ' vs ' + want[last].sel + want[last].cur);
  ok('po awarii: to samo przewinięcie', Math.abs(s.st - want[last].st) < 3 && Math.abs(s.sl - want[last].sl) < 3, `${s.st}/${s.sl} vs ${want[last].st}/${want[last].sl}`);
  for (const k of keys) { if (k === last) continue; await I.pg.evaluate(k => openTab(k), k); await L.sleep(700); s = await L.state(I.pg); ok('po awarii: zakładka ' + k + ' – zaznaczenie i przewinięcie', s.sel === want[k].sel && Math.abs(s.st - want[k].st) < 3 && Math.abs(s.sl - want[k].sl) < 3, `${s.sel} ${s.st}/${s.sl} vs ${want[k].sel} ${want[k].st}/${want[k].sl}`); }
  // widok inny niż arkusz (np. Tabor) też wraca
  await I.pg.evaluate(() => showView('tabor')); await L.sleep(400); await L.kill(I);
  I = await L.launch(PROF); await L.open(I, URL); ok('po awarii: ten sam ekran (Tabor)', (await I.pg.evaluate(() => S.view)) === 'tabor');
  await I.pg.evaluate(() => showView('grid')); await L.sleep(600); s = await L.state(I.pg); const lk = await I.pg.evaluate(() => curTabKey());
  ok('powrót z Taboru na arkusz – ten sam widok', want[lk] && s.sel === want[lk].sel && Math.abs(s.st - want[lk].st) < 3, `${lk} ${s.sel} ${s.st}`);
  ok('bez błędów JS', !I.errs.length, I.errs.join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
