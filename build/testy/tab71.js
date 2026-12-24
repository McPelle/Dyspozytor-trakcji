// 10.71: „Kopiuj do TAB” – wklejenie do bloku TAB z ukrytymi wierszami: każdy pojazd dostaje swoje, ukryte = puste. node tab.js <html> <dane.json> [dzień]
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 800 } });
  const html = fs.readFileSync(process.argv[2]); const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }); await new Promise(r => srv.listen(8796, '127.0.0.1', r));
  const p = await ctx.newPage(); p.on('dialog', d => d.accept()); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto('http://127.0.0.1:8796/'); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const day = process.argv[4] || '';
  const r = await p.evaluate(async day => { day = day || Object.keys(S.sytu || {}).filter(k => /^\d{4}-/.test(k)).sort().pop(); openTab('y:' + day); await new Promise(r => setTimeout(r, 1200)); const sh = VR._sytuSheet;
    const out = {}; for (const saved of ['', 'EN57\t678\nEN57\t682\nEN57\t1185', S.settings.tabList || '']) {
      const f = syTabListFor(saved); const txt = syTabText(sh, f.L, ['pol']); const lines = txt.split('\n'); const { res } = syTabMatch(f.L, sh.rows);
      const plain = v => String(v || '').replace(/<[^>]+>/g, '').trim(); let bad = [], ok = 0;
      f.L.forEach((it, i) => { const want = res[i] ? plain(sh.val(res[i], sh.cols.find(c => c.k === 'pol'))) : ''; const got = (lines[i] || '').replace(/^"|"$/g, '').trim(); if (i < lines.length || !res[i]) { if (plain(got) === want) ok++; else bad.push([it.raw, want, got]); } });
      out[saved.length] = { lista: f.L.length, linie: lines.length, ok, bad: bad.slice(0, 5), nasze: res.filter(Boolean).length, ukryte1112: lines[2] === '' };
    } return out; }, day);
  console.log(JSON.stringify(r)); await b.close(); srv.close(); })();
