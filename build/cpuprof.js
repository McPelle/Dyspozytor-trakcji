const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForFunction(() => typeof S !== 'undefined' && document.querySelector('#gridwrap td')); await pg.waitForTimeout(1500);
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  await pg.evaluate(process.argv[2]); await pg.waitForTimeout(800);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const dt = profile.timeDeltas; const cnt = new Map(); profile.samples.forEach((s, i) => cnt.set(s, (cnt.get(s) || 0) + (dt[i] || 0)));
  for (const n of profile.nodes) { const k = n.callFrame.functionName + ' ' + (n.callFrame.url.split('/').pop()) + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + (cnt.get(n.id) || 0)); }
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => (v / 1000).toFixed(0).padStart(6) + 'ms ' + k).join('\n'));
  await b.close();
})();
