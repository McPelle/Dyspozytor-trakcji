// Pojazd zaplanowany w Pracy na dzień X zmienia TYLKO Sytuację (X-1)/X (pociąg) i X/(X+1) (położenie po kursach z X); wcześniejsze dni nietknięte. Każdy obieg D i C. Plik HTML z argumentu
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500);
  const X = process.argv[3] || '2026-12-18';
  const r = await pg.evaluate(X => { const days = [-3, -2, -1, 0, 1].map(k => addDays(X, k)); const ids = S.fleet.map(f => f.id);
    const snap = () => { MECH.invalidate(); const o = {}; for (const d of days) { const rows = sytuRows(d); for (const rr of rows) if (rr.id && !rr.lbl && !rr.hala) for (const k of ['pr', 'pol']) o[d + '|' + rr.id + '|' + k] = sytuGet(d, rr, k); } return o; };
    const out = []; let bad = 0;
    for (const p of S.prace.filter(p => pracaDates(p).includes(X))) for (const ob of p.obiegi) {
      const row = ob.rows.find(rw => runsOn(rw, X)); if (!row) continue;
      // wolny pojazd: bez planu w dniach -3..+1
      const U = fleetUsage(); const veh = ids.find(id => { const u = U.get(id); return !days.some(d => u && u[d]) && !/^(EN|ED|\d\dWE)/i.test(id) === !/^(EN|ED|\d\dWE)/i.test(String(ob.typ || '')); }) || ids.find(id => { const u = U.get(id); return !days.concat([addDays(X, 2)]).some(d => u && u[d]); });
      if (!veh) continue;
      const A = snap(); const old = getCell(p, row.uid, X); setCellRaw(p, row.uid, X, veh); MECH.invalidate(); const B = snap();
      const ch = Object.keys(B).filter(k => A[k] !== B[k]); const wrong = ch.filter(k => { const [d, id, f] = k.split('|'); if (id !== veh) return true; if (f === 'pr') return d !== addDays(X, -1); return !(d === X || d === addDays(X, -1)); });
      if (wrong.length) { bad++; out.push(`${p.name} ${ob.id} ${veh}: ZLE ${wrong.map(k => k + ' ' + JSON.stringify(A[k]) + '→' + JSON.stringify(B[k])).join(' ; ')}`); }
      else out.push(`${p.name} ${ob.id} ${veh}: OK (${ch.map(k => k.split('|')[0].slice(8) + ':' + k.split('|')[2] + '=' + B[k]).join(', ')})`);
      setCellRaw(p, row.uid, X, old || ''); MECH.invalidate();
    }
    return { out, bad }; }, X);
  console.log(r.out.join('\n')); console.log('błędy JS:', errs.join(' ; ') || 'brak'); console.log(r.bad ? 'WYNIK: ZLE ' + r.bad : 'WYNIK: OK'); await b.close();
})();
