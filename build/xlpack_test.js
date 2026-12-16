const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const F = process.env.F || 'dev.html';
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase/, r => r.abort());
  await pg.goto('file://' + __dirname + '/' + F); await pg.waitForTimeout(1200);
  const out = (...a) => console.log(...a);
  const ci = k => pg.evaluate(k => G.cols.findIndex(c => c.k === k), k);
  const uwC = await ci('uw'), nrC = await ci('nr');
  // obramowanie zewnętrzne na bloku 3x2
  await pg.evaluate(([c]) => { setSel(2, c); setSel(4, c + 1, true); $('#gridwrap').focus(); }, [nrC]);
  await pg.keyboard.press('Control+Shift+7');
  out('obramowanie', await pg.evaluate(([c]) => [2, 3, 4].map(r => [c, c + 1].map(cc => { const td = G.tds[r][cc]; const cs = getComputedStyle(td, '::before'); return [cs.borderTopWidth, cs.borderBottomWidth, cs.borderLeftWidth, cs.borderRightWidth].map(x => parseFloat(x) > 0 ? 1 : 0).join(''); }).join(' ')), [nrC]));
  // notatka Shift+F2
  await pg.evaluate(([c]) => { setSel(6, c); $('#gridwrap').focus(); }, [uwC]);
  await pg.keyboard.press('Shift+F2'); await pg.waitForTimeout(200); await pg.keyboard.type('Sprawdzic paliwo'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
  out('notatka', await pg.evaluate(([c]) => { const td = G.tds[6][c]; return [!!td.querySelector('.ntri'), td.title.slice(0, 30)]; }, [uwC]));
  // Ctrl+1: zawijanie + kolor
  await pg.evaluate(([c]) => { setSel(8, c); $('#gridwrap').focus(); }, [uwC]);
  await pg.keyboard.press('Control+1'); await pg.waitForTimeout(200);
  const dlg = await pg.$('.xlfmt'); out('okno Ctrl+1', !!dlg);
  await pg.evaluate(() => { const c = [...document.querySelectorAll('.xlfmt .xlchk')].find(l => /Zawijaj/.test(l.textContent)).querySelector('input'); c.click(); });
  await pg.click('.xlfmt .btn.pri'); await pg.waitForTimeout(200);
  out('zawijanie', await pg.evaluate(([c]) => getComputedStyle(G.tds[8][c]).whiteSpace, [uwC]));
  // style komórki
  await pg.evaluate(([c]) => { setSel(9, c); }, [uwC]);
  await pg.evaluate(() => fmtApply('styl Dobry', o => ({ bg: '#c6efce', fc: '#006100' })));
  out('styl', await pg.evaluate(([c]) => getComputedStyle(G.tds[9][c]).backgroundColor, [uwC]));
  // Ctrl+Z cofa styl
  await pg.evaluate(() => $('#gridwrap').focus()); await pg.keyboard.press('Control+z');
  out('cofnięty styl', await pg.evaluate(([c]) => getComputedStyle(G.tds[9][c]).backgroundColor, [uwC]));
  // autofiltr: tylko pociąg z wiersza 0
  await pg.evaluate(() => { setSel(0, 0); $('#gridwrap').focus(); });
  await pg.keyboard.press('Control+Shift+L'); await pg.waitForTimeout(200);
  const n0 = await pg.evaluate(() => G.rows.filter(r => !r.sum).length);
  out('przyciski filtra', await pg.$$eval('.xfbtn', x => x.length) > 3);
  await pg.evaluate(() => { const c = G.cols.find(c => c.k === 'seria'); XF.f.seria = new Set(['SA136']); renderGrid(true); });
  const n1 = await pg.evaluate(() => [G.rows.filter(r => !r.sum).length, G.rows.filter(r => !r.sum).every(r => cellText(r, G.cols.find(c => c.k === 'seria'), curPraca()) === 'SA136')]);
  out('filtr', n0, '→', JSON.stringify(n1));
  await pg.keyboard.press('Control+Shift+L'); await pg.waitForTimeout(200);
  out('po wyłączeniu', await pg.evaluate(() => G.rows.filter(r => !r.sum).length) === n0);
  // ukrywanie kolumny z menu nagłówka
  await pg.evaluate(() => { const th = document.querySelector(`#gridwrap thead th[data-hc="${G.cols.findIndex(c => c.k === 'km')}"]`); th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 100 })); });
  await pg.waitForTimeout(150);
  await pg.evaluate(() => { const it = [...document.querySelectorAll('.ctx *')].find(x => x.textContent.trim().startsWith('Ukryj kolumnę')); it.click(); });
  await pg.waitForTimeout(200);
  out('ukryta km', await pg.evaluate(() => !G.cols.some(c => c.k === 'km')));
  await pg.evaluate(() => { S.settings.ukryte = []; renderGrid(true); });
  // wklej tylko wartości: format zostaje u celu
  await pg.evaluate(([c]) => { setSel(8, c); $('#gridwrap').focus(); }, [uwC]);
  await pg.evaluate(() => { const d = G.cols.findIndex(c => c.date && runsOn(G.rows[1].r, c.date) && runsOn(G.rows[2].r, c.date)); setSel(1, d); applyChanges([{ u: G.rows[1].r.uid, f: 'd:' + G.cols[d].date, v: '1250' }], 't'); fmtApply('x', () => ({ bg: '#ff0000' })); copyTSV(); setSel(2, d); fmtApply('y', () => ({ bg: '#0000ff' })); pasteTSV(G.clip.tsv, 'values'); });
  out('wklej wartości', await pg.evaluate(() => { const d = G.sel.c; const f = S.fmt[gridFmtKey(curPraca(), G.rows[2], G.cols[d])]; return [getCell(curPraca(), G.rows[2].r.uid, G.cols[d].date), f && f.bg]; }));
  // Ctrl+; w edytorze
  await pg.evaluate(([c]) => { setSel(12, c); $('#gridwrap').focus(); }, [uwC]);
  await pg.keyboard.press('F2'); await pg.keyboard.press('Control+;'); 
  out('Ctrl+;', await pg.evaluate(() => G.ed && G.ed.inp.value));
  await pg.keyboard.press('Escape');
  await pg.screenshot({ path: '../xlpack.png' });
  out('errors', JSON.stringify(errs)); await b.close();
})();
