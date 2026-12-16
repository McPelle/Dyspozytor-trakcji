const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); await pg.route(/open-meteo/, r => r.abort());
 const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 const widths = () => pg.evaluate(() => [...new Set(G.cols.filter(c => c.date).map(c => c.w))].join(','));
 console.log('szerokości dni:', await widths());
 const cell = await pg.evaluate(() => { for (let r = 0; r < G.rows.length; r++) for (let c = 0; c < G.cols.length; c++) { const row = G.rows[r], col = G.cols[c]; if (col.date && row.r && isEditable(row, col) && !getCell(curPraca(), row.r.uid, col.date)) return { r, c }; } });
 const put = async v => { await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell); if (v) { await pg.keyboard.type(v); await pg.keyboard.press('Enter'); } else await pg.keyboard.press('Delete'); await pg.waitForTimeout(300); };
 const fit = () => pg.evaluate(c => { const td = G.tds[c.r][c.c]; const sp = td.querySelector('.vc'); return sp ? `${sp.textContent} chip=${sp.offsetWidth} td=${td.clientWidth} font=${getComputedStyle(sp).fontSize}` : 'pusto td=' + td.clientWidth; }, cell);
 for (const v of ['64+66+22', '136+064+066', '064+066+136+032']) { await put(v); console.log(v, '→', await fit(), '| szerokości:', await widths()); }
 await put(''); console.log('po usunięciu →', await fit(), '| szerokości:', await widths());
 await put('136+064+066'); await pg.evaluate(c => { const w = document.querySelector('#gridwrap'); const td = G.tds[c.r][c.c]; w.scrollLeft = 0; w.scrollTop = Math.max(0, td.offsetTop - 300); }, cell); await pg.waitForTimeout(200);
 await pg.screenshot({ path: __dirname + '/../colw.png' });
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
