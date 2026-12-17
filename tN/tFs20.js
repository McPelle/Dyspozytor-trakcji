// PRACA/USTERKA/REZERWA/PO: okienko rozmiaru czcionki = 20 w każdym wierszu, przy różnych powiększeniach
const { chromium } = require('playwright'); const S = process.env.S;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); let bad = 0;
  await require('./ukLoad.js')(p, process.argv[2], S + '/ukopia/k17.json');
  for (const g of [0.77, 0.9, 1, 1.15]) {
    const r = await p.evaluate(g => { S.settings.gfs = g; try { applyGfs && applyGfs(); } catch (e) { } document.documentElement.style.setProperty('--gfs', g); const out = {}; for (const D of Object.keys(S.sytu).filter(d => /^\d{4}-/.test(d)).slice(-3)) { openTab('y:' + D); const s = VR._sytuSheet; const c = s.cols.findIndex(x => x.k === 'pr'); for (let i = 0; i < s.rows.length; i++) { if (s.rows[i].lbl || s.rows[i].hala) continue; s.setSel(i, c); fmtSync(); const v = FMT.ui.fs.value; out[v] = (out[v] || 0) + 1; } } return out; }, g);
    const ok = Object.keys(r).length === 1 && r['20']; if (!ok) bad++; console.log((ok ? 'OK ' : 'FAIL ') + 'powiększenie ' + g + ' → okienko: ' + JSON.stringify(r));
  }
  console.log(bad ? 'WYNIK FAIL' : 'WYNIK OK'); await b.close(); })();
