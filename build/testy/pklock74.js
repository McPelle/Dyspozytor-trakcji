// 10.74: PK+PH – kratki pojazdów POZA Gdynią zablokowane; pojazdy w Gdyni (też naprawa / X / UTK) działają jak w poprzedniej wersji.
// użycie: node pklock74.js <program.html> <dane.json> [n=300]  → wypisuje JSON z krokami; porównanie dwóch wersji robi ZESTAW (cmp)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 300); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const info = await p.evaluate(async () => { const k = sheetTabs().filter(t => /^k:2026-12/.test(t.key)).map(t => t.key)[0]; openTab(k); await new Promise(r => setTimeout(r, 1500)); const sh = XA.sh();
    const L = [], G = []; sh.rows.forEach((r, ri) => { if (!r || r.lbl || r._new || r._sum || !r.id) return; sh.cols.forEach((c, ci) => { if (!c.date) return; const av = MECH.avail(r.id, c.date); (['GD', 'X', 'UTK', 'NAPR'].includes(av) ? G : L).push([ri, ci, av]); }); });
    window.__G = new Set(sh.rows.filter(r => r && r.id && !r.lbl && sh.cols.every(c => !c.date || ['GD', 'X', 'UTK', 'NAPR'].includes(MECH.avail(r.id, c.date)))).map(r => r.id)); return { k, nL: L.length, nG: G.length, L, G }; });
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const vals = ['P1', 'P2', 'PH', 'PK', 'P1+P2', 'p2', '12']; /* bez nazw miejscowości – wpis np. „BYD” przenosi pojazd (to już nie edycja pojazdu w Gdyni) */
  const steps = []; let lockBad = 0;
  for (let i = 0; i < N; i++) {
    const useL = info.nL && i % 2 === 0; const pool = useL ? info.L : info.G; const [ri, ci, av] = pool[rnd(pool.length)]; const act = rnd(6); const v = vals[rnd(vals.length)];
    await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelectorAll('.modal-bg,.uiov').forEach(m => { const x = m.querySelector('button'); if (m.classList.contains('uiov') && x) x.click(); }); });
    const before = await p.evaluate(([ri, ci]) => { const sh = XA.sh(); sh.setSel(ri, ci); sh.wrap.focus(); const k = sh.fmtKey(sh.rows[ri], sh.cols[ci]); return JSON.stringify([sh.val(sh.rows[ri], sh.cols[ci]), (S.fmt || {})[k] || null, Object.fromEntries(Object.entries(S.pkph[Object.keys(S.pkph).find(m => m.startsWith('2026-12')) || ''] || {}).filter(([id]) => window.__G.has(id)))]); }, [ri, ci]);
    if (act === 0) { await p.keyboard.type(v); await p.keyboard.press('Enter'); }
    else if (act === 1) { await p.keyboard.press('Delete'); }
    else if (act === 2) { await p.evaluate(([ri, ci, v]) => { const sh = XA.sh(); sh.set([{ row: sh.rows[ri], col: sh.cols[ci], v }], 'test'); }, [ri, ci, v]); } /* wklejanie / wypełnianie / wycinanie idą przez set() */
    else if (act === 3) { await p.evaluate(() => fmtSet('bg', '#ffc000', 'Kolor')); }
    else if (act === 4) { await p.evaluate(() => fmtToggle('b', 'Pogrubienie')); }
    else { await p.keyboard.press('Alt+1'); }
    await p.waitForTimeout(60); await p.keyboard.press('Escape');
    const after = await p.evaluate(([ri, ci]) => { const sh = XA.sh(); const k = sh.fmtKey(sh.rows[ri], sh.cols[ci]); return JSON.stringify([sh.val(sh.rows[ri], sh.cols[ci]), (S.fmt || {})[k] || null, Object.fromEntries(Object.entries(S.pkph[Object.keys(S.pkph).find(m => m.startsWith('2026-12')) || ''] || {}).filter(([id]) => window.__G.has(id)))]); }, [ri, ci]);
    if (useL) { if (process.env.LOCK && after !== before) lockBad++; } else steps.push([i, act, v, require('crypto').createHash('md5').update(after).digest('hex').slice(0, 10)]);
  }
  /* odblokowanie: Lokalizacja → Gdynia od dnia (to samo, co robi okno „Lokalizacja od dnia do dnia…”) → kratka znowu do wpisu */
  let unlock = 'brak'; if (info.nL) { const [ri, ci] = info.L[0]; await p.keyboard.press('Escape'); await p.evaluate(([ri, ci]) => { const sh = XA.sh(); const r = sh.rows[ri], c = sh.cols[ci]; MECH.setAvailDay(r.id, c.date, 'GD'); MECH.invalidate && MECH.invalidate(); sh.render(); sh.setSel(ri, ci); sh.wrap.focus(); }, [ri, ci]); await p.keyboard.type('P2'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    unlock = await p.evaluate(([ri, ci]) => { const sh = XA.sh(); return sh.val(sh.rows[ri], sh.cols[ci]); }, [ri, ci]); }
  const shot = process.env.SHOT; if (shot && info.nL) { await p.evaluate(([ri, ci]) => { const sh = XA.sh(); sh.setSel(ri, ci); sh.wrap.focus(); }, info.L[0]); await p.keyboard.type('P1'); await p.waitForTimeout(300); await p.screenshot({ path: shot }); }
  console.log(JSON.stringify({ nL: info.nL, nG: info.nG, lockBad, unlock, errs, steps }));
  await b.close(); })();
