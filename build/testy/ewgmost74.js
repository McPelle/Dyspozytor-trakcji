// 10.74: MOST GOOGLE (Apps Script …/exec, JSONP) – test na UDAWANYM moście (żadnego prawdziwego połączenia z Google)
// użycie: node ewgmost74.js <program.html> <dane.json> <plik_ewidencji.xlsx> [N rund]
const { chromium } = require('playwright'); const fs = require('fs'); const crypto = require('crypto');
(async () => {
  const [, , H, D, X, NN] = process.argv; const N = +(NN || 50); const b = await chromium.launch(); const out = { ok: 0, bad: 0, err: [] };
  const X1 = fs.readFileSync(X); const B64 = X1.toString('base64'); const MD5 = crypto.createHash('md5').update(X1).digest('base64');
  const URL0 = 'https://script.google.com/a/macros/test-zmyslona.pl/s/TESTOWYmostZMYSLONY1234567890abcdef/exec';
  let mode = 'ok', hits = 0, same = 0;
  const p = await b.newPage(); p.on('dialog', d => d.accept());
  await p.route(/^https?:/, async r => { const u = r.request().url();
    if (u.startsWith(URL0)) { hits++; const q = new URL(u).searchParams; const cb = q.get('cb');
      if (mode === 'login') return r.fulfill({ status: 200, contentType: 'text/html', body: '<html>Zaloguj się</html>' }); /* skrypt się nie wykona → czas/błąd */
      if (mode === 'down') return r.abort();
      if (mode === 'err') return r.fulfill({ status: 200, contentType: 'application/javascript', body: `${cb}(${JSON.stringify({ ok: false, err: 'Exception: TEST' })})` });
      if (mode === 'junk') return r.fulfill({ status: 200, contentType: 'application/javascript', body: `${cb}(${JSON.stringify({ ok: true, h: 'x', b64: Buffer.from('<html>nie excel</html>'.repeat(20)).toString('base64') })})` });
      const d = q.get('h') === MD5 ? (same++, { ok: true, same: true, h: MD5 }) : { ok: true, h: MD5, b64: B64 };
      return r.fulfill({ status: 200, contentType: 'application/javascript', body: `${cb}(${JSON.stringify(d)})` }); }
    return r.abort(); });
  await p.goto('file://' + H); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); delete S.ewid; save(true); }, JSON.parse(fs.readFileSync(D, 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.uiChoice = async () => ''; }); /* okienko „Otwórz Google” przy ręcznym błędzie – zamknij */
  const E = () => p.evaluate(() => JSON.stringify(S.ewid ? Object.fromEntries(Object.entries(S.ewid).map(([m, L]) => [m, (L || []).map(({ id, ...r }) => r)])) : null));
  const bad = m => { out.bad++; if (out.err.length < 10) out.err.push(m); };
  // 0. to samo, co wczytanie pliku ręcznie (wzorzec)
  const ref = await p.evaluate(async b64 => { const s = atob(b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); await ewImport({ arrayBuffer: async () => a.buffer }, { yes: true, noOpen: true, auto: true }); const r = JSON.stringify(Object.fromEntries(Object.entries(S.ewid).map(([m, L]) => [m, (L || []).map(({ id, ...r }) => r)]))); delete S.ewid; save(true); return r; }, B64);
  // 1. podłączenie mostu
  await p.evaluate(async u => { const o = uiPrompt; uiPrompt = async () => u; try { await ewgSetup(); } finally { uiPrompt = o; } }, URL0);
  const e1 = await E(); if (e1 !== ref) bad('most: ewidencja ≠ wczytanie pliku 1:1'); else out.ok++;
  const saved = await p.evaluate(() => JSON.stringify(S)); if (saved.includes('TESTOWYmost')) bad('link mostu trafił do danych programu'); else out.ok++;
  const btn = await p.evaluate(() => ewgBtnTxt()); if (!/Google ✓/.test(btn)) bad('przycisk: ' + btn); else out.ok++;
  for (let i = 0; i < N; i++) {
    const m = ['ok', 'login', 'down', 'err', 'junk', 'ok'][i % 6]; mode = m; const before = await E(); const h0 = hits;
    await p.evaluate(() => ewgPull(i => i)).catch(() => {}); await p.evaluate(() => ewgPull(false)); await p.waitForTimeout(m === 'login' ? 50 : 100);
    await p.waitForFunction(() => !EWG.busy, null, { timeout: 40000 });
    const after = await E(); if (hits === h0) { bad('runda ' + i + ' ' + m + ': nie zapytano mostu'); continue; }
    if (after !== before) bad('runda ' + i + ' ' + m + ': ewidencja się zmieniła'); else out.ok++;
    if (after === 'null') bad('runda ' + i + ': ewidencja skasowana');
  }
  if (!same) bad('most nie dostał skrótu (zawsze pobiera cały arkusz)'); else out.ok++;
  // zmiana w Google (inny skrót) → wczytanie 1:1
  mode = 'ok'; await p.evaluate(() => { const m = Object.keys(S.ewid)[0]; S.ewid[m] = S.ewid[m].slice(1); save(); EWG.lastH = 'inny'; });
  await p.evaluate(() => ewgPull(false)); await p.waitForFunction(() => !EWG.busy, null, { timeout: 40000 }); if ((await E()) !== e1) bad('zmieniony arkusz nie wczytał się 1:1'); else out.ok++;
  // podgląd: nie pyta
  await p.evaluate(() => { window.__lm = LIVE.mode; LIVE.mode = 'view'; }); const h1 = hits; await p.evaluate(() => ewgPull(false)); if (hits !== h1) bad('podgląd pyta most'); else out.ok++; await p.evaluate(() => { LIVE.mode = window.__lm; });
  // stary sposób (link arkusza) dalej rozpoznawany; zły link odrzucony
  const ids = await p.evaluate(() => [ewgIsBridge('https://script.google.com/macros/s/AKfycbTESTOWY0123456789abcdef/exec'), ewgIsBridge('https://docs.google.com/spreadsheets/d/abc/edit'), ewgIsBridge('https://zly.example/macros/s/AKfycbTESTOWY0123456789abcdef/exec')]);
  if (JSON.stringify(ids) !== '[true,false,false]') bad('rozpoznawanie linku ' + JSON.stringify(ids)); else out.ok++;
  // kod mostu do skopiowania
  const code = await p.evaluate(() => EWG_CODE); if (!/function doGet/.test(code) || !/MD5/.test(code)) bad('kod mostu'); else out.ok++;
  // odłączenie: ewidencja zostaje
  await p.evaluate(async () => { const o = uiPrompt; uiPrompt = async () => ''; try { await ewgSetup(); } finally { uiPrompt = o; } });
  if ((await E()) !== e1 || await p.evaluate(() => !!localStorage.getItem('pracaSA.ewGLink'))) bad('odłączenie: zła ewidencja albo link został'); else out.ok++;
  out.js = await p.evaluate(() => (window.__jsErr || []).length); out.hits = hits; out.same = same;
  console.log(JSON.stringify(out)); await b.close(); })();
