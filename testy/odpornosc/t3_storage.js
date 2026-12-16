// agP t3: uszkodzona / pełna / rozbieżna pamięć przeglądarki, brak IndexedDB, utrata obu zapisów (kopia automatyczna), cofnięty zegar.
// Zasada: zawsze wygrywa NAJNOWSZY zapis, nigdy nie tracimy danych, program zawsze startuje.
const L = require('./lib'); const ok = L.report('t3_storage');
(async () => {
  const PROF = __dirname + '/prof_t3' + (process.env.TAG || ''); require('fs').rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_' + require('path').basename(__filename, '.js') + (process.env.TAG || '')); const srv = await L.server(site, 8803); const O = 'http://127.0.0.1:8803', URL = O + '/index.html';
  let I = await L.launch(PROF); await L.open(I, URL);
  const k0 = await I.pg.evaluate(() => 'p:' + S.prace[0].id); let n = 0;
  const put = async (tok, wait = 1500) => { await I.pg.evaluate(([k, tok]) => { if (curTabKey() !== k || S.view !== 'grid') openTab(k); }, [k0, tok]); await L.sleep(300); const c = await L.findCell(I.pg, 4 + (n++ % 20)); await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); XA.write([[tok]]); }, [...c, tok]); await L.sleep(wait); };
  // przed startem programu: ta sama domena, strona bez programu → grzebanie w pamięci
  const pre = async (fn, arg) => { await I.pg.goto(O + '/nope'); return I.pg.evaluate(fn, arg); };
  const idb = `const db = await new Promise((res, rej) => { const q = indexedDB.open('pracaSA.dur', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    const tx = (m, f) => new Promise(res => { const t = db.transaction('kv', m); const r = f(t.objectStore('kv')); t.oncomplete = () => res(r && r.result); });`;
  const restart = async (fn, initScript, arg) => { await L.kill(I); I = await L.launch(PROF); if (initScript) await I.ctx.addInitScript(initScript); if (fn) await pre(fn, arg); const e = await L.open(I, URL); return e; };
  const err0 = () => I.errs.filter(x => !/quota|QuotaExceeded/i.test(x));

  // 1. uszkodzony JSON w localStorage
  await put('AAA1'); let e = await restart(() => localStorage.setItem('pracaSA.prsGdynia.v2', '{"v":1,"prace":[{"id"'));
  ok('uszkodzony zapis w localStorage → dane z kopii dyskowej', !e && await L.has(I.pg, 'AAA1'), e || '');
  // 2. localStorage wyczyszczony
  await put('BBB2'); e = await restart(() => localStorage.removeItem('pracaSA.prsGdynia.v2'));
  ok('pusty localStorage → dane z kopii dyskowej', !e && await L.has(I.pg, 'BBB2'), e || '');
  // 3. localStorage starszy niż IndexedDB (zapis z opóźnieniem nie zdążył) → wygrywa nowszy (IndexedDB)
  await put('CCC3'); const ja = await I.pg.evaluate(() => localStorage.getItem(LS_KEY)); await put('DDD4');
  e = await restart(j => localStorage.setItem('pracaSA.prsGdynia.v2', j), null, ja);
  e = e || (await L.sleep(1500), null); ok('localStorage starszy niż IndexedDB → nowszy wygrywa', !e && await L.has(I.pg, 'DDD4') && await L.has(I.pg, 'CCC3'), e || '');
  // 4. IndexedDB starsza niż localStorage → wygrywa localStorage
  await put('EEE5'); const ra = await I.pg.evaluate(() => durGet('S')); await put('FFF6', 6500); // localStorage na dysku (Chrome zapisuje go z opóźnieniem)
  await L.kill(I); I = await L.launch(PROF); await I.pg.goto(O + '/nope'); await I.pg.evaluate(new Function('ra', `return (async () => { ${idb} await tx('readwrite', s => s.put(ra, 'S')); })()`), ra);
  e = await L.open(I, URL); ok('IndexedDB starsza niż localStorage → nowszy wygrywa', !e && await L.has(I.pg, 'FFF6'), e || '');
  // 5. stracone OBA zapisy (localStorage i IndexedDB) → kopia bieżąca / automatyczna
  await put('GGG7', 4500); e = await restart(async () => { localStorage.removeItem('pracaSA.prsGdynia.v2'); await new Promise(r => { const q = indexedDB.deleteDatabase('pracaSA.dur'); q.onsuccess = q.onerror = q.onblocked = r; }); });
  await L.sleep(2500); ok('utrata obu zapisów → odtworzenie z kopii bieżącej w przeglądarce', !e && await L.has(I.pg, 'GGG7'), e || '');
  // 6. kopie automatyczne: lista i przywrócenie
  await I.pg.evaluate(() => snapPut('h')); await put('HHH8');
  const sn = await I.pg.evaluate(async () => { const a = await snapAll(); return a.length; }); ok('kopie automatyczne są w przeglądarce', sn > 0, sn);
  await I.pg.evaluate(() => showBackups()); await L.sleep(500); await I.pg.click('.bkdlg tr:nth-child(2) button'); await L.sleep(400); await I.pg.click('.uidlg:not(.bkdlg) .btn.pri').catch(() => { }); await L.sleep(1200);
  ok('przywrócenie kopii automatycznej działa (stan sprzed HHH8)', !(await L.has(I.pg, 'HHH8')) && await L.has(I.pg, 'GGG7'));
  await I.pg.keyboard.press('Control+z').catch(() => { }); await L.sleep(300);
  // 7. pełna pamięć przeglądarki (quota)
  await I.pg.evaluate(() => { const big = 'x'.repeat(512 * 1024); for (let i = 0; i < 40; i++) try { localStorage.setItem('agp_fill' + i, big); } catch (e) { break; } });
  await put('III9', 400); const full = await I.pg.evaluate(() => !JSON.parse(localStorage.getItem(LS_KEY) || '{}').prace || !localStorage.getItem(LS_KEY).includes('III9'));
  e = await restart(); ok('pełna pamięć localStorage → wpis zachowany (zapasowa baza na dysku)', !e && await L.has(I.pg, 'III9'), (e || '') + ' pełna=' + full);
  await put('JJJ10', 400); e = await restart(); ok('pełna pamięć – kolejny wpis i kolejne wyłączenie', !e && await L.has(I.pg, 'JJJ10'), e || '');
  await I.pg.evaluate(() => { for (let i = 0; i < 40; i++) localStorage.removeItem('agp_fill' + i); });
  // 8. zegar cofnięty (np. padła bateria BIOS) – nowszy wpis nadal wygrywa
  await put('KKK11', 1500); e = await restart(null, `(() => { const D = Date, off = -400 * 864e5; const N = class extends D { constructor(...a) { if (!a.length) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } }; Date = N; })()`);
  await put('LLL12', 300); const lsLLL = await I.pg.evaluate(() => localStorage.getItem(LS_KEY).includes('LLL12'));
  await L.kill(I); I = await L.launch(PROF); await I.pg.goto(O + '/nope'); // localStorage z OSTATNIM wpisem przepadł (opóźniony zapis) – zostaje starszy z „przyszłą” datą
  e = await L.open(I, URL); ok('zegar cofnięty o rok: ostatni wpis zachowany po wyłączeniu', !e && await L.has(I.pg, 'LLL12') && await L.has(I.pg, 'KKK11'), (e || '') + ' ls=' + lsLLL);
  // 9. brak IndexedDB (zablokowana) – program działa na samym localStorage
  e = await restart(null, `indexedDB.open = function () { throw new Error('IndexedDB zablokowana'); }; indexedDB.deleteDatabase = indexedDB.open;`);
  ok('brak IndexedDB → program startuje', !e, e || ''); await put('MMM13', 7000);
  await L.kill(I); I = await L.launch(PROF); await I.ctx.addInitScript(`indexedDB.open = function () { throw new Error('IndexedDB zablokowana'); };`); e = await L.open(I, URL);
  ok('brak IndexedDB → wpis zachowany (localStorage)', !e && await L.has(I.pg, 'MMM13'), e || '');
  ok('bez błędów JS', !err0().length, err0().join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
