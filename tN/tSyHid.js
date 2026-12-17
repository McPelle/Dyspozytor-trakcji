/* Łatka 10.11: pojazd z Gdyni (np. SA133-029) zawsze w Sytuacji – stare usunięcie go nie ukrywa, nowe ukrywa do zmiany lokalizacji w PK+PH */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const day = sytuDays().filter(d => !syIsSample(d)).pop() || sytuDays().pop(); openTab('y:' + day);
    const fu0 = window.fleetUsage; window.fleetUsage = () => new Map();
    const f = S.fleet.find(x => sytuGrp(x) === 2 && !MECH.isCH(x.id, day) && !(x.od && day < x.od)); const id = f.id; const D = S.sytu[day] = S.sytu[day] || {};
    const has = () => sytuRows(day).some(x => x.id === id);
    const before = has();
    D._hid = [id]; delete D._hidT; const legacy = has(); /* stare usunięcie (bez czasu) */
    D._hidT = { [id]: Date.now() + 5 }; const hiddenNew = has(); /* nowe usunięcie */
    await new Promise(r => setTimeout(r, 20)); MECH.setAvailDay(id, day, 'GD'); const afterLoc = has(); /* ponownie Gdynia w PK+PH */
    MECH.setAvailDay(id, day, ''); delete D._hid; delete D._hidT;
    /* wstawienie pustego wiersza NAD zaznaczonym */ openTab('y:' + day); renderSheet(); const sh = VR._sytuSheet; const ri = sh.rows.findIndex(x => x.id === id); sh.setSel(ri, 1); syAddFree(day, ri);
    const rows = sytuRows(day); const k = rows.findIndex(x => x.id === id); const above = rows[k - 1] && /^R~/.test(rows[k - 1].id);
    /* „＋ Dodaj wiersz” z numerem pojazdu, którego nie widać (Chojnice w D i D+1) – dodaje zawsze */
    MECH.setAvailDay(id, day, 'CH'); MECH.setAvailDay(id, addDays(day, 1), 'CH'); const goneCH = !sytuRows(day).some(x => x.id === id);
    const ud = window.uiDialog; window.uiDialog = () => Promise.resolve(id.replace(/^SA/, '')); syAddRow(day, 0); await new Promise(r => setTimeout(r, 400)); window.uiDialog = ud;
    const forced = sytuRows(day).some(x => x.id === id); MECH.setAvailDay(id, day, ''); MECH.setAvailDay(id, addDays(day, 1), '');
    window.fleetUsage = fu0; return { id, before, legacy, hiddenNew, afterLoc, above, k, goneCH, forced }; });
  ok('Pojazd z Gdyni jest w Sytuacji', r.before, JSON.stringify(r));
  ok('Stare usunięcie nie ukrywa pojazdu z Gdyni', r.legacy, JSON.stringify(r));
  ok('Nowe usunięcie ukrywa wiersz', !r.hiddenNew, JSON.stringify(r));
  ok('Pusty wiersz wstawia się NAD zaznaczonym', r.above, JSON.stringify(r));
  ok('„＋ Dodaj wiersz” zawsze dodaje niewidoczny pojazd z taboru', r.goneCH && r.forced, JSON.stringify(r));
  ok('Ponowne „Gdynia” w PK+PH przywraca wiersz', r.afterLoc, JSON.stringify(r));
});
