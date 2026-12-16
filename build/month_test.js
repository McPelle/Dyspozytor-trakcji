const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  const r = await pg.evaluate(() => {
    const out = {}; const s = JSON.parse(JSON.stringify(S)); s.settings.autoMonth = true;
    const D = s.prace.find(p => p.name === 'GRUDZIEŃ 2026 w (D)'); const ob = D.obiegi.find(o => o.id === 'PKM 1');
    ob.rows[0].sl = '120'; ob.rows[0].m1 = 'TESTA'; ob.rows[1].vt = '2026-12-31'; ob.rows[2].vf = '2027-01-15'; ob.rows[3].alt = { '2026-12-20': ['05:00', '05:30'], '2027-01-05': ['06:00', '06:30'] };
    const x = D.obiegi.find(o => o.id === 'PKM 2'); x.rows.forEach(r => r.vt = '2026-12-24'); // cały obieg kończy się w grudniu
    s.fmt = { [`g|${D.id}|${ob.rows[0].uid}|uw`]: { bg: '#ffffff' }, [`g|${D.id}|${ob.rows[0].uid}|d:2026-12-14`]: { bg: '#ff0000' } };
    setCellRaw(D, ob.rows[5].uid, '2026-12-31', 'SA136-007');
    const s2 = JSON.parse(JSON.stringify(s));
    const made = ensureMonths(s, '2026-12-27'); out.made = made;
    const J = s.prace.find(p => p.name === 'STYCZEŃ 2027 w (D)'); const jo = J.obiegi.find(o => o.id === 'PKM 1');
    out.order = s.prace.map(p => p.name);
    out.jan = { from: J.from, to: J.to, obiegi: J.obiegi.length, srcOb: D.obiegi.length, pkm1: jo.rows.length, srcPkm1: ob.rows.length, crew: jo.rows[0].sl + '/' + jo.rows[0].m1, vfKept: jo.rows.some(r => r.vf === '2027-01-15'), altJan: JSON.stringify(jo.rows.find(r => r.alt) && jo.rows.find(r => r.alt).alt), noPkm2: !J.obiegi.some(o => o.id === 'PKM 2'), cells: Object.keys(J.cells).length, prop: J.obiegi.find(o => o.id === 'PKM 1').prop };
    out.fmt = Object.keys(s.fmt).filter(k => k.includes(J.id)).map(k => k.split('|').pop());
    out.log = s.log[0].txt.slice(0, 300);
    // determinizm: ten sam stan → te same id
    ensureMonths(s2, '2026-12-27'); const J2 = s2.prace.find(p => p.name === 'STYCZEŃ 2027 w (D)'); out.sameId = J2.id === J.id && J2.obiegi[0].rows[0].uid === J.obiegi[0].rows[0].uid;
    // drugi raz – nic nowego
    out.again = ensureMonths(s, '2026-12-28');
    // za wcześnie
    const s3 = JSON.parse(JSON.stringify(S)); s3.settings.autoMonth = true; out.early = ensureMonths(s3, '2026-12-20');
    // kalendarz H: istniejąca zakładka STYCZEŃ (H) blokuje D i C
    const s4 = JSON.parse(JSON.stringify(S)); s4.settings.autoMonth = true; const h = JSON.parse(JSON.stringify(s4.prace[0])); Object.assign(h, { id: 'hh', name: 'STYCZEŃ 2027', cal: 'H', from: '2027-01-01', to: '2027-01-31', cells: {} }); s4.prace.push(h); out.withH = ensureMonths(s4, '2026-12-27');
    // dodatek „(10-20)” na część miesiąca nie psuje nazwy i nie blokuje
    const s5 = JSON.parse(JSON.stringify(S)); s5.settings.autoMonth = true; const ad = JSON.parse(JSON.stringify(s5.prace[0])); Object.assign(ad, { id: 'ad', name: 'GRUDZIEŃ 2026 w (D) (20-31)', from: '2026-12-20', to: '2026-12-31', cells: {}, obiegi: [{ id: 'SEZON 1', rows: [{ ...s5.prace[0].obiegi[0].rows[0], uid: 'zz1', nr: '99999' }] }] }); s5.prace.push(ad);
    out.addon = ensureMonths(s5, '2026-12-27'); const J5 = s5.prace.find(p => p.name === 'STYCZEŃ 2027 w (D)'); out.addonOb = J5 && J5.obiegi.some(o => o.id === 'SEZON 1');
    // wiele miesięcy naraz (program nieotwierany 3 miesiące)
    const s6 = JSON.parse(JSON.stringify(S)); s6.settings.autoMonth = true; out.multi = ensureMonths(s6, '2027-03-05');
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  // widok stycznia: renderuje się, propozycja widoczna, bez błędów
  await pg.evaluate(() => { S.settings.autoMonth = true; ensureMonths(S, '2026-12-27'); const J = S.prace.find(p => p.name === 'STYCZEŃ 2027 w (D)'); S.cur = J.id; S.tab = 'p:' + J.id; renderAll(); });
  await pg.waitForTimeout(500);
  const v = await pg.evaluate(() => ({ rows: G.rows.length, prop: document.querySelectorAll('#gridwrap td.prop').length, title: document.querySelector('#gridwrap th.title') && document.querySelector('#gridwrap th.title').textContent.slice(0, 80) }));
  console.log('widok', JSON.stringify(v));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
