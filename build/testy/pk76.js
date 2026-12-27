// 10.76: PK+PH miniony dzień (pojazd w Gdyni) ZAWSZE zielony mimo każdego ręcznego koloru; dzień przyszły i pojazd poza Gdynią – kolor ręczny zostaje. Na końcu: Uwagi bez „UTK”
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 100); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const r = await p.evaluate(async (N) => { const key = sheetTabs().find(t => /^k:2026-12$/.test(t.key)); openTab(key.key); await new Promise(z => setTimeout(z, 800));
    const sh = SimpleSheet.active; const res = { ok: 0, bad: 0, ex: [] }; const G0 = 'rgb(226, 239, 218)'; let seed = 3; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const cases = [['#ffffff', 'G'], ['#FFF', 'G'], ['#00b050', 'G'], ['#c6efce', 'G'], ['#a9d08e', 'G'], ['#e2efda', 'G'], ['#ffff00', 'K'], ['#ff0000', 'K'], ['#ffc000', 'K'], ['#bdd7ee', 'K']];
    for (let it = 0; it < N; it++) { const s = SimpleSheet.active; const dc = s.cols.map((c, i) => c.date ? i : -1).filter(i => i >= 0); const ci = dc[rnd(dc.length)]; const col = s.cols[ci];
      const rows = s.rows.map((rw, i) => i).filter(i => s.tds[i] && s.tds[i][ci]); const ri = rows[rnd(rows.length)]; const td0 = s.tds[ri][ci]; const past = td0.classList.contains('pkpast'); const [bg, exp] = cases[rnd(cases.length)];
      s.sel = { r: ri, c: ci, ar: ri, ac: ci }; s.render(); fmtApply('t', f => ({ ...f, bg })); await new Promise(z => setTimeout(z, 20)); const s2 = SimpleSheet.active; const td = s2.tds[ri][ci]; const got = getComputedStyle(td).backgroundColor;
      const hex = bg.length === 4 ? '#' + bg.slice(1).split('').map(c => c + c).join('') : bg; const man = 'rgb(' + [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)).join(', ') + ')';
      const ap = String((XA.fmt(ri, ci).bg || '')).toLowerCase() === bg.toLowerCase(); if (!ap) { res.lock = (res.lock || 0) + 1; if (past && got !== G0) { res.bad++; res.ex.push({ d: col.date, past, bg, got, lock: 1 }); } continue; } const want = past ? G0 : man; if (got === want) res.ok++; else { res.bad++; if (res.ex.length < 5) res.ex.push({ d: col.date, past, bg, got, want }); }
      fmtApply('t', f => { const n = { ...f }; delete n.bg; delete n.bgT; return n; }); }
    { const s = SimpleSheet.active; const ci = s.cols.findIndex(c => /^uw/i.test(c.k)); res.utk = ci < 0 ? -1 : s.rows.filter((rw, i) => s.tds[i] && s.tds[i][ci] && /UTK/.test(s.tds[i][ci].textContent)).length; res.uwCi = ci; }
    return res; }, N);
  r.errs = errs; console.log(JSON.stringify(r)); await b.close(); })();
