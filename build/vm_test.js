const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +process.argv[4] || 1366, height: +process.argv[5] || 650 } }); await pg.route(/open-meteo/, r => r.abort());
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 await pg.evaluate(() => showView('tabor')); await pg.waitForTimeout(1200);
 await pg.evaluate(() => vehicleCard('SA137-001')); await pg.waitForTimeout(900);
 console.log(await pg.evaluate(() => { const m = document.querySelector('.modal'); const r = m.getBoundingClientRect(); const h2 = m.querySelector('h2'); const hr = h2 && h2.getBoundingClientRect(); const top = document.querySelector('.top').getBoundingClientRect(); const at = h2 ? document.elementFromPoint(hr.right - 20, hr.top + hr.height / 2) : null; return { modal: [r.top, r.bottom, r.height], h2: hr && [hr.top, hr.bottom], topbar: [top.bottom, getComputedStyle(document.querySelector('.top')).zIndex], bgz: getComputedStyle(document.querySelector('.modal-bg')).zIndex, tf: getComputedStyle(m).transform, xTrafi: at && (at.closest('.modal') ? 'modal' : at.className) }; }));
 await b.close(); })();
