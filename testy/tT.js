// agT: podkreślenia zmian w podglądzie (na bazie testu agJ) w podglądzie na żywo + szybkość / niezawodność połączenia. Atrapa Firebase: agJ_fbmock.js (lokalny serwer SSE).
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const F = 'file://' + process.env.S + '/build/Dyspozytor_Trakcji_PRS_Gdynia.html';
const PORT = 8790 + Math.floor(Math.random() * 100), DB = 'http://127.0.0.1:' + PORT, ROOM = 'agjroom' + Date.now().toString(36);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('node', [process.env.S0 + '/agJ/agJ_fbmock.js', String(PORT)], { env: { ...process.env, KA: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => srv.stdout.once('data', r));
  const ctl = async (c) => (await fetch(DB + '/__ctl/' + c)).json();
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'ZLE ') + n + (x !== undefined ? ' → ' + x : '')); if (!c) bad++; };
  const mk = async (vp) => { const c = await b.newContext({ viewport: vp || { width: 1600, height: 900 }, deviceScaleFactor: 1 }); await c.route(/open-meteo|firebase|gstatic/, r => r.abort());
    await c.route(/identitytoolkit/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ idToken: 'T1', refreshToken: 'R1', localId: 'U' + Math.random().toString(36).slice(2, 8), expiresIn: '3600' }) }));
    await c.route(/securetoken/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ id_token: 'T1', refresh_token: 'R1', user_id: 'U1', expires_in: '3600' }) }));
    return c; };
  // A – dyspozytor (link edycji, praca na żywo włączona)
  const cA = await mk(); await cA.addInitScript(([db, room]) => { if (!localStorage.getItem('agjInit')) { localStorage.setItem('agjInit', '1'); localStorage.setItem('pracaSA.live', JSON.stringify({ mode: 'edit', db, room, key: 'KEYTEST', sec: 'sekretsekretsekret12345' })); } }, [DB, ROOM]);
  const A = await cA.newPage(); A.on('pageerror', e => errs.push('A: ' + e.message));
  await A.goto(F); await A.waitForFunction(() => LIVE.mode === 'edit' && LIVE.got && Object.keys(LIVE.last).length > 10, null, { timeout: 30000 });
  await sleep(1500);
  const srvParts = Object.keys((await (await fetch(DB + '/rooms/' + ROOM + '/parts.json')).json()) || {}).length;
  ok('edytor wysłał dane na serwer (atrapa)', srvParts > 10, srvParts + ' części');
  // B – podgląd (naczelnik) – telefon w osobnym kontekście też niżej
  const cB = await mk(); const B = await cB.newPage(); B.on('pageerror', e => errs.push('B: ' + e.message));
  await B.addInitScript(() => { window.__sys = []; const N = function (t, o) { window.__sys.push({ t, b: o && o.body }); }; N.permission = 'granted'; N.requestPermission = async () => 'granted'; window.Notification = N; });
  await B.goto(F + '#podglad=' + ROOM + '@' + encodeURIComponent(DB)); await B.waitForFunction(() => LIVE.mode === 'view' && LIVE.got && LIVE.last['c~praceIds'], null, { timeout: 30000 }); await sleep(1200);
  const cards = P => P.evaluate(() => [...document.querySelectorAll('.agjcard')].map(c => c.innerText.replace(/\s+/g, ' ')));
  ok('brak powiadomień przy pierwszym wczytaniu', (await cards(B)).length === 0 && (await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes') || '{"list":[]}').list.length)) === 0);
  ok('dzwonek 🔔 w podglądzie', await B.evaluate(() => !!document.getElementById('agjBell') && document.getElementById('agjBell').offsetParent !== null));
  ok('pasek: „odświeżono hh:mm:ss”', /PODGLĄD · odświeżono \d\d:\d\d:\d\d/.test(await B.textContent('#liveInd')), await B.textContent('#liveInd'));
  const closeAll = P => P.evaluate(() => document.querySelectorAll('.agjcard .agjbt .btn.pri').forEach(x => x.click()));
  // zmiana w A → czas do pojawienia się karty w B
  const change = async (fn, arg) => { const n0 = await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes') || '{"list":[]}').list.reduce((a, n) => a + n.items.length, 0)); const t0 = Date.now(); await A.evaluate(fn, arg);
    try { await B.waitForFunction(n0 => JSON.parse(localStorage.getItem('pracaSA.notes') || '{"list":[]}').list.reduce((a, n) => a + n.items.length, 0) > n0, n0, { timeout: 20000, polling: 30 }); } catch (e) { return { ms: -1, cards: await cards(B) }; }
    const ms = Date.now() - t0; const fa = await A.evaluate(() => AGJ.flushAt), rx = await B.evaluate(() => [AGJ.rxAt, AGJ.applyMs, AGJ.notAt]); if (process.env.V) console.log('   czas: zapis→wysyłka', fa - t0, 'ms, wysyłka→odbiór', rx[0] - fa, 'ms, odbiór→koniec', rx[2] - rx[0], 'ms (rysowanie', rx[1], 'ms)'); await sleep(300); return { ms, cards: await cards(B) }; };
  const D = await A.evaluate(() => { const p = S.prace.find(x => /\(D\)/.test(x.name)); const ob = p.obiegi.find(o => o.id === 'PKM 1'); const R = nr => ob.rows.find(r => r.nr === nr && (nr !== '556084' || /cis/i.test(r.od))); const ds = pracaDates(p); return { p: p.id, d: ds.includes('2026-12-16') ? '2026-12-16' : ds[3], gp: R('556092').uid, cis: R('556084').uid, tr: R('50512').uid }; });
  const marks = () => B.evaluate(() => [...document.querySelectorAll('td.agtmark')].map(td => td.getAttribute('data-agtwas') + ' | ' + td.textContent.trim()));
  // 1. zmiana pojazdu w Pracy D (GP → Cisowa) – komórki podkreślone
  await B.evaluate(D => openTab('p:' + D.p), D); await sleep(600);
  let r = await change(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.gp, D.d, 'SA133-018'); setCellRaw(p, D.tr, D.d, 'SA133-018'); save(); }, D);
  await closeAll(B); await sleep(500);
  ok('OK zamyka powiadomienie i zdejmuje podkreślenie', (await marks(B)).length === 0, JSON.stringify(await marks(B)));
  r = await change(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.gp, D.d, ''); setCellRaw(p, D.cis, D.d, 'SA138-005'); setCellRaw(p, D.tr, D.d, 'SA138-005'); save(); }, D);
  await sleep(700); let M = await marks(B);
  ok('Praca D: zmienione komórki podkreślone w tabeli', M.length >= 1 && M.some(x => /^było: SA133-018 \| SA138-005/.test(x)), JSON.stringify(M));
  const tip = await B.evaluate(() => (document.querySelector('td.agtmark') || {}).title || ''); ok('po najechaniu: pełny opis było → jest', /było SA133-018 z GP, jest SA138-005 z Cisowej/.test(tip), tip.split('\n')[1]);
  await B.evaluate(() => { const td = document.querySelector('td.agtmark'); td.scrollIntoView({ block: 'center', inline: 'center' }); const w = document.getElementById('gridwrap'); const fz = Math.max(0, ...[...document.querySelectorAll('thead th.fz')].map(t => t.getBoundingClientRect().right)); if (w) w.scrollLeft += td.getBoundingClientRect().left - fz - 20; }); await sleep(800);
  console.log('DBG', JSON.stringify(await B.evaluate(() => { const td = document.querySelector('td.agtmark'), w = document.getElementById('gridwrap'); return [td.getBoundingClientRect().left, w && w.scrollLeft, !!w]; })));
  await B.screenshot({ path: process.env.S + '/shots/agt_podkreslenie.png' });
  // 2. przejście na inną zakładkę i z powrotem – podkreślenie wraca
  await B.evaluate(() => openTab(sheetTabsAll().find(t => /\(C\)/.test(t.t)).key)); await sleep(600); ok('na innej zakładce brak cudzych podkreśleń', (await marks(B)).length === 0);
  await B.evaluate(D => openTab('p:' + D.p), D); await sleep(800); ok('powrót do Pracy D – podkreślenie znów jest', (await marks(B)).length >= 1);
  // 3. ponowne otwarcie podglądu (np. wyłączony komputer) – podkreślenie zostaje, dopóki nie OK
  await B.reload(); await B.waitForFunction(() => LIVE.mode === 'view' && LIVE.got, null, { timeout: 30000 }); await sleep(1500);
  await B.evaluate(D => { if (curTabKey() !== 'p:' + D.p) openTab('p:' + D.p); }, D); await sleep(900);
  ok('po ponownym otwarciu podglądu podkreślenie zostaje', (await marks(B)).length >= 1, JSON.stringify(await marks(B)) + ' dbg ' + JSON.stringify(await B.evaluate(() => [localStorage.getItem('pracaSA.agtMarks')?.slice(0, 200), LIVE.room, curTabKey(), S.view, typeof G !== 'undefined' && G._pid])));
  // 4. Sytuacja taborowa
  const day = await A.evaluate(() => sytuDays()[0]);
  await B.evaluate(day => openTab('y:' + day), day); await sleep(800);
  r = await change(day => { const o = S.sytu[day]; const id = Object.keys(o).find(k => k[0] !== '_' && o[k] && typeof o[k] === 'object'); o[id] = { ...o[id], uw: 'TEST PODKREŚLENIA' }; save(); }, day);
  await sleep(800); M = await marks(B); ok('Sytuacja taborowa: 10.13 – brak powiadomienia (tylko z Prac) i BEZ podkreślenia', M.length === 0 && r.cards.length === 0, JSON.stringify(M) + ' | ' + (r.cards[0] || '').slice(0, 160));
  ok('Sytuacja: nic nie zapisane do podkreśleń', await B.evaluate(() => !JSON.parse(localStorage.getItem('pracaSA.agtMarks') || '[]').some(x => !String(x.tab).startsWith('p:'))));
  await B.screenshot({ path: process.env.S + '/shots/agt_sytuacja.png' });
  // 5. OK na karcie Sytuacji – znika tylko jej podkreślenie, Praca D zostaje
  await B.evaluate(() => { const c = document.querySelector('.agjcard'); if (c) [...c.querySelectorAll('button')].find(b => b.textContent === 'OK').click(); }); await sleep(500);
  ok('OK na karcie Sytuacji – nadal brak podkreśleń w Sytuacji', (await marks(B)).length === 0);
  await B.evaluate(D => openTab('p:' + D.p), D); await sleep(800); ok('…a podkreślenie w Pracy D (inne powiadomienie) zostaje', (await marks(B)).length >= 1);
  // 6. 🔔 → Usuń podkreślenia
  await B.click('#agjBell'); await sleep(300); const bt = await B.$('.agjhist button:has-text("Usuń podkreślenia")'); ok('w 🔔 przycisk „Usuń podkreślenia”', !!bt);
  if (bt) { await bt.click(); await sleep(500); } ok('„Usuń podkreślenia” czyści wszystko', (await marks(B)).length === 0);
  // 7. u dyspozytora (edycja) nic się nie podkreśla
  ok('u dyspozytora (edycja) brak podkreśleń', (await A.evaluate(() => document.querySelectorAll('td.agtmark').length)) === 0);
  ok('bez błędów JS', !errs.length, errs.join(' | ').slice(0, 300));
  console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); srv.kill(); await b.close(); process.exit(0);
})().catch(e => { console.log('ZLE wyjątek', e.message); console.log('WYNIK ZLE'); process.exit(1); });
