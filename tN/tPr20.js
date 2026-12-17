const { chromium } = require('playwright'); const S = process.env.S;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await require('./ukLoad.js')(p, process.argv[2], S + '/ukopia/k17.json');
  await p.evaluate(() => openTab('y:2026-12-17')); await p.waitForTimeout(2500);
  console.log(await p.evaluate(() => { const r = [...document.querySelectorAll('#sheethost.syhost .grid.ss tbody tr.pkr.syr:not(.sylbl)')].slice(0, 40); const o = {}; r.forEach(tr => { const td = tr.querySelector('td[data-c="'+VR._sytuSheet.cols.findIndex(c=>c.k==='pr')+'"]'); if (td) { const f = getComputedStyle(td).fontSize; o[f] = (o[f] || 0) + 1; if (f !== '20px' && !o['x'+f]) o['x'+f] = td.outerHTML.slice(0,300) + ' CLS:' + tr.className; } }); const h = [...document.querySelectorAll('#sheethost.syhost .grid.ss thead th')].map(x => x.textContent.trim()).slice(0, 9).join('|'); const td1 = r[0] && getComputedStyle(r[0].querySelector('td[data-c="'+VR._sytuSheet.cols.findIndex(c=>c.k==='pol')+'"]')).fontSize; return JSON.stringify({ pr: o, seria: td1, h }); }));
  await p.screenshot({path:S+'/shots/pr20.png'}); await b.close(); })();
