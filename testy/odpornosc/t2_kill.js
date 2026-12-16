// agP t2: wyłączenie prądu 0–100 ms po: wpisie z klawiatury (Praca i arkusz), wklejeniu, Delete, Ctrl+Z, Ctrl+Y.
// Wymaganie: to, co użytkownik już widział na ekranie, wraca po ponownym uruchomieniu (bez internetu).
const L = require('./lib'); const ok = L.report('t2_kill');
const DELAYS = (process.env.DL || '0,15,40,100').split(',').map(Number);
(async () => {
  const PROF = __dirname + '/prof_t2' + (process.env.TAG || ''); require('fs').rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_t2' + (process.env.TAG || '')); const srv = await L.server(site, 8802); const URL = 'http://127.0.0.1:8802/index.html';
  let I = await L.launch(PROF); await L.open(I, URL); let n = 0;
  const go = async (k) => { await I.pg.evaluate(k => { if (curTabKey() !== k || S.view !== 'grid') openTab(k); }, k); await L.sleep(400); };
  const keys = { praca: await I.pg.evaluate(() => 'p:' + S.prace[0].id), lk: await L.tabOf(I.pg, 'l:'), sy: await L.tabOf(I.pg, 'y:') };
  const OPS = {
    // wpis z klawiatury + Enter
    type: async (k, tok) => { await go(k); const c = await L.findCell(I.pg, 5); await I.pg.evaluate(([r, c]) => { XA.select(r, c); gridFocus(); }, c); await I.pg.keyboard.type(tok); await I.pg.keyboard.press('Enter'); return { want: tok, gone: null }; },
    // wklejenie bloku 30×2 (jedna operacja)
    paste: async (k, tok) => { await go(k); const c = await L.findCell(I.pg, 3); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); const M = []; for (let i = 0; i < 30; i++) M.push([tok + i, tok + 'b' + i]); XA.write(M); }, [...c, tok]); return { want: tok + '29', gone: null }; },
    // Delete na komórce z wpisem
    del: async (k, tok) => { await go(k); const c = await L.findCell(I.pg, 6); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); gridFocus(); }, [...c, tok]); await L.sleep(1500); await I.pg.keyboard.press('Delete'); return { want: null, gone: tok }; },
    // Ctrl+Z po wpisie
    undo: async (k, tok) => { await go(k); const c = await L.findCell(I.pg, 7); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); gridFocus(); }, [...c, tok]); await L.sleep(1500); await I.pg.keyboard.press('Control+z'); return { want: null, gone: tok }; },
    // Ctrl+Y (ponów) po cofnięciu
    redo: async (k, tok) => { await go(k); const c = await L.findCell(I.pg, 8); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); gridFocus(); }, [...c, tok]); await L.sleep(300); await I.pg.keyboard.press('Control+z'); await L.sleep(1500); await I.pg.keyboard.press('Control+y'); return { want: tok, gone: null }; },
  };
  const plan = (process.env.OPS || 'type:praca,type:lk,type:sy,paste:praca,paste:lk,del:praca,del:sy,undo:praca,undo:lk,redo:praca').split(',');
  const res = {};
  for (const op of plan) { const [o, t] = op.split(':'); for (const d of DELAYS) {
    const tok = 'K' + (++n) + 'X'; const w = await OPS[o](keys[t], tok);
    const vis = await I.pg.evaluate(() => 1); // zdarzenie obsłużone = użytkownik widzi zmianę
    if (d) await L.sleep(d); await L.kill(I);
    I = await L.launch(PROF); srv.mode = n % 2 ? 'down' : 'ok'; const e = await L.open(I, URL, { settle: 1200 }); srv.mode = 'ok';
    const s = e ? '' : await I.pg.evaluate(() => JSON.stringify(S)).catch(x => '');
    if (e) { await L.kill(I); I = await L.launch(PROF); await L.open(I, URL); }
    const good = !e && (w.want ? s.includes(w.want) : true) && (w.gone ? !s.includes(w.gone) : true);
    (res[op] = res[op] || []).push(d + 'ms:' + (good ? 'OK' : 'ZLE')); ok(`${op} – wyłączenie ${d} ms po operacji${n % 2 ? ' (start bez internetu)' : ''}`, good, e || '');
    await I.pg.keyboard.press('Escape'); await L.sleep(200);
  } }
  console.log(JSON.stringify(res));
  ok('bez błędów JS', !I.errs.length, I.errs.join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
