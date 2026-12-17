// Dopisek „-0 km” przy jednostce w Pracy = km od PK od zera (każda Praca D/C)
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => {
    const out = { parse: {} };
    for (const v of ['2233-0 km', '2233 - 0 km', '2233-0km', '2233-0 kilometrów', '2233-1 250 km', '2233', '2233-PK']) out.parse[v] = kmNoteFor(v, resolveVeh2('2233'));
    out.skladA = kmNoteFor('2208+2233-0 km', resolveVeh2('2233')); out.skladB = kmNoteFor('2208+2233-0 km', resolveVeh2('2208'));
    // znajdź pojazd km-od-PK z kursami w Pracy w jakimś dniu
    const U = fleetUsage(); let pick = null;
    for (const [vid, days] of U) { const f = MECH.veh(vid); if (!f || !kmpkVeh(f)) continue; const ds = Object.keys(days).sort(); for (const d of ds) { const x = days[d]; if (x.rows.length >= 1 && x.km > 0) { pick = { vid, d, x }; break; } } if (pick) break; }
    if (!pick) { const p0 = S.prace[0]; const d0 = pracaDates(p0)[2]; const vid0 = resolveVeh2('2233'); let n = 0; for (const ob of p0.obiegi) { const rr = ob.rows.filter(r => runsOn(r, d0) && !r.strike && +r.km > 0); if (rr.length >= 2) { for (const r of rr.slice(0, 3)) setCellRaw(p0, r.uid, d0, '2233'); n = 1; break; } } MECH.invalidate(); const x = fleetUsage().get(vid0)[d0]; out.made = n; pick = { vid: vid0, d: d0, x }; }
    const { vid, d, x } = pick; out.vid = vid; out.d = d; out.dayKm = Math.round(x.km);
    const rr = x.rows[0]; const p = rr.p; const old = getCell(p, rr.r.uid, d); out.old = old;
    const tok = vehTokens(old).find(t => (resolveVeh2(t) || t) === vid);
    setCellRaw(p, rr.r.uid, d, old + '-0 km'); MECH.invalidate();
    const C = kmpkC(vid); out.corr = C && C[d];
    const ser = kmpkSeries(vid, [d, addDays(d, 1)]); out.used = ser[d] && ser[d].used; out.usedNext = ser[addDays(d, 1)] && ser[addDays(d, 1)].used;
    out.nextKm = Math.round(((U.get(vid) || {})[addDays(d, 1)] || {}).km || 0);
    out.st = (MECH.status(vid, 'P1', d) || {}).kmLeft; out.cyc = (MECH.cycle(MECH.veh(vid)).P1 || {}).km;
    // usunięcie dopisku = liczy program
    setCellRaw(p, rr.r.uid, d, old); MECH.invalidate(); const C2 = kmpkC(vid); out.after = C2 ? C2[d] : null;
    // druga Praca (C) – ten sam mechanizm: sprawdź, że funkcja widzi wszystkie Prace
    out.prace = S.prace.map(q => q.cal + ':' + (q.name || '')).join(',');
    return out;
  });
  console.log(JSON.stringify(r));
  ok('„2233-0 km” → 0', r.parse['2233-0 km'] === 0); ok('„2233 - 0 km” → 0', r.parse['2233 - 0 km'] === 0); ok('„2233-0km” → 0', r.parse['2233-0km'] === 0);
  ok('„0 kilometrów” → 0', r.parse['2233-0 kilometrów'] === 0); ok('„1 250 km” → 1250', r.parse['2233-1 250 km'] === 1250);
  ok('bez dopisku → brak', r.parse['2233'] == null && r.parse['2233-PK'] == null);
  ok('skład: dopisek dla jednostki przed nim', r.skladA === 0 && r.skladB == null);
  ok('znaleziono pojazd do testu', !!r.vid);
  ok('korekta = km dnia od kursu z dopiskiem', r.corr === r.dayKm, r.corr + ' vs ' + r.dayKm);
  ok('km od PK na koniec dnia liczy od zera', r.used === r.dayKm, r.used);
  ok('następny dzień dolicza dalej', r.usedNext == null || Math.abs(r.usedNext - (r.dayKm + r.nextKm)) <= 1, r.usedNext);
  ok('status P1: zostało = cykl − km dnia', r.st == null || Math.abs(r.st - (r.cyc - r.dayKm)) <= 1, r.st);
  ok('usunięcie dopisku → liczy program', r.after == null);
});
