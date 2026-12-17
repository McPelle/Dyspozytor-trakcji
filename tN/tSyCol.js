// kolory/formatowanie w Sytuacji: przed (10.13) i po (10.14) – według pojazdu widocznego w wierszu (seria+numer)
const { chromium } = require('playwright'); const S = process.env.S, html = process.argv[2], out = process.argv[3];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await require('./ukLoad.js')(p, html, S + '/ukopia/k17.json'); const res = {};
  for (const D of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']) {
    if (!(await p.evaluate(D => !!S.sytu[D], D))) continue;
    res[D] = await p.evaluate(D => { openTab('y:' + D); const s = VR._sytuSheet, o = {}; const ci = k => s.cols.findIndex(c => c.k === k);
      s.rows.forEach((r, ri) => { if (r.lbl || r.hala) return; const lab = (s.val(r, s.cols[ci('ser')]) + ' ' + s.val(r, s.cols[ci('nr')])).replace(/\s+/g, ' ').trim(); const tds = s.tds[ri]; if (!tds) return;
        o[lab] = s.cols.map((c, j) => { const td = tds[j]; if (!td) return ''; const cs = getComputedStyle(td); return c.k + ':' + cs.backgroundColor + '/' + cs.color + '/' + cs.fontWeight; }).join(' '); }); return o; }, D);
  }
  require('fs').writeFileSync(out, JSON.stringify(res, null, 1)); await b.close(); })();
