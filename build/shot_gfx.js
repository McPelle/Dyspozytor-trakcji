// Zrzuty ekranu podglądu grafiki: node shot_gfx.js [sekcje...]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const out = path.join(__dirname, 'shots');
  fs.mkdirSync(out, { recursive: true });
  const all = [
    ['svg', 1400, 1100], ['icons', 1400, 900], ['net', 1300, 760],
    ['3d-day', 1300, 740], ['3d-night', 1300, 740], ['3d-hel', 1300, 740], ['3d-chase', 1300, 740], ['models', 1300, 820], ['depot', 1300, 740]
  ];
  const want = process.argv.slice(2);
  const list = want.length ? all.filter(a => want.some(w => a[0].startsWith(w))) : all;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let errors = 0;
  for (const [sec, w, h] of list) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { errors += m.type() === 'error'; console.log(`[${sec}] ${m.type()}: ${m.text()}`); } });
    page.on('pageerror', e => { errors++; console.log(`[${sec}] pageerror: ${e.message}`); });
    const extra = process.env.Q ? '&' + process.env.Q : '';
    await page.goto('file://' + path.join(__dirname, 'preview_gfx.html') + '?sec=' + sec + extra);
    await page.waitForTimeout(sec.startsWith('3d') || sec === 'depot' || sec === 'models' ? 7000 : 600);
    const el = await page.$('section');
    const file = path.join(out, (process.env.PREFIX || 'gfx2_') + sec + '.png');
    if (el) await el.screenshot({ path: file }); else await page.screenshot({ path: file });
    console.log('zapisano', file);
    await page.close();
  }
  await browser.close();
  console.log('błędy konsoli:', errors);
})();
