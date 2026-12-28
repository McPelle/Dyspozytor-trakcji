// 10.79: Widoki niestandardowe – Dodaj (zakładka, komórka, powiększenie, ukryte kolumny), zmiana, Pokaż = przywrócone; Usuń. Dane nietknięte. użycie: node vw79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 850 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt])); const D0 = await D(); const S0 = await p.evaluate(() => JSON.stringify([S.settings.ssHid || null, S.settings.gfs || null, S.settings.ukryte || null]));
  ok('btn', await p.evaluate(() => !!document.querySelector('.axkvb')));
  const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 3).map(t => t.key)]);
  for (let it = 0; it < N; it++) {
    const tA = tabs[it % tabs.length], tB = tabs[(it + 1) % tabs.length];
    const a = await p.evaluate(async ([tA, it]) => { openTab(tA); await new Promise(r => setTimeout(r, 100)); xrZoomSet([0.85, 1, 1.15][it % 3]); await new Promise(r => setTimeout(r, 60)); const r = 2 + it % 5, c = 2 + it % 4; XA.select(r, c); const v = axkViewTake('W' + it); S.settings.views = [...(S.settings.views || []).filter(x => x.n !== v.n), v]; save(); return { r: XA.cur().r, c: XA.cur().c, g: S.settings.gfs }; }, [tA, it]);
    await p.evaluate(async ([tB]) => { openTab(tB); xrZoomSet(0.65); XA.select(1, 1); await new Promise(r => setTimeout(r, 60)); }, [tB]);
    // pokaż przez okno
    await p.evaluate(() => axkViews()); await p.waitForTimeout(80); const idx = await p.evaluate(n => [...document.querySelectorAll('.axkvi')].findIndex(e => e.querySelector('b').textContent === n), 'W' + it); ok('dlg_list', idx >= 0);
    if (idx >= 0) { await p.locator('.axkvi').nth(idx).click(); await p.locator('.modal .foot .btn.pri').click(); await p.waitForTimeout(200); }
    const s = await p.evaluate(() => ({ tab: curTabKey(), r: XA.cur().r, c: XA.cur().c, g: S.settings.gfs }));
    ok('v_tab', s.tab === tA); ok('v_sel', s.r === a.r && s.c === a.c); ok('v_zoom', Math.abs(s.g - a.g) < 1e-9);
  }
  await p.evaluate(() => axkViews()); await p.waitForTimeout(60); const n0 = await p.locator('.axkvi').count(); await p.locator('.modal .foot .btn.danger').click(); await p.waitForTimeout(40); ok('v_del', await p.evaluate(n => (S.settings.views || []).length === n - 1, n0)); await p.evaluate(() => { closeModal(); delete S.settings.views; xrZoomSet(1); });
  ok('data', D0 === await D());
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
