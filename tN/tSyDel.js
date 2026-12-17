// Sytuacja: pojazd z dopiskiem + pociąg z Pracy → Delete czyści, Backspace (usunięcie numeru) zostaje bez numeru; pojazd wyłączony (UTK) – bez pociągu/położenia z Pracy. Plik HTML z argumentu
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1800, height: 1000 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'OK  ' : 'ZLE ') + m); };
  const prep = await pg.evaluate(() => { showView('grid'); const day = sytuDays().filter(d => !syIsSample(d)).pop() || sytuDays().pop(), X = addDays(day, 1); openTab('y:' + day);
    const p = S.prace.find(p => pracaDates(p).includes(X) && /\(D\)/.test(p.name)); const U = fleetUsage(); const rows = sytuRows(day).filter(r => r.id && !r.lbl && !r.hala && /^SA/.test(r.id));
    const free = rows.filter(r => { const u = U.get(r.id); return !(u && (u[day] || u[X])); }); const v1 = free[0].id, v2 = free[1].id;
    const obs = p.obiegi.filter(ob => ob.rows.some(rw => runsOn(rw, X) && rw.nr)); setCellRaw(p, obs[0].rows.find(rw => runsOn(rw, X)).uid, X, v1); setCellRaw(p, obs[1].rows.find(rw => runsOn(rw, X)).uid, X, v2); MECH.invalidate(); save();
    return { day, X, v1, v2, a1: sytuAuto(day, v1), a2: sytuAuto(day, v2) }; });
  console.log('przygotowanie', JSON.stringify(prep));
  await pg.evaluate(d => { openTab('y:' + d); }, prep.day); await pg.waitForTimeout(800);
  const td = async (id, k) => (await pg.evaluateHandle(([id, k]) => { const sh = SimpleSheet.active; const ri = sh.rows.findIndex(r => r.id === id); const ci = sh.cols.findIndex(c => c.k === k); const el = sh.tds[ri][ci]; el.scrollIntoView({ block: 'center' }); return el; }, [id, k])).asElement();
  const txt = async (id, k) => (await (await td(id, k)).innerText()).trim().replace(/\s+/g, ' ');
  const typeIn = async (id, k, v) => { await (await td(id, k)).click(); await pg.waitForTimeout(150); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); };
  // 1) dopisek + pociąg z Pracy
  await typeIn(prep.v1, 'pr', 'USTERKA DRZWI'); let t = await txt(prep.v1, 'pr'); console.log('  v1 po wpisie:', t, await pg.evaluate(({ day, v1 }) => JSON.stringify({ a: sytuAuto(day, v1), o: S.sytu[day][v1], u: Object.keys(fleetUsage().get(v1) || {}) }), prep));
  // 2) Backspace: edycja – usuń numer pociągu, zostaw dopisek
  await (await td(prep.v1, 'pr')).click(); await pg.keyboard.press('F2'); await pg.waitForTimeout(150); await pg.keyboard.press('Control+a'); await pg.keyboard.type('USTERKA DRZWI'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  t = await txt(prep.v1, 'pr'); ok(t === 'USTERKA DRZWI', 'Backspace/edycja – numer pociągu usunięty: ' + t);
  // 3) Delete – całość pusta, położenie Delete – puste
  await (await td(prep.v2, 'pr')).click(); await pg.keyboard.press('Delete'); await pg.waitForTimeout(400); t = await txt(prep.v2, 'pr'); ok(t === '', 'Delete pociągu: "' + t + '"');
  await (await td(prep.v2, 'pol')).click(); await pg.keyboard.press('Delete'); await pg.waitForTimeout(400); t = await txt(prep.v2, 'pol'); ok(t === '', 'Delete położenia: "' + t + '"');
  // 4) po przeładowaniu dalej tak samo
  await pg.reload(); await pg.waitForTimeout(2500); await pg.evaluate(d => { showView('grid'); openTab('y:' + d); }, prep.day); await pg.waitForTimeout(800);
  ok(await txt(prep.v1, 'pr') === 'USTERKA DRZWI', 'po ponownym otwarciu v1: ' + await txt(prep.v1, 'pr')); ok(await txt(prep.v2, 'pr') === '', 'po ponownym otwarciu v2 pociąg pusty'); ok(await txt(prep.v2, 'pol') === '', 'po ponownym otwarciu v2 położenie puste');
  // 5) zmiana planu w Pracy PÓŹNIEJ (inny obieg) → plan wraca (wygrywa to, co później)
  const nw = await pg.evaluate(({ v1, X, day }) => { const p = S.prace.find(p => pracaDates(p).includes(X) && /\(D\)/.test(p.name)); for (const ob of p.obiegi) for (const rw of ob.rows) if (getCell(p, rw.uid, X) === v1) setCellRaw(p, rw.uid, X, ''); const ob = p.obiegi.filter(ob => ob.rows.some(rw => runsOn(rw, X) && rw.nr))[5]; setCellRaw(p, ob.rows.find(rw => runsOn(rw, X)).uid, X, v1); MECH.invalidate(); save(); renderSheet(); return sytuAuto(day, v1); }, prep);
  await pg.waitForTimeout(500); t = await txt(prep.v1, 'pr'); ok(t.startsWith(String(nw.pr).replace(/\s*-\s*/g, ' - ')) && t.endsWith('USTERKA DRZWI'), 'nowy plan później → ' + t);
  // 6) pojazd wyłączony decyzją UTK w PK+PH – bez pociągu i położenia z Pracy
  const w = await pg.evaluate(({ v2, day, X }) => { const d = day; MECH.setAvailDay(v2, d, 'UTK'); MECH.setAvailDay(v2, X, 'UTK'); const D = S.sytu[d]; if (D && D[v2]) { delete D[v2]._c; } MECH.invalidate(); save(); renderSheet(); return MECH.avail(v2, X); }, prep);
  await pg.waitForTimeout(500); t = await txt(prep.v2, 'pr'); const t2 = await txt(prep.v2, 'pol'); ok(!/\d{4,6}/.test(t) && !/GDYNIA|GDAŃSK|HEL|WŁAD|KARTUZY/.test(t2), `wyłączony (${w}) – pociąg "${t}", położenie "${t2}"`);
  // 7) dopisek „POJAZD WYŁĄCZONY DECYZJĄ UTK” (bez statusu w PK+PH) – bez pociągu i położenia z Pracy
  { const v3 = await pg.evaluate(({ day, X }) => { const p = S.prace.find(p => pracaDates(p).includes(X) && /\(D\)/.test(p.name)); const U = fleetUsage(); const r = sytuRows(day).filter(r => r.id && !r.lbl && !r.hala && /^SA/.test(r.id)).find(r => { const u = U.get(r.id); return !(u && (u[day] || u[X])) && !/^(X|UTK|NAPR)$/.test(MECH.avail(r.id, X)); }); const ob = p.obiegi.filter(ob => ob.rows.some(rw => runsOn(rw, X) && rw.nr))[8]; setCellRaw(p, ob.rows.find(rw => runsOn(rw, X)).uid, X, r.id); MECH.invalidate(); save(); renderSheet(); return r.id; }, prep);
    await pg.waitForTimeout(400); const before = await txt(v3, 'pr'); await typeIn(v3, 'pr', 'POJAZD WYŁĄCZONY DECYZJĄ UTK'); const t3 = await txt(v3, 'pr'), p3 = await txt(v3, 'pol');
    ok(/^\d/.test(before) && t3 === 'POJAZD WYŁĄCZONY DECYZJĄ UTK' && !/GDYNIA|GDAŃSK|HEL|WŁAD|KARTUZY/.test(p3), `dopisek WYŁĄCZONY: przed "${before}" → "${t3}", położenie "${p3}"`); }
  console.log('błędy JS:', errs.join(' ; ') || 'brak'); console.log(bad ? 'WYNIK: ZLE ' + bad : 'WYNIK: OK'); await b.close();
})();
