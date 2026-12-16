// formatowanie warunkowe w eksporcie do Excela (pełna wersja – z biblioteką Excel)
const { chromium } = require('playwright'); const ExcelJS = require('exceljs'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const F = process.env.FX || 'Dyspozytor_Trakcji_PRS_Gdynia.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase|forumkolejowe/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1500);
  const info = await pg.evaluate(() => { const p = curPraca(); const ob = p.obiegi.find(o => o.id === '803-31'); const rows = depotOrder(ob.rows).rows; const d = pracaDates(p).find(d => runsOn(rows[0], d));
    applyChanges(rows.map((r, i) => ({ u: r.uid, f: 'd:' + d, v: i < 3 ? '1250+1266' : '' })), 'cf');
    S.settings.cf = [{ on: true, sc: 'd', op: 'zaw', v: '1250', bg: '#ffeb3b', fc: '#112233', b: true }]; save(true);
    window.saveBlob = async (name, blob) => { window._xl = Array.from(new Uint8Array(await blob.arrayBuffer())); return true; };
    return { d, nr: rows.map(r => r.nr), name: p.name }; });
  await pg.evaluate(() => exportExcel()); await pg.waitForFunction(() => window._xl, null, { timeout: 60000 });
  const bytes = await pg.evaluate(() => window._xl); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(Buffer.from(bytes));
  const ws = wb.worksheets[0]; let hit = 0, plain = 0;
  const dcol = (() => { for (let c = 14; c <= ws.columnCount; c++) if (+ws.getCell(3, c).value === +info.d.slice(8)) return c; })();
  ws.eachRow((row, rn) => { if (rn < 4) return; const v = String(row.getCell(dcol).value || ''); const f = row.getCell(dcol).fill; const yel = f && f.fgColor && f.fgColor.argb === 'FFFFEB3B';
    if (/1250/.test(v) && !/:/.test(v)) { if (yel && row.getCell(dcol).font.color.argb === 'FF112233' && row.getCell(dcol).font.bold) hit++; } else if (yel) plain++; });
  console.log('excel cf', hit, 'obce', plain);
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
