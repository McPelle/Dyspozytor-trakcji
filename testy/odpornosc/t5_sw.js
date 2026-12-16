// agP t5: aplikacja z ikonki bez internetu i przy złym internecie: nowa wersja wydana, gdy użytkownik był offline; strona logowania Wi-Fi;
// urwane pobieranie; błąd serwera; zawieszony serwer; aktualizacja programu (service worker) w trakcie pracy.
const L = require('./lib'); const ok = L.report('t5_sw'); const fs = require('fs');
(async () => {
  const TAG = process.env.TAG || ''; const PROF = __dirname + '/prof_t5' + TAG; fs.rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_t5' + TAG); const srv = await L.server(site, 8805); const URL = 'http://127.0.0.1:8805/index.html';
  const v1 = fs.readFileSync(site + '/index.html', 'utf8'); const ver = s => (/name="app-ver" content="([^"]+)"/.exec(s) || [])[1];
  const publish = (v, swNote) => { const h = v1.replace(/name="app-ver" content="[^"]+"/, `name="app-ver" content="${v}"`); fs.writeFileSync(site + '/index.html', h); fs.writeFileSync(site + '/ver.txt', v); if (swNote) fs.appendFileSync(site + '/sw.js', '\n// ' + swNote + '\n'); };
  let I = await L.launch(PROF); await L.open(I, URL);
  const swOk = await I.pg.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 40; i++) { const ks = await caches.keys(); for (const k of ks) { const c = await caches.open(k); if (await c.match('./index.html')) return true; } await new Promise(r => setTimeout(r, 250)); } return false; });
  ok('pierwsze uruchomienie: program zapamiętany do pracy bez internetu', swOk);
  const c = await L.findCell(I.pg, 6); await I.pg.evaluate(([r, c]) => { XA.select(r, c); XA.write([['SWDANE1']]); }, c); await L.sleep(1500);
  const check = async (name, mode, wantVer, extra) => {
    await L.kill(I); srv.mode = mode; I = await L.launch(PROF); if (mode === 'offline') { srv.mode = 'down'; await I.ctx.setOffline(true).catch(() => { }); }
    const e = await L.open(I, URL, { timeout: 25000 });
    const st = await I.pg.evaluate(() => ({ ver: (document.querySelector('meta[name="app-ver"]') || {}).content, has: typeof S !== 'undefined' && JSON.stringify(S).includes('SWDANE1'), title: document.title })).catch(x => ({ err: x.message }));
    ok(name, !e && st.has && (!wantVer || st.ver === wantVer), JSON.stringify(st) + (e ? ' ' + e : '')); if (mode === 'offline') await I.ctx.setOffline(false).catch(() => { }); srv.mode = 'ok'; return st; };
  const V1 = ver(v1);
  await check('start bez internetu (serwer niedostępny)', 'down', V1);
  await check('start w trybie offline przeglądarki', 'offline', V1);
  publish('aaaaaaaa0002'); // nowa wersja wydana, gdy użytkownik nie ma internetu
  await check('nowa wersja wydana, użytkownik offline → ostatnia działająca wersja', 'down', V1);
  await check('strona logowania Wi-Fi zamiast programu → zapamiętana wersja', 'portal', null);
  await check('po stronie logowania Wi-Fi, znowu bez internetu → program działa', 'down', null);
  await check('urwane pobieranie programu → zapamiętana wersja', 'trunc', null);
  await check('po urwanym pobieraniu, bez internetu → program działa', 'down', null);
  await check('błąd serwera (500) → zapamiętana wersja', 'e500', null);
  await check('internet wrócił → nowa wersja programu, dane bez zmian', 'ok', 'aaaaaaaa0002');
  await check('nowa wersja zapamiętana do pracy bez internetu', 'down', 'aaaaaaaa0002');
  // aktualizacja programu (nowy service worker) w trakcie pracy
  await L.kill(I); I = await L.launch(PROF); await L.open(I, URL);
  publish('aaaaaaaa0003', 'nowa wersja sw ' + Date.now());
  const up = await I.pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); for (let i = 0; i < 40 && (r.installing || r.waiting); i++) await new Promise(x => setTimeout(x, 250)); return !!r.active; });
  await L.sleep(1500); const alive = await I.pg.evaluate(() => typeof S !== 'undefined' && JSON.stringify(S).includes('SWDANE1')).catch(() => false);
  const c2 = await L.findCell(I.pg, 9); await I.pg.evaluate(([r, c]) => { XA.select(r, c); XA.write([['SWDANE2']]); }, c2).catch(() => { }); await L.sleep(1200);
  ok('aktualizacja w trakcie pracy: program działa dalej, bez przeładowania i utraty danych', up && alive && await L.has(I.pg, 'SWDANE2'));
  await check('po aktualizacji, bez internetu → program z danymi', 'down', null); ok('… z wpisem zrobionym po aktualizacji', await L.has(I.pg, 'SWDANE2'));
  // zawieszony serwer (słaby internet) – po kilku sekundach zapamiętana wersja
  srv.mode = 'hang'; await L.kill(I); I = await L.launch(PROF); const t0 = Date.now(); const e = await L.open(I, URL, { timeout: 30000 }); srv.mode = 'ok';
  ok('serwer nie odpowiada (słaby internet) → program z pamięci w ciągu kilku sekund', !e && await L.has(I.pg, 'SWDANE2'), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  ok('bez błędów JS', !I.errs.length, I.errs.join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
