// 10.71: ewidencja z Google sama się odświeża – test na udawanym Google (żadnego prawdziwego połączenia)
// użycie: node ewg.js <program.html> <dane.json> <plik_ewidencji.xlsx> [N rund]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , H, D, X, NN] = process.argv; const N = +(NN || 50); const b = await chromium.launch(); const out = { ok: 0, bad: 0, err: [] };
  const X1 = fs.readFileSync(X); const ID = 'TESTOWYarkuszZMYSLONY1234567890abc';
  let mode = 'x1', hits = 0;
  const p = await b.newPage(); p.on('dialog', d => d.accept());
  await p.route(/^https?:/, async r => { const u = r.request().url();
    if (u.startsWith(`https://docs.google.com/spreadsheets/d/${ID}/export`)) { hits++;
      if (mode === 'login') return r.fulfill({ status: 200, contentType: 'text/html', body: '<html>Zaloguj się</html>' });
      if (mode === 'down') return r.abort();
      if (mode === 'empty') return r.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: fs.readFileSync(process.argv[1].replace(/ewg\.js$/, 'ewg_pusty.xlsx')) });
      return r.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: X1 }); }
    return r.abort(); });
  await p.goto('file://' + H); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); delete S.ewid; save(true); }, JSON.parse(fs.readFileSync(D, 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const E = () => p.evaluate(() => JSON.stringify(S.ewid ? Object.fromEntries(Object.entries(S.ewid).map(([m, L]) => [m, (L || []).map(({ id, ...r }) => r)])) : null)); /* bez losowych id wierszy */
  const bad = m => { out.bad++; if (out.err.length < 10) out.err.push(m); };
  // 1. podłączenie
  await p.evaluate(async id => { const o = uiPrompt; uiPrompt = async () => `https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`; try { await ewgSetup(); } finally { uiPrompt = o; } }, ID);
  const e1 = await E(); if (e1 === 'null' || e1.length < 50) bad('podłączenie: ewidencja nie wczytana'); else out.ok++;
  const saved = await p.evaluate(() => JSON.stringify(S)); if (saved.includes(ID)) bad('link trafił do danych programu (ma być tylko na urządzeniu)'); else out.ok++;
  for (let i = 0; i < N; i++) {
    const m = ['x1', 'login', 'down', 'empty', 'x1'][i % 5]; mode = m; const before = await E(); const h0 = hits;
    await p.evaluate(() => ewgPull(false)); await p.waitForTimeout(150);
    const after = await E(); if (hits === h0) { bad('runda ' + i + ' ' + m + ': nie pobrano'); continue; }
    if (after !== before) bad('runda ' + i + ' ' + m + ': ewidencja się zmieniła (' + m + ' nie może nic zmienić)'); else out.ok++;
    if (after === 'null') bad('runda ' + i + ': ewidencja skasowana');
  }
  // zmiana w Google → ewidencja się zmienia; ręczna zmiana wiersza zostaje nadpisana tylko gdy Google się zmieni
  mode = 'x1'; await p.evaluate(() => { const m = Object.keys(S.ewid)[0]; S.ewid[m] = S.ewid[m].slice(1); save(); });
  const cut = await E(); await p.evaluate(() => ewgPull(false)); await p.waitForTimeout(150); if ((await E()) !== cut) bad('ten sam arkusz Google nadpisał ręczną zmianę'); else out.ok++;
  await p.evaluate(() => { EWG.last = ''; }); await p.evaluate(() => ewgPull(false)); await p.waitForTimeout(150); if ((await E()) !== e1) bad('zmieniony arkusz nie wczytał się 1:1'); else out.ok++;
  // podgląd: nie pobiera
  await p.evaluate(() => { window.__lm = LIVE.mode; LIVE.mode = 'view'; }); const h1 = hits; await p.evaluate(() => ewgPull(false)); if (hits !== h1) bad('podgląd pobiera z Google'); else out.ok++; await p.evaluate(() => { LIVE.mode = window.__lm; });
  // odłączenie: ewidencja zostaje
  await p.evaluate(async () => { const o = uiPrompt; uiPrompt = async () => ''; try { await ewgSetup(); } finally { uiPrompt = o; } });
  if ((await E()) !== e1 || await p.evaluate(() => !!localStorage.getItem('pracaSA.ewGLink'))) bad('odłączenie: zła ewidencja albo link został'); else out.ok++;
  out.js = await p.evaluate(() => (window.__jsErr || []).length);
  console.log(JSON.stringify(out)); await b.close();
})();
