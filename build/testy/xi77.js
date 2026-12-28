// 10.77 (dyspozytor 27.12.2026, audyt Excel): ukrywanie dni w Pracy + Odkryj + Ctrl+Z, podwójna kreska, numery wierszy (Widok → Numery wierszy). Dane nietknięte. użycie: node xi77.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 50); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D0 = await p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.fmt, S.rowHid]));
  const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...(S.prace[1] ? ['p:' + S.prace[1].id] : []), 'k:2026-12', ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 2).map(t => t.key)]);
  for (let it = 0; it < N; it++) { const tk = tabs[it % tabs.length]; await p.evaluate(t => openTab(t), tk); await p.waitForTimeout(150);
    const r = await p.evaluate(async (it) => { const sl = ms => new Promise(z => setTimeout(z, ms)); const o = {}; const sh = XA.sh(); const nR = XA.nR(), nC = XA.nC(); if (nC < 6) return o;
      const st = () => JSON.stringify([S.settings.ukryte || [], S.settings.ssHid || {}]); const s0 = st();
      // dzień (Praca) albo zwykła kolumna
      let ci = -1; if (!sh) { ci = G.cols.findIndex((c, i) => c.date && i > 0 && G.cols.filter(x => x.date).length > 2 && (it % 3 === 0 || i > G.cols.findIndex(x => x.date) + (it % 5))); } else ci = 1 + (it % (nC - 2));
      if (ci < 0) return o; const col = XA.col(ci); XA.select(0, ci, nR - 1, ci); axhHideCols(true); await sl(30);
      o.hid = XA.nC() === nC - 1 && !XA.cols?.().includes?.(col); o.gap = !!document.querySelector((sh ? '#sheethost' : '#gridwrap') + ' thead th.axigap');
      if (!sh) o.dayGone = !G.cols.some(c => c.date && c.date === col.date);
      const c1 = Math.max(0, ci - 1); XA.select(0, c1, nR - 1, Math.min(XA.nC() - 1, c1 + 1)); axhHideCols(false); await sl(30); o.unhide = XA.nC() === nC && st() === s0; o.gapOff = !document.querySelector((sh ? '#sheethost' : '#gridwrap') + ' thead th.axigap') || st() !== s0 ? true : !!(S.settings.ukryte || []).length || !!Object.keys(S.settings.ssHid || {}).length;
      XA.select(0, ci, nR - 1, ci); axhHideCols(true); await sl(20); undoRedo(false); await sl(20); o.undo = st() === s0 && XA.nC() === nC;
      return o; }, it);
    for (const [k, v] of Object.entries(r)) ok(k + '_' + (tk[0] === 'p' ? 'pr' : 'sh'), v);
    // numery wierszy
    if (it % 4 === 1) { const q = await p.evaluate(async () => { const sl = ms => new Promise(z => setTimeout(z, ms)); const b = document.querySelector('.axirnb'); if (!b) return [false]; const before = document.querySelector('#gridwrap,#sheethost') && document.body.scrollHeight;
        b.click(); await sl(60); const T = XA.sh() ? XA.sh().tds : G.tds; const td = T && T[2] && T[2].find(Boolean); const on = !!(td && td.dataset.rn === '3') && getComputedStyle(td, '::before').content.includes('3');
        b.click(); await sl(60); const off = !document.querySelector('td[data-rn]') && !S.settings.rowNums; return [true, on, off]; });
      ok('rn_btn', q[0]); ok('rn_on', q[1]); ok('rn_off', q[2]); }
  }
  ok('data', D0 === await p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.fmt, S.rowHid])));
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
