// 10.79: Mini wykresy (liniowy, kolumnowy, zysk/strata) – wstawienie przez okno, rysunek w komórce, zmiana liczby = nowy rysunek, Ctrl+Z/Ctrl+Y, Wyczyść, druk bez wykresu, dane nietknięte.
// użycie: node sp79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 10); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 850 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt, S.xfx && Object.keys(S.xfx).length ? S.xfx : null])); const D0 = await D();
  ok('btns', await p.evaluate(() => ['.axkspb', '.axkspc', '.axkspw', '.axkspx'].every(s => document.querySelector(s))));
  const tabs = await p.evaluate(() => sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).map(t => t.key));
  const types = ['line', 'col', 'wl'];
  for (let it = 0; it < N; it++) {
    const tk = tabs[it % tabs.length], ty = types[it % 3];
    const q = await p.evaluate(([tk, it]) => { openTab(tk); const sh = XA.sh(); const nR = XA.nR(), nC = XA.nC(); for (let t = 0; t < 200; t++) { const r = 2 + (it * 13 + t) % (nR - 3), c = 1 + (it * 5 + t) % Math.max(1, nC - 6); if (!XA.fkey(r, c + 5) || [0, 1, 2, 3, 4].some(i => !XA.fkey(r, c + i))) continue; const td = sh.tds[r][c + 5]; if (!td || !td.isConnected || td.classList.contains('axjcf')) continue; XA.select(r, c, r, c + 4); return { r, c, R: XA.rect() }; } return null; }, [tk, it]);
    if (!q || q.R.c1 - q.R.c0 < 1) { ok('pick', false); res.pickinfo = q; continue; }
    // przez okno (wpisane domyślne = komórka obok)
    const btn = { line: '.axkspb', col: '.axkspc', wl: '.axkspw' }[ty]; await p.evaluate(s => document.querySelector(s).click(), btn); await p.waitForTimeout(80);
    const dv = await p.evaluate(() => { const i = document.querySelector('.ov input.inp, .modal input.inp, input.inp:focus'); return i ? i.value : null; }); ok('dlg', !!dv); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    const loc = await p.evaluate(([q]) => { const lc = q.R.c1 + 1; const td = XA.sh().tds[q.R.r0][lc]; const L = (S.settings.spark || []).filter(s => s.tab === curTabKey() && s.loc === XA.fkey(q.R.r0, lc)); return { has: L.length === 1, src: L[0] ? L[0].src.length : 0, ty: L[0] && L[0].type, cls: !!td && td.classList.contains('axksp'), img: td ? td.style.backgroundImage.length : 0, lc }; }, [q]);
    ok('add', loc.has && loc.ty === ty && loc.src === q.R.c1 - q.R.c0 + 1); ok('draw_or_empty', loc.cls || loc.img === 0);
    // zmiana liczby w zakresie → inny rysunek, potem cofnij
    const ch = await p.evaluate(async ([q, lc]) => { const sh = XA.sh(); if (xaRo()) return 'ro'; const td = sh.tds[q.R.r0][lc]; const before = td.style.backgroundImage; const r = q.R.r0, c = q.R.c0; if (sh.tds[r][c].classList.contains('ro')) return 'ro'; const old = XA.txt(r, c); const u0 = undoStack.length; XA.select(r, c); const o0 = parseFloat(String(old).replace(',', '.')) || 0; const ty = td.dataset.axksp || ''; const nums = []; for (let cc = q.R.c0; cc <= q.R.c1; cc++) { const v = parseFloat(String(XA.txt(r, cc)).replace(',', '.')); if (!isNaN(v)) nums.push(v); } const mx = Math.max(...nums, o0), mn = Math.min(...nums, o0); const nv = /win|zysk|wl/i.test(ty) ? (o0 > 0 ? -777 : 777) : (o0 >= mx ? mn - 100000 : mx + 100000); XA.write([[String(nv)]]); /* 28.12: nowa wartość ZAWSZE zmienia kształt wykresu (zysk/strata – znak, linia/kolumny – pozycja min/max); samo +777 przy 2 liczbach dawało identyczny obraz */ await new Promise(z => setTimeout(z, 120)); const after = XA.sh().tds[q.R.r0][lc].style.backgroundImage; if (XA.txt(r, c) === old) { while (undoStack.length > u0) undoRedo(false); return 'ro'; } undoRedo(false); await new Promise(z => setTimeout(z, 120)); return { diff: before !== after && after.length > 0, back: XA.txt(r, c) === old }; }, [q, loc.lc]);
    if (ch !== 'ro') { ok('live', ch.diff); ok('live_undo', ch.back); }
    // druk: bez wykresu
    if (it % 4 === 0) { await p.emulateMedia({ media: 'print' }); const pr = await p.evaluate(lc => { const td = document.querySelector('td.axksp'); return td ? getComputedStyle(td).backgroundImage === 'none' : true; }); ok('print_none', pr); await p.emulateMedia({ media: 'screen' }); }
    // cofnij dodanie → brak; ponów → jest; wyczyść → brak; cofnij wyczyść → jest; potem usuń
    const u = await p.evaluate(async ([q, lc]) => { const k = XA.fkey(q.R.r0, lc); const has = () => (S.settings.spark || []).some(s => s.tab === curTabKey() && s.loc === k); const o = {}; undoRedo(false); await new Promise(z => setTimeout(z, 60)); o.undo = !has() && !XA.sh().tds[q.R.r0][lc].classList.contains('axksp'); undoRedo(true); await new Promise(z => setTimeout(z, 60)); o.redo = has(); XA.select(q.R.r0, lc); axkSparkClear(); await new Promise(z => setTimeout(z, 60)); o.clear = !has() && !XA.sh().tds[q.R.r0][lc].classList.contains('axksp'); undoRedo(false); await new Promise(z => setTimeout(z, 60)); o.clear_undo = has(); delete S.settings.spark; save(); axkSparkApply(); return o; }, [q, loc.lc]);
    for (const k in u) ok(k, u[k]);
  }
  ok('svg_types', await p.evaluate(() => ['line', 'col', 'wl'].every(t => { const s = decodeURIComponent(axkSparkSvg(t, [1, -2, 3, null, 5], 80, 20)); return t === 'line' ? /polyline/.test(s) : /rect/.test(s); }) && axkSparkSvg('line', [null, null], 80, 20) === null));
  ok('a1', await p.evaluate(() => JSON.stringify([axkA1('A1'), axkA1('ab12'), axkA1('1A'), axkA1('')]) === JSON.stringify([{ r: 0, c: 0 }, { r: 11, c: 27 }, null, null])));
  ok('data', D0 === await D()); ok('spark_none', await p.evaluate(() => !S.settings.spark && !document.querySelector('.axksp')));
  console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
