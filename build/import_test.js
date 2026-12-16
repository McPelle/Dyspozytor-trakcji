const { chromium } = require('playwright'); const ExcelJS = require('exceljs');
function rows(mixed) {
  const K = (d) => mixed ? d : 'H';
  return [
    ['Obowiązuje od 10.06.2027 do 30.06.2027'], [],
    ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria', 'Uwagi'],
    ['803-1', 'ROJ', '90301', K('D'), 'Gdynia Gł.', '05:10', 'Hel', '07:05', 77, 'SA136', ''],
    ['803-1', 'ROJ', '90402', K('D'), 'Hel', '07:30', 'Gdynia Gł.', '09:25', 77, 'SA136', ''],
    ['803-1', 'ROJ', '90305', K('C'), 'Gdynia Gł.', '10:10', 'Hel', '12:05', 77, 'SA136', 'nie kursuje 15.06'],
    ['803-1', 'ROJ', '90406', K('C'), 'Hel', '12:30', 'Gdynia Gł.', '14:25', 77, 'SA136', 'kursuje do 24.06'],
    ['Obieg 803-5 (kursuje 20.06-30.06)'],
    ['', 'ROJ', '90511', 'H', 'Gdynia Gł.', '08:00', 'Władysławowo', '09:10', 45, 'SA137', ''],
    ['', 'ROJ', '90512', 'H', 'Władysławowo', '09:30', 'Gdynia Gł.', '10:40', 45, 'SA137', ''],
  ];
}
async function xlsx(mixed) { const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Obiegi czerwiec'); rows(mixed).forEach(r => ws.addRow(r)); return Buffer.from(await wb.xlsx.writeBuffer()); }
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
 // PDF z tej samej tabeli
 const pp = await ctx.newPage(); await pp.setContent('<html><body style="font:11px Arial"><h3>Obowiązuje od 10.06.2027 do 30.06.2027</h3><table style="border-collapse:collapse" cellpadding="10">' + rows(false).slice(2).map(r => '<tr>' + (r.length === 1 ? `<td colspan="11"><b>${r[0]}</b></td>` : r.map(c => `<td style="border:1px solid #999">${c}</td>`).join('')) + '</tr>').join('') + '</table></body></html>');
 const pdf = await pp.pdf({ format: 'A4', landscape: true }); await pp.close();
 const run = async (label, name, buf) => {
  const cx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await cx.newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
  const res = await pg.evaluate(async ([name, b64]) => {
   const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await genLoad([new File([bin], name)]);
   const R = GEN.res; const n0 = S.prace.length;
   const info = { obiegi: [...R.obs.keys()].join(','), kursy: [...R.obs.values()].reduce((a, L) => a + L.length, 0), meta: JSON.stringify(R.meta || null), bledy: R.log.filter(x => x.lv === 'err').map(x => x.txt).slice(0, 3),
     okresy: [...R.obs.values()].flat().filter(r => r.vf || r.vt || r.nx).map(r => r.nr + ':' + validTxt(r)).join(' | ') };
   genApply({ mode: 'new', cal: 'AUTO', from: (R.meta || {}).from || '2027-06-10', to: (R.meta || {}).to || '2027-06-30', name: '' });
   const nowe = S.prace.slice(n0).length ? S.prace.filter(p => /CZERWIEC 2027/.test(p.name)) : [];
   info.zakladki = nowe.map(p => `${p.name} [${p.cal}] ${p.from}..${p.to} obiegi=${p.obiegi.map(o => o.id + ':' + o.rows.length).join('/')}`).join(' ; ');
   const p = nowe.find(p => p.obiegi.some(o => o.id === '803-5'));
   if (p) { openTab('p:' + p.id); const o5 = p.obiegi.find(o => o.id === '803-5'); info.x803_5 = ['2027-06-19', '2027-06-20'].map(d => d + '=' + (runsOn(o5.rows[0], d) ? 'jedzie' : 'X')).join(' ');
     const r6 = p.obiegi.flatMap(o => o.rows).find(r => r.nr === '90406'); if (r6) info.x90406 = ['2027-06-24', '2027-06-25'].map(d => d + '=' + (runsOn(r6, d) ? 'jedzie' : 'X')).join(' ');
     const r5 = p.obiegi.flatMap(o => o.rows).find(r => r.nr === '90305'); if (r5) info.x90305 = '2027-06-15=' + (runsOn(r5, '2027-06-15') ? 'jedzie' : 'X');
     info.sluzby = p.obiegi.flatMap(o => o.rows).every(r => !r.sl && !r.m1); }
   return info; }, [name, buf.toString('base64')]);
  console.log(label, JSON.stringify(res)); console.log(label, 'errors', JSON.stringify(errs)); await pg.close(); };
 await run('H', 'czerwiec_codziennie.xlsx', await xlsx(false));
 await run('DC', 'czerwiec_D_C.xlsx', await xlsx(true));
 await run('PDF', 'czerwiec.pdf', pdf);
 await b.close(); })();
