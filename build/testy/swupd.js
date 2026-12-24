const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path'); const crypto = require('crypto');
// 10.71: aktualizacja łatki przez pamięć przeglądarki (service worker): stara wersja → serwer dostaje nową → F5 = NOWA (też wolny internet)
// użycie: KBPS=600 node swupd.js <stary.html> <stary_sw.js> <nowy.html> <nowy_sw.js>
const os = require('os'); const T0 = fs.mkdtempSync(path.join(os.tmpdir(), 'swupd')); const mk = (d, h, w) => { fs.mkdirSync(path.join(T0, d)); fs.copyFileSync(h, path.join(T0, d, 'index.html')); fs.copyFileSync(w, path.join(T0, d, 'sw.js')); const v = (fs.readFileSync(h, 'utf8').match(/app-ver" content="([^"]+)"/) || [])[1]; fs.writeFileSync(path.join(T0, d, 'ver.txt'), v + '\n'); return v; };
const VA = mk('a', process.argv[2], process.argv[3]), VB = mk('b', process.argv[4], process.argv[5]);
const BASE = T0; let root = 'a'; const KBPS = +(process.env.KBPS || 0); const log = [];
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (!u.startsWith('/Dyspozytor-trakcji/')) { r.writeHead(404); return r.end(); } u = u.slice('/Dyspozytor-trakcji/'.length) || 'index.html'; const f = path.join(BASE, root, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); const et = '"' + crypto.createHash('md5').update(b).digest('hex').slice(0, 12) + '"';
  log.push(root + ' ' + q.url.slice(0, 60)); const ct = /\.html$/.test(f) ? 'text/html; charset=utf-8' : /\.js$/.test(f) ? 'application/javascript' : /\.txt$/.test(f) ? 'text/plain' : /\.webmanifest$/.test(f) ? 'application/manifest+json' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
  if (q.headers['if-none-match'] === et) { r.writeHead(304, { etag: et, 'cache-control': 'max-age=600' }); return r.end(); }
  r.writeHead(200, { 'content-type': ct, etag: et, 'cache-control': 'max-age=600', 'content-length': b.length });
  if (!KBPS || b.length < 100000) return r.end(b); let o = 0; const step = () => { if (o >= b.length) return r.end(); r.write(b.slice(o, o + KBPS * 100)); o += KBPS * 100; setTimeout(step, 100); }; step(); });
(async () => { await new Promise(r => srv.listen(8771, '127.0.0.1', r)); const U = 'http://127.0.0.1:8771/Dyspozytor-trakcji/';
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'swprof')), { viewport: { width: 1300, height: 800 } });
  const p = ctx.pages()[0] || await ctx.newPage(); p.on('dialog', d => d.accept()); await p.route(u => !u.href.startsWith('http://127.0.0.1:8771'), r => r.abort());
  const ver = async () => p.evaluate(() => [APP_VER, !!navigator.serviceWorker.controller, location.search, document.querySelector('.updbar') ? 'PASEK' : '', (document.querySelector('.tw-upd:not([hidden]) .tw-updt') || {}).textContent || '', (document.querySelector('.twl-txt') || {}).textContent || '']).catch(e => 'ERR ' + e.message.slice(0, 60));
  const K0 = KBPS; global.__k = KBPS; await p.goto(U, { timeout: 200000 }); await p.waitForTimeout(6000); await p.reload({ timeout: 200000 }); await p.waitForTimeout(6000); console.log('start', JSON.stringify(await ver()));
  root = 'b'; console.log('--- serwer: nowa wersja');
  await p.reload({ timeout: 200000 }).catch(e => console.log("reload err", e.message.slice(0, 80))); await p.waitForTimeout(15000); console.log("F5", JSON.stringify(await ver()));
  await p.waitForTimeout(60000); console.log("po 60 s", JSON.stringify(await ver()));
  await p.reload({ timeout: 200000 }).catch(e => console.log("reload err")); await p.waitForTimeout(15000); console.log("F5 drugi", JSON.stringify(await ver()));
  const f1 = await ver(); console.log(JSON.stringify({ stara: VA, nowa: VB, ok: f1[0] === VB }));
  await ctx.close(); srv.close(); })();
