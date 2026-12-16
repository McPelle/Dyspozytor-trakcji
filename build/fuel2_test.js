const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1000 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  // przygotowanie: w bieżącej Pracy wybierz kurs działający 14.12, nadaj sł. 41, maszynistę i pojazd w komórce dnia
  const prep = await pg.evaluate(() => {
    const p = S.prace.find(p => pracaDates(p).includes('2026-12-14')); S.cur = p.id;
    for (const ob of p.obiegi) for (const r of ob.rows) if (runsOn(r.kurs, '2026-12-14') && tmin(r.odj) > 600 && tmin(r.odj) < 900 && !String(r.rodz).startsWith('MA')) {
      r.sl = '41'; r.m1 = 'TESTOWY'; p.cells[r.uid] = p.cells[r.uid] || {}; setCellRaw(p, r.uid, '2026-12-14', '028'); MECH.invalidate(); save();
      return { ob: ob.id, nr: r.nr, odj: r.odj, cell: getCell(p, r.uid, '2026-12-14') };
    }
  });
  console.log('prep', JSON.stringify(prep));
  await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo').key)); await pg.waitForTimeout(800);
  await pg.keyboard.press('Control+End'); await pg.keyboard.press('Home'); await pg.waitForTimeout(200);
  const typeCell = async (v) => { await pg.keyboard.type(v); await pg.waitForTimeout(150); await pg.keyboard.press('Tab'); await pg.waitForTimeout(150); };
  await typeCell('14'); console.log('dysp po utworzeniu:', JSON.stringify(await pg.evaluate(() => S.fuel.slice(-1)[0].dysp)));
  await typeCell(prep.odj); await typeCell('Gdynia'); await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); await typeCell('Testowy');
  await pg.keyboard.type('RO'); await pg.waitForTimeout(300);
  console.log('podpowiedzi RO:', await pg.evaluate(() => [...document.querySelectorAll('.ac div')].map(d => d.textContent).join(' | ')));
  await pg.keyboard.press('Escape');
  const r1 = await pg.evaluate(() => { const f = S.fuel.slice(-1)[0]; return JSON.stringify({ f, auto: fuelCrew(f) }); });
  console.log('wg maszynisty:', r1);
  const r2 = await pg.evaluate(() => { const f = { ...S.fuel.slice(-1)[0], masz: '', veh: '028' }; return JSON.stringify(fuelCrew(f)); });
  console.log('wg pojazdu:', r2);
  console.log('komórka SŁUŻBA:', await pg.evaluate(() => [...document.querySelectorAll('#sheethost td.fsl')].map(t => t.textContent).filter(Boolean).slice(-3).join(',')));
  await pg.screenshot({ path: 'shots/fuel2.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
