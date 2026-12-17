/* Łatka 10.12 – test „jak użytkownik”: prawdziwe kliknięcia w PK+PH, Sytuacji i Licznikach */
require('../agF/t/h.js')(async (pg, ok) => {
  const W = ms => pg.waitForTimeout(ms);
  const info = await pg.evaluate(() => { const ds = sytuDays().filter(d => !syIsSample(d)); const ids = S.fleet.filter(f => /^SA133-0(29|30)$/.test(f.id)).map(f => f.id); return { ds: ds.slice(-3), ids, all: S.fleet.filter(f=>/133/.test(f.id)).map(f=>f.id) }; });
  console.log(JSON.stringify(info));
  const [D0, D1] = await pg.evaluate(d0 => { const d1 = addDays(d0, 1); if (!S.sytu[d1]) sytuNew(d1); return [d0, d1]; }, info.ds[info.ds.length - 1]); await W(300); const ids = info.ids.length ? info.ids : info.all.slice(0, 2);
  /* --- PK+PH: CH na stałe, potem GD na stałe – prawdziwy dialog --- */
  async function setLoc(id, v, at) {
    await pg.evaluate(([id, at]) => { showView('grid'); pkLocDlg(id, null, null, at); }, [id, at]); await W(200);
    await pg.click(`.uiov button.locb[data-v="${v}"]`); await W(100);
    const odd = await pg.$('.uiov button.locc[data-c="odd"]'); if (odd && await odd.isVisible()) await odd.click();
    await pg.$eval('.uiov input[type=checkbox]', e => { if (!e.checked) e.click(); });
    await pg.click('.uiov button.btn.pri:text("Zapisz")'); await W(200);
  }
  const vis = (day, id) => pg.evaluate(([d, id]) => sytuRows(d).some(r => r.id === id), [day, id]);
  for (const id of ids) { await setLoc(id, 'CH', D0); }
  const ch = []; for (const id of ids) ch.push(await vis(D0, id), await vis(D1, id));
  ok('Po „Chojnice na stałe” pojazdy znikają z Sytuacji', ch.every(x => !x), JSON.stringify(ch));
  for (const id of ids) { await setLoc(id, 'GD', D0); }
  const gd = []; for (const id of ids) gd.push(await vis(D0, id), await vis(D1, id));
  ok('Po powrocie „Gdynia na stałe” pojazdy wracają do Sytuacji (oba dni)', gd.every(x => x), JSON.stringify(gd));
  /* widoczne na ekranie w otwartej Sytuacji */
  await pg.evaluate(d => { openTab('y:' + d); renderSheet(); }, D1); await W(400);
  const txt = await pg.$eval('#sheethost', e => e.innerText);
  ok('Na ekranie Sytuacji ' + D1 + ' widać 133-029/030', ids.every(id => txt.includes(id.replace(/^.*-/, ''))), ids.join());
  /* --- „＋ Dodaj wiersz” różne zapisy, pojazd niewidoczny (CH tylko w tym dniu) --- */
  const forms = ['SA-133-029', 'SA133-029', '133 029', '133-029', 'sa-133 29', '133/29', 'SA 133-29', 'sa133029', '133029', 'SA133 029'];
  const id = ids[0];
  for (const fm of forms) {
    await pg.evaluate(([id, d]) => { const D = S.sytu[d]; if (D._x) D._x = D._x.filter(x => x !== id); MECH.setAvailDay(id, d, 'CH'); MECH.setAvailDay(id, addDays(d, 1), 'CH'); MECH.setAvailDay(id, addDays(d, -1), 'CH'); openTab('y:' + d); renderSheet(); }, [id, D1]); await W(300);
    const gone = !(await vis(D1, id));
    await pg.click('[data-act="sy-addrow"]'); await W(200); await pg.fill('.uiov input', fm); await pg.click('.uiov button.pri'); await W(600);
    const extra = await pg.$('.uiov'); if (extra) { console.log('dodatkowy dialog:', (await extra.innerText()).slice(0, 200)); }
    const shown = await vis(D1, id); const scr = (await pg.$eval('#sheethost', e => e.innerText)).includes('133');
    ok(`„＋ Dodaj wiersz” „${fm}” → wiersz ${id}`, gone && shown && scr, JSON.stringify({ gone, shown }));
    if (extra) await pg.keyboard.press('Escape');
    await pg.evaluate(([id, d]) => { for (const x of [-1, 0, 1]) MECH.setAvailDay(id, addDays(d, x), ''); }, [id, D1]);
  }
  /* --- Liczniki: położenie z Sytuacji --- */
  const lk = await pg.evaluate(([d0]) => { const ld = addDays(d0, 1); const had = !!S.lk[ld]; if (!had) S.lk[ld] = { od: d0, rows: {} };
    const rows = lkRows(ld).filter(r => !r.lbl && !syFree(r.id)); const out = [];
    for (const r of rows.slice(0, 400)) { const sp = sytuGet(d0, r, 'pol'); const lv = lkVal(ld, r, 'pol'); if (sp && sytuGrp(r) < 2) out.push([r.id, sp, lv]); }
    const bad = out.filter(x => x[1] !== x[2]);
    /* zmiana w Sytuacji → zmienia się w Licznikach */
    const r = rows.find(r => sytuGrp(r) < 2 && sytuRows(d0).some(x => x.id === r.id)); let chg = null;
    if (r) { const old = S.sytu[d0][r.id] ? JSON.parse(JSON.stringify(S.sytu[d0][r.id])) : null; sytuSet(d0, r, 'pol', 'GDYNIA CISOWA'); chg = lkVal(ld, r, 'pol'); if (old) S.sytu[d0][r.id] = old; else delete S.sytu[d0][r.id]; }
    if (!had) delete S.lk[ld]; return { n: out.length, bad: bad.slice(0, 5), chg, rid: r && r.id }; }, [D0]);
  ok('Liczniki: położenie = Sytuacja (' + lk.n + ' poj.)', lk.n > 0 && !lk.bad.length, JSON.stringify(lk));
  ok('Liczniki: zmiana w Sytuacji widać w Licznikach', lk.chg === 'GDYNIA CISOWA', JSON.stringify(lk));
}, { h: 1000 });
