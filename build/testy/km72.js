// 10.72: Sytuacja – kratka „km” (pojazdy na km) ZAWSZE fioletowa: liczba, „245 km”, „12 500”, „0,29”, inny tekst
// użycie: node km72.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(async (vals) => { const k = sheetTabs().filter(t => /^y:2026-12-/.test(t.key)).map(t => t.key).sort().pop(); openTab(k); await new Promise(r => setTimeout(r, 1200)); const sh = XA.sh(); const ci = sh.cols.findIndex(c => c.k === 'pd'); const DC = sh.wrap.querySelector('td.sykm0').dataset.c; const out = [];
    for (const id of ['36WEhb-005', 'EN57ALd-2233', 'SA133-029', 'SA136-013']) { const ri = sh.rows.findIndex(r => r.id === id); if (ri < 0) { out.push([id, 'brak']); continue; }
      for (const v of vals) { XA.sh().cfg.setVal(XA.sh().rows[ri], XA.sh().cols[ci], v); openTab(sheetTabs().find(t => t.key.startsWith('o:')).key); await new Promise(r => setTimeout(r, 200)); openTab(k); await new Promise(r => setTimeout(r, 500)); const td = XA.sh().wrap.querySelector(`td[data-r="${ri}"][data-c="${DC}"]`); out.push([id, JSON.stringify(v), td && td.textContent, td && getComputedStyle(td).backgroundColor, td && td.className]); } }
    return out; }, ['245', '245 km', '4', '12 500', '0,29', 'abc']);
  const bad = r.filter(x => x[1] !== 'brak' && x[3] !== 'rgb(227, 221, 235)'); console.log(JSON.stringify({ n: r.length, fiolet: r.length - bad.length, bad })); await b.close(); })();
