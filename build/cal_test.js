// porównanie kalendarza programu z niezależnym wzorcem (Python dateutil) dla lat 1990-2600
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const ref = JSON.parse(fs.readFileSync(__dirname + '/calref.json'));
  const b = await chromium.launch(); const ctx = await b.newContext({ timezoneId: process.env.TZT || 'Europe/Warsaw' }); const p = await ctx.newPage();
  await p.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await p.waitForTimeout(1500);
  const r = await p.evaluate(ref => {
    const bad = []; let days = 0, sat = 0, sun = 0, hol = 0, work = 0;
    for (const y of Object.keys(ref)) {
      const got = Object.keys(holidays(+y)).sort(); if (JSON.stringify(got) !== JSON.stringify(ref[y])) bad.push(y + ': ' + got.join(',') + ' vs ' + ref[y].join(','));
      // dzień po dniu przez cały rok
      let d = y + '-01-01', n = 0; const leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
      const js = new Date(Date.UTC(+y, 0, 1));
      while (d.slice(0, 4) === y) {
        n++; days++; const w = dow(d); if (w !== js.getUTCDay()) bad.push('dow ' + d);
        if (d !== js.toISOString().slice(0, 10)) bad.push('data ' + d);
        if (w === 6) sat++; if (w === 0) sun++; if (isHol(d)) hol++; if (isWork(d)) work++;
        if (isCday(d) !== (w === 0 || w === 6 || ref[y].includes(d))) bad.push('cday ' + d);
        d = addDays(d, 1); js.setUTCDate(js.getUTCDate() + 1);
      }
      if (n !== (leap ? 366 : 365)) bad.push(y + ' dni ' + n);
    }
    const y27 = Object.entries(holidays(2027)).sort().map(([d, n]) => d + ' ' + DOW_S[dow(d)] + ' ' + n);
    return { bad: bad.slice(0, 20), nbad: bad.length, days, sat, sun, hol, work, y27 };
  }, ref);
  console.log(JSON.stringify(r, null, 1)); console.log('kalendarz: lat=' + Object.keys(ref).length + ' błędy: ' + r.nbad); await b.close();
})();
