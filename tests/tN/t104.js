require('../agF/t/h.js')(async (pg, ok) => {
  // 3: stacje
  const st = await pg.evaluate(() => [sameSt('Gdynia Cis.', 'Gdynia Cisowa Postojowa'), sameSt('Cisowa Postojowa', 'Gdynia Cisowa'), sameSt('GP', 'Gdynia Postojowa'), sameSt('Gdynia Post.', 'GP'), sameSt('GO', 'Gdynia Główna'), sameSt('Gdynia Gł.', 'Gdynia Główna Osobowa'), !sameSt('GP', 'Gdynia Cisowa'), !sameSt('GO', 'GP'), sameSt('Wejherowo', 'Wejh.'), !sameSt('Gdynia Cisowa Postojowa', 'Gdynia Postojowa'), stDep('Gdynia Cisowa Postojowa') === 'CIS', stDep('Gdynia Post') === 'GP', stDep('Gdynia Główna') === '']);
  ok('stacje – jedna stacja, kilka nazw', st.every(Boolean), JSON.stringify(st));
  // 5: godzina PK mniejsza (komputer)
  await pg.evaluate(() => { const d = sytuDays()[0]; sytuOpenMonth(d.slice(0, 7)); }); await pg.waitForTimeout(1500);
  const f = await pg.evaluate(() => { const r = document.querySelector('#sheethost.syhost .grid.ss tbody tr.pkr.syr:not(.sylbl)'); return [parseFloat(getComputedStyle(r.children[4]).fontSize), parseFloat(getComputedStyle(r.children[3]).fontSize)]; });
  ok('PK Godz. – oryginalna czcionka (jak Termin PK)', f[0] === f[1], f.join('/'));
  // 1+2: telefon
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(1200);
  const ph = await pg.evaluate(() => { const t = [...document.querySelectorAll('#sheethost table')].sort((a, b) => b.rows.length - a.rows.length)[0]; const hs = [...t.rows].filter(r => r.children.length > 8).map(r => r.offsetHeight); return { max: Math.max(...hs), top: document.querySelector('.top').scrollWidth <= innerWidth + 2, clk: document.getElementById('clock').textContent, menu: !!document.querySelector('.aghmenu') && document.querySelector('.aghmenu').offsetWidth > 0 }; });
  ok('telefon: wiersze Sytuacji niskie (≤60 px)', ph.max <= 60, ph.max);
  ok('telefon: zegar hh:mm', /^\d\d:\d\d$/.test(ph.clk), ph.clk);
  ok('telefon: pasek górny mieści się', ph.top);
  ok('telefon: przycisk ☰ Menu', ph.menu);
  await pg.click('.aghmenu'); await pg.waitForTimeout(300);
  const items = await pg.evaluate(() => [...document.querySelectorAll('.aghmpan .aghmi')].map(b => b.textContent));
  ok('menu ma zakładki', items.some(t => /Tabor/.test(t)) && items.some(t => /Ustawienia/.test(t)), items.join('|'));
  await pg.evaluate(() => [...document.querySelectorAll('.aghmpan .aghmi')].find(b => /Tabor/.test(b.textContent)).click()); await pg.waitForTimeout(500);
  ok('menu przełącza widok', await pg.evaluate(() => S.view === 'tabor' && !document.querySelector('.aghmpan')));
  await pg.screenshot({ path: 'tN/ph104.png' });
  // komputer bez zmian
  await pg.setViewportSize({ width: 1600, height: 900 }); await pg.waitForTimeout(600);
  ok('komputer: brak ☰, pełny zegar', await pg.evaluate(() => document.querySelector('.aghmenu').offsetWidth === 0 && /^\d\d:\d\d:\d\d$/.test(document.getElementById('clock').textContent)));
});
