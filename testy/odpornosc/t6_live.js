// agP t6: praca na żywo (Firebase – atrapa) + brak internetu + nagłe wyłączenie.
// Edytor: zmiany zrobione bez internetu nie mogą zostać nadpisane starszymi danymi z serwera, gdy internet wróci – i muszą się wysłać.
// Podgląd: bez internetu po ponownym uruchomieniu pokazuje ostatnio odebrane dane (nie pusty ekran / nie „łączę…” w nieskończoność).
const L = require('./lib'); const ok = L.report('t6_live'); const fs = require('fs');
(async () => {
  const TAG = process.env.TAG || ''; const PA = __dirname + '/prof_t6A' + TAG, PB = __dirname + '/prof_t6B' + TAG, PV = __dirname + '/prof_t6V' + TAG; for (const p of [PA, PB, PV]) fs.rmSync(p, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_t6' + TAG); const srv = await L.server(site, 8806); const URL = 'http://127.0.0.1:8806/index.html';
  const MP = 8816, DB = 'http://127.0.0.1:' + MP, ROOM = 'agproom' + Date.now().toString(36); const mock = await L.fbmock(MP);
  const ctl = c => fetch(DB + '/__ctl/' + c).then(r => r.json());
  const srvParts = async () => JSON.stringify(await (await fetch(DB + '/rooms/' + ROOM + '/parts.json', { headers: { 'x-ctl': '1' } })).json());
  const up = async (I, cfg) => { await I.ctx.route(/identitytoolkit/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ idToken: 'T1', refreshToken: 'R1', localId: 'U' + Math.random().toString(36).slice(2, 8), expiresIn: '3600' }) }));
    await I.ctx.route(/securetoken/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ id_token: 'T1', refresh_token: 'R1', user_id: 'U1', expires_in: '3600' }) }));
    if (cfg) await I.ctx.addInitScript(cfg => { if (!localStorage.getItem('agpInit')) { localStorage.setItem('agpInit', '1'); localStorage.setItem('pracaSA.live', cfg); } }, cfg); return I; };
  const CFG = JSON.stringify({ mode: 'edit', db: DB, room: ROOM, key: 'KEYTEST', sec: 'sekretsekretsekret12345' });
  const wr = async (I, r0, tok) => { await I.pg.evaluate(() => { const k = 'p:' + S.prace[0].id; if (curTabKey() !== k) openTab(k); }); await L.sleep(300); const c = await L.findCell(I.pg, r0); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); }, [...c, tok]); };
  const waitGot = I => I.pg.waitForFunction(() => LIVE.mode === 'edit' && LIVE.got && Object.keys(LIVE.last).length > 10, null, { timeout: 40000 }).then(() => true).catch(() => false);
  // 1. edytor A online
  let A = await up(await L.launch(PA), CFG); await L.open(A, URL); ok('edytor połączony z serwerem', await waitGot(A));
  await wr(A, 5, 'LIVEA1'); await L.sleep(2500); ok('wpis A1 na serwerze', (await srvParts()).includes('LIVEA1'));
  // 2. brak internetu: A pisze dalej, potem awaria prądu
  await ctl('off?on=1'); await L.sleep(500); await wr(A, 7, 'LIVEA2'); await L.sleep(1500); await L.kill(A);
  // 3. w tym czasie drugi dyspozytor (B) – internet ma – zmienia inną komórkę
  await ctl('off?on=0'); let B = await up(await L.launch(PB), CFG); await L.open(B, URL); ok('drugi dyspozytor połączony', await waitGot(B)); await L.sleep(1000);
  await wr(B, 11, 'LIVEB1'); await L.sleep(2500); ok('wpis B1 na serwerze', (await srvParts()).includes('LIVEB1')); await L.kill(B);
  // 4. A startuje bez internetu – ma swoje dane (także offline)
  await ctl('off?on=1'); srv.mode = 'down'; A = await up(await L.launch(PA)); let e = await L.open(A, URL); srv.mode = 'ok';
  ok('edytor bez internetu po awarii: program działa, wpisy A1 i A2 są', !e && await L.has(A.pg, 'LIVEA1') && await L.has(A.pg, 'LIVEA2'), e || '');
  await wr(A, 9, 'LIVEA3'); await L.sleep(1200); // jeszcze jeden wpis offline
  // 5. internet wraca → nic z A nie ginie, A wysyła swoje i dostaje B1
  await ctl('off?on=0'); let good = false; for (let i = 0; i < 60 && !good; i++) { await L.sleep(1000); const s = await srvParts(); good = ['LIVEA2', 'LIVEA3', 'LIVEB1'].every(x => s.includes(x)); }
  ok('internet wrócił: wpisy offline (A2, A3) wysłane na serwer, B1 zachowany', good);
  const fin = await A.pg.evaluate(() => ['LIVEA1', 'LIVEA2', 'LIVEA3', 'LIVEB1'].filter(x => JSON.stringify(S).includes(x)));
  ok('edytor A: ma swoje wpisy offline i wpis B (nic nie nadpisane starszymi danymi)', fin.length === 4, fin);
  await L.sleep(1000); await L.kill(A);
  // 6. podgląd: odbiera dane, potem awaria i start bez internetu
  let V = await L.launch(PV); const VURL = URL + '#podglad=' + ROOM + '@' + encodeURIComponent(DB);
  await V.pg.goto(VURL); await V.pg.waitForFunction(() => typeof LIVE !== 'undefined' && LIVE.mode === 'view' && LIVE.got && JSON.stringify(S).includes('LIVEB1'), null, { timeout: 40000 }).catch(() => { });
  ok('podgląd online pokazuje dane z serwera', await L.has(V.pg, 'LIVEA3').catch(() => false));
  await V.pg.evaluate(() => { const k = sheetTabsAll().map(x => x.key || x.k).find(k => k.startsWith('y:')); if (k) openTab(k); }); await L.sleep(1500);
  const vt = await V.pg.evaluate(() => curTabKey()); await L.kill(V);
  await ctl('off?on=1'); srv.mode = 'down'; V = await L.launch(PV); await V.pg.goto(VURL).catch(() => { }); await L.sleep(9000); srv.mode = 'ok';
  const vs = await V.pg.evaluate(() => ({ has: JSON.stringify(S).includes('LIVEA3') && JSON.stringify(S).includes('LIVEB1'), ov: !!document.querySelector('#liveOv'), mode: LIVE.mode, tab: curTabKey(), ind: (document.querySelector('#liveInd') || {}).textContent })).catch(x => ({ err: x.message }));
  ok('podgląd bez internetu po awarii: ostatnio odebrane dane, bez zasłony „łączę…”', vs.has && !vs.ov && vs.mode === 'view', JSON.stringify(vs));
  ok('podgląd bez internetu: ta sama zakładka', vs.tab === vt, vs.tab + ' vs ' + vt);
  if (vs.tab !== vt) console.log('DIAG', await V.pg.evaluate(async () => JSON.stringify({ act: VST.act, t: VST.t, rd: VST_READY, ls: localStorage.getItem(vstLsKey()), idb: await durGet('VIEWST.view'), k: vstLsKey(), got: LIVE.got })).catch(e => e.message));
  await ctl('off?on=0'); await L.sleep(8000); ok('podgląd: internet wrócił – dalej działa na żywo', await V.pg.evaluate(() => LIVE.mode === 'view' && !document.querySelector('#liveOv')));
  ok('bez błędów JS', !V.errs.length && !A.errs.length, [...A.errs, ...V.errs].join(' | '));
  await L.kill(V); mock.kill(); srv.h.close(); process.exit(ok.end());
})();
