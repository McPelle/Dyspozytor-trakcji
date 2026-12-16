// agP t4: dwa okna programu naraz (aplikacja z ikonki + karta w przeglądarce) – żadne nie nadpisuje danych drugiego starszym stanem; potem nagłe wyłączenie
const L = require('./lib'); const ok = L.report('t4_multi');
(async () => {
  const PROF = __dirname + '/prof_t4' + (process.env.TAG || ''); require('fs').rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_' + require('path').basename(__filename, '.js') + (process.env.TAG || '')); const srv = await L.server(site, 8804); const URL = 'http://127.0.0.1:8804/index.html';
  let I = await L.launch(PROF); await L.open(I, URL);
  const A = I.pg, B = await I.ctx.newPage(); await B.setViewportSize({ width: 1400, height: 800 }); await B.goto(URL); await B.waitForFunction(() => typeof DUR_BOOTED !== 'undefined' && DUR_BOOTED); await L.sleep(1500);
  const kp = await A.evaluate(() => 'p:' + S.prace[0].id), kl = await L.tabOf(A, 'l:');
  const w = async (pg, k, r0, tok) => { await pg.evaluate(k => { if (curTabKey() !== k) openTab(k); }, k); await L.sleep(300); const c = await L.findCell(pg, r0); await pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); }, [...c, tok]); await L.sleep(700); };
  await w(A, kp, 5, 'OKNOA1'); await w(B, kp, 9, 'OKNOB1'); await w(A, kl, 4, 'OKNOA2'); await w(B, kl, 8, 'OKNOB2');
  const all = ['OKNOA1', 'OKNOB1', 'OKNOA2', 'OKNOB2'];
  const inS = pg => pg.evaluate(a => a.filter(x => JSON.stringify(S).includes(x)), all);
  await L.sleep(1500);
  ok('okno A widzi zmiany z okna B', (await inS(A)).length === 4, await inS(A));
  ok('okno B widzi zmiany z okna A', (await inS(B)).length === 4, await inS(B));
  ok('zapis w pamięci ma wszystkie zmiany z obu okien', (await A.evaluate(a => a.filter(x => localStorage.getItem(LS_KEY).includes(x)), all)).length === 4, await A.evaluate(a => a.filter(x => localStorage.getItem(LS_KEY).includes(x)) + ' hidden=' + document.hidden, all));
  // okno A wpisuje w komórce (edytor otwarty), w tym czasie okno B zapisuje → A zatwierdza → nic nie ginie
  await A.evaluate(k => openTab(k), kp); await L.sleep(300); const c = await L.findCell(A, 14); await A.evaluate(([r, c]) => { XA.select(r, c); gridFocus(); }, c); await A.keyboard.type('EDYTA');
  await w(B, kp, 18, 'OKNOB3'); await A.keyboard.press('Enter'); await L.sleep(900);
  ok('wpis zatwierdzony w A po zapisie w B – oba zachowane', (await A.evaluate(() => [JSON.stringify(S).includes('EDYTA'), JSON.stringify(S).includes('OKNOB3')])).every(Boolean));
  await L.sleep(500); ok('okno B ma też wpis z A', await L.has(B, 'EDYTA'));
  ok('każde okno zostaje na swojej zakładce', (await A.evaluate(() => curTabKey())) === kp && (await B.evaluate(() => curTabKey())) === kp);
  // Ctrl+Z w oknie A cofa tylko zmianę z A
  await A.keyboard.press('Control+z'); await L.sleep(800);
  ok('Ctrl+Z w A cofa tylko własną zmianę (OKNOB3 zostaje)', !(await L.has(A, 'EDYTA')) && await L.has(A, 'OKNOB3') && await L.has(A, 'OKNOB2'));
  await L.sleep(500); await L.kill(I);
  I = await L.launch(PROF); await L.open(I, URL);
  const fin = await I.pg.evaluate(a => a.filter(x => JSON.stringify(S).includes(x)), [...all, 'OKNOB3']);
  ok('po wyłączeniu prądu: wszystkie zmiany z obu okien', fin.length === 5, fin);
  ok('bez błędów JS', !I.errs.length, I.errs.join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
