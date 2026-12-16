const { chromium } = require('playwright');
const F = 'file://' + __dirname + '/' + (process.env.F || 'dev.html');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = (...a) => console.log(...a);
  const c = await b.newContext({ viewport: { width: 1600, height: 900 } }); await c.route(/open-meteo/, r => r.abort());
  const pg = await c.newPage(); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(F); await pg.waitForTimeout(1500);
  const pick = (skip = 0) => pg.evaluate(skip => { let n = 0; for (let r = 0; r < G.rows.length; r++) for (let c = 0; c < G.cols.length; c++) { const row = G.rows[r], col = G.cols[c]; if (col.date && row.r && isEditable(row, col) && !getCell(curPraca(), row.r.uid, col.date) && n++ >= skip) return { r, c, u: row.r.uid, d: col.date, p: curPraca().id }; } }, skip);
  const val = cell => pg.evaluate(c => getCell(S.prace.find(x => x.id === c.p), c.u, c.d), cell);
  // A: kopia godzinowa
  const cell = await pick(); await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell);
  await pg.keyboard.type('028'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500);
  out('kopie po 1. zmianie:', await pg.evaluate(async () => (await snapAll()).length));
  await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell);
  await pg.keyboard.type('031'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(800);
  out('wartość teraz:', await val(cell));
  await pg.click('#saveInd'); await pg.waitForTimeout(500);
  out('okno kopii wierszy:', await pg.locator('.bkdlg .bklist tr').count());
  await pg.locator('.bkdlg .bklist tr').nth(1).locator('button').click(); await pg.waitForTimeout(200);
  await pg.click('.uiov:last-child .btn.pri'); await pg.waitForTimeout(800);
  out('po przywróceniu wartość:', JSON.stringify(await val(cell)), '| kopii:', await pg.evaluate(async () => (await snapAll()).map(s => s.kind).join(',')));
  // A: kopia bieżąca w IndexedDB ratuje, gdy zapis główny zniknie
  await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell);
  await pg.keyboard.type('032'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(4000);
  await pg.evaluate(() => { localStorage.removeItem(LS_KEY); }); await pg.reload(); await pg.waitForTimeout(2500);
  out('po skasowaniu zapisu głównego i restarcie:', await val(cell));
  // B: niezatwierdzony wpis
  const cell2 = await pick(2); await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell2);
  await pg.keyboard.type('033'); await pg.waitForTimeout(200); // bez Enter – „zanik prądu”
  out('szkic zapisany:', await pg.evaluate(() => !!localStorage.getItem('pracaSA.draft')));
  await pg.reload(); await pg.waitForTimeout(2600);
  out('pytanie po restarcie:', (await pg.textContent('.uiov .uimsg') || '').replace(/\s+/g, ' ').slice(0, 140));
  await pg.click('.uiov .btn.pri'); await pg.waitForTimeout(500);
  out('wartość wpisana ze szkicu:', await val(cell2), '| szkic usunięty:', await pg.evaluate(() => !localStorage.getItem('pracaSA.draft')));
  // B: Enter czyści szkic
  await pg.evaluate(c => { setSel(c.r, c.c + 1); document.querySelector('#gridwrap').focus(); }, cell2);
  await pg.keyboard.type('X'); await pg.keyboard.press('Escape');
  out('Esc czyści szkic:', await pg.evaluate(() => !localStorage.getItem('pracaSA.draft')));
  // C: przypomnienie
  await pg.evaluate(() => { localStorage.setItem('pracaSA.fileBk', JSON.stringify({ t: Date.now() - 25 * 3600e3, e: 1 })); S._e = Date.now(); fileBkCheck(); });
  out('przypomnienie:', ((await pg.textContent('#bkNote')) || '').slice(0, 90));
  await pg.click('#bkNote .btn:not(.pri)');
  await pg.evaluate(() => fileBkCheck()); out('po „Za 4 godziny” ukryte:', !(await pg.$('#bkNote')));
  out('errors', JSON.stringify(errs));
  await b.close();
})();
