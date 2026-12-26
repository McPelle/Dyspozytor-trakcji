// 10.75 (dyspozytor 26.12.2026): Praca → Sytuacja – POŁOŻENIE = stacja startu PIERWSZEGO kursu jednostki na D+1 (tam nocuje), każda jednostka, każdy dzień.
// Wynik: n przejść, zle = ile położeń ≠ start pierwszego kursu (ma być 0). użycie: node pol75.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const U = fleetUsage(); const out = []; const srt = L => (L || []).filter(x => x.r && !x.r.strike).slice().sort((a, b) => syMin(a.r.odj) - syMin(b.r.odj)); let n = 0;
    for (const [id, o] of U) for (const day of Object.keys(o).sort()) { const d1 = addDays(day, 1); const A = srt((o[day] || {}).rows), B = srt((o[d1] || {}).rows); if (!A.length || !B.length) continue; n++;
      const a = sytuAuto(day, id); if (!a) continue; const f = B[0].r; const tr = B.find(x => x.r.nr && /^R/i.test(x.r.rodz || '')) || B[0];
      const endA = sytuSt(A[A.length - 1].r.do), st0 = sytuSt(f.od);
      if (a.pol !== st0) out.push({ id, day, pol: a.pol, startJutro: st0, pierwszy: f.nr + ' ' + f.odj + ' ' + f.od + '→' + f.do + ' ' + (f.rodz||''), ostatniDzis: A.slice(-3).map(x => x.r.nr + ' ' + x.r.odj + ' ' + x.r.od + '→' + x.r.do + ' [' + x.ob.id + ']'), obiegJutro: B[0].ob.id });
    }
    return { n, zle: out.length, out: out.slice(0, 40) }; });
  r.out = r.out.slice(0, 5).map(o => ({ id: o.id, day: o.day, pol: o.pol, start: o.startJutro })); console.log(JSON.stringify(r)); await b.close(); })();
