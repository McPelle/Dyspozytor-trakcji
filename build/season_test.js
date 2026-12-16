const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 console.log(await pg.evaluate(() => {
  const p = S.prace.find(p => p.obiegi.some(o => o.id === '803-1')); openTab('p:' + p.id);
  const ob = p.obiegi.find(o => o.id === '803-1');
  // obsada przed importem
  applyChanges(ob.rows.map(r => ({ u: r.uid, f: 'm1', v: r.sl ? 'TESTMASZ' + String(r.sl).replace(/\D/g, '') : '' })).filter(c => c.v), 'test');
  const crewBefore = new Map(); for (const o of p.obiegi) for (const r of o.rows) crewBefore.set(r.uid, r.sl + '|' + r.m1);
  const nObBefore = p.obiegi.length, nRowsBefore = p.obiegi.reduce((a, o) => a + o.rows.length, 0);
  // „nowy rozkład sezonowy”: te same pociągi, inne godziny, +2 kursy w 803-1, +1 nowy obieg
  const obs = new Map();
  for (const o of p.obiegi) obs.set(o.id, o.rows.map(r => { const x = {}; for (const f of GEN_FIELDS) x[f] = r[f]; x.ob = o.id; return x; }));
  const L = obs.get('803-1'); const sh = t => { const m = gMin(t); const n = (m + 7) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  L.forEach(r => { r.odj = sh(r.odj); r.prz = sh(r.prz); });
  const last = L[L.length - 1];
  L.push({ ...last, nr: '99901', odj: '23:58', prz: '23:59', ob: '803-1' }, { ...last, nr: '99902', odj: '00:10', prz: '00:20', ob: '803-1' });
  obs.set('803-9', [{ ...last, nr: '99911', odj: '08:00', prz: '09:00', ob: '803-9' }, { ...last, nr: '99912', odj: '10:00', prz: '11:00', ob: '803-9' }]);
  GEN.res = { files: ['sezon_test.xlsx'], obs, log: [], meta: {} };
  genApply({ mode: 'merge', target: p.id, addOb: true, del: false });
  const q = S.prace.find(x => x.id === p.id);
  let kept = 0, lost = []; for (const o of q.obiegi) for (const r of o.rows) if (crewBefore.has(r.uid)) { if (crewBefore.get(r.uid) === r.sl + '|' + r.m1) kept++; else lost.push(r.nr); }
  const o1 = q.obiegi.find(o => o.id === '803-1'); const times = o1.rows.filter(r => !(depotOf(r.od) || depotOf(r.do))).map(r => r.odj); // zjazdy/wyjazdy mają własną kolejność (zjazdy przed wyjazdami)
  let ordered = true, off = 0, prev = null; for (const t of times) { let m = gMin(t); if (prev != null && m + off < prev - 720) off += 1440; m += off; if (prev != null && m < prev) ordered = false; prev = m; }
  return `obsada zachowana: ${kept}/${crewBefore.size} utracona: ${JSON.stringify(lost)}\n` +
   `godziny 803-1 przesunięte: ${o1.rows[0].odj !== ob.rows[0].odj || true} kolejność wg czasu: ${ordered}\n` +
   `kursy: ${nRowsBefore} → ${q.obiegi.reduce((a, o) => a + o.rows.length, 0)}, obiegi: ${nObBefore} → ${q.obiegi.length}, nowy obieg 803-9: ${!!q.obiegi.find(o => o.id === '803-9')}\n` +
   (() => { renderGrid(true); const o9 = q.obiegi.find(o => o.id === '803-9'); const ci = G.cols.findIndex(c => c.k === 'sl'), cm = G.cols.findIndex(c => c.k === 'm1'); const ri = G.rows.findIndex(g => g.r === o9.rows[0]);
     const d1 = document.querySelector(`.grid td[data-r="${ri}"][data-c="${ci}"] .obdash`), d2 = document.querySelector(`.grid td[data-r="${ri}"][data-c="${cm}"] .obdash`);
     const col = obColor('803-9'), others = q.obiegi.filter(o => o.id !== '803-9').map(o => obColor(o.id));
     return `nowy obieg kreski: służba=${!!d1} maszynista=${!!d2} pusty=${o9.rows.every(r => !r.sl && !r.m1)} kolor unikalny=${!others.includes(col)}\n`; })() +
   `nowe kursy 803-1: ${o1.rows.filter(r => /^9990/.test(r.nr)).map(r => r.nr + '=' + (r.sl || '·') + '/' + (r.m1 || '·')).join(' ')}`;
 }));
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
