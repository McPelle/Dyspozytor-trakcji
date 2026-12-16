const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); await pg.route(/open-meteo/, r => r.abort()); const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
 const I = await pg.evaluate(() => { const p = S.prace.find(p => p.obiegi.some(o => o.id === 'PKM 2' && o.rows.some(r => r.rodz === 'PWJ' && /Południowy/.test(r.do)))); openTab('p:' + p.id); const ob = p.obiegi.find(o => o.id === 'PKM 2'); const r = ob.rows.find(r => r.rodz === 'PWJ' && /Południowy/.test(r.do));
   return { ri: G.rows.findIndex(g => g.r === r), uw: G.cols.findIndex(c => c.k === 'uw'), od: G.cols.findIndex(c => c.k === 'od'), n0: ob.rows.length, uid: r.uid }; });
 const st = (r, c) => pg.evaluate(([r, c]) => { const td = document.querySelector(`.grid td[data-r="${r}"][data-c="${c}"]`); const cs = getComputedStyle(td); return { bg: cs.backgroundColor, bgi: cs.backgroundImage.slice(0, 30), color: cs.color }; }, [r, c]);
 const away = () => pg.evaluate(r => { setSel(r - 3, 0); paintSel(); }, I.ri);
 await away(); console.log('uwagi na wierszu zjazdu GDP:', JSON.stringify(await st(I.ri, I.uw)));
 // ręczne wypełnienie przez menu kontekstowe na komórce "od" różowego wiersza
 const td = async c => { await pg.evaluate(([r, c]) => { setSel(r, c); paintSel(); const t = document.querySelector(`.grid td[data-r="${r}"][data-c="${c}"]`); t && t.scrollIntoView({ block: "center" }); }, [I.ri, c]); await pg.waitForTimeout(200); return pg.locator(`.grid td[data-r="${I.ri}"][data-c="${c}"] >> visible=true`).first(); };
 await (await td(I.od)).click({ button: 'right' }); await pg.waitForTimeout(200);
 console.log('menu:', (await pg.$$eval('.ctx .it span:first-child', a => a.map(x => x.textContent))).slice(5, 15).join(' | '));
 await pg.locator('.ctx .it', { hasText: 'Kolor wypełnienia' }).click(); await pg.waitForTimeout(200);
 await pg.locator('.fmtpal .fps[title="#ffff00"]').first().click().catch(async () => { await pg.locator('.fmtpal .fps').nth(60).click(); }); await pg.waitForTimeout(300);
 await away(); console.log('ręczne wypełnienie na różowym wierszu:', JSON.stringify(await st(I.ri, I.od)));
 // biały ręcznie na uwagach
 await (await td(I.uw)).click({ button: 'right' }); await pg.locator('.ctx .it', { hasText: 'Kolor wypełnienia' }).click(); await pg.locator('.fmtpal .fps[title="#ffffff"]').first().click(); await away();
 console.log('uwagi ręcznie białe:', JSON.stringify(await st(I.ri, I.uw)));
 // edycja uwag
 await (await td(I.uw)).dblclick(); await pg.keyboard.type('TEST UWAGA'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
 console.log('uwaga wpisana:', await pg.evaluate(u => curPraca().obiegi.flatMap(o => o.rows).find(r => r.uid === u).uw, I.uid));
 // usunięcie wiersza z menu
 await (await td(I.od)).click({ button: 'right' }); await pg.locator('.ctx .it', { hasText: /^Usuń wiersz/ }).click(); await pg.waitForTimeout(400);
 const n1 = await pg.evaluate(() => curPraca().obiegi.find(o => o.id === 'PKM 2').rows.length);
 await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400);
 const n2 = await pg.evaluate(() => curPraca().obiegi.find(o => o.id === 'PKM 2').rows.length);
 console.log(`usuwanie wiersza: ${I.n0} → ${n1} → po Ctrl+Z ${n2}`);
 // Ctrl+- na 2 wierszach
 await pg.evaluate(i => { setSel(i.ri, i.od); G.sel.ar = i.ri + 1; paintSel(); document.querySelector('#gridwrap').focus(); }, I); await pg.keyboard.press('Control+-'); await pg.waitForTimeout(400);
 console.log('Ctrl+- 2 wiersze:', await pg.evaluate(() => curPraca().obiegi.find(o => o.id === 'PKM 2').rows.length));
 console.log('nagłówki:', JSON.stringify(await pg.$$eval('.grid th[data-hc]', a => [...new Set(a.map(x => x.textContent.trim()))].filter(t => /relacja/i.test(t)))));
 console.log('errors', JSON.stringify(errs)); await b.close(); })();
