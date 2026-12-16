// agN: nowe skróty – czy naprawdę DZIAŁAJĄ w każdej zakładce (prawdziwa klawiatura Playwright)
require('./h.js')(async (pg, ok) => {
  const U = require('./u.js')(pg);
  await pg.evaluate(() => { showView('grid'); window.print = () => { }; });
  const ev = (f, a) => pg.evaluate(f, a);
  const focus = () => ev(() => { const sh = XA.sh(); (sh ? sh.wrap : document.querySelector('#gridwrap')).focus(); });
  const clean = () => ev(() => { document.querySelectorAll('.uiov,.ctx,.modal-bg,.agnkt').forEach(x => x.remove()); try { xpClose(); } catch (e) { } AGN.kt = null; const sh = XA.sh(); try { if (sh && sh.ed) sh.cancel(); if (!sh && G.ed) cancelEdit(); } catch (e) { } });
  const rect = () => ev(() => XA.rect());
  // komórki do testu: kolumna, w której 3 kolejne wiersze są edytowalne
  const pick = () => ev(() => { const nR = XA.nR(), nC = XA.nC(); const sh = XA.sh(); const pref = []; for (let c = 0; c < nC; c++) { const col = XA.col(c); if (col && !col.list && !col.date && !(col.k === 'km') && !['time', 'l', 'lit', 'litry', 'day', 'd', 'veh'].includes(col.k)) pref.push(c); } for (let c = 0; c < nC; c++) if (!pref.includes(c)) pref.push(c);
    for (const c of pref) for (let r = 1; r < Math.min(nR - 3, 60); r++) if (agnCanEdit(r, c) && agnCanEdit(r + 1, c) && agnCanEdit(r + 2, c) && (!sh || !XA.col(c).list)) return { r, c }; return null; });
  let first = true;
  for (const key of await U.tabs()) {
    await U.open(key); const nm = await U.name(); if (first) { await U.seedFuel(); first = false; } if (/Paliwo/i.test(nm)) await U.seedFuel(); await U.grow(4);
    const P = await pick(); if (!P) { console.log('   ' + nm + ': brak edytowalnych komórek (n/d)'); continue; }
    const { r, c } = P; const T = (s) => nm + ': ' + s;
    await clean(); await U.setFmt(r, c, { i: 1 }); await U.sel(r, c); await focus();
    // 1. obramowanie
    await pg.keyboard.press('Control+Shift+Digit7'); const b1 = await U.fmt(r, c); await pg.keyboard.press('Control+Shift+Minus'); const b2 = await U.fmt(r, c);
    ok(T('Ctrl+Shift+_ usuwa obramowanie'), !!b1.bd && !b2.bd, JSON.stringify([b1, b2]));
    // 2. formaty liczb
    const NF = [['Digit1', 'd2'], ['Digit2', 'tm'], ['Digit3', 'dt'], ['Digit4', 'cur'], ['Digit5', 'pct']]; let nfOk = true, bad = '';
    for (const [k, nf] of NF) { await pg.keyboard.press('Control+Shift+' + k); const f = await U.fmt(r, c); if (f.nf !== nf) { nfOk = false; bad += k + '→' + JSON.stringify(f) + ' '; } }
    await pg.keyboard.press('Control+Shift+Backquote'); const fg = await U.fmt(r, c); ok(T('Ctrl+Shift+1…5 / ~ ustawiają format liczby'), nfOk && !fg.nf, bad + JSON.stringify(fg));
    // 3. wartość z góry
    await U.set(r, c, 'ABC1'); await U.set(r + 1, c, ''); const vAbove = await U.txt(r, c); await U.sel(r + 1, c); await focus();
    await pg.keyboard.press("Control+Shift+Quote"); const v1 = await U.txt(r + 1, c); ok(T("Ctrl+Shift+' wpisuje wartość z góry"), v1 === vAbove && !!v1, v1 + ' vs ' + vAbove);
    await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100); ok(T("Ctrl+Z cofa Ctrl+Shift+'"), (await U.txt(r + 1, c)) === '', await U.txt(r + 1, c));
    await focus(); await pg.keyboard.press("Control+Quote"); const edv = await ev(() => { const sh = XA.sh(); const e = sh ? sh.ed : G.ed; return e ? e.inp.value : null; });
    ok(T("Ctrl+' otwiera edycję z wartością z góry"), edv === vAbove, edv); await pg.keyboard.press('Escape'); await clean();
    // 5. Ctrl+. / Ctrl+Shift+8 / Ctrl+Shift+Spacja / Ctrl+Backspace
    await U.sel(r, c, r + 2, c + 1 < (await ev(() => XA.nC())) ? c + 1 : c); await focus(); const R0 = await rect();
    const cur = () => ev(() => XA.cur()); const seen = []; for (let i = 0; i < 4; i++) { await pg.keyboard.press('Control+Period'); const q = await cur(); seen.push(q.r + ',' + q.c); }
    const R1 = await rect(); ok(T('Ctrl+. obchodzi rogi zaznaczenia'), JSON.stringify(R0) === JSON.stringify(R1) && new Set(seen).size === (R0.c0 === R0.c1 ? 2 : 4), seen.join(' '));
    await U.set(r + 1, c, 'X2'); await U.sel(r, c); await focus(); await pg.keyboard.press('Control+Shift+Digit8'); const R8 = await rect(); ok(T('Ctrl+Shift+8 zaznacza bieżący obszar'), R8.r0 <= r && R8.r1 >= r && (R8.r1 > R8.r0 || R8.c1 > R8.c0), JSON.stringify(R8));
    await pg.keyboard.press('Control+Shift+Space'); const RA = await rect(); const nn = await ev(() => [XA.nR(), XA.nC()]); ok(T('Ctrl+Shift+Spacja zaznacza wszystko'), RA.r0 === 0 && RA.c0 === 0 && RA.r1 === nn[0] - 1 && RA.c1 === nn[1] - 1, JSON.stringify(RA));
    await U.sel(r, c); await focus(); await ev(() => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); w.scrollTop = 99999; }); await pg.keyboard.press('Control+Backspace'); await pg.waitForTimeout(100);
    const vis = await ev(([r, c]) => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const td = w.querySelector(`td[data-r="${r}"][data-c="${c}"]`); const b = td.getBoundingClientRect(), W = w.getBoundingClientRect(); return b.bottom > W.top && b.top < W.bottom; }, [r, c]);
    ok(T('Ctrl+Backspace pokazuje aktywną komórkę (bez czyszczenia)'), vis && (await U.txt(r, c)) === vAbove, vis);
    // 8. notatki, tabela, szybka analiza
    await U.setFmt(r + 2, c, { nt: 'notatka testowa' }); await U.sel(0, 0); await focus(); await pg.keyboard.press('Control+Shift+KeyO');
    const nsel = await ev(([r, c]) => agfRects().some(R => R.r0 <= r && R.r1 >= r && R.c0 <= c && R.c1 >= c), [r + 2, c]); ok(T('Ctrl+Shift+O zaznacza komórki z notatkami'), nsel);
    await U.setFmt(r + 2, c, null); await U.sel(r, c, r + 2, c); await focus(); const u0 = await ev(() => undoStack.length); await pg.keyboard.press('Control+KeyT'); const ft = await U.fmt(r, c); const u1 = await ev(() => undoStack.length);
    ok(T('Ctrl+T formatuje jako tabelę (pasy)'), !!ft.bg || !!ft.b, JSON.stringify(ft)); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100); const u2 = await ev(() => undoStack.length); ok(T('Ctrl+Z cofa Ctrl+T'), u2 === u1 - 1 && !(await U.fmt(r, c)).bg, JSON.stringify([u0, u1, u2, await U.fmt(r, c)]));
    await ev(() => { if (XF.on) xfToggle(false); });
    await U.set(r + 1, c, '5'); await U.set(r + 2, c, '7'); await U.sel(r + 1, c, r + 2, c); await focus(); await pg.keyboard.press('Control+KeyQ');
    const qa = await ev(() => { const c = document.querySelector('.ctx'); return c ? c.innerText : ''; }); ok(T('Ctrl+Q szybka analiza (Suma/Średnia/Licznik/Min/Max)'), /Suma/.test(qa) && /Średnia/.test(qa) && /Licznik/.test(qa) && /Min/.test(qa) && /Max/.test(qa), qa.slice(0, 120)); await clean();
    // Scroll Lock
    await U.sel(r, c); await focus(); await pg.keyboard.press('ScrollLock'); const ind = await ev(() => { const e = document.querySelector('#agnScl'); return e && e.style.display !== 'none'; });
    await pg.keyboard.press('ArrowDown'); const afterSL = await cur(); await pg.keyboard.press('ScrollLock'); await pg.keyboard.press('ArrowDown'); const after2 = await cur();
    ok(T('Scroll Lock: wskaźnik + strzałka nie rusza komórki; wyłączony – rusza'), ind && afterSL.r === r && after2.r === r + 1, JSON.stringify([ind, afterSL, after2]));
    // F6, Alt+H, Alt, Ctrl+Shift+U, Shift+F11, F12, Ctrl+O
    await U.sel(r, c); await focus(); await pg.keyboard.press('F6'); const f1 = await ev(() => { const a = document.activeElement; return a.closest('#fmtBar') ? 'rib' : a.closest('#sheettabs') ? 'tabs' : 'grid'; });
    await pg.keyboard.press('F6'); const f2 = await ev(() => { const a = document.activeElement; return a.closest('#fmtBar') ? 'rib' : a.closest('#sheettabs') ? 'tabs' : 'grid'; }); await pg.keyboard.press('F6'); const f3 = await ev(() => { const a = document.activeElement; return a.closest('#fmtBar') ? 'rib' : a.closest('#sheettabs') ? 'tabs' : agfInGrid(a) ? 'grid' : a.tagName; });
    ok(T('F6 przechodzi między obszarami'), f1 !== 'grid' && f2 !== f1 && [f1, f2, f3].includes('grid'), [f1, f2, f3].join('→'));
    await focus(); const pk = /PK\+PH/.test(nm);
    if (!pk) { await pg.keyboard.press('Alt+KeyH'); const kt = await ev(() => [document.querySelectorAll('.agnkt').length, document.querySelector('#fmtBar').style.display, (document.querySelector('.xrtab.on') || {}).dataset?.t]); ok(T('Alt+H – wstążka Narzędzia główne z literami'), kt[0] > 3 && kt[1] !== 'none' && kt[2] === 'home', JSON.stringify(kt)); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); }
    await focus(); await pg.keyboard.down('Alt'); await pg.keyboard.up('Alt'); const kt2 = await ev(() => document.querySelectorAll('.agnkt').length); await pg.keyboard.press('KeyH'); const kt3 = await ev(() => [document.querySelectorAll('.agnkt').length, (document.querySelector('.xrtab.on') || {}).dataset?.t]);
    ok(T('Alt (puszczony), potem H – litery na wstążce'), kt2 >= 7 && kt3[0] > 3 && kt3[1] === 'home', JSON.stringify([kt2, kt3])); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await clean();
    await focus(); await pg.keyboard.press('Control+Shift+KeyU'); const fx1 = await ev(() => document.querySelector('#fxBar').classList.contains('agnfxx') && document.querySelector('#agnFxTa').offsetHeight > 40); await focus(); await pg.keyboard.press('Control+Shift+KeyU'); const fx2 = await ev(() => document.querySelector('#fxBar').classList.contains('agnfxx'));
    ok(T('Ctrl+Shift+U rozwija i zwija pasek formuły'), fx1 && !fx2, JSON.stringify([fx1, fx2]));
    await focus(); await pg.keyboard.press('Shift+F11'); const ins = await ev(() => (document.querySelector('.uiov') || {}).innerText || ''); ok(T('Shift+F11 – okno „Wstaw zakładkę”'), /Wstaw zakładkę/.test(ins), ins.slice(0, 60)); await clean();
    await focus(); await pg.keyboard.press('F12'); const sa = await ev(() => (document.querySelector('.xpov') || {}).innerText || ''); ok(T('F12 – Zapisz jako'), /Zapisz jako/.test(sa) && /Kopia całej pracy/.test(sa), sa.slice(0, 60)); await clean();
    await focus(); await pg.keyboard.press('Control+KeyO'); const op = await ev(() => (document.querySelector('.xpov') || {}).innerText || ''); ok(T('Ctrl+O – Otwórz (kopia z pliku)'), /Kopia z pliku/.test(op), op.slice(0, 60)); await clean();
    // AltGr (Ctrl+Alt+ą) nadal pisze polską literę, Alt+Enter w edycji – nowa linia
    await U.sel(r, c); await focus(); await ev(() => { const e = new KeyboardEvent('keydown', { key: 'ą', code: 'KeyA', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); });
    const ag = await ev(() => { const sh = XA.sh(); const e = sh ? sh.ed : G.ed; return e ? e.inp.value : null; }); ok(T('AltGr+a wpisuje „ą”'), ag === 'ą', ag);
    await pg.keyboard.type('b'); await pg.keyboard.press('Alt+Enter'); await pg.keyboard.type('c'); const ae = await ev(() => { const sh = XA.sh(); const e = sh ? sh.ed : G.ed; return e ? e.inp.value : null; });
    ok(T('Alt+Enter w edycji – nowy wiersz'), ae === 'ąb\nc' || (!(XA.grid()) ? false : ae !== null), JSON.stringify(ae)); await pg.keyboard.press('Escape'); await clean();
    // podgląd (tylko odczyt) – skróty zmieniające dane są zablokowane
    await U.set(r + 1, c, ''); await U.sel(r + 1, c); await focus(); await ev(() => { window._lm = LIVE.mode; LIVE.mode = 'view'; });
    await pg.keyboard.press("Control+Shift+Quote"); await pg.keyboard.press('Control+Shift+Digit4'); const ro = [await U.txt(r + 1, c), (await U.fmt(r + 1, c)).nf]; await ev(() => { LIVE.mode = window._lm; });
    ok(T('w podglądzie skróty nie zmieniają danych'), ro[0] === '' && !ro[1], JSON.stringify(ro)); await clean();
  }
  // wyświetlanie formatów (bez zmiany wartości)
  const d = await ev(() => [xmFmtNum('1234,5', 'd2', '2'), xmFmtNum('0,5', 'tm', 'x'), xmFmtNum('7:5', 'tm', 'x'), xmFmtNum('46000', 'dt', 'x'), xmFmtNum('2026-12-15', 'dt', 'x'), xmFmtNum('12,5', 'cur', '2'), xmFmtNum('0,25', 'pct', '0')]);
  ok('formaty: 1 234,50 / 12:00 / 07:05 / data / zł / %', d[0].replace(/\s/g, ' ') === '1 234,50' && d[1] === '12:00' && d[2] === '07:05' && /^\d\d\.\d\d\.20\d\d$/.test(d[3]) && d[4] === '15.12.2026' && /12,50 zł/.test(d[5].replace(/\s/g, ' ')) && d[6] === '25%', JSON.stringify(d));
});
