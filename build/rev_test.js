// Mapa 3D: zmiana kabiny przy zawróceniu (obRev) + pełny skład (wszystkie jednostki)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/open-meteo|firebase|github|wiki|overpass/, r => r.abort());
  await pg.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await pg.waitForTimeout(1800);
  await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(3500);
  const r = await pg.evaluate(() => {
    const bad = []; let shuttles = 0, flips = 0, checked = 0;
    const p = S.prace[0]; const d = pracaDates(p)[0];
    for (const ob of p.obiegi) {
      const R = ob.rows.filter(x => !x.strike && runsOn(x, d)); const rv = obRev(p, ob, d);
      for (let i = 1; i < R.length; i++) {
        const a = R[i - 1], c = R[i]; if (!a.od || !c.od || a.od === a.do || c.od === c.do) continue;
        const A = MV.ctl.pathDir(a.od, a.do, true), C = MV.ctl.pathDir(c.od, c.do, false); if (!A || !C) continue;
        checked++;
        const back = A[0] * C[0] + A[1] * C[1] < -0.2; const fl = rv[a.uid] !== rv[c.uid];
        if (back) shuttles++; if (fl) flips++;
        if (back !== fl) bad.push(`${ob.id}: ${a.nr} ${a.od}→${a.do} / ${c.nr} ${c.od}→${c.do}`);
      }
    }
    return { checked, shuttles, flips, bad: bad.slice(0, 10), nbad: bad.length };
  });
  console.log(JSON.stringify(r));
  console.log('zmiana kabiny: sprawdzono=' + r.checked + ' zawróceń=' + r.shuttles + ' błędy: ' + (r.nbad + errs.length) + (errs.length ? ' JS: ' + errs.join(' | ') : ''));
  await b.close();
})();
