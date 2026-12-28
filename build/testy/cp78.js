// 10.78: Kopiuj jako obraz – PNG w schowku (z uprawnieniem) albo pobranie „zaznaczenie.png” (bez). Dane nietknięte. użycie: node cp78.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); }; const errs = [];
  for (const perm of [true, false]) {
    const ctx = await b.newContext({ viewport: { width: 1500, height: 850 }, acceptDownloads: true, permissions: perm ? ['clipboard-read', 'clipboard-write'] : [] }); const p = await ctx.newPage(); await p.route(/^https?:/, r => r.abort()); p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
    const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt])); const D0 = await D();
    const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 3).map(t => t.key)]);
    const n = perm ? N : Math.max(2, N / 5);
    for (let it = 0; it < n; it++) {
      const ok0 = await p.evaluate(([tk, it]) => { openTab(tk); if (!XA.ok()) return false; const r0 = 1 + (it * 3) % Math.max(1, XA.nR() - 6), c0 = (it * 2) % Math.max(1, XA.nC() - 3); XA.select(r0, c0, r0 + 4, c0 + 2); AXJ.lastImg = 0; return true; }, [tabs[it % tabs.length], it]);
      if (!ok0) continue; await p.waitForTimeout(80);
      const dl = perm ? null : p.waitForEvent('download', { timeout: 8000 }).catch(() => null);
      await p.evaluate(() => document.querySelector('.axjcpb').click()); await p.waitForTimeout(80); const item = p.locator('.ctx .it', { hasText: 'Kopiuj jako obraz' }); ok('menu', await item.count() === 1); if (perm) await p.evaluate(() => navigator.clipboard.writeText('x')); await item.first().click(); for (let w = 0; w < 50; w++) { await p.waitForTimeout(100); if (await p.evaluate(() => AXJ.lastImg !== 0)) break; }
      if (perm) { const sz = await p.evaluate(async () => { try { const it = await navigator.clipboard.read(); for (const x of it) if (x.types.includes('image/png')) { const bl = await x.getType('image/png'); const bm = await createImageBitmap(bl); return [bl.size, bm.width, bm.height]; } return [0]; } catch (e) { return [-1, String(e).slice(0, 60)]; } }); ok('clip_png', sz[0] > 200 && sz[1] > 20 && sz[2] > 20); ok('clip_flag', await p.evaluate(() => AXJ.lastImg > 0)); }
      else { const d = await dl; ok('download', !!d && d.suggestedFilename() === 'zaznaczenie.png'); }
    }
    ok('data_' + (perm ? 'clip' : 'dl'), D0 === await D()); await ctx.close();
  }
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
