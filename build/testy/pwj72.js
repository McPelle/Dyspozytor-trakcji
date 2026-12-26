// 10.72: Sytuacja – wyjazd z GP/Cisowej: PWJ + pociąg handlowy („556122 - 50510”), także gdy w kratce był wpis samego „50510”; inny wpis ręczny wygrywa
// użycie: node pwj72.js <program.html> <dane.json> (dane z obiegiem PKM 3 w Pracy (C))
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => { const P = S.prace.find(x => /\(C\)/.test(x.name)); const ob = P.obiegi.find(o => o.id === 'PKM 3'); const out = {};
    const put = (veh, day, from, n) => { ob.rows.forEach((r, i) => { const c = P.cells[r.uid] = P.cells[r.uid] || {}; if (i >= from && i < from + n) c[day] = veh; else if (c[day] === veh) delete c[day]; }); };
    const row = () => sytuRows('2026-12-25').find(r => r.id === 'EN57-1247'); const get = () => sytuGet('2026-12-25', row(), 'pr');
    const D = S.sytu['2026-12-25'] = S.sytu['2026-12-25'] || {}; const snap = JSON.stringify(D['EN57-1247'] || null);
    const reset = () => { if (snap === 'null') delete D['EN57-1247']; else D['EN57-1247'] = JSON.parse(snap); };
    // A: Praca najpierw od 50510, potem dopisany PWJ
    put('1247', '2026-12-26', 2, 4); MECH.invalidate(); save(); out.A1 = get(); put('1247', '2026-12-26', 1, 5); MECH.invalidate(); save(); out.A2 = get();
    // B: ręczny wpis „50510”, Praca z PWJ
    reset(); sytuSet('2026-12-25', row(), 'pr', '50510'); MECH.invalidate(); save(); out.B = get();
    // C: ręczny „50510” wpisany gdy Praca była od 50510, potem dopisany PWJ
    reset(); put('1247', '2026-12-26', 2, 4); MECH.invalidate(); save(); sytuSet('2026-12-25', row(), 'pr', '50510'); put('1247', '2026-12-26', 1, 5); MECH.invalidate(); save(); out.C = get();
    // D: szare podpowiedzi (_s)
    reset(); const o = D['EN57-1247'] = D['EN57-1247'] || {}; o.pr = '50510'; o._s = { pr: 1 }; MECH.invalidate(); save(); out.D = get();
    reset(); sytuSet('2026-12-25', row(), 'pr', '12345'); MECH.invalidate(); save(); out.E = get();
    reset(); sytuSet('2026-12-25', row(), 'pr', '50510-PH'); MECH.invalidate(); save(); out.F = get();
    return out; });
  const W = { A1: '50510', A2: '556122 - 50510', B: '556122 - 50510', C: '556122 - 50510', D: '556122 - 50510', E: '12345', F: '556122 - 50510 - PH' }; const bad = Object.keys(W).filter(k => r[k] !== W[k]).map(k => [k, r[k], W[k]]); console.log(JSON.stringify({ ok: Object.keys(W).length - bad.length, bad })); await b.close(); })();
