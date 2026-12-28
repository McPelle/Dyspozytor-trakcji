const { chromium } = require('playwright'); const fs = require('fs');
const grab = async (b, f, data) => { const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); await p.route(/open-meteo|firebase|gstatic|wikimedia|googleapis/, r => r.abort()); p.on('dialog', d => d.dismiss());
 await p.goto('file://' + f); await p.waitForFunction(() => typeof applyLoadedState === 'function', null, { timeout: 60000 }); await p.evaluate(k => { applyLoadedState(k); save(true); }, data); await p.reload(); await p.waitForTimeout(3000);
 const keys = await p.evaluate(() => [...S.prace.map(x => 'p:' + x.id), ...sheetTabs().map(t => t.key)]); const out = {};
 for (const k of keys) { await p.evaluate(k => { document.querySelectorAll('.twload,.uiov').forEach(e => e.remove()); openTab(k); }, k); await p.waitForTimeout(500);
  out[k] = await p.evaluate(() => { const w = document.querySelector('.view:not([hidden]) #gridwrap, #sheethost .gridwrap') || document.getElementById('gridwrap'); const rows = [...document.querySelectorAll('#gridwrap tbody tr, #sheethost tbody tr')].filter(r => r.offsetParent).slice(0, 400); return rows.map(r => [...r.cells].map(c => c.textContent.trim() + '|' + getComputedStyle(c).backgroundColor + '|' + getComputedStyle(c).fontWeight + '|' + '').join('\t')); }); }
 await p.close(); return out; };
(async () => { const data = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')); const b = await chromium.launch();
 const A = await grab(b, process.argv[2], data), B = await grab(b, process.argv[3], data); let n = 0, d = 0; const ex = [];
 for (const k of Object.keys(A)) { const a = A[k] || [], bb = B[k] || []; const m = Math.max(a.length, bb.length); for (let i = 0; i < m; i++) { n++; if (a[i] !== bb[i]) { d++; if (ex.length < 60) { const x = (a[i]||'').split('\t'), y = (bb[i]||'').split('\t'); const j = x.findIndex((v, q) => v !== y[q]); ex.push(k.slice(0, 2) + ' row ' + i + ' kol ' + j + ' A=' + x[j] + ' B=' + y[j]); } } } }
 console.log(JSON.stringify({ tabs: Object.keys(A).length, rows: n, diff: d, ex })); await b.close(); })();
