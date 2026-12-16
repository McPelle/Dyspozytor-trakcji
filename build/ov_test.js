const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  await pg.mouse.move(1000, 500); await pg.mouse.wheel(0, 600); await pg.keyboard.down('Shift'); await pg.mouse.wheel(0, 600); await pg.keyboard.up('Shift'); await pg.mouse.wheel(500, 0); await pg.waitForTimeout(300);
  console.log(await pg.evaluate(() => { const out = []; for (const [x, y] of [[200, 645], [120, 645], [300, 645]]) { const els = document.elementsFromPoint(x, y).slice(0, 4).map(e => { const cs = getComputedStyle(e); return `${e.tagName}.${e.className}|pos=${cs.position}|z=${cs.zIndex}|bg=${cs.backgroundColor}|tf=${cs.transform.slice(0,20)}|${(e.textContent||'').slice(0,15)}`; }); out.push(els.join('\n   ')); } return out.join('\n'); }));
  await b.close();
})();
