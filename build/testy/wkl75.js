// 10.75 (dyspozytor 26.12.2026): Ctrl+C → zmiana widoku (autofiltr) → Ctrl+V w Pracy: każdy skopiowany wiersz wraca do SWOJEGO pociągu (nie do obcych wierszy).
// Do tego: kopiowanie obiegu na inny obieg i przesunięcie w tym samym widoku – po kolei jak w Excelu. użycie: node wkl76.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 30); const b = await chromium.launch(); const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const r = await p.evaluate(async (N) => {
    const res = { A: [0, 0], B: [0, 0], C: [0, 0], L: [0, 0], ex: [] }; let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const T0 = performance.now(); const pr = S.prace.filter(x => x.obiegi.length >= 6); for (let it = 0; it < N; it++) {
      const P = pr[it % pr.length]; S.cur = P.id; if (typeof openPraca === 'function') openPraca(P.id); else { S.view = 'grid'; } renderGrid(true);
      const dcols = G.cols.map((c, i) => c.date ? i : -1).filter(i => i >= 0); if (dcols.length < 2) continue; const ci = dcols[rnd(dcols.length)]; let cj = dcols[rnd(dcols.length)]; if (cj === ci) cj = dcols[(dcols.indexOf(ci) + 1) % dcols.length];
      const fill = () => { const ch = []; G.rows.forEach((rw, k) => { if (rw.r && !rw.sum && runsOn(rw.r, G.cols[ci].date)) ch.push({ u: rw.r.uid, f: 'd:' + G.cols[ci].date, v: 'T' + it + '_' + k }); }); applyChanges(ch, 'test'); renderGrid(true); };
      const val = (uid, c) => getCell(P, uid, G.cols[c].date) || '';
      const snap = c => { const m = {}; for (const ob of P.obiegi) for (const rr of ob.rows) m[rr.uid] = val(rr.uid, c); return m; };
      XF.on = false; XF.f = {}; renderGrid(true); fill();
      for (const mode of ['A', 'L']) { /* A: filtr przy kopiowaniu, bez filtra przy wklejaniu; L: to samo, ale schowek z innego okna (bez G.clip) */
        const ids = P.obiegi.map(o => o.id); const pick = new Set(ids.filter(() => rnd(3) === 0)); if (pick.size < 2) { pick.add(ids[1]); pick.add(ids[4]); }
        XF.on = true; XF.pid = P.id; XF.f = { ob: pick }; renderGrid(true); if (G.rows.length < 3) continue;
        G.sel = { r: 0, c: ci, ar: G.rows.length - 1, ac: ci }; const tsv = copyTSV(); const src = G.rows.map(rw => rw.r && !rw.sum ? rw.r.uid : null); const want = {}; src.forEach(u => { if (u) want[u] = val(u, ci); });
        XF.on = false; XF.f = {}; renderGrid(true); const before = snap(cj); const r0 = G.rows.findIndex(rw => rw.r && rw.r.uid === src.find(Boolean));
        if (mode === 'L') G.clip = null; G.sel = { r: r0, c: cj, ar: r0, ac: cj }; pasteTSV(tsv);
        let bad = 0; for (const ob of P.obiegi) for (const rr of ob.rows) { const u = rr.uid; const now = val(u, cj); const exp = (u in want) && runsOn(rr, G.cols[cj].date) && runsOn(rr, G.cols[ci].date) ? want[u] : before[u]; if ((u in want) && !runsOn(rr, G.cols[cj].date)) continue; if (now !== exp) { bad++; if (res.ex.length < 4) res.ex.push(mode + ' ' + ob.id + ' ' + rr.nr + ' jest=' + now + ' ma=' + exp); } }
        res[mode][bad ? 1 : 0]++;
      }
      { /* B: obieg X skopiowany na obieg Y – po kolei */ const a = 1 + rnd(P.obiegi.length - 2), obA = P.obiegi[a], obB = P.obiegi[a + 1];
        const ra = G.rows.map((rw, k) => rw.ob === obA && rw.r && !rw.sum ? k : -1).filter(k => k >= 0), rb = G.rows.map((rw, k) => rw.ob === obB && rw.r && !rw.sum ? k : -1).filter(k => k >= 0); const n = Math.min(ra.length, rb.length, 6);
        G.sel = { r: ra[0], c: ci, ar: ra[0] + n - 1, ac: ci }; const tsv = copyTSV(); const lines = tsv.split('\n'); G.sel = { r: rb[0], c: cj, ar: rb[0], ac: cj }; pasteTSV(tsv);
        let bad = 0; for (let i = 0; i < n; i++) { const rw = G.rows[rb[0] + i]; if (!rw || !rw.r || rw.sum || !runsOn(rw.r, G.cols[cj].date)) continue; const exp = (lines[i] || '').trim(); if (!exp || /^x$/i.test(exp)) continue; if (val(rw.r.uid, cj) !== exp) { bad++; if (res.ex.length < 6) res.ex.push('B ' + obB.id + ' ' + rw.r.nr + ' jest=' + val(rw.r.uid, cj) + ' ma=' + exp); } } res.B[bad ? 1 : 0]++; }
      { /* C: przesunięcie o 2 wiersze w tym samym widoku – po kolei */ const ob = P.obiegi[rnd(P.obiegi.length)]; const ks = G.rows.map((rw, k) => rw.ob === ob && rw.r && !rw.sum ? k : -1).filter(k => k >= 0); if (ks.length >= 6) {
        G.sel = { r: ks[0], c: ci, ar: ks[0] + 2, ac: ci }; const tsv = copyTSV(); const lines = tsv.split('\n'); G.sel = { r: ks[0] + 2, c: cj, ar: ks[0] + 2, ac: cj }; pasteTSV(tsv);
        let bad = 0; for (let i = 0; i < 3; i++) { const rw = G.rows[ks[0] + 2 + i]; if (!rw || rw.sum || !runsOn(rw.r, G.cols[cj].date)) continue; const exp = (lines[i] || '').trim(); if (!exp || /^x$/i.test(exp)) continue; if (val(rw.r.uid, cj) !== exp) { bad++; if (res.ex.length < 8) res.ex.push('C ' + ob.id + ' ' + rw.r.nr + ' jest=' + val(rw.r.uid, cj) + ' ma=' + exp); } } res.C[bad ? 1 : 0]++; } }
    }
    XF.on = false; XF.f = {}; res.ms = Math.round(performance.now() - T0); return res; }, N);
  r.errs = errs; console.log(JSON.stringify(r)); await b.close(); })();
