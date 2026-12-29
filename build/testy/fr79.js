// 10.79: Fragmentator – okienko z wartościami kolumny; klik = tylko ta wartość (wszystkie widoczne wiersze mają ją), Ctrl+klik = kilka, ⨯ Filtr = wszystko,
// zamknięcie zdejmuje filtr, druk bez okienka, przejście na inną zakładkę ukrywa okienko arkusza; Praca i arkusze; dane nietknięte. użycie: node fr79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); }); /* 10.81: awaria testu = wynik XX w JSON, nie upadek Node */
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 850 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k + '@' + (res._tk || '')); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt, S.settings.ssHid || null])); const D0 = await D();
  ok('btn', await p.evaluate(() => !!document.querySelector('.axkslcb')));
  const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 4).map(t => t.key)]);
  for (let it = 0; it < N; it++) {
    /* 10.81: okienka programu (np. „Zmiana dyżuru” o 7:00/19:00 – zegar rzeczywisty) zamknąć przed krokiem, jak w innych testach */
    for (let w = 0; w < 10 && await p.evaluate(() => !!document.querySelector('.modal-bg')); w++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
    await p.evaluate(() => { for (const m of document.querySelectorAll('.modal-bg')) m.remove(); });
    const tk = tabs[it % tabs.length]; res._tk = tk.slice(0, 2) + it;
    const q = await p.evaluate(([tk, it]) => { openTab(tk); const sh = XA.sh(); const nC = XA.nC(); for (let t = 0; t < nC; t++) { const c = (it * 3 + t) % nC; const col = XA.col(c); if (!col || col.k === 'dsum') continue; /* 10.80: Σ SŁUŻBA (Paliwo) = tylko wiersze sum – nie do liczenia w teście */ const v = axkSlcVals(sh, col); if (v.length >= 2 && v.length <= 60) { XA.select(Math.min(3, XA.nR() - 1), c); return { c, k: col.k, n: v.length, rows: XA.nR() }; } } return null; }, [tk, it]);
    if (!q) { ok('pick', false); continue; }
    await p.evaluate(() => document.querySelector('.axkslcb').click()); await p.waitForTimeout(120);
    const nb = await p.locator('.axkslc .axkslb').count(); ok('open', nb === q.n);
    const pickI = it % q.n; await p.locator('.axkslc .axkslb').nth(pickI).click(); await p.waitForTimeout(200);
    const f1 = await p.evaluate(([q, i]) => { const s = AXK.slcs[AXK.slcs.length - 1]; const v = s.vals[i]; const sh = XA.sh(); const col = XA.col(q.c) && XA.col(q.c).k === q.k ? XA.col(q.c) : (sh ? sh.cols : G.cols).find(c => c.k === q.k); const nR = XA.nR(); let bad = 0, n = 0;
      if (sh) { for (const r of sh.rows) { if (r._new || r.lbl || r._sum) continue; n++; if (String(ssCellTxt(sh, r, col) || '').trim() !== v) bad++; } } else { const p = curPraca(); for (const row of G.rows) { if (row.sum) continue; n++; const x = q.k === 'ob' ? row.ob.id : (cellText(row, col, p) || ''); if (x !== v) bad++; } }
      return { v, n, bad, on: [...document.querySelectorAll('.axkslc .axkslb.on')].length }; }, [q, pickI]);
    ok('one', f1.bad === 0 && f1.n >= 1 && f1.on === 1);
    // Ctrl+klik drugiej wartości
    const j = (pickI + 1) % q.n; if (q.n >= 2) { await p.locator('.axkslc .axkslb').nth(j).click({ modifiers: ['Control'] }); await p.waitForTimeout(200); } /* 10.80: przy jednej wartości nie ma drugiej do Ctrl+klik */
    if (q.n >= 3) ok('multi', await p.evaluate(() => { const s = AXK.slcs[AXK.slcs.length - 1]; const c = axkSlcCur(s); return !!c && c.size === 2 && [...document.querySelectorAll('.axkslc .axkslb.on')].length === 2; }));
    else if (q.n === 2) { ok('multi_all', await p.evaluate(() => { const s = AXK.slcs[AXK.slcs.length - 1]; return !axkSlcCur(s) && [...document.querySelectorAll('.axkslc .axkslb.on')].length === 2; })); /* jak Excel: obie z dwóch wartości = wszystko, filtr zdjęty */
      await p.locator('.axkslc .axkslb').nth(pickI).click({ modifiers: ['Control'] }); await p.waitForTimeout(200); } /* odznacz jedną, żeby ⨯ Filtr był aktywny */
    if (it % 3 === 0) { await p.emulateMedia({ media: 'print' }); ok('print_none', await p.evaluate(() => getComputedStyle(document.querySelector('.axkslc')).display === 'none')); await p.emulateMedia({ media: 'screen' }); }
    // ⨯ Filtr = wszystko
    { const B = p.locator('.axkslc .axkslh .btn').nth(1); let clicked = false; for (let q2 = 0; q2 < 20 && !clicked; q2++) { if (await B.isEnabled()) { await B.click({ timeout: 5000 }).then(() => clicked = true, () => { }); } else await p.waitForTimeout(150); } ok('clear_btn', clicked); await p.waitForTimeout(200); } /* 10.80: przycisk nieaktywny = błąd zapisany w wyniku, nie awaria testu */
    ok('clear', await p.evaluate(([q]) => XA.nR() === q.rows && !axkSlcCur(AXK.slcs[AXK.slcs.length - 1]), [q]));
    // jeszcze raz wybierz i zamknij → filtr zdjęty
    await p.locator('.axkslc .axkslb').nth(pickI).click(); await p.waitForTimeout(150);
    if (it % 2 === 0 && tk[0] !== 'p') { const other = tabs.find(t => t !== tk && t[0] !== 'p'); const hid = await p.evaluate(async ([o, tk, q]) => { openTab(o); await new Promise(z => setTimeout(z, 100)); const a = AXK.slcs[AXK.slcs.length - 1].box.style.display === 'none'; openTab(tk); await new Promise(z => setTimeout(z, 100)); const b2 = AXK.slcs[AXK.slcs.length - 1].box.style.display === ''; return a && b2 && XA.nR() < q.rows; }, [other, tk, q]); ok('tab_hide', hid); }
    await p.locator('.axkslc .axkslh .btn').nth(2).click(); await p.waitForTimeout(200);
    ok('close', await p.evaluate(([q]) => !document.querySelector('.axkslc') && AXK.slcs.length === 0 && XA.nR() === q.rows && !Object.keys(AXK.slc).length, [q]));
  }
  await p.evaluate(() => { XF.f = {}; XF.on = false; });
  ok('data', D0 === await D()); console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
