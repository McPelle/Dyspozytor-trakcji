const { chromium } = require('playwright'); const ExcelJS = require('exceljs');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => errs.push('C ' + m.text()));
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Obiegi czerwiec');
  [['Obowiązuje od 10.06.2027 do 30.06.2027'], [], ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria', 'Uwagi'], ['803-1', 'ROJ', '90301', 'H', 'Gdynia Gł.', '05:10', 'Hel', '07:05', 77, 'SA136', '']].forEach(r => ws.addRow(r));
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await genLoad([new File([bin], 'a.xlsx')]); const n0 = S.prace.length;
    try { genApply({ mode: 'new', cal: 'AUTO', from: '2027-06-10', to: '2027-06-30', name: '' }); } catch (e) { return 'ERR ' + e.stack; }
    return [n0, S.prace.length, S.prace.map(p => p.name).join(' | ')]; }, buf.toString('base64'));
  console.log(JSON.stringify(r)); console.log(errs.slice(0, 5).join('\n')); await b.close(); })();
