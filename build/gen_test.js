const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  // plik dodatku zbudowany z obiegu PKM 2 bieżącej Pracy, z celowymi błędami i zmianami
  const info = await pg.evaluate(async () => {
    const p = curPraca(); const ob = p.obiegi.find(o => /PKM.?2/.test(o.id)) || p.obiegi[1];
    // tabor w dniu i formatowanie na kursie, który ma zostać zachowany
    const keepRow = ob.rows[3]; setCellRaw(p, keepRow.uid, pracaDates(p)[0], '777'); (S.fmt ||= {})[gridFmtKey(p, { r: keepRow }, { k: 'nr' })] = { b: 1, fc: '#ff0000' };
    const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Dodatek nr 3');
    ws.addRow(['Dodatek nr 3 do RJ 2026/2027 – zmiany od 15.12']); ws.addRow([]);
    ws.addRow(['Nr obiegu', 'Rodz.', 'Nr poc.', 'Linia', 'Kursuje', 'Stacja pocz.', 'Odj.', 'Stacja końc.', 'Przyj.', 'km', 'Vmax', 'Seria']);
    const rows = ob.rows.filter((r, i) => i !== 5); // jeden kurs usunięty
    rows.forEach((r, i) => {
      let odj = r.odj, prz = r.prz, od = r.od, nr = r.nr, seria = r.seria;
      if (i === 1) { odj = r.odj.replace(':', '.'); } // zapis 6.30
      if (i === 2) { od = od.toLowerCase().replace('ł', 'l').replace('ń', 'n'); } // bez ogonków
      if (i === 4) { const m = +r.prz.slice(3) + 4; prz = r.prz.slice(0, 3) + String(Math.min(59, m)).padStart(2, '0'); } // zmiana godziny
      if (i === 6) seria = seria.toLowerCase().replace('+', ' + ');
      ws.addRow([i === 0 ? ob.id : '', r.rodz.toLowerCase(), ' ' + nr + ' ', r.linia, r.kurs === 'D' ? 'pn-pt' : r.kurs, od, odj, r.do, prz, '', r.vmax, seria]);
    });
    ws.addRow(['', 'ROJ', '55999', 'RE3', 'D', 'Gdynia Gl', '23:10', 'Gdańsk Wrzeszcz', '23:35', '', '120', 'EN57AP+EN57AP']); // nowy kurs + skrót stacji
    ws.addRow(['PKM 11', 'ROJ', '55001', 'RE3', 'D', 'Gdynia Główna', '0505', 'Pruszcz Gdański', '05:45', '', '120', 'EN57AP']); // nowy obieg, godzina 0505
    const buf = await wb.xlsx.writeBuffer();
    window._f = new File([buf], 'Dodatek_3.xlsx'); return { ob: ob.id, n: ob.rows.length, removed: ob.rows[5].nr, keep: keepRow.uid };
  });
  console.log('obieg', JSON.stringify(info));
  await pg.evaluate(() => showView('rozklad')); await pg.waitForTimeout(600);
  await pg.evaluate(() => genLoad([window._f])); await pg.waitForTimeout(800);
  console.log(await pg.evaluate(() => { const R = GEN.res; return JSON.stringify({ obiegi: [...R.obs.keys()], n: ['fix','warn','err'].map(k => k + '=' + R.log.filter(x => x.lv === k).length), log: R.log.filter(x => x.lv !== 'fix' || !/rodzaj|kursuje|km uzup/.test(x.txt)).map(x => x.lv + ' ' + x.ob + ' ' + x.nr + ' ' + x.txt) }, null, 1); }));
  await pg.screenshot({ path: 'shots/gen1.png', fullPage: false });
  // naniesienie dodatku
  await pg.evaluate(() => { [...document.querySelectorAll('.gmode .btn.pri')][0].click(); }); await pg.waitForTimeout(400); await pg.evaluate(() => { const b = document.querySelector('.uidlg .btn.pri'); if (b) b.click(); }); await pg.waitForTimeout(800);
  const after = await pg.evaluate(k => { const p = curPraca(); const ob = p.obiegi.find(o => o.rows.some(r => r.uid === k.keep)); const nw = p.obiegi.find(o => o.id === 'PKM 11');
    return JSON.stringify({ n: ob.rows.length, keepCell: getCell(p, k.keep, pracaDates(p)[0]), keepFmt: S.fmt[gridFmtKey(p, { r: ob.rows.find(r => r.uid === k.keep) }, { k: 'nr' })], hasRemoved: ob.rows.some(r => r.nr === k.removed), newRow: ob.rows.find(r => r.nr === '55999'), pkm11: nw && nw.rows.map(r => r.odj + ' ' + r.od) }); }, info);
  console.log('po naniesieniu', after);
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(500);
  console.log('po Ctrl+Z', await pg.evaluate(k => { const p = curPraca(); const ob = p.obiegi.find(o => o.rows.some(r => r.uid === k.keep)); return JSON.stringify({ n: ob && ob.rows.length, pkm11: !!p.obiegi.find(o => o.id === 'PKM 11') }); }, info));
  // kontrola bieżącej Pracy
  await pg.evaluate(() => { showView('rozklad'); }); await pg.waitForTimeout(400); await pg.evaluate(() => genCheckCurrent()); await pg.waitForTimeout(600);
  console.log('kontrola bieżącej:', await pg.evaluate(() => { const L = GEN.res.log; return ['fix', 'warn', 'err'].map(k => k + '=' + L.filter(x => x.lv === k).length).join(' ') + '\n  ' + L.filter(x => x.lv !== 'info').slice(0, 40).map(x => x.lv + ' ' + x.ob + ' ' + x.nr + ' ' + x.txt).join('\n  '); }));
  await pg.screenshot({ path: 'shots/gen2.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
