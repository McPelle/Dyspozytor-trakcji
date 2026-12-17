/* Sytuacja: kopiowanie CAŁYCH wierszy z jednej zakładki dnia do innej (Ctrl+C / Ctrl+V) */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const ys = sheetTabs().filter(t => t.key[0] === 'y').map(t => t.key); const A = ys[0];
    openTab(A); await new Promise(r => setTimeout(r, 300)); const sa = XA.sh();
    const vr = sa.rows.map((x, i) => [x, i]).filter(([x]) => x.f && !x.lbl); const [r0, i0] = vr[0]; const i1 = vr[2][1];
    const edc = sa.cols.map((c, j) => [c, j]).filter(([c]) => sa.canEdit(r0, c) && !['lp', 'ser', 'nr'].includes(c.k));
    sa.set(edc.map(([c], k) => ({ row: sa.rows[i0], col: c, v: 'K' + k })).concat(edc.map(([c], k) => ({ row: sa.rows[i1], col: c, v: 'M' + k }))), 't');
    const s1 = XA.sh(); Object.assign(s1.sel, { ar: Math.max(0, i0 - 1), ac: 0, r: i1, c: s1.cols.length - 1 }) /* z paskiem grupy */; const tsv = s1.tsv(); const ids = [s1.rows[i0].id, s1.rows[i1].id];
    /* nowy dzień albo inna zakładka */
    let B = ys.find(k => k !== A); if (!B) return { err: 'jedna zakładka' }; openTab(B); await new Promise(r => setTimeout(r, 300)); let sb = XA.sh();
    { const D = S.sytu[B.slice(2)] = S.sytu[B.slice(2)] || {}; const mid = sa.rows.filter(x => x.f)[1].id; D._hid = [mid]; delete D[mid]; renderSheet(); } const sb2 = XA.sh(); const jz = sb2.rows.length - 3; Object.assign(sb2.sel, { ar: jz, ac: 2, r: jz, c: 2 }); /* inna kolejność (usunięty wiersz) i wklejenie w złym miejscu */ sb = sb2; sb.paste(tsv); await new Promise(r => setTimeout(r, 200));
    const s2 = XA.sh(); const g = (id, c) => ssCellTxt(s2, s2.rows.find(x => x.id === id), c);
    const bad = []; edc.forEach(([c], k) => { if (g(ids[0], c) !== 'K' + k) bad.push(c.k + ':' + g(ids[0], c)); if (g(ids[1], c) !== 'M' + k) bad.push('2' + c.k + ':' + g(ids[1], c)); });
    const fo = vehFindOwn('133-029'), fo2 = vehFindOwn('133 29'); return { fo: fo && fo.id, fo2: fo2 && fo2.id, A, B, ids, cols: edc.map(([c]) => c.k), bad, tsv: tsv.slice(0, 200) }; });
  ok('Dodaj wiersz: „133-029” i „133 29” = SA133-029', r.fo === 'SA133-029' && r.fo2 === 'SA133-029', JSON.stringify(r));
  ok('Sytuacja: całe wiersze z jednej zakładki do drugiej', r.bad && r.bad.length === 0, JSON.stringify(r));
});
