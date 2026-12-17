/* Łatka 10.13: pusty wiersz + wpisana seria i numer pojazdu z taboru = ten pojazd (bez dubla), także stare duble */
require('../agF/t/h.js')(async (pg, ok) => {
  const W = ms => pg.waitForTimeout(ms);
  const add = async () => { await pg.evaluate(() => { const sh = VR._sytuSheet; const i = sh.rows.findIndex(r => r.id === 'SA138-004'); sh.setSel(i, 1); }); await W(200); await pg.click('[data-act="sy-addrow"]'); await W(200); await pg.fill('.uiov input', ''); await pg.click('.uiov button.pri'); await W(500); };
  const pos = async k => pg.evaluate(k => { const sh = VR._sytuSheet; const ri = sh.rows.findIndex(r => /^R~/.test(r.id)); if (ri < 0) return null; const cols = typeof sh.cfg.cols === 'function' ? sh.cfg.cols() : sh.cols; const ci = cols.findIndex(c => c.k === k); const td = sh.tds[ri][ci]; td.scrollIntoView({ block: 'center' }); const b = td.getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; }, k);
  const typeIn = async (k, v) => { const p = await pos(k); if (!p) return; await pg.mouse.click(p.x, p.y); await W(150); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await W(400); };
  const cnt = () => pg.evaluate(() => { const d = window._d; const rows = sytuRows(d); return { n5: rows.filter(r => r.id === 'SA138-005').length, free: rows.filter(r => /^R~/.test(r.id)).length, scr: (document.querySelector('#sheethost').innerText.match(/SA138\s+005/g) || []).length }; });
  await pg.evaluate(() => { showView('grid'); const d = sytuDays().filter(x => !syIsSample(x)).pop(); window._d = d; openTab('y:' + d); renderSheet(); });
  await add(); await typeIn('uw', 'TEST UWAGA'); await typeIn('ser', 'SA138'); await typeIn('nr', '005');
  const a = await cnt(); const uw = await pg.evaluate(() => sytuGet(window._d, { id: 'SA138-005' }, 'uw'));
  ok('Wpis SA138 / 005 w pusty wiersz → jeden wiersz SA138-005, bez pustego', a.n5 === 1 && a.free === 0, JSON.stringify(a));
  ok('Uwaga z pustego wiersza przeszła do pojazdu', uw === 'TEST UWAGA', uw);
  const b = await pg.evaluate(() => { const d = window._d, D = S.sytu[d]; const fid = 'R~2~test1'; D._x = [...(D._x || []), fid]; D[fid] = { ser: 'SA138', nr: '005', pd: '19.12.2026' }; renderSheet(); const rows = sytuRows(d); return { n5: rows.filter(r => r.id === 'SA138-005').length, free: rows.filter(r => /^R~/.test(r.id)).length }; });
  ok('Stary dubel (pusty wiersz z SA138 005) nie wyświetla się', b.n5 === 1 && b.free === 0, JSON.stringify(b));
  const c = await pg.evaluate(() => { const d = window._d, D = S.sytu[d]; D._x = D._x.filter(x => x !== 'R~2~test1'); delete D['R~2~test1']; const fid = 'R~2~test2'; D._x.push(fid); D[fid] = { ser: 'SA999', nr: '001' }; const rows = sytuRows(d); return { free: rows.filter(r => r.id === fid).length }; });
  ok('Pusty wiersz z pojazdem spoza taboru zostaje', c.free === 1, JSON.stringify(c));
  await pg.evaluate(() => { const d = window._d, D = S.sytu[d]; D._x = D._x.filter(x => x !== 'R~2~test2'); delete D['R~2~test2']; const f = S.fleet.find(x => x.id === 'SA133-029'); MECH.setAvailDay('SA133-029', d, 'CH'); MECH.setAvailDay('SA133-029', addDays(d, 1), 'CH'); renderSheet(); });
  const gone = await pg.evaluate(() => !sytuRows(window._d).some(r => r.id === 'SA133-029'));
  await add(); await typeIn('ser', 'SA133'); await typeIn('nr', '29');
  const e = await pg.evaluate(() => { const rows = sytuRows(window._d); return { v: rows.filter(r => r.id === 'SA133-029').length, free: rows.filter(r => /^R~/.test(r.id)).length }; });
  ok('Pusty wiersz + pojazd niewidoczny (Chojnice) → pojazd dodany, bez pustego', gone && e.v === 1 && e.free === 0, JSON.stringify({ gone, ...e }));
}, { h: 1000 });
