const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  const r = await pg.evaluate(() => {
    const p = curPraca(); const ob = p.obiegi.find(o => o.id === '803-31'); const d = G.cols.find(c => c.date).date;
    const rows = depotOrder(ob.rows).rows.filter(r => runsOn(r, d));
    const k = rows.findIndex(r => !depotOf(r.od) && !depotOf(r.do) && r.prz >= '09:30' && /Gdynia G/i.test(r.do));
    const ch = rows.map((r, i) => ({ u: r.uid, f: 'd:' + d, v: i <= k ? (i === k ? '5745+5772 GP' : '5745+5772') : '1250+1266' }));
    applyChanges(ch, 'podmiana');
    const sw = daySwaps(p, d).filter(x => x.ob === ob).map(swapTxt);
    const U = fleetUsage(); const plan = (i0, i1) => rows.slice(i0, i1).reduce((a, r) => a + (+r.km || 0), 0);
    const exp1 = plan(0, k + 1), exp2 = plan(k + 1);
    const got = id => (U.get(resolveVeh2(id) || id) || {})[d];
    const r1 = got('5745'), r2 = got('1250');
    // CIS
    applyChanges([{ u: rows[k].uid, f: 'd:' + d, v: '5745+5772 CIS' }], 'cis');
    const sw2 = daySwaps(p, d).filter(x => x.ob === ob && x.kind === 'zj').map(x => x.dep + ' ' + Math.round(x.km));
    // bez podmiany – ten sam skład cały dzień: nic nie dolicza
    applyChanges(rows.map(r => ({ u: r.uid, f: 'd:' + d, v: '1250+1266' })), 'bez');
    const none = daySwaps(p, d).filter(x => x.ob === ob).length;
    applyChanges(rows.map((r, i) => ({ u: r.uid, f: 'd:' + d, v: i <= k ? (i === k ? '5745+5772 GP' : '5745+5772') : '1250+1266' })), 'pokaz'); renderGrid(true); const td = G.tds[G.rows.findIndex(x => x.r === rows[k])][G.cols.findIndex(c => c.date === d)]; td.scrollIntoView({ block: 'center', inline: 'center' }); const sc = td.closest('.gridwrap,.wrap,[class*=scroll]') || td.parentElement.parentElement.parentElement.parentElement; let e = td.parentElement; while (e && !(e.scrollWidth > e.clientWidth && /auto|scroll/.test(getComputedStyle(e).overflowX))) e = e.parentElement; if (e) e.scrollLeft += td.getBoundingClientRect().left - 1050; window._dbg = { d, html: td.innerHTML.slice(0, 300), rect: JSON.stringify(td.getBoundingClientRect()) };
    return { dbg: window._dbg, k, station: rows[k].do, sw, zjazdKm: r1 && Math.round((r1.km - exp1) * 10) / 10, wyjazdKm: r2 && Math.round((r2.km - exp2) * 10) / 10, sw2, none };
  });
  console.log(JSON.stringify(r, null, 1));
  await pg.waitForTimeout(300); await pg.screenshot({ path: '../swap.png' });
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
