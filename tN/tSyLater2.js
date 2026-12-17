/* Łatka 10.13: „wygrywa to, co później” – mechanizm dla KAŻDEGO pojazdu (EZT, hybrydy, SA), różnych stacji i dni */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => { const days = sytuDays().filter(x => !syIsSample(x)); const fu0 = window.fleetUsage; const out = []; let bad = 0, n = 0;
    const ST = ['Władysławowo', 'Hel', 'Kościerzyna', 'Słupsk', 'Lębork', 'Gdynia Gł.', 'Chojnice', 'Kartuzy'];
    for (const d of days) { const rows = sytuRows(d).filter(r => r.f && !syFree(r.id) && !(typeof syOff === 'function' && syOff(d, r.id))); for (let i = 0; i < rows.length; i += Math.max(1, Math.floor(rows.length / 12))) { const id = rows[i].id; n++;
      const st1 = ST[i % ST.length], st2 = ST[(i + 3) % ST.length], nr1 = String(9000 + i), nr2 = String(9500 + i);
      const plan = (nr, st) => { const U = new Map([[id, { [d]: { rows: [{ r: { nr: '1', od: 'Gdynia Gł.', do: st, odj: '20:00', rodz: 'R' }, ob: { id: 'A' } }] }, [addDays(d, 1)]: { rows: [{ r: { nr, od: st, do: 'Gdynia Gł.', odj: '05:10', rodz: 'R' }, ob: { id: 'B' } }] } }]]); window.fleetUsage = () => U; _syAU = null; _syAC = new Map(); };
      const D = S.sytu[d]; const keep = D[id] ? JSON.parse(JSON.stringify(D[id])) : null; const r1 = { id };
      plan(nr1, st1); sytuSet(d, r1, 'pr', nr1); sytuSet(d, r1, 'pol', sytuSt(st1));
      plan(nr2, st2); const g1 = [sytuGet(d, r1, 'pr'), sytuGet(d, r1, 'pol')];
      sytuSet(d, r1, 'pr', '7777'); const g2 = sytuGet(d, r1, 'pr');
      const good = g1[0] === nr2 && g1[1] === sytuSt(st2) && g2 === '7777'; if (!good) { bad++; out.push({ d, id, g1, g2, want: [nr2, sytuSt(st2)] }); }
      if (keep) D[id] = keep; else delete D[id]; } }
    window.fleetUsage = fu0; _syAU = null; _syAC = new Map(); return { n, bad, out: out.slice(0, 4) }; });
  ok(`Plan zmieniony później wygrywa, wpis późniejszy wygrywa – ${r.n} pojazdów × dni × stacje`, r.n >= 10 && r.bad === 0, JSON.stringify(r));
});
