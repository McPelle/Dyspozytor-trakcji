require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); openTab(sheetTabs().filter(t => t.key[0] === 'y').at(-1).key); const d = sytuDays().at(-1); const W = S.fleet.filter(isCoachVeh).map(f => f.id);
    S.avail = S.avail || {}; for (const id of W) { S.avail[id] = S.avail[id] || {}; S.avail[id][d] = 'GD'; } _syRC = null; renderSheet(); await new Promise(z => setTimeout(z, 400));
    const w = sytuRows(d).filter(x => x.grp === 3 && !x.lbl); const ser = w.map(x => syIdDef(x, 'ser'));
    const trs = [...document.querySelectorAll('#sheethost tr')]; const hW = trs.filter(t => /005-3|385-7/.test(t.textContent)).map(t => t.getBoundingClientRect().height); const hS = trs.filter(t => /SA138/.test(t.textContent)).map(t => t.getBoundingClientRect().height);
    const scr = [...document.querySelectorAll('#sheethost td')].some(td => td.textContent.trim() === '50 51 21-18');
    for (const id of W) delete S.avail[id][d]; _syRC = null; return { ser, hW, hS: hS.slice(0, 2), scr }; });
  ok('wagony: Seria = pełny numer z tabeli', r.ser[0] === '50 51 21-08' && r.ser.slice(1).every(x => x === '50 51 21-18') && r.scr, JSON.stringify(r.ser));
  ok('wagony: wiersz nie wyższy niż zwykły (jedna linia)', Math.max(...r.hW) <= Math.max(...r.hS) + 1, JSON.stringify(r));
});
