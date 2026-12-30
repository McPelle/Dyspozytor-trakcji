// 10.82 MECHANIZM: usterka w Uwagach („wyłącza się ogrzewanie…”) NIE blokuje planu z Pracy w Sytuacji; „wyłączony z ruchu / decyzją / pojazd wyłączony”, „wyłączony” w Pracy – blokuje (jak dawniej).
// Na kopii w pamięci (dane nie są zapisywane). użycie: node sy82.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k); };
  const r = await p.evaluate(N => { const out = []; const days = Object.keys(S.sytu).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-3);
    const FAULT = ['WYŁĄCZA SIĘ OGRZEWANIE W CZŁONIE C', 'kompresor wyłączony, jazda możliwa', 'USTERKA – WYŁĄCZA SIĘ KLIMA'], OFF_UW = ['WYŁĄCZONY DECYZJĄ UTK ZGODNIE Z PISMEM', 'POJAZD WYŁĄCZONY', 'wyłączona z ruchu dn. 28.12'], OFF_PR = ['WYŁĄCZONA Z RUCHU DN. 28.12.2026r', 'POJAZD WYŁĄCZONY DECYZJĄ UTK'];
    for (let it = 0; it < N; it++) for (const day of days) { const D = S.sytu[day]; const ids = S.fleet.map(f => f.id).filter(id => !/^(X|UTK|NAPR)$/.test(MECH.avail(id, day) || '') && !/^(X|UTK|NAPR)$/.test(MECH.avail(id, addDays(day, 1)) || ''));
      const id = ids[(it * 5 + day.length) % ids.length]; if (!id) continue; const save0 = D[id] ? JSON.parse(JSON.stringify(D[id])) : undefined;
      const t = (pr, uw) => { D[id] = { ...(save0 || {}), pr: pr || '', uw: uw || '' }; if (!pr) delete D[id].pr; return syOff(day, id); };
      out.push(['fault_not_off', t('', FAULT[it % FAULT.length]) === false]);
      out.push(['uw_off', t('', OFF_UW[it % OFF_UW.length]) === true]);
      out.push(['pr_off', t(OFF_PR[it % OFF_PR.length], '') === true]);
      if (save0 === undefined) delete D[id]; else D[id] = save0; }
    return out; }, N);
  for (const [k, v] of r) ok(k, v);
  const sp = await p.evaluate(() => { const id = 'SA138-001', day = '2026-12-29'; if (!S.sytu[day] || !S.sytu[day][id] || !/WYŁĄCZA SIĘ/.test(S.sytu[day][id].uw || '')) return null; const a = sytuAuto(day, id); return !!(a && a.pr && a.pol); });
  if (sp !== null) ok('sa138_001_plan', sp);
  /* 10.82: położenie wpisane ręcznie, które przegrało z nowszym planem Pracy, nie zmienia numeru wyjazdowego (EN57-1392: 556222 - 55724) */
  const st = await p.evaluate(() => { const out = []; for (const day of Object.keys(S.sytu).filter(d => /^\d{4}-\d\d-\d\d$/.test(d))) for (const id of Object.keys(S.sytu[day])) { const D = S.sytu[day][id]; if (id[0] === '_' || !D || !D.pol || !(D._m && D._m.pol && D._mw && 'pol' in D._mw && D._mw.pol !== syWorkSig(id, day))) continue;
      const a = sytuAuto(day, id); const keep = D.pol; delete D.pol; _syAC = new Map(); const b = sytuAuto(day, id); D.pol = keep; _syAC = new Map(); out.push(JSON.stringify(a && a.pr) === JSON.stringify(b && b.pr)); }
    const R = S.sytu['2026-12-29'] && S.sytu['2026-12-29']['EN57-1392'] && S.sytu['2026-12-29']['EN57-1392'].pol === 'GDYNIA POST.' ? sytuAuto('2026-12-29', 'EN57-1392') : null; return { out, e1392: R ? /^556222 - 55724/.test(R.pr || '') : null }; });
  for (const v of st.out) ok('stale_pol_no_wyjazd', v); if (st.e1392 !== null) ok('en57_1392_wyjazd', st.e1392);
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
