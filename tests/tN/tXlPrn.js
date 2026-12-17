/* Łatka 10.7 – Excel: obszar wydruku = obraz kartki (jak PDF), dane nadal importują się 1:1 */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const k = sheetTabs().filter(t => t.key[0] === 'y').at(-1).key; const d = k.slice(2); const m = d.slice(0, 7);
    let blob = null; window.saveBlob = async (n, bl) => { blob = bl; return true; };
    const t0 = performance.now(); await sytuExport(m, ['y', d]); const ms1 = performance.now() - t0; const buf1 = await blob.arrayBuffer();
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf1); const ws = wb.worksheets[0]; const first = ws.name; const dataOk = wb.worksheets.some(w => /^SYTUACJA/.test(w.name));
    const pa = ws.pageSetup.printArea; const imgs = ws.getImages().length; const scale = ws.pageSetup.scale; const fit = ws.pageSetup.fitToPage; const foot = String((ws.headerFooter || {}).oddFooter || '') + String((wb.worksheets.find(w => /^SYTUACJA/.test(w.name)).headerFooter || {}).oddFooter || ''); let txt = 0; ws.eachRow(r => r.eachCell(c => { if (c.value) txt++; }));
    const P = await sytuParse(buf1); const D = (P.sy || {})[d] || {}; const src = S.sytu[d] || {};
    const ids = Object.keys(src).filter(id => !id.startsWith('_') && src[id] && src[id].uw); const same = ids.filter(id => D[id] && String(D[id].uw || '').trim() === String(src[id].uw).trim()).length;
    const t1 = performance.now(); await sytuExport(m); const ms2 = performance.now() - t1; const sz = blob.size;
    return { first, dataOk, foot, txt, pa, imgs, scale, fit, n: ids.length, same, ms1: Math.round(ms1), ms2: Math.round(ms2), mb: +(sz / 1e6).toFixed(1), keys: Object.keys(P) }; });
  ok('Excel: 1. arkusz DRUK = tylko kartka A4 (skala 100%, bez danych, bez dopisku)', r.first === 'DRUK' && r.dataOk && r.txt === 0 && !r.foot && /^\$?[A-Z]+\$?\d+:\$?[A-Z]+\$?\d+$/.test(r.pa) && r.imgs >= 1 && r.scale === 100, JSON.stringify(r));
  ok('Excel: dane wracają 1:1 przy imporcie (uwagi)', r.n > 0 && r.same === r.n, JSON.stringify(r));
  ok('Excel: cały miesiąc – rozsądny czas i rozmiar', r.ms2 < 120000 && r.mb < 60, JSON.stringify(r));
});
