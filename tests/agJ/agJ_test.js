// agJ: powiadomienia w podglądzie na żywo + szybkość / niezawodność połączenia. Atrapa Firebase: agJ_fbmock.js (lokalny serwer SSE).
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const F = 'file://' + process.env.S + '/build/Dyspozytor_Trakcji_PRS_Gdynia.html';
const PORT = 8790 + Math.floor(Math.random() * 100), DB = 'http://127.0.0.1:' + PORT, ROOM = 'agjroom' + Date.now().toString(36);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('node', [__dirname + '/agJ_fbmock.js', String(PORT)], { env: { ...process.env, KA: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] });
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
  // 1. wpis pojazdu z GP (przygotowanie) → potem zamiana na pojazd z Cisowej (przykład użytkownika)
  let r = await change(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.gp, D.d, 'SA133-018'); setCellRaw(p, D.tr, D.d, 'SA133-018'); save(); }, D);
  ok('Praca D: wpisanie pojazdu → powiadomienie', r.ms > 0 && r.cards.some(c => /obiegu PKM 1/.test(c) && /pociąg 50512 – wpisano SA133-018 z GP/.test(c)), r.ms + ' ms | ' + r.cards[0]);
  await closeAll(B);
  r = await change(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.gp, D.d, ''); setCellRaw(p, D.cis, D.d, 'SA138-005'); setCellRaw(p, D.tr, D.d, 'SA138-005'); save(); }, D);
  const dd = D.d.slice(8) + '.' + D.d.slice(5, 7);
  const exp = `Dyspozytor Trakcji PRS Gdynia dokonał zmiany w obiegu PKM 1 (GRUDZIEŃ w (D)), ${dd}: pociąg 50512 – było SA133-018 z GP, jest SA138-005 z Cisowej`;
  ok('Praca D: „było … z GP, jest … z Cisowej” (przykład użytkownika)', r.cards.some(c => c.includes(exp)), r.cards[0]);
  await B.screenshot({ path: process.env.S + '/shots/agj_karta.png' });
  console.log('   opóźnienie A→B: ' + r.ms + ' ms');
  const lat = [r.ms];
  // Pokaż → zakładka + podświetlona komórka
  await B.evaluate(() => { const k = sheetTabsAll().find(t => /\(C\)/.test(t.t)).key; openTab(k); }); await sleep(500);
  await B.evaluate(() => [...document.querySelectorAll('.agjcard .agjbt .btn')].find(x => x.textContent === 'Pokaż').click()); await sleep(700);
  const sh = await B.evaluate(D => { const ri = G.sel.r, ci = G.sel.c; return { tab: curTabKey(), uid: G.rows[ri] && G.rows[ri].r && G.rows[ri].r.uid, date: G.cols[ci] && G.cols[ci].date, hl: !!document.querySelector('.agjhlbox'), td: !!document.querySelector('td.agjhl') }; }, D);
  ok('„Pokaż” otwiera Pracę D i zaznacza zmienioną komórkę', sh.tab === 'p:' + D.p && sh.uid === D.tr && sh.date === D.d && sh.hl && sh.td, JSON.stringify(sh));
  await B.screenshot({ path: process.env.S + '/shots/agj_pokaz.png' });
  ok('karta zostaje do kliknięcia OK', (await cards(B)).length >= 1);
  await closeAll(B); ok('OK zamyka kartę', (await cards(B)).length === 0);
  // 2. Praca C
  const C = await A.evaluate(() => { const p = S.prace.find(x => /\(C\)/.test(x.name)); const ob = p.obiegi.find(o => o.id === 'PKM 2'); const ds = pracaDates(p); const tr = ob.rows.find(r => r.nr === '50508'); return { p: p.id, d: ds[5], tr: tr.uid }; });
  r = await change(C => { const p = S.prace.find(x => x.id === C.p); setCellRaw(p, C.tr, C.d, 'SA136-007'); save(); }, C); lat.push(r.ms);
  ok('Praca C: zmiana pojazdu → powiadomienie', r.cards.some(c => /obiegu PKM 2 \(GRUDZIEŃ w \(C\)\)/.test(c) && /pociąg 50508 – wpisano SA136-007/.test(c)), r.ms + ' ms | ' + r.cards[0]);
  await closeAll(B);
  r = await change(C => { const p = S.prace.find(x => x.id === C.p); setCellRaw(p, C.tr, C.d, 'SA137-002'); save(); }, C); lat.push(r.ms);
  ok('Praca C: było → jest', r.cards.some(c => /pociąg 50508 – było SA136-007, jest SA137-002/.test(c)), r.cards[0]);
  await closeAll(B);
  // 3. Sytuacja taborowa: położenie GP → Cisowa
  const day = await A.evaluate(() => Object.keys(S.sytu).filter(d => /^\d{4}-/.test(d)).sort().pop());
  r = await change(day => { (S.sytu[day]['SA133-025'] ||= {}).pol = 'GDYNIA POST.'; save(); }, day); lat.push(r.ms); await closeAll(B);
  r = await change(day => { S.sytu[day]['SA133-025'].pol = 'GDYNIA CIS.'; save(); }, day); lat.push(r.ms);
  ok('Sytuacja: położenie GP → Cisowa', r.cards.some(c => /Sytuacji taborowej \d\d\/\d\d\.\d\d/.test(c) && /SA133-025 – położenie: było „GDYNIA POST\.”, jest „GDYNIA CIS\.”/.test(c)), r.cards[0]);
  await B.evaluate(() => [...document.querySelectorAll('.agjcard .agjbt .btn')].find(x => x.textContent === 'Pokaż').click()); await sleep(800);
  const sy = await B.evaluate(() => { const s = SimpleSheet.active; return { tab: curTabKey(), id: s.rows[s.sel.r] && s.rows[s.sel.r].id, k: s.cols[s.sel.c] && s.cols[s.sel.c].k, hl: !!document.querySelector('.agjhlbox') }; });
  ok('„Pokaż” w Sytuacji: dzień + wiersz pojazdu + kolumna Położenie', sy.tab === 'y:' + day && sy.id === 'SA133-025' && sy.k === 'pol' && sy.hl, JSON.stringify(sy));
  await B.screenshot({ path: process.env.S + '/shots/agj_sytu.png' });
  await closeAll(B);
  // 4. PK+PH
  r = await change(() => { const m = curMonth(); S.pkph = S.pkph || {}; S.pkph[m] = S.pkph[m] || {}; (S.pkph[m]['SA136-008'] ||= {})[17] = 'PK'; save(); }); lat.push(r.ms);
  ok('PK+PH: wpis przeglądu', r.cards.some(c => /PK\+PH grudzień/.test(c) && /SA136-008, 17\.12 – było puste, jest „PK”/.test(c)), r.cards[0]);
  await closeAll(B);
  // 5. wiele zmian naraz → jedno powiadomienie z listą
  const nCards0 = await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes')).list.length);
  r = await change(D => { const p = S.prace.find(x => x.id === D.p); const ds = pracaDates(p); p.obiegi.slice(2, 9).forEach((ob, i) => { const row = ob.rows.find(r => r.nr && /^R/.test(r.rodz)) || ob.rows[0]; setCellRaw(p, row.uid, ds[1], 'EN57-14' + (50 + i)); }); S.sytu[Object.keys(S.sytu).sort().pop()]['SA133-026'] = { ...(S.sytu[Object.keys(S.sytu).sort().pop()]['SA133-026'] || {}), uw: 'USTERKA DRZWI' }; save(); }, D);
  await sleep(1500);
  const nCards1 = await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes')).list.length);
  const c5 = await cards(B);
  ok('wiele zmian → jedno powiadomienie z listą', nCards1 - nCards0 === 1 && c5.length === 1 && /dokonał 8 zmian/.test(c5[0]), (nCards1 - nCards0) + ' | ' + c5[0]);
  ok('lista: maks. 5 linii + „i jeszcze 3 zmiany”', await B.evaluate(() => document.querySelectorAll('.agjcard .agjul li').length === 5) && /i jeszcze 3 zmiany/.test(c5[0]));
  await B.screenshot({ path: process.env.S + '/shots/agj_wiele.png' });
  await closeAll(B);
  // 6. zmiany techniczne (szerokości kolumn, widok, czcionka) → bez powiadomień
  const nn = await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes')).list.length);
  await A.evaluate(() => { S.settings.colW = { ...(S.settings.colW || {}), nr: 133 }; S.settings.gfs = 1.1; S.settings.syTitle = S.settings.syTitle || 'SYTUACJA TABOROWA PRS GDYNIA'; S.settings.agjTest = Date.now(); logChange('test'); save(); }); await sleep(2500);
  ok('zmiany techniczne (ustawienia, dziennik) – bez powiadomienia', (await B.evaluate(() => JSON.parse(localStorage.getItem('pracaSA.notes')).list.length)) === nn);
  // 7. edytor nie dostaje powiadomień
  ok('edytor (A) bez powiadomień i bez 🔔', await A.evaluate(() => !document.querySelector('.agjcard') && !document.getElementById('agjBell') && !(JSON.parse(localStorage.getItem('pracaSA.notes') || '{"list":[]}').list.length)));
  // 8. historia 🔔 + licznik nieprzeczytanych
  ok('🔔 licznik nieprzeczytanych = 0 po OK', await B.evaluate(() => !document.querySelector('#agjBell .agjcnt')));
  r = await change(C => { const p = S.prace.find(x => x.id === C.p); setCellRaw(p, C.tr, C.d, ''); save(); }, C); lat.push(r.ms);
  ok('🔔 licznik = 1 po nowej zmianie', (await B.evaluate(() => (document.querySelector('#agjBell .agjcnt') || {}).textContent)) === '1');
  await B.click('#agjBell'); await sleep(300);
  const hist = await B.evaluate(() => ({ n: document.querySelectorAll('.agjhist .agjit').length, perm: !!document.querySelector('.agjhist .agjok'), snd: [...document.querySelectorAll('.agjhist .btn')].some(x => /Dźwięk/.test(x.textContent)) }));
  ok('historia: wpisy, dźwięk, stan powiadomień', hist.n >= 8 && hist.snd && hist.perm, JSON.stringify(hist));
  await B.screenshot({ path: process.env.S + '/shots/agj_historia.png' });
  ok('po otwarciu historii licznik = 0', await B.evaluate(() => !document.querySelector('#agjBell .agjcnt')));
  await B.click('.agjhist .agjx'); await closeAll(B);
  // 9. powiadomienie systemowe, gdy program w tle
  await B.evaluate(() => { document.hasFocus = () => false; });
  r = await change(C => { const p = S.prace.find(x => x.id === C.p); setCellRaw(p, C.tr, C.d, 'SA138-003'); save(); }, C);
  await sleep(300); const sys = await B.evaluate(() => window.__sys);
  ok('program w tle → powiadomienie systemowe', sys.length === 1 && /zmiana/.test(sys[0].t) && /pociąg 50508/.test(sys[0].b), JSON.stringify(sys));
  await B.evaluate(() => { document.hasFocus = () => true; }); await closeAll(B);
  ok('dźwięk zagrał', await B.evaluate(() => (AGJ.beeps || 0) > 0 || !window.AudioContext));
  // 10. brak internetu → wznowienie i powiadomienie o zmianach z przerwy
  await cB.setOffline(true); await ctl('down?ms=1500'); await sleep(1500); // telefon traci zasięg: strumień zerwany, nowe połączenia niemożliwe
  const offTxt = await B.textContent('#liveInd');
  ok('bez internetu: „brak internetu – łączę…”', /brak internetu – łączę/.test(offTxt), offTxt);
  await A.evaluate(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, 'SA138-002'); save(); }, D); await sleep(1500);
  ok('bez internetu: brak nowej karty', (await cards(B)).length === 0);
  let t0 = Date.now(); await cB.setOffline(false);
  try { await B.waitForFunction(() => [...document.querySelectorAll('.agjcard')].some(c => /było SA138-005 z Cisowej, jest SA138-002/.test(c.innerText)), null, { timeout: 15000, polling: 50 }); } catch (e) { }
  let dt = Date.now() - t0;
  ok('po powrocie internetu: połączenie + powiadomienie o zmianie z przerwy (< 2 s)', dt < 2000, dt + ' ms | ' + (await cards(B))[0]);
  ok('pasek znów „odświeżono”', /odświeżono/.test(await B.textContent('#liveInd')), await B.textContent('#liveInd'));
  await closeAll(B);
  // 11. zerwane połączenie z serwerem (serwer niedostępny 3 s) → szybkie ponowienie
  await ctl('down?ms=3000'); t0 = Date.now(); await sleep(800);
  ok('zerwanie: pasek „brak internetu – łączę…”', /brak internetu/.test(await B.textContent('#liveInd')), await B.textContent('#liveInd'));
  try { await B.waitForFunction(() => LIVE.es && LIVE.es.readyState === 1 && /odświeżono/.test(document.getElementById('liveInd').textContent), null, { timeout: 20000, polling: 50 }); } catch (e) { }
  dt = Date.now() - t0;
  ok('zerwanie 3 s: ponowne połączenie najpóźniej ~4 s po powrocie serwera', dt < 7500, dt + ' ms');
  // 12. półotwarty strumień (połączenie „żyje”, ale zmiany nie dochodzą) → strażnik co 10 s wykrywa po znaczniku i dociąga
  await ctl('mute?on=1'); t0 = Date.now();
  await A.evaluate(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, 'SA138-004'); save(); }, D);
  await sleep(1500); await ctl('mute?on=0');
  try { await B.waitForFunction(() => [...document.querySelectorAll('.agjcard')].some(c => /jest SA138-004/.test(c.innerText)), null, { timeout: 20000, polling: 100 }); } catch (e) { }
  dt = Date.now() - t0;
  const st = await ctl('stats');
  ok('strażnik: zgubiona zmiana dociągnięta (≤ 10 s + 2,5 s)', dt < 14500 && (await cards(B)).length >= 1, dt + ' ms, zapytań o znacznik: ' + st.stats.meta);
  await closeAll(B);
  // 12b. starszy edytor (bez znacznika meta) + martwe połączenie (nic nie przychodzi, nawet keep-alive) → ponowne połączenie po braku zdarzeń
  await A.evaluate(() => { AGJ.metaW = 1e15; }); await fetch(DB + '/rooms/' + ROOM + '/meta.json', { method: 'DELETE' });
  await B.evaluate(() => { AGJ.kaMax = 8000; }); await ctl('silent?on=1'); t0 = Date.now();
  await A.evaluate(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, 'SA138-001'); save(); }, D);
  try { await B.waitForFunction(() => [...document.querySelectorAll('.agjcard')].some(c => /jest SA138-001/.test(c.innerText)), null, { timeout: 30000, polling: 100 }); } catch (e) { }
  dt = Date.now() - t0; await ctl('silent?on=0');
  ok('martwe połączenie (starszy edytor, bez keep-alive): wykryte i dociągnięte', (await cards(B)).some(c => /jest SA138-001/.test(c)) && dt < 25000, dt + ' ms (próg testowy 8 s zamiast 75 s)');
  await B.evaluate(() => { AGJ.kaMax = 75e3; }); await A.evaluate(() => { AGJ.metaW = 0; }); await closeAll(B);
  // 13. opóźnienie – seria
  for (let i = 0; i < 4; i++) { r = await change(([D, i]) => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, 'SA137-00' + (i + 1)); save(); }, [D, i]); lat.push(r.ms); await closeAll(B); }
  const okL = lat.filter(x => x > 0); const avg = Math.round(okL.reduce((a, x) => a + x, 0) / okL.length);
  const med = [...okL].sort((a, b) => a - b)[Math.floor(okL.length / 2)];
  ok('opóźnienie zmian A→B: mediana < 2 s, każda < 4 s (komputer obciążony innymi testami)', okL.length === lat.length && med < 2000 && Math.max(...okL) < 4000, 'mediana ' + med + ' ms, średnio ' + avg + ' ms, maks. ' + Math.max(...okL) + ' ms, ' + JSON.stringify(lat));
  // 14. drugi edytor (link edycji) też widzi zmianę w 1–2 s (bez kart powiadomień)
  const cE = await mk(); await cE.addInitScript(([db, room]) => { if (!localStorage.getItem('agjInit')) { localStorage.setItem('agjInit', '1'); localStorage.setItem('pracaSA.live', JSON.stringify({ mode: 'edit', db, room, key: 'KEYTEST', sec: 'sekretsekretsekret12345' })); } }, [DB, ROOM]);
  const E = await cE.newPage(); E.on('pageerror', e => errs.push('E: ' + e.message)); await E.goto(F);
  await E.waitForFunction(() => LIVE.mode === 'edit' && LIVE.got, null, { timeout: 30000 }); await sleep(1500);
  const le = []; for (const v of ['SA133-030', 'SA133-029', 'SA133-028', 'SA133-027', 'SA133-026']) { t0 = Date.now(); await A.evaluate(([D, v]) => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, v); save(); }, [D, v]);
    try { await E.waitForFunction(([D, v]) => getCell(S.prace.find(x => x.id === D.p), D.tr, D.d) === v, [D, v], { timeout: 10000, polling: 30 }); le.push(Date.now() - t0); } catch (e) { le.push(99999); } await sleep(400); }
  le.sort((a, b) => a - b);
  ok('drugi edytor (link edycji) widzi zmianę: mediana < 2 s', le[2] < 2000, JSON.stringify(le) + ' ms');
  ok('drugi edytor bez kart powiadomień', await E.evaluate(() => !document.querySelector('.agjcard')));
  // 15. telefon (podgląd) – karta na dole ekranu, mieści się
  const cP = await mk({ width: 390, height: 844 }); const P = await cP.newPage(); P.on('pageerror', e => errs.push('P: ' + e.message));
  await P.goto(F + '#podglad=' + ROOM + '@' + encodeURIComponent(DB)); await P.waitForFunction(() => LIVE.got && LIVE.last['c~praceIds'], null, { timeout: 30000 }); await sleep(1500);
  await A.evaluate(D => { const p = S.prace.find(x => x.id === D.p); setCellRaw(p, D.tr, D.d, 'SA133-031'); save(); }, D);
  try { await P.waitForSelector('.agjcard', { timeout: 8000 }); } catch (e) { }
  const pc = await P.evaluate(() => { const c = document.querySelector('.agjcard'); if (!c) return null; const r = c.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight }; });
  ok('telefon: karta widoczna i w ekranie', pc && pc.l >= 0 && pc.r <= pc.w && pc.b <= pc.h, JSON.stringify(pc));
  await P.screenshot({ path: process.env.S + '/shots/agj_telefon.png' });
  // koszt strażnika
  const st2 = await ctl('stats'); console.log('statystyka atrapy: ' + JSON.stringify(st2.stats));
  ok('bez błędów JS', !errs.length, errs.join(' | '));
  console.log(bad ? 'WYNIK ZLE' : 'WYNIK OK'); await b.close(); srv.kill();
})().catch(e => { console.error(e); console.log('WYNIK ZLE'); process.exit(1); });
