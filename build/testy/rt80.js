/* 10.80 (dyspozytor 28.12): zaznaczone komórki → rozmiar / rodzaj / kolor = CAŁY tekst każdej komórki (też części wyróżnione wcześniej), jak w Excelu.
   Każdy dzień Sytuacji, kolumna Uwagi i wszystkie kolumny; inne cechy części (kolor przy zmianie rozmiaru) zostają; Ctrl+Z wraca. Użycie: node rt80.js plik.html kopia.json */
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , HTML, DATA] = process.argv; const R = {}; const ex = []; const ok = (k, v, info) => { R[k] = R[k] || [0, 0]; R[k][v ? 0 : 1]++; if (!v && ex.length < 10) ex.push(k + (info ? ':' + info : '')); };
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('file://' + HTML); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(DATA, 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const days = await p.evaluate(() => sytuDays().filter(d => !S.sytu[d]._auto));
  for (const d of days.slice(-4)) {
    await p.evaluate(d => { showView('grid'); openTab('y:' + d); }, d); await p.waitForTimeout(500);
    for (let q = 0; q < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); q++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
    for (const [col, prop, val] of [['uw', 'fs', 22], ['uw', 'fs', 22], ['uw', 'ff', 'Times New Roman'], ['pr', 'fs', 20], ['uw', 'fc', '#0070c0']]) {
      const r = await p.evaluate(async ([col, prop, val]) => { const sh = XA.sh(); const c = sh.cols.findIndex(x => x.k === col); const rows = sh.rows.map((r, i) => [r, i]).filter(([r]) => r.id && !r.lbl && !r._new); if (c < 0 || !rows.length) return null;
        const r0 = rows[0][1], r1 = rows[rows.length - 1][1]; XA.select(r0, c, r1, c); const keys = ((typeof fmtTarget === 'function' && fmtTarget()) || { keys: [] }).keys.filter(Boolean); /* klucze jak je zapisuje program (komórka scalona = klucz pierwszej kolumny) */ const st = S.fmt || {};
        const runsBefore = keys.filter(k => st[k] && st[k].rt && Object.values(st[k].rt).some(L => L.some(x => x[2] && x[2][prop] != null))).length;
        const fcRuns = keys.filter(k => st[k] && st[k].rt && Object.values(st[k].rt).some(L => L.some(x => x[2] && x[2].fc))).length;
        const snap = JSON.stringify(keys.map(k => st[k] || null)); XA.select(r0, c, r1, c);
        fmtSet(prop, val, prop); await new Promise(z => setTimeout(z, 250)); sh._vcache = null; sh.render ? sh.render() : 0; await new Promise(z => setTimeout(z, 250));
        const sh2 = XA.sh(); const bad = []; let cells = 0;
        for (const [rr, i] of rows) { const td = [...document.querySelectorAll(`#sheethost td[data-r="${i}"][data-c="${c}"]`)].find(x => x.offsetParent); if (!td || !td.textContent.trim()) continue; cells++;
          const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT); const vals = new Set(); let n; while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const cs = getComputedStyle(n.parentElement); vals.add(prop === 'fs' ? cs.fontSize : prop === 'ff' ? cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() : cs.color); }
          if (vals.size !== 1) bad.push([i, [...vals].join('/')]); }
        const st2 = S.fmt || {}; const runsAfter = keys.filter(k => st2[k] && st2[k].rt && Object.values(st2[k].rt).some(L => L.some(x => x[2] && x[2][prop] != null))).length;
        const fcAfter = keys.filter(k => st2[k] && st2[k].rt && Object.values(st2[k].rt).some(L => L.some(x => x[2] && x[2].fc))).length;
        const setAll = keys.every(k => st2[k] && (prop === 'fs' ? +st2[k].fs === val : st2[k][prop] === val));
        undoRedo(false); await new Promise(z => setTimeout(z, 250)); const back = JSON.stringify(keys.map(k => (S.fmt || {})[k] || null)) === snap;
        return { cells, bad: bad.slice(0, 3), runsBefore, runsAfter, fcRuns, fcAfter, setAll, back }; }, [col, prop, val]);
      if (!r) { ok('kolumna_' + col, true); continue; } const tag = d.slice(5) + ' ' + col + ' ' + prop;
      ok('caly_tekst_' + prop, !r.bad.length, tag + ' ' + JSON.stringify(r.bad)); ok('bez_czesci_' + prop, r.runsAfter === 0, tag + ' ' + r.runsBefore + '->' + r.runsAfter); ok('ustawione', r.setAll, tag);
      if (prop !== 'fc') ok('kolor_czesci_zostaje', r.fcAfter === r.fcRuns, tag + ' ' + r.fcRuns + '->' + r.fcAfter); ok('ctrl_z', r.back, tag);
    }
  }
  console.log(JSON.stringify({ ...R, ex, errs: errs.slice(0, 5) })); await b.close();
})();
