const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const y = await pg.evaluate(() => { const g = [...document.querySelectorAll('#gridwrap td.gap')].find(x => !x.parentElement.previousElementSibling.classList.contains('sumr')) || document.querySelector('#gridwrap td.gap'); window._g = g; const tr = g.parentElement; tr.scrollIntoView({ block: 'center' }); const r = g.getBoundingClientRect(); return r.top; });
  await pg.waitForTimeout(300);
  const y2 = await pg.evaluate(() => window._g.getBoundingClientRect().top);
  await pg.screenshot({ path: 'shots/bar.png', clip: { x: 0, y: y2 - 90, width: 700, height: 160 } });
  console.log(await pg.evaluate(() => { const g = document.querySelector('#gridwrap td.gap'); const tr = g.parentElement; const prev = tr.previousElementSibling, next = tr.nextElementSibling; const info = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return `${el.className} top=${r.top.toFixed(1)} h=${r.height.toFixed(1)} bt=${cs.borderTopWidth} ${cs.borderTopColor} bb=${cs.borderBottomWidth} ${cs.borderBottomColor} bg=${cs.backgroundImage.slice(0,60)}`; }; return [info(g), info(prev.children[0]), info(prev.children[1]), info(next.children[0]), info(next.children[1])].join('\n'); }));
  await b.close();
})();
