// kartki Sytuacji (obraz strony jak w PDF/Excelu) – poprzednia vs nowa wersja, każdy dzień; oczekiwane: identyczne (gdy nic nie zwinięte i ≤ ~60 pojazdów)
const { chromium } = require('playwright'); const fs = require('fs'); const crypto = require('crypto');
(async () => { const b = await chromium.launch(); const res = [];
  for (const f of [process.argv[2], process.argv[3]]) { const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
    await p.goto('file://' + f); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[4], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
    res.push(await p.evaluate(async () => { const o = { coll: Object.keys(syColl()).length }; for (const k of sheetTabs().map(t => t.key).filter(k => k[0] === 'y' || k[0] === 'l')) { openTab(k); await new Promise(r => setTimeout(r, 300)); await syTabReady(k); const h = sytuSnapHtml(k, 'one'); const pj = await a4PageJpeg(h, 1, true); o[k] = pj.png; } return o; })); await p.close(); }
  const A = res[0], B = res[1]; let same = 0, diff = []; for (const k of Object.keys(A)) { if (k === 'coll') continue; if (A[k] === B[k]) same++; else diff.push(k); }
  console.log(JSON.stringify({ coll: [A.coll, B.coll], same, diff })); await b.close(); })();
