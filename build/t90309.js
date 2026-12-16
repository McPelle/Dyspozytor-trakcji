const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/open-meteo/, r => r.abort());
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => { const d = '2026-12-14'; const out = [];
    for (const p of pracaFor(d)) for (const ob of p.obiegi) for (const r of ob.rows) if (/^9030[79]/.test(r.nr) && runsOn(r.kurs, d)) { setCellRaw(p, r.uid, d, 'SA136-007'); out.push([p.name, ob.id, r.nr, r.od, r.odj, r.do, r.prz]); }
    MECH.invalidate(); save(); return out; });
  console.log(JSON.stringify(r));
  const t0 = r[0][4].split(':').map(Number); const m = t0[0] * 60 + t0[1] + 25;
  await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3000);
  await pg.evaluate(m => { MECH.setSim('2026-12-14', m, 0); MECH.clock.speed = 0; mapTick(); }, m);
  await pg.waitForTimeout(1500);
  console.log(await pg.evaluate(() => (MV.list || []).filter(t => /9030|SA136-007/.test(JSON.stringify(t.label) + JSON.stringify(t.veh || ''))).map(t => `${t.label}[${t.ob}] veh=${t.veh} frac=${t.frac && t.frac.toFixed(2)} d=${t.delay}`).join('\n') || 'BRAK'));
  await pg.screenshot({ path: 'shots/t90309.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
