/* Łatka 10.12: bez dubli pojazdu w Sytuacji/Licznikach + P2 bordo / PUC4 granat domyślnie (kolor z Excela nie zasłania, ręczny wygrywa) */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => { const ds = sytuDays().filter(d => !syIsSample(d)); const d = ds[ds.length - 1]; const f0 = S.fleet.find(f => f.id === 'SA138-005');
    S.fleet.push({ ...JSON.parse(JSON.stringify(f0)) }); const twin = { ...JSON.parse(JSON.stringify(f0)), id: 'SA 138-5' }; S.fleet.push(twin); MECH.invalidate && MECH.invalidate();
    const n1 = sytuRows(d).filter(r => /138/.test(r.id) && /-0*5$/.test(r.id)).length; const ld = addDays(d, 1); const had = !!S.lk[ld]; if (!had) S.lk[ld] = { od: d, rows: {} };
    const n2 = lkRows(ld).filter(r => /138/.test(r.id) && /-0*5$/.test(r.id)).length; if (!had) delete S.lk[ld];
    S.fleet.splice(S.fleet.length - 2, 2); MECH.invalidate && MECH.invalidate();
    /* kolory */
    openTab('y:' + d); renderSheet(); const sh = VR._sytuSheet; const ri = sh.rows.findIndex(r => r.id === 'SA138-002'); const cp = (typeof sh.cfg.cols === "function" ? sh.cfg.cols() : sh.cols).findIndex(c => c.k === 'p2'), cu = (typeof sh.cfg.cols === "function" ? sh.cfg.cols() : sh.cols).findIndex(c => c.k === 'puc');
    const kp = `s|SYTU ${d}|SA138-002|p2`, ku = `s|SYTU ${d}|SA138-002|puc`; S.fmt[kp] = { fc: '#ff0000', b: true }; S.fmt[ku] = { fc: '#000000' }; sytuSet(d, sh.rows[ri], 'p2', '20.12.2026'); sytuSet(d, sh.rows[ri], 'puc', '21.12.2026'); renderSheet();
    const col = c => { const s2 = VR._sytuSheet; const td = s2.tds[ri] && s2.tds[ri][c]; return td ? getComputedStyle(td).color : 'brak'; };
    const p2 = col(cp), pu = col(cu);
    VR._sytuSheet.setSel(ri, cp); fmtSet('fc', '#00b050', 'kolor czcionki'); renderSheet(); const man = col(cp);
    return { n1, n2, p2, pu, man }; });
  ok('Ten sam pojazd tylko raz w Sytuacji', r.n1 === 1, JSON.stringify(r));
  ok('Ten sam pojazd tylko raz w Licznikach', r.n2 === 1, JSON.stringify(r));
  ok('P2 bordo mimo czerwonego z Excela', r.p2 === 'rgb(123, 10, 30)', r.p2);
  ok('Mycie PUC4 granat mimo czarnego z Excela', r.pu === 'rgb(31, 56, 100)', r.pu);
  ok('Kolor wybrany ręcznie w programie wygrywa', r.man === 'rgb(0, 176, 80)', r.man);
});
