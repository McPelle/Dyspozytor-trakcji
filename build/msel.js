const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs=[];
for (const day of ['2026-12-27', '2027-01-03']) {
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type()==='error' && errs.push(m.text()));
await pg.clock.install({ time: new Date(day + 'T09:00:00') }); await pg.route(/open-meteo/, r => r.abort());
await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(2000);
const st = () => pg.evaluate(() => ({ mies: [...document.querySelectorAll('#monSel .mbtn')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' | '), tabs: [...document.querySelectorAll('#sheettabs .stab')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' | ') }));
console.log(day, 'start', JSON.stringify(await st()));
await pg.click('#monSel .mbtn:not(.on)'); await pg.waitForTimeout(900); console.log(day, 'po kliknięciu', JSON.stringify(await st()));
await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo').key)); await pg.waitForTimeout(700);
await pg.click('#monSel .mbtn:not(.on)'); await pg.waitForTimeout(900); console.log(day, 'paliwo→drugi', JSON.stringify(await st()));
if (day === '2027-01-03') await pg.screenshot({ path: 'msel.png' });
await ctx.close(); }
console.log('errors', errs); await b.close(); })();
