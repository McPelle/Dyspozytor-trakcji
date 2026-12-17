// Kolory służb: każdy numer inny, sąsiednie maksymalnie różne, dniówka ≠ nocka; „51-NAZWISKO” tylko w tym kursie, kolor 51
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => {
    const out = {}; const N = slNightMap(); const all = [...N.keys()].sort((a, b) => (parseInt(a) || 1e9) - (parseInt(b) || 1e9));
    out.n = all.length; out.nights = all.filter(k => N.get(k)).length;
    const C = all.map(k => slColor(k)); out.uniq = new Set(C).size;
    let minAdj = 1e9, worst = ''; for (let i = 1; i < all.length; i++) { const d = colDist(C[i], C[i - 1]); if (d < minAdj) { minAdj = d; worst = all[i - 1] + '/' + all[i] + ' ' + C[i - 1] + ' ' + C[i]; } }
    out.minAdj = Math.round(minAdj); out.worst = worst;
    out.c206 = slColor('206') + ' ' + slColor('207'); out.d206 = Math.round(colDist(slColor('206'), slColor('207')));
    const L = c => 1.05 / (lumi(c) + 0.05); const dayL = all.filter(k => !N.get(k)).map(k => L(slColor(k))), nightL = all.filter(k => N.get(k)).map(k => L(slColor(k)));
    out.dayMinCR = Math.min(...dayL).toFixed(1); out.nightMaxCR = nightL.length ? Math.max(...nightL).toFixed(1) : '-'; out.minCR = Math.min(...dayL, ...nightL).toFixed(1);
    // „51-NAZWISKO” – wyjątek tylko w jednym kursie
    showView('grid'); renderGrid(true); const p = curPraca();
    let row = null, ob0 = null; for (const ob of p.obiegi) { for (const rr of ob.rows) if (rr.sl && rr.sl !== '51' && !rr.mx && ob.rows.filter(x => x.sl === rr.sl).length > 1) { row = rr; ob0 = ob; break; } if (row) break; }
    out.sl = row && row.sl; const others = []; for (const ob of p.obiegi) for (const x of ob.rows) if (x !== row && x.sl === row.sl) others.push([x, x.m1]);
    const ri = G.rows.findIndex(g => g.r === row); const ci = G.cols.findIndex(c => c.k === 'm1');
    G.sel = { r: ri, c: ci, ar: ri, ac: ci }; return { out, ri, ci, others: others.map(o => o[1]) };
  });
  console.log(JSON.stringify(r.out));
  ok('każda służba ma inny kolor', r.out.uniq === r.out.n, r.out.uniq + '/' + r.out.n);
  ok('206 i 207 wyraźnie różne (odl. > 150)', r.out.d206 > 150, r.out.c206 + ' d=' + r.out.d206);
  ok('kolejne numery służb wyraźnie różne (min odl. > 100)', r.out.minAdj > 100, r.out.worst + ' d=' + r.out.minAdj);
  ok('wszystkie czytelne na białym (kontrast ≥ 4,5)', +r.out.minCR >= 4.5, r.out.minCR);
  ok('dniówka ciemniejsza niż każda nocka', r.out.nightMaxCR === '-' || +r.out.dayMinCR > +r.out.nightMaxCR, r.out.dayMinCR + ' vs ' + r.out.nightMaxCR);
  // wpis z klawiatury
  await pg.evaluate(({ ri, ci }) => { const td = document.querySelector(`#gridwrap td[data-r="${ri}"][data-c="${ci}"]`); td.scrollIntoView({ block: 'center' }); }, r);
  await pg.click(`#gridwrap td[data-r="${r.ri}"][data-c="${r.ci}"]`); await pg.waitForTimeout(200);
  await pg.keyboard.type('51-Wyciński'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(600);
  const z = await pg.evaluate(({ ri, ci }) => { const row = G.rows[ri].r; const p = curPraca(); const oth = []; for (const ob of p.obiegi) for (const x of ob.rows) if (x !== row && x.sl === row.sl) oth.push(x.m1); const td = document.querySelector(`#gridwrap td[data-r="${ri}"][data-c="${ci}"] .nm`); return { m1: row.m1, mx: row.mx, sl: row.sl, oth, col: td ? getComputedStyle(td).color : '', want: slColor('51'), pairs: ageRowPairs(row) }; }, r);
  console.log(JSON.stringify(z));
  const hex = c => '#' + c.match(/\d+/g).slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('');
  ok('wpis „51-WYCIŃSKI” zapisany tylko w tym kursie', z.m1 === '51-WYCIŃSKI' && !!z.mx);
  ok('inne kursy służby ' + z.sl + ' bez zmian', JSON.stringify(z.oth) === JSON.stringify(r.others), JSON.stringify(z.oth));
  ok('kolor nazwiska = kolor służby 51', z.col && hex(z.col) === z.want.toLowerCase(), z.col + ' vs ' + z.want);
  ok('godziny liczą się do służby 51', JSON.stringify(z.pairs) === JSON.stringify([['51', 'WYCIŃSKI']]), JSON.stringify(z.pairs));
  await pg.setViewportSize({ width: 1500, height: 900 });
  await pg.evaluate(({ ri }) => { const td = document.querySelector(`#gridwrap td[data-r="${Math.max(0, ri)}"]`); td && td.scrollIntoView({ block: 'center' }); }, r); await pg.waitForTimeout(400);
  await pg.screenshot({ path: process.env.S + '/zdjecia109/praca_kolory.png' });
});
