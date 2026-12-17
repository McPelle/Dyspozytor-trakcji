// 10.14: komórka pojazdu w Pracy rośnie, gdy tekst się nie mieści (łamanie po +)
const { chromium } = require('playwright'); const S = process.env.S, html = process.argv[2], tag = process.argv[3] || 'x';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await require('./ukLoad.js')(p, html, S + '/ukopia/k17.json');
  const r = []; for (const pid of await p.evaluate(() => S.prace.map(x => x.id))) { await p.evaluate(id => { showView('grid'); openTab('p:' + id); }, pid); await p.waitForTimeout(1500); r.push(...await p.evaluate(() => { const o = []; document.querySelectorAll('.grid td.d .vc').forEach(el => { if (/\d{3,4}\s*\+\s*\d{3,4}/.test(el.textContent)) { const td = el.closest('td'); o.push({ t: el.textContent, fs: el.style.fontSize, sw: el.scrollWidth, cw: td.clientWidth, h: td.offsetHeight, c: el.className, sh: el.offsetHeight, lh: getComputedStyle(el).lineHeight, ov: getComputedStyle(td).overflow+"|"+getComputedStyle(el).maxHeight+"|"+getComputedStyle(el).display+"|"+td.style.height+"|"+el.closest("tr").style.height, over: el.scrollWidth > td.clientWidth + 1 || parseFloat(getComputedStyle(el).fontSize) < 12 }); } }); return o; })); if (r.length) break; }
  console.log(JSON.stringify(r.filter(x => x.over || /vcw/.test(x.c||"")).slice(0, 6)), JSON.stringify(r.filter(x=>x.h>40).slice(0,4)));
  const bad = r.filter(x => x.over); console.log(bad.length ? 'FAIL ' + bad.length : (r.length ? 'OK ' + r.length : 'BRAK'));
  const el = await p.$('.grid td.d .vc.vcw'); if (el) { await el.scrollIntoViewIfNeeded(); const tr = await el.evaluateHandle(e => e.closest('tr')); await tr.screenshot({ path: S + '/shots/wrap_' + tag + '.png' }); }
  await b.close();
})();
