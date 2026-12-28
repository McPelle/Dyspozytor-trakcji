// 10.79: Szybka analiza (Ctrl+Q) – nowe karty (paski, skala, ikony, wykresy, mini wykresy, fragmentator, wyszukiwanie) i stare pozycje bez zmian;
// Inteligentne wyszukiwanie (adres Wikipedii, bez sieci w teście); Z tekstu/CSV (zmyślony plik, separator, cudzysłowy, wstawienie od komórki, Ctrl+Z); dane nietknięte.
// użycie: node qa79.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs'); const os = require('os'); const path = require('path');
(async () => { const N = +(process.argv[4] || 5); const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1500, height: 850 } }); const p = await ctx.newPage(); await ctx.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 10 && res.ex.push(k); };
  const D = () => p.evaluate(() => JSON.stringify([S.prace, S.sy, S.pkph, S.lk, S.fmt, S.xfx && Object.keys(S.xfx).length ? S.xfx : null, S.settings.cfx || null, S.settings.spark || null])); const D0 = await D();
  ok('btns', await p.evaluate(() => !!document.querySelector('.axksmb') && !!document.querySelector('.axkcsvb')));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa79-')); const f1 = path.join(dir, 'zmyslone.csv'); fs.writeFileSync(f1, 'TSTA;TSTB;"TST;C"\r\n1;2;"a ""b"""\r\n'); const f2 = path.join(dir, 'zmyslone2.txt'); fs.writeFileSync(f2, 'X1\tX2\nY1\tY2\n');
  for (let it = 0; it < N; it++) {
    const tk = await p.evaluate(it => { const L = sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)); const tk = L[it % L.length].key; openTab(tk); return tk; }, it);
    // Szybka analiza
    const q = await p.evaluate(async () => { XA.select(3, 2, 5, 4); agnQuick(); await new Promise(z => setTimeout(z, 60)); const L = [...document.querySelectorAll('.ctx .it')].map(e => e.textContent); closeContext(); return L; });
    ok('qa_old', ['Suma:', 'Średnia:', 'Licznik', 'Min:', 'Max:', 'Formatuj jako tabelę'].every(s => q.some(t => t.includes(s))));
    ok('qa_new', ['Paski danych', 'Skala kolorów', 'Zestaw ikon', 'Wykres kolumnowy', 'Liniowy', 'Zysk/strata', 'Fragmentator', 'Inteligentne'].every(s => q.some(t => t.includes(s))));
    ok('qa_once', q.filter(t => t.includes('Paski danych')).length === 1);
    // paski z Szybkiej analizy → reguła cfx, potem cofnięcie przez wyczyszczenie
    const cf = await p.evaluate(async () => { XA.select(3, 2, 5, 4); agnQuick(); await new Promise(z => setTimeout(z, 60)); const it = [...document.querySelectorAll('.ctx .it')].find(e => /Paski danych/.test(e.textContent)); it.click(); await new Promise(z => setTimeout(z, 60)); const n = (S.settings.cfx || []).length; delete S.settings.cfx; save(); axjCfxApply(true); return n === 1; }); ok('qa_bar', cf);
    // Inteligentne wyszukiwanie
    const sm = await p.evaluate(() => { const ow = window.open; let u = null; window.open = x => { u = x; return null; }; for (let r = 2; r < XA.nR(); r++) for (let c = 0; c < XA.nC(); c++) if (String(XA.txt(r, c)).trim()) { XA.select(r, c); axkSmart(); window.open = ow; return !!u && /^https:\/\/pl\.wikipedia\.org\/w\/index\.php\?search=/.test(u) && decodeURIComponent(u.split('search=')[1]).length > 0; } window.open = ow; return null; }); ok('smart', sm === true);
    // CSV
    const tgt = await p.evaluate(() => { const sh = XA.sh(); for (let t = 0; t < (XA.nR() - 4) * (XA.nC() - 3); t++) { const r = 2 + t % (XA.nR() - 4), c = Math.floor(t / (XA.nR() - 4)) % (XA.nC() - 3); let okc = true; for (let i = 0; i < 2 && okc; i++) for (let j = 0; j < 3; j++) { const td = sh.tds[r + i] && sh.tds[r + i][c + j]; if (!td || td.classList.contains('ro') || XA.txt(r + i, c + j) !== '' || !XA.fkey(r + i, c + j) || !sh.canEdit(XA.row(r + i), XA.col(c + j))) { okc = false; break; } } if (okc) { XA.select(r, c); return { r, c }; } } return null; });
    if (!tgt) { ok('csv_nospace', true); continue; } ok('csv_pick', true);
    const want = await p.evaluate(async ([t, M]) => { const u = undoStack.length; XA.select(t.r, t.c); XA.write(M); await new Promise(z => setTimeout(z, 60)); const g = [0, 1].map(i => [0, 1, 2].map(j => XA.txt(t.r + i, t.c + j))); while (undoStack.length > u) undoRedo(false); await new Promise(z => setTimeout(z, 40)); XA.select(t.r, t.c); return g; }, [tgt, it % 2 ? [['X1', 'X2'], ['Y1', 'Y2']] : [['TSTA', 'TSTB', 'TST;C'], ['1', '2', 'a "b"']]]);
    const fc = p.waitForEvent('filechooser'); await p.evaluate(() => document.querySelector('.axkcsvb').click()); const ch = await fc; await ch.setFiles(it % 2 ? f2 : f1); await p.waitForTimeout(250);
    ok('csv_dlg', await p.evaluate(() => !!document.querySelector('.axkcsvt')));
    const u0 = await p.evaluate(() => undoStack.length); await p.locator('.modal .foot .btn.pri').click(); await p.waitForTimeout(250);
    const got = await p.evaluate(([t]) => [[XA.txt(t.r, t.c), XA.txt(t.r, t.c + 1), XA.txt(t.r, t.c + 2)], [XA.txt(t.r + 1, t.c), XA.txt(t.r + 1, t.c + 1), XA.txt(t.r + 1, t.c + 2)]], [tgt]);
    const same = JSON.stringify(got) === JSON.stringify(want) && got.flat().some(v => v !== ''); ok('csv_ins', same); if (!same) res.csvgot = got.map(a => a.map(s => String(s).replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, m => /^TST/.test(m) ? m : 'X')));
    const back = await p.evaluate(async ([t, u0]) => { while (undoStack.length > u0) { undoRedo(false); await new Promise(z => setTimeout(z, 40)); } return [0, 1].every(i => [0, 1, 2].every(j => XA.txt(t.r + i, t.c + j) === '')); }, [tgt, u0]); ok('csv_undo', back);
  }
  ok('parse', await p.evaluate(() => { const a = axkCsvParse('a,b\n"c,d",e\n'); const b2 = axkCsvParse('\uFEFFx;y\r\nz;w'); return a.sep === ',' && JSON.stringify(a.rows) === JSON.stringify([['a', 'b'], ['c,d', 'e']]) && b2.sep === ';' && JSON.stringify(b2.rows) === JSON.stringify([['x', 'y'], ['z', 'w']]); }));
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { }
  ok('data', D0 === await D()); console.log(JSON.stringify({ ...res, errs })); await b.close(); })();
