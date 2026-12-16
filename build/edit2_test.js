const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1536, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
pg.on('dialog', d => d.accept(d.type() === 'prompt' ? 'PKM 99' : undefined));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.t.includes('(D)')).key)); await pg.waitForTimeout(600);
const cellOf = (k, i) => pg.evaluate(([k, i]) => { const c = G.cols.findIndex(c => c.k === k); return { r: i, c, t: G.rows[i].r[k] }; }, [k, i]);
const click = async (r, c) => { const box = await pg.evaluate(([r, c]) => { const td = G.tds[r][c]; td.scrollIntoView({ block: 'center' }); const b = td.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, [r, c]); await pg.mouse.click(box.x, box.y); await pg.waitForTimeout(150); };
// 1) kopiuj „od” z wiersza 3, wklej do „do” wiersza 6
const a = await cellOf('od', 3), d = await cellOf('do', 6);
await click(a.r, a.c); await pg.keyboard.press('Control+c'); await click(d.r, d.c); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(300);
console.log('kopiuj/wklej:', a.t, '→ do[6] =', await pg.evaluate(() => G.rows[6].r.do));
// paste po kliknięciu w pasek formatowania
await click(d.r, d.c); await pg.click('#fmtBar button >> nth=2').catch(() => {}); await pg.keyboard.press('Control+v'); console.log('po pasku: ok');
await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(200); console.log('po Ctrl+Z do[6] =', await pg.evaluate(() => G.rows[6].r.do));
// 2) wstaw kurs poniżej
const n0 = await pg.evaluate(() => G.rows.length); await click(4, a.c); await pg.keyboard.press('Control+Shift+Equal'); await pg.waitForTimeout(300);
console.log('wstaw: wiersze', n0, '->', await pg.evaluate(() => G.rows.length), 'kursor na', await pg.evaluate(() => G.sel.r + ' ' + G.cols[G.sel.c].k));
await pg.keyboard.type('12345'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200); console.log('nr nowego:', await pg.evaluate(() => G.rows[5].r.nr));
// 3) wykreśl, usuń
await click(5, a.c); await pg.keyboard.press('Control+Shift+X'); await pg.waitForTimeout(200); console.log('strike:', await pg.evaluate(() => G.rows[5].r.strike + ' ' + G.tds[5][3].closest('tr').className));
await pg.keyboard.press('Control+Minus'); await pg.waitForTimeout(300); console.log('usuń: wiersze', await pg.evaluate(() => G.rows.length));
// 4) zmiana numeru obiegu (F2 na obiegu)
await click(0, 1); await pg.keyboard.press('Home'); await pg.keyboard.press('F2'); await pg.waitForTimeout(300); console.log('obieg:', await pg.evaluate(() => G.rows[0].ob.id));
for (let i = 0; i < 5; i++) await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300);
console.log('po cofnięciu: obieg', await pg.evaluate(() => G.rows[0].ob.id), 'wiersze', await pg.evaluate(() => G.rows.length));
// 5) menu kontekstowe
await click(3, a.c); await pg.mouse.click(700, 400, { button: 'right' }); await pg.waitForTimeout(300);
console.log('menu:', await pg.evaluate(() => [...document.querySelectorAll('.ctx, .cmenu, .menu')].map(m => m.innerText.replace(/\n+/g, ' | ')).join(' ').slice(0, 700)));
await pg.screenshot({ path: 'shots/edit2.png' });
console.log('errors', JSON.stringify(errs).slice(0, 600)); await b.close(); })();
