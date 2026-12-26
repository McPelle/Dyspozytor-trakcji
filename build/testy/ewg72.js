// 10.72: zakładka EWIDENCJA NAPRAW – prawdziwe kliknięcie myszą w „🔗 Z Google” otwiera okienko na link; Anuluj/Esc niczego nie zapisuje
// użycie: node ewg72.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  await p.evaluate(() => { const k = sheetTabsAll().find(t => /^n:/.test(t.key)); openTab(k ? k.key : 'n:2026-12'); }); await p.waitForTimeout(1500);
  for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } /* okienko Nowości po nowej wersji */
  const bad = []; let ok = 0; const B = p.locator('[data-act="xt-ewg"] >> visible=true');
  for (let i = 0; i < 20; i++) { await B.first().click(); await p.waitForTimeout(250);
    const has = await p.evaluate(() => !!document.querySelector('.uiov .uidlg') && /Wklej link do arkusza/.test(document.querySelector('.uiov').textContent));
    if (!has) { bad.push('brak okienka ' + i); break; }
    if (i % 2) await p.keyboard.press('Escape'); else await p.locator('.uiov button', { hasText: 'Anuluj' }).click(); await p.waitForTimeout(200);
    const st = await p.evaluate(() => [document.querySelectorAll('.uiov').length, localStorage.getItem('pracaSA.ewGLink')]);
    if (st[0] || st[1]) { bad.push('po zamknięciu ' + JSON.stringify(st)); break; } ok++; }
  // inne przyciski zakładki dalej działają: Dodaj wiersz
  const n0 = await p.evaluate(() => VR._xtSheet ? VR._xtSheet.rows.length : -1); await p.locator('[data-act="xt-add"] >> visible=true').first().click(); await p.waitForTimeout(400);
  const n1 = await p.evaluate(() => VR._xtSheet ? VR._xtSheet.rows.length : -1); if (!(n1 === n0 + 1 || n0 < 0)) bad.push('dodaj wiersz ' + n0 + '→' + n1); else ok++;
  console.log(JSON.stringify({ ok, bad, errs })); await b.close(); })();
