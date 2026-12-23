// nazwy pobieranych plików Sytuacji/Liczników (Excel, PDF) – nowa wersja MUSI mieć te same co poprzednia
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const out = [];
  for (const f of [process.argv[2], process.argv[3]]) { const p = await b.newPage(); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
    await p.goto('file://' + f); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[4], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
    out.push(await p.evaluate(async () => { const names = []; window.saveBlob = async (n, bl) => { names.push(n); return true; }; const ks = sheetTabs().map(t => t.key).filter(k => /^(y|l):/.test(k)).slice(0, 4);
      for (const k of ks) { await sytuExport(k.slice(2, 9), [k[0], k.slice(2)]); } return names; })); await p.close(); }
  /* 10.70: od tej łatki Sytuacja „22-23” → „22∕23” (kreska U+2215, prośba dyspozytora) – stara nazwa przeliczona na nową, reszta MUSI być identyczna */
  out[0] = out[0].map(n => n.replace(/^(\d\d)-(\d\d)\./, '$1\u2215$2.'));
  console.log(JSON.stringify({ same: JSON.stringify(out[0]) === JSON.stringify(out[1]), prev: out[0], now: out[1] })); await b.close(); })();
