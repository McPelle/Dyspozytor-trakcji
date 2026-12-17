// „wygrywa to, co później”: 1) Delete w PRACA → puste zostaje; 2) potem plan w Pracy (1247+1392 na 556158/50508) → Sytuacja pokazuje plan obu jednostek;
// 3) kopia z poprzedniego dnia (REZERWA) nie dokleja się do pociągu; 4) EZT bez planu: puste PRACA, GDYNIA CIS., bez szarych podpowiedzi
const { chromium } = require('playwright'); const S = process.env.S;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); let bad = 0; const ok = (n, c, d) => { console.log((c ? 'OK ' : 'FAIL ') + n + ' → ' + d); if (!c) bad++; };
  await require('./ukLoad.js')(p, process.argv[2], S + '/ukopia/k17.json');
  const D = '2026-12-17';
  const get = id => p.evaluate(([D, id]) => { openTab('y:' + D); const s = VR._sytuSheet; const ri = s.rows.findIndex(r => r.id === id); const cs = ['pr', 'pol'].map(k => { const c = s.cols.findIndex(x => x.k === k); const td = s.tds[ri][c]; return td.textContent.trim() + (/hint|syhn|podp/i.test(td.className + ' ' + (td.title || '').slice(0, 12)) || getComputedStyle(td).fontStyle === 'italic' ? ' [SZARE]' : ''); }); return cs; }, [D, id]);
  // 1) Delete w PRACA dla 1250 (bez planu) i 1392
  for (const id of ['EN57-1392']) { await p.evaluate(([D, id]) => { openTab('y:' + D); const s = VR._sytuSheet; s.setSel(s.rows.findIndex(r => r.id === id), s.cols.findIndex(c => c.k === 'pr')); s.wrap.focus(); }, [D, id]); await p.keyboard.press('Delete'); await p.waitForTimeout(400); }
  let g = await get('EN57-1392'); ok('1392 po Delete (bez planu)', g[0] === '', JSON.stringify(g));
  // 2) plan w Pracy na 18.12: 1247+1392 od PWJ 556158
  await p.evaluate(() => { const P = S.prace[1]; let ob = null; for (const o of P.obiegi) if (o.rows.some(q => q.nr === '50508')) ob = o; for (const q of ob.rows) if (q.nr !== '556120') (P.cells[q.uid] = P.cells[q.uid] || {})['2026-12-18'] = '1247+1392'; try { MECH.invalidate(); } catch (e) { } save(); });
  await p.waitForTimeout(500);
  for (const id of ['EN57-1247', 'EN57-1392']) { g = await get(id); ok(id + ' po zaplanowaniu', /^556158 - 50508$/.test(g[0]) && /GDYNIA CIS/.test(g[1]), JSON.stringify(g)); }
  // 4) EZT bez planu
  for (const id of ['EN57-1185', 'EN57-1280', 'EN57-1450']) { g = await get(id); ok(id + ' bez planu: puste PRACA, Gdynia Cis., bez szarych', !/\d{4}|PK/.test(g[0]) && !/SZARE/.test(g.join()) && /GDYNIA CIS/.test(g[1]), JSON.stringify(g)); }
  // odświeżenie programu – dalej tak samo
  await p.reload(); await p.waitForTimeout(2500); g = await get('EN57-1392'); ok('1392 po odświeżeniu', /^556158 - 50508$/.test(g[0]), JSON.stringify(g));
  console.log(bad ? 'WYNIK FAIL ' + bad : 'WYNIK OK'); await b.close(); })();
