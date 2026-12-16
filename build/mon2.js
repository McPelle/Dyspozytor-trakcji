const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  for (const day of ['2026-12-20', '2026-12-26', '2027-03-05']) {
    const ctx = await b.newContext(); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await pg.clock.install({ time: new Date(day + 'T09:00:00') });
    await pg.route(/open-meteo/, r => r.abort());
    await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(2500);
    const r = await pg.evaluate(() => ({ prace: S.prace.map(p => `${p.name} ${p.from}..${p.to} ob=${p.obiegi.length}`), tabs: sheetTabsAll().map(t => t.t), prop: (S.prace.find(p => /STYCZEŃ/.test(p.name)) || { obiegi: [] }).obiegi.filter(o => o.prop).slice(0, 3).map(o => o.id + ':' + o.prop.v + ' ' + o.prop.date) }));
    console.log(day, JSON.stringify(r, null, 0), errs.slice(0, 3));
    if (day === '2026-12-26') { // vehicle on last day carries over
      const v = await pg.evaluate(() => { const p = S.prace.find(p => p.name === 'GRUDZIEŃ 2026 w (D)'); const ob = p.obiegi[0]; setCellRaw(p, ob.rows[0].uid, '2026-12-31', 'SA136-007'); S.prace = S.prace.filter(p => !p.auto); const m = ensureMonths(S); const j = S.prace.find(p => p.name === 'STYCZEŃ 2027 w (D)'); return [m, j.obiegi[0].id, j.obiegi[0].prop]; });
      console.log('carry', JSON.stringify(v));
      await pg.evaluate(() => openTab(sheetTabsAll().find(t => /PALIWO STYCZEŃ/.test(t.t)).key)); await pg.waitForTimeout(600);
      await pg.evaluate(() => openTab(sheetTabsAll().find(t => /^STYCZEŃ w \(D\)/.test(t.t)).key)); await pg.waitForTimeout(800);
      await pg.screenshot({ path: 'mon2.png' });
    }
    await ctx.close();
  }
  await b.close();
})();
