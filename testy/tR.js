// test agR: rok osobno + miesiące tego roku obok. Użycie: node tR.js <html> <katalog_zrzutow>
const { chromium } = require('playwright');
const HTML = process.argv[2], OUT = process.argv[3] || '.';
let bad = 0; const ok = (c, t, x) => { console.log((c ? 'OK  ' : 'ZLE ') + t + (x !== undefined ? ' → ' + x : '')); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + HTML); await p.waitForTimeout(4000);
  await p.evaluate(() => { document.querySelectorAll('.uiov,.modal-bg').forEach(x => x.remove()); showView('grid'); });
  await p.waitForTimeout(600);
  // „odcisk” WSZYSTKICH istniejących danych (grudzień i reszta) – ma być identyczny po każdym kroku
  const fp = () => p.evaluate(() => { const ids = window.__ids || (window.__ids = S.prace.map(x => x.id));
    return JSON.stringify({ prace: S.prace.filter(x => ids.includes(x.id)), fuel: S.fuel, sytu: Object.fromEntries(Object.entries(S.sytu || {}).filter(([k, v]) => !(v && v._auto))), pkph: S.pkph, lk: Object.fromEntries(Object.entries(S.lk || {}).filter(([k, v]) => !(v && v._auto))), fmt: Object.fromEntries(Object.entries(S.fmt || {}).filter(([k]) => ids.some(i => k.includes(i)) || !/\d{4}-\d\d/.test(k))), drivers: S.drivers, hid: S.hidTabs }); });
  const F0 = await fp();
  const st = () => p.evaluate(() => ({ year: (document.querySelector('#monSel .ymyb') || {}).textContent, mon: [...document.querySelectorAll('#monSel .ymm')].map(x => x.textContent).join(' '), cur: curMonth(), ms: months().join(','), tabs: [...document.querySelectorAll('#sheettabs .stab')].map(x => x.textContent.trim()).join(' | '), panel: !!document.querySelector('#ymPanel') }));
  const clip = () => p.evaluate(() => { const e = document.querySelector('#monSel'), q = e.getBoundingClientRect(), t = document.querySelector('.top');
    const L = [...e.querySelectorAll('.mbtn')].every(bt => { const r = bt.getBoundingClientRect(); return r.left >= q.left - 1 && r.right <= q.right + 1 && bt.scrollWidth <= bt.clientWidth + 1; });
    const ck = document.querySelector('#clock').getBoundingClientRect(); return { ok: L && t.scrollWidth <= t.clientWidth + 1 && e.scrollWidth <= e.clientWidth + 1 && t.getBoundingClientRect().right <= innerWidth + 1 && ck.right <= innerWidth + 1, h: Math.round(t.getBoundingClientRect().height) }; });
  const panelInfo = () => p.evaluate(() => ({ years: [...document.querySelectorAll('#ymPanel .ymy')].map(x => x.textContent.trim() + (x.classList.contains('on') ? '*' : '')).join(' '), mons: [...document.querySelectorAll('#ymPanel .ymm')].map(x => x.querySelector('b').textContent + (x.classList.contains('on') ? '*' : '') + (x.classList.contains('new') ? '+' : '')).join(' ') }));
  const openYear = async y => { if (!(await st()).panel) { await p.click('#monSel .ymyb'); await p.waitForTimeout(150); } const on = await p.$(`#ymPanel .ymy.on[data-y="${y}"]`); if (!on) { await p.click(`#ymPanel .ymy[data-y="${y}"]`); await p.waitForTimeout(150); } };
  const pick = async m => { await openYear(m.slice(0, 4)); await p.click(`#ymPanel .ymm[data-m="${m}"]`); await p.waitForTimeout(500); };
  let s = await st(); ok(s.year === '2026 ▾' && s.mon === '', 'na pasku tylko dwa przyciski: rok i miesiąc', await p.$$eval('#monSel button', a => a.map(x => x.textContent).join(' | ')));
  ok((await p.$$eval('#monSel button', a => a.length)) === 2, 'dokładnie 2 przyciski');
  let c = await clip(); ok(c.ok, 'rok i miesiąc w pełni widoczne'); ok(c.h <= 72, 'górny pasek nie urósł', c.h);
  await p.screenshot({ path: OUT + '/r1_pasek.png' });
  // 1. klik w rok → lista lat, bieżący rok rozwinięty
  await p.click('#monSel .ymyb'); await p.waitForTimeout(250); let P = await panelInfo();
  ok((await st()).panel && /^▼ 2026\* ▶ 2027 ＋ 2028$/.test(P.years), 'lista lat: ▼2026 (rozwinięty), ▶2027, ＋2028', P.years);
  ok(P.mons === 'GRUDZIEŃ*', 'rok 2026 rozwija tylko GRUDZIEŃ', P.mons);
  await p.screenshot({ path: OUT + '/r2_lista_2026.png' });
  // 2. klik 2027 → 12 miesięcy, 2026 zwinięty
  await p.click('#ymPanel .ymy[data-y="2027"]'); await p.waitForTimeout(200); P = await panelInfo();
  ok(/^▶ 2026 ▼ 2027\* ＋ 2028$/.test(P.years), '2027 rozwinięty, 2026 zwinięty', P.years);
  ok(P.mons.split(' ').length === 12 && P.mons.startsWith('STYCZEŃ+') && P.mons.endsWith('GRUDZIEŃ+'), 'rok 2027: 12 miesięcy', P.mons);
  await p.screenshot({ path: OUT + '/r3_lista_2027.png' });
  ok((await st()).cur === '2026-12', 'samo rozwinięcie roku nic nie otwiera');
  await p.click('#ymPanel .ymy[data-y="2027"]'); await p.waitForTimeout(150); P = await panelInfo(); ok(P.mons === '' && /▶ 2027/.test(P.years), 'drugi klik zwija rok', P.years);
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(!(await st()).panel, 'Esc zamyka listę');
  await p.click('#monSel .ymmb'); await p.waitForTimeout(150); ok((await st()).panel, 'klik w miesiąc też otwiera listę');
  await p.mouse.click(800, 600); await p.waitForTimeout(150); ok(!(await st()).panel, 'klik obok zamyka listę');
  ok(await fp() === F0, 'dane bez zmian po otwieraniu listy');
  // 3. GRUDZIEŃ 2026 → wszystkie zakładki grudnia
  await pick('2026-12'); s = await st();
  ok(!s.panel && s.cur === '2026-12' && /GRUDZIEŃ w \(D\)/.test(s.tabs) && /GRUDZIEŃ w \(C\)/.test(s.tabs) && /PALIWO GRUDZIEŃ/.test(s.tabs) && /PK\+PH GRUDZIEŃ/.test(s.tabs), 'grudzień: wszystkie zakładki grudnia', s.tabs);
  // 4. STYCZEŃ 2027 → pytanie → Anuluj
  await pick('2027-01'); ok(await p.$('.uiov .uidlg') != null, 'pytanie o utworzenie stycznia 2027');
  await p.screenshot({ path: OUT + '/r4_pytanie.png' });
  await p.click('.uiov .uibtn .btn:not(.pri)'); await p.waitForTimeout(300); s = await st();
  ok(!/2027-01/.test(s.ms) && s.cur === '2026-12', 'Anuluj: nic nie utworzono', s.ms); ok(await fp() === F0, 'dane bez zmian po Anuluj');
  // 5. → OK
  await pick('2027-01'); await p.click('.uiov .btn.pri'); await p.waitForTimeout(1500); s = await st();
  ok(/2027-01/.test(s.ms) && s.cur === '2027-01', 'utworzono styczeń 2027 i jest otwarty', s.ms + ' / ' + s.cur);
  ok(s.year === '2027 ▾' && (await p.$eval('#monSel .ymmb', x => x.textContent)) === 'STYCZEŃ ▾', 'pasek: 2027 ▾ | STYCZEŃ ▾');
  ok(/STYCZEŃ w \(D\)/.test(s.tabs) && /PALIWO STYCZEŃ/.test(s.tabs) && /PK\+PH STYCZEŃ/.test(s.tabs) && !/GRUDZIEŃ w/.test(s.tabs), 'na dole zakładki stycznia (bez grudnia)', s.tabs);
  ok(await fp() === F0, 'GRUDZIEŃ i wszystkie stare dane IDENTYCZNE po utworzeniu stycznia');
  c = await clip(); ok(c.ok, 'po utworzeniu: nic nie ucięte');
  await p.screenshot({ path: OUT + '/r5_styczen_2027.png' });
  // 6. MARZEC → pytanie wspomina luty → OK
  await pick('2027-03');
  const q = await p.$eval('.uiov .uimsg', x => x.textContent); ok(/luty 2027/.test(q), 'pytanie mówi, że powstanie też luty', q.replace(/\n/g, ' '));
  await p.click('.uiov .btn.pri'); await p.waitForTimeout(1500); s = await st();
  ok(/2027-02/.test(s.ms) && /2027-03/.test(s.ms) && s.cur === '2027-03', 'luty i marzec 2027 utworzone, otwarty marzec', s.ms);
  await p.click('#monSel .ymyb'); await p.waitForTimeout(150); P = await panelInfo(); ok(/^STYCZEŃ LUTY MARZEC\* KWIECIEŃ\+/.test(P.mons), 'lista 2027: sty, lut, mar (otwarty), kwi+…', P.mons);
  await p.keyboard.press('Escape');
  ok(await fp() === F0, 'grudzień nadal identyczny');
  // 7. Ctrl+Z
  await p.keyboard.press('Control+z'); await p.waitForTimeout(1200); s = await st();
  ok(!/2027-03/.test(s.ms) && !/2027-02/.test(s.ms) && /2027-01/.test(s.ms), 'Ctrl+Z cofnął luty i marzec', s.ms + ' / ' + s.cur);
  ok(await fp() === F0, 'grudzień identyczny po Ctrl+Z');
  // 8. powrót do grudnia
  await pick('2026-12'); s = await st();
  ok(s.cur === '2026-12' && /GRUDZIEŃ w \(D\)/.test(s.tabs) && s.year === '2026 ▾', 'powrót do grudnia 2026 – wszystkie zakładki grudnia', s.tabs);
  await p.screenshot({ path: OUT + '/r6_powrot_grudzien.png' });
  // 9. lata bez końca
  await p.click('#monSel .ymyb'); for (let i = 0; i < 4; i++) { await p.click('#ymPanel .ymnext'); await p.waitForTimeout(120); }
  P = await panelInfo(); ok(/▼ 2031\* ＋ 2032$/.test(P.years) && P.mons.split(' ').length === 12, '„＋ następny rok” – 2031 z 12 miesiącami', P.years);
  await p.keyboard.press('Escape');
  // 10. PALIWO grudnia → styczeń 2027 = PALIWO stycznia
  await p.evaluate(() => openTab('f:2026-12')); await p.waitForTimeout(400);
  await pick('2027-01'); ok(await p.evaluate(() => curTabKey()) === 'f:2027-01', 'z PALIWA grudnia → PALIWO stycznia', await p.evaluate(() => curTabKey()));
  // 11. otwarcie zakładki grudnia inaczej → pasek 2026 GRUDZIEŃ
  await p.evaluate(() => openTab('p:' + S.prace.find(x => x.from.startsWith('2026-12')).id)); await p.waitForTimeout(500); s = await st();
  ok(s.year === '2026 ▾' && (await p.$eval('#monSel .ymmb', x => x.textContent)) === 'GRUDZIEŃ ▾', 'otwarcie zakładki grudnia → pasek 2026 | GRUDZIEŃ');
  // 12. z ekranu Tabor
  await p.evaluate(() => showView('tabor')); await p.waitForTimeout(400);
  await pick('2027-01'); ok(await p.evaluate(() => curMonth()) === '2027-01', 'z ekranu Tabor: wybór stycznia działa');
  ok(await fp() === F0, 'na koniec: grudzień i stare dane IDENTYCZNE');
  // 13. inne szerokości ekranu
  await p.evaluate(() => showView('grid'));
  for (const w of [1920, 1366, 1280]) { await p.setViewportSize({ width: w, height: 760 }); await p.waitForTimeout(300); const cc = await clip(); ok(cc.ok, `ekran ${w}px: rok i miesiąc w pełni widoczne`, cc.h);
    await p.click('#monSel .ymyb'); await p.waitForTimeout(150); const fit = await p.evaluate(() => { const r = document.querySelector('#ymPanel').getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; }); ok(fit, `ekran ${w}px: lista mieści się na ekranie`); if (w === 1366) await p.screenshot({ path: OUT + '/r7_1366.png' }); await p.keyboard.press('Escape'); }
  // 13b. niski ekran: pasek przewijania po prawej zawsze widoczny, rozwinięty rok i jego miesiące w polu widzenia
  await p.setViewportSize({ width: 1366, height: 600 }); await p.waitForTimeout(300);
  await p.click('#monSel .ymyb'); await p.waitForTimeout(150); await p.click('#ymPanel .ymnext'); await p.waitForTimeout(150); await p.click('#ymPanel .ymnext'); await p.waitForTimeout(200);
  const sc = await p.evaluate(() => { const L = document.querySelector('#ymPanel .ymyl'), on = L.querySelector('.ymy.on'), g = on.nextElementSibling, lr = L.getBoundingClientRect(), pr = document.querySelector('#ymPanel').getBoundingClientRect();
    const vis = el => { const r = el.getBoundingClientRect(); return r.top >= lr.top - 1 && r.bottom <= lr.bottom + 1; };
    return { bar: L.offsetWidth - L.clientWidth, scrollable: L.scrollHeight > L.clientHeight, yearVis: vis(on), monthsVis: [...g.querySelectorAll('.ymm')].every(vis), inScreen: pr.bottom <= innerHeight && pr.right <= innerWidth, y: on.textContent.trim() }; });
  ok(sc.bar >= 10, 'pasek przewijania po prawej zawsze widoczny', sc.bar + 'px');
  ok(sc.scrollable && sc.yearVis && sc.monthsVis && sc.inScreen, 'niski ekran: rozwinięty rok i wszystkie jego miesiące widoczne, lista na ekranie', JSON.stringify(sc));
  await p.screenshot({ path: OUT + '/r8_niski_ekran.png' });
  await p.mouse.wheel(0, -2000); await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const L = document.querySelector('#ymPanel .ymyl'); return L.scrollTop === 0; }), 'kółkiem myszy lista przewija się do góry (2026 znów widoczny)');
  await p.keyboard.press('Escape');
  // 14. po ponownym otwarciu
  await p.waitForTimeout(800); const p2 = await ctx.newPage(); await p2.goto('file://' + HTML); await p2.waitForTimeout(4000);
  ok(await p2.evaluate(() => months().includes('2027-01')), 'po ponownym otwarciu styczeń 2027 jest zapisany');
  ok(errs.length === 0, 'bez błędów JS', errs.join(' | ').slice(0, 300));
  console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close();
})().catch(e => { console.log('ZLE wyjątek', e.message); console.log('WYNIK ZLE'); process.exit(1); });
