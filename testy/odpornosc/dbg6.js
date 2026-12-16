const L = require('./lib');
(async () => { const I = await L.launch(__dirname + '/prof_dbg6'); await L.open(I, 'http://127.0.0.1:8806/index.html');
  console.log(await I.pg.evaluate(() => { const cl = x => JSON.parse(JSON.stringify(x)); const base = cl(S), mine = cl(S), th = cl(S); const p = mine.prace[0], q = th.prace[0]; const u1 = p.obiegi[0].rows[0].uid, u2 = p.obiegi[0].rows[1].uid; const d = Object.keys(p.cells[u1] || {})[0] || '2026-12-05';
    (p.cells[u1] ||= {})[d] = 'MINE1'; (q.cells[u2] ||= {})[d] = 'THEIRS1'; th._t = (S._t || 0) + 5;
    const r = mwMerge(base, mine, th); const js = JSON.stringify(r); const Bp = mwParts(base), Mp = mwParts(mine), Tp = mwParts(th); const diffM = Object.keys(Mp).filter(k => Mp[k] !== Bp[k]), diffT = Object.keys(Tp).filter(k => Tp[k] !== Bp[k]);
    return [js.includes('MINE1'), js.includes('THEIRS1'), diffM, diffT]; }));
  await L.kill(I); process.exit(0); })();
