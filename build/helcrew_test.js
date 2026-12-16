const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 const info = await pg.evaluate(() => { const p = S.prace.find(p => p.obiegi.some(o => /^803-[123]$/.test(o.id))); openTab('p:' + p.id);
   const rows = p.obiegi.filter(o => /^803-/.test(o.id)).flatMap(o => o.rows.map(r => ({ ob: o.id, sl: r.sl, m1: r.m1, nr: r.nr })));
   const cnt = {}; rows.forEach(r => r.sl && (cnt[r.sl] = (cnt[r.sl] || 0) + 1)); return { praca: p.name, cnt }; });
 console.log('Hel służby:', info.praca, JSON.stringify(info.cnt));
 const SL = '51';
 const st = () => pg.evaluate(sl => { const p = curPraca(); const L = p.obiegi.flatMap(o => o.rows.map(r => ({ o: o.id, ...r }))); return L.filter(r => r.sl === sl || r.sl === '161').map(r => `${r.o}:${r.nr}=${r.sl}/${r.m1 || '·'}`).join(' '); }, SL);
 const ri = (k) => pg.evaluate(([sl, k]) => G.rows.map((g, i) => [g, i]).filter(([g]) => !g.sum && g.r.sl === sl).map(([, i]) => i)[k], [SL, k]);
 const ci = k => pg.evaluate(k => G.cols.findIndex(c => c.k === k), k);
 const type = async (r, c, v) => { await pg.evaluate(([r, c]) => { setSel(r, c); paintSel(); document.querySelector('#gridwrap').focus(); }, [r, c]); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); };
 const cSl = await ci('sl'), cM = await ci('m1');
 // 1) wpisuję maszynistę przy służbie SL → wszystkie czynności tej służby
 await type(await ri(0), cM, 'TESTJAG');
 console.log(`1) maszynista przy służbie ${SL}:`, await st());
 // 2) zmieniam numer służby jednego kursu na nową 61 → maszynista pusty (nowa służba), kolor nowy
 const r2 = await ri(1); await type(r2, cSl, '161');
 console.log('2) kurs przeniesiony do nowej 161:', await pg.evaluate(r => `${G.rows[r].r.sl}/${G.rows[r].r.m1 || '·'} kolor=${slColor('161')}`, r2));
 // 3) wpisuję maszynistę w 161
 await type(r2, cM, 'TESTNOWY');
 console.log('3) maszynista w 161:', await st());
 // 4) zmieniam kolejny kurs na istniejącą 61 → maszynista dopisuje się sam
 const r4 = await ri(1); await type(r4, cSl, '161');
 console.log('4) kolejny kurs do 161 (maszynista sam):', await pg.evaluate(r => `${G.rows[r].r.sl}/${G.rows[r].r.m1 || '·'}`, r4));
 // 5) zmiana maszynisty w 161 → zmienia się we wszystkich kursach 61, SL bez zmian
 await type(r4, cM, 'TESTZMIANA'); console.log('5) zmiana maszynisty w 161:', await st());
 // 6) Ctrl+Z cofa ostatnią zmianę
 await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300); console.log('6) po Ctrl+Z:', await st());
 const o2 = await pg.evaluate(() => { const ob = curPraca().obiegi.find(o => o.id === '803-2'); applyChanges(ob.rows.flatMap(r => [{ u: r.uid, f: 'sl', v: '' }, { u: r.uid, f: 'm1', v: '' }]), 'test'); return G.rows.findIndex(g => g.r === ob.rows[0]); });
 await type(o2, cSl, '177'); console.log('7) pusty obieg, wpis w 1. kursie:', await pg.evaluate(() => curPraca().obiegi.find(o => o.id === '803-2').rows.map(r => r.sl || '·').join(',')));
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
