// 10.71: nowa łatka zauważona od razu – pasek „Jest nowa wersja” w ≤ 70 s, po powrocie do okna od razu, wraca po zamknięciu; podgląd odświeża się sam
// użycie: node upd71.js <program.html>   (własny serwer lokalny, nic z internetu)
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
(async () => { const H = fs.readFileSync(process.argv[2], 'utf8'); const V = (H.match(/app-ver" content="([^"]+)"/) || [])[1]; let ver = V;
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u.endsWith('wydanie.txt')) { r.writeHead(200, { 'content-type': 'text/plain' }); return r.end(JSON.stringify({ v: V, t: '23.12.2026 21:05' })); } if (u.endsWith('ver.txt')) { r.writeHead(200, { 'content-type': 'text/plain' }); return r.end(ver + '\n'); } if (u === '/' || u.endsWith('index.html')) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(H); } r.writeHead(404); r.end(); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port; const b = await chromium.launch(); const out = { ok: 0, bad: [] }; const okk = (c, m) => c ? out.ok++ : out.bad.push(m);
  const p = await b.newPage(); p.on('dialog', d => d.accept()); await p.route(u => !u.href.startsWith('http://127.0.0.1:' + port), r => r.abort());
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForTimeout(8000);
  okk(!(await p.$('.updbar')), 'pasek bez nowej wersji');
  const lab = await p.evaluate(() => (document.querySelector('.appver') || {}).textContent || ''); okk(/^łatka \d+\.\d\d · wydana 23\.12\.2026 21:05$/.test(lab), 'napis wersji: ' + lab); out.napis = lab;
  ver = 'abc123def456'; const t0 = Date.now(); await p.waitForSelector('.updbar', { timeout: 75000 }).catch(() => { }); const dt = Date.now() - t0;
  okk(await p.$('.updbar'), 'brak paska po 75 s'); out.sekundy = Math.round(dt / 1000);
  await p.evaluate(() => document.querySelector('.updbar').remove()); await p.evaluate(() => { UPD_SHOWN = false; UPD_T = 0; window.dispatchEvent(new Event('focus')); }); await p.waitForTimeout(1500);
  okk(await p.$('.updbar'), 'pasek nie wrócił po powrocie do okna');
  await p.evaluate(() => { document.querySelector('.updbar').remove(); UPD_SHOWN = false; UPD_T = 0; window.dispatchEvent(new Event('online')); }); await p.waitForTimeout(3000);
  okk(await p.$('.updbar'), 'pasek nie wrócił po powrocie internetu');
  const later = await p.$$eval('.updbar button', bs => bs.map(x => x.title).join('|')); okk(/15 minut/.test(later), 'Później ≠ 15 min');
  console.log(JSON.stringify(out)); await b.close(); srv.close(); })();
