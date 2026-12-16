// PALIWO: gruba kreska przy zmianie dyspozytora (program + Excel)
const { chromium } = require('playwright'); const ExcelJS = require(process.env.S + '/build/node_modules/exceljs');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }); const pg = await ctx.newPage();
 const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|googleapis/, r => r.abort());
 await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(3000); let bad = 0; const ok = (t, c, x) => { console.log((c ? 'OK  ' : 'ZLE ') + t + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); if (!c) bad++; };
 const D = await pg.evaluate(() => { const L = dyspList(); return L.slice(0, 3); }); console.log('dyspozytorzy', D);
 const [A, B, C] = D.length >= 3 ? D : ['ALFA', 'BETA', 'GAMMA'];
 await pg.evaluate(([A, B, C]) => { S.fuel = S.fuel.filter(f => !String(f.date).startsWith('2026-12')); const add = (d, t, v, dy, l) => S.fuel.push({ id: uid(), o: fuelNextO(), date: '2026-12-' + d, time: t, place: 'Gdynia', veh: v, masz: '', dysp: dy, l, uw: '' });
   add('15', '19:30', 'SA133-018', A, 120); add('15', '22:10', 'SA134-007', A, 90); add('16', '03:00', 'SA133-018', A, 60); // nocka A (do 7:00)
   add('16', '07:01', 'SA135-010', B, 150); add('16', '12:00', 'SA133-018', B, 80); // dniówka B
   add('16', '19:20', 'SA134-007', C, 100); add('17', '02:00', 'SA135-010', '', 70); add('17', '08:00', 'SA133-018', C, 110); add('17', '15:00', 'SA134-007', C, 95); // 24 h C (puste pole nie przerywa)
   add('17', '19:05', 'SA135-010', A, 130); save(); openTab('f:2026-12'); }, [A, B, C]);
 await pg.waitForTimeout(800);
 const r = await pg.evaluate(() => [...document.querySelectorAll('#sheethost tbody tr')].filter(tr => !tr.classList.contains('newrow')).map(tr => ({ chg: tr.classList.contains('dyspchg'), txt: tr.innerText.replace(/\s+/g, ' ').slice(0, 60), bw: getComputedStyle(tr.querySelector('td')).borderTopWidth })));
 const chg = r.map((x, i) => x.chg ? i : -1).filter(i => i >= 0); console.log(r.map(x => (x.chg ? '━━ ' : '   ') + x.txt).join('\n'));
 ok('kreska przy zmianie: A→B (07:01), B→C (19:20), C→A (19:05)', JSON.stringify(chg) === JSON.stringify([3, 5, 9]), chg);
 ok('kreska wyraźna (3 px)', r[3] && r[3].bw === '3px', r[3] && r[3].bw);
 ok('24 h tej samej osoby – jeden ciąg (puste pole nie przerywa)', !r[6].chg && !r[7].chg && !r[8].chg);
 // zmiana nazwiska w wierszu → kreska sama się przesuwa
 await pg.evaluate(([B]) => { const f = S.fuel.find(x => x.time === '12:00' && x.date === '2026-12-16'); f.dysp = ''; save(); renderSheet(); }, [B]); await pg.waitForTimeout(400);
 const r2 = await pg.evaluate(() => [...document.querySelectorAll('#sheethost tbody tr')].filter(tr => !tr.classList.contains('newrow')).map(tr => tr.classList.contains('dyspchg')));
 ok('po zmianie wpisu kreski liczą się od nowa', JSON.stringify(r2.map((x, i) => x ? i : -1).filter(i => i >= 0)) === '[3,5,9]', r2);
 // --- trudne przypadki ---
 const marks = async () => (await pg.evaluate(() => [...document.querySelectorAll('#sheethost tbody tr')].filter(tr => !tr.classList.contains('newrow')).map(tr => tr.classList.contains('dyspchg')))).map((x, i) => x ? i : -1).filter(i => i >= 0);
 const setF = async (rows) => { await pg.evaluate(rows => { S.fuel = S.fuel.filter(f => !String(f.date).startsWith('2026-12')); for (const [d, t, v, dy] of rows) S.fuel.push({ id: uid(), o: fuelNextO(), date: '2026-12-' + d, time: t, place: 'Gdynia', veh: v, masz: '', dysp: dy, l: 50, uw: '' }); save(); renderSheet(); }, rows); await pg.waitForTimeout(400); };
 // 48 h jednej osoby (3 dni), potem zmiana
 await setF([['20', '07:00', 'SA133-018', A], ['20', '19:00', 'SA134-007', A], ['21', '07:00', 'SA135-010', A], ['21', '19:00', 'SA133-018', A], ['22', '06:59', 'SA134-007', A], ['22', '07:05', 'SA135-010', B]]);
 ok('48 h tej samej osoby – jeden ciąg, kreska dopiero przy zmianie', JSON.stringify(await marks()) === '[5]', await marks());
 // to samo nazwisko pisane inaczej (małe litery, bez polskich znaków, spacja)
 const noPl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ł/g, 'L').replace(/ł/g, 'l');
 await setF([['20', '07:00', 'SA133-018', A], ['20', '09:00', 'SA134-007', noPl(A).toLowerCase() + ' '], ['20', '11:00', 'SA135-010', A], ['20', '19:00', 'SA133-018', B]]);
 ok('nazwisko bez polskich liter / małymi literami = ta sama osoba', JSON.stringify(await marks()) === '[3]', await marks());
 // tankowanie dopisane później (wcześniejsza godzina) trafia na swoje miejsce
 await setF([['20', '07:00', 'SA133-018', A], ['20', '19:30', 'SA134-007', B], ['20', '12:00', 'SA135-010', A]]);
 ok('tankowanie dopisane później staje przed zmianą (wg godziny)', JSON.stringify(await marks()) === '[2]', await marks());
 // sortowanie po innej kolumnie → bez kresek; filtr po pojeździe → kreski w widocznej kolejności
 await setF([['20', '07:00', 'SA133-018', A], ['20', '12:00', 'SA134-007', A], ['20', '19:30', 'SA133-018', B], ['21', '07:30', 'SA134-007', C]]);
 await pg.evaluate(() => { const sh = SimpleSheet.active; SSV.s[ssKind(sh)] = { k: 'veh', dir: 1 }; renderSheet(); }); await pg.waitForTimeout(400);
 ok('sortowanie po pojeździe – kreski znikają (nie mylą)', (await marks()).length === 0, await marks());
 await pg.evaluate(() => { const sh = SimpleSheet.active; delete SSV.s[ssKind(sh)]; SSV.f[ssKind(sh)] = { veh: 'SA133-018' }; renderSheet(); }); await pg.waitForTimeout(400);
 ok('filtr po pojeździe – kreska między widocznymi osobami', JSON.stringify(await marks()) === '[1]', await marks());
 await pg.evaluate(() => { const sh = SimpleSheet.active; delete SSV.f[ssKind(sh)]; renderSheet(); }); await pg.waitForTimeout(300);
 // szybkość: 400 tankowań
 const t0 = await pg.evaluate(() => { S.fuel = S.fuel.filter(f => !String(f.date).startsWith('2026-12')); const D = dyspList(); for (let i = 0; i < 400; i++) S.fuel.push({ id: uid(), o: fuelNextO() + i, date: '2026-12-' + String(1 + (i % 31)).padStart(2, '0'), time: String(i % 24).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0'), place: 'Gdynia', veh: 'SA133-018', masz: '', dysp: D[(i / 3 | 0) % D.length], l: 40, uw: '' }); const a = performance.now(); renderSheet(); return performance.now() - a; });
 ok('400 tankowań – tabela rysuje się szybko (< 1,5 s)', t0 < 1500, Math.round(t0) + ' ms');
 await setF([['15', '19:30', 'SA133-018', A], ['15', '22:10', 'SA134-007', A], ['16', '03:00', 'SA133-018', A], ['16', '07:01', 'SA135-010', B], ['16', '12:00', 'SA133-018', ''], ['16', '19:20', 'SA134-007', C], ['17', '02:00', 'SA135-010', ''], ['17', '08:00', 'SA133-018', C], ['17', '15:00', 'SA134-007', C], ['17', '19:05', 'SA135-010', A]]);
 await pg.screenshot({ path: process.argv[3] + '/paliwo_kreska.png', clip: { x: 0, y: 0, width: 1600, height: 700 } });
 // Excel 1:1
 await pg.evaluate(() => { window.saveBlob = async (name, blob) => { window._xl = Array.from(new Uint8Array(await blob.arrayBuffer())); return true; }; exportExcel(); }); await pg.waitForFunction(() => window._xl, null, { timeout: 120000 });
 const wb = new ExcelJS.Workbook(); await wb.xlsx.load(Buffer.from(await pg.evaluate(() => window._xl))); const ws = wb.worksheets.find(w => /PALIWO/i.test(w.name)); const thick = [];
 ws.eachRow((row, n) => { const c = row.getCell(4); const v = String(c.value || ''); if (/^SA13/.test(v) && c.border && c.border.top && /thick|medium/.test(c.border.top.style)) thick.push(v + '@' + row.getCell(2).value); });
 ok('Excel: grube linie w tych samych miejscach', thick.length === 3, thick);
 ok('bez błędów JS', !errs.length, errs.slice(0, 3)); console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close(); })();
