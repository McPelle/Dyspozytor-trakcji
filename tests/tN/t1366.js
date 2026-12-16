require('../agF/t/h.js')(async (pg, ok) => {
  await pg.setViewportSize({ width: 1366, height: 768 });
  const r = await pg.evaluate(async () => {
    const k = (S.tabs || []).find ? null : null; showView('grid');
    const tk = [...document.querySelectorAll('[data-tab], .tab')].map(e => e.dataset.tab || '').find(x => /^f:/.test(x));
    try { S.tab = tk || Object.keys(S).find(() => 0); } catch (e) {}
    const fb = [...document.querySelectorAll('*')].filter(e => e.children.length <= 2 && /^\s*PALIWO GRUDZIE/.test(e.textContent || '')).pop(); if (fb) fb.click();
    await new Promise(r => setTimeout(r, 1200));
    const b = [...document.querySelectorAll('button')].find(x => /Usuń tankowanie/.test(x.textContent)); if (!b) return { err: 'brak przycisku', tab: S.tab };
    const q = b.getBoundingClientRect(); const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
    const t = document.querySelector('.shtitle, .sstitle, h2'); 
    return { r: [q.x, q.y, q.width, q.height].map(Math.round), hit: !!top && (top === b || b.contains(top)), vw: innerWidth };
  });
  console.log(JSON.stringify(r)); await pg.screenshot({ path: process.env.S + '/tN/p1366.png' });
  ok('usuń tankowanie widoczny', r.hit && r.r[0] + r.r[2] <= 1366);
});
