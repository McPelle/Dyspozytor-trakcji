/* Łatka 10.12: numer pociągu z Pracy przed istniejącym wpisem: „PH” + plan 9404 → „9404 - PH” (z odstępami); położenie z Pracy */
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const day = sytuDays().filter(d => !syIsSample(d)).pop() || sytuDays().pop(); openTab('y:' + day);
    const f = S.fleet.find(x => sytuGrp(x) === 2 && !MECH.isCH(x.id, day)); const id = f.id; const D = S.sytu[day] = S.sytu[day] || {}; const keep = JSON.stringify(D[id] || null);
    const fu0 = window.fleetUsage; const nd = addDays(day, 1);
    const U = new Map([[id, { [day]: { rows: [{ r: { nr: '9401', od: 'Hel', do: 'Gdynia Gł.', odj: '18:10', rodz: 'R' }, ob: { id: 'X1' } }] }, [nd]: { rows: [{ r: { nr: '9404', od: 'Gdynia Gł.', do: 'Hel', odj: '06:10', rodz: 'R' }, ob: { id: 'X1' } }] } }]]);
    window.fleetUsage = () => U; _syAU = null; _syAC = new Map(); const r1 = { id }; const g = () => sytuGet(day, r1, 'pr');
    const P = S.sytu[addDays(day, -1)]; if (P && P[id]) delete P[id];
    D[id] = { pr: 'PH' }; const a = g(); D[id] = { pr: 'przegląd hamulca' }; const b = g();
    D[id] = { pr: '9404-PH' }; const c = g(); delete D[id]; sytuSet(day, { id }, 'pr', '9999-PH'); const man = g(); /* wpis ręczny (wpisany w komórkę) */ D[id] = { pr: '9999-PH', _s: { pr: 1 } }; const soft = g();
    D[id] = { pr: 'PH' }; const pol = sytuGet(day, r1, 'pol');
    window.fleetUsage = fu0; _syAU = null; _syAC = new Map(); if (keep === 'null') delete D[id]; else D[id] = JSON.parse(keep);
    return { a, b, c, man, soft, pol }; });
  ok('„PH” + plan 9404 → „9404 - PH” (z odstępami)', r.a === '9404 - PH', JSON.stringify(r));
  ok('Dowolny wpis zostaje za numerem pociągu', r.b === '9404 - przegląd hamulca', JSON.stringify(r));
  ok('Już wpisane „9404-PH” → „9404 - PH”', r.c === '9404 - PH', JSON.stringify(r));
  ok('Ręczny inny numer wygrywa', r.man === '9999 - PH', JSON.stringify(r));
  ok('Przepisany (podpowiedź) inny numer → numer z Pracy + dopisek', r.soft === '9404 - PH', JSON.stringify(r));
  ok('Położenie z Pracy', /GDYNIA/.test(r.pol), JSON.stringify(r));
});
