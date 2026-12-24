// 10.71: „＋ Nowy dzień” = kopia 1:1 dnia otwartego (0 różnic w tym, co widać); po zmianie w Pracy (inny podpis Pracy) pociąg/położenie z Pracy wchodzą jak dawniej. node nd71.js <html> <dane.json>  (OD=ostatni dzień źródłowy)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(async (OD) => { const days = sytuDays().filter(d => d <= OD); const last = days[days.length - 1]; for (const d of Object.keys(S.sytu)) if (/^\d{4}-/.test(d) && d > last) delete S.sytu[d]; openTab('y:' + last); await new Promise(r => setTimeout(r, 800)); sytuNew(); await new Promise(r => setTimeout(r, 800)); const nd = sytuDays().slice(-1)[0];
    const sh = XA.sh(); const diff = {}; const ex = [];
    for (const row of sh.rows) { if (row.lbl || row.hala) continue; for (const c of sh.cols) { const a = String((sh.cfg.cell(row, c) || {}).text ?? ''); } }
    // porównanie widocznego tekstu dnia poprzedniego i nowego
    const txt = day => { openTab('y:' + day); const s = XA.sh(); const o = {}; for (const row of s.rows) { if (row.lbl) continue; for (const c of s.cols) { const x = s.cfg.cell(row, c) || {}; o[(row.id || row.hala + '-' + row.n) + '|' + c.k] = [String(x.text ?? x.html ?? ''), x.cls || '']; } } return o; };
    const A = txt(last), B = txt(nd);
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k] || ['', ''], bb = B[k] || ['', '']; if (a[0] !== bb[0]) { const col = k.split('|')[1]; diff[col] = (diff[col] || 0) + 1; if (ex.length < 12) ex.push([k.split('|')[0].replace(/[A-Z]+/, 'S'), col, a[0].slice(0, 30), bb[0].slice(0, 30), bb[1]]); } }
    /* zmiana w Pracy po skopiowaniu (inny podpis Pracy) → Praca wchodzi jak dawniej */ const D2 = S.sytu[nd]; let pinned = 0; for (const [id, o] of Object.entries(D2)) if (o && o._pin) { pinned++; for (const k in o._pin) o._pin[k] = 'ZMIANA-W-PRACY'; } const P = {}; const C = txt(nd); let back = 0; for (const k of Object.keys(C)) { const col = k.split('|')[1]; if ((col === 'pol' || col === 'pr') && C[k][0] !== B[k][0]) back++; }
    return { last, nd, diff, ex, pinned, poZmianiePracy: back }; }, process.env.OD || '2026-12-22');
  console.log(JSON.stringify(r)); await b.close(); })();
