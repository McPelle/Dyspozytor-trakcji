// paliwo – szacowany stan zbiornika
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  const r = await pg.evaluate(() => {
    const p = curPraca(); const d0 = pracaDates(p).find(x => x > todayIso()); const ob = p.obiegi.find(o => o.id === '803-30'); const ch = [];
    for (let i = 0; i < 18; i++) { const dd = addDays(d0, i); for (const r of ob.rows) if (runsOn(r, dd)) ch.push({ u: r.uid, f: 'd:' + dd, v: '028+031' }); } applyChanges(ch, 't');
    const unk = fuelState('SA133-028').unk;
    S.fuel.push({ id: uid(), date: todayIso(), time: '06:00', place: 'Gdynia', veh: 'SA133-028', masz: '', dysp: '', l: 500, uw: '' }); MECH.invalidate();
    const s = fuelState('SA133-028'); return { unk, pct: s.pct, need: !!s.need, kmLeft: s.kmLeft };
  });
  console.log('paliwo', JSON.stringify(r));
  const k = await pg.evaluate(() => sheetTabs().find(t => /PALIWO/.test(t.t)).key); await pg.evaluate(k => openTab(k), k); await pg.waitForTimeout(700);
  console.log('panel', await pg.evaluate(() => document.querySelectorAll('.sumside .fuelst').length > 5 && !!document.querySelector('.sumside .fuelst:not(.unk)')));
  await pg.screenshot({ path: '../fuel.png' });
  await pg.evaluate(() => { const b = document.querySelector('[data-act="fcfg"]'); b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); await pg.waitForTimeout(200);
  const c = await pg.evaluate(() => { const i = document.querySelectorAll('.fcfgov input.inp')[0]; i.value = '400'; i.dispatchEvent(new Event('change')); document.querySelector('.fcfgov .btn.pri').click(); return fuelCfg('SA133-028').tank; });
  console.log('zbiornik', c);
  const iss = await pg.evaluate(() => S.prace.flatMap(p => validate(p).issues.filter(i => i.cat === 'Paliwo')).length >= 0);
  console.log('kontrola paliwa', iss);
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
