// 10.79: komentarze z odpowiedziami (wątek, odpowiedź, rozwiąż, usuń, Ctrl+Z), Okno czujki, Szacuj formułę. Dane nietknięte. użycie: node xk79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 850 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt, S.xfx && Object.keys(S.xfx).length ? S.xfx : null])); const D0 = await D();
  await p.evaluate(() => { S.settings.cthMe = 'TESTOWY'; });
  ok('btns', await p.evaluate(() => !!document.querySelector('.axkcb') && !!document.querySelector('.axkeb') && !!document.querySelector('.axkwb')));
  const tabs = await p.evaluate(() => ['p:' + S.prace[0].id, ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 3).map(t => t.key)]);
  const pub = async (txt) => { await p.waitForSelector('.axkta', { timeout: 3000 }); await p.fill('.axkta', txt); await p.click('.modal .foot .btn.pri'); await p.waitForTimeout(60); };
  for (let it = 0; it < N; it++) {
    const q = await p.evaluate(([tk, it]) => { openTab(tk); if (!XA.ok()) return null; const nR = XA.nR(), nC = XA.nC(); for (let t = 0; t < 40; t++) { const r = (it * 7 + t * 3) % nR, c = (it * 3 + t) % nC; let k; try { k = XA.fkey(r, c); } catch (e) { } if (k) { XA.select(r, c); return { r, c, k }; } } return null; }, [tabs[it % tabs.length], it]);
    if (!q) continue; const curTk = tabs[it % tabs.length].slice(0, 2); if (await p.evaluate(() => !!xaRo())) { ok('ro', true); continue; }
    await p.evaluate(() => axkDlg()); await pub('Sprawdzić jutro ' + it);
    const a = await p.evaluate(q => { const x = S.cth && S.cth[q.k]; const T = XA.sh() ? XA.sh().tds : G.tds; const td = T[q.r] && T[q.r][q.c]; return { n: x ? x.th.length : 0, a: x && x.th[0].a, mark: !!td && td.classList.contains('axkth') }; }, q);
    ok('th_new', a.n === 1 && a.a === 'TESTOWY'); ok('th_mark', a.mark);
    await p.evaluate(() => axkDlg()); await pub('Odpowiedź ' + it); ok('th_reply', await p.evaluate(q => S.cth[q.k].th.length === 2, q));
    await p.evaluate(() => axkDlg()); await p.waitForTimeout(40); await p.locator('.modal .foot .btn', { hasText: 'Rozwiąż' }).click(); await p.waitForTimeout(50); ok('th_resolve', await p.evaluate(q => !!S.cth[q.k].ok, q));
    // dymek
    const bx = await p.evaluate(q => { const T = XA.sh() ? XA.sh().tds : G.tds; const td = T[q.r][q.c]; const wr = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); td.scrollIntoView({ block: 'center', inline: 'center' }); let b = td.getBoundingClientRect(); let e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (e !== td && !td.contains(e)) { wr.scrollLeft = 0; td.scrollIntoView({ block: 'center', inline: 'nearest' }); b = td.getBoundingClientRect(); } return [b.left + b.width / 2, b.top + b.height / 2]; }, q);
    await p.mouse.move(bx[0], bx[1]); await p.waitForTimeout(60); { const tp = await p.evaluate(([x, y, q]) => { const t = document.querySelector('.axktip'); const e = document.elementFromPoint(x, y); const T = XA.sh() ? XA.sh().tds : G.tds; const tq = T[q.r][q.c]; return [!!t && /TESTOWY/.test(t.textContent), e ? e.tagName + '.' + String(e.className).slice(0, 40) + ' ' + !!e.closest('td.axkth') + ' same=' + (e === tq) + ' tqmark=' + tq.classList.contains('axkth') + ' tqconn=' + tq.isConnected + ' e.rc=' + e.dataset.r + ',' + e.dataset.c + ' q=' + q.r + ',' + q.c : 'none']; }, [bx[0], bx[1], q]); ok('th_tip', tp[0]); if (!tp[0]) (res.tipw = res.tipw || []).push(tp[1] + ' ' + curTk); }
    await p.mouse.move(5, 5);
    for (let u = 0; u < 3; u++) await p.evaluate(() => undoRedo(false)); await p.waitForTimeout(40);
    ok('th_undo', await p.evaluate(q => !(S.cth && S.cth[q.k]), q)); await p.evaluate(() => undoRedo(true)); ok('th_redo', await p.evaluate(q => !!(S.cth && S.cth[q.k]) && S.cth[q.k].th.length === 1, q));
    await p.evaluate(() => axkDlg()); await p.waitForTimeout(40); await p.locator('.modal .foot .btn', { hasText: 'Usuń wątek' }).click(); await p.waitForTimeout(40); ok('th_del', await p.evaluate(q => !(S.cth && S.cth[q.k]), q));
    await p.evaluate(() => undoRedo(false)); ok('th_del_undo', await p.evaluate(q => !!(S.cth && S.cth[q.k]), q)); await p.evaluate(() => { undoRedo(false); }); ok('th_clean', await p.evaluate(() => !S.cth));
    // menu komórki
    if (it % 3 === 0) { const has = await p.evaluate(q => { const T = XA.sh() ? XA.sh().tds : G.tds; const td = T[q.r][q.c]; const b = td.getBoundingClientRect(); td.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b.left + 3, clientY: b.top + 3, button: 2 })); const ok = [...document.querySelectorAll('.ctx .it')].some(e => /Komentarz z odpowiedziami/.test(e.textContent)); closeContext(); return ok; }, q); ok('th_menu', has); }
  }
  // Okno czujki: dodaj komórkę, zmiana wartości → okno pokazuje nową wartość, Ctrl+Z wraca
  for (let it = 0; it < Math.max(3, N / 2); it++) {
    const q = await p.evaluate(([tk, it]) => { openTab(tk); if (!XA.ok() || xaRo()) return null; const sh = XA.sh(); for (let t = 0; t < 60; t++) { const r = 1 + (it * 5 + t) % (XA.nR() - 1), c = 1 + (it + t) % (XA.nC() - 1); let k; try { k = XA.fkey(r, c); } catch (e) { } const td = (sh ? sh.tds : G.tds)[r][c]; if (k && td && !td.classList.contains('ro') && XA.txt(r, c) === '') { XA.select(r, c); return { r, c, k }; } } return null; }, [tabs[1 + it % 3], it]);
    if (!q) { ok('w_skip', true); continue; }
    await p.evaluate(() => { axkWatchShow(true); axkWatchAdd(); }); await p.waitForTimeout(60);
    ok('w_add', await p.evaluate(q => S.settings.watch.some(x => x.k === q.k) && !!document.getElementById('axkwatch'), q));
    const wrote = await p.evaluate(q => { XA.select(q.r, q.c); XA.write([['ZMYSLONY' + q.r]]); return XA.txt(q.r, q.c); }, q); await p.waitForTimeout(300);
    if (wrote) ok('w_live', await p.evaluate(q => [...document.querySelectorAll('#axkwatch td.v')].some(td => td.textContent === XA.txt(q.r, q.c)), q)); else ok('w_nowrite', true);
    if (wrote) { await p.evaluate(() => undoRedo(false)); await p.waitForTimeout(300); ok('w_undo', await p.evaluate(q => XA.txt(q.r, q.c) === '', q)); }
    await p.evaluate(() => { S.settings.watch = []; axkWatchShow(false); });
  }
  // Szacuj formułę
  const tgt = await p.evaluate(() => { const tk = sheetTabs().find(t => /^y:/.test(t.key)).key; openTab(tk); const sh = XA.sh(); for (let t = 0; t < 80; t++) { const r = 2 + t % (XA.nR() - 3), c = 2 + (t * 7) % (XA.nC() - 3); const td = sh.tds[r][c]; if (XA.fkey(r, c) && td && !td.classList.contains('ro') && XA.txt(r, c) === '') { XA.select(r, c); return { r, c, k: XA.fkey(r, c) }; } } return null; });
  let ev = null; if (tgt) { await p.keyboard.type('=SUMA(1;2)*2+POTĘGA(2;3)', { delay: 10 }); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    ev = await p.evaluate(async q => { const has = !!(S.xfx && S.xfx[q.k]); XA.select(q.r, q.c); axkEval(); const st = AXK.steps || []; closeModal(); undoRedo(false); await new Promise(z => setTimeout(z, 200)); return { has, shown: XA.txt(q.r, q.c), st, back: !(S.xfx && S.xfx[q.k]) }; }, tgt); }
  ok('ev_ok', !!ev && ev.has && ev.st[0] === '=SUMA(1;2)*2+POTĘGA(2;3)' && ev.st[ev.st.length - 1] === '=14' && ev.st.length >= 4); ok('ev_undo', !!ev && ev.back);
  const D1 = await D(); ok('data', D0 === D1); if (D0 !== D1) { const a = JSON.parse(D0), b2 = JSON.parse(D1); res.ddiff = a.map((x, i) => JSON.stringify(x) === JSON.stringify(b2[i]) ? 0 : 1); try { const A = a[1] || {}, B = b2[1] || {}; const ks = []; const walk = (x, y, pth) => { if (ks.length > 4) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], pth + '.' + k); } else ks.push(pth + ' ' + JSON.stringify(x === undefined ? 'UNDEF' : x).slice(0, 20) + '→' + JSON.stringify(y === undefined ? 'UNDEF' : y).slice(0, 20)); }; walk(A, B, 'sy'); res.dkeys = ks.map(s => s.replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X')); } catch (e) { } } ok('cth_none', await p.evaluate(() => !S.cth));
  console.log(JSON.stringify({ ...res, ev: ev && ev.st, errs })); await b.close(); })();
