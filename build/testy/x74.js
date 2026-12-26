// 10.74: każdy pasek komunikatu można zamknąć ✕ (zdublowane kursy, kopia do pliku, nowa wersja). użycie: node x74.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200))); const res = {};
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  const dup = () => p.evaluate(() => { const pr = curPraca(); const ob = pr.obiegi.find(o => o.rows.length); const r = ob.rows.find(x => x.nr && x.odj); const c = JSON.parse(JSON.stringify(r)); c.uid = 'TST' + Math.random().toString(36).slice(2); ob.rows.push(c); save(true); renderGrid(); return !!document.getElementById('dupBar'); });
  const bar = () => p.evaluate(() => { const b = document.getElementById('dupBar'); return b ? b.textContent.match(/jest (\d+)/)[1] : null; });
  await p.evaluate(() => showView('grid')); await p.waitForTimeout(500);
  res.przed = await bar(); res.po1 = await dup(); res.n1 = await bar();
  await p.click('#dupBar .dupx'); res.poX = await bar(); await p.evaluate(() => renderGrid()); res.poRender = await bar();
  await p.reload(); await p.waitForTimeout(3000); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await p.evaluate(() => showView('grid')); await p.waitForTimeout(500); res.poF5 = await bar();
  await dup(); res.n2 = await bar();
  res.bk = await p.evaluate(() => { const n = document.getElementById('bkNote'); return n ? [...n.querySelectorAll('button')].some(x => x.textContent === '✕') : 'brak paska'; });
  const okk = res.przed === null && res.n1 === '1' && res.poX === null && res.poRender === null && res.poF5 === null && res.n2 === '2';
  console.log(JSON.stringify({ ok: okk, res, errs })); await b.close(); })();
