// nowa jednostka EN57 dopisana w Sytuacji → co dzieje się w PK+PH
require('../agF/t/h.js')(async (pg, ok) => {
  await pg.evaluate(() => showView('grid'));
  const day = await pg.evaluate(() => sytuDays().filter(d => !syIsSample(d)).pop());
  await pg.evaluate(d => openTab('y:' + d), day); await pg.waitForTimeout(600);
  await pg.click('[data-act="sy-addrow"]'); await pg.waitForTimeout(500);
  const dlg = await pg.evaluate(() => { const d = document.querySelector('.uidlg'); return d ? d.innerText.slice(0, 300) : (SimpleSheet.active && SimpleSheet.active.ed ? 'EDYCJA w komórce' : 'brak'); });
  console.log('Po kliknięciu Dodaj wiersz:', dlg);
  await pg.keyboard.type('EN57-1999'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(800);
  const dlg2 = await pg.evaluate(() => { const d = document.querySelector('.uidlg'); return d ? d.innerText.slice(0, 300) : ''; }); if (dlg2) { console.log('Okno 2:', dlg2); await pg.keyboard.press('Enter'); await pg.waitForTimeout(600); }
  const fl = await pg.evaluate(() => S.fleet.find(f => f.id === 'EN57-1999'));
  ok('w taborze', !!fl, JSON.stringify(fl)); console.log('tabor:', JSON.stringify(fl));
  const sy = await pg.evaluate(d => sytuRows(d).some(r => r.id === 'EN57-1999'), day); ok('w Sytuacji', sy);
  await pg.screenshot({ path: process.env.S + '/shots/en57_sytuacja.png' });
  const m = day.slice(0, 7); await pg.evaluate(m => openTab('k:' + m), m); await pg.waitForTimeout(900);
  const pk = await pg.evaluate(() => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === 'EN57-1999'); return { i, cyk: (MECH.cycle(S.fleet.find(f => f.id === 'EN57-1999')).P1 || {}).opis, st: MECH.status ? '' : '' }; });
  ok('w PK+PH', pk.i >= 0, JSON.stringify(pk)); console.log('PK+PH:', JSON.stringify(pk));
  await pg.evaluate(() => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === 'EN57-1999'); sh.setSel(i, 0); sh.vis && sh.vis(); });
  await pg.waitForTimeout(400); await pg.screenshot({ path: process.env.S + '/shots/en57_pkph.png' });
  console.log('toasty:', JSON.stringify(global._toasts || []));
});
