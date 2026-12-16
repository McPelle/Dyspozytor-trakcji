const { chromium } = require('playwright'); const { spawn } = require('child_process'); const http = require('http'); const fs = require('fs'); const path = require('path');
require('child_process').execSync(__dirname + '/mksite.sh ' + __dirname + '/site_t0' + (process.env.TAG || '')); const SITE = __dirname + '/site_t0' + (process.env.TAG || ''), PROF = __dirname + '/prof' + (process.env.TAG || ''); let port = 9600, srv = null, up = true;
function serve() { srv = http.createServer((q, s) => { if (!up) { s.destroy(); return; } const f = path.join(SITE, q.url.split('?')[0].replace(/^\/$/, '/index.html')); if (!fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webmanifest') ? 'application/manifest+json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }); return new Promise(r => srv.listen(8790, r)); }
async function start() { const p = spawn(chromium.executablePath(), ['--headless=new', '--no-sandbox', `--remote-debugging-port=${++port}`, `--user-data-dir=${PROF}`, 'about:blank'], { stdio: 'ignore' }); let b; for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 300)); try { b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; } catch (e) { } } const pg = b.contexts()[0].pages()[0]; await pg.setViewportSize({ width: 1600, height: 900 }); return { p, pg }; }
const state = pg => pg.evaluate(() => { const sh = XA.sh(); const w = sh ? sh.wrap : document.querySelector('#gridwrap'); return { tab: curTabKey(), sel: JSON.stringify(XA.rect()), scroll: w ? w.scrollTop : -1, has: JSON.stringify(S).includes('PRADX'), ed: sh ? (sh.ed ? sh.ed.inp.value : null) : (G.ed ? G.ed.inp.value : null), view: S.view }; });
let fail = 0; const ok = (n, v, d) => { console.log((v ? 'OK  ' : 'ZLE ') + n + (d ? ' → ' + d : '')); if (!v) fail++; };
(async () => { fs.rmSync(PROF, { recursive: true, force: true }); await serve();
  let { p, pg } = await start(); await pg.goto('http://localhost:8790/index.html'); await pg.waitForTimeout(4000);
  await pg.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready).catch(() => { }); await pg.waitForTimeout(1500);
  // praca: zakładka Liczniki, wpis, przewinięcie, zaznaczenie, niedokończony wpis
  await pg.evaluate(async () => { showView('grid'); const k = sheetTabsAll().map(x => x.key).find(k => k.startsWith('l:')); openTab(k); await new Promise(r => setTimeout(r, 700)); const sh = XA.sh(); let done = 0; for (let r = 3; r < 60 && done < 1; r++) for (let c = 0; c < XA.nC(); c++) if (sh.canEdit(XA.row(r), XA.col(c)) && !XA.col(c).list) { XA.select(r, c); XA.write([['PRADX']]); done = 1; break; } sh.wrap.scrollTop = 300; });
  await pg.waitForTimeout(300);
  const tgt = await pg.evaluate(() => { const sh = XA.sh(); for (let r = 12; r < 80; r++) for (let c = 0; c < XA.nC(); c++) if (sh.canEdit(XA.row(r), XA.col(c)) && !XA.col(c).list) { XA.select(r, c); sh.wrap.focus(); return [r, c]; } });
  await pg.keyboard.type('NIEDOK'); await pg.waitForTimeout(400);
  const A = await state(pg); console.log('przed', JSON.stringify(A));
  process.kill(p.pid, 'SIGKILL'); await new Promise(r => setTimeout(r, 1500));
  ({ p, pg } = await start()); await pg.goto('http://localhost:8790/index.html'); await pg.waitForTimeout(5000);
  let B = await state(pg); console.log('po prądzie', JSON.stringify(B));
  ok('dane zapisane po nagłym wyłączeniu', B.has); ok('ta sama zakładka', B.tab === A.tab, B.tab); ok('to samo zaznaczenie', B.sel === A.sel, B.sel + ' vs ' + A.sel); ok('to samo przewinięcie', Math.abs(B.scroll - A.scroll) < 60, B.scroll + ' vs ' + A.scroll); ok('niedokończony wpis wrócił', B.ed === 'NIEDOK' || JSON.stringify(await pg.evaluate(() => [localStorage.getItem(DRAFT_KEY), typeof X2_DRAFT !== 'undefined' && localStorage.getItem(X2_DRAFT)])).includes('NIEDOK'), String(B.ed));
  // offline
  process.kill(p.pid, 'SIGKILL'); up = false; await new Promise(r => setTimeout(r, 1500));
  ({ p, pg } = await start()); await pg.context().setOffline(true); let err = null; await pg.goto('http://localhost:8790/index.html').catch(e => err = e.message); await pg.waitForTimeout(5000);
  const C = await pg.evaluate(() => typeof S !== 'undefined' ? { has: JSON.stringify(S).includes('PRADX'), tab: curTabKey() } : null).catch(e => ({ e: e.message }));
  ok('działa offline (bez internetu)', C && C.has, JSON.stringify(C) + ' ' + (err || ''));
  if (C && C.has) { await pg.evaluate(() => { const sh = XA.sh(); XA.select(5, 1); XA.write([['OFFX']]); }).catch(() => { }); await pg.waitForTimeout(500); process.kill(p.pid, 'SIGKILL'); await new Promise(r => setTimeout(r, 1500)); up = true; ({ p, pg } = await start()); await pg.goto('http://localhost:8790/index.html'); await pg.waitForTimeout(5000); const D = await pg.evaluate(() => JSON.stringify(S).includes('OFFX')); ok('wpis zrobiony offline zostaje po wyłączeniu', D); }
  process.kill(p.pid, 'SIGKILL'); console.log(fail ? 'WYNIK ZLE' : 'WYNIK OK'); process.exit(0); })();
