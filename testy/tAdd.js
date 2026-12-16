// nowy pojazd: dodany w Sytuacji albo w PK+PH → jest wszędzie, na właściwym miejscu
require('../agF/t/h.js')(async (pg, ok) => {
  await pg.evaluate(() => showView('grid'));
  const day = await pg.evaluate(() => sytuDays().filter(d => !syIsSample(d)).pop()); const m = day.slice(0, 7);
  const ans = async v => { await pg.waitForTimeout(400); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); for (let i = 0; i < 3; i++) { const d = await pg.evaluate(() => { const x = document.querySelector('.uiov'); return x ? x.innerText.slice(0, 200) : ''; }); if (!d) break; console.log('  okno:', d.replace(/\n/g, ' | ')); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); } };
  // A) w Sytuacji
  await pg.evaluate(d => openTab('y:' + d), day); await pg.waitForTimeout(600);
  await pg.click('[data-act="sy-addrow"]'); await ans('EN57-1990');
  // B) w PK+PH przyciskiem
  for (const v of ['SA134-099', '36WEhb-010', 'EN71-011', 'SA133-012']) { await pg.evaluate(m => openTab('k:' + m), m); await pg.waitForTimeout(500); await pg.click('[data-act="pk-addveh"]'); await ans(v); }
  const r = await pg.evaluate(([d, m]) => { const near = (L, id) => { const i = L.indexOf(id); return i < 0 ? 'BRAK' : L.slice(Math.max(0, i - 2), i + 3).join(' '); };
    const T = todayIso(); const sy = sytuRows(T).filter(r => !r.lbl && !r.hala).map(r => r.id); const pk = pkRows().filter(r => !r.lbl).map(r => r.id); const lk = (typeof lkRows === 'function' ? lkRows(T) : []).filter(r => !r.lbl).map(r => r.id); const fl = S.fleet.map(f => f.id);
    const out = {}; for (const id of ['EN57-1990', 'SA134-099', '36WEhb-010', 'EN71-011', 'SA133-012']) out[id] = { sy: near(sy, id), pk: near(pk, id), lk: near(lk, id), tabor: near(fl, id), fuel: isFuelVeh(id) };
    return out; }, [day, m]);
  console.log(JSON.stringify(r, null, 1));
  ok('EN57-1990 po EN57-1482 w Sytuacji', /EN57-1482 EN57-1990 EN57AP-1603/.test(r['EN57-1990'].sy), r['EN57-1990'].sy);
  ok('EN57-1990 po EN57-1482 w PK+PH', /EN57-1482 EN57-1990 EN57AP-1603/.test(r['EN57-1990'].pk), r['EN57-1990'].pk);
  ok('SA133-012 między 005 i 025 (PK+PH)', /SA133-005 SA133-012 SA133-025/.test(r['SA133-012'].pk), r['SA133-012'].pk);
  ok('SA133-012 między 005 i 025 (Sytuacja)', /SA133-005 SA133-012 SA133-025/.test(r['SA133-012'].sy), r['SA133-012'].sy);
  for (const id of Object.keys(r)) ok(id + ' wszędzie', !Object.entries(r[id]).some(([k, v]) => k !== 'fuel' && v === 'BRAK'), JSON.stringify(r[id]));
  ok('hybryda i SA w Paliwie', r['SA134-099'].fuel && r['36WEhb-010'].fuel && !r['EN57-1990'].fuel);
  await pg.evaluate(d => openTab('y:' + d), day); await pg.waitForTimeout(600);
  await pg.evaluate(() => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === 'EN57-1990'); sh.setSel(i, 1); sh.vis && sh.vis(); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: process.env.S + '/shots/add_sytuacja.png' });
  await pg.evaluate(m => openTab('k:' + m), m); await pg.waitForTimeout(600);
  await pg.evaluate(() => { const sh = SimpleSheet.active; const i = sh.rows.findIndex(r => r.id === 'EN57-1990'); sh.setSel(i, 0); sh.vis && sh.vis(); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: process.env.S + '/shots/add_pkph.png' });
});
