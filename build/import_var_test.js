const { chromium } = require('playwright'); const ExcelJS = require('exceljs');
const T = (h, m) => (h * 60 + m) / 1440; // czas jako liczba Excela
const base = [ // obieg, rodz, nr, kurs, od, odj, do, prz, km, seria
  ['803-7', 'PWJ', '556901', 'H', 'Gdynia Postojowa', '04:40', 'Gdynia Główna', '04:46', 2, 'SA136'],
  ['803-7', 'ROJ', '90701', 'H', 'Gdynia Główna', '05:00', 'Hel', '06:55', 77, 'SA136'],
  ['803-7', 'ROJ', '90702', 'H', 'Hel', '07:20', 'Gdynia Główna', '09:15', 77, 'SA136'],
  ['803-7', 'PWJ', '556902', 'H', 'Gdynia Główna', '09:25', 'Gdynia Postojowa', '09:31', 2, 'SA136'],
  ['803-8', 'ROJ', '90801', 'H', 'Gdynia Główna', '06:10', 'Władysławowo', '07:20', 45, 'SA137'],
  ['803-8', 'ROJ', '90802', 'H', 'Władysławowo', '07:40', 'Gdynia Główna', '08:50', 45, 'SA137'],
  ['803-8', 'ROJ', '90803', 'H', 'Gdynia Główna', '23:30', 'Reda', '23:50', 12, 'SA137'],
  ['803-8', 'PWJ', '556903', 'H', 'Reda', '00:05', 'Gdynia Postojowa', '00:25', 12, 'SA137'],
];
const hm = t => { const [h, m] = t.split(':').map(Number); return T(h, m); };
const V = {
  // 1. standard
  std: { hdr: ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria'], rows: base },
  // 2. inne nazwy nagłówków + godziny jako liczby Excela
  names: { hdr: ['Nr obiegu', 'Kat. poc.', 'Numer pociągu', 'Termin kursowania', 'Stacja początkowa', 'Godz. odjazdu', 'Stacja końcowa', 'Godz. przyjazdu', 'Długość [km]', 'Typ taboru'], rows: base.map(r => [r[0], r[1], r[2], r[3], r[4], hm(r[5]), r[6], hm(r[7]), r[8], r[9]]) },
  // 3. relacja w jednej kolumnie „A – B”
  rel: { hdr: ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Relacja', 'Odj.', 'Przyj.', 'km', 'Seria'], rows: base.map(r => [r[0], r[1], r[2], r[3], r[4] + ' – ' + r[6], r[5], r[7], r[8], r[9]]) },
  // 4. obieg tylko w pierwszym wierszu (scalona komórka)
  merged: { hdr: ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria'], rows: base.map((r, i) => [i === 0 || base[i - 1][0] !== r[0] ? r[0] : '', ...r.slice(1)]) },
  // 5. nagłówki obiegów jako osobne wiersze, bez kolumny obiegu, + wiersz „Razem”
  hdrrows: { hdr: ['Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria'], rows: (() => { const o = []; let cur = ''; for (const r of base) { if (r[0] !== cur) { if (cur) o.push(['Razem', '', '', '', '', '', '', 136, '']); o.push(['Obieg ' + r[0]]); cur = r[0]; } o.push(r.slice(1)); } return o; })() },
  // 6. nr pociągu ze spacjami i gwiazdką, godzina „24:10” itp.
  dirty: { hdr: ['Obieg', 'Rodzaj', 'Nr poc.', 'Kursuje', 'Od', 'Odj.', 'Do', 'Przyj.', 'km', 'Seria'], rows: base.map(r => [r[0], r[1].toLowerCase(), r[2].replace(/(\d{3})$/, ' $1') + (r[2] === '90702' ? '*' : ''), r[3], r[4].replace('Główna', 'Gł.'), r[5].replace(':', '.'), r[6].replace('Główna', 'Gł.'), r[7], String(r[8]).replace('.', ','), r[9]]) },
};
async function xlsx(v, perSheet) { const wb = new ExcelJS.Workbook();
  if (perSheet) { const obs = [...new Set(v.rows.map(r => r[0]))]; for (const ob of obs) { const ws = wb.addWorksheet('Obieg ' + ob); ws.addRow(['Plan obiegu ' + ob]); ws.addRow(v.hdr.slice(1)); v.rows.filter(r => r[0] === ob).forEach(r => ws.addRow(r.slice(1))); } }
  else { const ws = wb.addWorksheet('Obiegi'); ws.addRow(['PLAN OBIEGÓW – obowiązuje od 14.06.2027 do 31.08.2027']); ws.addRow([]); ws.addRow(v.hdr); v.rows.forEach(r => ws.addRow(r)); }
  return Buffer.from(await wb.xlsx.writeBuffer()); }
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
 const files = []; for (const [k, v] of Object.entries(V)) files.push([k, k + '.xlsx', await xlsx(v)]);
 files.push(['perSheet', 'arkusze.xlsx', await xlsx(V.std, true)]);
 // PDF wielostronicowy: nagłówek na każdej stronie
 const pp = await ctx.newPage(); const tbl = rows => '<table style="border-collapse:collapse;margin-bottom:10px" cellpadding="7">' + '<tr>' + V.std.hdr.map(x => `<th style="border:1px solid #999">${x}</th>`).join('') + '</tr>' + rows.map(r => '<tr>' + r.map(c => `<td style="border:1px solid #999">${c}</td>`).join('') + '</tr>').join('') + '</table>';
 await pp.setContent('<html><body style="font:10px Arial"><h3>PLAN OBIEGÓW – obowiązuje od 14.06.2027 do 31.08.2027</h3>' + tbl(base.slice(0, 4)) + '<div style="page-break-after:always"></div>' + tbl(base.slice(4)) + '</body></html>');
 files.push(['pdf2', 'plan.pdf', await pp.pdf({ format: 'A4', landscape: true })]); await pp.close();
 for (const [k, name, buf] of files) {
  const pg = await ctx.newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1200);
  const r = await pg.evaluate(async ([name, b64]) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await genLoad([new File([bin], name)]); const R = GEN.res;
    const L = [...R.obs.entries()].map(([id, rows]) => id + ':' + rows.map(r => `${r.rodz}/${r.nr}/${r.od}>${r.do}/${r.odj}-${r.prz}/${r.km}/${r.seria}`).join(',')).join(' | ');
    return { L, meta: R.meta ? R.meta.from + '..' + R.meta.to : '', err: R.log.filter(x => x.lv === 'err').map(x => x.txt).slice(0, 2) }; }, [name, buf.toString('base64')]);
  const expL = ['803-7', '803-8'].map((o, i) => o + ':' + base.filter(x => x[0] === o).map(r => `${r[1]}/${r[2]}/${r[4]}>${r[6]}/${r[5]}-${r[7]}/${r[8]}/${r[9]}`).join(',')).join(' | ');
  const got = r.L.replace(/Gdynia Gł\./g, 'Gdynia Główna');
  console.log('WARIANT ' + k + ': zgodny=' + (got === expL) + ' błędy=' + r.err.length + (errs.length ? ' ERR ' + errs[0] : '')); if (got !== expL) console.log('  dostałem: ' + r.L); await pg.close(); }
 const exp = base.map(r => `${r[1]}/${r[2]}/${r[4]}>${r[6]}/${r[5]}-${r[7]}/${r[8]}/${r[9]}`);
 console.log('OCZEKIWANE 803-7:' + exp.slice(0, 4).join(','));
 console.log('OCZEKIWANE 803-8:' + exp.slice(4).join(','));
 await b.close(); })();
