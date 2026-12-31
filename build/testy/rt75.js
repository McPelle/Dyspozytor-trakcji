// 10.75: jak rt74, ale tekst z KILKOMA SPACJAMI z rzędu (np. „P2   ZDEMONTOWANO…”, wyświetlane jako twarde spacje) – rozmiar fragmentu ma zostać po kliknięciu obok.
// 10.74: rozmiar czcionki FRAGMENTU tekstu (np. „PK” na 24 obok reszty na 20) – prawdziwa edycja F2, zaznaczenie fragmentu,
// rozmiar z listy ▾ albo wpisany w pole + Enter, klik obok. Sytuacja (Uwagi) i Praca. użycie: node rt74.js <program.html> <dane.json> [n=40]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 40); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  let T = 'P2   ZDEMONTOWANO MODUL TESTOWY MK 5 DO NAPRAWY'; const mkT = () => { const k = 1 + rnd(5), m = 1 + rnd(4); return 'P2' + ' '.repeat(k) + 'ZDEMONTOWANO' + ' '.repeat(m) + 'MODUL TESTOWY MK 5 DO NAPRAWY'; }; const SZ = [12, 14, 16, 18, 22, 24, 26, 28]; let ok = 0; const bad = []; let seed = 3; const rnd = n => { seed = (seed * 48271) % 2147483647; return Math.floor(seed / 2147483647 * n); };
  const info = await p.evaluate(async T => { const k = sheetTabs().filter(t => /^y:/.test(t.key)).map(t => t.key).sort().pop(); openTab(k); await new Promise(r => setTimeout(r, 1500)); const sh = XA.sh();
    const ci = sh.cols.findIndex(c => c.k === 'uw'); const ri = sh.rows.findIndex(r => r && !r.lbl && !r._new && !r._sum && r.id); return { ri, ci }; }, T);
  await p.click('button:has-text("Formatowanie")'); await p.waitForTimeout(400);
  for (let i = 0; i < N; i++) { T = mkT();
    await p.evaluate(([ri, ci, T]) => { const sh = XA.sh(); sh.set([{ row: sh.rows[ri], col: sh.cols[ci], v: T }], 't'); const k = sh.fmtKey(sh.rows[ri], sh.cols[ci]); if (S.fmt) delete S.fmt[k]; save(); sh._paint ? sh._paint() : sh.render(); sh.setSel(ri, ci); sh.wrap.focus(); }, [info.ri, info.ci, T]);
    const w = T.indexOf('ZDEMONTOWANO'); const a = rnd(2) ? 0 : w, z = a === 0 ? 2 : w + 12; const v = SZ[rnd(SZ.length)]; const how = rnd(2) ? 'list' : 'type';
    await p.keyboard.press('F2'); await p.waitForTimeout(150);
    await p.evaluate(([a, z]) => { const d = document.querySelector('.agmrte[contenteditable]'); if (d && d._agmR) d._agmR.setSel(a, z); else { const x = document.activeElement; if (x && x.setSelectionRange) x.setSelectionRange(a, z); } }, [a, z]);
    if (how === 'list') { await p.locator('.fszbox .fszbtn >> visible=true').first().click(); await p.waitForTimeout(120); await p.click(`.fszlist .fszit:text-is("${v}")`); }
    else { await p.locator('.fszbox input >> visible=true').first().click(); await p.keyboard.press('Control+a'); await p.keyboard.type(String(v)); await p.keyboard.press('Enter'); }
    await p.waitForTimeout(150);
    const xy = await p.evaluate(([ri, ci]) => { const td = XA.sh().tds[ri + 2][ci - 1]; const r = td.getBoundingClientRect(); return [r.left + 5, r.top + 5]; }, [info.ri, info.ci]); await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(250);
    const r = await p.evaluate(([ri, ci, a, z]) => { const sh = XA.sh(); const k = sh.fmtKey(sh.rows[ri], sh.cols[ci]); const f = (S.fmt || {})[k] || {}; const td = sh.tds[ri][ci]; const sp = [...td.querySelectorAll('span.agmr')].map(s => [s.textContent, parseFloat(getComputedStyle(s).fontSize)]); return { rt: f.rt, cellFs: f.fsN ? f.fs : null, sp, td: parseFloat(getComputedStyle(td).fontSize), val: sh.val(sh.rows[ri], sh.cols[ci]) }; }, [info.ri, info.ci, a, z]);
    const runs = r.rt && r.rt[T]; const want = [[a, z, { fs: v }]];
    const big = r.sp.length === 1 && r.sp[0][0] === T.slice(a, z) && Math.abs(r.sp[0][1] / r.td - v / 22) < 0.03; /* Uwagi = 22 (od 10.84, dyspozytor 31.12.2026; wcześniej 20) */
    /* 10.84 (zgoda dyspozytora 31.12.2026): rozmiar 22 = rozmiar całych Uwag → kawałek wygląda jak reszta, program nie zapisuje osobnego fragmentu – to wynik prawidłowy */ const same22 = v === 22 && (!runs || !runs.length) && !r.sp.length;
    if ((same22 || (JSON.stringify(runs) === JSON.stringify(want) && big)) && r.cellFs == null && r.val === T) ok++; else bad.push(`${i} ${how} ${a}-${z} ${v}: ${JSON.stringify({ runs, cellFs: r.cellFs, sp: r.sp.map(x => [x[0].length, x[1]]), td: r.td })}`.replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X'));
  }
  console.log(JSON.stringify({ ok, bad: bad.slice(0, 8), nbad: bad.length, errs })); await b.close(); })();
