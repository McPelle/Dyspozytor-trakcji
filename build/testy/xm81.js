// 10.80 (28.12.2026): wygląd – suwaki szare (także :hover), brak ramek „było” w podglądzie, Paliwo białe tło (Σ SŁUŻBA żółta), kropka = nazwisko dyspozytora; dane nietknięte
// użycie: node xm81.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150))); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500); await p.keyboard.press('Escape');
  const r = await p.evaluate(async () => { const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; }; const D0 = JSON.stringify([S.prace, S.sy, S.pkph, S.fuel, S.settings && S.settings.dyspCol]);
    const rules = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }); const red = /#d4001a|#b3001b|rgb\(212, 0, 26\)|rgb\(179, 0, 27\)/i;
    ok('css_last', !!document.getElementById('axmScroll')); const ax = document.getElementById('axmScroll'); const axr = ax && ax.sheet ? [...ax.sheet.cssRules] : []; ok('thumb_rule', axr.some(x => /scrollbar-thumb:hover/.test(x.selectorText || '') && !red.test(x.cssText))); ok('no_red_win', axr.length >= 2);
    showView('grid'); const keys = sheetTabs().map(t => t.key); const fk = keys.find(k => /^f:/.test(k)); if (fk) { openTab(fk); await new Promise(r => setTimeout(r, 800)); }
    const tds = [...document.querySelectorAll('#sheethost.fuhost .grid.ss tbody td')].filter(td => td.offsetParent && !td.classList.contains('fmtbg') && !td.classList.contains('insel') && !td.classList.contains('cur'));
    ok('fuel_found', tds.length > 20); for (const td of tds.slice(0, 600)) { const bg = getComputedStyle(td).backgroundColor; if (td.classList.contains('fdsum')) ok('fuel_sum_yellow', bg !== 'rgb(255, 255, 255)'); else ok('fuel_white', bg === 'rgb(255, 255, 255)' || bg === 'rgba(0, 0, 0, 0)'); }
    for (const sp of [...document.querySelectorAll('#sheethost .dy')].slice(0, 200)) { const i = sp.querySelector('i'); if (i) ok('dysp_same', getComputedStyle(sp).color === getComputedStyle(i).backgroundColor); }
    const td0 = document.querySelector('#sheethost td.dy, #sheethost td .dy'); if (td0) { const td = td0.closest('td'); td.classList.add('fmtc'); td.style.setProperty('color', 'rgb(0, 176, 240)', 'important'); ok('dysp_fc_kept', getComputedStyle(td0).color === getComputedStyle(td0.querySelector('i')).backgroundColor); td.classList.remove('fmtc'); td.style.removeProperty('color'); }
    ok('no_agtmark', !document.querySelector('td.agtmark,[data-agtwas]'));
    ok('data', JSON.stringify([S.prace, S.sy, S.pkph, S.fuel, S.settings && S.settings.dyspCol]) === D0); return res; });
  r.errs = errs; console.log(JSON.stringify(r)); await b.close(); })();
