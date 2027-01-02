// 10.83 MECHANIZM: nowy fragment UWAG z dnia D dopisuje się na kolejnych dniach, które mają już inny tekst („P2” → „P2 OKOŁO 15 m² …”); zamiana / Delete / ten sam tekst – jak dawniej; Ctrl+Z cofa. 10.86 (zgoda dyspozytora 01.01.2027): poprawka / usunięcie tekstu, który jest cały w D+1, przechodzi na D+1.
// 10.83: znacznik planu z Pracy (_p.uw) przy Uwagach znika razem ze zmianą Uwag – to część pola Uwagi, nie „inne pole”.
// Na kopii w pamięci, zmyślone teksty TST. użycie: node uwp83.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v, info) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k + ':' + JSON.stringify(info || '').slice(0, 160)); };
  const days = await p.evaluate(() => { const L = Object.keys(S.sytu).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); for (let i = L.length - 1; i > 0; i--) if (addDays(L[i - 1], 1) === L[i]) return [L[i - 1], L[i]]; return null; });
  if (!days) { console.log(JSON.stringify({ nodays: [0, 1] })); await b.close(); return; }
  const SC = [['append_diff', '', 'P2TST', 'OKOŁO 15 m² TSTGRAF', 'P2TST OKOŁO 15 m² TSTGRAF'], ['copy_same', '', '', 'TSTNOWY', 'TSTNOWY'], ['prefix', 'ZDEM TST', 'ZDEM TST X1', 'PK ZDEM TST', 'PK ZDEM TST X1'],
    ['suffix', 'ZDEM TST', 'INNY TST', 'ZDEM TST DOP', 'INNY TST DOP'], ['replace_no', 'AAA TST', 'BBB TST', 'CCC TST', 'BBB TST'], ['delete_no', 'AAA TST', null, 'AAA TST NOWE', ''], ['already', '', 'P2 TSTGRAF', 'TSTGRAF', 'P2 TSTGRAF'], ['shorter_no', 'AAA TST DŁUGI', 'P2', 'AAA TST', 'P2'], /* 10.86: poprawka / usunięcie przechodzi też tam, gdzie dopisano inny tekst (cały stary tekst D jest w D+1) */ ['replace_in', 'AAA TST', 'AAA TST P2', 'CCC TST', 'CCC TST P2'], ['delete_in', 'AAA TST', 'P2 AAA TST', '', 'P2'], ['shorten_in', 'AAA TST Q', 'AAA TST Q P2', 'AAA TST', 'AAA TST P2']];
  for (let it = 0; it < N; it++) for (const [nm, a, b1, nw, exp] of SC) {
    const r = await p.evaluate(([d0, d1, it, a, b1, nw]) => { openTab('y:' + d0); renderSheet(); const ids = SimpleSheet.active.rows.filter(x => x && x.id && !x.hala && !x.lbl).map(x => x.id); const id = ids[(it * 7 + 3) % ids.length]; const A = S.sytu[d0], B = S.sytu[d1];
      const s0 = A[id] ? JSON.stringify(A[id]) : null, s1 = B[id] ? JSON.stringify(B[id]) : null;
      A[id] = { ...(A[id] || {}) }; B[id] = { ...(B[id] || {}) }; for (const o of [A[id], B[id]]) { delete o.uw; if (o._c) delete o._c.uw; }
      if (a) A[id].uw = a; if (b1) B[id].uw = b1; 
      const rest0 = JSON.stringify({ ...B[id], uw: undefined, _c: undefined, _p: (B[id]._p ? { ...B[id]._p, uw: undefined } : undefined) });
      openTab('y:' + d0); renderSheet(); const sh = SimpleSheet.active; const row = sh.rows.find(x => x && x.id === id && !x.hala); const col = sh.cols.find(c => c.k === 'uw');
      if (!row || !col) { return { skip: 1 }; } if (b1 === null) syClr(d1, row, 'uw', true); /* Delete jak w programie */ sh.set([{ row, col, v: nw }], 't'); const got = String(sytuGet(d1, { id }, 'uw') || ''); const rest1 = JSON.stringify({ ...S.sytu[d1][id], uw: undefined, _c: undefined, _p: (S.sytu[d1][id]._p ? { ...S.sytu[d1][id]._p, uw: undefined } : undefined) });
      const gotA = String(sytuGet(d0, { id }, 'uw') || '');
      window._t83 = { id, s0, s1, d0, d1 }; return { got, gotA, rest: rest0 === rest1, rd: rest0 === rest1 ? null : (() => { const o0 = JSON.parse(rest0), o1 = JSON.parse(rest1); return [...new Set([...Object.keys(o0), ...Object.keys(o1)])].filter(k => JSON.stringify(o0[k]) !== JSON.stringify(o1[k])).map(k => k + ':' + JSON.stringify(o0[k]) + '→' + JSON.stringify(o1[k])).join(' ; ').replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X').slice(0, 300); })() }; }, [days[0], days[1], it, a, b1, nw]);
    if (r.skip) { ok('row_found', false); continue; }
    ok(nm, r.got === exp, { got: r.got, exp }); ok('d0_saved', r.gotA === nw, r.gotA); ok('d1_other_fields', r.rest, r.rd);
    if (nm === 'append_diff') { await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(250); const u = await p.evaluate(() => String(sytuGet(window._t83.d1, { id: window._t83.id }, 'uw') || '')); ok('undo', u === b1, u); }
    await p.evaluate(() => { const T = window._t83; for (const [d, s] of [[T.d0, T.s0], [T.d1, T.s1]]) { if (s) S.sytu[d][T.id] = JSON.parse(s); else delete S.sytu[d][T.id]; } });
  }
  res.errs = errs.slice(0, 3); if (errs.length) ok('no_errors', false, errs[0]); console.log(JSON.stringify(res)); await b.close(); })();
