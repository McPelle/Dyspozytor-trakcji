// 10.72: OZNACZENIA SA → Praca. Nowy wiersz (np. 70 = SA136-020) wpisany KLAWIATURĄ działa w Pracy od razu; zmiana numeru; Ctrl+Z; wczytanie danych nic nie zmienia.
// użycie: node ozn72.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)));
  const D = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, D); await p.reload(); await p.waitForTimeout(3000);
  const out = { ok: 0, bad: [] }; const okk = (c, m) => c ? out.ok++ : out.bad.push(m);
  const st = () => p.evaluate(() => ({ fl: JSON.stringify(S.fleet.map(f => [f.id, f.alias || ''])), n: S.fleet.length }));
  const s0 = await st(); okk(JSON.stringify(D.fleet ? D.fleet.map(f => [f.id, f.alias || '']) : JSON.parse(s0.fl)) === s0.fl, 'wczytanie zmieniło tabor');
  const res = t => p.evaluate(t => [resolveVeh(t), resolveVeh2(t)], t);
  const o60 = await res('60'); okk(o60[0] === 'SA136-007', '60 przed = ' + o60);
  // otwórz OZNACZENIA SA
  await p.evaluate(async () => { const t = sheetTabs().find(t => t.key.startsWith('o:')); openTab(t.key); await new Promise(r => setTimeout(r, 800)); });
  const cellXY = (ri, ci) => p.evaluate(([ri, ci]) => { const td = XA.sh().wrap.querySelector(`td[data-r="${ri}"][data-c="${ci}"]`); td.scrollIntoView({ block: 'center' }); const r = td.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [ri, ci]);
  const nRows = await p.evaluate(() => XA.sh().rows.length);
  let xy = await cellXY(nRows - 1, 0); await p.mouse.click(xy.x, xy.y); await p.waitForTimeout(200);
  await p.keyboard.type('70'); await p.keyboard.press('Tab'); await p.keyboard.type('SA136-020'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const r70 = await res('70'); okk(r70[0] === 'SA136-020' && r70[1] === 'SA136-020', '70 po dodaniu = ' + r70);
  const f70 = await p.evaluate(() => { const f = S.fleet.find(f => f.id === 'SA136-020'); return f && [f.alias, f.baza, f.ser]; }); okk(f70 && f70[0] === '70', 'SA136-020 w taborze: ' + JSON.stringify(f70));
  // Praca: wpis „70” w komórce pojazdu
  const pr = await p.evaluate(async () => { const pk = sheetTabs().find(t => t.key.startsWith('p:')).key; openTab(pk); await new Promise(r => setTimeout(r, 1200));
    const P = S.prace.find(x => 'p:' + x.id === pk); const ob = P.obiegi.find(o => o.rows && o.rows.length); const r0 = ob.rows[0]; const keys = Object.keys(r0); return { pk, keys: keys.slice(0, 30) }; });
  // zmiana numeru 60 → 75 przy SA136-007
  await p.evaluate(async () => { const t = sheetTabs().find(t => t.key.startsWith('o:')); openTab(t.key); await new Promise(r => setTimeout(r, 800)); });
  const ri7 = await p.evaluate(() => XA.sh().rows.findIndex(r => r.veh === 'SA136-007'));
  xy = await cellXY(ri7, 0); await p.mouse.click(xy.x, xy.y); await p.keyboard.type('75'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const r75 = await res('75'), r60 = await res('60'); okk(r75[0] === 'SA136-007', '75 = ' + r75); okk(r60[0] !== 'SA136-007', '60 nadal SA136-007');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
  const u60 = await res('60'), u75 = await res('75'); okk(u60[0] === 'SA136-007', 'Ctrl+Z: 60 = ' + u60); okk(u75[0] !== 'SA136-007', 'Ctrl+Z: 75 dalej');
  // numer już zajęty: 61 (SA136-008) wpisany przy SA136-020 → 61 = SA136-020
  const ri20 = await p.evaluate(() => XA.sh().rows.findIndex(r => r.veh === 'SA136-020'));
  xy = await cellXY(ri20, 0); await p.mouse.click(xy.x, xy.y); await p.keyboard.type('61'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const r61 = await res('61'), r70b = await res('70'); okk(r61[0] === 'SA136-020', '61 = ' + r61); okk(r70b[0] !== 'SA136-020', '70 dalej przy SA136-020');
  // po F5 zostaje
  await p.reload(); await p.waitForTimeout(3000); const f61 = await res('61'); okk(f61[0] === 'SA136-020', 'po F5 61 = ' + f61);
  // Praca: komórka pojazdu z „61” → SA136-020 jedzie w Pracy (Sytuacja D+1 z Pracy)
  const pw = await p.evaluate(async () => { const P = S.prace.find(x => x.cells && Object.values(x.cells).some(c => c && Object.keys(c).length));
    const u = Object.keys(P.cells).find(u => P.cells[u] && Object.keys(P.cells[u]).length); const d = Object.keys(P.cells[u]).sort().pop();
    P.cells[u][d] = '61'; MECH.invalidate(); save(); const us = vehicleUsage(P); const ks = us instanceof Map ? [...us.keys()] : Object.keys(us); return ks.includes('SA136-020') ? 'ok' : 'brak w Pracy: ' + ks.filter(k => /SA136/.test(k)).join(','); });
  okk(pw === 'ok', 'Praca: ' + pw);
  out.errs = errs; console.log(JSON.stringify(out)); await b.close(); })();
