// Kilka „X” naraz w dniach Pracy: zaznacz myszą (poziomo i pionowo), Ctrl+C, wklej w inny wiersz/kolumnę, Ctrl+V
const { chromium } = require('playwright');
(async () => {
  const file = process.argv[2];
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + file); await pg.waitForTimeout(2500);
  for (let pi = 0; pi < 2; pi++) {
    const pos = await pg.evaluate(pi => { S.cur = S.prace[pi].id; showView('grid'); renderGrid(true);
      const p = curPraca(); const dc = G.cols.map((c, i) => c.date ? i : -1).filter(i => i >= 0).slice(3, 6);
      const rows = G.rows.map((r, i) => (r.r || r.row) && !r.sum && !r.lbl ? i : -1).filter(i => i >= 0);
      const rr = rows.slice(4, 8); const R = i => G.rows[i].r || G.rows[i].row;
      for (const ri of rr.slice(0, 2)) for (const ci of dc) setCellRaw(p, R(ri).uid, G.cols[ci].date, 'X');
      for (const ri of rr.slice(2)) for (const ci of dc) setCellRaw(p, R(ri).uid, G.cols[ci].date, '');
      MECH.invalidate(); renderGrid(true); return { rr, dc, cal: p.cal };
    }, pi);
    await pg.waitForTimeout(600);
    Object.assign(pos, await pg.evaluate(o => { renderGrid(true); const dc = G.cols.map((c, i) => c.date ? i : -1).filter(i => i >= 0).slice(3, 6); const p = curPraca(); const R = i => G.rows[i].r; for (const ri of o.rr.slice(0, 2)) for (const ci of dc) setCellRaw(p, R(ri).uid, G.cols[ci].date, 'X'); for (const ri of o.rr.slice(2)) for (const ci of dc) setCellRaw(p, R(ri).uid, G.cols[ci].date, ''); MECH.invalidate(); renderGrid(true); return { dc }; }, pos)); await pg.waitForTimeout(400);
    const td = (r, c) => pg.$(`#gridwrap td[data-r="${r}"][data-c="${c}"]`);
    const drag = async (r0, c0, r1, c1) => { await pg.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center', inline: 'center' }), `#gridwrap td[data-r="${r0}"][data-c="${c0}"]`); await pg.waitForTimeout(200); const A = await (await td(r0, c0)).boundingBox(), Z = await (await td(r1, c1)).boundingBox(); await pg.mouse.move(A.x + A.width / 2, A.y + A.height / 2); await pg.mouse.down(); await pg.mouse.move(Z.x + Z.width / 2, Z.y + Z.height / 2, { steps: 10 }); await pg.mouse.up(); await pg.waitForTimeout(250); };
    const txt = (r, c) => pg.evaluate(([r, c]) => { const el = document.querySelector(`#gridwrap td[data-r="${r}"][data-c="${c}"]`); return el ? el.innerText.trim() : '?'; }, [r, c]);
    const [a, b2, t1, t2] = pos.rr; const [d0, d1, d2] = pos.dc;
    // 1) poziomo: 3 X w wierszu a → wiersz t1
    await drag(a, d0, a, d2); const s1 = await pg.evaluate(() => JSON.stringify(selRect()));
    await pg.keyboard.press('Control+c'); await pg.waitForTimeout(300); const clip = await pg.evaluate(() => navigator.clipboard.readText());
    await drag(t1, d0, t1, d0); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(800);
    const h = [await txt(t1, d0), await txt(t1, d1), await txt(t1, d2)].join('|');
    // 2) blok 2x3 → wiersze t1..t2 (nadpisanie)
    await drag(a, d0, b2, d2); const s2 = await pg.evaluate(() => JSON.stringify(selRect()));
    await pg.keyboard.press('Control+c'); await pg.waitForTimeout(300);
    await drag(t1, d0, t1, d0); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(800);
    const blk = [await txt(t1, d2), await txt(t2, d0), await txt(t2, d2)].join('|');
    const toasts = await pg.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.innerText).slice(-4).join(' / '));
    console.log(pi, pos.cal, 'sel1=', s1, 'schowek=', JSON.stringify(clip), 'poziomo=', h, h === 'X|X|X' ? 'OK' : 'ZLE', '| sel2=', s2, 'blok=', blk, blk === 'X|X|X' ? 'OK' : 'ZLE', '| toasty:', toasts);
  }
  console.log('błędy JS:', errs.join(' ; ') || 'brak'); await b.close();
})();
