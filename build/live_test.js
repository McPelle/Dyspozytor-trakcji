const { chromium } = require('playwright');
const F = 'file://' + __dirname + '/' + (process.env.F || 'dev.html');
const DB = 'http://127.0.0.1:8765';
(async () => {
  const b = await chromium.launch(); const errs = []; const out = (...a) => console.log(...a);
  const mk = async () => { const c = await b.newContext({ viewport: { width: 1600, height: 900 } }); await c.route(/open-meteo/, r => r.abort());
    await c.route(/identitytoolkit/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ idToken: 'T1', refreshToken: 'R1', expiresIn: '3600' }) }));
    await c.route(/securetoken/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ id_token: 'T1', refresh_token: 'R1', expires_in: '3600' }) }));
    const pg = await c.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); }); return pg; };
  // znajdź edytowalną komórkę dnia
  const pick = (pg, skip = 0) => pg.evaluate(skip => { let n = 0; for (let r = 0; r < G.rows.length; r++) for (let c = 0; c < G.cols.length; c++) { const row = G.rows[r], col = G.cols[c]; if (col.date && row.r && isEditable(row, col) && !getCell(curPraca(), row.r.uid, col.date) && n++ >= skip) return { r, c, u: row.r.uid, d: col.date, p: curPraca().id }; } }, skip);
  const type = async (pg, cell, v) => { await pg.evaluate(c => { setSel(c.r, c.c); document.querySelector('#gridwrap').focus(); }, cell); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); };
  const val = (pg, cell) => pg.evaluate(c => { const p = S.prace.find(x => x.id === c.p); return p ? getCell(p, c.u, c.d) : 'BRAK PRACY'; }, cell);

  // 1. edytor A
  const A = await mk(); await A.goto(F); await A.waitForTimeout(1500);
  out('wskaźnik A:', await A.textContent('#liveInd'));
  await A.click('#liveInd'); await A.waitForTimeout(200);
  await A.evaluate(() => document.querySelectorAll('.livedlg details').forEach(d => d.open = true));
  out('domyślny serwer:', await A.evaluate(() => document.querySelectorAll('.livedlg input')[0].value));
  const ins = A.locator('.livedlg input'); await ins.nth(0).fill(DB); 
  out('A przycisk:', await A.textContent('.livedlg .uibtn .btn.pri'), '| pól logowania:', await A.locator('.livedlg input[type=password], .livedlg input[type=email]').count()); await A.click('.livedlg .uibtn .btn.pri'); await A.waitForTimeout(2000);
  const links = await A.evaluate(() => [liveViewLink(), liveEditLink(), LIVE.mode]); out('tryb A:', links[2], '| wskaźnik:', await A.textContent('#liveInd'));
  const srv = await (await fetch(DB + '/rooms/' + (await A.evaluate(() => LIVE.room)) + '/parts.json')).json();
  out('na serwerze części:', Object.keys(srv || {}).length);
  await A.keyboard.press('Escape');
  // 2. podgląd B
  const B = await mk(); const vlink = links[0].replace(/^.*#/, F + '#'); await B.goto(vlink); await B.waitForTimeout(2500);
  out('wskaźnik B:', await B.textContent('#liveInd'), '| nakładka:', await B.$('#liveOv') ? 'jest' : 'brak');
  const cell = await pick(A);
  await type(A, cell, '028'); await A.waitForTimeout(2500);
  out('A wpisał 028 → B widzi:', await val(B, cell));
  // B nie może pisać
  const c2 = await pick(B, 3); await type(B, c2, '999'); await B.waitForTimeout(300);
  out('B próbował wpisać 999 → u B:', JSON.stringify(await val(B, c2)), '| zapis lokalny B:', await B.evaluate(() => localStorage.getItem(LS_KEY) ? 'JEST' : 'brak'));
  // 3. drugi edytor C przez link edycji
  const C = await mk(); await C.goto(links[1].replace(/^.*#/, F + '#')); await C.waitForTimeout(1800);
  out('C okno:', await C.textContent('.livedlg .uibtn .btn.pri'), '| pól logowania:', await C.locator('.livedlg input[type=password], .livedlg input[type=email]').count()); await C.click('.livedlg .uibtn .btn.pri'); await C.waitForTimeout(1500);
  await C.click('.uiov .btn.pri'); await C.waitForTimeout(2000); // OK = wczytaj z serwera
  await C.keyboard.press('Escape');
  out('C po dołączeniu widzi wpis A:', await val(C, cell));
  const cell3 = await pick(C, 5); await type(C, cell3, '031'); await C.waitForTimeout(2500);
  out('C wpisał 031 → A widzi:', await val(A, cell3), '| B widzi:', await val(B, cell3));
  // A zmienia, C widzi
  await type(A, cell, '032'); await A.waitForTimeout(2500);
  out('A zmienił na 032 → C:', await val(C, cell), 'B:', await val(B, cell));
  // 4. A po ponownym uruchomieniu (np. po zaniku prądu)
  await A.reload(); await A.waitForTimeout(3000);
  out('A po restarcie tryb:', await A.evaluate(() => LIVE.mode), '| ma wpis C:', await val(A, cell3), '|', await A.textContent('#liveInd'));
  const cell4 = await pick(A, 8); await type(A, cell4, '028'); await A.waitForTimeout(2500);
  out('A po restarcie wpisał → B:', await val(B, cell4), 'C:', await val(C, cell4));
  out('errors', JSON.stringify(errs));
  await b.close(); process.exit(0);
})();
