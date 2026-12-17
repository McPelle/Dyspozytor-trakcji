// PK+PH: wpis CH / GD w dniach → pojazd znika / wraca w Sytuacji D/D+1; różne dni i miesiące (grudzień, styczeń, luty); usunięcie wiersza
const { chromium } = require('playwright'); const S = process.env.S, html = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  p.on('pageerror', e => console.log('BŁĄD JS', e.message));
  await require('./ukLoad.js')(p, html, S + '/ukopia/k17.json'); let bad = 0;
  const has = (D, id) => p.evaluate(([D, id]) => { const rowsHas = sytuRows(D).some(r => r.id === id); if (S.sytu[D]) { openTab('y:' + D); const sh = VR._sytuSheet.rows.some(r => r.id === id); if (sh !== rowsHas) return 'NIEZGODNE ' + sh + '/' + rowsHas; } return rowsHas; }, [D, id]);
  const type = async (id, date, v) => { const ok = await p.evaluate(([id, date]) => { openTab('k:' + date.slice(0, 7)); const s = VR._pkSheet; const r = s.rows.findIndex(x => x.id === id), c = s.cols.findIndex(x => x.date === date); if (r < 0 || c < 0) return false; s.setSel(r, c); s.wrap.focus(); return true; }, [id, date]); if (!ok) return false; await p.keyboard.type(v); await p.keyboard.press('Enter'); await p.waitForTimeout(300); return true; };
  const add = d => p.evaluate(d => addDays(d, 1), d);
  for (const [D, id] of [['2026-12-17', 'SA133-029'], ['2026-12-21', 'SA136-015'], ['2026-12-31', 'SA138-002'], ['2027-01-05', 'SA133-030'], ['2027-02-10', 'SA135-001'], ['2027-02-28', 'SA133-029']]) {
    const D1 = await add(D); const t0 = await has(D, id);
    if (t0 !== true) { console.log('INFO ' + D + ' ' + id + ': na starcie ' + t0); }
    if (!(await type(id, D, 'CH')) || !(await type(id, D1, 'CH'))) { console.log('INFO brak kolumny PK+PH ' + D + '/' + D1 + ' (miesiąc nie założony)'); continue; }
    const a = await has(D, id); const okA = a === false; if (!okA) bad++; console.log((okA ? 'OK ' : 'FAIL ') + `${id} CH w ${D} i ${D1} → w Sytuacji ${D}: ${a} (ma być false)`);
    await type(id, D, 'GD'); const m = await has(D, id); const okM = m === true; if (!okM) bad++; console.log((okM ? 'OK ' : 'FAIL ') + `${id} GD tylko w ${D} → w Sytuacji: ${m} (ma być true – w Gdyni w dniu D)`);
    await type(id, D1, 'GD'); const g = await has(D, id); const okG = g === true; if (!okG) bad++; console.log((okG ? 'OK ' : 'FAIL ') + `${id} GD w obu → w Sytuacji: ${g} (ma być true)`);
  }
  // usunięcie wiersza w Sytuacji (Ctrl+Del jak użytkownik), potem PK+PH CH→GD → wraca
  const D = '2026-12-17', id = 'SA133-030';
  await p.evaluate(([D, id]) => { openTab('y:' + D); const s = VR._sytuSheet; const r = s.rows.findIndex(x => x.id === id); s.setSel(r, 1); s.wrap.focus(); }, [D, id]);
  await p.keyboard.press('Control+Delete'); await p.waitForTimeout(500);
  const conf = await p.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.getClientRects().length); const bt = bs.reverse().find(x => /^(OK|Tak|Usuń)$/i.test(x.textContent.trim())); if (bt) { bt.click(); return bt.textContent.trim(); } return bs.slice(0, 8).map(x => x.textContent.trim()).join('|'); }); await p.waitForTimeout(600);
  const later = []; for (const d of ['2026-12-17', '2026-12-18']) later.push(await has(d, id));
  const del = await has(D, id); const okD = del === false; if (!okD) bad++; console.log((okD ? 'OK ' : 'FAIL ') + `usunięty ${id} w Sytuacji (Ctrl+Del ${conf}) → jest: ${del}`); await p.reload(); await p.waitForTimeout(2500); const del2 = await has(D, id); if (del2 !== false) bad++; console.log((del2 === false ? 'OK ' : 'FAIL ') + `po odświeżeniu programu dalej usunięty: ${del2 === false}`);
  await type(id, D, 'CH'); await type(id, await add(D), 'CH'); await type(id, D, 'GD'); await type(id, await add(D), 'GD');
  const back = await has(D, id); const okB = back === true; if (!okB) bad++; console.log((okB ? 'OK ' : 'FAIL ') + `potem PK+PH CH→GD → ${id} wrócił: ${back}`);
  console.log(bad ? 'WYNIK FAIL ' + bad : 'WYNIK OK'); await b.close();
})();
