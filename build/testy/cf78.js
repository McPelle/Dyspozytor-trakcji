// 10.78: Paski danych / Skale kolorów / Zestawy ikon + Rysuj / Wymaż obramowanie. Dane nietknięte. użycie: node cf78.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 20); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.paliwo]));
  const D0 = await D();
  ok('btn', await p.evaluate(() => !!document.querySelector('.axjcfb')));
  const tabs = await p.evaluate(() => [...sheetTabs().filter(t => /^(l:|f:|y:)/.test(t.key)).slice(0, 4).map(t => t.key), 'p:' + S.prace[0].id]);
  const types = [['bar', 'g'], ['bar', 'b'], ['bar', 'r'], ['scale', 'gyr'], ['scale', 'ryg'], ['scale', 'wg'], ['icon', 'arr'], ['icon', 'dot']];
  for (let it = 0; it < N; it++) {
    const [ty, v] = types[it % types.length];
    const q = await p.evaluate(async ([tk, ty, v, it]) => { openTab(tk); await new Promise(r => setTimeout(r, 120)); if (!XA.ok()) return null;
      // obszar z co najmniej 3 liczbami
      const nR = XA.nR(), nC = XA.nC(); const num = s => /^-?\d+([.,]\d+)?$/.test(String(s).replace(/\s/g, ''));
      for (let k = 0; k < nC; k++) { const c = (k + it * 3) % nC; let cnt = 0, r0 = -1, r1 = -1; for (let r = 0; r < nR; r++) if (num(XA.txt(r, c))) { if (r0 < 0) r0 = r; r1 = r; cnt++; if (cnt >= 6) break; } if (cnt >= 3) { XA.select(r0, c, r1, c); const F = JSON.stringify(S.fmt || {}); axjCfxAdd(ty, v); await new Promise(r => setTimeout(r, 60));
        const T = XA.sh() ? XA.sh().tds : G.tds; let marked = 0, styled = 0; for (let r = r0; r <= r1; r++) { const td = T[r][c]; if (!td) continue; if (td.classList.contains('axjcf')) marked++; if (td.classList.contains('axjcf') && (ty === 'bar' ? /gradient/.test(td.style.backgroundImage) : ty === 'scale' ? !!td.style.backgroundColor : !!td.dataset.axjic)) styled++; }
        // po przerysowaniu dalej widać
        if (XA.sh()) XA.sh().render(); else renderGrid(true); await new Promise(r => setTimeout(r, 60)); const T2 = XA.sh() ? XA.sh().tds : G.tds; let after = 0; for (let r = r0; r <= r1; r++) if (T2[r][c] && T2[r][c].classList.contains('axjcf')) after++;
        const fmtSame = JSON.stringify(S.fmt || {}) === F; XA.select(r0, c, r1, c); axjCfxClear(false); await new Promise(r => setTimeout(r, 60)); const T3 = XA.sh() ? XA.sh().tds : G.tds; let left = 0; for (let r = r0; r <= r1; r++) if (T3[r][c] && (T3[r][c].classList.contains('axjcf') || T3[r][c].style.backgroundImage)) left++;
        return { cnt, marked, styled, after, fmtSame, left, gone: !S.settings.cfx }; } }
      return { none: 1 }; }, [tabs[it % tabs.length], ty, v, it]);
    if (!q) continue; if (q.none) { ok('nonum', true); continue; }
    ok('cf_mark_' + ty, q.marked >= 3 && q.styled === q.marked); ok('cf_keep', q.after === q.marked); ok('cf_fmt_same', q.fmtSame); ok('cf_clear', q.left === 0 && q.gone);
  }
  // rysowanie obramowania myszą
  for (let it = 0; it < Math.max(4, N / 2); it++) { const kind = ['out', 'all', 'none'][it % 3];
    const q = await p.evaluate(([tk, it]) => { openTab(tk); if (!XA.ok() || XA.nR() < 6) return null; const r0 = 2 + (it % Math.max(1, XA.nR() - 6)), c0 = 1 + (it % Math.max(1, XA.nC() - 3)); const T = XA.sh() ? XA.sh().tds : G.tds; const a = T[r0][c0], z = T[r0 + 2][c0 + 1]; if (!a || !z) return null; a.scrollIntoView({ block: 'center' }); const A = a.getBoundingClientRect(), Z = z.getBoundingClientRect(); return { r0, c0, a: [A.left + 5, A.top + A.height / 2], z: [Z.left + 5, Z.top + Z.height / 2], ks: [XA.fkey(r0, c0), XA.fkey(r0 + 2, c0 + 1)], F: JSON.stringify(S.fmt || {}), ro: !!xaRo() }; }, [tabs[it % tabs.length], it]);
    if (!q || q.ro) { ok('draw_skip', true); continue; }
    if (kind === 'none') await p.evaluate(() => { XA.select(XA.cur().r, XA.cur().c); });
    await p.evaluate(k => { if (AXJ.draw !== k) axjDraw(k); }, kind); ok('draw_mode', await p.evaluate(() => document.body.classList.contains('axjdraw')));
    await p.mouse.move(q.a[0], q.a[1]); await p.mouse.down(); await p.mouse.move(q.z[0], q.z[1], { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(80);
    const r = await p.evaluate(q => { const R = XA.rect(); const k0 = XA.fkey(R.r0, R.c0), k1 = XA.fkey(R.r1, R.c1); if (!k0 || !k1) return { nokey: true, same: JSON.stringify(S.fmt || {}) === q.F }; const f0 = (S.fmt || {})[k0] || {}, f1 = (S.fmt || {})[k1] || {}; const same = JSON.stringify(S.fmt || {}) === q.F; return { t0: !!(f0.bd && f0.bd.t && f0.bd.l), b1: !!(f1.bd && f1.bd.b && f1.bd.r), same }; }, q);
    if (r.nokey) { ok('draw_nokey', true); if (!r.same) { await p.evaluate(() => undoRedo(false)); await p.waitForTimeout(40); } await p.keyboard.press('Escape'); await p.waitForTimeout(30); continue; }
    if (r.same && kind !== 'none') { ok('draw_lock', true); } else if (kind === 'none') ok('draw_erase', !r.t0 && !r.b1); else ok('draw_' + kind, r.t0 && r.b1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(30); ok('draw_esc', await p.evaluate(() => !AXJ.draw && !document.body.classList.contains('axjdraw')));
    if (!r.same) { await p.evaluate(() => undoRedo(false)); await p.waitForTimeout(40); ok('draw_undo', await p.evaluate(q => JSON.stringify(S.fmt || {}) === q.F, q)); }
  }
  ok('data', D0 === await D()); ok('cfx_none', await p.evaluate(() => !S.settings.cfx));
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
