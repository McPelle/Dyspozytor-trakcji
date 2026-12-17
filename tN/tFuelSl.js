// PALIWO: wpisany maszynista → JEGO służba z Pracy (dzień, godzina), kolor jak w Pracy; ręczna służba; nazwiska zmyślone; plik HTML z argumentu
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1920, height: 1000 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500); let bad = 0;
  const D = '2026-12-17';
  const prep = await pg.evaluate(D => { const p = S.prace.find(p => pracaDates(p).includes(D) && /\(D\)/.test(p.name)) || S.prace.find(p => pracaDates(p).includes(D)); S.cur = p.id; const o = {};
    const rows = []; for (const ob of p.obiegi) for (const r of ob.rows) if (runsOn(r, D) && r.sl && r.odj && tmin(r.odj) > 300 && tmin(r.odj) < 1300) rows.push({ ob, r });
    const two = rows.find(x => /^\d+ \/ \d+$/.test(x.r.sl)); two.r.m1 = 'TESTOWY / ZMYSLONY'; o.A = { who: 'Zmyslony', time: two.r.odj, want: two.r.sl.split(' / ')[1] }; o.A0 = { who: 'Testowy', time: two.r.odj, want: two.r.sl.split(' / ')[0] };
    const pl = rows.find(x => /^\d+$/.test(x.r.sl) && x !== two); pl.r.m1 = 'ŁĄCKI'; o.C = { who: 'Łącki', time: pl.r.odj, want: pl.r.sl };
    const mx = rows.find(x => /^\d+$/.test(x.r.sl) && x.r.sl !== '53' && x !== pl && x !== two); mx.r.m1 = '53-NOWAKOWSKI'; mx.r.mx = 1; o.B = { who: 'Nowakowski', time: mx.r.odj, want: '53' };
    // pojazd zaplanowany w innej służbie niż maszynista
    const oth = rows.find(x => /^\d+$/.test(x.r.sl) && x.r.sl !== pl.r.sl && x !== mx && x !== two && Math.abs(tmin(x.r.odj) - tmin(pl.r.odj)) < 120) || rows.find(x => /^\d+$/.test(x.r.sl) && x.r.sl !== pl.r.sl && x !== mx && x !== two);
    const veh = S.fleet.map(f => f.id).find(id => isFuelVeh(id)); setCellRaw(p, oth.r.uid, D, veh); MECH.invalidate(); o.oth = [oth.r.sl, oth.r.odj, veh, (fuelCrew0({ date: D, time: pl.r.odj, veh, masz: '' }) || {}).sl];
    o.Dd = { who: 'Łącki', time: pl.r.odj, veh, want: pl.r.sl }; MECH.invalidate(); save(); return o; }, D);
  console.log('przygotowanie', JSON.stringify(prep));
  await pg.evaluate(() => openTab(sheetTabs().find(t => t.kind === 'paliwo' && t.key.includes('2026-12')).key)); await pg.waitForTimeout(800);
  const typeCell = async v => { if (v) { if (/^[\x20-\x7e]$/.test(v[0])) await pg.keyboard.press(v[0]); else await pg.evaluate(k => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })), v[0]); await pg.waitForTimeout(60); await pg.keyboard.type(v.slice(1)); } await pg.waitForTimeout(120); await pg.keyboard.press('Tab'); await pg.waitForTimeout(120); };
  const add = async c => { await pg.keyboard.press('Control+End'); await pg.keyboard.press('Home'); await pg.waitForTimeout(200); await typeCell('17'); await typeCell(c.time); await typeCell('Gdynia'); await typeCell(c.veh || ''); await typeCell(''); await typeCell(c.who); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); };
  const lastSl = () => pg.evaluate(() => { const f = S.fuel.slice(-1)[0]; const f0 = S.fuel.slice(-1)[0]; const tr = [...document.querySelectorAll('#sheethost tr')].filter(t => t.querySelector('td.fsl') && t.querySelector('td.ftime') && t.querySelector('td.ftime').innerText.trim() === f0.time && t.innerText.toUpperCase().includes(f0.masz) && (!f0.veh || t.innerText.toUpperCase().includes(f0.veh))); const td = tr[tr.length - 1].querySelector('td.fsl'); const sp = td.querySelector('.nm'); return { t: td.innerText.trim(), col: sp ? getComputedStyle(sp).color : '', exp: sp ? (() => { const d = document.createElement('i'); d.style.color = slColor(td.innerText.trim().split('/')[0].trim()); document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })() : '', f: { masz: f.masz, veh: f.veh, time: f.time } }; });
  for (const k of ['A', 'A0', 'B', 'C', 'Dd']) { const c = prep[k]; await add(c); const r = await lastSl(); const ok = r.t === c.want && r.col && r.col === r.exp; if (!ok) bad++; console.log(k, c.who, c.veh || '', '→', JSON.stringify(r), 'oczekiwane', c.want, ok ? 'OK' : 'ZLE'); }
  // ręcznie wpisana służba 62 → 62 w kolorze 62; Delete → znów z Pracy
  const cellH = async () => (await pg.evaluateHandle(() => { const f0 = S.fuel.slice(-1)[0]; const tr = [...document.querySelectorAll('#sheethost tr')].filter(t => t.querySelector('td.fsl') && t.querySelector('td.ftime') && t.querySelector('td.ftime').innerText.trim() === f0.time && t.innerText.toUpperCase().includes(f0.veh)); return tr[tr.length - 1].querySelector('td.fsl'); })).asElement();
  await (await cellH()).click(); await pg.waitForTimeout(200); await pg.keyboard.type('62'); console.log('edytor:', await pg.evaluate(() => { const e = document.querySelector('#sheethost .editor'); const sh = SimpleSheet.active; return (e ? e.value : 'brak') + ' sel=' + JSON.stringify(sh && sh.sel) + ' col=' + (sh && sh.cols[sh.sel.c].k); })); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  console.log('zapis sl:', await pg.evaluate(() => JSON.stringify(S.fuel.map(f => [f.masz, f.sl || '']))));
  let r = await lastSl(); let ok = r.t === '62' && r.col && r.col === r.exp; if (!ok) bad++; console.log('ręcznie 62 →', JSON.stringify(r), ok ? 'OK' : 'ZLE');
  await (await cellH()).click(); await pg.waitForTimeout(200); await pg.keyboard.press('Delete'); await pg.waitForTimeout(400);
  r = await lastSl(); ok = r.t === prep.Dd.want; if (!ok) bad++; console.log('Delete →', r.t, ok ? 'OK' : 'ZLE');
  console.log('błędy JS:', errs.join(' ; ') || 'brak'); console.log(bad ? 'WYNIK: ZLE ' + bad : 'WYNIK: OK'); await b.close();
})();
