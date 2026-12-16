// położenie: PK+PH ↔ Sytuacja – EZT, hybryda, autobus; Chojnice: oddanie / naprawa
require('../agF/t/h.js')(async (pg, ok) => {
  await pg.evaluate(() => showView('grid'));
  const day = await pg.evaluate(() => sytuDays().filter(d => !syIsSample(d)).pop()); const m = day.slice(0, 7); const t = await pg.evaluate(() => todayIso());
  console.log('sytuacja', day, 'dziś', t);
  const free = await pg.evaluate(([d]) => { const U = fleetUsage(); const pick = re => S.fleet.filter(f => re.test(f.id) && MECH.avail(f.id, d) === 'GD').find(f => { const u = U.get(f.id) || {}; return !Object.keys(u).some(x => x >= d); }); return { ezt: (pick(/^EN57/) || {}).id, ezt2: (S.fleet.filter(f => /^EN/.test(f.id) && MECH.avail(f.id, d) === 'GD').map(f => f.id).filter(id => !Object.keys(U.get(id) || {}).some(x => x > d))[1]), bus: (S.fleet.filter(f => /^SA13/.test(f.id) && MECH.avail(f.id, d) === 'GD').map(f => f.id).filter(id => !Object.keys(U.get(id) || {}).some(x => x > d))[2]), bus2: (S.fleet.filter(f => /^SA13/.test(f.id) && MECH.avail(f.id, d) === 'GD').map(f => f.id).filter(id => !Object.keys(U.get(id) || {}).some(x => x > d))[1]), hyb: (pick(/^36WE/) || {}).id }; }, [day]);
  console.log('pojazdy bez Pracy po', day, JSON.stringify(free));
  const pkSet = async (id, kind, txt, od, doo) => {
    await pg.evaluate(m => openTab('k:' + m), m); await pg.waitForTimeout(500);
    await pg.evaluate(id => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === id); const c = sh.cols.findIndex(c => c.k === 'baza'); sh.setSel(i, c); sh.cfg.editHook(sh.rows[i], sh.cols[c], null, sh); }, id);
    await pg.waitForTimeout(300); await pg.click(`.locb[data-v="${kind}"]`); await pg.waitForTimeout(150);
    if (txt === 'odd' || txt === 'napr') await pg.click(`.locc[data-c="${txt}"]`); else if (txt) await pg.keyboard.type(txt);
    await pg.evaluate(([od, doo]) => { const i = [...document.querySelectorAll('.uiov input[type=date]')]; i[0].value = od; i[1].value = doo || ''; }, [od, doo]);
    return async shot => { if (shot) await pg.screenshot({ path: process.env.S + '/shots/' + shot }); await pg.click('.uiov button:has-text("Zapisz")'); await pg.waitForTimeout(500); };
  };
  const lbl = (id, d) => pg.evaluate(([id, d]) => MECH.availLabel[MECH.avail(id, d)] || MECH.avail(id, d), [id, d]);
  const inSy = (id, d) => pg.evaluate(([id, d]) => sytuRows(d).some(r => r.id === id), [id, d]);
  const syPol = (id, d) => pg.evaluate(([id, d]) => { const r = sytuRows(d).find(r => r.id === id); if (!r) return 'BRAK'; const a = sytuAuto(d, id); return sytuGet(d, r, 'pol') || (a && a.pol) || ''; }, [id, d]);
  const D = n => pg.evaluate(([d, n]) => addDays(d, n), [day, n]);
  const d1 = await D(1), d2 = await D(2), d5 = await D(5), d6 = await D(6), d8 = await D(8);
  // 1) PK+PH → Sytuacja: EZT Bydgoszcz od d1 do d5
  let go = await pkSet(free.ezt, 'O', 'Bydgoszcz', d1, d5); await go('ezt_pkph_dialog.png');
  ok('1 PK+PH EZT Bydgoszcz', /Bydgoszcz/.test(await lbl(free.ezt, d2)), await lbl(free.ezt, d2));
  ok('1 Sytuacja EZT pokazuje BYDGOSZCZ', /BYDGOSZCZ/.test(await syPol(free.ezt, d2)), await syPol(free.ezt, d2));
  ok('1 po zakresie Gdynia', (await lbl(free.ezt, d6)) === 'Gdynia', await lbl(free.ezt, d6));
  // 2) Sytuacja → PK+PH: drugi EZT, wpis „TORUŃ - NAPRAWA SILNIKA” w sytuacji dnia `day`
  await pg.evaluate(d => openTab('y:' + d), day); await pg.waitForTimeout(600);
  await pg.evaluate(id => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === id); const c = sh.cols.findIndex(c => c.k === 'pol'); sh.setSel(i, c); sh.wrap.focus(); }, free.ezt2);
  await pg.keyboard.type('TORUŃ - NAPRAWA SILNIKA'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: process.env.S + '/shots/ezt_sytuacja_torun.png' });
  ok('2 dzień wpisu jeszcze Gdynia', (await lbl(free.ezt2, day)) === 'Gdynia', await lbl(free.ezt2, day));
  ok('2 PK+PH od następnego dnia Toruń', /Toru/.test(await lbl(free.ezt2, d1)), await lbl(free.ezt2, d1));
  ok('2 i dalej Toruń', /Toru/.test(await lbl(free.ezt2, d8)));
  ok('2 EZT nadal w Sytuacji', await inSy(free.ezt2, d2));
  // 3) ręcznie w PK+PH Gdynia od d5 na stałe → wygrywa
  go = await pkSet(free.ezt2, 'GD', '', d5, ''); await pg.evaluate(() => { const c = document.querySelector('.uiov input[type=checkbox]'); if (c && !c.checked) c.click(); }); await go();
  ok('3 ręczna Gdynia w PK+PH wygrywa', (await lbl(free.ezt2, d6)) === 'Gdynia', await lbl(free.ezt2, d6)); ok('3 przed zmianą dalej Toruń', /Toru/.test(await lbl(free.ezt2, d2)), await lbl(free.ezt2, d2));
  // 4) zwykła stacja postoju nie zmienia lokalizacji
  await pg.evaluate(d => openTab('y:' + d), day); await pg.waitForTimeout(500);
  const ok4 = await pg.evaluate(() => [MECH.polLoc('SŁUPSK'), MECH.polLoc('GDYNIA CIS.'), MECH.polLoc('SMĘTOWO'), MECH.polLoc('MALBORK'), MECH.polLoc('BYDGOSZCZ EMILIANOWO'), MECH.polLoc('CHOJNICE'), MECH.polLoc('NAPRAWA W PRS CHOJNICE')]);
  console.log('polLoc:', JSON.stringify(ok4)); ok('4 stacje = Gdynia', ok4.slice(0, 4).every(x => x === 'GD') && ok4[5] === 'GD' && ok4[4] !== 'GD' && ok4[6] !== 'GD');
  // 5) autobus: Chojnice – oddanie → znika; naprawa → zostaje
  go = await pkSet(free.bus, 'CH', 'odd', d1, d2); await go('bus_ch_oddanie.png');
  ok('5a oddanie: znika z Sytuacji', !(await inSy(free.bus, d1)) && (await lbl(free.bus, d1)) === 'Chojnice');
  go = await pkSet(free.bus2, 'CH', 'napr', d1, d2); await go('bus_ch_naprawa.png');
  ok('5b naprawa: zostaje w Sytuacji', await inSy(free.bus2, d1), await lbl(free.bus2, d1));
  ok('5b Sytuacja pokazuje naprawę', /NAPRAWA W PRS CHOJNICE/.test(await syPol(free.bus2, d1)), await syPol(free.bus2, d1));
  ok('5b po zakresie Gdynia', (await lbl(free.bus2, await D(3))) === 'Gdynia');
  // 6) autobus do Bydgoszczy przez PK+PH → zostaje w Sytuacji z położeniem
  go = await pkSet(free.bus, 'O', 'Bydgoszcz Emilianowo', d5, d8); await go();
  ok('6 autobus Bydgoszcz w Sytuacji', await inSy(free.bus, d6) && /EMILIANOWO/.test(await syPol(free.bus, d6)), await syPol(free.bus, d6));
  // 7) hybryda
  if (free.hyb) { go = await pkSet(free.hyb, 'CH', '', d1, d2); await go(); ok('7 hybryda w Chojnicach zostaje w Sytuacji', await inSy(free.hyb, d1)); }
  const ln = await pg.evaluate(() => S.locNames); console.log('skróty:', JSON.stringify(ln)); ok('nazwy ładnie (Toruń)', Object.values(ln).includes('Toruń'));
  // Liczniki / PALIWO / Praca widzą to samo położenie
  const lk = await pg.evaluate(([id, d]) => { const r = { id, f: MECH.veh(id) }; return typeof lkSyPol === 'function' ? lkSyPol(d, r) : '?'; }, [free.ezt2, d2]); console.log('Liczniki położenie', free.ezt2, d2, lk);
  await pg.evaluate(m => openTab('k:' + m), m); await pg.waitForTimeout(600);
  await pg.evaluate(id => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === id); sh.setSel(i, 1); sh.vis && sh.vis(); }, free.ezt2); await pg.waitForTimeout(300);
  await pg.screenshot({ path: process.env.S + '/shots/ezt_pkph_kalendarz.png' });
});
