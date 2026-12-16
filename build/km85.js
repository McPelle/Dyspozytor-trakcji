const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
const out = await pg.evaluate(() => {
  const p = curPraca(); const ci = s => G.cols.findIndex(c => c.date && c.date.endsWith(s));
  const obi = G.rows.findIndex(r => !r.sum && /Kartuzy/.test(r.r.do)); const ob = G.rows[obi].ob; const r0 = G.rows.findIndex(r => r.ob === ob); const n = G.rows.filter(r => r.ob === ob && !r.sum).length;
  const before = [...fleetUsage().keys()].filter(k => /85/.test(k));
  G.sel = { r: r0, c: ci('-14'), ar: r0 + n - 1, ac: ci('-18') }; clearSel();
  G.sel = { r: r0, c: ci('-14'), ar: r0 + n - 1, ac: ci('-15') }; pasteTSV('85');
  G.sel = { r: r0, c: ci('-16'), ar: r0 + 7, ac: ci('-16') }; pasteTSV('85');
  const sr = G.rows.findIndex(r => r.sum && r.ob === ob); const km = G.rows.filter(r => r.ob === ob && !r.sum).map(r => Math.round(r.r.km || 0));
  const full = km.reduce((a, b) => a + b, 0), half = km.slice(0, 8).reduce((a, b) => a + b, 0);
  const res = ['-14', '-15', '-16', '-17'].map(s => s + ': ' + cellText(G.rows[sr], G.cols[ci(s)], p));
  // X w środku dnia 15
  G.sel = { r: r0 + 3, c: ci('-15'), ar: r0 + 3, ac: ci('-15') }; pasteTSV('X');
  const res2 = ['-15', '-16'].map(s => s + ': ' + cellText(G.rows[sr], G.cols[ci(s)], p));
  G.tds[sr][ci('-14')].scrollIntoView({ block: 'center' });
  return { ob: ob.id, other85: before, full, half, km3: km[3], res, poX: res2 };
});
console.log(JSON.stringify(out, null, 1));
await pg.evaluate(() => { const w = document.querySelector('#gridwrap'); const c = G.cols.findIndex(c => c.date && c.date.endsWith('-14')); const td = G.tdm ? null : null; const fz = w.querySelector('.fzpane').offsetWidth; const m = w.querySelector('table.gmain'); const th = m.querySelectorAll('col')[c]; let x = 0; const cols = m.querySelectorAll('col'); for (let i = 0; i < c; i++) x += cols[i].getBoundingClientRect().width || parseFloat(cols[i].style.width) || 0; w.scrollLeft = x - fz; }); await pg.waitForTimeout(400); await pg.screenshot({ path: 'shots/km85.png' }); await b.close(); })();
