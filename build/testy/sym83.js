// 10.83 MECHANIZM: okno Symbol jak w Excelu – znak wchodzi w miejscu kursora edytowanej kratki (koniec / środek tekstu), bez edycji – dopisuje się na końcu; okno zostaje; Esc zamyka okno, edycja trwa.
// Na kopii w pamięci, zmyślone teksty TST. użycie: node sym83.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => { const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v, info) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k + ':' + JSON.stringify(info || '').slice(0, 160)); };
  const day = await p.evaluate(() => Object.keys(S.sytu).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().pop());
  const cell = async it => p.evaluate(([day, it]) => { openTab('y:' + day); renderSheet(); const sh = SimpleSheet.active; const ri = sh.rows.findIndex((x, i) => x && x.id && !x.hala && !x.lbl && i > 2 + (it % 5)); const ci = sh.cols.findIndex(c => c.k === 'uw'); sh.sel = { r: ri, c: ci }; sh.anchor = { r: ri, c: ci }; sh.render && sh.render(); return { ri, ci, id: sh.rows[ri].id }; }, [day, it]);
  const val = id => p.evaluate(([day, id]) => String(sytuGet(day, { id }, 'uw') || ''), [day, id]);
  const edVal = () => p.evaluate(() => { const a = document.activeElement; return a ? (a.isContentEditable ? a.innerText : a.value) : null; });
  for (let it = 0; it < N; it++) {
    await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.querySelector('.modal-bg'); if (b) b.remove(); });
    // A) edycja, kursor na końcu: „15 m” + ² → „15 m²”
    let c; for (let t = 0; t < 3; t++) { await p.waitForTimeout(t ? 400 : 0); c = await cell(it); await p.evaluate(() => SimpleSheet.active.edit('TST 15 m')); if (await p.waitForFunction(() => { const a = document.activeElement; return a && (a.isContentEditable || (/^(INPUT|TEXTAREA)$/.test(a.tagName))) && !(a.closest && a.closest('.ribbon,header')); }, null, { timeout: 2000 }).then(() => true, () => false)) break; await p.keyboard.press('Escape'); } /* 10.83: start edycji po poprzednim oknie – do 3 prób */ await p.waitForFunction(() => { const a = document.activeElement; return a && (a.isContentEditable || typeof a.value === 'string') && !(a.closest && a.closest('.ribbon,header')); }, null, { timeout: 3000 }).catch(() => { }); await p.waitForTimeout(100);
    { const st = await p.evaluate(() => { const a = document.activeElement; const ok = !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && a.closest && !a.closest('.ribbon,header')); return { ok, tag: a ? a.tagName + '.' + String(a.className).slice(0, 30) : '-', ed: !!SimpleSheet.active.ed, ro: (() => { try { return typeof xaRo === 'function' ? !!xaRo() : null; } catch (e) { return 'err'; } })() }; }); ok('edit_open', st.ok, { ...st, id: String(c.id).replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X'), ri: c.ri }); if (!st.ok) continue; }
    await p.evaluate(() => { const a = document.activeElement; if (a && !a.isContentEditable) a.setSelectionRange(a.value.length, a.value.length); });
    await p.evaluate(() => xrSymbol()); await p.waitForTimeout(250);
    await p.click('[data-symtab="s"]'); await p.dblclick('.xsymc[data-ch="²"]'); await p.waitForTimeout(150);
    ok('end_caret', (await edVal()) === 'TST 15 m²', await edVal()); ok('dialog_stays', await p.evaluate(() => !!document.querySelector('.xsymc')));
    // B) podzbiór Strzałki, Wstaw drugi znak
    await p.click('[data-sym="sub"]'); await p.click('[data-symopt="sub"] >> text=Strzałki'); await p.click('.xsymc[data-ch="→"]'); await p.click('[data-sym="ins"]'); await p.waitForTimeout(150);
    ok('second_insert', (await edVal()) === 'TST 15 m²→', await edVal());
    await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok('esc_closes_dialog', await p.evaluate(() => !document.querySelector('.modal-bg')));
    ok('edit_continues', (await edVal()) === 'TST 15 m²→', await edVal()); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    ok('saved', (await val(c.id)) === 'TST 15 m²→', await val(c.id));
    // C) środek tekstu
    for (let t = 0; t < 3; t++) { await p.waitForTimeout(t ? 400 : 0); c = await cell(it + 1); await p.evaluate(() => SimpleSheet.active.edit('AB CD')); if (await p.waitForFunction(() => { const a = document.activeElement; return a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && !(a.closest && a.closest('.ribbon,header')); }, null, { timeout: 2000 }).then(() => true, () => false)) break; await p.keyboard.press('Escape'); } { const ok2 = await p.evaluate(() => { const a = document.activeElement; return !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName))); }); ok('edit_open', ok2, 'mid'); if (!ok2) continue; } await p.evaluate(() => { const a = document.activeElement; if (a && !a.isContentEditable) a.setSelectionRange(2, 2); });
    await p.evaluate(() => xrSymbol()); await p.waitForTimeout(250); await p.click('[data-symtab="z"]'); await p.dblclick('.xsyms[data-ch="°"]'); await p.waitForTimeout(150);
    ok('mid_caret', (await edVal()) === 'AB° CD', await edVal()); await p.click('[data-sym="close"]'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    ok('mid_saved', (await val(c.id)) === 'AB° CD', await val(c.id));
    // D) bez edycji – dopisek na końcu
    c = await cell(it + 2); await p.evaluate(([day, id]) => { const D = S.sytu[day]; D[id] = { ...(D[id] || {}), uw: 'TST X1' }; renderSheet(); }, [day, c.id]); await cell(it + 2);
    await p.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); xrSymbol(); }); await p.waitForTimeout(250);
    await p.click('[data-sym="code"]'); await p.fill('[data-sym="code"]', '00B3'); await p.keyboard.press('Tab'); await p.waitForTimeout(150); await p.click('[data-sym="ins"]'); await p.waitForTimeout(200);
    ok('noedit_append', (await edVal()) === 'TST X1³', await edVal()); await p.keyboard.press('Escape'); await p.waitForTimeout(100); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    ok('noedit_saved', (await val(c.id)) === 'TST X1³', await val(c.id));
    ok('recent', await p.evaluate(() => (S.settings.symRecent || [])[0] === '³'));
  }
  res.errs = errs.slice(0, 3); if (errs.length) ok('no_errors', false, errs[0]); console.log(JSON.stringify(res)); await b.close(); })();
