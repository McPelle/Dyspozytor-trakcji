const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3000);
  await pg.evaluate(() => { MECH.setSim('2026-12-14', 7 * 60 + 10, 0); MECH.clock.speed = 0; mapTick(); });
  await pg.waitForTimeout(1500);
  const info = () => pg.evaluate(() => (MV.list || []).slice(0, 40).map(t => `${t.label}[${t.ob}] ${t.frac.toFixed(2)}${t.stopped ? ' POSTÓJ ' + t.atStation : ''} d=${t.delay}`).join('\n'));
  console.log((await info()).split('\n').slice(0, 6).join('\n'));
  // opóźnienie 15 min na pierwszym pociągu obiegu PKM 1 tego dnia
  const r = await pg.evaluate(() => { const p = pracaFor('2026-12-14')[0]; const ob = p.obiegi.find(o => o.id === 'PKM 1'); const rs = ob.rows.filter(r => runsOn(r.kurs, '2026-12-14')).map(r => ({ r, sp: rowSpan(r, '2026-12-14') })).sort((a, b) => a.sp[0] - b.sp[0]);
    const x = rs[3]; (S.delays ||= {})['2026-12-14'] = { [x.r.uid]: 15 }; const E = effSchedule(p, '2026-12-14');
    return rs.slice(2, 8).map(y => `${y.r.nr} plan ${tfmt(y.sp[0])}-${tfmt(y.sp[1])} → rzecz. ${tfmt(E.get(y.r.uid).dep)}-${tfmt(E.get(y.r.uid).arr)} (+${E.get(y.r.uid).delay})`).join('\n'); });
  console.log('--- propagacja opóźnienia PKM 1:\n' + r);
  await pg.screenshot({ path: 'shots/map.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
