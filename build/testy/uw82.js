// 10.82 MECHANIZM (film IMG_8295): długie Uwagi w Sytuacji – pole edycji zawija w kratce (nic za prawym brzegiem), dwuklik w słowo = kursor w tym słowie,
// pasek fx: dopisana spacja trafia do kratki, formatowanie fragmentu (czerwony) zostaje; bez formatowania – też zawija; Esc nic nie zmienia.
// Na kopii w pamięci, tekst zmyślony. użycie: node uw82.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const esc = async () => { for (let w = 0; w < 10 && await p.evaluate(() => !!document.querySelector('.modal-bg')); w++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } await p.evaluate(() => { for (const m of document.querySelectorAll('.modal-bg')) m.remove(); }); };
  await esc();
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k); };
  const tab = await p.evaluate(() => sheetTabs().filter(t => /^y:/.test(t.key)).map(t => t.key).pop()); await p.evaluate(k => openTab(k), tab); await p.waitForTimeout(800);
  const T1 = 'ZDEMONTOWANO MODUŁ KOMUNIKACYJNY MKS DO NAPRAWY', T2 = 'DN. 30.12.2026 GODZ.10 WZORCOWANIE WINDY-TDT', TXT = T1 + ' ' + T2;
  const ids = await p.evaluate(() => { const sh = XA.sh(); return sh.rows.filter(r => r.id && !r.lbl && !r.hala && sh.canEdit(r, sh.cols.find(c => c.k === 'uw'))).map(r => r.id).slice(0, 40); });
  for (let it = 0; it < N; it++) { const ID = ids[(it * 7) % ids.length]; const rich = it % 2 === 0;
    const a = await p.evaluate(([ID, TXT, T1, rich]) => { const sh = XA.sh(); const R = sh.rows.findIndex(r => r.id === ID), C = sh.cols.findIndex(c => c.k === 'uw'); sh.sel = { r: R, c: C, ar: R, ac: C }; sh.edit(TXT); sh.commit();
      const k = sh.fmtKey(sh.rows[R], sh.cols[C]); const f = { ...(S.fmt[k] || {}) }; delete f.rt; if (rich) f.rt = { [TXT]: [[T1.length + 1, TXT.length, { fc: '#c00000' }]] }; S.fmt[k] = f; save(); sh.render();
      const s2 = XA.sh(); const td = s2.tds[R][C]; td.scrollIntoView({ block: 'center' }); const q = td.getBoundingClientRect(); return { R, C, k, x: q.left, y: q.top, w: q.width, h: q.height }; }, [ID, TXT, T1, rich]);
    await p.waitForTimeout(250);
    // dwuklik w słowo „WZORCOWANIE”
    const pt = await p.evaluate(({ R, C }) => { const td = XA.sh().tds[R][C]; const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.nodeValue.indexOf('WZORCOWANIE'); if (i >= 0) { const rg = document.createRange(); rg.setStart(n, i + 3); rg.setEnd(n, i + 4); const q = rg.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; } } return null; }, a);
    ok('word_visible_in_cell', !!pt); if (!pt) continue;
    await p.mouse.dblclick(pt.x, pt.y); await p.waitForTimeout(350);
    const e = await p.evaluate(TXT => { const a = document.activeElement; const r = a.getBoundingClientRect(); let caret = -1; try { if (a.isContentEditable) { const s = getSelection(); const rg = document.createRange(); rg.setStart(a, 0); rg.setEnd(s.anchorNode, s.anchorOffset); caret = rg.toString().length; } else caret = a.selectionStart; } catch (er) { }
      return { ce: a.isContentEditable, right: r.right, vw: document.documentElement.clientWidth, h: r.height, caret, wi: TXT.indexOf('WZORCOWANIE') }; }, TXT);
    ok('editor_wraps', e.ce && e.right <= e.vw + 1 && e.h > a.h * 0.9);
    ok('caret_at_click', e.caret >= e.wi && e.caret <= e.wi + 11);
    /* 10.82: strzałki w polu edycji – kursor chodzi po tekście (←→ znak, ↑↓ linia), pole zostaje otwarte */
    const cp = () => p.evaluate(() => { const a = document.activeElement; if (!a || !a.isContentEditable) return { open: !!(a && a.classList && a.classList.contains('editor')), c: a && a.selectionStart }; const s = getSelection(); const rg = document.createRange(); rg.setStart(a, 0); rg.setEnd(s.anchorNode, s.anchorOffset); return { open: true, c: rg.toString().length }; });
    const c0 = await cp(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); const c1 = await cp(); await p.keyboard.press('ArrowRight'); const c2 = await cp();
    await p.keyboard.press('ArrowUp'); const c3 = await cp(); await p.keyboard.press('ArrowDown'); const c4 = await cp();
    ok('arrow_left', c1.open && c1.c === c0.c - 2); ok('arrow_right', c2.open && c2.c === c1.c + 1); ok('arrow_up_line', c3.open && c3.c < c2.c - 5); ok('arrow_down_line', c4.open && c4.c > c3.c + 5);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const v1 = await p.evaluate(({ R, k }) => ({ v: sytuGet(curTabKey().slice(2), XA.sh().rows[R], 'uw'), rt: JSON.stringify((S.fmt[k] || {}).rt || null) }), a); ok('esc_no_change', v1.v === TXT);
    // pasek fx: spacja przed „-TDT”
    await p.mouse.click(a.x + 8, a.y + 8); await p.waitForTimeout(250); /* 10.82 ZESTAW pkt 61: okno/dymek nad paskiem fx – zamknij i ponów (do 3×), przyczyna do errs */ for (let t = 0; ; t++) { try { await p.click('#fxInp', { timeout: 6000 }); break; } catch (e) { const w = await p.evaluate(() => { const r = document.querySelector('#fxInp').getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el ? (el.id || el.className || el.tagName).toString().slice(0, 60) : '?'; }); if (t >= 2) throw new Error('fx zasłonięty: ' + w); for (let w2 = 0; w2 < 5 && await p.evaluate(() => !!document.querySelector('.modal-bg')); w2++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } await p.waitForTimeout(800); } } await p.keyboard.press('End'); for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowLeft'); await p.keyboard.type(' '); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
    const v2 = await p.evaluate(({ R, k }) => ({ v: sytuGet(curTabKey().slice(2), XA.sh().rows[R], 'uw'), rt: (S.fmt[k] || {}).rt || null }), a);
    ok('fx_space', v2.v === TXT.slice(0, -4) + ' ' + TXT.slice(-4)); if (rich) ok('fx_keeps_red', !!(v2.rt && v2.rt[v2.v] && JSON.stringify(v2.rt[v2.v]).includes('#c00000')));
    await esc(); }
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
