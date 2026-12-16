// STRAŻNIK: zatwierdzony przez użytkownika wygląd Sytuacji taborowej (16.12.2026) – zmiana tylko na jego prośbę
require('../agF/t/h.js')(async (pg, ok) => {
  await pg.evaluate(() => { try { if (S.settings) delete S.settings.syColW; } catch (e) { } const d = sytuDays()[0]; sytuOpenMonth(d.slice(0, 7)); }); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => { const row = document.querySelector('#sheethost.syhost .grid.ss tbody tr.pkr.syr:not(.sylbl)'); const f = [...row.children].slice(0, 10).map(td => parseFloat(getComputedStyle(td).fontSize)); const fs = f.map(x => Math.round(x / f[0] * 22)); return { fs }; });
  const want = [22, 22, 22, 22, 22, 22, 22, 22, 22, 20];
  ok('czcionki Sytuacji (Lp,Seria,Numer,Termin,Godz,P2,Mycie,Praca,Położenie,Uwagi) = ' + want.join(','), JSON.stringify(r.fs) === JSON.stringify(want), r.fs.join(','));
  const src = await pg.evaluate(() => renderSytuSheet.toString());
  const w = { ser: 126, pg: 88, p2: 144, puc: 144, pol: 214, uw: 856, pr: 402 };
  ok('szerokości kolumn Sytuacji (domyślne)', Object.entries(w).every(([k, v]) => new RegExp("k: '" + k + "'[^}]*w: " + v + ",").test(src)), JSON.stringify(w));
  const html = await pg.evaluate(() => { const d = sytuDays()[0]; const sh = VR._sytuSheet; return ssPrintSnapshot(sh, 'T', syDocBase('y', d), ''); });
  const p2 = await pg.context().newPage(); await p2.setContent(html); await p2.waitForTimeout(500);
  const g = await p2.evaluate(() => { const rows = [...document.querySelectorAll('tr.glbl')].filter(r => r.previousElementSibling); return { n: rows.length, ok: rows.filter(r => { const c = getComputedStyle(r.cells[0]); return parseFloat(c.borderTopWidth) >= 1 && /0px 1\.2px[^,]*inset/.test(c.boxShadow) && /0px -1\.2px[^,]*inset/.test(c.boxShadow) && !/255, 255, 255/.test(c.borderTopColor); }).length }; });
  ok('wydruk: kreska nad każdą grupą (zamyka ostatni pojazd)', g.n >= 2 && g.ok === g.n, JSON.stringify(g)); await p2.close();
});
