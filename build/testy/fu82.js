/* 10.82 PALIWO: nowe tankowanie – służba z pojazdu jadącego kurs o tej godzinie; Delete-puste znika po nowym wpisie; ręczna służba zostaje; stare wpisy bez zmian. Dane: kopia dyspozytora (tylko lokalnie). Nazwisko zmyślone TESTOWY. */
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ errs: ['unhandled ' + String(e).slice(0, 150)] })); process.exit(1); });
(async () => { const [HTML, DATA, REPS] = process.argv.slice(2); const reps = +REPS || 3; const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + HTML); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(DATA, 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const R = {}; const ok = (k, v) => { R[k] = R[k] || [0, 0]; R[k][v ? 0 : 1]++; };
  const sig0 = await p.evaluate(() => JSON.stringify(S.fuel.filter(f => !f.a82).map(f => fuelCrew(f))));
  const m = await p.evaluate(() => { const ms = [...new Set(S.fuel.map(f => (f.date || '').slice(0, 7)).filter(Boolean))].sort(); return ms.pop(); });
  await p.evaluate(m => { openTab('f:' + m); }, m); await p.waitForTimeout(1500);
  for (let i = 0; i < reps; i++) {
    const r = await p.evaluate(async (i) => { const sh = XA.sh(); const out = {};
      /* pojazd + godzina z kursem w Pracy (losowo) */
      const cands = []; for (const [vid, U] of fleetUsage()) { if (!isFuelVeh(vid)) continue; for (const d in U) { if (!sh.cfg || !d.startsWith(S.fuel.find(f => f.date).date.slice(0, 7))) continue; for (const x of U[d].rows) { const sp = rowSpan(x.r, d); if (sp && x.r.sl && !/\//.test(x.r.sl) && sp[0] >= 240 && sp[1] - sp[0] >= 20 && sp[1] < 1380) cands.push({ vid, d, sp, sl: x.r.sl }); } } }
      const c = cands[(i * 7919) % cands.length]; if (!c) return { nocand: 1 };
      const t = c.sp[0] + 5, tm = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
      /* jedyny kurs pojazdu o tej godzinie? */ const U = fleetUsage().get(c.vid)[c.d]; const amb = U.rows.filter(x => { const sp = rowSpan(x.r, c.d); return sp && t >= sp[0] - 15 && t <= sp[1] + 30; }).map(x => x.r.sl); out.uniq = new Set(amb).size === 1;
      const NEW = sh.rows[sh.rows.length - 1]; const cols = k => sh.cols.find(x => x.k === k);
      sh.set([{ row: NEW, col: cols('time'), v: tm }], 't'); await new Promise(r => setTimeout(r, 150));
      const row = S.fuel[S.fuel.length - 1]; row.date = c.d;
      sh.set([{ row, col: cols('veh'), v: c.vid }], 't'); sh.set([{ row, col: cols('masz'), v: 'TESTOWY' }], 't'); await new Promise(r => setTimeout(r, 150));
      const a = fuelCrew(row); out.a82 = row.a82 === 1; out.sl_from_vehicle = !out.uniq || (a && slFmt(a.sl) === slFmt(c.sl)); out.sl_shown = !!(a && a.sl);
      /* nazwisko innego maszynisty (z innej służby tego dnia, nie wypisywane) – i tak służba z pojazdu */ if (out.uniq) { let other = null; for (const pr of S.prace) { if (other || !pracaDates(pr).includes(c.d)) continue; for (const ob of pr.obiegi) for (const rw of ob.rows) { if (other || !runsOn(rw, c.d) || !rw.sl || /\//.test(rw.sl) || slFmt(rw.sl) === slFmt(c.sl)) continue; const n = String(rw.m1 || '').trim(); if (/^[A-ZŁŚŻŹĆŃÓĘĄ]{4,}$/.test(n)) other = n; } } if (other) { sh.set([{ row, col: cols('masz'), v: other }], 't'); const a2 = fuelCrew(row); out.other_driver_vehicle_wins = !!(a2 && slFmt(a2.sl) === slFmt(c.sl)); } }
      /* pociąg po którym tankował: ostatni handlowy (RO…) zakończony przed godziną */ { const L = U.rows.filter(x => /^RO/i.test(x.r.rodz || '')).map(x => ({ x, sp: rowSpan(x.r, c.d) })).filter(z => z.sp); const done = L.filter(z => z.sp[1] <= t + 10).sort((a, b) => b.sp[1] - a.sp[1]); const a3 = fuelCrew(row); if (done.length) out.train_after = !!(a3 && a3.nr === done[0].x.r.nr && a3.ob === done[0].x.ob.id); }
      /* Delete-puste → nowy wpis pojazdu przywraca automat */
      const A = ssOvStore(sh.cfg); A[row.id] = { sl: '' }; sh.set([{ row, col: cols('veh'), v: c.vid }], 't'); out.empty_cleared = !(A[row.id] && 'sl' in A[row.id]);
      /* ręczna służba zostaje */ A[row.id] = { sl: '999' }; sh.set([{ row, col: cols('masz'), v: 'TESTOWY' }], 't'); out.manual_kept = A[row.id] && A[row.id].sl === '999'; delete A[row.id];
      S.fuel.splice(S.fuel.indexOf(row), 1); sh.render && sh.render(); return out; }, i);
    if (r.nocand) { ok('cand', false); break; } if ('train_after' in r) ok('train_after', r.train_after); if ('other_driver_vehicle_wins' in r) ok('other_driver_vehicle_wins', r.other_driver_vehicle_wins); for (const k of ['a82', 'sl_from_vehicle', 'sl_shown', 'empty_cleared', 'manual_kept']) ok(k, r[k]);
    for (let q = 0; q < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); q++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  }
  const sig1 = await p.evaluate(() => JSON.stringify(S.fuel.filter(f => !f.a82).map(f => fuelCrew(f)))); ok('old_unchanged', sig0 === sig1);
  R.errs = errs; console.log(JSON.stringify(R)); await b.close(); })();
