// 10.73: nocka – wpis maszynisty w części wieczornej (np. 52: 22:25–00:16) NIE zmienia porannej części (05:46 w wierszu łączonym „52 / 53”).
// Każda Praca (D i C), prawdziwe wpisywanie z klawiatury, 50 powtórzeń. Do tego: podział tam, gdzie był wcześniej – bez zmian.
// użycie: node nocka73.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  const bad = []; let ok = 0;
  const stat = await p.evaluate(() => { let old = 0, nw = 0; for (const pr of S.prace) { const sls = new Set(); for (const ob of pr.obiegi) for (const r of ob.rows) slParts(r.sl).forEach(x => sls.add(x)); for (const sl of sls) { const a = typeof agsSplit0 === "function" ? agsSplit0(pr, sl, false) : agsSplit(pr, sl), c = agsSplit(pr, sl); if (a) { old++; if (c !== a && JSON.stringify([...c.top, ...c.bot]) !== JSON.stringify([...a.top, ...a.bot])) return { zmiana: pr.name + ' ' + sl }; } else if (c) { nw++; (window._nw = window._nw || []).push(pr.name.slice(-12) + " " + sl + " " + agsHM(c.topA) + "-" + agsHM(c.topB) + "/" + agsHM(c.botA) + "-" + agsHM(c.botB)); } } } return { old, nw, lista: window._nw || [] }; });
  if (stat.zmiana) bad.push('zmieniony dawny podział ' + stat.zmiana);
  const prs = await p.evaluate(() => S.prace.filter(x => /GRUDZIE/.test(x.name) && (x.obiegi || []).some(o => o.rows.some(r => r.nr == '90321' && /\b52\b/.test(r.sl || '')))).map(x => x.id));
  if (prs.length < 2) bad.push('brak prac z 52: ' + prs.length);
  const NM = ['TESTOWY', 'ZMYSLONY', 'NOWAKOWSKI', 'KOWALSKI', 'ALFA'];
  for (const pid of prs) {
    await p.evaluate(pid => { S.cur = pid; showView('grid'); openTab('p:' + pid); }, pid); await p.waitForTimeout(1200);
    const top0 = await p.evaluate(pid => { const pr = S.prace.find(x => x.id === pid); for (const ob of pr.obiegi) for (const r of ob.rows) if (r.nr == '90404' && /\b52\b/.test(r.sl || '')) return r.m1 || ''; return null; }, pid);
    for (let i = 0; i < 25; i++) { const nm = NM[i % NM.length];
      for (let j = 0; j < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); j++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } /* okienko „Zmiana dyżuru” w trakcie testu */
      const sel = await p.evaluate(pid => { const ri = G.rows.findIndex(x => !x.sum && x.r && x.r.nr == '90321' && /\b52\b/.test(x.r.sl || '')); if (ri < 0) return false; setSel(ri, G.cols.findIndex(c => c.k === 'm1')); paintSel(); $('#gridwrap').focus(); return true; }, pid);
      if (!sel) { bad.push('brak wiersza 90321 ' + pid); break; }
      await p.keyboard.type(nm); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
      if (await p.evaluate(() => !!document.querySelector('.uiov'))) { bad.push('pytanie przy wpisie wieczorem ' + i); await p.keyboard.press('Escape'); }
      const st = await p.evaluate(pid => { const pr = S.prace.find(x => x.id === pid); const o = {}; for (const ob of pr.obiegi) for (const r of ob.rows) if (/\b52\b/.test(r.sl || '')) o[r.nr] = r.m1 || ''; return o; }, pid);
      if (st['90404'] !== top0) bad.push('poranek zmieniony ' + i);
      else if (st['90321'] !== nm || st['556104'] !== nm) bad.push('wieczór niepełny ' + i);
      else ok++;
    }
  }
  console.log(JSON.stringify({ ok, bad: bad.slice(0, 10), errs: errs.slice(0, 5), stat })); await b.close(); })();
