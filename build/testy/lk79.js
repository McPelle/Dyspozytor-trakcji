// 10.79: Zablokuj komórkę – przy chronionym arkuszu odblokowana komórka przyjmuje wpis (klawiatura, XA.write), Ctrl+Z/Ctrl+Y działa; zablokowana dalej odrzuca wpis,
// formatowanie dalej zablokowane; zmiana blokady przy ochronie odrzucona; bez ochrony nic się nie zmienia; menu Format ma pozycję; dane nietknięte. użycie: node lk79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 850 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k + '@' + (res._tk || '')); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt, S.prot || null, S.xfx && Object.keys(S.xfx).length ? S.xfx : null])); const D0 = await D();
  const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...sheetTabs().filter(t => /^(y:|f:)/.test(t.key)).slice(0, 3).map(t => t.key)]);
  for (let it = 0; it < N; it++) {
    const tk = tabs[it % tabs.length]; res._tk = tk.slice(0, 2) + it;
    const q = await p.evaluate(([tk, it]) => { openTab(tk); const T = XA.sh() ? XA.sh().tds : G.tds; const nR = XA.nR(), nC = XA.nC(); for (let t = 0; t < 400; t++) { const r = 2 + (it * 17 + t * 3) % (nR - 3), c = 1 + (it * 7 + t) % (nC - 2); const a = T[r] && T[r][c], b2 = T[r] && T[r][c + 1]; if (!XA.fkey(r, c) || !XA.fkey(r, c + 1) || !a || !b2 || a.classList.contains('ro') || b2.classList.contains('ro') || XA.txt(r, c) !== '' || XA.txt(r, c + 1) !== '') continue; if (XA.sh() && !(XA.sh().canEdit(XA.row(r), XA.col(c)) && XA.sh().canEdit(XA.row(r), XA.col(c + 1)))) continue; return { r, c }; } return null; }, [tk, it]);
    if (!q) { ok('pick_' + tk.slice(0, 2), false); continue; }
    // menu Format: pozycja jest
    if (it < 4) { const mi = await p.evaluate(async ([q]) => { XA.select(q.r, q.c); const b = [...document.querySelectorAll('#fmtBar .xrpane[data-p="home"] button')].find(x => /^Format ▾/.test(x.textContent)); if (!b) return 'nobtn'; b.click(); await new Promise(z => setTimeout(z, 50)); const L = [...document.querySelectorAll('.ctx .it')].map(e => e.textContent); closeContext(); return L.some(t => /Zablokuj komórkę/.test(t)); }, [q]); ok('menu', mi === true); }
    const st = await p.evaluate(([q, tk]) => { XA.select(q.r, q.c); axkLockToggle(); const ul = axkUl(XA.fkey(q.r, q.c)) && !axkUl(XA.fkey(q.r, q.c + 1)); protToggle(tk); return { ul, prot: protOn(tk) }; }, [q, tk]);
    ok('unlock', st.ul); ok('protect', st.prot);
    // wpis klawiaturą do odblokowanej
    await p.evaluate(([q]) => XA.select(q.r, q.c), [q]); await p.keyboard.type('TST' + it, { delay: 5 }); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
    const a1 = await p.evaluate(([q]) => XA.txt(q.r, q.c), [q]); ok('ul_type', a1 === 'TST' + it); const base = await p.evaluate(([q]) => XA.txt(q.r, q.c + 1), [q]);
    // wpis do zablokowanej
    await p.evaluate(([q]) => XA.select(q.r, q.c + 1), [q]); await p.keyboard.type('TSTX', { delay: 5 }); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
    ok('lk_type', await p.evaluate(([q, base]) => { try { if (XA.sh() && XA.sh().ed) XA.sh().ed.inp && (XA.sh().ed.inp.value = ''); } catch (e) { } return XA.txt(q.r, q.c + 1) === base; }, [q, base]));
    await p.keyboard.press('Escape'); await p.waitForTimeout(40);
    const r2 = await p.evaluate(async ([q, it, base]) => { const o = {}; XA.select(q.r, q.c + 1); XA.write([['TSTY']]); o.lk_write = XA.txt(q.r, q.c + 1) === base; XA.select(q.r, q.c, q.r, q.c + 1); XA.write([['TSTA', 'TSTB']]); o.lk_mixed = XA.txt(q.r, q.c + 1) === base; XA.select(q.r, q.c); fmtApply('Pogrubienie', f => { f.b = 1; }); o.lk_fmt = !(XA.fmt(q.r, q.c) || {}).b;
      o.lk_toggle = (axkLockToggle(), axkUl(XA.fkey(q.r, q.c)));
      undoRedo(false); await new Promise(z => setTimeout(z, 80)); o.ul_undo = XA.txt(q.r, q.c) !== 'TST' + it || XA.txt(q.r, q.c) === ''; const v1 = XA.txt(q.r, q.c); undoRedo(true); await new Promise(z => setTimeout(z, 80)); o.ul_redo = XA.txt(q.r, q.c) !== v1; return o; }, [q, it, base]);
    for (const k in r2) ok(k, r2[k]);
    // sprzątanie: wycofaj wpisy (bez ochrony), zablokuj z powrotem
    const cl = await p.evaluate(async ([q, tk, it]) => { let n = 0; while (XA.txt(q.r, q.c) !== '' && n < 6 && undoStack.length && undoStack[undoStack.length - 1].axkUl) { undoRedo(false); n++; await new Promise(z => setTimeout(z, 40)); } if (protOn(tk)) protToggle(tk); XA.select(q.r, q.c); if (axkUl(XA.fkey(q.r, q.c))) axkLockToggle(); delete S.settings.ulk; save(); return XA.txt(q.r, q.c) === '' && XA.txt(q.r, q.c + 1) === '' && !protOn(tk); }, [q, tk, it]);
    ok('clean', cl);
  }
  // bez ochrony: odblokowanie niczego nie zmienia
  ok('noprot', await p.evaluate(() => { const tk = sheetTabs().find(t => /^y:/.test(t.key)).key; openTab(tk); return !protOn(tk) && !xaRo(); }));
  ok('data', D0 === await D()); ok('ulk_none', await p.evaluate(() => !S.settings.ulk && !S.prot));
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
