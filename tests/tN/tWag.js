require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => { const d = sytuDays().at(-1); const W = S.fleet.filter(isCoachVeh).map(f => f.id); const cnt = () => { _syRC = null; return sytuRows(d).filter(x => x.grp === 3 && !x.lbl).length; };
    const before = JSON.stringify(S.avail || {}); const n0 = cnt(); const lk0 = lkRows(lkDays().at(-1)).filter(x => x.grp === 3 && !x.lbl).length;
    const same = JSON.stringify(S.avail || {}) === before; /* nic nie zapisano */
    S.avail = S.avail || {}; for (const id of W) { S.avail[id] = S.avail[id] || {}; S.avail[id][d] = 'GD'; } const n1 = cnt(); const rows = sytuRows(d); const w = rows.filter(x => x.grp === 3 && !x.lbl); const nr = w.map(x => syIdDef(x, 'nr')); const lbl = rows.find(x => x.lbl && x.grp === 3); const after = rows.findIndex(x => x.grp === 3) > rows.findIndex(x => x.grp === 2);
    S.avail[W[0]][d] = 'CH'; S.avail[W[1]][d] = 'CH'; const n2 = cnt();
    for (const id of W) delete S.avail[id][d]; _syRC = null;
    return { n0, lk0, same, n1, n2, nr, lbl: lbl && lbl.lbl, after }; });
  ok('wagony: bez wpisu „Gdynia” w PK+PH – nie wyświetlają się (dane bez zmian)', r.n0 === 0 && r.lk0 === 0 && r.same, JSON.stringify(r));
  ok('wagony: z „Gdynia” – osobna grupa po SA', r.n1 === 8 && r.after && /WAGONY/.test(r.lbl), JSON.stringify(r));
  ok('wagony: numer z cyfrą kontrolną', JSON.stringify(r.nr) === JSON.stringify(['005-3', '045-7', '115-8', '136-4', '244-6', '367-5', '372-5', '385-7']), r.nr.join(','));
  ok('wagony: Chojnice – znikają (jak SA)', r.n2 === 6, r.n2);
});
