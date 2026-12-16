const { chromium } = require('playwright');
// Znak wodny: herb POLREGIO musi być ZAWSZE – w każdej zakładce (także w miesiącach generowanych na przyszłość) i w każdym widoku
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/open-meteo|firebase|github|wiki|overpass/, r => r.abort());
await pg.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await pg.waitForTimeout(2000);
const chk = () => pg.evaluate(() => { const a = getComputedStyle(document.body, '::before'), c = getComputedStyle(document.body, '::after');
  const ok = /^url\(/.test(a.backgroundImage) && a.display !== 'none' && a.visibility !== 'hidden' && +a.opacity > 0.03 && +a.zIndex >= 50 && (c.display === 'none' || c.backgroundImage === 'none');
  return ok; });
// generuj miesiące na 2 lata do przodu tym samym mechanizmem co program
await pg.evaluate(() => { const d = new Date(2026, 11, 28); for (let i = 0; i < 25; i++) { const t = new Date(d.getFullYear(), d.getMonth() + i, 28); ensureMonths(S, t.toISOString().slice(0, 10)); } save && save(); });
const tabs = await pg.evaluate(() => sheetTabs().map(t => t.key));
const months = await pg.evaluate(() => [...new Set(S.prace.map(p => p.from.slice(0, 7)))].length);
let n = 0, bad = [];
for (const k of tabs) { await pg.evaluate(k => openTab(k), k); await pg.waitForTimeout(120); n++; if (!(await chk())) bad.push(k); }
// zakładki każdego miesiąca (wybór miesiąca w górnym menu)
const pk = await pg.evaluate(() => S.prace.map(p => 'p:' + p.id));
for (const k of pk) { await pg.evaluate(k => openTab(k), k); await pg.waitForTimeout(60); n++; if (!(await chk())) bad.push(k); }
for (const v of ['mapa', 'tabor', 'rozklad', 'ust', 'grid']) { await pg.evaluate(v => showView(v), v); await pg.waitForTimeout(400); n++; if (!(await chk())) bad.push(v); }
console.log(`herb POLREGIO: miesiące=${months} sprawdzone=${n} braki: ${bad.length}${bad.length ? ' ' + bad.slice(0, 5).join(',') : ''}`);
console.log('errors', JSON.stringify(errs)); await b.close(); })();
