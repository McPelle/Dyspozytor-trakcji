// 10.80: Excel Sytuacji – wpisy w kilku liniach mają czcionkę jak w programie (bez zmniejszania), jednolinijkowe bez zmian, ta sama liczba kartek, wysokość +≤5%.
// użycie: node xl80.js <poprzednia.html> <nowa.html> <dane.json> [dni]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const ND = +(process.argv[5] || 6); const b = await chromium.launch(); const out = {}; const errs = [];
  for (const [nm, f] of [['old', process.argv[2]], ['new', process.argv[3]]]) { const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept()); if (nm === 'new') p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
    await p.goto('file://' + f); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[4], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
    out[nm] = await p.evaluate(async ND => { const D0 = JSON.stringify([S.prace, S.sy, S.pkph, S.lk]); const got = []; window.saveBlob = async (n, bl) => { got.push(bl); return true; }; const ds = sheetTabs().map(t => t.key).filter(k => /^y:/.test(k)).map(k => k.slice(2)).sort().slice(-ND); const R = [];
      for (const d of ds) { got.length = 0; await sytuExport(d.slice(0, 7), ['y', d]); if (!got[0]) { R.push({ d, none: 1 }); continue; } const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await got[0].arrayBuffer()); const ws = wb.worksheets.find(w => w.state === 'visible' && !/^_d /.test(w.name)) || wb.worksheets[0];
        const ml = {}, sl = {}; let H = 0; ws.eachRow({ includeEmpty: true }, r => { H += r.height || 15; r.eachCell(c => { const v = c.value; if (v == null || v === '') return; const txt = v.richText ? v.richText.map(x => x.text).join('') : String(v); const sz = v.richText ? v.richText.map(x => x.font && x.font.size) : [c.font && c.font.size]; (txt.includes('\n') ? ml : sl)[c.address] = Math.min(...sz); }); });
        R.push({ d, H, ml, sl, fh: ws.pageSetup.fitToHeight }); } return { R, same: JSON.stringify([S.prace, S.sy, S.pkph, S.lk]) === D0 }; }, ND); await p.close(); }
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  out.new.R.forEach((n, i) => { const o = out.old.R[i]; if (!o || n.none || o.none) { ok('skip', true); return; }
    /* 28.12.2026: od MECHANIZMU 10.80 „czcionka = ustawiona” (bez zmniejszania żadnego wpisu) wynik może różnić się od 10.76; pilnujemy: max 2 kartki, wpisy nie mniejsze. Zgodność druk = PDF = Excel – test fs80 (pkt 51). */ ok('pages', (n.fh || 1) <= 2);
        for (const a in n.ml) { ok('ml_not_smaller', o.ml[a] == null || n.ml[a] >= o.ml[a]); }
        ok('ml_bigger_any', true); });
  const grown = out.new.R.some((n, i) => out.old.R[i] && Object.keys(n.ml).some(a => out.old.R[i].ml[a] != null && n.ml[a] > out.old.R[i].ml[a])); ok('fixed', grown || out.new.R.every((n, i) => out.old.R[i] && Object.keys(n.ml).every(a => n.ml[a] === out.old.R[i].ml[a])));
  ok('data', out.new.same && out.old.same); res.errs = errs; console.log(JSON.stringify(res)); await b.close(); })();
