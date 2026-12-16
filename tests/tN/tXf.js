require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => {
    const W = ms => new Promise(r => setTimeout(r, ms)); showView('grid'); await W(300);
    const kc = G.cols.findIndex(c => c.k === 'km'); const rr = []; for (let i = 0; i < G.rows.length && rr.length < 3; i++) if (!G.rows[i].sum && G.rows[i].r) rr.push(i);
    const [ra, rb, rc] = rr; // formuła w ra odwołuje się do rc
    const ref = xfAddr(rc, kc); const f = '=' + ref + '+1';
    setSel(ra, kc); startEdit('='); await W(50); G.ed.inp.value = f; commitEdit(); await W(400);
    const k = Object.keys(S.xfx || {}).find(x => S.xfx[x].f === f); const before = k && S.xfx[k].f;
    setSel(rb, kc); insertRow(false); await W(800); renderSheet(); await W(800);
    const after = k && S.xfx[k] ? S.xfx[k].f : null;
    return { before, after, ref, want: xfAddr(rc + 1, kc) };
  });
  console.log(JSON.stringify(r));
  ok('formuła zapisana', !!r.before);
  ok('adres przesunięty po wstawieniu wiersza', r.after === '=' + r.want + '+1');
});
