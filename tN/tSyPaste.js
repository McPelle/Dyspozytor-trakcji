// kopiowanie wierszy z innej sytuacji (14/15) i wklejenie do 17/18 – dane trafiają do pojazdów o tej serii i numerze
const { chromium } = require('playwright'); const load = require('./ukLoad');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1700, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await ctx.newPage();
  let bad = 0; const ok = (n, c, d) => { console.log((c ? 'OK ' : 'ZLE ') + n + (c ? '' : ' → ' + d)); if (!c) bad++; };
  await load(p, process.argv[2], process.env.S + '/ukopia/k17.json');
  const A = '2026-12-14', B = '2026-12-17';
  const cellOf = async (id, k) => p.evaluate(([id, k]) => { const s = VR._sytuSheet; const r = s.rows.findIndex(x => x.id === id); const c = s.cols.findIndex(x => x.k === k); const td = s.tds[r] && s.tds[r][c]; if (!td) return null; td.scrollIntoView({ block: 'center' }); const b = td.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [id, k]);
  await p.evaluate(d => openTab('y:' + d), A); await p.waitForTimeout(1500);
  const src = await p.evaluate(d => { const s = VR._sytuSheet; const rows = s.rows.filter(x => !x.lbl && x.grp === 2); return rows.map(r => ({ id: r.id, ser: s.val(r, s.cols.find(c => c.k === 'ser')), nr: s.val(r, s.cols.find(c => c.k === 'nr')), pd: String(sytuGet(d, r, 'pd') || ''), uw: String(sytuGet(d, r, 'uw') || '') })); }, A);
  console.log('źródło 14/15:', src.map(x => x.id).join(','));
  const first = src[0].id, last = src[src.length - 1].id;
  let a = await cellOf(first, 'ser'); await p.mouse.move(...a); await p.mouse.down(); let z = await cellOf(last, 'uw'); await p.mouse.move(...z, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300);
  await p.mouse.click(...z, { button: 'right' }); await p.waitForTimeout(400);
  let bx = await p.evaluate(() => { const el = [...document.querySelectorAll('div.it')].find(e => e.getClientRects().length && /^\W*Kopiuj/.test(e.textContent)); const r = el && el.getBoundingClientRect(); return r && [r.x + 20, r.y + r.height / 2]; }); await p.mouse.click(...bx); await p.waitForTimeout(500);
  await p.evaluate(d => openTab('y:' + d), B); await p.waitForTimeout(1500);
  const tgt0 = await p.evaluate(() => VR._sytuSheet.rows.filter(x => !x.lbl && x.grp === 2).map(x => x.id)); console.log('cel 17/18:', tgt0.join(','));
  a = await cellOf(tgt0[0], 'ser'); await p.mouse.click(...a); await p.waitForTimeout(200);
  await p.mouse.click(...a, { button: 'right' }); await p.waitForTimeout(400);
  bx = await p.evaluate(() => { const el = [...document.querySelectorAll('div.it')].find(e => e.getClientRects().length && /^\W*Wklej\s*Ctrl\+V/.test(e.textContent)); const r = el && el.getBoundingClientRect(); return r && [r.x + 20, r.y + r.height / 2]; }); await p.mouse.click(...bx); await p.waitForTimeout(1500);
  const res = await p.evaluate(d => { const s = VR._sytuSheet; const rows = s.rows.filter(x => !x.lbl && x.grp === 2); return rows.map(r => ({ id: r.id, ser: s.val(r, s.cols.find(c => c.k === 'ser')), nr: s.val(r, s.cols.find(c => c.k === 'nr')), pd: String(sytuGet(d, r, 'pd') || ''), uw: String(sytuGet(d, r, 'uw') || '') })); }, B);
  for (const x of src) { const y = res.find(r => r.id === x.id); ok(x.id + ': wklejone do właściwego pojazdu', y && y.pd === x.pd && y.uw === x.uw, JSON.stringify([x.pd, x.uw]) + ' vs ' + JSON.stringify(y && [y.pd, y.uw])); }
  ok('każdy wiersz ma serię/numer swojego pojazdu', res.every(r => (r.ser + '-' + r.nr).replace(/\s/g, '').toUpperCase().endsWith(r.id.replace(/^.*?-/, '').toUpperCase()) || r.id.startsWith('R~')), JSON.stringify(res.map(r => r.id + '=' + r.ser + ' ' + r.nr)));
  const keys = res.map(r => r.ser + r.nr); ok('bez podwójnych wierszy', new Set(keys).size === keys.length, keys.join(','));
  await p.screenshot({ path: process.env.S + '/shots/uk_paste.png' });
  console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close(); })();
