/* Łatka 10.10: Praca zaplanowana na D+1 PO utworzeniu zakładki dnia wchodzi do Sytuacji (pociąg + położenie); wpis ręczny w tym dniu wygrywa */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const last = sytuDays().filter(d => !syIsSample(d)).pop() || sytuDays().pop(); openTab('y:' + last);
    const f = S.fleet.find(x => sytuGrp(x) === 0 && !MECH.isCH(x.id, last)); const id = f.id; const P = S.sytu[last] = S.sytu[last] || {}; P[id] = { ...(P[id] || {}), pr: '11111', pol: 'HEL' }; delete P[id]._s;
    const fu0 = window.fleetUsage; window.fleetUsage = () => new Map(); _syAC = new Map();
    sytuNew(); const nd = addDays(last, 1); const o = S.sytu[nd][id] || {}; const copied = { pr: o.pr, soft: !!(o._s && o._s.pr) };
    /* teraz planujesz pojazd w Pracy na nd+1 */
    const rows = [{ r: { nr: '90400', od: 'Gdynia Gł.', do: 'Hel', odj: '06:10', rodz: 'R' }, ob: { id: 'X1' } }];
    const U = new Map([[id, { [addDays(nd, 1)]: { rows } }]]); window.fleetUsage = () => U; _syAC = new Map(); _syAU = null;
    const r1 = { id }; const got = { pr: sytuGet(nd, r1, 'pr'), pol: sytuGet(nd, r1, 'pol') };
    /* wpis ręczny w nowym dniu wygrywa */ sytuSet(nd, r1, 'pr', '22222'); const man = sytuGet(nd, r1, 'pr');
    /* migracja starych kopii */ const D2 = S.sytu[nd][id]; D2.pr = '11111'; delete D2._s; delete D2._m; _syAC = new Map(); const dyn = sytuGet(nd, r1, 'pr'); const n = syCopySoften(last); _syAC = new Map(); const mig = sytuGet(nd, r1, 'pr');
    window.fleetUsage = fu0; return { id, copied, got, man, n, mig, dyn }; });
  ok('Kopia z poprzedniego dnia = podpowiedź (miękka)', r.copied.pr === '11111' && r.copied.soft, JSON.stringify(r));
  ok('Praca zaplanowana później na D+1 wchodzi do Sytuacji (pociąg)', r.got.pr === '90400', JSON.stringify(r));
  ok('Wpis ręczny w tym dniu wygrywa', r.man === '22222', JSON.stringify(r));
  ok('Kopia bez znacznika (identyczna z dniem wcześniej) – Praca wygrywa zawsze, bez migracji', r.dyn === '90400', JSON.stringify(r));
  ok('Stare kopie (już zapisane) też ustępują Pracy', r.n >= 1 && r.mig === '90400', JSON.stringify(r));
});
