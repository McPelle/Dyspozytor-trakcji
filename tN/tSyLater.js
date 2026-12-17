/* Łatka 10.13: wygrywa to, co zrobione później – wpis w Sytuacji (wpisany z klawiatury) vs późniejszy plan w Pracy (np. 9404 → 9400 we Władysławowie) */
require('../agF/t/h.js')(async (pg, ok) => {
  const W = ms => pg.waitForTimeout(ms);
  const info = await pg.evaluate(() => { showView('grid'); const d = sytuDays().filter(x => !syIsSample(x)).pop(); openTab('y:' + d); renderSheet();
    const f = S.fleet.find(x => /^SA136-0/.test(x.id) && sytuRows(d).some(r => r.id === x.id)); window._T = { d, id: f.id, fu0: window.fleetUsage };
    window._plan = (nr, st, last) => { const U = new Map([[f.id, { [d]: { rows: [{ r: { nr: '1', od: 'Gdynia Gł.', do: last, odj: '20:00', rodz: 'R' }, ob: { id: 'A' } }] }, [addDays(d, 1)]: { rows: [{ r: { nr, od: st, do: 'Gdynia Gł.', odj: '05:10', rodz: 'R' }, ob: { id: 'B' } }] } }]]); window.fleetUsage = () => U; _syAU = null; _syAC = new Map(); renderSheet(); };
    window._plan('9404', 'Gdynia Gł.', 'Gdynia Gł.'); return { d, id: f.id }; });
  const cell = async k => pg.evaluate(k => { const sh = VR._sytuSheet; const ri = sh.rows.findIndex(r => r.id === _T.id); const cols = typeof sh.cfg.cols === 'function' ? sh.cfg.cols() : sh.cols; const ci = cols.findIndex(c => c.k === k); const td = sh.tds[ri][ci]; td.scrollIntoView({ block: 'center' }); const b = td.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, k);
  const type = async (k, txt) => { const p = await cell(k); await pg.mouse.click(p.x, p.y); await W(150); await pg.keyboard.type(txt); await pg.keyboard.press('Enter'); await W(400); };
  const get = () => pg.evaluate(() => { _syAC = new Map(); const r = { id: _T.id }; return { pr: sytuGet(_T.d, r, 'pr'), pol: sytuGet(_T.d, r, 'pol') }; });
  await type('pr', '9404'); await type('pol', 'GDYNIA POST.');
  const a = await get(); ok('Wpis z klawiatury widać (plan bez zmian)', a.pr === '9404' && a.pol === 'GDYNIA POST.', JSON.stringify(a));
  await pg.evaluate(() => _plan('9400', 'Władysławowo', 'Władysławowo'));
  const b = await get(); ok('Później zmieniony plan w Pracy wygrywa: 9400 i WŁADYSŁAWOWO', b.pr === '9400' && b.pol === 'WŁADYSŁAWOWO', JSON.stringify(b));
  const scr = await pg.$eval('#sheethost', e => e.innerText); ok('Na ekranie 9400 i WŁADYSŁAWOWO', scr.includes('9400') && scr.includes('WŁADYSŁAWOWO'));
  await type('pr', '9999'); const c = await get(); ok('Wpis ręczny PO planie wygrywa', c.pr === '9999', JSON.stringify(c));
  await type('pr', 'PH'); const e = await get(); ok('„PH” + plan → 9400 - PH', e.pr === '9400 - PH', JSON.stringify(e));
  const lg = await pg.evaluate(() => { const o = S.sytu[_T.d][_T.id]; o.pr = '9404'; o.pol = 'GDYNIA POST.'; o._m = { pr: 1, pol: 1 }; delete o._ma; _syAC = new Map(); const r = { id: _T.id }; const x = { pr: sytuGet(_T.d, r, 'pr'), pol: sytuGet(_T.d, r, 'pol') };
    delete o._m; _syAC = new Map(); const y = { pr: sytuGet(_T.d, r, 'pr'), pol: sytuGet(_T.d, r, 'pol') };
    window.fleetUsage = () => new Map(); _syAU = null; _syAC = new Map(); o._m = { pr: 1 }; o._ma = { pr: '' }; o.pr = '5555'; const z = sytuGet(_T.d, r, 'pr'); window.fleetUsage = _T.fu0; _syAU = null; _syAC = new Map(); return { x, y, z }; });
  ok('Stary wpis (10.11/10.12) – plan z Pracy wygrywa', lg.x.pr === '9400' && lg.x.pol === 'WŁADYSŁAWOWO', JSON.stringify(lg));
  ok('Wczytane / skopiowane bez znacznika – plan z Pracy wygrywa', lg.y.pr === '9400' && lg.y.pol === 'WŁADYSŁAWOWO', JSON.stringify(lg));
  ok('Bez planu w Pracy – wpis ręczny zostaje', lg.z === '5555', JSON.stringify(lg));
});
