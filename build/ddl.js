const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo').key)); await pg.waitForTimeout(900);
await pg.keyboard.press('Control+End'); await pg.keyboard.press('Home'); await pg.keyboard.press('F2'); await pg.waitForTimeout(200); await pg.keyboard.press('Alt+ArrowDown'); await pg.waitForTimeout(300);
const info = await pg.evaluate(() => { const ac = document.querySelector('#sheethost .ac'); if (!ac) return null; const r = ac.getBoundingClientRect(); return { n: ac.children.length, x: r.right - 5, y: r.top + r.height * 0.6, sh: ac.scrollHeight, ch: ac.clientHeight }; });
console.log('lista:', JSON.stringify(info));
if (info) { await pg.evaluate(() => { const ac = document.querySelector('#sheethost .ac'); ac.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); ac.scrollTop = 400; ac.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); }); await pg.waitForTimeout(400); await pg.mouse.move(info.x - 30, info.y); await pg.mouse.wheel(0, 200); await pg.waitForTimeout(300);
  console.log('po przeciągnięciu paska: lista otwarta =', await pg.evaluate(() => !!document.querySelector('#sheethost .ac')), 'scrollTop', await pg.evaluate(() => (document.querySelector('#sheethost .ac') || {}).scrollTop));
  await pg.keyboard.type('20'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); console.log('data:', await pg.evaluate(() => (S.fuel.slice(-1)[0] || {}).date)); }
console.log('errors', JSON.stringify(errs)); await b.close(); })();
