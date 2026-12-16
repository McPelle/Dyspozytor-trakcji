// gotowość na dzień + prognoza przeglądów
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const p = curPraca(); const d = pracaDates(p).find(x => x > todayIso()); const ob = p.obiegi.find(o => o.id === '803-30'); const ch = [];
    const p1 = addDays(todayIso(), -3); S.pkph = S.pkph || {}; (S.pkph[p1.slice(0, 7)] ||= {})['SA133-028'] = { [+p1.slice(8)]: 'P1' }; MECH.invalidate();
    for (let i = 0; i < 18; i++) { const dd = addDays(d, i); for (const r of ob.rows) if (runsOn(r, dd)) ch.push({ u: r.uid, f: 'd:' + dd, v: '028+031' }); } applyChanges(ch, 't'); });
  const fc = await pg.evaluate(() => { const F = MECH.forecast('SA133-028'); return { n: Object.keys(F.by).length, p1: F.next.P1 }; });
  console.log('prognoza', fc.n > 0, !!fc.p1);
  await pg.evaluate(d => readyDlg(d), fc.p1); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => ({ tiles: $$('.readydlg .rdt').length, przeg: [...$$('.readydlg summary')].some(s => /Przeglądy do wykonania/.test(s.textContent)) }));
  console.log('gotowość', JSON.stringify(r));
  await pg.evaluate(d => readyDlg(addDays(d, 1)), fc.p1); await pg.waitForTimeout(300);
  await pg.screenshot({ path: '../rdy.png' });
  await pg.keyboard.press('Escape'); console.log('zamknięte', await pg.evaluate(() => !document.querySelector('.readyov')));
  await pg.evaluate(() => document.querySelector('#gridwrap').focus());
  await pg.keyboard.press('F9'); await pg.waitForTimeout(200); console.log('F9', await pg.evaluate(() => !!document.querySelector('.readyov')));
  await pg.keyboard.press('Escape');
  const k = await pg.evaluate(() => sheetTabs().find(t => /PK\+PH/.test(t.t)).key); await pg.evaluate(k => openTab(k), k); await pg.waitForTimeout(600);
  console.log('PK+PH grupy SA-36WE-EZT', await pg.evaluate(() => { const ids = SimpleSheet.active.rows.filter(r => r && r.id).map(r => r.id); const g = ids.map(i => /^SA/.test(i) ? 0 : /^36WE/.test(i) ? 1 : 2); return ids.length === S.fleet.length && g.every((x, i) => !i || g[i - 1] <= x) && g.includes(2); }));
  // w trybie prostym przycisk jest w menu „⋯ Więcej” – otwieramy okno tak jak to menu
  await pg.evaluate(() => cykleDlg()); await pg.waitForTimeout(300);
  const cy = await pg.evaluate(() => { const row = [...document.querySelectorAll('.cyktbl tr')].find(tr => /^SA133/.test(tr.textContent)); const inp = row.querySelectorAll('input.inp')[0]; inp.value = '12000'; inp.dispatchEvent(new Event('change')); document.querySelector('.cykdlg .btn.pri').click(); return MECH.cycle(S.fleet.find(f => f.cyk === 'SA133')).P1.km; });
  console.log('cykl SA133 P1 km', cy, await pg.evaluate(() => { undoRedo(false); return MECH.cycle(S.fleet.find(f => f.cyk === 'SA133')).P1.km; }));
  const lic = await pg.evaluate(() => { const sh = SimpleSheet.active; const r = sh.rows.find(r => r && r.id === 'SA133-025'); const c = sh.cols.find(c => c.k === 'lic'); sh.set([{ row: r, col: c, v: '250 000' }], 'lic'); return [r.lic, r.licData === addDays(todayIso(), -1), MECH.counter('SA133-025', todayIso())]; });
  console.log('licznik ręcznie', JSON.stringify(lic));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
