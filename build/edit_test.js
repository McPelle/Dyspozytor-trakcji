const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/' + (process.argv[2] || 'dev.html')); await pg.waitForTimeout(1500);
  const log = (...a) => console.log(...a);
  // przewiń w prawo i sprawdź co jest pod zamrożoną częścią
  await pg.evaluate(() => document.querySelector('#gridwrap').scrollLeft = 900); await pg.waitForTimeout(300);
  log('pod x=1200,y=300:', await pg.evaluate(() => { const e = document.elementFromPoint(1200, 300); const td = e.closest('td'); return td ? td.className + ' c=' + td.dataset.c : e.tagName; }));
  log('pod x=60,y=300:', await pg.evaluate(() => { const e = document.elementFromPoint(60, 300); const td = e.closest('td'); return td ? td.className : e.tagName; }));
  // klik w dzień za zamrożonymi kolumnami
  const fzW = await pg.evaluate(() => { const g = document.querySelector('table.gfz'); return g ? g.offsetWidth : 0; });
  log('fzW', fzW);
  await pg.mouse.click(fzW + 60, 300); await pg.waitForTimeout(200);
  log('sel po kliku:', await pg.evaluate(() => JSON.stringify(G.sel) + ' ' + G.cols[G.sel.c].k));
  await pg.keyboard.type('28'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  log('wartość:', await pg.evaluate(() => { const r = G.rows[G.sel.r - 1]; return getCell(curPraca(), r.r.uid, G.cols[G.sel.c].date); }));
  // strzałki w prawo – czy zaznaczona komórka widoczna
  for (let i = 0; i < 8; i++) await pg.keyboard.press('ArrowRight');
  await pg.waitForTimeout(200);
  log('po 8x prawo:', await pg.evaluate(() => { const td = document.querySelector('td.cur'); const w = document.querySelector('#gridwrap'); const fz = [...document.querySelectorAll('thead tr.h1 th.fz')].reduce((a, t) => a + t.offsetWidth, 0); const L = td.offsetLeft - w.scrollLeft; return 'c=' + td.dataset.c + ' left na ekranie=' + L + ' (min ' + fz + ') prawy=' + (L + td.offsetWidth) + ' / ' + w.clientWidth; }));
  for (let i = 0; i < 12; i++) await pg.keyboard.press('ArrowLeft');
  await pg.waitForTimeout(200);
  log('po 12x lewo:', await pg.evaluate(() => { const td = document.querySelector('td.cur'); const w = document.querySelector('#gridwrap'); return 'k=' + G.cols[G.sel.c].k + ' scrollLeft=' + w.scrollLeft; }));
  // edycja maszynisty: Home -> kolumna m1
  await pg.evaluate(() => { G.sel.c = G.cols.findIndex(c => c.k === 'sl'); paintSel(); });
  await pg.keyboard.type('41'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(200);
  await pg.keyboard.type('KOWALSKI'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  log('służba/maszynista:', await pg.evaluate(() => { const r = G.rows[G.sel.r - 1].r; return r.sl + ' / ' + r.m1 + ' | rows with KOWALSKI: ' + curPraca().obiegi.flatMap(o => o.rows).filter(x => x.m1 === 'KOWALSKI').length; }));
  // dwuklik
  const box = await pg.evaluate(() => { const td = G.tds[5][G.cols.findIndex(c => c.k === 'uw')]; const r = td.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await pg.mouse.dblclick(box[0], box[1]); await pg.waitForTimeout(200);
  log('edytor po dwukliku:', await pg.evaluate(() => !!(G.ed && document.activeElement && document.activeElement.tagName)));
  await pg.keyboard.press('Escape');
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(200);
  log('ctrl+z ok, errors:', JSON.stringify(errs));
  await pg.screenshot({ path: 'shots/edit.png' });
  await b.close();
})();
