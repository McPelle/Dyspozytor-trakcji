const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); await pg.route(/open-meteo/, r => r.abort());
 const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 // komórki z ramką (box-shadow inset w kolorze pomarańczowym) poza zaznaczeniem
 const scan = () => pg.evaluate(() => { const out = {}; for (const td of document.querySelectorAll('#gridwrap table.gmain td.d')) { if (td.classList.contains('cur') || td.classList.contains('insel')) continue; const cs = getComputedStyle(td); const bs = cs.boxShadow, ol = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0; if ((bs && bs !== 'none' && /inset/.test(bs)) || ol) { const k = [...td.classList].filter(c => !/^(d|colhl|rowhl|prop|fmt\w*)$/.test(c)).join('.') || 'd'; out[k] = (out[k] || 0) + 1; } } return out; });
 console.log('ramki przed:', JSON.stringify(await scan()));
 // wymuś dzień z innymi godzinami (alt)
 await pg.evaluate(() => { const p = curPraca(); const r = p.obiegi[0].rows[0]; const d = pracaDates(p)[1]; r.alt = { [d]: ['04:20', '04:29'] }; renderGrid(true); });
 console.log('ramki po alt:', JSON.stringify(await scan()));
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
