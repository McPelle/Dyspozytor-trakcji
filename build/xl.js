const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs=[]; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type()==='error' && errs.push(m.text()));
await pg.route(/open-meteo/, r => r.abort());
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
const D = '2026-12-14';
const info = await pg.evaluate((D) => { const c = G.cols.findIndex(x => x.date === D); const rs = []; G.rows.forEach((row, i) => { if (!row.sum && row.ob === G.rows.find(x=>!x.sum).ob && runsOn(row.r.kurs, D)) rs.push(i); }); return { c, rs: rs.slice(0, 6) }; }, D);
const pos = (r, c) => pg.evaluate(([r, c]) => { setSel(r, c); const wrap = document.getElementById('gridwrap'); wrap.focus(); const td = G.tds[r][c]; const b = td.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [r, c]);
const val = (r, c) => pg.evaluate(([r, c]) => getCell(curPraca(), G.rows[r].r.uid, G.cols[c].date), [r, c]);
// 1) Ctrl+Enter: wpis do zaznaczenia
let p1 = await pos(info.rs[0], info.c); await pg.keyboard.down('Shift'); for (let i = 0; i < 2; i++) await pg.keyboard.press('ArrowDown'); await pg.keyboard.up('Shift');
await pg.keyboard.type('032'); await pg.keyboard.press('Control+Enter'); await pg.waitForTimeout(300);
console.log('Ctrl+Enter:', [await val(info.rs[0], info.c), await val(info.rs[0]+1, info.c), await val(info.rs[0]+2, info.c)].join(','));
// 2) F4
p1 = await pos(info.rs[0]+3, info.c); await pg.keyboard.press('F4'); await pg.waitForTimeout(200); console.log('F4:', await val(info.rs[0]+3, info.c));
// 3) uchwyt wypełniania w prawo
p1 = await pos(info.rs[0], info.c); await pg.waitForTimeout(800);
const fh = await pg.evaluate(() => { const e = document.getElementById('xlFill'); const b = e.getBoundingClientRect(); return { vis: getComputedStyle(e).display, x: b.x + 4, y: b.y + 4 }; });
console.log('uchwyt:', fh.vis);
const tgt = await pg.evaluate(([r, c]) => { const td = G.tds[r][c + 2]; const b = td.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [info.rs[0], info.c]);
await pg.mouse.move(fh.x, fh.y); await pg.mouse.down(); await pg.mouse.move(tgt[0], tgt[1], { steps: 10 }); await pg.mouse.up(); await pg.waitForTimeout(300);
console.log('uchwyt w prawo:', await pg.evaluate(([r, c]) => [1, 2].map(k => G.cols[c + k].date + '=' + (runsOn(G.rows[r].r.kurs, G.cols[c + k].date) ? getCell(curPraca(), G.rows[r].r.uid, G.cols[c + k].date) : 'X')).join(' '), [info.rs[0], info.c]));
// 4) Ctrl+H
p1 = await pos(info.rs[0], info.c);
await pg.keyboard.press('Control+h'); await pg.waitForTimeout(300); await pg.keyboard.type('032'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); await pg.keyboard.type('085'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
console.log('Ctrl+H:', await val(info.rs[0], info.c), await val(info.rs[0]+1, info.c));
await pg.keyboard.press('Control+z'); await pg.waitForTimeout(200); console.log('Ctrl+Z po zamianie:', await val(info.rs[0], info.c));
// 5) Ctrl+G
await pg.keyboard.press('Control+g'); await pg.waitForTimeout(300); await pg.keyboard.type('90309'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
console.log('Ctrl+G:', await pg.evaluate(() => G.rows[G.sel.r].r.nr + ' ' + G.rows[G.sel.r].ob.id));
// 6) szerokość kolumny
const th = await pg.evaluate(() => { const c = G.cols.findIndex(x => x.k === 'nr'); const th = document.querySelector(`#gridwrap thead th[data-hc="${c}"]`); const b = th.getBoundingClientRect(); return { c, x: b.right - 2, y: b.y + b.height / 2, w: G.cols[c].w }; });
await pg.mouse.move(th.x, th.y); await pg.mouse.down(); await pg.mouse.move(th.x + 60, th.y, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(500);
console.log('szerokość nr:', th.w, '→', await pg.evaluate(c => G.cols[c].w + ' zapis ' + JSON.stringify(S.settings.colW), th.c));
// 7) Ctrl+kółko
const g0 = await pg.evaluate(() => S.settings.gfs || 1); p1 = await pos(info.rs[0], info.c); await pg.mouse.move(...p1); await pg.keyboard.down('Control'); await pg.mouse.wheel(0, -100); await pg.keyboard.up('Control'); await pg.waitForTimeout(400);
console.log('zoom:', g0, '→', await pg.evaluate(() => S.settings.gfs));
await pg.screenshot({ path: 'xl.png' });
console.log('errors', JSON.stringify(errs)); await b.close(); })();
