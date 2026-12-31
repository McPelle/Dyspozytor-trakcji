// 10.71: powiększanie Pracy – wynik 1:1 taki sam jak w poprzedniej wersji (każdy krok, szybkie serie, zmiana zakładki w trakcie)
// użycie: node zoom1.js <stary.html> <nowy.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs'); const crypto = require('crypto');
async function run(b, H, D) { const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  if (process.env.ZW === '1') await p.addInitScript(() => { window.__ZW = 1; }); /* ZW=1 tylko przy zamierzonej zmianie szerokości kolumn (10.84: Kursuje, zgoda dyspozytora 31.12.2026) */ await p.goto('file://' + H); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); S.settings.gfs = 1; save(true); }, JSON.parse(fs.readFileSync(D, 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => { const pr = sheetTabs().filter(t => t.kind === 'praca').map(t => t.key); openTab(pr[0]); await new Promise(r => setTimeout(r, 800));
    const idle = async () => { await new Promise(r => setTimeout(r, 30)); while (setGfs._t) await new Promise(r => setTimeout(r, 10)); await new Promise(r => setTimeout(r, 400)); };
    const snap = () => { const w = document.querySelector('#gridwrap'); return [S.settings.gfs, getComputedStyle(document.body).getPropertyValue('--gfs').trim(), w.innerHTML.replace(/ style="transform[^"]*"/g, '').replace(window.__ZW ? /(width|left|margin-left|height): ?-?[\d.]+px;? ?/g : /$^/, ''), w.scrollTop, w.scrollLeft, JSON.stringify(G.sel)]; };
    const out = [];
    for (const d of [1, 1, -1, -1, -1, -1, 1]) { setGfs(d); await idle(); out.push(snap()); }
    setGfs(1); setGfs(1); setGfs(1); await idle(); out.push(snap());
    if (pr[1]) { setGfs(-1); openTab(pr[1]); await idle(); out.push(snap()); openTab(pr[0]); await idle(); out.push(snap()); }
    setGfs(-1); setGfs(-1); await idle(); out.push(snap());
    return out; });
  await p.close(); return r.map(x => [x[0], x[1], crypto.createHash('md5').update(x[2]).digest('hex').slice(0, 10), x[3], x[4], x[5]]); }
(async () => { const [, , A, B, D] = process.argv; const b = await chromium.launch(); const ra = await run(b, A, D), rb = await run(b, B, D); await b.close();
  const diff = ra.map((x, i) => JSON.stringify(x) === JSON.stringify(rb[i]) ? null : i).filter(x => x != null);
  console.log(JSON.stringify({ steps: ra.length, diff, a: diff.length ? ra : undefined, b: diff.length ? rb : undefined })); })();
