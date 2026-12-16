// agP t8: wielokrotne wyłączenia z rzędu w losowych chwilach (także w trakcie uruchamiania programu), każde ponowne uruchomienie BEZ internetu.
// Program musi zawsze wstać z ikonki (z pamięci), z ostatnimi danymi.
const L = require('./lib'); const ok = L.report('t8_offline'); const fs = require('fs');
(async () => {
  const TAG = process.env.TAG || ''; const PROF = __dirname + '/prof_t8' + TAG; fs.rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_t8' + TAG); const srv = await L.server(site, 8808); const URL = 'http://127.0.0.1:8808/index.html';
  let I = await L.launch(PROF); await L.open(I, URL); await I.pg.evaluate(async () => { await navigator.serviceWorker.ready; }); await L.sleep(1500);
  const N = +(process.env.N || 16); let fails = [], lost = [], last = null; const ALL = [];
  for (let i = 0; i < N; i++) {
    // wpis, a potem wyłączenie w losowej chwili
    const tok = 'OFF' + i + 'Q'; const c = await L.findCell(I.pg, 4 + i).catch(() => null);
    if (c) { await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); }, [...c, tok]).catch(() => { }); last = tok; }
    await L.sleep(i % 4 === 0 ? 5 : 150 + Math.floor(Math.random() * 1500));
    ALL.push(...I.errs); await L.kill(I);
    // co trzecie uruchomienie: wyłączenie w trakcie startu programu (bez internetu)
    if (i % 3 === 2) { I = await L.launch(PROF); srv.mode = 'down'; I.pg.goto(URL).catch(() => { }); await L.sleep(200 + Math.floor(Math.random() * 2500)); await L.kill(I); }
    I = await L.launch(PROF); srv.mode = 'down'; const e = await L.open(I, URL, { timeout: 20000, settle: 1200, noRetry: true }); srv.mode = 'ok';
    if (e) { srv.mode = 'down'; await I.pg.goto(URL.replace('index.html', 'nope')).catch(() => { }); srv.mode = 'ok'; await I.pg.goto(URL.replace('index.html', 'nope')).catch(() => { });
      console.log('DIAG', i, await I.pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const ks = await caches.keys(); const m = []; for (const k of ks) { const c = await caches.open(k); const x = await c.match('./index.html'); m.push(k + ':' + (x ? (await x.clone().text()).length : 'brak')); } return JSON.stringify({ reg: !!r, act: r && r.active && r.active.state, inst: r && !!r.installing, wait: r && !!r.waiting, ctl: !!navigator.serviceWorker.controller, m }); }).catch(x => x.message));
      fails.push(i + ':' + e.slice(0, 60)); await L.open(I, URL, { noRetry: true }); continue; }
    const seen = await I.pg.evaluate(t => t.filter(x => JSON.stringify(S).includes(x)), Array.from({ length: i + 1 }, (_, k) => 'OFF' + k + 'Q'));
    if (i % 4 !== 0 && !seen.includes(tok)) lost.push(tok);
    await I.pg.keyboard.press('Escape').catch(() => { });
  }
  ok(`${N} wyłączeń z rzędu: program zawsze wstał bez internetu`, !fails.length, fails.join(' | '));
  ok('wpisy zrobione ≥150 ms przed wyłączeniem nie zginęły', !lost.length, lost.join(','));
  ALL.push(...I.errs); ok('bez błędów JS', !ALL.length, ALL.slice(0, 5).join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
