// 10.82 MECHANIZM „JEDNA SŁUŻBA = JEDNO NAZWISKO”: w każdej Pracy, dla każdej służby (pojedynczej) – wpis fikcyjnego nazwiska w jeden kurs
// trafia do wszystkich kursów tej służby (ta sama część nocki); wyjątek tylko kursy z „NN-NAZWISKO”. Też: „51-NAZWISKO” = tylko ten kurs (stare zachowanie).
// użycie: node sl82.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  for (let w = 0; w < 10 && await p.evaluate(() => !!document.querySelector('.modal-bg')); w++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k); };
  for (let it = 0; it < N; it++) {
    const r = await p.evaluate(it => { const out = []; AGS.busy = false; const ALF = ['ALFA', 'BETA', 'GAMMA', 'TESTOWY', 'ZMYSLONY'];
      for (const pr of S.prace) { S.cur = pr.id; const P = curPraca(); if (!P || P.id !== pr.id) continue;
        const sls = new Set(); for (const ob of P.obiegi) for (const r of ob.rows) { const s = String(r.sl || '').trim(); if (s && !s.includes('/')) sls.add(s); }
        for (const sl of sls) { const rows = []; for (const ob of P.obiegi) for (const r of ob.rows) if (String(r.sl || '').trim() === sl && !r.strike) rows.push(r);
          if (rows.length < 2) continue; const sp = agsSplit(P, sl); const row = rows[(it * 7 + sl.length) % rows.length];
          const nm = ALF[it % ALF.length] + sl; applyChanges([{ u: row.uid, f: 'm1', v: nm }, ...crewChanges(row, 'm1', nm)], 'test'); AGS.pend.length = 0; /* bez pytania o drugą nockę */
          const part = r => sp ? (sp.top.has(r.uid) ? 't' : sp.bot.has(r.uid) ? 'b' : '?') : 'x'; const mine = part(row);
          const wrong = rows.filter(r => part(r) === mine && !(r.mx && String(r.m1 || '').split('/').some(n => mxSplit(n))) && r.m1 !== nm);
          out.push(['all', !wrong.length]);
          if (sp) out.push(['other_part', rows.filter(r => part(r) !== mine && part(r) !== '?').every(r => r.m1 !== nm || !String(r.m1).trim())]); } }
      // stare zachowanie: „NN-NAZWISKO” = tylko ten kurs
      { S.cur = S.prace[0].id; const P = curPraca(); let done = false; for (const ob of P.obiegi) { for (const r of ob.rows) { const s = String(r.sl || '').trim(); if (done || !s || s.includes('/')) continue; const others = P.obiegi.flatMap(o => o.rows).filter(x => x !== r && String(x.sl || '').trim() === s); if (others.length < 1) continue;
        const before = others.map(x => x.m1); const v = s + '-NOWAKOWSKI'; applyChanges([{ u: r.uid, f: 'm1', v }, { u: r.uid, f: 'mx', v: 1 }], 'test'); out.push(['dash_only_this', others.every((x, i) => x.m1 === before[i]) && r.m1 === v]); done = true; } } }
      return out; }, it);
    for (const [k, v] of r) ok(k, v);
  }
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
