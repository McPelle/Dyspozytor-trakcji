const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
  await pg.mouse.move(1000, 500); await pg.mouse.wheel(0, 600); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const t = document.elementsFromPoint(200, 645).find(e => e.tagName === 'TD'); t.id = 'probe'; });
  const c = await pg.context().newCDPSession(pg); await c.send('DOM.enable'); await c.send('CSS.enable');
  const { root } = await c.send('DOM.getDocument'); const { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#probe' });
  const m = await c.send('CSS.getMatchedStylesForNode', { nodeId });
  for (const r of m.matchedCSSRules) { const p = r.rule.style.cssProperties.filter(x => /background/.test(x.name) && x.value); if (p.length) console.log(r.rule.selectorList.text.slice(0, 120), '=>', p.map(x => x.name + ':' + x.value).join('; ')); }
  console.log('tr class', await pg.evaluate(() => document.getElementById('probe').parentElement.className));
  await b.close();
})();
