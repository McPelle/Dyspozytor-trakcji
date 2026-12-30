// 10.82 MECHANIZM „BIEŻĄCY KOLOR”: paleta wypełnienia/czcionki i „Więcej kolorów…” pokazują kolor, który zaznaczona kratka ma naprawdę (też kolor programu).
// Sytuacja (km fiolet, czarny tekst, własny kolor) + Praca (kratka służby, zwykła). Na kopii w pamięci. użycie: node pal82.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const esc = async () => { for (let w = 0; w < 10 && await p.evaluate(() => !!document.querySelector('.modal-bg')); w++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } await p.evaluate(() => { for (const m of document.querySelectorAll('.modal-bg')) m.remove(); }); };
  await esc();
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k); };
  const pal = async (kind) => p.evaluate(kind => { const a = { getBoundingClientRect: () => ({ left: 300, top: 300, bottom: 300 }) }; fmtPalette(a, kind); const pl = document.querySelector('.fmtpal'); const cur = pl.querySelector('.fpcur'); const on = [...pl.querySelectorAll('.fps.fpon')].map(x => x.dataset.c);
    const txt = cur ? cur.textContent : ''; pl.querySelector('.fpmore').click(); const d = document.querySelector('.xcdlg'); const prevs = d ? [...d.querySelectorAll('.xcprev')].map(x => getComputedStyle(x).backgroundColor) : []; d && d.remove();
    return { txt, on, bie: prevs[1] || '' }; }, kind);
  const hex2rgb = x => { const n = parseInt(x.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
  const sy = await p.evaluate(() => sheetTabs().filter(t => /^y:/.test(t.key)).map(t => t.key).slice(-2));
  for (let it = 0; it < N; it++) {
    // Sytuacja: kratka km
    await p.evaluate(k => openTab(k), sy[it % sy.length]); await p.waitForTimeout(500);
    const km = await p.evaluate(() => { const sh = XA.sh(); const C = sh.cols.findIndex(c => c.k === 'pd'); const R = sh.rows.findIndex((r, i) => sh.tds[i] && sh.tds[i][C] && sh.tds[i][C].classList.contains('sykmbg') && !(S.fmt || {})[sh.fmtKey(r, sh.cols[C])]); if (R < 0) return null; sh.sel = { r: R, c: C, ar: R, ac: C }; sh.paint && sh.paint(); const td = sh.tds[R][C]; const cl = [...td.classList]; ['cur', 'insel', 'colhl', 'rowhl'].forEach(c => td.classList.remove(c)); const bg = getComputedStyle(td).backgroundColor; cl.forEach(c => td.classList.add(c)); return { R, C, bg }; });
    if (km) { const a = await pal('bg'); const want = km.bg; ok('km_bg_current', a.txt && hex2rgb(a.txt.replace(/.*#/, '#').toLowerCase()) === want); ok('km_more_biezacy', a.bie === want);
      const f = await pal('fc'); ok('km_fc_black', /#000000/i.test(f.txt) && f.on.includes('#000000'));
      await p.evaluate(() => fmtSet('bg', '#ff0000', 't')); await p.waitForTimeout(200); const c = await pal('bg'); ok('own_bg', /#FF0000/.test(c.txt) && c.on.includes('#ff0000') && c.bie === 'rgb(255, 0, 0)');
      await p.evaluate(() => fmtSet('fc', '#0070c0', 't')); await p.waitForTimeout(200); const d = await pal('fc'); ok('own_fc', /#0070C0/.test(d.txt) && d.on.includes('#0070c0'));
      await p.evaluate(() => { fmtSet('bg', null, 't'); fmtSet('fc', null, 't'); }); await p.waitForTimeout(200); const e = await pal('bg'); ok('km_back_violet', hex2rgb(e.txt.replace(/.*#/, '#').toLowerCase()) === km.bg); }
    // Praca: kratka służby (kolor służby) i maszynista
    await p.evaluate(i => { const pr = S.prace[i % S.prace.length]; openTab ? openTab('p:' + pr.id) : null; }, it).catch(() => {}); await p.waitForTimeout(900);
    const pr = await p.evaluate(() => { if (!(S.view === 'grid' && !fmtSheetOn() && G.tds)) return null; for (let r = 0; r < G.rows.length; r++) { const row = G.rows[r]; if (!row || !row.r || row.sum) continue; const c = G.cols.findIndex(x => x.k === 'sl'); if (c < 0 || !row.r.sl) continue; G.sel = { r, c, ar: r, ac: c }; const td = G.tds[r] && G.tds[r][c]; if (!td) continue; const cl = [...td.classList]; ['cur', 'insel', 'colhl', 'rowhl', 'sel', 'hl'].forEach(x => td.classList.remove(x)); let bg = getComputedStyle(td).backgroundColor; cl.forEach(x => td.classList.add(x)); if (/rgba\(0, 0, 0, 0\)/.test(bg)) continue; return { bg }; } return null; });
    ok('praca_found', !!pr); if (pr) { const a = await pal('bg'); ok('praca_sl_current', hex2rgb(a.txt.replace(/.*#/, '#').toLowerCase()) === pr.bg); }
    await esc();
  }
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
