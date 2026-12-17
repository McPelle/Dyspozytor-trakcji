// Praca: „50” wpisane i „51” wklejone z Excela (pomarańczowe tło, 11/12 pt) – ten sam rozmiar czcionki; plik HTML z argumentu
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500); let bad = 0;
  const n = await pg.evaluate(() => S.prace.length);
  for (let pi = 0; pi < Math.min(n, 3); pi++) for (const pt of ['11.0pt', '12.0pt', '10.0pt']) {
    await pg.evaluate(pi => { S.cur = S.prace[pi].id; showView('grid'); renderGrid(true); }, pi); await pg.waitForTimeout(600);
    const pos = await pg.evaluate(() => { const tds = [...document.querySelectorAll('#gridwrap td.d[data-r][data-c]')].filter(td => td.offsetWidth > 20 && !td.classList.contains('x') && !td.classList.contains('sum'));
      const a = tds[5], c = a.dataset.c; const b = tds.find(t => t.dataset.c === c && +t.dataset.r > +a.dataset.r + 1); return { r1: a.dataset.r, r2: b.dataset.r, c }; });
    const cell = (r) => `#gridwrap td[data-r="${r}"][data-c="${pos.c}"]`;
    const click = async r => { await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center', inline: 'center' }), cell(r)); await pg.waitForTimeout(150); await pg.click(cell(r)); await pg.waitForTimeout(150); };
    await click(pos.r1); await pg.keyboard.press('Delete'); await pg.keyboard.type('50'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
    await click(pos.r2); await pg.keyboard.press('Delete');
    const html = `<html><head><style>.xl65{background:#F4B183;mso-pattern:black none;font-size:${pt};font-family:Calibri}</style></head><body><table><tr><td class="xl65" style="font-size:${pt}">51</td></tr></table></body></html>`;
    await pg.evaluate(async h => { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob(['51'], { type: 'text/plain' }) })]); }, html);
    await pg.keyboard.press('Control+v'); await pg.waitForTimeout(800);
    const m = await pg.evaluate(p => [p.r1, p.r2].map(r => { const td = document.querySelector(`#gridwrap td[data-r="${r}"][data-c="${p.c}"]`); const el = td.querySelector('.vc') || td; return { t: td.innerText.trim(), fs: getComputedStyle(el).fontSize, bg: getComputedStyle(td).backgroundColor, ff: getComputedStyle(el).fontFamily.slice(0, 12) }; }), pos);
    const ok = m[0].t === '50' && m[1].t === '51' && m[0].fs === m[1].fs && m[0].ff === m[1].ff && /244, 177, 131/.test(m[1].bg);
    if (!ok) bad++; console.log(pi, pt, JSON.stringify(m), ok ? 'OK' : 'ZLE');
    for (let i = 0; i < 4; i++) await pg.keyboard.press('Control+z');
  }
  console.log('błędy JS:', errs.join(' ; ') || 'brak'); console.log(bad ? 'WYNIK: ZLE ' + bad : 'WYNIK: OK'); await b.close();
})();
