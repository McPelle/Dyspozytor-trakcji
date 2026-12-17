// stare dane (rozmiar z Excela zapisany wcześniej) + ręczny rozmiar z menu w Pracy i w Licznikach/PK+PH; plik HTML z argumentu
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500); let bad = 0;
  await pg.evaluate(() => { S.cur = S.prace[0].id; showView('grid'); renderGrid(true); }); await pg.waitForTimeout(600);
  const pos = await pg.evaluate(() => { const tds = [...document.querySelectorAll('#gridwrap td.d[data-r][data-c]')].filter(td => td.offsetWidth > 20 && !td.classList.contains('sum')); const a = tds[5]; return { r: +a.dataset.r, c: +a.dataset.c }; });
  const sel = `#gridwrap td[data-r="${pos.r}"][data-c="${pos.c}"]`, sel2 = `#gridwrap td[data-r="${pos.r + 1}"][data-c="${pos.c}"]`;
  await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center', inline: 'center' }), sel);
  await pg.click(sel); await pg.keyboard.press('Delete'); await pg.keyboard.type('51'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  await pg.click(sel2); await pg.keyboard.press('Delete'); await pg.keyboard.type('50'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  // stary zapis: tło + rozmiar 13 z Excela (bez znacznika ręcznego)
  await pg.evaluate(p => { const P = S.prace.find(x => x.id === S.cur); const row = G.rows[p.r], col = G.cols[p.c]; S.fmt[gridFmtKey(P, row, col)] = { bg: '#f4b183', fs: 13 }; renderGrid(true); }, pos); await pg.waitForTimeout(500);
  const fs = s => pg.evaluate(s => { const td = document.querySelector(s); return getComputedStyle(td.querySelector('.vc') || td).fontSize; }, s);
  let a = await fs(sel), b2 = await fs(sel2); console.log('stary wpis z Excela:', a, 'vs', b2, a === b2 ? 'OK' : 'ZLE'); if (a !== b2) bad++;
  // ręcznie z menu: 20
  await pg.click(sel); await pg.waitForTimeout(200); await pg.evaluate(() => fmtSet('fs', 20, 'rozmiar')); await pg.waitForTimeout(500);
  a = await fs(sel); console.log('ręcznie 20 z menu:', a, a === '20px' ? 'OK' : 'ZLE'); if (a !== '20px') bad++;
  await pg.reload(); await pg.waitForTimeout(2500); await pg.evaluate(() => { S.cur = S.prace[0].id; showView('grid'); renderGrid(true); }); await pg.waitForTimeout(600);
  a = await fs(sel); console.log('po ponownym otwarciu:', a, a === '20px' ? 'OK' : 'ZLE'); if (a !== '20px') bad++;
  console.log('błędy JS:', errs.join(' ; ') || 'brak'); console.log(bad ? 'WYNIK: ZLE ' + bad : 'WYNIK: OK'); await b.close();
})();
