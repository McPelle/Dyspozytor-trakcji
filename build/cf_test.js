// formatowanie warunkowe + klucz PLK tylko lokalnie
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200); await pg.evaluate(() => { if (typeof fmtToggleBar === 'function' && S.settings.fmtHide) fmtToggleBar(true); });
  await pg.evaluate(() => { const rows = G.rows.filter(x => !x.sum && x.ob.id === '803-31'); const d = G.cols.find(c => c.date && runsOn(rows[0].r, c.date)).date; window._d = d;
    applyChanges(rows.map((x, i) => ({ u: x.r.uid, f: 'd:' + d, v: i < 4 ? '1250+1266' : i < 6 ? 'X' : '' })), 'cf'); });
  await pg.click('button[title^="Formatowanie warunkowe"]'); await pg.waitForTimeout(300);
  await pg.click('text=+ Dodaj regułę'); await pg.fill('.cfrow input.inp', '1250');
  await pg.click('text=+ Puste komórki kursów'); await pg.click('.cfdlg .uibtn .btn.pri'); await pg.waitForTimeout(400);
  const r = await pg.evaluate(() => { const o = { hit: 0, empty: 0, none: 0 }; const ci = G.cols.findIndex(c => c.date === window._d); G.rows.forEach((row, ri) => { if (row.sum || row.ob.id !== '803-31') return; const td = G.tds[ri][ci]; if (!td.classList.contains('cfh')) o.none++; else if (/1250/.test(td.textContent)) o.hit++; else o.empty++; }); return o; });
  console.log('cf', JSON.stringify(r));
  await pg.evaluate(() => { const row = G.rows.find(x => !x.sum && x.ob.id === '803-30'); applyChanges([{ u: row.r.uid, f: 'd:' + window._d, v: '5745+1250' }], 'e'); });
  console.log('cf po wpisie', await pg.evaluate(() => { const ri = G.rows.findIndex(x => !x.sum && x.ob.id === '803-30'); const ci = G.cols.findIndex(c => c.date === window._d); return G.tds[ri][ci].classList.contains('cfh'); }));
  await pg.evaluate(() => plkCfgSet({ key: 'TEST-KLUCZ-123', t: Date.now() })); await pg.evaluate(() => save(true));
  console.log('klucz PLK poza stanem', await pg.evaluate(() => !JSON.stringify(S).includes('TEST-KLUCZ-123') && !localStorage.getItem(LS_KEY).includes('TEST-KLUCZ-123') && !JSON.stringify(liveParts()).includes('TEST-KLUCZ-123')));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
