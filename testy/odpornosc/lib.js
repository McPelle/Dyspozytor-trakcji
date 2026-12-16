// agP: wspólne narzędzia testów „awaria zasilania” – prawdziwy Chromium z trwałym profilem (jak zainstalowana aplikacja),
// lokalny serwer (jak GitHub Pages) z trybami awarii, SIGKILL całej przeglądarki (= nagłe wyłączenie), ponowny start.
const { chromium } = require('playwright'); const { spawn, execSync } = require('child_process'); const http = require('http'); const fs = require('fs'); const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let PORTN = 9700 + Math.floor(Math.random() * 200);
// serwer strony: mode = ok | down (zrywa połączenia) | portal (strona logowania Wi-Fi 200 text/html) | trunc (urwany plik) | e500
function server(dir, port) {
  const srv = { mode: 'ok', hits: 0, dir, port };
  srv.h = http.createServer((q, s) => {
    srv.hits++; const u = q.url.split('?')[0];
    if (u === '/nope') { s.writeHead(200, { 'content-type': 'text/html' }); s.end('<html><body>pusto</body></html>'); return; }
    if (srv.mode === 'down') { s.destroy(); return; }
    if (srv.mode === 'portal' && !/sw\.js$/.test(u)) { s.writeHead(200, { 'content-type': 'text/html' }); s.end('<html><body><h1>Zaloguj się do sieci Wi-Fi</h1></body></html>'); return; }
    if (srv.mode === 'hang' && /(\.html|\/)$/.test(u)) return;
    if (srv.mode === 'e500') { s.writeHead(500); s.end('err'); return; }
    const f = path.join(srv.dir, u.replace(/^\/$/, '/index.html')); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
    const ct = f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webmanifest') ? 'application/manifest+json' : f.endsWith('.txt') ? 'text/plain' : 'application/octet-stream';
    if (srv.mode === 'trunc' && f.endsWith('.html')) { const b = fs.readFileSync(f); s.writeHead(200, { 'content-type': ct, 'content-length': b.length }); s.write(b.slice(0, b.length >> 1)); setTimeout(() => s.destroy(), 50); return; }
    s.writeHead(200, { 'content-type': ct, 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(s);
  });
  return new Promise(r => srv.h.listen(port, '127.0.0.1', () => r(srv)));
}
function mksite(dir) { execSync(__dirname + '/mksite.sh ' + dir); return dir; }
// przeglądarka z trwałym profilem (jak program z ikonki) – ubijana SIGKILL
async function launch(prof, opt = {}) {
  const port = ++PORTN; const args = ['--headless=new', '--no-sandbox', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--disable-background-timer-throttling', 'about:blank'];
  const p = spawn(chromium.executablePath(), args, { stdio: 'ignore' }); let b;
  for (let i = 0; i < 60; i++) { await sleep(250); try { b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; } catch (e) { } }
  if (!b) throw new Error('chromium nie wstał');
  const ctx = b.contexts()[0]; const pg = ctx.pages()[0] || await ctx.newPage(); await pg.setViewportSize({ width: 1600, height: 900 });
  const errs = []; const watch = x => { x.on('pageerror', e => errs.push(e.message)); x.on('dialog', d => d.dismiss().catch(() => { })); };
  watch(pg); ctx.on('page', watch);
  await ctx.route(/open-meteo|firebaseio|gstatic|googleapis|tile|openstreetmap|arcgis|wikipedia|overpass/, r => r.abort()).catch(() => { });
  return { p, b, ctx, pg, errs };
}
async function kill(I) { try { process.kill(I.p.pid, 'SIGKILL'); } catch (e) { } for (let i = 0; i < 40 && I.p.exitCode == null && I.p.signalCode == null; i++) await sleep(50); await sleep(300); }
// otwarcie programu i czekanie na gotowość
async function open(I, url, opt = {}) {
  let err = null; await I.pg.goto(url, { timeout: 60000 }).catch(e => err = e.message);
  const ok = await I.pg.waitForFunction(() => typeof S !== 'undefined' && S && S.prace && document.querySelector('#gridwrap') && typeof DUR_BOOTED !== 'undefined' && DUR_BOOTED, null, { timeout: opt.timeout || 30000 }).then(() => true).catch(() => false);
  if (!ok && !opt.noRetry) { // jak użytkownik: F5 – policz osobno (rzadkie pominięcie service workera przez Chrome przy dużym obciążeniu)
    MISS.push(String(err || 'brak programu').slice(0, 50)); return open(I, url, { ...opt, noRetry: true }); }
  await sleep(opt.settle == null ? 1800 : opt.settle); return ok ? null : (err || 'program nie wystartował');
}
const MISS = [];
const state = pg => pg.evaluate(() => { const sh = XA.sh(); const w = sh ? sh.wrap : document.querySelector('#gridwrap'); const ed = sh ? sh.ed : G.ed;
  return { tab: curTabKey(), view: S.view, sel: JSON.stringify(XA.rect()), cur: JSON.stringify(XA.cur()), st: w ? w.scrollTop : -1, sl: w ? w.scrollLeft : -1, ed: ed ? ed.inp.value : null, dlg: !!document.querySelector('.uiov,.modal-bg') }; });
// pierwsza edytowalna komórka od wiersza r0 na bieżącej zakładce
const findCell = (pg, r0 = 3) => pg.evaluate(r0 => { const sh = XA.sh(); for (let r = Math.min(r0, Math.max(0, XA.nR() - 1)); r >= 0 && r0 >= 0; r = -1) for (let rr = r; rr < XA.nR(); rr++) for (let c = 0; c < XA.nC(); c++) { const row = XA.row(rr), col = XA.col(c); if (sh ? (sh.canEdit(row, col) && !col.list && !(sh.cfg.editHook && /^(sl|veh|day)$/.test(col.k))) : (!row.sum && col.date && isEditable(row, col))) return [rr, c]; } for (let r = 0; r < XA.nR(); r++) for (let c = 0; c < XA.nC(); c++) { const row = XA.row(r), col = XA.col(c); if (sh ? (sh.canEdit(row, col) && !col.list && !(sh.cfg.editHook && /^(sl|veh|day)$/.test(col.k))) : (!row.sum && col.date && isEditable(row, col))) return [r, c]; } return null; }, r0);
const tabOf = (pg, pre) => pg.evaluate(pre => { const t = sheetTabsAll().map(x => x.key || x.k).filter(k => k.startsWith(pre)); return t[t.length - 1] || null; }, pre);
const has = (pg, s) => pg.evaluate(s => JSON.stringify(S).includes(s), s);
function report(name) { let fail = 0; const rows = []; const ok = (n, v, d) => { console.log((v ? 'OK  ' : 'ZLE ') + n + (d !== undefined ? ' → ' + d : '')); rows.push([n, !!v]); if (!v) fail++; }; ok.end = () => { if (MISS.length) console.log('UWAGA: pierwsze otwarcie nie wyszło ' + MISS.length + '× (F5 pomogło): ' + MISS.join(' | ')); console.log(fail ? 'WYNIK ZLE' : 'WYNIK OK'); fs.writeFileSync(__dirname + '/res_' + name + (process.env.TAG || '') + '.json', JSON.stringify(rows)); return fail; }; return ok; }
function fbmock(port) { const srv = spawn('node', [__dirname + '/fbmock.js', String(port)], { env: { ...process.env, KA: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] }); return new Promise(r => srv.stdout.once('data', () => r(srv))); }
module.exports = { MISS, sleep, server, mksite, launch, kill, open, state, findCell, tabOf, has, report, fbmock, chromium };
