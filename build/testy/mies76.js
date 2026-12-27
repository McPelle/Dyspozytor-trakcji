// 10.76: „＋ Nowy dzień” w Sytuacji aż do 01.01 – Sytuacja w styczniu + LICZNIKI 31.12-01.01 same. użycie: node mies76.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { const sl = ms => new Promise(z => setTimeout(z, ms)); for (const k of Object.keys(S.sytu)) if (k >= '2027-01-01') delete S.sytu[k]; for (const k of Object.keys(S.lk || {})) if (k >= '2027-01-01') delete S.lk[k]; save(true); /* kopia testowa w przeglądarce – plik nietknięty */
    const out = { start: sytuDays().slice(-2), lk0: lkDays().slice(-2) };
    for (let i = 0; i < 45; i++) { const last = sytuDays().filter(d => !S.sytu[d]._auto).pop(); if (last >= '2027-01-01') break; openTab('y:' + last); await sl(150); sytuNew(); await sl(200); }
    const a = S.sytu['2026-12-31'], c = S.sytu['2027-01-01']; out.d0101 = !!c; out.auto = c && !!c._auto;
    const strip = o => JSON.stringify(Object.keys((o && o.sy) || o || {}).sort()); out.sameVeh = a && c ? strip(a) === strip(c) : null;
    out.lk0101 = !!(S.lk && S.lk['2027-01-01']); out.lk = lkDays().filter(d => d >= '2026-12-29'); out.lkLab = out.lk.map(d => lkLabel(d));
    out.tabsJan = sheetTabs().filter(t => /2027-01/.test(t.key)).map(t => t.key).slice(0, 8); out.cur = curTabKey(); return out; }); r.errs = errs;
  console.log(JSON.stringify(r)); await b.close(); })();
