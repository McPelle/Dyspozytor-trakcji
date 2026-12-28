// 10.78: autouzupełnianie w arkuszach (Dane → Autouzupełnianie): wył. = pisanie jak dotąd; wł. = dopisuje jedyny pasujący wpis z kolumny, Enter przyjmuje, Ctrl+Z cofa. Dane nietknięte po cofnięciu. użycie: node ac78.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 20); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D0 = await p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt]));
  ok('btn', await p.evaluate(() => !!document.querySelector('.axjacb')));
  const tabs = await p.evaluate(() => sheetTabs().filter(t => /^(y:|f:)/.test(t.key)).slice(0, 3).map(t => t.key));
  for (let it = 0; it < N; it++) { const on = it % 2 === 0;
    const q = await p.evaluate(([tk, on, it]) => { S.settings.acInline = on; openTab(tk); const sh = XA.sh(); if (!sh) return null;
      // kolumna bez własnej listy, wpis z unikalnym początkiem (3 znaki) + pusta komórka w tej kolumnie
      for (let k = 0; k < sh.cols.length; k++) { const c = (k + it) % sh.cols.length; const col = sh.cols[c]; if (!col || col.ac || col.list || c === 0) continue;
        const T = sh.rows.map(rw => { try { return String(ssCellTxt(sh, rw, col) || ''); } catch (e) { return ''; } });
        const empty = T.findIndex((t, r) => !t && sh.rows[r] && !sh.rows[r]._sum && !sh.rows[r]._new && sh.tds[r] && sh.tds[r][c] && !sh.tds[r][c].classList.contains('ro')); if (empty < 0) continue;
        for (const t of T) { if (t.length < 5 || !/^[A-Za-z0-9]{3}/.test(t)) continue; const pre = t.slice(0, 3).toLowerCase(); const m = new Set(T.filter(x => x.length > 3 && x.toLowerCase().startsWith(pre))); if (m.size === 1) { XA.select(empty, c); return { c, r: empty, pre: t.slice(0, 3), full: t }; } } }
      return null; }, [tabs[it % tabs.length], on, it]);
    if (!q) { ok('nocase', true); continue; }
    const ro = await p.evaluate(() => !!xaRo()); if (ro) { ok('ro', true); continue; }
    const bx = await p.evaluate(q => { const td = XA.sh().tds[q.r][q.c]; td.scrollIntoView({ block: 'center', inline: 'center' }); const b = td.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, q); await p.mouse.click(bx[0], bx[1]); await p.waitForTimeout(60);
    await p.keyboard.type(q.pre, { delay: 15 }); await p.waitForTimeout(60);
    const v = await p.evaluate(() => { const i = document.querySelector('#sheethost input.editor'); return i ? [i.value, i.selectionStart, i.selectionEnd] : null; });
    if (!v) { ok('editor', false); continue; }
    const m = await p.evaluate(() => { const sh = SimpleSheet.active, ed = sh.ed; if (!ed) return []; const typed = ed.inp.value.slice(0, ed.inp.selectionStart); const lo = typed.toLocaleLowerCase('pl'); const s = new Set(); sh.rows.forEach(rw => { if (rw === ed.row) return; const t = String(ssCellTxt(sh, rw, ed.col) || ''); if (t.length > typed.length && t.toLocaleLowerCase('pl').startsWith(lo)) s.add(t); }); return [...s]; });
    const want = on && m.length === 1 ? m[0] : q.pre; q.full = want;
    if (on) ok(m.length === 1 ? 'ac_on' : 'ac_on_many_none', v[0] === want && (m.length !== 1 || (v[1] === 3 && v[2] === want.length))); else ok('ac_off', v[0] === q.pre);
    await p.keyboard.press('Enter'); await p.waitForTimeout(80);
    const got = await p.evaluate(q => XA.txt(q.r, q.c), q); ok(on ? 'enter_on' : 'enter_off', got === q.full || got.toUpperCase() === q.full.toUpperCase());
    await p.evaluate(() => undoRedo(false)); await p.waitForTimeout(60); ok('undo', await p.evaluate(q => XA.txt(q.r, q.c) === '', q));
  }
  await p.evaluate(() => { delete S.settings.acInline; }); ok('data', D0 === await p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt])));
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
